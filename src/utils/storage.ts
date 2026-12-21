import { Order, OrderStatus, Product, Review, ShopSettings } from '../types/store';

const STORAGE_KEYS = {
  PRODUCTS: 'gksk_products_v1',
  ORDERS: 'gksk_orders_v1',
  CART: 'gksk_cart_v1',
  REVIEWS: 'gksk_reviews_v1',
  SETTINGS: 'gksk_settings_v1',
  ADMIN_SESSION: 'gksk_admin_session_v1',
} as const;

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export { STORAGE_KEYS };

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function cleanPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildGeneralWhatsAppUrl(whatsapp: string, message?: string): string {
  const target = cleanPhone(whatsapp);
  const text =
    message ||
    'Hello Ganesh Krushi Seva Kendra, I would like information about agricultural products and prices.';
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

export function buildProductEnquiryUrl(
  whatsapp: string,
  product: Product,
  quantity = 1
): string {
  const target = cleanPhone(whatsapp);
  const text = [
    'Hello Ganesh Krushi Seva Kendra,',
    'I would like to enquire about:',
    `Product: ${product.name} (${product.brand})`,
    `Pack: ${product.unitLabel}`,
    `Price: ${formatINR(product.price)}`,
    `Required Quantity: ${quantity}`,
    'Please share availability and delivery details.',
  ].join('\n');
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

export function buildOrderWhatsAppUrl(whatsapp: string, order: Order): string {
  const target = cleanPhone(whatsapp);
  const itemLines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} (${item.unitLabel}) x ${item.quantity} = ${formatINR(
        item.price * item.quantity
      )}`
  );
  const text = [
    `New Order: ${order.id}`,
    'Ganesh Krushi Seva Kendra',
    '',
    ...itemLines,
    '',
    `Total Amount: ${formatINR(order.subtotal)}`,
    `Payment: ${order.paymentMethod}`,
    `Customer: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Address: ${order.customer.address}`,
    order.customer.notes ? `Notes: ${order.customer.notes}` : '',
    '',
    'Please confirm my order.',
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

export function buildAdminOrderStatusWhatsAppUrl(order: Order, shopName: string): string {
  const target = cleanPhone(order.customer.phone);
  const text = [
    `Namaskar ${order.customer.name},`,
    `Update from ${shopName}:`,
    `Your order ${order.id} (Total: ${formatINR(order.subtotal)}) status is now: *${order.status}*.`,
    order.status === OrderStatus.READY_FOR_PICKUP
      ? 'Your items are packed and ready for pickup at our Mengaon counter.'
      : order.status === OrderStatus.OUT_FOR_DELIVERY
      ? 'Your order is on the way to your delivery address.'
      : order.status === OrderStatus.CONFIRMED
      ? 'Thank you for ordering with us. We are preparing your items.'
      : '',
    'Call 7020074815 for any help.',
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

export function buildNextOrderId(existingOrders: Order[]): string {
  const maxNum = existingOrders.reduce((max, order) => {
    const match = order.id.match(/GK-(\d+)/);
    const num = match ? parseInt(match[1], 10) : 1000;
    return Math.max(max, num);
  }, 1000);
  return `GK-${maxNum + 1}`;
}

export function validateAdminSession(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === 'authenticated';
  } catch {
    return false;
  }
}

export function setAdminSession(active: boolean): void {
  try {
    if (active) {
      window.sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, 'authenticated');
    } else {
      window.sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    }
  } catch {
    // ignore
  }
}

export function getStatusLabelClasses(status: OrderStatus): string {
  switch (status) {
    case OrderStatus.COMPLETED:
    case OrderStatus.READY_FOR_PICKUP:
      return 'text-[#1F4E35] font-semibold';
    case OrderStatus.CANCELLED:
      return 'text-[#9B2C2C] font-semibold';
    case OrderStatus.OUT_FOR_DELIVERY:
    case OrderStatus.PROCESSING:
    case OrderStatus.CONFIRMED:
      return 'text-[#2B547E] font-semibold';
    case OrderStatus.PENDING:
    default:
      return 'text-[#A36319] font-semibold';
  }
}

export type { Product, Order, Review, ShopSettings };
