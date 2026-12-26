"use client";

import { formatPrice } from "@/lib/utils";

type Props = {
  onlineRevenue: number;
  offlineRevenue: number;
  b2bRevenue?: number;
  onlineCount: number;
  offlineCount: number;
  b2bCount?: number;
};

export default function ChannelSplitBar({
  onlineRevenue,
  offlineRevenue,
  b2bRevenue = 0,
  onlineCount,
  offlineCount,
  b2bCount = 0,
}: Props) {
  const total = onlineRevenue + offlineRevenue + b2bRevenue;
  const totalOrders = onlineCount + offlineCount + b2bCount;

  if (total === 0 && totalOrders === 0) {
    return (
      <p className='text-xs text-gray-500 py-3 text-center'>
        No paid orders yet - split appears when sales come in.
      </p>
    );
  }

  const onlinePct =
    total > 0 ?
      (onlineRevenue / total) * 100
    : (onlineCount / Math.max(totalOrders, 1)) * 100;
  const offlinePct =
    total > 0 ?
      (offlineRevenue / total) * 100
    : (offlineCount / Math.max(totalOrders, 1)) * 100;
  const b2bPct = Math.max(0, 100 - onlinePct - offlinePct);

  return (
    <div className='space-y-3'>
      <div className='flex h-2 w-full overflow-hidden rounded-full bg-stone-100'>
        <div
          className='h-full bg-navy-900'
          style={{ width: `${onlinePct}%` }}
          title={`Online ${onlinePct.toFixed(1)}%`}
        />
        <div
          className='h-full bg-brand-500'
          style={{ width: `${offlinePct}%` }}
          title={`Offline ${offlinePct.toFixed(1)}%`}
        />
        <div
          className='h-full bg-stone-400'
          style={{ width: `${b2bPct}%` }}
          title={`B2B ${b2bPct.toFixed(1)}%`}
        />
      </div>
      <div className='grid grid-cols-3 divide-x divide-black/[0.08] overflow-hidden rounded-xl border border-black/[0.08] bg-white'>
        <div className='p-3'>
          <p className='flex items-center gap-1.5 text-xs font-medium text-zinc-500'>
            <span className='h-1.5 w-1.5 rounded-full bg-navy-900' aria-hidden />
            Online
          </p>
          <p className='mt-1.5 text-base font-medium text-navy-900 tabular-nums'>
            {formatPrice(onlineRevenue)}
          </p>
          <p className='mt-0.5 text-xs text-zinc-500 tabular-nums'>
            {onlineCount} orders · {onlinePct.toFixed(0)}%
          </p>
        </div>
        <div className='p-3'>
          <p className='flex items-center gap-1.5 text-xs font-medium text-zinc-500'>
            <span className='h-1.5 w-1.5 rounded-full bg-brand-500' aria-hidden />
            Offline
          </p>
          <p className='mt-1.5 text-base font-medium text-navy-900 tabular-nums'>
            {formatPrice(offlineRevenue)}
          </p>
          <p className='mt-0.5 text-xs text-zinc-500 tabular-nums'>
            {offlineCount} orders · {offlinePct.toFixed(0)}%
          </p>
        </div>
        <div className='p-3'>
          <p className='flex items-center gap-1.5 text-xs font-medium text-zinc-500'>
            <span className='h-1.5 w-1.5 rounded-full bg-stone-400' aria-hidden />
            B2B
          </p>
          <p className='mt-1.5 text-base font-medium text-navy-900 tabular-nums'>
            {formatPrice(b2bRevenue)}
          </p>
          <p className='mt-0.5 text-xs text-zinc-500 tabular-nums'>
            {b2bCount} orders · {b2bPct.toFixed(0)}%
          </p>
        </div>
      </div>
    </div>
  );
}
