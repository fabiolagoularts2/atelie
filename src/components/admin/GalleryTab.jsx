import React, { useMemo, useState } from 'react';
import {
  Upload,
  Trash2,
  Edit3,
  Check,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { uploadToCloudinary, optimizeCloudinaryUrl } from '../../config/cloudinary';
import { translateFirebaseError } from '../../config/firebase';
import {
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
} from '../../services/database';

const GALLERY_ADMIN_PAGE_SIZE = 12;

export default function GalleryTab({ gallery, categoryNames, notify, requestConfirm }) {
  const [batchCategory, setBatchCategory] = useState(categoryNames[0] || '');
  const [batchCaption, setBatchCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [uploadErrors, setUploadErrors] = useState([]);

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('Todos');
  const [page, setPage] = useState(1);
  const [editingItem, setEditingItem] = useState(null);

  const handleBatchUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setUploadErrors([]);
    let successCount = 0;
    const errors = [];

    const effectiveCat = categoryNames.includes(batchCategory)
      ? batchCategory
      : categoryNames[0] || 'Geral';

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProgressText(`Enviando foto ${i + 1} de ${files.length} (${file.name})...`);
      try {
        const url = await uploadToCloudinary(file);
        await createGalleryItem({
          imageUrl: url,
          category: effectiveCat,
          caption: batchCaption,
        });
        successCount++;
      } catch (err) {
        const reason = err?.code
          ? translateFirebaseError(err)
          : err?.message || 'Erro desconhecido';
        errors.push(`${file.name}: ${reason}`);
      }
    }

    setUploading(false);
    setUploadErrors(errors);
    e.target.value = '';

    if (successCount > 0 && errors.length === 0) {
      setProgressText(`${successCount} foto(s) enviada(s) e salva(s) com sucesso!`);
      setBatchCaption('');
      notify('success', `${successCount} foto(s) adicionada(s) à galeria!`);
    } else if (successCount > 0 && errors.length > 0) {
      setProgressText(
        `${successCount} foto(s) salva(s) e ${errors.length} falha(s). Veja os detalhes abaixo.`
      );
      notify('error', `${errors.length} foto(s) falharam no envio.`);
    } else {
      setProgressText('');
      notify(
        'error',
        `Nenhuma foto foi salva (${errors.length} erro(s)). Veja o motivo abaixo.`
      );
    }
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    try {
      await updateGalleryItem(editingItem.id, {
        category: editingItem.category,
        caption: editingItem.caption,
      });
      setEditingItem(null);
      notify('success', 'Informações da foto atualizadas.');
    } catch (err) {
      notify('error', translateFirebaseError(err));
    }
  };

  const handleDelete = (item) => {
    requestConfirm({
      title: 'Remover foto da galeria',
      message: 'Deseja remover esta foto do portfólio público?',
      confirmLabel: 'Remover',
      danger: true,
      onConfirm: async () => {
        try {
          await deleteGalleryItem(item.id);
          notify('success', 'Foto removida da galeria.');
        } catch (err) {
          notify('error', translateFirebaseError(err));
        }
      },
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gallery.filter((item) => {
      const matchCat = filterCat === 'Todos' || item.category === filterCat;
      const matchSearch =
        !q ||
        (item.caption || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [gallery, search, filterCat]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / GALLERY_ADMIN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * GALLERY_ADMIN_PAGE_SIZE,
    safePage * GALLERY_ADMIN_PAGE_SIZE
  );

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4">
        <h3 className="font-serif font-semibold text-lg text-brand-900">
          Upload em Lote para a Galeria
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Categoria das fotos
            </label>
            <select
              value={
                categoryNames.includes(batchCategory)
                  ? batchCategory
                  : categoryNames[0] || ''
              }
              onChange={(e) => setBatchCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm bg-white"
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
              Legenda opcional para este lote
            </label>
            <input
              type="text"
              value={batchCaption}
              onChange={(e) => setBatchCaption(e.target.value)}
              placeholder="Ex: Tema Jardim Encantado"
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
            />
          </div>
        </div>

        <label
          className={`flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/40 text-brand-800 transition-colors ${
            uploading ? 'opacity-60 cursor-wait' : 'cursor-pointer hover:bg-brand-50'
          }`}
        >
          {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
          <span className="text-sm font-medium text-center">
            {uploading
              ? progressText
              : 'Clique para selecionar uma ou várias fotos de uma vez (até 10 MB cada)'}
          </span>
          <input
            type="file"
            multiple
            accept="image/*"
            disabled={uploading}
            onChange={handleBatchUpload}
            className="hidden"
          />
        </label>

        {!uploading && progressText && (
          <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
            {progressText}
          </p>
        )}

        {uploadErrors.length > 0 && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1.5">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Erros encontrados durante o envio:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              {uploadErrors.map((errLine, idx) => (
                <li key={idx} className="break-words">
                  {errLine}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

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
            placeholder="Buscar por legenda..."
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
      </div>

      {paginated.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-brand-200 text-sm text-stone-500">
          Nenhuma foto encontrada na galeria.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {paginated.map((item) => {
              const isEditing = editingItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl overflow-hidden border border-brand-100 flex flex-col"
                >
                  <div className="relative aspect-square bg-cream-200">
                    <img
                      src={optimizeCloudinaryUrl(item.imageUrl, 360)}
                      alt={item.caption || item.category || 'Galeria'}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingItem({
                            id: item.id,
                            category: item.category || categoryNames[0],
                            caption: item.caption || '',
                          })
                        }
                        aria-label="Editar foto"
                        className="w-7 h-7 rounded-full bg-white/90 text-brand-800 flex items-center justify-center shadow hover:bg-white"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label="Remover foto"
                        className="w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-2.5 text-xs">
                    {isEditing ? (
                      <div className="space-y-2">
                        <select
                          value={editingItem.category}
                          onChange={(e) =>
                            setEditingItem({ ...editingItem, category: e.target.value })
                          }
                          className="w-full px-2 py-1 rounded-lg border border-brand-200 text-xs bg-white"
                        >
                          {categoryNames.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editingItem.caption}
                          onChange={(e) =>
                            setEditingItem({ ...editingItem, caption: e.target.value })
                          }
                          placeholder="Legenda"
                          className="w-full px-2 py-1 rounded-lg border border-brand-200 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="flex-1 py-1 rounded-lg bg-brand-700 text-white inline-flex items-center justify-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="p-1 rounded-lg border border-stone-300 text-stone-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="font-medium text-brand-900 truncate">
                          {item.caption || 'Sem legenda'}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {item.category}
                        </p>
                      </>
                    )}
                  </div>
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
