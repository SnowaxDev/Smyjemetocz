import React from "react";
import { waLink } from "../data/content";
import { MessageCircle } from "lucide-react";
import { trackEvent } from "../lib/analytics";

export default function WhatsAppFab() {
  return (
    <a
      data-testid="whatsapp-fab"
      href={waLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Napsat na WhatsApp"
      onClick={() => trackEvent("contact", { method: "whatsapp" })}
      // Na mobilu je WhatsApp ve spodní liště (MobileContactBar)
      className="hidden md:block fixed md:bottom-7 md:right-7 z-50 group"
    >
      <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 animate-ping" />
      <span className="relative inline-flex items-center gap-2 rounded-pill bg-[#25D366] text-white px-4 py-3 md:px-5 md:py-4 shadow-water transition-transform group-hover:-translate-y-0.5">
        <MessageCircle className="w-5 h-5" strokeWidth={2.2} />
        <span className="hidden sm:inline font-display font-semibold text-sm">WhatsApp</span>
      </span>
    </a>
  );
}
