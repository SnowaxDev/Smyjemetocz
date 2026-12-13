import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { keyForPath, getPage, loadPage } from "./pages";
import { applyHead } from "./head";
import { initPage, scope } from "./runtime/motion";
import { initWizard } from "./runtime/wizard";
import { initQuickForm, initStaticFilter, loadPortfolio } from "./runtime/backend";
import { wipeOut } from "./runtime/wipe";

/* Jedna stránka nového designu: obsah <main> 1:1 z finálního návrhu + chování (motion, formuláře, galerie). */
export default function NdPage() {
  const location = useLocation();
  const key = keyForPath(location.pathname);
  const [shown, setShown] = useState(() => getPage(key) || null);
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
  useLayoutEffect(() => { if (shown) applyHead(shown); }, [shown]);

  useEffect(() => {
    const main = mainRef.current;
    if (!shown || !main) return undefined;
    const { hash } = locRef.current;
    const target = hash && main.querySelector(decodeURIComponent(hash).replace(/[^#\w-]/g, ""));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);

    const S = scope();
    const offs = [initPage(main), () => S.dispose()];
    if (shown.key === "poptavka") offs.push(initWizard(main));
    if (shown.key === "kontakt") offs.push(initQuickForm(main));
    if (shown.key === "pred-a-po") { initStaticFilter(main); loadPortfolio(main, S); }
    wipeOut();
    window.dispatchEvent(new Event("resize")); // přepočet progressu a šířky posuvníku pro novou stránku
    return () => offs.forEach((f) => f());
  }, [shown]);

  if (!key) return <Navigate to="/" replace />;
  return <main ref={mainRef} dangerouslySetInnerHTML={{ __html: shown ? shown.html : "" }} />;
}
