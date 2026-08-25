import React, { useEffect, useMemo, useRef, useState } from "react";
import api from "../../lib/api";
import { X, Send, FlaskConical, Star } from "lucide-react";
import { toast } from "sonner";

const SERVICE_LABEL = {
  fasada: "fasáda", dlazba: "zámková dlažba", strecha: "střecha",
  terasa: "terasa", cesta: "příjezdová cesta", ploty: "ploty a brány", jine: "zakázka",
};
const LS = { g: "smyjemeto_review_google", s: "smyjemeto_review_seznam", test: "smyjemeto_test_email" };
const get = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

const templates = (lead) => {
  const svc = SERVICE_LABEL[lead.service] || "zakázka";
  return [
    { id: "call", label: "📞 Telefonicky domluveno", status: "contacted",
      subject: "smyjemeto.cz — děkujeme za váš čas",
      body: "děkujeme za telefonát. Jak jsme se domluvili, [doplňte, co jste dohodli]. Kdyby cokoli, stačí odpovědět na tento e-mail nebo zavolat." },
    { id: "visit", label: "📅 Termín prohlídky", status: "contacted",
      subject: "Termín bezplatného posudku",
      body: "rádi se u vás zastavíme na bezplatný posudek. Navrhuji termín [den a čas]. Vyhovuje vám? Stačí odpovědět." },
    { id: "offer", label: "📐 Návrh realizace", status: "scheduled",
      subject: `Cenová nabídka — ${svc}`,
      body: `na základě posudku posílám návrh:\n• rozsah: [popis]\n• cena: [X] Kč\n• termín: [kdy]\n\nNabídka je nezávazná — dejte vědět, jak chcete pokračovat.` },
    { id: "confirm", label: "✅ Potvrzení termínu", status: "scheduled",
      subject: `Potvrzení termínu — ${svc}`,
      body: "potvrzuji termín [den a čas]. Přijedeme s vlastní technikou, stačí zajistit přístup k vodě a elektřině. Těšíme se!" },
    { id: "done", label: "🎉 Práce dokončena", status: "done", review: true,
      subject: "Hotovo — děkujeme!",
      body: `vaše ${svc} je hotová a doufáme, že jste spokojeni! Pokud ano, moc nám pomůže krátké hodnocení — děkujeme.` },
    { id: "custom", label: "✏️ Vlastní zpráva", subject: "", body: "" },
  ];
};

export default function EmailComposer({ lead, onClose, onSent, initialSubject = "", initialMessage = "" }) {
  const TPL = useMemo(() => templates(lead), [lead]);
  const [tplId, setTplId] = useState("custom");
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState(initialMessage);
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [withReview, setWithReview] = useState(false);
  const [reviewGoogle, setReviewGoogle] = useState(get(LS.g));
  const [reviewSeznam, setReviewSeznam] = useState(get(LS.s));
  const [changeStatus, setChangeStatus] = useState(false);
  const [statusValue, setStatusValue] = useState(null);
  const [previewHtml, setPreviewHtml] = useState("");
  const [busy, setBusy] = useState(false);

  const applyTemplate = (t) => {
    setTplId(t.id);
    setSubject(t.subject);
    setMessage(t.body);
    setWithReview(!!t.review);
    setStatusValue(t.status || null);
    setChangeStatus(!!t.status);
  };

  useEffect(() => { set(LS.g, reviewGoogle); }, [reviewGoogle]);
  useEffect(() => { set(LS.s, reviewSeznam); }, [reviewSeznam]);

  const payload = () => ({
    subject, message,
    cta_label: ctaLabel.trim() || null,
    cta_url: ctaUrl.trim() || null,
    review_google: withReview ? (reviewGoogle.trim() || null) : null,
    review_seznam: withReview ? (reviewSeznam.trim() || null) : null,
  });

  // Live preview (debounced) — exactly what will be sent.
  const debounce = useRef(null);
  useEffect(() => {
    if (!subject && !message) { setPreviewHtml(""); return; }
    clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      try {
        const r = await api.post(`/admin/leads/${lead.id}/email`, { ...payload(), preview: true });
        setPreviewHtml(r.data.html || "");
      } catch { /* ignore preview errors */ }
    }, 450);
    return () => clearTimeout(debounce.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, message, ctaLabel, ctaUrl, withReview, reviewGoogle, reviewSeznam]);

  const send = async () => {
    if (!subject.trim() || !message.trim()) { toast.error("Vyplňte předmět i zprávu."); return; }
    if (!lead.email) { toast.error("Klient nemá e-mail — pošlete test na sebe."); return; }
    setBusy(true);
    try {
      const r = await api.post(`/admin/leads/${lead.id}/email`, {
        ...payload(), set_status: changeStatus && statusValue ? statusValue : null,
      });
      if (r.data.configured === false) toast.warning("E-mail není nakonfigurován (RESEND_API_KEY) — nezaslán.");
      else toast.success(`Odesláno na ${r.data.sent_to}.`);
      onSent && onSent();
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Odeslání se nezdařilo.");
    } finally { setBusy(false); }
  };

  const sendTest = async () => {
    if (!subject.trim() || !message.trim()) { toast.error("Vyplňte předmět i zprávu."); return; }
    let to = get(LS.test);
    to = window.prompt("Poslat testovací kopii na e-mail:", to || lead.email || "");
    if (!to) return;
    set(LS.test, to);
    setBusy(true);
    try {
      const r = await api.post(`/admin/leads/${lead.id}/email`, { ...payload(), to_override: to });
      if (r.data.configured === false) toast.warning("E-mail není nakonfigurován — test nezaslán.");
      else toast.success(`Test odeslán na ${to}.`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Test se nezdařil.");
    } finally { setBusy(false); }
  };

  const inputCls = "w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-blue transition-colors";

  return (
    <div className="fixed inset-0 z-[60] bg-ink/50 backdrop-blur-sm flex items-center justify-center p-3 md:p-6" data-testid="email-composer" onClick={onClose}>
      <div className="bg-white rounded-[24px] shadow-water w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">E-mail zákazníkovi</h2>
            <p className="text-xs text-slateMuted">{lead.email ? `Komu: ${lead.email}` : "Klient nemá e-mail — jen test na sebe"}</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-mist text-ink flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>

        <div className="grid md:grid-cols-2 gap-0 min-h-0 flex-1">
          {/* Left — compose */}
          <div className="p-5 md:p-6 overflow-y-auto border-r border-line">
            <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-2">Šablona</p>
            <div className="flex flex-wrap gap-2">
              {TPL.map((t) => (
                <button key={t.id} data-testid={`tpl-${t.id}`} onClick={() => applyTemplate(t)}
                  className={`rounded-pill px-3 py-1.5 text-xs font-display font-semibold transition-colors ${tplId === t.id ? "bg-blue text-white shadow-water" : "bg-mist text-ink hover:bg-line"}`}>
                  {t.label}
                </button>
              ))}
            </div>

            <label className="block mt-4">
              <span className="block text-xs font-display font-semibold text-ink mb-1.5">Předmět</span>
              <input data-testid="email-subject" className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Předmět e-mailu" />
            </label>
            <label className="block mt-3">
              <span className="block text-xs font-display font-semibold text-ink mb-1.5">Zpráva</span>
              <textarea data-testid="email-message" rows={7} className={`${inputCls} resize-none`} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Text e-mailu… [hranaté závorky] doplňte." />
            </label>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <input className={inputCls} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} placeholder="Tlačítko (text)" />
              <input className={inputCls} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="Odkaz tlačítka" />
            </div>

            <label className="mt-3 flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={withReview} onChange={(e) => setWithReview(e.target.checked)} className="accent-blue w-4 h-4" />
              <Star className="w-4 h-4 text-amber-500" /> Přidat tlačítka na hodnocení
            </label>
            {withReview && (
              <div className="mt-2 grid gap-2">
                <input className={inputCls} value={reviewGoogle} onChange={(e) => setReviewGoogle(e.target.value)} placeholder="Odkaz na Google hodnocení" />
                <input className={inputCls} value={reviewSeznam} onChange={(e) => setReviewSeznam(e.target.value)} placeholder="Odkaz na Seznam/Firmy.cz hodnocení" />
              </div>
            )}

            {statusValue && (
              <label className="mt-3 flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={changeStatus} onChange={(e) => setChangeStatus(e.target.checked)} className="accent-blue w-4 h-4" />
                Zároveň posunout stav zakázky
              </label>
            )}
          </div>

          {/* Right — live preview */}
          <div className="bg-mist/40 flex flex-col min-h-0">
            <p className="px-5 pt-4 pb-2 text-xs font-display font-semibold text-slateMuted uppercase">Živý náhled</p>
            <div className="flex-1 min-h-[280px] px-3 pb-3">
              {previewHtml
                ? <iframe title="Náhled e-mailu" srcDoc={previewHtml} data-testid="email-preview" className="w-full h-full min-h-[280px] rounded-xl border border-line bg-white" />
                : <div className="w-full h-full min-h-[280px] rounded-xl border border-line border-dashed bg-white flex items-center justify-center text-slateMuted text-sm p-6 text-center">Vyberte šablonu nebo napište zprávu — náhled se ukáže tady.</div>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-line">
          <button data-testid="email-test" onClick={sendTest} disabled={busy}
            className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-4 py-2.5 text-sm font-display font-semibold hover:bg-mist disabled:opacity-50 transition-colors">
            <FlaskConical className="w-4 h-4" /> Odeslat test sobě
          </button>
          <div className="flex items-center gap-2 ml-auto">
            <button onClick={onClose} className="rounded-pill px-4 py-2.5 text-sm font-display font-semibold text-slateMuted hover:text-ink">Zrušit</button>
            <button data-testid="email-send" onClick={send} disabled={busy || !lead.email}
              className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 text-sm font-display font-semibold shadow-water hover:bg-ink disabled:opacity-50 transition-colors">
              <Send className="w-4 h-4" /> {busy ? "Odesílám…" : "Odeslat zákazníkovi"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
