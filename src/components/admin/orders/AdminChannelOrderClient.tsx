"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Banknote,
  Check,
  HandIcon,
  MapPin,
  PackageSearch,
  Plus,
  Search,
  Smartphone,
  Store,
  Trash2,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

import OrderLineThumbnail, {
  OfflineLinePlaceholderThumbnail,
} from "@/components/orders/OrderLineThumbnail";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxPageFrame,
} from "@/components/admin/astryx";
import { adminApi, categoryApi } from "@/lib/api";
import type {
  AdminCreateB2bOrderBody,
  AdminCreateOfflineOrderBody,
  Category,
  Product,
  SubCategory,
} from "@/types";
import {
  fetchAdminCatalogSubcategories,
  subcategoriesForCategory,
} from "@/lib/adminCatalog";
import { isShopCatalogCategory } from "@/lib/categoryFilters";
import { cn, formatPrice } from "@/lib/utils";
import { hideScrollbarCls } from "@/components/admin/shared/AdminOfferFormUi";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

const OTHER_CATEGORY_VALUE = "__other__";

export type CatalogDraft = {
  id: string;
  kind: "catalog";
  pickLoading: boolean;
  selectedProduct: Product | null;
  variantSku: string;
  quantity: number;
  unitPrice: string;
  unitCost: string;
};

export type ManualDraft = {
  id: string;
  kind: "manual";
  categorySelect: string;
  subcategorySelect: string;
  customTitle: string;
  quantity: number;
  unitPrice: string;
  unitCost: string;
};

export type DraftLine = CatalogDraft | ManualDraft;

function variantCostFromProduct(product: Product | null, sku: string): number {
  if (!product || !sku) return 0;
  const v = product.variants.find((x) => x.sku === sku);
  const c = Number(v?.costPrice ?? 0);
  return Number.isFinite(c) && c >= 0 ? c : 0;
}

function formatCostInput(value: number): string {
  return value > 0 ? String(value) : "";
}

function lineUnitPrice(line: DraftLine): number {
  const n = Number(line.unitPrice);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function lineUnitCost(line: DraftLine): number {
  const n = Number(line.unitCost);
  if (Number.isFinite(n) && n >= 0) return n;
  if (line.kind === "catalog" && line.selectedProduct && line.variantSku) {
    return variantCostFromProduct(line.selectedProduct, line.variantSku);
  }
  return NaN;
}

function lineQty(line: DraftLine): number {
  return Math.max(1, Math.min(50, Math.floor(Number(line.quantity) || 1)));
}

function lineLabel(
  line: DraftLine,
  shopCategories: Category[],
  shopSubcategories: SubCategory[],
): string {
  if (line.kind === "catalog") {
    const p = line.selectedProduct;
    if (!p) return "Catalog product";
    const v = p.variants.find((x) => x.sku === line.variantSku);
    const vLabel = v
      ? [v.size, v.color].filter(Boolean).join(" · ") || v.sku
      : line.variantSku;
    return vLabel ? `${p.name} (${vLabel})` : p.name;
  }
  if (line.categorySelect === OTHER_CATEGORY_VALUE) {
    return line.customTitle.trim() || "Custom line";
  }
  const cat = shopCategories.find((c) => c._id === line.categorySelect);
  const base = cat?.name || "Category line";
  if (!line.subcategorySelect) return base;
  const sub = shopSubcategories.find((s) => s._id === line.subcategorySelect);
  return sub?.name ? `${base} · ${sub.name}` : base;
}

function newLineId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `ln_${Date.now()}_${Math.floor(Math.random() * 1e9)}`;
}

function manualWithId(id: string): ManualDraft {
  return {
    id,
    kind: "manual",
    categorySelect: "",
    subcategorySelect: "",
    customTitle: "",
    quantity: 1,
    unitPrice: "",
    unitCost: "",
  };
}

function emptyManualDraft(): ManualDraft {
  return manualWithId(newLineId());
}

function LineProfitHint({ line }: { line: DraftLine }) {
  const up = lineUnitPrice(line);
  const uc = lineUnitCost(line);
  const q = lineQty(line);
  if (!Number.isFinite(up)) return null;

  const revenue = up * q;
  const cogs = Number.isFinite(uc) ? uc * q : 0;
  const profit = revenue - cogs;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const missingCost = !Number.isFinite(uc) || uc <= 0;

  return (
    <Banner
      status={missingCost ? "warning" : "success"}
      container="card"
      title={
        <HStack gap={4} wrap="wrap" vAlign="center">
          <Text type="supporting" color="primary">
            Revenue: <strong style={{ fontVariantNumeric: "tabular-nums" }}>{formatPrice(revenue)}</strong>
          </Text>
          <Text type="supporting" color="primary">
            COGS:{" "}
            <strong style={{ fontVariantNumeric: "tabular-nums" }}>
              {Number.isFinite(uc) ? formatPrice(cogs) : "-"}
            </strong>
          </Text>
          <Text type="supporting" color="primary">
            Profit:{" "}
            <strong style={{ fontVariantNumeric: "tabular-nums" }}>
              {formatPrice(profit)}
            </strong>
            {revenue > 0 && Number.isFinite(uc) ? ` (${margin.toFixed(0)}%)` : ""}
          </Text>
        </HStack>
      }
      description={
        missingCost
          ? "Enter cost of goods for this line so revenue reports stay accurate."
          : undefined
      }
    />
  );
}

function buildCatalogLineFromProduct(
  full: Product,
  id?: string,
): CatalogDraft | null {
  if (!full.variants?.length) return null;
  const first = full.variants[0]!;
  const listed =
    typeof first.price === "number" && first.price >= 0
      ? first.price
      : full.price;
  const cost = variantCostFromProduct(full, first.sku);
  return {
    id: id ?? newLineId(),
    kind: "catalog",
    pickLoading: false,
    selectedProduct: full,
    variantSku: first.sku,
    quantity: 1,
    unitPrice: String(listed),
    unitCost: formatCostInput(cost),
  };
}

function QtyInput({
  value,
  onChange,
  min = 1,
  max = 50,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
}) {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText(String(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode="numeric"
      value={text}
      onChange={(e) => {
        const v = e.target.value;
        if (v === "" || /^\d+$/.test(v)) setText(v);
      }}
      onBlur={() => {
        let n = parseInt(text, 10);
        if (!Number.isFinite(n) || n < min) n = min;
        if (n > max) {
          n = max;
          toast.error(`Max quantity is ${max}`);
        }
        setText(String(n));
        onChange(n);
      }}
      aria-label="Quantity"
      style={{
        height: 36,
        width: "100%",
        borderRadius: "var(--radius-element, 8px)",
        border: "1px solid var(--color-border)",
        backgroundColor: "var(--color-background-surface)",
        color: "var(--color-text-primary)",
        paddingInline: 12,
        fontSize: "var(--font-size-sm, 14px)",
        fontVariantNumeric: "tabular-nums",
      }}
    />
  );
}

function CatalogLineCard({
  lineId,
  line,
  index,
  patch,
  onRemove,
  onChangeProduct,
}: {
  lineId: string;
  line: CatalogDraft;
  index: number;
  patch: (id: string, p: Partial<CatalogDraft>) => void;
  onRemove: () => void;
  onChangeProduct: () => void;
}) {
  const product = line.selectedProduct;
  if (!product) return null;

  const variant = product.variants.find((v) => v.sku === line.variantSku);
  const variantLabel = variant
    ? [variant.size, variant.color].filter(Boolean).join(" · ") || variant.sku
    : line.variantSku;

  return (
    <Card padding={4} className="astryx-section-card">
      <VStack gap={3}>
        <HStack gap={3} vAlign="start">
          <div
            style={{
              position: "relative",
              height: 56,
              width: 56,
              flexShrink: 0,
              overflow: "hidden",
              borderRadius: "var(--radius-element, 8px)",
              backgroundColor: "var(--color-background-muted)",
              border: "1px solid var(--color-border)",
            }}
          >
            {product.images[0]?.url ? (
              <Image
                src={product.images[0].url}
                alt=""
                fill
                style={{ objectFit: "cover" }}
                sizes="56px"
              />
            ) : null}
          </div>
          <VStack gap={1} style={{ minWidth: 0, flex: 1 }}>
            <HStack hAlign="between" vAlign="start" gap={2}>
              <VStack gap={0.5} style={{ minWidth: 0 }}>
                <Badge variant="neutral" label={`Item ${index + 1} · Catalog`} />
                <Text
                  type="body"
                  weight="semibold"
                  color="primary"
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {product.name}
                </Text>
                {variantLabel ? (
                  <Text type="supporting" color="secondary">
                    {variantLabel}
                  </Text>
                ) : null}
              </VStack>
              <IconButton
                label="Remove line"
                variant="ghost"
                size="sm"
                icon={<Icon icon={Trash2 as IconType} size="sm" />}
                onClick={onRemove}
              />
            </HStack>
            <div>
              <Button
                label="Change product"
                variant="ghost"
                size="sm"
                onClick={onChangeProduct}
              />
            </div>
          </VStack>
        </HStack>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            {line.pickLoading ? (
              <Text type="supporting" color="secondary">
                Loading variants…
              </Text>
            ) : product.variants.length === 0 ? (
              <Banner
                status="warning"
                container="card"
                title="No variants on this product"
              />
            ) : (
              <Selector
                label={`Variant${product.variants.length > 1 ? ` (${product.variants.length} options)` : ""}`}
                value={line.variantSku}
                onChange={(sku) => {
                  const v = product.variants.find((x) => x.sku === sku);
                  const listed =
                    v && typeof v.price === "number" && v.price >= 0
                      ? v.price
                      : product.price;
                  const cost = variantCostFromProduct(product, sku);
                  patch(lineId, {
                    variantSku: sku,
                    unitPrice: String(listed),
                    unitCost: formatCostInput(cost),
                  });
                }}
                options={product.variants.map((v) => {
                  const label =
                    [v.size, v.color].filter(Boolean).join(" · ") || "Default";
                  return {
                    value: v.sku,
                    label: `${label} - stock ${v.stock}`,
                  };
                })}
              />
            )}
          </div>
          <label style={{ display: "block" }}>
            <Text
              type="label"
              color="primary"
              as="span"
              style={{ display: "block", marginBottom: 6 }}
            >
              Quantity (1–50)
            </Text>
            <QtyInput
              value={line.quantity}
              onChange={(n) => patch(lineId, { quantity: n })}
            />
          </label>
          <TextInput
            label="Selling price (₹)"
            value={line.unitPrice}
            onChange={(val) => patch(lineId, { unitPrice: val })}
            width="100%"
          />
          <div className="sm:col-span-2">
            <TextInput
              label="Cost of goods - COGS (₹) · per unit"
              value={line.unitCost}
              onChange={(val) => patch(lineId, { unitCost: val })}
              placeholder="Purchase cost per unit"
              width="100%"
            />
          </div>
        </div>
        <LineProfitHint line={line} />
      </VStack>
    </Card>
  );
}

function ManualLineEditor({
  lineId,
  line,
  patch,
  shopCategories,
  shopSubcategories,
  categoriesLoading,
}: {
  lineId: string;
  line: ManualDraft;
  patch: (id: string, p: Partial<ManualDraft>) => void;
  shopCategories: Category[];
  shopSubcategories: SubCategory[];
  categoriesLoading: boolean;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const selectedCategory =
    line.categorySelect && line.categorySelect !== OTHER_CATEGORY_VALUE
      ? shopCategories.find((c) => c._id === line.categorySelect)
      : null;
  const subcategoryOptions = subcategoriesForCategory(
    shopSubcategories,
    selectedCategory ?? undefined,
  );
  const previewLabel = lineLabel(line, shopCategories, shopSubcategories);

  return (
    <VStack gap={3}>
      <Selector
        label="Category"
        isDisabled={categoriesLoading}
        value={line.categorySelect}
        onChange={(v) => {
          patch(lineId, {
            categorySelect: v,
            subcategorySelect: "",
            ...(v !== OTHER_CATEGORY_VALUE ? { customTitle: "" } : {}),
          });
        }}
        options={[
          {
            value: "",
            label: categoriesLoading ? "Loading…" : "Choose category…",
          },
          ...shopCategories.map((c) => ({ value: c._id, label: c.name })),
          { value: OTHER_CATEGORY_VALUE, label: "Other - custom description" },
        ]}
      />
      {selectedCategory && subcategoryOptions.length > 0 && (
        <Selector
          label="Subcategory"
          value={line.subcategorySelect}
          onChange={(val) => patch(lineId, { subcategorySelect: val })}
          options={[
            { value: "", label: "All / not specific" },
            ...subcategoryOptions.map((s) => ({ value: s._id, label: s.name })),
          ]}
        />
      )}
      {(line.categorySelect || line.customTitle.trim()) && (
        <Card padding={3} variant="muted">
          <HStack gap={3} vAlign="center">
            {selectedCategory?.image ? (
              <OrderLineThumbnail
                image={selectedCategory.image}
                name={previewLabel}
                isOfflineManual
                className="h-11 w-11 rounded-lg"
                sizes="44px"
              />
            ) : (
              <OfflineLinePlaceholderThumbnail
                className="h-11 w-11 rounded-lg"
                sizes="44px"
              />
            )}
            <VStack gap={0.5} style={{ minWidth: 0 }}>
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
                {previewLabel}
              </Text>
              <Text type="supporting" color="secondary">
                {selectedCategory?.image
                  ? "Category photo on order"
                  : "Fashion placeholder on order (no category photo)"}
              </Text>
            </VStack>
          </HStack>
        </Card>
      )}
      {line.categorySelect === OTHER_CATEGORY_VALUE && (
        <TextInput
          label="Custom description"
          value={line.customTitle}
          onChange={(val) => patch(lineId, { customTitle: val })}
          placeholder="Appears as the line name on the order"
          width="100%"
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label style={{ display: "block" }}>
          <Text
            type="label"
            color="primary"
            as="span"
            style={{ display: "block", marginBottom: 6 }}
          >
            Quantity (1–50)
          </Text>
          <QtyInput
            value={line.quantity}
            onChange={(n) => patch(lineId, { quantity: n })}
          />
        </label>
        <TextInput
          label="Selling price (₹)"
          value={line.unitPrice}
          onChange={(val) => patch(lineId, { unitPrice: val })}
          placeholder="0"
          width="100%"
        />
        <div className="sm:col-span-2">
          <TextInput
            label="Cost of goods - COGS (₹)"
            value={line.unitCost}
            onChange={(val) => patch(lineId, { unitCost: val })}
            placeholder="Purchase cost per unit"
            width="100%"
          />
        </div>
      </div>
      <LineProfitHint line={line} />
    </VStack>
  );
}

export default function AdminChannelOrderClient({
  channel = "offline",
}: {
  channel?: "offline" | "b2b";
}) {
  const isB2b = channel === "b2b";
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [orderSource, setOrderSource] = useState<"stall" | "personal_contact">(
    "stall",
  );
  const [fulfillment, setFulfillment] = useState<
    "delhivery" | "offline_handover"
  >("offline_handover");
  const [paymentMethod, setPaymentMethod] = useState<
    "offline_upi" | "offline_cash"
  >("offline_upi");

  const [lines, setLines] = useState<DraftLine[]>(() => []);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogHits, setCatalogHits] = useState<Product[]>([]);
  const [catalogSearchLoading, setCatalogSearchLoading] = useState(false);
  const [catalogPickLoading, setCatalogPickLoading] = useState(false);
  const [replaceCatalogLineId, setReplaceCatalogLineId] = useState<
    string | null
  >(null);
  const debouncedCatalogSearch = useDebouncedValue(catalogSearch.trim(), 320);
  const catalogSearchRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const pendingScrollLineId = useRef<string | null>(null);
  const [shopCategories, setShopCategories] = useState<Category[]>([]);
  const [shopSubcategories, setShopSubcategories] = useState<SubCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [shipName, setShipName] = useState("");
  const [shipPhone, setShipPhone] = useState("");
  const [shipHouse, setShipHouse] = useState("");
  const [shipStreet, setShipStreet] = useState("");
  const [shipLandmark, setShipLandmark] = useState("");
  const [shipCity, setShipCity] = useState("");
  const [shipState, setShipState] = useState("");
  const [shipPin, setShipPin] = useState("");

  const [notes, setNotes] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [gstin, setGstin] = useState("");
  const [poNumber, setPoNumber] = useState("");

  useEffect(() => {
    let cancelled = false;
    categoryApi
      .getAll({ active: true })
      .then((res) => {
        if (cancelled) return;
        const raw = res.data?.categories;
        const list = Array.isArray(raw) ? raw.filter(isShopCatalogCategory) : [];
        list.sort((a, b) => a.name.localeCompare(b.name));
        setShopCategories(list);
      })
      .catch(() => {
        if (!cancelled) setShopCategories([]);
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAdminCatalogSubcategories()
      .then((list) => {
        if (!cancelled) setShopSubcategories(list.filter((s) => s.isActive));
      })
      .catch(() => {
        if (!cancelled) setShopSubcategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const patchCatalog = useCallback((id: string, p: Partial<CatalogDraft>) => {
    setLines((prev) =>
      prev.map((l) =>
        l.id === id && l.kind === "catalog" ? { ...l, ...p } : l,
      ),
    );
  }, []);

  const patchManual = useCallback((id: string, p: Partial<ManualDraft>) => {
    setLines((prev) =>
      prev.map((l) =>
        l.id === id && l.kind === "manual" ? { ...l, ...p } : l,
      ),
    );
  }, []);

  const removeLine = useCallback((id: string) => {
    setLines((prev) => prev.filter((l) => l.id !== id));
    setReplaceCatalogLineId((cur) => (cur === id ? null : cur));
  }, []);

  useEffect(() => {
    const q = debouncedCatalogSearch;
    if (!q || q.length < 2) {
      setCatalogHits([]);
      setCatalogSearchLoading(false);
      return;
    }
    let cancelled = false;
    setCatalogSearchLoading(true);
    adminApi
      .searchProducts({ q, limit: 14, page: 1, isActive: "true" })
      .then((res) => {
        if (cancelled) return;
        setCatalogHits(res.data.products);
        setCatalogSearchLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setCatalogHits([]);
          setCatalogSearchLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedCatalogSearch]);

  const setLineRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) lineRefs.current.set(id, el);
    else lineRefs.current.delete(id);
  }, []);

  const scrollToLine = useCallback((lineId: string) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const el = lineRefs.current.get(lineId);
        if (!el) return;
        el.scrollIntoView({
          behavior: "smooth",
          block: "start",
          inline: "nearest",
        });
      });
    });
  }, []);

  const scrollToCatalogSearch = useCallback(() => {
    window.requestAnimationFrame(() => {
      catalogSearchRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
        inline: "nearest",
      });
    });
  }, []);

  useEffect(() => {
    const id = pendingScrollLineId.current;
    if (!id) return;
    if (!lines.some((l) => l.id === id)) return;
    pendingScrollLineId.current = null;
    scrollToLine(id);
  }, [lines, scrollToLine]);

  useEffect(() => {
    if (currentStep === 3) {
      scrollToCatalogSearch();
    }
  }, [currentStep, scrollToCatalogSearch]);

  const pickCatalogProduct = useCallback(
    async (p: Product) => {
      setCatalogSearch("");
      setCatalogHits([]);
      setCatalogPickLoading(true);
      try {
        const res = await adminApi.getProductById(p._id);
        const full = res.data.product as Product;
        const built = buildCatalogLineFromProduct(full);
        if (!built) {
          toast.error("This product has no variants.");
          return;
        }
        if (replaceCatalogLineId) {
          setLines((prev) =>
            prev.map((l) =>
              l.id === replaceCatalogLineId && l.kind === "catalog"
                ? { ...built, id: replaceCatalogLineId }
                : l,
            ),
          );
          pendingScrollLineId.current = replaceCatalogLineId;
          setReplaceCatalogLineId(null);
        } else {
          setLines((prev) => [...prev, built]);
          pendingScrollLineId.current = built.id;
        }
      } catch {
        toast.error("Could not load product variants.");
      } finally {
        setCatalogPickLoading(false);
      }
    },
    [replaceCatalogLineId],
  );

  const addManualLine = useCallback(() => {
    const draft = emptyManualDraft();
    pendingScrollLineId.current = draft.id;
    setLines((prev) => [...prev, draft]);
  }, []);

  const step3Subtotal = lines.reduce((sum, line) => {
    const up = lineUnitPrice(line);
    if (!Number.isFinite(up)) return sum;
    return sum + up * lineQty(line);
  }, 0);

  const handleNext = () => {
    if (currentStep === 1) {
      if (customerName.trim().length < 2)
        return toast.error("Enter customer name");
      if (
        email.trim() &&
        !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())
      ) {
        return toast.error("Enter a valid email");
      }
      if (
        phone.trim() &&
        !/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10))
      ) {
        return toast.error("Enter a valid 10-digit mobile number");
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (fulfillment === "delhivery") {
        const pin = shipPin.replace(/\D/g, "").slice(0, 6);
        if (
          !shipStreet.trim() ||
          !shipCity.trim() ||
          !shipState.trim() ||
          !/^\d{6}$/.test(pin)
        ) {
          return toast.error(
            "Complete shipping address for Delhivery (street, city, state, 6-digit PIN)",
          );
        }
        const customerPh = phone.replace(/\D/g, "").slice(-10);
        const shipPh = shipPhone.replace(/\D/g, "").slice(-10);
        const effectivePh = /^[6-9]\d{9}$/.test(shipPh)
          ? shipPh
          : /^[6-9]\d{9}$/.test(customerPh)
            ? customerPh
            : "";
        if (!effectivePh) {
          return toast.error(
            "Add a valid 10-digit phone (customer or shipping) for Delhivery",
          );
        }
      }
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (lines.length === 0) {
        return toast.error("Add at least one product line");
      }
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]!;
        if (line.kind === "catalog") {
          if (line.pickLoading)
            return toast.error(`Line ${i + 1}: still loading variants`);
          if (!line.selectedProduct?._id || !line.variantSku) {
            return toast.error(`Line ${i + 1}: select a product and variant`);
          }
          const up = lineUnitPrice(line);
          if (!Number.isFinite(up))
            return toast.error(`Line ${i + 1}: enter a valid unit price`);
        } else {
          const up = lineUnitPrice(line);
          if (!Number.isFinite(up))
            return toast.error(`Line ${i + 1}: enter a valid unit price`);
          if (!line.categorySelect)
            return toast.error(`Line ${i + 1}: choose a category or Other`);
          if (
            line.categorySelect === OTHER_CATEGORY_VALUE &&
            !line.customTitle.trim()
          ) {
            return toast.error(
              `Line ${i + 1}: enter a custom description for Other`,
            );
          }
        }
      }
      setCurrentStep(4);
    }
  };

  const handleBack = () => setCurrentStep((s) => Math.max(1, s - 1));

  const reviewSubtotal = lines.reduce((sum, line) => {
    const up = lineUnitPrice(line);
    if (!Number.isFinite(up)) return sum;
    return sum + up * lineQty(line);
  }, 0);

  const reviewCogs = lines.reduce((sum, line) => {
    const uc = lineUnitCost(line);
    if (!Number.isFinite(uc)) return sum;
    return sum + uc * lineQty(line);
  }, 0);

  const reviewProfit = reviewSubtotal - reviewCogs;
  const reviewLinesMissingCost = lines.filter(
    (line) => !Number.isFinite(lineUnitCost(line)) || lineUnitCost(line) <= 0,
  ).length;

  const buildPayload = useCallback(():
    | AdminCreateOfflineOrderBody
    | AdminCreateB2bOrderBody
    | null => {
    const name = customerName.trim();
    if (name.length < 2) {
      toast.error("Enter customer name");
      return null;
    }
    const em = email.trim().toLowerCase();
    const ph = phone.replace(/\D/g, "").slice(-10);

    const lineItems: AdminCreateOfflineOrderBody["lineItems"] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      const q = lineQty(line);
      const up = lineUnitPrice(line);
      if (!Number.isFinite(up)) {
        toast.error(`Line ${i + 1}: enter a valid unit price`);
        return null;
      }
      const uc = lineUnitCost(line);
      const costPayload = Number.isFinite(uc) ? uc : 0;
      if (line.kind === "catalog") {
        if (line.pickLoading) {
          toast.error(`Line ${i + 1}: still loading variants`);
          return null;
        }
        if (!line.selectedProduct?._id || !line.variantSku) {
          toast.error(`Line ${i + 1}: select a product and variant`);
          return null;
        }
        lineItems.push({
          type: "catalog",
          productId: line.selectedProduct._id,
          variantSku: line.variantSku,
          quantity: q,
          unitPrice: up,
          unitCost: costPayload,
        });
      } else {
        if (!line.categorySelect) {
          toast.error(`Line ${i + 1}: choose a category or Other`);
          return null;
        }
        if (line.categorySelect === OTHER_CATEGORY_VALUE) {
          const title = line.customTitle.trim();
          if (!title) {
            toast.error(`Line ${i + 1}: enter a custom description for Other`);
            return null;
          }
          lineItems.push({
            type: "manual",
            title,
            quantity: q,
            unitPrice: up,
            unitCost: costPayload,
          });
        } else {
          lineItems.push({
            type: "manual",
            categoryId: line.categorySelect,
            ...(line.subcategorySelect
              ? { subcategoryId: line.subcategorySelect }
              : {}),
            quantity: q,
            unitPrice: up,
            unitCost: costPayload,
          });
        }
      }
    }

    if (lineItems.length === 0) {
      toast.error("Add at least one product line");
      return null;
    }

    let shippingAddress: AdminCreateOfflineOrderBody["shippingAddress"];
    if (fulfillment === "delhivery") {
      const pin = shipPin.replace(/\D/g, "").slice(0, 6);
      if (
        !shipStreet.trim() ||
        !shipCity.trim() ||
        !shipState.trim() ||
        !/^\d{6}$/.test(pin)
      ) {
        toast.error("Complete shipping address for Delhivery");
        return null;
      }
      const shipPh = shipPhone.replace(/\D/g, "").slice(-10);
      const effectivePh = /^[6-9]\d{9}$/.test(shipPh)
        ? shipPh
        : /^[6-9]\d{9}$/.test(ph)
          ? ph
          : "";
      if (!effectivePh) {
        toast.error("Add a valid 10-digit phone for Delhivery shipping");
        return null;
      }
      shippingAddress = {
        name: shipName.trim() || name,
        phone: effectivePh,
        house: shipHouse.trim() || undefined,
        street: shipStreet.trim(),
        landmark: shipLandmark.trim() || undefined,
        city: shipCity.trim(),
        state: shipState.trim(),
        pincode: pin,
        country: "India",
      };
    }

    return {
      customerName: name,
      ...(em ? { email: em } : {}),
      ...(ph && ph.length === 10 && /^[6-9]\d{9}$/.test(ph)
        ? { phone: ph }
        : {}),
      ...(isB2b ? { orderSource: "b2b" as const } : { orderSource }),
      fulfillment,
      paymentMethod,
      lineItems,
      ...(shippingAddress ? { shippingAddress } : {}),
      ...(notes.trim() ? { notes: notes.trim().slice(0, 2000) } : {}),
      ...(isB2b
        ? {
            b2bMeta: {
              ...(companyName.trim()
                ? { companyName: companyName.trim().slice(0, 120) }
                : {}),
              ...(gstin.trim()
                ? { gstin: gstin.trim().toUpperCase().slice(0, 20) }
                : {}),
              ...(poNumber.trim()
                ? { poNumber: poNumber.trim().slice(0, 60) }
                : {}),
            },
          }
        : {}),
    };
  }, [
    customerName,
    email,
    phone,
    lines,
    fulfillment,
    shipPin,
    shipStreet,
    shipCity,
    shipState,
    shipName,
    shipPhone,
    shipHouse,
    shipLandmark,
    orderSource,
    paymentMethod,
    notes,
    isB2b,
    companyName,
    gstin,
    poNumber,
  ]);

  const handleSubmit = async () => {
    if (submitting) return;
    if (!paymentMethod) {
      toast.error("Select a payment method");
      return;
    }
    const body = buildPayload();
    if (!body) return;
    setSubmitting(true);
    try {
      const res = isB2b
        ? await adminApi.createB2bOrder(body as AdminCreateB2bOrderBody)
        : await adminApi.createOfflineOrder(body as AdminCreateOfflineOrderBody);
      const order = res.data?.order as
        | { _id?: string; id?: string }
        | undefined;
      const id = order?._id || order?.id;
      toast.success(
        isB2b
          ? "B2B order created - stock updated"
          : "Offline order created - confirmed & paid",
      );
      if (id) {
        router.push(
          `/admin/orders/${encodeURIComponent(String(id))}${isB2b ? "?newB2b=1" : ""}`,
        );
      } else router.push("/admin/orders");
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message;
      toast.error(
        msg && msg !== "Something went wrong"
          ? msg
          : "Could not create order. Check stock, phone, and line items.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { id: 1, title: "Customer", icon: UserRound },
    { id: 2, title: "Fulfillment", icon: Truck },
    { id: 3, title: "Products", icon: PackageSearch },
    { id: 4, title: "Payment", icon: Wallet },
  ];

  return (
    <AstryxPageFrame gap={5}>
      <div style={{ maxWidth: 896, width: "100%", marginInline: "auto" }}>
        <VStack gap={5}>
          {/* Header */}
          <div className="hidden sm:block">
            <VStack gap={2}>
              <div>
                <Button
                  label="Orders"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={ArrowLeft as IconType} size="sm" />}
                  href="/admin/orders"
                  as={Link}
                />
              </div>
              <AdminPageHeader
                title={isB2b ? "B2B order" : "Offline order"}
                badge={isB2b ? "Wholesale" : "POS"}
                description={
                  isB2b
                    ? "Store catalog sale for wholesale buyers — stock and analytics update automatically"
                    : "Record stall or personal-contact sales step by step"
                }
              />
            </VStack>
          </div>

          {/* Stepper */}
          <AstryxAnimatedItem index={0}>
            <Card padding={4} className="astryx-section-card">
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                }}
              >
                <div
                  aria-hidden
                  style={{
                    pointerEvents: "none",
                    position: "absolute",
                    left: 24,
                    right: 24,
                    top: 18,
                    height: 2,
                    borderRadius: 9999,
                    backgroundColor: "var(--color-border)",
                  }}
                />
                <div
                  aria-hidden
                  style={{
                    pointerEvents: "none",
                    position: "absolute",
                    left: 24,
                    top: 18,
                    height: 2,
                    borderRadius: 9999,
                    backgroundColor: "var(--color-text-primary)",
                    transition: "width 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                    width: `calc(${((currentStep - 1) / (steps.length - 1)) * 100}% - 12px)`,
                    maxWidth: "calc(100% - 48px)",
                  }}
                />
                {steps.map((step) => {
                  const IconComp = step.icon;
                  const isActive = currentStep === step.id;
                  const isCompleted = currentStep > step.id;
                  return (
                    <VStack
                      key={step.id}
                      gap={1.5}
                      hAlign="center"
                      style={{ position: "relative", zIndex: 1, width: 76 }}
                    >
                      <button
                        type="button"
                        aria-current={isActive ? "step" : undefined}
                        aria-label={`${step.title}${
                          isActive
                            ? " (current)"
                            : isCompleted
                              ? " (done)"
                              : ""
                        }`}
                        onClick={() => {
                          if (isCompleted || isActive) setCurrentStep(step.id);
                        }}
                        style={{
                          display: "flex",
                          height: 36,
                          width: 36,
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: 9999,
                          border: `2px solid ${
                            isActive || isCompleted
                              ? "var(--color-text-primary)"
                              : "var(--color-border)"
                          }`,
                          backgroundColor:
                            isActive || isCompleted
                              ? "var(--color-text-primary)"
                              : "var(--color-background-surface)",
                          color:
                            isActive || isCompleted
                              ? "var(--color-background-surface)"
                              : "var(--color-text-secondary)",
                          cursor:
                            isCompleted || isActive ? "pointer" : "default",
                          transition: "all 200ms ease",
                        }}
                      >
                        <Icon
                          icon={(isCompleted && !isActive ? Check : IconComp) as IconType}
                          size="sm"
                        />
                      </button>
                      <Text
                        type="supporting"
                        weight={isActive ? "semibold" : "medium"}
                        color={isActive || isCompleted ? "primary" : "secondary"}
                      >
                        {step.title}
                      </Text>
                    </VStack>
                  );
                })}
              </div>
            </Card>
          </AstryxAnimatedItem>

          {/* Step 1 */}
          {currentStep === 1 && (
            <div key="step-1" className="astryx-panel-switch">
              <Card padding={6} className="astryx-section-card">
                <VStack gap={5}>
                  <Heading level={2} color="primary">
                    Customer Details
                  </Heading>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <TextInput
                        label="Full name"
                        isRequired
                        value={customerName}
                        onChange={setCustomerName}
                        placeholder="e.g. Priya Sharma"
                        width="100%"
                      />
                    </div>
                    <TextInput
                      label="Email (Optional)"
                      type="email"
                      value={email}
                      onChange={setEmail}
                      placeholder="customer@email.com"
                      width="100%"
                    />
                    <TextInput
                      label="Phone (Optional)"
                      type="tel"
                      value={phone}
                      onChange={setPhone}
                      placeholder="10-digit mobile"
                      width="100%"
                    />
                  </div>
                  {isB2b ? (
                    <>
                      <Divider />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <TextInput
                            label="Company / buyer name"
                            value={companyName}
                            onChange={setCompanyName}
                            placeholder="e.g. Mehta Textiles Pvt Ltd"
                            width="100%"
                          />
                        </div>
                        <TextInput
                          label="GSTIN (optional)"
                          value={gstin}
                          onChange={(val) => setGstin(val.toUpperCase())}
                          placeholder="22AAAAA0000A1Z5"
                          width="100%"
                        />
                        <TextInput
                          label="PO number (optional)"
                          value={poNumber}
                          onChange={setPoNumber}
                          placeholder="Purchase order ref"
                          width="100%"
                        />
                      </div>
                    </>
                  ) : null}
                  <Divider />
                  <HStack hAlign="end">
                    <Button
                      label="Next →"
                      variant="primary"
                      onClick={handleNext}
                    />
                  </HStack>
                </VStack>
              </Card>
            </div>
          )}

          {/* Step 2 */}
          {currentStep === 2 && (
            <div key="step-2" className="astryx-panel-switch">
              <Card padding={6} className="astryx-section-card">
                <VStack gap={5}>
                  <Heading level={2} color="primary">
                    Order Context &amp; Fulfillment
                  </Heading>

                  <VStack gap={2}>
                    {!isB2b ? (
                      <>
                        <Text type="label" color="primary">
                          Order source
                        </Text>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Button
                            label="Stall / POS"
                            variant={orderSource === "stall" ? "primary" : "secondary"}
                            size="lg"
                            width="100%"
                            icon={<Icon icon={Store as IconType} size="sm" />}
                            onClick={() => setOrderSource("stall")}
                          />
                          <Button
                            label="Personal contact"
                            variant={
                              orderSource === "personal_contact"
                                ? "primary"
                                : "secondary"
                            }
                            size="lg"
                            width="100%"
                            icon={<Icon icon={UserRound as IconType} size="sm" />}
                            onClick={() => setOrderSource("personal_contact")}
                          />
                        </div>
                      </>
                    ) : (
                      <Banner
                        status="info"
                        container="card"
                        title="B2B wholesale order - catalog lines reduce store inventory and appear under B2B in analytics."
                      />
                    )}
                  </VStack>

                  <Divider />

                  <VStack gap={2}>
                    <Text type="label" color="primary">
                      Fulfillment Method
                    </Text>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Button
                        label="Delhivery"
                        variant={fulfillment === "delhivery" ? "primary" : "secondary"}
                        size="lg"
                        width="100%"
                        icon={<Icon icon={Truck as IconType} size="sm" />}
                        onClick={() => setFulfillment("delhivery")}
                      />
                      <Button
                        label="Handover"
                        variant={
                          fulfillment === "offline_handover"
                            ? "primary"
                            : "secondary"
                        }
                        size="lg"
                        width="100%"
                        icon={<Icon icon={HandIcon as IconType} size="sm" />}
                        onClick={() => setFulfillment("offline_handover")}
                      />
                    </div>
                  </VStack>

                  {fulfillment === "delhivery" && (
                    <Card padding={4} variant="muted">
                      <VStack gap={4}>
                        <HStack gap={2} vAlign="center">
                          <Icon icon={MapPin as IconType} size="sm" color="warning" />
                          <Text type="body" weight="semibold" color="primary">
                            Shipping Details for Delhivery Integration
                          </Text>
                        </HStack>
                        <Divider />
                        <div className="grid gap-4 sm:grid-cols-2">
                          <TextInput
                            label="Recipient name"
                            value={shipName}
                            onChange={setShipName}
                            placeholder="Defaults to customer name"
                            width="100%"
                          />
                          <TextInput
                            label="Phone"
                            type="tel"
                            value={shipPhone}
                            onChange={setShipPhone}
                            placeholder="10-digit"
                            width="100%"
                          />
                          <div className="sm:col-span-2">
                            <TextInput
                              label="Flat / house (optional)"
                              value={shipHouse}
                              onChange={setShipHouse}
                              width="100%"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <TextInput
                              label="Street / area"
                              isRequired
                              value={shipStreet}
                              onChange={setShipStreet}
                              width="100%"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <TextInput
                              label="Landmark (optional)"
                              value={shipLandmark}
                              onChange={setShipLandmark}
                              width="100%"
                            />
                          </div>
                          <TextInput
                            label="City"
                            isRequired
                            value={shipCity}
                            onChange={setShipCity}
                            width="100%"
                          />
                          <TextInput
                            label="State"
                            isRequired
                            value={shipState}
                            onChange={setShipState}
                            width="100%"
                          />
                          <div className="sm:col-span-2">
                            <TextInput
                              label="PIN code"
                              isRequired
                              value={shipPin}
                              onChange={(val) =>
                                setShipPin(val.replace(/\D/g, "").slice(0, 6))
                              }
                              placeholder="6 digits"
                              width="100%"
                            />
                          </div>
                        </div>
                      </VStack>
                    </Card>
                  )}

                  <Divider />
                  <HStack hAlign="between">
                    <Button
                      label="← Back"
                      variant="secondary"
                      onClick={handleBack}
                    />
                    <Button
                      label="Next →"
                      variant="primary"
                      onClick={handleNext}
                    />
                  </HStack>
                </VStack>
              </Card>
            </div>
          )}

          {/* Step 3 */}
          {currentStep === 3 && (
            <div key="step-3" className="astryx-panel-switch">
              <Card padding={0} className="astryx-section-card" style={{ overflow: "visible" }}>
                <div
                  className="astryx-sticky-surface"
                  style={{
                    position: "sticky",
                    top: 0,
                    zIndex: 40,
                    padding: "var(--spacing-5, 20px)",
                    backgroundColor: "var(--color-background-surface)",
                  }}
                >
                  <VStack gap={3}>
                    <Stack
                      direction="horizontal"
                      vAlign="end"
                      hAlign="between"
                      gap={3}
                      wrap="wrap"
                    >
                      <VStack gap={0.5}>
                        <Heading level={2} color="primary">
                          Products &amp; prices
                        </Heading>
                        <Text type="supporting" color="secondary">
                          Search once at top - pick product, set qty &amp; price
                          on the line below.
                        </Text>
                      </VStack>
                      <HStack gap={2} vAlign="center">
                        <Badge
                          variant="neutral"
                          label={`${lines.length} item${lines.length === 1 ? "" : "s"}`}
                        />
                        {lines.length > 0 ? (
                          <Badge
                            variant="info"
                            label={formatPrice(step3Subtotal)}
                          />
                        ) : null}
                      </HStack>
                    </Stack>

                    <div
                      ref={catalogSearchRef}
                      style={{ position: "relative", zIndex: 50 }}
                    >
                      {replaceCatalogLineId ? (
                        <div style={{ marginBottom: 8 }}>
                          <Banner
                            status="warning"
                            container="card"
                            title="Replacing item - pick a new product from search"
                            endContent={
                              <Button
                                label="cancel"
                                variant="ghost"
                                size="sm"
                                onClick={() => setReplaceCatalogLineId(null)}
                              />
                            }
                          />
                        </div>
                      ) : null}
                      <TextInput
                        label="Search catalog product"
                        isLabelHidden
                        type="search"
                        value={catalogSearch}
                        onChange={setCatalogSearch}
                        placeholder="Search catalog product to add…"
                        isLoading={catalogSearchLoading || catalogPickLoading}
                        startIcon={<Icon icon={Search as IconType} size="sm" />}
                        width="100%"
                      />
                      {catalogHits.length > 0 ? (
                        <ul
                          role="listbox"
                          className={cn(hideScrollbarCls)}
                          style={{
                            position: "absolute",
                            zIndex: 200,
                            marginTop: 4,
                            width: "100%",
                            maxHeight: 240,
                            overflow: "auto",
                            borderRadius: "var(--radius-element, 8px)",
                            border: "1px solid var(--color-border)",
                            backgroundColor: "var(--color-background-surface)",
                            boxShadow: "var(--shadow-low, 0 8px 24px -8px rgba(0,0,0,0.12))",
                            listStyle: "none",
                            padding: 0,
                          }}
                        >
                          {catalogHits.map((p) => (
                            <li key={p._id} className="astryx-row-interactive">
                              <button
                                type="button"
                                role="option"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => pickCatalogProduct(p)}
                                style={{
                                  display: "flex",
                                  width: "100%",
                                  alignItems: "center",
                                  gap: 12,
                                  padding: "10px 12px",
                                  textAlign: "left",
                                  background: "transparent",
                                  border: 0,
                                  cursor: "pointer",
                                }}
                              >
                                <div
                                  style={{
                                    position: "relative",
                                    height: 44,
                                    width: 44,
                                    flexShrink: 0,
                                    overflow: "hidden",
                                    borderRadius: 6,
                                    backgroundColor: "var(--color-background-muted)",
                                  }}
                                >
                                  {p.images[0]?.url ? (
                                    <Image
                                      src={p.images[0].url}
                                      alt=""
                                      fill
                                      style={{ objectFit: "cover" }}
                                      sizes="44px"
                                    />
                                  ) : null}
                                </div>
                                <Text
                                  type="body"
                                  weight="medium"
                                  color="primary"
                                  style={{
                                    flex: 1,
                                    minWidth: 0,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {p.name}
                                </Text>
                                <Text
                                  type="supporting"
                                  color="secondary"
                                  hasTabularNumbers
                                >
                                  {formatPrice(p.price)}
                                </Text>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <div>
                      <Button
                        label="Custom category line"
                        variant="secondary"
                        size="sm"
                        icon={<Icon icon={Plus as IconType} size="sm" />}
                        onClick={addManualLine}
                      />
                    </div>
                  </VStack>
                </div>

                <Divider />

                <div
                  style={{
                    padding: "var(--spacing-5, 20px)",
                    minHeight: 120,
                  }}
                >
                  {lines.length === 0 ? (
                    <AstryxEmptyCard
                      icon={<Icon icon={PackageSearch as IconType} size="lg" />}
                      title="No items yet"
                      description="Type a product name in the search above, or add a custom category line for non-catalog items."
                      isCompact
                    />
                  ) : (
                    <VStack gap={3}>
                      {lines.map((line, idx) => (
                        <div
                          key={line.id}
                          ref={(el) => setLineRef(line.id, el)}
                          className="scroll-mt-36 scroll-mb-32"
                        >
                          {line.kind === "catalog" ? (
                            line.selectedProduct ? (
                              <CatalogLineCard
                                lineId={line.id}
                                line={line}
                                index={idx}
                                patch={patchCatalog}
                                onRemove={() => removeLine(line.id)}
                                onChangeProduct={() => {
                                  setReplaceCatalogLineId(line.id);
                                  scrollToCatalogSearch();
                                  toast("Search above to replace this product", {
                                    icon: "↩️",
                                  });
                                }}
                              />
                            ) : null
                          ) : (
                            <Card padding={4} variant="muted">
                              <VStack gap={3}>
                                <HStack hAlign="between" vAlign="center">
                                  <Badge
                                    variant="purple"
                                    label={`Item ${idx + 1} · Custom`}
                                  />
                                  <IconButton
                                    label="Remove line"
                                    variant="ghost"
                                    size="sm"
                                    icon={<Icon icon={Trash2 as IconType} size="sm" />}
                                    onClick={() => removeLine(line.id)}
                                  />
                                </HStack>
                                <ManualLineEditor
                                  lineId={line.id}
                                  line={line}
                                  patch={patchManual}
                                  shopCategories={shopCategories}
                                  shopSubcategories={shopSubcategories}
                                  categoriesLoading={categoriesLoading}
                                  onRemove={() => removeLine(line.id)}
                                  canRemove={false}
                                />
                              </VStack>
                            </Card>
                          )}
                        </div>
                      ))}
                    </VStack>
                  )}
                </div>

                <Divider />

                <div
                  className="astryx-sticky-surface"
                  style={{
                    position: "sticky",
                    bottom: 0,
                    zIndex: 30,
                    padding: "var(--spacing-4, 16px) var(--spacing-5, 20px)",
                    backgroundColor: "var(--color-background-surface)",
                  }}
                >
                  <HStack hAlign="between" vAlign="center" gap={3}>
                    <Button
                      label="← Back"
                      variant="secondary"
                      onClick={handleBack}
                    />
                    <Text
                      type="supporting"
                      color="secondary"
                      hasTabularNumbers
                      className="hidden sm:block"
                    >
                      {lines.length > 0
                        ? `${lines.length} items · ${formatPrice(step3Subtotal)}`
                        : "Add items to continue"}
                    </Text>
                    <Button
                      label="Next →"
                      variant="primary"
                      onClick={handleNext}
                    />
                  </HStack>
                </div>
              </Card>
            </div>
          )}

          {/* Step 4 */}
          {currentStep === 4 && (
            <div key="step-4" className="astryx-panel-switch">
              <Card padding={6} className="astryx-section-card">
                <VStack gap={5}>
                  <VStack gap={1}>
                    <Heading level={2} color="primary">
                      Payment &amp; confirm
                    </Heading>
                    <Text type="supporting" color="secondary">
                      Choose how the customer paid, review the order, then
                      create it.
                    </Text>
                  </VStack>

                  <VStack gap={2}>
                    <Text type="label" color="primary">
                      Payment method
                    </Text>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Card
                        padding={4}
                        className={cn(
                          "astryx-interactive-card",
                          paymentMethod === "offline_upi" && "astryx-spotlight-card",
                        )}
                        onClick={() => setPaymentMethod("offline_upi")}
                        style={{
                          cursor: "pointer",
                          borderColor:
                            paymentMethod === "offline_upi"
                              ? "var(--color-text-primary)"
                              : undefined,
                        }}
                      >
                        <HStack gap={3} vAlign="center">
                          <span
                            style={{
                              display: "inline-flex",
                              height: 40,
                              width: 40,
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: "var(--radius-element, 8px)",
                              backgroundColor:
                                paymentMethod === "offline_upi"
                                  ? "var(--color-text-primary)"
                                  : "var(--color-background-muted)",
                              color:
                                paymentMethod === "offline_upi"
                                  ? "var(--color-background-surface)"
                                  : "var(--color-text-secondary)",
                            }}
                          >
                            <Icon icon={Smartphone as IconType} size="sm" />
                          </span>
                          <VStack gap={0} style={{ flex: 1 }}>
                            <Text type="body" weight="semibold" color="primary">
                              UPI
                            </Text>
                            <Text type="supporting" color="secondary">
                              Paid at sale via UPI
                            </Text>
                          </VStack>
                          {paymentMethod === "offline_upi" ? (
                            <Icon icon={Check as IconType} size="sm" color="primary" />
                          ) : null}
                        </HStack>
                      </Card>

                      <Card
                        padding={4}
                        className={cn(
                          "astryx-interactive-card",
                          paymentMethod === "offline_cash" && "astryx-spotlight-card",
                        )}
                        onClick={() => setPaymentMethod("offline_cash")}
                        style={{
                          cursor: "pointer",
                          borderColor:
                            paymentMethod === "offline_cash"
                              ? "var(--color-text-primary)"
                              : undefined,
                        }}
                      >
                        <HStack gap={3} vAlign="center">
                          <span
                            style={{
                              display: "inline-flex",
                              height: 40,
                              width: 40,
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: "var(--radius-element, 8px)",
                              backgroundColor:
                                paymentMethod === "offline_cash"
                                  ? "var(--color-text-primary)"
                                  : "var(--color-background-muted)",
                              color:
                                paymentMethod === "offline_cash"
                                  ? "var(--color-background-surface)"
                                  : "var(--color-text-secondary)",
                            }}
                          >
                            <Icon icon={Banknote as IconType} size="sm" />
                          </span>
                          <VStack gap={0} style={{ flex: 1 }}>
                            <Text type="body" weight="semibold" color="primary">
                              Cash
                            </Text>
                            <Text type="supporting" color="secondary">
                              Paid at sale in cash
                            </Text>
                          </VStack>
                          {paymentMethod === "offline_cash" ? (
                            <Icon icon={Check as IconType} size="sm" color="primary" />
                          ) : null}
                        </HStack>
                      </Card>
                    </div>
                  </VStack>

                  <TextArea
                    label="Internal notes (optional)"
                    value={notes}
                    onChange={setNotes}
                    rows={3}
                    placeholder="Reference for your team..."
                    width="100%"
                  />

                  <Card padding={4} variant="muted">
                    <VStack gap={3}>
                      <Heading level={3} color="primary">
                        Order summary
                      </Heading>
                      <VStack gap={2}>
                        <HStack hAlign="between" gap={3}>
                          <Text type="supporting" color="secondary">Customer</Text>
                          <Text type="body" weight="medium" color="primary">
                            {customerName || "-"}
                          </Text>
                        </HStack>
                        <HStack hAlign="between" gap={3}>
                          <Text type="supporting" color="secondary">Source</Text>
                          <Text type="body" weight="medium" color="primary">
                            {isB2b
                              ? "B2B wholesale"
                              : orderSource === "stall"
                                ? "Stall / POS"
                                : "Personal"}
                          </Text>
                        </HStack>
                        <HStack hAlign="between" gap={3}>
                          <Text type="supporting" color="secondary">Fulfillment</Text>
                          <Text type="body" weight="medium" color="primary">
                            {fulfillment === "delhivery"
                              ? "Delhivery"
                              : "In-person handover"}
                          </Text>
                        </HStack>
                        <HStack hAlign="between" gap={3}>
                          <Text type="supporting" color="secondary">Payment</Text>
                          <Text type="body" weight="medium" color="primary">
                            {paymentMethod === "offline_upi" ? "UPI" : "Cash"}
                          </Text>
                        </HStack>
                      </VStack>

                      <Divider />

                      <VStack gap={2}>
                        {lines.map((line, idx) => {
                          const up = lineUnitPrice(line);
                          const uc = lineUnitCost(line);
                          const q = lineQty(line);
                          const revenue = Number.isFinite(up) ? up * q : 0;
                          const cogs = Number.isFinite(uc) ? uc * q : 0;
                          const profit = revenue - cogs;
                          return (
                            <VStack key={line.id} gap={0.5}>
                              <HStack hAlign="between" gap={3}>
                                <Text type="body" color="secondary" style={{ minWidth: 0 }}>
                                  #{idx + 1}{" "}
                                  {lineLabel(line, shopCategories, shopSubcategories)}{" "}
                                  × {q}
                                </Text>
                                <Text type="body" weight="medium" color="primary" hasTabularNumbers>
                                  {Number.isFinite(up) ? formatPrice(revenue) : "-"}
                                </Text>
                              </HStack>
                              <HStack hAlign="between" gap={3} style={{ paddingLeft: 16 }}>
                                <Text type="supporting" color="secondary">COGS</Text>
                                <Text type="supporting" color="secondary" hasTabularNumbers>
                                  {Number.isFinite(uc) ? formatPrice(cogs) : "-"}
                                </Text>
                              </HStack>
                              <HStack hAlign="between" gap={3} style={{ paddingLeft: 16 }}>
                                <Text
                                  type="supporting"
                                  style={{ color: "var(--color-text-success)" }}
                                >
                                  Line profit
                                </Text>
                                <Text
                                  type="supporting"
                                  weight="medium"
                                  hasTabularNumbers
                                  style={{ color: "var(--color-text-success)" }}
                                >
                                  {Number.isFinite(up) && Number.isFinite(uc)
                                    ? formatPrice(profit)
                                    : "-"}
                                </Text>
                              </HStack>
                            </VStack>
                          );
                        })}
                      </VStack>

                      <Divider />

                      <VStack gap={1.5}>
                        <HStack hAlign="between">
                          <Text type="body" weight="semibold" color="primary">
                            Total revenue
                          </Text>
                          <Text type="large" weight="semibold" color="primary" hasTabularNumbers>
                            {formatPrice(reviewSubtotal)}
                          </Text>
                        </HStack>
                        <HStack hAlign="between">
                          <Text type="body" color="secondary">Total COGS</Text>
                          <Text type="body" weight="medium" color="secondary" hasTabularNumbers>
                            {formatPrice(reviewCogs)}
                          </Text>
                        </HStack>
                        <HStack hAlign="between">
                          <Text
                            type="body"
                            weight="semibold"
                            style={{ color: "var(--color-text-success)" }}
                          >
                            Gross profit
                          </Text>
                          <Text
                            type="body"
                            weight="semibold"
                            hasTabularNumbers
                            style={{ color: "var(--color-text-success)" }}
                          >
                            {formatPrice(reviewProfit)}
                          </Text>
                        </HStack>
                      </VStack>

                      {reviewLinesMissingCost > 0 ? (
                        <Banner
                          status="warning"
                          container="card"
                          title={`${reviewLinesMissingCost} line${reviewLinesMissingCost > 1 ? "s" : ""} have no cost of goods - profit may be overstated on the revenue page.`}
                        />
                      ) : null}

                      <Text type="supporting" color="secondary">
                        Order will be saved as <strong>confirmed &amp; paid</strong>
                        {fulfillment === "offline_handover"
                          ? " and marked delivered"
                          : ""}
                        .
                      </Text>
                    </VStack>
                  </Card>

                  <Divider />

                  <HStack hAlign="between" vAlign="center" gap={3}>
                    <Button
                      label="← Back"
                      variant="secondary"
                      isDisabled={submitting}
                      onClick={handleBack}
                    />
                    <Button
                      label="Create order"
                      variant="primary"
                      isLoading={submitting}
                      isDisabled={!paymentMethod || reviewSubtotal < 0}
                      onClick={() => void handleSubmit()}
                    />
                  </HStack>
                </VStack>
              </Card>
            </div>
          )}
        </VStack>
      </div>
    </AstryxPageFrame>
  );
}
