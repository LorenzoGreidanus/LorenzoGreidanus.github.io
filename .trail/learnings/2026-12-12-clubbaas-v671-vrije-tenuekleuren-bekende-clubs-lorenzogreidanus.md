---
title: "Clubbaas v671: vrije tenuekleuren, bekende clubs als snelle keuze, telefoonverbeteringen"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Tenuekleuren zijn vrij: C.kleurOk accepteert elke kleur als hekje plus zes hexcijfers. De server gebruikt dezelfde functie, dus die accepteert ze ook. KLEUREN (twintig) blijven als snelle stalen.
- In het tenuescherm staan vier kleurkiezers (input type=color) boven de snelle keuzes, en een kiezer voor elke rij onder "Zelf elk onderdeel kiezen". Tijdens het slepen (input) tekent alleen tenueVoorbeeld() het voorbeeld opnieuw; pas bij change wordt het hele scherm opnieuw getekend. Anders sluit het kleurvenster.
- Kleuren worden in hoofdletters bewaard, zodat MEELOPEN (mouw en sok lopen mee met k1) blijft kloppen.
- PROFS: zeventien snelle keuzes naar bekende clubs, met patroon erbij (profKit). Alleen kleuren en patronen, geen logo's. Een betaald patroon (middenbaan bij Ajax en PSG) kost gewoon munten via tenueKosten.
- Telefoon: stand met vaste kolommen zodat namen niet breken, een stip in plaats van de redenchip bij tabs die niet open zijn, groter tikgebied voor cb-link, het tenuevoorbeeld naast de drie tenues en de zes kasttabs in een raster van drie.

## Tried and ruled out
- Het hele scherm opnieuw tekenen bij elke input van de kleurkiezer: het invoerveld wordt vervangen en het kleurvenster verdwijnt.
- .cb-kleurkies zonder #cb-club input ervoor: de algemene invoerstijl won en maakte er een ovaal in een vierkant van.

## Watch out
- Groen en slecht leesbare combinaties zijn nu mogelijk. ringVan kiest al zelf een zichtbare ringkleur, het rugnummer kiest donker of licht.
- Een nieuwe club starten gebruikt nog de twintig vaste kleuren.
- De bekende clubs gebruiken de kleuren van het spel (koraal voor rood).
- Het kleurvenster van het apparaat is niet in de testbrowser te bedienen; de test zet value en stuurt input en change.
