"use client";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import EnquireProject from "@/components/EnquireComponents/EnquireProject";
import FaqSection from "@/components/contact/FaqSection";
import { Suspense, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import InfoBanner from "@/components/EnquireComponents/InfoBanner";

import { PROJECT_FAQS } from "@/data/faqs";


// The referrer is fixed for the lifetime of this document and unavailable during SSR.
const subscribeToReferrer = () => () => {};
const getReferrer = () => document.referrer;
const getServerReferrer = () => "";

function referringProject(referrer: string) {
    if (!referrer) return null;
    try {
        const [project] = new URL(referrer).pathname.split("/").filter(Boolean);
        return project === "project-enquire" ? null : project;
    } catch {
        return null;
    }
}

function FaqContent() {
    const searchParams = useSearchParams();
    const referrer = useSyncExternalStore(subscribeToReferrer, getReferrer, getServerReferrer);
    const source = searchParams.get("project") || referringProject(referrer);
    const faqData = PROJECT_FAQS[source?.toLowerCase() || "default"] || PROJECT_FAQS.default;

    return <FaqSection faqData={faqData} />;
}

export default function ProjectEnquirePage() {
    return (
        <div className="min-h-screen bg-white font-sans text-slate-900">
            <Header />
            <EnquireProject />
            <InfoBanner />

            <Suspense fallback={<div className="py-24 text-center">Loading FAQs...</div>}>
                <FaqContent />
            </Suspense>
            <Footer />
        </div>
    );
}
