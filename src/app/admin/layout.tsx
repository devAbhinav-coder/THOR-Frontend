"use client";

import "./admin-astryx.css";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Tag,
  Users,
  Star,
  LogOut,
  BarChart3,
  Bot,
  LayoutGrid,
  Layers,
  Store,
  Megaphone,
  FileText,
  CalendarDays,
  Mail,
  Crown,
  RotateCcw,
  Shield,
  KeyRound,
  IndianRupee,
  ExternalLink,
  HandIcon,
  Receipt,
  Building2,
  Warehouse,
  Percent,
  BadgePercent,
  Quote,
  Activity,
  Inbox,
  MessageCircle,
} from "lucide-react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { LinkProvider } from "@astryxdesign/core/Link";
import { AppShell } from "@astryxdesign/core/AppShell";
import {
  SideNav,
  SideNavHeading,
  SideNavSection,
  SideNavItem,
  SideNavCollapseButton,
  useSideNavCollapse,
} from "@astryxdesign/core/SideNav";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";
import { MobileNav, MobileNavToggle } from "@astryxdesign/core/MobileNav";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Center } from "@astryxdesign/core/Center";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { useAuthStore } from "@/store/useAuthStore";
import { loginUrlWithRedirect } from "@/lib/safeRedirect";
import NotificationBell from "@/components/layout/NotificationBell";
import BrowserNotificationPrompt from "@/components/layout/BrowserNotificationPrompt";
import {
  canAccessAdminHref,
  defaultAdminHomeHref,
  isAdminPanelUser,
} from "@/lib/adminAccess";

/** If persist never calls onRehydrateStorage (edge case), unblock admin shell */
function useAuthHydrationFallback() {
  useEffect(() => {
    const t = window.setTimeout(() => {
      const s = useAuthStore.getState();
      if (!s._hasHydrated) useAuthStore.setState({ _hasHydrated: true });
    }, 2000);
    return () => clearTimeout(t);
  }, []);
}

type NavItem = { label: string; href: string; icon: LucideIcon };
type NavSection = { title: string; items: NavItem[] };

/** Grouped nav - easier scanning for owners (sell / grow / manage). */
const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
      { label: "Business assistant", href: "/admin/ai", icon: Bot },
      { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
      { label: "Revenue", href: "/admin/revenue", icon: IndianRupee },
      { label: "Operating costs", href: "/admin/expenses", icon: Receipt },
    ],
  },
  {
    title: "Catalog",
    items: [
      { label: "Categories", href: "/admin/categories", icon: LayoutGrid },
      { label: "Subcategories", href: "/admin/subcategories", icon: Layers },
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Inventory", href: "/admin/inventory", icon: Warehouse },
      { label: "Premium", href: "/admin/premium", icon: Crown },
      { label: "Storefront", href: "/admin/storefront", icon: Store },
    ],
  },
  {
    title: "Sales",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
      { label: "Offline order", href: "/admin/orders/offline", icon: HandIcon },
      { label: "B2B order", href: "/admin/orders/b2b", icon: Building2 },
      { label: "GST invoices", href: "/admin/invoices", icon: Receipt },
      { label: "Returns", href: "/admin/returns", icon: RotateCcw },
      { label: "Coupons", href: "/admin/coupons", icon: Tag },
      { label: "Auto offers", href: "/admin/promotions", icon: BadgePercent },
      { label: "Sale", href: "/admin/sales", icon: Percent },
    ],
  },
  {
    title: "Marketing & content",
    items: [
      { label: "Customer stories", href: "/admin/testimonials", icon: Quote },
      { label: "Email campaigns", href: "/admin/emails", icon: Megaphone },
      { label: "WhatsApp", href: "/admin/whatsapp", icon: MessageCircle },
      { label: "Journal subscribers", href: "/admin/newsletter", icon: Mail },
      { label: "Blogs", href: "/admin/blogs", icon: FileText },
      {
        label: "Blog calendar",
        href: "/admin/blogs/calendar",
        icon: CalendarDays,
      },
    ],
  },
  {
    title: "Customers & trust",
    items: [
      { label: "Users", href: "/admin/users", icon: Users },
      { label: "Product reviews", href: "/admin/reviews", icon: Star },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Security audit", href: "/admin/security/audit", icon: Shield },
      { label: "Admin 2FA", href: "/admin/security/2fa", icon: KeyRound },
      { label: "Background jobs", href: "/admin/system/jobs", icon: Activity },
      { label: "Outbox DLQ", href: "/admin/system/outbox", icon: Inbox },
    ],
  },
];

function navLinkActive(pathname: string, href: string) {
  const p =
    pathname.endsWith("/") && pathname.length > 1
      ? pathname.slice(0, -1)
      : pathname;
  if (href === "/admin") return p === "/admin";
  return p === href || p.startsWith(`${href}/`);
}

/** Customer-facing site (/) - not admin Storefront settings */
const SHOP_SITE_CTA = "View storefront";

function AdminBrandLogo({ size = 28 }: { size?: number }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "var(--radius-element, 8px)",
        border: "1px solid var(--color-border)",
        backgroundColor: "var(--color-background-card)",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <Image
        src="/logoNew.png"
        alt="The House of Rani"
        width={size - 2}
        height={size - 2}
        style={{ width: size - 4, height: size - 4, objectFit: "contain" }}
      />
    </span>
  );
}

function AdminSidebarFooter({
  name,
  email,
  avatar,
  onLogout,
  isMobile = false,
}: {
  name?: string;
  email?: string;
  avatar?: string;
  onLogout: () => void;
  isMobile?: boolean;
}) {
  const collapse = useSideNavCollapse();
  const isCollapsed = !isMobile && (collapse?.isCollapsed ?? false);

  if (isCollapsed) {
    return (
      <VStack
        gap={2}
        align="center"
        style={{
          padding: "10px 6px 12px",
          width: "100%",
        }}
      >
        <Avatar name={name || "Admin"} src={avatar} size="sm" shape="rounded" />
        <Button
          label="Sign out"
          variant="ghost"
          size="sm"
          isIconOnly
          tooltip="Sign out"
          icon={<Icon icon={LogOut as IconType} size="sm" />}
          onClick={onLogout}
        />
        <SideNavCollapseButton />
      </VStack>
    );
  }

  return (
    <VStack
      gap={2}
      style={{
        padding: "12px 12px 14px",
        width: "100%",
      }}
    >
      <HStack gap={2} vAlign="center" style={{ minWidth: 0, width: "100%" }}>
        <Avatar name={name || "Admin"} src={avatar} size="sm" shape="rounded" />
        <VStack gap={0} style={{ minWidth: 0, flex: 1 }}>
          <Text type="label" weight="semibold" maxLines={1}>
            {name}
          </Text>
          <Text type="supporting" color="secondary" maxLines={1}>
            {email}
          </Text>
        </VStack>
      </HStack>
      <HStack gap={1} vAlign="center" hAlign="between" style={{ width: "100%" }}>
        <Button
          label="Sign out"
          variant="ghost"
          size="sm"
          icon={<Icon icon={LogOut as IconType} size="sm" />}
          onClick={onLogout}
          style={{ flex: 1, justifyContent: "flex-start" }}
        />
        {!isMobile ? <SideNavCollapseButton /> : null}
      </HStack>
    </VStack>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, logout, _hasHydrated } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  useAuthHydrationFallback();

  useEffect(() => {
    const el = mainRef.current;
    if (el) {
      const scrollable = el.closest('[data-astryx-scroll], [role="main"]') ?? el.parentElement;
      if (scrollable) scrollable.scrollTop = 0;
    }
    setIsMobileNavOpen(false);
  }, [pathname]);

  const visibleNavSections = useMemo(() => {
    if (!user || user.role === "admin") return navSections;
    return navSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) =>
          canAccessAdminHref(user, item.href),
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [user]);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated || !isAdminPanelUser(user)) {
      router.push(loginUrlWithRedirect("/admin"));
      return;
    }
    if (user?.role === "admin") return;
    if (!canAccessAdminHref(user, pathname)) {
      router.replace(defaultAdminHomeHref(user));
    }
  }, [isAuthenticated, user, router, _hasHydrated, pathname]);

  if (!_hasHydrated) {
    return (
      <Theme theme={neutralTheme} mode="light">
        <Center minHeight="100dvh">
          <VStack gap={3} align="center">
            <Spinner size="md" label="Loading admin…" />
            <Text type="supporting" color="secondary">
              Loading admin…
            </Text>
          </VStack>
        </Center>
      </Theme>
    );
  }

  if (!isAuthenticated || !isAdminPanelUser(user)) return null;

  const renderNavSections = (onNavigate?: () => void) =>
    visibleNavSections.map((section) => (
      <SideNavSection key={section.title} title={section.title}>
        {section.items.map((item) => {
          const active = navLinkActive(pathname, item.href);
          return (
            <SideNavItem
              key={item.href}
              label={item.label}
              href={item.href}
              icon={<Icon icon={item.icon as IconType} size="sm" />}
              isSelected={active}
              onClick={onNavigate}
              endContent={
                active ? (
                  <StatusDot
                    variant="neutral"
                    label="Current page"
                    isPulsing
                  />
                ) : undefined
              }
            />
          );
        })}
      </SideNavSection>
    ));

  const viewStorefrontButton = (onClick?: () => void) => (
    <Button
      label={SHOP_SITE_CTA}
      href="/"
      variant="secondary"
      size="sm"
      width="100%"
      icon={<Icon icon={Store as IconType} size="sm" />}
      endContent={<Icon icon={ExternalLink as IconType} size="xsm" />}
      onClick={onClick}
    />
  );

  const desktopSideNav = (
    <SideNav
      className="astryx-admin-sidenav"
      collapsible={{ hasButton: false }}
      resizable={{
        defaultWidth: 256,
        minWidth: 220,
        maxWidth: 340,
        autoSaveId: "rani-admin-sidenav",
      }}
      header={
        <SideNavHeading
          icon={<AdminBrandLogo size={30} />}
          heading="House of Rani"
          subheading="Admin console"
          headingHref="/admin"
          headerEndContent={
            <NotificationBell variant="admin-sidebar" align="right" />
          }
        />
      }
      topContent={
        <div style={{ paddingInline: 12, paddingTop: 2, paddingBottom: 4 }}>
          {viewStorefrontButton()}
        </div>
      }
      footer={
        <AdminSidebarFooter
          name={user?.name}
          email={user?.email}
          avatar={user?.avatar}
          onLogout={logout}
        />
      }
    >
      {renderNavSections()}
    </SideNav>
  );

  const mobileTopNav = (
    <TopNav
      label="Admin navigation"
      heading={
        <TopNavHeading
          logo={<AdminBrandLogo size={28} />}
          heading="Rani Admin"
          headingHref="/admin"
        />
      }
      endContent={
        <HStack gap={2} vAlign="center">
          <Button
            label={SHOP_SITE_CTA}
            href="/"
            variant="secondary"
            size="sm"
            isIconOnly
            tooltip={SHOP_SITE_CTA}
            icon={<Icon icon={Store as IconType} size="sm" />}
          />
          <NotificationBell variant="admin-mobile" />
          <MobileNavToggle />
        </HStack>
      }
    />
  );

  const mobileNavDrawer = (
    <MobileNav
      isOpen={isMobileNavOpen}
      onOpenChange={setIsMobileNavOpen}
      header="Menu"
      label="Admin navigation menu"
      width={296}
      side="end"
    >
      <div className="astryx-mobile-nav-shell">
        <div className="astryx-mobile-nav-top">
          {viewStorefrontButton(() => setIsMobileNavOpen(false))}
        </div>
        <div
          className="astryx-mobile-nav-scroll astryx-nav-scroll"
          data-lenis-prevent
        >
          {renderNavSections(() => setIsMobileNavOpen(false))}
        </div>
        <div className="astryx-mobile-nav-footer">
          <AdminSidebarFooter
            name={user?.name}
            email={user?.email}
            avatar={user?.avatar}
            onLogout={logout}
            isMobile
          />
        </div>
      </div>
    </MobileNav>
  );

  return (
    <Theme theme={neutralTheme} mode="light">
      <LinkProvider component={Link}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100dvh",
            overflow: "hidden",
          }}
        >
          <div style={{ flexShrink: 0 }}>
            <BrowserNotificationPrompt />
          </div>
          <div style={{ flex: "1 1 auto", minHeight: 0, overflow: "hidden" }}>
            <AppShell
            variant="elevated"
            height="fill"
            contentPadding={0}
            sideNav={desktopSideNav}
            topNav={
              <div className="lg:hidden">{mobileTopNav}</div>
            }
            mobileNav={{
              isOpen: isMobileNavOpen,
              onOpenChange: setIsMobileNavOpen,
              breakpoint: "lg",
              hasToggle: false,
              content: mobileNavDrawer,
            }}
          >
            <div
              ref={mainRef}
              data-lenis-prevent
              style={{
                height: "100%",
                overflowY: "auto",
                overflowX: "hidden",
              }}
            >
              {children}
            </div>
            </AppShell>
          </div>
        </div>
      </LinkProvider>
    </Theme>
  );
}
