"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  MessageCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Send,
  Clock,
  Users,
  Zap,
  ArrowUpRight,
  Phone,
} from "lucide-react";
import toast from "react-hot-toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Tab, TabList } from "@astryxdesign/core/TabList";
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
import { adminApi } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

type WhatsAppStatus = {
  enabled: boolean;
  configured: boolean;
  marketingEnabled: boolean;
  redisEnabled: boolean;
  phoneNumberId: string | null;
  graphVersion: string;
  language: string;
  templates: Array<{
    key: string;
    label: string;
    configured: boolean;
    templateName: string | null;
  }>;
  automatedTriggers: Array<{
    id: string;
    label: string;
    templateKey: string;
    schedule: string;
    templateConfigured: boolean;
  }>;
  audience: {
    usersWithPhone: number;
    marketingOptIn: number;
  };
  stats: {
    today: { sent: number; failed: number; queued: number; total: number };
    allTime: { sent: number; failed: number; queued: number; total: number };
  };
  queue: {
    waiting: number;
    active: number;
    failed: number;
    completed: number;
  } | null;
};

type WhatsAppLog = {
  _id: string;
  to: string;
  template: string;
  category: string;
  status: "queued" | "sent" | "failed";
  errorMessage?: string;
  campaignSubject?: string;
  createdAt: string;
  sentAt?: string;
};

const categoryLabels: Record<string, string> = {
  order_confirm: "Order confirmed",
  order_shipped: "Shipped",
  order_delivered: "Delivered",
  offline_thankyou: "Offline thank-you",
  offline_handover: "Handover + invoice",
  abandoned_cart: "Abandoned cart",
  review_invite: "Review invite",
  catalog_alert: "Catalog alert",
  marketing_campaign: "Marketing",
  test: "Test",
  other: "Other",
};

export default function AdminWhatsAppPage() {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [logs, setLogs] = useState<WhatsAppLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [logFilter, setLogFilter] = useState<"" | "sent" | "failed" | "queued">(
    "",
  );
  const [testPhone, setTestPhone] = useState("");
  const [testSending, setTestSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, logsRes] = await Promise.all([
        adminApi.getWhatsAppStatus(),
        adminApi.getWhatsAppLogs({
          limit: 60,
          status: logFilter || undefined,
        }),
      ]);
      setStatus(statusRes.data as WhatsAppStatus);
      setLogs((logsRes.data as { logs: WhatsAppLog[] }).logs || []);
    } catch {
      toast.error("Could not load WhatsApp dashboard");
    } finally {
      setLoading(false);
    }
  }, [logFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const sendTest = async () => {
    if (!testPhone.trim()) {
      toast.error("Enter a phone number");
      return;
    }
    setTestSending(true);
    try {
      const res = await adminApi.sendWhatsAppTest({ phone: testPhone.trim() });
      toast.success(res.message || "Test sent");
      void load();
    } catch (err: unknown) {
      toast.error((err as { message?: string }).message || "Test failed");
    } finally {
      setTestSending(false);
    }
  };

  const configuredTemplates =
    status?.templates.filter((t) => t.configured).length ?? 0;
  const totalTemplates = status?.templates.length ?? 0;

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="WhatsApp Business"
        description="Meta Cloud API - automated order updates, review invites, cart recovery, and marketing broadcasts. Same professional touch as email."
        actions={
          <HStack gap={2} wrap="wrap">
            <Button
              label="Refresh"
              variant="secondary"
              size="sm"
              isLoading={loading}
              isDisabled={loading}
              icon={<Icon icon={RefreshCw as IconType} size="sm" />}
              onClick={() => void load()}
            />
            <Button
              label="Marketing campaigns"
              variant="secondary"
              size="sm"
              as={Link}
              href="/admin/emails"
              endContent={<Icon icon={ArrowUpRight as IconType} size="sm" />}
            />
          </HStack>
        }
      />

      {!loading && status && !status.configured ? (
        <AstryxAnimatedItem index={1}>
          <Banner
            status="warning"
            title="WhatsApp not configured."
            description={
              <>
                Set <Text type="code">WHATSAPP_ACCESS_TOKEN</Text> and{" "}
                <Text type="code">WHATSAPP_PHONE_NUMBER_ID</Text> on the server.
                Templates must be approved in Meta WhatsApp Manager.
              </>
            }
          />
        </AstryxAnimatedItem>
      ) : null}

      {status ? (
        <div className="astryx-grid-4">
          <AstryxStatCard
            index={1}
            label="Connection"
            value={
              status.enabled
                ? "Live"
                : status.configured
                  ? "Disabled"
                  : "Not set up"
            }
            sub={
              status.phoneNumberId
                ? `ID ${status.phoneNumberId}`
                : "No credentials"
            }
            variant={status.enabled ? "success" : "warning"}
            icon={MessageCircle}
          />
          <AstryxStatCard
            index={2}
            label="Sent today"
            value={status.stats.today.sent.toLocaleString()}
            sub={`${status.stats.today.failed} failed`}
            icon={CheckCircle2}
          />
          <AstryxStatCard
            index={3}
            label="Queue"
            value={
              status.queue
                ? `${status.queue.waiting + status.queue.active}`
                : "Inline"
            }
            sub={
              status.queue
                ? `${status.queue.failed} failed jobs`
                : "No Redis queue"
            }
            icon={Clock}
          />
          <AstryxStatCard
            index={4}
            label="Reach"
            value={status.audience.marketingOptIn.toLocaleString()}
            sub={`${status.audience.usersWithPhone} with phone`}
            icon={Users}
          />
        </div>
      ) : null}

      <div className="astryx-grid-asymmetric-2-1">
        <VStack gap={5}>
          <AstryxSection title="Automated messages" icon={Zap} index={5}>
            <VStack gap={3}>
              <Text type="supporting" color="secondary">
                These send automatically - like email. Create matching
                templates in Meta WhatsApp Manager with the env names below.
              </Text>
              <VStack gap={2}>
                {status?.automatedTriggers.map((t) => (
                  <Card
                    key={t.id}
                    variant="muted"
                    padding={3}
                    className="astryx-row-interactive"
                  >
                    <HStack hAlign="between" vAlign="start" gap={3} wrap="wrap">
                      <VStack gap={0.5} style={{ minWidth: 0, flex: 1 }}>
                        <Text type="body" weight="medium" color="primary">
                          {t.label}
                        </Text>
                        <Text type="supporting" color="secondary">
                          {t.schedule}
                        </Text>
                      </VStack>
                      <Badge
                        variant={t.templateConfigured ? "success" : "warning"}
                        label={
                          t.templateConfigured ? "Ready" : "Template missing"
                        }
                      />
                    </HStack>
                  </Card>
                ))}
              </VStack>
            </VStack>
          </AstryxSection>

          <AstryxSection
            title="Recent delivery log"
            contentPadding={0}
            index={6}
            actions={
              <TabList
                value={logFilter || "all"}
                onChange={(val) =>
                  setLogFilter(
                    val === "all"
                      ? ""
                      : (val as "sent" | "failed" | "queued"),
                  )
                }
                role="tablist"
                size="sm"
              >
                <Tab value="all" label="All" />
                <Tab value="sent" label="Sent" />
                <Tab value="failed" label="Failed" />
                <Tab value="queued" label="Queued" />
              </TabList>
            }
          >
            <div key={logFilter || "all"} className="astryx-panel-switch">
              {loading ? (
                <Center padding={8}>
                  <Spinner size="md" label="Loading…" />
                </Center>
              ) : logs.length === 0 ? (
                <Center padding={8}>
                  <Text type="body" color="secondary">
                    No messages yet.
                  </Text>
                </Center>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <Table density="compact" dividers="rows" hasHover style={{ width: "100%" }}>
                    <TableHeader>
                      <TableRow isHeaderRow>
                        <TableHeaderCell>Time</TableHeaderCell>
                        <TableHeaderCell>Type</TableHeaderCell>
                        <TableHeaderCell>To</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow
                          key={log._id}
                          className="astryx-row-interactive"
                        >
                          <TableCell>
                            <Text
                              type="supporting"
                              color="secondary"
                              hasTabularNumbers
                              style={{ whiteSpace: "nowrap" }}
                            >
                              {formatDateTime(log.createdAt)}
                            </Text>
                          </TableCell>
                          <TableCell>
                            <VStack gap={0.5}>
                              <Text type="supporting" weight="medium" color="primary">
                                {categoryLabels[log.category] || log.category}
                              </Text>
                              {log.campaignSubject ? (
                                <Text
                                  type="supporting"
                                  color="secondary"
                                  style={{
                                    maxWidth: 160,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {log.campaignSubject}
                                </Text>
                              ) : null}
                            </VStack>
                          </TableCell>
                          <TableCell>
                            <Text type="code" color="secondary">
                              …{log.to.slice(-4)}
                            </Text>
                          </TableCell>
                          <TableCell>
                            {log.status === "sent" ? (
                              <Badge
                                variant="success"
                                icon={
                                  <Icon
                                    icon={CheckCircle2 as IconType}
                                    size="sm"
                                  />
                                }
                                label="Sent"
                              />
                            ) : log.status === "failed" ? (
                              <HStack
                                gap={1}
                                vAlign="start"
                                style={{ color: "var(--color-text-error)" }}
                              >
                                <Icon icon={XCircle as IconType} size="sm" />
                                <Text
                                  type="supporting"
                                  style={{
                                    color: "var(--color-text-error)",
                                    maxWidth: 160,
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                    overflow: "hidden",
                                  }}
                                >
                                  {log.errorMessage || "Failed"}
                                </Text>
                              </HStack>
                            ) : (
                              <Badge variant="warning" label="Queued" />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {status ? (
                <>
                  <Divider />
                  <div
                    style={{
                      paddingInline: "var(--spacing-5, 20px)",
                      paddingBlock: "var(--spacing-3, 12px)",
                    }}
                  >
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      All-time: {status.stats.allTime.sent.toLocaleString()} sent
                      · {status.stats.allTime.failed.toLocaleString()} failed ·
                      Templates {configuredTemplates}/{totalTemplates} configured
                    </Text>
                  </div>
                </>
              ) : null}
            </div>
          </AstryxSection>
        </VStack>

        <VStack gap={5}>
          <AstryxSection title="Meta templates" icon={MessageCircle} index={5}>
            <VStack gap={2}>
              {status?.templates.map((t) => (
                <Card
                  key={t.key}
                  variant="muted"
                  padding={2}
                  className="astryx-row-interactive"
                >
                  <HStack hAlign="between" vAlign="center" gap={2}>
                    <VStack gap={0.5} style={{ minWidth: 0, flex: 1 }}>
                      <Text type="supporting" weight="medium" color="primary">
                        {t.label}
                      </Text>
                      <Text
                        type="code"
                        color="secondary"
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {t.templateName || `WHATSAPP_TEMPLATE_${t.key}`}
                      </Text>
                    </VStack>
                    <span
                      style={{
                        color: t.configured
                          ? "var(--color-text-success)"
                          : "var(--color-text-disabled)",
                        flexShrink: 0,
                      }}
                    >
                      <Icon
                        icon={
                          (t.configured ? CheckCircle2 : XCircle) as IconType
                        }
                        size="sm"
                      />
                    </span>
                  </HStack>
                </Card>
              ))}
            </VStack>
          </AstryxSection>

          <AstryxSection title="Send test message" icon={Phone} index={6}>
            <VStack gap={3}>
              <Text type="supporting" color="secondary">
                Uses the catalog template. Enter a 10-digit Indian mobile
                number.
              </Text>
              <TextInput
                type="tel"
                label="Phone number"
                isLabelHidden
                value={testPhone}
                onChange={setTestPhone}
                placeholder="9876543210"
                width="100%"
              />
              <Button
                label="Send test WhatsApp"
                variant="primary"
                width="100%"
                isLoading={testSending}
                isDisabled={!status?.enabled || testSending}
                icon={<Icon icon={Send as IconType} size="sm" />}
                onClick={() => void sendTest()}
              />
            </VStack>
          </AstryxSection>

          <AstryxAnimatedItem index={7}>
            <Banner
              status="success"
              title="Marketing broadcasts"
              collapsible={false}
            >
              <VStack gap={2}>
                <Text type="supporting" color="primary">
                  Go to{" "}
                  <AstryxLink as={Link} href="/admin/emails" hasUnderline>
                    Email campaigns
                  </AstryxLink>{" "}
                  and enable the <strong>WhatsApp</strong> channel. Uses the
                  catalog template with your subject + link - same audience as
                  email (opted-in users with phone).
                </Text>
                <Text type="supporting" color="primary">
                  Review invites: use the WhatsApp button on any order&apos;s
                  review QR panel.
                </Text>
              </VStack>
            </Banner>
          </AstryxAnimatedItem>
        </VStack>
      </div>
    </AstryxPageFrame>
  );
}
