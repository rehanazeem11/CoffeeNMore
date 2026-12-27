import {
  Calendar,
  Copy,
  Megaphone,
  Percent,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { usePlatformStore } from '../../store/usePlatformStore';
import type { ContentDraft } from '../../types/platform';
import { formatINR, formatISTDate } from '../../utils/format';

export type MarketingViewMode =
  | 'content'
  | 'marketing'
  | 'calendar'
  | 'coupons'
  | 'roi';

export function MarketingModulePage({ mode }: { mode: MarketingViewMode }) {
  const contentDrafts = usePlatformStore((s) => s.contentDrafts);
  const campaigns = usePlatformStore((s) => s.campaigns);
  const coupons = usePlatformStore((s) => s.coupons);
  const products = usePlatformStore((s) => s.products);
  const addContentDraft = usePlatformStore((s) => s.addContentDraft);
  const updateContentStatus = usePlatformStore((s) => s.updateContentStatus);
  const createCoupon = usePlatformStore((s) => s.createCoupon);
  const createCampaign = usePlatformStore((s) => s.createCampaign);
  const darkMode = usePlatformStore((s) => s.darkMode);

  const [genProduct, setGenProduct] = useState('Dubai Pistachio Kunafa Chocolate');
  const [genType, setGenType] = useState<ContentDraft['type']>('Instagram Caption');
  const [genLang, setGenLang] = useState<ContentDraft['language']>('English');
  const genTone: ContentDraft['tone'] = 'Warm Editorial';
  const [toast, setToast] = useState('');

  // Coupon form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnVal, setCpnVal] = useState(15);

  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  };

  const handleGenerateContent = (e: FormEvent) => {
    e.preventDefault();
    const body =
      genLang === 'Hinglish'
        ? `Indiranagar mein naya obsession: ${genProduct}! Aaj hi Cafe Chalte Chalte aaiye aur table QR scan karke order karein.`
        : genLang === 'Hindi'
          ? `सू कॉफी में पेश है ${genProduct} — आज ही आएं और ताज़ी कॉफी के साथ इसका आनंद लें।`
          : `Freshly curated at Cafe Chalte Chalte: ${genProduct}. Pair it with our single-estate pour-over this week.`;

    addContentDraft({
      title: `${genType} — ${genProduct}`,
      type: genType,
      language: genLang,
      tone: genTone,
      status: 'Pending Approval',
      productName: genProduct,
      body,
      hashtags: ['#CafeChalteChalte', '#SpecialtyCoffee', '#Bengaluru'],
    });
    notify('Generated new content draft (Pending Approval).');
  };

  const handleCreateCoupon = (e: FormEvent) => {
    e.preventDefault();
    const clean = cpnCode.trim().toUpperCase();
    if (!clean) return;
    createCoupon({
      code: clean,
      type: 'percent',
      value: cpnVal,
      minBill: 400,
      maxDiscount: 250,
      usageLimit: 200,
      expiresAt: Date.now() + 30 * 86_400_000,
      active: true,
    });
    setCpnCode('');
    notify(`Created coupon ${clean} (${cpnVal}% off)!`);
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
          {toast}
        </div>
      )}

      {mode === 'content' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Sparkles className="h-6 w-6 text-terracotta" />
              AI Social Media Content Studio
            </h1>
            <p className="text-xs text-slate-500">
              Generate captions, Reel scripts &amp; WhatsApp promos in English, Hindi, or Hinglish. Publishing requires approval &amp; Meta credentials.
            </p>
          </div>

          <form
            onSubmit={handleGenerateContent}
            className={`grid grid-cols-1 gap-3 rounded-2xl border p-4 sm:grid-cols-5 ${cardBg}`}
          >
            <select
              value={genProduct}
              onChange={(e) => setGenProduct(e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800 sm:col-span-2"
            >
              {products
                .filter((p) => p.kind !== 'ingredient')
                .slice(0, 25)
                .map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
            </select>
            <select
              value={genType}
              onChange={(e) => setGenType(e.target.value as ContentDraft['type'])}
              className="rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            >
              <option value="Instagram Caption">Instagram Caption</option>
              <option value="Reel Script (15s)">Reel Script (15s)</option>
              <option value="Reel Script (30s)">Reel Script (30s)</option>
              <option value="WhatsApp Promo">WhatsApp Promo</option>
              <option value="Story Sequence">Story Sequence</option>
            </select>
            <select
              value={genLang}
              onChange={(e) => setGenLang(e.target.value as ContentDraft['language'])}
              className="rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            >
              <option value="English">English</option>
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-terracotta px-4 py-2 text-xs font-semibold text-white"
            >
              Generate Draft
            </button>
          </form>

          <div className="space-y-3">
            {contentDrafts.map((d) => (
              <div key={d.id} className={`rounded-2xl border p-5 ${cardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{d.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {d.type} • {d.language} • {d.tone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200">
                      {d.status}
                    </span>
                    {d.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => updateContentStatus(d.id, 'Approved')}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(d.body);
                        notify('Copied draft to clipboard.');
                      }}
                      className="rounded-lg border p-1.5 dark:border-zinc-700"
                      title="Copy"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed">{d.body}</p>
                <p className="mt-2 text-[11px] font-semibold text-terracotta">
                  {d.hashtags.join(' ')}
                </p>
              </div>
            ))}
          </div>
        </>
      )}

      {(mode === 'marketing' || mode === 'roi') && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold">
                {mode === 'roi' ? (
                  <TrendingUp className="h-6 w-6 text-terracotta" />
                ) : (
                  <Megaphone className="h-6 w-6 text-terracotta" />
                )}
                {mode === 'roi' ? 'Marketing ROI & ROAS' : 'Campaign Manager'}
              </h1>
              <p className="text-xs text-slate-500">
                ROAS = Attributed Revenue / Ad Spend • Handles zero-cost campaigns safely
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                createCampaign({
                  name: 'Weekend Specialty Coffee Drop',
                  platform: 'Instagram',
                  status: 'Active',
                  budget: 5000,
                  spent: 0,
                  startDate: Date.now(),
                  endDate: Date.now() + 7 * 86_400_000,
                  couponCode: 'SOOWEEKEND',
                  attributedOrders: 0,
                  attributedRevenue: 0,
                  newCustomers: 0,
                });
                notify('Created Weekend Specialty Coffee Drop campaign!');
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-terracotta px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Campaign</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {campaigns.map((c) => {
              const roas = c.spent > 0 ? (c.attributedRevenue / c.spent).toFixed(2) : '∞';
              const estContrib = c.attributedRevenue * 0.62;
              const roi =
                c.spent > 0
                  ? (((estContrib - c.spent) / c.spent) * 100).toFixed(0)
                  : 'N/A';
              return (
                <div key={c.id} className={`rounded-2xl border p-5 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-terracotta/15 px-2.5 py-0.5 text-[10px] font-bold text-terracotta">
                      {c.platform}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {c.status}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold">{c.name}</h3>
                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span>Ad Spend</span>
                      <span>{formatINR(c.spent)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Attributed Revenue</span>
                      <span className="font-bold">{formatINR(c.attributedRevenue)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-600">
                      <span>ROAS / ROI</span>
                      <span className="font-bold">
                        {roas}x / {roi}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {mode === 'calendar' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Calendar className="h-6 w-6 text-terracotta" />
            Content Calendar
          </h1>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {contentDrafts.map((d) => (
              <div key={d.id} className={`rounded-2xl border p-4 ${cardBg}`}>
                <p className="text-[11px] font-bold text-terracotta">
                  {formatISTDate(d.scheduledFor ?? d.createdAt)}
                </p>
                <p className="mt-1 text-sm font-bold">{d.title}</p>
                <p className="mt-1 text-xs text-slate-500">{d.status}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {mode === 'coupons' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Percent className="h-6 w-6 text-terracotta" />
            Coupon Management (Connected to QR Checkout)
          </h1>

          <form
            onSubmit={handleCreateCoupon}
            className={`flex flex-wrap gap-3 rounded-2xl border p-4 ${cardBg}`}
          >
            <input
              type="text"
              value={cpnCode}
              onChange={(e) => setCpnCode(e.target.value)}
              placeholder="Code (e.g. LATTE20)"
              className="rounded-xl border px-3 py-2 text-xs uppercase dark:border-zinc-700 dark:bg-zinc-800"
            />
            <input
              type="number"
              min={5}
              max={75}
              value={cpnVal}
              onChange={(e) => setCpnVal(Number(e.target.value) || 10)}
              className="w-24 rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="submit"
              className="rounded-xl bg-terracotta px-4 py-2 text-xs font-semibold text-white"
            >
              Create % Coupon
            </button>
          </form>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Min Bill</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Expires</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-mono font-bold text-terracotta">
                      {c.code}
                    </td>
                    <td className="px-4 py-2.5">
                      {c.type === 'percent' ? `${c.value}%` : formatINR(c.value)}
                    </td>
                    <td className="px-4 py-2.5">{formatINR(c.minBill)}</td>
                    <td className="px-4 py-2.5">
                      {c.usedCount} / {c.usageLimit}
                    </td>
                    <td className="px-4 py-2.5">{formatISTDate(c.expiresAt)}</td>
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
