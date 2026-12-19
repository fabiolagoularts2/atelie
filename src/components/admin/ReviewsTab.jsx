import React, { useMemo, useState } from 'react';
import {
  Check,
  EyeOff,
  Trash2,
  Star,
  Search,
  MessageSquare,
  X,
} from 'lucide-react';
import { translateFirebaseError } from '../../config/firebase';
import { updateReviewModeration, deleteReview } from '../../services/database';
import { formatDateTimeBr } from '../../utils/formatters';

export default function ReviewsTab({ reviews, notify, requestConfirm }) {
  const [filter, setFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const handleToggleApprove = async (rev) => {
    try {
      await updateReviewModeration(rev.id, { approved: !rev.approved });
      notify(
        'success',
        rev.approved
          ? 'Depoimento ocultado do Mural público.'
          : 'Depoimento aprovado e publicado no Mural de Carinho!'
      );
    } catch (err) {
      notify('error', translateFirebaseError(err));
    }
  };

  const handleSaveReply = async (rev) => {
    try {
      await updateReviewModeration(rev.id, { adminReply: replyText });
      setReplyingId(null);
      setReplyText('');
      notify('success', 'Resposta salva no depoimento.');
    } catch (err) {
      notify('error', translateFirebaseError(err));
    }
  };

  const handleDelete = (rev) => {
    requestConfirm({
      title: 'Excluir depoimento',
      message: `Deseja excluir a mensagem de "${rev.name}"?`,
      confirmLabel: 'Excluir',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteReview(rev.id);
          notify('success', 'Depoimento excluído.');
        } catch (err) {
          notify('error', translateFirebaseError(err));
        }
      },
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      const matchFilter =
        filter === 'todos' ||
        (filter === 'pendentes' && !r.approved) ||
        (filter === 'aprovados' && r.approved);
      const matchSearch =
        !q ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.message || '').toLowerCase().includes(q) ||
        (r.city || '').toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [reviews, filter, search]);

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-brand-100 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar depoimentos por nome, cidade ou texto..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-brand-200 text-sm"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-brand-200 text-sm bg-white"
        >
          <option value="todos">Todos ({reviews.length})</option>
          <option value="pendentes">
            Aguardando aprovação ({reviews.filter((r) => !r.approved).length})
          </option>
          <option value="aprovados">
            Públicos ({reviews.filter((r) => r.approved).length})
          </option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-brand-200 text-sm text-stone-500">
          Nenhum depoimento encontrado neste filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => (
            <div
              key={rev.id}
              className="bg-white p-4 rounded-2xl border border-brand-100 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-brand-900">
                      {rev.name}
                    </span>
                    {rev.city && (
                      <span className="text-xs text-stone-500">({rev.city})</span>
                    )}
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                        rev.approved
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {rev.approved ? 'Público' : 'Aguardando aprovação'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: rev.rating || 5 }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                    <span className="text-[11px] text-stone-400 ml-1">
                      {formatDateTimeBr(rev.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm text-stone-700 leading-relaxed pt-1">
                    &ldquo;{rev.message}&rdquo;
                  </p>

                  {rev.adminReply && replyingId !== rev.id && (
                    <div className="mt-2 p-2.5 rounded-xl bg-brand-50/70 border border-brand-100 text-xs text-brand-900">
                      <strong>Resposta do Ateliê:</strong> {rev.adminReply}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleApprove(rev)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1 ${
                      rev.approved
                        ? 'border border-stone-300 text-stone-700 hover:bg-stone-50'
                        : 'bg-brand-700 hover:bg-brand-800 text-white'
                    }`}
                  >
                    {rev.approved ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Ocultar
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" /> Aprovar
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReplyingId(rev.id);
                      setReplyText(rev.adminReply || '');
                    }}
                    className="px-3 py-1.5 rounded-full border border-brand-200 text-brand-700 hover:bg-brand-50 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Responder
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(rev)}
                    aria-label="Excluir depoimento"
                    className="p-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {replyingId === rev.id && (
                <div className="pt-2 border-t border-brand-50 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Escreva uma resposta carinhosa do Ateliê..."
                    className="flex-1 px-3 py-2 rounded-xl border border-brand-200 text-xs sm:text-sm"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveReply(rev)}
                      className="px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-medium"
                    >
                      Salvar resposta
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingId(null);
                        setReplyText('');
                      }}
                      className="p-2 rounded-xl border border-stone-300 text-stone-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
