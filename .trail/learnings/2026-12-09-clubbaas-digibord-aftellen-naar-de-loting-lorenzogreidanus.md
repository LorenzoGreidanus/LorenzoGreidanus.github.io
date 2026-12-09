---
title: "Clubbaas-digibord: aftellen naar de loting van de Kerstbeker (v619)"
author: LorenzoGreidanus
date: 2026-12-09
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
Het digibord (clubbaas.html?bord=1) telt af naar de loting van de Kerstbeker: lotAf in leermiddelen/clubbaas.js, een eigen overlay #cbLotAf met het decor van de tv-intro (.cb-intro.beker). Aan met ?loting=1, met de knop Aftellen naar de loting in de kop, of vanzelf in de laatste tien minuten. Op nul vraagt het bord elke drie seconden /bord; zodra j.kerst er is, sluit bordLaad het aftelscherm en start startLoting. Het moment komt uit kerstStraks().loting (C.KERSTLOTING, nu 11 december 13.50 uur).

## Tried and ruled out
Het bestaande #cbBordAf en bordFase hergebruiken: dat is de aftelling naar een wedstrijd en zou ermee botsen; een eigen element houdt de twee los.

## Watch out
Lokaal testen: Date.now in de pagina verschuiven naar vlak voor het moment; /api/clubbaas/test/kerst met { loot: 1 } maakt alleen de loting, zonder lijf speelt hij de hele Kerstbeker uit (klaar, dan geeft /bord geen kerst terug), { weg: 1 } ruimt op. De server maakt de loting pas bij een verzoek na het moment; het pollen van het bord is dat verzoek.
