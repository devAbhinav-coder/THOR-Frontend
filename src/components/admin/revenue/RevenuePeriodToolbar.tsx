'use client';

import { Card } from '@astryxdesign/core/Card';
import { HStack, Stack } from '@astryxdesign/core/Layout';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Divider } from '@astryxdesign/core/Divider';
import { Text } from '@astryxdesign/core/Text';
import type { RevenuePeriod } from '@/lib/revenuePeriod';

const PERIODS: { id: RevenuePeriod; label: string; hint: string }[] = [
  { id: 'month', label: 'This month', hint: 'MTD in IST' },
  { id: 'year', label: 'Year', hint: 'Calendar year' },
  { id: 'lifetime', label: 'Lifetime', hint: 'All orders' },
];

export default function RevenuePeriodToolbar({
  period,
  year,
  years,
  onPeriodChange,
  onYearChange,
  periodLabel,
}: {
  period: RevenuePeriod;
  year: number;
  years: number[];
  onPeriodChange: (p: RevenuePeriod) => void;
  onYearChange: (y: number) => void;
  periodLabel?: string;
}) {
  return (
    <Card padding={3} className="astryx-section-card" style={{ flex: '1 1 auto' }}>
      <Stack
        direction="horizontal"
        hAlign="between"
        vAlign="center"
        gap={3}
        wrap="wrap"
      >
        <SegmentedControl
          value={period}
          onChange={(val) => onPeriodChange(val as RevenuePeriod)}
          label="Revenue period"
          size="sm"
        >
          {PERIODS.map((p) => (
            <SegmentedControlItem
              key={p.id}
              value={p.id}
              label={p.label}
            />
          ))}
        </SegmentedControl>

        <HStack gap={3} vAlign="center" wrap="wrap">
          {period === 'year' && (
            <HStack gap={2} vAlign="center">
              <Text type="supporting" color="secondary" weight="medium">
                Year
              </Text>
              <Selector
                label="Year"
                isLabelHidden
                size="sm"
                width={96}
                value={String(year)}
                onChange={(val) => onYearChange(Number(val))}
                options={years.map((y) => ({ value: String(y), label: String(y) }))}
              />
            </HStack>
          )}
          {periodLabel && (
            <HStack gap={3} vAlign="center">
              {period === 'year' && (
                <Divider orientation="vertical" style={{ height: 18 }} />
              )}
              <Text type="supporting" color="secondary">
                Showing:{' '}
                <strong
                  style={{
                    color: 'var(--color-text-primary)',
                    fontWeight: 'var(--font-weight-semibold, 600)',
                  }}
                >
                  {periodLabel}
                </strong>
              </Text>
            </HStack>
          )}
        </HStack>
      </Stack>
    </Card>
  );
}
