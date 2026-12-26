"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Building2,
  CalendarClock,
  ChevronRight,
  Copy,
  Gift,
  IndianRupee,
  ListChecks,
  MoreHorizontal,
  Package,
  Receipt,
  Store,
  Trash2,
  Truck,
  Undo2,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Banner, type BannerStatus } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";

import { adminApi } from "@/lib/api";
import type { Order, OrderStatus } from "@/types";
import { cn, formatDateTime, formatPrice } from "@/lib/utils";
import {
  getActiveDeliveryPhase,
  getOrderCancellationInfo,
  isOrderInNdr,
  isOrderInRto,
  isOrderLostOrDamaged,
} from "@/lib/orderLifecycle";
import AdminOrderRtoCard from "@/components/admin/orders/AdminOrderRtoCard";
import { getMaxRefundableInr } from "@/lib/orderRefundPolicy";
import { AdminAiExplainButton } from "@/components/admin/ai";
import OrderReviewInvitePanel from "@/components/admin/OrderReviewInvitePanel";
import OrderMarketingAttributionCard from "@/components/admin/orders/OrderMarketingAttributionCard";
import AdminOrderLifecycleTimeline from "@/components/admin/orders/AdminOrderLifecycleTimeline";
import AdminCancelOrderModal from "@/components/admin/orders/AdminCancelOrderModal";
import AdminOrderCustomerCommsPanel from "@/components/admin/orders/AdminOrderCustomerCommsPanel";
import AdminGuestCheckoutPanel, {
  type AdminGuestCheckoutMeta,
} from "@/components/admin/orders/AdminGuestCheckoutPanel";
import AdminDelhiveryAutomationCard from "@/components/admin/orders/AdminDelhiveryAutomationCard";
import AdminOrderItemsCard from "@/components/admin/orders/AdminOrderItemsCard";
import AdminOrderCustomerCard, {
  CustomerSegmentBadge,
  getOrderUser,
  getOrderUserId,
} from "@/components/admin/orders/AdminOrderCustomerCard";
import AdminOrderPaymentCard from "@/components/admin/orders/AdminOrderPaymentCard";
import AdminOrderTrackingCard from "@/components/admin/orders/AdminOrderTrackingCard";
import AdminOrderDocumentsCard, {
  getLinkedTaxInvoiceId,
} from "@/components/admin/orders/AdminOrderDocumentsCard";
import AdminOrderReturnCard from "@/components/admin/orders/AdminOrderReturnCard";
import AdminOrderInitiateReturnCard from "@/components/admin/orders/AdminOrderInitiateReturnCard";
import { getPaymentDisplay } from "@/lib/orderPaymentDisplay";
import AdminOrderActivityLog from "@/components/admin/orders/AdminOrderActivityLog";
import AdminOrderCustomGiftCard from "@/components/admin/orders/AdminOrderCustomGiftCard";
import AdminOrderTrackingModal from "@/components/admin/orders/AdminOrderTrackingModal";
import AdminOrderRefundModal from "@/components/admin/orders/AdminOrderRefundModal";
import AdminOrderMenu, {
  type AdminOrderMenuItem,
} from "@/components/admin/orders/AdminOrderMenu";
import {
  NEXT_STATUS_MAP,
  ORDER_STATUSES,
  ORDER_STATUS_META,
  OrderStatusBadge,
  PaymentStatusBadge,
  orderStatusMeta,
  paymentMethodLabel,
  primaryNextStatus,
} from "@/components/admin/orders/AdminOrderStatusBadge";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxPageFrame,
} from "@/components/admin/astryx";
import AdminOrderDetailLoading from "./loading";

/* ── helpers ─────────────────────────────────────────────────────────── */

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} month${mo === 1 ? "" : "s"} ago`;
  const y = Math.floor(mo / 12);
  return `${y} year${y === 1 ? "" : "s"} ago`;
}

function channelBadge(
  order: Order,
): { label: string; icon: typeof Store; variant: BadgeVariant } | null {
  if (order.productType === "custom")
    return {
      label: "Bespoke gift",
      icon: Gift,
      variant: "info",
    };
  if (order.offlineMeta?.source === "b2b")
    return {
      label: "B2B",
      icon: Building2,
      variant: "success",
    };
  if (order.offlineMeta?.source === "stall")
    return {
      label: "Stall / POS",
      icon: Store,
      variant: "neutral",
    };
  if (order.offlineMeta?.source === "personal_contact")
    return {
      label: "Personal contact",
      icon: UserIcon,
      variant: "neutral",
    };
  return null;
}

const SECTION_LINKS: { id: string; label: string }[] = [
  { id: "items", label: "Items" },
  { id: "fulfillment", label: "Fulfilment" },
  { id: "lifecycle", label: "Lifecycle" },
  { id: "activity", label: "Activity" },
  { id: "customer", label: "Customer" },
  { id: "payment", label: "Payment" },
  { id: "comms", label: "Comms" },
];

/* ── page ────────────────────────────────────────────────────────────── */

export default function AdminOrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const highlightNewB2b = searchParams.get("newB2b") === "1";

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [customerSegment, setCustomerSegment] = useState<string | null>(null);
  const [guestCheckout, setGuestCheckout] =
    useState<AdminGuestCheckoutMeta | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);

  const loadOrder = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setIsLoading(true);
      try {
        const res = await adminApi.getOrderDetails(id);
        setOrder(res.data.order);
        const gc = (res.data as { guestCheckout?: AdminGuestCheckoutMeta })
          .guestCheckout;
        setGuestCheckout(gc ?? null);
      } catch (err: unknown) {
        toast.error(
          (err as { message?: string })?.message || "Failed to load order",
        );
      } finally {
        if (!opts?.silent) setIsLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const userId = order ? getOrderUserId(order) : null;
  useEffect(() => {
    if (!userId) {
      setCustomerSegment(null);
      return;
    }
    let cancelled = false;
    adminApi
      .getUserInsights(userId)
      .then((res) => {
        if (!cancelled) setCustomerSegment(res.data.metrics.userSegment);
      })
      .catch(() => {
        if (!cancelled) setCustomerSegment(null);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const refreshSilent = useCallback(async () => {
    await loadOrder({ silent: true });
  }, [loadOrder]);

  /* ── derived ───────────────────────────────────────────────────── */

  const derived = useMemo(() => {
    if (!order) return null;
    const needsPaidOrderRefund =
      order.paymentStatus === "paid" &&
      order.status === "cancelled" &&
      !(order.refundData?.amount && order.refundData.amount > 0);
    const needsRazorpayRefund =
      needsPaidOrderRefund && order.paymentMethod === "razorpay";
    const needsCodCancelRefund =
      needsPaidOrderRefund && order.paymentMethod === "cod";
    const cancellationInfo =
      order.status === "cancelled" ? getOrderCancellationInfo(order) : undefined;
    const isB2b = order.offlineMeta?.source === "b2b";
    const taxId = getLinkedTaxInvoiceId(order);
    const items = order.items ?? [];
    const qty = items.reduce((s, it) => s + (it.quantity || 0), 0);
    const user = getOrderUser(order);
    const next = primaryNextStatus(order.status);
    const activePhase = getActiveDeliveryPhase(order);
    const inRto = isOrderInRto(order);
    const inNdr = isOrderInNdr(order);
    const lostOrDamaged = isOrderLostOrDamaged(order);
    const needsRtoRefund =
      (inRto || lostOrDamaged) &&
      order.paymentStatus === "paid" &&
      order.status !== "refunded" &&
      !(order.refundData?.amount && order.refundData.amount > 0);
    const returnReceivedAwaitingRefund =
      order.returnStatus === "received" && order.status !== "refunded";
    return {
      needsRazorpayRefund,
      needsCodCancelRefund,
      cancellationInfo,
      isB2b,
      taxId,
      lineCount: items.length,
      qty,
      user,
      next,
      activePhase,
      inRto,
      inNdr,
      lostOrDamaged,
      needsRtoRefund,
      returnReceivedAwaitingRefund,
      maxRefundable: getMaxRefundableInr(order),
      channel: channelBadge(order),
    };
  }, [order]);

  /* ── actions ───────────────────────────────────────────────────── */

  const applyStatus = async (status: OrderStatus) => {
    if (!order) return;
    if (status === order.status) return;
    if (status === "shipped") {
      setTrackingModalOpen(true);
      return;
    }
    if (status === "cancelled") {
      setCancelModalOpen(true);
      return;
    }
    const natural = NEXT_STATUS_MAP[order.status]?.includes(status);
    let confirmOverrideRto = false;
    if (status === "delivered" && isOrderInRto(order)) {
      const ok = window.confirm(
        "WARNING: Delhivery has marked this order as RTO (returning to origin).\n\nOnly mark Delivered if the courier truly recovered and delivered the parcel to the customer.\n\nOverride RTO and mark Delivered?",
      );
      if (!ok) return;
      confirmOverrideRto = true;
    } else if (!natural) {
      const ok = window.confirm(
        `Move this order from "${orderStatusMeta(order.status).label}" to "${ORDER_STATUS_META[status].label}"?\n\nThis is not a normal forward step. The customer may receive a status email.`,
      );
      if (!ok) return;
    }
    setUpdating(true);
    try {
      await adminApi.updateOrderStatus(order._id, {
        status,
        ...(confirmOverrideRto ? { confirmOverrideRto: true } : {}),
      });
      toast.success(`Status updated to ${ORDER_STATUS_META[status].label}`);
      const res = await adminApi.getOrderDetails(order._id);
      setOrder(res.data.order);
    } catch (err: unknown) {
      toast.error(
        (err as { message?: string })?.message || "Failed to update status",
      );
    } finally {
      setUpdating(false);
    }
  };

  const confirmCancel = async (reason: string) => {
    if (!order) return;
    setUpdating(true);
    try {
      await adminApi.updateOrderStatus(order._id, {
        status: "cancelled",
        note: reason,
      });
      toast.success("Order cancelled");
      setCancelModalOpen(false);
      const res = await adminApi.getOrderDetails(order._id);
      setOrder(res.data.order);
    } catch (err: unknown) {
      toast.error(
        (err as { message?: string })?.message || "Failed to cancel order",
      );
    } finally {
      setUpdating(false);
    }
  };

  const deleteOrder = async () => {
    if (!order) return;
    const typed = window.prompt(
      `Permanently delete order ${order.orderNumber}? This cannot be undone.\n\nType DELETE to confirm.`,
    );
    if (typed !== "DELETE") {
      if (typed !== null)
        toast.error("Deletion cancelled - confirmation text did not match.");
      return;
    }
    setDeleting(true);
    try {
      await adminApi.deleteOrder(order._id);
      toast.success("Order deleted");
      router.push("/admin/orders");
    } catch (err: unknown) {
      toast.error(
        (err as { message?: string })?.message || "Failed to delete order",
      );
      setDeleting(false);
    }
  };

  const copyOrderNumber = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      toast.success("Order number copied");
    } catch {
      toast.error("Could not copy");
    }
  };

  /* ── loading / not found ───────────────────────────────────────── */

  if (isLoading) return <AdminOrderDetailLoading />;

  if (!order || !derived) {
    return (
      <AstryxPageFrame>
        <div style={{ maxWidth: 448, marginInline: "auto", width: "100%" }}>
          <AstryxEmptyCard
            icon={<Icon icon={Package as IconType} size="lg" />}
            title="Order not found"
            description="It may have been deleted or the link is wrong."
            actions={
              <Button
                label="Back to orders"
                variant="primary"
                href="/admin/orders"
                as={Link}
              />
            }
          />
        </div>
      </AstryxPageFrame>
    );
  }

  const {
    needsRazorpayRefund,
    needsCodCancelRefund,
    cancellationInfo,
    isB2b,
    taxId,
    lineCount,
    qty,
    user,
    next,
    activePhase,
    inRto,
    inNdr,
    lostOrDamaged,
    needsRtoRefund,
    returnReceivedAwaitingRefund,
    maxRefundable,
    channel,
  } = derived;

  const statusMenu: AdminOrderMenuItem[] = [
    { type: "heading", key: "h", label: "Set status" },
    ...ORDER_STATUSES.map<AdminOrderMenuItem>((s) => {
      const m = ORDER_STATUS_META[s];
      const natural = NEXT_STATUS_MAP[order.status]?.includes(s);
      return {
        key: s,
        label: m.label,
        icon: m.icon,
        active: s === order.status,
        disabled: s === order.status || s === "refunded",
        danger: s === "cancelled",
        hint:
          s === order.status
            ? undefined
            : s === "refunded"
              ? "Use Process refund — status alone is blocked"
              : s === "shipped"
                ? "Opens tracking form"
                : s === "cancelled"
                  ? "Asks for a reason"
                  : natural
                    ? undefined
                    : "Unusual - asks to confirm",
        onSelect: () => void applyStatus(s),
      };
    }),
  ];

  const moreMenu: AdminOrderMenuItem[] = [
    {
      key: "copy",
      label: "Copy order number",
      icon: Copy,
      onSelect: () => void copyOrderNumber(),
    },
    {
      key: "list",
      label: "All orders",
      icon: ListChecks,
      href: "/admin/orders",
    },
    ...(userId
      ? [
          {
            key: "profile",
            label: "Customer profile",
            icon: UserIcon,
            href: `/admin/users?highlight=${encodeURIComponent(userId)}`,
          } as AdminOrderMenuItem,
        ]
      : []),
    { type: "separator", key: "sep1" },
    ...(order.status !== "cancelled" && order.status !== "refunded"
      ? [
          {
            key: "cancel",
            label: "Cancel order",
            icon: Ban,
            danger: true,
            onSelect: () => setCancelModalOpen(true),
          } as AdminOrderMenuItem,
        ]
      : []),
    {
      key: "delete",
      label: "Delete order",
      hint: "Permanent - requires typing DELETE",
      icon: Trash2,
      danger: true,
      disabled: deleting,
      onSelect: () => void deleteOrder(),
    },
  ];

  const ChannelIcon = channel?.icon;

  return (
    <div style={{ minHeight: "100%", paddingBottom: "var(--spacing-10, 40px)" }}>
      {/* ── Command bar ───────────────────────────────────────────── */}
      <div
        className="astryx-sticky-surface astryx-header-reveal"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          backgroundColor: "var(--color-background-surface)",
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        <div
          style={{
            maxWidth: 1440,
            marginInline: "auto",
            paddingInline: "clamp(1rem, 2vw, 2rem)",
          }}
        >
          <div style={{ paddingBlock: "var(--spacing-3, 12px)" }}>
            <Stack
              direction="horizontal"
              vAlign="center"
              hAlign="between"
              gap={4}
              wrap="wrap"
            >
              <HStack gap={3} vAlign="center" style={{ minWidth: 0, flex: "1 1 280px" }}>
                <Button
                  label="Orders"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={ArrowLeft as IconType} size="sm" />}
                  href="/admin/orders"
                  as={Link}
                />
                <span className="hidden sm:inline-flex" style={{ color: "var(--color-text-disabled)" }}>
                  <Icon icon={ChevronRight as IconType} size="sm" />
                </span>
                <VStack gap={1} style={{ minWidth: 0 }}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Heading level={1} color="primary" style={{ lineHeight: 1.15 }}>
                      {order.orderNumber}
                    </Heading>
                    <OrderStatusBadge status={order.status} />
                    {inRto ? (
                      <Badge
                        variant="error"
                        icon={<Icon icon={AlertTriangle as IconType} size="xsm" />}
                        label={
                          activePhase === "rto_received" ? "RTO received"
                          : activePhase === "rto_in_transit" ? "RTO returning"
                          : "RTO initiated"
                        }
                      />
                    ) : inNdr ? (
                      <Badge
                        variant="warning"
                        icon={<Icon icon={AlertTriangle as IconType} size="xsm" />}
                        label={`NDR · attempt #${order.shipmentLifecycle?.attempts || 1}`}
                      />
                    ) : lostOrDamaged ? (
                      <Badge
                        variant="error"
                        label={activePhase === "damaged" ? "Damaged in transit" : "Lost in transit"}
                      />
                    ) : null}
                    <PaymentStatusBadge
                      status={order.paymentStatus}
                      order={order}
                      size="sm"
                    />
                    {channel && ChannelIcon ? (
                      <Badge
                        variant={channel.variant}
                        icon={<Icon icon={ChannelIcon as IconType} size="xsm" />}
                        label={channel.label}
                      />
                    ) : null}
                  </HStack>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Text type="supporting" color="secondary">
                      Placed {formatDateTime(order.createdAt)}
                    </Text>
                    <Text type="supporting" color="disabled">·</Text>
                    <Text type="supporting" color="secondary">
                      {timeAgo(order.createdAt)}
                    </Text>
                    <Text type="supporting" color="disabled">·</Text>
                    <Text type="supporting" color="secondary">
                      {lineCount} line{lineCount === 1 ? "" : "s"}, {qty} pc
                      {qty === 1 ? "" : "s"}
                    </Text>
                    <Text type="supporting" color="disabled">·</Text>
                    <Text
                      type="supporting"
                      color="primary"
                      weight="semibold"
                      hasTabularNumbers
                    >
                      {formatPrice(order.total)}
                    </Text>
                  </HStack>
                </VStack>
              </HStack>

              <HStack gap={2} vAlign="center" wrap="wrap" style={{ flexShrink: 0 }}>
                <AdminAiExplainButton
                  kind="order"
                  orderId={order._id}
                  label="AI explain"
                />
                <OrderReviewInvitePanel
                  orderId={order._id}
                  className="h-9 py-0"
                />
                <AdminOrderMenu
                  trigger={<MoreHorizontal className="h-4 w-4" />}
                  chevron={false}
                  items={moreMenu}
                  triggerClassName="w-9 px-0 justify-center"
                  width="w-64"
                />
                <AdminOrderMenu
                  trigger={
                    <>
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          orderStatusMeta(order.status).dot,
                        )}
                      />
                      Status
                    </>
                  }
                  items={statusMenu}
                  disabled={updating}
                  width="w-64"
                />
                {inRto || lostOrDamaged ? (
                  <Button
                    label={
                      needsRtoRefund ? `Refund ${formatPrice(maxRefundable)}`
                      : "Manage RTO"
                    }
                    variant={needsRtoRefund ? "destructive" : "primary"}
                    size="sm"
                    endContent={<Icon icon={ArrowRight as IconType} size="sm" />}
                    onClick={() => {
                      if (needsRtoRefund) {
                        setRefundModalOpen(true);
                      } else {
                        document
                          .getElementById("rto")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }
                    }}
                  />
                ) : next ? (
                  <Button
                    label={next.label}
                    variant="primary"
                    size="sm"
                    isLoading={updating}
                    endContent={<Icon icon={ArrowRight as IconType} size="sm" />}
                    onClick={() => void applyStatus(next.status)}
                  />
                ) : null}
              </HStack>
            </Stack>
          </div>

          {/* section jump links */}
          <nav
            aria-label="Sections"
            className="hidden lg:flex"
            style={{
              alignItems: "center",
              gap: "var(--spacing-3, 12px)",
              paddingBottom: "var(--spacing-2, 8px)",
              overflowX: "auto",
            }}
          >
            {SECTION_LINKS.map((s) => (
              <AstryxLink key={s.id} href={`#${s.id}`}>
                <Text type="supporting" weight="medium" color="secondary">
                  {s.label}
                </Text>
              </AstryxLink>
            ))}
          </nav>
        </div>
      </div>

      <div
        className="astryx-admin-page"
        style={{ maxWidth: 1440, paddingTop: "var(--spacing-5, 20px)" }}
      >
        <VStack gap={5}>
          {/* ── Alerts ──────────────────────────────────────────────── */}
          {order.paymentStatus === "failed" && order.status !== "cancelled" ? (
            <OrderBanner
              status="error"
              icon={XCircle}
              title="Payment failed"
              description="The customer’s payment did not go through. Do not ship until payment is confirmed or the order is re-placed."
            />
          ) : null}

          {order.status === "cancelled" &&
          order.paymentMethod === "cod" &&
          (order.paymentStatus === "failed" ||
            order.paymentStatus === "pending") ? (
            <OrderBanner
              status="info"
              icon={Ban}
              title="COD cancelled — no collection"
              description={`Cash was not collected for this order. No refund step is needed. Payment shows as: ${getPaymentDisplay(order).label}.`}
            />
          ) : null}

          {cancellationInfo?.reason || cancellationInfo?.initiatedBy ? (
            <OrderBanner
              status={cancellationInfo.initiatedBy === "admin" ? "info" : "warning"}
              icon={Ban}
              title={
                cancellationInfo.initiatedBy === "admin"
                  ? "Cancelled by admin team"
                  : cancellationInfo.initiatedBy === "customer"
                    ? "Cancelled by customer"
                    : "Order cancelled"
              }
              description={
                cancellationInfo.reason ? (
                  <span style={{ whiteSpace: "pre-wrap" }}>
                    {cancellationInfo.reason}
                  </span>
                ) : (
                  "No reason recorded."
                )
              }
            />
          ) : null}

          {needsRazorpayRefund ? (
            <OrderBanner
              status="error"
              icon={IndianRupee}
              title="Refund required - paid online order was cancelled"
              description="Customer paid via Razorpay. Process the refund back to the original payment method in one step."
              endContent={
                <Button
                  label={`Refund ${formatPrice(maxRefundable)}`}
                  variant="destructive"
                  size="sm"
                  icon={<Icon icon={Undo2 as IconType} size="sm" />}
                  onClick={() => setRefundModalOpen(true)}
                />
              }
            />
          ) : null}

          {needsCodCancelRefund ? (
            <OrderBanner
              status="error"
              icon={IndianRupee}
              title="Refund required - COD was collected then order cancelled"
              description="Courier COD was marked paid. Send refund manually (UPI / bank / cash)."
              endContent={
                <Button
                  label={`Refund ${formatPrice(maxRefundable)}`}
                  variant="destructive"
                  size="sm"
                  icon={<Icon icon={Undo2 as IconType} size="sm" />}
                  onClick={() => setRefundModalOpen(true)}
                />
              }
            />
          ) : null}

          {order.returnStatus === "requested" ? (
            <OrderBanner
              status="warning"
              icon={Undo2}
              title="Return requested - needs a decision"
              description={
                order.returnRequest?.reason ||
                "Customer asked to return this order."
              }
              endContent={
                <Button
                  label="Review"
                  variant="secondary"
                  size="sm"
                  href="#return"
                  endContent={<Icon icon={ArrowRight as IconType} size="sm" />}
                />
              }
            />
          ) : null}

          {order.returnStatus === "approved" ||
          order.returnStatus === "picked_up" ? (
            <OrderBanner
              status="warning"
              icon={Undo2}
              title={
                order.returnStatus === "approved"
                  ? "Return approved - arrange pickup"
                  : "Return picked up - mark received when it arrives"
              }
              description="Refund unlocks only after the item is received and inspected at the warehouse."
              endContent={
                <Button
                  label="Next step"
                  variant="secondary"
                  size="sm"
                  href="#return"
                  endContent={<Icon icon={ArrowRight as IconType} size="sm" />}
                />
              }
            />
          ) : null}

          {returnReceivedAwaitingRefund ? (
            <OrderBanner
              status="success"
              icon={Undo2}
              title="Return received - refund pending"
              description={`Eligible amount ${formatPrice(maxRefundable)} (shipping / COD fees retained).`}
              endContent={
                <Button
                  label="Process refund"
                  variant="primary"
                  size="sm"
                  onClick={() => setRefundModalOpen(true)}
                />
              }
            />
          ) : null}

          {inRto || lostOrDamaged ? (
            <OrderBanner
              status="error"
              icon={AlertTriangle}
              title={
                lostOrDamaged ?
                  activePhase === "damaged" ?
                    "Parcel damaged in transit"
                  : "Parcel lost in transit"
                : activePhase === "rto_received" ?
                  "RTO parcel returned to studio — inspection & closure needed"
                : "RTO detected by Delhivery — parcel returning to origin"
              }
              description={
                order.shipmentLifecycle?.reason ||
                (order.paymentMethod === "razorpay" || order.paymentStatus === "paid" ?
                  "This is a prepaid order. Once received back, inspect stock and process refund or re-dispatch."
                : "The parcel is returning to origin. Do NOT mark delivered — inspect on receipt, then close or re-dispatch.")
              }
              endContent={
                <Button
                  label="Manage RTO"
                  variant="secondary"
                  size="sm"
                  href="#rto"
                  endContent={<Icon icon={ArrowRight as IconType} size="sm" />}
                />
              }
            />
          ) : inNdr ? (
            <OrderBanner
              status="warning"
              icon={AlertTriangle}
              title={`Delivery attempt failed (NDR #${order.shipmentLifecycle?.attempts || 1})`}
              description={
                order.shipmentLifecycle?.reason ||
                "Contact the customer right away to confirm address & availability before the parcel turns into RTO."
              }
              endContent={
                <Button
                  label="View details"
                  variant="secondary"
                  size="sm"
                  href="#rto"
                  endContent={<Icon icon={ArrowRight as IconType} size="sm" />}
                />
              }
            />
          ) : null}

          {highlightNewB2b && isB2b && !taxId ? (
            <OrderBanner
              status="success"
              icon={Receipt}
              title="B2B order saved"
              description={
                <span>
                  The GST tax invoice uses its own <b>INV-</b> number, separate
                  from order <b>{order.orderNumber}</b>.
                </span>
              }
              endContent={
                <Button
                  label="Create GST invoice"
                  variant="secondary"
                  size="sm"
                  href="#documents"
                  endContent={<Icon icon={ArrowRight as IconType} size="sm" />}
                />
              }
            />
          ) : null}

          {/* ── Summary strip ───────────────────────────────────────── */}
          <div
            className="astryx-stats-strip-5"
            style={{ gap: "var(--spacing-3, 12px)" }}
          >
            <SummaryStat
              icon={IndianRupee}
              label="Order value"
              value={formatPrice(order.total)}
              sub={paymentMethodLabel(order.paymentMethod)}
              emphasis
              index={0}
            />
            <SummaryStat
              icon={Package}
              label="Items"
              value={`${qty} pc${qty === 1 ? "" : "s"}`}
              sub={`${lineCount} line${lineCount === 1 ? "" : "s"}${order.discount > 0 ? ` · −${formatPrice(order.discount)} off` : ""}`}
              index={1}
            />
            <SummaryStat
              icon={Truck}
              label="Fulfilment"
              value={
                order.offlineMeta?.fulfillment === "offline_handover"
                  ? "Offline handover"
                  : order.trackingNumber
                    ? order.shippingCarrier || "Courier"
                    : "Not shipped"
              }
              sub={
                order.trackingNumber ? (
                  <Text type="code" color="secondary" as="span">
                    {order.trackingNumber}
                  </Text>
                ) : order.delhivery?.shipmentCreatedAt ? (
                  "Delhivery manifest created"
                ) : (
                  orderStatusMeta(order.status).label
                )
              }
              index={2}
            />
            <SummaryStat
              icon={UserIcon}
              label="Customer"
              value={user?.name || order.shippingAddress?.name || "-"}
              sub={
                <HStack gap={1.5} vAlign="center" style={{ minWidth: 0 }}>
                  <CustomerSegmentBadge segment={customerSegment} />
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {user?.email || user?.phone || ""}
                  </span>
                </HStack>
              }
              index={3}
            />
            <SummaryStat
              icon={CalendarClock}
              label="Timing"
              value={
                order.deliveredAt ? `Delivered ${timeAgo(order.deliveredAt)}`
                : lostOrDamaged ?
                  activePhase === "damaged" ? "Damaged in transit" : "Lost in transit"
                : activePhase === "rto_received" ?
                  "Returned to studio"
                : inRto ?
                  "Returning to origin"
                : inNdr ?
                  `NDR attempt #${order.shipmentLifecycle?.attempts || 1}`
                : order.shippedAt ?
                  `Shipped ${timeAgo(order.shippedAt)}`
                : `Placed ${timeAgo(order.createdAt)}`
              }
              sub={
                inRto || lostOrDamaged ?
                  order.shipmentLifecycle?.lastUpdatedAt ?
                    `Updated ${timeAgo(order.shipmentLifecycle.lastUpdatedAt)}`
                  : "ETA suspended (RTO)"
                : inNdr ?
                  "Action needed before RTO"
                : typeof order.delhivery?.estimatedTatDays === "number" &&
                  !order.deliveredAt ?
                    `ETA ~${order.delhivery.estimatedTatDays} days`
                : formatDateTime(
                    order.deliveredAt || order.shippedAt || order.createdAt,
                  )
              }
              index={4}
            />
          </div>

          {/* ── Workspace grid ──────────────────────────────────────── */}
          <div className="astryx-grid-asymmetric-2-1" style={{ alignItems: "start" }}>
            {/* Main column */}
            <VStack gap={5} style={{ minWidth: 0 }}>
              <AdminOrderRtoCard
                order={order}
                onUpdated={setOrder}
                onRefresh={refreshSilent}
                onProcessRefund={() => setRefundModalOpen(true)}
                onCancelOrder={() => setCancelModalOpen(true)}
              />

              <AdminOrderInitiateReturnCard order={order} onUpdated={setOrder} />

              <AdminOrderReturnCard
                order={order}
                onUpdated={setOrder}
                onProcessRefund={() => setRefundModalOpen(true)}
              />

              <AdminOrderItemsCard
                order={order}
                onZoom={setZoomedImage}
                onLineCostSaved={(idx, saved) =>
                  setOrder((prev) => {
                    if (!prev) return prev;
                    const items = [...(prev.items ?? [])];
                    const line = items[idx];
                    if (!line) return prev;
                    items[idx] = { ...line, costAtSale: saved };
                    return { ...prev, items };
                  })
                }
              />

              <AdminOrderCustomGiftCard order={order} />

              {order.offlineMeta?.fulfillment !== "offline_handover" ? (
                <AdminDelhiveryAutomationCard
                  order={order}
                  orderId={id}
                  onRefresh={refreshSilent}
                />
              ) : null}

              <AdminOrderLifecycleTimeline order={order} />

              <AdminOrderActivityLog order={order} />
            </VStack>

            {/* Sidebar */}
            <aside style={{ minWidth: 0 }}>
              <VStack gap={5}>
                <AdminOrderCustomerCard
                  order={order}
                  customerSegment={customerSegment}
                />

                {guestCheckout ? (
                  <AdminGuestCheckoutPanel
                    meta={guestCheckout}
                    onUpdated={refreshSilent}
                  />
                ) : null}

                <AdminOrderPaymentCard
                  order={order}
                  refundCtaVisible={
                    needsRazorpayRefund ||
                    needsCodCancelRefund ||
                    returnReceivedAwaitingRefund
                  }
                  onProcessRefund={() => setRefundModalOpen(true)}
                />

                <AdminOrderTrackingCard
                  order={order}
                  onEdit={() => setTrackingModalOpen(true)}
                />

                <AdminOrderDocumentsCard order={order} onOrderUpdated={setOrder} />

                <AdminOrderCustomerCommsPanel
                  order={order}
                  customerSegment={customerSegment}
                  onRefresh={refreshSilent}
                />

                <OrderMarketingAttributionCard
                  attribution={order.marketingAttribution}
                />
              </VStack>
            </aside>
          </div>
        </VStack>
      </div>

      {/* ── Overlays ────────────────────────────────────────────────── */}
      <Dialog
        isOpen={Boolean(zoomedImage)}
        onOpenChange={(open) => {
          if (!open) setZoomedImage(null);
        }}
        purpose="info"
        width={900}
        padding={0}
      >
        <VStack gap={0}>
          <div style={{ padding: "var(--spacing-3, 12px) var(--spacing-4, 16px)" }}>
            <DialogHeader
              title="Zoomed product"
              onOpenChange={(open) => {
                if (!open) setZoomedImage(null);
              }}
            />
          </div>
          <Divider />
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "70vh",
              backgroundColor: "var(--color-background-muted)",
            }}
          >
            {zoomedImage ? (
              <Image
                src={zoomedImage}
                alt="Zoomed product"
                fill
                style={{ objectFit: "contain" }}
              />
            ) : null}
          </div>
        </VStack>
      </Dialog>

      {cancelModalOpen ? (
        <AdminCancelOrderModal
          order={order}
          open={cancelModalOpen}
          isSubmitting={updating}
          onClose={() => {
            if (!updating) setCancelModalOpen(false);
          }}
          onConfirm={(reason) => void confirmCancel(reason)}
        />
      ) : null}

      <AdminOrderTrackingModal
        order={order}
        open={trackingModalOpen}
        onClose={() => setTrackingModalOpen(false)}
        onSaved={setOrder}
      />

      <AdminOrderRefundModal
        order={order}
        open={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        onRefunded={setOrder}
      />
    </div>
  );
}

/* ── local presentational pieces ─────────────────────────────────────── */

function SummaryStat({
  icon: IconComp,
  label,
  value,
  sub,
  emphasis,
  index,
}: {
  icon: typeof Package;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  emphasis?: boolean;
  index: number;
}) {
  return (
    <AstryxAnimatedItem index={index}>
      <Card
        padding={4}
        className={cn(
          "astryx-interactive-card",
          emphasis && "astryx-spotlight-card",
        )}
        style={{ height: "100%", minWidth: 0 }}
      >
        <HStack gap={3} vAlign="start" style={{ minWidth: 0 }}>
          <span
            className="astryx-card-icon"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 34,
              height: 34,
              borderRadius: "var(--radius-element, 8px)",
              backgroundColor: "var(--color-background-muted)",
              border: "1px solid var(--color-border)",
              color: emphasis
                ? "var(--color-text-primary)"
                : "var(--color-text-secondary)",
              flexShrink: 0,
            }}
          >
            <Icon icon={IconComp as IconType} size="sm" />
          </span>
          <VStack gap={0.5} style={{ minWidth: 0, flex: 1 }}>
            <Text type="supporting" weight="medium" color="secondary">
              {label}
            </Text>
            <Text
              type="body"
              weight="semibold"
              color="primary"
              hasTabularNumbers
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {value}
            </Text>
            {sub ? (
              <Text
                type="supporting"
                color="secondary"
                as="div"
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {sub}
              </Text>
            ) : null}
          </VStack>
        </HStack>
      </Card>
    </AstryxAnimatedItem>
  );
}

function OrderBanner({
  status,
  icon: IconComp,
  title,
  description,
  endContent,
}: {
  status: BannerStatus;
  icon: typeof Package;
  title: React.ReactNode;
  description?: React.ReactNode;
  endContent?: React.ReactNode;
}) {
  return (
    <AstryxAnimatedItem index={0}>
      <Banner
        status={status}
        container="card"
        icon={<Icon icon={IconComp as IconType} size="sm" />}
        title={title}
        description={description}
        endContent={endContent}
        role="status"
      />
    </AstryxAnimatedItem>
  );
}
