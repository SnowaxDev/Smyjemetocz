import React, { useState, useMemo, useEffect } from "react";
import { ArrowRight, X, Maximize2, Calendar, ImageOff } from "lucide-react";
import BeforeAfter from "../components/BeforeAfter";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Seo from "../components/Seo";
import { SERVICES } from "../data/content";
import { AnimatePresence, motion } from "framer-motion";
import api from "../lib/api";

const FILTERS = [{ slug: "all", title: "Vše" }, ...SERVICES.map(s => ({ slug: s.slug, title: s.title }))];

const formatWorkDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
  } catch { return iso; }
};

export default function PredAPoPage() {
  const [filter, setFilter] = useState("all");
  const [lightbox, setLightbox] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/portfolio")
      .then((r) => setItems(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((p) => p.category === filter)),
    [filter, items]
  );

  return (
    <>
      <Seo
        title="Před a po — galerie našich zakázek | smyjemeto.cz"
        description="Skutečné zakázky před a po vysokotlakém čištění. Fasády, dlažba, střechy, terasy i cesty. Posuňte slider a uvidíte rozdíl."
        path="/pred-a-po"
        breadcrumbs={[{ name: "Domů", path: "/" }, { name: "Před a po", path: "/pred-a-po" }]}
      />
      <section
        className="relative overflow-hidden"
        style={{ background: "linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
      >
        <Bubbles count={10} />
        <div className="container-x py-20 md:py-24 text-center">
          <BlurFade>
            <span className="inline-block rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">
              GALERIE PŘED / PO
            </span>
            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-black text-ink">
              Posuňte. Uvidíte <span className="text-blue">rozdíl</span>.
            </h1>
            <p className="mt-5 text-lg text-slateMuted max-w-2xl mx-auto">
              Přejeďte posuvníkem přímo v náhledu a uvidíte, co dokáže tlaková voda a kus řemesla.
            </p>
          </BlurFade>
        </div>
        <WaveDivider fill="#FFFFFF" />
      </section>

      {/* Filters */}
      <section data-testid="portfolio-filters" className="bg-white sticky top-[72px] z-30 border-b border-line/70">
        <div className="container-x py-4 flex gap-2 overflow-x-auto">
          {FILTERS.map(f => (
            <button
              key={f.slug}
              data-testid={`filter-${f.slug}`}
              onClick={() => setFilter(f.slug)}
              className={`shrink-0 inline-flex items-center rounded-pill px-4 py-2 text-sm font-display font-semibold transition-colors ${
                filter === f.slug ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"
              }`}
            >
              {f.title}
            </button>
          ))}
        </div>
      </section>

      {/* Grid */}
      <section data-testid="portfolio-grid" className="bg-white">
        <div className="container-x py-12 md:py-16">
          {loading && (
            <p className="text-center text-slateMuted">Načítám…</p>
          )}
          {!loading && filtered.length === 0 && (
            <div className="rounded-[32px] bg-mist/40 border border-line border-dashed p-12 text-center max-w-lg mx-auto">
              <ImageOff className="w-10 h-10 text-slateMuted mx-auto" />
              <p className="mt-3 text-slateMuted">
                {items.length === 0
                  ? 'Zatím tu nemáme žádné zveřejněné zakázky. Brzy přidáme první „před a po".'
                  : "V této kategorii zatím nic nemáme — zkuste jiný filtr."}
              </p>
            </div>
          )}
          {!loading && filtered.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((p, i) => (
                <BlurFade key={p.id} delay={(i % 3) * 0.06}>
                  <div
                    data-testid={`portfolio-item-${p.id}`}
                    className="rounded-[32px] overflow-hidden bg-white border border-line hover:shadow-water hover:border-blue/30 transition-all group"
                  >
                    <div className="relative aspect-[4/3]">
                      {/* Draggable directly — no need to open the post first */}
                      <BeforeAfter before={p.before} after={p.after} alt={p.title} className="rounded-none" />
                      <button
                        type="button"
                        onClick={() => setLightbox(p)}
                        data-testid={`portfolio-expand-${p.id}`}
                        aria-label="Zvětšit"
                        className="absolute right-3 bottom-3 z-30 inline-flex items-center gap-1.5 rounded-pill bg-white/90 backdrop-blur text-ink px-3 py-1.5 text-xs font-display font-semibold shadow-soft hover:bg-white transition-colors"
                      >
                        Zvětšit <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-5">
                      <h3 className="font-display font-bold text-ink">{p.title}</h3>
                      <p className="text-sm text-slateMuted">
                        {p.location}
                        {p.work_date && <span className="inline-flex items-center gap-1 ml-2"><Calendar className="w-3.5 h-3.5" />{formatWorkDate(p.work_date)}</span>}
                      </p>
                    </div>
                  </div>
                </BlurFade>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/90 backdrop-blur p-4 md:p-10 flex items-center justify-center"
            onClick={() => setLightbox(null)}
            data-testid="portfolio-lightbox"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              className="relative w-full max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setLightbox(null)}
                aria-label="Zavřít"
                data-testid="lightbox-close"
                className="absolute -top-4 -right-4 md:top-4 md:right-4 z-30 w-11 h-11 rounded-full bg-white text-ink flex items-center justify-center shadow-soft"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="aspect-[16/10]">
                <BeforeAfter before={lightbox.before} after={lightbox.after} alt={lightbox.title} className="rounded-[24px]" />
              </div>
              <div className="mt-4 text-white">
                <h3 className="font-display text-2xl font-bold">{lightbox.title}</h3>
                <p className="text-mist/70">
                  {lightbox.location}
                  {lightbox.work_date && (
                    <span className="inline-flex items-center gap-1 ml-2">
                      <Calendar className="w-3.5 h-3.5" />{formatWorkDate(lightbox.work_date)}
                    </span>
                  )}
                </p>
                {lightbox.description && (
                  <p className="mt-2 text-mist/90 max-w-2xl whitespace-pre-wrap">{lightbox.description}</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CTA */}
      <section className="bg-mist">
        <div className="container-x py-14 text-center">
          <BlurFade>
            <h3 className="font-display text-3xl md:text-4xl font-black text-ink">Chcete být náš další „před a po"?</h3>
            <Button to="/poptavka" size="lg" glow className="mt-6">
              Posudek zdarma <ArrowRight className="w-5 h-5" />
            </Button>
          </BlurFade>
        </div>
      </section>
    </>
  );
}
