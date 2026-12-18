---
title: "Clubbaas v754: titelsterren naar keuze, aftrap met een begin en de scheidsrechter toont de kaart"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Titelsterren tekent C.metSterren(html, ster, maat, k2) in clubbaas-data.js: een svg die absoluut boven het logo ligt. De boog volgt een cirkel om het midden van het logo (straal 0,64 keer de maat), de sterstraal is 0,085 keer de maat, zodat alles meeschaalt. Boven de vijf komt er een grote ster met het aantal.
- De keuze staat in tm.ster = { st: boog|rij, kl: goud|zilver|wit|club, nee: [categorieen die niet meetellen] }, gekeurd met C.sterOk. Opslaan via /api/clubbaas/ster; de kaart staat onderaan het scherm Club (sterKaart in clubbaas-later.js) en bewaart elke klik meteen.
- De server stuurt in snap, kopVan en de stand ster: { st, kl, l: [prijsnamen] } mee (C.sterVoor). Oude gegevens met alleen titels vallen via C.sterVan terug op gouden sterren in een boog.
- De aftrap is een eigen stuk: soort begin met aanv: 1 en hf (0 begin, 1 na rust, 2 verlenging). In de vrije stand staat de motortijd stil (s.stil), dus de wedstrijd verandert niet.
- Bij een kaart loopt de scheidsrechter naar de speler (kaartToon = [k, i, kleur, seconden]) en toont .cb-skaart. Met de motor komt dat uit MO.ev, zonder motor uit het stuk kaart.

## Tried and ruled out
- Sterren als flex-rij boven het logo (de oude opzet): schaalt niet en kan geen boog maken.
- De keuze samen met /kleding opslaan: dat scherm heeft een koopknop; sterren zijn gratis en horen daar niet onder.

## Watch out
- Een nieuw veld moet door drie lagen: de buitenroute post("/ster", {...}), de club en de liga (snap). Vergeet kopVan en de twee kopjes van het bekerschema niet.
- Oude wedstrijden hebben geen ster in thuis en uit; het scorebord toont sterren pas bij wedstrijden van na v754.
- Het beginfluitje gebruikt de sleutel begin; het stuk aanv met hf 0 fluit daarmee, zodat het eerste rust0 niet nog eens fluit.
- /test/ster geeft een testclub prijzen en werkt alleen lokaal.
- Niet in beeld gezien: rode kaart, sterren in het bekerschema, aftrap voor de verlenging.
