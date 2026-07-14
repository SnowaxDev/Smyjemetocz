import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../lib/api";
import { Search, Trash2, X, Phone, Mail, MessageCircle, Save, UserPlus } from "lucide-react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../../components/ui/select";
import { toast, Toaster } from "sonner";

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

export default function AdminLeads() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [params, setParams] = useSearchParams();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get("/admin/leads", { params: { status, q } });
      setItems(r.data);
    } finally { setLoading(false); }
  }, [status, q]);

  useEffect(() => { document.title = "Klienti — smyjemeto.cz admin"; }, []);
  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const openId = params.get("open");
    if (openId && items.length > 0) {
      const lead = items.find((l) => l.id === openId);
      if (lead) setSelected(lead);
    }
  }, [params, items]);

  const close = () => {
    setSelected(null);
    if (params.get("open")) { params.delete("open"); setParams(params, { replace: true }); }
  };

  const handleSaved = (updated) => {
    setItems((arr) => arr.map((l) => (l.id === updated.id ? updated : l)));
    setSelected(updated);
  };
  const handleDeleted = (id) => { setItems((arr) => arr.filter((l) => l.id !== id)); close(); };
  const handleCreated = (lead) => { setItems((arr) => [lead, ...arr]); setCreating(false); toast.success("Klient přidán."); };

  return (
    <div data-testid="admin-leads" className="max-w-6xl mx-auto">
      <Toaster position="top-right" richColors />
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-black text-ink">Klienti a poptávky</h1>
          <p className="text-slateMuted mt-1">Všechny poptávky i ručně přidaní klienti.</p>
        </div>
        <button
          data-testid="lead-add"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink transition-colors"
        >
          <UserPlus className="w-4 h-4" /> Přidat klienta
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slateMuted absolute left-4 top-1/2 -translate-y-1/2" />
          <input data-testid="leads-search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Hledat (telefon, e-mail, jméno, město)…"
            className="w-full rounded-pill border border-line bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-blue" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger data-testid="leads-filter" className="rounded-pill bg-white border-line w-56 h-10 px-4"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUS_OPTS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
        </Select>
        <span className="text-sm text-slateMuted ml-auto" data-testid="leads-count">{items.length} záznamů</span>
      </div>

      <div className="mt-6 bg-white rounded-[24px] border border-line overflow-hidden">
        <div className="hidden md:grid grid-cols-12 px-5 py-3 text-xs font-display font-semibold text-slateMuted bg-mist/50 border-b border-line">
          <div className="col-span-2">Stav</div>
          <div className="col-span-2">Jméno</div>
          <div className="col-span-2">Telefon</div>
          <div className="col-span-2">Služba</div>
          <div className="col-span-2">Město</div>
          <div className="col-span-2 text-right">Vytvořeno</div>
        </div>
        {loading && <div className="p-8 text-center text-slateMuted">Načítám…</div>}
        {!loading && items.length === 0 && <div className="p-12 text-center text-slateMuted">Žádní klienti. Přidejte prvního tlačítkem nahoře.</div>}
        {!loading && items.map((l) => (
          <button key={l.id} data-testid={`lead-row-${l.id}`} onClick={() => setSelected(l)}
            className="w-full text-left grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-0 px-5 py-4 border-b border-line/60 hover:bg-mist/40 transition-colors">
            <div className="col-span-2"><span className={`inline-flex rounded-pill text-xs font-display font-semibold px-3 py-1 ${STATUS_STYLE[l.status] || STATUS_STYLE.new}`}>{(STATUS_OPTS.find((s) => s.value === l.status)?.label) || "Nové"}</span></div>
            <div className="col-span-2 font-display font-bold text-ink">{l.name || "—"}{l.source === "manual" && <span className="ml-2 text-[10px] font-normal text-slateMuted">(ručně)</span>}</div>
            <div className="col-span-2 text-sm">{l.phone}</div>
            <div className="col-span-2 text-sm text-slateMuted">{SERVICE_LABEL[l.service] || l.service}</div>
            <div className="col-span-2 text-sm text-slateMuted">{l.city || "—"}</div>
            <div className="col-span-2 text-xs text-slateMuted md:text-right">{new Date(l.created_at).toLocaleString("cs-CZ")}</div>
          </button>
        ))}
      </div>

      {selected && <LeadDrawer lead={selected} onClose={close} onSaved={handleSaved} onDeleted={() => handleDeleted(selected.id)} />}
      {creating && <CreateClient onClose={() => setCreating(false)} onCreated={handleCreated} />}
    </div>
  );
}

/* ---------- Create client ---------- */
function CreateClient({ onClose, onCreated }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", service: "jine", city: "", address: "", message: "", status: "new" });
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
  };
}

function LeadDrawer({ lead, onClose, onSaved, onDeleted }) {
  const [f, setF] = useState(() => leadToForm(lead));
  const [saving, setSaving] = useState(false);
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
          <button data-testid="drawer-delete" onClick={del} className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-red-600 px-5 py-2.5 font-display font-semibold hover:bg-red-50 transition-colors">
            <Trash2 className="w-4 h-4" /> Smazat
          </button>
        </div>
      </div>
    </Drawer>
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
