import React, { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import "./css/base.css";
import "./css/motion.css";
import "./runtime.css";
import { shell, WA_URL, keyForPath, loadPage, prefetchMain } from "./pages";
import { initShell } from "./runtime/motion";
import { previewBar } from "./runtime/backend";
import { wipeIn } from "./runtime/wipe";

/* Rámec nového designu: lišta, navigace, patička a plovoucí WhatsApp.
   Značkování je 1:1 z finálního návrhu (src/novy-design/shell.json); struktura je plochá jako v originále
   (#root > .topbar, header.nav, main, footer, a.wa-float), aby fungovalo sticky menu i CSS selektory. */
export default function NdLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const offShell = initShell();
    const offBar = previewBar();
    prefetchMain();
    return () => { offShell(); offBar(); };
  }, []);

  // Interní odkazy (obyčejné <a href="/…"> ze značkování) → přechod v SPA s vodní clonou
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      const url = new URL(href, window.location.origin);
      if (!keyForPath(url.pathname)) return; // /admin apod. — běžná navigace
      if (url.pathname === window.location.pathname) {
        if (url.hash) return; // kotva na stejné stránce — nechat prohlížeč
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      e.preventDefault();
      wipeIn(e.clientX, e.clientY, () => navigate(url.pathname + url.hash));
    };
    // přednačtení stránky při najetí na odkaz (města apod.)
    const onOver = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="/"]');
      if (!a) return;
      const key = keyForPath(new URL(a.getAttribute("href"), window.location.origin).pathname);
      if (key) loadPage(key).catch(() => {});
    };
    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", onOver, { passive: true });
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("pointerover", onOver); };
  }, [navigate]);

  // Mobilní menu (hamburger): otevřít/zavřít, zavřít po výběru, klávesou Esc a kliknutím mimo
  useEffect(() => {
    const nav = document.querySelector("header.nav");
    const btn = nav && nav.querySelector(".nav-burger");
    if (!btn) return undefined;
    const set = (open) => {
      nav.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Zavřít menu" : "Otevřít menu");
    };
    const onDoc = (e) => {
      if (e.target.closest(".nav-burger")) { set(!nav.classList.contains("is-open")); return; }
      if (!nav.classList.contains("is-open")) return;
      if (e.target.closest(".nav-mob a") || !e.target.closest("header.nav")) set(false);
    };
    const onKey = (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) { set(false); btn.focus(); } };
    const mq = window.matchMedia("(min-width:1024px)");
    const onMq = () => { if (mq.matches) set(false); };
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    mq.addEventListener ? mq.addEventListener("change", onMq) : mq.addListener(onMq);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener ? mq.removeEventListener("change", onMq) : mq.removeListener(onMq);
    };
  }, []);

  // Aktivní položka menu
  useEffect(() => {
    const nav = document.querySelector("header.nav");
    if (nav && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      const b = nav.querySelector(".nav-burger");
      if (b) { b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-label", "Otevřít menu"); }
    }
    document.querySelectorAll(".nav-links a, .nav-mob-links a").forEach((a) => {
      if (a.getAttribute("href") === pathname) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }, [pathname]);

  return (
    <>
      <div className="topbar" dangerouslySetInnerHTML={{ __html: shell.topbar }} />
      <header className="nav" dangerouslySetInnerHTML={{ __html: shell.header }} />
      <Outlet />
      <footer className="footer" dangerouslySetInnerHTML={{ __html: shell.footer }} />
      <a className="wa-float" href={WA_URL} aria-label="Napsat na WhatsApp" dangerouslySetInnerHTML={{ __html: shell.wa }} />
    </>
  );
}
