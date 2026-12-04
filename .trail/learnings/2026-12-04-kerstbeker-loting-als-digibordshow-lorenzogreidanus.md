---
title: Kerstbeker-loting als digibordshow
author: LorenzoGreidanus
date: 2026-12-04
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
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
- Kerstbeker-loting (startLoting in leermiddelen/clubbaas.js) is een show voor het digibord: sneeuwlaag, lichtbundel en podium onder de spot, per pot eerst een voorstelling met alle clubs (2,6 s), bal in een boog met stuiter, even wiebelen, openen met een gouden knal, de doelpoule licht geel op (class doel), slotscherm met beker en poules die een voor een glanzen.
- Geluid via GELUID (ronde, klik, plop, munt, gewonnen) met een eigen knop Geluid in de lotingkop; klank() doet niets als GELUID ontbreekt of uit staat.
- kerstOverzicht geeft bij elke club ook div mee; de kaart toont "divisie N".

## Tried and ruled out
- Een algemene regel .cb-lot>*:not(.cb-lot-sneeuw){position:relative} om alles boven de sneeuw te leggen: die overschreef position:fixed van .cb-lot-kaart, waardoor de vliegende kaart in het grid belandde en de indeling versprong. Alleen .cb-lot-kop, .cb-lot-podium en .cb-lot-regel krijgen z-index 1.

## Watch out
- Testen met scratchpad lotkiek.js (neploting via fetch-omleiding op /bord) en lotfilm.js (screencast naar mp4). De knop 2x zet lot.snel op 3.
- prefers-reduced-motion zet sneeuw, wiebel en boog uit.
