---
title: "Clubbaas 2.2: nieuwe krant, Competitie, agenda en eigen iconen"
author: LorenzoGreidanus
date: 2026-12-23
branch: Live-branch
cost: { minutes: 9, tokens: 42812 }
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-atelier.js
  - leermiddelen/clubbaas-boek.css
  - leermiddelen/clubbaas-boek.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas-updates.html
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.html
---

## Decided
- Krant (clubbaas-krant.js), Competitie (clubbaas-competitie.js) en agenda (clubbaas-agenda.js) laden pas met update 2.2 open. Met 2.2 dicht tekenen de oude schermen. Ontwerpen zijn door de docent goedgekeurd.
- De Competitie heeft drie schermen: Stand, Wedstrijden (Per ronde en Agenda) en Beker. Alles van de oude vier tabbladen heeft daar een plek.
- Eigen iconen in clubbaas-iconen.js. ic(oud, naam, maat) geeft met 2.2 open het icoon en anders het oude teken.
- Betere koppen (server/clubbaas-koppen.js) alleen voor artikelen van na het opengaan. Kwetsende zinnen zijn weg.
- Wie na speelronde 6 instapt, speelt alleen de rondes die er nog zijn (pastNog). Met een heel programma begon seizoen 2 niet op tijd.
- Nieuwe clubnamen gaan door clubnaamFout: Latijnse letters met accenten mogen, andere schriften en emoji niet. Bestaande namen blijven staan.
- De docent mag een tegengehouden reden bij de tip toch plaatsen.
## Tried and ruled out
- Extra speeldagen voor een late club: dat gaf iedereen zes speeldagen per week.
- Maandkalender en aftelklok in de agenda: vervangen door de week en een gewone tijd.
- Iconen als eenkleurige vormen of penningen: de inktlijn past bij de clublogo's.
## Watch out
- server/clubbaas.js importeert clubbaas-koppen.js, clubbaas-ronde.js en clubbaas-agenda.js: die moeten mee in de commit.
- Grotere letters vergroten alleen de inhoud van een venster, niet het venster.
- Prestaties en schorsingsberichten kunnen nog iets verklappen van een wedstrijd die je niet bekeek.
