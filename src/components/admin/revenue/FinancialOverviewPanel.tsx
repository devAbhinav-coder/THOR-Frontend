"use client";

import { ArrowRight, Minus, Plus, Equal } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { formatPrice } from "@/lib/utils";
import { AstryxAnimatedItem } from "@/components/admin/astryx";
import type { FinancialSnapshot } from "@/lib/revenueMetrics";

type StepTone = "base" | "minus" | "plus" | "result" | "highlight";

const stepStyles: Record<
  StepTone,
  {
    bg?: string;
    border?: string;
    labelColor?: string;
    valueColor?: string;
    subColor?: string;
  }
> = {
  base: {
    bg: "var(--color-background-muted)",
    border: "var(--color-border-emphasized)",
  },
  minus: {
    border: "var(--color-border-error)",
    labelColor: "var(--color-text-error)",
    valueColor: "var(--color-text-error)",
  },
  plus: {
    border: "var(--color-border-success)",
    labelColor: "var(--color-text-success)",
    valueColor: "var(--color-text-success)",
  },
  result: {
    bg: "var(--color-background-muted)",
    border: "var(--color-text-primary)",
  },
  highlight: {
    bg: "var(--color-text-primary)",
    border: "var(--color-text-primary)",
    labelColor: "rgba(255,255,255,0.72)",
    valueColor: "var(--color-background-card)",
    subColor: "rgba(255,255,255,0.68)",
  },
};

function FlowStep({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone: StepTone;
}) {
  const s = stepStyles[tone];
  return (
    <div
      className="astryx-interactive-card"
      style={{
        flex: "1 1 130px",
        minWidth: 124,
        borderRadius: "var(--radius-element, 8px)",
        border: `1px solid ${s.border ?? "var(--color-border)"}`,
        backgroundColor: s.bg ?? "var(--color-background-card)",
        paddingInline: "var(--spacing-4, 16px)",
        paddingBlock: "var(--spacing-3, 12px)",
      }}
    >
      <VStack gap={1}>
        <Text
          type="supporting"
          weight="semibold"
          color="secondary"
          style={s.labelColor ? { color: s.labelColor } : undefined}
        >
          {label}
        </Text>
        <Text
          type="body"
          size="lg"
          weight="semibold"
          color="primary"
          hasTabularNumbers
          as="div"
          style={{
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            ...(s.valueColor ? { color: s.valueColor } : undefined),
          }}
        >
          {value}
        </Text>
        {sub ? (
          <Text
            type="supporting"
            color="secondary"
            style={{
              lineHeight: 1.25,
              ...(s.subColor ? { color: s.subColor } : undefined),
            }}
          >
            {sub}
          </Text>
        ) : null}
      </VStack>
    </div>
  );
}

function FlowArrow({ icon }: { icon: typeof ArrowRight }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        color: "var(--color-text-secondary)",
        paddingInline: "var(--spacing-1, 4px)",
      }}
    >
      <Icon icon={icon as IconType} size="sm" />
    </div>
  );
}

export default function FinancialOverviewPanel({
  fin,
}: {
  fin: FinancialSnapshot;
}) {
  const checkoutDiscounts = fin.promotionDiscounts + fin.couponDiscounts;
  const metricCards: {
    label: string;
    value: string;
    hint: string;
    valueColor?: string;
  }[] = [
    {
      label: "Gross revenue",
      value: formatPrice(fin.grossRevenue),
      hint: "Order checkout totals (paid + refunded)",
    },
    {
      label: "Net revenue",
      value: formatPrice(fin.netRevenue),
      hint: "Gross − refunds (cash retained)",
    },
    {
      label: "Net product revenue",
      value: formatPrice(fin.productRevenue),
      hint: "Paid line items only",
    },
    {
      label: "COGS",
      value: formatPrice(fin.cogs),
      hint: "Cost of goods sold (purchase cost)",
    },
    {
      label: "Gross profit",
      value: formatPrice(fin.grossProfit),
      hint: `${fin.grossMarginPct}% product margin`,
      valueColor: "var(--color-text-success)",
    },
    {
      label: "Net income",
      value: formatPrice(fin.netIncome),
      hint: `Profit + fees − offers · ${fin.netIncomeMarginPct}%`,
    },
    ...(fin.saleDiscounts > 0
      ? [
          {
            label: "Sale savings",
            value: formatPrice(fin.saleDiscounts),
            hint: "Catalog cuts (already in lines)",
            valueColor: "var(--color-text-warning)",
          },
        ]
      : []),
    ...(fin.promotionDiscounts > 0
      ? [
          {
            label: "Auto offers",
            value: formatPrice(fin.promotionDiscounts),
            hint: "Checkout promotion discount",
            valueColor: "var(--color-text-error)",
          },
        ]
      : []),
    ...(fin.couponDiscounts > 0
      ? [
          {
            label: "Coupons",
            value: formatPrice(fin.couponDiscounts),
            hint: "Code discounts at checkout",
            valueColor: "var(--color-text-error)",
          },
        ]
      : []),
    ...(fin.operatingExpenses > 0
      ? [
          {
            label: "Operating costs",
            value: formatPrice(fin.operatingExpenses),
            hint: "Logged in Operating costs",
            valueColor: "var(--color-text-error)",
          },
          {
            label: "Net after costs",
            value: formatPrice(fin.netAfterOperating),
            hint: "Net income − operating",
          },
        ]
      : []),
  ];

  return (
    <AstryxAnimatedItem index={0}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading
            level={2}
            color="primary"
            style={{
              fontSize: "var(--font-size-base, 14px)",
              fontWeight: "var(--font-weight-semibold, 600)",
            }}
          >
            Complete financial picture
          </Heading>
          <Text type="supporting" color="secondary">
            Gross revenue → net revenue (cash) · product revenue → gross profit → net income (after fees, auto offers &amp; coupons)
          </Text>
        </VStack>

        {/* Cash flow row */}
        <Card padding={5} className="astryx-section-card">
          <VStack gap={3}>
            <Text type="supporting" weight="semibold" color="secondary">
              Cash flow (orders)
            </Text>
            <div
              style={{
                display: "flex",
                alignItems: "stretch",
                gap: "var(--spacing-1, 4px)",
                overflowX: "auto",
                flexWrap: "wrap",
              }}
            >
              <FlowStep
                label="Gross revenue"
                value={formatPrice(fin.grossRevenue)}
                sub="All checkout totals"
                tone="base"
              />
              <FlowArrow icon={Minus} />
              <FlowStep
                label="Refunds"
                value={formatPrice(fin.refunds)}
                sub="Cash returned"
                tone="minus"
              />
              <FlowArrow icon={Equal} />
              <FlowStep
                label="Net revenue"
                value={formatPrice(fin.netRevenue)}
                sub="Cash you kept"
                tone="result"
              />
            </div>
          </VStack>
        </Card>

        {/* Profit flow row */}
        <Card padding={5} className="astryx-section-card">
          <VStack gap={3}>
            <Text type="supporting" weight="semibold" color="secondary">
              Profit (products sold)
            </Text>
            <div
              data-lenis-prevent
              style={{
                display: "flex",
                alignItems: "stretch",
                gap: "var(--spacing-1, 4px)",
                overflowX: "auto",
                paddingBottom: "var(--spacing-1, 4px)",
              }}
            >
              <FlowStep
                label="Net product revenue"
                value={formatPrice(fin.productRevenue)}
                sub="Paid line sales"
                tone="base"
              />
              <FlowArrow icon={Minus} />
              <FlowStep
                label="COGS"
                value={formatPrice(fin.cogs)}
                sub="Unit costs"
                tone="minus"
              />
              <FlowArrow icon={Equal} />
              <FlowStep
                label="Gross profit"
                value={formatPrice(fin.grossProfit)}
                sub={`${fin.grossMarginPct}% margin`}
                tone="result"
              />
              <FlowArrow icon={Plus} />
              <FlowStep
                label="Fees +"
                value={formatPrice(
                  fin.shippingFees + fin.codFees + fin.feesRetained,
                )}
                sub="Ship · COD · kept"
                tone="plus"
              />
              {fin.promotionDiscounts > 0 && (
                <>
                  <FlowArrow icon={Minus} />
                  <FlowStep
                    label="Auto offers −"
                    value={formatPrice(fin.promotionDiscounts)}
                    tone="minus"
                  />
                </>
              )}
              {fin.couponDiscounts > 0 && (
                <>
                  <FlowArrow icon={Minus} />
                  <FlowStep
                    label="Coupons −"
                    value={formatPrice(fin.couponDiscounts)}
                    tone="minus"
                  />
                </>
              )}
              {checkoutDiscounts <= 0 && (
                <>
                  <FlowArrow icon={Minus} />
                  <FlowStep
                    label="Offers −"
                    value={formatPrice(0)}
                    sub="No checkout discounts"
                    tone="minus"
                  />
                </>
              )}
              <FlowArrow icon={Equal} />
              <FlowStep
                label="Net income"
                value={formatPrice(fin.netIncome)}
                sub={
                  fin.operatingExpenses > 0
                    ? "Before shop costs"
                    : "After fees − auto offers − coupons"
                }
                tone={fin.operatingExpenses > 0 ? "result" : "highlight"}
              />
              {fin.operatingExpenses > 0 && (
                <>
                  <FlowArrow icon={Minus} />
                  <FlowStep
                    label="Operating costs"
                    value={formatPrice(fin.operatingExpenses)}
                    sub="Ship · pack · ads · misc"
                    tone="minus"
                  />
                  <FlowArrow icon={Equal} />
                  <FlowStep
                    label="Net after costs"
                    value={formatPrice(fin.netAfterOperating)}
                    sub="True bottom line (est.)"
                    tone="highlight"
                  />
                </>
              )}
            </div>
          </VStack>
        </Card>

        {/* All metrics grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
            gap: "var(--spacing-3, 12px)",
          }}
        >
          {metricCards.map((m) => (
            <Card key={m.label} padding={4} className="astryx-interactive-card">
              <VStack gap={1.5}>
                <Text type="supporting" color="secondary" weight="medium">
                  {m.label}
                </Text>
                <Text
                  type="body"
                  size="lg"
                  weight="semibold"
                  color="primary"
                  hasTabularNumbers
                  as="div"
                  style={{
                    lineHeight: 1.15,
                    letterSpacing: "-0.02em",
                    ...(m.valueColor ? { color: m.valueColor } : undefined),
                  }}
                >
                  {m.value}
                </Text>
                <Text type="supporting" color="secondary" style={{ lineHeight: 1.25 }}>
                  {m.hint}
                </Text>
              </VStack>
            </Card>
          ))}
        </div>
      </VStack>
    </AstryxAnimatedItem>
  );
}
