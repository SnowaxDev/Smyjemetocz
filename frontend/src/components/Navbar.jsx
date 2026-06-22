import React, { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, Phone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CONTACT } from "../data/content";

const NAV = [
  { to: "/", label: "Domů" },
  { to: "/sluzby", label: "Služby" },
  { to: "/pred-a-po", label: "Před / Po" },
  { to: "/o-nas", label: "O nás" },
  { to: "/kontakt", label: "Kontakt" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <header
      data-testid="navbar"
      className={`fixed top-0 left-0 right-0 z-40 transition-all ${
        scrolled
          ? "bg-white/85 backdrop-blur border-b border-line shadow-soft"
          : "bg-transparent"
      }`}
    >
      <div className="container-x flex items-center justify-between h-[72px]">
        <Link to="/" data-testid="nav-logo" className="flex items-center gap-2 font-display font-extrabold text-ink text-xl">
          <span className="relative inline-flex w-9 h-9 items-center justify-center rounded-full bg-blue shadow-water">
            <span className="absolute inset-0 rounded-full bg-aqua opacity-30 animate-ping" />
            <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M12 2c3.5 5 6 8.5 6 12a6 6 0 11-12 0c0-3.5 2.5-7 6-12z"/></svg>
          </span>
          <span>smyje<span className="text-blue">meto</span>.cz</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              data-testid={`nav-${it.to.replace("/", "") || "home"}`}
              end={it.to === "/"}
              className={({ isActive }) =>
                `px-4 py-2 rounded-pill text-sm font-medium transition-colors ${
                  isActive ? "bg-mist text-ink" : "text-slateMuted hover:text-ink hover:bg-mist/60"
                }`
              }
            >
              {it.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={CONTACT.phoneLink}
            data-testid="nav-phone"
            className="hidden lg:inline-flex items-center gap-2 text-sm text-ink font-display font-semibold hover:text-blue transition-colors"
          >
            <Phone className="w-4 h-4" />
            {CONTACT.phone}
          </a>
          <Link
            to="/poptavka"
            data-testid="nav-cta"
            className="hidden sm:inline-flex items-center rounded-pill bg-blue text-white px-5 py-2.5 text-sm font-display font-semibold shadow-water hover:bg-ink transition-colors"
          >
            Posudek zdarma
          </Link>
          <button
            data-testid="nav-mobile-toggle"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full bg-mist text-ink"
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden overflow-hidden bg-white border-t border-line"
            data-testid="mobile-menu"
          >
            <div className="container-x py-4 flex flex-col gap-1">
              {NAV.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.to === "/"}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-2xl text-base font-medium ${
                      isActive ? "bg-mist text-ink" : "text-slateMuted hover:bg-mist/60"
                    }`
                  }
                >
                  {it.label}
                </NavLink>
              ))}
              <Link
                to="/poptavka"
                className="mt-2 inline-flex items-center justify-center rounded-pill bg-blue text-white px-5 py-3 font-display font-semibold shadow-water"
              >
                Posudek zdarma
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
