---
title: "Clubbaas v739: beoordelingsgesprek van de manager voor burgerschap"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
---

## Decided
- Beoordelingsgesprek van de manager (burgerschap), voorgesteld door een collega: na elk toernooi scoort de leerling zichzelf op zes onderdelen (C.GESPREK_DELEN, 1 tot 4), ziet per onderdeel wat het spel zag (gesprekFeiten in server/clubbaas.js), krijgt een spinnenweb (gsWeb in clubbaas-later.js, vorig gesprek als stippellijn) en kiest een leerdoel in een eigen zin. Het volgende gesprek begint met de vraag of het vorige doel gelukt is.
- Momenten staan vast in C.GESPREKKEN (clubbaas-data.js): 18 dec 10.30, 4 jan, 22 feb; elk drie weken open. Een nieuw toernooi: daar een regel bij.
- Beloning R.gesprekMunten = 100 (de gebruiker verhoogde het van 50).
- Remmen tegen doorklikken, gekozen door de gebruiker: overal hetzelfde cijfer wordt geweigerd, en C.gesprekZin eist een echte zin van zes woorden (geen rommel, geen herhaling, niet het voorbeeld). Server en pagina gebruiken dezelfde functie. In beheer een vlaggetje bij een gesprek dat binnen een minuut is ingevuld (g.duur, uit de browser) of nergens lager scoort dan een 3.
- Tellers voor de feiten staan in tm.gt (methode gtel): vs, deal, huur, nodig, oefen, verl, terug, woord. Ze beginnen na elk gesprek opnieuw en tellen pas vanaf deze versie.
- De docent leest alles in beheer, tabblad Gesprekken. De liga bewaart een kopie per club onder gesprek:<id>, los van de momentopname, zodat de eigen tekst van een leerling nooit bij andere leerlingen komt.

## Tried and ruled out
- Tegenspraak van het spel (een geel vak "Klopt dit?" als de score niet past bij de tellers, met verplichte uitleg): gebouwd en getest, daarna op verzoek van de gebruiker weer weggehaald.
- Een score uit de spelgegevens afleiden (1 tot 4): willekeurig. De feiten staan als gewone zin naast de eigen score.
- Het gesprek in de momentopname (snap) meesturen: die gaat ook naar andere clubs.
- Goedkeuren door de docent voordat de munten komen: de gebruiker koos alleen het vlaggetje.

## Watch out
- Eerlijk spel kan het spel niet meten: daar staat een denkvraag.
- Lokaal testen: POST /api/clubbaas/test/gesprek {id, wis} zet een proefgesprek open voor de testclub; /test/beheer-gesprek geeft de lijst voor beheer. Het script van een testpagina kan het gesprek al afronden: per schermmaat een nieuw proefgesprek openen.
- server/clubbaas.js is ASCII: geen letters met accenten in nieuwe teksten daar.
- Een vage maar nette zin komt door gesprekZin; inhoud beoordelen kan alleen de docent.
