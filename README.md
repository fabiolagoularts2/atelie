# Ateliê Fabíola Santos — Projeto Completo (React + Vite + Tailwind + Firebase + Cloudinary)

Estrutura profissional completa com pasta `src/`, variáveis de ambiente seguras (`.env`), autenticação oficial do Google via Firebase SDK (`firebase/auth`), banco de dados em coleções separadas (`firebase/firestore`) e hospedagem de 500+ fotos gratuitas no Cloudinary.

## Estrutura do Projeto
```text
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── vercel.json
├── firestore.rules
├── .env.example
├── .gitignore
└── src/
    ├── main.jsx
    ├── index.css
    ├── firebase.js
    ├── cloudinary.js
    └── App.jsx
```

## Como subir no GitHub e colocar online na Vercel (100% Gratuito)

### 1. Subir no GitHub
Envie todos os arquivos deste ZIP para um repositório no GitHub (o arquivo `.env` fica protegido pelo `.gitignore` para nunca expor suas chaves no código).

### 2. Configurar na Vercel (Variáveis de Ambiente Seguras)
1. Importe o repositório na **Vercel** (ela detecta automaticamente **Vite**).
2. Antes de clicar em **Deploy**, abra **Environment Variables** e adicione as chaves listadas no arquivo `.env.example`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_CLOUDINARY_CLOUD_NAME`
   - `VITE_CLOUDINARY_UPLOAD_PRESET`
   - `VITE_ADMIN_EMAIL` = `fabiolagoulart.odonto@gmail.com`
3. Clique em **Deploy**.

### 3. Liberar o Login com Google e Regras do Firestore
1. No **Firebase Console > Authentication > Settings > Authorized domains**, adicione o domínio gerado pela Vercel (ex.: `seu-site.vercel.app`).
2. No **Firebase Console > Firestore Database > Regras**, cole o conteúdo do arquivo `firestore.rules` e clique em **Publicar**.
