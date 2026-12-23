---
title: "Clubbaas v794: trailer opent op 4 januari om 8 uur, en video in stukken voor Safari"
author: LorenzoGreidanus
date: 2026-12-23
branch: Live-branch
cost: { minutes: 26, tokens: 331698 }
touches:
  - index.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.js
  - server/index.js
  - server/test-alles.mjs
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- De trailer over de updates (36 s) opent vanzelf in Clubbaas vanaf 4 januari 2027 08.00 uur, een keer per apparaat, met een startknop. Tot 8 januari 14.00 uur (C.TRAILER, C.trailerAan). Op de voorpagina staat dan een kaart, op de roadmap en het digibord een knop.
- Hij gaat voor welkom terug, cadeau en update; die staan dan als kaartje in Wat nu?.
- Verzet de docent een van de vier datums in beheer, dan blijft de trailer weg, want hij noemt ze in beeld.
- server/video.js knipt mp4 in stukken (Range, 206). Cloudflare stuurt uit de bestandsopslag altijd het hele bestand, en Safari op iPhone en iPad speelt dan niet af.
- Video gaat buiten de service worker om en telt niet mee in de voorraad.

## Tried and ruled out
- Vanzelf afspelen met geluid: browsers laten dat pas toe na een tik.
- De eindkaart van de film als startbeeld: teksten liepen door elkaar. Nu een beeld van het stadion zonder tekst.
- Een functie als losse export in server/index.js: de Worker ziet elke export daar als ingang. Daarom een eigen bestand.

## Watch out
- Een nieuwe mp4: MATEN in server/video.js bijwerken; test-clubbaas-trailer.mjs controleert dat. Onder de 25 MB blijven en faststart gebruiken.
- Een nieuw jpg onder dezelfde naam blijft bij leerlingen hangen: plaatjes blijven in de voorraad van een versie.
- Gebruik geen C.TRAILER zonder eerst trailerAan() te vragen: een oud databestand uit de voorraad kent hem niet.
