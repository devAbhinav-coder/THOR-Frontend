"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
  Download,
  RefreshCw,
  Package,
  Users,
  TrendingDown,
  Search,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
import { Pagination } from "@astryxdesign/core/Pagination";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import toast from "react-hot-toast";

import { adminApi } from "@/lib/api";
import { formatPrice, formatDate } from "@/lib/utils";
import {
  adminReturnChannelLabel,
  RETURN_STATUS_LABELS,
} from "@/lib/orderReturnHelpers";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminErrorState from "@/components/admin/AdminErrorState";
import { AdminAiExplainButton } from "@/components/admin/ai";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxFilterBar,
  AstryxPageFrame,
  AstryxSection,
  AstryxStatCard,
  AstryxStatusBadge,
} from "@/components/admin/astryx";

type ReturnOrder = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  returnStatus?: string | null;
  paymentMethod: string;
  paymentStatus?: string;
  createdAt: string;
  deliveredAt?: string;
  activityAt?: string;
  returnRequest?: {
    reason: string;
    note?: string;
    refundMethod?: string;
    requestedAt?: string;
    requestedBy?: "customer" | "admin";
    requestChannel?: string;
    adminNote?: string;
  };
  refundData?: { amount: number; method: string; processedAt?: string };
  items: { name: string; quantity: number; image: string }[];
  user?: { name: string; email: string; phone?: string };
};

type ReturnsInsights = {
  summary: {
    totalReturnOrders: number;
    requested: number;
    approved: number;
    rejected: number;
    pickedUp?: number;
    received?: number;
    returned: number;
    refundOnly?: number;
    totalRefundedAmount: number;
    refundedOrdersCount: number;
  };
  reasons: { _id: string; count: number }[];
  topProducts: {
    productId: string;
    name: string;
    sku: string;
    returnCount: number;
  }[];
  topCustomers: {
    userId: string;
    name: string;
    email: string;
    returnCount: number;
  }[];
};

const STATUS_TABS = [
  { label: "All", value: "" },
  { label: "Requested", value: "requested" },
  { label: "Approved", value: "approved" },
  { label: "Picked up", value: "picked_up" },
  { label: "Received", value: "received" },
  { label: "Rejected", value: "rejected" },
  { label: "Returned & refunded", value: "returned" },
  { label: "Refund only (no return)", value: "refund_only" },
];

const RETURN_BADGE_VARIANTS: Record<string, BadgeVariant> = {
  requested: "warning",
  approved: "info",
  picked_up: "blue",
  received: "success",
  rejected: "error",
  returned: "info",
  refund_only: "error",
};

/** Rows with no return record are direct refunds (legacy, cancel or in-transit). */
function rowReturnState(o: ReturnOrder): string {
  const rs = o.returnStatus;
  if (!rs || rs === "none") return "refund_only";
  return rs;
}

function rowReturnLabel(o: ReturnOrder): string {
  const s = rowReturnState(o);
  if (s === "refund_only") return "Refund only";
  return RETURN_STATUS_LABELS[s] ?? s.replace(/_/g, " ");
}

function rowSource(o: ReturnOrder): string {
  const rr = o.returnRequest;
  if (!rr?.requestedAt) return "Admin refund";
  if (rr.requestedBy === "admin") {
    const ch = adminReturnChannelLabel(rr.requestChannel);
    return ch ? `Admin · ${ch}` : "Admin";
  }
  return "Customer · app";
}

function rowDate(o: ReturnOrder): string {
  return (
    o.activityAt ||
    o.returnRequest?.requestedAt ||
    o.refundData?.processedAt ||
    o.createdAt
  );
}

function escapeCsvCell(s: string) {
  return `"${String(s).replace(/"/g, '""')}"`;
}

export default function AdminReturnsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filter = { page, status: statusFilter, q: search };

  const {
    data: insights,
    isLoading: insightsLoading,
    isError: insightsError,
    refetch: refetchInsights,
  } = useQuery({
    queryKey: ["admin-returns-insights"],
    queryFn: async () => {
      const res = await adminApi.getReturnsInsights();
      return res.data as ReturnsInsights;
    },
  });

  const {
    data: returnsData,
    isLoading,
    isError: listError,
    refetch: refetchReturns,
  } = useQuery({
    queryKey: ["admin-returns", filter],
    queryFn: async () => {
      try {
        const params: Record<string, string | number> = { page, limit: 20 };
        if (statusFilter) params.status = statusFilter;
        if (search) params.q = search;
        const res = await adminApi.getReturns(params);
        return {
          returns: (res.data.orders as ReturnOrder[]) || [],
          total: res.pagination?.total ?? 0,
        };
      } catch (err) {
        toast.error("Could not load returns list.");
        throw err;
      }
    },
  });

  const returns = returnsData?.returns ?? [];
  const total = returnsData?.total ?? 0;

  const maxReason = useMemo(() => {
    if (!insights?.reasons?.length) return 1;
    return Math.max(...insights.reasons.map((r) => r.count), 1);
  }, [insights]);

  const downloadCsv = async () => {
    setExporting(true);
    try {
      const rows: string[][] = [
        [
          "Order",
          "Customer",
          "Email",
          "Phone",
          "Return status",
          "Order status",
          "Source",
          "Reason",
          "Refund method requested",
          "Refunded amount",
          "Refunded via",
          "Order total",
          "Date",
        ],
      ];
      let p = 1;
      let hasMore = true;
      const limit = 50;
      while (hasMore && p <= 100) {
        const res = await adminApi.getReturns({
          page: p,
          limit,
          status: statusFilter || undefined,
          q: search || undefined,
        });
        const batch = (res.data.orders as ReturnOrder[]) || [];
        const pag = res.pagination;
        for (const o of batch) {
          rows.push([
            o.orderNumber,
            o.user?.name || "",
            o.user?.email || "",
            o.user?.phone || "",
            rowReturnLabel(o),
            o.status,
            rowSource(o),
            o.returnRequest?.reason || "",
            o.returnRequest?.refundMethod?.replace(/_/g, " ") || "",
            o.refundData?.amount ? String(o.refundData.amount) : "",
            o.refundData?.method?.replace(/_/g, " ") || "",
            String(o.total),
            rowDate(o),
          ]);
        }
        hasMore = pag.totalPages > p;
        p += 1;
        if (batch.length === 0) hasMore = false;
      }
      const csv = rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n");
      const blob = new Blob([`\uFEFF${csv}`], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `returns-export-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const handleRefresh = () => {
    void refetchInsights();
    void refetchReturns();
    void queryClient.invalidateQueries({ queryKey: ["admin-returns"] });
  };

  const summary = insights?.summary;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const kpis = [
    {
      label: "Open requests",
      value: insightsLoading ? "…" : String(summary?.requested ?? 0),
      icon: Clock as IconType,
      variant: "warning" as const,
    },
    {
      label: "In progress",
      value: insightsLoading
        ? "…"
        : String(
            (summary?.approved ?? 0) +
              (summary?.pickedUp ?? 0) +
              (summary?.received ?? 0),
          ),
      icon: CheckCircle2 as IconType,
      variant: "success" as const,
    },
    {
      label: "Rejected",
      value: insightsLoading ? "…" : String(summary?.rejected ?? 0),
      icon: XCircle as IconType,
      variant: "default" as const,
    },
    {
      label: "Returned & refunded",
      value: insightsLoading ? "…" : String(summary?.returned ?? 0),
      icon: RotateCcw as IconType,
      variant: "default" as const,
    },
    {
      label: "Refund only",
      value: insightsLoading ? "…" : String(summary?.refundOnly ?? 0),
      icon: TrendingDown as IconType,
      variant: "danger" as const,
    },
    {
      label: "Refunded (₹)",
      value: insightsLoading
        ? "…"
        : formatPrice(summary?.totalRefundedAmount ?? 0),
      icon: TrendingDown as IconType,
      variant: "danger" as const,
    },
    {
      label: "Orders refunded",
      value: insightsLoading ? "…" : String(summary?.refundedOrdersCount ?? 0),
      icon: RotateCcw as IconType,
      variant: "default" as const,
    },
  ];

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Returns & refunds"
        description="Track return requests, reasons, and which products or customers are involved most often. Data below is aggregated from all orders (not just this page)."
        actions={
          <HStack gap={2} wrap="wrap" vAlign="center">
            <AdminAiExplainButton kind="returns" label="AI explain returns" />
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              icon={<Icon icon={RefreshCw as IconType} size="sm" />}
              isLoading={insightsLoading && isLoading}
              onClick={handleRefresh}
            />
            <Button
              label={exporting ? "Exporting…" : "Download CSV"}
              variant="secondary"
              size="sm"
              icon={<Icon icon={Download as IconType} size="sm" />}
              isDisabled={exporting || listError}
              isLoading={exporting}
              onClick={downloadCsv}
            />
            <Button
              label="RTO orders"
              variant="secondary"
              size="sm"
              href="/admin/orders?status=rto"
              as={Link}
            />
            <Button
              label="Refund pending"
              variant="secondary"
              size="sm"
              href="/admin/orders?status=refund_pending"
              as={Link}
            />
            <Button
              label="All orders"
              variant="secondary"
              size="sm"
              href="/admin/orders"
              as={Link}
            />
          </HStack>
        }
      />

      {insightsError && (
        <AdminErrorState
          title="Couldn’t load return insights"
          message="The returns list may still work. Try refresh or check the API."
          onRetry={() => void refetchInsights()}
        />
      )}

      {/* KPIs - from backend aggregates */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map((kpi, idx) => (
          <AstryxStatCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            icon={kpi.icon}
            variant={kpi.variant}
            compact
            index={idx}
          />
        ))}
      </div>

      {/* Insights row */}
      <div className="astryx-grid-asymmetric-2-1">
        <AstryxSection
          title="Return reasons (all time)"
          subtitle="Weighted by number of return requests - same basis as dashboard analytics."
          index={1}
        >
          {!insightsLoading && insights?.reasons?.length ? (
            <VStack gap={3}>
              {insights.reasons.map(({ _id: reason, count }) => (
                <VStack key={reason} gap={1}>
                  <HStack hAlign="between" vAlign="center" gap={2}>
                    <Text
                      type="body"
                      weight="medium"
                      color="primary"
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {reason}
                    </Text>
                    <Text
                      type="body"
                      weight="semibold"
                      color="primary"
                      hasTabularNumbers
                    >
                      {count}
                    </Text>
                  </HStack>
                  <ProgressBar
                    value={Math.round((count / maxReason) * 100)}
                    label={reason}
                    isLabelHidden
                  />
                </VStack>
              ))}
            </VStack>
          ) : (
            <AstryxEmptyCard
              title={
                insightsLoading
                  ? "Loading reasons…"
                  : "No return reason data yet."
              }
              isCompact
            />
          )}
        </AstryxSection>

        <VStack gap={5}>
          <AstryxSection
            title="Products in return orders"
            subtitle="Line items counted - a multi-item order adds multiple rows."
            icon={Package as IconType}
            index={2}
          >
            {!insightsLoading && insights?.topProducts?.length ? (
              <VStack gap={2}>
                {insights.topProducts.slice(0, 8).map((p, i) => (
                  <HStack key={p.productId} hAlign="between" vAlign="start" gap={2}>
                    <Text
                      type="supporting"
                      color="secondary"
                      style={{ width: 20, flexShrink: 0 }}
                    >
                      {i + 1}.
                    </Text>
                    <VStack gap={0} style={{ flex: 1, minWidth: 0 }}>
                      <Text type="body" weight="medium" color="primary">
                        {p.name}
                      </Text>
                      {p.sku ? (
                        <Text type="code" color="secondary">
                          {p.sku}
                        </Text>
                      ) : null}
                    </VStack>
                    <Text
                      type="body"
                      weight="semibold"
                      color="primary"
                      hasTabularNumbers
                    >
                      {p.returnCount}
                    </Text>
                  </HStack>
                ))}
              </VStack>
            ) : (
              <Text type="supporting" color="secondary">
                {insightsLoading ? "Loading…" : "No data yet."}
              </Text>
            )}
          </AstryxSection>

          <AstryxSection
            title="Customers with most returns"
            subtitle="By number of return requests (not order value)."
            icon={Users as IconType}
            index={3}
          >
            {!insightsLoading && insights?.topCustomers?.length ? (
              <VStack gap={2}>
                {insights.topCustomers.slice(0, 8).map((c, i) => (
                  <HStack
                    key={c.userId || i}
                    hAlign="between"
                    vAlign="start"
                    gap={2}
                  >
                    <Text
                      type="supporting"
                      color="secondary"
                      style={{ width: 20, flexShrink: 0 }}
                    >
                      {i + 1}.
                    </Text>
                    <VStack gap={0} style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        type="body"
                        weight="medium"
                        color="primary"
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.name}
                      </Text>
                      <Text
                        type="supporting"
                        color="secondary"
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.email}
                      </Text>
                    </VStack>
                    <Text
                      type="body"
                      weight="semibold"
                      color="primary"
                      hasTabularNumbers
                    >
                      {c.returnCount}
                    </Text>
                  </HStack>
                ))}
              </VStack>
            ) : (
              <Text type="supporting" color="secondary">
                {insightsLoading ? "Loading…" : "No data yet."}
              </Text>
            )}
          </AstryxSection>
        </VStack>
      </div>

      {/* Filter bar */}
      <AstryxFilterBar index={4}>
        <Stack
          direction="horizontal"
          vAlign="center"
          hAlign="between"
          gap={3}
          wrap="wrap"
        >
          <div style={{ flex: "1 1 240px", maxWidth: 340 }}>
            <TextInput
              label="Search order number"
              isLabelHidden
              type="search"
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search order number…"
              startIcon={<Icon icon={Search as IconType} size="sm" />}
              width="100%"
            />
          </div>
          <Text type="supporting" color="secondary" hasTabularNumbers>
            {isLoading
              ? "Loading…"
              : `${total.toLocaleString()} order${total === 1 ? "" : "s"}`}
          </Text>
        </Stack>
      </AstryxFilterBar>

      {/* Status Tabs */}
      <AstryxAnimatedItem index={5}>
        <TabList
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          role="tablist"
          hasDivider
        >
          {STATUS_TABS.map((tab) => (
            <Tab key={tab.value || "all"} value={tab.value} label={tab.label} />
          ))}
        </TabList>
      </AstryxAnimatedItem>

      {listError && !isLoading && (
        <AdminErrorState
          title="Couldn’t load returns"
          onRetry={() => void refetchReturns()}
        />
      )}

      {!listError && (
        <div key={statusFilter || "all"} className="astryx-panel-switch">
          {isLoading ? (
            <Card padding={6} className="astryx-section-card">
              <Text
                type="body"
                color="secondary"
                style={{ textAlign: "center" }}
              >
                Loading returns…
              </Text>
            </Card>
          ) : returns.length === 0 ? (
            <AstryxEmptyCard
              icon={<Icon icon={RotateCcw as IconType} size="lg" />}
              title={
                search
                  ? `No returns or refunds match "${search}".`
                  : "No returns or refunds for this filter."
              }
            />
          ) : (
            <Card padding={0} className="astryx-section-card" style={{ overflow: "hidden" }}>
              {/* Desktop table */}
              <div className="hidden sm:block" style={{ overflowX: "auto" }}>
                <Table
                  hasHover
                  dividers="rows"
                  density="balanced"
                  style={{ minWidth: 920 }}
                >
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Order</TableHeaderCell>
                      <TableHeaderCell>Customer</TableHeaderCell>
                      <TableHeaderCell>Reason</TableHeaderCell>
                      <TableHeaderCell>Refund</TableHeaderCell>
                      <TableHeaderCell>Return</TableHeaderCell>
                      <TableHeaderCell>Total</TableHeaderCell>
                      <TableHeaderCell>Date</TableHeaderCell>
                      <TableHeaderCell />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {returns.map((order) => (
                      <TableRow key={order._id} className="astryx-row-interactive">
                        <TableCell>
                          <VStack gap={1}>
                            <Text type="body" weight="semibold" color="primary">
                              {order.orderNumber}
                            </Text>
                            <div>
                              <AstryxStatusBadge status={order.status} />
                            </div>
                          </VStack>
                        </TableCell>
                        <TableCell>
                          <VStack gap={0.5}>
                            <Text type="body" weight="medium" color="primary">
                              {order.user?.name || "-"}
                            </Text>
                            <Text
                              type="supporting"
                              color="secondary"
                              style={{
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: 200,
                              }}
                            >
                              {order.user?.email || ""}
                            </Text>
                            <div>
                              <Badge variant="neutral" label={rowSource(order)} />
                            </div>
                          </VStack>
                        </TableCell>
                        <TableCell style={{ maxWidth: 220 }}>
                          <VStack gap={0.5}>
                            <Text
                              type="body"
                              color="primary"
                              style={{
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {order.returnRequest?.reason ||
                                (order.refundData?.amount
                                  ? "Refunded without return"
                                  : "-")}
                            </Text>
                            {order.returnRequest?.note ? (
                              <Text
                                type="supporting"
                                color="secondary"
                                style={{
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {order.returnRequest.note}
                              </Text>
                            ) : null}
                          </VStack>
                        </TableCell>
                        <TableCell>
                          {order.refundData?.amount ? (
                            <VStack gap={0.5}>
                              <Text
                                type="body"
                                weight="semibold"
                                color="primary"
                                hasTabularNumbers
                              >
                                {formatPrice(order.refundData.amount)}
                              </Text>
                              <Text
                                type="supporting"
                                color="secondary"
                                style={{ textTransform: "capitalize" }}
                              >
                                {String(order.refundData.method || "").replace(
                                  /_/g,
                                  " ",
                                )}
                              </Text>
                            </VStack>
                          ) : order.returnRequest?.refundMethod ? (
                            <Badge
                              variant="info"
                              label={`Pending · ${order.returnRequest.refundMethod.replace(/_/g, " ")}`}
                            />
                          ) : (
                            <Text type="supporting" color="secondary">
                              -
                            </Text>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              RETURN_BADGE_VARIANTS[rowReturnState(order)] ||
                              "neutral"
                            }
                            label={rowReturnLabel(order)}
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
                          <Text
                            type="supporting"
                            color="secondary"
                            hasTabularNumbers
                          >
                            {formatDate(rowDate(order))}
                          </Text>
                        </TableCell>
                        <TableCell style={{ textAlign: "right" }}>
                          <Button
                            label="Open"
                            variant="ghost"
                            size="sm"
                            endContent={
                              <Icon icon={ChevronRight as IconType} size="xsm" />
                            }
                            href={`/admin/orders/${order._id}`}
                            as={Link}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile cards */}
              <div className="sm:hidden">
                {returns.map((order, idx) => (
                  <div key={order._id}>
                    {idx > 0 ? <Divider /> : null}
                    <Link
                      href={`/admin/orders/${order._id}`}
                      style={{
                        display: "block",
                        padding: "var(--spacing-4, 16px)",
                        textDecoration: "none",
                      }}
                      className="astryx-row-interactive"
                    >
                      <VStack gap={2}>
                        <HStack hAlign="between" vAlign="start" gap={2}>
                          <VStack gap={0.5}>
                            <Text type="body" weight="semibold" color="primary">
                              {order.orderNumber}
                            </Text>
                            <Text type="supporting" color="secondary">
                              {order.user?.name || "-"}
                            </Text>
                          </VStack>
                          <Badge
                            variant={
                              RETURN_BADGE_VARIANTS[rowReturnState(order)] ||
                              "neutral"
                            }
                            label={rowReturnLabel(order)}
                          />
                        </HStack>
                        <Text type="supporting" color="secondary">
                          <Text
                            type="supporting"
                            weight="medium"
                            color="primary"
                            as="span"
                          >
                            Reason:
                          </Text>{" "}
                          {order.returnRequest?.reason ||
                            (order.refundData?.amount
                              ? "Refunded without return"
                              : "-")}
                        </Text>
                        <Text type="supporting" color="secondary">
                          {rowSource(order)}
                          {order.refundData?.amount
                            ? ` · Refunded ${formatPrice(order.refundData.amount)}`
                            : ""}
                        </Text>
                        <HStack hAlign="between" vAlign="center">
                          <Text type="supporting" color="secondary">
                            {formatDate(rowDate(order))}
                          </Text>
                          <Text
                            type="body"
                            weight="semibold"
                            color="primary"
                            hasTabularNumbers
                          >
                            {formatPrice(order.total)}
                          </Text>
                        </HStack>
                      </VStack>
                    </Link>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {total > 20 && !listError && (
        <HStack hAlign="center" vAlign="center" gap={4} wrap="wrap">
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={(nextPage) => setPage(nextPage)}
            variant="compact"
            size="sm"
          />
          <Text type="supporting" color="secondary" hasTabularNumbers>
            Page {page} of {totalPages} · {total.toLocaleString()} total
          </Text>
        </HStack>
      )}
    </AstryxPageFrame>
  );
}
