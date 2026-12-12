---
title: "Clubbaas v666: onderdelen en topografie, terugkomers, weekdoel, leeroverzicht, eenheden nakijken"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/typen.js
  - server/clubbaas.js
  - server/typen-server.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
---

## Decided
- Nakijken van getypte antwoorden (typen.js en typen-server.js, gelijk houden): norm schrijft een getal met een eenheid op een manier (0,25kg = 0,25 kg = 0.25 kg, m² = m2); het kale getal telt bij elke eenheid; een tijd 13:30 mag als 13.30, 13u30. eenheidMoet: staat hetzelfde getal met een andere eenheid bij de foute antwoorden, dan telt het kale getal niet en meldt keurOpen eenheid: true. antwoordVorm geeft de aanwijzing onder het invulveld (getal, eenheid, eenheid!, geld, procent, breuk, tijd, woord, zin).
- Clubbaas /vraag: deel=<onderdeel> filtert op q.t; de server stuurt delen mee. Vak topo: de kaarten uit topo.json via laadTopo, alleen soort naam, q.t is de kaart; de pagina tekent met TOPOVRAAG (topo-vraag.js). De router geeft deel door aan de club.
- Terugkomers: tm.mis[vak] (bij topo per kaart) onthoudt het kenmerk van een foute vraag; na R.herNa vragen komt hij met kans R.herKans terug en levert R.herFactor op. Met kans R.zwakKans komt een vraag uit de zwakste plek van het vak.
- Weekdoel: tm.weekdoel, de leerling kiest zelf een vak (niet het meest gedane van vorige week), R.weekDoelN goede antwoorden geeft R.weekDoelMunten. tm.leer telt goed en fout per vak per week.
- Docent: de club stuurt leerKort mee met zet; de liga haalt het uit de momentopname en bewaart het als leer:<id> (andere clubs zien het niet). beheer-lijst geeft het per club terug, beheer.html tekent de tabel Wat de clubs leren.
- Derbybeker: tm.rivaal.beker (ik of rivaal) en tm.rivaal.lijst (laatste zes); afpakken geeft R.derbyBeker.
- Seizoensoverzicht (szOverzicht) opent met een scene: beker, pijl omhoog of omlaag, of de eindplek.

## Tried and ruled out
- Speler en elftal van de week bouwen: bestond al in de krant (svw, schrijfElftal).
- De vragenbank herschrijven: de controle (scratchpad leer/audit.mjs) vond geen kapotte vragen, wel 263 waar het goede antwoord opvallend langer is. Niet herschreven zonder dat de gebruiker het naleest.
- Het weekdoel door de server laten kiezen (minst geoefende vak): een leerling kan dan een vak krijgen dat hij niet heeft.

## Watch out
- De router in behandel bouwt de url naar de club zelf op: een nieuwe parameter van /vraag moet daar ook bij, anders komt hij niet aan.
- leer telt pas vanaf v666: de eerste week staat elke club in beheer als nog geen.
- Een vraag die openstaat komt eerst terug, ook na het kiezen van een ander onderdeel (behalve bij een andere kaart).
- Beheer testen zonder sleutel: fetch in de pagina vervangen en /api/clubbaas/test/beheer-lijst gebruiken (leer/beheer.js).
- Niet gespeeld: een echte derby en een echt seizoenseinde; die schermen zijn met nagemaakte gegevens bekeken.
