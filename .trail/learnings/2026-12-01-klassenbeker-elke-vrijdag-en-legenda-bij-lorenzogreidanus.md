---
title: Klassenbeker elke vrijdag en legenda bij de stand (v499)
author: LorenzoGreidanus
date: 2026-12-01
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- De Klassenbeker speelt elke vrijdag om 12.00 (bekerWeek: w >= 0), BEKERSTART vrijdag 4 december 2026. Met 8 clubs: kwartfinale 4 dec, halve finale 11 dec, finale 18 dec, klaar voor de kerstvakantie. Vakanties blijven overgeslagen.
- De stand heeft een legenda onder de tabel (cb-legenda): goud voor de kampioen van divisie 1, blauw promotie, rood degradatie.
## Tried and ruled out
- Om de week op vrijdag: de finale viel pas op 22 januari, de gebruiker wil hem voor de kerstvakantie.
## Watch out
- Na een git stash pop had leermiddelen/clubbaas.js CRLF op de meeste regels en LF op nieuwe; meerregelige patches pasten niet meer. Normaliseer naar LF voor je patcht.
