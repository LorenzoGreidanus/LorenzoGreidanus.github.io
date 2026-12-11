---
title: "Clubbaas: bekerwedstrijd scouten, intro Kerstbeker in 3D en klaartoets wiskunde (v647)"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/maken.html
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Scout en "volgende tegenstander" volgen nu ook de beker. Liga-functie bekerTegen(id, nu) in server/clubbaas.js kijkt of er voor de volgende competitieronde nog een Kerstbeker- of Klassenbekerwedstrijd komt (poule, knock-out of troostfinale) en geeft de snap van de tegenstander. volgendeTegen() en /stand gebruiken hem.
- /stand geeft bij een bekerwedstrijd uit.tegen met beker, rondeNaam en tijd; de competitietegenstander staat dan in uit.tegenComp. De client toont die onder "Daarna" en in het seizoensoverzicht.
- De sleutel van een scoutrapport is het tijdstip van de wedstrijd waar het bij hoort (x.tijd van de liga, anders C.volgendeWedstrijd). publiek() toont het rapport zolang sleutel > nu.
- Intro voor Kerstbekerwedstrijden: leermiddelen/clubbaas-intro.js (CBINTRO), eigen WebGL zonder bibliotheek omdat de CSP geen CDN toelaat. Een keer per wedstrijd per browser (localStorage cb-intro3d-<dag>-<m>), niet op het digibord en niet bij minder beweging.
- De kaart aan het eind is een tv-graphic: twee schuine balken met clubkleur, een ruit met VS, geen Caveat.
- Kant-en-klare toetsen buiten lezen: klaartoets.js, openen met maken.html?klaartoets=<id>. Eerste: oppervlakte-bb (wiskunde, 12 vragen, 27 punten, rekenstappen als schema tabel).

## Tried and ruled out
- Het rapport vergelijken met C.volgendeWedstrijd(nu) in publiek(): een rapport over een bekerwedstrijd verdween dan meteen.
- De troostfinale in de laatste bekerronde zoeken: die staat apart in beker.troost en kerst.troost; bekerTegen leest hem daar.
- Een donkere band over de hele breedte achter de tv-kaart: leek een losse zwarte balk naast de wedstrijd.
- Witte spanten op het dak: het stadion leek een draadmodel; nu gedempt blauwgrijs.
- Opnemen met een virtuele klok: het script bleef hangen rond beeld 300. Per beeld INTRO.teken(t), 25 ms wachten en de animaties zelf zetten.

## Watch out
- Is de tegenstander van de volgende knock-outronde nog niet bekend, dan geeft bekerTegen null en scout je de competitietegenstander.
- Open antwoorden in een toets: de server klapt spaties in maar haalt ze niet weg. Geef "36 cm2" en "36cm2" allebei als antwoord.
- Een toetsnaam is hooguit 80 tekens.
- Bestanden die met een onderstreepje beginnen, serveert de lokale worker niet.
- De doelpunten in de intro zijn vaste scenes, niet de echte goals van de wedstrijd.
