---
title: "Clubbaas v797: reservelijst met namen en spelerskaart zonder naamgenoot"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - server/clubbaas.js
  - server/index.js
  - server/test-alles.mjs
  - sw.js
  - server/clubbaas-namen.js
  - server/test-clubbaas-namen.mjs
---

## Decided
- De reservelijst staat in de server en wordt pas gebruikt als alle gewone namen in de linie op zijn.
- Bij twijfel wist het herstel niets: een te volle kaart is minder erg dan een kwijtgeraakte.
- Of een speler hier begon, volgt uit zijn start-id (hash van het club-id), of bij een talent uit naam en positie.
- Een naam vrijgeven gaat altijd via naamVrij, een naam toewijzen aan een club via naamNaar.

## Tried and ruled out
- "Nooit gekocht" afleiden uit het ontbreken van betaald: die prijs verdween na een huur, en een speler van de markt houdt het id van de verkoper.
- Elke club zonder huurmerk weghalen bij een naamgenoot: huur van voor v779 heeft dat merk niet.
- Alleen naar momentopnamen kijken: na eerder terugsturen waren die oud.

## Watch out
- De liga leest voor het vrijgeven van een naam hoogstens een keer per minuut alle momentopnamen (namenBij).
- Een dubbele kaart die niet zeker is, blijft te vol staan. Dat is bewust.
- Een nieuwe marktspeler met een vrijgekomen naam krijgt nog de duels van wie eerder zo heette.
- Voeg namen alleen achteraan toe in clubbaas-namen.js.
