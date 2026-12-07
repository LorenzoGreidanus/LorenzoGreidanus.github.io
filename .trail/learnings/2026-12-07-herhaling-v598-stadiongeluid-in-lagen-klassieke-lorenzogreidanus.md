---
title: "Herhaling v598: stadiongeluid in lagen, klassieke bal, tribunes groeien mee"
author: LorenzoGreidanus
date: 2026-12-07
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Stadiongeluid (publiekGolf in clubbaas-speler.js, tussen de merktekens PUB0 en PUB1) bestaat uit drie lagen die in code worden gemaakt: gebrul (ruis per frequentieband, afgemeten aan een opname van een echt stadion: bult rond 850 Hz, gerommel onderin), stemmen (44 zaagtanden door klinkerfilters) en leven (trommel, klappen in de maat, spreekkoor, fluitjes, toeter, kreten). Lus van 16 s op 16 kHz. publiekMix(sterkte) geeft de mix.
- De gebruiker wil het publiek zacht op de achtergrond: totaal 0,07 + 0,12 x sterkte. Niet harder zetten zonder te vragen.
- De bal is een klassieke voetbal als SVG in de achtergrond van .cb-bal (18 px), met de rand in de tekening zelf en niet als box-shadow. De bal wordt zijn eigen straal opgetild (translateZ), anders zakt de onderste helft door het gras.
- De tribunes groeien mee met het veld: --rij, --d en perspective in cqw (container .cb-lens), en schaal en P in tekenStadion maal W / 790.
- De opstellingen voor de aftrap zijn een plat veld met gezichtjes (cb-tvo-*), op de telefoon staand met vaste linies (--am).

## Tried and ruled out
- Publiek als gefilterde ruis alleen: klinkt als ruis. Ook met de klankkleur van een echt stadion erbij vond de gebruiker het te ruisachtig en niet levendig.
- Een geluidsbestand van internet op de site zetten: van iemand anders, de repo is openbaar. Alleen als meetlat gebruikt.
- Bal met alleen een vijfhoek, of met vijfhoek en vijf naden: de gebruiker wilde de klassieke voetbal.
- De rand van de bal als box-shadow om het element: liep niet gelijk met de tekening.

## Watch out
- Geluid is niet te beluisteren in headless. Meten kan wel: scratchpad pubwav.js haalt publiekGolf uit de bron en schrijft een wav; analyse.py geeft spectrum per band, vlakheid en deining. Stuur de wav naar de gebruiker om te laten horen.
- Een proefgeluid dat genormaliseerd is zegt niets over de luidheid in het spel; kijk naar de piek bij volume 1.
