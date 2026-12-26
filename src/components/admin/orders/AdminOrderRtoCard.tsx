"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Loader2,
  MessageCircle,
  PackageX,
  RefreshCw,
  RotateCcw,
  Send,
  Truck,
  Undo2,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import type { Order } from "@/types";
import { Button } from "@/components/ui/button";
import { cn, formatDateTime, formatPrice } from "@/lib/utils";
import {
  getActiveDeliveryPhase,
  isOrderInNdr,
  isOrderInRto,
  isOrderLostOrDamaged,
} from "@/lib/orderLifecycle";
import AdminOrderSectionCard, { MicroLabel } from "./AdminOrderSectionCard";

function buildCustomerWhatsAppHref(order: Order, phase: string): string | null {
  const raw =
    order.shippingAddress?.phone ||
    (typeof order.user === "object" ? order.user?.phone : "");
  const digits = String(raw || "").replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) return null;
  const name =
    (typeof order.user === "object" ? order.user?.name : undefined) ||
    order.shippingAddress?.name ||
    "ji";
  const first = name.split(/\s+/)[0] || name;
  const msg =
    phase === "ndr" ?
      `Hi ${first}, regarding your House of Rani order ${order.orderNumber} — Delhivery attempted delivery but could not complete it. Please confirm your availability & address so we can re-attempt before it returns to us.`
    : phase === "rto_received" ?
      `Hi ${first}, your House of Rani order ${order.orderNumber} has returned to our studio. Please let us know if you would like us to re-dispatch it${order.paymentMethod === "razorpay" || order.paymentStatus === "paid" ? " or process your refund" : ""}.`
    : `Hi ${first}, your House of Rani order ${order.orderNumber} is currently marked returning to origin (RTO) by Delhivery. Would you like us to re-dispatch once it reaches our studio?`;
  return `https://wa.me/91${digits}?text=${encodeURIComponent(msg)}`;
}

const RTO_STEPS = [
  { key: "rto_initiated", label: "RTO Initiated" },
  { key: "rto_in_transit", label: "Returning" },
  { key: "rto_received", label: "Received" },
  { key: "resolved", label: "Resolved" },
] as const;

function rtoStepIndex(order: Order, phase: string): number {
  const resolution = order.shipmentLifecycle?.resolution;
  if (
    resolution &&
    resolution !== "none" &&
    (order.status === "cancelled" ||
      order.status === "refunded" ||
      order.status === "processing")
  ) {
    return 3;
  }
  if (phase === "rto_received") return 2;
  if (phase === "rto_in_transit") return 1;
  if (phase === "rto_initiated") return 0;
  return -1;
}

export default function AdminOrderRtoCard({
  order,
  onUpdated,
  onRefresh,
  onProcessRefund,
  onCancelOrder,
}: {
  order: Order;
  onUpdated: (order: Order) => void;
  onRefresh: () => Promise<void>;
  onProcessRefund: () => void;
  onCancelOrder: () => void;
}) {
  const phase = getActiveDeliveryPhase(order);
  const inRto = isOrderInRto(order);
  const inNdr = isOrderInNdr(order);
  const lostOrDamaged = isOrderLostOrDamaged(order);
  const prevShipments = order.shipmentLifecycle?.previousShipments ?? [];
  const hasHistory = prevShipments.length > 0;

  const [condition, setCondition] = useState<"resellable" | "damaged">("resellable");
  const [closeOrder, setCloseOrder] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [showLostBox, setShowLostBox] = useState(false);
  const [lostKind, setLostKind] = useState<"lost" | "damaged">("lost");

  // Only render when there's an exception, RTO state, or archived previous shipment.
  if (!inRto && !inNdr && !lostOrDamaged && !hasHistory) {
    return null;
  }

  const isPrepaid =
    order.paymentMethod === "razorpay" || order.paymentStatus === "paid";
  const canMarkRtoReceived =
    inRto &&
    order.status !== "refunded" &&
    order.status !== "delivered" &&
    !order.shipmentLifecycle?.rtoCondition;
  const canRedispatch =
    (inRto || lostOrDamaged || inNdr) &&
    order.status !== "refunded" &&
    order.status !== "delivered";
  const canMarkLost =
    (inRto || inNdr) &&
    order.status !== "cancelled" &&
    order.status !== "refunded" &&
    order.status !== "delivered";
  const needsRefundAfterRto =
    isPrepaid &&
    order.paymentStatus === "paid" &&
    order.status !== "refunded" &&
    !(order.refundData?.amount && order.refundData.amount > 0);
  const isDelhivery = (order.shippingCarrier || "")
    .toLowerCase()
    .includes("delhivery");
  const canSync =
    isDelhivery &&
    Boolean(order.trackingNumber?.trim()) &&
    order.status !== "cancelled" &&
    order.status !== "refunded";
  const waHref = buildCustomerWhatsAppHref(order, phase);

  const handleSync = async () => {
    setBusy("sync");
    try {
      const res = await adminApi.syncDelhiveryTracking(order._id);
      await onRefresh();
      toast.success(res.data.summary?.trim() || "Tracking synced");
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Sync failed");
    } finally {
      setBusy(null);
    }
  };

  const handleMarkRtoReceived = async () => {
    const summary =
      condition === "resellable" ?
        "Mark RTO parcel as received (RESELLABLE — restores stock)"
      : "Mark RTO parcel as received (DAMAGED — writes off stock, will NOT restock)";
    if (!window.confirm(`${summary}${closeOrder ? " and close order as cancelled" : ""}?\n\nThe customer will be notified.`)) {
      return;
    }
    setBusy("receive");
    try {
      const res = await adminApi.markOrderRtoReceived(order._id, {
        condition,
        note: note.trim() || undefined,
        closeOrder,
        notifyCustomer: true,
      });
      if (res.data.order) onUpdated(res.data.order);
      else await onRefresh();
      setNote("");
      toast.success(
        condition === "resellable" ?
          "RTO received & inventory restored"
        : "RTO received & damaged stock written off",
      );
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Action failed");
    } finally {
      setBusy(null);
    }
  };

  const handleRedispatch = async () => {
    if (
      !window.confirm(
        "Re-dispatch this order?\n\n• Current AWB will be archived\n• Stock will be re-reserved if already released\n• Order moves to Processing so you can create a fresh shipment\n• Customer will be notified",
      )
    ) {
      return;
    }
    setBusy("redispatch");
    try {
      const res = await adminApi.redispatchOrder(order._id, {
        note: note.trim() || undefined,
        notifyCustomer: true,
      });
      if (res.data.order) onUpdated(res.data.order);
      else await onRefresh();
      setNote("");
      toast.success("Order ready for fresh re-dispatch");
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Could not re-dispatch");
    } finally {
      setBusy(null);
    }
  };

  const handleMarkLost = async () => {
    if (
      !window.confirm(
        `Mark parcel as ${lostKind.toUpperCase()} in transit?\n\n• Stock will be written off (NOT restocked)\n• Order will be cancelled\n• ${isPrepaid ? "Prepaid payment remains eligible for refund" : "COD marked not collected"}\n• Customer will be notified`,
      )
    ) {
      return;
    }
    setBusy("lost");
    try {
      const res = await adminApi.markOrderShipmentLost(order._id, {
        kind: lostKind,
        note: note.trim() || undefined,
        notifyCustomer: true,
      });
      if (res.data.order) onUpdated(res.data.order);
      else await onRefresh();
      setShowLostBox(false);
      setNote("");
      toast.success(`Shipment marked ${lostKind}`);
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Failed to update");
    } finally {
      setBusy(null);
    }
  };

  const handleNotifyCustomer = async () => {
    const template =
      phase === "rto_received" ? "rto_received"
      : inRto ? "rto_initiated"
      : lostOrDamaged ? "shipment_lost"
      : "delivery_failed";
    setBusy("notify");
    try {
      await adminApi.resendCustomerOrderEmail(order._id, {
        template,
        sendInApp: true,
        sendWhatsApp: true,
      });
      await onRefresh();
      toast.success("Customer notified (email, in-app & WhatsApp)");
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || "Notify failed");
    } finally {
      setBusy(null);
    }
  };

  // Compact history-only card if exception is already resolved (e.g. re-dispatched)
  if (!inRto && !inNdr && !lostOrDamaged && hasHistory) {
    return (
      <AdminOrderSectionCard
        id='rto'
        icon={Archive}
        tone='sky'
        title='Previous shipments (re-dispatched)'
        description='Earlier AWBs archived before re-dispatch.'
      >
        <ul className='space-y-2'>
          {prevShipments.map((ps, idx) => (
            <li
              key={`${ps.awb || idx}-${ps.archivedAt || idx}`}
              className='rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2'
            >
              <div className='min-w-0'>
                <p className='font-semibold text-gray-900 font-mono'>
                  {ps.carrier || "Courier"} · {ps.awb || "-"}
                </p>
                {ps.reason ? (
                  <p className='text-gray-600 mt-0.5'>{ps.reason}</p>
                ) : null}
              </div>
              {ps.archivedAt ? (
                <span className='text-gray-400 shrink-0'>
                  {formatDateTime(ps.archivedAt)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </AdminOrderSectionCard>
    );
  }

  const stepIdx = rtoStepIndex(order, phase);
  const sl = order.shipmentLifecycle;

  const title =
    lostOrDamaged ?
      phase === "damaged" ? "Parcel damaged in transit" : "Parcel lost in transit"
    : phase === "rto_received" ? "RTO parcel returned to studio"
    : inRto ? "RTO — Returning to origin"
    : `Delivery attempt failed (NDR #${sl?.attempts || 1})`;

  const tone = lostOrDamaged || inRto ? "amber" : "amber";
  const subtitle =
    sl?.reason ||
    order.delhivery?.lastPackageStatus ||
    (inRto ?
      "Courier is returning this shipment to your pickup address."
    : "Delivery attempt was unsuccessful — contact customer to avoid RTO.");

  return (
    <AdminOrderSectionCard
      id='rto'
      icon={inNdr ? AlertTriangle : RotateCcw}
      tone={tone}
      title={title}
      description={subtitle}
      className={
        lostOrDamaged || inRto ?
          "border-red-200/90 ring-1 ring-red-100"
        : "border-amber-200/90 ring-1 ring-amber-100"
      }
      action={
        <div className='flex items-center gap-1.5'>
          {canSync ? (
            <Button
              type='button'
              size='sm'
              variant='outline'
              className='h-8 rounded-lg text-xs gap-1 bg-white'
              loading={busy === "sync"}
              onClick={() => void handleSync()}
            >
              <RefreshCw className='h-3.5 w-3.5' />
              Sync
            </Button>
          ) : null}
          {waHref ? (
            <Button
              asChild
              size='sm'
              variant='outline'
              className='h-8 rounded-lg text-xs gap-1 border-emerald-200 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100'
            >
              <a href={waHref} target='_blank' rel='noreferrer'>
                <MessageCircle className='h-3.5 w-3.5' />
                WhatsApp
              </a>
            </Button>
          ) : null}
        </div>
      }
      bodyClassName='space-y-4'
    >
      {/* Progress stepper for RTO */}
      {inRto ? (
        <div className='grid grid-cols-4 gap-2'>
          {RTO_STEPS.map((st, idx) => {
            const done = idx <= stepIdx;
            const active = idx === stepIdx;
            return (
              <div
                key={st.key}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-center text-xs font-semibold transition-colors",
                  active ?
                    "border-red-300 bg-red-50 text-red-900"
                  : done ?
                    "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                  : "border-gray-200 bg-gray-50 text-gray-400",
                )}
              >
                {st.label}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Payment & stock impact summary */}
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-2.5'>
        <div className='rounded-xl border border-gray-200 bg-gray-50/80 px-3 py-2.5'>
          <MicroLabel>Payment impact</MicroLabel>
          <p className='text-xs font-semibold text-gray-900 mt-1'>
            {isPrepaid ?
              order.paymentStatus === "refunded" ?
                `Refunded (${formatPrice(order.refundData?.amount || order.total)})`
              : `Prepaid ${formatPrice(order.total)} — refund/re-dispatch`
            : "COD — no payment collected"}
          </p>
        </div>
        <div className='rounded-xl border border-gray-200 bg-gray-50/80 px-3 py-2.5'>
          <MicroLabel>Inventory status</MicroLabel>
          <p className='text-xs font-semibold text-gray-900 mt-1'>
            {sl?.rtoCondition === "resellable" ?
              sl.rtoRestocked ? "Restocked (resellable)" : "Resellable checked"
            : sl?.rtoCondition === "damaged" ? "Written off (damaged)"
            : lostOrDamaged ? "Written off (lost/damaged)"
            : "Still reserved until inspected"}
          </p>
        </div>
        <div className='rounded-xl border border-gray-200 bg-gray-50/80 px-3 py-2.5'>
          <MicroLabel>Last updated</MicroLabel>
          <p className='text-xs font-semibold text-gray-900 mt-1'>
            {sl?.lastUpdatedAt || order.delhivery?.lastTrackSyncAt ?
              formatDateTime(sl?.lastUpdatedAt || order.delhivery!.lastTrackSyncAt!)
            : "Pending courier sync"}
          </p>
        </div>
      </div>

      {/* RTO Receive & Inspect form */}
      {canMarkRtoReceived ? (
        <div className='rounded-xl border border-gray-200 bg-white p-4 space-y-3'>
          <div>
            <MicroLabel>Step 1 · Confirm receipt &amp; inspect</MicroLabel>
            <p className='text-xs text-gray-500 mt-0.5'>
              Do not restock blindly — inspect fabric, embroidery &amp; tags first.
            </p>
          </div>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
            <button
              type='button'
              onClick={() => setCondition("resellable")}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-left transition-colors",
                condition === "resellable" ?
                  "border-emerald-400 bg-emerald-50 ring-1 ring-emerald-200"
                : "border-gray-200 hover:bg-gray-50",
              )}
            >
              <p className='text-xs font-semibold text-emerald-900 flex items-center gap-1.5'>
                <CheckCircle2 className='h-3.5 w-3.5' /> Resellable — restock
              </p>
              <p className='text-[11px] text-emerald-800/80 mt-0.5'>
                Atomically adds items back to inventory once.
              </p>
            </button>
            <button
              type='button'
              onClick={() => setCondition("damaged")}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-left transition-colors",
                condition === "damaged" ?
                  "border-red-400 bg-red-50 ring-1 ring-red-200"
                : "border-gray-200 hover:bg-gray-50",
              )}
            >
              <p className='text-xs font-semibold text-red-900 flex items-center gap-1.5'>
                <PackageX className='h-3.5 w-3.5' /> Damaged — write off
              </p>
              <p className='text-[11px] text-red-800/80 mt-0.5'>
                Never restores to sellable stock.
              </p>
            </button>
          </div>

          <input
            type='text'
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder='Optional inspection note (e.g. packaging intact, slight crease, missing tag)'
            className='w-full h-10 px-3 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-300'
          />

          <label className='flex items-center gap-2 text-xs text-gray-700 cursor-pointer'>
            <input
              type='checkbox'
              checked={closeOrder}
              onChange={(e) => setCloseOrder(e.target.checked)}
              className='accent-brand-600'
            />
            Also cancel order now ({isPrepaid ? "keeps payment paid for refund" : "marks COD not collected"})
          </label>

          <Button
            type='button'
            size='sm'
            variant='brand'
            className='rounded-xl gap-1.5 w-full sm:w-auto'
            disabled={busy !== null}
            onClick={() => void handleMarkRtoReceived()}
          >
            {busy === "receive" ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <CheckCircle2 className='h-4 w-4' />
            )}
            Confirm RTO received &amp; notify customer
          </Button>
        </div>
      ) : null}

      {/* Secondary action row */}
      <div className='flex flex-wrap items-center gap-2 pt-1'>
        {needsRefundAfterRto ? (
          <Button
            type='button'
            size='sm'
            className='rounded-xl gap-1.5 bg-red-600 hover:bg-red-700 text-white'
            onClick={onProcessRefund}
          >
            <Undo2 className='h-3.5 w-3.5' />
            Process refund ({formatPrice(order.total)})
          </Button>
        ) : null}

        {canRedispatch ? (
          <Button
            type='button'
            size='sm'
            variant='outline'
            className='rounded-xl gap-1.5'
            disabled={busy !== null}
            onClick={() => void handleRedispatch()}
          >
            {busy === "redispatch" ? (
              <Loader2 className='h-3.5 w-3.5 animate-spin' />
            ) : (
              <Truck className='h-3.5 w-3.5' />
            )}
            Re-dispatch (fresh AWB)
          </Button>
        ) : null}

        <Button
          type='button'
          size='sm'
          variant='outline'
          className='rounded-xl gap-1.5'
          disabled={busy !== null}
          onClick={() => void handleNotifyCustomer()}
        >
          {busy === "notify" ? (
            <Loader2 className='h-3.5 w-3.5 animate-spin' />
          ) : (
            <Send className='h-3.5 w-3.5' />
          )}
          Resend customer alert
        </Button>

        {order.status !== "cancelled" && order.status !== "refunded" ? (
          <Button
            type='button'
            size='sm'
            variant='outline'
            className='rounded-xl gap-1.5 text-red-700 border-red-200 hover:bg-red-50'
            onClick={onCancelOrder}
          >
            Cancel order
          </Button>
        ) : null}

        {canMarkLost ? (
          <button
            type='button'
            onClick={() => setShowLostBox((v) => !v)}
            className='text-xs font-semibold text-gray-500 hover:text-red-700 px-2 py-1 ml-auto'
          >
            Lost / damaged in transit?
          </button>
        ) : null}
      </div>

      {showLostBox ? (
        <div className='rounded-xl border border-red-200 bg-red-50/50 p-3.5 space-y-2.5'>
          <p className='text-xs font-semibold text-red-900'>
            Record transit loss or damage (writes off stock &amp; cancels order)
          </p>
          <div className='flex gap-2'>
            <button
              type='button'
              onClick={() => setLostKind("lost")}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold",
                lostKind === "lost" ?
                  "bg-red-600 text-white border-red-600"
                : "bg-white text-gray-700 border-gray-200",
              )}
            >
              Lost in transit
            </button>
            <button
              type='button'
              onClick={() => setLostKind("damaged")}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold",
                lostKind === "damaged" ?
                  "bg-red-600 text-white border-red-600"
                : "bg-white text-gray-700 border-gray-200",
              )}
            >
              Damaged in transit
            </button>
          </div>
          <input
            type='text'
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder='Courier claim ID / remark (optional)'
            className='w-full h-9 px-3 rounded-lg border border-red-200 text-xs bg-white'
          />
          <div className='flex gap-2'>
            <Button
              type='button'
              size='sm'
              className='rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs'
              disabled={busy !== null}
              onClick={() => void handleMarkLost()}
            >
              Confirm {lostKind}
            </Button>
            <Button
              type='button'
              size='sm'
              variant='ghost'
              className='text-xs'
              onClick={() => setShowLostBox(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {hasHistory ? (
        <div className='pt-3 border-t border-gray-100'>
          <MicroLabel className='mb-1.5'>Previous shipments</MicroLabel>
          <ul className='space-y-1'>
            {prevShipments.map((ps, idx) => (
              <li
                key={`${ps.awb || idx}-${ps.archivedAt || idx}`}
                className='text-xs text-gray-600 flex items-center justify-between gap-2'
              >
                <span className='font-mono'>
                  {ps.carrier || "Courier"} · {ps.awb || "-"}
                </span>
                {ps.archivedAt ? (
                  <span className='text-gray-400'>{formatDateTime(ps.archivedAt)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </AdminOrderSectionCard>
  );
}
