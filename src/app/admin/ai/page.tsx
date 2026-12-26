"use client";

import { useCallback, useRef, useState } from "react";
import { Send, Bot, User, Trash2 } from "lucide-react";
import Link from "next/link";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Banner } from "@astryxdesign/core/Banner";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Center } from "@astryxdesign/core/Center";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { adminAiApi } from "@/lib/adminAiApi";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxPageFrame,
  AstryxAnimatedItem,
} from "@/components/admin/astryx";
import { useAdminAiStatus, aiErrorMessage } from "@/components/admin/ai/useAdminAi";
import { AdminAiFormattedContent } from "@/components/admin/ai/AdminAiFormattedContent";
import type { AdminAiChatTurn, AdminAiTextResult } from "@/components/admin/ai/types";

type ChatMsg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  bullets?: string[];
  intro?: string;
  cached?: boolean;
};

const STARTERS = [
  "Give me today's business overview",
  "Yesterday's orders and revenue",
  "Profit and operating costs this month",
  "What are my best-selling products?",
  "Where are operating expenses going?",
  "Projected sales for this month",
];

const FOLLOW_UPS = [
  "Top products by views",
  "Online vs in-store breakdown",
  "Restock priorities",
  "Returns summary",
];

export default function AdminAiPage() {
  const { status, loading: statusLoading } = useAdminAiStatus();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    });
  };

  const send = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || sending || !status?.enabled) return;

      const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: "user", content: q };
      setMessages((m) => [...m, userMsg]);
      setInput("");
      setSending(true);

      const history: AdminAiChatTurn[] = messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-10)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 800),
        }));

      try {
        const res = await adminAiApi.askStore(q, history.length > 0 ? history : undefined);
        const d = res.data as AdminAiTextResult;
        setMessages((m) => [
          ...m,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: d.text,
            bullets: d.bullets,
            intro: d.intro,
            cached: d.cached,
          },
        ]);
        scrollToBottom();
      } catch (e) {
        setMessages((m) => [
          ...m,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: aiErrorMessage(e),
          },
        ]);
        scrollToBottom();
      } finally {
        setSending(false);
      }
    },
    [sending, status?.enabled, messages],
  );

  const clearChat = () => {
    setMessages([]);
    setInput("");
  };

  if (statusLoading) {
    return (
      <AstryxPageFrame>
        <Center style={{ minHeight: "360px" }}>
          <Spinner size="lg" label="Loading assistant…" />
        </Center>
      </AstryxPageFrame>
    );
  }

  if (!status?.enabled) {
    return (
      <AstryxPageFrame>
        <div style={{ width: "100%", maxWidth: 680, marginInline: "auto" }}>
          <VStack gap={5}>
            <AdminPageHeader
              title="Business assistant"
              description="AI is unavailable until the server is configured"
            />
            <AstryxAnimatedItem index={1}>
              <Banner
                status="warning"
                title="Setup required"
                description="Add your API key to the backend environment file and restart the server. Contact your developer if you need help."
                collapsible={false}
                endContent={
                  <Button
                    label="Back to dashboard"
                    variant="secondary"
                    size="sm"
                    href="/admin"
                    as={Link}
                  />
                }
              />
            </AstryxAnimatedItem>
          </VStack>
        </div>
      </AstryxPageFrame>
    );
  }

  return (
    <AstryxPageFrame>
      <div style={{ width: "100%", maxWidth: 920, marginInline: "auto" }}>
        <VStack gap={5}>
          <AdminPageHeader
            title="Business assistant"
            description="Ask questions about orders, revenue, profit, inventory, and expenses using live store data"
            actions={
              <Button
                label="Dashboard"
                variant="secondary"
                size="sm"
                href="/admin"
                as={Link}
              />
            }
          />

          <AstryxAnimatedItem index={1}>
            <Card
              padding={0}
              className="astryx-section-card"
              style={{
                display: "flex",
                flexDirection: "column",
                minHeight: 480,
                maxHeight: "calc(100dvh - 12rem)",
                overflow: "hidden",
              }}
            >
              {/* Top utility strip */}
              <div
                style={{
                  backgroundColor: "var(--color-background-muted)",
                  paddingInline: "var(--spacing-4, 16px)",
                  paddingBlock: "var(--spacing-3, 12px)",
                }}
              >
                <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2}>
                  <Text type="supporting" color="secondary">
                    Remembers recent messages for follow-up questions
                  </Text>
                  {messages.length > 0 && (
                    <Button
                      label="New chat"
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 size={14} strokeWidth={1.75} />}
                      onClick={clearChat}
                      isDisabled={sending}
                    />
                  )}
                </Stack>
              </div>

              <Divider />

              {/* Message list */}
              <div
                ref={listRef}
                data-lenis-prevent
                style={{
                  flex: 1,
                  minHeight: 300,
                  overflowY: "auto",
                  padding: "var(--spacing-5, 20px)",
                }}
              >
                <VStack gap={4}>
                  {messages.length === 0 && (
                    <Center style={{ paddingBlock: "var(--spacing-8, 32px)", paddingInline: "var(--spacing-2, 8px)" }}>
                      <VStack gap={5} hAlign="center" style={{ maxWidth: 580, textAlign: "center" }}>
                        <VStack gap={3} hAlign="center">
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: 44,
                              height: 44,
                              borderRadius: "var(--radius-container, 12px)",
                              backgroundColor: "var(--color-background-muted)",
                              border: "1px solid var(--color-border)",
                              color: "var(--color-text-primary)",
                            }}
                          >
                            <Icon icon={Bot as IconType} size="md" />
                          </span>
                          <VStack gap={1} hAlign="center">
                            <Heading level={2} color="primary">
                              Ask about your store
                            </Heading>
                            <Text type="body" color="secondary" style={{ maxWidth: 400 }}>
                              Pick a prompt below or write your own question. Includes online and recorded in-store orders
                            </Text>
                          </VStack>
                        </VStack>

                        <HStack gap={2} hAlign="center" wrap="wrap">
                          {STARTERS.map((s) => (
                            <Button
                              key={s}
                              label={s}
                              variant="secondary"
                              size="sm"
                              onClick={() => void send(s)}
                              isDisabled={sending}
                            />
                          ))}
                        </HStack>
                      </VStack>
                    </Center>
                  )}

                  {messages.map((m) => (
                    <HStack
                      key={m.id}
                      gap={3}
                      vAlign="start"
                      hAlign={m.role === "user" ? "end" : "start"}
                      className="astryx-panel-switch"
                    >
                      {m.role === "assistant" && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 32,
                            height: 32,
                            borderRadius: "var(--radius-element, 8px)",
                            backgroundColor: "var(--color-background-muted)",
                            border: "1px solid var(--color-border)",
                            color: "var(--color-text-secondary)",
                            flexShrink: 0,
                          }}
                        >
                          <Icon icon={Bot as IconType} size="sm" />
                        </span>
                      )}

                      <div
                        style={{
                          maxWidth: "84%",
                          borderRadius: "var(--radius-container, 12px)",
                          paddingInline: "var(--spacing-4, 16px)",
                          paddingBlock: "var(--spacing-3, 12px)",
                          backgroundColor:
                            m.role === "user"
                              ? "var(--color-text-primary)"
                              : "var(--color-background-muted)",
                          color:
                            m.role === "user"
                              ? "var(--color-background-card)"
                              : "var(--color-text-primary)",
                          border:
                            m.role === "assistant"
                              ? "1px solid var(--color-border)"
                              : undefined,
                        }}
                      >
                        {m.role === "user" ? (
                          <Text
                            type="body"
                            color="inherit"
                            style={{ whiteSpace: "pre-wrap" }}
                          >
                            {m.content}
                          </Text>
                        ) : (
                          <AdminAiFormattedContent
                            text={m.content}
                            bullets={m.bullets}
                            intro={m.intro}
                          />
                        )}
                      </div>

                      {m.role === "user" && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 32,
                            height: 32,
                            borderRadius: "var(--radius-element, 8px)",
                            backgroundColor: "var(--color-background-muted)",
                            border: "1px solid var(--color-border-emphasized)",
                            color: "var(--color-text-secondary)",
                            flexShrink: 0,
                          }}
                        >
                          <Icon icon={User as IconType} size="sm" />
                        </span>
                      )}
                    </HStack>
                  ))}

                  {sending && (
                    <HStack gap={2} vAlign="center" style={{ paddingLeft: 44 }}>
                      <Spinner size="sm" shade="subtle" />
                      <Text type="supporting" color="secondary">
                        Preparing answer…
                      </Text>
                    </HStack>
                  )}

                  {messages.length > 0 && !sending && (
                    <VStack gap={2} style={{ paddingLeft: 44, paddingTop: "var(--spacing-1, 4px)" }}>
                      <Text type="supporting" color="secondary" weight="medium">
                        Related questions
                      </Text>
                      <HStack gap={2} wrap="wrap">
                        {FOLLOW_UPS.map((s) => (
                          <Button
                            key={s}
                            label={s}
                            variant="secondary"
                            size="sm"
                            onClick={() => void send(s)}
                          />
                        ))}
                      </HStack>
                    </VStack>
                  )}
                </VStack>
              </div>

              <Divider />

              {/* Input bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(input);
                }}
                style={{
                  backgroundColor: "var(--color-background-muted)",
                  padding: "var(--spacing-4, 16px)",
                }}
              >
                <HStack gap={3} vAlign="end">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <TextArea
                      label="Ask about sales, profit, stock, or expenses"
                      isLabelHidden
                      value={input}
                      onChange={setInput}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void send(input);
                        }
                      }}
                      placeholder="Ask about sales, profit, stock, or expenses"
                      htmlMaxLength={500}
                      rows={2}
                      isDisabled={sending}
                      width="100%"
                    />
                  </div>
                  <Button
                    type="submit"
                    label="Send"
                    variant="primary"
                    size="lg"
                    icon={<Send size={15} strokeWidth={1.75} />}
                    isDisabled={sending || !input.trim()}
                    isLoading={sending}
                  />
                </HStack>
              </form>
            </Card>
          </AstryxAnimatedItem>

          <Center>
            <Text
              type="supporting"
              color="secondary"
              style={{ maxWidth: 520, textAlign: "center" }}
            >
              Cross-check major decisions in Analytics. Suggestions never change orders, prices, or inventory automatically
            </Text>
          </Center>
        </VStack>
      </div>
    </AstryxPageFrame>
  );
}
