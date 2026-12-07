---
title: "Herhaling v600: stadiongeluid weg, bal in het net"
author: LorenzoGreidanus
date: 2026-12-07
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Het achtergrondgeluid van het publiek in de herhaling is in v600 helemaal weggehaald (publiekGolf, publiek, CBPUB). De gebruiker vond het in elke vorm ruis: eerst gefilterde ruis, toen lagen met stemmen, trommel en koor, toen zachter, toen nog zachter.
- Bij een doelpunt ligt de bal in het net: klasse innet op .cb-bal (mazen via ::after), kleiner, zonder optillen, x vastgezet op 99,1 of 0,9.

## Tried and ruled out
- Een met code gemaakt stadionpubliek als achtergrond: niet opnieuw proberen zonder dat de gebruiker erom vraagt.
