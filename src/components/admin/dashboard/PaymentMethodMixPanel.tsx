"use client";

import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { formatPrice } from "@/lib/utils";

type PaymentRow = { _id: string; revenue: number; count: number };

export default function PaymentMethodMixPanel({
  rows,
  grossTotal,
}: {
  rows: PaymentRow[];
  grossTotal: number;
}) {
  if (!rows.length) {
    return (
      <Text type="supporting" color="secondary">
        No payment data yet
      </Text>
    );
  }

  const sorted = [...rows].sort((a, b) => b.revenue - a.revenue);
  const maxRev = Math.max(...sorted.map((r) => r.revenue), 1);

  return (
    <VStack gap={4}>
      {sorted.map((pm, idx) => {
        const pct = grossTotal > 0 ? (pm.revenue / grossTotal) * 100 : 0;
        const barPct = (pm.revenue / maxRev) * 100;
        const label = pm._id.replace(/_/g, " ");
        return (
          <VStack key={pm._id} gap={1.5}>
            <HStack hAlign="between" vAlign="center" gap={2}>
              <Text type="label" weight="semibold" style={{ textTransform: "capitalize" }}>
                {label}
              </Text>
              <Text type="supporting" color="secondary" hasTabularNumbers>
                <Text type="supporting" color="primary" weight="semibold" hasTabularNumbers>
                  {formatPrice(pm.revenue)}
                </Text>
                {" · "}
                {pct.toFixed(1)}% · {pm.count} orders
              </Text>
            </HStack>
            <ProgressBar
              value={barPct}
              max={100}
              label={`${label} revenue share`}
              isLabelHidden
              variant={idx === 0 ? "accent" : "neutral"}
            />
          </VStack>
        );
      })}
    </VStack>
  );
}
