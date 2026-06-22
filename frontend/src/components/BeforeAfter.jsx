import React, { useRef, useState, useCallback, useEffect } from "react";

const Labels = () => (
  <>
    <span className="absolute left-4 top-4 z-10 inline-flex items-center rounded-pill bg-ink/80 backdrop-blur px-3 py-1 text-xs font-semibold text-white tracking-wide font-display">
      PŘED
    </span>
    <span className="absolute right-4 top-4 z-10 inline-flex items-center rounded-pill bg-blue/90 px-3 py-1 text-xs font-semibold text-white tracking-wide font-display">
      PO
    </span>
  </>
);

/**
 * Before/After comparison slider.
 *
 * interactive=true (default): draggable + keyboard-operable slider (role="slider").
 * interactive=false: static preview at `startAt` with a fixed divider — used inside
 *   clickable cards (e.g. the gallery grid) so the card click is not hijacked by the
 *   drag handler and we don't nest an interactive slider inside a <button>.
 *
 * Props: before, after, alt, startAt (0..100), className, interactive
 */
export default function BeforeAfter({
  before,
  after,
  alt = "Před a po",
  startAt = 50,
  className = "",
  interactive = true,
}) {
  const [pos, setPos] = useState(startAt);
  const containerRef = useRef(null);
  const dragging = useRef(false);

  const updateFromEvent = useCallback((clientX) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const next = Math.max(0, Math.min(100, (x / rect.width) * 100));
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

  // ----- Static preview (non-interactive) -----
  if (!interactive) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden rounded-[32px] select-none bg-mist pointer-events-none ${className}`}
        aria-hidden="true"
      >
        <img src={after} alt="" className="block w-full h-full object-cover" draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ width: `${startAt}%` }}>
          <img
            src={before}
            alt=""
            className="block w-full h-full object-cover"
            style={{ width: `${(100 / Math.max(startAt, 0.0001)) * 100}%`, maxWidth: "none" }}
            draggable={false}
          />
        </div>
        <Labels />
        <div className="absolute top-0 bottom-0" style={{ left: `calc(${startAt}% - 1px)` }}>
          <div className="w-[2px] h-full bg-white/90 shadow-[0_0_18px_rgba(34,211,238,0.6)]" />
        </div>
      </div>
    );
  }

  // ----- Interactive slider -----
  const start = (e) => {
    dragging.current = true;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    updateFromEvent(clientX);
  };

  const onKeyDown = (e) => {
    let delta = 0;
    if (e.key === "ArrowLeft") delta = -2;
    else if (e.key === "ArrowRight") delta = 2;
    else if (e.key === "Home") { setPos(0); e.preventDefault(); return; }
    else if (e.key === "End") { setPos(100); e.preventDefault(); return; }
    else return;
    e.preventDefault();
    setPos((p) => Math.max(0, Math.min(100, p + delta)));
  };

  return (
    <div
      ref={containerRef}
      data-testid="before-after-slider"
      className={`relative w-full h-full overflow-hidden rounded-[32px] select-none cursor-ew-resize bg-mist outline-none focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 ${className}`}
      onMouseDown={start}
      onTouchStart={start}
      onKeyDown={onKeyDown}
      role="slider"
      tabIndex={0}
      aria-label={`${alt} — porovnání před a po, posuňte šipkami`}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
    >
      <img src={after} alt={`${alt} — po`} className="block w-full h-full object-cover" draggable={false} />
      <div className="absolute inset-0 overflow-hidden" style={{ width: `${pos}%` }} aria-hidden="true">
        <img
          src={before}
          alt={`${alt} — před`}
          className="block w-full h-full object-cover"
          style={{ width: `${(100 / Math.max(pos, 0.0001)) * 100}%`, maxWidth: "none" }}
          draggable={false}
        />
      </div>

      <Labels />

      {/* Handle */}
      <div className="absolute top-0 bottom-0 z-10" style={{ left: `calc(${pos}% - 1px)` }} aria-hidden="true">
        <div className="w-[2px] h-full bg-white/90 shadow-[0_0_18px_rgba(34,211,238,0.6)]" />
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-1/2 w-12 h-12 rounded-full bg-white shadow-water border-2 border-blue flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0099DB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>
      </div>
    </div>
  );
}
