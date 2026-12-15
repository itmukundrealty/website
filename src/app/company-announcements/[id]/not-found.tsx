import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default function NotFound() {
    return (
        <div className="bg-white min-h-screen">
            <Header />
            <div className="flex flex-col justify-center items-center h-[70vh]">
                <h1 className="text-3xl text-[#505153] mb-4">Announcement not found</h1>
                <Link href="/company-announcements" className="text-[#0097DC] hover:underline">Back to Announcements</Link>
            </div>
            <Footer />
        </div>
    );
}
