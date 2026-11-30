---
title: "Clubbaas: herhaling met stadion, balboog, vieren en vertraagde goal (v490)"
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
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
- De herhaling in Clubbaas (startSpeler in leermiddelen/clubbaas.js) zit in een stadion (.cb-stadion) met publiek in de kleuren van de thuisclub; --rij groeit met het stadionniveau. De bal heeft een boog (langs() geeft p.h), een schaduw en een spoor; een naamkaartje boven de schutter; vonken en springend publiek bij een goal (een keer per goal via st.gevierd).
- Na elke goal een seg "herhaal" (3,4 s) die het laatste stuk van de kans vertraagd nog eens speelt; het verslag slaat herhaal over, de cijfers tellen alleen soort kans.
- De tijdlijn toont goals, kaarten (mk-geel, mk-rood) en kansen (mk-kans).
## Tried and ruled out
- Klassenamen kaart en kans voor de tijdlijnstreepjes: de site heeft een algemene .kaart-stijl, de streepjes werden grote blokken.
- margin:0 auto op het staande stadion zonder breedte: in de flexkolom kromp het veld op de telefoon tot nul; nu width:100%.
## Watch out
- Een hele wedstrijd als video: scratchpad simvideo.js (beeld voor beeld via window.CBWED.t) en ffmpeg uit de WinGet-map.
