"use client";

import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { AstryxPageFrame } from "@/components/admin/astryx";

export default function AdminOrderDetailLoading() {
  return (
    <div aria-busy aria-label="Loading order">
      <AstryxPageFrame gap={5}>
        <Card padding={4}>
          <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
            <HStack gap={3} vAlign="center">
              <Skeleton width={76} height={32} radius={2} index={0} />
              <VStack gap={1.5}>
                <HStack gap={2} vAlign="center">
                  <Skeleton width={170} height={26} radius={2} index={1} />
                  <Skeleton width={88} height={22} radius="rounded" index={2} />
                  <Skeleton width={72} height={22} radius="rounded" index={2} />
                </HStack>
                <Skeleton width={280} height={14} radius={1} index={3} />
              </VStack>
            </HStack>
            <HStack gap={2}>
              <Skeleton width={96} height={32} radius={2} index={1} />
              <Skeleton width={36} height={32} radius={2} index={2} />
              <Skeleton width={90} height={32} radius={2} index={2} />
              <Skeleton width={128} height={32} radius={2} index={3} />
            </HStack>
          </HStack>
        </Card>

        <div className="astryx-stats-strip-5" style={{ gap: "var(--spacing-3, 12px)" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} padding={4}>
              <VStack gap={2}>
                <HStack hAlign="between" vAlign="center">
                  <Skeleton width={72} height={12} radius={1} index={i} />
                  <Skeleton width={28} height={28} radius={2} index={i} />
                </HStack>
                <Skeleton width={104} height={20} radius={1} index={i + 1} />
                <Skeleton width={84} height={12} radius={1} index={i + 2} />
              </VStack>
            </Card>
          ))}
        </div>

        <div className="astryx-grid-asymmetric-2-1">
          <VStack gap={5}>
            <SkeletonSection rows={3} />
            <SkeletonSection rows={4} tall />
            <SkeletonSection rows={2} />
          </VStack>
          <VStack gap={5}>
            <SkeletonSection rows={3} />
            <SkeletonSection rows={4} />
            <SkeletonSection rows={2} />
            <SkeletonSection rows={2} />
          </VStack>
        </div>
      </AstryxPageFrame>
    </div>
  );
}

function SkeletonSection({ rows, tall }: { rows: number; tall?: boolean }) {
  return (
    <Card padding={0}>
      <div style={{ padding: "14px 20px" }}>
        <HStack gap={3} vAlign="center">
          <Skeleton width={28} height={28} radius={2} index={0} />
          <Skeleton width={140} height={16} radius={1} index={1} />
        </HStack>
      </div>
      <Divider />
      <div style={{ padding: 20 }}>
        <VStack gap={4}>
          {Array.from({ length: rows }).map((_, i) => (
            <HStack key={i} gap={4} vAlign="center">
              {tall ? <Skeleton width={60} height={72} radius={2} index={i} /> : null}
              <VStack gap={1.5} style={{ flex: 1 }}>
                <Skeleton width="72%" height={14} radius={1} index={i} />
                <Skeleton width="48%" height={12} radius={1} index={i + 1} />
                {tall ? <Skeleton width="32%" height={12} radius={1} index={i + 2} /> : null}
              </VStack>
            </HStack>
          ))}
        </VStack>
      </div>
    </Card>
  );
}
