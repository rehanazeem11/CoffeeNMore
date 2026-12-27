import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';

interface KpiCardProps {
  title: string;
  value: string;
  previousValue?: string;
  changePct?: number;
  invertGood?: boolean;
  sparkline?: number[];
  onClick?: () => void;
  darkMode?: boolean;
}

export function KpiCard({
  title,
  value,
  previousValue,
  changePct = 0,
  invertGood = false,
  sparkline,
  onClick,
  darkMode = false,
}: KpiCardProps) {
  const isPositive = changePct >= 0;
  const isGood = invertGood ? !isPositive : isPositive;
  const chartData = (sparkline ?? [12, 14, 13, 16, 15, 18, 20]).map(
    (v, i) => ({ i, v }),
  );

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
        darkMode
          ? 'border-zinc-800 bg-zinc-900 text-zinc-100 hover:border-zinc-700'
          : 'border-slate-200/80 bg-white text-slate-900 shadow-sm hover:border-terracotta/40 hover:shadow-md'
      } ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span
          className={`text-xs font-medium ${
            darkMode ? 'text-zinc-400' : 'text-slate-500'
          }`}
        >
          {title}
        </span>
        <span
          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            isGood
              ? 'bg-emerald-500/10 text-emerald-600'
              : 'bg-rose-500/10 text-rose-600'
          }`}
        >
          {isPositive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {Math.abs(changePct).toFixed(1)}%
        </span>
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div>
          <p className="text-xl font-bold tracking-tight">{value}</p>
          {previousValue && (
            <p
              className={`mt-0.5 text-[11px] ${
                darkMode ? 'text-zinc-500' : 'text-slate-400'
              }`}
            >
              Prev: {previousValue}
            </p>
          )}
        </div>
        <div className="h-9 w-20 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={isGood ? '#10b981' : '#f43f5e'}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </button>
  );
}
