"use client";

import { Info } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { formatPrice } from "@/lib/utils";
import { AstryxAnimatedItem } from "@/components/admin/astryx";
import type { DashboardAnalytics } from "@/types";

type ProfitHeroStripProps = {
  overview: DashboardAnalytics["overview"];
  netRetained: number;
  grossOrderRevenue: number;
};

export default function ProfitHeroStrip({
  overview,
  netRetained,
  grossOrderRevenue,
}: ProfitHeroStripProps) {
  const productRevenue = overview.productRevenue ?? 0;
  const productCogs = overview.productCogs ?? 0;
  const grossProfit = overview.grossProfit ?? 0;
  const margin = overview.grossMarginPercent ?? 0;
  const mtdProfit = overview.monthGrossProfit ?? 0;
  const mtdMargin = overview.monthGrossMarginPercent ?? 0;
  const missingCost = overview.profitLinesMissingCost ?? 0;
  const totalLines = overview.profitOrderLines ?? 0;
  const costCoverage =
    totalLines > 0
      ? Math.round(((totalLines - missingCost) / totalLines) * 100)
      : 100;

  const cards = [
    {
      label: "Gross product profit",
      value: formatPrice(grossProfit),
      sub: `${margin}% margin on ${formatPrice(productRevenue)} line sales`,
      highlight: true,
    },
    {
      label: "Product COGS",
      value: formatPrice(productCogs),
      sub: "Cost of units sold on paid orders",
      highlight: false,
    },
    {
      label: "Line-item revenue",
      value: formatPrice(productRevenue),
      sub: `vs ${formatPrice(grossOrderRevenue)} order gross`,
      highlight: false,
    },
    {
      label: "Net cash retained",
      value: formatPrice(netRetained),
      sub: "Order gross minus refunds",
      highlight: false,
    },
  ];

  return (
    <AstryxAnimatedItem index={0}>
      <VStack gap={3}>
        <Stack
          direction="horizontal"
          hAlign="between"
          vAlign="end"
          gap={3}
          wrap="wrap"
        >
          <VStack gap={0.5} style={{ maxWidth: 560 }}>
            <Heading
              level={2}
              color="primary"
              style={{
                fontSize: "var(--font-size-base, 14px)",
                fontWeight: "var(--font-weight-semibold, 600)",
              }}
            >
              Profit breakdown
            </Heading>
            <Text type="supporting" color="secondary">
              Paid line revenue minus variant cost (SKU match). Add costs on variants in Inventory for accuracy
            </Text>
          </VStack>

          <HStack gap={2} vAlign="center" wrap="wrap">
            <Badge
              variant="success"
              label={
                <span style={{ fontVariantNumeric: "tabular-nums" }}>
                  MTD profit {formatPrice(mtdProfit)} · {mtdMargin}%
                </span>
              }
            />
            <Badge
              variant={costCoverage >= 90 ? "neutral" : "warning"}
              icon={<Info size={12} strokeWidth={1.75} />}
              label={
                <span style={{ fontVariantNumeric: "tabular-nums" }}>
                  Cost data on {costCoverage}% of lines
                </span>
              }
            />
          </HStack>
        </Stack>

        <Card padding={0} className="astryx-section-card" style={{ overflow: "hidden" }}>
          <div className="astryx-stats-strip-4">
            {cards.map((c, idx) => (
              <div
                key={c.label}
                className="astryx-pulse-cell"
                style={{
                  padding: "var(--spacing-5, 20px)",
                  borderLeft: idx > 0 ? "1px solid var(--color-border)" : undefined,
                  borderTop:
                    c.highlight
                      ? "2px solid var(--color-text-primary)"
                      : undefined,
                }}
              >
                <VStack gap={2}>
                  <Text
                    type="supporting"
                    weight="medium"
                    color={c.highlight ? "primary" : "secondary"}
                  >
                    {c.label}
                  </Text>
                  <Text
                    type="body"
                    size="2xl"
                    weight="semibold"
                    color="primary"
                    hasTabularNumbers
                    as="div"
                    style={{ lineHeight: 1.08, letterSpacing: "-0.025em" }}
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
        </Card>
      </VStack>
    </AstryxAnimatedItem>
  );
}
