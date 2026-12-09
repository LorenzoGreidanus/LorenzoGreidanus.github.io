---
title: "Clubbaas-krant: ranglijst op de achtergrond schrijven, vlag pas achteraf (v615)"
author: LorenzoGreidanus
date: 2026-12-09
branch: Live-branch
touches:
  - server/clubbaas.js
  - sw.js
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
De ranglijst van de sterkste elftallen (krantSterkte) schrijft op de achtergrond via ctx.waitUntil (schrijfSterkte). De vlag d.krantSterkte = 2 komt er pas als het artikel er staat; een eerder exemplaar wordt eerst uit de krant gehaald. Alle clubs worden tegelijk om hun stand gevraagd (/snapnu), elk hooguit vijf seconden.

## Tried and ruled out
Schrijven tijdens het laden van de krant, club voor club, met de vlag vooraf (v614): op de live site kwam het artikel er niet. Vermoedelijk brak het verzoek af terwijl de vlag al stond; live is dat niet na te kijken.

## Watch out
Een eenmalige taak in de leesroute van de liga die andere Durable Objects aanroept: nooit de vlag vooraf zetten en nooit het verzoek van de leerling laten wachten. De eerste keer laden start het werk, het artikel staat er bij de keer daarna. Hooguit drie pogingen per keer dat de liga wakker is (this.sterktePoging).
