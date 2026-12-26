---
title: "Clubbaas v807: extra rondes voor een kleine divisie"
author: LorenzoGreidanus
date: 2026-12-26
touches:
  - leermiddelen/clubbaas-competitie.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/test-clubbaas-seizoen.mjs
  - sw.js
---

## Decided
- Een kleine divisie speelt extra rondes (vulAan in server/clubbaas.js), zolang er nog een hele ronde langs alle tegenstanders past voor de grootste divisie klaar is. Met 16, 16 en 4 clubs speelt divisie 3 nu 28 van de 30 rondes in plaats van 14.
- Een extra wedstrijd heeft een derde waarde in d.rest ([thuis, uit, 1]) en d.ex telt de extra halve programma's. Groeit de divisie, dan vervallen er alleen zoveel extra wedstrijden als nodig is om op tijd klaar te zijn.
- De extra wedstrijden staan achteraan: de eerstvolgende ronde, die leerlingen al kunnen scouten, blijft gelijk.
- lg.vul1: een keer bij het laden na de release, niet tijdens een speelmoment. Daarna gaat het vanzelf bij werkRondes.

## Tried and ruled out
- Een half programma toevoegen dat niet helemaal past: dan speelt niet elke club even vaak.

- Bij groei alle extra wedstrijden weghalen en opnieuw rekenen: de nieuwe club heeft een lang programma, dus er leek geen ruimte meer en de andere clubs waren bijna alle rondes vrij.

## Watch out
- Bij een oneven aantal extra's speelt een club soms een keer vaker thuis dan uit.
- Aan het begin van een seizoen komt er geen bericht in het nieuws, omdat clubs dan nog instappen.
- test-clubbaas-seizoen.mjs met --tot=2027-03-01 en 29 clubs meldt een ander verloop in divisie 3. Dat deed de vorige versie ook: er is dan nog geen ronde van seizoen 2 gespeeld.
