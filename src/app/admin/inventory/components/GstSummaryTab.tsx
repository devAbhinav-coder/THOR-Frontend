"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Download, FileSpreadsheet } from "lucide-react";
import { inventoryApi } from "@/lib/api";
import toast from "react-hot-toast";
import {
  AstryxFilterBar,
  AstryxSection,
  AstryxStatCard,
} from "@/components/admin/astryx";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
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

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface SupplierRow {
  gstin: string;
  supplierName: string;
  invoiceCount: number;
  totalTaxable: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
  grandTotal: number;
}

interface MonthlyRow {
  _id: { year: number; month: number };
  invoiceCount: number;
  totalTaxable: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
  grandTotal: number;
}

interface Totals {
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  tax: number;
  grand: number;
}

function fmt(n: number) {
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function exportCsv(bySupplier: SupplierRow[], year: number) {
  const rows = [
    [
      "GSTIN",
      "Supplier",
      "Invoices",
      "Taxable",
      "CGST",
      "SGST",
      "IGST",
      "Total Tax",
      "Grand Total",
    ],
    ...bySupplier.map((r) => [
      r.gstin,
      r.supplierName,
      r.invoiceCount,
      r.totalTaxable.toFixed(2),
      r.totalCgst.toFixed(2),
      r.totalSgst.toFixed(2),
      r.totalIgst.toFixed(2),
      r.totalTax.toFixed(2),
      r.grandTotal.toFixed(2),
    ]),
  ];
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `gst-purchase-summary-${year}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function GstSummaryTab() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState("all");
  const [quarter, setQuarter] = useState("all");

  const {
    data,
    isLoading: loading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["admin-inventory-gst", year, month, quarter],
    queryFn: async () => {
      try {
        const params: { year: number; month?: string; quarter?: string } = {
          year,
        };
        if (month !== "all") {
          params.month = month;
        } else if (quarter !== "all") {
          params.quarter = quarter;
        }
        const res = await inventoryApi.getGstSummary(params);
        return {
          bySupplier: ((res.data as { bySupplier?: SupplierRow[] })
            .bySupplier ?? []) as SupplierRow[],
          monthly: ((res.data as { monthly?: MonthlyRow[] }).monthly ??
            []) as MonthlyRow[],
          totals: ((res.data as { totals?: Totals }).totals ??
            null) as Totals | null,
        };
      } catch (err) {
        toast.error("Failed to load GST summary");
        throw err;
      }
    },
  });

  const bySupplier = data?.bySupplier ?? [];
  const monthly = data?.monthly ?? [];
  const totals = data?.totals ?? null;

  const years = useMemo(
    () => Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i),
    [],
  );

  const yearOptions = useMemo(
    () => years.map((y) => ({ value: String(y), label: String(y) })),
    [years],
  );

  const monthOptions = useMemo(
    () => [
      { value: "all", label: "All Months" },
      ...MONTHS.map((m, i) => ({ value: String(i + 1), label: m })),
    ],
    [],
  );

  const quarterOptions = useMemo(
    () => [
      { value: "all", label: "All Quarters" },
      { value: "1", label: "Q1 (Apr–Jun)" },
      { value: "2", label: "Q2 (Jul–Sep)" },
      { value: "3", label: "Q3 (Oct–Dec)" },
      { value: "4", label: "Q4 (Jan–Mar)" },
    ],
    [],
  );

  return (
    <VStack gap={5}>
      <AstryxFilterBar index={0}>
        <HStack gap={3} vAlign="end" wrap="wrap">
          <div style={{ width: 120 }}>
            <Selector
              label="Year"
              size="sm"
              options={yearOptions}
              value={String(year)}
              onChange={(val) => {
                setYear(Number(val));
                setMonth("all");
                setQuarter("all");
              }}
            />
          </div>
          <div style={{ width: 160 }}>
            <Selector
              label="Month"
              size="sm"
              options={monthOptions}
              value={month}
              onChange={(val) => {
                setMonth(val);
                if (val !== "all") setQuarter("all");
              }}
            />
          </div>
          <div style={{ width: 168 }}>
            <Selector
              label="Quarter"
              size="sm"
              options={quarterOptions}
              value={quarter}
              onChange={(val) => {
                setQuarter(val);
                if (val !== "all") setMonth("all");
              }}
            />
          </div>
          <Button
            label="Refresh GST summary"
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
          <div style={{ marginLeft: "auto" }}>
            <Button
              label="Export CSV"
              variant="secondary"
              size="sm"
              icon={<Icon icon={Download as IconType} size="sm" />}
              onClick={() => exportCsv(bySupplier, year)}
              isDisabled={bySupplier.length === 0}
            />
          </div>
        </HStack>
      </AstryxFilterBar>

      {totals ? (
        <Grid columns={{ minWidth: 165, max: 6 }} gap={3}>
          {[
            {
              label: "Total Taxable",
              value: totals.taxable,
              variant: "default" as const,
            },
            {
              label: "CGST",
              value: totals.cgst,
              variant: "default" as const,
            },
            {
              label: "SGST",
              value: totals.sgst,
              variant: "default" as const,
            },
            {
              label: "IGST",
              value: totals.igst,
              variant: "warning" as const,
            },
            {
              label: "Total Tax",
              value: totals.tax,
              variant: "danger" as const,
            },
            {
              label: "Grand Total",
              value: totals.grand,
              variant: "success" as const,
            },
          ].map((c, idx) => (
            <AstryxStatCard
              key={c.label}
              label={c.label}
              value={fmt(c.value)}
              variant={c.variant}
              compact
              index={idx}
            />
          ))}
        </Grid>
      ) : null}

      <AstryxSection
        title="By Supplier / GSTIN"
        icon={FileSpreadsheet}
        padding={0}
        index={1}
      >
        <div style={{ overflowX: "auto" }}>
          <Table density="balanced" dividers="rows" hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Supplier</TableHeaderCell>
                <TableHeaderCell>GSTIN</TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Inv
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Taxable
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  CGST
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  SGST
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  IGST
                </TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Grand Total
                </TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={8}>
                      <Skeleton width="100%" height={16} radius={1} index={i} />
                    </TableCell>
                  </TableRow>
                ))
              ) : bySupplier.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    style={{ textAlign: "center", paddingBlock: 48 }}
                  >
                    <Text type="supporting" color="secondary">
                      No purchase data for this period
                    </Text>
                  </TableCell>
                </TableRow>
              ) : (
                bySupplier.map((r, i) => (
                  <TableRow key={i} className="astryx-row-interactive">
                    <TableCell>
                      <Text type="body" weight="medium" color="primary">
                        {r.supplierName}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text type="code" color="secondary">
                        {r.gstin}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text type="body" color="secondary" hasTabularNumbers>
                        {r.invoiceCount}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text type="body" color="secondary" hasTabularNumbers>
                        {fmt(r.totalTaxable)}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text type="body" color="primary" hasTabularNumbers>
                        {fmt(r.totalCgst)}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text type="body" color="primary" hasTabularNumbers>
                        {fmt(r.totalSgst)}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text
                        type="body"
                        hasTabularNumbers
                        style={{ color: "var(--color-text-warning)" }}
                      >
                        {fmt(r.totalIgst)}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text
                        type="body"
                        weight="semibold"
                        color="primary"
                        hasTabularNumbers
                      >
                        {fmt(r.grandTotal)}
                      </Text>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </AstryxSection>

      {monthly.length > 0 ? (
        <AstryxSection
          title={`Monthly Breakdown - ${year}`}
          padding={0}
          index={2}
        >
          <div style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Month</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Invoices
                  </TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Taxable
                  </TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Tax
                  </TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Grand Total
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthly.map((m, i) => (
                  <TableRow key={i} className="astryx-row-interactive">
                    <TableCell>
                      <Text type="body" weight="medium" color="primary">
                        {MONTHS[m._id.month - 1] ?? m._id.month} {m._id.year}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text type="body" color="secondary" hasTabularNumbers>
                        {m.invoiceCount}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text type="body" color="secondary" hasTabularNumbers>
                        {fmt(m.totalTaxable)}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text
                        type="body"
                        hasTabularNumbers
                        style={{ color: "var(--color-text-error)" }}
                      >
                        {fmt(m.totalTax)}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text
                        type="body"
                        weight="semibold"
                        color="primary"
                        hasTabularNumbers
                      >
                        {fmt(m.grandTotal)}
                      </Text>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </AstryxSection>
      ) : null}
    </VStack>
  );
}
