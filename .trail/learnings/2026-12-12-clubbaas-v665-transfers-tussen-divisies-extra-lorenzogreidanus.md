---
title: "Clubbaas v665: transfers tussen divisies, extra speeldagen vanzelf, intro op telefoon"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - leermiddelen/wedstrijd-intro.mp3
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Transfers tussen divisies (lg.vs met x.divNaar als de verkoper in een andere divisie zit). Regels in vsKruisMag: prijs bij de waarde (R.vsKruisKoop 70 tot 150 procent, R.vsKruisHuur 50 tot 200 procent van het gewone huurbedrag, ook bij een tegenbod), naar een lagere divisie hoogstens gemKw plus R.marktBoven, per week 1 speler halen en 1 laten gaan (lg.vsKruis, van is wie hem haalt; de gebruiker wilde kopen en verkopen gesplitst), dezelfde speler niet twee keer binnen R.vsVastDagen, niet in de laatste R.vsKruisSlot rondes of tijdens de play-offs. De regel binnen de eigen divisie (vsWeekMax 2, samen) is niet aangeraakt.
- Tijdens de Kerstbeker (kerstvakantie tot lg.kerst.klaar) geen kopen of huren bij andere clubs, ook niet in de eigen divisie: vsKerstDicht in vsMag. Markt en veilingen vallen er buiten.
- Extra speeldagen plant de liga nu zelf: planExtra in werkRondes vergelijkt de rondes van de langste divisie plus een dag play-offs met C.speeldagenTot(nu, C.SEIZOENKLAAR[seizoen]) en zet de tekortkomende dagen in lg.extra (C.extraErbij: eerst maandag en woensdag, dan vrijdag, gelijk verdeeld). C.zetExtra geeft ze aan speeldagenRond; de client krijgt ze via liga.extra, de club via naarLiga. Een geplande dag blijft staan.
- Intro: bij elke wedstrijd die je terugkijkt (niet alleen de eigen club), zonder muziek buiten de Kerstbeker (wedstrijd-intro.mp3 verwijderd). Op een staand beeld draait slotOpst naar de korte kant zodat het veld rechtop staat; een smal beeld kijkt wijder; teksten via @container (max-width:520px). De pagina schuift bij de start naar de lens.
- pasBij: op een plek met een andere linie dan zijn rij (buitenspelers op het middenveld in 4-4-2 en 4-2-2-2, vleugelverdedigers in 3-5-2 en 3-4-2-1) past alleen de eigen rij of dezelfde flanksoort (LB/RB, LA/RA). Een spits of centrale verdediger krijgt daar 0,8.

## Tried and ruled out
- De extra speeldagen als vaste lijst (EXTRADAGEN) bijwerken: het aantal rondes groeit met elke club die erbij komt, en de live stand is niet in te zien. Daarom rekent de liga het zelf uit.
- Een aanvaller op het middenveld verbieden: sinds v488 is een andere linie 20 procent verlies, geen verbod. Niet veranderd zonder verzoek.

## Watch out
- De knop Voorstel sturen stond van v660 tot v665 kapot live (data-vsstuur met een dubbel aanhalingsteken: de speler ging niet mee). Bij v660 was alleen de server getest. Test een knop altijd via het scherm.
- De intro onthield gezien per speelronde: de server stuurt geen m mee bij een wedstrijd. introSleutel gebruikt nu wedKeuze.m.
- Volledig scherm tijdens de intro: de echte schermvullende stand komt na de klik; zonder opnieuw meten op resize en fullscreenchange bleef de lens kleiner dan gewoon. Nagespeeld door het venster na de klik te vergroten (intro/vol2.js).
- wrangler dev stopt als een bestand uit leermiddelen verdwijnt: daarna opnieuw starten.
- Lokaal is het seizoen 10: planExtra doet daar niets (geen einddag). Getest met extra/plan.js en kruis/regels.js, die de methodes uit de broncode knippen.
- Niet getest op de echte liga: hoeveel dagen planExtra live toevoegt, de sterktegrens in het echt, het Kerstbeker-bericht op het scherm.
