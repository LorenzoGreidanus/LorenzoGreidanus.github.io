---
title: "Clubbaas 3D-stadion, opbouw en tactiek in de herhaling (v503)"
author: LorenzoGreidanus
date: 2026-12-01
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Herhaling (startSpeler): segs krijgen een 'opbouw' voor elke kans zonder sh (keten: verdediger, middenvelder, aangever); acties[] overschrijven plekken (dribbel, vrijlopen, doorbrekende lopers), daarna zetten de dichtstbijzijnde verdedigers druk (sterkte uit tkOp(k, t).druk).
- tkOp(k, t): sim.tactiek[k] (nieuw op de server, beginTk) en plan B uit tactiek-momenten met tk; plaats() past linie, breedte en stijl toe; de opbouw volgt via (vleugels langs de lijn, midden centraal, lang in een boog).
- 3D: #cbWedVeld heeft cb-3d (rotateX(KANTEL=32deg) om de onderrand, preserve-3d); gezichtjes en bal krijgen RECHT (rotateX(-32deg)), de bal translateZ voor hoogte.
- Het stadion is een canvas (#cbDoek) achter het veld: tekenStadion(niveau, k1, k2) projecteert met dezelfde camera als CSS (perspective 1100px vanuit midden boven) een ring met afgeronde hoeken, een profiel van rijen (en vanaf niveau 4 een tweede ring en dak), schildert van achter naar voor. Een keer per wedstrijd en bij resize.
- Clubhuis: stadionSvg is isometrisch (p(x, y, z)), niveau 1 tot 5 bouwt tribunes, daken, masten en scorebord. Klasse cb-stadionplaat (cb-stadion is van de herhaling).
## Tried and ruled out
- Tribunes als CSS-vlakken (cb-wand) met rotateX/rotateY: te druk, liepen door of kruisten elkaar in de hoeken; ook met verstek (cos 58 maal de diepte) bleef het een lijst. Vervangen door het canvas.
- Een 3D-bibliotheek van een CDN: de CSP staat alleen eigen scripts toe.
## Watch out
- De schermafbeeldingen met Page.captureScreenshot: clip in documentcoordinaten (plus scrollY).
- window.CBSTADION(n) tekent het stadion opnieuw op niveau n (handig om te testen).
