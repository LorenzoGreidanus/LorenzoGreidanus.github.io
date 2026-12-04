---
title: Divisienamen en live voorspellingen in de krant
author: LorenzoGreidanus
date: 2026-12-04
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
- Divisies hebben namen (v557): C.DIVNAMEN en C.divNaam(n) in leermiddelen/clubbaas-data.js, verzonnen sponsors uit de schoolwereld (1 Gouden Krijt Eredivisie, 2 Kantine Kampioen Divisie, 3 Tosti League ...), na twintig "Divisie N". In een zin altijd "de " + C.divNaam(n). Server en client gebruiken dezelfde functie; het beheerscherm houdt nummers.
- De gebruiker koos verzonnen sponsors; echte sponsornamen (Keuken Kampioen, Jupiler) niet gebruiken.
- De krant krijgt een live artikel "Wie wint ronde N? Zo voorspellen de andere clubs" (liveVoorspel in leermiddelen/clubbaas.js), gebouwd uit liga.voorspel zonder je eigen keuze, als eerste kolomartikel. voorspelBeeld kan met a.live zonder uitslag.

## Watch out
- Oude krantartikelen houden "divisie N" in hun opgeslagen tekst; alleen nieuwe teksten gebruiken de namen.
