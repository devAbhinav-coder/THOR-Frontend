"use client";

import type { CSSProperties, ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { StatusDot, type StatusDotVariant } from "@astryxdesign/core/StatusDot";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Staggered entrance animation helper using strictly Astryx tokens & CSS choreography.
 */
export function AstryxAnimatedItem({
  children,
  index = 0,
  className,
  style,
}: {
  children: ReactNode;
  index?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const delay = `${Math.min(index, 12) * 45}ms`;
  return (
    <div
      className={cn("astryx-section-reveal", className)}
      style={{ "--astryx-delay": delay, ...style } as CSSProperties}
    >
      {children}
    </div>
  );
}

/**
 * Standard Astryx admin page container with optimized responsive spacing & entrance animation.
 */
export function AstryxPageFrame({
  children,
  className,
  gap = 5,
}: {
  children: ReactNode;
  className?: string;
  gap?: 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10;
}) {
  return (
    <div className={cn("astryx-admin-page", className)}>
      <VStack gap={gap}>{children}</VStack>
    </div>
  );
}

/**
 * Styled Astryx section card with optional header bar (title, subtitle, icon, badge, actions)
 * and smooth border/elevation hover response.
 */
export function AstryxSection({
  title,
  subtitle,
  badge,
  icon,
  actions,
  children,
  padding = 5,
  contentPadding,
  className,
  index = 0,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  icon?: IconType | ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  padding?: 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10;
  contentPadding?: 0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10;
  className?: string;
  index?: number;
}) {
  const hasHeader = Boolean(title || subtitle || actions || badge);
  const bodyPad = contentPadding ?? padding;

  const renderIcon = () => {
    if (!icon) return null;
    if (typeof icon === "function" || (typeof icon === "object" && icon !== null && "$$typeof" in icon && !("type" in icon))) {
      return (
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
          }}
        >
          <Icon icon={icon as IconType} size="sm" />
        </span>
      );
    }
    return icon;
  };

  return (
    <AstryxAnimatedItem index={index}>
      <Card
        padding={0}
        className={cn("astryx-section-card", className)}
        style={{ overflow: "hidden" }}
      >
        {hasHeader ? (
          <>
            <div
              style={{
                paddingInline: "var(--spacing-5, 20px)",
                paddingBlock: "var(--spacing-4, 16px)",
              }}
            >
              <Stack
                direction="horizontal"
                vAlign="center"
                hAlign="between"
                gap={3}
                wrap="wrap"
              >
                <HStack gap={3} vAlign="center" style={{ minWidth: 0, flex: "1 1 auto" }}>
                  {renderIcon()}
                  <VStack gap={0.5} style={{ minWidth: 0 }}>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      {typeof title === "string" ? (
                        <Heading level={2} color="primary" style={{ fontSize: "var(--font-size-base, 14px)", fontWeight: "var(--font-weight-semibold, 600)", lineHeight: 1.35 }}>
                          {title}
                        </Heading>
                      ) : (
                        title
                      )}
                      {typeof badge === "string" ? (
                        <Badge variant="neutral" label={badge} />
                      ) : (
                        badge
                      )}
                    </HStack>
                    {subtitle ? (
                      typeof subtitle === "string" ? (
                        <Text type="supporting" color="secondary">
                          {subtitle}
                        </Text>
                      ) : (
                        subtitle
                      )
                    ) : null}
                  </VStack>
                </HStack>
                {actions ? (
                  <HStack gap={2} vAlign="center" wrap="wrap" style={{ flexShrink: 0 }}>
                    {actions}
                  </HStack>
                ) : null}
              </Stack>
            </div>
            <Divider />
          </>
        ) : null}
        <div
          style={
            bodyPad === 0
              ? undefined
              : {
                  padding: `var(--spacing-${String(bodyPad).replace(".", "_")}, ${bodyPad * 4}px)`,
                }
          }
        >
          {children}
        </div>
      </Card>
    </AstryxAnimatedItem>
  );
}

/**
 * Interactive Astryx KPI / stat card with smooth hover elevation, animated icon response,
 * tabular numbers, and semantic growth badge.
 */
export function AstryxStatCard({
  label,
  value,
  sub,
  icon,
  growth,
  variant = "default",
  compact = false,
  className,
  index = 0,
  onClick,
}: {
  label: string;
  value: string;
  sub?: string;
  icon?: IconType | ReactNode;
  growth?: number;
  variant?: "default" | "accent" | "danger" | "success" | "warning" | "muted";
  compact?: boolean;
  className?: string;
  index?: number;
  onClick?: () => void;
}) {
  const badgeVariant: BadgeVariant =
    growth !== undefined
      ? growth >= 0
        ? "success"
        : "error"
      : variant === "danger"
        ? "error"
        : variant === "success"
          ? "success"
          : variant === "warning"
            ? "warning"
            : "neutral";

  const iconColor =
    variant === "danger"
      ? "var(--color-text-error)"
      : variant === "success"
        ? "var(--color-text-success)"
        : variant === "warning"
          ? "var(--color-text-warning)"
          : "var(--color-text-secondary)";

  const subTextColor =
    variant === "danger"
      ? "var(--color-text-error)"
      : variant === "success"
        ? "var(--color-text-success)"
        : variant === "warning"
          ? "var(--color-text-warning)"
          : undefined;

  const cardVariant = variant === "muted" ? "muted" : "default";

  const renderedIcon =
    icon && (typeof icon === "function" || (typeof icon === "object" && icon !== null && !("type" in icon)))
      ? (
          <span
            className="astryx-card-icon"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 28,
              height: 28,
              borderRadius: "var(--radius-element, 8px)",
              backgroundColor: "var(--color-background-muted)",
              color: iconColor,
              flexShrink: 0,
            }}
          >
            <Icon icon={icon as IconType} size="sm" />
          </span>
        )
      : icon;

  return (
    <AstryxAnimatedItem index={index}>
      <Card
        variant={cardVariant}
        padding={compact ? 4 : 5}
        className={cn(
          "astryx-interactive-card",
          variant === "accent" && "astryx-spotlight-card",
          className,
        )}
        onClick={onClick}
        style={{
          height: "100%",
          cursor: onClick ? "pointer" : undefined,
          borderColor:
            variant === "danger"
              ? "var(--color-border-error)"
              : variant === "warning"
                ? "var(--color-border-warning)"
                : undefined,
        }}
      >
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center" gap={2}>
            <Text type="supporting" color="secondary" weight="medium">
              {label}
            </Text>
            {growth !== undefined ? (
              <Badge
                variant={badgeVariant}
                icon={
                  growth >= 0 ? (
                    <ArrowUp size={12} strokeWidth={2} />
                  ) : (
                    <ArrowDown size={12} strokeWidth={2} />
                  )
                }
                label={`${Math.abs(growth)}%`}
              />
            ) : (
              renderedIcon
            )}
          </HStack>

          <Text
            type="body"
            size={compact ? "xl" : "2xl"}
            weight="semibold"
            color="primary"
            hasTabularNumbers
            as="div"
            style={{ lineHeight: 1.1, letterSpacing: "-0.02em" }}
          >
            {value}
          </Text>

          {sub ? (
            <Text
              type="supporting"
              color="secondary"
              style={subTextColor ? { color: subTextColor } : undefined}
            >
              {sub}
            </Text>
          ) : null}
        </VStack>
      </Card>
    </AstryxAnimatedItem>
  );
}

/**
 * Filter / toolbar bar wrapped in an elevated Astryx Card with optimized spacing.
 */
export function AstryxFilterBar({
  children,
  className,
  index = 0,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
}) {
  return (
    <AstryxAnimatedItem index={index}>
      <Card
        padding={3}
        className={cn("astryx-section-card", className)}
      >
        {children}
      </Card>
    </AstryxAnimatedItem>
  );
}

/**
 * Map common status strings across admin pages to Astryx Badge + StatusDot variants.
 */
export function resolveAstryxStatusVariant(status: string | undefined | null): {
  badge: BadgeVariant;
  dot: StatusDotVariant;
  pulse: boolean;
} {
  const s = (status || "").toLowerCase().trim();
  if (
    ["delivered", "completed", "paid", "active", "approved", "published", "success", "succeeded", "healthy", "verified", "resolved", "in_stock", "stocked"].includes(s)
  ) {
    return { badge: "success", dot: "success", pulse: s === "active" || s === "live" };
  }
  if (
    ["pending", "processing", "shipped", "in_transit", "confirmed", "scheduled", "queued", "running", "partial", "low", "low_stock", "review", "draft"].includes(s)
  ) {
    return {
      badge: s === "shipped" || s === "confirmed" || s === "scheduled" || s === "running" ? "info" : "warning",
      dot: s === "shipped" || s === "confirmed" || s === "scheduled" || s === "running" ? "accent" : "warning",
      pulse: s === "running" || s === "processing",
    };
  }
  if (
    ["cancelled", "canceled", "failed", "refunded", "rejected", "expired", "error", "out_of_stock", "dead", "blocked", "disabled", "inactive", "declined", "overdue"].includes(s)
  ) {
    return { badge: "error", dot: "error", pulse: s === "failed" || s === "dead" };
  }
  return { badge: "neutral", dot: "neutral", pulse: false };
}

export function AstryxStatusBadge({
  status,
  label,
  showDot = false,
}: {
  status: string;
  label?: string;
  showDot?: boolean;
}) {
  const resolved = resolveAstryxStatusVariant(status);
  const display = label ?? status.replace(/_/g, " ");
  return (
    <Badge
      variant={resolved.badge}
      icon={
        showDot ? (
          <StatusDot
            variant={resolved.dot}
            label={display}
            isPulsing={resolved.pulse}
          />
        ) : undefined
      }
      label={
        <span style={{ textTransform: "capitalize" }}>{display}</span>
      }
    />
  );
}

/**
 * Staggered Astryx Skeleton page loader.
 */
export function AstryxLoadingPage({
  statCards = 4,
  rows = 6,
  showTabs = true,
}: {
  statCards?: number;
  rows?: number;
  showTabs?: boolean;
}) {
  return (
    <AstryxPageFrame gap={5}>
      <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
        <VStack gap={2}>
          <Skeleton width={240} height={28} radius={2} index={0} />
          <Skeleton width={340} height={16} radius={1} index={1} />
        </VStack>
        <Skeleton width={110} height={34} radius={2} index={2} />
      </HStack>

      {showTabs ? (
        <VStack gap={2}>
          <HStack gap={5}>
            <Skeleton width={88} height={20} radius={1} index={1} />
            <Skeleton width={116} height={20} radius={1} index={2} />
            <Skeleton width={108} height={20} radius={1} index={3} />
          </HStack>
          <Divider />
        </VStack>
      ) : null}

      {statCards > 0 ? (
        <Grid columns={{ minWidth: 220, max: statCards }} gap={4}>
          {Array.from({ length: statCards }).map((_, i) => (
            <Card key={i} padding={5}>
              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center">
                  <Skeleton width={96} height={14} radius={1} index={i} />
                  <Skeleton width={28} height={28} radius={2} index={i} />
                </HStack>
                <Skeleton width={132} height={28} radius={2} index={i + 1} />
                <Skeleton width={110} height={12} radius={1} index={i + 2} />
              </VStack>
            </Card>
          ))}
        </Grid>
      ) : null}

      <Card padding={0}>
        <div style={{ padding: "16px 20px" }}>
          <HStack hAlign="between" vAlign="center" gap={3}>
            <Skeleton width={220} height={32} radius={2} index={2} />
            <Skeleton width={100} height={32} radius={2} index={3} />
          </HStack>
        </div>
        <Divider />
        <VStack gap={0}>
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i}>
              <div style={{ padding: "14px 20px" }}>
                <HStack gap={4} vAlign="center">
                  <Skeleton width={38} height={38} radius={2} index={i} />
                  <VStack gap={1.5} style={{ flex: 1 }}>
                    <Skeleton width="38%" height={14} radius={1} index={i} />
                    <Skeleton width="24%" height={12} radius={1} index={i + 1} />
                  </VStack>
                  <Skeleton width={88} height={24} radius="rounded" index={i + 1} />
                </HStack>
              </div>
              {i < rows - 1 ? <Divider /> : null}
            </div>
          ))}
        </VStack>
      </Card>
    </AstryxPageFrame>
  );
}

/**
 * Clean empty state inside an Astryx Card.
 */
export function AstryxEmptyCard({
  title,
  description,
  icon,
  actions,
  isCompact = false,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  isCompact?: boolean;
}) {
  return (
    <Card padding={6} className="astryx-section-card">
      <EmptyState
        title={title}
        description={description}
        icon={icon}
        actions={actions}
        isCompact={isCompact}
      />
    </Card>
  );
}
