import React, { useEffect, useMemo, useRef, useState } from "react";
import api from "../../lib/api";
import { X, Send, FlaskConical, Star, Receipt } from "lucide-react";
import { toast } from "sonner";

const SERVICE_LABEL = {
  fasada: "fasáda", dlazba: "zámková dlažba", strecha: "střecha",
  terasa: "terasa", cesta: "příjezdová cesta", ploty: "ploty a brány", jine: "zakázka",
};
const LS = { g: "smyjemeto_review_google", s: "smyjemeto_review_seznam", test: "smyjemeto_test_email" };
const get = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

// Nabídka úkonů podle povrchu — základ, který se doplní o položky z AI rozboru.
const SERVICE_SCOPE = {
  fasada: ["Čištění fasády", "Ošetření proti řasám a plísním", "Impregnace fasády"],
  dlazba: ["Čištění dlažby", "Vyplevelení a pročištění spár", "Zapískování spár", "Impregnace dlažby"],
  strecha: ["Čištění střechy (mech, lišejník)", "Ošetření proti návratu porostu", "Impregnace krytiny"],
  terasa: ["Šetrné čištění dřeva / WPC", "Oživení dřeva", "Olej nebo ochranný nátěr"],
  cesta: ["Čištění příjezdové cesty", "Odstranění mastnoty a stop po pneumatikách", "Impregnace"],
  ploty: ["Čištění plotu a brány", "Odstranění oxidace", "Ochranný nátěr"],
  jine: ["Čištění", "Ošetření", "Impregnace"],
};

/** Úkony ke konkrétní zakázce: nejdřív co navrhla AI, pak standardní doplňky. */
function scopeOptions(lead) {
  const fromAi = (lead.ai_analysis?.calculation?.line_items || []).map((li) => li && li.nazev).filter(Boolean);
  const base = SERVICE_SCOPE[lead.service] || SERVICE_SCOPE.jine;
  const seen = new Set();
  return [...fromAi, ...base]
    .filter((x) => { const k = String(x).toLowerCase().trim(); if (!k || seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 6);
}

const templates = (lead) => {
  const svc = SERVICE_LABEL[lead.service] || "zakázka";
  return [
    { id: "call", label: "📞 Telefonicky domluveno", status: "contacted",
      subject: "smyjemeto.cz — děkujeme za váš čas",
      body: "děkujeme za telefonát. Jak jsme se domluvili, [doplňte, co jste dohodli]. Kdyby cokoli, stačí odpovědět na tento e-mail nebo zavolat." },
    { id: "visit", label: "📅 Termín prohlídky", status: "contacted",
      subject: "Termín bezplatného posudku",
      body: "rádi se u vás zastavíme na bezplatný posudek. Navrhuji termín [den a čas]. Vyhovuje vám? Stačí odpovědět." },
    { id: "followup", label: "🔁 Je poptávka aktuální?", status: "contacted",
      subject: "Je vaše poptávka ještě aktuální?",
      body: `omlouváme se za pozdější odpověď — měli jsme dovolenkové období a poptávky se nám nahromadily. Mrzí nás to.\n\nChtěl jsem se zeptat, jestli je vaše poptávka na ${svc} ještě aktuální. Pokud ano, rád se s vámi domluvím na termínu — posudek máte pořád zdarma a nezávazně.\n\nStačí odpovědět jedním řádkem. Díky za pochopení!` },
    { id: "scope", label: "🧾 Rozsah prací", status: "contacted",
      subject: `Co přesně vás zajímá — ${svc}`,
      body: `děkujeme za poptávku. Abychom vám připravili přesnou nabídku, dejte prosím vědět, co všechno vás zajímá:\n\n${scopeOptions(lead).map((o) => `• ${o}`).join("\n")}\n\nA ještě k termínu:\n• kdy by vám realizace vyhovovala? (např. tento měsíc, do konce léta, konkrétní datum)\n• jaký den a čas vám sedí nejlíp?\n• je na místě přístup k vodě a elektřině?\n\nStačí odepsat na tento e-mail — ozveme se s termínem i cenou.` },
    { id: "offer", label: "💰 Cenová nabídka", status: "scheduled", offer: true,
      subject: `Cenová nabídka — ${svc}`,
      body: `posílám cenovou nabídku na ${svc}. Rozpis najdete níže.\n\nNabídka je nezávazná — dejte vědět, jestli vám sedí, a domluvíme termín.` },
    { id: "specs", label: "❓ Doplnit info",
      subject: "Ještě pár detailů k vaší poptávce",
      body: "děkujeme za poptávku. Abychom vám mohli dát přesnou cenu, potřebovali bychom upřesnit:\n\n• přibližná plocha (m²)\n• přístup k ploše (branka, schody, výška)\n• je na místě voda a elektřina?\n• jak dlouho je povrch nečištěný?\n\nStačí odpovědět na tento e-mail — díky!" },
    { id: "photos", label: "📷 Poprosit o fotky",
      subject: "Můžete poslat pár fotek?",
      body: "děkujeme za poptávku. Abychom co nejpřesněji odhadli rozsah a cenu, pomohly by nám 2–3 fotky:\n\n• celkový záběr plochy\n• detail nejvíc zaneseného místa\n\nStačí je připojit do odpovědi na tento e-mail. Díky!" },
    { id: "confirm", label: "✅ Potvrzení termínu", status: "scheduled",
      subject: `Potvrzení termínu — ${svc}`,
      body: "potvrzuji termín [den a čas]. Přijedeme s vlastní technikou, stačí zajistit přístup k vodě a elektřině. Těšíme se!" },
    { id: "done", label: "🎉 Práce dokončena", status: "done", review: true,
      subject: "Hotovo — děkujeme!",
      body: `vaše ${svc} je hotová a doufáme, že jste spokojeni! Pokud ano, moc nám pomůže krátké hodnocení — děkujeme.` },
    { id: "custom", label: "✏️ Vlastní zpráva", subject: "", body: "" },
  ];
};

export default function EmailComposer({ lead, onClose, onSent, initialSubject = "", initialMessage = "", initialOffer = null }) {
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
  const [offerOn, setOfferOn] = useState(!!(initialOffer && initialOffer.items));
  const [offerItems, setOfferItems] = useState(initialOffer?.items || []);
  const [offerTotal, setOfferTotal] = useState(initialOffer?.total ?? "");
  const [offerNote, setOfferNote] = useState(initialOffer?.note || "");

  // Seed the offer from the AI calculation (or the live-edited price) on the lead.
  const offerFromCalc = () => {
    const c = lead.ai_analysis?.calculation;
    const svc = SERVICE_LABEL[lead.service] || "zakázka";
    const label = `Vysokotlaké čištění — ${svc}${c?.area_m2 ? ` (${c.area_m2} m²)` : ""}`;
    const total = lead.final_price || lead.estimated_price || c?.price_czk || "";
    return {
      items: [{ nazev: label, kc: total || "" }],
      total: total || "",
      note: "Cena je konečná (nejsme plátci DPH) a platí, pokud stav odpovídá fotkám — případný rozdíl odsouhlasíme před zahájením.",
    };
  };

  const applyTemplate = (t) => {
    setTplId(t.id);
    setSubject(t.subject);
    setMessage(t.body);
    setWithReview(!!t.review);
    setStatusValue(t.status || null);
    setChangeStatus(!!t.status);
    if (t.offer) {
      const o = offerFromCalc();
      setOfferOn(true);
      if (!offerItems.length) { setOfferItems(o.items); setOfferTotal(o.total); setOfferNote(o.note); }
    } else {
      setOfferOn(false);
    }
  };

  const setItem = (i, patch) => setOfferItems((arr) => arr.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  useEffect(() => { set(LS.g, reviewGoogle); }, [reviewGoogle]);
  useEffect(() => { set(LS.s, reviewSeznam); }, [reviewSeznam]);

  const payload = () => ({
    subject, message,
    cta_label: ctaLabel.trim() || null,
    cta_url: ctaUrl.trim() || null,
    review_google: withReview ? (reviewGoogle.trim() || null) : null,
    review_seznam: withReview ? (reviewSeznam.trim() || null) : null,
    offer_items: offerOn
      ? offerItems.filter((i) => (i.nazev || "").trim())
          .map((i) => ({ nazev: i.nazev.trim(), kc: i.kc === "" || i.kc == null ? null : Number(i.kc) }))
      : null,
    offer_total_czk: offerOn && offerTotal !== "" && offerTotal != null ? Number(offerTotal) : null,
    offer_note: offerOn ? (offerNote.trim() || null) : null,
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
  }, [subject, message, ctaLabel, ctaUrl, withReview, reviewGoogle, reviewSeznam, offerOn, offerItems, offerTotal, offerNote]);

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
              <input type="checkbox" checked={offerOn} onChange={(e) => { setOfferOn(e.target.checked); if (e.target.checked && !offerItems.length) { const o = offerFromCalc(); setOfferItems(o.items); setOfferTotal(o.total); setOfferNote(o.note); } }} className="accent-blue w-4 h-4" />
              <Receipt className="w-4 h-4 text-blue" /> Přiložit cenovou nabídku (položky)
            </label>
            {offerOn && (
              <div className="mt-2 rounded-2xl border border-line bg-mist/40 p-3" data-testid="offer-editor">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-display font-semibold text-slateMuted uppercase">Položky</span>
                  <button type="button" onClick={() => setOfferItems([...offerItems, { nazev: "", kc: "" }])} className="text-blue text-xs font-display font-semibold hover:underline">+ položka</button>
                </div>
                {offerItems.map((it, i) => (
                  <div key={i} className="flex items-center gap-2 mb-1">
                    <input value={it.nazev} onChange={(e) => setItem(i, { nazev: e.target.value })} placeholder="název položky"
                      className="flex-1 rounded-lg border border-line bg-white px-2 py-1 text-sm outline-none focus:border-blue" />
                    <input type="number" step="50" value={it.kc ?? ""} onChange={(e) => setItem(i, { kc: e.target.value })} placeholder="Kč"
                      className="w-24 rounded-lg border border-line bg-white px-2 py-1 text-right text-sm outline-none focus:border-blue" />
                    <button type="button" onClick={() => setOfferItems(offerItems.filter((_, j) => j !== i))} className="text-slateMuted hover:text-red-600" aria-label="Odebrat"><X className="w-4 h-4" /></button>
                  </div>
                ))}
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-line">
                  <span className="flex-1 text-sm font-display font-semibold text-ink">Celkem</span>
                  <input type="number" step="50" value={offerTotal ?? ""} onChange={(e) => setOfferTotal(e.target.value)} placeholder="Kč"
                    className="w-24 rounded-lg border border-line bg-white px-2 py-1 text-right text-sm font-semibold outline-none focus:border-blue" />
                </div>
                <input value={offerNote} onChange={(e) => setOfferNote(e.target.value)} placeholder="poznámka pod nabídku (platnost, podmínky…)"
                  className="w-full mt-2 rounded-lg border border-line bg-white px-2 py-1 text-xs outline-none focus:border-blue" />
              </div>
            )}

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
