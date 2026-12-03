import { backend, usandoFirebase, telefoneE164 } from "./backend.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toast = (m) => window.nuvoraToast && window.nuvoraToast(m);
const fotoSegura = (src) => (typeof src === "string" && src.startsWith("data:image/") ? src : null);
const ICONES = ["💬", "📱", "🎧", "⌚", "🎮", "💻", "📷", "🔋", "💡", "🚀", "🛠️", "🔥"];

const elPerfil = $("#perfil");
const elComunidade = $("#comunidade");

const st = {
  carregando: true,
  user: null,
  perfil: null,
  etapa: "telefone",   // telefone | codigo
  telefone: "",
  grupos: [],
  gruposErro: null,
  filtro: "",
  ativo: null,
  mensagens: [],
  pararGrupos: null,
  pararMsgs: null,
  montado: false
};
const cachePerfis = new Map();

/* ---------- Utilidades ---------- */
function avatarHTML(perfil, classe = "") {
  const foto = perfil && fotoSegura(perfil.photo);
  const nome = (perfil && perfil.name) || "?";
  return foto
    ? `<img class="avatar ${classe}" src="${foto}" alt="">`
    : `<span class="avatar avatar--txt ${classe}" aria-hidden="true">${esc(nome.trim().charAt(0).toUpperCase() || "?")}</span>`;
}

function mascaraTelefone(v) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function erroAmigavel(e) {
  const c = (e && e.code) || "";
  const mapa = {
    "auth/invalid-phone-number": "Número de celular inválido.",
    "auth/missing-phone-number": "Informe o número do celular.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    "auth/quota-exceeded": "Limite de SMS atingido hoje. Tente novamente mais tarde.",
    "auth/invalid-verification-code": "Código incorreto. Confira o SMS e tente de novo.",
    "auth/code-expired": "O código expirou. Peça um novo.",
    "auth/captcha-check-failed": "Falha na verificação de segurança. Recarregue a página.",
    "auth/unauthorized-domain": "Este domínio não está autorizado no Firebase (veja o README).",
    "auth/operation-not-allowed": "O login por telefone não está ativado no Firebase (veja o README).",
    "permission-denied": "Sem permissão para esta ação."
  };
  return mapa[c] || (e && e.message) || "Algo deu errado. Tente novamente.";
}

function redimensionarFoto(arquivo) {
  return new Promise((ok, falha) => {
    if (!arquivo.type.startsWith("image/")) return falha(new Error("Escolha um arquivo de imagem."));
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      const lado = 256;
      const c = document.createElement("canvas");
      c.width = c.height = lado;
      const s = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, lado, lado);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error("Não foi possível ler a imagem.")); };
    img.src = url;
  });
}

const grupoIdDaRota = () => {
  const m = location.hash.match(/^#\/comunidade\/([\w-]+)/);
  return m ? m[1] : null;
};

/* ---------- Cabeçalho ---------- */
function atualizarAvatarTopo() {
  const a = $("#header-avatar");
  if (st.user && st.perfil && st.perfil.name) {
    a.innerHTML = avatarHTML(st.perfil, "avatar--sm");
    a.classList.add("on");
  } else {
    a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>`;
    a.classList.remove("on");
  }
}

const avisoDemo = () => usandoFirebase ? "" : `
  <p class="local-note">🔒 Seu perfil, grupos e conversas ficam salvos neste aparelho.</p>`;

/* =================== PERFIL =================== */
function renderPerfil() {
  if (st.carregando) { elPerfil.innerHTML = `<div class="panel center"><div class="spinner"></div></div>`; return; }

  if (!st.user) {
    const codigo = st.etapa === "codigo";
    elPerfil.innerHTML = `
      <div class="panel auth">
        <img src="assets/img/icon.png" alt="" width="72" class="auth__mark">
        <h2>${codigo ? "Digite o código" : "Entre com seu celular"}</h2>
        <p class="muted">${codigo
          ? `Enviamos um código por SMS para <strong>${esc(mascaraTelefone(st.telefone.replace("+55", "")))}</strong>.`
          : usandoFirebase ? "Sem senha: enviamos um código por SMS para confirmar que o número é seu." : "Sem senha: informe seu número para criar seu perfil."}</p>
        ${codigo ? `
          <form id="form-codigo" class="auth__form">
            <input name="codigo" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required pattern="\\d{6}" aria-label="Código de 6 dígitos">
            <button class="btn btn--primary btn--block" type="submit">Confirmar</button>
            <button class="link-btn" type="button" id="trocar-numero">Usar outro número</button>
          </form>` : `
          <form id="form-telefone" class="auth__form">
            <div class="phone-field"><span>🇧🇷 +55</span><input name="telefone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(11) 99999-9999" required aria-label="Número do celular" value="${esc(mascaraTelefone(st.telefone.replace("+55", "")))}"></div>
            <button class="btn btn--primary btn--block" type="submit">${usandoFirebase ? "Enviar código" : "Entrar"}</button>
          </form>`}
        ${avisoDemo()}
      </div>`;

    if (codigo) {
      const f = $("#form-codigo");
      f.codigo.focus();
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = f.querySelector("[type=submit]");
        btn.disabled = true; btn.textContent = "Confirmando...";
        try { await backend.confirmarCodigo(f.codigo.value.trim()); st.etapa = "telefone"; }
        catch (err) { toast(erroAmigavel(err)); btn.disabled = false; btn.textContent = "Confirmar"; }
      });
      $("#trocar-numero").addEventListener("click", () => { st.etapa = "telefone"; renderPerfil(); });
    } else {
      const f = $("#form-telefone");
      f.telefone.addEventListener("input", (e) => { e.target.value = mascaraTelefone(e.target.value); });
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const tel = telefoneE164(f.telefone.value);
        if (!tel) { toast("Informe um celular válido com DDD."); return; }
        const btn = f.querySelector("[type=submit]");
        btn.disabled = true; btn.textContent = usandoFirebase ? "Enviando..." : "Entrando...";
        try {
          await backend.enviarCodigo(tel, "recaptcha");
          if (!usandoFirebase) { await backend.confirmarCodigo("123456"); return; }
          st.telefone = tel; st.etapa = "codigo"; renderPerfil();
          toast("Código enviado por SMS");
        } catch (err) { toast(erroAmigavel(err)); btn.disabled = false; btn.textContent = usandoFirebase ? "Enviar código" : "Entrar"; }
      });
    }
    return;
  }

  const p = st.perfil || {};
  const novo = !p.name;
  let fotoNova = undefined;
  elPerfil.innerHTML = `
    <div class="panel profile-card">
      <h2>${novo ? "Crie seu perfil" : "Meu perfil"}</h2>
      <p class="muted">${novo ? "Escolha uma foto e como você quer ser chamado na comunidade." : "Atualize sua foto e seus dados quando quiser."}</p>
      <form id="form-perfil">
        <div class="photo-pick">
          <label class="photo-pick__btn" title="Trocar foto">
            <span id="preview-foto">${avatarHTML({ ...p, name: p.name || "?" }, "avatar--xl")}</span>
            <span class="photo-pick__cam">📷</span>
            <input type="file" accept="image/*" id="input-foto" hidden>
          </label>
          <div>
            <strong>Foto de perfil</strong>
            <p class="muted">Toque na foto para escolher uma imagem.</p>
            ${fotoSegura(p.photo) ? `<button type="button" class="link-btn" id="remover-foto">Remover foto</button>` : ""}
          </div>
        </div>
        <div class="form-grid">
          <label class="full">Nome<input name="name" required minlength="2" maxlength="40" value="${esc(p.name || "")}" placeholder="Como você se chama?"></label>
          <label class="full">Nome de usuário<div class="at-field"><span>@</span><input name="username" maxlength="20" pattern="[a-zA-Z0-9_.]{3,20}" value="${esc(p.username || "")}" placeholder="seu.usuario"></div></label>
          <label class="full">Sobre você<input name="bio" maxlength="140" value="${esc(p.bio || "")}" placeholder="Ex.: Apaixonado por fones e games"></label>
          <label class="full">Celular<input value="${esc(st.user.phone || "")}" disabled></label>
        </div>
        <button class="btn btn--primary btn--block" type="submit">${novo ? "Criar perfil" : "Salvar alterações"}</button>
      </form>
      <button class="btn btn--ghost btn--block sair" id="sair">Sair da conta</button>
      ${avisoDemo()}
    </div>`;

  $("#input-foto").addEventListener("change", async (e) => {
    const arq = e.target.files[0];
    if (!arq) return;
    try {
      fotoNova = await redimensionarFoto(arq);
      $("#preview-foto").innerHTML = avatarHTML({ photo: fotoNova }, "avatar--xl");
    } catch (err) { toast(err.message); }
  });
  const rem = $("#remover-foto");
  if (rem) rem.addEventListener("click", () => {
    fotoNova = null;
    $("#preview-foto").innerHTML = avatarHTML({ name: $("#form-perfil").name.value || "?" }, "avatar--xl");
    rem.remove();
  });

  $("#form-perfil").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const dados = {
      name: f.name.value.trim(),
      username: f.username.value.trim().toLowerCase(),
      bio: f.bio.value.trim(),
      phone: st.user.phone || ""
    };
    if (dados.name.length < 2) { toast("Informe seu nome."); return; }
    if (fotoNova !== undefined) dados.photo = fotoNova || "";
    const btn = f.querySelector("[type=submit]");
    btn.disabled = true; btn.textContent = "Salvando...";
    try {
      await backend.salvarPerfil(st.user.uid, dados);
      st.perfil = { ...st.perfil, uid: st.user.uid, ...dados };
      cachePerfis.set(st.user.uid, { valor: st.perfil });
      atualizarAvatarTopo();
      toast(novo ? "Perfil criado! Bem-vindo(a) à comunidade 💜" : "Perfil atualizado");
      if (novo) location.hash = "#/comunidade";
      else renderPerfil();
      st.montado = false;
    } catch (err) {
      toast(erroAmigavel(err));
      btn.disabled = false; btn.textContent = novo ? "Criar perfil" : "Salvar alterações";
    }
  });

  $("#sair").addEventListener("click", async () => {
    await backend.sair();
    toast("Você saiu da conta");
  });
}

/* =================== COMUNIDADE =================== */
function renderComunidade() {
  if (st.carregando) { elComunidade.innerHTML = `<div class="panel center"><div class="spinner"></div></div>`; st.montado = false; return; }

  if (!st.user || !st.perfil || !st.perfil.name) {
    st.montado = false;
    const precisaPerfil = Boolean(st.user);
    elComunidade.innerHTML = `
      <div class="panel teaser">
        <div class="teaser__art" aria-hidden="true"><span>💬</span><span>🎧</span><span>📱</span></div>
        <h2>Comunidade <span class="grad">Nuvora</span></h2>
        <p class="muted">Crie grupos, converse em tempo real e troque dicas sobre eletrônicos com outras pessoas.</p>
        <ul class="teaser__list">
          <li>👥 Crie grupos sobre os assuntos que você curte</li>
          <li>⚡ Chat em tempo real</li>
          <li>🪪 Perfil com foto e nome</li>
        </ul>
        <a href="#/perfil" class="btn btn--primary">${precisaPerfil ? "Completar meu perfil" : "Entrar com celular"}</a>
      </div>`;
    return;
  }

  if (!st.montado) {
    elComunidade.innerHTML = `
      <div class="chat-app" id="chat-app">
        <aside class="chat-list">
          <div class="chat-list__head">
            <h2>Grupos</h2>
            <button class="btn btn--primary btn--sm" id="novo-grupo">+ Criar</button>
          </div>
          <label class="search search--block">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" id="filtro-grupos" placeholder="Buscar grupos..." autocomplete="off">
          </label>
          <div class="chat-list__items" id="lista-grupos"></div>
          ${usandoFirebase ? "" : `<p class="local-note local-note--list">🔒 Grupos e conversas ficam salvos neste aparelho.</p>`}
        </aside>
        <section class="chat" id="chat"></section>
      </div>`;
    st.montado = true;
    $("#novo-grupo").addEventListener("click", abrirCriarGrupo);
    $("#filtro-grupos").addEventListener("input", (e) => { st.filtro = e.target.value; renderListaGrupos(); });
  }
  renderListaGrupos();
  selecionarGrupo(grupoIdDaRota());
}

function renderListaGrupos() {
  const lista = $("#lista-grupos");
  if (!lista) return;
  const q = st.filtro.trim().toLowerCase();
  const gs = st.grupos.filter((g) => !q || g.name.toLowerCase().includes(q) || (g.description || "").toLowerCase().includes(q));
  if (st.gruposErro) { lista.innerHTML = `<p class="muted pad">Não foi possível carregar os grupos. ${esc(erroAmigavel(st.gruposErro))}</p>`; return; }
  if (!gs.length) {
    lista.innerHTML = `<div class="muted pad center-txt">${st.grupos.length ? "Nenhum grupo encontrado." : "Nenhum grupo ainda.<br>Crie o primeiro! 🚀"}</div>`;
    return;
  }
  lista.innerHTML = gs.map((g) => {
    const membro = g.members.includes(st.user.uid);
    const ult = g.lastMessage ? `${esc(g.lastMessage.name)}: ${esc(g.lastMessage.text)}` : esc(g.description || "Sem mensagens ainda");
    return `
      <a class="group-item${g.id === st.ativo ? " active" : ""}" href="#/comunidade/${g.id}">
        <span class="group-icon">${esc(g.icon || "💬")}</span>
        <span class="group-item__txt">
          <strong>${esc(g.name)}</strong>
          <small>${ult}</small>
        </span>
        <span class="group-item__meta">${g.members.length} 👤${membro ? `<i class="dot" title="Você participa"></i>` : ""}</span>
      </a>`;
  }).join("");
}

function selecionarGrupo(gid) {
  const chat = $("#chat");
  if (!chat) return;
  const app = $("#chat-app");
  const g = gid && st.grupos.find((x) => x.id === gid);

  if (gid !== st.ativo || !g) {
    if (st.pararMsgs) { st.pararMsgs(); st.pararMsgs = null; }
    st.mensagens = [];
  }

  if (!g) {
    st.ativo = null;
    app.classList.remove("has-chat");
    chat.innerHTML = `
      <div class="chat__empty">
        <img src="assets/img/icon.png" alt="" width="70">
        <h3>${gid && st.grupos.length ? "Grupo não encontrado" : "Selecione um grupo"}</h3>
        <p class="muted">Escolha um grupo na lista ou crie um novo para começar a conversar.</p>
      </div>`;
    renderListaGrupos();
    return;
  }

  const trocou = st.ativo !== gid || !$("#mensagens");
  st.ativo = gid;
  app.classList.add("has-chat");
  const membro = g.members.includes(st.user.uid);
  const dono = g.ownerId === st.user.uid;

  const cabecalho = `
    <div class="chat__head">
      <a href="#/comunidade" class="icon-btn chat__back" aria-label="Voltar"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></a>
      <span class="group-icon">${esc(g.icon || "💬")}</span>
      <div class="chat__title">
        <strong>${esc(g.name)}</strong>
        <small>${g.members.length} participante${g.members.length === 1 ? "" : "s"}${g.description ? " · " + esc(g.description) : ""}</small>
      </div>
      <div class="chat__actions">
        ${membro && !dono ? `<button class="btn btn--ghost btn--sm" data-acao="sair">Sair</button>` : ""}
        ${dono ? `<button class="btn btn--ghost btn--sm" data-acao="excluir">Excluir</button>` : ""}
      </div>
    </div>`;
  const rodape = membro ? `
    <form class="composer" id="composer">
      <input name="texto" maxlength="1000" autocomplete="off" placeholder="Escreva uma mensagem..." aria-label="Mensagem">
      <button class="btn btn--primary" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7z"/></svg></button>
    </form>` : `
    <div class="composer composer--join">
      <span class="muted">Entre no grupo para enviar mensagens.</span>
      <button class="btn btn--primary" data-acao="entrar">Entrar no grupo</button>
    </div>`;

  if (trocou) {
    chat.innerHTML = `${cabecalho}<div class="messages" id="mensagens"></div><div id="rodape-chat">${rodape}</div>`;
    st.pararMsgs = backend.ouvirMensagens(gid, (msgs, erro) => {
      if (erro) { $("#mensagens").innerHTML = `<p class="muted pad">${esc(erroAmigavel(erro))}</p>`; return; }
      st.mensagens = msgs;
      renderMensagens();
    });
  } else {
    chat.querySelector(".chat__head").outerHTML = cabecalho;
    const rc = $("#rodape-chat");
    const eraMembro = Boolean($("#composer"));
    if (eraMembro !== membro) rc.innerHTML = rodape;
  }
  ligarChat(g);
  renderListaGrupos();
}

function ligarChat(g) {
  const chat = $("#chat");
  chat.onclick = async (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b) return;
    const acao = b.dataset.acao;
    try {
      if (acao === "entrar") { await backend.entrarGrupo(st.user.uid, g.id); toast(`Você entrou em ${g.name}`); }
      if (acao === "sair" && confirm(`Sair do grupo "${g.name}"?`)) { await backend.sairGrupo(st.user.uid, g.id); toast("Você saiu do grupo"); }
      if (acao === "excluir" && confirm(`Excluir o grupo "${g.name}" para todos?`)) { await backend.excluirGrupo(g.id); location.hash = "#/comunidade"; toast("Grupo excluído"); }
    } catch (err) { toast(erroAmigavel(err)); }
  };
  const form = $("#composer");
  if (form && !form.dataset.ligado) {
    form.dataset.ligado = "1";
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const texto = form.texto.value.trim();
      if (!texto) return;
      form.texto.value = "";
      try { await backend.enviarMensagem(st.ativo, st.perfil, texto); }
      catch (err) { toast(erroAmigavel(err)); form.texto.value = texto; }
    });
  }
}

const hora = (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
function dia(t) {
  const d = new Date(t), hoje = new Date();
  const ontem = new Date(); ontem.setDate(hoje.getDate() - 1);
  if (d.toDateString() === hoje.toDateString()) return "Hoje";
  if (d.toDateString() === ontem.toDateString()) return "Ontem";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
}

function renderMensagens() {
  const box = $("#mensagens");
  if (!box) return;
  const perto = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  if (!st.mensagens.length) {
    box.innerHTML = `<div class="chat__empty small"><p class="muted">Nenhuma mensagem ainda. Diga olá! 👋</p></div>`;
    return;
  }
  let ultimoDia = "", ultimoUid = "";
  const faltando = new Set();
  box.innerHTML = st.mensagens.map((m) => {
    const meu = m.uid === st.user.uid;
    const d = dia(m.createdAt);
    let html = "";
    if (d !== ultimoDia) { html += `<div class="day-sep"><span>${d}</span></div>`; ultimoDia = d; ultimoUid = ""; }
    const seguida = m.uid === ultimoUid;
    ultimoUid = m.uid;
    let av = "";
    if (!meu) {
      const cache = cachePerfis.get(m.uid);
      const p = cache && cache.valor;
      if (!cache) faltando.add(m.uid);
      av = seguida ? `<span class="avatar avatar--sm avatar--ghost"></span>` : avatarHTML(p || { name: m.name }, "avatar--sm");
    }
    html += `
      <div class="msg${meu ? " msg--me" : ""}${seguida ? " msg--cont" : ""}">
        ${av}
        <div class="bubble">
          ${!meu && !seguida ? `<strong class="bubble__name">${esc(m.name)}</strong>` : ""}
          <p>${esc(m.text)}</p>
          <time>${hora(m.createdAt)}</time>
        </div>
      </div>`;
    return html;
  }).join("");
  if (perto || box.dataset.primeira !== st.ativo) { box.scrollTop = box.scrollHeight; box.dataset.primeira = st.ativo; }

  faltando.forEach((uid) => {
    const entrada = { valor: null };
    cachePerfis.set(uid, entrada);
    backend.lerPerfil(uid).catch(() => null).then((p) => { entrada.valor = p; if (p && fotoSegura(p.photo)) renderMensagens(); });
  });
}

/* ---------- Criar grupo ---------- */
function abrirCriarGrupo() {
  const modal = $("#modal-grupo");
  const f = $("#form-grupo");
  f.reset();
  $("#icone-grupo").innerHTML = `<legend>Ícone</legend>` + ICONES.map((ic, i) =>
    `<label class="icon-opt"><input type="radio" name="icone" value="${ic}" ${i === 0 ? "checked" : ""}><span>${ic}</span></label>`).join("");
  modal.showModal();
  f.nome.focus();
}

$("#form-grupo").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const btn = f.querySelector("[type=submit]");
  btn.disabled = true;
  try {
    const id = await backend.criarGrupo(st.user.uid, {
      nome: f.nome.value.trim(), descricao: f.descricao.value.trim(), icone: f.icone.value
    });
    $("#modal-grupo").close();
    toast("Grupo criado! 🎉");
    location.hash = `#/comunidade/${id}`;
  } catch (err) { toast(erroAmigavel(err)); }
  btn.disabled = false;
});

/* ---------- Ciclo de vida ---------- */
function ouvirGrupos() {
  if (st.pararGrupos) return;
  st.pararGrupos = backend.ouvirGrupos((gs, erro) => {
    st.grupos = gs;
    st.gruposErro = erro || null;
    if (st.montado) { renderListaGrupos(); if (st.ativo || grupoIdDaRota()) selecionarGrupo(grupoIdDaRota()); }
  });
}
function pararTudo() {
  if (st.pararGrupos) { st.pararGrupos(); st.pararGrupos = null; }
  if (st.pararMsgs) { st.pararMsgs(); st.pararMsgs = null; }
  st.grupos = []; st.ativo = null; st.montado = false;
}

function renderAtual() {
  const v = document.body.dataset.view;
  if (v === "perfil") renderPerfil();
  if (v === "comunidade") renderComunidade();
}

document.addEventListener("nuvora:view", () => renderAtual());
window.addEventListener("hashchange", () => {
  if (document.body.dataset.view === "comunidade" && st.montado) selecionarGrupo(grupoIdDaRota());
});

backend.onAuth(async (u) => {
  st.carregando = true;
  renderAtual();
  st.user = u;
  st.perfil = null;
  if (u) {
    try { st.perfil = await backend.lerPerfil(u.uid); } catch { st.perfil = null; }
    ouvirGrupos();
  } else {
    pararTudo();
  }
  st.carregando = false;
  st.montado = false;
  atualizarAvatarTopo();
  renderAtual();
});
