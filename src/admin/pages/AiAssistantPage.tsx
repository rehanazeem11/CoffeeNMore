import { Bot, Clock, MessageSquare, Send, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { usePlatformStore } from '../../store/usePlatformStore';
import { formatINR, formatNumberIN } from '../../utils/format';

interface ChatMessage {
  id: string;
  sender: 'owner' | 'assistant';
  text: string;
  link?: { label: string; to: string };
  timestamp: number;
}

const SUGGESTED_QUESTIONS = [
  'How much did I sell last Sunday?',
  'What was my profit yesterday?',
  'Which item generated the highest profit?',
  'What should I order tomorrow?',
  'Which products are about to expire?',
  'How much did Swiggy charge this month?',
  'Which customers have not visited in 30 days?',
  'How much money did I lose through wastage?',
];

export function AiAssistantPage() {
  const orders = usePlatformStore((s) => s.orders);
  const products = usePlatformStore((s) => s.products);
  const batches = usePlatformStore((s) => s.batches);
  const customers = usePlatformStore((s) => s.customers);
  const wastage = usePlatformStore((s) => s.wastage);
  const settings = usePlatformStore((s) => s.settings);
  const updateSettings = usePlatformStore((s) => s.updateSettings);
  const darkMode = usePlatformStore((s) => s.darkMode);

  const [mode, setMode] = useState<'chat' | 'whatsapp' | 'schedule'>('chat');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text: 'Namaste! I am your Cafe Chalte Chalte AI Business Assistant. Ask me anything about revenue, profit, Swiggy/Zomato commissions, expiring imports, wastage, or tomorrow’s purchase orders (English or Hinglish).',
      timestamp: Date.now(),
    },
  ]);

  const answerQuery = (query: string): Omit<ChatMessage, 'id' | 'timestamp'> => {
    const q = query.toLowerCase();
    const now = Date.now();
    const DAY_MS = 86_400_000;

    if (q.includes('sunday') || q.includes('itvaar') || q.includes('sell')) {
      const last7 = orders.filter((o) => o.createdAt >= now - 7 * DAY_MS);
      const sundayOrders = last7.filter(
        (o) => new Date(o.createdAt).getDay() === 0,
      );
      const rev = sundayOrders.reduce((s, o) => s + o.totalAmount, 0);
      return {
        sender: 'assistant',
        text: `Last Sunday recorded ${formatNumberIN(sundayOrders.length)} orders totaling ${formatINR(rev)} across Dine-in, Takeaway, and Aggregators.`,
        link: { label: 'Open Sales Analytics', to: '/admin/analytics' },
      };
    }

    if (q.includes('profit') && (q.includes('yesterday') || q.includes('kal'))) {
      const start = new Date(now - DAY_MS);
      start.setHours(0, 0, 0, 0);
      const end = start.getTime() + DAY_MS;
      const yOrders = orders.filter(
        (o) => o.createdAt >= start.getTime() && o.createdAt < end,
      );
      const rev = yOrders.reduce((s, o) => s + o.totalAmount, 0);
      const cogs = yOrders.reduce((s, o) => s + o.totalCogs, 0);
      const agg = yOrders.reduce((s, o) => s + o.aggregatorCommission, 0);
      return {
        sender: 'assistant',
        text: `Yesterday (${yOrders.length} orders): Revenue ${formatINR(rev)}, COGS ${formatINR(cogs)}, Aggregator Fees ${formatINR(agg)} → Estimated Gross Profit: ${formatINR(rev - cogs - agg)}.`,
        link: { label: 'View Profitability', to: '/admin/profitability' },
      };
    }

    if (q.includes('highest profit') || q.includes('most profitable')) {
      const map = new Map<string, number>();
      for (const o of orders) {
        for (const item of o.items) {
          map.set(
            item.name,
            (map.get(item.name) ?? 0) +
              (item.unitPrice - item.unitCost) * item.quantity,
          );
        }
      }
      const top = Array.from(map.entries()).sort((a, b) => b[1] - a[1])[0];
      return {
        sender: 'assistant',
        text: top
          ? `Highest profit contributor over the last 90 days is "${top[0]}" with ${formatINR(top[1])} in gross contribution.`
          : 'No item profitability data available yet.',
        link: { label: 'Open Menu Engineering', to: '/admin/menu-engineering' },
      };
    }

    if (q.includes('expire') || q.includes('expiry')) {
      const exp20 = batches.filter(
        (b) => b.expiryAt > now && b.expiryAt <= now + 20 * DAY_MS,
      );
      const val = exp20.reduce((s, b) => s + b.remainingQty * b.purchaseCost, 0);
      return {
        sender: 'assistant',
        text: `There are ${exp20.length} imported product batches expiring within 20 days (${formatINR(val)} cost at risk). I recommend launching a 20% clearance bundle with coupon CLEAR20.`,
        link: { label: 'Open Batch & Expiry', to: '/admin/expiry' },
      };
    }

    if (q.includes('order tomorrow') || q.includes('low stock') || q.includes('kya mangwana')) {
      const low = products.filter((p) => p.currentStock <= p.minStock);
      return {
        sender: 'assistant',
        text: `${low.length} items are below minimum stock, led by ${low.slice(0, 3).map((l) => `${l.name} (${l.currentStock} ${l.unit})`).join(', ')}. Draft PO-2026-104 (300 L Fresh Whole Milk) is awaiting your approval.`,
        link: { label: 'Review Purchase Orders', to: '/admin/purchases' },
      };
    }

    if (q.includes('swiggy') || q.includes('zomato')) {
      const mStart = new Date(now);
      mStart.setDate(1);
      mStart.setHours(0, 0, 0, 0);
      const swiggy = orders.filter(
        (o) => o.channel === 'Swiggy' && o.createdAt >= mStart.getTime(),
      );
      const comm = swiggy.reduce((s, o) => s + o.aggregatorCommission, 0);
      const rev = swiggy.reduce((s, o) => s + o.totalAmount, 0);
      return {
        sender: 'assistant',
        text: `This month on Swiggy (${swiggy.length} orders): Gross Sales ${formatINR(rev)}, Commission & Deductions ${formatINR(comm)}.`,
        link: { label: 'Open Aggregator Analytics', to: '/admin/aggregators' },
      };
    }

    if (q.includes('30 days') || q.includes('inactive') || q.includes('customer')) {
      const inactive = customers.filter(
        (c) => c.lastVisit < now - 30 * DAY_MS,
      );
      return {
        sender: 'assistant',
        text: `${inactive.length} customers have not visited in 30+ days. You can target them with an automated WhatsApp win-back campaign.`,
        link: { label: 'Open Customer CRM', to: '/admin/customers' },
      };
    }

    if (q.includes('wastage') || q.includes('waste')) {
      const total = wastage.reduce((s, w) => s + w.cost, 0);
      return {
        sender: 'assistant',
        text: `Recorded wastage cost across ${wastage.length} log entries is ${formatINR(total)}, primarily from Fresh Whole Milk and Cultured Butter Croissants.`,
        link: { label: 'Open Wastage Management', to: '/admin/wastage' },
      };
    }

    const totalRev30 = orders
      .filter((o) => o.createdAt >= now - 30 * DAY_MS)
      .reduce((s, o) => s + o.totalAmount, 0);
    return {
      sender: 'assistant',
      text: `Over the last 30 days, Cafe Chalte Chalte processed ${formatNumberIN(orders.filter((o) => o.createdAt >= now - 30 * DAY_MS).length)} orders for ${formatINR(totalRev30)} in revenue. Try asking about profit, Swiggy fees, expiring stock, or tomorrow's order!`,
      link: { label: 'View Executive Dashboard', to: '/admin' },
    };
  };

  const handleSend = (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query) return;
    const ownerMsg: ChatMessage = {
      id: `q-${Date.now()}`,
      sender: 'owner',
      text: query,
      timestamp: Date.now(),
    };
    const reply = answerQuery(query);
    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      ...reply,
      timestamp: Date.now() + 1,
    };
    setMessages((prev) => [...prev, ownerMsg, botMsg]);
    if (!textToSend) setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSend();
  };

  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">AI WhatsApp Owner Assistant</h1>
          <p className="text-xs text-slate-500">
            Controlled business intelligence queries (Demo Simulation • English &amp; Hinglish)
          </p>
        </div>

        <div className="flex gap-1.5 rounded-xl bg-slate-200/70 p-1 dark:bg-zinc-800">
          {(
            [
              { id: 'chat', label: 'In-App Chat', icon: Bot },
              { id: 'whatsapp', label: 'WhatsApp Sim', icon: MessageSquare },
              { id: 'schedule', label: '10:30 PM Report', icon: Clock },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === t.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {mode === 'schedule' ? (
        <div className={`rounded-2xl border p-6 ${cardBg}`}>
          <h2 className="text-base font-bold">
            Automated Daily WhatsApp Report (Meta Cloud API / Demo Sim)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Default delivery at 10:30 PM IST to authorised owner numbers only.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold">
                Delivery Time (IST)
              </label>
              <input
                type="time"
                value={settings.dailyReportTimeIST}
                onChange={(e) =>
                  updateSettings({ dailyReportTimeIST: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">
                Authorised Owner WhatsApp
              </label>
              <input
                type="text"
                value={settings.dailyReportRecipients.join(', ')}
                onChange={(e) =>
                  updateSettings({
                    dailyReportRecipients: e.target.value
                      .split(',')
                      .map((s) => s.trim()),
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-emerald-500/20 bg-emerald-50/70 p-4 text-xs text-slate-800 dark:bg-emerald-950/30 dark:text-zinc-200">
            <p className="font-bold text-emerald-700 dark:text-emerald-400">
              Preview — Daily Report ({settings.dailyReportTimeIST} IST)
            </p>
            <p className="mt-2 whitespace-pre-line leading-relaxed">
              {`☕ *Cafe Chalte Chalte Daily Summary*\n• Total Orders (Last 24h): ${orders.filter((o) => o.createdAt >= Date.now() - 86_400_000).length}\n• Low Stock Alert: Fresh Whole Milk (14 L)\n• Expiry Alert: 12 imported batches in 20 days\n• Recommendation: Approve PO-2026-104 before 9 AM.`}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div
            className={`flex h-[520px] flex-col rounded-2xl border lg:col-span-2 ${
              mode === 'whatsapp'
                ? 'border-emerald-600/30 bg-[#ECE5DD] text-slate-900'
                : cardBg
            }`}
          >
            {mode === 'whatsapp' && (
              <div className="flex items-center justify-between rounded-t-2xl bg-[#075E54] px-4 py-3 text-white">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-5 w-5 text-emerald-300" />
                  <div>
                    <p className="text-xs font-bold">Cafe Chalte Chalte Owner Bot</p>
                    <p className="text-[10px] text-emerald-200">
                      Simulated Meta WhatsApp Cloud API
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${
                    m.sender === 'owner' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
                      m.sender === 'owner'
                        ? mode === 'whatsapp'
                          ? 'bg-[#DCF8C6] text-slate-900'
                          : 'bg-terracotta text-white'
                        : mode === 'whatsapp'
                          ? 'bg-white text-slate-900'
                          : darkMode
                            ? 'bg-zinc-800 text-zinc-100'
                            : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.link && (
                      <Link
                        to={m.link.to}
                        className="mt-2 inline-block font-bold text-terracotta underline"
                      >
                        {m.link.label} →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-slate-200/70 p-3 dark:border-zinc-800"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask in English or Hinglish (e.g. Kal ka profit kya tha?)…"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-terracotta"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-hover"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>

          <div className={`rounded-2xl border p-4 ${cardBg}`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Suggested Owner Queries
            </h3>
            <div className="mt-3 space-y-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="w-full rounded-xl border border-slate-200/80 p-2.5 text-left text-xs font-medium transition hover:border-terracotta hover:bg-terracotta/5 dark:border-zinc-800"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
