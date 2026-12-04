---
title: Voorspelspel in de krant en competitie in bekerverslagen
author: LorenzoGreidanus
date: 2026-12-04
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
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
- Voorspelspel in de krant (v556): schrijfVoorspel(ronde, weds, keuzes, naamVan, zaad) in server/clubbaas.js maakt na elke competitieronde een artikel soort "voorspel" uit vsp:<div>, alleen als minstens twee clubs voorspelden. Alleen clubs met iets goed worden bij naam genoemd. Client: voorspelBeeld (scorebord per wedstrijd met balk thuis/gelijk/uit, uitslag goud omrand).
- Live: /stand geeft per voorspelwedstrijd n: [1, X, 2] mee. De client toont die als "de andere clubs" en trekt je eigen keuze eraf (anderen()); op de voorspelkaart pas na je eigen keuze. Het artikel na de ronde zegt "de clubs", omdat jouw keuze daar wel meetelt.
- De gebruiker wil "de clubs" of "de andere clubs", niet "de klas".
- Bekerverslagen krijgen de stand in de competitie: bekerKrant bouwt comp {plek, n, p, g, vorm, div} per club met deelnemers + standSort en geeft die aan schrijfBekerVerslag. Verhalen: onderonsje uit dezelfde divisie, koploper eruit, hekkensluiter wint, grote sprong op de ranglijst, vorm. Divisiestunt en strafschoppen houden voorrang voor de kop; zonder gespeelde competitiewedstrijden geen competitiezin.

## Tried and ruled out
- Clubnamen naast elkaar met de score in het midden in de smalle krantkolom: namen werden afgekapt of braken midden in een woord. Nu twee regels onder elkaar als scorebord.
- Een label "jij" in de balk: botste met de percentages.

## Watch out
- Lokale testroute /api/clubbaas/test/bekerkrant {ronde} schrijft de bekerverslagen van een gespeelde Klassenbeker-ronde opnieuw zonder te bewaren. Teksten van schrijfVoorspel los testen met scratchpad vspunit.js; beeld met vspkiek.js (nepdata via fetch-omleiding).
