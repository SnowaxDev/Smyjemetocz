# Architektura a kód

```
Návštěvník ──▶ Vercel (React SPA, předrenderované HTML) ──HTTPS──▶ Render (FastAPI) ──▶ MongoDB Atlas
                                                                     └─▶ Resend (e-maily), Anthropic (AI analýza poptávek)
```

## Frontend (`frontend/`, větev `novy-design`)
React 19, CRA + craco (alias `@` = `src`), React Router 7. Build: `CI=false yarn build && node scripts/prerender.js`.

### Veřejný web — `src/novy-design/`
Nový design je **1:1 převod finálního statického návrhu**: značkování (HTML) stránek se nepřepisovalo do JSX,
ale je uložené jako data a React ho vykresluje přes `dangerouslySetInnerHTML`. Chování (animace, formuláře)
běží jako efekty nad DOM. Důvod: vzhled přesně jako návrh + animace, které mění DOM, nekolidují s Reactem.

| Soubor | Účel |
|---|---|
| `pages/<klíč>.json` | stránka: `route`, `title`, `head[]` (meta/link/ld+json), `css` (styly stránky + kontrast), `html` (obsah `<main>`) |
| `shell.json` | horní lišta, navigace, patička, ikona WhatsApp |
| `pages.js` | registr stránek: `keyForPath()`, `loadPage()` (každá stránka = vlastní chunk přes `require.context`), přednačítání |
| `NdLayout.jsx` | rámec: topbar, `<header class="nav">`, `<Outlet/>`, footer, WA; interní `<a href="/…">` převádí na navigaci Routeru s „vodní clonou“; aktivní položka menu |
| `NdPage.jsx` | vykreslí `<main>` podle adresy, `applyHead()` (title, meta, canonical, JSON-LD, CSS stránky), scroll na kotvu, spustí chování |
| `head.js` | výměna prvků hlavičky označených `data-nd-head` |
| `css/base.css`, `css/motion.css` | design systém a animace (globální, v hlavním CSS bundle) |
| `runtime.css` | testovací lišta, shrnutí testovací poptávky, stav galerie |
| `runtime/motion.js` | `initShell()` + `initPage(main)`: reveal, háčky po písmenech, vodní paprsek na canvasu v hero, živé SVG vlny, před/po mytí, počítadla, ripple/magnet, 3D náklon karet. Vše s úklidem (AbortController, observery, rAF) |
| `runtime/backend.js` | `LIVE` přepínač, `buildLead/sendLead/testBox`, rychlý formulář „Zavolejte mi“, galerie z `/api/portfolio` |
| `runtime/wizard.js` | 6krokový průvodce poptávkou (`/poptavka`) |
| `runtime/wipe.js` | kruhová clona při přechodu stránek |
| `README.md` | stručný návod k úpravám |

Struktura DOM je plochá jako v návrhu: `#root > .topbar, header.nav, main, footer.footer, a.wa-float`
(nutné pro sticky menu a CSS selektory typu `main>section:first-of-type`).

**Úprava textu:** v `pages/<klíč>.json` pole `html`. Odkazy jako `/sluzby`, `/cisteni/trutnov`, obrázky `/assets/…`.

### Adresy
`/`, `/sluzby` (kotvy `#fasady #dlazba #strechy #terasy #cesty #ploty`), `/pred-a-po`, `/poptavka`, `/o-nas`,
`/kontakt`, `/gdpr`, `/cisteni/<slug>` (24 měst). `/pred-a-po/:id` → přesměrování na `/pred-a-po`. Neznámá adresa → stránka 404 se stavem 404
(`src/novy-design/notfound.json`, `noindex`; při přechodu v SPA ji vykreslí `NdPage`, na serveru `build/404.html`).

### Předrenderování a hydratace
- `scripts/prerender.js` po buildu: `build/index.html` = domovská stránka, `build/p/<klíč>.html` = ostatní,
  `build/app.html` = prázdná SPA šablona (pro `/admin`), `build/404.html` = stránka 404. Do `<head>` vloží SEO prvky (`data-nd-head`), do `#root`
  celé značkování s atributem `data-prerendered`.
- `src/index.js`: nejdřív načte data aktuální stránky, pak `hydrateRoot` (je-li předrenderováno), jinak `createRoot`.
- **Pozor:** kolem veřejných stránek nesmí být `<Suspense>` (rozbije hydrataci, chyba React #418).
  `Suspense` je jen kolem líně načítané administrace (`Lazy` v `App.js`).
- `vercel.json` používá explicitní `routes` (ne `rewrites`): hlavičky cache → přesměrování (`/novy-design…`, `/pred-a-po/:id`)
  → `handle: filesystem` (existující soubory, `/` = `index.html`) → `/sluzby` apod. → `/p/<klíč>.html`,
  `/cisteni/<slug>` → `/p/cisteni-<slug>.html` (s `check`, neexistující město propadne dál), `/admin…` → `/app.html`
  → **vše ostatní `404.html` se stavem 404**.
  Proč `routes`: projekt má ve Vercelu předvolbu create-react-app, která přidává vlastní záchyt všeho na `index.html`
  (neznámé adresy by vracely úvod se stavem 200); `"framework": null` ve `vercel.json` ho u tohoto projektu neodstranil.
  Nová veřejná adresa bez vlastního souboru = nová položka v `routes` před posledním pravidlem.

### Poptávky — testovací × ostrý režim
`LIVE = hostname je smyjemeto.cz / www.smyjemeto.cz` nebo `REACT_APP_LEADS_LIVE=true`.
Mimo produkci se nic neodešle, zobrazí se „Testovací verze — poptávka nebyla odeslána“ + data, a dole lišta
„Testovací verze nového webu“.
- Průvodce `/poptavka`: služba → kontakt → místo (24 měst + jiné) → termín → detail + až 5 fotek (zmenšení na 1200 px,
  JPEG 0.72, base64) → shrnutí + souhlas. Payload = schéma `LeadCreate`.
- „Zavolejte mi“ na `/kontakt`: jméno + telefon + zpráva; backend vyžaduje město a adresu, proto se posílá
  `city: "Neuvedeno"`, `address: "Neuvedeno — žádost o zavolání"`, `service: "jine"`, `consent: true`
  (formulář má pod tlačítkem GDPR upozornění).
- Úspěšná ostrá poptávka volá `trackEvent("generate_lead")` (GA4, jen když je `REACT_APP_GA_ID`).

### Galerie `/pred-a-po`
Nejdřív statické zakázky ze značkování, pak `GET /api/portfolio` (zakázky nahrané v administraci) nahradí seznam
a filtry. Odpověď má ~17 MB (fotky v base64) a Render se probouzí → limit 75 s na první odpověď, 3 pokusy
s `/api/health` mezi nimi, výsledek sdílený pro celou návštěvu. CORS na backendu je `*` (není problém).

### Administrace (`src/pages/admin/`)
Beze změny ze starého webu: přihlášení (JWT v `localStorage.admin_token`), poptávky, klienti, portfolio (nahrávání
před/po), e-maily zákazníkům, AI analýza poptávky. Tailwind/shadcn CSS (`src/index.css`) se importuje jen
v `AdminLayout`/`AdminLogin`, takže se nenačítá na veřejném webu. Používá `components/Logo`, `Bubbles`, `BeforeAfter`,
`components/ui/*`, `data/cities.js`, `lib/api.js`, `lib/auth.jsx`.

### Ostatní
- `lib/api.js` — axios na `${REACT_APP_BACKEND_URL || https://smyjemetocz.onrender.com}/api`.
- `lib/analytics.js` — GA4 s Consent Mode v2 (výchozí odmítnuto), jen s `REACT_APP_GA_ID`; ověřovací meta Google/Seznam/Bing
  z `REACT_APP_GSC_VERIFICATION`, `REACT_APP_SEZNAM_VERIFICATION`, `REACT_APP_BING_VERIFICATION`.
  Nový design nemá cookie lištu → analytika zůstává v režimu bez cookies.
- `components/ErrorBoundary.jsx` — při chybě chunku po deployi jednou obnoví stránku.
- Statické soubory: `public/assets/` (fotky WebP, logo, ikony), `site.webmanifest`, `robots.txt`, `sitemap.xml`, `llms.txt`.

## Backend (`backend/server.py`)
FastAPI + Motor (MongoDB), rate limit (slowapi), Resend e-maily, Anthropic (AI analýza).

Veřejné endpointy: `GET /api/health`, `POST /api/lead` (limit 6/h na IP; honeypot `website`; časová past
`started_at` < 2,5 s = tiše zahodit; povinné `consent`, `name`, `city`, `address`, `phone` ≥ 6 znaků; fotky max 5,
4,5 MB/ks, 12 MB celkem), `GET /api/portfolio`, `GET /api/portfolio/{id}`, `POST /api/auth/login` (8/15 min), `GET /api/auth/me`.

Admin (JWT): `/api/admin/leads` (+stats, detail, PATCH, DELETE, `/email`, `/analyze`), `/api/admin/portfolio` (POST/PATCH/DELETE),
`/api/admin/clients` (+sync, bookings).

Proměnné prostředí: `MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGINS` (výchozí `*`),
`RESEND_API_KEY`, `SENDER_EMAIL`, `BUSINESS_EMAIL`, `RESEND_AUDIENCE_ID`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`,
`AI_MAX_PHOTOS`, `AI_MAX_TOKENS`, `AI_PRICE_IN`, `AI_PRICE_OUT`, `BRAND_REGION`, `BUSINESS_PHONE`, `BUSINESS_ICO`.
Nasazení: `render.yaml` (Blueprint), podrobně `DEPLOYMENT.md`.
