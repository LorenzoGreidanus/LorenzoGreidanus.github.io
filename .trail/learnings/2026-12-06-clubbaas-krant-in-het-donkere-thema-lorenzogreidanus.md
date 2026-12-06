---
title: "Clubbaas: krant in het donkere thema altijd met lichte kleuren (v585)"
author: LorenzoGreidanus
date: 2026-12-06
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- De krant (.kr-krant) is altijd licht papier. Daarom zet `.cb .kr-krant` de lichte kleurtokens (--ink, --zacht, --stil, --link enzovoort, plus --okertekst) vast, zodat generieke klassen als cb-klein en cb-link in de krant ook in het donkere thema leesbaar zijn.
- Kleine koraalrode labels op crème gebruiken #B8442A in plaats van #F26749 (contrast 2,9). Oker tekst op crème gebruikt #9A5410 in plaats van #EA9836.
- De klok van een open transfermarkt (.cb-opentklok b) gebruikt var(--link).

## Watch out
- Een contrastscan in headless Edge: zet document.documentElement.dataset.theme op 'dark' en vergelijk de kleur van elk tekstelement met de eerste dekkende achtergrond erboven. Verlopen (de docentbadge) en SVG op een donker veld (GOAL!, stadionplaat, vitrine) geven vals alarm. De vervaagde medailles zijn bewust.
- Nog open en al ouder: zwakke plekken in het lichte thema (cb-hand, cb-tegen, cb-legendeteken, cb-kv-klok) en de witte V op de vormbadges.
