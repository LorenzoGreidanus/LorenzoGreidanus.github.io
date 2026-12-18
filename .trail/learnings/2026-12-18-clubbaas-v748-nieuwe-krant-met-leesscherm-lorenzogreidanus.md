---
title: "Clubbaas v748: nieuwe krant met leesscherm en tweede kans bij de leesvraag"
author: LorenzoGreidanus
date: 2026-12-18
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
- De krant (v748) heeft drie vormen van een artikel in `artikelHtml(a, groot, vol)` in clubbaas-later.js: een kaart in het rooster, de opener van de voorpagina (`groot`, klasse kr-trek) en voluit in het leesscherm (`vol`). Een stuk zonder lopende tekst (lezersvraag, cartoon, voorspelspel) staat altijd voluit in het rooster.
- Een artikel opent in een eigen leesscherm (`leesScherm`), een tegelijk. De kern houdt dat bij in `krantOpen`: de klik op `data-krantopen` maakt de map leeg en zet alleen die sleutel. De knop Terug draagt dezelfde sleutel en sluit het scherm.
- De leesvraag geeft een tweede kans: in een keer goed is `R.leesGoed` (30), na een fout `R.leesTwee` (15). De club onthoudt de eerste fout in `tm.leesMis = [{ id, k, h }]`; `publiek()` stuurt die mee. Pas bij het definitieve antwoord komt het artikel in `tm.gelezen` en geeft de server het goede antwoord terug.
- De liga rekent in `/leescheck` een `hint` uit: de alinea (0 is de inleiding) met de meeste woorden uit het goede antwoord. De pagina kleurt die alinea geel (klasse kr-hint). Bij een grafiekvraag wordt de hint genegeerd.
- Filters `nieuw` en `vraag` zijn waarden van `krantRub` naast de rubrieken; `inRubriek(a, k)` beslist.
- Boven de krant staat `leesBalk` (wat nog te verdienen is), in de zijkolom `leesRoute`. "Jouw club" en "Deze week in 30 seconden" staan nu in de zijkolom.

## Tried and ruled out
- Onbeperkt opnieuw kiezen met behoud van de volle beloning, zoals in het ontwerp stond: met drie of vier antwoorden is dat gratis geld. Daarom een tweede kans voor de helft.
- Het goede antwoord al na de eerste fout terugsturen: dan is de tweede kans geen leesopdracht meer.

## Watch out
- `.kr-intro` heeft elders `color:#14224C!important`; een andere kleur in een kaart werkt alleen met `!important`.
- `.kr-30 ol` staat standaard in drie kolommen; in de zijkolom is dat teruggezet naar een kolom.
- De oude regels voor `.kr-lees` (lichte kaart met blauwe rand) staan nog hoger in clubbaas.css; het blok (v748) onderaan overschrijft ze.
- server/clubbaas.js heeft CRLF-regeleinden: een patchscript moet zijn zoektekst daaraan aanpassen.
- Na herladen weet de pagina niet meer welk antwoord goed was (`leesUitslag` leeft alleen in de sessie); dan staat er alleen dat je het goed of fout had.
