---
title: "Clubbaas v674: complete emblemen, clubnaam in het logo, rijke symbolen"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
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
- Het tabblad Logo begint met een galerij van zestien complete emblemen (EMBLEMEN in clubbaas.js: naam, vorm, vulling, naam erin, symbool). Acht hebben de clubnaam erin, acht niet: de gebruiker wilde niet overal een naam. Daaronder "Zelf aanpassen" met vorm, vulling, naam en symbool.
- De clubnaam in het logo zit in de vorm: "vorm:vulling:extra" met extra naamring of lint (LOGOEXTRA). vormOk bewaart alleen die drie delen. De server zet in uiterlijk(tm) met C.vormVol de clubnaam en het jaar van tm.gemaakt erachter. Een leerling kan dus geen eigen tekst in het logo zetten, en een naamswijziging loopt vanzelf mee.
- Tien rijke symbolen in LOGOS (kopleeuw, kopstier, kopwolf, arend, kopuil, kophert, kopbeer, kopvos, burchttoren, zeilschip): lagen [kleur, pad, opties], T is de tekenkleur en D de kleur van het veld. Zonder 'heel' is het pad de linkerhelft en wordt het gespiegeld.
- Elk logo heeft een inktrand. Bij een drukke vulling staat het symbool op een medaillon. Bij een lint schuiven medaillon en symbool omhoog; bij drie sterren, een lauwerkrans en een ringvulling is het symbool kleiner.
- De naam in de ring staat midden in de band (b0 tot b1 per vorm), over hoogstens 215 graden, met het jaar en twee stippen onderaan. De lettergrootte volgt de bandbreedte en de lengte van de naam.
- Nieuwe vormen: kroon, punt, blok, rondkroon, spits, burcht. Nieuwe vullingen: ring, kwart, smal, schuin, kruis, kop, stralen, chevron, golven, blokken, sterren, lauwer.

## Tried and ruled out
- Bestaande clublogo's natekenen: niet gedaan, een clublogo is een beeldmerk. Clubkleuren mogen wel.
- Zestien losse "stijlen" (alleen vorm en vulling) als snelle keuze: de gebruiker vond het niet goed genoeg; vervangen door complete emblemen.
- De naam in de ring op een vaste straal met een vaste lettergrootte: hij stond tegen de buitenrand en botste met het jaar.
- Een naamring die een ovaal of schild helemaal vult met de tweede kleur: de naam zweefde los. Nu een losse ring op het veld.
- Lint over een lauwerkrans of over golven met een toren: het lint sneed de tekening af.

## Watch out
- Logo's van andere clubs krijgen hun naam pas als de liga de club opnieuw vastlegt (volgende speelronde).
- logoSvg is ongeveer 7 procent kleiner door de ruimere viewBox voor de inktrand en het lint.
- De oude symbolen (haan, kroon, anker) zijn eenvoudiger getekend dan de tien nieuwe.
- Op kleine maat is de naam niet te lezen.
