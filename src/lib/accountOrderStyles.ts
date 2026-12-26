/** Luxury account-area order status labels and badge classes (House of Ani design). */

export const ACTIVE_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
] as const;

export const CANCELLABLE_ORDER_STATUSES = [
  "pending",
  "confirmed",
] as const;

export function getOrderStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "In Transit",
    out_for_delivery: "Out for Delivery",
    delivery_failed: "Delivery Attempt Failed",
    rto_initiated: "Returning to Studio",
    rto_in_transit: "Returning to Studio",
    rto_received: "Returned to Studio",
    shipment_lost: "Lost in Transit",
    shipment_damaged: "Damaged in Transit",
    redispatched: "Re-dispatched",
    delivered: "Delivered",
    cancelled: "Cancelled",
    refunded: "Refunded",
  };
  return labels[status] ?? status;
}

export function getOrderStatusBadgeClass(status: string): string {
  switch (status) {
    case "shipped":
    case "out_for_delivery":
    case "redispatched":
      return "bg-account-secondary-container text-account-on-secondary-container";
    case "delivered":
      return "bg-account-outline-variant/50 text-account-primary backdrop-blur-sm";
    case "processing":
    case "pending":
    case "confirmed":
      return "bg-account-primary text-white";
    case "delivery_failed":
      return "bg-amber-100 text-amber-900";
    case "rto_initiated":
    case "rto_in_transit":
    case "rto_received":
    case "shipment_lost":
    case "shipment_damaged":
    case "cancelled":
    case "refunded":
      return "bg-red-100 text-red-800";
    default:
      return "bg-account-surface-container text-account-on-surface-variant";
  }
}

export function getPrimaryProductName(
  items: { name: string }[],
): string {
  if (!items.length) return "Order";
  if (items.length === 1) return items[0].name;
  return `${items[0].name} +${items.length - 1} more`;
}

export function getProductShopHref(
  product: string | { slug?: string; _id?: string },
): string {
  if (typeof product === "object" && product?.slug) {
    return `/shop/${product.slug}`;
  }
  return "/shop";
}
