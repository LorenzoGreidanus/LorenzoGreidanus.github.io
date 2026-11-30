---
title: "Clubbaas formaties, tactiek, divisienieuws en scout (v493)"
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Formaties in rijen (FORMRIJEN, met FORMUITLEG): 4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 3-4-3, 5-3-2, 4-1-4-1, 4-3-2-1, 5-4-1. plekken() bouwt de plekken uit de rijen; FORMATIES blijft de telling per linie.
- TACTIEK heeft acht keuzes: stijl, druk, via, linie, tempo, breedte, planB, wissels; C.tactiek vult ontbrekende met standaardwaarden.
- De motor (server/clubbaas.js): tegenTactiek(a, d) geeft steen-papier-schaar (lange bal en vleugels tegen een hoge linie, counteren tegen hoge druk, vleugels tegen smal, midden tegen breed). Plan B op minuut 60, WISSELBELEID per keuze. Specialisten in club.specialisten (aanvoerder, strafschop, spelhervatting), weektraining club.focus { w, f }, uittactiek club.tactiekUit. Spelhervattingen (kans 0,022 per minuut) en strafschoppen in de wedstrijd (0,0032) als momenten met sh: vrij, hoek of pen. Vermoeidheid uit sim.moeKost (druk, tempo, linie).
- De stand geeft bij tegen alleen de formatie en de laatste wedstrijd (tegen.laatste), nooit de tactiek. De tactiek komt alleen via de scout: /scout (50 munten, gratis voor dezelfde wedstrijd, opgeslagen als tm.scoutRapport met sleutel C.volgendeWedstrijd). Niveau L toont min(7, 2+L) van 8 onderdelen, trefkans klem(0,62+0,07L min 0,2 bij geheim, 0,4 tot 0,92). tegenTip gebruikt alleen het rapport.
- Divisienieuws in de liga: nieuws(div, soort, tekst) bewaart nws:<div> (laatste 40); topscorers in sc:<div> per seizoen. spelen schrijft grote zeges, verrassingen, hattricks, rode kaarten en een nieuwe koploper; transfers, legendes en de bekerwinnaar ook.
- Tactiekkaart in tabjes (opstTab: spel, verdedigen, wedstrijd, spec, training) met een samenvattingsregel.
## Tried and ruled out
- Spelhervattingen 0,028 en strafschoppen 0,0055 per minuut: 3,6 goals en 0,6 strafschoppen per wedstrijd, te veel.
## Watch out
- Nieuws en topscorers staan in de linkerkolom van de stand; het programma toont alleen de laatste 3 gespeelde rondes (programmaAlles).
- De vermoeidheid van tempo en linie is nog niet met een simulatie over veel wedstrijden afgesteld.
- besteElf vult per plek gulzig; bij een nieuwe formatie kan een speler in een andere linie belanden. De knop Beste elf kiezen helpt.
