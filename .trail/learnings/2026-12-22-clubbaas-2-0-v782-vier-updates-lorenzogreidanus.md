---
title: "Clubbaas 2.0 (v782): vier updates gebouwd, met datumschakelaar en openbare roadmap"
author: LorenzoGreidanus
date: 2026-12-22
branch: Live-branch
cost: { minutes: 79, tokens: 1148960 }
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - package.json
  - server/clubbaas.js
---

## Decided
- De gebruiker wilde alles in een keer gebouwd, met een schema dat iedereen kan zien. C.UPDATES in clubbaas-data.js is de bron: C.updateAan(id) op server en pagina, clubbaas-updates.html is de openbare roadmap, beheer (Regelen) kan een update aan, uit of verzetten (lg.inst.updates). 2.0 heeft geen schakelaar.
- 2.0: open vraag met uitleg (nog), /weetniet (3 op rij, 3 s, reeks breekt), gespreid herhalen via tm.misS (2 en 7 dagen), Wat nu? klaar bij 150 munten, herhaling schrijft alleen wat verandert (zetS, zetK), atlas in de intro een keer per beeld, krantstappen via probeer(), rondeMist en pushBeheer, dagtotalen gebruik:<dag> zonder namen.
- 2.1: clubbaas-3d.js (eigen WebGL, geen bibliotheek), alleen bij de goalherhaling en in een venster. 2.2: huisRustig, scherm Training heet Bouwen, clubbaas-uitleg.js, clubbaas-nogeens.js (worker), server/clubbaas-erelijst.js telt uit alle wed:-records. 2.3: jeugddag en motor v11 (CBMOTOR.NIEUWST), pas vanaf seizoen 2 (motorVersie()).
- npm test draait alles zonder server; de seizoentest speelt een heel seizoen met de echte wekker.

## Tried and ruled out
- Vertrokken spelers apart bewaren: niet nodig, alle wedstrijden blijven bewaard.
- De oefenwedstrijd met rust en het gezamenlijke weekdoel: door de gebruiker geschrapt.

## Watch out
- Een huurspeler van wie de huur voorbij is, stond nog in de momentopname van een club die niet inlogde: huurVoorbij en snapVan. Momentopnamen van voor v782 hebben geen ht.
- Alleen een antwoord van de liga met updates erin zet de schakelaar in een clubobject; /uitslag en /stand geven hem mee.
- Alles wat clubbaas-later.js wijzigt vraagt een nieuwe LATER_V; npm test controleert dat.
- Goals in 3D zijn niet gemeten op een schoollaptop of iPhone. Doe dat voor 8 januari, of zet 2.1 uit in beheer.
- MOTOR_MAX is 48: bij Cloudflare kost een wedstrijd ongeveer 0,4 seconde en de grens is 30 seconden.
