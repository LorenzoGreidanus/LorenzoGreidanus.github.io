---
title: "Clubbaas v761: tactiekpaneel met plankaarten, Stel bij en de tegenstander"
author: LorenzoGreidanus
date: 2026-12-19
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Tactiekpaneel opnieuw ingedeeld (leermiddelen/clubbaas.js, tekenOpstelling): 1 Kies een plan als kaarten (.cb-plankaarten, PLANKORT geeft de ene regel per plan), 2 Stel bij, 3 Wat je tactiek doet, en daaronder Tegen <tegenstander>.
- Tabbladen: TTABS is nu snel (Stel bij, standaard), spel (Fijnregelen, alle zes keuzes), wedstrijd, spec, training. Het tabblad verdedigen bestaat niet meer.
- Stel bij heeft drie knoppen: Blok zet linie (data-tk), Aanvalsroute zet via (data-tk), Intensiteit zet druk en tempo samen (data-intens, tabel INTENS: rustig laag+rustig, normaal midden+normaal, vol hoog+snel). Past de combinatie niet, dan is geen knop ingedrukt en staat er Eigen keuze.
- Kostenregel (.cb-tkkost): R.moe[druk] * C.TKM.moeTempo[tempo] * 1,05 bij een hoge linie, naast R.herstel * 48 uur. C.TKM is daarvoor geëxporteerd.
- tegenBlok: C.tegenRegels(set, zij) en omgekeerd, met alleen de keuzes die in club.scoutRapport.items staan. Zonder rapport voor deze tegenstander is er geen blok.
- Ontwerp vooraf op een canvas (Clubbaas tactiekscherm); daar staat het paneel over de volle breedte, in het spel blijft het de rechterkolom.

## Tried and ruled out
- C.tactiek(t) op het scoutrapport: dat vult standaardwaarden in voor wat de scout niet zag, en dan melden regels een zwakte die niemand gezien heeft.
- Vijf plankaarten op een rij: de kolom is 330 pixels breed, dus twee per rij.

## Watch out
- Een tactiekwijziging en binnen een seconde een scout sturen: het antwoord van de scout zet de opstelling terug naar wat de server toen had. Bestond al, niet opgelost.
- Nieuwe vlakken gebruiken var(--kaart) en var(--rand), niet wit: het spel heeft een donker thema.
