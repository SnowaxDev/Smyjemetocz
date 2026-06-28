/**
 * Google Analytics 4 with Consent Mode v2 (GDPR-friendly) + Google Search
 * Console verification.
 *
 * Everything is gated on REACT_APP_GA_ID — without it every function is a no-op,
 * so the site ships analytics-free until you set the env var on Vercel.
 *
 * Consent flow:
 *   - On load: gtag loads with consent DEFAULT = denied (cookieless).
 *   - Cookie banner "Souhlasím" -> grantAnalyticsConsent() -> analytics_storage granted.
 *   - Cookie banner "Jen nezbytné" -> denyAnalyticsConsent().
 */
const GA_ID = process.env.REACT_APP_GA_ID;
const GSC_TOKEN = process.env.REACT_APP_GSC_VERIFICATION;
const CONSENT_KEY = "smyjemeto_cookie_consent";

let initialized = false;

function gtag() {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

/** Inject the Google Search Console verification <meta> if a token is configured. */
export function injectSearchConsoleVerification() {
  if (!GSC_TOKEN) return;
  if (document.querySelector('meta[name="google-site-verification"]')) return;
  const m = document.createElement("meta");
  m.setAttribute("name", "google-site-verification");
  m.setAttribute("content", GSC_TOKEN);
  document.head.appendChild(m);
}

/** Load GA4 once, with consent denied by default (Consent Mode v2). */
export function initAnalytics() {
  injectSearchConsoleVerification();
  if (!GA_ID || initialized) return;
  initialized = true;

  window.gtag = window.gtag || gtag;

  // Consent Mode v2 — deny everything until the visitor opts in.
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    wait_for_update: 500,
  });

  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);

  gtag("js", new Date());
  // We send page_view ourselves on every route change (SPA).
  gtag("config", GA_ID, { send_page_view: false });

  try {
    if (localStorage.getItem(CONSENT_KEY) === "accepted") grantAnalyticsConsent();
  } catch (e) {
    /* ignore */
  }
}

export function grantAnalyticsConsent() {
  if (!GA_ID || !window.gtag) return;
  window.gtag("consent", "update", { analytics_storage: "granted" });
}

export function denyAnalyticsConsent() {
  if (!GA_ID || !window.gtag) return;
  window.gtag("consent", "update", { analytics_storage: "denied" });
}

export function trackPageview(path) {
  if (!GA_ID || !window.gtag) return;
  window.gtag("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}
