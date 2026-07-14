import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight, ArrowLeft, Check, Phone, MessageCircle, Sparkles, Upload, X,
  Image as ImageIcon, Sun, Sunset, CloudSun, Clock, MapPin, ClipboardCheck, User,
  Calendar as CalendarIcon,
} from "lucide-react";
import * as Icons from "lucide-react";
import Img from "../components/Img";
import Seo from "../components/Seo";
import { SERVICES, CONTACT, waLink } from "../data/content";
import { CITIES } from "../data/cities";
import { toast, Toaster } from "sonner";
import api, { formatApiError } from "../lib/api";
import { trackEvent } from "../lib/analytics";
import { Calendar } from "../components/ui/calendar";
import { cs } from "date-fns/locale";

const MAX_PHOTOS = 5;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const STEPS = [
  { key: "service", label: "Služba",  title: "Co budeme čistit?",        icon: Sparkles },
  { key: "contact", label: "Kontakt", title: "Vaše kontaktní údaje",     icon: User },
  { key: "place",   label: "Místo",   title: "Kde to je?",               icon: MapPin },
  { key: "when",    label: "Termín",  title: "Kdy by se vám to hodilo?", icon: CalendarIcon },
  { key: "details", label: "Detail",  title: "Fotky a popis",            icon: ImageIcon },
  { key: "review",  label: "Shrnutí", title: "Zkontrolujte a odešlete",  icon: ClipboardCheck },
];
const N = STEPS.length;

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
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startedAt] = useState(() => Date.now());

  const [data, setData] = useState({
    service: "", city: "", customCity: "", address: "", area: "",
    date: null, slot: "", photos: [], message: "",
    name: "", phone: "", email: "", consent: false, website: "",
  });
  const update = (patch) => setData((d) => ({ ...d, ...patch }));

  const finalCity = data.city === "__other__"
    ? data.customCity.trim()
    : (CITIES.find((c) => c.slug === data.city)?.name || data.city);
  const emailBad = data.email.trim().length > 0 && !EMAIL_RE.test(data.email.trim());

  const stepValid = useMemo(() => {
    if (step === 0) return Boolean(data.service);
    if (step === 1) return data.name.trim().length > 0 && data.phone.trim().length >= 6 && !emailBad;
    if (step === 2) return Boolean(finalCity) && data.address.trim().length > 0;
    if (step === 5) return data.consent;
    return true;
  }, [step, data, finalCity, emailBad]);

  const hint = useMemo(() => {
    if (stepValid) return "";
    if (step === 0) return "Vyberte, co budeme čistit.";
    if (step === 1) return "Vyplňte jméno a telefon.";
    if (step === 2) return "Vyberte město a zadejte adresu.";
    if (step === 5) return "Potvrďte souhlas se zpracováním údajů.";
    return "";
  }, [stepValid, step]);

  const next = () => { if (stepValid) { setDirection(1); setStep((s) => Math.min(s + 1, N - 1)); } };
  const back = () => { setDirection(-1); setStep((s) => Math.max(s - 1, 0)); };

  const onPhotos = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - data.photos.length);
    e.target.value = "";
    const compressed = await Promise.all(files.map((f) => compressImage(f)));
    update({ photos: [...data.photos, ...compressed.filter(Boolean)] });
  };
  const removePhoto = (i) => update({ photos: data.photos.filter((_, idx) => idx !== i) });

  const submit = async () => {
    if (!stepValid || submitting) return;
    setSubmitting(true);
    try {
      await api.post("/lead", {
        name: data.name.trim(), phone: data.phone.trim(), email: data.email.trim() || null,
        service: data.service, city: finalCity, address: data.address.trim(),
        area_size: data.area.trim() || null, preferred_date: isoDate(data.date),
        preferred_time_slot: data.slot || null, message: data.message.trim() || null,
        photos: data.photos, consent: data.consent, website: data.website, started_at: startedAt,
      });
      trackEvent("generate_lead", { service: data.service, city: finalCity, has_photos: data.photos.length > 0 });
      setSuccess(true);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Nepodařilo se odeslat.");
    } finally { setSubmitting(false); }
  };

  const reset = () => {
    setSuccess(false); setStep(0); setDirection(1);
    setData({ service: "", city: "", customCity: "", address: "", area: "", date: null, slot: "", photos: [], message: "", name: "", phone: "", email: "", consent: false, website: "" });
  };

  return (
    <>
      <Seo
        title="Nezávazná poptávka — posudek zdarma | smyjemeto.cz"
        description="Pošlete nezávaznou poptávku krok po kroku. Posudek zdarma, ozveme se do 24 hodin s cenou i termínem."
        path="/poptavka"
      />
      <Toaster position="top-center" richColors />
      <h1 className="sr-only">Nezávazná poptávka — posudek zdarma</h1>

      <section
        className="relative flex flex-col overflow-hidden"
        style={{
          height: "calc(100dvh - 72px)",
          background: "radial-gradient(900px 500px at 10% 0%, rgba(34,211,238,0.16), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)",
        }}
      >
        <div className="container-x w-full max-w-5xl flex-1 min-h-0 flex flex-col py-4 md:py-6">
          {success ? (
            <div className="flex-1 min-h-0 overflow-y-auto flex items-center">
              <SuccessCard data={data} onReset={reset} />
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col rounded-[28px] bg-white border border-line shadow-soft overflow-hidden" data-testid="lead-form">
              {/* ---- header: progress + title + alt CTAs ---- */}
              <div className="shrink-0 px-5 md:px-8 pt-5 pb-4 border-b border-line">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-pill bg-blue/10 px-3 py-1 text-[11px] font-display font-bold text-blue">
                    <Sparkles className="w-3.5 h-3.5" /> POSUDEK ZDARMA
                  </span>
                  <div className="flex items-center gap-2">
                    <a href={waLink()} target="_blank" rel="noreferrer" data-testid="lead-whatsapp"
                      className="inline-flex items-center gap-1.5 rounded-pill bg-whatsapp text-white px-3 py-1.5 text-xs font-display font-semibold hover:-translate-y-0.5 transition-transform">
                      <MessageCircle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">WhatsApp</span>
                    </a>
                    <a href={CONTACT.phoneLink} data-testid="lead-phone"
                      className="inline-flex items-center gap-1.5 rounded-pill bg-mist text-ink px-3 py-1.5 text-xs font-display font-semibold hover:bg-line transition-colors">
                      <Phone className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Zavolat</span>
                    </a>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 md:gap-3">
                  {STEPS.map((s, i) => {
                    const done = i < step, active = i === step;
                    return (
                      <React.Fragment key={s.key}>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`inline-flex w-7 h-7 md:w-8 md:h-8 items-center justify-center rounded-full text-xs font-display font-bold transition-colors ${done ? "bg-blue text-white" : active ? "bg-aqua text-ink" : "bg-mist text-slateMuted"}`}>
                            {done ? <Check className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
                          </span>
                          <span className={`hidden lg:block text-xs font-display font-semibold ${active || done ? "text-ink" : "text-slateMuted"}`}>{s.label}</span>
                        </div>
                        {i < N - 1 && <div className={`flex-1 h-[3px] rounded-full ${i < step ? "bg-blue" : "bg-mist"}`} />}
                      </React.Fragment>
                    );
                  })}
                </div>

                <h2 className="mt-4 font-display text-xl md:text-2xl font-black text-ink">
                  {STEPS[step].title}
                  <span className="ml-2 text-sm font-semibold text-slateMuted">krok {step + 1} z {N}</span>
                </h2>
              </div>

              {/* ---- content (scrolls internally only if needed) ---- */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 md:px-8 py-5">
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={step} custom={direction}
                    initial={{ opacity: 0, x: direction * 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -30 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    data-testid={`wizard-step-${STEPS[step].key}`}
                  >
                    {step === 0 && <StepService data={data} update={update} onAdvance={next} />}
                    {step === 1 && <StepContact data={data} update={update} emailBad={emailBad} />}
                    {step === 2 && <StepPlace data={data} update={update} />}
                    {step === 3 && <StepWhen data={data} update={update} />}
                    {step === 4 && <StepDetails data={data} update={update} onPhotos={onPhotos} removePhoto={removePhoto} />}
                    {step === 5 && <StepReview data={data} update={update} finalCity={finalCity} />}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* ---- pinned footer nav ---- */}
              <div className="shrink-0 px-5 md:px-8 py-4 border-t border-line bg-white flex items-center justify-between gap-3">
                <button type="button" data-testid="wizard-back" onClick={back} disabled={step === 0}
                  className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-5 py-2.5 font-display font-semibold disabled:opacity-40 hover:border-blue hover:text-blue transition-colors">
                  <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Zpět</span>
                </button>

                {hint && <span className="hidden md:block text-xs text-slateMuted text-center flex-1" data-testid="wizard-hint">{hint}</span>}

                {step < N - 1 ? (
                  <button type="button" data-testid="wizard-next" onClick={next} disabled={!stepValid}
                    className="relative inline-flex items-center gap-2 rounded-pill bg-blue text-white px-7 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-40 transition-colors group">
                    <span className="absolute inset-0 rounded-pill bg-aqua/40 blur-xl opacity-60 group-hover:opacity-100 transition-opacity -z-0" />
                    <span className="relative">Pokračovat</span> <ArrowRight className="w-5 h-5 relative" />
                  </button>
                ) : (
                  <button type="button" data-testid="wizard-submit" onClick={submit} disabled={!stepValid || submitting}
                    className="relative inline-flex items-center gap-2 rounded-pill bg-blue text-white px-7 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-50 transition-colors group">
                    <span className="absolute inset-0 rounded-pill bg-aqua/40 blur-xl opacity-60 group-hover:opacity-100 transition-opacity -z-0" />
                    <span className="relative">{submitting ? "Odesílám…" : "Odeslat poptávku"}</span> <Check className="w-5 h-5 relative" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* honeypot */}
        <input type="text" name="website" autoComplete="off" tabIndex={-1}
          value={data.website} onChange={(e) => update({ website: e.target.value })}
          className="hidden" aria-hidden="true" />
      </section>
    </>
  );
}

/* ---------- Step: Service ---------- */
function StepService({ data, update, onAdvance }) {
  return (
    <div>
      <p className="text-sm text-slateMuted mb-4">Vyberte jeden hlavní povrch. Detaily upřesníte dál.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {SERVICES.map((s) => {
          const selected = data.service === s.slug;
          return (
            <button type="button" key={s.slug} data-testid={`option-service-${s.slug}`}
              onClick={() => { update({ service: s.slug }); }}
              onDoubleClick={onAdvance}
              className={`relative text-left rounded-[18px] border-2 overflow-hidden transition-all group ${selected ? "border-blue bg-blue/5 shadow-water" : "border-line bg-white hover:border-blue/40 hover:-translate-y-0.5"}`}>
              <div className="aspect-[16/10] overflow-hidden">
                <Img src={s.image} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div className="p-2.5 flex items-center gap-2">
                <span className={`inline-flex w-7 h-7 rounded-full items-center justify-center shrink-0 ${selected ? "bg-blue text-white" : "bg-blue/10 text-blue"}`}>
                  <Lucide name={s.icon} className="w-4 h-4" />
                </span>
                <h3 className="font-display font-bold text-ink text-sm leading-tight">{s.title}</h3>
              </div>
              {selected && <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-blue text-white flex items-center justify-center shadow-water"><Check className="w-3.5 h-3.5" /></span>}
            </button>
          );
        })}
        <button type="button" data-testid="option-service-jine"
          onClick={() => update({ service: "jine" })}
          className={`rounded-[18px] border-2 border-dashed flex flex-col items-center justify-center p-4 min-h-[120px] transition-all ${data.service === "jine" ? "border-blue bg-blue/5" : "border-line bg-white hover:border-blue/40"}`}>
          <Sparkles className="w-5 h-5 text-blue" />
          <p className="font-display font-bold text-ink text-sm mt-1.5">Něco jiného</p>
        </button>
      </div>
    </div>
  );
}

/* ---------- Step: Contact ---------- */
function StepContact({ data, update, emailBad }) {
  const inputCls = (bad) => `w-full rounded-2xl border bg-white px-4 py-3 outline-none transition-colors ${bad ? "border-red-400 focus:border-red-500" : "border-line focus:border-blue"}`;
  const phoneBad = data.phone.trim().length > 0 && data.phone.trim().length < 6;
  return (
    <div>
      <p className="text-sm text-slateMuted mb-4">Použijeme jen k zaslání posudku a domluvě termínu. Nikam jinam.</p>
      <div className="grid sm:grid-cols-2 gap-4 max-w-3xl">
        <label className="block">
          <Lbl>Jméno a příjmení *</Lbl>
          <input data-testid="input-name" type="text" value={data.name} onChange={(e) => update({ name: e.target.value })}
            className={inputCls(false)} placeholder="Jan Novák" aria-required="true" />
        </label>
        <label className="block">
          <Lbl>Telefon *</Lbl>
          <input data-testid="input-phone" type="tel" inputMode="tel" value={data.phone} onChange={(e) => update({ phone: e.target.value })}
            className={inputCls(phoneBad)} placeholder="+420 …" aria-required="true" aria-invalid={phoneBad} />
          {phoneBad && <Err testid="error-phone">Zadejte platné telefonní číslo.</Err>}
        </label>
        <label className="block sm:col-span-2">
          <Lbl>E-mail (volitelné — pošleme na něj potvrzení)</Lbl>
          <input data-testid="input-email" type="email" inputMode="email" value={data.email} onChange={(e) => update({ email: e.target.value })}
            className={inputCls(emailBad)} placeholder="jan@email.cz" aria-invalid={emailBad} />
          {emailBad && <Err testid="error-email">Zkontrolujte formát e-mailu.</Err>}
        </label>
      </div>
    </div>
  );
}

/* ---------- Step: Place ---------- */
function StepPlace({ data, update }) {
  return (
    <div>
      <p className="text-sm text-slateMuted mb-4">Vyberte město a zadejte adresu, ať víme, kam přijet.</p>
      <div className="flex flex-wrap gap-2">
        {CITIES.map((c) => {
          const selected = data.city === c.slug;
          return (
            <button type="button" key={c.slug} data-testid={`option-city-${c.slug}`}
              onClick={() => update({ city: c.slug, customCity: "" })}
              className={`rounded-pill px-4 py-2.5 text-sm font-display font-semibold transition-colors ${selected ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"}`}>
              {c.name}
            </button>
          );
        })}
        <button type="button" data-testid="option-city-other" onClick={() => update({ city: "__other__" })}
          className={`rounded-pill px-4 py-2.5 text-sm font-display font-semibold transition-colors ${data.city === "__other__" ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"}`}>
          Jiné město…
        </button>
      </div>
      {data.city === "__other__" && (
        <input data-testid="input-custom-city" type="text" value={data.customCity} onChange={(e) => update({ customCity: e.target.value })}
          placeholder="Název obce" className="mt-3 w-full max-w-md rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors" />
      )}
      <div className="mt-5 grid sm:grid-cols-2 gap-4 max-w-3xl">
        <label className="block">
          <Lbl>Adresa (ulice a č.p.) *</Lbl>
          <input data-testid="input-address" type="text" value={data.address} onChange={(e) => update({ address: e.target.value })}
            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors" placeholder="Hlavní 123" aria-required="true" />
        </label>
        <label className="block">
          <Lbl>Přibližná plocha (volitelné)</Lbl>
          <input data-testid="input-area" type="text" value={data.area} onChange={(e) => update({ area: e.target.value })}
            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors" placeholder="např. 120 m²" />
        </label>
      </div>
    </div>
  );
}

/* ---------- Step: When ---------- */
function StepWhen({ data, update }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return (
    <div>
      <p className="text-sm text-slateMuted mb-4">Vyberte den i část dne — termín pak společně potvrdíme. (volitelné)</p>
      <div className="grid md:grid-cols-2 gap-5 max-w-3xl">
        <div className="rounded-[22px] border border-line bg-white p-2 md:p-3 flex justify-center">
          <Calendar mode="single" selected={data.date} onSelect={(d) => update({ date: d || null })}
            locale={cs} weekStartsOn={1} disabled={(d) => d < today}
            classNames={{
              day_selected: "bg-blue text-white hover:bg-blue focus:bg-blue rounded-full",
              day_today: "text-blue font-bold",
              day: "h-8 w-8 p-0 font-normal aria-selected:opacity-100 rounded-full hover:bg-mist transition-colors",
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
                  className={`rounded-[16px] border-2 p-3 text-left transition-all ${selected ? "border-blue bg-blue/5 shadow-water" : "border-line bg-white hover:border-blue/40"}`}>
                  <s.icon className={`w-5 h-5 ${selected ? "text-blue" : "text-slateMuted"}`} />
                  <p className="mt-1.5 font-display font-bold text-ink text-sm">{s.label}</p>
                  <p className="text-xs text-slateMuted">{s.hint}</p>
                </button>
              );
            })}
          </div>
          {data.date && (
            <div className="mt-4 rounded-[16px] bg-blue/5 border border-blue/20 p-3 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-blue" />
              <p className="text-sm text-ink"><b>Vybráno:</b> {formatDate(data.date)}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Step: Details ---------- */
function StepDetails({ data, update, onPhotos, removePhoto }) {
  return (
    <div>
      <p className="text-sm text-slateMuted mb-3">Fotky znečištění a krátký popis nám pomůžou poslat přesnější cenu. (volitelné, max {MAX_PHOTOS})</p>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 max-w-2xl">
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
      <label className="block mt-4 max-w-2xl">
        <Lbl>Krátký popis</Lbl>
        <textarea data-testid="input-message" rows={3} value={data.message} onChange={(e) => update({ message: e.target.value })}
          className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors resize-none"
          placeholder="Materiál povrchu, stupeň znečištění, přístup k vodě / elektřině…" />
      </label>
    </div>
  );
}

/* ---------- Step: Review ---------- */
function StepReview({ data, update, finalCity }) {
  const service = SERVICES.find((s) => s.slug === data.service);
  const cityName = CITIES.find((c) => c.slug === data.city)?.name || finalCity;
  const slot = TIME_SLOTS.find((s) => s.value === data.slot);
  return (
    <div data-testid="wizard-review" className="max-w-3xl">
      <div className="rounded-[20px] border border-line bg-mist/40 p-4 md:p-5 grid sm:grid-cols-2 gap-x-6 gap-y-3">
        <Row label="Služba" value={service?.title || (data.service === "jine" ? "Jiné" : "—")} />
        <Row label="Jméno" value={data.name || "—"} />
        <Row label="Místo" value={[cityName, data.address].filter(Boolean).join(", ") || "—"} />
        <Row label="Telefon" value={data.phone || "—"} />
        <Row label="Termín" value={[data.date ? formatDate(data.date) : null, slot?.label].filter(Boolean).join(" · ") || "—"} />
        <Row label="E-mail" value={data.email || "—"} />
        <Row label="Plocha" value={data.area || "—"} />
        <Row label="Fotek" value={String(data.photos.length)} />
        {data.message && <div className="sm:col-span-2"><Row label="Popis" value={data.message} /></div>}
      </div>

      <label className="mt-4 flex items-start gap-3 cursor-pointer" data-testid="field-consent">
        <input type="checkbox" checked={data.consent} onChange={(e) => update({ consent: e.target.checked })} data-testid="input-consent"
          required aria-required="true" className="mt-1 w-5 h-5 accent-[#0099DB] cursor-pointer" />
        <span className="text-sm text-slateMuted">
          Souhlasím se zpracováním osobních údajů pro účely kontaktování ohledně poptávky.
          Více v <a href="/gdpr" target="_blank" className="text-blue underline">GDPR</a>.
        </span>
      </label>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-xs font-display font-semibold text-slateMuted uppercase tracking-wide w-20 shrink-0">{label}</span>
      <span className="text-ink text-sm whitespace-pre-wrap break-words">{value}</span>
    </div>
  );
}

function Lbl({ children }) {
  return <span className="block text-sm font-display font-semibold text-ink mb-2">{children}</span>;
}
function Err({ children, testid }) {
  return <span className="mt-1 block text-xs text-red-600" data-testid={testid}>{children}</span>;
}

/* ---------- Success ---------- */
function SuccessCard({ data, onReset }) {
  const service = SERVICES.find((s) => s.slug === data.service);
  const slot = TIME_SLOTS.find((s) => s.value === data.slot);
  return (
    <motion.div
      key="success" data-testid="lead-success"
      initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}
      className="relative w-full rounded-[32px] bg-white border border-line shadow-water p-8 md:p-12 text-center overflow-hidden"
    >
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
        <button onClick={onReset} data-testid="lead-restart"
          className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-6 py-3 font-display font-semibold shadow-water hover:bg-ink transition-colors">
          Odeslat další <ArrowRight className="w-4 h-4" />
        </button>
        <a href="/" className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-6 py-3 font-display font-semibold hover:border-blue hover:text-blue transition-colors">
          Zpět na úvod
        </a>
      </div>
    </motion.div>
  );
}
