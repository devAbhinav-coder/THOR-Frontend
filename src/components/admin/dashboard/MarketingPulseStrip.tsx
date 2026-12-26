"use client";

import Image from "next/image";
import { ArrowUpRight, Flame } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import type { DashboardAnalytics } from "@/types";
import { AstryxSection } from "@/components/admin/astryx";

type MarketingPulseStripProps = {
  topViewed: DashboardAnalytics["topViewedProducts"];
};

export default function MarketingPulseStrip({
  topViewed,
  attributedOrders,
}: MarketingPulseStripProps & { attributedOrders?: number }) {
  if (!topViewed?.length) return null;

  const items = topViewed.slice(0, 5);

  return (
    <AstryxSection
      title="Storefront demand"
      subtitle={`Most viewed products${
        typeof attributedOrders === "number"
          ? ` · ${attributedOrders} ad orders (30d)`
          : ""
      }`}
      icon={Flame as IconType}
      contentPadding={0}
      index={1}
      actions={
        <HStack gap={2} wrap="wrap">
          <Button
            label="Acquisition"
            href="/admin/analytics?tab=traffic"
            variant="secondary"
            size="sm"
            endContent={<Icon icon={ArrowUpRight as IconType} size="xsm" />}
          />
          <Button
            label="Catalogue"
            href="/admin/analytics?tab=catalogue"
            variant="secondary"
            size="sm"
          />
        </HStack>
      }
    >
      <Grid columns={{ minWidth: 220, max: 5 }} gap={0}>
        {items.map((p, i) => (
          <div
            key={String(p._id)}
            className="astryx-pulse-cell"
            style={{
              padding: "var(--spacing-4, 16px)",
              borderRight: i < items.length - 1 ? "1px solid var(--color-border)" : undefined,
              borderBottom: "1px solid var(--color-border)",
            }}
          >
            <HStack gap={3} vAlign="center">
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {i + 1}
              </Text>
              <div
                style={{
                  position: "relative",
                  width: 48,
                  height: 48,
                  borderRadius: "var(--radius-element, 8px)",
                  border: "1px solid var(--color-border)",
                  backgroundColor: "var(--color-background-muted)",
                  overflow: "hidden",
                  flexShrink: 0,
                }}
              >
                {p.image ? (
                  <Image
                    src={p.image}
                    alt=""
                    fill
                    sizes="48px"
                    style={{ objectFit: "cover" }}
                  />
                ) : null}
              </div>
              <VStack gap={0.5} style={{ minWidth: 0, flex: 1 }}>
                <Text type="label" weight="semibold" maxLines={1}>
                  {p.name}
                </Text>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  {p.views.toLocaleString()} views · {p.conversionPercent}% conv
                </Text>
              </VStack>
            </HStack>
          </div>
        ))}
      </Grid>
    </AstryxSection>
  );
}
