import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Inbox, Activity, CalendarDays, CheckCircle2, ArrowRight, TrendingUp, Wallet } from "lucide-react";
import {
  ResponsiveContainer, ComposedChart, Bar, Line, ReferenceDot, BarChart, XAxis, YAxis,
  CartesianGrid, Tooltip, LabelList,
} from "recharts";
import { toast, Toaster } from "sonner";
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

const PERIODS = [{ d: 7, label: "7 dní" }, { d: 30, label: "30 dní" }, { d: 90, label: "90 dní" }, { d: 365, label: "Rok" }];
const STATUS_KEYS = ["new", "contacted", "scheduled", "done", "rejected", "archived"];
const WEEKDAYS = ["Neděle", "Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota"];
const MONTHS = ["led", "úno", "bře", "dub", "kvě", "čvn", "čvc", "srp", "zář", "říj", "lis", "pro"];
const monthLabel = (key) => { const [y, m] = key.split("-"); return `${MONTHS[+m - 1]} ${y.slice(2)}`; };
const emptyBucket = () => ({ count: 0, new: 0, contacted: 0, scheduled: 0, done: 0, rejected: 0, archived: 0 });
function addInto(a, b) { a.count += b.count || 0; for (const k of STATUS_KEYS) a[k] += b[k] || 0; return a; }

/** Daily series → chart buckets: daily up to 30d, weekly for 90d, monthly for a year. */
function bucketize(daily, days) {
  if (days <= 30) return daily.map((d) => ({ ...d, label: shortDay(d.date) }));
  if (days <= 90) {
    const out = [];
    for (let i = 0; i < daily.length; i += 7) {
      const chunk = daily.slice(i, i + 7);
      const agg = chunk.reduce((a, d) => addInto(a, d), emptyBucket());
      agg.label = shortDay(chunk[0].date);
      out.push(agg);
    }
    return out;
  }
  const map = {};
  for (const d of daily) {
    const key = d.date.slice(0, 7);
    if (!map[key]) map[key] = emptyBucket();
    addInto(map[key], d);
  }
  return Object.keys(map).sort().map((k) => ({ ...map[k], label: monthLabel(k) }));
}

/** 7-point moving average (only meaningful on the daily view). */
function withMovingAvg(points) {
  return points.map((p, i) => {
    const slice = points.slice(Math.max(0, i - 6), i + 1);
    return { ...p, avg: Math.round((slice.reduce((a, x) => a + x.count, 0) / slice.length) * 10) / 10 };
  });
}

function ChartTooltip({ active, payload, label, labelFmt }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-xl bg-white border border-line shadow-soft px-3 py-2 text-sm">
      <div className="font-display font-semibold text-ink">{labelFmt ? labelFmt(label) : label}</div>
      <div className="text-slateMuted">{payload[0].value} poptávek</div>
    </div>
  );
}

/** Chart tooltip with a per-status breakdown for the hovered bucket. */
function StatusTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl bg-white border border-line shadow-soft px-3 py-2 text-sm min-w-[150px]">
      <div className="font-display font-semibold text-ink">{p.label}</div>
      <div className="text-slateMuted mb-1">{p.count} poptávek</div>
      {STATUS_KEYS.filter((k) => p[k] > 0).map((k) => (
        <div key={k} className="flex items-center justify-between gap-4 text-xs">
          <span className="text-slateMuted">{STATUS[k].label}</span>
          <span className="font-display font-semibold text-ink">{p[k]}</span>
        </div>
      ))}
    </div>
  );
}

export default function AdminHome() {
  const [stats, setStats] = useState(null);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const totalRef = useRef(null);

  useEffect(() => { document.title = "Přehled — smyjemeto.cz admin"; }, []);

  useEffect(() => {
    (async () => {
      try {
        const s = await api.get("/admin/leads/stats", { params: { days } });
        setStats(s.data);
        totalRef.current = s.data.total;
      } catch (e) { console.error(e); }
    })();
  }, [days]);

  // Poll every 60 s; toast when a new lead arrives.
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const s = await api.get("/admin/leads/stats", { params: { days } });
        if (totalRef.current != null && s.data.total > totalRef.current) {
          toast.success("🔔 Nová poptávka!");
        }
        totalRef.current = s.data.total;
        setStats(s.data);
      } catch (e) { /* ignore transient poll errors */ }
    }, 60000);
    return () => clearInterval(id);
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

  // Trend chart data (bucketed by period) + summaries.
  const isDaily = days <= 30;
  const points = withMovingAvg(bucketize(stats?.daily || [], days));
  const record = points.reduce((m, p) => (p.count > (m ? m.count : 0) ? p : m), null);
  const totalPeriod = (stats?.daily || []).reduce((a, d) => a + d.count, 0);
  const avgPerDay = days ? Math.round((totalPeriod / days) * 10) / 10 : 0;
  const wk = {};
  for (const d of stats?.daily || []) { const w = new Date(d.date + "T00:00:00").getDay(); wk[w] = (wk[w] || 0) + d.count; }
  const topWd = Object.keys(wk).sort((a, b) => wk[b] - wk[a])[0];
  const topWeekday = topWd != null && totalPeriod > 0 ? WEEKDAYS[+topWd] : "—";

  return (
    <div data-testid="admin-home" className="max-w-6xl mx-auto">
      <Toaster position="top-right" richColors />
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
                title="Vývoj poptávek"
                className="mt-8"
                action={
                  <div className="inline-flex rounded-pill bg-mist p-1">
                    {PERIODS.map((p) => (
                      <button key={p.d} onClick={() => setDays(p.d)} data-testid={`period-${p.d}`}
                        className={`px-3 py-1 rounded-pill text-xs font-display font-semibold transition-colors ${days === p.d ? "bg-white text-ink shadow-soft" : "text-slateMuted"}`}>
                        {p.label}
                      </button>
                    ))}
                  </div>
                }
              >
                {/* summaries */}
                <div className="flex flex-wrap gap-x-8 gap-y-2 mb-4 text-sm">
                  <span><b className="font-display text-ink">{totalPeriod}</b> <span className="text-slateMuted">poptávek</span></span>
                  <span><b className="font-display text-ink">{avgPerDay}</b> <span className="text-slateMuted">Ø / den</span></span>
                  <span><span className="text-slateMuted">Nejsilnější den:</span> <b className="font-display text-ink">{topWeekday}</b></span>
                  {record && record.count > 0 && (
                    <span className="text-amber-600"><span className="font-display font-semibold">Rekord: {record.count}</span> <span className="text-slateMuted">· {record.label}</span></span>
                  )}
                </div>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={points} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke={LINE} strokeDasharray="3 3" />
                      <XAxis dataKey="label" minTickGap={18} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={{ stroke: LINE }} />
                      <YAxis allowDecimals={false} width={28} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={false} />
                      <Tooltip content={<StatusTooltip />} cursor={{ fill: "rgba(0,153,219,0.06)" }} />
                      <Bar dataKey="count" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={34} />
                      {isDaily && <Line type="monotone" dataKey="avg" stroke={INK} strokeWidth={2} strokeDasharray="5 4" dot={false} />}
                      {record && record.count > 0 && <ReferenceDot x={record.label} y={record.count} r={5} fill="#F59E0B" stroke="#fff" strokeWidth={2} isFront />}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 flex items-center gap-5 text-xs text-slateMuted">
                  <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm" style={{ background: BLUE }} /> poptávky</span>
                  {isDaily && <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed" style={{ borderColor: INK }} /> klouzavý průměr (7 dní)</span>}
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: "#F59E0B" }} /> rekord</span>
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
