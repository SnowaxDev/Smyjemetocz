# Nasazení smyjemeto.cz — Frontend (Vercel) + Backend (Render)

Architektura test serveru:

```
 Návštěvník ──▶ Vercel (React SPA)  ──HTTPS /api──▶  Render (FastAPI)  ──▶  MongoDB Atlas
                REACT_APP_BACKEND_URL                  uvicorn server:app        (free M0)
```

Pořadí nasazení: **1) MongoDB → 2) Backend (Render) → 3) Frontend (Vercel)**.
Frontend potřebuje znát URL backendu, proto jde až jako poslední.

---

## 0. Prerekvizity

- Repo na GitHubu (tento projekt).
- Účet na [MongoDB Atlas](https://www.mongodb.com/atlas) (zdarma).
- Účet na [Render](https://render.com) (zdarma).
- Účet na [Vercel](https://vercel.com) (zdarma).
- *(Volitelně)* [Resend](https://resend.com) API klíč pro odesílání e-mailů. Bez něj
  se poptávky normálně ukládají, jen se neposílá e-mail.

---

## 1. MongoDB Atlas (databáze)

1. Vytvoř free **M0** cluster.
2. **Database Access** → vytvoř uživatele (jméno + heslo).
3. **Network Access** → Add IP → `0.0.0.0/0` (povolit odkudkoli — pro test server OK).
4. **Connect → Drivers** → zkopíruj connection string, např.:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   Tohle bude `MONGO_URL`. Heslo v URL nahraď skutečným.

---

## 2. Backend na Render

V repu je připravený **`render.yaml`** (Blueprint) a `backend/requirements.txt` obsahuje
jen závislosti, které backend reálně potřebuje (bez emergent balíků jako
`emergentintegrations` nebo privátního litellm wheelu, které se na Renderu nenainstalují).

### Varianta A — Blueprint (doporučeno)
1. Render → **New → Blueprint** → vyber tento repozitář.
2. Render načte `render.yaml` a vytvoří službu `smyjemeto-api`.
3. Doplň proměnné označené „set in dashboard“:
   - `MONGO_URL` — z kroku 1
   - `ADMIN_PASSWORD` — silné heslo pro admin
   - *(volitelné)* `RESEND_API_KEY`, `BUSINESS_EMAIL`
   - `CORS_ORIGINS` — pro test nech prázdné (default `*`)
   - `JWT_SECRET` se vygeneruje automaticky, `DB_NAME=smyjemeto` je předvyplněné.
4. **Apply / Deploy.**

### Varianta B — ručně (New → Web Service)
- **Root Directory:** `backend`
- **Runtime:** Python
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn server:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/health`
- Přidej stejné env proměnné jako výše (viz `backend/.env.example`).

### Ověření backendu
Po deployi otevři:
```
https://<tvuj-backend>.onrender.com/api/health      → {"status":"healthy", ...}
https://<tvuj-backend>.onrender.com/api/            → {"service":"smyjemeto.cz","status":"ok"}
```
> Pozn.: Free plán Renderu službu po nečinnosti uspí — první request po probuzení
> trvá ~30–60 s. To je normální.

Zkopíruj si **URL backendu** (např. `https://smyjemeto-api.onrender.com`) — bez lomítka na konci.

---

## 3. Frontend na Vercel

V repu je připravený **`frontend/vercel.json`** (SPA rewrites, aby fungovalo
client-side routování jako `/sluzby`, `/admin`, atd.).

1. Vercel → **Add New → Project** → vyber tento repozitář.
2. **Root Directory:** nastav na `frontend` (důležité — projekt je v podsložce).
3. Framework Preset se detekuje jako *Create React App* (build `yarn build`, output `build`).
4. **Environment Variables** → přidej:
   | Name | Value |
   |------|-------|
   | `REACT_APP_BACKEND_URL` | URL backendu z kroku 2, např. `https://smyjemeto-api.onrender.com` |
   > Bez lomítka na konci. Aplikace volá `${REACT_APP_BACKEND_URL}/api/...`.
5. **Deploy.**

### Ověření frontendu
- Otevři přidělenou Vercel URL (např. `https://smyjemeto.vercel.app`).
- Projdi stránky, odešli testovací poptávku na `/poptavka`.
- Přihlas se do administrace na `/admin/login` (údaje = `ADMIN_EMAIL` + `ADMIN_PASSWORD`).

---

## 4. Propojení / CORS

Backend i s defaultem `CORS_ORIGINS=*` funguje — frontend se autentizuje přes
`Authorization: Bearer` token (žádné cookies), takže wildcard je pro test bezpečný.

Pro produkci nastav na Renderu `CORS_ORIGINS` na konkrétní Vercel doménu, např.:
```
CORS_ORIGINS=https://smyjemeto.vercel.app
```
(více domén odděl čárkou). Po změně backend redeployni.

---

## 5. Lokální spuštění (volitelné)

**Backend:**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env      # a vyplň MONGO_URL, JWT_SECRET, ADMIN_PASSWORD
uvicorn server:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
yarn install
cp .env.example .env       # REACT_APP_BACKEND_URL=http://localhost:8000
yarn start
```

---

## 6. Backend testy

Self-contained e2e sada — pouští reálnou FastAPI aplikaci proti in-memory Mongo
(mongomock-motor), nepotřebuje běžící server ani databázi:

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
pytest tests/ -v          # 43 testů: zákazník + admin + bezpečnost + rate-limit
```

---

## 7. Google Analytics 4 + Search Console

Analytika je **vypnutá, dokud nenastavíš `REACT_APP_GA_ID`** — bez ní web jede bez
jakéhokoli trackingu. Po nastavení se GA načte s **Consent Mode v2** (default
denied) a začne sbírat data až po souhlasu v cookie liště.

### Google Analytics 4
1. [analytics.google.com](https://analytics.google.com) → vytvoř účet + property
   (typ *Web*), zadej doménu `smyjemeto.cz`.
2. Admin → **Data Streams** → web stream → zkopíruj **Measurement ID** `G-XXXXXXXXXX`.
3. Na Vercelu přidej env `REACT_APP_GA_ID=G-XXXXXXXXXX` → **Redeploy**.
4. Ověř v GA4 → *Realtime*, že se návštěva po kliknutí na „Souhlasím" zaznamená.

### Google Search Console
1. [search.google.com/search-console](https://search.google.com/search-console) →
   Add property → **URL prefix** `https://smyjemeto.cz`.
2. Ověření vlastnictví — nejjednodušší cesty:
   - **Přes Google Analytics** (když máš GA4 z kroku výše a stejný Google účet) —
     jedno kliknutí, nic dalšího nastavovat netřeba.
   - **Nebo** metodou *HTML tag*: zkopíruj jen hodnotu `content="..."` a vlož ji
     na Vercelu do env `REACT_APP_GSC_VERIFICATION=...` → Redeploy.
3. Po ověření v Search Console → **Sitemaps** → přidej `sitemap.xml`
   (web už ho má na `https://smyjemeto.cz/sitemap.xml`).
4. *(volitelné)* URL Inspection → „Request indexing" pro homepage a hlavní stránky.

> Strukturovaná data (Organization, WebSite, LocalBusiness, **FAQPage**, Service,
> BreadcrumbList, city LocalBusiness) jsou v kódu i staticky v index.html —
> otestuj v [Rich Results Test](https://search.google.com/test/rich-results).

### Seznam Webmaster (CZ trh — důležité!) + Bing
- **Seznam**: [search.seznam.cz/wmt](https://search.seznam.cz/wmt) → přidej web →
  ověř metodou *HTML značka* → hodnotu vlož do env `REACT_APP_SEZNAM_VERIFICATION`
  → redeploy → přidej sitemapu.
- **Bing**: [bing.com/webmasters](https://www.bing.com/webmasters) → ověř →
  env `REACT_APP_BING_VERIFICATION` → redeploy → přidej sitemapu.

### Lokální balíček (rozhoduje o #1 v okolí) — mimo web
1. **Google Business Profile** ([business.google.com](https://business.google.com))
   — založ/ověř firmu, kategorie „Úklidová služba / Tlakové mytí", stejné NAP
   (jméno, adresa, telefon) jako na webu, foto, otevírací doba.
2. **Firmy.cz** (Seznam) a **Mapy.cz** — registrace firmy (v ČR klíčové).
3. Sbírej **reálné recenze** na Googlu → jakmile budou, přidáme do webu
   `AggregateRating` schema → hvězdičky ve výsledcích.

### GEO — AI vyhledávače (ChatGPT, Perplexity, AI Overviews)
- `robots.txt` už **explicitně povoluje** AI crawlery (GPTBot, ClaudeBot,
  PerplexityBot, Google-Extended, CCBot…).
- `https://smyjemeto.cz/llms.txt` = faktický souhrn firmy pro LLM.
- Statická strukturovaná data + `<noscript>` obsah v index.html zajišťují, že
  i crawler bez JS (Seznam, AI) vidí obsah, služby a odkazy.
- **Největší budoucí zlepšení:** SSR/SSG (migrace na Next.js) — plný HTML pro
  všechny boty. Nabízím jako samostatný krok.

---

## 8. Rychlý test-checklist

- [ ] `GET /api/health` na Renderu vrací `healthy`
- [ ] Homepage na Vercelu se načte, obrázky a fonty OK
- [ ] Odeslání poptávky `/poptavka` → success obrazovka (a lead v adminu)
- [ ] `/admin/login` → přihlášení funguje, poptávka je vidět v seznamu
- [ ] `/robots.txt` a `/sitemap.xml` se otevřou
- [ ] Sdílení odkazu (WhatsApp/FB) ukáže náhled (Open Graph)
- [ ] GA4 *Realtime* zaznamená návštěvu po souhlasu s cookies
- [ ] [Rich Results Test](https://search.google.com/test/rich-results) najde FAQ + LocalBusiness

---

## Automatické e-maily (Resend)

Vše funguje jen když je nastavený `RESEND_API_KEY` (a ověřená odesílací doména):

| Událost | Komu | Obsah |
|---|---|---|
| Zákazník odešle poptávku | zákazník + `BUSINESS_EMAIL` | potvrzení + notifikace majiteli |
| Stav → **Kontaktováno** | zákazník | „Ozýváme se vám" |
| Stav → **Naplánováno** | zákazník | „Termín je domluvený" (vč. data) |
| Stav → **Hotovo** | zákazník | „Hotovo, děkujeme" |

- E-mail i jméno se ukládají k poptávce; odeslané e-maily jsou vidět v detailu
  poptávky v adminu (sekce „Odeslané e-maily").
- Pokud nastavíš `RESEND_AUDIENCE_ID`, každý zákazník s e-mailem se přidá do
  Resend Audience (kontaktního listu). Pozn.: marketingové e-maily na audience
  vyžadují vlastní souhlas + odhlášení; stavové e-maily výše jsou transakční.

---

## Poznámky

- **Kontakty (telefon, WhatsApp, IČO)** jsou zatím placeholdery v
  `frontend/src/data/content.js` — až je doplníš, redeploy Vercelu je promítne.
- `backend/requirements.txt` je produkční slim sada (jen co server.py potřebuje).
  Vývojové/testovací závislosti jsou v `backend/requirements-dev.txt`.
- Testy: `backend/tests/test_e2e_api.py` běží proti in-memory Mongu (mongomock),
  nepotřebují běžící server ani DB — viz sekce „Backend testy".
