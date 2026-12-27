# Otevřené úkoly (stav 16. 12. 2026)

## Čeká na rozhodnutí majitele
- [ ] **Google Search Console:** odeslat `https://www.smyjemeto.cz/sitemap.xml` (nový design je na produkci od 16. 12. 2026).
- [ ] **„Zavolejte mi“ na /kontakt** posílá město a adresu jako „Neuvedeno“ (backend je vyžaduje).
      Varianty: přidat do formuláře pole město + adresa, nebo v backendu povolit „callback“ poptávky bez adresy.

## Obsah (kontrola náhledu 15. 12. 2026)
- [x] Zástupné texty odstraněné (15. 12. 2026): prázdné recenze na úvodu pryč (zůstala výzva „Byli jsme u vás?“),
      terasa = ilustrace `assets/ilustrace-terasa.svg` (úvod + služby), krok „Posudek zdarma“ = fotka z dronu,
      O nás = karta hodnot místo fotky týmu, Služby bez karet „před — zatím chybí“, města a galerie bez „doplníme“,
      „0 Kč“ → „Zdarma“.
- [ ] **Až budou podklady:** skutečné recenze z Google (sekce „Recenze“ na úvodu — vrátit karty jen se skutečnými texty),
      fotka týmu / Dušana na O nás, fotky terasy, fasády a cesty „před“, fotky ze zakázek v jednotlivých městech.
      Nikdy nevymýšlet recenze ani nepoužívat cizí fotky jako vlastní.
- [x] **GDPR (`gdpr.json`):** datum aktualizace změněno na „prosinec 2026“ (16. 12. 2026, na pokyn majitele).

## Technické
- [ ] **Miniatury pro galerii:** `/api/portfolio` vrací ~17 MB base64 fotek. Přidat do backendu zmenšené náhledy
      (nebo endpoint s obrázkem po jednom) — zrychlí galerii hlavně na mobilu. Mění produkční backend → jen se souhlasem.
- [ ] `geo.region` je na všech stránkách `CZ-52` (Královéhradecký kraj); Pardubice jsou `CZ-53`, Semily a Jilemnice `CZ-51`
      — na stránkách těchto měst opravit, nebo nechat jako sídlo firmy (rozhodnout).
- [ ] Ověřit Lighthouse skóre předrenderovaného webu (anonymní okno, bez rozšíření).
- [ ] Commity podepisovat identitou člena Vercel týmu, aby git deploye nebyly BLOCKED (nebo dál deployovat přes API).
- [ ] Při úpravě textu/SEO udržovat v souladu `pages/*.json`, `sitemap.xml` a `llms.txt`.
- [ ] Cookie lišta: nový design ji nemá → GA4 běží jen bez cookies. Pokud bude potřeba měření s cookies, doplnit lištu.

## Hotovo (pro kontext)
- [x] 27. 12. 2026 Safari/iPhone: karty služeb na úvodu se roztahovaly přes celý displej (opraveno, test ve WebKitu)
- [x] 24. 12. 2026 mobilní menu + hlavička do 320 px + pojistky pro iOS ≤ 15
- [x] 16. 12. 2026 nový design na produkci (`main` = `52ba13b`, deploy `dpl_CQjb4YwjqWwc7iC5cLES3rEeH21H`), ověřeno na www
- [x] Záloha starého designu (tag + větev)
- [x] Celý nový design v Reactu, 31 stránek, předrenderování, testovací režim poptávek
- [x] Oprava galerie (nebyl CORS)
- [x] Vercel preview `novy-design`
- [x] 15. 12. 2026 vlastní stránka 404 (dřív soft 404: neznámá adresa vracela 200 a přesměrovala na úvod) — viz `04-HISTORIE.md`
- [x] 15. 12. 2026 kontrola náhledu (`dpl_4qKNu8d6AGy91e81Z18aYUxAGwmv`, commit `43ec2d9`): 31 stránek bez chyb v konzoli,
      bez rozbitých obrázků a přetékání (mobil i desktop), názvy měst sedí, žádné ceny / cizí barvy / chybějící diakritika,
      průvodce poptávkou 6 kroků v testovacím režimu, navigace a sitemap OK. Neověřeno z prostředí agenta: galerie
      (`/api/portfolio`) a mapa na `/kontakt` — zkontrolovat ručně v prohlížeči.
