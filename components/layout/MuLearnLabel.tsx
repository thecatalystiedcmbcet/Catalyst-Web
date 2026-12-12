import React from "react";

/** "µLearn" nav label, rendered in white to match the other nav links. */
export default function MuLearnLabel({ text = "µLearn" }: { text?: string }) {
  return <span className="text-white">{text}</span>;
}
