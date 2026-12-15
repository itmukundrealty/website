"use client";

import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Navigation } from "swiper/modules";
import { motion } from "framer-motion";

import "swiper/css";
import "swiper/css/navigation";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";


const slides = [
  {
    id: 1,
    title: "Foundations of Trust",
    desc: "At Mukund, integrity means complete transparency and staying true to our word, ensuring every development reflects the trust placed in us.",
    image: "/images/LandingPageImg/defining/1.png",
    link: "About Mukund Realty",
    href: "/about",
  },
  {
    id: 2,
    title: "Holistic Planning",
    desc: "From concept to completion, we apply meticulous attention to detail to ensure every element is executed with accuracy and care.",
    image: "/images/LandingPageImg/defining/2.png",
    link: "View our Projects",
    href: "/projects",
  },
  {
    id: 3,
    title: "Design with Purpose",
    desc: "Each Mukund development is shaped by clear intent, prioritizing functional design that serves real needs and stands the test of time.",
    image: "/images/LandingPageImg/defining/3.png",
    link: "Explore our Insights page",
    href: "/insights",
  },
];

export default function PrinciplesSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);

  const isStart = activeIndex === 0;
  const isEnd = activeIndex === slides.length - 1;

  return (
    <section className="w-full bg-white relative py-12 md:pt-30">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="text-4xl md:text-6xl font-light mb-6 md:mb-8 text-left md:text-center text-[#505153] px-6 md:px-0"
      >
        Our <span className="text-[#505153] font-medium">Defining <br className="md:hidden" /> Principles</span>
      </motion.h2>


      <div className="max-w-full mx-auto flex flex-col  md:flex-row md:space-x-12 space-y-10 md:space-y-0">


        {/* LEFT PANEL */}
        <div className="w-full md:w-[40%] pt-3 md:pt-[120px] px-6 md:pl-[80px] md:pr-[40px] text-left">

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            className="text-lg text-[#505153] font-semibold mb-2"
          >
            What we live by.
          </motion.h2>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
            className="text-[17px] leading-[1.7] font-light text-[#505153] max-w-full md:max-w-xs mx-auto md:mx-0"
          >
            Every project reflects our core standards,
            focusing on purposeful design that serves
            people, businesses and futures long-term.
          </motion.p>
        </div>

        {/* RIGHT SLIDER */}
        <div className="w-full md:w-[60%] relative pt-0 md:pt-[80px]">

          {/* Swiper */}
          <Swiper
            modules={[Navigation]}
            spaceBetween={20}
            breakpoints={{
              0: {
                slidesPerView: 1.1,
                spaceBetween: 20,
              },
              768: {
                slidesPerView: 1.5,
                spaceBetween: 40,
              }
            }}
            onSwiper={(s) => setSwiper(s)}
            onSlideChange={(s) => setActiveIndex(s.activeIndex)}
            className="pb-[80px] md:pb-[120px]"
          >
            {slides.map((item, i) => (
              <SwiperSlide key={i}>
                <SlideCard data={item} />
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Bottom Gradient */}
          {/* <div className="pointer-events-none absolute bottom-0 left-0 w-full h-[50vh] bg-gradient-to-t from-white to-transparent z-10" /> */}

          {/* Progress Line & Navigation */}
          <div className="mt-8 md:mt-12 flex items-center gap-8 relative z-20 px-6 md:px-[40px]">
            {/* Progress Bar Track */}
            <div className="h-[1px] bg-gray-200 flex-1 relative">
              <div
                className="h-full bg-[#0097DC] transition-all duration-500 absolute top-0 left-0"
                style={{
                  width: `${((activeIndex + 1) / slides.length) * 100}%`,
                }}
              />
            </div>

            {/* Navigation Buttons */}
            <div className="flex gap-4">
              <button
                aria-label="Previous Slide"
                onClick={() => swiper?.slidePrev()}
                disabled={isStart}
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition
                ${isStart
                    ? "border-gray-300 text-gray-300 cursor-not-allowed"
                    : "border-[#0097DC] text-[#0097DC] hover:bg-[#0097DC]/10"
                  }
              `}
              >
                <ChevronLeft size={22} />
              </button>

              <button
                aria-label="Next Slide"
                onClick={() => swiper?.slideNext()}
                disabled={isEnd}
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition
                ${isEnd
                    ? "border-gray-300 text-gray-300 cursor-not-allowed"
                    : "border-[#0097DC] text-[#0097DC] hover:bg-[#0097DC]/10"
                  }
              `}
              >
                <ChevronRight size={22} />
              </button>
            </div>


          </div>
        </div>
      </div>


      <div className="absolute -bottom-20 -left-40 pointer-events-none z-0 hidden md:block">

        <Image
          src="/icons/mukund.svg"
          alt="Mukund Abstract Shape"
          width={250}
          height={250}
          className=" object-contain blur-lg -rotate-45"
        />
      </div>
      {/* <div className="absolute -top-10 md:-top-30 right-0 pointer-events-none z-0  ">
        <Image
          src="/icons/mukund.svg"
          alt="Mukund Abstract Shape"
          width={150}
          height={150}
          className=" object-contain blur-sm h-25 w-25 md:h-40 md:w-40 "
        />
      </div> */}
    </section>
  );
}

/* ------------------------------------------------------- */

function SlideCard({ data }: { data: (typeof slides)[number] }) {
  return (
    <div className="relative h-[50vh] md:h-[70vh] overflow-hidden">

      {/* Image */}
      <Image
        src={data.image}
        alt={data.title}
        fill
        className="object-cover"
        loading="lazy"
      />

      {/* Overlay */}
      <div className="pointer-events-none absolute bottom-0 left-0 w-full h-[30vh] md:h-[55vh] bg-gradient-to-t from-white via-white to-transparent z-10" />

      {/* Content */}
      <div className="absolute bottom-0 left-0 px-6 py-5 md:px-12 md:py-5 max-w-full md:max-w-3xl z-20">

        <h3 className="text-[24px] md:text-[28px] lg:text-[34px] text-[#505153] font-medium mb-2">
          {data.title}
        </h3>

        <p className="text-[14px] md:text-[15px] lg:text-[17px] text-[#505153] font-light leading-[1.6] mb-5 hidden md:block md:max-w-md">
          {data.desc}
        </p>

        <Link href={data.href} className="flex items-center gap-2 text-[#0097DC] font-medium group text-sm md:text-base">
          <ArrowUpRight className="w-5 h-5 md:w-5 md:h-5 transition-transform group-hover:rotate-45 transition-all duration-300" />
          <span>
            {data.link}
          </span>
        </Link>
      </div>
    </div>
  );
}
