---
title: "Clubbaas derby, speler van de week, voorspellingen en jeugd (v500)"
author: LorenzoGreidanus
date: 2026-12-01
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
- Derby: tm.rivaal { id, naam, sinds, w, g, v }, gekozen via /rivaal met de plek uit de stand (de liga zet plek om naar id, nooit ids naar de pagina). snap.rivaal is het id; spelen ziet een derby als A.rivaal === B.id of andersom en geeft derbyBonus/derbyGelijk, nieuws derby en voorrang in de krant.
- Speler van de week: svw:<div> = { week, spelers: { naam|club: p, g, a, n, c } }, opgeteld in spelen; bij een nieuwe week (weekVan) eerst de winnaar publiceren (nieuws, krant, meld svw naar de club).
- Voorspellingen: vsp:<div> = { ronde, k: { clubId: { homeId|awayId: 1/X/2 } } }; stand geeft voorspel met indexen in plan(d.rest)[0]; spelen rekent af en meldt voorspeld.
- Meldingen (vmeld:<club>) gaan nu ook mee met /uitslag; club.meldingen(lijst) verwerkt alle soorten.
- Jeugd: maakTalent met verzonnen voor- en achternamen (JEUGD_VOOR/JEUGD_ACHTER), s.jeugd, pot, groei; groeit 1 per R.jeugdGroeiPer gespeelde wedstrijden. Talenten doen niet mee met de namen-migratie (zetNamen) en staan niet in eig.
## Tried and ruled out
- Derby op klas: Clubbaas weet de klas van een leerling niet; de gebruiker koos een zelfgekozen rivaal.
## Watch out
- Een volle selectie (20) krijgt dat seizoen geen talenten.
- Testroutes erbij: /test/svwklaar (zet de week van svw op oud).
