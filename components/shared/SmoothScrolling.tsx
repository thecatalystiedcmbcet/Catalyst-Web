"use client";

import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import useNavbarStore from "@/app/utils/useNavbarStore";
// Required Lenis base styles (iframe pass-through, stopped state, nested-scroll containment).
import "lenis/dist/lenis.css";

// Stable reference so useLenis doesn't re-subscribe every render.
const syncScrollTrigger = () => ScrollTrigger.update();

function LenisGsapBridge() {
  const pathname = usePathname();

  // Keep ScrollTrigger in lock-step with Lenis' smoothed scroll position.
  const lenis = useLenis(syncScrollTrigger);
  const { isOpen: menuOpen } = useNavbarStore();

  // Freeze the page behind the mobile menu (body overflow:hidden alone doesn't stop Lenis).
  useEffect(() => {
    if (!lenis) return;
    if (menuOpen) lenis.stop();
    else lenis.start();
  }, [menuOpen, lenis]);

  // Layout of the new route differs — recalc trigger positions next frame.
  // (Next.js handles scroll position itself, incl. back/forward restoration.)
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname, lenis]);

  return null;
}

function SmoothScrollingContent() {
  const pathname = usePathname();
  const lenisRef = useRef<LenisRef>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const shouldSmoothScroll =
    !pathname.startsWith("/admin") && !pathname.startsWith("/api") && !reducedMotion;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Drive Lenis from GSAP's ticker so Lenis and every GSAP tween/ScrollTrigger
  // render on the exact same frame (no jitter between scroll and parallax).
  useEffect(() => {
    if (!shouldSmoothScroll) return;
    const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(update);
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, [shouldSmoothScroll]);

  if (!shouldSmoothScroll) return null;

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{
        lerp: 0.085,
        smoothWheel: true,
        // Let inner scrollable boxes (e.g. achievement descriptions) scroll natively
        // instead of the wheel getting swallowed by the page scroll.
        allowNestedScroll: true,
        syncTouch: false,
        touchMultiplier: 1.2,
        wheelMultiplier: 1,
        infinite: false,
        autoRaf: false,
      }}
    >
      <LenisGsapBridge />
    </ReactLenis>
  );
}

function SmoothScrolling({ children }: { children: React.ReactNode }) {
  return (
    <>
      <React.Suspense fallback={null}>
        <SmoothScrollingContent />
      </React.Suspense>
      {children}
    </>
  );
}

export default SmoothScrolling;
