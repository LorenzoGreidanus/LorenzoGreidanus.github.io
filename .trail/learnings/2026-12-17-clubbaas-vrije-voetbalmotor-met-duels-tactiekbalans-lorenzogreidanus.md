---
title: "Clubbaas: vrije voetbalmotor met duels, tactiekbalans, moeheid, kaarten en spelhervattingen"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- Vervolg op de proef met de vrije stand van de voetbalmotor (inv.vrij). Niets live, niets gecommit; de server bepaalt nog steeds de uitslag.
- Erbij gebouwd in de vrije stand: duel verdediger tegen man met de bal (duelKans, mDuel), aanname onder druk, lijven tussen bal en doel die een schot moeilijker maken, moe worden per vijf minuten met dezelfde formule als de server (vrij.moeTot), wissels volgens het wisselbeleid (vrij.wissels, vrij.bank), overtreding met geel, tweede geel, rood en blessure, vrije trap, strafschop en hoekschop met kopduel.
- De keeper heeft een eigen gewicht (mKeep) los van de schutter (mSchot). Eindinstelling staat als standaard in de motor en in de scratchpad vrij/P4-eind.json.
- Tactiek in balans gebracht met twee factoren per keuze (VP.tkf.aan op de eigen scoringskans, VP.tkf.ver op die van de tegenstander), automatisch afgesteld met vrij/fit.js tot goals voor en tegen bij de server passen.
- Uitkomst met wedstrijden die niet voor het afstellen zijn gebruikt (motor tegen server, punten per wedstrijd): kwaliteit +5 1,68 tegen 1,63, +10 1,91 tegen 1,90, +20 2,42 tegen 2,26; keeper +10 1,46 tegen 1,48, verdedigers 1,51 tegen 1,47, middenvelders 1,60 tegen 1,54, aanvallers 1,59 tegen 1,49; fit 80 1,07 tegen 1,17.
- Node en Edge geven ook met wissels, kaarten en spelhervattingen acht keer dezelfde vingerafdruk.

## Tried and ruled out
- Duels alleen laten ontstaan na een balverlies: dan zijn er maar vijf per wedstrijd en bijna geen overtredingen. Een verdediger binnen vijf meter zoekt nu zelf het duel.
- Een enkele sterktefactor per tactiekkeuze: dan klopt de winstkans maar niet het karakter (verdedigend kreeg juist meer goals tegen). Daarom twee factoren.
- Gewichten voor kwaliteit van 1,5 tot 2,5: elke linie telde, maar het geheel was veel te sterk (+10 gaf 2,21). Rond 0,25 tot 1,3 past het.

## Watch out
- Tactiek klopt per losse keuze, niet in combinatie: alles hoog en snel geeft 2,01 punten per wedstrijd en alles laag en rustig 1,93, tegen 1,53 en 1,29 op de server. De factoren zijn per keuze afgesteld en tellen niet netjes op. Dit is het grootste open punt; het vraagt echte spelmechaniek (ruimte achter een hoge linie, moeheid die het veld opent) in plaats van factoren.
- De factoren voor de linie zijn groot (diep 1,98, hoog 0,56 op de verdediging): het veldspel van de motor bevoordeelt een hoge linie sterk en dat is alleen met cijfers gecompenseerd.
- Schoten blijven lager dan op de server (21 tegen 24), geel ook (2,1 tegen 3,6). Wissels hebben bij fitte ploegen in beide geen effect.
- De vrije stand is nog nooit in beeld bekeken: strafschop, hoekschop en vrije trap zijn alleen geteld, niet gefilmd.
- Safari en Firefox blijven ongetest.
