import React from "react";
import { ArrowRight, MapPin, Sparkles, Heart, ShieldCheck } from "lucide-react";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Img from "../components/Img";
import Seo from "../components/Seo";
import { TEAM, CONTACT } from "../data/content";
import { CITIES } from "../data/cities";

export default function ONasPage() {
  return (
    <>
      <Seo
        title="O nás — domácí parta z Dvora Králové | smyjemeto.cz"
        description="Mladý tým z Dvora Králové, který baví vidět rozdíl. Pracujeme s vodou, hlavou a respektem k povrchům. Posudek a cena předem."
        path="/o-nas"
        breadcrumbs={[{ name: "Domů", path: "/" }, { name: "O nás", path: "/o-nas" }]}
      />
      <section
        className="relative overflow-hidden"
        style={{ background: "linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
      >
        <Bubbles count={10} />
        <div className="container-x py-20 md:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <BlurFade>
              <span className="inline-block rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">O NÁS</span>
              <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-black text-ink leading-[0.95]">
                Mladý tým, kterému <span className="text-blue">věříte na první stříknutí</span>.
              </h1>
              <p className="mt-5 text-lg text-slateMuted max-w-xl">
                Jsme parta z Dvora Králové, kterou baví vidět rozdíl. Pracujeme s vodou, hlavou a respektem k povrchům. Patříme do rodiny značek <b>SeknuTo</b> a <b>Svarujemeto</b> — společně řešíme řemeslo poctivě.
              </p>
            </BlurFade>
          </div>
          <div className="lg:col-span-5">
            <BlurFade delay={0.15}>
              <div className="aspect-[4/5] rounded-[40px] overflow-hidden shadow-water">
                <Img src="https://images.unsplash.com/photo-1652092714075-1deeae9265bb?w=1000&q=80&auto=format&fit=crop" alt="Tým smyjemeto.cz" className="w-full h-full object-cover" />
              </div>
            </BlurFade>
          </div>
        </div>
        <WaveDivider fill="#E8EEF2" />
      </section>

      {/* Values */}
      <section className="bg-mist">
        <div className="container-x py-16 md:py-20">
          <BlurFade>
            <h2 className="font-display text-4xl md:text-5xl font-black text-ink max-w-xl">Tři věci, kterých se držíme.</h2>
          </BlurFade>
          <div className="mt-10 grid md:grid-cols-3 gap-6">
            {[
              { icon: Sparkles, title: "Detail", desc: "Pokud bychom to dělali u sebe doma — uděláme to stejně tak i u vás." },
              { icon: Heart, title: "Respekt", desc: "K povrchu, k okolí, k vašemu času. Bez okukování a bez tlaku." },
              { icon: ShieldCheck, title: "Slovo platí", desc: "Co řekneme — to platí. Včetně ceny a termínu." },
            ].map((v, i) => (
              <BlurFade key={i} delay={i * 0.07}>
                <div className="rounded-[32px] bg-white border border-line p-7 h-full">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue text-white shadow-water">
                    <v.icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-ink mt-4">{v.title}</h3>
                  <p className="text-slateMuted mt-3">{v.desc}</p>
                </div>
              </BlurFade>
            ))}
          </div>
        </div>
        <WaveDivider fill="#FFFFFF" />
      </section>

      {/* Team */}
      <section data-testid="about-team" className="bg-white">
        <div className="container-x py-16 md:py-20">
          <BlurFade>
            <span className="text-sm font-display font-semibold text-blue">TÝM</span>
            <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Lidé za rukama, co to umí.</h2>
          </BlurFade>
          <div className="mt-12 grid sm:grid-cols-2 md:grid-cols-3 gap-8">
            {TEAM.map((m, i) => (
              <BlurFade key={m.name} delay={i * 0.08}>
                <div className="group relative">
                  <div className="aspect-[4/5] rounded-[32px] overflow-hidden bg-mist">
                    <Img src={m.img} alt={m.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  </div>
                  <div className="absolute left-4 right-4 bottom-4 rounded-2xl bg-white/95 backdrop-blur p-3 border border-line shadow-soft">
                    <p className="font-display font-bold text-ink">{m.name}</p>
                    <p className="text-xs text-slateMuted">{m.role}</p>
                  </div>
                </div>
              </BlurFade>
            ))}
          </div>
        </div>
      </section>

      {/* Region */}
      <section data-testid="about-region" className="bg-mist">
        <div className="container-x py-16 md:py-20 grid lg:grid-cols-2 gap-10 items-center">
          <BlurFade>
            <span className="text-sm font-display font-semibold text-blue">REGION</span>
            <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Domácí značka pro východní Čechy.</h2>
            <p className="mt-4 text-slateMuted text-lg">
              {CONTACT.region}. Jezdíme do okruhu cca <b>50 km</b> — {CITIES.slice(1, 13).map((c) => c.name).join(", ")} a desítky dalších obcí.
            </p>
            <p className="mt-3 text-slateMuted">Žijete dál? Napište nám — dohodneme se.</p>
            <Button to="/poptavka" className="mt-6">
              Posudek zdarma <ArrowRight className="w-5 h-5" />
            </Button>
          </BlurFade>
          <BlurFade delay={0.1}>
            <div className="rounded-[40px] overflow-hidden border border-line bg-white aspect-[4/3]">
              <iframe
                title="Mapa region"
                src="https://www.openstreetmap.org/export/embed.html?bbox=15.50%2C50.30%2C16.20%2C50.55&amp;layer=mapnik&amp;marker=50.4366%2C15.8127"
                className="w-full h-full"
                loading="lazy"
              />
            </div>
            <p className="mt-3 inline-flex items-center gap-2 text-xs text-slateMuted">
              <MapPin className="w-4 h-4 text-blue" /> Sídlo: Dvůr Králové nad Labem
            </p>
          </BlurFade>
        </div>
      </section>
    </>
  );
}
