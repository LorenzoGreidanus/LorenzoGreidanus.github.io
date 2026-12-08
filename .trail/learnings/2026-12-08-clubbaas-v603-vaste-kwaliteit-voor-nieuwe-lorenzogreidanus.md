---
title: "Clubbaas v603: vaste kwaliteit voor nieuwe marktspelers per divisie"
author: LorenzoGreidanus
date: 2026-12-08
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - server/clubbaas.js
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
- R.marktVast in clubbaas-data.js: nieuwe marktspelers in divisie 1 zijn 75 tot en met 80, in divisie 2 70 tot en met 75 (gebruiker, 8 december 2026). Divisies zonder regel volgen het gemiddelde min R.marktOnder tot plus R.marktBoven. Dit vervangt voor divisie 1 en 2 de regel "gemiddelde plus 6" uit v601.
- De opruiming marktlaag gebruikt als grens het hoogste van gemiddelde plus 6 en de bovenkant van marktVast.
- MARKTVERS heeft regels voor 8 en 9 december: zes nieuwe per markt, de zes zwaksten eraf.

## Watch out
- Veilingen en de inhaalveiling volgen nog het divisiegemiddelde; de inhaalveiling (gemiddelde +2 tot +6) kan daardoor zwakker zijn dan de gewone markt van divisie 1.
- scratchpad divtest.js toetst nog de oude marktregel voor divisie 2.
