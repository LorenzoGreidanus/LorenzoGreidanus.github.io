---
title: "Clubbaas: finale van de loting komt zacht op, veertien seconden voor de klap"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - leermiddelen/kerst-finale-2.mp3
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
De finale van de Kerstbeker-loting komt zacht op en begint eerder. Het bestand is leermiddelen/kerst-finale-2.mp3: de opname vanaf 30,87 s, 28,5 s lang, fade-in van 6 s, de klap op 14,0 s (MUZ.klap = 14). De finale start in de rondgang op ri = groepen.length - MUZ.klap / 2, bij zeven poules dus bij de eerste poule. Bij minder poules start hij op ri 0 en springt currentTime vooruit, zodat de klap toch op "De poules zijn compleet!" valt. Dit vervangt de afspraak van 10 december (vier poules voor het eind, klap op 8 s).

## Tried and ruled out
Het bestand onder dezelfde naam vervangen: een browser met de oude opname in de cache zou de klap zes seconden te vroeg laten horen. Daarom een nieuwe bestandsnaam.

## Watch out
Wie de finale opnieuw knipt, moet MUZ.klap en de bestandsnaam samen aanpassen. De rondgang duurt twee seconden per poule; op dubbele snelheid loopt de muziek niet mee en wacht het slot hooguit 2,5 s.
