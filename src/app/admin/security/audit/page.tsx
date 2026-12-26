"use client";

import { useEffect, useMemo, useState } from "react";
import { ShieldAlert, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Code } from "@astryxdesign/core/Code";
import { DateInput } from "@astryxdesign/core/DateInput";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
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
import { TextInput } from "@astryxdesign/core/TextInput";
import { adminApi } from "@/lib/api";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxFilterBar,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";

type AuditUser = {
  _id?: string;
  name?: string;
  email?: string;
  role?: "user" | "admin";
};

type AuditLog = {
  _id: string;
  action: string;
  ip?: string;
  userAgent?: string;
  actor?: AuditUser;
  targetUser?: AuditUser;
  meta?: Record<string, unknown>;
  createdAt: string;
};

const ACTIONS = [
  "",
  "auth.login.failed",
  "user.status.toggled",
  "user.role.updated",
];

function resolveActionBadgeVariant(action: string) {
  if (action === "auth.login.failed") return "error" as const;
  if (action === "user.status.toggled") return "warning" as const;
  if (action === "user.role.updated") return "info" as const;
  return "neutral" as const;
}

export default function AdminSecurityAuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    total: 0,
  });
  const [action, setAction] = useState("");
  const [ip, setIp] = useState("");
  const [userId, setUserId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    const run = async () => {
      setIsLoading(true);
      try {
        const res = await adminApi.getAuditLogs({
          page,
          limit: 25,
          ...(action ? { action } : {}),
          ...(ip.trim() ? { ip: ip.trim() } : {}),
          ...(userId.trim() ? { userId: userId.trim() } : {}),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
        });
        setLogs((res.data.logs || []) as AuditLog[]);
        setPagination(
          res.pagination || { currentPage: 1, totalPages: 1, total: 0 },
        );
      } finally {
        setIsLoading(false);
      }
    };
    void run();
  }, [page, action, ip, userId, from, to]);

  const pageText = useMemo(
    () => `${pagination.currentPage}/${Math.max(1, pagination.totalPages)}`,
    [pagination.currentPage, pagination.totalPages],
  );

  const actionOptions = useMemo(
    () =>
      ACTIONS.map((a) => ({
        value: a || "__all__",
        label: a || "All actions",
      })),
    [],
  );

  const renderActor = (log: AuditLog) => {
    if (log.actor?.name) {
      return (
        <Text type="supporting" color="primary">
          {log.actor.name}
          {log.actor.email ? (
            <Text type="supporting" color="secondary" as="span">
              {" "}
              · {log.actor.email}
            </Text>
          ) : null}
        </Text>
      );
    }
    const attemptedEmail =
      typeof log.meta?.email === "string" && log.meta.email.trim()
        ? log.meta.email.trim()
        : "";
    return attemptedEmail ? (
      <Text type="supporting" color="primary">
        Attempted user
        <Text type="supporting" color="secondary" as="span">
          {" "}
          · {attemptedEmail}
        </Text>
      </Text>
    ) : (
      <Text type="supporting" color="secondary">
        System/Anonymous
      </Text>
    );
  };

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Security Audit"
        description="Admin/security actions and failed login attempts"
        actions={
          <Badge variant="neutral" label={`${pagination.total} records`} />
        }
      />

      <AstryxFilterBar index={1}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "var(--spacing-3, 12px)",
            alignItems: "end",
          }}
        >
          <Selector
            label="Action"
            isLabelHidden
            options={actionOptions}
            value={action || "__all__"}
            onChange={(val) => {
              setPage(1);
              setAction(val === "__all__" ? "" : val);
            }}
          />
          <TextInput
            label="Filter by IP"
            isLabelHidden
            value={ip}
            placeholder="Filter by IP"
            hasClear
            onChange={(val) => {
              setPage(1);
              setIp(val);
            }}
          />
          <TextInput
            label="Filter by user id"
            isLabelHidden
            value={userId}
            placeholder="Filter by user id"
            hasClear
            onChange={(val) => {
              setPage(1);
              setUserId(val);
            }}
          />
          <DateInput
            label="From date"
            isLabelHidden
            placeholder="From date"
            hasClear
            format="system_date"
            value={from ? (from as ISODateString) : undefined}
            onChange={(val) => {
              setPage(1);
              setFrom(val ?? "");
            }}
          />
          <DateInput
            label="To date"
            isLabelHidden
            placeholder="To date"
            hasClear
            format="system_date"
            value={to ? (to as ISODateString) : undefined}
            onChange={(val) => {
              setPage(1);
              setTo(val ?? "");
            }}
          />
        </div>
      </AstryxFilterBar>

      <AstryxSection
        index={2}
        icon={ShieldAlert as IconType}
        title="Audit events"
        badge={<Badge variant="neutral" label={`${pagination.total}`} />}
        contentPadding={0}
      >
        <div style={{ overflowX: "auto" }}>
          <Table density="balanced" dividers="rows" hasHover>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>When</TableHeaderCell>
                <TableHeaderCell>Action</TableHeaderCell>
                <TableHeaderCell>Actor</TableHeaderCell>
                <TableHeaderCell>Target</TableHeaderCell>
                <TableHeaderCell>IP</TableHeaderCell>
                <TableHeaderCell>Meta</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton height={20} radius={1} index={i} />
                    </TableCell>
                  </TableRow>
                ))
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <VStack hAlign="center" style={{ paddingBlock: 32 }}>
                      <Text type="supporting" color="secondary">
                        No audit records found.
                      </Text>
                    </VStack>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log._id} className="astryx-row-interactive">
                    <TableCell style={{ whiteSpace: "nowrap" }}>
                      <Text type="supporting" color="secondary" hasTabularNumbers>
                        {new Date(log.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={resolveActionBadgeVariant(log.action)}
                        label={log.action}
                      />
                    </TableCell>
                    <TableCell>{renderActor(log)}</TableCell>
                    <TableCell>
                      <Text type="supporting" color="primary">
                        {log.targetUser?.name || "-"}
                        {log.targetUser?.email ? (
                          <Text type="supporting" color="secondary" as="span">
                            {" "}
                            · {log.targetUser.email}
                          </Text>
                        ) : null}
                      </Text>
                    </TableCell>
                    <TableCell style={{ whiteSpace: "nowrap" }}>
                      <Code size="inherit">{log.ip || "-"}</Code>
                    </TableCell>
                    <TableCell
                      style={{
                        maxWidth: 360,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <span title={JSON.stringify(log.meta || {})}>
                        <Text type="supporting" color="secondary">
                          {JSON.stringify(log.meta || {})}
                        </Text>
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <Divider />
        <div
          style={{
            paddingInline: "var(--spacing-4, 16px)",
            paddingBlock: "var(--spacing-3, 12px)",
          }}
        >
          <HStack hAlign="between" vAlign="center" gap={3}>
            <Text type="supporting" color="secondary" hasTabularNumbers>
              Page {pageText}
            </Text>
            <HStack gap={2} vAlign="center">
              <Button
                label="Prev"
                variant="secondary"
                size="sm"
                isDisabled={page <= 1}
                icon={<Icon icon={ChevronLeft as IconType} size="sm" />}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              />
              <Button
                label="Next"
                variant="secondary"
                size="sm"
                isDisabled={page >= (pagination.totalPages || 1)}
                endContent={<Icon icon={ChevronRight as IconType} size="sm" />}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages || 1, p + 1))
                }
              />
            </HStack>
          </HStack>
        </div>
      </AstryxSection>
    </AstryxPageFrame>
  );
}
