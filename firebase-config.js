// =========================================================================
// CONFIGURAÇÃO DO FIREBASE + CLOUDINARY - ATELIÊ FABÍOLA SANTOS
// =========================================================================
// 1. FIREBASE (Banco de Dados + Login com Google - 100% Gratuito)
//    - Acesse https://console.firebase.google.com/ e crie um projeto.
//    - Adicione um app da Web (</>) e cole os dados abaixo.
//    - Em Authentication > Sign-in method, ative o provedor "Google".
//    - Em Authentication > Settings > Authorized domains, adicione o domínio
//      do seu site na Vercel (ex: seu-site.vercel.app).
//    - Em Firestore Database, crie o banco em modo de produção e cole as
//      regras do arquivo "firestore.rules".
//
// 2. CLOUDINARY (Hospedagem de 500+ Fotos - 100% Gratuito, sem cartão)
//    - Crie uma conta gratuita em https://cloudinary.com/
//    - No painel (Dashboard), copie o seu "Cloud Name".
//    - Vá em Settings (engrenagem) > Upload > Upload presets > Add upload preset.
//    - Em "Signing Mode", selecione "Unsigned".
//    - Dê um nome fácil (ex: atelie_catalogo), opcionalmente defina a pasta
//      (ex: atelie-fabiola) e clique em Save.
//    - Cole o Cloud Name e o Upload Preset abaixo.
// =========================================================================

window.FIREBASE_CONFIG = {
  apiKey: "COLE_SUA_API_KEY_AQUI",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_PROJETO.firebasestorage.app",
  messagingSenderId: "SEU_MESSAGING_SENDER_ID",
  appId: "SEU_APP_ID"
};

window.CLOUDINARY_CONFIG = {
  cloudName: "COLE_SEU_CLOUD_NAME_AQUI",
  uploadPreset: "COLE_SEU_UPLOAD_PRESET_AQUI"
};

// E-mail único autorizado a acessar o Painel Administrativo
window.ADMIN_EMAIL = "fabiolagoulart.odonto@gmail.com";
