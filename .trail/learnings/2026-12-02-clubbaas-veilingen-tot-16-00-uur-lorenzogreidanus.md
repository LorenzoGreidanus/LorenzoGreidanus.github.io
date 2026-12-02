---
title: Clubbaas-veilingen tot 16.00 uur (v516)
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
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
Clubbaas-veilingen eindigen om 16.00 uur (R.veilEindUur 16, was 21). eindVanDag rekent het tijdstip om naar Nederlandse tijd. Een veiling die minder dan drie uur voor dat tijdstip begint, loopt door tot de volgende dag. Lopende veilingen met een eindtijd van 21.00 uur worden in laadVeil vijf uur eerder gezet, maar alleen als dat tijdstip nog in de toekomst ligt.

## Watch out
Elke veiling bewaart zijn eigen eindtijd (x.eind). Verander je veilEindUur, dan geldt dat alleen voor nieuwe veilingen, tenzij je de lopende veilingen ook omzet, zoals hier in laadVeil.
