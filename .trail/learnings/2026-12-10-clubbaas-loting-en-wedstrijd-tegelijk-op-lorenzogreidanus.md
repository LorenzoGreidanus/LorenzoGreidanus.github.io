---
title: "Clubbaas: loting en wedstrijd tegelijk op het digibord, spelers op de iPhone (v639)"
author: LorenzoGreidanus
date: 2026-12-10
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
- Loting van de Kerstbeker en een wedstrijd tegelijk op het digibord: de wedstrijd houdt het scherm. bordBezig() is waar tijdens bordFase (aftellen en wachten) en zolang een verse wedstrijd nog speelt. lotAfTeken verbergt dan het lotingscherm (#cbLotAf hidden) en zet een hoekje rechtsboven (#cbLotChip, .cb-lotchip) dat aftelt; na het moment staat er "na deze wedstrijd". Is het bord niet meer bezig, dan komt het lotingscherm terug en begint de loting zoals altijd.
- bordLaad start de loting niet zolang bordBezig() waar is.
- In de herhaling heeft het vak #cbMannen (spelers en schaduwen) de maat van het veld (position absolute, inset 0), als poging om de spelers op een iPhone terug te krijgen. In Chrome verandert het beeld niet.

## Tried and ruled out
- Een transform op #cbMannen (translateZ van 2px, met of zonder maat): Chrome snijdt de spelers rechts op het veld dan af.
- #cbMannen de 3D laten doorgeven (transform-style preserve-3d of display contents): de spelers staan dan echt rechtop, maar worden vierkant en verliezen hun ring.

## Watch out
- .cb-bordaf.cb-introaan zet display block en wint van het attribuut hidden; daarom staat er een eigen regel .cb-bordaf.cb-introaan[hidden].
- Op een iPhone waren in de herhaling veld, bal en balschaduw er wel en de spelers en hun schaduwen niet. Het verschil is het vak #cbMannen: de bal is een direct kind van het veld. Safari kan hier niet getest worden; of de maat op het vak helpt is bij het schrijven nog niet bevestigd.
- De overgang testen: scratchpad cb10/chipover.js (klok vlak voor de aftrap, vier minuten wachten, dan /test/kerst met loot). De hoekjes meten: chipkiek.js. De herhaling op telefoonmaat: mobherh.js.
