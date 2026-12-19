---
title: "Clubbaas v758: motorversie 6 wacht met aftrappen, keeperstenue van de club, bal en keeper zonder sprongen"
author: LorenzoGreidanus
date: 2026-12-19
branch: Live-branch
touches:
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-speler.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Motorversie 6 (CBMOTOR.VERSIE 6, OUDSTE 4; N6 = (vrij.v || 4) >= 6). aftrap(k, op) wacht tot geen veldspeler meer voorbij de middenlijn staat (diepte > L/2 + 0,6), hooguit 5 seconden extra, en zet de loopsnelheid naar de aftrapplek op 1,35. Na de rust en voor de verlenging staat iedereen meteen goed (aftrapVorm met snap). Van goal tot aftrap gemiddeld 4,4 s.
- Keeperstenue: uiterlijk(tm) en kopVan sturen keeK1, keeK2, keePat mee. De speler kiest per keeper het eerste tenue dat genoeg afwijkt (kleurAfstand > 0,2) van beide veldtenues en van de andere keeper: eigen, geel, groen, oranje.
- Bal in de vrije stand: MO.sprong is een lijst van tellen waar de motor de bal in een keer verplaatst (BF bit 1, afstand 4 tot 45). In beeld vliegt de bal van de plek waar hij stil kwam te liggen naar de nieuwe plek.
- Het net: st.netU loopt in een paar beelden naar 1; maat, hoogte en plek van de bal volgen dat.
- Keeper: de kant van de duik bij een goal wordt een keer gekozen (mom.mZij). Na vangen, tikken of een voetredding duikt hij niet nog een keer.

## Tried and ruled out
- De sprong op het einde van een kansstuk met een goal oplossen: dat is de overgang naar de herhaling (st.snap) en hoort zo.
- De aftrap in versie 5 laten wachten: dat verschuift alles erna, dus opgeslagen wedstrijden zouden anders naspelen. Daarom een nieuwe versie.

## Watch out
- Meten per beeld: scratchpad vrij/soepel.js zet CBWED.t in stappen van 1/30 s en legt bal en keeper vast; soepel-lees.js zoekt sprongen. Het stuk loopt 1 s door in het volgende stuk, dus een sprong op duur + 0,02 s is de overgang.
- Headless Edge op 9222 en de lokale worker draaien niet vanzelf na een herstart van de sessie.
- Een tweede geluid: gelijk.js vergelijkt versie 4 met motor-v4.js, gelijk5.js versie 5 met motor-v5.js. Draai beide na elke wijziging aan de motor.
- Oude wedstrijden hebben geen keeK1: thuis geel, uit groen.
