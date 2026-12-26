"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Server,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { StatusDot, type StatusDotVariant } from "@astryxdesign/core/StatusDot";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { adminApi } from "@/lib/api";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminErrorState from "@/components/admin/AdminErrorState";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxSection,
  AstryxStatCard,
} from "@/components/admin/astryx";
import { formatDateTime } from "@/lib/utils";

type JobHealthEntry = {
  lastRunAt: string;
  lastSuccessAt?: string;
  lastError?: string;
  lastDurationMs: number;
  lastCount?: number;
  runCount: number;
  errorCount: number;
};

type InfraCheck = {
  status: string;
  message: string;
};

type InfrastructureReport = {
  ready: boolean;
  runMode: string;
  checks: {
    redis: InfraCheck;
    email: InfraCheck;
    workerProcess: InfraCheck;
    abandonedCartRecovery: InfraCheck;
    paymentRecovery: InfraCheck;
  };
};

function resolveInfraStatus(status: string): {
  badge: BadgeVariant;
  dot: StatusDotVariant;
  textColor: string;
} {
  if (status === "ok") {
    return {
      badge: "success",
      dot: "success",
      textColor: "var(--color-text-success)",
    };
  }
  if (status === "degraded") {
    return {
      badge: "warning",
      dot: "warning",
      textColor: "var(--color-text-warning)",
    };
  }
  if (status === "missing") {
    return {
      badge: "error",
      dot: "error",
      textColor: "var(--color-text-error)",
    };
  }
  return {
    badge: "neutral",
    dot: "neutral",
    textColor: "var(--color-text-secondary)",
  };
}

export default function AdminJobHealthPage() {
  const [jobs, setJobs] = useState<Record<string, JobHealthEntry>>({});
  const [infrastructure, setInfrastructure] =
    useState<InfrastructureReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const res = await adminApi.getJobHealth();
      setJobs((res.data.jobs as Record<string, JobHealthEntry>) ?? {});
      setInfrastructure(
        (res.data.infrastructure as InfrastructureReport) ?? null,
      );
      setFetchedAt(String(res.data.timestamp ?? new Date().toISOString()));
    } catch {
      setLoadError(true);
      setJobs({});
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(t);
  }, [load]);

  const rows = useMemo(
    () =>
      Object.entries(jobs)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, entry]) => ({ name, ...entry })),
    [jobs],
  );

  const errorJobs = rows.filter((r) => r.lastError);
  const healthyJobs = rows.length - errorJobs.length;

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Background jobs"
        description="Last run health for scheduled maintenance jobs (Redis-backed when enabled)."
        actions={
          <Button
            label="Refresh"
            variant="secondary"
            size="sm"
            isDisabled={isLoading}
            isLoading={isLoading}
            icon={<Icon icon={RefreshCw as IconType} size="sm" />}
            onClick={() => void load()}
          />
        }
      />

      {!isLoading && !loadError && infrastructure ? (
        <AstryxSection
          index={1}
          icon={Server as IconType}
          title={`Infrastructure (${infrastructure.runMode})`}
          badge={
            <Badge
              variant={infrastructure.ready ? "success" : "warning"}
              label={infrastructure.ready ? "Ready" : "Attention"}
            />
          }
          padding={4}
        >
          <div className="astryx-grid-3">
            {(
              [
                ["Redis", infrastructure.checks.redis],
                ["Email", infrastructure.checks.email],
                ["Worker", infrastructure.checks.workerProcess],
                ["Abandoned cart", infrastructure.checks.abandonedCartRecovery],
                ["Payment recovery", infrastructure.checks.paymentRecovery],
              ] as const
            ).map(([label, check]) => {
              const st = resolveInfraStatus(check.status);
              return (
                <Card
                  key={label}
                  variant="muted"
                  padding={3}
                  className="astryx-interactive-card"
                >
                  <VStack gap={1.5}>
                    <HStack hAlign="between" vAlign="center" gap={2}>
                      <Text type="label" color="primary" weight="semibold">
                        {label}
                      </Text>
                      <HStack gap={1.5} vAlign="center">
                        <StatusDot variant={st.dot} label={check.status} />
                        <Text
                          type="supporting"
                          weight="medium"
                          style={{
                            color: st.textColor,
                            textTransform: "capitalize",
                          }}
                        >
                          {check.status}
                        </Text>
                      </HStack>
                    </HStack>
                    <Text type="supporting" color="secondary">
                      {check.message}
                    </Text>
                  </VStack>
                </Card>
              );
            })}
          </div>
        </AstryxSection>
      ) : null}

      {!isLoading && !loadError ? (
        <div className="astryx-grid-4">
          <AstryxStatCard
            index={2}
            label="Tracked jobs"
            value={String(rows.length)}
            icon={Activity as IconType}
            compact
          />
          <AstryxStatCard
            index={3}
            label="Healthy"
            value={String(healthyJobs)}
            icon={CheckCircle2 as IconType}
            variant="success"
            compact
          />
          <AstryxStatCard
            index={4}
            label="Last error"
            value={String(errorJobs.length)}
            icon={AlertCircle as IconType}
            variant={errorJobs.length > 0 ? "danger" : "default"}
            compact
          />
          <AstryxStatCard
            index={5}
            label="Fetched"
            value={fetchedAt ? formatDateTime(fetchedAt) : "-"}
            icon={Clock as IconType}
            compact
          />
        </div>
      ) : null}

      {loadError ? (
        <AdminErrorState onRetry={() => void load()} />
      ) : isLoading ? (
        <AstryxAnimatedItem index={2}>
          <Card padding={5} className="astryx-section-card">
            <VStack gap={3}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} height={36} radius={2} index={i} />
              ))}
            </VStack>
          </Card>
        </AstryxAnimatedItem>
      ) : rows.length === 0 ? (
        <AstryxAnimatedItem index={6}>
          <AstryxEmptyCard
            icon={<Icon icon={Activity as IconType} size="lg" />}
            title="No job runs recorded yet."
            description="Jobs report health after their first execution in worker mode."
          />
        </AstryxAnimatedItem>
      ) : (
        <AstryxSection
          index={6}
          icon={Activity as IconType}
          title="Job executions"
          badge={<Badge variant="neutral" label={`${rows.length}`} />}
          contentPadding={0}
        >
          <div style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Job</TableHeaderCell>
                  <TableHeaderCell>Last run</TableHeaderCell>
                  <TableHeaderCell>Duration</TableHeaderCell>
                  <TableHeaderCell>Runs / errors</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.name} className="astryx-row-interactive">
                    <TableCell>
                      <Code size="inherit">{row.name}</Code>
                    </TableCell>
                    <TableCell style={{ whiteSpace: "nowrap" }}>
                      <Text type="supporting" color="secondary">
                        {formatDateTime(row.lastRunAt)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" hasTabularNumbers>
                        {row.lastDurationMs} ms
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text type="supporting" hasTabularNumbers>
                        {row.runCount} /{" "}
                        <span style={{ color: "var(--color-text-error)" }}>
                          {row.errorCount}
                        </span>
                        {row.lastCount != null ? (
                          <span style={{ color: "var(--color-text-secondary)", marginLeft: 4 }}>
                            · {row.lastCount} processed
                          </span>
                        ) : null}
                      </Text>
                    </TableCell>
                    <TableCell>
                      {row.lastError ? (
                        <div title={row.lastError} style={{ maxWidth: 320 }}>
                          <HStack gap={1.5} vAlign="center">
                            <span
                              style={{
                                color: "var(--color-text-error)",
                                flexShrink: 0,
                                display: "inline-flex",
                              }}
                            >
                              <Icon icon={AlertCircle as IconType} size="sm" />
                            </span>
                            <Text
                              type="supporting"
                              style={{
                                color: "var(--color-text-error)",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {row.lastError}
                            </Text>
                          </HStack>
                        </div>
                      ) : (
                        <Badge
                          variant="success"
                          icon={<Icon icon={CheckCircle2 as IconType} size="sm" />}
                          label="OK"
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </AstryxSection>
      )}
    </AstryxPageFrame>
  );
}
