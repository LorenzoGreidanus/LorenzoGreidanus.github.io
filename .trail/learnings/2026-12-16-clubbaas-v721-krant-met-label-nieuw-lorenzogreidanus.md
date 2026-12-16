---
title: "Clubbaas v721: krant met label nieuw en het nieuwste nieuws voorop"
author: LorenzoGreidanus
date: 2026-12-16
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Krant (v721): een artikel is nieuw als a.t na je vorige bezoek ligt. Dat moment (krantVorig in clubbaas.js, K.krantVorig) wordt gelezen uit cb-krant-t als je de krant binnenkomt vanaf een ander scherm, voordat cb-krant-t op nu wordt gezet; het blijft staan zolang je in de krant blijft.
- Alleen echte artikelen (met a.id), niet live, niet pollLive/voorspelLive, niet in het archief, niet bij een allereerste bezoek.
- Voorpagina: is er nieuw nieuws, dan is het hoofdartikel het nieuwste nieuwe artikel (geen poll, voorspel, cartoon, svw, elftal of grafiek); in de kolommen eerst het nieuwe nieuws, ook voor de peiling.

## Tried and ruled out
- Ook de peiling als nieuw tellen: die wordt elke keer opnieuw gemaakt met t = nu en stond dan altijd als nieuw.

## Watch out
- Het label staat in een span.kr-labels naast kr-soort; kr-art is een grid, los zou het een eigen regel krijgen.
