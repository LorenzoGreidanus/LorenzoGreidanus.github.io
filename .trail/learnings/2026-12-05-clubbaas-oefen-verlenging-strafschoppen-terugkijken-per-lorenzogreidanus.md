---
title: "Clubbaas: oefen verlenging/strafschoppen, terugkijken per sleutel, kopen later op extra transferdag (v567)"
author: LorenzoGreidanus
date: 2026-12-05
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-speler.js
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
- Oefenwedstrijd: bij (liga /oefen, uitnodiging u.bij) is "", "verlenging" of "strafschoppen". speelWedstrijd(A, B, zaad, thuis, { verlenging }) speelt bij gelijk na 90 nog tot 120 en zet sim.verlengd; daarna eventueel sim.pens via strafschoppen. lg.oefen[id] en het nieuws krijgen pens (eigen perspectief) en verl; u is w/v na strafschoppen.
- Terugkijken: nieuws heeft data-kijk="oefen:<sl>", wedKeuze.sl, GET /oefen?sl= gaat via club /oefenwed?sl= naar liga /oefen-wed, die x.sleutel of x.eerder accepteert.
- Herhaling: eindM = 120 bij sim.verlengd; een rust-segment met verl: true op minuut 90; eind en strafschoppen op eindM.
- Extra transferdag: MARKTEXTRA-element [van, tot, kopen vanaf]. C.koopVanaf(t) geeft { t, uur } voor het koopmoment. Liga /koop en /bied weigeren dan; client toont klok en "kopen vanaf" en tekent om het koopmoment opnieuw.

## Tried and ruled out
- Een apart momenttype voor de verlenging in sim.momenten: de herhaling zou het als kans tekenen. sim.verlengd is genoeg.

## Watch out
- De verlenging staat in de for-voorwaarde (verlengd wordt bij m === 91 bepaald); de body gebruikt continue, dus een check in de body werkt niet.
- Legende-koop valt niet onder koopVanaf.
- Testen: scratchpad oefentest567.js (WIE=q1) en kiek567.js op 8787; computerclubs in de divisie raken op na een stuk of tien testclubs.
