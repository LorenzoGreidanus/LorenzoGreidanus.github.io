---
title: "Herhaling v596: opstellingen, cijfers, nieuwe momenten, publiek en digibord live"
author: LorenzoGreidanus
date: 2026-12-07
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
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
- Spelerscijfers en man van de wedstrijd in clubbaas-speler.js rekenen exact zoals manVanDeWedstrijd in server/clubbaas.js, zodat de herhaling en de krant dezelfde winnaar tonen. Wie de ene som wijzigt, wijzigt de andere mee.
- Nieuwe momenten (blok, scrimmage, een-tweetje, steekpass, afstandsschot) zijn alleen beeld: ze worden met zaadje() gemaakt uit bestaande momenten (naast, hoekschop naast, een pass in een reeks), dus uitslag en cijfers veranderen niet.
- Spelers bewegen met een gedempte veer met topsnelheid (glad met vmax) in plaats van een exponentiele volger. Gemeten met scratchpad motion596.js: richtingsomslagen per speler van 34 naar 0,6 per minuut.
- Publieksgeluid is een eigen AudioContext met ruis door een banddoorlaatfilter (window.CBPUB), los van GELUID, dat alleen losse klanken kent.
- Digibord: vijf minuten voor de aftrap een schermvullende klok; na de aftrap elke vier seconden /bord; een verse wedstrijd en Alle wedstrijden spelen met verstop (uitslag pas aan het eind). /bord geeft de hele speelronde mee in alle.
- Het oude scorebord boven het veld en het stadionscorebord (niveau 5) zijn weg; de scorebalk in beeld is de enige stand.

## Tried and ruled out
- Klassenamen cb-meer en cb-rapport voor het menu en de cijferkaart: bestonden al in clubbaas.css voor iets anders en gaven stille stijlbotsingen. Nu cb-wmenu en cb-wcijf. Eerst grep op een nieuwe klassenaam.
- Het rode kaartje voor de scorers zetten: leek een tweede clubstreep. Staat nu erachter met het aantal man.

## Watch out
- segs[0] is intro en segs[1] is opst (opstellingen); het beginfluitje test daarom op segNr <= 2.
- Headless Edge laat een AudioContext op suspended staan; het publiek is niet te horen in tests, alleen de sterkte is na te rekenen met een OfflineAudioContext.
- De aftrap op het bord testen: scratchpad bord596.js verbuigt het antwoord van /bord (volgende en topper) via een omhulde fetch.
- Snippers en vonken blijven hangen als een test w.t zet zonder snap; via de tijdlijn worden ze gewist.
