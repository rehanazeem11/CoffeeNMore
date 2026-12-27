import { ChefHat, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DietaryBadge } from '../components/DietaryBadge';
import { FloatingDemoTools } from '../components/FloatingDemoTools';
import { subscribeToCrossTabSync, useCafeStore } from '../store/useCafeStore';
import {
  VALID_TABLES,
  type KOTOrder,
  type KOTStatus,
} from '../types/cafe';

const COLUMNS: Array<{
  status: KOTStatus;
  title: string;
  accent: string;
  actionLabel?: string;
}> = [
  {
    status: 'Placed',
    title: 'New Orders',
    accent: 'border-terracotta/40 bg-terracotta-light/60',
    actionLabel: 'Start Cooking',
  },
  {
    status: 'Preparing',
    title: 'Preparing',
    accent: 'border-egg/40 bg-egg-light/70',
    actionLabel: 'Mark Ready',
  },
  {
    status: 'Ready',
    title: 'Ready to Serve',
    accent: 'border-sage/40 bg-sage-light/80',
    actionLabel: 'Complete',
  },
  {
    status: 'Served',
    title: 'Served',
    accent: 'border-espresso/15 bg-cream-100/80',
  },
];

function playOrderPing() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore autoplay restrictions
  }
}

export function KitchenPage() {
  const sessions = useCafeStore((s) => s.sessions);
  const advanceKotStatus = useCafeStore((s) => s.advanceKotStatus);
  const [muted, setMuted] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const handleNewOrder = useCallback(() => {
    if (!muted) {
      playOrderPing();
    }
  }, [muted]);

  useEffect(() => {
    const unsub = subscribeToCrossTabSync(handleNewOrder);
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [handleNewOrder]);

  const allOrders = useMemo(() => {
    const list: KOTOrder[] = [];
    for (const table of VALID_TABLES) {
      const tableOrders = sessions[table]?.orders ?? [];
      list.push(...tableOrders);
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }, [sessions]);

  const formatAge = (ts: number) => {
    const mins = Math.floor(Math.max(0, now - ts) / 60000);
    return mins < 1 ? 'Just now' : `${mins}m ago`;
  };

  return (
    <div className="min-h-screen bg-cream-50 p-4 text-espresso sm:p-6">
      <FloatingDemoTools />

      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 pr-28">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso text-cream-50 shadow-warm-sm">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-terracotta">
              Cafe Chalte Chalte • Live KDS
            </p>
            <h1 className="font-serif text-2xl font-semibold text-espresso sm:text-3xl">
              Kitchen Display System
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-white px-3.5 py-2 text-xs font-semibold text-espresso shadow-warm-sm hover:bg-cream-100"
        >
          {muted ? (
            <>
              <VolumeX className="h-4 w-4 text-espresso-400" />
              <span>Sound Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-sage-dark" />
              <span>Audio Ping On</span>
            </>
          )}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const colOrders = allOrders.filter((o) => o.status === col.status);
          return (
            <section
              key={col.status}
              className={`flex min-h-[420px] flex-col rounded-3xl border p-4 ${col.accent}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold text-espresso">
                  {col.title}
                </h2>
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-espresso">
                  {colOrders.length}
                </span>
              </div>

              <div className="space-y-3">
                {colOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-espresso/10 bg-white p-4 shadow-warm-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-espresso px-2 py-0.5 text-xs font-bold text-cream-50">
                          {order.tableId}
                        </span>
                        <span className="text-xs font-bold text-terracotta">
                          KOT #{order.kotNumber}
                        </span>
                      </div>
                      <span className="text-[11px] text-espresso-400">
                        {formatAge(order.createdAt)}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-espresso-500">
                      Guest: <span className="font-medium">{order.customerName}</span>
                    </p>

                    <div className="mt-3 space-y-1.5 border-t border-espresso/10 pt-2.5">
                      {order.items.map((item) => (
                        <div
                          key={item.itemId}
                          className="flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <DietaryBadge dietary={item.dietary} />
                            <span className="font-medium text-espresso">
                              {item.name}
                            </span>
                          </div>
                          <span className="font-bold text-espresso">
                            ×{item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    {col.actionLabel && (
                      <button
                        type="button"
                        onClick={() => advanceKotStatus(order.tableId, order.id)}
                        className="mt-4 w-full rounded-xl bg-espresso py-2 text-xs font-semibold text-cream-50 transition hover:bg-terracotta"
                      >
                        {col.actionLabel}
                      </button>
                    )}
                  </div>
                ))}

                {colOrders.length === 0 && (
                  <p className="py-10 text-center text-xs text-espresso-400">
                    No tickets in {col.title.toLowerCase()}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
