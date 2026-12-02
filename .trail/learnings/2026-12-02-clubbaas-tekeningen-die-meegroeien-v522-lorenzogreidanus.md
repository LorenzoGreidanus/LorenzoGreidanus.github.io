---
title: "Clubbaas: tekeningen die meegroeien (v522)"
author: LorenzoGreidanus
date: 2026-12-02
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
- Gedeelde isometrische tekenset isoSet(ox, oy, sc, zs) in leermiddelen/clubbaas.js: p, xy, vlak, lijn, blok, tekst (tekst op een vlak via een matrix-transform met assen ex/ey), pion, bal, gras. stadionSvg gebruikt isoSet(160, 74, 0.92, 0.95) voor tekst op tribunes.
- stationSvg(id, n): per training een plaatje dat groeit met T = ceil(n / 2), 1 tot 5. vitrineSvg(prijzen()): bekers (club.bekers), schalen (kampioen) en medailles (2e, 3e) uit club.geschiedenis, 5 per plank. scoutSvg(L) in scoutKaart. metSterren(html, n, maat) zet maximaal 5 sterren boven een logo; titelsVan(club).
- Server: publiek geeft reeks (tm.reeks: nul, ong), snap geeft titels (bekers zonder plek + seizoenen met plek 1), de clubs in de stand geven titels mee.
- Supporters: reeks.ong >= 3 vlaggen op de tribunes, >= 5 spandoek onderaan de hoofdtribune.
- Testhaak window.CBPROEF = { sterren, logo, station, vitrine, scout, stadion }; proefvel via scratchpad vel522.js en stad5.js.

## Tried and ruled out
- Stadionnaam op de voorrand van het dak: te klein en half achter het dak. Nu groot op het dakvlak zelf.
- Spandoek bovenaan de tribune: overlapte de clubnaam. Nu op 74 tot 97 procent van de helling, tekstmaat past zich aan de breedte aan.

## Watch out
- Tekst op de westelijke reclameborden loopt met ex = [0, -1, 0], anders staat hij gespiegeld.
- Op 1366 breed zijn de trainingskaarten smal (5 naast elkaar), dus de stations zijn klein; de schaal van stationSvg is daarom 1.95.
