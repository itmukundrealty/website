import { NextResponse } from "next/server";
import { errorMessage } from "@/utils/errorMessage";
import { getCachedBlogs } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const blogs = await getCachedBlogs();
        return NextResponse.json(blogs, {
            headers: { "Cache-Control": "no-store, max-age=0" },
        });
    } catch (error) {
        return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
    }
}

