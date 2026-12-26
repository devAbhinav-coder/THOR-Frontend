"use client";

import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";

interface MiniStatProps {
  label: string;
  value: string;
  sub?: string;
  accent?: "navy" | "emerald" | "amber" | "default";
}

const accentColors: Record<NonNullable<MiniStatProps["accent"]>, string | undefined> = {
  default: undefined,
  navy: "var(--color-text-primary)",
  emerald: "var(--color-text-success)",
  amber: "var(--color-text-warning)",
};

export function MiniStat({
  label,
  value,
  sub,
  accent = "default",
}: MiniStatProps) {
  const valueColor = accentColors[accent];
  return (
    <Card padding={4} className="astryx-interactive-card" style={{ height: "100%" }}>
      <VStack gap={2}>
        <Text type="supporting" color="secondary" weight="medium">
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
            ...(valueColor ? { color: valueColor } : undefined),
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
