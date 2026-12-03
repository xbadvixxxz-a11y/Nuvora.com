# Nuvora — Eletrônicos importados + Comunidade

Site estático (HTML, CSS e JavaScript) publicado pelo GitHub Pages, com quatro abas:

- **Início** — apresentação, categorias, comunidade, newsletter, como funciona e dúvidas.
- **Loja** — catálogo de eletrônicos com busca, filtros, carrinho e checkout (pedido pelo WhatsApp).
- **Comunidade** — grupos criados pelos usuários com chat em tempo real.
- **Perfil** — login só com o número do celular (código por SMS), foto, nome, @usuário e bio.

## Como editar

| O que mudar | Arquivo |
|---|---|
| Produtos e categorias | `assets/js/products.js` |
| WhatsApp, e-mail, frete, Pix, parcelas e **Firebase** | `assets/js/config.js` |
| Cores e visual | `assets/css/style.css` e `assets/css/community.css` |
| Textos das seções | `index.html` |

Enquanto não houver produtos cadastrados, a aba Loja mostra a mensagem "Nossos eletrônicos estão chegando".
Para adicionar foto a um produto, coloque a imagem em `assets/img/produtos/` e use `imagem: "assets/img/produtos/arquivo.jpg"`.

## Ativar login por SMS e chats reais (Firebase)

Hoje o site roda **sem Firebase** (modo local): a pessoa entra só informando o número do celular, sem código,
e perfil, grupos e mensagens ficam salvos no próprio aparelho.
Se no futuro quiser login por SMS e conversas compartilhadas entre pessoas, siga os passos abaixo.


1. Acesse <https://console.firebase.google.com>, clique em **Criar projeto** (pode desativar o Google Analytics).
2. **Authentication → Começar → Método de login → Telefone → Ativar → Salvar.**
3. **Authentication → Configurações → Domínios autorizados → Adicionar domínio:** `xbadvixxxz-a11y.github.io`
4. **Firestore Database → Criar banco de dados** (modo de produção, região `southamerica-east1`).
5. **Firestore Database → Regras:** apague o conteúdo, cole o arquivo [`firestore.rules`](firestore.rules) e clique em **Publicar**.
6. **Configurações do projeto (⚙️) → Seus apps → Web (`</>`)** → registre o app e copie os valores
   `apiKey`, `authDomain`, `projectId` e `appId` para o bloco `firebase` em `assets/js/config.js`.
7. Envie a alteração para o GitHub. Pronto: o login passa a mandar SMS de verdade e os grupos ficam compartilhados.

Observações:
- O plano gratuito (Spark) tem um limite diário de SMS. Para volume maior, ative o faturamento no Firebase.
- Para testar sem gastar SMS: **Authentication → Método de login → Telefone → Números de telefone para teste**.
- As fotos de perfil são reduzidas para 256×256 e salvas no próprio Firestore (não precisa do Firebase Storage).
- Os valores de configuração web do Firebase não são secretos; a proteção dos dados vem das regras em `firestore.rules`.
