/* ============================================================
   CATÁLOGO DE ELETRÔNICOS
   A lista de produtos está vazia — a loja mostra "em breve"
   até você cadastrar o primeiro. Modelo de produto:

   {
     id: "fone-xyz",                 // único, sem espaços
     nome: "Fone Bluetooth XYZ",
     categoria: "audio",             // id de uma categoria abaixo
     preco: 189.9,
     precoAntigo: 249.9,             // opcional (mostra % de desconto)
     imagem: "assets/img/produtos/fone-xyz.jpg", // opcional
     icone: "🎧",                    // usado quando não há imagem
     descricao: "Descrição do produto.",
     destaque: true,                 // aparece primeiro
     estoque: 10,
     tags: ["novo"]                  // opcional: "novo", "oferta"...
   }
   ============================================================ */
window.NUVORA_CATEGORIAS = [
  { id: "celulares",   nome: "Celulares & Acessórios", icone: "📱" },
  { id: "audio",       nome: "Áudio",                  icone: "🎧" },
  { id: "smartwatches",nome: "Smartwatches",           icone: "⌚" },
  { id: "energia",     nome: "Carregadores",           icone: "🔋" },
  { id: "informatica", nome: "Informática",            icone: "💻" },
  { id: "games",       nome: "Games",                  icone: "🎮" },
  { id: "smart-home",  nome: "Casa Inteligente",       icone: "💡" },
  { id: "cameras",     nome: "Câmeras & Drones",       icone: "📷" }
];

window.NUVORA_PRODUTOS = [
  // Cadastre aqui os seus produtos
];
