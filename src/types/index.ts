export interface User {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "staff";
  adminPermissions?: string[];
  emailVerified?: boolean;
  phone?: string;
  avatar?: string;
  adminNote?: string;
  offlineLead?: boolean;
  displayEmail?: string | null;
  displayPhone?: string | null;
  isPosGuest?: boolean;
  addresses: Address[];
  isActive: boolean;
  createdAt: string;
}

/** POS / offline-sale marketing row (deduped by email). Removed when the customer signs up or links Google. */
export interface OfflineCustomerLead {
  email: string;
  phone: string;
  name: string;
  /** Set when email is a real inbox (not POS placeholder). */
  displayEmail?: string | null;
  /** e.g. +91 98765 43210 */
  displayPhone?: string | null;
  lastOfflineOrderAt?: string;
  offlineOrderCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Address {
  _id?: string;
  name: string;
  phone: string;
  label: string;
  /** House / flat / building details (optional). */
  house?: string;
  street: string;
  /** Nearby landmark (optional). */
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

export interface ProductVariant {
  size?: string;
  color?: string;
  colorCode?: string;
  stock: number;
  sku: string;
  price?: number;
  costPrice?: number;
  soldCount?: number;
  /** Storefront: price after sale (API-enriched, not persisted). */
  sellPrice?: number;
  listPrice?: number;
  mrp?: number;
}

export interface ProductImage {
  url: string;
  publicId: string;
  alt?: string;
  color?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number;
  comparePrice?: number;
  discountPercent?: number;
  saleBadge?: string | null;
  saleCampaignId?: string | null;
  activePromotions?: ProductPromotion[];
  nearEligiblePromotions?: ProductNearEligiblePromotion[];
  activeCoupons?: ProductCoupon[];
  nearEligibleCoupons?: ProductNearEligibleCoupon[];
  effectivePrice?: number;
  /** Catalog list base before sale enrichment (default SKU list price). */
  catalogBasePrice?: number;
  /** Storefront aggregate sell range (API-enriched). */
  sellPriceMin?: number;
  sellPriceMax?: number;
  hasVariantPriceSpread?: boolean;
  category: string;
  subcategory?: string;
  fabric?: string;
  careInstructions?: string;
  motionVideoUrl?: string;
  motionVideoPublicId?: string;
  motionReelUrl?: string;
  images: ProductImage[];
  variants: ProductVariant[];
  totalStock: number;
  tags: string[];
  /** Storefront list API — resolved marketing edition for card badge. */
  marketingBadge?: {
    slug: string;
    label: string;
    accent?: MarketingEdition["accent"];
  };
  isFeatured: boolean;
  isActive: boolean;
  // Gifting
  isGiftable?: boolean;
  isCustomizable?: boolean;
  minOrderQty?: number;
  occasions?: string[];
  // Premium collection
  isPremium?: boolean;
  audience?: "women" | "men" | "kids" | "couple";
  premiumSlug?: string;
  premiumSubtitle?: string;
  craftNote?: string;
  weaveHours?: number;
  premiumEditorialOpen?: {
    title?: string;
    fields: Array<{ label: string; value: string }>;
    note: string;
  };
  premiumEditorialClose?: {
    title?: string;
    fields: Array<{ label: string; value: string }>;
    note: string;
  };
  premiumHeroImage?: ProductImage;
  sortOrderPremium?: number;
  customFields?: {
    _id: string;
    label: string;
    placeholder?: string;
    fieldType: "text" | "textarea" | "select" | "image";
    options?: string[];
    isRequired: boolean;
  }[];
  productDetails?: { key: string; value: string }[];
  /** PDP "Why You'll Love It" bullets */
  highlights?: string[];
  /** Admin-controlled PDP size guide */
  sizeGuide?: {
    enabled?: boolean;
    title?: string;
    intro?: string;
    rows?: { size: string; detail: string }[];
    tips?: string[];
  };
  ratings: { average: number; count: number };
  /** PDP views (server-incremented) */
  viewCount?: number;
  /** Reservation counter on the doc (bumped on checkout hold / COD / offline create). */
  soldCount?: number;
  /** Admin lists only: lifetime units in paid orders (same source as Revenue/Analytics). */
  paidSoldUnits?: number;
  seoTitle?: string;
  seoDescription?: string;
  hsnCode?: string;
  createdAt: string;
  /** ISO timestamp for optimistic locking on admin updates */
  updatedAt?: string;
}

export interface CartItem {
  cartItemId: string;
  product: string;
  productName: string;
  productSlug: string;
  productImage: string;
  isActive: boolean;
  variant: {
    size?: string;
    color?: string;
    colorCode?: string;
    sku: string;
    stock?: number;
    price?: number;
  };
  quantity: number;
  price: number;
  customFieldAnswers?: { label: string; value: string }[]; // Gifting
}

export interface Cart {
  _id: string;
  items: CartItem[];
  coupon?:
    | string
    | {
        _id: string;
        code: string;
        discountType?: string;
        discountValue?: number;
        appliedDiscount?: number;
      };
  subtotal: number;
  promotionDiscount?: number;
  couponDiscount?: number;
  discount: number;
  total: number;
  promotion?: CartPromotion | null;
  promotionHint?: { label: string; message: string } | null;
}

export interface CartPromotion {
  _id: string;
  name: string;
  displayTitle: string;
  promotionType: string;
  label: string;
  appliedDiscount: number;
  badgeText?: string | null;
  terms?: string[];
}

export interface ProductPromotion {
  displayTitle: string;
  label: string;
  badgeText?: string | null;
  promotionType: string;
  description?: string;
  termsAndConditions?: string;
  /** PDP nudge when offer applies to this product but qty/min not met yet */
  progressHint?: string;
}

export interface ProductNearEligiblePromotion extends ProductPromotion {
  hintMessage: string;
}

export interface ProductCoupon {
  code: string;
  displayTitle: string;
  label: string;
  savingsLabel?: string;
  description?: string;
}

export interface ProductNearEligibleCoupon extends ProductCoupon {
  hintMessage: string;
}

export interface OrderItem {
  product: string | Product;
  name: string;
  slug?: string;
  image: string;
  isOfflineManual?: boolean;
  lineCategory?: string;
  variant: {
    size?: string;
    color?: string;
    colorCode?: string;
    sku: string;
    stock?: number;
    price?: number;
  };
  quantity: number;
  price: number;
  costAtSale?: number;
  customFieldAnswers?: { label: string; value: string }[]; // Gifting
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

/** Admin POS / stall recording - POST /admin/orders/offline */
export interface AdminCreateOfflineOrderBody {
  customerName: string;
  email?: string;
  phone?: string;
  orderSource: "stall" | "personal_contact";
  fulfillment: "delhivery" | "offline_handover";
  paymentMethod: "offline_upi" | "offline_cash";
  shippingAddress?: AdminChannelOrderShippingAddress;
  lineItems: AdminChannelOrderLineItem[];
  notes?: string;
}

/** Admin B2B wholesale sale - POST /admin/orders/b2b */
export interface AdminCreateB2bOrderBody {
  customerName: string;
  email?: string;
  phone?: string;
  orderSource?: "b2b";
  fulfillment: "delhivery" | "offline_handover";
  paymentMethod: "offline_upi" | "offline_cash";
  shippingAddress?: AdminChannelOrderShippingAddress;
  lineItems: AdminChannelOrderLineItem[];
  notes?: string;
  b2bMeta?: {
    companyName?: string;
    gstin?: string;
    poNumber?: string;
  };
}

type AdminChannelOrderShippingAddress = {
  name?: string;
  phone?: string;
  house?: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
};

type AdminChannelOrderLineItem =
  | {
      type: "catalog";
      productId: string;
      variantSku: string;
      quantity: number;
      unitPrice?: number;
      unitCost?: number;
    }
  | {
      type: "manual";
      categoryId?: string;
      subcategoryId?: string;
      title?: string;
      quantity: number;
      unitPrice: number;
      unitCost?: number;
    };

/* ── Admin sales invoices (B2B / bulk-order tax invoices) ─────────── */

export type AdminSalesInvoiceUnit =
  | "pcs"
  | "mtr"
  | "kg"
  | "gm"
  | "ltr"
  | "set"
  | "box"
  | "pkt"
  | "dozen"
  | "hr"
  | "day"
  | "custom";

export type AdminSalesInvoiceTaxMode = "cgst_sgst" | "igst" | "none";

export interface AdminSalesInvoiceLine {
  description: string;
  hsn?: string;
  unit: AdminSalesInvoiceUnit;
  customUnit?: string;
  qty: number;
  rate: number;
  discountPct: number;
  gstPct: number;
}

export interface AdminSalesInvoiceSeller {
  name: string;
  address: string;
  email?: string;
  phone?: string;
  gstin?: string;
  pan?: string;
  state?: string;
}

export interface AdminSalesInvoiceBuyer {
  name?: string;
  companyName?: string;
  gstin?: string;
  pan?: string;
  address?: string;
  state?: string;
  phone?: string;
  email?: string;
}

export interface AdminSalesInvoiceMeta {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  poNumber?: string;
  notes?: string;
  terms?: string;
  taxMode: AdminSalesInvoiceTaxMode;
  showHsn: boolean;
  showDiscount: boolean;
  showGstColumn: boolean;
}

/** POST /admin/invoices and PUT /admin/invoices/:id payload. */
export interface AdminSalesInvoiceWriteBody {
  seller: AdminSalesInvoiceSeller;
  buyer: AdminSalesInvoiceBuyer;
  meta: AdminSalesInvoiceMeta;
  lines: AdminSalesInvoiceLine[];
}

/** Server response shape (returned by GET / POST / PUT). */
export interface AdminSalesInvoice extends AdminSalesInvoiceWriteBody {
  id: string;
  createdAt: string;
  updatedAt: string;
  invoiceNumber: string;
  invoiceDate: string;
  taxMode: AdminSalesInvoiceTaxMode;
  itemCount: number;
  grandTotal: number;
  subTotal: number;
  totalDiscount: number;
  totalGst: number;
  orderId?: string;
  orderNumber?: string;
}

export interface MarketingAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  fbclid?: string;
  landingPath?: string;
  capturedAt?: string;
}

export type ShipmentLifecyclePhase =
  | "none"
  | "manifested"
  | "in_transit"
  | "out_for_delivery"
  | "ndr"
  | "rto_initiated"
  | "rto_in_transit"
  | "rto_received"
  | "lost"
  | "damaged"
  | "delivered";

export interface ShipmentLifecycle {
  phase: ShipmentLifecyclePhase;
  courierStatusType?: string;
  courierStatus?: string;
  reason?: string;
  attempts?: number;
  detectedAt?: string;
  lastUpdatedAt?: string;
  resolvedAt?: string;
  resolution?:
    | "none"
    | "cancelled"
    | "refunded"
    | "redispatched"
    | "recovered_delivered"
    | "written_off";
  rtoCondition?: "resellable" | "damaged";
  rtoRestocked?: boolean;
  rtoReceivedAt?: string;
  rtoAdminNote?: string;
  previousShipments?: {
    carrier?: string;
    awb?: string;
    trackingUrl?: string;
    shippedAt?: string;
    phase?: string;
    reason?: string;
    archivedAt?: string;
  }[];
}

export interface DeliveryStatusClientDto {
  phase: ShipmentLifecyclePhase;
  label?: string;
  reason?: string;
  attempts?: number;
  isRto?: boolean;
  isException?: boolean;
  resolution?: string;
  updatedAt?: string;
  estimatedTatDays?: number;
  scans?: {
    status?: string;
    time?: string;
    location?: string;
  }[];
}

export interface Order {
  _id: string;
  orderNumber: string;
  user: string | User;
  items: OrderItem[];
  shippingAddress: Address;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: "razorpay" | "cod" | "offline_upi" | "offline_cash";
  offlineMeta?: {
    source: "stall" | "personal_contact" | "b2b";
    fulfillment: "delhivery" | "offline_handover";
    createdByAdmin?: string;
  };
  b2bMeta?: {
    companyName?: string;
    gstin?: string;
    poNumber?: string;
  };
  marketingAttribution?: MarketingAttribution;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  subtotal: number;
  discount: number;
  shippingCharge: number;
  /** COD handling fee when payment is cash on delivery */
  codFee?: number;
  tax: number;
  total: number;
  coupon?: string | { _id: string; code: string };
  productType?: "standard" | "custom";
  customRequestId?: string;
  invoice?: {
    isGenerated: boolean;
    generatedAt?: string;
  };
  taxSalesInvoiceId?: string | { _id: string; invoiceNumber?: string };
  statusHistory: {
    status: string;
    timestamp: string;
    note?: string;
    actor?: "customer" | "admin";
  }[];
  /** List API: last statusHistory entry (full history only on detail). */
  latestStatus?: string;
  latestStatusAt?: string;
  /** Admin-only structured shipment lifecycle (RTO / NDR / Lost / Previous AWBs). */
  shipmentLifecycle?: ShipmentLifecycle;
  /** Customer-safe sanitized delivery/RTO status DTO from backend serializer. */
  deliveryStatus?: DeliveryStatusClientDto;
  /** Delhivery automation metadata from backend */
  delhivery?: {
    provider?: string;
    waybills?: string[];
    masterWaybill?: string;
    shipmentCreatedAt?: string;
    lastTrackSyncAt?: string;
    lastTrackSummary?: string;
    lastPackageStatus?: string;
    lastPackageStatusType?: string;
    estimatedTatDays?: number | null;
    package?: {
      shippingMode?: string;
      ipkg_type?: string | null;
      lengthCm?: number;
      breadthCm?: number;
      heightCm?: number;
      weightGmTotal?: number;
      boxCount?: number;
      chargeableWeightGm?: number;
    };
    trackScansSnapshot?: {
      status?: string;
      statusType?: string;
      time?: string;
      location?: string;
      detail?: string;
      instructions?: string;
    }[];
    rtoDetected?: boolean;
    rtoReceivedAt?: string;
    rtoResolvedAt?: string;
    rtoResolution?: string;
    autoShippedFromDelhiveryAt?: string;
  };
  customerCommunications?: {
    channel: "email" | "in_app" | "whatsapp";
    kind: string;
    subject?: string;
    sentAt: string;
    note?: string;
  }[];
  shippingCarrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  shippedAt?: string;
  deliveredAt?: string;
  createdAt: string;
  /** Returns / refunds - populated when customer or admin uses return flow */
  returnStatus?: string;
  returnRequest?: {
    reason?: string;
    note?: string;
    refundMethod?: string;
    requestedAt?: string;
    requestedBy?: "customer" | "admin";
    requestChannel?: string;
    userBankDetails?: Record<string, string | undefined>;
    adminNote?: string;
    resolvedAt?: string;
    pickupCarrier?: string;
    pickupAwb?: string;
    pickedUpAt?: string;
    receivedAt?: string;
    itemCondition?: "resellable" | "damaged";
    restocked?: boolean;
  };
  refundData?: {
    amount: number;
    method: string;
    notes?: string;
    processedAt?: string;
    nonRefundableFees?: number;
    gatewayRefundId?: string;
  };
}

export type ReviewStatus =
  | "visible"
  | "hidden"
  | "flagged"
  | "pending_moderation";

export interface Review {
  _id: string;
  product: string | { _id: string; name: string; slug?: string };
  user: { _id: string; name: string; avatar?: string };
  rating: number;
  title?: string;
  comment: string;
  images?: { url: string; publicId: string }[];
  isVerifiedPurchase: boolean;
  source?: "purchase" | "share_link" | "invite";
  helpfulVotes: string[];
  helpfulCount?: number;
  status?: ReviewStatus;
  deletedAt?: string | null;
  reportCount?: number;
  moderationFlags?: string[];
  adminReply?: { text: string; createdAt: string };
  createdAt: string;
}

/** Homepage customer stories + photo reviews (optional linked product). */
export interface Testimonial {
  _id: string;
  displayName: string;
  isAnonymous: boolean;
  quote: string;
  rating: number;
  images: { url: string; publicId?: string }[];
  product?: {
    _id: string;
    name: string;
    slug?: string;
    image?: string;
  };
  /** Paired product review (share-link / offline invite). */
  linkedReviewId?: string;
  sourceKind?: "story" | "review";
  status?: "pending" | "approved" | "rejected";
  source?: "public_link" | "admin";
  isActive?: boolean;
  showOnHome?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type PromoScopeType =
  | "all"
  | "categories"
  | "subcategories"
  | "products";

export interface Coupon {
  _id: string;
  code: string;
  description?: string;
  displayTitle?: string;
  imageUrl?: string;
  imagePublicId?: string;
  visitPopupOverlayText?: string | null;
  visitPopupTextColor?: string | null;
  visitPopupTextStyle?: string | null;
  showOnStorefront?: boolean;
  discountType: "percentage" | "flat" | "fixed";
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  userUsageLimit?: number;
  usedCount: number;
  startDate?: string;
  expiryDate: string;
  isActive: boolean;
  eligibilityType?: "all" | "first_order" | "returning";
  minCompletedOrders?: number;
  maxCompletedOrders?: number;
  scopeType?: PromoScopeType;
  applicableCategoryIds?: string[];
  applicableSubcategoryIds?: string[];
  applicableProductIds?: string[];
  applicableCategories?: string[];
}

export type NearEligibleCoupon = {
  coupon: Coupon;
  hintMessage: string;
};

export interface PublicCoupon {
  code: string;
  description?: string;
  displayTitle: string;
  imageUrl?: string | null;
  visitPopupOverlayText?: string | null;
  visitPopupTextColor?: string | null;
  visitPopupTextStyle?: string | null;
  discountType: "percentage" | "flat" | "fixed";
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  startDate: string;
  expiryDate: string;
  scopeType: PromoScopeType;
}

export interface SaleCampaign {
  _id: string;
  name: string;
  description?: string;
  badgeText?: string;
  discountType: "percentage" | "flat" | "fixed";
  discountValue: number;
  maxDiscountPerItem?: number;
  imageUrl?: string;
  imagePublicId?: string;
  visitPopupOverlayText?: string | null;
  visitPopupTextColor?: string | null;
  visitPopupTextStyle?: string | null;
  showOnStorefront?: boolean;
  scopeType: PromoScopeType;
  categoryIds?: string[];
  subcategoryIds?: string[];
  productIds?: string[];
  startDate: string;
  endDate: string;
  isActive: boolean;
  archivedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type PromotionType = "bogo" | "flat" | "percentage";

export interface Promotion {
  _id: string;
  name: string;
  description?: string;
  termsAndConditions?: string;
  displayTitle?: string;
  badgeText?: string;
  imageUrl?: string;
  imagePublicId?: string;
  visitPopupOverlayText?: string | null;
  visitPopupTextColor?: string | null;
  visitPopupTextStyle?: string | null;
  promotionType: PromotionType;
  buyQuantity?: number;
  getQuantity?: number;
  getDiscountPercent?: number;
  getItemFixedPrice?: number | null;
  discountValue?: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  scopeType: PromoScopeType;
  categoryIds?: string[];
  subcategoryIds?: string[];
  productIds?: string[];
  startDate: string;
  endDate: string;
  isActive: boolean;
  showOnStorefront?: boolean;
  priority?: number;
  archivedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicPromotion {
  _id: string;
  name: string;
  displayTitle: string;
  description?: string;
  termsAndConditions?: string;
  badgeText?: string | null;
  imageUrl?: string | null;
  visitPopupOverlayText?: string | null;
  visitPopupTextColor?: string | null;
  visitPopupTextStyle?: string | null;
  promotionType: PromotionType;
  buyQuantity: number;
  getQuantity: number;
  getDiscountPercent: number;
  getItemFixedPrice?: number | null;
  discountValue?: number | null;
  maxDiscountAmount?: number | null;
  minOrderAmount?: number;
  scopeType: PromoScopeType;
  label: string;
  startDate: string;
  endDate: string;
}

export interface PublicSale {
  _id?: string;
  name: string;
  description?: string;
  badgeText: string;
  discountType: "percentage" | "flat" | "fixed";
  discountValue: number;
  imageUrl?: string | null;
  visitPopupOverlayText?: string | null;
  visitPopupTextColor?: string | null;
  visitPopupTextStyle?: string | null;
  startDate: string;
  endDate: string;
  scopeType: PromoScopeType;
}

export interface ApiResponse<T> {
  status: "success" | "error" | "fail";
  message?: string;
  data?: T;
  token?: string;
  pagination?: {
    currentPage: number;
    totalPages: number;
    total: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
    totalProducts?: number;
  };
  results?: number;
}

export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void;
  prefill: { name: string; email: string; contact?: string };
  theme: { color: string };
  modal?: { ondismiss?: () => void };
}

export interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface FilterCategoryTreeItem {
  name: string;
  slug: string;
  subcategories: Array<{ name: string; slug: string }>;
}

export interface FilterOptions {
  categories: string[];
  colors: string[];
  /** Canonical color name → stored hex / multicolor marker for filter swatches. */
  colorCodes?: Record<string, string>;
  fabrics?: string[];
  subcategories: string[];
  occasions?: string[];
  tags?: string[];
  categoryTree?: FilterCategoryTreeItem[];
  priceRange: { minPrice: number; maxPrice: number };
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  imagePublicId?: string;
  heroBannerImage?: { url: string; publicId: string };
  metaTitle?: string;
  metaDescription?: string;
  sortOrder?: number;
  subcategories: string[];
  isActive: boolean;
  isGiftCategory?: boolean;
  giftType?: "corporate" | "wedding" | "seasonal" | "festive" | "personal";
  minOrderQty?: number;
  productCount: number;
  createdAt: string;
}

export interface SubCategory {
  _id: string;
  categoryId: string | Category;
  categorySlug: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  imagePublicId?: string;
  heroBannerImage?: { url: string; publicId: string };
  metaTitle?: string;
  metaDescription?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface MegaMenuSubcategory {
  _id: string;
  name: string;
  slug: string;
  categorySlug: string;
  image?: string;
  productCount: number;
}

export interface MegaMenuCategory {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  heroBannerImage?: { url: string; publicId: string };
  metaTitle?: string;
  subcategories: MegaMenuSubcategory[];
}

export interface DashboardAnalytics {
  overview: {
    totalRevenue: number;
    monthRevenue: number;
    revenueGrowth: number | null;
    totalPdpViews?: number;
    productsWithViews?: number;
    /** Paid catalog line units (excludes offline manual). */
    catalogUnitsSold?: number;
    /** catalogUnitsSold ÷ total PDP views (store-wide). */
    storefrontConversionPercent?: number;
    firstTimeBuyers?: number;
    totalSiteVisits?: number;
    siteVisitsToday?: number;
    siteVisitsMtd?: number;
    totalOrders: number;
    monthOrders: number;
    totalUsers: number;
    newUsersThisMonth: number;
    totalProducts: number;
    avgOrderValue: number;
    ordersToday: number;
    revenueToday?: number;
    pendingFulfillmentCount: number;
    paidOrdersCount: number;
    totalReviews: number;
    reviewsThisMonth: number;
    refundedAmount: number;
    refundedOrdersCount: number;
    nonRefundableFeesRetained?: number;
    // ── Entrepreneur-level metrics ──────────────────────────────────────────
    cancellationCount?: number;
    cancellationRate?: number;
    couponDiscountTotal?: number;
    couponDiscountMTD?: number;
    couponOrdersTotal?: number;
    promotionDiscountTotal?: number;
    promotionDiscountMTD?: number;
    promotionOrdersTotal?: number;
    saleDiscountTotal?: number;
    saleOrdersTotal?: number;
    shippingCollected?: number;
    codFeeCollected?: number;
    taxCollected?: number;
    onlineRevenue?: number;
    offlineRevenue?: number;
    b2bRevenue?: number;
    onlineCount?: number;
    offlineCount?: number;
    b2bCount?: number;
    repeatCustomers?: number;
    totalCustomersWithOrders?: number;
    repeatRate?: number;
    avgLtv?: number;
    /** Paid line-item sales vs catalog variant cost (COGS proxy) */
    productRevenue?: number;
    productCogs?: number;
    grossProfit?: number;
    grossMarginPercent?: number;
    monthProductRevenue?: number;
    monthProductCogs?: number;
    monthGrossProfit?: number;
    monthGrossMarginPercent?: number;
    profitLinesMissingCost?: number;
    profitOrderLines?: number;
  };
  refundsByReason: { _id: string; count: number }[];
  stockHealth?: {
    outOfStock: number;
    lowStock: number;
    totalActiveProducts: number;
    totalUnits: number;
  };
  outOfStockProducts?: {
    _id: string;
    name: string;
    totalStock: number;
    category: string;
  }[];
  lowStockOnlyProducts?: {
    _id: string;
    name: string;
    totalStock: number;
    category: string;
  }[];
  lowStockProducts: {
    _id: string;
    name: string;
    totalStock: number;
    category: string;
  }[];
  recentOrders: Order[];
  ordersByStatus: { _id: string; count: number }[];
  revenueByMonth: {
    _id: { year: number; month: number };
    revenue: number;
    orders: number;
  }[];
  topProducts: {
    _id: string;
    name: string;
    image: string;
    totalSold: number;
    revenue: number;
  }[];
  topViewedProducts: {
    _id: string;
    name: string;
    slug: string;
    premiumSlug?: string;
    isPremium?: boolean;
    image: string;
    category: string;
    views: number;
    price: number;
    ratingAvg: number;
    sold: number;
    conversionPercent: number;
  }[];
  revenueByCategory: { _id: string; revenue: number; units: number }[];
  revenueByDay?: { date: string; revenue: number; orders: number }[];
  visitsByDay?: { date: string; visits: number }[];
  dailyMetrics?: DailyMetricRow[];
  snapshotOverview?: {
    periodDays: number;
    completedDaysFromSnapshots: number;
    totals: SnapshotTotals;
  };
  visitInsights?: {
    byCountry: { code: string; label: string; visits: number }[];
    bySource: { source: string; visits: number }[];
    byDevice: { device: string; visits: number }[];
    byLandingPage: { page: string; visits: number }[];
    byCampaign?: { campaign: string; visits: number }[];
    byUtmMedium?: { medium: string; visits: number }[];
    byIndiaRegion?: { label: string; visits: number }[];
    topLoggedInBrowsers?: {
      userId: string;
      pageViews: number;
      name?: string;
      email?: string;
    }[];
    visitsByHour?: { hour: number; visits: number }[];
    visitHeatmap?: { dayIndex: number; hour: number; visits: number }[];
    topPagesByViews?: { path: string; rawPath: string; views: number }[];
    recentPageViews?: {
      path: string;
      country: string;
      region: string;
      source: string;
      device: string;
      userLabel: string;
      campaign: string;
      medium: string;
      at: string | Date;
    }[];
    recent: {
      country: string;
      region: string;
      /** Referrer classification (Direct, Google, Instagram…) */
      source: string;
      device: string;
      page: string;
      landingPath?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmContent?: string;
      hasFbclid?: boolean;
      campaign?: string;
      medium?: string;
      marketingChannel?: string | null;
      at: string;
    }[];
  };
  marketingInsights?: {
    metaTracking?: {
      pixelConfigured: boolean;
      capiConfigured: boolean;
    };
    attributedOrders?: number;
    /** Paid orders with Meta click id on checkout (30d). */
    fbclidOrders?: number;
    /** Sessions that landed with ?fbclid= (30d). */
    fbclidVisits?: number;
    /** Sessions with UTM or fbclid (30d). */
    utmTaggedVisits?: number;
    ordersByCampaign: { campaign: string; orders: number; revenue: number }[];
    ordersBySource?: { source: string; orders: number; revenue: number }[];
    marketingChannelBreakdown?: {
      key: string;
      title: string;
      description: string;
      visits: number;
      orders: number;
      revenue: number;
    }[];
    adAttributionRows?: {
      source: string;
      medium: string;
      campaign: string;
      term: string;
      content: string;
      visits: number;
      metaClicks: number;
      orders: number;
      revenue: number;
      visitToOrderPercent: number;
    }[];
  };
  paymentMethodMix?: { _id: string; revenue: number; count: number }[];
  ordersByHour?: { hour: number; orders: number; revenue: number }[];
  topVariantSizes?: { _id: string; units: number; revenue: number }[];
  topVariantColors?: { _id: string; units: number; revenue: number }[];
  topProductsByProfit?: ProductProfitRow[];
  categoryProfit?: CategoryProfitRow[];
  profitByMonth?: {
    _id: { year: number; month: number };
    productRevenue: number;
    cogs: number;
    grossProfit: number;
  }[];
  refundsByMonth?: {
    _id: { year: number; month: number };
    refunds: number;
    count: number;
  }[];
  commerceInsights?: {
    ordersByIndiaState: { state: string; orders: number; revenue: number }[];
    trafficFunnel: {
      periodDays: number;
      sessions: number;
      paidOrders: number;
      sessionToPaidPercent: number;
      productPageViewsLifetime: number;
      catalogUnitsSoldLifetime: number;
      pdpViewsToPaidPercent: number;
    };
    commerceActivity?: {
      periodDays: number;
      counts: {
        addToCart: number;
        removeFromCart: number;
        cartCleared?: number;
        cartView: number;
        wishlistAdd: number;
        wishlistRemove: number;
        checkoutPageOpen?: number;
        checkoutStart: number;
        searches?: number;
        purchases?: number;
        sessionExit: number;
      };
      engagementFunnel: {
        addToCart: number;
        wishlistAdd: number;
        checkoutPageOpen?: number;
        checkoutStart: number;
        purchases?: number;
        cartToCheckoutPercent: number;
      };
      addsByHour: { hour: number; adds: number }[];
      topCartProducts: {
        productId: string;
        name: string;
        slug: string;
        adds: number;
        units: number;
      }[];
      topWishlistProducts: {
        productId: string;
        name: string;
        slug: string;
        adds: number;
      }[];
      addsBySource: { source: string; adds: number }[];
      cartDropoffPages: { path: string; sessions: number }[];
      recentEvents: {
        type: string;
        path: string;
        productName: string;
        productSlug: string;
        source: string;
        channel: string;
        userLabel: string;
        quantity?: number;
        at: string | Date;
      }[];
    };
  };
  contentInsights?: {
    blog: {
      summary: {
        totalPosts: number;
        published: number;
        totalViews: number;
        totalShopClicks: number;
        clickThroughRate: number;
      };
      topPosts: {
        title: string;
        slug: string;
        views: number;
        shopClicks: number;
        clickThroughPercent: number;
      }[];
    };
  };
  ga4Reporting?: {
    configured: boolean;
    propertyId?: string;
    setupHint?: string;
    lastError?: string;
    periodDays: number;
    overview?: {
      activeUsers: number;
      sessions: number;
      engagementRate: number;
      eventCount: number;
      totalRevenue?: number;
      ecommercePurchases?: number;
    };
    daily?: {
      date: string;
      activeUsers: number;
      sessions: number;
    }[];
    topPages?: { path: string; views: number }[];
    topEvents?: { name: string; count: number }[];
    ecommerce?: {
      addToCarts: number;
      purchases: number;
      purchaseRevenue: number;
      itemsViewed: number;
    };
  };
  engagementInsights?: {
    pageEngagement?: {
      periodDays: number;
      totals: { views: number; totalMs: number };
      timeByPage: {
        page: string;
        views: number;
        totalMs: number;
        avgMs: number;
      }[];
      topProductDwell: {
        slug: string;
        name: string;
        catalog?: string;
        views: number;
        totalMs: number;
        avgMs: number;
        avgScrollPct?: number;
      }[];
      engagementHeatmap: {
        dayIndex: number;
        hour: number;
        totalMs: number;
        views: number;
      }[];
      scrollDepthByPage: {
        page: string;
        avgScrollPct: number;
        samples: number;
      }[];
      recentEngagements: {
        path: string;
        durationMs: number;
        productName: string;
        maxScrollPct?: number;
        userLabel: string;
        at: string | Date;
      }[];
    };
    metaEvents?: {
      periodDays: number;
      totalEvents: number;
      byEventName: { name: string; count: number }[];
      recent: {
        name: string;
        path: string;
        detail: string;
        value?: number;
        currency: string;
        userLabel: string;
        at: string | Date;
      }[];
    };
    gaEvents?: {
      periodDays: number;
      totalEvents: number;
      byEventName: { name: string; count: number }[];
      recent: {
        name: string;
        path: string;
        detail: string;
        value?: number;
        currency: string;
        userLabel: string;
        at: string | Date;
      }[];
    };
    unifiedFeed?: {
      source: "commerce" | "page" | "meta" | "ga";
      at: string | Date;
      label: string;
      detail: string;
      userId?: string;
    }[];
  };
  offerAttributionMtd?: {
    sales: { discountTotal: number; ordersCount: number };
    promotions: {
      discountTotal: number;
      ordersCount: number;
      top?: {
        id: string;
        name: string;
        discountTotal: number;
        ordersCount: number;
      }[];
    };
    coupons: {
      discountTotal: number;
      ordersCount: number;
      top?: {
        id: string;
        code: string;
        discountTotal: number;
        ordersCount: number;
      }[];
    };
    popup: {
      impressions: number;
      dismisses?: number;
      ctaClicks: number;
      couponCopies?: number;
      byKind?: { kind: string; impressions: number; ctaClicks: number }[];
      ordersAfterPopup: number;
      revenueAfterPopup: number;
    };
  };
}

export interface DailyMetricRow {
  date: string;
  revenue: number;
  orders: number;
  paidOrders: number;
  cancelledOrders: number;
  newUsers: number;
  avgOrderValue: number;
  siteVisits: number;
  couponDiscount: number;
  refundedAmount: number;
  fromSnapshot: boolean;
}

export interface SnapshotTotals {
  revenue: number;
  orders: number;
  paidOrders: number;
  cancelledOrders: number;
  newUsers: number;
  siteVisits: number;
  couponDiscount: number;
  refundedAmount: number;
}

export interface ProductProfitRow {
  _id: string;
  name: string;
  image: string;
  category: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  profit: number;
  marginPercent: number;
  avgSellPrice: number;
  avgUnitCost: number;
  linesMissingCost: number;
  orderLines: number;
}

export interface CategoryProfitRow {
  _id: string;
  revenue: number;
  cogs: number;
  profit: number;
  units: number;
  marginPercent: number;
}

export interface StorefrontLink {
  label: string;
  href: string;
}

export interface HeroSlide {
  title: string;
  subtitle?: string;
  description?: string;
  badge?: string;
  image: string;
  imagePublicId?: string;
  ctaText?: string;
  ctaLink?: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  isActive?: boolean;
}

export type HomeGiftShopLinkMode =
  | "gifting"
  | "product"
  | "coming_soon"
  | "custom";

export interface HomeGiftShowcaseCard {
  title?: string;
  description?: string;
  image?: string;
  imagePublicId?: string;
  shopButtonText?: string;
  shopButtonLink?: string;
  /** How the primary (shop) button resolves: gifting query, product path, plain link, or non-link. */
  shopLinkMode?: HomeGiftShopLinkMode;
  giftingOccasion?: string;
  giftingProductCategory?: string;
  giftingSearch?: string;
  directProductPath?: string;
  giftButtonText?: string;
  giftButtonLink?: string;
  accent?: "rose" | "amber" | "sage";
}

export interface HomeGiftShowcase {
  isActive?: boolean;
  headlineLine1?: string;
  headlineLine2?: string;
  description?: string;
  socialHandle?: string;
  cards?: HomeGiftShowcaseCard[];
}

export interface HomeEditorialGalleryTile {
  image?: string;
  imagePublicId?: string;
  link?: string;
  alt?: string;
}

/** Home - editorial image grid below mid-page promo hero */
export interface HomeEditorialGallery {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  isActive?: boolean;
  tiles?: HomeEditorialGalleryTile[];
}

export interface HomeExploreHouse {
  saleImage?: string;
  saleImagePublicId?: string;
  saleName?: string;
  saleSubtitle?: string;
  giftingImage?: string;
  giftingImagePublicId?: string;
  giftingName?: string;
  giftingSubtitle?: string;
}

/** Admin-defined marketing / festival edits — match product `tags` by slug. */
export interface MarketingEdition {
  slug: string;
  label: string;
  filterLabel?: string;
  accent?: "gold" | "rose" | "festive" | "emerald" | "ink";
  isActive?: boolean;
  showOnCard?: boolean;
  showInFilter?: boolean;
  showInExploreHouse?: boolean;
  exploreName?: string;
  exploreSubtitle?: string;
  exploreImage?: string;
  exploreImagePublicId?: string;
  shopLink?: string;
  sortOrder?: number;
  startsAt?: string;
  endsAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  /** Google/sitemap — off for short internal tests. */
  indexable?: boolean;
}

export interface StorefrontSettings {
  announcementMessages: string[];
  heroSlides: HeroSlide[];
  shopBanner?: {
    title?: string;
    subtitle?: string;
    leftImage?: string;
    leftImagePublicId?: string;
    centerImage?: string;
    centerImagePublicId?: string;
    rightImage?: string;
    rightImagePublicId?: string;
    isActive?: boolean;
  };
  promoBanner: {
    eyebrow?: string;
    title?: string;
    description?: string;
    backgroundImage?: string;
    backgroundImagePublicId?: string;
    primaryButtonText?: string;
    primaryButtonLink?: string;
    secondaryButtonText?: string;
    secondaryButtonLink?: string;
    perks?: string[];
  };
  blogBanner: {
    eyebrow?: string;
    title?: string;
    description?: string;
    mainImage?: string;
    mainImagePublicId?: string;
    sideImage?: string;
    sideImagePublicId?: string;
    buttonText?: string;
    buttonLink?: string;
    isActive?: boolean;
  };
  homeMiddleBanner?: {
    image?: string;
    imagePublicId?: string;
    /** Laptop / desktop — wide art, top-weighted crop (mobile uses `image`) */
    imageDesktop?: string;
    imageDesktopPublicId?: string;
    title?: string;
    subtitle?: string;
    linkText?: string;
    linkUrl?: string;
    textAlignment?: "left" | "center" | "right";
    textColor?: "light" | "dark";
    isActive?: boolean;
  };
  /** Home - Premium Edit showcase (above blog) */
  homePremiumShowcase?: {
    image?: string;
    imagePublicId?: string;
    preHeading?: string;
    heading?: string;
    text?: string;
    linkText?: string;
    linkUrl?: string;
    isActive?: boolean;
  };
  /** Home - “Explore Our House” Sale & Gifting category cards */
  homeExploreHouse?: HomeExploreHouse;
  marketingEditions?: MarketingEdition[];
  giftingHeroBanners?: Array<{
    title?: string;
    description?: string;
    backgroundImage?: string;
    backgroundImagePublicId?: string;
    ctaText?: string;
    ctaLink?: string;
    isActive?: boolean;
  }>;
  giftingSecondaryBanners?: Array<{
    eyebrow?: string;
    title?: string;
    image?: string;
    imagePublicId?: string;
    ctaText?: string;
    ctaLink?: string;
    isActive?: boolean;
  }>;
  /** Home - above Why Choose Us */
  homeGiftShowcase?: HomeGiftShowcase;
  /** Home - editorial gallery below promo hero */
  homeEditorialGallery?: HomeEditorialGallery;
  footer: {
    description?: string;
    contactAddress?: string;
    contactPhone?: string;
    contactEmail?: string;
    facebookUrl?: string;
    instagramUrl?: string;
    twitterUrl?: string;
    youtubeUrl?: string;
    pinterestUrl?: string;
    quickLinks?: StorefrontLink[];
    categoryLimit?: number;
  };
  premiumAudienceBanners?: Array<{
    audience: "all" | "women" | "men" | "kids" | "couple";
    image?: string;
    imagePublicId?: string;
    title?: string;
    subtitle?: string;
    isActive?: boolean;
  }>;
  premiumEditorial?: {
    image?: string;
    imagePublicId?: string;
    preHeading?: string;
    heading?: string;
    text?: string;
    linkText?: string;
  };
  premiumStory?: {
    image?: string;
    imagePublicId?: string;
    heading?: string;
    text?: string;
  };
  premiumFinalCta?: {
    heading?: string;
    text?: string;
    linkText?: string;
  };
  /** Mongo `updatedAt` - stable home JSON-LD `dateModified` (not per-request). */
  updatedAt?: string;
}

export type BlogImageLayout =
  | "hero"
  | "wide"
  | "portrait"
  | "square"
  | "inline"
  | "split";

/** Where the image appears - admin controls placement. */
export type BlogImagePlacement = "cover" | "article" | "gallery";

export interface BlogImage {
  url: string;
  publicId: string;
  caption?: string;
  layout?: BlogImageLayout;
  placement?: BlogImagePlacement;
}

export interface BlogRelatedProduct {
  _id: string;
  name: string;
  slug: string;
  price?: number;
  shortDescription?: string;
  images?: { url: string; alt?: string }[];
}

export interface Blog {
  _id: string;
  title: string;
  slug: string;
  content: string;
  images: BlogImage[];
  author: { _id: string; name: string; avatar?: string };
  likes: string[];
  isPublished: boolean;
  viewCount: number;
  excerpt?: string;
  seoTitle?: string;
  seoDescription?: string;
  keywords?: string[];
  tags?: string[];
  category?: string;
  articleTemplate?: "classic" | "magazine" | "minimal" | "lookbook";
  relatedProductIds?: BlogRelatedProduct[] | string[];
  readingTimeMin?: number;
  aiGenerated?: boolean;
  aiPromptSnapshot?: string;
  scheduledPublishAt?: string | null;
  shopClickCount?: number;
  createdAt: string;
  updatedAt: string;
}

export type BlogContentPlanStatus =
  | "planned"
  | "drafted"
  | "published"
  | "skipped";

export interface BlogContentPlan {
  _id: string;
  topic: string;
  keywords: string[];
  category: string;
  plannedDate: string;
  status: BlogContentPlanStatus;
  notes?: string;
  blog?:
    | { _id: string; title: string; slug: string; isPublished?: boolean }
    | string;
  createdBy?: { name: string };
  createdAt: string;
  updatedAt: string;
}

export interface BlogComment {
  _id: string;
  blog: string;
  user: { _id: string; name: string; avatar?: string };
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface GiftingRequestItem {
  product: string | Product;
  name: string;
  quantity: number;
  customFieldAnswers: { fieldId: string; label: string; value: string }[];
}

export interface GiftingRequest {
  _id: string;
  user?: string | User;
  name: string;
  email: string;
  phone?: string;
  occasion: string;
  items: GiftingRequestItem[];
  recipientMessage?: string;
  customizationNote?: string;
  packagingPreference: "standard" | "premium" | "luxury";
  referenceImages?: { url: string; publicId: string }[];
  status:
    | "new"
    | "price_quoted"
    | "approved_by_user"
    | "rejected_by_user"
    | "cancelled"
    | "contacted"
    | "confirmed"
    | "rejected";
  proposedPrice?: number;
  quotedPrice?: number;
  deliveryTime?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}
