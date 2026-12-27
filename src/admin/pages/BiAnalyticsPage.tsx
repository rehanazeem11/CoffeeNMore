import {
  BarChart3,
  CreditCard,
  PieChart,
  Receipt,
  Sliders,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatformStore } from '../../store/usePlatformStore';
import { formatINR, formatNumberIN } from '../../utils/format';

export type BiViewMode =
  | 'analytics'
  | 'profitability'
  | 'menu-engineering'
  | 'aggregators'
  | 'expenses';

export function BiAnalyticsPage({ mode }: { mode: BiViewMode }) {
  const orders = usePlatformStore((s) => s.orders);
  const recipes = usePlatformStore((s) => s.recipes);
  const expenses = usePlatformStore((s) => s.expenses);
  const selectedBranchId = usePlatformStore((s) => s.selectedBranchId);
  const darkMode = usePlatformStore((s) => s.darkMode);

  const [simPriceDelta, setSimPriceDelta] = useState(20);
  const [simRecipeIdx, setSimRecipeIdx] = useState(0);

  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  const branchOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          selectedBranchId === 'ALL' || o.branchId === selectedBranchId,
      ),
    [orders, selectedBranchId],
  );

  // Payment method breakdown
  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of branchOrders) {
      map.set(
        o.paymentMethod,
        (map.get(o.paymentMethod) ?? 0) + o.totalAmount,
      );
    }
    return Array.from(map.entries()).map(([method, revenue]) => ({
      method,
      revenue,
    }));
  }, [branchOrders]);

  // Menu Engineering Matrix from actual order items
  const matrixItems = useMemo(() => {
    const map = new Map<
      string,
      { name: string; qty: number; marginPerUnit: number; totalProfit: number }
    >();
    for (const o of branchOrders) {
      for (const item of o.items) {
        if (item.kind !== 'cafe') continue;
        const margin = item.unitPrice - item.unitCost;
        const existing = map.get(item.productId) ?? {
          name: item.name,
          qty: 0,
          marginPerUnit: margin,
          totalProfit: 0,
        };
        existing.qty += item.quantity;
        existing.totalProfit += margin * item.quantity;
        map.set(item.productId, existing);
      }
    }
    const list = Array.from(map.values());
    const avgQty =
      list.reduce((s, i) => s + i.qty, 0) / Math.max(1, list.length);
    const avgMargin =
      list.reduce((s, i) => s + i.marginPerUnit, 0) / Math.max(1, list.length);

    return list.slice(0, 24).map((i) => {
      const highPop = i.qty >= avgQty;
      const highMargin = i.marginPerUnit >= avgMargin;
      const quadrant =
        highPop && highMargin
          ? 'STAR'
          : !highPop && highMargin
            ? 'PUZZLE'
            : highPop && !highMargin
              ? 'PLOWHORSE'
              : 'DOG';
      return { ...i, quadrant };
    });
  }, [branchOrders]);

  // Swiggy & Zomato Reconciliation
  const aggregatorSummary = useMemo(() => {
    const platforms = ['Swiggy', 'Zomato'] as const;
    return platforms.map((platform) => {
      const list = branchOrders.filter((o) => o.channel === platform);
      const gross = list.reduce((s, o) => s + o.totalAmount, 0);
      const comm = list.reduce((s, o) => s + o.aggregatorCommission, 0);
      const ded = list.reduce((s, o) => s + o.aggregatorDeductions, 0);
      const cogs = list.reduce((s, o) => s + o.totalCogs, 0);
      const expected = list.reduce((s, o) => s + o.expectedSettlement, 0);
      const actual = list.reduce((s, o) => s + o.actualSettlement, 0);
      const missingCount = list.filter(
        (o) => o.actualSettlement < o.expectedSettlement,
      ).length;
      return {
        platform,
        orders: list.length,
        gross,
        comm,
        ded,
        cogs,
        expected,
        actual,
        missingGap: expected - actual,
        missingCount,
        netContribution: actual - cogs,
      };
    });
  }, [branchOrders]);

  const selectedRecipe = recipes[simRecipeIdx] ?? recipes[0];
  const recipeIngredientCost = selectedRecipe
    ? selectedRecipe.ingredients.reduce(
        (s, ing) => s + ing.quantity * ing.unitCost,
        0,
      )
    : 0;
  const recipeTotalCost =
    recipeIngredientCost + (selectedRecipe?.packagingCost ?? 0);
  const simNewPrice = (selectedRecipe?.sellingPrice ?? 0) + simPriceDelta;
  const simNewMargin =
    simNewPrice > 0 ? ((simNewPrice - recipeTotalCost) / simNewPrice) * 100 : 0;

  return (
    <div className="space-y-5">
      {(mode === 'analytics' || mode === 'profitability') && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              {mode === 'analytics' ? (
                <BarChart3 className="h-6 w-6 text-terracotta" />
              ) : (
                <Wallet className="h-6 w-6 text-terracotta" />
              )}
              {mode === 'analytics'
                ? 'Sales Analytics'
                : 'Profitability & Contribution'}
            </h1>
            <p className="text-xs text-slate-500">
              {formatNumberIN(branchOrders.length)} completed transactions reconciled
            </p>
          </div>

          <div className={`rounded-2xl border p-5 ${cardBg}`}>
            <h2 className="text-sm font-bold">Payment Method Distribution</h2>
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="method" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                  <Bar
                    dataKey="revenue"
                    fill="#C8553D"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      {mode === 'menu-engineering' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <PieChart className="h-6 w-6 text-terracotta" />
              Recipe Costing &amp; Menu Engineering Matrix
            </h1>
            <p className="text-xs text-slate-500">
              Stars, Puzzles, Plowhorses &amp; Dogs • Plus AI Price Simulator (does not alter live prices)
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className={`rounded-2xl border p-5 ${cardBg}`}>
              <h2 className="text-sm font-bold">
                Popularity vs Contribution Matrix
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis
                      type="number"
                      dataKey="qty"
                      name="Units Sold"
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="marginPerUnit"
                      name="Margin ₹"
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter data={matrixItems} fill="#C8553D" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            {selectedRecipe && (
              <div className={`rounded-2xl border p-5 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold">
                    <Sliders className="h-4 w-4 text-terracotta" />
                    <span>Recipe Cost &amp; Price Simulator</span>
                  </h2>
                  <select
                    value={simRecipeIdx}
                    onChange={(e) => setSimRecipeIdx(Number(e.target.value))}
                    className="rounded-lg border px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    {recipes.map((r, i) => (
                      <option key={r.menuProductId} value={i}>
                        {r.menuName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  {selectedRecipe.ingredients.map((ing) => (
                    <div
                      key={ing.productId}
                      className="flex justify-between text-slate-500"
                    >
                      <span>
                        {ing.name} ({ing.quantity} {ing.unit})
                      </span>
                      <span>{formatINR(ing.quantity * ing.unitCost, 1)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t pt-2 font-semibold dark:border-zinc-800">
                    <span>Total Variable Cost (incl. Packaging)</span>
                    <span>{formatINR(recipeTotalCost, 1)}</span>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs dark:bg-zinc-800">
                  <label className="block font-semibold">
                    Simulate Price Change: {simPriceDelta >= 0 ? '+' : ''}
                    ₹{simPriceDelta} (New Price: {formatINR(simNewPrice)})
                  </label>
                  <input
                    type="range"
                    min={-50}
                    max={100}
                    step={5}
                    value={simPriceDelta}
                    onChange={(e) => setSimPriceDelta(Number(e.target.value))}
                    className="mt-2 w-full accent-terracotta"
                  />
                  <p className="mt-1 font-bold text-emerald-600">
                    Simulated Gross Margin: {simNewMargin.toFixed(1)}% (Contribution:{' '}
                    {formatINR(simNewPrice - recipeTotalCost, 1)})
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Units Sold</th>
                  <th className="px-4 py-3">Margin / Unit</th>
                  <th className="px-4 py-3">Total Contribution</th>
                  <th className="px-4 py-3">Quadrant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {matrixItems.map((m) => (
                  <tr key={m.name}>
                    <td className="px-4 py-2.5 font-semibold">{m.name}</td>
                    <td className="px-4 py-2.5">{m.qty}</td>
                    <td className="px-4 py-2.5">{formatINR(m.marginPerUnit)}</td>
                    <td className="px-4 py-2.5 font-bold">
                      {formatINR(m.totalProfit)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-terracotta/15 px-2.5 py-0.5 text-[10px] font-bold text-terracotta">
                        {m.quadrant}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'aggregators' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <CreditCard className="h-6 w-6 text-terracotta" />
              Swiggy &amp; Zomato Profit &amp; Settlement Analysis
            </h1>
            <p className="text-xs text-slate-500">
              Separates settlement deductions from COGS and flags missing payouts.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {aggregatorSummary.map((agg) => (
              <div key={agg.platform} className={`rounded-2xl border p-5 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">{agg.platform}</h2>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold dark:bg-zinc-800">
                    {formatNumberIN(agg.orders)} orders
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span>Gross Order Value</span>
                    <span className="font-semibold">{formatINR(agg.gross)}</span>
                  </div>
                  <div className="flex justify-between text-rose-600">
                    <span>Commission &amp; Deductions</span>
                    <span>-{formatINR(agg.comm + agg.ded)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Expected Settlement</span>
                    <span>{formatINR(agg.expected)}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>Actual Settlement</span>
                    <span>{formatINR(agg.actual)}</span>
                  </div>
                  <div className="flex justify-between text-amber-600">
                    <span>Missing Settlement Gap ({agg.missingCount} orders)</span>
                    <span>{formatINR(agg.missingGap)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 text-sm font-bold text-emerald-600 dark:border-zinc-800">
                    <span>Net Contribution (after COGS)</span>
                    <span>{formatINR(agg.netContribution)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {mode === 'expenses' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Receipt className="h-6 w-6 text-terracotta" />
            Expense Management
          </h1>
          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {expenses.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 font-semibold">{e.category}</td>
                    <td className="px-4 py-3">{e.description}</td>
                    <td className="px-4 py-3 font-bold">{formatINR(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
