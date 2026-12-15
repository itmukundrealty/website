import { NextResponse } from "next/server";
import { errorMessage } from "@/utils/errorMessage";
import { getCachedTestimonials } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const testimonials = await getCachedTestimonials();
        return NextResponse.json(testimonials, {
            headers: { "Cache-Control": "no-store, max-age=0" },
        });
    } catch (error) {
        return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
    }
}

