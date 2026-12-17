---
title: "Clubbaas motor: ronde vooraf uitrekenen, slotfase afgesteld, winkans vergeleken"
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
- De motor zelf is niet wezenlijk sneller te maken: 96 tot 101 ms per wedstrijd in node, het profiel is vlak (doelen, beweeg, tel elk ongeveer 16 tot 19 procent). Drie kleine versnellingen (veld() uit een lijst, bsLijn zonder sorteren, stappen alleen sorteren bij meer dan een) gaven 4 procent en dezelfde uitkomst.
- Snelheid komt daarom van vooraf rekenen. speelMotor heeft een geheugen (MOTOR_GEHEUGEN) met als sleutel de hele invoer: versie van de motor, zaad, formaties, tactiek, elf, bank, ploeg, verlenging en de ids. Dezelfde invoer geeft dezelfde wedstrijd, dus een treffer is altijd goed; verandert een club zijn opstelling na het vooraf rekenen, dan past de sleutel niet en rekent spelen() alleen die wedstrijd opnieuw.
- motorVooraf(nuK, test, max) rekent hooguit MOTOR_PER_KEER (4) wedstrijden per wekker en zet ze onder "mc:" in de opslag. alarm() begint daarmee MOTOR_VOORAF (6 minuten) voor de aftrap en zet de wekker steeds 1 seconde verder tot alles klaar is. spelen() laadt het geheugen en gooit het na afloop leeg.
- Gemeten lokaal, 105 wedstrijden: 26 wekkers van 0,5 tot 1,3 seconde, daarna de ronde in 2,3 tot 2,7 seconde (104 uit het geheugen, 18 nieuw: de vriendschappelijke wedstrijden van vrije clubs worden niet vooraf gerekend). Zonder vooraf rekenen 12,7 seconde, met de oude berekening 0,7.
- CBMOTOR.VERSIE (nu 4) staat in de sleutel en in sim.motor.v. Ophogen bij elke wijziging die een uitkomst verandert.
- Slotfase: wie in de slotfase achter staat, speelt nu echt aanvallend, hoge linie, snel tempo en hoge druk (tkVoorSlot zet het terug bij gelijke stand). Met slotF 1,6 / 1,45 / 1,55 en VP.geel 0,7 op 504 dezelfde paren: motor 39/27/34 procent, 2,91 goals, 16 procent van de goals na de 80e, 3,63 kaarten; oude berekening 40/25/35, 2,93, 15 procent, 3,61.
- Winkans blijft op de oude berekening: op 12 paren met 70 wedstrijden elk verschilt het verwachte puntenaandeel gemiddeld 0,037 (samenhang 0,81, helling 0,93). De motor zelf gebruiken zou duizenden wedstrijden van 0,1 seconde kosten.
- Een motorwedstrijd markeert een schot met kanswaarde vanaf 0,22 als grote kans (18 procent van de schoten); sim.groot telt ze, zodat "Waarom deze uitslag?" de regel over gemiste grote kansen toont.
- Lokale routes erbij: /test/vooraf en /test/motorverg (dezelfde paren met oud en motor).

## Tried and ruled out
- Alleen multipliers verhogen voor de slotfase (slotF hoger) gaf geen extra late goals: 13 procent bleef 13 procent. Pas de tactiekwissel van de jagende ploeg hielp.
- Per paar vergelijken met 12 wedstrijden: samenhang 0,05, alleen ruis. Minstens 70 per paar nodig.

## Watch out
- De wekker voor vooraf rekenen is niet met een echte wekker getest, alleen de functie via /test/vooraf. Hij staat achter MOTOR_PROEF, dat alleen lokaal aan kan.
- Verlenging via de server is niet geraakt: 36 bekerwedstrijden (8 met strafschoppen) en 2 oefenwedstrijden waren gelijk aan narekenen, maar geen ervan ging naar verlenging. Play-offs zijn niet gespeeld.
- Bekers, Kerstbeker, supercup en oefenwedstrijden worden niet vooraf gerekend, alleen de competitieronde.
- MOTOR_PROEF valt terug op uit zodra de lokale worker herlaadt; /test/speel met motor:true zet hem weer aan.
- De testclub p2 heeft lokaal fitheid 0 na tientallen testrondes op een dag; "fitheid 0 tegen 74" in Waarom is daar het gevolg van, geen fout van de motor.
