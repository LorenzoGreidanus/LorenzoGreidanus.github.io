---
title: "Clubbaas-herhaling: vervolg na kansen, spelhervattingen, overtreding, camera en geluid (v518)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/geluid.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Herhaling (startSpeler in leermiddelen/clubbaas.js) kreeg nieuwe segmentsoorten: 'na' na een redding of naast (uitworp of doelschop) en 'aftrap' na de herhaling van een goal. Ze hebben een mom, dus het verslag sluit ze uit, net als 'herhaal'.
- Spelhervattingen (mom.sh hoek/vrij/pen) lopen nu via fasen met een stilliggende bal en een opstelling (muurtje op 9,15 m, zestien vol, iedereen buiten de zestien bij een strafschop). De oude langs()-route geldt alleen nog voor wat geen fasen heeft.
- Fasen kennen naast wie/van-naar/schot/rust ook rol: [van, naar] voor een bal zonder speler.
- Kaart: eerst een sliding op de dichtstbijzijnde tegenstander (op basis(), zodat het niet wisselt per frame), fluitje, dan de kaart. Rood verdwijnt op 0,88 van het segment.
- Camera: #cbLens (overflow hidden) om #cbStadion; de stadion-transform is scale() rond het balpunt, teruggerekend uit getBoundingClientRect van de bal. Roep en herhaal-label zitten in de lens, buiten de schaal.
- Geluid: geluid.js geladen in clubbaas.html, eigen knop met localStorage 'cb-geluid' (standaard uit), geluiden fluit, fluitlang, juich, oooh, trap.
- Ringkleuren: uitploeg eerst k1, dan uittenue, dan vaste kleuren; haalt niets 200 verschil, dan de kandidaat met het meeste contrast.

## Tried and ruled out
- Geel (#F2D649) met drempel 170 uitsluiten als ringkleur: dat filterde ook oranje weg en gaf beide ploegen een witte ring. Nu drempel 90 voor geel.
- Een vaste terugvalkleur voor de uitploeg: oranje viel weg tegen een zalmkleurige thuisploeg.

## Watch out
- .cb-lens heeft width:100% nodig; zonder krimpt hij op de telefoon (staand) tot een smalle strook.
- Testen: herhaalkiek.js in de scratchpad met KIJK=n voor een andere wedstrijd van de ronde (4 heeft hoekschoppen, 5 een vrije trap op 8787) en PEN=1 om een vrije trap als strafschop te spelen; een echte strafschop kwam in de testronde niet voor.
- Geluidtest in headless: de knop eerst in beeld scrollen voor de klik via CDP.
