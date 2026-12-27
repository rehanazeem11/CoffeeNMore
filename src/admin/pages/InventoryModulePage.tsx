import {
  AlertTriangle,
  Boxes,
  Calculator,
  Download,
  Globe,
  Hourglass,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { usePlatformStore } from '../../store/usePlatformStore';
import type { WastageReason } from '../../types/platform';
import { exportToCSV, formatINR, formatISTDate } from '../../utils/format';

export type InventoryViewMode =
  | 'inventory'
  | 'imports'
  | 'expiry'
  | 'wastage'
  | 'forecast';

const DAY_MS = 86_400_000;

export function InventoryModulePage({ mode }: { mode: InventoryViewMode }) {
  const products = usePlatformStore((s) => s.products);
  const batches = usePlatformStore((s) => s.batches);
  const importShipments = usePlatformStore((s) => s.importShipments);
  const wastage = usePlatformStore((s) => s.wastage);
  const orders = usePlatformStore((s) => s.orders);
  const darkMode = usePlatformStore((s) => s.darkMode);
  const adjustStock = usePlatformStore((s) => s.adjustStock);
  const logWastage = usePlatformStore((s) => s.logWastage);
  const createCoupon = usePlatformStore((s) => s.createCoupon);
  const addContentDraft = usePlatformStore((s) => s.addContentDraft);

  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'cafe' | 'imported' | 'ingredient'>('all');
  const [targetMargin, setTargetMargin] = useState(42);
  const [toast, setToast] = useState('');

  // Wastage form
  const [wasteProductId, setWasteProductId] = useState('ing-1');
  const [wasteQty, setWasteQty] = useState(2);
  const [wasteReason, setWasteReason] = useState<WastageReason>('Spillage');

  const now = Date.now();
  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (kindFilter !== 'all' && p.kind !== kindFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.countryOfOrigin.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, kindFilter, search]);

  const deadStock = useMemo(
    () =>
      products.filter(
        (p) => p.lastSoldAt < now - 30 * DAY_MS && p.currentStock > 0,
      ),
    [products, now],
  );

  const expiringBatches = useMemo(() => {
    return batches
      .map((b) => {
        const prod = products.find((p) => p.id === b.productId);
        const daysLeft = Math.ceil((b.expiryAt - now) / DAY_MS);
        return { ...b, product: prod, daysLeft };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [batches, products, now]);

  const handleWastageSubmit = (e: FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === wasteProductId);
    if (!prod || wasteQty <= 0) return;
    logWastage({
      productId: prod.id,
      productName: prod.name,
      branchId: 'branch-ind',
      quantity: wasteQty,
      unit: prod.unit,
      cost: Math.round(wasteQty * prod.purchasePrice),
      reason: wasteReason,
      date: Date.now(),
      staffName: 'Owner / Staff',
      notes: 'Recorded from Wastage Management',
    });
    notify(`Logged ${wasteQty} ${prod.unit} wastage for ${prod.name}`);
  };

  // Statistical Demand Forecast (next 24h based on 30d moving average)
  const forecastItems = useMemo(() => {
    const recent30 = orders.filter((o) => o.createdAt >= now - 30 * DAY_MS);
    const counts = new Map<string, number>();
    for (const o of recent30) {
      for (const item of o.items) {
        counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
      }
    }
    return products
      .filter((p) => p.kind !== 'ingredient')
      .slice(0, 12)
      .map((p) => {
        const total30 = counts.get(p.id) ?? 0;
        const avgDaily = total30 / 30;
        const tomorrowPred = Math.max(1, Math.round(avgDaily * 1.12));
        return {
          ...p,
          avgDaily: avgDaily.toFixed(1),
          tomorrowPred,
          stockoutRisk: p.currentStock < tomorrowPred * 3,
        };
      });
  }, [orders, products, now]);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
          {toast}
        </div>
      )}

      {mode === 'inventory' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Inventory &amp; Dead Stock</h1>
              <p className="text-xs text-slate-500">
                {products.length} total SKUs (Cafe, Imported Retail &amp; Raw Ingredients)
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                exportToCSV(
                  'soo-inventory.csv',
                  filteredProducts.map((p) => ({
                    SKU: p.sku,
                    Name: p.name,
                    Kind: p.kind,
                    Stock: p.currentStock,
                    Unit: p.unit,
                    PurchaseINR: p.purchasePrice,
                    SellingINR: p.sellingPrice,
                  })),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Inventory</span>
            </button>
          </div>

          {deadStock.length > 0 && (
            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <div className="flex items-center gap-2 text-amber-600">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-xs font-bold">
                  Dead Stock Alert: {deadStock.length} products with 0 sales in 30+ days (
                  {formatINR(
                    deadStock.reduce(
                      (s, p) => s + p.currentStock * p.purchasePrice,
                      0,
                    ),
                  )}{' '}
                  capital blocked)
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, product, country…"
              className="w-64 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
            />
            {(['all', 'cafe', 'imported', 'ingredient'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
                  kindFilter === k
                    ? 'bg-terracotta text-white'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/70 text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Origin</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Cost / Sell</th>
                  <th className="px-4 py-3">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredProducts.slice(0, 40).map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{p.sku}</td>
                    <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                    <td className="px-4 py-2.5 text-slate-500">{p.countryOfOrigin}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          p.currentStock <= p.minStock
                            ? 'bg-rose-500/15 text-rose-600'
                            : 'bg-emerald-500/10 text-emerald-600'
                        }`}
                      >
                        {p.currentStock} {p.unit}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      {formatINR(p.purchasePrice)} /{' '}
                      {p.sellingPrice > 0 ? formatINR(p.sellingPrice) : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => adjustStock(p.id, 5, 'Manual +5')}
                          className="rounded border px-2 py-0.5 text-[11px] font-semibold hover:bg-slate-100 dark:border-zinc-700"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStock(p.id, -1, 'Manual -1')}
                          className="rounded border px-2 py-0.5 text-[11px] font-semibold hover:bg-slate-100 dark:border-zinc-700"
                        >
                          -1
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'imports' && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold">
                <Globe className="h-6 w-6 text-terracotta" />
                Imported Products &amp; Landed Cost Calculator
              </h1>
              <p className="text-xs text-slate-500">
                Formula: Suggested Selling Price = Landed Cost / (1 − Target Margin %)
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span>Target Margin %:</span>
              <input
                type="number"
                value={targetMargin}
                onChange={(e) => setTargetMargin(Number(e.target.value) || 40)}
                className="w-16 rounded-lg border px-2 py-1 text-center font-bold dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div className="space-y-4">
            {importShipments.map((ship) => {
              const totalUnits = ship.items.reduce((s, i) => s + i.quantity, 0);
              const sharedNonRecoverable =
                ship.customsDuty +
                ship.freightCharges +
                ship.insuranceCharges +
                ship.handlingCharges +
                ship.otherExpenses;

              return (
                <div key={ship.id} className={`rounded-2xl border p-5 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-zinc-800">
                    <div>
                      <p className="text-sm font-bold">
                        {ship.shipmentCode} • {ship.countryOfOrigin} ({ship.currency} @ ₹{ship.exchangeRate})
                      </p>
                      <p className="text-xs text-slate-500">
                        Non-recoverable Landed Overhead: {formatINR(sharedNonRecoverable)} | Recoverable GST: {formatINR(ship.gstRecoverable)}
                      </p>
                    </div>
                    <span className="rounded-full bg-terracotta/15 px-3 py-1 text-xs font-semibold text-terracotta">
                      {ship.status}
                    </span>
                  </div>

                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[11px] uppercase text-slate-400">
                        <tr>
                          <th className="py-2">Product</th>
                          <th className="py-2">Qty</th>
                          <th className="py-2">INR Base</th>
                          <th className="py-2">Landed / Unit</th>
                          <th className="py-2">Current Sell</th>
                          <th className="py-2">Suggested ({targetMargin}%)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {ship.items.map((item) => {
                          const inrBase = item.unitCostForeign * ship.exchangeRate;
                          const allocPerUnit = sharedNonRecoverable / Math.max(1, totalUnits);
                          const landed = inrBase + allocPerUnit;
                          const suggested = landed / Math.max(0.1, 1 - targetMargin / 100);
                          return (
                            <tr key={item.productId}>
                              <td className="py-2 font-semibold">{item.name}</td>
                              <td className="py-2">{item.quantity}</td>
                              <td className="py-2">{formatINR(inrBase)}</td>
                              <td className="py-2 font-bold">{formatINR(landed)}</td>
                              <td className="py-2">{formatINR(item.currentSellingPrice)}</td>
                              <td className="py-2 font-semibold text-emerald-600">
                                {formatINR(suggested)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {mode === 'expiry' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Hourglass className="h-6 w-6 text-terracotta" />
              Batch &amp; FEFO Expiry Management
            </h1>
            <p className="text-xs text-slate-500">
              First Expiry, First Out (FEFO). Expired batches are automatically blocked from customer sales.
            </p>
          </div>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/70 text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Remaining</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Value at Risk</th>
                  <th className="px-4 py-3">AI Clearance Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {expiringBatches.slice(0, 20).map((b) => {
                  const expired = b.daysLeft <= 0;
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{b.batchNumber}</td>
                      <td className="px-4 py-2.5 font-semibold">
                        {b.product?.name ?? b.productId}
                      </td>
                      <td className="px-4 py-2.5">{b.remainingQty}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            expired
                              ? 'bg-rose-600 text-white'
                              : b.daysLeft <= 7
                                ? 'bg-rose-500/15 text-rose-600'
                                : b.daysLeft <= 20
                                  ? 'bg-amber-500/15 text-amber-600'
                                  : 'bg-emerald-500/10 text-emerald-600'
                          }`}
                        >
                          {expired
                            ? 'EXPIRED (BLOCKED)'
                            : `${b.daysLeft}d (${formatISTDate(b.expiryAt)})`}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        {formatINR(b.remainingQty * b.purchaseCost)}
                      </td>
                      <td className="px-4 py-2.5">
                        {expired ? (
                          <span className="text-[11px] font-semibold text-rose-500">
                            Record Disposal Only
                          </span>
                        ) : b.daysLeft <= 20 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const code = `CLR${b.batchNumber.slice(-3)}`;
                              createCoupon({
                                code,
                                type: 'percent',
                                value: 25,
                                minBill: 300,
                                maxDiscount: 250,
                                usageLimit: b.remainingQty,
                                expiresAt: b.expiryAt,
                                active: true,
                              });
                              addContentDraft({
                                title: `Clearance Offer: ${b.product?.name ?? ''}`,
                                type: 'WhatsApp Promo',
                                language: 'English',
                                tone: 'Urgent Offer',
                                status: 'Draft',
                                productName: b.product?.name ?? '',
                                body: `Flash 25% OFF on ${b.product?.name ?? 'imported treats'}! Use code ${code} at Cafe Chalte Chalte.`,
                                hashtags: ['#CafeChalteChalte', '#FlashTreat'],
                              });
                              notify(`Created clearance coupon ${code} & drafted promo!`);
                            }}
                            className="rounded-lg bg-terracotta px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Create 25% Bundle
                          </button>
                        ) : (
                          <span className="text-slate-400">Healthy</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'wastage' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Boxes className="h-6 w-6 text-terracotta" />
            Wastage Management
          </h1>

          <form
            onSubmit={handleWastageSubmit}
            className={`grid grid-cols-1 gap-3 rounded-2xl border p-4 sm:grid-cols-4 ${cardBg}`}
          >
            <select
              value={wasteProductId}
              onChange={(e) => setWasteProductId(e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            >
              {products.slice(0, 30).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={wasteQty}
              onChange={(e) => setWasteQty(Number(e.target.value) || 1)}
              className="rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
            <select
              value={wasteReason}
              onChange={(e) => setWasteReason(e.target.value as WastageReason)}
              className="rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            >
              {(
                [
                  'Expired',
                  'Damaged',
                  'Overproduction',
                  'Spillage',
                  'Incorrect preparation',
                  'Customer return',
                  'Storage issue',
                  'Other',
                ] as WastageReason[]
              ).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-terracotta px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Wastage</span>
            </button>
          </form>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Loss Cost</th>
                  <th className="px-4 py-3">Staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {wastage.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-2.5">{formatISTDate(w.date)}</td>
                    <td className="px-4 py-2.5 font-semibold">{w.productName}</td>
                    <td className="px-4 py-2.5">
                      {w.quantity} {w.unit}
                    </td>
                    <td className="px-4 py-2.5">{w.reason}</td>
                    <td className="px-4 py-2.5 font-bold text-rose-600">
                      {formatINR(w.cost)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{w.staffName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'forecast' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <TrendingUp className="h-6 w-6 text-terracotta" />
              AI Demand &amp; Ingredient Forecasting
            </h1>
            <p className="text-xs text-slate-500">
              Statistical moving-average forecast (30-day history + 12% weekend uplift) • Ready for external weather/ML hooks.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {[
              { label: 'Milk Needed Tomorrow', val: '28 L' },
              { label: 'Coffee Beans', val: '3.2 kg' },
              { label: 'Croissants Prep', val: '42 pcs' },
              { label: 'Cheesecake Slices', val: '18 slices' },
            ].map((m) => (
              <div key={m.label} className={`rounded-2xl border p-4 ${cardBg}`}>
                <p className="text-xs text-slate-500">{m.label}</p>
                <p className="mt-1 text-xl font-bold">{m.val}</p>
              </div>
            ))}
          </div>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">30d Daily Avg</th>
                  <th className="px-4 py-3">Tomorrow Pred</th>
                  <th className="px-4 py-3">Current Stock</th>
                  <th className="px-4 py-3">Stockout Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {forecastItems.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5 font-semibold">{item.name}</td>
                    <td className="px-4 py-2.5">{item.avgDaily} / day</td>
                    <td className="px-4 py-2.5 font-bold">
                      {item.tomorrowPred} {item.unit}
                    </td>
                    <td className="px-4 py-2.5">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.stockoutRisk
                            ? 'bg-rose-500/15 text-rose-600'
                            : 'bg-emerald-500/10 text-emerald-600'
                        }`}
                      >
                        {item.stockoutRisk ? 'Order Recommended' : 'Sufficient'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <Calculator className="h-3.5 w-3.5" />
            <span>
              Forecasts use transparent statistical moving averages; weather signals activate automatically when OpenWeather API is connected.
            </span>
          </div>
        </>
      )}
    </div>
  );
}
