---
title: Clubbaas ververst zichzelf via het kenmerk van /hier (v542)
author: LorenzoGreidanus
date: 2026-12-03
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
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
Clubbaas ververst zichzelf. De pagina doet nu elke 30 seconden POST /hier (was elke minuut) en ook meteen bij visibilitychange naar zichtbaar. De liga geeft dan een kenmerk terug (stempel(id): seizoen, ronde, bekerDagen, bekerrondes, Kerstbeker gespeeld/ko, uitnodigingen van vandaag, verzoek en oefen van deze club). De liga-/stand geeft hetzelfde kenmerk mee als liga.s, zodat laad() de beginwaarde zet. Verandert het, dan laad(), maar niet tijdens vragen, een wedstrijd, typen of de loting-overlay.
Liga /hier roept zorgKerst aan, zodat de loting van de Kerstbeker op het vaste moment (C.kerstLoting) gebeurt als er iemand online is.
De rondleiding start alleen bij de eerste laad() (laad.rond).
Aftelklok tot de loting: lotKlok(ks) met data-eind, op de Kerstbekerkaart en in het clubhuis (de laatste 14 dagen).
## Tried and ruled out
Een losse pagina-herlaad (location.reload): dat gooit de scrollpositie en ingetypte tekst weg; laad() tekent alleen opnieuw.
## Watch out
Een eigen actie (een uitnodiging sturen) verandert het kenmerk ook, en geeft dus één extra laad(). Dat is onschuldig.
Testen met scratchpad stempeltest.js op worker-kans (8798).
