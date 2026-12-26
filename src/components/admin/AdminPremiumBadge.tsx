import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Compact badge for Premium Edit SKUs across admin tables. */
export default function AdminPremiumBadge({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-brand-200/80 bg-brand-50 font-medium text-brand-800",
        compact ? "px-1.5 py-0.5 text-xs" : "px-2 py-0.5 text-xs",
        className,
      )}
    >
      <Crown className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={1.5} aria-hidden />
      {compact ? "Premium" : "Premium Edit"}
    </span>
  );
}

export function isAdminPremiumProduct(p: {
  isPremium?: boolean;
  category?: string;
}): boolean {
  return (
    p.isPremium === true ||
    String(p.category || "").trim().toLowerCase() === "premium"
  );
}
