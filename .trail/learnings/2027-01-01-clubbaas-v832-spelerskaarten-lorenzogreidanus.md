---
title: "Clubbaas v832: de spelerskaart als verzamelkaart"
author: LorenzoGreidanus
date: 2027-01-01
branch: live-branch-o2ml17
touches:
  - leermiddelen/clubbaas-spelkaart.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-transfers.js
  - server/clubbaas.js
  - server/test-clubbaas-spelkaart.mjs
---

## Decided
- Opent met update 2.2 (12 januari). clubbaas-spelkaart.js laadt bij de eerste tik op een speler; lukt dat niet binnen vier tellen, dan komt de gewone kaart.
- Soorten: brons, zilver vanaf 60, goud vanaf 70, ster vanaf 80. Eigen kaart voor talent, legende en Elftal van het jaar (die laatste pas na de onthulling).
- Tot 1 maart staat op de kaart wat het spel bijhoudt (duels, goals, assists, cijfer). Vanaf update 2.3 staan er zes eigen waardes op, want dan speelt de motor (versie 11) ermee.
- De waardes komen uit C.eigen(naam, linie, kwaliteit): berekend uit de naam, dus niets op te slaan en overal gelijk. Met de gewichten per linie is het gemiddelde precies de kwaliteit. De gewichten volgen uit metingen: hoeveel een waarde in de motor oplevert.
- De motor gebruikt hoeveel beter of slechter een speler is dan normaal op zijn plek (f), niet het getal op de kaart. Daardoor blijft de balans van opstellingen en plannen staan.
- Eigen vorm en kleuren, geen ontwerp van een bestaand spel nagemaakt.

## Watch out
- C.eigen en de e-getallen in V11 niet meer wijzigen zodra er in seizoen 2 gespeeld is: de herhaling rekent de wedstrijd opnieuw uit.
- Vol gas was in versie 11 nauwelijks sterker dan In balans, terwijl de uitleg dat belooft. De regel 'aanvallend tegen een gewone linie' (1,05) maakt de uitleg weer waar. Nieuwe regels staan op drie plekken in dezelfde volgorde: TEGEN8 (motor), TEGEN (data) en REGEL (uitleg).
