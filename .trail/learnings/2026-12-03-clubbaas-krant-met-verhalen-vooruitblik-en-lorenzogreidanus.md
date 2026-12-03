---
title: "Clubbaas-krant met verhalen, vooruitblik en elftal van de week"
author: LorenzoGreidanus
date: 2026-12-03
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- De Clubbaas-krant schrijft per ronde: verslagen met een verhaal (schrijfVerslag in server/clubbaas.js), overzicht, cijfers (soort "cijfers", in de zijkolom), transfernieuws (uit trf:<div>, gevuld door sluitVeilingen) en een vooruitblik op de topper van de volgende ronde. Bij de weekwissel ook het elftal van de week (kiesElftal, 4-3-3).
- Geen winkans in de krant, ook niet in de vooruitblik: alleen plek, punten, vorm en topscorer.
- Vorm per club staat in d.vorm[clubId] (laatste 6 als w/g/v) en gaat bij een nieuw seizoen leeg.
- Bovenaan de krant staat een kader "Jouw club" (jouwKrant in leermiddelen/clubbaas.js).

## Tried and ruled out
- "won een van de laatste twee": dubbelzinnig en fout bij nul of een wedstrijd. Nu: "haalde in de laatste N wedstrijden 2 zeges en 1 nederlaag".
- "in het stadion van Klas 10" als de club geen stadionnaam heeft: nu "thuis" of "uit bij".

## Watch out
- Testen op 8787 met test=kb1: /test/speel speelt een ronde, /test/svwoud zet de week op oud zodat de volgende ronde het elftal schrijft, /test/veilklaar sluit veilingen. Server-module importeren in node kan niet (cloudflare: imports), dus via de worker testen.
- trail check geeft veel lexicale valse alarmen op krantzinnen ("een van", "minuut ... schiet").
