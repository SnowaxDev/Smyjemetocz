/* Smyjemeto — nový design ↔ backend (FastAPI na Renderu, stejné API jako dosud).
   - Galerie před/po: skutečné zakázky z GET /api/portfolio.
   - Poptávka: POST /api/lead se stejnými daty jako původní web.
   OSTRÝ REŽIM jen na produkční doméně smyjemeto.cz (nebo REACT_APP_LEADS_LIVE=true).
   Na náhledech (Vercel preview, localhost) se poptávky NEODESÍLAJÍ — jen se ukáže, co by se poslalo. */
import { API_BASE } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { washSlider } from "./motion";

const API = API_BASE;
export const LIVE =
  /(^|\.)smyjemeto\.cz$/i.test(window.location.hostname) || process.env.REACT_APP_LEADS_LIVE === "true";

export const SERVICE = {
  "Fasády": "fasada", "Zámková dlažba": "dlazba", "Střechy": "strecha",
  "Terasy a dřevo": "terasa", "Příjezdové cesty": "cesta", "Ploty a brány": "ploty", "Něco jiného": "jine",
};
const CAT_LABEL = {
  fasada: "Fasády", dlazba: "Zámková dlažba", strecha: "Střechy", terasa: "Terasy a dřevo",
  cesta: "Příjezdové cesty", ploty: "Ploty a brány", jine: "Jiné",
};
const FILTER_LABEL = { dlazba: "Dlažba", ploty: "Ploty", fasada: "Fasády", strecha: "Střechy", terasa: "Terasy", cesta: "Cesty", jine: "Jiné" };

/* ---------- Lišta testovací verze (jen mimo produkci) ---------- */
export function previewBar() {
  if (LIVE || document.querySelector(".nahled-bar")) return () => {};
  const bar = document.createElement("div");
  bar.className = "nahled-bar";
  bar.setAttribute("role", "note");
  bar.innerHTML = "<span><b>Testovací verze nového webu</b> · poptávky se neodesílají</span>";
  document.body.appendChild(bar);
  return () => bar.remove();
}

/* ---------- Fotky: zmenšit jako původní web (max 1200 px, JPEG 0.72, base64) ---------- */
function shrink(file, max = 1200, q = 0.72) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Fotku se nepodařilo načíst.")); };
    img.src = url;
  });
}

/* ---------- Poptávka: data pro POST /api/lead (schéma LeadCreate v backend/server.py) ---------- */
export async function buildLead(form, files, startedAt) {
  const v = (n) => ((form.elements[n] && form.elements[n].value) || "").trim();
  const pick = (n) => { const c = form.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ""; };
  const cityPick = pick("city");
  const photos = [];
  for (const f of (files || []).slice(0, 5)) { try { photos.push(await shrink(f)); } catch (e) { /* vynechat nečitelnou fotku */ } }
  return {
    name: v("name") || null,
    phone: v("phone"),
    email: v("email") || null,
    service: SERVICE[pick("service")] || "jine",
    city: (cityPick === "__other" ? v("city_other") : cityPick) || null,
    address: v("address") || null,
    message: v("message") || null,
    consent: !!(form.elements.consent && form.elements.consent.checked),
    website: v("website"),
    started_at: startedAt,
    photos,
    preferred_date: v("preferred_date") || null,
    preferred_time_slot: pick("preferred_time_slot") || null,
    area_size: v("area_size") || null,
  };
}

export async function sendLead(payload) {
  if (!LIVE) {
    await new Promise((r) => setTimeout(r, 600));
    return { test: true, payload };
  }
  const r = await fetch(API + "/lead", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const d = data && data.detail;
    throw new Error((typeof d === "string" && d) || (r.status === 429 ? "Odeslali jste už několik poptávek — zavolejte nám prosím na +420 730 588 372." : "Odeslání se nepovedlo. Zkuste to prosím znovu nebo zavolejte +420 730 588 372."));
  }
  trackEvent("generate_lead", { service: payload.service });
  return data;
}

/* Testovací režim: shrnutí toho, co by šlo na backend (bez obsahu fotek) */
export function testBox(payload) {
  const box = document.createElement("div");
  box.className = "test-box";
  const h = document.createElement("h3"); h.textContent = "Testovací verze — poptávka nebyla odeslána";
  const p = document.createElement("p"); p.textContent = "Na ostrém webu by šla na backend (POST /api/lead) tato data:";
  const dl = document.createElement("dl");
  const rows = [
    ["Služba", payload.service], ["Jméno", payload.name], ["Telefon", payload.phone], ["E-mail", payload.email],
    ["Město", payload.city], ["Adresa", payload.address], ["Termín", [payload.preferred_date, payload.preferred_time_slot].filter(Boolean).join(" · ")],
    ["Plocha", payload.area_size], ["Popis", payload.message], ["Fotky", (payload.photos || []).length + " ks (zmenšené na max. 1200 px)"],
    ["Souhlas", payload.consent ? "ano" : "ne"],
  ];
  rows.forEach(([k, val]) => {
    const dt = document.createElement("dt"); dt.textContent = k;
    const dd = document.createElement("dd"); dd.textContent = val || "—";
    dl.append(dt, dd);
  });
  box.append(h, p, dl);
  return box;
}

/* ---------- Rychlý formulář „Zavolejte mi“ (Kontakt) ---------- */
export function initQuickForm(main) {
  const f = main.querySelector("form[data-quick]");
  if (!f) return () => {};
  const startedAt = Date.now();
  const btn = f.querySelector("button[type=submit]");
  const label = btn ? btn.innerHTML : "";
  const onSubmit = async (e) => {
    e.preventDefault();
    let ok = true;
    f.querySelectorAll("[required]").forEach((inp) => {
      const fld = inp.closest(".field");
      const bad = !inp.value.trim() || (inp.name === "phone" && (inp.value.trim().length < 6 || !/^[+\d\s()/-]+$/.test(inp.value.trim())));
      if (fld) fld.toggleAttribute("data-invalid", bad);
      if (bad) ok = false;
    });
    if (!ok) { const first = f.querySelector(".field[data-invalid] input"); if (first) first.focus(); return; }
    const v = (n) => ((f.elements[n] && f.elements[n].value) || "").trim();
    const payload = {
      name: v("name"), phone: v("phone"), email: null, service: "jine",
      city: "Neuvedeno", address: "Neuvedeno — žádost o zavolání",
      message: ("Žádost o zavolání z kontaktní stránky." + (v("message") ? "\n\n" + v("message") : "")).slice(0, 2000),
      consent: true, website: "", started_at: startedAt, photos: [],
    };
    if (btn) { btn.setAttribute("aria-busy", "true"); btn.disabled = true; btn.textContent = "Odesílám…"; }
    try {
      const res = await sendLead(payload);
      const done = f.querySelector("[data-done]");
      f.querySelectorAll(".field,button[type=submit]").forEach((x) => { x.hidden = true; });
      if (done) {
        done.hidden = false;
        if (res && res.test) done.append(testBox(res.payload));
      }
    } catch (err) {
      if (btn) { btn.removeAttribute("aria-busy"); btn.disabled = false; btn.innerHTML = label; }
      const note = f.querySelector(".qf-note");
      if (note) { note.textContent = err.message; note.setAttribute("role", "alert"); }
    }
  };
  f.addEventListener("submit", onSubmit);
  return () => f.removeEventListener("submit", onSubmit);
}

/* ---------- Galerie: skutečné zakázky z backendu ---------- */
const ICO_PIN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const ICO_CAL = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
const ICO_KNOB = '<svg class="ico" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg>';
const dateCz = (iso) => { try { return new Date(iso).toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; } };

function jobCard(it, featured) {
  const li = document.createElement("li");
  li.className = "job is-in" + (featured ? " job--featured" : "");
  li.dataset.cat = it.category || "jine";
  const ba = document.createElement("div"); ba.className = "ba";
  const after = new Image(); after.src = it.after; after.alt = "Po: " + it.title; after.decoding = "async"; after.loading = "lazy";
  const before = new Image(); before.className = "ba-before"; before.src = it.before; before.alt = "Před: " + it.title; before.decoding = "async"; before.loading = "lazy";
  ba.append(after, before);
  ba.insertAdjacentHTML("beforeend", '<span class="ba-tag ba-tag--before">Před</span><span class="ba-tag ba-tag--after">Po</span><div class="ba-line"></div>');
  const range = document.createElement("input");
  range.type = "range"; range.min = 0; range.max = 100; range.value = 50;
  range.setAttribute("aria-label", "Porovnání před a po: " + it.title);
  ba.append(range);
  ba.insertAdjacentHTML("beforeend", '<div class="ba-knob" aria-hidden="true">' + ICO_KNOB + "</div>");
  const set = (val) => ba.style.setProperty("--pos", val + "%");
  range.addEventListener("input", () => set(range.value)); set(50);

  const body = document.createElement("div"); body.className = "job-body";
  if (featured) body.insertAdjacentHTML("beforeend", '<span class="star-tag">Nejnovější zakázka</span>');
  const cat = document.createElement("span"); cat.className = "cat"; cat.textContent = CAT_LABEL[it.category] || "Jiné";
  const h3 = document.createElement("h3"); h3.textContent = it.title;
  const meta = document.createElement("div"); meta.className = "job-meta";
  const loc = document.createElement("span"); loc.innerHTML = ICO_PIN; loc.append(it.location || "");
  meta.append(loc);
  const d = it.work_date || it.created_at;
  if (d) { const s = document.createElement("span"); s.innerHTML = ICO_CAL; const t = document.createElement("time"); t.dateTime = String(d).slice(0, 10); t.textContent = dateCz(d); s.append(t); meta.append(s); }
  body.append(cat, h3, meta);
  if (it.description) { const p = document.createElement("p"); p.className = "desc"; p.textContent = it.description; body.append(p); }
  li.append(ba, body);
  return li;
}

/* Načtení portfolia: Render (free) se po nečinnosti probouzí až ~1 minutu a odpověď má desítky MB
   (fotky v base64). Proto: delší limit na první odpověď, 3 pokusy s „probuzením“ přes /health
   a sdílený výsledek pro celou návštěvu (při návratu na stránku se už nestahuje znovu). */
let portfolioPromise = null;
export function fetchPortfolio(onRetry) {
  if (portfolioPromise) return portfolioPromise;
  portfolioPromise = (async () => {
    let lastErr;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 75000);
        const r = await fetch(API + "/portfolio", { signal: ctrl.signal });
        clearTimeout(to); // samotné stahování dat už nepřerušujeme (pomalý mobil)
        if (!r.ok) throw new Error("HTTP " + r.status);
        const data = await r.json();
        return Array.isArray(data) ? data : [];
      } catch (e) {
        lastErr = e;
        if (attempt < 3) {
          if (onRetry) onRetry(attempt);
          await fetch(API + "/health").catch(() => {});
          await new Promise((res) => setTimeout(res, 2500 * attempt));
        }
      }
    }
    throw lastErr;
  })();
  portfolioPromise.catch(() => { portfolioPromise = null; });
  return portfolioPromise;
}

export function loadPortfolio(main, S) {
  const list = main.querySelector(".jobs");
  const filters = main.querySelector(".filters");
  if (!list || !filters) return;
  main.querySelectorAll(".api-state").forEach((el) => el.remove());
  const state = document.createElement("p"); state.className = "api-state"; state.setAttribute("aria-live", "polite");
  state.textContent = "Načítáme aktuální zakázky…";
  list.before(state);
  const slow = S.later(() => { state.textContent = "Načítáme aktuální zakázky… (server se probouzí, může to trvat až minutu)"; }, 6000);
  fetchPortfolio(() => { state.textContent = "Server se ještě probouzí — zkoušíme to znovu…"; })
    .then((raw) => {
      clearTimeout(slow);
      if (S.dead) return;
      const items = raw.filter((it) => it && it.before && it.after && it.title);
      if (!items.length) { state.textContent = "Zobrazujeme uložené zakázky."; return; }
      list.textContent = "";
      items.forEach((it, i) => list.append(jobCard(it, i === 0)));
      list.querySelectorAll(".ba").forEach((ba) => washSlider(S, ba));
      const counts = {}; items.forEach((it) => { const c = it.category || "jine"; counts[c] = (counts[c] || 0) + 1; });
      filters.textContent = "";
      const plural = (n) => (n === 1 ? "zakázka" : n >= 2 && n <= 4 ? "zakázky" : "zakázek");
      const mk = (f, label, n, on) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "pill"; b.dataset.filter = f;
        b.setAttribute("aria-pressed", String(on)); b.append(label + " ");
        const s = document.createElement("span"); s.className = "count"; s.textContent = n; b.append(s);
        b.addEventListener("click", () => {
          filters.querySelectorAll(".pill").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          let shown = 0;
          list.querySelectorAll(".job").forEach((j) => { const ok = f === "all" || j.dataset.cat === f; j.hidden = !ok; if (ok) shown++; });
          const st = main.querySelector("#filter-status"); if (st) st.textContent = "Zobrazeno: " + shown + " " + plural(shown) + ".";
        });
        filters.append(b);
      };
      mk("all", "Vše", items.length, true);
      Object.keys(counts).forEach((c) => mk(c, FILTER_LABEL[c] || CAT_LABEL[c] || c, counts[c], false));
      state.textContent = "Aktuální zakázky (" + items.length + ").";
    })
    .catch(() => {
      clearTimeout(slow);
      if (!S.dead) state.textContent = "Aktuální zakázky se teď nepodařilo načíst, zobrazujeme uložené. Zkuste stránku obnovit za chvíli.";
    });
}

/* Statický filtr galerie (než se načtou zakázky z backendu) */
export function initStaticFilter(main) {
  const box = main.querySelector(".filters");
  if (!box || box.dataset.ndInit) return;
  box.dataset.ndInit = "1";
  const btns = [...box.querySelectorAll("[data-filter]")];
  const status = main.querySelector("#filter-status");
  const plural = (n) => (n === 1 ? "zakázka" : n >= 2 && n <= 4 ? "zakázky" : "zakázek");
  btns.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.filter; let n = 0;
    btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    main.querySelectorAll(".job").forEach((j) => {
      const show = f === "all" || j.dataset.cat === f;
      j.hidden = !show;
      if (show) { n++; j.classList.add("is-in"); j.classList.remove("pop"); void j.offsetWidth; j.classList.add("pop"); }
    });
    if (status) status.textContent = "Zobrazeno: " + n + " " + plural(n) + ".";
  }));
}
