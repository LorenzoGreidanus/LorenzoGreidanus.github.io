---
title: "Clubbaas v691: voorbeschouwing van bekerrondes in de krant"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- `krantVoorBeker(div)` schrijft een dag voor een bekerronde een voorbeschouwing, aangeroepen bij het openen van de stand naast krantVoorDag. Eerst de Klassenbeker (C.volgendeBeker binnen 24 uur, sleutel b:nr:ronde), anders de Kerstbeker (k.dagen van de eerstvolgende stap, sleutel k:nr:stap); bewaard op d.voorBeker.
- Per divisie alleen de wedstrijden met een club uit die divisie, hoogstens tien. `schrijfVoorBeker` maakt hetzelfde artikel als de competitie (soort voorbeschouwing, alle, duels) met `beker` erbij; de krant zet het in de rubriek Beker en labelt het "Voorbeschouwing Klassenbeker/Kerstbeker".
- In de lijst toont een duel van de poulefase "poule A" in het midden (d.label) en de plek in de poule als labeltje; voor de eerste pouleronde geen plek.
- Het uur komt uit Intl met tijdzone Europe/Amsterdam.

## Watch out
- Lokaal testen: POST /api/clubbaas/test/voorronde?test=q2 met {div, beker:true} dwingt het artikel af, ook als de ronde verder weg is. De Klassenbeker gaat voor; de Kerstbeker-teksten zijn alleen los getest (scratchpad bv/eenheid.js).
- Na een Klassenbeker op vrijdag en een Kerstbeker op zaterdag komt de tweede pas als de eerste gespeeld is.
