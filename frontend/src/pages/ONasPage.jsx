import React from "react";
import { ArrowRight, MapPin, Sparkles, Heart, ShieldCheck, BadgeCheck, Camera, Users } from "lucide-react";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Img from "../components/Img";
import Seo from "../components/Seo";
import { LogoMark } from "../components/Logo";
import { OWNER, CONTACT } from "../data/content";
import { CITIES } from "../data/cities";
import usePortfolio from "../hooks/usePortfolio";

export default function ONasPage() {
  const { latest } = usePortfolio();

  return (
    <>
      <Seo
        title="O nás — parta mladých kluků z Dvora Králové | smyjemeto.cz"
        description="Parta mladých kluků kolem Dušana Macháčka z Dvora Králové nad Labem, kterou spojuje práce a smysl pro detail. Na zakázkách jsme osobně. Posudek a cena předem."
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
                Parta mladých kluků, které spojuje <span className="text-blue">práce a dokonalost</span>.
              </h1>
              <p className="mt-5 text-lg text-slateMuted max-w-xl">
                Za smyjemeto.cz stojí <b>{OWNER.name}</b> a parta mladých kluků z Dvora Králové nad Labem, kterou spojuje práce a smysl pro detail. Pracujeme s vodou, hlavou a respektem k povrchům — a na zakázkách jsme osobně. Patříme do rodiny značek <b>SeknuTo</b> a <b>Svarujemeto</b>, se kterými řešíme řemeslo poctivě.
              </p>
            </BlurFade>
          </div>
          <div className="lg:col-span-5">
            <BlurFade delay={0.15}>
              {/* Reálná zakázka z portfolia (co nahraješ v adminu), jinak značková grafika — žádné cizí „naše" fotky. */}
              <div className="relative aspect-[4/5] rounded-[40px] overflow-hidden shadow-water bg-mist">
                {latest ? (
                  <>
                    <Img src={latest.after} alt={`Skutečná zakázka — ${latest.title}`} className="w-full h-full object-cover" />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-pill bg-white/95 backdrop-blur px-3 py-1 text-xs font-display font-semibold text-ink shadow-soft">
                      <Camera className="w-3.5 h-3.5 text-blue" /> Skutečná zakázka
                    </span>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gradient-to-br from-blue/10 via-white to-aqua/10">
                    <LogoMark className="w-16 h-16 opacity-70" />
                    <p className="mt-4 font-display font-bold text-ink">smyjeme to za vás</p>
                    <p className="mt-1 text-sm text-slateMuted">Fotky reálných zakázek najdete v galerii Před&nbsp;/&nbsp;Po.</p>
                  </div>
                )}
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
              { icon: Sparkles, title: "Detail", desc: "Děláme to, jako bychom to dělali u sebe doma." },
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

      {/* Kdo to dělá — skutečná parta, bez vymyšlených jmen a cizích portrétů */}
      <section data-testid="about-owner" className="bg-white">
        <div className="container-x py-16 md:py-20">
          <BlurFade>
            <span className="text-sm font-display font-semibold text-blue">KDO TO DĚLÁ</span>
            <h2 className="font-display text-4xl md:text-5xl font-black text-ink mt-2">Parta, za kterou si stojíme.</h2>
          </BlurFade>
          <div className="mt-10 grid lg:grid-cols-12 gap-8 items-stretch">
            <BlurFade className="lg:col-span-5">
              <div className="rounded-[32px] border border-line bg-mist/40 p-8 h-full flex flex-col">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white border border-line shadow-soft">
                  <LogoMark className="w-9 h-9" />
                </div>
                <p className="text-xs font-display font-semibold text-slateMuted uppercase mt-5">Vede to</p>
                <p className="font-display text-2xl font-black text-ink mt-1">{OWNER.name}</p>
                <p className="text-slateMuted mt-1">{OWNER.role}</p>
                <div className="mt-5 space-y-2 text-sm text-slateMuted">
                  <p className="inline-flex items-center gap-2"><Users className="w-4 h-4 text-blue" /> Parta mladých kluků z Dvora Králové</p>
                  <p className="inline-flex items-center gap-2"><MapPin className="w-4 h-4 text-blue" /> {OWNER.city}</p>
                  <p className="inline-flex items-center gap-2"><BadgeCheck className="w-4 h-4 text-blue" /> IČO {OWNER.ico} · živnostenský rejstřík</p>
                </div>
                <p className="mt-auto pt-6 text-sm text-slateMuted">
                  Žádná anonymní agentura ani call centrum. Domluvíte se přímo s námi.
                </p>
              </div>
            </BlurFade>
            <BlurFade delay={0.1} className="lg:col-span-7">
              <div className="rounded-[32px] border border-line bg-white p-8 h-full">
                <h3 className="font-display text-2xl font-bold text-ink">Jak to u nás vypadá doopravdy</h3>
                <p className="text-slateMuted mt-3">
                  Jsme parta mladých kluků, které spojuje poctivá práce a puntičkářství — nespokojíme se s „skoro čisté". Nechlubíme se cizími fotkami z internetu: všechno „před a po", co na webu vidíte, je z našich reálných zakázek a přibývá tak, jak je odbavujeme. Chcete vidět skutečnou práci? Koukněte do galerie.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button to="/pred-a-po">
                    Galerie Před / Po <ArrowRight className="w-5 h-5" />
                  </Button>
                  <Button href={CONTACT.phoneLink} variant="secondary">
                    {CONTACT.phone}
                  </Button>
                </div>
              </div>
            </BlurFade>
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
