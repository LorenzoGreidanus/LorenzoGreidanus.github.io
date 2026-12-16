---
title: "Clubbaas v724: stadion 5 tot 7 als ronde kom, trainingshal en intro met het nieuwe stadion"
author: LorenzoGreidanus
date: 2026-12-16
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas-teken.js
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Trainingscomplex 6: R.maxTraining(6) = 12 (R.trainingMax 12), vierde trainingsplek; niveau 11 kost 1100, 12 kost 1250. De balkjes (pips) tonen twaalf vakjes zodra het kan.
- stadionSvg (clubbaas-teken.js): niveau 1 tot 4 ongewijzigd; vanaf niveau 5 een ronde kom (functie kom): ring met ronde hoeken, twee ringen stoelen, achter hoog en voor lager (fac), dak; 5 dak achter plus vier masten, 6 dak rondom met lampen, 7 lichtkrant, band in clubkleur en twee schermen. De kom heeft een eigen schaal (SC 0.86, OY 88, ZS 0.92).
- complexSvg niveau 6: de krachthal wordt een hal met een gebogen dak in een stuk (twee helften, drie spanten, glazen kopgevel); geel licht bij vier trainingen.
- Herhaling (tekenStadion in clubbaas-speler.js): krijgt stadionEcht(w) (tot niveau 7); stadionNiv(w) blijft tot 5 voor de opmaak (klasse niv, --rij). Niveau 6: hogere tweede ring en lampen onder de dakrand in plaats van masten; 7: wand en dakrand in clubkleur, borden in clubkleuren.
- Intro (clubbaas-intro.js): o.niv tot 7. 6 en 7 hebben dezelfde maten als 5, want de cameravlucht en de doelpunten zijn daarop afgesteld. 6: geen masten, vier schijnwerpers op het dak met dezelfde bundels, lampen op elk segment. 7: lichtkranten (dakrand, wand tweede ring, borden, kroon van de gevel) in helder(hex(k1)) en helder(hex(k2)) met goud. De Kerstbeker speelt op niveau 7.

## Tried and ruled out
- Stadion 6 en 7 als hogere versie van de rechte tribunes van niveau 5 (tweede balkonband, dichte hoek): de gebruiker vond alles na niveau 4 lelijk en niet lijken op de herhaling.
- Het dak van de hal in zes losse plakken: gekarteld, de gebruiker vond het lelijk.
- De lichtkrant in de intro in kleur A: A is bij een donkere clubkleur al naar paarsblauw gemengd, dus donkerrood werd roze. Zonder masten en bundels oogde het stadion doffer dan het oude.

## Watch out
- In de herhaling valt bijna het hele stadion buiten beeld: van niveau 6 en 7 zie je daar alleen de borden en dat de mast weg is.
- De tijdelijke testpagina voor de intro (scratchpad intro/maakpagina.js) heeft een paar seconden nodig voordat wrangler hem serveert; stad7.js wacht daarom 4 seconden.
- window.CBTESTNIV in stadionEcht is een testhaak voor het niveau in de herhaling.
- De clubnaam staat in de kom op het dak (stadionNaam of naam); spandoeken en vlaggen bij een reeks zijn er vanaf niveau 5 niet meer.
