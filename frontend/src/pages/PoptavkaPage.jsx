import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight, Check, Phone, MessageCircle, Sparkles, Upload, X,
  Sun, Sunset, CloudSun, Clock, User, Calendar as CalendarIcon,
} from "lucide-react";
import * as Icons from "lucide-react";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Button from "../components/Button";
import Img from "../components/Img";
import Seo from "../components/Seo";
import { SERVICES, CONTACT, waLink } from "../data/content";
import { CITIES } from "../data/cities";
import { toast, Toaster } from "sonner";
import api, { formatApiError } from "../lib/api";
import { Calendar } from "../components/ui/calendar";
import { cs } from "date-fns/locale";

const MAX_PHOTOS = 5;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const TIME_SLOTS = [
  { value: "morning",   label: "Dopoledne", hint: "8 — 12",  icon: Sun },
  { value: "afternoon", label: "Odpoledne", hint: "12 — 16", icon: CloudSun },
  { value: "evening",   label: "Podvečer",  hint: "16 — 19", icon: Sunset },
  { value: "flexible",  label: "Flexibilně", hint: "kdykoli", icon: Clock },
];

const Lucide = ({ name, ...props }) => {
  const Icon = Icons[name] || Icons.Sparkles;
  return <Icon {...props} />;
};

const compressImage = (file, maxWidth = 1200, quality = 0.72) => new Promise((resolve) => {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxWidth / img.width);
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(ev.target.result);
    img.src = ev.target.result;
  };
  reader.onerror = () => resolve(null);
  reader.readAsDataURL(file);
});

const formatDate = (d) => d ? d.toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" }) : "";
const isoDate = (d) => d ? d.toISOString().split("T")[0] : null;

export default function PoptavkaPage() {
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [errors, setErrors] = useState({});

  const [data, setData] = useState({
    service: "", city: "", customCity: "", address: "", area: "",
    date: null, slot: "", photos: [], message: "",
    name: "", phone: "", email: "", consent: false, website: "",
  });

  const update = (patch) => setData((d) => ({ ...d, ...patch }));
  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  const onPhotos = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - data.photos.length);
    e.target.value = "";
    const compressed = await Promise.all(files.map((f) => compressImage(f)));
    update({ photos: [...data.photos, ...compressed.filter(Boolean)] });
  };
  const removePhoto = (i) => update({ photos: data.photos.filter((_, idx) => idx !== i) });

  const validate = () => {
    const e = {};
    if (!data.service) e.service = "Vyberte, co budeme čistit.";
    if (!data.name.trim()) e.name = "Zadejte jméno.";
    if (data.phone.trim().length < 6) e.phone = "Zadejte platné telefonní číslo.";
    const finalCity = data.city === "__other__" ? data.customCity.trim() : data.city;
    if (!finalCity) e.city = "Vyberte nebo zadejte město.";
    if (!data.address.trim()) e.address = "Zadejte adresu (ulici a číslo).";
    if (data.email.trim() && !EMAIL_RE.test(data.email.trim())) e.email = "Zkontrolujte formát e-mailu.";
    if (!data.consent) e.consent = "Pro odeslání je nutný souhlas se zpracováním údajů.";
    return e;
  };

  const submit = async () => {
    if (submitting) return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const order = ["service", "name", "phone", "city", "address", "email", "consent"];
      const firstKey = order.find((k) => e[k]);
      document.getElementById(`field-${firstKey}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error("Zkontrolujte prosím zvýrazněná pole.");
      return;
    }
    setSubmitting(true);
    try {
      const finalCity = data.city === "__other__" ? data.customCity.trim() : data.city;
      await api.post("/lead", {
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: data.email.trim() || null,
        service: data.service,
        city: finalCity,
        address: data.address.trim(),
        area_size: data.area.trim() || null,
        preferred_date: isoDate(data.date),
        preferred_time_slot: data.slot || null,
        message: data.message.trim() || null,
        photos: data.photos,
        consent: data.consent,
        website: data.website,
        started_at: startedAt,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      setSuccess(true);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Nepodařilo se odeslat.");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSuccess(false);
    setErrors({});
    setData({ service: "", city: "", customCity: "", address: "", area: "", date: null, slot: "", photos: [], message: "", name: "", phone: "", email: "", consent: false, website: "" });
  };

  const cityName = CITIES.find((c) => c.slug === data.city)?.name || (data.city === "__other__" ? data.customCity : "");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const inputCls = (bad) => `w-full rounded-2xl border bg-white px-4 py-3 outline-none transition-colors ${bad ? "border-red-400 focus:border-red-500" : "border-line focus:border-blue"}`;

  return (
    <>
      <Seo
        title="Nezávazná poptávka — posudek zdarma | smyjemeto.cz"
        description="Pošlete nezávaznou poptávku: vyberte službu, místo a termín, přidejte fotky. Posudek zdarma, ozveme se do 24 hodin."
        path="/poptavka"
      />
      <Toaster position="top-center" richColors />

      <section
        className="relative overflow-hidden"
        style={{ background: "radial-gradient(900px 500px at 10% 0%, rgba(34,211,238,0.18), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
      >
        <Bubbles count={12} />
        <div className="container-x py-10 md:py-16 max-w-4xl">
          <BlurFade>
            <div className="text-center">
              <span className="inline-flex items-center gap-2 rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">
                <Sparkles className="w-3.5 h-3.5" /> NEZÁVAZNÁ POPTÁVKA
              </span>
              <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-black text-ink">
                Posudek <span className="text-blue">zdarma</span>.
              </h1>
              <p className="mt-3 text-slateMuted max-w-xl mx-auto">
                Vyplňte pár údajů — vše na jedné stránce. Ozveme se do 24 hodin s cenou i termínem.
              </p>
            </div>
          </BlurFade>

          <AnimatePresence mode="wait">
            {success ? (
              <SuccessCard key="success" data={data} onReset={reset} />
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-8 rounded-[32px] bg-white border border-line shadow-soft p-6 md:p-9 space-y-10"
                data-testid="lead-form"
              >
                {/* 1 — Service */}
                <div id="field-service">
                  <SectionTitle n="1" title="Co budeme čistit?" required error={errors.service} />
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {SERVICES.map((s) => {
                      const selected = data.service === s.slug;
                      return (
                        <button
                          type="button" key={s.slug} data-testid={`option-service-${s.slug}`}
                          onClick={() => { update({ service: s.slug }); clearError("service"); }}
                          className={`relative text-left rounded-[20px] border-2 overflow-hidden transition-all group ${selected ? "border-blue bg-blue/5 shadow-water" : "border-line bg-white hover:border-blue/40 hover:-translate-y-0.5"}`}
                        >
                          <div className="aspect-[16/9] overflow-hidden">
                            <Img src={s.image} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          </div>
                          <div className="p-3 flex items-center gap-2">
                            <span className={`inline-flex w-7 h-7 rounded-full items-center justify-center shrink-0 ${selected ? "bg-blue text-white" : "bg-blue/10 text-blue"}`}>
                              <Lucide name={s.icon} className="w-4 h-4" />
                            </span>
                            <h3 className="font-display font-bold text-ink text-sm">{s.title}</h3>
                          </div>
                          {selected && <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-blue text-white flex items-center justify-center shadow-water"><Check className="w-3.5 h-3.5" /></span>}
                        </button>
                      );
                    })}
                    <button
                      type="button" data-testid="option-service-jine"
                      onClick={() => { update({ service: "jine" }); clearError("service"); }}
                      className={`rounded-[20px] border-2 border-dashed flex flex-col items-center justify-center p-4 transition-all ${data.service === "jine" ? "border-blue bg-blue/5" : "border-line bg-white hover:border-blue/40"}`}
                    >
                      <Sparkles className="w-5 h-5 text-blue" />
                      <p className="font-display font-bold text-ink text-sm mt-1">Něco jiného</p>
                    </button>
                  </div>
                </div>

                {/* 2 — Contact */}
                <div>
                  <SectionTitle n="2" title="Vaše kontaktní údaje" required />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <label className="block" id="field-name">
                      <FieldLabel>Jméno a příjmení *</FieldLabel>
                      <input data-testid="input-name" type="text" value={data.name}
                        onChange={(e) => { update({ name: e.target.value }); clearError("name"); }}
                        className={inputCls(errors.name)} placeholder="Jan Novák" aria-required="true" aria-invalid={!!errors.name} />
                      <FieldError msg={errors.name} testid="error-name" />
                    </label>
                    <label className="block" id="field-phone">
                      <FieldLabel>Telefon *</FieldLabel>
                      <input data-testid="input-phone" type="tel" inputMode="tel" value={data.phone}
                        onChange={(e) => { update({ phone: e.target.value }); clearError("phone"); }}
                        className={inputCls(errors.phone)} placeholder="+420 …" aria-required="true" aria-invalid={!!errors.phone} />
                      <FieldError msg={errors.phone} testid="error-phone" />
                    </label>
                    <label className="block sm:col-span-2" id="field-email">
                      <FieldLabel>E-mail (volitelné)</FieldLabel>
                      <input data-testid="input-email" type="email" inputMode="email" value={data.email}
                        onChange={(e) => { update({ email: e.target.value }); clearError("email"); }}
                        className={inputCls(errors.email)} placeholder="jan@email.cz" aria-invalid={!!errors.email} />
                      <FieldError msg={errors.email} testid="error-email" />
                    </label>
                  </div>
                </div>

                {/* 3 — Place */}
                <div>
                  <SectionTitle n="3" title="Kde to je?" required error={errors.city} />
                  <div id="field-city" className="flex flex-wrap gap-2">
                    {CITIES.map((c) => {
                      const selected = data.city === c.slug;
                      return (
                        <button type="button" key={c.slug} data-testid={`option-city-${c.slug}`}
                          onClick={() => { update({ city: c.slug, customCity: "" }); clearError("city"); }}
                          className={`rounded-pill px-4 py-2.5 text-sm font-display font-semibold transition-colors ${selected ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"}`}>
                          {c.name}
                        </button>
                      );
                    })}
                    <button type="button" data-testid="option-city-other"
                      onClick={() => { update({ city: "__other__" }); clearError("city"); }}
                      className={`rounded-pill px-4 py-2.5 text-sm font-display font-semibold transition-colors ${data.city === "__other__" ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"}`}>
                      Jiné město…
                    </button>
                  </div>
                  {data.city === "__other__" && (
                    <input data-testid="input-custom-city" type="text" value={data.customCity}
                      onChange={(e) => { update({ customCity: e.target.value }); clearError("city"); }}
                      placeholder="Název obce" className={`mt-3 ${inputCls(errors.city)}`} />
                  )}
                  <div className="mt-4 grid sm:grid-cols-2 gap-4">
                    <label className="block" id="field-address">
                      <FieldLabel>Adresa (ulice a č.p.) *</FieldLabel>
                      <input data-testid="input-address" type="text" value={data.address}
                        onChange={(e) => { update({ address: e.target.value }); clearError("address"); }}
                        className={inputCls(errors.address)} placeholder="Hlavní 123" aria-required="true" aria-invalid={!!errors.address} />
                      <FieldError msg={errors.address} testid="error-address" />
                    </label>
                    <label className="block">
                      <FieldLabel>Přibližná plocha (volitelné)</FieldLabel>
                      <input data-testid="input-area" type="text" value={data.area}
                        onChange={(e) => update({ area: e.target.value })}
                        className={inputCls(false)} placeholder="např. 120 m²" />
                    </label>
                  </div>
                  <FieldError msg={errors.city} testid="error-city" />
                </div>

                {/* 4 — Term */}
                <div>
                  <SectionTitle n="4" title="Kdy by se vám to hodilo?" hint="volitelné" />
                  <div className="grid md:grid-cols-2 gap-5">
                    <div className="rounded-[24px] border border-line bg-white p-2 md:p-4 flex justify-center">
                      <Calendar mode="single" selected={data.date} onSelect={(d) => update({ date: d || null })}
                        locale={cs} weekStartsOn={1} disabled={(d) => d < today}
                        classNames={{
                          day_selected: "bg-blue text-white hover:bg-blue focus:bg-blue rounded-full",
                          day_today: "text-blue font-bold",
                          day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 rounded-full hover:bg-mist transition-colors",
                          caption_label: "text-sm font-display font-bold capitalize",
                        }} />
                    </div>
                    <div>
                      <p className="text-sm font-display font-semibold text-ink mb-3">Část dne</p>
                      <div className="grid grid-cols-2 gap-3">
                        {TIME_SLOTS.map((s) => {
                          const selected = data.slot === s.value;
                          return (
                            <button type="button" key={s.value} data-testid={`option-slot-${s.value}`}
                              onClick={() => update({ slot: selected ? "" : s.value })}
                              className={`rounded-[18px] border-2 p-3 text-left transition-all ${selected ? "border-blue bg-blue/5 shadow-water" : "border-line bg-white hover:border-blue/40"}`}>
                              <s.icon className={`w-5 h-5 ${selected ? "text-blue" : "text-slateMuted"}`} />
                              <p className="mt-1.5 font-display font-bold text-ink text-sm">{s.label}</p>
                              <p className="text-xs text-slateMuted">{s.hint}</p>
                            </button>
                          );
                        })}
                      </div>
                      {data.date && (
                        <div className="mt-4 rounded-[18px] bg-blue/5 border border-blue/20 p-3 flex items-center gap-2">
                          <CalendarIcon className="w-4 h-4 text-blue" />
                          <p className="text-sm text-ink"><b>Vybráno:</b> {formatDate(data.date)}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 5 — Details */}
                <div>
                  <SectionTitle n="5" title="Fotky a popis" hint="volitelné" />
                  <p className="text-sm text-slateMuted mb-2">Fotky znečištění nám pomůžou poslat přesnější cenu (max {MAX_PHOTOS}).</p>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {data.photos.map((src, i) => (
                      <div key={i} className="relative aspect-square rounded-2xl overflow-hidden border border-line bg-mist">
                        <img src={src} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                        <button type="button" data-testid={`remove-photo-${i}`} onClick={() => removePhoto(i)}
                          className="absolute top-1 right-1 w-7 h-7 rounded-full bg-white/95 text-ink flex items-center justify-center shadow-soft" aria-label="Odebrat">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {data.photos.length < MAX_PHOTOS && (
                      <label data-testid="photo-dropzone" className="aspect-square rounded-2xl border-2 border-dashed border-line bg-mist/30 hover:bg-mist hover:border-blue/40 transition-colors cursor-pointer flex flex-col items-center justify-center text-slateMuted text-xs">
                        <Upload className="w-5 h-5 mb-1" /> Nahrát
                        <input type="file" accept="image/*" multiple className="hidden" onChange={onPhotos} data-testid="input-photos" />
                      </label>
                    )}
                  </div>
                  <label className="block mt-4">
                    <FieldLabel>Krátký popis</FieldLabel>
                    <textarea data-testid="input-message" rows={3} value={data.message}
                      onChange={(e) => update({ message: e.target.value })}
                      className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors resize-none"
                      placeholder="Materiál povrchu, stupeň znečištění, přístup k vodě / elektřině…" />
                  </label>
                </div>

                {/* Consent + submit */}
                <div className="border-t border-line pt-6">
                  <label id="field-consent" className="flex items-start gap-3 cursor-pointer" data-testid="field-consent">
                    <input type="checkbox" checked={data.consent} data-testid="input-consent" aria-required="true"
                      onChange={(e) => { update({ consent: e.target.checked }); clearError("consent"); }}
                      className="mt-1 w-5 h-5 accent-[#0099DB] cursor-pointer" />
                    <span className="text-sm text-slateMuted">
                      Souhlasím se zpracováním osobních údajů pro účely kontaktování ohledně poptávky.
                      Více v <a href="/gdpr" target="_blank" className="text-blue underline">GDPR</a>.
                    </span>
                  </label>
                  <FieldError msg={errors.consent} testid="error-consent" />

                  <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                    <p className="text-xs text-slateMuted inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-blue" /> Posudek zdarma a nezávazně
                    </p>
                    <Button type="button" onClick={submit} disabled={submitting} glow size="lg" data-testid="lead-submit">
                      {submitting ? "Odesílám…" : "Odeslat poptávku"} <Check className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!success && (
            <div className="mt-8 flex flex-wrap gap-3 justify-center text-sm">
              <a href={waLink()} target="_blank" rel="noreferrer" data-testid="lead-whatsapp"
                className="inline-flex items-center gap-2 rounded-pill bg-whatsapp text-white px-5 py-2.5 font-display font-semibold hover:-translate-y-0.5 transition-transform">
                <MessageCircle className="w-4 h-4" /> Raději přes WhatsApp
              </a>
              <a href={CONTACT.phoneLink} data-testid="lead-phone"
                className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-5 py-2.5 font-display font-semibold hover:border-blue hover:text-blue transition-colors">
                <Phone className="w-4 h-4" /> Zavolat
              </a>
            </div>
          )}
        </div>

        {/* Hidden honeypot */}
        <input type="text" name="website" autoComplete="off" tabIndex={-1}
          value={data.website} onChange={(e) => update({ website: e.target.value })}
          className="hidden" aria-hidden="true" />

        <WaveDivider fill="#E8EEF2" />
      </section>

      <section className="bg-mist">
        <div className="container-x py-10 grid sm:grid-cols-3 gap-4 text-center">
          {[["0 Kč", "posudek zdarma"], ["~24 h", "průměrná odezva"], ["100%", "diskrétně"]].map((row, i) => (
            <div key={i} className="rounded-[24px] bg-white border border-line p-5">
              <div className="font-display text-2xl font-black text-blue">{row[0]}</div>
              <div className="text-slateMuted text-sm mt-1">{row[1]}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ---------- small presentational helpers ---------- */
function SectionTitle({ n, title, required, hint, error }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="inline-flex w-8 h-8 rounded-full bg-blue/10 text-blue items-center justify-center font-display font-black text-sm shrink-0">{n}</span>
      <h2 className="font-display text-xl md:text-2xl font-black text-ink">
        {title}{required && <span className="text-blue"> *</span>}
      </h2>
      {hint && <span className="text-xs text-slateMuted">({hint})</span>}
      {error && <span className="ml-auto text-xs text-red-600 font-semibold">{error}</span>}
    </div>
  );
}

function FieldLabel({ children }) {
  return <span className="block text-sm font-display font-semibold text-ink mb-2">{children}</span>;
}

function FieldError({ msg, testid }) {
  if (!msg) return null;
  return <span className="mt-1 block text-xs text-red-600" data-testid={testid}>{msg}</span>;
}

/* ---------- Success ---------- */
function SuccessCard({ data, onReset }) {
  const service = SERVICES.find((s) => s.slug === data.service);
  const slot = TIME_SLOTS.find((s) => s.value === data.slot);
  return (
    <motion.div
      key="success" data-testid="lead-success"
      initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }}
      className="relative mt-8 rounded-[40px] bg-white border border-line shadow-water p-10 md:p-14 text-center overflow-hidden"
    >
      <Bubbles count={14} />
      <div className="relative">
        <div className="mx-auto w-20 h-20 rounded-full bg-blue text-white flex items-center justify-center shadow-water">
          <Check className="w-10 h-10" strokeWidth={3} />
        </div>
        <h2 className="mt-6 font-display text-3xl md:text-4xl font-black text-ink">Poptávka odeslána!</h2>
        <p className="mt-3 text-slateMuted max-w-md mx-auto">
          Děkujeme{data.name ? `, ${data.name.split(" ")[0]}` : ""}. Posudek pro <b>{service?.title || "vybranou službu"}</b>
          {slot ? ` (${slot.label.toLowerCase()}${data.date ? ", " + formatDate(data.date) : ""})` : ""} připravíme do 24 hodin
          {data.email ? " a potvrzení jsme vám poslali e-mailem" : ""}.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 justify-center">
          <Button type="button" onClick={onReset} data-testid="lead-restart">
            Odeslat další <ArrowRight className="w-4 h-4" />
          </Button>
          <Button to="/" variant="secondary">
            <User className="w-4 h-4" /> Zpět na úvod
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
