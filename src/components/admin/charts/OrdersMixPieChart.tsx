'use client';

import { useEffect, useState, useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';

const STATUS_COLORS: Record<string, string> = {
  pending: '#c5a059',
  confirmed: '#2f3d75',
  processing: '#5f6dad',
  shipped: '#14192f',
  delivered: '#16a34a',
  cancelled: '#dc2626',
  refunded: '#a1a1aa',
};

const FALLBACK = ['#14192f', '#c5a059', '#52525b', '#71717a', '#a1a1aa', '#d4d4d8'];

type Row = { _id: string; count: number };

export function OrdersMixPieChart({
  data,
  totalOrders,
  height = 260,
  className,
  title,
  subtitle,
}: {
  data: Row[];
  totalOrders: number;
  height?: number;
  className?: string;
  title?: string;
  subtitle?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const chartData = useMemo(
    () =>
      data.map((d, i) => ({
        name: d._id.replace(/_/g, ' '),
        value: d.count,
        pct: totalOrders > 0 ? Math.round((d.count / totalOrders) * 1000) / 10 : 0,
        color: STATUS_COLORS[d._id] || FALLBACK[i % FALLBACK.length],
      })),
    [data, totalOrders],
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
        No orders yet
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
      <div style={{ height }} className="w-full min-h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="46%"
              innerRadius={56}
              outerRadius={84}
              paddingAngle={2}
              dataKey="value"
              nameKey="name"
              stroke="#fff"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, _n, props) => {
                const p = props?.payload as { pct?: number; name?: string };
                return [`${value} (${p?.pct ?? 0}%)`, p?.name ?? ''];
              }}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid rgba(0,0,0,0.08)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
                fontSize: 12,
              }}
            />
            <Legend
              layout="horizontal"
              verticalAlign="bottom"
              align="center"
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              formatter={(value) => <span className="capitalize text-zinc-600">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
