"use client";

import type { LucideIcon } from "lucide-react";
import { VStack } from "@astryxdesign/core/Layout";
import type { IconType } from "@astryxdesign/core/Icon";
import { AstryxSection } from "@/components/admin/astryx";

type Props = {
  title: string;
  description: string;
  icon: LucideIcon;
  children: React.ReactNode;
};

export default function StorefrontSectionPanel({
  title,
  description,
  icon,
  children,
}: Props) {
  return (
    <AstryxSection
      title={title}
      subtitle={description}
      icon={icon as IconType}
      padding={5}
    >
      <VStack gap={4}>{children}</VStack>
    </AstryxSection>
  );
}
