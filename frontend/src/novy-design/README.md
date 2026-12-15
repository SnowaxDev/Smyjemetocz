# Nový design webu (smyjemeto.cz)

Veřejný web je převod finálního návrhu (dřívější statický náhled `public/novy-design/`) do React aplikace.
Administrace (`/admin`) a backend zůstaly beze změny.

**Záloha původního designu:** tag `zaloha-stary-design` a větev `zaloha/stary-design` (= stav `main` před převodem).

## Struktura

| Soubor | Co dělá |
| --- | --- |
| `pages/<klíč>.json` | Jedna stránka: `title`, `head` (meta, canonical, JSON-LD), `css` (styly stránky + kontrast), `html` (obsah `<main>`). Každá stránka je vlastní chunk. |
| `notfound.json` | Stránka 404 (stejný formát jako `pages/`, ale mimo ně, aby nebyla platnou adresou). Předrenderuje se do `build/404.html`. |
| `shell.json` | Lišta nahoře, navigace, patička a ikona WhatsAppu (společné pro všechny stránky). |
| `css/base.css`, `css/motion.css` | Design systém a animace (globální). |
| `NdLayout.jsx` | Rámec webu + přechody mezi stránkami (interní `<a href="/…">` jdou přes React Router). |
| `NdPage.jsx` | Vykreslí stránku podle adresy, nastaví hlavičku a spustí chování. |
| `runtime/motion.js` | Animace (háčky, vlny, paprsek v hero, před/po slider, počítadla…) s úklidem pro SPA. |
| `runtime/backend.js` | Galerie z `GET /api/portfolio`, poptávky přes `POST /api/lead`. |
| `runtime/wizard.js` | Průvodce poptávkou na `/poptavka`. |
| `../../scripts/prerender.js` | Po buildu vytvoří hotové HTML každé stránky (SEO, rychlé načtení); React ho jen oživí. |

## Adresy

`/`, `/sluzby`, `/pred-a-po`, `/poptavka`, `/o-nas`, `/kontakt`, `/gdpr`, `/cisteni/<město>` (24 měst) —
stejné jako u původního webu. `/pred-a-po/<id>` přesměruje na galerii. Neznámá adresa → stránka 404 (stav 404, `noindex`).

## Poptávky — testovací × ostrý režim

Poptávky se **odesílají jen na produkční doméně** `smyjemeto.cz` / `www.smyjemeto.cz`
(nebo když je nastavené `REACT_APP_LEADS_LIVE=true`). Na Vercel náhledech a `localhost` se nic neodešle —
formulář jen ukáže, co by šlo na backend, a dole svítí lišta „Testovací verze“.

## Úprava textů

Text stránky je v `pages/<klíč>.json` → pole `html` (obyčejné HTML). Odkazy pište jako `/sluzby`, `/cisteni/trutnov`,
obrázky jako `/assets/…` (soubory v `public/assets/`).
