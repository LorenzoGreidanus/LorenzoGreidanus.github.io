---
title: "Clubbaas: voetbalmotor voor de herhaling achter een schakelaar"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- De herhaling krijgt een voetbalmotor in een eigen bestand, leermiddelen/clubbaas-motor.js (CBMOTOR.reken). Hij rekent de hele wedstrijd een keer vooruit (20 beelden per seconde, in meters, vast zaad) en geeft een spoor terug met 22 spelers, de bal en gebeurtenissen. De speler vraagt per beeld MO.op(tijd).
- De motor staat achter een schakelaar: ?motor=1 in het adres of localStorage cb-motor = 1. Zonder schakelaar wordt clubbaas-motor.js niet geladen en loopt de oude herhaling ongewijzigd. Niets hiervan is live gezet.
- De server bepaalt de momenten (wie, wanneer, waar, afloop). De motor speelt vrij tussen de momenten en stuurt ernaartoe: vlak voor een kans krijgt de aanvallende ploeg de bal, en de aanval start pas op het laatste moment dat hij nog haalbaar is (opdracht + aanvalTijd). Lukt het niet, dan wordt alleen de opbouw gerekt (hoogstens 3,5 seconde).
- Tijdcontract van een kans blijft: schot op f = 0,6, bal binnen op f = 0,68. Effecten en geluid hangen daaraan.
- De oude code blijft tekenen: keeperduik, kreten, kaart, wissel, strafschoppen, spelhervattingen. De motor levert daar de looplijnen (stukPlekken heeft dezelfde plekken als de speler).
- Nieuwe situaties uit de motor: ingooi, een-tweetje, counter (alleen als de andere ploeg echt de bal had), kopduel, tackle, keeper raapt op. De speler toont ze als kreet via MO.ev.
- Meten gaat met scratchpad motor/proef.js (40 verzonnen wedstrijden in node), motor/meetc.js (sprongen per beeld in de browser) en motor/heel.js (hele wedstrijd, kreten en fouten).

## Tried and ruled out
- De aanval meteen starten bij het begin van de opbouw: de ploeg liep dan seconden lang in een rechte lijn naar het doel. Vrij rondspelen tot het laatste moment oogt als voetbal.
- De herhaling echt laten afspelen in headless Edge om te meten: de klok loopt daar niet door. Stap voor stap w.t zetten en twee keer requestAnimationFrame wachten werkt wel.
- De oude vlag s.counter gebruiken voor de kreet Counter: die staat bij de helft van de kansen aan. De motor bepaalt het nu zelf.

## Watch out
- Het motorblok haalt velden van rust-stukken weg; klok0 en klok1 moeten blijven, anders staat de klok op 0:00.
- hervat() mag de bal niet verplaatsen naar de speler: laat hem rollen met trap(), anders verspringt de bal.
- Een kaart direct na een kaart: de bal moet over het halve veld. De pass mag daar 1,1 seconde duren.
- De herhaling van een goal is een ander shot: daar is st.snap bewust aan, dat is geen fout in de sprongmeting.
- Een schutter die al rood heeft komt alleen in de verzonnen proefwedstrijden voor; de motor pakt dan de voorste man.
- Nog niet gedaan: oude bewegingscode opruimen, camera en beeld aanpassen, testen op een echte telefoon.
