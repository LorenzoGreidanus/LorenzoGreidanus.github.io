---
title: "Clubbaas v740: finale van de Klassenbeker met de voetbalmotor"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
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
- v740: alleen de finale van de Klassenbeker speelt met de voetbalmotor (MOTOR_FINALE in server/clubbaas.js, in bekerSpelen bij ronde.length === 1). Gooit de motor een fout, dan speelt de gewone berekening de finale. Alle andere wedstrijden blijven op de oude berekening; MOTOR_PROEF kan nog steeds alleen lokaal aan.
- De pagina laadt clubbaas-motor.js nu altijd mee met de wedstrijdspeler. Lukt dat laden niet, dan telt het als geladen en speelt de gewone herhaling. De proefstanden blijven achter ?motor=1 en ?motor=vrij.
- De herhaling rekent een motorwedstrijd alleen na als sim.motor.v gelijk is aan CBMOTOR.VERSIE; anders de gewone herhaling met de momenten van de server.
- Lokaal de beker doorgespeeld tot de finale: finale had sim.motor (versie 4), narekenen in node gelijk, en zonder schakelaar op laptop (1366x768), telefoon (390) en bord (1920) stand 'echt', 512 seconden, eindstand in beeld gelijk aan de server, geen fouten.

## Tried and ruled out
- De hele bekerdag of de troostfinale met de motor: niet gevraagd en meer risico op de eerste dag.

## Watch out
- Een motorwedstrijd duurt in de herhaling ongeveer 8,5 minuut, de gewone 5 tot 7.
- Safari en Firefox zijn niet getest. Bij een andere uitkomst valt de herhaling terug op de gewone, met de uitslag van de server.
- speelWedstrijd slaat sinds deze versie per speler ook kw, fit en pf op en de bank; elke wedstrijd in de opslag wordt daardoor iets groter (een finale ongeveer 8 KB).
- Verandert de motor na het spelen van de finale (VERSIE omhoog), dan toont de herhaling van die finale de gewone herhaling.
