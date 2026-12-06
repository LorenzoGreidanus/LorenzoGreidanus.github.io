---
title: "Clubbaas: Wat nu? telt per ronde, en eerst verkopen bij een volle selectie (v586)"
author: LorenzoGreidanus
date: 2026-12-06
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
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
- watNu(): elke taak heeft een id als eerste element (schorst, moe, kijk, vragen, bod, vs, tegen, voorspel, doel, training). De ids die deze ronde op de lijst stonden, bewaart de browser in localStorage cb-watnu-<clubid> met sleutel seizoen:ronde. Een id die er eerder stond en nu weg is, krijgt een vinkje met de tekst uit WATNU_KLAAR. De teller toont "Ronde N: x van y klaar".
- Volle selectie: kavel() toont .cb-kv-vol in plaats van de biedknoppen. Met data-kaveltoch (kavelToch[id]) komen ze terug. data-naarverkoop gaat naar transfers en scrollt naar #cbSelectie. Bij de legende vervangt die knop "Selectie vol" als liga.open.
- Verkopen kan alleen als liga.open (dezelfde vlag als selectieRij). Bij een dichte markt zegt de tekst dat verkopen pas kan als de markt weer open is.

## Watch out
- De vinkjes zijn per browser: een andere laptop of een nieuw headless profiel begint zonder.
- Lokaal is de transfermarkt vaak dicht terwijl er een veiling loopt. De verkoopknop op de kavels zie je dan niet; test de sprong met een ingevoegde knop data-naarverkoop.
