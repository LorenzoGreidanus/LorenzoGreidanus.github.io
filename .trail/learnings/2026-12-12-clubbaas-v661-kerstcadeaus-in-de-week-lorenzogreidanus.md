---
title: "Clubbaas v661: kerstcadeaus in de week voor de kerstvakantie"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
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
- Van ma 14 t/m vr 18 december 2026 ligt er elke dag een kerstcadeau voor elke club, voor iedereen gelijk (C.KERSTCADEAUS per dag): 100 munten, selectie fit, 150 munten, een speler naar eigen keuze +2, en vrijdag 250 munten plus iedereen fit en hersteld.
- Uitpakken: POST /api/clubbaas/cadeau, alleen op de dag zelf en een keer (tm.kerstC[dag]). Op de trainingsdag is o.speler verplicht; een gehuurde speler mag niet. publiek() geeft club.cadeau { dag, nr, van, open, naam, vanKw, naarKw }.
- Het cadeau is alleen een laag over het spel (toonCadeau) met een doos in 3D van css-vlakken (cadeau3d). cadeauAuto opent hem bij het laden zodra er geen dialog open staat en je niet in vragen of een wedstrijd zit.
- Het updatevenster (UPDATE v661) kondigt de cadeaus aan en noemt per dag wat erin zit; die twee punten vervallen na 18 december (KERSTEIND).

## Tried and ruled out
- Een kaart in het clubhuis met een knop Pak uit: gebouwd, de gebruiker wilde hem weg zodra het venster er was.
- Op donderdag vanzelf de zwakste basisspeler +2: de gebruiker wilde vrije keuze.
- Een platte doos van css in het venster: de gebruiker wilde hem mooier en in 3D.
- Een eerste vraag goed als voorwaarde: de gebruiker koos gewoon uitpakken.

## Watch out
- Wie Later kiest, ziet het cadeau pas weer als hij Clubbaas opnieuw opent; er is geen andere ingang.
- Lokaal testen: POST /api/clubbaas/test/cadeau { dag, wis } zet een testdag (tm.testCadeauDag); leeg zet de echte dag terug. Scratchpad cadeau/film.js filmt het venster; het updatevenster moet in de test eerst dicht.
- De doos gebruikt transform-style preserve-3d; overflow hidden op .cb-kdoos mag, op .cb-k3d of .cb-k3-draai niet (dan wordt hij plat).
