"use client";

import React, { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";

const LINES = ["A LEGACY OF", "INNOVATION AND", "ENTREPRENEURSHIP"];

function AddText() {
  const container = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container.current,
          start: "top 75%",
          once: true,
        },
      });

      // "Building" — letters gather in from wide tracking.
      tl.fromTo(
        ".legacy-kicker",
        { opacity: 0, y: 16, letterSpacing: "0.6em" },
        { opacity: 1, y: 0, letterSpacing: "0em", duration: 1.2, ease: "expo.out" }
      );

      // Headline — each line rises out of its own mask with a slight tilt that straightens.
      tl.fromTo(
        ".legacy-line",
        { yPercent: 115, rotate: 4, opacity: 0 },
        {
          yPercent: 0,
          rotate: 0,
          opacity: 1,
          duration: 1.2,
          ease: "expo.out",
          stagger: 0.14,
        },
        "-=0.9"
      );
    });

    return () => mm.revert();
  }, { scope: container });

  return (
    <section ref={container} className="hero-legacy w-full min-h-[50vh] md:min-h-screen z-10 flex flex-col items-center justify-center text-center px-6 md:px-4 py-24 md:py-0 mx-auto" style={{ contain: 'layout' }}>
      <span className="legacy-kicker font-secondary text-base sm:text-xl md:text-3xl text-white mb-4 md:mb-6">
        Building
      </span>
      <h3 className="font-primary text-[1.4rem] sm:text-4xl md:text-6xl lg:text-[5.5rem] text-white leading-[1.4] md:leading-[1.1]">
        {LINES.map((line) => (
          // Mask: clips the line while it slides up. The padding/negative margin pair gives
          // glyphs a little breathing room so nothing gets shaved off, without moving layout.
          <span key={line} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
            <span className="legacy-line block origin-bottom-left will-change-transform">
              {line}
            </span>
          </span>
        ))}
      </h3>
    </section>
  );
}

export default AddText;
