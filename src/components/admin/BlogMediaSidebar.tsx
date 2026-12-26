"use client";

import { Plus, Star, Upload, ImageIcon, Columns2 } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { useState } from "react";
import type { GalleryRow } from "./BlogImageGalleryEditor";
import { contentHasImageMarker } from "@/lib/blogImageMarkers";
import { imageRowPartner, imageInStoryRow } from "@/lib/blogStoryPlanner";
import BlogImageShapePicker from "./BlogImageShapePicker";
import type { BlogImageLayout } from "@/types";

type Props = {
  rows: GalleryRow[];
  content: string;
  onSetCover: (index: number) => void;
  onInsertInStory: (index: number) => void;
  onInsertRow?: (a: number, b: number) => void;
  onOpenMediaLibrary: () => void;
  onUploadClick: () => void;
  onLayoutChange: (index: number, layout: BlogImageLayout) => void;
  onCaptionChange: (index: number, caption: string) => void;
  maxImages?: number;
};

export default function BlogMediaSidebar({
  rows,
  content,
  onSetCover,
  onInsertInStory,
  onInsertRow,
  onOpenMediaLibrary,
  onUploadClick,
  onLayoutChange,
  onCaptionChange,
  maxImages = 10,
}: Props) {
  const [selectedPartners, setSelectedPartners] = useState<
    Record<number, string>
  >({});
  const coverIdx = rows.findIndex((r) => r.placement === "cover");
  const storyRows = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => row.placement !== "cover");

  return (
    <aside>
      <VStack gap={4}>
        {/* Featured Cover Card */}
        <Card padding={4} className="astryx-section-card">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <Text type="label" weight="semibold" color="primary">
                Featured image
              </Text>
              {coverIdx >= 0 ? (
                <Badge
                  variant="neutral"
                  icon={<Icon icon={Star as IconType} size="xsm" />}
                  label="Cover"
                />
              ) : null}
            </HStack>

            {coverIdx >= 0 ? (
              (() => {
                const row = rows[coverIdx];
                const url = row.kind === "existing" ? row.url : row.preview;
                return (
                  <VStack gap={2}>
                    <div
                      style={{
                        position: "relative",
                        aspectRatio: "16 / 10",
                        borderRadius: "var(--radius-element, 8px)",
                        overflow: "hidden",
                        backgroundColor: "var(--color-background-muted)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt="Featured"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    </div>
                    <Text type="supporting" color="secondary">
                      Hero banner at top of article - not inserted in story body.
                    </Text>
                  </VStack>
                );
              })()
            ) : (
              <Text type="supporting" color="secondary">
                Upload an image to set the featured cover.
              </Text>
            )}
          </VStack>
        </Card>

        {/* Media Grid Card */}
        <Card padding={4} className="astryx-section-card">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center" gap={2}>
              <Text type="label" weight="semibold" color="primary" hasTabularNumbers>
                Media ({rows.length}/{maxImages})
              </Text>
              <Button
                label="Library"
                variant="ghost"
                size="sm"
                onClick={onOpenMediaLibrary}
              />
            </HStack>

            <Text type="supporting" color="secondary">
              Click thumbnail to insert at cursor in editor.
            </Text>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "var(--spacing-2, 8px)",
              }}
            >
              {rows.map((row, index) => {
                const url = row.kind === "existing" ? row.url : row.preview;
                const inStory = contentHasImageMarker(index, content);
                const isCover = row.placement === "cover";
                return (
                  <div
                    key={index}
                    className="astryx-interactive-card"
                    style={{
                      position: "relative",
                      borderRadius: "var(--radius-element, 8px)",
                      overflow: "hidden",
                      border: `1px solid ${
                        isCover
                          ? "var(--color-border-emphasized)"
                          : inStory
                            ? "var(--color-border-success)"
                            : "var(--color-border)"
                      }`,
                      backgroundColor: "var(--color-background-muted)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => !isCover && onInsertInStory(index)}
                      disabled={isCover}
                      title={
                        isCover
                          ? "Featured cover"
                          : inStory
                            ? "Already in story"
                            : "Insert at cursor"
                      }
                      style={{
                        display: "block",
                        width: "100%",
                        aspectRatio: "1 / 1",
                        position: "relative",
                        cursor: isCover ? "default" : "pointer",
                        border: "none",
                        padding: 0,
                        background: "transparent",
                      }}
                    >
                      {url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={url}
                          alt=""
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icon icon={ImageIcon as IconType} size="md" color="secondary" />
                        </div>
                      )}
                      <span
                        style={{
                          position: "absolute",
                          bottom: 0,
                          insetInline: 0,
                          backgroundColor: "rgba(17, 17, 17, 0.72)",
                          color: "#ffffff",
                          fontSize: 11,
                          fontWeight: 500,
                          textAlign: "center",
                          paddingBlock: 3,
                        }}
                      >
                        #{index + 1}
                        {isCover ? " · Cover" : inStory ? " · In story" : ""}
                      </span>
                    </button>

                    {!isCover && (
                      <div style={{ position: "absolute", top: 6, right: 6 }}>
                        <Button
                          label="Set as featured cover"
                          variant="secondary"
                          size="sm"
                          isIconOnly
                          tooltip="Set as featured cover"
                          onClick={() => onSetCover(index)}
                          icon={<Icon icon={Star as IconType} size="xsm" />}
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {rows.length < maxImages && (
                <button
                  type="button"
                  onClick={onUploadClick}
                  style={{
                    aspectRatio: "1 / 1",
                    borderRadius: "var(--radius-element, 8px)",
                    border: "1px dashed var(--color-border-emphasized)",
                    backgroundColor: "var(--color-background-muted)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    cursor: "pointer",
                    color: "var(--color-text-secondary)",
                    transition: "background-color 150ms ease, border-color 150ms ease",
                  }}
                >
                  <Icon icon={Plus as IconType} size="md" color="secondary" />
                  <Text type="supporting" color="secondary" weight="medium">
                    Upload
                  </Text>
                </button>
              )}
            </div>

            <Button
              label="Add Media"
              variant="primary"
              size="sm"
              width="100%"
              icon={<Icon icon={Upload as IconType} size="sm" />}
              onClick={onOpenMediaLibrary}
            />
          </VStack>
        </Card>

        {/* Image shape inspector */}
        {storyRows.length > 0 && (
          <Card padding={4} className="astryx-section-card">
            <VStack gap={4}>
              <Text type="label" weight="semibold" color="primary">
                Image shape
              </Text>

              {storyRows.map(({ row, index }) => {
                const url = row.kind === "existing" ? row.url : row.preview;
                const rowPartner = imageRowPartner(content, index);
                const inRow = imageInStoryRow(content, index);
                const partnerOptions = rows
                  .map((r, i) => ({ r, i }))
                  .filter(
                    ({ i }) =>
                      i !== index &&
                      rows[i].placement !== "cover" &&
                      !imageInStoryRow(content, i),
                  );

                return (
                  <Card key={index} variant="muted" padding={3}>
                    <VStack gap={3}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <span
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: "var(--radius-inner, 4px)",
                            overflow: "hidden",
                            backgroundColor: "var(--color-background-surface)",
                            border: "1px solid var(--color-border)",
                            flexShrink: 0,
                          }}
                        >
                          {url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={url}
                              alt=""
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          ) : null}
                        </span>
                        <Text type="label" weight="semibold" hasTabularNumbers>
                          Image #{index + 1}
                        </Text>
                        {inRow && rowPartner !== null && (
                          <Badge
                            variant="neutral"
                            label={`Paired with #${rowPartner + 1}`}
                          />
                        )}
                      </HStack>

                      <BlogImageShapePicker
                        compact
                        value={row.layout}
                        onChange={(layout) => onLayoutChange(index, layout)}
                        previewUrl={url}
                      />

                      {inRow && (
                        <Text type="supporting" color="secondary">
                          Shape applies to both images in the side-by-side row.
                        </Text>
                      )}

                      {row.layout === "split" && !inRow && (
                        <VStack gap={2}>
                          <Divider />
                          <Text type="supporting" weight="semibold" color="primary">
                            Split options
                          </Text>
                          <TextArea
                            label="Text side (caption)"
                            value={row.caption}
                            onChange={(val) => onCaptionChange(index, val)}
                            rows={2}
                            placeholder="Quote or description for the right panel…"
                            width="100%"
                          />
                          {partnerOptions.length > 0 && onInsertRow && (
                            <VStack gap={2}>
                              <HStack gap={2} vAlign="end">
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <Selector
                                    label="Or pair with another image"
                                    placeholder="Choose image…"
                                    options={partnerOptions.map(({ i }) => ({
                                      value: String(i),
                                      label: `Image #${i + 1}`,
                                    }))}
                                    value={selectedPartners[index] || undefined}
                                    onChange={(val) =>
                                      setSelectedPartners((prev) => ({
                                        ...prev,
                                        [index]: val,
                                      }))
                                    }
                                    width="100%"
                                  />
                                </div>
                                <Button
                                  label="Insert row"
                                  variant="secondary"
                                  size="sm"
                                  icon={<Icon icon={Columns2 as IconType} size="xsm" />}
                                  isDisabled={!selectedPartners[index]}
                                  onClick={() => {
                                    const partner = Number(selectedPartners[index]);
                                    if (!Number.isNaN(partner) && partner >= 0) {
                                      onInsertRow(index, partner);
                                    }
                                  }}
                                />
                              </HStack>
                              <Text type="supporting" color="secondary">
                                Inserts both images side-by-side in the editor.
                              </Text>
                            </VStack>
                          )}
                        </VStack>
                      )}
                    </VStack>
                  </Card>
                );
              })}
            </VStack>
          </Card>
        )}
      </VStack>
    </aside>
  );
}
