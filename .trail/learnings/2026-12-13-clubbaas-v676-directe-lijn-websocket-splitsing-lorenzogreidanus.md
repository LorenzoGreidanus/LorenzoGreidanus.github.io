---
title: "Clubbaas v676: directe lijn (WebSocket), splitsing in kern en later deel, snelle tijdsberekening"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- clubbaas.js is gesplitst. De kern blijft clubbaas.js; krant, club en tenue, transfers, stand, beker, erelijst, de bekerloting en het seizoensoverzicht staan in clubbaas-later.js. Dat bestand laadt na het eerste beeld, of meteen als een ingang wordt aangeroepen (later() in de kern).
- In clubbaas-later.js loopt elke naam uit de kern via K (window.CBKERN): K.esc, K.club, K.api. Een naam die K nog niet kent, komt in de lijst bij window.CBKERN in clubbaas.js. De kern kent het late deel alleen via de ingangen (window.CBLATER). Verandert clubbaas-later.js, dan moet LATER_V in clubbaas.js mee (de eerste acht tekens van de md5 van het bestand).
- Beide bestanden worden nu met de hand onderhouden. Het splitsscript (scratchpad split/split.js, met acorn) was eenmalig.
- De directe lijn: de pagina houdt een WebSocket open met de liga (/api/clubbaas/live, ligaLijn). Na elk verzoek aan de liga en na een speelronde rekent seinen() voor elke open lijn het kenmerk (stempel) opnieuw uit en stuurt "n" + kenmerk als het veranderd is. De pagina haalt dan alles opnieuw op zodra je niet midden in iets zit. /hier elke halve minuut blijft het vangnet, en houdt de loting van de Kerstbeker op tijd.
- Het kenmerk dekt nu ook voorstellen, huur, meldingen van de liga (meldTel, alleen in het geheugen) en de instellingen van de beheerder.
- Online in de stand: een club is online zolang er een lijn openstaat van een tabblad dat in beeld is. De pagina stuurt "z" en "w" bij zichtbaar en weg; de liga meldt het de divisie met "o" + { n, s }. Weg wordt 2,5 seconde uitgesteld, anders knippert het bolletje bij een herlaad.
- Nieuwe versie: de pagina leest het versienummer uit sw.js als de lijn opnieuw verbindt of het tabblad terugkomt, zonder vaste klok. Is het nieuw, dan herlaadt de pagina op een rustig moment (schermwissel, terugkomen, een minuut niets doen) en staat er een knop in de kop.
- clubbaas.html vraagt de clubgegevens al op in de kop (window.CBVOOR); laad() pakt dat antwoord de eerste keer.
- verschil() in clubbaas-data.js onthoudt het tijdsverschil per uur en maakt de opmaker een keer. Dertig speeldagen uitrekenen ging van 35 ms naar 0,5 ms; op 17.034 tijdstippen dezelfde uitkomst als de oude.
- De liga onthoudt res:<dag> in het geheugen (resVan). Wie het leest, past het niet aan.

## Tried and ruled out
- content-visibility: auto op de kaarten van Transfers en de poules: 60 ms winst op een trage processor, maar de schuifbalk versprong op de telefoon tot 1.000 pixels.
- De versie elke anderhalve minuut opvragen: de gebruiker wilde geen vaste klok nu de lijn er is.
- Vaker dan elke halve minuut /hier vragen: kost verzoeken, de lijn doet het beter.
- De server sneller maken door de aanroepen naar de liga samen te voegen: de tijd zat niet daar maar in verschil().

## Watch out
- De eerdere les over location.reload (scrollpositie en ingetypte tekst weg) blijft gelden voor gewone verversingen: die lopen via laad(). Herladen gebeurt alleen voor een nieuwe versie van de code, en nooit in een vraag, een wedstrijd, het tenue, een invulveld of een open venster.
- Een seintje vlak na je eigen actie slaat de pagina over (eigenT, vier seconden), anders tekent het scherm opnieuw onder je handen.
- Bij een nieuwe versie herstart het object en vallen alle lijnen weg; daar hangt de versiecontrole aan. Op de echte site nog niet gezien.
- Dezelfde klasse dient clubs en de liga: lijnen staan alleen op de liga. seinen() schrijft de bijlage van een lijn terug met Object.assign, anders raken t en weg kwijt.
- De stand kent clubs van anderen niet op id: het statusseintje gaat op clubnaam (data-stn).
- Lokaal meten is traag door de testserver zelf; meet de server met een tijdelijke console.log en lees het log van wrangler.
