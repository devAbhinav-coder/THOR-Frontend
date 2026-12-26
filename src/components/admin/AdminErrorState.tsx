"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { Icon, type IconType } from "@astryxdesign/core/Icon";

type AdminErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
};

export default function AdminErrorState({
  title = "Couldn't load data",
  message = "Check your connection and API URL, then try again.",
  onRetry,
  retryLabel = "Retry",
}: AdminErrorStateProps) {
  return (
    <div role="alert" className="astryx-section-reveal">
      <Card
        padding={6}
        elevation="low"
        className="astryx-section-card"
        style={{ borderColor: "var(--color-border-error)" }}
      >
        <EmptyState
          icon={<Icon icon={AlertCircle as IconType} size="lg" color="error" />}
          title={title}
          description={message}
          headingLevel={2}
          actions={
            onRetry ? (
              <Button
                label={retryLabel}
                variant="secondary"
                icon={<Icon icon={RefreshCw as IconType} size="sm" />}
                onClick={onRetry}
              />
            ) : undefined
          }
        />
      </Card>
    </div>
  );
}
