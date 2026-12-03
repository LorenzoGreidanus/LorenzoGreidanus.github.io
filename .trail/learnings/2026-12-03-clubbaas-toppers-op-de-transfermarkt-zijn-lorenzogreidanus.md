---
title: "Clubbaas: toppers op de transfermarkt zijn eenmalig"
author: LorenzoGreidanus
date: 2026-12-03
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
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
- De toppers op de Clubbaas-transfermarkt (75+ op elke positie) zijn eenmalig, niet blijvend: de gebruiker corrigeerde v528. server/clubbaas.js toppersEenmalig(div, m, dag) vult alleen als storage "top:<div>" nog leeg is en zet die daarna; ook een nieuw seizoen geeft geen nieuwe toppers.
- Een markt met m.v3 kreeg ze al onder v528: dan alleen de vlag zetten, niet opnieuw vullen. Bij een nieuwe markt wordt v3 pas na toppersEenmalig gezet.

## Tried and ruled out
- Elke dag aanvullen wat gekocht is (v528): de gebruiker wilde dat niet.

## Watch out
- Wil de gebruiker later nog een keer toppers, dan moet "top:<div>" weg of een nieuwe sleutel komen; testen met scratchpad toptest4.js (nep-competitie, vijf scenario's).
