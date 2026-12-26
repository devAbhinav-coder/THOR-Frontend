"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Divider } from "@astryxdesign/core/Divider";
import { Text } from "@astryxdesign/core/Text";
import { Icon, type IconType } from "@astryxdesign/core/Icon";

type Props = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  tone?: "default" | "brand" | "red" | "amber";
  children: ReactNode;
  footer?: ReactNode;
  /** Prevent closing while a request is in flight */
  busy?: boolean;
  size?: "sm" | "md" | "lg";
};

const TONE_STYLE: Record<
  NonNullable<Props["tone"]>,
  { backgroundColor: string; color: string; border: string }
> = {
  default: {
    backgroundColor: "var(--color-background-muted)",
    color: "var(--color-text-secondary)",
    border: "1px solid var(--color-border)",
  },
  brand: {
    backgroundColor: "var(--color-background-muted)",
    color: "var(--color-text-primary)",
    border: "1px solid var(--color-border-emphasized)",
  },
  red: {
    backgroundColor: "var(--color-background-error-muted, var(--color-background-muted))",
    color: "var(--color-text-error)",
    border: "1px solid var(--color-border-error)",
  },
  amber: {
    backgroundColor: "var(--color-background-warning-muted, var(--color-background-muted))",
    color: "var(--color-text-warning)",
    border: "1px solid var(--color-border-warning)",
  },
};

const WIDTH: Record<NonNullable<Props["size"]>, number> = {
  sm: 448,
  md: 520,
  lg: 672,
};

/** Astryx Dialog shell for admin order modals. */
export default function AdminOrderModalShell({
  open,
  onClose,
  title,
  eyebrow,
  description,
  icon: IconComp,
  tone = "default",
  children,
  footer,
  busy,
  size = "md",
}: Props) {
  return (
    <Dialog
      isOpen={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      purpose={busy ? "required" : "form"}
      width={WIDTH[size]}
      padding={0}
    >
      <VStack gap={0} style={{ maxHeight: "90dvh", overflow: "hidden" }}>
        <div
          style={{
            paddingInline: "var(--spacing-5, 20px)",
            paddingBlock: "var(--spacing-4, 16px)",
          }}
        >
          <DialogHeader
            title={title}
            subtitle={
              eyebrow || description ? (
                <span>
                  {eyebrow ? (
                    <Text
                      type="supporting"
                      weight="semibold"
                      color="secondary"
                      as="span"
                      style={{ display: "block", marginBottom: 2 }}
                    >
                      {eyebrow}
                    </Text>
                  ) : null}
                  {description}
                </span>
              ) : undefined
            }
            startContent={
              IconComp ? (
                <span
                  aria-hidden
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 36,
                    height: 36,
                    borderRadius: "var(--radius-element, 8px)",
                    flexShrink: 0,
                    ...TONE_STYLE[tone],
                  }}
                >
                  <Icon icon={IconComp as IconType} size="sm" />
                </span>
              ) : undefined
            }
            onOpenChange={(next) => {
              if (!next && !busy) onClose();
            }}
          />
        </div>
        <Divider />
        <div
          style={{
            padding: "var(--spacing-5, 20px)",
            overflowY: "auto",
            flex: "1 1 auto",
          }}
        >
          {children}
        </div>
        {footer ? (
          <>
            <Divider />
            <div
              style={{
                paddingInline: "var(--spacing-5, 20px)",
                paddingBlock: "var(--spacing-4, 16px)",
                backgroundColor: "var(--color-background-muted)",
              }}
            >
              <HStack gap={3} hAlign="end" vAlign="center">
                {footer}
              </HStack>
            </div>
          </>
        ) : null}
      </VStack>
    </Dialog>
  );
}

export const modalInputClass =
  "w-full h-10 px-3 border border-[var(--color-border)] rounded-[var(--radius-element,8px)] text-sm bg-[var(--color-background-surface)] text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-border-emphasized)] transition-colors";
export const modalLabelClass =
  "block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5";
