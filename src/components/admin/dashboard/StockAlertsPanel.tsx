"use client";

import { PackageX, AlertTriangle, CheckCircle2, ArrowUpRight } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { LOW_STOCK_ALERT_EXCLUSIVE_MAX } from "@/lib/inventoryConstants";
import type { DashboardAnalytics } from "@/types";
import AdminPremiumBadge, {
  isAdminPremiumProduct,
} from "@/components/admin/AdminPremiumBadge";
import { AstryxSection } from "@/components/admin/astryx";

type StockProduct = {
  _id: string;
  name: string;
  totalStock: number;
  category: string;
  isPremium?: boolean;
};

type StockAlertsPanelProps = {
  outOfStock: StockProduct[];
  lowStockOnly: StockProduct[];
  stockHealth?: DashboardAnalytics["stockHealth"];
  showManageLink?: boolean;
  /** Avoid stretching to fill grid rows (e.g. Analytics bento layout) */
  compact?: boolean;
};

function ProductRow({
  product,
  variant,
}: {
  product: StockProduct;
  variant: "out" | "low";
}) {
  return (
    <div
      className="astryx-row-interactive"
      style={{
        paddingBlock: "var(--spacing-2_5, 10px)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <HStack hAlign="between" vAlign="center" gap={3}>
        <VStack gap={0.5} style={{ minWidth: 0, flex: 1 }}>
          <HStack gap={1.5} vAlign="center" style={{ minWidth: 0 }}>
            <Text type="label" weight="semibold" maxLines={1}>
              {product.name}
            </Text>
            {isAdminPremiumProduct(product) ? (
              <AdminPremiumBadge compact />
            ) : null}
          </HStack>
          <Text type="supporting" color="secondary" maxLines={1}>
            {product.category}
          </Text>
        </VStack>
        <Badge
          variant={variant === "out" ? "error" : "warning"}
          label={variant === "out" ? "Out of stock" : `${product.totalStock} left`}
        />
      </HStack>
    </div>
  );
}

export default function StockAlertsPanel({
  outOfStock,
  lowStockOnly,
  stockHealth,
  showManageLink = true,
  compact = false,
}: StockAlertsPanelProps) {
  const totalAlerts =
    (stockHealth?.outOfStock ?? outOfStock.length) +
    (stockHealth?.lowStock ?? lowStockOnly.length);
  const allClear = outOfStock.length === 0 && lowStockOnly.length === 0;

  return (
    <AstryxSection
      title="Stock alerts"
      subtitle={`Out of stock and low stock (<${LOW_STOCK_ALERT_EXCLUSIVE_MAX} units)`}
      icon={AlertTriangle as IconType}
      contentPadding={0}
      index={3}
      actions={
        showManageLink ? (
          <Button
            label="Manage"
            href="/admin/inventory"
            variant="secondary"
            size="sm"
            endContent={<Icon icon={ArrowUpRight as IconType} size="xsm" />}
          />
        ) : undefined
      }
    >
      {allClear ? (
        <div style={{ padding: compact ? "var(--spacing-6, 24px)" : "var(--spacing-8, 32px)" }}>
          <EmptyState
            icon={<Icon icon={CheckCircle2 as IconType} size="lg" color="success" />}
            title="All active SKUs are stocked"
            description="No out-of-stock or low-stock alerts"
            isCompact={compact}
          />
        </div>
      ) : (
        <div className="astryx-grid-2" style={{ gap: 0 }}>
          <div style={{ padding: "var(--spacing-5, 20px)", borderRight: "1px solid var(--color-border)" }}>
            <HStack gap={2} vAlign="center" style={{ marginBottom: 12 }}>
              <Icon icon={PackageX as IconType} size="sm" color="secondary" />
              <Text type="label" weight="semibold">
                Out of stock
              </Text>
              {stockHealth ? (
                <Badge variant="error" label={stockHealth.outOfStock} />
              ) : null}
            </HStack>
            {outOfStock.length === 0 ? (
              <Text type="supporting" color="secondary">
                No products out of stock
              </Text>
            ) : (
              <VStack gap={0}>
                {outOfStock.map((p) => (
                  <ProductRow key={String(p._id)} product={p} variant="out" />
                ))}
              </VStack>
            )}
            {(stockHealth?.outOfStock ?? 0) > outOfStock.length && (
              <Text type="supporting" color="secondary" as="p" style={{ marginTop: 8 }}>
                Showing {outOfStock.length} of {stockHealth?.outOfStock} in Inventory
              </Text>
            )}
          </div>

          <div style={{ padding: "var(--spacing-5, 20px)" }}>
            <HStack gap={2} vAlign="center" style={{ marginBottom: 12 }}>
              <Icon icon={AlertTriangle as IconType} size="sm" color="secondary" />
              <Text type="label" weight="semibold">
                Low stock
              </Text>
              {stockHealth ? (
                <Badge variant="warning" label={stockHealth.lowStock} />
              ) : null}
            </HStack>
            {lowStockOnly.length === 0 ? (
              <Text type="supporting" color="secondary">
                No low-stock items (1–{LOW_STOCK_ALERT_EXCLUSIVE_MAX - 1} units)
              </Text>
            ) : (
              <VStack gap={0}>
                {lowStockOnly.map((p) => (
                  <ProductRow key={String(p._id)} product={p} variant="low" />
                ))}
              </VStack>
            )}
          </div>
        </div>
      )}

      {totalAlerts > 0 && (
        <>
          <Divider />
          <div
            style={{
              backgroundColor: "var(--color-background-muted)",
              padding: "10px 20px",
            }}
          >
            <Text type="supporting" color="secondary" hasTabularNumbers>
              {totalAlerts} product{totalAlerts === 1 ? "" : "s"} need attention — restock or pause ads on out-of-stock items
            </Text>
          </div>
        </>
      )}
    </AstryxSection>
  );
}
