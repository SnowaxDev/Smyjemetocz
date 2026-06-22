import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight, ArrowLeft, Check, Phone, MessageCircle, Sparkles, Upload, X,
  Image as ImageIcon, Sun, Sunset, CloudSun, Clock, MapPin, ClipboardCheck, User, Calendar as CalendarIcon,
} from "lucide-react";
import * as Icons from "lucide-react";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import Seo from "../components/Seo";
import { SERVICES, CONTACT, waLink } from "../data/content";
import { CITIES } from "../data/cities";
import { toast, Toaster } from "sonner";
import api, { formatApiError } from "../lib/api";
import { Calendar } from "../components/ui/calendar";
import { cs } from "date-fns/locale";

const MAX_PHOTOS = 5;
const STEP_COUNT = 6;

const STEPS = [
  { id: 0, key: "service",  label: "Služba",   short: "Co čistíme", icon: Sparkles },
  { id: 1, key: "place",    label: "Místo",    short: "Kde to je",  icon: MapPin },
  { id: 2, key: "when",     label: "Termín",   short: "Kdy se hodí",icon: CalendarIcon },
  { id: 3, key: "details",  label: "Detail",   short: "Fotky a popis", icon: ImageIcon },
  { id: 4, key: "contact",  label: "Kontakt",  short: "Vaše údaje", icon: User },
  { id: 5, key: "review",   label: "Shrnutí",  short: "Potvrdit",   icon: ClipboardCheck },
];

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

const formatDate = (d) => d ? d.toLocaleDateString("cs-CZ", { day:"numeric", month:"long", year:"numeric" }) : "";
const isoDate = (d) => d ? d.toISOString().split("T")[0] : null;

export default function PoptavkaPage() {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startedAt] = useState(() => Date.now());

  const [data, setData] = useState({
    service: "",
    city: "",
    customCity: "",
    address: "",
    area: "",
    date: null,
    slot: "",
    photos: [],
    message: "",
    name: "",
    phone: "",
    email: "",
    consent: false,
    website: "",
  });

  const update = (patch) => setData((d) => ({ ...d, ...patch }));

  const stepValid = useMemo(() => {
    if (step === 0) return Boolean(data.service);
    if (step === 1) {
      const finalCity = data.city === "__other__" ? data.customCity.trim() : data.city;
      return Boolean(finalCity);
    }
    if (step === 2) return Boolean(data.slot); // date optional, slot required (flexible OK)
    if (step === 3) return true; // optional
    if (step === 4) return data.phone.trim().length >= 6 && data.consent;
    return true;
  }, [step, data]);

  const stepHint = useMemo(() => {
    if (stepValid) return "";
    if (step === 0) return "Vyberte jednu službu.";
    if (step === 1) return "Vyberte město, nebo zadejte vlastní obec.";
    if (step === 2) return "Vyberte část dne.";
    if (step === 4) return "Vyplňte telefon a potvrďte souhlas se zpracováním údajů.";
    return "";
  }, [stepValid, step]);

  const next = () => {
    if (!stepValid) return;
    setDirection(1);
    setStep((s) => Math.min(s + 1, STEP_COUNT - 1));
  };
  const back = () => {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  };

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
      const finalCity = data.city === "__other__" ? data.customCity.trim() : data.city;
      await api.post("/lead", {
        name: data.name || null,
        phone: data.phone,
        email: data.email || null,
        service: data.service,
        city: finalCity || null,
        address: data.address || null,
        area_size: data.area || null,
        preferred_date: isoDate(data.date),
        preferred_time_slot: data.slot || null,
        message: data.message || null,
        photos: data.photos,
        consent: data.consent,
        website: data.website,
        started_at: startedAt,
      });
      setSuccess(true);
    } catch (err) {
      const msg = formatApiError(err.response?.data?.detail) || "Nepodařilo se odeslat.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSuccess(false); setStep(0); setDirection(1);
    setData({ service: "", city: "", customCity: "", address: "", area: "", date: null, slot: "", photos: [], message: "", name: "", phone: "", email: "", consent: false, website: "" });
  };

  return (
    <>
      <Seo
        title="Nezávazná poptávka — posudek zdarma | smyjemeto.cz"
        description="Pošlete poptávku krok po kroku: vyberte službu, místo a termín, přidejte fotky. Posudek zdarma a nezávazně, ozveme se do 24 hodin."
        path="/poptavka"
      />
      <Toaster position="top-center" richColors />
      <section
        className="relative overflow-hidden min-h-[calc(100vh-72px)]"
        style={{ background: "radial-gradient(900px 500px at 10% 0%, rgba(34,211,238,0.18), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
      >
        <Bubbles count={12} />
        <div className="container-x py-10 md:py-16 max-w-4xl">
          {!success && (
            <BlurFade>
              <div className="text-center">
                <span className="inline-flex items-center gap-2 rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">
                  <Sparkles className="w-3.5 h-3.5"/> NEZÁVAZNÁ REZERVACE
                </span>
                <h1 className="mt-5 font-display text-3xl sm:text-4xl md:text-5xl font-black text-ink">
                  Posudek zdarma — <span className="text-blue">krok po kroku</span>.
                </h1>
                <p className="mt-3 text-slateMuted">{STEPS[step].short} · krok {step + 1} z {STEP_COUNT}</p>
              </div>
            </BlurFade>
          )}

          {!success && <Progress step={step} />}

          <AnimatePresence mode="wait">
            {success ? (
              <SuccessCard key="success" data={data} onReset={reset} />
            ) : (
              <motion.div
                key={step}
                initial={{ opacity: 0, x: direction * 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -40 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="mt-8 rounded-[32px] bg-white border border-line shadow-soft p-6 md:p-10"
                data-testid={`wizard-step-${STEPS[step].key}`}
              >
                {step === 0 && <StepService data={data} update={update} />}
                {step === 1 && <StepPlace data={data} update={update} />}
                {step === 2 && <StepWhen data={data} update={update} />}
                {step === 3 && <StepDetails data={data} update={update} onPhotos={onPhotos} removePhoto={removePhoto} />}
                {step === 4 && <StepContact data={data} update={update} />}
                {step === 5 && <StepReview data={data} />}

                <div className="mt-8 flex flex-wrap gap-3 items-center justify-between">
                  <button
                    type="button"
                    data-testid="wizard-back"
                    onClick={back}
                    disabled={step === 0}
                    className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-5 py-2.5 font-display font-semibold disabled:opacity-40 hover:border-blue hover:text-blue transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4"/> Zpět
                  </button>

                  {step < STEP_COUNT - 1 ? (
                    <button
                      type="button"
                      data-testid="wizard-next"
                      onClick={next}
                      disabled={!stepValid}
                      className="relative inline-flex items-center gap-2 rounded-pill bg-blue text-white px-7 py-3 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-40 transition-colors group"
                    >
                      <span className="absolute inset-0 rounded-pill bg-aqua/40 blur-xl opacity-70 group-hover:opacity-100 transition-opacity -z-0"/>
                      <span className="relative">Pokračovat</span>
                      <ArrowRight className="w-5 h-5 relative"/>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="wizard-submit"
                      onClick={submit}
                      disabled={submitting}
                      className="relative inline-flex items-center gap-2 rounded-pill bg-blue text-white px-8 py-3 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors group"
                    >
                      <span className="absolute inset-0 rounded-pill bg-aqua/40 blur-xl opacity-70 group-hover:opacity-100 transition-opacity -z-0"/>
                      <span className="relative">{submitting ? "Odesílám…" : "Odeslat rezervaci"}</span>
                      <Check className="w-5 h-5 relative"/>
                    </button>
                  )}
                </div>

                {stepHint && (
                  <p className="mt-3 text-sm text-slateMuted text-right" role="status" data-testid="wizard-hint">
                    {stepHint}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {!success && (
            <div className="mt-8 flex flex-wrap gap-3 justify-center text-sm">
              <a href={waLink()} target="_blank" rel="noreferrer" data-testid="wizard-whatsapp"
                className="inline-flex items-center gap-2 rounded-pill bg-[#25D366] text-white px-5 py-2.5 font-display font-semibold hover:-translate-y-0.5 transition-transform">
                <MessageCircle className="w-4 h-4"/> Raději přes WhatsApp
              </a>
              <a href={CONTACT.phoneLink} data-testid="wizard-phone"
                className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-5 py-2.5 font-display font-semibold hover:border-blue hover:text-blue transition-colors">
                <Phone className="w-4 h-4"/> Zavolat
              </a>
            </div>
          )}
        </div>
        <WaveDivider fill="#E8EEF2" />
      </section>

      {/* Hidden honeypot at root */}
      <input type="text" name="website" autoComplete="off" tabIndex={-1}
        value={data.website} onChange={(e)=>update({ website: e.target.value })}
        className="hidden" aria-hidden="true"/>

      <section className="bg-mist">
        <div className="container-x py-10 grid sm:grid-cols-3 gap-4 text-center">
          {[
            ["0 Kč", "posudek zdarma"],
            ["~24 h", "průměrná odezva"],
            ["100%", "diskrétně"],
          ].map((row, i) => (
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

/* ---------- Progress ---------- */
function Progress({ step }) {
  const pct = ((step + 1) / STEP_COUNT) * 100;
  return (
    <div className="mt-8" data-testid="wizard-progress">
      <div className="h-2 rounded-pill bg-mist overflow-hidden">
        <motion.div
          className="h-full rounded-pill"
          style={{ background: "linear-gradient(90deg,#0099DB,#22D3EE)" }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      <div className="mt-3 hidden md:flex justify-between">
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <div key={s.key} className="flex items-center gap-2">
              <span className={`inline-flex w-7 h-7 items-center justify-center rounded-full text-xs font-display font-bold ${
                done ? "bg-blue text-white" : active ? "bg-aqua text-ink" : "bg-mist text-slateMuted"
              }`}>
                {done ? <Check className="w-3.5 h-3.5"/> : i + 1}
              </span>
              <span className={`text-xs font-display font-semibold ${active || done ? "text-ink" : "text-slateMuted"}`}>{s.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Step 1: Service ---------- */
function StepService({ data, update }) {
  return (
    <div>
      <StepHeader title="Co budeme čistit?" subtitle="Vyberte jeden hlavní povrch. Detaily upřesníte později." />
      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
        {SERVICES.map((s) => {
          const selected = data.service === s.slug;
          return (
            <button
              type="button"
              key={s.slug}
              data-testid={`option-service-${s.slug}`}
              onClick={() => update({ service: s.slug })}
              className={`relative text-left rounded-[24px] border-2 transition-all overflow-hidden group ${
                selected ? "border-blue bg-blue/5 shadow-water" : "border-line bg-white hover:border-blue/40 hover:-translate-y-0.5"
              }`}
            >
              <div className="aspect-[16/9] overflow-hidden">
                <img src={s.image} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"/>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex w-8 h-8 rounded-full items-center justify-center ${selected ? "bg-blue text-white" : "bg-blue/10 text-blue"}`}>
                    <Lucide name={s.icon} className="w-4 h-4"/>
                  </span>
                  <h3 className="font-display font-bold text-ink">{s.title}</h3>
                </div>
              </div>
              {selected && <span className="absolute top-3 right-3 w-7 h-7 rounded-full bg-blue text-white flex items-center justify-center shadow-water"><Check className="w-4 h-4"/></span>}
            </button>
          );
        })}
        <button
          type="button"
          data-testid="option-service-jine"
          onClick={() => update({ service: "jine" })}
          className={`rounded-[24px] border-2 border-dashed flex flex-col items-center justify-center p-6 transition-all ${
            data.service === "jine" ? "border-blue bg-blue/5" : "border-line bg-white hover:border-blue/40"
          }`}
        >
          <Sparkles className="w-6 h-6 text-blue"/>
          <p className="font-display font-bold text-ink mt-2">Něco jiného</p>
          <p className="text-xs text-slateMuted mt-1">Upřesníte v dalším kroku</p>
        </button>
      </div>
    </div>
  );
}

/* ---------- Step 2: Place ---------- */
function StepPlace({ data, update }) {
  return (
    <div>
      <StepHeader title="Kde se to nachází?" subtitle="Stačí město. Adresu zadávat nemusíte."/>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {CITIES.map((c) => {
          const selected = data.city === c.slug;
          return (
            <button
              type="button"
              key={c.slug}
              data-testid={`option-city-${c.slug}`}
              onClick={() => update({ city: c.slug, customCity: "" })}
              className={`rounded-pill px-4 py-2.5 text-sm font-display font-semibold transition-colors ${
                selected ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"
              }`}
            >
              {c.name}
            </button>
          );
        })}
        <button
          type="button"
          data-testid="option-city-other"
          onClick={() => update({ city: "__other__" })}
          className={`rounded-pill px-4 py-2.5 text-sm font-display font-semibold transition-colors ${
            data.city === "__other__" ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"
          }`}
        >
          Jiné město…
        </button>
      </div>

      {data.city === "__other__" && (
        <input
          data-testid="input-custom-city"
          type="text"
          value={data.customCity}
          onChange={(e) => update({ customCity: e.target.value })}
          placeholder="Název obce"
          className="mt-4 w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors"
        />
      )}

      <div className="mt-6 grid sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="block text-sm font-display font-semibold text-ink mb-2">Adresa / ulice (volitelné)</span>
          <input
            data-testid="input-address"
            type="text" value={data.address} onChange={(e) => update({ address: e.target.value })}
            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors"
            placeholder="Hlavní 123"
          />
        </label>
        <label className="block">
          <span className="block text-sm font-display font-semibold text-ink mb-2">Plocha (volitelné)</span>
          <input
            data-testid="input-area"
            type="text" value={data.area} onChange={(e) => update({ area: e.target.value })}
            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors"
            placeholder="např. 120 m²"
          />
        </label>
      </div>
    </div>
  );
}

/* ---------- Step 3: When ---------- */
function StepWhen({ data, update }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return (
    <div>
      <StepHeader title="Kdy by se vám to hodilo?" subtitle="Vyberte den i část dne — termín pak společně potvrdíme."/>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-[24px] border border-line bg-white p-3 md:p-5 flex justify-center">
          <Calendar
            mode="single"
            selected={data.date}
            onSelect={(d) => update({ date: d || null })}
            locale={cs}
            weekStartsOn={1}
            disabled={(d) => d < today}
            data-testid="wizard-calendar"
            classNames={{
              day_selected: "bg-blue text-white hover:bg-blue focus:bg-blue rounded-full",
              day_today: "text-blue font-bold",
              day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 rounded-full hover:bg-mist transition-colors",
              caption_label: "text-sm font-display font-bold capitalize",
            }}
          />
        </div>
        <div>
          <p className="text-sm font-display font-semibold text-ink mb-3">Část dne *</p>
          <div className="grid grid-cols-2 gap-3">
            {TIME_SLOTS.map((s) => {
              const selected = data.slot === s.value;
              return (
                <button
                  type="button"
                  key={s.value}
                  data-testid={`option-slot-${s.value}`}
                  onClick={() => update({ slot: s.value })}
                  className={`rounded-[20px] border-2 p-4 text-left transition-all ${
                    selected ? "border-blue bg-blue/5 shadow-water" : "border-line bg-white hover:border-blue/40"
                  }`}
                >
                  <s.icon className={`w-5 h-5 ${selected ? "text-blue" : "text-slateMuted"}`} />
                  <p className="mt-2 font-display font-bold text-ink">{s.label}</p>
                  <p className="text-xs text-slateMuted mt-0.5">{s.hint}</p>
                </button>
              );
            })}
          </div>
          {data.date && (
            <div className="mt-5 rounded-[20px] bg-blue/5 border border-blue/20 p-4 flex items-center gap-3">
              <CalendarIcon className="w-5 h-5 text-blue"/>
              <p className="text-sm text-ink"><b>Vybráno:</b> {formatDate(data.date)}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Step 4: Details ---------- */
function StepDetails({ data, update, onPhotos, removePhoto }) {
  return (
    <div>
      <StepHeader title="Detail zakázky" subtitle="Fotky znečištění a krátký popis nám pomůžou poslat přesnější cenu."/>
      <p className="text-sm font-display font-semibold text-ink mb-2">Fotky (volitelné, max {MAX_PHOTOS})</p>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
        {data.photos.map((src, i) => (
          <div key={i} className="relative aspect-square rounded-2xl overflow-hidden border border-line bg-mist">
            <img src={src} alt={`Foto ${i+1}`} className="w-full h-full object-cover"/>
            <button type="button" data-testid={`remove-photo-${i}`} onClick={() => removePhoto(i)}
              className="absolute top-1 right-1 w-7 h-7 rounded-full bg-white/95 text-ink flex items-center justify-center shadow-soft" aria-label="Odebrat">
              <X className="w-3.5 h-3.5"/>
            </button>
          </div>
        ))}
        {data.photos.length < MAX_PHOTOS && (
          <label data-testid="photo-dropzone" className="aspect-square rounded-2xl border-2 border-dashed border-line bg-mist/30 hover:bg-mist hover:border-blue/40 transition-colors cursor-pointer flex flex-col items-center justify-center text-slateMuted text-xs">
            <Upload className="w-5 h-5 mb-1"/>
            Nahrát
            <input type="file" accept="image/*" multiple className="hidden" onChange={onPhotos} data-testid="input-photos"/>
          </label>
        )}
      </div>

      <label className="block mt-6">
        <span className="block text-sm font-display font-semibold text-ink mb-2">Krátký popis (volitelné)</span>
        <textarea
          data-testid="input-message"
          rows={4} value={data.message} onChange={(e) => update({ message: e.target.value })}
          className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors resize-none"
          placeholder="Materiál povrchu, stupeň znečištění, přístup k vodě / elektřině…"
        />
      </label>
    </div>
  );
}

/* ---------- Step 5: Contact ---------- */
function StepContact({ data, update }) {
  const phone = data.phone.trim();
  const phoneInvalid = phone.length > 0 && phone.length < 6;
  const emailInvalid = data.email.trim().length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email.trim());
  return (
    <div>
      <StepHeader title="Jak vás zastihneme?" subtitle="Použijeme jen k zaslání posudku a domluvě termínu. Nikam jinam."/>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block sm:col-span-2">
          <span className="block text-sm font-display font-semibold text-ink mb-2">Jméno (volitelné)</span>
          <input
            data-testid="input-name"
            type="text" value={data.name} onChange={(e) => update({ name: e.target.value })}
            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors" placeholder="Jan Novák"/>
        </label>
        <label className="block">
          <span className="block text-sm font-display font-semibold text-ink mb-2">Telefon *</span>
          <input
            data-testid="input-phone"
            type="tel" inputMode="tel" required aria-required="true" aria-invalid={phoneInvalid}
            value={data.phone} onChange={(e) => update({ phone: e.target.value })}
            className={`w-full rounded-2xl border bg-white px-4 py-3 outline-none transition-colors ${phoneInvalid ? "border-red-400 focus:border-red-500" : "border-line focus:border-blue"}`}
            placeholder="+420 …"/>
          {phoneInvalid && <span className="mt-1 block text-xs text-red-600" data-testid="error-phone">Zadejte platné telefonní číslo.</span>}
        </label>
        <label className="block">
          <span className="block text-sm font-display font-semibold text-ink mb-2">E-mail (volitelné)</span>
          <input
            data-testid="input-email"
            type="email" inputMode="email" aria-invalid={emailInvalid}
            value={data.email} onChange={(e) => update({ email: e.target.value })}
            className={`w-full rounded-2xl border bg-white px-4 py-3 outline-none transition-colors ${emailInvalid ? "border-red-400 focus:border-red-500" : "border-line focus:border-blue"}`}
            placeholder="jan@email.cz"/>
          {emailInvalid && <span className="mt-1 block text-xs text-red-600" data-testid="error-email">Zkontrolujte formát e-mailu.</span>}
        </label>
      </div>

      <label className="mt-5 flex items-start gap-3 cursor-pointer" data-testid="field-consent">
        <input type="checkbox" checked={data.consent} onChange={(e) => update({ consent: e.target.checked })} data-testid="input-consent"
          required aria-required="true"
          className="mt-1 w-5 h-5 accent-[#0099DB] cursor-pointer"/>
        <span className="text-sm text-slateMuted">
          Souhlasím se zpracováním osobních údajů pro účely kontaktování ohledně poptávky.
          Více v <a href="/gdpr" target="_blank" className="text-blue underline">GDPR</a>.
        </span>
      </label>
    </div>
  );
}

/* ---------- Step 6: Review ---------- */
function StepReview({ data }) {
  const service = SERVICES.find((s) => s.slug === data.service);
  const finalCity = data.city === "__other__" ? data.customCity : (CITIES.find((c) => c.slug === data.city)?.name || data.city);
  const slot = TIME_SLOTS.find((s) => s.value === data.slot);
  return (
    <div data-testid="wizard-review">
      <StepHeader title="Zkontrolujte rezervaci" subtitle="Vše vypadá dobře? Pošleme vám potvrzení a brzy se ozveme."/>
      <div className="rounded-[24px] border border-line bg-mist/40 p-5 md:p-6 space-y-4">
        <Row label="Služba" value={service?.title || (data.service === "jine" ? "Jiné" : "—")} />
        <Row label="Místo" value={[finalCity, data.address].filter(Boolean).join(", ") || "—"} />
        <Row label="Plocha" value={data.area || "—"} />
        <Row label="Termín" value={[data.date ? formatDate(data.date) : "—", slot?.label].filter(Boolean).join(" · ") || "—"} />
        <Row label="Fotek" value={String(data.photos.length)} />
        {data.photos.length > 0 && (
          <div className="grid grid-cols-5 gap-2">
            {data.photos.map((src, i) => (
              <img key={i} src={src} alt={`Foto ${i+1}`} className="aspect-square w-full object-cover rounded-xl border border-line"/>
            ))}
          </div>
        )}
        <Row label="Popis" value={data.message || "—"} />
        <div className="border-t border-line pt-4">
          <Row label="Jméno" value={data.name || "—"} />
          <Row label="Telefon" value={data.phone || "—"} />
          <Row label="E-mail" value={data.email || "—"} />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
      <span className="text-xs font-display font-semibold text-slateMuted uppercase tracking-wide w-32 shrink-0">{label}</span>
      <span className="text-ink whitespace-pre-wrap break-words">{value}</span>
    </div>
  );
}

function StepHeader({ title, subtitle }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl md:text-3xl font-black text-ink">{title}</h2>
      {subtitle && <p className="text-slateMuted mt-1">{subtitle}</p>}
    </div>
  );
}

/* ---------- Success ---------- */
function SuccessCard({ data, onReset }) {
  const service = SERVICES.find((s) => s.slug === data.service);
  const slot = TIME_SLOTS.find((s) => s.value === data.slot);
  return (
    <motion.div
      key="success"
      data-testid="lead-success"
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="relative mt-8 rounded-[40px] bg-white border border-line shadow-water p-10 md:p-14 text-center overflow-hidden"
    >
      <Bubbles count={14}/>
      <div className="relative">
        <div className="mx-auto w-20 h-20 rounded-full bg-blue text-white flex items-center justify-center shadow-water">
          <Check className="w-10 h-10" strokeWidth={3}/>
        </div>
        <h2 className="mt-6 font-display text-3xl md:text-4xl font-black text-ink">Rezervace odeslána!</h2>
        <p className="mt-3 text-slateMuted max-w-md mx-auto">
          Děkujeme. Posudek pro <b>{service?.title || "vybranou službu"}</b>
          {slot ? ` (${slot.label.toLowerCase()}${data.date ? ", " + formatDate(data.date) : ""})` : ""} připravíme do 24 hodin.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 justify-center">
          <button
            onClick={onReset}
            data-testid="wizard-restart"
            className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-6 py-3 font-display font-semibold shadow-water hover:bg-ink transition-colors"
          >
            Odeslat další <ArrowRight className="w-4 h-4"/>
          </button>
          <a href="/" className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-6 py-3 font-display font-semibold hover:border-blue hover:text-blue transition-colors">
            Zpět na úvod
          </a>
        </div>
      </div>
    </motion.div>
  );
}
