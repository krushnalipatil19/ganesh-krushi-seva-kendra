import {
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  Review,
  ShopSettings,
} from '../types/store';

export const HERO_IMAGE = '/src/assets/images/hero_farmland_sunrise_1797873923923.jpg';
export const STOREFRONT_IMAGE = '/src/assets/images/about_krushi_storefront_1797873926224.jpg';

export const CATEGORY_IMAGE_PRESETS = [
  { label: 'Seeds', url: '/src/assets/images/product_seeds_pack_1797873924460.jpg' },
  { label: 'Fertilizers', url: '/src/assets/images/product_fertilizer_bag_1797873921359.jpg' },
  { label: 'Pesticides', url: '/src/assets/images/product_pesticide_bottle_1797873924786.jpg' },
  { label: 'Farming Equipment', url: '/src/assets/images/product_farming_equipment_1797873924496.jpg' },
];

export const INITIAL_SHOP_SETTINGS: ShopSettings = {
  shopName: 'Ganesh Krushi Seva Kendra',
  marathiName: 'गणेशा कृषी सेवा केंद्र',
  tagline: 'Trusted seeds, plant nutrition, crop protection, and farm equipment for Mengaon and Jamner farmers.',
  address: 'Mengaon, Tal. Jamner, Dist. Jalgaon, Maharashtra',
  marathiAddress: 'मेंगाव, ता. जामनेर, जि. जळगाव, महाराष्ट्र',
  phone: '7020074815',
  whatsapp: '917020074815',
  hours: 'Mon – Sun · 8:00 AM to 8:00 PM',
  mapQuery: 'Mengaon, Jamner, Jalgaon, Maharashtra',
  adminPin: 'ganesh2026',
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-seeds-cotton',
    name: 'Hybrid Cotton Seed Pack',
    marathiName: 'हायब्रिड कापूस बियाणे',
    brand: 'Kaveri Seeds',
    category: ProductCategory.SEEDS,
    description:
      'High-germination hybrid cotton seed suited for black cotton soil across Jalgaon and Jamner. Strong boll retention and balanced vegetative growth for kharif sowing.',
    price: 500,
    unitLabel: '450 g packet',
    stock: 48,
    imageUrl: '/src/assets/images/product_seeds_pack_1797873924460.jpg',
    featured: true,
    updatedAt: '2026-12-18T09:00:00.000Z',
  },
  {
    id: 'prod-seeds-soybean',
    name: 'Certified Soybean Seeds (JS-9305)',
    marathiName: 'प्रमाणित सोयाबीन बियाणे',
    brand: 'Mahabeej',
    category: ProductCategory.SEEDS,
    description:
      'Early-maturing certified soybean seed with uniform pod filling and strong field emergence. Tested for moisture and purity before dispatch.',
    price: 1150,
    unitLabel: '10 kg bag',
    stock: 22,
    imageUrl: '/src/assets/images/product_seeds_pack_1797873924460.jpg',
    featured: false,
    updatedAt: '2026-12-17T11:30:00.000Z',
  },
  {
    id: 'prod-fert-npk',
    name: 'NPK 19:19:19 Water-Soluble Fertilizer',
    marathiName: 'एनपीके १९:१९:१९ विद्राव्य खत',
    brand: 'IFFCO',
    category: ProductCategory.FERTILIZERS,
    description:
      'Balanced nitrogen, phosphorus, and potassium nutrition formulated for both drip fertigation and foliar spray to support vigorous early crop establishment.',
    price: 800,
    unitLabel: '5 kg bag',
    stock: 35,
    imageUrl: '/src/assets/images/product_fertilizer_bag_1797873921359.jpg',
    featured: true,
    updatedAt: '2026-12-18T10:15:00.000Z',
  },
  {
    id: 'prod-fert-dap',
    name: 'Granular DAP Soil Fertilizer',
    marathiName: 'डीएपी दाणेदार खत',
    brand: 'Coromandel',
    category: ProductCategory.FERTILIZERS,
    description:
      'Concentrated basal fertilizer supplying phosphorus and starter nitrogen for deeper root development in cotton, maize, wheat, and horticulture plots.',
    price: 1350,
    unitLabel: '50 kg sack',
    stock: 14,
    imageUrl: '/src/assets/images/product_fertilizer_bag_1797873921359.jpg',
    featured: false,
    updatedAt: '2026-12-16T08:00:00.000Z',
  },
  {
    id: 'prod-pest-broad',
    name: 'Broad-Spectrum Crop Insecticide',
    marathiName: 'कीटकनाशक औषध',
    brand: 'Syngenta',
    category: ProductCategory.PESTICIDES,
    description:
      'Fast-acting foliar protection against sucking pests, aphids, and bollworm larvae. Includes clear dosage chart in Marathi and English with every bottle.',
    price: 350,
    unitLabel: '250 ml bottle',
    stock: 60,
    imageUrl: '/src/assets/images/product_pesticide_bottle_1797873924786.jpg',
    featured: true,
    updatedAt: '2026-12-19T07:45:00.000Z',
  },
  {
    id: 'prod-pest-fungicide',
    name: 'Systemic Leaf Fungicide',
    marathiName: 'बुरशीनाशक औषध',
    brand: 'Bayer CropScience',
    category: ProductCategory.PESTICIDES,
    description:
      'Protective and curative fungicide designed to control leaf spot, powdery mildew, and blight during humid monsoon spells across vegetable and grain crops.',
    price: 620,
    unitLabel: '500 ml bottle',
    stock: 6,
    imageUrl: '/src/assets/images/product_pesticide_bottle_1797873924786.jpg',
    featured: false,
    updatedAt: '2026-12-15T14:20:00.000Z',
  },
  {
    id: 'prod-equip-sprayer',
    name: 'Brass-Nozzle Manual Sprayer Kit',
    marathiName: 'ब्रास नोझल स्प्रेअर किट',
    brand: 'Neptune Agro',
    category: ProductCategory.EQUIPMENT,
    description:
      'Heavy-duty stainless lance sprayer wand with adjustable brass mist nozzle, trigger pressure gauge, and leak-proof fittings for uniform pesticide application.',
    price: 1200,
    unitLabel: '1 complete kit',
    stock: 18,
    imageUrl: '/src/assets/images/product_farming_equipment_1797873924496.jpg',
    featured: true,
    updatedAt: '2026-12-18T12:00:00.000Z',
  },
  {
    id: 'prod-equip-pruner',
    name: 'Forged Pruning Shears & Trowel Set',
    marathiName: 'छाटणी कात्री व खुरपे संच',
    brand: 'Falcon Tools',
    category: ProductCategory.EQUIPMENT,
    description:
      'Hardened carbon-steel orchard pruning shears paired with a wooden-handle forged planting trowel for banana, pomegranate, and nursery maintenance.',
    price: 780,
    unitLabel: '2-piece set',
    stock: 5,
    imageUrl: '/src/assets/images/product_farming_equipment_1797873924496.jpg',
    featured: false,
    updatedAt: '2026-12-14T16:10:00.000Z',
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'GK-1001',
    items: [
      {
        productId: 'prod-seeds-cotton',
        name: 'Hybrid Cotton Seed Pack',
        brand: 'Kaveri Seeds',
        unitLabel: '450 g packet',
        price: 500,
        quantity: 4,
      },
      {
        productId: 'prod-fert-npk',
        name: 'NPK 19:19:19 Water-Soluble Fertilizer',
        brand: 'IFFCO',
        unitLabel: '5 kg bag',
        price: 800,
        quantity: 1,
      },
    ],
    subtotal: 2800,
    customer: {
      name: 'Santosh Mahajan',
      phone: '9823011223',
      address: 'Near Hanuman Mandir, Mengaon, Tal. Jamner',
      notes: 'Morning pickup preferred before 10 AM.',
    },
    paymentMethod: PaymentMethod.PICKUP,
    status: OrderStatus.READY_FOR_PICKUP,
    createdAt: '2026-12-20T06:30:00.000Z',
    updatedAt: '2026-12-20T08:15:00.000Z',
  },
  {
    id: 'GK-1002',
    items: [
      {
        productId: 'prod-pest-broad',
        name: 'Broad-Spectrum Crop Insecticide',
        brand: 'Syngenta',
        unitLabel: '250 ml bottle',
        price: 350,
        quantity: 2,
      },
      {
        productId: 'prod-equip-sprayer',
        name: 'Brass-Nozzle Manual Sprayer Kit',
        brand: 'Neptune Agro',
        unitLabel: '1 complete kit',
        price: 1200,
        quantity: 1,
      },
    ],
    subtotal: 1900,
    customer: {
      name: 'Prakash Chaudhari',
      phone: '9765422334',
      address: 'Neri Road, Jamner, Dist. Jalgaon',
    },
    paymentMethod: PaymentMethod.COD,
    status: OrderStatus.CONFIRMED,
    createdAt: '2026-12-21T03:20:00.000Z',
    updatedAt: '2026-12-21T04:00:00.000Z',
  },
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    authorName: 'Rajendra Patil',
    village: 'Mengaon',
    crop: 'Cotton & Soybean',
    rating: 5,
    comment:
      'Germination on the hybrid cotton seed packets was strong across all 6 acres this kharif season. Clear spraying guidance saved us one extra round of pesticide.',
    createdAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'rev-2',
    authorName: 'Sunil Deshmukh',
    village: 'Fattepur, Jamner',
    crop: 'Banana & Maize',
    rating: 5,
    comment:
      'Fair prices printed clearly on the website and quick reply on WhatsApp. I ordered NPK 19:19:19 in the morning and picked it up packed and ready by noon.',
    createdAt: '2026-12-04T15:30:00.000Z',
  },
  {
    id: 'rev-3',
    authorName: 'Nitin Bhosale',
    village: 'Wakadi',
    crop: 'Vegetables',
    rating: 4,
    comment:
      'Genuine fungicide stock and honest advice on dosage. The brass-nozzle sprayer kit has held up well over three months of weekly orchard spraying.',
    createdAt: '2026-11-26T09:15:00.000Z',
  },
];

export const SERVICES_LIST = [
  {
    number: '01.',
    title: 'Agricultural Guidance',
    marathi: 'शेती मार्गदर्शन',
    description:
      'Practical sowing timelines, seed rate recommendations, and soil-matched nutrition planning tailored for black cotton soil in Jamner taluka.',
  },
  {
    number: '02.',
    title: 'Crop Management Support',
    marathi: 'पीक व्यवस्थापन सल्ला',
    description:
      'Seasonal monitoring guidance for cotton, soybean, maize, banana, and horticulture crops to detect pest and nutrient stress early.',
  },
  {
    number: '03.',
    title: 'Product Recommendations',
    marathi: 'योग्य उत्पादन निवड',
    description:
      'Honest side-by-side comparison of seeds, water-soluble fertilizers, and crop protection sprays so farmers buy only what their field needs.',
  },
  {
    number: '04.',
    title: 'Direct Farmer Support',
    marathi: 'थेट ग्राहक सेवा',
    description:
      'Quick order confirmation, stock checks, and usage dosage reminders over direct phone call or WhatsApp before and after purchase.',
  },
];
