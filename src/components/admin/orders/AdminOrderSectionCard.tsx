"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { cn } from "@/lib/utils";

export type SectionTone =
  | "default"
  | "brand"
  | "navy"
  | "amber"
  | "emerald"
  | "red"
  | "violet"
  | "sky";

const TONE_COLOR: Record<SectionTone, string> = {
  default: "var(--color-text-secondary)",
  brand: "var(--color-text-primary)",
  navy: "var(--color-text-primary)",
  amber: "var(--color-text-warning)",
  emerald: "var(--color-text-success)",
  red: "var(--color-text-error)",
  violet: "var(--color-text-secondary)",
  sky: "var(--color-text-accent)",
};

type Props = {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  tone?: SectionTone;
  /** Right side of the header - buttons, badges */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Remove body padding (tables, lists with their own padding) */
  flush?: boolean;
};

/**
 * Consistent Astryx section card for the admin order workspace.
 * Header (icon + title + optional action) and padded body.
 */
export default function AdminOrderSectionCard({
  id,
  title,
  description,
  icon: IconComp,
  tone = "default",
  action,
  children,
  className,
  bodyClassName,
  flush,
}: Props) {
  return (
    <section
      id={id}
      className={cn("scroll-mt-24", className)}
    >
      <Card
        padding={0}
        className="astryx-section-card"
        style={{ overflow: "hidden" }}
      >
        <div
          style={{
            paddingInline: "var(--spacing-5, 20px)",
            paddingBlock: "var(--spacing-3, 14px)",
          }}
        >
          <Stack
            direction="horizontal"
            vAlign="start"
            hAlign="between"
            gap={3}
            wrap="wrap"
          >
            <HStack gap={2} vAlign="start" style={{ minWidth: 0, flex: "1 1 auto" }}>
              {IconComp ? (
                <span
                  aria-hidden
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 2,
                    color: TONE_COLOR[tone],
                    flexShrink: 0,
                  }}
                >
                  <Icon icon={IconComp as IconType} size="sm" />
                </span>
              ) : null}
              <VStack gap={0.5} style={{ minWidth: 0 }}>
                <Heading
                  level={2}
                  color="primary"
                  style={{
                    fontSize: "var(--font-size-base, 14px)",
                    fontWeight: "var(--font-weight-semibold, 600)",
                    lineHeight: 1.35,
                  }}
                >
                  {title}
                </Heading>
                {description ? (
                  <Text type="supporting" color="secondary">
                    {description}
                  </Text>
                ) : null}
              </VStack>
            </HStack>
            {action ? (
              <HStack gap={2} vAlign="center" style={{ flexShrink: 0 }}>
                {action}
              </HStack>
            ) : null}
          </Stack>
        </div>
        <Divider />
        <div
          className={bodyClassName}
          style={flush ? undefined : { padding: "var(--spacing-5, 20px)" }}
        >
          {children}
        </div>
      </Card>
    </section>
  );
}

/** Small label/value row for dl-style metadata */
export function MetaRow({
  label,
  children,
  mono,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "var(--spacing-3, 12px)",
        paddingBlock: "var(--spacing-1_5, 6px)",
        fontSize: "var(--font-size-sm, 14px)",
      }}
    >
      <dt style={{ flexShrink: 0, color: "var(--color-text-secondary)" }}>
        {label}
      </dt>
      <dd
        style={{
          minWidth: 0,
          overflowWrap: "break-word",
          textAlign: "right",
          color: "var(--color-text-primary)",
          fontVariantNumeric: "tabular-nums",
          ...(mono
            ? {
                fontFamily: "var(--font-family-mono, ui-monospace, monospace)",
                fontSize: "var(--font-size-xs, 12px)",
              }
            : undefined),
        }}
      >
        {children}
      </dd>
    </div>
  );
}

/** Section micro label (sentence case) */
export function MicroLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Text
      type="supporting"
      color="secondary"
      weight="medium"
      as="p"
      className={className}
    >
      {children}
    </Text>
  );
}
