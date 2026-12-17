---
title: "Clubbaas: motor met training, specialisten, plan B, slotfase en verlenging"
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
- De motor neemt nu ook mee: training (per linie in pf), aanvoerder, focus van de week, specialisten (strafschop, spelhervatting), geheim wapen (alleen moeKost + 2, zoals de oude berekening), wie niet gewisseld mag worden, plan B na een uur, de slotfase en verlenging. Niets live, niets gecommit.
- De ploeggegevens staan in sim.motor.ploeg (plekken in de elf, geen ids) en gaan ongewijzigd naar de herhaling. sim.motor.v is 2.
- Verlenging: wedstrijd() speelt eerst 90 minuten; bij gelijk en inv.verlenging nog een keer met twee kwartieren erbij. Hetzelfde zaad gaf in 77 van 77 gevallen dezelfde eerste 90 minuten; anders blijft het bij 90.
- Een module-schakelaar MOTOR_PROEF (uit) en speel() kiezen tussen speelMotor en speelWedstrijd voor competitie, bekers, play-offs en oefenwedstrijden. Alleen de lokale route /test/speel met motor true of false zet hem. Strafschoppen blijven de bestaande strafschoppen() van de aanroeper.
- Gemeten: 100 lokale wedstrijden server tegen Edge moment voor moment gelijk; 300 motorwedstrijden in node: wisselverbod nooit overtreden, de aangewezen nemer nam 30 van 30 strafschoppen.

## Tried and ruled out
- De winkansberekeningen (kkans, bkans, kans: duizenden wedstrijden) op de motor zetten: veel te traag. Die blijven op speelWedstrijd, dus de winkans hoort bij de oude berekening.

## Watch out
- Een lokale speelronde kost met de motor 14 tot 15 seconden tegen 0,7 seconde met de oude berekening. Dat is het grootste obstakel voor live: een Durable Object heeft een grens aan rekentijd.
- Slotfase en plan B zijn niet opnieuw afgesteld tegen de oude berekening; de factoren (1,4 en 1,3 op schieten, 0,8 op verdedigen) zijn een keuze.
- Bekers, play-offs en oefenwedstrijden met de motor zijn niet via de server getest, alleen de verlenging in node.
- Na een test de schakelaar uitzetten met /test/speel en motor false; hij leeft in het geheugen van de worker.
