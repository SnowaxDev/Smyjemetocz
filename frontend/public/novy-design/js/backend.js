/* Smyjemeto — nový design (NÁHLED) ↔ backend (FastAPI na Renderu).
   - Galerie před/po načítá skutečné zakázky z GET /api/portfolio.
   - Poptávka se sestaví přesně jako ve stávajícím webu (POST /api/lead, stejná data),
     ale v TESTOVACÍM REŽIMU se NEODEŠLE — jen se ukáže, co by se poslalo.
   Ostré odesílání = změnit TEST_MODE na false (až bude nový design schválený). */
(function () {
  'use strict';

  const TEST_MODE = true;
  const API = 'https://smyjemetocz.onrender.com/api'; // stejný backend jako stávající web (frontend/src/lib/api.js)
  const STARTED_AT = Date.now();

  const SERVICE = {
    'Fasády': 'fasada', 'Zámková dlažba': 'dlazba', 'Střechy': 'strecha',
    'Terasy a dřevo': 'terasa', 'Příjezdové cesty': 'cesta', 'Ploty a brány': 'ploty', 'Něco jiného': 'jine'
  };
  const CAT_LABEL = {
    fasada: 'Fasády', dlazba: 'Zámková dlažba', strecha: 'Střechy', terasa: 'Terasy a dřevo',
    cesta: 'Příjezdové cesty', ploty: 'Ploty a brány', jine: 'Jiné'
  };
  const FILTER_LABEL = { dlazba: 'Dlažba', ploty: 'Ploty', fasada: 'Fasády', strecha: 'Střechy', terasa: 'Terasy', cesta: 'Cesty', jine: 'Jiné' };

  /* ---------- Lišta náhledu: jasně říká, že jde o test, a přepíná na současný web ---------- */
  function previewBar() {
    const old = document.querySelector('.sandbox-badge');
    if (old) old.remove();
    const bar = document.createElement('div');
    bar.className = 'nahled-bar';
    bar.setAttribute('role', 'note');
    bar.innerHTML = '<span><b>Náhled nového designu</b> · testovací verze' +
      (TEST_MODE ? ' · poptávky se neodesílají' : '') + '</span>' +
      '<a href="/">Zobrazit současný web <span aria-hidden="true">→</span></a>';
    document.body.appendChild(bar);
    const st = document.createElement('style');
    st.textContent =
      '.nahled-bar{position:fixed;left:12px;bottom:12px;z-index:80;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;' +
      'max-width:calc(100% - 96px);padding:10px 16px;border-radius:999px;background:var(--ink);color:#fff;' +
      'font:500 13px/1.3 var(--font-body);box-shadow:var(--sh-lg)}' +
      '.nahled-bar b{font-weight:700;color:var(--aqua)}' +
      '.nahled-bar a{color:#fff;font-weight:700;text-decoration:underline;text-underline-offset:3px;min-height:32px;display:inline-flex;align-items:center}' +
      '@media (max-width:479px){.nahled-bar{border-radius:18px;font-size:12px;padding:8px 12px}}' +
      '.test-box{margin-top:24px;padding:20px 22px;border-radius:var(--r-lg);background:var(--mist);text-align:left;font-size:14px;line-height:1.5;color:var(--ink)}' +
      '.test-box h3{font:800 16px/1.3 var(--font-display);margin:0 0 8px}' +
      '.test-box dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:10px 0 0}' +
      '.test-box dt{color:var(--slate)}.test-box dd{margin:0;overflow-wrap:anywhere}' +
      '.api-state{margin:0 0 20px;font-size:14px;color:var(--slate)}';
    document.head.appendChild(st);
  }

  /* ---------- Fotky: zmenšit jako stávající web (max 1200 px, JPEG 0.72, base64) ---------- */
  function shrink(file, max = 1200, q = 0.72) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Fotku se nepodařilo načíst.')); };
      img.src = url;
    });
  }

  /* ---------- Poptávka: data pro POST /api/lead (schéma LeadCreate v backend/server.py) ---------- */
  async function buildLead(form, files) {
    const v = n => ((form.elements[n] && form.elements[n].value) || '').trim();
    const pick = n => { const c = form.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ''; };
    const cityPick = pick('city');
    const photos = [];
    for (const f of (files || []).slice(0, 5)) { try { photos.push(await shrink(f)); } catch (e) { /* vynechat nečitelnou fotku */ } }
    return {
      name: v('name') || null,
      phone: v('phone'),
      email: v('email') || null,
      service: SERVICE[pick('service')] || 'jine',
      city: (cityPick === '__other' ? v('city_other') : cityPick) || null,
      address: v('address') || null,
      message: v('message') || null,
      consent: !!(form.elements.consent && form.elements.consent.checked),
      website: v('website'),
      started_at: STARTED_AT,
      photos,
      preferred_date: v('preferred_date') || null,
      preferred_time_slot: pick('preferred_time_slot') || null,
      area_size: v('area_size') || null
    };
  }

  async function sendLead(payload) {
    if (TEST_MODE) {
      await new Promise(r => setTimeout(r, 600));
      return { test: true, payload };
    }
    const r = await fetch(API + '/lead', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((data && data.detail && (typeof data.detail === 'string' ? data.detail : 'Zkontrolujte prosím údaje.')) || 'Odeslání se nepovedlo. Zkuste to prosím znovu nebo zavolejte.');
    return data;
  }

  /* Testovací režim: shrnutí toho, co by šlo na backend (bez obsahu fotek) */
  function testBox(payload) {
    const box = document.createElement('div');
    box.className = 'test-box';
    const h = document.createElement('h3'); h.textContent = 'Testovací režim — poptávka nebyla odeslána';
    const p = document.createElement('p'); p.textContent = 'V ostrém provozu by šla na backend (POST /api/lead) tato data:';
    const dl = document.createElement('dl');
    const rows = [
      ['Služba', payload.service], ['Jméno', payload.name], ['Telefon', payload.phone], ['E-mail', payload.email],
      ['Město', payload.city], ['Adresa', payload.address], ['Termín', [payload.preferred_date, payload.preferred_time_slot].filter(Boolean).join(' · ')],
      ['Plocha', payload.area_size], ['Popis', payload.message], ['Fotky', payload.photos.length + ' ks (zmenšené na max. 1200 px)'],
      ['Souhlas', payload.consent ? 'ano' : 'ne']
    ];
    rows.forEach(([k, val]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = val || '—';
      dl.append(dt, dd);
    });
    box.append(h, p, dl);
    return box;
  }

  /* ---------- Galerie: skutečné zakázky z backendu ---------- */
  const ICO_PIN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const ICO_CAL = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const ICO_KNOB = '<svg class="ico" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg>';
  const dateCz = iso => { try { return new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };

  function jobCard(it, featured) {
    const li = document.createElement('li');
    li.className = 'job is-in' + (featured ? ' job--featured' : '');
    li.dataset.cat = it.category || 'jine';
    const ba = document.createElement('div'); ba.className = 'ba';
    const after = new Image(); after.src = it.after; after.alt = 'Po: ' + it.title; after.decoding = 'async'; after.loading = 'lazy';
    const before = new Image(); before.className = 'ba-before'; before.src = it.before; before.alt = 'Před: ' + it.title; before.decoding = 'async'; before.loading = 'lazy';
    ba.append(after, before);
    ba.insertAdjacentHTML('beforeend', '<span class="ba-tag ba-tag--before">Před</span><span class="ba-tag ba-tag--after">Po</span><div class="ba-line"></div>');
    const range = document.createElement('input');
    range.type = 'range'; range.min = 0; range.max = 100; range.value = 50;
    range.setAttribute('aria-label', 'Porovnání před a po: ' + it.title);
    ba.append(range);
    ba.insertAdjacentHTML('beforeend', '<div class="ba-knob" aria-hidden="true">' + ICO_KNOB + '</div>');
    const set = val => ba.style.setProperty('--pos', val + '%');
    range.addEventListener('input', () => set(range.value)); set(50);

    const body = document.createElement('div'); body.className = 'job-body';
    if (featured) body.insertAdjacentHTML('beforeend', '<span class="star-tag">Nejnovější zakázka</span>');
    const cat = document.createElement('span'); cat.className = 'cat'; cat.textContent = CAT_LABEL[it.category] || 'Jiné';
    const h3 = document.createElement('h3'); h3.textContent = it.title;
    const meta = document.createElement('div'); meta.className = 'job-meta';
    const loc = document.createElement('span'); loc.innerHTML = ICO_PIN; loc.append(it.location || '');
    meta.append(loc);
    const d = it.work_date || it.created_at;
    if (d) { const s = document.createElement('span'); s.innerHTML = ICO_CAL; const t = document.createElement('time'); t.dateTime = String(d).slice(0, 10); t.textContent = dateCz(d); s.append(t); meta.append(s); }
    body.append(cat, h3, meta);
    if (it.description) { const p = document.createElement('p'); p.className = 'desc'; p.textContent = it.description; body.append(p); }
    li.append(ba, body);
    return li;
  }

  async function loadPortfolio() {
    const list = document.querySelector('.jobs');
    const filters = document.querySelector('.filters');
    if (!list || !filters) return;
    const state = document.createElement('p'); state.className = 'api-state'; state.setAttribute('aria-live', 'polite');
    state.textContent = 'Načítáme aktuální zakázky…';
    list.before(state);
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 45000); // Render free se může probouzet ~30 s
      const r = await fetch(API + '/portfolio', { signal: ctrl.signal });
      clearTimeout(to);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const items = (await r.json()).filter(it => it && it.before && it.after && it.title);
      if (!items.length) { state.textContent = 'Zobrazujeme uložené zakázky.'; return; }
      list.textContent = '';
      items.forEach((it, i) => list.append(jobCard(it, i === 0)));
      // filtry podle skutečných kategorií
      const counts = {}; items.forEach(it => { const c = it.category || 'jine'; counts[c] = (counts[c] || 0) + 1; });
      filters.textContent = '';
      const mk = (f, label, n, on) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.dataset.filter = f;
        b.setAttribute('aria-pressed', String(on)); b.append(label + ' ');
        const s = document.createElement('span'); s.className = 'count'; s.textContent = n; b.append(s);
        b.addEventListener('click', () => {
          filters.querySelectorAll('.pill').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          let shown = 0;
          list.querySelectorAll('.job').forEach(j => { const ok = f === 'all' || j.dataset.cat === f; j.hidden = !ok; if (ok) shown++; });
          const st = document.getElementById('filter-status'); if (st) st.textContent = 'Zobrazeno: ' + shown + '.';
        });
        filters.append(b);
      };
      mk('all', 'Vše', items.length, true);
      Object.keys(counts).forEach(c => mk(c, FILTER_LABEL[c] || CAT_LABEL[c] || c, counts[c], false));
      state.textContent = 'Zakázky načtené z backendu (' + items.length + ').';
    } catch (e) {
      state.textContent = 'Aktuální zakázky se nepodařilo načíst, zobrazujeme uložené.';
    }
  }

  window.SMJ = { TEST_MODE, API, buildLead, sendLead, testBox };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  function init() { previewBar(); if (/pred-a-po\.html$/.test(location.pathname)) loadPortfolio(); }
})();
