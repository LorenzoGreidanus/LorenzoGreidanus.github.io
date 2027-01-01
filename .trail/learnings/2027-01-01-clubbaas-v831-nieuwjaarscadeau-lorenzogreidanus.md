---
title: "Clubbaas v831: een nieuwjaarscadeau van 4 tot en met 8 januari"
author: LorenzoGreidanus
date: 2027-01-01
touches:
  - server/clubbaas.js
  - leermiddelen/clubbaas.js
  - leermiddelen/clubbaas-nieuwjaar.js
---

## Decided
- Het cadeau staat in KERSTCADEAUS op 2027-01-04, met `tot` (het blijft de hele eerste schoolweek liggen), 200 munten en een speler naar keuze plus 2. Een keer per club.
- De teksten van het venster (hand, kop, zin, slot) komen van de server. Een volgend cadeau heeft dus alleen een regel in KERSTCADEAUS nodig.
- De Lentebekertest vergelijkt met oude code tot 5 januari: --zonderwed slaat dit ene cadeau over.
- Het beeld (stadion in de nacht, aftellen, vuurwerk) staat in clubbaas-nieuwjaar.js en laadt alleen als de server `nj` meegeeft. Het luistert naar de klassen kies, uit en open van het gewone venster. Laadt het niet, dan blijft de gewone doos werken. Na 8 januari mag het bestand weg, samen met de regel in toonCadeau.
- Het cadeau zelf is een eigen klein WebGL-model in datzelfde bestand (model()), los van clubbaas-3d.js en het toneel: die zijn samen veel groter dan nodig voor een doos. Zonder WebGL of bij een fout blijft de doos van css staan.
