---
title: "Teambaas v781: fouten in race, seizoenswissel, vragen en pagina hersteld"
author: LorenzoGreidanus
date: 2026-12-22
branch: Live-branch
cost: { minutes: 17, tokens: 173166 }
touches:
  - leermiddelen/teambaas-data.js
  - leermiddelen/teambaas.html
  - leermiddelen/teambaas.js
  - server/teambaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Momentopname (snap) draagt de lopende upgrades mee; bijgewerkt() past ze toe tot het startmoment. Eenmalig haalt de liga voor de eerste race verse opnamen op (lg.snapJobs), want oude opnamen kennen geen jobs.
- Finish: a.klaar is het exacte moment op de streep. De pagina sorteert auto's die binnen zijn op sim.uitslag, ook bij oude races.
- Seizoenswissel: eerst alle promoties en degradaties bepalen, dan verplaatsen. Eindstand in lg.einden (laatste 4), team haalt hem op via /uitslag en ziet hem in het nieuws. Geen prijs: dat is een keuze voor de gebruiker.
- /stand geeft laatste.div uit res:<week>, zodat je na een wissel je eigen race ziet.
- Vragen: foutWacht [3,10,20,30] zoals Clubbaas, een open vraag komt terug binnen hetzelfde vak (veld nog als het niveau anders is).
- alarm(): rijden kan alleen na het startmoment; bij een fout elke minuut opnieuw, tot drie uur na de start.
- Herhalingen blijven zes weken; een gewist account verdwijnt ook uit bewaarde races (wisUitRaces).
- Pagina: zetTeam houdt een onbewaarde strategie vast, metFocus houdt het toetsenbord op zijn plek, ververs() tekent zonder te scrollen.
- Nieuwe test: node server/test-teambaas.mjs (echte klasse, nagebootste opslag, geen server nodig).

## Tried and ruled out
- Bij elke race alle teams om een verse opname vragen: onnodig zodra de jobs in de opname zitten.

## Watch out
- Racemunten: twee /lees tegelijk vragen dezelfde uitslag op; de controle op x.week staat na de await. Clubbaas heeft in /lees een vergelijkbare lus; daar niet nagelopen.
- Een wijziging in sw.js herlaadt de lokale worker: niet tegelijk met een schermtest doen.
- Een ander vak kiezen vervangt de open vraag nog wel, net als in Clubbaas.
