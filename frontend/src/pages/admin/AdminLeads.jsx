import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../../lib/api";
import { Search, Trash2, X, Phone, Mail, MessageCircle, MapPin, Save } from "lucide-react";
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

const SERVICE_LABEL = {
  fasada: "Fasáda", dlazba: "Zámková dlažba", strecha: "Střecha",
  terasa: "Terasa / dřevo", cesta: "Příjezdová cesta", ploty: "Ploty a brány", jine: "Jiné",
};

const STATUS_STYLE = {
  new: "bg-blue/10 text-blue",
  contacted: "bg-amber-100 text-amber-700",
  scheduled: "bg-purple-100 text-purple-700",
  done: "bg-emerald-100 text-emerald-700",
  archived: "bg-slate-100 text-slate-700",
  rejected: "bg-red-100 text-red-700",
};

// Statuses that trigger an automatic customer e-mail (mirrors backend STATUS_EMAILS).
const EMAIL_STATUSES = ["contacted", "scheduled", "done"];

const EMAIL_KIND_LABEL = {
  confirmation: "Potvrzení poptávky",
  "status:contacted": "E-mail: Ozýváme se",
  "status:scheduled": "E-mail: Termín domluven",
  "status:done": "E-mail: Hotovo",
};

export default function AdminLeads() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);
  const [params, setParams] = useSearchParams();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get("/admin/leads", { params: { status, q } });
      setItems(r.data);
    } finally { setLoading(false); }
  }, [status, q]);

  useEffect(() => { document.title = "Poptávky — smyjemeto.cz admin"; }, []);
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
    if (params.get("open")) {
      params.delete("open");
      setParams(params, { replace: true });
    }
  };

  const handleSaved = (updated) => {
    setItems((arr) => arr.map((l) => (l.id === updated.id ? updated : l)));
    setSelected(updated);
  };

  const handleDeleted = (id) => {
    setItems((arr) => arr.filter((l) => l.id !== id));
    close();
  };

  return (
    <div data-testid="admin-leads" className="max-w-6xl mx-auto">
      <Toaster position="top-right" richColors />
      <h1 className="font-display text-3xl md:text-4xl font-black text-ink">Poptávky</h1>
      <p className="text-slateMuted mt-1">Všechny zaslané poptávky a jejich stav.</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slateMuted absolute left-4 top-1/2 -translate-y-1/2"/>
          <input
            data-testid="leads-search"
            value={q} onChange={(e)=>setQ(e.target.value)}
            placeholder="Hledat (telefon, e-mail, jméno, město)…"
            className="w-full rounded-pill border border-line bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-blue"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger data-testid="leads-filter" className="rounded-pill bg-white border-line w-56 h-10 px-4">
            <SelectValue/>
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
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
        {!loading && items.length === 0 && (
          <div className="p-12 text-center text-slateMuted">Žádné poptávky.</div>
        )}
        {!loading && items.map((l) => (
          <button
            key={l.id}
            data-testid={`lead-row-${l.id}`}
            onClick={() => setSelected(l)}
            className="w-full text-left grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-0 px-5 py-4 border-b border-line/60 hover:bg-mist/40 transition-colors"
          >
            <div className="col-span-2"><span className={`inline-flex rounded-pill text-xs font-display font-semibold px-3 py-1 ${STATUS_STYLE[l.status] || STATUS_STYLE.new}`}>{(STATUS_OPTS.find(s=>s.value===l.status)?.label) || "Nové"}</span></div>
            <div className="col-span-2 font-display font-bold text-ink">{l.name || "—"}</div>
            <div className="col-span-2 text-sm">{l.phone}</div>
            <div className="col-span-2 text-sm text-slateMuted">{SERVICE_LABEL[l.service] || l.service}</div>
            <div className="col-span-2 text-sm text-slateMuted">{l.city || "—"}</div>
            <div className="col-span-2 text-xs text-slateMuted md:text-right">{new Date(l.created_at).toLocaleString("cs-CZ")}</div>
          </button>
        ))}
      </div>

      {selected && (
        <LeadDrawer
          lead={selected}
          onClose={close}
          onSaved={handleSaved}
          onDeleted={() => handleDeleted(selected.id)}
        />
      )}
    </div>
  );
}

function LeadDrawer({ lead, onClose, onSaved, onDeleted }) {
  const [status, setStatus] = useState(lead.status || "new");
  const [notes, setNotes] = useState(lead.notes || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(lead.status || "new");
    setNotes(lead.notes || "");
  }, [lead]);

  const save = async () => {
    setSaving(true);
    try {
      const r = await api.patch(`/admin/leads/${lead.id}`, { status, notes });
      onSaved(r.data);
      toast.success("Uloženo.");
    } catch (e) {
      toast.error("Nepodařilo se uložit.");
    } finally { setSaving(false); }
  };

  const del = async () => {
    if (!window.confirm("Opravdu smazat tuto poptávku?")) return;
    try {
      await api.delete(`/admin/leads/${lead.id}`);
      toast.success("Smazáno.");
      onDeleted();
    } catch { toast.error("Nepodařilo se smazat."); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm" data-testid="lead-drawer" onClick={onClose}>
      <div
        className="absolute right-0 top-0 bottom-0 w-full md:w-[560px] bg-white shadow-water overflow-y-auto"
        onClick={(e)=>e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-line z-10 px-6 py-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">Detail poptávky</h2>
          <button data-testid="drawer-close" onClick={onClose} className="w-9 h-9 rounded-full bg-mist text-ink flex items-center justify-center"><X className="w-4 h-4"/></button>
        </div>
        <div className="p-6 space-y-5">
          <Row label="Jméno" value={lead.name || "—"} />
          <Row label="Telefon" value={<a href={`tel:${lead.phone}`} className="text-blue inline-flex items-center gap-1"><Phone className="w-4 h-4"/>{lead.phone}</a>} />
          <Row label="E-mail" value={lead.email ? <a href={`mailto:${lead.email}`} className="text-blue inline-flex items-center gap-1"><Mail className="w-4 h-4"/>{lead.email}</a> : "—"} />
          <Row label="WhatsApp" value={<a href={`https://wa.me/${lead.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="text-[#25D366] inline-flex items-center gap-1"><MessageCircle className="w-4 h-4"/>Otevřít</a>} />
          <Row label="Služba" value={SERVICE_LABEL[lead.service] || lead.service} />
          <Row label="Město" value={lead.city ? <span className="inline-flex items-center gap-1"><MapPin className="w-4 h-4 text-blue"/>{lead.city}</span> : "—"} />
          <Row label="Vytvořeno" value={new Date(lead.created_at).toLocaleString("cs-CZ")} />
          {(lead.address || lead.area_size) && (
            <Row label="Adresa / plocha" value={[lead.address, lead.area_size].filter(Boolean).join(" · ") || "—"} />
          )}
          {(lead.preferred_date || lead.preferred_time_slot) && (
            <Row label="Preferovaný termín" value={
              <span className="inline-flex items-center gap-2">
                {lead.preferred_date && <span>{new Date(lead.preferred_date + "T00:00:00").toLocaleDateString("cs-CZ", { day:"numeric", month:"long", year:"numeric" })}</span>}
                {lead.preferred_time_slot && (
                  <span className="inline-flex items-center rounded-pill bg-blue/10 text-blue px-2 py-0.5 text-xs font-semibold">
                    {{morning:"Dopoledne", afternoon:"Odpoledne", evening:"Podvečer", flexible:"Flexibilně"}[lead.preferred_time_slot] || lead.preferred_time_slot}
                  </span>
                )}
              </span>
            } />
          )}
          <div>
            <p className="text-xs font-display font-semibold text-slateMuted uppercase">Zpráva</p>
            <p className="mt-1 text-sm text-ink whitespace-pre-wrap rounded-2xl bg-mist p-4">{lead.message || "—"}</p>
          </div>

          {lead.photos && lead.photos.length > 0 && (
            <div>
              <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-2">Fotky ({lead.photos.length})</p>
              <div className="grid grid-cols-3 gap-2">
                {lead.photos.map((src, i) => (
                  <a key={i} href={src} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-xl border border-line">
                    <img src={src} alt={`Foto ${i+1}`} className="w-full h-full object-cover hover:scale-110 transition-transform"/>
                  </a>
                ))}
              </div>
            </div>
          )}

          {lead.email_log && lead.email_log.length > 0 && (
            <div>
              <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-2">Odeslané e-maily</p>
              <ul className="space-y-1.5">
                {lead.email_log.map((e, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 text-sm rounded-xl bg-mist/60 px-3 py-2">
                    <span className="text-ink">{EMAIL_KIND_LABEL[e.kind] || e.kind}</span>
                    <span className="text-xs text-slateMuted whitespace-nowrap">
                      {e.ok ? "✓" : "✕"} {new Date(e.at).toLocaleString("cs-CZ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-line pt-5">
            <p className="text-xs font-display font-semibold text-slateMuted uppercase mb-2">Stav</p>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger data-testid="drawer-status" className="w-full rounded-2xl bg-white border-line h-11 px-4"><SelectValue/></SelectTrigger>
              <SelectContent>
                {STATUS_OPTS.filter(o=>o.value!=="all").map((o)=> <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            {EMAIL_STATUSES.includes(status) && status !== lead.status && (
              lead.email
                ? <p className="mt-2 text-xs text-slateMuted">✉️ Uložením se zákazníkovi odešle e-mail na <b>{lead.email}</b>.</p>
                : <p className="mt-2 text-xs text-slateMuted">Zákazník nezadal e-mail — automatická notifikace se neodešle.</p>
            )}

            <p className="text-xs font-display font-semibold text-slateMuted uppercase mt-5 mb-2">Interní poznámka</p>
            <textarea
              data-testid="drawer-notes"
              rows={4} value={notes} onChange={(e)=>setNotes(e.target.value)}
              className="w-full rounded-2xl border border-line bg-white px-4 py-3 outline-none focus:border-blue resize-none"
              placeholder="Co jsme se zákazníkem dohodli…"
            />

            <div className="mt-5 flex flex-wrap gap-3">
              <button data-testid="drawer-save" disabled={saving} onClick={save}
                className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
                <Save className="w-4 h-4"/> Uložit
              </button>
              <button data-testid="drawer-delete" onClick={del} className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-red-600 px-5 py-2.5 font-display font-semibold hover:bg-red-50 transition-colors">
                <Trash2 className="w-4 h-4"/> Smazat
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div>
      <p className="text-xs font-display font-semibold text-slateMuted uppercase">{label}</p>
      <div className="text-ink mt-0.5">{value}</div>
    </div>
  );
}
