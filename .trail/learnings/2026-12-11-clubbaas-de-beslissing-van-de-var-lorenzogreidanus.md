---
title: "Clubbaas: de beslissing van de VAR hoort in de samenvatting (v649)"
author: LorenzoGreidanus
date: 2026-12-11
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
- In de samenvatting van de herhaling (clubbaas-speler.js) hoort de beslissing van de VAR erbij: het stuk 'na' van een door de VAR afgekeurde goal (mom.var === 'bs') gaat mee als de kans zelf in de samenvatting zit, en de 'herhaal' van een goal met mom.var === 'goal' zit er altijd in.
- Een door de VAR afgekeurde goal telt als kandidaat even zwaar als paal of lat (8).

## Watch out
- De beslissing van de VAR staat niet in het fragment van de kans zelf maar in het fragment erna ('na' of 'herhaal'). Wie fragmenten uit de samenvatting haalt of inkort, moet die twee bij elkaar houden.
- De samenvatting kan hierdoor iets over de 62 seconden gaan.
- Bij de release alleen op syntax gecontroleerd, niet in een herhaling met een VAR-moment bekeken.
