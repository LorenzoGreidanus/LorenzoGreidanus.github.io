---
title: "Clubbaas v664: verhuurde speler een regel bij de topscorers"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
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
- Een verhuurde speler heeft bij de topscorers een regel, bij zijn eigen club (sleutel naam|eigen club). scoorders boekt goals en assists bij de lener op die regel; het veld huur op de regel zegt waar hij nu speelt en de client toont "verhuurd aan".
- scHuur(div, sc) voegt gesplitste regels samen: lopende huur uit lg.huur, en eenmalig per lijst (sc.huurV) huur die al voorbij is uit lg.huurOud. scLees(div) doet dat ook bij het lezen, zodat het met terugwerkende kracht geldt zonder nieuwe speelronde.
- De sleutel van per (voor het hattrick-nieuws) blijft naam|club waar hij speelde.

## Tried and ruled out
- Alle regels met dezelfde naam in een divisie samenvoegen: twee spelers met dezelfde naam bij verschillende clubs zouden dan een regel worden.

## Watch out
- Speelt de eigen club in een andere divisie dan de lener, dan blijft de speler in twee lijsten staan: sc is per divisie.
- lg.huurOud bewaart alleen de laatste 40 afgelopen huren en geen lener; daar wordt elke regel met die naam bij een andere club in de divisie samengevoegd.
- Testen zonder Durable Object: scratchpad huur/test2.js knipt scHuur t/m scoorders uit server/clubbaas.js en draait ze op een nagemaakte opslag.
