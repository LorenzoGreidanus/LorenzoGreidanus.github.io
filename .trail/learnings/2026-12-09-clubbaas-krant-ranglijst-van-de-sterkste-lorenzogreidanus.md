---
title: "Clubbaas-krant: ranglijst van de sterkste elftallen (v614)"
author: LorenzoGreidanus
date: 2026-12-09
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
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
De krant heeft een ranglijst van de sterkste elftallen per divisie (krantSterkte in server/clubbaas.js, eenmalig per divisie via d.krantSterkte, aangeroepen naast krantPlaatjes). Het is een artikel van soort grafiek met grafiek.type "sterkte"; de client tekent het in grafiekBeeld. Sterkte is het gemiddelde van de basiself (speelElf), een decimaal. De liga vraagt elke club eerst om een verse stand via de interne clubroute /snapnu en bewaart die ook als snap.

## Tried and ruled out
Alleen de bewaarde snap van de liga gebruiken: die loopt achter als een club sinds de laatste melding kocht of trainde, dus het gemiddelde klopte dan niet met wat de club bij zijn opstelling ziet.

## Watch out
De balken beginnen niet bij nul (anders lijken alle clubs even sterk). Een geblesseerde of geschorste basisspeler telt als zijn vervanger. Een grafiekartikel staat niet tussen de gewone artikelen op de voorpagina maar in de vaste tegel en in de rubriek Grafiek van de week: zoek in een test dus niet op .kr-art h3. /snapnu staat niet in de buitenste router en is zo alleen voor de liga bereikbaar. Opnieuw laten schrijven kan alleen door de vlag d.krantSterkte te wissen.
