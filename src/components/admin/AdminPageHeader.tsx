"use client";

import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { cn } from "@/lib/utils";

type AdminPageHeaderProps = {
  title: string;
  description?: string;
  /** e.g. live data badge */
  badge?: string;
  className?: string;
  /** Right side: buttons, links */
  actions?: React.ReactNode;
};

/**
 * Consistent Astryx page title block for admin - neutral typography, motion & optimized spacing.
 */
export default function AdminPageHeader({
  title,
  description,
  badge,
  className,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className={cn("astryx-header-reveal", className)}>
      <Stack
        direction="horizontal"
        hAlign="between"
        vAlign="start"
        gap={4}
        wrap="wrap"
      >
        <VStack gap={1} style={{ minWidth: 0, flex: "1 1 260px" }}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Heading level={1} color="primary">
              {title}
            </Heading>
            {badge ? <Badge variant="neutral" label={badge} /> : null}
          </HStack>
          {description ? (
            <Text type="body" color="secondary">
              {description}
            </Text>
          ) : null}
        </VStack>
        {actions ? (
          <HStack
            gap={2}
            vAlign="center"
            wrap="wrap"
            style={{ flexShrink: 0 }}
          >
            {actions}
          </HStack>
        ) : null}
      </Stack>
    </div>
  );
}
