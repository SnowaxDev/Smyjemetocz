import React, { useMemo } from "react";

/**
 * Bubble field — water bubbles floating up in hero.
 * Honors prefers-reduced-motion via CSS.
 */
export default function Bubbles({ count = 14 }) {
  const bubbles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const size = 8 + Math.random() * 36;
        return {
          id: i,
          size,
          left: Math.random() * 100,
          delay: Math.random() * 8,
          duration: 12 + Math.random() * 14,
        };
      }),
    [count]
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {bubbles.map((b) => (
        <span
          key={b.id}
          className="bubble"
          style={{
            width: `${b.size}px`,
            height: `${b.size}px`,
            left: `${b.left}%`,
            bottom: `-${b.size}px`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
