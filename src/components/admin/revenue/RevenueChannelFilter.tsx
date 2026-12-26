'use client';

import { Globe, Store, Building2, LayoutGrid } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import type { OrderChannelFilter } from '@/lib/orderChannel';

const CHANNELS: {
  id: OrderChannelFilter;
  label: string;
  hint: string;
  icon: typeof Globe;
}[] = [
  {
    id: 'all',
    label: 'All channels',
    hint: 'Website + offline POS + B2B',
    icon: LayoutGrid,
  },
  {
    id: 'online',
    label: 'Online',
    hint: 'Website checkout',
    icon: Globe,
  },
  {
    id: 'offline',
    label: 'Offline',
    hint: 'Stall & personal sales',
    icon: Store,
  },
  {
    id: 'b2b',
    label: 'B2B',
    hint: 'Wholesale orders',
    icon: Building2,
  },
];

export default function RevenueChannelFilter({
  channel,
  onChange,
  disabled,
}: {
  channel: OrderChannelFilter;
  onChange: (channel: OrderChannelFilter) => void;
  disabled?: boolean;
}) {
  return (
    <Card padding={3} className="astryx-section-card">
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <VStack gap={0.5}>
          <Text type="supporting" color="secondary" weight="semibold">
            Sales channel
          </Text>
        </VStack>
        <SegmentedControl
          value={channel}
          onChange={(val) => onChange(val as OrderChannelFilter)}
          label="Sales channel"
          size="sm"
          isDisabled={disabled}
        >
          {CHANNELS.map((item) => {
            const IconComp = item.icon;
            return (
              <SegmentedControlItem
                key={item.id}
                value={item.id}
                label={item.label}
                icon={<IconComp size={14} strokeWidth={1.75} />}
              />
            );
          })}
        </SegmentedControl>
      </HStack>
    </Card>
  );
}
