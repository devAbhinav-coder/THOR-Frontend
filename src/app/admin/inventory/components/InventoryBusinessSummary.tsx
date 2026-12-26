"use client";

import Link from "next/link";
import {
  ShoppingBag,
  IndianRupee,
  TrendingUp,
  Percent,
  ArrowUpRight,
  Receipt,
  Info,
  Minus,
  Equal,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import MetricTooltip from "@/components/admin/inventory/MetricTooltip";
import {
  INVENTORY_METRIC_NOTES,
  summaryTooltipLines,
} from "@/lib/inventoryMetrics";
import { AstryxAnimatedItem } from "@/components/admin/astryx";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";

export interface InventoryBusinessSummaryData {
  totalProducts: number;
  totalUnits: number;
  outOfStock: number;
  lowStock: number;
  totalInventoryValue: number;
  totalSaleValueOnHand?: number;
  totalSoldUnits?: number;
  totalGrossRevenue?: number;
  totalGrossCostOfSales?: number;
  totalGrossProfit?: number;
  overallMarginPercent?: number;
  productsWithSales?: number;
  totalEstimatedRevenue?: number;
  totalEstimatedProfit?: number;
  period?: string;
  periodLabel?: string;
  costMethod?: string;
  missingCostSkus?: number;
  missingCostTotalSkus?: number;
  periodLinesMissingCost?: number;
  periodOrderLines?: number;
  reorderSuggestions?: ReorderItem[];
}

export interface ReorderItem {
  productId: string;
  productName: string;
  sku: string;
  size?: string;
  color?: string;
  currentStock: number;
  unitsSoldInPeriod: number;
  avgDailySales: number;
  suggestedReorderQty: number;
  priorityScore: number;
  missingCost: boolean;
}

export interface OperatingCostsSnapshot {
  yearTotal: number;
  monthToDateTotal: number;
}

function PrimaryKpi({
  label,
  sublabel,
  value,
  icon: KpiIcon,
  tooltip,
  index,
}: {
  label: string;
  sublabel: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  tooltip?: React.ReactNode;
  index: number;
}) {
  return (
    <AstryxAnimatedItem index={index}>
      <Card
        padding={5}
        className="astryx-interactive-card"
        style={{ height: "100%", overflow: "visible" }}
      >
        <VStack gap={3} style={{ height: "100%", justifyContent: "space-between" }}>
          <HStack hAlign="between" vAlign="start" gap={2}>
            <VStack gap={0.5}>
              <HStack gap={1} vAlign="center">
                <Text type="supporting" weight="semibold" color="secondary">
                  {label}
                </Text>
                {tooltip}
              </HStack>
              <Text type="supporting" color="disabled">
                {sublabel}
              </Text>
            </VStack>
            <span
              className="astryx-card-icon"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 30,
                height: 30,
                borderRadius: "var(--radius-element, 8px)",
                backgroundColor: "var(--color-background-muted)",
                color: "var(--color-text-secondary)",
                flexShrink: 0,
              }}
            >
              <Icon icon={KpiIcon as IconType} size="sm" />
            </span>
          </HStack>
          <Text
            type="body"
            size="2xl"
            weight="semibold"
            color="primary"
            hasTabularNumbers
            as="div"
            style={{ lineHeight: 1.1, letterSpacing: "-0.02em" }}
          >
            {value}
          </Text>
        </VStack>
      </Card>
    </AstryxAnimatedItem>
  );
}

function SecondaryStat({
  label,
  value,
  hint,
  valueColor,
  tooltip,
  withDivider = false,
}: {
  label: string;
  value: string;
  hint?: string;
  valueColor?: string;
  tooltip?: React.ReactNode;
  withDivider?: boolean;
}) {
  return (
    <div
      className="astryx-pulse-cell"
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        paddingInline: "var(--spacing-4, 16px)",
        paddingBlock: "var(--spacing-3, 12px)",
        minWidth: 120,
        flex: "1 1 140px",
        borderLeft: withDivider ? "1px solid var(--color-border)" : undefined,
      }}
    >
      <HStack gap={1} vAlign="center">
        <Text type="supporting" weight="semibold" color="secondary">
          {label}
        </Text>
        {tooltip}
      </HStack>
      <Text
        type="body"
        weight="semibold"
        color="primary"
        hasTabularNumbers
        style={valueColor ? { color: valueColor, marginTop: 2 } : { marginTop: 2 }}
      >
        {value}
      </Text>
      {hint ? (
        <Text type="supporting" color="disabled">
          {hint}
        </Text>
      ) : null}
    </div>
  );
}

function FlowMini({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "base" | "minus" | "result";
}) {
  const borderColor =
    tone === "minus"
      ? "var(--color-border-error)"
      : tone === "result"
        ? "var(--color-border-success)"
        : "var(--color-border-emphasized)";
  const valueColor =
    tone === "result"
      ? "var(--color-text-success)"
      : tone === "minus"
        ? "var(--color-text-error)"
        : undefined;

  return (
    <Card
      variant="muted"
      padding={3}
      style={{
        minWidth: 112,
        flex: 1,
        borderColor,
      }}
    >
      <VStack gap={0.5}>
        <Text type="supporting" weight="semibold" color="secondary">
          {label}
        </Text>
        <Text
          type="body"
          weight="semibold"
          color="primary"
          hasTabularNumbers
          style={valueColor ? { color: valueColor } : undefined}
        >
          {value}
        </Text>
      </VStack>
    </Card>
  );
}

export default function InventoryBusinessSummary({
  summary,
  operatingCosts,
}: {
  summary: InventoryBusinessSummaryData;
  operatingCosts?: OperatingCostsSnapshot | null;
}) {
  const sold = summary.totalSoldUnits ?? 0;
  const grossRevenue =
    summary.totalGrossRevenue ?? summary.totalEstimatedRevenue ?? 0;
  const grossProfit =
    summary.totalGrossProfit ?? summary.totalEstimatedProfit ?? 0;
  const grossCost = summary.totalGrossCostOfSales ?? 0;
  const margin =
    summary.overallMarginPercent ??
    (grossRevenue > 0 ? Math.round((grossProfit / grossRevenue) * 100) : null);
  const stockAtCost = summary.totalInventoryValue ?? 0;
  const stockAtMrp = summary.totalSaleValueOnHand ?? 0;
  const opexYtd = operatingCosts?.yearTotal ?? 0;
  const isPeriod = Boolean(summary.period && summary.period !== "lifetime");

  const tips = summaryTooltipLines({
    sold,
    grossRevenue,
    grossCost,
    grossProfit,
    margin,
    stockAtCost,
    stockAtMrp,
  });

  const infoIcon = (
    <span
      style={{
        color: "var(--color-text-disabled)",
        display: "inline-flex",
        flexShrink: 0,
      }}
    >
      <Icon icon={Info as IconType} size="sm" />
    </span>
  );

  return (
    <VStack gap={3}>
      <Stack
        direction="horizontal"
        hAlign="between"
        vAlign="start"
        gap={3}
        wrap="wrap"
      >
        <VStack gap={1} style={{ maxWidth: 640 }}>
          <Heading level={2} color="primary" style={{ fontSize: "var(--font-size-base, 14px)" }}>
            Catalog snapshot
          </Heading>
          <Text type="supporting" color="secondary">
            Sold, revenue &amp; profit for{" "}
            <strong style={{ color: "var(--color-text-primary)" }}>
              {summary.periodLabel ?? "all time"}
            </strong>{" "}
            from{" "}
            <strong style={{ color: "var(--color-text-primary)" }}>
              paid order lines
            </strong>{" "}
            (website + offline/POS + B2B) - the same source as Revenue,
            Analytics and the dashboard. Stock values are the current snapshot.
            Click any Sold number below to see the orders behind it. For cash
            from orders use{" "}
            <Link
              href="/admin/revenue"
              style={{
                color: "var(--color-text-primary)",
                fontWeight: "var(--font-weight-semibold, 600)",
                textDecoration: "underline",
                textUnderlineOffset: 2,
              }}
            >
              Revenue
            </Link>
            .
          </Text>
        </VStack>

        <HStack gap={2} vAlign="center" wrap="wrap">
          {summary.costMethod === "weighted_average" ? (
            <Badge variant="purple" label="WAC costing" />
          ) : null}
          {sold > 0 ? (
            <Badge
              variant="success"
              label={`${summary.productsWithSales ?? 0} products with sales`}
            />
          ) : null}
          <Button
            label={
              opexYtd > 0
                ? `Operating costs · ${formatPrice(opexYtd)} YTD`
                : "Operating costs"
            }
            variant="secondary"
            size="sm"
            as={Link}
            href="/admin/expenses"
            icon={<Icon icon={Receipt as IconType} size="sm" />}
            endContent={<Icon icon={ArrowUpRight as IconType} size="sm" />}
          />
        </HStack>
      </Stack>

      <div className="astryx-grid-4" style={{ overflow: "visible" }}>
        <PrimaryKpi
          index={0}
          label={isPeriod ? "Units sold" : "Units sold (lifetime)"}
          sublabel={
            isPeriod
              ? "Paid orders in selected period"
              : "Paid orders · all time"
          }
          value={sold.toLocaleString("en-IN")}
          icon={ShoppingBag}
          tooltip={
            <MetricTooltip
              title="Units sold"
              lines={tips.unitsSold}
              note={INVENTORY_METRIC_NOTES.productLevelSales}
            >
              {infoIcon}
            </MetricTooltip>
          }
        />
        <PrimaryKpi
          index={1}
          label="Gross revenue"
          sublabel="Σ paid line totals (qty × price)"
          value={formatPrice(grossRevenue)}
          icon={IndianRupee}
          tooltip={
            <MetricTooltip
              title="Gross revenue"
              lines={tips.grossRevenue}
              note={INVENTORY_METRIC_NOTES.estMeaning}
            >
              {infoIcon}
            </MetricTooltip>
          }
        />
        <PrimaryKpi
          index={2}
          label="Gross profit"
          sublabel="Revenue − COGS (cost at sale)"
          value={formatPrice(grossProfit)}
          icon={TrendingUp}
          tooltip={
            <MetricTooltip
              title="Gross profit"
              lines={tips.grossProfit}
              note={INVENTORY_METRIC_NOTES.avgCost}
            >
              {infoIcon}
            </MetricTooltip>
          }
        />
        <PrimaryKpi
          index={3}
          label="Gross margin"
          sublabel="Gross profit ÷ revenue"
          value={margin != null && grossRevenue > 0 ? `${margin}%` : "-"}
          icon={Percent}
          tooltip={
            <MetricTooltip title="Gross margin" lines={tips.margin}>
              {infoIcon}
            </MetricTooltip>
          }
        />
      </div>

      {sold > 0 ? (
        <AstryxAnimatedItem index={4}>
          <Card
            padding={4}
            className="astryx-section-card"
            style={{ overflow: "visible" }}
          >
            <VStack gap={2}>
              <Text type="supporting" weight="semibold" color="secondary">
                Profit flow (paid orders)
              </Text>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <FlowMini
                  label="Revenue"
                  value={formatPrice(grossRevenue)}
                  tone="base"
                />
                <span
                  style={{
                    color: "var(--color-text-disabled)",
                    display: "inline-flex",
                    flexShrink: 0,
                  }}
                >
                  <Icon icon={Minus as IconType} size="sm" />
                </span>
                <FlowMini
                  label="COGS (sold)"
                  value={formatPrice(grossCost)}
                  tone="minus"
                />
                <span
                  style={{
                    color: "var(--color-text-disabled)",
                    display: "inline-flex",
                    flexShrink: 0,
                  }}
                >
                  <Icon icon={Equal as IconType} size="sm" />
                </span>
                <FlowMini
                  label="Gross profit"
                  value={formatPrice(grossProfit)}
                  tone="result"
                />
                {margin != null && grossRevenue > 0 ? (
                  <Badge variant="purple" label={`${margin}% margin`} />
                ) : null}
              </HStack>
              <Text type="supporting" color="disabled">
                Gross figures only (line price × qty, cost frozen at sale).
                Shipping, COD fees, discounts, refunds and operating costs are
                netted on the{" "}
                <Link
                  href="/admin/revenue"
                  style={{
                    color: "var(--color-text-primary)",
                    fontWeight: "var(--font-weight-semibold, 600)",
                    textDecoration: "underline",
                    textUnderlineOffset: 2,
                  }}
                >
                  Revenue
                </Link>{" "}
                page.
              </Text>
            </VStack>
          </Card>
        </AstryxAnimatedItem>
      ) : null}

      <AstryxAnimatedItem index={5}>
        <Card
          padding={0}
          className="astryx-section-card"
          style={{ overflow: "visible" }}
        >
          <div style={{ display: "flex", flexWrap: "wrap" }}>
            <SecondaryStat
              label="Active SKUs"
              value={summary.totalProducts.toLocaleString("en-IN")}
              hint={`${summary.totalUnits.toLocaleString("en-IN")} pcs in stock`}
            />
            <SecondaryStat
              withDivider
              label="Stock @ cost"
              value={formatPrice(stockAtCost)}
              hint="Godown investment"
              tooltip={
                <MetricTooltip
                  title="Stock @ cost"
                  lines={tips.stockAtCost}
                  note={INVENTORY_METRIC_NOTES.variantStock}
                >
                  {infoIcon}
                </MetricTooltip>
              }
            />
            <SecondaryStat
              withDivider
              label="Stock @ MRP"
              value={formatPrice(stockAtMrp)}
              hint="If all stock sells"
              tooltip={
                <MetricTooltip
                  title="Stock @ MRP"
                  lines={tips.stockAtMrp}
                  note={INVENTORY_METRIC_NOTES.effectiveSellPrice}
                >
                  {infoIcon}
                </MetricTooltip>
              }
            />
            <SecondaryStat
              withDivider
              label="COGS (sold)"
              value={formatPrice(grossCost)}
              hint="Cost of sold units"
              tooltip={
                <MetricTooltip
                  title="COGS on sold units"
                  lines={tips.grossProfit.slice(1, 2)}
                >
                  {infoIcon}
                </MetricTooltip>
              }
            />
            <SecondaryStat
              withDivider
              label="Alerts"
              value={`${summary.lowStock} low · ${summary.outOfStock} out`}
              hint="Needs reorder"
              valueColor="var(--color-text-warning)"
            />
            {opexYtd > 0 ? (
              <SecondaryStat
                withDivider
                label="Operating costs"
                value={formatPrice(opexYtd)}
                hint={`${formatPrice(operatingCosts?.monthToDateTotal ?? 0)} this month · separate log`}
                valueColor="var(--color-text-error)"
              />
            ) : null}
          </div>
        </Card>
      </AstryxAnimatedItem>
    </VStack>
  );
}
