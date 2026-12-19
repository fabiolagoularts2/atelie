import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Search,
  Instagram,
  MessageCircle,
  Sparkles,
  Heart,
  Lock,
  X,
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
  Loader2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  auth,
  translateFirebaseError,
  isFirebaseConfigured,
} from './config/firebase';
import { optimizeCloudinaryUrl } from './config/cloudinary';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from './utils/constants';
import { buildWhatsAppUrl, formatEventDateBr } from './utils/formatters';
import {
  checkIsUserAdmin,
  subscribeProducts,
  subscribeCategories,
  subscribeGallery,
  subscribePublicReviews,
  subscribeAllReviews,
  subscribeOrders,
  subscribeAdmins,
  subscribeSettings,
  createOrder,
  createReview,
} from './services/database';
import BrandLogo from './components/BrandLogo';
import ToastContainer from './components/ToastContainer';
import ConfirmModal from './components/ConfirmModal';
import AdminLoginModal from './components/admin/AdminLoginModal';
import AdminPanel from './components/admin/AdminPanel';

const ITEMS_PER_PAGE = 12;

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [publicReviews, setPublicReviews] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loadingPublic, setLoadingPublic] = useState(true);

  const [allReviews, setAllReviews] = useState([]);
  const [orders, setOrders] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [firestoreError, setFirestoreError] = useState('');

  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminModalOpen, setAdminModalOpen] = useState(() => {
    const path = window.location.pathname.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return path === '/admin' || hash === '#admin';
  });
  const [authBannerError, setAuthBannerError] = useState('');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [catalogPage, setCatalogPage] = useState(1);

  const [galleryCategory, setGalleryCategory] = useState('Todos');
  const [galleryPage, setGalleryPage] = useState(1);

  const [lightboxImage, setLightboxImage] = useState(null);

  const [orderForm, setOrderForm] = useState({
    name: '',
    phone: '',
    category: DEFAULT_CATEGORIES[0],
    theme: '',
    eventDate: '',
    quantity: '',
    notes: '',
  });
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [lastOrderConfirmation, setLastOrderConfirmation] = useState(null);

  const [reviewForm, setReviewForm] = useState({
    name: '',
    city: '',
    message: '',
    rating: 5,
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);

  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirmar',
    danger: true,
    loading: false,
    onConfirm: null,
  });

  const notify = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const requestConfirm = useCallback((opts) => {
    setConfirmState({
      open: true,
      title: opts.title || 'Confirmar ação',
      message: opts.message || 'Deseja continuar?',
      confirmLabel: opts.confirmLabel || 'Confirmar',
      danger: opts.danger !== false,
      loading: false,
      onConfirm: opts.onConfirm,
    });
  }, []);

  const handleConfirmExecute = async () => {
    if (!confirmState.onConfirm) {
      setConfirmState((prev) => ({ ...prev, open: false }));
      return;
    }
    setConfirmState((prev) => ({ ...prev, loading: true }));
    try {
      await confirmState.onConfirm();
    } finally {
      setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
    }
  };

  const openAdminModal = () => {
    setAdminModalOpen(true);
    if (window.location.pathname !== '/admin') {
      window.history.replaceState(null, '', '/admin');
    }
  };

  const closeAdminModal = () => {
    setAdminModalOpen(false);
    if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
      window.history.replaceState(null, '', '/');
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setCheckingAuth(false);
      return undefined;
    }
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setCheckingAuth(true);
      if (!currentUser) {
        setUser(null);
        setIsAdmin(false);
        setCheckingAuth(false);
        return;
      }
      try {
        const { authorized } = await checkIsUserAdmin(currentUser.email);
        if (authorized) {
          setUser(currentUser);
          setIsAdmin(true);
          setAuthBannerError('');
        } else {
          setUser(null);
          setIsAdmin(false);
          setAuthBannerError(
            `A conta ${currentUser.email} não possui permissão administrativa.`
          );
          await signOut(auth);
        }
      } catch (err) {
        setUser(null);
        setIsAdmin(false);
        setAuthBannerError(translateFirebaseError(err));
      } finally {
        setCheckingAuth(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoadingPublic(false);
      setFirestoreError(
        'As variáveis de ambiente do Firebase não estão configuradas.'
      );
      return undefined;
    }

    let settled = false;
    const markLoaded = () => {
      if (!settled) {
        settled = true;
        setLoadingPublic(false);
      }
    };

    const handleSubError = (err) => {
      markLoaded();
      setFirestoreError(translateFirebaseError(err));
    };

    const unsubProducts = subscribeProducts((list) => {
      setProducts(list);
      markLoaded();
    }, handleSubError);

    const unsubCategories = subscribeCategories(setCategories, handleSubError);
    const unsubGallery = subscribeGallery(setGallery, handleSubError);
    const unsubPublicReviews = subscribePublicReviews(setPublicReviews, handleSubError);
    const unsubSettings = subscribeSettings(setSettings, handleSubError);

    return () => {
      unsubProducts();
      unsubCategories();
      unsubGallery();
      unsubPublicReviews();
      unsubSettings();
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setAllReviews([]);
      setOrders([]);
      setAdmins([]);
      return undefined;
    }

    const handleAdminSubError = (err) => {
      setFirestoreError(translateFirebaseError(err));
    };

    const unsubAllReviews = subscribeAllReviews((list) => {
      setAllReviews(list);
      setFirestoreError('');
    }, handleAdminSubError);

    const unsubOrders = subscribeOrders(setOrders, handleAdminSubError);
    const unsubAdmins = subscribeAdmins(setAdmins, handleAdminSubError);

    return () => {
      unsubAllReviews();
      unsubOrders();
      unsubAdmins();
    };
  }, [isAdmin]);

  const categoryNames = useMemo(() => {
    if (categories.length > 0) return categories.map((c) => c.name);
    return DEFAULT_CATEGORIES;
  }, [categories]);

  useEffect(() => {
    if (categoryNames.length > 0 && !categoryNames.includes(orderForm.category)) {
      setOrderForm((prev) => ({ ...prev, category: categoryNames[0] }));
    }
  }, [categoryNames, orderForm.category]);

  const visibleProducts = useMemo(() => {
    return products
      .filter((p) => p.active !== false)
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return visibleProducts.filter((item) => {
      const matchesCat =
        selectedCategory === 'Todos' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [visibleProducts, selectedCategory, searchTerm]);

  const totalCatalogPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  );
  const safeCatalogPage = Math.min(catalogPage, totalCatalogPages);
  const paginatedProducts = filteredProducts.slice(
    (safeCatalogPage - 1) * ITEMS_PER_PAGE,
    safeCatalogPage * ITEMS_PER_PAGE
  );

  const filteredGallery = useMemo(() => {
    return gallery.filter(
      (item) => galleryCategory === 'Todos' || item.category === galleryCategory
    );
  }, [gallery, galleryCategory]);

  const totalGalleryPages = Math.max(
    1,
    Math.ceil(filteredGallery.length / ITEMS_PER_PAGE)
  );
  const safeGalleryPage = Math.min(galleryPage, totalGalleryPages);
  const paginatedGallery = filteredGallery.slice(
    (safeGalleryPage - 1) * ITEMS_PER_PAGE,
    safeGalleryPage * ITEMS_PER_PAGE
  );

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAdmin(false);
      setUser(null);
      notify('info', 'Você saiu do Painel Administrativo.');
    } catch (err) {
      notify('error', translateFirebaseError(err));
    }
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!orderForm.name.trim() || orderForm.name.trim().length < 2) {
      notify('error', 'Informe seu nome para continuar com o orçamento.');
      return;
    }

    setSubmittingOrder(true);
    let protocol = '';
    let savedToDb = false;

    try {
      const docId = await createOrder(orderForm);
      protocol = docId.slice(0, 8).toUpperCase();
      savedToDb = true;
    } catch (err) {
      console.error('Erro ao salvar pedido no Firestore:', err);
      notify(
        'error',
        `Não foi possível salvar no histórico do sistema (${translateFirebaseError(
          err
        )}), mas você ainda pode enviar pelo WhatsApp abaixo.`
      );
    } finally {
      setSubmittingOrder(false);
    }

    const lines = [
      `Olá! Gostaria de fazer um orçamento no *${settings.brandName}* ✨`,
      protocol ? `• *Protocolo:* #${protocol}` : '',
      `• *Nome:* ${orderForm.name.trim()}`,
      orderForm.phone ? `• *WhatsApp:* ${orderForm.phone.trim()}` : '',
      `• *Categoria:* ${orderForm.category}`,
      orderForm.theme ? `• *Tema / Cores:* ${orderForm.theme.trim()}` : '',
      orderForm.eventDate
        ? `• *Data da festa:* ${formatEventDateBr(orderForm.eventDate)}`
        : '',
      orderForm.quantity ? `• *Quantidade:* ${orderForm.quantity.trim()}` : '',
      orderForm.notes ? `• *Detalhes:* ${orderForm.notes.trim()}` : '',
    ].filter(Boolean);

    const waUrl = buildWhatsAppUrl(settings.whatsapp, lines.join('
'));

    setLastOrderConfirmation({
      protocol,
      savedToDb,
      waUrl,
      customerName: orderForm.name.trim(),
    });

    if (savedToDb) {
      notify(
        'success',
        `Pedido #${protocol} registrado! Abrindo WhatsApp para finalizar o atendimento.`
      );
      setOrderForm({
        name: '',
        phone: '',
        category: categoryNames[0] || DEFAULT_CATEGORIES[0],
        theme: '',
        eventDate: '',
        quantity: '',
        notes: '',
      });
    }

    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewFeedback(null);

    if (reviewForm.name.trim().length < 2) {
      setReviewFeedback({
        type: 'error',
        text: 'Informe seu nome (mínimo 2 caracteres).',
      });
      return;
    }
    if (reviewForm.message.trim().length < 2) {
      setReviewFeedback({
        type: 'error',
        text: 'Escreva sua mensagem antes de enviar.',
      });
      return;
    }

    setSubmittingReview(true);
    try {
      await createReview(reviewForm);
      setReviewForm({ name: '', city: '', message: '', rating: 5 });
      setReviewFeedback({
        type: 'success',
        text: 'Obrigada pelo carinho! Sua mensagem foi salva e aparecerá no mural assim que for aprovada pelo Ateliê.',
      });
      notify('success', 'Depoimento enviado com sucesso!');
    } catch (err) {
      console.error('Erro ao enviar depoimento:', err);
      const msg = translateFirebaseError(err);
      setReviewFeedback({ type: 'error', text: msg });
      notify('error', msg);
    } finally {
      setSubmittingReview(false);
    }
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
      <header className="sticky top-0 z-40 bg-cream-50/95 backdrop-blur-md border-b border-brand-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          <a href="#catalogo" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <BrandLogo />
            <div className="min-w-0">
              <p className="font-serif font-semibold text-base sm:text-lg text-brand-900 leading-tight truncate">
                {settings.brandName}
              </p>
              <p className="text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-stone-500 truncate">
                {settings.subtitle}
              </p>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Principal">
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

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-9 h-9 rounded-full border border-brand-200 text-brand-800 flex items-center justify-center hover:bg-brand-50"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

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
        <section id="catalogo" className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                {settings.heroBadge || DEFAULT_SETTINGS.heroBadge}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-brand-900">
                {settings.heroTitle || DEFAULT_SETTINGS.heroTitle}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-stone-600">
                {settings.heroDescription || DEFAULT_SETTINGS.heroDescription}
              </p>
            </div>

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

            {loadingPublic ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-stone-500">
                <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
                <p className="text-sm">Carregando catálogo...</p>
              </div>
            ) : paginatedProducts.length === 0 ? (
              <div className="text-center py-14 px-4 bg-white/60 rounded-2xl border border-dashed border-brand-200 space-y-2">
                <p className="text-stone-700 font-medium">
                  {visibleProducts.length === 0
                    ? 'Nosso catálogo está sendo atualizado com novidades!'
                    : 'Nenhum produto encontrado nesta busca.'}
                </p>
                <p className="text-sm text-stone-500">
                  {visibleProducts.length === 0
                    ? 'Você já pode montar seu pedido personalizado logo abaixo ou falar conosco no WhatsApp.'
                    : 'Tente outra palavra-chave ou limpe os filtros selecionados.'}
                </p>
                {(searchTerm || selectedCategory !== 'Todos') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedCategory('Todos');
                      setCatalogPage(1);
                    }}
                    className="mt-2 px-4 py-2 rounded-full border border-brand-300 text-brand-700 text-xs font-medium hover:bg-brand-50"
                  >
                    Limpar filtros
                  </button>
                )}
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
                        {product.featured && (
                          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 text-[10px] font-bold inline-flex items-center gap-0.5 shadow-sm">
                            <Star className="w-3 h-3 fill-current" /> Destaque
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
                              }${product.price ? ` - ${product.price}` : ''}) do ${
                                settings.brandName
                              }.`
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

                {totalCatalogPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={safeCatalogPage === 1}
                      onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                      aria-label="Página anterior"
                      className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40 hover:bg-brand-50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm text-stone-600 px-3">
                      Página {safeCatalogPage} de {totalCatalogPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeCatalogPage === totalCatalogPages}
                      onClick={() =>
                        setCatalogPage((p) => Math.min(totalCatalogPages, p + 1))
                      }
                      aria-label="Próxima página"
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
                Preencha os detalhes da sua festa. Seu pedido fica registrado no
                nosso sistema e abre pronto no WhatsApp.
              </p>
            </div>

            <form
              onSubmit={handleSubmitOrder}
              className="bg-white rounded-3xl border border-brand-100 p-5 sm:p-8 shadow-sm space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Seu Nome *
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
                    Seu WhatsApp (para retorno)
                  </label>
                  <input
                    type="tel"
                    value={orderForm.phone}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, phone: e.target.value })
                    }
                    placeholder="Ex: (35) 99999-9999"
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
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Data do Evento
                  </label>
                  <input
                    type="date"
                    value={orderForm.eventDate}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, eventDate: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Quantidade Estimada
                  </label>
                  <input
                    type="text"
                    value={orderForm.quantity}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, quantity: e.target.value })
                    }
                    placeholder="Ex: 30 unidades"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                  />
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
                disabled={submittingOrder}
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
              >
                {submittingOrder ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MessageCircle className="w-4 h-4" />
                )}
                <span>
                  {submittingOrder
                    ? 'Registrando pedido...'
                    : 'Registrar e Enviar pelo WhatsApp'}
                </span>
              </button>

              {lastOrderConfirmation && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm">
                      <p className="font-semibold">
                        {lastOrderConfirmation.savedToDb
                          ? `Pedido #${lastOrderConfirmation.protocol} salvo com sucesso!`
                          : 'Mensagem pronta para o WhatsApp!'}
                      </p>
                      <p className="text-emerald-800 mt-0.5">
                        Caso o WhatsApp não tenha aberto automaticamente, clique no botão ao lado.
                      </p>
                    </div>
                  </div>
                  <a
                    href={lastOrderConfirmation.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    Abrir WhatsApp <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </form>
          </div>
        </section>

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
                  {gallery.length === 0
                    ? 'Em breve novas fotos dos nossos trabalhos artesanais por aqui.'
                    : 'Nenhuma foto cadastrada nesta categoria ainda.'}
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
                      disabled={safeGalleryPage === 1}
                      onClick={() => setGalleryPage((p) => Math.max(1, p - 1))}
                      aria-label="Página anterior da galeria"
                      className="p-2 rounded-full border border-brand-200 bg-white disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm text-stone-600 px-3">
                      Página {safeGalleryPage} de {totalGalleryPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeGalleryPage === totalGalleryPages}
                      onClick={() =>
                        setGalleryPage((p) => Math.min(totalGalleryPages, p + 1))
                      }
                      aria-label="Próxima página da galeria"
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
              {settings.businessHours && (
                <p className="text-xs sm:text-sm text-stone-500 mt-2">
                  Atendimento: {settings.businessHours}
                </p>
              )}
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
                  desc: 'Clique em "Pedir" ou preencha o formulário com tema, cores, nome e data.',
                },
                {
                  icon: Palette,
                  title: '3. Arte & Produção',
                  desc: 'Criamos sua personalização artesanalmente com todo cuidado e acabamento.',
                },
                {
                  icon: Clock,
                  title: '4. Entrega ou Retirada',
                  desc:
                    settings.deliveryNotice ||
                    `Prontinho para encantar! Retirada em ${settings.city} ou envio combinado.`,
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="p-6 rounded-2xl bg-cream-50 border border-brand-100 text-center flex flex-col items-center"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif font-semibold text-base sm:text-lg text-brand-900">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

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
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {publicReviews.length === 0 ? (
                  <div className="sm:col-span-2 text-center py-10 px-4 bg-white/70 rounded-2xl border border-dashed border-brand-200">
                    <Heart className="w-7 h-7 text-brand-300 mx-auto mb-2" />
                    <p className="text-sm text-stone-500">
                      Seja a primeira pessoa a deixar um recado no nosso Mural
                      de Carinho!
                    </p>
                  </div>
                ) : (
                  publicReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 rounded-2xl bg-white border border-brand-100 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-0.5 text-amber-400 mb-2">
                          {Array.from({ length: rev.rating || 5 }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="text-sm text-stone-700 leading-relaxed">
                          &ldquo;{rev.message}&rdquo;
                        </p>
                        {rev.adminReply && (
                          <div className="mt-3 p-2.5 rounded-xl bg-brand-50/70 border border-brand-100 text-xs text-brand-900">
                            <strong>{settings.brandName}:</strong> {rev.adminReply}
                          </div>
                        )}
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
                  minLength={2}
                  maxLength={80}
                  value={reviewForm.name}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, name: e.target.value })
                  }
                  placeholder="Seu nome"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <input
                  type="text"
                  maxLength={80}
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
                      aria-label={`Dar nota ${star}`}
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
                  minLength={2}
                  maxLength={1000}
                  value={reviewForm.message}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, message: e.target.value })
                  }
                  placeholder="Conte como foi sua experiência..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2.5 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {submittingReview ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{submittingReview ? 'Enviando...' : 'Enviar Mensagem'}</span>
                </button>
                {reviewFeedback && (
                  <p
                    className={`text-xs p-3 rounded-xl border leading-relaxed ${
                      reviewFeedback.type === 'success'
                        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                        : 'text-red-800 bg-red-50 border-red-200'
                    }`}
                  >
                    {reviewFeedback.text}
                  </p>
                )}
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-brand-900 text-brand-100 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <BrandLogo size="sm" />
            <div>
              <p className="font-serif text-lg sm:text-xl font-semibold text-white">
                {settings.brandName}
              </p>
              <p className="text-xs text-brand-200 mt-0.5 flex items-center justify-center sm:justify-start gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {settings.city}
              </p>
            </div>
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
              onClick={openAdminModal}
              className="inline-flex items-center gap-1 text-brand-200/80 hover:text-white transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>{isAdmin ? 'Abrir Painel Admin' : 'Acesso Restrito'}</span>
            </button>
          </div>
        </div>
      </footer>

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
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
              aria-label="Fechar imagem"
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

      {adminModalOpen && !checkingAuth && (
        isAdmin && user ? (
          <AdminPanel
            user={user}
            products={products}
            categories={categories}
            categoryNames={categoryNames}
            gallery={gallery}
            orders={orders}
            reviews={allReviews}
            admins={admins}
            settings={settings}
            firestoreError={firestoreError}
            onLogout={handleLogout}
            onClose={closeAdminModal}
            notify={notify}
            requestConfirm={requestConfirm}
          />
        ) : (
          <AdminLoginModal
            initialError={authBannerError}
            onClose={closeAdminModal}
            onSuccess={(loggedUser) => {
              setUser(loggedUser);
              setIsAdmin(true);
              setAuthBannerError('');
              notify('success', `Bem-vinda ao Painel Administrativo, ${loggedUser.email}!`);
            }}
          />
        )
      )}

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        loading={confirmState.loading}
        onConfirm={handleConfirmExecute}
        onCancel={() =>
          !confirmState.loading &&
          setConfirmState((prev) => ({ ...prev, open: false }))
        }
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
