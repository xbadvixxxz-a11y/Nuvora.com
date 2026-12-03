# Nuvora — Loja Online de Importados

Site estático (HTML, CSS e JavaScript puros) publicado pelo GitHub Pages.

## Como editar

| O que mudar | Arquivo |
|---|---|
| Produtos, preços, fotos e categorias | `assets/js/products.js` |
| WhatsApp, e-mail, Instagram, frete, desconto Pix, parcelas | `assets/js/config.js` |
| Cores e visual | `assets/css/style.css` (variáveis no topo) |
| Textos das seções | `index.html` |
| Logo | `assets/img/logo.png` e `assets/img/icon.png` |

### Adicionar foto a um produto
Coloque a imagem em `assets/img/produtos/` e informe o caminho no produto:
```js
imagem: "assets/img/produtos/fone.jpg"
```
Sem foto, o produto mostra o ícone (emoji) definido em `icone`.

### Receber pedidos pelo WhatsApp
Em `assets/js/config.js`, preencha `whatsapp: "55DDDNUMERO"`. Ao finalizar a compra,
o cliente é levado ao WhatsApp com o resumo completo do pedido.

## Funcionalidades
- Catálogo com busca, filtro por categoria e ordenação
- Página de detalhes do produto (janela)
- Carrinho salvo no navegador, com barra de frete grátis
- Checkout com dados de entrega, forma de pagamento e desconto no Pix
- Faixa de oferta com contagem regressiva, newsletter, "como funciona" e FAQ
- Layout responsivo (celular, tablet e computador)
