---
title: "Clubbaas v700: herhaling zonder sprongen van de bal en met een echte tackle"
author: LorenzoGreidanus
date: 2026-12-14
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- In de bezitslogica (startSpeler, de IIFE over segs) krijgt een rust0 vlak voor een kaart de ploeg die de overtreding krijgt (en de laatste pass naar het slachtoffer), en vlak voor een kans de aanvallende ploeg. slachtoffer(mom) kiest dezelfde speler als het kaartsegment.
- Een opbouw begint bij wie de bal na de vorige rust0 heeft (keten[0] = ontv), gezet voordat de vorige pass wordt aangepast.
- Een counter is nu een tackle: fase van/naar met kort:true (geen passtik, geen krijgt-ring), glij voor de veroveraar, valt voor wie de bal verliest; de veroveraar loopt vanaf zijn eigen plek aan in plaats van in te faden.
- Spelhervattingen (hoek, vrij, pen) laten de bal eerst rollen vanaf de vorige plek (s.balIn), niet in de herhaling van een goal.
- keten() geeft nooit twee keer dezelfde speler.

## Tried and ruled out
- (h >> 5) als index: C.hash kan boven 2^31, dan geeft >> een negatief getal en een undefined speler; startSpeler brak dan stil (de pagina vangt de fout op). Gebruik >>>.

## Watch out
- Meten zonder te kijken: tijdelijk een push in verslag (t, segment, fase, houder, balpositie) en st aan window hangen in stap() (niet bij het maken: de intro maakt eerst een andere speler). Scratchpad voetbal/meet.js en ontleed.js; ontleed telt sprongen (> 6 veldprocent in 0,06 s buiten pass/schot) en wissels van ploeg aan de voet. Meetpunten weer weghalen voor een commit.
