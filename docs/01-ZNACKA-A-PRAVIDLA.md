# Značka a obsahová pravidla

## Kdo jsme
Vysokotlaké čištění fasád, zámkové dlažby, střech, teras a dřeva, příjezdových cest, plotů a bran.
Dvůr Králové nad Labem + okolí (24 měst na webu, ~50 km). Mladá parta, odbornost, **odborný posudek zdarma**,
jasná cena předem. Slogan: *„Čistota bez starostí — Smyjemeto!“*

Neprodáváme „čištění“, prodáváme proměnu špinavé → čisté. Proto všude před/po (posuvný slider s kulatou rukojetí).

## Pravidla pro každý text a vizuál
1. **Žádné konkrétní ceny.** Vždy „Cena dle rozsahu — posudek zdarma“.
2. Vždy jeden háček: posudek zdarma nebo jednoduché objednání; jedno primární CTA („Chci posudek zdarma“).
3. **Vykání**, jednoduchá čeština, krátké věty, **100 % diakritika**.
4. Žádné strašení, žádný žargon („biocid“ → „ošetření, aby se řasy nevrátily“), žádné sliby termínů.
5. Barvy: `--blue #0099DB` (akce/text), `--blue-bright` (plocha značky), navy `#0A1F33`, tyrkys `#22D3EE`,
   bílá, mlha `#E8EEF2`, slate `#5D7488`. **Nikdy zelená ani oranžová.** WhatsApp `#25D366` jen u WA tlačítka.
6. Písma: **Montserrat** 700/800/900 (+ kurzíva 800/900) na nadpisy, **Inter** 400/500/600 na text.
7. Tvarosloví: kulaté — pilulky, kruhy, vlnité předěly sekcí (živé animované vlny). Žádné ostré hrany/diagonály.
8. Logo (od 15. 12. 2026 směr **A „Střecha v kapce“**): kapka s přechodem tyrkys `#22D3EE` → modrá `#0099DB` → `#0077B6`,
   uvnitř bílá zaoblená střecha a malá kapka jako dveře. Wordmark `smyje**meto**.cz` — Montserrat 800, prostrkání −0,035 em,
   „meto“ modře (na tmavém tyrkysově), „.cz“ menší (0,66 em, 600, šedá).
   Soubory: `public/assets/logo-znacka.svg` (barevná značka, favicon), `favicon.svg`, `logo-ikona.svg` (ikona aplikace:
   bílá značka na přechodu modrá → navy) a z ní `apple-touch-icon.png` + `icon-512.png`; inline v `src/novy-design/shell.json`
   (hlavička, patička); bílá verze pro clonu přechodu `src/novy-design/css/logo-znacka.svg`; administrace `components/Logo.jsx`.
   Pravidla: ochranná zóna kolem značky aspoň výška „dveří“; nejmenší velikost 16 px (favicona); na tmavém pozadí barevná
   značka + bílý text, na modrém pozadí bílá značka; jednobarevně (razítko, polep) celá kapka v navy s bílou střechou.
9. Kontrast WCAG AA — pravidla barev podle pozadí bloku jsou v CSS „kontrast“ (přidané na konec CSS každé stránky):
   na modré ploše běžný text navy, velké nadpisy bílé; na navy text bílý, zvýraznění tyrkys;
   na světlých plochách zvýraznění tmavší modrá.

## Styl nového designu („PERFECT“)
Vychází z analýzy reklamního e-mailu/reelu PERFECT: plné syté barevné bloky, obří „háček“ (nadpis, který se
rozpadne na písmena a „umyje“ vodním paprskem), kurzíva ve swash zvýraznění, kroky s čárkovanou cestou,
před/po slider s úvodním „mytím“, bubliny, kapky, marquee claim v patičce, přechod mezi stránkami kruhovou clonou.
Pohyb respektuje `prefers-reduced-motion`.

## SEO
- Kanonická doména **https://www.smyjemeto.cz** (bez www → 308 na www).
- Každá stránka má vlastní title, description, canonical, Open Graph, JSON-LD (`@graph`: WebSite, LocalBusiness
  `HomeAndConstructionBusiness`, WebPage, BreadcrumbList, Service/FAQ dle stránky).
- 24 městských stránek `/cisteni/<mesto>` s unikátním textem (ne duplicitní obsah).
- `public/robots.txt` (povoleni i AI roboti, zakázáno `/admin`), `public/sitemap.xml` (31 URL na www),
  `public/llms.txt` (shrnutí pro AI asistenty).
- Stránky jsou předrenderované → obsah vidí i roboti bez JavaScriptu.
- Fotky ve WebP (1000 px realizace, 800 px ostatní), `realizace-7-dlazba-po.jpg` jen jako og:image.
