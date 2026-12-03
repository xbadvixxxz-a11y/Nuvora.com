/* ============================================================
   Camada de dados da comunidade.
   - Com Firebase configurado (config.js): login por SMS e
     grupos/chats em tempo real compartilhados entre todos.
   - Sem Firebase: MODO DEMONSTRAÇÃO (dados só neste aparelho,
     código de verificação 123456).
   ============================================================ */

const FB_VERSION = "10.12.2";
const fbCfg = (window.NUVORA_CONFIG || {}).firebase || {};
export const usandoFirebase = Boolean(fbCfg.apiKey && fbCfg.projectId);

/* Converte "(11) 99999-9999" em "+5511999999999" */
export function telefoneE164(valor) {
  let d = String(valor).replace(/\D/g, "");
  if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
  if (d.length < 10 || d.length > 11) return null;
  return `+55${d}`;
}

/* ================= FIREBASE ================= */
async function criarFirebase() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}`;
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ]);
  const app = initializeApp(fbCfg);
  const auth = A.getAuth(app);
  auth.languageCode = "pt-BR";
  const db = F.getFirestore(app);
  let confirmacao = null;
  let verificador = null;

  const ts = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : v || Date.now());
  const grupoDe = (d) => {
    const g = d.data({ serverTimestamps: "estimate" });
    return { id: d.id, ...g, createdAt: ts(g.createdAt), lastAt: ts(g.lastAt), members: g.members || [] };
  };

  return {
    onAuth(cb) {
      return A.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, phone: u.phoneNumber } : null));
    },
    async enviarCodigo(telefone, containerId) {
      if (!verificador) verificador = new A.RecaptchaVerifier(auth, containerId, { size: "invisible" });
      try {
        confirmacao = await A.signInWithPhoneNumber(auth, telefone, verificador);
      } catch (e) {
        verificador.clear(); verificador = null;
        throw e;
      }
    },
    async confirmarCodigo(codigo) {
      if (!confirmacao) throw new Error("Envie o código primeiro.");
      await confirmacao.confirm(codigo);
      confirmacao = null;
    },
    sair: () => A.signOut(auth),

    async lerPerfil(uid) {
      const s = await F.getDoc(F.doc(db, "users", uid));
      return s.exists() ? { uid, ...s.data() } : null;
    },
    async salvarPerfil(uid, dados) {
      await F.setDoc(F.doc(db, "users", uid), { ...dados, updatedAt: F.serverTimestamp() }, { merge: true });
    },

    ouvirGrupos(cb) {
      const q = F.query(F.collection(db, "groups"), F.orderBy("lastAt", "desc"), F.limit(100));
      return F.onSnapshot(q, (snap) => cb(snap.docs.map(grupoDe)), (e) => cb([], e));
    },
    async criarGrupo(uid, { nome, descricao, icone }) {
      const ref = await F.addDoc(F.collection(db, "groups"), {
        name: nome, description: descricao || "", icon: icone, ownerId: uid,
        members: [uid], createdAt: F.serverTimestamp(), lastAt: F.serverTimestamp(), lastMessage: null
      });
      return ref.id;
    },
    entrarGrupo: (uid, gid) => F.updateDoc(F.doc(db, "groups", gid), { members: F.arrayUnion(uid) }),
    sairGrupo: (uid, gid) => F.updateDoc(F.doc(db, "groups", gid), { members: F.arrayRemove(uid) }),
    excluirGrupo: (gid) => F.deleteDoc(F.doc(db, "groups", gid)),

    ouvirMensagens(gid, cb) {
      const q = F.query(F.collection(db, "groups", gid, "messages"), F.orderBy("createdAt", "asc"), F.limitToLast(200));
      return F.onSnapshot(q, (snap) => cb(snap.docs.map((d) => {
        const m = d.data({ serverTimestamps: "estimate" });
        return { id: d.id, ...m, createdAt: ts(m.createdAt) };
      })), (e) => cb([], e));
    },
    async enviarMensagem(gid, perfil, texto) {
      await F.addDoc(F.collection(db, "groups", gid, "messages"), {
        uid: perfil.uid, name: perfil.name, text: texto, createdAt: F.serverTimestamp()
      });
      await F.updateDoc(F.doc(db, "groups", gid), {
        lastMessage: { name: perfil.name, text: texto.slice(0, 80) }, lastAt: F.serverTimestamp()
      });
    }
  };
}

/* ================= MODO DEMONSTRAÇÃO (localStorage) ================= */
function criarDemo() {
  const K = { sessao: "nv_demo_sessao", users: "nv_demo_users", groups: "nv_demo_groups", msgs: "nv_demo_msgs" };
  const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
  const gravar = (k, v) => { localStorage.setItem(k, JSON.stringify(v)); emitir(k); };
  const ouvintes = {};
  const emitir = (k) => (ouvintes[k] || []).forEach((f) => f());
  const ouvir = (k, f) => { (ouvintes[k] = ouvintes[k] || []).push(f); return () => { ouvintes[k] = ouvintes[k].filter((x) => x !== f); }; };
  window.addEventListener("storage", (e) => { if (e.key) emitir(e.key); });
  const novoId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  let pendente = null;

  const sessao = () => ler(K.sessao, null);
  const mudarGrupo = (gid, fn) => {
    const gs = ler(K.groups, []);
    const g = gs.find((x) => x.id === gid);
    if (!g) throw new Error("Grupo não encontrado.");
    fn(g);
    gravar(K.groups, gs);
  };

  return {
    onAuth(cb) { cb(sessao()); return ouvir(K.sessao, () => cb(sessao())); },
    async enviarCodigo(telefone) { pendente = telefone; },
    async confirmarCodigo(codigo) {
      if (!pendente) throw new Error("Envie o código primeiro.");
      if (codigo !== "123456") { const e = new Error("Código incorreto."); e.code = "auth/invalid-verification-code"; throw e; }
      gravar(K.sessao, { uid: "demo-" + pendente.replace(/\D/g, ""), phone: pendente });
      pendente = null;
    },
    async sair() { localStorage.removeItem(K.sessao); emitir(K.sessao); },

    async lerPerfil(uid) { const u = ler(K.users, {})[uid]; return u ? { uid, ...u } : null; },
    async salvarPerfil(uid, dados) { const us = ler(K.users, {}); us[uid] = { ...(us[uid] || {}), ...dados }; gravar(K.users, us); },

    ouvirGrupos(cb) {
      const enviar = () => cb(ler(K.groups, []).slice().sort((a, b) => b.lastAt - a.lastAt));
      enviar();
      return ouvir(K.groups, enviar);
    },
    async criarGrupo(uid, { nome, descricao, icone }) {
      const gs = ler(K.groups, []);
      const g = { id: novoId(), name: nome, description: descricao || "", icon: icone, ownerId: uid, members: [uid], createdAt: Date.now(), lastAt: Date.now(), lastMessage: null };
      gs.push(g); gravar(K.groups, gs);
      return g.id;
    },
    async entrarGrupo(uid, gid) { mudarGrupo(gid, (g) => { if (!g.members.includes(uid)) g.members.push(uid); }); },
    async sairGrupo(uid, gid) { mudarGrupo(gid, (g) => { g.members = g.members.filter((m) => m !== uid); }); },
    async excluirGrupo(gid) {
      gravar(K.groups, ler(K.groups, []).filter((g) => g.id !== gid));
      const ms = ler(K.msgs, {}); delete ms[gid]; gravar(K.msgs, ms);
    },

    ouvirMensagens(gid, cb) {
      const enviar = () => cb((ler(K.msgs, {})[gid] || []).slice(-200));
      enviar();
      return ouvir(K.msgs, enviar);
    },
    async enviarMensagem(gid, perfil, texto) {
      const ms = ler(K.msgs, {});
      (ms[gid] = ms[gid] || []).push({ id: novoId(), uid: perfil.uid, name: perfil.name, text: texto, createdAt: Date.now() });
      gravar(K.msgs, ms);
      mudarGrupo(gid, (g) => { g.lastMessage = { name: perfil.name, text: texto.slice(0, 80) }; g.lastAt = Date.now(); });
    }
  };
}

export const backend = usandoFirebase ? await criarFirebase() : criarDemo();
