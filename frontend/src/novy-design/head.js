/* Hlavička stránky: title, meta, canonical, JSON-LD a CSS konkrétní stránky.
   Prvky nesou data-nd-head, takže se při přechodu na jinou stránku vymění (i ty z předrenderovaného HTML). */
export function applyHead(page) {
  if (!page) return;
  if (page.title) document.title = page.title;
  const head = document.head;
  head.querySelectorAll("[data-nd-head]").forEach((el) => el.remove());

  for (const it of page.head || []) {
    const a = it.attrs || {};
    if (it.tag === "meta") {
      const k = a.name ? "name" : a.property ? "property" : null;
      if (k) head.querySelectorAll(`meta[${k}="${a[k]}"]`).forEach((el) => el.remove());
    } else if (it.tag === "link" && a.rel === "canonical") {
      head.querySelectorAll('link[rel="canonical"]').forEach((el) => el.remove());
    }
    const el = document.createElement(it.tag);
    Object.entries(a).forEach(([n, v]) => el.setAttribute(n, v));
    if (it.text) el.textContent = it.text;
    el.setAttribute("data-nd-head", "");
    head.appendChild(el);
  }

  const st = document.createElement("style");
  st.setAttribute("data-nd-head", "");
  st.textContent = page.css || "";
  head.appendChild(st);
}
