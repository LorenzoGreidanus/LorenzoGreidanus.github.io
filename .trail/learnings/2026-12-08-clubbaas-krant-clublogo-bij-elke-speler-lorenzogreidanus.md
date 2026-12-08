---
title: "Clubbaas-krant: clublogo bij elke speler in het elftal van de week (v608)"
author: LorenzoGreidanus
date: 2026-12-08
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- In het elftal van de week staat het clublogo rechtsonder tegen het gezicht van elke speler (elftalBeeld in leermiddelen/clubbaas.js). De gebruiker vroeg hier zelf om, op 8 december 2026. Dit geldt alleen voor de elftalfoto in de krant; de eerdere afwijzing van een logo op het gezichtje ging over het badge van de eigen club.
- De server bewaart logo, vorm en letters per speler (svwTel, kiesElftal). Al gemaakte kranten worden niet herschreven: elfLogo() vult het logo bij het lezen aan op clubnaam, voor de krant en voor /krantarchief.

## Watch out
- /test/svwoud en daarna /test/speel schrijft het elftal van de oude week; pas de week daarna bevat wat na een serverwijziging is geteld. Twee keer draaien dus.
- De clublijst van de liga heet l.clubs, niet l.stand.
