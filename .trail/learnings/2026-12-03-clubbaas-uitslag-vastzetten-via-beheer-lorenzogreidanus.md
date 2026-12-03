---
title: "Clubbaas: uitslag vastzetten via beheer"
author: LorenzoGreidanus
date: 2026-12-03
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
Beheer kan de uitslag van een competitiewedstrijd uit de volgende speelronde vastzetten (lg.vast["div:a:b"] = "3-1", thuis eerst), via de winkanskaart en de liga-route /beheer-vast (worker: /api/beheer/clubbaas-vast). Bij het spelen zoekt spelen() met extra zaden (dag:div:mi:p, tot 4000) een wedstrijdverloop met precies die uitslag; lukt dat niet, dan een verloop met hetzelfde resultaat (winst/gelijk/verlies). Daarna wordt de sleutel gewist. Het verslag is de gekozen sim zelf, dus goals en minuten kloppen met de uitslag.

## Tried and ruled out
Een geheime instelling CB_DUW (clubnaam die zijn volgende wedstrijd wint): door de gebruiker afgewezen, mechanisme weggehaald.

## Watch out
Alleen de competitie, niet de beker. Testen met scratchpad vasttest.js op worker-kans (8798, --var BEHEER:proefsleutel-kans), nooit tegen de live /api/beheer.
