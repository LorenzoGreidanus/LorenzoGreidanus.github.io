---
title: "Clubbaas v695: troostfinale van de Klassenbeker tien minuten voor de finale"
author: LorenzoGreidanus
date: 2026-12-14
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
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
- De troostfinale van de Klassenbeker speelt tien minuten voor de finale (TROOST_VOOR), zodat het digibord beide laat zien. `troostOm(nu)` geeft het moment, `troostSpelen` speelt hem vanuit alarm(); volgendAlarm neemt het moment mee. De uitslag wacht in b.troost.res en bekerSpelen deelt hem bij de finale uit, met het brons.
- /bord telt eerst af naar de troostfinale (volgende = troostOm, straks.rondeNaam "troostfinale"). bordBeker bewaart een tijd per wedstrijd; de topper komt uit de laatst gespeelde.
- Het bord kapt een verse wedstrijd niet meer af: bordLoopt() houdt de aftelling en de volgende wedstrijd tegen tot de herhaling klaar is.
- De gebruiker koos tien minuten omdat een herhaling met intro ruim zeven minuten duurt.

## Tried and ruled out
- Vijf minuten ertussen: de herhaling van de troostfinale loopt dan over de finale heen.

## Watch out
- Het blok in /bord dat bordBeker opbouwt uit de laatste bekerdag overschreef elke nieuwere bekerwedstrijd; het schrijft nu alleen als het nieuwer is.
- Lokaal: POST /test/beker met {troost:true} speelt alleen de troostfinale, {terug:true} zet finale en troostfinale weer open. De testdag telt via lg.bekerTestNr, want bekerDagen houdt er maar veertig vast.
- Komt de wekker te laat, dan spelen beide wedstrijden samen op het finalemoment.
