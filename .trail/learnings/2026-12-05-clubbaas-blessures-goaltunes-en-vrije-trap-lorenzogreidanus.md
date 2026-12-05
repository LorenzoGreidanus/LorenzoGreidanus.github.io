---
title: "Clubbaas: blessures, goaltunes en vrije trap na een kaart"
author: LorenzoGreidanus
date: 2026-12-05
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - leermiddelen/geluid.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Blessures: na een competitiewedstrijd (bij het verwerken van de uitslag, naast de schorsingen) R.blessureKans 0.15 per club; wie onder 40 fit is, telt dubbel. Duur R.blessureDagen 2-6, keer R.medischBlessure van de staf. s.blessure is een tijdstip; weg(s) in server en client = geschorst of nog geblesseerd, en speelElf, de bank, besteElf en de opstellingshulp gebruiken weg.
- Goaltunes: C.TUNES met deuntjes in geluid.js (def tune-<id>), kopen via /goaltune voor R.tunePrijs, bezit "tune:<id>", tm.goaltune. De herhaling speelt hem als s.mom.k === mijnKant bij een goal.
- Na een kaart krijgt de tegenstander in dezelfde minuut een vrije trap of (verdediger 8%, keeper 15%) een strafschop. Om de uitslagen gelijk te houden zijn een vrije trap na een kaart (0.045), losse vrije trappen (0.016) en losse strafschoppen (0.0024) zwakker of zeldzamer: 600 simulaties 2,96 naar 2,98 goals.
- Geen nagemaakte goaltune van een echte club (beschermd nummer, en geen echte clubs in het spel): Lichtstad is een eigen deuntje in die sfeer.

## Tried and ruled out
- Een tweede functie waarom() in clubbaas.js: er bestond er al een (wedstrijdverslag), de latere won en het clubhuis crashte. Nu redenUit().

## Watch out
- Simulatie los draaien: kopie van server/clubbaas.js met de imports vervangen door stubs en nieuweClub/snap geexporteerd (scratchpad simtest/run.mjs).
- Geluid in headless Edge start pas na een echte klik via Input.dispatchMouseEvent; GELUID.stemmen() telt of een tune start.
- Een blessure gaat pas in als de club laadt, net als een schorsing.
