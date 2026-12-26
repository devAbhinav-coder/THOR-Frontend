"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  AlertTriangle,
  RefreshCw,
  X,
  Search,
} from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { adminAiApi } from "@/lib/adminAiApi";
import { adminApi } from "@/lib/api";
import toast from "react-hot-toast";
import { useAdminAiStatus, aiErrorMessage } from "./useAdminAi";
import { BLOG_CATEGORIES } from "@/lib/blogHelpers";
import type { Product } from "@/types";

export type BlogCopyDraft = {
  title?: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  seoTitle?: string;
  seoDescription?: string;
  keywords?: string[];
  tags?: string[];
  category?: string;
  readingTimeMin?: number;
  suggestedImageCaptions?: string[];
  duplicateWarnings?: string[];
  titleOptions?: string[];
  keywordSuggestions?: string[];
  internalLinks?: Array<{ productSlug: string; anchorText: string }>;
  aiPromptSnapshot?: string;
  linkProductIds?: string[];
};

const TONE_OPTIONS = [
  { value: "warm expert", label: "Warm Expert" },
  { value: "conversational friendly", label: "Conversational Friendly" },
  { value: "bridal luxury", label: "Bridal Luxury" },
  { value: "practical guide", label: "Practical Guide" },
  { value: "festive celebratory", label: "Festive Celebratory" },
];

type Props = {
  onApply: (draft: BlogCopyDraft) => void;
  prefill?: { topic?: string; keywords?: string; category?: string };
  compact?: boolean;
};

export function AdminAiBlogDraftSection({ onApply, prefill, compact }: Props) {
  const { status, loading: statusLoading, refresh } = useAdminAiStatus();

  useEffect(() => {
    void refresh();
  }, [refresh]);
  const [topic, setTopic] = useState(prefill?.topic || "");
  const [keywordsText, setKeywordsText] = useState(prefill?.keywords || "");
  const [category, setCategory] = useState(
    prefill?.category || "saree-styling",
  );
  const [tone, setTone] = useState("warm expert");
  const [targetLength, setTargetLength] = useState<"short" | "medium" | "long">(
    "medium",
  );
  const [loading, setLoading] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [titleOptions, setTitleOptions] = useState<string[]>([]);
  const [selectedTitle, setSelectedTitle] = useState("");
  const [keywordSuggestions, setKeywordSuggestions] = useState<string[]>([]);
  const [lastDraft, setLastDraft] = useState<BlogCopyDraft | null>(null);

  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Product[]>([]);
  const [searchingProducts, setSearchingProducts] = useState(false);

  const keywordPreview = useMemo(
    () =>
      keywordsText
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 12),
    [keywordsText],
  );

  const searchProducts = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setProductResults([]);
      return;
    }
    setSearchingProducts(true);
    try {
      const res = await adminApi.searchProducts({ search: q.trim(), limit: 8 });
      setProductResults((res.data?.products as Product[]) || []);
    } catch {
      setProductResults([]);
    } finally {
      setSearchingProducts(false);
    }
  }, []);

  if (statusLoading) {
    return (
      <Card variant="muted" padding={4}>
        <HStack gap={2} vAlign="center">
          <Spinner size="sm" label="AI status check ho raha hai…" />
          <Text type="supporting" color="secondary">
            AI status check ho raha hai…
          </Text>
        </HStack>
      </Card>
    );
  }

  if (!status?.blogEnabled) {
    return (
      <Banner
        status="warning"
        title="Blog AI off."
        description="Backend .env mein GEMINI_API_KEY set karo, GEMINI_MODEL=gemini-2.5-flash, phir server restart."
      />
    );
  }

  const run = async (regenerate = false) => {
    if (topic.trim().length < 8) {
      toast.error("Topic kam se kam 8 characters likho");
      return;
    }
    setLoading(true);
    if (regenerate) setTitleOptions([]);
    try {
      const res = await adminAiApi.draftBlogPost({
        topic: topic.trim(),
        keywords: keywordPreview.length ? keywordPreview : undefined,
        category,
        targetLength,
        tone,
        linkProductIds: selectedProducts.map((p) => p._id),
        includeProductLinks: true,
        regenerate,
      });
      const d = res.data as BlogCopyDraft;
      if (!d?.content?.trim()) {
        toast.error("AI response empty - topic detail se likho aur retry");
        return;
      }
      if (d.duplicateWarnings?.length) setWarnings(d.duplicateWarnings);
      else setWarnings([]);
      if (d.titleOptions?.length) {
        setTitleOptions(d.titleOptions);
        setSelectedTitle(d.title || d.titleOptions[0]);
      }
      if (d.keywordSuggestions?.length)
        setKeywordSuggestions(d.keywordSuggestions);
      setLastDraft(d);
      toast.success(
        regenerate
          ? "New draft generated"
          : "Blog draft ready - pick a title below",
      );
    } catch (e) {
      toast.error(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const applyDraft = () => {
    if (!lastDraft) {
      toast.error("Pehle draft generate karo");
      return;
    }
    const nextTitle = selectedTitle || lastDraft.title;
    onApply({
      ...lastDraft,
      title: nextTitle,
      seoTitle: nextTitle?.slice(0, 70),
      linkProductIds: selectedProducts.map((p) => p._id),
      aiPromptSnapshot: topic.trim(),
    });
    toast.success("Draft applied to form");
  };

  const addProduct = (p: Product) => {
    if (selectedProducts.some((x) => x._id === p._id)) return;
    setSelectedProducts((prev) => [...prev, p].slice(0, 6));
    setProductSearch("");
    setProductResults([]);
  };

  const body = (
    <VStack gap={4} style={{ width: "100%" }}>
      {!compact && (
        <HStack gap={2} vAlign="start">
          <Icon icon={Bot as IconType} size="sm" color="secondary" />
          <Text type="supporting" color="secondary">
            <Text type="supporting" color="primary" weight="semibold">
              AI journal writer:
            </Text>{" "}
            Enter a topic, generate a draft, and apply it to the form
          </Text>
        </HStack>
      )}

      <TextInput
        label="Topic"
        isLabelHidden
        value={topic}
        onChange={setTopic}
        placeholder="Topic: Banarasi saree draping for wedding reception"
        isDisabled={loading}
        width="100%"
      />

      <TextInput
        label="Keywords"
        isLabelHidden
        value={keywordsText}
        onChange={setKeywordsText}
        placeholder="Keywords: banarasi saree, wedding styling (comma separated)"
        isDisabled={loading}
        width="100%"
      />

      {keywordSuggestions.length > 0 && (
        <VStack gap={1.5}>
          <Text type="supporting" color="secondary" weight="semibold">
            RAG keyword ideas:
          </Text>
          <HStack gap={1.5} wrap="wrap">
            {keywordSuggestions.map((k) => (
              <Button
                key={k}
                label={`+ ${k}`}
                variant="secondary"
                size="sm"
                onClick={() => {
                  const parts = keywordsText
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (!parts.includes(k))
                    setKeywordsText([...parts, k].join(", "));
                }}
              />
            ))}
          </HStack>
        </VStack>
      )}

      <div className="astryx-grid-3" style={{ gap: "var(--spacing-3, 12px)" }}>
        <Selector
          label="Category"
          isLabelHidden
          options={BLOG_CATEGORIES.map((c) => ({
            value: c.value,
            label: c.label,
          }))}
          value={category}
          onChange={setCategory}
          isDisabled={loading}
          width="100%"
        />
        <Selector
          label="Tone"
          isLabelHidden
          options={TONE_OPTIONS}
          value={tone}
          onChange={setTone}
          isDisabled={loading}
          width="100%"
        />
        <Selector
          label="Length"
          isLabelHidden
          options={[
            { value: "short", label: "Short (~600 words)" },
            { value: "medium", label: "Medium (~900 words)" },
            { value: "long", label: "Long (~1300 words)" },
          ]}
          value={targetLength}
          onChange={(v) => setTargetLength(v as "short" | "medium" | "long")}
          isDisabled={loading}
          width="100%"
        />
      </div>

      <VStack gap={2}>
        <TextInput
          label="Link products (multi-select)"
          value={productSearch}
          onChange={(val) => {
            setProductSearch(val);
            void searchProducts(val);
          }}
          placeholder="Search products to link in article…"
          startIcon={Search as IconType}
          isDisabled={loading}
          width="100%"
        />

        {searchingProducts && (
          <Text type="supporting" color="secondary">
            Searching…
          </Text>
        )}

        {productResults.length > 0 && (
          <Card padding={1} style={{ maxHeight: 160, overflowY: "auto" }}>
            <VStack gap={0.5}>
              {productResults.map((p) => (
                <Button
                  key={p._id}
                  label={p.name}
                  variant="ghost"
                  size="sm"
                  width="100%"
                  onClick={() => addProduct(p)}
                  style={{ justifyContent: "flex-start" }}
                />
              ))}
            </VStack>
          </Card>
        )}

        {selectedProducts.length > 0 && (
          <HStack gap={1.5} wrap="wrap">
            {selectedProducts.map((p) => (
              <Badge
                key={p._id}
                variant="neutral"
                label={
                  <HStack gap={1} vAlign="center">
                    <span>{p.name.slice(0, 28)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedProducts((prev) =>
                          prev.filter((x) => x._id !== p._id),
                        )
                      }
                      aria-label={`Remove ${p.name}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        cursor: "pointer",
                        background: "transparent",
                        border: "none",
                        padding: 0,
                        color: "inherit",
                      }}
                    >
                      <Icon icon={X as IconType} size="xsm" />
                    </button>
                  </HStack>
                }
              />
            ))}
          </HStack>
        )}
      </VStack>

      {warnings.length > 0 && (
        <Banner
          status="warning"
          icon={<Icon icon={AlertTriangle as IconType} size="sm" />}
          title="Similar posts - unique angle rakho"
          description={warnings.join(" · ")}
        />
      )}

      <HStack gap={2} wrap="wrap">
        <Button
          label="Generate draft"
          variant="primary"
          size="sm"
          isLoading={loading}
          icon={<Icon icon={Bot as IconType} size="sm" />}
          onClick={() => void run(false)}
        />
        <Button
          label="Regenerate"
          variant="secondary"
          size="sm"
          isDisabled={loading || !topic.trim()}
          tooltip="Regenerate (skip cache)"
          icon={<Icon icon={RefreshCw as IconType} size="sm" />}
          onClick={() => void run(true)}
        />
      </HStack>

      {titleOptions.length > 0 && (
        <Card variant="muted" padding={4}>
          <VStack gap={3}>
            <Text type="label" weight="semibold" color="primary">
              A/B Title - pick best headline
            </Text>
            <RadioList
              label="Headline options"
              isLabelHidden
              value={selectedTitle}
              onChange={setSelectedTitle}
            >
              {titleOptions.map((t) => (
                <RadioListItem key={t} value={t} label={t} />
              ))}
            </RadioList>
            <Button
              label="Apply selected draft to form"
              variant="primary"
              size="sm"
              width="100%"
              onClick={applyDraft}
            />
          </VStack>
        </Card>
      )}
    </VStack>
  );

  if (compact) return body;

  return (
    <Card padding={5} className="astryx-section-card">
      {body}
    </Card>
  );
}
