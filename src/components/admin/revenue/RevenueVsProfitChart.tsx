'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { Card } from '@astryxdesign/core/Card';
import { VStack, Stack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { Divider } from '@astryxdesign/core/Divider';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Center } from '@astryxdesign/core/Center';
import { formatPrice } from '@/lib/utils';
import { mergeMonthlyChartRows } from '@/lib/revenuePeriod';
import type { DashboardAnalytics } from '@/types';

function fmtAxis(v: number) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(0)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(0)}k`;
  return `₹${Math.round(v)}`;
}

type ChartRow = {
  name: string;
  grossRevenue: number;
  netRevenue: number;
  refunds: number;
  grossProfit: number;
  productRevenue: number;
  cogs: number;
  orders: number;
};

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload as ChartRow;
  if (!row) return null;

  return (
    <Card padding={3} elevation="low" style={{ minWidth: 210 }}>
      <VStack gap={2}>
        <Text type="supporting" weight="semibold" color="primary">
          {row.name}
        </Text>
        <Divider />
        <VStack gap={1}>
          <Stack direction="horizontal" hAlign="between" gap={4}>
            <Text type="supporting" color="secondary">Gross revenue</Text>
            <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers>
              {formatPrice(row.grossRevenue)}
            </Text>
          </Stack>
          <Stack direction="horizontal" hAlign="between" gap={4}>
            <Text type="supporting" style={{ color: 'var(--color-text-error)' }}>Refunds</Text>
            <Text type="supporting" weight="semibold" style={{ color: 'var(--color-text-error)' }} hasTabularNumbers>
              −{formatPrice(row.refunds)}
            </Text>
          </Stack>
          <Divider />
          <Stack direction="horizontal" hAlign="between" gap={4}>
            <Text type="supporting" weight="medium" color="primary">Net revenue</Text>
            <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers>
              {formatPrice(row.netRevenue)}
            </Text>
          </Stack>
          <Stack direction="horizontal" hAlign="between" gap={4}>
            <Text type="supporting" color="secondary">Product revenue</Text>
            <Text type="supporting" color="secondary" hasTabularNumbers>
              {formatPrice(row.productRevenue)}
            </Text>
          </Stack>
          <Stack direction="horizontal" hAlign="between" gap={4}>
            <Text type="supporting" color="secondary">COGS</Text>
            <Text type="supporting" color="secondary" hasTabularNumbers>
              {formatPrice(row.cogs)}
            </Text>
          </Stack>
          <Divider />
          <Stack direction="horizontal" hAlign="between" gap={4}>
            <Text type="supporting" weight="semibold" style={{ color: 'var(--color-text-success)' }}>
              Gross profit
            </Text>
            <Text type="supporting" weight="semibold" style={{ color: 'var(--color-text-success)' }} hasTabularNumbers>
              {formatPrice(row.grossProfit)}
            </Text>
          </Stack>
          <Text type="supporting" color="secondary">
            {row.orders} orders
          </Text>
        </VStack>
      </VStack>
    </Card>
  );
}

export default function RevenueVsProfitChart({
  revenueByMonth,
  profitByMonth,
  refundsByMonth,
  height = 340,
  chartTitle,
}: {
  revenueByMonth: DashboardAnalytics['revenueByMonth'];
  profitByMonth: DashboardAnalytics['profitByMonth'];
  refundsByMonth?: { _id: { year: number; month: number }; refunds: number }[];
  height?: number;
  chartTitle?: string;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const chartData = useMemo(
    () => mergeMonthlyChartRows(revenueByMonth, profitByMonth, refundsByMonth),
    [revenueByMonth, profitByMonth, refundsByMonth],
  );

  if (!mounted) {
    return <Skeleton width="100%" height={height} radius={2} />;
  }

  if (!chartData.length) {
    return (
      <Center
        style={{
          height,
          borderRadius: 'var(--radius-element, 8px)',
          border: '1px dashed var(--color-border-emphasized)',
          backgroundColor: 'var(--color-background-muted)',
        }}
      >
        <Text type="body" color="secondary">
          Not enough monthly data yet
        </Text>
      </Center>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      {chartTitle && (
        <Text type="supporting" color="secondary" style={{ marginBottom: 4 }}>
          {chartTitle}
        </Text>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="2 4" stroke="var(--color-border, #e4e4e7)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: 'var(--color-text-secondary, #71717a)', fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={fmtAxis}
            tick={{ fontSize: 11, fill: 'var(--color-text-secondary, #71717a)', fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(0,0,0,0.035)' }} />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            formatter={(value) => (
              <span style={{ color: 'var(--color-text-secondary)' }}>{value}</span>
            )}
          />
          <Bar
            dataKey="grossRevenue"
            name="Gross revenue"
            fill="#d4d4d8"
            radius={[3, 3, 0, 0]}
            maxBarSize={20}
            isAnimationActive={false}
          />
          <Bar
            dataKey="netRevenue"
            name="Net revenue"
            fill="#18181b"
            radius={[3, 3, 0, 0]}
            maxBarSize={20}
            isAnimationActive={false}
          />
          <Bar
            dataKey="productRevenue"
            name="Product revenue"
            fill="#a1a1aa"
            radius={[3, 3, 0, 0]}
            maxBarSize={16}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="grossProfit"
            name="Gross profit"
            stroke="#16a34a"
            strokeWidth={2}
            dot={{ r: 2.5, fill: '#16a34a', stroke: '#fff', strokeWidth: 1.5 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
