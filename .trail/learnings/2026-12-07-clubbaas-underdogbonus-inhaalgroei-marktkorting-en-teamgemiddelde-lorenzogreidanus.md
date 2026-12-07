---
title: "Clubbaas: underdogbonus, inhaalgroei, marktkorting en teamgemiddelde in beheer (v591)"
author: LorenzoGreidanus
date: 2026-12-07
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Teamsterkte = snap.kw (gemiddelde kwaliteit van de basiself); elfKw(c) valt voor computerclubs terug op het gemiddelde van c.elf. Het divisiegemiddelde is gemKw(div) over de clubs van leerlingen (de club zelf telt mee).
- Underdogbonus in de uitslag (res.underdog): vanaf R.underdogVanaf (4) punten verschil, 15 munten per punt bij winst, de helft bij gelijk, max 200; bij winst R.underdogFans % extra supporters; bij 6+ verschil een "Stunt!" in het kort nieuws.
- De club kent het divisiegemiddelde via tm.divGem: de liga geeft het terug op /zet (bij elke bewaarClub(true)). achter(tm) = divGem - elf >= R.achterstand (3).
- Inhaalgroei: elke R.inhaalPer (8) goede antwoorden +1 voor de zwakste basisspeler (geen talent, geen huur) die onder divGem zit. Marktkorting R.marktKorting (25%): de club past de prijs toe in /markt (veld was) en stuurt korting mee naar de liga /koop; niet voor veilingen of voorstellen.
- Beheer: /beheer-lijst geeft per club kw (elf), sel (selectie, met elf+bank als terugval) en verschil, en per divisie gem.
## Watch out
- De beheerroute niet live aanroepen: lokaal tijdelijk "/test/beheer-lijst" aan de lijst met test-doorgeefroutes toevoegen, de JSON bewaren, weer weghalen, en beheer.html tonen met een nep-fetch (scratchpad beheerkiek.js).
- De inhaalregeling stopt vanzelf als de achterstand onder 3 zakt (getest: 3,8 naar 2,8 na twee punten groei).
