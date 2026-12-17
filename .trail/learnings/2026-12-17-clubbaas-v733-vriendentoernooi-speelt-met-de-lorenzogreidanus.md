---
title: "Clubbaas v733: vriendentoernooi speelt met de eigen basis"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - server/clubbaas.js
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
- Vriendentoernooi (v733): de eigen basis van de club speelt, niet de sterkste elf. De gebruiker wilde dat uitdrukkelijk; geblesseerde en geschorste spelers in die basis doen mee en iedereen is topfit.
- `snap(tm)` heeft een veld `eigen`: de gekozen basis (ids) zonder de vervanging van afwezigen die `speelElf` doet. `vriendSpelen` vraagt elke club om een verse opname (club-route /snapnu, vijf seconden wachttijd) en bouwt de elf uit `eigen` en `selectie`.
- De dagsleutel is nu `vriend-2026-12-17b`, zodat een toernooi dat in v732 al geopend was opnieuw wordt gespeeld.

## Tried and ruled out
- De sterkste elf uit de hele selectie (v732): gebouwd omdat de opname de gekozen basis niet kende; de gebruiker wees het af.

## Watch out
- Een opname van voor v733 heeft geen `eigen`; dan speelt de bewaarde elf (met vervangers voor afwezigen), topfit.
- Deze learning vervangt het punt over de sterkste elf in de v732-learning van dezelfde dag.
