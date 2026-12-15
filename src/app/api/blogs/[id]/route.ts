import { NextRequest, NextResponse } from "next/server";
import { errorMessage } from "@/utils/errorMessage";
import { getCachedBlogById } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const blog = await getCachedBlogById(id);
        if (!blog) {
            return NextResponse.json({ error: "Blog not found" }, { status: 404 });
        }
        return NextResponse.json(blog, {
            headers: { "Cache-Control": "no-store, max-age=0" },
        });
    } catch (error) {
        return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
    }
}

