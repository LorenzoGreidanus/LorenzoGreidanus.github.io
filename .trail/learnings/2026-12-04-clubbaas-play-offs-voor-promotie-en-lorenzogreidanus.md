---
title: "Clubbaas: play-offs voor promotie en degradatie (v558)"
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
- Na de laatste ronde: de beste twee echte clubs promoveren en de laatste twee degraderen direct. De nummers 3 en 4 van onderen spelen play-offs tegen de nummers 3 en 4 van de divisie eronder: de betere van boven (4e van onderen) tegen de mindere van onder (4e), thuis bij de club van boven, strafschoppen bij gelijkspel.
- seizoenKlaar is async: bij play-offs zet het lg.playoff (direct, weds, plek) en wacht; spelen() speelt op de volgende speeldag eerst playoffSpelen en stopt dan. nieuwSeizoen doet daarna de indeling, het verse seizoen en maakSupercup.
- Uitslagen als bekerresultaat: wed:<dag>-po:0:<m> en bres:<dag> met playoff:true en divNaar; munten R.playoffWinst/playoffVerlies (150/50).
- Krant: schrijfBekerVerslag met optie na (kop en slotzin promoveert/blijft) en de stand in de verleden tijd, plus per divisie een overzicht met komt/gaat dat de client als indelingBeeld tekent.
- Stand: zones tellen alleen echte clubs; oranje (#EA9836) voor de play-offplekken.

## Tried and ruled out
- Play-offs als er minder dan vier echte clubs in een van beide divisies zijn: dan alleen directe promotie en degradatie.

## Watch out
- Lokaal testen: POST /api/clubbaas/test/seizoenklaar?test=kb1 sluit het seizoen af (rest leeg), daarna /test/speel speelt de play-offs. Testdata heeft dubbele clubnamen.
- Zet in schermafbeeldingsscripts cb-gezien niet op [], anders staat alles achter de spoilermuur.
