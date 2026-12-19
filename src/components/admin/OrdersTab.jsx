import React, { useMemo, useState } from 'react';
import {
  Search,
  Trash2,
  MessageCircle,
  Calendar,
  Hash,
  ChevronLeft,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { ORDER_STATUS_OPTIONS } from '../../utils/constants';
import {
  buildWhatsAppUrl,
  formatDateTimeBr,
  formatEventDateBr,
} from '../../utils/formatters';
import { translateFirebaseError } from '../../config/firebase';
import { updateOrderStatus, deleteOrder } from '../../services/database';

const ORDERS_PER_PAGE = 8;

export default function OrdersTab({ orders, settings, notify, requestConfirm }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [page, setPage] = useState(1);

  const handleStatusChange = async (order, newStatus) => {
    try {
      await updateOrderStatus(order.id, newStatus);
      notify('success', `Status do pedido de ${order.name} atualizado.`);
    } catch (err) {
      notify('error', translateFirebaseError(err));
    }
  };

  const handleDelete = (order) => {
    requestConfirm({
      title: 'Excluir pedido',
      message: `Deseja remover o registro do pedido de "${order.name}"?`,
      confirmLabel: 'Excluir',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteOrder(order.id);
          notify('success', 'Pedido removido com sucesso.');
        } catch (err) {
          notify('error', translateFirebaseError(err));
        }
      },
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'todos' || o.status === statusFilter;
      const matchSearch =
        !q ||
        (o.name || '').toLowerCase().includes(q) ||
        (o.theme || '').toLowerCase().includes(q) ||
        (o.category || '').toLowerCase().includes(q) ||
        (o.phone || '').toLowerCase().includes(q) ||
        (o.id || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ORDERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * ORDERS_PER_PAGE,
    safePage * ORDERS_PER_PAGE
  );

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-2xl border border-brand-100 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por cliente, tema, categoria ou protocolo..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-brand-200 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-brand-200 text-sm bg-white"
        >
          <option value="todos">Todos os status</option>
          {ORDER_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {paginated.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-brand-200 text-sm text-stone-500">
          Nenhum pedido encontrado. Os orçamentos enviados no formulário do site
          são salvos automaticamente aqui.
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {paginated.map((ord) => {
              const st =
                ORDER_STATUS_OPTIONS.find((s) => s.value === ord.status) ||
                ORDER_STATUS_OPTIONS[0];
              const replyText = `Olá ${ord.name}! Recebemos seu pedido de orçamento no ${settings.brandName} (${ord.category}${
                ord.theme ? ` - ${ord.theme}` : ''
              }). Vamos conversar sobre os detalhes?`;

              return (
                <div
                  key={ord.id}
                  className="bg-white p-4 sm:p-5 rounded-2xl border border-brand-100 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-serif font-semibold text-base text-brand-900">
                          {ord.name}
                        </h4>
                        <span
                          className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${st.badgeClass}`}
                        >
                          {st.label}
                        </span>
                        <span className="text-[11px] text-stone-400 inline-flex items-center gap-1">
                          <Hash className="w-3 h-3" />
                          {ord.id.slice(0, 8).toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600">
                        <strong>Categoria:</strong> {ord.category}
                        {ord.theme ? ` · Tema: ${ord.theme}` : ''}
                        {ord.quantity ? ` · Qtd: ${ord.quantity}` : ''}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                        {ord.phone && <span>WhatsApp cliente: {ord.phone}</span>}
                        {ord.eventDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            Evento: {formatEventDateBr(ord.eventDate)}
                          </span>
                        )}
                        <span>Recebido em: {formatDateTimeBr(ord.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={ord.status || 'novo'}
                        onChange={(e) => handleStatusChange(ord, e.target.value)}
                        aria-label="Alterar status do pedido"
                        className="px-3 py-1.5 rounded-full border border-brand-200 text-xs bg-white font-medium text-stone-700"
                      >
                        {ORDER_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      {ord.phone && (
                        <a
                          href={buildWhatsAppUrl(ord.phone, replyText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Responder
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(ord)}
                        aria-label="Excluir pedido"
                        className="p-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {ord.notes && (
                    <div className="p-3 rounded-xl bg-cream-50 border border-brand-100 text-xs text-stone-700 flex items-start gap-2">
                      <FileText className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" />
                      <p className="whitespace-pre-line">{ord.notes}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs sm:text-sm text-stone-600 px-2">
                Página {safePage} de {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
