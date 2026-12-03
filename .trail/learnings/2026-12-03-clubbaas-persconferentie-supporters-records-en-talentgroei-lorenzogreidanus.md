---
title: "Clubbaas: persconferentie, supporters, records en talentgroei door vragen"
author: LorenzoGreidanus
date: 2026-12-03
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Persconferentie (Clubbaas): geen vrije tekst. De leerling kiest per blok (begin, kern, slot) uit vaste zinnen in C.PERS (clubbaas-data.js), per uitslag w/g/v; de liga bouwt de zin zelf met C.persZin en bewaart hem in pers:<div> voor de laatste ronde. In de krant onder het verslag en in de zijkolom Persruimte.
- Talenten (jeugd) groeien door spelen en door goede antwoorden: elke R.jeugdVraagPer goede antwoorden een punt voor het talent dat het verst van zijn plafond is (tm.talentV).
- Supporters: tm.fans, na elke competitiewedstrijd C.fansNa (w +6%, g +1%, v -4%, derbyzege +5%). Geen munten, alleen beleving: stadionkaart en toeschouwers in het verslag (via snap.fans).
- Clubrecords in tm.rec, bij de eerste keer opgebouwd uit de geschiedenis (alleen topscorer per seizoen, dus aller tijden is een benadering).

## Tried and ruled out
- Vrije tekst met woordfilter en goedkeuring: de gebruiker wilde geen misbruik, gekozen voor zinnen samenstellen uit blokken.
- Een aparte jeugdopleiding erbij: die bestond al (2 talenten per seizoen); alleen de groei door vragen toegevoegd.

## Watch out
- De toeschouwerszin verschijnt pas als de thuisclub een nieuwe snap met fans naar de liga stuurde.
