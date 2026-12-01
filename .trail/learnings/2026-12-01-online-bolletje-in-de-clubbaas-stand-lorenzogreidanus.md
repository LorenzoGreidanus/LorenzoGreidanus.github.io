---
title: Online-bolletje in de Clubbaas-stand (v505)
author: LorenzoGreidanus
date: 2026-12-01
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Online-status in Clubbaas: de pagina doet elke minuut POST /hier (alleen als document zichtbaar is); club geeft door aan liga /hier; ook /stand telt als gezien. Liga: zieGezien(id) in this.gz, opgeslagen als gz hoogstens eens per minuut; statusVan: online < 3 min, recent < 1 uur, anders weg. stand.clubs[].status; de pagina toont .cb-status (groen, oranje, rood).
- Groen mag hier, ook al staat het niet in het merkboek: de gebruiker vroeg erom voor online.
## Tried and ruled out
- Oranje tot 2 dagen: de gebruiker wil oranje binnen een uur en rood daarna.
## Watch out
- Na een nieuwe deploy of als de liga uit het geheugen valt, kan tot een minuut aan seintjes weg zijn.
