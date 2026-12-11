---
title: "Clubbaas v660: een eigen bericht bij een transfervoorstel"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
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
- Bij een transfervoorstel kan een kort bericht mee: eigen tekst, hoogstens C.VS_ZINMAX (100) tekens. x.zin is het bericht van de bieder, x.zin2 dat bij een tegenbod; bij een nee gaat het mee in de melding vsTerug en komt het in het nieuws (vsterug.zin).
- vsBericht() in server/clubbaas.js schoont op (stuurtekens en < > weg, witruimte samen, afkappen) en geeft null bij een scheldwoord (vies uit naamfilter.js). Bij null gaat het bod of antwoord niet door, voordat er munten opzij gaan.
- C.VS_ZINNEN zijn alleen voorbeelden in een datalist bij het invulveld.

## Tried and ruled out
- Alleen vaste zinnen met een id: gebouwd en getoond, de gebruiker wilde eigen tekst.
- Een meldknop en meelezen door beheer: voorgesteld, de gebruiker koos live zonder.

## Watch out
- Het filter houdt scheldwoorden tegen, geen gemene zinnen zonder scheldwoord. Er is geen meldknop en beheer kan niet meelezen.
- Een bericht verdwijnt met het voorstel (R.vsUren) of uit het nieuws (12 regels).
- .cb-vsform .cb-veld input heeft width:8em; het berichtveld heeft daarom een eigen regel met .cb-vsform .cb-vszinkeuze input.
- Testen: scratchpad zin/api2.js met testclubs sch1 (bieder) en q2; q1-q3 hebben een volle selectie en kunnen niet bieden.
