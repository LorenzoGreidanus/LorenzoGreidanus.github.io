---
title: "Clubbaas v784: roadmap als venster in het spel"
author: LorenzoGreidanus
date: 2026-12-22
branch: Live-branch
cost: { minutes: 15, tokens: 62004 }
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
- roadmapVenster() in clubbaas.js toont C.UPDATES in een dialoog. Elke knop met data-roadmap opent hem: de kopbalk (vanaf 1100 px), Zo werkt het, het updatevenster en onderaan het clubhuis. clubbaas-updates.html blijft de openbare pagina.
## Tried and ruled out
- Klasse open op een details in dit venster: botst met een bestaande stijl en verschoof het label. Heet nu al.
## Watch out
- Op de telefoon is de knop in de kopbalk verborgen; daar loopt het via het vraagteken.
