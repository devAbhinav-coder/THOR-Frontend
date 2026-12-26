"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, History, ArrowUp, ArrowDown } from "lucide-react";
import { inventoryApi } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import {
  AstryxFilterBar,
  AstryxSection,
} from "@/components/admin/astryx";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";

type IsoDate =
  `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

function toIsoDate(value: string): IsoDate | undefined {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? (value as IsoDate) : undefined;
}

interface LedgerEntry {
  _id: string;
  productName: string;
  variantLabel?: string;
  sku: string;
  delta: number;
  stockAfter: number;
  reason: string;
  note?: string;
  actor?: { name: string; email: string };
  createdAt: string;
}

const REASON_LABELS: Record<
  string,
  { label: string; variant: BadgeVariant }
> = {
  sale: { label: "Sale", variant: "info" },
  sale_return: { label: "Sale Return", variant: "purple" },
  purchase: { label: "Purchase", variant: "success" },
  damage: { label: "Damage", variant: "error" },
  manual_correction: { label: "Manual", variant: "warning" },
  opening_stock: { label: "Opening", variant: "neutral" },
};

export default function InventoryLedgerTab() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [reason, setReason] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState({ reason: "", from: "", to: "" });

  const reasonOptions = useMemo(
    () => [
      { value: "__all__", label: "All reasons" },
      ...Object.entries(REASON_LABELS).map(([value, { label }]) => ({
        value,
        label,
      })),
    ],
    [],
  );

  const {
    data,
    isLoading: loading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["admin-inventory-ledger", page, applied],
    queryFn: async () => {
      try {
        const params: Record<string, string | number> = { page, limit: 30 };
        if (applied.reason) params.reason = applied.reason;
        if (applied.from) params.from = applied.from;
        if (applied.to) params.to = applied.to;
        const res = await inventoryApi.getLedger(params);
        return {
          entries: ((res.data as { entries?: LedgerEntry[] }).entries ??
            []) as LedgerEntry[],
          totalPages: res.pagination?.totalPages ?? 1,
          total: res.pagination?.total ?? 0,
        };
      } catch (err) {
        toast.error("Failed to load ledger");
        throw err;
      }
    },
  });

  const entries = data?.entries ?? [];
  const totalPages = data?.totalPages ?? 1;
  const total = data?.total ?? 0;

  const applyFilters = () => {
    setApplied({ reason, from, to });
    setPage(1);
    void queryClient.invalidateQueries({
      queryKey: ["admin-inventory-ledger"],
    });
  };

  return (
    <VStack gap={4}>
      <AstryxFilterBar index={0}>
        <HStack gap={3} vAlign="end" wrap="wrap">
          <div style={{ flex: "1 1 180px", minWidth: 160 }}>
            <Selector
              label="Reason"
              size="sm"
              options={reasonOptions}
              value={reason || "__all__"}
              onChange={(val) => setReason(val === "__all__" ? "" : val)}
            />
          </div>
          <div style={{ minWidth: 165 }}>
            <DateInput
              label="From"
              size="sm"
              format="system_date"
              value={toIsoDate(from)}
              onChange={(val) => setFrom(val ?? "")}
            />
          </div>
          <div style={{ minWidth: 165 }}>
            <DateInput
              label="To"
              size="sm"
              format="system_date"
              value={toIsoDate(to)}
              onChange={(val) => setTo(val ?? "")}
            />
          </div>
          <Button
            label="Apply"
            variant="primary"
            size="sm"
            onClick={applyFilters}
          />
          <Button
            label="Refresh ledger"
            isIconOnly
            size="sm"
            variant="secondary"
            isLoading={isFetching}
            icon={
              !isFetching ? (
                <Icon icon={RefreshCw as IconType} size="sm" />
              ) : undefined
            }
            onClick={() => void refetch()}
          />
        </HStack>
      </AstryxFilterBar>

      <AstryxSection
        title="Stock Movement Log"
        icon={History}
        badge={`${total} entries`}
        padding={0}
        index={1}
      >
        {/* Desktop table */}
        <div className="hidden sm:block" style={{ overflowX: "auto" }}>
          <Table density="balanced" dividers="rows" hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Product / SKU</TableHeaderCell>
                <TableHeaderCell>Change</TableHeaderCell>
                <TableHeaderCell>After</TableHeaderCell>
                <TableHeaderCell>Reason</TableHeaderCell>
                <TableHeaderCell>Note</TableHeaderCell>
                <TableHeaderCell>By</TableHeaderCell>
                <TableHeaderCell>When</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={7}>
                      <Skeleton width="100%" height={16} radius={1} index={i} />
                    </TableCell>
                  </TableRow>
                ))
              ) : entries.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    style={{ textAlign: "center", paddingBlock: 64 }}
                  >
                    <Text type="supporting" color="secondary">
                      No ledger entries yet
                    </Text>
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((e) => {
                  const r = REASON_LABELS[e.reason] ?? {
                    label: e.reason,
                    variant: "neutral" as BadgeVariant,
                  };
                  return (
                    <TableRow key={e._id} className="astryx-row-interactive">
                      <TableCell>
                        <VStack gap={0.5} style={{ maxWidth: 200 }}>
                          <Text
                            type="body"
                            weight="medium"
                            color="primary"
                            maxLines={1}
                          >
                            {e.productName}
                          </Text>
                          <Text
                            type="supporting"
                            color="secondary"
                            maxLines={1}
                          >
                            {e.variantLabel || e.sku}
                          </Text>
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <HStack
                          gap={1}
                          vAlign="center"
                          style={{
                            color:
                              e.delta > 0
                                ? "var(--color-text-success)"
                                : "var(--color-text-error)",
                          }}
                        >
                          <Icon
                            icon={
                              (e.delta > 0 ? ArrowUp : ArrowDown) as IconType
                            }
                            size="sm"
                          />
                          <Text
                            type="body"
                            weight="semibold"
                            hasTabularNumbers
                            style={{ color: "inherit" }}
                          >
                            {e.delta > 0 ? `+${e.delta}` : e.delta}
                          </Text>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text
                          type="body"
                          weight="semibold"
                          color="primary"
                          hasTabularNumbers
                        >
                          {e.stockAfter}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.variant} label={r.label} />
                      </TableCell>
                      <TableCell>
                        <Text
                          type="supporting"
                          color="secondary"
                          maxLines={1}
                          style={{ maxWidth: 160, display: "block" }}
                        >
                          {e.note || "-"}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text type="supporting" color="secondary">
                          {e.actor?.name || "System"}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text
                          type="supporting"
                          color="disabled"
                          hasTabularNumbers
                        >
                          {formatDate(e.createdAt)}
                        </Text>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile cards */}
        <div className="sm:hidden">
          {loading ? (
            <VStack gap={0}>
              {[...Array(4)].map((_, i) => (
                <div key={i}>
                  <div style={{ padding: "var(--spacing-4, 16px)" }}>
                    <Skeleton width="100%" height={18} radius={1} index={i} />
                  </div>
                  {i < 3 ? <Divider /> : null}
                </div>
              ))}
            </VStack>
          ) : entries.length === 0 ? (
            <div style={{ paddingBlock: 48, textAlign: "center" }}>
              <Text type="supporting" color="secondary">
                No ledger entries yet
              </Text>
            </div>
          ) : (
            <VStack gap={0}>
              {entries.map((e, idx) => {
                const r = REASON_LABELS[e.reason] ?? {
                  label: e.reason,
                  variant: "neutral" as BadgeVariant,
                };
                return (
                  <div key={e._id}>
                    <div style={{ padding: "var(--spacing-4, 16px)" }}>
                      <VStack gap={1.5}>
                        <HStack hAlign="between" vAlign="start" gap={3}>
                          <VStack gap={0.5} style={{ minWidth: 0 }}>
                            <Text
                              type="body"
                              weight="semibold"
                              color="primary"
                            >
                              {e.productName}
                            </Text>
                            <Text type="supporting" color="secondary">
                              {e.variantLabel || e.sku}
                            </Text>
                          </VStack>
                          <Text
                            type="body"
                            weight="semibold"
                            hasTabularNumbers
                            style={{
                              color:
                                e.delta > 0
                                  ? "var(--color-text-success)"
                                  : "var(--color-text-error)",
                            }}
                          >
                            {e.delta > 0 ? `+${e.delta}` : e.delta}
                          </Text>
                        </HStack>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <Badge variant={r.variant} label={r.label} />
                          <Text type="supporting" color="disabled">
                            {formatDate(e.createdAt)}
                          </Text>
                          {e.note ? (
                            <Text
                              type="supporting"
                              color="secondary"
                              style={{ fontStyle: "italic" }}
                            >
                              {e.note}
                            </Text>
                          ) : null}
                        </HStack>
                      </VStack>
                    </div>
                    {idx < entries.length - 1 ? <Divider /> : null}
                  </div>
                );
              })}
            </VStack>
          )}
        </div>

        {totalPages > 1 ? (
          <>
            <Divider />
            <div style={{ padding: "var(--spacing-3, 12px) var(--spacing-4, 16px)" }}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  Page {page} of {totalPages}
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
    </VStack>
  );
}
