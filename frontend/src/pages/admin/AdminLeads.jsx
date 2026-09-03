import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../lib/api";
import { Search, Trash2, X, Phone, Mail, MessageCircle, Save, UserPlus, Download, ChevronLeft, ChevronRight, Sparkles, RefreshCw } from "lucide-react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../../components/ui/select";
import { toast, Toaster } from "sonner";
import EmailComposer from "./EmailComposer";
import { CITIES } from "../../data/cities";

// Firma vždy vyjíždí z Dvora Králové nad Labem — dojezd počítáme odtud.
const DK_ORIGIN = CITIES.find((c) => c.slug === "dvur-kralove-nad-labem") || { lat: 50.4322, lng: 15.8145 };
function haversineKm(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
// Road distance from Dvůr Králové to a job city (great-circle × 1.3 road factor).
function roadKmFromDK(cityName) {
  if (!cityName) return null;
  const c = CITIES.find((x) => x.name.toLowerCase() === String(cityName).trim().toLowerCase());
  if (!c || c.slug === "dvur-kralove-nad-labem") return c ? 3 : null;
  return Math.max(3, Math.round(haversineKm(DK_ORIGIN, c) * 1.3));
}
const round1 = (x) => Math.round((Number(x) || 0) * 10) / 10;
const roundUpPrice = (x) => {
  if (!isFinite(x) || x <= 0) return 0;
  const step = x <= 10000 ? 50 : 250;
  return Math.ceil(x / step) * step;
};

const STATUS_OPTS = [
  { value: "all", label: "Vše" },
  { value: "new", label: "Nové" },
  { value: "contacted", label: "Kontaktováno" },
  { value: "scheduled", label: "Naplánováno" },
  { value: "done", label: "Hotovo" },
  { value: "archived", label: "Archiv" },
  { value: "rejected", label: "Zamítnuto" },
];
const STATUS_EDIT = STATUS_OPTS.filter((o) => o.value !== "all");

const SERVICE_OPTS = [
  { value: "fasada", label: "Fasáda" },
  { value: "dlazba", label: "Zámková dlažba" },
  { value: "strecha", label: "Střecha" },
  { value: "terasa", label: "Terasa / dřevo" },
  { value: "cesta", label: "Příjezdová cesta" },
  { value: "ploty", label: "Ploty a brány" },
  { value: "jine", label: "Jiné" },
];
const SERVICE_LABEL = Object.fromEntries(SERVICE_OPTS.map((s) => [s.value, s.label]));

const STATUS_STYLE = {
  new: "bg-blue/10 text-blue",
  contacted: "bg-amber-100 text-amber-700",
  scheduled: "bg-purple-100 text-purple-700",
  done: "bg-emerald-100 text-emerald-700",
  archived: "bg-slate-100 text-slate-700",
  rejected: "bg-red-100 text-red-700",
};

const EMAIL_STATUSES = ["contacted", "scheduled", "done"];
const EMAIL_KIND_LABEL = {
  confirmation: "Potvrzení poptávky",
  "status:contacted": "E-mail: Ozýváme se",
  "status:scheduled": "E-mail: Termín domluven",
  "status:done": "E-mail: Hotovo",
};

const inputCls = "w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-blue transition-colors";

const PAGE_SIZE = 25;
const fmtCZK = (n) => (n || n === 0) && n !== "" ? Number(n).toLocaleString("cs-CZ") + " Kč" : null;
const priceInt = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : null; };

function dayLabel(iso) {
  const d = new Date(iso);
  const strip = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const diff = Math.round((strip(new Date()) - strip(d)) / 86400000);
  if (diff === 0) return "Dnes";
  if (diff === 1) return "Včera";
  return d.toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export default function AdminLeads() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [skip, setSkip] = useState(0);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [params, setParams] = useSearchParams();

  const queryParams = () => ({
    status,
    q: q || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get("/admin/leads", { params: { status, q: q || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined, skip, limit: PAGE_SIZE } });
      setItems(r.data.leads || []);
      setTotal(r.data.total || 0);
    } finally { setLoading(false); }
  }, [status, q, dateFrom, dateTo, skip]);

  useEffect(() => { document.title = "Klienti — smyjemeto.cz admin"; }, []);
  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const openId = params.get("open");
    if (!openId) return;
    const found = items.find((l) => l.id === openId);
    if (found) { setSelected(found); return; }
    api.get(`/admin/leads/${openId}`).then((r) => setSelected(r.data)).catch(() => {});
  }, [params, items]);

  const setFilter = (fn) => (v) => { fn(v); setSkip(0); };
  const close = () => {
    setSelected(null);
    if (params.get("open")) { params.delete("open"); setParams(params, { replace: true }); }
  };
  const handleSaved = (updated) => { setItems((arr) => arr.map((l) => (l.id === updated.id ? updated : l))); setSelected(updated); };
  const handleDeleted = (id) => { setItems((arr) => arr.filter((l) => l.id !== id)); setTotal((t) => Math.max(0, t - 1)); close(); };
  const handleCreated = () => { setCreating(false); setSkip(0); fetchData(); toast.success("Klient přidán."); };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const r = await api.get("/admin/leads", { params: { ...queryParams(), skip: 0, limit: 1000 } });
      const rows = r.data.leads || [];
      const head = ["Vytvořeno", "Jméno", "Telefon", "E-mail", "Adresa", "Město", "Služba", "Stav", "Termín", "Plocha", "Odhad (Kč)", "Konečná cena (Kč)", "Poznámka"];
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const line = (arr) => arr.map(esc).join(";");
      const body = rows.map((l) => line([
        new Date(l.created_at).toLocaleString("cs-CZ"), l.name, l.phone, l.email, l.address, l.city,
        SERVICE_LABEL[l.service] || l.service, STATUS_OPTS.find((s) => s.value === l.status)?.label || l.status,
        l.preferred_date, l.area_size, l.estimated_price, l.final_price, l.notes,
      ]));
      const csv = "﻿" + [line(head), ...body].join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      const a = document.createElement("a");
      a.href = url; a.download = `smyjemeto-klienti-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click(); URL.revokeObjectURL(url);
    } catch { toast.error("Export se nezdařil."); }
    finally { setExporting(false); }
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.floor(skip / PAGE_SIZE) + 1;
  let lastDay = null;

  return (
    <div data-testid="admin-leads" className="max-w-6xl mx-auto">
      <Toaster position="top-right" richColors />
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-black text-ink">Klienti a poptávky</h1>
          <p className="text-slateMuted mt-1">Všechny poptávky i ručně přidaní klienti.</p>
        </div>
        <div className="flex items-center gap-2">
          <button data-testid="leads-export" onClick={exportCsv} disabled={exporting || total === 0}
            className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-4 py-2.5 font-display font-semibold hover:bg-mist disabled:opacity-50 transition-colors">
            <Download className="w-4 h-4" /> {exporting ? "Exportuji…" : "Export CSV"}
          </button>
          <button data-testid="lead-add" onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink transition-colors">
            <UserPlus className="w-4 h-4" /> Přidat klienta
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slateMuted absolute left-4 top-1/2 -translate-y-1/2" />
          <input data-testid="leads-search" value={q} onChange={(e) => { setQ(e.target.value); setSkip(0); }}
            placeholder="Hledat (telefon, e-mail, jméno, město)…"
            className="w-full rounded-pill border border-line bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-blue" />
        </div>
        <Select value={status} onValueChange={setFilter(setStatus)}>
          <SelectTrigger data-testid="leads-filter" className="rounded-pill bg-white border-line w-48 h-10 px-4"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUS_OPTS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-1.5 text-sm">
          <input data-testid="leads-date-from" type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setSkip(0); }}
            className="rounded-pill border border-line bg-white px-3 py-2 text-sm outline-none focus:border-blue" />
          <span className="text-slateMuted">–</span>
          <input data-testid="leads-date-to" type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setSkip(0); }}
            className="rounded-pill border border-line bg-white px-3 py-2 text-sm outline-none focus:border-blue" />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(""); setDateTo(""); setSkip(0); }} className="text-slateMuted hover:text-ink" aria-label="Zrušit datum"><X className="w-4 h-4" /></button>
          )}
        </div>
        <span className="text-sm text-slateMuted ml-auto" data-testid="leads-count">{total} záznamů</span>
      </div>

      <div className="mt-6 bg-white rounded-[24px] border border-line overflow-hidden">
        <div className="hidden md:grid grid-cols-12 px-5 py-3 text-xs font-display font-semibold text-slateMuted bg-mist/50 border-b border-line">
          <div className="col-span-2">Stav</div>
          <div className="col-span-2">Jméno</div>
          <div className="col-span-2">Telefon</div>
          <div className="col-span-2">Služba</div>
          <div className="col-span-2">Cena</div>
          <div className="col-span-2 text-right">Vytvořeno</div>
        </div>
        {loading && <div className="p-8 text-center text-slateMuted">Načítám…</div>}
        {!loading && items.length === 0 && <div className="p-12 text-center text-slateMuted">Žádní klienti v tomto filtru.</div>}
        {!loading && items.map((l) => {
          const dl = dayLabel(l.created_at);
          const sep = dl !== lastDay; lastDay = dl;
          return (
            <React.Fragment key={l.id}>
              {sep && <div className="px-5 py-2 bg-mist/40 text-xs font-display font-semibold text-slateMuted border-b border-line/60 capitalize">{dl}</div>}
              <button data-testid={`lead-row-${l.id}`} onClick={() => setSelected(l)}
                className="w-full text-left grid grid-cols-1 md:grid-cols-12 gap-1 md:gap-0 px-5 py-4 border-b border-line/60 hover:bg-mist/40 transition-colors">
                <div className="col-span-2"><span className={`inline-flex rounded-pill text-xs font-display font-semibold px-3 py-1 ${STATUS_STYLE[l.status] || STATUS_STYLE.new}`}>{(STATUS_OPTS.find((s) => s.value === l.status)?.label) || "Nové"}</span></div>
                <div className="col-span-2 min-w-0">
                  <span className="font-display font-bold text-ink">{l.name || "—"}</span>
                  {l.source === "manual" && <span className="ml-2 text-[10px] font-normal text-slateMuted">(ručně)</span>}
                  {l.city && <span className="block text-xs text-slateMuted truncate">{l.city}</span>}
                </div>
                <div className="col-span-2 text-sm">{l.phone}</div>
                <div className="col-span-2 text-sm text-slateMuted">{SERVICE_LABEL[l.service] || l.service}</div>
                <div className="col-span-2 text-sm">
                  {fmtCZK(l.final_price)
                    ? <span className="font-display font-semibold text-ink">{fmtCZK(l.final_price)}</span>
                    : fmtCZK(l.estimated_price)
                      ? <span className="text-slateMuted">{fmtCZK(l.estimated_price)} <span className="text-[10px]">odhad</span></span>
                      : <span className="text-slateMuted">—</span>}
                </div>
                <div className="col-span-2 text-xs text-slateMuted md:text-right">{new Date(l.created_at).toLocaleString("cs-CZ")}</div>
              </button>
            </React.Fragment>
          );
        })}

        {pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-line bg-mist/30">
            <button data-testid="leads-prev" disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - PAGE_SIZE))}
              className="inline-flex items-center gap-1 rounded-pill px-3 py-1.5 text-sm font-display font-semibold text-ink disabled:opacity-40 hover:bg-white transition-colors">
              <ChevronLeft className="w-4 h-4" /> Předchozí
            </button>
            <span className="text-sm text-slateMuted">Strana {page} z {pages}</span>
            <button data-testid="leads-next" disabled={page >= pages} onClick={() => setSkip(skip + PAGE_SIZE)}
              className="inline-flex items-center gap-1 rounded-pill px-3 py-1.5 text-sm font-display font-semibold text-ink disabled:opacity-40 hover:bg-white transition-colors">
              Další <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {selected && <LeadDrawer lead={selected} onClose={close} onSaved={handleSaved} onDeleted={() => handleDeleted(selected.id)} />}
      {creating && <CreateClient onClose={() => setCreating(false)} onCreated={handleCreated} />}
    </div>
  );
}

/* ---------- Create client ---------- */
function CreateClient({ onClose, onCreated }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", service: "jine", city: "", address: "", message: "", status: "new", estimated_price: "", final_price: "" });
  const [saving, setSaving] = useState(false);
  const set = (patch) => setF((s) => ({ ...s, ...patch }));

  const submit = async () => {
    if (!f.name.trim() || f.phone.trim().length < 3) { toast.error("Vyplňte jméno a telefon."); return; }
    setSaving(true);
    try {
      const r = await api.post("/admin/leads", {
        name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim() || null,
        service: f.service, city: f.city.trim() || null, address: f.address.trim() || null,
        message: f.message.trim() || null, status: f.status,
        estimated_price: priceInt(f.estimated_price), final_price: priceInt(f.final_price),
      });
      onCreated(r.data);
    } catch (e) { toast.error("Nepodařilo se uložit."); }
    finally { setSaving(false); }
  };

  return (
    <Drawer title="Nový klient" onClose={onClose} testid="create-client">
      <div className="grid sm:grid-cols-2 gap-3">
        <L label="Jméno *"><input data-testid="new-name" className={inputCls} value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Jan Novák" /></L>
        <L label="Telefon *"><input data-testid="new-phone" className={inputCls} value={f.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+420 …" /></L>
        <L label="E-mail" className="sm:col-span-2"><input data-testid="new-email" className={inputCls} value={f.email} onChange={(e) => set({ email: e.target.value })} placeholder="jan@email.cz" /></L>
        <L label="Služba"><SvcSelect value={f.service} onChange={(v) => set({ service: v })} /></L>
        <L label="Stav"><StatusSelect value={f.status} onChange={(v) => set({ status: v })} /></L>
        <L label="Město"><input data-testid="new-city" className={inputCls} value={f.city} onChange={(e) => set({ city: e.target.value })} placeholder="Dvůr Králové n. L." /></L>
        <L label="Adresa"><input className={inputCls} value={f.address} onChange={(e) => set({ address: e.target.value })} placeholder="Hlavní 123" /></L>
        <L label="Odhad (Kč)"><input type="number" min="0" className={inputCls} value={f.estimated_price} onChange={(e) => set({ estimated_price: e.target.value })} placeholder="např. 8000" /></L>
        <L label="Konečná cena (Kč)"><input type="number" min="0" className={inputCls} value={f.final_price} onChange={(e) => set({ final_price: e.target.value })} placeholder="fakturováno" /></L>
        <L label="Poznámka" className="sm:col-span-2"><textarea className={`${inputCls} resize-none`} rows={3} value={f.message} onChange={(e) => set({ message: e.target.value })} placeholder="Odkud klient je, co domluveno…" /></L>
      </div>
      <div className="mt-6">
        <button data-testid="new-submit" disabled={saving} onClick={submit}
          className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-6 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
          <UserPlus className="w-4 h-4" /> {saving ? "Ukládám…" : "Přidat klienta"}
        </button>
      </div>
    </Drawer>
  );
}

/* ---------- Lead detail + edit ---------- */
function leadToForm(lead) {
  return {
    name: lead.name || "", phone: lead.phone || "", email: lead.email || "",
    service: lead.service || "jine", city: lead.city || "", address: lead.address || "",
    area_size: lead.area_size || "", status: lead.status || "new", notes: lead.notes || "",
    estimated_price: lead.estimated_price ?? "", final_price: lead.final_price ?? "",
  };
}

function LeadDrawer({ lead, onClose, onSaved, onDeleted }) {
  const [f, setF] = useState(() => leadToForm(lead));
  const [saving, setSaving] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [emailInit, setEmailInit] = useState({ subject: "", message: "", offer: null });
  const openEmail = (init) => { setEmailInit({ subject: "", message: "", offer: null, ...(init || {}) }); setEmailing(true); };
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  useEffect(() => { setF(leadToForm(lead)); }, [lead]);

  const save = async () => {
    if (!f.name.trim() || f.phone.trim().length < 3) { toast.error("Vyplňte jméno a telefon."); return; }
    setSaving(true);
    try {
      const r = await api.patch(`/admin/leads/${lead.id}`, {
        name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(),
        service: f.service, city: f.city.trim(), address: f.address.trim(),
        area_size: f.area_size.trim(), status: f.status, notes: f.notes,
        estimated_price: priceInt(f.estimated_price), final_price: priceInt(f.final_price),
      });
      onSaved(r.data);
      toast.success("Uloženo.");
    } catch (e) { toast.error("Nepodařilo se uložit."); }
    finally { setSaving(false); }
  };

  const del = async () => {
    if (!window.confirm("Opravdu smazat tohoto klienta?")) return;
    try { await api.delete(`/admin/leads/${lead.id}`); toast.success("Smazáno."); onDeleted(); }
    catch { toast.error("Nepodařilo se smazat."); }
  };

  const waNum = (f.phone || "").replace(/\D/g, "");
  const slotLabel = { morning: "Dopoledne", afternoon: "Odpoledne", evening: "Podvečer", flexible: "Flexibilně" };

  return (
    <Drawer title="Detail klienta" onClose={onClose} testid="lead-drawer"
      headerRight={
        <div className="flex items-center gap-2">
          {f.phone && <a href={`tel:${f.phone}`} className="w-9 h-9 rounded-full bg-blue/10 text-blue flex items-center justify-center" aria-label="Zavolat"><Phone className="w-4 h-4" /></a>}
          {f.phone && <a href={`https://wa.me/${waNum}`} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-full bg-whatsapp/15 text-whatsapp flex items-center justify-center" aria-label="WhatsApp"><MessageCircle className="w-4 h-4" /></a>}
          {f.email && <a href={`mailto:${f.email}`} className="w-9 h-9 rounded-full bg-blue/10 text-blue flex items-center justify-center" aria-label="E-mail"><Mail className="w-4 h-4" /></a>}
        </div>
      }>
      <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-2">Údaje klienta</p>
      <div className="grid sm:grid-cols-2 gap-3">
        <L label="Jméno *"><input data-testid="edit-name" className={inputCls} value={f.name} onChange={(e) => set({ name: e.target.value })} /></L>
        <L label="Telefon *"><input data-testid="edit-phone" className={inputCls} value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></L>
        <L label="E-mail" className="sm:col-span-2"><input data-testid="edit-email" className={inputCls} value={f.email} onChange={(e) => set({ email: e.target.value })} /></L>
        <L label="Služba"><SvcSelect value={f.service} onChange={(v) => set({ service: v })} /></L>
        <L label="Město"><input data-testid="edit-city" className={inputCls} value={f.city} onChange={(e) => set({ city: e.target.value })} /></L>
        <L label="Adresa"><input className={inputCls} value={f.address} onChange={(e) => set({ address: e.target.value })} /></L>
        <L label="Plocha"><input className={inputCls} value={f.area_size} onChange={(e) => set({ area_size: e.target.value })} placeholder="např. 120 m²" /></L>
      </div>

      <p className="text-xs font-display font-semibold text-slateMuted uppercase mt-5 mb-2">Cena</p>
      <div className="grid sm:grid-cols-2 gap-3">
        <L label="Odhad (Kč)"><input data-testid="edit-estimated" type="number" min="0" className={inputCls} value={f.estimated_price} onChange={(e) => set({ estimated_price: e.target.value })} placeholder="odhad" /></L>
        <L label="Konečná cena (Kč)"><input data-testid="edit-final" type="number" min="0" className={inputCls} value={f.final_price} onChange={(e) => set({ final_price: e.target.value })} placeholder="fakturováno → obrat" /></L>
      </div>
      <p className="mt-1.5 text-xs text-slateMuted">Konečná cena u <b>dokončených</b> zakázek se počítá do obratu v Přehledu.</p>

      <AiAnalysis lead={lead}
        onAnalyzed={async () => { try { const r = await api.get(`/admin/leads/${lead.id}`); onSaved(r.data); } catch { /* ignore */ } }}
        onUsePrice={(v) => set({ estimated_price: String(v) })}
        onUseMessage={(msg) => openEmail({ subject: "", message: msg })}
        onSendOffer={(offer) => openEmail({
          subject: `Cenová nabídka — ${SERVICE_LABEL[lead.service] || "zakázka"}`,
          message: `posílám cenovou nabídku. Rozpis najdete níže.\n\nNabídka je nezávazná — dejte vědět, jestli vám sedí, a domluvíme termín.`,
          offer,
        })} />

      <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <Info label="Vytvořeno" value={new Date(lead.created_at).toLocaleString("cs-CZ")} />
        <Info label="Zdroj" value={lead.source === "manual" ? "Ručně přidáno" : "Web"} />
        {(lead.preferred_date || lead.preferred_time_slot) && (
          <Info label="Preferovaný termín" value={[lead.preferred_date && new Date(lead.preferred_date + "T00:00:00").toLocaleDateString("cs-CZ"), slotLabel[lead.preferred_time_slot]].filter(Boolean).join(" · ")} />
        )}
      </div>

      {lead.message && (
        <div className="mt-5">
          <p className="text-xs font-display font-semibold text-slateMuted uppercase">Zpráva od klienta</p>
          <p className="mt-1 text-sm text-ink whitespace-pre-wrap rounded-2xl bg-mist p-4">{lead.message}</p>
        </div>
      )}

      {lead.photos && lead.photos.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-2">Fotky ({lead.photos.length})</p>
          <div className="grid grid-cols-3 gap-2">
            {lead.photos.map((src, i) => (
              <a key={i} href={src} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-xl border border-line">
                <img src={src} alt={`Foto ${i + 1}`} className="w-full h-full object-cover hover:scale-110 transition-transform" />
              </a>
            ))}
          </div>
        </div>
      )}

      {lead.email_log && lead.email_log.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-2">Odeslané e-maily</p>
          <ul className="space-y-1.5">
            {lead.email_log.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-2 text-sm rounded-xl bg-mist/60 px-3 py-2">
                <span className="text-ink">{EMAIL_KIND_LABEL[e.kind] || e.kind}</span>
                <span className="text-xs text-slateMuted whitespace-nowrap">{e.ok ? "✓" : "✕"} {new Date(e.at).toLocaleString("cs-CZ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="border-t border-line pt-5 mt-5">
        <div className="grid sm:grid-cols-2 gap-3">
          <L label="Stav"><StatusSelect value={f.status} onChange={(v) => set({ status: v })} /></L>
        </div>
        {EMAIL_STATUSES.includes(f.status) && f.status !== lead.status && (
          f.email
            ? <p className="mt-2 text-xs text-slateMuted">✉️ Uložením se klientovi odešle e-mail na <b>{f.email}</b>.</p>
            : <p className="mt-2 text-xs text-slateMuted">Klient nemá e-mail — automatická notifikace se neodešle.</p>
        )}
        <p className="text-xs font-display font-semibold text-slateMuted uppercase mt-5 mb-2">Interní poznámka</p>
        <textarea data-testid="drawer-notes" rows={4} value={f.notes} onChange={(e) => set({ notes: e.target.value })}
          className={`${inputCls} resize-none`} placeholder="Co jsme se zákazníkem dohodli…" />

        <div className="mt-5 flex flex-wrap gap-3">
          <button data-testid="drawer-save" disabled={saving} onClick={save}
            className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
            <Save className="w-4 h-4" /> {saving ? "Ukládám…" : "Uložit"}
          </button>
          <button data-testid="drawer-email" onClick={() => openEmail()}
            className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-5 py-2.5 font-display font-semibold hover:bg-mist transition-colors">
            <Mail className="w-4 h-4" /> Poslat e-mail
          </button>
          <button data-testid="drawer-delete" onClick={del} className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-red-600 px-5 py-2.5 font-display font-semibold hover:bg-red-50 transition-colors">
            <Trash2 className="w-4 h-4" /> Smazat
          </button>
        </div>
      </div>

      {emailing && <EmailComposer lead={lead} onClose={() => setEmailing(false)}
        initialSubject={emailInit.subject} initialMessage={emailInit.message} initialOffer={emailInit.offer}
        onSent={async () => { try { const r = await api.get(`/admin/leads/${lead.id}`); onSaved(r.data); } catch { /* ignore */ } }} />}
    </Drawer>
  );
}

/* ---------- AI analysis panel ---------- */
function Chip({ children }) {
  return <span className="inline-flex items-center rounded-pill bg-mist text-ink text-xs font-display font-semibold px-2.5 py-1">{children}</span>;
}
function Section({ title, children }) {
  return (
    <div>
      <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-1">{title}</p>
      <div className="text-ink text-sm">{children}</div>
    </div>
  );
}
function NumField({ label, value, onChange, suffix, step = "1", w = "w-24" }) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span className="text-slateMuted">{label}</span>
      <span className="inline-flex items-center gap-1">
        <input type="number" step={step} value={value} onChange={(e) => onChange(e.target.value)}
          className={`${w} rounded-lg border border-line bg-white px-2 py-1 text-right text-sm outline-none focus:border-blue`} />
        {suffix && <span className="text-slateMuted text-xs w-8">{suffix}</span>}
      </span>
    </label>
  );
}

/* Live, editable normohodinová kalkulace — recomputes deterministically client-side. */
function CalcEditor({ calc, lead, priceRange, onUsePrice, onSendOffer }) {
  const seedCleaning = calc.cleaning_hours != null
    ? Number(calc.cleaning_hours)
    : (calc.line_items?.reduce((s, li) => s + (Number(li.hodiny) || 0), 0) || Number(calc.labor_hours) || 0);
  const seedKm = roadKmFromDK(lead.city) ?? Number(calc.travel_km_one_way) ?? 0;
  const [area, setArea] = useState(Number(calc.area_m2) || 0);
  const [cleaning, setCleaning] = useState(round1(seedCleaning));
  const [km, setKm] = useState(seedKm);
  const [speed, setSpeed] = useState(50);
  const [workers, setWorkers] = useState(Number(calc.workers) || 1);
  const [wage, setWage] = useState(200);
  const [margin, setMargin] = useState(Number(calc.margin_pct) || 55);
  const [externi, setExterni] = useState(Number(calc.costs?.externi) || 0);
  const [materials, setMaterials] = useState((calc.materials || []).map((m) => ({ nazev: m.nazev || "", kc: Number(m.kc) || 0 })));

  const n = (v) => Number(v) || 0;
  const travelH = round1((n(km) / (n(speed) || 50)) * 2 * (n(workers) || 1));
  const chod = round1(n(cleaning) + travelH);
  const mzdy = Math.round(chod * n(wage));
  const nafta = Math.round(n(km) * 2 * 0.1 * 42);
  const materialSum = materials.reduce((s, m) => s + n(m.kc), 0);
  const naklady = mzdy + nafta + materialSum + n(externi);
  const price = roundUpPrice(naklady / (1 - n(margin) / 100));
  const perM2 = area ? Math.round((price / n(area)) * 10) / 10 : 0;

  return (
    <Section title="Kalkulace (živá — uprav a cena se přepočítá)">
      <div className="rounded-xl bg-white border border-line p-4 space-y-2.5" data-testid="calc-editor">
        <div className="grid sm:grid-cols-2 gap-x-5 gap-y-2">
          <NumField label="Plocha" value={area} onChange={setArea} suffix="m²" />
          <NumField label="Hodiny čištění" value={cleaning} onChange={setCleaning} suffix="h" step="0.5" />
          <NumField label="Dojezd (ze Dvora Král.)" value={km} onChange={setKm} suffix="km" />
          <NumField label="Rychlost" value={speed} onChange={setSpeed} suffix="km/h" />
          <NumField label="Počet lidí" value={workers} onChange={setWorkers} />
          <NumField label="Mzda" value={wage} onChange={setWage} suffix="Kč/h" step="10" />
          <NumField label="Marže" value={margin} onChange={setMargin} suffix="%" />
          <NumField label="Externí (agregát…)" value={externi} onChange={setExterni} suffix="Kč" step="100" />
        </div>

        <div className="pt-2 border-t border-line">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-display font-semibold text-slateMuted uppercase">Materiál</span>
            <button onClick={() => setMaterials([...materials, { nazev: "", kc: 0 }])} className="text-blue text-xs font-display font-semibold hover:underline">+ přidat</button>
          </div>
          {materials.length === 0 && <p className="text-xs text-slateMuted">Bez materiálu.</p>}
          {materials.map((m, i) => (
            <div key={i} className="flex items-center gap-2 mb-1">
              <input value={m.nazev} placeholder="název (písek, algicid…)" onChange={(e) => { const c = [...materials]; c[i] = { ...c[i], nazev: e.target.value }; setMaterials(c); }}
                className="flex-1 rounded-lg border border-line bg-white px-2 py-1 text-sm outline-none focus:border-blue" />
              <input type="number" step="50" value={m.kc} onChange={(e) => { const c = [...materials]; c[i] = { ...c[i], kc: e.target.value }; setMaterials(c); }}
                className="w-24 rounded-lg border border-line bg-white px-2 py-1 text-right text-sm outline-none focus:border-blue" />
              <button onClick={() => setMaterials(materials.filter((_, j) => j !== i))} className="text-slateMuted hover:text-red-600" aria-label="Odebrat"><X className="w-4 h-4" /></button>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-line text-sm text-slateMuted space-y-1">
          <p>Přejezd: <b className="text-ink">{travelH} h</b> (tam i zpět × {workers} {n(workers) === 1 ? "člověk" : "lidi"}) · čhod celkem: <b className="text-ink">{chod}</b></p>
          <p>Náklady: mzdy {fmtCZK(mzdy)} · nafta {fmtCZK(nafta)} · materiál {fmtCZK(materialSum)}{externi ? ` · externí ${fmtCZK(externi)}` : ""} = <b className="text-ink">{fmtCZK(naklady)}</b></p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-line gap-3">
          <div>
            <span className="font-display font-black text-ink text-lg">{fmtCZK(price)}</span>
            {perM2 ? <span className="text-slateMuted text-xs font-semibold"> · {perM2} Kč/m²</span> : null}
            {priceRange && (priceRange.min || priceRange.max) ? <span className="block text-[11px] text-slateMuted">AI odhad: {Number(priceRange.min || 0).toLocaleString("cs-CZ")}–{Number(priceRange.max || 0).toLocaleString("cs-CZ")} Kč</span> : null}
          </div>
          <div className="flex items-center gap-2">
            <button data-testid="calc-use-price" onClick={() => onUsePrice(price)} className="inline-flex items-center gap-1.5 rounded-pill bg-white border border-line text-ink px-3 py-2 text-xs font-display font-semibold hover:bg-mist transition-colors whitespace-nowrap">Vyplnit odhad</button>
            {onSendOffer && (
              <button data-testid="calc-send-offer" onClick={() => onSendOffer({
                items: [
                  { nazev: `Vysokotlaké čištění${area ? ` — ${area} m²` : ""}`, kc: price },
                  ...materials.filter((m) => (m.nazev || "").trim()).map((m) => ({ nazev: m.nazev, kc: n(m.kc) })),
                ],
                total: price,
                note: "Cena je konečná (nejsme plátci DPH) a platí, pokud stav odpovídá fotkám — případný rozdíl odsouhlasíme před zahájením.",
              })} className="inline-flex items-center gap-1.5 rounded-pill bg-blue text-white px-4 py-2 text-xs font-display font-semibold shadow-water hover:bg-ink transition-colors whitespace-nowrap">Poslat nabídku →</button>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}

function AiAnalysis({ lead, onAnalyzed, onUsePrice, onUseMessage, onSendOffer }) {
  const [a, setA] = useState(lead.ai_analysis || null);
  const [loading, setLoading] = useState(false);
  useEffect(() => { setA(lead.ai_analysis || null); }, [lead.id, lead.ai_analysis]);

  const run = async (force) => {
    setLoading(true);
    try {
      const r = await api.post(`/admin/leads/${lead.id}/analyze`, null, force ? { params: { force: true } } : undefined);
      setA(r.data);
      onAnalyzed && onAnalyzed();
    } catch (e) {
      const s = e?.response?.status;
      toast.error(s === 503 ? "Claude API není nastaveno (ANTHROPIC_API_KEY na Renderu)."
        : s === 502 ? "AI je dočasně nedostupná, zkuste to znovu." : "Analýza se nezdařila.");
    } finally { setLoading(false); }
  };

  const price = a?.estimated_price_czk;
  const calc = a?.calculation;
  const conf = { low: "bg-red-100 text-red-700", medium: "bg-amber-100 text-amber-700", high: "bg-emerald-100 text-emerald-700" }[a?.confidence] || "bg-slate-100 text-slate-700";

  return (
    <div className="mt-6 rounded-2xl border border-blue/20 bg-gradient-to-br from-blue/5 to-aqua/5 p-5" data-testid="ai-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-sm font-display font-bold text-ink"><Sparkles className="w-4 h-4 text-blue" /> AI rozbor zakázky</p>
        <button data-testid="ai-analyze" disabled={loading} onClick={() => run(!!a)}
          className="inline-flex items-center gap-1.5 rounded-pill bg-blue text-white px-3.5 py-1.5 text-xs font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
          {a ? <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> : <Sparkles className="w-3.5 h-3.5" />}
          {loading ? "Analyzuji…" : a ? "Přeanalyzovat" : "Analyzovat AI"}
        </button>
      </div>

      {!a && !loading && (
        <p className="mt-2 text-xs text-slateMuted">Claude projde detaily i fotky a připraví shrnutí, co bude potřeba, odhad práce a orientační cenu (interní). Řádově pár haléřů za zakázku.</p>
      )}

      {a && (
        <div className="mt-3 space-y-3 text-sm">
          <p className="text-ink">{a.summary}</p>
          <div className="flex flex-wrap gap-2">
            {a.surface && <Chip>{a.surface}</Chip>}
            {a.difficulty && <Chip>Náročnost {a.difficulty}/5</Chip>}
            {a.estimated_hours && <Chip>⏱ {a.estimated_hours}</Chip>}
            {a.confidence && <span className={`inline-flex items-center rounded-pill text-xs font-display font-semibold px-2.5 py-1 ${conf}`}>jistota: {a.confidence}</span>}
          </div>

          {calc ? (
            <CalcEditor calc={calc} lead={lead} priceRange={price} onUsePrice={onUsePrice} onSendOffer={onSendOffer} />
          ) : price && (price.min || price.max) ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white border border-line px-4 py-2.5">
              <span className="text-slateMuted text-xs">Odhad ceny (interní)</span>
              <span className="font-display font-bold text-ink">{Number(price.min || 0).toLocaleString("cs-CZ")} – {Number(price.max || 0).toLocaleString("cs-CZ")} Kč</span>
              <button data-testid="ai-use-price" onClick={() => onUsePrice(price.min || price.max)} className="ml-auto text-blue text-xs font-display font-semibold hover:underline">Vyplnit odhad →</button>
            </div>
          ) : null}

          {a.market_check && <Section title="Reality check (trh)">{a.market_check}</Section>}

          {a.written_estimate && (
            <Section title="Písemný odhad s podmínkou (daleká zakázka)">
              <p className="whitespace-pre-wrap text-ink rounded-xl bg-white border border-line p-3">{a.written_estimate}</p>
              <button data-testid="ai-use-estimate" onClick={() => onUseMessage(a.written_estimate)} className="mt-2 inline-flex items-center gap-1.5 rounded-pill bg-white border border-line text-ink px-3 py-1.5 text-xs font-display font-semibold hover:bg-mist transition-colors"><Mail className="w-3.5 h-3.5" /> Použít v e-mailu</button>
            </Section>
          )}

          {a.photo_findings && a.photos_used > 0 && <Section title={`Z fotek (${a.photos_used})`}>{a.photo_findings}</Section>}

          {a.needed && (
            <Section title="Co bude potřeba">
              <ul className="space-y-0.5">
                {a.needed.equipment?.length > 0 && <li><b>Technika:</b> {a.needed.equipment.join(", ")}</li>}
                {a.needed.chemicals?.length > 0 && <li><b>Chemie:</b> {a.needed.chemicals.join(", ")}</li>}
                {a.needed.access && <li><b>Přístup:</b> {a.needed.access}</li>}
                {a.needed.crew && <li><b>Lidé:</b> {a.needed.crew}</li>}
              </ul>
            </Section>
          )}

          {a.recommended_steps?.length > 0 && (
            <Section title="Postup"><ol className="list-decimal ml-4 space-y-0.5">{a.recommended_steps.map((s, i) => <li key={i}>{s}</li>)}</ol></Section>
          )}
          {a.risks?.length > 0 && (
            <Section title="Na co pozor"><ul className="list-disc ml-4 space-y-0.5">{a.risks.map((s, i) => <li key={i}>{s}</li>)}</ul></Section>
          )}
          {a.customer_message && (
            <Section title="Návrh zprávy zákazníkovi">
              <p className="whitespace-pre-wrap text-ink">{a.customer_message}</p>
              <button data-testid="ai-use-message" onClick={() => onUseMessage(a.customer_message)} className="mt-2 inline-flex items-center gap-1.5 rounded-pill bg-white border border-line text-ink px-3 py-1.5 text-xs font-display font-semibold hover:bg-mist transition-colors"><Mail className="w-3.5 h-3.5" /> Použít v e-mailu</button>
            </Section>
          )}
          <p className="text-[11px] text-slateMuted pt-1">{a.model} · {a.input_tokens}+{a.output_tokens} tok. · ~${a.cost_usd} · {a.created_at ? new Date(a.created_at).toLocaleString("cs-CZ") : ""}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- shared bits ---------- */
function Drawer({ title, onClose, children, testid, headerRight }) {
  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm" data-testid={testid} onClick={onClose}>
      <div className="absolute right-0 top-0 bottom-0 w-full md:w-[560px] bg-white shadow-water overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-line z-10 px-6 py-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          <div className="flex items-center gap-2">
            {headerRight}
            <button onClick={onClose} className="w-9 h-9 rounded-full bg-mist text-ink flex items-center justify-center"><X className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function L({ label, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs font-display font-semibold text-ink mb-1.5">{label}</span>
      {children}
    </label>
  );
}
function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs font-display font-semibold text-slateMuted uppercase">{label}</p>
      <p className="text-ink mt-0.5">{value || "—"}</p>
    </div>
  );
}
function SvcSelect({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger data-testid="edit-service" className="w-full rounded-2xl bg-white border-line h-10 px-4 text-sm"><SelectValue /></SelectTrigger>
      <SelectContent>{SERVICE_OPTS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}
function StatusSelect({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger data-testid="drawer-status" className="w-full rounded-2xl bg-white border-line h-10 px-4 text-sm"><SelectValue /></SelectTrigger>
      <SelectContent>{STATUS_EDIT.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}
