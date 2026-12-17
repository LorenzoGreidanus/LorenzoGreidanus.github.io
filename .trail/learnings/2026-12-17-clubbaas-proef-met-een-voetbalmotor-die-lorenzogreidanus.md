---
title: "Clubbaas: proef met een voetbalmotor die zelf de uitslag bepaalt"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- Proef gedaan (niets live, niets gecommit): kan de voetbalmotor de wedstrijd zelf bepalen in plaats van de server? De motor heeft daarvoor een vrije stand: inv.vrij = { kw: [[11], [11]], P: {...} }. Geen afspraken, de motor schiet zelf (schiet) en telt score, schoten, opDoel en xg.
- Kwaliteit telt nu op drie plekken: balverlies van de man met de bal tegen het gemiddelde van de tegenstander (mBal), schutter tegen keeper (mSchot) en loopsnelheid (mSnel). Afgesteld met P = schot 2, xg 3.5, eind 0.4, bal 0.45, blok 0.5, mSchot 1.5, mBal 1.5 en twee helften van 250 seconden.
- De motor rekent nu in elke browser gelijk: geen Math.hypot, Math.pow of Math.sin meer, alleen wortel en gewone bewerkingen (lang, macht). Acht wedstrijden in node en in Edge gaven dezelfde vingerafdruk van het hele spoor.
- Meetscripts in de scratchpad, map vrij: verg.js (server tegen motor, per proef), diag.js (waar is de bal), gelijk.js (node tegen browser). De serverkern komt uit sim/maak.js met opzet erbij geexporteerd.

## Tried and ruled out
- Een helft van 180 seconden: te weinig schoten (15 in plaats van 23). Met 250 seconden per helft komt het uit op 21.
- Een afwijking van een decimaal in een op de zeven afstandsberekeningen veranderde geen van acht wedstrijden; een afwijking van 1e-12 veranderde er twee. De kans is klein maar niet nul, dus exact rekenen blijft nodig.

## Watch out
- p.stun kan net onder nul uitkomen (-1,6e-16) en is dan waar: de speler besliste nooit meer en het spel viel stil. Altijd vergelijken met > 0.001.
- Uitkomst bij gelijke ploegen klopt redelijk (2,71 goals tegen 2,96, 26% gelijk tegen 23%). Kwaliteit +5 klopt (1,71 tegen 1,68 punten per wedstrijd), +10 en +20 zijn in de motor te sterk (2,11 tegen 1,92 en 2,53 tegen 2,29).
- Verdedigers en middenvelders tellen in de motor bijna niet (+10 geeft 1,46 en 1,43 tegen 1,58 en 1,66 op de server): er is nog geen duel tussen twee spelers waarin de verdediger meetelt.
- Tactiek is in de motor nog niet in balans: hoge druk 1,70 en hoge linie 1,67 punten per wedstrijd, lage druk 1,13 en diepe linie 1,00, terwijl de server alles rond 1,46 houdt. Fitheid, moe worden, wissels, kaarten, blessures en spelhervattingen zitten niet in de vrije stand.
- Safari en Firefox zijn niet getest: die staan niet op deze computer.
