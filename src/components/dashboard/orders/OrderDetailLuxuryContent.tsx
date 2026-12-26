"use client";

import OrderLineThumbnail from "@/components/orders/OrderLineThumbnail";
import { isUsableOrderLineImage } from "@/lib/offlineOrder";
import Link from "next/link";
import { ChevronRight, Shield, Star, Award, AlertCircle } from "lucide-react";
import { Order, OrderItem } from "@/types";
import { formatPrice, cn } from "@/lib/utils";
import {
  getOrderStatusLabel,
  getOrderStatusBadgeClass,
} from "@/lib/accountOrderStyles";
import {
  buildTrackingTimeline,
  getExpectedDeliveryLabel,
  maskPhone,
  paymentMethodLabel,
} from "./orderDetailHelpers";
import OrderTrackingTimeline from "./OrderTrackingTimeline";
import { InlineStars, OrderReviewForm } from "./OrderItemReviewBlock";
import {
  getActiveDeliveryPhase,
  getOrderCancellationInfo,
  isOrderInNdr,
  isOrderInRto,
  isOrderLostOrDamaged,
} from "@/lib/orderLifecycle";
import { isOrderInvoiceAvailable } from "@/lib/orderInvoiceHelpers";
import { getPaymentDisplay } from "@/lib/orderPaymentDisplay";

const SUPPORT_EMAIL = "support@thehouseofrani.com";

type ReviewFormState = { rating: number; title: string; comment: string };

type Props = {
  order: Order;
  trackingHref: string | null;
  isDelivered: boolean;
  isCancelledOrRefunded: boolean;
  canCancel: boolean;
  isCancelling: boolean;
  cancelLocked: boolean;
  isReturnEligible: boolean;
  onCancel: () => void;
  onOpenReturn: () => void;
  returnBanner: React.ReactNode;
  customGiftSection: React.ReactNode;
  reviewEligibility: Record<
    string,
    { canReview: boolean; hasReviewed: boolean; orderId: string | null }
  >;
  reviewedItems: Set<string>;
  reviewedRatings: Record<string, number>;
  openReviewFor: string | null;
  reviewForms: Record<string, ReviewFormState>;
  reviewImagePreviews: Record<string, string[]>;
  submittingFor: string | null;
  msgTemplate: { heading: string; sub: string };
  onOpenReview: (productId: string, rating: number) => void;
  onCloseReview: (productId: string) => void;
  onUpdateReview: (
    productId: string,
    field: keyof ReviewFormState,
    value: string | number,
  ) => void;
  onReviewImagesChange: (
    productId: string,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => void;
  onRemoveReviewImage: (productId: string, index: number) => void;
  onSubmitReview: (e: React.FormEvent, productId: string) => void;
};

export default function OrderDetailLuxuryContent({
  order,
  trackingHref,
  isDelivered,
  isCancelledOrRefunded,
  canCancel,
  isCancelling,
  cancelLocked,
  isReturnEligible,
  onCancel,
  onOpenReturn,
  returnBanner,
  customGiftSection,
  reviewEligibility,
  reviewedItems,
  reviewedRatings,
  openReviewFor,
  reviewForms,
  reviewImagePreviews,
  submittingFor,
  msgTemplate,
  onOpenReview,
  onCloseReview,
  onUpdateReview,
  onReviewImagesChange,
  onRemoveReviewImage,
  onSubmitReview,
}: Props) {
  const trackingEvents = buildTrackingTimeline(order);
  const expectedDelivery = getExpectedDeliveryLabel(order);
  const activePhase = getActiveDeliveryPhase(order);
  const inRto = isOrderInRto(order);
  const inNdr = isOrderInNdr(order);
  const lostOrDamaged = isOrderLostOrDamaged(order);
  const isPrepaid =
    order.paymentMethod === "razorpay" || order.paymentStatus === "paid";
  const displayBadgeStatus =
    lostOrDamaged ?
      activePhase === "damaged" ? "shipment_damaged" : "shipment_lost"
    : inRto ? activePhase
    : inNdr ? "delivery_failed"
    : activePhase === "out_for_delivery" && order.status === "shipped" ?
      "out_for_delivery"
    : order.status;
  const hasReturn = Boolean(order.returnStatus && order.returnStatus !== "none");
  const showTracking =
    (!isCancelledOrRefunded || hasReturn || inRto || lostOrDamaged) &&
    trackingEvents.length > 0;
  const showClosedNotice = isCancelledOrRefunded && !hasReturn;
  const cancellationInfo =
    order.status === "cancelled" ? getOrderCancellationInfo(order) : undefined;
  const timelineTitle =
    hasReturn ? "Order & return timeline"
    : order.status === "shipped" || order.status === "delivered" ?
      "Live tracking"
    : "Order timeline";
  const canShowInvoice = isOrderInvoiceAvailable(order);

  const hasReviewableItem =
    isDelivered &&
    order.items.some((item) => {
      const productId =
        typeof item.product === "string" ? item.product : item.product._id;
      const e = reviewEligibility[productId];
      return e?.canReview && !reviewedItems.has(productId) && !e.hasReviewed;
    });

  return (
    <div className='flex flex-col gap-account-stack-lg pb-8'>
      {/* Breadcrumb + header */}
      <header>
        <nav className='flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-account-outline mb-4'>
          <Link
            href='/dashboard/orders'
            className='hover:text-account-secondary transition-colors'
          >
            Orders
          </Link>
          <ChevronRight className='h-3.5 w-3.5' />
          <span className='text-account-on-surface-variant'>
            #{order.orderNumber}
          </span>
        </nav>

        <div className='flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6'>
          <div>
            <h1 className='font-serif text-3xl md:text-4xl text-account-primary'>
              Order #{order.orderNumber} Details
            </h1>
            <div className='flex flex-wrap items-center gap-3 mt-4'>
              <span
                className={cn(
                  "px-3 py-1 text-[11px] font-semibold uppercase tracking-widest",
                  getOrderStatusBadgeClass(displayBadgeStatus),
                )}
              >
                {getOrderStatusLabel(displayBadgeStatus)}
              </span>
              {expectedDelivery && (
                <span className='text-sm text-account-on-surface-variant italic'>
                  {expectedDelivery}
                </span>
              )}
            </div>
          </div>

          <div className='flex flex-wrap gap-3 shrink-0'>
            {hasReviewableItem && (
              <a
                href='#review-section'
                className='inline-flex items-center gap-2 border border-account-secondary text-account-secondary px-5 py-3 text-[11px] font-semibold uppercase tracking-widest hover:bg-account-secondary-container/20 transition-colors'
              >
                <Star className='h-4 w-4' />
                Write Review
              </a>
            )}
            {canShowInvoice && (
              <Link
                href={`/dashboard/orders/${encodeURIComponent(order._id)}/invoice`}
                className='border border-account-primary text-account-primary px-5 py-3 text-[11px] font-semibold uppercase tracking-widest hover:bg-account-surface-container transition-colors'
              >
                Download Invoice
              </Link>
            )}
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=Order%20${encodeURIComponent(order.orderNumber)}`}
              className='bg-account-primary text-white px-5 py-3 text-[11px] font-semibold uppercase tracking-widest hover:opacity-90 transition-opacity'
            >
              Contact Concierge
            </a>
          </div>
        </div>

        {(canCancel || isReturnEligible) && (
          <div className='flex flex-wrap gap-3 mt-4'>
            {canCancel && (
              <button
                type='button'
                onClick={onCancel}
                disabled={isCancelling || cancelLocked}
                className='text-[11px] font-semibold uppercase tracking-widest text-red-600 border border-red-300 px-4 py-2 hover:bg-red-50 disabled:opacity-50'
              >
                {isCancelling ? "Cancelling…" : "Cancel Order"}
              </button>
            )}
            {isReturnEligible && (
              <button
                type='button'
                onClick={onOpenReturn}
                className='text-[11px] font-semibold uppercase tracking-widest text-account-secondary border border-account-secondary px-4 py-2 hover:bg-account-secondary-container/20'
              >
                Request Return
              </button>
            )}
          </div>
        )}
      </header>

      {returnBanner}

      {inRto && !showClosedNotice && (
        <div className='bg-red-50 border border-red-200 p-4 flex gap-3 text-sm text-red-900'>
          <AlertCircle className='h-5 w-5 shrink-0 mt-0.5 text-red-700' />
          <div>
            <p className='font-semibold'>
              {activePhase === "rto_received" ?
                "Your order has returned to our studio"
              : "Your parcel is returning to our studio"}
            </p>
            {order.deliveryStatus?.reason && (
              <p className='mt-1 text-red-900/90'>
                Reason: {order.deliveryStatus.reason}
              </p>
            )}
            <p className='mt-1.5 text-red-900/90'>
              {isPrepaid ?
                order.paymentStatus === "refunded" ?
                  "Your refund has already been processed."
                : "Since you paid online, our team will contact you to arrange a full refund or a fresh re-dispatch once the parcel is received."
              : "Since this was a Cash on Delivery order, no payment has been collected."}
            </p>
            <p className='mt-2'>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Order%20${encodeURIComponent(order.orderNumber)}%20-%20Re-dispatch`}
                className='underline font-semibold'
              >
                Contact concierge to re-dispatch or get help
              </a>
            </p>
          </div>
        </div>
      )}

      {lostOrDamaged && !showClosedNotice && (
        <div className='bg-red-50 border border-red-200 p-4 flex gap-3 text-sm text-red-900'>
          <AlertCircle className='h-5 w-5 shrink-0 mt-0.5 text-red-700' />
          <div>
            <p className='font-semibold'>
              {activePhase === "damaged" ?
                "We're sorry — your parcel was damaged in transit"
              : "We're sorry — your parcel was lost in transit"}
            </p>
            <p className='mt-1.5 text-red-900/90'>
              {isPrepaid ?
                "Our team is arranging a full refund to your original payment method. Reach out if you'd prefer a replacement."
              : "No payment was collected for this Cash on Delivery order. Please contact us if you'd like us to re-dispatch a fresh piece."}
            </p>
          </div>
        </div>
      )}

      {inNdr && !showClosedNotice && (
        <div className='bg-amber-50 border border-amber-200 p-4 flex gap-3 text-sm text-amber-950'>
          <AlertCircle className='h-5 w-5 shrink-0 mt-0.5 text-amber-700' />
          <div>
            <p className='font-semibold'>
              Delivery attempt unsuccessful
              {order.deliveryStatus?.attempts && order.deliveryStatus.attempts > 1 ?
                ` (Attempt #${order.deliveryStatus.attempts})`
              : ""}
            </p>
            {order.deliveryStatus?.reason && (
              <p className='mt-1 text-amber-900'>{order.deliveryStatus.reason}</p>
            )}
            <p className='mt-1.5 text-amber-900'>
              Please keep your phone reachable so the courier can re-attempt delivery before the parcel returns to our studio.
            </p>
            <p className='mt-2'>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Delivery%20Help%20-%20Order%20${encodeURIComponent(order.orderNumber)}`}
                className='underline font-semibold'
              >
                Confirm address / contact concierge
              </a>
            </p>
          </div>
        </div>
      )}

      {showClosedNotice && (
        <div className='bg-red-50 border border-red-200 p-4 flex gap-3 text-sm text-red-800'>
          <AlertCircle className='h-5 w-5 shrink-0 mt-0.5' />
          <div>
            <p className='font-medium capitalize'>This order has been {order.status}.</p>
            {cancellationInfo?.reason && (
              <p className='mt-1 text-red-900/90'>
                <span className='font-semibold'>
                  {cancellationInfo.initiatedBy === "admin" ?
                    "Note from our team:"
                  : cancellationInfo.initiatedBy === "customer" ?
                    "Your reason:"
                  : "Reason:"}
                </span>{" "}
                {cancellationInfo.reason}
              </p>
            )}
            {order.status === "cancelled" &&
              cancellationInfo?.initiatedBy === "admin" &&
              !cancellationInfo.reason && (
                <p className='mt-1 text-red-900/90'>
                  This order was cancelled by our team. Contact concierge if you
                  have questions.
                </p>
              )}
            <p className='mt-2 text-red-800/90'>
              Questions?{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Order%20${encodeURIComponent(order.orderNumber)}`}
                className='underline font-semibold'
              >
                Contact concierge
              </a>
            </p>
          </div>
        </div>
      )}

      <div className='grid grid-cols-1 lg:grid-cols-12 gap-account-gutter'>
        {/* Left column */}
        <div className='lg:col-span-8 flex flex-col gap-account-gutter'>
          {/* Items */}
          <section
            id='review-section'
            className='bg-account-surface-container-lowest border border-account-outline-variant/30 p-6 md:p-8'
          >
            <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-account-on-surface-variant mb-6'>
              Item Details
            </p>
            <div className='space-y-8'>
              {order.items.map((item: OrderItem, i: number) => {
                const productId =
                  typeof item.product === "string" ?
                    item.product
                  : item.product._id;
                const productSlug =
                  typeof item.product === "object" ?
                    item.product.slug
                  : undefined;
                const eligibility = reviewEligibility[productId];
                const alreadyReviewed =
                  reviewedItems.has(productId) ||
                  (eligibility?.hasReviewed ?? false);
                const canReview = !!(
                  eligibility?.canReview && !reviewedItems.has(productId)
                );
                const isReviewOpen = openReviewFor === productId;
                const formData = reviewForms[productId] || {
                  rating: 5,
                  title: "",
                  comment: "",
                };
                const variantParts = [
                  item.variant.size,
                  item.variant.color,
                ].filter(Boolean);

                return (
                  <div
                    key={i}
                    className={cn(
                      i > 0 &&
                        "pt-8 border-t border-account-outline-variant/20",
                    )}
                  >
                    <div className='flex flex-col sm:flex-row gap-6'>
                      <div className='relative w-full sm:w-36 h-48 sm:h-52 shrink-0 bg-account-surface-container overflow-hidden'>
                        {(
                          productSlug &&
                          isUsableOrderLineImage(item.image, {
                            isOfflineManual: item.isOfflineManual,
                          })
                        ) ?
                          <Link
                            href={`/shop/${encodeURIComponent(productSlug)}`}
                          >
                            <OrderLineThumbnail
                              image={item.image}
                              name={item.name}
                              isOfflineManual={item.isOfflineManual}
                              className='h-full w-full border-0 rounded-none'
                              sizes='144px'
                            />
                          </Link>
                        : <OrderLineThumbnail
                            image={item.image}
                            name={item.name}
                            isOfflineManual={
                              item.isOfflineManual ||
                              item.slug === "offline-manual-item"
                            }
                            className='h-full w-full border-0 rounded-none'
                            sizes='144px'
                          />
                        }
                      </div>
                      <div className='flex-1 min-w-0'>
                        {productSlug ?
                          <Link
                            href={`/shop/${encodeURIComponent(productSlug)}`}
                            className='font-serif text-xl md:text-2xl text-account-primary italic hover:text-account-secondary transition-colors'
                          >
                            {item.name}
                          </Link>
                        : <h3 className='font-serif text-xl md:text-2xl text-account-primary italic'>
                            {item.name}
                          </h3>
                        }
                        {item.variant.sku && (
                          <p className='text-[11px] font-semibold uppercase tracking-widest text-account-outline mt-2'>
                            SKU: {item.variant.sku}
                          </p>
                        )}
                        {variantParts.length > 0 && (
                          <p className='text-sm text-account-on-surface-variant mt-2'>
                            {variantParts.join(" · ")}
                          </p>
                        )}
                        <div className='flex flex-wrap gap-8 mt-6'>
                          <div>
                            <p className='text-[10px] font-semibold uppercase tracking-widest text-account-outline'>
                              Quantity
                            </p>
                            <p className='text-lg text-account-primary mt-1'>
                              {String(item.quantity).padStart(2, "0")}
                            </p>
                          </div>
                          <div>
                            <p className='text-[10px] font-semibold uppercase tracking-widest text-account-outline'>
                              Price
                            </p>
                            <p className='text-lg font-semibold text-account-primary mt-1'>
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                        <div className='flex items-center gap-2 mt-4 text-account-secondary'>
                          <Award className='h-4 w-4' />
                          <span className='text-[11px] font-semibold uppercase tracking-wider'>
                            Authenticity certificate included
                          </span>
                        </div>

                        {isDelivered && (
                          <InlineStars
                            canReview={canReview}
                            alreadyReviewed={alreadyReviewed}
                            submittedRating={reviewedRatings[productId] ?? 5}
                            selectedRating={isReviewOpen ? formData.rating : 0}
                            onOpen={(rating) => onOpenReview(productId, rating)}
                          />
                        )}

                        {isDelivered && canReview && !isReviewOpen && (
                          <button
                            type='button'
                            onClick={() => onOpenReview(productId, 5)}
                            className='mt-4 inline-flex items-center gap-2 border border-account-secondary text-account-secondary px-5 py-2.5 text-[11px] font-semibold uppercase tracking-widest hover:bg-account-secondary-container/20'
                          >
                            <Star className='h-4 w-4' />
                            Write a Review
                          </button>
                        )}
                      </div>
                    </div>

                    {isReviewOpen && canReview && (
                      <OrderReviewForm
                        productId={productId}
                        formData={formData}
                        previews={reviewImagePreviews[productId] || []}
                        submitting={submittingFor === productId}
                        msgHeading={msgTemplate.heading}
                        msgSub={msgTemplate.sub}
                        onUpdate={(field, value) =>
                          onUpdateReview(productId, field, value)
                        }
                        onImagesChange={(e) =>
                          onReviewImagesChange(productId, e)
                        }
                        onRemoveImage={(idx) =>
                          onRemoveReviewImage(productId, idx)
                        }
                        onSubmit={(e) => onSubmitReview(e, productId)}
                        onCancel={() => onCloseReview(productId)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {customGiftSection}

          {showTracking && (
            <OrderTrackingTimeline events={trackingEvents} title={timelineTitle} />
          )}
        </div>

        {/* Right column - summary */}
        <aside className='lg:col-span-4'>
          <div className='bg-account-surface-container-lowest border border-account-outline-variant/30 p-6 md:p-8 lg:sticky lg:top-24'>
            <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-account-on-surface-variant mb-6'>
              Order Summary
            </p>
            <div className='space-y-3 text-sm'>
              <div className='flex justify-between text-account-on-surface-variant'>
                <span>Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className='flex justify-between text-green-700'>
                  <span>Discount</span>
                  <span>- {formatPrice(order.discount)}</span>
                </div>
              )}
              <div className='flex justify-between text-account-on-surface-variant'>
                <span>Shipping</span>
                <span>
                  {order.shippingCharge === 0 ?
                    <span className='text-account-secondary font-medium'>
                      Complimentary
                    </span>
                  : formatPrice(order.shippingCharge)}
                </span>
              </div>
              {(order.codFee || 0) > 0 && (
                <div className='flex justify-between text-account-on-surface-variant'>
                  <span>COD handling</span>
                  <span>{formatPrice(order.codFee || 0)}</span>
                </div>
              )}
              <div className='flex justify-between text-account-on-surface-variant'>
                <span>GST</span>
                <span>{formatPrice(order.tax)}</span>
              </div>
            </div>

            <div className='flex justify-between items-baseline mt-6 pt-6 border-t border-account-outline-variant/30'>
              <span className='text-[11px] font-semibold uppercase tracking-widest text-account-outline'>
                Total
              </span>
              <span className='font-serif text-2xl text-account-primary'>
                {formatPrice(order.total)}
              </span>
            </div>

            <div className='mt-6 bg-account-secondary-container/30 border border-account-secondary-container/50 p-4'>
              <div className='flex gap-2'>
                <Shield className='h-4 w-4 text-account-secondary shrink-0 mt-0.5' />
                <p className='text-xs text-account-on-surface-variant leading-relaxed'>
                  Each piece is crafted with care. Our team is available for
                  preservation guidance after delivery.
                </p>
              </div>
            </div>

            <div className='mt-6 flex flex-col gap-3'>
              {trackingHref &&
                !isCancelledOrRefunded &&
                order.status !== "delivered" && (
                <a
                  href={trackingHref}
                  target='_blank'
                  rel='noreferrer'
                  className='w-full bg-account-primary text-white py-3.5 text-center text-[11px] font-semibold uppercase tracking-widest hover:opacity-90'
                >
                  Track Package Details
                </a>
              )}
              <Link
                href='/returns'
                className='w-full border border-account-primary text-account-primary py-3.5 text-center text-[11px] font-semibold uppercase tracking-widest hover:bg-account-surface-container transition-colors'
              >
                Return Policy
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Shipping & payment */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-account-gutter'>
        <section className='bg-account-surface-container-lowest border border-account-outline-variant/30 p-6 md:p-8'>
          <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-account-on-surface-variant mb-4'>
            Shipping Address
          </p>
          <p className='font-serif text-lg text-account-primary mb-2'>
            {order.shippingAddress.name}
          </p>
          <p className='text-sm text-account-on-surface-variant leading-relaxed'>
            {order.shippingAddress.house && (
              <>
                {order.shippingAddress.house}
                <br />
              </>
            )}
            {order.shippingAddress.street}
            {order.shippingAddress.landmark && (
              <>
                <br />
                Near {order.shippingAddress.landmark}
              </>
            )}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
            {order.shippingAddress.pincode}
          </p>
          <p className='text-sm text-account-primary mt-3'>
            {maskPhone(order.shippingAddress.phone)}
          </p>
        </section>

        <section className='bg-account-surface-container-lowest border border-account-outline-variant/30 p-6 md:p-8'>
          <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-account-on-surface-variant mb-4'>
            Payment Method
          </p>
          <p className='font-serif text-lg text-account-primary'>
            {paymentMethodLabel(order.paymentMethod)}
          </p>
          <p className='text-sm text-account-on-surface-variant mt-2'>
            {getPaymentDisplay(order).label}
          </p>
          {order.razorpayPaymentId && (
            <p className='text-xs text-account-outline mt-2 font-mono'>
              Ref: …{order.razorpayPaymentId.slice(-8)}
            </p>
          )}
          <div className='mt-4 p-3 bg-account-surface-container text-xs text-account-on-surface-variant'>
            Billing address same as shipping address
          </div>
        </section>
      </div>
    </div>
  );
}
