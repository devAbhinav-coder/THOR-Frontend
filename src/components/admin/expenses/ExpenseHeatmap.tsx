"use client";

import {
  categoryColor,
  categoryLabel,
  EXPENSE_CATEGORIES,
} from "@/lib/operatingExpenseCategories";
import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";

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

export interface HeatmapCell {
  year: number;
  month: number;
  category: string;
  total: number;
}

export default function ExpenseHeatmap({
  cells,
  year,
  maxValue,
}: {
  cells: HeatmapCell[];
  year: number;
  maxValue: number;
}) {
  const cellMap = new Map<string, number>();
  for (const c of cells) {
    cellMap.set(`${c.category}-${c.month}`, c.total);
  }

  const max = maxValue > 0 ? maxValue : 1;

  function intensity(amount: number): string {
    if (amount <= 0) return "bg-stone-50 text-zinc-300";
    const ratio = amount / max;
    if (ratio >= 0.75) return "bg-brand-600 text-white";
    if (ratio >= 0.5) return "bg-brand-500 text-white";
    if (ratio >= 0.3) return "bg-brand-300 text-brand-950";
    if (ratio >= 0.15) return "bg-brand-200 text-brand-950";
    return "bg-brand-50 text-brand-800";
  }

  return (
    <div className='overflow-x-auto'>
      <table className='w-full min-w-[640px] border-separate border-spacing-1 text-xs'>
        <thead>
          <tr>
            <th className='sticky left-0 z-10 bg-white px-2 py-1.5 text-left font-medium text-zinc-500'>
              Category
            </th>
            {MONTHS.map((m) => (
              <th
                key={m}
                className='min-w-12 px-1 py-1.5 text-center font-mono font-normal text-zinc-500'
              >
                {m}
              </th>
            ))}
            <th className='px-2 py-1.5 text-right font-medium text-zinc-500'>
              YTD
            </th>
          </tr>
        </thead>
        <tbody>
          {EXPENSE_CATEGORIES.map((cat) => {
            let rowTotal = 0;
            return (
              <tr key={cat.id}>
                <td className='sticky left-0 z-10 bg-white px-2 py-1'>
                  <div className='flex items-center gap-2'>
                    <span
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        categoryColor(cat.id),
                      )}
                    />
                    <span className='whitespace-nowrap text-xs font-medium text-navy-900'>
                      {cat.label}
                    </span>
                  </div>
                </td>
                {MONTHS.map((_, mi) => {
                  const month = mi + 1;
                  const amt = cellMap.get(`${cat.id}-${month}`) ?? 0;
                  rowTotal += amt;
                  return (
                    <td key={month} className='p-0.5'>
                      <div
                        className={cn(
                          "flex h-8 items-center justify-center rounded-md px-1 text-center font-mono text-xs tabular-nums",
                          intensity(amt),
                        )}
                        title={`${categoryLabel(cat.id)} · ${MONTHS[mi]} ${year}: ${formatPrice(amt)}`}
                      >
                        {amt > 0 ?
                          amt >= 1000 ?
                            `${Math.round(amt / 1000)}k`
                          : Math.round(amt)
                        : "·"}
                      </div>
                    </td>
                  );
                })}
                <td className='px-2 text-right font-medium text-navy-900 tabular-nums'>
                  {rowTotal > 0 ? formatPrice(rowTotal) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className='mt-3 px-1 text-xs text-zinc-500'>
        Shading shows spend relative to the peak month in {year}. Hover a cell for exact rupees
      </p>
    </div>
  );
}
