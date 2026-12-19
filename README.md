# Ateliê Fabíola Santos — Catálogo Virtual (Versão para 500+ Fotos)

Site catálogo responsivo para papelaria artesanal e personalizada em **Paraisópolis - MG**, preparado para suportar **centenas ou milhares de fotos 100% gratuitamente** e abrir rápido no celular:

- **Abertura direta em Nosso Catálogo** com busca e filtro por categorias dinâmicas.
- **Paginação ("Carregar mais")** no Catálogo e na Galeria para manter o site super leve no 4G/celular mesmo com 500+ fotos.
- **Upload em lote (múltiplas fotos de uma vez)** na Galeria, com barra de progresso.
- **Hospedagem de imagens no Cloudinary (Plano Gratuito)** com otimização automática (`f_auto,q_auto`).
- **Coleções separadas no Firebase Firestore** (`produtos`, `galeria`, `depoimentos`, `siteData/config`) sem risco de atingir limite de 1 MB.
- **Botão minimalista de Pedir no WhatsApp** em cada produto + seção interativa de pedido rápido.
- **Mural de Carinho (Chat de Depoimentos)** com avaliação em estrelas e moderação completa.
- **Painel Administrativo** discreto no rodapé (*Acesso Restrito*), protegido por **Login com Google** exclusivo para `fabiolagoulart.odonto@gmail.com`.

---

## Como colocar no ar 100% gratuito (Firebase + Cloudinary + GitHub + Vercel)

### Passo 1 — Configurar o Cloudinary (para guardar 500+ fotos de graça)
1. Crie uma conta gratuita em [cloudinary.com](https://cloudinary.com/) (não exige cartão de crédito).
2. No **Dashboard**, copie o seu **Cloud Name**.
3. Clique na engrenagem (**Settings**) > **Upload** > **Upload presets** > **Add upload preset**.
4. Em **Signing Mode**, mude para **Unsigned**.
5. Escolha um nome (ex.: `atelie_catalogo`), clique em **Save** e copie esse nome.
6. Abra o arquivo `firebase-config.js` e cole o `cloudName` e o `uploadPreset` em `window.CLOUDINARY_CONFIG`.

### Passo 2 — Configurar o Firebase (Banco de Dados + Login com Google)
1. Acesse [console.firebase.google.com](https://console.firebase.google.com/) e crie um projeto gratuito.
2. Em **Criação > Authentication** > **Começar**, ative o provedor **Google** e salve.
3. Em **Criação > Firestore Database** > **Criar banco de dados**, inicie em modo de produção.
4. Na aba **Regras** do Firestore, apague o conteúdo padrão, cole todo o conteúdo do arquivo `firestore.rules` deste projeto e clique em **Publicar**.
5. Vá em **Configurações do projeto** (engrenagem) > **Seus aplicativos** > ícone da Web (`</>`) > registre o app e copie os dados para `window.FIREBASE_CONFIG` no arquivo `firebase-config.js`.

### Passo 3 — Subir no GitHub
1. Crie um repositório no [GitHub](https://github.com/new) (ex.: `atelie-fabiola-santos`).
2. Envie todos os arquivos desta pasta (`index.html`, `firebase-config.js`, `firestore.rules`, `vercel.json`, `README.md`, `.gitignore`).

### Passo 4 — Publicar na Vercel
1. Acesse [vercel.com](https://vercel.com), entre com sua conta do GitHub e clique em **Add New > Project**.
2. Selecione o repositório e clique em **Deploy** (não precisa configurar comando de build).
3. Copie o link gerado pela Vercel (ex.: `atelie-fabiola-santos.vercel.app`).
4. Volte ao **Firebase Console > Authentication > Settings > Authorized domains**, clique em **Add domain** e adicione o domínio da Vercel para liberar o Login com Google.

Pronto! Role até o rodapé do site, clique em **Acesso Restrito**, entre com `fabiolagoulart.odonto@gmail.com` e comece a subir seus produtos e fotos (inclusive várias fotos de uma vez na aba Galeria).
