"use client";

import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
  PackageX,
  RefreshCw,
  RotateCcw,
  Truck,
  Undo2,
  Wallet,
  XCircle,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import type { Order, OrderStatus, PaymentStatus } from "@/types";
import { getPaymentDisplay } from "@/lib/orderPaymentDisplay";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

/** Natural forward transitions (same as orders list). Admin can still override via menu. */
export const NEXT_STATUS_MAP: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled", "refunded"],
  delivered: ["refunded"],
  cancelled: ["refunded"],
  refunded: [],
};

export type StatusMeta = {
  label: string;
  icon: LucideIcon;
  badgeVariant: BadgeVariant;
  /** solid pill (kept for backwards compatibility) */
  pill: string;
  /** dot colour */
  dot: string;
  /** soft tile background */
  soft: string;
};

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending: {
    label: "Pending",
    icon: Clock,
    badgeVariant: "warning",
    pill: "bg-amber-100 text-amber-900 ring-amber-200",
    dot: "bg-amber-500",
    soft: "bg-amber-50 text-amber-900",
  },
  confirmed: {
    label: "Confirmed",
    icon: CheckCircle2,
    badgeVariant: "info",
    pill: "bg-sky-100 text-sky-900 ring-sky-200",
    dot: "bg-sky-500",
    soft: "bg-sky-50 text-sky-900",
  },
  processing: {
    label: "Processing",
    icon: Package,
    badgeVariant: "purple",
    pill: "bg-violet-100 text-violet-900 ring-violet-200",
    dot: "bg-violet-500",
    soft: "bg-violet-50 text-violet-900",
  },
  shipped: {
    label: "Shipped",
    icon: Truck,
    badgeVariant: "blue",
    pill: "bg-indigo-100 text-indigo-900 ring-indigo-200",
    dot: "bg-indigo-500",
    soft: "bg-indigo-50 text-indigo-900",
  },
  delivered: {
    label: "Delivered",
    icon: PackageCheck,
    badgeVariant: "success",
    pill: "bg-emerald-100 text-emerald-900 ring-emerald-200",
    dot: "bg-emerald-500",
    soft: "bg-emerald-50 text-emerald-900",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-500",
    soft: "bg-red-50 text-red-900",
  },
  refunded: {
    label: "Refunded",
    icon: Undo2,
    badgeVariant: "neutral",
    pill: "bg-gray-200 text-gray-800 ring-gray-300",
    dot: "bg-gray-500",
    soft: "bg-gray-100 text-gray-800",
  },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, StatusMeta> = {
  pending: {
    label: "Payment pending",
    icon: Clock,
    badgeVariant: "warning",
    pill: "bg-amber-100 text-amber-900 ring-amber-200",
    dot: "bg-amber-500",
    soft: "bg-amber-50 text-amber-900",
  },
  paid: {
    label: "Paid",
    icon: Wallet,
    badgeVariant: "success",
    pill: "bg-emerald-100 text-emerald-900 ring-emerald-200",
    dot: "bg-emerald-500",
    soft: "bg-emerald-50 text-emerald-900",
  },
  failed: {
    label: "Payment failed",
    icon: AlertCircle,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-500",
    soft: "bg-red-50 text-red-900",
  },
  refunded: {
    label: "Refunded",
    icon: RefreshCw,
    badgeVariant: "neutral",
    pill: "bg-gray-200 text-gray-800 ring-gray-300",
    dot: "bg-gray-500",
    soft: "bg-gray-100 text-gray-800",
  },
};

const EXTRA_LIFECYCLE_META: Record<string, StatusMeta> = {
  out_for_delivery: {
    label: "Out for delivery",
    icon: Truck,
    badgeVariant: "blue",
    pill: "bg-sky-100 text-sky-900 ring-sky-200",
    dot: "bg-sky-500",
    soft: "bg-sky-50 text-sky-900",
  },
  delivery_failed: {
    label: "Delivery failed (NDR)",
    icon: AlertTriangle,
    badgeVariant: "warning",
    pill: "bg-amber-100 text-amber-900 ring-amber-200",
    dot: "bg-amber-500",
    soft: "bg-amber-50 text-amber-900",
  },
  rto_initiated: {
    label: "RTO initiated",
    icon: RotateCcw,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-500",
    soft: "bg-red-50 text-red-900",
  },
  rto_in_transit: {
    label: "RTO in transit",
    icon: RotateCcw,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-500",
    soft: "bg-red-50 text-red-900",
  },
  rto_received: {
    label: "RTO received",
    icon: PackageX,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-600",
    soft: "bg-red-50 text-red-900",
  },
  shipment_lost: {
    label: "Lost in transit",
    icon: PackageX,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-600",
    soft: "bg-red-50 text-red-900",
  },
  shipment_damaged: {
    label: "Damaged in transit",
    icon: PackageX,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-600",
    soft: "bg-red-50 text-red-900",
  },
  redispatched: {
    label: "Re-dispatched",
    icon: RefreshCw,
    badgeVariant: "purple",
    pill: "bg-violet-100 text-violet-900 ring-violet-200",
    dot: "bg-violet-500",
    soft: "bg-violet-50 text-violet-900",
  },
  return_requested: {
    label: "Return requested",
    icon: RotateCcw,
    badgeVariant: "warning",
    pill: "bg-amber-100 text-amber-900 ring-amber-200",
    dot: "bg-amber-500",
    soft: "bg-amber-50 text-amber-900",
  },
  return_approved: {
    label: "Return approved",
    icon: CheckCircle2,
    badgeVariant: "info",
    pill: "bg-sky-100 text-sky-900 ring-sky-200",
    dot: "bg-sky-500",
    soft: "bg-sky-50 text-sky-900",
  },
  return_rejected: {
    label: "Return rejected",
    icon: XCircle,
    badgeVariant: "error",
    pill: "bg-red-100 text-red-900 ring-red-200",
    dot: "bg-red-500",
    soft: "bg-red-50 text-red-900",
  },
  return_picked_up: {
    label: "Return picked up",
    icon: Truck,
    badgeVariant: "blue",
    pill: "bg-indigo-100 text-indigo-900 ring-indigo-200",
    dot: "bg-indigo-500",
    soft: "bg-indigo-50 text-indigo-900",
  },
  return_received: {
    label: "Return received",
    icon: PackageCheck,
    badgeVariant: "success",
    pill: "bg-emerald-100 text-emerald-900 ring-emerald-200",
    dot: "bg-emerald-500",
    soft: "bg-emerald-50 text-emerald-900",
  },
};

export function orderStatusMeta(status: string): StatusMeta {
  return (
    ORDER_STATUS_META[status as OrderStatus] ??
    EXTRA_LIFECYCLE_META[status] ?? {
      label: status.replace(/_/g, " "),
      icon: Clock,
      badgeVariant: "neutral",
      pill: "bg-gray-100 text-gray-800 ring-gray-200",
      dot: "bg-gray-400",
      soft: "bg-gray-50 text-gray-800",
    }
  );
}

export function paymentMethodLabel(pm: Order["paymentMethod"]): string {
  switch (pm) {
    case "razorpay":
      return "Razorpay";
    case "cod":
      return "Cash on delivery";
    case "offline_upi":
      return "Offline · UPI";
    case "offline_cash":
      return "Offline · cash";
    default:
      return String(pm);
  }
}

/** The single most useful forward action for this order status (excluding cancel). */
export function primaryNextStatus(status: OrderStatus): {
  status: OrderStatus;
  label: string;
} | null {
  switch (status) {
    case "pending":
      return { status: "confirmed", label: "Confirm order" };
    case "confirmed":
      return { status: "processing", label: "Start processing" };
    case "processing":
      return { status: "shipped", label: "Mark shipped" };
    case "shipped":
      return { status: "delivered", label: "Mark delivered" };
    default:
      return null;
  }
}

type BadgeSize = "sm" | "md" | "lg";

export function OrderStatusBadge({
  status,
  className,
}: {
  status: string;
  size?: BadgeSize;
  className?: string;
}) {
  const m = orderStatusMeta(status);
  return (
    <Badge
      variant={m.badgeVariant}
      className={className}
      icon={<Icon icon={m.icon as IconType} size="xsm" />}
      label={m.label}
    />
  );
}

export function PaymentStatusBadge({
  status,
  order,
  className,
}: {
  status: PaymentStatus;
  /** When set, labels reflect cancelled COD / context-aware copy */
  order?: Pick<Order, "paymentStatus" | "paymentMethod" | "status">;
  size?: BadgeSize;
  className?: string;
}) {
  const display = order
    ? getPaymentDisplay(order)
    : { status, label: PAYMENT_STATUS_META[status]?.label ?? status };
  const m = PAYMENT_STATUS_META[display.status] ?? PAYMENT_STATUS_META.pending;
  return (
    <Badge
      variant={m.badgeVariant}
      className={className}
      icon={<Icon icon={m.icon as IconType} size="xsm" />}
      label={display.label}
    />
  );
}
