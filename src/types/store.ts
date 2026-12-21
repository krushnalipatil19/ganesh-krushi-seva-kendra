export enum ProductCategory {
  SEEDS = 'Seeds',
  FERTILIZERS = 'Fertilizers',
  PESTICIDES = 'Pesticides',
  EQUIPMENT = 'Farming Equipment',
}

export const CATEGORY_META: Record<
  ProductCategory,
  { marathi: string; shortLabel: string; startingPrice: number; defaultImage: string }
> = {
  [ProductCategory.SEEDS]: {
    marathi: 'बियाणे',
    shortLabel: 'Seeds',
    startingPrice: 500,
    defaultImage: '/src/assets/images/product_seeds_pack_1797873924460.jpg',
  },
  [ProductCategory.FERTILIZERS]: {
    marathi: 'खते',
    shortLabel: 'Fertilizers',
    startingPrice: 800,
    defaultImage: '/src/assets/images/product_fertilizer_bag_1797873921359.jpg',
  },
  [ProductCategory.PESTICIDES]: {
    marathi: 'कीटकनाशके',
    shortLabel: 'Pesticides',
    startingPrice: 350,
    defaultImage: '/src/assets/images/product_pesticide_bottle_1797873924786.jpg',
  },
  [ProductCategory.EQUIPMENT]: {
    marathi: 'शेती उपकरणे',
    shortLabel: 'Equipment',
    startingPrice: 1200,
    defaultImage: '/src/assets/images/product_farming_equipment_1797873924496.jpg',
  },
};

export enum OrderStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  PROCESSING = 'Processing',
  READY_FOR_PICKUP = 'Ready for Pickup',
  OUT_FOR_DELIVERY = 'Out for Delivery',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export const ORDER_STATUS_LIST: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.READY_FOR_PICKUP,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
];

export enum PaymentMethod {
  COD = 'Cash on Delivery',
  PICKUP = 'Shop Pickup (Pay at Counter)',
}

export interface Product {
  id: string;
  name: string;
  marathiName: string;
  brand: string;
  category: ProductCategory;
  description: string;
  price: number;
  unitLabel: string;
  stock: number;
  imageUrl: string;
  featured?: boolean;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  brand: string;
  unitLabel: string;
  price: number;
  quantity: number;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  address: string;
  notes?: string;
}

export interface Order {
  id: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  customer: CustomerInfo;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  authorName: string;
  village: string;
  crop: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ShopSettings {
  shopName: string;
  marathiName: string;
  tagline: string;
  address: string;
  marathiAddress: string;
  phone: string;
  whatsapp: string;
  hours: string;
  mapQuery: string;
  adminPin: string;
}
