"use client";

import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import {
  Crown,
  ExternalLink,
  Eye,
  Package,
  Pencil,
  Plus,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { sumVariantStock } from "@/lib/productStock";
import type { Product } from "@/types";
import ProductFormModal from "@/components/admin/ProductFormModal";
import AdminPremiumBadge from "@/components/admin/AdminPremiumBadge";
import AdminErrorState from "@/components/admin/AdminErrorState";
import ProductViewsBreakdownModal, {
  type ProductViewsBreakdownTarget,
} from "@/components/admin/inventory/ProductViewsBreakdownModal";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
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

export default function AdminPremiumPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [defaultIsPremium, setDefaultIsPremium] = useState(true);
  const [viewsTarget, setViewsTarget] =
    useState<ProductViewsBreakdownTarget | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "premium-products"],
    queryFn: async () => {
      const res = await adminApi.getProducts({
        isPremium: "true",
        limit: 200,
        page: 1,
        sort: "-updatedAt",
      });
      const rows = (res.data?.products ?? []) as Product[];
      return rows.filter((p) => p.isPremium === true);
    },
  });

  const products = data ?? [];

  const openCreate = () => {
    setEditProduct(null);
    setDefaultIsPremium(true);
    setIsModalOpen(true);
  };

  const openEdit = useCallback(async (p: Product) => {
    setDefaultIsPremium(true);
    setEditProduct(p);
    setIsModalOpen(true);
    try {
      const res = await adminApi.getProductById(p._id);
      if (res.data?.product) setEditProduct(res.data.product as Product);
    } catch {
      // List row is enough to open; full fetch is best-effort.
    }
  }, []);

  const handleSave = () => {
    setIsModalOpen(false);
    setEditProduct(null);
    void queryClient.invalidateQueries({
      queryKey: ["admin", "premium-products"],
    });
    void refetch();
  };

  return (
    <AstryxPageFrame>
      <div className="astryx-header-reveal">
        <Stack
          direction="horizontal"
          hAlign="between"
          vAlign="start"
          gap={4}
          wrap="wrap"
        >
          <VStack gap={2} style={{ minWidth: 0, flex: "1 1 320px" }}>
            <HStack gap={1.5} vAlign="center">
              <span style={{ color: "var(--color-text-secondary)", display: "inline-flex" }}>
                <Icon icon={Crown as IconType} size="sm" />
              </span>
              <Text type="supporting" weight="semibold" color="secondary">
                Premium Edit
              </Text>
            </HStack>
            <Heading level={1} color="primary">
              Premium collection
            </Heading>
            <Text
              type="body"
              color="secondary"
              style={{ maxWidth: 672 }}
            >
              Manage hand painted &amp; pure silk pieces for{" "}
              <Link
                href="/premium"
                style={{
                  color: "var(--color-text-primary)",
                  textDecoration: "underline",
                  textUnderlineOffset: 2,
                }}
              >
                /premium
              </Link>
              . Stock, orders, inventory, analytics, and revenue stay shared
              with the main catalog - Premium Edit is a storefront surface, not
              a separate warehouse.
            </Text>
          </VStack>

          <HStack gap={2} vAlign="center" wrap="wrap" style={{ flexShrink: 0 }}>
            <Button
              label="All products view"
              variant="secondary"
              as={Link}
              href="/admin/products?filter=premium"
            />
            <Button
              label="Add premium product"
              variant="primary"
              icon={<Icon icon={Plus as IconType} size="sm" />}
              onClick={openCreate}
            />
          </HStack>
        </Stack>
      </div>

      {isLoading ? (
        <AstryxAnimatedItem index={1}>
          <HStack gap={2} vAlign="center">
            <Spinner size="md" shade="subtle" />
            <Text type="body" color="secondary">
              Loading premium products…
            </Text>
          </HStack>
        </AstryxAnimatedItem>
      ) : null}

      {isError ? (
        <AdminErrorState
          title="Couldn't load premium products"
          message="Could not load premium products. Confirm the API is running, then refresh."
          onRetry={() => void refetch()}
        />
      ) : null}

      {!isLoading && !isError && products.length === 0 ? (
        <AstryxAnimatedItem index={1}>
          <AstryxEmptyCard
            icon={<Icon icon={Package as IconType} size="lg" />}
            title="No premium products yet"
            description="Create one here, or turn on Premium Edit on any product in Products."
            actions={
              <Button
                label="Add premium product"
                variant="primary"
                icon={<Icon icon={Plus as IconType} size="sm" />}
                onClick={openCreate}
              />
            }
          />
        </AstryxAnimatedItem>
      ) : null}

      {products.length > 0 ? (
        <AstryxSection padding={0} index={1}>
          <div style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Product</TableHeaderCell>
                  <TableHeaderCell>Premium URL</TableHeaderCell>
                  <TableHeaderCell>Price</TableHeaderCell>
                  <TableHeaderCell>Views</TableHeaderCell>
                  <TableHeaderCell>Stock</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }} />
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const slug = p.premiumSlug || p.slug;
                  const stock = sumVariantStock(p);
                  const thumb = p.images?.[0]?.url;
                  return (
                    <TableRow key={p._id} className="astryx-row-interactive">
                      <TableCell>
                        <HStack gap={3} vAlign="center">
                          <div
                            style={{
                              position: "relative",
                              height: 48,
                              width: 40,
                              borderRadius: "var(--radius-element, 6px)",
                              overflow: "hidden",
                              backgroundColor: "var(--color-background-muted)",
                              border: "1px solid var(--color-border)",
                              flexShrink: 0,
                            }}
                          >
                            {thumb ? (
                              <Image
                                src={thumb}
                                alt={p.name}
                                fill
                                className="object-cover"
                                sizes="40px"
                              />
                            ) : null}
                          </div>
                          <VStack gap={0.5} style={{ minWidth: 0 }}>
                            <HStack gap={2} vAlign="center" wrap="wrap">
                              <Text
                                type="body"
                                weight="medium"
                                color="primary"
                                maxLines={1}
                              >
                                {p.name}
                              </Text>
                              <AdminPremiumBadge compact />
                            </HStack>
                            <Text
                              type="supporting"
                              color="secondary"
                              maxLines={1}
                            >
                              {p.fabric || p.category || "-"}
                            </Text>
                          </VStack>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text type="code" color="secondary">
                          /premium/{slug}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text
                          type="body"
                          weight="semibold"
                          color="primary"
                          hasTabularNumbers
                        >
                          {formatPrice(p.price)}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Button
                          label={String(p.viewCount || 0)}
                          variant="ghost"
                          size="sm"
                          tooltip="Unique shopper views · click for source / device / day breakdown"
                          icon={<Icon icon={Eye as IconType} size="sm" />}
                          onClick={() =>
                            setViewsTarget({
                              productId: p._id,
                              productName: p.name,
                            })
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Text type="body" color="secondary" hasTabularNumbers>
                          {stock}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={p.isActive ? "success" : "warning"}
                          label={p.isActive ? "Active" : "Draft / inactive"}
                        />
                      </TableCell>
                      <TableCell style={{ textAlign: "right" }}>
                        <HStack gap={2} vAlign="center" hAlign="end">
                          <Button
                            label="Edit"
                            variant="secondary"
                            size="sm"
                            icon={<Icon icon={Pencil as IconType} size="sm" />}
                            onClick={() => void openEdit(p)}
                          />
                          {p.isActive !== false ? (
                            <Button
                              label="View"
                              variant="secondary"
                              size="sm"
                              as={Link}
                              href={`/premium/${encodeURIComponent(slug)}`}
                              target="_blank"
                              rel="noreferrer"
                              endContent={
                                <Icon
                                  icon={ExternalLink as IconType}
                                  size="sm"
                                />
                              }
                            />
                          ) : (
                            <span title="Activate product to preview on /premium">
                              <Text
                                type="supporting"
                                style={{ color: "var(--color-text-warning)" }}
                              >
                                Publish to view
                              </Text>
                            </span>
                          )}
                        </HStack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </AstryxSection>
      ) : null}

      {isModalOpen ? (
        <ProductFormModal
          product={editProduct}
          defaultIsPremium={defaultIsPremium}
          onClose={() => {
            setIsModalOpen(false);
            setEditProduct(null);
          }}
          onSave={handleSave}
        />
      ) : null}

      <ProductViewsBreakdownModal
        target={viewsTarget}
        onClose={() => setViewsTarget(null)}
        period="lifetime"
        onCounterRecounted={() => {
          void queryClient.invalidateQueries({
            queryKey: ["admin", "premium-products"],
          });
          void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
        }}
      />
    </AstryxPageFrame>
  );
}
