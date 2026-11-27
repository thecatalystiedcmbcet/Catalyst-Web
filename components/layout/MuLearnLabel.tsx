import React from "react";

/** "µLearn" nav label in glossy blue (µLearn brand blue, brightened for dark bg). */
export default function MuLearnLabel({ text = "µLearn" }: { text?: string }) {
  return (
    <span
      className="bg-clip-text text-transparent"
      style={{
        // Light highlight on top fading into deeper blue = glossy look.
        backgroundImage: "linear-gradient(180deg, #bfdbfe 0%, #60a5fa 45%, #2563eb 55%, #3b82f6 100%)",
        WebkitBackgroundClip: "text",
      }}
    >
      {text}
    </span>
  );
}
