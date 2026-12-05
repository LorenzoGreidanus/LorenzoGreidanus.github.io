---
title: "Clubbaas: markt en veilingen van een extra transferdag vooraf maken (v568)"
author: LorenzoGreidanus
date: 2026-12-05
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Liga /beheer-markt (beheer-route clubbaas-markt): maakPlan(div, dag) bewaart plan:<div>:<dag> = { seizoen, dag, gem, spelers, veilingen, weg, blijft }, met namen meteen in eig (markt:<div> en veil:<div>). Dag = C.dagVan(C.volgendExtra(nu)). vervangInPlan geeft een andere speler op dezelfde rol en laat de oude naam vrij.
- laadMarkt gebruikt op die dag plan.spelers in plaats van de aanvulling (aantal 0) en verwijdert het plan na het bewaren; nieuweVeilingen zet plan.veilingen neer met de eindtijd van dat moment.
- nieuweMarktSpeler neemt kwMax van de meegegeven dag; nieuweVeilSpeler is een eigen functie met dezelfde volgorde van toeval.

## Tried and ruled out
- Een voorbeeld berekenen zonder te bewaren: de namen moeten vastliggen, anders staat er maandag iemand anders.

## Watch out
- Lokaal testen zonder beheersleutel: POST /api/clubbaas/test/beheer-markt?test=q1 (testDag en reset om het toepassen op vandaag te testen; scratchpad plantest.js). Beheer.html kieken met nep-fetch: scratchpad kiekbeheer.js.
- Het plan rekent met de markt van het moment van maken; maak het pas kort voor de dag.
