---
title: "Clubbaas v751: samenvatting met uitsnedes, kaarten, wissels, rustbord en doelpuntenmakers"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- De samenvatting (kiesSamen in clubbaas-speler.js) knipt nu uitsnedes uit stukken: `fS0`, `fS1` en `holdS` op een stuk, en in teken() wordt de voortgang daarop omgerekend. Alles speelt op gewone snelheid; `duurS` is de lengte van de uitsnede plus het stilstaande slot.
- Een kans begint 1,2 s voor het schot (schot op f 0,6) en houdt het laatste beeld 0,45 s vast. Een goal zonder herhaling houdt 1,5 s vast, met de nieuwe stand groot via `.cb-sting.stand`.
- Keuze: grote kansen, bijzondere schoten en de slotfase van een krappe wedstrijd gaan voor; de beslissende of mooiste goal krijgt altijd zijn herhaling; bij vijf goals of meer hooguit vier andere kansen.
- Kaarten en wissels: zonder motor zijn het eigen stukken, met de motor merkjes (rust0 met mom) en wordt het stuk ervoor en erna als uitsnede genomen, met `samNoot` voor het kaartje en het naamlabel. Hooguit vier gele kaarten en drie wissels.
- Het rustbord staat twee seconden in de samenvatting; het eindbord toont de doelpuntenmakers (makersHtml), ook in de gewone herhaling.

## Tried and ruled out
- Een stuk korter maken door alleen `duurS` te verlagen: dan speelt het hele stuk versneld af. Gebruik de uitsnede.
- De kreet van de motor laten staan naast het kaartje van een kaart of wissel: ze vallen over elkaar heen.

## Watch out
- Het uitjuichen is een stilstaand beeld; alleen confetti en stand bewegen.
- De grens is 64 s voor kansen en 74 s met kaarten en wissels; een oude wedstrijd zonder motor komt op ongeveer 79 s.
- "Alle wedstrijden" op het digibord gebruikt de samenvatting en groeit dus mee.
