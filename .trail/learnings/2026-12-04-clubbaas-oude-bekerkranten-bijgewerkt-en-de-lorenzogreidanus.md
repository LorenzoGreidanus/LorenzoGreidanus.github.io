---
title: "Clubbaas: oude bekerkranten bijgewerkt en de Kerstbekerloting in de krant (v553)"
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
- Oude bekerberichten (Klassenbeker) eenmalig per divisie omgezet met bekerKrantOud(div), vlag d.bekerKrant, aangeroepen naast krantNieuw in /stand en /kijk. Bouwt de wedstrijden op uit lg.beker.rondes (w.dag, w.m) en wed:<dag>:0:<m>; bekerKrant(..., alleen) geeft dan de artikelen voor een divisie terug in plaats van te schrijven.
- Loting Kerstbeker in de krant: zorgKerst roept kerstLotingKrant(k) aan zodra de loting er is. Per divisie een artikel (soort beker, beker Kerstbeker, rondeNaam loting) met de poules van de eigen clubs (a.poules, a.div); client tekent ze met pouleBeeld in plaats van de beker.

## Tried and ruled out
- Alle poules in het plaatje: bij veel clubs veel te groot; alleen de poules met clubs uit de divisie.

## Watch out
- Poules hebben letters A tot P; bij meer dan 16 poules is g.naam leeg (bestaand). De krant gebruikt dan een nummer.
- Lokaal testen: POST /test/kerst {loot:true} maakt een testloting (met krantartikel), {weg:true} haalt hem weg. De krantartikelen blijven staan.
