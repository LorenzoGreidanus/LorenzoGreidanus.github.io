---
title: "Clubbaas v704: de stand afspelen opnieuw, plekken uit de punten en rustig tempo"
author: LorenzoGreidanus
date: 2026-12-14
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- De stand afspelen (speelVerloop in leermiddelen/clubbaas-later.js) bepaalt de plek per ronde opnieuw uit de punten van de clubs die nu in de divisie staan: eerst punten, dan de bewaarde plek van de server (doelsaldo), dan de vorige ronde. De laatste ronde volgt precies de volgorde van de echte stand (l.clubs).
- Tempo: een stap duurt 17000 / aantal rondes ms, tussen 650 en 1300; het schuiven 60% daarvan (CSS-variabele --schuif op het venster). Zo staat alles stil voor de volgende ronde.
- Balk per club in de clubkleur (breedte = punten / hoogste eindstand), punten tellen op met requestAnimationFrame, pijltjes op en neer, voortgangsbalk, knoppen Pauze/Verder, Opnieuw, Sluiten.
- Een directe stand (begin, minder beweging) zet tijdelijk de klasse cb-racedirect zodat er niets schuift.

## Tried and ruled out
- v703: de bewaarde plekken (verloop.namen) direct gebruiken en elke 450 ms een ronde met 700 ms schuiven. Rijen lagen over elkaar en een club zonder plek in een vroege ronde bleef op zijn beginplek over een ander heen liggen. De gebruiker noemde het slecht en buggy.

## Watch out
- Tijdens het schuiven kruisen clubs die elkaar passeren even; meet overlap alleen als de film stilstaat (scratchpad voetbal/race3.js meet de kleinste afstand tussen rijen).
- Een club die halverwege instapte telt in de rondes ervoor als 0 punten; niet getest met de echte liga.
