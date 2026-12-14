# Otevřené úkoly (stav 14. 12. 2026)

## Čeká na rozhodnutí majitele
- [ ] **Nasadit nový design na produkci?** (merge `novy-design` → `main`, checklist v `03-NASAZENI-VETVE-VERCEL.md`)
- [ ] **„Zavolejte mi“ na /kontakt** posílá město a adresu jako „Neuvedeno“ (backend je vyžaduje).
      Varianty: přidat do formuláře pole město + adresa, nebo v backendu povolit „callback“ poptávky bez adresy.

## Technické
- [ ] **Miniatury pro galerii:** `/api/portfolio` vrací ~17 MB base64 fotek. Přidat do backendu zmenšené náhledy
      (nebo endpoint s obrázkem po jednom) — zrychlí galerii hlavně na mobilu. Mění produkční backend → jen se souhlasem.
- [ ] Ověřit Lighthouse skóre předrenderovaného webu (anonymní okno, bez rozšíření).
- [ ] Commity podepisovat identitou člena Vercel týmu, aby git deploye nebyly BLOCKED (nebo dál deployovat přes API).
- [ ] Při úpravě textu/SEO udržovat v souladu `pages/*.json`, `sitemap.xml` a `llms.txt`.
- [ ] Cookie lišta: nový design ji nemá → GA4 běží jen bez cookies. Pokud bude potřeba měření s cookies, doplnit lištu.

## Hotovo (pro kontext)
- [x] Záloha starého designu (tag + větev)
- [x] Celý nový design v Reactu, 31 stránek, předrenderování, testovací režim poptávek
- [x] Oprava galerie (nebyl CORS)
- [x] Vercel preview `novy-design`
