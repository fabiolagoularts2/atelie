import React, { useState } from 'react';
import {
  Package,
  FolderOpen,
  Image as ImageIcon,
  ShoppingBag,
  Heart,
  Users,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Copy,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import {
  isCloudinaryConfigured,
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_UPLOAD_PRESET,
} from '../../config/cloudinary';
import {
  isFirebaseConfigured,
  getMissingFirebaseEnvVars,
  translateFirebaseError,
} from '../../config/firebase';
import { runFirestoreHealthCheck } from '../../services/database';
import { FIRESTORE_RULES_SNIPPET, ORDER_STATUS_OPTIONS } from '../../utils/constants';
import { formatDateTimeBr } from '../../utils/formatters';

export default function DashboardTab({
  products,
  categories,
  categoryNames,
  gallery,
  orders,
  reviews,
  admins,
  firestoreError,
  onNavigateTab,
  notify,
}) {
  const [testingHealth, setTestingHealth] = useState(false);
  const [healthResult, setHealthResult] = useState(null);

  const pendingReviews = reviews.filter((r) => !r.approved);
  const newOrders = orders.filter((o) => o.status === 'novo');
  const activeProducts = products.filter((p) => p.active !== false);

  const categoryStats = categoryNames.map((name) => {
    const prodCount = products.filter((p) => p.category === name).length;
    const galCount = gallery.filter((g) => g.category === name).length;
    return { name, prodCount, galCount, total: prodCount + galCount };
  });
  const maxCatTotal = Math.max(1, ...categoryStats.map((c) => c.total));

  const handleRunHealthCheck = async () => {
    setTestingHealth(true);
    setHealthResult(null);
    try {
      await runFirestoreHealthCheck();
      setHealthResult({
        ok: true,
        message:
          'Leitura e escrita no Firestore funcionando perfeitamente com suas credenciais administrativas!',
      });
      notify('success', 'Conexão e permissões do Firestore verificadas com sucesso.');
    } catch (err) {
      const msg = translateFirebaseError(err);
      setHealthResult({ ok: false, message: msg });
      notify('error', msg);
    } finally {
      setTestingHealth(false);
    }
  };

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      notify(
        'success',
        'Regras do Firestore copiadas! Cole em Firebase Console > Firestore Database > Regras > Publicar.'
      );
    } catch {
      notify('error', 'Não foi possível copiar automaticamente. Abra o arquivo firestore.rules no projeto.');
    }
  };

  const missingFirebase = getMissingFirebaseEnvVars();

  const kpis = [
    {
      label: 'Produtos no Catálogo',
      value: products.length,
      sub: `${activeProducts.length} visíveis na loja`,
      icon: Package,
      tab: 'produtos',
    },
    {
      label: 'Pedidos Recebidos',
      value: orders.length,
      sub: `${newOrders.length} novo(s) pendente(s)`,
      icon: ShoppingBag,
      tab: 'pedidos',
    },
    {
      label: 'Fotos na Galeria',
      value: gallery.length,
      sub: `${categories.length || categoryNames.length} categorias`,
      icon: ImageIcon,
      tab: 'galeria',
    },
    {
      label: 'Depoimentos',
      value: reviews.length,
      sub: `${pendingReviews.length} aguardando aprovação`,
      icon: Heart,
      tab: 'depoimentos',
    },
    {
      label: 'Categorias Salvas',
      value: categories.length,
      sub: categories.length === 0 ? 'Usando lista padrão' : 'Personalizadas no banco',
      icon: FolderOpen,
      tab: 'categorias',
    },
    {
      label: 'Equipe / Admins',
      value: Math.max(1, admins.length),
      sub: 'Contas autorizadas',
      icon: Users,
      tab: 'usuarios',
    },
  ];

  return (
    <div className="space-y-6">
      {firestoreError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-semibold">
                Atenção: Erro de permissão ou conexão no Firestore
              </p>
              <p>{firestoreError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyRules}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-medium"
          >
            <Copy className="w-3.5 h-3.5" />
            Copiar firestore.rules para publicar no Firebase
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigateTab(item.tab)}
              className="text-left bg-white p-4 sm:p-5 rounded-2xl border border-brand-100 hover:border-brand-300 shadow-sm transition-all flex items-center justify-between gap-3 group"
            >
              <div>
                <p className="text-xs font-medium text-stone-500">{item.label}</p>
                <p className="font-serif text-2xl sm:text-3xl font-bold text-brand-900 mt-1">
                  {item.value}
                </p>
                <p className="text-xs text-stone-500 mt-1">{item.sub}</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0 group-hover:bg-brand-700 group-hover:text-white transition-colors">
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-semibold text-base sm:text-lg text-brand-900">
              Distribuição por Categoria
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('categorias')}
              className="text-xs text-brand-700 hover:underline inline-flex items-center gap-1"
            >
              Gerenciar <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {categoryStats.map((cat) => (
              <div key={cat.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700 truncate pr-2">
                    {cat.name}
                  </span>
                  <span className="text-stone-500 shrink-0">
                    {cat.prodCount} prod. · {cat.galCount} fotos
                  </span>
                </div>
                <div className="h-2 rounded-full bg-cream-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all"
                    style={{
                      width: `${Math.max(4, Math.round((cat.total / maxCatTotal) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-semibold text-base sm:text-lg text-brand-900">
              Últimos Pedidos Recebidos
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('pedidos')}
              className="text-xs text-brand-700 hover:underline inline-flex items-center gap-1"
            >
              Ver todos <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {orders.length === 0 ? (
            <p className="text-xs sm:text-sm text-stone-500 py-6 text-center bg-cream-50 rounded-xl border border-dashed border-brand-200">
              Nenhum pedido registrado pelo formulário do site ainda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {orders.slice(0, 5).map((ord) => {
                const st =
                  ORDER_STATUS_OPTIONS.find((s) => s.value === ord.status) ||
                  ORDER_STATUS_OPTIONS[0];
                return (
                  <div
                    key={ord.id}
                    className="p-3 rounded-xl bg-cream-50 border border-brand-100 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-brand-900 truncate">
                        {ord.name}
                      </p>
                      <p className="text-xs text-stone-500 truncate">
                        {ord.category}
                        {ord.theme ? ` · ${ord.theme}` : ''}
                      </p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        {formatDateTimeBr(ord.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium shrink-0 ${st.badgeClass}`}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif font-semibold text-base sm:text-lg text-brand-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-600" />
              Diagnóstico de Integrações (Tempo Real)
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Verifique se o Firebase, as regras do Firestore e o Cloudinary estão operando corretamente.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyRules}
              className="px-3.5 py-2 rounded-full border border-brand-200 text-brand-800 hover:bg-brand-50 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar firestore.rules
            </button>
            <button
              type="button"
              disabled={testingHealth}
              onClick={handleRunHealthCheck}
              className="px-4 py-2 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${testingHealth ? 'animate-spin' : ''}`}
              />
              {testingHealth ? 'Testando banco...' : 'Testar Gravação no Firestore'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-cream-50 border border-brand-100">
            <p className="font-semibold text-stone-700">Variáveis Firebase</p>
            {isFirebaseConfigured ? (
              <p className="text-emerald-700 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Configuradas
              </p>
            ) : (
              <p className="text-red-700 mt-1">
                Faltando: {missingFirebase.join(', ')}
              </p>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-cream-50 border border-brand-100">
            <p className="font-semibold text-stone-700">Cloudinary (Imagens)</p>
            {isCloudinaryConfigured ? (
              <p className="text-emerald-700 mt-1 flex items-center gap-1 break-all">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {CLOUDINARY_CLOUD_NAME} / {CLOUDINARY_UPLOAD_PRESET}
              </p>
            ) : (
              <p className="text-red-700 mt-1">
                Configure VITE_CLOUDINARY_CLOUD_NAME e VITE_CLOUDINARY_UPLOAD_PRESET
              </p>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-cream-50 border border-brand-100">
            <p className="font-semibold text-stone-700">Permissão de Escrita</p>
            {healthResult ? (
              <p className={`mt-1 ${healthResult.ok ? 'text-emerald-700' : 'text-red-700'}`}>
                {healthResult.ok ? 'OK (Leitura + Escrita)' : 'Falha — veja detalhes abaixo'}
              </p>
            ) : (
              <p className="text-stone-500 mt-1">
                Clique em &quot;Testar Gravação&quot; acima
              </p>
            )}
          </div>
        </div>

        {healthResult && (
          <div
            className={`p-3.5 rounded-xl text-xs border ${
              healthResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {healthResult.message}
          </div>
        )}
      </div>
    </div>
  );
}
