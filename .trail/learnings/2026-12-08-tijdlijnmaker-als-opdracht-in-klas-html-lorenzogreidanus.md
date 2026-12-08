---
title: Tijdlijnmaker als opdracht in klas.html en dictee van de docent nooit zonder eind (v611)
author: LorenzoGreidanus
date: 2026-12-08
branch: Live-branch
touches:
  - leermiddelen/dictee.html
  - leermiddelen/index.html
  - leermiddelen/klas.html
  - leermiddelen/vakspel.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Tijdlijnmaker als opdracht vanuit klas.html: een eigen optie tijdlijn in de verborgen keuzelijst #opSpel (optgroup "Maken en inleveren"), dus een tegel bij Nieuwe opdracht. Hij loopt door het oefeningpad (isOefening) met oefKeuzes.tijdlijn vooraf leeg, zodat er geen verborgen kader wordt geladen. Geen aantal: min is altijd 1 en het veld is verborgen. Zonder kz; de opdracht met kaartjes (kz tl=<id>) maak je nog in de Tijdlijnmaker zelf.
- index.html toont spel tijdlijn met een eigen stuk in toonOpdracht: "maak de tijdlijn en lever hem in", Ingeleverd in plaats van een aantal goed, link tijdlijn.html?[kz&]start=1.
- Dictee van de docent is nooit zonder eind: dictee.html zet CFG.geenOneindig en verbergt .aantalrij zodra docent gezet is (week, tekst of eigen); vakspel.js start() negeert zo dan. De oorzaak was lg-aantal = 0 in localStorage: de Startknop begon dan oneindig, en een oneindige ronde meldt geen waarde, dus de opdracht telde niet als gemaakt.
## Tried and ruled out
- tijdlijn toevoegen aan KLASSPELLEN in klas.html: die lijst bepaalt ook welke spellen een klas ziet.
## Watch out
- Functies in klas.html zitten in een closure: testen via klikken (#opNieuw, #opTegels .op2tegel, #opZet), met lg-klas-docent in localStorage en een klas uit POST /api/kamer { spel: "klas" }.
- Niet getest: inleveren van een tijdlijn bij een opdracht zonder kz en een rooster met een eigen aantal zinnen.
