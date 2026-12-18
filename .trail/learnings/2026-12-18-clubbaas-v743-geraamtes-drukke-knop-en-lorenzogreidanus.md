---
title: "Clubbaas v743: geraamtes, drukke knop en streep tijdens laden"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Laden is zichtbaar op drie manieren (v743). Een geraamte: statisch in clubbaas.html (#cbSkelet, verdwijnt met alleen css zodra #cbStart of #cbInhoud zichtbaar is), en skelet(soort) in clubbaas.js voor een leeg scherm waarvan clubbaas-later.js of de krant nog niet binnen is, voor de wedstrijd die laadt en (via K.skelet) voor de markt en de spelers van andere clubs.
- Een drukke knop: api() onthoudt de laatst aangeklikte knop; duurt een verzoek met body langer dan 250 ms, dan krijgt die knop cb-druk en aria-busy (rondje achter de tekst, niet klikbaar). Daarbij een oranje streep bovenaan (#cbStreep).
- Alleen binnen 1,5 seconde na een klik: het verversen op de achtergrond en /hier blijven stil.
- De kleur van het geraamte is var(--rand), dus hij kantelt mee met het thema; de streep is een vast vlak in merkkleur #EA9836.

## Tried and ruled out
- De tekst van de knop verbergen en er een rondje overheen leggen: de knoppen hebben verschillende achtergronden, een rondje in currentColor achter de tekst werkt overal.

## Watch out
- eerstSkelet vult alleen een leeg scherm; een scherm dat al eens getekend is houdt zijn oude inhoud tot de nieuwe er is.
- Testen met een vertraagde fetch (scratchpad skel/kijk.js); zonder vertraging is het geraamte lokaal te kort in beeld om te zien.
