import { getCloudflareContext } from "@opennextjs/cloudflare";
import { leadPoint } from "@/lib/lead-events";
import { detectSpamLead } from "@/utils/antiSpam";
import { NextRequest, NextResponse } from "next/server";
import { errorMessage } from "@/utils/errorMessage";
import { CMS_BASE_URL } from "@/lib/api";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ type: string }> }
) {
    try {
        const { type } = await params;
        const body = await req.json();

        const general = type === "general" || type === "generalEnquiries";
        const kind = general ? "general" : body.enquiryType === "floorplan_download" ? "floorplan" : "project";

        function saved(response: NextResponse) {
            try {
                const point = leadPoint(req, kind);
                if (point) {
                    response.headers.set("X-Lead-Saved", kind);
                    getCloudflareContext().env.LEAD_EVENTS.writeDataPoint(point);
                }
            } catch {
                // Never retry a successful write because measurement failed.
                console.warn("Lead measurement unavailable");
            }
            return response;
        }

        // 1. Forward directly to CMS
        try {
            const cmsRes = await fetch(`${CMS_BASE_URL}/api/enquiries/${type}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });

            if (cmsRes.ok) {
                const data = await cmsRes.json();
                const response = NextResponse.json(data, { status: cmsRes.status });
                if (cmsRes.status === 201 && typeof data?.id === "string" && data.id && !data.filtered) {
                    return saved(response);
                }
                return response;
            }
            if (cmsRes.status === 400) {
                return NextResponse.json({ error: "Invalid enquiry" }, { status: 400 });
            }
        } catch (cmsError) {
            console.warn("CMS submission failed, falling back to direct Firestore:", cmsError);
        }

        // 2. Direct Firestore fallback if CMS is unreachable
        if (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && db) {
            if (!body.name?.trim() || (!body.email?.trim() && !body.phone?.trim())) {
                return NextResponse.json({ error: "Invalid enquiry" }, { status: 400 });
            }
            if (detectSpamLead(body).isSpam) {
                return NextResponse.json({ success: true, filtered: true });
            }
            const collectionName = general
                ? "generalEnquiries"
                : "projectEnquiries";

            const cleanData: Record<string, unknown> = {
                name: body.name || "",
                email: body.email || "",
                phone: body.phone || "",
                message: body.message || body.comments || "",
                consent: Boolean(body.consent),
                createdAt: serverTimestamp(),
            };
            if (body.project) cleanData.project = body.project;
            if (body.interestedIn) cleanData.interestedIn = body.interestedIn;
            if (body.enquiryType) cleanData.enquiryType = body.enquiryType;
            if (body.source) cleanData.source = body.source;
            if (body.downloadedFile) cleanData.downloadedFile = body.downloadedFile;
            if (body.fileName) cleanData.fileName = body.fileName;

            const docRef = await addDoc(collection(db, collectionName), cleanData);

            return saved(NextResponse.json({ success: true, id: docRef.id, fallback: true }));
        }

        return NextResponse.json({ error: "Failed to submit enquiry" }, { status: 500 });
    } catch (error) {
        console.error("Error submitting enquiry:", error);
        return NextResponse.json({ error: errorMessage(error) || "Failed to process enquiry" }, { status: 500 });
    }
}
