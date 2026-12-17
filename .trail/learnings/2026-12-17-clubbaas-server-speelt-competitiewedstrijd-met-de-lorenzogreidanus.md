---
title: "Clubbaas: server speelt competitiewedstrijd met de voetbalmotor (proef, lokaal)"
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
- De server kan een competitiewedstrijd nu zelf met de voetbalmotor spelen: speelMotor() in server/clubbaas.js, zelfde vorm van sim als speelWedstrijd, met sim.motor = { zaad, v: 1 } en sim.v = 3. Niets live, niets gecommit.
- Het staat alleen aan via de lokale testroute: POST /test/speel met { motor: true } zet this.motorProef voor die ene ronde. Er is geen instelling in beheer en geen weg om het live aan te zetten.
- CBMOTOR.wedstrijd(inv) in clubbaas-motor.js is de ene functie die server en herhaling allebei aanroepen, met alleen wat in sim staat: formatie, tactiek, elf (kw, fit, pf), bank, zaad. Vaste opbouw: twee helften van 250 seconden. Ze maakt ook de momenten (schoten, wissels, kaarten).
- De herhaling rekent een wedstrijd met sim.motor na (ECHT) en vergelijkt uitslag en aantal momenten met de server. Wijkt dat af, of is de motor niet geladen, dan speelt de oude herhaling de momenten van de server af (window.CBMOTOR_STAND: echt, proef of terugval).
- Thuisvoordeel en vorm zitten in pf (pf * (1 + tv) * vorm, op vier decimalen); fitheid afgerond. De server rekent met precies de afgeronde waarden die hij opslaat.
- Gemeten: 100 lokale motorwedstrijden in Edge nagerekend, 100 keer moment voor moment gelijk aan de server (workerd). Herhaling in stand echt en in terugval elk helemaal doorgestapt zonder fouten.

## Tried and ruled out
- De herhaling haar eigen stukken (intro, opstelling, 90 minuten) aan de motor geven: dan hangt de uitkomst af van de herhaling en kan de server het niet narekenen. Daarom de vaste opbouw in wedstrijd().
- Moeheid in de herhaling zelf uitrekenen: daar stond een andere tempotabel (0,8 en 1,3) dan op de server (0,85 en 1,15). Nu komt alles uit C.TKF.moeTempo.

## Watch out
- server/clubbaas.js heeft CRLF-regeleinden: een patch met \n in de zoektekst vindt niets.
- Nog niet in speelMotor: training (tr), specialisten, aanvoerder, focus, geheim wapen, nietWissel, tactiek tijdens de wedstrijd (plan, slotfase), blessures, verlenging en strafschoppen. Bekers en oefenwedstrijden gebruiken nog speelWedstrijd.
- Niet gemeten: hoe lang een hele speelronde met de motor duurt in een Durable Object, en of de krant en "Waarom deze uitslag?" kloppende tekst geven bij sim.v 3.
- De motor wordt alleen geladen met ?motor=1 of ?motor=vrij. Zonder schakelaar ziet een leerling een motorwedstrijd via de terugval.
