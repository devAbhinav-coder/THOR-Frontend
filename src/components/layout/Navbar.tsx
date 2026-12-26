"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Heart,
  User,
  Menu,
  X,
  Search,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  Shield,
  Package,
  Home,
  Store,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useWishlistQuery } from "@/hooks/useWishlistQuery";
import { navigationApi } from "@/lib/api";
import { MegaMenuCategory } from "@/types";
import { cn } from "@/lib/utils";
import { clearBuyNowSession } from "@/lib/buyNowCheckoutSession";
import { isShopCatalogCategory } from "@/lib/categoryFilters";
import { buildShopCategoryHref } from "@/lib/shopCategorySeo";
import { queryKeys } from "@/lib/queryKeys";
import NotificationBell from "@/components/layout/NotificationBell";
import BagIcon from "@/components/icons/BagIcon";
import ProfileAvatarImg from "@/components/shared/ProfileAvatarImg";
import dynamic from "next/dynamic";
import BrowserNotificationPrompt from "@/components/layout/BrowserNotificationPrompt";
import HomeScrollSideDock from "@/components/layout/HomeScrollSideDock";
import { defaultAdminHomeHref, isAdminPanelUser } from "@/lib/adminAccess";

const NavProfileDropdown = dynamic(
  () => import("@/components/layout/NavProfileDropdown"),
  { ssr: false },
);
const MegaMenu = dynamic(() => import("@/components/layout/MegaMenu"));
const MobileMegaMenu = dynamic(
  () => import("@/components/layout/MobileMegaMenu"),
);
const StoreSearchAutocomplete = dynamic(
  () => import("@/components/search/StoreSearchAutocomplete"),
);
const VoiceSearchOverlay = dynamic(
  () => import("@/components/search/VoiceSearchOverlay"),
  { ssr: false },
);
import {
  useStoreNavActive,
  type StoreNavActive,
} from "@/hooks/useStoreNavActive";
import { useAuthModal } from "@/hooks/useAuthModal";
import { useNavDropdown } from "@/hooks/useNavDropdown";
import { useMobileNavAutoHide } from "@/hooks/useMobileNavAutoHide";
import { subscribeWindowScroll } from "@/lib/windowScrollBus";
import {
  isHomeImmersiveNavPath,
  isPremiumCollectionPath,
  isPremiumProductDetailPath,
  isStoreProductDetailPath,
  isStoreShopListingPath,
} from "@/lib/storeRoutes";
import {
  mobileTabClass,
  mobileTabIconClass,
  navAvatarButton,
  navAvatarRing,
  navBadgeCount,
  navIconButton,
  navLinkClass,
  navSearchInputClass,
  navMobileFlowSpacerClass,
  navShellClass,
  navStickyShellClass,
  navCommerceIconClass,
  navUserMenuShellClass,
} from "@/lib/navbarStyles";

type MobileBottomItem = {
  id: string;
  label: string;
  Icon: LucideIcon;
  href: string;
  activeKey: keyof StoreNavActive;
  showCartBadge?: boolean;
};

type NavbarProps = {
  /** SSR snapshot for shop dropdown + mobile drawer categories. */
  initialNavCategories?: MegaMenuCategory[];
};

export default function Navbar({ initialNavCategories = [] }: NavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isNavHovered, setIsNavHovered] = useState(false);
  const [isNavTouchActive, setIsNavTouchActive] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const shopMenu = useNavDropdown();
  const userMenu = useNavDropdown();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const {
    user,
    isAuthenticated,
    isLoading,
    hasSessionChecked,
    _hasHydrated,
    logout,
    fetchUser,
  } = useAuthStore();
  const { itemCount } = useCartStore();
  const storeWishlistCount = useWishlistStore((s) => s.wishlistCount);
  const { data: wishlistProducts = [] } = useWishlistQuery();
  const wishlistCount =
    storeWishlistCount > 0 ? storeWishlistCount : wishlistProducts.length;

  const { data: categoriesData } = useQuery({
    queryKey: queryKeys.megaMenu,
    queryFn: async () => {
      const body = await navigationApi.getMegaMenu();
      return (body.data.categories || []) as unknown as MegaMenuCategory[];
    },
    initialData:
      initialNavCategories.length > 0 ? initialNavCategories : undefined,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: initialNavCategories.length > 0 ? false : undefined,
  });
  const navCategories = useMemo(() => {
    const pickShopCategories = (cats: MegaMenuCategory[]) =>
      cats.filter(isShopCatalogCategory).slice(0, 7);
    const live = categoriesData ?? [];
    if (live.length > 0) return pickShopCategories(live);
    return pickShopCategories(initialNavCategories);
  }, [categoriesData, initialNavCategories]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      navCategories.forEach((cat) => {
        router.prefetch(buildShopCategoryHref(cat));
      });
    }, 250);
    return () => window.clearTimeout(id);
  }, [navCategories, router]);

  useEffect(() => {
    const on = 28;
    const off = 10;

    return subscribeWindowScroll(({ y }) => {
      setIsScrolled((prev) => {
        if (y <= off) return false;
        if (y >= on) return true;
        return prev;
      });
    });
  }, []);

  /** At page top: immersive bar stays clear until hover/tap (like desktop leave). */
  useEffect(() => {
    if (isScrolled) return;
    setIsNavHovered(false);
    setIsNavTouchActive(false);
  }, [isScrolled, pathname]);

  useEffect(() => {
    setIsMenuOpen(false);
    shopMenu.close();
    userMenu.close();
    if (isStoreProductDetailPath(pathname)) {
      setIsSearchOpen(false);
    }
  }, [pathname, shopMenu.close, userMenu.close]);

  /** Refresh profile when account menu opens */
  useEffect(() => {
    if (!userMenu.isOpen || !isAuthenticated) return;
    void fetchUser();
  }, [userMenu.isOpen, isAuthenticated, fetchUser]);

  useEffect(() => {
    if (!isMenuOpen || !isAuthenticated) return;
    void fetchUser();
  }, [isMenuOpen, isAuthenticated, fetchUser]);

  const urlSearchForNav = useMemo(() => {
    if (pathname.startsWith("/shop") || pathname.startsWith("/premium")) {
      return (searchParams.get("search") || "").slice(0, 30);
    }
    return "";
  }, [pathname, searchParams]);

  const handleLogout = useCallback(async () => {
    await logout();
    userMenu.close();
  }, [logout, userMenu.close]);

  const focusStoreSearch = useCallback(() => {
    if (typeof document === "undefined") return;
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    if (isDesktop) {
      document
        .querySelector<HTMLInputElement>(
          '[data-navbar-search-input][data-navbar-search-instance="desktop"]',
        )
        ?.focus({ preventScroll: true });
      return;
    }
    setIsSearchOpen(true);
    queueMicrotask(() => {
      document
        .querySelector<HTMLInputElement>(
          '#mobile-search-panel [data-navbar-search-input][data-navbar-search-instance="mobile"]',
        )
        ?.focus({ preventScroll: true });
    });
  }, []);

  const openMobileSearch = useCallback(() => {
    setIsSearchOpen(true);
    queueMicrotask(() => {
      document
        .querySelector<HTMLInputElement>(
          '#mobile-search-panel [data-navbar-search-input][data-navbar-search-instance="mobile"]',
        )
        ?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const t = e.target as HTMLElement | null;
        if (t?.closest?.("input, textarea, select, [contenteditable=true]")) {
          if (!t.closest("[data-navbar-search]")) return;
        }
        e.preventDefault();
        focusStoreSearch();
      }
      if (e.key === "Escape" && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSearchOpen, focusStoreSearch]);

  // Keep showing logged-in UI while cookie session revalidates (rotate/reload
  // used to flash guest chrome because hasSessionChecked resets to false).
  const isAuthedStable = _hasHydrated && isAuthenticated;
  const authModal = useAuthModal();
  const { href: authHref, open: openAuth } = authModal;

  const navActive = useStoreNavActive();

  const isCheckoutFlow =
    pathname === "/cart" || pathname.startsWith("/checkout");
  const isProductDetailPage = isStoreProductDetailPath(pathname);
  const isPremiumProductPage = isPremiumProductDetailPath(pathname);
  const isPremiumCollectionPage = isPremiumCollectionPath(pathname);
  const isShopListingPage = isStoreShopListingPath(pathname);
  const isHomeImmersiveNav = isHomeImmersiveNavPath(pathname);
  /** Shop listing only: search stays open. PDP uses the navbar search icon instead. */
  const persistMobileSearch = isShopListingPage;
  /** Shop listing + shop/premium PDP: cart/wishlist top-right (no bottom tab bar). */
  const showCommerceMobileShell =
    isProductDetailPage || isPremiumProductPage || isShopListingPage;
  /** Store pages (except checkout): hide/show on mobile + desktop. Home reveals only at top. */
  const navAutoHideAllViewports = !isCheckoutFlow;
  const navHeroOverlap = isHomeImmersiveNav;
  const navAutoHideEnabled =
    !isCheckoutFlow && !isMenuOpen && !isSearchOpen;
  const navChromeVisible = useMobileNavAutoHide({
    enabled: navAutoHideEnabled,
    allViewports: navAutoHideAllViewports,
    revealOnlyAtTop: isHomeImmersiveNav,
    topReveal: isHomeImmersiveNav ? 40 : 80,
    hideThreshold: 18,
    revealThreshold: 14,
    cooldownMs: 280,
  });

  const navChromeRevealed =
    !isHomeImmersiveNav ||
    isCheckoutFlow ||
    isNavHovered ||
    isNavTouchActive ||
    shopMenu.isOpen ||
    userMenu.isOpen ||
    isMenuOpen ||
    isSearchOpen ||
    persistMobileSearch;

  const navShellVariant =
    isCheckoutFlow || !isHomeImmersiveNav ? "solid" : "immersive";

  const showHomeScrollSideDock =
    isHomeImmersiveNav &&
    navAutoHideEnabled &&
    !navChromeVisible &&
    !isMenuOpen &&
    !isSearchOpen &&
    !shopMenu.isOpen &&
    !userMenu.isOpen;

  useEffect(() => {
    const root = document.documentElement;
    const syncOffset = () => {
      const mobile = window.matchMedia("(max-width: 1023px)").matches;
      const navHidden =
        navAutoHideEnabled &&
        !navChromeVisible &&
        (navAutoHideAllViewports || mobile);
      root.style.setProperty(
        "--store-sticky-nav-offset",
        navHidden ? "0px" : "4.25rem",
      );
    };
    syncOffset();
    const mq = window.matchMedia("(max-width: 1023px)");
    mq.addEventListener("change", syncOffset);
    return () => mq.removeEventListener("change", syncOffset);
  }, [navAutoHideEnabled, navAutoHideAllViewports, navChromeVisible]);
  const showMobileBottomNav =
    !isCheckoutFlow &&
    !isProductDetailPage &&
    !isPremiumProductPage &&
    !isShopListingPage;

  const handleWishlistPress = useCallback(() => {
    if (isAuthedStable) {
      router.push("/wishlist");
      return;
    }
    openAuth("login", "/wishlist");
  }, [isAuthedStable, router, openAuth]);

  const mobileBottomNavItems: MobileBottomItem[] = useMemo(
    () => [
      { id: "home", label: "Home", Icon: Home, href: "/", activeKey: "home" },
      {
        id: "shop",
        label: "Shop",
        Icon: Store,
        href: "/shop",
        activeKey: "shop",
      },
      {
        id: "premium",
        label: "Premium",
        Icon: Sparkles,
        href: "/premium",
        activeKey: "premium",
      },
      {
        id: "cart",
        label: "Cart",
        Icon: BagIcon as LucideIcon,
        href: "/cart",
        activeKey: "cart",
        showCartBadge: true,
      },
      {
        id: "account",
        label: "Account",
        Icon: User,
        href: isAuthedStable ? "/dashboard" : authHref("login"),
        activeKey: "userHub",
      },
    ],
    [isAuthedStable, authHref],
  );

  return (
    <>
      <div
        className={navMobileFlowSpacerClass(
          navAutoHideEnabled,
          navAutoHideAllViewports,
          navHeroOverlap,
          navChromeVisible,
        )}
        aria-hidden='true'
      />
      <div
        className={navStickyShellClass(
          navChromeVisible,
          navAutoHideEnabled,
          navAutoHideAllViewports,
        )}
        data-store-sticky-nav
      >
        <BrowserNotificationPrompt />
        <header
          className={navShellClass({
            variant: navShellVariant,
            revealed: navChromeRevealed,
            elevated: isScrolled,
          })}
          onMouseEnter={() => {
            if (isHomeImmersiveNav && !isCheckoutFlow) setIsNavHovered(true);
          }}
          onMouseLeave={() => {
            setIsNavHovered(false);
            if (!isScrolled) setIsNavTouchActive(false);
          }}
          onTouchStart={() => {
            if (isHomeImmersiveNav && !isCheckoutFlow) setIsNavTouchActive(true);
          }}
          onTouchEnd={() => {
            window.setTimeout(() => setIsNavTouchActive(false), 450);
          }}
          onTouchCancel={() => setIsNavTouchActive(false)}
        >
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative'>
            <div
              className={cn(
                "flex items-center justify-between gap-3",
                isCheckoutFlow ? "h-12 lg:h-[4.25rem]" : "h-[4.25rem]",
              )}
            >
              <div className='flex items-center gap-1 sm:gap-2 lg:gap-0'>
                <button
                  type='button'
                  onClick={() => setIsMenuOpen((o) => !o)}
                  className={cn(
                    navIconButton,
                    "lg:hidden -ml-1",
                    isCheckoutFlow && "hidden",
                  )}
                  aria-label={
                    isMenuOpen ?
                      "Close navigation menu"
                    : "Open navigation menu"
                  }
                  aria-expanded={isMenuOpen}
                  aria-controls='mobile-nav-drawer'
                >
                  <Menu
                    className='h-6 w-6'
                    strokeWidth={1.5}
                    aria-hidden='true'
                  />
                </button>
                {/* Logo - left on mobile, desktop flow */}
                {isCheckoutFlow && (
                  <button
                    type='button'
                    onClick={() => {
                      if (pathname.startsWith("/checkout")) {
                        setShowExitConfirm(true);
                      } else {
                        router.back();
                      }
                    }}
                    className='lg:hidden flex items-center gap-1.5 text-white/80 hover:text-white transition -ml-2 p-2'
                  >
                    <ChevronDown className='w-5 h-5 rotate-90' />
                    <span className='text-[11px] font-semibold uppercase tracking-wider'>
                      Back
                    </span>
                  </button>
                )}
                <Link
                  href='/'
                  className={cn(
                    "flex-shrink-0 flex items-center min-w-0 lg:flex-shrink-0",
                    isCheckoutFlow && "max-lg:hidden",
                  )}
                  aria-label='The House of Rani - Home'
                >
                  <Image
                    src='/logo.png'
                    alt='The House of Rani'
                    width={200}
                    height={58}
                    className='h-11 w-auto max-w-[168px] sm:max-w-none sm:h-[3.35rem] lg:h-[3.5rem] object-contain object-left'
                    priority
                    fetchPriority='high'
                  />
                </Link>
              </div>

              <nav className='hidden lg:flex items-center gap-0.5 flex-1 justify-center mx-4'>
                <Link href='/' className={navLinkClass(navActive.home)}>
                  Home
                </Link>

                <div
                  ref={shopMenu.containerRef}
                  className='relative'
                  {...shopMenu.zoneProps}
                >
                  <button
                    type='button'
                    className={navLinkClass(navActive.shop)}
                    aria-label='Shop categories'
                    aria-haspopup='menu'
                    aria-expanded={shopMenu.isOpen}
                    onClick={shopMenu.handleTriggerClick}
                  >
                    <span className='inline-flex items-center gap-1'>
                      Shop{" "}
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 opacity-70 transition-transform duration-300 ease-out",
                          shopMenu.isOpen && "rotate-180",
                        )}
                        aria-hidden
                      />
                    </span>
                  </button>
                  <MegaMenu
                    isOpen={shopMenu.isOpen}
                    pathname={pathname}
                    categories={navCategories}
                    onNavigate={shopMenu.close}
                  />
                </div>

                <Link
                  href='/premium'
                  className={navLinkClass(navActive.premium)}
                >
                  Premium
                </Link>
              </nav>

              <div className='hidden lg:block flex-1 min-w-0 max-w-xl mx-2'>
                <StoreSearchAutocomplete
                  scope='shop'
                  variant='nav-dark'
                  searchInstance='desktop'
                  urlSearch={urlSearchForNav}
                  inputClassName={navSearchInputClass}
                />
              </div>

              {/* Right actions */}
              <div
                className={cn(
                  "flex items-center justify-end gap-0.5 sm:gap-1 shrink-0",
                  isCheckoutFlow && "max-lg:hidden",
                )}
              >
                {/* Wishlist - always visible; guests open login (badge when count > 0) */}
                <button
                  type='button'
                  onClick={handleWishlistPress}
                  className={cn(navIconButton, "relative inline-flex")}
                  aria-label='Wishlist'
                >
                  <Heart className='h-5 w-5' strokeWidth={1.75} />
                  {wishlistCount > 0 && (
                    <span className={navBadgeCount}>{wishlistCount}</span>
                  )}
                </button>

                <Link
                  href='/cart'
                  className={cn(
                    navIconButton,
                    "relative",
                    showCommerceMobileShell ? "inline-flex" : (
                      "hidden lg:inline-flex"
                    ),
                  )}
                  aria-label='Cart'
                >
                  <BagIcon className='h-5 w-5' strokeWidth={1.75} />
                  {itemCount > 0 && (
                    <span className={navBadgeCount}>
                      {itemCount > 9 ? "9+" : itemCount}
                    </span>
                  )}
                </Link>

                {!persistMobileSearch && (
                  <button
                    type='button'
                    onClick={() => {
                      if (isSearchOpen) setIsSearchOpen(false);
                      else openMobileSearch();
                    }}
                    className={cn(navIconButton, "lg:hidden")}
                    aria-label={isSearchOpen ? "Close search" : "Open search"}
                    aria-expanded={isSearchOpen}
                    aria-controls='mobile-search-panel'
                  >
                    {isSearchOpen ?
                      <X
                        className={navCommerceIconClass}
                        strokeWidth={1.35}
                        aria-hidden='true'
                      />
                    : <Search
                        className={navCommerceIconClass}
                        strokeWidth={1.35}
                        aria-hidden='true'
                      />
                    }
                  </button>
                )}

                {isAuthedStable && <NotificationBell variant='navbar' />}

                {isAuthedStable ?
                  <div
                    ref={userMenu.containerRef}
                    className='relative hidden lg:block'
                    {...userMenu.zoneProps}
                  >
                    <button
                      type='button'
                      onClick={userMenu.handleTriggerClick}
                      className={navAvatarButton}
                      aria-label='Account menu'
                      aria-expanded={userMenu.isOpen}
                      aria-haspopup='menu'
                    >
                      <div className={navAvatarRing}>
                        <ProfileAvatarImg
                          name={user?.name || "User"}
                          avatar={user?.avatar}
                          resetKey={user?._id}
                          initialsClassName='text-sm font-semibold text-white'
                        />
                      </div>
                    </button>

                    <div
                      className={navUserMenuShellClass(userMenu.isOpen)}
                      aria-hidden={!userMenu.isOpen}
                    >
                      <NavProfileDropdown
                        isOpen={userMenu.isOpen}
                        pathname={pathname}
                        user={{
                          name: user?.name,
                          email: user?.email,
                          avatar: user?.avatar,
                          role: user?.role,
                          adminPermissions: user?.adminPermissions,
                        }}
                        onLogout={handleLogout}
                        onNavigate={userMenu.close}
                      />
                    </div>
                  </div>
                : <button
                    type='button'
                    onClick={() => openAuth("login")}
                    className={cn(
                      navLinkClass(false),
                      "hidden lg:inline-flex items-center gap-1.5",
                    )}
                  >
                    <User className='h-4 w-4' strokeWidth={1.75} />
                    <span>Sign In</span>
                  </button>
                }
              </div>

              {isCheckoutFlow && (
                <div className='lg:hidden flex items-center gap-1.5 text-[#c5a059] pr-1'>
                  <Shield className='w-4 h-4' />
                  <span className='text-xs font-bold uppercase tracking-wider'>
                    Secure
                  </span>
                </div>
              )}
            </div>

            {/* Mobile search - always open on shop listing; toggle on PDP and elsewhere */}
            {!isCheckoutFlow && (persistMobileSearch || isSearchOpen) && (
              <div
                id='mobile-search-panel'
                className='border-t border-white/10 pb-3 pt-3 lg:hidden'
              >
                <div className='flex items-center gap-2'>
                  <div className='min-w-0 flex-1'>
                    <StoreSearchAutocomplete
                      scope='shop'
                      variant='nav-mobile'
                      searchInstance='mobile'
                      urlSearch={urlSearchForNav}
                      onNavigate={() => {
                        if (!persistMobileSearch) setIsSearchOpen(false);
                      }}
                    />
                  </div>
                  {!persistMobileSearch && (
                    <button
                      type='button'
                      onClick={() => setIsSearchOpen(false)}
                      className={cn(navIconButton, "shrink-0")}
                      aria-label='Close search'
                    >
                      <X className='h-5 w-5' aria-hidden='true' />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>
      </div>

      {/* Mobile drawer - above bottom tab bar */}
      {isMenuOpen && (
        <div
          id='mobile-nav-drawer'
          role='dialog'
          aria-modal='true'
          aria-label='Site navigation'
          className='fixed inset-0 z-[100] lg:hidden'
        >
          <div
            className='fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300'
            onClick={() => setIsMenuOpen(false)}
            aria-hidden='true'
          />
          <div className='fixed left-0 top-0 h-full w-[min(21rem,88vw)] max-h-[100dvh] bg-navy-950 shadow-[20px_0_40px_rgba(0,0,0,0.5)] flex flex-col animate-in slide-in-from-left duration-300 ease-out'>
            {/* Drawer header */}
            <div className='flex items-center justify-between p-5 border-b border-navy-800 bg-navy-900/50'>
              <Image
                src='/logo.png'
                alt='The House of Rani'
                width={176}
                height={52}
                className='h-11 w-auto max-w-[200px] object-contain'
              />
              <button
                type='button'
                onClick={() => setIsMenuOpen(false)}
                className='p-2 text-white/50 transition-colors hover:bg-navy-800 hover:text-white'
                aria-label='Close menu'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            <nav className='flex-1 overflow-y-auto no-scrollbar p-5 space-y-7'>
              {/* Main Nav */}
              <div className='space-y-1'>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href='/'
                  className='group flex items-center gap-3.5 border border-transparent px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-[#c5a059]/40 hover:bg-navy-900'
                >
                  <div className='flex h-9 w-9 items-center justify-center border border-[#c5a059]/30 bg-navy-900 text-[#c5a059] transition-colors group-hover:bg-[#c5a059] group-hover:text-white'>
                    <Home className='w-4 h-4' />
                  </div>
                  Home
                </Link>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href='/shop/collections'
                  className='group flex items-center gap-3.5 border border-transparent px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-[#c5a059]/40 hover:bg-navy-900'
                >
                  <div className='flex h-9 w-9 items-center justify-center border border-[#c5a059]/30 bg-navy-900 text-[#c5a059] transition-colors group-hover:bg-[#c5a059] group-hover:text-white'>
                    <Store className='w-4 h-4' />
                  </div>
                  Explore All
                </Link>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href='/shop?sort=-createdAt'
                  className='group flex items-center gap-3.5 border border-transparent px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-[#c5a059]/40 hover:bg-navy-900'
                >
                  <div className='flex h-9 w-9 items-center justify-center border border-[#c5a059]/30 bg-navy-900 text-[#c5a059] transition-colors group-hover:bg-[#c5a059] group-hover:text-white'>
                    <Package className='w-4 h-4' />
                  </div>
                  New Arrivals
                </Link>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href='/premium'
                  className='group flex items-center gap-3.5 border border-transparent px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-[#c5a059]/40 hover:bg-navy-900'
                >
                  <div className='flex h-9 w-9 items-center justify-center border border-[#c5a059]/30 bg-navy-900 text-[#c5a059] transition-colors group-hover:bg-[#c5a059] group-hover:text-white'>
                    <Sparkles className='w-4 h-4' />
                  </div>
                  Premium Edit
                </Link>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href='/blog'
                  className={cn(
                    "group flex items-center gap-3.5 border px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all hover:bg-navy-900",
                    pathname.startsWith("/blog") ?
                      "border-[#c5a059]/50 bg-navy-900"
                    : "border-transparent hover:border-[#c5a059]/40",
                  )}
                >
                  <div className='flex h-9 w-9 items-center justify-center border border-[#c5a059]/30 bg-navy-900 text-[#c5a059] transition-colors group-hover:bg-[#c5a059] group-hover:text-white'>
                    <LayoutDashboard className='w-4 h-4' />
                  </div>
                  The Rani Blog
                </Link>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href='/about'
                  className='group flex items-center gap-3.5 border border-transparent px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-[#c5a059]/40 hover:bg-navy-900'
                >
                  <div className='flex h-9 w-9 items-center justify-center border border-[#c5a059]/30 bg-navy-900 text-[#c5a059] transition-colors group-hover:bg-[#c5a059] group-hover:text-white'>
                    <Shield className='w-4 h-4' />
                  </div>
                  About
                </Link>
                <Link
                  onClick={() => setIsMenuOpen(false)}
                  href='/faq'
                  className='group flex items-center gap-3.5 border border-transparent px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all hover:border-[#c5a059]/40 hover:bg-navy-900'
                >
                  <div className='flex h-9 w-9 items-center justify-center border border-[#c5a059]/30 bg-navy-900 text-[#c5a059] transition-colors group-hover:bg-[#c5a059] group-hover:text-white'>
                    <Shield className='w-4 h-4' />
                  </div>
                  FAQ
                </Link>
              </div>

              {/* Categories */}
              {navCategories.length > 0 && (
                <MobileMegaMenu
                  categories={navCategories}
                  onClose={() => setIsMenuOpen(false)}
                />
              )}

              {/* Account Section */}
              <div className='pb-6'>
                <p className='mb-3 px-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c5a059]'>
                  Your Account
                </p>
                {isAuthedStable ?
                  <div className='space-y-0.5 border border-navy-800 bg-navy-900/50 p-1'>
                    <Link
                      onClick={() => setIsMenuOpen(false)}
                      href='/dashboard'
                      className='flex items-center gap-3 border-l-2 border-transparent px-3 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/80 transition-colors hover:border-[#c5a059] hover:bg-navy-900 hover:text-[#c5a059]'
                    >
                      <User className='w-4 h-4 shrink-0 text-[#c5a059]/70' />{" "}
                      Dashboard
                    </Link>
                    <Link
                      onClick={() => setIsMenuOpen(false)}
                      href='/dashboard/orders'
                      className='flex items-center gap-3 border-l-2 border-transparent px-3 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/80 transition-colors hover:border-[#c5a059] hover:bg-navy-900 hover:text-[#c5a059]'
                    >
                      <Package className='w-4 h-4 shrink-0 text-[#c5a059]/70' />{" "}
                      My Orders
                    </Link>
                    <Link
                      onClick={() => setIsMenuOpen(false)}
                      href='/cart'
                      className='flex items-center gap-3 border-l-2 border-transparent px-3 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/80 transition-colors hover:border-[#c5a059] hover:bg-navy-900 hover:text-[#c5a059]'
                    >
                      <BagIcon
                        className='w-4 h-4 shrink-0 text-[#c5a059]/70'
                        strokeWidth={1.5}
                      />{" "}
                      Cart
                    </Link>

                    {isAdminPanelUser(user ?? undefined) && (
                      <Link
                        onClick={() => setIsMenuOpen(false)}
                        href={defaultAdminHomeHref(user ?? undefined)}
                        className='flex items-center gap-3 border-l-2 border-transparent px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#c5a059] transition-colors hover:border-[#c5a059] hover:bg-navy-900'
                      >
                        <Shield className='w-4 h-4 shrink-0' /> Admin Panel
                      </Link>
                    )}
                    <Link
                      onClick={() => setIsMenuOpen(false)}
                      href='/wishlist'
                      className='flex items-center justify-between border-l-2 border-transparent px-3 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/80 transition-colors hover:border-[#c5a059] hover:bg-navy-900 hover:text-[#c5a059]'
                    >
                      <span className='flex items-center gap-3'>
                        <Heart className='w-4 h-4 shrink-0 text-[#c5a059]/70' />{" "}
                        Wishlist
                      </span>
                      {wishlistCount > 0 && (
                        <span className='bg-[#c5a059]/15 px-2 py-0.5 text-[10px] font-bold text-[#c5a059]'>
                          {wishlistCount}
                        </span>
                      )}
                    </Link>
                    <button
                      type='button'
                      onClick={handleLogout}
                      className='flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-[#c5a059] transition-colors hover:border-[#c5a059] hover:bg-navy-900'
                    >
                      <LogOut className='w-4 h-4 shrink-0' /> Sign Out
                    </button>
                  </div>
                : <div className='space-y-3'>
                    <button
                      type='button'
                      onClick={() => {
                        setIsMenuOpen(false);
                        handleWishlistPress();
                      }}
                      className='flex w-full items-center justify-between border border-navy-800 bg-navy-900/50 px-3 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white/80 transition-colors hover:border-[#c5a059]/50 hover:text-[#c5a059]'
                    >
                      <span className='flex items-center gap-3'>
                        <Heart className='w-4 h-4 shrink-0 text-[#c5a059]/70' />{" "}
                        Wishlist
                      </span>
                      {wishlistCount > 0 && (
                        <span className='bg-[#c5a059]/15 px-2 py-0.5 text-[10px] font-bold text-[#c5a059]'>
                          {wishlistCount}
                        </span>
                      )}
                    </button>
                    <div className='flex gap-2.5'>
                      <button
                        type='button'
                        onClick={() => {
                          setIsMenuOpen(false);
                          openAuth("login");
                        }}
                        className='flex-1 border border-navy-700 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-[#c5a059]/50 hover:text-[#c5a059]'
                      >
                        Sign In
                      </button>
                      <button
                        type='button'
                        onClick={() => {
                          setIsMenuOpen(false);
                          openAuth("signup");
                        }}
                        className='flex-1 bg-[#c5a059] py-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#b8924d]'
                      >
                        Create Account
                      </button>
                    </div>
                  </div>
                }
              </div>
            </nav>
          </div>
        </div>
      )}

      <HomeScrollSideDock
        visible={showHomeScrollSideDock}
        wishlistCount={wishlistCount}
        cartCount={itemCount}
        accountHref={isAuthedStable ? "/dashboard" : authHref("login")}
        onWishlistClick={handleWishlistPress}
      />

      {/* Mobile bottom navigation - solid bg (no backdrop-blur / alpha bg: avoids “white bar” + invisible white icons on iOS/WebKit) */}
      {showMobileBottomNav && (
        <nav
          className='lg:hidden fixed bottom-0 inset-x-0 z-[90] box-border border-t border-navy-700 bg-navy-950 pb-[env(safe-area-inset-bottom,0px)] text-white shadow-[0_-8px_32px_rgba(20,25,47,0.55)] [color-scheme:dark]'
          aria-label='Primary'
        >
          <div className='mx-auto grid min-h-[3.25rem] w-full max-w-xl grid-cols-5 px-0.5'>
            {mobileBottomNavItems.map(
              ({ id, label, Icon, href, activeKey, showCartBadge }) => {
                const isOn = navActive[activeKey];
                const linkClass = mobileTabClass(isOn);
                const iconClass = mobileTabIconClass(isOn);
                const cartAriaSuffix =
                  showCartBadge && itemCount > 0 ?
                    `, ${itemCount} item${itemCount === 1 ? "" : "s"} in cart`
                  : "";
                return (
                  <Link
                    key={id}
                    href={href}
                    className={linkClass}
                    aria-current={isOn ? "page" : undefined}
                    aria-label={`${label}${cartAriaSuffix}`}
                  >
                    {showCartBadge ?
                      <span className='relative inline-flex' aria-hidden='true'>
                        <Icon
                          className={iconClass}
                          strokeWidth={isOn ? 2.5 : 2}
                        />
                        {itemCount > 0 && (
                          <span className='absolute -right-1.5 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full border border-navy-900 bg-brand-600 px-0.5 text-[8px] font-bold leading-none text-white'>
                            {itemCount > 9 ? "9+" : itemCount}
                          </span>
                        )}
                      </span>
                    : <Icon
                        className={iconClass}
                        strokeWidth={isOn ? 2.5 : 2}
                        aria-hidden='true'
                      />
                    }
                    <span aria-hidden='true'>{label}</span>
                  </Link>
                );
              },
            )}
          </div>
        </nav>
      )}

      {/* Checkout Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className='fixed inset-0 z-[300] flex items-center justify-center bg-navy-900/40 p-4 backdrop-blur-sm'>
          <div className='w-full max-w-sm border border-gray-200 bg-white shadow-2xl'>
            <div className='border-b border-gray-100 p-5 text-center'>
              <div className='mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#fff8eb] text-[#c5a059]'>
                <AlertTriangle className='h-6 w-6' />
              </div>
              <h3 className='font-serif text-xl font-medium text-navy-900'>
                Leave Checkout?
              </h3>
              <p className='mt-2 text-sm leading-relaxed text-gray-500'>
                Your progress will be saved, but you are almost done placing
                your order.
              </p>
            </div>
            <div className='flex flex-col gap-2 p-4'>
              <button
                type='button'
                onClick={() => setShowExitConfirm(false)}
                className='w-full bg-[#c5a059] py-3 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#b8924d]'
              >
                Continue Checkout
              </button>
              <button
                type='button'
                onClick={() => {
                  setShowExitConfirm(false);
                  clearBuyNowSession();
                  if (
                    typeof window !== "undefined" &&
                    window.history.length > 1
                  ) {
                    router.back();
                  } else {
                    router.push("/shop");
                  }
                }}
                className='w-full border border-gray-200 bg-white py-3 text-[11px] font-bold uppercase tracking-widest text-gray-600 transition-colors hover:border-gray-300 hover:text-navy-900'
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
      <VoiceSearchOverlay />
    </>
  );
}
