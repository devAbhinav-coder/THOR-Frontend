"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Tag, Archive } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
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
import { couponApi } from "@/lib/api";
import { Coupon } from "@/types";
import { formatDate, formatPrice } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import CouponFormModal from "@/components/admin/CouponFormModal";
import toast from "react-hot-toast";

export default function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const res = await couponApi.getAll();
      const list = res.data?.coupons;
      return Array.isArray(list) ? list : [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => couponApi.delete(id),
    onSuccess: () => {
      toast.success("Coupon deleted");
      void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
    onError: () => toast.error("Failed to delete coupon"),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => couponApi.archive(id),
    onSuccess: () => {
      toast.success("Coupon archived");
      void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
    },
    onError: () => toast.error("Failed to archive"),
  });

  const handleDelete = (id: string) => {
    if (!confirm("Delete this coupon?")) return;
    deleteMutation.mutate(id);
  };

  const handleArchive = (id: string, code: string) => {
    if (!confirm(`Archive ${code}?`)) return;
    archiveMutation.mutate(id);
  };

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Coupons"
        badge="Offers"
        description="Public offers show on the storefront visit popup, cart & checkout. Code-only coupons stay hidden for influencers & private promos - shoppers must type the code."
        actions={
          <Button
            label="New coupon"
            variant="primary"
            icon={<Icon icon={Plus as IconType} size="sm" />}
            onClick={() => {
              setEditCoupon(null);
              setIsModalOpen(true);
            }}
          />
        }
      />

      <AstryxSection
        title="Coupons"
        subtitle={`${coupons.length} coupons`}
        contentPadding={0}
        index={1}
      >
        {isLoading ? (
          <div style={{ padding: "var(--spacing-5, 20px)" }}>
            <VStack gap={3}>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} width="100%" height={40} radius={2} index={i} />
              ))}
            </VStack>
          </div>
        ) : coupons.length === 0 ? (
          <div style={{ padding: "var(--spacing-6, 24px)" }}>
            <AstryxEmptyCard
              icon={<Icon icon={Tag as IconType} size="lg" />}
              title="No coupons yet"
              description="Create your first coupon - public or code-only for influencers."
              isCompact
            />
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <Table hasHover dividers="rows" density="balanced" style={{ minWidth: 720 }}>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Offer</TableHeaderCell>
                  <TableHeaderCell>Value</TableHeaderCell>
                  <TableHeaderCell>Usage</TableHeaderCell>
                  <TableHeaderCell>Expiry</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Actions
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons.map((coupon) => {
                  const isExpired = new Date(coupon.expiryDate) < new Date();
                  return (
                    <TableRow key={coupon._id} className="astryx-row-interactive">
                      <TableCell>
                        <HStack gap={3} vAlign="center" style={{ minWidth: 0 }}>
                          {coupon.imageUrl ? (
                            <div
                              style={{
                                position: "relative",
                                height: 40,
                                width: 64,
                                borderRadius: "var(--radius-element, 8px)",
                                overflow: "hidden",
                                backgroundColor: "var(--color-background-muted)",
                                border: "1px solid var(--color-border)",
                                flexShrink: 0,
                              }}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={coupon.imageUrl}
                                alt=""
                                style={{
                                  position: "absolute",
                                  inset: 0,
                                  height: "100%",
                                  width: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                          ) : null}
                          <VStack gap={0.5} style={{ minWidth: 0 }}>
                            <Badge variant="neutral" label={<Text type="code" weight="semibold">{coupon.code}</Text>} />
                            {coupon.displayTitle ? (
                              <Text
                                type="supporting"
                                color="secondary"
                                style={{
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  maxWidth: 180,
                                }}
                              >
                                {coupon.displayTitle}
                              </Text>
                            ) : null}
                          </VStack>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text type="body" weight="medium" color="primary" hasTabularNumbers>
                          {coupon.discountType === "percentage"
                            ? `${coupon.discountValue}%`
                            : coupon.discountType === "fixed"
                              ? `At ${formatPrice(coupon.discountValue)}`
                              : formatPrice(coupon.discountValue)}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text type="body" color="secondary" hasTabularNumbers>
                          {coupon.usedCount}
                          {coupon.usageLimit ? `/${coupon.usageLimit}` : ""}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text type="supporting" color="secondary" hasTabularNumbers>
                          {formatDate(coupon.expiryDate)}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <HStack gap={1.5} wrap="wrap" vAlign="center">
                          <Badge
                            variant={
                              isExpired
                                ? "error"
                                : coupon.isActive
                                  ? "success"
                                  : "warning"
                            }
                            label={
                              isExpired
                                ? "Expired"
                                : coupon.isActive
                                  ? "Active"
                                  : "Off"
                            }
                          />
                          <Badge
                            variant={
                              coupon.showOnStorefront === false
                                ? "neutral"
                                : "info"
                            }
                            label={
                              coupon.showOnStorefront === false
                                ? "Code only"
                                : "Public"
                            }
                          />
                        </HStack>
                      </TableCell>
                      <TableCell style={{ textAlign: "right" }}>
                        <HStack gap={1} hAlign="end" vAlign="center">
                          <IconButton
                            label="Edit coupon"
                            variant="ghost"
                            size="sm"
                            icon={<Icon icon={Pencil as IconType} size="sm" />}
                            onClick={() => {
                              setEditCoupon(coupon);
                              setIsModalOpen(true);
                            }}
                          />
                          <IconButton
                            label="Archive"
                            tooltip="Archive"
                            variant="ghost"
                            size="sm"
                            icon={<Icon icon={Archive as IconType} size="sm" />}
                            onClick={() => handleArchive(coupon._id, coupon.code)}
                          />
                          <IconButton
                            label="Delete"
                            tooltip="Delete"
                            variant="ghost"
                            size="sm"
                            icon={<Icon icon={Trash2 as IconType} size="sm" />}
                            onClick={() => handleDelete(coupon._id)}
                          />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </AstryxSection>

      {isModalOpen && (
        <CouponFormModal
          coupon={editCoupon}
          onClose={() => {
            setIsModalOpen(false);
            setEditCoupon(null);
          }}
          onSave={() => {
            setIsModalOpen(false);
            setEditCoupon(null);
            void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
          }}
        />
      )}
    </AstryxPageFrame>
  );
}
