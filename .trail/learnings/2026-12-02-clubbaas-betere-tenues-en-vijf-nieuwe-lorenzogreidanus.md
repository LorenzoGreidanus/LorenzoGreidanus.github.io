---
title: "Clubbaas: betere tenues en vijf nieuwe patronen (v524)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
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
- tenueSvg (leermiddelen/clubbaas-data.js): getailleerd lijf met ronde zoom (body-pad met C/Q-bochten tot y 121), zoomband in tn.boord, stippel-stiksel, stoftextuur als pattern id+'t' (stipjes r .5, opacity .09).
- Heel tenue: broek BROEK met tailleband en ronde pijpen, nummer klein op de linkerpijp (alleen voorkant), sokken SOK die smaller toelopen, schoenen met de neus naar buiten en een streep in k2. Alles blijft binnen viewBox 120 x 215.
- Patronen erbij: wimpels, zigzag (150), stippen, pixels, bliksem (200). Strepen: vijf banen van 8 breed op x 28 tot 92.
- Proefvel van alle patronen: scratchpad patronen.js (window.CLUBBAAS op 8787).

## Tried and ruled out
- Stoftextuur met opacity .14: op het grote voorbeeld in de kleedkamer te zichtbaar als stippenraster.

## Watch out
- PATRONEN in clubbaas-data.js is de enige lijst: kleedkamer, prijs (patroonPrijs) en server (patroonOk) lezen hem allemaal. De bots gebruiken C.PATRONEN[i % 4], dus de eerste vier gratis patronen niet van plek wisselen.
