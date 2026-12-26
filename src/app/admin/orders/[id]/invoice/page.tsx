"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { HStack, Stack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { adminApi } from "@/lib/api";
import { Order } from "@/types";
import OrderInvoiceDocument from "@/components/orders/OrderInvoiceDocument";
import { AstryxEmptyCard, AstryxLoadingPage, AstryxPageFrame } from "@/components/admin/astryx";

export default function AdminInvoicePage() {
  const params = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      try {
        const res = await adminApi.getOrderDetails(String(params.id));
        setOrder(res.data.order as Order);
      } finally {
        setIsLoading(false);
      }
    };
    run();
  }, [params.id]);

  if (isLoading) {
    return (
      <AstryxPageFrame>
        <Text type="body" color="secondary">
          Loading invoice…
        </Text>
        <AstryxLoadingPage statCards={0} rows={4} showTabs={false} />
      </AstryxPageFrame>
    );
  }

  if (!order) {
    return (
      <AstryxPageFrame>
        <AstryxEmptyCard title="Order not found." />
      </AstryxPageFrame>
    );
  }

  return (
    <div className="print:bg-white">
      <div
        className="print:hidden"
        style={{
          maxWidth: 852,
          marginInline: "auto",
          marginBottom: "var(--spacing-4, 16px)",
          paddingInline: "var(--spacing-4, 16px)",
          paddingTop: "var(--spacing-4, 16px)",
        }}
      >
        <Card padding={3} className="astryx-section-card">
          <Stack
            direction="horizontal"
            vAlign="center"
            hAlign="between"
            gap={3}
            wrap="wrap"
          >
            <HStack gap={3} vAlign="center" wrap="wrap">
              <Button
                label="Back to order"
                variant="secondary"
                size="sm"
                icon={<Icon icon={ArrowLeft as IconType} size="sm" />}
                href={`/admin/orders/${encodeURIComponent(order._id)}`}
                as={Link}
              />
              <Text type="body" color="secondary" weight="medium">
                Order invoice ·{" "}
                <Text
                  type="code"
                  color="primary"
                  weight="semibold"
                  as="span"
                >
                  {order.orderNumber}
                </Text>
              </Text>
            </HStack>
            <Button
              label="Print / Save PDF"
              variant="primary"
              size="sm"
              icon={<Icon icon={Printer as IconType} size="sm" />}
              onClick={() => window.print()}
            />
          </Stack>
        </Card>
      </div>
      <div className="bg-gray-100 p-4 sm:p-6 rounded-lg print:bg-white print:p-0">
        <OrderInvoiceDocument order={order} />
      </div>
    </div>
  );
}
