"use client";

import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { cn } from "@/lib/utils";

interface LeakCardProps {
  label: string;
  value: string;
  sub?: string;
  tone?: "red" | "emerald" | "amber" | "default";
  className?: string;
}

const toneStyles: Record<
  NonNullable<LeakCardProps["tone"]>,
  {
    borderColor?: string;
    labelColor?: string;
    valueColor?: string;
  }
> = {
  default: {},
  red: {
    borderColor: "var(--color-border-error)",
    labelColor: "var(--color-text-error)",
    valueColor: "var(--color-text-error)",
  },
  emerald: {
    borderColor: "var(--color-border-success)",
    labelColor: "var(--color-text-success)",
    valueColor: "var(--color-text-success)",
  },
  amber: {
    borderColor: "var(--color-border-warning)",
    labelColor: "var(--color-text-warning)",
    valueColor: "var(--color-text-warning)",
  },
};

export function LeakCard({
  label,
  value,
  sub,
  tone = "default",
  className,
}: LeakCardProps) {
  const s = toneStyles[tone];
  return (
    <Card
      padding={4}
      className={cn("astryx-interactive-card", className)}
      style={{
        height: "100%",
        borderColor: s.borderColor,
      }}
    >
      <VStack gap={2}>
        <Text
          type="supporting"
          weight="medium"
          color="secondary"
          style={s.labelColor ? { color: s.labelColor } : undefined}
        >
          {label}
        </Text>
        <Text
          type="body"
          size="xl"
          weight="semibold"
          color="primary"
          hasTabularNumbers
          as="div"
          style={{
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            ...(s.valueColor ? { color: s.valueColor } : undefined),
          }}
        >
          {value}
        </Text>
        {sub ? (
          <Text type="supporting" color="secondary">
            {sub}
          </Text>
        ) : null}
      </VStack>
    </Card>
  );
}
