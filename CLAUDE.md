# smyjemeto.cz — instrukce pro každý chat / agenta

Tohle čti jako první. Podrobnosti jsou v `docs/` (začni `docs/00-START.md`).

## Co to je
Web firmy **Smyjemeto.cz** — vysokotlaké čištění (fasády, zámková dlažba, střechy, terasy, cesty, ploty),
Dvůr Králové nad Labem a okolí. Provozovatel Dušan Macháček, IČO 24889229, tel. +420 730 588 372, info@smyjemeto.cz.

- **Frontend:** React 19 (CRA + craco) na Vercelu — složka `frontend/`
- **Backend:** FastAPI + MongoDB (Atlas) na Renderu — složka `backend/`, API `https://smyjemetocz.onrender.com/api`
- **Doména:** `https://www.smyjemeto.cz` (bez www se přesměruje na www) — kanonické URL vždy s `www.`

## Tvrdá pravidla (neporušovat)
1. **Na `main` ani na produkci nesahat bez výslovného „ano“ majitele.** `main` = živý web.
2. Vercel deploye dělat jen jako **preview** (nikdy `target: production`), dokud majitel neřekne jinak.
3. **Nikdy neposílat testovací poptávky** na `POST /api/lead` (chodí majiteli e-mailem a do DB).
   Frontend je odesílá jen na produkční doméně; na náhledech/localhostu je testovací režim.
4. **Žádné ceny** v textech webu — vždy „Cena dle rozsahu — posudek zdarma“.
5. Barvy jen modrá rodina (#0099DB, navy #0A1F33, tyrkys #22D3EE, bílá, mlha #E8EEF2). Nikdy zelená/oranžová
   (patří sesterským značkám SeknuTo/Svarujemeto); výjimka #25D366 jen WhatsApp.
6. Písma Montserrat (nadpisy) + Inter (text). Čeština **vždy s diakritikou**, zákazníkům se **vyká**.
7. Všechno kulaté (velké rádiusy, pilulky, vlny) — žádné ostré hrany a diagonály.
8. Původní design se nemaže — je zálohovaný (viz níže).

## Větve (stav k 16. 12. 2026)
| Větev / tag | Co obsahuje |
|---|---|
| `main` | **živý web — nový design** (na produkci od 16. 12. 2026, commit `52ba13b`; nesahat bez „ano“) |
| `novy-design` | vývojová větev nového designu (= `main` k 16. 12. 2026); změny sem → náhled → se souhlasem do `main` |
| `zaloha/stary-design` + tag `zaloha-stary-design` | záloha starého designu (= `main` před převodem) |
| `redesign-nahled` | starší statický náhled nového designu na `/novy-design/` |

## Kde co je (větev `novy-design`)
- Veřejný web: `frontend/src/novy-design/` (návod `frontend/src/novy-design/README.md`)
- Administrace: `frontend/src/pages/admin/` (Tailwind + shadcn, beze změny)
- Předrenderování stránek: `frontend/scripts/prerender.js` (spouští se v buildu na Vercelu)
- Backend: `backend/server.py`, nasazení `render.yaml`, návod `DEPLOYMENT.md`

## Dokumentace
- `docs/00-START.md` — rozcestník
- `docs/01-ZNACKA-A-PRAVIDLA.md` — značka, tón, obsahová pravidla
- `docs/02-ARCHITEKTURA-A-KOD.md` — jak je kód postavený
- `docs/03-NASAZENI-VETVE-VERCEL.md` — deploy, Vercel, Render, přechod na produkci
- `docs/04-HISTORIE.md` — co se kdy dělalo a proč
- `docs/05-OTEVRENE-UKOLY.md` — co zbývá
