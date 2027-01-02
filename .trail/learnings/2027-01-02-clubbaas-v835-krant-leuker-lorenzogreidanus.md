---
title: "Clubbaas v835: de krant is leuker om te lezen"
author: LorenzoGreidanus
date: 2027-01-02
branch: live-branch-o2ml17
touches:
  - server/clubbaas-vormen.js
  - server/clubbaas-verhaal.js
  - server/clubbaas-koppen.js
  - server/clubbaas-rubrieken.js
  - leermiddelen/clubbaas-krant.js
  - leermiddelen/clubbaas-krantkunst.js
  - leermiddelen/clubbaas-krantpret.js
---

## Decided
- Een verslag heeft vanaf 2.2 een vorm (a.vorm): verhaal, live, bal, tribune of vragen. De tekst blijft een lijst gewone zinnen; het leesscherm maakt er een tijdlijn of gesprek van. Oude artikelen zonder vorm blijven gelijk.
- Verzonnen grappen komen alleen van de bal, de paal, Opa, Noor, Toon Kraak en naamloze supporters. Spelers heten naar echte mensen en krijgen nooit verzonnen uitspraken of gevoelens.
- Puzzels, strip en mop geven geen munten. Alleen de leesvraag doet dat.

## Gotchas
- De leesvraag zoekt vaste woorden in de tekst ("na een hoekschop", "kreeg in minuut N rood"). Wie zinnen in clubbaas-vormen.js aanpast, draait test-clubbaas-krant.mjs.
- clubbaas-krant.js laadt krantkunst en krantpret zelf. Lukt dat niet binnen drie seconden, dan tekent de krant de oude platen.
