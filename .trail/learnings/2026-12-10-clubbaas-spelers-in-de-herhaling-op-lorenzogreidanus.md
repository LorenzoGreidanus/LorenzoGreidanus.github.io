---
title: "Clubbaas: spelers in de herhaling op een iPhone (v642)"
author: LorenzoGreidanus
date: 2026-12-10
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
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
- In de herhaling heeft het vak #cbMannen (spelers en schaduwen) position absolute, inset 0 en z-index 1. Op een iPhone tekende Safari de spelers anders niet; de gebruiker heeft op de eigen iPhone bevestigd dat dit werkt. In Chrome blijft het beeld gelijk.

## Tried and ruled out
- Alleen een maat op het vak (v638): hielp op de iPhone niet. Het is de z-index die het doet: de bal en zijn schaduw hebben er ook een.
- Een transform op het vak, of het vak de 3D laten doorgeven: zie de notitie van v639.

## Watch out
- Elk nieuw kind van het 3D-veld (.cb-veldvak.cb-3d) heeft een z-index nodig, anders tekent Safari het gras eroverheen. Chrome laat het wel zien, dus een test in Edge vangt dit niet.
- Safari is hier niet te testen. Bij twijfel een tijdelijke schakelaar in de pagina zetten (knoppen die een klasse op html zetten) en de gebruiker op de telefoon laten kijken; een adres met een parameter werkte niet handig.
