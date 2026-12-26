"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mail, Search, Users } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Pagination } from "@astryxdesign/core/Pagination";
import { Selector } from "@astryxdesign/core/Selector";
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
  AstryxFilterBar,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { adminApi } from "@/lib/api";

type Subscriber = {
  _id?: string;
  email: string;
  source?: string;
  isActive?: boolean;
  createdAt?: string;
};

function sourceLabel(source?: string) {
  if (source === "blog_detail") return "Article page";
  if (source === "blog_listing") return "Blog listing";
  return source || "-";
}

const ACTIVE_FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "true", label: "Active only" },
  { value: "false", label: "Inactive" },
];

export default function AdminNewsletterPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "true" | "false">(
    "all",
  );

  const { data, isLoading } = useQuery({
    queryKey: ["admin-newsletter", page, search, activeFilter],
    queryFn: () =>
      adminApi.getNewsletterSubscribers({
        page,
        limit: 20,
        search: search.trim() || undefined,
        active: activeFilter,
      }),
  });

  const subscribers = (data?.data?.subscribers ?? []) as Subscriber[];
  const activeCount = data?.data?.activeCount ?? 0;
  const pagination = data?.pagination;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="Journal subscribers"
        description="Emails from The Inner Circle subscribe form on blog pages."
        actions={
          <Badge
            variant="success"
            icon={<Icon icon={Users as IconType} size="sm" />}
            label={`${activeCount} active`}
          />
        }
      />

      <AstryxFilterBar index={1}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
            <TextInput
              type="search"
              label="Search by email"
              isLabelHidden
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search by email…"
              startIcon={Search as IconType}
              hasClear
              width="100%"
            />
          </div>
          <div style={{ minWidth: 180 }}>
            <Selector
              label="Subscriber status"
              isLabelHidden
              options={ACTIVE_FILTER_OPTIONS}
              value={activeFilter}
              onChange={(val) => {
                setActiveFilter(val as "all" | "true" | "false");
                setPage(1);
              }}
              width="100%"
            />
          </div>
        </HStack>
      </AstryxFilterBar>

      <AstryxSection
        title="Subscribers"
        icon={Mail}
        badge={pagination?.total ? `${pagination.total} total` : undefined}
        contentPadding={0}
        index={2}
      >
        <VStack gap={0}>
          <div style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover style={{ width: "100%" }}>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Email</TableHeaderCell>
                  <TableHeaderCell>Source</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Joined</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Center padding={8}>
                        <Spinner size="md" label="Loading subscribers…" />
                      </Center>
                    </TableCell>
                  </TableRow>
                ) : subscribers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Center padding={8}>
                        <Text type="body" color="secondary">
                          No subscribers yet.
                        </Text>
                      </Center>
                    </TableCell>
                  </TableRow>
                ) : (
                  subscribers.map((row) => (
                    <TableRow
                      key={row._id || row.email}
                      className="astryx-row-interactive"
                    >
                      <TableCell>
                        <Text type="body" weight="medium" color="primary">
                          {row.email}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text type="body" color="secondary">
                          {sourceLabel(row.source)}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={row.isActive !== false ? "success" : "neutral"}
                          label={row.isActive !== false ? "Active" : "Inactive"}
                        />
                      </TableCell>
                      <TableCell>
                        <Text
                          type="supporting"
                          color="secondary"
                          hasTabularNumbers
                        >
                          {row.createdAt
                            ? new Date(row.createdAt).toLocaleDateString()
                            : "-"}
                        </Text>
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
                  backgroundColor: "var(--color-background-muted)",
                }}
              >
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
                    label="Journal subscribers pagination"
                  />
                </HStack>
              </div>
            </>
          ) : null}
        </VStack>
      </AstryxSection>
    </AstryxPageFrame>
  );
}
