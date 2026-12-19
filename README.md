# Ateliê Fabíola Santos — Catálogo & Sistema Administrativo (v4.0)

Aplicação web completa em **React + Vite + Tailwind CSS + Firebase (Auth & Firestore) + Cloudinary**, pronta para deploy na **Vercel** via **GitHub**.

## Passo Obrigatório no Firebase Console
1. Abra **Firebase Console > Firestore Database > Regras**.
2. Cole todo o conteúdo de `firestore.rules` e clique em **Publicar**.
3. Em **Cloudinary > Settings > Upload > Upload presets**, confirme que `atelie_catalogo` está em modo **Unsigned**.

## Instalação e Execução Local
```bash
npm install
cp .env.example .env
npm run dev
npm run build
```
