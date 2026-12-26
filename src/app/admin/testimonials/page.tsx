"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Trash2,
  Star,
  Check,
  X,
  Copy,
  Download,
  Search,
  Package,
  QrCode,
  Share2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { QRCode } from "react-qrcode-logo";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { adminApi, testimonialApi } from "@/lib/api";
import type { Testimonial } from "@/types";
import { getSiteUrl } from "@/lib/siteUrl";
import {
  buildBrandedQrDataUrl,
  downloadDataUrl,
  shareInvite,
} from "@/lib/brandedQr";

type ProductHit = {
  _id: string;
  name: string;
  slug?: string;
  images?: { url: string }[];
};

export default function AdminTestimonialsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [productQuery, setProductQuery] = useState("");
  const [productHits, setProductHits] = useState<ProductHit[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductHit | null>(
    null,
  );
  const [searching, setSearching] = useState(false);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [qrBusy, setQrBusy] = useState(false);

  // Connect QR States
  const [connectQrBg, setConnectQrBg] = useState("#ffffff");
  const [connectQrFg, setConnectQrFg] = useState("#1a2744");
  const [connectQrStyle, setConnectQrStyle] = useState<"squares" | "dots">(
    "dots",
  );
  const [connectQrEyeRadius, setConnectQrEyeRadius] = useState(12);
  const [connectQrShowLogo, setConnectQrShowLogo] = useState(true);

  const downloadConnectQr = () => {
    const canvas = document.getElementById(
      "connect-qr-hq",
    ) as HTMLCanvasElement;
    if (!canvas) return toast.error("QR canvas not found");
    const pngUrl = canvas
      .toDataURL("image/png")
      .replace("image/png", "image/octet-stream");
    const downloadLink = document.createElement("a");
    downloadLink.href = pngUrl;
    downloadLink.download = "TheHouseOfRani-Connect.png";
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    toast.success("QR downloaded");
  };

  const site = useMemo(() => getSiteUrl(), []);
  const storyUrl = `${site}/share-your-story`;
  // Prefer clean slug URL so customers never see a raw Mongo id
  const productReviewUrl = selectedProduct
    ? `${site}/share-your-story?product=${encodeURIComponent(
        selectedProduct.slug || selectedProduct._id,
      )}`
    : null;

  const { data: items = [], isLoading: loading } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: async () => {
      const res = await testimonialApi.getAdminAll();
      const list = res.data?.testimonials;
      return Array.isArray(list) ? (list as Testimonial[]) : [];
    },
  });

  useEffect(() => {
    if (productQuery.trim().length < 1) {
      setProductHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      setSearching(true);
      adminApi
        .searchProducts({
          q: productQuery.trim(),
          limit: 12,
          simple: "true",
          isActive: true,
        })
        .then((res) => {
          setProductHits((res.data?.products || []) as ProductHit[]);
        })
        .catch(() => setProductHits([]))
        .finally(() => setSearching(false));
    }, 200);
    return () => window.clearTimeout(t);
  }, [productQuery]);

  const pendingCount = items.filter(
    (t) => (t.status || "pending") === "pending",
  ).length;

  const visible = items.filter((t) => {
    const status = t.status || (t.isActive ? "approved" : "pending");
    if (filter === "all") return true;
    return status === filter;
  });

  const copyText = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(ok);
    } catch {
      toast.error("Could not copy");
    }
  };

  const makeQr = async (
    url: string,
    title: string,
    subtitle: string,
    filename: string,
  ) => {
    setQrBusy(true);
    try {
      const dataUrl = await buildBrandedQrDataUrl(url, { title, subtitle });
      setQrPreview(dataUrl);
      downloadDataUrl(dataUrl, filename);
      toast.success("QR downloaded");
      return dataUrl;
    } catch {
      toast.error("Could not generate QR");
      return null;
    } finally {
      setQrBusy(false);
    }
  };

  const shareLink = async (
    url: string,
    label: string,
    qrDataUrl?: string | null,
  ) => {
    try {
      const mode = await shareInvite({
        url,
        title: "The House of Rani",
        text: `${label}\n${url}`,
        qrDataUrl: qrDataUrl || qrPreview,
        filename: "THOR-share-QR.png",
      });
      if (mode === "native") toast.success("Shared");
      else if (mode === "whatsapp") toast.success("Opened WhatsApp");
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError")
        toast.error("Could not share");
    }
  };

  const approveMutation = useMutation({
    mutationFn: (id: string) => testimonialApi.approve(id),
    onSuccess: (_, id) => {
      const item = items.find((t) => t._id === id);
      toast.success(
        item?.product
          ? "Approved - live on product & homepage"
          : "Approved - live on homepage",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin-testimonials"] });
    },
    onError: () => toast.error("Approve failed"),
    onSettled: () => setBusyId(null),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => testimonialApi.reject(id),
    onSuccess: () => {
      toast.success("Rejected");
      void queryClient.invalidateQueries({ queryKey: ["admin-testimonials"] });
    },
    onError: () => toast.error("Reject failed"),
    onSettled: () => setBusyId(null),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => testimonialApi.delete(id),
    onSuccess: () => {
      toast.success("Deleted");
      setDeleteTargetId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-testimonials"] });
    },
    onError: () => toast.error("Delete failed"),
  });

  const approve = (id: string) => {
    setBusyId(id);
    approveMutation.mutate(id);
  };

  const reject = (id: string) => {
    setBusyId(id);
    rejectMutation.mutate(id);
  };

  const handleDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        badge="Trust Builder"
        title="Customer Stories"
        description="Share a link or QR with customers. Stories go live only after you approve."
      />

      <div className="astryx-grid-3">
        {/* Story-only */}
        <AstryxSection
          title="Homepage story"
          subtitle="Brand story for the homepage."
          icon={Share2}
          index={1}
        >
          <VStack gap={3}>
            <Card variant="muted" padding={2}>
              <Text
                type="code"
                color="primary"
                style={{ wordBreak: "break-all" }}
              >
                {storyUrl}
              </Text>
            </Card>
            <HStack gap={2} wrap="wrap">
              <Button
                label="Copy link"
                variant="primary"
                size="sm"
                icon={<Icon icon={Copy as IconType} size="sm" />}
                onClick={() => void copyText(storyUrl, "Story link copied")}
              />
              <Button
                label="Share"
                variant="secondary"
                size="sm"
                icon={<Icon icon={Share2 as IconType} size="sm" />}
                onClick={() =>
                  void shareLink(storyUrl, "Share your House of Rani story:")
                }
              />
              <Button
                label="Download QR"
                variant="secondary"
                size="sm"
                isDisabled={qrBusy}
                icon={<Icon icon={Download as IconType} size="sm" />}
                onClick={() =>
                  void makeQr(
                    storyUrl,
                    "The House of Rani",
                    "Share your story",
                    "THOR-story-QR.png",
                  )
                }
              />
            </HStack>
          </VStack>
        </AstryxSection>

        {/* Product-locked review + story */}
        <AstryxSection
          title="Product review + story"
          subtitle="Choose a product, then share the link. Approval publishes the review and updates ratings."
          icon={Package}
          index={2}
        >
          <VStack gap={3}>
            {selectedProduct ? (
              <Card variant="muted" padding={2}>
                <HStack gap={3} vAlign="center">
                  {selectedProduct.images?.[0]?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedProduct.images[0].url}
                      alt=""
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "var(--radius-element, 8px)",
                        objectFit: "cover",
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <Icon icon={Package as IconType} size="md" />
                  )}
                  <Text
                    type="body"
                    weight="medium"
                    color="primary"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {selectedProduct.name}
                  </Text>
                  <Button
                    label="Change"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedProduct(null);
                      setProductQuery("");
                    }}
                  />
                </HStack>
              </Card>
            ) : (
              <div style={{ position: "relative" }}>
                <TextInput
                  type="search"
                  label="Search product"
                  isLabelHidden
                  value={productQuery}
                  onChange={setProductQuery}
                  placeholder="Search product…"
                  startIcon={Search as IconType}
                  isLoading={searching}
                  hasClear
                  width="100%"
                />
                {searching || productHits.length > 0 ? (
                  <Card
                    padding={1}
                    elevation="med"
                    style={{
                      position: "absolute",
                      zIndex: 20,
                      marginTop: 4,
                      maxHeight: 210,
                      width: "100%",
                      overflowY: "auto",
                    }}
                  >
                    {searching && productHits.length === 0 ? (
                      <div style={{ padding: "8px 12px" }}>
                        <Text type="supporting" color="secondary">
                          Searching…
                        </Text>
                      </div>
                    ) : null}
                    <VStack gap={0.5}>
                      {productHits.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          className="astryx-row-interactive"
                          onClick={() => {
                            setSelectedProduct(p);
                            setProductHits([]);
                            setProductQuery("");
                          }}
                          style={{
                            display: "flex",
                            width: "100%",
                            alignItems: "center",
                            gap: 8,
                            padding: "8px 10px",
                            borderRadius: "var(--radius-element, 6px)",
                            border: "none",
                            background: "transparent",
                            textAlign: "left",
                            cursor: "pointer",
                          }}
                        >
                          {p.images?.[0]?.url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.images[0].url}
                              alt=""
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 6,
                                objectFit: "cover",
                                flexShrink: 0,
                              }}
                            />
                          ) : null}
                          <Text
                            type="body"
                            color="primary"
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {p.name}
                          </Text>
                        </button>
                      ))}
                    </VStack>
                  </Card>
                ) : null}
              </div>
            )}

            {productReviewUrl ? (
              <>
                <Card variant="muted" padding={2}>
                  <Text
                    type="code"
                    color="primary"
                    style={{ wordBreak: "break-all" }}
                  >
                    {productReviewUrl}
                  </Text>
                </Card>
                <HStack gap={2} wrap="wrap">
                  <Button
                    label="Copy link"
                    variant="primary"
                    size="sm"
                    icon={<Icon icon={Copy as IconType} size="sm" />}
                    onClick={() =>
                      void copyText(
                        productReviewUrl,
                        "Product review link copied",
                      )
                    }
                  />
                  <Button
                    label="Share"
                    variant="secondary"
                    size="sm"
                    icon={<Icon icon={Share2 as IconType} size="sm" />}
                    onClick={() =>
                      void shareLink(
                        productReviewUrl,
                        `Review ${selectedProduct?.name || "your piece"} at The House of Rani:`,
                      )
                    }
                  />
                  <Button
                    label="Download QR"
                    variant="secondary"
                    size="sm"
                    isDisabled={qrBusy}
                    icon={<Icon icon={QrCode as IconType} size="sm" />}
                    onClick={() =>
                      void makeQr(
                        productReviewUrl,
                        "The House of Rani",
                        selectedProduct?.name || "Product review",
                        `THOR-review-${selectedProduct?._id || "product"}.png`,
                      )
                    }
                  />
                </HStack>
              </>
            ) : (
              <Text type="supporting" color="secondary">
                Select a product to generate the link.
              </Text>
            )}
          </VStack>
        </AstryxSection>

        {/* Connect Page QR Creator */}
        <AstryxSection
          title="Connect Links QR"
          subtitle="Custom QR for your Connect page. Scan UI is fully premium."
          icon={QrCode}
          index={3}
        >
          <VStack gap={4}>
            <Card variant="muted" padding={3}>
              <Center minHeight={210}>
                <Card padding={2} elevation="low" style={{ backgroundColor: "#ffffff" }}>
                  <QRCode
                    id="connect-qr-preview"
                    value={`${site}/connect`}
                    bgColor={connectQrBg}
                    fgColor={connectQrFg}
                    qrStyle={connectQrStyle}
                    eyeRadius={connectQrEyeRadius}
                    logoImage={
                      connectQrShowLogo
                        ? "/favicon/web-app-manifest-512x512.png"
                        : undefined
                    }
                    logoWidth={40}
                    logoPadding={2}
                    removeQrCodeBehindLogo={true}
                    size={180}
                    ecLevel="H"
                  />

                  <div style={{ display: "none" }}>
                    <QRCode
                      id="connect-qr-hq"
                      value={`${site}/connect`}
                      bgColor={connectQrBg}
                      fgColor={connectQrFg}
                      qrStyle={connectQrStyle}
                      eyeRadius={connectQrEyeRadius}
                      logoImage={
                        connectQrShowLogo
                          ? "/favicon/web-app-manifest-512x512.png"
                          : undefined
                      }
                      logoWidth={220}
                      logoPadding={8}
                      removeQrCodeBehindLogo={true}
                      size={1024}
                      ecLevel="H"
                      quietZone={40}
                    />
                  </div>
                </Card>
              </Center>
            </Card>

            <VStack gap={3}>
              <div className="astryx-grid-2" style={{ gap: 12 }}>
                <VStack gap={1}>
                  <label
                    htmlFor="connect-qr-fg"
                    style={{
                      fontSize: "var(--font-size-xs, 12px)",
                      color: "var(--color-text-secondary)",
                      fontWeight: 500,
                    }}
                  >
                    Dots Color
                  </label>
                  <input
                    id="connect-qr-fg"
                    type="color"
                    value={connectQrFg}
                    onChange={(e) => setConnectQrFg(e.target.value)}
                    style={{
                      width: "100%",
                      height: 32,
                      cursor: "pointer",
                      borderRadius: "var(--radius-element, 6px)",
                      border: "1px solid var(--color-border)",
                      padding: 2,
                      background: "var(--color-background-surface)",
                    }}
                  />
                </VStack>
                <VStack gap={1}>
                  <label
                    htmlFor="connect-qr-bg"
                    style={{
                      fontSize: "var(--font-size-xs, 12px)",
                      color: "var(--color-text-secondary)",
                      fontWeight: 500,
                    }}
                  >
                    Background
                  </label>
                  <input
                    id="connect-qr-bg"
                    type="color"
                    value={connectQrBg}
                    onChange={(e) => setConnectQrBg(e.target.value)}
                    style={{
                      width: "100%",
                      height: 32,
                      cursor: "pointer",
                      borderRadius: "var(--radius-element, 6px)",
                      border: "1px solid var(--color-border)",
                      padding: 2,
                      background: "var(--color-background-surface)",
                    }}
                  />
                </VStack>
              </div>

              <div className="astryx-grid-3" style={{ gap: 8 }}>
                <Button
                  label="Dots"
                  size="sm"
                  variant={connectQrStyle === "dots" ? "primary" : "secondary"}
                  onClick={() => setConnectQrStyle("dots")}
                />
                <Button
                  label="Squares"
                  size="sm"
                  variant={
                    connectQrStyle === "squares" ? "primary" : "secondary"
                  }
                  onClick={() => setConnectQrStyle("squares")}
                />
                <Button
                  label="Round Eyes"
                  size="sm"
                  variant={connectQrEyeRadius === 12 ? "primary" : "secondary"}
                  onClick={() =>
                    setConnectQrEyeRadius(connectQrEyeRadius === 12 ? 0 : 12)
                  }
                />
              </div>

              <CheckboxInput
                label="Center Icon (Favicon)"
                value={connectQrShowLogo}
                onChange={setConnectQrShowLogo}
              />

              <Button
                label="Download Custom QR"
                variant="primary"
                width="100%"
                icon={<Icon icon={Download as IconType} size="sm" />}
                onClick={downloadConnectQr}
              />
            </VStack>
          </VStack>
        </AstryxSection>
      </div>

      {qrPreview ? (
        <AstryxAnimatedItem index={0}>
          <Center>
            <Card padding={2} elevation="low">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrPreview}
                alt="QR preview"
                style={{
                  height: 192,
                  width: "auto",
                  borderRadius: "var(--radius-element, 8px)",
                }}
              />
            </Card>
          </Center>
        </AstryxAnimatedItem>
      ) : null}

      <AstryxAnimatedItem index={4}>
        <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
          <TabList
            value={filter}
            onChange={(val) =>
              setFilter(val as "all" | "pending" | "approved" | "rejected")
            }
            role="tablist"
            hasDivider
          >
            <Tab value="pending" label={`Pending (${pendingCount})`} />
            <Tab value="approved" label="Approved" />
            <Tab value="rejected" label="Rejected" />
            <Tab value="all" label="All" />
          </TabList>
          <Text type="supporting" color="secondary" hasTabularNumbers>
            {visible.length} shown
          </Text>
        </HStack>
      </AstryxAnimatedItem>

      <AstryxSection contentPadding={0} index={5}>
        <div key={filter} className="astryx-panel-switch">
          {loading ? (
            <Center padding={10}>
              <Spinner size="md" label="Loading..." />
            </Center>
          ) : visible.length === 0 ? (
            <Center padding={10}>
              <Text type="body" color="secondary">
                {filter === "pending"
                  ? "No pending stories. Share a link with customers to collect them."
                  : "Nothing here yet."}
              </Text>
            </Center>
          ) : (
            <VStack gap={0}>
              {visible.map((t, idx) => {
                const status =
                  t.status || (t.isActive ? "approved" : "pending");
                return (
                  <div key={t._id}>
                    <div
                      className="astryx-row-interactive"
                      style={{ padding: "var(--spacing-5, 20px)" }}
                    >
                      <HStack gap={4} vAlign="start" wrap="wrap">
                        <HStack gap={2} style={{ flexShrink: 0 }}>
                          {(t.images || []).slice(0, 3).map((img, i) => (
                            <div
                              key={`${t._id}-${i}`}
                              style={{
                                position: "relative",
                                width: 64,
                                height: 64,
                                overflow: "hidden",
                                borderRadius: "var(--radius-element, 8px)",
                                backgroundColor: "var(--color-background-muted)",
                              }}
                            >
                              <Image
                                src={img.url}
                                alt=""
                                fill
                                className="object-cover"
                                sizes="64px"
                              />
                            </div>
                          ))}
                        </HStack>

                        <VStack gap={1.5} style={{ flex: 1, minWidth: 220 }}>
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <Text type="body" weight="semibold" color="primary">
                              {t.isAnonymous || !t.displayName
                                ? "Anonymous"
                                : t.displayName}
                            </Text>
                            <Badge
                              variant={
                                status === "approved"
                                  ? "success"
                                  : status === "rejected"
                                    ? "error"
                                    : "neutral"
                              }
                              label={status}
                            />
                            <HStack
                              gap={0.5}
                              vAlign="center"
                              style={{ color: "var(--color-text-warning)" }}
                            >
                              <Icon icon={Star as IconType} size="sm" />
                              <Text
                                type="supporting"
                                hasTabularNumbers
                                style={{ color: "var(--color-text-warning)" }}
                              >
                                {t.rating}
                              </Text>
                            </HStack>
                            {t.product?.name ? (
                              <Badge
                                variant="neutral"
                                icon={<Icon icon={Package as IconType} size="sm" />}
                                label={`${t.product.name} · product review`}
                              />
                            ) : null}
                          </HStack>
                          <Text
                            type="body"
                            color="secondary"
                            style={{
                              display: "-webkit-box",
                              WebkitLineClamp: 3,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {t.quote}
                          </Text>
                        </VStack>

                        <HStack gap={2} vAlign="center" style={{ flexShrink: 0 }}>
                          {status === "pending" ? (
                            <>
                              <Button
                                label="Approve"
                                size="sm"
                                variant="primary"
                                isDisabled={busyId === t._id}
                                isLoading={busyId === t._id && approveMutation.isPending}
                                icon={<Icon icon={Check as IconType} size="sm" />}
                                onClick={() => approve(t._id)}
                              />
                              <Button
                                label="Reject"
                                size="sm"
                                variant="secondary"
                                isDisabled={busyId === t._id}
                                isLoading={busyId === t._id && rejectMutation.isPending}
                                icon={<Icon icon={X as IconType} size="sm" />}
                                onClick={() => reject(t._id)}
                              />
                            </>
                          ) : null}
                          <Button
                            label="Delete story"
                            size="sm"
                            variant="ghost"
                            isIconOnly
                            tooltip="Delete"
                            onClick={() => handleDelete(t._id)}
                            icon={<Icon icon={Trash2 as IconType} size="sm" />}
                          />
                        </HStack>
                      </HStack>
                    </div>
                    {idx < visible.length - 1 ? <Divider /> : null}
                  </div>
                );
              })}
            </VStack>
          )}
        </div>
      </AstryxSection>

      <AlertDialog
        isOpen={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title="Delete story?"
        description="Delete this story permanently?"
        cancelLabel="Cancel"
        actionLabel="Delete"
        actionVariant="destructive"
        isActionLoading={deleteMutation.isPending}
        onAction={() => {
          if (deleteTargetId) {
            deleteMutation.mutate(deleteTargetId);
          }
        }}
      />
    </AstryxPageFrame>
  );
}
