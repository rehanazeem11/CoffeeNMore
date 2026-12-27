import { create } from 'zustand';
import { generateDemoDataset, type DemoDataset } from '../data/demoGenerator';
import type {
  AuditLog,
  CompletedOrder,
  ContentDraft,
  Coupon,
  CustomerProfile,
  InventoryProduct,
  MarketingCampaign,
  PaymentMethod,
  PlatformSettings,
  PurchaseOrder,
  ReviewRecord,
  RoleName,
  WastageRecord,
} from '../types/platform';

export type DateRangeKey =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'month'
  | 'last_month'
  | 'year';

interface PlatformStore extends DemoDataset {
  isAuthenticated: boolean;
  currentRole: RoleName;
  currentUserName: string;
  selectedBranchId: string; // 'ALL' or branch id
  dateRange: DateRangeKey;
  darkMode: boolean;

  setRole: (role: RoleName, name?: string) => void;
  loginDemo: (role?: RoleName) => void;
  logout: () => void;
  setBranch: (branchId: string) => void;
  setDateRange: (range: DateRangeKey) => void;
  toggleDarkMode: () => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;

  // Transactional QR -> Platform bridge
  recordQrCheckout: (payload: {
    invoiceId: string;
    tableId: string;
    customerName: string;
    customerPhone: string;
    items: Array<{
      productId: string;
      name: string;
      price: number;
      quantity: number;
    }>;
    paymentMethod: PaymentMethod;
    couponCode?: string;
    redeemPoints?: number;
  }) => { order: CompletedOrder; pointsEarned: number };

  submitQrFeedback: (payload: {
    customerName: string;
    rating: number;
    comment: string;
    categoryTag: ReviewRecord['categoryTag'];
  }) => void;

  // Inventory & Operations
  adjustStock: (productId: string, delta: number, reason: string) => void;
  addProduct: (product: Omit<InventoryProduct, 'id' | 'lastSoldAt'>) => void;
  logWastage: (record: Omit<WastageRecord, 'id'>) => void;

  // Purchasing & Imports
  approvePurchaseOrder: (poId: string) => void;
  receivePurchaseOrder: (poId: string) => void;
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber'>) => void;

  // Reviews, Marketing, Content & Settings
  publishReviewReply: (reviewId: string, reply: string) => void;
  createCampaign: (campaign: Omit<MarketingCampaign, 'id'>) => void;
  createCoupon: (coupon: Omit<Coupon, 'id' | 'usedCount'>) => void;
  addContentDraft: (draft: Omit<ContentDraft, 'id' | 'createdAt'>) => void;
  updateContentStatus: (id: string, status: ContentDraft['status']) => void;
  updateSettings: (partial: Partial<PlatformSettings>) => void;
  setIntegrationMode: (
    id: string,
    status: DemoDataset['integrations'][number]['status'],
  ) => void;
  addAuditLog: (action: string, module: string, details: string) => void;
}

const initialData = generateDemoDataset();

export const usePlatformStore = create<PlatformStore>()((set, get) => ({
  ...initialData,
  isAuthenticated: true,
  currentRole: 'OWNER',
  currentUserName: 'Rehan Azeem',
  selectedBranchId: 'ALL',
  dateRange: '30d',
  darkMode: false,

  setRole: (role, name) =>
    set({
      currentRole: role,
      currentUserName:
        name ??
        get().staff.find((s) => s.role === role)?.name ??
        'Cafe Chalte Chalte Staff',
    }),

  loginDemo: (role = 'OWNER') =>
    set({
      isAuthenticated: true,
      currentRole: role,
      currentUserName:
        get().staff.find((s) => s.role === role)?.name ?? 'Rehan Azeem',
    }),

  logout: () => set({ isAuthenticated: false }),

  setBranch: (selectedBranchId) => set({ selectedBranchId }),
  setDateRange: (dateRange) => set({ dateRange }),
  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),

  markNotificationRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    })),

  markAllNotificationsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    })),

  resetDemoData: () => {
    const fresh = generateDemoDataset(Date.now());
    set({
      ...fresh,
      selectedBranchId: 'ALL',
      dateRange: '30d',
    });
  },

  recordQrCheckout: (payload) => {
    const state = get();
    // Idempotency guard: prevent duplicate deductions/rewards for same invoice
    const existingOrder = state.orders.find(
      (o) => o.invoiceNumber === payload.invoiceId,
    );
    if (existingOrder) {
      return { order: existingOrder, pointsEarned: 0 };
    }

    const now = Date.now();
    const subtotal = payload.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const gstAmount = Math.round(
      subtotal * (state.settings.gstPct / 100),
    );
    const serviceCharge = Math.round(
      subtotal * (state.settings.serviceChargePct / 100),
    );

    // Validate coupon
    let discountAmount = 0;
    let appliedCoupon: string | undefined;
    if (payload.couponCode) {
      const cpn = state.coupons.find(
        (c) =>
          c.code.toUpperCase() === payload.couponCode!.trim().toUpperCase() &&
          c.active &&
          c.expiresAt > now &&
          c.usedCount < c.usageLimit &&
          subtotal >= c.minBill,
      );
      if (cpn) {
        appliedCoupon = cpn.code;
        discountAmount =
          cpn.type === 'percent'
            ? Math.min(
                Math.round((subtotal * cpn.value) / 100),
                cpn.maxDiscount,
              )
            : Math.min(cpn.value, cpn.maxDiscount);
      }
    }

    // Find or create customer
    const cleanPhone = payload.customerPhone.replace(/\D/g, '').slice(-10);
    let customer = state.customers.find((c) => c.phone === cleanPhone);
    const redeemPts = Math.max(0, payload.redeemPoints ?? 0);
    const maxRedeemable = customer ? customer.loyaltyBalance : 0;
    const actualRedeemPts = Math.min(redeemPts, maxRedeemable);
    const loyaltyDiscount =
      actualRedeemPts * state.settings.loyaltyRedeemValuePerPoint;

    const totalAmount = Math.max(
      0,
      subtotal + gstAmount + serviceCharge - discountAmount - loyaltyDiscount,
    );
    const pointsEarned = Math.floor(
      (Math.max(0, subtotal - discountAmount - loyaltyDiscount) / 100) *
        state.settings.loyaltyEarnPer100,
    );

    let totalCogs = 0;
    const orderItems = payload.items.map((i) => {
      const prod = state.products.find((p) => p.id === i.productId);
      const unitCost = prod?.purchasePrice ?? Math.round(i.price * 0.32);
      totalCogs += unitCost * i.quantity;
      return {
        productId: i.productId,
        name: i.name,
        category: prod?.category ?? 'Signature Brews',
        kind: prod?.kind ?? ('cafe' as const),
        quantity: i.quantity,
        unitPrice: i.price,
        unitCost,
      };
    });

    const newCustomerId = customer?.id ?? `cust-qr-${now}`;
    const updatedCustomers: CustomerProfile[] = customer
      ? state.customers.map((c) =>
          c.id === customer!.id
            ? {
                ...c,
                lastVisit: now,
                totalVisits: c.totalVisits + 1,
                totalSpend: c.totalSpend + totalAmount,
                loyaltyBalance:
                  c.loyaltyBalance - actualRedeemPts + pointsEarned,
                redeemedPoints: c.redeemedPoints + actualRedeemPts,
              }
            : c,
        )
      : [
          {
            id: newCustomerId,
            name: payload.customerName,
            phone: cleanPhone,
            email: '',
            firstVisit: now,
            lastVisit: now,
            totalVisits: 1,
            totalSpend: totalAmount,
            favouriteProducts: payload.items.map((i) => i.name).slice(0, 2),
            loyaltyBalance: pointsEarned,
            redeemedPoints: 0,
            marketingConsent: true,
            tags: ['QR Guest', 'New'],
            preferredChannel: 'Dine-in',
          },
          ...state.customers,
        ];

    const newOrder: CompletedOrder = {
      id: `ord-qr-${now}`,
      invoiceNumber: payload.invoiceId,
      branchId: 'branch-ind',
      tableId: payload.tableId,
      channel: 'Dine-in',
      paymentMethod: payload.paymentMethod,
      customerId: newCustomerId,
      customerName: payload.customerName,
      items: orderItems,
      subtotal,
      gstAmount,
      serviceCharge,
      discountAmount,
      loyaltyDiscount,
      couponCode: appliedCoupon,
      aggregatorCommission: 0,
      aggregatorDeductions: 0,
      expectedSettlement: totalAmount,
      actualSettlement: totalAmount,
      totalAmount,
      totalCogs,
      createdAt: now,
      source: 'QR',
    };

    // Deduct stock once & log movements
    const newMovements = [...state.movements];
    const updatedProducts = state.products.map((p) => {
      const sold = payload.items.find((i) => i.productId === p.id);
      if (!sold) return p;
      newMovements.unshift({
        id: `mov-${now}-${p.id}`,
        productId: p.id,
        branchId: 'branch-ind',
        type: 'SALE',
        delta: -sold.quantity,
        reason: `QR Order ${payload.invoiceId} (Table ${payload.tableId})`,
        referenceId: newOrder.id,
        createdAt: now,
        staffName: 'System (QR Checkout)',
      });
      return {
        ...p,
        currentStock: Math.max(0, p.currentStock - sold.quantity),
        lastSoldAt: now,
      };
    });

    const newLedger = [...state.loyaltyLedger];
    if (pointsEarned > 0) {
      newLedger.unshift({
        id: `loy-earn-${now}`,
        customerId: newCustomerId,
        customerName: payload.customerName,
        type: 'EARN',
        points: pointsEarned,
        invoiceId: payload.invoiceId,
        createdAt: now,
        staffName: 'System (QR Checkout)',
        note: `Earned on Table ${payload.tableId} bill`,
      });
    }
    if (actualRedeemPts > 0) {
      newLedger.unshift({
        id: `loy-red-${now}`,
        customerId: newCustomerId,
        customerName: payload.customerName,
        type: 'REDEEM',
        points: -actualRedeemPts,
        invoiceId: payload.invoiceId,
        createdAt: now,
        staffName: 'System (QR Checkout)',
        note: `Redeemed ₹${loyaltyDiscount} on Table ${payload.tableId}`,
      });
    }

    const updatedCoupons = appliedCoupon
      ? state.coupons.map((c) =>
          c.code === appliedCoupon ? { ...c, usedCount: c.usedCount + 1 } : c,
        )
      : state.coupons;

    set({
      orders: [newOrder, ...state.orders],
      customers: updatedCustomers,
      products: updatedProducts,
      movements: newMovements,
      loyaltyLedger: newLedger,
      coupons: updatedCoupons,
    });

    return { order: newOrder, pointsEarned };
  },

  submitQrFeedback: (payload) => {
    const now = Date.now();
    const sentiment: ReviewRecord['sentiment'] =
      payload.rating >= 4
        ? 'Positive'
        : payload.rating === 3
          ? 'Neutral'
          : 'Negative';
    const newReview: ReviewRecord = {
      id: `rev-qr-${now}`,
      branchId: 'branch-ind',
      source: 'QR Feedback',
      customerName: payload.customerName,
      rating: payload.rating,
      comment: payload.comment || 'Submitted post-billing rating.',
      categoryTag: payload.categoryTag,
      sentiment,
      createdAt: now,
      resolved: sentiment !== 'Negative',
    };

    set((s) => ({
      reviews: [newReview, ...s.reviews],
      notifications:
        sentiment === 'Negative'
          ? [
              {
                id: `not-rev-${now}`,
                title: `Negative QR Feedback (${payload.rating}★)`,
                message: `${payload.customerName}: "${payload.comment}"`,
                severity: 'critical',
                link: '/admin/reviews',
                read: false,
                createdAt: now,
              },
              ...s.notifications,
            ]
          : s.notifications,
    }));
  },

  adjustStock: (productId, delta, reason) => {
    const now = Date.now();
    set((s) => ({
      products: s.products.map((p) =>
        p.id === productId
          ? { ...p, currentStock: Math.max(0, p.currentStock + delta) }
          : p,
      ),
      movements: [
        {
          id: `mov-adj-${now}`,
          productId,
          branchId: s.selectedBranchId === 'ALL' ? 'branch-ind' : s.selectedBranchId,
          type: 'ADJUSTMENT',
          delta,
          reason,
          referenceId: `ADJ-${now}`,
          createdAt: now,
          staffName: s.currentUserName,
        },
        ...s.movements,
      ],
    }));
  },

  addProduct: (product) => {
    const now = Date.now();
    set((s) => ({
      products: [
        {
          ...product,
          id: `prod-${now}`,
          lastSoldAt: now,
        },
        ...s.products,
      ],
    }));
  },

  logWastage: (record) => {
    const now = Date.now();
    set((s) => ({
      wastage: [{ ...record, id: `wst-${now}` }, ...s.wastage],
      products: s.products.map((p) =>
        p.id === record.productId
          ? {
              ...p,
              currentStock: Math.max(0, p.currentStock - record.quantity),
            }
          : p,
      ),
      movements: [
        {
          id: `mov-wst-${now}`,
          productId: record.productId,
          branchId: record.branchId,
          type: 'WASTAGE',
          delta: -record.quantity,
          reason: `${record.reason}: ${record.notes ?? ''}`,
          referenceId: `WST-${now}`,
          createdAt: now,
          staffName: record.staffName,
        },
        ...s.movements,
      ],
    }));
  },

  approvePurchaseOrder: (poId) =>
    set((s) => ({
      purchaseOrders: s.purchaseOrders.map((po) =>
        po.id === poId ? { ...po, status: 'Approved' } : po,
      ),
    })),

  receivePurchaseOrder: (poId) => {
    const now = Date.now();
    const state = get();
    const po = state.purchaseOrders.find((p) => p.id === poId);
    if (!po || po.status === 'Received') return;

    const newMovements = [...state.movements];
    const updatedProducts = state.products.map((prod) => {
      const item = po.items.find((i) => i.productId === prod.id);
      if (!item) return prod;
      newMovements.unshift({
        id: `mov-po-${now}-${prod.id}`,
        productId: prod.id,
        branchId: po.branchId,
        type: 'PURCHASE',
        delta: item.orderedQty,
        reason: `Received ${po.poNumber}`,
        referenceId: po.id,
        createdAt: now,
        staffName: state.currentUserName,
      });
      return {
        ...prod,
        currentStock: prod.currentStock + item.orderedQty,
        purchasePrice: item.unitCost,
      };
    });

    set({
      products: updatedProducts,
      movements: newMovements,
      purchaseOrders: state.purchaseOrders.map((p) =>
        p.id === poId
          ? {
              ...p,
              status: 'Received',
              items: p.items.map((i) => ({ ...i, receivedQty: i.orderedQty })),
            }
          : p,
      ),
    });
  },

  createPurchaseOrder: (po) => {
    const now = Date.now();
    set((s) => ({
      purchaseOrders: [
        {
          ...po,
          id: `po-${now}`,
          poNumber: `PO-2026-${105 + s.purchaseOrders.length}`,
        },
        ...s.purchaseOrders,
      ],
    }));
  },

  publishReviewReply: (reviewId, reply) =>
    set((s) => ({
      reviews: s.reviews.map((r) =>
        r.id === reviewId
          ? { ...r, replyPublished: reply, resolved: true }
          : r,
      ),
    })),

  createCampaign: (campaign) =>
    set((s) => ({
      campaigns: [{ ...campaign, id: `cmp-${Date.now()}` }, ...s.campaigns],
    })),

  createCoupon: (coupon) =>
    set((s) => ({
      coupons: [
        { ...coupon, id: `cpn-${Date.now()}`, usedCount: 0 },
        ...s.coupons,
      ],
    })),

  addContentDraft: (draft) =>
    set((s) => ({
      contentDrafts: [
        { ...draft, id: `cnt-${Date.now()}`, createdAt: Date.now() },
        ...s.contentDrafts,
      ],
    })),

  updateContentStatus: (id, status) =>
    set((s) => ({
      contentDrafts: s.contentDrafts.map((d) =>
        d.id === id ? { ...d, status } : d,
      ),
    })),

  updateSettings: (partial) =>
    set((s) => ({
      settings: { ...s.settings, ...partial },
    })),

  setIntegrationMode: (id, status) =>
    set((s) => ({
      integrations: s.integrations.map((i) =>
        i.id === id ? { ...i, status, lastSyncAt: Date.now() } : i,
      ),
    })),

  addAuditLog: (action, module, details) => {
    const state = get();
    const log: AuditLog = {
      id: `aud-${Date.now()}`,
      actorName: state.currentUserName,
      actorRole: state.currentRole,
      action,
      module,
      details,
      createdAt: Date.now(),
    };
    set({ auditLogs: [log, ...state.auditLogs] });
  },
}));
