"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import {
  UserCheck,
  UserX,
  FileText,
  Clock3,
  Users,
  UserCog,
  UserPlus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Shield,
  StickyNote,
  Mail,
  Phone,
  Sparkles,
  Award,
  Store,
  Activity,
  Search,
} from "lucide-react";
import toast from "react-hot-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Layout, LayoutContent, Stack, VStack } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { adminApi } from "@/lib/api";
import { User, type OfflineCustomerLead } from "@/types";
import { formatDate, formatPrice } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAuthStore } from "@/store/useAuthStore";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminUserAvatar from "@/components/admin/AdminUserAvatar";
import {
  directoryCustomerPhone,
  directoryCustomerSubtitle,
} from "@/lib/customerDirectoryDisplay";
import AdminErrorState from "@/components/admin/AdminErrorState";
import { AdminAiExplainButton } from "@/components/admin/ai";
import AdminTeamAccessModal, {
  type TeamAccessSubmit,
} from "@/components/admin/AdminTeamAccessModal";
import {
  ADMIN_ACCESS_AREA_LABELS,
  normalizeAdminPermissions,
  teamRoleLabel,
  type AdminAccessArea,
} from "@/lib/adminAccess";
import {
  AstryxPageFrame,
  AstryxSection,
  AstryxStatCard,
  AstryxStatusBadge,
} from "@/components/admin/astryx";

type UserInsight = {
  user: User;
  guestVerification?: {
    contactVerified: boolean;
    verifiedVia?: string | null;
    confirmedAt?: string | null;
    confirmEmailSentAt?: string | null;
    confirmEmailSendCount?: number;
    latestOrderNumber?: string | null;
  } | null;
  metrics: {
    orderCount: number;
    paidOrderCount: number;
    totalSpent: number;
    avgOrderValue: number;
    lastOrderAt?: string | null;
    userSegment: "frequent_buyer" | "repeat_buyer" | "new_buyer" | "prospect";
  };
  orders: Array<{
    _id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    total: number;
    createdAt: string;
    items?: Array<{ quantity?: number }>;
  }>;
  activityTimeline?: Array<{
    kind: "commerce" | "page" | "meta" | "ga" | "pageview";
    at: string;
    title: string;
    detail: string;
    meta?: string;
  }>;
};

function tierBadge(segment: UserInsight["metrics"]["userSegment"]) {
  const map: Record<string, { label: string; variant: BadgeVariant }> = {
    frequent_buyer: { label: "VIP", variant: "warning" },
    repeat_buyer: { label: "Returning", variant: "info" },
    new_buyer: { label: "Member", variant: "success" },
    prospect: { label: "New", variant: "neutral" },
  };
  const t = map[segment] ?? {
    label: String(segment).replace(/_/g, " "),
    variant: "neutral" as BadgeVariant,
  };
  return (
    <Badge
      variant={t.variant}
      icon={<Icon icon={Award as IconType} size="sm" />}
      label={t.label}
    />
  );
}

function activityKindVariant(kind: string): BadgeVariant {
  if (kind === "meta") return "purple";
  if (kind === "page") return "warning";
  if (kind === "pageview") return "blue";
  if (kind === "ga") return "info";
  return "success";
}

function offlineLeadEmail(row: OfflineCustomerLead): string | null {
  if (row.displayEmail) return row.displayEmail;
  const e = row.email?.trim().toLowerCase() ?? "";
  if (!e || e.endsWith("@offline.local") || e.endsWith("@pos.lead.local")) {
    return null;
  }
  if (e.endsWith("@review.local")) return null;
  return row.email;
}

function staffAreaSummary(permissions: string[] | undefined): string {
  const areas = normalizeAdminPermissions(permissions);
  if (areas.length === 0) return "No areas assigned";
  return areas
    .map((a) => ADMIN_ACCESS_AREA_LABELS[a as AdminAccessArea])
    .join(", ");
}

function offlineLeadPhone(row: OfflineCustomerLead): string | null {
  if (row.displayPhone) return row.displayPhone;
  const d = String(row.phone ?? "")
    .replace(/\D/g, "")
    .slice(-10);
  if (!/^[6-9]\d{9}$/.test(d)) return null;
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

function PaginationBar({
  page,
  totalPages,
  total,
  onPrev,
  onNext,
  loading,
  label,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  loading: boolean;
  label: string;
}) {
  if (totalPages <= 1 && total === 0) return null;
  return (
    <>
      <Divider />
      <div
        style={{
          paddingInline: "var(--spacing-4, 16px)",
          paddingBlock: "var(--spacing-3, 12px)",
        }}
      >
        <Stack direction="horizontal" hAlign="between" vAlign="center" gap={3} wrap="wrap">
          <Text type="supporting" color="secondary" hasTabularNumbers>
            {total.toLocaleString()} {label} total
            {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}
          </Text>
          {totalPages > 1 ? (
            <HStack gap={2} vAlign="center">
              <Button
                label="Prev"
                variant="secondary"
                size="sm"
                isDisabled={loading || page <= 1}
                icon={<Icon icon={ChevronLeft as IconType} size="sm" />}
                onClick={onPrev}
              />
              <Button
                label="Next"
                variant="secondary"
                size="sm"
                isDisabled={loading || page >= totalPages}
                endContent={<Icon icon={ChevronRight as IconType} size="sm" />}
                onClick={onNext}
              />
            </HStack>
          ) : null}
        </Stack>
      </div>
    </>
  );
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [adminSearch, setAdminSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const debouncedAdminSearch = useDebouncedValue(adminSearch.trim(), 300);
  const [userPage, setUserPage] = useState(1);
  const [guestFilter, setGuestFilter] = useState<
    "all" | "web_guest_all" | "web_guest_verified" | "web_guest_unverified"
  >("all");
  const [adminPage, setAdminPage] = useState(1);
  const [teamAccessTarget, setTeamAccessTarget] = useState<User | null>(null);
  const [teamAccessMode, setTeamAccessMode] = useState<"create" | "edit">("create");
  const [offlinePage, setOfflinePage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [statusTogglingId, setStatusTogglingId] = useState<string | null>(null);
  const [demoteTargetId, setDemoteTargetId] = useState<string | null>(null);
  const currentUserId = useAuthStore((s) => s.user?._id);

  // 1. Users (Customers) Query
  const {
    data: usersRes,
    isLoading,
    isError: listError,
  } = useQuery({
    queryKey: ["admin-users", userPage, debouncedSearch, guestFilter],
    queryFn: async () => {
      const res = await adminApi.getUsers({
        page: userPage,
        limit: 20,
        role: "user",
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(guestFilter !== "all" ? { guestStatus: guestFilter } : {}),
      });
      return res;
    },
  });
  const users: User[] = usersRes?.data?.users || [];
  const pagination = usersRes?.pagination || {
    currentPage: 1,
    totalPages: 1,
    total: 0,
  };

  // 2. Admins Query
  const { data: adminsRes, isLoading: isLoadingAdmins } = useQuery({
    queryKey: ["admin-admins", adminPage],
    queryFn: async () => {
      const res = await adminApi.getUsers({
        page: adminPage,
        limit: 20,
        role: "team",
      });
      return res;
    },
  });
  const admins: User[] = adminsRes?.data?.users || [];
  const adminPagination = adminsRes?.pagination || {
    currentPage: 1,
    totalPages: 1,
    total: 0,
  };

  // 3. Offline Customers Query
  const { data: offlineRes, isLoading: loadingOffline } = useQuery({
    queryKey: ["admin-offline-customers", offlinePage],
    queryFn: async () => {
      const res = await adminApi.getOfflineCustomers({
        page: offlinePage,
        limit: 20,
      });
      return res;
    },
  });
  const offlineCustomers: OfflineCustomerLead[] =
    (offlineRes?.data?.offlineCustomers as OfflineCustomerLead[]) || [];
  const offlinePagination = offlineRes?.pagination || {
    currentPage: 1,
    totalPages: 1,
    total: 0,
  };

  // 4. Directory Stats Query
  const { data: directoryStats = null } = useQuery({
    queryKey: ["admin-directory-stats"],
    queryFn: async () => {
      const res = await adminApi.getUserDirectoryStats();
      return res.data;
    },
  });

  // 5. User Insights Query
  const { data: insight = null, isLoading: loadingInsight } = useQuery({
    queryKey: ["admin-user-insights", selectedUser?._id],
    queryFn: async () => {
      if (!selectedUser) return null;
      const res = await adminApi.getUserInsights(selectedUser._id);
      return res.data as UserInsight;
    },
    enabled: !!selectedUser,
  });

  useEffect(() => {
    if (insight?.user?.adminNote !== undefined) {
      setNoteDraft(String(insight.user.adminNote || ""));
    }
  }, [insight]);

  const refreshDirectory = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-admins"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-offline-customers"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-directory-stats"] }),
    ]);
  }, [queryClient]);

  const isRefreshing = false;

  /** Close the profile drawer and drop `?highlight=` so a refresh doesn't reopen it. */
  const closeSelectedUser = useCallback(() => {
    setSelectedUser(null);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("highlight")) {
      url.searchParams.delete("highlight");
      window.history.replaceState(window.history.state, "", url.toString());
    }
  }, []);

  // Deep link: /admin/users?highlight=<userId> (from order detail, analytics, etc.)
  // opens that customer's profile drawer directly.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const highlight = new URLSearchParams(window.location.search)
      .get("highlight")
      ?.trim();
    if (!highlight) return;

    let cancelled = false;
    adminApi
      .getUserInsights(highlight)
      .then((res) => {
        if (cancelled) return;
        const u = (res.data as { user?: User }).user;
        if (u && u._id) {
          setSelectedUser(u);
          setSearch((prev) => prev || u.email || u.name || "");
        } else {
          toast.error("Customer not found.");
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        toast.error(
          (err as { message?: string })?.message || "Could not open customer profile.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedUser) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSelectedUser();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedUser, closeSelectedUser]);

  const toggleStatusMutation = useMutation({
    mutationFn: (userId: string) => adminApi.toggleUserStatus(userId),
    onSuccess: (res) => {
      const { isActive } = res.data;
      toast.success(
        isActive ? "Account activated" : "Account blocked / deactivated",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-admins"] });
      void queryClient.invalidateQueries({
        queryKey: ["admin-directory-stats"],
      });
    },
    onError: () => toast.error("Failed to update account status"),
    onSettled: () => setStatusTogglingId(null),
  });

  const teamAccessMutation = useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: TeamAccessSubmit;
    }) => {
      if (payload.kind === "admin") {
        return adminApi.updateUserRole(userId, { role: "admin" });
      }
      return adminApi.updateUserRole(userId, {
        role: "staff",
        adminPermissions: payload.adminPermissions,
      });
    },
    onSuccess: (_data, vars) => {
      toast.success(
        vars.payload.kind === "admin"
          ? "Full admin access granted"
          : "Team access saved",
      );
      setTeamAccessTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-admins"] });
      void queryClient.invalidateQueries({
        queryKey: ["admin-directory-stats"],
      });
    },
    onError: () => toast.error("Failed to update team access"),
  });

  const demoteMutation = useMutation({
    mutationFn: (userId: string) =>
      adminApi.updateUserRole(userId, { role: "user" }),
    onSuccess: () => {
      toast.success("Admin demoted to user");
      setDemoteTargetId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-admins"] });
      void queryClient.invalidateQueries({
        queryKey: ["admin-directory-stats"],
      });
    },
    onError: () => toast.error("Failed to update user role"),
  });

  const saveNoteMutation = useMutation({
    mutationFn: ({ userId, note }: { userId: string; note: string }) =>
      adminApi.updateUserNote(userId, note),
    onSuccess: () => {
      toast.success("Admin note saved");
      void queryClient.invalidateQueries({ queryKey: ["admin-user-insights"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-admins"] });
    },
    onError: () => toast.error("Failed to save note"),
  });

  const verifyGuestMutation = useMutation({
    mutationFn: (userId: string) => adminApi.verifyGuestContact(userId),
    onSuccess: () => {
      toast.success("Guest contact marked verified");
      void queryClient.invalidateQueries({ queryKey: ["admin-user-insights"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "Could not verify guest contact",
      );
    },
  });

  const resendGuestConfirmMutation = useMutation({
    mutationFn: (userId: string) => adminApi.resendGuestConfirmEmail(userId),
    onSuccess: () => {
      toast.success("Confirmation email queued");
      void queryClient.invalidateQueries({ queryKey: ["admin-user-insights"] });
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "Could not resend email",
      );
    },
  });

  const toggleStatus = (userId: string) => {
    setStatusTogglingId(userId);
    toggleStatusMutation.mutate(userId);
  };

  const openTeamAccessCreate = (user: User) => {
    setTeamAccessMode("create");
    setTeamAccessTarget(user);
  };

  const openTeamAccessEdit = (user: User) => {
    setTeamAccessMode("edit");
    setTeamAccessTarget(user);
  };

  const submitTeamAccess = (payload: TeamAccessSubmit) => {
    if (!teamAccessTarget) return;
    teamAccessMutation.mutate({ userId: teamAccessTarget._id, payload });
  };

  const demoteToUser = (userId: string) => {
    setDemoteTargetId(userId);
  };

  const openUserInsights = (user: User) => {
    setSelectedUser(user);
  };

  const saveUserNote = () => {
    if (!selectedUser) return;
    saveNoteMutation.mutate({ userId: selectedUser._id, note: noteDraft });
  };
  const savingNote = saveNoteMutation.isPending;

  const prevSearchRef = useRef(debouncedSearch);
  useEffect(() => {
    if (prevSearchRef.current !== debouncedSearch) {
      prevSearchRef.current = debouncedSearch;
      setUserPage(1);
    }
  }, [debouncedSearch]);

  const filteredAdmins = useMemo(() => {
    const q = debouncedAdminSearch.toLowerCase();
    if (!q) return admins;
    return admins.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone && u.phone.toLowerCase().includes(q)),
    );
  }, [admins, debouncedAdminSearch]);

  const userStats = useMemo(() => {
    if (directoryStats) {
      return {
        totalUsers: directoryStats.users.total,
        activeUsers: directoryStats.users.active,
        inactiveUsers: directoryStats.users.inactive,
        totalAdmins: directoryStats.admins.total,
        inactiveAdmins: directoryStats.admins.inactive,
      };
    }
    const activeUsers = users.filter((u) => u.isActive).length;
    const inactiveUsers = Math.max(0, pagination.total - activeUsers);
    return {
      totalUsers: pagination.total,
      activeUsers,
      inactiveUsers,
      totalAdmins: adminPagination.total,
      inactiveAdmins: 0,
    };
  }, [directoryStats, users, pagination.total, adminPagination.total]);

  const statCards: Array<{
    label: string;
    value: string;
    sub: string;
    icon: IconType;
    variant: "default" | "success" | "warning" | "muted";
  }> = [
    {
      label: "Registered customers",
      value: String(userStats.totalUsers),
      sub: "Website signups · no POS placeholders",
      icon: Users as IconType,
      variant: "default",
    },
    {
      label: "Active",
      value: String(userStats.activeUsers),
      sub: "Can sign in",
      icon: UserCheck as IconType,
      variant: "success",
    },
    {
      label: "Blocked",
      value: String(userStats.inactiveUsers),
      sub: "Cannot sign in",
      icon: UserX as IconType,
      variant: "warning",
    },
    {
      label: "Team (admins)",
      value: String(userStats.totalAdmins),
      sub: "Panel access",
      icon: Shield as IconType,
      variant: "default",
    },
    {
      label: "Admins inactive",
      value: String(userStats.inactiveAdmins),
      sub: "Blocked admin seats",
      icon: UserCog as IconType,
      variant: "muted",
    },
  ];

  return (
    <AstryxPageFrame gap={6}>
      <AdminPageHeader
        title="Users & team"
        badge="Directory"
        description="Website shoppers and your admin team in one place. POS-only leads live in the offline section below - they are not counted as registered customers."
        actions={
          <HStack gap={2} vAlign="center">
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              isDisabled={isRefreshing || isLoading || isLoadingAdmins}
              isLoading={isRefreshing}
              icon={<Icon icon={RefreshCw as IconType} size="sm" />}
              onClick={() => void refreshDirectory()}
            />
            <Button
              label="Revenue"
              variant="secondary"
              size="sm"
              href="/admin/revenue"
              as={Link}
            />
          </HStack>
        }
      />

      <div
        className="astryx-stats-strip-5"
        style={{ gap: "var(--spacing-3, 12px)" }}
      >
        {statCards.map((card, i) => (
          <AstryxStatCard
            key={card.label}
            index={i}
            label={card.label}
            value={card.value}
            sub={card.sub}
            icon={card.icon}
            variant={card.variant}
            compact
          />
        ))}
      </div>

      {listError && !isLoading && users.length === 0 ? (
        <AdminErrorState
          onRetry={() =>
            void queryClient.invalidateQueries({ queryKey: ["admin-users"] })
          }
        />
      ) : null}

      {/* Offline / POS leads */}
      <AstryxSection
        index={2}
        icon={Store as IconType}
        title="Offline customers (POS)"
        subtitle="Real emails from admin offline orders before a full website signup. One row per email for follow-up. Row drops off after OTP signup, password reset, or Google with the same email."
        badge={
          <Badge
            variant="warning"
            label={`${offlinePagination.total.toLocaleString()} lead${offlinePagination.total === 1 ? "" : "s"}`}
          />
        }
        contentPadding={0}
      >
        <div className="hidden sm:block" style={{ overflowX: "auto" }}>
          <Table density="balanced" dividers="rows" hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Email</TableHeaderCell>
                <TableHeaderCell>Phone</TableHeaderCell>
                <TableHeaderCell>Last offline order</TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  POS orders
                </TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingOffline ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <VStack hAlign="center" style={{ paddingBlock: 24 }}>
                      <Text type="supporting" color="secondary">
                        Loading…
                      </Text>
                    </VStack>
                  </TableCell>
                </TableRow>
              ) : offlineCustomers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <VStack hAlign="center" style={{ paddingBlock: 24 }}>
                      <Text type="supporting" color="secondary">
                        No offline leads yet. They appear when you create an offline
                        order for a new email.
                      </Text>
                    </VStack>
                  </TableCell>
                </TableRow>
              ) : (
                offlineCustomers.map((row) => {
                  const leadEmail = offlineLeadEmail(row);
                  const leadPhone = offlineLeadPhone(row);
                  return (
                    <TableRow key={row.email} className="astryx-row-interactive">
                      <TableCell>
                        <Text type="body" weight="medium" color="primary">
                          {row.name}
                        </Text>
                      </TableCell>
                      <TableCell>
                        {leadEmail ? (
                          <Text type="supporting" color="primary" style={{ wordBreak: "break-all" }}>
                            {leadEmail}
                          </Text>
                        ) : (
                          <Text type="supporting" color="secondary">
                            No email
                          </Text>
                        )}
                      </TableCell>
                      <TableCell>
                        {leadPhone ? (
                          <Text type="supporting" color="primary" hasTabularNumbers>
                            {leadPhone}
                          </Text>
                        ) : (
                          <Text type="supporting" color="secondary">
                            No phone
                          </Text>
                        )}
                      </TableCell>
                      <TableCell>
                        <Text type="supporting" color="secondary">
                          {row.lastOfflineOrderAt ? formatDate(row.lastOfflineOrderAt) : "-"}
                        </Text>
                      </TableCell>
                      <TableCell style={{ textAlign: "right" }}>
                        <Text type="supporting" color="primary" hasTabularNumbers>
                          {row.offlineOrderCount ?? "-"}
                        </Text>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <div className="sm:hidden">
          {loadingOffline ? (
            <VStack hAlign="center" style={{ padding: "24px 16px" }}>
              <Text type="supporting" color="secondary">
                Loading…
              </Text>
            </VStack>
          ) : offlineCustomers.length === 0 ? (
            <VStack hAlign="center" style={{ padding: "24px 16px" }}>
              <Text type="supporting" color="secondary">
                No offline leads yet. Create an offline order for a new email to add one.
              </Text>
            </VStack>
          ) : (
            <VStack gap={0}>
              {offlineCustomers.map((row, i) => {
                const leadEmail = offlineLeadEmail(row);
                const leadPhone = offlineLeadPhone(row);
                return (
                  <div key={row.email}>
                    {i > 0 ? <Divider /> : null}
                    <div style={{ padding: "14px 16px" }}>
                      <VStack gap={1}>
                        <Text type="body" weight="semibold" color="primary">
                          {row.name}
                        </Text>
                        {leadEmail ? (
                          <HStack gap={1.5} vAlign="center">
                            <Icon icon={Mail as IconType} size="sm" />
                            <Text type="supporting" color="secondary" style={{ wordBreak: "break-all" }}>
                              {leadEmail}
                            </Text>
                          </HStack>
                        ) : null}
                        {leadPhone ? (
                          <HStack gap={1.5} vAlign="center">
                            <Icon icon={Phone as IconType} size="sm" />
                            <Text type="supporting" color="secondary" hasTabularNumbers>
                              {leadPhone}
                            </Text>
                          </HStack>
                        ) : null}
                        <Text type="supporting" color="secondary">
                          Last: {row.lastOfflineOrderAt ? formatDate(row.lastOfflineOrderAt) : "-"} · POS orders: {row.offlineOrderCount ?? "-"}
                        </Text>
                      </VStack>
                    </div>
                  </div>
                );
              })}
            </VStack>
          )}
        </div>

        <PaginationBar
          page={offlinePagination.currentPage}
          totalPages={offlinePagination.totalPages}
          total={offlinePagination.total}
          onPrev={() => setOfflinePage((p) => Math.max(1, p - 1))}
          onNext={() => setOfflinePage((p) => p + 1)}
          loading={loadingOffline}
          label="offline leads"
        />
      </AstryxSection>

      {/* Admins / Team */}
      <AstryxSection
        index={3}
        icon={UserCog as IconType}
        title="Team & access"
        subtitle={`${adminPagination.total} accounts · full admin or custom areas`}
        actions={
          <div style={{ width: 260, maxWidth: "100%" }}>
            <TextInput
              label="Search admins"
              isLabelHidden
              size="sm"
              value={adminSearch}
              onChange={setAdminSearch}
              placeholder="Search name, email, phone…"
              startIcon={<Icon icon={Search as IconType} size="sm" />}
              hasClear
              isLoading={adminSearch.trim() !== debouncedAdminSearch}
            />
          </div>
        }
        contentPadding={0}
      >
        <div className="sm:hidden">
          {isLoadingAdmins ? (
            <VStack gap={3} style={{ padding: 16 }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} height={88} radius={2} index={i} />
              ))}
            </VStack>
          ) : filteredAdmins.length === 0 ? (
            <VStack hAlign="center" style={{ padding: "32px 16px" }}>
              <Text type="supporting" color="secondary">
                {admins.length === 0
                  ? "No team accounts yet."
                  : "No matches on this page."}
              </Text>
            </VStack>
          ) : (
            <VStack gap={0}>
              {filteredAdmins.map((user, i) => (
                <div key={user._id}>
                  {i > 0 ? <Divider /> : null}
                  <div style={{ padding: 16 }}>
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <HStack gap={3} vAlign="center" style={{ minWidth: 0 }}>
                          <AdminUserAvatar
                            name={user.name}
                            avatar={user.avatar}
                            adminNote={user.adminNote}
                            size="md"
                          />
                          <VStack gap={0.5} style={{ minWidth: 0 }}>
                            <HStack gap={1.5} vAlign="center" wrap="wrap">
                              <Text type="body" weight="semibold" color="primary">
                                {user.name}
                              </Text>
                              {user._id === currentUserId ? (
                                <Badge variant="info" label="You" />
                              ) : null}
                            </HStack>
                            <Text type="supporting" color="secondary">
                              {user.email}
                            </Text>
                            <Text type="supporting" color="secondary" hasTabularNumbers>
                              {user.phone || "-"}
                            </Text>
                            <Text type="supporting" color="accent">
                              {teamRoleLabel(user.role)}
                              {user.role === "staff"
                                ? ` · ${staffAreaSummary(user.adminPermissions)}`
                                : ""}
                            </Text>
                          </VStack>
                        </HStack>
                        <AstryxStatusBadge status={user.isActive ? "active" : "blocked"} />
                      </HStack>
                      <HStack gap={2} wrap="wrap">
                        <Button
                          label="Edit access"
                          size="sm"
                          variant="secondary"
                          isDisabled={user._id === currentUserId}
                          icon={<Icon icon={Shield as IconType} size="sm" />}
                          onClick={() => openTeamAccessEdit(user)}
                        />
                        <Button
                          label="Profile & activity"
                          size="sm"
                          variant="secondary"
                          icon={<Icon icon={FileText as IconType} size="sm" />}
                          onClick={() => openUserInsights(user)}
                        />
                        <Button
                          label={
                            statusTogglingId === user._id
                              ? "…"
                              : user.isActive
                                ? "Block"
                                : "Unblock"
                          }
                          size="sm"
                          variant={user.isActive ? "destructive" : "secondary"}
                          isDisabled={
                            statusTogglingId === user._id ||
                            user._id === currentUserId
                          }
                          tooltip={
                            user._id === currentUserId
                              ? "Another admin must change your status"
                              : undefined
                          }
                          icon={
                            statusTogglingId === user._id ? undefined : (
                              <Icon
                                icon={(user.isActive ? UserX : UserCheck) as IconType}
                                size="sm"
                              />
                            )
                          }
                          onClick={() => toggleStatus(user._id)}
                        />
                        <Button
                          label="Demote"
                          size="sm"
                          variant="secondary"
                          isDisabled={user._id === currentUserId}
                          onClick={() => demoteToUser(user._id)}
                        />
                      </HStack>
                    </VStack>
                  </div>
                </div>
              ))}
            </VStack>
          )}
        </div>

        <div className="hidden sm:block" style={{ overflowX: "auto" }}>
          <Table density="balanced" dividers="rows" hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Member</TableHeaderCell>
                <TableHeaderCell>Phone</TableHeaderCell>
                <TableHeaderCell>Joined</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>Actions</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingAdmins ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5}>
                      <Skeleton height={36} radius={2} index={i} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                filteredAdmins.map((user) => (
                  <TableRow key={user._id} className="astryx-row-interactive">
                    <TableCell>
                      <HStack gap={3} vAlign="center">
                        <AdminUserAvatar
                          name={user.name}
                          avatar={user.avatar}
                          adminNote={user.adminNote}
                          size="sm"
                        />
                        <VStack gap={0.5} style={{ minWidth: 0 }}>
                          <HStack gap={2} vAlign="center">
                            <Text type="body" weight="semibold" color="primary">
                              {user.name}
                            </Text>
                            {user._id === currentUserId ? (
                              <Badge variant="info" label="You" />
                            ) : null}
                          </HStack>
                          <Text type="supporting" color="secondary">
                            {user.email}
                          </Text>
                          <Text
                            type="supporting"
                            color="accent"
                            style={{
                              maxWidth: 260,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {teamRoleLabel(user.role)}
                            {user.role === "staff"
                              ? ` · ${staffAreaSummary(user.adminPermissions)}`
                              : ""}
                          </Text>
                        </VStack>
                      </HStack>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {user.phone || "-"}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" color="secondary">
                        {formatDate(user.createdAt)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <AstryxStatusBadge status={user.isActive ? "active" : "blocked"} />
                    </TableCell>
                    <TableCell>
                      <HStack gap={1.5} hAlign="end" wrap="wrap">
                        <Button
                          label="Access"
                          size="sm"
                          variant="secondary"
                          isDisabled={user._id === currentUserId}
                          onClick={() => openTeamAccessEdit(user)}
                        />
                        <Button
                          label="Activity"
                          size="sm"
                          variant="ghost"
                          icon={<Icon icon={FileText as IconType} size="sm" />}
                          onClick={() => openUserInsights(user)}
                        />
                        <Button
                          label={
                            statusTogglingId === user._id
                              ? "…"
                              : user.isActive
                                ? "Block"
                                : "Unblock"
                          }
                          size="sm"
                          variant={user.isActive ? "destructive" : "secondary"}
                          isDisabled={
                            statusTogglingId === user._id ||
                            user._id === currentUserId
                          }
                          onClick={() => toggleStatus(user._id)}
                        />
                        <Button
                          label="Demote"
                          size="sm"
                          variant="secondary"
                          isDisabled={user._id === currentUserId}
                          onClick={() => demoteToUser(user._id)}
                        />
                      </HStack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <PaginationBar
          page={adminPagination.currentPage}
          totalPages={adminPagination.totalPages}
          total={adminPagination.total}
          loading={isLoadingAdmins}
          label="admins"
          onPrev={() => setAdminPage((p) => Math.max(1, p - 1))}
          onNext={() => setAdminPage((p) => p + 1)}
        />
      </AstryxSection>

      {/* Customers */}
      <AstryxSection
        index={4}
        icon={Users as IconType}
        title="Customers"
        subtitle={`${pagination.total.toLocaleString()} accounts · website + POS (mobile) · search all only`}
        contentPadding={0}
      >
        <div
          style={{
            paddingInline: "var(--spacing-5, 20px)",
            paddingBlock: "var(--spacing-3, 12px)",
          }}
        >
          <Stack direction="horizontal" hAlign="between" vAlign="center" gap={3} wrap="wrap">
            <div style={{ flex: "1 1 320px", minWidth: 0 }}>
              <TabList
                value={guestFilter}
                onChange={(val) => {
                  setGuestFilter(val as typeof guestFilter);
                  setUserPage(1);
                }}
                role="tablist"
                hasDivider
                aria-label="Filter customers"
              >
                <Tab value="all" label="All customers" />
                <Tab value="web_guest_all" label="Web guests" />
                <Tab value="web_guest_verified" label="Guest · verified" />
                <Tab value="web_guest_unverified" label="Guest · unverified" />
              </TabList>
            </div>
            <div style={{ width: 280, maxWidth: "100%" }}>
              <TextInput
                label="Search users"
                isLabelHidden
                size="sm"
                value={search}
                onChange={setSearch}
                placeholder="Name, email, or phone…"
                startIcon={<Icon icon={Search as IconType} size="sm" />}
                hasClear
                isLoading={search.trim() !== debouncedSearch}
              />
            </div>
          </Stack>
        </div>

        <div key={guestFilter} className="astryx-panel-switch">
          <div className="sm:hidden">
            {isLoading ? (
              <VStack gap={3} style={{ padding: 16 }}>
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} height={96} radius={2} index={i} />
                ))}
              </VStack>
            ) : users.length === 0 ? (
              <VStack hAlign="center" style={{ padding: "32px 16px" }}>
                <Text type="supporting" color="secondary">
                  {debouncedSearch
                    ? "No customers match your search."
                    : "No website customers yet."}
                </Text>
              </VStack>
            ) : (
              <VStack gap={0}>
                {users.map((user, i) => (
                  <div key={user._id}>
                    {i > 0 ? <Divider /> : null}
                    <div style={{ padding: 16 }}>
                      <VStack gap={3}>
                        <HStack hAlign="between" vAlign="start" gap={3}>
                          <HStack gap={3} vAlign="center" style={{ minWidth: 0 }}>
                            <AdminUserAvatar
                              name={user.name}
                              avatar={user.avatar}
                              adminNote={user.adminNote}
                              size="md"
                            />
                            <VStack gap={0.5} style={{ minWidth: 0 }}>
                              <Text type="body" weight="semibold" color="primary">
                                {user.name}
                              </Text>
                              {user.offlineLead ? (
                                <Badge
                                  variant={user.emailVerified ? "success" : "warning"}
                                  label={
                                    user.emailVerified
                                      ? "Web guest · verified"
                                      : "Web guest · unverified"
                                  }
                                />
                              ) : null}
                              <Text type="supporting" color="secondary">
                                {directoryCustomerSubtitle(user)}
                              </Text>
                              {directoryCustomerPhone(user) ? (
                                <Text type="supporting" color="secondary" hasTabularNumbers>
                                  {directoryCustomerPhone(user)}
                                </Text>
                              ) : null}
                              <Text type="supporting" color="secondary">
                                {formatDate(user.createdAt)}
                              </Text>
                            </VStack>
                          </HStack>
                          <AstryxStatusBadge status={user.isActive ? "active" : "blocked"} />
                        </HStack>
                        <HStack gap={2} wrap="wrap">
                          <Button
                            label="Profile & activity"
                            size="sm"
                            variant="secondary"
                            icon={<Icon icon={FileText as IconType} size="sm" />}
                            onClick={() => openUserInsights(user)}
                          />
                          <Button
                            label={
                              statusTogglingId === user._id
                                ? "…"
                                : user.isActive
                                  ? "Block"
                                  : "Unblock"
                            }
                            size="sm"
                            variant={user.isActive ? "destructive" : "secondary"}
                            isDisabled={
                              statusTogglingId === user._id ||
                              user._id === currentUserId
                            }
                            icon={
                              statusTogglingId === user._id ? undefined : (
                                <Icon
                                  icon={(user.isActive ? UserX : UserCheck) as IconType}
                                  size="sm"
                                />
                              )
                            }
                            onClick={() => toggleStatus(user._id)}
                          />
                          <Button
                            label="Add to team"
                            size="sm"
                            variant="secondary"
                            icon={<Icon icon={UserPlus as IconType} size="sm" />}
                            onClick={() => openTeamAccessCreate(user)}
                          />
                        </HStack>
                      </VStack>
                    </div>
                  </div>
                ))}
              </VStack>
            )}
          </div>

          <div className="hidden sm:block" style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Customer</TableHeaderCell>
                  <TableHeaderCell>Phone</TableHeaderCell>
                  <TableHeaderCell>Joined</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>Actions</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5}>
                        <Skeleton height={36} radius={2} index={i} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  users.map((user) => (
                    <TableRow key={user._id} className="astryx-row-interactive">
                      <TableCell>
                        <HStack gap={3} vAlign="center">
                          <AdminUserAvatar
                            name={user.name}
                            avatar={user.avatar}
                            adminNote={user.adminNote}
                            size="sm"
                          />
                          <VStack gap={0.5} style={{ minWidth: 0 }}>
                            <Text type="body" weight="semibold" color="primary">
                              {user.name}
                            </Text>
                            {user.offlineLead ? (
                              <Text
                                type="supporting"
                                weight="semibold"
                                style={{
                                  color: user.emailVerified
                                    ? "var(--color-text-success)"
                                    : "var(--color-text-warning)",
                                }}
                              >
                                {user.emailVerified
                                  ? "Web guest · verified"
                                  : "Web guest · unverified"}
                              </Text>
                            ) : null}
                            <Text type="supporting" color="secondary">
                              {directoryCustomerSubtitle(user)}
                            </Text>
                          </VStack>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text type="supporting" color="secondary" hasTabularNumbers>
                          {directoryCustomerPhone(user) ?? "-"}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text type="supporting" color="secondary">
                          {formatDate(user.createdAt)}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <AstryxStatusBadge status={user.isActive ? "active" : "blocked"} />
                      </TableCell>
                      <TableCell>
                        <HStack gap={1.5} hAlign="end" wrap="wrap">
                          <Button
                            label="Activity"
                            size="sm"
                            variant="ghost"
                            icon={<Icon icon={FileText as IconType} size="sm" />}
                            onClick={() => openUserInsights(user)}
                          />
                          <Button
                            label={
                              statusTogglingId === user._id
                                ? "…"
                                : user.isActive
                                  ? "Block"
                                  : "Unblock"
                            }
                            size="sm"
                            variant={user.isActive ? "destructive" : "secondary"}
                            isDisabled={
                              statusTogglingId === user._id ||
                              user._id === currentUserId
                            }
                            onClick={() => toggleStatus(user._id)}
                          />
                          <Button
                            label="Team"
                            size="sm"
                            variant="secondary"
                            icon={<Icon icon={UserPlus as IconType} size="sm" />}
                            onClick={() => openTeamAccessCreate(user)}
                          />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <PaginationBar
          page={pagination.currentPage}
          totalPages={pagination.totalPages}
          total={pagination.total}
          loading={isLoading}
          label="customers"
          onPrev={() => setUserPage((p) => Math.max(1, p - 1))}
          onNext={() => setUserPage((p) => p + 1)}
        />
      </AstryxSection>

      {/* Customer Profile Dialog */}
      <Dialog
        isOpen={Boolean(selectedUser)}
        onOpenChange={(open) => {
          if (!open) closeSelectedUser();
        }}
        width={720}
        maxHeight="90dvh"
        padding={0}
      >
        {selectedUser ? (
          <Layout
            header={
              <DialogHeader
                startContent={
                  <AdminUserAvatar
                    name={selectedUser.name}
                    avatar={selectedUser.avatar}
                    adminNote={selectedUser.adminNote}
                    size="lg"
                  />
                }
                title={selectedUser.name}
                subtitle={`Customer profile · ${selectedUser.email}${selectedUser.phone ? ` · ${selectedUser.phone}` : ""}`}
                onOpenChange={(open) => {
                  if (!open) closeSelectedUser();
                }}
                hasDivider
              />
            }
            content={
              <LayoutContent padding={5}>
                <VStack gap={5}>
                  <HStack gap={4} wrap="wrap">
                    <Button
                      href={`mailto:${encodeURIComponent(selectedUser.email)}`}
                      label={selectedUser.email}
                      variant="ghost"
                      size="sm"
                      icon={<Icon icon={Mail as IconType} size="sm" />}
                    />
                    {selectedUser.phone ? (
                      <Button
                        href={`tel:${selectedUser.phone.replace(/\s/g, "")}`}
                        label={selectedUser.phone}
                        variant="ghost"
                        size="sm"
                        icon={<Icon icon={Phone as IconType} size="sm" />}
                      />
                    ) : null}
                  </HStack>

                  {loadingInsight ? (
                    <VStack gap={3}>
                      <Skeleton height={88} radius={2} index={0} />
                      <Skeleton height={160} radius={2} index={1} />
                    </VStack>
                  ) : insight ? (
                    <>
                      <div className="astryx-stats-strip-4" style={{ gap: 12 }}>
                        <AstryxStatCard label="Orders" value={String(insight.metrics.orderCount)} compact />
                        <AstryxStatCard label="Paid" value={String(insight.metrics.paidOrderCount)} compact />
                        <AstryxStatCard label="Spent" value={formatPrice(insight.metrics.totalSpent)} compact />
                        <AstryxStatCard label="AOV" value={formatPrice(insight.metrics.avgOrderValue)} compact />
                      </div>

                      <HStack hAlign="end">
                        <AdminAiExplainButton
                          kind="user"
                          userId={selectedUser._id}
                          label="AI customer advice"
                        />
                      </HStack>

                      {insight.activityTimeline &&
                      insight.activityTimeline.length > 0 ? (
                        <Card padding={4} className="astryx-section-card">
                          <VStack gap={3}>
                            <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
                              <HStack gap={2} vAlign="center">
                                <Icon icon={Activity as IconType} size="sm" />
                                <Text type="body" weight="semibold" color="primary">
                                  Store activity
                                </Text>
                                <Text type="supporting" color="secondary">
                                  Page views, cart, dwell, Meta mirror
                                </Text>
                              </HStack>
                              <Link
                                href={`/admin/analytics?tab=engagement&visitorUserId=${encodeURIComponent(selectedUser._id)}`}
                                style={{
                                  fontSize: 12,
                                  fontWeight: 600,
                                  color: "var(--color-text-accent)",
                                }}
                              >
                                Full journey in Analytics →
                              </Link>
                            </Stack>
                            <div style={{ maxHeight: 256, overflowY: "auto" }}>
                              <VStack gap={0}>
                                {insight.activityTimeline.map((ev, idx) => (
                                  <div key={`${ev.at}-${idx}`}>
                                    {idx > 0 ? <Divider /> : null}
                                    <div style={{ paddingBlock: 8 }}>
                                      <HStack gap={3} vAlign="start">
                                        <Text
                                          type="supporting"
                                          color="secondary"
                                          hasTabularNumbers
                                          style={{ width: 72, flexShrink: 0 }}
                                        >
                                          {formatDate(ev.at)}
                                        </Text>
                                        <Badge
                                          variant={activityKindVariant(ev.kind)}
                                          label={ev.kind}
                                        />
                                        <VStack gap={0.5} style={{ minWidth: 0, flex: 1 }}>
                                          <Text type="supporting" weight="semibold" color="primary">
                                            {ev.title}
                                          </Text>
                                          <Text
                                            type="supporting"
                                            color="secondary"
                                            style={{
                                              overflow: "hidden",
                                              textOverflow: "ellipsis",
                                              whiteSpace: "nowrap",
                                            }}
                                          >
                                            {ev.detail}
                                            {ev.meta ? ` · ${ev.meta}` : ""}
                                          </Text>
                                        </VStack>
                                      </HStack>
                                    </div>
                                  </div>
                                ))}
                              </VStack>
                            </div>
                          </VStack>
                        </Card>
                      ) : null}

                      <HStack gap={2} vAlign="center" wrap="wrap">
                        {tierBadge(insight.metrics.userSegment)}
                        {insight.user.offlineLead && insight.user.emailVerified ? (
                          <Badge
                            variant="success"
                            label={`Web guest · verified${insight.guestVerification?.verifiedVia ? ` (${insight.guestVerification.verifiedVia})` : ""}`}
                          />
                        ) : insight.user.offlineLead ? (
                          <Badge variant="warning" label="Web guest · unverified" />
                        ) : null}
                        {insight.metrics.lastOrderAt ? (
                          <Badge
                            variant="neutral"
                            icon={<Icon icon={Clock3 as IconType} size="sm" />}
                            label={`Last order ${formatDate(insight.metrics.lastOrderAt)}`}
                          />
                        ) : null}
                      </HStack>

                      {insight.user.offlineLead && insight.user.emailVerified ? (
                        <Banner
                          status="success"
                          title="Guest contact verified"
                          description={`${
                            insight.guestVerification?.verifiedVia === "customer"
                              ? "Customer confirmed via email link."
                              : insight.guestVerification?.verifiedVia === "admin"
                                ? "Marked verified by your team."
                                : "Contact is verified."
                          }${insight.guestVerification?.confirmedAt ? ` · ${formatDate(insight.guestVerification.confirmedAt)}` : ""}`}
                        />
                      ) : insight.user.offlineLead ? (
                        <Banner
                          status="warning"
                          collapsible={false}
                          title="Awaiting guest email confirmation"
                          description={`${
                            insight.guestVerification?.confirmEmailSentAt
                              ? `Last confirmation email queued: ${formatDate(insight.guestVerification.confirmEmailSentAt)} · sent ${insight.guestVerification.confirmEmailSendCount ?? 0} time(s)`
                              : "No confirmation email recorded yet — resend after checkout or call the customer."
                          }${insight.guestVerification?.latestOrderNumber ? ` · Order ${insight.guestVerification.latestOrderNumber}` : ""}`}
                        >
                          <HStack gap={2} wrap="wrap">
                            <Button
                              label="Resend confirmation email"
                              size="sm"
                              variant="secondary"
                              isDisabled={resendGuestConfirmMutation.isPending}
                              isLoading={resendGuestConfirmMutation.isPending}
                              onClick={() =>
                                resendGuestConfirmMutation.mutate(selectedUser._id)
                              }
                            />
                            <Button
                              label="Mark verified (call / WhatsApp)"
                              size="sm"
                              variant="primary"
                              isDisabled={verifyGuestMutation.isPending}
                              isLoading={verifyGuestMutation.isPending}
                              onClick={() =>
                                verifyGuestMutation.mutate(selectedUser._id)
                              }
                            />
                          </HStack>
                        </Banner>
                      ) : null}

                      <Card padding={4} className="astryx-section-card">
                        <VStack gap={3}>
                          <HStack gap={2} vAlign="center">
                            <Icon icon={StickyNote as IconType} size="sm" />
                            <Text type="body" weight="semibold" color="primary">
                              Internal notes
                            </Text>
                            <Text type="supporting" color="secondary">
                              (team only)
                            </Text>
                          </HStack>
                          <TextArea
                            label="Internal notes"
                            isLabelHidden
                            value={noteDraft}
                            onChange={(val) => setNoteDraft(val.slice(0, 1000))}
                            rows={4}
                            maxLength={1000}
                            placeholder="Support context, VIP handling, risk flags…"
                          />
                          <HStack hAlign="end">
                            <Button
                              label={savingNote ? "Saving…" : "Save note"}
                              size="sm"
                              variant="primary"
                              isDisabled={savingNote}
                              isLoading={savingNote}
                              onClick={saveUserNote}
                            />
                          </HStack>
                        </VStack>
                      </Card>

                      <Card padding={0} className="astryx-section-card" style={{ overflow: "hidden" }}>
                        <div
                          style={{
                            paddingInline: "var(--spacing-4, 16px)",
                            paddingBlock: "var(--spacing-3, 12px)",
                            backgroundColor: "var(--color-background-muted)",
                          }}
                        >
                          <HStack gap={2} vAlign="center">
                            <Icon icon={Sparkles as IconType} size="sm" />
                            <Text type="body" weight="semibold" color="primary">
                              Recent orders
                            </Text>
                          </HStack>
                        </div>
                        <Divider />
                        <div style={{ maxHeight: 256, overflowY: "auto" }}>
                          {insight.orders.length === 0 ? (
                            <VStack hAlign="center" style={{ padding: 24 }}>
                              <Text type="supporting" color="secondary">
                                No orders yet.
                              </Text>
                            </VStack>
                          ) : (
                            <VStack gap={0}>
                              {insight.orders.map((o, idx) => (
                                <div key={o._id}>
                                  {idx > 0 ? <Divider /> : null}
                                  <div
                                    className="astryx-row-interactive"
                                    style={{ padding: "12px 16px" }}
                                  >
                                    <HStack hAlign="between" vAlign="center" gap={3}>
                                      <VStack gap={1} style={{ minWidth: 0 }}>
                                        <Text type="body" weight="semibold" color="primary">
                                          {o.orderNumber}
                                        </Text>
                                        <Text type="supporting" color="secondary">
                                          {formatDate(o.createdAt)}
                                        </Text>
                                        <HStack gap={1.5} wrap="wrap">
                                          <AstryxStatusBadge status={o.status} />
                                          <AstryxStatusBadge status={o.paymentStatus} />
                                        </HStack>
                                      </VStack>
                                      <VStack gap={1} hAlign="end" style={{ flexShrink: 0 }}>
                                        <Text
                                          type="body"
                                          weight="semibold"
                                          color="primary"
                                          hasTabularNumbers
                                        >
                                          {formatPrice(o.total)}
                                        </Text>
                                        <Link
                                          href={`/admin/orders/${encodeURIComponent(o._id)}`}
                                          style={{
                                            fontSize: 12,
                                            fontWeight: 600,
                                            color: "var(--color-text-accent)",
                                          }}
                                        >
                                          Open order →
                                        </Link>
                                      </VStack>
                                    </HStack>
                                  </div>
                                </div>
                              ))}
                            </VStack>
                          )}
                        </div>
                      </Card>
                    </>
                  ) : (
                    <VStack hAlign="center" style={{ paddingBlock: 32 }}>
                      <Text type="supporting" color="secondary">
                        Could not load activity.
                      </Text>
                    </VStack>
                  )}
                </VStack>
              </LayoutContent>
            }
          />
        ) : null}
      </Dialog>

      <AlertDialog
        isOpen={demoteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDemoteTargetId(null);
        }}
        title="Remove from team?"
        description="Remove from team? They will become a regular customer."
        actionLabel="Demote"
        actionVariant="destructive"
        isActionLoading={demoteMutation.isPending}
        onAction={() => {
          if (demoteTargetId) demoteMutation.mutate(demoteTargetId);
        }}
      />

      <AdminTeamAccessModal
        open={teamAccessTarget !== null}
        userName={teamAccessTarget?.name ?? ""}
        mode={teamAccessMode}
        initialRole={
          teamAccessTarget?.role === "admin" || teamAccessTarget?.role === "staff"
            ? teamAccessTarget.role
            : undefined
        }
        initialPermissions={teamAccessTarget?.adminPermissions}
        onClose={() => setTeamAccessTarget(null)}
        onSubmit={submitTeamAccess}
        submitting={teamAccessMutation.isPending}
      />
    </AstryxPageFrame>
  );
}
