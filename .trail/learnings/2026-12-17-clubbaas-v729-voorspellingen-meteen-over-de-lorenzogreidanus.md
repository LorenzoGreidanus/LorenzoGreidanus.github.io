---
title: "Clubbaas v729: voorspellingen meteen over de directe lijn"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Voorspellingen komen sinds v729 meteen binnen over de directe lijn. Na het opslaan in /voorspel (liga) telt de server de keuzes voor die ene wedstrijd en stuurt "v" + { r: ronde, i: wedstrijd, n: [1, X, 2] } naar elke open lijn van de andere clubs in de divisie, op dezelfde manier als het bericht "o" voor online.
- De pagina (voorspelZet in clubbaas.js) zet de telling in liga.voorspel en tekent 0,7 seconde later Stand of de krant opnieuw. Niet als er een venster openstaat, de krant wordt voorgelezen of een oude editie open is; de telling is dan wel bijgewerkt.
- De telling is inclusief de eigen keuze, net als n uit het liga-antwoord; anderen(w.n, w.k) haalt de eigen keuze er bij het tekenen af.

## Tried and ruled out
- De voorspellingen in het kenmerk (stempel) opnemen: dan haalt de hele divisie bij elke klik alle gegevens opnieuw op. Een klein eigen bericht is goedkoper.

## Watch out
- Lokaal testen: na /test/seizoenklaar zijn er play-offs en is liga.voorspel leeg; speel eerst een ronde met /test/speel. Daarna de pagina van p3 open op Stand en met fetch als p2 naar /api/clubbaas/voorspel posten (scratchpad gala/vsp.js).
