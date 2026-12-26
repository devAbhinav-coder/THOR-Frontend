"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ButtonGroup } from "@astryxdesign/core/ButtonGroup";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Spinner } from "@astryxdesign/core/Spinner";
import StorefrontAdminShell from "@/components/admin/storefront/StorefrontAdminShell";
import StorefrontSectionPanel from "@/components/admin/storefront/StorefrontSectionPanel";
import {
  getStorefrontSection,
  type StorefrontSectionId,
} from "@/components/admin/storefront/storefrontSections";
import { adminApi, categoryApi } from "@/lib/api";
import {
  Category,
  HeroSlide,
  HomeEditorialGalleryTile,
  StorefrontSettings,
} from "@/types";
import ImageUploader from "@/components/ui/ImageUploader";
import ExploreHouseShowcaseCard from "@/components/home/ExploreHouseShowcaseCard";
import MarketingEditionsAdminPanel from "@/components/admin/storefront/MarketingEditionsAdminPanel";
import {
  resolveGiftingCard,
  resolveGiftingCardImage,
  resolveSaleCard,
  resolveSaleCardImage,
} from "@/lib/shopSpecialCollections";
import { revalidateStorefrontCache } from "@/actions/revalidateStorefrontCache";
import toast from "react-hot-toast";

/* ─── Shared Astryx form primitives ─────────────────────────── */

/** Accessible on/off switch - clearer than a bare checkbox. */
function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <Card padding={3} className="astryx-section-card">
      <Switch
        label={label}
        description={description}
        value={checked}
        onChange={onChange}
        labelPosition="start"
        labelSpacing="spread"
        width="100%"
      />
    </Card>
  );
}

/** Card wrapper for repeated list items (slides / banners / cards) with a clear header + delete. */
function ItemCard({
  title,
  badge,
  position,
  onMoveUp,
  onMoveDown,
  moveUpDisabled,
  moveDownDisabled,
  onDelete,
  deleteLabel,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  /** 1-based homepage order (shown on hero slides / banners). */
  position?: number;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  moveUpDisabled?: boolean;
  moveDownDisabled?: boolean;
  onDelete?: () => void;
  deleteLabel?: string;
  children: React.ReactNode;
}) {
  const showReorder = onMoveUp != null || onMoveDown != null;

  return (
    <Card
      padding={0}
      className="astryx-section-card"
      style={{ overflow: "hidden" }}
    >
      <div
        style={{
          paddingInline: "var(--spacing-4, 16px)",
          paddingBlock: "var(--spacing-2, 10px)",
          backgroundColor: "var(--color-background-muted)",
        }}
      >
        <Stack
          direction="horizontal"
          hAlign="between"
          vAlign="center"
          gap={2}
          wrap="wrap"
        >
          <HStack gap={2} vAlign="center" style={{ minWidth: 0, flex: "1 1 auto" }}>
            {position != null && (
              <span
                title={`Homepage position ${position}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 26,
                  height: 26,
                  borderRadius: "var(--radius-element, 6px)",
                  backgroundColor: "var(--color-text-primary)",
                  color: "var(--color-background-surface)",
                  fontSize: "12px",
                  fontWeight: 700,
                  flexShrink: 0,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {position}
              </span>
            )}
            <Text type="body" color="primary" weight="semibold" maxLines={1}>
              {title}
            </Text>
            {badge}
          </HStack>
          <HStack gap={1.5} vAlign="center" style={{ flexShrink: 0 }}>
            {showReorder && (
              <ButtonGroup label="Reorder item" size="sm">
                <IconButton
                  label="Move up (earlier on homepage)"
                  tooltip="Move up"
                  variant="secondary"
                  isDisabled={moveUpDisabled || !onMoveUp}
                  icon={<Icon icon={ChevronUp as IconType} size="sm" />}
                  onClick={onMoveUp}
                />
                <IconButton
                  label="Move down (later on homepage)"
                  tooltip="Move down"
                  variant="secondary"
                  isDisabled={moveDownDisabled || !onMoveDown}
                  icon={<Icon icon={ChevronDown as IconType} size="sm" />}
                  onClick={onMoveDown}
                />
              </ButtonGroup>
            )}
            {onDelete && (
              <Button
                label={deleteLabel ?? "Remove"}
                variant="ghost"
                size="sm"
                icon={
                  <Icon
                    icon={Trash2 as IconType}
                    size="sm"
                    color="error"
                  />
                }
                onClick={onDelete}
                style={{ color: "var(--color-text-error)" }}
              />
            )}
          </HStack>
        </Stack>
      </div>
      <Divider />
      <div style={{ padding: "var(--spacing-4, 16px)" }}>
        <VStack gap={3}>{children}</VStack>
      </div>
    </Card>
  );
}

function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button
      label={label}
      variant="secondary"
      size="sm"
      icon={<Icon icon={Plus as IconType} size="sm" />}
      onClick={onClick}
      style={{ flexShrink: 0 }}
    />
  );
}

function EmptyListHint({ children }: { children: React.ReactNode }) {
  return (
    <Card
      variant="muted"
      padding={6}
      style={{
        borderStyle: "dashed",
        borderWidth: 1,
        borderColor: "var(--color-border-emphasized)",
      }}
    >
      <Center>
        <Text type="supporting" color="secondary" justify="center">
          {children}
        </Text>
      </Center>
    </Card>
  );
}

function QuickLinkChips({ onPick }: { onPick: (value: string) => void }) {
  const presets: Array<[string, string]> = [
    ["Shop All", "/shop"],
    ["New Arrivals", "/shop?sort=-createdAt"],
    ["Bestsellers", "/shop/collections?bestsellers=true&sort=-soldCount"],
  ];
  return (
    <HStack gap={1.5} vAlign="center" wrap="wrap">
      <Text type="supporting" color="secondary">
        Quick fill:
      </Text>
      {presets.map(([label, value]) => (
        <Button
          key={value}
          label={label}
          variant="secondary"
          size="sm"
          onClick={() => onPick(value)}
        />
      ))}
    </HStack>
  );
}

/* ─── Pure helpers ──────────────────────────────────────────── */

type BlogBannerFields = StorefrontSettings["blogBanner"];
type ShopBannerFields = NonNullable<StorefrontSettings["shopBanner"]>;
type PromoBannerFields = StorefrontSettings["promoBanner"];
type FooterFields = StorefrontSettings["footer"];
type MiddleBannerFields = NonNullable<StorefrontSettings["homeMiddleBanner"]>;

const TEXT_ALIGNMENT_OPTIONS = [
  { value: "left", label: "Left aligned" },
  { value: "center", label: "Center aligned" },
  { value: "right", label: "Right aligned" },
];

const TEXT_COLOR_OPTIONS = [
  { value: "light", label: "Light text (for dark images)" },
  { value: "dark", label: "Dark text (for light images)" },
];

const AUDIENCE_OPTIONS = [
  { value: "all", label: "All (/premium)" },
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "kids", label: "Kids" },
  { value: "couple", label: "Couple" },
];

const emptySlide: HeroSlide = {
  title: "",
  subtitle: "",
  description: "",
  badge: "",
  image: "",
  ctaText: "",
  ctaLink: "/shop",
  secondaryCtaText: "View All",
  secondaryCtaLink: "/shop",
  isActive: true,
};

function padHomeEditorialTiles(
  tiles: HomeEditorialGalleryTile[] | undefined,
): HomeEditorialGalleryTile[] {
  const base = [...(tiles || [])];
  while (base.length < 3) {
    base.push({ image: "", link: "", alt: "" });
  }
  return base.slice(0, 3);
}

/**
 * After deleting a list item, shift the pending-file map so each selected
 * image stays attached to the same item (indexes above the removed one move down).
 */
function remapFilesAfterRemoval(
  prev: Record<number, File | null>,
  removedIndex: number,
): Record<number, File | null> {
  const next: Record<number, File | null> = {};
  for (const [k, file] of Object.entries(prev)) {
    const i = Number(k);
    if (Number.isNaN(i) || i === removedIndex) continue;
    next[i < removedIndex ? i : i - 1] = file;
  }
  return next;
}

function swapArrayItems<T>(list: T[], indexA: number, indexB: number): T[] {
  if (indexA === indexB) return list;
  const next = [...list];
  [next[indexA], next[indexB]] = [next[indexB], next[indexA]];
  return next;
}

function remapFilesAfterSwap(
  prev: Record<number, File | null>,
  indexA: number,
  indexB: number,
): Record<number, File | null> {
  if (indexA === indexB) return prev;
  const next = { ...prev };
  const fileA = prev[indexA];
  const fileB = prev[indexB];
  if (fileA) next[indexB] = fileA;
  else delete next[indexB];
  if (fileB) next[indexA] = fileB;
  else delete next[indexA];
  return next;
}

/* ─── Page ──────────────────────────────────────────────────── */

export default function AdminStorefrontPage() {
  const [settings, setSettings] = useState<StorefrontSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [announcementDraft, setAnnouncementDraft] = useState("");
  const [heroImageFiles, setHeroImageFiles] = useState<
    Record<number, File | null>
  >({});
  const [promoBgFile, setPromoBgFile] = useState<File | null>(null);
  const [blogMainFile, setBlogMainFile] = useState<File | null>(null);
  const [blogSideFile, setBlogSideFile] = useState<File | null>(null);
  const [shopBannerLeftFile, setShopBannerLeftFile] = useState<File | null>(
    null,
  );
  const [shopBannerCenterFile, setShopBannerCenterFile] = useState<File | null>(
    null,
  );
  const [shopBannerRightFile, setShopBannerRightFile] = useState<File | null>(
    null,
  );
  const [homeMiddleBannerFile, setHomeMiddleBannerFile] = useState<File | null>(
    null,
  );
  const [homeMiddleBannerDesktopFile, setHomeMiddleBannerDesktopFile] =
    useState<File | null>(null);
  const [homePremiumShowcaseFile, setHomePremiumShowcaseFile] =
    useState<File | null>(null);
  const [homeExploreHouseSaleFile, setHomeExploreHouseSaleFile] =
    useState<File | null>(null);
  const [homeExploreHouseGiftingFile, setHomeExploreHouseGiftingFile] =
    useState<File | null>(null);
  const [homeEditorialTileFiles, setHomeEditorialTileFiles] = useState<
    Record<number, File | null>
  >({});
  const [marketingEditionImageFiles, setMarketingEditionImageFiles] = useState<
    Record<number, File | null>
  >({});
  const [premiumAudienceBannerFiles, setPremiumAudienceBannerFiles] = useState<
    Record<number, File | null>
  >({});
  const [premiumEditorialFile, setPremiumEditorialFile] = useState<File | null>(
    null,
  );
  const [premiumStoryFile, setPremiumStoryFile] = useState<File | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [pendingFocusSlide, setPendingFocusSlide] = useState<number | null>(
    null,
  );
  const [activeSection, setActiveSection] =
    useState<StorefrontSectionId>("announcement");
  const contentTopRef = useRef<HTMLDivElement>(null);

  /** Route all edits through this so the "Unsaved changes" state stays accurate. */
  const mutate = useCallback(
    (fn: (s: StorefrontSettings) => StorefrontSettings) => {
      setSettings((p) => (p ? fn(p) : p));
      setIsDirty(true);
    },
    [],
  );

  const markDirty = useCallback(() => setIsDirty(true), []);

  useEffect(() => {
    contentTopRef.current?.scrollIntoView({
      behavior: "instant",
      block: "start",
    });
  }, [activeSection]);

  useEffect(() => {
    if (pendingFocusSlide === null) return;
    const el = slideRefs.current[pendingFocusSlide];
    if (!el) return;
    el.scrollIntoView({ behavior: "auto", block: "nearest" });
    const firstInput = el.querySelector("input");
    if (firstInput instanceof HTMLInputElement) firstInput.focus();
    setPendingFocusSlide(null);
  }, [pendingFocusSlide, settings?.heroSlides.length]);

  /* Warn before leaving the page with unsaved edits */
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const [homeExploreHouseSalePreview, setHomeExploreHouseSalePreview] =
    useState<string | null>(null);
  const [homeExploreHouseGiftingPreview, setHomeExploreHouseGiftingPreview] =
    useState<string | null>(null);

  useEffect(() => {
    if (!homeExploreHouseSaleFile) {
      setHomeExploreHouseSalePreview(null);
      return;
    }
    const url = URL.createObjectURL(homeExploreHouseSaleFile);
    setHomeExploreHouseSalePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [homeExploreHouseSaleFile]);

  useEffect(() => {
    if (!homeExploreHouseGiftingFile) {
      setHomeExploreHouseGiftingPreview(null);
      return;
    }
    const url = URL.createObjectURL(homeExploreHouseGiftingFile);
    setHomeExploreHouseGiftingPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [homeExploreHouseGiftingFile]);

  const exploreHouseSalePreviewImage = useMemo(
    () =>
      homeExploreHouseSalePreview ||
      resolveSaleCardImage(settings?.homeExploreHouse),
    [homeExploreHouseSalePreview, settings?.homeExploreHouse],
  );

  const exploreHouseGiftingPreviewImage = useMemo(
    () =>
      homeExploreHouseGiftingPreview ||
      resolveGiftingCardImage(categories, settings?.homeExploreHouse),
    [homeExploreHouseGiftingPreview, categories, settings?.homeExploreHouse],
  );

  const exploreHouseSalePreviewCard = useMemo(
    () =>
      resolveSaleCard({
        ...settings?.homeExploreHouse,
        saleImage: exploreHouseSalePreviewImage,
      }),
    [settings?.homeExploreHouse, exploreHouseSalePreviewImage],
  );

  const exploreHouseGiftingPreviewCard = useMemo(
    () =>
      resolveGiftingCard(categories, {
        ...settings?.homeExploreHouse,
        giftingImage: exploreHouseGiftingPreviewImage,
      }),
    [categories, settings?.homeExploreHouse, exploreHouseGiftingPreviewImage],
  );

  const categoryOptions = useMemo(
    () => [
      { value: "", label: "Category…" },
      ...categories.map((cat) => ({ value: cat.name, label: cat.name })),
    ],
    [categories],
  );

  useEffect(() => {
    Promise.all([
      adminApi.getStorefrontSettings(),
      categoryApi.getAll({ active: false }),
    ])
      .then(([settingsRes, categoriesRes]) => {
        const raw = settingsRes.data?.settings;
        if (!raw) {
          setSettings(null);
        } else {
          setSettings({
            ...(raw as StorefrontSettings),
            premiumEditorial: {
              ...((raw as StorefrontSettings).premiumEditorial || {}),
            },
            premiumStory: {
              ...((raw as StorefrontSettings).premiumStory || {}),
            },
          });
        }
        setCategories(categoriesRes.data?.categories || []);
      })
      .catch(() => toast.error("Failed to load storefront settings"))
      .finally(() => setIsLoading(false));
  }, []);

  /* ── Section-scoped patch helpers (all mark the form dirty) ── */

  const updateSlide = (index: number, patch: Partial<HeroSlide>) =>
    mutate((s) => {
      const next = [...s.heroSlides];
      next[index] = { ...next[index], ...patch };
      return { ...s, heroSlides: next };
    });

  const moveHeroSlide = (index: number, direction: "up" | "down") => {
    if (!settings) return;
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= settings.heroSlides.length) return;
    setHeroImageFiles((prev) => remapFilesAfterSwap(prev, index, target));
    const refA = slideRefs.current[index];
    const refB = slideRefs.current[target];
    slideRefs.current[index] = refB;
    slideRefs.current[target] = refA;
    mutate((s) => ({
      ...s,
      heroSlides: swapArrayItems(s.heroSlides, index, target),
    }));
  };

  const movePremiumAudienceBanner = (
    index: number,
    direction: "up" | "down",
  ) => {
    if (!settings) return;
    const list = settings.premiumAudienceBanners || [];
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= list.length) return;
    setPremiumAudienceBannerFiles((prev) =>
      remapFilesAfterSwap(prev, index, target),
    );
    mutate((s) => ({
      ...s,
      premiumAudienceBanners: swapArrayItems(
        s.premiumAudienceBanners || [],
        index,
        target,
      ),
    }));
  };

  const patchPromo = (patch: Partial<PromoBannerFields>) =>
    mutate((s) => ({ ...s, promoBanner: { ...s.promoBanner, ...patch } }));

  const patchBlog = (patch: Partial<BlogBannerFields>) =>
    mutate((s) => ({
      ...s,
      blogBanner: { ...s.blogBanner, ...patch } as BlogBannerFields,
    }));

  const patchFooter = (patch: Partial<FooterFields>) =>
    mutate((s) => ({ ...s, footer: { ...s.footer, ...patch } }));

  const patchMiddleBanner = (patch: Partial<MiddleBannerFields>) =>
    mutate((s) => ({
      ...s,
      homeMiddleBanner: { ...s.homeMiddleBanner, ...patch },
    }));

  const patchHomePremiumShowcase = (
    patch: Partial<NonNullable<StorefrontSettings["homePremiumShowcase"]>>,
  ) =>
    mutate((s) => ({
      ...s,
      homePremiumShowcase: { ...s.homePremiumShowcase, ...patch },
    }));

  const ensureShopBanner = (p: StorefrontSettings): ShopBannerFields => ({
    title: p.shopBanner?.title || "",
    subtitle: p.shopBanner?.subtitle || "",
    leftImage: p.shopBanner?.leftImage || "",
    leftImagePublicId: p.shopBanner?.leftImagePublicId,
    centerImage: p.shopBanner?.centerImage || "",
    centerImagePublicId: p.shopBanner?.centerImagePublicId,
    rightImage: p.shopBanner?.rightImage || "",
    rightImagePublicId: p.shopBanner?.rightImagePublicId,
    isActive: p.shopBanner?.isActive !== false,
  });

  const patchShopBanner = (patch: Partial<ShopBannerFields>) =>
    mutate((s) => ({ ...s, shopBanner: { ...ensureShopBanner(s), ...patch } }));

  const patchHomeExploreHouse = (
    patch: Partial<NonNullable<StorefrontSettings["homeExploreHouse"]>>,
  ) =>
    mutate((s) => ({
      ...s,
      homeExploreHouse: { ...s.homeExploreHouse, ...patch },
    }));

  const patchEditorial = (
    patch: Partial<NonNullable<StorefrontSettings["homeEditorialGallery"]>>,
  ) =>
    mutate((s) => ({
      ...s,
      homeEditorialGallery: {
        ...s.homeEditorialGallery,
        ...patch,
        tiles:
          patch.tiles ?? padHomeEditorialTiles(s.homeEditorialGallery?.tiles),
      },
    }));

  const patchEditorialTile = (
    index: number,
    patch: Partial<HomeEditorialGalleryTile>,
  ) =>
    mutate((s) => {
      const tiles = padHomeEditorialTiles(s.homeEditorialGallery?.tiles);
      tiles[index] = { ...tiles[index], ...patch };
      return {
        ...s,
        homeEditorialGallery: { ...s.homeEditorialGallery, tiles },
      };
    });

  const patchPremiumAudienceBanner = (
    index: number,
    patch: Partial<
      NonNullable<StorefrontSettings["premiumAudienceBanners"]>[0]
    >,
  ) =>
    mutate((s) => ({
      ...s,
      premiumAudienceBanners: (s.premiumAudienceBanners || []).map((b, i) =>
        i === index ? { ...b, ...patch } : b,
      ),
    }));

  const patchPremiumEditorial = (
    patch: Partial<NonNullable<StorefrontSettings["premiumEditorial"]>>,
  ) =>
    mutate((s) => ({
      ...s,
      premiumEditorial: { ...s.premiumEditorial, ...patch },
    }));
  const patchPremiumStory = (
    patch: Partial<NonNullable<StorefrontSettings["premiumStory"]>>,
  ) => mutate((s) => ({ ...s, premiumStory: { ...s.premiumStory, ...patch } }));
  const patchPremiumFinalCta = (
    patch: Partial<NonNullable<StorefrontSettings["premiumFinalCta"]>>,
  ) =>
    mutate((s) => ({
      ...s,
      premiumFinalCta: { ...s.premiumFinalCta, ...patch },
    }));

  /* ── Save ── */

  const serializeSettingsForSave = (s: StorefrontSettings) => {
    const sb = s.shopBanner;
    const editorialTiles = padHomeEditorialTiles(
      s.homeEditorialGallery?.tiles,
    ).map((tile) => ({
      ...tile,
      imagePublicId: tile.imagePublicId ?? undefined,
    }));
    return JSON.stringify({
      ...s,
      shopBanner: sb
        ? {
            ...sb,
            leftImagePublicId: sb.leftImagePublicId ?? undefined,
            centerImagePublicId: sb.centerImagePublicId ?? undefined,
            rightImagePublicId: sb.rightImagePublicId ?? undefined,
          }
        : sb,
      homeEditorialGallery: s.homeEditorialGallery
        ? { ...s.homeEditorialGallery, tiles: editorialTiles }
        : { isActive: true, tiles: editorialTiles },
      homeExploreHouse: s.homeExploreHouse
        ? {
            ...s.homeExploreHouse,
            saleImagePublicId:
              s.homeExploreHouse.saleImagePublicId ?? undefined,
            giftingImagePublicId:
              s.homeExploreHouse.giftingImagePublicId ?? undefined,
          }
        : s.homeExploreHouse,
      premiumEditorial: s.premiumEditorial
        ? {
            ...s.premiumEditorial,
            imagePublicId: s.premiumEditorial.imagePublicId ?? undefined,
          }
        : s.premiumEditorial,
      premiumStory: s.premiumStory
        ? {
            ...s.premiumStory,
            imagePublicId: s.premiumStory.imagePublicId ?? undefined,
          }
        : s.premiumStory,
    });
  };

  const save = async () => {
    if (!settings) return;
    setIsSaving(true);
    try {
      const fd = new FormData();
      fd.append("settings", serializeSettingsForSave(settings));
      Object.entries(heroImageFiles).forEach(([index, file]) => {
        if (file) fd.append(`heroImage_${index}`, file);
      });
      if (promoBgFile) fd.append("promoBackground", promoBgFile);
      if (blogMainFile) fd.append("blogMainImage", blogMainFile);
      if (blogSideFile) fd.append("blogSideImage", blogSideFile);
      if (shopBannerLeftFile)
        fd.append("shopBannerLeftImage", shopBannerLeftFile);
      if (shopBannerCenterFile)
        fd.append("shopBannerCenterImage", shopBannerCenterFile);
      if (shopBannerRightFile)
        fd.append("shopBannerRightImage", shopBannerRightFile);
      if (homeMiddleBannerFile)
        fd.append("homeMiddleBanner", homeMiddleBannerFile);
      if (homeMiddleBannerDesktopFile) {
        fd.append("homeMiddleBannerDesktop", homeMiddleBannerDesktopFile);
      }
      if (homePremiumShowcaseFile) {
        fd.append("homePremiumShowcaseImage", homePremiumShowcaseFile);
      }
      if (homeExploreHouseSaleFile) {
        fd.append("homeExploreHouseSaleImage", homeExploreHouseSaleFile);
      }
      if (homeExploreHouseGiftingFile) {
        fd.append("homeExploreHouseGiftingImage", homeExploreHouseGiftingFile);
      }
      Object.entries(homeEditorialTileFiles).forEach(([index, file]) => {
        if (file) fd.append(`homeEditorialTileImage_${index}`, file);
      });
      Object.entries(marketingEditionImageFiles).forEach(([index, file]) => {
        if (file) fd.append(`marketingEditionImage_${index}`, file);
      });
      Object.entries(premiumAudienceBannerFiles).forEach(([index, file]) => {
        if (file) fd.append(`premiumAudienceImage_${index}`, file);
      });
      if (premiumEditorialFile)
        fd.append("premiumEditorialImage", premiumEditorialFile);
      if (premiumStoryFile) fd.append("premiumStoryImage", premiumStoryFile);

      const saved = await adminApi.updateStorefrontSettings(fd);
      if (saved.data?.settings) {
        setSettings(saved.data.settings as StorefrontSettings);
      }
      await revalidateStorefrontCache();
      setHeroImageFiles({});
      setPromoBgFile(null);
      setBlogMainFile(null);
      setBlogSideFile(null);
      setShopBannerLeftFile(null);
      setShopBannerCenterFile(null);
      setShopBannerRightFile(null);
      setHomeMiddleBannerFile(null);
      setHomeMiddleBannerDesktopFile(null);
      setHomePremiumShowcaseFile(null);
      setHomeExploreHouseSaleFile(null);
      setHomeExploreHouseGiftingFile(null);
      setHomeEditorialTileFiles({});
      setMarketingEditionImageFiles({});
      setPremiumAudienceBannerFiles({});
      setPremiumEditorialFile(null);
      setPremiumStoryFile(null);
      setIsDirty(false);
      toast.success("Storefront settings updated");
    } catch (err: unknown) {
      toast.error(
        (err as { message?: string }).message || "Failed to save settings",
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !settings) {
    return (
      <div className="astryx-admin-page">
        <Center style={{ minHeight: 320 }}>
          <VStack gap={3} hAlign="center">
            <Spinner size="lg" aria-label="Loading storefront settings" />
            <Text type="supporting" color="secondary">
              Loading storefront settings…
            </Text>
          </VStack>
        </Center>
      </div>
    );
  }

  const addAnnouncement = () => {
    const value = announcementDraft.trim();
    if (!value) return;
    mutate((s) => ({
      ...s,
      announcementMessages: [...s.announcementMessages, value],
    }));
    setAnnouncementDraft("");
  };

  const sectionMeta = getStorefrontSection(activeSection);

  return (
    <StorefrontAdminShell
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      onSave={save}
      isSaving={isSaving}
      isDirty={isDirty}
    >
      <div ref={contentTopRef} />

      {/* ══ Announcements ══ */}
      {activeSection === "announcement" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <Stack direction="horizontal" vAlign="end" gap={2} wrap="wrap">
              <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                <TextInput
                  label="New announcement"
                  description="Press Enter or click Add. Messages rotate in the top bar of every page."
                  value={announcementDraft}
                  onChange={setAnnouncementDraft}
                  onEnter={addAnnouncement}
                  placeholder="e.g. Use code WELCOME10 on first order"
                  width="100%"
                />
              </div>
              <Button
                label="Add"
                variant="primary"
                size="md"
                isDisabled={!announcementDraft.trim()}
                onClick={addAnnouncement}
              />
            </Stack>

            {settings.announcementMessages.length === 0 ? (
              <EmptyListHint>
                No announcements yet - add one above to show a message bar on
                the site.
              </EmptyListHint>
            ) : (
              <VStack gap={2}>
                {settings.announcementMessages.map((msg, idx) => (
                  <Card key={idx} variant="muted" padding={2}>
                    <HStack gap={2} vAlign="center">
                      <Text
                        type="supporting"
                        color="secondary"
                        weight="semibold"
                        hasTabularNumbers
                        style={{ width: 24, textAlign: "center", flexShrink: 0 }}
                      >
                        {idx + 1}.
                      </Text>
                      <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                        <TextInput
                          label={`Announcement ${idx + 1}`}
                          isLabelHidden
                          value={msg}
                          onChange={(val) =>
                            mutate((s) => {
                              const next = [...s.announcementMessages];
                              next[idx] = val;
                              return { ...s, announcementMessages: next };
                            })
                          }
                          width="100%"
                        />
                      </div>
                      <IconButton
                        label={`Delete announcement ${idx + 1}`}
                        variant="ghost"
                        size="sm"
                        icon={
                          <Icon
                            icon={Trash2 as IconType}
                            size="sm"
                            color="error"
                          />
                        }
                        onClick={() =>
                          mutate((s) => ({
                            ...s,
                            announcementMessages: s.announcementMessages.filter(
                              (_, i) => i !== idx,
                            ),
                          }))
                        }
                      />
                    </HStack>
                  </Card>
                ))}
              </VStack>
            )}
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Hero carousel ══ */}
      {activeSection === "hero" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={`${sectionMeta.description} - ${settings.heroSlides.length} slide${settings.heroSlides.length !== 1 ? "s" : ""}`}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <Stack
              direction="horizontal"
              hAlign="between"
              vAlign="center"
              gap={3}
              wrap="wrap"
            >
              <Text
                type="supporting"
                color="secondary"
                style={{ flex: "1 1 280px" }}
              >
                Slides rotate automatically on the homepage. Use the{" "}
                <Text type="supporting" color="primary" weight="semibold">
                  position number
                </Text>{" "}
                and ↑↓ buttons to set order — position{" "}
                <Text type="supporting" color="primary" weight="semibold">
                  1
                </Text>{" "}
                shows first, then 2, 3, and so on. Inactive slides stay saved
                but hidden.
              </Text>
              <AddButton
                label="Add slide"
                onClick={() => {
                  setPendingFocusSlide(settings.heroSlides.length);
                  mutate((s) => ({
                    ...s,
                    heroSlides: [...s.heroSlides, { ...emptySlide }],
                  }));
                }}
              />
            </Stack>

            {settings.heroSlides.length === 0 && (
              <EmptyListHint>
                No slides yet - click “Add slide” to create the first homepage
                hero slide.
              </EmptyListHint>
            )}

            {settings.heroSlides.map((slide, index) => (
              <div
                key={index}
                ref={(el) => {
                  slideRefs.current[index] = el;
                }}
              >
                <ItemCard
                  title={slide.title.trim() || `Slide ${index + 1}`}
                  position={index + 1}
                  onMoveUp={() => moveHeroSlide(index, "up")}
                  onMoveDown={() => moveHeroSlide(index, "down")}
                  moveUpDisabled={index === 0}
                  moveDownDisabled={index === settings.heroSlides.length - 1}
                  badge={
                    slide.isActive === false ? (
                      <Badge variant="neutral" label="Hidden" />
                    ) : (
                      <Badge variant="success" label="Live" />
                    )
                  }
                  deleteLabel="Delete slide"
                  onDelete={() => {
                    setHeroImageFiles((prev) =>
                      remapFilesAfterRemoval(prev, index),
                    );
                    slideRefs.current.splice(index, 1);
                    mutate((s) => ({
                      ...s,
                      heroSlides: s.heroSlides.filter((_, i) => i !== index),
                    }));
                  }}
                >
                  <Toggle
                    checked={slide.isActive !== false}
                    onChange={(checked) =>
                      updateSlide(index, { isActive: checked })
                    }
                    label="Show this slide on the homepage"
                  />

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <TextInput
                      label="Title"
                      value={slide.title}
                      onChange={(val) => updateSlide(index, { title: val })}
                      placeholder="e.g. Elegance in Every Thread"
                      width="100%"
                    />
                    <TextInput
                      label="Primary button text"
                      value={slide.ctaText || ""}
                      onChange={(val) => updateSlide(index, { ctaText: val })}
                      placeholder="e.g. Shop Sarees"
                      width="100%"
                    />
                    <VStack gap={1.5}>
                      <TextInput
                        label="Primary button link"
                        value={slide.ctaLink || ""}
                        onChange={(val) => updateSlide(index, { ctaLink: val })}
                        placeholder="e.g. /shop?category=Sarees"
                        width="100%"
                      />
                      <QuickLinkChips
                        onPick={(value) =>
                          updateSlide(index, { ctaLink: value })
                        }
                      />
                    </VStack>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-1">
                      <TextInput
                        label="Secondary button text"
                        value={slide.secondaryCtaText || ""}
                        onChange={(val) =>
                          updateSlide(index, { secondaryCtaText: val })
                        }
                        placeholder="e.g. View All"
                        width="100%"
                      />
                      <TextInput
                        label="Secondary button link"
                        value={slide.secondaryCtaLink || ""}
                        onChange={(val) =>
                          updateSlide(index, { secondaryCtaLink: val })
                        }
                        placeholder="e.g. /shop"
                        width="100%"
                      />
                    </div>
                  </div>

                  <TextArea
                    label="Description"
                    rows={2}
                    value={slide.description || ""}
                    onChange={(val) =>
                      updateSlide(index, { description: val })
                    }
                    placeholder="Short supporting text under the title"
                    width="100%"
                  />

                  <ImageUploader
                    maxFiles={1}
                    aspectRatio="16:9"
                    maxSizeMB={5}
                    existingImages={
                      heroImageFiles[index]
                        ? []
                        : slide.image
                          ? [slide.image]
                          : []
                    }
                    onRemoveExisting={() => {
                      updateSlide(index, {
                        image: "",
                        imagePublicId: undefined,
                      });
                      setHeroImageFiles((prev) => ({ ...prev, [index]: null }));
                    }}
                    onChange={(files) => {
                      setHeroImageFiles((prev) => ({
                        ...prev,
                        [index]: files[0] || null,
                      }));
                      markDirty();
                    }}
                    label="Slide background image (16:9)"
                    hint="Crop 16:9 in the uploader (1920×1080+). That full frame shows on the homepage with no crop. Saves when you press Save."
                  />
                </ItemCard>
              </div>
            ))}
          </VStack>
        </StorefrontSectionPanel>
      )}

      {activeSection === "marketingEditions" && settings && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <MarketingEditionsAdminPanel
            editions={settings.marketingEditions ?? []}
            onChange={(marketingEditions) =>
              mutate((s) => ({ ...s, marketingEditions }))
            }
            editionImageFiles={marketingEditionImageFiles}
            onEditionImageFile={(index, file) => {
              setMarketingEditionImageFiles((prev) => ({
                ...prev,
                [index]: file,
              }));
              markDirty();
            }}
          />
        </StorefrontSectionPanel>
      )}

      {/* ══ Explore our house ══ */}
      {activeSection === "exploreHouse" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={5}>
            <Text type="supporting" color="secondary" as="p">
              Upload portrait images (3:4) and edit card labels. Sale appears
              first; Premium last. Links are fixed - Sale → shop offers, Premium
              → premium page.
            </Text>

            <div className="grid gap-5 md:grid-cols-2">
              <ItemCard title="Sale card">
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextInput
                    label="Title"
                    value={settings.homeExploreHouse?.saleName ?? "Sale"}
                    onChange={(val) =>
                      patchHomeExploreHouse({ saleName: val.slice(0, 48) })
                    }
                    placeholder="Sale"
                    width="100%"
                  />
                  <TextInput
                    label="Label"
                    value={
                      settings.homeExploreHouse?.saleSubtitle ?? "ON OFFER"
                    }
                    onChange={(val) =>
                      patchHomeExploreHouse({ saleSubtitle: val.slice(0, 48) })
                    }
                    placeholder="ON OFFER"
                    width="100%"
                  />
                </div>
                <ImageUploader
                  maxFiles={1}
                  aspectRatio="3:4"
                  maxSizeMB={5}
                  existingImages={
                    homeExploreHouseSaleFile
                      ? []
                      : settings.homeExploreHouse?.saleImage
                        ? [settings.homeExploreHouse.saleImage]
                        : []
                  }
                  onRemoveExisting={() => {
                    patchHomeExploreHouse({
                      saleImage: "",
                      saleImagePublicId: undefined,
                    });
                    setHomeExploreHouseSaleFile(null);
                  }}
                  onChange={(files) => {
                    setHomeExploreHouseSaleFile(files[0] || null);
                    markDirty();
                  }}
                  label="Sale image (first card)"
                  hint="Shown before category cards on homepage & shop."
                />
              </ItemCard>

              <ItemCard title="Premium card">
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextInput
                    label="Title"
                    value={settings.homeExploreHouse?.giftingName ?? "Premium"}
                    onChange={(val) =>
                      patchHomeExploreHouse({ giftingName: val.slice(0, 48) })
                    }
                    placeholder="Premium"
                    width="100%"
                  />
                  <TextInput
                    label="Label"
                    value={
                      settings.homeExploreHouse?.giftingSubtitle ??
                      "THE COLLECTION"
                    }
                    onChange={(val) =>
                      patchHomeExploreHouse({
                        giftingSubtitle: val.slice(0, 48),
                      })
                    }
                    placeholder="THE COLLECTION"
                    width="100%"
                  />
                </div>
                <ImageUploader
                  maxFiles={1}
                  aspectRatio="3:4"
                  maxSizeMB={5}
                  existingImages={
                    homeExploreHouseGiftingFile
                      ? []
                      : settings.homeExploreHouse?.giftingImage
                        ? [settings.homeExploreHouse.giftingImage]
                        : []
                  }
                  onRemoveExisting={() => {
                    patchHomeExploreHouse({
                      giftingImage: "",
                      giftingImagePublicId: undefined,
                    });
                    setHomeExploreHouseGiftingFile(null);
                  }}
                  onChange={(files) => {
                    setHomeExploreHouseGiftingFile(files[0] || null);
                    markDirty();
                  }}
                  label="Premium image (last card)"
                  hint="Links to /premium on homepage & shop."
                />
              </ItemCard>
            </div>

            <Card
              variant="muted"
              padding={4}
              style={{
                borderStyle: "dashed",
                borderWidth: 1,
                borderColor: "var(--color-border-emphasized)",
              }}
            >
              <VStack gap={1}>
                <Text type="label" color="primary">
                  Homepage label preview
                </Text>
                <Text type="supporting" color="secondary">
                  Live preview of card title + label - updates as you type.
                </Text>
                <Center style={{ paddingTop: 12 }}>
                  <HStack gap={4} vAlign="end" wrap="wrap" hAlign="center">
                    <ExploreHouseShowcaseCard
                      disableLoader
                      className="!w-[112px] !min-w-0 !max-w-[112px] !flex-none sm:!w-[128px] sm:!max-w-[128px]"
                      card={exploreHouseSalePreviewCard}
                    />
                    <ExploreHouseShowcaseCard
                      disableLoader
                      className="!w-[112px] !min-w-0 !max-w-[112px] !flex-none sm:!w-[128px] sm:!max-w-[128px]"
                      card={exploreHouseGiftingPreviewCard}
                    />
                  </HStack>
                </Center>
              </VStack>
            </Card>
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Promo & editorial ══ */}
      {activeSection === "promo" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <ImageUploader
              maxFiles={1}
              aspectRatio="16:9"
              maxSizeMB={5}
              existingImages={
                promoBgFile
                  ? []
                  : settings.promoBanner.backgroundImage
                    ? [settings.promoBanner.backgroundImage]
                    : []
              }
              onRemoveExisting={() => {
                patchPromo({
                  backgroundImage: "",
                  backgroundImagePublicId: undefined,
                });
                setPromoBgFile(null);
              }}
              onChange={(files) => {
                setPromoBgFile(files[0] || null);
                markDirty();
              }}
              label="Promo background image"
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextInput
                label="Eyebrow text"
                description="Small line above the title."
                value={settings.promoBanner.eyebrow || ""}
                onChange={(val) => patchPromo({ eyebrow: val })}
                placeholder="e.g. The House of Rani"
                width="100%"
              />
              <TextInput
                label="Title"
                value={settings.promoBanner.title || ""}
                onChange={(val) => patchPromo({ title: val })}
                placeholder="e.g. Festive-ready pieces"
                width="100%"
              />
              <TextInput
                label="Primary button text"
                value={settings.promoBanner.primaryButtonText || ""}
                onChange={(val) => patchPromo({ primaryButtonText: val })}
                placeholder="e.g. Shop New Arrivals"
                width="100%"
              />
              <VStack gap={1.5}>
                <TextInput
                  label="Primary button link"
                  value={settings.promoBanner.primaryButtonLink || ""}
                  onChange={(val) => patchPromo({ primaryButtonLink: val })}
                  placeholder="e.g. /shop?sort=-createdAt"
                  width="100%"
                />
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <QuickLinkChips
                    onPick={(value) => patchPromo({ primaryButtonLink: value })}
                  />
                  <Selector
                    label="Fill link from category"
                    isLabelHidden
                    size="sm"
                    options={categoryOptions}
                    value=""
                    placeholder="Category…"
                    onChange={(val) => {
                      if (!val) return;
                      patchPromo({
                        primaryButtonLink: `/shop?category=${encodeURIComponent(val)}`,
                      });
                    }}
                  />
                </HStack>
              </VStack>
              <TextInput
                label="Secondary button text"
                value={settings.promoBanner.secondaryButtonText || ""}
                onChange={(val) => patchPromo({ secondaryButtonText: val })}
                placeholder="e.g. Browse All"
                width="100%"
              />
              <TextInput
                label="Secondary button link"
                value={settings.promoBanner.secondaryButtonLink || ""}
                onChange={(val) => patchPromo({ secondaryButtonLink: val })}
                placeholder="e.g. /shop"
                width="100%"
              />
            </div>

            <TextArea
              label="Description"
              rows={2}
              value={settings.promoBanner.description || ""}
              onChange={(val) => patchPromo({ description: val })}
              placeholder="Short promo description"
              width="100%"
            />

            <TextInput
              label="Perks"
              description='Comma separated - each perk shows as a small highlight, e.g. “Premium fabrics, Curated colors”.'
              value={(settings.promoBanner.perks || []).join(", ")}
              onChange={(val) =>
                patchPromo({
                  perks: val
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="Premium fabrics, Curated colors, Easy to shop"
              width="100%"
            />

            {/* Editorial gallery */}
            <Card
              variant="muted"
              padding={4}
              style={{
                marginTop: 8,
                borderWidth: 1,
                borderStyle: "solid",
                borderColor: "var(--color-border-emphasized)",
              }}
            >
              <VStack gap={4}>
                <VStack gap={1}>
                  <Heading
                    level={3}
                    color="primary"
                    style={{ fontSize: "var(--font-size-base, 14px)" }}
                  >
                    Editorial image grid
                  </Heading>
                  <Text type="supporting" color="secondary">
                    Shown below the promo hero on the homepage. Upload only the
                    images you want - empty slots stay hidden. Each tile can
                    link anywhere.
                  </Text>
                </VStack>

                <Toggle
                  checked={settings.homeEditorialGallery?.isActive !== false}
                  onChange={(checked) => patchEditorial({ isActive: checked })}
                  label="Show editorial gallery on homepage"
                />

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <TextInput
                    label="Eyebrow"
                    value={settings.homeEditorialGallery?.eyebrow || ""}
                    onChange={(val) => patchEditorial({ eyebrow: val })}
                    placeholder="e.g. Editorial Edit"
                    width="100%"
                  />
                  <TextInput
                    label="Section title"
                    value={settings.homeEditorialGallery?.title || ""}
                    onChange={(val) => patchEditorial({ title: val })}
                    placeholder="Section title"
                    width="100%"
                  />
                  <TextInput
                    label="Section subtitle (optional)"
                    value={settings.homeEditorialGallery?.subtitle || ""}
                    onChange={(val) => patchEditorial({ subtitle: val })}
                    placeholder="Section subtitle"
                    width="100%"
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TextInput
                      label="Header link text"
                      value={settings.homeEditorialGallery?.ctaText || ""}
                      onChange={(val) => patchEditorial({ ctaText: val })}
                      placeholder="e.g. Shop Now"
                      width="100%"
                    />
                    <TextInput
                      label="Header link URL"
                      value={settings.homeEditorialGallery?.ctaLink || ""}
                      onChange={(val) => patchEditorial({ ctaLink: val })}
                      placeholder="e.g. /shop"
                      width="100%"
                    />
                  </div>
                </div>

                {padHomeEditorialTiles(
                  settings.homeEditorialGallery?.tiles,
                ).map((tile, index) => {
                  const tileLabels = [
                    "Large left image (desktop layout)",
                    "Top right image",
                    "Bottom right image",
                  ];
                  return (
                    <ItemCard key={index} title={tileLabels[index]!}>
                      <ImageUploader
                        maxFiles={1}
                        aspectRatio="3:4"
                        maxSizeMB={5}
                        existingImages={
                          homeEditorialTileFiles[index]
                            ? []
                            : tile.image
                              ? [tile.image]
                              : []
                        }
                        onRemoveExisting={() => {
                          patchEditorialTile(index, {
                            image: "",
                            imagePublicId: undefined,
                          });
                          setHomeEditorialTileFiles((prev) => ({
                            ...prev,
                            [index]: null,
                          }));
                        }}
                        onChange={(files) => {
                          setHomeEditorialTileFiles((prev) => ({
                            ...prev,
                            [index]: files[0] || null,
                          }));
                          markDirty();
                        }}
                        label="Tile image (3:4)"
                        hint="Saved on Save. Removing clears the old file from Cloudinary on save."
                      />
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <TextInput
                          label="Tile link"
                          value={tile.link || ""}
                          onChange={(val) =>
                            patchEditorialTile(index, { link: val })
                          }
                          placeholder="e.g. /shop?category=Sarees"
                          width="100%"
                        />
                        <TextInput
                          label="Image alt text"
                          description="Describes the image for accessibility & SEO."
                          value={tile.alt || ""}
                          onChange={(val) =>
                            patchEditorialTile(index, { alt: val })
                          }
                          placeholder="e.g. Model wearing red silk saree"
                          width="100%"
                        />
                      </div>
                    </ItemCard>
                  );
                })}
              </VStack>
            </Card>
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Blog banner ══ */}
      {activeSection === "blog" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <ImageUploader
                maxFiles={1}
                aspectRatio="4:5"
                maxSizeMB={5}
                existingImages={
                  blogMainFile
                    ? []
                    : settings.blogBanner?.mainImage
                      ? [settings.blogBanner.mainImage]
                      : []
                }
                onRemoveExisting={() => {
                  patchBlog({ mainImage: "", mainImagePublicId: undefined });
                  setBlogMainFile(null);
                }}
                onChange={(files) => {
                  setBlogMainFile(files[0] || null);
                  markDirty();
                }}
                label="Main image (portrait)"
              />

              <ImageUploader
                maxFiles={1}
                aspectRatio="1:1"
                maxSizeMB={5}
                existingImages={
                  blogSideFile
                    ? []
                    : settings.blogBanner?.sideImage
                      ? [settings.blogBanner.sideImage]
                      : []
                }
                onRemoveExisting={() => {
                  patchBlog({ sideImage: "", sideImagePublicId: undefined });
                  setBlogSideFile(null);
                }}
                onChange={(files) => {
                  setBlogSideFile(files[0] || null);
                  markDirty();
                }}
                label="Side floating image (square)"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextInput
                label="Eyebrow text"
                value={settings.blogBanner?.eyebrow || ""}
                onChange={(val) => patchBlog({ eyebrow: val })}
                placeholder="e.g. Journal & Stories"
                width="100%"
              />
              <TextInput
                label="Title"
                value={settings.blogBanner?.title || ""}
                onChange={(val) => patchBlog({ title: val })}
                placeholder="e.g. Discover the Art of Ethnic"
                width="100%"
              />
              <TextInput
                label="Button text"
                value={settings.blogBanner?.buttonText || ""}
                onChange={(val) => patchBlog({ buttonText: val })}
                placeholder="e.g. Visit Our Blog"
                width="100%"
              />
              <TextInput
                label="Button link"
                value={settings.blogBanner?.buttonLink || ""}
                onChange={(val) => patchBlog({ buttonLink: val })}
                placeholder="e.g. /blog"
                width="100%"
              />
            </div>

            <TextArea
              label="Description"
              rows={2}
              value={settings.blogBanner?.description || ""}
              onChange={(val) => patchBlog({ description: val })}
              placeholder="Short banner description"
              width="100%"
            />
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Shop banner ══ */}
      {activeSection === "shopBanner" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <Toggle
              checked={settings.shopBanner?.isActive !== false}
              onChange={(checked) => patchShopBanner({ isActive: checked })}
              label="Show this banner on the shop page"
            />

            <Text type="supporting" color="secondary" as="p">
              Prefer one full-width banner image. If the main image is set, it
              overrides the two side images.
            </Text>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextInput
                label="Title"
                value={settings.shopBanner?.title || ""}
                onChange={(val) => patchShopBanner({ title: val })}
                placeholder="e.g. Sara Ali Khan Spotted"
                width="100%"
              />
              <TextInput
                label="Subtitle"
                value={settings.shopBanner?.subtitle || ""}
                onChange={(val) => patchShopBanner({ subtitle: val })}
                placeholder="e.g. Shop all celebrity styles"
                width="100%"
              />
            </div>

            <ImageUploader
              maxFiles={1}
              aspectRatio="5:1"
              maxSizeMB={5}
              existingImages={
                shopBannerCenterFile
                  ? []
                  : settings.shopBanner?.centerImage
                    ? [settings.shopBanner.centerImage]
                    : []
              }
              onRemoveExisting={() => {
                patchShopBanner({
                  centerImage: "",
                  centerImagePublicId: undefined,
                });
                setShopBannerCenterFile(null);
              }}
              onChange={(files) => {
                setShopBannerCenterFile(files[0] || null);
                markDirty();
              }}
              label="Main full-width banner image (recommended)"
              hint="When set, this one image is used full-width on the shop banner."
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ImageUploader
                maxFiles={1}
                aspectRatio="3:4"
                maxSizeMB={5}
                existingImages={
                  shopBannerLeftFile
                    ? []
                    : settings.shopBanner?.leftImage
                      ? [settings.shopBanner.leftImage]
                      : []
                }
                onRemoveExisting={() => {
                  patchShopBanner({
                    leftImage: "",
                    leftImagePublicId: undefined,
                  });
                  setShopBannerLeftFile(null);
                }}
                onChange={(files) => {
                  setShopBannerLeftFile(files[0] || null);
                  markDirty();
                }}
                label="Left side image"
                hint="Used only when the main full-width image is not set."
              />
              <ImageUploader
                maxFiles={1}
                aspectRatio="3:4"
                maxSizeMB={5}
                existingImages={
                  shopBannerRightFile
                    ? []
                    : settings.shopBanner?.rightImage
                      ? [settings.shopBanner.rightImage]
                      : []
                }
                onRemoveExisting={() => {
                  patchShopBanner({
                    rightImage: "",
                    rightImagePublicId: undefined,
                  });
                  setShopBannerRightFile(null);
                }}
                onChange={(files) => {
                  setShopBannerRightFile(files[0] || null);
                  markDirty();
                }}
                label="Right side image"
                hint="Used only when the main full-width image is not set."
              />
            </div>
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Middle banner ══ */}
      {activeSection === "middleBanner" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <Toggle
              checked={settings.homeMiddleBanner?.isActive !== false}
              onChange={(checked) => patchMiddleBanner({ isActive: checked })}
              label="Show middle banner on homepage"
            />

            <ImageUploader
              maxFiles={1}
              aspectRatio="11:5"
              maxSizeMB={5}
              existingImages={
                homeMiddleBannerFile
                  ? []
                  : settings.homeMiddleBanner?.image
                    ? [settings.homeMiddleBanner.image]
                    : []
              }
              onRemoveExisting={() => {
                patchMiddleBanner({ image: "", imagePublicId: undefined });
                setHomeMiddleBannerFile(null);
              }}
              onChange={(files) => {
                setHomeMiddleBannerFile(files[0] || null);
                markDirty();
              }}
              label="Middle banner — mobile only (2.2:1 panoramic)"
              hint="Export exactly 1100×500 px (or any 2.2:1). Shown only below lg — matches the live mobile frame, no surprise crop if ratio is exact."
            />

            <ImageUploader
              maxFiles={1}
              aspectRatio="22:5"
              maxSizeMB={5}
              existingImages={
                homeMiddleBannerDesktopFile
                  ? []
                  : settings.homeMiddleBanner?.imageDesktop
                    ? [settings.homeMiddleBanner.imageDesktop]
                    : []
              }
              onRemoveExisting={() => {
                patchMiddleBanner({
                  imageDesktop: "",
                  imageDesktopPublicId: undefined,
                });
                setHomeMiddleBannerDesktopFile(null);
              }}
              onChange={(files) => {
                setHomeMiddleBannerDesktopFile(files[0] || null);
                markDirty();
              }}
              label="Middle banner — laptop only (4.4:1 low strip, half mobile height)"
              hint="Separate file from mobile. Export 1920×436 px (4.4:1 = same width, half height). Shown from lg+ only. Optional fallback: mobile art is cropped into this strip if empty."
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextInput
                label="Banner title"
                value={settings.homeMiddleBanner?.title || ""}
                onChange={(val) => patchMiddleBanner({ title: val })}
                placeholder="e.g. Timeless Craftsmanship"
                width="100%"
              />
              <TextInput
                label="Banner subtitle"
                description="Saved in CMS but not shown on the homepage (title + button only)."
                value={settings.homeMiddleBanner?.subtitle || ""}
                onChange={(val) => patchMiddleBanner({ subtitle: val })}
                placeholder="e.g. A modern homage to our cultural legacy."
                width="100%"
              />
              <TextInput
                label="Button text"
                value={settings.homeMiddleBanner?.linkText || ""}
                onChange={(val) => patchMiddleBanner({ linkText: val })}
                placeholder="e.g. Discover the Story"
                width="100%"
              />
              <TextInput
                label="Button link URL"
                value={settings.homeMiddleBanner?.linkUrl || ""}
                onChange={(val) => patchMiddleBanner({ linkUrl: val })}
                placeholder="e.g. /about"
                width="100%"
              />
              <Selector
                label="Text alignment"
                options={TEXT_ALIGNMENT_OPTIONS}
                value={settings.homeMiddleBanner?.textAlignment || "center"}
                onChange={(val) =>
                  patchMiddleBanner({
                    textAlignment: val as MiddleBannerFields["textAlignment"],
                  })
                }
                width="100%"
              />
              <Selector
                label="Text color"
                description="Pick light text for dark images, dark text for light images."
                options={TEXT_COLOR_OPTIONS}
                value={settings.homeMiddleBanner?.textColor || "light"}
                onChange={(val) =>
                  patchMiddleBanner({
                    textColor: val as MiddleBannerFields["textColor"],
                  })
                }
                width="100%"
              />
            </div>
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Home Premium showcase ══ */}
      {activeSection === "homePremium" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <Toggle
              checked={settings.homePremiumShowcase?.isActive !== false}
              onChange={(checked) =>
                patchHomePremiumShowcase({ isActive: checked })
              }
              label="Show Premium showcase on homepage (above blog)"
            />

            <ImageUploader
              maxFiles={1}
              aspectRatio="4:5"
              maxSizeMB={5}
              existingImages={
                homePremiumShowcaseFile
                  ? []
                  : settings.homePremiumShowcase?.image
                    ? [settings.homePremiumShowcase.image]
                    : []
              }
              onRemoveExisting={() => {
                patchHomePremiumShowcase({
                  image: "",
                  imagePublicId: undefined,
                });
                setHomePremiumShowcaseFile(null);
              }}
              onChange={(files) => {
                setHomePremiumShowcaseFile(files[0] || null);
                markDirty();
              }}
              label="Premium showcase image (portrait 4:5)"
              hint="Same Cloudinary upload flow as other storefront images. Shown left of the copy on desktop."
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextInput
                label="Pre-heading (eyebrow)"
                value={settings.homePremiumShowcase?.preHeading || ""}
                onChange={(val) =>
                  patchHomePremiumShowcase({ preHeading: val })
                }
                placeholder="e.g. The Rani Edit"
                width="100%"
              />
              <TextInput
                label="Heading"
                value={settings.homePremiumShowcase?.heading || ""}
                onChange={(val) => patchHomePremiumShowcase({ heading: val })}
                placeholder="e.g. The Premium Collection"
                width="100%"
              />
            </div>
            <TextArea
              label="Body text"
              rows={4}
              value={settings.homePremiumShowcase?.text || ""}
              onChange={(val) => patchHomePremiumShowcase({ text: val })}
              placeholder="Handwoven sarees, rare silks, loom hours…"
              width="100%"
            />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextInput
                label="Button text"
                value={settings.homePremiumShowcase?.linkText || ""}
                onChange={(val) => patchHomePremiumShowcase({ linkText: val })}
                placeholder="e.g. Explore Premium"
                width="100%"
              />
              <TextInput
                label="Button link URL"
                value={settings.homePremiumShowcase?.linkUrl || ""}
                onChange={(val) => patchHomePremiumShowcase({ linkUrl: val })}
                placeholder="/premium"
                width="100%"
              />
            </div>
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Premium audience banners ══ */}
      {activeSection === "premiumBanners" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <Stack
              direction="horizontal"
              hAlign="between"
              vAlign="center"
              gap={3}
              wrap="wrap"
            >
              <Text
                type="supporting"
                color="secondary"
                style={{ flex: "1 1 280px" }}
              >
                Storefront shows this image at{" "}
                <Text type="supporting" color="primary" weight="semibold">
                  21:9
                </Text>{" "}
                with side margins (not full screen). Crop the photo to 21:9 here
                - that exact frame is what appears on the premium page for the
                selected audience tab.
              </Text>
              <AddButton
                label="Add premium banner"
                onClick={() =>
                  mutate((s) => ({
                    ...s,
                    premiumAudienceBanners: [
                      ...(s.premiumAudienceBanners || []),
                      { audience: "all", title: "" },
                    ],
                  }))
                }
              />
            </Stack>

            {(settings.premiumAudienceBanners || []).map((banner, index) => (
              <ItemCard
                key={`premium-${index}`}
                title={`Audience Banner ${index + 1}`}
                position={index + 1}
                onMoveUp={() => movePremiumAudienceBanner(index, "up")}
                onMoveDown={() => movePremiumAudienceBanner(index, "down")}
                moveUpDisabled={index === 0}
                moveDownDisabled={
                  index === (settings.premiumAudienceBanners?.length ?? 0) - 1
                }
                deleteLabel="Delete banner"
                onDelete={() => {
                  setPremiumAudienceBannerFiles((prev) =>
                    remapFilesAfterRemoval(prev, index),
                  );
                  mutate((s) => ({
                    ...s,
                    premiumAudienceBanners: (
                      s.premiumAudienceBanners || []
                    ).filter((_, i) => i !== index),
                  }));
                }}
              >
                <Toggle
                  checked={banner.isActive !== false}
                  onChange={(checked) =>
                    patchPremiumAudienceBanner(index, { isActive: checked })
                  }
                  label="Show this banner"
                />

                <ImageUploader
                  maxFiles={1}
                  aspectRatio="21:9"
                  maxSizeMB={5}
                  existingImages={
                    premiumAudienceBannerFiles[index]
                      ? []
                      : banner.image
                        ? [banner.image]
                        : []
                  }
                  onRemoveExisting={() => {
                    patchPremiumAudienceBanner(index, {
                      image: "",
                      imagePublicId: undefined,
                    });
                    setPremiumAudienceBannerFiles((prev) => ({
                      ...prev,
                      [index]: null,
                    }));
                  }}
                  onChange={(files) => {
                    setPremiumAudienceBannerFiles((prev) => ({
                      ...prev,
                      [index]: files[0] || null,
                    }));
                    markDirty();
                  }}
                  label="Hero image (21:9 - same crop as storefront)"
                />
                <Text type="supporting" color="secondary">
                  Preview above matches the live banner frame. Avoid faces or
                  logos near the very bottom - title/subtitle overlay sits
                  there.
                </Text>

                <Selector
                  label="Target Audience"
                  options={AUDIENCE_OPTIONS}
                  value={banner.audience || "all"}
                  onChange={(val) =>
                    patchPremiumAudienceBanner(index, {
                      audience: val as NonNullable<
                        StorefrontSettings["premiumAudienceBanners"]
                      >[0]["audience"],
                    })
                  }
                  width="100%"
                />

                <TextInput
                  label="Hero Title"
                  value={banner.title || ""}
                  onChange={(val) =>
                    patchPremiumAudienceBanner(index, { title: val })
                  }
                  placeholder="e.g. The Menswear Edit"
                  width="100%"
                />

                <TextInput
                  label="Hero Subtitle"
                  value={banner.subtitle || ""}
                  onChange={(val) =>
                    patchPremiumAudienceBanner(index, { subtitle: val })
                  }
                  placeholder="e.g. Timeless kurtas for modern gentlemen."
                  width="100%"
                />
              </ItemCard>
            ))}
          </VStack>

          <div style={{ marginTop: 24 }}>
            <Divider />
          </div>

          <VStack gap={4} style={{ paddingTop: 12 }}>
            <Heading
              level={3}
              color="primary"
              style={{ fontSize: "var(--font-size-base, 14px)" }}
            >
              Premium Editorial Sections
            </Heading>

            <ItemCard title="Editorial Feature Block">
              <ImageUploader
                maxFiles={1}
                aspectRatio="4:5"
                maxSizeMB={5}
                existingImages={
                  premiumEditorialFile
                    ? []
                    : settings.premiumEditorial?.image
                      ? [settings.premiumEditorial.image]
                      : []
                }
                onRemoveExisting={() => {
                  patchPremiumEditorial({
                    image: "",
                    imagePublicId: undefined,
                  });
                  setPremiumEditorialFile(null);
                }}
                onChange={(files) => {
                  setPremiumEditorialFile(files[0] || null);
                  markDirty();
                }}
                label="Editorial Lifestyle Image"
                hint="Portrait 4:5 crop - matches the Premium page editorial block."
              />
              <TextInput
                label="Pre-Heading (Eyebrow)"
                value={settings.premiumEditorial?.preHeading || ""}
                onChange={(val) => patchPremiumEditorial({ preHeading: val })}
                placeholder="e.g. The Rani Edit"
                width="100%"
              />
              <TextInput
                label="Heading"
                value={settings.premiumEditorial?.heading || ""}
                onChange={(val) => patchPremiumEditorial({ heading: val })}
                placeholder="e.g. CRAFTED FOR THE EXTRAORDINARY"
                width="100%"
              />
              <TextArea
                label="Paragraph Description"
                rows={4}
                value={settings.premiumEditorial?.text || ""}
                onChange={(val) => patchPremiumEditorial({ text: val })}
                placeholder="Write about the legacy and artisanship..."
                width="100%"
              />
              <TextInput
                label="CTA Link Text"
                value={settings.premiumEditorial?.linkText || ""}
                onChange={(val) => patchPremiumEditorial({ linkText: val })}
                placeholder="e.g. View Collection"
                width="100%"
              />
            </ItemCard>

            <ItemCard title="Story Discovery Block">
              <ImageUploader
                maxFiles={1}
                aspectRatio="21:9"
                maxSizeMB={5}
                existingImages={
                  premiumStoryFile
                    ? []
                    : settings.premiumStory?.image
                      ? [settings.premiumStory.image]
                      : []
                }
                onRemoveExisting={() => {
                  patchPremiumStory({ image: "", imagePublicId: undefined });
                  setPremiumStoryFile(null);
                }}
                onChange={(files) => {
                  setPremiumStoryFile(files[0] || null);
                  markDirty();
                }}
                label="Story Craft Image"
              />
              <TextInput
                label="Heading"
                value={settings.premiumStory?.heading || ""}
                onChange={(val) => patchPremiumStory({ heading: val })}
                placeholder="e.g. MORE THAN A SAREE"
                width="100%"
              />
              <TextArea
                label="Story Description"
                rows={3}
                value={settings.premiumStory?.text || ""}
                onChange={(val) => patchPremiumStory({ text: val })}
                placeholder="Write the secondary brand messaging..."
                width="100%"
              />
            </ItemCard>

            <ItemCard title="Final Journey CTA">
              <TextInput
                label="Heading"
                value={settings.premiumFinalCta?.heading || ""}
                onChange={(val) => patchPremiumFinalCta({ heading: val })}
                placeholder="e.g. DISCOVER THE RANI PREMIUM EDIT"
                width="100%"
              />
              <TextInput
                label="Subtext"
                value={settings.premiumFinalCta?.text || ""}
                onChange={(val) => patchPremiumFinalCta({ text: val })}
                placeholder="e.g. Exceptional pieces, thoughtfully curated for your legacy."
                width="100%"
              />
              <TextInput
                label="Primary button text"
                value={settings.premiumFinalCta?.linkText || ""}
                onChange={(val) => patchPremiumFinalCta({ linkText: val })}
                placeholder="e.g. Explore Collection"
                width="100%"
              />
            </ItemCard>
          </VStack>
        </StorefrontSectionPanel>
      )}

      {/* ══ Footer & contact ══ */}
      {activeSection === "footer" && (
        <StorefrontSectionPanel
          title={sectionMeta.label}
          description={sectionMeta.description}
          icon={sectionMeta.icon}
        >
          <VStack gap={4}>
            <TextArea
              label="Footer description"
              rows={2}
              value={settings.footer.description || ""}
              onChange={(val) => patchFooter({ description: val })}
              placeholder="Celebrating the queen in every woman"
              width="100%"
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <TextInput
                label="Contact address"
                value={settings.footer.contactAddress || ""}
                onChange={(val) => patchFooter({ contactAddress: val })}
                placeholder="Street, city, state, PIN"
                width="100%"
              />
              <TextInput
                label="Contact phone"
                type="tel"
                value={settings.footer.contactPhone || ""}
                onChange={(val) => patchFooter({ contactPhone: val })}
                placeholder="+91 98765 43210"
                width="100%"
              />
              <TextInput
                label="Contact email"
                type="email"
                value={settings.footer.contactEmail || ""}
                onChange={(val) => patchFooter({ contactEmail: val })}
                placeholder="hello@example.com"
                width="100%"
              />
              <NumberInput
                label="Category links to show"
                description="How many category links appear in the footer list."
                min={1}
                max={12}
                isIntegerOnly
                hasNumberSteppers
                value={settings.footer.categoryLimit || 5}
                onChange={(val) => patchFooter({ categoryLimit: val || 5 })}
                width="100%"
              />
            </div>

            <Card variant="muted" padding={4}>
              <VStack gap={3}>
                <Text type="label" color="secondary">
                  Social links
                </Text>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <TextInput
                    label="Pinterest URL"
                    value={settings.footer.pinterestUrl || ""}
                    onChange={(val) => patchFooter({ pinterestUrl: val })}
                    placeholder="https://pinterest.com/…"
                    width="100%"
                  />
                  <TextInput
                    label="Facebook URL"
                    value={settings.footer.facebookUrl || ""}
                    onChange={(val) => patchFooter({ facebookUrl: val })}
                    placeholder="https://facebook.com/…"
                    width="100%"
                  />
                  <TextInput
                    label="Instagram URL"
                    value={settings.footer.instagramUrl || ""}
                    onChange={(val) => patchFooter({ instagramUrl: val })}
                    placeholder="https://instagram.com/…"
                    width="100%"
                  />
                  <TextInput
                    label="Twitter / X URL"
                    value={settings.footer.twitterUrl || ""}
                    onChange={(val) => patchFooter({ twitterUrl: val })}
                    placeholder="https://x.com/…"
                    width="100%"
                  />
                  <TextInput
                    label="YouTube URL"
                    value={settings.footer.youtubeUrl || ""}
                    onChange={(val) => patchFooter({ youtubeUrl: val })}
                    placeholder="https://youtube.com/…"
                    width="100%"
                  />
                </div>
              </VStack>
            </Card>
          </VStack>
        </StorefrontSectionPanel>
      )}
    </StorefrontAdminShell>
  );
}
