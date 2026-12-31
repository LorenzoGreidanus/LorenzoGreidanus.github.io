---
title: "Clubbaas v827: de spelersbus in 3D en zelf te ontwerpen"
author: LorenzoGreidanus
date: 2026-12-31
branch: live-branch-o2ml17
touches:
  - leermiddelen/clubbaas-bus.js
  - leermiddelen/clubbaas-busscherm.js
  - leermiddelen/clubbaas-landkaart.js
  - leermiddelen/clubbaas-drie.js
  - server/clubbaas.js
---

## Decided
- `clubbaas-bus.js` (CBBUS) heeft de regels, de maten en het tekenwerk zonder 3D. De server laadt hetzelfde bestand. `tm.bus` bewaart alleen wat anders is dan de standaard; `CBBUS.vol(club)` maakt er weer een heel ontwerp van.
- Geen eigen tekst op de bus: alleen de clubnaam, die al gekeurd is. Daarom hoeft Beheer hier niets te kunnen weghalen.
- De bus hoort bij de kaart: zelfde datum (8 januari) en zelfde knop in Beheer ("Clubs op de kaart").
- Op de kaart zijn de bussen svg met diepte. Achttien keer WebGL is te zwaar; echt 3D is er alleen in het ontwerpscherm en bij "Bekijk deze bus".

## Watch out
- Een `T.beeld` keert het plaatje om als je er van achteren tegenaan kijkt, zodat letters leesbaar blijven. Op de bus moet dat uit (`spiegel: 1`), anders steekt de andere zijkant erdoorheen.
- (v828) Achter de ramen zitten de gezichten van de eigen selectie, in hun eigen kleur en niet in tenue: anders vallen ze weg tegen de bus. Van een andere club komen de namen pas bij het openen (`/landkaart?bus=clubnaam`), op alfabet, zodat niemand de opstelling eraan ziet.
