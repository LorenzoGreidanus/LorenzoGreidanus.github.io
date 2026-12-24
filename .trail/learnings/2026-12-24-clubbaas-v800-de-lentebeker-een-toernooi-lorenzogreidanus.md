---
title: "Clubbaas v800: de Lentebeker, een toernooi in de voorjaarsvakantie"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - server/test-clubbaas-lentebeker.mjs
  - sw.js
  - server/clubbaas-lente.js
---

## Decided
- De Lentebeker is het toernooi in de voorjaarsvakantie van 2027: loting 19 februari 12.00 uur, poules vanaf 20 februari, finale 1 maart 12.00 uur. Wie derde of vierde wordt in de poule speelt om zilver. Moeheid, blessures en schorsingen tellen niet mee, zodat clubs die in de vakantie niet inloggen geen nadeel hebben.
- Alles van de Lentebeker staat in eigen bestanden die pas vanaf 12 februari laden (clubbaas-lente*.js en .css, server/clubbaas-lente.js).
- Een finale na 1 maart schuift alleen de finale op. De andere rondes blijven in de vakantie als dat past, anders 17.00 uur.
- Een poulewedstrijd is nooit een spoiler: die toont de kaart ook als je de vorige nog niet zag. In de knock-out vraagt de kaart eerst om te kijken.
- 2.2.2 is alleen een regel op de roadmap. De schakelaar is het blok Lentebeker (lg.inst.updates.lente).

## Tried and ruled out
- Alle rondes laten meeschuiven met de finale: 101 keer twee wedstrijden tegelijk bij 95 clubs.
- De dagen voor de loting op de pagina uitrekenen: klopt niet als de loting verzet is of seizoen 1 langer duurt. De server stuurt nu liga.lentePlan.

## Watch out
- Toon je ergens een club met ster of titels, dan moet lenteSter() (clubbaas.js) die lijst ook kennen, anders verklapt hij de winnaar.
- lenteDuel() kijkt vooruit in de poules: in een poule van drie heeft een club een dag vrij.
- test-clubbaas-lentebeker.mjs vergelijkt de Kerstbeker met commit OUD: zet die mee bij het samenvoegen.
