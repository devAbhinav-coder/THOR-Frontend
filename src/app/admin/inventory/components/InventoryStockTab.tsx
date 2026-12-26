"use client";

import { useEffect, useMemo, useState } from "react";
import OrderLineThumbnail from "@/components/orders/OrderLineThumbnail";
import {
  Package,
  RefreshCw,
  Download,
  ChevronDown,
  ChevronRight,
  Pencil,
  Percent,
  Search,
  Info,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { inventoryApi, operatingExpensesApi } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { LOW_STOCK_ALERT_EXCLUSIVE_MAX } from "@/lib/inventoryConstants";
import toast from "react-hot-toast";
import AdminCategorySubcategoryFilters from "@/components/admin/shared/AdminCategorySubcategoryFilters";
import {
  fetchAdminCatalogCategories,
  fetchAdminCatalogSubcategories,
} from "@/lib/adminCatalog";
import AdminPremiumBadge, {
  isAdminPremiumProduct,
} from "@/components/admin/AdminPremiumBadge";
import InventoryBusinessSummary, {
  type InventoryBusinessSummaryData,
} from "./InventoryBusinessSummary";
import MetricTooltip from "@/components/admin/inventory/MetricTooltip";
import PeriodToolbar from "@/components/admin/shared/PeriodToolbar";
import MissingCostBanner from "@/components/admin/inventory/MissingCostBanner";
import ReorderSuggestionsPanel, {
  type ReorderItem,
} from "@/components/admin/inventory/ReorderSuggestionsPanel";
import {
  formatTurnover,
  INVENTORY_METRIC_NOTES,
  productRowTooltipLines,
} from "@/lib/inventoryMetrics";
import { downloadCsv } from "@/lib/csvExport";
import type { RevenuePeriod } from "@/lib/revenuePeriod";
import {
  formatSellPriceRange,
  variantCatalogMrp,
  variantCatalogSellPrice,
  variantPriceOverridesBase,
} from "@/lib/productPricing";
import BulkSellingPriceModal from "./BulkSellingPriceModal";
import ProductSalesBreakdownModal, {
  type ProductSalesBreakdownTarget,
} from "@/components/admin/inventory/ProductSalesBreakdownModal";
import { AstryxSection } from "@/components/admin/astryx";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
} from "@astryxdesign/core/Layout";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

interface Variant {
  sku: string;
  size?: string;
  color?: string;
  stock: number;
  price?: number;
  costPrice?: number;
  /** Units in paid order lines (period-aware). */
  soldCount?: number;
  /** Reservation counter stored on the variant (diagnostic). */
  counterSoldCount?: number;
  periodRevenue?: number;
  periodProfit?: number;
  missingCost?: boolean;
}

interface InventoryProduct {
  _id: string;
  name: string;
  category: string;
  fabric?: string;
  isPremium?: boolean;
  images: { url: string }[];
  variants: Variant[];
  totalStock: number;
  soldCount: number;
  price: number;
  comparePrice?: number;
  turnover: number | null;
  avgCost?: number;
  stockValue?: number;
  grossRevenue?: number;
  grossCostOfSales?: number;
  grossProfit?: number;
  estimatedRevenue?: number;
  estimatedCost?: number;
  estimatedProfit?: number;
  marginPercent?: number | null;
  effectiveSellPrice?: number;
  hasVariantPriceSpread?: boolean;
  isPeriodView?: boolean;
  /** Reservation counter stored on the product doc (diagnostic). */
  counterSoldCount?: number;
  /** counterSoldCount − paid units (lifetime only; null for period views). */
  counterDrift?: number | null;
  /** @deprecated use counterSoldCount */
  lifetimeSoldCount?: number;
  variantsMissingCost?: number;
}

const REASONS = [
  { value: "purchase", label: "Purchase / Received" },
  { value: "sale_return", label: "Sale Return" },
  { value: "damage", label: "Damage / Loss" },
  { value: "manual_correction", label: "Manual Correction" },
  { value: "opening_stock", label: "Opening Stock" },
];

const SORT_OPTIONS = [
  { value: "-sold", label: "Best sellers" },
  { value: "-updatedAt", label: "Recently updated" },
  { value: "-stock", label: "Stock high → low" },
  { value: "stock", label: "Stock low → high" },
  { value: "name", label: "Name A–Z" },
  { value: "-name", label: "Name Z–A" },
  { value: "category", label: "Category" },
];

const QUICK_FILTERS = [
  { id: "all", label: "All" },
  { id: "premium", label: "Premium" },
  { id: "sold", label: "With sales" },
  { id: "low", label: "Low stock" },
  { id: "out", label: "Out of stock" },
  { id: "missing_cost", label: "Missing cost" },
] as const;

function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) return <Badge variant="error" label="Out" />;
  if (stock < LOW_STOCK_ALERT_EXCLUSIVE_MAX)
    return <Badge variant="warning" label={`${stock} low`} />;
  return <Badge variant="success" label={String(stock)} />;
}

function AdjustModal({
  product,
  variant,
  onClose,
  onSaved,
}: {
  product: InventoryProduct;
  variant: Variant;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [delta, setDelta] = useState("");
  const [costPrice, setCostPrice] = useState(String(variant.costPrice || ""));
  const [price, setPrice] = useState(
    String(variant.price || product.price || ""),
  );
  const [reason, setReason] = useState("manual_correction");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const parsedDelta = useMemo(() => {
    const raw = delta.trim();
    if (raw === "" || raw === "-" || raw === "+") return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  }, [delta]);

  const projectedStock = variant.stock + parsedDelta;

  const handle = async () => {
    const d = parsedDelta;
    const cp = parseFloat(costPrice);
    const p = parseFloat(price);

    if (d === 0 && isNaN(cp) && isNaN(p)) {
      toast.error("Enter a stock change or update a price");
      return;
    }
    if (d !== 0 && projectedStock < 0) {
      toast.error(`Cannot go below 0 (would be ${projectedStock})`);
      return;
    }

    setSaving(true);
    try {
      await inventoryApi.adjustStock(product._id, variant.sku, {
        delta: d,
        reason,
        note: note || undefined,
        costPrice: isNaN(cp) ? undefined : cp,
        price: isNaN(p) ? undefined : p,
      });
      toast.success("Stock & pricing updated");
      onSaved();
      onClose();
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={460}
      purpose="form"
      padding={0}
    >
      <Layout
        height="auto"
        defaultHasDividers
        header={
          <DialogHeader
            title="Adjust Stock"
            onOpenChange={(isOpen) => {
              if (!isOpen) onClose();
            }}
            hasDivider
          />
        }
        content={
          <LayoutContent>
            <div style={{ padding: "var(--spacing-5, 20px)" }}>
              <VStack gap={4}>
                <Card variant="muted" padding={3}>
                  <VStack gap={0.5}>
                    <Text type="body" weight="semibold" color="primary">
                      {product.name}
                    </Text>
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      SKU: {variant.sku} · Current stock: {variant.stock}
                    </Text>
                  </VStack>
                </Card>

                <Grid columns={2} gap={3}>
                  <TextInput
                    label="Stock Delta (+/-)"
                    value={delta}
                    onChange={(val) => setDelta(val)}
                    placeholder="e.g. +10 or -2"
                    inputMode="numeric"
                    description={
                      parsedDelta !== 0
                        ? `Change amount, not final stock. After save: ${Math.max(0, projectedStock)} units`
                        : "Change amount, not final stock."
                    }
                    status={
                      parsedDelta !== 0 && projectedStock < 0
                        ? {
                            type: "error",
                            message: `After save: ${projectedStock} units`,
                          }
                        : undefined
                    }
                  />
                  <Selector
                    label="Reason"
                    options={REASONS}
                    value={reason}
                    onChange={(val) => setReason(val)}
                  />
                </Grid>

                <Grid columns={2} gap={3}>
                  <TextInput
                    label="Unit Cost ₹"
                    value={costPrice}
                    onChange={(val) => setCostPrice(val)}
                    placeholder="0.00"
                    inputMode="decimal"
                  />
                  <TextInput
                    label="Selling Price ₹"
                    value={price}
                    onChange={(val) => setPrice(val)}
                    placeholder="0.00"
                    inputMode="decimal"
                  />
                </Grid>

                <TextInput
                  label="Adjustment Note"
                  value={note}
                  onChange={(val) => setNote(val)}
                  placeholder="e.g. Correcting cost after invoice"
                />
              </VStack>
            </div>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={3} style={{ width: "100%" }}>
              <Button
                label="Cancel"
                variant="secondary"
                width="100%"
                onClick={onClose}
              />
              <Button
                label={saving ? "Saving…" : "Apply"}
                variant="primary"
                width="100%"
                isLoading={saving}
                isDisabled={saving}
                onClick={() => void handle()}
              />
            </HStack>
          </LayoutFooter>
        }
      />
    </Dialog>
  );
}

function marginTextColor(pct: number): string {
  if (pct >= 30) return "var(--color-text-success)";
  if (pct >= 15) return "var(--color-text-primary)";
  if (pct > 0) return "var(--color-text-warning)";
  return "var(--color-text-error)";
}

function VariantBreakdownPanel({
  product,
  onAdjust,
  onShowSales,
}: {
  product: InventoryProduct;
  onAdjust: (v: Variant) => void;
  onShowSales: (sku?: string) => void;
}) {
  const periodView = Boolean(product.isPeriodView);
  const lifetimeView = product.counterDrift != null;

  return (
    <Card padding={0} style={{ overflow: "hidden" }}>
      <div
        style={{
          paddingInline: "var(--spacing-4, 16px)",
          paddingBlock: "var(--spacing-2, 8px)",
          backgroundColor: "var(--color-background-muted)",
        }}
      >
        <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
          <Text type="supporting" weight="semibold" color="primary">
            Variant / SKU details
          </Text>
          <Text type="supporting" color="secondary">
            Per-SKU sold · revenue · profit from paid orders · click a Sold
            number to see which orders
          </Text>
        </HStack>
      </div>
      <Divider />
      <div style={{ overflowX: "auto" }}>
        <Table density="compact" dividers="rows" hasHover>
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell>Variant</TableHeaderCell>
              <TableHeaderCell>SKU</TableHeaderCell>
              <TableHeaderCell style={{ textAlign: "right" }}>
                Stock
              </TableHeaderCell>
              <TableHeaderCell style={{ textAlign: "right" }}>
                Sold
              </TableHeaderCell>
              <TableHeaderCell style={{ textAlign: "right" }}>
                Sell
              </TableHeaderCell>
              <TableHeaderCell style={{ textAlign: "right" }}>
                MRP
              </TableHeaderCell>
              <TableHeaderCell style={{ textAlign: "right" }}>
                Cost
              </TableHeaderCell>
              {periodView ? (
                <>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Revenue
                  </TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Profit
                  </TableHeaderCell>
                </>
              ) : null}
              {!periodView ? (
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Margin
                </TableHeaderCell>
              ) : null}
              <TableHeaderCell style={{ textAlign: "right" }}>
                Stock value
              </TableHeaderCell>
              <TableHeaderCell style={{ textAlign: "right" }}>
                Action
              </TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {product.variants.map((v) => {
              const varLabel =
                [v.size, v.color].filter(Boolean).join(" / ") || "Default";
              const sell = variantCatalogSellPrice(v, product.price);
              const mrp = variantCatalogMrp(v, product);
              const cost = v.costPrice;
              const varMargin =
                !periodView && cost != null && sell > 0
                  ? Math.round(((sell - cost) / sell) * 100)
                  : null;
              const stockValue = (cost ?? 0) * v.stock;
              const sellOverride = variantPriceOverridesBase(v, product.price);
              const skuSold = v.soldCount ?? 0;
              const skuRevenue = periodView ? v.periodRevenue : undefined;
              const skuProfit = periodView ? v.periodProfit : undefined;

              return (
                <TableRow key={v.sku} className="astryx-row-interactive">
                  <TableCell>
                    <Text type="supporting" weight="medium" color="primary">
                      {varLabel}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text type="code" color="secondary">
                      {v.sku}
                    </Text>
                  </TableCell>
                  <TableCell style={{ textAlign: "right" }}>
                    <StockBadge stock={v.stock} />
                  </TableCell>
                  <TableCell style={{ textAlign: "right" }}>
                    <Button
                      label={String(skuSold)}
                      variant={
                        lifetimeView &&
                        v.counterSoldCount != null &&
                        v.counterSoldCount !== skuSold
                          ? "secondary"
                          : "ghost"
                      }
                      size="sm"
                      tooltip="Which orders sold this SKU?"
                      onClick={(e) => {
                        e.stopPropagation();
                        onShowSales(v.sku);
                      }}
                    />
                  </TableCell>
                  <TableCell style={{ textAlign: "right" }}>
                    <VStack gap={0} hAlign="end">
                      <Text
                        type="supporting"
                        weight="semibold"
                        color="primary"
                        hasTabularNumbers
                      >
                        {formatPrice(sell)}
                      </Text>
                      {sellOverride ? (
                        <Text type="supporting" color="accent">
                          variant price
                        </Text>
                      ) : null}
                    </VStack>
                  </TableCell>
                  <TableCell style={{ textAlign: "right" }}>
                    {mrp != null ? (
                      <Text
                        type="supporting"
                        color="disabled"
                        hasTabularNumbers
                        style={{ textDecoration: "line-through" }}
                      >
                        {formatPrice(mrp)}
                      </Text>
                    ) : (
                      <Text type="supporting" color="disabled">
                        -
                      </Text>
                    )}
                  </TableCell>
                  <TableCell style={{ textAlign: "right" }}>
                    {cost != null ? (
                      <Text
                        type="supporting"
                        weight="semibold"
                        color="primary"
                        hasTabularNumbers
                      >
                        {formatPrice(cost)}
                      </Text>
                    ) : (
                      <Badge variant="warning" label="Not set" />
                    )}
                  </TableCell>
                  {periodView ? (
                    <>
                      <TableCell style={{ textAlign: "right" }}>
                        <Text
                          type="supporting"
                          weight="semibold"
                          color="primary"
                          hasTabularNumbers
                        >
                          {skuSold > 0 && skuRevenue != null
                            ? formatPrice(skuRevenue)
                            : "-"}
                        </Text>
                      </TableCell>
                      <TableCell style={{ textAlign: "right" }}>
                        <Text
                          type="supporting"
                          weight="semibold"
                          hasTabularNumbers
                          style={{
                            color:
                              skuSold > 0 && skuProfit != null
                                ? "var(--color-text-success)"
                                : "var(--color-text-disabled)",
                          }}
                        >
                          {skuSold > 0 && skuProfit != null
                            ? formatPrice(skuProfit)
                            : "-"}
                        </Text>
                      </TableCell>
                    </>
                  ) : null}
                  {!periodView ? (
                    <TableCell style={{ textAlign: "right" }}>
                      {varMargin != null ? (
                        <Text
                          type="supporting"
                          weight="semibold"
                          hasTabularNumbers
                          style={{ color: marginTextColor(varMargin) }}
                        >
                          {varMargin}%
                        </Text>
                      ) : (
                        <Text type="supporting" color="disabled">
                          -
                        </Text>
                      )}
                    </TableCell>
                  ) : null}
                  <TableCell style={{ textAlign: "right" }}>
                    <Text
                      type="supporting"
                      color="secondary"
                      hasTabularNumbers
                    >
                      {cost != null ? formatPrice(stockValue) : "-"}
                    </Text>
                  </TableCell>
                  <TableCell style={{ textAlign: "right" }}>
                    <Button
                      label="Adjust"
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={Pencil as IconType} size="sm" />}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdjust(v);
                      }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}

function ProductRow({
  product,
  onAdjust,
  onShowSales,
}: {
  product: InventoryProduct;
  onAdjust: (v: Variant) => void;
  onShowSales: (sku?: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const img = product.images[0]?.url;
  const sold = product.soldCount ?? 0;
  const hasSales = sold > 0;
  const drift = product.counterDrift ?? 0;
  const hasDrift = product.counterDrift != null && drift !== 0;

  const variantWithCost = product.variants.find(
    (v) => v.costPrice !== undefined && v.costPrice !== null,
  );
  const fallbackMargin = variantWithCost
    ? Math.round(
        (((variantWithCost.price ?? product.price) -
          (variantWithCost.costPrice ?? 0)) /
          (variantWithCost.price ?? product.price)) *
          100,
      )
    : null;
  const marginPct = product.marginPercent ?? fallbackMargin;
  const turnoverLabel = formatTurnover(product.turnover);
  const rowTips = productRowTooltipLines(product);
  const infoIcon = (
    <span
      className="opacity-0 group-hover:opacity-100 transition-opacity"
      style={{
        color: "var(--color-text-disabled)",
        display: "inline-flex",
        flexShrink: 0,
      }}
    >
      <Icon icon={Info as IconType} size="sm" />
    </span>
  );

  const toggle = () => setExpanded((v) => !v);

  return (
    <>
      <TableRow
        className="group astryx-row-interactive"
        onClick={toggle}
        aria-expanded={expanded}
        style={{
          cursor: "pointer",
          backgroundColor: expanded
            ? "var(--color-background-muted)"
            : undefined,
        }}
      >
        <TableCell>
          <HStack gap={3} vAlign="center">
            <div
              style={{
                width: 36,
                aspectRatio: "3/4",
                flexShrink: 0,
              }}
            >
              <OrderLineThumbnail
                image={img}
                name={product.name}
                className="h-full w-full rounded-lg"
                sizes="36px"
              />
            </div>
            <VStack gap={0.5} style={{ minWidth: 0 }}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Text
                  type="body"
                  weight="semibold"
                  color="primary"
                  maxLines={1}
                  style={{ maxWidth: 220 }}
                >
                  {product.name}
                </Text>
                {isAdminPremiumProduct(product) ? (
                  <AdminPremiumBadge compact />
                ) : null}
              </HStack>
              <Text type="supporting" color="disabled">
                {product.category}
                {product.fabric ? ` · ${product.fabric}` : ""}
              </Text>
            </VStack>
          </HStack>
        </TableCell>

        <TableCell>
          <VStack gap={0}>
            <Text type="body" color="secondary" hasTabularNumbers>
              {product.variants.length} SKU
            </Text>
            <Text type="supporting" color="disabled">
              {expanded ? "Hide detail" : "View detail"}
            </Text>
          </VStack>
        </TableCell>

        <TableCell style={{ textAlign: "center" }}>
          <StockBadge stock={product.totalStock} />
        </TableCell>

        <TableCell style={{ textAlign: "center" }}>
          <Button
            label={String(sold)}
            variant={hasDrift ? "secondary" : "ghost"}
            size="sm"
            tooltip={
              hasDrift
                ? `Paid orders: ${sold} · catalog counter: ${product.counterSoldCount} (${drift > 0 ? "+" : ""}${drift}). Click for the order list.`
                : "Click to see which orders / channels sold this"
            }
            onClick={(e) => {
              e.stopPropagation();
              onShowSales();
            }}
            endContent={
              hasDrift ? (
                <Text type="supporting" color="disabled">
                  ({product.counterSoldCount})
                </Text>
              ) : undefined
            }
          />
        </TableCell>

        <TableCell style={{ textAlign: "right", whiteSpace: "nowrap" }}>
          <VStack gap={0} hAlign="end">
            <Text
              type="body"
              weight="semibold"
              color="primary"
              hasTabularNumbers
            >
              {formatSellPriceRange(product)}
            </Text>
            {product.hasVariantPriceSpread ? (
              <Text type="supporting" color="accent">
                per SKU prices differ
              </Text>
            ) : null}
            {product.comparePrice != null &&
            product.comparePrice > product.price ? (
              <Text
                type="supporting"
                color="disabled"
                hasTabularNumbers
                style={{ textDecoration: "line-through" }}
              >
                MRP {formatPrice(product.comparePrice)}
              </Text>
            ) : null}
          </VStack>
        </TableCell>

        <TableCell style={{ textAlign: "right", whiteSpace: "nowrap" }}>
          {hasSales ? (
            <MetricTooltip
              title={`${product.name} - revenue`}
              lines={rowTips.slice(0, 4)}
              note={INVENTORY_METRIC_NOTES.productLevelSales}
              align="right"
            >
              <VStack gap={0} hAlign="end" style={{ cursor: "help" }}>
                <HStack gap={1} vAlign="center">
                  <Text
                    type="supporting"
                    weight="semibold"
                    color="primary"
                    hasTabularNumbers
                  >
                    {formatPrice(
                      product.grossRevenue ?? product.estimatedRevenue ?? 0,
                    )}
                  </Text>
                  {infoIcon}
                </HStack>
                <Text type="supporting" color="disabled">
                  gross revenue
                </Text>
              </VStack>
            </MetricTooltip>
          ) : (
            <Text type="supporting" color="disabled">
              -
            </Text>
          )}
        </TableCell>

        <TableCell style={{ textAlign: "right", whiteSpace: "nowrap" }}>
          {hasSales ? (
            <MetricTooltip
              title={`${product.name} - COGS`}
              lines={rowTips.slice(2, 5)}
              note={INVENTORY_METRIC_NOTES.avgCost}
              align="right"
            >
              <VStack gap={0} hAlign="end" style={{ cursor: "help" }}>
                <HStack gap={1} vAlign="center">
                  <Text
                    type="supporting"
                    weight="semibold"
                    color="secondary"
                    hasTabularNumbers
                  >
                    {formatPrice(
                      product.grossCostOfSales ?? product.estimatedCost ?? 0,
                    )}
                  </Text>
                  {infoIcon}
                </HStack>
                <Text type="supporting" color="disabled">
                  COGS
                </Text>
              </VStack>
            </MetricTooltip>
          ) : (
            <Text type="supporting" color="disabled">
              -
            </Text>
          )}
        </TableCell>

        <TableCell style={{ textAlign: "right", whiteSpace: "nowrap" }}>
          {hasSales ? (
            <MetricTooltip
              title={`${product.name} - profit`}
              lines={rowTips}
              note={INVENTORY_METRIC_NOTES.catalogVsOrders}
              align="right"
            >
              <VStack gap={0} hAlign="end" style={{ cursor: "help" }}>
                <HStack gap={1} vAlign="center">
                  <Text
                    type="body"
                    weight="semibold"
                    hasTabularNumbers
                    style={{
                      color:
                        (product.grossProfit ?? product.estimatedProfit ?? 0) >=
                        0
                          ? "var(--color-text-success)"
                          : "var(--color-text-error)",
                    }}
                  >
                    {formatPrice(
                      product.grossProfit ?? product.estimatedProfit ?? 0,
                    )}
                  </Text>
                  {infoIcon}
                </HStack>
                <Text type="supporting" color="disabled">
                  gross profit
                </Text>
              </VStack>
            </MetricTooltip>
          ) : (
            <Text type="supporting" color="disabled">
              -
            </Text>
          )}
        </TableCell>

        <TableCell style={{ textAlign: "center" }}>
          {turnoverLabel === "Sold out" ? (
            <Badge variant="neutral" label="Sold out" />
          ) : (
            <MetricTooltip
              title="Inventory velocity"
              lines={[
                { label: "Sold (paid orders)", value: String(sold) },
                { label: "In stock", value: String(product.totalStock) },
                { label: "Turnover", value: turnoverLabel, highlight: true },
              ]}
              note="Units sold ÷ current stock. Higher = faster moving."
              align="center"
            >
              <span style={{ cursor: "help", display: "inline-flex" }}>
                <Badge
                  variant={
                    (product.turnover ?? 0) >= 2
                      ? "success"
                      : (product.turnover ?? 0) >= 1
                        ? "info"
                        : (product.turnover ?? 0) >= 0.5
                          ? "warning"
                          : "neutral"
                  }
                  label={turnoverLabel}
                />
              </span>
            </MetricTooltip>
          )}
        </TableCell>

        <TableCell style={{ textAlign: "right" }}>
          {marginPct != null ? (
            <MetricTooltip
              title={`${product.name} - margin`}
              lines={[
                {
                  label: "Sell price used",
                  value: formatSellPriceRange(product),
                },
                {
                  label: "Avg cost",
                  value: product.avgCost
                    ? formatPrice(product.avgCost)
                    : "Not set",
                },
                { label: "Margin", value: `${marginPct}%`, highlight: true },
              ]}
              note="(Sell − avg cost) ÷ sell. Per-variant margins in SKU detail below."
              align="right"
            >
              <VStack gap={0} hAlign="end" style={{ cursor: "help" }}>
                <HStack gap={1} vAlign="center">
                  <Text
                    type="body"
                    weight="semibold"
                    hasTabularNumbers
                    style={{ color: marginTextColor(marginPct) }}
                  >
                    {marginPct}%
                  </Text>
                  {infoIcon}
                </HStack>
                {product.avgCost != null && product.avgCost > 0 ? (
                  <Text type="supporting" color="disabled" hasTabularNumbers>
                    avg cost {formatPrice(product.avgCost)}
                  </Text>
                ) : null}
              </VStack>
            </MetricTooltip>
          ) : (
            <Text type="supporting" color="disabled">
              -
            </Text>
          )}
        </TableCell>

        <TableCell style={{ textAlign: "right" }}>
          <span
            style={{
              color: "var(--color-text-disabled)",
              display: "inline-flex",
            }}
          >
            <Icon
              icon={(expanded ? ChevronDown : ChevronRight) as IconType}
              size="sm"
            />
          </span>
        </TableCell>
      </TableRow>
      {expanded ? (
        <TableRow
          style={{ backgroundColor: "var(--color-background-muted)" }}
        >
          <TableCell
            colSpan={11}
            style={{
              padding: "var(--spacing-3, 12px) var(--spacing-4, 16px)",
              paddingLeft: "var(--spacing-10, 40px)",
            }}
          >
            <VariantBreakdownPanel
              product={product}
              onAdjust={onAdjust}
              onShowSales={onShowSales}
            />
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}

export default function InventoryStockTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [subcategoryFilter, setSubcategoryFilter] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("-sold");
  const [period, setPeriod] = useState<RevenuePeriod>("lifetime");
  const [year, setYear] = useState(new Date().getFullYear());
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const [adjustTarget, setAdjustTarget] = useState<{
    p: InventoryProduct;
    v: Variant;
  } | null>(null);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [salesTarget, setSalesTarget] =
    useState<ProductSalesBreakdownTarget | null>(null);

  const years = Array.from(
    { length: 5 },
    (_, i) => new Date().getFullYear() - i,
  );

  const { data: catalogCategories = [] } = useQuery({
    queryKey: ["admin-catalog-categories"],
    queryFn: fetchAdminCatalogCategories,
  });

  const { data: catalogSubcategories = [] } = useQuery({
    queryKey: ["admin-catalog-subcategories"],
    queryFn: fetchAdminCatalogSubcategories,
  });

  const productCategoryOptions = useMemo(
    () =>
      catalogCategories
        .filter((c) => !c.isGiftCategory && c.name.toLowerCase() !== "gifting")
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name)),
    [catalogCategories],
  );

  useEffect(() => {
    setSubcategoryFilter("");
  }, [categoryFilter]);

  const stockQueryKey = [
    "admin-inventory-stock",
    page,
    search,
    categoryFilter,
    subcategoryFilter,
    filter,
    sort,
    period,
    year,
  ] as const;

  const {
    data,
    isLoading: loading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: stockQueryKey,
    queryFn: async () => {
      try {
        const params: Record<string, string | number> = {
          page,
          limit: 20,
          filter,
          sort,
          period,
        };
        if (search) params.search = search;
        if (categoryFilter) params.category = categoryFilter;
        if (subcategoryFilter) params.subcategory = subcategoryFilter;
        if (period === "year") params.year = year;
        if (period === "month") params.month = new Date().getMonth() + 1;

        const [res, opexRes] = await Promise.all([
          inventoryApi.getOverview(params),
          operatingExpensesApi.getSummary({
            year: period === "year" ? year : new Date().getFullYear(),
          }),
        ]);
        const opex = (
          opexRes.data as {
            summary?: { yearTotal?: number; monthToDateTotal?: number };
          }
        ).summary;
        return {
          products:
            (res.data as { products?: InventoryProduct[] }).products ?? [],
          summary:
            (res.data as { summary?: InventoryBusinessSummaryData }).summary ??
            null,
          operatingCosts: opex
            ? {
                yearTotal: opex.yearTotal ?? 0,
                monthToDateTotal: opex.monthToDateTotal ?? 0,
              }
            : null,
          totalPages: res.pagination?.totalPages ?? 1,
          total: res.pagination?.total ?? 0,
        };
      } catch (err) {
        toast.error("Failed to load inventory");
        throw err;
      }
    },
  });

  const products = data?.products ?? [];
  const summary = data?.summary ?? null;
  const operatingCosts = data?.operatingCosts ?? null;
  const totalPages = data?.totalPages ?? 1;
  const total = data?.total ?? 0;

  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
  };
  const handleCategoryFilter = (v: string) => {
    setCategoryFilter(v);
    setPage(1);
  };
  const handleSubcategoryFilter = (v: string) => {
    setSubcategoryFilter(v);
    setPage(1);
  };
  const handleFilter = (f: string) => {
    setFilter(f);
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await inventoryApi.exportRows();
      const rows =
        (res.data as { rows?: Record<string, unknown>[] }).rows ?? [];
      downloadCsv(
        `inventory-export-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          "Product",
          "Category",
          "SKU",
          "Size",
          "Color",
          "Stock",
          "List price",
          "Cost",
          "Sold (SKU)",
          "Sold (Product)",
          "HSN",
          "Stock Value",
        ],
        rows.map((r) => [
          r.productName,
          r.category,
          r.sku,
          r.size,
          r.color,
          r.stock,
          r.mrp,
          r.costPrice,
          r.soldCountSku,
          r.soldCountProduct,
          r.hsnCode,
          r.stockValue,
        ]),
      );
      toast.success(`Exported ${rows.length} SKU rows`);
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const invalidateStock = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-inventory-stock"] });
  };

  const reorderItems = (summary?.reorderSuggestions ?? []) as ReorderItem[];

  return (
    <VStack gap={5}>
      <PeriodToolbar
        period={period}
        year={year}
        years={years}
        periodLabel={summary?.periodLabel}
        onPeriodChange={(p) => {
          setPeriod(p);
          setPage(1);
        }}
        onYearChange={(y) => {
          setYear(y);
          setPage(1);
        }}
      />

      {summary ? (
        <MissingCostBanner
          missingSkus={summary.missingCostSkus ?? 0}
          totalSkus={summary.missingCostTotalSkus ?? 0}
          periodLinesMissingCost={summary.periodLinesMissingCost}
          periodOrderLines={summary.periodOrderLines}
          onFilterMissingCost={() => handleFilter("missing_cost")}
        />
      ) : null}

      {summary ? (
        <InventoryBusinessSummary
          summary={summary}
          operatingCosts={operatingCosts}
        />
      ) : null}

      {reorderItems.length > 0 ? (
        <ReorderSuggestionsPanel items={reorderItems} />
      ) : null}

      <AstryxSection padding={0} index={2}>
        <div
          className="astryx-sticky-surface"
          style={{
            padding: "var(--spacing-3, 12px) var(--spacing-4, 16px)",
            backgroundColor: "var(--color-background-surface)",
          }}
        >
          <HStack gap={2} vAlign="center" wrap="wrap">
            <div style={{ minWidth: 180, flex: "0 1 210px" }}>
              <TextInput
                label="Search inventory"
                isLabelHidden
                size="sm"
                type="search"
                value={search}
                onChange={handleSearch}
                placeholder="Search product, SKU…"
                startIcon={<Icon icon={Search as IconType} size="sm" />}
                hasClear
              />
            </div>

            <AdminCategorySubcategoryFilters
              categories={productCategoryOptions}
              allSubcategories={catalogSubcategories}
              categoryValue={categoryFilter}
              subcategoryValue={subcategoryFilter}
              onCategoryChange={handleCategoryFilter}
              onSubcategoryChange={handleSubcategoryFilter}
            />

            <div style={{ width: 160 }}>
              <Selector
                label="Sort inventory"
                isLabelHidden
                size="sm"
                options={SORT_OPTIONS}
                value={sort}
                onChange={(val) => {
                  setSort(val);
                  setPage(1);
                }}
              />
            </div>

            <HStack gap={1.5} wrap="wrap">
              {QUICK_FILTERS.map((f) => (
                <Button
                  key={f.id}
                  label={f.label}
                  size="sm"
                  variant={filter === f.id ? "primary" : "secondary"}
                  onClick={() => handleFilter(f.id)}
                />
              ))}
            </HStack>

            <HStack gap={1.5} style={{ marginLeft: "auto" }}>
              <Button
                label="Bulk price"
                variant="secondary"
                size="sm"
                tooltip="Bulk % change on sell prices by category"
                icon={<Icon icon={Percent as IconType} size="sm" />}
                onClick={() => setBulkPriceOpen(true)}
              />
              <Button
                label={exporting ? "Export…" : "CSV"}
                variant="secondary"
                size="sm"
                isDisabled={exporting}
                isLoading={exporting}
                icon={
                  !exporting ? (
                    <Icon icon={Download as IconType} size="sm" />
                  ) : undefined
                }
                onClick={() => void handleExport()}
              />
              <Button
                label="Refresh stock"
                isIconOnly
                variant="secondary"
                size="sm"
                isLoading={isFetching}
                icon={
                  !isFetching ? (
                    <Icon icon={RefreshCw as IconType} size="sm" />
                  ) : undefined
                }
                onClick={() => void refetch()}
              />
            </HStack>
          </HStack>
        </div>

        <Divider />

        <div style={{ overflowX: "auto" }}>
          <Table density="balanced" dividers="rows" hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>SKU</TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "center" }}>
                  Stock
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "center" }}>
                  Sold
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Sell price
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Gross revenue
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  COGS
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Gross profit
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "center" }}>
                  Velocity
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Margin
                </TableHeaderCell>
                <TableHeaderCell />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={11}>
                      <Skeleton width="100%" height={18} radius={1} index={i} />
                    </TableCell>
                  </TableRow>
                ))
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11}>
                    <EmptyState
                      icon={<Icon icon={Package as IconType} size="lg" />}
                      title="No products found"
                      isCompact
                    />
                  </TableCell>
                </TableRow>
              ) : (
                products.map((p) => (
                  <ProductRow
                    key={p._id}
                    product={p}
                    onAdjust={(v) => setAdjustTarget({ p, v })}
                    onShowSales={(sku) =>
                      setSalesTarget({
                        productId: p._id,
                        productName: p.name,
                        sku,
                      })
                    }
                  />
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 ? (
          <>
            <Divider />
            <div style={{ padding: "var(--spacing-3, 12px) var(--spacing-4, 16px)" }}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  Page {page} of {totalPages} · {total} products
                </Text>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  variant="compact"
                  size="sm"
                  onChange={setPage}
                />
              </HStack>
            </div>
          </>
        ) : null}
      </AstryxSection>

      {adjustTarget ? (
        <AdjustModal
          product={adjustTarget.p}
          variant={adjustTarget.v}
          onClose={() => setAdjustTarget(null)}
          onSaved={invalidateStock}
        />
      ) : null}

      <BulkSellingPriceModal
        open={bulkPriceOpen}
        onClose={() => setBulkPriceOpen(false)}
        onApplied={invalidateStock}
        initialCategory={categoryFilter}
        initialSubcategory={subcategoryFilter}
      />

      <ProductSalesBreakdownModal
        target={salesTarget}
        onClose={() => setSalesTarget(null)}
        period={period}
        year={period === "year" ? year : new Date().getFullYear()}
        month={new Date().getMonth() + 1}
        onCountersSynced={() => {
          invalidateStock();
          void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
        }}
      />
    </VStack>
  );
}
