---
title: "Clubbaas v719: Pupil van de week en voorbeschouwing van de Kerstbeker-poules"
author: LorenzoGreidanus
date: 2026-12-16
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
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
- Pupil van de week (v719): lg.pupil in de liga, per week (maandag als sleutel), hamer vrijdag 12.00 Nederlandse tijd. Alleen divisie 1 t/m 3 (PUPIL.divMax). Geheim bod: elke club een keer, minstens 150, niet te veranderen; je ziet alleen je eigen bod en het aantal biedingen. Hoogste wint, bij gelijk wie het eerst bood. Talent nu 60-65, plafond 78-84 (keuze gebruiker). Eerste week 2027-01-04 (PUPIL.vanaf), niet in vakanties.
- Het bod staat in tm.biedt onder "P<week>", zodat de bestaande selectiecontrole en de veilingmeldingen (meldingen(): gewonnen/overboden) het afhandelen. Bij gewonnen gaan jeugd/pot mee en groei begint op 0.
- Voorbeschouwing van de Kerstbeker-poules (kerstVoorKrant, via /hier): een keer per Kerstbeker (k.vb), voor de eerste poulewedstrijd, in de krant van elke divisie. Sterkte = snap.kw. Zwaarste/lichtste/spannendste poule, grootste favoriet, per eigen club de rol in de poule, leesvraag. Het plaatje toont alleen de eigen en de gelabelde poules.

## Tried and ruled out
- Alle poules in het plaatje van de voorbeschouwing: bij veel clubs een eindeloze kolom (zoals de les van 4 december al zei).

## Watch out
- Er zijn twee plekken die veilingmeldingen verwerken; meldingen() is degene die echt draait. Pas ze allebei aan.
- Lokaal testen: POST /api/clubbaas/test/pupil?test=p1 met {"sluit":true} of {"wis":true}. Testclubs p1-p3 zitten lokaal in divisie 13: zet divMax tijdelijk hoger om te bieden, en weer terug.
- De lokale testworker gebruikt nu --persist-to ../.wrangler-state; testclub q2 bestaat daar niet, de schermtest draai je met: node server/test-clubbaas-scherm.mjs http://127.0.0.1:8787 p2
