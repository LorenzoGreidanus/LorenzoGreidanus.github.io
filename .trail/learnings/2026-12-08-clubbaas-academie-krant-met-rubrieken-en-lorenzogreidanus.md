---
title: "Clubbaas: academie, krant met rubrieken en loting als show (v604)"
author: LorenzoGreidanus
date: 2026-12-08
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-teken.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Academie (tm.academie 1-4, R.academie*, in clubbaas-data.js): route /academie { id, terug }. Een speler krijgt s.academie = tijdstip van terugkeer (7 dagen), kost 150 munten, komt bij /lees 2 kwaliteit beter en volledig fit terug. Een speler tegelijk. Niveau bepaalt de hoogste kwaliteit die je mag sturen (60/70/80/90). Uitbouwen via /upgrade wat academie, meteen klaar, elke stap 25% duurder dan de vorige (400, 500, 625): keuze van de gebruiker.
- Afwezigheid loopt via de bestaande weg(s) (server en client) en besteElf: daar is s.academie naast blessure en schorsing gezet. Verkoop en ja op een voorstel van een andere club worden geweigerd zolang de speler op de academie zit.
- Krant: rubriekbalk (rubVan, RUBRIEKEN, krantRub) en drie vaste tegels op de voorpagina (vasteRubrieken). De server stuurt met krantVoor() de 16 nieuwste artikelen plus altijd het nieuwste svw-, elftal- en grafiekartikel: die zakten anders na een paar rondes uit beeld, dat was de klacht.
- Loting Kerstbeker: automatisch, geen stap-voor-stap-knop (gebruiker wil geen knoppen). Per bal: divisie en stand eerst, dan naam, dan lichtrad langs de poules. kerstOverzicht geeft plek en punten per club mee. bekerGroot(maat) tekent de gouden beker.

## Tried and ruled out
- Geschorste spelers weigeren voor de academie: een schorsing geldt een wedstrijd, dus die mogen wel. Alleen geblesseerd en gehuurd worden geweigerd.
- 4K-video via Page.startScreencast: levert altijd css-punten, ook met deviceScaleFactor 2 en maxWidth. Werkt wel: pagina 5x vertragen (setTimeout, performance.now en Animation.setPlaybackRate) en per beeld captureScreenshot op schaal 2 (scratchpad lot4k.js).

## Watch out
- wacht() in de loting telt met performance.now en requestAnimationFrame, niet met setTimeout: wie de loting wil vertragen moet performance.now omleiden.
- Lokaal testen: /test/academie zet de speler op de academie op klaar; daarna GET van de club geeft het nieuws en de nieuwe kwaliteit.
- De bewaarde basis houdt het id van een speler op de academie; zorgElf vervangt hem pas bij de wedstrijd, net als bij een blessure.
