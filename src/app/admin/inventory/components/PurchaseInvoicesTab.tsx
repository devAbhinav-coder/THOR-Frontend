"use client";

import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  RefreshCw,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Eye,
  Pencil,
  Search,
  Printer,
  IndianRupee,
  Receipt,
} from "lucide-react";
import { inventoryApi } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/utils";
import toast from "react-hot-toast";
import OrderLineThumbnail from "@/components/orders/OrderLineThumbnail";
import PurchaseInvoiceDocument from "./PurchaseInvoiceDocument";
import {
  EMPTY_LINE,
  GST_RATES,
  calcLine,
  generateInvoiceNumber,
  supplyTypeLabel,
  type PurchaseInvoice,
  type PurchaseInvoiceSummary,
  type PurchaseLineItem,
} from "./purchaseInvoiceUtils";
import {
  AstryxFilterBar,
  AstryxSection,
  AstryxStatCard,
} from "@/components/admin/astryx";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
} from "@astryxdesign/core/Layout";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Spinner } from "@astryxdesign/core/Spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

type IsoDate =
  `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

function toIsoDate(value: string): IsoDate | undefined {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? (value as IsoDate) : undefined;
}

interface SearchResult {
  _id: string;
  name: string;
  hsnCode?: string;
  variants: {
    sku: string;
    size?: string;
    color?: string;
    price?: number;
    costPrice?: number;
  }[];
  images: { url: string }[];
}

const GST_RATE_OPTIONS = GST_RATES.map((r) => ({
  value: String(r),
  label: `${r}%`,
}));

const SUPPLY_TYPE_OPTIONS = [
  { value: "intra", label: "Intra-State (CGST + SGST)" },
  { value: "inter", label: "Inter-State (IGST)" },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "partial", label: "Partial" },
];

const PAYMENT_FILTER_OPTIONS = [
  { value: "__all__", label: "All payments" },
  { value: "unpaid", label: "Unpaid" },
  { value: "partial", label: "Partial" },
  { value: "paid", label: "Paid" },
];

function LineItemForm({
  line,
  onUpdate,
  onRemove,
}: {
  line: PurchaseLineItem;
  onUpdate: (field: string, value: string | number | undefined) => void;
  onRemove?: () => void;
}) {
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const search = async (val: string) => {
    setQuery(val);
    if (val.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await inventoryApi.getOverview({ search: val, limit: 10 });
      setResults((res.data as { products?: SearchResult[] }).products ?? []);
    } catch {
      /* ignore */
    } finally {
      setSearching(false);
    }
  };

  const select = (prod: SearchResult, variant: SearchResult["variants"][0]) => {
    onUpdate("product", prod._id);
    onUpdate("productName", prod.name);
    onUpdate("sku", variant.sku);
    onUpdate(
      "variantLabel",
      [variant.size, variant.color].filter(Boolean).join(" / ") || "Default",
    );
    onUpdate("unitCost", variant.costPrice || variant.price || 0);
    if (prod.hsnCode) onUpdate("hsn", prod.hsnCode);
    setShowSearch(false);
  };

  return (
    <Card
      variant="muted"
      padding={4}
      style={{ position: "relative", overflow: "visible" }}
    >
      <VStack gap={4}>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
          <div style={{ position: "relative" }}>
            <TextInput
              label="Product"
              size="sm"
              placeholder="Search catalog or type name…"
              value={line.productName}
              startIcon={<Icon icon={Search as IconType} size="sm" />}
              onChange={(val) => {
                onUpdate("productName", val);
                if (!showSearch) setShowSearch(true);
                void search(val);
              }}
              onFocus={() => setShowSearch(true)}
            />
            {showSearch && (query.length >= 2 || results.length > 0) ? (
              <div
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  zIndex: 25,
                  marginTop: 4,
                  backgroundColor: "var(--color-background-surface)",
                  border: "1px solid var(--color-border-emphasized)",
                  borderRadius: "var(--radius-card, 12px)",
                  boxShadow: "var(--shadow-low)",
                  maxHeight: 256,
                  overflowY: "auto",
                }}
              >
                {searching ? (
                  <div style={{ padding: 12 }}>
                    <HStack gap={2} hAlign="center" vAlign="center">
                      <Spinner size="sm" shade="subtle" />
                      <Text type="supporting" color="secondary">
                        Searching…
                      </Text>
                    </HStack>
                  </div>
                ) : null}
                {!searching && results.length === 0 ? (
                  <div style={{ padding: 12, textAlign: "center" }}>
                    <Text type="supporting" color="secondary">
                      No match - manual entry OK
                    </Text>
                  </div>
                ) : null}
                {results.map((p) => (
                  <div
                    key={p._id}
                    style={{ borderBottom: "1px solid var(--color-border)" }}
                  >
                    <div
                      style={{
                        padding: "6px 12px",
                        backgroundColor: "var(--color-background-muted)",
                      }}
                    >
                      <HStack gap={2} vAlign="center">
                        <div
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: 4,
                            overflow: "hidden",
                            position: "relative",
                            flexShrink: 0,
                          }}
                        >
                          <OrderLineThumbnail
                            image={p.images[0]?.url}
                            name={p.name}
                            className="h-4 w-4 rounded border-0"
                            sizes="16px"
                          />
                        </div>
                        <Text
                          type="supporting"
                          weight="semibold"
                          color="secondary"
                        >
                          {p.name}
                        </Text>
                      </HStack>
                    </div>
                    {p.variants.map((v) => (
                      <button
                        key={v.sku}
                        type="button"
                        onClick={() => select(p, v)}
                        className="astryx-row-interactive"
                        style={{
                          width: "100%",
                          textAlign: "left",
                          padding: "6px 12px",
                          fontSize: "var(--font-size-xs, 12px)",
                          color: "var(--color-text-primary)",
                          background: "transparent",
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
                        {[v.size, v.color].filter(Boolean).join(" / ") ||
                          "Default"}{" "}
                        · #{v.sku}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ) : null}
            {line.product ? (
              <HStack gap={2} vAlign="center" style={{ marginTop: 6 }}>
                <Badge
                  variant="success"
                  icon={<CheckCircle size={12} />}
                  label="Linked to catalog"
                />
                <Button
                  label="Unlink"
                  variant="ghost"
                  size="sm"
                  onClick={() => onUpdate("product", undefined)}
                />
              </HStack>
            ) : null}
          </div>

          <Grid columns={2} gap={2}>
            <TextInput
              label="SKU"
              size="sm"
              placeholder="SKU *"
              value={line.sku}
              onChange={(val) => onUpdate("sku", val)}
            />
            <TextInput
              label="HSN"
              size="sm"
              placeholder="HSN/SAC"
              value={line.hsn || ""}
              onChange={(val) => onUpdate("hsn", val)}
            />
          </Grid>
        </Grid>

        <Divider />

        <Grid columns={{ minWidth: 96, max: 6 }} gap={3} align="end">
          <TextInput
            label="Qty"
            size="sm"
            inputMode="numeric"
            value={String(line.quantity)}
            onChange={(val) => onUpdate("quantity", Number(val))}
          />
          <TextInput
            label="Unit Cost ₹"
            size="sm"
            inputMode="decimal"
            value={String(line.unitCost)}
            onChange={(val) => onUpdate("unitCost", Number(val))}
          />
          <Selector
            label="GST %"
            size="sm"
            options={GST_RATE_OPTIONS}
            value={String(line.gstRate)}
            onChange={(val) => onUpdate("gstRate", Number(val))}
          />
          <VStack gap={0.5}>
            <Text type="supporting" color="disabled">
              Taxable
            </Text>
            <Text
              type="supporting"
              weight="semibold"
              color="primary"
              hasTabularNumbers
            >
              ₹{line.taxableAmount.toFixed(2)}
            </Text>
          </VStack>
          <VStack gap={0.5}>
            <Text type="supporting" color="disabled">
              GST
            </Text>
            <Text
              type="supporting"
              weight="semibold"
              hasTabularNumbers
              style={{ color: "var(--color-text-success)" }}
            >
              ₹{(line.cgst + line.sgst + line.igst).toFixed(2)}
            </Text>
          </VStack>
          <Card padding={2}>
            <HStack hAlign="between" vAlign="center" gap={1}>
              <VStack gap={0}>
                <Text type="supporting" color="secondary">
                  Total
                </Text>
                <Text
                  type="supporting"
                  weight="semibold"
                  color="primary"
                  hasTabularNumbers
                >
                  ₹{line.lineTotal.toFixed(2)}
                </Text>
              </VStack>
              {onRemove ? (
                <Button
                  label="Remove line"
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  icon={<Icon icon={Trash2 as IconType} size="sm" />}
                  onClick={onRemove}
                />
              ) : null}
            </HStack>
          </Card>
        </Grid>
      </VStack>

      {showSearch ? (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 20 }}
          onClick={() => setShowSearch(false)}
        />
      ) : null}
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant: BadgeVariant =
    status === "paid"
      ? "success"
      : status === "partial"
        ? "warning"
        : status === "unpaid"
          ? "error"
          : "neutral";
  const StatusIcon =
    status === "paid"
      ? CheckCircle
      : status === "partial"
        ? Clock
        : AlertCircle;
  return (
    <Badge
      variant={variant}
      icon={<StatusIcon size={12} />}
      label={<span style={{ textTransform: "capitalize" }}>{status}</span>}
    />
  );
}

function CreateModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    invoiceNumber: generateInvoiceNumber(),
    supplierName: "",
    supplierGstin: "",
    supplyType: "intra" as "intra" | "inter",
    invoiceDate: new Date().toISOString().slice(0, 10),
    paymentStatus: "unpaid" as "unpaid" | "paid" | "partial",
    paidAmount: 0,
    notes: "",
    updateCostPrice: true,
  });
  const [lines, setLines] = useState<PurchaseLineItem[]>([EMPTY_LINE()]);
  const [saving, setSaving] = useState(false);

  const updateLine = (
    idx: number,
    field: keyof PurchaseLineItem,
    value: string | number | undefined,
  ) => {
    setLines((prev) => {
      const next = [...prev];
      const base = { ...next[idx]! };
      const l = { ...base, [field]: value } as PurchaseLineItem;
      const calc = calcLine(
        Number(l.quantity),
        Number(l.unitCost),
        Number(l.gstRate),
        form.supplyType,
      );
      next[idx] = { ...l, ...calc };
      return next;
    });
  };

  const totals = lines.reduce(
    (a, l) => ({
      taxable: a.taxable + l.taxableAmount,
      cgst: a.cgst + l.cgst,
      sgst: a.sgst + l.sgst,
      igst: a.igst + l.igst,
      grand: a.grand + l.lineTotal,
    }),
    { taxable: 0, cgst: 0, sgst: 0, igst: 0, grand: 0 },
  );

  const handle = async () => {
    if (!form.invoiceNumber || !form.supplierName || !form.invoiceDate) {
      toast.error("Invoice number, supplier & date required");
      return;
    }
    if (lines.some((l) => !l.sku || !l.productName || l.quantity < 1)) {
      toast.error("Each line needs product name, SKU & quantity");
      return;
    }
    setSaving(true);
    try {
      await inventoryApi.createPurchaseInvoice({
        ...form,
        supplierGstin: form.supplierGstin || undefined,
        lineItems: lines.map((l) => ({
          product: l.product,
          productName: l.productName,
          sku: l.sku,
          variantLabel: l.variantLabel,
          quantity: l.quantity,
          unitCost: l.unitCost,
          hsn: l.hsn,
          gstRate: l.gstRate,
        })),
      });
      toast.success("Purchase invoice saved - stock updated for linked items");
      onSaved();
      onClose();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to create invoice");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="New Purchase Invoice"
      onClose={onClose}
      footer={
        <ModalFooter
          onClose={onClose}
          onSave={handle}
          saving={saving}
          saveLabel="Create & Update Stock"
        />
      }
    >
      <InvoiceHeaderFields form={form} setForm={setForm} />
      <LineItemsEditor
        lines={lines}
        setLines={setLines}
        supplyType={form.supplyType}
        updateLine={updateLine}
      />
      <TotalsBar totals={totals} supplyType={form.supplyType} />
      <CheckboxInput
        label="Auto-update variant cost price from this bill"
        value={form.updateCostPrice}
        onChange={(checked) =>
          setForm((p) => ({ ...p, updateCostPrice: checked }))
        }
      />
    </ModalShell>
  );
}

function EditModal({
  invoice,
  onClose,
  onSaved,
}: {
  invoice: PurchaseInvoice;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    invoiceNumber: invoice.invoiceNumber,
    supplierName: invoice.supplierName,
    supplierGstin: invoice.supplierGstin ?? "",
    supplyType: invoice.supplyType,
    invoiceDate: invoice.invoiceDate.slice(0, 10),
    paymentStatus: invoice.paymentStatus,
    paidAmount: invoice.paidAmount ?? 0,
    notes: invoice.notes ?? "",
  });
  const [saving, setSaving] = useState(false);

  const handle = async () => {
    setSaving(true);
    try {
      await inventoryApi.updatePurchaseInvoice(invoice._id, {
        ...form,
        supplierGstin: form.supplierGstin || "",
        paidAmount:
          form.paymentStatus === "paid" ? invoice.grandTotal : form.paidAmount,
      });
      toast.success("Invoice updated");
      onSaved();
      onClose();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={`Edit · ${invoice.invoiceNumber}`}
      onClose={onClose}
      footer={
        <ModalFooter
          onClose={onClose}
          onSave={handle}
          saving={saving}
          saveLabel="Save Changes"
        />
      }
    >
      <Card
        variant="muted"
        padding={3}
        style={{ borderColor: "var(--color-border-warning)" }}
      >
        <Text
          type="supporting"
          style={{ color: "var(--color-text-warning)" }}
        >
          Line items & GST amounts cannot be changed after creation (stock
          already posted). Edit supplier, payment & notes only.
        </Text>
      </Card>
      <InvoiceHeaderFields form={form} setForm={setForm} />
    </ModalShell>
  );
}

function ViewModal({
  invoiceId,
  onClose,
  onEdit,
}: {
  invoiceId: string;
  onClose: () => void;
  onEdit: (inv: PurchaseInvoice) => void;
}) {
  const { data: invoice = null, isLoading: loading } = useQuery({
    queryKey: ["admin-purchase-invoice", invoiceId],
    queryFn: async () => {
      const res = await inventoryApi.getPurchaseInvoice(invoiceId);
      return (res.data as { invoice: PurchaseInvoice }).invoice;
    },
  });

  useEffect(() => {
    if (!loading && !invoice) {
      toast.error("Could not load invoice");
      onClose();
    }
  }, [loading, invoice, onClose]);

  const print = () => {
    const el = document.getElementById("purchase-invoice-print");
    if (!el) return;
    const w = window.open("", "_blank");
    if (!w) {
      toast.error("Allow pop-ups to print");
      return;
    }
    w.document
      .write(`<html><head><title>${invoice?.invoiceNumber ?? "Invoice"}</title>
      <style>body{font-family:system-ui,sans-serif;margin:24px} table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #e5e7eb;padding:6px 8px;font-size:12px} th{background:#f9fafb}</style></head><body>`);
    w.document.write(el.innerHTML);
    w.document.write("</body></html>");
    w.document.close();
    w.print();
  };

  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={920}
      maxHeight="88dvh"
      padding={0}
    >
      <Layout
        height="fill"
        defaultHasDividers
        header={
          <DialogHeader
            title="Purchase Invoice"
            onOpenChange={(isOpen) => {
              if (!isOpen) onClose();
            }}
            hasDivider
            endContent={
              invoice ? (
                <HStack gap={2} vAlign="center">
                  <Button
                    label="Print"
                    variant="secondary"
                    size="sm"
                    icon={<Icon icon={Printer as IconType} size="sm" />}
                    onClick={print}
                  />
                  <Button
                    label="Edit"
                    variant="secondary"
                    size="sm"
                    icon={<Icon icon={Pencil as IconType} size="sm" />}
                    onClick={() => {
                      onEdit(invoice);
                      onClose();
                    }}
                  />
                </HStack>
              ) : undefined
            }
          />
        }
        content={
          <LayoutContent>
            <div style={{ padding: "var(--spacing-6, 24px)" }}>
              {loading ? (
                <Skeleton width="100%" height={260} radius={2} />
              ) : invoice ? (
                <PurchaseInvoiceDocument invoice={invoice} />
              ) : null}
            </div>
          </LayoutContent>
        }
      />
    </Dialog>
  );
}

function ModalShell({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={800}
      maxHeight="88dvh"
      purpose="form"
      padding={0}
    >
      <Layout
        height="fill"
        defaultHasDividers
        header={
          <DialogHeader
            title={title}
            onOpenChange={(isOpen) => {
              if (!isOpen) onClose();
            }}
            hasDivider
          />
        }
        content={
          <LayoutContent>
            <div style={{ padding: "var(--spacing-6, 24px)" }}>
              <VStack gap={5}>{children}</VStack>
            </div>
          </LayoutContent>
        }
        footer={footer ? <LayoutFooter hasDivider>{footer}</LayoutFooter> : undefined}
      />
    </Dialog>
  );
}

function InvoiceHeaderFields<T extends Record<string, unknown>>({
  form,
  setForm,
}: {
  form: T;
  setForm: React.Dispatch<React.SetStateAction<T>>;
}) {
  const invoiceDateValue = String(
    (form as Record<string, unknown>).invoiceDate ?? "",
  );
  return (
    <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
      <HStack gap={1.5} vAlign="end">
        <div style={{ flex: 1 }}>
          <TextInput
            label="Invoice Number *"
            placeholder="PUR-20250522-ABC"
            value={String(
              (form as Record<string, unknown>).invoiceNumber ?? "",
            )}
            onChange={(val) => setForm((p) => ({ ...p, invoiceNumber: val }))}
          />
        </div>
        <Button
          label="Generate invoice number"
          isIconOnly
          variant="secondary"
          icon={<Icon icon={RefreshCw as IconType} size="sm" />}
          onClick={() =>
            setForm(
              (p) => ({ ...p, invoiceNumber: generateInvoiceNumber() }) as T,
            )
          }
        />
      </HStack>

      <TextInput
        label="Supplier Name *"
        placeholder="Supplier / Vendor"
        value={String((form as Record<string, unknown>).supplierName ?? "")}
        onChange={(val) => setForm((p) => ({ ...p, supplierName: val }))}
      />

      <TextInput
        label="Supplier GSTIN"
        placeholder="22AAAAA0000A1Z5"
        value={String((form as Record<string, unknown>).supplierGstin ?? "")}
        onChange={(val) => setForm((p) => ({ ...p, supplierGstin: val }))}
      />

      <DateInput
        label="Invoice Date *"
        format="system_date"
        value={toIsoDate(invoiceDateValue)}
        onChange={(val) => setForm((p) => ({ ...p, invoiceDate: val ?? "" }))}
      />

      <Selector
        label="Supply Type"
        options={SUPPLY_TYPE_OPTIONS}
        value={String((form as Record<string, unknown>).supplyType)}
        onChange={(val) => setForm((p) => ({ ...p, supplyType: val }) as T)}
      />

      <Selector
        label="Payment Status"
        options={PAYMENT_STATUS_OPTIONS}
        value={String((form as Record<string, unknown>).paymentStatus)}
        onChange={(val) => setForm((p) => ({ ...p, paymentStatus: val }) as T)}
      />

      {(form as Record<string, unknown>).paymentStatus === "partial" ? (
        <TextInput
          label="Paid Amount ₹"
          inputMode="decimal"
          value={String((form as Record<string, unknown>).paidAmount ?? 0)}
          onChange={(val) =>
            setForm((p) => ({ ...p, paidAmount: Number(val) }) as T)
          }
        />
      ) : null}

      <div style={{ gridColumn: "1 / -1" }}>
        <TextInput
          label="Notes"
          value={String((form as Record<string, unknown>).notes ?? "")}
          onChange={(val) => setForm((p) => ({ ...p, notes: val }) as T)}
          placeholder="PO reference, delivery challan no., etc."
        />
      </div>
    </Grid>
  );
}

function LineItemsEditor({
  lines,
  setLines,
  supplyType,
  updateLine,
}: {
  lines: PurchaseLineItem[];
  setLines: React.Dispatch<React.SetStateAction<PurchaseLineItem[]>>;
  supplyType: "intra" | "inter";
  updateLine: (
    idx: number,
    field: keyof PurchaseLineItem,
    value: string | number | undefined,
  ) => void;
}) {
  useEffect(() => {
    setLines((prev) =>
      prev.map((l) => ({
        ...l,
        ...calcLine(l.quantity, l.unitCost, l.gstRate, supplyType),
      })),
    );
  }, [supplyType, setLines]);

  return (
    <VStack gap={2}>
      <HStack hAlign="between" vAlign="center">
        <Heading level={4} color="primary">
          Line Items
        </Heading>
        <Button
          label="Add Line"
          variant="ghost"
          size="sm"
          icon={<Icon icon={Plus as IconType} size="sm" />}
          onClick={() => setLines((p) => [...p, EMPTY_LINE()])}
        />
      </HStack>
      <VStack gap={3}>
        {lines.map((l, idx) => (
          <LineItemForm
            key={idx}
            line={l}
            onUpdate={(f, v) => updateLine(idx, f as keyof PurchaseLineItem, v)}
            onRemove={
              lines.length > 1
                ? () => setLines((p) => p.filter((_, i) => i !== idx))
                : undefined
            }
          />
        ))}
      </VStack>
    </VStack>
  );
}

function TotalsBar({
  totals,
  supplyType,
}: {
  totals: {
    taxable: number;
    cgst: number;
    sgst: number;
    igst: number;
    grand: number;
  };
  supplyType: "intra" | "inter";
}) {
  const rows =
    supplyType === "intra"
      ? [
          { label: "Taxable", value: totals.taxable },
          { label: "CGST", value: totals.cgst },
          { label: "SGST", value: totals.sgst },
          { label: "Grand Total", value: totals.grand, bold: true },
        ]
      : [
          { label: "Taxable", value: totals.taxable },
          { label: "IGST", value: totals.igst },
          { label: "Grand Total", value: totals.grand, bold: true },
        ];

  return (
    <Card variant="muted" padding={4}>
      <Grid columns={{ minWidth: 110, max: 5 }} gap={3}>
        {rows.map((t) => (
          <VStack key={t.label} gap={0.5}>
            <Text type="supporting" color="secondary">
              {t.label}
            </Text>
            <Text
              type={t.bold ? "large" : "body"}
              weight="semibold"
              color="primary"
              hasTabularNumbers
            >
              ₹{t.value.toFixed(2)}
            </Text>
          </VStack>
        ))}
      </Grid>
    </Card>
  );
}

function ModalFooter({
  onClose,
  onSave,
  saving,
  saveLabel,
}: {
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
  saveLabel: string;
}) {
  return (
    <HStack gap={3} style={{ width: "100%" }}>
      <Button
        label="Cancel"
        variant="secondary"
        width="100%"
        onClick={onClose}
      />
      <Button
        label={saving ? "Saving…" : saveLabel}
        variant="primary"
        width="100%"
        isLoading={saving}
        isDisabled={saving}
        onClick={onSave}
      />
    </HStack>
  );
}

export default function PurchaseInvoicesTab() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [editInvoice, setEditInvoice] = useState<PurchaseInvoice | null>(null);
  const [voidTarget, setVoidTarget] = useState<PurchaseInvoice | null>(null);

  const applyFilters = () => {
    setAppliedSearch(search.trim());
    setPage(1);
  };

  const {
    data,
    isLoading: loading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: [
      "admin-purchase-invoices",
      page,
      appliedSearch,
      paymentFilter,
      from,
      to,
    ],
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (appliedSearch) params.search = appliedSearch;
      if (paymentFilter) params.paymentStatus = paymentFilter;
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await inventoryApi.listPurchaseInvoices(params);
      const payload = res.data as {
        invoices?: PurchaseInvoice[];
        summary?: PurchaseInvoiceSummary;
      };
      const pag = res.pagination as
        | { totalPages?: number; total?: number }
        | undefined;
      return {
        invoices: payload.invoices ?? [],
        summary: payload.summary ?? null,
        totalPages: pag?.totalPages ?? 1,
        total: pag?.total ?? 0,
      };
    },
  });

  const invoices = data?.invoices ?? [];
  const summary = data?.summary ?? null;
  const totalPages = data?.totalPages ?? 1;
  const total = data?.total ?? 0;

  const refreshList = () => {
    void queryClient.invalidateQueries({
      queryKey: ["admin-purchase-invoices"],
    });
  };

  const voidMutation = useMutation({
    mutationFn: (id: string) => inventoryApi.deletePurchaseInvoice(id),
    onSuccess: () => {
      toast.success("Invoice voided");
      setVoidTarget(null);
      refreshList();
    },
    onError: () => toast.error("Failed to void invoice"),
  });

  const summaryCards = useMemo(() => {
    if (!summary) return [];
    return [
      {
        label: "Total Bills",
        value: String(summary.invoiceCount),
        icon: FileText,
        variant: "default" as const,
      },
      {
        label: "Purchase Value",
        value: formatPrice(summary.grandTotal),
        icon: IndianRupee,
        variant: "success" as const,
      },
      {
        label: "Input GST (ITC)",
        value: formatPrice(summary.totalTax),
        icon: Receipt,
        variant: "default" as const,
      },
      {
        label: "Outstanding Payable",
        value: formatPrice(summary.outstandingPayable),
        icon: AlertCircle,
        variant: "danger" as const,
        sub:
          summary.unpaidCount + summary.partialCount > 0
            ? `${summary.unpaidCount} unpaid · ${summary.partialCount} partial`
            : undefined,
      },
    ];
  }, [summary]);

  return (
    <VStack gap={5}>
      {summary ? (
        <div className="astryx-grid-4">
          {summaryCards.map((c, idx) => (
            <AstryxStatCard
              key={c.label}
              label={c.label}
              value={c.value}
              sub={c.sub}
              icon={c.icon}
              variant={c.variant}
              compact
              index={idx}
            />
          ))}
        </div>
      ) : null}

      <AstryxFilterBar index={1}>
        <HStack gap={2} vAlign="end" wrap="wrap">
          <div style={{ flex: "1 1 220px", minWidth: 200 }}>
            <TextInput
              label="Search invoices"
              isLabelHidden
              size="sm"
              type="search"
              value={search}
              onChange={setSearch}
              onEnter={applyFilters}
              placeholder="Search supplier, invoice no., GSTIN…"
              startIcon={<Icon icon={Search as IconType} size="sm" />}
              hasClear
            />
          </div>
          <div style={{ width: 148 }}>
            <Selector
              label="Payment status"
              isLabelHidden
              size="sm"
              options={PAYMENT_FILTER_OPTIONS}
              value={paymentFilter || "__all__"}
              onChange={(val) => {
                setPaymentFilter(val === "__all__" ? "" : val);
                setPage(1);
              }}
            />
          </div>
          <div style={{ minWidth: 160 }}>
            <DateInput
              label="From date"
              isLabelHidden
              size="sm"
              format="system_date"
              value={toIsoDate(from)}
              onChange={(val) => {
                setFrom(val ?? "");
                setPage(1);
              }}
            />
          </div>
          <div style={{ minWidth: 160 }}>
            <DateInput
              label="To date"
              isLabelHidden
              size="sm"
              format="system_date"
              value={toIsoDate(to)}
              onChange={(val) => {
                setTo(val ?? "");
                setPage(1);
              }}
            />
          </div>
          <Button
            label="Apply"
            variant="secondary"
            size="sm"
            onClick={applyFilters}
          />
          <Button
            label="Refresh invoices"
            isIconOnly
            variant="secondary"
            size="sm"
            isLoading={loading || isFetching}
            icon={
              !(loading || isFetching) ? (
                <Icon icon={RefreshCw as IconType} size="sm" />
              ) : undefined
            }
            onClick={() => void refetch()}
          />
          <div style={{ marginLeft: "auto" }}>
            <Button
              label="New Invoice"
              variant="primary"
              size="sm"
              icon={<Icon icon={Plus as IconType} size="sm" />}
              onClick={() => setShowCreate(true)}
            />
          </div>
        </HStack>
      </AstryxFilterBar>

      <AstryxSection padding={0} index={2}>
        {loading ? (
          <VStack gap={0}>
            {[...Array(5)].map((_, i) => (
              <div key={i}>
                <div style={{ padding: "var(--spacing-4, 16px)" }}>
                  <Skeleton width="100%" height={18} radius={1} index={i} />
                </div>
                {i < 4 ? <Divider /> : null}
              </div>
            ))}
          </VStack>
        ) : invoices.length === 0 ? (
          <div style={{ padding: "var(--spacing-6, 24px)" }}>
            <EmptyState
              icon={<Icon icon={FileText as IconType} size="lg" />}
              title="No purchase invoices yet"
              actions={
                <Button
                  label="Record your first supplier bill"
                  variant="secondary"
                  onClick={() => setShowCreate(true)}
                />
              }
            />
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Supplier / Invoice</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>GST</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Taxable
                  </TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Total
                  </TableHeaderCell>
                  <TableHeaderCell>Payment</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Actions
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv._id} className="astryx-row-interactive">
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text type="body" weight="semibold" color="primary">
                          {inv.supplierName}
                        </Text>
                        <Text type="code" color="secondary">
                          #{inv.invoiceNumber}
                        </Text>
                        {inv.supplierGstin ? (
                          <Text type="code" color="disabled">
                            {inv.supplierGstin}
                          </Text>
                        ) : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Text
                        type="supporting"
                        color="secondary"
                        hasTabularNumbers
                      >
                        {formatDate(inv.invoiceDate)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text type="supporting" color="secondary">
                          {supplyTypeLabel(inv.supplyType).split("(")[0]?.trim()}
                        </Text>
                        <Text type="supporting" color="disabled">
                          {inv.lineItems.length} items
                        </Text>
                      </VStack>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text type="body" color="secondary" hasTabularNumbers>
                        {formatPrice(inv.totalTaxable)}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text
                        type="body"
                        weight="semibold"
                        color="primary"
                        hasTabularNumbers
                      >
                        {formatPrice(inv.grandTotal)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={inv.paymentStatus} />
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <HStack gap={1} hAlign="end">
                        <Button
                          label="View invoice"
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          tooltip="View invoice"
                          icon={<Icon icon={Eye as IconType} size="sm" />}
                          onClick={() => setViewId(inv._id)}
                        />
                        <Button
                          label="Edit payment & supplier"
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          tooltip="Edit payment & supplier"
                          icon={<Icon icon={Pencil as IconType} size="sm" />}
                          onClick={() => setEditInvoice(inv)}
                        />
                        <Button
                          label="Void invoice"
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          tooltip="Void invoice"
                          icon={<Icon icon={Trash2 as IconType} size="sm" />}
                          onClick={() => setVoidTarget(inv)}
                        />
                      </HStack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {totalPages > 1 ? (
          <>
            <Divider />
            <div style={{ padding: "var(--spacing-3, 12px) var(--spacing-4, 16px)" }}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  {total} invoice{total !== 1 ? "s" : ""} · Page {page}/
                  {totalPages}
                </Text>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  variant="compact"
                  size="sm"
                  onChange={setPage}
                />
              </HStack>
            </div>
          </>
        ) : null}
      </AstryxSection>

      {showCreate ? (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false);
            setPage(1);
            refreshList();
          }}
        />
      ) : null}
      {viewId ? (
        <ViewModal
          invoiceId={viewId}
          onClose={() => setViewId(null)}
          onEdit={(inv) => {
            setEditInvoice(inv);
            setViewId(null);
          }}
        />
      ) : null}
      {editInvoice ? (
        <EditModal
          invoice={editInvoice}
          onClose={() => setEditInvoice(null)}
          onSaved={() => {
            setEditInvoice(null);
            refreshList();
          }}
        />
      ) : null}

      <AlertDialog
        isOpen={voidTarget !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setVoidTarget(null);
        }}
        title="Void invoice?"
        description={
          voidTarget
            ? `Void invoice ${voidTarget.invoiceNumber}? This cannot be undone. Stock is NOT reversed automatically.`
            : ""
        }
        cancelLabel="Cancel"
        actionLabel="Void"
        actionVariant="destructive"
        isActionLoading={voidMutation.isPending}
        onAction={() => {
          if (voidTarget) voidMutation.mutate(voidTarget._id);
        }}
      />
    </VStack>
  );
}
