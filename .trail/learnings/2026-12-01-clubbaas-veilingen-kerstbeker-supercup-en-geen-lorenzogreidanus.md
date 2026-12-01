---
title: "Clubbaas veilingen, Kerstbeker, Supercup en geen spoilers (v495)"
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
- Marktgrootte hangt af van het aantal echte clubs in de divisie: R.marktStart(n) = max(16, 2n), marktPerDag(n) = max(3, n/2), marktMidden(n), marktMax(n) = max(30, 3n). Elke dag wordt aangevuld tot marktStart. m.v2 markeert de nieuwe markt (de eerste keer opnieuw aanvullen).
- Veilingen in de liga: veil:<div> met lijst, nieuweVeilingen bij de dagelijkse aanvulling, sluitVeilingen lui bij /markt, /bied en /veilmeld. De club zet munten eerst vast (tm.munten -= bod), dan liga /bied; overboden en gewonnen komen via vmeld:<club> terug bij het laden (alleen als tm.biedt niet leeg is). sluitVeilingen mag laadMarkt niet aanroepen (die maakt nieuwe veilingen en zou veil:<div> overschrijven).
- Vakanties in C.VAKANTIES (dagstrings); volgendeWedstrijd, netGeweest, volgendeBeker en bekerNetGeweest slaan ze over. In de kerstvakantie speelt kerstSpelen op de gewone speeldagen: 3 poulerondes op de eerste drie dagen, de knock-out op de laatste log2(q) dagen. Uitslagen gaan als beker-items (kerst: true) door bres:<dag>, zodat de club ze net als de Klassenbeker verwerkt.
- Supercup: seizoenKlaar zet lg.kampioen en maakSupercup (eerste vrijdag 12.00 na een dag, niet in een vakantie). tm.bekers krijgt soort klassen/kerst/super; tenueSvg tekent opties.sterren.
- Spoilers: per apparaat in localStorage cb-gezien; de eerste keer telt alles als gezien. muur() voor stand en beker, nietGezienRegel in het nieuws, startSpeler(…, opEind) toont de goalstreepjes pas als je erlangs bent.
- Dagminimum: afronden() vult per gemiste dag aan tot R.dagMinimum (150) via tm.aanvulTot.
## Tried and ruled out
- Testroutes met await req.text() als body: de worker heeft de body al gelezen; geef JSON.stringify(o) door.
- Testdagen van de Kerstbeker als "-k" + stap: botsen met een vorige testronde in bekerDagen; er staat nu een tijdstempel achter.
## Watch out
- De Kerstbeker wordt pas geloot vanaf 7 dagen voor de vakantie; wie daarna een club begint, doet niet mee.
- bekerDagen gaat nu tot 40 (kerst, super en beker samen).
