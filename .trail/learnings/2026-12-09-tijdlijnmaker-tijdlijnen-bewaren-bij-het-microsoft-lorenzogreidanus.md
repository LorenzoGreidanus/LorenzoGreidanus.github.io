---
title: "Tijdlijnmaker: tijdlijnen bewaren bij het Microsoft-account (v617)"
author: LorenzoGreidanus
date: 2026-12-09
branch: Live-branch
touches:
  - leermiddelen/tijdlijn.html
  - leermiddelen/tijdlijn.js
  - privacy.html
  - server/account.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
Tijdlijnen uit de Tijdlijnmaker staan ook bij het Microsoft-account: /api/account/tijdlijnen (GET lijst, GET ?id=, POST { model, stippen } of { weg: id }). In het Account-object: tl:lijst = { l: kopjes, weg: { id: wanneer } } en de JSON in stukken tl:<id>:<i> van 60000 tekens; alles door TIJDLIJN.schoonModel. De nieuwste versie wint (model.bewerkt), een oudere overschrijft niet. Weghalen wordt onthouden (weg), zodat een andere laptop de tijdlijn niet terugzet. Client: acc in leermiddelen/tijdlijn.js (accAfstemmen bij openen, accPlan na elk bewaren, vier seconden later sturen). privacy.html is aangevuld.

## Tried and ruled out
De tijdlijnen in de stand van het account zetten: een waarde is hoogstens 128 kB, een tijdlijn met foto's tot 1,5 MB.

## Watch out
De oude testscripts voor inloggen (nep-microsoft.js, acctest.js) stonden in een scratchpad die weg is. Nieuwe nep-aanmelddienst: scratchpad nieuw/nep-microsoft.js op 8793, worker met --var MS_AANMELDBASIS:http://127.0.0.1:8793 op 8788, test tlacc.js. Een nieuwe pagina van cdp.js is niet ingelogd: blijf in dezelfde tab en wis tl-* uit localStorage om een andere laptop na te doen. Limieten: 40 tijdlijnen per account, de oudste gaat eruit.
