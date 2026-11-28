---
title: "Teambaas en Clubbaas op de telefoon, coureur in de helm (v483)"
author: LorenzoGreidanus
date: 2026-11-28
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/teambaas-helm.js
  - leermiddelen/teambaas.html
  - leermiddelen/teambaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Onder 720px: tabbladen (.tb-tabs/.cb-tabs) in één veegbare rij, sticky top:0; tabsInBeeld() schuift het actieve tabblad in beeld en scrollt terug naar boven bij een ander scherm. De knop "Vragen beantwoorden" in de balk is op de telefoon verborgen (tabblad Vragen doet hetzelfde).
- Opslaan bij helm en tenue: klasse tb-opslaanbalk/cb-opslaanbalk, sticky bottom op de telefoon.
- Teambaas-race: pasBaan() schaalt #tbBaan (vaste px W x H) met transform scale en negatieve marges; max-width:100% is eraf gehaald.
- Clubbaas-herhaling staat op de telefoon rechtop (staand(), klasse staand op #cbWedVeld); tr(p) wisselt x/y: thuisploeg speelt naar boven.
- Clubbaas-stand: kolommen W/G/V hebben klasse cb-wgv en vallen weg op de telefoon. Opstelling toont op de telefoon alleen de achternaam (cb-voluit/cb-achter).
- Helm: TBHELM-prop gezicht {w,h,d,id}: pixels van AVATAR.inhoud(naam) als bol hoofd in de helm (HC, HR, HZOOM in teambaas-helm.js), zwak zichtbaar door het dichte vizier (DOOR per vizierkleur). helmIn(doos, h, maat, extra, naam) laadt het gezicht via gezichtVoor(). In het hoofdkwartier vervangt de open helm het losse gezichtje.

## Tried and ruled out
- Grote helm met vaste maat 430: stak 18px buiten een telefoonscherm; nu de breedte van het ouderblok (clientWidth van tbGroteHelm zelf is 0 door align-items:center).

## Watch out
- Telefoontests: scratchpad telkiek.js (alle tabbladen, 390x844, meldt overloop) en helmkiek.js; test=tbtel / cbtel maakt een nieuw team, cbnamen heeft gespeelde wedstrijden.
- De overloopmeting noemt de tabknoppen buiten beeld: dat is de veegbare rij, geen fout.
