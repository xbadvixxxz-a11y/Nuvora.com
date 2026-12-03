/* ============================================================
   CATÁLOGO DE PRODUTOS
   Produtos de demonstração — substitua pelos seus quando tiver
   os fornecedores. Campos:
     id, nome, categoria, preco, precoAntigo (opcional),
     imagem (caminho/URL da foto; opcional — sem foto usa o ícone),
     icone (emoji de reserva), descricao, destaque (true/false),
     estoque (número), tags (lista)
   ============================================================ */
window.NUVORA_CATEGORIAS = [
  { id: "eletronicos", nome: "Eletrônicos", icone: "🎧" },
  { id: "gadgets",     nome: "Gadgets",     icone: "⌚" },
  { id: "casa",        nome: "Casa & Decor", icone: "💡" },
  { id: "acessorios",  nome: "Acessórios",  icone: "🕶️" },
  { id: "beleza",      nome: "Beleza",      icone: "✨" },
  { id: "games",       nome: "Games",       icone: "🎮" }
];

window.NUVORA_PRODUTOS = [
  { id: "fone-bt-pro", nome: "Fone Bluetooth Pro ANC", categoria: "eletronicos", preco: 189.9, precoAntigo: 279.9, icone: "🎧", destaque: true, estoque: 12,
    descricao: "Cancelamento de ruído ativo, até 30h de bateria com o case e conexão Bluetooth 5.3 estável.", tags: ["mais vendido"] },
  { id: "smartwatch-x8", nome: "Smartwatch X8 Ultra", categoria: "gadgets", preco: 229.9, precoAntigo: 349.9, icone: "⌚", destaque: true, estoque: 8,
    descricao: "Tela AMOLED 2\", monitor cardíaco, oxigenação, mais de 100 modos esportivos e notificações do celular.", tags: ["novo"] },
  { id: "luminaria-lua", nome: "Luminária Lua 3D", categoria: "casa", preco: 89.9, precoAntigo: 129.9, icone: "🌙", destaque: true, estoque: 20,
    descricao: "Impressa em 3D, 16 cores com controle remoto e bateria recarregável via USB-C.", tags: [] },
  { id: "fita-led-rgb", nome: "Fita LED RGB Smart 10m", categoria: "casa", preco: 69.9, icone: "🌈", estoque: 30,
    descricao: "Controle pelo app ou por voz, sincroniza com música e possui milhões de cores.", tags: [] },
  { id: "caixa-som-mini", nome: "Caixa de Som Mini 360°", categoria: "eletronicos", preco: 119.9, precoAntigo: 159.9, icone: "🔊", estoque: 15,
    descricao: "Som 360°, resistência à água IPX7 e 12h de reprodução contínua.", tags: [] },
  { id: "carregador-magsafe", nome: "Carregador Magnético 3 em 1", categoria: "gadgets", preco: 139.9, icone: "🔋", destaque: true, estoque: 10,
    descricao: "Carrega celular, relógio e fones ao mesmo tempo, com base dobrável para viagens.", tags: ["novo"] },
  { id: "oculos-polarizado", nome: "Óculos de Sol Polarizado", categoria: "acessorios", preco: 79.9, precoAntigo: 119.9, icone: "🕶️", estoque: 25,
    descricao: "Lentes polarizadas com proteção UV400 e armação leve em TR90.", tags: [] },
  { id: "mochila-antifurto", nome: "Mochila Antifurto USB", categoria: "acessorios", preco: 159.9, icone: "🎒", estoque: 9,
    descricao: "Zíper oculto, entrada USB para power bank e compartimento para notebook de até 15,6\".", tags: [] },
  { id: "escova-facial", nome: "Escova de Limpeza Facial Sônica", categoria: "beleza", preco: 99.9, precoAntigo: 149.9, icone: "🫧", estoque: 14,
    descricao: "Silicone macio, 5 níveis de intensidade e resistente à água.", tags: [] },
  { id: "massageador", nome: "Massageador Muscular Portátil", categoria: "beleza", preco: 199.9, precoAntigo: 299.9, icone: "💆", destaque: true, estoque: 6,
    descricao: "6 ponteiras, 30 níveis de velocidade e motor silencioso de alto torque.", tags: ["oferta"] },
  { id: "controle-gamer", nome: "Controle Gamer Sem Fio", categoria: "games", preco: 179.9, icone: "🎮", estoque: 11,
    descricao: "Compatível com PC, Android e consoles; vibração dupla e bateria de 20h.", tags: [] },
  { id: "teclado-mecanico", nome: "Teclado Mecânico RGB 65%", categoria: "games", preco: 249.9, precoAntigo: 329.9, icone: "⌨️", estoque: 7,
    descricao: "Switches hot-swap, iluminação RGB por tecla e conexão com fio ou sem fio.", tags: ["mais vendido"] },
  { id: "projetor-galaxia", nome: "Projetor Galáxia", categoria: "casa", preco: 149.9, icone: "🌌", estoque: 13,
    descricao: "Projeta nebulosas e estrelas no teto, com timer e caixa de som Bluetooth.", tags: [] },
  { id: "power-bank", nome: "Power Bank 20.000mAh", categoria: "eletronicos", preco: 129.9, icone: "🔌", estoque: 18,
    descricao: "Carregamento rápido 22,5W, duas saídas USB e uma USB-C.", tags: [] },
  { id: "mini-drone", nome: "Mini Drone com Câmera", categoria: "gadgets", preco: 299.9, precoAntigo: 449.9, icone: "🚁", estoque: 5,
    descricao: "Câmera HD, estabilização de altitude, dobrável e controle pelo celular.", tags: ["oferta"] },
  { id: "relogio-classico", nome: "Relógio Minimalista Black", categoria: "acessorios", preco: 109.9, icone: "🕰️", estoque: 16,
    descricao: "Caixa em aço inoxidável preto, pulseira de malha e resistência à água 3ATM.", tags: [] }
];
