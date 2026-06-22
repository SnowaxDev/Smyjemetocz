import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Production canonical origin. Used for <link rel="canonical"> and og:url so that
// previews/canonicals always point at the real domain, not the preview/localhost host.
export const SITE_ORIGIN = "https://smyjemeto.cz";

// Default share image (absolute URL so social crawlers can fetch it).
const DEFAULT_OG_IMAGE =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80&auto=format&fit=crop";

function upsertMeta(attr, key, content) {
  if (content == null || content === "") return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Per-page document head manager (title, description, canonical, Open Graph, Twitter).
 * Zero-dependency — works in a CRA SPA and is read by JS-rendering crawlers (Googlebot).
 */
export default function Seo({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  type = "website",
  noindex = false,
}) {
  const { pathname } = useLocation();
  const url = SITE_ORIGIN + (path || pathname);

  useEffect(() => {
    if (title) document.title = title;
    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", noindex ? "noindex,nofollow" : "index,follow");
    upsertLink("canonical", url);

    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:image", image);
    upsertMeta("property", "og:site_name", "smyjemeto.cz");
    upsertMeta("property", "og:locale", "cs_CZ");

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", image);
  }, [title, description, url, image, type, noindex]);

  return null;
}
