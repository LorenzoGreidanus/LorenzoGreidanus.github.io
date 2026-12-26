---
title: "Clubbaas v808: zes reparaties"
author: LorenzoGreidanus
date: 2026-12-26
touches:
  - leermiddelen/bank.js
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-kern.css
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas-uitleg.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - leermiddelen/stad-vragen/reken.json
  - server/test-alles.mjs
---

## Decided
- Bord en Cijfers tellen met dezelfde functie, telSchoten in clubbaas-speler.js. Na het laatste schot gelden de bewaarde verwachte goals.
- De wissellijst rekent kwaliteit x pasBij x fitheid, zoals de wedstrijd. Bij een bankspeler staan plekken van wie bij de aftrap uitvalt bovenaan.
- mistAftrap(s) zegt of iemand de volgende wedstrijd mist; weg(s) zegt of hij nu niet kan spelen. In de Lentebeker telt alleen de academie.
- Alleen de 25 kapotte klokantwoorden in reken.json vervangen, niet het bestand opnieuw gemaakt.

## Tried and ruled out
- Alleen het uur afronden bij 'wijzers verwisseld': vier keer lag die tijd vlak bij het goede antwoord. Zo'n antwoord doet nu niet mee.
- 'Kan niet spelen' in de voorleestekst: niet waar voor wie voor de volgende wedstrijd hersteld is.
- De wissellijst op alleen het verschil in kwaliteit: een goede speler die geblesseerd is, zakte dan uit de lijst.

## Watch out
- weg(s) gaat over nu. Gebruik voor een uitspraak over de volgende wedstrijd mistAftrap(s).
- Assistent en veld gebruiken in de Lentebeker nog weg(s): aanpassen voor 20 februari.
