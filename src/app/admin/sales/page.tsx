"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Percent,
  Archive,
  QrCode,
  Copy,
} from "lucide-react";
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
import { saleCampaignApi } from "@/lib/api";
import { SaleCampaign } from "@/types";
import { formatDate } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import SaleCampaignFormModal from "@/components/admin/SaleCampaignFormModal";
import toast from "react-hot-toast";
import { getSiteUrl } from "@/lib/siteUrl";
import {
  buildBrandedQrDataUrl,
  downloadDataUrl,
  shareInvite,
} from "@/lib/brandedQr";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function AdminSalesPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editCampaign, setEditCampaign] = useState<SaleCampaign | null>(null);
  const site = useMemo(() => getSiteUrl(), []);
  const storeUrl = `${site}/shop`;

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["admin-sales"],
    queryFn: async () => {
      const res = await saleCampaignApi.getAll();
      const list = res.data?.campaigns;
      return Array.isArray(list) ? (list as SaleCampaign[]) : [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => saleCampaignApi.delete(id),
    onSuccess: () => {
      toast.success("Sale deleted");
      void queryClient.invalidateQueries({ queryKey: ["admin-sales"] });
    },
    onError: () => {
      toast.error("Failed to delete sale");
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => saleCampaignApi.archive(id),
    onSuccess: () => {
      toast.success("Sale archived");
      void queryClient.invalidateQueries({ queryKey: ["admin-sales"] });
    },
    onError: () => {
      toast.error("Failed to archive sale");
    },
  });

  const handleDelete = (id: string) => {
    if (!confirm("Delete this sale campaign?")) return;
    deleteMutation.mutate(id);
  };

  const handleArchive = (id: string, name: string) => {
    if (!confirm(`Archive sale "${name}"?`)) return;
    archiveMutation.mutate(id);
  };

  const shareSale = async (c: SaleCampaign) => {
    try {
      const qr = await buildBrandedQrDataUrl(storeUrl, {
        title: "The House of Rani",
        subtitle: c.name || "Sale",
      });
      downloadDataUrl(qr, `THOR-sale-QR-${c._id}.png`);
      await shareInvite({
        url: storeUrl,
        title: "The House of Rani",
        text: `${c.name || "Sale"} at The House of Rani - shop now:\n${storeUrl}`,
        qrDataUrl: qr,
        filename: `THOR-sale-QR-${c._id}.png`,
      });
      toast.success("QR ready · share opened");
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError") return;
      toast.error((err as Error)?.message || "Could not share sale");
    }
  };

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Sale"
        badge="Catalog Pricing"
        description="Put categories or products on sale - prices update on shop and PDP while live. Optional popup image shows on store visits. Use QR / link to send customers to the shop."
        actions={
          <HStack gap={2} wrap="wrap" vAlign="center">
            <Button
              label="Copy shop link"
              variant="secondary"
              icon={<Icon icon={Copy as IconType} size="sm" />}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(storeUrl);
                  toast.success("Shop link copied");
                } catch {
                  toast.error("Could not copy");
                }
              }}
            />
            <Button
              label="Create Sale"
              variant="primary"
              icon={<Icon icon={Plus as IconType} size="sm" />}
              onClick={() => {
                setEditCampaign(null);
                setIsModalOpen(true);
              }}
            />
          </HStack>
        }
      />

      <AstryxSection
        title="Sale campaigns"
        subtitle={`${campaigns.length} campaigns`}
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
        ) : campaigns.length === 0 ? (
          <div style={{ padding: "var(--spacing-6, 24px)" }}>
            <AstryxEmptyCard
              icon={<Icon icon={Percent as IconType} size="lg" />}
              title="No sale campaigns yet."
              isCompact
            />
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <Table hasHover dividers="rows" density="balanced" style={{ minWidth: 720 }}>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Discount</TableHeaderCell>
                  <TableHeaderCell>Scope</TableHeaderCell>
                  <TableHeaderCell>Window</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Actions
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((c) => (
                  <TableRow key={c._id} className="astryx-row-interactive">
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text type="body" weight="medium" color="primary">
                          {c.name}
                        </Text>
                        {c.badgeText ? (
                          <Text type="supporting" color="secondary">
                            Badge: {c.badgeText}
                          </Text>
                        ) : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Text type="body" color="primary" hasTabularNumbers>
                        {c.discountType === "percentage"
                          ? `${c.discountValue}%`
                          : c.discountType === "fixed"
                            ? `At ₹${c.discountValue}`
                            : `₹${c.discountValue} off`}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text
                        type="body"
                        color="secondary"
                        style={{ textTransform: "capitalize" }}
                      >
                        {c.scopeType}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {formatDate(c.startDate)} → {formatDate(c.endDate)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={c.isActive ? "success" : "neutral"}
                        label={c.isActive ? "Active" : "Inactive"}
                      />
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <HStack gap={1} hAlign="end" vAlign="center">
                        <IconButton
                          label="Copy shop link + download QR"
                          tooltip="Copy shop link + download QR"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={QrCode as IconType} size="sm" />}
                          onClick={() => shareSale(c)}
                        />
                        <IconButton
                          label="Edit sale"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Pencil as IconType} size="sm" />}
                          onClick={() => {
                            setEditCampaign(c);
                            setIsModalOpen(true);
                          }}
                        />
                        <IconButton
                          label="Archive sale"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Archive as IconType} size="sm" />}
                          onClick={() => handleArchive(c._id, c.name)}
                        />
                        <IconButton
                          label="Delete sale"
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={Trash2 as IconType} size="sm" />}
                          onClick={() => handleDelete(c._id)}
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
        <SaleCampaignFormModal
          campaign={editCampaign}
          onClose={() => {
            setIsModalOpen(false);
            setEditCampaign(null);
          }}
          onSave={() => {
            setIsModalOpen(false);
            setEditCampaign(null);
            void queryClient.invalidateQueries({ queryKey: ["admin-sales"] });
          }}
        />
      ) : null}
    </AstryxPageFrame>
  );
}
