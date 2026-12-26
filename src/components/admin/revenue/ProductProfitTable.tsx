"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Divider } from "@astryxdesign/core/Divider";
import { Button } from "@astryxdesign/core/Button";
import { Banner } from "@astryxdesign/core/Banner";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { Center } from "@astryxdesign/core/Center";
import { formatPrice } from "@/lib/utils";
import type { ProductProfitRow } from "@/types";
import AdminPremiumBadge, {
  isAdminPremiumProduct,
} from "@/components/admin/AdminPremiumBadge";

function marginBadgeVariant(pct: number): BadgeVariant {
  if (pct >= 40) return "success";
  if (pct >= 20) return "info";
  if (pct > 0) return "warning";
  return "error";
}

export default function ProductProfitTable({
  products,
}: {
  products: ProductProfitRow[];
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<
    "profit" | "revenue" | "margin" | "units"
  >("profit");

  if (!products.length) {
    return (
      <Center style={{ paddingBlock: "var(--spacing-10, 40px)" }}>
        <Text type="body" color="secondary">
          No paid sales yet - profit breakdown appears after orders are paid.
        </Text>
      </Center>
    );
  }

  const sorted = [...products].sort((a, b) => {
    if (sortBy === "revenue") return b.revenue - a.revenue;
    if (sortBy === "margin") return b.marginPercent - a.marginPercent;
    if (sortBy === "units") return b.unitsSold - a.unitsSold;
    return b.profit - a.profit;
  });

  const totals = sorted.reduce(
    (acc, p) => ({
      revenue: acc.revenue + p.revenue,
      cogs: acc.cogs + p.cogs,
      profit: acc.profit + p.profit,
      units: acc.units + p.unitsSold,
    }),
    { revenue: 0, cogs: 0, profit: 0, units: 0 },
  );
  const totalMargin =
    totals.revenue > 0 ? (totals.profit / totals.revenue) * 100 : 0;

  return (
    <VStack gap={4}>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Text type="supporting" color="secondary" weight="medium">
          Sort by
        </Text>
        <SegmentedControl
          value={sortBy}
          onChange={(val) =>
            setSortBy(val as "profit" | "revenue" | "margin" | "units")
          }
          label="Sort products by"
          size="sm"
        >
          <SegmentedControlItem value="profit" label="Profit" />
          <SegmentedControlItem value="revenue" label="Revenue" />
          <SegmentedControlItem value="margin" label="Margin %" />
          <SegmentedControlItem value="units" label="Units" />
        </SegmentedControl>
      </HStack>

      {/* Summary row - one glance */}
      <Card
        padding={0}
        style={{
          overflow: "hidden",
          backgroundColor: "var(--color-text-primary)",
          borderColor: "var(--color-text-primary)",
          color: "var(--color-background-card)",
        }}
      >
        <div className="astryx-stats-strip-4">
          {[
            { label: "Total sold", value: `${totals.units.toLocaleString()} u` },
            { label: "Line revenue", value: formatPrice(totals.revenue) },
            { label: "Total COGS", value: formatPrice(totals.cogs) },
            {
              label: "Gross profit",
              value: `${formatPrice(totals.profit)} · ${totalMargin.toFixed(1)}%`,
            },
          ].map((item, idx) => (
            <div
              key={item.label}
              style={{
                paddingInline: "var(--spacing-5, 20px)",
                paddingBlock: "var(--spacing-4, 16px)",
                borderLeft:
                  idx > 0 ? "1px solid rgba(255,255,255,0.12)" : undefined,
              }}
            >
              <VStack gap={1}>
                <Text
                  type="supporting"
                  color="inherit"
                  style={{ opacity: 0.65 }}
                >
                  {item.label}
                </Text>
                <Text
                  type="body"
                  size="lg"
                  weight="semibold"
                  color="inherit"
                  hasTabularNumbers
                  as="div"
                >
                  {item.value}
                </Text>
              </VStack>
            </div>
          ))}
        </div>
      </Card>

      {/* Product rows */}
      <Card padding={0} style={{ overflow: "hidden" }}>
        {sorted.map((p, idx) => {
          const id = String(p._id);
          const open = expandedId === id;
          const missingCost = p.linesMissingCost > 0;
          return (
            <div key={id}>
              {idx > 0 && <Divider />}
              <button
                type="button"
                onClick={() => setExpandedId(open ? null : id)}
                className="astryx-row-interactive"
                aria-expanded={open}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-3, 12px)",
                  paddingInline: "var(--spacing-4, 16px)",
                  paddingBlock: "var(--spacing-3, 12px)",
                  textAlign: "left",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <span style={{ color: "var(--color-text-secondary)", flexShrink: 0, display: "inline-flex" }}>
                  <Icon
                    icon={(open ? ChevronDown : ChevronRight) as IconType}
                    size="sm"
                  />
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 24,
                    height: 24,
                    borderRadius: 9999,
                    backgroundColor: "var(--color-background-muted)",
                    border: "1px solid var(--color-border)",
                    fontSize: "var(--font-size-xs, 12px)",
                    fontWeight: "var(--font-weight-semibold, 600)",
                    fontVariantNumeric: "tabular-nums",
                    color: "var(--color-text-secondary)",
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </span>
                <div
                  style={{
                    position: "relative",
                    width: 40,
                    height: 40,
                    borderRadius: "var(--radius-element, 8px)",
                    overflow: "hidden",
                    backgroundColor: "var(--color-background-muted)",
                    border: "1px solid var(--color-border)",
                    flexShrink: 0,
                  }}
                >
                  {p.image ? (
                    <Image
                      src={p.image}
                      alt=""
                      fill
                      sizes="40px"
                      style={{ objectFit: "cover" }}
                    />
                  ) : null}
                </div>
                <VStack gap={0.5} style={{ minWidth: 0, flex: 1 }}>
                  <HStack gap={1.5} vAlign="center" style={{ minWidth: 0 }}>
                    <Text
                      type="body"
                      weight="semibold"
                      color="primary"
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {p.name}
                    </Text>
                    {isAdminPremiumProduct(p) ? (
                      <AdminPremiumBadge compact />
                    ) : null}
                  </HStack>
                  <Text
                    type="supporting"
                    color="secondary"
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {String(p.category || "").toLowerCase() === "premium"
                      ? "Premium Edit"
                      : p.category}
                  </Text>
                </VStack>

                <div
                  className="hidden sm:grid"
                  style={{
                    gridTemplateColumns: "repeat(4, minmax(68px, auto))",
                    gap: "var(--spacing-4, 16px)",
                    textAlign: "right",
                    flexShrink: 0,
                    alignItems: "center",
                  }}
                >
                  <VStack gap={0.5} hAlign="end">
                    <Text type="supporting" color="secondary">
                      Sold
                    </Text>
                    <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers>
                      {p.unitsSold}
                    </Text>
                  </VStack>
                  <VStack gap={0.5} hAlign="end">
                    <Text type="supporting" color="secondary">
                      Revenue
                    </Text>
                    <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers>
                      {formatPrice(p.revenue)}
                    </Text>
                  </VStack>
                  <VStack gap={0.5} hAlign="end">
                    <Text type="supporting" color="secondary">
                      Profit
                    </Text>
                    <Text
                      type="supporting"
                      weight="semibold"
                      hasTabularNumbers
                      style={{
                        color:
                          p.profit < 0
                            ? "var(--color-text-error)"
                            : "var(--color-text-success)",
                      }}
                    >
                      {formatPrice(p.profit)}
                    </Text>
                  </VStack>
                  <VStack gap={0.5} hAlign="end">
                    <Text type="supporting" color="secondary">
                      Margin
                    </Text>
                    <Badge
                      variant={marginBadgeVariant(p.marginPercent)}
                      label={`${p.marginPercent}%`}
                    />
                  </VStack>
                </div>

                <div
                  className="sm:hidden"
                  style={{ textAlign: "right", flexShrink: 0, minWidth: 88 }}
                >
                  <VStack gap={0.5} hAlign="end">
                    <Text type="supporting" color="secondary">
                      Revenue
                    </Text>
                    <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers>
                      {formatPrice(p.revenue)}
                    </Text>
                    <Text type="supporting" color="secondary">
                      Profit
                    </Text>
                    <Text
                      type="body"
                      weight="semibold"
                      hasTabularNumbers
                      style={{
                        color:
                          p.profit < 0
                            ? "var(--color-text-error)"
                            : "var(--color-text-success)",
                      }}
                    >
                      {formatPrice(p.profit)}
                    </Text>
                    <Badge
                      variant={marginBadgeVariant(p.marginPercent)}
                      label={`${p.marginPercent}%`}
                    />
                  </VStack>
                </div>
              </button>

              {open && (
                <div
                  className="astryx-panel-switch"
                  style={{
                    backgroundColor: "var(--color-background-muted)",
                    paddingInline: "var(--spacing-4, 16px)",
                    paddingBlock: "var(--spacing-4, 16px)",
                    borderTop: "1px solid var(--color-border)",
                  }}
                >
                  <VStack gap={3}>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                        gap: "var(--spacing-3, 12px)",
                      }}
                    >
                      <Detail label="Units sold" value={String(p.unitsSold)} />
                      <Detail label="Line revenue" value={formatPrice(p.revenue)} />
                      <Detail label="COGS" value={formatPrice(p.cogs)} />
                      <Detail
                        label="Gross profit"
                        value={formatPrice(p.profit)}
                        highlight
                      />
                      <Detail
                        label="Avg sell price"
                        value={formatPrice(p.avgSellPrice)}
                      />
                      <Detail
                        label="Avg unit cost"
                        value={formatPrice(p.avgUnitCost)}
                      />
                    </div>

                    {missingCost && (
                      <Banner
                        status="warning"
                        title={`${p.linesMissingCost} of ${p.orderLines} lines missing cost - set variant cost in Inventory.`}
                        container="card"
                      />
                    )}

                    <Stack direction="horizontal" hAlign="start">
                      <Button
                        label="Manage product"
                        variant="ghost"
                        size="sm"
                        href="/admin/products"
                        as={Link}
                        endContent={<ExternalLink size={13} strokeWidth={1.75} />}
                      />
                    </Stack>
                  </VStack>
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </VStack>
  );
}

function Detail({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <Card padding={3} className="astryx-interactive-card">
      <VStack gap={0.5}>
        <Text type="supporting" color="secondary">
          {label}
        </Text>
        <Text
          type="body"
          weight="semibold"
          color="primary"
          hasTabularNumbers
          style={
            highlight ? { color: "var(--color-text-success)" } : undefined
          }
        >
          {value}
        </Text>
      </VStack>
    </Card>
  );
}
