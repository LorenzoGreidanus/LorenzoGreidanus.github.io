---
title: "Clubbaas Kerstbeker: top twee per poule door, poulekaarten en wie gaat door (v607)"
author: LorenzoGreidanus
date: 2026-12-08
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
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
- Uit de poules van de Kerstbeker gaan de nummers 1 en 2 door, aangevuld met de beste nummers 3 tot een macht van twee (kerstQ in server/clubbaas.js). Bij 7 poules: 16 door en een achtste finale; de gebruiker vindt die extra ronde geen probleem. De 7 speeldagen van de kerstvakantie zijn dan precies vol (3 poule, 4 knock-out).
- kerstQ werkt een bestaande Kerstbeker een keer bij (k.qv = 2), zolang k.ko leeg is. Minder clubs door als er te weinig clubs of speeldagen zijn.
- kerstOverzicht geeft per tabelregel door: true en bovenaan pouleKlaar. Het rekent met dezelfde sortering als de indeling van de knock-out (plek in de poule, punten, saldo, goals), zodat label en schema niet uit elkaar lopen.
- Het bekerscherm tekent poules als kaarten (kerstHtml): donkere kop met letter, stand met logo's, scorevak per wedstrijd, label "gaat door" of "door".

## Tried and ruled out
- Bij 8 doorgaande clubs blijven (poulewinnaars plus beste nummer 2): de gebruiker wil de top twee.

## Watch out
- Lokaal testen: scratchpad doortest.js speelt /test/kerst { opnieuw } door en vergelijkt de labels met de echte knock-out; kerstnep16.js en bekerkiek16.js bouwen het scherm met 7 poules na via een fetch-omleiding op liga.kerst.
- Het bekerscherm is met 7 poules ruim 2600 pixels hoog; inklapbare wedstrijden zijn aangeboden maar niet gevraagd.
