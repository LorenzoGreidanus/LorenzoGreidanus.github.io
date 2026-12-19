---
title: "Clubbaas v769: alle schermen telefoonvriendelijker"
author: LorenzoGreidanus
date: 2026-12-19
branch: Live-branch
touches:
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Telefoon (v769), alleen CSS aan het eind van clubbaas.css plus kleine wijzigingen in tekenOpstelling.
- Opstelling: de bank staat direct onder het veld (flex met order op `.cb-opst3[data-mtab="veld"] > section.cb-kaart`); legenda, hulptekst en bewaarde opstellingen komen daarna. Bank in twee kolommen, bij een blessure alleen het aantal dagen.
- Tactiektabblad: keuzelijsten twee aan twee zonder uitleg. Knop "Uitleg" (#cbTkUitleg, localStorage cb-tkuitleg) zet `data-uitleg` op .cb-opst3 en toont uitleg en sterk/zwak weer.
- Eerste tabblad heet "Veld", omdat "Opstelling" er al boven staat.
- Alle schermen onder 720 breed: knoppen, keuzelijsten en links minstens 44 hoog, kleine tekst iets groter.
- Vragen: `.cb-vragen > .cb-kol{display:contents}` en order, zodat de vraag bovenaan staat, dan vak en niveau, dan de rest.
- Clubhuis: knop in "Wat nu?" onder de tekst; de trainingen (.cb-train) als rij om door te vegen.
- Transfers: de divisies (.cb-vsdivs) als rij om door te vegen.

## Tried and ruled out
- De flex-volgorde op `.cb-opst3 > section.cb-kaart` zonder data-mtab: display:flex won van de regel die het veld op andere tabbladen verbergt, waardoor het veld op elk tabblad stond.

## Watch out
- Meten met scratchpad mob/audit.js (negen schermen op 390 breed: te kleine knoppen, te kleine tekst, te brede delen). "Te breed" bij een veegrij is vals alarm: de pagina zelf blijft 390.
- Niet in beeld bekeken: transfers, stand, beker, krant, prijzenkast, club, het donkere thema.
- Krant, prijzenkast en beker zijn inhoudelijk niet verbouwd; in de krant zijn labels nog 10,5 pixels.
- De kop boven elk scherm neemt op de telefoon nog ongeveer 250 pixels in.
