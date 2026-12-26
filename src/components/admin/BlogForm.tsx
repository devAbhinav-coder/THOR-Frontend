"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Save,
  Plus,
  Search,
  Eye,
  ArrowLeft,
  Bot,
  FileText,
  Layers,
  Image as ImageIcon,
  CalendarClock,
  Check,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import {
  DateTimeInput,
  type ISODateTimeString,
} from "@astryxdesign/core/DateTimeInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { HStack, Stack, VStack } from "@astryxdesign/core/Layout";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";

import {
  AstryxAnimatedItem,
  AstryxSection,
} from "@/components/admin/astryx";
import { blogApi } from "@/lib/api";
import CropModal from "./CropModal";
import BlogPreviewModal from "./BlogPreviewModal";
import BlogImageGalleryEditor, {
  galleryRowsFromBlog,
  galleryRowsToBlogImages,
  type GalleryRow,
} from "./BlogImageGalleryEditor";
import {
  AdminAiBlogDraftSection,
  type BlogCopyDraft,
} from "@/components/admin/ai/AdminAiBlogDraftSection";
import { BLOG_CATEGORIES, computeSeoScore } from "@/lib/blogHelpers";
import { aspectForLayout, defaultLayoutForIndex } from "@/lib/blogGridLayouts";
import { injectImagesIntoContent } from "@/lib/blogArticleCompose";
import { normalizeBlogStorageContent } from "@/lib/blogContentEditor";
import { imageRowPartner, imageInStoryRow } from "@/lib/blogStoryPlanner";
import { Blog, BlogImageLayout } from "@/types";
import BlogRichTextEditor, {
  type BlogRichTextEditorHandle,
} from "./BlogRichTextEditor";
import BlogMediaLibraryModal from "./BlogMediaLibraryModal";
import BlogMediaSidebar from "./BlogMediaSidebar";
import { setCoverOnRows } from "./BlogFeaturedImage";
import {
  BLOG_ARTICLE_TEMPLATES,
  type BlogArticleTemplate,
} from "@/lib/blogTemplates";

interface BlogFormProps {
  initialData?: Blog;
  prefill?: { topic?: string; keywords?: string; category?: string };
}

export default function BlogForm({ initialData, prefill }: BlogFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isEditing = !!initialData;

  const [title, setTitle] = useState(initialData?.title || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [content, setContent] = useState(initialData?.content || "");
  const [excerpt, setExcerpt] = useState(initialData?.excerpt || "");
  const [seoTitle, setSeoTitle] = useState(initialData?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(
    initialData?.seoDescription || "",
  );
  const [keywordsText, setKeywordsText] = useState(
    (initialData?.keywords || []).join(", "),
  );
  const [tagsText, setTagsText] = useState(
    (initialData?.tags || []).join(", "),
  );
  const [category, setCategory] = useState(
    initialData?.category || "saree-styling",
  );
  const [articleTemplate, setArticleTemplate] = useState<BlogArticleTemplate>(
    initialData?.articleTemplate || "classic",
  );
  const [aiGenerated, setAiGenerated] = useState(
    initialData?.aiGenerated || false,
  );
  const [aiPromptSnapshot, setAiPromptSnapshot] = useState(
    initialData?.aiPromptSnapshot || "",
  );
  const [isPublished, setIsPublished] = useState(
    initialData?.isPublished || false,
  );
  const [scheduledPublishAt, setScheduledPublishAt] = useState(
    initialData?.scheduledPublishAt
      ? new Date(initialData.scheduledPublishAt).toISOString().slice(0, 16)
      : "",
  );
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>(
    (initialData?.relatedProductIds || [])
      .map((p) => (typeof p === "string" ? p : p._id))
      .filter(Boolean),
  );

  const seoScore = useMemo(
    () =>
      computeSeoScore({
        seoTitle: seoTitle || title,
        seoDescription: seoDescription || excerpt,
        keywords: keywordsText
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        excerpt,
        content,
      }),
    [seoTitle, seoDescription, keywordsText, excerpt, content, title],
  );

  const [galleryRows, setGalleryRows] = useState<GalleryRow[]>(() =>
    galleryRowsFromBlog(initialData?.images || []),
  );

  const editorRef = useRef<BlogRichTextEditorHandle>(null);
  const mediaUploadRef = useRef<HTMLInputElement>(null);
  const browseCropRef = useRef<HTMLInputElement>(null);
  const [seoOpen, setSeoOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [galleryManageOpen, setGalleryManageOpen] = useState(false);
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Confirmations via Astryx AlertDialog (no native browser confirm())
  const [pendingTemplateSwitch, setPendingTemplateSwitch] = useState<{
    id: BlogArticleTemplate;
    label: string;
    starterContent: string;
  } | null>(null);
  const [pendingDeleteImageId, setPendingDeleteImageId] = useState<
    string | null
  >(null);

  const galleryPreviews = useMemo(
    () =>
      galleryRows.map((row, index) => ({
        index,
        url: row.kind === "existing" ? row.url : row.preview,
        caption: row.caption,
        placement: row.placement,
        layout: row.layout,
      })),
    [galleryRows],
  );

  const handleLayoutChange = (index: number, layout: BlogImageLayout) => {
    setGalleryRows((prev) => {
      const partner = imageRowPartner(content, index);
      return prev.map((row, i) => {
        if (i === index || i === partner) return { ...row, layout };
        return row;
      });
    });
  };

  const handleCaptionChange = (index: number, caption: string) => {
    setGalleryRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, caption } : row)),
    );
  };

  const handleSetCover = (index: number) => {
    setGalleryRows((prev) => setCoverOnRows(prev, index));
    toast.success(`Photo ${index + 1} is now the featured cover`);
  };

  const handleInsertInStory = (index: number) => {
    if (imageInStoryRow(content, index)) {
      toast.error("This image is already in a side-by-side row");
      return;
    }
    const ok = editorRef.current?.insertImage(index);
    editorRef.current?.focus();
    if (ok) toast.success(`Image ${index + 1} inserted into the story`);
    else
      toast.error(
        "Could not insert - image may already be in the story or is the featured cover",
      );
  };

  const handleInsertRow = (a: number, b: number) => {
    const ok = editorRef.current?.insertRow(a, b);
    editorRef.current?.focus();
    if (ok) toast.success("Side-by-side row inserted into story");
    else toast.error("This row is already in the story");
  };

  const handleSetGallery = (index: number) => {
    setGalleryRows((prev) =>
      prev.map((row, i) =>
        i === index ? { ...row, placement: "gallery" as const } : row,
      ),
    );
    toast.success(`Image ${index + 1} added to end gallery`);
  };

  const [pendingCropFiles, setPendingCropFiles] = useState<File[]>([]);
  const [pendingCropLayout, setPendingCropLayout] =
    useState<BlogImageLayout>("hero");
  const [pendingCropPreviewUrl, setPendingCropPreviewUrl] = useState<
    string | null
  >(null);
  const [suggestedCaptions, setSuggestedCaptions] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const pendingCropKey = pendingCropFiles[0]
    ? `${pendingCropFiles[0].name}-${pendingCropFiles[0].size}-${pendingCropFiles[0].lastModified}`
    : null;

  useEffect(() => {
    if (!pendingCropFiles[0]) {
      setPendingCropPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(pendingCropFiles[0]);
    setPendingCropPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingCropKey, pendingCropFiles]);

  const appendFiles = (files: File[]) => {
    const startIdx = galleryRows.length;
    const newRows: GalleryRow[] = files.map((file, offset) => {
      const idx = startIdx + offset;
      return {
        kind: "new",
        preview: URL.createObjectURL(file),
        file,
        caption: suggestedCaptions[idx] || "",
        layout: defaultLayoutForIndex(idx),
        placement: idx === 0 && galleryRows.length === 0 ? "cover" : "article",
      };
    });
    setGalleryRows((prev) => [...prev, ...newRows]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      if (galleryRows.length + filesArray.length > 10) {
        toast.error("You can upload a maximum of 10 images.");
        e.target.value = "";
        return;
      }
      setPendingCropLayout(defaultLayoutForIndex(galleryRows.length));
      setPendingCropFiles(filesArray);
      e.target.value = "";
    }
  };

  const handleQuickUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const filesArray = Array.from(e.target.files);
    if (galleryRows.length + filesArray.length > 10) {
      toast.error("You can upload a maximum of 10 images.");
      e.target.value = "";
      return;
    }
    appendFiles(filesArray);
    toast.success(
      `${filesArray.length} image(s) added - first image is cover (Hero)`,
    );
    e.target.value = "";
  };

  const handleCropComplete = (croppedBlob: Blob | File) => {
    if (pendingCropFiles.length === 0) return;
    const currentFile = pendingCropFiles[0];

    const newFile =
      croppedBlob instanceof File
        ? croppedBlob
        : new File([croppedBlob], currentFile.name, { type: "image/jpeg" });

    const captionIdx = galleryRows.length;
    setGalleryRows((prev) => [
      ...prev,
      {
        kind: "new",
        preview: URL.createObjectURL(croppedBlob),
        file: newFile,
        caption: suggestedCaptions[captionIdx] || "",
        layout: pendingCropLayout,
        placement: captionIdx === 0 ? "cover" : "article",
      },
    ]);

    setPendingCropLayout(defaultLayoutForIndex(captionIdx + 1));
    setPendingCropFiles((prev) => prev.slice(1));
  };

  const handleCropCancel = () => {
    setPendingCropLayout(defaultLayoutForIndex(galleryRows.length));
    setPendingCropFiles((prev) => {
      const remaining = prev.slice(1);
      if (remaining.length > 0) {
        toast("Skipped image - crop the next one or use Quick upload");
      }
      return remaining;
    });
  };

  const clearPendingCropQueue = () => {
    setPendingCropFiles([]);
    setPendingCropLayout(defaultLayoutForIndex(galleryRows.length));
    toast.success("Crop queue cleared");
  };

  const requestRemoveExistingImage = (publicId: string) => {
    if (!initialData) return;
    setPendingDeleteImageId(publicId);
  };

  const confirmRemoveExistingImage = async () => {
    if (!initialData || !pendingDeleteImageId) return;
    const publicId = pendingDeleteImageId;
    setPendingDeleteImageId(null);
    try {
      await blogApi.deleteImage(initialData._id, publicId);
      setGalleryRows((prev) =>
        prev.filter(
          (row) => !(row.kind === "existing" && row.publicId === publicId),
        ),
      );
      toast.success("Image deleted");
    } catch {
      toast.error("Failed to delete image");
    }
  };

  const previewImages = useMemo(
    () => galleryRowsToBlogImages(galleryRows),
    [galleryRows],
  );

  const previewTags = useMemo(
    () =>
      tagsText
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    [tagsText],
  );

  const saveMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("slug", slug);
      formData.append("content", content);
      formData.append("excerpt", excerpt);
      formData.append("seoTitle", seoTitle || title);
      formData.append("seoDescription", seoDescription || excerpt);
      formData.append(
        "keywords",
        JSON.stringify(
          keywordsText
            .split(",")
            .map((k) => k.trim().toLowerCase())
            .filter(Boolean),
        ),
      );
      formData.append(
        "tags",
        JSON.stringify(
          tagsText
            .split(",")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean),
        ),
      );
      formData.append("category", category);
      formData.append("articleTemplate", articleTemplate);
      formData.append("aiGenerated", String(aiGenerated));
      if (aiPromptSnapshot)
        formData.append("aiPromptSnapshot", aiPromptSnapshot);
      if (scheduledPublishAt)
        formData.append(
          "scheduledPublishAt",
          new Date(scheduledPublishAt).toISOString(),
        );
      else formData.append("scheduledPublishAt", "");
      formData.append("relatedProductIds", JSON.stringify(relatedProductIds));
      formData.append("isPublished", isPublished.toString());

      const existingRows = galleryRows.filter((r) => r.kind === "existing");
      const newRows = galleryRows.filter((r) => r.kind === "new");

      if (isEditing) {
        formData.append(
          "existingImages",
          JSON.stringify(
            existingRows.map((r) => ({
              publicId: r.publicId,
              url: r.url,
              caption: r.caption,
              layout: r.layout,
              placement: r.placement,
            })),
          ),
        );
        if (newRows.length > 0) {
          newRows.forEach((r) => formData.append("images", r.file));
          formData.append(
            "newCaptions",
            JSON.stringify(newRows.map((r) => r.caption)),
          );
          formData.append(
            "newLayouts",
            JSON.stringify(newRows.map((r) => r.layout)),
          );
          formData.append(
            "newPlacements",
            JSON.stringify(newRows.map((r) => r.placement)),
          );
          formData.append("expectedImageCount", String(newRows.length));
        }
        return blogApi.update(initialData._id, formData, {
          onUploadProgress: (p) => setUploadProgress(p),
        });
      }

      if (newRows.length > 0) {
        newRows.forEach((r) => formData.append("images", r.file));
        formData.append(
          "captions",
          JSON.stringify(newRows.map((r) => r.caption)),
        );
        formData.append(
          "layouts",
          JSON.stringify(newRows.map((r) => r.layout)),
        );
        formData.append(
          "placements",
          JSON.stringify(newRows.map((r) => r.placement)),
        );
        formData.append("expectedImageCount", String(newRows.length));
      }
      return blogApi.create(formData, {
        onUploadProgress: (p) => setUploadProgress(p),
      });
    },
    onSettled: () => setUploadProgress(null),
    onSuccess: (res) => {
      const savedImages = (res as { data?: { blog?: { images?: unknown[] } } })
        ?.data?.blog?.images;
      const newCount = galleryRows.filter((r) => r.kind === "new").length;
      if (newCount > 0 && (!savedImages || savedImages.length === 0)) {
        toast.error(
          "Blog saved but images may be missing - please edit and re-upload.",
        );
      } else {
        toast.success(
          `Blog ${isEditing ? "updated" : "created"} successfully`,
        );
      }
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
      router.push("/admin/blogs");
      router.refresh();
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : `Failed to ${isEditing ? "update" : "create"} blog`;
      toast.error(msg);
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingCropFiles.length > 0) {
      toast.error(
        `Please finish cropping ${pendingCropFiles.length} image(s) before saving.`,
      );
      return;
    }
    if (!title || !slug || !content) {
      toast.error("Please fill in all required fields (Title, Slug, Content)");
      return;
    }
    if (isPublished && galleryRows.length === 0) {
      toast.error("Add at least one cover image (Hero) before publishing.");
      return;
    }
    if (isPublished && !galleryRows.some((r) => r.placement === "cover")) {
      toast.error("Set one image as Cover / Hero before publishing.");
      return;
    }
    saveMutation.mutate();
  };

  const applyAiDraft = (draft: BlogCopyDraft) => {
    if (draft.title) setTitle(draft.title);
    if (draft.slug) setSlug(draft.slug);
    if (draft.content) {
      const slots = Math.max(draft.suggestedImageCaptions?.length || 0, 2);
      setContent(
        normalizeBlogStorageContent(
          injectImagesIntoContent(draft.content, slots),
        ),
      );
    }
    if (draft.suggestedImageCaptions?.length) {
      setSuggestedCaptions(draft.suggestedImageCaptions);
    }
    if (draft.excerpt) setExcerpt(draft.excerpt);
    if (draft.seoTitle) setSeoTitle(draft.seoTitle);
    if (draft.seoDescription) setSeoDescription(draft.seoDescription);
    if (draft.keywords?.length) setKeywordsText(draft.keywords.join(", "));
    if (draft.tags?.length) setTagsText(draft.tags.join(", "));
    if (draft.category) setCategory(draft.category);
    if (draft.aiPromptSnapshot) setAiPromptSnapshot(draft.aiPromptSnapshot);
    if (draft.linkProductIds?.length)
      setRelatedProductIds(draft.linkProductIds);
    setAiGenerated(true);
  };

  const categoryOptions = useMemo(
    () =>
      BLOG_CATEGORIES.map((c) => ({
        value: c.value,
        label: c.label,
      })),
    [],
  );

  const seoVariant = seoScore.score >= 75 ? "success" : "warning";

  return (
    <form onSubmit={onSubmit} style={{ width: "100%" }}>
      <VStack gap={5}>
        {/* Sticky Editorial Command Header — quiet neutral surface + single primary CTA */}
        <AstryxAnimatedItem index={0}>
          <Card
            padding={4}
            className="astryx-section-card astryx-sticky-surface"
            style={{
              position: "sticky",
              top: 12,
              zIndex: 20,
              backgroundColor: "var(--color-background-card)",
            }}
          >
            <Stack
              direction="horizontal"
              hAlign="between"
              vAlign="center"
              gap={4}
              wrap="wrap"
            >
              <HStack gap={3} vAlign="center" style={{ minWidth: 0, flex: "1 1 240px" }}>
                <Button
                  label="Back to blogs"
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  tooltip="Back to blogs"
                  as={Link}
                  href="/admin/blogs"
                  icon={<Icon icon={ArrowLeft as IconType} size="sm" />}
                />
                <VStack gap={0.5} style={{ minWidth: 0 }}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Heading level={1} color="primary">
                      {isEditing ? "Edit Journal Entry" : "Create New Journal"}
                    </Heading>
                    <Badge
                      variant={isPublished ? "success" : "neutral"}
                      icon={
                        <StatusDot
                          variant={isPublished ? "success" : "neutral"}
                          label={isPublished ? "Published" : "Draft"}
                          isPulsing={isPublished}
                        />
                      }
                      label={isPublished ? "Published" : "Draft Status"}
                    />
                  </HStack>
                  <Text type="supporting" color="secondary">
                    Craft a beautiful story complete with vibrant imagery.
                  </Text>
                </VStack>
              </HStack>

              <HStack gap={2} vAlign="center" wrap="wrap" style={{ flexShrink: 0 }}>
                <Button
                  label="Preview"
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={Eye as IconType} size="sm" />}
                  onClick={() => setPreviewOpen(true)}
                />
                <Button
                  type="submit"
                  label={
                    uploadProgress != null && saveMutation.isPending
                      ? `Uploading ${uploadProgress}%`
                      : "Save Entry"
                  }
                  variant="primary"
                  size="sm"
                  isLoading={saveMutation.isPending}
                  icon={<Icon icon={Save as IconType} size="sm" />}
                />
              </HStack>
            </Stack>
          </Card>
        </AstryxAnimatedItem>

        {/* Two-column Editorial Studio Layout */}
        <div className="astryx-blog-editor-grid">
          {/* Left — Main Writing Desk */}
          <VStack gap={5} style={{ minWidth: 0 }}>
            {/* Story Details */}
            <AstryxSection
              title="Story details"
              subtitle="Headline, URL slug, category, and listing teaser"
              icon={FileText as IconType}
              index={1}
            >
              <VStack gap={4}>
                <TextInput
                  label="Story Title"
                  isRequired
                  size="lg"
                  value={title}
                  onChange={(val) => {
                    setTitle(val);
                    if (!isEditing) {
                      setSlug(
                        val
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/(^-|-$)+/g, ""),
                      );
                    }
                  }}
                  placeholder="e.g. The Legacy of Kalamkari"
                  width="100%"
                />

                <div className="astryx-grid-2" style={{ gap: "var(--spacing-4, 16px)" }}>
                  <TextInput
                    label="Slug"
                    description="URL-friendly identifier"
                    isRequired
                    value={slug}
                    onChange={setSlug}
                    placeholder="the-legacy-of-kalamkari"
                    width="100%"
                  />
                  <Selector
                    label="Category"
                    description="Journal section"
                    options={categoryOptions}
                    value={category}
                    onChange={setCategory}
                    width="100%"
                  />
                </div>

                <TextArea
                  label="Excerpt (listing card)"
                  description="Short teaser for blog listing and Google"
                  value={excerpt}
                  onChange={setExcerpt}
                  rows={3}
                  placeholder="Short teaser for blog listing and Google..."
                  width="100%"
                />
              </VStack>
            </AstryxSection>

            {/* Story Template Picker */}
            <AstryxSection
              title="Story Template"
              subtitle="Layout and typography on the live journal page"
              icon={Layers as IconType}
              index={2}
            >
              <div className="astryx-grid-2" style={{ gap: "var(--spacing-3, 12px)" }}>
                {BLOG_ARTICLE_TEMPLATES.map((tpl) => {
                  const active = articleTemplate === tpl.id;
                  return (
                    <Card
                      key={tpl.id}
                      padding={4}
                      variant={active ? "muted" : "default"}
                      className="astryx-interactive-card"
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (tpl.id === articleTemplate) return;
                        const hasContent = content.trim().length > 20;
                        if (hasContent) {
                          setPendingTemplateSwitch(tpl);
                          return;
                        }
                        setArticleTemplate(tpl.id);
                        setContent(normalizeBlogStorageContent(tpl.starterContent));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (tpl.id === articleTemplate) return;
                          const hasContent = content.trim().length > 20;
                          if (hasContent) {
                            setPendingTemplateSwitch(tpl);
                            return;
                          }
                          setArticleTemplate(tpl.id);
                          setContent(normalizeBlogStorageContent(tpl.starterContent));
                        }
                      }}
                      style={{
                        cursor: "pointer",
                        borderColor: active
                          ? "var(--color-border-emphasized)"
                          : "var(--color-border)",
                        boxShadow: active
                          ? "inset 0 0 0 1px var(--color-text-primary)"
                          : undefined,
                      }}
                    >
                      <VStack gap={1.5}>
                        <HStack hAlign="between" vAlign="center" gap={2}>
                          <Text type="label" weight="semibold" color="primary">
                            {tpl.label}
                          </Text>
                          {active ? (
                            <Badge
                              variant="neutral"
                              icon={<Icon icon={Check as IconType} size="xsm" />}
                              label="Active"
                            />
                          ) : null}
                        </HStack>
                        <Text type="supporting" color="secondary">
                          {tpl.description}
                        </Text>
                      </VStack>
                    </Card>
                  );
                })}
              </div>
            </AstryxSection>

            {/* Rich Text Editor Canvas — the hero moment of this page */}
            <AstryxSection
              title="Content"
              subtitle="Click in text, then Add Media or a thumbnail to insert"
              icon={FileText as IconType}
              contentPadding={4}
              index={3}
            >
              <BlogRichTextEditor
                ref={editorRef}
                value={content}
                onChange={setContent}
                gallery={galleryPreviews}
                onOpenMediaLibrary={() => setMediaLibraryOpen(true)}
                placeholder="Write your journal story…"
              />
            </AstryxSection>

            {/* Collapsible AI Journal Writer — quiet neutral chrome */}
            <AstryxAnimatedItem index={4}>
              <Card padding={4} className="astryx-section-card">
                <Collapsible
                  isOpen={aiOpen}
                  onOpenChange={setAiOpen}
                  trigger={
                    <HStack gap={2} vAlign="center">
                      <Icon icon={Bot as IconType} size="sm" color="secondary" />
                      <Text type="label" weight="semibold" color="primary">
                        AI Journal Writer
                      </Text>
                    </HStack>
                  }
                >
                  <div style={{ paddingTop: 12 }}>
                    <Divider />
                    <div style={{ paddingTop: 16 }}>
                      <AdminAiBlogDraftSection
                        onApply={applyAiDraft}
                        prefill={prefill}
                        compact
                      />
                    </div>
                  </div>
                </Collapsible>
              </Card>
            </AstryxAnimatedItem>

            {/* Collapsible SEO & Tags — clean search snippet preview + live score bar */}
            <AstryxAnimatedItem index={5}>
              <Card padding={4} className="astryx-section-card">
                <Collapsible
                  isOpen={seoOpen}
                  onOpenChange={setSeoOpen}
                  trigger={
                    <HStack
                      hAlign="between"
                      vAlign="center"
                      gap={3}
                      style={{ width: "100%", paddingRight: 8 }}
                    >
                      <HStack gap={2} vAlign="center">
                        <Icon icon={Search as IconType} size="sm" color="secondary" />
                        <Text type="label" weight="semibold" color="primary">
                          SEO &amp; Tags
                        </Text>
                      </HStack>
                      <Badge
                        variant={seoVariant}
                        label={`${seoScore.score}/100`}
                      />
                    </HStack>
                  }
                >
                  <VStack gap={4} style={{ paddingTop: 12 }}>
                    <Divider />
                    <VStack gap={1.5}>
                      <HStack hAlign="between" vAlign="center">
                        <Text type="supporting" color="secondary">
                          Readiness score
                        </Text>
                        <Text type="supporting" color="primary" weight="semibold" hasTabularNumbers>
                          {seoScore.score}/100
                        </Text>
                      </HStack>
                      <ProgressBar
                        value={seoScore.score}
                        max={100}
                        label="SEO score"
                        isLabelHidden
                        variant={seoVariant}
                      />
                    </VStack>

                    {/* Google Search Preview */}
                    <Card variant="muted" padding={4}>
                      <VStack gap={1}>
                        <Text
                          type="body"
                          weight="medium"
                          maxLines={1}
                          style={{ color: "#1a0dab" }}
                        >
                          {seoTitle || title || "SEO Title"}
                        </Text>
                        <Text
                          type="supporting"
                          style={{ color: "#006621" }}
                        >
                          thehouseofrani.com › blog › {slug || "..."}
                        </Text>
                        <Text type="supporting" color="secondary" maxLines={2}>
                          {seoDescription || excerpt || "Meta description preview"}
                        </Text>
                      </VStack>
                    </Card>

                    {seoScore.tips.length > 0 && (
                      <Card padding={3}>
                        <VStack gap={1.5}>
                          {seoScore.tips.map((t) => (
                            <HStack key={t} gap={2} vAlign="start">
                              <Icon
                                icon={AlertCircle as IconType}
                                size="xsm"
                                color="secondary"
                                style={{ marginTop: 2, flexShrink: 0 }}
                              />
                              <Text type="supporting" color="secondary">
                                {t}
                              </Text>
                            </HStack>
                          ))}
                        </VStack>
                      </Card>
                    )}

                    <div className="astryx-grid-2" style={{ gap: "var(--spacing-4, 16px)" }}>
                      <TextInput
                        label="SEO Title"
                        value={seoTitle}
                        onChange={setSeoTitle}
                        placeholder={title}
                        width="100%"
                      />
                      <TextInput
                        label="Meta Description"
                        value={seoDescription}
                        onChange={setSeoDescription}
                        placeholder={excerpt}
                        width="100%"
                      />
                    </div>
                    <TextInput
                      label="Keywords"
                      value={keywordsText}
                      onChange={setKeywordsText}
                      placeholder="banarasi saree, wedding styling"
                      width="100%"
                    />
                    <TextInput
                      label="Tags"
                      value={tagsText}
                      onChange={setTagsText}
                      placeholder="bridal, saree, styling"
                      width="100%"
                    />
                  </VStack>
                </Collapsible>
              </Card>
            </AstryxAnimatedItem>
          </VStack>

          {/* Right — Sticky Publishing & Media Inspector */}
          <div style={{ position: "sticky", top: 92 }}>
            <VStack gap={4}>
              {/* Publishing Card */}
              <AstryxSection
                title="Publishing"
                icon={CalendarClock as IconType}
                padding={4}
                index={1}
              >
                <VStack gap={4}>
                  <Switch
                    label={isPublished ? "Published" : "Draft Status"}
                    description={
                      isPublished
                        ? "Visible on the public journal"
                        : "Saved privately as a draft"
                    }
                    value={isPublished}
                    onChange={(checked) => setIsPublished(checked)}
                  />
                  <Divider />
                  <DateTimeInput
                    label="Schedule auto-publish"
                    presentation="native"
                    value={
                      scheduledPublishAt
                        ? (scheduledPublishAt as ISODateTimeString)
                        : undefined
                    }
                    onChange={(val) => setScheduledPublishAt(val ?? "")}
                  />
                  {scheduledPublishAt && !isPublished && (
                    <Badge variant="success" label="Auto-publish scheduled" />
                  )}
                </VStack>
              </AstryxSection>

              {/* Featured cover & Media sidebar */}
              <BlogMediaSidebar
                rows={galleryRows}
                content={content}
                onSetCover={handleSetCover}
                onInsertInStory={handleInsertInStory}
                onInsertRow={handleInsertRow}
                onOpenMediaLibrary={() => setMediaLibraryOpen(true)}
                onUploadClick={() => mediaUploadRef.current?.click()}
                onLayoutChange={handleLayoutChange}
                onCaptionChange={handleCaptionChange}
                maxImages={10}
              />

              <Button
                label="Browse & crop"
                variant="secondary"
                size="sm"
                width="100%"
                isDisabled={galleryRows.length >= 10}
                icon={<Icon icon={Plus as IconType} size="sm" />}
                onClick={() => browseCropRef.current?.click()}
              />

              {pendingCropFiles.length > 0 && (
                <Banner
                  status="warning"
                  title={`${pendingCropFiles.length} waiting to crop`}
                  endContent={
                    <Button
                      label="Clear queue"
                      variant="ghost"
                      size="sm"
                      onClick={clearPendingCropQueue}
                    />
                  }
                />
              )}

              <Card padding={4} className="astryx-section-card">
                <Collapsible
                  isOpen={galleryManageOpen}
                  onOpenChange={setGalleryManageOpen}
                  trigger={
                    <HStack gap={2} vAlign="center">
                      <Icon icon={ImageIcon as IconType} size="sm" color="secondary" />
                      <Text type="label" weight="semibold" color="primary">
                        Captions &amp; manage
                      </Text>
                    </HStack>
                  }
                >
                  <div style={{ paddingTop: 12 }}>
                    <Divider />
                    <div style={{ paddingTop: 12 }}>
                      <BlogImageGalleryEditor
                        rows={galleryRows}
                        onRowsChange={setGalleryRows}
                        content={content}
                        onContentChange={setContent}
                        onRemoveExisting={
                          isEditing ? requestRemoveExistingImage : undefined
                        }
                        onInsertInStory={handleInsertInStory}
                        onSetCover={handleSetCover}
                        maxImages={10}
                      />
                    </div>
                  </div>
                </Collapsible>
              </Card>
            </VStack>
          </div>
        </div>
      </VStack>

      <input
        ref={browseCropRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        style={{ display: "none" }}
        onChange={handleFileSelect}
        disabled={galleryRows.length >= 10}
      />

      <input
        ref={mediaUploadRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        style={{ display: "none" }}
        onChange={handleQuickUpload}
      />

      {pendingCropPreviewUrl && pendingCropFiles.length > 0 && (
        <CropModal
          imageSrc={pendingCropPreviewUrl}
          originalFile={pendingCropFiles[0]}
          defaultAspect={aspectForLayout(pendingCropLayout)}
          queueLabel={`Image ${galleryRows.length + 1} of ${galleryRows.length + pendingCropFiles.length}`}
          onCropComplete={handleCropComplete}
          onClose={handleCropCancel}
        />
      )}

      <BlogPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={title}
        slug={slug}
        content={content}
        excerpt={excerpt}
        category={category}
        tags={previewTags}
        images={previewImages}
        articleTemplate={articleTemplate}
      />

      <BlogMediaLibraryModal
        open={mediaLibraryOpen}
        onClose={() => setMediaLibraryOpen(false)}
        items={galleryPreviews}
        content={content}
        onInsert={handleInsertInStory}
        onInsertRow={handleInsertRow}
        onSetCover={handleSetCover}
        onSetGallery={handleSetGallery}
        onUploadRequest={() => mediaUploadRef.current?.click()}
        maxImages={10}
      />

      <AlertDialog
        isOpen={pendingTemplateSwitch !== null}
        onOpenChange={(open) => {
          if (!open) setPendingTemplateSwitch(null);
        }}
        title={
          pendingTemplateSwitch
            ? `Switch to "${pendingTemplateSwitch.label}"?`
            : "Switch template?"
        }
        description="This will replace your current content with the template starter text."
        cancelLabel="Cancel"
        actionLabel="Switch template"
        actionVariant="primary"
        onAction={() => {
          if (!pendingTemplateSwitch) return;
          setArticleTemplate(pendingTemplateSwitch.id);
          setContent(
            normalizeBlogStorageContent(pendingTemplateSwitch.starterContent),
          );
          setPendingTemplateSwitch(null);
        }}
      />

      <AlertDialog
        isOpen={pendingDeleteImageId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteImageId(null);
        }}
        title="Delete image?"
        description="Are you sure you want to permanently delete this image from the server?"
        cancelLabel="Cancel"
        actionLabel="Delete"
        actionVariant="destructive"
        onAction={() => {
          void confirmRemoveExistingImage();
        }}
      />
    </form>
  );
}
