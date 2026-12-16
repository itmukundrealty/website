import { Suspense } from "react";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";

import ProjectsMapSection from "@/components/ProjectListingComponents/ProjectsMapSection";
import { PAGE_METADATA } from "@/lib/seo";

// Configure Next.js Route to be dynamic due to searchParams usage
export const dynamic = 'force-dynamic';
export const metadata = PAGE_METADATA.projects;

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
    // Resolve the selected cards before sending the footer to the browser.
    const { type } = await searchParams;
    const selected = Array.isArray(type) ? type[0] : type;
    return (
        <div>
            <link rel="preconnect" href="https://maps.googleapis.com" />
            <link rel="preconnect" href="https://maps.gstatic.com" />
            <Header />
            <Suspense fallback={<div>Loading projects...</div>}>
                <ProjectsMapSection filterType={selected === "completed" ? "completed" : "ongoing"} />
                <Footer />
            </Suspense>
        </div>
    );
}
