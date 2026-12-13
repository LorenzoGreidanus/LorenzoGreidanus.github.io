---
title: "Clubbaas v682: extra speeldagen per divisie"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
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
- Extra speeldagen gelden per divisie (v682). komend(d, vanaf) in server/clubbaas.js geeft het schema van een divisie vanaf de eerstvolgende speeldag, met een lege ronde op elke extra dag (geen dinsdag, donderdag of zaterdag) zolang de divisie minder rondes over heeft dan het seizoen nog duurt. Aanleiding: divisie 1 heeft zes rondes minder dan divisie 2, was op 9 februari klaar en had daarna zes keer Vrij.
- Alles wat de volgende ronde van een divisie nodig heeft, gebruikt komend(d)[0]: spelen, het programma, de tegenstander, het voorspelspel, de vooruitblik en de voorbeschouwing. plan(d.rest) blijft voor het tellen van rondes (werkRondes, titelstrijd).
- In spelen is het komend(d, nu - 3600000): om 12.00 uur geeft volgendeWedstrijd(nu) al de volgende dag, een uur eerder de dag van nu.
- Een rij in het programma waarop de hele divisie niet speelt heeft rust: true; Mijn programma laat die rijen weg en zet er een regel onder.
- Op zo'n dag schrijft de krant voor die divisie alleen transfernieuws, de vooruitblik en de lezersvraag.

## Tried and ruled out
- Het aantal vrije dagen van divisie 1 verkleinen: kan niet, de divisie heeft zes rondes minder. Ze vallen nu op de extra dagen in plaats van aan het eind.
- De vriendschappelijke wedstrijd op een rustdag weghalen: niet gedaan, dat verandert de munten.

## Watch out
- /test/speel (alleen lokaal) neemt op: "jjjj-mm-dd" om een ronde op een gekozen dag te spelen; zo is een extra dag na te spelen.
- De rondenummers in het programma van de kleinere divisie verspringen op de overgeslagen dagen.
- De zin over drie woensdagen boven Mijn programma is niet aangepast.
