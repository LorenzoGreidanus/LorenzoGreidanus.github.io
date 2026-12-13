---
title: "Clubbaas v685: buitenspel in de herhaling met verdedigers op de lijn"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - sw.js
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
- Buitenspel in de herhaling heeft een vaste lijn per moment: `bsLijn(mo)` = 4,5 voor de plek waar de schutter de bal krijgt (pad[n-2]), altijd minstens 1,5 op de helft van de tegenstander. Bewaard op `mo.bsX`.
- Na het uit-elkaar-schuiven en voor glad() worden de veldspelers van de verdedigende ploeg tot op de lijn geklemd; de diepste staat er precies op. In het segment 'kans' tot f 0,8, in 'na' alleen bij de VAR (tot f 0,92).
- De schutter loopt voor de pass (c1) naar 2,6 voorbij de lijn en daarna naar zijn schietplek; vanaf f 0,34 en in 'na' minstens 2,4 voorbij de lijn.
- Buitenspel alleen als er een aangever is (x.as >= 0 en niet de schutter). Zonder aangever blijft het een schot naast.

## Tried and ruled out
- De lijn op de op een na laatste verdediger leggen en dan achter de schutter klemmen (zoals het was): dan stonden er verdedigers achter de lijn en leek het geen buitenspel.

## Watch out
- Een buitenspelmoment is zeldzaam (ongeveer 1 op 10 missers met aangever). Om te testen tijdelijk in clubbaas-speler.js paal en lat op `z < 0` en buitenspel op alleen `bsKan` zetten, beelden maken (scratchpad bs/kijk.js zoekt op de opacity van #cbBuitenL) en het bestand terugzetten.
- clubbaas-speler.js laadt zonder versie in de url; alleen de VERSIE in sw.js ververst hem.
