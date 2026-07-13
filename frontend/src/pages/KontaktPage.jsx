import React from "react";
import { Phone, Mail, MessageCircle, MapPin, Clock, ArrowRight } from "lucide-react";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Seo from "../components/Seo";
import { CONTACT, waLink } from "../data/content";

const CARDS = [
  {
    icon: Phone, title: "Telefon", value: CONTACT.phone, href: CONTACT.phoneLink, cta: "Zavolat",
    testid: "contact-phone",
  },
  {
    icon: MessageCircle, title: "WhatsApp", value: "Pošlete fotku — odpovíme.", href: waLink(), cta: "Napsat",
    testid: "contact-whatsapp", external: true,
  },
  {
    icon: Mail, title: "E-mail", value: CONTACT.email, href: `mailto:${CONTACT.email}`, cta: "Napsat e-mail",
    testid: "contact-email",
  },
];

export default function KontaktPage() {
  return (
    <>
      <Seo
        title="Kontakt — telefon, WhatsApp, e-mail | smyjemeto.cz"
        description="Ozvěte se nám — nejrychleji přes WhatsApp s fotkou. Telefon i e-mail samozřejmě fungují taky. Dvůr Králové nad Labem a okolí."
        path="/kontakt"
        breadcrumbs={[{ name: "Domů", path: "/" }, { name: "Kontakt", path: "/kontakt" }]}
      />
      <section
        className="relative overflow-hidden"
        style={{ background: "radial-gradient(900px 500px at 90% 0%, rgba(34,211,238,0.2), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
      >
        <Bubbles count={10} />
        <div className="container-x py-20 md:py-24 text-center">
          <BlurFade>
            <span className="inline-block rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">KONTAKT</span>
            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-black text-ink">
              Stačí jedna zpráva — <span className="text-blue">a smyjeme to</span>.
            </h1>
            <p className="mt-5 text-lg text-slateMuted max-w-2xl mx-auto">
              Nejlépe a nejrychleji se nám ozvete přes WhatsApp s fotkou. Telefon a e-mail samozřejmě fungují taky.
            </p>
          </BlurFade>
        </div>
        <WaveDivider fill="#FFFFFF" />
      </section>

      <section data-testid="contact-cards" className="bg-white">
        <div className="container-x py-16 md:py-20 grid md:grid-cols-3 gap-6">
          {CARDS.map((c, i) => (
            <BlurFade key={c.title} delay={i * 0.08}>
              <a
                href={c.href}
                target={c.external ? "_blank" : undefined}
                rel={c.external ? "noreferrer" : undefined}
                data-testid={c.testid}
                className="block rounded-[32px] border border-line p-8 bg-white hover:shadow-water hover:border-blue/30 transition-all h-full"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue text-white shadow-water">
                  <c.icon className="w-6 h-6" />
                </div>
                <h3 className="mt-5 font-display text-2xl font-bold text-ink">{c.title}</h3>
                <p className="mt-2 text-slateMuted">{c.value}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-blue font-display font-semibold">
                  {c.cta} <ArrowRight className="w-4 h-4" />
                </span>
              </a>
            </BlurFade>
          ))}
        </div>
      </section>

      <section data-testid="contact-map" className="bg-mist">
        <div className="container-x py-16 md:py-20 grid lg:grid-cols-2 gap-10 items-stretch">
          <BlurFade>
            <div className="rounded-[40px] bg-white border border-line p-8 h-full">
              <h3 className="font-display text-2xl md:text-3xl font-bold text-ink">Kde nás najdete</h3>
              <ul className="mt-6 space-y-4 text-slateMuted">
                <li className="flex items-start gap-3"><MapPin className="w-5 h-5 text-blue mt-0.5"/> {CONTACT.region}</li>
                <li className="flex items-start gap-3"><Clock className="w-5 h-5 text-blue mt-0.5"/> {CONTACT.hours}</li>
                <li className="flex items-start gap-3"><Mail className="w-5 h-5 text-blue mt-0.5"/> <a href={`mailto:${CONTACT.email}`} className="hover:text-blue">{CONTACT.email}</a></li>
                <li className="flex items-start gap-3"><Phone className="w-5 h-5 text-blue mt-0.5"/> <a href={CONTACT.phoneLink} className="hover:text-blue">{CONTACT.phone}</a></li>
              </ul>
              <div className="mt-6 rounded-2xl bg-mist/60 p-4 text-sm text-slateMuted">
                <p className="font-display font-semibold text-ink">Fakturační údaje</p>
                <p className="mt-1">{CONTACT.ownerName}</p>
                <p>IČO: {CONTACT.ico}</p>
                <p>{CONTACT.address}</p>
              </div>
              <Button to="/poptavka" className="mt-6">
                Posudek zdarma <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </BlurFade>
          <BlurFade delay={0.1}>
            <div className="rounded-[40px] overflow-hidden border border-line bg-white aspect-[4/3] lg:aspect-auto lg:h-full">
              <iframe
                title="Mapa"
                src="https://www.openstreetmap.org/export/embed.html?bbox=15.78%2C50.40%2C15.86%2C50.46&amp;layer=mapnik&amp;marker=50.4366%2C15.8127"
                className="w-full h-full"
                loading="lazy"
              />
            </div>
          </BlurFade>
        </div>
      </section>
    </>
  );
}
