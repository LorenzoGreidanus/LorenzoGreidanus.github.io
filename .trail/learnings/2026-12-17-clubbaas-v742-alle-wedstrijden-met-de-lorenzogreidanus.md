---
title: "Clubbaas v742: alle wedstrijden met de voetbalmotor, grens per aanroep"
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
- Alle wedstrijden spelen met de voetbalmotor: MOTOR_PROEF staat standaard aan. speel() probeert speelMotor en valt bij een fout terug op speelWedstrijd.
- Grens per aanroep: MOTOR_TEL telt de wedstrijden die de motor echt uitrekent en wordt in fetch() en alarm() van het object op nul gezet. Boven MOTOR_MAX (30) speelt de gewone berekening. Reden: de rekentijd bij Cloudflare is niet te meten (de klok staat stil tijdens rekenen) en er is geen eigen grens ingesteld in wrangler.jsonc.
- Een competitieronde komt uit het geheugen: de wekker rekent vanaf zes minuten voor de aftrap vier wedstrijden per keer.
- Lokaal: een echte wekker laten afgaan via /test/klok met zet; geen fouten, daarna stond de wekker goed op het volgende moment. Ronde zonder vooraf rekenen 3,9 seconde (30 met de motor, de rest gewoon), na vooraf rekenen 2,4 seconde (105 uit het geheugen). Server tegen Edge 25 van 25 gelijk.
- De winkans in beheer en krant blijft op de gewone berekening.

## Tried and ruled out
- Tijd meten voor de grens: Date.now() loopt in een worker niet door tijdens rekenen, dus een aantal als grens.

## Watch out
- De eerstvolgende competitieronde is pas dinsdag 5 januari 2027; tot dan spelen alleen bekers en oefenwedstrijden, zonder vooraf rekenen.
- In een aanroep met meer dan 30 wedstrijden zonder geheugen speelt de rest met de gewone berekening: die wedstrijden hebben geen sim.motor en tonen de gewone herhaling.
- /test/speel zonder motor in de body gebruikt nu de motor; met motor:false de gewone berekening.
