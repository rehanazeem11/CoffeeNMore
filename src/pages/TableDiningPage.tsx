import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Coffee,
  Minus,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DietaryBadge } from '../components/DietaryBadge';
import { FloatingDemoTools } from '../components/FloatingDemoTools';
import { OtpSheet } from '../components/OtpSheet';
import { PayBillView } from '../components/PayBillModal';
import { MENU_CATEGORIES, MENU_ITEMS } from '../data/menu';
import { subscribeToCrossTabSync, useCafeStore } from '../store/useCafeStore';
import {
  VALID_TABLES,
  type DietaryType,
  type KOTStatus,
  type TableId,
} from '../types/cafe';

const STATUS_STEPS: KOTStatus[] = ['Placed', 'Preparing', 'Ready', 'Served'];

function formatRelativeTime(timestamp: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}

export function TableDiningPage() {
  const { tableId: rawTableId } = useParams<{ tableId: string }>();
  const navigate = useNavigate();
  const normalizedId = rawTableId?.toUpperCase() ?? '';
  const isValidTable = (VALID_TABLES as readonly string[]).includes(normalizedId);
  const tableId = (isValidTable ? normalizedId : 'D5') as TableId;

  const session = useCafeStore((s) => s.sessions[tableId]);
  const addToCart = useCafeStore((s) => s.addToCart);
  const updateCartQty = useCafeStore((s) => s.updateCartQty);
  const placeOrder = useCafeStore((s) => s.placeOrder);
  const setIdentityAndPlaceOrder = useCafeStore(
    (s) => s.setIdentityAndPlaceOrder,
  );
  const reorderKot = useCafeStore((s) => s.reorderKot);
  const resetTableSession = useCafeStore((s) => s.resetTableSession);

  const [activeTab, setActiveTab] = useState<'menu' | 'orders' | 'bill'>('menu');
  const [ordersSubTab, setOrdersSubTab] = useState<'kots' | 'items'>('kots');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | DietaryType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const unsub = subscribeToCrossTabSync();
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3200);
  };

  const cart = session?.cart ?? [];
  const orders = session?.orders ?? [];
  const identity = session?.identity ?? null;

  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);
  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  const filteredItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (dietaryFilter !== 'all' && item.dietary !== dietaryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedCategory, dietaryFilter, searchQuery]);

  const consolidatedItems = useMemo(() => {
    const map = new Map<
      string,
      { name: string; price: number; dietary: DietaryType; quantity: number }
    >();
    for (const order of orders) {
      for (const item of order.items) {
        const existing = map.get(item.itemId);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          map.set(item.itemId, {
            name: item.name,
            price: item.price,
            dietary: item.dietary,
            quantity: item.quantity,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [orders]);

  if (!isValidTable) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-6 text-center">
        <FloatingDemoTools />
        <div className="max-w-md rounded-3xl border border-espresso/10 bg-white p-8 shadow-warm-lg">
          <Coffee className="mx-auto h-11 w-11 text-terracotta" />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-espresso">
            Table Not Found
          </h1>
          <p className="mt-2 text-sm text-espresso-500">
            We couldn&apos;t recognize table{' '}
            <span className="font-semibold text-espresso">
              {rawTableId ?? 'unknown'}
            </span>
            . Select an active table below to continue ordering.
          </p>
          <div className="mt-6 grid grid-cols-5 gap-2">
            {VALID_TABLES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => navigate(`/t/${t}`)}
                className="rounded-xl border border-espresso/15 bg-cream-50 py-2 text-xs font-semibold text-espresso transition hover:bg-terracotta hover:text-white"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const handlePlaceOrderClick = () => {
    if (cart.length === 0) return;
    if (!identity) {
      setCartOpen(false);
      setOtpOpen(true);
      return;
    }
    const created = placeOrder(tableId);
    if (created) {
      setCartOpen(false);
      setActiveTab('orders');
      showToast(`KOT #${created.kotNumber} sent to the kitchen!`);
    }
  };

  const handleOtpVerified = (name: string, phone: string) => {
    const created = setIdentityAndPlaceOrder(tableId, name, phone);
    setOtpOpen(false);
    if (created) {
      setActiveTab('orders');
      showToast(`Welcome ${name}! KOT #${created.kotNumber} sent to kitchen.`);
    }
  };

  const handleReorder = (kotId: string) => {
    const { addedCount, skippedNames } = reorderKot(tableId, kotId);
    if (addedCount > 0 && skippedNames.length === 0) {
      showToast(`Added ${addedCount} item${addedCount > 1 ? 's' : ''} to cart.`);
    } else if (addedCount > 0 && skippedNames.length > 0) {
      showToast(
        `Added ${addedCount} item(s). Skipped sold out: ${skippedNames.join(', ')}`,
      );
    } else {
      showToast('All items from this KOT are currently sold out.');
    }
  };

  return (
    <div className="min-h-screen bg-cream-50 pb-28 text-espresso">
      <FloatingDemoTools
        currentTableId={tableId}
        onResetNotice={() => {
          setActiveTab('menu');
          showToast(`Table ${tableId} session reset.`);
        }}
      />

      {/* Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-espresso/10 bg-cream-50/90 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-4 pb-3 pt-4">
          <div className="flex items-center justify-between pr-28 sm:pr-0">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-terracotta">
                Artisanal Brews &amp; Slow Living
              </p>
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-espresso">
                Cafe Chalte Chalte
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-3 py-1 text-xs font-semibold text-espresso shadow-warm-sm">
                <span className="h-2 w-2 rounded-full bg-sage" />
                Table {tableId}
              </span>
            </div>
          </div>

          {identity && (
            <p className="mt-1 text-xs text-espresso-500">
              Ordering as{' '}
              <span className="font-semibold text-espresso-700">
                {identity.name}
              </span>{' '}
              (+91 {identity.phone})
            </p>
          )}

          {/* Primary Navigation Tabs */}
          <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-cream-200/70 p-1">
            {(
              [
                { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
                { id: 'orders', label: 'Orders', icon: Clock },
                { id: 'bill', label: 'Pay Bill', icon: Receipt },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                    isActive
                      ? 'text-espresso'
                      : 'text-espresso-600 hover:text-espresso'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activePrimaryTab"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-white shadow-warm-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    {tab.id === 'orders' && orders.length > 0 && (
                      <span className="rounded-full bg-terracotta px-1.5 py-0.5 text-[10px] text-white">
                        {orders.length}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-2xl px-4 pt-5">
        <AnimatePresence mode="wait">
        {activeTab === 'menu' && (
          <motion.div
            key="tab-menu"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* Editorial Hero Section */}
            <motion.section
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="relative overflow-hidden rounded-3xl border border-espresso/10 bg-espresso text-cream-50 shadow-warm-lg"
            >
              <img
                src="/images/hero-cafe.jpg"
                alt="Cafe Chalte Chalte artisan table spread"
                className="h-56 w-full object-cover object-center opacity-80 sm:h-64"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/60 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-6">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, duration: 0.35 }}
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-50/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-cream-100 backdrop-blur-md">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-terracotta-soft" />
                    Freshly Roasted • Table {tableId}
                  </span>
                  <h2 className="mt-2.5 font-serif text-2xl font-semibold leading-tight text-cream-50 sm:text-3xl">
                    Slow-roasted mornings, poured to your table.
                  </h2>
                  <p className="mt-1 max-w-md text-xs text-cream-200/90 sm:text-sm">
                    Single-estate Chikmagalur brews, laminated French pastries, and all-day sourdough plates.
                  </p>
                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setSelectedCategory('Signature Brews')}
                      className="rounded-full bg-terracotta px-4 py-1.5 text-xs font-semibold text-white shadow-warm-sm transition hover:bg-terracotta-hover"
                    >
                      Explore Signatures
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setSelectedCategory('All')}
                      className="rounded-full border border-cream-50/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-cream-50 backdrop-blur-sm transition hover:bg-white/20"
                    >
                      Full Menu
                    </motion.button>
                  </div>
                </motion.div>
              </div>
            </motion.section>

            {/* Inside Soo Coffee — Cafe Environment & Ambiance */}
            <section className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <h3 className="font-serif text-lg font-semibold text-espresso">
                  Inside Cafe Chalte Chalte
                </h3>
                <span className="text-[11px] font-medium text-espresso-400">
                  Our Space &amp; Roastery
                </span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar sm:grid sm:grid-cols-3 sm:overflow-visible">
                {[
                  {
                    src: '/images/space-interior.jpg',
                    title: 'Sunlit Dining Room',
                    subtitle: 'Oak tables & slow mornings',
                  },
                  {
                    src: '/images/space-bar.jpg',
                    title: 'Pour-Over Bar',
                    subtitle: 'Hand-brewed single estates',
                  },
                  {
                    src: '/images/space-bakery.jpg',
                    title: 'Morning Bakehouse',
                    subtitle: 'Warm sourdough & viennoiserie',
                  },
                ].map((spot, idx) => (
                  <motion.div
                    key={spot.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + idx * 0.08, duration: 0.3 }}
                    whileHover={{ y: -3 }}
                    className="group relative h-36 w-56 shrink-0 overflow-hidden rounded-2xl border border-espresso/10 bg-espresso shadow-warm-sm sm:h-40 sm:w-auto"
                  >
                    <img
                      src={spot.src}
                      alt={spot.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3 text-cream-50">
                      <p className="font-serif text-sm font-semibold leading-tight">
                        {spot.title}
                      </p>
                      <p className="mt-0.5 text-[10px] text-cream-200/90">
                        {spot.subtitle}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Search & Dietary Filters */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pour-overs, tartines, pastries…"
                  className="w-full rounded-2xl border border-espresso/10 bg-white py-2.5 pl-10 pr-4 text-sm text-espresso shadow-warm-sm outline-none placeholder:text-espresso-400 focus:border-terracotta"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'All Dietary' },
                    { id: 'veg', label: 'Veg' },
                    { id: 'egg', label: 'Egg' },
                    { id: 'non-veg', label: 'Non-Veg' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDietaryFilter(d.id)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                      dietaryFilter === d.id
                        ? 'border-espresso bg-espresso text-cream-50'
                        : 'border-espresso/15 bg-white text-espresso-600 hover:bg-cream-100'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {['All', ...MENU_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      selectedCategory === cat
                        ? 'bg-terracotta text-white shadow-warm-sm'
                        : 'bg-cream-200/70 text-espresso-700 hover:bg-cream-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Cards */}
            <div className="space-y-3">
              {filteredItems.map((item, idx) => {
                const inCart = cart.find((c) => c.itemId === item.id);
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: Math.min(idx * 0.035, 0.25),
                    }}
                    whileHover={item.inStock ? { y: -2 } : undefined}
                    className={`rounded-2xl border border-espresso/10 bg-white p-3.5 shadow-warm-sm transition-shadow sm:p-4 ${
                      !item.inStock ? 'opacity-70' : 'hover:shadow-warm-md'
                    }`}
                  >
                    <div className="flex items-stretch justify-between gap-3.5">
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-cream-100 sm:h-28 sm:w-28">
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className={`h-full w-full object-cover transition duration-300 ${
                            item.inStock ? 'hover:scale-105' : 'grayscale'
                          }`}
                        />
                        {!item.inStock && (
                          <span className="absolute inset-0 flex items-center justify-center bg-espresso/55 text-[10px] font-bold uppercase tracking-wider text-cream-50">
                            Sold Out
                          </span>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <DietaryBadge dietary={item.dietary} />
                            {item.isSignature && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-light px-2 py-0.5 text-[10px] font-semibold text-terracotta-dark">
                                <Sparkles className="h-2.5 w-2.5" />
                                Signature
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 font-serif text-base font-semibold text-espresso sm:text-lg">
                            {item.name}
                          </h3>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-espresso-500">
                            {item.description}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-bold text-espresso">
                              ₹{item.price}
                            </span>
                            <span className="text-[11px] text-espresso-400">
                              ~{item.prepMinutes}m
                            </span>
                          </div>

                          {!item.inStock ? (
                            <span className="rounded-xl border border-espresso/10 bg-cream-100 px-3 py-1 text-[11px] font-medium text-espresso-400">
                              Unavailable
                            </span>
                          ) : inCart ? (
                            <div className="flex items-center gap-1.5 rounded-xl border border-terracotta/30 bg-terracotta-light px-2 py-1">
                              <motion.button
                                whileTap={{ scale: 0.88 }}
                                type="button"
                                onClick={() =>
                                  updateCartQty(tableId, item.id, -1)
                                }
                                className="rounded-lg p-1 text-terracotta-dark hover:bg-white"
                                aria-label={`Decrease ${item.name}`}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </motion.button>
                              <span className="min-w-[16px] text-center text-xs font-bold text-terracotta-dark">
                                {inCart.quantity}
                              </span>
                              <motion.button
                                whileTap={{ scale: 0.88 }}
                                type="button"
                                onClick={() => addToCart(tableId, item)}
                                className="rounded-lg p-1 text-terracotta-dark hover:bg-white"
                                aria-label={`Increase ${item.name}`}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </motion.button>
                            </div>
                          ) : (
                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => addToCart(tableId, item)}
                              className="rounded-xl border border-terracotta/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-terracotta transition hover:bg-terracotta hover:text-white"
                            >
                              + Add
                            </motion.button>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              {filteredItems.length === 0 && (
                <div className="rounded-2xl border border-espresso/10 bg-white p-8 text-center text-sm text-espresso-500">
                  No menu items match your current filters.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'orders' && (
          <motion.div
            key="tab-orders"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-xl bg-cream-200/70 p-1">
                <button
                  type="button"
                  onClick={() => setOrdersSubTab('kots')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    ordersSubTab === 'kots'
                      ? 'bg-white text-espresso shadow-warm-sm'
                      : 'text-espresso-600'
                  }`}
                >
                  KOT Rounds ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersSubTab('items')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    ordersSubTab === 'items'
                      ? 'bg-white text-espresso shadow-warm-sm'
                      : 'text-espresso-600'
                  }`}
                >
                  Item List ({consolidatedItems.length})
                </button>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-3xl border border-espresso/10 bg-white p-8 text-center shadow-warm-sm">
                <Clock className="mx-auto h-10 w-10 text-espresso-300" />
                <h3 className="mt-3 font-serif text-xl font-semibold text-espresso">
                  No orders placed yet
                </h3>
                <p className="mt-1 text-sm text-espresso-500">
                  Add brews or bites from the menu to start your first KOT.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="mt-5 rounded-full bg-terracotta px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Explore Menu
                </button>
              </div>
            ) : ordersSubTab === 'kots' ? (
              <div className="space-y-3">
                {orders.map((order) => {
                  const currentStepIdx = STATUS_STEPS.indexOf(order.status);
                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-espresso/10 bg-white p-4 shadow-warm-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-espresso px-2.5 py-1 text-xs font-bold text-cream-50">
                            KOT #{order.kotNumber}
                          </span>
                          <span className="text-xs text-espresso-500">
                            {formatRelativeTime(order.createdAt, now)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleReorder(order.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-cream-50 px-3 py-1 text-xs font-semibold text-espresso transition hover:bg-cream-200"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Reorder</span>
                        </button>
                      </div>

                      {/* 4-Step Status Progression */}
                      <div className="mt-3 grid grid-cols-4 gap-1.5">
                        {STATUS_STEPS.map((step, idx) => {
                          const reached = idx <= currentStepIdx;
                          return (
                            <div key={step} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full transition-colors ${
                                  reached
                                    ? step === 'Served'
                                      ? 'bg-sage'
                                      : 'bg-terracotta'
                                    : 'bg-cream-200'
                                }`}
                              />
                              <p
                                className={`text-center text-[10px] font-semibold ${
                                  reached
                                    ? 'text-espresso'
                                    : 'text-espresso-400'
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3 divide-y divide-espresso/10 border-t border-espresso/10 pt-2">
                        {order.items.map((item) => (
                          <div
                            key={item.itemId}
                            className="flex items-center justify-between py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <DietaryBadge dietary={item.dietary} />
                              <span className="font-medium text-espresso">
                                {item.name}
                              </span>
                              <span className="text-espresso-500">
                                × {item.quantity}
                              </span>
                            </div>
                            <span className="font-semibold text-espresso">
                              ₹{item.price * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-espresso/10 bg-white p-4 shadow-warm-sm">
                <h3 className="font-serif text-lg font-semibold text-espresso">
                  Session Item Summary
                </h3>
                <div className="mt-3 divide-y divide-espresso/10">
                  {consolidatedItems.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <DietaryBadge dietary={item.dietary} />
                        <span className="font-medium text-espresso">
                          {item.name}
                        </span>
                        <span className="text-xs text-espresso-500">
                          × {item.quantity}
                        </span>
                      </div>
                      <span className="font-semibold text-espresso">
                        ₹{item.price * item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'bill' && (
          <motion.div
            key="tab-bill"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <PayBillView
              tableId={tableId}
              orders={orders}
              identity={identity}
              onPaymentComplete={() => {
                resetTableSession(tableId);
                setActiveTab('menu');
                showToast(`Table ${tableId} cleared. Thank you!`);
              }}
              onBackToMenu={() => setActiveTab('menu')}
            />
          </motion.div>
        )}
        </AnimatePresence>
      </main>

      {/* Sticky Bottom Cart Bar */}
      <AnimatePresence>
        {cartCount > 0 && activeTab !== 'bill' && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            className="fixed bottom-4 left-0 right-0 z-40 mx-auto max-w-2xl px-4"
          >
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex w-full items-center justify-between rounded-2xl bg-espresso px-5 py-3.5 text-cream-50 shadow-float transition hover:bg-espresso-800"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta text-white">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-medium text-cream-200">
                    {cartCount} item{cartCount > 1 ? 's' : ''} in tray
                  </p>
                  <p className="text-sm font-bold">₹{cartTotal}</p>
                </div>
              </div>
              <span className="rounded-xl bg-terracotta px-4 py-2 text-xs font-semibold text-white">
                Review &amp; Order
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart Review Sheet */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/45 backdrop-blur-xs sm:items-center"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-full max-w-md rounded-t-3xl bg-cream-50 p-6 shadow-float sm:rounded-3xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-espresso">
                    Your Table Tray
                  </h2>
                  <p className="text-xs text-espresso-500">
                    Table {tableId} • Ready to send to kitchen
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="rounded-full p-1.5 text-espresso-500 hover:bg-cream-200"
                  aria-label="Close tray"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.itemId}
                    className="flex items-center justify-between rounded-2xl border border-espresso/10 bg-white p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <DietaryBadge dietary={item.dietary} />
                      <div>
                        <p className="text-sm font-semibold text-espresso">
                          {item.name}
                        </p>
                        <p className="text-xs text-espresso-500">
                          ₹{item.price * item.quantity}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-cream-100 px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateCartQty(tableId, item.itemId, -1)}
                        className="p-1 text-espresso-700"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[16px] text-center text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(tableId, item.itemId, 1)}
                        className="p-1 text-espresso-700"
                        aria-label={`Add ${item.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-espresso/10 pt-4">
                <div className="mb-4 flex items-center justify-between text-sm font-bold text-espresso">
                  <span>Order Total</span>
                  <span>₹{cartTotal}</span>
                </div>
                <button
                  type="button"
                  onClick={handlePlaceOrderClick}
                  className="w-full rounded-2xl bg-terracotta py-3.5 text-sm font-semibold text-white shadow-warm-md transition hover:bg-terracotta-hover"
                >
                  {identity
                    ? `Place Order (₹${cartTotal})`
                    : `Verify & Place Order (₹${cartTotal})`}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* One-time Fake OTP Verification */}
      <OtpSheet
        open={otpOpen}
        onClose={() => setOtpOpen(false)}
        onVerified={handleOtpVerified}
      />

      {/* Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-cream-50 shadow-float"
          >
            <CheckCircle2 className="h-4 w-4 text-sage" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
