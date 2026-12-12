"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import Image from "next/image";
import WatermarkHeader from "@/components/home/WatermarkHeader";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

interface GalleryItem {
  id: string;
  img: string;
  url: string;
  height: number;
}

/*
 * Curved 3D carousel: the photos sit on the inside of a cylinder and the camera is at
 * its centre (perspective === radius), so the front photo faces you flat and the ones
 * to the sides turn inwards and grow toward the edges of the screen.
 *
 * `pos` is a float position measured in photos. Only the ring's rotation changes per
 * frame (via a ref); React re-renders just when the nearest photo changes, so it stays
 * smooth however many images the gallery has.
 */

type Layout = {
  w: number; // photo width
  h: number; // photo height
  step: number; // degrees between neighbouring photos
  r: number; // cylinder radius (also the perspective distance)
  span: number; // photos rendered on each side of the centre
  stageH: number; // stage height, sized to the tallest photo actually on screen
};

const AUTO_SPEED = 0.0025; // photos per frame while idle
const FRICTION = 0.93;

function computeLayout(containerWidth: number): Layout {
  const mobile = containerWidth < 640;
  const w = mobile
    ? Math.min(containerWidth * 0.58, 260)
    : Math.max(200, Math.min(containerWidth * 0.2, 300));
  const h = w * 1.2;
  const gap = w * 0.06;
  const step = mobile ? 26 : 20;
  const r = (w + gap) / (2 * Math.sin(((step / 2) * Math.PI) / 180));
  const rad = Math.PI / 180;
  // Half the horizontal field of view, in degrees.
  const halfFov = Math.atan(containerWidth / 2 / r) / rad;
  // Render enough photos to fill the view, but keep every photo's far edge well short of
  // 90° even mid-rotation: at 90° a photo reaches the camera plane and projects to infinity
  // (this used to glitch on very wide screens).
  const span = Math.min(Math.ceil(halfFov / step) + 1, Math.floor(75 / step - 0.5));
  // Photos grow by 1/cos(angle) toward the edges; size the stage to what is visible there.
  const stageH = (h / Math.cos(Math.min(halfFov, 55) * rad)) * 1.06;
  return { w, h, step, r, span, stageH };
}

const mod = (k: number, n: number) => ((k % n) + n) % n;

export default function GalleryClient({ items, enigmaClassName }: { items: GalleryItem[], enigmaClassName: string }) {
  const container = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [center, setCenter] = useState(0);

  // Motion state lives in refs so the animation loop never waits on React.
  const motion = useRef({ pos: 0, vel: 0, dragging: false, hovered: false, paused: false, tweening: false });
  const drag = useRef({ startX: 0, lastX: 0, lastT: 0, moved: 0 });
  const layoutRef = useRef<Layout | null>(null);

  const n = items.length;

  // Measure the stage and size the cylinder to it.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const l = computeLayout(stage.clientWidth);
      layoutRef.current = l;
      setLayout(l);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // Animation loop: inertia after a drag, slow drift when idle.
  useEffect(() => {
    if (n === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let lastCenter = Math.round(motion.current.pos);

    const tick = () => {
      const m = motion.current;
      const l = layoutRef.current;
      if (!m.dragging && !m.tweening) {
        m.vel *= FRICTION;
        if (Math.abs(m.vel) < 0.0005) m.vel = 0;
        m.pos += m.vel;
        if (!reduce && !m.hovered && !m.paused && m.vel === 0 && !document.hidden) m.pos += AUTO_SPEED;
      }
      if (l && ringRef.current) {
        ringRef.current.style.transform = `translateZ(${l.r}px) rotateY(${m.pos * l.step}deg)`;
      }
      const c = Math.round(m.pos);
      if (c !== lastCenter) {
        lastCenter = c;
        setCenter(c);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  // Step to the previous/next photo with an eased tween.
  const goBy = useCallback((delta: number) => {
    const m = motion.current;
    m.vel = 0;
    m.tweening = true;
    gsap.to(m, {
      pos: Math.round(m.pos) + delta,
      duration: 0.8,
      ease: "power3.out",
      overwrite: true,
      onComplete: () => { m.tweening = false; },
    });
  }, []);

  // Pointer dragging (mouse and touch).
  const onPointerDown = (e: React.PointerEvent) => {
    const m = motion.current;
    gsap.killTweensOf(m);
    m.tweening = false;
    m.dragging = true;
    m.vel = 0;
    drag.current = { startX: e.clientX, lastX: e.clientX, lastT: performance.now(), moved: 0 };
    // Pointer capture waits until the pointer actually drags (see onPointerMove), so a plain
    // click still lands on the photo button.
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const m = motion.current;
    const l = layoutRef.current;
    if (!m.dragging || !l) return;
    const d = drag.current;
    const dx = e.clientX - d.lastX;
    const now = performance.now();
    const perPx = 1 / (l.w * 1.06);
    m.pos -= dx * perPx;
    // Velocity in photos per ~16ms frame, for the throw.
    const dt = Math.max(1, now - d.lastT);
    m.vel = (-dx * perPx * 16) / dt;
    d.lastX = e.clientX;
    d.lastT = now;
    d.moved = Math.max(d.moved, Math.abs(e.clientX - d.startX));
    const el = e.currentTarget as HTMLElement;
    if (d.moved > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const m = motion.current;
    if (!m.dragging) return;
    m.dragging = false;
    // Stale velocity if the pointer paused before release.
    if (performance.now() - drag.current.lastT > 80) m.vel = 0;
    m.vel = Math.max(-0.6, Math.min(0.6, m.vel));
    const el = e.currentTarget as HTMLElement;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
  };

  // Horizontal trackpad swipes rotate the ring; vertical wheel keeps scrolling the page.
  const onWheel = (e: React.WheelEvent) => {
    const l = layoutRef.current;
    if (!l || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const m = motion.current;
    gsap.killTweensOf(m);
    m.tweening = false;
    m.vel = e.deltaX / (l.w * 1.06) * 0.35;
  };

  // Browsers don't reliably hit-test children of a 3D-transformed ring (the click lands on the
  // stage itself), so work out which photo was clicked from where each one is drawn on screen.
  // Where drawn boxes overlap at the edges, prefer the photo closest to the front.
  const onStageClick = (e: React.MouseEvent) => {
    if (drag.current.moved > 6) return; // that was a drag, not a click
    const stage = stageRef.current;
    if (!stage) return;
    const pos = motion.current.pos;
    let best: number | null = null;
    let bestDist = Infinity;
    stage.querySelectorAll<HTMLElement>("[data-slot-k]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      const k = Number(el.dataset.slotK);
      const dist = Math.abs(k - pos);
      if (dist < bestDist) {
        bestDist = dist;
        best = k;
      }
    });
    if (best === null) return;
    setLightboxIndex(mod(best, n));
    setLightboxOpen(true);
  };

  useGSAP(() => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container.current,
        start: "top 85%",
        once: true,
      },
    });

    tl.fromTo(
      ".nh-watermark",
      { opacity: 0 },
      { opacity: 1, duration: 1.6, ease: "power2.out" }
    ).fromTo(
      ".nh-title",
      { y: 70, opacity: 0, filter: "blur(10px)" },
      { y: 0, opacity: 1, filter: "blur(0px)", duration: 1.2, ease: "expo.out", clearProps: "filter" },
      "-=1.3"
    ).fromTo(
      ".gal-intro",
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, ease: "power3.out", stagger: 0.12 },
      "-=0.8"
    ).fromTo(
      ".gal-stage",
      { opacity: 0, scale: 0.96 },
      { opacity: 1, scale: 1, duration: 1.4, ease: "power3.out" },
      "-=0.6"
    );
  }, { scope: container });

  // Lightbox handlers
  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLightboxIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1));
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLightboxIndex((prev) => (prev === items.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!lightboxOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const m = motion.current;
    m.paused = true; // hold the carousel still behind the viewer
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      m.paused = false;
    };
  }, [lightboxOpen, items.length]);

  // Photos currently on screen, keyed by their absolute slot so React reuses them.
  const slots: number[] = [];
  if (layout && n > 0) {
    for (let k = center - layout.span; k <= center + layout.span; k++) slots.push(k);
  }

  return (
    <div ref={container} className="mb-5 w-full pb-20 overflow-x-hidden selection:bg-white selection:text-black">
      {/* Watermark Title Header */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-28 md:pt-40">
        <WatermarkHeader
          title="GALLERY"
          watermark="CATALYST"
          titleClassName={`${enigmaClassName} nh-title drop-shadow-lg !text-[4vw] md:text-4xl lg:text-5xl`}
          watermarkClassName="nh-watermark"
        />
      </div>

      {/* Intro */}
      <div className="max-w-3xl mx-auto px-6 mt-4 md:mt-6 text-center">
        <h2 className="gal-intro font-primary text-white text-lg sm:text-2xl md:text-3xl leading-tight tracking-wide">
          Explore moments where ideas came to life
        </h2>
        <p className="gal-intro font-secondary text-zinc-400 text-xs sm:text-sm md:text-base mt-4 leading-relaxed">
          Workshops, hackathons, and milestones from the Catalyst community. Drag to explore, tap a photo to open it.
        </p>
      </div>

      {/* 3D carousel */}
      {n > 0 ? (
        <div className="relative mt-6 md:mt-8">
          <div
            ref={stageRef}
            role="region"
            aria-roledescription="carousel"
            aria-label="Gallery photos"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") { e.preventDefault(); goBy(-1); }
              if (e.key === "ArrowRight") { e.preventDefault(); goBy(1); }
            }}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") motion.current.hovered = true; }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") motion.current.hovered = false; }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={onWheel}
            onClick={onStageClick}
            className="gal-stage relative w-full max-w-[1600px] mx-auto overflow-hidden select-none outline-none cursor-grab active:cursor-grabbing touch-pan-y focus-visible:ring-1 focus-visible:ring-white/40"
            style={{
              height: layout ? layout.stageH : "min(62vw, 420px)",
              perspective: layout ? `${layout.r}px` : undefined,
              // Fade the far edges into the background, like the photos recede into the dark.
              maskImage: "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
            }}
          >
            <div
              ref={ringRef}
              className="absolute inset-0"
              style={{ transformStyle: "preserve-3d" }}
            >
              {layout && slots.map((k) => {
                const item = items[mod(k, n)];
                // Dim photos the further they are from the front.
                const dist = Math.min(1, Math.abs(k - center) / Math.max(1, layout.span - 1));
                return (
                  <button
                    key={k}
                    type="button"
                    tabIndex={-1}
                    data-slot-k={k}
                    aria-label={`Open photo ${mod(k, n) + 1} of ${n}`}
                    className="group absolute left-1/2 top-1/2 overflow-hidden rounded-xl md:rounded-2xl border border-white/10 bg-zinc-900 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] cursor-[inherit]"
                    style={{
                      width: layout.w,
                      height: layout.h,
                      marginLeft: -layout.w / 2,
                      marginTop: -layout.h / 2,
                      transform: `rotateY(${-k * layout.step}deg) translateZ(${-layout.r}px)`,
                      backfaceVisibility: "hidden",
                    }}
                  >
                    <Image
                      src={item.img}
                      alt=""
                      fill
                      draggable={false}
                      sizes={`${Math.round(layout.w * 1.6)}px`}
                      className="object-cover pointer-events-none transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-500 group-hover:opacity-0"
                      style={{ opacity: 0.1 + dist * 0.45 }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls */}
          <div className="mt-4 md:mt-6 flex items-center justify-center gap-4">
            <button
              onClick={() => goBy(-1)}
              className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white transition-all cursor-pointer"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="font-secondary text-xs tracking-widest text-zinc-500 min-w-[4.5rem] text-center tabular-nums">
              {mod(center, n) + 1} / {n}
            </span>
            <button
              onClick={() => goBy(1)}
              className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white transition-all cursor-pointer"
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-16 text-center text-white/50 font-secondary">No images in gallery.</p>
      )}

      {/* Fullscreen viewer. Portalled to <body> so no transformed or smooth-scrolled
          ancestor can offset the fixed overlay. */}
      {lightboxOpen && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          data-lenis-prevent
          className="fixed inset-0 z-[700] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-in fade-in duration-300"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Top bar: counter and close */}
          <div className="absolute top-0 inset-x-0 z-50 flex items-center justify-between gap-3 p-4 md:p-6">
            <span className="font-secondary text-xs md:text-sm tracking-widest text-zinc-400 tabular-nums">
              {lightboxIndex + 1} / {items.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLightboxOpen(false)}
                className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-all cursor-pointer hover:scale-105 duration-200"
                aria-label="Close viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Left Arrow */}
          <button
            onClick={handlePrev}
            className="absolute left-2 md:left-6 z-50 p-3 rounded-full bg-black/50 hover:bg-white/10 border border-white/10 text-white transition-all cursor-pointer hover:scale-105 duration-200"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* The photo at its full resolution, scaled down only as far as needed to fit the
              screen (the original file, not a resized copy). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={lightboxIndex}
            src={items[lightboxIndex].url}
            alt={`Gallery photo ${lightboxIndex + 1} of ${items.length}`}
            onClick={(e) => e.stopPropagation()}
            className="max-w-[94vw] max-h-[82vh] md:max-h-[86vh] w-auto h-auto object-contain rounded-lg shadow-2xl select-none animate-in fade-in zoom-in-95 duration-300"
            draggable={false}
          />

          {/* Right Arrow */}
          <button
            onClick={handleNext}
            className="absolute right-2 md:right-6 z-50 p-3 rounded-full bg-black/50 hover:bg-white/10 border border-white/10 text-white transition-all cursor-pointer hover:scale-105 duration-200"
            aria-label="Next image"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
