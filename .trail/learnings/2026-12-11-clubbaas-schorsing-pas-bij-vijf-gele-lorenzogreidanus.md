---
title: "Clubbaas: schorsing pas bij vijf gele kaarten (v650)"
author: LorenzoGreidanus
date: 2026-12-11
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
De schorsing na gele kaarten in Clubbaas ligt op vijf in plaats van drie (R.geelSchorsing in leermiddelen/clubbaas-data.js), zoals in de Eredivisie. De gebruiker vroeg hier zelf om. Server en pagina lezen hetzelfde getal, dus de teksten kloppen vanzelf.

## Tried and ruled out
Niets.

## Watch out
Na een schorsing gaat de teller terug naar 0 en bij een nieuw seizoen ook; kaarten tellen alleen in de competitie. Een seizoen is kort, dus met grens vijf is een schorsing door geel zeldzaam. trail check meldt bij deze regel kaartKans als gewijzigd: dat is een valse treffer, alleen geelSchorsing op dezelfde regel verandert.
