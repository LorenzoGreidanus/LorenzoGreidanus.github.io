---
title: "Clubbaas: tenues in de Kerstbeker-intro en een aangeklede omgeving om het stadion (v648)"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- De spelers in de Kerstbeker-intro dragen het tenue van hun club: speelIntro in clubbaas.js geeft o.gezicht mee, die C.gezichtTenue gebruikt met dezelfde kitkeuze als de herhaling (thuis thuistenue, uit uittenue, keeper in geel; in de intro is de keeper nummer 7 van de acht).
- CBINTRO kent o.sets: hooguit drie paren ploegen die elkaar per doelpunt afwisselen. Alleen bedoeld voor een promofilm; het spel geeft het niet mee.
- Buiten het stadion staat nu een stad met verlichte ramen, dennen, verkeer op de lanen, een kerstmarkt, een ijsbaan, zoeklichten en een maan. De dennen zijn nachtblauw met sneeuw, niet groen.
- Een clubnaam met een woord van meer dan negen letters krijgt op de tv-kaart de klasse lang (kleinere letters); de kaart is 1500 px breed in plaats van 1180.

## Tried and ruled out
- overflow-wrap anywhere op de clubnaam: "FC Girls4thewin" brak midden in het woord.
- Een eigen roze buiten C.KLEUREN voor een proef: kleurOk keurt hem af en het patroon wordt wit op wit. Gebruik de kleuren uit KLEUREN (roze is #F27BB0).
- De maan als sterpunt (soort 4): die knippert mee met de sterren; nu drie zachte lampen (soort 2).

## Watch out
- Live clubdata (tenues, logo's) zit achter de login, ook /kijk en /bord. Voor een film met echte clubs zijn schermafbeeldingen van de gebruiker nodig.
- De proefpagina voor de film staat in de scratchpad (intro/proef-clubs.html) en moet voor de opname naar leermiddelen/intro-proef.html en daarna weer weg.
- Er is flink meer geometrie buiten; niet getest op een trage schoollaptop.
