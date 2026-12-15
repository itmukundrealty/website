import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articleDescription, canonicalAnnouncementId } from "@/lib/article-seo";
import { getCachedAnnouncementById, getCachedAnnouncements } from "@/lib/server-api";
import AnnouncementDetailClient from "@/components/common/AnnouncementDetailClient";
import { createPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    const announcement = await getCachedAnnouncementById(id);

    if (!announcement) {
        return createPageMetadata({
            path: `/company-announcements/${id}`,
            title: "Announcement Not Found | Mukund MGM Realty",
            description: "This company announcement is no longer available.",
            robots: { index: false, follow: false },
        });
    }

    const published = await getCachedAnnouncements();
    const canonicalId = canonicalAnnouncementId(announcement, published);
    return createPageMetadata({
        path: `/company-announcements/${canonicalId}`,
        title: `${announcement.title} | Mukund MGM Realty`,
        description: articleDescription(announcement),
        image: announcement.imageUrl || undefined,
    });
}

interface AnnouncementDetailPageProps {
    params: Promise<{ id: string }>;
}

export default async function AnnouncementDetailPage({ params }: AnnouncementDetailPageProps) {
    const { id } = await params;
    const announcement = await getCachedAnnouncementById(id);

    if (!announcement) {
        notFound();
    }

    return <AnnouncementDetailClient announcement={announcement} />;
}
