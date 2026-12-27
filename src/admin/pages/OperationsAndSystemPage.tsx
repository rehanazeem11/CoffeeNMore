import {
  Activity,
  Download,
  FileSpreadsheet,
  Globe,
  History,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Table2,
  Upload,
  Utensils,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCafeStore } from '../../store/useCafeStore';
import { usePlatformStore } from '../../store/usePlatformStore';
import { VALID_TABLES } from '../../types/cafe';
import { exportToCSV, formatINR, formatISTDateTime } from '../../utils/format';

export type OpsSystemMode =
  | 'live'
  | 'orders'
  | 'tables'
  | 'menu'
  | 'reports'
  | 'staff'
  | 'integrations'
  | 'audit'
  | 'settings';

export function OperationsAndSystemPage({ mode }: { mode: OpsSystemMode }) {
  const orders = usePlatformStore((s) => s.orders);
  const products = usePlatformStore((s) => s.products);
  const staff = usePlatformStore((s) => s.staff);
  const integrations = usePlatformStore((s) => s.integrations);
  const auditLogs = usePlatformStore((s) => s.auditLogs);
  const settings = usePlatformStore((s) => s.settings);
  const updateSettings = usePlatformStore((s) => s.updateSettings);
  const setIntegrationMode = usePlatformStore((s) => s.setIntegrationMode);
  const addAuditLog = usePlatformStore((s) => s.addAuditLog);
  const darkMode = usePlatformStore((s) => s.darkMode);

  const sessions = useCafeStore((s) => s.sessions);

  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [toast, setToast] = useState('');

  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  };

  const handleCsvUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const rows = text
        .split(/\r?\n/)
        .filter(Boolean)
        .slice(0, 6)
        .map((line) => line.split(','));
      setCsvPreview(rows);
      addAuditLog('PETPOOJA_CSV_PREVIEW', 'Integrations', `Previewed ${file.name}`);
      notify(`Parsed ${rows.length} preview rows from ${file.name}`);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
          {toast}
        </div>
      )}

      {(mode === 'live' || mode === 'orders') && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            {mode === 'live' ? (
              <Activity className="h-6 w-6 text-terracotta" />
            ) : (
              <ShoppingBag className="h-6 w-6 text-terracotta" />
            )}
            {mode === 'live' ? 'Live Activity Feed' : 'Order History & Live Orders'}
          </h1>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Time (IST)</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {orders.slice(0, 35).map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-mono text-[11px] font-bold">
                      {o.invoiceNumber}
                    </td>
                    <td className="px-4 py-2.5">{formatISTDateTime(o.createdAt)}</td>
                    <td className="px-4 py-2.5">{o.channel}</td>
                    <td className="px-4 py-2.5">{o.customerName ?? 'Guest'}</td>
                    <td className="px-4 py-2.5">{o.paymentMethod}</td>
                    <td className="px-4 py-2.5 font-bold">{formatINR(o.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'tables' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Table2 className="h-6 w-6 text-terracotta" />
            Table Management (D1 – D10)
          </h1>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {VALID_TABLES.map((t) => {
              const s = sessions[t];
              const activeKots = s?.orders.length ?? 0;
              const cartCount = s?.cart.reduce((sum, c) => sum + c.quantity, 0) ?? 0;
              const occupied = activeKots > 0 || cartCount > 0;
              return (
                <Link
                  key={t}
                  to={`/t/${t}`}
                  className={`rounded-2xl border p-4 transition hover:border-terracotta ${cardBg}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold">{t}</span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        occupied ? 'bg-terracotta' : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {occupied
                      ? `${activeKots} KOTs • ${cartCount} in tray`
                      : 'Available'}
                  </p>
                </Link>
              );
            })}
          </div>
        </>
      )}

      {mode === 'menu' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Utensils className="h-6 w-6 text-terracotta" />
            Cafe Menu Catalog ({products.filter((p) => p.kind === 'cafe').length} items)
          </h1>
          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Food Cost</th>
                  <th className="px-4 py-3">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {products
                  .filter((p) => p.kind === 'cafe')
                  .map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                      <td className="px-4 py-2.5">{p.category}</td>
                      <td className="px-4 py-2.5 font-bold">{formatINR(p.sellingPrice)}</td>
                      <td className="px-4 py-2.5">{formatINR(p.purchasePrice)}</td>
                      <td className="px-4 py-2.5">{p.currentStock}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'reports' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <FileSpreadsheet className="h-6 w-6 text-terracotta" />
            Reports &amp; Exports
          </h1>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Daily & 90-Day Sales Report',
                fn: () =>
                  exportToCSV(
                    'soo-sales-report.csv',
                    orders.slice(0, 1000).map((o) => ({
                      Invoice: o.invoiceNumber,
                      Channel: o.channel,
                      Payment: o.paymentMethod,
                      Subtotal: o.subtotal,
                      GST: o.gstAmount,
                      Total: o.totalAmount,
                      COGS: o.totalCogs,
                    })),
                  ),
              },
              {
                title: 'Inventory Valuation Report',
                fn: () =>
                  exportToCSV(
                    'soo-inventory-valuation.csv',
                    products.map((p) => ({
                      SKU: p.sku,
                      Name: p.name,
                      Stock: p.currentStock,
                      UnitCost: p.purchasePrice,
                      TotalValue: p.currentStock * p.purchasePrice,
                    })),
                  ),
              },
              {
                title: 'Print Executive Summary',
                fn: () => window.print(),
              },
            ].map((rep) => (
              <button
                key={rep.title}
                type="button"
                onClick={rep.fn}
                className={`flex items-center justify-between rounded-2xl border p-5 text-left transition hover:border-terracotta ${cardBg}`}
              >
                <span className="text-sm font-bold">{rep.title}</span>
                <Download className="h-4 w-4 text-terracotta" />
              </button>
            ))}
          </div>
        </>
      )}

      {mode === 'staff' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <ShieldCheck className="h-6 w-6 text-terracotta" />
            Staff &amp; Role-Based Access Control
          </h1>
          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {staff.map((st) => (
                  <tr key={st.id}>
                    <td className="px-4 py-3 font-semibold">{st.name}</td>
                    <td className="px-4 py-3">{st.email}</td>
                    <td className="px-4 py-3 font-mono text-[11px] font-bold text-terracotta">
                      {st.role}
                    </td>
                    <td className="px-4 py-3">{formatISTDateTime(st.lastLogin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'integrations' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Globe className="h-6 w-6 text-terracotta" />
              Petpooja POS &amp; External Integrations
            </h1>
            <p className="text-xs text-slate-500">
              Petpooja supports Mode 1 (Demo), Mode 2 (CSV/Excel Report Import), and Mode 3 (Authorised API Adapter).
            </p>
          </div>

          <div className={`rounded-2xl border p-5 ${cardBg}`}>
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Upload className="h-4 w-4 text-terracotta" />
              <span>Petpooja Report Import (Mode 2 — CSV Preview)</span>
            </h2>
            <input
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              className="mt-3 block text-xs"
            />
            {csvPreview.length > 0 && (
              <div className="mt-3 overflow-x-auto rounded-xl border p-2 text-[11px] dark:border-zinc-800">
                {csvPreview.map((r, i) => (
                  <div key={i} className="truncate font-mono">
                    {r.join(' | ')}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {integrations.map((intg) => (
              <div key={intg.id} className={`rounded-2xl border p-4 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{intg.name}</p>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-600">
                    {intg.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{intg.description}</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    Last sync: {formatISTDateTime(intg.lastSyncAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIntegrationMode(intg.id, 'Demo Mode');
                      notify(`Tested ${intg.name} connection (Demo Mode).`);
                    }}
                    className="rounded-lg border px-2.5 py-1 font-semibold hover:bg-slate-100 dark:border-zinc-700"
                  >
                    Test Connection
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {mode === 'audit' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <History className="h-6 w-6 text-terracotta" />
            System Audit Logs
          </h1>
          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {auditLogs.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5">{formatISTDateTime(a.createdAt)}</td>
                    <td className="px-4 py-2.5 font-semibold">{a.actorName}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{a.action}</td>
                    <td className="px-4 py-2.5">{a.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'settings' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Settings className="h-6 w-6 text-terracotta" />
            Central Business Settings
          </h1>
          <div className={`grid grid-cols-1 gap-4 rounded-2xl border p-5 sm:grid-cols-2 ${cardBg}`}>
            <div>
              <label className="block text-xs font-semibold">Business Name</label>
              <input
                type="text"
                value={settings.businessName}
                onChange={(e) => updateSettings({ businessName: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">GSTIN</label>
              <input
                type="text"
                value={settings.gstNumber}
                onChange={(e) => updateSettings({ gstNumber: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">GST Rate (%)</label>
              <input
                type="number"
                value={settings.gstPct}
                onChange={(e) => updateSettings({ gstPct: Number(e.target.value) || 0 })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">Service Charge (%)</label>
              <input
                type="number"
                value={settings.serviceChargePct}
                onChange={(e) =>
                  updateSettings({ serviceChargePct: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">
                Loyalty Earn (pts per ₹100)
              </label>
              <input
                type="number"
                value={settings.loyaltyEarnPer100}
                onChange={(e) =>
                  updateSettings({ loyaltyEarnPer100: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">
                Daily WhatsApp Report Time (IST)
              </label>
              <input
                type="time"
                value={settings.dailyReportTimeIST}
                onChange={(e) =>
                  updateSettings({ dailyReportTimeIST: e.target.value })
                }
                className="mt-1 w-full rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
