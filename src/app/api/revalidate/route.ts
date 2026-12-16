import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag, revalidatePath } from "next/cache";
import { invalidateServerCache } from "@/lib/server-api";

export async function POST(req: NextRequest) {
    const secret = process.env.REVALIDATION_SECRET;
    const signature = req.headers.get("x-mukund-signature") ?? "";
    const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!secret || !/^[a-f0-9]{64}$/.test(signature)) return unauthorized();

    if (!req.body) return unauthorized();
    const reader = req.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16384) {
            await reader.cancel();
            return NextResponse.json({ error: "Payload too large" }, { status: 413 });
        }
        chunks.push(value);
    }
    const body = Buffer.concat(chunks);
    const expected = createHmac("sha256", secret).update(body).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return unauthorized();

    let data;
    try {
        data = JSON.parse(body.toString("utf8"));
    } catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const { issuedAt, tags, paths } = data ?? {};
    if (!Number.isSafeInteger(issuedAt) || Math.abs(Date.now() - issuedAt) > 300_000) {
        return unauthorized();
    }
    if (
        !Array.isArray(tags) || !Array.isArray(paths) || !(tags.length + paths.length) ||
        tags.length + paths.length > 64 ||
        !tags.every(t => typeof t === "string" && /^[\w-]{1,256}$/.test(t)) ||
        !paths.every(p => typeof p === "string" && /^\/(?:[\w-]+(?:\/[\w-]+)*)?$/.test(p))
    ) {
        return NextResponse.json({ error: "Invalid cache targets" }, { status: 400 });
    }

    let failed = false;
    const revalidatedTags: string[] = [];
    const revalidatedPaths: string[] = [];

    const uniqueTags = Array.from(new Set(tags.filter(Boolean)));
    const uniquePaths = Array.from(new Set([...paths.filter(Boolean), "/sitemap.xml"]));

    let edgeCacheCleared: string[] = [];
    if (uniqueTags.length > 0 || uniquePaths.length > 0) {
        try {
            edgeCacheCleared = await invalidateServerCache(uniqueTags, uniquePaths);
        } catch (err) {
            failed = true;
            console.error("Failed to invalidate Cloudflare edge cache:", err);
        }
    }

    for (const tag of uniqueTags) {
        try {
            revalidateTag(tag, { expire: 0 });
            revalidatedTags.push(tag);
        } catch (err) {
            failed = true;
            console.error(`Failed to revalidate tag '${tag}':`, err);
        }
    }

    for (const path of uniquePaths) {
        try {
            revalidatePath(path);
            revalidatedPaths.push(path);
        } catch (err) {
            failed = true;
            console.error(`Failed to revalidate path '${path}':`, err);
        }
    }

    if (failed) {
        return NextResponse.json({ error: "Refresh incomplete" }, { status: 500 });
    }

    return NextResponse.json({
        revalidated: true,
        tags: revalidatedTags,
        paths: revalidatedPaths,
        edgeCacheCleared,
        now: Date.now(),
    });
}
