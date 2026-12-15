"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Navigation, Autoplay, EffectFade } from "swiper/modules";
import { ArrowUpRight, ChevronRight, ChevronLeft } from "lucide-react";
import { motion, AnimatePresence, useInView } from "framer-motion";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/effect-fade";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface AmenityItem {
  id: string;
  label: string;
  subtitle: string;
  description?: string;
  image: string;
}

interface AmenitiesSectionProps {
  data: AmenityItem[];
  projectLink?: string;
  accentColor?: string;
  btnAccentColor?: string;
  bgAccentColor?: string;
}

export default function AmenitiesSection({
  data,
  projectLink = "/project-enquire",
  accentColor = "#0097DC",
  btnAccentColor = "#0097DC",
  bgAccentColor = "#ffffff"

}: AmenitiesSectionProps) {
  const pathname = usePathname();
  const currentPath = pathname?.split("/")[1] || "";

  const projectMapping: Record<string, string> = {
    rudraksh: "rudraksh",
    "mathura-residency": "mathura",
    "ajanta-business-center": "ajanta",
    "ashoka-business-center": "ashoka",
    "bhargavi-gloria-residency": "bhargavi",
    "evanna-homes": "evanna",
    gokuldham: "gokuldham",
    kailash: "kailash",
    kedar: "kedar",
    "kudva-grandeur": "kudva",
    "madhuban-apartments": "madhuban",
    "mukund-sadan": "mukund-sadhan",
    "nandadeep-apartments": "nandadeep",
    "nandagokul-apartments": "nandagokul",
  };

  const projectKey = projectMapping[currentPath];
  const finalLink = projectLink === "/project-enquire" && projectKey ? `/project-enquire?project=${projectKey}` : projectLink;

  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const nearAmenities = useInView(sectionRef, { once: true, margin: "700px 0px" });
  const desktopSwiperRef = useRef<SwiperInstance>(null);
  const mobileSwiperRef = useRef<SwiperInstance>(null);

  const handleSlideChange = (swiper: SwiperInstance) => {
    const newIndex = swiper.realIndex;
    if (newIndex !== activeIndex) {
      setActiveIndex(newIndex);
      if (swiper === desktopSwiperRef.current && mobileSwiperRef.current) {
        if (mobileSwiperRef.current.realIndex !== newIndex) {
          mobileSwiperRef.current.slideToLoop(newIndex);
        }
      } else if (swiper === mobileSwiperRef.current && desktopSwiperRef.current) {
        if (desktopSwiperRef.current.realIndex !== newIndex) {
          desktopSwiperRef.current.slideToLoop(newIndex);
        }
      }
    }
  };

  const handlePrev = () => {
    if (desktopSwiperRef.current) desktopSwiperRef.current.slidePrev();
    else if (mobileSwiperRef.current) mobileSwiperRef.current.slidePrev();
  };

  const handleNext = () => {
    if (desktopSwiperRef.current) desktopSwiperRef.current.slideNext();
    else if (mobileSwiperRef.current) mobileSwiperRef.current.slideNext();
  };

  if (!data || data.length === 0) return null;

  const currentAmenity = data[activeIndex] || data[0];

  return (
    <section ref={sectionRef} id="amenities" className={`relative font-host overflow-hidden  md:min-h-[100vh] flex flex-col`} style={{ backgroundColor: bgAccentColor }}>
      {/* --- Desktop Flush Image --- */}
      <div className="hidden md:block md:absolute md:right-0 md:top-0 md:w-1/2 md:h-full z-0">
        <Swiper
          onSwiper={(swiper) => (desktopSwiperRef.current = swiper)}
          modules={[Navigation, Autoplay, EffectFade]}
          spaceBetween={0}
          slidesPerView={1}
          effect={"fade"}
          fadeEffect={{ crossFade: true }}
          loop={true}
          autoplay={{ delay: 5000, disableOnInteraction: false }}
          onSlideChange={handleSlideChange}
          className="w-full h-full"
        >
          {data.map((item) => (
            <SwiperSlide key={item.id}>
              <div className="relative w-full h-full">
                {nearAmenities && <Image src={item.image} alt={item.label} fill sizes="50vw" className="object-cover" loading="lazy" />}
                <div className="absolute inset-0 bg-black/5"></div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {/* --- Content --- */}
      <div className="w-full px-6 md:px-20 xl:px-54 relative z-10 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 md:grid-cols-12 w-full gap-12">
          <div className="md:col-span-6 py-12 md:py-0">
            {/* I removed space-y-8 lg:space-y-12 from this parent 
                           and used flex-col with explicit justification to control spacing better 
                        */}
            <div className="flex flex-col h-full justify-center gap-8 md:gap-12">
              <div className="space-y-6 md:space-y-8">
                <div className="space-y-4">
                  <span className="text-gray-400 text-[10px] tracking-[0.4em] uppercase font-bold block">Amenities</span>

                  {/* FIX: Changed to fixed height container to prevent button movement.
                                      lg:h-[270px] reserves space for ~3-4 lines of large text + subtitle.
                                      justify-center keeps it vertically centered in that reserved space.
                                      items-start keeps text aligned left.
                                    */}
                  <div className="flex flex-col justify-center md:min-h-[270px] items-start gap-6">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeIndex}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="space-y-6"
                      >
                        <div className="space-y-4">
                          <h2 className="text-4xl md:text-6xl text-[#1E1E1E] font-light leading-[1.1] max-w-md whitespace-pre-line">
                            {currentAmenity.label}
                          </h2>

                          {/* The subtitle is conditionally rendered or always reserves space 
                                                to prevent jump if subtitle is empty 
                                              */}
                          {currentAmenity.subtitle && (
                            <p className="text-[13px] font-bold tracking-widest uppercase min-h-[20px]" style={{ color: accentColor }}>
                              {currentAmenity.subtitle}
                            </p>
                          )}
                        </div>

                        {currentAmenity.description && (
                          <p className="text-gray-500 text-sm md:text-base leading-relaxed max-w-md hidden md:block">
                            {currentAmenity.description}
                          </p>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Desktop Enquire Now */}
                <Link
                  href={finalLink}
                  className="hidden md:flex group items-center justify-start gap-3 px-4 py-5 text-white duration-300 transition-all uppercase tracking-widest text-sm font-bold w-fit"
                  style={{ backgroundColor: btnAccentColor }}
                >
                  <ArrowUpRight className="w-5 h-5 group-hover:rotate-45 transition-all duration-300" />
                  Enquire Now
                </Link>
              </div>

              {/* --- Mobile Image --- */}
              <div className="md:hidden w-full h-[50vh] relative rounded-sm overflow-hidden">
                <div className="absolute inset-0 bg-gray-100 animate-pulse" />
                <Swiper
                  onSwiper={(swiper) => (mobileSwiperRef.current = swiper)}
                  modules={[Navigation, Autoplay, EffectFade]}
                  effect={"fade"}
                  fadeEffect={{ crossFade: true }}
                  loop={true}
                  onSlideChange={handleSlideChange}
                  className="w-full h-full"
                >
                  {data.map((item) => (
                    <SwiperSlide key={item.id}>
                      <div className="relative w-full h-full">
                        {nearAmenities && <Image src={item.image} alt={item.label} fill sizes="100vw" className="object-cover" loading="lazy" />}
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>

              {/* --- Mobile Actions (Enquire Now + Arrows inline) --- */}
              <div className="md:hidden flex items-center justify-between gap-3 pt-2">
                <Link
                  href={finalLink}
                  className="flex-1 group flex items-center justify-center gap-2 px-4 py-4 text-white duration-300 transition-all uppercase tracking-widest text-[13px] font-bold"
                  style={{ backgroundColor: btnAccentColor }}
                >
                  <ArrowUpRight className="w-4 h-4 group-hover:rotate-45 transition-all duration-300" />
                  Enquire Now
                </Link>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={handlePrev}
                    className="w-12 h-12 rounded-full border flex items-center justify-center hover:opacity-80 transition-all "
                    style={{ borderColor: accentColor, color: accentColor }}
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={2} />
                  </button>
                  <button
                    onClick={handleNext}
                    className="w-12 h-12 rounded-full border flex items-center justify-center hover:opacity-80 transition-all "
                    style={{ borderColor: accentColor, color: accentColor }}
                  >
                    <ChevronRight className="w-5 h-5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Desktop Controls Container */}
              <div className="hidden md:flex flex-row items-center gap-12 pt-7">
                <div className="text-gray-400 text-sm font-medium tracking-widest min-w-[70px]">
                  {String(activeIndex + 1).padStart(2, "0")} {"—"} {String(data.length).padStart(2, "0")}
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={handlePrev}
                    className="w-14 h-14 rounded-full border flex items-center justify-center hover:opacity-80 transition-all "
                    style={{ borderColor: btnAccentColor, color: btnAccentColor }}
                  >
                    <ChevronLeft className="w-6 h-6" strokeWidth={2} />
                  </button>
                  <button
                    onClick={handleNext}
                    className="w-14 h-14 rounded-full border flex items-center justify-center hover:opacity-80 transition-all "
                    style={{ borderColor: btnAccentColor, color: btnAccentColor }}
                  >
                    <ChevronRight className="w-6 h-6" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
