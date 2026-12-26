const LABELS: Record<string, string> = {
  pending: "Order placed",
  confirmed: "Order confirmed",
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivery_failed: "Delivery attempt failed",
  rto_initiated: "Returning to studio",
  rto_in_transit: "Returning to studio",
  rto_received: "Returned to studio",
  shipment_lost: "Lost in transit",
  shipment_damaged: "Damaged in transit",
  redispatched: "Order re-dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  return_requested: "Return requested",
  return_approved: "Return approved",
  return_rejected: "Return rejected",
  return_picked_up: "Return picked up",
  return_received: "Return received",
};

export function formatLifecycleStatus(status: string): string {
  return (
    LABELS[status] ||
    status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
}
