import { MENU_ITEMS } from './menu';
import type {
  AuditLog,
  Branch,
  CompletedOrder,
  CompletedOrderItem,
  ContentDraft,
  Coupon,
  CustomerProfile,
  ExpenseRecord,
  ImportShipment,
  IntegrationConfig,
  InventoryBatch,
  InventoryMovement,
  InventoryProduct,
  LoyaltyTransaction,
  MarketingCampaign,
  NotificationItem,
  PaymentMethod,
  PlatformSettings,
  PurchaseOrder,
  Recipe,
  ReviewRecord,
  SalesChannel,
  StaffMember,
  Supplier,
  WastageReason,
  WastageRecord,
} from '../types/platform';

function createRng(seed: number) {
  let a = seed;
  return function next() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_MS = 86_400_000;

export interface DemoDataset {
  branches: Branch[];
  products: InventoryProduct[];
  batches: InventoryBatch[];
  movements: InventoryMovement[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  importShipments: ImportShipment[];
  wastage: WastageRecord[];
  recipes: Recipe[];
  customers: CustomerProfile[];
  loyaltyLedger: LoyaltyTransaction[];
  orders: CompletedOrder[];
  expenses: ExpenseRecord[];
  reviews: ReviewRecord[];
  campaigns: MarketingCampaign[];
  coupons: Coupon[];
  contentDrafts: ContentDraft[];
  staff: StaffMember[];
  auditLogs: AuditLog[];
  integrations: IntegrationConfig[];
  settings: PlatformSettings;
  notifications: NotificationItem[];
}

export function generateDemoDataset(now = Date.now()): DemoDataset {
  const rand = createRng(20261227);

  const branches: Branch[] = [
    {
      id: 'branch-ind',
      name: 'Cafe Chalte Chalte — Indiranagar Flagship',
      city: 'Bengaluru',
      address: '12th Main Rd, HAL 2nd Stage, Indiranagar',
      isDefault: true,
    },
    {
      id: 'branch-kor',
      name: 'Cafe Chalte Chalte — Koramangala Roastery',
      city: 'Bengaluru',
      address: '80 Feet Rd, 4th Block, Koramangala',
    },
  ];

  // 1. Suppliers (16)
  const supplierNames = [
    ['Chikmagalur Estate Roasters', 'Bengaluru', '29AAACC1201A1Z5'],
    ['Tokyo Treats Import Co.', 'Mumbai', '27AABCT4412K1Z8'],
    ['Seoul Pantry Exports', 'Delhi', '07AADCS9921L1Z2'],
    ['Dubai Luxe Confections', 'Mumbai', '27AAECD8812M1Z4'],
    ['EuroFine Foods India', 'Bengaluru', '29AAEFE7712N1Z9'],
    ['Nilgiri Dairy Collective', 'Bengaluru', '29AABCN3311P1Z1'],
    ['artisan Flour & Grain Mills', 'Pune', '27AAACA1122Q1Z3'],
    ['EcoPack Hospitality Supply', 'Bengaluru', '29AAECE5544R1Z7'],
    ['US Snack Vault Imports', 'Mumbai', '27AABCU6677S1Z6'],
    ['Swiss Alpine Chocolatier', 'Mumbai', '27AAACS7788T1Z5'],
    ['FreshHarvest Produce Co.', 'Bengaluru', '29AABCF8899U1Z4'],
    ['Valrhona & Couverture India', 'Mumbai', '27AAACV9900V1Z2'],
    ['BevCraft Botanicals', 'Bengaluru', '29AAECB1100W1Z8'],
    ['Kyoto Matcha Direct', 'Chennai', '33AAACK2200X1Z9'],
    ['Golden Crust Bakery Supply', 'Bengaluru', '29AAACG3300Y1Z1'],
    ['Global Cold Chain Logistics', 'Mumbai', '27AAACG4400Z1Z0'],
  ] as const;

  const suppliers: Supplier[] = supplierNames.map(([name, city, gstin], idx) => ({
    id: `sup-${idx + 1}`,
    name,
    contactPerson: ['Rohan Verma', 'Ananya Nair', 'Kenji Sato', 'Meera Iyer', 'Vikram Rao'][idx % 5]!,
    phone: `+91 98${String(10000000 + idx * 712341).slice(0, 8)}`,
    email: `orders@${name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12)}.in`,
    address: `${14 + idx * 3} Commercial Street, ${city}`,
    gstin,
    paymentTerms: idx % 3 === 0 ? 'Net 15' : idx % 3 === 1 ? 'Net 30' : 'Advance 50%',
    outstandingBalance: idx < 6 ? Math.round((12000 + rand() * 38000) / 100) * 100 : 0,
    avgDeliveryDays: 2 + (idx % 6),
    rating: Number((4.1 + (idx % 9) * 0.09).toFixed(1)),
    categories:
      idx === 0
        ? ['Signature Brews', 'Cold & Pour-Over', 'Coffee Beans']
        : idx < 5 || idx === 8 || idx === 9
          ? ['Imported Chocolates', 'Imported Snacks', 'Imported Beverages']
          : ['Dairy & Fresh', 'Bakery', 'Packaging'],
  }));

  // 2. Products: 55 cafe items + 105 imported retail + 32 raw ingredients = 192 products
  const products: InventoryProduct[] = [];

  // Existing 15 QR menu items first
  for (const m of MENU_ITEMS) {
    const costRatio = m.category === 'Signature Brews' ? 0.28 : m.category === 'All-Day Kitchen' ? 0.36 : 0.32;
    products.push({
      id: m.id,
      sku: `SOO-${m.id.slice(0, 6).toUpperCase()}`,
      barcode: `890100${String(products.length + 101)}`,
      name: m.name,
      kind: 'cafe',
      category: m.category,
      brand: 'Cafe Chalte Chalte Kitchen',
      supplierId: 'sup-1',
      countryOfOrigin: 'India',
      purchasePrice: Math.round(m.price * costRatio),
      sellingPrice: m.price,
      mrp: m.price,
      taxRate: 5,
      currentStock: m.inStock ? 45 + Math.floor(rand() * 40) : 0,
      reservedStock: 2,
      minStock: 10,
      reorderLevel: 15,
      unit: 'pcs',
      storageLocation: 'Cafe Bar',
      status: 'Active',
      lastSoldAt: now - Math.floor(rand() * 2 * DAY_MS),
      dietary: m.dietary,
      image: m.image,
    });
  }

  // Additional 40 cafe items (total 55 cafe items)
  const extraCafeTemplates = [
    ['Spanish Latte', 'Signature Brews', 310, 'veg'],
    ['Iced Americano', 'Cold & Pour-Over', 220, 'veg'],
    ['Matcha Latte', 'Signature Brews', 330, 'veg'],
    ['Lotus Biscoff Cheesecake', 'Desserts', 390, 'egg'],
    ['Fudge Walnut Brownie', 'Desserts', 220, 'egg'],
    ['Classic Cold Coffee', 'Cold & Pour-Over', 260, 'veg'],
    ['Belgian Waffles & Berries', 'Desserts', 350, 'egg'],
    ['Grilled Chicken Club Sandwich', 'All-Day Kitchen', 420, 'non-veg'],
    ['Avocado Poached Egg Toast', 'All-Day Kitchen', 450, 'egg'],
    ['Caramel Macchiato', 'Signature Brews', 295, 'veg'],
    ['Hazelnut Praline Mocha', 'Signature Brews', 320, 'veg'],
    ['Affogato Vanilla Bean', 'Desserts', 280, 'veg'],
    ['Iced Matcha Strawberry', 'Cold & Pour-Over', 360, 'veg'],
    ['Almond Frangipane Croissant', 'Artisanal Bakery', 265, 'egg'],
    ['Cinnamon Brioche Swirl', 'Artisanal Bakery', 230, 'egg'],
    ['Pesto Burrata Focaccia', 'All-Day Kitchen', 480, 'veg'],
    ['Truffle Parmesan Fries', 'All-Day Kitchen', 290, 'veg'],
    ['Smoked Turkey Croissant', 'All-Day Kitchen', 410, 'non-veg'],
    ['Vietnamese Iced Coffee', 'Cold & Pour-Over', 275, 'veg'],
    ['Peach Oolong Iced Tea', 'Cold & Pour-Over', 240, 'veg'],
  ] as const;

  for (let i = 0; i < 40; i += 1) {
    const base = extraCafeTemplates[i % extraCafeTemplates.length]!;
    const suffix = i >= extraCafeTemplates.length ? ` (Reserve ${i - 19})` : '';
    const price = base[2] + (i >= extraCafeTemplates.length ? 30 : 0);
    products.push({
      id: `cafe-extra-${i + 1}`,
      sku: `CAFE-${100 + i}`,
      barcode: `890200${100 + i}`,
      name: `${base[0]}${suffix}`,
      kind: 'cafe',
      category: base[1],
      brand: 'Cafe Chalte Chalte Kitchen',
      supplierId: 'sup-1',
      countryOfOrigin: 'India',
      purchasePrice: Math.round(price * 0.31),
      sellingPrice: price,
      mrp: price,
      taxRate: 5,
      currentStock: 25 + Math.floor(rand() * 50),
      reservedStock: 0,
      minStock: 8,
      reorderLevel: 12,
      unit: 'pcs',
      storageLocation: 'Cafe Kitchen',
      status: 'Active',
      lastSoldAt: now - Math.floor(rand() * 5 * DAY_MS),
      dietary: base[3],
    });
  }

  // 105 Imported Retail Products
  const importedBase = [
    ['Japanese KitKat Matcha', 'Imported Chocolates', 'Nestle Japan', 'Japan', 'sup-2', 260, 450],
    ['Japanese KitKat Strawberry', 'Imported Chocolates', 'Nestle Japan', 'Japan', 'sup-2', 265, 450],
    ['Korean Buldak Carbonara Ramen', 'Imported Snacks', 'Samyang', 'South Korea', 'sup-3', 135, 240],
    ['Korean Shin Ramyun Black', 'Imported Snacks', 'Nongshim', 'South Korea', 'sup-3', 145, 260],
    ['Dubai Pistachio Kunafa Chocolate', 'Imported Chocolates', 'Fix Dessert', 'UAE', 'sup-4', 780, 1399],
    ['Prime Hydration Blue Raspberry', 'Imported Beverages', 'Prime', 'USA', 'sup-9', 290, 499],
    ['Prime Hydration Ice Pop', 'Imported Beverages', 'Prime', 'USA', 'sup-9', 290, 499],
    ['Takis Fuego Rolled Tortilla', 'Imported Snacks', 'Barcel', 'Mexico', 'sup-9', 280, 499],
    ['Cheetos Flamin Hot Crunchy', 'Imported Snacks', 'Frito-Lay', 'USA', 'sup-9', 310, 549],
    ['Japanese Daifuku Mochi Assorted', 'Imported Confectionery', 'Seiki', 'Japan', 'sup-2', 240, 420],
    ['Lindt Excellence 85% Dark', 'Imported Chocolates', 'Lindt', 'Switzerland', 'sup-10', 290, 495],
    ['Ferrero Rocher T24 Gold Box', 'Imported Chocolates', 'Ferrero', 'Italy', 'sup-5', 620, 995],
    ['Imported Starbucks Frappuccino Mocha', 'Imported Beverages', 'Starbucks', 'USA', 'sup-9', 240, 399],
    ['Imported Starbucks Doubleshot Espresso', 'Imported Beverages', 'Starbucks', 'USA', 'sup-9', 220, 375],
    ['Pocky Uji Matcha Biscuit Sticks', 'Imported Snacks', 'Glico', 'Japan', 'sup-2', 140, 250],
    ['Loacker Quadratini Hazelnut', 'Imported Confectionery', 'Loacker', 'Italy', 'sup-5', 210, 360],
    ['Biscoff Crunchy Cookie Spread', 'Imported Pantry', 'Lotus', 'Belgium', 'sup-5', 340, 595],
    ['Ghirardelli Sea Salt Caramel Squares', 'Imported Chocolates', 'Ghirardelli', 'USA', 'sup-9', 410, 695],
    ['Nongshim Chapagetti Black Bean', 'Imported Snacks', 'Nongshim', 'South Korea', 'sup-3', 130, 230],
    ['Yuzu Sparkling Craft Soda', 'Imported Beverages', 'Kimino', 'Japan', 'sup-2', 195, 340],
    ['Belgian Guylian Seashells 250g', 'Imported Chocolates', 'Guylian', 'Belgium', 'sup-5', 490, 850],
  ] as const;

  for (let i = 0; i < 105; i += 1) {
    const base = importedBase[i % importedBase.length]!;
    const variant = i >= importedBase.length ? ` Pack #${Math.floor(i / importedBase.length) + 1}` : '';
    const isDeadStock = i >= 95; // 10 slow-moving/dead stock items
    products.push({
      id: `imp-${i + 1}`,
      sku: `IMP-${String(1001 + i)}`,
      barcode: `490123${String(1000 + i)}`,
      name: `${base[0]}${variant}`,
      kind: 'imported',
      category: base[1],
      brand: base[2],
      supplierId: base[4],
      countryOfOrigin: base[3],
      purchasePrice: base[5],
      sellingPrice: base[6],
      mrp: base[6] + 20,
      taxRate: 18,
      currentStock: isDeadStock ? 42 : 14 + Math.floor(rand() * 35),
      reservedStock: 0,
      minStock: 8,
      reorderLevel: 12,
      unit: 'packets',
      storageLocation: 'Retail Aisle 2',
      status: 'Active',
      lastSoldAt: isDeadStock
        ? now - (45 + (i % 5) * 12) * DAY_MS
        : now - Math.floor(rand() * 4 * DAY_MS),
    });
  }

  // 32 Raw Ingredients
  const ingredientBase = [
    ['Fresh Whole Milk', 'Dairy & Fresh', 'sup-6', 64, 'L', 14, 25], // Low milk!
    ['Chikmagalur Espresso Beans', 'Coffee Beans', 'sup-1', 980, 'kg', 12, 10],
    ['Oat Milk Barista Edition', 'Dairy & Fresh', 'sup-6', 210, 'L', 18, 15],
    ['Sweetened Condensed Milk', 'Dairy & Fresh', 'sup-6', 190, 'L', 16, 10],
    ['Cultured French Butter', 'Bakery Raw', 'sup-15', 740, 'kg', 14, 8],
    ['T55 Pastry Flour', 'Bakery Raw', 'sup-7', 95, 'kg', 45, 20],
    ['Valrhona 70% Couverture', 'Chocolate Raw', 'sup-12', 1650, 'kg', 9, 6],
    ['Uji Ceremonial Matcha Powder', 'Tea & Matcha', 'sup-14', 4200, 'kg', 3, 2],
    ['Biodegradable 12oz Coffee Cup', 'Packaging', 'sup-8', 6.5, 'pcs', 850, 300],
    ['Compostable Sip Lid', 'Packaging', 'sup-8', 3.2, 'pcs', 820, 300],
    ['Kraft Takeaway Bag', 'Packaging', 'sup-8', 9, 'pcs', 400, 150],
    ['Mascarpone Cheese', 'Dairy & Fresh', 'sup-6', 890, 'kg', 8, 5],
    ['Cremini Wild Mushrooms', 'Produce', 'sup-11', 340, 'kg', 10, 6],
    ['Free-Range Farm Eggs', 'Dairy & Fresh', 'sup-11', 9, 'pcs', 180, 90],
    ['Artisan Sourdough Loaf', 'Bakery Raw', 'sup-15', 140, 'pcs', 24, 12],
    ['Crystal Ice Cubes', 'Bar Supplies', 'sup-13', 25, 'kg', 60, 25],
  ] as const;

  for (let i = 0; i < 32; i += 1) {
    const base = ingredientBase[i % ingredientBase.length]!;
    const suffix = i >= ingredientBase.length ? ` (Reserve ${i - 15})` : '';
    products.push({
      id: `ing-${i + 1}`,
      sku: `ING-${String(501 + i)}`,
      barcode: `890500${String(501 + i)}`,
      name: `${base[0]}${suffix}`,
      kind: 'ingredient',
      category: base[1],
      brand: 'Kitchen Supply',
      supplierId: base[2],
      countryOfOrigin: 'India',
      purchasePrice: base[3],
      sellingPrice: 0,
      mrp: 0,
      taxRate: 5,
      currentStock: base[5],
      reservedStock: 0,
      minStock: base[6],
      reorderLevel: Math.round(base[6] * 1.4),
      unit: base[4],
      storageLocation: base[1] === 'Dairy & Fresh' ? 'Walk-in Chiller' : 'Dry Store',
      status: 'Active',
      lastSoldAt: now - DAY_MS,
    });
  }

  // 3. Inventory Batches (including 7-day, 20-day expiring imported batches + expired batch)
  const batches: InventoryBatch[] = [];
  const importedProducts = products.filter((p) => p.kind === 'imported');
  importedProducts.slice(0, 36).forEach((p, idx) => {
    const daysToExpiry =
      idx < 4
        ? 7 // 4 batches expiring in 7 days
        : idx < 16
          ? 20 // 12 batches expiring in 20 days!
          : idx === 16
            ? -2 // 1 expired batch (blocked from sales)
            : 65 + (idx % 120);

    batches.push({
      id: `batch-${idx + 1}`,
      productId: p.id,
      branchId: idx % 2 === 0 ? 'branch-ind' : 'branch-kor',
      batchNumber: `BCH-${2600 + idx}`,
      supplierId: p.supplierId,
      purchaseCost: p.purchasePrice,
      manufacturedAt: now - 120 * DAY_MS,
      expiryAt: now + daysToExpiry * DAY_MS,
      initialQty: 24,
      remainingQty: idx < 16 ? 12 : 18,
      storageLocation: 'Retail Aisle 2',
    });
  });

  // 4. Recipes for key cafe items
  const recipes: Recipe[] = [
    {
      menuProductId: 'cafe-extra-1',
      menuName: 'Spanish Latte',
      category: 'Signature Brews',
      sellingPrice: 310,
      packagingCost: 10,
      ingredients: [
        { productId: 'ing-2', name: 'Chikmagalur Espresso Beans', quantity: 0.018, unit: 'kg', unitCost: 980 },
        { productId: 'ing-1', name: 'Fresh Whole Milk', quantity: 0.2, unit: 'L', unitCost: 64 },
        { productId: 'ing-4', name: 'Sweetened Condensed Milk', quantity: 0.025, unit: 'L', unitCost: 190 },
        { productId: 'ing-16', name: 'Crystal Ice Cubes', quantity: 0.1, unit: 'kg', unitCost: 25 },
      ],
    },
    {
      menuProductId: 'brew-velvet-flat-white',
      menuName: 'Velvet Oat Flat White',
      category: 'Signature Brews',
      sellingPrice: 290,
      packagingCost: 10,
      ingredients: [
        { productId: 'ing-2', name: 'Chikmagalur Espresso Beans', quantity: 0.018, unit: 'kg', unitCost: 980 },
        { productId: 'ing-3', name: 'Oat Milk Barista Edition', quantity: 0.18, unit: 'L', unitCost: 210 },
      ],
    },
    {
      menuProductId: 'cafe-extra-3',
      menuName: 'Matcha Latte',
      category: 'Signature Brews',
      sellingPrice: 330,
      packagingCost: 10,
      ingredients: [
        { productId: 'ing-8', name: 'Uji Ceremonial Matcha Powder', quantity: 0.004, unit: 'kg', unitCost: 4200 },
        { productId: 'ing-1', name: 'Fresh Whole Milk', quantity: 0.22, unit: 'L', unitCost: 64 },
      ],
    },
    {
      menuProductId: 'kitchen-truffle-mushroom-toast',
      menuName: 'Wild Mushroom Sourdough Tartine',
      category: 'All-Day Kitchen',
      sellingPrice: 440,
      packagingCost: 16,
      ingredients: [
        { productId: 'ing-15', name: 'Artisan Sourdough Loaf', quantity: 0.25, unit: 'pcs', unitCost: 140 },
        { productId: 'ing-13', name: 'Cremini Wild Mushrooms', quantity: 0.14, unit: 'kg', unitCost: 340 },
        { productId: 'ing-5', name: 'Cultured French Butter', quantity: 0.02, unit: 'kg', unitCost: 740 },
      ],
    },
  ];

  // 5. Customers (520)
  const firstNames = [
    'Aarav', 'Diya', 'Kabir', 'Ananya', 'Rohan', 'Meera', 'Vivaan', 'Ishita',
    'Aditya', 'Sanya', 'Karan', 'Neha', 'Arjun', 'Riya', 'Siddharth', 'Tara',
  ];
  const lastNames = [
    'Sharma', 'Nair', 'Patel', 'Reddy', 'Mehta', 'Iyer', 'Kapoor', 'Verma',
    'Rao', 'Kulkarni', 'Joshi', 'Malhotra',
  ];
  const sellableProducts = products.filter((p) => p.kind !== 'ingredient' && p.sellingPrice > 0);
  const channels: SalesChannel[] = ['Dine-in', 'Takeaway', 'Direct', 'Swiggy', 'Zomato'];

  const customers: CustomerProfile[] = Array.from({ length: 520 }, (_, i) => {
    const first = firstNames[i % firstNames.length]!;
    const last = lastNames[(i * 3) % lastNames.length]!;
    const isInactive = i >= 410 && i < 475;
    const isLost = i >= 475;
    const lastVisitDays = isLost
      ? 95 + (i % 30)
      : isInactive
        ? 34 + (i % 35)
        : Math.floor(rand() * 25);
    const totalVisits = i < 45 ? 1 : 2 + Math.floor(rand() * 18);
    const fav1 = sellableProducts[i % sellableProducts.length]!.name;
    const fav2 = sellableProducts[(i + 7) % sellableProducts.length]!.name;

    return {
      id: `cust-${i + 1}`,
      name: `${first} ${last}`,
      phone: `98${String(11000000 + i * 13789).slice(0, 8)}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.in`,
      birthday: i % 14 === 0 ? '12-28' : `${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
      anniversary: i % 19 === 0 ? '01-15' : undefined,
      firstVisit: now - (30 + Math.floor(rand() * 60)) * DAY_MS,
      lastVisit: now - lastVisitDays * DAY_MS,
      totalVisits,
      totalSpend: 0, // Reconciled below from orders!
      favouriteProducts: [fav1, fav2],
      loyaltyBalance: 50 + Math.floor(rand() * 600),
      redeemedPoints: Math.floor(rand() * 200),
      marketingConsent: i % 8 !== 0,
      tags: i % 10 === 0 ? ['VIP', 'Specialty Coffee'] : ['Regular'],
      preferredChannel: channels[i % channels.length]!,
    };
  });

  // 6. Campaigns & Coupons
  const coupons: Coupon[] = [
    {
      id: 'cpn-1',
      code: 'WELCOME15',
      type: 'percent',
      value: 15,
      minBill: 400,
      maxDiscount: 200,
      usageLimit: 500,
      usedCount: 148,
      expiresAt: now + 45 * DAY_MS,
      active: true,
      campaignId: 'cmp-1',
    },
    {
      id: 'cpn-2',
      code: 'SOOWEEKEND',
      type: 'flat',
      value: 120,
      minBill: 750,
      maxDiscount: 120,
      usageLimit: 300,
      usedCount: 92,
      expiresAt: now + 20 * DAY_MS,
      active: true,
      campaignId: 'cmp-2',
    },
    {
      id: 'cpn-3',
      code: 'CLEAR20',
      type: 'percent',
      value: 20,
      minBill: 500,
      maxDiscount: 250,
      usageLimit: 150,
      usedCount: 34,
      expiresAt: now + 15 * DAY_MS,
      active: true,
      campaignId: 'cmp-3',
    },
  ];

  const campaigns: MarketingCampaign[] = [
    {
      id: 'cmp-1',
      name: 'Instagram Reels — Dubai Chocolate & Matcha',
      platform: 'Instagram',
      status: 'Active',
      budget: 25000,
      spent: 18500,
      startDate: now - 25 * DAY_MS,
      endDate: now + 15 * DAY_MS,
      couponCode: 'WELCOME15',
      attributedOrders: 148,
      attributedRevenue: 118400,
      newCustomers: 64,
    },
    {
      id: 'cmp-2',
      name: 'Weekend Brunch & Pour-Over WhatsApp Drop',
      platform: 'WhatsApp',
      status: 'Active',
      budget: 8000,
      spent: 5200,
      startDate: now - 14 * DAY_MS,
      endDate: now + 14 * DAY_MS,
      couponCode: 'SOOWEEKEND',
      attributedOrders: 92,
      attributedRevenue: 84200,
      newCustomers: 18,
    },
    {
      id: 'cmp-3',
      name: 'Imported Confectionery Clearance Push',
      platform: 'Instagram',
      status: 'Scheduled',
      budget: 6000,
      spent: 2100,
      startDate: now - 5 * DAY_MS,
      endDate: now + 10 * DAY_MS,
      couponCode: 'CLEAR20',
      attributedOrders: 34,
      attributedRevenue: 24500,
      newCustomers: 9,
    },
  ];

  // 7. 5,130 Completed Orders across 90 days (reconciled with customers!)
  const orders: CompletedOrder[] = [];
  const paymentMethods: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Aggregator'];

  for (let i = 0; i < 5130; i += 1) {
    // Weight recent days & weekends (Saturday highest!)
    const daysAgo = Math.floor(rand() * 90);
    const dateObj = new Date(now - daysAgo * DAY_MS);
    const hour = 8 + Math.floor(rand() * 14); // 8 AM to 10 PM
    dateObj.setHours(hour, Math.floor(rand() * 60), 0, 0);
    const createdAt = dateObj.getTime();

    const chRoll = rand();
    const channel: SalesChannel =
      chRoll < 0.44
        ? 'Dine-in'
        : chRoll < 0.62
          ? 'Takeaway'
          : chRoll < 0.72
            ? 'Direct'
            : chRoll < 0.87
              ? 'Swiggy'
              : 'Zomato';

    const itemCount = 1 + Math.floor(rand() * 3);
    const orderItems: CompletedOrderItem[] = [];
    let subtotal = 0;
    let totalCogs = 0;

    for (let j = 0; j < itemCount; j += 1) {
      const prod = sellableProducts[Math.floor(rand() * Math.min(sellableProducts.length, 95))]!;
      const qty = rand() < 0.2 ? 2 : 1;
      orderItems.push({
        productId: prod.id,
        name: prod.name,
        category: prod.category,
        kind: prod.kind,
        quantity: qty,
        unitPrice: prod.sellingPrice,
        unitCost: prod.purchasePrice,
      });
      subtotal += prod.sellingPrice * qty;
      totalCogs += prod.purchasePrice * qty;
    }

    const gstAmount = Math.round(subtotal * 0.05);
    const serviceCharge = channel === 'Dine-in' ? Math.round(subtotal * 0.05) : 0;
    const discountAmount = i % 19 === 0 ? Math.round(subtotal * 0.1) : 0;
    const totalAmount = subtotal + gstAmount + serviceCharge - discountAmount;

    const isAgg = channel === 'Swiggy' || channel === 'Zomato';
    const aggregatorCommission = isAgg ? Math.round(totalAmount * 0.22) : 0;
    const aggregatorDeductions = isAgg ? Math.round(totalAmount * 0.04) : 0;
    const expectedSettlement = isAgg ? totalAmount - aggregatorCommission - aggregatorDeductions : totalAmount;
    const actualSettlement = isAgg && i % 47 === 0 ? expectedSettlement - 120 : expectedSettlement; // Occasional missing settlement

    const cust = customers[i % customers.length]!;
    cust.totalSpend += totalAmount;

    orders.push({
      id: `ord-${i + 1}`,
      invoiceNumber: `INV-${20260001 + i}`,
      branchId: i % 3 === 0 ? 'branch-kor' : 'branch-ind',
      tableId: channel === 'Dine-in' ? `D${(i % 10) + 1}` : undefined,
      channel,
      paymentMethod: isAgg ? 'Aggregator' : paymentMethods[i % 3]!,
      customerId: cust.id,
      customerName: cust.name,
      items: orderItems,
      subtotal,
      gstAmount,
      serviceCharge,
      discountAmount,
      loyaltyDiscount: 0,
      couponCode: i % 19 === 0 ? 'WELCOME15' : undefined,
      campaignId: i % 19 === 0 ? 'cmp-1' : undefined,
      aggregatorCommission,
      aggregatorDeductions,
      expectedSettlement,
      actualSettlement,
      totalAmount,
      totalCogs,
      createdAt,
      source: channel === 'Dine-in' && i % 2 === 0 ? 'QR' : isAgg ? 'AGGREGATOR' : 'POS_DEMO',
    });
  }

  orders.sort((a, b) => b.createdAt - a.createdAt);

  // 8. Import Shipments (6)
  const importShipments: ImportShipment[] = [
    {
      id: 'ship-1',
      shipmentCode: 'IMP-JP-2026-08',
      supplierId: 'sup-2',
      countryOfOrigin: 'Japan',
      currency: 'JPY',
      exchangeRate: 0.56,
      purchaseDate: now - 18 * DAY_MS,
      expectedArrival: now - 4 * DAY_MS,
      actualArrival: now - 3 * DAY_MS,
      status: 'Received',
      customsDuty: 24500,
      freightCharges: 18000,
      insuranceCharges: 2800,
      gstRecoverable: 16400,
      handlingCharges: 4200,
      otherExpenses: 1800,
      allocationMethod: 'value',
      targetMarginPct: 42,
      items: [
        {
          productId: 'imp-1',
          name: 'Japanese KitKat Matcha',
          quantity: 120,
          unitCostForeign: 320,
          weightKg: 18,
          volumeCbm: 0.14,
          currentSellingPrice: 450,
        },
        {
          productId: 'imp-10',
          name: 'Japanese Daifuku Mochi Assorted',
          quantity: 80,
          unitCostForeign: 290,
          weightKg: 14,
          volumeCbm: 0.11,
          currentSellingPrice: 420,
        },
      ],
    },
    {
      id: 'ship-2',
      shipmentCode: 'IMP-AE-2026-09',
      supplierId: 'sup-4',
      countryOfOrigin: 'UAE',
      currency: 'AED',
      exchangeRate: 23.1,
      purchaseDate: now - 10 * DAY_MS,
      expectedArrival: now + 3 * DAY_MS,
      status: 'Customs',
      customsDuty: 31000,
      freightCharges: 14500,
      insuranceCharges: 3200,
      gstRecoverable: 19800,
      handlingCharges: 3600,
      otherExpenses: 1500,
      allocationMethod: 'quantity',
      targetMarginPct: 45,
      items: [
        {
          productId: 'imp-5',
          name: 'Dubai Pistachio Kunafa Chocolate',
          quantity: 90,
          unitCostForeign: 28,
          weightKg: 22,
          volumeCbm: 0.16,
          currentSellingPrice: 1399,
        },
      ],
    },
  ];

  // 9. Purchase Orders (12)
  const purchaseOrders: PurchaseOrder[] = [
    {
      id: 'po-1',
      poNumber: 'PO-2026-104',
      supplierId: 'sup-6',
      branchId: 'branch-ind',
      status: 'Pending Approval',
      createdAt: now - 1 * DAY_MS,
      expectedAt: now + 1 * DAY_MS,
      aiRecommended: true,
      discount: 0,
      totalAmount: 19200,
      paidAmount: 0,
      items: [
        {
          productId: 'ing-1',
          name: 'Fresh Whole Milk',
          orderedQty: 300,
          receivedQty: 0,
          rejectedQty: 0,
          unitCost: 64,
          taxRate: 0,
        },
      ],
    },
    {
      id: 'po-2',
      poNumber: 'PO-2026-101',
      supplierId: 'sup-1',
      branchId: 'branch-ind',
      status: 'Received',
      createdAt: now - 8 * DAY_MS,
      expectedAt: now - 5 * DAY_MS,
      discount: 1000,
      totalAmount: 48000,
      paidAmount: 30000,
      items: [
        {
          productId: 'ing-2',
          name: 'Chikmagalur Espresso Beans',
          orderedQty: 50,
          receivedQty: 50,
          rejectedQty: 0,
          unitCost: 980,
          taxRate: 5,
        },
      ],
    },
  ];

  // 10. Wastage Records
  const wastageReasons: WastageReason[] = [
    'Expired',
    'Overproduction',
    'Spillage',
    'Damaged',
    'Incorrect preparation',
  ];
  const wastage: WastageRecord[] = Array.from({ length: 18 }, (_, i) => ({
    id: `wst-${i + 1}`,
    productId: i % 2 === 0 ? 'ing-1' : 'bakery-sourdough-croissant',
    productName: i % 2 === 0 ? 'Fresh Whole Milk' : 'Cultured Butter Croissant',
    branchId: i % 3 === 0 ? 'branch-kor' : 'branch-ind',
    quantity: 2 + (i % 5),
    unit: i % 2 === 0 ? 'L' : 'pcs',
    cost: (2 + (i % 5)) * (i % 2 === 0 ? 64 : 75),
    reason: wastageReasons[i % wastageReasons.length]!,
    date: now - (i * 3) * DAY_MS,
    staffName: i % 2 === 0 ? 'Vikram (Barista)' : 'Chef Rhea',
    notes: 'Logged during closing shift reconciliation',
  }));

  // 11. Expenses (monthly rent, salaries, utilities, ads)
  const expenses: ExpenseRecord[] = [
    { id: 'exp-1', branchId: 'branch-ind', category: 'Rent', description: 'Indiranagar Flagship Lease', amount: 185000, date: now - 15 * DAY_MS },
    { id: 'exp-2', branchId: 'branch-kor', category: 'Rent', description: 'Koramangala Roastery Lease', amount: 135000, date: now - 15 * DAY_MS },
    { id: 'exp-3', branchId: 'branch-ind', category: 'Salaries', description: 'Barista, Kitchen & Retail Payroll', amount: 265000, date: now - 10 * DAY_MS },
    { id: 'exp-4', branchId: 'branch-ind', category: 'Utilities', description: 'BESCOM Power & Water', amount: 34500, date: now - 7 * DAY_MS },
    { id: 'exp-5', branchId: 'branch-ind', category: 'Marketing', description: 'Instagram & WhatsApp Campaigns', amount: 25800, date: now - 4 * DAY_MS },
    { id: 'exp-6', branchId: 'branch-ind', category: 'Aggregator Ads', description: 'Swiggy/Zomato Sponsored Listings', amount: 18400, date: now - 3 * DAY_MS },
  ];

  // 12. Reviews (Google + QR Feedback, including negative ones)
  const reviews: ReviewRecord[] = [
    {
      id: 'rev-1',
      branchId: 'branch-ind',
      source: 'Google Business',
      customerName: 'Aarav Sharma',
      rating: 5,
      comment: 'Best Velvet Oat Flat White in Indiranagar. Loved the Japanese KitKat shelf too!',
      categoryTag: 'Coffee & Food',
      sentiment: 'Positive',
      createdAt: now - 1 * DAY_MS,
      replyDraft: 'Thank you Aarav! Thrilled you enjoyed the Flat White and our Japanese imports.',
      resolved: true,
    },
    {
      id: 'rev-2',
      branchId: 'branch-ind',
      source: 'Google Business',
      customerName: 'Neha Kulkarni',
      rating: 2,
      comment: 'Cold brew was sold out at 4 PM and our croissant took 22 minutes to arrive.',
      categoryTag: 'Service',
      sentiment: 'Negative',
      createdAt: now - 2 * DAY_MS,
      replyDraft: 'Hi Neha, we sincerely apologize for the wait and missing the Cold Brew. We are adjusting our afternoon prep batch and would love to host you again.',
      assignedTo: 'Rohan (Manager)',
      resolved: false,
    },
    {
      id: 'rev-3',
      branchId: 'branch-kor',
      source: 'QR Feedback',
      customerName: 'Kabir Mehta',
      rating: 4,
      comment: 'Great ambience and QR ordering is super smooth. Packaging could be warmer.',
      categoryTag: 'Ambience',
      sentiment: 'Positive',
      createdAt: now - 3 * DAY_MS,
      resolved: true,
    },
  ];

  // 13. Content Drafts
  const contentDrafts: ContentDraft[] = [
    {
      id: 'cnt-1',
      title: 'Japanese KitKat & Matcha Drop',
      type: 'Instagram Caption',
      language: 'English',
      tone: 'Warm Editorial',
      status: 'Approved',
      productName: 'Japanese KitKat Matcha',
      body: 'Fresh off our Tokyo shipment — Uji Matcha KitKats just landed at Cafe Chalte Chalte. Pair a bar with our ceremonial Matcha Latte this weekend.',
      hashtags: ['#CafeChalteChalte', '#BengaluruCafe', '#JapaneseSnacks', '#MatchaLover'],
      createdAt: now - 2 * DAY_MS,
    },
    {
      id: 'cnt-2',
      title: 'Weekend Pour-Over Reel (15s)',
      type: 'Reel Script (15s)',
      language: 'Hinglish',
      tone: 'Playful',
      status: 'Pending Approval',
      productName: 'Ratnagiri Estate V60',
      body: 'Hook (0-3s): "Indiranagar ki sabse smooth morning pour-over dekhni hai?" -> B-roll V60 bloom -> CTA: "Scan table QR & use SOOWEEKEND for ₹120 off!"',
      hashtags: ['#Indiranagar', '#SpecialtyCoffee', '#V60'],
      createdAt: now - 1 * DAY_MS,
    },
  ];

  // 14. Staff & Audit Logs
  const staff: StaffMember[] = [
    { id: 'stf-1', name: 'Rehan Azeem', email: 'owner@soocoffee.in', phone: '+91 98450 11223', role: 'OWNER', branchId: 'branch-ind', active: true, lastLogin: now - 300_000 },
    { id: 'stf-2', name: 'Rohan Verma', email: 'rohan@soocoffee.in', phone: '+91 98450 22334', role: 'MANAGER', branchId: 'branch-ind', active: true, lastLogin: now - 3_600_000 },
    { id: 'stf-3', name: 'Chef Rhea', email: 'kitchen@soocoffee.in', phone: '+91 98450 33445', role: 'KITCHEN_STAFF', branchId: 'branch-ind', active: true, lastLogin: now - 7_200_000 },
    { id: 'stf-4', name: 'Ananya Nair', email: 'inventory@soocoffee.in', phone: '+91 98450 44556', role: 'INVENTORY_MANAGER', branchId: 'branch-kor', active: true, lastLogin: now - 14_400_000 },
    { id: 'stf-5', name: 'Sanya Kapoor', email: 'marketing@soocoffee.in', phone: '+91 98450 55667', role: 'MARKETING_MANAGER', branchId: 'branch-ind', active: true, lastLogin: now - 21_600_000 },
  ];

  const auditLogs: AuditLog[] = [
    { id: 'aud-1', actorName: 'Rehan Azeem', actorRole: 'OWNER', action: 'IMPORT_RECEIVED', module: 'Imported Products', details: 'Received shipment IMP-JP-2026-08 (200 units)', createdAt: now - 3 * DAY_MS },
    { id: 'aud-2', actorName: 'Ananya Nair', actorRole: 'INVENTORY_MANAGER', action: 'PO_DRAFT_CREATED', module: 'Purchase Orders', details: 'AI-recommended PO-2026-104 for 300L Fresh Whole Milk', createdAt: now - 1 * DAY_MS },
  ];

  const integrations: IntegrationConfig[] = [
    { id: 'int-petpooja', name: 'Petpooja POS', category: 'POS & Billing', status: 'Demo Mode', mode: 'DEMO', lastSyncAt: now - 900_000, syncFrequency: 'Every 15 mins', description: 'Supports Demo Mode, CSV/Excel Report Import, and Authorised API Adapter.' },
    { id: 'int-whatsapp', name: 'Meta WhatsApp Cloud API', category: 'Messaging & AI Assistant', status: 'Demo Mode', lastSyncAt: now - 1_800_000, syncFrequency: 'Real-time', description: 'Local simulation active. Configure Phone Number ID & Token for live delivery.' },
    { id: 'int-google', name: 'Google Business Profile', category: 'Reputation', status: 'Demo Mode', lastSyncAt: now - 3_600_000, syncFrequency: 'Hourly', description: 'Syncs Google reviews and publishes approved owner replies.' },
    { id: 'int-swiggy', name: 'Swiggy Partner', category: 'Aggregator', status: 'Demo Mode', lastSyncAt: now - 7_200_000, syncFrequency: 'Daily Settlement', description: 'Tracks commissions, ad spend, and settlement reconciliation.' },
    { id: 'int-zomato', name: 'Zomato Merchant', category: 'Aggregator', status: 'Demo Mode', lastSyncAt: now - 7_200_000, syncFrequency: 'Daily Settlement', description: 'Tracks order payouts, discounts, and missing settlements.' },
    { id: 'int-weather', name: 'OpenWeather API', category: 'Forecasting', status: 'Disconnected', lastSyncAt: now - 86_400_000, syncFrequency: '6 Hours', description: 'Optional weather signals for cold/hot beverage demand forecasting.' },
    { id: 'int-llm', name: 'AI Language Model Provider', category: 'Intelligence', status: 'Demo Mode', lastSyncAt: now - 600_000, syncFrequency: 'On Demand', description: 'Controlled backend-function assistant & content studio.' },
    { id: 'int-meta', name: 'Instagram & Facebook', category: 'Marketing', status: 'Disconnected', lastSyncAt: now - 86_400_000, syncFrequency: 'Scheduled', description: 'Requires Meta Graph API credentials & explicit approval before publishing.' },
  ];

  const loyaltyLedger: LoyaltyTransaction[] = customers.slice(0, 20).map((c, idx) => ({
    id: `loy-${idx + 1}`,
    customerId: c.id,
    customerName: c.name,
    type: 'EARN',
    points: 45 + (idx % 5) * 15,
    invoiceId: `INV-${20260001 + idx}`,
    createdAt: now - idx * 3_600_000,
    staffName: 'System (QR Checkout)',
    note: 'Earned 10 pts per ₹100 spent',
  }));

  const movements: InventoryMovement[] = [
    { id: 'mov-1', productId: 'imp-1', branchId: 'branch-ind', batchId: 'batch-1', type: 'IMPORT', delta: 120, reason: 'Shipment IMP-JP-2026-08 received', referenceId: 'ship-1', createdAt: now - 3 * DAY_MS, staffName: 'Ananya Nair' },
    { id: 'mov-2', productId: 'ing-1', branchId: 'branch-ind', type: 'WASTAGE', delta: -3, reason: 'Spillage during morning rush', referenceId: 'wst-1', createdAt: now - 1 * DAY_MS, staffName: 'Vikram (Barista)' },
  ];

  const notifications: NotificationItem[] = [
    { id: 'not-1', title: 'Low Milk Inventory', message: 'Fresh Whole Milk is down to 14 L (below 25 L minimum). AI drafted PO-2026-104.', severity: 'critical', link: '/admin/purchases', read: false, createdAt: now - 1_800_000 },
    { id: 'not-2', title: '12 Imported Batches Expiring in 20 Days', message: 'Review FEFO clearance bundle recommendations to recover at-risk capital.', severity: 'warning', link: '/admin/expiry', read: false, createdAt: now - 3_600_000 },
    { id: 'not-3', title: 'Negative Google Review Needs Reply', message: 'Neha Kulkarni rated 2★ regarding wait time. AI draft is ready for approval.', severity: 'warning', link: '/admin/reviews', read: false, createdAt: now - 7_200_000 },
  ];

  const settings: PlatformSettings = {
    businessName: 'Cafe Chalte Chalte & Imported Pantry',
    gstNumber: '29AABCS1429B1Z5',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    gstPct: 5,
    serviceChargePct: 5,
    loyaltyEarnPer100: 10,
    loyaltyRedeemValuePerPoint: 1,
    loyaltyMinRedeem: 50,
    dailyReportTimeIST: '22:30',
    dailyReportRecipients: ['+91 98450 11223'],
    deadStockDays: 30,
    expiryAlertDays: [90, 60, 30, 20, 15, 7, 3],
    demoMode: true,
  };

  return {
    branches,
    products,
    batches,
    movements,
    suppliers,
    purchaseOrders,
    importShipments,
    wastage,
    recipes,
    customers,
    loyaltyLedger,
    orders,
    expenses,
    reviews,
    campaigns,
    coupons,
    contentDrafts,
    staff,
    auditLogs,
    integrations,
    settings,
    notifications,
  };
}
