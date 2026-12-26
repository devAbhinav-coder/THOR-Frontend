"use client";

import { formatPrice, cn } from "@/lib/utils";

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

export type MonthPoint = {
  _id: { year: number; month: number };
  revenue: number;
  orders: number;
};

type Props = {
  data: MonthPoint[];
  title?: string;
  subtitle?: string;
  /** Chart bar area height in px */
  chartHeight?: number;
  className?: string;
  /** Highlight last month in series */
  highlightLatest?: boolean;
};

/**
 * Bar chart with grid, gradient bars, and hover tooltips - shared by Revenue, Analytics, Dashboard.
 */
export default function MonthlyRevenueChart({
  data,
  title = "Monthly revenue",
  subtitle = "Last 12 months · gross (paid + refunded orders)",
  chartHeight = 200,
  className,
  highlightLatest = true,
}: Props) {
  if (!data.length) {
    return (
      <div
        className={cn(
          "rounded-xl border border-black/[0.08] bg-white p-6",
          className,
        )}
      >
        <h2 className='text-sm font-medium text-navy-900'>{title}</h2>
        <p className='mt-0.5 mb-6 text-xs text-zinc-500'>{subtitle}</p>
        <div className='flex h-52 items-center justify-center rounded-lg border border-dashed border-black/[0.12] bg-stone-50 text-sm text-zinc-500'>
          No revenue in this period yet
        </div>
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);
  const lastIdx = data.length - 1;

  return (
    <div
      className={cn(
        "rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6",
        className,
      )}
    >
      <div className='mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <h2 className='text-sm font-medium text-navy-900'>{title}</h2>
          <p className='mt-0.5 text-xs text-zinc-500'>{subtitle}</p>
        </div>
        <div className='text-left sm:text-right'>
          <p className='text-xs text-zinc-500'>Peak month</p>
          <p className='text-sm font-medium text-navy-900 tabular-nums'>
            {formatPrice(maxRevenue)}
          </p>
        </div>
      </div>

      <div className='relative overflow-visible rounded-lg border border-black/[0.06] bg-stone-50/50 px-3 pt-4 pb-2'>
        {/* Horizontal grid */}
        <div
          className='pointer-events-none absolute left-3 right-3 top-4 z-0 flex flex-col justify-between'
          style={{ height: chartHeight }}
        >
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className='w-full border-t border-dashed border-black/[0.08]'
            />
          ))}
        </div>

        <div
          className='relative z-10 flex items-end justify-between gap-1 overflow-visible sm:gap-2'
          style={{ minHeight: chartHeight + 36 }}
        >
          {data.map((row, index) => {
            const barPx = Math.max(
              Math.round((row.revenue / maxRevenue) * chartHeight),
              row.revenue > 0 ? 6 : 2,
            );
            const monthLabel = MONTHS[row._id.month - 1];
            const isLatest = highlightLatest && index === lastIdx;
            const tipTitle = `${formatPrice(row.revenue)} · ${row.orders} orders · ${monthLabel} ${row._id.year}`;

            return (
              <div
                key={`${row._id.year}-${row._id.month}`}
                className='group/col flex min-w-0 max-w-[52px] flex-1 flex-col items-center gap-2 sm:max-w-[56px]'
              >
                <div
                  className='relative flex w-full justify-center overflow-visible'
                  style={{ height: chartHeight }}
                >
                  <div
                    className='pointer-events-none absolute left-1/2 z-30 w-max max-w-[min(220px,calc(100vw-2rem))] -translate-x-1/2 opacity-0 transition-opacity duration-150 group-hover/col:opacity-100'
                    style={{ bottom: barPx + 8 }}
                    role='tooltip'
                  >
                    <div className='rounded-lg border border-black/[0.12] bg-navy-900 px-2.5 py-2 text-left'>
                      <p className='text-xs font-medium tabular-nums text-white'>
                        {formatPrice(row.revenue)}
                      </p>
                      <p className='text-xs text-zinc-300 tabular-nums'>
                        {row.orders} orders
                      </p>
                      <p className='mt-0.5 text-xs text-zinc-400'>
                        {monthLabel} {row._id.year}
                      </p>
                    </div>
                  </div>
                  <div
                    title={tipTitle}
                    className={cn(
                      "absolute bottom-0 left-1/2 w-full max-w-[36px] -translate-x-1/2 rounded-t transition-colors duration-150",
                      isLatest ?
                        "bg-brand-500 group-hover/col:bg-brand-600"
                      : "bg-navy-900/20 group-hover/col:bg-navy-900/35",
                    )}
                    style={{ height: barPx }}
                    aria-hidden
                  />
                </div>
                <span
                  className={cn(
                    "w-full truncate text-center font-mono text-xs leading-4",
                    isLatest ? "font-medium text-brand-800" : "text-zinc-500",
                  )}
                >
                  {monthLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className='mt-3 flex justify-between border-t border-black/[0.06] px-1 pt-2 text-xs text-zinc-500'>
          <span>Older</span>
          <span className='hidden sm:inline'>Hover bars for details</span>
          <span>Recent</span>
        </div>
      </div>
    </div>
  );
}
