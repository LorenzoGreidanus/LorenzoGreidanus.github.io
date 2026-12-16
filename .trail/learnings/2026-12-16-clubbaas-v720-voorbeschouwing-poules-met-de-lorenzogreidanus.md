---
title: "Clubbaas v720: voorbeschouwing poules met de echte elftalscore"
author: LorenzoGreidanus
date: 2026-12-16
branch: Live-branch
touches:
  - server/clubbaas.js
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
- De voorbeschouwing van de Kerstbeker-poules (v720) gebruikt elfKw(snap) en per linie het gemiddelde van snap.elf (VER, MID, AAN, KEE). k.vbv = 2: een artikel van de eerste versie wordt uit krant:<div> gehaald en opnieuw geschreven, zolang de poules nog niet begonnen zijn.

## Tried and ruled out
- snap.kw lezen: dat veld bestaat niet in de momentopname (snap() zet geen kw). Alle clubs kregen 50.

## Watch out
- zorgKerst gebruikt voor de potten ook s.kw || 50: de loting van de Kerstbeker 2026 is daardoor niet naar sterkte verdeeld. Voor een volgende Kerstbeker elfKw(s) gebruiken.
