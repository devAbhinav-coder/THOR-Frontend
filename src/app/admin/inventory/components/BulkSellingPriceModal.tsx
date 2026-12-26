"use client";

import { useEffect, useMemo, useState } from "react";
import { Percent, TrendingDown, TrendingUp } from "lucide-react";
import toast from "react-hot-toast";
import { useQuery } from "@tanstack/react-query";
import type { Category, SubCategory } from "@/types";
import AdminCategorySubcategoryFilters from "@/components/admin/shared/AdminCategorySubcategoryFilters";
import {
  fetchAdminCatalogCategories,
  fetchAdminCatalogSubcategories,
} from "@/lib/adminCatalog";
import { inventoryApi } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
} from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";

type PreviewResult = {
  productCount: number;
  skuCount: number;
  samples: {
    productId: string;
    productName: string;
    sku: string;
    oldPrice: number;
    newPrice: number;
  }[];
};

type Props = {
  open: boolean;
  onClose: () => void;
  onApplied: () => void;
  initialCategory?: string;
  initialSubcategory?: string;
};

export default function BulkSellingPriceModal({
  open,
  onClose,
  onApplied,
  initialCategory = "",
  initialSubcategory = "",
}: Props) {
  const [category, setCategory] = useState(initialCategory);
  const [subcategory, setSubcategory] = useState(initialSubcategory);
  const [percent, setPercent] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [applying, setApplying] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: catalogCategories = [] } = useQuery({
    queryKey: ["admin-catalog-categories"],
    queryFn: fetchAdminCatalogCategories,
    enabled: open,
  });

  const { data: catalogSubcategories = [] } = useQuery({
    queryKey: ["admin-catalog-subcategories"],
    queryFn: fetchAdminCatalogSubcategories,
    enabled: open,
  });

  const productCategoryOptions = useMemo(
    () =>
      (catalogCategories as Category[])
        .filter((c) => !c.isGiftCategory && c.name.toLowerCase() !== "gifting")
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name)),
    [catalogCategories],
  );

  useEffect(() => {
    if (!open) return;
    setCategory(initialCategory);
    setSubcategory(initialSubcategory);
    setPercent("");
    setNote("");
    setPreview(null);
    setConfirmOpen(false);
  }, [open, initialCategory, initialSubcategory]);

  useEffect(() => {
    setSubcategory("");
    setPreview(null);
  }, [category]);

  useEffect(() => {
    setPreview(null);
  }, [subcategory, percent]);

  const parsedPercent = parseFloat(percent);
  const percentValid =
    Number.isFinite(parsedPercent) &&
    parsedPercent !== 0 &&
    parsedPercent > -100 &&
    parsedPercent <= 500;

  const scopeLabel = category
    ? subcategory
      ? `${category} › ${subcategory}`
      : category
    : "";

  const runPreview = async () => {
    if (!category) {
      toast.error("Select a category first");
      return;
    }
    if (!percentValid) {
      toast.error("Enter a valid % change (−99 to +500, not 0)");
      return;
    }
    setLoadingPreview(true);
    try {
      const res = await inventoryApi.bulkAdjustSellingPrice({
        category,
        subcategory: subcategory || undefined,
        percentChange: parsedPercent,
        dryRun: true,
      });
      const result = (res.data as { result?: PreviewResult }).result;
      if (!result) {
        toast.error("Preview failed");
        return;
      }
      setPreview(result);
      if (result.skuCount === 0) {
        toast("No SKU prices would change in this scope", { icon: "ℹ️" });
      }
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "message" in e
          ? String((e as { message: string }).message)
          : "Preview failed";
      toast.error(msg);
    } finally {
      setLoadingPreview(false);
    }
  };

  const requestApply = () => {
    if (!category || !percentValid) return;
    if (!preview || preview.skuCount === 0) {
      toast.error("Run preview first — no SKUs to update");
      return;
    }
    setConfirmOpen(true);
  };

  const executeApply = async () => {
    if (!category || !percentValid || !preview || preview.skuCount === 0) return;

    setApplying(true);
    try {
      const res = await inventoryApi.bulkAdjustSellingPrice({
        category,
        subcategory: subcategory || undefined,
        percentChange: parsedPercent,
        dryRun: false,
        note: note.trim() || undefined,
      });
      const result = (res.data as { result?: PreviewResult }).result;
      toast.success(
        res.message ||
          `Updated ${result?.skuCount ?? preview.skuCount} SKU sell prices`,
      );
      setConfirmOpen(false);
      onApplied();
      onClose();
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "message" in e
          ? String((e as { message: string }).message)
          : "Bulk update failed";
      toast.error(msg);
    } finally {
      setApplying(false);
    }
  };

  const dir = parsedPercent > 0 ? "increase" : "decrease";

  return (
    <>
      <Dialog
        isOpen={open}
        onOpenChange={(isOpen) => {
          if (!isOpen) onClose();
        }}
        width={520}
        purpose="form"
        padding={0}
      >
        <Layout
          height="auto"
          defaultHasDividers
          header={
            <DialogHeader
              startContent={
                <span
                  style={{
                    color: "var(--color-text-secondary)",
                    display: "inline-flex",
                  }}
                >
                  <Icon icon={Percent as IconType} size="sm" />
                </span>
              }
              title="Bulk sell price"
              subtitle="Adjust catalog sell prices by % for all SKUs in a category (and optional subcategory). Each variant is updated individually."
              onOpenChange={(isOpen) => {
                if (!isOpen) onClose();
              }}
              hasDivider
            />
          }
          content={
            <LayoutContent>
              <div style={{ padding: "var(--spacing-5, 20px)" }}>
                <VStack gap={4}>
                  <VStack gap={1.5}>
                    <Text type="label" color="secondary" weight="semibold">
                      Scope
                    </Text>
                    <AdminCategorySubcategoryFilters
                      categories={productCategoryOptions}
                      allSubcategories={catalogSubcategories as SubCategory[]}
                      categoryValue={category}
                      subcategoryValue={subcategory}
                      onCategoryChange={setCategory}
                      onSubcategoryChange={setSubcategory}
                      className="w-full justify-start"
                    />
                  </VStack>

                  <HStack gap={2} vAlign="end">
                    <div style={{ flex: 1 }}>
                      <TextInput
                        label="Change (%)"
                        value={percent}
                        onChange={(val) => setPercent(val)}
                        placeholder="e.g. 10 or -5"
                        inputMode="decimal"
                        description="Positive = increase, negative = decrease. MRP / compare price is unchanged."
                      />
                    </div>
                    {parsedPercent > 0 ? (
                      <span
                        style={{
                          color: "var(--color-text-success)",
                          paddingBottom: 28,
                          display: "inline-flex",
                        }}
                      >
                        <Icon icon={TrendingUp as IconType} size="md" />
                      </span>
                    ) : null}
                    {parsedPercent < 0 ? (
                      <span
                        style={{
                          color: "var(--color-text-warning)",
                          paddingBottom: 28,
                          display: "inline-flex",
                        }}
                      >
                        <Icon icon={TrendingDown as IconType} size="md" />
                      </span>
                    ) : null}
                  </HStack>

                  <TextInput
                    label="Note (audit log)"
                    value={note}
                    onChange={(val) => setNote(val.slice(0, 500))}
                    placeholder="Optional reason for the log"
                  />

                  {preview ? (
                    <Card variant="muted" padding={3}>
                      <VStack gap={2}>
                        <Text type="body" weight="semibold" color="primary">
                          Preview:{" "}
                          <span style={{ color: "var(--color-text-accent)" }}>
                            {preview.skuCount} SKU
                            {preview.skuCount === 1 ? "" : "s"}
                          </span>{" "}
                          across {preview.productCount} product
                          {preview.productCount === 1 ? "" : "s"}
                        </Text>
                        {preview.samples.length > 0 ? (
                          <div style={{ maxHeight: 144, overflowY: "auto" }}>
                            <VStack gap={1}>
                              {preview.samples.map((s) => (
                                <Text
                                  key={`${s.productId}-${s.sku}`}
                                  type="supporting"
                                  color="secondary"
                                  maxLines={1}
                                  hasTabularNumbers
                                >
                                  <span
                                    style={{
                                      fontWeight: "var(--font-weight-medium, 500)",
                                      color: "var(--color-text-primary)",
                                    }}
                                  >
                                    {s.productName}
                                  </span>{" "}
                                  · {s.sku}: {formatPrice(s.oldPrice)} →{" "}
                                  <span
                                    style={{
                                      fontWeight: "var(--font-weight-semibold, 600)",
                                      color:
                                        s.newPrice > s.oldPrice
                                          ? "var(--color-text-success)"
                                          : "var(--color-text-warning)",
                                    }}
                                  >
                                    {formatPrice(s.newPrice)}
                                  </span>
                                </Text>
                              ))}
                            </VStack>
                          </div>
                        ) : null}
                      </VStack>
                    </Card>
                  ) : null}
                </VStack>
              </div>
            </LayoutContent>
          }
          footer={
            <LayoutFooter hasDivider>
              <HStack gap={2} wrap="wrap" style={{ width: "100%" }}>
                <Button
                  label={loadingPreview ? "Preview…" : "Preview impact"}
                  variant="secondary"
                  isDisabled={!category || !percentValid || loadingPreview}
                  isLoading={loadingPreview}
                  onClick={() => void runPreview()}
                />
                <Button
                  label={applying ? "Applying…" : "Apply to all SKUs"}
                  variant="primary"
                  isDisabled={
                    applying ||
                    !preview ||
                    preview.skuCount === 0 ||
                    loadingPreview
                  }
                  isLoading={applying}
                  onClick={requestApply}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>

      <AlertDialog
        isOpen={confirmOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen) setConfirmOpen(false);
        }}
        title="Apply bulk price change?"
        description={
          preview
            ? `Apply ${Math.abs(parsedPercent)}% ${dir} to ${preview.skuCount} SKU(s) in ${scopeLabel}? This updates every variant sell price in scope.`
            : ""
        }
        cancelLabel="Cancel"
        actionLabel="Apply"
        actionVariant="primary"
        isActionLoading={applying}
        onAction={() => void executeApply()}
      />
    </>
  );
}
