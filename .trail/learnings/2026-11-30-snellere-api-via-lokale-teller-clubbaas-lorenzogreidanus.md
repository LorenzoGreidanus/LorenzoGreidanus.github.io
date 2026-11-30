---
title: "Snellere API via lokale teller, Clubbaas-tenue en logo uitgebreid (v486)"
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- magDoor in server/index.js heeft een snel pad: elke Worker-instantie telt zelf (LOKAAL); onder een kwart van de grens geen rondje naar de Poort-DO (scheelde live ongeveer 100 ms per API-verzoek). Niet voor streng, alle of grenzen onder 8.
- Clubbaas-tenue: mouwen zijn eigen schuine vlakken (MOUW_L/MOUW_R) in plaats van een recht blok, boordjes aan de mouw, hals (rond, v, polo), sponsor op de borst (sponsorOk, naamfilter op de server). In de editor lopen mouw en sok mee met k1, kraag en boord met k2 zolang ze dezelfde kleur hadden (MEELOPEN).
- Logo: de vulling zit in de vorm als "schild:helft" (vormDelen/vormOk), zodat hij zonder extra velden overal meegaat (snap, stand, beker). Kopen per sleutel in club.bezit: p, h, v, l, s, b:sponsor; prijzen in C.uiterlijkPrijs.
## Tried and ruled out
- Symboolkeuzes tekenen in de gekozen logovorm: in een ster werd het symbool onleesbaar klein; de keuzes staan nu op een effen rond.
## Watch out
- De gebruiker wil de cosmetica nog beter: mooiere tekeningen, een overzichtelijker scherm en meer keuze (volgende ronde).
- Statische bestanden lopen nog via de worker (run_worker_first); rechtstreeks uitleveren raakt de PMT-omgeving, eerst overleggen.
