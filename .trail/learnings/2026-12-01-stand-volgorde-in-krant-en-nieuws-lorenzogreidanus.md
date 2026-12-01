---
title: Stand-volgorde in krant en nieuws (v502)
author: LorenzoGreidanus
date: 2026-12-01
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
- Volgorde in de liga altijd via standSort(d) (punten, doelsaldo, doelpunten voor), gelijk aan de stand op de pagina. Nooit meer alleen op punten sorteren.
## Tried and ruled out
- Sorteren op alleen punten voor koploper en rondeoverzicht: bij gelijke punten noemde de krant de verkeerde club als koploper.
## Watch out
- krantTerug heeft versie 2 (d.krantTerug); bij 1 wordt de terugblik opnieuw geschreven als alle artikelen van dezelfde speeldag zijn.
