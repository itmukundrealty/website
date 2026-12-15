'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';

interface MissionStatementProps {
    text: React.ReactNode;
    imageSrc: string;
    imageClassName?: string;
    heading?: "h1" | "h2";
}

export default function MissionStatement({ text, imageSrc, imageClassName, heading: Heading = "h2" }: MissionStatementProps) {
    return (
        <section className="relative pt-14 pb-6 md:py-28 overflow-hidden bg-white">

            {/* Main Container */}
            <div className="relative max-w-full mx-auto px-6 lg:px-20 xl:px-54">

                {/* Text */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7 }}
                    className="w-[60vw] md:w-[55%]"
                >
                    <Heading
                        className="
                            text-2xl
                            md:text-4xl
                            lg:text-5xl
                            leading-[1.3]
                            font-light
                            text-[#505153]
                        "
                    >
                        {text}
                    </Heading>
                </motion.div>
            </div>


            {/* Right SVG (Absolute) */}
            <div
                className="
                    absolute
                    right-0
                    top-[60%] md:top-1/2
                    -translate-y-1/2
                    w-[100px]
                    md:w-[320px]
                    lg:w-[400px]
                    opacity-100
                    pointer-events-none
                    md:-mr-20 -mr-4
                "
            >
                <Image
                    src={imageSrc}
                    alt="Mission Graphic"
                    width={400}
                    height={400}
                    className={`w-full h-auto object-contain -rotate-12 ${imageClassName || ""} `}
                    loading="lazy"
                />
            </div>

        </section>
    );
}