---
title: "Clubbaas v809: duidelijkere uitleg, betere leesvragen en Zo begin je voor januari"
author: LorenzoGreidanus
date: 2026-12-26
touches:
  - leermiddelen/clubbaas-agenda.js
  - leermiddelen/clubbaas-competitie.css
  - leermiddelen/clubbaas-competitie.js
  - leermiddelen/clubbaas-kern.css
  - leermiddelen/clubbaas-transfers.css
  - leermiddelen/clubbaas-transfers.js
  - leermiddelen/clubbaas-uitleg.css
  - leermiddelen/clubbaas-uitleg.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
---

## Decided
- Een leesvraag in de krant bewaart zelf in welke alinea het antwoord staat (lv.h). hintAlinea gebruikt die en zoekt bij oude vragen op hele getallen en woorden uit de vraag. zonderAntwoord geeft h niet door aan de leerling.
- leesVraagTekst (vanaf update 2.2) vraagt niet naar iets wat naast het stuk of in de kop staat, en krijgt het aantal clubs mee zodat er geen plek staat die niet bestaat.
- Speel hem nog 20 keer geeft een antwoord. Na een gelijkspel zegt het alleen iets over de ploegen; geluk staat al bij de kansen. "Meestal" alleen boven de helft.
- Kampioen, promotie en degradatie pas als T.eind waar is. De tabel van de leerling gebruikt korte woorden (ZNK), het digibord en voorlezen de lange (ZNU).
- Zo begin je (vanaf 2.1): weekdoel en oefenwedstrijd komen van de server (doelOoit, oefenOoit), de knop voor de munten blijft 21 dagen.
## Tried and ruled out
- Geluk of pech ook bij een gelijkspel noemen: sprak in 11 van de 35 gelijke spelen de regel over de kansen tegen.
- De alinea zoeken op het losse antwoord: 2 past ook in minuut 21 en in 3-2.
- Een aparte functie om de volgende vraag in beeld te schuiven: de service worker kwam boven 500 kB. Het zit nu in uitlegInBeeld(1).
## Watch out
- De naam cp-kamp hoort bij twee dingen: het kampioensvak en het woord in de stand.
- zoom in Grotere letters vergroot ook top: trek die af van max-height.
- De service worker haalt nu 499.933 van de 500.000 bytes op die de test toestaat. De volgende uitbreiding van clubbaas.js of clubbaas.css moet eerst iets naar een later deel verplaatsen.
