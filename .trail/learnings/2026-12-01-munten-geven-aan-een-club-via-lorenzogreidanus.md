---
title: Munten geven aan een club via GIFTEN (v497)
author: LorenzoGreidanus
date: 2026-12-01
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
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
- Munten geven aan een club op de live site gaat via een update: een regel in GIFTEN (server/clubbaas.js) met id, naam (kleine letters), munten, voor (tijdstempel van het moment dat de gift erin kwam) en tot (laatste dag). afronden() geeft hem een keer per club (tm.giften) en zet "gift" in het clubnieuws.
- Alleen clubs die al zo heetten voor 'voor' (tm.naamT ouder of leeg) krijgen hem.
## Tried and ruled out
- De live /api/beheer met een sleutel aanroepen om munten te zetten: mag niet. Een beheerknop wilde de gebruiker ook niet.
## Watch out
- De repo is openbaar: de clubnaam en het bedrag staan zichtbaar in de code. Oude giften mogen blijven staan; na de einddatum doen ze niets meer.
