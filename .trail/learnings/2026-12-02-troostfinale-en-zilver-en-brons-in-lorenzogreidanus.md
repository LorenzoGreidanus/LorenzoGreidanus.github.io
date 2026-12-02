---
title: Troostfinale en zilver en brons in de bekers (v510)
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Bekers krijgen een troostfinale: de twee verliezers van de halve finale spelen op de dag van de finale om de derde plek (wedstrijd m = 1, de finale is m = 0). Klassenbeker: b.troost, b.tweede, b.derde; Kerstbeker: k.troost, k.tweede, k.derde.
- Bonus bovenop de wedstrijdmunten: R.bekerZilver 250 / R.bekerBrons 125, R.kerstZilver 375 / R.kerstBrons 190 (winnaar 500 / 750 bleef).
- Zilver en brons komen in tm.bekers met een veld plek (2 of 3). Alleen bekers zonder plek tellen als gouden ster op het shirt en als prestatie "beker". In de clubgeschiedenis staat zo'n prijs als "klassen:2".
- troostVan(halve) neemt alleen verliezers die echt speelden; met één verliezer gaat die zonder te spelen naar de derde plek.

## Tried and ruled out
- De troostfinale als extra wedstrijd in de laatste ronde zetten: dan rekent C.bekerRonde(ronde.length * 2) de finale als halve finale. Hij staat daarom apart in b.troost.

## Watch out
- De prijzenkast had de klasse cb-kast, dezelfde als de kledingkast (een grid van twee kolommen). Daardoor viel elke beker buiten de kaart. De prijzenkast heet nu cb-prijskast.
- In de testliga op 8794 begint na een uitgespeelde Klassenbeker meteen een nieuwe. Lees het podium dus direct na de finale af, of uit de prijzenkast van de club.
