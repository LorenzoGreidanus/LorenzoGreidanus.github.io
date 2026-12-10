---
title: "Clubbaas: wedstrijdberekening v2 (moe worden, grote kansen, blokken, slotfase, vorm)"
author: LorenzoGreidanus
date: 2026-12-10
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- speelWedstrijd (server/clubbaas.js) rekent sinds v644 met de getallen in SIM (een regel, bovenaan het blok DE WEDSTRIJD). Het resultaat krijgt v: 2, xg, groot, geblokt, eindFit en vorm; een schot krijgt xg, groot en blok. De pagina en de herhaling kijken naar sim.v >= 2, zodat oude bewaarde wedstrijden blijven werken.
- Moe worden: elke vijf minuten zakt de fitheid van wie op het veld staat. Totaal na 90 minuten is R.moe[druk] x SIM.moeTempo x linie x SIM.moeIn (0,75), kwadratisch verdeeld (weinig vroeg, veel laat). Een invaller telt vanaf zijn wissel (s.sinds) en krijgt SIM.vers (5%) op zijn kwaliteit.
- Wisselbeleid kijkt naar de fitheid van dat moment: normaal 85, vroeg 90, vijf 95 en 100. Geen invaller voor de moeiste, dan is de volgende aan de beurt.
- Schot: grote kans met kans grootBasis + grootQ x q (factor 1,9), anders klein (0,75). Blokkans uit z.blok (verdedigers) tegen de schutter; de keeper telt met macht 0,9 in plaats van 1,4. xg = (1 - blokkans) x schotkans; de som komt in de simulatie uit op het aantal goals.
- Slotfase (minuut 80 tot 90, en vanaf 110): wie achter staat valt 1,4 keer zo vaak aan en zijn verdediging telt voor de helft; de leider 1,3 keer; bij een gelijke stand allebei 1,4. Zonder dat laatste steeg het aantal gelijke spelen van 23% naar 27%.
- Vorm: alleen in de competitie (opties.vorm uit d.vorm, ook in /beheer-kans). Laatste drie uitslagen, 1% per zege of nederlaag.
- Afgesteld op de oude cijfers bij gelijke ploegen: 2,96 goals (was 2,97), 23,4% gelijk (was 23,4%), kwaliteit +10 geeft 1,91 punten per wedstrijd (was 1,91). Keeper +10 ging van +0,13 naar +0,10; vier verdedigers +10 van +0,05 naar +0,09; goals in de laatste tien minuten van 12,6% naar 16,3%.

## Tried and ruled out
- Vermoeidheid lineair en alleen via de fitheid: wissels deden dan niets (hooguit 0,01 punt per wedstrijd). Pas met de kwadratische opbouw, verse benen en de twee reparaties hieronder tellen ze (+0,05 met een even goede bank, +0,08 als de basis met fitheid 80 begint).
- SIM.moeIn op 1 (aan het eind even moe als na afloop): dan wint lage druk van hoge druk in de wedstrijd en ook erna, dus kiest niemand hoog meer.
- De slotfase alleen voor wie achter staat: te veel gelijke spelen.
- De keeper nog lichter (macht 0,8) met meer blokken: verdedigers werden er niet belangrijker van.

## Watch out
- Twee oude fouten in de wissels zijn meegerepareerd: een invaller uit een andere linie past voor 0,8 en glipte door de grens 0,79 (nu 0,9), en alleen de eerste moeie spelers werden geprobeerd. Met de oude grens maakten wissels de ploeg zwakker.
- De schutter- en blokkansen gebruiken extra trekkingen uit de rng: dezelfde zaden geven andere uitslagen dan voor v644. Bewaarde wedstrijden veranderen niet, want de sim wordt opgeslagen.
- Meten: de kern staat tussen "const klem =" en "/* Beheer: speel met steeds een ander zaad". Knip dat stuk uit, zet er C en R voor (require van leermiddelen/clubbaas-data.js met window = globalThis) en speel 4000 wedstrijden per proef met vaste zaden. Proeven die telden: gelijke ploegen, kwaliteit +2 tot +20, een tactiekkeuze anders, +10 per plek, fitheid 60 tot 100, bank en wisselbeleid, vorm. De ruis bij 4000 wedstrijden is ongeveer 0,02 punt per wedstrijd.
- In de lokale testliga is de fitheid heel laag (rondes zonder hersteltijd), dus eindFit is daar bijna 0. Dat is de testomgeving, niet de berekening.
- De regel over de slotfase staat als moment (s tactiek, slot 1) in bijna elke wedstrijd; waarom() slaat hem over.
