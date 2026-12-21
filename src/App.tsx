import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  MapPin,
  MessageCircle,
  PackageSearch,
  Phone,
  Search,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { CartDrawer } from './components/CartDrawer';
import { Header } from './components/Header';
import { OrderLookupModal } from './components/OrderLookupModal';
import { ProductModal } from './components/ProductModal';
import { ShopImage } from './components/ShopImage';
import { ShopLocationMap } from './components/ShopLocationMap';
import {
  HERO_IMAGE,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SHOP_SETTINGS,
  SERVICES_LIST,
  STOREFRONT_IMAGE,
} from './data/seedData';
import {
  CATEGORY_META,
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  Review,
  ShopSettings,
} from './types/store';
import {
  STORAGE_KEYS,
  buildGeneralWhatsAppUrl,
  buildNextOrderId,
  buildProductEnquiryUrl,
  formatINR,
  formatShortDate,
  loadFromStorage,
  saveToStorage,
  setAdminSession,
  validateAdminSession,
} from './utils/storage';

type CategoryFilter = 'All' | ProductCategory;

export default function App() {
  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadFromStorage<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS)
  );
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    loadFromStorage<CartItem[]>(STORAGE_KEYS.CART, [])
  );
  const [reviews, setReviews] = useState<Review[]>(() =>
    loadFromStorage<Review[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS)
  );
  const [settings, setSettings] = useState<ShopSettings>(() =>
    loadFromStorage<ShopSettings>(STORAGE_KEYS.SETTINGS, INITIAL_SHOP_SETTINGS)
  );

  const [activeView, setActiveView] = useState<'store' | 'admin'>('store');
  const [adminAuthenticated, setAdminAuthenticated] = useState<boolean>(() =>
    validateAdminSession()
  );

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderLookupOpen, setOrderLookupOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Review form
  const [reviewName, setReviewName] = useState('');
  const [reviewVillage, setReviewVillage] = useState('');
  const [reviewCrop, setReviewCrop] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');

  // Maps quota warning banner (only fires on actual quota/auth event)
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
  }, [products]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ORDERS, orders);
  }, [orders]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CART, cartItems);
  }, [cartItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.REVIEWS, reviews);
  }, [reviews]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SETTINGS, settings);
  }, [settings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (selectedCategory !== 'All' && product.category !== selectedCategory) return false;
      if (inStockOnly && product.stock <= 0) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.marathiName.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery, inStockOnly]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const total = reviews.reduce((sum, r) => sum + r.rating, 0);
    return total / reviews.length;
  }, [reviews]);

  const handleNavigateSection = (sectionId: string) => {
    if (activeView !== 'store') {
      setActiveView('store');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddToCart = (productId: string, quantity = 1) => {
    const product = products.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return;

    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i));
      }
      return [...prev, { productId, quantity: Math.min(product.stock, quantity) }];
    });
    showToast(`Added ${product.name} to cart.`);
  };

  const handleUpdateCartQty = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    const product = products.find((p) => p.id === productId);
    const maxQty = product ? product.stock : quantity;
    setCartItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(maxQty, quantity) } : i))
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handlePlaceOrder = (payload: {
    name: string;
    phone: string;
    address: string;
    notes: string;
    paymentMethod: PaymentMethod;
  }): Order | null => {
    const snapshots = cartItems
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return {
          productId: product.id,
          name: product.name,
          brand: product.brand,
          unitLabel: product.unitLabel,
          price: product.price,
          quantity: item.quantity,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

    if (snapshots.length === 0) return null;

    const subtotal = snapshots.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const now = new Date().toISOString();
    const newOrder: Order = {
      id: buildNextOrderId(orders),
      items: snapshots,
      subtotal,
      customer: {
        name: payload.name,
        phone: payload.phone,
        address: payload.address,
        notes: payload.notes || undefined,
      },
      paymentMethod: payload.paymentMethod,
      status: OrderStatus.PENDING,
      createdAt: now,
      updatedAt: now,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setProducts((prev) =>
      prev.map((product) => {
        const ordered = snapshots.find((s) => s.productId === product.id);
        if (!ordered) return product;
        return {
          ...product,
          stock: Math.max(0, product.stock - ordered.quantity),
          updatedAt: now,
        };
      })
    );
    setCartItems([]);
    showToast(`Order ${newOrder.id} submitted.`);
    return newOrder;
  };

  const handleAddReview = (e: FormEvent) => {
    e.preventDefault();
    if (reviewName.trim().length < 2 || reviewComment.trim().length < 8) {
      setReviewNotice('Please enter your name and a short review.');
      return;
    }
    const newReview: Review = {
      id: `rev-${Date.now()}`,
      authorName: reviewName.trim(),
      village: reviewVillage.trim() || 'Jamner',
      crop: reviewCrop.trim() || 'Mixed Crops',
      rating: reviewRating,
      comment: reviewComment.trim(),
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [newReview, ...prev]);
    setReviewName('');
    setReviewVillage('');
    setReviewCrop('');
    setReviewRating(5);
    setReviewComment('');
    setReviewNotice('Thank you for sharing your feedback.');
    window.setTimeout(() => setReviewNotice(''), 4000);
  };

  // Admin handlers
  const handleAdminLogin = (pin: string) => {
    if (pin === settings.adminPin) {
      setAdminAuthenticated(true);
      setAdminSession(true);
      return true;
    }
    return false;
  };

  const handleAdminLogout = () => {
    setAdminAuthenticated(false);
    setAdminSession(false);
  };

  const handleSaveProduct = (
    productData: Omit<Product, 'id' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setProducts((prev) =>
        prev.map((p) => (p.id === existingId ? { ...p, ...productData, updatedAt: now } : p))
      );
      showToast('Product updated.');
    } else {
      const created: Product = {
        ...productData,
        id: `prod-${Date.now()}`,
        updatedAt: now,
      };
      setProducts((prev) => [created, ...prev]);
      showToast('New product added to store.');
    }
  };

  const handleQuickUpdateProduct = (
    productId: string,
    updates: Partial<Pick<Product, 'price' | 'stock'>>
  ) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      )
    );
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
    showToast('Product removed.');
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
      )
    );
    showToast(`Order ${orderId} marked ${status}.`);
  };

  const handleDeleteReview = (reviewId: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
  };

  const categoryList: CategoryFilter[] = [
    'All',
    ProductCategory.SEEDS,
    ProductCategory.FERTILIZERS,
    ProductCategory.PESTICIDES,
    ProductCategory.EQUIPMENT,
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F6] text-[#1A231C]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        activeView={activeView}
        cartCount={cartCount}
        onNavigateSection={handleNavigateSection}
        onSwitchView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCart={() => setCartOpen(true)}
      />

      {activeView === 'admin' ? (
        <AdminDashboard
          products={products}
          orders={orders}
          reviews={reviews}
          settings={settings}
          isAuthenticated={adminAuthenticated}
          onLogin={handleAdminLogin}
          onLogout={handleAdminLogout}
          onBackToStore={() => {
            setActiveView('store');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSaveProduct={handleSaveProduct}
          onQuickUpdateProduct={handleQuickUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onDeleteReview={handleDeleteReview}
          onSaveSettings={setSettings}
        />
      ) : (
        <main className="flex-1">
          {/* Hero Section */}
          <section className="relative w-full min-h-[540px] lg:min-h-[600px] flex items-end overflow-hidden bg-[#1A231C]">
            <ShopImage
              src={HERO_IMAGE}
              alt="Lush cotton and soybean farmland at sunrise in Maharashtra"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0E1610]/90 via-[#0E1610]/50 to-[#0E1610]/20"
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-12 sm:pb-16">
              <div className="max-w-2xl">
                <p className="text-sm sm:text-base font-medium text-[#E8F0EA] tracking-wide mb-2">
                  {settings.marathiName} · {settings.marathiAddress}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.08] tracking-tight">
                  Quality Seeds, Fertilizers & Crop Care
                </h1>
                <p className="mt-4 text-base sm:text-lg text-[#E5EAE6] leading-relaxed max-w-xl">
                  {settings.tagline}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavigateSection('products')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#1A231C] bg-white rounded-md hover:bg-[#EFF2EC] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Explore Products</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={buildGeneralWhatsAppUrl(settings.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Order</span>
                  </a>
                  <a
                    href={`tel:${settings.phone}`}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/40 rounded-md hover:bg-white/15 transition-colors whitespace-nowrap tabular-nums"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call {settings.phone}</span>
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* 4-column Category Quick-Jump Row */}
          <section className="bg-[#FFFFFF] border-b border-[#DFE3DA]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DFE3DA]">
              {Object.values(ProductCategory).map((category) => {
                const meta = CATEGORY_META[category];
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(category);
                      handleNavigateSection('products');
                    }}
                    className="py-5 px-4 sm:px-6 text-left hover:bg-[#F8F9F6] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1A231C] group-hover:text-[#1F4E35] transition-colors">
                        {meta.shortLabel}
                      </span>
                      <span className="text-xs text-[#566159]">{meta.marathi}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#566159] tabular-nums">
                      From {formatINR(meta.startingPrice)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Product Catalog */}
          <section id="products" className="py-16 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#DFE3DA]">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A231C]">
                    Agricultural Products
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#566159]">
                    Browse current shop prices, check stock availability, and order online or via
                    WhatsApp.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOrderLookupOpen(true)}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#1F4E35] hover:underline underline-offset-4 whitespace-nowrap self-start md:self-auto cursor-pointer"
                >
                  <PackageSearch className="w-4 h-4" />
                  <span>Check Order Status</span>
                </button>
              </div>

              {/* Filter Toolbar */}
              <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-1 p-1 bg-[#EFF2EC] rounded-lg overflow-x-auto">
                  {categoryList.map((cat) => {
                    const active = selectedCategory === cat;
                    const label =
                      cat === 'All'
                        ? 'All Products'
                        : `${CATEGORY_META[cat].shortLabel} · ${CATEGORY_META[cat].marathi}`;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#FFFFFF] text-[#1A231C] shadow-sm'
                            : 'text-[#566159] hover:text-[#1A231C]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-[#566159] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search seeds, brands, sprays..."
                      aria-label="Search agricultural products"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3A433D] whitespace-nowrap cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="accent-[#1F4E35] w-4 h-4"
                    />
                    <span>In stock only</span>
                  </label>
                </div>
              </div>

              {/* Product Grid */}
              {filteredProducts.length === 0 ? (
                <div className="py-16 text-center bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg">
                  <p className="text-base font-medium text-[#1A231C]">No matching products found</p>
                  <p className="text-sm text-[#566159] mt-1">
                    Try clearing your search or choosing another category.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setInStockOnly(false);
                    }}
                    className="mt-4 px-4 py-2 text-sm font-medium text-[#1F4E35] border border-[#DFE3DA] rounded-md hover:bg-[#EFF2EC] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                  {filteredProducts.map((product) => {
                    const outOfStock = product.stock <= 0;
                    const lowStock = !outOfStock && product.stock <= 8;
                    return (
                      <article
                        key={product.id}
                        className="group bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedProductId(product.id)}
                          className="block w-full aspect-[4/3] bg-[#EFF2EC] overflow-hidden text-left cursor-pointer"
                          aria-label={`View details for ${product.name}`}
                        >
                          <ShopImage
                            src={product.imageUrl}
                            alt={product.name}
                            fallbackLabel={product.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <div className="p-5 flex-1 flex flex-col">
                          <div className="text-xs text-[#566159] mb-1.5">
                            <span>{product.brand}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{product.category}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedProductId(product.id)}
                            className="text-left cursor-pointer"
                          >
                            <h3 className="text-base font-semibold text-[#1A231C] group-hover:text-[#1F4E35] transition-colors leading-snug">
                              {product.name}
                            </h3>
                          </button>

                          {product.marathiName && (
                            <p className="text-xs text-[#566159] mt-0.5">{product.marathiName}</p>
                          )}

                          <div className="mt-4 pt-4 border-t border-[#EFF2EC] flex items-baseline justify-between gap-3">
                            <div>
                              <span className="text-lg font-semibold text-[#1A231C] tabular-nums">
                                {formatINR(product.price)}
                              </span>
                              <span className="text-xs text-[#566159] ml-1.5">
                                / {product.unitLabel}
                              </span>
                            </div>

                            <span
                              className={`text-xs font-medium tabular-nums shrink-0 ${
                                outOfStock
                                  ? 'text-[#9B2C2C]'
                                  : lowStock
                                  ? 'text-[#A36319]'
                                  : 'text-[#1F4E35]'
                              }`}
                            >
                              {outOfStock
                                ? 'Out of stock'
                                : lowStock
                                ? `Low · ${product.stock}`
                                : `In stock · ${product.stock}`}
                            </span>
                          </div>

                          <div className="mt-4 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={outOfStock}
                              onClick={() => handleAddToCart(product.id, 1)}
                              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] disabled:bg-[#9CA69F] disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              <ShoppingBag className="w-4 h-4 shrink-0" />
                              <span>{outOfStock ? 'Unavailable' : 'Add to Cart'}</span>
                            </button>

                            <a
                              href={buildProductEnquiryUrl(settings.whatsapp, product, 1)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#DFE3DA] text-[#1F4E35] hover:bg-[#E8F0EA] transition-colors shrink-0"
                              aria-label={`Enquire about ${product.name} on WhatsApp`}
                              title="Enquire on WhatsApp"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* About Us & Services */}
          <section id="about" className="py-16 sm:py-20 bg-[#FFFFFF] border-y border-[#DFE3DA]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-stretch">
                <div className="rounded-lg overflow-hidden bg-[#EFF2EC] aspect-[4/3] lg:aspect-auto">
                  <ShopImage
                    src={STOREFRONT_IMAGE}
                    alt="Inside Ganesh Krushi Seva Kendra agricultural supply shop in Mengaon"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-col justify-center space-y-5">
                  <p className="text-sm font-medium text-[#1F4E35]">About Our Kendra</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A231C] leading-tight">
                    Serving Farmers in Mengaon & Jamner with Honest Supply
                  </h2>
                  <p className="text-base text-[#3A433D] leading-relaxed">
                    {settings.shopName} ({settings.marathiName}) supplies certified seeds,
                    water-soluble and basal fertilizers, genuine crop protection sprays, and durable
                    field equipment suited for Jalgaon district soils and rainfall patterns.
                  </p>
                  <p className="text-base text-[#3A433D] leading-relaxed">
                    Every batch is stocked from trusted manufacturers with transparent pricing,
                    proper storage handling, and direct dosage guidance over the counter or on
                    WhatsApp before you spray or sow.
                  </p>

                  <div className="pt-4 grid grid-cols-3 gap-6 border-t border-[#EFF2EC]">
                    <div>
                      <p className="text-2xl font-semibold text-[#1A231C] tabular-nums">4</p>
                      <p className="text-xs text-[#566159] mt-0.5">Core Categories</p>
                    </div>
                    <div>
                      <p className="text-2xl font-semibold text-[#1A231C] tabular-nums">
                        {products.length}+
                      </p>
                      <p className="text-xs text-[#566159] mt-0.5">Products Listed</p>
                    </div>
                    <div>
                      <p className="text-2xl font-semibold text-[#1A231C] tabular-nums">7 Days</p>
                      <p className="text-xs text-[#566159] mt-0.5">Open Weekly</p>
                    </div>
                  </div>
                </div>
              </div>

              <div id="services" className="pt-12 border-t border-[#DFE3DA]">
                <div className="max-w-2xl mb-10">
                  <h2 className="font-display text-3xl font-semibold text-[#1A231C]">
                    Farmer Services & Guidance
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#566159]">
                    Beyond product sales, our shop supports growers across sowing, nutrition, and
                    pest management decisions.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                  {SERVICES_LIST.map((service) => (
                    <div key={service.number} className="space-y-2">
                      <span className="text-xs font-semibold text-[#1F4E35] tabular-nums">
                        {service.number}
                      </span>
                      <h3 className="text-base font-semibold text-[#1A231C]">{service.title}</h3>
                      <p className="text-xs text-[#566159]">{service.marathi}</p>
                      <p className="text-sm text-[#3A433D] leading-relaxed pt-1">
                        {service.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Customer Reviews */}
          <section id="reviews" className="py-16 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DFE3DA]">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A231C]">
                    Customer Reviews
                  </h2>
                  <p className="mt-2 text-sm text-[#566159]">
                    Feedback from local farmers across Mengaon, Fattepur, and Jamner.
                  </p>
                </div>
                {reviews.length > 0 && (
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1A231C] tabular-nums">
                    <Star className="w-4 h-4 fill-[#A36319] text-[#A36319]" />
                    <span>{avgRating.toFixed(1)} out of 5</span>
                    <span className="text-[#566159] font-normal">
                      · {reviews.length} reviews
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {reviews.slice(0, 6).map((rev) => (
                  <article
                    key={rev.id}
                    className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-0.5" aria-label={`${rev.rating} stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < rev.rating
                                ? 'fill-[#A36319] text-[#A36319]'
                                : 'text-[#DFE3DA]'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-sm text-[#3A433D] leading-relaxed">“{rev.comment}”</p>
                    </div>
                    <div className="pt-4 border-t border-[#EFF2EC] text-xs">
                      <p className="font-semibold text-[#1A231C]">{rev.authorName}</p>
                      <p className="text-[#566159] mt-0.5">
                        {rev.village} · {rev.crop} · {formatShortDate(rev.createdAt)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {/* Leave a review */}
              <form
                onSubmit={handleAddReview}
                className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-6 sm:p-8"
              >
                <h3 className="text-lg font-semibold text-[#1A231C]">Share Your Experience</h3>
                <p className="text-sm text-[#566159] mt-1">
                  Tell fellow farmers about your crop results or ordering experience.
                </p>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <input
                    type="text"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Your Name *"
                    className="px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md"
                  />
                  <input
                    type="text"
                    value={reviewVillage}
                    onChange={(e) => setReviewVillage(e.target.value)}
                    placeholder="Village (e.g. Mengaon)"
                    className="px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md"
                  />
                  <input
                    type="text"
                    value={reviewCrop}
                    onChange={(e) => setReviewCrop(e.target.value)}
                    placeholder="Crop (e.g. Cotton)"
                    className="px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md"
                  />
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    aria-label="Rating out of 5"
                    className="px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF]"
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Good</option>
                    <option value={3}>3 Stars — Average</option>
                    <option value={2}>2 Stars — Below Average</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Write a brief review of products or shop service..."
                    className="flex-1 px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Submit Review
                  </button>
                </div>

                {reviewNotice && (
                  <p className="mt-3 text-sm font-medium text-[#1F4E35]">{reviewNotice}</p>
                )}
              </form>
            </div>
          </section>

          {/* Location, Google Maps & Contact */}
          <section id="location" className="py-16 sm:py-20 bg-[#FFFFFF] border-t border-[#DFE3DA]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                <div className="lg:col-span-5 space-y-6">
                  <div>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1A231C]">
                      Visit Our Shop
                    </h2>
                    <p className="mt-2 text-sm sm:text-base text-[#566159]">
                      Pick up confirmed orders or stop by for product advice and seasonal sowing
                      schedules.
                    </p>
                  </div>

                  <div className="divide-y divide-[#EFF2EC] text-sm border-y border-[#EFF2EC]">
                    <div className="py-4 flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-[#1F4E35] shrink-0 mt-1" />
                      <div>
                        <p className="font-semibold text-[#1A231C]">{settings.shopName}</p>
                        <p className="text-[#3A433D] mt-0.5">{settings.address}</p>
                        <p className="text-xs text-[#566159] mt-0.5">{settings.marathiAddress}</p>
                      </div>
                    </div>

                    <div className="py-4 flex items-start gap-3">
                      <Phone className="w-4 h-4 text-[#1F4E35] shrink-0 mt-1" />
                      <div>
                        <p className="font-semibold text-[#1A231C]">Phone & WhatsApp</p>
                        <a
                          href={`tel:${settings.phone}`}
                          className="text-[#1F4E35] font-medium hover:underline tabular-nums block mt-0.5"
                        >
                          +91 {settings.phone}
                        </a>
                      </div>
                    </div>

                    <div className="py-4 flex items-start gap-3">
                      <Clock className="w-4 h-4 text-[#1F4E35] shrink-0 mt-1" />
                      <div>
                        <p className="font-semibold text-[#1A231C]">Business Hours</p>
                        <p className="text-[#3A433D] mt-0.5">{settings.hours}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <a
                      href={buildGeneralWhatsAppUrl(settings.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Chat on WhatsApp</span>
                    </a>
                    <a
                      href={`tel:${settings.phone}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#1A231C] border border-[#DFE3DA] rounded-md hover:bg-[#EFF2EC] transition-colors tabular-nums"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call {settings.phone}</span>
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <ShopLocationMap settings={settings} />
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Footer */}
      <footer className="bg-[#1A231C] text-[#E5EAE6] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-white">{settings.shopName}</p>
            <p className="text-xs text-[#B6C0B8] mt-1">
              {settings.marathiName} · {settings.address} · Ph: {settings.phone}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#D1D9D3]">
            <button
              type="button"
              onClick={() => handleNavigateSection('products')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Products
            </button>
            <button
              type="button"
              onClick={() => setOrderLookupOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('location')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Location
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9BA89E]">
          <span>© 2026 {settings.shopName}. All rights reserved.</span>
          <span>Mengaon, Tal. Jamner, Dist. Jalgaon, Maharashtra</span>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductModal
        product={selectedProduct}
        whatsappNumber={settings.whatsapp}
        onClose={() => setSelectedProductId(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        cartItems={cartItems}
        products={products}
        whatsappNumber={settings.whatsapp}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
      />

      <OrderLookupModal
        isOpen={orderLookupOpen}
        orders={orders}
        whatsappNumber={settings.whatsapp}
        onClose={() => setOrderLookupOpen(false)}
      />

      {/* Toast confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 text-sm font-medium text-white bg-[#1A231C] rounded-md shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
