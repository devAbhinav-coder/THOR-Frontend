"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MessageSquare,
  Send,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Layout, LayoutContent, LayoutFooter, Stack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { adminApi } from "@/lib/api";
import { Review } from "@/types";
import { formatDate } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { AdminAiReviewDraftButton } from "@/components/admin/ai";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxFilterBar,
  AstryxPageFrame,
  AstryxStatCard,
} from "@/components/admin/astryx";

function ReviewStars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <HStack gap={0.5} vAlign="center" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={size}
          style={{
            color:
              i < rating
                ? "var(--color-text-warning)"
                : "var(--color-border-emphasized)",
            fill:
              i < rating
                ? "var(--color-text-warning)"
                : "var(--color-background-muted)",
          }}
        />
      ))}
    </HStack>
  );
}

export default function AdminReviewsPage() {
  type ReviewFilter = "all" | "replied" | "unreplied" | "verified" | "flagged" | "hidden";
  type ReviewSort = "newest" | "lowest" | "highest";
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());
  const [activeFilter, setActiveFilter] = useState<ReviewFilter>("all");
  const [sortBy, setSortBy] = useState<ReviewSort>("newest");
  const [moderatingId, setModeratingId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<{
    images: { url: string }[];
    index: number;
    userName: string;
  } | null>(null);

  const serverStatusForFilter = (
    filter: ReviewFilter,
  ): "all" | "flagged" | "hidden" | undefined => {
    if (filter === "flagged") return "flagged";
    if (filter === "hidden") return "hidden";
    return undefined;
  };

  const { data: reviewsRes, isLoading } = useQuery({
    queryKey: ["admin-reviews", page, activeFilter],
    queryFn: async () => {
      const status = serverStatusForFilter(activeFilter);
      const res = await adminApi.getReviews({
        page,
        limit: 20,
        ...(status ? { status } : {}),
      });
      return res;
    },
  });

  const reviews: Review[] = reviewsRes?.data?.reviews || [];
  const pagination = reviewsRes?.pagination || {
    currentPage: 1,
    totalPages: 1,
    total: 0,
  };

  const metrics = useMemo(() => {
    if (!reviews.length) return { avg: 0, replied: 0, verified: 0 };
    const totalRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
    const replied = reviews.filter((r) => !!r.adminReply?.text).length;
    const verified = reviews.filter((r) => r.isVerifiedPurchase).length;
    return {
      avg: totalRating / reviews.length,
      replied,
      verified,
    };
  }, [reviews]);

  const filterCounts = useMemo(
    () => ({
      all: reviews.length,
      replied: reviews.filter((r) => !!r.adminReply?.text).length,
      unreplied: reviews.filter((r) => !r.adminReply?.text).length,
      verified: reviews.filter((r) => r.isVerifiedPurchase).length,
      flagged: reviews.filter(
        (r) => r.status === "flagged" || r.status === "pending_moderation",
      ).length,
      hidden: reviews.filter((r) => r.status === "hidden" || !!r.deletedAt).length,
    }),
    [reviews],
  );

  const visibleReviews = useMemo(() => {
    let list = [...reviews];
    if (activeFilter === "replied") list = list.filter((r) => !!r.adminReply?.text);
    if (activeFilter === "unreplied") list = list.filter((r) => !r.adminReply?.text);
    if (activeFilter === "verified") list = list.filter((r) => r.isVerifiedPurchase);
    if (activeFilter === "flagged") {
      list = list.filter(
        (r) => r.status === "flagged" || r.status === "pending_moderation",
      );
    }
    if (activeFilter === "hidden") {
      list = list.filter((r) => r.status === "hidden" || !!r.deletedAt);
    }

    if (sortBy === "newest") {
      list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    } else if (sortBy === "lowest") {
      list.sort(
        (a, b) => a.rating - b.rating || +new Date(b.createdAt) - +new Date(a.createdAt),
      );
    } else {
      list.sort(
        (a, b) => b.rating - a.rating || +new Date(b.createdAt) - +new Date(a.createdAt),
      );
    }
    return list;
  }, [reviews, activeFilter, sortBy]);

  useEffect(() => {
    if (!imagePreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setImagePreview(null);
      if (e.key === "ArrowLeft") {
        setImagePreview((prev) =>
          prev
            ? {
                ...prev,
                index: (prev.index - 1 + prev.images.length) % prev.images.length,
              }
            : prev,
        );
      }
      if (e.key === "ArrowRight") {
        setImagePreview((prev) =>
          prev
            ? {
                ...prev,
                index: (prev.index + 1) % prev.images.length,
              }
            : prev,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [imagePreview]);

  const moderateMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "hide" | "restore" }) =>
      adminApi.moderateReview(id, action),
    onSuccess: (_, { action }) => {
      toast.success(
        action === "approve"
          ? "Review approved"
          : action === "hide"
            ? "Review hidden"
            : "Review restored",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
    },
    onError: () => toast.error("Moderation action failed"),
    onSettled: () => setModeratingId(null),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteReview(id),
    onSuccess: () => {
      toast.success("Review deleted");
      setDeleteTargetId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
    },
    onError: () => toast.error("Failed to delete review"),
  });

  const replyMutation = useMutation({
    mutationFn: ({ reviewId, replyText }: { reviewId: string; replyText: string }) =>
      adminApi.replyToReview(reviewId, replyText),
    onSuccess: () => {
      setReplyingTo(null);
      setReplyText("");
      toast.success("Reply posted");
      void queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
    },
    onError: () => toast.error("Failed to post reply"),
    onSettled: () => setIsReplying(false),
  });

  const handleModerate = (id: string, action: "approve" | "hide" | "restore") => {
    setModeratingId(id);
    moderateMutation.mutate({ id, action });
  };

  const handleDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  const handleReply = (reviewId: string) => {
    if (!replyText.trim()) {
      toast.error("Reply cannot be empty");
      return;
    }
    setIsReplying(true);
    replyMutation.mutate({ reviewId, replyText: replyText.trim() });
  };

  const openReplyBox = (reviewId: string, existingText?: string) => {
    setReplyingTo(reviewId);
    setReplyText(existingText || "");
  };

  const toggleExpand = (id: string) => {
    setExpandedReplies((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filterTabs: Array<{ id: ReviewFilter; label: string }> = [
    { id: "all", label: "All" },
    { id: "replied", label: "Replied" },
    { id: "unreplied", label: "Unreplied" },
    { id: "verified", label: "Verified" },
    { id: "flagged", label: "Needs review" },
    { id: "hidden", label: "Hidden" },
  ];

  const sortOptions = [
    { value: "newest", label: "Newest" },
    { value: "lowest", label: "Lowest rating" },
    { value: "highest", label: "Highest rating" },
  ];

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Reviews"
        description="Moderate customer feedback. Approve pending items so they appear on product pages."
      />

      <div className="astryx-grid-3">
        <AstryxStatCard
          index={0}
          label="Total reviews"
          value={String(pagination.total)}
          icon={MessageSquare as IconType}
          compact
        />
        <AstryxAnimatedItem index={1}>
          <Card padding={4} className="astryx-interactive-card" style={{ height: "100%" }}>
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="center" gap={2}>
                <Text type="supporting" color="secondary" weight="medium">
                  Average rating
                </Text>
                <Icon icon={Star as IconType} size="sm" />
              </HStack>
              <HStack gap={2} vAlign="center">
                <Text
                  type="body"
                  size="xl"
                  weight="semibold"
                  color="primary"
                  hasTabularNumbers
                  style={{ lineHeight: 1.1, letterSpacing: "-0.02em" }}
                >
                  {metrics.avg.toFixed(1)}
                </Text>
                <ReviewStars rating={Math.round(metrics.avg)} size={16} />
              </HStack>
            </VStack>
          </Card>
        </AstryxAnimatedItem>
        <AstryxStatCard
          index={2}
          label="Replied / verified"
          value={`${metrics.replied} / ${metrics.verified}`}
          icon={Check as IconType}
          compact
        />
      </div>

      <AstryxFilterBar index={3}>
        <Stack direction="horizontal" hAlign="between" vAlign="center" gap={3} wrap="wrap">
          <div style={{ flex: "1 1 360px", minWidth: 0 }}>
            <TabList
              value={activeFilter}
              onChange={(val) => {
                setActiveFilter(val as ReviewFilter);
                setPage(1);
              }}
              role="tablist"
              aria-label="Filter reviews"
            >
              {filterTabs.map((chip) => (
                <Tab
                  key={chip.id}
                  value={chip.id}
                  label={chip.label}
                  endContent={
                    <Badge
                      variant={activeFilter === chip.id ? "info" : "neutral"}
                      label={String(filterCounts[chip.id])}
                    />
                  }
                />
              ))}
            </TabList>
          </div>
          <HStack gap={2} vAlign="center" style={{ flexShrink: 0 }}>
            <Text type="supporting" color="secondary" weight="medium">
              Sort
            </Text>
            <Selector
              label="Sort"
              isLabelHidden
              size="sm"
              options={sortOptions}
              value={sortBy}
              onChange={(val) => setSortBy(val as ReviewSort)}
              width={150}
            />
          </HStack>
        </Stack>
      </AstryxFilterBar>

      <div key={activeFilter} className="astryx-panel-switch">
        <VStack gap={4}>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} padding={5} className="astryx-section-card">
                <VStack gap={3}>
                  <HStack gap={3} vAlign="center">
                    <Skeleton width={44} height={44} radius="rounded" index={i} />
                    <VStack gap={1.5} style={{ flex: 1 }}>
                      <Skeleton width="25%" height={16} radius={1} index={i} />
                      <Skeleton width="35%" height={12} radius={1} index={i + 1} />
                    </VStack>
                  </HStack>
                  <Skeleton width="100%" height={12} radius={1} index={i} />
                  <Skeleton width="80%" height={12} radius={1} index={i + 1} />
                </VStack>
              </Card>
            ))
          ) : reviews.length === 0 ? (
            <AstryxEmptyCard
              icon={<Icon icon={Star as IconType} size="lg" />}
              title="No reviews yet"
              description="New customer feedback will appear here."
            />
          ) : visibleReviews.length === 0 ? (
            <AstryxEmptyCard
              title="No reviews match this filter"
              description="Try another filter or sort option."
            />
          ) : (
            visibleReviews.map((review, idx) => {
              const userName = review.user?.name || "Unknown user";
              const avatarUrl = review.user?.avatar?.trim();
              const isExpanded = expandedReplies.has(review._id);

              return (
                <AstryxAnimatedItem key={review._id} index={Math.min(idx, 8)}>
                  <Card padding={5} className="astryx-section-card">
                    <VStack gap={4}>
                      {typeof review.product !== "string" ? (
                        <div>
                          {review.product.slug ? (
                            <Button
                              href={`/shop/${encodeURIComponent(review.product.slug)}`}
                              as={Link}
                              variant="secondary"
                              size="sm"
                              label={`Product ${review.product.name}`}
                            >
                              <HStack gap={1.5} vAlign="center">
                                <Text type="supporting" color="secondary" as="span">
                                  Product
                                </Text>
                                <Text type="supporting" weight="semibold" color="primary" as="span">
                                  {review.product.name}
                                </Text>
                              </HStack>
                            </Button>
                          ) : (
                            <Badge
                              variant="neutral"
                              label={`Product · ${review.product.name}`}
                            />
                          )}
                        </div>
                      ) : null}

                      <Stack
                        direction="horizontal"
                        hAlign="between"
                        vAlign="start"
                        gap={3}
                        wrap="wrap"
                      >
                        <HStack gap={3} vAlign="center" style={{ minWidth: 0, flex: "1 1 240px" }}>
                          <Avatar
                            src={avatarUrl || undefined}
                            name={userName}
                            alt={`${userName} avatar`}
                            size={48}
                          />
                          <VStack gap={1} style={{ minWidth: 0 }}>
                            <Text
                              type="body"
                              weight="semibold"
                              color="primary"
                              style={{
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {userName}
                            </Text>
                            <HStack gap={2} vAlign="center" wrap="wrap">
                              <ReviewStars rating={review.rating} />
                              {review.isVerifiedPurchase ? (
                                <Badge
                                  variant="success"
                                  icon={<Icon icon={Check as IconType} size="sm" />}
                                  label="Verified"
                                />
                              ) : null}
                              {review.status && review.status !== "visible" ? (
                                <Badge
                                  variant={
                                    review.status === "flagged" ||
                                    review.status === "pending_moderation"
                                      ? "warning"
                                      : "neutral"
                                  }
                                  label={review.status.replace("_", " ")}
                                />
                              ) : null}
                              {(review.reportCount ?? 0) > 0 ? (
                                <Text
                                  type="supporting"
                                  weight="semibold"
                                  style={{ color: "var(--color-text-error)" }}
                                >
                                  {review.reportCount} report
                                  {(review.reportCount ?? 0) > 1 ? "s" : ""}
                                </Text>
                              ) : null}
                              <Text type="supporting" color="secondary">
                                {formatDate(review.createdAt)}
                              </Text>
                            </HStack>
                          </VStack>
                        </HStack>

                        <HStack gap={2} vAlign="center" wrap="wrap" style={{ flexShrink: 0 }}>
                          {(review.status === "flagged" ||
                            review.status === "pending_moderation" ||
                            review.status === "hidden" ||
                            review.deletedAt) && (
                            <>
                              {(review.status === "flagged" ||
                                review.status === "pending_moderation" ||
                                review.status === "hidden") && (
                                <Button
                                  label="Approve"
                                  size="sm"
                                  variant="secondary"
                                  isDisabled={moderatingId === review._id}
                                  isLoading={moderatingId === review._id}
                                  onClick={() => handleModerate(review._id, "approve")}
                                />
                              )}
                              {review.status !== "hidden" && !review.deletedAt && (
                                <Button
                                  label="Hide"
                                  size="sm"
                                  variant="secondary"
                                  isDisabled={moderatingId === review._id}
                                  onClick={() => handleModerate(review._id, "hide")}
                                />
                              )}
                              {(review.status === "hidden" || review.deletedAt) && (
                                <Button
                                  label="Restore"
                                  size="sm"
                                  variant="secondary"
                                  isDisabled={moderatingId === review._id}
                                  onClick={() => handleModerate(review._id, "restore")}
                                />
                              )}
                            </>
                          )}
                          {(!review.status || review.status === "visible") &&
                            !review.deletedAt && (
                              <Button
                                label="Hide"
                                size="sm"
                                variant="secondary"
                                isDisabled={moderatingId === review._id}
                                onClick={() => handleModerate(review._id, "hide")}
                              />
                            )}
                          <Button
                            label={review.adminReply?.text ? "Edit reply" : "Reply"}
                            size="sm"
                            variant={review.adminReply?.text ? "secondary" : "primary"}
                            icon={<Icon icon={MessageSquare as IconType} size="sm" />}
                            onClick={() => openReplyBox(review._id, review.adminReply?.text)}
                          />
                          <Button
                            label="Delete review"
                            size="sm"
                            variant="ghost"
                            isIconOnly
                            icon={<Icon icon={Trash2 as IconType} size="sm" />}
                            onClick={() => handleDelete(review._id)}
                          />
                        </HStack>
                      </Stack>

                      <VStack gap={1.5}>
                        {review.title ? (
                          <Text type="body" weight="semibold" color="primary">
                            {review.title}
                          </Text>
                        ) : null}
                        <Text
                          type="body"
                          color="secondary"
                          style={
                            !isExpanded
                              ? {
                                  display: "-webkit-box",
                                  WebkitLineClamp: 3,
                                  WebkitBoxOrient: "vertical",
                                  overflow: "hidden",
                                }
                              : undefined
                          }
                        >
                          {review.comment}
                        </Text>
                        {review.comment.length > 150 ? (
                          <div>
                            <Button
                              label={isExpanded ? "Show less" : "Show more"}
                              variant="ghost"
                              size="sm"
                              icon={
                                <Icon
                                  icon={(isExpanded ? ChevronUp : ChevronDown) as IconType}
                                  size="sm"
                                />
                              }
                              onClick={() => toggleExpand(review._id)}
                            />
                          </div>
                        ) : null}
                      </VStack>

                      {review.images && review.images.length > 0 ? (
                        <HStack gap={2} wrap="wrap">
                          {review.images.map((img, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                setImagePreview({
                                  images: review.images ?? [],
                                  index: i,
                                  userName,
                                })
                              }
                              style={{
                                position: "relative",
                                width: 64,
                                height: 64,
                                overflow: "hidden",
                                borderRadius: "var(--radius-element, 8px)",
                                border: "1px solid var(--color-border)",
                                backgroundColor: "var(--color-background-muted)",
                                cursor: "pointer",
                                padding: 0,
                              }}
                            >
                              <Image
                                src={img.url}
                                alt={`Review image ${i + 1}`}
                                fill
                                style={{ objectFit: "cover" }}
                                sizes="64px"
                              />
                            </button>
                          ))}
                        </HStack>
                      ) : null}

                      {review.adminReply?.text && replyingTo !== review._id ? (
                        <Card variant="muted" padding={3}>
                          <VStack gap={1}>
                            <HStack gap={1.5} vAlign="center">
                              <Icon icon={MessageSquare as IconType} size="sm" />
                              <Text type="supporting" weight="semibold" color="primary">
                                Your reply · {formatDate(review.adminReply.createdAt)}
                              </Text>
                            </HStack>
                            <Text type="body" color="secondary">
                              {review.adminReply.text}
                            </Text>
                          </VStack>
                        </Card>
                      ) : null}

                      {replyingTo === review._id ? (
                        <Card variant="muted" padding={4}>
                          <VStack gap={3}>
                            <TextArea
                              label="Reply"
                              isLabelHidden
                              value={replyText}
                              onChange={(val) => setReplyText(val.slice(0, 500))}
                              rows={3}
                              maxLength={500}
                              placeholder="Write a helpful reply to this customer..."
                            />
                            <HStack gap={2} vAlign="center" wrap="wrap">
                              <AdminAiReviewDraftButton
                                reviewId={review._id}
                                onDraft={(text) => setReplyText(text)}
                              />
                              <Button
                                label={isReplying ? "Posting..." : "Post reply"}
                                variant="primary"
                                size="sm"
                                isDisabled={isReplying || !replyText.trim()}
                                isLoading={isReplying}
                                icon={<Icon icon={Send as IconType} size="sm" />}
                                onClick={() => handleReply(review._id)}
                              />
                              <Button
                                label="Cancel"
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setReplyingTo(null);
                                  setReplyText("");
                                }}
                              />
                            </HStack>
                          </VStack>
                        </Card>
                      ) : null}
                    </VStack>
                  </Card>
                </AstryxAnimatedItem>
              );
            })
          )}
        </VStack>
      </div>

      {pagination.totalPages > 1 ? (
        <HStack hAlign="center" vAlign="center" gap={3}>
          <Button
            label="Previous"
            variant="secondary"
            size="sm"
            isDisabled={pagination.currentPage === 1}
            icon={<Icon icon={ChevronLeft as IconType} size="sm" />}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          />
          <Text type="supporting" color="secondary" hasTabularNumbers>
            Page {pagination.currentPage} of {pagination.totalPages}
          </Text>
          <Button
            label="Next"
            variant="secondary"
            size="sm"
            isDisabled={pagination.currentPage === pagination.totalPages}
            endContent={<Icon icon={ChevronRight as IconType} size="sm" />}
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
          />
        </HStack>
      ) : null}

      <Dialog
        isOpen={Boolean(imagePreview)}
        onOpenChange={(open) => {
          if (!open) setImagePreview(null);
        }}
        width={880}
        maxHeight="90dvh"
        padding={0}
      >
        {imagePreview ? (
          <Layout
            header={
              <DialogHeader
                title={imagePreview.userName}
                subtitle={`${imagePreview.index + 1} / ${imagePreview.images.length}`}
                onOpenChange={(open) => {
                  if (!open) setImagePreview(null);
                }}
                hasDivider
              />
            }
            content={
              <LayoutContent padding={4}>
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    height: "min(65vh, 580px)",
                    borderRadius: "var(--radius-element, 8px)",
                    overflow: "hidden",
                    backgroundColor: "var(--color-background-muted)",
                  }}
                >
                  <Image
                    src={imagePreview.images[imagePreview.index]!.url}
                    alt={`Review image ${imagePreview.index + 1}`}
                    fill
                    style={{ objectFit: "contain" }}
                    sizes="90vw"
                    priority
                  />
                </div>
              </LayoutContent>
            }
            footer={
              imagePreview.images.length > 1 ? (
                <LayoutFooter hasDivider>
                  <HStack hAlign="between" vAlign="center">
                    <Button
                      label="Previous image"
                      variant="secondary"
                      size="sm"
                      icon={<Icon icon={ChevronLeft as IconType} size="sm" />}
                      onClick={() =>
                        setImagePreview((prev) =>
                          prev
                            ? {
                                ...prev,
                                index:
                                  (prev.index - 1 + prev.images.length) %
                                  prev.images.length,
                              }
                            : prev,
                        )
                      }
                    />
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {imagePreview.index + 1} / {imagePreview.images.length}
                    </Text>
                    <Button
                      label="Next image"
                      variant="secondary"
                      size="sm"
                      endContent={<Icon icon={ChevronRight as IconType} size="sm" />}
                      onClick={() =>
                        setImagePreview((prev) =>
                          prev
                            ? {
                                ...prev,
                                index: (prev.index + 1) % prev.images.length,
                              }
                            : prev,
                        )
                      }
                    />
                  </HStack>
                </LayoutFooter>
              ) : undefined
            }
          />
        ) : null}
      </Dialog>

      <AlertDialog
        isOpen={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title="Delete review?"
        description="Delete this review? This cannot be undone."
        actionLabel="Delete"
        actionVariant="destructive"
        isActionLoading={deleteMutation.isPending}
        onAction={() => {
          if (deleteTargetId) deleteMutation.mutate(deleteTargetId);
        }}
      />
    </AstryxPageFrame>
  );
}
