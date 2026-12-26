"use client";

import Link from "next/link";
import {
  Lightbulb,
  TrendingUp,
  AlertTriangle,
  Store,
  Package,
  Percent,
  ArrowRight,
} from "lucide-react";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { Button } from "@astryxdesign/core/Button";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { AstryxSection } from "@/components/admin/astryx";
import { formatPrice } from "@/lib/utils";
import type { FinancialSnapshot } from "@/lib/revenueMetrics";
import type { RevenuePeriodSummary } from "@/lib/revenuePeriod";
import type { DashboardAnalytics } from "@/types";

export interface RevenueInsight {
  id: string;
  tone: "opportunity" | "warning" | "info";
  title: string;
  body: string;
  action?: { label: string; href: string };
}

function buildInsights(
  fin: FinancialSnapshot,
  period: RevenuePeriodSummary | null,
  analytics: DashboardAnalytics | null,
): RevenueInsight[] {
  const insights: RevenueInsight[] = [];
  const channel = period?.channelMix;
  const offlineShare =
    channel &&
    channel.onlineRevenue +
      channel.offlineRevenue +
      (channel.b2bRevenue ?? 0) >
      0
      ? channel.offlineRevenue /
        (channel.onlineRevenue +
          channel.offlineRevenue +
          (channel.b2bRevenue ?? 0))
      : 0;

  if (channel && channel.offlineCount > 0) {
    insights.push({
      id: "offline-tracked",
      tone: "info",
      title: "Offline / POS sales included",
      body: `${channel.offlineCount} offline orders (${formatPrice(channel.offlineRevenue)}) are in this period - same as website checkout. Catalog stock & soldCount update for catalog lines.`,
      action: { label: "Record offline sale", href: "/admin/orders/offline" },
    });
  }

  if (offlineShare >= 0.25 && channel) {
    insights.push({
      id: "offline-strong",
      tone: "opportunity",
      title: "Strong offline channel",
      body: `${Math.round(offlineShare * 100)}% of revenue is offline. Ensure every stall sale uses catalog lines when possible so inventory stays accurate.`,
      action: { label: "Inventory hub", href: "/admin/inventory" },
    });
  }

  if (fin.grossMarginPct > 0 && fin.grossMarginPct < 25) {
    insights.push({
      id: "low-margin",
      tone: "warning",
      title: "Product margin is thin",
      body: `Gross margin is ${fin.grossMarginPct}%. Review variant costs in Inventory and consider repricing low-margin SKUs.`,
      action: {
        label: "Set costs",
        href: "/admin/inventory?filter=missing_cost",
      },
    });
  }

  if (fin.couponDiscounts > 0 && fin.grossRevenue > 0) {
    const pct = Math.round((fin.couponDiscounts / fin.grossRevenue) * 100);
    if (pct >= 5) {
      insights.push({
        id: "coupon-leak",
        tone: "warning",
        title: "Coupon discounts eating revenue",
        body: `${formatPrice(fin.couponDiscounts)} (${pct}% of gross) went to coupons. Tighten codes or raise minimum order value.`,
      });
    }
  }

  if (fin.promotionDiscounts > 0 && fin.grossRevenue > 0) {
    const pct = Math.round((fin.promotionDiscounts / fin.grossRevenue) * 100);
    if (pct >= 5) {
      insights.push({
        id: "promo-leak",
        tone: "warning",
        title: "Auto offers reducing checkout total",
        body: `${formatPrice(fin.promotionDiscounts)} (${pct}% of gross) from auto offers. Review overlapping promotions in Admin → Auto offers.`,
        action: { label: "Auto offers", href: "/admin/promotions" },
      });
    }
  }

  const missingCost = analytics?.overview?.profitLinesMissingCost ?? 0;
  const orderLines = analytics?.overview?.profitOrderLines ?? 0;
  if (missingCost > 0 && orderLines > 0) {
    insights.push({
      id: "missing-cost",
      tone: "warning",
      title: "Profit may be overstated",
      body: `${missingCost} of ${orderLines} paid lines have no cost set. Add purchase costs or WAC via purchase bills.`,
      action: { label: "Fix in inventory", href: "/admin/inventory" },
    });
  }

  const lowStock = analytics?.stockHealth?.lowStock ?? 0;
  const outStock = analytics?.stockHealth?.outOfStock ?? 0;
  if (lowStock + outStock > 0) {
    insights.push({
      id: "stock-alert",
      tone: "opportunity",
      title: "Restock to capture demand",
      body: `${lowStock} low-stock and ${outStock} out-of-stock products. Reorder before you lose sales.`,
      action: { label: "Reorder suggestions", href: "/admin/inventory" },
    });
  }

  if (fin.netAfterOperating < fin.netIncome && fin.operatingExpenses > 0) {
    insights.push({
      id: "opex",
      tone: "info",
      title: "Operating costs reduce net",
      body: `After ${formatPrice(fin.operatingExpenses)} operating costs, net is ${formatPrice(fin.netAfterOperating)}. Log ads, packing & rent consistently.`,
      action: { label: "Operating costs", href: "/admin/expenses" },
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: "healthy",
      tone: "opportunity",
      title: "Metrics look healthy",
      body: "Keep recording offline sales with catalog SKUs, maintain costs, and compare month vs year in the toolbar above.",
    });
  }

  return insights.slice(0, 6);
}

const toneIconColor: Record<RevenueInsight["tone"], string> = {
  opportunity: "var(--color-text-success)",
  warning: "var(--color-text-warning)",
  info: "var(--color-text-secondary)",
};

const toneBadgeVariant: Record<RevenueInsight["tone"], BadgeVariant> = {
  opportunity: "success",
  warning: "warning",
  info: "info",
};

const toneIcon = {
  opportunity: TrendingUp,
  warning: AlertTriangle,
  info: Store,
};

export default function RevenueInsightsPanel({
  fin,
  period,
  analytics,
}: {
  fin: FinancialSnapshot;
  period: RevenuePeriodSummary | null;
  analytics: DashboardAnalytics | null;
}) {
  const insights = buildInsights(fin, period, analytics);

  return (
    <AstryxSection
      title="What you can do next"
      icon={Lightbulb as IconType}
      actions={
        <Text type="supporting" color="secondary">
          Based on this period
        </Text>
      }
      contentPadding={0}
      index={3}
    >
      <VStack gap={0}>
        {insights.map((item, idx) => {
          const IconComp = toneIcon[item.tone];
          return (
            <div key={item.id} className="astryx-row-interactive">
              {idx > 0 && <Divider />}
              <div
                style={{
                  paddingInline: "var(--spacing-5, 20px)",
                  paddingBlock: "var(--spacing-4, 16px)",
                }}
              >
                <HStack gap={3} vAlign="start">
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 28,
                      height: 28,
                      borderRadius: "var(--radius-element, 8px)",
                      backgroundColor: "var(--color-background-muted)",
                      color: toneIconColor[item.tone],
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Icon icon={IconComp as IconType} size="sm" />
                  </span>
                  <VStack gap={1} style={{ minWidth: 0, flex: 1 }}>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Text type="body" weight="semibold" color="primary">
                        {item.title}
                      </Text>
                      <Badge
                        variant={toneBadgeVariant[item.tone]}
                        label={item.tone}
                      />
                    </HStack>
                    <Text type="supporting" color="secondary" style={{ lineHeight: 1.5 }}>
                      {item.body}
                    </Text>
                    {item.action && (
                      <div style={{ paddingTop: "var(--spacing-1, 4px)" }}>
                        <Button
                          label={item.action.label}
                          variant="ghost"
                          size="sm"
                          href={item.action.href}
                          as={Link}
                          endContent={<ArrowRight size={13} strokeWidth={1.75} />}
                        />
                      </div>
                    )}
                  </VStack>
                </HStack>
              </div>
            </div>
          );
        })}

        <Divider />

        <div
          style={{
            backgroundColor: "var(--color-background-muted)",
            paddingInline: "var(--spacing-5, 20px)",
            paddingBlock: "var(--spacing-3, 12px)",
          }}
        >
          <HStack gap={4} wrap="wrap" vAlign="center">
            <HStack gap={1.5} vAlign="center">
              <span style={{ color: "var(--color-text-secondary)", display: "inline-flex" }}>
                <Icon icon={Package as IconType} size="sm" />
              </span>
              <Text type="supporting" color="secondary">
                Offline catalog lines → inventory
              </Text>
            </HStack>
            <HStack gap={1.5} vAlign="center">
              <span style={{ color: "var(--color-text-secondary)", display: "inline-flex" }}>
                <Icon icon={Percent as IconType} size="sm" />
              </span>
              <Text type="supporting" color="secondary">
                Manual category lines → category profit
              </Text>
            </HStack>
          </HStack>
        </div>
      </VStack>
    </AstryxSection>
  );
}
