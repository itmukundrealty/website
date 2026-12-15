import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { getCachedAnnouncements, getCachedBlogs, getCachedJobs } from "@/lib/server-api";
import { canonicalAnnouncementId } from "@/lib/article-seo";

export const revalidate = 3600;

const INDEXABLE_PATHS = [
  "/",
  "/about",
  "/projects",
  "/rudraksh",
  "/kedar",
  "/ashoka-business-center",
  "/ajanta-business-center",
  "/bhargavi-gloria-residency",
  "/evanna-homes",
  "/future",
  "/gokuldham",
  "/kailash",
  "/kudva-grandeur",
  "/madhuban-apartments",
  "/mathura-residency",
  "/mukund-sadan",
  "/nandadeep-apartments",
  "/nandagokul-apartments",
  "/insights",
  "/insight-lists",
  "/company-announcements",
  "/careers",
  "/contact",
  "/privacy-policy",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [blogs, announcements, jobs] = await Promise.all([
    getCachedBlogs(),
    getCachedAnnouncements(),
    getCachedJobs(),
  ]);
  const paths = new Set<string>(INDEXABLE_PATHS);
  function add(section: string, slug: string) {
    if (slug && slug !== "." && slug !== ".." && !slug.includes("/")) {
      paths.add("/" + section + "/" + encodeURIComponent(slug));
    }
  }

  for (const { id } of blogs) add("insights", id);
  for (const item of announcements) {
    add("company-announcements", canonicalAnnouncementId(item, announcements));
  }
  for (const { slug } of jobs) add("careers", slug);

  return Array.from(paths, (path) => ({ url: new URL(path, SITE_URL).href }));
}
