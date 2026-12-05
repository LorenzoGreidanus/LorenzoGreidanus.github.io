---
title: "Clubbaas: medische staf en zwaardere wedstrijden"
author: LorenzoGreidanus
date: 2026-12-05
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-teken.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Medische staf (tm.medisch 1-4, R.medisch, R.medischHerstel 1/1.2/1.4/1.6): direct ingehuurd via /upgrade met wat medisch, geen bouwjob. De factor staat op elke speler als s.herst en C.fitNu vermenigvuldigt het herstel ermee, zodat liga, snap (kort) en client hem zonder clubcontext kennen.
- zetHerstel(tm, nu) zet bij een andere factor eerst de fitheid vast (fit = fitNu, fitT = nu), dan pas de nieuwe factor; draait bij /lees en bij de upgrade, zodat nieuwe spelers hem ook krijgen.
- Omdat vragen (trainingskamp) en de staf herstel geven, kost een wedstrijd meer: moe 18/28/40. Gebouwen duurder: stadion 400, complex 500 per niveau, staf 350/700/1200.
- Tekening: CBTEKEN.medischSvg(n, club) in clubbaas-teken.js, zelfde isometrie als het complex.

## Tried and ruled out
- Een herstelbonus bij elke /lees bijboeken: wie niet inlogt mist hem voor de wedstrijd. Daarom de factor op de speler.

## Watch out
- Maximaal herstel is 0.45 x 1.6 = 0.72 per uur, ruim onder de afgewezen 1,25: tussen speeldagen blijft fitheid ertoe doen.
- Een speler die tussen /lees en een wedstrijd binnenkomt, herstelt tot de volgende /lees in het gewone tempo.
