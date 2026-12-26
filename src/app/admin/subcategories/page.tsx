"use client";

import { useState, useEffect, useMemo } from "react";
import { adminApi } from "@/lib/api";
import { fetchAdminCatalogCategories } from "@/lib/adminCatalog";
import { Category, SubCategory } from "@/types";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, Tag, Check } from "lucide-react";
import ImageUploader from "@/components/ui/ImageUploader";
import Image from "next/image";
import { AdminAiCatalogSeoButton } from "@/components/admin/ai";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AstryxAnimatedItem,
  AstryxEmptyCard,
  AstryxPageFrame,
  AstryxSection,
} from "@/components/admin/astryx";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { Drawer, DrawerHeader } from "@astryxdesign/core/Drawer";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import {
  HStack,
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
} from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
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

export default function AdminSubCategoriesPage() {
  const [subcategories, setSubcategories] = useState<SubCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [clearImage, setClearImage] = useState(false);

  const emptyForm = {
    name: "",
    categoryId: "",
    description: "",
    sortOrder: "0",
    isActive: true,
    metaTitle: "",
    metaDescription: "",
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k: keyof typeof emptyForm, v: string | boolean) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c._id, label: c.name })),
    [categories],
  );

  const fetchData = async () => {
    try {
      setLoading(true);
      const [catsRes, subsRes] = await Promise.all([
        fetchAdminCatalogCategories().then((cats) => ({
          data: { categories: cats },
        })),
        adminApi.getSubcategories(),
      ]);
      setCategories(catsRes.data?.categories || []);
      setSubcategories(subsRes.data?.subcategories || []);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreate = () => {
    setForm({ ...emptyForm, categoryId: categories[0]?._id || "" });
    setNewImageFile(null);
    setClearImage(false);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (sub: SubCategory) => {
    setForm({
      name: sub.name,
      categoryId:
        typeof sub.categoryId === "string"
          ? sub.categoryId
          : sub.categoryId._id,
      description: sub.description || "",
      sortOrder: String(sub.sortOrder || 0),
      isActive: sub.isActive,
      metaTitle: sub.metaTitle || "",
      metaDescription: sub.metaDescription || "",
    });
    setNewImageFile(null);
    setClearImage(false);
    setEditingId(sub._id);
    setShowForm(true);
  };

  const removeSubcategoryImage = () => {
    setNewImageFile(null);
    setClearImage(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!form.name.trim()) return toast.error("Subcategory name required");
    if (!form.categoryId) return toast.error("Parent Category required");
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("categoryId", form.categoryId);
      if (form.description) fd.append("description", form.description);
      fd.append("sortOrder", String(parseInt(form.sortOrder, 10) || 0));
      fd.append("isActive", String(form.isActive));
      if (form.metaTitle) fd.append("metaTitle", form.metaTitle);
      if (form.metaDescription)
        fd.append("metaDescription", form.metaDescription);
      if (newImageFile) fd.append("avatar", newImageFile);
      if (clearImage && !newImageFile) fd.append("clearImage", "true");

      if (editingId) {
        await adminApi.updateSubcategory(editingId, fd);
        toast.success("Subcategory updated");
      } else {
        await adminApi.createSubcategory(fd);
        toast.success("Subcategory created");
      }

      setShowForm(false);
      fetchData();
    } catch (err: unknown) {
      toast.error((err as { message?: string }).message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteSubcategory(deleteTarget.id);
      toast.success("Deleted");
      setSubcategories((prev) => prev.filter((c) => c._id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error((err as { message?: string }).message || "Cannot delete");
    } finally {
      setDeleting(false);
    }
  };

  const editingSub = subcategories.find((c) => c._id === editingId);
  const existingSubcategoryImageUrl = clearImage
    ? null
    : (editingSub?.image ?? null);

  return (
    <AstryxPageFrame>
      <AdminPageHeader
        title="Subcategories"
        description={`${subcategories.length} subcategories · manage product organisation`}
        actions={
          <Button
            label="Add Subcategory"
            variant="primary"
            icon={<Icon icon={Plus as IconType} size="sm" />}
            onClick={openCreate}
          />
        }
      />

      {loading ? (
        <AstryxSection padding={0} index={1}>
          <VStack gap={0}>
            {[...Array(6)].map((_, i) => (
              <div key={i}>
                <div style={{ padding: "var(--spacing-4, 16px)" }}>
                  <HStack gap={3} vAlign="center">
                    <Skeleton width={44} height={56} radius={2} index={i} />
                    <VStack gap={1.5} style={{ flex: 1 }}>
                      <Skeleton width="30%" height={14} radius={1} index={i} />
                      <Skeleton
                        width="44%"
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
      ) : subcategories.length === 0 ? (
        <AstryxAnimatedItem index={1}>
          <AstryxEmptyCard
            icon={<Icon icon={Tag as IconType} size="lg" />}
            title="No subcategories yet"
            actions={
              <Button
                label="Create your first subcategory →"
                variant="secondary"
                onClick={openCreate}
              />
            }
          />
        </AstryxAnimatedItem>
      ) : (
        <AstryxSection padding={0} index={1}>
          <div style={{ overflowX: "auto" }}>
            <Table density="balanced" dividers="rows" hasHover>
              <TableHeader>
                <TableRow isHeaderRow>
                  <TableHeaderCell>Subcategory</TableHeaderCell>
                  <TableHeaderCell>Parent Category</TableHeaderCell>
                  <TableHeaderCell>Sort Order</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "right" }}>
                    Actions
                  </TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subcategories.map((sub) => {
                  const parentCat = categories.find(
                    (c) =>
                      c._id ===
                      (typeof sub.categoryId === "string"
                        ? sub.categoryId
                        : sub.categoryId?._id),
                  );
                  return (
                    <TableRow key={sub._id} className="astryx-row-interactive">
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
                            {sub.image ? (
                              <Image
                                src={sub.image}
                                alt={sub.name}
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
                              {sub.name}
                            </Text>
                            {sub.description ? (
                              <Text
                                type="supporting"
                                color="secondary"
                                className="line-clamp-1"
                              >
                                {sub.description}
                              </Text>
                            ) : null}
                          </VStack>
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text type="body" weight="medium" color="secondary">
                          {parentCat?.name || sub.categorySlug}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text
                          type="body"
                          color="secondary"
                          hasTabularNumbers
                        >
                          {sub.sortOrder}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={sub.isActive ? "success" : "neutral"}
                          label={sub.isActive ? "Active" : "Inactive"}
                        />
                      </TableCell>
                      <TableCell style={{ textAlign: "right" }}>
                        <HStack gap={1} hAlign="end">
                          <Button
                            label={`Edit ${sub.name}`}
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            icon={<Icon icon={Pencil as IconType} size="sm" />}
                            onClick={() => openEdit(sub)}
                          />
                          <Button
                            label={`Delete ${sub.name}`}
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            icon={<Icon icon={Trash2 as IconType} size="sm" />}
                            onClick={() =>
                              setDeleteTarget({ id: sub._id, name: sub.name })
                            }
                          />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </AstryxSection>
      )}

      {/* Side drawer form */}
      <Drawer
        isOpen={showForm}
        onOpenChange={(open) => setShowForm(open)}
        side="end"
        width={448}
        purpose="form"
        padding={0}
        label={editingId ? "Edit Subcategory" : "New Subcategory"}
      >
        <Layout
          height="fill"
          defaultHasDividers
          header={
            <DrawerHeader
              title={editingId ? "Edit Subcategory" : "New Subcategory"}
              subtitle={
                editingId ? editingSub?.name : "Fill in the details below"
              }
              onOpenChange={(open) => setShowForm(open)}
              hasDivider
            />
          }
          content={
            <LayoutContent>
              <form
                id="subcategory-form"
                onSubmit={handleSubmit}
                style={{ padding: "var(--spacing-5, 20px)" }}
              >
                <VStack gap={5}>
                  <Card variant="muted" padding={4}>
                    <ImageUploader
                      maxFiles={1}
                      aspectRatio="3:4"
                      maxSizeMB={2}
                      existingImages={
                        newImageFile
                          ? []
                          : existingSubcategoryImageUrl
                            ? [existingSubcategoryImageUrl]
                            : []
                      }
                      onRemoveExisting={
                        editingId ? removeSubcategoryImage : undefined
                      }
                      onChange={(files) => {
                        setNewImageFile(files[0] || null);
                        if (files[0]) setClearImage(false);
                      }}
                      label="Subcategory Image"
                      hint="Recommended: 600x800px, max 2MB."
                    />
                  </Card>

                  <TextInput
                    label="Name"
                    isRequired
                    value={form.name}
                    onChange={(val) => set("name", val)}
                    placeholder="e.g. Banarasi"
                  />

                  <Selector
                    label="Parent Category"
                    isRequired
                    options={categoryOptions}
                    value={form.categoryId || undefined}
                    onChange={(val) => set("categoryId", val)}
                    placeholder="Select a category"
                  />

                  <TextArea
                    label="Description"
                    value={form.description}
                    onChange={(val) => set("description", val)}
                    placeholder="Short description..."
                    rows={3}
                  />

                  <Divider />

                  <VStack gap={4}>
                    <Heading level={3} color="primary">
                      Search Engine Optimisation
                    </Heading>

                    <AdminAiCatalogSeoButton
                      kind="subcategory"
                      name={form.name}
                      parentCategoryName={
                        categories.find((c) => c._id === form.categoryId)
                          ?.name || ""
                      }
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
                      placeholder="e.g. Buy Chanderi Sarees Online India"
                      description={`${form.metaTitle.length}/70 · Brand is added automatically if missing`}
                    />

                    <TextArea
                      label="Meta Description"
                      value={form.metaDescription}
                      onChange={(val) =>
                        set("metaDescription", val.slice(0, 160))
                      }
                      placeholder="Shop this collection online with pan-India delivery..."
                      rows={2}
                      description={`${form.metaDescription.length}/160 · Aim for 140–160 characters`}
                    />
                  </VStack>

                  <TextInput
                    label="Sort Order"
                    value={form.sortOrder}
                    onChange={(val) => set("sortOrder", val)}
                    inputMode="numeric"
                  />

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
                  form="subcategory-form"
                  label={editingId ? "Save Changes" : "Create Subcategory"}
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
        title="Delete subcategory?"
        description={
          deleteTarget
            ? `Delete subcategory "${deleteTarget.name}"? Products using this must be reassigned.`
            : ""
        }
        cancelLabel="Cancel"
        actionLabel="Delete"
        actionVariant="destructive"
        isActionLoading={deleting}
        onAction={() => void confirmDelete()}
      />
    </AstryxPageFrame>
  );
}
