import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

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

export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_PATHS.map((path) => ({
    url: new URL(path, SITE_URL).toString(),
  }));
}
