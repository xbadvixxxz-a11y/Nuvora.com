/* ============================================================
   CONFIGURAÇÕES DA LOJA NUVORA
   Edite aqui os dados de contato e pagamento.
   ============================================================ */
window.NUVORA_CONFIG = {
  nomeLoja: "Nuvora",
  // Número do WhatsApp que recebe os pedidos (somente dígitos, com DDI 55 + DDD).
  // Ex.: "5511999999999". Deixe vazio enquanto não tiver o número.
  whatsapp: "",
  email: "contato@nuvora.com",
  instagram: "https://instagram.com/",
  freteGratisAcimaDe: 299,   // R$ — valor mínimo para frete grátis
  valorFrete: 24.9,          // R$ — frete padrão abaixo do mínimo
  descontoPix: 0.05,         // 5% de desconto no Pix
  parcelasSemJuros: 6,

  /* ----------------------------------------------------------
     FIREBASE — login por celular e comunidade (grupos e chats)
     Enquanto estiver vazio, o site roda em MODO DEMONSTRAÇÃO:
     login com código 123456 e dados salvos só no aparelho.
     Veja o passo a passo no README.md.
     ---------------------------------------------------------- */
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    appId: ""
  }
};
