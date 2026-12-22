---
title: "Clubbaas 2.0: onderzoek, metingen en plan (niets gebouwd)"
author: LorenzoGreidanus
date: 2026-12-22
branch: Live-branch
cost: { minutes: 16, tokens: 146736 }
touches:
  - leermiddelen/teambaas-data.js
  - leermiddelen/teambaas.html
  - leermiddelen/teambaas.js
  - server/teambaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Het plan staat in PLAN-clubbaas-2.0.md (niet gecommit): negen kleine releases tot 1 maart, geen grote verbouwing. Wacht op akkoord van de gebruiker.
- Gemeten met testclub p2: clubhuis 1,8 s bij een 4x vertraagde processor. Herhaling 72 beelden per seconde bij 4x en 39 bij 6x; per 4 s kost de opmaak (style recalc) 1,9 tot 2,1 s, script 0,3 s en layout 0,06 s. De winst zit dus in minder opmaakwijzigingen per beeld, niet in getBoundingClientRect.
- Motor v10 is geloofwaardig (2,8 goals, 28% gelijk, xG klopt); zwak zijn goals van middenvelders (9%) en de uitleg aan leerlingen.
- De echte serverklasse draait in gewone Node met nagebootste opslag: een seizoen met seizoenswissel in ongeveer twee minuten.

## Tried and ruled out
- three.js: de intro heeft al een eigen WebGL-tekenaar (clubbaas-intro.js) met zeven stadionniveaus; die hergebruiken.
- Bestandsnamen met hash, minify, opsplitsen van clubbaas.js, programma per club opslaan: te weinig winst voor het risico.
- Verdeling van een release over een percentage van de leerlingen: er is maar een liga-object.

## Watch out
- "poule undefined" komt voor bij meer dan 16 poules en staat ook in het clubhuis en bij vorige wedstrijden.
- De tekst bij het plan Balbezit klopt niet met de motor (ongeveer 1,1 punt tegen Vol gas).
- De beeldsnelheid is gemeten op een computer met een snelle videokaart; op een schoollaptop is niets gemeten.
