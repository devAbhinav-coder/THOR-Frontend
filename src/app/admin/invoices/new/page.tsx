"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Printer,
  Save,
  Trash2,
  RotateCcw,
  Eye,
  EyeOff,
  Building2,
  User2,
  Package,
  StickyNote,
  Calculator,
  Search,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import SalesInvoiceDocument, {
  type BuyerDetails,
  type InvoiceMeta,
  type SellerDetails,
} from "@/components/admin/SalesInvoiceDocument";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { adminApi } from "@/lib/api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import {
  computeLine,
  computeTotals,
  emptyLine,
  formatINRMoney,
  GST_RATE_PRESETS,
  suggestInvoiceNumber,
  UNIT_OPTIONS,
  type InvoiceLine,
  type TaxMode,
  type UnitValue,
} from "@/lib/invoiceCalc";
import { getInvoice, saveInvoice } from "@/lib/invoiceStore";

const DEFAULT_SELLER: SellerDetails = {
  name: "The House of Rani",
  address: "Amrapali Princely State Sector 76, Noida, Uttar Pradesh 201301",
  email: "support@thehouseofrani.com",
  phone: "+91 8340311033",
  gstin: "10CCLPR1131E1Z6",
  state: "Uttar Pradesh",
};

const DEFAULT_BUYER: BuyerDetails = {
  name: "",
  companyName: "",
  gstin: "",
  pan: "",
  address: "",
  state: "",
  phone: "",
  email: "",
};

/** Common Indian states for the place-of-supply dropdown (admin can free-type if missing). */
const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

const nativeInputStyle: React.CSSProperties = {
  height: 36,
  width: "100%",
  borderRadius: "var(--radius-element, 8px)",
  border: "1px solid var(--color-border)",
  backgroundColor: "var(--color-background-surface)",
  color: "var(--color-text-primary)",
  paddingInline: 12,
  fontSize: "var(--font-size-sm, 14px)",
};

function newLineId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ln_${Date.now()}_${Math.floor(Math.random() * 1e9)}`;
}

function todayIso(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function makeInitialMeta(): InvoiceMeta {
  return {
    invoiceNumber: suggestInvoiceNumber(),
    invoiceDate: todayIso(),
    dueDate: "",
    poNumber: "",
    notes: "",
    terms:
      "1. Payment due within the agreed terms.\n2. Goods once sold will be returned only as per our return policy.\n3. Subject to Noida jurisdiction.",
    taxMode: "cgst_sgst",
    showHsn: true,
    showDiscount: true,
    showGstColumn: true,
  };
}

type PendingB2bOrder = {
  _id: string;
  orderNumber: string;
  total: number;
  createdAt: string;
  companyName?: string;
  gstin?: string;
  buyerName?: string;
};

function B2bOrderImportPanel({ hidden }: { hidden?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query.trim(), 320);
  const [orders, setOrders] = useState<PendingB2bOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [creatingFor, setCreatingFor] = useState<string | null>(null);

  useEffect(() => {
    if (hidden) return;
    let cancelled = false;
    setLoading(true);
    adminApi
      .listB2bOrdersPendingTaxInvoice({
        search: debounced || undefined,
        limit: 20,
      })
      .then((res) => {
        if (!cancelled) setOrders(res.data.orders as PendingB2bOrder[]);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, hidden]);

  if (hidden) return null;

  return (
    <div className="print-hidden">
      <AstryxSection
        title="Create from B2B order"
        subtitle="Pick a wholesale order (THOR-…) to issue a GST bill with its own INV- number. Stock is unchanged"
        icon={Building2 as IconType}
        actions={
          <div style={{ width: 260, maxWidth: "100%" }}>
            <TextInput
              label="Search order, company, GSTIN"
              isLabelHidden
              type="search"
              value={query}
              onChange={setQuery}
              placeholder="Search order, company, GSTIN"
              startIcon={<Icon icon={Search as IconType} size="sm" />}
              size="sm"
              width="100%"
            />
          </div>
        }
        index={0}
      >
        <div
          style={{
            maxHeight: 224,
            overflow: "auto",
            borderRadius: "var(--radius-element, 8px)",
            border: "1px solid var(--color-border)",
          }}
        >
          {loading ? (
            <HStack gap={2} vAlign="center" hAlign="center" style={{ padding: 24 }}>
              <Icon icon={Loader2 as IconType} size="sm" color="secondary" />
              <Text type="body" color="secondary">
                Loading B2B orders…
              </Text>
            </HStack>
          ) : orders.length === 0 ? (
            <div style={{ padding: 16 }}>
              <Text type="body" color="secondary">
                No B2B orders waiting for a tax invoice
                {debounced ? ` matching “${debounced}”` : ""}.
              </Text>
            </div>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {orders.map((order, idx) => (
                <li key={order._id} className="astryx-row-interactive">
                  {idx > 0 ? <Divider /> : null}
                  <div style={{ padding: "12px 16px" }}>
                    <Stack
                      direction="horizontal"
                      vAlign="center"
                      hAlign="between"
                      gap={3}
                      wrap="wrap"
                    >
                      <VStack gap={0.5} style={{ minWidth: 0 }}>
                        <Text type="body" weight="semibold" color="primary">
                          {order.orderNumber}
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
                          {order.companyName?.trim() ||
                            order.buyerName?.trim() ||
                            "Buyer"}
                          {order.gstin ? ` • ${order.gstin}` : ""}
                        </Text>
                        <Text type="supporting" color="secondary" hasTabularNumbers>
                          {formatINRMoney(order.total)} •{" "}
                          {new Date(order.createdAt).toLocaleDateString("en-IN")}
                        </Text>
                      </VStack>
                      <Button
                        label="Use this order"
                        variant="secondary"
                        size="sm"
                        isLoading={creatingFor === order._id}
                        onClick={async () => {
                          setCreatingFor(order._id);
                          try {
                            const res = await adminApi.createTaxInvoiceFromOrder(
                              order._id,
                            );
                            toast.success(
                              `Invoice created from ${order.orderNumber}`,
                            );
                            router.push(
                              `/admin/invoices/new?id=${encodeURIComponent(res.data.invoice.id)}`,
                            );
                          } catch (e: unknown) {
                            toast.error(
                              (e as { message?: string })?.message ||
                                "Could not create invoice from this order",
                            );
                          } finally {
                            setCreatingFor(null);
                          }
                        }}
                      />
                    </Stack>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AstryxSection>
    </div>
  );
}

export default function NewSalesInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const [hydrating, setHydrating] = useState<boolean>(Boolean(editId));
  const hydrateGenRef = useRef(0);
  const [persistedId, setPersistedId] = useState<string | null>(null);
  const [recordCreatedAt, setRecordCreatedAt] = useState<string | null>(null);

  const [seller, setSeller] = useState<SellerDetails>(DEFAULT_SELLER);
  const [buyer, setBuyer] = useState<BuyerDetails>(DEFAULT_BUYER);
  const [meta, setMeta] = useState<InvoiceMeta>(() => makeInitialMeta());
  const [lines, setLines] = useState<InvoiceLine[]>(() => [
    emptyLine(newLineId()),
  ]);

  const [previewOpenMobile, setPreviewOpenMobile] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  /* ── Hydrate when editing an existing saved invoice ───────────────── */
  useEffect(() => {
    if (!editId) {
      setHydrating(false);
      return;
    }
    const runId = ++hydrateGenRef.current;
    setHydrating(true);
    (async () => {
      try {
        const found = await getInvoice(editId);
        if (runId !== hydrateGenRef.current) return;
        if (found) {
          setSeller({
            ...DEFAULT_SELLER,
            ...(typeof found.seller === "object" && found.seller
              ? (found.seller as Partial<SellerDetails>)
              : {}),
          });
          setBuyer({
            ...DEFAULT_BUYER,
            ...(typeof found.buyer === "object" && found.buyer
              ? (found.buyer as Partial<BuyerDetails>)
              : {}),
          });
          setMeta({
            ...makeInitialMeta(),
            ...(typeof found.meta === "object" && found.meta
              ? (found.meta as Partial<InvoiceMeta>)
              : {}),
          } as InvoiceMeta);
          const rawLines = found.lines;
          const lineSource = Array.isArray(rawLines) ? rawLines : [];
          const hydrated: InvoiceLine[] = lineSource.map((l) => ({
            id: newLineId(),
            description: l.description ?? "",
            hsn: l.hsn ?? "",
            unit: l.unit,
            customUnit: l.customUnit ?? "",
            qty: l.qty ?? 0,
            rate: l.rate ?? 0,
            discountPct: l.discountPct ?? 0,
            gstPct: l.gstPct ?? 0,
          }));
          setLines(hydrated.length > 0 ? hydrated : [emptyLine(newLineId())]);
          setPersistedId(found.id);
          setRecordCreatedAt(
            typeof found.createdAt === "string" ? found.createdAt : null,
          );
        } else {
          toast.error("Invoice not found - starting a new one.");
        }
      } catch {
        if (runId === hydrateGenRef.current) {
          toast.error("Could not load this invoice.");
        }
      } finally {
        if (runId === hydrateGenRef.current) setHydrating(false);
      }
    })();
    return () => {
      hydrateGenRef.current += 1;
    };
  }, [editId]);

  /* ── Shorter browser print header ── */
  const printTitlePrevRef = useRef<string | null>(null);
  useEffect(() => {
    const shortTitle = meta.invoiceNumber?.trim()
      ? `Invoice ${meta.invoiceNumber.trim()}`
      : "Invoice";
    const onBeforePrint = () => {
      printTitlePrevRef.current = document.title;
      document.title = shortTitle;
    };
    const onAfterPrint = () => {
      if (printTitlePrevRef.current != null) {
        document.title = printTitlePrevRef.current;
        printTitlePrevRef.current = null;
      }
    };
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [meta.invoiceNumber]);

  /* ── Line CRUD ────────────────────────────────────────────────────── */
  const patchLine = useCallback((id: string, patch: Partial<InvoiceLine>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const addLine = useCallback(() => {
    setLines((prev) => [...prev, emptyLine(newLineId())]);
  }, []);

  const removeLine = useCallback((id: string) => {
    setLines((prev) => {
      if (prev.length <= 1) return [emptyLine(newLineId())];
      return prev.filter((l) => l.id !== id);
    });
  }, []);

  const duplicateLine = useCallback((id: string) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx < 0) return prev;
      const original = prev[idx]!;
      const copy: InvoiceLine = { ...original, id: newLineId() };
      const next = prev.slice();
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }, []);

  /* ── Totals ── */
  const totals = useMemo(() => {
    const safeLines = Array.isArray(lines) ? lines : [];
    return computeTotals(safeLines, meta.taxMode);
  }, [lines, meta.taxMode]);

  /* ── Validators ── */
  const validate = useCallback((): string | null => {
    if (!meta.invoiceNumber.trim()) return "Enter an invoice number.";
    if (!meta.invoiceDate) return "Pick an invoice date.";
    if (lines.every((l) => !l.description.trim() && l.qty * l.rate === 0)) {
      return "Add at least one line with a description or a qty × rate value.";
    }
    return null;
  }, [meta.invoiceNumber, meta.invoiceDate, lines]);

  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async (): Promise<boolean> => {
    const err = validate();
    if (err) {
      toast.error(err);
      return false;
    }
    setSaving(true);
    try {
      const saved = await saveInvoice({
        id: persistedId ?? undefined,
        seller,
        buyer,
        meta,
        lines,
      });
      setPersistedId(saved.id);
      setRecordCreatedAt(saved.createdAt ?? saved.updatedAt ?? null);
      toast.success("Invoice saved");
      return true;
    } catch (e: unknown) {
      const msg =
        (e as { message?: string })?.message ||
        "Could not save invoice. Try again.";
      toast.error(msg);
      return false;
    } finally {
      setSaving(false);
    }
  }, [validate, persistedId, seller, buyer, meta, lines]);

  const handlePrint = useCallback(() => {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    window.print();
  }, [validate]);

  const handleSaveAndPrint = useCallback(async () => {
    const ok = await handleSave();
    if (!ok) return;
    setTimeout(() => handlePrint(), 60);
  }, [handleSave, handlePrint]);

  const handleReset = useCallback(() => {
    if (!confirm("Clear the form and start a fresh invoice?")) return;
    setSeller(DEFAULT_SELLER);
    setBuyer(DEFAULT_BUYER);
    setMeta(makeInitialMeta());
    setLines([emptyLine(newLineId())]);
    setPersistedId(null);
    setRecordCreatedAt(null);
    router.replace("/admin/invoices/new");
  }, [router]);

  const handleScrollPreview = useCallback(() => {
    setPreviewOpenMobile(true);
    requestAnimationFrame(() => {
      previewRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, []);

  if (hydrating) {
    return (
      <AstryxPageFrame>
        <Text type="body" color="secondary">
          Loading invoice…
        </Text>
      </AstryxPageFrame>
    );
  }

  return (
    <div style={{ paddingBottom: "calc(7.25rem + env(safe-area-inset-bottom, 0px))" }}>
      <AstryxPageFrame gap={5}>
        <div className="print-hidden">
          <Button
            label="All invoices"
            variant="ghost"
            size="sm"
            icon={<Icon icon={ArrowLeft as IconType} size="sm" />}
            href="/admin/invoices"
            as={Link}
          />
        </div>

        <B2bOrderImportPanel hidden={Boolean(editId || persistedId)} />

        <div className="print-hidden">
          <AdminPageHeader
            title={
              persistedId
                ? "Edit GST tax invoice (INV)"
                : "New GST tax invoice (INV)"
            }
            description="B2B wholesale billing - numbers start with INV-. Store orders use THOR- (The House of Rani)."
            badge="Admin billing"
            actions={
              <HStack gap={2} wrap="wrap" vAlign="center">
                <Button
                  label="Reset"
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={RotateCcw as IconType} size="sm" />}
                  onClick={handleReset}
                />
                <Button
                  label="Save draft"
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={Save as IconType} size="sm" />}
                  isLoading={saving}
                  onClick={() => void handleSave()}
                />
                <Button
                  label="Save & print"
                  variant="primary"
                  size="sm"
                  icon={<Icon icon={Printer as IconType} size="sm" />}
                  isLoading={saving}
                  onClick={() => void handleSaveAndPrint()}
                />
              </HStack>
            }
          />
        </div>

        <div
          className="print-hidden grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,560px)]"
          style={{ minHeight: 0 }}
        >
          {/* ─────────── FORM (left column) ─────────── */}
          <VStack gap={5} style={{ minWidth: 0 }}>
            {/* 1. Invoice details */}
            <AstryxSection
              title="Invoice details"
              badge="1"
              icon={Calculator as IconType}
              index={0}
            >
              <VStack gap={4}>
                <div className="astryx-grid-2" style={{ gap: "var(--spacing-4, 16px)" }}>
                  <TextInput
                    label="Invoice number"
                    value={meta.invoiceNumber}
                    onChange={(val) =>
                      setMeta((m) => ({ ...m, invoiceNumber: val }))
                    }
                    placeholder="INV-260816-142"
                    width="100%"
                  />
                  <label style={{ display: "block" }}>
                    <Text
                      type="label"
                      color="primary"
                      as="span"
                      style={{ display: "block", marginBottom: 6 }}
                    >
                      Invoice date
                    </Text>
                    <input
                      type="date"
                      value={meta.invoiceDate}
                      onChange={(e) =>
                        setMeta((m) => ({ ...m, invoiceDate: e.target.value }))
                      }
                      style={nativeInputStyle}
                    />
                  </label>
                  <label style={{ display: "block" }}>
                    <Text
                      type="label"
                      color="primary"
                      as="span"
                      style={{ display: "block", marginBottom: 6 }}
                    >
                      Due date (optional)
                    </Text>
                    <input
                      type="date"
                      value={meta.dueDate}
                      onChange={(e) =>
                        setMeta((m) => ({ ...m, dueDate: e.target.value }))
                      }
                      style={nativeInputStyle}
                    />
                  </label>
                  <TextInput
                    label="PO / reference"
                    value={meta.poNumber}
                    onChange={(val) =>
                      setMeta((m) => ({ ...m, poNumber: val }))
                    }
                    placeholder="Purchase order or buyer reference"
                    width="100%"
                  />
                </div>

                <VStack gap={2}>
                  <Text type="label" color="primary">
                    Tax mode
                  </Text>
                  <HStack gap={2} wrap="wrap">
                    {(
                      [
                        { v: "cgst_sgst", label: "CGST + SGST (intra-state)" },
                        { v: "igst", label: "IGST (inter-state)" },
                        { v: "none", label: "No tax / non-GST" },
                      ] as { v: TaxMode; label: string }[]
                    ).map((opt) => (
                      <Button
                        key={opt.v}
                        label={opt.label}
                        variant={meta.taxMode === opt.v ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setMeta((m) => ({ ...m, taxMode: opt.v }))}
                      />
                    ))}
                  </HStack>
                </VStack>

                <HStack gap={2} wrap="wrap">
                  <ToggleChip
                    active={meta.showHsn}
                    onClick={() =>
                      setMeta((m) => ({ ...m, showHsn: !m.showHsn }))
                    }
                    label="HSN/SAC column"
                  />
                  <ToggleChip
                    active={meta.showDiscount}
                    onClick={() =>
                      setMeta((m) => ({ ...m, showDiscount: !m.showDiscount }))
                    }
                    label="Discount column"
                  />
                  <ToggleChip
                    active={meta.showGstColumn}
                    onClick={() =>
                      setMeta((m) => ({
                        ...m,
                        showGstColumn: !m.showGstColumn,
                      }))
                    }
                    label="Show GST in row"
                  />
                </HStack>
              </VStack>
            </AstryxSection>

            {/* 2. Buyer */}
            <AstryxSection
              title="Bill to (buyer)"
              badge="2"
              icon={User2 as IconType}
              index={1}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Company / business name"
                  value={buyer.companyName}
                  onChange={(val) =>
                    setBuyer((b) => ({ ...b, companyName: val }))
                  }
                  placeholder="ABC Textiles Pvt Ltd"
                  width="100%"
                />
                <TextInput
                  label="Contact person"
                  value={buyer.name}
                  onChange={(val) => setBuyer((b) => ({ ...b, name: val }))}
                  placeholder="Mr / Ms…"
                  width="100%"
                />
                <TextInput
                  label="GSTIN (optional)"
                  value={buyer.gstin}
                  onChange={(val) =>
                    setBuyer((b) => ({
                      ...b,
                      gstin: val.toUpperCase().slice(0, 15),
                    }))
                  }
                  placeholder="15-character GSTIN"
                  width="100%"
                />
                <TextInput
                  label="PAN (optional)"
                  value={buyer.pan}
                  onChange={(val) =>
                    setBuyer((b) => ({
                      ...b,
                      pan: val.toUpperCase().slice(0, 10),
                    }))
                  }
                  placeholder="10-character PAN"
                  width="100%"
                />
                <div className="sm:col-span-2">
                  <TextArea
                    label="Billing address"
                    value={buyer.address}
                    onChange={(val) =>
                      setBuyer((b) => ({ ...b, address: val }))
                    }
                    placeholder="Street, area, city, pin code"
                    rows={2}
                    width="100%"
                  />
                </div>
                <label style={{ display: "block" }}>
                  <Text
                    type="label"
                    color="primary"
                    as="span"
                    style={{ display: "block", marginBottom: 6 }}
                  >
                    State (place of supply)
                  </Text>
                  <input
                    list="indian-states"
                    value={buyer.state}
                    onChange={(e) =>
                      setBuyer((b) => ({ ...b, state: e.target.value }))
                    }
                    style={nativeInputStyle}
                    placeholder="e.g. Maharashtra"
                  />
                  <datalist id="indian-states">
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>
                <TextInput
                  label="Phone (optional)"
                  type="tel"
                  value={buyer.phone}
                  onChange={(val) => setBuyer((b) => ({ ...b, phone: val }))}
                  placeholder="+91…"
                  width="100%"
                />
                <div className="sm:col-span-2">
                  <TextInput
                    label="Email (optional)"
                    type="email"
                    value={buyer.email}
                    onChange={(val) => setBuyer((b) => ({ ...b, email: val }))}
                    placeholder="accounts@buyer.com"
                    width="100%"
                  />
                </div>
              </div>
            </AstryxSection>

            {/* 3. Items */}
            <AstryxSection
              title="Invoice lines"
              subtitle={`${lines.length} ${lines.length === 1 ? "row" : "rows"}`}
              badge="3"
              icon={Package as IconType}
              actions={
                <Button
                  label="Add item"
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={Plus as IconType} size="sm" />}
                  onClick={addLine}
                />
              }
              index={2}
            >
              <VStack gap={4}>
                {lines.map((line, idx) => (
                  <ItemRow
                    key={line.id}
                    index={idx}
                    line={line}
                    taxMode={meta.taxMode}
                    showHsn={meta.showHsn}
                    showDiscount={meta.showDiscount}
                    showGst={meta.taxMode !== "none"}
                    onPatch={(p) => patchLine(line.id, p)}
                    onDuplicate={() => duplicateLine(line.id)}
                    onRemove={() => removeLine(line.id)}
                    canRemove={lines.length > 1}
                  />
                ))}
              </VStack>
            </AstryxSection>

            {/* 4. Notes & terms */}
            <AstryxSection
              title="Notes & terms"
              badge="4"
              icon={StickyNote as IconType}
              index={3}
            >
              <VStack gap={4}>
                <TextArea
                  label="Notes (visible on invoice)"
                  value={meta.notes}
                  onChange={(val) => setMeta((m) => ({ ...m, notes: val }))}
                  placeholder="Bank details, thank-you note, packaging info…"
                  rows={3}
                  width="100%"
                />
                <TextArea
                  label="Terms & conditions"
                  value={meta.terms}
                  onChange={(val) => setMeta((m) => ({ ...m, terms: val }))}
                  placeholder="Payment terms, jurisdiction, return policy…"
                  rows={4}
                  width="100%"
                />
              </VStack>
            </AstryxSection>

            {/* 5. Seller */}
            <AstryxSection
              title="Seller (your business)"
              subtitle="Pre-filled - edit if your details change"
              badge="5"
              icon={Building2 as IconType}
              index={4}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Business name"
                  value={seller.name}
                  onChange={(val) => setSeller((s) => ({ ...s, name: val }))}
                  width="100%"
                />
                <label style={{ display: "block" }}>
                  <Text
                    type="label"
                    color="primary"
                    as="span"
                    style={{ display: "block", marginBottom: 6 }}
                  >
                    State
                  </Text>
                  <input
                    list="indian-states"
                    value={seller.state}
                    onChange={(e) =>
                      setSeller((s) => ({ ...s, state: e.target.value }))
                    }
                    style={nativeInputStyle}
                  />
                </label>
                <div className="sm:col-span-2">
                  <TextArea
                    label="Address"
                    value={seller.address}
                    onChange={(val) =>
                      setSeller((s) => ({ ...s, address: val }))
                    }
                    rows={2}
                    width="100%"
                  />
                </div>
                <TextInput
                  label="GSTIN"
                  value={seller.gstin}
                  onChange={(val) =>
                    setSeller((s) => ({
                      ...s,
                      gstin: val.toUpperCase().slice(0, 15),
                    }))
                  }
                  width="100%"
                />
                <TextInput
                  label="Email"
                  type="email"
                  value={seller.email}
                  onChange={(val) => setSeller((s) => ({ ...s, email: val }))}
                  width="100%"
                />
                <TextInput
                  label="Phone"
                  type="tel"
                  value={seller.phone}
                  onChange={(val) => setSeller((s) => ({ ...s, phone: val }))}
                  width="100%"
                />
              </div>
            </AstryxSection>
          </VStack>

          {/* ─────────── PREVIEW (right column) ─────────── */}
          <aside
            className="w-full min-h-0 lg:sticky lg:top-4 lg:z-10 lg:flex lg:h-[min(56rem,calc(100dvh-8.75rem))] lg:max-h-[min(56rem,calc(100dvh-8.75rem))] lg:flex-col lg:self-start lg:overflow-hidden"
          >
            <div className="hidden min-h-0 flex-1 flex-col gap-3 lg:flex">
              <HStack hAlign="between" vAlign="center">
                <Text type="body" weight="semibold" color="primary">
                  Live preview
                </Text>
                <Badge variant="success" label="Updates as you type" />
              </HStack>
              <div
                style={{
                  minHeight: 0,
                  flex: 1,
                  overflow: "auto",
                  borderRadius: "var(--radius-container, 12px)",
                  border: "1px solid var(--color-border)",
                  backgroundColor: "var(--color-background-muted)",
                  padding: 12,
                }}
              >
                <ScaledPreview>
                  <SalesInvoiceDocument
                    seller={seller}
                    buyer={buyer}
                    meta={meta}
                    lines={lines}
                    recordCreatedAt={recordCreatedAt}
                  />
                </ScaledPreview>
              </div>
              <div style={{ flexShrink: 0 }}>
                <SummaryStrip totals={totals} taxMode={meta.taxMode} />
              </div>
            </div>

            {/* Mobile preview toggle */}
            <div className="lg:hidden">
              <Button
                label={previewOpenMobile ? "Hide preview" : "Show invoice preview"}
                variant="secondary"
                width="100%"
                icon={
                  <Icon
                    icon={(previewOpenMobile ? EyeOff : Eye) as IconType}
                    size="sm"
                  />
                }
                onClick={() => {
                  if (previewOpenMobile) setPreviewOpenMobile(false);
                  else handleScrollPreview();
                }}
              />
              {previewOpenMobile ? (
                <div ref={previewRef} style={{ marginTop: 16 }}>
                  <VStack gap={3}>
                    <div
                      style={{
                        borderRadius: "var(--radius-container, 12px)",
                        border: "1px solid var(--color-border)",
                        backgroundColor: "var(--color-background-muted)",
                        padding: 12,
                      }}
                    >
                      <ScaledPreview>
                        <SalesInvoiceDocument
                          seller={seller}
                          buyer={buyer}
                          meta={meta}
                          lines={lines}
                          recordCreatedAt={recordCreatedAt}
                        />
                      </ScaledPreview>
                    </div>
                    <SummaryStrip totals={totals} taxMode={meta.taxMode} />
                  </VStack>
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </AstryxPageFrame>

      {/* Print-only full-size document (preserved!) */}
      <div className="hidden print:block">
        <SalesInvoiceDocument
          seller={seller}
          buyer={buyer}
          meta={meta}
          lines={lines}
          recordCreatedAt={recordCreatedAt}
        />
      </div>

      {/* Sticky bottom action bar */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 lg:left-[76px] print-hidden astryx-sticky-surface"
        style={{
          borderTop: "1px solid var(--color-border)",
          backgroundColor: "var(--color-background-surface)",
          padding: "var(--spacing-3, 12px) var(--spacing-6, 24px)",
        }}
      >
        <div style={{ maxWidth: 1500, marginInline: "auto" }}>
          <Stack
            direction="horizontal"
            vAlign="center"
            hAlign="between"
            gap={4}
            wrap="wrap"
          >
            <HStack gap={3} vAlign="center" wrap="wrap">
              <Text type="supporting" color="primary" weight="semibold">
                Grand total:{" "}
                <Text
                  type="body"
                  weight="semibold"
                  color="primary"
                  hasTabularNumbers
                  as="span"
                >
                  {formatINRMoney(totals.grandTotal)}
                </Text>
              </Text>
              <Text type="supporting" color="secondary">
                {lines.length} item{lines.length === 1 ? "" : "s"} •{" "}
                {meta.taxMode === "cgst_sgst"
                  ? "CGST+SGST"
                  : meta.taxMode === "igst"
                    ? "IGST"
                    : "No tax"}
              </Text>
            </HStack>
            <HStack gap={2} wrap="wrap">
              <Button
                label="Save"
                variant="secondary"
                icon={<Icon icon={Save as IconType} size="sm" />}
                isLoading={saving}
                onClick={() => void handleSave()}
              />
              <Button
                label="Save & print"
                variant="primary"
                icon={<Icon icon={Printer as IconType} size="sm" />}
                isLoading={saving}
                onClick={() => void handleSaveAndPrint()}
              />
            </HStack>
          </Stack>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Sub-components ───────────────────────── */

function ScaledPreview({
  children,
  naturalWidth = 850,
}: {
  children: React.ReactNode;
  naturalWidth?: number;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [boxHeight, setBoxHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const recompute = () => {
      const w = outer.clientWidth;
      if (w <= 0) return;
      const s = Math.min(1, w / naturalWidth);
      setScale(s);
      setBoxHeight(inner.scrollHeight * s);
    };
    const ro = new ResizeObserver(recompute);
    ro.observe(outer);
    ro.observe(inner);
    recompute();
    return () => ro.disconnect();
  }, [naturalWidth]);

  return (
    <div
      ref={outerRef}
      style={{ position: "relative", width: "100%", overflow: "hidden", height: boxHeight }}
    >
      <div
        ref={innerRef}
        style={{
          width: naturalWidth,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function ToggleChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <Button
      label={active ? `✓ ${label}` : label}
      variant={active ? "primary" : "secondary"}
      size="sm"
      aria-pressed={active}
      onClick={onClick}
    />
  );
}

function SummaryStrip({
  totals,
  taxMode,
}: {
  totals: ReturnType<typeof computeTotals>;
  taxMode: TaxMode;
}) {
  return (
    <AstryxAnimatedItem index={0}>
      <Card padding={4} variant="muted">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <VStack gap={0.5}>
            <Text type="supporting" color="secondary">Subtotal</Text>
            <Text type="body" weight="semibold" color="primary" hasTabularNumbers>
              {formatINRMoney(totals.subTotal)}
            </Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="supporting" color="secondary">Discount</Text>
            <Text type="body" weight="semibold" color="primary" hasTabularNumbers>
              {totals.totalDiscount > 0
                ? `− ${formatINRMoney(totals.totalDiscount)}`
                : "-"}
            </Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="supporting" color="secondary">
              {taxMode === "cgst_sgst"
                ? "CGST + SGST"
                : taxMode === "igst"
                  ? "IGST"
                  : "Tax"}
            </Text>
            <Text type="body" weight="semibold" color="primary" hasTabularNumbers>
              {taxMode === "none" ? "-" : formatINRMoney(totals.totalGst)}
            </Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="supporting" color="secondary">Grand total</Text>
            <Text type="large" weight="semibold" color="primary" hasTabularNumbers>
              {formatINRMoney(totals.grandTotal)}
            </Text>
          </VStack>
        </div>
      </Card>
    </AstryxAnimatedItem>
  );
}

function ItemRow({
  index,
  line,
  taxMode,
  showHsn,
  showDiscount,
  showGst,
  onPatch,
  onDuplicate,
  onRemove,
  canRemove,
}: {
  index: number;
  line: InvoiceLine;
  taxMode: TaxMode;
  showHsn: boolean;
  showDiscount: boolean;
  showGst: boolean;
  onPatch: (p: Partial<InvoiceLine>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const c = computeLine(line, taxMode);
  return (
    <Card padding={4} variant="muted">
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <Badge variant="neutral" label={`Item ${index + 1}`} />
          <HStack gap={1.5} vAlign="center">
            <Button
              label="Duplicate"
              variant="secondary"
              size="sm"
              onClick={onDuplicate}
            />
            <IconButton
              label="Remove item"
              variant="ghost"
              size="sm"
              isDisabled={!canRemove}
              icon={<Icon icon={Trash2 as IconType} size="sm" />}
              onClick={onRemove}
            />
          </HStack>
        </HStack>

        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <TextInput
              label="Description"
              value={line.description}
              onChange={(val) => onPatch({ description: val })}
              placeholder="e.g. Banarasi silk saree - wholesale lot"
              width="100%"
            />
          </div>
          {showHsn ? (
            <div className="sm:col-span-5">
              <TextInput
                label="HSN / SAC"
                value={line.hsn}
                onChange={(val) => onPatch({ hsn: val })}
                placeholder="e.g. 5407"
                width="100%"
              />
            </div>
          ) : null}

          <div className="sm:col-span-3">
            <Selector
              label="Unit"
              options={UNIT_OPTIONS.map((u) => ({
                value: u.value,
                label: u.label,
              }))}
              value={line.unit}
              onChange={(val) => onPatch({ unit: val as UnitValue })}
            />
          </div>
          {line.unit === "custom" ? (
            <div className="sm:col-span-3">
              <TextInput
                label="Custom unit"
                value={line.customUnit}
                onChange={(val) => onPatch({ customUnit: val })}
                placeholder="e.g. roll, bundle"
                width="100%"
              />
            </div>
          ) : null}
          <label className="sm:col-span-2" style={{ display: "block" }}>
            <Text
              type="label"
              color="primary"
              as="span"
              style={{ display: "block", marginBottom: 6 }}
            >
              Qty
            </Text>
            <input
              type="number"
              min={0}
              step={0.01}
              value={line.qty}
              onChange={(e) => onPatch({ qty: Number(e.target.value) })}
              style={nativeInputStyle}
            />
          </label>
          <label className="sm:col-span-4" style={{ display: "block" }}>
            <Text
              type="label"
              color="primary"
              as="span"
              style={{ display: "block", marginBottom: 6 }}
            >
              Rate (₹ per unit)
            </Text>
            <input
              type="number"
              min={0}
              step={0.01}
              value={line.rate}
              onChange={(e) => onPatch({ rate: Number(e.target.value) })}
              style={nativeInputStyle}
              placeholder="0.00"
            />
          </label>

          {showDiscount ? (
            <label className="sm:col-span-3" style={{ display: "block" }}>
              <Text
                type="label"
                color="primary"
                as="span"
                style={{ display: "block", marginBottom: 6 }}
              >
                Discount %
              </Text>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={line.discountPct}
                onChange={(e) =>
                  onPatch({ discountPct: Number(e.target.value) })
                }
                style={nativeInputStyle}
                placeholder="0"
              />
            </label>
          ) : null}

          {showGst ? (
            <div className="sm:col-span-9">
              <Text
                type="label"
                color="primary"
                as="span"
                style={{ display: "block", marginBottom: 6 }}
              >
                GST %
              </Text>
              <HStack gap={2} wrap="wrap" vAlign="center">
                {GST_RATE_PRESETS.map((rate) => (
                  <Button
                    key={rate}
                    label={`${rate}%`}
                    variant={line.gstPct === rate ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => onPatch({ gstPct: rate })}
                  />
                ))}
                <HStack gap={1.5} vAlign="center">
                  <Text type="supporting" color="secondary">
                    Custom
                  </Text>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={line.gstPct}
                    onChange={(e) =>
                      onPatch({ gstPct: Number(e.target.value) })
                    }
                    style={{ ...nativeInputStyle, width: 80, height: 30 }}
                  />
                </HStack>
              </HStack>
            </div>
          ) : null}
        </div>

        <Card padding={3}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <Text type="supporting" color="secondary">
              Taxable:{" "}
              <Text
                type="supporting"
                weight="semibold"
                color="primary"
                hasTabularNumbers
                as="span"
              >
                {formatINRMoney(c.taxable)}
              </Text>
            </Text>
            {showGst ? (
              <Text type="supporting" color="secondary">
                GST ({line.gstPct || 0}%):{" "}
                <Text
                  type="supporting"
                  weight="semibold"
                  color="primary"
                  hasTabularNumbers
                  as="span"
                >
                  {formatINRMoney(c.gstAmt)}
                </Text>
              </Text>
            ) : null}
            <Text type="supporting" color="secondary">
              Line total:{" "}
              <Text
                type="body"
                weight="semibold"
                color="primary"
                hasTabularNumbers
                as="span"
              >
                {formatINRMoney(c.total)}
              </Text>
            </Text>
          </HStack>
        </Card>
      </VStack>
    </Card>
  );
}
