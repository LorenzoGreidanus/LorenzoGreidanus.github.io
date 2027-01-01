---
title: "Clubbaas v829: sneller, en bestand tegen storingen"
author: LorenzoGreidanus
date: 2027-01-01
touches:
  - leermiddelen/clubbaas-landkaart.js
  - leermiddelen/clubbaas-atelier.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
---

## Decided
- Een speelmoment loopt via heel(): storage.transaction, alles of niets. Binnen heel() nooit een ander object aanroepen (dat hangt) en binnen 30 seconden klaar zijn.
- De bussen op de kaart rijden met element.animate op een eigen svg per bus, niet met SMIL: van 635 naar 20 ms rekenwerk per seconde (4x vertraagd, 18 bussen). Onder een ander venster staan ze stil.
- Het atelier onthoudt een week (cb-motor) dat een apparaat te traag is voor 3D. De stand 3d wordt niet bewaard.
- Een bod heeft een kenmerk (bn). Valt het antwoord van de liga weg, dan vraagt de club het na. Niet op bedrag vergelijken: dan betaalt een club twee keer.
- Nederlandse tijd wordt zelf gerekend, zonder Intl. test-clubbaas-robuust.mjs vergelijkt het met Intl.
- Mislukt een verversing, dan blijft het scherm staan en volgt na 15 tot 20 seconden een nieuwe poging.

## Watch out
- Nog open: gewonnen spelers of munten kunnen wegraken als een club precies tussen ophalen en bewaren omvalt (vmeld). Een oplossing moet ook werken als club en liga even een andere versie draaien.
- Nog open: mislukken de play-offs, dan volgt geen nieuwe poging na een minuut (openMomenten kent ze niet). Regelen voor april.
- Een gewiste club laat gesprek: (beoordelingsgesprek) staan in de liga. De docent moet kiezen of dat weg mag.
- clubbaas-3d.js zit op 39,9 van de 40 kB.
