/* Registr stránek nového designu. Každá stránka je samostatný JSON (vlastní chunk):
   { route, title, head: [...meta/link/ld+json], css, html } — vygenerováno z finálního návrhu. */
import shellData from "./shell.json";

export const shell = shellData;
export const WA_URL = "https://wa.me/420730588372?text=Dobr%C3%BD%20den%2C%20m%C3%A1m%20z%C3%A1jem%20o%20posudek%20zdarma.";

const ctx = require.context("./pages", false, /\.json$/, "lazy");
export const PAGE_KEYS = ctx
  .keys()
  .filter((k) => k.startsWith("./"))
  .map((k) => k.slice(2, -5));

/** /, /sluzby, /cisteni/trutnov … → klíč stránky (index, sluzby, cisteni-trutnov), jinak null */
export function keyForPath(pathname) {
  const p = (pathname || "/").replace(/\/+$/, "") || "/";
  let key;
  if (p === "/") key = "index";
  else {
    const m = p.match(/^\/cisteni\/([a-z0-9-]+)$/);
    key = m ? "cisteni-" + m[1] : p.slice(1);
  }
  return PAGE_KEYS.includes(key) ? key : null;
}

const cache = {};
const pending = {};
export const getPage = (key) => (key ? cache[key] : undefined);
export function loadPage(key) {
  if (cache[key]) return Promise.resolve(cache[key]);
  if (!pending[key]) {
    pending[key] = ctx("./" + key + ".json").then((m) => {
      cache[key] = { key, ...(m.default || m) };
      return cache[key];
    });
    pending[key].catch(() => { delete pending[key]; });
  }
  return pending[key];
}

/** Hlavní stránky se přednačtou, až bude prohlížeč volný (přechody jsou pak okamžité). */
export function prefetchMain() {
  const run = () => ["index", "sluzby", "pred-a-po", "poptavka", "o-nas", "kontakt"].forEach((k) => loadPage(k).catch(() => {}));
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2500);
}
