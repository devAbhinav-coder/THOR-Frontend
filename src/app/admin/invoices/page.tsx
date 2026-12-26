"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Receipt,
  Search,
  Trash2,
  Pencil,
  Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxFilterBar,
  AstryxPageFrame,
  AstryxStatCard,
} from "@/components/admin/astryx";
import { formatINRMoney } from "@/lib/invoiceCalc";
import {
  deleteInvoice,
  listInvoices,
  type SavedInvoice,
} from "@/lib/invoiceStore";

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(d);
}

function fmtRelative(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.round(diff / 3_600_000)}h ago`;
  if (diff < 7 * 86_400_000) return `${Math.round(diff / 86_400_000)}d ago`;
  return fmtDate(iso);
}

export default function AdminInvoicesListPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<SavedInvoice[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");

  /** Defensive setter - guarantees state is always an array even if a stale
   *  module (HMR / bad build) passes us something unexpected. */
  const applyInvoices = useCallback((next: unknown) => {
    setInvoices(Array.isArray(next) ? (next as SavedInvoice[]) : []);
  }, []);

  /** Refresh the list from the server. Safe to call after any mutation. */
  const refresh = useCallback(async () => {
    const next = await listInvoices();
    applyInvoices(next);
  }, [applyInvoices]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const next = await listInvoices();
        if (!cancelled) {
          applyInvoices(next);
          setLoaded(true);
        }
      } catch {
        if (!cancelled) {
          applyInvoices([]);
          setLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyInvoices]);

  /** Always re-derive a guaranteed-iterable list before any consumer touches it. */
  const safeInvoices = useMemo<SavedInvoice[]>(
    () => (Array.isArray(invoices) ? invoices : []),
    [invoices],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return safeInvoices;
    return safeInvoices.filter((inv) => {
      const haystack = [
        inv.meta?.invoiceNumber,
        inv.meta?.poNumber,
        inv.buyer?.companyName,
        inv.buyer?.name,
        inv.buyer?.gstin,
        inv.buyer?.state,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [safeInvoices, query]);

  const totalThisMonth = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    let sum = 0;
    let count = 0;
    for (const inv of safeInvoices) {
      const d = new Date(inv.meta?.invoiceDate ?? "");
      if (Number.isNaN(d.getTime())) continue;
      if (d.getFullYear() === y && d.getMonth() === m) {
        sum += Number(inv.grandTotal) || 0;
        count += 1;
      }
    }
    return { sum, count };
  }, [safeInvoices]);

  const handleDelete = useCallback(
    async (id: string, label: string) => {
      if (!confirm(`Delete invoice ${label}? This cannot be undone.`)) return;
      try {
        await deleteInvoice(id);
        await refresh();
        toast.success("Invoice deleted");
      } catch {
        toast.error("Could not delete invoice. Try again.");
      }
    },
    [refresh],
  );

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="GST tax invoices"
        badge="INV"
        description="B2B wholesale bills numbered INV-. Order receipts use THOR- on each order page"
        actions={
          <Button
            label="New invoice"
            variant="primary"
            icon={<Icon icon={Plus as IconType} size="sm" />}
            href="/admin/invoices/new"
            as={Link}
          />
        }
      />

      {/* Metrics */}
      <div className="astryx-grid-3">
        <AstryxStatCard
          label="Saved invoices"
          value={String(safeInvoices.length)}
          sub={
            safeInvoices.length === 0
              ? "Create your first invoice"
              : "Synced across admin devices"
          }
          icon={FileText as IconType}
          index={0}
        />
        <AstryxStatCard
          label="This month count"
          value={String(totalThisMonth.count)}
          sub={`Dated in ${new Date().toLocaleString("en-IN", { month: "long" })}`}
          icon={Calendar as IconType}
          index={1}
        />
        <AstryxStatCard
          label="This month value"
          value={formatINRMoney(totalThisMonth.sum)}
          sub="Sum of grand totals"
          icon={Receipt as IconType}
          variant="accent"
          index={2}
        />
      </div>

      {/* Search */}
      <AstryxFilterBar index={3}>
        <TextInput
          label="Search invoices"
          isLabelHidden
          type="search"
          value={query}
          onChange={setQuery}
          placeholder="Search by invoice number, buyer, GSTIN, PO…"
          startIcon={<Icon icon={Search as IconType} size="sm" />}
          width="100%"
        />
      </AstryxFilterBar>

      {/* List */}
      <AstryxAnimatedItem index={4}>
        {!loaded ? (
          <Card padding={6} className="astryx-section-card">
            <Text type="body" color="secondary" style={{ textAlign: "center" }}>
              Loading…
            </Text>
          </Card>
        ) : filtered.length === 0 ? (
          <AstryxEmptyCard
            icon={<Icon icon={FileText as IconType} size="lg" />}
            title={safeInvoices.length > 0 ? "No matches" : "No B2B invoices yet"}
            description={
              safeInvoices.length > 0
                ? "Nothing matches that search. Try clearing it or use a different keyword."
                : "Create a standalone tax bill (meter, kg, pcs, etc.). Nothing from the shop checkout - admin billing only."
            }
            actions={
              <HStack gap={2} wrap="wrap" hAlign="center">
                {safeInvoices.length > 0 ? (
                  <Button
                    label="Clear search"
                    variant="secondary"
                    onClick={() => setQuery("")}
                  />
                ) : null}
                <Button
                  label="New GST invoice (INV)"
                  variant="primary"
                  icon={<Icon icon={Plus as IconType} size="sm" />}
                  href="/admin/invoices/new"
                  as={Link}
                />
              </HStack>
            }
          />
        ) : (
          <Card padding={0} className="astryx-section-card" style={{ overflow: "hidden" }}>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {filtered.map((inv, idx) => (
                <li key={inv.id} className="astryx-row-interactive">
                  {idx > 0 ? <Divider /> : null}
                  <div
                    style={{
                      padding: "var(--spacing-4, 16px) var(--spacing-5, 20px)",
                    }}
                  >
                    <Stack
                      direction="horizontal"
                      vAlign="center"
                      hAlign="between"
                      gap={4}
                      wrap="wrap"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/admin/invoices/new?id=${encodeURIComponent(inv.id)}`,
                          )
                        }
                        style={{
                          display: "flex",
                          flex: "1 1 280px",
                          alignItems: "flex-start",
                          gap: "var(--spacing-3, 12px)",
                          textAlign: "left",
                          background: "transparent",
                          border: 0,
                          padding: 0,
                          cursor: "pointer",
                          minWidth: 0,
                        }}
                      >
                        <span
                          aria-hidden
                          style={{
                            marginTop: 2,
                            display: "inline-flex",
                            height: 40,
                            width: 40,
                            flexShrink: 0,
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: "var(--radius-element, 8px)",
                            backgroundColor: "var(--color-background-muted)",
                            border: "1px solid var(--color-border)",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          <Icon icon={Receipt as IconType} size="sm" />
                        </span>
                        <VStack gap={1} style={{ minWidth: 0, flex: 1 }}>
                          <HStack gap={2} vAlign="center" wrap="wrap">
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
                              {inv.meta.invoiceNumber || "(no number)"}
                            </Text>
                            <Badge
                              variant="neutral"
                              label={
                                inv.taxMode === "cgst_sgst"
                                  ? "CGST+SGST"
                                  : inv.taxMode === "igst"
                                    ? "IGST"
                                    : "Non-GST"
                              }
                            />
                            <HStack gap={1} vAlign="center">
                              <Icon icon={Calendar as IconType} size="xsm" color="secondary" />
                              <Text type="supporting" color="secondary">
                                {fmtDate(inv.meta.invoiceDate)}
                              </Text>
                            </HStack>
                          </HStack>
                          <Text
                            type="supporting"
                            color="secondary"
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {inv.buyer.companyName?.trim() ||
                              inv.buyer.name?.trim() ||
                              "Walk-in / unnamed buyer"}
                            {inv.buyer.gstin ? ` • GSTIN ${inv.buyer.gstin}` : ""}
                          </Text>
                          <Text type="supporting" color="secondary">
                            Saved {fmtRelative(inv.updatedAt)} • {inv.itemCount} item
                            {inv.itemCount === 1 ? "" : "s"}
                            {inv.orderId && inv.orderNumber ? (
                              <>
                                {" "}
                                •{" "}
                                <AstryxLink
                                  href={`/admin/orders/${encodeURIComponent(inv.orderId)}`}
                                  as={Link}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  Order {inv.orderNumber}
                                </AstryxLink>
                              </>
                            ) : null}
                          </Text>
                        </VStack>
                        <VStack gap={0.5} style={{ flexShrink: 0, textAlign: "right" }}>
                          <Text
                            type="body"
                            weight="semibold"
                            color="primary"
                            hasTabularNumbers
                          >
                            {formatINRMoney(inv.grandTotal)}
                          </Text>
                          <Text type="supporting" color="secondary">
                            Grand total
                          </Text>
                        </VStack>
                      </button>
                      <HStack gap={2} vAlign="center" style={{ flexShrink: 0 }}>
                        <Button
                          label="Open"
                          variant="secondary"
                          size="sm"
                          icon={<Icon icon={Pencil as IconType} size="sm" />}
                          href={`/admin/invoices/new?id=${encodeURIComponent(inv.id)}`}
                          as={Link}
                        />
                        <IconButton
                          label={`Delete ${inv.meta.invoiceNumber}`}
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Trash2 as IconType} size="sm" />}
                          onClick={() =>
                            handleDelete(inv.id, inv.meta.invoiceNumber)
                          }
                        />
                      </HStack>
                    </Stack>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </AstryxAnimatedItem>
    </AstryxPageFrame>
  );
}
