---
title: "Clubbaas v795: geen inhaalkorting op een speler die een club zelf verkocht"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - server/clubbaas.js
  - server/test-alles.mjs
  - sw.js
  - server/test-clubbaas-markt.mjs
---

## Decided
- Een speler die een club op de markt verkoopt krijgt terug: 1. Daarop geldt de inhaalkorting van 25 procent niet, voor niemand. Verkopen geeft 80 procent en terugkopen kostte 75 procent, dus elke ronde leverde munten op.
- De lijst toont voor zo'n speler de gewone prijs, zodat hij klopt met wat je betaalt.

## Tried and ruled out
- Alleen de verkoper uitsluiten: twee clubs met de inhaalregeling konden dan om en om dezelfde speler kopen.

## Watch out
- Het merkteken blijft op de markt; koop kopieert alleen vaste velden, zodat het niet in de selectie komt. test-clubbaas-markt.mjs loopt dit na.
