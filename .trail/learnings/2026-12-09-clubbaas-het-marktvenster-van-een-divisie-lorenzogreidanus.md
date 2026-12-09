---
title: "Clubbaas: het marktvenster van een divisie met een vast eindmoment (v622)"
author: LorenzoGreidanus
date: 2026-12-09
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
Het eigen marktvenster van een divisie (DIVMARKT in server/clubbaas.js) kan een vast eindmoment hebben: dicht (ms). Staat dat er, dan telt het in plaats van het aantal speelrondes: inDiv kijkt naar de klok, marktDicht en venster.totDag geven dat moment, en de client schrijft "open tot <dag> om <uur>". Divisie 2 sluit zo op vrijdag 18 december 2026 om 16.00 uur.

## Tried and ruled out
Het veld tot in DIVMARKT lezen als het eind van de markt: dat is alleen de uiterste dag waarop de regel nog mag ingaan. De markt zelf liep over rondes (lg.divOpen[div].tot = ronde + rondes) en zou na vijf speelrondes sluiten.

## Watch out
Speeldagen zijn dinsdag, donderdag en zaterdag om 12.00 uur; reken na op welke dag een aantal rondes uitkomt voor je een datum noemt. Veilingen eindigen nooit na marktDicht (laadVeil kapt af), dus een eindmoment kort ook lopende veilingen in.
