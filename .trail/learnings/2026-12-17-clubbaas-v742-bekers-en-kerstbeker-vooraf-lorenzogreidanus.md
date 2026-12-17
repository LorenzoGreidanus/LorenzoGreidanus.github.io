---
title: "Clubbaas v742: bekers en Kerstbeker vooraf uitrekenen"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- Vooraf uitrekenen geldt nu ook voor de Klassenbeker en de Kerstbeker (motorVoorafBeker), en het venster is tien minuten (MOTOR_VOORAF) in plaats van zes. De wekker loopt de drie soorten langs (competitie, beker, kerst), rekent vier wedstrijden per keer en gooit het geheugen leeg zodra er niets meer binnen tien minuten begint.
- De paren komen uit lg.beker.rondes en k.groepen / k.ko, de opstellingen uit "snap:" per club, fitheid op het moment van de aftrap, zaad gelijk aan bekerSpelen en kerstSpelen. bekerSpelen en kerstSpelen laden het geheugen zelf.
- Lokaal: een bekerronde van 32 wedstrijden in 8 keer vooraf gerekend, daarna 32 van 32 uit het geheugen en de ronde in 0,3 seconde.

## Tried and ruled out
- De eerste knock-outronde van de Kerstbeker vooraf rekenen: de loting daarvan ontstaat pas in kerstSpelen en schrijft nieuws; die ronde rekent op het moment zelf (binnen de grens van 30).

## Watch out
- De poulerondes van de Kerstbeker zijn lokaal niet met een treffer getest: de testroute geeft de dag een willekeurig nummer. Alleen de finale is droog uitgerekend (1 paar gevonden). De code volgt kerstSpelen regel voor regel.
- Troostfinale, supercup, play-offs en oefenwedstrijden worden niet vooraf gerekend; dat zijn er weinig per keer.
- Wijzigt een club zijn opstelling in de laatste tien minuten, dan rekent de ronde die wedstrijd zelf opnieuw.
