---
title: "Klassenbeker, vakregels en weekbonus, oefenwedstrijd met uitnodiging (v485)"
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/teambaas-data.js
  - leermiddelen/teambaas.html
  - leermiddelen/teambaas.js
  - server/clubbaas.js
  - server/teambaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
---

## Decided
- Klassenbeker (Clubbaas): alle echte clubs uit alle divisies, knock-out, elke vrijdag 12.00 (BEKERDAG). lg.beker met rondes [{a, b, s, p, door}], vrije plekken in ronde 1 tot een macht van twee, strafschoppen (strafschoppen() in server/clubbaas.js), munten R.bekerMunten en R.bekerWinst, een beker per seizoen. Uitslagen in bres:<dag>, wedstrijden wed:<dag>:0:<m>; de club haalt ze op via /uitslag (bekerSinds). Het alarm wekt op min(volgendeWedstrijd, volgendeBeker) en speelt met C.netGeweest wat er net was.
- Vragen in Teambaas en Clubbaas: perGoed 8/10/14/18 en versnelPer 8/10/13/16 minuten per niveau. server/vakregels.js: met het vak waarmee je gisteren munten verdiende, krijg je vandaag geen munten (wel versnelling); weekbonus 100 bij 5 vakken van maandag tot en met zondag.
- Oefenwedstrijd tegen een klasgenoot gaat via een uitnodiging (lg.uitn met een code, nooit het account); accepteren speelt hem meteen, de liga bewaart lg.oefen per club voor vandaag en de wedstrijd in owed:<sleutel>. Tegen een computerclub meteen.
## Tried and ruled out
- Een nieuwe klassenaam tb-vakjes voor de vakkenchips: die bestond al in Teambaas (grid); nu tb-vakchips en cb-vakchips.
## Watch out
- Tests: scratchpad cbbeker.js (hele beker op /test/beker), vaktest.mjs (vakregels los), vakapi.js, oefentest.js; schone liga op worker-schoon.
- De blokkade van gisteren is niet in beeld getest; daarvoor moet je echt een dag eerder munten verdienen.
