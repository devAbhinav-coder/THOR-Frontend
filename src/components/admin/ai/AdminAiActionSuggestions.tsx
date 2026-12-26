"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { VStack, HStack, Stack } from "@astryxdesign/core/Layout";
import { Divider } from "@astryxdesign/core/Divider";
import { Text } from "@astryxdesign/core/Text";
import { StatusDot, type StatusDotVariant } from "@astryxdesign/core/StatusDot";
import { IconButton } from "@astryxdesign/core/IconButton";
import { adminAiApi } from "@/lib/adminAiApi";
import { AdminAiCard } from "./AdminAiCard";
import { AdminAiFormattedContent } from "./AdminAiFormattedContent";
import { useAdminAiStatus, aiErrorMessage } from "./useAdminAi";
import type { AdminAiRuleAction, AdminAiTextResult } from "./types";

const priorityDotVariant: Record<AdminAiRuleAction["priority"], StatusDotVariant> = {
  high: "error",
  medium: "warning",
  low: "neutral",
};

export function AdminAiActionSuggestions() {
  const { status, loading: statusLoading } = useAdminAiStatus();
  const [rules, setRules] = useState<AdminAiRuleAction[]>([]);
  const [summary, setSummary] = useState<AdminAiTextResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!status?.enabled) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminAiApi.getActionSuggestions();
      const d = res.data as { rules: AdminAiRuleAction[]; summary?: AdminAiTextResult | null };
      setRules(d.rules || []);
      setSummary(d.summary ?? null);
    } catch (e) {
      setError(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [status?.enabled]);

  useEffect(() => {
    if (!statusLoading && status?.enabled) load();
  }, [statusLoading, status?.enabled, load]);

  if (statusLoading || !status?.enabled) return null;
  if (!loading && !error && rules.length === 0) return null;

  return (
    <AdminAiCard
      title="Suggested actions"
      subtitle="Priority tasks with profit and costs snapshot"
      loading={loading && rules.length === 0}
      error={error}
      onRefresh={load}
      compact
    >
      <VStack gap={4}>
        {summary?.text && (
          <VStack gap={3}>
            <AdminAiFormattedContent
              text={summary.text}
              bullets={summary.bullets}
              intro={summary.intro}
            />
            <Divider />
          </VStack>
        )}

        <div
          style={{
            borderRadius: "var(--radius-element, 8px)",
            border: "1px solid var(--color-border)",
            overflow: "hidden",
          }}
        >
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {rules.map((a, idx) => (
              <li key={a.id} className="astryx-row-interactive">
                {idx > 0 && <Divider />}
                <div
                  style={{
                    paddingInline: "var(--spacing-4, 16px)",
                    paddingBlock: "var(--spacing-3, 12px)",
                  }}
                >
                  <Stack
                    direction="horizontal"
                    hAlign="between"
                    vAlign="start"
                    gap={3}
                  >
                    <VStack gap={1} style={{ minWidth: 0, flex: 1 }}>
                      <HStack gap={2} vAlign="center">
                        <StatusDot
                          variant={priorityDotVariant[a.priority]}
                          label={`${a.priority} priority`}
                          isPulsing={a.priority === "high"}
                        />
                        <Text type="body" weight="medium" color="primary">
                          {a.title}
                        </Text>
                      </HStack>
                      <Text
                        type="supporting"
                        color="secondary"
                        style={{ paddingLeft: "var(--spacing-4, 16px)" }}
                      >
                        {a.detail}
                      </Text>
                    </VStack>
                    {a.href && (
                      <IconButton
                        label={`Go to ${a.title}`}
                        variant="ghost"
                        size="sm"
                        href={a.href}
                        as={Link}
                        icon={<ArrowUpRight size={15} strokeWidth={1.75} />}
                      />
                    )}
                  </Stack>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </VStack>
    </AdminAiCard>
  );
}
