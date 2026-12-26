'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { formatPrice, cn } from '@/lib/utils';

const BAR_COLORS = [
  '#14192f',
  '#3f4d6b',
  '#64708a',
  '#8c95a8',
  '#a8b0bf',
  '#c1c7d1',
  '#d5dae0',
  '#e4e7eb',
];

type Row = { _id: string; revenue: number; units: number };

export function CategoryRevenueBarChart({
  data,
  height = 280,
  className,
  title,
  subtitle,
}: {
  data: Row[];
  height?: number;
  className?: string;
  title?: string;
  subtitle?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const chartData = useMemo(
    () =>
      [...data]
        .sort((a, b) => b.revenue - a.revenue)
        .map((r) => ({
          name: r._id.length > 18 ? `${r._id.slice(0, 16)}…` : r._id,
          fullName: r._id,
          revenue: r.revenue,
          units: r.units,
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
        className={cn('flex items-center justify-center rounded-lg border border-dashed border-black/[0.12] bg-stone-50 text-sm text-zinc-500', className)}
        style={{ height }}
      >
        No category revenue yet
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
      <div style={{ height }} className="w-full min-h-[160px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            barCategoryGap={10}
          >
            <CartesianGrid strokeDasharray="2 4" stroke="#e7e5e4" horizontal={false} />
            <XAxis type="number" tickFormatter={(v) => formatAxisRupee(v)} tick={{ fontSize: 11, fill: '#71717a', fontFamily: 'ui-monospace, SFMono-Regular, monospace' }} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={104}
              tick={{ fontSize: 11, fill: '#52525b' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 8,
                border: '1px solid rgba(0,0,0,0.08)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
                fontSize: 12,
              }}
              formatter={(value: number, _n, item) => {
                const row = item?.payload as { fullName?: string; units?: number };
                const u = row?.units != null ? ` · ${row.units} units` : '';
                return [`${formatPrice(value)}${u}`, row?.fullName || 'Category'];
              }}
            />
            <Bar dataKey="revenue" name="Revenue" radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false}>
              {chartData.map((_, i) => (
                <Cell
                  key={i}
                  fill={i === 0 ? '#c5a059' : BAR_COLORS[i % BAR_COLORS.length]}
                  className="transition-opacity duration-150 hover:opacity-80 cursor-pointer"
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function formatAxisRupee(v: number) {
  if (v >= 100000) return `${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
  return String(Math.round(v));
}
