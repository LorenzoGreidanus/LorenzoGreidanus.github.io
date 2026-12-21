---
title: "Clubbaas v777: eerlijke vergelijking van de nummers 2 in de Kerstbeker"
author: LorenzoGreidanus
date: 2026-12-21
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Kerstbeker met ongelijke poules (3 en 4 clubs): bij het vergelijken van clubs over de poules heen (de beste nummers 2, en de volgorde voor de knock-out) tellen in een poule van 4 de uitslagen tegen de nummer 4 niet mee, zoals bij een EK of WK. Gekozen door de gebruiker boven punten per wedstrijd.
- kerstVgl(k) in server/clubbaas.js geeft per club de vergelijkingsstand (p, dv, dt). Alle drie de plekken die over poules heen sorteren gebruiken hem: de indeling van de knock-out, het overzicht met "gaat door" en de voorlopige eerste knock-outronde. De stand binnen een poule (kerstStand) blijft gewoon alle uitslagen tellen.
- Het bekerscherm zegt het erbij in de zin over wie er doorgaat, alleen als er poules van 3 en van 4 zijn.

## Tried and ruled out
- Totaal aantal punten (zoals het was): een nummer 2 uit een poule van 3 speelt 2 wedstrijden en kan hoogstens 6 punten halen tegen 9 in een poule van 4, en maakte zo bijna geen kans.

## Watch out
- De nummer 4 zelf houdt zijn volle stand; hij komt toch nooit bij de doorgaande clubs.
- Zolang de poules lopen kan de nummer 4 wisselen, en daarmee welke uitslag niet meetelt.
