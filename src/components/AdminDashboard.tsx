import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORY_IMAGE_PRESETS } from '../data/seedData';
import {
  CATEGORY_META,
  Order,
  ORDER_STATUS_LIST,
  OrderStatus,
  Product,
  ProductCategory,
  Review,
  ShopSettings,
} from '../types/store';
import {
  buildAdminOrderStatusWhatsAppUrl,
  formatINR,
  formatShortDate,
  getStatusLabelClasses,
} from '../utils/storage';
import { ShopImage } from './ShopImage';

interface AdminDashboardProps {
  products: Product[];
  orders: Order[];
  reviews: Review[];
  settings: ShopSettings;
  isAuthenticated: boolean;
  onLogin: (pin: string) => boolean;
  onLogout: () => void;
  onBackToStore: () => void;
  onSaveProduct: (product: Omit<Product, 'id' | 'updatedAt'>, existingId?: string) => void;
  onQuickUpdateProduct: (productId: string, updates: Partial<Pick<Product, 'price' | 'stock'>>) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteReview: (reviewId: string) => void;
  onSaveSettings: (settings: ShopSettings) => void;
}

type AdminTab = 'products' | 'orders' | 'customers' | 'reviews' | 'settings';

interface ProductFormState {
  name: string;
  marathiName: string;
  brand: string;
  category: ProductCategory;
  description: string;
  price: string;
  unitLabel: string;
  stock: string;
  imageUrl: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  marathiName: '',
  brand: '',
  category: ProductCategory.SEEDS,
  description: '',
  price: '',
  unitLabel: '',
  stock: '',
  imageUrl: CATEGORY_IMAGE_PRESETS[0].url,
};

export function AdminDashboard({
  products,
  orders,
  reviews,
  settings,
  isAuthenticated,
  onLogin,
  onLogout,
  onBackToStore,
  onSaveProduct,
  onQuickUpdateProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onDeleteReview,
  onSaveSettings,
}: AdminDashboardProps) {
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('products');

  // Products state
  const [productSearch, setProductSearch] = useState('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_FORM);
  const [productFormError, setProductFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [imageUploadMessage, setImageUploadMessage] = useState('');

  // Orders state
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [orderSearch, setOrderSearch] = useState('');

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<ShopSettings>(settings);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  const metrics = useMemo(() => {
    const lowStock = products.filter((p) => p.stock <= 8).length;
    const activeOrders = orders.filter(
      (o) => o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED
    ).length;
    const totalRevenue = orders
      .filter((o) => o.status !== OrderStatus.CANCELLED)
      .reduce((sum, o) => sum + o.subtotal, 0);
    return {
      totalProducts: products.length,
      lowStock,
      activeOrders,
      totalRevenue,
    };
  }, [products, orders]);

  const customers = useMemo(() => {
    const lookup: Record<
      string,
      {
        phone: string;
        name: string;
        address: string;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: string;
      }
    > = {};

    orders.forEach((order) => {
      const key = order.customer.phone;
      if (!lookup[key]) {
        lookup[key] = {
          phone: key,
          name: order.customer.name,
          address: order.customer.address,
          orderCount: 0,
          totalSpent: 0,
          lastOrderAt: order.createdAt,
        };
      }
      lookup[key].orderCount += 1;
      if (order.status !== OrderStatus.CANCELLED) {
        lookup[key].totalSpent += order.subtotal;
      }
      if (order.createdAt > lookup[key].lastOrderAt) {
        lookup[key].lastOrderAt = order.createdAt;
        lookup[key].address = order.customer.address;
        lookup[key].name = order.customer.name;
      }
    });

    return Object.values(lookup).sort((a, b) => (a.lastOrderAt < b.lastOrderAt ? 1 : -1));
  }, [orders]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.marathiName.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderStatusFilter !== 'All' && order.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.customer.name.toLowerCase().includes(q) ||
        order.customer.phone.includes(q)
      );
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = onLogin(pinInput.trim());
    if (ok) {
      setLoginError('');
      setPinInput('');
    } else {
      setLoginError('Incorrect shopkeeper passcode. Please try again.');
    }
  };

  const openNewProductForm = () => {
    setEditingProductId(null);
    setProductForm(EMPTY_FORM);
    setProductFormError('');
    setImageUploadMessage('');
    setIsProductFormOpen(true);
  };

  const openEditProductForm = (product: Product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      marathiName: product.marathiName,
      brand: product.brand,
      category: product.category,
      description: product.description,
      price: String(product.price),
      unitLabel: product.unitLabel,
      stock: String(product.stock),
      imageUrl: product.imageUrl,
    });
    setProductFormError('');
    setImageUploadMessage('');
    setIsProductFormOpen(true);
  };

  const handleImageFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageUploadMessage('Please choose a valid image file (JPG, PNG, or WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize cleanly so localStorage quota isn't exhausted
        const canvas = document.createElement('canvas');
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setProductForm((prev) => ({ ...prev, imageUrl: dataUrl }));
          setImageUploadMessage('Image uploaded and optimized for fast loading.');
        }
      };
      img.onerror = () => {
        setImageUploadMessage('Could not process that image file.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleProductFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const price = Number(productForm.price);
    const stock = Number(productForm.stock);

    if (productForm.name.trim().length < 2) {
      setProductFormError('Product name is required.');
      return;
    }
    if (productForm.brand.trim().length < 1) {
      setProductFormError('Brand name is required.');
      return;
    }
    if (Number.isNaN(price) || price <= 0) {
      setProductFormError('Please enter a valid price greater than 0.');
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setProductFormError('Stock quantity must be 0 or higher.');
      return;
    }

    onSaveProduct(
      {
        name: productForm.name.trim(),
        marathiName: productForm.marathiName.trim(),
        brand: productForm.brand.trim(),
        category: productForm.category,
        description:
          productForm.description.trim() ||
          'Quality agricultural supply available at Ganesh Krushi Seva Kendra, Mengaon.',
        price: Math.round(price),
        unitLabel: productForm.unitLabel.trim() || '1 unit',
        stock: Math.floor(stock),
        imageUrl: productForm.imageUrl.trim() || CATEGORY_META[productForm.category].defaultImage,
      },
      editingProductId || undefined
    );

    setIsProductFormOpen(false);
    setEditingProductId(null);
  };

  const handleSettingsSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settingsDraft,
      phone: settingsDraft.phone.trim(),
      whatsapp: settingsDraft.whatsapp.trim(),
      adminPin: settingsDraft.adminPin.trim() || settings.adminPin,
    });
    setSettingsSavedMsg('Shop settings saved.');
    window.setTimeout(() => setSettingsSavedMsg(''), 3000);
  };

  // Login Screen
  if (!isAuthenticated) {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#F8F9F6]">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-8">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm text-[#566159] hover:text-[#1A231C] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Storefront</span>
          </button>

          <div className="flex items-center gap-2.5 text-[#1F4E35] mb-2">
            <Lock className="w-5 h-5" />
            <span className="text-xs font-semibold">Shopkeeper Access</span>
          </div>

          <h1 className="font-display text-2xl font-semibold text-[#1A231C]">Admin Dashboard</h1>
          <p className="text-sm text-[#566159] mt-1.5">
            Sign in to manage products, update stock and prices, and process customer orders.
          </p>

          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
            {loginError && (
              <div className="p-3 text-sm text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C2C2] rounded-md">
                {loginError}
              </div>
            )}

            <div>
              <label htmlFor="admin-pin" className="block text-sm font-medium text-[#1A231C] mb-1">
                Shopkeeper Passcode
              </label>
              <input
                id="admin-pin"
                type="password"
                required
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter passcode"
                className="w-full px-3.5 py-2.5 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors cursor-pointer"
            >
              Sign In to Admin Panel
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#EFF2EC] text-xs text-[#566159] space-y-1">
            <p>
              Default passcode: <span className="font-mono font-semibold text-[#1A231C]">ganesh2026</span>
            </p>
            <p>Data is stored locally in this browser. You can change the passcode under Settings.</p>
          </div>
        </div>
      </main>
    );
  }

  const tabs: { id: AdminTab; label: string; count?: number }[] = [
    { id: 'products', label: 'Products', count: products.length },
    { id: 'orders', label: 'Orders', count: orders.length },
    { id: 'customers', label: 'Customers', count: customers.length },
    { id: 'reviews', label: 'Reviews', count: reviews.length },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8F9F6] py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#DFE3DA]">
          <div>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#566159] hover:text-[#1A231C] mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Storefront</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A231C]">
              Shopkeeper Admin Dashboard
            </h1>
            <p className="text-sm text-[#566159] mt-1">
              {settings.shopName} · {settings.address}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === 'products' && (
              <button
                type="button"
                onClick={openNewProductForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1A231C] bg-[#FFFFFF] border border-[#DFE3DA] rounded-md hover:bg-[#EFF2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-5">
            <p className="text-xs font-medium text-[#566159]">Total Products</p>
            <p className="mt-2 text-2xl font-semibold text-[#1A231C] tabular-nums">
              {metrics.totalProducts}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-5">
            <p className="text-xs font-medium text-[#566159]">Low Stock Items (≤ 8)</p>
            <p
              className={`mt-2 text-2xl font-semibold tabular-nums ${
                metrics.lowStock > 0 ? 'text-[#A36319]' : 'text-[#1A231C]'
              }`}
            >
              {metrics.lowStock}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-5">
            <p className="text-xs font-medium text-[#566159]">Active Orders</p>
            <p className="mt-2 text-2xl font-semibold text-[#1A231C] tabular-nums">
              {metrics.activeOrders}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-5">
            <p className="text-xs font-medium text-[#566159]">Order Revenue (Excl. Cancelled)</p>
            <p className="mt-2 text-2xl font-semibold text-[#1F4E35] tabular-nums">
              {formatINR(metrics.totalRevenue)}
            </p>
          </div>
        </div>

        {/* Segmented tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#DFE3DA]">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-sm font-medium rounded-t-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 -mb-[1px] ${
                  active
                    ? 'border-[#1F4E35] text-[#1F4E35] bg-[#FFFFFF]'
                    : 'border-transparent text-[#566159] hover:text-[#1A231C]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="ml-1.5 text-xs text-[#566159] tabular-nums">({tab.count})</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Products Tab */}
        {activeTab === 'products' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-sm">
                <Search className="w-4 h-4 text-[#566159] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products, brands, or categories..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
                />
              </div>
              <p className="text-xs text-[#566159] tabular-nums">
                Showing {filteredProducts.length} of {products.length} products
              </p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#DFE3DA] bg-[#F8F9F6] text-xs font-medium text-[#566159]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price (₹)</th>
                    <th className="py-3 px-4">Available Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF2EC] text-sm">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-[#F8F9F6]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-md overflow-hidden bg-[#EFF2EC] shrink-0">
                            <ShopImage
                              src={product.imageUrl}
                              alt={product.name}
                              fallbackLabel={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-[#1A231C]">{product.name}</p>
                            <p className="text-xs text-[#566159]">
                              {product.brand} · {product.unitLabel}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#3A433D]">
                        <div>{product.category}</div>
                        <div className="text-xs text-[#566159]">
                          {CATEGORY_META[product.category].marathi}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          min={1}
                          aria-label={`Price for ${product.name}`}
                          value={product.price}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!Number.isNaN(val) && val > 0) {
                              onQuickUpdateProduct(product.id, { price: val });
                            }
                          }}
                          className="w-24 px-2.5 py-1.5 text-sm border border-[#DFE3DA] rounded-md tabular-nums bg-[#FFFFFF] text-[#1A231C]"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            aria-label={`Stock for ${product.name}`}
                            value={product.stock}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!Number.isNaN(val) && val >= 0) {
                                onQuickUpdateProduct(product.id, { stock: val });
                              }
                            }}
                            className="w-20 px-2.5 py-1.5 text-sm border border-[#DFE3DA] rounded-md tabular-nums bg-[#FFFFFF] text-[#1A231C]"
                          />
                          {product.stock === 0 ? (
                            <span className="text-xs font-medium text-[#9B2C2C]">Out</span>
                          ) : product.stock <= 8 ? (
                            <span className="text-xs font-medium text-[#A36319]">Low</span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProductForm(product)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1A231C] border border-[#DFE3DA] rounded-md hover:bg-[#EFF2EC] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {confirmDeleteId === product.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProduct(product.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#9B2C2C] rounded-md hover:bg-[#7F1D1D] cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 text-xs text-[#566159] hover:text-[#1A231C] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              className="inline-flex items-center justify-center w-8 h-8 text-[#566159] hover:text-[#9B2C2C] rounded-md hover:bg-[#FDF2F2] cursor-pointer"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-[#566159]">
                        No products match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:max-w-xs">
                <Search className="w-4 h-4 text-[#566159] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order ID, name, or phone..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                aria-label="Filter orders by status"
                className="px-3 py-2 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF] text-[#1A231C]"
              >
                <option value="All">All Statuses</option>
                {ORDER_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-[#EFF2EC]">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-base font-semibold text-[#1A231C] tabular-nums">
                          {order.id}
                        </span>
                        <span className="text-xs text-[#566159]">
                          {formatShortDate(order.createdAt)}
                        </span>
                        <span className={`text-xs ${getStatusLabelClasses(order.status)}`}>
                          · {order.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#3A433D] mt-1">
                        <span className="font-medium">{order.customer.name}</span> ·{' '}
                        <span className="tabular-nums">{order.customer.phone}</span> ·{' '}
                        {order.paymentMethod}
                      </p>
                      <p className="text-xs text-[#566159] mt-0.5">{order.customer.address}</p>
                      {order.customer.notes && (
                        <p className="text-xs text-[#566159] mt-1 italic">
                          Note: {order.customer.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor={`status-${order.id}`} className="sr-only">
                        Order status for {order.id}
                      </label>
                      <select
                        id={`status-${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="px-3 py-2 text-xs font-medium border border-[#DFE3DA] rounded-md bg-[#F8F9F6] text-[#1A231C] cursor-pointer"
                      >
                        {ORDER_STATUS_LIST.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <a
                        href={buildAdminOrderStatusWhatsAppUrl(order, settings.shopName)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1F4E35] bg-[#E8F0EA] rounded-md hover:bg-[#D8E7DC] transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Update on WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}-${item.productId}`}
                        className="flex items-center justify-between gap-3 text-[#3A433D]"
                      >
                        <span>
                          {item.name} ({item.unitLabel}) ×{' '}
                          <span className="tabular-nums font-medium">{item.quantity}</span>
                        </span>
                        <span className="tabular-nums font-medium text-[#1A231C]">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[#EFF2EC] flex items-center justify-between font-semibold text-[#1A231C]">
                      <span>Order Total</span>
                      <span className="tabular-nums">{formatINR(order.subtotal)}</span>
                    </div>
                  </div>
                </div>
              ))}

              {filteredOrders.length === 0 && (
                <div className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-10 text-center text-sm text-[#566159]">
                  No orders found for the selected filter.
                </div>
              )}
            </div>
          </section>
        )}

        {/* Customers Tab */}
        {activeTab === 'customers' && (
          <section className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#DFE3DA] bg-[#F8F9F6] text-xs font-medium text-[#566159]">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Delivery Address</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Total Spent</th>
                  <th className="py-3 px-4">Last Order</th>
                  <th className="py-3 px-4 text-right">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF2EC] text-sm">
                {customers.map((customer) => (
                  <tr key={customer.phone} className="hover:bg-[#F8F9F6]/60">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#1A231C]">{customer.name}</p>
                      <p className="text-xs text-[#566159] tabular-nums">{customer.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#566159] max-w-xs">
                      {customer.address}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-medium">{customer.orderCount}</td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-[#1F4E35]">
                      {formatINR(customer.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#566159]">
                      {formatShortDate(customer.lastOrderAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <a
                          href={`tel:${customer.phone}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#DFE3DA] text-[#1A231C] hover:bg-[#EFF2EC]"
                          aria-label={`Call ${customer.name}`}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={`https://wa.me/91${customer.phone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#E8F0EA] text-[#1F4E35] hover:bg-[#D8E7DC]"
                          aria-label={`WhatsApp ${customer.name}`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
                {customers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-[#566159]">
                      Customer profiles appear automatically when orders are placed.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        )}

        {/* Reviews Tab */}
        {activeTab === 'reviews' && (
          <section className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#1A231C]">
                    {rev.authorName}{' '}
                    <span className="font-normal text-[#566159]">
                      · {rev.village} · {rev.crop} · {rev.rating}/5
                    </span>
                  </p>
                  <p className="text-sm text-[#3A433D] mt-1.5">{rev.comment}</p>
                  <p className="text-xs text-[#566159] mt-1">{formatShortDate(rev.createdAt)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteReview(rev.id)}
                  className="p-2 text-[#566159] hover:text-[#9B2C2C] hover:bg-[#FDF2F2] rounded-md cursor-pointer shrink-0"
                  aria-label={`Remove review by ${rev.authorName}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {reviews.length === 0 && (
              <div className="bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-10 text-center text-sm text-[#566159]">
                No customer reviews yet.
              </div>
            )}
          </section>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <section className="max-w-2xl bg-[#FFFFFF] border border-[#DFE3DA] rounded-lg p-6">
            <h2 className="text-lg font-semibold text-[#1A231C]">Shop Information & Access</h2>
            <p className="text-sm text-[#566159] mt-1">
              Updates here reflect immediately across the storefront, contact section, and WhatsApp
              links.
            </p>
            <form onSubmit={handleSettingsSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Shop Name (English)
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.shopName}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, shopName: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Shop Name (Marathi)
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.marathiName}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, marathiName: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.phone}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, phone: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    WhatsApp Number (with 91)
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.whatsapp}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, whatsapp: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1A231C] mb-1">
                  Business Hours
                </label>
                <input
                  type="text"
                  value={settingsDraft.hours}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, hours: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1A231C] mb-1">
                  Address (English)
                </label>
                <input
                  type="text"
                  value={settingsDraft.address}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, address: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1A231C] mb-1">
                  Google Maps Location Search Query
                </label>
                <input
                  type="text"
                  value={settingsDraft.mapQuery}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, mapQuery: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1A231C] mb-1">
                  Admin Passcode
                </label>
                <input
                  type="text"
                  value={settingsDraft.adminPin}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, adminPin: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md font-mono"
                />
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors cursor-pointer"
                >
                  Save Settings
                </button>
                {settingsSavedMsg && (
                  <span className="text-sm font-medium text-[#1F4E35]">{settingsSavedMsg}</span>
                )}
              </div>
            </form>
          </section>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isProductFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A231C]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={editingProductId ? 'Edit product' : 'Add new product'}
          onClick={() => setIsProductFormOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-[#FFFFFF] rounded-lg shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#DFE3DA] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1A231C]">
                {editingProductId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setIsProductFormOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md hover:bg-[#EFF2EC] cursor-pointer"
                aria-label="Close product form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProductFormSubmit} className="p-6 space-y-4">
              {productFormError && (
                <div className="p-3 rounded-md bg-[#FDF2F2] border border-[#F5C2C2] text-sm text-[#9B2C2C]">
                  {productFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Hybrid Cotton Seed Pack"
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Marathi Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={productForm.marathiName}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, marathiName: e.target.value }))
                    }
                    placeholder="e.g. हायब्रिड कापूस बियाणे"
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.brand}
                    onChange={(e) => setProductForm((f) => ({ ...f, brand: e.target.value }))}
                    placeholder="e.g. Kaveri Seeds, IFFCO"
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">Category *</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as ProductCategory;
                      setProductForm((f) => ({
                        ...f,
                        category: nextCat,
                        imageUrl: editingProductId
                          ? f.imageUrl
                          : CATEGORY_META[nextCat].defaultImage,
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md bg-[#FFFFFF]"
                  >
                    {Object.values(ProductCategory).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat} ({CATEGORY_META[cat].marathi})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={productForm.price}
                    onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Pack Size / Quantity
                  </label>
                  <input
                    type="text"
                    value={productForm.unitLabel}
                    onChange={(e) => setProductForm((f) => ({ ...f, unitLabel: e.target.value }))}
                    placeholder="e.g. 5 kg bag"
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A231C] mb-1">
                    Available Stock *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.stock}
                    onChange={(e) => setProductForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1A231C] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Usage guidance, crop suitability, and pack details..."
                  className="w-full px-3 py-2 text-sm border border-[#DFE3DA] rounded-md resize-none"
                />
              </div>

              {/* Image upload / preset / URL */}
              <div className="space-y-3 pt-2 border-t border-[#EFF2EC]">
                <label className="block text-sm font-medium text-[#1A231C]">Product Image</label>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-24 h-20 rounded-md overflow-hidden border border-[#DFE3DA] bg-[#EFF2EC] shrink-0">
                    <ShopImage
                      src={productForm.imageUrl}
                      alt="Product preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-2 flex-1 min-w-[200px]">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1F4E35] bg-[#E8F0EA] rounded-md hover:bg-[#D8E7DC] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image from Device</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        className="sr-only"
                      />
                    </label>
                    {imageUploadMessage && (
                      <p className="text-xs text-[#566159]">{imageUploadMessage}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {CATEGORY_IMAGE_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setProductForm((f) => ({ ...f, imageUrl: preset.url }))}
                          className={`px-2.5 py-1 text-xs rounded border cursor-pointer transition-colors ${
                            productForm.imageUrl === preset.url
                              ? 'border-[#1F4E35] bg-[#E8F0EA] text-[#1F4E35] font-medium'
                              : 'border-[#DFE3DA] text-[#566159] hover:text-[#1A231C]'
                          }`}
                        >
                          {preset.label} photo
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#DFE3DA] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsProductFormOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-[#1A231C] border border-[#DFE3DA] rounded-md hover:bg-[#EFF2EC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] cursor-pointer"
                >
                  {editingProductId ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
