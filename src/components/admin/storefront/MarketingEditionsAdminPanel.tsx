"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import {
  DateTimeInput,
  type ISODateTimeString,
} from "@astryxdesign/core/DateTimeInput";
import { AstryxEmptyCard } from "@/components/admin/astryx";
import type { MarketingEdition } from "@/types";
import {
  editionShopHref,
  normalizeMarketingEditionSlug,
} from "@/lib/marketingEditions";
import ExploreHouseShowcaseCard from "@/components/home/ExploreHouseShowcaseCard";
import ImageUploader from "@/components/ui/ImageUploader";

const ACCENTS: NonNullable<MarketingEdition["accent"]>[] = [
  "gold",
  "rose",
  "festive",
  "emerald",
  "ink",
];

const ACCENT_OPTIONS = ACCENTS.map((a) => ({ value: a, label: a }));

function emptyEdition(): MarketingEdition {
  return {
    slug: "",
    label: "",
    filterLabel: "",
    accent: "gold",
    isActive: true,
    showOnCard: true,
    showInFilter: true,
    showInExploreHouse: false,
    exploreName: "",
    exploreSubtitle: "THE EDIT",
    exploreImage: "",
    shopLink: "",
    sortOrder: 0,
    seoTitle: "",
    seoDescription: "",
    indexable: true,
  };
}

type Props = {
  editions: MarketingEdition[];
  onChange: (next: MarketingEdition[]) => void;
  editionImageFiles: Record<number, File | null>;
  onEditionImageFile: (index: number, file: File | null) => void;
};

function newRowKey(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `edition-${Date.now()}-${Math.random()}`
  );
}

export default function MarketingEditionsAdminPanel({
  editions,
  onChange,
  editionImageFiles,
  onEditionImageFile,
}: Props) {
  /** Stable keys — never tie to slug/label or inputs remount every keystroke. */
  const [rowKeys, setRowKeys] = useState<string[]>([]);

  useEffect(() => {
    setRowKeys((prev) => {
      if (editions.length === prev.length) return prev;
      if (editions.length > prev.length) {
        const added = Array.from(
          { length: editions.length - prev.length },
          () => newRowKey(),
        );
        return [...prev, ...added];
      }
      return prev.slice(0, editions.length);
    });
  }, [editions.length]);

  const patch = (index: number, patchRow: Partial<MarketingEdition>) => {
    onChange(
      editions.map((row, i) => (i === index ? { ...row, ...patchRow } : row)),
    );
  };

  const addRow = () => {
    setRowKeys((prev) => [...prev, newRowKey()]);
    onChange([...editions, emptyEdition()]);
  };

  const removeRow = (index: number) => {
    setRowKeys((prev) => prev.filter((_, i) => i !== index));
    onChange(editions.filter((_, i) => i !== index));
    onEditionImageFile(index, null);
  };

  return (
    <VStack gap={5}>
      <Text type="body" color="secondary" as="p">
        Tyohar edits, limited drops, or &quot;New&quot; campaigns. Product pe
        same{" "}
        <Text type="body" color="primary" weight="semibold">
          tag slug
        </Text>{" "}
        add karo (Product → Category &amp; tags). Band off karne ke liye{" "}
        <Text type="body" color="primary" weight="semibold">
          Active
        </Text>{" "}
        band karo ya date pass karo.
      </Text>

      {editions.length === 0 ? (
        <AstryxEmptyCard
          title='Abhi koi marketing edit nahi. Neeche "Add edition" dabao.'
          isCompact
        />
      ) : null}

      {editions.map((row, index) => {
        const slug = normalizeMarketingEditionSlug(row.slug || row.label);
        const shopHref =
          String(row.shopLink || "").trim() || editionShopHref(slug || "slug");
        const previewImage = editionImageFiles[index]
          ? URL.createObjectURL(editionImageFiles[index]!)
          : row.exploreImage;

        return (
          <Card
            key={rowKeys[index] ?? `edition-fallback-${index}`}
            padding={0}
            className="astryx-section-card"
            style={{ overflow: "hidden" }}
          >
            <div
              style={{
                paddingInline: "var(--spacing-5, 20px)",
                paddingBlock: "var(--spacing-3, 12px)",
                backgroundColor: "var(--color-background-muted)",
              }}
            >
              <Stack
                direction="horizontal"
                hAlign="between"
                vAlign="start"
                gap={3}
              >
                <VStack gap={0.5} style={{ minWidth: 0 }}>
                  <Heading
                    level={3}
                    color="primary"
                    style={{ fontSize: "var(--font-size-base, 15px)" }}
                  >
                    {row.label || `Edition ${index + 1}`}
                  </Heading>
                  <Text
                    type="code"
                    color="secondary"
                    style={{ fontSize: "12px" }}
                  >
                    tag: {slug || "—"} · shop: {shopHref}
                  </Text>
                </VStack>
                <IconButton
                  label="Remove edition"
                  variant="ghost"
                  size="sm"
                  icon={
                    <Icon
                      icon={Trash2 as IconType}
                      size="sm"
                      color="error"
                    />
                  }
                  onClick={() => removeRow(index)}
                />
              </Stack>
            </div>
            <Divider />

            <div style={{ padding: "var(--spacing-5, 20px)" }}>
              <div className="astryx-grid-2">
                <VStack gap={3}>
                  <TextInput
                    label="Card badge label"
                    value={row.label}
                    onChange={(label) => {
                      patch(index, {
                        label,
                        slug: row.slug
                          ? row.slug
                          : normalizeMarketingEditionSlug(label),
                      });
                    }}
                    placeholder="Tyohar Edit"
                    width="100%"
                  />
                  <TextInput
                    label="Tag slug (product tags)"
                    value={row.slug}
                    onChange={(val) => patch(index, { slug: val })}
                    onBlur={(e) =>
                      patch(index, {
                        slug: normalizeMarketingEditionSlug(
                          (e.target as HTMLInputElement).value,
                        ),
                      })
                    }
                    placeholder="tyohar-edit"
                    width="100%"
                    controlStyle={{
                      fontFamily:
                        "var(--font-family-mono, ui-monospace, monospace)",
                    }}
                  />
                  <TextInput
                    label="Shop filter label"
                    value={row.filterLabel || ""}
                    onChange={(val) => patch(index, { filterLabel: val })}
                    placeholder="Same as badge or longer name"
                    width="100%"
                  />
                  <Selector
                    label="Accent"
                    options={ACCENT_OPTIONS}
                    value={row.accent || "gold"}
                    onChange={(val) =>
                      patch(index, {
                        accent: val as MarketingEdition["accent"],
                      })
                    }
                    width="100%"
                  />
                  <TextInput
                    label="SEO title (Google)"
                    value={row.seoTitle || ""}
                    onChange={(val) => patch(index, { seoTitle: val })}
                    placeholder="Optional — defaults from label"
                    width="100%"
                  />
                  <TextArea
                    label="SEO description"
                    value={row.seoDescription || ""}
                    onChange={(val) => patch(index, { seoDescription: val })}
                    placeholder="Optional — India delivery, returns, festive edit…"
                    rows={3}
                    width="100%"
                  />
                  <TextInput
                    label="Custom shop link (optional)"
                    value={row.shopLink || ""}
                    onChange={(val) => patch(index, { shopLink: val })}
                    placeholder={editionShopHref(slug || "tyohar-edit")}
                    width="100%"
                    controlStyle={{
                      fontFamily:
                        "var(--font-family-mono, ui-monospace, monospace)",
                    }}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <DateTimeInput
                      label="Start (optional)"
                      presentation="native"
                      hasClear
                      value={
                        row.startsAt
                          ? (row.startsAt.slice(0, 16) as ISODateTimeString)
                          : undefined
                      }
                      onChange={(val) =>
                        patch(index, {
                          startsAt: val ? new Date(val).toISOString() : undefined,
                        })
                      }
                      width="100%"
                    />
                    <DateTimeInput
                      label="End (optional)"
                      presentation="native"
                      hasClear
                      value={
                        row.endsAt
                          ? (row.endsAt.slice(0, 16) as ISODateTimeString)
                          : undefined
                      }
                      onChange={(val) =>
                        patch(index, {
                          endsAt: val ? new Date(val).toISOString() : undefined,
                        })
                      }
                      width="100%"
                    />
                  </div>
                  <HStack gap={2} wrap="wrap" style={{ paddingTop: 4 }}>
                    {(
                      [
                        ["isActive", "Active"],
                        ["showOnCard", "Card badge"],
                        ["showInFilter", "Shop filter"],
                        ["showInExploreHouse", "Explore carousel"],
                        ["indexable", "Google index"],
                      ] as const
                    ).map(([key, label]) => (
                      <ToggleButton
                        key={key}
                        label={label}
                        size="sm"
                        isPressed={row[key] !== false}
                        onPressedChange={(pressed) =>
                          patch(index, { [key]: pressed })
                        }
                      />
                    ))}
                  </HStack>
                </VStack>

                <VStack gap={3}>
                  <Text type="label" color="secondary">
                    Explore Our House card (optional)
                  </Text>
                  <TextInput
                    label="Carousel title"
                    value={row.exploreName || ""}
                    onChange={(val) => patch(index, { exploreName: val })}
                    width="100%"
                  />
                  <TextInput
                    label="Subtitle"
                    value={row.exploreSubtitle || ""}
                    onChange={(val) => patch(index, { exploreSubtitle: val })}
                    width="100%"
                  />
                  <ImageUploader
                    maxFiles={1}
                    aspectRatio="3:4"
                    existingImages={
                      editionImageFiles[index]
                        ? []
                        : row.exploreImage
                          ? [row.exploreImage]
                          : []
                    }
                    onRemoveExisting={() => {
                      patch(index, {
                        exploreImage: "",
                        exploreImagePublicId: undefined,
                      });
                      onEditionImageFile(index, null);
                    }}
                    onChange={(files) =>
                      onEditionImageFile(index, files[0] || null)
                    }
                    label="Carousel image"
                    hint="3:4 portrait — home & shop Explore strip"
                  />
                  {row.showInExploreHouse && previewImage ? (
                    <Center style={{ paddingTop: 8 }}>
                      <ExploreHouseShowcaseCard
                        disableLoader={Boolean(editionImageFiles[index])}
                        card={{
                          id: slug || `preview-${index}`,
                          name: row.exploreName || row.label || "Preview",
                          subtitle: (
                            row.exploreSubtitle || "THE EDIT"
                          ).toUpperCase(),
                          href: shopHref,
                          image: previewImage,
                        }}
                      />
                    </Center>
                  ) : null}
                </VStack>
              </div>
            </div>
          </Card>
        );
      })}

      <div>
        <Button
          label="Add edition"
          variant="secondary"
          icon={<Icon icon={Plus as IconType} size="sm" />}
          onClick={addRow}
        />
      </div>
    </VStack>
  );
}
