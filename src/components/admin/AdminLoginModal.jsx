import React, { useState } from 'react';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { Lock, X, Mail, KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import { auth, googleProvider, translateFirebaseError } from '../../config/firebase';
import { checkIsUserAdmin, recordAdminLogin } from '../../services/database';
import { isValidEmail } from '../../utils/formatters';

export default function AdminLoginModal({ onClose, onSuccess, initialError = '' }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [infoMsg, setInfoMsg] = useState('');

  const verifyAndFinishLogin = async (firebaseUser) => {
    const { authorized, role } = await checkIsUserAdmin(firebaseUser.email);
    if (!authorized) {
      await signOut(auth);
      setError(
        `A conta ${firebaseUser.email} não está autorizada para acessar o Painel Administrativo.`
      );
      return;
    }
    await recordAdminLogin(firebaseUser);
    onSuccess?.(firebaseUser, role);
  };

  const handleGoogleLogin = async () => {
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      await verifyAndFinishLogin(res.user);
    } catch (err) {
      console.error('Erro no login Google:', err);
      setError(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (!isValidEmail(email)) {
      setError('Digite um endereço de e-mail válido.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Digite sua senha (mínimo de 6 caracteres).');
      return;
    }
    setLoading(true);
    try {
      const res = await signInWithEmailAndPassword(auth, email.trim(), password);
      await verifyAndFinishLogin(res.user);
    } catch (err) {
      console.error('Erro no login com e-mail:', err);
      setError(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (!isValidEmail(email)) {
      setError('Informe o e-mail cadastrado para receber o link de redefinição.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(
        'Se este e-mail possuir acesso por senha no Firebase, enviamos um link de redefinição para sua caixa de entrada (verifique também o spam).'
      );
    } catch (err) {
      console.error('Erro ao recuperar senha:', err);
      setError(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-brand-100">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela de login"
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-brand-900">
            {mode === 'login' ? 'Painel Administrativo' : 'Recuperar Senha'}
          </h2>
          <p className="text-sm text-stone-600 mt-1.5">
            {mode === 'login'
              ? 'Acesso exclusivo da equipe autorizada para gerenciar o catálogo, pedidos e conteúdo.'
              : 'Informe seu e-mail administrativo para receber o link de redefinição de senha.'}
          </p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
            {error}
          </div>
        )}

        {infoMsg && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{infoMsg}</span>
          </div>
        )}

        {mode === 'login' ? (
          <div className="mt-6 space-y-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full py-3 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Entrar com o Google</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-stone-200" />
              <span className="px-3 text-[11px] uppercase tracking-wider text-stone-400">
                ou e-mail e senha
              </span>
              <div className="flex-grow border-t border-stone-200" />
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-mail administrativo"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Senha"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl border border-brand-300 text-brand-800 hover:bg-brand-50 text-sm font-semibold transition-colors disabled:opacity-60"
              >
                Entrar com E-mail e Senha
              </button>
            </form>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setInfoMsg('');
                }}
                className="text-xs text-brand-700 hover:underline font-medium"
              >
                Esqueci minha senha
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePasswordReset} className="mt-6 space-y-3.5">
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Digite seu e-mail"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {loading ? 'Enviando...' : 'Enviar link de recuperação'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfoMsg('');
              }}
              className="w-full py-2 text-xs text-stone-600 hover:text-brand-800 font-medium"
            >
              Voltar para o login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
