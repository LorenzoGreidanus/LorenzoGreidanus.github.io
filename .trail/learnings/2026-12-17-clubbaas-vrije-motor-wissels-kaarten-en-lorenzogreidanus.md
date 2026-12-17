---
title: "Clubbaas: vrije motor, wissels kaarten en losse schoten in het verslag"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Zesde ronde aan de vrije stand (proef achter ?motor=vrij). Niets live, niets gecommit.
- vrijSegs() maakt nu ook losse regels ("noten") uit MO.ev: wissel, geel, rood, blessure en schoten zonder eigen stuk. Elke noot is een stukje rust0 van 0,05 seconde met mom erop, zodat de motor gewoon doorloopt en het verslag, naamOp, de tijdlijn en de rode kaart hun bestaande code gebruiken.
- De motor legt bij een wissel de plek op de bank vast (bi); de naam komt uit sim.bank. Het gezichtje wordt in de vrije stand elke tekenronde vergeleken met naamOp.
- Een schot zonder eigen stuk telt mee in de stand en in de cijfers (sch, od, xg in het verslag en in het rust- en eindbord).
- Gemeten op een lokale wedstrijd: 4 goals, 2 wissels, 4 gele kaarten, 1 rode en 22 schotregels in het verslag, gelijk aan wat de motor telde; de invaller staat met zijn eigen gezicht op de plek.

## Tried and ruled out
- Een eigen stuk van het soort wissel of kaart: die hebben eigen choreografie en zetten de motor stil. Een kort rust0-stuk met mom doet hetzelfde voor het verslag zonder het spel te onderbreken.

## Watch out
- De regel "Einde" in het verslag heeft altijd de klasse goal: li.goal tellen geeft dus een meer dan het aantal doelpunten. Dat was geen fout.
- Een blessure wordt als moment van het soort tactiek met een tekst vastgelegd; in de testwedstrijd kwam er geen voor, dus die regel is niet in beeld gecontroleerd.
