---
title: Krant van de laatst gespeelde ronde (v501)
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
- krantTerug(div) in de stand schrijft eenmalig een krant van de laatste speeldag waarop de divisie speelde (uit:<dag>:<div> met wedstrijden, terug door lg.dagen), uit de bewaarde wed:-records (thuis/uit met ids). Vlag d.krantTerug.
## Tried and ruled out
- Alleen de allerlaatste dag in lg.dagen nemen: een divisie die later instapte had daar 0 wedstrijden.
## Watch out
- Het rondeoverzicht van de terugblik gebruikt de stand van het moment van schrijven. Testroute /test/krantweg { div } zet het terug.
