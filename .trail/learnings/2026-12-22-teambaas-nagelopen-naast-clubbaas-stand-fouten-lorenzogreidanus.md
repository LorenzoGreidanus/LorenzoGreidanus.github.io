---
title: "Teambaas nagelopen naast Clubbaas: stand, fouten en volgorde (niets gebouwd)"
author: LorenzoGreidanus
date: 2026-12-22
branch: Live-branch
cost: { minutes: 7, tokens: 186887 }
touches:
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-26T18-38-29Z__leermiddelen-familie-vakspellen.md"
  - ".impeccable/critique/2026-09-26T18-38-30Z__leermiddelen-familie-actiespellen.md"
---

## Decided
- Alleen nagelopen, geen code gewijzigd. Keuze van de gebruiker op 15 december: uiterlijk (klaar, v711), meteen live (klaar, v711), snelheid (niet nodig, ongeveer 143 kB), krant met lezen (nog niets van gebouwd).
- Bevestigde fouten met de meeste impact, in server/teambaas.js:
  - De race gebruikt de bewaarde snap. Een upgrade die afloopt terwijl de leerling weg is, telt niet mee; /upgrade en /vraag ronden wel af maar sturen de liga niets. Voorstel: jobs meesturen in snap() en bij rijden() toepassen als eind voor de start ligt.
  - klaar is afgerond op een halve seconde: gelijke tijden gaan op lijstvolgorde. Voorstel: exact moment van de finish uitrekenen. De pagina sorteert bovendien op hele seconden; sorteer na de finish op sim.uitslag.
  - seizoenKlaar() verwerkt paar voor paar: bij drie divisies zakt nummer 9 en 10 van divisie 1 door naar divisie 3. Voorstel: eerst alle wissels bepalen, zoals Clubbaas.
  - Na promotie toont Race de race van de nieuwe divisie; res:<week>[id].div bevat de juiste.
  - Geen wachttijd na een fout antwoord en elke GET /vraag geeft een nieuwe vraag. Clubbaas heeft foutWacht en geeft de open vraag terug.
- Bevestigd in leermiddelen/teambaas.js: "Helaas, het was: undefined" bij een mislukt antwoord; een snelle strategieklik kan verloren gaan; het hoofdkwartier springt naar boven en wist een half getypte naam bij verversen; op zondag na 20.00 staat de verkeerde baan bij de volgende race.
- Ontbreekt nog: krant, beheer van team- en coureursnamen, opruimen van race: records na account weg, eindstand en prijs na een seizoen, uitslag verbergen tot je hebt gekeken, vakantiepauze, emblemen in de race.

## Tried and ruled out
- Helmen die na opslaan blijven draaien: weerlegd, teambaas-helm.js filtert op isConnected.
- Dubbele racemunten: aangetoond in een nagebootst object met twee gelijktijdige /lees-verzoeken, maar niet op de lokale worker (vier races, telkens 20 verzoeken tegelijk). Een controle op x.week <= laatsteWeek is een regel werk.
- Alleen schoolaccounts voor Teambaas: bij v659 is bewust gekozen om de rest van de site open te laten. Dus eerst vragen.

## Watch out
- Eerste seizoen eindigt volgens de kalender op 3 januari 2027 (zes zondagen vanaf 29 november). Live niet nagekeken: stand, aantal divisies en teams.
- alarm() rijdt altijd de race: een extra alarm om 19.00 voor een melding zou de race te vroeg rijden.
- Schermen gingen lokaal zonder fouten op 1366x768 en 375 breed. Op de telefoon vallen de startlichten over de kop en staat de vraag pas onder vier kaarten.
