"use client";

import type { LucideIcon } from "lucide-react";
import type { IconType } from "@astryxdesign/core/Icon";
import { AstryxStatCard } from "@/components/admin/astryx";

type AdminMetricCardProps = {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  growth?: number;
  variant?: "default" | "navy" | "danger" | "success";
  compact?: boolean;
  className?: string;
  index?: number;
};

export default function AdminMetricCard({
  label,
  value,
  sub,
  icon,
  growth,
  variant = "default",
  compact = false,
  className,
  index = 0,
}: AdminMetricCardProps) {
  const mappedVariant =
    variant === "navy"
      ? "accent"
      : variant === "danger"
        ? "danger"
        : variant === "success"
          ? "success"
          : "default";

  return (
    <AstryxStatCard
      label={label}
      value={value}
      sub={sub}
      icon={icon as IconType}
      growth={growth}
      variant={mappedVariant}
      compact={compact}
      className={className}
      index={index}
    />
  );
}
