"use client";

import { formatPrice, cn } from "@/lib/utils";

type Props = {
  gross: number;
  refunded: number;
  netLike: number;
  className?: string;
  size?: "md" | "lg";
};

/**
 * Donut showing how lifetime gross splits into retained (after recorded refunds) vs refund outflow.
 * Uses conic-gradient - no chart library.
 */
export default function RevenueCompositionDonut({
  gross,
  refunded,
  netLike,
  className,
  size = "lg",
}: Props) {
  const g = Math.max(0, gross);
  const r = Math.max(0, refunded);
  const net = Math.max(0, netLike);
  const dim =
    size === "lg" ? "h-[min(280px,72vw)] w-[min(280px,72vw)]" : "h-48 w-48";
  const innerPct = size === "lg" ? "22%" : "24%";

  if (g <= 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center",
          dim,
          className,
        )}
      >
        <div
          className={cn(
            "relative rounded-full border border-black/[0.08] bg-stone-100",
            dim,
          )}
        >
          <div
            className='absolute flex flex-col items-center justify-center rounded-full border border-black/[0.06] bg-white px-4 text-center'
            style={{ inset: innerPct }}
          >
            <p className='text-xs font-medium text-zinc-500'>
              No paid revenue yet
            </p>
            <p className='mt-1 text-xs text-zinc-400'>
              Fills in as orders are paid
            </p>
          </div>
        </div>
      </div>
    );
  }

  const retainRatio = Math.min(1, net / g);
  const refundRatio = Math.min(1 - retainRatio, r / g);
  const t1 = retainRatio;
  const t2 = Math.min(1, t1 + refundRatio);

  const gradient = `conic-gradient(from -90deg, 
    #14192f 0turn ${t1}turn, 
    #c5a059 ${t1}turn ${t2}turn, 
    #e7e5e4 ${t2}turn 1turn)`;

  const refundPct = Math.round((r / g) * 1000) / 10;
  const retainPct = Math.round((net / g) * 1000) / 10;

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className={cn("relative mx-auto", dim)}>
        <div
          className='h-full w-full rounded-full'
          style={{ background: gradient }}
        />
        <div
          className='absolute flex flex-col items-center justify-center rounded-full border border-black/[0.06] bg-white px-4 text-center'
          style={{ inset: innerPct }}
        >
          <p className='text-xs font-medium text-zinc-500'>Retained</p>
          <p className='mt-0.5 text-xl font-medium tracking-[-0.01em] text-navy-900 tabular-nums sm:text-2xl'>
            {formatPrice(net)}
          </p>
          <p className='mt-1 max-w-[9rem] text-xs leading-4 text-zinc-500 tabular-nums'>
            {retainPct}% of gross
          </p>
        </div>
      </div>

      <div className='mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs'>
        <div className='flex items-center gap-2'>
          <span
            className='h-2 w-2 rounded-full bg-navy-900'
            aria-hidden
          />
          <span className='text-zinc-600'>
            Retained{" "}
            <span className='font-medium text-navy-900 tabular-nums'>
              {retainPct}%
            </span>
          </span>
        </div>
        <div className='flex items-center gap-2'>
          <span
            className='h-2 w-2 rounded-full bg-brand-500'
            aria-hidden
          />
          <span className='text-zinc-600'>
            Refunded{" "}
            <span className='font-medium text-navy-900 tabular-nums'>
              {refundPct}%
            </span>
          </span>
        </div>
        <div className='flex items-center gap-2'>
          <span className='h-2 w-2 rounded-full bg-stone-200' aria-hidden />
          <span className='text-zinc-500 tabular-nums'>
            Gross {formatPrice(g)}
          </span>
        </div>
      </div>
    </div>
  );
}
