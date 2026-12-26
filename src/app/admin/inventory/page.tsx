"use client";

import { useState, lazy, Suspense } from "react";
import { Warehouse, History, FileText, Receipt } from "lucide-react";
import Link from "next/link";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
} from "@/components/admin/astryx";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { VStack } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";

const InventoryStockTab = lazy(() => import("./components/InventoryStockTab"));
const InventoryLedgerTab = lazy(
  () => import("./components/InventoryLedgerTab"),
);
const PurchaseInvoicesTab = lazy(
  () => import("./components/PurchaseInvoicesTab"),
);
const GstSummaryTab = lazy(() => import("./components/GstSummaryTab"));

const TABS = [
  {
    id: "stock",
    label: "Stock & Margin",
    icon: Warehouse,
    desc: "Stock, units sold, estimated revenue & gross margin per SKU",
  },
  {
    id: "ledger",
    label: "Movement Log",
    icon: History,
    desc: "Audit trail - sales, purchases, returns & adjustments",
  },
  {
    id: "purchase",
    label: "Purchase Bills",
    icon: FileText,
    desc: "Supplier tax invoices (CGST/SGST/IGST) - view, edit & void",
  },
  {
    id: "gst",
    label: "GST / GSTR-2",
    icon: Receipt,
    desc: "Input tax credit summary by supplier & month (purchase register)",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

function TabSkeleton() {
  return (
    <VStack gap={4}>
      <Grid columns={{ minWidth: 160, max: 5 }} gap={3}>
        {[...Array(5)].map((_, i) => (
          <Card key={i} padding={4}>
            <VStack gap={2}>
              <Skeleton width="60%" height={12} radius={1} index={i} />
              <Skeleton width="80%" height={20} radius={1} index={i + 1} />
            </VStack>
          </Card>
        ))}
      </Grid>
      <Card padding={4}>
        <Skeleton width="100%" height={360} radius={2} index={1} />
      </Card>
    </VStack>
  );
}

export default function InventoryPage() {
  const [tab, setTab] = useState<TabId>("stock");
  const activeTab = TABS.find((t) => t.id === tab);

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="Inventory"
        badge="Live"
        description="Stock, margin & GST purchase register. Operating costs (shipping, ads) are logged separately under Operating costs."
        actions={
          <Button
            label="Products"
            variant="secondary"
            as={Link}
            href="/admin/products"
            icon={<Icon icon={Warehouse as IconType} size="sm" />}
          />
        }
      />

      <AstryxAnimatedItem index={1}>
        <VStack gap={3}>
          <TabList
            value={tab}
            onChange={(val) => setTab(val as TabId)}
            role="tablist"
            hasDivider
            aria-label="Inventory sections"
          >
            {TABS.map(({ id, label, icon: TabIcon }) => (
              <Tab
                key={id}
                value={id}
                label={label}
                panelId={`inventory-panel-${id}`}
                icon={<Icon icon={TabIcon as IconType} size="sm" />}
              />
            ))}
          </TabList>

          {activeTab ? (
            <Text type="supporting" color="secondary">
              {activeTab.desc}
            </Text>
          ) : null}
        </VStack>
      </AstryxAnimatedItem>

      <Suspense fallback={<TabSkeleton />}>
        <div
          key={tab}
          id={`inventory-panel-${tab}`}
          role="tabpanel"
          className="astryx-panel-switch"
        >
          {tab === "stock" && <InventoryStockTab />}
          {tab === "ledger" && <InventoryLedgerTab />}
          {tab === "purchase" && <PurchaseInvoicesTab />}
          {tab === "gst" && <GstSummaryTab />}
        </div>
      </Suspense>
    </AstryxPageFrame>
  );
}
