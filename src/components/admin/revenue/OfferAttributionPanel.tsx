'use client';

import { VStack, Stack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { Divider } from '@astryxdesign/core/Divider';
import { formatPrice } from '@/lib/utils';
import { AstryxSection } from '@/components/admin/astryx';
import { LeakCard } from '@/components/admin/revenue/LeakCard';
import type { RevenuePeriodSummary } from '@/lib/revenuePeriod';

type Props = {
  attribution?: RevenuePeriodSummary['offerAttribution'];
  periodLabel?: string;
  /** Fallback totals from period overview when attribution nested object is empty. */
  overview?: {
    saleDiscountTotal?: number;
    saleOrdersCount?: number;
    promotionDiscountTotal?: number;
    promotionOrdersCount?: number;
    couponDiscountTotal?: number;
    couponOrdersCount?: number;
  };
};

export default function OfferAttributionPanel({ attribution, periodLabel, overview }: Props) {
  if (!attribution && !overview) return null;

  const sales = {
    discountTotal: attribution?.sales.discountTotal ?? overview?.saleDiscountTotal ?? 0,
    ordersCount: attribution?.sales.ordersCount ?? overview?.saleOrdersCount ?? 0,
  };
  const promotions = {
    discountTotal: attribution?.promotions.discountTotal ?? overview?.promotionDiscountTotal ?? 0,
    ordersCount: attribution?.promotions.ordersCount ?? overview?.promotionOrdersCount ?? 0,
    top: attribution?.promotions.top ?? [],
  };
  const coupons = {
    discountTotal: attribution?.coupons.discountTotal ?? overview?.couponDiscountTotal ?? 0,
    ordersCount: attribution?.coupons.ordersCount ?? overview?.couponOrdersCount ?? 0,
    top: attribution?.coupons.top ?? [],
  };
  const popup = attribution?.popup ?? {
    impressions: 0,
    dismisses: 0,
    ctaClicks: 0,
    couponCopies: 0,
    byKind: [],
    ordersAfterPopup: 0,
    revenueAfterPopup: 0,
  };

  const totalCheckoutDiscount = promotions.discountTotal + coupons.discountTotal;

  return (
    <AstryxSection
      title={`All offers · sales · auto · coupons · popup · ${periodLabel ?? 'period'}`}
      subtitle={
        <Text type="supporting" color="secondary">
          <strong style={{ color: 'var(--color-text-primary)' }}>Sales</strong> = catalog price cut ·{' '}
          <strong style={{ color: 'var(--color-text-primary)' }}>Auto offers</strong> = cart promotions ·{' '}
          <strong style={{ color: 'var(--color-text-primary)' }}>Coupons</strong> = codes ·{' '}
          <strong style={{ color: 'var(--color-text-primary)' }}>Popup</strong> = visit modal funnel (separate from order discounts).
        </Text>
      }
      index={2}
    >
      <VStack gap={5}>
        <div className="astryx-grid-2">
          <LeakCard
            label="Sale savings (catalog)"
            value={formatPrice(sales.discountTotal)}
            sub={`${sales.ordersCount} orders on sale pricing`}
            tone="amber"
          />
          <LeakCard
            label="Auto offers"
            value={formatPrice(promotions.discountTotal)}
            sub={`${promotions.ordersCount} orders`}
            tone="red"
          />
          <LeakCard
            label="Coupon codes"
            value={formatPrice(coupons.discountTotal)}
            sub={`${coupons.ordersCount} orders`}
            tone="red"
          />
          <LeakCard
            label="Checkout discounts"
            value={formatPrice(totalCheckoutDiscount)}
            sub="Auto offers + coupons"
            tone="red"
          />
        </div>

        <Divider />

        <div className="astryx-grid-4">
          <LeakCard label="Popup opens" value={String(popup.impressions)} />
          <LeakCard label="Popup CTA clicks" value={String(popup.ctaClicks)} />
          <LeakCard
            label="Orders after popup"
            value={String(popup.ordersAfterPopup)}
            sub={popup.revenueAfterPopup > 0 ? formatPrice(popup.revenueAfterPopup) : undefined}
            tone="emerald"
          />
          <LeakCard label="Coupon copies" value={String(popup.couponCopies)} />
        </div>

        {(promotions.top.length > 0 || coupons.top.length > 0) && (
          <>
            <Divider />
            <div className="astryx-grid-2">
              {promotions.top.length > 0 ? (
                <VStack gap={2}>
                  <Text type="supporting" weight="semibold" color="primary">
                    Top auto offers
                  </Text>
                  <VStack gap={1.5}>
                    {promotions.top.map((row) => (
                      <div
                        key={row.id}
                        className="astryx-row-interactive"
                        style={{
                          paddingInline: 'var(--spacing-2, 8px)',
                          paddingBlock: 'var(--spacing-1_5, 6px)',
                          borderRadius: 'var(--radius-element, 8px)',
                        }}
                      >
                        <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2}>
                          <Text
                            type="supporting"
                            color="secondary"
                            style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                          >
                            {row.name}
                          </Text>
                          <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers style={{ flexShrink: 0 }}>
                            {formatPrice(row.discountTotal)}
                          </Text>
                        </Stack>
                      </div>
                    ))}
                  </VStack>
                </VStack>
              ) : null}

              {coupons.top.length > 0 ? (
                <VStack gap={2}>
                  <Text type="supporting" weight="semibold" color="primary">
                    Top coupon codes
                  </Text>
                  <VStack gap={1.5}>
                    {coupons.top.map((row) => (
                      <div
                        key={row.id}
                        className="astryx-row-interactive"
                        style={{
                          paddingInline: 'var(--spacing-2, 8px)',
                          paddingBlock: 'var(--spacing-1_5, 6px)',
                          borderRadius: 'var(--radius-element, 8px)',
                        }}
                      >
                        <Stack direction="horizontal" hAlign="between" vAlign="center" gap={2}>
                          <Text
                            type="code"
                            color="primary"
                            style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                          >
                            {row.code}
                          </Text>
                          <Text type="supporting" weight="semibold" color="primary" hasTabularNumbers style={{ flexShrink: 0 }}>
                            {formatPrice(row.discountTotal)}
                          </Text>
                        </Stack>
                      </div>
                    ))}
                  </VStack>
                </VStack>
              ) : null}
            </div>
          </>
        )}
      </VStack>
    </AstryxSection>
  );
}
