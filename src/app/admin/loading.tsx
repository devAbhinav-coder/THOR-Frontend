"use client";

import { AstryxLoadingPage } from "@/components/admin/astryx";

export default function AdminLoading() {
  return (
    <div aria-busy aria-label="Loading admin page">
      <AstryxLoadingPage statCards={4} rows={8} showTabs />
    </div>
  );
}
