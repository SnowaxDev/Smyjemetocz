import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Phone, Check } from "lucide-react";
import Bubbles from "../components/Bubbles";
import WaveDivider from "../components/WaveDivider";
import BeforeAfter from "../components/BeforeAfter";
import BlurFade from "../components/BlurFade";
import NumberTicker from "../components/NumberTicker";
import Button from "../components/Button";
import Img from "../components/Img";
import Seo, { SITE_ORIGIN } from "../components/Seo";
import { SERVICES, FAQ, VALUES, HOW, CONTACT, waLink } from "../data/content";
import { CITIES } from "../data/cities";
import usePortfolio from "../hooks/usePortfolio";
import * as Icons from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../components/ui/accordion";

const Lucide = ({ name, ...props }) => {
  const Icon = Icons[name] || Icons.Sparkles;
  return <Icon {...props} />;
};

const hasRealPhone = CONTACT.phone && !CONTACT.phone.includes("X");

const JSONLD = [
  {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": SITE_ORIGIN + "/#business",
    name: "smyjemeto.cz",
    description:
      "Profesionální vysokotlaké čištění fasád, zámkové dlažby, střech, teras a příjezdových cest. Dvůr Králové nad Labem a okolí.",
    url: SITE_ORIGIN,
    image: SITE_ORIGIN + "/favicon.svg",
    logo: SITE_ORIGIN + "/favicon.svg",
    email: CONTACT.email,
    ...(hasRealPhone ? { telephone: CONTACT.phone } : {}),
    legalName: CONTACT.ownerName,
    identifier: { "@type": "PropertyValue", propertyID: "ICO", value: CONTACT.ico },
    address: {
      "@type": "PostalAddress",
      streetAddress: CONTACT.street,
      postalCode: CONTACT.zip,
      addressLocality: "Dvůr Králové nad Labem",
      addressRegion: "Královéhradecký kraj",
      addressCountry: "CZ",
    },
    geo: { "@type": "GeoCoordinates", latitude: 50.4366, longitude: 15.8127 },
    areaServed: CITIES.map((c) => ({ "@type": "City", name: c.name })),
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "18:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "09:00", closes: "14:00" },
    ],
    priceRange: "$$",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Vysokotlaké čištění",
      itemListElement: SERVICES.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.title },
      })),
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
];

export default function HomePage() {
  const { latest, afterByCategory } = usePortfolio();
  return (
    <>
      <Seo
        title="smyjemeto.cz — vysokotlaké čištění fasád, dlažby a střech | Dvůr Králové n. L."
        description="Profesionální vysokotlaké čištění fasád, zámkové dlažby, střech, teras a cest. Dvůr Králové nad Labem a okolí. Posudek zdarma, transparentní cena."
        path="/"
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSONLD) }} />

      {/* ============== HERO ============== */}
      <section
        data-testid="hero-section"
        className="relative overflow-hidden"
        style={{
          background:
            "radial-gradient(1200px 700px at 80% -10%, rgba(34,211,238,0.20), transparent 60%), radial-gradient(900px 500px at 10% 30%, rgba(0,153,219,0.18), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)",
        }}
      >
        <Bubbles count={18} />
        <div className="container-x relative grid lg:grid-cols-12 gap-12 pt-16 pb-28 md:pt-24 md:pb-40">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <BlurFade>
              <span className="inline-flex items-center gap-2 self-start rounded-pill bg-white/80 backdrop-blur border border-line px-4 py-1.5 text-xs font-semibold text-blue font-display">
                <Sparkles className="w-3.5 h-3.5" />
                Vysokotlaké čištění · Dvůr Králové n. L.
              </span>
            </BlurFade>
            <BlurFade delay={0.1}>
              <h1 className="mt-5 font-display text-5xl sm:text-6xl lg:text-7xl font-black text-ink leading-[0.95]">
                Čistota bez starostí —
                <span className="block text-blue">smyjeme to za vás.</span>
              </h1>
            </BlurFade>
            <BlurFade delay={0.2}>
              <p className="mt-6 text-lg md:text-xl text-slateMuted max-w-xl">
                Fasády, dlažba, střechy, terasy — vrátíme jim čistotu jako z prvního dne. Posudek zdarma, transparentní cena, žádné chemické bomby.
              </p>
            </BlurFade>
            <BlurFade delay={0.3}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button to="/poptavka" size="lg" glow data-testid="hero-cta-primary">
                  Bezplatný posudek
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
                </Button>
                <Button href={CONTACT.phoneLink} variant="secondary" size="lg" data-testid="hero-cta-phone">
                  <Phone className="w-5 h-5" />
                  {CONTACT.phone}
                </Button>
              </div>
            </BlurFade>

            <BlurFade delay={0.4}>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-slateMuted">
                <span className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue"/>Posudek zdarma</span>
                <span className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue"/>Transparentní cena</span>
                <span className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue"/>Šetrné k povrchu</span>
              </div>
            </BlurFade>
          </div>

          {/* Hero visual */}
          <div className="lg:col-span-5 relative">
            <BlurFade delay={0.2} y={32}>
              <div className="relative aspect-[4/5] rounded-[40px] overflow-hidden shadow-water bg-mist">
                {/* Reálná zakázka z portfolia, pokud existuje; jinak ilustrační foto. */}
                <img
                  src={latest ? latest.after : "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80&auto=format&fit=crop"}
                  alt={latest ? `Skutečná zakázka — ${latest.title}` : "Čistá fasáda po vysokotlakém čištění"}
                  width="1200"
                  height="1500"
                  fetchpriority="high"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                {/* Water spray rays */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 500" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="ray" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.0"/>
                      <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.7"/>
                      <stop offset="100%" stopColor="#0099DB" stopOpacity="0.0"/>
                    </linearGradient>
                  </defs>
                  {[0,1,2,3,4].map(i => (
                    <line key={i}
                      x1={50 + i*12} y1={500}
                      x2={120 + i*18} y2={0}
                      stroke="url(#ray)" strokeWidth="2" strokeLinecap="round"
                      style={{ animation: `spray-pulse 2.2s ${i*0.18}s infinite ease-in-out` }}
                    />
                  ))}
                </svg>

                {/* Floating trust card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 }}
                  className="absolute left-3 bottom-3 md:left-6 md:bottom-6 bg-white rounded-[24px] p-4 shadow-soft border border-line max-w-[230px]"
                >
                  <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-blue/10 text-blue">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <p className="text-sm font-display font-bold text-ink mt-2">Posudek zdarma</p>
                  <p className="text-xs text-slateMuted mt-0.5">Pošlete fotku — ozveme se obvykle do 24 hodin.</p>
                </motion.div>
              </div>
            </BlurFade>
          </div>
        </div>

        <WaveDivider fill="#FFFFFF" />
      </section>

      {/* ============== METRICS / STATS ============== */}
      {/* Truthful claims only — swap for real numbers (zákazníci, m²) once available. */}
      <section className="bg-white">
        <div className="container-x py-10 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { v: 0, s: " Kč", label: "posudek zdarma" },
            { v: 24, s: " h", label: "obvyklá doba odezvy" },
            { v: 6, s: "", label: "povrchů, které čistíme" },
            { v: 100, s: " %", label: "úklid po nás v ceně" },
          ].map((m, i) => (
            <BlurFade key={i} delay={i * 0.08}>
              <div className="rounded-[24px] bg-mist border border-line p-6 text-center">
                <div className="font-display text-3xl md:text-4xl font-black text-blue">
                  <NumberTicker value={m.v} />{m.s}
                </div>
                <p className="text-xs md:text-sm text-slateMuted mt-1">{m.label}</p>
              </div>
            </BlurFade>
          ))}
        </div>
      </section>

      {/* ============== BEFORE / AFTER TEASER ============== */}
      {/* Reálná zakázka z portfolia, pokud existuje; jinak poctivě označená ilustrace. */}
      <section data-testid="homepage-before-after" className="bg-white">
        <div className="container-x py-20 md:py-28">
          <div className="max-w-2xl">
            <BlurFade>
              <span className="text-sm font-display font-semibold text-blue">PROMĚNA</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Posuňte a uvidíte rozdíl.</h2>
              <p className="text-slateMuted text-lg mt-4">
                {latest
                  ? "Žádné kouzlo — jen tlaková voda a řemeslo. Skutečná zakázka z naší galerie."
                  : "Žádné kouzlo — jen tlaková voda a řemeslo. Níže ilustrační ukázka; reálné zakázky přibývají v galerii Před / Po."}
              </p>
            </BlurFade>
          </div>
          <BlurFade delay={0.15}>
            <div className="mt-10 aspect-[16/10] md:aspect-[2/1] relative">
              <BeforeAfter
                before={latest ? latest.before : "https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=1600&q=80&auto=format"}
                after={latest ? latest.after : "https://images.unsplash.com/photo-1582493073538-9908935b6c41?w=1600&q=80&auto=format"}
                alt={latest ? latest.title : "Ilustrační ukázka proměny"}
                className="rounded-[32px]"
              />
              {!latest && (
                <span className="absolute left-4 bottom-4 z-30 inline-flex items-center rounded-pill bg-white/90 backdrop-blur px-3 py-1 text-xs font-display font-semibold text-slateMuted shadow-soft">
                  Ilustrační ukázka
                </span>
              )}
            </div>
          </BlurFade>
          {latest && (
            <BlurFade delay={0.2}>
              <div className="mt-4 flex items-center justify-between flex-wrap gap-3">
                <p className="text-sm text-slateMuted">{latest.title}{latest.location ? ` · ${latest.location}` : ""}</p>
                <Link to="/pred-a-po" data-testid="before-after-see-all" className="inline-flex items-center gap-1 text-blue font-display font-semibold text-sm hover:gap-2 transition-all">
                  Celá galerie <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </BlurFade>
          )}
        </div>
      </section>

      {/* ============== CO ČISTÍME ============== */}
      <section data-testid="homepage-services" className="relative bg-mist">
        <WaveDivider fill="#FFFFFF" flip />
        <div className="container-x py-20 md:py-28">
          <div className="flex items-end justify-between flex-wrap gap-6">
            <BlurFade>
              <div className="max-w-xl">
                <span className="text-sm font-display font-semibold text-blue">CO ČISTÍME</span>
                <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Šest věcí, které vám zase rozzáříme.</h2>
              </div>
            </BlurFade>
            <Link
              to="/sluzby"
              data-testid="services-see-all"
              className="hidden md:inline-flex items-center gap-2 text-blue font-display font-semibold hover:gap-3 transition-all"
            >
              Všechny služby <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((s, i) => (
              <BlurFade key={s.slug} delay={i * 0.05}>
                <Link
                  to={`/sluzby#${s.slug}`}
                  data-testid={`service-card-${s.slug}`}
                  className="group block rounded-[32px] bg-white border border-line overflow-hidden hover:shadow-water transition-all hover:-translate-y-1"
                >
                  <div className="aspect-[16/10] overflow-hidden">
                    {/* Reálná foto z portfolia dané kategorie, pokud existuje; jinak ilustrační. */}
                    <Img src={afterByCategory(s.slug) || s.image} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  </div>
                  <div className="p-6">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue/10 text-blue mb-3">
                      <Lucide name={s.icon} className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-ink">{s.title}</h3>
                    <p className="text-slateMuted text-sm mt-2">{s.short}</p>
                    <span className="inline-flex items-center gap-1 mt-4 text-blue font-display font-semibold text-sm group-hover:gap-2 transition-all">
                      Více <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              </BlurFade>
            ))}
          </div>
        </div>
        <WaveDivider fill="#FFFFFF" />
      </section>

      {/* ============== PROČ MY ============== */}
      <section data-testid="homepage-why-us" className="bg-white">
        <div className="container-x py-20 md:py-28">
          <BlurFade>
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-sm font-display font-semibold text-blue">PROČ MY</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Proč si vybrat smyjemeto.cz.</h2>
              <p className="text-slateMuted text-lg mt-4">Konkurence je drahá a komplikovaná. My ne. Začínáme u toho, co by mělo být samozřejmostí.</p>
            </div>
          </BlurFade>
          <div className="mt-14 grid md:grid-cols-3 gap-6">
            {VALUES.map((v, i) => (
              <BlurFade key={i} delay={i * 0.08}>
                <div className="rounded-[32px] border border-line p-8 h-full hover:border-blue transition-colors">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue text-white shadow-water">
                    <Lucide name={v.icon} className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-ink mt-5">{v.title}</h3>
                  <p className="text-slateMuted mt-3">{v.desc}</p>
                </div>
              </BlurFade>
            ))}
          </div>
        </div>
      </section>

      {/* ============== JAK TO FUNGUJE ============== */}
      <section data-testid="homepage-how-it-works" className="relative bg-mist">
        <WaveDivider fill="#FFFFFF" flip />
        <div className="container-x py-20 md:py-28">
          <BlurFade>
            <div className="max-w-2xl">
              <span className="text-sm font-display font-semibold text-blue">JAK TO FUNGUJE</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Tři kroky. Bez stresu.</h2>
            </div>
          </BlurFade>
          <div className="mt-14 grid md:grid-cols-3 gap-6">
            {HOW.map((step, i) => (
              <BlurFade key={i} delay={i * 0.1}>
                <div className="relative rounded-[32px] bg-white border border-line p-8 h-full">
                  <span className="absolute -top-6 -right-2 font-display font-black text-7xl text-blue/10 select-none">
                    {step.n}
                  </span>
                  <div className="font-display font-black text-blue text-2xl">{step.n}</div>
                  <h3 className="font-display text-2xl font-bold text-ink mt-3">{step.title}</h3>
                  <p className="text-slateMuted mt-3">{step.desc}</p>
                </div>
              </BlurFade>
            ))}
          </div>
        </div>
        <WaveDivider fill="#FFFFFF" />
      </section>

      {/* ============== CTA BAND ============== */}
      <section data-testid="homepage-cta-band" className="relative bg-white">
        <div className="container-x py-12">
          <div className="relative overflow-hidden rounded-[40px] p-10 md:p-16"
               style={{ background: "linear-gradient(135deg,#0099DB 0%, #22D3EE 100%)" }}>
            <Bubbles count={10} />
            <div className="relative grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h2 className="font-display text-4xl md:text-5xl font-black text-white">
                  Pošlete fotku — řekneme cenu.
                </h2>
                <p className="text-white/90 mt-4 text-lg max-w-md">
                  Posudek je zdarma a nezávazný. Do 24 hodin víte, kolik to bude stát a kdy přijedeme.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 md:justify-end">
                <Button to="/poptavka" variant="light" size="lg" data-testid="cta-band-primary">
                  Chci posudek zdarma <ArrowRight className="w-5 h-5" />
                </Button>
                <Button href={waLink()} target="_blank" rel="noreferrer" variant="whatsapp" size="lg" data-testid="cta-band-whatsapp">
                  WhatsApp
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============== FAQ ============== */}
      <section data-testid="homepage-faq" className="bg-white">
        <div className="container-x py-20 md:py-28">
          <div className="grid md:grid-cols-12 gap-12">
            <div className="md:col-span-5">
              <BlurFade>
                <span className="text-sm font-display font-semibold text-blue">ČASTÉ DOTAZY</span>
                <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Než se zeptáte.</h2>
                <p className="text-slateMuted text-lg mt-4">Nenašli jste odpověď? Zavolejte, napište nebo nám pošlete fotku.</p>
                <Button to="/poptavka" className="mt-6">
                  Zeptat se <ArrowRight className="w-5 h-5" />
                </Button>
              </BlurFade>
            </div>
            <div className="md:col-span-7">
              <BlurFade delay={0.1}>
                <Accordion type="single" collapsible className="space-y-3" data-testid="faq-accordion">
                  {FAQ.map((f, i) => (
                    <AccordionItem
                      key={i}
                      value={`item-${i}`}
                      className="rounded-[24px] border border-line bg-white px-6 data-[state=open]:border-blue/40 data-[state=open]:shadow-soft"
                    >
                      <AccordionTrigger className="font-display font-bold text-ink text-left hover:no-underline py-5">
                        {f.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-slateMuted pb-5">
                        {f.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </BlurFade>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
