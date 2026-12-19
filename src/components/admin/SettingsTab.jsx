import React, { useEffect, useState } from 'react';
import { Download, Upload, Save, Loader2 } from 'lucide-react';
import { translateFirebaseError } from '../../config/firebase';
import { saveStoreSettings, restoreBackupJson } from '../../services/database';
import { isValidHttpUrl } from '../../utils/formatters';

export default function SettingsTab({
  settings,
  categories,
  products,
  gallery,
  reviews,
  orders,
  notify,
  requestConfirm,
}) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.instagram && !isValidHttpUrl(form.instagram)) {
      notify('error', 'O link do Instagram precisa começar com https://');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveStoreSettings(form);
      setForm(saved);
      notify('success', 'Configurações e textos da loja salvos com sucesso!');
    } catch (err) {
      notify('error', translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: '4.0.0',
      settings,
      categories,
      products,
      gallery,
      reviews,
      orders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-atelie-fabiola-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Backup JSON exportado com sucesso!');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    let parsed;
    try {
      const text = await file.text();
      parsed = JSON.parse(text);
    } catch {
      notify('error', 'Arquivo inválido. Selecione um backup .json válido.');
      return;
    }

    const totalFound =
      (parsed.products?.length || 0) +
      (parsed.categories?.length || 0) +
      (parsed.gallery?.length || 0) +
      (parsed.reviews?.length || 0) +
      (parsed.orders?.length || 0);

    requestConfirm({
      title: 'Restaurar backup JSON',
      message: `Foram encontrados ${totalFound} registros no arquivo "${file.name}". Deseja mesclar/restaurar esses dados no Firestore?`,
      confirmLabel: 'Restaurar dados',
      danger: false,
      onConfirm: async () => {
        setRestoring(true);
        try {
          const count = await restoreBackupJson(parsed);
          notify('success', `Backup restaurado (${count} itens processados).`);
        } catch (err) {
          notify('error', translateFirebaseError(err));
        } finally {
          setRestoring(false);
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4"
      >
        <h3 className="font-serif font-semibold text-lg text-brand-900">
          Dados da Loja e Conteúdo do Site
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Nome da Marca
            </label>
            <input
              type="text"
              required
              value={form.brandName || ''}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Subtítulo do Cabeçalho
            </label>
            <input
              type="text"
              value={form.subtitle || ''}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              WhatsApp (55 + DDD + 9 dígitos, só números)
            </label>
            <input
              type="text"
              value={form.whatsapp || ''}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="5535997360418"
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Link do Instagram
            </label>
            <input
              type="text"
              value={form.instagram || ''}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              placeholder="https://www.instagram.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Cidade / Região
            </label>
            <input
              type="text"
              value={form.city || ''}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Horário de Atendimento
            </label>
            <input
              type="text"
              value={form.businessHours || ''}
              onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Selo do Topo (Catálogo)
            </label>
            <input
              type="text"
              value={form.heroBadge || ''}
              onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Título Principal (Catálogo)
            </label>
            <input
              type="text"
              value={form.heroTitle || ''}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">
            Descrição Principal do Catálogo
          </label>
          <textarea
            rows={2}
            value={form.heroDescription || ''}
            onChange={(e) => setForm({ ...form, heroDescription: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">
            Aviso de Entrega / Retirada (Passo 4)
          </label>
          <input
            type="text"
            value={form.deliveryNotice || ''}
            onChange={(e) => setForm({ ...form, deliveryNotice: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Salvando...' : 'Salvar Configurações'}
        </button>
      </form>

      <div className="bg-white p-5 rounded-2xl border border-brand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-serif font-semibold text-base text-brand-900">
            Backup e Restauração (JSON)
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Exporte ou restaure todos os produtos, categorias, galeria, pedidos,
            depoimentos e configurações.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-4 py-2.5 rounded-full border border-brand-300 text-brand-800 hover:bg-brand-50 text-xs sm:text-sm font-medium inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Exportar JSON
          </button>

          <label className="px-4 py-2.5 rounded-full bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer">
            {restoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{restoring ? 'Restaurando...' : 'Restaurar JSON'}</span>
            <input
              type="file"
              accept="application/json,.json"
              disabled={restoring}
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
