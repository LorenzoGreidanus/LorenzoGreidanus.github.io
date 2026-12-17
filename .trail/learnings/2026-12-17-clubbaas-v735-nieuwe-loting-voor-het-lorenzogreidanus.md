---
title: "Clubbaas v735: nieuwe loting voor het vriendentoernooi en duidelijke foutmelding"
author: LorenzoGreidanus
date: 2026-12-17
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
- Vriendentoernooi v734: clubs worden gezocht op naam zonder spaties, hoofdletters en leestekens (`vriendNorm`); `VRIEND.clubs` zijn hashes van die vorm. Een toernooi zonder wedstrijden wordt niet bewaard, en de route `/vriend` geeft bij een fout `{ fout }` terug. Het bord toont de reden (gevonden clubs, fouttekst, 401 of geen antwoord).
- v735: knop Nieuwe loting op het start- en eindscherm. `POST /api/clubbaas/vriend` (12 per minuut) roept de liga aan met `opnieuw`; de liga telt `nr` op en `vriendSpelen(basis, hashes, nu, nr)` speelt onder de sleutel `<basis>-<nr>`. Loting, uitslagen en herhalingen (`wed:<basis>-<nr>:0:<m>`) hangen aan die sleutel; het overzicht blijft onder `vriend:<basis>` staan, met `nr` erin.

## Tried and ruled out
- De herhalingen van een nieuwe loting onder dezelfde sleutel overschrijven: het bord zou een oude herhaling uit zijn geheugen kunnen tonen. Een eigen sleutel per loting voorkomt dat.

## Watch out
- De eerste melding "clubs niet gevonden" op het bord van de gebruiker (v733) is niet verklaard; kort daarna werkte het toernooi. De live logs waren niet op te vragen (403 op de telemetrie-API).
- Lokaal stuurt de openbare POST `test8` mee, zodat de knop met de eerste acht lokale clubs werkt; live niet.
- Oude herhalingen van eerdere lotingen blijven in de opslag staan (zeven per loting).
