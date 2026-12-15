import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articleDescription, articleLink } from "@/lib/article-seo";
import { getCachedBlogById, getCachedBlogs } from "@/lib/server-api";
import BlogDetailClient from "@/components/InsightComponents/BlogDetailClient";
import { createPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    const blog = await getCachedBlogById(id);

    if (!blog) {
        return createPageMetadata({
            path: `/insights/${id}`,
            title: "Insight Not Found | Mukund MGM Realty",
            description: "This insight is no longer available.",
            robots: { index: false, follow: false },
        });
    }

    const source = articleLink(blog);
    const publisher = source ? new URL(source).hostname.replace(/^www\./, "") : "";
    return createPageMetadata({
        path: `/insights/${id}`,
        title: [blog.title.trim(), publisher, "Mukund MGM Realty Insights"].filter(Boolean).join(" | "),
        description: articleDescription(blog),
        image: blog.imageUrl || undefined,
    });
}

interface BlogDetailPageProps {
    params: Promise<{ id: string }>;
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
    const { id } = await params;
    const blog = await getCachedBlogById(id);

    if (!blog) {
        notFound();
    }

    const allBlogs = await getCachedBlogs().catch(() => []);
    const relatedBlogs = allBlogs
        .filter((b) => b.id !== id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 2);

    return <BlogDetailClient blog={blog} relatedBlogs={relatedBlogs} />;
}
