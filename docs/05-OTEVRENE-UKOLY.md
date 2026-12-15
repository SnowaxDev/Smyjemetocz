# Otevřené úkoly (stav 15. 12. 2026)

## Čeká na rozhodnutí majitele
- [ ] **Nasadit nový design na produkci?** (merge `novy-design` → `main`, checklist v `03-NASAZENI-VETVE-VERCEL.md`)
- [ ] **„Zavolejte mi“ na /kontakt** posílá město a adresu jako „Neuvedeno“ (backend je vyžaduje).
      Varianty: přidat do formuláře pole město + adresa, nebo v backendu povolit „callback“ poptávky bez adresy.

## Obsah — doplnit před spuštěním na produkci (kontrola náhledu 15. 12. 2026)
Zástupné texty jsou vidět návštěvníkům. Texty jsou v `frontend/src/novy-design/pages/<stránka>.json` → pole `html`.
- [ ] **Domů (`index.json`):** tři prázdné recenze „Sem reálná recenze z Google č. 1–3“ / „Jméno zákazníka · obec“,
      „Foto terasy před / po — zatím chybí“, „Foto: posudek na místě — zatím chybí“,
      „Odkaz na recenze na Google doplníme, jakmile bude profil založený.“ → doplnit skutečné recenze a fotky,
      nebo bloky do té doby skrýt.
- [ ] **O nás (`o-nas.json`):** „Foto týmu / Dušana – zatím chybí“ + „Sem reálná fotka party na zakázce…“.
- [ ] **Služby (`sluzby.json`):** chybí fotky fasády „před“, terasy (před / po) a cesty „před“.
- [ ] **23 stránek měst** (všechna kromě Dvora Králové): „Ukázka z naší zakázky ve Dvoře Králové nad Labem.
      Fotky z [města] doplníme.“ — buď doplnit fotky z daného města, nebo větu přeformulovat (bez „doplníme“).
- [ ] **Domů:** dlaždice „0 Kč · posudek zdarma“ — jediné „Kč“ na webu; zvážit „Zdarma · posudek“ (pravidlo bez cen).
- [ ] **GDPR (`gdpr.json`):** „Poslední aktualizace: prosinec 2025“ — zkontrolovat a aktualizovat datum.

## Technické
- [ ] **Miniatury pro galerii:** `/api/portfolio` vrací ~17 MB base64 fotek. Přidat do backendu zmenšené náhledy
      (nebo endpoint s obrázkem po jednom) — zrychlí galerii hlavně na mobilu. Mění produkční backend → jen se souhlasem.
- [ ] **Neexistující adresy vrací 200 a přesměrují na domů** (soft 404): `vercel.json` posílá vše ostatní na `app.html`,
      `NdPage` pak dělá `<Navigate to="/">`. Lepší je vlastní stránka 404 se stavem 404 (statický `404.html` + úprava rewritů),
      aby Google nehlásil soft 404.
- [ ] `geo.region` je na všech stránkách `CZ-52` (Královéhradecký kraj); Pardubice jsou `CZ-53`, Semily a Jilemnice `CZ-51`
      — na stránkách těchto měst opravit, nebo nechat jako sídlo firmy (rozhodnout).
- [ ] Ověřit Lighthouse skóre předrenderovaného webu (anonymní okno, bez rozšíření).
- [ ] Commity podepisovat identitou člena Vercel týmu, aby git deploye nebyly BLOCKED (nebo dál deployovat přes API).
- [ ] Při úpravě textu/SEO udržovat v souladu `pages/*.json`, `sitemap.xml` a `llms.txt`.
- [ ] Cookie lišta: nový design ji nemá → GA4 běží jen bez cookies. Pokud bude potřeba měření s cookies, doplnit lištu.

## Hotovo (pro kontext)
- [x] Záloha starého designu (tag + větev)
- [x] Celý nový design v Reactu, 31 stránek, předrenderování, testovací režim poptávek
- [x] Oprava galerie (nebyl CORS)
- [x] Vercel preview `novy-design`
- [x] 15. 12. 2026 kontrola náhledu (`dpl_4qKNu8d6AGy91e81Z18aYUxAGwmv`, commit `43ec2d9`): 31 stránek bez chyb v konzoli,
      bez rozbitých obrázků a přetékání (mobil i desktop), názvy měst sedí, žádné ceny / cizí barvy / chybějící diakritika,
      průvodce poptávkou 6 kroků v testovacím režimu, navigace a sitemap OK. Neověřeno z prostředí agenta: galerie
      (`/api/portfolio`) a mapa na `/kontakt` — zkontrolovat ručně v prohlížeči.
