import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Activity, CalendarDays, CheckCircle2, ArrowRight, TrendingUp, Wallet } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, LabelList,
} from "recharts";
import api from "../../lib/api";
import { CITIES } from "../../data/cities";

const BLUE = "#0099DB";
const INK = "#0A1F33";
const MUTED = "#4F6478";
const LINE = "#D7E0E8";

const STATUS = {
  new: { label: "Nové", color: "text-blue", bg: "bg-blue/10" },
  contacted: { label: "Kontaktováno", color: "text-amber-700", bg: "bg-amber-100" },
  scheduled: { label: "Naplánováno", color: "text-purple-700", bg: "bg-purple-100" },
  done: { label: "Hotovo", color: "text-emerald-700", bg: "bg-emerald-100" },
  archived: { label: "Archiv", color: "text-slate-700", bg: "bg-slate-100" },
  rejected: { label: "Zamítnuto", color: "text-red-700", bg: "bg-red-100" },
};
const STATUS_ORDER = ["new", "contacted", "scheduled", "done", "rejected", "archived"];

const SERVICE_LABEL = {
  fasada: "Fasáda", dlazba: "Zámková dlažba", strecha: "Střecha",
  terasa: "Terasa / dřevo", cesta: "Příjezdová cesta", ploty: "Ploty a brány", jine: "Jiné",
};

const cityLabel = (v) => CITIES.find((c) => c.slug === v)?.name || v;
const shortDay = (iso) => { const [, m, d] = iso.split("-"); return `${+d}.${+m}.`; };

function ChartTooltip({ active, payload, label, labelFmt }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-xl bg-white border border-line shadow-soft px-3 py-2 text-sm">
      <div className="font-display font-semibold text-ink">{labelFmt ? labelFmt(label) : label}</div>
      <div className="text-slateMuted">{payload[0].value} poptávek</div>
    </div>
  );
}

export default function AdminHome() {
  const [stats, setStats] = useState(null);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => { document.title = "Přehled — smyjemeto.cz admin"; }, []);

  useEffect(() => {
    (async () => {
      try {
        const s = await api.get("/admin/leads/stats", { params: { days } });
        setStats(s.data);
      } catch (e) { console.error(e); }
    })();
  }, [days]);

  useEffect(() => {
    (async () => {
      try {
        const l = await api.get("/admin/leads", { params: { limit: 6 } });
        setLatest(l.data.leads || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const total = stats?.total || 0;
  const serviceData = Object.entries(stats?.by_service || {})
    .map(([k, v]) => ({ name: SERVICE_LABEL[k] || k, count: v }))
    .sort((a, b) => b.count - a.count);
  const statusData = STATUS_ORDER
    .map((k) => ({ name: STATUS[k].label, count: stats?.by_status?.[k] || 0 }))
    .filter((d) => d.count > 0);
  const cityData = (stats?.by_city || []).map((c) => ({ name: cityLabel(c.name), count: c.count }));

  return (
    <div data-testid="admin-home" className="max-w-6xl mx-auto">
      <h1 className="font-display text-3xl md:text-4xl font-black text-ink">Přehled</h1>
      <p className="text-slateMuted mt-1">Statistiky vašich poptávek a klientely.</p>

      {loading ? (
        <p className="mt-10 text-slateMuted">Načítám…</p>
      ) : (
        <>
          {/* KPI tiles */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-5 gap-4">
            <Stat icon={Wallet} label="Obrat (dokončené)" value={`${(stats?.revenue || 0).toLocaleString("cs-CZ")} Kč`}
              accent="bg-ink text-white shadow-water" testid="stat-revenue" className="col-span-2 lg:col-span-1" />
            <Stat icon={Inbox} label="Nových" value={stats?.by_status?.new || 0} accent="bg-blue text-white shadow-water" testid="stat-new" />
            <Stat icon={Activity} label="Celkem" value={total} testid="stat-total" />
            <Stat icon={CalendarDays} label="Tento měsíc" value={stats?.this_month || 0} testid="stat-month" />
            <Stat icon={CheckCircle2} label="Hotových" value={stats?.by_status?.done || 0}
              sub={`konverze ${stats?.conversion_rate || 0} %`} testid="stat-done" />
          </div>

          {total === 0 ? (
            <div className="mt-8 rounded-[28px] bg-white border border-line border-dashed p-12 text-center">
              <TrendingUp className="w-10 h-10 text-slateMuted mx-auto" />
              <p className="mt-3 text-slateMuted">Zatím žádné poptávky. Grafy se objeví, jakmile přijde první.</p>
            </div>
          ) : (
            <>
              {/* Leads over time */}
              <Card
                title={`Poptávky za ${days} dní`}
                className="mt-8"
                action={
                  <div className="inline-flex rounded-pill bg-mist p-1">
                    {[30, 90].map((d) => (
                      <button key={d} onClick={() => setDays(d)}
                        className={`px-3 py-1 rounded-pill text-xs font-display font-semibold transition-colors ${days === d ? "bg-white text-ink shadow-soft" : "text-slateMuted"}`}>
                        {d} dní
                      </button>
                    ))}
                  </div>
                }
              >
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.daily} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="baFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={BLUE} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={BLUE} stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={LINE} strokeDasharray="3 3" />
                      <XAxis dataKey="date" tickFormatter={shortDay} interval={Math.max(3, Math.floor((stats.daily?.length || 30) / 8))} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={{ stroke: LINE }} />
                      <YAxis allowDecimals={false} width={28} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltip labelFmt={shortDay} />} />
                      <Area type="monotone" dataKey="count" stroke={BLUE} strokeWidth={2} fill="url(#baFill)" activeDot={{ r: 5, fill: BLUE }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* service + status */}
              <div className="mt-6 grid md:grid-cols-2 gap-6">
                <Card title="Podle služby">
                  <HBars data={serviceData} />
                </Card>
                <Card title="Podle stavu">
                  <HBars data={statusData} />
                </Card>
              </div>

              {/* cities + recent */}
              <div className="mt-6 grid lg:grid-cols-2 gap-6">
                <Card title="Nejčastější lokality (klientela)">
                  {cityData.length ? <HBars data={cityData} /> : <Empty>Zatím bez lokalit.</Empty>}
                </Card>
                <Card
                  title="Poslední poptávky"
                  action={<Link to="/admin/leads" className="inline-flex items-center gap-1 text-blue text-sm font-display font-semibold hover:gap-2 transition-all">Všechny <ArrowRight className="w-4 h-4" /></Link>}
                >
                  <div className="divide-y divide-line">
                    {latest.length === 0 && <Empty>Žádné poptávky.</Empty>}
                    {latest.map((l) => {
                      const st = STATUS[l.status] || STATUS.new;
                      return (
                        <Link to={`/admin/leads?open=${l.id}`} key={l.id} className="flex items-center gap-3 py-2.5 hover:bg-mist/50 -mx-2 px-2 rounded-xl transition-colors">
                          <span className={`inline-flex items-center rounded-pill text-xs font-display font-semibold px-2.5 py-0.5 ${st.bg} ${st.color} shrink-0`}>{st.label}</span>
                          <span className="font-display font-bold text-ink text-sm truncate">{l.name || "—"}</span>
                          <span className="text-xs text-slateMuted truncate hidden sm:block">{SERVICE_LABEL[l.service] || l.service}</span>
                          <span className="ml-auto text-xs text-slateMuted shrink-0">{new Date(l.created_at).toLocaleDateString("cs-CZ")}</span>
                        </Link>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/* Horizontal bar chart — single hue (magnitude), value labels, hover tooltip. */
function HBars({ data }) {
  const height = Math.max(120, data.length * 44);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, left: 0, bottom: 0 }} barCategoryGap={10}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={130} tick={{ fill: INK, fontSize: 12 }} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: "rgba(0,153,219,0.06)" }} content={<ChartTooltip />} />
          <Bar dataKey="count" fill={BLUE} radius={[4, 4, 4, 4]} maxBarSize={22}>
            <LabelList dataKey="count" position="right" style={{ fill: MUTED, fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Card({ title, action, className = "", children }) {
  return (
    <div className={`bg-white rounded-[24px] border border-line p-5 md:p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Empty({ children }) {
  return <p className="text-slateMuted py-6 text-sm">{children}</p>;
}

function Stat({ icon: Icon, label, value, sub, accent = "bg-white border border-line", testid, className = "" }) {
  return (
    <div data-testid={testid} className={`rounded-[24px] p-5 ${accent} ${className}`}>
      <Icon className="w-5 h-5 opacity-70" />
      <div className="mt-2 font-display text-3xl font-black">{value}</div>
      <div className="text-xs opacity-80">{label}</div>
      {sub && <div className="text-[11px] opacity-70 mt-0.5">{sub}</div>}
    </div>
  );
}
