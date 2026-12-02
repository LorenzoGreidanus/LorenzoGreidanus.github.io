---
title: "Clubbaas: open vragen, rekenhulp en wachten na een fout (v525)"
author: LorenzoGreidanus
date: 2026-12-02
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
- Clubbaas-vragen (server/clubbaas.js /vraag en /antwoord): geen herhalingen via tm.gezien[vak] (kenmerk van vraag|goed, laatste R.gezienMax = 200); een openstaande tm.vraag komt terug bij /vraag (wegklikken helpt niet).
- Open vragen met kans R.openKans per niveau en R.openFactor 1.5 munten. Nakijken op de server met server/typen-server.js (kopie van TYPEN.kan/keur uit leermiddelen/typen.js plus open/<vak>.json). De pagina krijgt bij een open vraag geen opties.
- kanOpen eist extra: het goede antwoord moet goed tellen en geen fout antwoord mag goed tellen (hoofdlettervragen, which / in which). Leesteken als antwoord: letterlijk vergelijken.
- rekenHulp(q, vak) voor reken en wis: uit het hoofd (uitHoofd) geen hulp; grotere kale som hulp "schema" met bron (SCHEMA.bouw('onder') als kladblad, telt niet mee); verhaalsom van 8+ woorden met lastige getallen hulp "rekenmachine" (REKENMACHINE.koppel met binnen); grote deling of kommakeersom niet open.
- Straf voor gokken (gebruikerskeuze): wachttijd na een fout, R.foutWacht [10, 20, 40, 60] s, tm.foutReeks, tm.wachtTot in publiek; /vraag geeft { wacht } zolang je moet wachten.

## Tried and ruled out
- Gokpauze met detectie en munten aftrekken: de gebruiker koos alleen de oplopende wachttijd.
- Rekenmachine bij elke vraag met getallen: gaf hem ook bij afronden, schatten, "welk cijfer staat bij de tientallen" en wisselgeld.

## Watch out
- Verandert een regel in typen.js, pas dan ook server/typen-server.js aan.
- Testen: scratchpad keurtest.mjs (hele bank nakijken), hulptest.mjs (verdeling rekenhulp), vraagtest.js en hulpkiek.js / openkiek.js / wachtkiek.js op 8787 (een open vraag vind je op verse proefclubs, want een openstaande vraag komt terug).
