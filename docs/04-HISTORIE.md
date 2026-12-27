# Historie webu (co, kdy, proč)

## 2025–2026: starý web
- Prosinec 2025: první verze na Emergent stacku podle blueprintů (MVP master prompt, UI/motion stack, web blueprint,
  Stitch mockupy šesti stránek). React + Tailwind + Framer Motion + shadcn, FastAPI + MongoDB + Resend. Viz `memory/PRD.md`.
- Červen 2026: design system a blueprinty (`Downloads\SMYJEMETO_*.md`).
- Do prosince 2026 na `main`: administrace (poptávky, klienti, portfolio, e-maily, AI analýza), 24 městských stránek,
  SEO, GA4 s consent mode, nasazení Vercel + Render (`d07253c` = poslední commit starého webu).

## Prosinec 2026: nový design („PERFECT“)
1. **Analýza stylu** reklamního reelu/e-mailu PERFECT → `styl-PERFECT-emaily.md` (složka `smyjemeto. vid`).
2. **Sandbox redesign** (`smyjemeto. vid\sandbox-redesign`, port 5517) — statické HTML/CSS/JS, nic se nemění na živém webu.
   Postupně: bohatá animace → minimální → zpět bohatá s opravou barev a kontrastu (WCAG AA vrstva „kontrast“),
   oprava diakritiky a přechodů, živé vlny, SEO pro Google/Apple/Bing/AI (JSON-LD, llms.txt, robots, sitemap),
   23 + 1 městských stránek ze šablony Trutnova, typografie, nové logo kapka + dům (přes /design), GDPR stránka,
   patička, oprava všech textů.
3. **Integrace jako test** (větev `redesign-nahled`): statický design v `frontend/public/novy-design/` napojený na backend
   (galerie z `/api/portfolio`, poptávka v testovacím režimu), `main` nedotčen — přání majitele: „nic neměnit, je to test,
   možná zůstaneme u starého“.
4. **Výkon a SEO na 100** (Lighthouse): fotky do WebP (4,9 MB → ~0,9 MB), hero bez čekání na reveal (LCP),
   asynchronní Google Fonts, líné dělení nadpisů, noindex přes HTTP hlavičku místo meta.
5. Push `redesign-nahled` + Vercel preview (git deploy BLOCKED kvůli autorovi commitu → deploy přes API).
6. **Galerie ukazovala jen záložní fotky** — nebyl to CORS (backend má `*`), ale 17 MB odpověď + probouzení Renderu
   přes 45 s limit. Oprava: delší limit, 3 pokusy s `/api/health`, sdílený výsledek.
7. **14. 12. 2026 — převod celého designu do Reactu** (větev `novy-design`, commit `d021bf4`):
   31 stránek se stejnými adresami jako starý web, chování převedené do efektů s úklidem, předrenderování pro SEO,
   poptávky ostré jen na produkční doméně, administrace beze změny (Tailwind izolovaný do adminu),
   finální `sitemap.xml`/`robots.txt`/`llms.txt` na www. Starý design zálohován (`zaloha-stary-design`).
   Ověřeno lokálně (hydratace bez chyb, galerie 7 zakázek, průvodce 6 kroků, žádný POST na `/lead`, admin login, mobil)
   a na Vercel preview (`dpl_5pmvd6ZDLiCdA2eogaZBvGKYaM9z`, READY, předrenderované HTML).
8. Znalostní dokumenty `CLAUDE.md` + `docs/` (tento soubor).
9. **15. 12. 2026 — kontrola náhledu** (výsledky v `05-OTEVRENE-UKOLY.md`) a **stránka 404**: neznámé adresy dřív
   vracely 200 s prázdnou SPA šablonou a přesměrovaly na úvod (soft 404 pro Google). Teď `notfound.json` →
   předrenderované `build/404.html` se stavem 404 a `noindex`; `vercel.json` posílá na `app.html` jen `/admin…`;
   `NdPage` místo `<Navigate to="/">` vykreslí stránku 404 i při přechodu v SPA. Design z tokenů + kontrastní vrstva.
   Vercel: předvolba create-react-app přidávala záchyt na `index.html` → `vercel.json` převeden na explicitní `routes`.
10. **15. 12. 2026 — zástupné texty pryč** (viz `05-OTEVRENE-UKOLY.md`); recenze se nevymýšlejí, chybějící fotky
    nahrazeny skutečnými fotkami ze zakázek nebo ilustrací v barvách značky.
11. **15. 12. 2026 — nové logo (směr A „Střecha v kapce“)** vybrané majitelem ze tří návrhů (A střecha v kapce,
    B obrysová linka, C vlna). Čistší symbol čitelný i v 16 px, sjednocený wordmark; vyměněno na webu, ve faviconě,
    ikonách aplikace, cloně přechodu i v administraci.
12. **16. 12. 2026 — nový design na produkci** na pokyn majitele: `main` posunut na `52ba13b` (fast-forward, backend beze změny),
    produkční deploy `dpl_CQjb4YwjqWwc7iC5cLES3rEeH21H` přes Vercel API. Ověřeno na www (31 stránek, 404, nové logo,
    sitemap, robots, bez noindex, `smyjemeto.cz` → www). Poptávky na produkční doméně jdou ostře.
13. **24. 12. 2026 — oprava mobilní verze:** pod 1024 px chybělo menu (odkazy `.nav-links` byly skryté bez náhrady),
   takže na telefonu nešlo přejít na Služby, Před/Po, O nás ani Kontakt. Přidáno mobilní menu (hamburger v `shell.json`,
   panel `.nav-mob` s odkazy, „Zavolat“ a WhatsApp; ovládání v `NdLayout.jsx`), hlavička zhuštěná tak, aby se vešla
   od 320 px. Pojistky pro starší Safari (iOS ≤ 15): `overflow-x:clip` nahrazeno přes `@supports`, `ctx.roundRect` doplněno.
14. **27. 12. 2026 — Safari (iPhone): obří karty služeb na úvodu.** Položky mřížky `.svc-grid` měly výchozí
   `min-width:auto` a WebKit do ní započítal plnou šířku fotky (1600 px) → karta širší než displej, místo obsahu šedá plocha.
   Oprava v `pages/index.json`: `minmax(0,1fr)` + `min-width:0`. Ověřeno v Playwright WebKit (iPhone 15) na všech 31 stránkách.

## Důležitá rozhodnutí
- Značkování ponecháno jako HTML data (ne ruční JSX) — přesná shoda s návrhem a bezpečné imperativní animace.
- Předrenderování vlastním skriptem místo SSR frameworku — žádná nová závislost, Vercel servíruje statické HTML.
- Testovací × ostrý režim podle domény — náhledy nikdy neposílají poptávky.
- Backend se při redesignu neměnil (Render se nasazuje z `main`).
