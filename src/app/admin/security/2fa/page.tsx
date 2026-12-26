"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ShieldCheck, Copy, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { adminApi } from "@/lib/api";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminErrorState from "@/components/admin/AdminErrorState";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";

type SetupPayload = {
  secret: string;
  qrDataUrl: string;
};

export default function AdminTwoFactorPage() {
  const [enabled, setEnabled] = useState(false);
  const [required, setRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [setup, setSetup] = useState<SetupPayload | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [busy, setBusy] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await adminApi.getTwoFactorStatus();
      setEnabled(Boolean(res.data.enabled));
      setRequired(Boolean(res.data.required));
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const startSetup = async () => {
    setBusy(true);
    try {
      const res = await adminApi.setupTwoFactor();
      if (res.data.alreadyEnabled) {
        setEnabled(true);
        toast.success("Two-factor is already enabled");
        return;
      }
      setSetup({ secret: res.data.secret, qrDataUrl: res.data.qrDataUrl });
      setBackupCodes(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not start setup");
    } finally {
      setBusy(false);
    }
  };

  const enable = async () => {
    if (!setup || !/^\d{6}$/.test(verifyCode)) {
      toast.error("Enter the 6-digit code from your app");
      return;
    }
    setBusy(true);
    try {
      const res = await adminApi.enableTwoFactor({
        secret: setup.secret,
        code: verifyCode,
      });
      setEnabled(true);
      setSetup(null);
      setVerifyCode("");
      setBackupCodes(res.data.backupCodes);
      toast.success("Two-factor authentication enabled");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    if (!disablePassword || !disableCode.trim()) {
      toast.error("Password and authenticator/backup code required");
      return;
    }
    setBusy(true);
    try {
      await adminApi.disableTwoFactor({
        password: disablePassword,
        code: disableCode.trim(),
      });
      setEnabled(false);
      setDisablePassword("");
      setDisableCode("");
      setBackupCodes(null);
      toast.success("Two-factor authentication disabled");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not disable 2FA");
    } finally {
      setBusy(false);
    }
  };

  const copyBackupCodes = async () => {
    if (!backupCodes?.length) return;
    await navigator.clipboard.writeText(backupCodes.join("\n"));
    toast.success("Backup codes copied");
  };

  if (loadError) {
    return (
      <AstryxPageFrame>
        <div style={{ maxWidth: 768, width: "100%", marginInline: "auto" }}>
          <AdminErrorState onRetry={() => void loadStatus()} />
        </div>
      </AstryxPageFrame>
    );
  }

  return (
    <AstryxPageFrame gap={5}>
      <div style={{ maxWidth: 768, width: "100%", marginInline: "auto" }}>
        <VStack gap={5}>
          <AdminPageHeader
            title="Admin two-factor authentication"
            description="Protect the admin panel with Google Authenticator, Authy, or any TOTP app."
          />

          {loading ? (
            <AstryxAnimatedItem index={1}>
              <Card padding={6} className="astryx-section-card">
                <VStack gap={3}>
                  <Skeleton width={200} height={22} radius={1} index={0} />
                  <Skeleton width="80%" height={16} radius={1} index={1} />
                  <Skeleton width={160} height={36} radius={2} index={2} />
                </VStack>
              </Card>
            </AstryxAnimatedItem>
          ) : (
            <AstryxSection
              index={1}
              icon={ShieldCheck as IconType}
              title={`Status: ${enabled ? "Enabled" : "Not enabled"}`}
              badge={
                <Badge
                  variant={enabled ? "success" : required ? "warning" : "neutral"}
                  icon={
                    <StatusDot
                      variant={enabled ? "success" : required ? "warning" : "neutral"}
                      label={enabled ? "Enabled" : "Not enabled"}
                      isPulsing={enabled}
                    />
                  }
                  label={enabled ? "Enabled" : "Not enabled"}
                />
              }
              padding={6}
            >
              <VStack gap={5}>
                <Text type="body" color="secondary">
                  {enabled
                    ? "Each admin sign-in requires a 6-digit code from your authenticator app."
                    : required
                      ? "Your deployment requires 2FA - enable it before using other admin tools."
                      : "Recommended for production admin accounts."}
                </Text>

                {backupCodes ? (
                  <Banner
                    status="warning"
                    collapsible={false}
                    icon={<Icon icon={CheckCircle2 as IconType} size="sm" />}
                    title="Save these backup codes now"
                    description="Each code works once if you lose your phone. Store them somewhere safe."
                    endContent={
                      <Button
                        label="Copy codes"
                        variant="secondary"
                        size="sm"
                        icon={<Icon icon={Copy as IconType} size="sm" />}
                        onClick={() => void copyBackupCodes()}
                      />
                    }
                  >
                    <Code
                      style={{
                        display: "block",
                        padding: "var(--spacing-3, 12px)",
                        whiteSpace: "pre-wrap",
                        fontSize: "12px",
                        lineHeight: 1.6,
                      }}
                    >
                      {backupCodes.join("\n")}
                    </Code>
                  </Banner>
                ) : null}

                {!enabled && !setup ? (
                  <div>
                    <Button
                      label="Set up authenticator"
                      variant="primary"
                      isDisabled={busy}
                      isLoading={busy}
                      onClick={() => void startSetup()}
                    />
                  </div>
                ) : null}

                {setup ? (
                  <>
                    <Divider />
                    <VStack gap={4}>
                      <Text type="body" color="primary">
                        Scan this QR code with your authenticator app, then enter
                        the 6-digit code.
                      </Text>
                      <HStack gap={4} vAlign="start" wrap="wrap">
                        <Card padding={3}>
                          <Image
                            src={setup.qrDataUrl}
                            alt="Authenticator QR code"
                            width={180}
                            height={180}
                            unoptimized
                          />
                        </Card>
                        <VStack gap={2} style={{ minWidth: 200, flex: 1 }}>
                          <Text type="label" color="primary" weight="medium">
                            Manual key
                          </Text>
                          <Code style={{ wordBreak: "break-all" }}>
                            {setup.secret}
                          </Code>
                        </VStack>
                      </HStack>
                      <div style={{ maxWidth: 280 }}>
                        <TextInput
                          label="6-digit code"
                          isLabelHidden
                          value={verifyCode}
                          placeholder="6-digit code"
                          inputMode="numeric"
                          onChange={(val) =>
                            setVerifyCode(val.replace(/\D/g, "").slice(0, 6))
                          }
                        />
                      </div>
                      <HStack gap={2} vAlign="center">
                        <Button
                          label="Enable 2FA"
                          variant="primary"
                          isDisabled={busy}
                          isLoading={busy}
                          onClick={() => void enable()}
                        />
                        <Button
                          label="Cancel"
                          variant="secondary"
                          isDisabled={busy}
                          onClick={() => setSetup(null)}
                        />
                      </HStack>
                    </VStack>
                  </>
                ) : null}

                {enabled ? (
                  <>
                    <Divider />
                    <VStack gap={3} style={{ maxWidth: 420 }}>
                      <Text type="label" color="primary" weight="medium">
                        Disable two-factor
                      </Text>
                      <TextInput
                        label="Your password"
                        isLabelHidden
                        type="password"
                        value={disablePassword}
                        placeholder="Your password"
                        onChange={setDisablePassword}
                      />
                      <TextInput
                        label="Authenticator or backup code"
                        isLabelHidden
                        value={disableCode}
                        placeholder="Authenticator or backup code"
                        onChange={setDisableCode}
                      />
                      <div>
                        <Button
                          label="Disable 2FA"
                          variant="destructive"
                          isDisabled={busy}
                          isLoading={busy}
                          onClick={() => void disable()}
                        />
                      </div>
                    </VStack>
                  </>
                ) : null}
              </VStack>
            </AstryxSection>
          )}
        </VStack>
      </div>
    </AstryxPageFrame>
  );
}
