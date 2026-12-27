export type RoleName =
  | 'SUPER_ADMIN'
  | 'OWNER'
  | 'MANAGER'
  | 'CASHIER'
  | 'KITCHEN_STAFF'
  | 'INVENTORY_MANAGER'
  | 'MARKETING_MANAGER';

export type SalesChannel =
  | 'Dine-in'
  | 'Takeaway'
  | 'Direct'
  | 'Swiggy'
  | 'Zomato';

export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Aggregator';

export type MeasurementUnit =
  | 'kg'
  | 'g'
  | 'L'
  | 'ml'
  | 'pcs'
  | 'boxes'
  | 'packets'
  | 'cartons';

export type ProductKind = 'cafe' | 'imported' | 'ingredient';

export interface Branch {
  id: string;
  name: string;
  city: string;
  address: string;
  isDefault?: boolean;
}

export interface InventoryProduct {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  kind: ProductKind;
  category: string;
  brand: string;
  supplierId: string;
  countryOfOrigin: string;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  taxRate: number;
  currentStock: number;
  reservedStock: number;
  minStock: number;
  reorderLevel: number;
  unit: MeasurementUnit;
  storageLocation: string;
  status: 'Active' | 'Archived';
  lastSoldAt: number;
  dietary?: 'veg' | 'egg' | 'non-veg';
  image?: string;
}

export interface InventoryBatch {
  id: string;
  productId: string;
  branchId: string;
  batchNumber: string;
  supplierId: string;
  purchaseCost: number;
  manufacturedAt: number;
  expiryAt: number;
  initialQty: number;
  remainingQty: number;
  storageLocation: string;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  branchId: string;
  batchId?: string;
  type: 'SALE' | 'PURCHASE' | 'ADJUSTMENT' | 'WASTAGE' | 'TRANSFER' | 'IMPORT';
  delta: number;
  reason: string;
  referenceId: string;
  createdAt: number;
  staffName: string;
}

export type AllocationMethod =
  | 'quantity'
  | 'value'
  | 'weight'
  | 'volume'
  | 'manual';

export interface ImportShipmentItem {
  productId: string;
  name: string;
  quantity: number;
  unitCostForeign: number;
  weightKg: number;
  volumeCbm: number;
  currentSellingPrice: number;
}

export interface ImportShipment {
  id: string;
  shipmentCode: string;
  supplierId: string;
  countryOfOrigin: string;
  currency: 'USD' | 'JPY' | 'EUR' | 'AED' | 'KRW';
  exchangeRate: number;
  purchaseDate: number;
  expectedArrival: number;
  actualArrival?: number;
  status: 'In Transit' | 'Customs' | 'Received';
  customsDuty: number;
  freightCharges: number;
  insuranceCharges: number;
  gstRecoverable: number;
  handlingCharges: number;
  otherExpenses: number;
  allocationMethod: AllocationMethod;
  targetMarginPct: number;
  items: ImportShipmentItem[];
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  gstin: string;
  paymentTerms: string;
  outstandingBalance: number;
  avgDeliveryDays: number;
  rating: number;
  categories: string[];
}

export type POStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Sent'
  | 'Partially Received'
  | 'Received'
  | 'Cancelled'
  | 'Closed';

export interface PurchaseOrderItem {
  productId: string;
  name: string;
  orderedQty: number;
  receivedQty: number;
  rejectedQty: number;
  unitCost: number;
  taxRate: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  branchId: string;
  status: POStatus;
  createdAt: number;
  expectedAt: number;
  items: PurchaseOrderItem[];
  discount: number;
  totalAmount: number;
  paidAmount: number;
  aiRecommended?: boolean;
}

export type WastageReason =
  | 'Expired'
  | 'Damaged'
  | 'Overproduction'
  | 'Spillage'
  | 'Incorrect preparation'
  | 'Customer return'
  | 'Storage issue'
  | 'Other';

export interface WastageRecord {
  id: string;
  productId: string;
  productName: string;
  batchId?: string;
  branchId: string;
  quantity: number;
  unit: MeasurementUnit;
  cost: number;
  reason: WastageReason;
  date: number;
  staffName: string;
  notes?: string;
}

export interface RecipeIngredient {
  productId: string;
  name: string;
  quantity: number;
  unit: MeasurementUnit;
  unitCost: number;
}

export interface Recipe {
  menuProductId: string;
  menuName: string;
  category: string;
  sellingPrice: number;
  packagingCost: number;
  ingredients: RecipeIngredient[];
}

export type CustomerSegment =
  | 'New'
  | 'Regular'
  | 'Loyal'
  | 'VIP'
  | 'High-Spending'
  | 'Inactive'
  | 'At-Risk'
  | 'Lost'
  | 'Birthday'
  | 'Frequent Delivery';

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  birthday?: string;
  anniversary?: string;
  firstVisit: number;
  lastVisit: number;
  totalVisits: number;
  totalSpend: number;
  favouriteProducts: string[];
  loyaltyBalance: number;
  redeemedPoints: number;
  marketingConsent: boolean;
  tags: string[];
  notes?: string;
  preferredChannel: SalesChannel;
}

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  customerName: string;
  type: 'EARN' | 'REDEEM' | 'EXPIRE' | 'ADJUST' | 'REVERSE';
  points: number;
  invoiceId: string;
  createdAt: number;
  staffName: string;
  note: string;
}

export interface CompletedOrderItem {
  productId: string;
  name: string;
  category: string;
  kind: ProductKind;
  quantity: number;
  unitPrice: number;
  unitCost: number;
}

export interface CompletedOrder {
  id: string;
  invoiceNumber: string;
  branchId: string;
  tableId?: string;
  channel: SalesChannel;
  paymentMethod: PaymentMethod;
  customerId?: string;
  customerName?: string;
  items: CompletedOrderItem[];
  subtotal: number;
  gstAmount: number;
  serviceCharge: number;
  discountAmount: number;
  loyaltyDiscount: number;
  couponCode?: string;
  campaignId?: string;
  aggregatorCommission: number;
  aggregatorDeductions: number;
  expectedSettlement: number;
  actualSettlement: number;
  totalAmount: number;
  totalCogs: number;
  createdAt: number;
  source: 'QR' | 'POS_DEMO' | 'PETPOOJA_IMPORT' | 'AGGREGATOR';
}

export interface ExpenseRecord {
  id: string;
  branchId: string;
  category:
    | 'Rent'
    | 'Utilities'
    | 'Salaries'
    | 'Marketing'
    | 'Packaging'
    | 'Maintenance'
    | 'Aggregator Ads';
  description: string;
  amount: number;
  date: number;
}

export interface ReviewRecord {
  id: string;
  branchId: string;
  source: 'Google Business' | 'QR Feedback' | 'Direct';
  customerName: string;
  rating: number;
  comment: string;
  categoryTag: 'Coffee & Food' | 'Service' | 'Ambience' | 'Pricing' | 'Packaging';
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  createdAt: number;
  replyDraft?: string;
  replyPublished?: string;
  assignedTo?: string;
  resolved: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minBill: number;
  maxDiscount: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: number;
  active: boolean;
  campaignId?: string;
}

export interface MarketingCampaign {
  id: string;
  name: string;
  platform:
    | 'Instagram'
    | 'Facebook'
    | 'WhatsApp'
    | 'Google Ads'
    | 'Influencer'
    | 'Offline';
  status: 'Active' | 'Scheduled' | 'Completed' | 'Paused';
  budget: number;
  spent: number;
  startDate: number;
  endDate: number;
  couponCode?: string;
  attributedOrders: number;
  attributedRevenue: number;
  newCustomers: number;
}

export interface ContentDraft {
  id: string;
  title: string;
  type:
    | 'Instagram Caption'
    | 'Reel Script (15s)'
    | 'Reel Script (30s)'
    | 'WhatsApp Promo'
    | 'Story Sequence'
    | 'Festival Campaign';
  language: 'English' | 'Hindi' | 'Hinglish';
  tone: 'Warm Editorial' | 'Playful' | 'Urgent Offer';
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Scheduled' | 'Published';
  productName: string;
  body: string;
  hashtags: string[];
  scheduledFor?: number;
  createdAt: number;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: RoleName;
  branchId: string;
  active: boolean;
  lastLogin: number;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: RoleName;
  action: string;
  module: string;
  details: string;
  createdAt: number;
}

export interface IntegrationConfig {
  id: string;
  name: string;
  category: string;
  status: 'Demo Mode' | 'Connected' | 'Disconnected' | 'Error';
  mode?: 'DEMO' | 'REPORT_IMPORT' | 'API';
  lastSyncAt: number;
  syncFrequency: string;
  description: string;
}

export interface PlatformSettings {
  businessName: string;
  gstNumber: string;
  currency: 'INR';
  timezone: 'Asia/Kolkata';
  gstPct: number;
  serviceChargePct: number;
  loyaltyEarnPer100: number;
  loyaltyRedeemValuePerPoint: number;
  loyaltyMinRedeem: number;
  dailyReportTimeIST: string;
  dailyReportRecipients: string[];
  deadStockDays: number;
  expiryAlertDays: number[];
  demoMode: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  link: string;
  read: boolean;
  createdAt: number;
}
