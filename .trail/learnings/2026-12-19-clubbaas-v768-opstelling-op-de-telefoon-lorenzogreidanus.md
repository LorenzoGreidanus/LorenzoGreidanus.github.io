---
title: "Clubbaas v768: opstelling op de telefoon in tabbladen, brede pagina"
author: LorenzoGreidanus
date: 2026-12-19
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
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
- Op telefoon en tablet (tot 900 breed) heeft het opstellingsscherm vier tabbladen (cb-mtabs, data-mtab op cb-opst3): Opstelling, Tactiek, Plan, Scout. Alleen opmaak verbergt de rest; de klik zet het attribuut zonder opnieuw te tekenen. Op een breder scherm is de balk verborgen.
- Tactiek toont links plus de meters (cb-mmeters) bovenaan; Plan toont het wedstrijdplan en "Wat nu meetelt"; Scout de rest van de rechterkolom.
- De assistent (details cb-assist) is inklapbaar, keuze in localStorage cb-assist; op een telefoon standaard dicht.
- De cijfers boven het veld zijn een smalle strook; op een telefoon drie vakjes zonder de linies.
- Vanaf 1400 breed is het spel tot 1640 breed (main.wrap.breed:has(#cb) en .cb); vanaf 1200 is het veld 560 breed met gezichtjes van 46.
- Titelsterren: straal max(3.2, maat * 0.13).

## Tried and ruled out
- De keuze van de assistent onthouden via het toggle-event: dat vuurt ook bij het eerste tekenen. Nu bij de klik op de kop.
- Alles onder elkaar op de telefoon: 7.200 pixels lang met het veld op 2.800.

## Watch out
- Een regel met drie klassen en een element (.cb-opst3 .cb-opststats>.cb-tel>div) wint van een verbergregel met drie klassen; daarom staat daar !important.
- Elke pagina van het testscript heeft een eigen opslag: onthouden keuzes test je binnen een pagina met location.reload.
- Alleen het opstellingsscherm is voor de telefoon verbouwd; clubhuis, transfers, stand en krant niet.
