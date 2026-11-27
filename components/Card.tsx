"use client";

import React, { useRef } from "react";
import { CountingNumber } from "./ui/shadcn-io/counting-number";

interface CardProps {
  value?: number;
  suffix?: string;
  label?: string;
}

const Card = ({ value = 20, suffix = "+", label = "Startups" }: CardProps) => {
  const ref = useRef<HTMLDivElement>(null);

  // Feed the cursor position to CSS so the spotlight follows the mouse (no re-renders).
  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - r.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - r.top}px`);
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      className="group relative rounded-2xl p-[0.5px] transition-[translate,box-shadow] duration-300 ease-out motion-safe:hover:-translate-y-1.5 hover:shadow-[0_18px_45px_-12px_rgba(255,255,255,0.25)]"
    >
      {/* Gradient border */}
      <div
        className="absolute inset-0 rounded-2xl"
        style={{
          background:
            "linear-gradient(225.38deg, #FFFFFF 1.29%, rgba(255,255,255,0) 28.3%, #FFFFFF 91.9%)",
        }}
      />

      {/* Card body */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1D1D1D] to-[#0B0B0B] text-white flex flex-col items-center gap-2 px-8 py-12">
        {/* Cursor spotlight (hover only) */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(320px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255,255,255,0.09), transparent 60%)",
          }}
        />

        <div className="relative flex items-center transition-transform duration-500 ease-out motion-safe:group-hover:scale-105">
          {" "}
          <CountingNumber number={value} className="text-6xl font-primary" />
          <p className="text-5xl font-primary">{suffix}</p>
        </div>

        <p className="relative text-xl">{label}</p>
      </div>
    </div>
  );
};

export default Card;
