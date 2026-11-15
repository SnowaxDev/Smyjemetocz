import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Phone, MessageCircle, ClipboardList } from "lucide-react";
import { CONTACT, waLink } from "../data/content";
import { trackEvent } from "../lib/analytics";

/**
 * Sticky lišta na mobilu: Volat | WhatsApp | Poptávka (audit 13. 11. 2026).
 * Telefon i WhatsApp se berou z CONTACT (data/content.js) – nevymýšlet.
 * Na desktopu zůstává plovoucí tlačítko WhatsApp (WhatsAppFab).
 */
export default function MobileContactBar() {
  const { pathname } = useLocation();
  const onPoptavka = pathname === "/poptavka";

  const item = "flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-xs font-display font-semibold";

  return (
    <nav
      aria-label="Rychlý kontakt"
      data-testid="mobile-contact-bar"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-line shadow-water flex"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <a
        href={CONTACT.phoneLink}
        data-testid="mobile-bar-call"
        onClick={() => trackEvent("contact", { method: "phone", location: "mobile_bar" })}
        className={`${item} text-ink`}
      >
        <Phone className="w-5 h-5" aria-hidden="true" />
        Volat
      </a>
      <a
        href={waLink()}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="mobile-bar-whatsapp"
        onClick={() => trackEvent("contact", { method: "whatsapp", location: "mobile_bar" })}
        className={`${item} text-[#128C7E]`}
      >
        <MessageCircle className="w-5 h-5" aria-hidden="true" />
        WhatsApp
      </a>
      <Link
        to="/poptavka"
        data-testid="mobile-bar-poptavka"
        aria-current={onPoptavka ? "page" : undefined}
        className={`${item} bg-blue text-white`}
      >
        <ClipboardList className="w-5 h-5" aria-hidden="true" />
        Poptávka
      </Link>
    </nav>
  );
}
