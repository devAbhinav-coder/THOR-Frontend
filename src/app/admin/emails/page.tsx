"use client";

import { useCallback, useEffect, useState, type ReactElement } from "react";
import Link from "next/link";
import {
  Mail,
  Send,
  Sparkles,
  Users,
  ShieldCheck,
  Globe2,
  ArrowUpRight,
  Bell,
  BellRing,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { adminApi } from "@/lib/api";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { AdminAiEmailDraftButton } from "@/components/admin/ai";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { BRAND_TAGLINE } from "@/lib/brandSeo";

type Audience = "users" | "admins" | "all";
type Channel = "email" | "in_app" | "push" | "whatsapp";

const presetMessages = [
  {
    title: "Festive launch",
    subject: "Festive Collection is Live",
    body: "Our festive collection is now live with fresh arrivals across sarees, salwar suits and corsets.",
  },
  {
    title: "Coupon reminder",
    subject: "Your offer is waiting",
    body: "Use your active coupon before expiry and grab your favorites today.",
  },
  {
    title: "Shipping update",
    subject: "Shipping update from our team",
    body: "We are sharing a quick update regarding dispatch timelines. Thank you for your patience.",
  },
];

const audienceMeta: Record<
  Audience,
  { icon: ReactElement; label: string; hint: string }
> = {
  users: {
    icon: <Icon icon={Users as IconType} size="sm" />,
    label: "Registered customers",
    hint: "Active accounts with role “user”",
  },
  admins: {
    icon: <Icon icon={ShieldCheck as IconType} size="sm" />,
    label: "Admins only",
    hint: "Internal team accounts",
  },
  all: {
    icon: <Icon icon={Globe2 as IconType} size="sm" />,
    label: "Everyone active",
    hint: "All active users + admins",
  },
};

const AUDIENCE_OPTIONS = [
  { value: "users", label: "Registered customers" },
  { value: "admins", label: "Admins only" },
  { value: "all", label: "Everyone (active)" },
];

type PreviewStats = {
  accountUsers: number;
  offlineLeadEmails: number;
  estimatedEmailRecipients: number;
  estimatedNotificationRecipients: number;
  estimatedWhatsAppRecipients?: number;
  delivery: {
    resendConfigured: boolean;
    redisEnabled: boolean;
    whatsappConfigured?: boolean;
    whatsappMarketingEnabled?: boolean;
  };
};

export default function AdminEmailsPage() {
  const [subject, setSubject] = useState("");
  const [messageHtml, setMessageHtml] = useState("");
  const [ctaText, setCtaText] = useState("Shop Now");
  const [ctaLink, setCtaLink] = useState("/shop");
  const [audience, setAudience] = useState<Audience>("users");
  const [channels, setChannels] = useState<Channel[]>(["email"]);
  const [includeOfflineLeads, setIncludeOfflineLeads] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [stats, setStats] = useState<PreviewStats | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const previewSubject =
    subject.trim() || "Your email subject will appear here";
  const previewBody =
    messageHtml.trim() ||
    "Write your message on the left to see a live preview.";

  const channelsKey = channels.join(",");

  const loadPreview = useCallback(async () => {
    if (channels.length === 0) {
      setStats(null);
      return;
    }
    setPreviewLoading(true);
    try {
      const res = await adminApi.getMarketingAudiencePreview({
        audience,
        channels: channelsKey,
        includeOfflineLeads: includeOfflineLeads && channels.includes("email"),
      });
      const d = res.data as PreviewStats;
      setStats(d);
    } catch {
      setStats(null);
    } finally {
      setPreviewLoading(false);
    }
  }, [audience, channelsKey, includeOfflineLeads, channels]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  const toggleChannel = (ch: Channel) => {
    setChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch],
    );
  };

  const executeSendCampaign = async () => {
    setIsSending(true);
    try {
      const res = await adminApi.sendMarketingEmail({
        subject: subject.trim(),
        messageHtml: messageHtml.trim(),
        audience,
        ctaText: ctaText.trim() || undefined,
        ctaLink: ctaLink.trim() || undefined,
        channels,
        includeOfflineLeads: includeOfflineLeads && channels.includes("email"),
      });
      toast.success(res.message || "Campaign queued successfully");
      setSubject("");
      setMessageHtml("");
      setCtaText("Shop Now");
      setCtaLink("/shop");
      setConfirmOpen(false);
      void loadPreview();
    } catch (err: unknown) {
      toast.error(
        (err as { message?: string }).message || "Failed to queue campaign",
      );
    } finally {
      setIsSending(false);
    }
  };

  const emailCount = stats?.estimatedEmailRecipients ?? 0;
  const notifCount = stats?.estimatedNotificationRecipients ?? 0;
  const waCount = stats?.estimatedWhatsAppRecipients ?? 0;
  const totalReach = Math.max(emailCount, notifCount, waCount);

  const sendCampaign = async () => {
    if (!subject.trim() || !messageHtml.trim()) {
      toast.error("Subject and message are required");
      return;
    }
    if (channels.length === 0) {
      toast.error("Select at least one delivery channel");
      return;
    }
    if (
      channels.includes("email") &&
      stats &&
      !stats.delivery.resendConfigured
    ) {
      toast.error(
        "Email is not configured on the server (RESEND_API_KEY). Use notifications only or configure Resend.",
      );
      return;
    }

    if (
      channels.includes("whatsapp") &&
      stats &&
      !stats.delivery.whatsappMarketingEnabled
    ) {
      toast.error(
        "WhatsApp is not configured on the server. Configure Meta credentials or use other channels.",
      );
      return;
    }

    if (totalReach > 500) {
      setConfirmOpen(true);
      return;
    }

    await executeSendCampaign();
  };

  const channelCards = [
    {
      id: "email" as const,
      label: "Email",
      sub: "Branded HTML via Resend",
      icon: Mail,
    },
    {
      id: "whatsapp" as const,
      label: "WhatsApp",
      sub: "Meta template broadcast",
      icon: MessageCircle,
    },
    {
      id: "in_app" as const,
      label: "In-app",
      sub: "Bell icon in dashboard",
      icon: Bell,
    },
    {
      id: "push" as const,
      label: "Browser push",
      sub: "Web push (if allowed)",
      icon: BellRing,
    },
  ] as const;

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="Marketing campaigns"
        description="Professional broadcasts - email (Resend), WhatsApp (Meta), in-app alerts, and browser push. Queued in the background so large sends never freeze the admin panel."
        actions={
          <Button
            label="Storefront"
            variant="secondary"
            as={Link}
            href="/admin/storefront"
            endContent={<Icon icon={ArrowUpRight as IconType} size="sm" />}
          />
        }
      />

      {stats &&
      !stats.delivery.resendConfigured &&
      channels.includes("email") ? (
        <AstryxAnimatedItem index={1}>
          <Banner
            status="warning"
            title="Email not configured:"
            description={
              <>
                set <Text type="code">RESEND_API_KEY</Text> on the server.
                In-app and browser push still work for logged-in users who
                allowed notifications.
              </>
            }
          />
        </AstryxAnimatedItem>
      ) : null}

      <div className="astryx-grid-asymmetric-2-1">
        <AstryxSection title="Compose" icon={Mail} index={2}>
          <VStack gap={5}>
            <VStack gap={3}>
              <Text type="label" color="secondary">
                Delivery channels
              </Text>
              <div className="astryx-grid-4">
                {channelCards.map((ch) => {
                  const on = channels.includes(ch.id);
                  return (
                    <Card
                      key={ch.id}
                      variant={on ? "default" : "muted"}
                      padding={3}
                      className="astryx-interactive-card"
                      onClick={() => toggleChannel(ch.id)}
                      style={{
                        cursor: "pointer",
                        borderColor: on
                          ? "var(--color-border-emphasized)"
                          : undefined,
                        boxShadow: on
                          ? "0 0 0 1px var(--color-text-primary)"
                          : undefined,
                      }}
                    >
                      <VStack gap={2}>
                        <HStack hAlign="between" vAlign="center">
                          <span
                            style={{
                              color: on
                                ? "var(--color-text-primary)"
                                : "var(--color-text-secondary)",
                            }}
                          >
                            <Icon icon={ch.icon as IconType} size="sm" />
                          </span>
                          {on ? <Badge variant="success" label="On" /> : null}
                        </HStack>
                        <VStack gap={0.5}>
                          <Text type="body" weight="semibold" color="primary">
                            {ch.label}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {ch.sub}
                          </Text>
                        </VStack>
                      </VStack>
                    </Card>
                  );
                })}
              </div>
            </VStack>

            <Divider />

            <div className="astryx-grid-2">
              <TextInput
                label="Subject"
                value={subject}
                onChange={setSubject}
                placeholder="Email subject / notification title"
                width="100%"
              />
              <VStack gap={1}>
                <Selector
                  label="Audience"
                  options={AUDIENCE_OPTIONS}
                  value={audience}
                  onChange={(val) => setAudience(val as Audience)}
                  width="100%"
                />
                <Text type="supporting" color="secondary">
                  {audienceMeta[audience].hint}
                </Text>
              </VStack>
            </div>

            {channels.includes("email") && audience !== "admins" ? (
              <Card variant="muted" padding={3}>
                <CheckboxInput
                  label="Also email offline POS leads (emails from walk-in orders without a full account yet)."
                  value={includeOfflineLeads}
                  onChange={setIncludeOfflineLeads}
                />
              </Card>
            ) : null}

            <VStack gap={2}>
              <TextArea
                label="Message"
                description="Write your details for the AI here - then click AI Draft from Your Notes below to automatically generate a professional draft."
                value={messageHtml}
                onChange={setMessageHtml}
                rows={8}
                placeholder="Write your campaign message. Line breaks are preserved in email and notifications."
                width="100%"
              />
              <HStack hAlign="end" gap={2} wrap="wrap">
                <AdminAiEmailDraftButton
                  adminBrief={messageHtml ?? ""}
                  subjectHint={subject}
                  audience={audience}
                  estimatedRecipients={stats?.estimatedEmailRecipients}
                  ctaText={ctaText}
                  ctaLink={ctaLink}
                  onDraft={(sub, html) => {
                    setSubject(sub);
                    setMessageHtml(html);
                  }}
                />
              </HStack>
            </VStack>

            <div className="astryx-grid-2">
              <TextInput
                label="Button text (optional)"
                value={ctaText}
                onChange={setCtaText}
                placeholder="e.g. Shop Now"
                width="100%"
              />
              <VStack gap={1}>
                <TextInput
                  label="Button link"
                  value={ctaLink}
                  onChange={setCtaLink}
                  placeholder="/shop or https://..."
                  width="100%"
                />
                <Text type="supporting" color="secondary">
                  Use /shop or full https:// URL
                </Text>
              </VStack>
            </div>

            <Divider />

            <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
              <HStack gap={2} vAlign="center" style={{ color: "var(--color-text-secondary)" }}>
                {audienceMeta[audience].icon}
                <Text type="supporting" color="secondary">
                  {audienceMeta[audience].label}
                </Text>
              </HStack>
              <Button
                label={isSending ? "Queueing…" : "Send campaign"}
                variant="primary"
                isLoading={isSending}
                isDisabled={isSending || channels.length === 0}
                icon={<Icon icon={Send as IconType} size="sm" />}
                onClick={() => void sendCampaign()}
              />
            </HStack>
          </VStack>
        </AstryxSection>

        <VStack gap={5}>
          <AstryxSection
            title="Reach estimate"
            actions={previewLoading ? <Spinner size="sm" /> : undefined}
            index={3}
          >
            {stats ? (
              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center" gap={2}>
                  <Text type="body" color="secondary">
                    Active accounts
                  </Text>
                  <Text
                    type="body"
                    weight="semibold"
                    color="primary"
                    hasTabularNumbers
                  >
                    {stats.accountUsers.toLocaleString()}
                  </Text>
                </HStack>

                {channels.includes("email") &&
                includeOfflineLeads &&
                audience !== "admins" ? (
                  <HStack hAlign="between" vAlign="center" gap={2}>
                    <Text type="body" color="secondary">
                      Offline leads (email only)
                    </Text>
                    <Text
                      type="body"
                      weight="semibold"
                      color="primary"
                      hasTabularNumbers
                    >
                      +{stats.offlineLeadEmails.toLocaleString()}
                    </Text>
                  </HStack>
                ) : null}

                {channels.includes("email") ? (
                  <>
                    <Divider />
                    <HStack hAlign="between" vAlign="center" gap={2}>
                      <Text type="body" weight="medium" color="primary">
                        Emails queued
                      </Text>
                      <Text
                        type="body"
                        weight="semibold"
                        color="primary"
                        hasTabularNumbers
                      >
                        ~{stats.estimatedEmailRecipients.toLocaleString()}
                      </Text>
                    </HStack>
                  </>
                ) : null}

                {channels.includes("in_app") || channels.includes("push") ? (
                  <HStack hAlign="between" vAlign="center" gap={2}>
                    <Text type="body" weight="medium" color="primary">
                      In-app / push
                    </Text>
                    <Text
                      type="body"
                      weight="semibold"
                      color="primary"
                      hasTabularNumbers
                    >
                      ~{stats.estimatedNotificationRecipients.toLocaleString()}
                    </Text>
                  </HStack>
                ) : null}

                {channels.includes("whatsapp") ? (
                  <>
                    <Divider />
                    <HStack hAlign="between" vAlign="center" gap={2}>
                      <Text type="body" weight="medium" color="primary">
                        WhatsApp queued
                      </Text>
                      <Text
                        type="body"
                        weight="semibold"
                        hasTabularNumbers
                        style={{ color: "var(--color-text-success)" }}
                      >
                        ~
                        {(
                          stats.estimatedWhatsAppRecipients ?? 0
                        ).toLocaleString()}
                      </Text>
                    </HStack>
                  </>
                ) : null}

                <Card variant="muted" padding={3}>
                  <VStack gap={1.5}>
                    <HStack
                      gap={1.5}
                      vAlign="center"
                      style={{ color: "var(--color-text-success)" }}
                    >
                      <Icon icon={CheckCircle2 as IconType} size="sm" />
                      <Text
                        type="supporting"
                        weight="medium"
                        style={{ color: "var(--color-text-success)" }}
                      >
                        Background queue{" "}
                        {stats.delivery.redisEnabled ? "(Redis)" : "(inline)"}
                      </Text>
                    </HStack>
                    <Text type="supporting" color="secondary">
                      Emails send ~10 per batch with 1–2s spacing (safe for
                      Resend limits). 100 emails ≈ few minutes; 10,000+ runs for
                      hours without blocking admin.
                    </Text>
                    <Text type="supporting" color="secondary">
                      Browser push only reaches users who allowed notifications
                      on the site.
                    </Text>
                  </VStack>
                </Card>
              </VStack>
            ) : (
              <Text type="body" color="secondary">
                Select a channel to see reach.
              </Text>
            )}
          </AstryxSection>

          <AstryxSection title="Live preview" icon={Sparkles} index={4}>
            <Card variant="muted" padding={3}>
              <Card
                padding={0}
                style={{ overflow: "hidden", backgroundColor: "#ffffff" }}
              >
                <div
                  style={{
                    padding: "12px 16px",
                    background: "linear-gradient(135deg,#0f172a,#1f2937)",
                    color: "#ffffff",
                  }}
                >
                  <HStack hAlign="between" vAlign="center" gap={2}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/logo.png"
                      alt="The House of Rani"
                      style={{
                        height: 36,
                        width: "auto",
                        maxWidth: 140,
                        objectFit: "contain",
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 12,
                        fontStyle: "italic",
                        lineHeight: 1.35,
                        color: "rgba(255,255,255,0.85)",
                        maxWidth: 200,
                        textAlign: "right",
                      }}
                    >
                      {BRAND_TAGLINE}
                    </span>
                  </HStack>
                </div>
                <div style={{ padding: 16 }}>
                  <VStack gap={2}>
                    <Text type="supporting" color="secondary">
                      The House of Rani
                    </Text>
                    <Text type="large" weight="semibold" color="primary">
                      {previewSubject}
                    </Text>
                    <Text
                      type="body"
                      color="secondary"
                      style={{ whiteSpace: "pre-line", lineHeight: 1.6 }}
                    >
                      {previewBody}
                    </Text>
                    <div style={{ paddingTop: 8 }}>
                      <Button
                        label={ctaText.trim() || "Shop Now"}
                        variant="primary"
                        size="sm"
                      />
                    </div>
                    <Text
                      type="supporting"
                      color="secondary"
                      style={{ wordBreak: "break-all" }}
                    >
                      {ctaLink.trim() || "/shop"}
                    </Text>
                  </VStack>
                </div>
              </Card>
            </Card>
          </AstryxSection>

          <AstryxSection title="Quick presets" icon={Sparkles} index={5}>
            <VStack gap={2}>
              {presetMessages.map((p) => (
                <Card
                  key={p.title}
                  variant="muted"
                  padding={3}
                  className="astryx-interactive-card"
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setSubject(p.subject);
                    setMessageHtml(p.body);
                  }}
                >
                  <VStack gap={0.5}>
                    <Text type="body" weight="semibold" color="primary">
                      {p.title}
                    </Text>
                    <Text type="supporting" color="secondary">
                      {p.subject}
                    </Text>
                  </VStack>
                </Card>
              ))}
            </VStack>
          </AstryxSection>
        </VStack>
      </div>

      <AlertDialog
        isOpen={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm large broadcast"
        description={`You are about to reach ~${totalReach.toLocaleString()} recipient(s). Campaigns are queued in the background (emails are sent slowly to protect deliverability). Continue?`}
        cancelLabel="Cancel"
        actionLabel="Send campaign"
        actionVariant="primary"
        isActionLoading={isSending}
        onAction={() => void executeSendCampaign()}
      />
    </AstryxPageFrame>
  );
}
