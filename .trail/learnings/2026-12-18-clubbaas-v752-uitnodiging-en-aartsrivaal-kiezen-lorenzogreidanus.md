---
title: "Clubbaas v752: uitnodiging en aartsrivaal kiezen op naam, niet op plaatsnummer"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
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
- Een club aanwijzen uit de lijst van een divisie (uitnodiging voor een oefenwedstrijd, aartsrivaal) gaat op naam: `opNaam(deel, o)` in server/clubbaas.js. De pagina stuurt `naam` mee naast `plek`.
- Staat de naam niet meer in de lijst, dan komt er een foutmelding in plaats van een uitnodiging naar een andere club. Zonder naam (oude pagina) geldt het nummer nog.

## Tried and ruled out
- Alleen het plaatsnummer sturen: de lijst van `deelnemers(div)` schuift als er een club bijkomt of weggaat, en dan wijst het nummer een andere club aan.

## Watch out
- Een nieuw veld moet op drie plekken door: de buitenste route (`post("/oefen", {...})` onderaan), clubFetch en de liga. De buitenste route geeft alleen de velden door die er met naam staan.
- De aartsrivaal is na kiezen zeven dagen vast: test dat niet met een verkeerde keuze op een testclub.
