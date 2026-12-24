---
title: "Clubbaas v802: besloten trailer met de echte clubs via beheer"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - ".assetsignore"
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-trailer.js
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/index.js
  - server/test-alles.mjs
  - server/video.js
  - sw.js
  - server/clubbaas-film.js
---

## Decided
- De film met de echte clubs staat alleen in het Durable Object "film" (klasse Clubbaas), in stukken van 1 MiB. Nooit in de repo of in leermiddelen/beeld.
- Op het digibord is inloggen niet genoeg: een club, het beheeraccount of een account van school (CLUBBAAS_TENANT). Inloggen kan met elk Microsoft-account.
- Uitgevinkte clubs staan bij de liga onder "traileruit", als hash van het club-id.

## Tried and ruled out
- Uitvinken op clubnaam in localStorage: na een nieuwe naam of op een andere computer deed de club stil weer mee.
- Het digibord dezelfde toegang geven als /bord: dan kon elk Microsoft-account de hele film ophalen via bord.mp4.

## Watch out
- /api/clubbaas/bord zelf geeft clubnamen nog steeds aan elk ingelogd account. Dat is niet veranderd.
- Een club die na het maken van de film wordt uitgevinkt, blijft in die film tot hij wordt vervangen of uitgezet.
- Werk met de echte clubs alleen in trailer-club/ of trailer-besloten/: die mappen gaan niet mee naar de site; in git staan ze in .git/info/exclude van deze computer, dus op een andere computer letten. Wil je de bouwscripts wel vastleggen, zet ze dan ergens anders.
- Test je afspelen in headless Edge, start hem dan met --autoplay-policy=no-user-gesture-required, anders start de film niet.
