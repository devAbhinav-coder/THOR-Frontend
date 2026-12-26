"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Clock,
  RefreshCw,
  IndianRupee,
  Megaphone,
  Users,
  Radio,
  Repeat2,
  TrendingUp,
  ShoppingBag,
  UserPlus,
  Receipt,
  CreditCard,
  Target,
  Package,
  LineChart,
  Eye,
  MousePointerClick,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { formatPrice, cn } from "@/lib/utils";
import {
  formatRevenueGrowthSub,
  revenueGrowthBadgeValue,
} from "@/lib/revenueMetrics";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminErrorState from "@/components/admin/AdminErrorState";
import {
  AstryxPageFrame,
  AstryxSection,
  AstryxLoadingPage,
  AstryxAnimatedItem,
} from "@/components/admin/astryx";
import {
  CategoryRevenueBarChart,
  DailyOrdersRevenueChart,
  DailySiteVisitsChart,
  OrdersMixPieChart,
} from "@/components/admin/charts";
import { useAdminAnalytics } from "@/hooks/useAdminAnalytics";
import {
  AdminCrossNav,
  AdminMetricCard,
  PaymentMethodMixPanel,
  StockAlertsPanel,
} from "@/components/admin/dashboard";
import {
  PeakHoursChart,
  VariantSizePanel,
  VariantColorPanel,
  TopSellersList,
  ChannelSplitBar,
  StorefrontDemandSection,
  TrafficAnalyticsSection,
  MarketingInsightsPanel,
  AnalyticsIntelligenceSection,
  AnalyticsSectionHeader,
  CommerceActivitySection,
  EngagementAnalyticsSection,
  VisitorSessionExplorer,
  RecentSessionReplaysSection,
  Ga4ReportingSection,
} from "@/components/admin/analytics";
import { LeakCard } from "@/components/admin/revenue/LeakCard";

type TabId = "sales" | "traffic" | "engagement" | "catalogue" | "customers";

const TAB_PARAM: Record<string, TabId> = {
  sales: "sales",
  traffic: "traffic",
  engagement: "engagement",
  catalogue: "catalogue",
  customers: "customers",
};

export default function AnalyticsPage() {
  const searchParams = useSearchParams();
  const { analytics, isLoading, loadError, isRefreshing, load, refresh } =
    useAdminAnalytics();
  const [activeTab, setActiveTab] = useState<TabId>("sales");
  const [watchReplaySessionKey, setWatchReplaySessionKey] = useState("");
  const onWatchReplay = useCallback((sessionKey: string) => {
    setWatchReplaySessionKey(sessionKey);
    if (typeof document !== "undefined") {
      document
        .getElementById("visitor-session-explorer")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && TAB_PARAM[t]) setActiveTab(TAB_PARAM[t]);
  }, [searchParams]);

  const visitorInitialSearch = useMemo(() => {
    const sessionKey =
      searchParams.get("visitorSession") ??
      searchParams.get("sessionKey") ??
      "";
    const email =
      searchParams.get("visitorEmail") ?? searchParams.get("email") ?? "";
    const userId =
      searchParams.get("visitorUserId") ??
      searchParams.get("userId") ??
      "";
    const autoLoad = Boolean(
      sessionKey.trim().length >= 8 || email.trim() || userId.trim(),
    );
    if (!autoLoad) return undefined;
    return {
      sessionKey: sessionKey.trim() || undefined,
      email: email.trim() || undefined,
      userId: userId.trim() || undefined,
      autoLoad: true,
    };
  }, [searchParams]);

  const stockLists = useMemo(() => {
    if (!analytics) return { out: [], low: [] };
    const out =
      analytics.outOfStockProducts ??
      analytics.lowStockProducts.filter((p) => p.totalStock === 0);
    const low =
      analytics.lowStockOnlyProducts ??
      analytics.lowStockProducts.filter((p) => p.totalStock > 0);
    return { out, low };
  }, [analytics]);

  const trafficMarketing = useMemo(() => {
    if (!analytics?.marketingInsights) {
      return {
        taggedSessions: 0,
        orders: 0,
        revenue: 0,
        fbclidSessions: 0,
      };
    }
    const m = analytics.marketingInsights;
    const channels = m.marketingChannelBreakdown ?? [];
    return {
      taggedSessions: m.utmTaggedVisits ?? 0,
      orders: m.attributedOrders ?? 0,
      revenue: channels.reduce((s, r) => s + (r.revenue ?? 0), 0),
      fbclidSessions: m.fbclidVisits ?? 0,
    };
  }, [analytics?.marketingInsights]);

  const avgConversion = useMemo(() => {
    const o = analytics?.overview;
    if (o?.storefrontConversionPercent != null) {
      return o.storefrontConversionPercent;
    }
    const views = o?.totalPdpViews ?? 0;
    const sold = o?.catalogUnitsSold ?? 0;
    if (views > 0) return Math.round((sold / views) * 10000) / 100;
    return 0;
  }, [analytics?.overview]);

  if (isLoading && !analytics) {
    return <AstryxLoadingPage statCards={4} rows={5} showTabs />;
  }

  if (!isLoading && loadError && !analytics) {
    return (
      <AstryxPageFrame>
        <div style={{ maxWidth: 720, marginInline: "auto", width: "100%" }}>
          <VStack gap={5}>
            <AdminPageHeader
              title="Analytics"
              description="Merchandising, traffic, and category performance."
            />
            <AdminErrorState onRetry={() => load(false)} />
          </VStack>
        </div>
      </AstryxPageFrame>
    );
  }

  if (!analytics) return null;

  const { overview } = analytics;
  const topViewed = analytics.topViewedProducts ?? [];
  const revenueByCat = analytics.revenueByCategory ?? [];
  const paymentMix = analytics.paymentMethodMix ?? [];
  const gross = overview.totalRevenue;
  const offerMtd = analytics.offerAttributionMtd;

  const tabs: { id: TabId; label: string; icon: typeof LineChart }[] = [
    { id: "sales", label: "Sales", icon: LineChart },
    { id: "traffic", label: "Traffic & acquisition", icon: Radio },
    {
      id: "engagement",
      label: "Engagement & journey",
      icon: MousePointerClick,
    },
    { id: "catalogue", label: "Catalogue", icon: Package },
    { id: "customers", label: "Customers", icon: Users },
  ];

  const promotionsCard = (index: number) => (
    <AstryxSection
      title="Promotions & offers (MTD)"
      subtitle="Admin sales, auto offers, coupons, and visit popup"
      icon={Megaphone as IconType}
      index={index}
    >
      <div className="astryx-grid-4" style={{ gap: "var(--spacing-3, 12px)" }}>
        <LeakCard
          label="Admin sales"
          value={formatPrice(
            overview.saleDiscountTotal ?? offerMtd?.sales.discountTotal ?? 0,
          )}
          sub={`${overview.saleOrdersTotal ?? offerMtd?.sales.ordersCount ?? 0} orders`}
          tone="amber"
        />
        <LeakCard
          label="Auto offers"
          value={formatPrice(
            overview.promotionDiscountMTD ??
              offerMtd?.promotions.discountTotal ??
              0,
          )}
          sub={`${overview.promotionOrdersTotal ?? offerMtd?.promotions.ordersCount ?? 0} orders`}
          tone="red"
        />
        <LeakCard
          label="Coupons"
          value={formatPrice(
            overview.couponDiscountMTD ?? offerMtd?.coupons.discountTotal ?? 0,
          )}
          sub={`${overview.couponOrdersTotal ?? offerMtd?.coupons.ordersCount ?? 0} orders`}
          tone="red"
        />
        <LeakCard
          label="Popup opens"
          value={String(offerMtd?.popup.impressions ?? 0)}
          sub={
            (offerMtd?.popup.ordersAfterPopup ?? 0) > 0
              ? `${offerMtd!.popup.ordersAfterPopup} orders after popup`
              : "Visit modal MTD"
          }
        />
      </div>
    </AstryxSection>
  );

  return (
    <AstryxPageFrame gap={4}>
      <AdminPageHeader
        title="Analytics & insights"
        badge="Merchandising"
        description="Revenue, traffic, marketing attribution, and catalogue metrics from your live store database."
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
                  className={cn(isRefreshing && "animate-spin")}
                />
              }
              onClick={refresh}
              isDisabled={isRefreshing}
            />
            <Button
              label="Revenue"
              variant="primary"
              size="sm"
              href="/admin/revenue"
              as={Link}
              icon={<IndianRupee size={14} strokeWidth={1.75} />}
            />
          </>
        }
      />

      <AstryxAnimatedItem index={1}>
        <AdminCrossNav
          items={[
            {
              label: "Revenue intelligence",
              href: "/admin/revenue",
              description:
                "Gross, refunds, net retained, payment mix, and tax.",
              accent: "",
            },
            {
              label: "Operations dashboard",
              href: "/admin",
              description:
                "Today’s orders, fulfilment queue, and recent activity.",
              accent: "",
            },
          ]}
        />
      </AstryxAnimatedItem>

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
                panelId={`analytics-panel-${tab.id}`}
                icon={<IconComp size={14} strokeWidth={1.75} />}
              />
            );
          })}
        </TabList>
      </div>

      {activeTab === "sales" && (
        <div
          id="analytics-panel-sales"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <AnalyticsSectionHeader
              title="Sales overview"
              description="Month-to-date revenue, visits, conversion, and daily trends."
            />

            <div className="astryx-grid-4" style={{ gap: "var(--spacing-3, 12px)" }}>
              <AdminMetricCard
                compact
                index={0}
                label="MTD gross"
                value={formatPrice(overview.monthRevenue)}
                sub={formatRevenueGrowthSub(
                  overview.revenueGrowth,
                  overview.monthRevenue,
                )}
                icon={TrendingUp}
                growth={revenueGrowthBadgeValue(overview.revenueGrowth)}
              />
              <AdminMetricCard
                compact
                index={1}
                label="Website visits"
                value={(overview.totalSiteVisits ?? 0).toLocaleString()}
                sub={`${overview.siteVisitsToday ?? 0} today · ${overview.siteVisitsMtd ?? 0} MTD`}
                icon={Eye}
              />
              <AdminMetricCard
                compact
                index={2}
                label="Avg. order value"
                value={formatPrice(overview.avgOrderValue)}
                sub={`${overview.paidOrdersCount || 0} paid orders`}
                icon={Receipt}
              />
              <AdminMetricCard
                compact
                index={3}
                label="Avg. PDP conversion"
                value={`${avgConversion}%`}
                sub={`${overview.totalPdpViews ?? 0} product page views`}
                icon={Target}
                variant="success"
              />
            </div>

            {promotionsCard(4)}

            {(analytics.visitsByDay?.length ?? 0) > 0 && (
              <AstryxSection index={5}>
                <DailySiteVisitsChart
                  data={analytics.visitsByDay ?? []}
                  height={160}
                  title="Daily website visits"
                  subtitle="Unique browser sessions · IST · 1 per tab session per day"
                />
              </AstryxSection>
            )}

            {(analytics.revenueByDay?.length ?? 0) > 0 && (
              <AstryxSection index={6}>
                <DailyOrdersRevenueChart
                  data={analytics.revenueByDay ?? []}
                  height={180}
                  title="Daily orders & revenue"
                  subtitle="Last 30 days · IST · gross"
                />
              </AstryxSection>
            )}

            {analytics.snapshotOverview && (
              <AstryxAnimatedItem index={7}>
                <Card
                  padding={4}
                  style={{
                    borderColor: "var(--color-border-success)",
                    backgroundColor: "var(--color-background-card)",
                  }}
                >
                  <VStack gap={3}>
                    <Heading
                      level={3}
                      color="primary"
                      style={{
                        fontSize: "var(--font-size-sm, 13px)",
                        fontWeight: "var(--font-weight-semibold, 600)",
                      }}
                    >
                      30-day snapshot totals ({analytics.snapshotOverview.completedDaysFromSnapshots} days from pre-aggregation)
                    </Heading>
                    <div className="astryx-grid-3" style={{ gap: "var(--spacing-3, 12px)" }}>
                      <VStack gap={0.5}>
                        <Text type="supporting" color="secondary">
                          Revenue
                        </Text>
                        <Text type="body" size="lg" weight="semibold" color="primary" hasTabularNumbers>
                          {formatPrice(analytics.snapshotOverview.totals.revenue)}
                        </Text>
                      </VStack>
                      <VStack gap={0.5}>
                        <Text type="supporting" color="secondary">
                          Orders
                        </Text>
                        <Text type="body" size="lg" weight="semibold" color="primary" hasTabularNumbers>
                          {analytics.snapshotOverview.totals.orders}
                        </Text>
                      </VStack>
                      <VStack gap={0.5}>
                        <Text type="supporting" color="secondary">
                          Site visits
                        </Text>
                        <Text type="body" size="lg" weight="semibold" color="primary" hasTabularNumbers>
                          {analytics.snapshotOverview.totals.siteVisits}
                        </Text>
                      </VStack>
                    </div>
                  </VStack>
                </Card>
              </AstryxAnimatedItem>
            )}

            <div className="astryx-grid-asymmetric-2-1">
              <AstryxSection
                title="Peak order times (IST)"
                icon={Clock as IconType}
                index={8}
              >
                <PeakHoursChart data={analytics.ordersByHour ?? []} />
              </AstryxSection>

              <AstryxSection index={9}>
                <OrdersMixPieChart
                  data={analytics.ordersByStatus}
                  totalOrders={overview.totalOrders}
                  height={160}
                  title="Order pipeline"
                  subtitle="Status mix"
                />
              </AstryxSection>
            </div>
          </VStack>
        </div>
      )}

      {activeTab === "traffic" && (
        <div
          id="analytics-panel-traffic"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5} id="traffic-ads">
            <AnalyticsSectionHeader
              title="Acquisition & traffic"
              description="Site-wide visits are at the top. Ad orders, Meta clicks, campaigns, and ad visits are in Marketing & Meta below, with visits by campaign and the full UTM table."
            />

            <div className="astryx-grid-4" style={{ gap: "var(--spacing-3, 12px)" }}>
              <AdminMetricCard
                compact
                index={0}
                label="Site visits"
                value={(overview.totalSiteVisits ?? 0).toLocaleString()}
                sub={`${overview.siteVisitsToday ?? 0} today · all sources`}
                icon={Eye}
              />
              <AdminMetricCard
                compact
                index={1}
                label="Tagged sessions"
                value={trafficMarketing.taggedSessions.toLocaleString()}
                sub={`${trafficMarketing.fbclidSessions} Meta click id · 30 days`}
                icon={Megaphone}
                variant="navy"
              />
              <AdminMetricCard
                compact
                index={2}
                label="Attributed orders"
                value={String(trafficMarketing.orders)}
                sub="Paid · UTM or fbclid on checkout"
                icon={ShoppingBag}
                variant="success"
              />
              <AdminMetricCard
                compact
                index={3}
                label="Attributed revenue"
                value={formatPrice(trafficMarketing.revenue)}
                sub="Paid tagged orders · 30 days"
                icon={IndianRupee}
              />
            </div>

            <MarketingInsightsPanel
              marketingInsights={analytics.marketingInsights}
              visitCampaigns={analytics.visitInsights?.byCampaign}
            />

            <TrafficAnalyticsSection insights={analytics.visitInsights} />

            <AnalyticsIntelligenceSection analytics={analytics} />
          </VStack>
        </div>
      )}

      {activeTab === "engagement" && (
        <div
          id="analytics-panel-engagement"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <RecentSessionReplaysSection onWatchSession={onWatchReplay} />
            <div id="visitor-session-explorer">
              <VisitorSessionExplorer
                presetSessionKey={watchReplaySessionKey || undefined}
                initialSearch={visitorInitialSearch}
              />
            </div>
            <Ga4ReportingSection initial={analytics.ga4Reporting} />
            <EngagementAnalyticsSection
              engagement={analytics.engagementInsights}
            />
            <CommerceActivitySection
              activity={analytics.commerceInsights?.commerceActivity}
            />
          </VStack>
        </div>
      )}

      {activeTab === "catalogue" && (
        <div
          id="analytics-panel-catalogue"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <AnalyticsSectionHeader
              title="Catalogue performance"
              description="Product demand, category revenue, variants, and stock alerts."
            />
            <StorefrontDemandSection
              topViewed={topViewed}
              totalPdpViews={overview.totalPdpViews}
              productsWithViews={overview.productsWithViews}
              catalogUnitsSold={overview.catalogUnitsSold}
              storefrontConversionPercent={overview.storefrontConversionPercent}
            />

            <div className="astryx-grid-asymmetric-2-1">
              <AstryxSection index={0}>
                <CategoryRevenueBarChart
                  data={revenueByCat}
                  height={Math.min(220, 56 + revenueByCat.length * 24)}
                  title="Revenue by category"
                  subtitle="Paid catalog lines · category / subcategory · Premium prefix"
                />
              </AstryxSection>

              <AstryxSection
                title="Top sellers (paid)"
                subtitle="Catalog lines only · offline manual orders excluded"
                index={1}
              >
                <TopSellersList products={analytics.topProducts} />
              </AstryxSection>
            </div>

            <div className="astryx-grid-2">
              <AstryxSection index={2}>
                <VStack gap={4}>
                  <VariantSizePanel rows={analytics.topVariantSizes ?? []} />
                  <Divider />
                  <VariantColorPanel rows={analytics.topVariantColors ?? []} />
                </VStack>
              </AstryxSection>

              <AstryxAnimatedItem index={3}>
                <StockAlertsPanel
                  outOfStock={stockLists.out}
                  lowStockOnly={stockLists.low}
                  stockHealth={analytics.stockHealth}
                />
              </AstryxAnimatedItem>
            </div>
          </VStack>
        </div>
      )}

      {activeTab === "customers" && (
        <div
          id="analytics-panel-customers"
          role="tabpanel"
          className="astryx-panel-switch"
        >
          <VStack gap={5}>
            <AnalyticsSectionHeader
              title="Customers & retention"
              description="Lifetime value, repeat rate, channel mix, and payment methods."
            />

            <div className="astryx-grid-4" style={{ gap: "var(--spacing-3, 12px)" }}>
              <AdminMetricCard
                compact
                index={0}
                label="Avg. lifetime value"
                value={formatPrice(overview.avgLtv || 0)}
                sub="Registered online buyers only"
                icon={Users}
                variant="navy"
              />
              <AdminMetricCard
                compact
                index={1}
                label="Repeat buyers"
                value={`${overview.repeatRate || 0}%`}
                sub={`${overview.repeatCustomers || 0} returned · ${overview.firstTimeBuyers ?? 0} first-time`}
                icon={Repeat2}
              />
              <AdminMetricCard
                compact
                index={2}
                label="New signups (MTD)"
                value={String(overview.newUsersThisMonth ?? 0)}
                sub={`${overview.totalUsers || 0} website accounts · POS leads excluded`}
                icon={UserPlus}
              />
              <AdminMetricCard
                compact
                index={3}
                label="Unique buyers"
                value={String(overview.totalCustomersWithOrders || 0)}
                sub="Online paid · registered shoppers"
                icon={ShoppingBag}
              />
            </div>

            {promotionsCard(4)}

            <div className="astryx-grid-asymmetric-2-1">
              <AstryxAnimatedItem index={5}>
                <Card
                  padding={5}
                  style={{
                    backgroundColor: "var(--color-text-primary)",
                    borderColor: "var(--color-text-primary)",
                    color: "var(--color-background-card)",
                    height: "100%",
                  }}
                >
                  <VStack gap={4}>
                    <HStack gap={2} vAlign="center">
                      <span
                        style={{
                          display: "inline-flex",
                          color: "rgba(255,255,255,0.7)",
                        }}
                      >
                        <Icon icon={Megaphone as IconType} size="sm" />
                      </span>
                      <Heading
                        level={3}
                        color="inherit"
                        style={{
                          fontSize: "var(--font-size-xs, 12px)",
                          fontWeight: "var(--font-weight-semibold, 600)",
                          opacity: 0.72,
                        }}
                      >
                        Retention signals
                      </Heading>
                    </HStack>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: "var(--spacing-4, 16px)",
                      }}
                    >
                      {[
                        {
                          label: "Cancellation",
                          value: `${overview.cancellationRate || 0}%`,
                          color: "#f87171",
                        },
                        {
                          label: "Sale savings",
                          value: formatPrice(overview.saleDiscountTotal || 0),
                          color: "#fbbf24",
                        },
                        {
                          label: "Auto offers MTD",
                          value: formatPrice(
                            overview.promotionDiscountMTD || 0,
                          ),
                          color: "#e4e4e7",
                        },
                        {
                          label: "Coupons MTD",
                          value: formatPrice(overview.couponDiscountMTD || 0),
                          color: "#d4d4d8",
                        },
                        {
                          label: "Popup opens MTD",
                          value: String(offerMtd?.popup.impressions ?? 0),
                          color: "#ffffff",
                        },
                        {
                          label: "Reviews MTD",
                          value: String(overview.reviewsThisMonth ?? 0),
                          color: "#ffffff",
                        },
                      ].map((item) => (
                        <VStack key={item.label} gap={1}>
                          <Text
                            type="supporting"
                            color="inherit"
                            style={{ opacity: 0.58 }}
                          >
                            {item.label}
                          </Text>
                          <Text
                            type="body"
                            size="xl"
                            weight="semibold"
                            color="inherit"
                            hasTabularNumbers
                            as="div"
                            style={{ color: item.color }}
                          >
                            {item.value}
                          </Text>
                        </VStack>
                      ))}
                    </div>

                    <div
                      style={{
                        borderTop: "1px solid rgba(255,255,255,0.12)",
                        paddingTop: "var(--spacing-3, 12px)",
                      }}
                    >
                      <Text
                        type="supporting"
                        color="inherit"
                        style={{ opacity: 0.55 }}
                      >
                        Visits count all storefront sessions; buyer metrics use registered accounts with paid online orders.
                      </Text>
                    </div>
                  </VStack>
                </Card>
              </AstryxAnimatedItem>

              <VStack gap={4}>
                <AstryxSection title="Order source" index={6}>
                  <ChannelSplitBar
                    onlineRevenue={overview.onlineRevenue || 0}
                    offlineRevenue={overview.offlineRevenue || 0}
                    b2bRevenue={overview.b2bRevenue || 0}
                    onlineCount={overview.onlineCount || 0}
                    offlineCount={overview.offlineCount || 0}
                    b2bCount={overview.b2bCount || 0}
                  />
                </AstryxSection>

                <AstryxSection
                  title="Payment mix"
                  subtitle="Share of gross checkout"
                  icon={CreditCard as IconType}
                  index={7}
                >
                  <PaymentMethodMixPanel rows={paymentMix} grossTotal={gross} />
                </AstryxSection>
              </VStack>
            </div>

            <div className="astryx-grid-2" style={{ gap: "var(--spacing-3, 12px)" }}>
              <AdminMetricCard
                compact
                index={8}
                label="Website visits today"
                value={String(overview.siteVisitsToday ?? 0)}
                sub={`${overview.siteVisitsMtd ?? 0} MTD · ${overview.totalSiteVisits ?? 0} all time`}
                icon={Eye}
              />
              <AdminMetricCard
                compact
                index={9}
                label="Online vs offline"
                value={formatPrice(overview.onlineRevenue || 0)}
                sub={`${overview.onlineCount || 0} online · ${overview.offlineCount || 0} offline · ${overview.b2bCount || 0} B2B`}
                icon={ShoppingBag}
              />
            </div>
          </VStack>
        </div>
      )}
    </AstryxPageFrame>
  );
}
