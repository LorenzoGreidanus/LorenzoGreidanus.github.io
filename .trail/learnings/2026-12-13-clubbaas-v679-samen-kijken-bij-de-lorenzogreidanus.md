---
title: "Clubbaas v679: samen kijken bij de aftrap, krant los, speler later laden, instaphulp"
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
  - vangnet.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Samen kijken: verandert in het kenmerk de ronde, het aantal bekerdagen of het aantal gespeelde rondes van de Kerstbeker, dan start de pagina een balk (aftrapKijk, aftrapStart) die aftelt naar de eerstvolgende hele minuut die minstens twintig seconden weg is. Iedereen opent dan de herhaling van zijn eigen wedstrijd. Wie op Kijk mee klikt gaat altijd, wie niets doet alleen als de pagina kalm is; in een vraag blijft de balk staan. Had de club geen wedstrijd, dan haalt aftrapCheck de balk weg na het ophalen.
- De krant komt niet meer mee bij het laden: de pagina vraagt /api/clubbaas?licht=1 en krijgt alleen liga.krantT (het moment van het nieuwste artikel). tekenKrant haalt de artikelen met /krantnu en bewaart ze in krantNu tot krantT verandert. Zonder licht=1 stuurt de server de krant nog mee, voor pagina's die nog openstaan op een oude versie.
- De Kerstbeker blijft in het antwoord: het clubhuis gebruikt hem.
- clubbaas-speler.js en clubbaas-intro.js staan niet meer in clubbaas.html. metSpeler laadt ze na het eerste beeld of als je een wedstrijd opent; toonWedstrijd loopt altijd via metSpeler.
- Instaphulp: inschrijven geeft gespeeld terug (rondes van dit seizoen in die divisie). Vanaf R.instapVanaf rondes krijgt een nieuwe club R.instapPerRonde munten per ronde (hoogstens R.instapMax) en R.instapDagen dagen inhaalgroei per R.instapPer goede antwoorden. De bedragen koos Claude; de gebruiker heeft ze niet besproken.
- vangnet.js zet window.VANGNET_INFO() achter de melding (versie en scherm) en heeft window.VANGNET.meld voor iets dat geen fout in de code is, zoals een script dat niet laadt.
- De functie die zegt of de pagina in rust is, heet kalm(). rustig() is weer alleen: wil deze leerling minder beweging.

## Tried and ruled out
- De Kerstbeker ook los ophalen: het clubhuis toont je poule en de beker begint 19 december; te veel risico voor 26 kB.
- Fouten apart naar de server van Clubbaas sturen: het vangnet deed dat al, naar Storingen in beheer.
- De gezichtjes op het startscherm lichter maken: ze zijn alleen donker in de headless testbrowser, overal in het spel.

## Watch out
- In v676 stonden er twee functies rustig() in clubbaas.js; de tweede won, waardoor de krant niet meer vloeiend scrolde. Een nieuwe functie in de kern eerst zoeken op naam.
- De pagina past het kenmerk pas aan bij het ophalen. In de vragen wordt niet opgehaald, dus aftrapKen onthoudt zelf welk kenmerk de balk al gestart heeft; anders start elk volgend seintje hem opnieuw.
- liga.krant kan ontbreken. Lees het moment van de nieuwste krant uit liga.krantT.
- De balk en het startscherm zijn vaste donkere vlakken met vaste lichte tekst.
