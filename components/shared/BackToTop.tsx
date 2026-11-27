"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { ArrowUp } from "lucide-react";

const R = 22; // progress ring radius
const C = 2 * Math.PI * R;

/** Floating bottom-right button that scrolls back to the top of the page. */
export default function BackToTop() {
  const lenis = useLenis();
  const [visible, setVisible] = useState(false);
  const ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      // Progress ring is updated directly (no React re-render per scroll frame).
      ringRef.current?.setAttribute("stroke-dashoffset", String(C * (1 - progress)));
      setVisible(window.scrollY > window.innerHeight * 0.8);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const scrollToTop = () => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
    } else {
      // Lenis is off (reduced motion) — respect that with an instant jump.
      window.scrollTo({ top: 0 });
    }
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
      className={`group fixed bottom-6 right-6 md:bottom-8 md:right-8 z-[400] flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/80 text-white shadow-2xl backdrop-blur-xl transition-[opacity,translate,background-color] duration-300 ease-out hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        visible ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-4"
      }`}
    >
      {/* Scroll-progress ring */}
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 56 56" aria-hidden>
        <circle cx="28" cy="28" r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
        <circle
          ref={ringRef}
          cx="28"
          cy="28"
          r={R}
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C}
        />
      </svg>
      <ArrowUp className="relative h-5 w-5 transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5" />
    </button>
  );
}
