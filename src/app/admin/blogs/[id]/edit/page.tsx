"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { Center } from "@astryxdesign/core/Center";
import { Spinner } from "@astryxdesign/core/Spinner";
import BlogForm from "@/components/admin/BlogForm";
import AdminErrorState from "@/components/admin/AdminErrorState";
import { AstryxAnimatedItem, AstryxPageFrame } from "@/components/admin/astryx";
import { blogApi } from "@/lib/api";

export default function EditBlogPage() {
  const { id } = useParams() as { id: string };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-blog", id],
    // In our backend getAdminAll returns all blogs, but to get a specific one maybe we get by slug?
    // Wait, the API doesn't have an admin-specific "get by ID" method if the blog is DRAFT.
    // Our getBlogBySlug requires isPublished: true.
    // We should probably hit `/blogs/admin/all` and filter client-side since there isn't a huge amount.
    queryFn: async () => {
      // Fetching up to 100 on admin all, realistically there aren't too many
      const res = await blogApi.getAdminAll({ limit: 100 });
      const found = res.data?.blogs?.find((b: { _id: string }) => b._id === id);
      if (!found) {
        throw new Error("Blog not found");
      }
      return found;
    },
  });

  if (isLoading) {
    return (
      <AstryxPageFrame>
        <Center minHeight={260} padding={8}>
          <Spinner size="lg" label="Loading blog..." />
        </Center>
      </AstryxPageFrame>
    );
  }

  if (error || !data) {
    return (
      <AstryxPageFrame>
        <AdminErrorState
          title="Failed to load blog"
          message="Failed to load blog data or blog not found."
          onRetry={() => void refetch()}
        />
      </AstryxPageFrame>
    );
  }

  return (
    <AstryxPageFrame>
      <AstryxAnimatedItem index={0}>
        <BlogForm initialData={data} />
      </AstryxAnimatedItem>
    </AstryxPageFrame>
  );
}
