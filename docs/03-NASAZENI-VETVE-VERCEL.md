# Nasazení, větve, Vercel

## Větve a zálohy
| Ref | Commit | Popis |
|---|---|---|
| `main` | `d07253c` | živý web, starý design — **nesahat bez souhlasu majitele** |
| `zaloha/stary-design`, tag `zaloha-stary-design` | `d07253c` | záloha starého designu |
| `novy-design` | `d021bf4`+ | nový design v Reactu (kandidát na produkci) |
| `redesign-nahled` | `0c96234` | statický náhled nového designu na `/novy-design/` (historický) |

Návrat ke starému designu kdykoli: `git checkout zaloha-stary-design` (nebo nasadit tuto větev).

## Vercel
- Projekt `smyjemetocz` (`prj_ls54HroFDzvlx6VIvjiUTwaYailH`), tým `snowaxdevs-projects`, root `frontend/`, konfigurace `frontend/vercel.json`.
- Každá větev má stálý alias: `https://smyjemetocz-git-<vetev>-snowaxdevs-projects.vercel.app/`
  (např. `…-git-novy-design-…`). Preview deploye jsou chráněné **Vercel přihlášením** a mají automaticky `X-Robots-Tag: noindex`.
- **Známý problém:** Vercel blokuje git deploye (stav BLOCKED), když autor commitu není člen týmu
  (git identita počítače `snowaxexchange`). Řešení: vytvořit deployment přes Vercel API/MCP
  `create_deployment` s `gitSource {type: github, org: SnowaxDev, repo: Smyjemetocz, ref: <vetev>, sha: <commit>}`,
  `forceNew: 1`, **bez `target`** (= preview).
- Obsah chráněného náhledu lze ověřit přes Vercel MCP `web_fetch_vercel_url` (vytvoří dočasný share link na 23 h).

## Render (backend)
Služba `smyjemeto-api`, `autoDeploy: true` z `main` → **každý push do `main` nasadí backend**.
Free plán: po nečinnosti spí, první požadavek trvá až ~1 min.

## Lokální vývoj
- Node je v `C:\Program Files\nodejs`; yarn přes `npx -y yarn@1.22.22`.
- `node_modules` neinstalovat do OneDrive složky (synchronizace) — build dělat v kopii mimo OneDrive.
- `yarn start` (dev, bez předrenderu) nebo `yarn build && node scripts/prerender.js` a servírovat `build/`
  s pravidly z `vercel.json`.
- V dev režimu (StrictMode) se efekty spouští 2×; inicializace v `runtime/*` jsou na to připravené (guardy).

## Přechod nového designu na produkci (checklist — jen se souhlasem majitele)
1. Projít náhled `…-git-novy-design-…` na mobilu i desktopu, otestovat galerii a oba formuláře (v testovacím režimu).
2. Rozhodnout otevřené body z `05-OTEVRENE-UKOLY.md` (hlavně „Zavolejte mi“ a miniatury galerie).
3. Merge `novy-design` → `main` (PR), Vercel nasadí produkci. Backend se nemění.
4. Na produkční doméně se poptávky začnou odesílat automaticky (`LIVE`). Odeslat **jednu** zkušební poptávku
   jen po dohodě s majitelem a pak ji smazat v administraci.
5. V Google Search Console odeslat `https://www.smyjemeto.cz/sitemap.xml`.
6. Zpět: redeploy předchozího produkčního deploye ve Vercelu nebo nasadit `zaloha-stary-design`.
