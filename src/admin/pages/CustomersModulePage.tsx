import {
  Award,
  MessageSquare,
  Send,
  Star,
  Tags,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePlatformStore } from '../../store/usePlatformStore';
import { formatINR, formatISTDate, formatNumberIN } from '../../utils/format';

export type CustomerViewMode =
  | 'customers'
  | 'loyalty'
  | 'segments'
  | 'whatsapp'
  | 'reviews';

const DAY_MS = 86_400_000;

export function CustomersModulePage({ mode }: { mode: CustomerViewMode }) {
  const customers = usePlatformStore((s) => s.customers);
  const loyaltyLedger = usePlatformStore((s) => s.loyaltyLedger);
  const reviews = usePlatformStore((s) => s.reviews);
  const publishReviewReply = usePlatformStore((s) => s.publishReviewReply);
  const settings = usePlatformStore((s) => s.settings);
  const darkMode = usePlatformStore((s) => s.darkMode);

  const [search, setSearch] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  const now = Date.now();
  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers.slice(0, 50);
    return customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.email.toLowerCase().includes(q),
      )
      .slice(0, 50);
  }, [customers, search]);

  const segments = useMemo(() => {
    return [
      {
        name: 'VIP & High-Spending',
        count: customers.filter((c) => c.totalSpend >= 5000).length,
        desc: 'Lifetime spend ≥ ₹5,000',
      },
      {
        name: 'Loyal & Regular',
        count: customers.filter((c) => c.totalVisits >= 4).length,
        desc: '4+ visits recorded',
      },
      {
        name: 'New Customers',
        count: customers.filter((c) => c.totalVisits === 1).length,
        desc: 'First visit only — send welcome offer',
      },
      {
        name: 'Inactive (30+ Days)',
        count: customers.filter(
          (c) => c.lastVisit < now - 30 * DAY_MS && c.lastVisit >= now - 90 * DAY_MS,
        ).length,
        desc: 'Eligible for win-back WhatsApp campaign',
      },
      {
        name: 'Lost (90+ Days)',
        count: customers.filter((c) => c.lastVisit < now - 90 * DAY_MS).length,
        desc: 'Requires high-value reactivation offer',
      },
      {
        name: 'Birthday This Week',
        count: customers.filter((c) => c.birthday === '12-28').length,
        desc: 'Auto-trigger birthday bonus points',
      },
    ];
  }, [customers, now]);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
          {toast}
        </div>
      )}

      {mode === 'customers' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold">
                <Users className="h-6 w-6 text-terracotta" />
                Customer CRM Directory
              </h1>
              <p className="text-xs text-slate-500">
                {formatNumberIN(customers.length)} unified profiles linked across QR orders &amp; POS
              </p>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email…"
              className="w-64 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Visits</th>
                  <th className="px-4 py-3">Total Spend</th>
                  <th className="px-4 py-3">Loyalty Pts</th>
                  <th className="px-4 py-3">Last Visit</th>
                  <th className="px-4 py-3">Consent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredCustomers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-[11px] text-slate-400">+91 {c.phone}</p>
                    </td>
                    <td className="px-4 py-2.5">{c.totalVisits}</td>
                    <td className="px-4 py-2.5 font-bold">{formatINR(c.totalSpend)}</td>
                    <td className="px-4 py-2.5 font-semibold text-terracotta">
                      {c.loyaltyBalance} pts
                    </td>
                    <td className="px-4 py-2.5">{formatISTDate(c.lastVisit)}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          c.marketingConsent
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {c.marketingConsent ? 'Opted In' : 'Opted Out'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'loyalty' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Award className="h-6 w-6 text-terracotta" />
              Loyalty &amp; Rewards Ledger
            </h1>
            <p className="text-xs text-slate-500">
              Earn {settings.loyaltyEarnPer100} pts per ₹100 • 1 pt = ₹{settings.loyaltyRedeemValuePerPoint} • Tiers: Bronze, Silver, Gold, Platinum
            </p>
          </div>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Points</th>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {loyaltyLedger.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-semibold">{l.customerName}</td>
                    <td className="px-4 py-2.5">{l.type}</td>
                    <td
                      className={`px-4 py-2.5 font-bold ${
                        l.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {l.points >= 0 ? `+${l.points}` : l.points}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{l.invoiceId}</td>
                    <td className="px-4 py-2.5 text-slate-500">{l.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'segments' && (
        <>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Tags className="h-6 w-6 text-terracotta" />
            Customer Segmentation
          </h1>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {segments.map((seg) => (
              <div key={seg.name} className={`rounded-2xl border p-5 ${cardBg}`}>
                <p className="text-sm font-bold">{seg.name}</p>
                <p className="mt-1 text-2xl font-bold text-terracotta">
                  {formatNumberIN(seg.count)}
                </p>
                <p className="mt-1 text-xs text-slate-500">{seg.desc}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {mode === 'whatsapp' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <MessageSquare className="h-6 w-6 text-terracotta" />
              WhatsApp Retention Automation (Demo Sim)
            </h1>
            <p className="text-xs text-slate-500">
              Consent-validated triggers with duplicate-send protection. Real sending disabled in Demo Mode.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              { name: 'Welcome Offer (First Visit)', status: true, sent: 148, conv: '24%' },
              { name: '30-Day Inactive Win-Back', status: true, sent: 62, conv: '18%' },
              { name: 'Birthday Bonus + Free Pastry', status: true, sent: 31, conv: '42%' },
              { name: 'Post-Purchase Feedback & Review', status: true, sent: 310, conv: '19%' },
            ].map((rule) => (
              <div key={rule.name} className={`rounded-2xl border p-4 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{rule.name}</p>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                    Active (Sim)
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Simulated Sends: {rule.sent} • Conversion: {rule.conv}
                </p>
              </div>
            ))}
          </div>
        </>
      )}

      {mode === 'reviews' && (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Star className="h-6 w-6 text-terracotta" />
              Google Business &amp; QR Reviews
            </h1>
            <p className="text-xs text-slate-500">
              AI reply drafts require owner approval before external publishing.
            </p>
          </div>

          <div className="space-y-3">
            {reviews.map((rev) => {
              const draft = replyDrafts[rev.id] ?? rev.replyDraft ?? '';
              return (
                <div key={rev.id} className={`rounded-2xl border p-5 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{rev.customerName}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {rev.source}
                      </span>
                      <span className="text-xs font-bold text-amber-500">
                        {'★'.repeat(rev.rating)}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        rev.sentiment === 'Negative'
                          ? 'bg-rose-500/15 text-rose-600'
                          : 'bg-emerald-500/10 text-emerald-600'
                      }`}
                    >
                      {rev.sentiment}
                    </span>
                  </div>
                  <p className="mt-2 text-xs">{rev.comment}</p>

                  {rev.replyPublished ? (
                    <div className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                      <span className="font-bold">Published Reply:</span>{' '}
                      {rev.replyPublished}
                    </div>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [rev.id]: e.target.value,
                          }))
                        }
                        placeholder="Write or edit AI reply draft…"
                        className="flex-1 rounded-xl border px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!draft.trim()) return;
                          publishReviewReply(rev.id, draft);
                          setToast(`Approved & saved reply for ${rev.customerName}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-terracotta px-3.5 py-2 text-xs font-semibold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Approve Reply</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
