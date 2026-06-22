import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Check, Phone, MessageCircle, Sparkles, Upload, X, Image as ImageIcon } from "lucide-react";
import Bubbles from "../components/Bubbles";
import BlurFade from "../components/BlurFade";
import WaveDivider from "../components/WaveDivider";
import { SERVICES, CONTACT, waLink } from "../data/content";
import { toast, Toaster } from "sonner";
import api, { formatApiError } from "../lib/api";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";

const MAX_PHOTOS = 5;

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

export default function PoptavkaPage() {
  const [form, setForm] = useState({
    name: "", phone: "", email: "", service: "", city: "", message: "",
    consent: false, website: "",
  });
  const [photos, setPhotos] = useState([]);
  const [startedAt] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => {
    const v = e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const onPhotos = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - photos.length);
    e.target.value = "";
    const compressed = await Promise.all(files.map((f) => compressImage(f)));
    setPhotos((p) => [...p, ...compressed.filter(Boolean)]);
  };

  const removePhoto = (i) => setPhotos((p) => p.filter((_, idx) => idx !== i));

  const validate = () => {
    const e = {};
    if (!form.phone || form.phone.trim().length < 6) e.phone = "Vyplňte telefon.";
    if (!form.service) e.service = "Vyberte službu.";
    if (!form.consent) e.consent = "Souhlas je nutný.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await api.post("/lead", {
        name: form.name || null,
        phone: form.phone,
        email: form.email || null,
        service: form.service,
        city: form.city || null,
        message: form.message || null,
        consent: form.consent,
        website: form.website,
        started_at: startedAt,
        photos,
      });
      setSuccess(true);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Nepodařilo se odeslat. Zavolejte nám prosím přímo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Toaster position="top-center" richColors />
      <section
        className="relative overflow-hidden"
        style={{ background: "radial-gradient(900px 500px at 10% 10%, rgba(34,211,238,0.18), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
      >
        <Bubbles count={14} />
        <div className="container-x py-16 md:py-20">
          <div className="grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <BlurFade>
                <span className="inline-flex items-center gap-2 rounded-pill bg-white border border-line px-4 py-1.5 text-xs font-display font-semibold text-blue">
                  <Sparkles className="w-3.5 h-3.5" /> POPTÁVKA ZDARMA
                </span>
                <h1 className="mt-5 font-display text-4xl md:text-5xl font-black text-ink">Pošlete nám fotku — řekneme cenu.</h1>
                <p className="mt-4 text-lg text-slateMuted">Posudek je <b>zdarma a nezávazný</b>. Ozveme se obvykle do několika hodin.</p>
                <ul className="mt-6 space-y-2 text-slateMuted text-sm">
                  <li className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue"/> Žádné spamování. Píšeme jednou — k věci.</li>
                  <li className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue"/> Transparentní cena dopředu.</li>
                  <li className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-blue"/> Po práci uklidíme za sebou.</li>
                </ul>

                <div className="mt-8 grid sm:grid-cols-2 gap-3">
                  <a href={waLink()} target="_blank" rel="noreferrer" data-testid="poptavka-whatsapp"
                     className="inline-flex items-center justify-center gap-2 rounded-pill bg-[#25D366] text-white px-5 py-3 font-display font-semibold hover:-translate-y-0.5 transition-transform">
                    <MessageCircle className="w-5 h-5"/> Napsat na WhatsApp
                  </a>
                  <a href={CONTACT.phoneLink} data-testid="poptavka-phone"
                     className="inline-flex items-center justify-center gap-2 rounded-pill bg-white border border-line text-ink px-5 py-3 font-display font-semibold hover:border-blue hover:text-blue transition-colors">
                    <Phone className="w-5 h-5"/> Zavolat
                  </a>
                </div>
              </BlurFade>
            </div>

            <div className="lg:col-span-7">
              <BlurFade delay={0.15}>
                <AnimatePresence mode="wait">
                  {success ? (
                    <motion.div key="success" data-testid="lead-success"
                      initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="relative rounded-[40px] bg-white border border-line shadow-water p-10 md:p-14 text-center overflow-hidden">
                      <Bubbles count={12} />
                      <div className="relative">
                        <div className="mx-auto w-20 h-20 rounded-full bg-blue text-white flex items-center justify-center shadow-water">
                          <Check className="w-10 h-10" strokeWidth={3}/>
                        </div>
                        <h2 className="mt-6 font-display text-3xl md:text-4xl font-black text-ink">Děkujeme, ozveme se vám!</h2>
                        <p className="mt-3 text-slateMuted">Poptávka dorazila. Brzy vám zavoláme nebo napíšeme.</p>
                        <button onClick={() => { setSuccess(false); setForm({ name:"", phone:"", email:"", service:"", city:"", message:"", consent:false, website:"" }); setPhotos([]); }}
                          className="mt-8 inline-flex items-center gap-2 rounded-pill bg-blue text-white px-6 py-3 font-display font-semibold shadow-water hover:bg-ink transition-colors">
                          Odeslat další <ArrowRight className="w-4 h-4"/>
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.form key="form" onSubmit={submit} data-testid="lead-form"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="rounded-[40px] bg-white border border-line shadow-soft p-7 md:p-10">
                      <input type="text" name="website" autoComplete="off" tabIndex={-1}
                        value={form.website} onChange={set("website")} className="hidden" aria-hidden="true"/>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <Field label="Jméno (nepovinné)" testid="field-name">
                          <input type="text" value={form.name} onChange={set("name")} data-testid="input-name"
                            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors" placeholder="Jan Novák"/>
                        </Field>
                        <Field label="Telefon *" testid="field-phone" error={errors.phone}>
                          <input type="tel" value={form.phone} onChange={set("phone")} data-testid="input-phone"
                            className={`w-full rounded-2xl border bg-white px-4 py-3 outline-none transition-colors ${errors.phone ? "border-red-400" : "border-line focus:border-blue"}`} placeholder="+420 ..."/>
                        </Field>
                        <Field label="E-mail (nepovinné)" testid="field-email">
                          <input type="email" value={form.email} onChange={set("email")} data-testid="input-email"
                            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors" placeholder="jan@email.cz"/>
                        </Field>
                        <Field label="Co čistíme? *" testid="field-service" error={errors.service}>
                          <Select value={form.service} onValueChange={set("service")}>
                            <SelectTrigger data-testid="input-service"
                              className={`w-full rounded-2xl bg-white px-4 py-3 h-auto outline-none transition-colors ${errors.service ? "border-red-400" : "border-line focus:border-blue"}`}>
                              <SelectValue placeholder="Vyberte..." />
                            </SelectTrigger>
                            <SelectContent>
                              {SERVICES.map(s => (<SelectItem key={s.slug} value={s.slug} data-testid={`option-${s.slug}`}>{s.title}</SelectItem>))}
                              <SelectItem value="jine" data-testid="option-jine">Jiné</SelectItem>
                            </SelectContent>
                          </Select>
                        </Field>
                        <Field label="Město" testid="field-city">
                          <input type="text" value={form.city} onChange={set("city")} data-testid="input-city"
                            className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors" placeholder="Dvůr Králové n. L."/>
                        </Field>
                        <div className="sm:col-span-2">
                          <Field label="Stručný popis" testid="field-message">
                            <textarea rows={4} value={form.message} onChange={set("message")} data-testid="input-message"
                              className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue transition-colors resize-none"
                              placeholder="Plocha, jak je to znečištěné, kdy by se vám to hodilo..."/>
                          </Field>
                        </div>
                      </div>

                      {/* Photo upload */}
                      <div className="mt-5">
                        <p className="text-sm font-display font-semibold text-ink mb-2">
                          Fotky znečištění (volitelné, max {MAX_PHOTOS})
                        </p>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                          {photos.map((src, i) => (
                            <div key={i} className="relative aspect-square rounded-2xl overflow-hidden border border-line bg-mist">
                              <img src={src} alt={`Foto ${i+1}`} className="w-full h-full object-cover"/>
                              <button type="button" data-testid={`remove-photo-${i}`} onClick={() => removePhoto(i)}
                                className="absolute top-1 right-1 w-7 h-7 rounded-full bg-white/95 text-ink flex items-center justify-center shadow-soft" aria-label="Odebrat">
                                <X className="w-3.5 h-3.5"/>
                              </button>
                            </div>
                          ))}
                          {photos.length < MAX_PHOTOS && (
                            <label data-testid="photo-dropzone" className="aspect-square rounded-2xl border-2 border-dashed border-line bg-mist/30 hover:bg-mist hover:border-blue/40 transition-colors cursor-pointer flex flex-col items-center justify-center text-slateMuted text-xs">
                              <Upload className="w-5 h-5 mb-1"/>
                              Nahrát
                              <input type="file" accept="image/*" multiple className="hidden" onChange={onPhotos} data-testid="input-photos"/>
                            </label>
                          )}
                        </div>
                        {photos.length === 0 && (
                          <p className="text-xs text-slateMuted mt-2 inline-flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5"/> Pošlete pár fotek znečištění — uděláme přesnější odhad.
                          </p>
                        )}
                      </div>

                      <label className="mt-5 flex items-start gap-3 cursor-pointer" data-testid="field-consent">
                        <input type="checkbox" checked={form.consent} onChange={set("consent")} data-testid="input-consent"
                          className="mt-1 w-5 h-5 accent-[#0099DB] cursor-pointer"/>
                        <span className="text-sm text-slateMuted">
                          Souhlasím se zpracováním osobních údajů pro účely kontaktování ohledně poptávky.
                          Více v <a href="/gdpr" className="text-blue underline">GDPR</a>.
                        </span>
                      </label>
                      {errors.consent && <p className="text-red-500 text-xs mt-1">{errors.consent}</p>}

                      <button type="submit" disabled={submitting} data-testid="submit-lead"
                        className="relative mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-pill bg-blue text-white px-8 py-4 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors group">
                        <span className="absolute inset-0 rounded-pill bg-aqua/40 blur-xl opacity-70 group-hover:opacity-100 transition-opacity -z-0"/>
                        <span className="relative">{submitting ? "Odesílám..." : "Odeslat poptávku"}</span>
                        <ArrowRight className="w-5 h-5 relative"/>
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </BlurFade>
            </div>
          </div>
        </div>
        <WaveDivider fill="#E8EEF2" />
      </section>

      <section className="bg-mist">
        <div className="container-x py-10 grid sm:grid-cols-3 gap-4 text-center">
          {[
            ["100%", "diskrétně"],
            ["0 Kč", "posudek zdarma"],
            ["~24 h", "průměrná odezva"],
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

function Field({ label, children, error, testid }) {
  return (
    <label className="block" data-testid={testid}>
      <span className="block text-sm font-display font-semibold text-ink mb-2">{label}</span>
      {children}
      {error && <span className="block text-red-500 text-xs mt-1">{error}</span>}
    </label>
  );
}
