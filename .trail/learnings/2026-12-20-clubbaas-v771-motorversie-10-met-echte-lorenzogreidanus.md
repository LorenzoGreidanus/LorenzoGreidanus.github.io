---
title: "Clubbaas v771: motorversie 10 met echte momenten en de review van heel Clubbaas"
author: LorenzoGreidanus
date: 2026-12-20
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
---

## Decided
- Motorversie 10 (N10, CBMOTOR.VERSIE 10) brengt realisme in het vrije spel. Alles staat achter N10, dus versie 9 en lager spelen bit voor bit gelijk (gelijk9.js en een volledige framevergelijking voor v4 tot v9).
  - Een pass gaat naar een punt dat de ontvanger haalt. De trek van het eindpunt naar de voet gebeurt alleen als die dichtbij is, en de sprintsnelheid is begrensd.
  - Nieuwe fouten: misPass (hoe 'pass'), een slechte aanname die van de voet springt, uitglijden (ongeveer 1 per wedstrijd) en een keeper die loslaat met rebound en dubbele redding.
  - Nieuwe acties: de keeper plukt een voorzet, de laatste man doet een sliding op een steekbal, en paal en lat met terugspringende bal.
  - Een schot naast gaat meestal net langs de paal, ongeveer 25% over de lat (ev.over). Een misser gaat niet meer door de doelmond.
- Balans v10, 1500 wedstrijden: 2,73 goals, 22,6 schoten, 73 tegen 70 wint 41 tot 44% en verliest ongeveer 29%.
- Alleen in beeld (clubbaas-speler.js, met zaadje):
  - fouten krijgen een naam, en de bedoelde ontvanger een rode stippelring (.mis);
  - rakelings naast (.baalt, met handen op het hoofd);
  - de reddingsstijl volgt wat de motor deed;
  - schaar, panna en langs twee man;
  - juichers en balers;
  - per helft een herhaling van de mooiste bijna-goal;
  - routinekreten klein, en geen kreet als het commentaar binnen 1 s hetzelfde zegt.
- De review van heel Clubbaas (gamedesign, UX, QA): 75 bevindingen bevestigd en uitgevoerd in vier rondes, zonder functies te schrappen.
  - Eén begeleider tegelijk; de rondleiding start via een knop.
  - Wat nu? toont alle taken, gesorteerd op deadline.
  - Rood is voor actie, blauw voor nieuw.
  - Training heeft een eigen subscherm onder Team.
  - Lange schermen zijn ingeklapt.
  - Op de telefoon staan keuzes bovenaan.
  - bekerRonde(clubs, nr) noemt bij meer dan 32 clubs rondes op nummer.
  - Een geplande keeperwissel mag alleen met een keeper; de server zet dat af in opzet en /opstelling.
- De krant blijft op zijn plek (de gebruiker besliste dat). De groep Club houdt zijn naam.

## Tried and ruled out
- Het beoordelingsgesprek overslaan voor nieuwe clubs: dan mist de docent een beoordeling. Het is nu een rustige taak.
- Club hernoemen naar Mijn club: dat maakt de krant daar minder vindbaar.
- Rakelings naast meten waar de bal de doellijn kruist: veel missers gingen door de doelmond. Dat is nu in de motor opgelost; de kijker meet waar de bal stilligt.

## Watch out
- De oude gedeelde klasse cb-tijdlijn is gesplitst in cb-clubtijdlijn, cb-planlijst en cb-schuif. Hergebruik geen klassen over componenten heen.
- tekenTraining heeft een vangnet voor een oude clubbaas.html uit de cache zonder section cb-training.
- Elke uitkomstwijziging van de motor hoort achter een nieuwe motorversie zodra v10 live staat.
