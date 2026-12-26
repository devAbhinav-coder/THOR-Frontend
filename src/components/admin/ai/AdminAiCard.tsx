"use client";

import { Bot, RefreshCw } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Banner } from "@astryxdesign/core/Banner";
import { Center } from "@astryxdesign/core/Center";
import { AdminAiFormattedContent } from "./AdminAiFormattedContent";
import { AstryxAnimatedItem } from "@/components/admin/astryx";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  subtitle?: string;
  loading?: boolean;
  error?: string | null;
  cached?: boolean;
  onRefresh?: () => void;
  children: React.ReactNode;
  className?: string;
  compact?: boolean;
  index?: number;
};

export function AdminAiCard({
  title,
  subtitle,
  loading,
  error,
  cached,
  onRefresh,
  children,
  className,
  compact,
  index = 0,
}: Props) {
  return (
    <AstryxAnimatedItem index={index}>
      <Card
        padding={compact ? 4 : 5}
        className={cn("astryx-section-card", className)}
      >
        <VStack gap={4}>
          <Stack
            direction="horizontal"
            hAlign="between"
            vAlign="start"
            gap={3}
          >
            <HStack gap={3} vAlign="start" style={{ minWidth: 0, flex: 1 }}>
              <span
                className="astryx-card-icon"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 30,
                  height: 30,
                  borderRadius: "var(--radius-element, 8px)",
                  backgroundColor: "var(--color-background-muted)",
                  border: "1px solid var(--color-border)",
                  color: "var(--color-text-secondary)",
                  flexShrink: 0,
                  marginTop: 1,
                }}
                aria-hidden
              >
                <Icon icon={Bot as IconType} size="sm" />
              </span>
              <VStack gap={0.5} style={{ minWidth: 0 }}>
                <Heading
                  level={3}
                  color="primary"
                  style={{
                    fontSize: "var(--font-size-base, 14px)",
                    fontWeight: "var(--font-weight-semibold, 600)",
                    lineHeight: 1.35,
                  }}
                >
                  {title}
                </Heading>
                {subtitle && (
                  <Text type="supporting" color="secondary">
                    {subtitle}
                  </Text>
                )}
              </VStack>
            </HStack>

            <HStack gap={2} vAlign="center" style={{ flexShrink: 0 }}>
              {cached && <Badge variant="neutral" label="Cached" />}
              {onRefresh && (
                <IconButton
                  label="Refresh brief"
                  variant="ghost"
                  size="sm"
                  icon={
                    <RefreshCw
                      size={14}
                      strokeWidth={1.75}
                      className={loading ? "animate-spin" : undefined}
                    />
                  }
                  onClick={onRefresh}
                  isDisabled={loading}
                />
              )}
            </HStack>
          </Stack>

          {loading && (
            <Center style={{ paddingBlock: "var(--spacing-6, 24px)" }}>
              <HStack gap={2} vAlign="center">
                <Spinner size="sm" shade="subtle" />
                <Text type="supporting" color="secondary">
                  Preparing brief…
                </Text>
              </HStack>
            </Center>
          )}

          {!loading && error && (
            <Banner status="warning" title={error} container="card" />
          )}

          {!loading && !error && children}
        </VStack>
      </Card>
    </AstryxAnimatedItem>
  );
}

export function AdminAiBulletList({
  bullets,
  text,
  intro,
}: {
  bullets?: string[];
  text?: string;
  intro?: string;
}) {
  return <AdminAiFormattedContent text={text} bullets={bullets} intro={intro} />;
}
