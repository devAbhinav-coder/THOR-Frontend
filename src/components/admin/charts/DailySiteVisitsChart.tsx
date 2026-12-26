'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { cn } from '@/lib/utils';

type DayRow = { date: string; visits: number };

function formatTick(dateStr: string) {
  const [, m, d] = dateStr.split('-').map(Number);
  if (!m || !d) return dateStr;
  return `${d}/${m}`;
}

function VisitsTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload as DayRow;
  return (
    <div className="rounded-lg border border-black/[0.08] bg-white px-3 py-2 text-xs shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
      <p className="font-mono font-medium text-navy-900">{row.date}</p>
      <p className="mt-0.5 text-zinc-600 tabular-nums">{row.visits} visits</p>
    </div>
  );
}

export function DailySiteVisitsChart({
  data,
  height = 160,
  className,
  title,
  subtitle,
}: {
  data: DayRow[];
  height?: number;
  className?: string;
  title?: string;
  subtitle?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const chartData = useMemo(
    () =>
      data.map((r) => ({
        ...r,
        tick: formatTick(r.date),
      })),
    [data],
  );

  if (!mounted) {
    return <div className={cn('w-full rounded-lg bg-stone-100', className)} style={{ height }} />;
  }

  if (!chartData.length) {
    return (
      <div
        className={cn('flex items-center justify-center rounded-lg border border-dashed border-black/[0.12] bg-stone-50 text-xs text-zinc-500', className)}
        style={{ height }}
      >
        No visit data yet
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {(title || subtitle) && (
        <div className="mb-3">
          {title && <h3 className="text-sm font-medium text-navy-900">{title}</h3>}
          {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
        </div>
      )}
      <div style={{ height }} className="w-full min-h-[120px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="#e7e5e4" />
            <XAxis dataKey="tick" tick={{ fontSize: 10, fill: '#71717a', fontFamily: 'ui-monospace, SFMono-Regular, monospace' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#71717a', fontFamily: 'ui-monospace, SFMono-Regular, monospace' }} axisLine={false} tickLine={false} width={28} />
            <Tooltip content={<VisitsTooltip />} cursor={{ fill: 'rgba(20,25,47,0.04)' }} />
            <Bar dataKey="visits" fill="#14192f" radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
