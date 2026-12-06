---
title: "Clubbaas seizoensdoel, seizoensoverzicht, snelkeuze en tunegolfjes (v583)"
author: LorenzoGreidanus
date: 2026-12-06
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - leermiddelen/geluid.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Seizoensdoel: C.DOELEN (kampioen 600, promotie = bovenste twee 400, boven = bovenste helft 250, handhaven 120 munten) met C.doelGrens(k, van). Server tm.doel {seizoen, k} via POST /doel, kiezen of wijzigen tot en met R.doelTot (3) gespeelde rondes. Gespeelde rondes per seizoen staan in tm.szRonde (gezet bij elke verwerkte uitslag); bestaande clubs zonder szRonde mogen dus nog kiezen.
- Bij seizoenseinde (u.einden) krijgt de geschiedenis doel {k, ok, m} en aankoop (duurste koop/veiling/overgenomen/legende uit tm.nieuws sinds tm.szStart, anders 120 dagen); gehaald doel = munten + nieuws s:'doel'.
- Seizoensoverzicht (szOverzicht) is een dialog in de stijl van cb-update; automatisch alleen als het laatste geschiedenisseizoen club.seizoen - 1 is, hoogstens 3 gespeelde rondes, na de updatemelding, eenmalig via ls cb-szov. Terug te zien met data-szov in de clubgeschiedenis.
- Doelstrook toont nummers; de eigen plek alleen met kleur, geen "jij"-label (botste eerder in de stand).
- Snelkeuze in het clubhuis (data-huisset) en data-setlaad delen zetSet(o, st); setActief vergelijkt formatie, basis en tactiek.
- GELUID.golf(naam, n) speelt een geluid af op een nepstem (alleen toon/ruis opschrijven) en geeft {lengte, w[]}; goaltune-golfje loopt mee met clip-path, zodat het op 320 breed kan krimpen.
## Watch out
- Doelstrook: "bezig" kijken naar w+g+v in de stand, niet naar szRonde (die ontbreekt bij oude clubs).
- Lokaal testen van het seizoenseinde: POST /api/clubbaas/test/seizoenklaar?test=v5 zet de hele lokale liga een seizoen verder.
