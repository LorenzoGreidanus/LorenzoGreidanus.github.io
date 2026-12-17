---
title: "Clubbaas v737: poules van de Kerstbeker voorspellen"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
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
- Poules van de Kerstbeker voorspellen (v737). De gebruiker koos: per poule de nummers 1 en 2 in de goede volgorde, 25 munten per goede poule (R.kerstPoule), wijzigen tot de eerste poulewedstrijd. Geen bonus voor alles goed.
- Opslag in de liga: `lg.kerst.vsp = { clubId: { poule: [id1, id2] } }`. Route `/kerstvoorspel` met `{ g, a, b }`, waarbij a en b de plek van de club in `g.ids` zijn. `kerstVspOpen(k, nu)` bepaalt of het nog mag.
- Afrekenen in `kerstVspAfrekenen(k)`, aangeroepen in kerstSpelen na stap 2 (de derde pouleronde), een keer (`k.vspKlaar`). De club krijgt een melding `kerstvoorspeld` met goed, van en munten.
- Het overzicht geeft per poule `vsp` (twee plekken) en per rij `nr` (plek in g.ids), plus `vspOpen` en `vspTot`. De pagina (pouleVsp in clubbaas-later.js) toont twee keuzelijsten per poule en bewaart zodra beide gekozen zijn, zonder het scherm opnieuw te tekenen.
- Vriendentoernooi v736: tien clubs, voorronde van twee wedstrijden, winnaars in verschillende kwartfinales.

## Tried and ruled out
- Niets geprobeerd en verworpen.

## Watch out
- Poules hebben alleen een letter voor de eerste zestien ("ABCDEFGHIJKLMNOP"); lokaal zijn er 57 poules en hebben de rest geen naam. Voorspellen werkt alleen voor poules met een naam.
- Lokaal testen: /test/kerst speelt de volgende stap van de echte lokale Kerstbeker; daarna is voorspellen dicht en is de lokale Kerstbeker verbruikt.
- Na `git stash` staan de bestanden met CRLF in de werkmap: een patchscript met \n in de zoektekst vindt dan niets. Lees met `.replace('\r\n','\n')`.
