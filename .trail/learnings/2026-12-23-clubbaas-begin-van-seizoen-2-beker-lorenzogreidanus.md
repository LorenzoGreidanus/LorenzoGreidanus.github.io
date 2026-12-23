---
title: "Clubbaas: begin van seizoen 2, beker en jeugddag"
author: LorenzoGreidanus
date: 2026-12-23
branch: Live-branch
cost: { minutes: 30, tokens: 458610 }
touches:
  - ".assetsignore"
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-3d.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas-uitleg.css
  - leermiddelen/clubbaas-uitleg.js
---

## Decided
- De Klassenbeker en de Supercup wachten net als de competitie op het begin van het seizoen (VANAF, C.seizoenVanaf). Zonder die grens begon de beker van seizoen 2 op vrijdag 19 februari, een dag na de seizoenswissel. Nu: 5 maart tot en met 16 april.
- Speelronde 31 van seizoen 1 valt op donderdag 18 februari, niet op zaterdag 20 februari.
- Wie instapt tussen de loting en de eerste bekerronde, krijgt een vrije plek in de loting.
- Bij een volle selectie wachten de jeugdtalenten tot er plek is. Wat nu? meldt vanaf de wissel dat er plek nodig is.
- Het beoordelingsgesprek na seizoen 1 opent op 8 maart, zodat de jeugddag op 1 maart bovenaan staat.
## Tried and ruled out
- De beker op 12 maart laten beginnen: met zeven rondes valt de finale dan op 23 april, na het einde van seizoen 2.
- Bij een volle selectie meteen naar Transfers sturen: de leerling wil eerst zien wie hij kan kiezen.
## Watch out
- Zeven bekervrijdagen in seizoen 2: boven 128 clubs past de beker niet meer.
- De Supercup en de eerste bekerronde vallen op dezelfde vrijdag. lg.bordBeker bewaart daarom per wedstrijd een eigen dag.
- server/clubbaas.js heeft gemengde regeleinden: zoek bij een patch ook met CRLF.
