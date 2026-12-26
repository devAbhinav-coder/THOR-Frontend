'use client';

import { useEffect, useState, useMemo, useId, type ReactNode } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatPrice, cn } from '@/lib/utils';

type DayRow = { date: string; revenue: number; orders: number };

type ChartPoint = {
  date: string;
  tick: string;
  revenue: number;
  orders: number;
};

function formatTick(dateStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatAxisRupee(v: number) {
  if (v >= 100000) return `${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
  return String(Math.round(v));
}

function DailyTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const rev = payload.find((p) => p.dataKey === 'revenue');
  const ord = payload.find((p) => p.dataKey === 'orders');
  const revenueVal = typeof rev?.value === 'number' ? rev.value : 0;
  const orderVal = typeof ord?.value === 'number' ? ord.value : 0;
  const row = payload[0]?.payload as ChartPoint | undefined;
  const heading = row?.date ?? '';

  return (
    <div className="rounded-lg border border-black/[0.08] bg-white px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
      <div className="flex items-center gap-2 text-xs font-medium text-navy-900">
        <BarChart3 className="h-3.5 w-3.5 text-brand-700" strokeWidth={1.5} aria-hidden />
        <span className="font-mono">{heading}</span>
      </div>
      <p className="mt-1 text-xs text-zinc-500 tabular-nums">
        <span className="font-medium text-navy-900">{formatPrice(revenueVal)}</span> gross ·{' '}
        {orderVal} {orderVal === 1 ? 'order' : 'orders'}
      </p>
    </div>
  );
}

export function DailyOrdersRevenueChart({
  data,
  height = 320,
  className,
  title,
  subtitle,
  titleRight,
}: {
  data: DayRow[];
  height?: number;
  className?: string;
  title?: string;
  subtitle?: string;
  titleRight?: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const uid = useId().replace(/:/g, '');
  const gradId = `dailyRevFill-${uid}`;

  useEffect(() => setMounted(true), []);

  const chartData = useMemo<ChartPoint[]>(
    () =>
      (data ?? []).map((d) => ({
        date: d.date,
        tick: formatTick(d.date),
        revenue: d.revenue,
        orders: d.orders,
      })),
    [data],
  );

  if (!mounted) {
    return (
      <div
        className={cn('w-full rounded-lg bg-stone-100', className)}
        style={{ height }}
      />
    );
  }

  if (!chartData.length) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-lg border border-dashed border-black/[0.12] bg-stone-50 text-sm text-zinc-500',
          className,
        )}
        style={{ height }}
      >
        No daily data yet
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {(title || subtitle || titleRight) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-medium text-navy-900">{title}</h3>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
          </div>
          {titleRight ? <div className="shrink-0 text-right">{titleRight}</div> : null}
        </div>
      )}
      <div className="flex w-full flex-col" style={{ height }}>
        <div className="min-h-0 w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14192f" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#14192f" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="2 4" stroke="#e7e5e4" vertical={false} />
              <XAxis
                dataKey="tick"
                tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
                axisLine={{ stroke: '#e7e5e4' }}
                tickLine={false}
                minTickGap={28}
                angle={-28}
                textAnchor="end"
                height={52}
              />
              <YAxis
                yAxisId="left"
                tickFormatter={formatAxisRupee}
                tick={{ fill: '#71717a', fontSize: 11, fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: '#71717a', fontSize: 11, fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
                axisLine={false}
                tickLine={false}
                width={28}
                allowDecimals={false}
              />
              <Tooltip
                content={<DailyTooltip />}
                cursor={{ stroke: '#a1a1aa', strokeWidth: 1, strokeDasharray: '3 3' }}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#14192f"
                strokeWidth={1.75}
                fill={`url(#${gradId})`}
                dot={false}
                activeDot={{ r: 4, fill: '#14192f', stroke: '#fff', strokeWidth: 2 }}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="orders"
                name="Orders"
                stroke="#c5a059"
                strokeWidth={1.75}
                dot={{ r: 2.5, fill: '#fff', stroke: '#c5a059', strokeWidth: 1.5 }}
                activeDot={{ r: 4, strokeWidth: 2, fill: '#c5a059', stroke: '#fff' }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-6 gap-y-2 border-t border-black/[0.06] pt-3 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-navy-900" aria-hidden />
            <span>Gross revenue</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-brand-500" aria-hidden />
            <span>Order count</span>
          </span>
        </div>
      </div>
    </div>
  );
}
