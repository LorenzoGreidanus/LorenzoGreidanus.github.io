---
title: "Clubbaas: vrije motor met echte spelers, kansen en herhalingen in 3D"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Vijfde ronde aan de vrije stand (proef achter ?motor=vrij). Niets live, niets gecommit; de server bepaalt nog steeds de uitslag.
- De server stuurt nu bij elke nieuwe wedstrijd per basisspeler kw, fit en pf mee in sim.elf en de bank in sim.bank (speelWedstrijd, bij elf). Oude wedstrijden hebben dat niet: de herhaling valt dan terug op kwaliteit 70 en een lege bank.
- vrijSegs() in clubbaas-speler.js bouwt na het rekenen van de motor de stukken opnieuw op uit MO.ev: elk schot wordt een kans van 4,2 seconde met het schot op 0,6 (motortijd schot min 2,52), elk doelpunt krijgt een herhaling van 4 seconde, de rest is doorlopend spel. Daardoor werken verslag, cijfers, spelerscijfers, tijdlijn, samenvatting, juichen, de duik van de keeper en de herhaling zonder eigen code voor de vrije stand.
- De motor legt bij elk schot de plek van de schutter vast (x, y); het eindpunt komt uit de balgebeurtenis op hetzelfde moment.
- Wisselbeleid en moeheid gaan mee uit de tactiek (zelfde tabellen als de server).
- Gemeten: hele vrije wedstrijd doorgestapt zonder fouten, met echte gegevens 3-1, 21 kansen, 4 herhalingen, 2 wissels. Regiestand (motor=1) hele wedstrijd zonder fouten, 30 proefwedstrijden zonder crash, node tegen Edge 8 van 8 gelijk, servertest en schermtest kloppen.

## Tried and ruled out
- De stand in beeld apart uit MO.ev lezen: overbodig zodra de kansen echte stukken zijn; s.sc en mom.stand doen het werk.
- In e.s === 'schot' alleen op de naam filteren: de balfunctie legt ook 'schot' vast (zonder uit). Echte schoten hebben het veld uit.

## Watch out
- Het motorblok zette na het rekenen s.mT0 = MO.T0[j] voor alle stukken; na vrijSegs kloppen die nummers niet meer. Dat staat nu achter if (!VRIJ).
- Het paneel "Waarom deze uitslag?" is in de proef verborgen: het rekent met de server en zou over een andere wedstrijd gaan.
- Schoten die binnen 4,5 seconde na een ander schot vallen krijgen geen eigen stuk: ze zijn te zien in het spel maar staan niet in het verslag. De cijfers boven het verslag tellen wel alle schoten van de motor.
- Na een wissel in de vrije stand houdt het gezichtje de naam van de oude speler. Kaarten en blessures staan niet in het verslag.
- sim.bank wordt na de wedstrijd gelezen; als de server de bank tijdens het spelen inkort, mist de proef die wisselspelers.
