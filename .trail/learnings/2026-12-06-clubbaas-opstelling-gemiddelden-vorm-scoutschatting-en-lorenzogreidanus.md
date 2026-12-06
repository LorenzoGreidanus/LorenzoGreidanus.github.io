---
title: "Clubbaas opstelling: gemiddelden, vorm, scoutschatting en bewaarde opstellingen (v582)"
author: LorenzoGreidanus
date: 2026-12-06
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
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
- Opstelling krijgt tegels in .cb-opststats: gemiddelde basis (per linie, selectie, "Zonder X" bij geblesseerd/geschorst), scoutschatting van de tegenstander (scoutRapport.gem {laag,hoog}, marge [0,5,4,3,2,1][niveau] +1 bij geheim), vorm (W/G/V) en fit.
- Vorm-chips komen uit liga.programma (alle gespeelde competitierondes van het seizoen), zodat oude wedstrijden meetellen. Het kwaliteitslijntje komt uit server tm.vormlijst (max 30, gekoppeld op dag) en bestaat pas vanaf v582: oude basis is nooit bewaard.
- tm.vorm is de logovorm; daarom heet de lijst vormlijst.
- Bewaarde opstellingen: tm.opstSets max 3 via POST /opstsets {actie bewaar|weg, naam, nr}, naam door vies(). Bewaren post eerst /opstelling zodat de server de actuele basis pakt.
- Vergelijkkaart bij een gekozen speler (data-ruil), advies zwakste linie bij verschil >= 6, legenda voor ringkleuren.
## Watch out
- .cb-tel span{display:block} stapelt chips: gebruik .cb-tel .cb-vormrij.
- zwakLinie-advies is niet getest: geen testclub had een gat van 6.
