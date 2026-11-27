"use client";

import WatermarkHeader from "@/components/home/WatermarkHeader";
import React, { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

import { getValidImageUrl } from "@/lib/utils";

// Image fills the card; year + title sit on it. On hover (or tap on touch screens,
// which have no hover) the image darkens and the full description slides up.
const Card = ({ year, title, description, image }: { year: string | number, title: string, description: string, image: string }) => {
  const [open, setOpen] = useState(false);
  // Shared "revealed" variants: real hover on pointer devices, data-open for tap/keyboard
  const shown = "group-hover:opacity-100 group-data-[open=true]:opacity-100";

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={open}
      aria-label={`${title}, ${year}`}
      data-open={open}
      onClick={() => setOpen((o) => !o)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setOpen((o) => !o);
        }
      }}
      onMouseLeave={() => setOpen(false)}
      className="ach-card group relative isolate h-full w-full aspect-[4/3] min-h-[340px] md:aspect-[16/11] cursor-pointer overflow-hidden rounded-3xl border border-white/5 bg-[#0c0c0c] outline-none transition-[border-color,box-shadow] duration-500 hover:border-white/20 hover:shadow-[0_20px_60px_-20px_rgba(255,255,255,0.15)] data-[open=true]:border-white/20 focus-visible:ring-2 focus-visible:ring-white/70"
    >
      {/* Background image */}
      <Image
        className="-z-10 object-cover transition-[transform,filter] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-110 motion-safe:group-data-[open=true]:scale-110 group-hover:blur-[2px] group-data-[open=true]:blur-[2px]"
        src={getValidImageUrl(image)}
        alt=""
        fill
        sizes="(max-width: 768px) 100vw, 50vw"
      />

      {/* Resting gradient keeps year + title readable */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/45 to-transparent" />
      {/* Darker veil that fades in behind the full description */}
      <div className={`absolute inset-0 -z-10 bg-black/75 opacity-0 transition-opacity duration-500 ${shown}`} />

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
        <div className="flex min-h-0 flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
          <span className="font-primary text-3xl sm:text-4xl text-white drop-shadow-2xl leading-none">
            {year}
          </span>

          <h3 className="mt-3 font-secondary text-base sm:text-xl font-semibold text-white leading-snug">
            {title}
          </h3>

          {/* Height animates 0fr -> 1fr so the description grows open smoothly */}
          <div className="grid min-h-0 grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:grid-rows-[1fr] group-data-[open=true]:grid-rows-[1fr]">
            <div className="min-h-0 overflow-hidden group-hover:overflow-y-auto group-data-[open=true]:overflow-y-auto [scrollbar-width:thin]">
              <p
                className={`pt-3 pr-1 font-secondary text-xs sm:text-sm leading-relaxed text-zinc-200 whitespace-pre-line opacity-0 transition-[opacity,transform] duration-500 delay-100 motion-safe:translate-y-3 motion-safe:group-hover:translate-y-0 motion-safe:group-data-[open=true]:translate-y-0 ${shown}`}
              >
                {description}
              </p>
            </div>
          </div>

          {/* Hint that fades out once the description is open */}
          <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-secondary font-semibold uppercase tracking-[0.2em] text-white/60 transition-opacity duration-300 group-hover:opacity-0 group-data-[open=true]:opacity-0">
            <span className="hidden [@media(hover:hover)]:inline">Hover</span>
            <span className="[@media(hover:hover)]:hidden">Tap</span>
            to read more
          </span>
        </div>
      </div>
    </div>
  );
};

const renderTitle = (title: string) => {
  if (!title) return "";
  const regex = /(µ|μ)/g;
  const parts = title.split(regex);
  return (
    <>
      {parts.map((part, i) => {
        if (part === "µ" || part === "μ") {
          return (
            <span key={i} className="font-sans font-semibold text-[0.9em] inline-block align-baseline mx-[2px]">
              {part}
            </span>
          );
        }
        return part;
      })}
    </>
  );
};

export interface AchievementRecord {
  id?: string;
  title: string;
  description: string;
  date?: string;
  created_at?: string;
  year?: number;
  is_featured?: boolean;
  cover_image?: string;
  image?: string;
  organisation?: string;
}

export default function AchievementsClient({
  featured,
  recentAchievements,
  pastAchievements
}: {
  featured: AchievementRecord[],
  recentAchievements: AchievementRecord[],
  pastAchievements: AchievementRecord[]
}) {
  const container = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-scroll
  useEffect(() => {
    if (featured && featured.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % featured.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [featured]);

  const handleNext = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % featured.length);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + featured.length) % featured.length);
  };

  useGSAP(() => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container.current,
        start: "top 80%",
        once: true,
      },
    });

    tl.fromTo(
      ".nh-watermark",
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: "power3.out" }
    ).fromTo(
      ".nh-title",
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" },
      "-=0.6"
    );

    const hasFeatured = container.current?.querySelector(".ach-featured");
    if (hasFeatured) {
      tl.fromTo(
        ".ach-featured",
        { y: 40, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 1, ease: "power3.out" },
        "-=0.4"
      );
    }

    const hasCards = container.current?.querySelector(".ach-card");
    if (hasCards) {
      tl.fromTo(
        ".ach-card",
        { y: 40, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 1, ease: "power3.out", stagger: 0.15 },
        "-=0.4"
      );
    }
  }, { scope: container });

  const noAchievements = (!featured || featured.length === 0) && recentAchievements.length === 0 && pastAchievements.length === 0;

  const currentFeatured = featured && featured.length > 0 ? featured[currentIndex] : null;

  return (
    <div ref={container} className="w-full overflow-hidden pb-10">
      <div className="w-full px-5 sm:px-10 lg:px-20 pt-28 md:pt-40">
        <WatermarkHeader
          title="ACHIEVEMENTS"
          watermark="CATALYST"
          titleClassName="nh-title"
          watermarkClassName="nh-watermark"
        />

        {noAchievements && (
          <p className="text-lg tracking-wide text-white/50 font-primary text-center mt-30 mb-5 md:text-3xl md:mb-7 md:mt-25">
            COMING SOON...
          </p>
        )}

        {/* Featured Achievement */}
        {currentFeatured && (
            <div className="ach-featured group relative z-10 flex flex-col lg:flex-row w-full bg-[#0a0a0c]/85 rounded-3xl border border-white/5 overflow-hidden shadow-[0_0_50px_rgba(255,255,255,0.01)] hover:shadow-[0_0_60px_rgba(255,255,255,0.04)] hover:border-white/20 transition-all duration-500 cursor-pointer">
              
              {/* Left Content */}
              <div className="flex flex-col items-start justify-center p-6 md:p-8 lg:p-12 w-full lg:w-[45%] bg-[#0a0a0c]/50 relative overflow-hidden backdrop-blur-sm">
                {/* Visual Glow Accent */}
                <div className="absolute -top-24 -left-24 w-48 h-48 bg-white/5 rounded-full blur-3xl pointer-events-none group-hover:bg-white/10 transition-colors duration-500" />
                
                <div className="flex flex-col items-start w-full relative z-10">
                  {/* Glowing Badge */}
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-white/10 to-white/5 border border-white/15 text-zinc-200 mb-5 shadow-[0_0_15px_rgba(255,255,255,0.03)]">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white/70 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
                    </span>
                    <span className="font-secondary text-[10px] md:text-xs uppercase font-semibold tracking-widest">
                      FEATURED ACHIEVEMENT
                    </span>
                  </div>
                  
                  <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl leading-tight tracking-wide mb-3 font-primary font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-100 to-zinc-300 group-hover:from-white group-hover:to-white transition-all duration-300">
                    {renderTitle(currentFeatured.title)}
                  </h3>
                  
                  <p className="text-xs sm:text-sm md:text-base text-zinc-400 group-hover:text-zinc-300 transition-colors duration-300 leading-relaxed mb-6 font-normal line-clamp-3 md:line-clamp-4 font-secondary">
                    {currentFeatured.description}
                  </p>

                  {/* <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-zinc-400 group-hover:text-white transition-colors duration-300">
                    <span className="font-secondary tracking-widest uppercase">Explore Story</span>
                    <svg className="w-4 h-4 transform group-hover:translate-x-1.5 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </div> */}
                </div>
              </div>

              {/* Right Image */}
              <div className="w-full lg:w-[55%] h-80 sm:h-80 lg:h-auto min-h-[300px] lg:min-h-[400px] relative bg-[#0a0a0c] overflow-hidden">
                {/* Fading gradient edge for smooth blend on desktop */}
                <div className="hidden lg:block absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#0a0a0c] via-[#0a0a0c]/85 to-transparent z-10" />
                {/* Fading gradient top for smooth blend on mobile */}
                <div className="lg:hidden absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0a0a0c] to-transparent z-10" />
                
                <img 
                  src={getValidImageUrl(currentFeatured.cover_image || currentFeatured.image || "/agni.png")} 
                  alt={currentFeatured.title} 
                  className="absolute inset-0 w-full h-full object-cover grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-90 group-hover:scale-102 transition-all duration-700 ease-out"
                />

                {/* Carousel Navigation Buttons */}
                {featured.length > 1 && (
                  <div className="absolute bottom-4 right-4 z-20 flex gap-2">
                    <Button 
                      onClick={handlePrev}
                      size="icon"
                      className="bg-black/60 hover:bg-white/10 hover:text-white text-white rounded-full backdrop-blur-md border border-white/10 hover:border-white/20 w-10 h-10 transition-all duration-300"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </Button>
                    <Button 
                      onClick={handleNext}
                      size="icon"
                      className="bg-black/60 hover:bg-white/10 hover:text-white text-white rounded-full backdrop-blur-md border border-white/10 hover:border-white/20 w-10 h-10 transition-all duration-300"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </Button>
                  </div>
                )}
                
                {/* Pagination Indicators */}
                {featured.length > 1 && (
                  <div className="absolute bottom-6 left-6 lg:left-8 z-20 flex gap-2">
                    {featured.map((_, idx) => (
                      <div 
                        key={idx} 
                        className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentIndex ? "w-6 bg-white" : "w-1.5 bg-white/40"}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
        )}

        {/* Recent Achievements */}
        {recentAchievements.length > 0 && (
          <>
            <p className="text-lg tracking-wide text-white font-primary text-center mt-20 mb-8 md:text-left md:text-3xl">
              RECENT ACHIEVEMENTS
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 lg:gap-16 mb-20">
              {recentAchievements.map((item, index) => (
                <Card 
                  key={item.id || index} 
                  year={item.year || new Date(item.date || item.created_at || Date.now()).getFullYear()}
                  title={item.title} 
                  description={item.description} 
                  image={item.cover_image || item.image || "/agni.png"} 
                />
              ))}
            </div>
          </>
        )}

        {/* Past Achievements */}
        {pastAchievements.length > 0 && (
          <>
            <p className="text-lg tracking-wide text-white font-primary text-center mt-20 mb-8 md:text-left md:text-3xl">
              PAST ACHIEVEMENTS
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 lg:gap-16 mb-20">
              {pastAchievements.map((item, index) => (
                <Card 
                  key={item.id || index} 
                  year={item.year || new Date(item.date || item.created_at || Date.now()).getFullYear()}
                  title={item.title} 
                  description={item.description} 
                  image={item.cover_image || item.image || "/agni.png"} 
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
