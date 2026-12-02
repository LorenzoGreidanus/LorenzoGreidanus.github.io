---
title: "Clubbaas-herhaling: keeper, wissels, kopballen, buitenspel, paal, ingooi, heatmap (v519)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/geluid.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Paal, lat en buitenspel bestaan niet in speelWedstrijd op de server. De herhaling maakt ze van ongeveer 30% van de schoten naast (x.extra op het moment, via zaadje). Zo blijven uitslag, cijfers en de server-simulatie gelijk, en werkt het ook voor oude wedstrijden. regel() past het verslag aan.
- Keeper: uitK (komt uit bij een counter of soms een een-tegen-een) en pluk (hoekschop met redding) worden op mom gezet, zodat het segment 'na' de keeper op dezelfde plek laat beginnen.
- Terugspeelbal (s.terug) en ingooi (s.ingooi) zitten in de voorbewerking van rust0; de opbouw-aansluiting zet terug uit als hij de ontvanger verandert.
- Wissel: segment 3,2 s, speler loopt naar de zijlijn, #cbWbord in de lens, gezicht opnieuw met AVATAR.svg als naamOp verandert (alleen bij snap of in een wisselsegment).
- Niet op elkaar: twee rondes afstoten op 3,4 meter tussen alle spelers, na de druk en voor glad().
- Heatmap #cbHeat in cbNaWed: telling uit de segmenten (passes, keten van de opbouw, pad van kansen), op een navy veld met een blur.

## Tried and ruled out
- Heatmap op het blauwe veld (#1E4BC9): lichtblauwe ringkleur viel weg. Navy ondergrond en minimaal 0,2 dekking.

## Watch out
- In de testronde (8787, kb1) zitten geen wissels en speelt niemand via de vleugels: herhaalkiek.js met INJ=1 maakt van een kaart een wissel en van een kans een voorzet.
- Kopbal in open spel alleen als |pad[1].y - 50| > 28 (vleugelpass).
