"use client";

import { VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { formatPrice } from "@/lib/utils";
import { AstryxSection } from "@/components/admin/astryx";
import { LeakCard } from "@/components/admin/revenue/LeakCard";
import type { FinancialSnapshot } from "@/lib/revenueMetrics";

type PopupStats = {
  impressions: number;
  ctaClicks: number;
  ordersAfterPopup: number;
  revenueAfterPopup: number;
};

type Props = {
  fin: FinancialSnapshot;
  popup?: PopupStats;
  periodLabel?: string;
};

/** Compact offer breakdown for Financial Overview - all 3 systems + popup funnel. */
export default function OfferImpactSummary({ fin, popup, periodLabel }: Props) {
  const hasAny =
    fin.saleDiscounts > 0 ||
    fin.promotionDiscounts > 0 ||
    fin.couponDiscounts > 0 ||
    (popup?.impressions ?? 0) > 0;

  return (
    <AstryxSection
      title="Offer impact - sales · auto · coupons · popup"
      subtitle={`${periodLabel ?? "Selected period"} - all merchandising systems, not popup alone. Sale savings are already in product line prices; auto offers & coupons reduce checkout total.`}
      index={1}
    >
      <VStack gap={4}>
        <div className="astryx-grid-4">
          <LeakCard
            label="Admin sales"
            value={formatPrice(fin.saleDiscounts)}
            sub="Catalog price cut (in line prices)"
            tone="amber"
          />
          <LeakCard
            label="Auto offers"
            value={formatPrice(fin.promotionDiscounts)}
            sub="Cart promotions (no code)"
            tone="red"
          />
          <LeakCard
            label="Coupon codes"
            value={formatPrice(fin.couponDiscounts)}
            sub="Checkout code discount"
            tone="red"
          />
          <LeakCard
            label="Popup opens"
            value={String(popup?.impressions ?? 0)}
            sub={
              (popup?.ordersAfterPopup ?? 0) > 0
                ? `${popup!.ordersAfterPopup} orders · ${formatPrice(popup!.revenueAfterPopup)}`
                : "Visit modal impressions"
            }
          />
        </div>

        {!hasAny ? (
          <>
            <Divider />
            <Text type="supporting" color="secondary">
              No offer data yet for this period. Place a test order with a sale, auto offer, or coupon - new orders store the full breakdown.
            </Text>
          </>
        ) : null}
      </VStack>
    </AstryxSection>
  );
}
