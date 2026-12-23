---
title: "Clubbaas v787: extra's voor 2.1, stille teller en losse 3D-schakelaars"
author: LorenzoGreidanus
date: 2026-12-22
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-3d.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/index.js
---

## Decided
- Stille teller per vak en onderdeel, los van tm.zwak: de laatste 20 antwoorden per onderdeel en een totaal per vak. Nodig voor het overzicht Wat kan ik al in 2.2.
- Beheer heeft losse schakelaars voor stadion in 3D, goals in 3D en de nieuwe wedstrijdintro (lg.inst). Geen antwoord van de server betekent aan. Zonder de intro speelt de oude weg.
- Bij 2.1: het stadion van de tegenstander, Loont de verbouwing en stoelen (effen, strepen, twee kleuren). De stoelen zijn gratis, omdat de transferweek vier dagen later begint.
- De som telt vrije rondes mee, want de server betaalt daar dezelfde kaartverkoop.
- De gebruiker wil update 2.5 niet.
## Tried and ruled out
- Lege stoelen in 3D naar het echte aantal supporters: een nieuwe club oogt dan leeg.
- Een spandoek kopen: Samen sterk staat al in het stadion.
## Watch out
- Een canvas die meetelt in de hoogte van zijn vak duwt de knoppen uit beeld als een telefoon draait; hij ligt nu los in het vak.
- De server neemt stoelen ook aan als 2.1 dicht is; de pagina toont ze dan niet.
