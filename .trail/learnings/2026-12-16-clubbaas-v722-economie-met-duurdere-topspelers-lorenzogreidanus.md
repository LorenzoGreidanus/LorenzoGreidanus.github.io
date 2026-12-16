---
title: "Clubbaas v722: economie met duurdere topspelers, salarissen, topperveiling en overzicht"
author: LorenzoGreidanus
date: 2026-12-16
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
- Economie v722, na de heranalyse (munten stapelen op, spelers te goedkoop). Geen jeugdinternaat (keuze van de gebruiker).
- C.waarde: boven de 80 steil omhoog (+18 * (kw-80)^2): 85 = 1.020, 90 = 2.470. Tot en met 80 gelijk. C.waardeOud is de oude formule.
- Verkoopwaarde = basisWaarde(s) in server/clubbaas.js: min(waarde, max(waardeOud, s.betaald)). s.betaald wordt gezet bij markt, veiling, legende en kopen van een klasgenoot. Zo wordt niemand met een oude topspeler in een klap rijk.
- Salarissen: R.salaris 3 procent van C.salarisVan(spelers) per week, vanaf R.salarisVanaf (2027-01-04), in de dagcontrole van de club (tm.salarisWeek). Talenten en huur tellen niet; niet in een vakantie, nooit onder nul, geen inhaal.
- Stadion tot niveau 7 (4.000 en 7.000 munten), complex tot 6 (5.000, vierde veld). Thuisvoordeel en selectie groeien niet verder; de tekeningen blijven die van niveau 5.
- Topper van de week: lg.topper[div], geheim bod tot vrijdag 15.00, const TOPPER, routes /topper-bied en lokaal /test/topper {div, maak, sluit, wis}. Sleutel in tm.biedt: "T" + div + ":" + week.
- Prijsindex lg.prijsIdx (veilingbod gedeeld door waarde, voortschrijdend); de prijsband tussen divisies vermenigvuldigt ermee, nooit onder 1.
- Economie-overzicht: de club stuurt ecoKort(tm) mee met zet, de liga bewaart eco:<id> (niet in de snap) en ecolog per dag; beheer tabblad Economie via /api/beheer/clubbaas-eco. tm.eco telt per week het verschil in munten bij elke bewaarClub.
- De wedstrijdlijst in de krant (.kr-vsl) klapt om op zijn eigen breedte (container query 520px).

## Tried and ruled out
- Munten en eco in de snap zetten: de snap zien andere clubs.
- De beloning voor vragen verlagen of een plafond op munten: straft leren.
- Verkopen tegen de nieuwe waarde voor iedereen: een speler van 90 zou ineens 1.976 opleveren.

## Watch out
- Een bod dat opzij staat en terugkomt telt in tm.eco bij uit en bij in.
- Salaris testen: zet R.salarisVanaf lokaal tijdelijk terug en zet hem daarna weer op 2027-01-04.
- De .kr-vsl media query op 720px werkt niet in een smalle kolom op een breed scherm; daarom de container query.
