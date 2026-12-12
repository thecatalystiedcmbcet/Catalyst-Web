import { Skeleton } from "@/components/ui/skeleton";

// Mirrors the gallery layout: title header, intro text, then a curved row of photos
// (centre photo flat, neighbours angled inwards) and the prev / counter / next controls.
const PANELS = [
  { angle: -40, show: "hidden md:block" },
  { angle: -20, show: "block" },
  { angle: 0, show: "block" },
  { angle: 20, show: "block" },
  { angle: 40, show: "hidden md:block" },
];

export default function Loading() {
  return (
    <div className="mb-5 w-full pb-20 overflow-x-hidden">
      {/* Title header */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-28 md:pt-40">
        <Skeleton className="w-full h-24 md:h-32 bg-white/5" />
      </div>

      {/* Intro */}
      <div className="max-w-3xl mx-auto px-6 mt-4 md:mt-6 flex flex-col items-center gap-3">
        <Skeleton className="h-6 md:h-8 w-4/5 md:w-3/5 bg-white/5" />
        <Skeleton className="h-6 md:h-8 w-3/5 md:w-2/5 bg-white/5" />
        <Skeleton className="mt-2 h-3 md:h-4 w-11/12 md:w-4/5 bg-white/5" />
      </div>

      {/* Curved photo row */}
      <div
        className="mt-6 md:mt-8 flex items-center justify-center gap-3 md:gap-5 h-[min(78vw,420px)] md:h-[440px]"
        style={{
          perspective: "900px",
          maskImage: "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)",
        }}
      >
        {PANELS.map(({ angle, show }) => (
          <Skeleton
            key={angle}
            className={`${show} shrink-0 w-[58vw] max-w-[260px] md:w-[20vw] md:max-w-[300px] aspect-[5/6] rounded-xl md:rounded-2xl bg-white/5`}
            style={{ transform: `rotateY(${-angle}deg)` }}
          />
        ))}
      </div>

      {/* Controls */}
      <div className="mt-4 md:mt-6 flex items-center justify-center gap-4">
        <Skeleton className="h-11 w-11 rounded-full bg-white/5" />
        <Skeleton className="h-3 w-12 bg-white/5" />
        <Skeleton className="h-11 w-11 rounded-full bg-white/5" />
      </div>
    </div>
  );
}
