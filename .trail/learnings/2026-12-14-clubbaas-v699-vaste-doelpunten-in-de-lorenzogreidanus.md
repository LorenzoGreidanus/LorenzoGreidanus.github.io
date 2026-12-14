---
title: "Clubbaas v699: vaste doelpunten in de Kerstbeker-intro en de duik hersteld"
author: LorenzoGreidanus
date: 2026-12-14
branch: Live-branch
touches:
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Kerstbeker-intro: vier vaste doelpunten (KERSTGOALS in clubbaas.js) met clubs uit de competitie, via o.sets. Fragment nr gebruikt set nr % SETS.length en clip.wie (0,1,0,1) is de scorende ploeg; FC Strafregels staat als ploeg 0 in set 0 en scoort dus altijd het eerste doelpunt.
- o.gezicht(naam, k, i, s): s is het doelpunt (set), -1 voor de opstellingen van de echte wedstrijd. De opstellingen houden de echte kleuren (o.ring).
- o.goalKop(set, wie) zet linksboven bij elk doelpunt de scorende club met logo (.cbi-tag.club).
- De gezichtjesplaat is 2048x1024 (16 kolommen); uv in bord() deelt x door 2048. Zo passen vier sets plus 22 opstellingen.
- De bal in de intro is dezelfde svg als .cb-bal in de herhaling.

## Tried and ruled out
- Drie sets (de oude grens): bij meer sets viel de opstelling weg (OPV0 + 22 > 64).

## Watch out
- Sinds v657 stond de regel voor niveau 1 (camera gespiegeld) midden in de if/else-keten van de camerafases. Daardoor viel elke fase buiten en duik door naar slot/slotOpst: de intro begon binnen op het veld. Nu staat die regel na de keten. Nieuwe fase-uitzonderingen nooit tussen if en else if zetten.
- Een proefpagina met eval werkt niet (CSP zonder unsafe-eval), en een bestandsnaam met _ ervoor geeft 404 in wrangler dev.
