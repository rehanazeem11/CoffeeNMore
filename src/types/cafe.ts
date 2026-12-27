export const VALID_TABLES = [
  'D1',
  'D2',
  'D3',
  'D4',
  'D5',
  'D6',
  'D7',
  'D8',
  'D9',
  'D10',
] as const;

export type TableId = (typeof VALID_TABLES)[number];

export type DietaryType = 'veg' | 'egg' | 'non-veg';

export type MenuCategory =
  | 'Signature Brews'
  | 'Cold & Pour-Over'
  | 'Artisanal Bakery'
  | 'All-Day Kitchen'
  | 'Desserts';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: MenuCategory;
  dietary: DietaryType;
  image: string;
  isSignature?: boolean;
  inStock: boolean;
  prepMinutes: number;
  notes?: string;
}

export interface CartItem {
  itemId: string;
  name: string;
  price: number;
  dietary: DietaryType;
  quantity: number;
}

export type KOTStatus = 'Placed' | 'Preparing' | 'Ready' | 'Served';

export interface KOTOrder {
  id: string;
  kotNumber: number;
  tableId: TableId;
  customerName: string;
  customerPhone: string;
  items: CartItem[];
  status: KOTStatus;
  createdAt: number;
  updatedAt: number;
}

export interface CustomerIdentity {
  name: string;
  phone: string;
  verifiedAt: number;
}

export interface TableSession {
  identity: CustomerIdentity | null;
  cart: CartItem[];
  orders: KOTOrder[];
}
