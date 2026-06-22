import React from "react";
import { Link } from "react-router-dom";
import { CONTACT, waLink } from "../data/content";
import { CITIES } from "../data/cities";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";

export default function Footer() {
  return (
    <footer data-testid="footer" className="relative bg-ink text-mist mt-24">
      {/* Top wave */}
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="block w-full h-[60px]" aria-hidden="true">
        <path d="M0,60 C240,0 480,80 720,40 C960,0 1200,80 1440,40 L1440,80 L0,80 Z" fill="#0A1F33" />
      </svg>

      <div className="container-x pt-6 pb-12">
        <div className="grid md:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="flex items-center gap-2 font-display font-extrabold text-white text-xl">
              <span className="inline-flex w-9 h-9 items-center justify-center rounded-full bg-blue">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M12 2c3.5 5 6 8.5 6 12a6 6 0 11-12 0c0-3.5 2.5-7 6-12z"/></svg>
              </span>
              smyje<span className="text-blue">meto</span>.cz
            </Link>
            <p className="mt-4 text-sm text-mist/70 max-w-xs">
              Profesionální vysokotlaké čištění. Jednoduše, transparentně a s posudkem zdarma.
            </p>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-3">Služby</h4>
            <ul className="space-y-2 text-sm text-mist/70">
              <li><Link to="/sluzby" className="hover:text-aqua">Fasády</Link></li>
              <li><Link to="/sluzby" className="hover:text-aqua">Zámková dlažba</Link></li>
              <li><Link to="/sluzby" className="hover:text-aqua">Střechy</Link></li>
              <li><Link to="/sluzby" className="hover:text-aqua">Terasy a dřevo</Link></li>
              <li><Link to="/sluzby" className="hover:text-aqua">Příjezdové cesty</Link></li>
              <li><Link to="/sluzby" className="hover:text-aqua">Ploty a brány</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-3">Kontakt</h4>
            <ul className="space-y-2 text-sm">
              <li><a href={CONTACT.phoneLink} className="inline-flex items-center gap-2 text-mist/80 hover:text-aqua"><Phone className="w-4 h-4"/>{CONTACT.phone}</a></li>
              <li><a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2 text-mist/80 hover:text-aqua"><Mail className="w-4 h-4"/>{CONTACT.email}</a></li>
              <li><a href={waLink()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-mist/80 hover:text-aqua"><MessageCircle className="w-4 h-4"/>WhatsApp</a></li>
              <li className="inline-flex items-start gap-2 text-mist/80"><MapPin className="w-4 h-4 mt-0.5"/>{CONTACT.region}</li>
              <li className="inline-flex items-start gap-2 text-mist/80"><Clock className="w-4 h-4 mt-0.5"/>{CONTACT.hours}</li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-3">Více</h4>
            <ul className="space-y-2 text-sm text-mist/70">
              <li><Link to="/o-nas" className="hover:text-aqua">O nás</Link></li>
              <li><Link to="/pred-a-po" className="hover:text-aqua">Galerie před / po</Link></li>
              <li><Link to="/poptavka" className="hover:text-aqua">Posudek zdarma</Link></li>
              <li><Link to="/gdpr" className="hover:text-aqua">GDPR</Link></li>
              <li><span className="text-mist/50">IČO: {CONTACT.ico}</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10">
          <h4 className="font-display font-bold text-white mb-3 text-sm">Kam jezdíme</h4>
          <div className="flex flex-wrap gap-2">
            {CITIES.map((c) => (
              <Link
                key={c.slug}
                to={`/cisteni/${c.slug}`}
                className="inline-flex items-center rounded-pill bg-white/5 hover:bg-white/10 text-mist/80 hover:text-aqua px-3 py-1.5 text-xs font-display font-semibold transition-colors"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col md:flex-row gap-3 items-start md:items-center justify-between text-xs text-mist/60">
          <span>© {new Date().getFullYear()} smyjemeto.cz — všechna práva vyhrazena.</span>
          <span>Čistota bez starostí — <span className="text-aqua font-semibold">Smyjemeto!</span></span>
        </div>
      </div>
    </footer>
  );
}
