"use client";

/**
 * Site-wide, attribute-driven scroll effects (GSAP ScrollTrigger, synced with Lenis).
 * Purely motion: nothing here changes layout, colours or sizing.
 *
 *   data-parallax="0.2"     vertical parallax. >0 lags behind the scroll (feels deeper),
 *                           <0 moves ahead of it (feels closer). ~0.05–0.4 is tasteful.
 *   data-parallax-x="0.1"   horizontal drift while the element crosses the viewport.
 *   data-scroll-fade        fades + slightly shrinks the element as it scrolls out the top.
 *   data-reveal             one-shot fade-up when the element enters the viewport.
 *   data-reveal-stagger     same, applied to each direct child in sequence (grids/lists).
 *
 * Only use data-reveal* on elements that don't already have their own entrance animation.
 * Disabled entirely for prefers-reduced-motion.
 */

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const BOUND = "data-fx-bound";
const SELECTOR =
  "[data-parallax],[data-parallax-x],[data-scroll-fade],[data-reveal],[data-reveal-stagger]";

function num(v: string | null, fallback: number) {
  const n = v === null || v === "" ? NaN : parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

/** True when the element already sits in the first screen at page load. */
function inFirstScreen(el: Element) {
  return el.getBoundingClientRect().top + window.scrollY < window.innerHeight;
}

function bind(el: HTMLElement) {
  const mobile = window.matchMedia("(max-width: 767px)").matches;
  const intensity = mobile ? 0.6 : 1; // calmer on small screens

  if (el.hasAttribute("data-parallax")) {
    const speed = num(el.getAttribute("data-parallax"), 0.15) * intensity;
    const dist = speed * window.innerHeight * 0.5;
    if (inFirstScreen(el)) {
      // Starts exactly in its designed position, then drifts as you scroll away.
      gsap.fromTo(el, { y: 0 }, {
        y: dist * 2, ease: "none", force3D: true,
        scrollTrigger: { trigger: el, start: 0, end: "bottom top", scrub: true, invalidateOnRefresh: true },
      });
    } else {
      // Centred on its designed position when the element is mid-viewport.
      gsap.fromTo(el, { y: -dist }, {
        y: dist, ease: "none", force3D: true,
        scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true },
      });
    }
  }

  if (el.hasAttribute("data-parallax-x")) {
    const speed = num(el.getAttribute("data-parallax-x"), 0.08) * intensity;
    const dist = speed * window.innerWidth * 0.5;
    gsap.fromTo(el, { x: dist }, {
      x: -dist, ease: "none", force3D: true,
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true },
    });
  }

  if (el.hasAttribute("data-scroll-fade")) {
    gsap.fromTo(el, { opacity: 1, scale: 1 }, {
      opacity: 0.15, scale: 0.94, ease: "none",
      scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
    });
  }

  // Kill CSS transform transitions during the reveal so hover transitions don't lag it.
  const hidden = { opacity: 0, y: 40, transition: "none" };
  const shown = {
    opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08,
    clearProps: "opacity,transform,transition",
  };

  // Anything already on screen when we bind stays as rendered — hiding it just to fade it
  // back in reads as a flicker (and React dev double-mounts make it flash twice).
  const offscreen = (node: Element) => node.getBoundingClientRect().top > window.innerHeight * 0.92;

  if (el.hasAttribute("data-reveal") && offscreen(el)) {
    gsap.fromTo(el, hidden, { ...shown, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  }

  if (el.hasAttribute("data-reveal-stagger")) {
    const kids = Array.from(el.children).filter(offscreen);
    if (kids.length) {
      gsap.set(kids, hidden);
      // Each row reveals as it enters, items entering together are staggered.
      ScrollTrigger.batch(kids, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => gsap.to(batch, shown),
      });
    }
  }
}

export default function ScrollEffects() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {});

    // ScrollTrigger.refresh() re-measures every trigger on the page. Running it mid-scroll
    // causes visible hitches, so only refresh when the page height really changed, and
    // wait until the user has stopped scrolling.
    let lastScroll = 0;
    const onScroll = () => { lastScroll = performance.now(); };
    window.addEventListener("scroll", onScroll, { passive: true });

    let refreshTimer: number | undefined;
    let measuredHeight = document.documentElement.scrollHeight;
    const scheduleRefresh = (force = false) => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (performance.now() - lastScroll < 250) return scheduleRefresh(force); // still scrolling
        const h = document.documentElement.scrollHeight;
        if (!force && Math.abs(h - measuredHeight) < 2) return;
        measuredHeight = h;
        ScrollTrigger.refresh();
      }, 200);
    };

    const scan = () => {
      const els = document.querySelectorAll<HTMLElement>(`${SELECTOR}:not([${BOUND}])`);
      if (!els.length) return;
      ctx.add(() => els.forEach((el) => {
        el.setAttribute(BOUND, "");
        bind(el);
      }));
      scheduleRefresh(true);
    };

    // Wait a frame so the new route's DOM is painted before measuring.
    let scanFrame = requestAnimationFrame(scan);

    // Suspense-streamed sections and client-fetched content arrive later — bind them too.
    // Coalesce bursts of DOM mutations (carousels, counters, typing text) into one scan per frame.
    const mo = new MutationObserver((records) => {
      if (!records.some((r) => r.addedNodes.length)) return;
      cancelAnimationFrame(scanFrame);
      scanFrame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    // Late images/data change page height → re-measure once things settle.
    const ro = new ResizeObserver(() => scheduleRefresh());
    ro.observe(document.body);

    return () => {
      cancelAnimationFrame(scanFrame);
      window.clearTimeout(refreshTimer);
      window.removeEventListener("scroll", onScroll);
      mo.disconnect();
      ro.disconnect();
      ctx.revert(); // kills tweens/triggers and restores inline styles
      document.querySelectorAll(`[${BOUND}]`).forEach((el) => el.removeAttribute(BOUND));
    };
  }, [pathname]);

  return null;
}
