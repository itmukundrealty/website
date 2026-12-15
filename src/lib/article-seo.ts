import type { Blog } from "./api";

// Some press releases were imported twice. Consolidate only matching titles
// with the same published source, keeping both reader-facing pages intact.
export function canonicalAnnouncementId(article: Blog, published: Blog[]) {
  if (!article.customLinkUrl) return article.id;
  const matches = published.filter((other) =>
    other.title.trim() === article.title.trim() &&
    other.customLinkUrl === article.customLinkUrl
  );
  if (matches.length < 2) return article.id;
  return matches.sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
  )[0].id;
}

export function articleDescription(article: Blog) {
  const summary = article.summary?.replace(/\s+/g, " ").trim() || "";
  // Imported press items often use only the date or photo credit as a summary.
  const description = summary.length < 60
    ? [article.title.trim(), summary].filter(Boolean).join(" — ")
    : summary;
  return Array.from(description).slice(0, 160).join("");
}

export function articleLink(article: Blog) {
  const link = article.customLinkUrl?.trim();
  if (!link) return undefined;
  if (article.id === "PzmoUYI7fCrZ0s6YiPgo" && link.endsWith("V4 News")) {
    return "https://v4news.com/mukund-realty/";
  }
  try {
    const url = new URL(link);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
