---
title: "Clubbaas: academie twee plekken, beide oefenwedstrijden kijken, doel wijzigen tot een datum (v609)"
author: LorenzoGreidanus
date: 2026-12-08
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
- Academie: R.academiePlekken(niveau) geeft 2 vanaf niveau 3, anders 1. Server telt spelers met academie > nu; de kaart toont elke bezette plek en de keuzelijst zolang er een plek vrij is.
- Oefenwedstrijden: de liga geeft in het oefenrecord van een club `vorige` mee (de eerdere wedstrijd van dezelfde dag, zonder eerder/vorige). tm.oefen.vorige komt daaruit; de oefenkaart toont per wedstrijd een regel met eigen kijkknop (data-kijk="oefen:<sleutel>"), /oefenwed?sl= haalt hem op.
- Seizoensdoel: R.doelKan(gespeeld, t) is waar tot en met speelronde R.doelTot, of tot en met de dag R.doelOpenTot ('2026-12-12', eenmalig venster). Server en client gebruiken dezelfde functie. De doelkaart zegt dat je doel is hoe je wint met je club (vak .cb-doelwin).
## Tried and ruled out
- `vorige` alleen in de club opbouwen in oefenGespeeld: de club die uitnodigt hoort pas bij het volgende laden van een wedstrijd en krijgt dan alleen de laatste, dus de eerste ging verloren.
## Watch out
- Lokaal is er geen route om oefenwedstrijden van vandaag te wissen: na twee wedstrijden een ander paar testclubs nemen (oefen3.js A B).
- Testclubs hebben vaak geen szRonde; de datumgrens van het doel is met node op R.doelKan getest, niet via de server.
- Na 12 december kan doelOpenTot blijven staan; het venster sluit vanzelf.
