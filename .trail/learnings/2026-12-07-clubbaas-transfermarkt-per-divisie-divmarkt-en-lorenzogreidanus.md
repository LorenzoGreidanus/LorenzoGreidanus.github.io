---
title: "Clubbaas: transfermarkt per divisie (DIVMARKT) en kwaliteitsgift (KWGIFTEN), v593"
author: LorenzoGreidanus
date: 2026-12-07
branch: Live-branch
touches:
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-26T18-38-29Z__leermiddelen-familie-vakspellen.md"
  - ".impeccable/critique/2026-09-26T18-38-30Z__leermiddelen-familie-actiespellen.md"
---

## Decided
- De markt kan per divisie open: DIVMARKT { id, div, rondes, tot } zet in laadLiga eenmalig lg.divOpen[div] = { seizoen, tot: lg.ronde + rondes }; ids in lg.divGedaan. inDiv(div) en openTot(div) bepalen open en sluiting.
- marktOpen, gewoonOpen, venster, marktDicht, marktOpent en eindVanDag krijgen div mee; de club vraagt /venster met { div }.
- KWGIFTEN: eenmalig +min..plus kwaliteit voor eigen spelers (geen huur) tot max, per speler 2 + hash(id:speler) % 3; match op naamhash, zoals SPELERGIFTEN; stil.
## Watch out
- Een nieuwe aanroep van marktOpen() zonder div kijkt alleen naar het liga-brede venster: altijd de divisie meegeven.
- Lokaal testen: DIVMARKT tijdelijk op div 1 met een ander id (lokaal is er alleen divisie 1); de liga onthoudt het daarna.
