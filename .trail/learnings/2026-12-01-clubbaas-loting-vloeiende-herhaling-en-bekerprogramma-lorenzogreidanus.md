---
title: "Clubbaas loting, vloeiende herhaling en bekerprogramma (v498)"
author: LorenzoGreidanus
date: 2026-12-01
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
- Herhaling: teken() rekent doelplekken uit en glad(sleutel, p, k) laat gezichtjes en bal er exponentieel naartoe glijden (st.vis, st.dtv uit stap). Bal tijdens de vlucht van een kans k=40, aan het begin van een kans 7, anders 6; spelers 5. st.snap = true bij start, schuiven, eindsignaal en opnieuw.
- Rustige minuten: de segs krijgen vooraf bez/a/b; wie de bal kreeg (b) speelt hem de volgende minuut door, de bal wisselt minder vaak van ploeg; na een kans heeft de andere ploeg hem.
- Loting: kerstOverzicht geeft loting mee (pot voor pot, in de volgorde van de slang uit zorgKerst). startLoting(k) in de pagina is een overlay met potten, een kaart die openklapt (WAAPI) en de poules; localStorage cb-loting-<v> onthoudt dat je hem zag.
- bekerProgramma(l) in de stand boven het programma; kerstStraks() rekent met C.VAKANTIES en C.kerstDagen in de pagina, zodat de Kerstbeker voor de loting al te zien is.
## Tried and ruled out
- Meten met een Bash-heredoc-script met regexen: de backslashes verdwenen en er werd niets gemeten; meetscripts via Write.
## Watch out
- Testroute /test/kerst kent { loot } (alleen loten), { weg } en { opnieuw }.
