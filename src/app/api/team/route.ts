import { NextResponse } from "next/server";
import { errorMessage } from "@/utils/errorMessage";
import { getCachedTeamMembers } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const team = await getCachedTeamMembers();
        return NextResponse.json(team, {
            headers: { "Cache-Control": "no-store, max-age=0" },
        });
    } catch (error) {
        return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
    }
}

