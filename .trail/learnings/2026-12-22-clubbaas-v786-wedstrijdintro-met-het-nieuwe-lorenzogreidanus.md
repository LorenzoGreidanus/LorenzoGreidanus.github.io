---
title: "Clubbaas v786: wedstrijdintro met het nieuwe 3D-stadion"
author: LorenzoGreidanus
date: 2026-12-22
branch: Live-branch
cost: { minutes: 29, tokens: 61113 }
touches:
  - leermiddelen/clubbaas-3d.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- clubbaas-intro.js tekent met de bouwstenen van clubbaas-3d.js (o.laad3d = met3d): het stadion met ingang, slagschaduw, publiek op stoelen, net en dezelfde bal. Kerst: sneeuw, markt, boom en een beker op de middenstip. De api, tijden, doelpunten en landing zijn gelijk gebleven.
- Zonder OES_element_index_uint, zonder de module, bij een kapotte shader of een te trage opbouw (2,5 s) speelt de oude weg. Die code blijft dus nodig.
- toonWedstrijd laadt clubbaas-3d.js alvast, behalve bij oefenwedstrijden.
## Tried and ruled out
- Traag apparaat herkennen aan de tijd tussen beelden: bij 30 beelden per seconde leek alles traag. Alleen de eigen tekentijd telt.
- Lichte vlek achter gezichten bij donkere tenues: ogen en mond vielen weg.
## Watch out
- Op een staande telefoon is er met opzet geen landing op de herhaling; de overgang loopt via clubblauw.
- clubbaas-3d.js heeft minder dan 50 bytes ruimte tot 40.000 bytes gzip.
- Alleen gemeten op een snelle videokaart.
