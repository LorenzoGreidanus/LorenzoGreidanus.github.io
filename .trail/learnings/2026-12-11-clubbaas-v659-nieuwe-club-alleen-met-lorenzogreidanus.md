---
title: "Clubbaas v659: nieuwe club alleen met een account van de school (CLUBBAAS_TENANT)"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - server/account.js
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Met het secret CLUBBAAS_TENANT (tenant-id van de school) kan alleen een account van die school een nieuwe club starten. Bestaande clubs spelen door; de rest van de site blijft open. Zonder het secret verandert er niets.
- account.js bewaart bij het inloggen stand.school = hash van claims.tid (schoolHash) en geeft die terug in /lees. vanSchool(req, env, tenant) geeft "ja", "nee" of "onbekend".
- index.js vraagt de school alleen op bij /api/clubbaas/start; clubbaas.js behandel weigert bij "nee" of "onbekend" alleen als /lees { nieuw: true } geeft.

## Tried and ruled out
- MS_TENANT zetten: dat sluit de hele site af voor andere accounts, de gebruiker wilde alleen Clubbaas.
- Bestaande clubs van andere accounts blokkeren: de gebruiker koos alleen nieuwe weigeren.

## Watch out
- Wie inlogde voor v659 heeft geen stand.school en krijgt "onbekend": een keer uit- en inloggen.
- Persoonlijke Microsoft-accounts hebben een vaste tid (9188040d-...) en vallen dus onder "nee".
- De echte inlog die de school bewaart is niet lokaal getest (alleen behandel met mocks, scratchpad school/test.mjs met haak.mjs voor cloudflare:workers).
