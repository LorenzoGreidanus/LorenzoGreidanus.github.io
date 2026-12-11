---
title: "Clubbaas: de intro van de Kerstbeker vloeiender en een gevel met diepte (v653)"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas-intro.js
  - sw.js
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
De intro van de Kerstbeker (leermiddelen/clubbaas-intro.js) loopt vloeiender. Spelers, de camera in een fragment en de duik gebruiken vloei(): een lijn die ook in de tijd vloeiend is. recht() liet iedereen bij elke sleutel stilvallen. Elk doelpunt valt op de tweede tel van het fragment: tempo(raak) rekent de kloktijd om naar de tijd in het fragment, met een snellere aanloop en 0,4 keer snelheid rond het doelpunt. De camera loopt op de klok, niet op de vertraagde tijd. Het beeld loopt op een eigen klok die de muziek zacht volgt; bij meer dan 0,2 s verschil springt hij gelijk.
De gevel heeft diepte: steunberen op elke naad, een luifel, een omloop, een dakrand die uitsteekt, vier poorten en schijnsel op het plein (schijn(): een optelvlak dat uitdooft).

## Tried and ruled out
De bal ook met vloei(): een schot hoort een knik in de snelheid te hebben; de bal blijft op langs().
De eerste seconden van een lang fragment overslaan om het doelpunt op de tel te krijgen: dan mis je de pass. De aanloop loopt sneller.

## Watch out
Wie een fragment toevoegt: raak is de tijd in het fragment waarop de bal in het doel ligt; op het scherm is dat altijd 2 s na de wissel. Paden lopen na het doelpunt ongeveer 0,8 s door, bij een late raak is dat voorbij 3 s en blijft de speler op zijn laatste sleutel staan.
MAXB is 48: spelers, schaduwen, bal en vier staartbeelden moeten daarin passen.
Opnemen: scratchpad intro/film.js met proef-clubs.html; dat zegt niets over haperen op een echte laptop.
