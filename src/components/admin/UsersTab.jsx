import React, { useState } from 'react';
import { UserPlus, ShieldCheck, Trash2, Power, Loader2, Crown } from 'lucide-react';
import { OWNER_EMAIL, translateFirebaseError } from '../../config/firebase';
import { saveAdminUser, deleteAdminUser } from '../../services/database';
import { isValidEmail, formatDateTimeBr } from '../../utils/formatters';

export default function UsersTab({
  admins,
  currentUserEmail,
  notify,
  requestConfirm,
}) {
  const [form, setForm] = useState({ name: '', email: '', role: 'admin' });
  const [saving, setSaving] = useState(false);

  const isCurrentOwner =
    String(currentUserEmail || '').toLowerCase() === OWNER_EMAIL;

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (!isValidEmail(email)) {
      notify('error', 'Digite um e-mail Google ou Firebase válido.');
      return;
    }

    setSaving(true);
    try {
      await saveAdminUser({
        email,
        name: form.name.trim() || 'Administradora',
        role: form.role,
        active: true,
      });
      setForm({ name: '', email: '', role: 'admin' });
      notify(
        'success',
        `Acesso autorizado para ${email}! Essa pessoa já pode entrar com Google ou E-mail/Senha.`
      );
    } catch (err) {
      notify('error', translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (adm) => {
    if (adm.email === OWNER_EMAIL) return;
    try {
      await saveAdminUser({ ...adm, active: !adm.active });
      notify(
        'success',
        adm.active ? `Acesso de ${adm.email} desativado.` : `Acesso de ${adm.email} reativado.`
      );
    } catch (err) {
      notify('error', translateFirebaseError(err));
    }
  };

  const handleDelete = (adm) => {
    if (adm.email === OWNER_EMAIL) return;
    requestConfirm({
      title: 'Remover administrador',
      message: `Revogar permanentemente o acesso administrativo de ${adm.email}?`,
      confirmLabel: 'Remover',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteAdminUser(adm.email);
          notify('success', `Usuário ${adm.email} removido.`);
        } catch (err) {
          notify('error', translateFirebaseError(err));
        }
      },
    });
  };

  const displayList = admins.some((a) => a.email === OWNER_EMAIL)
    ? admins
    : [
        {
          id: OWNER_EMAIL,
          email: OWNER_EMAIL,
          name: 'Proprietária (Principal)',
          role: 'owner',
          active: true,
        },
        ...admins,
      ];

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAddAdmin}
        className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4"
      >
        <div>
          <h3 className="font-serif font-semibold text-lg text-brand-900">
            Autorizar Novo Administrador
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            Cadastre o e-mail Google de quem poderá acessar este painel e
            gerenciar produtos, pedidos e galeria. As permissões são validadas
            diretamente nas regras de segurança do Firestore.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nome (ex: Gustavo)"
            className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
          />
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="email@gmail.com"
            className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm bg-white"
          >
            <option value="admin">Administrador</option>
            <option value="editor">Editor de Catálogo</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
          Autorizar Usuário
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-brand-100 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-brand-100 bg-cream-50">
          <h4 className="font-serif font-semibold text-base text-brand-900">
            Usuários com Acesso ao Painel ({displayList.length})
          </h4>
        </div>
        <div className="divide-y divide-brand-100">
          {displayList.map((adm) => {
            const isOwnerRow = adm.email === OWNER_EMAIL;
            return (
              <div
                key={adm.email}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-brand-900">
                      {adm.name || 'Administradora'}
                    </span>
                    {isOwnerRow ? (
                      <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-800 font-medium">
                        <Crown className="w-3 h-3" /> Proprietária
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 font-medium">
                        <ShieldCheck className="w-3 h-3" />
                        {adm.role === 'editor' ? 'Editor' : 'Admin'}
                      </span>
                    )}
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        adm.active !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {adm.active !== false ? 'Ativo' : 'Bloqueado'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 truncate mt-0.5">{adm.email}</p>
                  {adm.lastLoginAt && (
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      Último acesso: {formatDateTimeBr(adm.lastLoginAt)}
                    </p>
                  )}
                </div>

                {!isOwnerRow && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(adm)}
                      className="px-3 py-1.5 rounded-full border border-brand-200 text-xs font-medium text-stone-700 hover:bg-brand-50 inline-flex items-center gap-1"
                    >
                      <Power className="w-3.5 h-3.5" />
                      {adm.active !== false ? 'Desativar' : 'Reativar'}
                    </button>
                    {isCurrentOwner && (
                      <button
                        type="button"
                        onClick={() => handleDelete(adm)}
                        aria-label="Remover usuário"
                        className="p-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
