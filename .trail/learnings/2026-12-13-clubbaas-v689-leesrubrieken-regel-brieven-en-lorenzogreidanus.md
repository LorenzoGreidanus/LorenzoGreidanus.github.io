---
title: "Clubbaas v689: leesrubrieken regel, brieven en gerucht; open leesvragen bij Wat nu"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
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
- Drie leesrubrieken in de krant, elk met een leesvraag (lv) die een andere vaardigheid oefent: `schrijfRegel` (soort regel, vijf vaste regels), `schrijfBrieven` (soort brieven, vier onderwerpen, twee verzonnen lezers) en `schrijfGerucht` (soort gerucht, over een speler uit de topvijf van de topscorers, met signaalwoorden).
- `krantLees(div)` schrijft ze bij het openen van de stand, zoals krantVoorDag: sleutel d.krantLees = seizoen:ronde, teller d.leesNr. De eerste keer alle drie, daarna per speelronde een, om de beurt (nr % 3), met inhoud floor(nr / 3).
- Het gerucht noemt in divisie 1 "een grote club uit het buitenland", in lagere divisies "een club uit een hogere divisie", en eindigt altijd met dat er niets beslist is.
- Wat nu? in het clubhuis toont hoeveel leesvragen er nog openstaan. Omdat de krant niet meer meekomt bij het laden (licht=1), geeft de liga `krantLv` mee: de ids van artikelen met een leesvraag. De pagina trekt club.gelezen ervan af.

## Tried and ruled out
- Regels met getallen die ik niet uit de code kon halen (inhaalregeling, transfergrenzen): weggelaten; alleen regels waarvan de inhoud vaststaat of uit R komt (geelSchorsing).

## Watch out
- De antwoordopties worden per artikel geschud met het zaad; zonderAntwoord haalt lv.g weg voor de pagina.
- Labels van de nieuwe soorten staan in de lange keten in clubbaas-later.js (bij 'record'); LATER_V opnieuw zetten na elke wijziging daar.
