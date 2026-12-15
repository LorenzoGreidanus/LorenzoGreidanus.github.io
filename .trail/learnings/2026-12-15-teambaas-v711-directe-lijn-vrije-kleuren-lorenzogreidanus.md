---
title: "Teambaas v711: directe lijn, vrije kleuren en emblemen; Derbybeker in de prijzenkast"
author: LorenzoGreidanus
date: 2026-12-15
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.js
  - leermiddelen/teambaas-data.js
  - leermiddelen/teambaas.html
  - leermiddelen/teambaas.js
  - server/teambaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Teambaas kreeg de directe lijn van Clubbaas (v676): WebSocket /api/teambaas/live naar de liga, ligaLijn/seinen/stempel in server/teambaas.js. stempel = seizoen|race|weken|divisie|aantal teams. seinen() na elk ligaFetch-verzoek en na de race in alarm().
- In leermiddelen/teambaas.js heet de lijn wsLijn: er bestaat al een tekenfunctie lijn() (baanLagen), die werd anders overschreven.
- Elk seintje telt (geen overslaan van het eerste): het eerste seintje komt pas na een verandering, omdat het kenmerk bij het openen al wordt vastgelegd.
- Teamkleuren zijn vrij (#RRGGBB) via kleurOk in teambaas-data.js; KLEUREN blijft voor de snelle keuzes. Een kleurkiezer (input type=color) staat als eerste staal.
- Embleem: T.embleemSvg(e, k1, k2, maat, naam) met 6 vormen, 10 tekens, naam op lint of in ring (ring alleen bij rond en zeshoek). Route POST /api/teambaas/uiterlijk, gratis. Computerteams krijgen een vast embleem uit div en volgnummer.
- Clubbaas: de Derbybeker staat in de prijzenkast zolang club.rivaal.beker === 'ik'.

## Tried and ruled out
- Teambaas opdelen in delen zoals Clubbaas: het is maar ongeveer 143 kB, dat levert weinig op.

## Watch out
- Ringtekst: lettergrootte schaalt met de lengte van de naam (3 tot 4,6 op viewBox 40), straal 12, zodat hij binnen de binnenring blijft.
- Bestaande teams hebben geen embleem; embleemOk geeft dan schild met helm.
- In de racebeelden zelf staan de emblemen nog niet.
