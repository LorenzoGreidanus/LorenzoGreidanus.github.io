---
title: "Clubbaas v759: motorversie 7 met plan B, eerste invallers, winkans met de motor en klokmelding in beheer"
author: LorenzoGreidanus
date: 2026-12-19
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
---

## Decided
- Motorversie 7 (CBMOTOR.VERSIE 7, OUDSTE 4; N7). Plan B telt echt: planNu[k] wordt 'aan' of 'ver' zodra plan B na een uur ingaat. PA en PV krijgen dan V7 = { pbAan 1.6, pbAanV 0.75, pbVer 1.6, pbVerA 0.7 }. Gemeten bij gelijke ploegen (2000 per keuze): aanvallen bij achterstand alsnog een punt 29% (was 22%), verdedigen bij voorsprong winst gehouden 85% (was 79%), allebei +0,09 punt per wedstrijd.
- De slotfase is niet aangepast: 16 tot 17% van de goals valt vanaf minuut 80, in de motor en in de oude berekening.
- Eerste invallers: tm.eersteWissel (hooguit zes ids, in de volgorde van de leerling) -> opzet z.eerst -> ploeg[k].eerst (plekken op de bank), alleen meegestuurd als er iets gekozen is. De motor (wissel) neemt de eerste keus van die linie, ook als hij minder goed is. Geen versiesprong nodig: zonder ploeg.eerst rekent de motor als voorheen.
- Winkans in beheer: /beheer-kans met motor: { i, van, n } rekent een paar na met speelMotor (kansMotor, hooguit 8 per aanroep) en geeft kale tellingen. Beheer vraagt 6 per keer, de paren om beurten, tot 48 per paar; een rij toont de motor vanaf 12.
- Gemeten op 60 willekeurige paren: de oude berekening wijkt gemiddeld 8 procentpunt af van de motor (thuisvoordeel +0,08 en kwaliteit 1,18 keer zo zwaar in de motor).
- Klok: lg.klokLog (laatste 20). klokNoteer(nu) voor het werk van de wekker (speelmoment meer dan twee minuten te laat), klokNoteer(nu, true) erna (alsnog gespeeld), klokFout bij een ronde die met een fout stopt, en een regel als klokNakijken de wekker goedzet. /beheer-lijst geeft klok: { nu, open, wekker, log }.
- Waarom deze uitslag: bij sim.motor geen tegenFactor-regels en geen schoten uit procenten meer; wel spelhervattingen, schoten van ver (meer dan 20 meter), kansen na een uur, scorende invallers en een regel met schoten, grote kansen en verwachte goals van beide ploegen.
- Scoutkaart: blok met wat openbaar is (plek, punten, vormreeks uit d.vorm via tegen.reeks, goals per wedstrijd). Wat ze gaan spelen blijft achter de scout.
- Intro: de keeper (plek 7) in het keeperstenue van de club, zelfde keuze als in de speler.

## Tried and ruled out
- De oude winkans omrekenen met een rechte lijn (0,077 + 1,18 x verschil): de fout zakt maar van 8 naar 7 punt. Per paar wijkt de motor af door formatie en tactiek, dus echt narekenen.
- V7 met 1,22 en 0,88: effect binnen de ruis. Het venster is kort (minuut 60 tot 80, daarna jaagt wie achter staat toch al).
- Rekentijd bij Cloudflare aanpassen: GraphQL durableObjectsPeriodicGroups gaf over 15 tot 19 december nul exceededCpuErrors; wekkers met vooraf rekenen duurden gemiddeld 1,5 s voor vier wedstrijden.

## Watch out
- De wrangler-token verloopt; npx wrangler whoami ververst hem. Het account-id haalt het script zelf op via /accounts.
- Beheer lokaal testen: localStorage lg-beheer op een nepwaarde en fetch naar /api/beheer/<x> omleiden naar /api/clubbaas/test/beheer-<x> (scratchpad beter/bh.js).
- De kerst- en bekerroute van de winkans keren vroeg terug als het toernooi klaar is; beheer stopt het narekenen als het antwoord geen motor: true heeft.
- gelijk.js, gelijk5.js en gelijk6.js vergelijken met motor-v4/v5/v6.js; motor-v7.js staat klaar voor de volgende wijziging.
