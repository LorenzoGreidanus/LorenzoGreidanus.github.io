---
title: "Clubbaas v821: je club op de kaart van Nederland"
author: LorenzoGreidanus
date: 2026-12-31
touches:
  - leermiddelen/clubbaas-landkaart.js
  - leermiddelen/clubbaas-landkaart.css
  - leermiddelen/clubbaas-plaatsen.js
  - leermiddelen/clubbaas-nlkaart.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-competitie.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
---

## Decided
- Opent op 2.1 (8 januari 14.00 uur, keuze van de docent), samen met het stadion en het atelier in 3D, en is in Beheer los uit te zetten (LOSDELEN 'kaart').
- Een vaste lijst van 83 plaatsen, geen adres en geen vrije tekst: het zijn clubs van leerlingen. Het scherm zegt dat het niet je woonplaats hoeft te zijn.
- /landkaart stuurt van andere clubs alleen naam, embleem, stadion, divisie en plaats. Nooit een club-id, want dat is een account.
- Op de kaart staat een klein eigen stadion (CBLANDKAART.stadion, onder 3 kB). De grote tekening van CBTEKEN is tot 325 kB en komt pas bij een aangetikte club, 3D pas na een klik.
## Watch out
- Haal geen id uit clubbaas-plaatsen.js weg: clubs kunnen het bewaard hebben.
- De kaart is CC BY 4.0 (CBS via PDOK). De bronregel onder de kaart moet blijven staan.
- Het Clubatelier opent over het scherm Je club heen. De kaart is daarom ook te openen bij Stand: in het scherm van voor 2.2 (clubbaas-later.js) en in dat van 2.2 (clubbaas-competitie.js).
