---
title: "Clubbaas v602: inhaalveilingen, marktwissel en verse markt"
author: LorenzoGreidanus
date: 2026-12-08
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- INHAALVEIL (server/clubbaas.js): veilingen met inhaal:1 voor clubs met de inhaalregeling plus de hashes in namen. De club geeft inhaal mee aan de liga bij /markt en /bied (inhaalVeil()); de liga filtert en weigert. zorgInhaalVeil maakt ze een keer per regel (sleutel inhaalveil:<id>).
- MARKTVERS: op een dag n nieuwe spelers per markt die de n zwaksten vervangen, ook als de markt dicht is (marktVers, sleutel marktvers:<id>:<div>).
- marktWissel (sleutel marktwissel:1): 75+ van markt divisie 2 naar divisie 1, de zwaksten van 1 terug.
- beheer-lijst roept marktWissel, marktVers en zorgInhaalVeil aan, zodat beheer openen ze ook start.

## Watch out
- Date.now() op moduleniveau is 0 in een Worker. Tijden in zulke tabellen altijd als Date.UTC(...) schrijven; een proefregel met Date.now() + een uur werkte daardoor niet.
- De opruiming marktlaag uit v601 haalt in lagere divisies alles boven gemiddelde + 6 weg; marktWissel loopt ervoor, maar wat al opgeruimd was komt niet terug.
- Lokaal testen van een gedateerde regel: tijdelijk een proefregel met de datum van vandaag toevoegen en daarna weer weghalen (vergelijk met een kopie).
