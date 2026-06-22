import React, { useEffect, useState } from "react";
import api from "../../lib/api";
import { Trash2, Upload, Plus, X, Image as ImageIcon } from "lucide-react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../../components/ui/select";
import { toast, Toaster } from "sonner";
import BeforeAfter from "../../components/BeforeAfter";

const CATEGORIES = [
  { value: "fasada", label: "Fasáda" },
  { value: "dlazba", label: "Zámková dlažba" },
  { value: "strecha", label: "Střecha" },
  { value: "terasa", label: "Terasa / dřevo" },
  { value: "cesta", label: "Příjezdová cesta" },
  { value: "ploty", label: "Ploty a brány" },
  { value: "jine", label: "Jiné" },
];

const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = reject;
  r.readAsDataURL(file);
});

const compressImage = (file, maxWidth = 1400, quality = 0.78) => new Promise(async (resolve) => {
  try {
    const dataUrl = await fileToDataUrl(file);
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxWidth / img.width);
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  } catch { resolve(null); }
});

export default function AdminPortfolio() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    document.title = "Galerie — smyjemeto.cz admin";
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try { const r = await api.get("/portfolio"); setItems(r.data); }
    finally { setLoading(false); }
  };

  const del = async (id) => {
    if (!window.confirm("Smazat z galerie?")) return;
    try {
      await api.delete(`/admin/portfolio/${id}`);
      setItems((arr) => arr.filter((i) => i.id !== id));
      toast.success("Smazáno.");
    } catch { toast.error("Nepodařilo se smazat."); }
  };

  return (
    <div data-testid="admin-portfolio" className="max-w-6xl mx-auto">
      <Toaster position="top-right" richColors />
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-black text-ink">Galerie Před / Po</h1>
          <p className="text-slateMuted mt-1">Vlastní fotky, které se zobrazí na /pred-a-po.</p>
        </div>
        <button
          data-testid="portfolio-add"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink transition-colors"
        >
          {showForm ? <><X className="w-4 h-4"/> Zavřít</> : <><Plus className="w-4 h-4"/> Přidat</>}
        </button>
      </div>

      {showForm && (
        <UploadForm
          onCreated={(item) => {
            setItems((arr) => [item, ...arr]);
            setShowForm(false);
            toast.success("Přidáno do galerie.");
          }}
        />
      )}

      {loading && <p className="mt-10 text-slateMuted">Načítám…</p>}
      {!loading && items.length === 0 && (
        <div className="mt-10 rounded-[28px] bg-white border border-line border-dashed p-12 text-center">
          <ImageIcon className="w-10 h-10 text-slateMuted mx-auto"/>
          <p className="mt-3 text-slateMuted">Zatím prázdné. Přidejte první „před / po".</p>
        </div>
      )}
      {!loading && items.length > 0 && (
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((it) => (
            <div key={it.id} data-testid={`portfolio-${it.id}`} className="rounded-[28px] overflow-hidden bg-white border border-line group">
              <div className="aspect-[4/3] relative">
                <BeforeAfter before={it.before} after={it.after} alt={it.title} startAt={55} className="rounded-none"/>
              </div>
              <div className="p-4 flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-ink">{it.title}</h3>
                  <p className="text-xs text-slateMuted">{it.location} · {CATEGORIES.find(c=>c.value===it.category)?.label}</p>
                </div>
                <button
                  data-testid={`portfolio-delete-${it.id}`}
                  onClick={() => del(it.id)}
                  className="w-9 h-9 rounded-full bg-mist text-red-600 flex items-center justify-center hover:bg-red-50 transition-colors"
                  aria-label="Smazat"
                ><Trash2 className="w-4 h-4"/></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function UploadForm({ onCreated }) {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("fasada");
  const [before, setBefore] = useState(null);
  const [after, setAfter] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const pick = (which) => async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = await compressImage(file);
    if (which === "before") setBefore(data);
    else setAfter(data);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!before || !after) { toast.error("Vyberte obě fotky."); return; }
    if (!title || !location) { toast.error("Vyplňte název a lokalitu."); return; }
    setSubmitting(true);
    try {
      const r = await api.post("/admin/portfolio", { title, location, category, before, after });
      onCreated(r.data);
    } catch (e) {
      toast.error("Nepodařilo se uložit.");
    } finally { setSubmitting(false); }
  };

  return (
    <form onSubmit={submit} className="mt-6 rounded-[28px] bg-white border border-line p-5 md:p-7">
      <div className="grid md:grid-cols-3 gap-4">
        <label className="block">
          <span className="block text-sm font-display font-semibold text-ink mb-2">Název</span>
          <input data-testid="upload-title" value={title} onChange={(e)=>setTitle(e.target.value)} required
            className="w-full rounded-2xl border border-line bg-white px-4 py-2.5 outline-none focus:border-blue" placeholder="Fasáda rodinného domu"/>
        </label>
        <label className="block">
          <span className="block text-sm font-display font-semibold text-ink mb-2">Lokalita</span>
          <input data-testid="upload-location" value={location} onChange={(e)=>setLocation(e.target.value)} required
            className="w-full rounded-2xl border border-line bg-white px-4 py-2.5 outline-none focus:border-blue" placeholder="Trutnov"/>
        </label>
        <label className="block">
          <span className="block text-sm font-display font-semibold text-ink mb-2">Kategorie</span>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger data-testid="upload-category" className="w-full rounded-2xl bg-white border-line h-10"><SelectValue/></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c)=> <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
      </div>

      <div className="mt-5 grid md:grid-cols-2 gap-5">
        <Dropzone label="Foto PŘED" value={before} onChange={setBefore} onPick={pick("before")} testid="upload-before"/>
        <Dropzone label="Foto PO" value={after} onChange={setAfter} onPick={pick("after")} testid="upload-after"/>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button type="submit" data-testid="upload-submit" disabled={submitting}
          className="inline-flex items-center gap-2 rounded-pill bg-blue text-white px-6 py-2.5 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors">
          <Upload className="w-4 h-4"/> {submitting ? "Ukládám…" : "Přidat do galerie"}
        </button>
      </div>
    </form>
  );
}

function Dropzone({ label, value, onChange, onPick, testid }) {
  return (
    <div>
      <p className="text-sm font-display font-semibold text-ink mb-2">{label}</p>
      {value ? (
        <div className="relative rounded-2xl overflow-hidden border border-line aspect-[4/3]">
          <img src={value} alt={label} className="w-full h-full object-cover"/>
          <button type="button" onClick={()=>onChange(null)} className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/95 text-ink flex items-center justify-center shadow-soft" aria-label="Odebrat"><X className="w-4 h-4"/></button>
        </div>
      ) : (
        <label className="block aspect-[4/3] rounded-2xl border-2 border-dashed border-line bg-mist/30 hover:bg-mist hover:border-blue/40 transition-colors cursor-pointer flex flex-col items-center justify-center text-slateMuted text-sm">
          <Upload className="w-6 h-6 mb-2"/>
          <span>Klepněte pro výběr</span>
          <input data-testid={testid} type="file" accept="image/*" className="hidden" onChange={onPick}/>
        </label>
      )}
    </div>
  );
}
