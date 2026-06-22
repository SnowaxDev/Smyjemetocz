import React, { useEffect, useState } from "react";

const KEY = "smyjemeto_cookie_consent";

export default function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const v = localStorage.getItem(KEY);
    if (!v) setOpen(true);
  }, []);

  const decide = (val) => {
    localStorage.setItem(KEY, val);
    // Apply the consent decision to analytics (PostHog) immediately.
    try {
      const ph = window.posthog;
      if (ph) {
        if (val === "accepted") {
          ph.opt_in_capturing?.();
          ph.startSessionRecording?.();
        } else {
          ph.opt_out_capturing?.();
        }
      }
    } catch (e) { /* analytics is best-effort */ }
    setOpen(false);
  };

  if (!open) return null;
  return (
    <div
      data-testid="cookie-banner"
      className="fixed bottom-4 left-4 right-4 md:left-8 md:right-auto md:max-w-md z-[60] rounded-[28px] bg-white border border-line shadow-water p-5"
    >
      <h3 className="font-display font-bold text-ink">Cookies a soukromí</h3>
      <p className="text-sm text-slateMuted mt-2">
        Používáme nezbytné cookies pro fungování webu. Případnou anonymní analytiku spustíme jen s vaším souhlasem.
        Detaily najdete v <a href="/gdpr" className="text-blue underline">GDPR</a>.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          data-testid="cookie-accept"
          onClick={() => decide("accepted")}
          className="inline-flex items-center justify-center rounded-pill bg-blue text-white px-5 py-2.5 text-sm font-display font-semibold shadow-water hover:bg-ink transition-colors"
        >
          Souhlasím
        </button>
        <button
          data-testid="cookie-reject"
          onClick={() => decide("rejected")}
          className="inline-flex items-center justify-center rounded-pill bg-mist text-ink px-5 py-2.5 text-sm font-display font-semibold hover:bg-line transition-colors"
        >
          Jen nezbytné
        </button>
      </div>
    </div>
  );
}
