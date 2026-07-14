import React, { useRef, useState, useCallback, useEffect } from "react";

const Labels = () => (
  <>
    <span className="absolute left-4 top-4 z-20 inline-flex items-center rounded-pill bg-ink/80 backdrop-blur px-3 py-1 text-xs font-semibold text-white tracking-wide font-display">
      PŘED
    </span>
    <span className="absolute right-4 top-4 z-20 inline-flex items-center rounded-pill bg-blue/90 px-3 py-1 text-xs font-semibold text-white tracking-wide font-display">
      PO
    </span>
  </>
);

/**
 * Before/After comparison.
 *
 * interactive=true  → draggable + keyboard slider (role="slider").
 * interactive=false → non-interactive preview (used inside clickable cards).
 * autoPlay=true     → the divider sweeps on its own (CSS, no interaction needed).
 *                     When interactive too, the first user interaction takes over.
 *
 * The reveal + divider position are driven by the CSS custom property --ba-pos,
 * so a single CSS keyframe animation (ba-sweep) can play it live.
 */
export default function BeforeAfter({
  before,
  after,
  alt = "Před a po",
  startAt = 55,
  className = "",
  interactive = true,
  autoPlay = false,
}) {
  const [pos, setPos] = useState(startAt);
  const [manual, setManual] = useState(!autoPlay);
  const containerRef = useRef(null);
  const dragging = useRef(false);

  const playing = autoPlay && !manual;

  const updateFromEvent = useCallback((clientX) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setPos(next);
  }, []);

  useEffect(() => {
    if (!interactive) return;
    const onMove = (e) => {
      if (!dragging.current) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      updateFromEvent(clientX);
    };
    const onUp = () => (dragging.current = false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchend", onUp);
    };
  }, [updateFromEvent, interactive]);

  const startDrag = (e) => {
    setManual(true);
    dragging.current = true;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    updateFromEvent(clientX);
  };

  const onKeyDown = (e) => {
    let delta = 0;
    if (e.key === "ArrowLeft") delta = -2;
    else if (e.key === "ArrowRight") delta = 2;
    else if (e.key === "Home") { setManual(true); setPos(0); e.preventDefault(); return; }
    else if (e.key === "End") { setManual(true); setPos(100); e.preventDefault(); return; }
    else return;
    e.preventDefault();
    setManual(true);
    setPos((p) => Math.max(0, Math.min(100, p + delta)));
  };

  const interactiveProps = interactive
    ? {
        onMouseDown: startDrag,
        onTouchStart: startDrag,
        onKeyDown,
        role: "slider",
        tabIndex: 0,
        "aria-label": `${alt} — porovnání před a po, posuňte šipkami`,
        "aria-orientation": "horizontal",
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": Math.round(pos),
        "data-testid": "before-after-slider",
      }
    : { "aria-hidden": "true" };

  return (
    <div
      ref={containerRef}
      className={`ba ${playing ? "ba-play" : ""} bg-mist ${
        interactive
          ? "cursor-ew-resize outline-none focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2"
          : "pointer-events-none"
      } ${className}`}
      style={{ "--ba-pos": `${pos}%` }}
      {...interactiveProps}
    >
      <img src={after} alt={interactive ? `${alt} — po` : ""} className="ba-img" draggable={false} />
      <div className="ba-before">
        <img src={before} alt={interactive ? `${alt} — před` : ""} className="ba-img" draggable={false} />
      </div>

      <Labels />

      <div className="ba-line" aria-hidden="true">
        <div className="ba-line-bar" />
        {interactive && (
          <div className="ba-handle">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0099DB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
