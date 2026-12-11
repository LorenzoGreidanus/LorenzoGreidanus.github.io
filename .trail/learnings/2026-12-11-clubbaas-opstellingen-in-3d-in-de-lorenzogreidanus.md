---
title: "Clubbaas: opstellingen in 3D in de intro, wissels per speler, huurling terug (v654)"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- De Kerstbeker-intro eindigt met de opstellingen in 3D op het veld (o.opst in CBINTRO.speel, slotOpst voor de camera, een eigen plaat voor de namen). opKlaar krijgt { opst: true } mee als de namen in beeld waren; startSpeler slaat dan zijn eigen opstellingenscherm over (opties.zonderOpst).
- De tv-kaart veegt open met clip-path: alle vlakken hellen onder dezelfde hoek (--s over de hoogte van de balk). Geen translate meer op een al afgesneden vlak.
- Wissels per speler: tm.nietWissel (ids). Een basisspeler in de lijst blijft staan, een bankspeler valt niet in. Het wisselbeleid bepaalt nog steeds wanneer en hoeveel.
- Een huurling mag na R.huurTerugDagen (7) terug, zonder munten terug. Bekerwedstrijden tonen altijd stadion niveau R.bekerStadion (4).
- De poule merkt plekken algemeen: floor(q / poules) plekken zeker door, de plek eronder "kans" als q niet deelbaar is. De uitleg staat boven de poules.

## Tried and ruled out
- Schuine balken laten inschuiven met translate en opacity: het begin oogt als een rechthoek die schuin wordt.
- nogNiet alleen bij q >= 2 * poules: met poulewinnaars plus beste nummer 2 was er voor de eerste wedstrijd geen markering.
- De wisselregel testen via /test/kerst: de testspelers staan op fitheid 0 en de momenten zitten niet in het nieuws.

## Watch out
- speelWedstrijd los testen: kopieer server/*.js en leermiddelen/*.js naar de scratchpad, vervang de cloudflare-import door een lege klasse en zet alleen in de servermap een package.json met type module.
- De testserver ziet een nieuw bestand soms niet (404): wrangler herstarten.
- Na de seizoentest heeft q2 pas weer een Kerstbekerwedstrijd bovenaan na twee keer /test/kerst.
