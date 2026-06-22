import React from "react";

/**
 * SVG wave divider — used between sections.
 * Props: flip (boolean), fill (color), height (px), className
 */
export default function WaveDivider({ flip = false, fill = "#FFFFFF", height = 80, className = "" }) {
  return (
    <div
      className={`w-full leading-none ${className}`}
      style={{ transform: flip ? "rotate(180deg)" : "none" }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        style={{ width: "100%", height: `${height}px`, display: "block" }}
      >
        <path
          d="M0,40 C240,100 480,0 720,40 C960,80 1200,40 1440,60 L1440,120 L0,120 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}
