"use client";

import { Warehouse, ArrowUpRight } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { formatPrice } from "@/lib/utils";
import type { DashboardAnalytics } from "@/types";
import { AstryxSection } from "@/components/admin/astryx";

export type InventoryValuationOverall = {
  totalUnits: number;
  totalCostValue: number;
  totalSaleValue: number;
  potentialMargin: number;
};

type InventorySnapshotPanelProps = {
  valuation: InventoryValuationOverall | null;
  stockHealth?: DashboardAnalytics["stockHealth"];
  compact?: boolean;
};

export default function InventorySnapshotPanel({
  valuation,
  stockHealth,
  compact = false,
}: InventorySnapshotPanelProps) {
  if (!valuation) return null;

  const expectedProfit = valuation.totalSaleValue - valuation.totalCostValue;
  const healthMeta = stockHealth
    ? [
        {
          label: "Out of stock",
          value: stockHealth.outOfStock,
          variant: "error" as const,
        },
        {
          label: "Low stock",
          value: stockHealth.lowStock,
          variant: "warning" as const,
        },
        {
          label: "Units on hand",
          value: stockHealth.totalUnits.toLocaleString(),
          variant: "neutral" as const,
        },
      ]
    : [];

  const metrics = [
    {
      label: "Inventory at cost",
      value: formatPrice(valuation.totalCostValue),
      sub: "Purchase cost of units in stock",
      color: undefined,
    },
    {
      label: "Sale value (list)",
      value: formatPrice(valuation.totalSaleValue),
      sub: "At current storefront prices",
      color: undefined,
    },
    {
      label: "Potential margin",
      value: `${valuation.potentialMargin}%`,
      sub: `Expected profit ${formatPrice(expectedProfit)}`,
      color:
        valuation.potentialMargin >= 0
          ? "var(--color-text-success)"
          : "var(--color-text-error)",
    },
    {
      label: "Total units",
      value: valuation.totalUnits.toLocaleString(),
      sub: "Across all active variants",
      color: undefined,
    },
  ];

  return (
    <AstryxSection
      title="Inventory valuation"
      subtitle="Live stock value — cost basis vs storefront list price"
      icon={Warehouse as IconType}
      contentPadding={0}
      index={0}
      actions={
        <HStack gap={4} vAlign="center" wrap="wrap">
          {healthMeta.map((p) => (
            <HStack key={p.label} gap={1.5} vAlign="center">
              <StatusDot variant={p.variant} label={p.label} />
              <Text type="supporting" color="secondary">
                {p.label}
              </Text>
              <Text type="supporting" color="primary" weight="semibold" hasTabularNumbers>
                {p.value}
              </Text>
            </HStack>
          ))}
          <Button
            label="Open inventory"
            href="/admin/inventory"
            variant="secondary"
            size="sm"
            endContent={<Icon icon={ArrowUpRight as IconType} size="xsm" />}
          />
        </HStack>
      }
    >
      <div className="astryx-stats-strip-4">
        {metrics.map((c, idx) => (
          <div
            key={c.label}
            className="astryx-pulse-cell"
            style={{
              padding: compact
                ? "var(--spacing-4, 16px)"
                : "var(--spacing-5, 20px)",
              borderLeft: idx > 0 ? "1px solid var(--color-border)" : undefined,
            }}
          >
            <VStack gap={1.5}>
              <Text type="supporting" color="secondary" weight="medium">
                {c.label}
              </Text>
              <Text
                type="body"
                size="2xl"
                weight="semibold"
                color="primary"
                hasTabularNumbers
                as="div"
                style={{ lineHeight: 1.1, letterSpacing: "-0.015em", color: c.color }}
              >
                {c.value}
              </Text>
              <Text type="supporting" color="secondary">
                {c.sub}
              </Text>
            </VStack>
          </div>
        ))}
      </div>
    </AstryxSection>
  );
}
