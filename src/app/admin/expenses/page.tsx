"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  RefreshCw,
  Trash2,
  Pencil,
  ArrowUpRight,
  CalendarRange,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Divider } from "@astryxdesign/core/Divider";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@astryxdesign/core/Table";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Pagination } from "@astryxdesign/core/Pagination";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Center } from "@astryxdesign/core/Center";
import type { IconType } from "@astryxdesign/core/Icon";
import { operatingExpensesApi } from "@/lib/api";
import { formatDate, formatPrice, cn } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxPageFrame,
  AstryxSection,
  AstryxStatCard,
  AstryxAnimatedItem,
} from "@/components/admin/astryx";
import toast from "react-hot-toast";
import ExpenseHeatmap, {
  type HeatmapCell,
} from "@/components/admin/expenses/ExpenseHeatmap";
import {
  EXPENSE_CATEGORIES,
  categoryLabel,
  categoryColor,
  type ExpenseCategoryId,
} from "@/lib/operatingExpenseCategories";

interface Expense {
  _id: string;
  category: string;
  title: string;
  amount: number;
  expenseDate: string;
  notes?: string;
  createdBy?: { name?: string };
  createdAt?: string;
}

interface ExpenseSummary {
  year: number;
  yearTotal: number;
  monthToDateTotal: number;
  allTimeTotal: number;
  byCategory: {
    category: string;
    label: string;
    total: number;
    count: number;
  }[];
  heatmap: HeatmapCell[];
  maxHeatmapValue: number;
}

function ExpenseFormModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: Expense;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    category: (initial?.category ?? "miscellaneous") as ExpenseCategoryId,
    title: initial?.title ?? "",
    amount: initial?.amount !== undefined ? String(initial.amount) : "",
    expenseDate:
      initial?.expenseDate?.slice(0, 10) ??
      new Date().toISOString().slice(0, 10),
    notes: initial?.notes ?? "",
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        category: form.category,
        title: form.title.trim(),
        amount: Number(form.amount),
        expenseDate: form.expenseDate,
        notes: form.notes.trim() || undefined,
      };
      if (initial) {
        await operatingExpensesApi.update(initial._id, payload);
      } else {
        await operatingExpensesApi.create(payload);
      }
    },
    onSuccess: () => {
      toast.success(initial ? "Expense updated" : "Expense recorded");
      onSaved();
      onClose();
    },
    onError: (e: unknown) => {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    },
  });

  const save = () => {
    if (!form.title.trim() || !form.amount) {
      toast.error("Title and amount required");
      return;
    }
    saveMutation.mutate();
  };

  const selectedHint = EXPENSE_CATEGORIES.find(
    (c) => c.id === form.category,
  )?.hint;

  return (
    <Dialog
      isOpen
      purpose="form"
      width={520}
      padding={0}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <VStack gap={0}>
        <div
          style={{
            paddingInline: "var(--spacing-5, 20px)",
            paddingBlock: "var(--spacing-4, 16px)",
          }}
        >
          <DialogHeader
            title={initial ? "Edit expense" : "Add operating cost"}
            onOpenChange={(open) => {
              if (!open) onClose();
            }}
          />
        </div>
        <Divider />
        <div style={{ padding: "var(--spacing-5, 20px)" }}>
          <VStack gap={4}>
            <Selector
              label="Category"
              isRequired
              description={selectedHint}
              value={form.category}
              onChange={(val) =>
                setForm((p) => ({
                  ...p,
                  category: val as ExpenseCategoryId,
                }))
              }
              options={EXPENSE_CATEGORIES.map((c) => ({
                value: c.id,
                label: c.label,
              }))}
              width="100%"
            />

            <TextInput
              label="Title"
              isRequired
              value={form.title}
              onChange={(val) => setForm((p) => ({ ...p, title: val }))}
              placeholder="e.g. Delhivery March bill, Meta ads week 2"
              width="100%"
            />

            <div className="astryx-grid-2" style={{ gap: "var(--spacing-3, 12px)" }}>
              <NumberInput
                label="Amount ₹"
                isRequired
                hasClear
                min={0}
                step={0.01}
                value={form.amount === "" ? null : Number(form.amount)}
                onChange={(val) =>
                  setForm((p) => ({
                    ...p,
                    amount: val == null ? "" : String(val),
                  }))
                }
                width="100%"
              />
              <DateInput
                label="Date"
                isRequired
                value={(form.expenseDate || undefined) as ISODateString | undefined}
                onChange={(val) =>
                  setForm((p) => ({
                    ...p,
                    expenseDate: val ?? new Date().toISOString().slice(0, 10),
                  }))
                }
                width="100%"
              />
            </div>

            <TextArea
              label="Notes"
              value={form.notes}
              onChange={(val) => setForm((p) => ({ ...p, notes: val }))}
              rows={2}
              placeholder="Invoice no., paid via UPI, etc."
              width="100%"
            />
          </VStack>
        </div>
        <Divider />
        <div
          style={{
            paddingInline: "var(--spacing-5, 20px)",
            paddingBlock: "var(--spacing-4, 16px)",
            backgroundColor: "var(--color-background-muted)",
          }}
        >
          <HStack gap={3} hAlign="end">
            <Button
              label="Cancel"
              variant="secondary"
              onClick={onClose}
              isDisabled={saveMutation.isPending}
            />
            <Button
              label={
                saveMutation.isPending
                  ? "Saving…"
                  : initial
                    ? "Update"
                    : "Add expense"
              }
              variant="primary"
              onClick={save}
              isLoading={saveMutation.isPending}
              isDisabled={saveMutation.isPending}
            />
          </HStack>
        </div>
      </VStack>
    </Dialog>
  );
}

export default function AdminExpensesPage() {
  const queryClient = useQueryClient();
  const [year, setYear] = useState(new Date().getFullYear());
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);

  const {
    data: summary,
    isFetching: summaryFetching,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ["admin-expenses-summary", year],
    queryFn: async () => {
      const sumRes = await operatingExpensesApi.getSummary({ year });
      return (sumRes.data as { summary: ExpenseSummary }).summary;
    },
  });

  const {
    data: listData,
    isLoading: loading,
    isFetching: listFetching,
    refetch: refetchList,
  } = useQuery({
    queryKey: ["admin-expenses", page, categoryFilter],
    queryFn: async () => {
      try {
        const listRes = await operatingExpensesApi.list({
          page,
          limit: 25,
          ...(categoryFilter ? { category: categoryFilter } : {}),
        });
        const pag = listRes.pagination as { totalPages?: number } | undefined;
        return {
          expenses: (listRes.data as { expenses: Expense[] }).expenses ?? [],
          totalPages: pag?.totalPages ?? 1,
        };
      } catch (err) {
        toast.error("Failed to load expenses");
        throw err;
      }
    },
  });

  const expenses = listData?.expenses ?? [];
  const totalPages = listData?.totalPages ?? 1;
  const isRefreshing = summaryFetching || listFetching;

  const invalidateExpenses = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-expenses"] });
    void queryClient.invalidateQueries({
      queryKey: ["admin-expenses-summary"],
    });
  };

  const voidMutation = useMutation({
    mutationFn: (id: string) => operatingExpensesApi.void(id),
    onSuccess: () => {
      toast.success("Expense voided");
      invalidateExpenses();
    },
    onError: () => toast.error("Failed to void"),
  });

  const handleVoid = (e: Expense) => {
    if (!confirm(`Remove "${e.title}" (${formatPrice(e.amount)}) from books?`))
      return;
    voidMutation.mutate(e._id);
  };

  const handleRefresh = () => {
    void refetchSummary();
    void refetchList();
  };

  const years = Array.from(
    { length: 4 },
    (_, i) => new Date().getFullYear() - i,
  );

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="Operating costs"
        badge="Expenses"
        description="Shipping, packing, ad spend, and miscellaneous business expenses"
        actions={
          <>
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              icon={
                <RefreshCw
                  size={14}
                  strokeWidth={1.75}
                  className={cn(isRefreshing && "animate-spin")}
                />
              }
              onClick={handleRefresh}
              isDisabled={loading}
            />
            <Button
              label="Add cost"
              variant="primary"
              size="sm"
              icon={<Plus size={14} strokeWidth={1.75} />}
              onClick={() => setShowForm(true)}
            />
            <Button
              label="Revenue"
              variant="secondary"
              size="sm"
              href="/admin/revenue"
              as={Link}
              endContent={<ArrowUpRight size={14} strokeWidth={1.75} />}
            />
          </>
        }
      />

      {summary && (
        <>
          <div className="astryx-grid-4">
            <AstryxStatCard
              label={`${year} total spend`}
              value={formatPrice(summary.yearTotal)}
              sub="All categories"
              index={0}
            />
            <AstryxStatCard
              label="This month (MTD)"
              value={formatPrice(summary.monthToDateTotal)}
              sub="Current month"
              index={1}
            />
            <AstryxStatCard
              label="All-time logged"
              value={formatPrice(summary.allTimeTotal)}
              sub="Since tracking began"
              index={2}
            />
            <AstryxStatCard
              label="Top category"
              value={summary.byCategory[0]?.label ?? "—"}
              sub={
                summary.byCategory[0]
                  ? formatPrice(summary.byCategory[0].total)
                  : "No data yet"
              }
              index={3}
            />
          </div>

          <AstryxSection
            title="Spend heatmap"
            subtitle="Category by month — darker cells indicate higher spend"
            icon={CalendarRange as IconType}
            actions={
              <Selector
                label="Year"
                isLabelHidden
                size="sm"
                width={96}
                value={String(year)}
                onChange={(val) => setYear(Number(val))}
                options={years.map((y) => ({
                  value: String(y),
                  label: String(y),
                }))}
              />
            }
            index={4}
          >
            <ExpenseHeatmap
              cells={summary.heatmap}
              year={summary.year}
              maxValue={summary.maxHeatmapValue}
            />
          </AstryxSection>

          {summary.byCategory.length > 0 && (
            <AstryxAnimatedItem index={5}>
              <div className="astryx-grid-4">
                {summary.byCategory.map((row) => (
                  <Card
                    key={row.category}
                    padding={4}
                    className="astryx-interactive-card"
                  >
                    <VStack gap={2}>
                      <HStack gap={2} vAlign="center">
                        <span
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            categoryColor(row.category),
                          )}
                          aria-hidden
                        />
                        <Text
                          type="supporting"
                          color="secondary"
                          weight="medium"
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {row.label}
                        </Text>
                      </HStack>
                      <Text
                        type="body"
                        size="lg"
                        weight="semibold"
                        color="primary"
                        hasTabularNumbers
                        as="div"
                      >
                        {formatPrice(row.total)}
                      </Text>
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {row.count} entries
                      </Text>
                    </VStack>
                  </Card>
                ))}
              </div>
            </AstryxAnimatedItem>
          )}
        </>
      )}

      <AstryxSection
        title="Expense log"
        contentPadding={0}
        index={6}
        actions={
          <>
            <Selector
              label="Filter by category"
              isLabelHidden
              size="sm"
              width={190}
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                setPage(1);
              }}
              options={[
                { value: "", label: "All categories" },
                ...EXPENSE_CATEGORIES.map((c) => ({
                  value: c.id,
                  label: c.label,
                })),
              ]}
            />
            <Button
              label="Apply"
              variant="primary"
              size="sm"
              onClick={() => {
                setPage(1);
                void refetchList();
              }}
            />
          </>
        }
      >
        <div style={{ overflowX: "auto" }} data-lenis-prevent>
          <Table density="balanced" dividers="rows" hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell>Description</TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Amount
                </TableHeaderCell>
                <TableHeaderCell>By</TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Actions
                </TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton width="100%" height={18} radius={1} index={i} />
                    </TableCell>
                  </TableRow>
                ))
              ) : expenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Center style={{ paddingBlock: "var(--spacing-8, 32px)" }}>
                      <EmptyState
                        title="No expenses yet — add shipping, packing, or ad spend above"
                        isCompact
                      />
                    </Center>
                  </TableCell>
                </TableRow>
              ) : (
                expenses.map((e) => (
                  <TableRow key={e._id} className="astryx-row-interactive">
                    <TableCell style={{ whiteSpace: "nowrap" }}>
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {formatDate(e.expenseDate)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="neutral"
                        label={categoryLabel(e.category)}
                      />
                    </TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text type="body" weight="medium" color="primary">
                          {e.title}
                        </Text>
                        {e.notes && (
                          <Text
                            type="supporting"
                            color="secondary"
                            style={{
                              maxWidth: 260,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {e.notes}
                          </Text>
                        )}
                      </VStack>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <Text
                        type="body"
                        weight="medium"
                        hasTabularNumbers
                        style={{ color: "var(--color-text-error)" }}
                      >
                        {formatPrice(e.amount)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" color="secondary">
                        {e.createdBy?.name ?? "Admin"}
                      </Text>
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <HStack gap={1} hAlign="end">
                        <IconButton
                          label={`Edit ${e.title}`}
                          variant="ghost"
                          size="sm"
                          icon={<Pencil size={14} strokeWidth={1.75} />}
                          onClick={() => setEditExpense(e)}
                        />
                        <IconButton
                          label={`Remove ${e.title}`}
                          variant="ghost"
                          size="sm"
                          icon={<Trash2 size={14} strokeWidth={1.75} />}
                          onClick={() => handleVoid(e)}
                        />
                      </HStack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <>
            <Divider />
            <div
              style={{
                paddingInline: "var(--spacing-5, 20px)",
                paddingBlock: "var(--spacing-3, 12px)",
              }}
            >
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  Page {page} of {totalPages}
                </Text>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onChange={setPage}
                  variant="compact"
                  size="sm"
                />
              </HStack>
            </div>
          </>
        )}
      </AstryxSection>

      <Center style={{ paddingBottom: "var(--spacing-4, 16px)" }}>
        <Text type="supporting" color="secondary">
          Changes are recorded in{" "}
          <Link
            href="/admin/security/audit"
            style={{
              color: "var(--color-text-primary)",
              fontWeight: "var(--font-weight-medium, 500)",
              textDecoration: "underline",
              textUnderlineOffset: 3,
            }}
          >
            Security audit
          </Link>{" "}
          and kept separate from inventory stock logs
        </Text>
      </Center>

      {showForm && (
        <ExpenseFormModal
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setPage(1);
            invalidateExpenses();
          }}
        />
      )}
      {editExpense && (
        <ExpenseFormModal
          initial={editExpense}
          onClose={() => setEditExpense(null)}
          onSaved={invalidateExpenses}
        />
      )}
    </AstryxPageFrame>
  );
}
