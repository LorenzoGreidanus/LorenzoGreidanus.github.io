---
title: "Clubbaas v824 en v825: spelersbussen op de kaart en nieuwe rubrieken in de krant"
author: LorenzoGreidanus
date: 2026-12-31
branch: live-branch-o2ml17
touches:
  - server/clubbaas.js
  - server/clubbaas-rubrieken.js
  - leermiddelen/clubbaas-landkaart.js
  - leermiddelen/clubbaas-krant.js
---

## Decided
- Bussen (v824): `/landkaart` geeft `ritten` als paren van nummers in de lijst met clubs, nooit een clubnummer (dat is een leerlingaccount). Alleen als beide clubs op de kaart staan. De knop Bussen stil hoort erbij: beweging langer dan vijf seconden moet te stoppen zijn.
- Rubrieken (v825) in clubbaas-rubrieken.js: Dit viel op (vervangt In vorm), Op rapport, Tactiekhoek en Club in beeld. De krantenquiz maakt de pagina zelf uit de uitslagen en geeft geen munten.
- Club in beeld gaat alle echte clubs langs voor er een terugkomt (`d.beeld`).
- Ideeen komen van VI (vaste rubrieken, cijfers per speler), NOS en VoetbalPrimeur. Er is geen tekst overgenomen.
- Bekers en bijzondere momenten (v826): na elke bekerronde ook Dit viel op en Op rapport (`bekerRubrieken`, met `bk` en `dag`), een verslag van de Supercup, en soort `moment` voor Pupil en Topper van de week, een legende en het Elftal van het jaar.
## Watch out
- Een bekerstuk moet altijd `dag` hebben: `zonderLente` haalt daarmee de finale weg bij wie hem nog niet zag. Een stuk over het Elftal van het jaar noemt geen namen.
- De vergelijking met oude code (Lentebeker-test) kijkt bij de krant alleen nog naar soort en ronde, niet naar de zinnen.
- Een ronde heeft vier artikelen meer: vanaf 2.2 bewaart de krant er 54 in plaats van 40.
