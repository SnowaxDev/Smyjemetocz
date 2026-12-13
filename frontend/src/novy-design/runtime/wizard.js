/* Průvodce poptávkou (stránka /poptavka) — odesílá přes backend.js (POST /api/lead);
   mimo produkci jen ukáže, co by se odeslalo. Převod původního inline skriptu. */
import { buildLead, sendLead, testBox } from "./backend";

export function initWizard(main) {
  const form = main.querySelector("#wizForm"); if (!form) return () => {};
  // Posluchače žijí s DOM stránky (při odchodu se zahodí celý <main>); druhé spuštění na stejném DOM (StrictMode) přeskočit.
  if (form.dataset.ndInit) return () => {};
  form.dataset.ndInit = "1";
  const card = main.querySelector("#pruvodce");
  const done = main.querySelector("#wizDone");
  const steps = [...form.querySelectorAll(".wiz-step")];
  const N = steps.length;
  const LABELS = ["Služba", "Kontakt", "Místo", "Termín", "Detail", "Shrnutí"];
  const SLOTS = { morning: "Dopoledne 8 — 12", afternoon: "Odpoledne 12 — 16", evening: "Podvečer 16 — 19", flexible: "Flexibilně kdykoli" };
  const CITIES = ["Dvůr Králové nad Labem", "Trutnov", "Jaroměř", "Hradec Králové", "Náchod", "Hostinné", "Nová Paka", "Vrchlabí", "Jičín", "Hořice", "Smiřice", "Česká Skalice", "Nové Město nad Metují", "Červený Kostelec", "Úpice", "Dobruška", "Opočno", "Třebechovice pod Orebem", "Nový Bydžov", "Rychnov nad Kněžnou", "Jilemnice", "Špindlerův Mlýn", "Semily", "Pardubice"];
  const MAX = 5;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const startedAt = Date.now();
  const $ = (s) => form.querySelector(s);
  const btnNext = $("[data-next]"), btnBack = $("[data-back]"), live = $("[data-live]");
  const items = [...form.querySelectorAll(".prog-item")];
  const rect = main.querySelector("#progRect");
  let cur = 1, files = [];

  /* města */
  const cityBox = $("[data-cities]");
  if (cityBox && !cityBox.children.length) {
    CITIES.concat("Jiné město…").forEach((c, i) => {
      const l = document.createElement("label"); l.className = "pill";
      const inp = document.createElement("input"); inp.type = "radio"; inp.name = "city"; inp.value = i === CITIES.length ? "__other" : c; if (i === 0) inp.required = true;
      l.append(inp, document.createTextNode(c)); cityBox.append(l);
    });
  }
  const otherWrap = $("[data-city-other]"), otherInp = $("#f-city-other");
  form.addEventListener("change", (e) => {
    if (e.target.name === "city") { otherWrap.hidden = e.target.value !== "__other"; if (!otherWrap.hidden) otherInp.focus(); clearErr("city"); }
    if (e.target.name === "service") clearErr("service");
    if (e.target.name === "consent") clearErr("consent");
    if (e.target.name === "preferred_time_slot" || e.target.name === "preferred_date") updatePicked();
  });
  form.addEventListener("input", (e) => { const k = { name: "name", phone: "phone", email: "email", address: "address", city_other: "city", preferred_date: "date" }[e.target.name]; if (k) clearErr(k); });

  /* datum: minulé dny zakázané */
  const dateInp = $("#f-date");
  const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  dateInp.min = todayISO();
  const fmtDate = (v) => { if (!v) return ""; const [y, m, d] = v.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" }); };
  const slotVal = () => { const r = form.querySelector("input[name=preferred_time_slot]:checked"); return r ? r.value : ""; };
  function termText() { const d = fmtDate(dateInp.value), s = SLOTS[slotVal()] || ""; return [d, s].filter(Boolean).join(" · "); }
  function updatePicked() { const t = termText(); $("[data-picked]").textContent = t ? "Vybráno: " + t : "Vybráno: zatím nic — klidně přeskočte."; }

  /* chyby */
  function setErr(key, msg) {
    const p = form.querySelector('[data-err="' + key + '"]'); if (!p) return;
    p.textContent = msg; p.closest(".field").setAttribute("data-invalid", "");
    const ctrl = form.querySelector('[aria-describedby~="' + p.id + '"]'); if (ctrl && ctrl.matches("input,textarea")) ctrl.setAttribute("aria-invalid", "true");
  }
  function clearErr(key) {
    const p = form.querySelector('[data-err="' + key + '"]'); if (!p) return;
    p.closest(".field").removeAttribute("data-invalid"); p.textContent = "";
    form.querySelectorAll('[aria-describedby~="' + p.id + '"]').forEach((c) => c.removeAttribute("aria-invalid"));
  }
  const val = (n) => ((form.elements[n] && form.elements[n].value) || "").trim();
  const checked = (n) => form.querySelector('input[name="' + n + '"]:checked');

  function validate(n) {
    ({ 1: ["service"], 2: ["name", "phone", "email"], 3: ["city", "address"], 4: ["date"], 6: ["consent"] }[n] || []).forEach(clearErr);
    const errs = [];
    if (n === 1 && !checked("service")) errs.push(["service", "Vyberte, co budeme čistit.", form.querySelector("input[name=service]")]);
    if (n === 2) {
      if (!val("name")) errs.push(["name", "Napište prosím jméno a příjmení.", $("#f-name")]);
      const ph = val("phone"); if (ph.length < 6 || !/^[+\d\s()/-]+$/.test(ph)) errs.push(["phone", "Zadejte platné telefonní číslo.", $("#f-phone")]);
      const em = val("email"); if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) errs.push(["email", "Zkontrolujte formát e-mailu.", $("#f-email")]);
    }
    if (n === 3) {
      const c = checked("city");
      if (!c) errs.push(["city", "Vyberte město, nebo zvolte „Jiné město…“.", form.querySelector("input[name=city]")]);
      else if (c.value === "__other" && !val("city_other")) errs.push(["city", "Napište název obce.", otherInp]);
      if (!val("address")) errs.push(["address", "Doplňte prosím ulici a číslo popisné.", $("#f-address")]);
    }
    if (n === 4 && dateInp.value && dateInp.value < todayISO()) errs.push(["date", "Vyberte dnešní nebo pozdější den.", dateInp]);
    if (n === 6 && !$("#f-consent").checked) errs.push(["consent", "Bez souhlasu poptávku odeslat nemůžeme — zaškrtněte ho prosím.", $("#f-consent")]);
    errs.forEach(([k, m]) => setErr(k, m));
    if (errs.length) { errs[0][2].focus(); live.textContent = ""; setTimeout(() => { live.textContent = errs[0][1]; }, 30); }
    return !errs.length;
  }

  /* zobrazení kroku */
  function show(n, focus) {
    cur = n;
    steps.forEach((s) => { const on = +s.dataset.step === n; s.hidden = !on; s.classList.remove("is-enter"); if (on && !reduce) { void s.offsetWidth; s.classList.add("is-enter"); } });
    items.forEach((li, i) => {
      const k = i + 1, b = li.querySelector("button");
      li.classList.toggle("is-done", k < n); li.classList.toggle("is-active", k === n);
      b.disabled = k >= n;
      if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.setAttribute("aria-label", "Krok " + k + ": " + LABELS[i] + (k < n ? " — hotovo, upravit" : k === n ? " — aktuální krok" : ""));
    });
    rect.style.transform = "scaleX(" + (n - 1) / (N - 1) + ")";
    form.querySelector("[data-count]").textContent = n;
    form.querySelector("[data-countlab]").textContent = LABELS[n - 1];
    btnBack.disabled = n === 1;
    btnNext.innerHTML = (n === N ? "Odeslat poptávku" : "Pokračovat") + ' <span class="arr" aria-hidden="true">→</span>';
    if (n === N) buildSummary();
    if (focus) {
      const top = card.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      steps[n - 1].querySelector(".wiz-q").focus({ preventScroll: true });
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate(cur)) return;
    if (cur < N) { show(cur + 1, true); return; }
    finish();
  });
  btnBack.addEventListener("click", () => { if (cur > 1) show(cur - 1, true); });
  items.forEach((li) => li.querySelector("button").addEventListener("click", (e) => { const k = +e.currentTarget.dataset.goto; if (k < cur) show(k, true); }));

  /* fotky: drag & drop + náhledy */
  const drop = $("[data-drop]"), fileInp = $("#f-photos"), thumbs = $("[data-thumbs]"), tcount = $("[data-thumbcount]");
  function addFiles(list) {
    clearErr("photos");
    const imgs = [...list].filter((f) => f.type.startsWith("image/"));
    if (list.length && !imgs.length) { setErr("photos", "Tohle nevypadá jako fotka — nahrajte prosím obrázek."); return; }
    let skipped = 0;
    imgs.forEach((f) => { if (files.length < MAX) files.push({ file: f, url: URL.createObjectURL(f) }); else skipped++; });
    if (skipped) setErr("photos", "Maximálně 5 fotek — " + (skipped === 1 ? "jednu" : "zbylé") + " jsme vynechali.");
    renderThumbs();
  }
  function renderThumbs() {
    thumbs.textContent = "";
    files.forEach((o, i) => {
      const li = document.createElement("li");
      const img = document.createElement("img"); img.src = o.url; img.alt = "Náhled fotky " + (i + 1) + ": " + o.file.name;
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Odebrat fotku " + (i + 1));
      b.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      b.addEventListener("click", () => { URL.revokeObjectURL(o.url); files.splice(i, 1); clearErr("photos"); renderThumbs(); fileInp.focus(); });
      li.append(img, b); thumbs.append(li);
    });
    tcount.hidden = !files.length; tcount.textContent = "Nahráno " + files.length + " / " + MAX + " fotek";
    const full = files.length >= MAX; drop.classList.toggle("is-full", full); fileInp.disabled = full;
  }
  fileInp.addEventListener("change", () => { addFiles(fileInp.files); fileInp.value = ""; });
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); if (!fileInp.disabled) drop.classList.add("is-over"); }));
  ["dragleave", "dragend"].forEach((ev) => drop.addEventListener(ev, (e) => { if (!drop.contains(e.relatedTarget)) drop.classList.remove("is-over"); }));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("is-over"); if (fileInp.disabled) return; addFiles(e.dataTransfer.files); });

  /* shrnutí */
  function cityText() { const c = checked("city"); if (!c) return ""; const name = c.value === "__other" ? val("city_other") : c.value; return [val("address"), name].filter(Boolean).join(", "); }
  function buildSummary() {
    const s = checked("service");
    const rows = [
      ["Služba", s ? s.value : "—", 1],
      ["Jméno", val("name") || "—", 2],
      ["Místo", cityText() || "—", 3],
      ["Telefon", val("phone") || "—", 2],
      ["Termín", termText() || "Nezadán — domluvíme se", 4],
      ["E-mail", val("email") || "Nevyplněno", 2],
      ["Plocha", val("area_size") || "Nevyplněno", 3],
      ["Fotek", String(files.length), 5],
      ["Popis", val("message") || "Bez popisu", 5, true],
    ];
    const dl = $("[data-summary]"); dl.textContent = "";
    rows.forEach(([k, v, step, wide]) => {
      const row = document.createElement("div"); row.className = "sum-row" + (wide ? " wide" : "");
      const box = document.createElement("div");
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      box.append(dt, dd);
      const b = document.createElement("button"); b.type = "button"; b.className = "sum-edit"; b.textContent = "Upravit";
      b.setAttribute("aria-label", "Upravit: " + k);
      b.addEventListener("click", () => show(step, true));
      row.append(box, b); dl.append(row);
    });
  }

  /* odeslání */
  async function finish() {
    const label = btnNext.innerHTML;
    btnNext.setAttribute("aria-busy", "true"); btnNext.disabled = true; btnNext.textContent = "Odesílám…";
    let res;
    try {
      const payload = await buildLead(form, files.map((o) => o.file), startedAt);
      res = await sendLead(payload);
    } catch (err) {
      btnNext.removeAttribute("aria-busy"); btnNext.disabled = false; btnNext.innerHTML = label;
      setErr("consent", err.message || "Odeslání se nepovedlo. Zkuste to prosím znovu nebo zavolejte +420 730 588 372.");
      return;
    }
    btnNext.removeAttribute("aria-busy"); btnNext.disabled = false; btnNext.innerHTML = label;
    const oldBox = done.querySelector(".test-box"); if (oldBox) oldBox.remove();
    if (res && res.test) { const tb = testBox(res.payload); (done.querySelector("[data-done-text]") || done).after(tb); }
    const first = val("name").split(/\s+/)[0] || "";
    const nameEl = done.querySelector("[data-done-name]"); nameEl.textContent = "";
    nameEl.append(", "); const sw = document.createElement("span"); sw.className = "swash"; sw.textContent = first || "že píšete"; nameEl.append(sw);
    const s = checked("service"), t = termText();
    const txt = done.querySelector("[data-done-text]"); txt.textContent = "";
    const GEN = { "Fasády": "fasády", "Zámková dlažba": "zámkové dlažby", "Střechy": "střechy", "Terasy a dřevo": "terasy a dřeva", "Příjezdové cesty": "příjezdové cesty", "Ploty a brány": "plotů a bran" };
    txt.append("Posudek na čištění "); const b = document.createElement("b"); b.textContent = (s && GEN[s.value]) || "vašeho povrchu"; txt.append(b);
    txt.append((t ? " (" + t + ")" : "") + " připravíme a pošleme vám cenu dle rozsahu i návrh termínu.");
    items.forEach((li) => { li.classList.add("is-done"); li.classList.remove("is-active"); });
    rect.style.transform = "scaleX(1)";
    form.hidden = true; done.hidden = false;
    card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    done.focus({ preventScroll: true });
  }

  done.querySelector("[data-again]").addEventListener("click", () => {
    files.forEach((o) => URL.revokeObjectURL(o.url)); files = []; renderThumbs();
    form.reset(); otherWrap.hidden = true; updatePicked();
    form.querySelectorAll(".field[data-invalid]").forEach((f) => f.removeAttribute("data-invalid"));
    done.hidden = true; form.hidden = false; show(1, true);
  });

  show(1, false);
  return () => { files.forEach((o) => URL.revokeObjectURL(o.url)); };
}
