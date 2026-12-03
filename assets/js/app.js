(() => {
  "use strict";

  const CFG = window.NUVORA_CONFIG;
  const PRODUTOS = window.NUVORA_PRODUTOS;
  const CATEGORIAS = window.NUVORA_CATEGORIAS;
  const CART_KEY = "nuvora_carrinho";
  const VIEWS = ["inicio", "loja", "comunidade", "perfil"];

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const porId = (id) => PRODUTOS.find((p) => p.id === id);
  const nomeCat = (id) => (CATEGORIAS.find((c) => c.id === id) || {}).nome || "";
  const desconto = (p) => (p.precoAntigo ? Math.round((1 - p.preco / p.precoAntigo) * 100) : 0);
  const midia = (p) => (p.imagem ? `<img src="${esc(p.imagem)}" alt="${esc(p.nome)}" loading="lazy">` : `<span class="card__emoji" aria-hidden="true">${p.icone || "📦"}</span>`);

  /* ---------- Toast (também usado pela comunidade) ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }
  window.nuvoraToast = toast;

  /* ---------- Abas (rotas #/inicio, #/loja, #/comunidade, #/perfil) ---------- */
  let viewAtual = null;
  function rota() {
    const h = location.hash;
    let view = "inicio";
    let ancora = null;
    if (h.startsWith("#/")) {
      const nome = h.slice(2).split(/[/?]/)[0];
      if (VIEWS.includes(nome)) view = nome;
    } else if (h.length > 1) {
      ancora = document.getElementById(h.slice(1));
      const dono = ancora && ancora.closest(".view[data-view]");
      view = dono ? dono.dataset.view : viewAtual || "inicio";
    }
    if (view !== viewAtual) {
      $$(".view[data-view]").forEach((v) => { v.hidden = v.dataset.view !== view; });
      $$("[data-tab]").forEach((a) => a.classList.toggle("active", a.dataset.tab === view));
      document.body.dataset.view = view;
      viewAtual = view;
      if (!ancora) window.scrollTo(0, 0);
      document.dispatchEvent(new CustomEvent("nuvora:view", { detail: view }));
    }
    if (ancora) ancora.scrollIntoView();
  }
  window.addEventListener("hashchange", rota);
  const irPara = (view) => { if (location.hash !== `#/${view}`) location.hash = `#/${view}`; else rota(); };

  /* ---------- Estado da loja ---------- */
  const estado = { categoria: "todos", busca: "", ordem: "relevancia" };
  let carrinho = [];
  try { carrinho = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { carrinho = []; }
  carrinho = carrinho.filter((i) => porId(i.id));
  const salvar = () => localStorage.setItem(CART_KEY, JSON.stringify(carrinho));

  /* ---------- Categorias ---------- */
  function renderCategorias() {
    $("#lista-categorias").innerHTML = CATEGORIAS.map((c) => {
      const n = PRODUTOS.filter((p) => p.categoria === c.id).length;
      return `<button class="cat" data-cat="${c.id}"><span>${c.icone}</span><strong>${esc(c.nome)}</strong><small>${n ? `${n} produto${n === 1 ? "" : "s"}` : "Em breve"}</small></button>`;
    }).join("");

    $("#chips").innerHTML = [{ id: "todos", nome: "Todos" }, ...CATEGORIAS]
      .map((c) => `<button class="chip${c.id === estado.categoria ? " active" : ""}" data-chip="${c.id}" role="tab">${esc(c.nome)}</button>`)
      .join("");
  }

  /* ---------- Produtos ---------- */
  const normal = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function filtrados() {
    const q = normal(estado.busca.trim());
    const lista = PRODUTOS.filter((p) => {
      if (estado.categoria !== "todos" && p.categoria !== estado.categoria) return false;
      return !q || normal(`${p.nome} ${p.descricao} ${nomeCat(p.categoria)}`).includes(q);
    });
    const ord = {
      menor: (a, b) => a.preco - b.preco,
      maior: (a, b) => b.preco - a.preco,
      desconto: (a, b) => desconto(b) - desconto(a),
      az: (a, b) => a.nome.localeCompare(b.nome, "pt-BR"),
      relevancia: (a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0)
    };
    return lista.slice().sort(ord[estado.ordem]);
  }

  function cardHTML(p) {
    const d = desconto(p);
    const tag = p.tags && p.tags[0];
    return `
      <article class="card">
        <div class="card__media" data-ver="${p.id}">
          ${d ? `<span class="badge">-${d}%</span>` : ""}
          ${tag ? `<span class="badge badge--tag">${esc(tag)}</span>` : ""}
          ${midia(p)}
        </div>
        <div class="card__body">
          <span class="card__cat">${esc(nomeCat(p.categoria))}</span>
          <h3 class="card__name" data-ver="${p.id}">${esc(p.nome)}</h3>
          <div class="price">${p.precoAntigo ? `<s>${brl(p.precoAntigo)}</s>` : ""}<strong>${brl(p.preco)}</strong></div>
          <span class="installments">ou ${CFG.parcelasSemJuros}x de ${brl(p.preco / CFG.parcelasSemJuros)} sem juros</span>
          <span class="pix">${brl(p.preco * (1 - CFG.descontoPix))} no Pix</span>
          <button class="btn btn--primary" data-add="${p.id}">Adicionar ao carrinho</button>
        </div>
      </article>`;
  }

  function renderProdutos() {
    const semCatalogo = PRODUTOS.length === 0;
    $("#em-breve").hidden = !semCatalogo;
    $("#filtros").hidden = semCatalogo;
    if (semCatalogo) {
      $("#grade-produtos").innerHTML = "";
      $("#vazio").hidden = true;
      $("#titulo-produtos").textContent = "Loja";
      $("#contagem-produtos").textContent = "Eletrônicos importados";
      return;
    }
    const lista = filtrados();
    $("#grade-produtos").innerHTML = lista.map(cardHTML).join("");
    $("#vazio").hidden = lista.length > 0;
    $("#titulo-produtos").textContent = estado.busca
      ? `Resultados para "${estado.busca}"`
      : estado.categoria === "todos" ? "Loja" : nomeCat(estado.categoria);
    $("#contagem-produtos").textContent = `${lista.length} produto${lista.length === 1 ? "" : "s"}`;
    $$(".chip").forEach((c) => c.classList.toggle("active", c.dataset.chip === estado.categoria));
  }

  /* ---------- Modal produto ---------- */
  function abrirProduto(id) {
    const p = porId(id);
    if (!p) return;
    let qtd = 1;
    $("#conteudo-produto").innerHTML = `
      <div class="modal__media">${p.imagem ? `<img src="${esc(p.imagem)}" alt="${esc(p.nome)}">` : p.icone || "📦"}</div>
      <div class="modal__info">
        <span class="card__cat">${esc(nomeCat(p.categoria))}</span>
        <h3>${esc(p.nome)}</h3>
        <p>${esc(p.descricao || "")}</p>
        <div class="price">${p.precoAntigo ? `<s>${brl(p.precoAntigo)}</s>` : ""}<strong>${brl(p.preco)}</strong></div>
        <span class="installments">ou ${CFG.parcelasSemJuros}x de ${brl(p.preco / CFG.parcelasSemJuros)} sem juros · <span class="pix">${brl(p.preco * (1 - CFG.descontoPix))} no Pix</span></span>
        <span class="stock">● ${p.estoque > 0 ? `Em estoque (${p.estoque} unidades)` : "Esgotado"}</span>
        <div class="modal__actions">
          <div class="qty"><button type="button" data-q="-1" aria-label="Diminuir">−</button><span id="qtd-modal">1</span><button type="button" data-q="1" aria-label="Aumentar">+</button></div>
          <button class="btn btn--primary" id="add-modal" ${p.estoque > 0 ? "" : "disabled"}>Adicionar ao carrinho</button>
        </div>
        <ul class="perks">
          <li>🚚 Frete grátis acima de ${brl(CFG.freteGratisAcimaDe)}</li>
          <li>🛡️ Garantia de 90 dias</li>
          <li>↩️ Troca grátis em até 7 dias</li>
        </ul>
      </div>`;
    const modal = $("#modal-produto");
    $$("[data-q]", modal).forEach((b) => b.addEventListener("click", () => {
      qtd = Math.max(1, Math.min(p.estoque || 1, qtd + Number(b.dataset.q)));
      $("#qtd-modal").textContent = qtd;
    }));
    $("#add-modal").addEventListener("click", () => { adicionar(p.id, qtd); modal.close(); abrirCarrinho(); });
    modal.showModal();
  }

  /* ---------- Carrinho ---------- */
  const subtotal = () => carrinho.reduce((s, i) => s + porId(i.id).preco * i.qtd, 0);
  const frete = (sub) => (sub === 0 || sub >= CFG.freteGratisAcimaDe ? 0 : CFG.valorFrete);

  function adicionar(id, qtd = 1) {
    const p = porId(id);
    const item = carrinho.find((i) => i.id === id);
    const atual = item ? item.qtd : 0;
    const nova = Math.min(p.estoque || 99, atual + qtd);
    if (nova === atual) { toast("Quantidade máxima em estoque atingida"); return; }
    if (item) item.qtd = nova; else carrinho.push({ id, qtd: nova });
    salvar(); renderCarrinho();
    const cc = $("#cart-count");
    cc.classList.remove("bump"); void cc.offsetWidth; cc.classList.add("bump");
    toast(`✔ ${p.nome} adicionado ao carrinho`);
  }

  function alterarQtd(id, delta) {
    const item = carrinho.find((i) => i.id === id);
    if (!item) return;
    item.qtd = Math.min(porId(id).estoque || 99, item.qtd + delta);
    if (item.qtd <= 0) carrinho = carrinho.filter((i) => i.id !== id);
    salvar(); renderCarrinho();
  }

  function remover(id) {
    carrinho = carrinho.filter((i) => i.id !== id);
    salvar(); renderCarrinho();
  }

  function renderCarrinho() {
    $("#cart-count").textContent = carrinho.reduce((s, i) => s + i.qtd, 0);
    const corpo = $("#itens-carrinho");
    const pe = $("#rodape-carrinho");

    if (!carrinho.length) {
      corpo.innerHTML = `<div class="cart-empty"><span>🛒</span><p>Seu carrinho está vazio.</p><br><a href="#/loja" class="btn btn--ghost" data-fechar>Ir para a loja</a></div>`;
      pe.hidden = true;
      return;
    }
    pe.hidden = false;
    corpo.innerHTML = carrinho.map((i) => {
      const p = porId(i.id);
      return `
        <div class="cart-item">
          <div class="cart-item__img">${p.imagem ? `<img src="${esc(p.imagem)}" alt="">` : p.icone || "📦"}</div>
          <div>
            <h4>${esc(p.nome)}</h4>
            <small>${brl(p.preco)} cada</small><br>
            <div class="qty"><button data-menos="${p.id}" aria-label="Diminuir">−</button><span>${i.qtd}</span><button data-mais="${p.id}" aria-label="Aumentar">+</button></div>
          </div>
          <div class="cart-item__price">${brl(p.preco * i.qtd)}<br><button class="remove" data-remover="${p.id}">remover</button></div>
        </div>`;
    }).join("");

    const sub = subtotal();
    const fr = frete(sub);
    const total = sub + fr;
    const falta = CFG.freteGratisAcimaDe - sub;
    $("#frete-fill").style.width = `${Math.min(100, (sub / CFG.freteGratisAcimaDe) * 100)}%`;
    $("#frete-msg").innerHTML = falta > 0 ? `Faltam <strong>${brl(falta)}</strong> para ganhar frete grátis` : "🎉 Você ganhou <strong>frete grátis</strong>!";
    $("#subtotal").textContent = brl(sub);
    $("#frete").textContent = fr ? brl(fr) : "Grátis";
    $("#total").textContent = brl(total);
    $("#pix-note").textContent = `ou ${brl(total * (1 - CFG.descontoPix))} no Pix`;
  }

  const drawer = $("#carrinho");
  const overlay = $("#overlay");
  function abrirCarrinho() {
    drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false");
    overlay.hidden = false; document.body.style.overflow = "hidden";
  }
  function fecharCarrinho() {
    drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true");
    overlay.hidden = true; document.body.style.overflow = "";
  }

  /* ---------- Checkout ---------- */
  function totaisCheckout(pagamento) {
    const sub = subtotal();
    const fr = frete(sub);
    const bruto = sub + fr;
    const descPix = pagamento === "Pix" ? bruto * CFG.descontoPix : 0;
    return { sub, fr, descPix, total: bruto - descPix };
  }

  function renderResumo() {
    const t = totaisCheckout($("#form-checkout").pagamento.value);
    $("#resumo-checkout").innerHTML = `
      ${carrinho.map((i) => `<div><span>${i.qtd}× ${esc(porId(i.id).nome)}</span><span>${brl(porId(i.id).preco * i.qtd)}</span></div>`).join("")}
      <div><span>Frete</span><span>${t.fr ? brl(t.fr) : "Grátis"}</span></div>
      ${t.descPix ? `<div><span>Desconto Pix (${Math.round(CFG.descontoPix * 100)}%)</span><span>−${brl(t.descPix)}</span></div>` : ""}
      <div class="t"><span>Total</span><span>${brl(t.total)}</span></div>`;
  }

  function abrirCheckout() {
    if (!carrinho.length) return;
    fecharCarrinho();
    $("#form-checkout").hidden = false;
    $("#sucesso").hidden = true;
    renderResumo();
    $("#modal-checkout").showModal();
  }

  function enviarPedido(e) {
    e.preventDefault();
    const f = e.target;
    const d = Object.fromEntries(new FormData(f));
    const t = totaisCheckout(d.pagamento);
    const numero = "NV" + Date.now().toString().slice(-6);

    const linhas = [
      `*Novo pedido ${numero} — Nuvora*`,
      "",
      ...carrinho.map((i) => `• ${i.qtd}x ${porId(i.id).nome} — ${brl(porId(i.id).preco * i.qtd)}`),
      "",
      `Subtotal: ${brl(t.sub)}`,
      `Frete: ${t.fr ? brl(t.fr) : "Grátis"}`,
      t.descPix ? `Desconto Pix: -${brl(t.descPix)}` : null,
      `*Total: ${brl(t.total)}*`,
      `Pagamento: ${d.pagamento}`,
      "",
      `Nome: ${d.nome}`,
      `WhatsApp: ${d.telefone}`,
      `E-mail: ${d.email}`,
      `Endereço: ${d.endereco} — ${d.cidade} — CEP ${d.cep}`
    ].filter((l) => l !== null).join("\n");

    const pedidos = JSON.parse(localStorage.getItem("nuvora_pedidos") || "[]");
    pedidos.push({ numero, data: new Date().toISOString(), itens: carrinho, cliente: d, total: t.total });
    localStorage.setItem("nuvora_pedidos", JSON.stringify(pedidos));

    if (CFG.whatsapp) {
      window.open(`https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(linhas)}`, "_blank", "noopener");
      $("#sucesso-msg").textContent = `Pedido ${numero} gerado! Finalize o envio na conversa do WhatsApp que abrimos para você.`;
    } else {
      $("#sucesso-msg").textContent = `Pedido ${numero} registrado! Em breve entraremos em contato pelo WhatsApp ${d.telefone} para confirmar e enviar o pagamento.`;
    }

    carrinho = []; salvar(); renderCarrinho();
    f.reset();
    f.hidden = true;
    $("#sucesso").hidden = false;
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-add],[data-ver],[data-cat],[data-chip],[data-mais],[data-menos],[data-remover],[data-fechar],[data-fechar-modal]");
    if (!t) return;
    const ds = t.dataset;
    if (ds.add) adicionar(ds.add);
    else if (ds.ver) abrirProduto(ds.ver);
    else if (ds.cat) { estado.categoria = ds.cat; estado.busca = ""; $("#busca").value = ""; renderProdutos(); irPara("loja"); }
    else if (ds.chip) { estado.categoria = ds.chip; renderProdutos(); }
    else if (ds.mais) alterarQtd(ds.mais, 1);
    else if (ds.menos) alterarQtd(ds.menos, -1);
    else if (ds.remover) remover(ds.remover);
    else if ("fechar" in ds) fecharCarrinho();
    else if ("fecharModal" in ds) t.closest("dialog").close();
  });

  $$("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  $("#abrir-carrinho").addEventListener("click", abrirCarrinho);
  overlay.addEventListener("click", fecharCarrinho);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharCarrinho(); });
  $("#ir-checkout").addEventListener("click", abrirCheckout);
  $("#form-checkout").addEventListener("submit", enviarPedido);
  $("#form-checkout").addEventListener("change", (e) => { if (e.target.name === "pagamento") renderResumo(); });

  let buscaTimer;
  $("#busca").addEventListener("input", (e) => {
    clearTimeout(buscaTimer);
    buscaTimer = setTimeout(() => {
      estado.busca = e.target.value;
      if (estado.busca) { estado.categoria = "todos"; if (viewAtual !== "loja") irPara("loja"); }
      renderProdutos();
    }, 150);
  });
  $("#ordenar").addEventListener("change", (e) => { estado.ordem = e.target.value; renderProdutos(); });

  $("#newsletter").addEventListener("submit", (e) => {
    e.preventDefault();
    e.target.reset();
    toast("💜 Cadastro feito! Avisaremos você por e-mail.");
  });

  /* ---------- Contato / rodapé ---------- */
  $("#ano").textContent = new Date().getFullYear();
  $("#topbar-frete").textContent = brl(CFG.freteGratisAcimaDe).replace(",00", "");
  $("#link-email").href = `mailto:${CFG.email}`;
  $("#link-email").textContent = CFG.email;
  $("#link-insta").href = CFG.instagram;
  if (CFG.whatsapp) $("#link-whats").href = `https://wa.me/${CFG.whatsapp}`;
  else $("#link-whats").remove();

  /* ---------- Início ---------- */
  renderCategorias();
  renderProdutos();
  renderCarrinho();
  rota();
})();
