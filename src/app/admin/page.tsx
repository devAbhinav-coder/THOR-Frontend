"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  RefreshCw,
  ArrowUpRight,
  RotateCcw,
  Award,
} from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Table, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from "@astryxdesign/core/Table";
import { Avatar } from "@astryxdesign/core/Avatar";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { adminApi, inventoryApi } from "@/lib/api";
import { DashboardAnalytics } from "@/types";
import { decodeHtmlEntities } from "@/lib/decodeHtmlEntities";
import { formatPrice, formatDate } from "@/lib/utils";
import { revenueGrowthBadgeValue } from "@/lib/revenueMetrics";
import AdminErrorState from "@/components/admin/AdminErrorState";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import toast from "react-hot-toast";
import {
  RevenueTrendAreaChart,
  OrdersMixPieChart,
} from "@/components/admin/charts";
import {
  AdminMetricCard,
  BusinessPulseRow,
  InventorySnapshotPanel,
  MarketingPulseStrip,
  AdminTrafficPulseStrip,
  StockAlertsPanel,
  type InventoryValuationOverall,
} from "@/components/admin/dashboard";
import {
  AdminAiBriefCard,
  AdminAiActionSuggestions,
} from "@/components/admin/ai";
import {
  AstryxAnimatedItem,
  AstryxLoadingPage,
  AstryxPageFrame,
  AstryxSection,
  AstryxStatusBadge,
} from "@/components/admin/astryx";

type TabKey = "overview" | "analytics" | "inventory";

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [invValuation, setInvValuation] =
    useState<InventoryValuationOverall | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const loadAnalytics = useCallback(async (silent = false) => {
    if (silent) setIsRefreshing(true);
    else {
      setIsLoading(true);
      setLoadError(false);
    }
    try {
      const [res, valRes] = await Promise.allSettled([
        adminApi.getAnalytics(),
        inventoryApi.getValuation(),
      ]);
      if (res.status === "fulfilled") {
        setAnalytics(res.value.data);
        setLoadError(false);
      } else {
        if (!silent) {
          setAnalytics(null);
          setLoadError(true);
        } else toast.error("Could not refresh dashboard data");
      }
      if (valRes.status === "fulfilled") {
        const overall = (
          valRes.value.data as { overall?: InventoryValuationOverall }
        ).overall;
        setInvValuation(overall ?? null);
      }
    } catch {
      if (!silent) {
        setAnalytics(null);
        setLoadError(true);
      } else toast.error("Could not refresh dashboard data");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(false);
  }, [loadAnalytics]);

  const tabs: { id: TabKey; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "analytics", label: "Analytics & sales" },
    { id: "inventory", label: "Inventory & ops" },
  ];

  const periodTitle = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const dateMeta = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  if (isLoading) {
    return <AstryxLoadingPage statCards={4} rows={6} showTabs />;
  }

  if (!isLoading && loadError) {
    return (
      <AstryxPageFrame>
        <div style={{ maxWidth: 640, marginInline: "auto", width: "100%" }}>
          <AdminErrorState onRetry={loadAnalytics} />
        </div>
      </AstryxPageFrame>
    );
  }

  if (!analytics) return null;

  const { overview } = analytics;
  const returnReasonTotal =
    (analytics.refundsByReason || []).reduce((s, r) => s + (r.count || 0), 0) ||
    1;
  const topViewed = analytics.topViewedProducts ?? [];
  const outOfStock =
    analytics.outOfStockProducts ??
    analytics.lowStockProducts.filter((p) => p.totalStock === 0);
  const lowStockOnly =
    analytics.lowStockOnlyProducts ??
    analytics.lowStockProducts.filter((p) => p.totalStock > 0);

  const stockAlertCount =
    (analytics.stockHealth?.outOfStock ?? outOfStock.length) +
    (analytics.stockHealth?.lowStock ?? lowStockOnly.length);

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title={periodTitle}
        badge={dateMeta}
        description="Operations summary for orders, revenue, and catalogue stock"
        actions={
          <Button
            label="Refresh"
            variant="secondary"
            size="sm"
            isLoading={isRefreshing}
            icon={<Icon icon={RefreshCw as IconType} size="sm" />}
            onClick={() => loadAnalytics(true)}
          />
        }
      />

      <AstryxAnimatedItem index={1}>
        <TabList
          value={activeTab}
          onChange={(val) => setActiveTab(val as TabKey)}
          role="tablist"
          hasDivider
        >
          {tabs.map((tab) => (
            <Tab
              key={tab.id}
              value={tab.id}
              label={tab.label}
              panelId={`dashboard-panel-${tab.id}`}
            />
          ))}
        </TabList>
      </AstryxAnimatedItem>

      {/* ===================== OVERVIEW TAB ===================== */}
      {activeTab === "overview" && (
        <div
          id="dashboard-panel-overview"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <div className="astryx-grid-4">
              <AdminMetricCard
                label="Total revenue"
                value={formatPrice(overview.totalRevenue)}
                sub={`${formatPrice(overview.monthRevenue)} MTD gross`}
                icon={TrendingUp}
                growth={revenueGrowthBadgeValue(overview.revenueGrowth)}
                index={0}
              />
              <AdminMetricCard
                label="Total orders"
                value={overview.totalOrders.toLocaleString()}
                sub={`${overview.monthOrders} this month`}
                icon={ShoppingBag}
                index={1}
              />
              <AdminMetricCard
                label="Customers"
                value={overview.totalUsers.toLocaleString()}
                sub={`${overview.newUsersThisMonth} new MTD`}
                icon={Users}
                index={2}
              />
              <AdminMetricCard
                label="Catalogue"
                value={overview.totalProducts.toLocaleString()}
                sub={
                  stockAlertCount > 0
                    ? `${stockAlertCount} stock alert${stockAlertCount === 1 ? "" : "s"}`
                    : "All SKUs stocked"
                }
                icon={Package}
                variant={stockAlertCount > 0 ? "danger" : "success"}
                index={3}
              />
            </div>

            <BusinessPulseRow overview={overview} />

            <AdminTrafficPulseStrip
              overview={overview}
              marketing={analytics.marketingInsights}
              commerce={analytics.commerceInsights}
            />

            <div className="astryx-grid-asymmetric-1-2">
              <AstryxAnimatedItem index={6}>
                <AdminAiBriefCard />
              </AstryxAnimatedItem>
              <AstryxAnimatedItem index={7}>
                <AdminAiActionSuggestions />
              </AstryxAnimatedItem>
            </div>

            <AstryxSection
              title="Recent orders"
              subtitle="Latest customer transactions"
              icon={ShoppingBag as IconType}
              contentPadding={0}
              index={8}
              actions={
                <Button
                  label="View all orders"
                  href="/admin/orders"
                  variant="secondary"
                  size="sm"
                  endContent={<Icon icon={ArrowUpRight as IconType} size="xsm" />}
                />
              }
            >
              <div style={{ overflowX: "auto" }}>
                <Table density="balanced" dividers="rows" hasHover>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Order</TableHeaderCell>
                      <TableHeaderCell>Customer</TableHeaderCell>
                      <TableHeaderCell>Date</TableHeaderCell>
                      <TableHeaderCell style={{ textAlign: "right" }}>Amount</TableHeaderCell>
                      <TableHeaderCell style={{ textAlign: "right" }}>Status</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analytics.recentOrders.map((order) => {
                      const customerName =
                        typeof order.user === "object" && order.user != null
                          ? (order.user.name ?? "Guest")
                          : "Guest";
                      return (
                        <TableRow key={order._id} className="astryx-row-interactive">
                          <TableCell>
                            <Link
                              href={`/admin/orders/${order._id}`}
                              style={{ textDecoration: "none" }}
                            >
                              <Text type="code" color="primary" weight="medium">
                                {order.orderNumber}
                              </Text>
                            </Link>
                          </TableCell>
                          <TableCell>
                            <HStack gap={2} vAlign="center">
                              <Avatar name={customerName} size="sm" shape="rounded" />
                              <Text type="label" weight="semibold">
                                {customerName}
                              </Text>
                            </HStack>
                          </TableCell>
                          <TableCell>
                            <Text type="supporting" color="secondary" hasTabularNumbers>
                              {formatDate(order.createdAt)}
                            </Text>
                          </TableCell>
                          <TableCell style={{ textAlign: "right" }}>
                            <Text type="label" weight="semibold" hasTabularNumbers>
                              {formatPrice(order.total)}
                            </Text>
                          </TableCell>
                          <TableCell style={{ textAlign: "right" }}>
                            <AstryxStatusBadge status={order.status} showDot />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </AstryxSection>
          </VStack>
        </div>
      )}

      {/* ===================== ANALYTICS & SALES TAB ===================== */}
      {activeTab === "analytics" && (
        <div
          id="dashboard-panel-analytics"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <AstryxAnimatedItem index={0}>
              <Card padding={0} className="astryx-section-card" style={{ overflow: "hidden" }}>
                <div className="astryx-stats-strip-5">
                  {[
                    {
                      label: "Avg. order",
                      value: formatPrice(overview.avgOrderValue ?? 0),
                      sub: "Paid + refunded",
                      color: undefined,
                    },
                    {
                      label: "Orders today",
                      value: (overview.ordersToday ?? 0).toLocaleString(),
                      sub: "Since midnight",
                      color: undefined,
                    },
                    {
                      label: "Revenue today",
                      value: formatPrice(overview.revenueToday ?? 0),
                      sub: "Gross window",
                      color: undefined,
                      spotlight: true,
                    },
                    {
                      label: "Fulfilment queue",
                      value: (overview.pendingFulfillmentCount ?? 0).toLocaleString(),
                      sub: "Needs processing",
                      color: "var(--color-text-warning)",
                    },
                    {
                      label: "Reviews",
                      value: (overview.totalReviews ?? 0).toLocaleString(),
                      sub: `${overview.reviewsThisMonth ?? 0} this month`,
                      color: undefined,
                    },
                  ].map((stat, idx) => (
                    <div
                      key={stat.label}
                      className="astryx-pulse-cell"
                      style={{
                        padding: "var(--spacing-5, 20px)",
                        borderLeft: idx > 0 ? "1px solid var(--color-border)" : undefined,
                        backgroundColor: stat.spotlight
                          ? "var(--color-background-muted)"
                          : undefined,
                      }}
                    >
                      <VStack gap={1.5}>
                        <Text type="supporting" color="secondary" weight="medium">
                          {stat.label}
                        </Text>
                        <Text
                          type="body"
                          size="2xl"
                          weight="semibold"
                          color="primary"
                          hasTabularNumbers
                          as="div"
                          style={{ lineHeight: 1.1, color: stat.color }}
                        >
                          {stat.value}
                        </Text>
                        <Text type="supporting" color="secondary">
                          {stat.sub}
                        </Text>
                      </VStack>
                    </div>
                  ))}
                </div>
              </Card>
            </AstryxAnimatedItem>

            <div className="astryx-grid-asymmetric-2-1">
              <AstryxAnimatedItem index={1}>
                <Card padding={5} className="astryx-section-card">
                  <RevenueTrendAreaChart
                    data={analytics.revenueByMonth}
                    height={320}
                    title="Revenue & order volume"
                    subtitle="Trailing 12 months — gross totals (paid + refunded) and order count"
                  />
                </Card>
              </AstryxAnimatedItem>
              <AstryxAnimatedItem index={2}>
                <Card padding={5} className="astryx-section-card">
                  <OrdersMixPieChart
                    data={analytics.ordersByStatus}
                    totalOrders={overview.totalOrders}
                    height={320}
                    title="Orders by status"
                    subtitle="Share of all orders"
                  />
                </Card>
              </AstryxAnimatedItem>
            </div>

            <div className="astryx-grid-2">
              <AstryxSection
                title="Refunds overview"
                subtitle="Cash returned to customers. Net retained is gross minus refunds"
                icon={RotateCcw as IconType}
                contentPadding={0}
                index={3}
                actions={
                  <Button
                    label="Returns hub"
                    href="/admin/returns"
                    variant="secondary"
                    size="sm"
                    endContent={<Icon icon={ArrowUpRight as IconType} size="xsm" />}
                  />
                }
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      (overview.nonRefundableFeesRetained ?? 0) > 0
                        ? "repeat(3, minmax(0, 1fr))"
                        : "repeat(2, minmax(0, 1fr))",
                  }}
                >
                  <div className="astryx-pulse-cell" style={{ padding: 20 }}>
                    <VStack gap={1.5}>
                      <Text type="supporting" color="secondary">
                        Total refunded
                      </Text>
                      <Text type="body" size="2xl" weight="semibold" hasTabularNumbers as="div">
                        {formatPrice(overview.refundedAmount ?? 0)}
                      </Text>
                    </VStack>
                  </div>
                  <div
                    className="astryx-pulse-cell"
                    style={{
                      padding: 20,
                      borderLeft: "1px solid var(--color-border)",
                    }}
                  >
                    <VStack gap={1.5}>
                      <Text type="supporting" color="secondary">
                        Refunded orders
                      </Text>
                      <Text type="body" size="2xl" weight="semibold" hasTabularNumbers as="div">
                        {(overview.refundedOrdersCount ?? 0).toLocaleString()}
                      </Text>
                    </VStack>
                  </div>
                  {(overview.nonRefundableFeesRetained ?? 0) > 0 && (
                    <div
                      className="astryx-pulse-cell"
                      style={{
                        padding: 20,
                        borderLeft: "1px solid var(--color-border)",
                      }}
                    >
                      <VStack gap={1.5}>
                        <Text type="supporting" color="secondary">
                          Fees kept (shipping/COD)
                        </Text>
                        <Text
                          type="body"
                          size="2xl"
                          weight="semibold"
                          hasTabularNumbers
                          as="div"
                          style={{ color: "var(--color-text-success)" }}
                        >
                          {formatPrice(overview.nonRefundableFeesRetained ?? 0)}
                        </Text>
                      </VStack>
                    </div>
                  )}
                </div>
              </AstryxSection>

              <AstryxSection title="Return reasons" index={4}>
                {!analytics.refundsByReason || analytics.refundsByReason.length === 0 ? (
                  <div style={{ paddingBlock: 20, textAlign: "center" }}>
                    <Text type="body" color="secondary">
                      No return requests yet
                    </Text>
                  </div>
                ) : (
                  <VStack gap={3}>
                    {analytics.refundsByReason.map((reason, i) => (
                      <VStack key={i} gap={1.5}>
                        <HStack hAlign="between" vAlign="center" gap={3}>
                          <Text type="label" weight="medium" maxLines={1}>
                            {reason._id}
                          </Text>
                          <Badge variant="neutral" label={reason.count} />
                        </HStack>
                        <ProgressBar
                          value={(reason.count / returnReasonTotal) * 100}
                          max={100}
                          label={reason._id}
                          isLabelHidden
                          variant="neutral"
                        />
                      </VStack>
                    ))}
                  </VStack>
                )}
              </AstryxSection>
            </div>
          </VStack>
        </div>
      )}

      {/* ===================== INVENTORY & OPS TAB ===================== */}
      {activeTab === "inventory" && (
        <div
          id="dashboard-panel-inventory"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <InventorySnapshotPanel
              valuation={invValuation}
              stockHealth={analytics.stockHealth}
            />

            {topViewed.length > 0 && (
              <MarketingPulseStrip
                topViewed={topViewed}
                attributedOrders={analytics.marketingInsights?.attributedOrders}
              />
            )}

            <div className="astryx-grid-2">
              <AstryxSection
                title="Top sellers"
                subtitle="Paid catalog orders"
                icon={Award as IconType}
                contentPadding={0}
                index={2}
                actions={
                  <Button
                    label="Full ranking"
                    href="/admin/analytics"
                    variant="secondary"
                    size="sm"
                    endContent={<Icon icon={ArrowUpRight as IconType} size="xsm" />}
                  />
                }
              >
                <VStack gap={0}>
                  {analytics.topProducts.map((product, i) => (
                    <div key={product._id}>
                      <div
                        className="astryx-row-interactive"
                        style={{ padding: "12px 20px" }}
                      >
                        <HStack gap={3} vAlign="center">
                          <Text
                            type="supporting"
                            color="secondary"
                            hasTabularNumbers
                            style={{ width: 20, flexShrink: 0 }}
                          >
                            {i + 1}
                          </Text>
                          <div
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: "var(--radius-element, 8px)",
                              border: "1px solid var(--color-border)",
                              backgroundColor: "var(--color-background-muted)",
                              overflow: "hidden",
                              flexShrink: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            ) : (
                              <Icon icon={Package as IconType} size="sm" color="secondary" />
                            )}
                          </div>
                          <VStack gap={0} style={{ minWidth: 0, flex: 1 }}>
                            <Text type="label" weight="semibold" maxLines={1}>
                              {decodeHtmlEntities(product.name)}
                            </Text>
                            <Text type="supporting" color="secondary" hasTabularNumbers>
                              {product.totalSold} units sold
                            </Text>
                          </VStack>
                          <Text type="label" weight="semibold" hasTabularNumbers>
                            {formatPrice(product.revenue)}
                          </Text>
                        </HStack>
                      </div>
                      {i < analytics.topProducts.length - 1 ? <Divider /> : null}
                    </div>
                  ))}
                </VStack>
              </AstryxSection>

              <StockAlertsPanel
                outOfStock={outOfStock}
                lowStockOnly={lowStockOnly}
                stockHealth={analytics.stockHealth}
              />
            </div>
          </VStack>
        </div>
      )}
    </AstryxPageFrame>
  );
}
