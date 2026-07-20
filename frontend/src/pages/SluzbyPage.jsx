import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import * as Icons from "lucide-react";
import { SERVICES } from "../data/content";
import usePortfolio from "../hooks/usePortfolio";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Img from "../components/Img";
import Seo, { SITE_ORIGIN } from "../components/Seo";

const Lucide = ({ name, ...props }) => {
  const Icon = Icons[name] || Icons.Sparkles;
  return <Icon {...props} />;
};

export default function SluzbyPage() {
  const { hash } = useLocation();
  const { afterByCategory } = usePortfolio();
  useEffect(() => {
    if (!hash) return;
    const id = hash.replace("#", "");
    const t = setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <>
      <Seo
        title="Služby — čištění fasád, dlažby, střech a teras | smyjemeto.cz"
        description="Vysokotlaké čištění fasád, zámkové dlažby, střech, teras a dřeva, příjezdových cest i plotů. Posudek a cena předem, úklid po nás v ceně."
        path="/sluzby"
        breadcrumbs={[{ name: "Domů", path: "/" }, { name: "Služby", path: "/sluzby" }]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(
        SERVICES.map((s) => ({
          "@context": "https://schema.org",
          "@type": "Service",
          name: `${s.title} — vysokotlaké čištění`,
          serviceType: s.title,
          description: s.desc,
          provider: { "@type": "LocalBusiness", name: "smyjemeto.cz", "@id": SITE_ORIGIN + "/#business" },
          areaServed: "Dvůr Králové nad Labem a okolí",
          url: `${SITE_ORIGIN}/sluzby#${s.slug}`,
        }))
      ) }} />
      {/* Header */}
      <section
        data-testid="services-header"
        className="relative overflow-hidden"
        style={{
          background:
            "radial-gradient(900px 500px at 90% 0%, rgba(34,211,238,0.2), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)",
        }}
      >
        <Bubbles count={10} />
        <div className="container-x py-20 md:py-28 text-center">
          <BlurFade>
            <span className="inline-block rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">
              SLUŽBY
            </span>
            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-black text-ink">
              Co umíme <span className="text-blue">smýt</span>.
            </h1>
            <p className="mt-5 text-lg text-slateMuted max-w-2xl mx-auto">
              Šest hlavních povrchů, kterým vrátíme čistotu. Pokud váš povrch v seznamu nevidíte — ozvěte se, pravděpodobně to zvládneme taky.
            </p>
          </BlurFade>
        </div>
        <WaveDivider fill="#FFFFFF" />
      </section>

      {/* Detailed grid */}
      <section data-testid="services-detailed-grid" className="bg-white">
        <div className="container-x py-16 md:py-20 grid md:grid-cols-2 gap-8">
          {SERVICES.map((s, i) => (
            <BlurFade key={s.slug} delay={(i % 2) * 0.1}>
              <div id={s.slug} className="scroll-mt-28 rounded-[40px] overflow-hidden bg-white border border-line hover:shadow-water hover:border-blue/30 transition-all">
                <div className="grid md:grid-cols-2">
                  <div className="aspect-[4/3] md:aspect-auto overflow-hidden">
                    {/* Reálná foto z portfolia dané kategorie, pokud existuje; jinak ilustrační. */}
                    <Img src={afterByCategory(s.slug) || s.image} alt={s.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-7">
                    <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-blue/10 text-blue">
                      <Lucide name={s.icon} className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-2xl font-bold text-ink mt-4">{s.title}</h3>
                    <p className="text-slateMuted mt-3">{s.desc}</p>
                    <ul className="mt-4 space-y-2 text-sm text-slateMuted">
                      <li className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue" /> Posudek a cena předem.</li>
                      <li className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue" /> Šetrné k povrchu i okolí.</li>
                      <li className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue" /> Úklid po nás v ceně.</li>
                    </ul>
                    <Button to="/poptavka" size="sm" data-testid={`service-cta-${s.slug}`} className="mt-6">
                      Posudek zdarma <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </BlurFade>
          ))}
        </div>
      </section>

      {/* CTA strip */}
      <section className="bg-mist">
        <div className="container-x py-14 text-center">
          <BlurFade>
            <h3 className="font-display text-3xl md:text-4xl font-black text-ink">
              Nejste si jistí, jestli to umíme i u vás?
            </h3>
            <p className="text-slateMuted mt-3 max-w-xl mx-auto">
              Pošlete fotku přes WhatsApp — během chvíle vám napíšeme, jestli to zvládneme.
            </p>
            <Button to="/poptavka" size="lg" glow className="mt-6">
              Zeptat se zdarma <ArrowRight className="w-5 h-5" />
            </Button>
          </BlurFade>
        </div>
      </section>
    </>
  );
}
