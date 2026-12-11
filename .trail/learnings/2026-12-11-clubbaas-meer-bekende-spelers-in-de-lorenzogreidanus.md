---
title: "Clubbaas: meer bekende spelers in de sterrenlijst (v651)"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
De sterrenlijst in NAMEN (leermiddelen/clubbaas-data.js) gaat van 131 naar 462 namen. De lijst was per positie zo kort (7 tot 23) dat spelers met kwaliteit 74 of hoger al snel een onbekende naam kregen. 310 van de 331 namen stonden al bij de gewone spelers en zijn verplaatst naar de sterren van dezelfde positie, met dezelfde spelling; 21 zijn nieuw. NAMEN_VERSIE blijft 4: bestaande spelers houden hun naam.

## Tried and ruled out
De markt zelf aanpassen (meer spelers van 75 tot 85 te koop): de vraag kon ook zo gelezen worden, maar aantal en kwaliteit op de markt hangen af van het gemiddelde van de divisie en zijn eerder met de gebruiker afgesteld. Alleen namen toegevoegd en de keuze teruggelegd.

## Watch out
Namen toevoegen gaat met scratchpad cb10/sterren.js: die vergelijkt zonder accenten met ster, rest en LEGENDES en verplaatst een naam die al bij rest staat in plaats van hem dubbel op te nemen. Een naam mag maar op een plek staan, want de liga houdt per naam een eigenaar bij (eig).
