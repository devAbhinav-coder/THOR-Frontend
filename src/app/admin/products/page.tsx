"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  EyeOff,
  LayoutGrid,
  List,
  RefreshCw,
  Eye,
  Crown,
  Search,
} from "lucide-react";
import { adminApi, productApi } from "@/lib/api";
import {
  fetchAdminCatalogCategories,
  fetchAdminCatalogSubcategories,
} from "@/lib/adminCatalog";
import AdminCategorySubcategoryFilters from "@/components/admin/shared/AdminCategorySubcategoryFilters";
import { Product } from "@/types";
import { sumVariantStock, variantStockSummary } from "@/lib/productStock";
import { adminProductListThumbnail } from "@/lib/adminProductDisplay";
import OrderLineThumbnail from "@/components/orders/OrderLineThumbnail";
import { getProductPriceDisplay } from "@/lib/productPricing";
import ProductFormModal from "@/components/admin/ProductFormModal";
import AdminPremiumBadge, {
  isAdminPremiumProduct,
} from "@/components/admin/AdminPremiumBadge";
import toast from "react-hot-toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { LOW_STOCK_ALERT_EXCLUSIVE_MAX } from "@/lib/inventoryConstants";
import AdminErrorState from "@/components/admin/AdminErrorState";
import ProductSalesBreakdownModal, {
  type ProductSalesBreakdownTarget,
} from "@/components/admin/inventory/ProductSalesBreakdownModal";
import ProductViewsBreakdownModal, {
  type ProductViewsBreakdownTarget,
} from "@/components/admin/inventory/ProductViewsBreakdownModal";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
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

/** Admin "sold" = lifetime units in paid orders (same as Inventory / Revenue / Analytics). */
function adminSoldUnits(p: Product): number {
  return p.paidSoldUnits ?? p.soldCount ?? 0;
}

type QuickFilter = "all" | "featured" | "active" | "inactive" | "premium";
type SortValue =
  | "-createdAt"
  | "-viewCount"
  | "viewCount"
  | "-soldCount"
  | "soldCount";

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "-createdAt", label: "Newest" },
  { value: "-soldCount", label: "Top sold" },
  { value: "soldCount", label: "Least sold" },
  { value: "-viewCount", label: "Most views" },
  { value: "viewCount", label: "Least views" },
];

const QUICK_FILTER_OPTIONS = [
  { id: "all" as const, label: "All", icon: null },
  { id: "premium" as const, label: "Premium", icon: Crown },
  { id: "featured" as const, label: "Featured", icon: Sparkles },
  { id: "active" as const, label: "Active", icon: CheckCircle2 },
  { id: "inactive" as const, label: "Inactive", icon: EyeOff },
];

const PAGE_LIMIT = 20;

type ProductsPageData = {
  products: Product[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalProducts: number;
  };
};

async function fetchAdminProductsPage(args: {
  page: number;
  query: string;
  sort: string;
  filter: QuickFilter;
  categoryFilter: string;
  subcategoryFilter: string;
}): Promise<ProductsPageData> {
  const { page, query, sort, filter, categoryFilter, subcategoryFilter } =
    args;
  const params: Record<string, string | number> = {
    page,
    limit: PAGE_LIMIT,
    sort,
  };
  if (filter === "featured") params.isFeatured = "true";
  if (filter === "active") params.isActive = "true";
  if (filter === "inactive") params.isActive = "false";
  if (filter === "premium") params.isPremium = "true";
  if (categoryFilter) params.category = categoryFilter;
  if (subcategoryFilter) params.subcategory = subcategoryFilter;

  try {
    if (query) {
      const searchRes = await adminApi.searchProducts({
        q: query,
        page,
        limit: PAGE_LIMIT,
        sortBy: sort,
        ...params,
      });
      const p = searchRes.pagination;
      return {
        products: searchRes.data.products,
        pagination: {
          currentPage: p?.currentPage ?? 1,
          totalPages: p?.totalPages ?? 1,
          totalProducts: p?.totalProducts ?? p?.total ?? 0,
        },
      };
    }
    const res = await adminApi.getProducts(params);
    const p = res.pagination;
    return {
      products: res.data.products,
      pagination: {
        currentPage: p?.currentPage ?? 1,
        totalPages: p?.totalPages ?? 1,
        totalProducts: p?.totalProducts ?? p?.total ?? 0,
      },
    };
  } catch {
    const fallback: Record<string, string | number> = {
      page,
      limit: PAGE_LIMIT,
      sort,
    };
    if (query) fallback.search = query;
    if (categoryFilter) fallback.category = categoryFilter;
    if (subcategoryFilter) fallback.subcategory = subcategoryFilter;
    if (filter === "featured") fallback.isFeatured = "true";
    if (filter === "active") fallback.isActive = "true";
    if (filter === "inactive") fallback.isActive = "false";
    if (filter === "premium") fallback.isPremium = "true";
    const res = await adminApi.getProducts(fallback);
    const p = res.pagination;
    return {
      products: res.data.products,
      pagination: {
        currentPage: p?.currentPage ?? 1,
        totalPages: p?.totalPages ?? 1,
        totalProducts: p?.totalProducts ?? p?.total ?? 0,
      },
    };
  }
}

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 420);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [subcategoryFilter, setSubcategoryFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortValue>("-createdAt");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [salesTarget, setSalesTarget] =
    useState<ProductSalesBreakdownTarget | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const openSales = useCallback((p: Product) => {
    setSalesTarget({ productId: p._id, productName: p.name });
  }, []);
  const [viewsTarget, setViewsTarget] =
    useState<ProductViewsBreakdownTarget | null>(null);
  const openViews = useCallback((p: Product) => {
    setViewsTarget({ productId: p._id, productName: p.name });
  }, []);

  useEffect(() => {
    try {
      const f = new URLSearchParams(window.location.search).get("filter");
      if (
        f === "premium" ||
        f === "featured" ||
        f === "active" ||
        f === "inactive"
      ) {
        setQuickFilter(f);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const productsQueryKey = [
    "admin-products",
    debouncedSearch,
    sortBy,
    categoryFilter,
    subcategoryFilter,
    quickFilter,
  ] as const;

  const {
    data,
    isLoading,
    isError: loadError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: productsQueryKey,
    queryFn: ({ pageParam = 1 }) =>
      fetchAdminProductsPage({
        page: pageParam,
        query: debouncedSearch,
        sort: sortBy,
        filter: quickFilter,
        categoryFilter,
        subcategoryFilter,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => {
      const { currentPage, totalPages } = last.pagination;
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
  });

  const products = useMemo(() => {
    const seen = new Set<string>();
    const out: Product[] = [];
    for (const page of data?.pages ?? []) {
      for (const product of page.products) {
        if (!seen.has(product._id)) {
          seen.add(product._id);
          out.push(product);
        }
      }
    }
    return out;
  }, [data?.pages]);
  const pagination = data?.pages.at(-1)?.pagination ?? {
    currentPage: 1,
    totalPages: 1,
    totalProducts: 0,
  };
  const isRefreshing = isRefetching && !isFetchingNextPage;

  useEffect(() => {
    if (!hasNextPage || isLoading || isFetchingNextPage || !loadMoreRef.current)
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, isLoading, isFetchingNextPage, fetchNextPage]);

  const { data: catalogCategories = [] } = useQuery({
    queryKey: ["admin-catalog-categories"],
    queryFn: fetchAdminCatalogCategories,
  });

  const { data: catalogSubcategories = [] } = useQuery({
    queryKey: ["admin-catalog-subcategories"],
    queryFn: fetchAdminCatalogSubcategories,
  });

  const productCategoryOptions = catalogCategories
    .filter((c) => !c.isGiftCategory && c.name.toLowerCase() !== "gifting")
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));

  useEffect(() => {
    setSubcategoryFilter("");
  }, [categoryFilter]);

  const openProductEditor = useCallback((product: Product) => {
    setEditProduct(product);
    setIsModalOpen(true);
  }, []);

  const filtered = products;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productApi.delete(id),
    onSuccess: () => {
      toast.success("Product deleted");
      setDeleteConfirm(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error.message || "Failed to delete product");
    },
  });

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const handleSave = (savedProduct?: Product) => {
    setIsModalOpen(false);
    setEditProduct(null);
    if (savedProduct?._id) {
      queryClient.setQueriesData(
        { queryKey: ["admin-products"] },
        (old: unknown) => {
          if (!old || typeof old !== "object" || !("pages" in old)) return old;
          const typed = old as {
            pages: ProductsPageData[];
            pageParams: unknown[];
          };
          let found = false;
          const pages = typed.pages.map((page) => {
            const idx = page.products.findIndex(
              (p) => p._id === savedProduct._id,
            );
            if (idx < 0) return page;
            found = true;
            const next = [...page.products];
            next[idx] = { ...page.products[idx], ...savedProduct };
            return { ...page, products: next };
          });
          if (found) return { ...typed, pages };
          const [first, ...rest] = typed.pages;
          if (!first) {
            return {
              ...typed,
              pages: [
                {
                  products: [savedProduct],
                  pagination: {
                    currentPage: 1,
                    totalPages: 1,
                    totalProducts: 1,
                  },
                },
              ],
            };
          }
          return {
            ...typed,
            pages: [
              {
                ...first,
                products: [savedProduct, ...first.products],
                pagination: {
                  ...first.pagination,
                  totalProducts: first.pagination.totalProducts + 1,
                },
              },
              ...rest,
            ],
          };
        },
      );
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const stockMeta = (p: Product) => {
    const total = sumVariantStock(p);
    const breakdown = variantStockSummary(p);
    return { total, breakdown };
  };

  const stockColor = (total: number): string => {
    if (total === 0) return "var(--color-text-error)";
    if (total < LOW_STOCK_ALERT_EXCLUSIVE_MAX)
      return "var(--color-text-warning)";
    return "var(--color-text-success)";
  };

  const renderPrice = (product: Product) => {
    const d = getProductPriceDisplay(product);
    return (
      <VStack gap={0.5}>
        <Text
          type="body"
          weight="semibold"
          color="primary"
          hasTabularNumbers
          style={{ lineHeight: 1.2 }}
        >
          {d.sellLabel}
        </Text>
        {d.mrpLabel ? (
          <Text
            type="supporting"
            color="disabled"
            hasTabularNumbers
            style={{ textDecoration: "line-through" }}
          >
            MRP {d.mrpLabel}
          </Text>
        ) : null}
        {d.spreadNote ? (
          <Text type="supporting" color="accent">
            {d.spreadNote}
          </Text>
        ) : null}
      </VStack>
    );
  };

  const handleRefresh = () => {
    void refetch();
  };

  return (
    <AstryxPageFrame gap={4}>
      {loadError && !isLoading ? (
        <AdminErrorState
          title="Couldn’t load products"
          message="Verify the API is reachable and you are signed in as admin."
          onRetry={() => void refetch()}
        />
      ) : null}

      {!loadError ? (
        <AstryxSection padding={0} index={0}>
          {/* Toolbar */}
          <div
            className="astryx-sticky-surface"
            style={{
              position: "sticky",
              top: 0,
              zIndex: 20,
              padding: "var(--spacing-3, 12px) var(--spacing-4, 16px)",
              backgroundColor: "var(--color-background-surface)",
              borderTopLeftRadius: "var(--radius-card, 12px)",
              borderTopRightRadius: "var(--radius-card, 12px)",
            }}
          >
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Heading level={1} color="primary" style={{ fontSize: "var(--font-size-lg, 18px)", flexShrink: 0 }}>
                Products
              </Heading>

              <div
                aria-hidden
                className="hidden sm:block"
                style={{
                  width: 1,
                  height: 22,
                  backgroundColor: "var(--color-border)",
                  flexShrink: 0,
                }}
              />

              <div style={{ minWidth: 160, flex: "0 1 190px" }}>
                <TextInput
                  label="Search products"
                  isLabelHidden
                  size="sm"
                  type="search"
                  value={search}
                  onChange={setSearch}
                  placeholder="Search name, SKU…"
                  isLoading={isLoading && search.trim() !== debouncedSearch}
                  startIcon={<Icon icon={Search as IconType} size="sm" />}
                  hasClear
                />
              </div>

              <AdminCategorySubcategoryFilters
                categories={productCategoryOptions}
                allSubcategories={catalogSubcategories}
                categoryValue={categoryFilter}
                subcategoryValue={subcategoryFilter}
                onCategoryChange={setCategoryFilter}
                onSubcategoryChange={setSubcategoryFilter}
              />

              <div style={{ width: 132 }}>
                <Selector
                  label="Sort products"
                  isLabelHidden
                  size="sm"
                  options={SORT_OPTIONS}
                  value={sortBy}
                  onChange={(val) => setSortBy(val as SortValue)}
                />
              </div>

              <span className="hidden sm:inline-flex">
                <Badge
                  variant="neutral"
                  label={`${filtered.length}/${pagination.totalProducts || products.length}`}
                />
              </span>

              <SegmentedControl
                label="View mode"
                size="sm"
                value={viewMode}
                onChange={(val) => setViewMode(val as "table" | "grid")}
              >
                <SegmentedControlItem
                  value="table"
                  label="List view"
                  isLabelHidden
                  icon={<Icon icon={List as IconType} size="sm" />}
                />
                <SegmentedControlItem
                  value="grid"
                  label="Grid view"
                  isLabelHidden
                  icon={<Icon icon={LayoutGrid as IconType} size="sm" />}
                />
              </SegmentedControl>

              <HStack gap={1.5} wrap="wrap">
                {QUICK_FILTER_OPTIONS.map((f) => {
                  const FilterIcon = f.icon;
                  const active = quickFilter === f.id;
                  return (
                    <Button
                      key={f.id}
                      label={f.label}
                      size="sm"
                      variant={active ? "primary" : "secondary"}
                      icon={
                        FilterIcon ? (
                          <Icon icon={FilterIcon as IconType} size="sm" />
                        ) : undefined
                      }
                      onClick={() => setQuickFilter(f.id)}
                    />
                  );
                })}
              </HStack>

              <HStack
                gap={1.5}
                vAlign="center"
                style={{ marginLeft: "auto", flexShrink: 0 }}
              >
                <Button
                  label="Refresh products"
                  isIconOnly
                  size="sm"
                  variant="secondary"
                  tooltip="Refresh list"
                  isLoading={isRefreshing}
                  isDisabled={isRefreshing || isLoading}
                  icon={
                    !isRefreshing ? (
                      <Icon icon={RefreshCw as IconType} size="sm" />
                    ) : undefined
                  }
                  onClick={handleRefresh}
                />
                <Button
                  label="View store"
                  isIconOnly
                  size="sm"
                  variant="secondary"
                  tooltip="Open storefront"
                  as={Link}
                  href="/shop"
                  target="_blank"
                  rel="noreferrer"
                  icon={<Icon icon={Eye as IconType} size="sm" />}
                />
                <Button
                  label="Add"
                  size="sm"
                  variant="primary"
                  icon={<Icon icon={Plus as IconType} size="sm" />}
                  onClick={() => {
                    setEditProduct(null);
                    setIsModalOpen(true);
                  }}
                />
              </HStack>
            </HStack>
          </div>

          <Divider />

          {/* Desktop / Tablet - List View */}
          {viewMode === "table" ? (
            <div
              key="table-desktop"
              className="hidden md:block astryx-panel-switch"
              style={{ overflowX: "auto", overflowY: "hidden" }}
            >
              <Table density="balanced" dividers="rows" hasHover>
                <TableHeader>
                  <TableRow isHeaderRow>
                    <TableHeaderCell>Product</TableHeaderCell>
                    <TableHeaderCell>Category</TableHeaderCell>
                    <TableHeaderCell>Price</TableHeaderCell>
                    <TableHeaderCell>Stock</TableHeaderCell>
                    <TableHeaderCell>Metrics</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell style={{ width: 56 }} />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading
                    ? [...Array(5)].map((_, i) => (
                        <TableRow key={i}>
                          <TableCell colSpan={7}>
                            <Skeleton
                              width="100%"
                              height={18}
                              radius={1}
                              index={i}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    : filtered.map((product) => {
                        const sm = stockMeta(product);
                        return (
                          <TableRow
                            key={product._id}
                            role="button"
                            tabIndex={0}
                            onClick={() => openProductEditor(product)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openProductEditor(product);
                              }
                            }}
                            className="group astryx-row-interactive"
                            style={{ cursor: "pointer" }}
                          >
                            <TableCell>
                              <HStack gap={3} vAlign="center">
                                <div
                                  style={{
                                    width: 40,
                                    aspectRatio: "3/4",
                                    flexShrink: 0,
                                  }}
                                >
                                  <OrderLineThumbnail
                                    image={adminProductListThumbnail(product)}
                                    name={product.name}
                                    className="h-full w-full rounded-lg shadow-sm"
                                    sizes="40px"
                                  />
                                </div>
                                <VStack gap={1} style={{ minWidth: 0 }}>
                                  <Text
                                    type="body"
                                    weight="semibold"
                                    color="primary"
                                    maxLines={1}
                                    style={{ maxWidth: 200 }}
                                  >
                                    {product.name}
                                  </Text>
                                  <HStack gap={1.5} vAlign="center" wrap="wrap">
                                    {isAdminPremiumProduct(product) ? (
                                      <AdminPremiumBadge compact />
                                    ) : null}
                                    {product.isFeatured ? (
                                      <Badge variant="info" label="Featured" />
                                    ) : null}
                                    {product.fabric ? (
                                      <Text type="supporting" color="secondary">
                                        {product.fabric}
                                      </Text>
                                    ) : null}
                                  </HStack>
                                </VStack>
                              </HStack>
                            </TableCell>
                            <TableCell>
                              <VStack gap={0.5}>
                                <Text
                                  type="body"
                                  weight="medium"
                                  color="primary"
                                >
                                  {product.category}
                                </Text>
                                {product.subcategory ? (
                                  <Text type="supporting" color="secondary">
                                    {product.subcategory}
                                  </Text>
                                ) : null}
                              </VStack>
                            </TableCell>
                            <TableCell>{renderPrice(product)}</TableCell>
                            <TableCell>
                              <VStack gap={0.5}>
                                <Text
                                  type="body"
                                  weight="semibold"
                                  hasTabularNumbers
                                  style={{ color: stockColor(sm.total) }}
                                >
                                  {sm.total === 0
                                    ? "Out of stock"
                                    : `${sm.total} in stock`}
                                </Text>
                                {sm.breakdown ? (
                                  <span
                                    title="Stock per variant"
                                    style={{ maxWidth: 140 }}
                                  >
                                    <Text type="supporting" color="secondary">
                                      {sm.breakdown}
                                    </Text>
                                  </span>
                                ) : null}
                              </VStack>
                            </TableCell>
                            <TableCell>
                              <VStack gap={1} hAlign="start">
                                <Button
                                  label={`${adminSoldUnits(product)} sold`}
                                  size="sm"
                                  variant="secondary"
                                  tooltip="Paid-order units · click for channel / order breakdown"
                                  icon={
                                    <Icon icon={List as IconType} size="sm" />
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openSales(product);
                                  }}
                                />
                                <Button
                                  label={`${product.viewCount || 0} views`}
                                  size="sm"
                                  variant="ghost"
                                  tooltip="Unique shopper views · click for source / device / day breakdown"
                                  icon={
                                    <Icon icon={Eye as IconType} size="sm" />
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openViews(product);
                                  }}
                                />
                              </VStack>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={product.isActive ? "success" : "error"}
                                label={product.isActive ? "Active" : "Inactive"}
                              />
                            </TableCell>
                            <TableCell style={{ textAlign: "right" }}>
                              <div className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                                <Button
                                  label="Delete product"
                                  isIconOnly
                                  size="sm"
                                  variant="ghost"
                                  tooltip="Delete product"
                                  icon={
                                    <Icon icon={Trash2 as IconType} size="sm" />
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteConfirm(product._id);
                                  }}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                </TableBody>
              </Table>
            </div>
          ) : null}

          {/* Desktop / Tablet - Grid View */}
          {viewMode === "grid" ? (
            <div
              key="grid-desktop"
              className="hidden md:block astryx-panel-switch"
              style={{ padding: "var(--spacing-4, 16px)" }}
            >
              <Grid columns={{ minWidth: 230, max: 4 }} gap={4}>
                {isLoading
                  ? [...Array(8)].map((_, i) => (
                      <Card key={i} padding={0} style={{ overflow: "hidden" }}>
                        <div style={{ aspectRatio: "3/4" }}>
                          <Skeleton
                            width="100%"
                            height="100%"
                            radius={0}
                            index={i}
                          />
                        </div>
                        <div style={{ padding: "var(--spacing-3, 12px)" }}>
                          <Skeleton
                            width="70%"
                            height={16}
                            radius={1}
                            index={i + 1}
                          />
                        </div>
                      </Card>
                    ))
                  : filtered.map((product, idx) => {
                      const sm = stockMeta(product);
                      return (
                        <AstryxAnimatedItem key={product._id} index={idx}>
                          <Card
                            padding={0}
                            role="button"
                            tabIndex={0}
                            onClick={() => openProductEditor(product)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openProductEditor(product);
                              }
                            }}
                            className="group astryx-interactive-card"
                            style={{
                              position: "relative",
                              overflow: "hidden",
                              cursor: "pointer",
                              height: "100%",
                            }}
                          >
                            <div
                              style={{
                                position: "relative",
                                width: "100%",
                                aspectRatio: "3/4",
                                backgroundColor: "var(--color-background-muted)",
                              }}
                            >
                              <OrderLineThumbnail
                                image={adminProductListThumbnail(product)}
                                name={product.name}
                                className="h-full w-full rounded-none border-0"
                                sizes="320px"
                              />
                            </div>
                            <div style={{ padding: "var(--spacing-3, 12px)" }}>
                              <VStack gap={2}>
                                <VStack gap={0.5}>
                                  <Text
                                    type="body"
                                    weight="semibold"
                                    color="primary"
                                    className="line-clamp-2"
                                  >
                                    {product.name}
                                  </Text>
                                  <Text type="supporting" color="secondary">
                                    {product.category}
                                    {product.subcategory
                                      ? ` · ${product.subcategory}`
                                      : ""}
                                  </Text>
                                </VStack>

                                <HStack hAlign="between" vAlign="center" gap={2}>
                                  {renderPrice(product)}
                                  <Badge
                                    variant={
                                      product.isActive ? "success" : "error"
                                    }
                                    label={
                                      product.isActive ? "Active" : "Inactive"
                                    }
                                  />
                                </HStack>

                                <VStack gap={0.5}>
                                  <Text
                                    type="supporting"
                                    weight="semibold"
                                    hasTabularNumbers
                                    style={{ color: stockColor(sm.total) }}
                                  >
                                    {sm.total === 0
                                      ? "Out of stock"
                                      : `${sm.total} in stock`}
                                  </Text>
                                  {sm.breakdown ? (
                                    <Text type="supporting" color="disabled">
                                      Variants: {sm.breakdown}
                                    </Text>
                                  ) : null}
                                </VStack>

                                <Divider />

                                <HStack hAlign="between" vAlign="center">
                                  <Button
                                    label={String(product.viewCount || 0)}
                                    variant="ghost"
                                    size="sm"
                                    tooltip="Unique shopper views · click for source / device / day breakdown"
                                    icon={
                                      <Icon icon={Eye as IconType} size="sm" />
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openViews(product);
                                    }}
                                  />
                                  <Button
                                    label={`${adminSoldUnits(product)} sold`}
                                    variant="secondary"
                                    size="sm"
                                    tooltip="Paid-order units · click for channel / order breakdown"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openSales(product);
                                    }}
                                  />
                                </HStack>
                              </VStack>
                            </div>

                            <div
                              className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
                              style={{
                                position: "absolute",
                                top: "var(--spacing-2, 8px)",
                                right: "var(--spacing-2, 8px)",
                                zIndex: 10,
                              }}
                            >
                              <Button
                                label="Delete product"
                                isIconOnly
                                size="sm"
                                variant="secondary"
                                tooltip="Delete product"
                                icon={
                                  <Icon icon={Trash2 as IconType} size="sm" />
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteConfirm(product._id);
                                }}
                              />
                            </div>
                          </Card>
                        </AstryxAnimatedItem>
                      );
                    })}
              </Grid>
            </div>
          ) : null}

          {/* Mobile cards - List view */}
          {viewMode === "table" ? (
            <div className="md:hidden">
              {isLoading ? (
                <VStack gap={0}>
                  {[...Array(6)].map((_, i) => (
                    <div key={i}>
                      <div style={{ padding: "var(--spacing-4, 16px)" }}>
                        <Skeleton
                          width="100%"
                          height={20}
                          radius={1}
                          index={i}
                        />
                      </div>
                      {i < 5 ? <Divider /> : null}
                    </div>
                  ))}
                </VStack>
              ) : (
                <VStack gap={0}>
                  {filtered.map((product, idx) => {
                    const sm = stockMeta(product);
                    return (
                      <div key={product._id}>
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => openProductEditor(product)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openProductEditor(product);
                            }
                          }}
                          className="astryx-row-interactive"
                          style={{
                            padding: "var(--spacing-4, 16px)",
                            cursor: "pointer",
                          }}
                        >
                          <HStack gap={3} vAlign="start">
                            <div
                              style={{
                                width: 64,
                                aspectRatio: "3/4",
                                flexShrink: 0,
                              }}
                            >
                              <OrderLineThumbnail
                                image={adminProductListThumbnail(product)}
                                name={product.name}
                                className="h-full w-full rounded-xl"
                                sizes="64px"
                              />
                            </div>
                            <VStack gap={1.5} style={{ flex: 1, minWidth: 0 }}>
                              <VStack gap={0.5}>
                                <Text
                                  type="body"
                                  weight="semibold"
                                  color="primary"
                                  maxLines={1}
                                >
                                  {product.name}
                                </Text>
                                <Text type="supporting" color="secondary">
                                  {product.category}
                                  {product.subcategory
                                    ? ` · ${product.subcategory}`
                                    : ""}
                                  {product.fabric ? ` · ${product.fabric}` : ""}
                                </Text>
                              </VStack>
                              {renderPrice(product)}
                              <HStack gap={2} vAlign="center" wrap="wrap">
                                {isAdminPremiumProduct(product) ? (
                                  <AdminPremiumBadge compact />
                                ) : null}
                                {product.isFeatured ? (
                                  <Badge variant="info" label="Featured" />
                                ) : null}
                                <Badge
                                  variant={
                                    product.isActive ? "success" : "error"
                                  }
                                  label={
                                    product.isActive ? "Active" : "Inactive"
                                  }
                                />
                                <Text
                                  type="supporting"
                                  weight="semibold"
                                  hasTabularNumbers
                                  style={{ color: stockColor(sm.total) }}
                                >
                                  {sm.total === 0
                                    ? "Out of stock"
                                    : `${sm.total} in stock`}
                                </Text>
                              </HStack>
                              {sm.breakdown ? (
                                <Text type="supporting" color="disabled">
                                  Variants: {sm.breakdown}
                                </Text>
                              ) : null}
                            </VStack>
                            <Button
                              label="Delete product"
                              isIconOnly
                              size="sm"
                              variant="secondary"
                              icon={
                                <Icon icon={Trash2 as IconType} size="sm" />
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirm(product._id);
                              }}
                            />
                          </HStack>
                        </div>
                        {idx < filtered.length - 1 ? <Divider /> : null}
                      </div>
                    );
                  })}
                </VStack>
              )}
            </div>
          ) : null}

          {/* Mobile cards - Grid view */}
          {viewMode === "grid" ? (
            <div
              className="md:hidden"
              style={{ padding: "var(--spacing-3, 12px)" }}
            >
              <Grid columns={2} gap={3}>
                {isLoading
                  ? [...Array(6)].map((_, i) => (
                      <Card key={i} padding={0} style={{ overflow: "hidden" }}>
                        <div style={{ aspectRatio: "3/4" }}>
                          <Skeleton
                            width="100%"
                            height="100%"
                            radius={0}
                            index={i}
                          />
                        </div>
                        <div style={{ padding: 10 }}>
                          <Skeleton width="75%" height={14} radius={1} />
                        </div>
                      </Card>
                    ))
                  : filtered.map((product) => {
                      const sm = stockMeta(product);
                      return (
                        <Card
                          key={product._id}
                          padding={0}
                          role="button"
                          tabIndex={0}
                          onClick={() => openProductEditor(product)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openProductEditor(product);
                            }
                          }}
                          className="astryx-interactive-card"
                          style={{
                            position: "relative",
                            overflow: "hidden",
                            cursor: "pointer",
                          }}
                        >
                          <div
                            style={{
                              position: "relative",
                              width: "100%",
                              aspectRatio: "3/4",
                              backgroundColor: "var(--color-background-muted)",
                            }}
                          >
                            <OrderLineThumbnail
                              image={adminProductListThumbnail(product)}
                              name={product.name}
                              className="h-full w-full rounded-none border-0"
                              sizes="180px"
                            />
                          </div>
                          <div style={{ padding: 10 }}>
                            <VStack gap={1}>
                              <Text
                                type="supporting"
                                weight="semibold"
                                color="primary"
                                className="line-clamp-2"
                              >
                                {product.name}
                              </Text>
                              <Text
                                type="supporting"
                                color="secondary"
                                className="line-clamp-1"
                              >
                                {product.category}
                                {product.subcategory
                                  ? ` · ${product.subcategory}`
                                  : ""}
                              </Text>
                              {renderPrice(product)}
                              <HStack hAlign="between" vAlign="center">
                                <Badge
                                  variant={
                                    product.isActive ? "success" : "error"
                                  }
                                  label={
                                    product.isActive ? "Active" : "Inactive"
                                  }
                                />
                              </HStack>
                              <Text
                                type="supporting"
                                weight="semibold"
                                hasTabularNumbers
                                style={{ color: stockColor(sm.total) }}
                              >
                                {sm.total === 0
                                  ? "Out of stock"
                                  : `${sm.total} in stock`}
                              </Text>
                            </VStack>
                          </div>
                          <div
                            style={{
                              position: "absolute",
                              top: 6,
                              right: 6,
                              zIndex: 10,
                            }}
                          >
                            <Button
                              label="Delete product"
                              isIconOnly
                              size="sm"
                              variant="secondary"
                              icon={
                                <Icon icon={Trash2 as IconType} size="sm" />
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirm(product._id);
                              }}
                            />
                          </div>
                        </Card>
                      );
                    })}
              </Grid>
            </div>
          ) : null}

          {!isLoading && filtered.length === 0 && !loadError ? (
            <div style={{ padding: "var(--spacing-8, 32px)" }}>
              <EmptyState
                title="No products match your filters."
                isCompact
                actions={
                  <Button
                    label="Add a product"
                    variant="secondary"
                    onClick={() => setIsModalOpen(true)}
                  />
                }
              />
            </div>
          ) : null}

          <div ref={loadMoreRef} style={{ height: 1 }} aria-hidden />
        </AstryxSection>
      ) : null}

      {isFetchingNextPage ? (
        <Center style={{ paddingBlock: "var(--spacing-6, 24px)" }}>
          <Spinner size="lg" />
        </Center>
      ) : null}

      <AlertDialog
        isOpen={deleteConfirm !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleteConfirm(null);
        }}
        title="Delete this product?"
        description="This action cannot be undone. All images will be removed from Cloudinary."
        cancelLabel="Cancel"
        actionLabel="Delete"
        actionVariant="destructive"
        isActionLoading={deleteMutation.isPending}
        onAction={() => {
          if (deleteConfirm) handleDelete(deleteConfirm);
        }}
      />

      {isModalOpen ? (
        <ProductFormModal
          product={editProduct}
          onClose={() => {
            setIsModalOpen(false);
            setEditProduct(null);
          }}
          onSave={handleSave}
        />
      ) : null}

      <ProductSalesBreakdownModal
        target={salesTarget}
        onClose={() => setSalesTarget(null)}
        period="lifetime"
        onCountersSynced={() => {
          void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
          void queryClient.invalidateQueries({
            queryKey: ["admin-inventory-stock"],
          });
        }}
      />
      <ProductViewsBreakdownModal
        target={viewsTarget}
        onClose={() => setViewsTarget(null)}
        period="lifetime"
        onCounterRecounted={() => {
          void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
        }}
      />
    </AstryxPageFrame>
  );
}
