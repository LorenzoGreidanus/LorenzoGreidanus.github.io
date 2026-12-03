---
title: "Clubbaas: bestaande kranten eenmalig in de nieuwe stijl"
author: LorenzoGreidanus
date: 2026-12-03
branch: Live-branch
touches:
  - server/clubbaas.js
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
- Bestaande Clubbaas-kranten zijn eenmalig per divisie bijgewerkt met krantNieuw (vlag d.krantNieuw), aangeroepen in /stand naast krantTerug en krantBeeld.
- Oude verslagen opnieuw geschreven uit wed:<dag>:<div>:<m>; plek en vorm van toen herberekend uit uit:<dag>:<div> per clubnaam.
- Cijfers en vooruitblik bij de laatste ronde gebruiken de echte stand (deelnemers + standSort), niet de herberekende.

## Tried and ruled out
- De stand van de laatste ronde uit de opnieuw opgetelde uitslagen: klopt niet bij dubbele clubnamen of clubs die van divisie wisselden.

## Watch out
- Lokaal opnieuw testen: /test/krantweg (div) wist de krant en de vlaggen krantTerug en krantNieuw.
