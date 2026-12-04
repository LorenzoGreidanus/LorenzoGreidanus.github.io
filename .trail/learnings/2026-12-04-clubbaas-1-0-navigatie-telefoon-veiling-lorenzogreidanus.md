---
title: "Clubbaas 1.0: navigatie, telefoon, veiling en clubkleuren (v565)"
author: LorenzoGreidanus
date: 2026-12-04
branch: Live-branch
touches:
  - leermiddelen/avatar.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Clubbaas 1.0 (v565): vijf hoofdtabs in GROEPEN (huis, vragen, team, competitie, vereniging met label Club); onderdelen in #cbSub in dezelfde balk (.cb-navbalk). tabStip(s) geeft een reden als tekst, getoond als .cb-tabreden.
- Code verdeeld: clubbaas.css (alle stijl), clubbaas-teken.js (window.CBTEKEN: stadion, stations, vitrine, scout, complex), clubbaas-speler.js (window.CBSPELER(ctx): herhaling; ctx geeft club, zet en huidig voor speler2). Alle drie in KERN van sw.js en in clubbaas.html voor clubbaas.js.
- Telefoon (max 720px): .cb-tabs is een vaste tabbalk onderaan met iconen (TABICOON), reden als stip; #cbSub plakt bovenaan; .cb-ronde staat boven de tabbalk.
- Veiling: kavel per speler (veilStatus: hoogst, overboden, open, leeg; klassen kv-*), snel bieden met data-veilzet, veilVooruit als de markt dicht is. Server bewaart x.biedingen (laatste 8, met club-id) en geeft biedingen, bieders, jijBood en waarde mee in /markt.
- Gezichtjes in clubkleuren: AVATAR.svg(naam, maat, '', { kit: { k1, laag } }) kleurt het hoofd zelf en legt het patroon eronder de schaduw; met patroon witte ogen. C.gezichtTenue(naam, maat, tenue) in clubbaas-data.js maakt dat. Eigen spelers via eigenKit in gezicht(); keeper geel; spelers zonder club gewoon.
- Clublogo op het tenue: tenueSvg(…, { logo: { logo, k1, k2, vorm, letters } }) zet het logo op de linkerborst (rechts in beeld), sterren klein erboven. C.logoOp nestelt een logo in een andere svg.

## Tried and ruled out
- Een shirtstrook onder het gezicht in het badge: de gebruiker wil de kleuren op het gezichtje zelf.
- Een logo op het gezichtje: te klein, en het hoort op het tenue.
- Sub-tabs als aparte rij onder de hoofdtabs: kostte te veel hoogte.

## Watch out
- De klasse leeg bestaat al (gestippeld en gecentreerd): gebruik kv-leeg voor kavels.
- .cb-update li>span is 1.25rem (emoji); in het uitlegvenster is .cb-update .cb-uitlegrijen li>span nodig.
- Testen zonder lopende veiling: scratchpad veilnep.js zet nep-veilingen in het antwoord van /markt (kiek13.js NEP=1, overlap.js NEP=1). overlap.js zoekt knoppen en teksten die elkaar raken (BREED=375/800/1024/1366).
- clubbaas-data.js draait ook op de server: window alleen aanspreken met typeof window.
