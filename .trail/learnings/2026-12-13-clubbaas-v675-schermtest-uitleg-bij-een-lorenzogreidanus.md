---
title: "Clubbaas v675: schermtest, uitleg bij een fout antwoord, cadeau-inhoud naar de server, startscherm"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/bank-aard.js
  - leermiddelen/bank-eco.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - leermiddelen/stad-vragen/aard.json
  - leermiddelen/stad-vragen/bio.json
  - leermiddelen/stad-vragen/burg.json
  - leermiddelen/stad-vragen/eco.json
  - leermiddelen/stad-vragen/eng.json
---

## Decided
- Schermtest: `node server/test-clubbaas-scherm.mjs` (lokale worker op 8787, Edge op 9222). Opent elk scherm, beantwoordt een vraag, doet een bod, slaat het tenue op en meet zes schermen op 375 breed. Draaien voor elke release naast test-clubbaas.mjs.
- De inhoud van de kerstcadeaus staat alleen in server/clubbaas.js (KERSTCADEAUS). De pagina hoort titel en tekst pas na het uitpakken. Moet er een speler gekozen worden, dan antwoordt /cadeau met { kies, plus, titel }.
- Het cadeau van vandaag staat als pakje in de kop (tekenBalk) zolang het dicht is. De gebruiker wilde eerder geen kaart in het clubhuis; het pakje koos hij later zelf.
- Uitleg na een fout antwoord: maak-stadvragen.js schrijft stad-vragen/waarom-<vak>.json uit de w bij de vragen en uit waarom/<vak>.json. De server stuurt bij een fout koos en waarom mee. Ruim 10.000 van de 14.000 vragen hebben zo'n zin.
- maak-stadvragen.js slaat een echte dubbele over: dezelfde vraag, hetzelfde goede antwoord, hetzelfde niveau, zonder plaatje. Dat waren er vier. De bron is niet aangeraakt.
- Zestien vwo-vragen in de blokken AARD_VWO (bevolking) en ECO_VWO (vraag en aanbod).
- De eerste stappen hebben een vierde stap (weekdoel) en een beloning van R.startBeloning munten via /startklaar, alleen in de eerste 21 dagen.
- Een nieuwe club kiest elke kleur zelf en een logovorm zonder kosten (STARTVORMEN). De server laat alleen vormen en vullingen van 0 munten toe.
- Onder 40 pixels tekent logoSvg zonder naamring of lint.
- Een pushmelding bij een bod (soort bod, pushBod in de liga), met een eigen schakelaar.
- kleurAfstand in clubbaas-data.js; onder 0,13 waarschuwt het tenuescherm en weigert het startscherm.

## Tried and ruled out
- De vier dubbelen uit de bronbestanden halen: de niveaus van de oude blokken lopen parallel aan de vragen, een regel weghalen kan die verschuiven.
- Alle negentien onderdelen zonder vwo-vragen vullen: de meeste worden gemaakt uit lijsten in bank-spellen.js of zijn bewust alleen vmbo. De server valt bij een leeg niveau terug op een lager niveau.
- waarom/<vak>.json uitbreiden met de zinnen van de MEER-vragen: dat bestand laden alle spellen, het zou drie keer zo groot worden.

## Watch out
- De router onderaan server/clubbaas.js geeft per route alleen de genoemde velden door. Een nieuw veld (vorm bij /start) kwam daardoor niet aan; de schermtest ving het niet, een losse controle wel.
- De servercode staat in de openbare repo: de cadeau-inhoud is uit de pagina, niet uit GitHub.
- Na maak-stadvragen.js: reken.json terugzetten als rekenen niet veranderd is.
- De schermtest verandert de testclub (vraag, tenue, bod).
