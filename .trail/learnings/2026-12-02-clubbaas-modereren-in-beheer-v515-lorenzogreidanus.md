---
title: Clubbaas modereren in beheer (v515)
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
Clubbaas modereren gaat via beheer.html (tab clubbaas). index.js stuurt /api/beheer/clubbaas door naar liga /liga/beheer-lijst. Die geeft per divisie de snaps met id, naam, teksten, punten en gz-tijd. /api/beheer/clubbaas-club stuurt door naar het club-object c:<id> /beheer-zet. Alleen naam, vast, stadionNaam, sponsor, letters en rugnaam gaan mee. behandel() kent /beheer-zet niet, dus leerlingen kunnen er niet bij. tm.naamVast blokkeert /clubnaam en zit in publiek() en snap(). NAAMVAST in server/clubbaas.js is een vaste regel (naam-prefix + divisie + voor-tijd) voor een naam die de docent vooraf wil vastzetten, zoals Bob House → FC Adam.

## Tried and ruled out
Een club uit een divisie halen via beheer: dat wist de hele club van de leerling (weg()), dus dat zit er niet in.

## Watch out
Een naamwijziging door de beheerder zet naamT. Na vrijgeven geldt dus nog een maand wachten. Testen op worker-proef 8789 met x-beheer proefsleutel en scratchpad cbbeheertest.js; die maakt test-clubs b0 tot en met b3 aan. Bij een tweede run faalt de test, omdat b3 al hernoemd is. Een nieuwsbericht s:"naamvast" met vast:false toont geen "staat vast".
