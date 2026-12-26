"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw, ArrowLeft } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { HStack } from "@astryxdesign/core/Layout";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { AstryxPageFrame } from "@/components/admin/astryx";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    void import("@sentry/nextjs")
      .then((Sentry) => Sentry.captureException(error))
      .catch(() => {});
  }, [error]);

  return (
    <AstryxPageFrame>
      <Center minHeight="60vh">
        <Card maxWidth={460} width="100%" padding={6} elevation="low" className="astryx-section-card">
          <EmptyState
            icon={<Icon icon={AlertTriangle as IconType} size="lg" color="error" />}
            title="Admin page failed"
            description={error.message || "This admin screen hit an unexpected error."}
            headingLevel={1}
            actions={
              <HStack gap={2} wrap="wrap" hAlign="center">
                <Button
                  label="Try again"
                  variant="primary"
                  icon={<Icon icon={RotateCcw as IconType} size="sm" />}
                  onClick={() => reset()}
                />
                <Button
                  label="Back to dashboard"
                  variant="secondary"
                  href="/admin"
                  icon={<Icon icon={ArrowLeft as IconType} size="sm" />}
                />
              </HStack>
            }
          />
        </Card>
      </Center>
    </AstryxPageFrame>
  );
}
