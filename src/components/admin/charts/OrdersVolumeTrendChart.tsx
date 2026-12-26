"use client";

import { useEffect, useState, useMemo, useId, type ReactNode } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { TooltipProps } from "recharts";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MonthPoint } from "@/components/admin/MonthlyRevenueChart";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

type Row = { name?: string; orders?: number };

function OrdersTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const o = payload.find((p) => p.dataKey === "orders");
  const orderVal = typeof o?.value === "number" ? o.value : 0;
  const row = payload[0]?.payload as Row | undefined;
  const heading = row?.name ?? "";

  return (
    <div className='rounded-lg border border-black/[0.08] bg-white px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)]'>
      <div className='flex items-center gap-2 text-xs font-medium text-navy-900 tabular-nums'>
        <ShoppingBag className='h-3.5 w-3.5 text-brand-700' strokeWidth={1.5} aria-hidden />
        <span>
          {heading} · {orderVal} {orderVal === 1 ? "order" : "orders"}
        </span>
      </div>
      <p className='mt-0.5 text-xs text-zinc-500'>Monthly order volume</p>
    </div>
  );
}

export function OrdersVolumeTrendChart({
  data,
  height = 280,
  className,
  title,
  subtitle,
  titleRight,
}: {
  data: MonthPoint[];
  height?: number;
  className?: string;
  title?: string;
  subtitle?: string;
  titleRight?: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const uid = useId().replace(/:/g, "");
  const gradId = `ordVolFill-${uid}`;

  useEffect(() => setMounted(true), []);

  const chartData = useMemo(
    () =>
      data.map((d) => {
        const m = MONTHS[d._id.month - 1];
        const yy = String(d._id.year).slice(-2);
        return {
          name: `${m} ${d._id.year}`,
          tick: `${m}'${yy}`,
          orders: d.orders,
        };
      }),
    [data],
  );

  if (!mounted) {
    return (
      <div
        className={cn("w-full rounded-lg bg-stone-100", className)}
        style={{ height }}
      />
    );
  }

  if (!chartData.length) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-lg border border-dashed border-black/[0.12] bg-stone-50 text-sm text-zinc-500",
          className,
        )}
        style={{ height }}
      >
        No order history in this window yet
      </div>
    );
  }

  const maxOrders = Math.max(...chartData.map((d) => d.orders), 0);
  const yMax = Math.max(1, Math.ceil(Math.max(maxOrders, 1) * 1.12));

  return (
    <div className={cn("w-full", className)}>
      {(title || subtitle || titleRight) && (
        <div className='mb-4 flex items-start justify-between gap-3'>
          <div className='min-w-0'>
            {title && (
              <h3 className='text-sm font-medium text-navy-900'>
                {title}
              </h3>
            )}
            {subtitle && (
              <p className='mt-0.5 text-xs text-zinc-500'>
                {subtitle}
              </p>
            )}
          </div>
          {titleRight ?
            <div className='shrink-0 text-right'>{titleRight}</div>
          : null}
        </div>
      )}
      <div className='flex w-full flex-col' style={{ height }}>
        <div className='min-h-0 w-full flex-1'>
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart
              data={chartData}
              margin={{ top: 12, right: 8, left: 0, bottom: 4 }}
            >
              <defs>
                <linearGradient id={gradId} x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='0%' stopColor='#14192f' stopOpacity={0.14} />
                  <stop offset='100%' stopColor='#14192f' stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray='2 4'
                stroke='#e7e5e4'
                vertical={false}
              />
              <XAxis
                dataKey='tick'
                tick={{ fill: "#71717a", fontSize: 11, fontFamily: "ui-monospace, SFMono-Regular, monospace" }}
                axisLine={{ stroke: "#e7e5e4" }}
                tickLine={false}
                interval='preserveStartEnd'
              />
              <YAxis
                tickFormatter={(v) => (Number.isInteger(v) ? String(v) : "")}
                domain={[0, yMax]}
                tick={{ fill: "#71717a", fontSize: 11, fontFamily: "ui-monospace, SFMono-Regular, monospace" }}
                axisLine={false}
                tickLine={false}
                width={40}
                allowDecimals={false}
              />
              <Tooltip
                content={<OrdersTooltip />}
                cursor={{
                  stroke: "#a1a1aa",
                  strokeWidth: 1,
                  strokeDasharray: "3 3",
                }}
              />
              <Area
                type='natural'
                dataKey='orders'
                name='Orders'
                stroke='#14192f'
                strokeWidth={1.75}
                fill={`url(#${gradId})`}
                dot={false}
                activeDot={{
                  r: 4,
                  fill: "#14192f",
                  stroke: "#fff",
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className='flex shrink-0 items-center justify-end gap-2 border-t border-black/[0.06] pt-3 text-xs text-zinc-600'>
          <span className='inline-flex items-center gap-2'>
            <span
              className='h-0.5 w-4 rounded-full bg-navy-900'
              aria-hidden
            />
            <span>Orders per month</span>
          </span>
        </div>
      </div>
    </div>
  );
}
