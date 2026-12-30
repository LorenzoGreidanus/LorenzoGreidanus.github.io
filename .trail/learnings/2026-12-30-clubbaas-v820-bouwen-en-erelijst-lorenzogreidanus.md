---
title: "Clubbaas v820: Bouwen op een scherm, bouwen vanuit 3D en een opgeruimde erelijst"
author: LorenzoGreidanus
date: 2026-12-30
touches:
  - leermiddelen/clubbaas-bouwen.js
  - leermiddelen/clubbaas-bouwen.css
  - leermiddelen/clubbaas-drie.js
  - leermiddelen/clubbaas-terrein.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.js
  - leermiddelen/clubbaas.css
---

## Decided
- Bouwen en de erelijst wisselen op 2.3 (1 maart). Daarvoor blijven de schermen van 2.2 staan. Het naamvak bij een nieuwe club is meteen gerepareerd.
- clubbaas-bouwen.js maakt zelf geen prijzen: het haalt knoppen, tijden en tekeningen uit de kaarten van clubbaas.js (K.bouwDelen).
- Laadt het bestand niet, dan tekent tekenTraining('oud') het scherm van 2.2, en opent het 3D-terrein zonder bouwknop.
- Bijna gehaald rekent alleen met gegevens die de client al heeft. Reeksen en records wachten op spoiler().
## Watch out
- De service worker zit op 499 kB van de 500. Nieuwe code hoort in een los bestand. Voor deze versie zijn ongebruikte regels uit clubbaas.css gehaald.
- Verander je een klassenaam in stadionKaart, medischKaart, academieKaart of trainBouw, kijk dan ook in clubbaas-bouwen.js.
