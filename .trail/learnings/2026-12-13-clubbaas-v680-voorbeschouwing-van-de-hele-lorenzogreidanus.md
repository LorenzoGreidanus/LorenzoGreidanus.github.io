---
title: "Clubbaas v680: voorbeschouwing van de hele speelronde in de krant"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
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
- De krant heeft een voorbeschouwing van de hele volgende speelronde (krantVoorDag en schrijfVoorRonde in server/clubbaas.js). Hij wordt een keer per ronde geschreven, zodra iemand van de divisie de stand opvraagt binnen 24 uur voor de aftrap; d.voorDag onthoudt voor welke ronde.
- Per wedstrijd: wat er op het spel staat uit de stand, een reeks, de vorige ontmoeting van dit seizoen en de topscorer. Geen winkans. Wedstrijden tussen twee computerclubs staan er niet in.
- De krant opent met dit artikel zolang a.om in de toekomst ligt; daarna staat het verslag weer vooraan.
- Eenmalig, op verzoek van de gebruiker: de ronde van dinsdag 15 december 2026 krijgt zijn voorbeschouwing al op zondag (VOORDAG_VROEG). Het dagwoord is dan de naam van de dag, niet Morgen.
- De korte vooruitblik op een topper direct na een ronde (schrijfVoorbeschouwing) blijft bestaan.

## Tried and ruled out
- De vorige ontmoeting zoeken op de naam van de tegenstander alleen: twee clubs kunnen dezelfde naam hebben. Nu moeten beide clubs dezelfde wedstrijd (m) hebben staan.
- Een willekeurige zin per wedstrijd bij een groot puntenverschil: dezelfde zin kwam drie keer achter elkaar. Nu om de beurt.

## Watch out
- Opent niemand de site in de 24 uur voor de aftrap, dan komt het artikel pas op de speeldag, met Vandaag.
- VOORDAG_VROEG mag na 15 december 2026 weg.
- /test/voorronde (alleen lokaal) schrijft het artikel meteen; met wis: true loopt hij langs de echte tijdcontrole.
