---
title: "Clubbaas v806: snelheid en schieten tellen vanaf seizoen 2"
author: LorenzoGreidanus
date: 2026-12-26
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
---

## Decided
- Vanaf seizoen 2 (motorversie 11) hebben de trainingen snelheid en schieten een eigen effect. De server stuurt ze mee als ploeg.tv en ploeg.ts. Schieten maakt elk eigen schot gevaarlijker (niet bij strafschoppen), snelheid laat veldspelers harder lopen en vaker een duel of steekbal winnen. In versie 10 telden ze allebei half mee, alleen voor de aanvallers.
- Gemeten over 800 wedstrijden, een training op niveau 6 tegen een gelijke club zonder: snelheid 1,62 en schieten 1,61 punten per wedstrijd, zonder training 1,36. Eerder dezelfde dag, met andere wedstrijden: passen 1,63, verdedigen 1,57, keepen 1,48, zonder 1,38.
- Seizoen 1 blijft precies gelijk. De vaste wedstrijden van versie 4 tot en met 11 zijn niet opnieuw gemaakt: zonder ts en tv verandert er niets.

## Tried and ruled out
- trS 0,6, trV 0,3 en trD 0,6: te weinig effect voor schieten. Het zijn nu 1,15, 0,35 en 0,8.

## Watch out
- Versie 11 mag alleen nog zo worden aangepast tot de eerste wedstrijd van seizoen 2. Daarna hoort elke wijziging in een nieuwe versie.
- Zijn beide clubs op alles niveau 12, dan vallen er ongeveer 3,3 goals per wedstrijd in plaats van 2,7.
- Het venster Waarom deze uitslag (clubbaas-uitleg.js, trainApart) telt ts en tv zelf mee: ze zitten vanaf versie 11 niet meer in pf.
- Het verschil tussen een ver getrainde en een achterlopende club wordt groter: alles op 10 tegen alles op 2 wint 86% in plaats van 76%, alles op 6 tegen alles op 3 wint 61% in plaats van 51%.
