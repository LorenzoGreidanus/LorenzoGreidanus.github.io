---
title: "Clubbaas v764: tactiekscherm in drie kolommen, wedstrijdplan en motorversie 9"
author: LorenzoGreidanus
date: 2026-12-19
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Het opstellingsscherm heeft drie kolommen (klasse cb-opst3): links de tactiek als keuzelijsten (select data-tks), midden formatie, veld en bank, rechts scout, wedstrijdplan, "Wat nu meetelt" en de meters. Plankaarten, Stel bij en de tabbladen zijn weg. De gebruiker wees een eigen systeem (stijlenwiel, kaarten) af en wilde de opzet van een klassieke voetbalmanager.
- Vanaf 1200 breed staat het veld rechtop (veldStaand), omdat de middenkolom dan smal is.
- Motorversie 9: dekking (zone, man) en tackelen (voorzichtig, normaal, hard) als nieuwe tactiekkeuzes met neutrale standaard. DEK9 = duel 1.3, ver 1.06, moe 1.15; TA9 voorzichtig duel 0.8, fout 0.75, kaart 0.8; hard duel 1.3, fout 1.25, kaart 1.15.
- Wedstrijdplan (tm.wedplan): rust { als, plan } en hooguit drie wissels { m 46 tot 85, uit, in }. De server stuurt ze alleen mee als ze zijn ingevuld (ploeg[k].plan en ploeg[k].rust), zodat oude wedstrijden gelijk blijven.
- Een geplande wissel gaat voor op het wisselbeleid: wie in het plan staat wordt niet eerder gewisseld en valt niet eerder in.
- bewaarOpstelling heeft een volgnummer: een antwoord op een oudere versie vervangt opst niet meer.

## Tried and ruled out
- Eerste afstelling tackelen (hard fout 1.6, kaart 1.3): hard verloor (1,24 punten per wedstrijd), voorzichtig won (1,50). Overtredingen kosten meer dan de duelwinst oplevert.
- Geplande wissel zonder voorrang: het wisselbeleid haalde de invaller op 62 minuten al binnen, waardoor het plan stil verviel.

## Watch out
- Gemeten met 600 wedstrijden per keuze: standaard 1,41; man 1,38; hard 1,35; voorzichtig 1,32; man met hard 1,51 (1,9 kaarten per wedstrijd, lagere fitheid). Dat is de sterkste combinatie.
- De keuzelijst "erin" moet dezelfde bank tonen als snap() op de server: eerst wie niet kan spelen eruit, dan de zes besten.
- De scout meldt dekking en tackelen nog niet; de lijst delen in de scoutroute is vast.
- motor-v9.js in de scratchpad is de kopie voor de volgende vergelijking; gelijk8.js vergelijkt versie 8.
- De opmaak van v761 tot v763 (cb-tkbreed, cb-plankaarten) staat nog in clubbaas.css maar wordt niet meer gebruikt.
