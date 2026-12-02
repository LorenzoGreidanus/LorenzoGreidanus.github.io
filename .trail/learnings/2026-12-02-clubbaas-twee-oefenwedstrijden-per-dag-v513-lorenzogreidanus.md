---
title: "Clubbaas: twee oefenwedstrijden per dag (v513)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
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
Een club speelt maximaal R.oefenPerDag (2) oefenwedstrijden per dag. lg.oefen[id] blijft de laatste wedstrijd van vandaag, met n (de hoeveelste) en eerder (sleutels van de eerdere owed:-herhalingen). al(id) in de liga is waar bij n >= R.oefenPerDag. Bij de eerste wedstrijd van een nieuwe dag ruimt speelOefen de sleutel en alle eerder-sleutels van gisteren op. In de client rekent oefenKaart over = R.oefenPerDag - n: zolang er over is, staan de uitslag en het formulier samen op de kaart.

## Tried and ruled out
Een lijst van wedstrijden per club in lg.oefen: dan moeten stand, /oefenwed en oefenGespeeld in de club allemaal anders. n en eerder op het bestaande object zijn genoeg.

## Watch out
Terugkijken via data-kijk="oefen" toont alleen de laatste oefenwedstrijd, ook vanuit het nieuwsbericht van de eerste. Testen met scratchpad oefentest2.js en oefentest3.js op worker 8787; test-clubs eerst aanmaken met POST /start?test=kN. k8 en k9 zitten in een andere divisie dan k5 tot en met k7.
