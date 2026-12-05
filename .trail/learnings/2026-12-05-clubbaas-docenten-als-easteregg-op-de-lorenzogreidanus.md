---
title: "Clubbaas: docenten als easteregg op de veiling, extra keepers"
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
- Docenten (C.DOCENTEN in clubbaas-data.js: naam, rol, kw 87/88) komen alleen als veiling, alleen op dinsdag en donderdag, met kans R.docentKans (0.15) per divisie per dag. Elke docent bestaat een keer in het hele spel: docentVeil kiest alleen namen zonder eig.
- Herkenning gaat via de naam (C.isDocent) en niet via een vlag op de speler, zodat het label overal blijft staan na veiling, verkoop, voorstellen of huur zonder dat elk pad een veld moet doorgeven.
- Op dagen met een vooraf gemaakt plan (extra transferdag) komt er geen docent: dat plan blijft zoals beheer het zag.
- planKeepers: bij de nieuwe spelers van een plan altijd minstens twee keepers, ook in een plan dat al bestond.

## Watch out
- Lokaal testen: POST /api/clubbaas/test/docentveil?test=v1 met {div} zet direct een docent onder de hamer.
- Paulo Gazzaniga en Kike García staan in NAMEN maar worden door de naamfilter afgekeurd (al van voor v569).
