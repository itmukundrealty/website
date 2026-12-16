import { teamImageUrl } from "./team-image";
import { unstable_cache } from "next/cache";
import {
    Blog,
    TeamMember,
    Testimonial,
    DEFAULT_TESTIMONIALS,
    DEFAULT_PLACEHOLDER_IMAGE,
    extractYouTubeEmbedUrl,
    normalizeImageUrl,
    CMS_BASE_URL,
} from "./api";

const IS_DEV = process.env.NODE_ENV === "development";
const REVALIDATE_INTERVAL = 3600; // 1 hour Next.js ISR fallback
const EDGE_CACHE_TTL = 60; // 1 min per-PoP Cloudflare Cache API TTL so cross-PoP edits stay fresh while same-PoP purges immediately
const CMS_FETCH_TIMEOUT_MS = 4500;
const FIREBASE_PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "mukund-website";
const CACHE_ORIGIN = "https://cms-cache.internal/v2";

function cmsFetchOptions(tags: string[]): RequestInit {
    return IS_DEV
        ? { cache: "no-store" }
        : { next: { tags, revalidate: REVALIDATE_INTERVAL } };
}

function cachedServerQuery<T>(fn: () => Promise<T>, keyParts: string[], tags: string[]): () => Promise<T> {
    if (IS_DEV) {
        return fn;
    }
    return unstable_cache(fn, keyParts, { tags, revalidate: REVALIDATE_INTERVAL });
}

type RawRecord = Record<string, unknown>;

// ----------------------------------------------------
// Worker-safe Fetch, Edge Cache & Firestore REST Helpers
// ----------------------------------------------------
const inflightRequests = new Map<string, Promise<unknown>>();

function getDefaultCache(): Cache | null {
    try {
        if (typeof caches !== "undefined") {
            const cacheStorage = caches as unknown as { default?: Cache };
            if (cacheStorage.default) {
                return cacheStorage.default;
            }
        }
    } catch {
        // Not running in Cloudflare Workers
    }
    return null;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = CMS_FETCH_TIMEOUT_MS): Promise<Response> {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
        return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...init, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

async function withEdgeCache<T>(
    cacheKey: string,
    ttlSeconds: number,
    loader: () => Promise<{ data: T; shouldCache: boolean }>
): Promise<T> {
    const cfCache = getDefaultCache();
    const cacheUrl = `${CACHE_ORIGIN}/${encodeURIComponent(cacheKey)}`;

    if (cfCache) {
        try {
            const cached = await cfCache.match(cacheUrl);
            if (cached) {
                return (await cached.json()) as T;
            }
        } catch {
            // Continue to origin fetch
        }
    }

    const existing = inflightRequests.get(cacheKey);
    if (existing) {
        return existing as Promise<T>;
    }

    const promise = (async () => {
        const { data, shouldCache } = await loader();
        if (cfCache && shouldCache) {
            try {
                await cfCache.put(
                    cacheUrl,
                    new Response(JSON.stringify(data), {
                        headers: {
                            "Content-Type": "application/json",
                            "Cache-Control": `public, max-age=${ttlSeconds}`,
                        },
                    })
                );
            } catch {
                // Non-fatal cache write failure
            }
        }
        return data;
    })();

    inflightRequests.set(cacheKey, promise);
    try {
        return await promise;
    } finally {
        inflightRequests.delete(cacheKey);
    }
}

export async function invalidateServerCache(tags: string[], paths: string[] = []): Promise<string[]> {
    const cfCache = getDefaultCache();
    if (!cfCache) return [];

    const keysToDelete = new Set<string>();
    for (const rawTag of tags) {
        const tag = rawTag.trim();
        if (tag === "blogs" || tag === "insights") {
            keysToDelete.add("blogs-list-v2");
        } else if (tag.startsWith("blog-")) {
            keysToDelete.add(`blog-detail-${tag.slice(5)}-v2`);
            keysToDelete.add("blogs-list-v2");
        } else if (tag === "announcements") {
            keysToDelete.add("announcements-list-v2");
        } else if (tag.startsWith("announcement-")) {
            keysToDelete.add(`announcement-detail-${tag.slice(13)}-v2`);
            keysToDelete.add("announcements-list-v2");
        } else if (tag === "team") {
            keysToDelete.add("team-list-v3");
        } else if (tag === "testimonials") {
            keysToDelete.add("testimonials-list-v2");
        } else if (tag === "careers" || tag === "jobs") {
            keysToDelete.add("careers-list-v2");
        } else if (tag.startsWith("features-")) {
            keysToDelete.add(`project-features-${tag.slice(9)}-v2`);
        } else if (tag.startsWith("project-")) {
            keysToDelete.add(`project-features-${tag.slice(8)}-v2`);
        }
    }

    for (const rawPath of paths) {
        const p = rawPath.trim();
        if (p === "/") {
            keysToDelete.add("blogs-list-v2");
            keysToDelete.add("testimonials-list-v2");
        } else if (p === "/about") {
            keysToDelete.add("team-list-v3");
        } else if (p === "/insights" || p === "/insight-lists") {
            keysToDelete.add("blogs-list-v2");
            keysToDelete.add("announcements-list-v2");
        } else if (p.startsWith("/insights/")) {
            const id = p.slice("/insights/".length).split("/")[0];
            if (id) keysToDelete.add(`blog-detail-${id}-v2`);
            keysToDelete.add("blogs-list-v2");
        } else if (p === "/company-announcements") {
            keysToDelete.add("announcements-list-v2");
        } else if (p.startsWith("/company-announcements/")) {
            const id = p.slice("/company-announcements/".length).split("/")[0];
            if (id) keysToDelete.add(`announcement-detail-${id}-v2`);
            keysToDelete.add("announcements-list-v2");
        } else if (p.startsWith("/careers")) {
            keysToDelete.add("careers-list-v2");
        } else if (p.length > 1) {
            const projectId = p.slice(1).split("/")[0];
            if (projectId) keysToDelete.add(`project-features-${projectId}-v2`);
        }
    }

    const keys = Array.from(keysToDelete);
    await Promise.all(
        keys.map((key) =>
            cfCache.delete(`${CACHE_ORIGIN}/${encodeURIComponent(key)}`).catch(() => false)
        )
    );
    return keys;
}

function decodeFirestoreValue(val: unknown): unknown {
    if (!val || typeof val !== "object") return undefined;
    const obj = val as RawRecord;
    if ("stringValue" in obj) return obj.stringValue;
    if ("integerValue" in obj) return Number(obj.integerValue);
    if ("doubleValue" in obj) return Number(obj.doubleValue);
    if ("booleanValue" in obj) return Boolean(obj.booleanValue);
    if ("timestampValue" in obj) return obj.timestampValue;
    if ("nullValue" in obj) return null;
    if ("arrayValue" in obj) {
        const arrObj = obj.arrayValue as { values?: unknown[] } | undefined;
        return Array.isArray(arrObj?.values) ? arrObj.values.map(decodeFirestoreValue) : [];
    }
    if ("mapValue" in obj) {
        const out: RawRecord = {};
        const mapObj = obj.mapValue as { fields?: Record<string, unknown> } | undefined;
        const fields = mapObj?.fields || {};
        for (const [k, v] of Object.entries(fields)) {
            out[k] = decodeFirestoreValue(v);
        }
        return out;
    }
    return undefined;
}

function decodeFirestoreDocument(doc: unknown): RawRecord {
    const docObj = (doc && typeof doc === "object" ? doc : {}) as {
        name?: unknown;
        fields?: Record<string, unknown>;
    };
    const id = typeof docObj.name === "string" ? docObj.name.split("/").pop() || "" : "";
    const out: RawRecord = { id };
    const fields = docObj.fields || {};
    for (const [k, v] of Object.entries(fields)) {
        out[k] = decodeFirestoreValue(v);
    }
    return out;
}

async function fetchFirestoreCollection(collectionName: string, fieldMask?: string[]): Promise<RawRecord[] | null> {
    if (!FIREBASE_PROJECT_ID) return null;
    try {
        const docs: RawRecord[] = [];
        let pageToken = "";
        for (let page = 0; page < 5; page++) {
            const params = new URLSearchParams({ pageSize: "100" });
            if (pageToken) params.set("pageToken", pageToken);
            if (fieldMask && fieldMask.length > 0) {
                for (const f of fieldMask) {
                    params.append("mask.fieldPaths", f);
                }
            }
            const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${collectionName}?${params.toString()}`;
            const res = await fetchWithTimeout(url, {}, CMS_FETCH_TIMEOUT_MS);
            if (!res.ok) return null;
            const json = (await res.json()) as { documents?: unknown[]; nextPageToken?: string };
            if (Array.isArray(json.documents)) {
                for (const d of json.documents) {
                    docs.push(decodeFirestoreDocument(d));
                }
            }
            if (!json.nextPageToken) break;
            pageToken = json.nextPageToken;
        }
        return docs;
    } catch (err) {
        console.error(`Firestore REST collection '${collectionName}' fallback error:`, err);
        return null;
    }
}

async function fetchFirestoreDocument(collectionName: string, docId: string): Promise<RawRecord | null> {
    if (!FIREBASE_PROJECT_ID || !docId) return null;
    try {
        const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${collectionName}/${encodeURIComponent(docId)}`;
        const res = await fetchWithTimeout(url, {}, CMS_FETCH_TIMEOUT_MS);
        if (!res.ok) return null;
        const json = (await res.json()) as unknown;
        return decodeFirestoreDocument(json);
    } catch (err) {
        console.error(`Firestore REST doc '${collectionName}/${docId}' fallback error:`, err);
        return null;
    }
}

function asString(val: unknown, fallback = ""): string {
    return typeof val === "string" ? val : fallback;
}

function asOptionalString(val: unknown): string | undefined {
    return typeof val === "string" && val.length > 0 ? val : undefined;
}

function asStringArray(val: unknown): string[] {
    return Array.isArray(val) ? val.filter((v): v is string => typeof v === "string") : [];
}

function extractArrayPayload(payload: unknown): RawRecord[] {
    if (Array.isArray(payload)) return payload as RawRecord[];
    if (payload && typeof payload === "object" && "data" in payload) {
        const inner = (payload as { data?: unknown }).data;
        if (Array.isArray(inner)) return inner as RawRecord[];
    }
    return [];
}

function stripDesignField(record: RawRecord): RawRecord {
    const copy = { ...record };
    delete copy.design;
    return copy;
}

function toBlogSummary(item: RawRecord): Blog {
    const source = asOptionalString(item.source);
    const customLinkUrl = asOptionalString(item.customLinkUrl);
    return {
        id: asString(item.id),
        title: asString(item.title),
        summary: asString(item.summary),
        content: "",
        imageUrl: normalizeImageUrl(asOptionalString(item.imageUrl)),
        date: asOptionalString(item.date),
        createdAt: asString(item.createdAt),
        ...(source ? { source } : {}),
        ...(customLinkUrl ? { customLinkUrl } : {}),
    };
}

function sortBlogsByDateDesc(list: Blog[]): Blog[] {
    return list.sort((a, b) => {
        const timeA = new Date(a.date || a.createdAt || 0).getTime();
        const timeB = new Date(b.date || b.createdAt || 0).getTime();
        return timeB - timeA;
    });
}

// ----------------------------------------------------
// Blogs & Insights
// ----------------------------------------------------
async function fetchBlogsFromSource(): Promise<Blog[]> {
    return withEdgeCache("blogs-list-v2", EDGE_CACHE_TTL, async () => {
        try {
            const res = await fetchWithTimeout(`${CMS_BASE_URL}/api/blogs?summary=1`, cmsFetchOptions(["blogs", "insights"]));
            if (res.ok) {
                const items = extractArrayPayload(await res.json());
                return {
                    data: sortBlogsByDateDesc(items.map(toBlogSummary)),
                    shouldCache: true,
                };
            }
        } catch (error) {
            console.warn("CMS blogs fetch failed, falling back to Firestore REST:", error);
        }

        const docs = await fetchFirestoreCollection("blogs", [
            "title",
            "summary",
            "imageUrl",
            "date",
            "createdAt",
            "source",
            "customLinkUrl",
        ]);
        if (docs !== null) {
            return {
                data: sortBlogsByDateDesc(docs.map(toBlogSummary)),
                shouldCache: true,
            };
        }

        return { data: [], shouldCache: false };
    });
}

export const getCachedBlogs = cachedServerQuery(
    fetchBlogsFromSource,
    ["blogs-list-cache-v2"],
    ["blogs", "insights"]
);

async function fetchBlogByIdFromSource(id: string): Promise<Blog | null> {
    return withEdgeCache(`blog-detail-${id}-v2`, EDGE_CACHE_TTL, async () => {
        try {
            const res = await fetchWithTimeout(
                `${CMS_BASE_URL}/api/blogs/${id}`,
                cmsFetchOptions(["blogs", "insights", `blog-${id}`])
            );
            if (res.ok) {
                const data = (await res.json()) as RawRecord | null;
                if (data && !data.error) {
                    const cleaned = stripDesignField(data);
                    return {
                        data: {
                            ...cleaned,
                            imageUrl: normalizeImageUrl(asOptionalString(data.imageUrl)),
                        } as unknown as Blog,
                        shouldCache: true,
                    };
                }
            } else if (res.status === 404) {
                return { data: null, shouldCache: false };
            }
        } catch (error) {
            console.warn(`CMS blog ${id} fetch failed, falling back to Firestore REST:`, error);
        }

        const docData = await fetchFirestoreDocument("blogs", id);
        if (docData) {
            const cleaned = stripDesignField(docData);
            return {
                data: {
                    ...cleaned,
                    imageUrl: normalizeImageUrl(asOptionalString(docData.imageUrl)),
                } as unknown as Blog,
                shouldCache: true,
            };
        }
        return { data: null, shouldCache: false };
    });
}

export const getCachedBlogById = (id: string) =>
    cachedServerQuery(
        () => fetchBlogByIdFromSource(id),
        [`blog-detail-v2-${id}`],
        ["blogs", "insights", `blog-${id}`]
    )();

// ----------------------------------------------------
// Announcements
// ----------------------------------------------------
async function fetchAnnouncementsFromSource(): Promise<Blog[]> {
    return withEdgeCache("announcements-list-v2", EDGE_CACHE_TTL, async () => {
        try {
            const res = await fetchWithTimeout(
                `${CMS_BASE_URL}/api/announcements?summary=1`,
                cmsFetchOptions(["announcements"])
            );
            if (res.ok) {
                const items = extractArrayPayload(await res.json());
                return {
                    data: sortBlogsByDateDesc(items.map(toBlogSummary)),
                    shouldCache: true,
                };
            }
        } catch (error) {
            console.warn("CMS announcements fetch failed, falling back to Firestore REST:", error);
        }

        const docs = await fetchFirestoreCollection("announcements", [
            "title",
            "summary",
            "imageUrl",
            "date",
            "createdAt",
            "source",
            "customLinkUrl",
        ]);
        if (docs !== null) {
            return {
                data: sortBlogsByDateDesc(docs.map(toBlogSummary)),
                shouldCache: true,
            };
        }

        return { data: [], shouldCache: false };
    });
}

export const getCachedAnnouncements = cachedServerQuery(
    fetchAnnouncementsFromSource,
    ["announcements-list-cache-v2"],
    ["announcements"]
);

async function fetchAnnouncementByIdFromSource(id: string): Promise<Blog | null> {
    return withEdgeCache(`announcement-detail-${id}-v2`, EDGE_CACHE_TTL, async () => {
        try {
            const res = await fetchWithTimeout(
                `${CMS_BASE_URL}/api/announcements/${id}`,
                cmsFetchOptions(["announcements", `announcement-${id}`])
            );
            if (res.ok) {
                const data = (await res.json()) as RawRecord | null;
                if (data && !data.error) {
                    const cleaned = stripDesignField(data);
                    return {
                        data: {
                            ...cleaned,
                            imageUrl: normalizeImageUrl(asOptionalString(data.imageUrl)),
                        } as unknown as Blog,
                        shouldCache: true,
                    };
                }
            } else if (res.status === 404) {
                return { data: null, shouldCache: false };
            }
        } catch (error) {
            console.warn(`CMS announcement ${id} fetch failed, falling back to Firestore REST:`, error);
        }

        const docData = await fetchFirestoreDocument("announcements", id);
        if (docData) {
            const cleaned = stripDesignField(docData);
            return {
                data: {
                    ...cleaned,
                    imageUrl: normalizeImageUrl(asOptionalString(docData.imageUrl)),
                } as unknown as Blog,
                shouldCache: true,
            };
        }
        return { data: null, shouldCache: false };
    });
}

export const getCachedAnnouncementById = (id: string) =>
    cachedServerQuery(
        () => fetchAnnouncementByIdFromSource(id),
        [`announcement-detail-v2-${id}`],
        ["announcements", `announcement-${id}`]
    )();

// ----------------------------------------------------
// Testimonials
// ----------------------------------------------------
function mapTestimonial(item: RawRecord): Testimonial {
    const iframeRaw = asString(item.iframeSrc) || asString(item.videoUrl);
    const videoUrl = asString(item.videoUrl) || asString(item.iframeSrc) || "#";
    const order =
        typeof item.order === "number"
            ? item.order
            : parseInt(String(item.order ?? ""), 10) || 0;
    return {
        id: (typeof item.id === "string" || typeof item.id === "number") ? item.id : "",
        name: asString(item.name),
        role: asString(item.role),
        iframeSrc: extractYouTubeEmbedUrl(iframeRaw),
        videoUrl,
        thumbnail: normalizeImageUrl(asOptionalString(item.thumbnail)),
        order,
    };
}

async function fetchTestimonialsFromSource(): Promise<Testimonial[]> {
    return withEdgeCache("testimonials-list-v2", EDGE_CACHE_TTL, async () => {
        try {
            const res = await fetchWithTimeout(`${CMS_BASE_URL}/api/testimonials`, cmsFetchOptions(["testimonials"]));
            if (res.ok) {
                const data = extractArrayPayload(await res.json());
                if (data.length > 0) {
                    const formatted = data
                        .filter((item) => item.isActive !== false)
                        .map(mapTestimonial)
                        .sort((a, b) => (a.order || 0) - (b.order || 0));
                    return { data: formatted, shouldCache: true };
                }
            }
        } catch (err) {
            console.warn("CMS testimonials fetch error, trying Firestore REST fallback:", err);
        }

        const docs = await fetchFirestoreCollection("testimonials");
        if (docs && docs.length > 0) {
            const list = docs
                .filter((data) => data.isActive !== false)
                .map(mapTestimonial)
                .sort((a, b) => (a.order || 0) - (b.order || 0));
            if (list.length > 0) {
                return { data: list, shouldCache: true };
            }
        }

        return { data: DEFAULT_TESTIMONIALS, shouldCache: false };
    });
}

export const getCachedTestimonials = cachedServerQuery(
    fetchTestimonialsFromSource,
    ["testimonials-list-cache-v2"],
    ["testimonials"]
);

// ----------------------------------------------------
// Team Members
// ----------------------------------------------------
function mapTeamMember(item: RawRecord): TeamMember {
    return {
        id: asString(item.id),
        name: asString(item.name),
        role: asOptionalString(item.position) || asOptionalString(item.role) || "Team Member",
        img: teamImageUrl(normalizeImageUrl(asOptionalString(item.imageUrl) || asOptionalString(item.img), DEFAULT_PLACEHOLDER_IMAGE)),
    };
}

async function fetchTeamMembersFromSource(): Promise<TeamMember[]> {
    return withEdgeCache("team-list-v3", EDGE_CACHE_TTL, async () => {
        try {
            const res = await fetchWithTimeout(`${CMS_BASE_URL}/api/team`, cmsFetchOptions(["team"]));
            if (res.ok) {
                const items = extractArrayPayload(await res.json());
                return {
                    data: items.map(mapTeamMember),
                    shouldCache: true,
                };
            }
        } catch (error) {
            console.warn("CMS team fetch failed, falling back to Firestore REST:", error);
        }

        const docs = await fetchFirestoreCollection("team");
        if (docs !== null) {
            return {
                data: docs.map(mapTeamMember),
                shouldCache: true,
            };
        }

        return { data: [], shouldCache: false };
    });
}

export const getCachedTeamMembers = cachedServerQuery(
    fetchTeamMembersFromSource,
    ["team-list-cache-v3"],
    ["team"]
);

// ----------------------------------------------------
// Careers / Jobs
// ----------------------------------------------------
export interface Job {
    id: string;
    title: string;
    slug: string;
    type: string;
    description: string;
    color: string;
    responsibilities: string[];
    experience: string[];
}

const colors = ["#93CCE9", "#4DB4EA", "#0097DC"];

function mapJobs(data: RawRecord[]): Job[] {
    let colorIndex = 0;
    const fetchedJobs: Job[] = [];

    for (const item of data) {
        if (item.isActive !== false) {
            const id = asString(item.id);
            const title = asOptionalString(item.heading) || asOptionalString(item.title) || "";
            const slugCandidate = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
            const slug = `${slugCandidate}-${id.substring(0, 5)}`;

            fetchedJobs.push({
                id,
                title,
                slug,
                type: asString(item.type),
                description: asString(item.description),
                color: colors[colorIndex % colors.length],
                responsibilities: asStringArray(item.responsibilities),
                experience: asStringArray(item.experiences ?? item.experience),
            });
            colorIndex++;
        }
    }
    return fetchedJobs;
}

async function fetchJobsFromSource(): Promise<Job[]> {
    return withEdgeCache("careers-list-v2", EDGE_CACHE_TTL, async () => {
        try {
            const res = await fetchWithTimeout(`${CMS_BASE_URL}/api/careers`, cmsFetchOptions(["careers", "jobs"]));
            if (res.ok) {
                const data = extractArrayPayload(await res.json());
                return { data: mapJobs(data), shouldCache: true };
            }
        } catch (error) {
            console.warn("CMS careers fetch failed, falling back to Firestore REST:", error);
        }

        const docs = await fetchFirestoreCollection("careers");
        if (docs !== null) {
            return { data: mapJobs(docs), shouldCache: true };
        }

        return { data: [], shouldCache: false };
    });
}

export const getCachedJobs = cachedServerQuery(
    fetchJobsFromSource,
    ["careers-list-cache-v2"],
    ["careers", "jobs"]
);

// ----------------------------------------------------
// Project Features Gallery Images
// ----------------------------------------------------
async function fetchProjectFeaturesFromSource(projectId: string): Promise<string[]> {
    return withEdgeCache(`project-features-${projectId}-v2`, EDGE_CACHE_TTL, async () => {
        const docData = await fetchFirestoreDocument("projectFeatures", projectId);
        if (docData && Array.isArray(docData.galleryImages) && docData.galleryImages.length > 0) {
            return {
                data: docData.galleryImages
                    .map((url) => (typeof url === "string" ? normalizeImageUrl(url) : ""))
                    .filter(Boolean),
                shouldCache: true,
            };
        }
        return { data: [], shouldCache: docData !== null };
    });
}

export const getCachedProjectFeatures = (projectId: string) =>
    cachedServerQuery(
        () => fetchProjectFeaturesFromSource(projectId),
        [`project-features-v2-${projectId}`],
        ["projects", `project-${projectId}`, `features-${projectId}`]
    )();
