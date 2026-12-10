---
title: "Clubbaas: een docent onder de hamer in een dichte markt (v634)"
author: LorenzoGreidanus
date: 2026-12-10
branch: Live-branch
touches:
  - server/clubbaas.js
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
- DOCENTVEIL in server/clubbaas.js zet op een vast moment een bepaalde docent onder de hamer voor alle clubs van een divisie, ook als de transfermarkt dicht is. De veiling krijgt vrij: 1 en eindigt op tot van de regel; laadVeil kort hem niet in. Hij wordt gemaakt in zorgInhaalVeil, een keer per regel (docentveil:<id>), zodra iemand de markt van die divisie opent.
- DOCENTDAG geeft per dag een eigen kans op de gewone docentveiling (0 = niet, 1 = zeker) in plaats van R.docentKans.

## Tried and ruled out
- Alleen de kans op 100% zetten (DOCENTDAG): nieuweVeilingen draait alleen als de markt van de divisie open is, dus in een dichte markt kwam er dan helemaal geen docent.
- Een extra transferperiode (MARKTEXTRA) voor die dag: die opent de hele markt voor alle divisies, niet alleen de veiling.

## Watch out
- Bieden heeft in de liga geen controle op de markt: elke lopende veiling zonder inhaal-vlag is voor iedereen. Wat een dichte markt tegenhoudt is dat er geen veilingen gemaakt worden.
- Date.now() op het hoogste niveau van een Worker-module geeft 0. Een testregel met tot: Date.now() + ... werkt dus niet; gebruik Date.UTC.
- Is de docent niet vrij, dan wordt de regel wel afgevinkt en komt er niemand.
- Lokaal testen: tijdelijk een regel met van: 0 en een tot in de toekomst, dan /api/clubbaas/markt?test=st1 (divisie 1). In de testliga zijn Landman en Baarda al vergeven.
