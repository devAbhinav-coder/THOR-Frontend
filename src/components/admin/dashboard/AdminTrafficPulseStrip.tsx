"use client";

import { ArrowUpRight, Activity } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import type { DashboardAnalytics } from "@/types";
import { AstryxSection } from "@/components/admin/astryx";

export default function AdminTrafficPulseStrip({
  overview,
  marketing,
  commerce,
}: {
  overview: DashboardAnalytics["overview"];
  marketing?: DashboardAnalytics["marketingInsights"];
  commerce?: DashboardAnalytics["commerceInsights"];
}) {
  const visitsToday = overview.siteVisitsToday ?? 0;
  const visitsMtd = overview.siteVisitsMtd ?? 0;
  const adOrders = marketing?.attributedOrders ?? 0;
  const topState = commerce?.ordersByIndiaState?.[0];

  const cells = [
    {
      label: "Visits today",
      value: visitsToday.toLocaleString(),
      sub: `${visitsMtd.toLocaleString()} MTD`,
      accent: false,
    },
    {
      label: "Attributed orders",
      value: adOrders.toLocaleString(),
      sub: `${(marketing?.utmTaggedVisits ?? 0).toLocaleString()} tagged sessions`,
      accent: false,
    },
    {
      label: "Top order state",
      value: topState?.state ?? "—",
      sub: topState ? `${topState.orders} orders · 30d` : "No paid orders yet",
      accent: false,
    },
    {
      label: "Session to paid",
      value: `${commerce?.trafficFunnel?.sessionToPaidPercent ?? 0}%`,
      sub: "Last 30 days",
      accent: true,
    },
  ];

  return (
    <AstryxSection
      title="Traffic snapshot"
      subtitle="Visits today, attributed orders, and top shipping state"
      icon={Activity as IconType}
      contentPadding={0}
      index={5}
      actions={
        <Button
          label="Acquisition analytics"
          href="/admin/analytics?tab=traffic"
          variant="secondary"
          size="sm"
          endContent={<Icon icon={ArrowUpRight as IconType} size="xsm" />}
        />
      }
    >
      <div className="astryx-stats-strip-4">
        {cells.map((cell, idx) => (
          <div
            key={cell.label}
            className="astryx-pulse-cell"
            style={{
              padding: "var(--spacing-4, 16px) var(--spacing-5, 20px)",
              borderLeft: idx > 0 ? "1px solid var(--color-border)" : undefined,
              borderTop: idx >= 2 ? "1px solid var(--color-border)" : undefined,
            }}
          >
            <VStack gap={1.5}>
              <Text type="supporting" color="secondary">
                {cell.label}
              </Text>
              <Text
                type="body"
                size="xl"
                weight="semibold"
                color="primary"
                hasTabularNumbers
                maxLines={1}
                as="div"
                style={{
                  lineHeight: 1.15,
                  color: cell.accent ? "var(--color-text-success)" : undefined,
                }}
              >
                {cell.value}
              </Text>
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {cell.sub}
              </Text>
            </VStack>
          </div>
        ))}
      </div>
      <Divider style={{ display: "none" }} />
    </AstryxSection>
  );
}
