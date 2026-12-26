"use client";

import { useEffect, useState, useMemo, useId, type ReactNode } from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { TooltipProps } from "recharts";
import { TrendingUp } from "lucide-react";
import { formatPrice, cn } from "@/lib/utils";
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

function formatAxisRupee(v: number) {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(0)}k`;
  return `₹${Math.round(v)}`;
}

function formatCompactRupee(v: number) {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
  return formatPrice(v);
}

type Row = { name?: string; tick?: string; revenue?: number; orders?: number };

function RevenueTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const rev = payload.find((p) => p.dataKey === "revenue");
  const ord = payload.find((p) => p.dataKey === "orders");
  const revenueVal = typeof rev?.value === "number" ? rev.value : 0;
  const orderVal = typeof ord?.value === "number" ? ord.value : 0;
  const row = payload[0]?.payload as Row | undefined;
  const heading = row?.name ?? "";

  return (
    <div className='rounded-lg border border-black/[0.08] bg-white px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.08)]'>
      <div className='flex items-center gap-2 text-sm font-medium text-navy-900 tabular-nums'>
        <TrendingUp className='h-3.5 w-3.5 text-brand-700' strokeWidth={1.5} aria-hidden />
        <span>
          {heading} · {formatCompactRupee(revenueVal)}
        </span>
      </div>
      <p className='mt-0.5 text-xs text-zinc-500 tabular-nums'>
        Gross · {orderVal} {orderVal === 1 ? "order" : "orders"}
      </p>
    </div>
  );
}

export function RevenueTrendAreaChart({
  data,
  height = 300,
  className,
  showOrdersLine = true,
  title,
  subtitle,
  titleRight,
  smooth = false,
}: {
  data: MonthPoint[];
  height?: number;
  className?: string;
  showOrdersLine?: boolean;
  title?: string;
  subtitle?: string;
  /** e.g. “Hover chart for details” aligned top-right */
  titleRight?: ReactNode;
  /** Smoother spline (“mountain”) curves - uses natural interpolation */
  smooth?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  const uid = useId().replace(/:/g, "");
  const gradId = `adminRevFill-${uid}`;

  useEffect(() => setMounted(true), []);

  const curve = smooth ? "natural" : "monotone";

  const chartData = useMemo(
    () =>
      data.map((d) => {
        const m = MONTHS[d._id.month - 1];
        const yy = String(d._id.year).slice(-2);
        return {
          name: `${m} ${d._id.year}`,
          tick: `${m}'${yy}`,
          revenue: d.revenue,
          orders: d.orders,
        };
      }),
    [data],
  );

  if (!mounted) {
    return (
      <div
        className={cn(
          "w-full rounded-lg bg-stone-100",
          className,
        )}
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
        No revenue data in this window yet
      </div>
    );
  }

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
            <ComposedChart
              data={chartData}
              margin={{
                top: 12,
                right: showOrdersLine ? 4 : 10,
                left: 0,
                bottom: 4,
              }}
            >
              <defs>
                {/* Single-tone opacity fade in Prussian ink */}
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
                yAxisId='left'
                tickFormatter={formatAxisRupee}
                tick={{ fill: "#71717a", fontSize: 11, fontFamily: "ui-monospace, SFMono-Regular, monospace" }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              {showOrdersLine && (
                <YAxis
                  yAxisId='right'
                  orientation='right'
                  tick={{ fill: "#71717a", fontSize: 11, fontFamily: "ui-monospace, SFMono-Regular, monospace" }}
                  axisLine={false}
                  tickLine={false}
                  width={32}
                  allowDecimals={false}
                />
              )}
              <Tooltip
                content={<RevenueTooltip />}
                cursor={{
                  stroke: "#a1a1aa",
                  strokeWidth: 1,
                  strokeDasharray: "3 3",
                }}
              />
              <Area
                yAxisId='left'
                type={curve as "natural" | "monotone"}
                dataKey='revenue'
                name='Gross (paid + refunded)'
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
              {showOrdersLine && (
                <Line
                  yAxisId='right'
                  type={curve as "natural" | "monotone"}
                  dataKey='orders'
                  name='Order count'
                  stroke='#c5a059'
                  strokeWidth={1.75}
                  dot={{
                    r: 3,
                    fill: "#ffffff",
                    stroke: "#c5a059",
                    strokeWidth: 1.5,
                  }}
                  activeDot={{
                    r: 4,
                    strokeWidth: 2,
                    fill: "#c5a059",
                    stroke: "#fff",
                  }}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className='flex shrink-0 flex-wrap items-center justify-end gap-x-6 gap-y-2 border-t border-black/[0.06] pt-3 text-xs text-zinc-600'>
          <span className='inline-flex items-center gap-2'>
            <span
              className='h-0.5 w-4 rounded-full bg-navy-900'
              aria-hidden
            />
            <span>Gross revenue</span>
          </span>
          {showOrdersLine && (
            <span className='inline-flex items-center gap-2'>
              <span
                className='h-0.5 w-4 rounded-full bg-brand-500'
                aria-hidden
              />
              <span>Order count</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
