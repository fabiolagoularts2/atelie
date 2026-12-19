import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Lock,
  Instagram,
  MapPin,
  X,
  Image as ImageIcon,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Download,
  Upload,
} from 'lucide-react';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  ADMIN_EMAIL,
  isFirebaseConfigured,
} from './firebase';
import {
  isCloudinaryConfigured,
  optimizeCloudinaryUrl,
  uploadImageToCloudinary,
} from './cloudinary';

const PRODUCTS_PAGE_SIZE = 12;
const GALLERY_PAGE_SIZE = 16;

const DEFAULT_CONFIG = {
  brandName: 'Ateliê Fabíola Santos',
  subtitle: 'Papelaria Personalizada',
  whatsapp: '',
  instagram: 'https://www.instagram.com/fabiola.santos.18847',
  city: 'Paraisópolis - MG',
  moderateChat: true,
  categories: [
    'Papel de Arroz Personalizado',
    'Topos de Bolo',
    'Lembrancinhas Personalizadas',
    'Papelaria Artesanal',
    'Kits Personalizados',
    'Produtos para Festas e Comemorações',
  ],
};

const DEMO_PRODUCTS = [
  {
    id: 'modelo-1',
    name: 'Papel de Arroz Personalizado',
    category: 'Papel de Arroz Personalizado',
    price: 'Sob consulta',
    description:
      'Personalizado com o tema, foto ou nome desejado. (Edite ou substitua este modelo no Painel Administrativo).',
    image: '',
    createdAt: 3,
  },
  {
    id: 'modelo-2',
    name: 'Topo de Bolo Personalizado',
    category: 'Topos de Bolo',
    price: 'Sob consulta',
    description:
      'Produzido artesanalmente em camadas para dar destaque especial ao bolo. (Edite no Painel Administrativo).',
    image: '',
    createdAt: 2,
  },
  {
    id: 'modelo-3',
    name: 'Lembrancinhas Personalizadas',
    category: 'Lembrancinhas Personalizadas',
    price: 'Sob consulta',
    description:
      'Caixinhas e mimos personalizados no tema da sua comemoração. (Edite no Painel Administrativo).',
    image: '',
    createdAt: 1,
  },
];

function WhatsAppIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export default function App() {
  const [siteConfig, setSiteConfig] = useState(DEFAULT_CONFIG);
  const [products, setProducts] = useState(isFirebaseConfigured ? [] : DEMO_PRODUCTS);
  const [gallery, setGallery] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  // Filtros e Paginação
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [activeGalleryCategory, setActiveGalleryCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleProducts, setVisibleProducts] = useState(PRODUCTS_PAGE_SIZE);
  const [visibleGallery, setVisibleGallery] = useState(GALLERY_PAGE_SIZE);

  // Modais e UI
  const [lightbox, setLightbox] = useState(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState('produtos');
  const [adminUser, setAdminUser] = useState(null);
  const [toast, setToast] = useState('');

  // Chat de Depoimentos (Visitante)
  const [chatName, setChatName] = useState('');
  const [chatRating, setChatRating] = useState(5);
  const [chatMessage, setChatMessage] = useState('');

  // Formulários Admin
  const [editingProdId, setEditingProdId] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState(DEFAULT_CONFIG.categories[0]);
  const [prodPrice, setProdPrice] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodFile, setProdFile] = useState(null);
  const [prodSaving, setProdSaving] = useState(false);
  const [adminProdSearch, setAdminProdSearch] = useState('');

  const [newCategoryName, setNewCategoryName] = useState('');

  const [galFiles, setGalFiles] = useState([]);
  const [galCategory, setGalCategory] = useState(DEFAULT_CONFIG.categories[0]);
  const [galCaption, setGalCaption] = useState('');
  const [galProgress, setGalProgress] = useState(null);

  const [adminDepName, setAdminDepName] = useState('');
  const [adminDepRating, setAdminDepRating] = useState(5);
  const [adminDepMsg, setAdminDepMsg] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});

  const [cfgForm, setCfgForm] = useState({
    brandName: DEFAULT_CONFIG.brandName,
    whatsapp: DEFAULT_CONFIG.whatsapp,
    instagram: DEFAULT_CONFIG.instagram,
    city: DEFAULT_CONFIG.city,
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  // Listeners Firebase em tempo real
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !auth) return;

    const unsubConfig = onSnapshot(doc(db, 'siteData', 'config'), (snap) => {
      if (snap.exists()) {
        const merged = { ...DEFAULT_CONFIG, ...snap.data() };
        setSiteConfig(merged);
        setCfgForm({
          brandName: merged.brandName || '',
          whatsapp: merged.whatsapp || '',
          instagram: merged.instagram || '',
          city: merged.city || '',
        });
      }
    });

    const unsubProducts = onSnapshot(
      query(collection(db, 'produtos'), orderBy('createdAt', 'desc')),
      (snap) => {
        setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    const unsubGallery = onSnapshot(
      query(collection(db, 'galeria'), orderBy('createdAt', 'desc')),
      (snap) => {
        setGallery(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    const unsubTestimonials = onSnapshot(
      query(collection(db, 'depoimentos'), orderBy('createdAt', 'desc')),
      (snap) => {
        setTestimonials(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (user && (user.email || '').toLowerCase() === ADMIN_EMAIL) {
        setAdminUser(user);
      } else {
        if (user) await signOut(auth);
        setAdminUser(null);
      }
    });

    return () => {
      unsubConfig();
      unsubProducts();
      unsubGallery();
      unsubTestimonials();
      unsubAuth();
    };
  }, []);

  // WhatsApp Helpers
  const openWhatsApp = (text) => {
    const phone = (siteConfig.whatsapp || '').replace(/\D/g, '');
    if (!phone) {
      showToast('WhatsApp ainda não configurado no Painel Administrativo.');
      return;
    }
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  // Listas filtradas
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = activeCategory === 'Todos' || p.category === activeCategory;
      const matchSearch =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const filteredGallery = useMemo(() => {
    return gallery.filter(
      (g) => activeGalleryCategory === 'Todos' || g.category === activeGalleryCategory
    );
  }, [gallery, activeGalleryCategory]);

  const approvedTestimonials = useMemo(
    () => testimonials.filter((t) => t.approved !== false),
    [testimonials]
  );

  // Autenticação Google restrita
  const handleOpenAdminGate = () => {
    if (adminUser && adminUser.email.toLowerCase() === ADMIN_EMAIL) {
      setAdminOpen(true);
      return;
    }
    setLoginError('');
    setLoginModalOpen(true);
  };

  const handleGoogleSignIn = async () => {
    setLoginError('');
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setLoginError(
        'Configure as variáveis do Firebase (.env ou Vercel) para habilitar o Login com Google.'
      );
      return;
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = (result.user.email || '').toLowerCase();
      if (email !== ADMIN_EMAIL) {
        await signOut(auth);
        setLoginError(
          `Acesso negado. A conta "${email}" não tem permissão para acessar este painel.`
        );
        return;
      }
      setAdminUser(result.user);
      setLoginModalOpen(false);
      setAdminOpen(true);
      showToast('Bem-vinda ao Painel Administrativo!');
    } catch (err) {
      console.error(err);
      setLoginError(
        'Não foi possível concluir o login com o Google. Verifique se o domínio está autorizado no Firebase.'
      );
    }
  };

  const handleSignOut = async () => {
    if (auth) await signOut(auth);
    setAdminUser(null);
    setAdminOpen(false);
    showToast('Você saiu da conta administrativa.');
  };

  // Salvar configurações
  const persistConfig = async (nextConfig) => {
    setSiteConfig(nextConfig);
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'siteData', 'config'), nextConfig);
    }
  };

  // Enviar depoimento público
  const handlePublicTestimonialSubmit = async (e) => {
    e.preventDefault();
    if (!chatName.trim() || !chatMessage.trim()) return;
    const novo = {
      nome: chatName.trim(),
      mensagem: chatMessage.trim(),
      rating: chatRating,
      approved: !siteConfig.moderateChat,
      resposta: '',
      createdAt: Date.now(),
    };
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'depoimentos'), novo);
    } else {
      setTestimonials((prev) => [{ id: `local-${Date.now()}`, ...novo }, ...prev]);
    }
    setChatName('');
    setChatMessage('');
    setChatRating(5);
    showToast(
      siteConfig.moderateChat
        ? 'Recado enviado! Assim que aprovado, aparecerá no mural.'
        : 'Obrigada! Seu recado já está no mural.'
    );
  };

  // CRUD Produtos
  const resetProductForm = () => {
    setEditingProdId('');
    setProdName('');
    setProdCategory(siteConfig.categories[0] || '');
    setProdPrice('');
    setProdDesc('');
    setProdImageUrl('');
    setProdFile(null);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    setProdSaving(true);
    try {
      let image = prodImageUrl;
      if (prodFile) {
        image = await uploadImageToCloudinary(prodFile);
      }
      const payload = {
        name: prodName.trim(),
        category: prodCategory,
        price: prodPrice.trim(),
        description: prodDesc.trim(),
        image: image || '',
        createdAt: Date.now(),
      };
      if (isFirebaseConfigured && db) {
        if (editingProdId) {
          const { createdAt, ...fields } = payload;
          await updateDoc(doc(db, 'produtos', editingProdId), fields);
        } else {
          await addDoc(collection(db, 'produtos'), payload);
        }
      }
      resetProductForm();
      showToast('Produto salvo com sucesso!');
    } catch (err) {
      showToast(err.message || 'Erro ao salvar produto.');
    } finally {
      setProdSaving(false);
    }
  };

  const handleEditProduct = (p) => {
    setEditingProdId(p.id);
    setProdName(p.name || '');
    setProdCategory(p.category || siteConfig.categories[0] || '');
    setProdPrice(p.price || '');
    setProdDesc(p.description || '');
    setProdImageUrl(p.image || '');
    setProdFile(null);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Remover este produto do catálogo?')) return;
    if (isFirebaseConfigured && db) await deleteDoc(doc(db, 'produtos', id));
    showToast('Produto removido.');
  };

  // CRUD Categorias
  const handleAddCategory = async (e) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    if (!name || siteConfig.categories.includes(name)) return;
    await persistConfig({
      ...siteConfig,
      categories: [...siteConfig.categories, name],
    });
    setNewCategoryName('');
    showToast('Categoria adicionada!');
  };

  const handleDeleteCategory = async (name) => {
    if (!window.confirm(`Remover a categoria "${name}"?`)) return;
    await persistConfig({
      ...siteConfig,
      categories: siteConfig.categories.filter((c) => c !== name),
    });
    showToast('Categoria removida.');
  };

  // Upload em Lote Galeria
  const handleUploadGallery = async (e) => {
    e.preventDefault();
    if (!galFiles.length) return;
    setGalProgress({ current: 0, total: galFiles.length });
    try {
      for (let i = 0; i < galFiles.length; i++) {
        setGalProgress({ current: i + 1, total: galFiles.length });
        const url = await uploadImageToCloudinary(galFiles[i]);
        if (isFirebaseConfigured && db) {
          await addDoc(collection(db, 'galeria'), {
            image: url,
            category: galCategory,
            caption: galCaption.trim(),
            createdAt: Date.now() + i,
          });
        }
      }
      setGalFiles([]);
      setGalCaption('');
      showToast(`${galFiles.length} foto(s) publicada(s) na galeria!`);
    } catch (err) {
      showToast(err.message || 'Erro ao enviar fotos.');
    } finally {
      setTimeout(() => setGalProgress(null), 1000);
    }
  };

  const handleDeleteGallery = async (id) => {
    if (!window.confirm('Remover esta foto da galeria?')) return;
    if (isFirebaseConfigured && db) await deleteDoc(doc(db, 'galeria', id));
    showToast('Foto removida.');
  };

  // Exportar Backup JSON
  const handleExportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ siteConfig, products, gallery, testimonials }, null, 2)],
      { type: 'application/json' }
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'backup-atelie-fabiola-santos.json';
    a.click();
  };

  return (
    <div className="min-h-screen flex flex-col bg-creme text-marrom">
      {/* CABEÇALHO */}
      <header className="sticky top-0 z-40 bg-creme/90 backdrop-blur-md border-b border-rosaCha/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <a href="#catalogo" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-rosaCha border border-dourado/30 flex items-center justify-center text-rosaEscuro font-serif font-semibold text-lg shadow-sm group-hover:scale-105 transition">
              FS
            </div>
            <div>
              <span className="block font-serif text-lg sm:text-xl font-semibold text-marrom leading-tight">
                {siteConfig.brandName}
              </span>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-dourado font-medium">
                {siteConfig.subtitle}
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-marromSuave">
            <a href="#catalogo" className="hover:text-rosaEscuro transition">Catálogo</a>
            <a href="#pedido-rapido" className="hover:text-rosaEscuro transition">Fazer Pedido</a>
            <a href="#galeria" className="hover:text-rosaEscuro transition">Galeria</a>
            <a href="#como-encomendar" className="hover:text-rosaEscuro transition">Como Encomendar</a>
            <a href="#depoimentos" className="hover:text-rosaEscuro transition">Mural de Carinho</a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={siteConfig.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-9 h-9 rounded-full border border-rosaAntigo/30 bg-white flex items-center justify-center text-marromSuave hover:text-rosaEscuro hover:border-rosaAntigo transition"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <button
              onClick={() =>
                openWhatsApp(
                  `Olá! Vim pelo catálogo online do ${siteConfig.brandName} e gostaria de fazer um pedido personalizado.`
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rosaAntigo hover:bg-rosaEscuro text-white text-xs sm:text-sm font-medium shadow-sm transition"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SEÇÃO 1: NOSSO CATÁLOGO */}
        <section id="catalogo" className="pt-8 pb-16 sm:pt-12 sm:pb-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.22em] text-dourado mb-2">
                Feito à mão com carinho • {siteConfig.city}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-marrom mb-3">
                Nosso Catálogo
              </h1>
              <p className="text-sm sm:text-base text-marromSuave">
                Escolha sua categoria favorita ou busque o item ideal para tornar sua comemoração inesquecível.
              </p>
            </div>

            {/* Busca e Filtros */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-rosaCha shadow-card mb-8">
              <div className="relative mb-4">
                <Search className="w-4 h-4 text-marromSuave/60 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleProducts(PRODUCTS_PAGE_SIZE);
                  }}
                  placeholder="Pesquisar por produto ou categoria..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-creme border border-rosaCha text-sm text-marrom placeholder:text-marromSuave/50 focus:outline-none focus:border-rosaAntigo transition"
                />
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {['Todos', ...siteConfig.categories].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setActiveCategory(cat);
                      setVisibleProducts(PRODUCTS_PAGE_SIZE);
                    }}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                      activeCategory === cat
                        ? 'bg-rosaAntigo text-white shadow-sm'
                        : 'bg-creme text-marromSuave border border-rosaCha hover:border-rosaAntigo/50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grade de Produtos */}
            {filteredProducts.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.slice(0, visibleProducts).map((p) => (
                    <article
                      key={p.id}
                      className="bg-white rounded-2xl border border-rosaCha shadow-card overflow-hidden flex flex-col hover:shadow-soft transition"
                    >
                      <div className="aspect-[4/3] bg-rosaCha/35 relative overflow-hidden flex items-center justify-center">
                        {p.image ? (
                          <img
                            src={optimizeCloudinaryUrl(p.image, 700)}
                            alt={p.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="text-center p-6 text-marromSuave/50">
                            <ImageIcon className="w-9 h-9 mx-auto mb-2 opacity-50" />
                            <span className="text-xs">Foto do produto</span>
                          </div>
                        )}
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur text-[11px] font-medium text-marromSuave border border-rosaCha">
                          {p.category}
                        </span>
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <h3 className="font-serif text-lg font-semibold text-marrom mb-1.5">
                          {p.name}
                        </h3>
                        <p className="text-xs sm:text-sm text-marromSuave leading-relaxed mb-4 flex-1">
                          {p.description}
                        </p>
                        <div className="pt-3 border-t border-rosaCha/70 flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-dourado">
                            {p.price || 'Sob consulta'}
                          </span>
                          <button
                            onClick={() =>
                              openWhatsApp(
                                `Olá! Gostaria de fazer um pedido de *${p.name}* (${p.category}) que vi no catálogo online.`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-marrom/25 text-marrom hover:border-marrom hover:bg-creme text-xs font-medium transition"
                          >
                            <WhatsAppIcon className="w-4 h-4" />
                            <span>Pedir</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {filteredProducts.length > visibleProducts && (
                  <div className="text-center mt-8">
                    <button
                      onClick={() => setVisibleProducts((n) => n + PRODUCTS_PAGE_SIZE)}
                      className="px-7 py-2.5 rounded-full bg-white border border-rosaAntigo/50 text-sm font-medium text-marrom hover:bg-rosaCha/40 hover:border-rosaAntigo transition shadow-sm"
                    >
                      Carregar mais produtos ({filteredProducts.length - visibleProducts} restantes)
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-rosaAntigo/40">
                <p className="font-serif text-lg text-marrom mb-1">
                  Nenhum produto encontrado nesta busca.
                </p>
                <p className="text-sm text-marromSuave">
                  Tente outra categoria ou clique em "Todos".
                </p>
              </div>
            )}
          </div>
        </section>

        {/* SEÇÃO 2: PEDIDO INTERATIVO WHATSAPP */}
        <section id="pedido-rapido" className="py-14 bg-rosaCha/45 border-y border-rosaCha">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.22em] text-dourado mb-2">
              Atendimento Rápido
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-marrom mb-3">
              Faça seu Pedido pelo WhatsApp
            </h2>
            <p className="text-sm sm:text-base text-marromSuave mb-7 max-w-xl mx-auto">
              Toque no que você precisa e já abra a conversa no WhatsApp com a mensagem pronta para combinarmos o tema, as cores e os detalhes.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 mb-7">
              {siteConfig.categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() =>
                    openWhatsApp(
                      `Olá! Gostaria de encomendar itens da categoria *${cat}* do catálogo online.`
                    )
                  }
                  className="px-4 py-2 rounded-full bg-white border border-rosaAntigo/35 text-xs sm:text-sm font-medium text-marrom hover:border-rosaAntigo hover:text-rosaEscuro shadow-sm transition"
                >
                  {cat} →
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                openWhatsApp(
                  `Olá! Vim pelo catálogo online do ${siteConfig.brandName} e gostaria de fazer um pedido personalizado.`
                )
              }
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-marrom hover:bg-rosaEscuro text-white text-sm font-semibold shadow-soft transition"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span>Conversar agora no WhatsApp</span>
            </button>
          </div>
        </section>

        {/* SEÇÃO 3: GALERIA */}
        <section id="galeria" className="py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.22em] text-dourado mb-1.5">
                  Portfólio Artesanal
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-marrom">
                  Trabalhos Já Realizados
                </h2>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {['Todos', ...siteConfig.categories].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setActiveGalleryCategory(cat);
                      setVisibleGallery(GALLERY_PAGE_SIZE);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                      activeGalleryCategory === cat
                        ? 'bg-marrom text-white'
                        : 'bg-white border border-rosaCha text-marromSuave hover:border-rosaAntigo'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredGallery.length > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {filteredGallery.slice(0, visibleGallery).map((g) => (
                    <button
                      key={g.id}
                      onClick={() =>
                        setLightbox({
                          src: optimizeCloudinaryUrl(g.image, 1400),
                          caption: g.caption || g.category || '',
                        })
                      }
                      className="group relative aspect-square rounded-2xl overflow-hidden bg-rosaCha/30 border border-rosaCha"
                    >
                      <img
                        src={optimizeCloudinaryUrl(g.image, 480)}
                        alt={g.caption || ''}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        loading="lazy"
                        decoding="async"
                      />
                      {g.caption && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-3 text-left">
                          <span className="text-xs text-white font-medium">{g.caption}</span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                {filteredGallery.length > visibleGallery && (
                  <div className="text-center mt-8">
                    <button
                      onClick={() => setVisibleGallery((n) => n + GALLERY_PAGE_SIZE)}
                      className="px-7 py-2.5 rounded-full bg-white border border-rosaAntigo/50 text-sm font-medium text-marrom hover:bg-rosaCha/40 hover:border-rosaAntigo transition shadow-sm"
                    >
                      Carregar mais fotos ({filteredGallery.length - visibleGallery} restantes)
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-rosaAntigo/40">
                <p className="text-sm text-marromSuave">
                  Em breve novas fotos dos nossos trabalhos artesanais por aqui.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* SEÇÃO 4: COMO ENCOMENDAR & LOCALIZAÇÃO */}
        <section id="como-encomendar" className="py-16 bg-white border-y border-rosaCha/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.22em] text-dourado mb-2">
                Passo a Passo
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-marrom">
                Como Encomendar
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              {[
                {
                  n: 1,
                  t: 'Escolha no Catálogo',
                  d: 'Navegue pelas categorias, escolha os produtos desejados e clique no botão Pedir em qualquer item.',
                },
                {
                  n: 2,
                  t: 'Personalize os Detalhes',
                  d: 'Pelo WhatsApp, definimos o tema, nome, idade, cores e quantidade para deixar tudo com a sua cara.',
                },
                {
                  n: 3,
                  t: 'Produção e Retirada',
                  d: 'Após a confirmação, produzimos cada peça artesanalmente com capricho e combinamos a retirada ou entrega.',
                },
              ].map((step) => (
                <div key={step.n} className="p-6 rounded-2xl bg-creme border border-rosaCha">
                  <span className="w-9 h-9 rounded-full bg-rosaCha text-rosaEscuro font-serif font-semibold flex items-center justify-center mb-4">
                    {step.n}
                  </span>
                  <h3 className="font-serif text-lg font-semibold text-marrom mb-2">{step.t}</h3>
                  <p className="text-sm text-marromSuave leading-relaxed">{step.d}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-lavanda/60 border border-rosaCha p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-white border border-rosaCha flex items-center justify-center text-dourado shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-dourado font-semibold">
                    Localização
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-marrom">{siteConfig.city}</h3>
                  <p className="text-sm text-marromSuave mt-0.5">
                    Atendimento em Paraisópolis e região. Retirada combinada pelo WhatsApp.
                  </p>
                </div>
              </div>
              <a
                href={siteConfig.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-rosaAntigo/40 text-sm font-medium text-marrom hover:border-rosaAntigo hover:text-rosaEscuro transition shrink-0"
              >
                Seguir no Instagram
              </a>
            </div>
          </div>
        </section>

        {/* SEÇÃO 5: MURAL DE CARINHO */}
        <section id="depoimentos" className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.22em] text-dourado mb-2">
                Avaliações e Recados
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-marrom mb-2">
                Mural de Carinho
              </h2>
              <p className="text-sm text-marromSuave">
                Já encomendou com a gente? Deixe seu recadinho e conte como foi sua experiência!
              </p>
            </div>

            {approvedTestimonials.length > 0 ? (
              <div className="space-y-4 mb-8">
                {approvedTestimonials.map((t) => (
                  <div key={t.id} className="bg-white rounded-2xl p-5 border border-rosaCha shadow-card">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <strong className="text-sm font-semibold text-marrom">{t.nome}</strong>
                      <span className="text-dourado text-sm">
                        {'★'.repeat(t.rating || 5)}
                        {'☆'.repeat(5 - (t.rating || 5))}
                      </span>
                    </div>
                    <p className="text-sm text-marromSuave leading-relaxed">{t.mensagem}</p>
                    {t.resposta && (
                      <div className="mt-3 pl-3.5 border-l-2 border-rosaAntigo bg-creme rounded-r-xl p-3">
                        <span className="block text-[11px] font-semibold text-rosaEscuro mb-0.5">
                          {siteConfig.brandName} respondeu:
                        </span>
                        <p className="text-xs text-marromSuave">{t.resposta}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 mb-8 bg-white rounded-2xl border border-dashed border-rosaAntigo/40">
                <p className="text-sm text-marromSuave">
                  Seja a primeira pessoa a deixar um recadinho no nosso Mural de Carinho!
                </p>
              </div>
            )}

            <form
              onSubmit={handlePublicTestimonialSubmit}
              className="bg-white rounded-2xl p-5 sm:p-6 border border-rosaCha shadow-card"
            >
              <h3 className="font-serif text-lg font-semibold text-marrom mb-4">
                Deixar um depoimento
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-marromSuave mb-1">Seu nome</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={chatName}
                    onChange={(e) => setChatName(e.target.value)}
                    placeholder="Ex: Maria Clara"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-creme border border-rosaCha text-sm focus:outline-none focus:border-rosaAntigo"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-marromSuave mb-1">
                    Sua avaliação
                  </label>
                  <div className="flex items-center gap-1.5 h-[42px]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setChatRating(n)}
                        className={`text-xl transition ${
                          n <= chatRating ? 'text-dourado' : 'text-gray-300'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-medium text-marromSuave mb-1">Seu recado</label>
                <textarea
                  rows={3}
                  required
                  maxLength={600}
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Conte o que achou da sua encomenda..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-creme border border-rosaCha text-sm focus:outline-none focus:border-rosaAntigo resize-none"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-marromSuave/80">
                  {siteConfig.moderateChat
                    ? 'Os recados passam por moderação antes de aparecer no mural.'
                    : 'Seu recado aparece na hora no nosso mural!'}
                </span>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-rosaAntigo hover:bg-rosaEscuro text-white text-sm font-medium transition shrink-0"
                >
                  Enviar recado
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* RODAPÉ COM ACESSO RESTRITO DISCRETO */}
      <footer className="bg-white border-t border-rosaCha py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="font-serif text-base font-semibold text-marrom">{siteConfig.brandName}</p>
            <p className="text-xs text-marromSuave mt-0.5">
              Papelaria Artesanal e Personalizada • {siteConfig.city}
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs text-marromSuave">
            <a
              href={siteConfig.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-rosaEscuro transition"
            >
              Instagram
            </a>
            <button
              onClick={() =>
                openWhatsApp(`Olá! Vim pelo catálogo online do ${siteConfig.brandName}.`)
              }
              className="hover:text-rosaEscuro transition"
            >
              WhatsApp
            </button>
            <button
              onClick={handleOpenAdminGate}
              className="inline-flex items-center gap-1 text-marromSuave/50 hover:text-marromSuave transition"
              title="Acesso exclusivo da administradora"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Acesso Restrito</span>
            </button>
          </div>
        </div>
      </footer>

      {/* BOTÃO FLUTUANTE WHATSAPP */}
      <button
        onClick={() =>
          openWhatsApp(`Olá! Vim pelo catálogo online do ${siteConfig.brandName}.`)
        }
        aria-label="Falar no WhatsApp"
        className="fixed bottom-5 right-5 z-30 p-3.5 rounded-full bg-white border border-marrom/15 text-marrom shadow-soft hover:scale-105 hover:border-rosaAntigo hover:text-rosaEscuro transition"
      >
        <WhatsAppIcon className="w-6 h-6" />
      </button>

      {/* LIGHTBOX */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setLightbox(null)}
              className="absolute -top-10 right-0 text-white/80 hover:text-white text-sm"
            >
              Fechar ✕
            </button>
            <img
              src={lightbox.src}
              alt={lightbox.caption}
              className="w-full max-h-[80vh] object-contain rounded-xl bg-black/20"
            />
            {lightbox.caption && (
              <p className="text-center text-white/90 text-sm mt-3">{lightbox.caption}</p>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE LOGIN GOOGLE */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-marrom/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-soft border border-rosaCha relative">
            <button
              onClick={() => setLoginModalOpen(false)}
              className="absolute top-4 right-4 text-marromSuave hover:text-marrom"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-full bg-rosaCha/70 text-rosaEscuro flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-2xl font-semibold text-marrom text-center mb-2">
              Painel Administrativo
            </h3>
            <p className="text-sm text-marromSuave text-center mb-6">
              Acesso exclusivo da proprietária. Entre com a conta Google autorizada para gerenciar o catálogo.
            </p>
            {loginError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 text-center">
                {loginError}
              </div>
            )}
            <button
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700 shadow-sm transition"
            >
              <span>Entrar com o Google</span>
            </button>
            {!isFirebaseConfigured && (
              <p className="mt-4 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
                <strong>Atenção:</strong> adicione as variáveis <code>VITE_FIREBASE_*</code> na Vercel ou no arquivo <code>.env</code> para ativar o Login com Google.
              </p>
            )}
          </div>
        </div>
      )}

      {/* PAINEL ADMINISTRATIVO */}
      {adminOpen && (
        <div className="fixed inset-0 z-50 bg-marrom/55 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-creme rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-soft border border-rosaCha overflow-hidden">
            <div className="bg-white px-5 py-4 border-b border-rosaCha flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-marrom">
                  Painel Administrativo
                </h2>
                <p className="text-xs text-marromSuave">
                  Conectada como:{' '}
                  <strong className="text-rosaEscuro">{adminUser?.email}</strong>
                  <span
                    className={`ml-2 inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      isCloudinaryConfigured
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {isCloudinaryConfigured ? 'Cloudinary Ativo (500+ fotos)' : 'Cloudinary pendente'}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair da conta</span>
                </button>
                <button
                  onClick={() => setAdminOpen(false)}
                  className="px-3.5 py-1.5 rounded-full bg-marrom text-white text-xs font-medium hover:bg-rosaEscuro transition"
                >
                  Fechar
                </button>
              </div>
            </div>

            {/* Abas */}
            <div className="bg-white px-5 border-b border-rosaCha flex items-center gap-2 overflow-x-auto no-scrollbar">
              {[
                ['produtos', 'Produtos'],
                ['categorias', 'Categorias'],
                ['galeria', 'Galeria (Lote)'],
                ['depoimentos', 'Chat & Depoimentos'],
                ['config', 'Configurações & Backup'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setAdminTab(id)}
                  className={`px-4 py-3 text-xs sm:text-sm border-b-2 whitespace-nowrap transition ${
                    adminTab === id
                      ? 'border-rosaAntigo text-rosaEscuro font-semibold'
                      : 'border-transparent text-marromSuave font-medium'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-6">
              {/* ABA PRODUTOS */}
              {adminTab === 'produtos' && (
                <>
                  <form
                    onSubmit={handleSaveProduct}
                    className="bg-white p-5 rounded-2xl border border-rosaCha space-y-4"
                  >
                    <h3 className="font-serif text-lg font-semibold text-marrom">
                      {editingProdId ? 'Editar Produto' : 'Adicionar Novo Produto'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Nome do produto *
                        </label>
                        <input
                          type="text"
                          required
                          value={prodName}
                          onChange={(e) => setProdName(e.target.value)}
                          placeholder="Ex: Topo de Bolo Jardim Encantado"
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Categoria *
                        </label>
                        <select
                          value={prodCategory}
                          onChange={(e) => setProdCategory(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        >
                          {siteConfig.categories.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Preço (opcional)
                        </label>
                        <input
                          type="text"
                          value={prodPrice}
                          onChange={(e) => setProdPrice(e.target.value)}
                          placeholder="Ex: R$ 25,00 ou Sob consulta"
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Foto do produto (Cloudinary)
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setProdFile(e.target.files?.[0] || null)}
                          className="w-full text-xs text-marromSuave file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-rosaCha file:text-rosaEscuro"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-marromSuave mb-1">
                        Descrição
                      </label>
                      <textarea
                        rows={2}
                        value={prodDesc}
                        onChange={(e) => setProdDesc(e.target.value)}
                        placeholder="Detalhes do material, personalização..."
                        className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm resize-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={prodSaving}
                        className="px-5 py-2 rounded-full bg-rosaAntigo hover:bg-rosaEscuro text-white text-xs font-semibold transition disabled:opacity-50"
                      >
                        {prodSaving ? 'Salvando...' : 'Salvar Produto'}
                      </button>
                      <button
                        type="button"
                        onClick={resetProductForm}
                        className="px-4 py-2 rounded-full border border-rosaCha text-xs text-marromSuave hover:bg-creme"
                      >
                        Limpar
                      </button>
                    </div>
                  </form>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-marromSuave">
                        Produtos Cadastrados ({products.length})
                      </h4>
                      <input
                        type="text"
                        value={adminProdSearch}
                        onChange={(e) => setAdminProdSearch(e.target.value)}
                        placeholder="Filtrar produtos..."
                        className="px-3 py-1 rounded-full bg-white border border-rosaCha text-xs w-44 sm:w-56"
                      />
                    </div>
                    <div className="space-y-2.5">
                      {products
                        .filter(
                          (p) =>
                            !adminProdSearch.trim() ||
                            (p.name || '').toLowerCase().includes(adminProdSearch.toLowerCase()) ||
                            (p.category || '').toLowerCase().includes(adminProdSearch.toLowerCase())
                        )
                        .slice(0, 60)
                        .map((p) => (
                          <div
                            key={p.id}
                            className="bg-white p-3.5 rounded-xl border border-rosaCha flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-12 rounded-lg bg-rosaCha/40 overflow-hidden shrink-0">
                                {p.image && (
                                  <img
                                    src={optimizeCloudinaryUrl(p.image, 160)}
                                    alt={p.name}
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-marrom truncate">{p.name}</p>
                                <p className="text-xs text-marromSuave truncate">
                                  {p.category} • {p.price || 'Sob consulta'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleEditProduct(p)}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-rosaCha text-xs text-marrom hover:bg-creme"
                              >
                                <Edit3 className="w-3 h-3" /> Editar
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-red-200 text-xs text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-3 h-3" /> Excluir
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              )}

              {/* ABA CATEGORIAS */}
              {adminTab === 'categorias' && (
                <>
                  <form
                    onSubmit={handleAddCategory}
                    className="bg-white p-5 rounded-2xl border border-rosaCha flex flex-col sm:flex-row gap-3"
                  >
                    <input
                      type="text"
                      required
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Nome da nova categoria (ex: Caixas Personalizadas)"
                      className="flex-1 px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-rosaAntigo hover:bg-rosaEscuro text-white text-xs font-semibold transition"
                    >
                      <Plus className="w-4 h-4" /> Adicionar Categoria
                    </button>
                  </form>
                  <div className="space-y-2">
                    {siteConfig.categories.map((c) => (
                      <div
                        key={c}
                        className="bg-white px-4 py-3 rounded-xl border border-rosaCha flex items-center justify-between"
                      >
                        <span className="text-sm font-medium text-marrom">{c}</span>
                        <button
                          onClick={() => handleDeleteCategory(c)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* ABA GALERIA EM LOTE */}
              {adminTab === 'galeria' && (
                <>
                  <form
                    onSubmit={handleUploadGallery}
                    className="bg-white p-5 rounded-2xl border border-rosaCha space-y-4"
                  >
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-marrom">
                        Enviar Fotos em Lote para a Galeria
                      </h3>
                      <p className="text-xs text-marromSuave mt-0.5">
                        Selecione várias fotos de uma vez (10, 20 ou 30 fotos) para publicar rapidamente.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Selecionar foto(s) *
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          required
                          onChange={(e) => setGalFiles(Array.from(e.target.files || []))}
                          className="w-full text-xs text-marromSuave file:mr-2 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-rosaCha file:text-rosaEscuro"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Categoria
                        </label>
                        <select
                          value={galCategory}
                          onChange={(e) => setGalCategory(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        >
                          {siteConfig.categories.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Legenda (opcional)
                        </label>
                        <input
                          type="text"
                          value={galCaption}
                          onChange={(e) => setGalCaption(e.target.value)}
                          placeholder="Ex: Tema Borboletas"
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        />
                      </div>
                    </div>

                    {galProgress && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-marromSuave">
                          <span>
                            Enviando foto {galProgress.current} de {galProgress.total}...
                          </span>
                          <span>
                            {Math.round((galProgress.current / galProgress.total) * 100)}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-rosaCha rounded-full overflow-hidden">
                          <div
                            className="h-full bg-rosaAntigo transition-all"
                            style={{
                              width: `${Math.round((galProgress.current / galProgress.total) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={Boolean(galProgress)}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rosaAntigo hover:bg-rosaEscuro text-white text-xs font-semibold transition disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" /> Publicar Foto(s)
                    </button>
                  </form>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {gallery.slice(0, 80).map((g) => (
                      <div
                        key={g.id}
                        className="relative rounded-xl overflow-hidden border border-rosaCha aspect-square bg-white"
                      >
                        <img
                          src={optimizeCloudinaryUrl(g.image, 260)}
                          alt={g.caption || ''}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <button
                          onClick={() => handleDeleteGallery(g.id)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* ABA DEPOIMENTOS */}
              {adminTab === 'depoimentos' && (
                <>
                  <div className="bg-white p-4 rounded-2xl border border-rosaCha flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-marrom">
                        Aprovação manual de recados
                      </p>
                      <p className="text-xs text-marromSuave">
                        Novos recados só aparecem no site após você aprovar.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={siteConfig.moderateChat}
                      onChange={(e) =>
                        persistConfig({ ...siteConfig, moderateChat: e.target.checked })
                      }
                      className="w-5 h-5 accent-rosaAntigo"
                    />
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!adminDepName.trim() || !adminDepMsg.trim()) return;
                      if (isFirebaseConfigured && db) {
                        await addDoc(collection(db, 'depoimentos'), {
                          nome: adminDepName.trim(),
                          rating: Number(adminDepRating),
                          mensagem: adminDepMsg.trim(),
                          approved: true,
                          resposta: '',
                          createdAt: Date.now(),
                        });
                      }
                      setAdminDepName('');
                      setAdminDepMsg('');
                      showToast('Depoimento adicionado!');
                    }}
                    className="bg-white p-5 rounded-2xl border border-rosaCha space-y-3"
                  >
                    <h3 className="font-serif text-base font-semibold text-marrom">
                      Adicionar Depoimento Manualmente
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={adminDepName}
                        onChange={(e) => setAdminDepName(e.target.value)}
                        placeholder="Nome da cliente"
                        className="px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                      />
                      <select
                        value={adminDepRating}
                        onChange={(e) => setAdminDepRating(e.target.value)}
                        className="px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                      >
                        <option value={5}>5 estrelas</option>
                        <option value={4}>4 estrelas</option>
                        <option value={3}>3 estrelas</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={adminDepMsg}
                      onChange={(e) => setAdminDepMsg(e.target.value)}
                      placeholder="Depoimento recebido pelo WhatsApp ou Instagram..."
                      className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm resize-none"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-rosaAntigo hover:bg-rosaEscuro text-white text-xs font-semibold"
                    >
                      Adicionar ao Mural
                    </button>
                  </form>

                  <div className="space-y-3">
                    {testimonials.map((t) => (
                      <div
                        key={t.id}
                        className="bg-white p-4 rounded-xl border border-rosaCha space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <strong className="text-sm text-marrom">{t.nome}</strong>
                            <span
                              className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                                t.approved !== false
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {t.approved !== false ? 'Visível no site' : 'Aguardando aprovação'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={async () => {
                                if (isFirebaseConfigured && db) {
                                  await updateDoc(doc(db, 'depoimentos', t.id), {
                                    approved: t.approved === false,
                                  });
                                }
                              }}
                              className="text-xs px-3 py-1 rounded-full border border-rosaCha hover:bg-creme"
                            >
                              {t.approved !== false ? 'Ocultar' : 'Aprovar'}
                            </button>
                            <button
                              onClick={async () => {
                                if (window.confirm('Excluir este depoimento?') && db) {
                                  await deleteDoc(doc(db, 'depoimentos', t.id));
                                }
                              }}
                              className="text-xs text-red-600 hover:underline"
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-marromSuave">{t.mensagem}</p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[t.id] ?? t.resposta ?? ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="Responder como Ateliê..."
                            className="flex-1 px-3 py-1.5 rounded-lg bg-creme border border-rosaCha text-xs"
                          />
                          <button
                            onClick={async () => {
                              if (isFirebaseConfigured && db) {
                                await updateDoc(doc(db, 'depoimentos', t.id), {
                                  resposta: (replyDrafts[t.id] ?? t.resposta ?? '').trim(),
                                });
                                showToast('Resposta salva!');
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-marrom text-white text-xs"
                          >
                            Responder
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* ABA CONFIGURAÇÕES */}
              {adminTab === 'config' && (
                <>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await persistConfig({
                        ...siteConfig,
                        brandName: cfgForm.brandName.trim() || DEFAULT_CONFIG.brandName,
                        whatsapp: cfgForm.whatsapp.trim(),
                        instagram: cfgForm.instagram.trim(),
                        city: cfgForm.city.trim() || DEFAULT_CONFIG.city,
                      });
                      showToast('Configurações salvas!');
                    }}
                    className="bg-white p-5 rounded-2xl border border-rosaCha space-y-4"
                  >
                    <h3 className="font-serif text-lg font-semibold text-marrom">Dados da Loja</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Nome da Marca
                        </label>
                        <input
                          type="text"
                          value={cfgForm.brandName}
                          onChange={(e) => setCfgForm({ ...cfgForm, brandName: e.target.value })}
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          WhatsApp (DDD + número, só dígitos)
                        </label>
                        <input
                          type="text"
                          value={cfgForm.whatsapp}
                          onChange={(e) => setCfgForm({ ...cfgForm, whatsapp: e.target.value })}
                          placeholder="Ex: 5535999999999"
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Link do Instagram
                        </label>
                        <input
                          type="url"
                          value={cfgForm.instagram}
                          onChange={(e) => setCfgForm({ ...cfgForm, instagram: e.target.value })}
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-marromSuave mb-1">
                          Cidade / Região
                        </label>
                        <input
                          type="text"
                          value={cfgForm.city}
                          onChange={(e) => setCfgForm({ ...cfgForm, city: e.target.value })}
                          className="w-full px-3.5 py-2 rounded-xl bg-creme border border-rosaCha text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-rosaAntigo hover:bg-rosaEscuro text-white text-xs font-semibold transition"
                    >
                      Salvar Configurações
                    </button>
                  </form>

                  <div className="bg-white p-5 rounded-2xl border border-rosaCha flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-serif text-base font-semibold text-marrom">
                        Backup de Segurança (JSON)
                      </h4>
                      <p className="text-xs text-marromSuave">
                        Exporte todos os produtos, links das fotos, categorias e depoimentos.
                      </p>
                    </div>
                    <button
                      onClick={handleExportBackup}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rosaAntigo text-rosaEscuro text-xs font-semibold hover:bg-rosaCha/40"
                    >
                      <Download className="w-3.5 h-3.5" /> Exportar JSON
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full bg-marrom text-white text-xs font-medium shadow-soft">
          {toast}
        </div>
      )}
    </div>
  );
}
