---
title: "Clubbaas: mooiere tenues met rug en kleedkamer-scherm (v487)"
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
- Clubbaas-tenues hebben diepte: zijschaduw (linearGradient), plooien en glans (radialGradient) binnen de clip van het shirt; broek met bies, sokken met sokband. tenueSvg kan de achterkant tekenen (opties.achter) met rugnaam en rugnummer (opties.rug), in drie nummerstijlen (NRSTIJLEN, nummerSvg). Aanvoerdersband (band, bandKleur) om de linkermouw.
- Club en tenue is een kleedkamer: links een groot voorbeeld (sticky op de computer, kleiner op de telefoon) met voor- en achterkant, rechts tabjes Kleuren, Patroon, Details, Rug, Logo, Club. De rug staat in club.rug (rugOk, naamfilter op de server).
- 20 kleuren zonder groen (merkboek). Nieuwe symbolen kosten 60 tot 100 munten; n: nummerstijl en a:band in uiterlijkPrijs.
- Het stadion in het clubhuis krijgt de kleuren van het thuisshirt (stadionSvg(n, club)).
## Tried and ruled out
- Een gewone groene kleur erbij: niet, het merkboek heeft geen groen.
## Watch out
- logoSvg heeft nu viewBox -1 -1 42 49 (ruimte voor de schaduw); de hoogte schaalt mee met de breedte.
- Proefplaat: scratchpad mooi-data.js en tenuekiek.js (file:// pagina, de worker serveert geen .impeccable).
