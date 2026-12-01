---
title: "Clubbaas live op het bord, prestaties en geschiedenis (v506)"
author: LorenzoGreidanus
date: 2026-12-01
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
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
- Bord: clubbaas.html?bord=1 zet bordModus; club is een lege stub (naam, nieuws, jobs, spelers, bekers), laad() wordt overgeslagen. Liga /bord geeft divisies, volgende en de topper uit krant:<div> (eerste verslag met wed). Een nieuwe topper (minder dan 3 uur oud) speelt vanzelf af; elke 20 s opnieuw kijken.
- Prestaties: PRESTATIES in server/clubbaas.js en in de pagina (met teken). club.prestatie(id) een keer per club, nieuws soort prestatie. Reeksen in tm.reeks (nul, ong). tm.goedTotaal telt goede antwoorden.
- Geschiedenis: seizoenKlaar bewaart lg.einden (laatste 4) met per club div, plek (met computerclubs), punten en doelen; /uitslag geeft einden voor die club mee; de club zet ze in tm.geschiedenis met topscorer en grootste zege uit tm.dit (scorers in de uitslagen).
## Tried and ruled out
- De knop naar het bord in de krant: de gebruiker wil hem in de stand.
## Watch out
- Een .cb-kaart met display:grid negeert het hidden-attribuut; het wachtkaartje op het bord gebruikt style.display.
- Prestaties en geschiedenis tellen vanaf v506, niet met terugwerkende kracht.
