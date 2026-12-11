---
title: "Clubbaas: zien wie doorgaat in de beker (v652)"
author: LorenzoGreidanus
date: 2026-12-11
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
In het knock-outschema van de bekers krijgt de winnaar een goudkleurig label: door, in de finale winnaar, in de troostfinale derde (bekerClub krijgt een vierde argument label; koKolommen, troostBlok en bekerWed geven het mee). Vetter en grijzer alleen was niet te zien. In de poules van de Kerstbeker zijn plek 1 en 2 al voor de eerste wedstrijd gemerkt met een gouden nummer (nogNiet in kerstHtml), met de regel eronder wie er doorgaan.

## Tried and ruled out
Voor de eerste poulewedstrijd al het label "gaat door" bij een club zetten: iedereen heeft dan 0 punten, dus de volgorde zegt niets. Alleen de plekken zijn gemerkt.

## Watch out
De server geeft door per tabelregel pas mee als er een poulewedstrijd gespeeld is (pouleBegonnen in kerstOverzicht). Testen zonder gespeelde wedstrijden: scratchpad bekerkiek-voor.js (zet kerstnep16 terug op nul). Supercup en play-offs roepen bekerClub zonder label aan en tonen dus geen label.
