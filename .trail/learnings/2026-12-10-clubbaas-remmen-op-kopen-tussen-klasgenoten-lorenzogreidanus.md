---
title: "Clubbaas: remmen op kopen tussen klasgenoten en aftelschermen in het midden (v630)"
author: LorenzoGreidanus
date: 2026-12-10
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Kopen tussen klasgenoten (voorstellen, soort koop) heeft twee remmen, omdat leerlingen spelers voor 10 munten heen en weer schoven: een gekochte speler kan R.vsVastDagen (7) dagen niet opnieuw aan een klasgenoot verkocht worden, en een club doet hoogstens R.vsWeekMax (2) van zulke transfers per week, kopen en verkopen samen, maandag tot en met zondag. Huren telt nergens mee en blijft altijd kunnen: dat wilde de gebruiker zo.
- De liga onthoudt de kopen twee weken in lg.vsKoop { t, van, naar, sp }. vsMag(x, ik) geeft de reden waarom een koop niet mag; hij wordt gevraagd bij een nieuw voorstel, bij ja van de verkoper en bij ja van de koper op een tegenbod. vsDoen schrijft de koop erbij.
- De pagina krijgt in de lijst van voorstellen koop { n, max, dagen } en per speler vast (tot wanneer); het formulier toont dan de reden in plaats van het bodveld.
- Aftelschermen op het digibord (.cb-intro): het label staat boven de klok, niet ernaast, en de klok schaalt ook met de breedte (min van vh en vw).

## Tried and ruled out
- De speler onthouden op zijn id: een speler krijgt bij de nieuwe club een nieuw id, dus de regel greep niet. De naam is de sleutel; een naam bestaat maar een keer.
- Een bodemprijs (helft van de waarde): voorgesteld, de gebruiker koos alleen de wachttijd en het weekmaximum.

## Watch out
- .cb-intro had geen vaste kolom. De band met logo's is 100vw breed en rekte de kolom op tot 100vw binnen een vak van 92vw: alles stond 4vw te ver naar rechts. Nu grid-template-columns:minmax(0,1fr). Een kind dat breder is dan het vak mag de kolom niet bepalen.
- Na een koop komt de speler pas bij de koper als die zijn club laadt (melding vsJa). In een test eerst de koper twee keer laten lezen.
- Aftelschermen meten met scratchpad cb10/afkiek.js (1920, 1366 en 1024 breed): het midden van elk element en of iets buiten beeld valt. /bord geeft de volgende wedstrijd van de server; de klok van de pagina verschuiven naar vlak voor dat moment.
- De gewone markt en de veilingen vallen buiten deze regels.
