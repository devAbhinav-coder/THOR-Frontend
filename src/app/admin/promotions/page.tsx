"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Sparkles, Archive } from "lucide-react";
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
import { promotionApi } from "@/lib/api";
import { Promotion } from "@/types";
import { formatDate } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import PromotionFormModal from "@/components/admin/PromotionFormModal";
import toast from "react-hot-toast";
import {
  getPromotionLifecycle,
  promotionShowsOnPdp,
} from "@/lib/promotionLifecycle";
import { formatPromotionOfferLabel } from "@/lib/promotionOfferText";

function lifecycleBadge(p: Promotion) {
  const lifecycle = getPromotionLifecycle(p);
  if (lifecycle === "live") {
    return (
      <HStack gap={1.5} wrap="wrap" vAlign="center">
        <Badge variant="success" label="Live" />
        {promotionShowsOnPdp(p) ? <Badge variant="info" label="On PDP" /> : null}
      </HStack>
    );
  }
  if (lifecycle === "expired") {
    return <Badge variant="error" label="Expired" />;
  }
  if (lifecycle === "scheduled") {
    return <Badge variant="warning" label="Scheduled" />;
  }
  return <Badge variant="neutral" label="Inactive" />;
}

function offerSummary(p: Promotion): string {
  return formatPromotionOfferLabel(p);
}

export default function AdminPromotionsPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editPromotion, setEditPromotion] = useState<Promotion | null>(null);

  const { data: promotions = [], isLoading } = useQuery({
    queryKey: ["admin-promotions"],
    queryFn: async () => {
      const res = await promotionApi.getAll();
      const list = res.data?.promotions;
      return Array.isArray(list) ? (list as Promotion[]) : [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => promotionApi.delete(id),
    onSuccess: () => {
      toast.success("Offer deleted");
      void queryClient.invalidateQueries({ queryKey: ["admin-promotions"] });
    },
    onError: () => toast.error("Failed to delete"),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => promotionApi.archive(id),
    onSuccess: () => {
      toast.success("Offer archived");
      void queryClient.invalidateQueries({ queryKey: ["admin-promotions"] });
    },
    onError: () => toast.error("Failed to archive"),
  });

  const handleDelete = (id: string) => {
    if (!confirm("Delete this auto offer?")) return;
    deleteMutation.mutate(id);
  };

  const handleArchive = (id: string, name: string) => {
    if (!confirm(`Archive "${name}"?`)) return;
    archiveMutation.mutate(id);
  };

  const hasExpired = promotions.some(
    (p) => getPromotionLifecycle(p) === "expired",
  );

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Auto offers"
        badge="Cart · Auto apply"
        description="Buy 1 Get 1, Buy 2 Get ₹200 off, and more - no coupon code needed. Offers apply automatically when matching items are in the cart. Scope by subcategory, category, or product."
        actions={
          <Button
            label="New auto offer"
            variant="primary"
            icon={<Icon icon={Plus as IconType} size="sm" />}
            onClick={() => {
              setEditPromotion(null);
              setIsModalOpen(true);
            }}
          />
        }
      />

      <AstryxSection
        title="Auto offers"
        subtitle={
          <Text type="supporting" color="secondary" as="span">
            {promotions.length} offer{promotions.length === 1 ? "" : "s"}
            {hasExpired ? (
              <span style={{ color: "var(--color-text-error)" }}>
                {" "}
                · expired offers won&apos;t show on PDP - extend the end date
              </span>
            ) : null}
          </Text>
        }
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
        ) : promotions.length === 0 ? (
          <div style={{ padding: "var(--spacing-6, 24px)" }}>
            <AstryxEmptyCard
              icon={<Icon icon={Sparkles as IconType} size="lg" />}
              title="No auto offers yet."
              description="Create Buy 1 Get 1 or quantity discounts that apply in cart automatically."
              isCompact
            />
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <Table hasHover dividers="rows" density="balanced" style={{ minWidth: 800 }}>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Offer</TableHeaderCell>
                  <TableHeaderCell>Rule</TableHeaderCell>
                  <TableHeaderCell>Scope</TableHeaderCell>
                  <TableHeaderCell>Window</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Actions
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promotions.map((p) => (
                  <TableRow key={p._id} className="astryx-row-interactive">
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text type="body" weight="medium" color="primary">
                          {p.displayTitle || p.name}
                        </Text>
                        <Text type="supporting" color="secondary">
                          {p.name}
                        </Text>
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Text type="body" color="primary">
                        {offerSummary(p)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text
                        type="body"
                        color="secondary"
                        style={{ textTransform: "capitalize" }}
                      >
                        {p.scopeType}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {formatDate(p.startDate)} → {formatDate(p.endDate)}
                      </Text>
                    </TableCell>
                    <TableCell>{lifecycleBadge(p)}</TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <HStack gap={1} hAlign="end" vAlign="center">
                        <IconButton
                          label="Edit auto offer"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Pencil as IconType} size="sm" />}
                          onClick={() => {
                            setEditPromotion(p);
                            setIsModalOpen(true);
                          }}
                        />
                        <IconButton
                          label="Archive auto offer"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Archive as IconType} size="sm" />}
                          onClick={() => handleArchive(p._id, p.name)}
                        />
                        <IconButton
                          label="Delete auto offer"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Trash2 as IconType} size="sm" />}
                          onClick={() => handleDelete(p._id)}
                        />
                      </HStack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </AstryxSection>

      {isModalOpen ? (
        <PromotionFormModal
          promotion={editPromotion}
          onClose={() => {
            setIsModalOpen(false);
            setEditPromotion(null);
          }}
          onSave={() => {
            setIsModalOpen(false);
            setEditPromotion(null);
            void queryClient.invalidateQueries({
              queryKey: ["admin-promotions"],
            });
          }}
        />
      ) : null}
    </AstryxPageFrame>
  );
}
