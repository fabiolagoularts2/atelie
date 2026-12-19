import React, { useMemo, useState } from 'react';
import {
  Plus,
  Upload,
  Edit3,
  Trash2,
  Search,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Star,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
} from 'lucide-react';
import { uploadToCloudinary, optimizeCloudinaryUrl } from '../../config/cloudinary';
import { translateFirebaseError } from '../../config/firebase';
import { createProduct, updateProduct, deleteProduct } from '../../services/database';
import { isValidHttpUrl } from '../../utils/formatters';

const ADMIN_ITEMS_PER_PAGE = 9;

export default function ProductsTab({ products, categoryNames, notify, requestConfirm }) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: categoryNames[0] || '',
    price: '',
    description: '',
    imageUrl: '',
    active: true,
    featured: false,
  });
  const [formError, setFormError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('Todos');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [page, setPage] = useState(1);

  const resetForm = () => {
    setEditingId(null);
    setFormError('');
    setForm({
      name: '',
      category: categoryNames[0] || '',
      price: '',
      description: '',
      imageUrl: '',
      active: true,
      featured: false,
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
      notify('success', 'Foto enviada com sucesso para o Cloudinary!');
    } catch (err) {
      const msg = err?.message || 'Erro ao enviar foto.';
      setFormError(msg);
      notify('error', msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('Informe o nome do produto.');
      return;
    }
    if (form.imageUrl.trim() && !isValidHttpUrl(form.imageUrl)) {
      setFormError(
        'O link da imagem precisa começar com https:// ou http:// (ou deixe vazio / suba uma foto).'
      );
      return;
    }

    setSaving(true);
    try {
      const effectiveCategory = categoryNames.includes(form.category)
        ? form.category
        : categoryNames[0] || 'Geral';
      const payload = { ...form, category: effectiveCategory };
      if (editingId) {
        await updateProduct(editingId, payload);
        notify('success', 'Produto atualizado com sucesso!');
      } else {
        await createProduct(payload);
        notify('success', 'Produto cadastrado no catálogo com sucesso!');
      }
      resetForm();
    } catch (err) {
      const msg = translateFirebaseError(err);
      setFormError(msg);
      notify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (prod) => {
    setEditingId(prod.id);
    setFormError('');
    setForm({
      name: prod.name || '',
      category: prod.category || categoryNames[0] || '',
      price: prod.price || '',
      description: prod.description || '',
      imageUrl: prod.imageUrl || '',
      active: prod.active !== false,
      featured: Boolean(prod.featured),
    });
  };

  const handleToggleActive = async (prod) => {
    try {
      await updateProduct(prod.id, { ...prod, active: prod.active === false });
      notify(
        'success',
        prod.active === false
          ? 'Produto reativado na loja.'
          : 'Produto ocultado do catálogo público.'
      );
    } catch (err) {
      notify('error', translateFirebaseError(err));
    }
  };

  const handleDelete = (prod) => {
    requestConfirm({
      title: 'Excluir produto',
      message: `Tem certeza que deseja excluir "${prod.name}"? Esta ação não pode ser desfeita.`,
      confirmLabel: 'Excluir',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteProduct(prod.id);
          if (editingId === prod.id) resetForm();
          notify('success', 'Produto excluído com sucesso.');
        } catch (err) {
          notify('error', translateFirebaseError(err));
        }
      },
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = filterCat === 'Todos' || p.category === filterCat;
      const isAct = p.active !== false;
      const matchStatus =
        filterStatus === 'todos' ||
        (filterStatus === 'ativos' && isAct) ||
        (filterStatus === 'ocultos' && !isAct) ||
        (filterStatus === 'destaques' && p.featured);
      const matchSearch =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      return matchCat && matchStatus && matchSearch;
    });
  }, [products, search, filterCat, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ADMIN_ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * ADMIN_ITEMS_PER_PAGE,
    safePage * ADMIN_ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white p-4 sm:p-5 rounded-2xl border border-brand-100 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-serif font-semibold text-lg text-brand-900">
            {editingId ? 'Editar Produto' : 'Cadastrar Novo Produto'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancelar edição
            </button>
          )}
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Nome do produto *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Topo de Bolo Jardim Encantado"
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Categoria
            </label>
            <select
              value={
                categoryNames.includes(form.category)
                  ? form.category
                  : categoryNames[0] || ''
              }
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-300"
            >
              {categoryNames.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Preço (opcional)
            </label>
            <input
              type="text"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="Ex: R$ 25,00 ou Sob consulta"
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Foto do produto (Cloudinary)
            </label>
            <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-brand-300 bg-brand-50/50 text-xs sm:text-sm text-brand-800 cursor-pointer hover:bg-brand-50">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>
                {uploading ? 'Enviando foto...' : 'Selecionar foto do dispositivo'}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Ou cole o link direto da imagem (opcional)
            </label>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
            />
          </div>
          {form.imageUrl && isValidHttpUrl(form.imageUrl) && (
            <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-brand-200 shrink-0 bg-cream-100 mt-1 sm:mt-5">
              <img
                src={optimizeCloudinaryUrl(form.imageUrl, 200)}
                alt="Prévia"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, imageUrl: '' })}
                aria-label="Remover imagem"
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">
            Descrição curta
          </label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Detalhes do material, personalização, medidas..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
          />
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-1">
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="rounded border-brand-300 text-brand-700"
            />
            Visível no catálogo público
          </label>
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="rounded border-brand-300 text-brand-700"
            />
            Marcar como Destaque
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={uploading || saving}
            className="px-5 py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {saving
              ? 'Salvando...'
              : editingId
                ? 'Salvar Alterações'
                : 'Cadastrar Produto'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 rounded-full border border-stone-300 text-sm"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="bg-white p-4 rounded-2xl border border-brand-100 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Pesquisar produtos..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-brand-200 text-sm"
          />
        </div>
        <select
          value={filterCat}
          onChange={(e) => {
            setFilterCat(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-brand-200 text-sm bg-white"
        >
          <option value="Todos">Todas as categorias</option>
          {categoryNames.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-brand-200 text-sm bg-white"
        >
          <option value="todos">Todos os status</option>
          <option value="ativos">Visíveis na loja</option>
          <option value="ocultos">Ocultos</option>
          <option value="destaques">Destaques</option>
        </select>
      </div>

      {paginated.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-brand-200 text-sm text-stone-500">
          Nenhum produto encontrado com estes filtros.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {paginated.map((prod) => (
              <div
                key={prod.id}
                className={`bg-white p-3.5 rounded-2xl border flex items-center gap-3 ${
                  prod.active === false
                    ? 'border-stone-200 opacity-75'
                    : 'border-brand-100'
                }`}
              >
                {prod.imageUrl ? (
                  <img
                    src={optimizeCloudinaryUrl(prod.imageUrl, 160)}
                    alt={prod.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-cream-200 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5 text-stone-400" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="font-semibold text-sm text-brand-900 truncate">
                      {prod.name}
                    </p>
                    {prod.featured && (
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-current shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-stone-500 truncate">
                    {prod.category} · {prod.price || 'Sob consulta'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 mt-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(prod)}
                      className="text-xs text-brand-700 hover:underline inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(prod)}
                      className="text-xs text-stone-600 hover:underline inline-flex items-center gap-1"
                    >
                      {prod.active === false ? (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Exibir
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Ocultar
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(prod)}
                      className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
                Página {safePage} de {totalPages} ({filtered.length} itens)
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
