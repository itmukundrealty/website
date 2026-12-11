import React from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BackButton from "@/components/common/BackButton";
import { Blog as Announcement } from "@/lib/api";
import { getCachedAnnouncements } from "@/lib/server-api";
import Image from "next/image";
import { PAGE_METADATA } from "@/lib/seo";

export const revalidate = 3600;
export const metadata = PAGE_METADATA.announcements;

const CompanyAnnouncementsPage = async () => {
    const announcements: Announcement[] = await getCachedAnnouncements();

    return (
        <>
            <Header />

            <section className="mx-auto py-16 px-6 md:px-12 lg:px-20 xl:px-54 font-sans bg-white">
                {/* Back Button */}
                <div className="mt-20">
                    <BackButton />
                </div>

                {/* Heading */}
                <h2 className="text-3xl md:text-4xl lg:text-6xl xl:text-7xl leading-tight font-normal text-[#505153] mb-14 tracking-tight mt-20">
                    Company Announcements
                </h2>

                {/* Grid Container */}
                {announcements.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-y-16">
                        {announcements.map((item, index) => {
                            // Determine position to apply correct borders and padding based on the column
                            const isFirstCol = index % 3 === 0;
                            const isMiddleCol = index % 3 === 1;
                            const isLastCol = index % 3 === 2;
                            const isLastItem = index === announcements.length - 1;

                            let colStyles = "";
                            if (isFirstCol) colStyles = `md:pr-8 ${!isLastItem ? "md:border-r border-gray-200" : ""}`;
                            if (isMiddleCol) colStyles = `md:px-8 ${!isLastItem ? "md:border-r border-gray-200" : ""}`;
                            if (isLastCol) colStyles = "md:pl-8";

                            return (
                                <Link 
                                    key={item.id} 
                                    href={`/company-announcements/${item.id}`} 
                                    className={`flex flex-col items-center md:items-start group ${colStyles}`}
                                >
                                    {/* Image Container */}
                                    <div className="w-full h-[320px] mb-5 bg-gray-100 overflow-hidden">
                                        <Image
                                            width={500}
                                            height={500}
                                            src={item.imageUrl || `/images/LandingPageImg/insights/${(index % 2) + 1}.png`}
                                            alt={item.title}
                                            sizes="(max-width: 768px) 100vw, 33vw"
                                            quality={80}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                    </div>

                                    {/* Text Content */}
                                    <h3 className="text-lg md:text-[1.5rem] text-[#505153] leading-snug font-normal md:pr-2 mb-3 line-clamp-2 group-hover:text-[#0097DC] transition-colors text-center md:text-left">
                                        {item.title}
                                    </h3>

                                    {/* Link */}
                                    <span
                                        className="text-[16px] text-[#505153] underline decoration-[#505153] underline-offset-[3px] group-hover:text-[#0097DC] group-hover:decoration-[#0097DC] transition-colors mt-auto self-center md:self-start"
                                    >
                                        Read More
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-24">
                        <h3 className="text-2xl text-[#505153] font-light">No announcements found. Check back later!</h3>
                    </div>
                )}
            </section>

            <Footer />
        </>
    );
};

export default CompanyAnnouncementsPage;
