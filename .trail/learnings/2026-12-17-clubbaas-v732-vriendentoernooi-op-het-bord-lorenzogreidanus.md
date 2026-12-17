---
title: "Clubbaas v732: vriendentoernooi op het bord en aftellen vanaf een half uur"
author: LorenzoGreidanus
date: 2026-12-17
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
- Vriendentoernooi (v732): acht clubs spelen voor de lol een knock-out op het digibord. `VRIEND` in server/clubbaas.js heeft de dagsleutel en de clubs als hash van de naam (kleine letters). Liga-route `/vriend` rekent bij het eerste verzoek alle wedstrijden uit met `vriendSpelen` en bewaart ze als gewone herhalingen onder `wed:<dag>:0:<m>` plus het overzicht onder `vriend:<dag>`.
- Er gaat niets terug naar de clubs en niets naar `lg`: geen `res`, geen `bordBeker`, geen krant, geen `sc:`. Daardoor kost het geen fitheid, munten of blessures.
- Iedereen speelt topfit met de sterkste elf uit `snap.selectie` (besteElf); het veld `bl` gaat eraf, zodat geblesseerde en geschorste spelers meedoen. De eigen opstelling telt dus niet, formatie en tactiek wel.
- Bord: `?bord=1&toernooi=1` zet `bordToernooi`. Het hergebruikt de stand Alle wedstrijden (`bordConf` met `vriend: true`): samenvatting per wedstrijd, daarna `vriendScherm(true)` met uitslagen en winnaar. Op de dag zelf (`VRIENDDAG`) staat er een knop in de kop van het bord.
- Het bord telt sinds v731 dertig minuten voor de aftrap af (was vijf).

## Tried and ruled out
- De opstelling van de leerling aanhouden en alleen geblesseerden terugzetten: de momentopname kent de gekozen basis niet meer (speelElf heeft al vervangen) en schorsingen staan er niet in.
- Het eindscherm in twee kolommen: clubnamen breken dan af; een kolom met kleinere regels past op 1366x768.

## Watch out
- Een nieuw toernooi of andere clubs: geef `VRIEND.dag` een nieuwe sleutel, anders komt het bewaarde toernooi terug.
- In toernooistand zet bordLaad `j.topper` op null en blijft `bordAlle` van het toernooi; de aftelling in bordTik staat dan uit.
- Lokaal testen: POST /api/clubbaas/test/vriend zonder clubs pakt de eerste acht clubs die er zijn. Het hele toernooi afspelen duurt ruim zeven minuten (scratchpad vriend/bord.js); het eindscherm meten kan sneller met vriend/eind.js.
- Mist er een club (naam anders gespeld), dan speelt het toernooi met minder clubs en meldt het startscherm het aantal.
