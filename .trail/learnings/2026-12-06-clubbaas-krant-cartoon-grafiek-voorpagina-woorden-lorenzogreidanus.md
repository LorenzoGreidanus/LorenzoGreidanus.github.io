---
title: "Clubbaas krant: cartoon, grafiek, voorpagina, woorden, voorlezen, archief (v584)"
author: LorenzoGreidanus
date: 2026-12-06
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Server: schrijfCartoon(verslagen, ronde, zaad) kiest het gekste moment (pen 9, laat 8, comeback/hattrick 7, rood 6, groot 5, nul 4); schrijfGrafiek wisselt per ronde % 3 tussen schoten, stijgers en goals, met een lv-grafiekvraag die via de bestaande /leesvraag en /leescheck loopt.
- Beide worden na cijfersVan in het krantblok van een speelronde gemaakt, in een eigen try/catch.
- Archief: liga /krantarchief {div} geeft de 40 bewaarde artikelen (zonderAntwoord); de pagina groepeert per dag tot edities.
- Bestaande kranten: krantPlaatjes(div) eenmalig (vlag d.krantPlaatjes) in /kijk en /stand na krantExtra. Per dag in de krant een cartoon en grafiek uit wed:<dag>:<div>:<m>; stand en plek van toen uit seizoenTot, per clubnaam als id. Rondes van een vorig seizoen krijgen alleen de cartoon.
- Pagina: moeilijke woorden (WOORDEN, max 4 per artikel), voorleesknop via speechSynthesis met alleen een nl-stem, Deze week in 30 seconden bovenaan, hoofdartikel altijd een verslag.

## Tried and ruled out
- De grafiek in een gewone kolom: onleesbaar smal. Hij krijgt kr-breed (span 2, grid dense) vanaf 900px.
- Voorlezen met een Engelse stem als er geen Nederlandse is: de knop meldt dan dat er geen stem is.

## Watch out
- Lokaal opnieuw testen: POST /api/clubbaas/test/krantplaatjesweg?test=v1 {div} haalt cartoon en grafiek uit de krant en wist de vlag; daarna /kijk?div=1&test=v1.
- Headless Edge heeft geen stemmen: voorlezen is daar niet te horen.
- Extra artikelen schuiven de oudste uit de 40 bewaarde artikelen.
