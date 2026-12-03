---
title: "Clubbaas: toppers op elke positie op de transfermarkt"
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
- Clubbaas-transfermarkt: zolang de markt open is staat er van elke positie (C.ROLVOLG, tien rollen) minstens een speler van R.marktTop (75) of beter op. server/clubbaas.js vulToppers(div, m, dag) vult aan na het afkappen op R.marktMax, met kwaliteit 75 tot 85 en een eigen zaad "top:<div>:<seizoen>:<dag>".
- Markt-versie m.v3: een markt van vandaag zonder v3 wordt nog een keer verwerkt (toppers erbij), maar krijgt dan geen extra dagspelers (aantal 0 als m.dag vandaag is en het niet de middenopening is).
- nieuweMarktSpeler heeft een optionele vastKw.

## Tried and ruled out
- Testen op worker 8787: de testcompetitie stond op ronde 11, markt dicht. Getest met scratchpad toptest2.js, dat laadMarkt/vulToppers uit de broncode haalt en met een nep-competitie draait.

## Watch out
- Een gekochte topper komt de volgende dag terug op die positie: clubs met veel munten worden snel sterk. Zeldzamer maken kan door minder rollen per dag te vullen.
