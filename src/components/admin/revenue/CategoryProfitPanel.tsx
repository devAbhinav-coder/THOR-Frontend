'use client';

import { HStack, VStack, Stack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { formatPrice } from '@/lib/utils';
import type { CategoryProfitRow } from '@/types';
import AdminPremiumBadge from '@/components/admin/AdminPremiumBadge';

export default function CategoryProfitPanel({ rows }: { rows: CategoryProfitRow[] }) {
  if (!rows.length) return null;

  const maxProfit = Math.max(...rows.map((r) => Math.abs(r.profit)), 1);

  return (
    <VStack gap={2}>
      {rows.map((cat) => {
        const pct = Math.max((Math.abs(cat.profit) / maxProfit) * 100, 4);
        const negative = cat.profit < 0;
        const isPremium = String(cat._id || '').toLowerCase() === 'premium';
        const displayName = isPremium ? 'Premium Edit' : cat._id;
        return (
          <div
            key={cat._id}
            className="astryx-row-interactive"
            style={{
              paddingInline: 'var(--spacing-3, 12px)',
              paddingBlock: 'var(--spacing-2, 8px)',
              borderRadius: 'var(--radius-element, 8px)',
            }}
          >
            <VStack gap={1.5}>
              <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2}>
                <HStack gap={1.5} vAlign="center" style={{ minWidth: 0 }}>
                  <Text
                    type="body"
                    weight="semibold"
                    color="primary"
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {displayName}
                  </Text>
                  {isPremium ? <AdminPremiumBadge compact /> : null}
                </HStack>
                <Text type="supporting" color="secondary" hasTabularNumbers style={{ flexShrink: 0 }}>
                  {cat.units} u
                </Text>
              </Stack>

              <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2} wrap="wrap">
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  Rev {formatPrice(cat.revenue)} · COGS {formatPrice(cat.cogs)}
                </Text>
                <Text
                  type="supporting"
                  weight="semibold"
                  hasTabularNumbers
                  style={{
                    color: negative
                      ? 'var(--color-text-error)'
                      : 'var(--color-text-success)',
                  }}
                >
                  {formatPrice(cat.profit)} ({cat.marginPercent}%)
                </Text>
              </Stack>

              <ProgressBar
                value={pct}
                max={100}
                label={`${displayName} profit`}
                isLabelHidden
                variant={negative ? 'error' : 'accent'}
              />
            </VStack>
          </div>
        );
      })}
    </VStack>
  );
}
