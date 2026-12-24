---
title: "Clubbaas v796: knock-out van de Kerstbeker meteen na de poules"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - server/clubbaas.js
  - server/test-clubbaas-seizoen.mjs
  - server/test-clubbaas-vragen.mjs
  - sw.js
---

## Decided
- De eerste knock-outronde van de Kerstbeker wordt ingedeeld zodra de laatste poulewedstrijd gespeeld is (kerstKoZet in server/clubbaas.js), niet pas bij het spelen. Zo zien leerlingen hun tegenstander twee dagen vooraf en kunnen ze scouten.
- laadLiga deelt een Kerstbeker waarvan de poules al klaar waren alsnog in. kerstSpelen roept dezelfde functie nog aan als vangnet.
- Het is geen trekking: de sterkste nummer 1 speelt tegen de zwakste die door is. De uitkomst is gelijk aan die van de oude code (nagespeeld met 30 en 31 clubs, tot en met de winnaar).

## Tried and ruled out
- Alleen het scherm laten rekenen: dan kennen de scout, de voorbeschouwing en de meldingen de tegenstander nog niet.

## Watch out
- Bij acht of minder clubs in de knock-out is er een rustdag na de poules; bekerTegen geeft op die dag niets terug.
- Het vooraf rekenen van v742 geldt nu ook voor de eerste knock-outronde.
