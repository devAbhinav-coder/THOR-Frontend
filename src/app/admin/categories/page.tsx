"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { adminApi } from "@/lib/api";
import { Category } from "@/types";
import ImageUploader from "@/components/ui/ImageUploader";
import toast from "react-hot-toast";
import {
  Plus,
  Pencil,
  Trash2,
  Tag,
  Check,
  LayoutGrid,
  List,
} from "lucide-react";
import { AdminAiCatalogSeoButton } from "@/components/admin/ai";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
} from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Switch } from "@astryxdesign/core/Switch";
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

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [clearImage, setClearImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const emptyForm = {
    name: "",
    description: "",
    isActive: true,
    minOrderQty: "1",
    metaTitle: "",
    metaDescription: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k: keyof typeof emptyForm, v: string | boolean) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const { data: categories = [], isLoading: loading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const res = await adminApi.getCategories({ active: false });
      return res.data.categories as Category[];
    },
  });

  const refreshCategories = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-categories"] });

  const openCreate = () => {
    setForm(emptyForm);
    setNewImageFile(null);
    setClearImage(false);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (cat: Category) => {
    setForm({
      name: cat.name,
      description: cat.description || "",
      isActive: cat.isActive,
      minOrderQty: String(cat.minOrderQty || 1),
      metaTitle: cat.metaTitle || "",
      metaDescription: cat.metaDescription || "",
    });
    setNewImageFile(null);
    setClearImage(false);
    setEditingId(cat._id);
    setShowForm(true);
  };

  const removeCategoryImage = () => {
    setNewImageFile(null);
    setClearImage(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!form.name.trim()) return toast.error("Category name required");
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      if (form.description) fd.append("description", form.description);
      fd.append("isActive", String(form.isActive));
      fd.append("isGiftCategory", "false");
      fd.append("minOrderQty", form.minOrderQty || "1");
      if (form.metaTitle) fd.append("metaTitle", form.metaTitle);
      if (form.metaDescription)
        fd.append("metaDescription", form.metaDescription);
      if (newImageFile) fd.append("avatar", newImageFile);
      if (clearImage && !newImageFile) fd.append("clearImage", "true");

      if (editingId) {
        await adminApi.updateCategory(editingId, fd);
        toast.success("Category updated");
      } else {
        await adminApi.createCategory(fd);
        toast.success("Category created");
      }
      setShowForm(false);
      void refreshCategories();
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
    } catch (err: unknown) {
      toast.error((err as { message?: string }).message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteCategory(id),
    onSuccess: () => {
      toast.success("Deleted");
      setDeleteTarget(null);
      void refreshCategories();
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string }).message || "Cannot delete");
    },
  });

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const editingCat = categories.find((c) => c._id === editingId);
  const existingCategoryImageUrl = clearImage
    ? null
    : (editingCat?.image ?? null);

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="Categories"
        description={`${categories.length} categories · manage product organisation`}
        actions={
          <HStack gap={2} vAlign="center">
            <SegmentedControl
              label="View mode"
              value={viewMode}
              onChange={(val) => setViewMode(val as "grid" | "list")}
              size="sm"
            >
              <SegmentedControlItem
                value="grid"
                label="Grid view"
                isLabelHidden
                icon={<Icon icon={LayoutGrid as IconType} size="sm" />}
              />
              <SegmentedControlItem
                value="list"
                label="List view"
                isLabelHidden
                icon={<Icon icon={List as IconType} size="sm" />}
              />
            </SegmentedControl>
            <Button
              label="Add Category"
              variant="primary"
              icon={<Icon icon={Plus as IconType} size="sm" />}
              onClick={openCreate}
            />
          </HStack>
        }
      />

      {loading ? (
        viewMode === "grid" ? (
          <Grid columns={{ minWidth: 190, max: 5 }} gap={4}>
            {[...Array(6)].map((_, i) => (
              <Card key={i} padding={0} style={{ overflow: "hidden" }}>
                <div style={{ aspectRatio: "3/4", position: "relative" }}>
                  <Skeleton width="100%" height="100%" radius={0} index={i} />
                </div>
                <div style={{ padding: "var(--spacing-3, 12px)" }}>
                  <Skeleton width="65%" height={16} radius={1} index={i + 1} />
                </div>
              </Card>
            ))}
          </Grid>
        ) : (
          <AstryxSection padding={0} index={1}>
            <VStack gap={0}>
              {[...Array(6)].map((_, i) => (
                <div key={i}>
                  <div style={{ padding: "var(--spacing-4, 16px)" }}>
                    <HStack gap={3} vAlign="center">
                      <Skeleton width={44} height={56} radius={2} index={i} />
                      <VStack gap={1.5} style={{ flex: 1 }}>
                        <Skeleton
                          width="32%"
                          height={14}
                          radius={1}
                          index={i}
                        />
                        <Skeleton
                          width="48%"
                          height={12}
                          radius={1}
                          index={i + 1}
                        />
                      </VStack>
                      <Skeleton
                        width={68}
                        height={22}
                        radius="rounded"
                        index={i + 1}
                      />
                    </HStack>
                  </div>
                  {i < 5 ? <Divider /> : null}
                </div>
              ))}
            </VStack>
          </AstryxSection>
        )
      ) : categories.length === 0 ? (
        <AstryxAnimatedItem index={1}>
          <AstryxEmptyCard
            icon={<Icon icon={Tag as IconType} size="lg" />}
            title="No categories yet"
            actions={
              <Button
                label="Create your first category →"
                variant="secondary"
                onClick={openCreate}
              />
            }
          />
        </AstryxAnimatedItem>
      ) : viewMode === "grid" ? (
        <div key="grid" className="astryx-panel-switch">
          <Grid columns={{ minWidth: 190, max: 5 }} gap={4}>
            {categories.map((cat, idx) => (
              <AstryxAnimatedItem key={cat._id} index={idx}>
                <Card
                  padding={0}
                  className="group astryx-interactive-card"
                  style={{ overflow: "hidden", height: "100%" }}
                >
                  <div
                    style={{
                      position: "relative",
                      aspectRatio: "3/4",
                      backgroundColor: "var(--color-background-muted)",
                      overflow: "hidden",
                    }}
                  >
                    {cat.image ? (
                      <Image
                        src={cat.image}
                        alt={cat.name}
                        fill
                        sizes="300px"
                        className="object-contain"
                      />
                    ) : (
                      <Center
                        style={{
                          position: "absolute",
                          inset: 0,
                          color: "var(--color-text-disabled)",
                        }}
                      >
                        <Icon icon={Tag as IconType} size="lg" />
                      </Center>
                    )}

                    <div
                      style={{
                        position: "absolute",
                        top: "var(--spacing-2, 8px)",
                        left: "var(--spacing-2, 8px)",
                      }}
                    >
                      <Badge
                        variant={cat.isActive ? "success" : "neutral"}
                        label={cat.isActive ? "Active" : "Off"}
                      />
                    </div>

                    <div
                      className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
                      style={{
                        position: "absolute",
                        top: "var(--spacing-2, 8px)",
                        right: "var(--spacing-2, 8px)",
                      }}
                    >
                      <HStack gap={1.5}>
                        <Button
                          label={`Edit ${cat.name}`}
                          isIconOnly
                          size="sm"
                          variant="secondary"
                          icon={<Icon icon={Pencil as IconType} size="sm" />}
                          onClick={() => openEdit(cat)}
                        />
                        <Button
                          label={`Delete ${cat.name}`}
                          isIconOnly
                          size="sm"
                          variant="destructive"
                          icon={<Icon icon={Trash2 as IconType} size="sm" />}
                          onClick={() => handleDelete(cat._id, cat.name)}
                        />
                      </HStack>
                    </div>
                  </div>
                  <div style={{ padding: "var(--spacing-3, 12px)" }}>
                    <Text
                      type="body"
                      weight="semibold"
                      color="primary"
                      maxLines={1}
                      as="p"
                    >
                      {cat.name}
                    </Text>
                  </div>
                </Card>
              </AstryxAnimatedItem>
            ))}
          </Grid>
        </div>
      ) : (
        <div key="list" className="astryx-panel-switch">
          <AstryxSection padding={0} index={1}>
            <div style={{ overflowX: "auto" }}>
              <Table density="balanced" dividers="rows" hasHover>
                <TableHeader>
                  <TableRow isHeaderRow>
                    <TableHeaderCell>Category</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell style={{ textAlign: "right" }}>
                      Actions
                    </TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat._id} className="astryx-row-interactive">
                      <TableCell>
                        <HStack gap={3} vAlign="center">
                          <div
                            style={{
                              position: "relative",
                              height: 56,
                              width: 44,
                              borderRadius: "var(--radius-element, 8px)",
                              overflow: "hidden",
                              backgroundColor: "var(--color-background-muted)",
                              border: "1px solid var(--color-border)",
                              flexShrink: 0,
                            }}
                          >
                            {cat.image ? (
                              <Image
                                src={cat.image}
                                alt={cat.name}
                                fill
                                sizes="44px"
                                className="object-cover object-top"
                              />
                            ) : (
                              <Center
                                style={{
                                  position: "absolute",
                                  inset: 0,
                                  color: "var(--color-text-disabled)",
                                }}
                              >
                                <Icon icon={Tag as IconType} size="sm" />
                              </Center>
                            )}
                          </div>
                          <VStack gap={0.5} style={{ minWidth: 0 }}>
                            <Text type="body" weight="semibold" color="primary">
                              {cat.name}
                            </Text>
                            {cat.description ? (
                              <Text
                                type="supporting"
                                color="secondary"
                                className="line-clamp-1"
                              >
                                {cat.description}
                              </Text>
                            ) : null}
                          </VStack>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={cat.isActive ? "success" : "neutral"}
                          label={cat.isActive ? "Active" : "Inactive"}
                        />
                      </TableCell>
                      <TableCell style={{ textAlign: "right" }}>
                        <HStack gap={1} hAlign="end">
                          <Button
                            label={`Edit ${cat.name}`}
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            icon={<Icon icon={Pencil as IconType} size="sm" />}
                            onClick={() => openEdit(cat)}
                          />
                          <Button
                            label={`Delete ${cat.name}`}
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            icon={<Icon icon={Trash2 as IconType} size="sm" />}
                            onClick={() => handleDelete(cat._id, cat.name)}
                          />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </AstryxSection>
        </div>
      )}

      {/* Side drawer form */}
      <Drawer
        isOpen={showForm}
        onOpenChange={(open) => setShowForm(open)}
        side="end"
        width={448}
        purpose="form"
        padding={0}
        label={editingId ? "Edit Category" : "New Category"}
      >
        <Layout
          height="fill"
          defaultHasDividers
          header={
            <DrawerHeader
              title={editingId ? "Edit Category" : "New Category"}
              subtitle={
                editingId
                  ? editingCat?.name
                  : "Fill in the category details below"
              }
              onOpenChange={(open) => setShowForm(open)}
              hasDivider
            />
          }
          content={
            <LayoutContent>
              <form
                id="category-form"
                onSubmit={handleSubmit}
                style={{ padding: "var(--spacing-5, 20px)" }}
              >
                <VStack gap={5}>
                  <ImageUploader
                    maxFiles={1}
                    aspectRatio="3:4"
                    maxSizeMB={2}
                    existingImages={
                      newImageFile
                        ? []
                        : existingCategoryImageUrl
                          ? [existingCategoryImageUrl]
                          : []
                    }
                    onRemoveExisting={
                      editingId ? removeCategoryImage : undefined
                    }
                    onChange={(files) => {
                      setNewImageFile(files[0] || null);
                      if (files[0]) setClearImage(false);
                    }}
                    label="Category Image"
                    hint="Portrait 3:4 recommended (e.g. 600×800px). Full image will show without cropping."
                  />

                  <TextInput
                    label="Name"
                    isRequired
                    value={form.name}
                    onChange={(val) => set("name", val)}
                    placeholder="e.g. Sarees"
                  />

                  <TextArea
                    label="Description"
                    value={form.description}
                    onChange={(val) => set("description", val)}
                    placeholder="Short description of this category..."
                    rows={3}
                  />

                  <Divider />

                  <VStack gap={4}>
                    <Heading level={3} color="primary">
                      Search Engine Optimisation
                    </Heading>

                    <AdminAiCatalogSeoButton
                      kind="category"
                      name={form.name}
                      description={form.description}
                      onApply={({ metaTitle, metaDescription }) => {
                        setForm((prev) => ({
                          ...prev,
                          metaTitle,
                          metaDescription,
                        }));
                      }}
                    />

                    <TextInput
                      label="Meta Title"
                      value={form.metaTitle}
                      onChange={(val) => set("metaTitle", val.slice(0, 70))}
                      placeholder="e.g. Buy Premium Sarees Online India"
                      description={`${form.metaTitle.length}/70 · Brand is added automatically if missing`}
                    />

                    <TextArea
                      label="Meta Description"
                      value={form.metaDescription}
                      onChange={(val) =>
                        set("metaDescription", val.slice(0, 160))
                      }
                      placeholder="Explore our exquisite collection of handcrafted sarees..."
                      rows={2}
                      description={`${form.metaDescription.length}/160 · Aim for 140–160 characters`}
                    />
                  </VStack>

                  <Card variant="muted" padding={4}>
                    <Switch
                      label="Active"
                      description="Visible in shop and home page"
                      value={form.isActive}
                      onChange={(checked) => set("isActive", checked)}
                      labelPosition="start"
                      labelSpacing="spread"
                      width="100%"
                    />
                  </Card>
                </VStack>
              </form>
            </LayoutContent>
          }
          footer={
            <LayoutFooter hasDivider>
              <HStack gap={3} hAlign="between" style={{ width: "100%" }}>
                <Button
                  label="Cancel"
                  variant="secondary"
                  width="100%"
                  onClick={() => setShowForm(false)}
                />
                <Button
                  type="submit"
                  form="category-form"
                  label={editingId ? "Save Changes" : "Create Category"}
                  variant="primary"
                  width="100%"
                  isLoading={saving}
                  isDisabled={saving}
                  icon={
                    !saving ? (
                      <Icon icon={Check as IconType} size="sm" />
                    ) : undefined
                  }
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Drawer>

      <AlertDialog
        isOpen={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete category?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? Products using this category must be reassigned first.`
            : ""
        }
        cancelLabel="Cancel"
        actionLabel="Delete"
        actionVariant="destructive"
        isActionLoading={deleteMutation.isPending}
        onAction={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </AstryxPageFrame>
  );
}
