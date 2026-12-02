---
title: "Clubbaas: krant met beeld, veiling tot sluiting markt en verlenging (v517)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
De Clubbaas Courant heeft beeld, helemaal getekend in de client (geen afbeeldingsbestanden):
- Verslag: verslagBeeld(sim) in server/clubbaas.js geeft film (het beslissende doelpunt, bij 0-0 de eerste redding, met pad uit sim.momenten) en foto (de held met naam, k en een bijschrift). Het hoofdartikel toont film en foto naast elkaar, een kolom alleen de foto.
- Overzicht krijgt bord (de uitslagen, scorebord), beker krijgt beker/rondeNaam/winnaar (de gouden beker), svw krijgt foto met een gouden ster.
- krantBeeld(div) vult oude artikelen eenmalig aan (vlag d.krantBeeld), uit wed:<dag>:<div>:<m> en uit:<dag>:<div>.
- Het filmpje is SMIL (animateMotion langs het pad, pathLength 1 voor het spoor) op veldLijnen(false). Bij prefers-reduced-motion is het een stilstaand beeld.

Veilingen:
- marktDicht(nu) geeft het moment waarop de transfermarkt sluit (de speelronde waarna lg.ronde de grens haalt). Een veiling eindigt nooit later: eindVanDag kapt af, en laadVeil kort lopende veilingen in en bewaart dat.
- Een bod in de laatste R.veilVerleng (5) minuten zet de eindtijd op nu + 5 minuten en zet x.verlengd. Een verlengde veiling mag over het sluiten van de markt heen.
- venster().dicht voedt een aftelklok in de transfermarkt. In de slotfase haalt de client elke 10 s /markt op en tekent alleen opnieuw als er iets veranderde.

## Tried and ruled out
Een losse uitzondering voor alleen 3 december (veiling tot 12.00 uur). Afkappen op het sluiten van de markt geeft dat vanzelf, en ook bij elke volgende sluiting.

## Watch out
Het afkappen in laadVeil moet bewaard worden. Na de speelronde is de markt dicht en geeft marktDicht 0; zonder opslag komt dan de oude eindtijd terug. De verlenging moet !x.verlengd overslaan in dat afkappen, anders kort laadVeil hem direct weer in.

Testen: /test/veilbijna (alleen lokaal) zet lopende veilingen op een minuut. Gebruik scratchpad verlengtest.js en dichtklok.js op proef 8789 (verse liga, markt open) en krantbeeldtest.js op 8787.
