import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Calendar, MapPin, X, Phone } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import BeforeAfter from "../components/BeforeAfter";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Seo from "../components/Seo";
import api from "../lib/api";
import { SERVICES, CONTACT, waLink } from "../data/content";

const CAT = { ...Object.fromEntries(SERVICES.map((s) => [s.slug, s.title])), jine: "Jiné" };

const formatWorkDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
  } catch { return iso; }
};

export default function RealizacePage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ok | notfound
  const [photoView, setPhotoView] = useState(null);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api.get(`/portfolio/${id}`)
      .then((r) => { if (alive) { setItem(r.data); setStatus("ok"); } })
      .catch(() => { if (alive) setStatus("notfound"); });
    return () => { alive = false; };
  }, [id]);

  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  if (status === "loading") {
    return <div className="min-h-[60vh] flex items-center justify-center text-slateMuted">Načítám zakázku…</div>;
  }

  if (status === "notfound") {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
        <p className="font-display text-2xl font-black text-ink">Zakázku jsme nenašli.</p>
        <p className="text-slateMuted mt-2">Možná byla odstraněna nebo je odkaz neplatný.</p>
        <Button to="/pred-a-po" className="mt-6"><ArrowLeft className="w-5 h-5" /> Zpět do galerie</Button>
      </div>
    );
  }

  const gallery = [
    { src: item.before, label: "Před" },
    { src: item.after, label: "Po" },
    ...(item.photos || []).map((src) => ({ src, label: null })),
  ];

  return (
    <>
      <Seo
        title={`${item.title} — ${item.location} | smyjemeto.cz`}
        description={item.description || `Zakázka ${item.title} v ${item.location} — před a po vysokotlakém čištění. smyjemeto.cz.`}
        path={`/pred-a-po/${item.id}`}
        breadcrumbs={[
          { name: "Domů", path: "/" },
          { name: "Před a po", path: "/pred-a-po" },
          { name: item.title, path: `/pred-a-po/${item.id}` },
        ]}
      />

      {/* Header */}
      <section className="relative overflow-hidden" style={{ background: "linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}>
        <Bubbles count={8} />
        <div className="container-x pt-8 pb-6">
          <Link to="/pred-a-po" className="inline-flex items-center gap-1.5 text-blue font-display font-semibold text-sm hover:gap-2.5 transition-all">
            <ArrowLeft className="w-4 h-4" /> Galerie Před / Po
          </Link>
          <BlurFade>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-pill bg-blue/10 text-blue px-3 py-1 text-xs font-display font-semibold">
                {CAT[item.category] || item.category}
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-black text-ink leading-[1.02]">{item.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-slateMuted">
              <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4 text-blue" /> {item.location}</span>
              {item.work_date && <span className="inline-flex items-center gap-1.5"><Calendar className="w-4 h-4 text-blue" /> {formatWorkDate(item.work_date)}</span>}
            </div>
          </BlurFade>
        </div>
      </section>

      {/* Main before/after */}
      <section className="bg-white">
        <div className="container-x pb-4">
          <BlurFade delay={0.05}>
            <div className="aspect-[16/10] md:aspect-[2/1]">
              <BeforeAfter before={item.before} after={item.after} alt={item.title} className="rounded-[28px]" />
            </div>
            <p className="mt-3 text-sm text-slateMuted text-center">Přejeďte posuvníkem a porovnejte stav před a po.</p>
          </BlurFade>
        </div>
      </section>

      {/* Description */}
      {item.description && (
        <section className="bg-white">
          <div className="container-x py-6">
            <div className="max-w-2xl rounded-[24px] bg-mist/50 border border-line p-6 md:p-7">
              <h2 className="font-display text-lg font-bold text-ink">Postup práce</h2>
              <p className="mt-2 text-ink/90 whitespace-pre-wrap leading-relaxed">{item.description}</p>
            </div>
          </div>
        </section>
      )}

      {/* All photos */}
      <section className="bg-white">
        <div className="container-x py-8">
          <h2 className="font-display text-2xl font-black text-ink">Fotky ze zakázky <span className="text-slateMuted font-bold text-lg">({gallery.length})</span></h2>
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {gallery.map((g, i) => (
              <BlurFade key={i} delay={(i % 4) * 0.05}>
                <button
                  type="button"
                  onClick={() => setPhotoView(g.src)}
                  className="group relative block w-full aspect-square rounded-2xl overflow-hidden border border-line hover:border-blue/40 transition-colors"
                >
                  <img src={g.src} alt={`${item.title} — ${g.label || `foto ${i + 1}`}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                  {g.label && (
                    <span className={`absolute left-2 top-2 rounded-pill px-2.5 py-0.5 text-[11px] font-display font-semibold text-white ${g.label === "Před" ? "bg-ink/80" : "bg-blue/90"}`}>
                      {g.label}
                    </span>
                  )}
                </button>
              </BlurFade>
            ))}
          </div>
        </div>
        <WaveDivider fill="#EAF3F8" />
      </section>

      {/* CTA */}
      <section className="bg-mist">
        <div className="container-x py-14 text-center">
          <BlurFade>
            <h2 className="font-display text-3xl md:text-4xl font-black text-ink">Chcete podobný výsledek u vás?</h2>
            <p className="text-slateMuted mt-3 max-w-xl mx-auto">Pošlete fotku — ozveme se obvykle do 24 hodin s cenou i termínem. Posudek je zdarma a nezávazný.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button to="/poptavka" size="lg" glow>Posudek zdarma <ArrowRight className="w-5 h-5" /></Button>
              <Button href={CONTACT.phoneLink} variant="secondary" size="lg"><Phone className="w-5 h-5" /> {CONTACT.phone}</Button>
              <Button href={waLink()} target="_blank" rel="noreferrer" variant="whatsapp" size="lg">WhatsApp</Button>
            </div>
          </BlurFade>
        </div>
      </section>

      {/* Fullscreen photo viewer */}
      <AnimatePresence>
        {photoView && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-ink/95 backdrop-blur p-4 md:p-10 flex items-center justify-center"
            onClick={() => setPhotoView(null)}
          >
            <button onClick={() => setPhotoView(null)} aria-label="Zavřít"
              className="absolute top-4 right-4 z-30 w-11 h-11 rounded-full bg-white text-ink flex items-center justify-center shadow-soft">
              <X className="w-5 h-5" />
            </button>
            <motion.img
              initial={{ scale: 0.96 }} animate={{ scale: 1 }} exit={{ scale: 0.96 }}
              src={photoView} alt={item.title}
              className="max-w-full max-h-full rounded-2xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
