---
title: "Clubbaas wat nu, stipjes, rondleiding en waarom (v507)"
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
- Clubhuis: watNu() (hoogstens drie acties met data-naar, data-kijk, data-huisbeste of data-naartraining), huisBeste() zet besteElf met fitAftrap. tabStip(s) per tab; naar() zet cb-krant-t, cb-tr-t en cb-bk-t in localStorage als gezien.
- fitAftrap(s) = fit plus R.herstel per uur tot liga.volgende; basisZorgen() voor geschorst en erg moe (onder 50 bij de aftrap).
- waarom(w) in de herhaling gebruikt sim.tactiek met dezelfde regels als tegenTactiek op de server; zonder sim.tactiek een regel dat de tactiek niet bewaard is.
- Rondleiding: RONDE (vijf tabs), localStorage cb-rondleiding; opnieuw via data-rondleiding.
## Tried and ruled out
- Fit in de opstelling als "fit 0% \u2192 17%" op het veld: te lang, liep over twee regels; nu "fit 0\u219217%".
## Watch out
- tegenTactiek op de server en waarom() in de pagina moeten dezelfde regels houden.
