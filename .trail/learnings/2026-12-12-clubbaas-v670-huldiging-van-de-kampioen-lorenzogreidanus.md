---
title: "Clubbaas v670: huldiging van de kampioen in 3D met de schaal en het clublogo"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- De seizoensafsluiting van een kampioen is een huldiging in 3D met alleen css (szHuldiging in szOverzicht): een podium als doos, de topscorer als gezichtje in het clubtenue, vier ploeggenoten ernaast en een gouden schaal die tollend valt en daarna wiegt.
- De schaal is een platte achtkantige rol (functie rol) met ronde kappen en het clublogo aan beide kanten. Voor elke divisie dezelfde.
- De schaal wiegt heen en weer (cbSzRond, 40 graden) en draait niet rond, zodat het logo zichtbaar blijft.
- Op de telefoon staan twee ploeggenoten in plaats van vier en is het tafereel verkleind.

## Tried and ruled out
- Een trofee met een gouden krijtje (staand, daarna liggend op een steel): de gebruiker vond het niets.
- Per divisie een eigen bekroning op een voet (dienblad, tosti, rugzak, wiel, bel, kluisje, schrift): gebouwd en weer weggehaald.
- Een kelk met oren en een krijtje erin: gekozen uit drie ontwerpen, daarna toch vervangen.
- Schalen met een gravure per divisie (twintig lijntekeningen): de gebruiker wilde de eerste schaal met het clublogo terug.
- De schaal helemaal laten ronddraaien: hij staat dan vaak op zijn kant en je ziet het logo niet.

## Watch out
- De scene is 318 hoog; hoger en het venster gaat op 1366x768 scrollen.
- Testen: scratchpad krant/kamp.js zet via een fetch-lap plek 1 in de laatste geschiedenis van testclub q3 en klikt een knop met data-szov.
- Promotie, degradatie en een gewone eindplek hebben nog de platte pijl of het cijfer.
