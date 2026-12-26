"use client";

import { useSearchParams } from "next/navigation";
import BlogForm from "@/components/admin/BlogForm";
import { AstryxAnimatedItem, AstryxPageFrame } from "@/components/admin/astryx";

export default function NewBlogPage() {
  const sp = useSearchParams();
  const prefill = {
    topic: sp.get("topic") || undefined,
    keywords: sp.get("keywords") || undefined,
    category: sp.get("category") || undefined,
  };

  return (
    <AstryxPageFrame>
      <AstryxAnimatedItem index={0}>
        <BlogForm prefill={prefill} />
      </AstryxAnimatedItem>
    </AstryxPageFrame>
  );
}
