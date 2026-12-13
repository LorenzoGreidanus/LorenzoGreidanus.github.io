---
title: "Beheer: Clubbaas-tabblad met vaste kop, onderdelen en kaartjes op de telefoon (v683)"
author: LorenzoGreidanus
date: 2026-12-13
branch: Live-branch
touches:
  - leermiddelen/beheer.html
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
- Het Clubbaas-tabblad van beheer (leermiddelen/beheer.html) heeft een vaste kop (.cbkop, sticky onder de bovenbalk) met de divisieknoppen en vijf onderdelen: clubs, leren, markt, regelen, winkans. Elk onderdeel is een div met data-cbpaneel; cbDeelToon toont er een en onthoudt de keuze in lg-cb-deel.
- Divisies heten bij hun naam via CBDIVNAAM en cbDn(n, lid) in beheer.html. De lijst is een kopie van C.DIVNAMEN, want beheer laadt clubbaas-data.js niet.
- Op de telefoon (tot 640 breed) worden alle tabellen in het tabblad kaartjes: cbLabels geeft elke cel het kopje van zijn kolom mee (data-l) en de klasse cbt aan de tabel. Een MutationObserver op het tabblad doet dat na elke keer tekenen, dus een nieuwe tabel doet vanzelf mee. De kleine tabel in cbBekerLijst is uitgezonderd.
- Een club aanpassen is een dialog (cbBewerk) met showModal, geen kaart onderaan.
- De kolommen stadion, sponsor, letters en rugnaam zijn een kolom Eigen teksten.

## Tried and ruled out
- De status (seizoen, ronde, fouten bij laden) in de vaste kop: de kop werd 170 pixels hoog. Hij staat nu als gewone regel eronder.
- Twee kolommen in de kaartjes: de clublijst werd 3900 pixels op de telefoon; met drie is het 3300.

## Watch out
- Testen kan alleen met een nagemaakte sleutel en een fetch die /api/beheer/clubbaas, -inst en -club omleidt naar /api/clubbaas/test/beheer-lijst, -inst en -zet (scratchpad bh/kiek2.js). Winkans en de markt van de extra transferdag hebben lokaal geen testroute.
- Komt er een divisienaam bij in clubbaas-data.js, dan ook in CBDIVNAAM.
