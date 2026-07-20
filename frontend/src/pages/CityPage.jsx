import React from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { ArrowRight, MapPin, Check, Phone } from "lucide-react";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Img from "../components/Img";
import Seo from "../components/Seo";
import { CITIES } from "../data/cities";
import { SERVICES, CONTACT, waLink } from "../data/content";
import usePortfolio from "../hooks/usePortfolio";

export default function CityPage() {
  const { citySlug } = useParams();
  const city = CITIES.find((c) => c.slug === citySlug);
  const { afterByCategory } = usePortfolio();

  if (!city) return <Navigate to="/" replace />;

  return (
    <>
      <Seo
        title={`Vysokotlaké čištění ${city.name} | smyjemeto.cz`}
        description={`Profesionální vysokotlaké čištění fasád, dlažby, střech, teras a cest v ${city.name} a okolí. Posudek zdarma, transparentní cena.`}
        path={`/cisteni/${city.slug}`}
        breadcrumbs={[{ name: "Domů", path: "/" }, { name: `Čištění ${city.name}`, path: `/cisteni/${city.slug}` }]}
      />
      {/* JSON-LD LocalBusiness */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: "smyjemeto.cz",
        url: `https://smyjemeto.cz/cisteni/${city.slug}`,
        telephone: CONTACT.phone,
        areaServed: { "@type": "City", name: city.name },
        address: { "@type": "PostalAddress", addressLocality: city.name, addressRegion: city.region, addressCountry: "CZ" },
        geo: { "@type": "GeoCoordinates", latitude: city.lat, longitude: city.lng },
        description: `Profesionální vysokotlaké čištění fasád, dlažby, střech a teras v ${city.name}.`,
      }) }} />

      <section
        className="relative overflow-hidden"
        style={{ background: "radial-gradient(900px 500px at 10% 0%, rgba(34,211,238,0.18), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
      >
        <Bubbles count={12} />
        <div className="container-x py-20 md:py-24">
          <BlurFade>
            <span className="inline-flex items-center gap-2 rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">
              <MapPin className="w-3.5 h-3.5" /> {city.region}
            </span>
            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-black text-ink leading-[0.95]">
              Vysokotlaké čištění <span className="text-blue">{city.name}</span> a okolí.
            </h1>
            {city.blurb && <p className="mt-5 text-lg text-ink font-medium max-w-2xl">{city.blurb}</p>}
            <p className="mt-3 text-lg text-slateMuted max-w-2xl">
              Jezdíme k vám pravidelně. Fasády, dlažby, střechy, terasy, příjezdové cesty i ploty — vyčistíme tak, jako by to byly naše. Posudek zdarma, transparentní cena.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button to="/poptavka">
                Posudek zdarma <ArrowRight className="w-5 h-5" />
              </Button>
              <Button href={CONTACT.phoneLink} variant="secondary">
                <Phone className="w-5 h-5" /> {CONTACT.phone}
              </Button>
            </div>
          </BlurFade>
        </div>
        <WaveDivider fill="#FFFFFF" />
      </section>

      <section className="bg-white">
        <div className="container-x py-16 md:py-20">
          <BlurFade>
            <h2 className="font-display text-3xl md:text-4xl font-black text-ink">Co čistíme v {city.name}</h2>
            <p className="text-slateMuted mt-3 max-w-2xl">Šest hlavních povrchů, kterým vrátíme čistotu. Funguje to v rodinných domech, bytovkách i firmách.</p>
          </BlurFade>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((s) => (
              <Link key={s.slug} to={`/sluzby#${s.slug}`} className="group block rounded-[28px] bg-white border border-line overflow-hidden hover:shadow-water hover:border-blue/30 transition-all hover:-translate-y-1">
                <div className="aspect-[16/10] overflow-hidden">
                  {/* Reálná foto z portfolia dané kategorie, pokud existuje; jinak ilustrační. */}
                  <Img src={afterByCategory(s.slug) || s.image} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                </div>
                <div className="p-5">
                  <h3 className="font-display text-xl font-bold text-ink">{s.title} {city.name}</h3>
                  <p className="text-slateMuted text-sm mt-2">{s.short}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-mist">
        <div className="container-x py-16 md:py-20 grid lg:grid-cols-2 gap-10 items-center">
          <BlurFade>
            <h2 className="font-display text-3xl md:text-4xl font-black text-ink">Proč nás v {city.name} doporučují</h2>
            <ul className="mt-6 space-y-3 text-slateMuted">
              <li className="inline-flex items-start gap-2"><Check className="w-5 h-5 text-blue mt-0.5"/> Domácí parta — žádné dojíždění zdaleka, jezdíme za den i zpátky.</li>
              <li className="inline-flex items-start gap-2"><Check className="w-5 h-5 text-blue mt-0.5"/> Bez chemických bomb, šetrně k povrchu.</li>
              <li className="inline-flex items-start gap-2"><Check className="w-5 h-5 text-blue mt-0.5"/> Posudek a cena předem — slovo platí.</li>
              <li className="inline-flex items-start gap-2"><Check className="w-5 h-5 text-blue mt-0.5"/> Po práci si uklidíme po sobě.</li>
            </ul>
            <Link to="/pred-a-po" className="mt-7 inline-flex items-center gap-2 text-blue font-display font-semibold hover:gap-3 transition-all">
              Galerie před a po <ArrowRight className="w-4 h-4" />
            </Link>
          </BlurFade>
          <BlurFade delay={0.1}>
            <div className="rounded-[40px] overflow-hidden border border-line bg-white aspect-[4/3]">
              <iframe
                title={`Mapa ${city.name}`}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${city.lng - 0.08}%2C${city.lat - 0.05}%2C${city.lng + 0.08}%2C${city.lat + 0.05}&layer=mapnik&marker=${city.lat}%2C${city.lng}`}
                className="w-full h-full" loading="lazy"
              />
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="bg-white">
        <div className="container-x py-12">
          <div className="relative overflow-hidden rounded-[40px] p-10 md:p-16" style={{ background: "linear-gradient(135deg,#0099DB 0%, #22D3EE 100%)" }}>
            <Bubbles count={8} />
            <div className="relative grid md:grid-cols-2 gap-6 items-center">
              <div>
                <h2 className="font-display text-3xl md:text-5xl font-black text-white">Posudek v {city.name} — zdarma.</h2>
                <p className="text-white/90 mt-3">Pošlete fotku, do 24 hodin víte, kolik to bude.</p>
              </div>
              <div className="flex flex-wrap gap-3 md:justify-end">
                <Button to="/poptavka" variant="light" data-testid="city-cta-primary">
                  Chci posudek <ArrowRight className="w-5 h-5" />
                </Button>
                <Button href={waLink()} target="_blank" rel="noreferrer" variant="whatsapp" data-testid="city-cta-whatsapp">
                  WhatsApp
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
