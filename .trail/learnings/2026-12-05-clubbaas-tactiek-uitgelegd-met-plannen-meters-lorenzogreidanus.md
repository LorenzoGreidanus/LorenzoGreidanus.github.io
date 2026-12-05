---
title: "Clubbaas: tactiek uitgelegd met plannen, meters, pijlen en terugblik (v581)"
author: LorenzoGreidanus
date: 2026-12-05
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
- De tactiekgetallen staan op één plek in leermiddelen/clubbaas-data.js: C.TKF (druk, stijl, linie, tempo, aanvalKans, moeTempo) en C.TEGEN (tactiek tegen tactiek, met factor f en de woorden sterk/zwak voor de pagina). server/clubbaas.js herreken en tegenTactiek lezen daaruit; alle 59.049 combinaties gaven dezelfde factor als de oude code.
- C.tactiekMeters(tk) rekent meters (kansen voor, kansen tegen, balbezit, vermoeidheid, kaarten) als verhouding tegenover de standaardtactiek; balk = 50 + 60 * ln(verhouding), woord uit de balkbreedte.
- C.PLANNEN: In balans, Bus parkeren, Counteren, Balbezit, Vol gas; zetten alleen stijl/druk/via/linie/tempo/breedte, niet planB of wissels. C.welkPlan(tk) geeft het plan dat precies past, anders "eigen plan".
- Opstelling (leermiddelen/clubbaas.js): tkPlek schuift plekken mee met linie, stijl en breedte; tkPijlen tekent een tactiekbord (gebogen passes van speler naar speler die voor het gezichtje stoppen, witte schotpijl, bal met animateMotion, lange bal als gestippelde boog). Spelers schuiven met een FLIP-animatie als tkAnim aan staat.
- tipWijziging(tg) zet de tip van de assistent om in tactiekwijzigingen met een knop "Neem de tip over".
- Waarom deze uitslag: percentage per regel via schotKans(f) = 0,12 + 0,6 f/(f+1) (q ongeveer 0,5) en een schatting in schoten voor je eigen club.

## Tried and ruled out
- Een vaste moe-drempel van 20 voor "liep zich leeg": sinds v574 is moe 18/28/40, dus gold het voor iedereen. Nu R.moe.midden + 4.
- Rechte pijlen over het veld los van de spelers: de gebruiker wilde ze via de spelers en visueel beter.

## Watch out
- De effecten van tactiek tegen tactiek zijn klein (3 tot 4% kans op een schot per regel); de terugblik laat dat eerlijk zien.
- Schermafbeeldingen met captureBeyondViewport en een clip gaven oude beelden; maak een gewone kiek en snijd bij met PIL. Zet prefers-reduced-motion op reduce als je stilstaande pijlen wilt zonder de fade.
- De cdp.js-optie voor (addScriptToEvaluateOnNewDocument) zet cb-scherm bij elke herlaadbeurt opnieuw; open een tweede pagina voor een ander scherm.
