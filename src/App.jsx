import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Search,
  Instagram,
  MessageCircle,
  Sparkles,
  Heart,
  Lock,
  X,
  Plus,
  Trash2,
  Edit3,
  Check,
  Upload,
  Download,
  LogOut,
  Menu,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Send,
  Star,
  MapPin,
  Clock,
  Gift,
  Palette,
} from 'lucide-react';
import { auth, db, googleProvider, ADMIN_EMAIL } from './firebase';
import {
  uploadToCloudinary,
  optimizeCloudinaryUrl,
  isCloudinaryConfigured,
} from './cloudinary';

const DEFAULT_CATEGORIES = [
  'Papel de Arroz Personalizado',
  'Topos de Bolo',
  'Lembrancinhas Personalizadas',
  'Papelaria Artesanal',
  'Kits Personalizados',
];

const DEFAULT_SETTINGS = {
  brandName: 'Ateliê Fabíola Santos',
  subtitle: 'Papelaria Personalizada',
  whatsapp: '5535997360418',
  instagram: 'https://www.instagram.com/fabiola.santos.18847',
  city: 'Paraisópolis - MG',
};

const ITEMS_PER_PAGE = 12;

function formatWhatsAppNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '5535997360418';
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

function buildWhatsAppUrl(rawNumber, message) {
  const number = formatWhatsAppNumber(rawNumber);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export default function App() {
  // Firestore data
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  // Public UI state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [catalogPage, setCatalogPage] = useState(1);

  const [galleryCategory, setGalleryCategory] = useState('Todos');
  const [galleryPage, setGalleryPage] = useState(1);

  const [lightboxImage, setLightboxImage] = useState(null);

  // Interactive Order Form
  const [orderForm, setOrderForm] = useState({
    name: '',
    category: 'Papel de Arroz Personalizado',
    theme: '',
    eventDate: '',
    quantity: '',
    notes: '',
  });

  // Review ("Mural de Carinho") Form
  const [reviewForm, setReviewForm] = useState({
    name: '',
    city: '',
    message: '',
    rating: 5,
  });
  const [reviewStatus, setReviewStatus] = useState('');

  // Admin state
  const [user, setUser] = useState(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [adminTab, setAdminTab] = useState('produtos');

  // Admin: Product form
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    category: DEFAULT_CATEGORIES[0],
    price: '',
    description: '',
    imageUrl: '',
  });
  const [uploadingProductImg, setUploadingProductImg] = useState(false);

  // Admin: Categories
  const [newCategoryName, setNewCategoryName] = useState('');

  // Admin: Batch Gallery upload
  const [batchCategory, setBatchCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [batchCaption, setBatchCaption] = useState('');
  const [batchProgress, setBatchProgress] = useState('');

  // Admin: Settings form
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  const isAdmin = Boolean(
    user && user.email && user.email.toLowerCase() === ADMIN_EMAIL
  );

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (
        currentUser &&
        currentUser.email &&
        currentUser.email.toLowerCase() !== ADMIN_EMAIL
      ) {
        setAuthError(
          `A conta ${currentUser.email} não tem permissão de administradora.`
        );
        signOut(auth);
      }
    });
    return () => unsub();
  }, []);

  // Realtime Firestore listeners
  useEffect(() => {
    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), orderBy('createdAt', 'desc')),
      (snap) => {
        setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {}
    );

    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setCategories(list);
      },
      () => {}
    );

    const unsubGallery = onSnapshot(
      query(collection(db, 'gallery'), orderBy('createdAt', 'desc')),
      (snap) => {
        setGallery(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {}
    );

    const unsubReviews = onSnapshot(
      query(collection(db, 'reviews'), orderBy('createdAt', 'desc')),
      (snap) => {
        setReviews(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {}
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'store'),
      (snap) => {
        if (snap.exists()) {
          const merged = { ...DEFAULT_SETTINGS, ...snap.data() };
          setSettings(merged);
          setSettingsForm(merged);
        }
      },
      () => {}
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubGallery();
      unsubReviews();
      unsubSettings();
    };
  }, []);

  const categoryNames = useMemo(() => {
    if (categories.length > 0) {
      return categories.map((c) => c.name);
    }
    return DEFAULT_CATEGORIES;
  }, [categories]);

  // Filtered Catalog
  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchesCat =
        selectedCategory === 'Todos' || item.category === selectedCategory;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, searchTerm]);

  const totalCatalogPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  );
  const paginatedProducts = filteredProducts.slice(
    (catalogPage - 1) * ITEMS_PER_PAGE,
    catalogPage * ITEMS_PER_PAGE
  );

  // Filtered Gallery
  const filteredGallery = useMemo(() => {
    return gallery.filter(
      (item) => galleryCategory === 'Todos' || item.category === galleryCategory
    );
  }, [gallery, galleryCategory]);

  const totalGalleryPages = Math.max(
    1,
    Math.ceil(filteredGallery.length / ITEMS_PER_PAGE)
  );
  const paginatedGallery = filteredGallery.slice(
    (galleryPage - 1) * ITEMS_PER_PAGE,
    galleryPage * ITEMS_PER_PAGE
  );

  // Approved Reviews
  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.approved),
    [reviews]
  );

  // Handlers
  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user.email?.toLowerCase() !== ADMIN_EMAIL) {
        await signOut(auth);
        setAuthError(
          'Esta conta Google não está autorizada para gerenciar o catálogo.'
        );
      }
    } catch (err) {
      console.error(err);
      setAuthError(
        'Não foi possível concluir o login com o Google. Verifique se o domínio está autorizado no Firebase.'
      );
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleProductImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProductImg(true);
    try {
      const url = await uploadToCloudinary(file);
      setProductForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (err) {
      alert(err.message || 'Erro ao enviar imagem.');
    } finally {
      setUploadingProductImg(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.name.trim()) return;

    try {
      if (editingProductId) {
        await updateDoc(doc(db, 'products', editingProductId), {
          ...productForm,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'products'), {
          ...productForm,
          createdAt: serverTimestamp(),
        });
      }
      setEditingProductId(null);
      setProductForm({
        name: '',
        category: categoryNames[0] || DEFAULT_CATEGORIES[0],
        price: '',
        description: '',
        imageUrl: '',
      });
    } catch (err) {
      alert('Erro ao salvar produto: ' + err.message);
    }
  };

  const handleEditProduct = (prod) => {
    setEditingProductId(prod.id);
    setProductForm({
      name: prod.name || '',
      category: prod.category || categoryNames[0],
      price: prod.price || '',
      description: prod.description || '',
      imageUrl: prod.imageUrl || '',
    });
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Deseja excluir este produto?')) return;
    await deleteDoc(doc(db, 'products', id));
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;

    if (categories.length === 0) {
      for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
        await addDoc(collection(db, 'categories'), {
          name: DEFAULT_CATEGORIES[i],
          order: i,
        });
      }
    }

    await addDoc(collection(db, 'categories'), {
      name,
      order: categories.length + 10,
    });
    setNewCategoryName('');
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Excluir esta categoria?')) return;
    await deleteDoc(doc(db, 'categories', id));
  };

  const handleBatchUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      setBatchProgress(`Enviando foto ${i + 1} de ${files.length}...`);
      try {
        const url = await uploadToCloudinary(files[i]);
        await addDoc(collection(db, 'gallery'), {
          imageUrl: url,
          category: batchCategory,
          caption: batchCaption.trim(),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.error(err);
      }
    }
    setBatchProgress(`${files.length} foto(s) enviada(s) com sucesso!`);
    setBatchCaption('');
    e.target.value = '';
    setTimeout(() => setBatchProgress(''), 4000);
  };

  const handleDeleteGalleryItem = async (id) => {
    if (!window.confirm('Remover esta foto da galeria?')) return;
    await deleteDoc(doc(db, 'gallery', id));
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.name.trim() || !reviewForm.message.trim()) return;
    try {
      await addDoc(collection(db, 'reviews'), {
        name: reviewForm.name.trim(),
        city: reviewForm.city.trim(),
        message: reviewForm.message.trim(),
        rating: reviewForm.rating,
        approved: false,
        createdAt: serverTimestamp(),
      });
      setReviewForm({ name: '', city: '', message: '', rating: 5 });
      setReviewStatus(
        'Obrigada pelo carinho! Sua mensagem foi enviada e aparecerá no mural assim que for aprovada.'
      );
      setTimeout(() => setReviewStatus(''), 6000);
    } catch (err) {
      setReviewStatus('Não foi possível enviar sua mensagem agora.');
    }
  };

  const handleToggleApproveReview = async (rev) => {
    await updateDoc(doc(db, 'reviews', rev.id), { approved: !rev.approved });
  };

  const handleDeleteReview = async (id) => {
    if (!window.confirm('Excluir este depoimento?')) return;
    await deleteDoc(doc(db, 'reviews', id));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const cleaned = {
      ...settingsForm,
      whatsapp: formatWhatsAppNumber(settingsForm.whatsapp),
    };
    await setDoc(doc(db, 'settings', 'store'), cleaned, { merge: true });
    setSettingsForm(cleaned);
    setSettingsSavedMsg('Configurações salvas com sucesso!');
    setTimeout(() => setSettingsSavedMsg(''), 3000);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      categories,
      products,
      gallery,
      reviews,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-atelie-fabiola-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendOrderWhatsApp = (e) => {
    e.preventDefault();
    const lines = [
      `Olá! Gostaria de fazer um orçamento no *${settings.brandName}* ✨`,
      orderForm.name ? `• *Nome:* ${orderForm.name}` : '',
      `• *Categoria:* ${orderForm.category}`,
      orderForm.theme ? `• *Tema / Cores:* ${orderForm.theme}` : '',
      orderForm.eventDate ? `• *Data da festa:* ${orderForm.eventDate}` : '',
      orderForm.quantity ? `• *Quantidade:* ${orderForm.quantity}` : '',
      orderForm.notes ? `• *Detalhes:* ${orderForm.notes}` : '',
    ].filter(Boolean);

    window.open(
      buildWhatsAppUrl(settings.whatsapp, lines.join('\n')),
      '_blank',
      'noopener,noreferrer'
    );
  };

  const navLinks = [
    { href: '#catalogo', label: 'Catálogo' },
    { href: '#pedido', label: 'Fazer Pedido' },
    { href: '#galeria', label: 'Galeria' },
    { href: '#como-encomendar', label: 'Como Encomendar' },
    { href: '#mural', label: 'Mural de Carinho' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 text-stone-800 overflow-x-hidden">
      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-cream-50/95 backdrop-blur-md border-b border-brand-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Logo */}
          <a href="#catalogo" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 text-cream-50 flex items-center justify-center shrink-0 shadow-sm ring-1 ring-brand-200/80">
              <svg
                viewBox="0 0 64 64"
                className="w-6 h-6"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M23 19c3-4 6.2-6 9-6s6 2 9 6"
                  stroke="#ebd2dd"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M32 50c-1.2 0-2.2-.4-3-1.2C21.2 41.3 15 35.8 15 28.4c0-4.9 3.9-8.8 8.8-8.8 3.2 0 6.1 1.6 8.2 4.1 2.1-2.5 5-4.1 8.2-4.1 4.9 0 8.8 3.9 8.8 8.8 0 7.4-6.2 12.9-14 20.4-.8.8-1.8 1.2-3 1.2z"
                  fill="#fdfcfb"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="font-serif font-semibold text-base sm:text-lg text-brand-900 leading-tight truncate">
                {settings.brandName}
              </p>
              <p className="text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-stone-500 truncate">
                {settings.subtitle}
              </p>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-stone-600 hover:text-brand-700 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {settings.instagram && (
              <a
                href={settings.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-brand-200 text-brand-700 hover:bg-brand-50 flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
            <a
              href={buildWhatsAppUrl(
                settings.whatsapp,
                `Olá! Vim pelo catálogo do ${settings.brandName} e gostaria de saber mais.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir menu"
              className="lg:hidden w-9 h-9 rounded-full border border-brand-200 text-brand-800 flex items-center justify-center hover:bg-brand-50"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-brand-100 bg-cream-50 px-4 py-4 space-y-2 shadow-lg">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-800"
              >
                {link.label}
              </a>
            ))}
            <a
              href={buildWhatsAppUrl(
                settings.whatsapp,
                `Olá! Vim pelo catálogo do ${settings.brandName} e gostaria de fazer um pedido.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-medium"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Falar no WhatsApp</span>
            </a>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* SECTION 1: NOSSO CATÁLOGO */}
        <section id="catalogo" className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Feito à mão com carinho
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-brand-900">
                Nosso Catálogo
              </h1>
              <p className="mt-3 text-sm sm:text-base text-stone-600">
                Escolha o modelo ideal para tornar sua comemoração ainda mais
                especial e peça direto pelo WhatsApp.
              </p>
            </div>

            {/* Search + Responsive Wrapped Category Pills */}
            <div className="bg-white/80 backdrop-blur-sm border border-brand-100 rounded-2xl p-4 sm:p-5 shadow-sm mb-8 sm:mb-10 space-y-4">
              <div className="relative max-w-md mx-auto">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCatalogPage(1);
                  }}
                  placeholder="Buscar por tema, produto ou categoria..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full border border-brand-200 bg-cream-50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                {['Todos', ...categoryNames].map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setCatalogPage(1);
                      }}
                      className={`px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all border ${
                        active
                          ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
                          : 'bg-white text-stone-700 border-brand-200 hover:border-brand-400 hover:text-brand-800'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Products Grid */}
            {paginatedProducts.length === 0 ? (
              <div className="text-center py-14 px-4 bg-white/60 rounded-2xl border border-dashed border-brand-200">
                <p className="text-stone-600 font-medium">
                  Nenhum produto encontrado nesta busca.
                </p>
                <p className="text-sm text-stone-500 mt-1">
                  Tente outra palavra-chave ou clique em &quot;Todos&quot;.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                  {paginatedProducts.map((product) => (
                    <article
                      key={product.id}
                      className="group bg-white rounded-2xl border border-brand-100 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          product.imageUrl &&
                          setLightboxImage({
                            url: product.imageUrl,
                            caption: product.name,
                          })
                        }
                        className="relative aspect-[4/3] w-full bg-cream-200 overflow-hidden text-left"
                      >
                        {product.imageUrl ? (
                          <img
                            src={optimizeCloudinaryUrl(product.imageUrl, 600)}
                            alt={product.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-brand-300">
                            <ImageIcon className="w-10 h-10" />
                          </div>
                        )}
                        {product.category && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[11px] font-medium text-brand-800 shadow-sm">
                            {product.category}
                          </span>
                        )}
                      </button>

                      <div className="p-4 flex-1 flex flex-col">
                        <h3 className="font-serif font-semibold text-base sm:text-lg text-brand-900 leading-snug">
                          {product.name}
                        </h3>
                        {product.description && (
                          <p className="mt-1.5 text-xs sm:text-sm text-stone-600 line-clamp-2 flex-1">
                            {product.description}
                          </p>
                        )}
                        <div className="mt-4 pt-3 border-t border-brand-50 flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-brand-800">
                            {product.price || 'Sob consulta'}
                          </span>
                          <a
                            href={buildWhatsAppUrl(
                              settings.whatsapp,
                              `Olá! Tenho interesse no item *${product.name}* (${
                                product.category || 'Catálogo'
                              }) do ${settings.brandName}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-brand-600 text-brand-700 hover:bg-brand-700 hover:text-white text-xs sm:text-sm font-medium transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Pedir</span>
                          </a>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Pagination */}
                {totalCatalogPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={catalogPage === 1}
                      onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                      className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40 hover:bg-brand-50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm text-stone-600 px-3">
                      Página {catalogPage} de {totalCatalogPages}
                    </span>
                    <button
                      type="button"
                      disabled={catalogPage === totalCatalogPages}
                      onClick={() =>
                        setCatalogPage((p) =>
                          Math.min(totalCatalogPages, p + 1)
                        )
                      }
                      className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40 hover:bg-brand-50"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* SECTION 2: FAZER PEDIDO PERSONALIZADO */}
        <section
          id="pedido"
          className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-brand-50/70 border-y border-brand-100"
        >
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
                Orçamento Rápido
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-brand-900 mt-1">
                Monte seu Pedido Personalizado
              </h2>
              <p className="text-sm sm:text-base text-stone-600 mt-2">
                Preencha os detalhes da sua festa e envie tudo organizado direto
                para o nosso WhatsApp.
              </p>
            </div>

            <form
              onSubmit={handleSendOrderWhatsApp}
              className="bg-white rounded-3xl border border-brand-100 p-5 sm:p-8 shadow-sm space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Seu Nome
                  </label>
                  <input
                    type="text"
                    required
                    value={orderForm.name}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, name: e.target.value })
                    }
                    placeholder="Ex: Maria Clara"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    O que você procura?
                  </label>
                  <select
                    value={orderForm.category}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, category: e.target.value })
                    }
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
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Tema e Cores
                  </label>
                  <input
                    type="text"
                    value={orderForm.theme}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, theme: e.target.value })
                    }
                    placeholder="Ex: Jardim Encantado, rosa e dourado"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Data do Evento
                    </label>
                    <input
                      type="date"
                      value={orderForm.eventDate}
                      onChange={(e) =>
                        setOrderForm({
                          ...orderForm,
                          eventDate: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Quantidade
                    </label>
                    <input
                      type="text"
                      value={orderForm.quantity}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, quantity: e.target.value })
                      }
                      placeholder="Ex: 30 un."
                      className="w-full px-3 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Observações / Nome para personalizar
                </label>
                <textarea
                  rows={3}
                  value={orderForm.notes}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, notes: e.target.value })
                  }
                  placeholder="Conte os detalhes: nome do aniversariante, idade, tamanho do bolo..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar Pedido pelo WhatsApp</span>
              </button>
            </form>
          </div>
        </section>

        {/* SECTION 3: GALERIA / TRABALHOS JÁ REALIZADOS */}
        <section id="galeria" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col items-center text-center mb-8 gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
                  Portfólio Artesanal
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-brand-900 mt-1">
                  Trabalhos já Realizados
                </h2>
              </div>

              {/* Wrapped Category Filter Bar */}
              <div className="flex flex-wrap items-center justify-center gap-2 w-full max-w-4xl">
                {['Todos', ...categoryNames].map((cat) => {
                  const active = galleryCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setGalleryCategory(cat);
                        setGalleryPage(1);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all border ${
                        active
                          ? 'bg-brand-800 text-white border-brand-800 shadow-sm'
                          : 'bg-white text-stone-600 border-brand-200 hover:border-brand-400 hover:text-brand-800'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {paginatedGallery.length === 0 ? (
              <div className="text-center py-12 px-4 bg-white/60 rounded-2xl border border-dashed border-brand-200">
                <p className="text-stone-500 text-sm sm:text-base">
                  Em breve novas fotos dos nossos trabalhos artesanais por aqui.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {paginatedGallery.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          url: item.imageUrl,
                          caption: item.caption || item.category,
                        })
                      }
                      className="group relative aspect-square rounded-2xl overflow-hidden bg-cream-200 border border-brand-100 shadow-sm"
                    >
                      <img
                        src={optimizeCloudinaryUrl(item.imageUrl, 600)}
                        alt={item.caption || item.category || 'Trabalho realizado'}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {(item.caption || item.category) && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent p-3 text-left opacity-95">
                          <p className="text-white text-xs font-medium truncate">
                            {item.caption || item.category}
                          </p>
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                {totalGalleryPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={galleryPage === 1}
                      onClick={() => setGalleryPage((p) => Math.max(1, p - 1))}
                      className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm text-stone-600 px-3">
                      Página {galleryPage} de {totalGalleryPages}
                    </span>
                    <button
                      type="button"
                      disabled={galleryPage === totalGalleryPages}
                      onClick={() =>
                        setGalleryPage((p) =>
                          Math.min(totalGalleryPages, p + 1)
                        )
                      }
                      className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* SECTION 4: COMO ENCOMENDAR */}
        <section
          id="como-encomendar"
          className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-white border-y border-brand-100"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
                Passo a Passo
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-brand-900 mt-1">
                Como Encomendar
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Gift,
                  title: '1. Escolha no Catálogo',
                  desc: 'Navegue pelas categorias e escolha os itens ou kits que combinam com sua festa.',
                },
                {
                  icon: MessageCircle,
                  title: '2. Combine pelo WhatsApp',
                  desc: 'Clique em "Pedir" e nos envie o tema, cores, nome e data da comemoração.',
                },
                {
                  icon: Palette,
                  title: '3. Arte & Produção',
                  desc: 'Criamos sua personalização artesanalmente com todo cuidado e acabamento.',
                },
                {
                  icon: Clock,
                  title: '4. Entrega ou Retirada',
                  desc: `Prontinho para encantar! Retirada em ${settings.city} ou envio combinado.`,
                },
              ].map((step) => (
                <div
                  key={step.title}
                  className="p-6 rounded-2xl bg-cream-50 border border-brand-100 text-center flex flex-col items-center"
                >
                  <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center mb-4">
                    <step.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif font-semibold text-base sm:text-lg text-brand-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: MURAL DE CARINHO */}
        <section id="mural" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
                Depoimentos
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-brand-900 mt-1">
                Mural de Carinho
              </h2>
              <p className="text-sm sm:text-base text-stone-600 mt-2">
                Veja o que nossas clientes dizem e deixe sua mensagem também.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
              {/* Messages List */}
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {approvedReviews.length === 0 ? (
                  <div className="sm:col-span-2 text-center py-10 px-4 bg-white/70 rounded-2xl border border-dashed border-brand-200">
                    <Heart className="w-7 h-7 text-brand-300 mx-auto mb-2" />
                    <p className="text-sm text-stone-500">
                      Seja a primeira pessoa a deixar um recado no nosso Mural
                      de Carinho!
                    </p>
                  </div>
                ) : (
                  approvedReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 rounded-2xl bg-white border border-brand-100 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-0.5 text-amber-400 mb-2">
                          {Array.from({ length: rev.rating || 5 }).map(
                            (_, idx) => (
                              <Star
                                key={idx}
                                className="w-3.5 h-3.5 fill-current"
                              />
                            )
                          )}
                        </div>
                        <p className="text-sm text-stone-700 leading-relaxed">
                          &ldquo;{rev.message}&rdquo;
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-brand-50">
                        <p className="text-sm font-semibold text-brand-900">
                          {rev.name}
                        </p>
                        {rev.city && (
                          <p className="text-xs text-stone-500">{rev.city}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Leave a Message Form */}
              <form
                onSubmit={handleSubmitReview}
                className="bg-white rounded-2xl border border-brand-100 p-5 sm:p-6 shadow-sm space-y-3.5"
              >
                <h3 className="font-serif font-semibold text-lg text-brand-900 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-brand-600" />
                  Deixe seu recado
                </h3>
                <input
                  type="text"
                  required
                  value={reviewForm.name}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, name: e.target.value })
                  }
                  placeholder="Seu nome"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <input
                  type="text"
                  value={reviewForm.city}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, city: e.target.value })
                  }
                  placeholder="Cidade (opcional)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <div className="flex items-center gap-1.5 py-1">
                  <span className="text-xs text-stone-500 mr-1">Nota:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setReviewForm({ ...reviewForm, rating: star })
                      }
                      className="p-0.5"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewForm.rating
                            ? 'text-amber-400 fill-current'
                            : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  required
                  value={reviewForm.message}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, message: e.target.value })
                  }
                  placeholder="Conte como foi sua experiência..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar Mensagem</span>
                </button>
                {reviewStatus && (
                  <p className="text-xs text-brand-700 bg-brand-50 p-3 rounded-xl">
                    {reviewStatus}
                  </p>
                )}
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-brand-900 text-brand-100 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left">
            <p className="font-serif text-xl font-semibold text-white">
              {settings.brandName}
            </p>
            <p className="text-xs text-brand-200 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              {settings.city}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-brand-200">
            {settings.instagram && (
              <a
                href={settings.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                Instagram
              </a>
            )}
            <a
              href={buildWhatsAppUrl(
                settings.whatsapp,
                `Olá! Vim pelo site do ${settings.brandName}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="inline-flex items-center gap-1 text-brand-300/70 hover:text-white transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>Acesso Restrito</span>
            </button>
          </div>
        </div>
      </footer>

      {/* LIGHTBOX MODAL */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={optimizeCloudinaryUrl(lightboxImage.url, 1200)}
              alt={lightboxImage.caption || 'Imagem ampliada'}
              className="w-full max-h-[80vh] object-contain bg-stone-900"
            />
            {lightboxImage.caption && (
              <div className="p-3.5 text-center text-sm font-medium text-stone-700 bg-white">
                {lightboxImage.caption}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADMIN MODAL */}
      {adminModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          {!isAdmin ? (
            <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl text-center">
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="absolute top-4 right-4 text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-brand-900">
                Painel Administrativo
              </h2>
              <p className="text-sm text-stone-600 mt-2">
                Acesso exclusivo da proprietária. Entre com a conta Google
                autorizada para gerenciar o catálogo.
              </p>

              {authError && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="mt-6 w-full py-3 px-4 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-800 text-sm font-semibold transition-colors"
              >
                Entrar com o Google
              </button>
            </div>
          ) : (
            <div className="relative w-full max-w-5xl max-h-[92vh] bg-cream-50 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
              {/* Admin Header */}
              <div className="p-4 sm:p-6 bg-white border-b border-brand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-brand-900">
                    Painel Administrativo
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-xs text-stone-500">
                      Conectada como: <strong>{user.email}</strong>
                    </span>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                        isCloudinaryConfigured
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {isCloudinaryConfigured
                        ? 'Cloudinary Ativo (500+ fotos)'
                        : 'Cloudinary não configurado'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-100"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sair da conta
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminModalOpen(false)}
                    className="px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
                  >
                    Fechar
                  </button>
                </div>
              </div>

              {/* Admin Tabs */}
              <div className="px-4 sm:px-6 pt-3 bg-white border-b border-brand-100 flex flex-wrap gap-2">
                {[
                  { id: 'produtos', label: 'Produtos' },
                  { id: 'categorias', label: 'Categorias' },
                  { id: 'galeria', label: 'Galeria (Lote)' },
                  { id: 'chat', label: 'Chat & Depoimentos' },
                  { id: 'config', label: 'Configurações & Backup' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAdminTab(tab.id)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-t-xl border-b-2 transition-colors ${
                      adminTab === tab.id
                        ? 'border-brand-700 text-brand-800 bg-brand-50/50'
                        : 'border-transparent text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Admin Body */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
                {/* TAB: PRODUTOS */}
                {adminTab === 'produtos' && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleSaveProduct}
                      className="bg-white p-4 sm:p-5 rounded-2xl border border-brand-100 space-y-4"
                    >
                      <h3 className="font-serif font-semibold text-lg text-brand-900">
                        {editingProductId ? 'Editar Produto' : 'Novo Produto'}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <input
                          type="text"
                          required
                          placeholder="Nome do produto"
                          value={productForm.name}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              name: e.target.value,
                            })
                          }
                          className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                        />
                        <select
                          value={productForm.category}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              category: e.target.value,
                            })
                          }
                          className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm bg-white"
                        >
                          {categoryNames.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Preço (ex: R$ 25,00 ou Sob consulta)"
                          value={productForm.price}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              price: e.target.value,
                            })
                          }
                          className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                        />
                        <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-brand-300 bg-brand-50/50 text-xs sm:text-sm text-brand-800 cursor-pointer hover:bg-brand-50">
                          <Upload className="w-4 h-4" />
                          <span>
                            {uploadingProductImg
                              ? 'Enviando foto...'
                              : 'Subir foto do produto'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleProductImageUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <input
                        type="url"
                        placeholder="Ou cole o link direto da imagem (opcional)"
                        value={productForm.imageUrl}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            imageUrl: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                      />
                      <textarea
                        rows={2}
                        placeholder="Descrição curta do produto"
                        value={productForm.description}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            description: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={uploadingProductImg}
                          className="px-5 py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          {editingProductId
                            ? 'Salvar Alterações'
                            : 'Cadastrar Produto'}
                        </button>
                        {editingProductId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProductId(null);
                              setProductForm({
                                name: '',
                                category: categoryNames[0],
                                price: '',
                                description: '',
                                imageUrl: '',
                              });
                            }}
                            className="px-4 py-2.5 rounded-full border border-stone-300 text-sm"
                          >
                            Cancelar
                          </button>
                        )}
                      </div>
                    </form>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {products.map((prod) => (
                        <div
                          key={prod.id}
                          className="bg-white p-3.5 rounded-2xl border border-brand-100 flex items-center gap-3"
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
                            <p className="font-semibold text-sm text-brand-900 truncate">
                              {prod.name}
                            </p>
                            <p className="text-xs text-stone-500 truncate">
                              {prod.category}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <button
                                type="button"
                                onClick={() => handleEditProduct(prod)}
                                className="text-xs text-brand-700 hover:underline inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(prod.id)}
                                className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Excluir
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB: CATEGORIAS */}
                {adminTab === 'categorias' && (
                  <div className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4">
                    <h3 className="font-serif font-semibold text-lg text-brand-900">
                      Gerenciar Categorias
                    </h3>
                    <form
                      onSubmit={handleAddCategory}
                      className="flex flex-col sm:flex-row gap-2.5"
                    >
                      <input
                        type="text"
                        required
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="Nova categoria (ex: Caixas Milk)"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                      />
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-full bg-brand-700 text-white text-sm font-medium"
                      >
                        Adicionar
                      </button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      {categories.length === 0 ? (
                        <p className="text-xs text-stone-500">
                          Usando categorias padrão:{' '}
                          {DEFAULT_CATEGORIES.join(', ')}. Adicione uma nova
                          acima para personalizar a lista.
                        </p>
                      ) : (
                        categories.map((cat) => (
                          <span
                            key={cat.id}
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 text-brand-900 text-xs font-medium border border-brand-200"
                          >
                            {cat.name}
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* TAB: GALERIA (LOTE) */}
                {adminTab === 'galeria' && (
                  <div className="space-y-5">
                    <div className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4">
                      <h3 className="font-serif font-semibold text-lg text-brand-900">
                        Upload em Lote para a Galeria
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <select
                          value={batchCategory}
                          onChange={(e) => setBatchCategory(e.target.value)}
                          className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm bg-white"
                        >
                          {categoryNames.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={batchCaption}
                          onChange={(e) => setBatchCaption(e.target.value)}
                          placeholder="Legenda opcional para este lote"
                          className="px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                        />
                      </div>
                      <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/40 text-brand-800 cursor-pointer hover:bg-brand-50">
                        <Upload className="w-6 h-6" />
                        <span className="text-sm font-medium text-center">
                          Clique para selecionar uma ou várias fotos de uma vez
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleBatchUpload}
                          className="hidden"
                        />
                      </label>
                      {batchProgress && (
                        <p className="text-xs font-medium text-brand-700">
                          {batchProgress}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {gallery.map((item) => (
                        <div
                          key={item.id}
                          className="relative aspect-square rounded-xl overflow-hidden border border-brand-100"
                        >
                          <img
                            src={optimizeCloudinaryUrl(item.imageUrl, 300)}
                            alt={item.caption || 'Galeria'}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteGalleryItem(item.id)}
                            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB: CHAT & DEPOIMENTOS */}
                {adminTab === 'chat' && (
                  <div className="space-y-3">
                    {reviews.length === 0 ? (
                      <p className="text-sm text-stone-500">
                        Nenhum depoimento recebido ainda.
                      </p>
                    ) : (
                      reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="bg-white p-4 rounded-2xl border border-brand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-brand-900">
                                {rev.name}
                              </span>
                              <span
                                className={`text-[11px] px-2 py-0.5 rounded-full ${
                                  rev.approved
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {rev.approved ? 'Público' : 'Aguardando aprovação'}
                              </span>
                            </div>
                            <p className="text-sm text-stone-600 mt-1">
                              {rev.message}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleApproveReview(rev)}
                              className="px-3.5 py-1.5 rounded-full bg-brand-700 text-white text-xs font-medium inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {rev.approved ? 'Ocultar' : 'Aprovar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rev.id)}
                              className="p-2 rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* TAB: CONFIGURAÇÕES & BACKUP */}
                {adminTab === 'config' && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleSaveSettings}
                      className="bg-white p-5 rounded-2xl border border-brand-100 space-y-4"
                    >
                      <h3 className="font-serif font-semibold text-lg text-brand-900">
                        Dados da Loja
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 mb-1">
                            Nome da Marca
                          </label>
                          <input
                            type="text"
                            value={settingsForm.brandName}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                brandName: e.target.value,
                              })
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 mb-1">
                            WhatsApp (55 + DDD + 9 dígitos, só números)
                          </label>
                          <input
                            type="text"
                            value={settingsForm.whatsapp}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                whatsapp: e.target.value,
                              })
                            }
                            placeholder="5535997360418"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 mb-1">
                            Link do Instagram
                          </label>
                          <input
                            type="url"
                            value={settingsForm.instagram}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                instagram: e.target.value,
                              })
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 mb-1">
                            Cidade / Região
                          </label>
                          <input
                            type="text"
                            value={settingsForm.city}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                city: e.target.value,
                              })
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-medium"
                        >
                          Salvar Configurações
                        </button>
                        {settingsSavedMsg && (
                          <span className="text-xs font-medium text-emerald-700">
                            {settingsSavedMsg}
                          </span>
                        )}
                      </div>
                    </form>

                    <div className="bg-white p-5 rounded-2xl border border-brand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-serif font-semibold text-base text-brand-900">
                          Backup de Segurança (JSON)
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Exporte todos os produtos, links das fotos, categorias
                          e depoimentos.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleExportBackup}
                        className="px-5 py-2.5 rounded-full border border-brand-300 text-brand-800 hover:bg-brand-50 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        Exportar JSON
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
