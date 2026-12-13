---
title: "Clubbaas v688: winkans voor de Kerstbeker in beheer, uitslag vastzetten weg"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Beheer, Winkans: derde knop Kerstbeker. `/liga/beheer-kans` met `kerst: true` simuleert de eerstvolgende niet-gespeelde stap van lg.kerst 200 keer: poules met thuis/gelijk/uit, knock-out met strafschoppen en "door". Niets wordt bewaard. index.js geeft `kerst` door.
- Uitslag vastzetten is op verzoek van de gebruiker helemaal weg (v688): geen kolom en knop in beheer, geen route clubbaas-vast / beheer-vast, en bij het spelen (competitie en Klassenbeker) telt lg.vast niet meer en wordt het weggegooid.
- Lokaal testen: POST /api/clubbaas/test/beheer-kans?test=v4 met {kerst:true}, {beker:true} of {div}.

## Tried and ruled out
- Vastzetten ook voor de Kerstbeker bouwen: de gebruiker wilde de optie juist overal weg.

## Watch out
- De testroutes onderaan clubbaas.js gebruiken `hulp.lokaal`, `liga` en het al gelezen object `o`; niet opnieuw req.json() lezen.
- `leesVast` en `zoekUitslag` staan nog in de code maar krijgen altijd null als doel.
