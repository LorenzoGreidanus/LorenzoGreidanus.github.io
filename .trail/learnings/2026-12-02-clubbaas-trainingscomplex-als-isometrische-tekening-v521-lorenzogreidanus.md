---
title: "Clubbaas: trainingscomplex als isometrische tekening (v521)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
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
- Het trainingscomplex in het clubhuis is een isometrische SVG zoals stadionSvg: complexSvg(n, club, bezig, bouwt) in leermiddelen/clubbaas.js, in een div.cb-stadionplaat boven de jobs van de complexkaart.
- Niveaus: 1 veld + container (clubkleur), 2 tweede veld + clubgebouw, 3 krachthal + licht op veld 1 en 2, 4 derde veld + hek + analysekamer, 5 glazen verdieping + vlag + licht op veld 3.
- bezig = aantal lopende trainingsjobs: zoveel velden krijgen spelers (clubkleuren, klasse cb-traint die zacht wipt, uit bij prefers-reduced-motion) en pionnen. bouwt = er loopt een complex-job: oranje stippelomtrek en kraan op de plek uit VOLGENDE[n + 1].
- Testhaak: window.CBCOMPLEX(n, bezig, bouwt) geeft de svg terug; proefvel met alle niveaus via scratchpad complexvel.js.

## Tried and ruled out
- Een echte 3D-bibliotheek: de CSP staat alleen eigen scripts toe (zelfde reden als bij het stadion).

## Watch out
- Projectie p(x, y, z) = (136 + (x - y) * 1.36, 66 + (x + y) * 0.68 - z * 1.3) in een viewBox van 320 x 214. De grond loopt van x -12 tot 116 en y -12 tot 80; verder naar buiten valt van de plaat af.
- Teken van achter naar voor: blok() tekent alleen voorkant (y = y1), rechterkant (x = x1) en dak. Een nieuw gebouw dat achter een ander staat, moet eerder in de code.
- Geen groen: bomen zijn nachtblauw, gras is blauw zoals in het stadion.
