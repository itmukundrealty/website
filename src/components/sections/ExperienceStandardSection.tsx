"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';
import type { YouTubePlayer } from "@/types/youtube";
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperClass } from 'swiper';
import { Autoplay, EffectFade } from 'swiper/modules';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchTestimonials, Testimonial, DEFAULT_TESTIMONIALS } from "@/lib/api";

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/effect-fade';

function getYouTubeEmbedWithApi(src: string): string {
    if (!src) return '';
    try {
        const url = new URL(src);
        url.searchParams.set('enablejsapi', '1');
        return url.toString();
    } catch {
        const joinChar = src.includes('?') ? '&' : '?';
        return `${src}${joinChar}enablejsapi=1`;
    }
}

interface ExperienceStandardSectionProps {
    initialTestimonials?: Testimonial[];
}

export default function ExperienceStandardSection({ initialTestimonials }: ExperienceStandardSectionProps = {}) {
    const hasInitial = Boolean(initialTestimonials && initialTestimonials.length > 0);
    const [fetchedTestimonials, setFetchedTestimonials] = useState<Testimonial[] | null>(null);
    const testimonials = useMemo(
        () => (hasInitial ? initialTestimonials! : (fetchedTestimonials ?? DEFAULT_TESTIMONIALS)),
        [hasInitial, initialTestimonials, fetchedTestimonials]
    );
    const sectionRef = useRef<HTMLElement>(null);
    const nearVideos = useInView(sectionRef, { once: true, margin: "900px 0px" });
    const [activeIndex, setActiveIndex] = useState(0);
    const [swiperRef, setSwiperRef] = useState<SwiperClass | null>(null);
    const swiperInstanceRef = useRef<SwiperClass | null>(null);
    const [isMobile, setIsMobile] = useState(false);

    const iframeRefs = useRef<Map<string | number, HTMLIFrameElement>>(new Map());
    const playerInstances = useRef<Map<string | number, YouTubePlayer>>(new Map());
    const isVideoPlayingRef = useRef<boolean>(false);

    const pauseAllVideos = useCallback(() => {
        iframeRefs.current.forEach((iframe) => {
            try {
                iframe?.contentWindow?.postMessage(
                    JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
                    '*'
                );
            } catch {}
        });

        playerInstances.current.forEach((player) => {
            try {
                if (typeof player?.pauseVideo === 'function') {
                    player.pauseVideo();
                }
            } catch {}
        });

        isVideoPlayingRef.current = false;
    }, []);

    const onVideoStateChange = useCallback((isPlaying: boolean) => {
        isVideoPlayingRef.current = isPlaying;
        const swiper = swiperInstanceRef.current;
        if (!swiper || !swiper.autoplay) return;

        if (isPlaying) {
            swiper.autoplay.stop();
        } else {
            swiper.autoplay.start();
        }
    }, []);

    // Listen to postMessage from YouTube iframe
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (
                event.origin !== 'https://www.youtube.com' &&
                event.origin !== 'https://www.youtube-nocookie.com'
            ) {
                return;
            }

            let data = event.data;
            if (typeof data === 'string') {
                try {
                    data = JSON.parse(data);
                } catch {
                    return;
                }
            }

            if (!data) return;

            // When YouTube player is ready, send 'listening' if not already done
            if (data.event === 'initialDelivery' || data.event === 'onReady') {
                iframeRefs.current.forEach((iframe) => {
                    try {
                        iframe?.contentWindow?.postMessage(
                            JSON.stringify({ event: 'listening' }),
                            '*'
                        );
                    } catch {}
                });
            }

            let playerState: number | undefined;

            if (data.event === 'onStateChange' && typeof data.info === 'number') {
                playerState = data.info;
            } else if (
                data.event === 'infoDelivery' &&
                data.info &&
                typeof data.info.playerState === 'number'
            ) {
                playerState = data.info.playerState;
            }

            if (playerState !== undefined) {
                // YT.PlayerState: 1 = PLAYING, 3 = BUFFERING -> pause swiper autoplay
                // 0 = ENDED, 2 = PAUSED -> resume swiper autoplay
                if (playerState === 1 || playerState === 3) {
                    onVideoStateChange(true);
                } else if (playerState === 0 || playerState === 2) {
                    onVideoStateChange(false);
                }
            }
            
        };

        window.addEventListener('message', handleMessage);
        return () => {
            window.removeEventListener('message', handleMessage);
        };
    }, [onVideoStateChange]);

    // Load YouTube IFrame API and hook into players for official event delivery
    useEffect(() => {
        if (!nearVideos) return;
        if (typeof window !== 'undefined' && !window.YT) {
            const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
            if (!existingScript) {
                const tag = document.createElement('script');
                tag.src = 'https://www.youtube.com/iframe_api';
                const firstScriptTag = document.getElementsByTagName('script')[0];
                firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
            }
        }

        const initPlayers = () => {
            const YT = window.YT;
            if (!YT || !YT.Player) return;

            iframeRefs.current.forEach((iframe, id) => {
                if (!iframe || playerInstances.current.has(id)) return;

                try {
                    const player = new YT.Player(iframe, {
                        events: {
                            onStateChange: (event) => {
                                const state = event.data;
                                if (state === 1 || state === 3) {
                                    onVideoStateChange(true);
                                } else if (state === 0 || state === 2) {
                                    onVideoStateChange(false);
                                }
                            },
                        },
                    });
                    playerInstances.current.set(id, player);
                } catch {}
            });
        };

        if (window.YT?.Player) {
            initPlayers();
        } else if (typeof window !== 'undefined') {
            const prevHandler = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                if (typeof prevHandler === 'function') prevHandler();
                initPlayers();
            };
        }
    }, [nearVideos, testimonials, onVideoStateChange]);

    // Detect click into iframe via window blur for instantaneous pause before buffering
    useEffect(() => {
        const handleBlur = () => {
            setTimeout(() => {
                const activeEl = document.activeElement;
                if (activeEl && activeEl.tagName === 'IFRAME') {
                    let isOurIframe = false;
                    iframeRefs.current.forEach((iframe) => {
                        if (iframe === activeEl) isOurIframe = true;
                    });
                    if (isOurIframe) {
                        onVideoStateChange(true);
                    }
                }
            }, 50);
        };

        window.addEventListener('blur', handleBlur);
        return () => {
            window.removeEventListener('blur', handleBlur);
        };
    }, [onVideoStateChange]);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Load testimonials from CMS / Firestore dynamically
    useEffect(() => {
        if (hasInitial) return;
        let isMounted = true;
        fetchTestimonials().then((data) => {
            if (isMounted && data && data.length > 0) {
                setFetchedTestimonials(data);
            }
        }).catch((err) => {
            console.error("Error loading testimonials in ExperienceStandardSection:", err);
        });

        return () => {
            isMounted = false;
        };
    }, [hasInitial]);

    const paginationDots = (
        <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8 justify-center md:justify-start mt-4">
            <div className="flex gap-2 flex-wrap justify-center md:justify-start">
                {testimonials.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => {
                            swiperRef?.slideTo(index);
                            pauseAllVideos();
                        }}
                        className={`h-[4px] transition-all duration-300 ${activeIndex === index ? 'w-[20px] md:w-[40px] bg-[#0097DC]' : 'w-[10px] md:w-[20px] bg-[#e5e7eb]'
                            }`}
                        aria-label={`Go to slide ${index + 1}`}
                    />
                ))}
            </div>
            
            {/* Navigation Arrows */}
            <div className="flex items-center gap-2">
                <button 
                    onClick={() => {
                        swiperRef?.slidePrev();
                        pauseAllVideos();
                    }}
                    disabled={activeIndex === 0}
                    className={`p-2 rounded-full border border-gray-200 transition-all duration-300 group ${
                        activeIndex === 0 
                        ? 'opacity-30 cursor-not-allowed' 
                        : 'text-[#505153] hover:bg-[#0097DC] hover:text-white hover:border-[#0097DC] cursor-pointer'
                    }`}
                    aria-label="Previous slide"
                >
                    <ChevronLeft size={20} strokeWidth={1.5} />
                </button>
                <button 
                    onClick={() => {
                        swiperRef?.slideNext();
                        pauseAllVideos();
                    }}
                    disabled={activeIndex === testimonials.length - 1}
                    className={`p-2 rounded-full border border-gray-200 transition-all duration-300 group ${
                        activeIndex === testimonials.length - 1 
                        ? 'opacity-30 cursor-not-allowed' 
                        : 'text-[#505153] hover:bg-[#0097DC] hover:text-white hover:border-[#0097DC] cursor-pointer'
                    }`}
                    aria-label="Next slide"
                >
                    <ChevronRight size={20} strokeWidth={1.5} />
                </button>
            </div>
        </div>
    );

    return (
        <section ref={sectionRef} className="md:py-24 bg-white relative overflow-hidden font-sans ">
            {/* --- Background SVG Lines --- */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                {/* Top center dots */}
                <div className="absolute top-10 left-1/3 -translate-x-1/3 grid grid-cols-12 gap-4 opacity-20">
                    {Array.from({ length: 36 }).map((_, i) => (
                        <div key={i} className="w-1 h-1 bg-gray-300 rounded-full" />
                    ))}
                </div>

                {/* Right side curve lines */}
                <svg className="absolute top-[45%] -right-0 -translate-y-1/2 md:h-[90%] h-[100%] md:w-auto w-[80%] text-gray-200/60 pointer-events-none z-0" viewBox="0 0 1140 710" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M530.434 1423.73C430.299 1423.73 336.993 1369.86 286.93 1283.15L38.5509 852.959C-11.5114 766.249 -11.5225 658.507 38.5509 571.786L286.919 141.592C336.993 54.8714 430.299 1 530.434 1H1027.17C1127.31 1 1220.62 54.8714 1270.69 141.603L1519.05 571.775C1569.13 658.495 1569.13 766.238 1519.05 852.959L1270.69 1283.14C1220.62 1369.86 1127.31 1423.73 1027.17 1423.73H530.434Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M530.435 1318.09C467.923 1318.09 409.677 1284.46 378.415 1230.33L130.047 800.143C98.7971 746.005 98.786 678.752 130.047 624.603L378.415 194.42C409.677 140.282 467.923 106.645 530.435 106.645H1027.17C1089.68 106.645 1147.94 140.282 1179.19 194.42L1427.56 624.603C1458.82 678.741 1458.82 746.005 1427.56 800.143L1179.19 1230.33C1147.94 1284.46 1089.68 1318.09 1027.17 1318.09H530.435Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M1076 226.979L1347.76 697.674C1353.01 706.769 1353.01 717.974 1347.76 727.069L1076 1197.76C1070.75 1206.86 1061.05 1212.46 1050.55 1212.46H507.035C496.53 1212.46 486.835 1206.86 481.582 1197.76L209.826 727.069C204.574 717.974 204.574 706.769 209.826 697.674L481.582 226.979C486.835 217.884 496.53 212.287 507.035 212.287H1050.55C1061.05 212.287 1070.75 217.884 1076 226.979Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M551.067 1106.8L323.344 712.367L551.067 317.932H1006.53L1234.26 712.367L1006.53 1106.8H551.067Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M612.058 1001.16L445.324 712.367L612.058 423.576H945.537L1112.27 712.367L945.537 1001.16H612.058Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M531.212 1424.51C431.077 1424.51 337.771 1370.64 287.708 1283.93L39.34 853.737C-10.7224 767.027 -10.7335 659.285 39.34 572.564L287.708 142.381C337.771 55.6605 431.077 1.78906 531.212 1.78906H1027.95C1128.08 1.78906 1221.4 55.6605 1271.46 142.392L1519.83 572.564C1569.91 659.285 1569.91 767.027 1519.83 853.748L1271.46 1283.93C1221.4 1370.65 1128.08 1424.52 1027.95 1424.52H531.212V1424.51Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M531.212 1318.88C468.701 1318.88 410.454 1285.25 379.193 1231.11L130.825 800.93C99.5745 746.792 99.5634 679.539 130.825 625.39L379.193 195.207C410.454 141.069 468.701 107.432 531.212 107.432H1027.95C1090.46 107.432 1148.72 141.069 1179.97 195.207L1428.34 625.39C1459.6 679.528 1459.6 746.792 1428.34 800.93L1179.97 1231.11C1148.72 1285.25 1090.46 1318.88 1027.95 1318.88H531.212Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M1076.79 227.768L1348.54 698.463C1353.8 707.558 1353.8 718.763 1348.54 727.859L1076.79 1198.55C1071.54 1207.65 1061.84 1213.25 1051.34 1213.25H507.824C497.319 1213.25 487.624 1207.65 482.371 1198.55L210.615 727.859C205.363 718.763 205.363 707.558 210.615 698.463L482.371 227.768C487.624 218.673 497.319 213.076 507.824 213.076H1051.34C1061.84 213.076 1071.54 218.673 1076.79 227.768Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M551.856 1107.59L324.121 713.155L551.856 318.709H1007.31L1235.04 713.144L1007.31 1107.59H551.856Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                    <path d="M612.847 1001.95L446.113 713.156L612.847 424.354H946.314L1113.06 713.145L946.326 1001.95H612.847Z" stroke="currentColor" strokeWidth="1" strokeMiterlimit="10" />
                </svg>
                {/* Bottom linear gradient */}
                <div className="absolute bottom-0 left-0 w-full h-[30vh] bg-gradient-to-t from-white to-transparent z-10"></div>
            </div>

            <div className=" mx-auto px-6 md:px-20 xl:px-54 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-center">

                    {/* --- Left Content (Title & Pagination) --- */}
                    <div className="md:col-span-5 space-y-8">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                        >
                            <h2 className="text-3xl md:text-5xl lg:text-6xl font-light text-[#505153] mb-2 leading-[1.1]">
                                Experiences that <br />
                                <span className="font-medium block text-[#505153]">Set the Standard</span>
                            </h2>
                        </motion.div>

                        <motion.p 
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                            className="text-lg md:text-lg font-light text-[#505153]/90  max-w-sm"
                        >
                            Testimonials from those who appreciate the uncompromising Mukund standard.
                        </motion.p>

                        {/* DESKTOP PAGINATION: Hidden on mobile, visible on LG */}
                        <div className="hidden md:block pt-4 cursor-pointer">
                            {paginationDots}
                        </div>
                    </div>

                    {/* --- Right Content (Swiper) --- */}
                    <div className="md:col-span-7 relative pl-0 md:pl-10">

                        <Swiper
                            key={isMobile ? 'mobile' : 'desktop'}
                            modules={[Autoplay, EffectFade]}
                            spaceBetween={30}
                            slidesPerView={1}
                            effect={isMobile ? 'slide' : 'fade'}
                            fadeEffect={{ crossFade: true }}
                            onSwiper={(swiper) => {
                                swiperInstanceRef.current = swiper;
                                setSwiperRef(swiper);
                            }}
                            autoplay={{
                                delay: 5000,
                                disableOnInteraction: false,
                                pauseOnMouseEnter: true,
                            }}
                            onSlideChange={(swiper) => {
                                setActiveIndex(swiper.activeIndex);
                                pauseAllVideos();
                                swiper.autoplay?.start();
                            }}
                            className="w-full !overflow-visible"
                        >
                            {testimonials.map((item) => (
                                <SwiperSlide key={item.id}>
                                    <div className="flex flex-col gap-6">
                                        {/* Video/Image Container - NOW IFRAME */}
                                        <div className="relative h-[30vh] md:h-[55vh] w-full overflow-hidden bg-gray-100 group">
                                            {nearVideos && <iframe
                                                ref={(el) => {
                                                    if (el) {
                                                        iframeRefs.current.set(item.id, el);
                                                    } else {
                                                        iframeRefs.current.delete(item.id);
                                                    }
                                                }}
                                                id={`yt-player-home-${item.id}`}
                                                src={getYouTubeEmbedWithApi(item.iframeSrc)}
                                                title={item.name}
                                                className="w-full h-full object-cover border-0"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                allowFullScreen
                                                loading="lazy"
                                                referrerPolicy="no-referrer-when-downgrade"
                                                onLoad={(e) => {
                                                    try {
                                                        e.currentTarget.contentWindow?.postMessage(
                                                            JSON.stringify({ event: 'listening' }),
                                                            '*'
                                                        );
                                                    } catch {}
                                                }}
                                            />}
                                        </div>

                                        {/* Text Content */}
                                        <div className="text-left space-y-1 relative pl-2">
                                            <h3 className="text-xl md:text-3xl text-[#505153] font-light">
                                                {item.name}
                                            </h3>
                                            <p className="text-[#0097DC] font-medium text-sm md:text-base">
                                                {item.role}
                                            </p>
                                        </div>
                                    </div>
                                </SwiperSlide>
                            ))}
                        </Swiper>

                        {/* MOBILE PAGINATION: Visible on mobile, hidden on LG */}
                        <div className="flex md:hidden pt-4 justify-center cursor-pointer">
                            {paginationDots}
                        </div>

                    </div>

                </div>
            </div>

        </section>
    );
}
