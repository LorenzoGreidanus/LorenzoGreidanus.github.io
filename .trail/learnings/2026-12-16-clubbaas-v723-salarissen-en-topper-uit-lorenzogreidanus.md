---
title: "Clubbaas v723: salarissen en topper uit, meer supporters bij een groter stadion"
author: LorenzoGreidanus
date: 2026-12-16
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- v723: salarissen uit (R.salaris 0) en Topper van de week uit (TOPPER.vanaf 9999-01-01), op verzoek van de gebruiker vlak na v722. De code blijft staan; aanzetten is een instelling.
- De gebruiker wil geen tweede wekelijkse veiling naast de Pupil van de week.
- Supporters: bij een zege per stadionniveau boven 1 een procentpunt erbij (C.fansWinst, R.fansStadion): niveau 1 is 6 procent, niveau 7 is 12.
- Het updatevenster kreeg id v723, zodat wie de tekst met salarissen al zag de goede versie krijgt.

## Tried and ruled out
- Salarissen en een Topper van de week per divisie: gebouwd in v722, de gebruiker wilde ze niet.

## Watch out
- De herberekening van supporters uit de geschiedenis (fanshist) gebruikt het stadion niet: die telt met 6 procent.
