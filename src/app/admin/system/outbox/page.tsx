"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, RotateCcw, AlertTriangle, CheckCircle2, Inbox } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@astryxdesign/core/Button";
import { Code } from "@astryxdesign/core/Code";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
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
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { adminApi } from "@/lib/api";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminErrorState from "@/components/admin/AdminErrorState";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { formatDateTime } from "@/lib/utils";

const OUTBOX_TYPES = [
  "order",
  "cart",
  "inventory",
  "coupon",
  "push",
  "blog_publish",
] as const;

type OutboxType = (typeof OUTBOX_TYPES)[number];

type DlqRow = {
  _id: string;
  eventType?: string;
  status?: string;
  attempts?: number;
  lastError?: string;
  updatedAt?: string;
  createdAt?: string;
};

export default function AdminOutboxDlqPage() {
  const [type, setType] = useState<OutboxType>("order");
  const [rows, setRows] = useState<DlqRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [replayingId, setReplayingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const res = await adminApi.listOutboxDeadLetter(type, { limit: 100 });
      setRows((res.data.rows as DlqRow[]) ?? []);
    } catch {
      setLoadError(true);
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [type]);

  useEffect(() => {
    void load();
  }, [load]);

  const replay = async (id: string) => {
    setReplayingId(id);
    try {
      await adminApi.replayOutboxEntry(type, id);
      toast.success("Entry queued for replay");
      await load();
    } catch (err: unknown) {
      toast.error((err as { message?: string })?.message ?? "Replay failed");
    } finally {
      setReplayingId(null);
    }
  };

  const typeLabel = useMemo(
    () => OUTBOX_TYPES.map((t) => ({ id: t, label: t.replace(/_/g, " ") })),
    [],
  );

  return (
    <AstryxPageFrame gap={5}>
      <AdminPageHeader
        title="Outbox dead letter"
        description="Failed outbox events stuck in dead_letter status. Replay after fixing the root cause."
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

      <AstryxAnimatedItem index={1}>
        <TabList
          value={type}
          onChange={(val) => setType(val as OutboxType)}
          role="tablist"
          hasDivider
          aria-label="Outbox event type"
        >
          {typeLabel.map((t) => (
            <Tab
              key={t.id}
              value={t.id}
              label={t.label}
              style={{ textTransform: "capitalize" }}
            />
          ))}
        </TabList>
      </AstryxAnimatedItem>

      <div key={type} className="astryx-panel-switch">
        {loadError ? (
          <AdminErrorState onRetry={() => void load()} />
        ) : isLoading ? (
          <AstryxAnimatedItem index={2}>
            <Card padding={5} className="astryx-section-card">
              <VStack gap={3}>
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} height={36} radius={2} index={i} />
                ))}
              </VStack>
            </Card>
          </AstryxAnimatedItem>
        ) : rows.length === 0 ? (
          <AstryxAnimatedItem index={2}>
            <Banner
              status="success"
              icon={<Icon icon={CheckCircle2 as IconType} size="sm" />}
              title={`No dead-letter entries for ${type}`}
            />
          </AstryxAnimatedItem>
        ) : (
          <AstryxSection
            index={2}
            icon={Inbox as IconType}
            title={
              <span style={{ textTransform: "capitalize" }}>
                {type.replace(/_/g, " ")} dead-letter queue
              </span>
            }
            badge={<Badge variant="error" label={`${rows.length}`} />}
            contentPadding={0}
          >
            <div style={{ overflowX: "auto" }}>
              <Table density="balanced" dividers="rows" hasHover>
                <TableHeader>
                  <TableRow isHeaderRow>
                    <TableHeaderCell>Event</TableHeaderCell>
                    <TableHeaderCell>Attempts</TableHeaderCell>
                    <TableHeaderCell>Last error</TableHeaderCell>
                    <TableHeaderCell>Updated</TableHeaderCell>
                    <TableHeaderCell style={{ width: 120 }} />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row._id} className="astryx-row-interactive">
                      <TableCell>
                        <VStack gap={0.5}>
                          <Code size="inherit">{row._id}</Code>
                          {row.eventType ? (
                            <Text type="supporting" color="secondary">
                              {row.eventType}
                            </Text>
                          ) : null}
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <Text type="body" hasTabularNumbers>
                          {row.attempts ?? "-"}
                        </Text>
                      </TableCell>
                      <TableCell style={{ maxWidth: 420 }}>
                        {row.lastError ? (
                          <HStack gap={1.5} vAlign="start">
                            <span
                              style={{
                                color: "var(--color-text-error)",
                                marginTop: 2,
                                flexShrink: 0,
                              }}
                            >
                              <Icon icon={AlertTriangle as IconType} size="sm" />
                            </span>
                            <Text
                              type="supporting"
                              style={{
                                color: "var(--color-text-error)",
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                              }}
                            >
                              {row.lastError}
                            </Text>
                          </HStack>
                        ) : (
                          <Text type="supporting" color="secondary">
                            -
                          </Text>
                        )}
                      </TableCell>
                      <TableCell style={{ whiteSpace: "nowrap" }}>
                        <Text type="supporting" color="secondary">
                          {row.updatedAt ? formatDateTime(row.updatedAt) : "-"}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Button
                          label="Replay"
                          size="sm"
                          variant="secondary"
                          isDisabled={replayingId === row._id}
                          isLoading={replayingId === row._id}
                          icon={<Icon icon={RotateCcw as IconType} size="sm" />}
                          onClick={() => void replay(row._id)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AstryxSection>
        )}
      </div>
    </AstryxPageFrame>
  );
}
