import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

function cleanEnv(val) {
  return typeof val === 'string' ? val.trim() : '';
}

const firebaseConfig = {
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket:
    cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
    cleanEnv(import.meta.env.VITE_FIREBASE_ORAGE_BUCKET),
  messagingSenderId:
    cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    cleanEnv(import.meta.env.VITE_FIREBASE_NG_SENDER_ID),
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID),
};

export function getMissingFirebaseEnvVars() {
  const required = [
    ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
    ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
    ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
    ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
  ];
  return required.filter(([, val]) => !val).map(([key]) => key);
}

export const isFirebaseConfigured = getMissingFirebaseEnvVars().length === 0;

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = getFirestore(app);

export const OWNER_EMAIL = (
  cleanEnv(import.meta.env.VITE_ADMIN_EMAIL) || 'fabiolagoulart.odonto@gmail.com'
).toLowerCase();

export function translateFirebaseError(err) {
  const code = err?.code || '';
  const msg = err?.message || '';

  if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
    return 'Permissão negada no Firestore (permission-denied). Publique o arquivo firestore.rules atualizado no Firebase Console > Firestore Database > Regras.';
  }
  if (code === 'unavailable') {
    return 'Sem conexão com o banco de dados. Verifique sua internet e tente novamente.';
  }
  if (code === 'not-found') {
    return 'Registro não encontrado no banco de dados.';
  }
  if (code === 'failed-precondition') {
    return 'O banco de dados precisa de índice ou configuração adicional no Firebase Console.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Este domínio não está autorizado no Firebase. Adicione-o em Firebase Console > Authentication > Configurações > Domínios autorizados.';
  }
  if (code === 'auth/api-key-not-valid' || code === 'auth/invalid-api-key') {
    return 'Chave VITE_FIREBASE_API_KEY inválida. Confira a apiKey no Firebase Console e atualize na Vercel.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Login cancelado antes da conclusão.';
  }
  if (code === 'auth/popup-blocked') {
    return 'O navegador bloqueou a janela de login do Google. Permita pop-ups para este site e tente novamente.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'E-mail ou senha incorretos.';
  }
  if (code === 'auth/invalid-email') {
    return 'Endereço de e-mail inválido.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Muitas tentativas em sequência. Aguarde alguns minutos e tente novamente.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Este método de login ainda não está ativado no Firebase Console > Authentication > Método de login.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Erro de rede ao conectar com o Firebase. Verifique sua internet.';
  }

  return msg || 'Ocorreu um erro inesperado ao comunicar com o servidor.';
}
