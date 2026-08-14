import React, { useEffect, useState, useCallback } from "react";
import api from "../../lib/api";
import { Search, UserPlus, RefreshCw, Phone, Mail, MessageCircle, X, Save, Trash2, Plus, MapPin, History } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { toast, Toaster } from "sonner";

const SERVICE_OPTS = [
  { value: "fasada", label: "Fasáda" }, { value: "dlazba", label: "Zámková dlažba" },
  { value: "strecha", label: "Střecha" }, { value: "terasa", label: "Terasa / dřevo" },
  { value: "cesta", label: "Příjezdová cesta" }, { value: "ploty", label: "Ploty a brány" }, { value: "jine", label: "Jiné" },
];
const SERVICE_LABEL = Object.fromEntries(SERVICE_OPTS.map((s) => [s.value, s.label]));
const STATUS_OPTS = [
  { value: "new", label: "Nové" }, { value: "contacted", label: "Kontaktováno" },
  { value: "scheduled", label: "Naplánováno" }, { value: "done", label: "Hotovo" },
  { value: "archived", label: "Archiv" }, { value: "rejected", label: "Zamítnuto" },
];
const STATUS_LABEL = Object.fromEntries(STATUS_OPTS.map((s) => [s.value, s.label]));
const STATUS_STYLE = {
  new: "bg-blue/10 text-blue", contacted: "bg-amber-100 text-amber-700", scheduled: "bg-purple-100 text-purple-700",
  done: "bg-emerald-100 text-emerald-700", archived: "bg-slate-100 text-slate-700", rejected: "bg-red-100 text-red-700",
};
const inputCls = "w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-sm outline-none focus:border-blue transition-colors";
const fmtCZK = (n) => (n || n === 0) && n !== "" ? Number(n).toLocaleString("cs-CZ") + " Kč" : null;
const priceInt = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : null; };
const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString("cs-CZ") : "—";

export default function AdminClients() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try { const r = await api.get("/admin/clients", { params: { q: q || undefined } }); setItems(r.data || []); }
    finally { setLoading(false); }
  }, [q]);

  useEffect(() => { document.title = "Klienti (CRM) — smyjemeto.cz admin"; }, []);
  useEffect(() => { fetchData(); }, [fetchData]);

  const sync = async () => {
    setSyncing(true);
    try { const r = await api.post("/admin/clients/sync"); toast.success(`Načteno z poptávek — ${r.data.clients} klientů.`); fetchData(); }
    catch { toast.error("Synchronizace se nezdařila."); }
    finally { setSyncing(false); }
  };

  return (
    <div data-testid="admin-clients" className="max-w-6xl mx-auto">
      <Toaster position="top-right" richColors />
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-black text-ink">Klienti (CRM)</h1>
          <p className="text-slateMuted mt-1">Kartotéka klientů — historie zakázek a útraty na jednom místě.</p>
        </div>
        <div className="flex items-center gap-2">
          <button data-testid="clients-sync" onClick={sync} disabled={syncing}
            className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-ink px-4 py-2.5 font-display font-semibold hover:bg-mist disabled:opacity-50 transition-colors">
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} /> Načíst z poptávek
          </button>
          <button data-testid="client-add" onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink transition-colors">
            <UserPlus className="w-4 h-4" /> Přidat klienta
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slateMuted absolute left-4 top-1/2 -translate-y-1/2" />
          <input data-testid="clients-search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Hledat (jméno, telefon, e-mail, město)…"
            className="w-full rounded-pill border border-line bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-blue" />
        </div>
        <span className="text-sm text-slateMuted ml-auto">{items.length} klientů</span>
      </div>

      {loading && <p className="mt-10 text-slateMuted">Načítám…</p>}
      {!loading && items.length === 0 && (
        <div className="mt-10 rounded-[28px] bg-white border border-line border-dashed p-12 text-center">
          <History className="w-10 h-10 text-slateMuted mx-auto" />
          <p className="mt-3 text-slateMuted">Zatím žádní klienti. Načtěte je z poptávek nebo přidejte ručně.</p>
        </div>
      )}
      {!loading && items.length > 0 && (
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((c) => (
            <button key={c.id} data-testid={`client-${c.id}`} onClick={() => setSelected(c.id)}
              className="text-left rounded-[24px] bg-white border border-line p-5 hover:shadow-water hover:border-blue/30 transition-all">
              <p className="font-display font-bold text-ink truncate">{c.name || "Bez jména"}</p>
              <p className="text-sm text-slateMuted truncate">{c.phone || c.email || "—"}</p>
              {c.city && <p className="text-xs text-slateMuted inline-flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" />{c.city}</p>}
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-slateMuted">{c.bookings_count} zak. · <span className="text-ink font-display font-semibold">{fmtCZK(c.total_spent) || "0 Kč"}</span></span>
                <span className="text-xs text-slateMuted">{c.last_booking_at ? fmtDate(c.last_booking_at) : ""}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && <ClientDrawer clientId={selected} onClose={() => setSelected(null)} onChanged={fetchData} />}
      {creating && <CreateClient onClose={() => setCreating(false)} onCreated={() => { setCreating(false); fetchData(); toast.success("Klient přidán."); }} />}
    </div>
  );
}

/* ---------- Client detail ---------- */
function ClientDrawer({ clientId, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const r = await api.get(`/admin/clients/${clientId}`);
    setData(r.data);
    const c = r.data.client;
    setF({ name: c.name || "", phone: c.phone || "", email: c.email || "", city: c.city || "", address: c.address || "", notes: c.notes || "" });
  }, [clientId]);
  useEffect(() => { load().catch(() => toast.error("Nepodařilo se načíst klienta.")); }, [load]);

  const save = async () => {
    if (!f.name.trim()) { toast.error("Vyplňte jméno."); return; }
    setSaving(true);
    try {
      await api.patch(`/admin/clients/${clientId}`, {
        name: f.name.trim(), phone: f.phone.trim() || null, email: f.email.trim() || null,
        city: f.city.trim() || null, address: f.address.trim() || null, notes: f.notes.trim() || null,
      });
      toast.success("Uloženo."); onChanged();
    } catch { toast.error("Nepodařilo se uložit."); }
    finally { setSaving(false); }
  };

  const del = async () => {
    if (!window.confirm("Smazat klienta? Historie zakázek zůstane.")) return;
    try { await api.delete(`/admin/clients/${clientId}`); toast.success("Smazáno."); onChanged(); onClose(); }
    catch { toast.error("Nepodařilo se smazat."); }
  };

  const waNum = (f?.phone || "").replace(/\D/g, "");

  return (
    <Drawer title="Detail klienta" onClose={onClose} testid="client-drawer"
      headerRight={f && (
        <div className="flex items-center gap-2">
          {f.phone && <a href={`tel:${f.phone}`} className="w-9 h-9 rounded-full bg-blue/10 text-blue flex items-center justify-center" aria-label="Zavolat"><Phone className="w-4 h-4" /></a>}
          {f.phone && <a href={`https://wa.me/${waNum}`} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-full bg-whatsapp/15 text-whatsapp flex items-center justify-center" aria-label="WhatsApp"><MessageCircle className="w-4 h-4" /></a>}
          {f.email && <a href={`mailto:${f.email}`} className="w-9 h-9 rounded-full bg-blue/10 text-blue flex items-center justify-center" aria-label="E-mail"><Mail className="w-4 h-4" /></a>}
        </div>
      )}>
      {!f ? <p className="text-slateMuted">Načítám…</p> : (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            <L label="Jméno *"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></L>
            <L label="Telefon"><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></L>
            <L label="E-mail" className="sm:col-span-2"><input className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></L>
            <L label="Město"><input className={inputCls} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></L>
            <L label="Adresa"><input className={inputCls} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></L>
            <L label="Poznámka" className="sm:col-span-2"><textarea rows={2} className={`${inputCls} resize-none`} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></L>
          </div>

          <div className="mt-3 flex items-center gap-6 text-sm">
            <span className="text-slateMuted">Zakázek: <b className="text-ink">{data?.bookings?.length || 0}</b></span>
            <span className="text-slateMuted">Utraceno: <b className="text-ink">{fmtCZK((data?.bookings || []).filter((b) => b.status === "done").reduce((a, b) => a + (b.final_price || b.estimated_price || 0), 0)) || "0 Kč"}</b></span>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button data-testid="client-save" disabled={saving} onClick={save}
              className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
              <Save className="w-4 h-4" /> {saving ? "Ukládám…" : "Uložit"}
            </button>
            <button data-testid="client-delete" onClick={del} className="inline-flex items-center gap-2 rounded-pill bg-white border border-line text-red-600 px-5 py-2.5 font-display font-semibold hover:bg-red-50 transition-colors">
              <Trash2 className="w-4 h-4" /> Smazat
            </button>
          </div>

          <div className="border-t border-line pt-5 mt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-display font-semibold text-slateMuted uppercase">Historie zakázek</p>
              <button data-testid="client-add-work" onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 rounded-pill bg-mist text-ink px-3 py-1.5 text-sm font-display font-semibold hover:bg-line transition-colors">
                <Plus className="w-4 h-4" /> Přidat práci
              </button>
            </div>
            {(data?.bookings || []).length === 0 && <p className="text-sm text-slateMuted">Zatím žádné zakázky.</p>}
            <div className="space-y-2">
              {(data?.bookings || []).map((b) => (
                <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-mist/50 px-4 py-2.5 text-sm">
                  <span className={`inline-flex rounded-pill text-xs font-display font-semibold px-2.5 py-0.5 ${STATUS_STYLE[b.status] || STATUS_STYLE.new}`}>{STATUS_LABEL[b.status] || b.status}</span>
                  <span className="text-ink font-medium">{SERVICE_LABEL[b.service] || b.service}</span>
                  <span className="ml-auto text-slateMuted">{fmtCZK(b.final_price) || fmtCZK(b.estimated_price) || "—"}</span>
                  <span className="text-xs text-slateMuted w-20 text-right">{fmtDate(b.created_at)}</span>
                </div>
              ))}
            </div>
          </div>

          {adding && <AddWork clientId={clientId} onClose={() => setAdding(false)} onAdded={() => { setAdding(false); load(); onChanged(); toast.success("Práce přidána."); }} />}
        </>
      )}
    </Drawer>
  );
}

/* ---------- Add work to client ---------- */
function AddWork({ clientId, onClose, onAdded }) {
  const [f, setF] = useState({ service: "jine", status: "done", work_date: "", final_price: "", estimated_price: "", area_size: "", message: "" });
  const [saving, setSaving] = useState(false);
  const set = (p) => setF((s) => ({ ...s, ...p }));

  const submit = async () => {
    setSaving(true);
    try {
      await api.post(`/admin/clients/${clientId}/bookings`, {
        service: f.service, status: f.status, work_date: f.work_date || null,
        final_price: priceInt(f.final_price), estimated_price: priceInt(f.estimated_price),
        area_size: f.area_size.trim() || null, message: f.message.trim() || null,
      });
      onAdded();
    } catch { toast.error("Nepodařilo se přidat."); }
    finally { setSaving(false); }
  };

  return (
    <Drawer title="Přidat práci ke klientovi" onClose={onClose} testid="add-work">
      <div className="grid sm:grid-cols-2 gap-3">
        <L label="Služba"><Select value={f.service} onValueChange={(v) => set({ service: v })}><SelectTrigger className="w-full rounded-2xl bg-white border-line h-10 px-4 text-sm"><SelectValue /></SelectTrigger><SelectContent>{SERVICE_OPTS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></L>
        <L label="Stav"><Select value={f.status} onValueChange={(v) => set({ status: v })}><SelectTrigger className="w-full rounded-2xl bg-white border-line h-10 px-4 text-sm"><SelectValue /></SelectTrigger><SelectContent>{STATUS_OPTS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></L>
        <L label="Datum práce"><input type="date" className={inputCls} value={f.work_date} onChange={(e) => set({ work_date: e.target.value })} /></L>
        <L label="Plocha"><input className={inputCls} value={f.area_size} onChange={(e) => set({ area_size: e.target.value })} placeholder="např. 120 m²" /></L>
        <L label="Odhad (Kč)"><input type="number" min="0" className={inputCls} value={f.estimated_price} onChange={(e) => set({ estimated_price: e.target.value })} /></L>
        <L label="Konečná cena (Kč)"><input type="number" min="0" className={inputCls} value={f.final_price} onChange={(e) => set({ final_price: e.target.value })} placeholder="→ obrat u dokončených" /></L>
        <L label="Poznámka" className="sm:col-span-2"><textarea rows={2} className={`${inputCls} resize-none`} value={f.message} onChange={(e) => set({ message: e.target.value })} /></L>
      </div>
      <div className="mt-5">
        <button data-testid="add-work-submit" disabled={saving} onClick={submit}
          className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-6 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
          <Plus className="w-4 h-4" /> {saving ? "Ukládám…" : "Přidat práci"}
        </button>
      </div>
    </Drawer>
  );
}

/* ---------- Create client ---------- */
function CreateClient({ onClose, onCreated }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", city: "", address: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const set = (p) => setF((s) => ({ ...s, ...p }));

  const submit = async () => {
    if (!f.name.trim()) { toast.error("Vyplňte jméno."); return; }
    setSaving(true);
    try {
      await api.post("/admin/clients", {
        name: f.name.trim(), phone: f.phone.trim() || null, email: f.email.trim() || null,
        city: f.city.trim() || null, address: f.address.trim() || null, notes: f.notes.trim() || null,
      });
      onCreated();
    } catch (e) {
      toast.error(e?.response?.status === 409 ? "Klient s tímto kontaktem už existuje." : "Nepodařilo se uložit.");
    } finally { setSaving(false); }
  };

  return (
    <Drawer title="Nový klient" onClose={onClose} testid="create-client">
      <div className="grid sm:grid-cols-2 gap-3">
        <L label="Jméno *"><input data-testid="new-client-name" className={inputCls} value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Jan Novák" /></L>
        <L label="Telefon"><input className={inputCls} value={f.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+420 …" /></L>
        <L label="E-mail" className="sm:col-span-2"><input className={inputCls} value={f.email} onChange={(e) => set({ email: e.target.value })} /></L>
        <L label="Město"><input className={inputCls} value={f.city} onChange={(e) => set({ city: e.target.value })} /></L>
        <L label="Adresa"><input className={inputCls} value={f.address} onChange={(e) => set({ address: e.target.value })} /></L>
        <L label="Poznámka" className="sm:col-span-2"><textarea rows={2} className={`${inputCls} resize-none`} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></L>
      </div>
      <div className="mt-6">
        <button data-testid="new-client-submit" disabled={saving} onClick={submit}
          className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-6 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
          <UserPlus className="w-4 h-4" /> {saving ? "Ukládám…" : "Přidat klienta"}
        </button>
      </div>
    </Drawer>
  );
}

/* ---------- shared ---------- */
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
