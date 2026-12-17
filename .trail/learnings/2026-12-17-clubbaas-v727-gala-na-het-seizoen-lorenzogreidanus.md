---
title: "Clubbaas v727: gala na het seizoen met vijf prijzen"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Gala na het seizoen (v727): `maakGala(nrs, per, nu)` in server/clubbaas.js, aangeroepen uit `seizoenKlaar`. Per divisie hoogstens vijf prijzen: schoen (meeste goals uit sc:<div>), assist, handschoen (keeper uit de momentopname van de echte club met de minste tegengoals), talent (speler met jg in de momentopname, goals keer 3 plus assists keer 2) en stunt.
- De uitkomst staat in `lg.einden[].gala[div]`; `per[id].gala` bevat de sleutels die een club won. De club krijgt bij het verwerken van `u.einden` per prijs `R.galaMunten` (150) en een nieuwsregel s:'gala'. De geschiedenis krijgt `galaLijst` (met `mijn`), en het seizoensoverzicht (szOverzicht) toont die lijst onder de kop Gala.
- De stunt van het seizoen wordt per ronde bijgehouden in `d.stunt` (hoogste `sterk` uit het stuntblok van de krant), met het seizoen erbij zodat een oud seizoen niet meetelt.
- Namen van de prijzen staan in `C.GALA`.

## Tried and ruled out
- Niets geprobeerd en verworpen. Play-offs om promotie stonden als suggestie op de lijst maar bestaan al (`playoffSpelen`).

## Watch out
- Clubnamen in sc:<div> zijn namen, geen ids: de koppeling naar een club loopt via de naam in de momentopname. Een computerclub kan schoen of assist winnen; dan krijgt niemand munten.
- De handschoen kijkt alleen naar echte clubs.
- Lokaal testen: POST /api/clubbaas/test/speel en daarna /test/seizoenklaar; het overzicht openen met een knop met data-szov=<seizoen>. Talent en stunt kwamen in de testdata niet voor en zijn dus niet in beeld gecontroleerd.
- De testserver start vanuit de hoofdmap met `npx wrangler dev --port 8787 --ip 127.0.0.1 --persist-to ../.wrangler-state`.
