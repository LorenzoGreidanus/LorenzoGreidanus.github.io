---
title: "Clubbaas: oefenuitslag pas na het kijken (v514)"
author: LorenzoGreidanus
date: 2026-12-02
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
Ook een oefenwedstrijd verraadt de uitslag niet voordat je hem hebt gekeken. Het nieuwsbericht s:"oefen" krijgt sl (de sleutel uit lg.oefen). In de client geeft wedSleutel voor een oefenwedstrijd 'oefen:' + sl, en ongezien() telt die mee. Alleen spoiler() slaat oefen over, zodat de stand en de beker geen muur krijgen door een oefenwedstrijd. In de herhaling is deze 'oefen:' + club.oefen.sleutel.

## Tried and ruled out
telt() uitbreiden met oefen: telt() wordt ook gebruikt door zetGezienStart en spoiler. Daardoor zouden oefenwedstrijden de competitieschermen afschermen.

## Watch out
Nieuwsberichten van vóór v514 hebben geen sl en gelden als gezien. Testen met scratchpad oefenspoiltest.js op worker 8787: die maakt zelf twee clubs aan in dezelfde divisie en kijkt de wedstrijd via cdp.
