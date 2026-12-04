---
title: "Clubbaas: beker op het digibord en meekijken bij een andere divisie (v549)"
author: LorenzoGreidanus
date: 2026-12-04
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Digibord (/bord) toont ook bekerwedstrijden. De liga onthoudt per bekerdag de gespeelde bekerwedstrijden in lg.bordBeker (bordBeker() na elke put van wed:<dag>:0:<m>: Klassenbeker, Kerstbeker, Supercup, troostfinale). Is lg.bordBeker.t nieuwer dan de topper uit de krant, dan kiest /bord een bekerwedstrijd: liefst clubs uit de gekozen divisie, dan echte clubs boven bots.
- Meekijken bij een andere divisie: liga-route /kijk (worker GET /kijk?div=N) geeft alleen toeschouwersdata: stand, laatste uitslagen, nieuws, krant, persruimte, topscorers. Geen programma, voorspellen, oefenen of markt.
- Client: kijkDiv en kijkData, ligaNu() in tekenStand en tekenKrant. De keuze is een klein select in de kop (divKeuze), plus een regel "Je kijkt mee als toeschouwer" met een link terug. Het bord leest ?div= uit de URL.

## Tried and ruled out
- Een rij divisieknoppen plus een gele toeschouwersbalk boven Stand en Krant: de gebruiker vond dat te druk.

## Watch out
- Bekerrondes van voor v549 staan niet in lg.bordBeker en komen dus niet op het bord.
- Bij het terugkijken komen de andere uitslagen van die ronde uit kijkData[div] als de wedstrijd uit een andere divisie komt.
