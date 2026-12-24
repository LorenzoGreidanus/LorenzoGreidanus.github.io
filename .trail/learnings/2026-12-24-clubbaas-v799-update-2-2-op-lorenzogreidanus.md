---
title: "Clubbaas v799: update 2.2 op 12 januari, samen met de transfermarkt"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-trailer.js
  - server/test-clubbaas-trailer.mjs
  - server/test-clubbaas-transfers.mjs
  - server/test-clubbaas-vragen.mjs
  - sw.js
---

## Decided
- Update 2.2 gaat open op dinsdag 12 januari 2027 om 08.00 uur, tegelijk met de transfermarkt (eerst de inhalers, op 13 januari iedereen). De docent wilde de nieuwe transfermarkt en de nieuwe schermen samen met het opengaan van de markt.
- De trailer noemt 12 januari in beeld. Hij is opnieuw gemaakt, want bij een andere datum dan in het schema blijft hij weg.

## Tried and ruled out
- Alleen de transfermarkt eerder openen: krant, Competitie, agenda, iconen en clubhuis hangen aan dezelfde schakelaar en horen bij elkaar.

## Watch out
- Tests voor het oude scherm mogen niet uitgaan van een vaste dag voor 2.2: zet de update in de test uit of verzet hem.
- In de trailer staan ook datums in de schermbeelden (de agenda toonde Update 2.2 op 25 januari). Kijk daar ook naar als een datum verschuift.
