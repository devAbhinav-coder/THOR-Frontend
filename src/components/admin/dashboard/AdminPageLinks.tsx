"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";

export type AdminQuickLink = { label: string; href: string; icon: LucideIcon };

export function AdminQuickActionsGrid({ links }: { links: AdminQuickLink[] }) {
  return (
    <Grid columns={{ minWidth: 160, max: 8 }} gap={3}>
      {links.map(({ label, href, icon }) => (
        <Link key={href} href={href} style={{ textDecoration: "none" }}>
          <Card padding={3} className="astryx-interactive-card" style={{ height: "100%" }}>
            <HStack gap={2} vAlign="center">
              <span
                className="astryx-card-icon"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  color: "var(--color-text-secondary)",
                  flexShrink: 0,
                }}
              >
                <Icon icon={icon as IconType} size="sm" />
              </span>
              <Text type="label" weight="semibold" maxLines={1}>
                {label}
              </Text>
            </HStack>
          </Card>
        </Link>
      ))}
    </Grid>
  );
}

export function AdminCrossNav({
  items,
}: {
  items: { label: string; href: string; description: string; accent: string }[];
}) {
  return (
    <Grid columns={{ minWidth: 260, max: 2 }} gap={3}>
      {items.map((item) => (
        <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
          <Card padding={5} className="astryx-interactive-card" style={{ height: "100%" }}>
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center" gap={2}>
                <Text type="label" weight="semibold" color="primary">
                  {item.label}
                </Text>
                <Icon icon={ArrowUpRight as IconType} size="sm" color="secondary" />
              </HStack>
              <Text type="supporting" color="secondary">
                {item.description}
              </Text>
              <Text type="supporting" color="primary" weight="medium">
                Open
              </Text>
            </VStack>
          </Card>
        </Link>
      ))}
    </Grid>
  );
}
