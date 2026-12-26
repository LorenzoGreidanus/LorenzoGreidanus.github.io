---
title: "Clubbaas v810: aanloop naar seizoen 2 met veld bovenaan, rustig digibord en draaiboek"
author: LorenzoGreidanus
date: 2026-12-26
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-hype.css
  - leermiddelen/clubbaas-hype.js
  - leermiddelen/clubbaas-kern.css
  - leermiddelen/clubbaas-krant.js
  - leermiddelen/clubbaas-uitleg.css
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas-hype.js
---

## Decided
- Het rustige bord en de nieuwe Opstelling hangen aan C.HYPE met los: 1. Alles uit geldt niet voor onderdelen met los.
- Het bord verplaatst de knoppen van bordKop: een nieuwe knop komt vanzelf onder Meer. verdeel() en vandaag() in clubbaas-bord.js kiezen wat bovenin staat.
- Het draaiboek rekent met hypeT, lenteT en elfT, dus een verzette datum schuift mee. Geeft hypeT 0 (Nu aan), dan telt het moment aan uit lg.inst.updates.hype.
- Wat je houdt en wat opnieuw begint staat een keer in de code, in C.WISSEL.
- De duur van wedstrijden die nog komen is een vast gemiddelde, zodat hij geen uitslag verklapt.
## Tried and ruled out
- De indeling net als de slotdag drie weken op het bord laten staan: de server haalt hem weg na twee rondes. De tekst is aangepast, de server niet.
- De openingskrant alleen op 1 maart vooraan zetten: het draaiboek noemt hem de hele week erna.
## Watch out
- Samen lezen toont hoogstens acht stukken. Een nieuw soort artikel moet een plek krijgen in bordKeus (clubbaas-krant.js), anders valt het weg.
- Verandert de server hoe lang show.slotdag of show.indeling blijft staan, pas dan ook het draaiboek aan. De test let daarop.
- Gele kaarten vervallen bij de seizoenswissel, een schorsing of blessure loopt door.
