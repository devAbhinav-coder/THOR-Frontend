import { AstryxLoadingPage } from "@/components/admin/astryx";

export default function AdminOrdersLoading() {
  return (
    <div aria-busy aria-label="Loading orders">
      <AstryxLoadingPage statCards={4} rows={8} showTabs={false} />
    </div>
  );
}
