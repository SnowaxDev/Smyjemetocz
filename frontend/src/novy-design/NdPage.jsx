import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { keyForPath, getPage, loadPage } from "./pages";
import { applyHead } from "./head";
import { initPage, scope } from "./runtime/motion";
import { initWizard } from "./runtime/wizard";
import { initQuickForm, initStaticFilter, loadPortfolio } from "./runtime/backend";
import { wipeOut } from "./runtime/wipe";
import notFoundData from "./notfound.json";

/* Stránka 404 — stejné značkování jako build/404.html (scripts/prerender.js), aby hydratace seděla 1:1. */
const NOT_FOUND = { key: "404", ...notFoundData };

/* Jedna stránka nového designu: obsah <main> 1:1 z finálního návrhu + chování (motion, formuláře, galerie). */
export default function NdPage() {
  const location = useLocation();
  const key = keyForPath(location.pathname);
  const [shown, setShown] = useState(() => getPage(key) || null);
  const current = key ? shown : NOT_FOUND; // neznámá adresa → stránka 404 (žádné přesměrování na úvod)
  const mainRef = useRef(null);
  const locRef = useRef(location);
  locRef.current = location;

  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    const ready = getPage(key);
    if (ready) setShown(ready);
    else loadPage(key).then((p) => { if (alive) setShown(p); }).catch(() => { if (alive) window.location.reload(); });
    return () => { alive = false; };
  }, [key]);

  // hlavička + CSS stránky ještě před vykreslením (bez probliknutí nestylovaného obsahu)
  useLayoutEffect(() => { if (current) applyHead(current); }, [current]);

  useEffect(() => {
    const main = mainRef.current;
    if (!current || !main) return undefined;
    const { hash } = locRef.current;
    const target = hash && main.querySelector(decodeURIComponent(hash).replace(/[^#\w-]/g, ""));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);

    const S = scope();
    const offs = [initPage(main), () => S.dispose()];
    if (current.key === "poptavka") offs.push(initWizard(main));
    if (current.key === "kontakt") offs.push(initQuickForm(main));
    if (current.key === "pred-a-po") { initStaticFilter(main); loadPortfolio(main, S); }
    wipeOut();
    window.dispatchEvent(new Event("resize")); // přepočet progressu a šířky posuvníku pro novou stránku
    return () => offs.forEach((f) => f());
  }, [current]);

  return <main ref={mainRef} dangerouslySetInnerHTML={{ __html: current ? current.html : "" }} />;
}
