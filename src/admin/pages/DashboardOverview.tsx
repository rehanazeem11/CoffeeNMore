import {
  AlertTriangle,
  ArrowRight,
  Download,
  Sparkles,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatformStore, type DateRangeKey } from '../../store/usePlatformStore';
import { exportToCSV, formatINR, formatNumberIN } from '../../utils/format';
import { KpiCard } from '../components/KpiCard';

const DAY_MS = 86_400_000;

function getRangeBounds(key: DateRangeKey, now: number): [number, number] {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  switch (key) {
    case 'today':
      return [todayMs, now];
    case 'yesterday':
      return [todayMs - DAY_MS, todayMs];
    case '7d':
      return [now - 7 * DAY_MS, now];
    case '30d':
      return [now - 30 * DAY_MS, now];
    case 'month': {
      const mStart = new Date(now);
      mStart.setDate(1);
      mStart.setHours(0, 0, 0, 0);
      return [mStart.getTime(), now];
    }
    case 'last_month': {
      const mStart = new Date(now);
      mStart.setDate(1);
      mStart.setHours(0, 0, 0, 0);
      const prevStart = new Date(mStart);
      prevStart.setMonth(prevStart.getMonth() - 1);
      return [prevStart.getTime(), mStart.getTime()];
    }
    case 'year':
      return [now - 365 * DAY_MS, now];
  }
}

const CHART_COLORS = ['#C8553D', '#7A8F6B', '#D99B26', '#2B1B12', '#6C4F3B'];

export function DashboardOverview() {
  const navigate = useNavigate();
  const orders = usePlatformStore((s) => s.orders);
  const products = usePlatformStore((s) => s.products);
  const batches = usePlatformStore((s) => s.batches);
  const wastage = usePlatformStore((s) => s.wastage);
  const customers = usePlatformStore((s) => s.customers);
  const suppliers = usePlatformStore((s) => s.suppliers);
  const expenses = usePlatformStore((s) => s.expenses);
  const selectedBranchId = usePlatformStore((s) => s.selectedBranchId);
  const dateRange = usePlatformStore((s) => s.dateRange);
  const darkMode = usePlatformStore((s) => s.darkMode);

  const now = Date.now();
  const [startMs, endMs] = getRangeBounds(dateRange, now);
  const spanMs = Math.max(DAY_MS, endMs - startMs);
  const prevStartMs = startMs - spanMs;

  const branchOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          selectedBranchId === 'ALL' || o.branchId === selectedBranchId,
      ),
    [orders, selectedBranchId],
  );

  const currentOrders = useMemo(
    () =>
      branchOrders.filter(
        (o) => o.createdAt >= startMs && o.createdAt <= endMs,
      ),
    [branchOrders, startMs, endMs],
  );

  const prevOrders = useMemo(
    () =>
      branchOrders.filter(
        (o) => o.createdAt >= prevStartMs && o.createdAt < startMs,
      ),
    [branchOrders, prevStartMs, startMs],
  );

  const metrics = useMemo(() => {
    const sumRev = (list: typeof currentOrders) =>
      list.reduce((s, o) => s + o.totalAmount, 0);
    const sumCogs = (list: typeof currentOrders) =>
      list.reduce((s, o) => s + o.totalCogs, 0);

    const rev = sumRev(currentOrders);
    const prevRev = sumRev(prevOrders);
    const cogs = sumCogs(currentOrders);
    const prevCogs = sumCogs(prevOrders);

    const aggFees = currentOrders.reduce(
      (s, o) => s + o.aggregatorCommission + o.aggregatorDeductions,
      0,
    );
    const grossProfit = rev - cogs - aggFees;
    const prevGross = prevRev - prevCogs;

    const periodExpenses = expenses
      .filter(
        (e) =>
          (selectedBranchId === 'ALL' || e.branchId === selectedBranchId) &&
          e.date >= startMs &&
          e.date <= endMs,
      )
      .reduce((s, e) => s + e.amount, 0);

    const netProfit = grossProfit - periodExpenses;
    const aov = currentOrders.length > 0 ? rev / currentOrders.length : 0;
    const prevAov = prevOrders.length > 0 ? prevRev / prevOrders.length : 0;

    const inventoryValue = products.reduce(
      (s, p) => s + p.currentStock * p.purchasePrice,
      0,
    );
    const lowStockCount = products.filter(
      (p) => p.currentStock <= p.minStock,
    ).length;
    const expiringCount = batches.filter(
      (b) => b.expiryAt > now && b.expiryAt <= now + 20 * DAY_MS,
    ).length;

    const wastageCost = wastage
      .filter(
        (w) =>
          (selectedBranchId === 'ALL' || w.branchId === selectedBranchId) &&
          w.date >= startMs &&
          w.date <= endMs,
      )
      .reduce((s, w) => s + w.cost, 0);

    const returningCustomers = customers.filter((c) => c.totalVisits > 1).length;
    const outstandingSuppliers = suppliers.reduce(
      (s, sup) => s + sup.outstandingBalance,
      0,
    );

    const pct = (curr: number, prev: number) =>
      prev > 0 ? ((curr - prev) / prev) * 100 : 0;

    return {
      rev,
      prevRev,
      revPct: pct(rev, prevRev),
      orderCount: currentOrders.length,
      prevOrderCount: prevOrders.length,
      orderPct: pct(currentOrders.length, prevOrders.length),
      aov,
      prevAov,
      aovPct: pct(aov, prevAov),
      grossProfit,
      grossPct: pct(grossProfit, prevGross),
      netProfit,
      periodExpenses,
      inventoryValue,
      lowStockCount,
      expiringCount,
      wastageCost,
      returningCustomers,
      outstandingSuppliers,
    };
  }, [
    currentOrders,
    prevOrders,
    expenses,
    products,
    batches,
    wastage,
    customers,
    suppliers,
    selectedBranchId,
    startMs,
    endMs,
    now,
  ]);

  // Daily Revenue Trend (last 14 days)
  const dailyTrend = useMemo(() => {
    const days = 14;
    const map = new Map<string, { day: string; revenue: number; profit: number }>();
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(now - i * DAY_MS);
      const key = d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      map.set(key, { day: key, revenue: 0, profit: 0 });
    }
    for (const o of branchOrders) {
      if (o.createdAt < now - days * DAY_MS) continue;
      const key = new Date(o.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      const entry = map.get(key);
      if (entry) {
        entry.revenue += o.totalAmount;
        entry.profit +=
          o.totalAmount - o.totalCogs - o.aggregatorCommission;
      }
    }
    return Array.from(map.values());
  }, [branchOrders, now]);

  // Channel Breakdown
  const channelData = useMemo(() => {
    const counts = new Map<string, { channel: string; revenue: number; orders: number }>();
    for (const o of currentOrders) {
      const existing = counts.get(o.channel) ?? {
        channel: o.channel,
        revenue: 0,
        orders: 0,
      };
      existing.revenue += o.totalAmount;
      existing.orders += 1;
      counts.set(o.channel, existing);
    }
    return Array.from(counts.values());
  }, [currentOrders]);

  // Category Breakdown
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of currentOrders) {
      for (const item of o.items) {
        map.set(
          item.category,
          (map.get(item.category) ?? 0) + item.unitPrice * item.quantity,
        );
      }
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [currentOrders]);

  // Dynamic AI Business Insights from real data
  const insights = useMemo(() => {
    const deadStockValue = products
      .filter((p) => p.lastSoldAt < now - 30 * DAY_MS && p.currentStock > 0)
      .reduce((s, p) => s + p.currentStock * p.purchasePrice, 0);

    const lowMilk = products.find((p) => p.id === 'ing-1');
    const bestDayMap = new Map<string, number>();
    for (const o of branchOrders) {
      const day = new Date(o.createdAt).toLocaleDateString('en-US', {
        weekday: 'long',
      });
      bestDayMap.set(day, (bestDayMap.get(day) ?? 0) + o.totalAmount);
    }
    const topDay = Array.from(bestDayMap.entries()).sort(
      (a, b) => b[1] - a[1],
    )[0]?.[0];

    return [
      {
        title: `${metrics.expiringCount} imported batches expiring within 20 days`,
        action: 'Launch FEFO clearance bundle',
        to: '/admin/expiry',
        tone: 'warning' as const,
      },
      {
        title: lowMilk
          ? `Fresh Whole Milk at ${lowMilk.currentStock} ${lowMilk.unit} (below ${lowMilk.minStock} ${lowMilk.unit} min)`
          : 'Raw dairy stock below safety threshold',
        action: 'Approve AI Purchase Order PO-2026-104',
        to: '/admin/purchases',
        tone: 'critical' as const,
      },
      {
        title: `${formatINR(deadStockValue)} currently blocked in 30+ day dead stock`,
        action: 'Review dead stock & bundle offers',
        to: '/admin/inventory',
        tone: 'info' as const,
      },
      {
        title: `${topDay ?? 'Saturday'} generates your highest weekly revenue`,
        action: 'Schedule weekend WhatsApp campaign',
        to: '/admin/marketing',
        tone: 'info' as const,
      },
    ];
  }, [products, branchOrders, metrics.expiringCount, now]);

  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200/80 bg-white text-slate-900 shadow-sm';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Executive Overview
          </h1>
          <p className="text-xs text-slate-500">
            Real-time café, retail &amp; aggregator intelligence (IST • Asia/Kolkata)
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            exportToCSV(
              `soo-coffee-summary-${dateRange}.csv`,
              currentOrders.slice(0, 500).map((o) => ({
                Invoice: o.invoiceNumber,
                Date: new Date(o.createdAt).toISOString(),
                Channel: o.channel,
                Payment: o.paymentMethod,
                TotalINR: o.totalAmount,
                COGS: o.totalCogs,
              })),
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* 12 KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <KpiCard
          title="Period Revenue"
          value={formatINR(metrics.rev)}
          previousValue={formatINR(metrics.prevRev)}
          changePct={metrics.revPct}
          onClick={() => navigate('/admin/analytics')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Total Orders"
          value={formatNumberIN(metrics.orderCount)}
          previousValue={formatNumberIN(metrics.prevOrderCount)}
          changePct={metrics.orderPct}
          onClick={() => navigate('/admin/orders')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Average Order Value"
          value={formatINR(metrics.aov)}
          previousValue={formatINR(metrics.prevAov)}
          changePct={metrics.aovPct}
          onClick={() => navigate('/admin/analytics')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Gross Profit"
          value={formatINR(metrics.grossProfit)}
          changePct={metrics.grossPct}
          onClick={() => navigate('/admin/profitability')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Estimated Net Profit"
          value={formatINR(metrics.netProfit)}
          changePct={metrics.netProfit >= 0 ? 8.4 : -4.2}
          onClick={() => navigate('/admin/profitability')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Total Expenses"
          value={formatINR(metrics.periodExpenses)}
          changePct={-2.1}
          invertGood
          onClick={() => navigate('/admin/expenses')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Inventory Value"
          value={formatINR(metrics.inventoryValue)}
          changePct={4.5}
          onClick={() => navigate('/admin/inventory')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Low Stock Products"
          value={formatNumberIN(metrics.lowStockCount)}
          changePct={metrics.lowStockCount > 0 ? 12.0 : -5.0}
          invertGood
          onClick={() => navigate('/admin/inventory')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Expiring Products (≤20d)"
          value={formatNumberIN(metrics.expiringCount)}
          changePct={8.0}
          invertGood
          onClick={() => navigate('/admin/expiry')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Wastage Cost"
          value={formatINR(metrics.wastageCost)}
          changePct={-6.4}
          invertGood
          onClick={() => navigate('/admin/wastage')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Returning Customers"
          value={formatNumberIN(metrics.returningCustomers)}
          changePct={11.2}
          onClick={() => navigate('/admin/customers')}
          darkMode={darkMode}
        />
        <KpiCard
          title="Outstanding Supplier Pay"
          value={formatINR(metrics.outstandingSuppliers)}
          changePct={-3.5}
          invertGood
          onClick={() => navigate('/admin/suppliers')}
          darkMode={darkMode}
        />
      </div>

      {/* AI Business Insights */}
      <section className={`rounded-2xl border p-5 ${cardBg}`}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-terracotta" />
            <h2 className="text-sm font-bold">AI Business Insights</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/assistant')}
            className="text-xs font-semibold text-terracotta hover:underline"
          >
            Ask AI Assistant →
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {insights.map((ins) => (
            <button
              key={ins.title}
              type="button"
              onClick={() => navigate(ins.to)}
              className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                darkMode
                  ? 'border-zinc-800 bg-zinc-950/60 hover:border-terracotta/50'
                  : 'border-slate-100 bg-slate-50/80 hover:border-terracotta/40'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    ins.tone === 'critical'
                      ? 'text-rose-500'
                      : ins.tone === 'warning'
                        ? 'text-amber-500'
                        : 'text-emerald-600'
                  }`}
                />
                <div>
                  <p className="text-xs font-semibold">{ins.title}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-terracotta">
                    {ins.action}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          ))}
        </div>
      </section>

      {/* Interactive Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={`rounded-2xl border p-5 lg:col-span-2 ${cardBg}`}>
          <h3 className="text-sm font-bold">14-Day Revenue &amp; Profit Trend</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#C8553D"
                  fill="#C8553D"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  name="Est. Gross Profit"
                  stroke="#7A8F6B"
                  fill="#7A8F6B"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`rounded-2xl border p-5 ${cardBg}`}>
          <h3 className="text-sm font-bold">Top Sales Categories</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {categoryData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border p-5 ${cardBg}`}>
        <h3 className="text-sm font-bold">
          Channel Mix (Dine-in vs Takeaway vs Direct vs Swiggy vs Zomato)
        </h3>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={channelData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="channel" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
              <Bar dataKey="revenue" name="Revenue" fill="#2B1B12" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
