"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  LayoutGrid,
  List,
  HandIcon,
  Trash2,
  Building2,
  Search,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { DropdownMenu, type DropdownMenuOption } from "@astryxdesign/core/DropdownMenu";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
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
import toast from "react-hot-toast";

import { adminApi } from "@/lib/api";
import { Order, OrderStatus, DashboardAnalytics } from "@/types";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import {
  getActiveDeliveryPhase,
  isOrderInNdr,
  isOrderInRto,
  isOrderLostOrDamaged,
} from "@/lib/orderLifecycle";
import { orderChannelBadge, type OrderChannelFilter } from "@/lib/orderChannel";
import {
  countMissingManualLineCosts,
  orderHasMissingManualLineCost,
} from "@/lib/offlineOrder";
import RevenueChannelFilter from "@/components/admin/revenue/RevenueChannelFilter";
import OrderLineThumbnail from "@/components/orders/OrderLineThumbnail";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { formatMarketingAttributionSummary } from "@/lib/marketingAttribution";
import AdminErrorState from "@/components/admin/AdminErrorState";
import { OrdersInsightsPanel } from "@/components/admin/OrdersInsightsPanel";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxStatCard,
  AstryxStatusBadge,
} from "@/components/admin/astryx";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const NEXT_STATUS_MAP: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled", "refunded"],
  delivered: ["refunded"],
  cancelled: ["refunded"],
  refunded: [],
};

const STATUS_META: Record<
  string,
  {
    icon: IconType;
    label: string;
    statVariant: "default" | "warning" | "success" | "danger";
    badgeVariant: BadgeVariant;
  }
> = {
  pending: {
    icon: Clock as IconType,
    label: "Pending",
    statVariant: "warning",
    badgeVariant: "warning",
  },
  confirmed: {
    icon: CheckCircle2 as IconType,
    label: "Confirmed",
    statVariant: "default",
    badgeVariant: "info",
  },
  processing: {
    icon: Package as IconType,
    label: "Processing",
    statVariant: "default",
    badgeVariant: "purple",
  },
  shipped: {
    icon: Truck as IconType,
    label: "Shipped",
    statVariant: "default",
    badgeVariant: "blue",
  },
  delivered: {
    icon: CheckCircle2 as IconType,
    label: "Delivered",
    statVariant: "success",
    badgeVariant: "success",
  },
  cancelled: {
    icon: AlertCircle as IconType,
    label: "Cancelled",
    statVariant: "danger",
    badgeVariant: "error",
  },
  refunded: {
    icon: RefreshCw as IconType,
    label: "Refunded",
    statVariant: "default",
    badgeVariant: "neutral",
  },
};

type OrdersPageData = {
  orders: Order[];
  pagination: { currentPage: number; totalPages: number; total: number };
};

type SortBy = "newest" | "oldest" | "value_high" | "value_low";

export default function AdminOrdersPage() {
  const getNextStatuses = (status: OrderStatus) =>
    NEXT_STATUS_MAP[status] || [];

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get("status") || "",
  );

  useEffect(() => {
    const param = searchParams.get("status");
    if (param !== null && param !== statusFilter) {
      setStatusFilter(param);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  const [channelFilter, setChannelFilter] = useState<OrderChannelFilter>("all");
  const [missingManualCostFilter, setMissingManualCostFilter] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [trackingOpenFor, setTrackingOpenFor] = useState<string | null>(null);
  const [trackingForm, setTrackingForm] = useState<{
    shippingCarrier: string;
    trackingNumber: string;
    trackingUrl: string;
    note: string;
  }>({
    shippingCarrier: "",
    trackingNumber: "",
    trackingUrl: "",
    note: "",
  });
  const [trackingErrors, setTrackingErrors] = useState<{
    shippingCarrier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
  }>({});
  const [sortBy, setSortBy] = useState<SortBy>("newest");
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);

  const ordersQueryKey = [
    "admin-orders",
    statusFilter,
    debouncedSearch,
    sortBy,
    missingManualCostFilter,
    channelFilter,
  ] as const;

  const {
    data: ordersData,
    isLoading,
    isFetchingNextPage: isLoadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch: refetchOrders,
    isError: ordersLoadError,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ordersQueryKey,
    queryFn: async ({ pageParam = 1 }) => {
      const params: Record<string, string | number | boolean> = {
        page: pageParam,
        limit: 20,
        sort: sortBy,
      };
      if (statusFilter) params.status = statusFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      if (missingManualCostFilter) params.missingManualCost = true;
      if (channelFilter !== "all") params.channel = channelFilter;
      const res = await adminApi.getOrders(params);
      return {
        orders: res.data.orders as Order[],
        pagination: res.pagination as OrdersPageData["pagination"],
      } satisfies OrdersPageData;
    },
    initialPageParam: 1,
    getNextPageParam: (last) => {
      const { currentPage, totalPages } = last.pagination;
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
  });

  const orders = ordersData?.pages.flatMap((p) => p.orders) ?? [];
  const pagination = ordersData?.pages.at(-1)?.pagination ?? {
    currentPage: 1,
    totalPages: 1,
    total: 0,
  };

  const {
    data: analytics = null,
    refetch: refetchAnalytics,
    isFetching: isFetchingAnalytics,
  } = useQuery({
    queryKey: ["admin-orders-analytics"],
    queryFn: async () => {
      const res = await adminApi.getAnalytics();
      return res.data as DashboardAnalytics;
    },
  });

  const {
    data: attention = null,
    refetch: refetchAttention,
  } = useQuery({
    queryKey: ["admin-orders-attention"],
    queryFn: async () => {
      const res = await adminApi.getOrderAttentionSummary();
      return res.data as {
        rtoActive: number;
        rtoReceived: number;
        ndr: number;
        lostOrDamaged: number;
        refundPending: number;
        totalAttention: number;
      };
    },
    refetchInterval: 60_000,
  });

  const syncAllMutation = useMutation({
    mutationFn: () => adminApi.syncAllDelhiveryOrders(),
    onSuccess: (res) => {
      const data = res.data as { synced?: number };
      const count = data?.synced ?? 0;
      toast.success(
        count > 0 ?
          `Synced ${count} active Delhivery shipment${count === 1 ? "" : "s"}`
        : "All active Delhivery shipments are already up to date",
      );
      void Promise.all([refetchOrders(), refetchAnalytics(), refetchAttention()]);
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { message?: string })?.message || "Delhivery sync failed",
      );
    },
  });

  const isRefreshing = (isRefetching && !isLoadingMore) || isFetchingAnalytics;

  const deleteMutation = useMutation({
    mutationFn: (orderId: string) => adminApi.deleteOrder(orderId),
    onSuccess: (_res, orderId) => {
      toast.success("Order deleted successfully");
      queryClient.setQueriesData(
        { queryKey: ["admin-orders"] },
        (old: unknown) => {
          if (!old || typeof old !== "object" || !("pages" in old)) return old;
          const typed = old as {
            pages: OrdersPageData[];
            pageParams: unknown[];
          };
          return {
            ...typed,
            pages: typed.pages.map((page) => ({
              ...page,
              orders: page.orders.filter((o) => o._id !== orderId),
              pagination: {
                ...page.pagination,
                total: Math.max(0, page.pagination.total - 1),
              },
            })),
          };
        },
      );
      void queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      void queryClient.invalidateQueries({
        queryKey: ["admin-orders-analytics"],
      });
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error.message || "Failed to delete order");
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      orderId,
      payload,
    }: {
      orderId: string;
      payload: {
        status: OrderStatus;
        note?: string;
        shippingCarrier?: string;
        trackingNumber?: string;
        trackingUrl?: string;
      };
    }) => adminApi.updateOrderStatus(orderId, payload),
    onSuccess: (_res, vars) => {
      if (vars.payload.status === "shipped") {
        toast.success("Marked as shipped");
        setTrackingOpenFor(null);
      } else {
        toast.success(`Status updated to ${vars.payload.status}`);
      }
      void queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      void queryClient.invalidateQueries({
        queryKey: ["admin-orders-analytics"],
      });
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { message?: string })?.message || "Failed to update status",
      );
    },
    onSettled: () => setUpdatingOrder(null),
  });

  const handleDeleteOrder = (orderId: string) => {
    if (
      confirm(
        "Are you sure you want to delete this order? This action cannot be undone.",
      )
    ) {
      deleteMutation.mutate(orderId);
    }
  };

  const handleRefreshList = () => {
    void Promise.all([refetchOrders(), refetchAnalytics(), refetchAttention()]);
  };

  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore || !loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasMore && !isLoadingMore) {
          void fetchNextPage();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, fetchNextPage]);

  const updateStatus = (orderId: string, status: OrderStatus) => {
    if (status === "shipped") {
      const existing = orders.find((o) => o._id === orderId);
      setTrackingForm({
        shippingCarrier: existing?.shippingCarrier || "",
        trackingNumber: existing?.trackingNumber || "",
        trackingUrl: existing?.trackingUrl || "",
        note: "",
      });
      setTrackingErrors({});
      setTrackingOpenFor(orderId);
      return;
    }
    setUpdatingOrder(orderId);
    statusMutation.mutate({ orderId, payload: { status } });
  };

  const submitShipped = () => {
    if (!trackingOpenFor) return;
    const errs: typeof trackingErrors = {};
    if (!trackingForm.shippingCarrier.trim())
      errs.shippingCarrier = "Courier is required";
    if (!trackingForm.trackingNumber.trim())
      errs.trackingNumber = "Tracking/AWB is required";
    if (
      trackingForm.trackingUrl.trim() &&
      !/^https?:\/\//i.test(trackingForm.trackingUrl.trim())
    ) {
      errs.trackingUrl = "Tracking URL must start with http(s)://";
    }
    setTrackingErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setUpdatingOrder(trackingOpenFor);
    statusMutation.mutate({
      orderId: trackingOpenFor,
      payload: {
        status: "shipped",
        note: trackingForm.note || undefined,
        shippingCarrier: trackingForm.shippingCarrier || undefined,
        trackingNumber: trackingForm.trackingNumber || undefined,
        trackingUrl: trackingForm.trackingUrl || undefined,
      },
    });
  };

  const statusCounts: Record<string, number> = {};
  analytics?.ordersByStatus?.forEach(({ _id, count }) => {
    statusCounts[_id] = count;
  });

  const statusOptions = [
    { value: "", label: "All Statuses" },
    { value: "rto", label: "RTO (Returning / Returned)" },
    { value: "rto_received", label: "RTO Received (Inspect)" },
    { value: "ndr", label: "NDR / Delivery Failed" },
    { value: "refund_pending", label: "Refund Pending (Prepaid)" },
    { value: "exception", label: "All Courier Exceptions" },
    ...ORDER_STATUSES.map((s) => ({
      value: s,
      label: STATUS_META[s]?.label || s,
    })),
  ];

  const sortOptions = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
    { value: "value_high", label: "High → Low value" },
    { value: "value_low", label: "Low → High value" },
  ];

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Orders"
        badge={
          pagination.total > 0
            ? `${pagination.total.toLocaleString()} total`
            : undefined
        }
        description="Fulfil, track, and update status - click any row for the full order."
        actions={
          <HStack gap={2} wrap="wrap" vAlign="center">
            <Button
              label="Sync Delhivery"
              variant="secondary"
              size="sm"
              icon={<Icon icon={Truck as IconType} size="sm" />}
              isDisabled={syncAllMutation.isPending}
              isLoading={syncAllMutation.isPending}
              onClick={() => syncAllMutation.mutate()}
            />
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              icon={<Icon icon={RefreshCw as IconType} size="sm" />}
              isDisabled={isRefreshing || isLoading}
              isLoading={isRefreshing}
              onClick={handleRefreshList}
            />
            <Button
              label="Offline order"
              variant="secondary"
              size="sm"
              icon={<Icon icon={HandIcon as IconType} size="sm" />}
              href="/admin/orders/offline"
              as={Link}
            />
            <Button
              label="B2B order"
              variant="secondary"
              size="sm"
              icon={<Icon icon={Building2 as IconType} size="sm" />}
              href="/admin/orders/b2b"
              as={Link}
            />
            <Button
              label="Returns"
              variant="primary"
              size="sm"
              href="/admin/returns"
              as={Link}
            />
          </HStack>
        }
      />

      {/* Stats: today pulse + month + pipeline */}
      <VStack gap={4}>
        <div className="astryx-grid-3">
          <AstryxStatCard
            label="This Month"
            value={analytics ? formatPrice(analytics.overview.monthRevenue) : "-"}
            sub={`${analytics?.overview.monthOrders || 0} orders`}
            growth={
              analytics && analytics.overview.revenueGrowth != null
                ? Math.round(analytics.overview.revenueGrowth)
                : undefined
            }
            icon={TrendingUp as IconType}
            variant="accent"
            index={0}
          />
          <AstryxStatCard
            label="Today"
            value={
              analytics != null
                ? formatPrice(analytics.overview.revenueToday ?? 0)
                : "-"
            }
            sub={`${analytics != null ? (analytics.overview.ordersToday ?? 0).toLocaleString() : "-"} orders today`}
            icon={Calendar as IconType}
            index={1}
          />
          <AstryxStatCard
            label="Total orders"
            value={
              pagination.total > 0
                ? pagination.total.toLocaleString()
                : String(orders.length)
            }
            sub="Across selected filters"
            icon={Package as IconType}
            index={2}
          />
        </div>

        <div className="astryx-stats-strip-5" style={{ gap: "var(--spacing-3, 12px)" }}>
          {(
            [
              "pending",
              "processing",
              "shipped",
              "delivered",
              "cancelled",
            ] as OrderStatus[]
          ).map((status, idx) => {
            const meta = STATUS_META[status];
            const count = statusCounts[status] || 0;
            const isSelected = statusFilter === status;
            return (
              <AstryxStatCard
                key={status}
                label={meta.label}
                value={String(count)}
                icon={meta.icon}
                variant={isSelected ? "accent" : meta.statVariant}
                compact
                index={idx}
                onClick={() => setStatusFilter(isSelected ? "" : status)}
                className={
                  isSelected ? "ring-2 ring-[var(--color-border-emphasized)]" : undefined
                }
              />
            );
          })}
        </div>

        {attention && attention.totalAttention > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
            <Text type="supporting" weight="semibold" color="primary">
              Needs attention:
            </Text>
            {attention.rtoActive > 0 ? (
              <Button
                label={`RTO returning (${attention.rtoActive})`}
                size="sm"
                variant={statusFilter === "rto" ? "primary" : "secondary"}
                onClick={() =>
                  setStatusFilter(statusFilter === "rto" ? "" : "rto")
                }
              />
            ) : null}
            {attention.rtoReceived > 0 ? (
              <Button
                label={`RTO inspect (${attention.rtoReceived})`}
                size="sm"
                variant={statusFilter === "rto_received" ? "primary" : "secondary"}
                onClick={() =>
                  setStatusFilter(
                    statusFilter === "rto_received" ? "" : "rto_received",
                  )
                }
              />
            ) : null}
            {attention.ndr > 0 ? (
              <Button
                label={`NDR failed (${attention.ndr})`}
                size="sm"
                variant={statusFilter === "ndr" ? "primary" : "secondary"}
                onClick={() =>
                  setStatusFilter(statusFilter === "ndr" ? "" : "ndr")
                }
              />
            ) : null}
            {attention.refundPending > 0 ? (
              <Button
                label={`Refund pending (${attention.refundPending})`}
                size="sm"
                variant={statusFilter === "refund_pending" ? "primary" : "destructive"}
                onClick={() =>
                  setStatusFilter(
                    statusFilter === "refund_pending" ? "" : "refund_pending",
                  )
                }
              />
            ) : null}
            {attention.lostOrDamaged > 0 ? (
              <Button
                label={`Lost / damaged (${attention.lostOrDamaged})`}
                size="sm"
                variant={statusFilter === "exception" ? "primary" : "secondary"}
                onClick={() =>
                  setStatusFilter(
                    statusFilter === "exception" ? "" : "exception",
                  )
                }
              />
            ) : null}
          </div>
        ) : null}
      </VStack>

      {/* Order analytics: volume trend + status mix */}
      {analytics &&
        (analytics.revenueByMonth.length > 0 ||
          analytics.ordersByStatus.length > 0) && (
          <AstryxAnimatedItem index={2}>
            <OrdersInsightsPanel analytics={analytics} />
          </AstryxAnimatedItem>
        )}

      {ordersLoadError && !isLoading && (
        <AdminErrorState
          title="Couldn’t load orders"
          message="Check your API connection and permissions, then try again."
          onRetry={() => void refetchOrders()}
        />
      )}

      {/* Filters + list */}
      {!ordersLoadError && (
        <AstryxAnimatedItem index={3}>
          <Card padding={0} className="astryx-section-card" style={{ overflow: "hidden" }}>
            <div
              className="astryx-sticky-surface"
              style={{
                padding: "var(--spacing-4, 16px) var(--spacing-5, 20px)",
                backgroundColor: "var(--color-background-surface)",
              }}
            >
              <Stack
                direction="horizontal"
                vAlign="center"
                hAlign="between"
                gap={3}
                wrap="wrap"
              >
                <div style={{ flex: "1 1 220px", minWidth: 200 }}>
                  <TextInput
                    label="Search orders"
                    isLabelHidden
                    type="search"
                    value={search}
                    onChange={setSearch}
                    placeholder="Search order #, AWB, phone, name or email…"
                    isLoading={search.trim() !== debouncedSearch}
                    startIcon={<Icon icon={Search as IconType} size="sm" />}
                    width="100%"
                  />
                </div>
                <HStack gap={2} wrap="wrap" vAlign="center">
                  <div style={{ width: 156 }}>
                    <Selector
                      label="Filter status"
                      isLabelHidden
                      options={statusOptions}
                      value={statusFilter}
                      onChange={setStatusFilter}
                      size="sm"
                    />
                  </div>
                  <div style={{ width: 164 }}>
                    <Selector
                      label="Sort orders"
                      isLabelHidden
                      options={sortOptions}
                      value={sortBy}
                      onChange={(val) => setSortBy(val as SortBy)}
                      size="sm"
                    />
                  </div>
                  <Button
                    label="Missing COGS"
                    tooltip="Offline/B2B orders with manual category lines missing cost of goods"
                    variant={missingManualCostFilter ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setMissingManualCostFilter((v) => !v)}
                  />
                  <Badge
                    variant="neutral"
                    label={`${orders.length} / ${pagination.total || orders.length} shown`}
                  />
                  <HStack gap={1} vAlign="center">
                    <IconButton
                      label="Table view"
                      tooltip="Table view"
                      variant={viewMode === "table" ? "primary" : "ghost"}
                      size="sm"
                      icon={<Icon icon={List as IconType} size="sm" />}
                      onClick={() => setViewMode("table")}
                    />
                    <IconButton
                      label="Grid view"
                      tooltip="Grid view"
                      variant={viewMode === "grid" ? "primary" : "ghost"}
                      size="sm"
                      icon={<Icon icon={LayoutGrid as IconType} size="sm" />}
                      onClick={() => setViewMode("grid")}
                    />
                  </HStack>
                </HStack>
              </Stack>
            </div>

            <Divider />

            <div
              style={{
                padding: "var(--spacing-3, 12px) var(--spacing-5, 20px)",
                backgroundColor: "var(--color-background-muted)",
              }}
            >
              <RevenueChannelFilter
                channel={channelFilter}
                onChange={setChannelFilter}
                disabled={isLoading}
              />
              {(channelFilter !== "all" || missingManualCostFilter) && (
                <Text
                  type="supporting"
                  color="secondary"
                  as="p"
                  style={{ marginTop: "var(--spacing-2, 8px)" }}
                >
                  {channelFilter === "online" &&
                    "Website checkout orders only."}
                  {channelFilter === "offline" &&
                    "Stall & personal POS sales only (excludes B2B)."}
                  {channelFilter === "b2b" && "Wholesale B2B orders only."}
                  {missingManualCostFilter && (
                    <>
                      {channelFilter !== "all" ? " · " : ""}
                      Showing paid offline/B2B orders with manual lines missing
                      cost of goods.
                    </>
                  )}
                </Text>
              )}
            </div>

            <Divider />

            {/* Tablet / desktop table */}
            {viewMode === "table" && (
              <div key="table-view" className="hidden md:block astryx-panel-switch" style={{ overflowX: "auto" }}>
                <Table
                  hasHover
                  dividers="rows"
                  density="balanced"
                  style={{ minWidth: 760 }}
                >
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Order #</TableHeaderCell>
                      <TableHeaderCell>Customer</TableHeaderCell>
                      <TableHeaderCell>Date</TableHeaderCell>
                      <TableHeaderCell>Items</TableHeaderCell>
                      <TableHeaderCell>Total</TableHeaderCell>
                      <TableHeaderCell>Payment</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell style={{ textAlign: "right" }}>
                        Action
                      </TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading
                      ? [...Array(5)].map((_, i) => (
                          <TableRow key={i}>
                            <TableCell colSpan={8}>
                              <Skeleton width="100%" height={20} radius={1} index={i} />
                            </TableCell>
                          </TableRow>
                        ))
                      : orders.map((order) => {
                          const orderInRto = isOrderInRto(order);
                          const nextStatuses = getNextStatuses(order.status).filter(
                            (st) => !(orderInRto && st === "delivered"),
                          );
                          const menuItems: DropdownMenuOption[] = orderInRto ?
                            [
                              {
                                id: "manage-rto",
                                label: "Manage RTO",
                                icon: <Icon icon={AlertCircle as IconType} size="xsm" />,
                                onClick: () =>
                                  router.push(
                                    `/admin/orders/${encodeURIComponent(order._id)}#rto`,
                                  ),
                              },
                            ]
                          : nextStatuses.map((st) => ({
                              id: st,
                              label: (
                                <span style={{ textTransform: "capitalize" }}>
                                  {st}
                                </span>
                              ),
                              icon: <Icon icon={STATUS_META[st]?.icon || (Clock as IconType)} size="xsm" />,
                              onClick: () => updateStatus(order._id, st),
                            }));
                          const chBadge = orderChannelBadge(order);
                          const attr = formatMarketingAttributionSummary(
                            order.marketingAttribution,
                          );
                          return (
                            <TableRow
                              key={order._id}
                              className="astryx-row-interactive"
                              style={{ cursor: "pointer" }}
                              onClick={() => {
                                if (navigatingTo === order._id) return;
                                setNavigatingTo(order._id);
                                router.push(
                                  `/admin/orders/${encodeURIComponent(order._id)}`,
                                );
                              }}
                            >
                              <TableCell>
                                <HStack gap={2} vAlign="center" wrap="wrap">
                                  <Text
                                    type="body"
                                    weight="semibold"
                                    color="primary"
                                  >
                                    {order.orderNumber}
                                  </Text>
                                  {chBadge ? (
                                    <Badge
                                      variant="neutral"
                                      label={chBadge.label}
                                    />
                                  ) : null}
                                  {orderHasMissingManualLineCost(order) ? (
                                    <Badge
                                      variant="warning"
                                      label={`COGS missing (${countMissingManualLineCosts(order)})`}
                                    />
                                  ) : null}
                                  {attr ? (
                                    <Text
                                      type="supporting"
                                      color="secondary"
                                      style={{
                                        color: "var(--color-text-success)",
                                        maxWidth: 140,
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {attr}
                                    </Text>
                                  ) : null}
                                </HStack>
                              </TableCell>
                              <TableCell>
                                <VStack gap={0}>
                                  <Text type="body" weight="medium" color="primary">
                                    {typeof order.user === "object"
                                      ? (order.user?.name ?? "-")
                                      : "-"}
                                  </Text>
                                  <Text
                                    type="supporting"
                                    color="secondary"
                                    style={{
                                      maxWidth: 160,
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {typeof order.user === "object"
                                      ? order.user?.email
                                      : ""}
                                  </Text>
                                </VStack>
                              </TableCell>
                              <TableCell>
                                <Text
                                  type="supporting"
                                  color="secondary"
                                  hasTabularNumbers
                                  style={{ whiteSpace: "nowrap" }}
                                >
                                  {formatDate(order.createdAt)}
                                </Text>
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="neutral"
                                  label={String((order.items ?? []).length)}
                                />
                              </TableCell>
                              <TableCell>
                                <Text
                                  type="body"
                                  weight="semibold"
                                  color="primary"
                                  hasTabularNumbers
                                >
                                  {formatPrice(order.total)}
                                </Text>
                              </TableCell>
                              <TableCell>
                                <AstryxStatusBadge
                                  status={order.paymentStatus}
                                  label={order.paymentStatus}
                                  showDot
                                />
                              </TableCell>
                              <TableCell>
                                <HStack gap={1.5} vAlign="center" wrap="wrap">
                                  <AstryxStatusBadge
                                    status={order.status}
                                    label={order.status}
                                  />
                                  {isOrderInRto(order) ? (
                                    <Badge
                                      variant="error"
                                      label={
                                        getActiveDeliveryPhase(order) === "rto_received" ?
                                          "RTO received"
                                        : "RTO"
                                      }
                                    />
                                  ) : isOrderInNdr(order) ? (
                                    <Badge
                                      variant="warning"
                                      label={`NDR #${order.shipmentLifecycle?.attempts || 1}`}
                                    />
                                  ) : isOrderLostOrDamaged(order) ? (
                                    <Badge
                                      variant="error"
                                      label={
                                        getActiveDeliveryPhase(order) === "damaged" ?
                                          "Damaged"
                                        : "Lost"
                                      }
                                    />
                                  ) : null}
                                  {order.returnStatus && order.returnStatus !== "none" ? (
                                    <Badge
                                      variant="warning"
                                      label={`Return: ${order.returnStatus.replace(/_/g, " ")}`}
                                    />
                                  ) : null}
                                </HStack>
                              </TableCell>
                              <TableCell
                                style={{ textAlign: "right" }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <HStack gap={1} hAlign="end" vAlign="center">
                                  {menuItems.length > 0 ? (
                                    <DropdownMenu
                                      items={menuItems}
                                      button={{
                                        label: "Update",
                                        variant: "secondary",
                                        size: "sm",
                                        isLoading: updatingOrder === order._id,
                                        endContent: (
                                          <Icon
                                            icon={ChevronDown as IconType}
                                            size="xsm"
                                          />
                                        ),
                                      }}
                                    />
                                  ) : null}
                                  <IconButton
                                    label="Delete Order"
                                    tooltip="Delete Order"
                                    variant="ghost"
                                    size="sm"
                                    icon={<Icon icon={Trash2 as IconType} size="sm" />}
                                    onClick={() => handleDeleteOrder(order._id)}
                                  />
                                </HStack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                    {isLoadingMore &&
                      [...Array(3)].map((_, i) => (
                        <TableRow key={`load-more-table-${i}`}>
                          <TableCell colSpan={8}>
                            <Skeleton width="100%" height={20} radius={1} index={i} />
                          </TableCell>
                        </TableRow>
                      ))}
                    {!isLoading &&
                      !isLoadingMore &&
                      !hasMore &&
                      orders.length > 0 && (
                        <TableRow>
                          <TableCell colSpan={8} style={{ textAlign: "center" }}>
                            <Text type="supporting" color="secondary">
                              You’ve reached the end of the orders list.
                            </Text>
                          </TableCell>
                        </TableRow>
                      )}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Desktop grid view */}
            {viewMode === "grid" && (
              <div
                key="grid-view"
                className="hidden md:block astryx-panel-switch"
                style={{ padding: "var(--spacing-4, 16px)" }}
              >
                <div className="astryx-grid-3">
                  {isLoading
                    ? [...Array(6)].map((_, i) => (
                        <Skeleton key={i} width="100%" height={192} radius={2} index={i} />
                      ))
                    : orders.map((order) => {
                        const chBadge = orderChannelBadge(order);
                        return (
                          <Card
                            key={order._id}
                            padding={0}
                            className="astryx-interactive-card"
                            style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}
                          >
                            <div
                              style={{
                                padding: "var(--spacing-4, 16px)",
                                backgroundColor: "var(--color-background-muted)",
                              }}
                            >
                              <HStack hAlign="between" vAlign="start" gap={2}>
                                <VStack gap={0.5} style={{ minWidth: 0 }}>
                                  <HStack gap={1.5} wrap="wrap" vAlign="center">
                                    <Text type="body" weight="semibold" color="primary">
                                      {order.orderNumber}
                                    </Text>
                                    {chBadge ? (
                                      <Badge variant="neutral" label={chBadge.label} />
                                    ) : null}
                                    {orderHasMissingManualLineCost(order) ? (
                                      <Badge variant="warning" label="COGS missing" />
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
                                    {typeof order.user === "object"
                                      ? (order.user?.name ?? "-")
                                      : "-"}
                                  </Text>
                                </VStack>
                                <HStack gap={1} vAlign="center" wrap="wrap" hAlign="end">
                                  <AstryxStatusBadge status={order.status} label={order.status} />
                                  {isOrderInRto(order) ? (
                                    <Badge
                                      variant="error"
                                      label={
                                        getActiveDeliveryPhase(order) === "rto_received" ?
                                          "RTO received"
                                        : "RTO"
                                      }
                                    />
                                  ) : isOrderInNdr(order) ? (
                                    <Badge
                                      variant="warning"
                                      label={`NDR #${order.shipmentLifecycle?.attempts || 1}`}
                                    />
                                  ) : isOrderLostOrDamaged(order) ? (
                                    <Badge variant="error" label="Lost/Dmg" />
                                  ) : null}
                                </HStack>
                              </HStack>
                            </div>
                            <Divider />
                            <div style={{ padding: "var(--spacing-4, 16px)", flex: 1 }}>
                              <VStack gap={2}>
                                <HStack hAlign="between">
                                  <Text type="supporting" color="secondary">Date</Text>
                                  <Text type="supporting" color="primary" weight="medium">
                                    {formatDate(order.createdAt)}
                                  </Text>
                                </HStack>
                                <HStack hAlign="between">
                                  <Text type="supporting" color="secondary">Items</Text>
                                  <Text type="supporting" color="primary" weight="medium">
                                    {(order.items ?? []).length}
                                  </Text>
                                </HStack>
                                <HStack hAlign="between">
                                  <Text type="supporting" color="secondary">Total</Text>
                                  <Text type="body" color="primary" weight="semibold" hasTabularNumbers>
                                    {formatPrice(order.total)}
                                  </Text>
                                </HStack>
                                <HStack hAlign="between">
                                  <Text type="supporting" color="secondary">Payment</Text>
                                  <AstryxStatusBadge
                                    status={order.paymentStatus}
                                    label={order.paymentStatus}
                                  />
                                </HStack>
                              </VStack>
                            </div>
                            <Divider />
                            <div style={{ padding: "var(--spacing-4, 16px)" }}>
                              <VStack gap={3}>
                                <HStack gap={2} vAlign="center">
                                  <div style={{ flex: 1 }}>
                                    <Button
                                      label="View details"
                                      variant="secondary"
                                      size="sm"
                                      width="100%"
                                      endContent={<Icon icon={ChevronRight as IconType} size="xsm" />}
                                      href={`/admin/orders/${encodeURIComponent(order._id)}`}
                                      as={Link}
                                      onClick={() => setNavigatingTo(order._id)}
                                    />
                                  </div>
                                  <IconButton
                                    label="Delete Order"
                                    tooltip="Delete Order"
                                    variant="ghost"
                                    size="sm"
                                    icon={<Icon icon={Trash2 as IconType} size="sm" />}
                                    onClick={() => handleDeleteOrder(order._id)}
                                  />
                                </HStack>
                                {getNextStatuses(order.status).length > 0 ? (
                                  <VStack gap={1.5}>
                                    <Text type="supporting" color="secondary" weight="medium">
                                      Change status
                                    </Text>
                                    <HStack gap={1.5} wrap="wrap">
                                      {getNextStatuses(order.status).map((status) => (
                                        <Button
                                          key={status}
                                          label={status.replace(/_/g, " ")}
                                          variant="ghost"
                                          size="sm"
                                          isDisabled={updatingOrder === order._id}
                                          onClick={() => updateStatus(order._id, status)}
                                        />
                                      ))}
                                    </HStack>
                                  </VStack>
                                ) : null}
                              </VStack>
                            </div>
                          </Card>
                        );
                      })}
                  {isLoadingMore &&
                    [...Array(3)].map((_, i) => (
                      <Skeleton key={`load-more-grid-${i}`} width="100%" height={192} radius={2} index={i} />
                    ))}
                  {!isLoading &&
                    !isLoadingMore &&
                    !hasMore &&
                    orders.length > 0 && (
                      <div style={{ gridColumn: "1 / -1", textAlign: "center", paddingBlock: 8 }}>
                        <Text type="supporting" color="secondary">
                          You’ve reached the end of the orders list.
                        </Text>
                      </div>
                    )}
                </div>
              </div>
            )}

            {/* Mobile cards */}
            <div className="md:hidden">
              {isLoading
                ? [...Array(4)].map((_, i) => (
                    <div key={i} style={{ padding: "var(--spacing-4, 16px)" }}>
                      <HStack gap={3}>
                        <Skeleton width={44} height={56} radius={2} index={i} />
                        <VStack gap={2} style={{ flex: 1 }}>
                          <Skeleton width="66%" height={16} radius={1} index={i} />
                          <Skeleton width="50%" height={12} radius={1} index={i + 1} />
                        </VStack>
                      </HStack>
                    </div>
                  ))
                : orders.map((order, idx) => {
                    const lineItems = order.items ?? [];
                    const firstLine = lineItems[0];
                    const chBadge = orderChannelBadge(order);
                    return (
                      <div key={order._id}>
                        {idx > 0 ? <Divider /> : null}
                        <div style={{ padding: "var(--spacing-4, 16px)" }}>
                          <VStack gap={3}>
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() =>
                                router.push(
                                  `/admin/orders/${encodeURIComponent(order._id)}`,
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  router.push(
                                    `/admin/orders/${encodeURIComponent(order._id)}`,
                                  );
                                }
                              }}
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: "var(--spacing-3, 12px)",
                                cursor: "pointer",
                              }}
                            >
                              <OrderLineThumbnail
                                image={firstLine?.image}
                                name={firstLine?.name}
                                isOfflineManual={
                                  firstLine?.isOfflineManual ||
                                  firstLine?.slug === "offline-manual-item"
                                }
                                className="h-14 w-11 rounded-xl"
                                sizes="44px"
                              />
                              <VStack gap={1} style={{ flex: 1, minWidth: 0 }}>
                                <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
                                  <HStack gap={1.5} wrap="wrap" vAlign="center">
                                    <Text type="body" weight="semibold" color="primary">
                                      {order.orderNumber}
                                    </Text>
                                    {chBadge ? (
                                      <Badge variant="neutral" label={chBadge.label} />
                                    ) : null}
                                    {orderHasMissingManualLineCost(order) ? (
                                      <Badge variant="warning" label="COGS missing" />
                                    ) : null}
                                  </HStack>
                                  <HStack gap={1} vAlign="center" wrap="wrap" hAlign="end">
                                  <AstryxStatusBadge status={order.status} label={order.status} />
                                  {isOrderInRto(order) ? (
                                    <Badge
                                      variant="error"
                                      label={
                                        getActiveDeliveryPhase(order) === "rto_received" ?
                                          "RTO received"
                                        : "RTO"
                                      }
                                    />
                                  ) : isOrderInNdr(order) ? (
                                    <Badge
                                      variant="warning"
                                      label={`NDR #${order.shipmentLifecycle?.attempts || 1}`}
                                    />
                                  ) : isOrderLostOrDamaged(order) ? (
                                    <Badge variant="error" label="Lost/Dmg" />
                                  ) : null}
                                </HStack>
                                </HStack>
                                <Text type="supporting" color="secondary">
                                  {typeof order.user === "object"
                                    ? order.user?.name
                                    : "-"}
                                </Text>
                                <HStack hAlign="between" vAlign="center">
                                  <Text type="body" weight="semibold" color="primary" hasTabularNumbers>
                                    {formatPrice(order.total)}
                                  </Text>
                                  <Text type="supporting" color="secondary">
                                    {formatDate(order.createdAt)}
                                  </Text>
                                </HStack>
                              </VStack>
                            </div>
                            <Divider />
                            <HStack hAlign="between" vAlign="center">
                              <Text type="supporting" color="secondary">
                                {lineItems.length} item
                                {lineItems.length !== 1 ? "s" : ""} · Payment:{" "}
                                <Text type="supporting" weight="semibold" color="primary" as="span">
                                  {order.paymentStatus}
                                </Text>
                              </Text>
                              <Button
                                label="View Details"
                                variant="ghost"
                                size="sm"
                                href={`/admin/orders/${encodeURIComponent(order._id)}`}
                                as={Link}
                              />
                            </HStack>
                            {getNextStatuses(order.status).length > 0 ? (
                              <VStack gap={1.5}>
                                <Text type="supporting" color="secondary" weight="medium">
                                  Change Status
                                </Text>
                                <HStack gap={1.5} wrap="wrap">
                                  {getNextStatuses(order.status).map((status) => (
                                    <Button
                                      key={status}
                                      label={status.replace(/_/g, " ")}
                                      variant="secondary"
                                      size="sm"
                                      isDisabled={updatingOrder === order._id}
                                      onClick={() => updateStatus(order._id, status)}
                                    />
                                  ))}
                                </HStack>
                              </VStack>
                            ) : null}
                          </VStack>
                        </div>
                      </div>
                    );
                  })}
              {isLoadingMore &&
                [...Array(2)].map((_, i) => (
                  <div key={`load-more-mobile-${i}`} style={{ padding: "var(--spacing-4, 16px)" }}>
                    <Skeleton width="100%" height={48} radius={2} index={i} />
                  </div>
                ))}
              {!isLoading &&
                !isLoadingMore &&
                !hasMore &&
                orders.length > 0 && (
                  <div style={{ padding: "var(--spacing-3, 12px)", textAlign: "center" }}>
                    <Text type="supporting" color="secondary">
                      You’ve reached the end of the orders list.
                    </Text>
                  </div>
                )}
            </div>

            {!isLoading && orders.length === 0 && (
              <div style={{ padding: "var(--spacing-6, 24px)" }}>
                <AstryxEmptyCard
                  icon={<Icon icon={Package as IconType} size="lg" />}
                  title="No orders match your filters"
                  description="Try adjusting the status filter or search query"
                  actions={
                    statusFilter ? (
                      <Button
                        label="Clear filter"
                        variant="secondary"
                        size="sm"
                        onClick={() => setStatusFilter("")}
                      />
                    ) : undefined
                  }
                  isCompact
                />
              </div>
            )}
            <div ref={loadMoreRef} className={cn("h-px")} aria-hidden />
          </Card>
        </AstryxAnimatedItem>
      )}

      {/* Tracking modal */}
      <Dialog
        isOpen={Boolean(trackingOpenFor)}
        onOpenChange={(open) => {
          if (!open) setTrackingOpenFor(null);
        }}
        purpose="form"
        width={520}
        padding={0}
      >
        <VStack gap={0}>
          <div style={{ padding: "var(--spacing-4, 16px) var(--spacing-5, 20px)" }}>
            <DialogHeader
              title="Add tracking details"
              subtitle="Customers will see this on their order details page"
              startContent={
                <span
                  aria-hidden
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 36,
                    height: 36,
                    borderRadius: "var(--radius-element, 8px)",
                    backgroundColor: "var(--color-background-muted)",
                    border: "1px solid var(--color-border)",
                    color: "var(--color-text-secondary)",
                    flexShrink: 0,
                  }}
                >
                  <Icon icon={Truck as IconType} size="sm" />
                </span>
              }
              onOpenChange={(open) => {
                if (!open) setTrackingOpenFor(null);
              }}
            />
          </div>
          <Divider />
          <div style={{ padding: "var(--spacing-5, 20px)" }}>
            <VStack gap={4}>
              <TextInput
                label="Courier"
                value={trackingForm.shippingCarrier}
                onChange={(val) => {
                  setTrackingErrors((p) => ({
                    ...p,
                    shippingCarrier: undefined,
                  }));
                  setTrackingForm((p) => ({
                    ...p,
                    shippingCarrier: val,
                  }));
                }}
                placeholder="e.g. Delhivery, BlueDart, FedEx"
                status={
                  trackingErrors.shippingCarrier
                    ? { type: "error", message: trackingErrors.shippingCarrier }
                    : undefined
                }
                width="100%"
              />
              <TextInput
                label="Tracking / AWB number"
                value={trackingForm.trackingNumber}
                onChange={(val) => {
                  setTrackingErrors((p) => ({
                    ...p,
                    trackingNumber: undefined,
                  }));
                  setTrackingForm((p) => ({
                    ...p,
                    trackingNumber: val,
                  }));
                }}
                placeholder="e.g. 1234567890"
                status={
                  trackingErrors.trackingNumber
                    ? { type: "error", message: trackingErrors.trackingNumber }
                    : undefined
                }
                width="100%"
              />
              <TextInput
                label="Tracking URL (optional)"
                type="url"
                value={trackingForm.trackingUrl}
                onChange={(val) => {
                  setTrackingErrors((p) => ({
                    ...p,
                    trackingUrl: undefined,
                  }));
                  setTrackingForm((p) => ({
                    ...p,
                    trackingUrl: val,
                  }));
                }}
                placeholder="https://..."
                status={
                  trackingErrors.trackingUrl
                    ? { type: "error", message: trackingErrors.trackingUrl }
                    : undefined
                }
                width="100%"
              />
              <TextInput
                label="Note (optional)"
                value={trackingForm.note}
                onChange={(val) =>
                  setTrackingForm((p) => ({ ...p, note: val }))
                }
                placeholder="e.g. Dispatched from warehouse"
                width="100%"
              />
            </VStack>
          </div>
          <Divider />
          <div
            style={{
              padding: "var(--spacing-4, 16px) var(--spacing-5, 20px)",
              backgroundColor: "var(--color-background-muted)",
            }}
          >
            <HStack gap={3} hAlign="end">
              <Button
                label="Cancel"
                variant="secondary"
                onClick={() => setTrackingOpenFor(null)}
              />
              <Button
                label="Mark Shipped"
                variant="primary"
                isLoading={updatingOrder === trackingOpenFor}
                onClick={submitShipped}
              />
            </HStack>
          </div>
        </VStack>
      </Dialog>
    </AstryxPageFrame>
  );
}
