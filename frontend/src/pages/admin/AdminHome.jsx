import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Activity, CheckCircle2, Clock, ArrowRight } from "lucide-react";
import api from "../../lib/api";

const STATUS = {
  new: { label: "Nové", color: "text-blue", bg: "bg-blue/10" },
  contacted: { label: "Kontaktováno", color: "text-amber-700", bg: "bg-amber-100" },
  scheduled: { label: "Naplánováno", color: "text-purple-700", bg: "bg-purple-100" },
  done: { label: "Hotovo", color: "text-emerald-700", bg: "bg-emerald-100" },
  archived: { label: "Archiv", color: "text-slate-700", bg: "bg-slate-100" },
  rejected: { label: "Zamítnuto", color: "text-red-700", bg: "bg-red-100" },
};

export default function AdminHome() {
  const [stats, setStats] = useState(null);
  const [latest, setLatest] = useState([]);

  useEffect(() => {
    document.title = "Přehled — smyjemeto.cz admin";
    (async () => {
      try {
        const [s, l] = await Promise.all([
          api.get("/admin/leads/stats"),
          api.get("/admin/leads", { params: { limit: 5 } }),
        ]);
        setStats(s.data);
        setLatest(l.data);
      } catch (e) { console.error(e); }
    })();
  }, []);

  const totalNew = stats?.by_status?.new || 0;
  const total = stats?.total || 0;
  const done = stats?.by_status?.done || 0;
  const last30 = stats?.last_30_days || 0;

  return (
    <div data-testid="admin-home" className="max-w-6xl mx-auto">
      <h1 className="font-display text-3xl md:text-4xl font-black text-ink">Přehled</h1>
      <p className="text-slateMuted mt-1">Co se děje s poptávkami.</p>

      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={Inbox} label="Nových" value={totalNew} accent="bg-blue text-white shadow-water" testid="stat-new" />
        <Stat icon={Activity} label="Celkem" value={total} testid="stat-total" />
        <Stat icon={CheckCircle2} label="Hotových" value={done} testid="stat-done" />
        <Stat icon={Clock} label="Za 30 dní" value={last30} testid="stat-30d" />
      </div>

      <div className="mt-10 bg-white rounded-[28px] border border-line p-5 md:p-7">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">Poslední poptávky</h2>
          <Link to="/admin/leads" className="inline-flex items-center gap-1 text-blue text-sm font-display font-semibold hover:gap-2 transition-all">
            Všechny <ArrowRight className="w-4 h-4"/>
          </Link>
        </div>

        <div className="mt-4 divide-y divide-line">
          {latest.length === 0 && <p className="text-slateMuted py-6 text-sm">Žádné poptávky.</p>}
          {latest.map((l) => {
            const st = STATUS[l.status] || STATUS.new;
            return (
              <Link to={`/admin/leads?open=${l.id}`} key={l.id} className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 py-3 hover:bg-mist/50 -mx-2 px-2 rounded-xl transition-colors">
                <span className={`inline-flex items-center rounded-pill text-xs font-display font-semibold px-3 py-1 ${st.bg} ${st.color} w-fit`}>{st.label}</span>
                <span className="font-display font-bold text-ink">{l.name || "—"}</span>
                <span className="text-sm text-slateMuted">{l.phone}</span>
                <span className="text-sm text-slateMuted">{l.service}</span>
                <span className="md:ml-auto text-xs text-slateMuted">{new Date(l.created_at).toLocaleString("cs-CZ")}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, accent = "bg-white border border-line", testid }) {
  return (
    <div data-testid={testid} className={`rounded-[24px] p-5 ${accent}`}>
      <Icon className="w-5 h-5 opacity-70"/>
      <div className="mt-2 font-display text-3xl font-black">{value}</div>
      <div className="text-xs opacity-80">{label}</div>
    </div>
  );
}
