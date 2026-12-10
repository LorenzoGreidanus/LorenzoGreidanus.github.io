---
title: "Clubbaas: loting Kerstbeker met muziek op de slagen, spots en finale (v645)"
author: LorenzoGreidanus
date: 2026-12-10
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - leermiddelen/geluid.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- De loting van de Kerstbeker op het bord begint met een overgang (lotAfOver in leermiddelen/clubbaas.js): licht uit, twee spots, de beker zweeft naar het titelscherm. De stappen staan als tijden in MUZ (licht, spot1, spot2, weg, koor) en volgen de afspeeltijd van de opname kerst-hymne.mp3; zonder opname loopt dezelfde reeks op performance.now en klinkt de eigen hymne uit geluid.js (kerst-hymne).
- De muziek is een opname die de gebruiker met Gemini maakte, in tweeen geknipt met ffmpeg: kerst-hymne.mp3 (begin, fadet uit waar de muziek inzakt) en kerst-finale.mp3. De finale start in de rondgang langs de poules als er nog vier poules te gaan zijn; de klap op MUZ.klap (8 s) valt op "De poules zijn compleet!", het slot wacht er hooguit 2,5 s op.
- Het aftelscherm heeft een knop Geluid aanzetten: zonder klik laat de browser geen geluid toe.
- /bord stuurt straks.alle mee (alle clubs van alle divisies) rond de Kerstbeker; de logoband gebruikt die.
- VAR in de herhaling is alleen beeld (clubbaas-speler.js, x.var), de uitslag verandert niet.

## Tried and ruled out
- Een koor met losse tonen in code als hoofdmuziek: de gebruiker vond het robotisch, ook na een tweede versie met klinkerfilters en galm. Het blijft alleen als reserve.
- De hele opname in een keer afspelen: de finale valt dan midden in pot 1 en is op voor het einde.
- De spots en het donkere vlak aan #cbLotAf hangen: geeft schuifbalken; ze horen in .cb-intro (overflow hidden) en html krijgt cb-lot-open.

## Watch out
- Wie de muziek vervangt moet de slagen opnieuw meten (ffmpeg naar raw, luidheid per 20 ms) en MUZ aanpassen.
- Headless Edge speelt een Audio-element niet af zonder klik: tests lopen dus altijd op de reserveklok.
- Video opnemen beeld voor beeld: Emulation.setVirtualTimePolicy met een budget per beeld. CSS-animaties lopen dan op de echte klok; per beeld alle document.getAnimations() pauzeren en currentTime zelf zetten (scratchpad cb10/film2.js). Losse geluiden loggen en achteraf mengen (klank.js, meng.js).
