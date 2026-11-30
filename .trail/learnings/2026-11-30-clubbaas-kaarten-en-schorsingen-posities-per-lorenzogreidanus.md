---
title: "Clubbaas: kaarten en schorsingen, posities per linie, beker om de week (v488)"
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
- Kaarten in speelWedstrijd: per minuut per ploeg een kans op een kaart (R.kaartKans naar het druk zetten), verdedigers en middenvelders het vaakst, wie al geel heeft x0,3. Direct rood R.directRood 0,02; twee keer geel is rood. Rood: speler.weg, telt niet meer mee, controle en verdedigen x(1 - 0,07 per rode kaart). sim.kaarten per ploeg { id: { geel, rood } }. Gemeten: 3,6 geel en 0,2 rood per wedstrijd.
- Schorsing alleen in de competitie: rood of drie keer geel (R.geelSchorsing) is een wedstrijd niet meedoen (speler.geschorst). speelElf() in server/clubbaas.js vervangt een geschorste basisspeler door de best passende; na een competitieronde zonder hem telt de schorsing af. Gele kaarten tellen per seizoen.
- Posities weer per linie op verzoek van de gebruiker: pasBij kijkt alleen naar de linie (1 / 0,8 / 0,3 keeper). De rollen blijven alleen voor de namenlijsten; de pagina toont KEE/VER/MID/AAN.
- Klassenbeker om de week op vrijdag 12.00, vanaf 11 december 2026 (BEKERSTART, bekerWeek, bekerNetGeweest).
## Tried and ruled out
- Direct rood 5% en geen voorzichtigheid na geel: bijna een halve rode kaart per wedstrijd, veel te veel.
- Precieze posities (LA, CV, VM, ...) met buurposities: de gebruiker vond dat te precies.
## Watch out
- window.CBWED.segs bestaat voor tests (een herhaling beeld voor beeld opnemen: scratchpad simvideo.js en ffmpeg).
- 25 december is een bekerdag; vakanties slaat de server niet over.
