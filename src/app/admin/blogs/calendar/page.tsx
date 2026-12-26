"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Calendar,
  ArrowLeft,
  Bot,
  TrendingUp,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { blogContentPlanApi } from "@/lib/api";
import { adminAiApi } from "@/lib/adminAiApi";
import { BLOG_CATEGORIES } from "@/lib/blogHelpers";
import {
  useAdminAiStatus,
  aiErrorMessage,
} from "@/components/admin/ai/useAdminAi";
import type { BlogContentPlan } from "@/types";

type AiPlanItem = {
  topic: string;
  keywords: string[];
  category: string;
  plannedDate: string;
  notes: string;
  trendScore: number;
  trendReason: string;
  festivalHook?: string;
};

const WEEK_OPTIONS = [2, 4, 6, 8].map((w) => ({
  value: String(w),
  label: `${w} weeks`,
}));

const CATEGORY_OPTIONS = BLOG_CATEGORIES.map((c) => ({
  value: c.value,
  label: c.label,
}));

export default function BlogCalendarPage() {
  const qc = useQueryClient();
  const { status } = useAdminAiStatus();
  const [topic, setTopic] = useState("");
  const [keywords, setKeywords] = useState("");
  const [category, setCategory] = useState("saree-styling");
  const [plannedDate, setPlannedDate] = useState("");
  const [notes, setNotes] = useState("");

  const [aiWeeks, setAiWeeks] = useState(4);
  const [aiFocus, setAiFocus] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState<AiPlanItem[]>([]);
  const [selectedAi, setSelectedAi] = useState<Set<number>>(new Set());

  const { data, isLoading } = useQuery({
    queryKey: ["blog-content-plans"],
    queryFn: async () => {
      const res = await blogContentPlanApi.getAll();
      const payload = res.data as { plans?: BlogContentPlan[] } | undefined;
      return payload?.plans ?? [];
    },
  });

  const createMut = useMutation({
    mutationFn: () =>
      blogContentPlanApi.create({
        topic,
        keywords: keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        category,
        plannedDate: new Date(plannedDate).toISOString(),
        notes,
      }),
    onSuccess: () => {
      toast.success("Planned");
      setTopic("");
      setKeywords("");
      setNotes("");
      qc.invalidateQueries({ queryKey: ["blog-content-plans"] });
    },
    onError: () => toast.error("Failed to create plan"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => blogContentPlanApi.delete(id),
    onSuccess: () => {
      toast.success("Removed");
      qc.invalidateQueries({ queryKey: ["blog-content-plans"] });
    },
  });

  const bulkMut = useMutation({
    mutationFn: (items: AiPlanItem[]) =>
      blogContentPlanApi.bulkCreate(
        items.map((i) => ({
          topic: i.topic,
          keywords: i.keywords,
          category: i.category,
          plannedDate: new Date(i.plannedDate).toISOString(),
          notes: [
            i.notes,
            i.trendReason,
            i.festivalHook ? `Festival: ${i.festivalHook}` : "",
          ]
            .filter(Boolean)
            .join(" | "),
        })),
      ),
    onSuccess: () => {
      toast.success("Calendar updated");
      setAiSuggestions([]);
      setSelectedAi(new Set());
      qc.invalidateQueries({ queryKey: ["blog-content-plans"] });
    },
    onError: () => toast.error("Bulk add failed"),
  });

  const runAiPlan = async (regenerate = false) => {
    if (!status?.blogEnabled) {
      toast.error("GEMINI_API_KEY set karo backend .env mein");
      return;
    }
    setAiLoading(true);
    try {
      const res = await adminAiApi.planBlogCalendar({
        weeks: aiWeeks,
        postsPerWeek: 1,
        focus: aiFocus.trim() || undefined,
        regenerate,
      });
      const d = res.data as {
        summary?: string;
        items?: AiPlanItem[];
      };
      const items = d.items || [];
      setAiSummary(d.summary || "");
      setAiSuggestions(items);
      setSelectedAi(new Set(items.map((_, i) => i)));
      toast.success(`${items.length} topics planned - review & add`);
    } catch (e) {
      toast.error(aiErrorMessage(e));
    } finally {
      setAiLoading(false);
    }
  };

  const toggleAi = (idx: number) => {
    setSelectedAi((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const addSelectedToCalendar = () => {
    const items = aiSuggestions.filter((_, i) => selectedAi.has(i));
    if (!items.length) {
      toast.error("Kam se kam 1 topic select karo");
      return;
    }
    bulkMut.mutate(items);
  };

  const plans = data || [];

  return (
    <AstryxPageFrame>
      <AstryxAnimatedItem index={0}>
        <Button
          label="Back to blogs"
          variant="ghost"
          size="sm"
          as={Link}
          href="/admin/blogs"
          icon={<Icon icon={ArrowLeft as IconType} size="sm" />}
        />
      </AstryxAnimatedItem>

      <AdminPageHeader
        title="Content Calendar"
        description="AI + India trend seeds + festivals - plan karo, phir Draft with AI."
        actions={
          <Button
            label="New blog now"
            variant="primary"
            as={Link}
            href="/admin/blogs/new"
            icon={<Icon icon={Plus as IconType} size="sm" />}
          />
        }
      />

      {status?.blogEnabled ? (
        <AstryxSection
          title="AI content planner"
          subtitle="India seasonal trends, upcoming festivals (Diwali, Rakhi, Navratri), shop categories, and published blog gaps"
          icon={Bot}
          index={1}
        >
          <VStack gap={4}>
            <div className="astryx-grid-3">
              <Selector
                label="Weeks"
                options={WEEK_OPTIONS}
                value={String(aiWeeks)}
                onChange={(val) => setAiWeeks(Number(val))}
                isDisabled={aiLoading}
                width="100%"
              />
              <div style={{ gridColumn: "span 2 / span 2" }}>
                <TextInput
                  label="Focus (optional)"
                  value={aiFocus}
                  onChange={setAiFocus}
                  placeholder="e.g. monsoon saree care, rakhi gifting, banarasi bridal"
                  isDisabled={aiLoading}
                  width="100%"
                />
              </div>
            </div>

            <HStack gap={3} vAlign="center" wrap="wrap">
              <Button
                label={`Generate ${aiWeeks}-week plan`}
                variant="primary"
                isLoading={aiLoading}
                isDisabled={aiLoading}
                icon={<Icon icon={Bot as IconType} size="sm" />}
                onClick={() => void runAiPlan(false)}
              />
              {aiSuggestions.length > 0 ? (
                <Button
                  label="Regenerate"
                  variant="ghost"
                  isDisabled={aiLoading}
                  onClick={() => void runAiPlan(true)}
                />
              ) : null}
            </HStack>

            {aiSummary ? (
              <Card variant="muted" padding={3}>
                <Text type="body" color="primary">
                  {aiSummary}
                </Text>
              </Card>
            ) : null}

            {aiSuggestions.length > 0 ? (
              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
                  <Text type="label" color="secondary">
                    Suggested topics
                  </Text>
                  <Button
                    label={`Add ${selectedAi.size} to calendar`}
                    variant="primary"
                    size="sm"
                    isLoading={bulkMut.isPending}
                    isDisabled={bulkMut.isPending || selectedAi.size === 0}
                    icon={<Icon icon={Check as IconType} size="sm" />}
                    onClick={addSelectedToCalendar}
                  />
                </HStack>

                <VStack gap={2}>
                  {aiSuggestions.map((item, idx) => (
                    <Card
                      key={`${item.topic}-${idx}`}
                      padding={3}
                      className="astryx-row-interactive"
                      style={{ cursor: "pointer" }}
                      onClick={() => toggleAi(idx)}
                    >
                      <HStack gap={3} vAlign="start">
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{ paddingTop: 2 }}
                        >
                          <CheckboxInput
                            label={`Select ${item.topic}`}
                            isLabelHidden
                            value={selectedAi.has(idx)}
                            onChange={() => toggleAi(idx)}
                          />
                        </div>
                        <VStack gap={1} style={{ minWidth: 0, flex: 1 }}>
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <Text type="body" weight="medium" color="primary">
                              {item.topic}
                            </Text>
                            <Badge
                              variant="neutral"
                              icon={
                                <Icon
                                  icon={TrendingUp as IconType}
                                  size="sm"
                                />
                              }
                              label={
                                <span style={{ fontVariantNumeric: "tabular-nums" }}>
                                  {item.trendScore}
                                </span>
                              }
                            />
                            {item.festivalHook ? (
                              <Badge variant="info" label={item.festivalHook} />
                            ) : null}
                          </HStack>
                          <Text type="supporting" color="secondary">
                            {new Date(item.plannedDate).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                              },
                            )}{" "}
                            · {item.category.replace(/-/g, " ")} ·{" "}
                            {item.keywords.slice(0, 4).join(", ")}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {item.trendReason}
                          </Text>
                        </VStack>
                      </HStack>
                    </Card>
                  ))}
                </VStack>
              </VStack>
            ) : null}
          </VStack>
        </AstryxSection>
      ) : null}

      <AstryxSection title="Add planned topic (manual)" icon={Calendar} index={2}>
        <VStack gap={3}>
          <TextInput
            label="Topic"
            value={topic}
            onChange={setTopic}
            placeholder="Topic for planned date"
            width="100%"
          />
          <div className="astryx-grid-2">
            <TextInput
              label="Keywords"
              value={keywords}
              onChange={setKeywords}
              placeholder="Keywords (comma separated)"
              width="100%"
            />
            <Selector
              label="Category"
              options={CATEGORY_OPTIONS}
              value={category}
              onChange={setCategory}
              width="100%"
            />
          </div>
          <VStack gap={1} style={{ maxWidth: 240 }}>
            <label
              htmlFor="planned-date-input"
              style={{
                fontSize: "var(--font-size-sm, 13px)",
                fontWeight: "var(--font-weight-medium, 500)",
                color: "var(--color-text-primary)",
              }}
            >
              Planned date
            </label>
            <input
              id="planned-date-input"
              type="date"
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.target.value)}
              style={{
                height: 32,
                paddingInline: "var(--spacing-3, 12px)",
                borderRadius: "var(--radius-element, 8px)",
                border: "1px solid var(--color-border)",
                backgroundColor: "var(--color-background-surface)",
                color: "var(--color-text-primary)",
                fontSize: "var(--font-size-sm, 13px)",
              }}
            />
          </VStack>
          <TextArea
            label="Notes (optional)"
            value={notes}
            onChange={setNotes}
            placeholder="Notes (optional)"
            rows={2}
            width="100%"
          />
          <div>
            <Button
              label="Add to calendar"
              variant="primary"
              isLoading={createMut.isPending}
              isDisabled={!topic.trim() || !plannedDate || createMut.isPending}
              onClick={() => createMut.mutate()}
            />
          </div>
        </VStack>
      </AstryxSection>

      <AstryxSection
        title="Planned topics"
        icon={Calendar}
        badge={plans.length ? `${plans.length} scheduled` : undefined}
        contentPadding={0}
        index={3}
      >
        <div style={{ overflowX: "auto" }}>
          <Table density="balanced" dividers="rows" hasHover style={{ width: "100%" }}>
            <TableHeader>
              <TableRow isHeaderRow>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Topic</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell style={{ textAlign: "right" }}>
                  Actions
                </TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Center padding={8}>
                      <Spinner size="md" label="Loading…" />
                    </Center>
                  </TableCell>
                </TableRow>
              ) : plans.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Center padding={8}>
                      <Text type="body" color="secondary">
                        No planned topics - AI plan generate karo upar se
                      </Text>
                    </Center>
                  </TableCell>
                </TableRow>
              ) : (
                plans.map((plan) => (
                  <TableRow key={plan._id} className="astryx-row-interactive">
                    <TableCell>
                      <Text
                        type="supporting"
                        color="primary"
                        hasTabularNumbers
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {new Date(plan.plannedDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text type="body" weight="medium" color="primary">
                          {plan.topic}
                        </Text>
                        {plan.keywords?.length > 0 ? (
                          <Text type="supporting" color="secondary">
                            {plan.keywords.join(", ")}
                          </Text>
                        ) : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Text
                        type="supporting"
                        color="secondary"
                        style={{ textTransform: "capitalize" }}
                      >
                        {plan.category?.replace(/-/g, " ")}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Badge variant="purple" label={plan.status} />
                    </TableCell>
                    <TableCell style={{ textAlign: "right" }}>
                      <HStack gap={2} hAlign="end" vAlign="center">
                        <Button
                          label="Draft with AI"
                          variant="ghost"
                          size="sm"
                          as={Link}
                          href={`/admin/blogs/new?topic=${encodeURIComponent(plan.topic)}&keywords=${encodeURIComponent(plan.keywords?.join(", ") || "")}&category=${plan.category}`}
                        />
                        <Button
                          label="Remove planned topic"
                          variant="ghost"
                          size="sm"
                          isIconOnly
                          tooltip="Remove"
                          onClick={() => deleteMut.mutate(plan._id)}
                          icon={<Icon icon={Trash2 as IconType} size="sm" />}
                        />
                      </HStack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <Divider />
      </AstryxSection>
    </AstryxPageFrame>
  );
}
