---
title: Eigen spelers herkenbaar en bal boven het gras (v504)
author: LorenzoGreidanus
date: 2026-12-01
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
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
- In de herhaling: .cb-man.eigen (dikke ring, witte rand, pijltje via ::after) voor de club die kijkt (mijnKant uit club.naam en w.thuis/uit.naam), .cb-man.ander dunner; .bal is geel. Legenda .cb-wiewie boven het veld.
- RECHT = translateZ(halve hoogte) rotateX(-KANTEL); de bal heeft BALRECHT met translateZ(6px). kantelNu(): 18 graden rechtop, 32 liggend; het veld krijgt de kanteling inline.
## Tried and ruled out
- Gezichtjes alleen rechtop draaien om hun midden: de onderste helft zakte door het veldvlak.
## Watch out
- De canvas-tribunes (tekenStadion) gebruiken KANTEL; kantelNu() moet voor het tekenen lopen (zit in de opmaak van toonWedstrijd).
