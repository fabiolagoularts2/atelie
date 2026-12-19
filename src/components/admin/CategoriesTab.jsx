import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../../utils/constants';
import { translateFirebaseError } from '../../config/firebase';
import {
  createCategory,
  updateCategory,
  deleteCategory,
  seedDefaultCategories,
} from '../../services/database';

export default function CategoriesTab({
  categories,
  products,
  gallery,
  notify,
  requestConfirm,
}) {
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      notify('error', 'Digite o nome da nova categoria.');
      return;
    }

    const existingList =
      categories.length > 0
        ? categories.map((c) => c.name.toLowerCase())
        : DEFAULT_CATEGORIES.map((n) => n.toLowerCase());

    if (existingList.includes(trimmed.toLowerCase())) {
      notify('error', 'Já existe uma categoria com esse nome.');
      return;
    }

    setSaving(true);
    try {
      await createCategory(trimmed, categories);
      setNewName('');
      notify('success', `Categoria "${trimmed}" adicionada!`);
    } catch (err) {
      notify('error', translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSaving(true);
    try {
      await seedDefaultCategories();
      notify(
        'success',
        'Categorias padrão salvas no banco! Agora você pode editar, reordenar ou remover qualquer uma.'
      );
    } catch (err) {
      notify('error', translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDefault = (defaultName) => {
    requestConfirm({
      title: 'Remover categoria padrão',
      message: `Remover "${defaultName}" e salvar as demais categorias no banco de dados?`,
      confirmLabel: 'Remover',
      danger: true,
      onConfirm: async () => {
        try {
          await seedDefaultCategories(defaultName);
          notify('success', `Categoria "${defaultName}" removida.`);
        } catch (err) {
          notify('error', translateFirebaseError(err));
        }
      },
    });
  };

  const handleSaveEdit = async (cat) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      notify('error', 'O nome da categoria não pode ficar vazio.');
      return;
    }
    setSaving(true);
    try {
      await updateCategory(cat.id, trimmed, cat.order ?? 0, cat.name, products, gallery);
      setEditingId(null);
      setEditingName('');
      notify('success', 'Categoria renomeada e sincronizada com produtos e galeria!');
    } catch (err) {
      notify('error', translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[index];
    const target = categories[targetIdx];
    setSaving(true);
    try {
      await Promise.all([
        updateCategory(current.id, current.name, target.order ?? targetIdx),
        updateCategory(target.id, target.name, current.order ?? index),
      ]);
    } catch (err) {
      notify('error', translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (cat) => {
    const prodCount = products.filter((p) => p.category === cat.name).length;
    const galCount = gallery.filter((g) => g.category === cat.name).length;
    const extra =
      prodCount + galCount > 0
        ? ` Existem ${prodCount} produto(s) e ${galCount} foto(s) com este nome (eles não serão apagados).`
        : '';

    requestConfirm({
      title: 'Excluir categoria',
      message: `Deseja excluir a categoria "${cat.name}"?${extra}`,
      confirmLabel: 'Excluir',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteCategory(cat.id);
          notify('success', 'Categoria excluída com sucesso.');
        } catch (err) {
          notify('error', translateFirebaseError(err));
        }
      },
    });
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-brand-100 space-y-5">
      <div>
        <h3 className="font-serif font-semibold text-lg text-brand-900">
          Gerenciar Categorias (Catálogo e Galeria)
        </h3>
        <p className="text-xs text-stone-500 mt-1">
          Todas as categorias criadas, renomeadas ou excluídas aqui atualizam
          automaticamente os filtros do <strong>Catálogo</strong> e de{' '}
          <strong>Trabalhos já Realizados</strong>.
        </p>
      </div>

      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nova categoria (ex: Caixas Milk, Cadernos Personalizados)"
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Adicionar Categoria
        </button>
      </form>

      {categories.length === 0 ? (
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-brand-50/70 border border-brand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-brand-900">
              Você ainda está usando as categorias padrão iniciais. Clique no
              botão ao lado para salvá-las no banco e poder renomear, reordenar
              ou excluir qualquer uma:
            </p>
            <button
              type="button"
              disabled={saving}
              onClick={handleSeedDefaults}
              className="px-4 py-2 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Personalizar categorias padrão
            </button>
          </div>

          <div className="divide-y divide-brand-100 border border-brand-100 rounded-2xl overflow-hidden">
            {DEFAULT_CATEGORIES.map((name) => (
              <div
                key={name}
                className="px-4 py-3 flex items-center justify-between gap-2 bg-cream-50/50"
              >
                <span className="text-sm font-medium text-brand-900">{name}</span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDeleteDefault(name)}
                  className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remover
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-brand-100 border border-brand-100 rounded-2xl overflow-hidden">
          {categories.map((cat, idx) => {
            const prodCount = products.filter((p) => p.category === cat.name).length;
            const galCount = gallery.filter((g) => g.category === cat.name).length;
            const isEditing = editingId === cat.id;

            return (
              <div
                key={cat.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-cream-50/60"
              >
                {isEditing ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-brand-300 text-sm"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveEdit(cat)}
                      className="p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                      aria-label="Salvar nome"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditingName('');
                      }}
                      className="p-2 rounded-lg border border-stone-300 text-stone-600"
                      aria-label="Cancelar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-900 truncate">
                      {cat.name}
                    </p>
                    <p className="text-xs text-stone-500">
                      {prodCount} produto(s) · {galCount} foto(s) na galeria
                    </p>
                  </div>
                )}

                {!isEditing && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={saving || idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      aria-label="Mover para cima"
                      className="p-1.5 rounded-lg border border-brand-200 text-stone-600 hover:bg-brand-50 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving || idx === categories.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      aria-label="Mover para baixo"
                      className="p-1.5 rounded-lg border border-brand-200 text-stone-600 hover:bg-brand-50 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat.id);
                        setEditingName(cat.name);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-brand-200 text-xs text-brand-700 hover:bg-brand-50 inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Renomear
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="px-2.5 py-1.5 rounded-lg border border-red-200 text-xs text-red-600 hover:bg-red-50 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
