---
title: "Clubbaas v798: nieuwe transfermarkt bij update 2.2 en opdrachten een voor een"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-transfers.css
  - leermiddelen/clubbaas-transfers.js
  - leermiddelen/clubbaas.js
  - server/clubbaas-transfer.js
  - server/clubbaas.js
  - server/test-alles.mjs
  - server/test-clubbaas-scherm.mjs
  - server/test-clubbaas-transfers.mjs
---

## Decided
- Opdrachten die munten of spelers raken, lopen per club door een rij (RIJ in clubFetch), samen met /lees.
- /koop stuurt de getoonde prijs mee. Is het meer geworden, dan weigert de server. Zonder prijs (oud scherm) verandert er niets.
- /bod stuurt mee om welk bod het gaat. Een vervangen bod wordt niet per ongeluk aangenomen.
- Knoppen in een vraag doen de eerste 600 ms niets.

## Tried and ruled out
- Munten vooraf vastzetten bij /koop: de club kent de prijs niet, alleen de liga. Een rij lost ook het aantal plekken en dubbel verkopen op.
- Knoppen echt uitzetten tijdens het wachten: dan raakt de focus kwijt. Daarom aria-disabled.

## Watch out
- De liga mag een club nooit aanroepen met een pad uit RIJ. Dan wachten ze op elkaar.
- Een nieuwe route die munten afschrijft, hoort in RIJ.
- Tests die in de browser klikken, moeten na een vraag minstens 600 ms wachten.
- Een element dat focus krijgt en opnieuw getekend wordt, heeft een id, data-a of data-fk nodig, en tabindex in de HTML zelf.
