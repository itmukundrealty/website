import { NextResponse } from "next/server";
import { errorMessage } from "@/utils/errorMessage";
import { getCachedJobs } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const jobs = await getCachedJobs();
        return NextResponse.json(jobs, {
            headers: { "Cache-Control": "no-store, max-age=0" },
        });
    } catch (error) {
        return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
    }
}

