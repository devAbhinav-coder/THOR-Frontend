"use client";

import { Users, Tag, AlertCircle } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { formatPrice } from "@/lib/utils";
import type { DashboardAnalytics } from "@/types";
import { AstryxAnimatedItem } from "@/components/admin/astryx";

export default function BusinessPulseRow({
  overview,
}: {
  overview: DashboardAnalytics["overview"];
}) {
  const items = [
    {
      label: "Repeat customers",
      value: `${overview.repeatRate || 0}%`,
      sub: `${overview.repeatCustomers || 0} buyers returned`,
      icon: Users,
    },
    {
      label: "Coupon discounts",
      value: formatPrice(overview.couponDiscountTotal || 0),
      sub: `${overview.couponOrdersTotal || 0} orders used codes`,
      icon: Tag,
    },
    {
      label: "Cancellations",
      value: `${overview.cancellationRate || 0}%`,
      sub: `${overview.cancellationCount || 0} cancelled orders`,
      icon: AlertCircle,
    },
  ];

  return (
    <AstryxAnimatedItem index={4}>
      <Card padding={0} className="astryx-section-card" style={{ overflow: "hidden" }}>
        <div className="astryx-pulse-grid">
          {items.map((item) => (
            <div
              key={item.label}
              className="astryx-pulse-cell"
              style={{ padding: "var(--spacing-5, 20px)" }}
            >
              <HStack hAlign="between" vAlign="start" gap={4}>
                <VStack gap={1.5} style={{ minWidth: 0 }}>
                  <Text type="supporting" color="secondary" weight="medium">
                    {item.label}
                  </Text>
                  <Text
                    type="body"
                    size="2xl"
                    weight="semibold"
                    color="primary"
                    hasTabularNumbers
                    as="div"
                    style={{ lineHeight: 1.1, letterSpacing: "-0.015em" }}
                  >
                    {item.value}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {item.sub}
                  </Text>
                </VStack>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 30,
                    height: 30,
                    borderRadius: "var(--radius-element, 8px)",
                    backgroundColor: "var(--color-background-muted)",
                    color: "var(--color-text-secondary)",
                    flexShrink: 0,
                  }}
                >
                  <Icon icon={item.icon as IconType} size="sm" />
                </span>
              </HStack>
            </div>
          ))}
        </div>
      </Card>
    </AstryxAnimatedItem>
  );
}
