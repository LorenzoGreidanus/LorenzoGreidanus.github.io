---
title: "Clubbaas v760: motorversie 8 met tactiek die telt, regels sterk tegen in de motor en meters uit metingen"
author: LorenzoGreidanus
date: 2026-12-19
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Motorversie 8 (CBMOTOR.VERSIE 8, OUDSTE 4, vlag N8). Alles zit achter vrij.v >= 8; gelijk.js, gelijk5.js, gelijk6.js en gelijk7.js geven 0 afwijkingen voor versie 4 tot en met 7.
- T8 in de motor: per tactiekkeuze een bijstelling op de eigen kansen (aan) en op die van de tegenstander (ver), bovenop VP.tkf. Het product per ploeg is begrensd (T8.klem: aan 0,6 tot 1,15, ver 0,8 tot 1,45) zodat alles op verdedigen of alles op aanvallen steeds minder oplevert.
- TEGEN8 in de motor: de regels sterk tegen uit C.TEGEN tellen nu echt, met schaal 1,8 en een grens van 0,84 tot 1,25 op het totaal. Gemeten samenspel 7 tot 19 procent meer verwachte goals; midden tegen een diepe linie blijft klein. Nieuwe regel: rustig tempo tegen hoge druk (1,1), ook in C.TEGEN.
- V8 = { diepMax 0,5, counter 0,12 }: minder ballen achter een hoge linie; daarvoor won Bus parkeren met 1,83 punt per wedstrijd van Vol gas.
- Snel tempo kost meer kracht: MOETEMPO in de motor (snel 1,35 in plaats van 1,15), tijdens de wedstrijd en in moeKost van speelMotor. C.TKF.moeTempo blijft staan voor oude wedstrijden en de oude berekening.
- Gemeten met versie 8 (500 tot 600 per rij, gelijke ploegen, 4-3-3, ruis 0,05): losse keuzes 1,23 tot 1,52 punt per wedstrijd tegen een ploeg in balans (1,41); hoge druk blijft de sterkste losse keuze (1,52) en betaalt met fitheid 71 en 1,7 keer zoveel kaarten. Plannen: Counteren tegen Vol gas 1,51, Vol gas tegen In balans ongeveer 1,55, Vol gas tegen Balbezit ongeveer 1,47, de rest 1,25 tot 1,45.
- Balbezit is nu gebalanceerd, midden, rustig, normale breedte en een gewone linie (was hoge linie en smal): met een hoge linie verloor het 0,9 tegen 1,8 van Vol gas.
- De meters (C.tactiekMeters) lezen C.TKM: gemeten verhoudingen per keuze uit de motor. De teksten bij de keuzes en de plannen zijn daarop herschreven.
- Waarom deze uitslag: bij sim.motor.v >= 8 staan de regels tactiek tegen tactiek er weer, zonder procenten.

## Tried and ruled out
- Alleen een factor op de scoringskans (tkF) om verdedigend en diep minder kansen te laten geven: een factor 0,84 gaf maar 6 procent minder verwachte goals. Spelhervattingen en de bal in de diepte lopen niet via tkF, en het veldspel bepaalt het aantal schoten.
- De regels sterk tegen op ware grootte (1,06 tot 1,12): effect 2 tot 6 procent, niet van ruis te onderscheiden. Daarom schaal 1,8.
- Zonder grens op het stapelen: Bus parkeren en Counteren wonnen met 1,6 tot 2,1 van Vol gas.
- Balbezit met een hoge linie houden en alleen de regel rustig tegen hoge druk toevoegen: bleef 1,05 tegen Vol gas.

## Watch out
- De motor geeft per schot een kans; meer of minder schoten komt uit het veldspel (een diepe linie krijgt 16 schoten tegen in plaats van 11, maar van ver). Lees verwachte goals, niet schoten.
- Bij hoge druk scoort de tegenstander steeds minder dan zijn verwachte goals (1,36 tegen 1,45); oorzaak niet uitgezocht.
- Meten: scratchpad onderzoek/tktaken2.js, tkw.js <deel> <aantal> met TKU=<map>, tklees.js <map>, rond.sh <map>; omgevingsvariabelen T8X, V8X, TEGENX, MT8X overschrijven de instelling. motor-v8.js staat klaar voor de volgende vergelijking.
- Alleen gemeten met 4-3-3 en gelijke ploegen. Het effect over een heel seizoen (fitheid na snel tempo of hoge druk) is niet gesimuleerd.
