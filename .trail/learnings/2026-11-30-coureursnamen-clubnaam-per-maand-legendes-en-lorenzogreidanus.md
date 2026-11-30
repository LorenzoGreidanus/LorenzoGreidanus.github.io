---
title: "Coureursnamen, clubnaam per maand, legendes en 824 spelers (v491)"
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/teambaas.html
  - leermiddelen/teambaas.js
  - server/clubbaas.js
  - server/teambaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
---

## Decided
- Teambaas: POST /coureur { nr, naam } (2 tot 20 tekens, naamfilter, niet gelijk aan de andere coureur). De oude naam gaat naar cr.gezicht, zodat het gezichtje in de helm blijft; de pagina geeft helmIn cr.gezicht || cr.naam.
- Clubbaas: POST /clubnaam, een keer per R.naamWachten (30) dagen (tm.naamT, publiek.naamKan); de nieuwe naam gaat met bewaarClub(true) naar de liga.
- 824 echte voetballers in NAMEN (bron scratchpad cb-namen.js en cb-namen2.js). 60 legendes in C.LEGENDES, niet in NAMEN, dus nooit bij computerclubs of op de divisiemarkt. De liga zet elke dag een legende te koop (legendeNu, in de stand als liga.legende), voor de hele liga en ook buiten de transferperiode; prijs C.legendePrijs (1500 + 250 per punt boven 85). Verkocht: lg.legende.verkocht; een verkochte legende gaat niet naar de markt (isLegende).
- Lokale testroute POST /api/clubbaas/test/munten (+5000), alleen met hulp.lokaal.
## Tried and ruled out
- Patchscripts met regexen via een Bash-heredoc: de backslashes verdwenen (\s werd s, \u0000 werd een NUL-teken). Altijd via Write in de scratchpad.
## Watch out
- Controleer na een patch op stuurtekens: tr -dc '\000-\010\016-\037' < bestand | wc -c moet 0 zijn.
