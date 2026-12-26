"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { inventoryApi, operatingExpensesApi } from "@/lib/api";
import {
  useAdminAnalytics,
  invalidateAdminAnalyticsCache,
} from "@/hooks/useAdminAnalytics";
import { useRevenuePeriod } from "@/hooks/useRevenuePeriod";
import { formatPrice, cn } from "@/lib/utils";
import {
  RefreshCw,
  ArrowUpRight,
  CalendarRange,
  Layers,
  LineChart,
  Box,
  AlertCircle,
  PieChart,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Banner } from "@astryxdesign/core/Banner";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { Center } from "@astryxdesign/core/Center";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminErrorState from "@/components/admin/AdminErrorState";
import {
  AstryxPageFrame,
  AstryxSection,
  AstryxLoadingPage,
  AstryxAnimatedItem,
} from "@/components/admin/astryx";
import RevenueCompositionDonut from "@/components/admin/RevenueCompositionDonut";
import { RevenueTrendAreaChart } from "@/components/admin/charts/RevenueTrendAreaChart";
import {
  InventorySnapshotPanel,
  PaymentMethodMixPanel,
  type InventoryValuationOverall,
} from "@/components/admin/dashboard";
import { buildFinancialSnapshot } from "@/lib/revenueMetrics";
import {
  availableYearsFromAnalytics,
  type RevenuePeriod,
} from "@/lib/revenuePeriod";
import type { OrderChannelFilter } from "@/lib/orderChannel";
import {
  FinancialOverviewPanel,
  RevenueVsProfitChart,
  RevenuePeriodToolbar,
  RevenueChannelFilter,
  ProductProfitTable,
  CategoryProfitPanel,
  RevenueInsightsPanel,
  OfferAttributionPanel,
  OfferImpactSummary,
} from "@/components/admin/revenue";
import ChannelSplitBar from "@/components/admin/analytics/ChannelSplitBar";
import { MiniStat } from "@/components/admin/revenue/MiniStat";
import { LeakCard } from "@/components/admin/revenue/LeakCard";

type TabId = "overview" | "profitability" | "leakage";

export default function AdminRevenuePage() {
  const { analytics, isLoading, loadError, isRefreshing, load, refresh } =
    useAdminAnalytics();
  const [period, setPeriod] = useState<RevenuePeriod>("year");
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [channel, setChannel] = useState<OrderChannelFilter>("all");
  const {
    summary,
    isLoading: periodLoading,
    reload: reloadPeriod,
  } = useRevenuePeriod(period, year, undefined, channel);
  const [invValuation, setInvValuation] =
    useState<InventoryValuationOverall | null>(null);
  const [yearOpex, setYearOpex] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  const years = useMemo(
    () =>
      analytics
        ? availableYearsFromAnalytics(analytics)
        : [new Date().getFullYear()],
    [analytics],
  );

  const loadInventory = useCallback(async () => {
    try {
      const [invRes, opexRes] = await Promise.all([
        inventoryApi.getValuation(),
        operatingExpensesApi.getSummary({ year }),
      ]);
      setInvValuation(
        (invRes.data as { overall?: InventoryValuationOverall }).overall ??
          null,
      );
      const sum = (opexRes.data as { summary?: { yearTotal?: number } })
        .summary;
      setYearOpex(sum?.yearTotal ?? 0);
    } catch {
      setInvValuation(null);
      setYearOpex(0);
    }
  }, [year]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const asOfLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date()),
    [],
  );

  const handleRefresh = () => {
    invalidateAdminAnalyticsCache();
    refresh();
    reloadPeriod();
    loadInventory();
  };

  if (isLoading && !analytics) {
    return <AstryxLoadingPage statCards={4} rows={5} showTabs />;
  }

  if (!isLoading && loadError && !analytics) {
    return (
      <AstryxPageFrame>
        <div style={{ maxWidth: 720, marginInline: "auto", width: "100%" }}>
          <VStack gap={5}>
            <AdminPageHeader
              title="Revenue"
              description="Financial and profit intelligence."
            />
            <AdminErrorState onRetry={() => load(false)} />
          </VStack>
        </div>
      </AstryxPageFrame>
    );
  }

  if (!analytics) return null;

  const { overview } = analytics;
  const periodData = summary;
  const periodOverview = periodData?.overview;
  const feesRetained =
    periodOverview?.nonRefundableFeesRetained ??
    overview.nonRefundableFeesRetained ??
    0;
  const gross = periodOverview?.grossRevenue ?? overview.totalRevenue;
  const refunded = periodOverview?.refunds ?? overview.refundedAmount ?? 0;
  const netLike = periodOverview?.netRevenue ?? Math.max(0, gross - refunded);
  const finInput = periodOverview
    ? {
        ...periodOverview,
        grossMarginPercent: periodOverview.grossMarginPercent,
        couponOrdersTotal: periodOverview.couponOrdersCount,
      }
    : overview;

  const fin = buildFinancialSnapshot(
    finInput,
    refunded,
    feesRetained,
    period === "year" ? yearOpex : period === "lifetime" ? yearOpex : 0,
    { usePeriodFields: !!periodOverview },
  );

  const couponTotal =
    periodOverview?.couponDiscountTotal ?? overview.couponDiscountTotal ?? 0;
  const couponOrders =
    periodOverview?.couponOrdersCount ?? overview.couponOrdersTotal ?? 0;
  const promoTotal = periodOverview?.promotionDiscountTotal ?? 0;
  const promoOrders = periodOverview?.promotionOrdersCount ?? 0;
  const saleTotal = periodOverview?.saleDiscountTotal ?? 0;
  const saleOrders = periodOverview?.saleOrdersCount ?? 0;
  const shippingTotal =
    periodOverview?.shippingCollected ?? overview.shippingCollected ?? 0;
  const codTotal =
    periodOverview?.codFeeCollected ?? overview.codFeeCollected ?? 0;
  const taxTotal = periodOverview?.taxCollected ?? overview.taxCollected ?? 0;
  const feesKept = periodOverview?.nonRefundableFeesRetained ?? feesRetained;

  const revenueByMonth = periodData?.revenueByMonth ?? analytics.revenueByMonth;
  const profitByMonth =
    periodData?.profitByMonth ?? analytics.profitByMonth ?? [];
  const refundsByMonth =
    periodData?.refundsByMonth ?? analytics.refundsByMonth ?? [];
  const productsByProfit =
    periodData?.topProductsByProfit ?? analytics.topProductsByProfit ?? [];
  const categoryProfit =
    periodData?.categoryProfit ?? analytics.categoryProfit ?? [];

  const chartSubtitle =
    period === "month"
      ? "Last 12 months · hover for gross, net, product revenue & profit"
      : period === "year"
        ? `${year} monthly · gross vs net vs product revenue`
        : "Lifetime trend (recent months) · gross vs net vs profit";

  const refundRatePct =
    (periodOverview?.orders ?? overview.totalOrders) > 0
      ? ((periodOverview?.refundedOrdersCount ??
          overview.refundedOrdersCount ??
          0) /
          (periodOverview?.orders ?? overview.totalOrders)) *
        100
      : 0;
  const retainRatePct = gross > 0 ? (netLike / gross) * 100 : 0;
  const opexForPeriod =
    period === "year" && year === new Date().getFullYear() ? yearOpex : 0;

  const tabs: { id: TabId; label: string; icon: typeof LineChart }[] = [
    { id: "overview", label: "Financial Overview", icon: LineChart },
    { id: "profitability", label: "Profitability", icon: Box },
    { id: "leakage", label: "Leakage & Stock", icon: AlertCircle },
  ];

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Revenue & profit"
        badge="Finance"
        description="Gross cash flow, net revenue after refunds, product profit. Live order data."
        actions={
          <>
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              icon={
                <RefreshCw
                  size={14}
                  strokeWidth={1.75}
                  className={cn(
                    (isRefreshing || periodLoading) && "animate-spin",
                  )}
                />
              }
              onClick={handleRefresh}
              isDisabled={isRefreshing || periodLoading}
            />
            <Button
              label="Operating costs"
              variant="secondary"
              size="sm"
              href="/admin/expenses"
              as={Link}
              endContent={<ArrowUpRight size={14} strokeWidth={1.75} />}
            />
          </>
        }
      />

      <AstryxAnimatedItem index={1}>
        <VStack gap={3}>
          <Stack
            direction="horizontal"
            gap={3}
            vAlign="stretch"
            hAlign="between"
            wrap="wrap"
          >
            <RevenuePeriodToolbar
              period={period}
              year={year}
              years={years}
              onPeriodChange={setPeriod}
              onYearChange={setYear}
              periodLabel={periodData?.label}
            />
            <Card padding={3} className="astryx-section-card">
              <HStack gap={2} vAlign="center" style={{ height: "100%" }}>
                <span
                  style={{
                    color: "var(--color-text-secondary)",
                    display: "inline-flex",
                    flexShrink: 0,
                  }}
                >
                  <Icon icon={CalendarRange as IconType} size="sm" />
                </span>
                <Text type="supporting" color="secondary">
                  As of{" "}
                  <time dateTime={new Date().toISOString()}>{asOfLabel}</time>
                </Text>
              </HStack>
            </Card>
          </Stack>

          <RevenueChannelFilter
            channel={channel}
            onChange={setChannel}
            disabled={periodLoading}
          />
        </VStack>
      </AstryxAnimatedItem>

      {opexForPeriod > 0 && (
        <AstryxAnimatedItem index={2}>
          <Banner
            status="warning"
            container="card"
            collapsible={false}
            title={
              <span>
                <strong>{formatPrice(opexForPeriod)}</strong> operating costs logged for {year} are deducted in the profit flow when viewing this year.
              </span>
            }
            endContent={
              <Button
                label="Manage costs"
                variant="secondary"
                size="sm"
                href="/admin/expenses"
                as={Link}
                endContent={<ArrowUpRight size={13} strokeWidth={1.75} />}
              />
            }
          />
        </AstryxAnimatedItem>
      )}

      {/* Tab Navigation */}
      <div
        className="astryx-sticky-surface"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          backgroundColor: "var(--color-background-wash)",
          paddingTop: "var(--spacing-1, 4px)",
        }}
      >
        <TabList
          value={activeTab}
          onChange={(val) => setActiveTab(val as TabId)}
          role="tablist"
          hasDivider
        >
          {tabs.map((tab) => {
            const IconComp = tab.icon;
            return (
              <Tab
                key={tab.id}
                value={tab.id}
                label={tab.label}
                panelId={`revenue-panel-${tab.id}`}
                icon={<IconComp size={15} strokeWidth={1.75} />}
              />
            );
          })}
        </TabList>
      </div>

      {/* Tab Contents */}
      {activeTab === "overview" && (
        <div
          id="revenue-panel-overview"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            {periodLoading && !periodData ? (
              <Skeleton width="100%" height={192} radius={2} />
            ) : (
              <FinancialOverviewPanel fin={fin} />
            )}

            <OfferImpactSummary
              fin={fin}
              popup={periodData?.offerAttribution?.popup}
              periodLabel={periodData?.label}
            />

            <OfferAttributionPanel
              attribution={periodData?.offerAttribution}
              overview={periodOverview ?? undefined}
              periodLabel={periodData?.label}
            />

            {periodData?.channelMix && channel === "all" && (
              <AstryxSection
                title="Sales by channel"
                subtitle={`Website · stall/offline POS · B2B wholesale · ${periodData.label}`}
                index={3}
              >
                <ChannelSplitBar
                  onlineRevenue={periodData.channelMix.onlineRevenue}
                  offlineRevenue={periodData.channelMix.offlineRevenue}
                  b2bRevenue={periodData.channelMix.b2bRevenue ?? 0}
                  onlineCount={periodData.channelMix.onlineCount}
                  offlineCount={periodData.channelMix.offlineCount}
                  b2bCount={periodData.channelMix.b2bCount ?? 0}
                />
              </AstryxSection>
            )}

            {channel !== "all" && periodData && (
              <Banner
                status="info"
                container="card"
                collapsible={false}
                title={
                  <span>
                    Showing <strong>{periodData.label}</strong> only. Switch to{" "}
                    <strong>All channels</strong> to compare online, offline, and B2B together.
                  </span>
                }
              />
            )}

            <RevenueInsightsPanel
              fin={fin}
              period={periodData}
              analytics={analytics}
            />

            <div className="astryx-grid-2">
              <AstryxSection
                title="Revenue vs profit"
                subtitle={chartSubtitle}
                icon={LineChart as IconType}
                index={4}
              >
                {periodLoading ? (
                  <Skeleton width="100%" height={300} radius={2} />
                ) : (
                  <RevenueVsProfitChart
                    revenueByMonth={revenueByMonth}
                    profitByMonth={profitByMonth}
                    refundsByMonth={refundsByMonth}
                    height={300}
                  />
                )}
              </AstryxSection>

              <AstryxSection
                title="Cash retained"
                subtitle={`${periodData?.label ?? "Selected period"} - gross minus refunds`}
                icon={PieChart as IconType}
                index={5}
              >
                <RevenueCompositionDonut
                  gross={gross}
                  refunded={refunded}
                  netLike={netLike}
                  size="lg"
                />
              </AstryxSection>
            </div>

            <AstryxSection index={6}>
              <RevenueTrendAreaChart
                data={revenueByMonth}
                title="Gross revenue trend"
                subtitle={`${periodData?.label ?? "Period"} - monthly checkout totals`}
                height={300}
                smooth
              />
            </AstryxSection>
          </VStack>
        </div>
      )}

      {activeTab === "profitability" && (
        <div
          id="revenue-panel-profitability"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <AstryxSection
              title="Product profit ledger"
              subtitle={`${periodData?.label ?? "Period"} - tap a row for SKU breakdown`}
              icon={Box as IconType}
              badge={
                <Badge
                  variant="neutral"
                  label={`${productsByProfit.length} SKUs ranked`}
                />
              }
              index={0}
            >
              {periodLoading ? (
                <Skeleton width="100%" height={180} radius={2} />
              ) : (
                <ProductProfitTable products={productsByProfit} />
              )}
            </AstryxSection>

            <div className="astryx-grid-asymmetric-1-2">
              <AstryxAnimatedItem index={1}>
                <VStack gap={3}>
                  <Text type="supporting" color="secondary" weight="semibold">
                    {periodData?.label ?? "Period"} snapshot
                  </Text>
                  <div className="astryx-grid-2" style={{ gap: "var(--spacing-3, 12px)" }}>
                    <MiniStat
                      label="Gross revenue"
                      value={formatPrice(fin.grossRevenue)}
                      sub="Checkout totals"
                    />
                    <MiniStat
                      label="Net revenue"
                      value={formatPrice(fin.netRevenue)}
                      accent="navy"
                      sub="After refunds"
                    />
                    <MiniStat
                      label="Product revenue"
                      value={formatPrice(fin.productRevenue)}
                      sub="Paid line items"
                    />
                    <MiniStat
                      label="Gross profit"
                      value={formatPrice(fin.grossProfit)}
                      accent="emerald"
                      sub="− COGS"
                    />
                    <MiniStat
                      label="Refunds"
                      value={formatPrice(refunded)}
                      accent="amber"
                    />
                    <MiniStat
                      label="Margin"
                      value={`${fin.grossMarginPct.toFixed(1)}%`}
                      sub="Gross profit ÷ product revenue"
                    />
                  </div>
                </VStack>
              </AstryxAnimatedItem>

              <VStack gap={4}>
                <AstryxSection
                  title={`Profit by category · ${periodData?.label ?? "period"}`}
                  subtitle="Catalog products only · grouped by category / subcategory (Premium prefixed) · offline manual lines excluded"
                  icon={Layers as IconType}
                  index={2}
                >
                  {categoryProfit.length === 0 ? (
                    <Center style={{ paddingBlock: "var(--spacing-8, 32px)" }}>
                      <Text type="body" color="secondary">
                        No category profit data for this period.
                      </Text>
                    </Center>
                  ) : (
                    <CategoryProfitPanel rows={categoryProfit} />
                  )}
                </AstryxSection>

                <AstryxAnimatedItem index={3}>
                  <div className="astryx-grid-4" style={{ gap: "var(--spacing-3, 12px)" }}>
                    <MiniStat
                      label="Orders"
                      value={
                        (
                          periodOverview?.orders ?? overview.totalOrders
                        )?.toLocaleString() ?? "-"
                      }
                      sub="In selected period"
                    />
                    <MiniStat
                      label="AOV"
                      value={formatPrice(
                        (periodOverview?.orders ?? 0) > 0
                          ? gross / (periodOverview?.orders ?? 1)
                          : (overview.avgOrderValue ?? 0),
                      )}
                    />
                    <MiniStat
                      label="Refund rate"
                      value={`${refundRatePct.toFixed(1)}%`}
                      accent="amber"
                    />
                    <MiniStat
                      label="Cash retention"
                      value={`${retainRatePct.toFixed(1)}%`}
                      accent="emerald"
                    />
                  </div>
                </AstryxAnimatedItem>
              </VStack>
            </div>
          </VStack>
        </div>
      )}

      {activeTab === "leakage" && (
        <div
          id="revenue-panel-leakage"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <div className="astryx-grid-2">
            <AstryxSection
              title={`Revenue leakage & fees · ${periodData?.label ?? "period"}`}
              icon={AlertCircle as IconType}
              index={0}
            >
              <VStack gap={5}>
                <div className="astryx-grid-2" style={{ gap: "var(--spacing-3, 12px)" }}>
                  <LeakCard
                    label="Sale savings"
                    value={formatPrice(saleTotal)}
                    sub={`${saleOrders} orders · catalog price cut`}
                    tone="amber"
                  />
                  <LeakCard
                    label="Auto offers"
                    value={formatPrice(promoTotal)}
                    sub={`${promoOrders} orders`}
                    tone="red"
                  />
                  <LeakCard
                    label="Coupon discounts"
                    value={formatPrice(couponTotal)}
                    sub={`${couponOrders} orders with codes`}
                    tone="red"
                  />
                  <LeakCard
                    label="Shipping collected"
                    value={formatPrice(shippingTotal)}
                  />
                  <LeakCard label="COD fees" value={formatPrice(codTotal)} />
                  <LeakCard
                    label="GST collected"
                    value={formatPrice(taxTotal)}
                    tone="emerald"
                  />
                  <div style={{ gridColumn: "1 / -1" }}>
                    <LeakCard
                      label="Fees kept on refunds"
                      value={formatPrice(feesKept)}
                      tone="emerald"
                    />
                  </div>
                </div>

                <VStack gap={3}>
                  <Text type="supporting" weight="semibold" color="primary">
                    Payment mix · {periodData?.label ?? "period"}
                  </Text>
                  <PaymentMethodMixPanel
                    rows={
                      periodData?.paymentMethodMix ??
                      analytics.paymentMethodMix ??
                      []
                    }
                    grossTotal={gross}
                  />
                </VStack>
              </VStack>
            </AstryxSection>

            <AstryxAnimatedItem index={1}>
              <VStack gap={4}>
                <Text type="supporting" color="secondary" weight="semibold">
                  Stock vs realized profit
                </Text>
                <InventorySnapshotPanel
                  valuation={invValuation}
                  stockHealth={analytics.stockHealth}
                  compact
                />
                <Card variant="muted" padding={4}>
                  <Text type="supporting" color="secondary" style={{ lineHeight: 1.5 }}>
                    Inventory panel shows{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      potential
                    </strong>{" "}
                    margin on unsold stock. Product ledger shows{" "}
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      realized
                    </strong>{" "}
                    margin for the selected period.
                  </Text>
                </Card>
              </VStack>
            </AstryxAnimatedItem>
          </div>
        </div>
      )}
    </AstryxPageFrame>
  );
}
