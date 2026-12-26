"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ExternalLink, Save, Store } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { HStack, VStack, Stack } from "@astryxdesign/core/Layout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  STOREFRONT_SECTION_GROUPS,
  STOREFRONT_SECTIONS,
  type StorefrontSectionId,
} from "./storefrontSections";

type Props = {
  activeSection: StorefrontSectionId;
  onSectionChange: (id: StorefrontSectionId) => void;
  onSave: () => void;
  isSaving: boolean;
  /** True when there are unsaved edits - shows a warning chip next to Save. */
  isDirty?: boolean;
  children: React.ReactNode;
};

export default function StorefrontAdminShell({
  activeSection,
  onSectionChange,
  onSave,
  isSaving,
  isDirty = false,
  children,
}: Props) {
  const activeMeta = STOREFRONT_SECTIONS.find((s) => s.id === activeSection);

  return (
    <div
      className="astryx-admin-page"
      style={{
        maxWidth: 1200,
        paddingBottom: "max(6.5rem, env(safe-area-inset-bottom))",
      }}
    >
      <VStack gap={5}>
        {/* Header */}
        <AdminPageHeader
          title="Website appearance"
          description="Edit banners, homepage sections, Premium Edit, and site-wide content"
          actions={
            <Button
              as={Link}
              href="/"
              target="_blank"
              label="Preview site"
              variant="secondary"
              size="md"
              icon={<Icon icon={Store as IconType} size="sm" />}
              endContent={<Icon icon={ExternalLink as IconType} size="xsm" />}
            />
          }
        />

        {/* Sticky toolbar: section tabs + save */}
        <div
          className="astryx-sticky-surface"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 30,
            backgroundColor: "var(--color-background-wash)",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <Stack
            direction="horizontal"
            vAlign="center"
            gap={2}
            style={{ paddingBlock: "var(--spacing-2, 8px)" }}
          >
            <div
              role="tablist"
              aria-label="Storefront sections"
              data-lenis-prevent
              style={{
                display: "flex",
                minWidth: 0,
                flex: "1 1 auto",
                alignItems: "center",
                gap: "var(--spacing-1_5, 6px)",
                overflowX: "auto",
                scrollbarWidth: "none",
              }}
            >
              {STOREFRONT_SECTION_GROUPS.map((group, groupIdx) => {
                const items = STOREFRONT_SECTIONS.filter(
                  (s) => s.group === group,
                );
                return (
                  <HStack
                    key={group}
                    gap={1.5}
                    vAlign="center"
                    style={{ flexShrink: 0 }}
                  >
                    {groupIdx > 0 && (
                      <div style={{ height: 18, paddingInline: 4 }}>
                        <Divider orientation="vertical" />
                      </div>
                    )}
                    <Text
                      type="supporting"
                      color="secondary"
                      weight="medium"
                      style={{
                        fontSize: "12px",
                        paddingInline: 4,
                        whiteSpace: "nowrap",
                        opacity: 0.78,
                      }}
                    >
                      {group}
                    </Text>
                    {items.map((section) => (
                      <SectionTab
                        key={section.id}
                        label={section.label}
                        icon={section.icon}
                        isActive={activeSection === section.id}
                        onClick={() => onSectionChange(section.id)}
                      />
                    ))}
                  </HStack>
                );
              })}
            </div>

            {/* Save - always visible while scrolling (desktop / tablet) */}
            <div className="hidden shrink-0 items-center gap-2 pl-2 sm:flex">
              <HStack gap={2} vAlign="center">
                {isDirty && !isSaving && (
                  <Badge
                    variant="warning"
                    icon={
                      <StatusDot
                        variant="warning"
                        label="Unsaved"
                        isPulsing
                      />
                    }
                    label="Unsaved"
                  />
                )}
                <SaveButton
                  onSave={onSave}
                  isSaving={isSaving}
                  isDirty={isDirty}
                />
              </HStack>
            </div>
          </Stack>
        </div>

        {/* Active section hint */}
        {activeMeta && (
          <Text type="supporting" color="secondary" as="p">
            Editing{" "}
            <Text type="supporting" color="primary" weight="semibold">
              {activeMeta.label}
            </Text>
            {" · "}
            {activeMeta.description}
          </Text>
        )}

        {/* Section content - only one panel mounted at a time */}
        <div key={activeSection} className="astryx-panel-switch">
          {children}
        </div>
      </VStack>

      {/* Mobile save bar - fixed at bottom so Save is always one tap away */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 sm:hidden"
        style={{
          borderTop: "1px solid var(--color-border)",
          backgroundColor: "var(--color-background-surface)",
          paddingInline: "var(--spacing-4, 16px)",
          paddingTop: "var(--spacing-3, 12px)",
          paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))",
          boxShadow: "var(--shadow-low, 0 -2px 10px -2px rgba(0, 0, 0, 0.06))",
        }}
      >
        <HStack gap={3} vAlign="center" hAlign="between">
          <div style={{ minWidth: 0, flex: "1 1 auto" }}>
            {isDirty && !isSaving ? (
              <HStack gap={1.5} vAlign="center">
                <StatusDot
                  variant="warning"
                  label="Unsaved changes"
                  isPulsing
                />
                <Text
                  type="supporting"
                  weight="medium"
                  style={{ color: "var(--color-text-warning)" }}
                >
                  Unsaved changes
                </Text>
              </HStack>
            ) : (
              <Text type="supporting" color="secondary" maxLines={1}>
                {isSaving ? "Saving changes…" : "All changes saved"}
              </Text>
            )}
          </div>
          <SaveButton onSave={onSave} isSaving={isSaving} isDirty={isDirty} />
        </HStack>
      </div>
    </div>
  );
}

function SaveButton({
  onSave,
  isSaving,
  isDirty,
}: {
  onSave: () => void;
  isSaving: boolean;
  isDirty: boolean;
}) {
  return (
    <Button
      label={isSaving ? "Saving…" : "Save changes"}
      variant={isDirty ? "primary" : "secondary"}
      size="md"
      isDisabled={isSaving}
      isLoading={isSaving}
      icon={<Icon icon={Save as IconType} size="sm" />}
      onClick={onSave}
    />
  );
}

function SectionTab({
  label,
  icon,
  isActive,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      role="tab"
      aria-selected={isActive}
      label={label}
      variant={isActive ? "secondary" : "ghost"}
      size="sm"
      icon={
        <Icon
          icon={icon as IconType}
          size="sm"
          color={isActive ? "primary" : "secondary"}
        />
      }
      onClick={onClick}
      style={{
        whiteSpace: "nowrap",
        flexShrink: 0,
        fontWeight: isActive ? 600 : 400,
        backgroundColor: isActive
          ? "var(--color-background-surface)"
          : "transparent",
        border: isActive
          ? "1px solid var(--color-border-emphasized)"
          : "1px solid transparent",
        boxShadow: isActive
          ? "var(--shadow-low, 0 1px 2px rgba(0, 0, 0, 0.05))"
          : "none",
      }}
    />
  );
}
