"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  Edit,
  Trash2,
  Search,
  Eye,
  Heart,
  Calendar,
  BarChart3,
  MousePointerClick,
  Copy,
  Rss,
  ShoppingBag,
} from "lucide-react";
import toast from "react-hot-toast";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Pagination } from "@astryxdesign/core/Pagination";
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
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
  AstryxStatCard,
} from "@/components/admin/astryx";
import { blogApi } from "@/lib/api";

export default function AdminBlogsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-blogs", page, search],
    queryFn: async () => {
      const res = await blogApi.getAdminAll({ page, limit: 10, search });
      return res;
    },
  });

  const { data: analyticsRes } = useQuery({
    queryKey: ["blog-analytics"],
    queryFn: () => blogApi.getAnalytics(),
  });

  const analytics = (analyticsRes?.data ?? undefined) as
    | {
        summary?: {
          totalViews?: number;
          totalShopClicks?: number;
          clickThroughRate?: number;
          published?: number;
        };
        topByShopClicks?: Array<{
          title: string;
          slug: string;
          shopClickCount?: number;
          viewCount?: number;
        }>;
      }
    | undefined;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => blogApi.delete(id),
    onSuccess: () => {
      toast.success("Blog deleted successfully");
      setDeleteTargetId(null);
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
    },
    onError: () => toast.error("Failed to delete blog"),
  });

  const handleDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  const copyFeedUrl = (path: string, message: string) => {
    const url = `${window.location.origin}${path}`;
    void navigator.clipboard.writeText(url);
    toast.success(message);
  };

  const blogs = data?.data?.blogs ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="Manage Blogs"
        description="Create, edit, and manage your journal entries."
        actions={
          <HStack gap={2} wrap="wrap">
            <Button
              label="Calendar"
              variant="secondary"
              as={Link}
              href="/admin/blogs/calendar"
              icon={<Icon icon={Calendar as IconType} size="sm" />}
            />
            <Button
              label="New Blog"
              variant="primary"
              as={Link}
              href="/admin/blogs/new"
              icon={<Icon icon={Plus as IconType} size="sm" />}
            />
          </HStack>
        }
      />

      {analytics?.summary ? (
        <div className="astryx-grid-4">
          <AstryxStatCard
            index={1}
            label="Published"
            value={String(analytics.summary.published ?? 0)}
            icon={BarChart3}
          />
          <AstryxStatCard
            index={2}
            label="Total views"
            value={String(analytics.summary.totalViews ?? 0)}
            icon={Eye}
          />
          <AstryxStatCard
            index={3}
            label="Shop clicks"
            value={String(analytics.summary.totalShopClicks ?? 0)}
            icon={MousePointerClick}
          />
          <AstryxStatCard
            index={4}
            label="Blog → shop CTR"
            value={`${analytics.summary.clickThroughRate ?? 0}%`}
            variant="success"
          />
        </div>
      ) : null}

      {/* Pinterest Feeds Helper Card */}
      <AstryxSection
        title="Pinterest RSS auto feeds & shopping catalog"
        subtitle="Use these RSS and catalog XML feeds for Pinterest auto-pinning and product catalog sync"
        icon={Rss}
        index={5}
        actions={
          <HStack gap={2} wrap="wrap">
            <Button
              label="Blog RSS"
              variant="secondary"
              size="sm"
              icon={<Icon icon={Rss as IconType} size="sm" />}
              endContent={<Icon icon={Copy as IconType} size="sm" />}
              onClick={() =>
                copyFeedUrl("/feeds/blog-rss.xml", "Copied Blog RSS Feed URL")
              }
            />
            <Button
              label="Product RSS"
              variant="secondary"
              size="sm"
              icon={<Icon icon={Rss as IconType} size="sm" />}
              endContent={<Icon icon={Copy as IconType} size="sm" />}
              onClick={() =>
                copyFeedUrl(
                  "/feeds/products-rss.xml",
                  "Copied Products RSS Feed URL!",
                )
              }
            />
            <Button
              label="Catalog Feed XML"
              variant="primary"
              size="sm"
              icon={<Icon icon={ShoppingBag as IconType} size="sm" />}
              endContent={<Icon icon={Copy as IconType} size="sm" />}
              onClick={() =>
                copyFeedUrl(
                  "/feeds/pinterest-catalog.xml",
                  "Copied Pinterest Catalog Feed URL!",
                )
              }
            />
          </HStack>
        }
      >
        <Text type="supporting" color="secondary">
          Copy any feed URL above to connect Pinterest auto-publishing or sync
          your live product catalog.
        </Text>
      </AstryxSection>

      <AstryxSection contentPadding={0} index={6}>
        <VStack gap={0}>
          <div style={{ padding: "var(--spacing-4, 16px)" }}>
            <div style={{ maxWidth: 384 }}>
              <TextInput
                type="search"
                label="Search blogs"
                isLabelHidden
                placeholder="Search blogs..."
                value={search}
                onChange={(val) => {
                  setSearch(val);
                  setPage(1);
                }}
                startIcon={Search as IconType}
                hasClear
                width="100%"
              />
            </div>
          </div>
          <Divider />

          <div style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover style={{ width: "100%" }}>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Blog Post</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Author</TableHeaderCell>
                  <TableHeaderCell>Stats</TableHeaderCell>
                  <TableHeaderCell>Shop clicks</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Actions
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Center padding={8}>
                        <Spinner size="md" label="Loading blogs..." />
                      </Center>
                    </TableCell>
                  </TableRow>
                ) : blogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Center padding={8}>
                        <Text type="body" color="secondary">
                          No blog posts found.
                        </Text>
                      </Center>
                    </TableCell>
                  </TableRow>
                ) : (
                  blogs.map((blog) => (
                    <TableRow key={blog._id} className="astryx-row-interactive">
                      <TableCell>
                        <HStack gap={3} vAlign="center">
                          <div
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: "var(--radius-element, 8px)",
                              backgroundColor: "var(--color-background-muted)",
                              border: "1px solid var(--color-border)",
                              overflow: "hidden",
                              flexShrink: 0,
                              position: "relative",
                            }}
                          >
                            {blog.images && blog.images[0] ? (
                              <Image
                                src={blog.images[0].url}
                                alt=""
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <Center width="100%" height="100%">
                                <Text type="supporting" color="secondary">
                                  No Img
                                </Text>
                              </Center>
                            )}
                          </div>
                          <VStack gap={0.5} style={{ minWidth: 0 }}>
                            <Text
                              type="body"
                              weight="medium"
                              color="primary"
                              style={{
                                display: "-webkit-box",
                                WebkitLineClamp: 1,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                                wordBreak: "break-all",
                              }}
                            >
                              {blog.title}
                            </Text>
                            <Text type="supporting" color="secondary">
                              {blog.slug}
                            </Text>
                          </VStack>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text
                          type="supporting"
                          color="secondary"
                          style={{ textTransform: "capitalize" }}
                        >
                          {(blog.category || "journal").replace(/-/g, " ")}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={blog.isPublished ? "success" : "neutral"}
                          label={blog.isPublished ? "Published" : "Draft"}
                        />
                      </TableCell>
                      <TableCell>
                        <Text type="body" color="primary">
                          {blog.author?.name || "Admin"}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <HStack gap={3} vAlign="center">
                          <span title="Views">
                            <HStack gap={1} vAlign="center">
                              <Icon icon={Eye as IconType} size="sm" />
                              <Text type="supporting" hasTabularNumbers>
                                {blog.viewCount}
                              </Text>
                            </HStack>
                          </span>
                          <span title="Likes" style={{ color: "var(--color-text-error)" }}>
                            <HStack gap={1} vAlign="center">
                              <Icon icon={Heart as IconType} size="sm" />
                              <Text
                                type="supporting"
                                hasTabularNumbers
                                style={{ color: "var(--color-text-error)" }}
                              >
                                {blog.likes?.length || 0}
                              </Text>
                            </HStack>
                          </span>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text
                          type="supporting"
                          color="secondary"
                          hasTabularNumbers
                        >
                          {blog.shopClickCount ?? 0}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text
                          type="supporting"
                          color="secondary"
                          hasTabularNumbers
                        >
                          {new Date(blog.createdAt).toLocaleDateString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            },
                          )}
                        </Text>
                      </TableCell>
                      <TableCell style={{ textAlign: "right" }}>
                        <HStack gap={1} hAlign="end" vAlign="center">
                          <Button
                            label="View Public"
                            variant="ghost"
                            size="sm"
                            isIconOnly
                            tooltip="View Public"
                            as={Link}
                            href={`/blog/${blog.slug}`}
                            target="_blank"
                            icon={<Icon icon={Eye as IconType} size="sm" />}
                          />
                          <Button
                            label="Edit"
                            variant="ghost"
                            size="sm"
                            isIconOnly
                            tooltip="Edit"
                            as={Link}
                            href={`/admin/blogs/${blog._id}/edit`}
                            icon={<Icon icon={Edit as IconType} size="sm" />}
                          />
                          <Button
                            label="Delete"
                            variant="ghost"
                            size="sm"
                            isIconOnly
                            tooltip="Delete"
                            isDisabled={deleteMutation.isPending}
                            onClick={() => handleDelete(blog._id)}
                            icon={<Icon icon={Trash2 as IconType} size="sm" />}
                          />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 ? (
            <>
              <Divider />
              <div
                style={{
                  paddingInline: "var(--spacing-5, 20px)",
                  paddingBlock: "var(--spacing-3, 12px)",
                }}
              >
                <AstryxAnimatedItem index={0}>
                  <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      Page {page} of {totalPages}
                    </Text>
                    <Pagination
                      page={page}
                      totalPages={totalPages}
                      onChange={setPage}
                      variant="compact"
                      size="sm"
                      label="Blogs pagination"
                    />
                  </HStack>
                </AstryxAnimatedItem>
              </div>
            </>
          ) : null}
        </VStack>
      </AstryxSection>

      <AlertDialog
        isOpen={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title="Delete blog post?"
        description="Are you sure you want to delete this blog post? It cannot be undone."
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
