---
title: "Clubbaas: posities, unieke spelers, markt per divisie, divisies tot 16 (v484)"
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - leermiddelen/teambaas.html
  - server/account.js
  - server/clubbaas.js
  - server/teambaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
---

## Decided
- Clubbaas speelt di, do en za om 12.00 (SPEELDAGEN in clubbaas-data.js); herstel 0,45 per uur. De liga verzet zijn alarm een keer (lg.speeldagen = 3).
- Spelers hebben een echte positie (rol: K, LA, CV, RA, VM, CM, AM, LB, RB, SP); formaties hebben vaste rollen (FORMROL), pasBij geeft 1 / 0,9 buur / 0,8 linie / 0,7 / 0,3 keeper. 619 echte voetballers in NAMEN per rol (bron: scratchpad cb-namen.js, maak via cb-data-patch.js).
- Een speler bestaat maar een keer: de liga bewaart "eig" { naam: club-id of markt:<div> } en deelt namen uit via /namen (ook bij de omzetting van oude clubs, NAMEN_VERSIE 4). Computerclubs kiezen alleen vrije namen.
- De transfermarkt is per divisie per seizoen (storage markt:<div>), kopen gaat via de liga; verkopen zet de speler op de markt van de divisie.
- Oefenwedstrijd: een keer per dag, tegen een club uit de divisie, kost geen fitheid, telt niet mee (club storage "oefen").
- Divisies 8 tot 16 echte clubs; computerclubs vullen alleen aan tot 8. Elke club speelt per seizoen precies twee keer (thuis en uit) tegen elke andere: d.rest is de lijst wedstrijden die nog moeten, plan() pakt per ronde eerst de clubs met de meeste wedstrijden. Wie geen wedstrijd heeft, is vrij en speelt vriendschappelijk tegen een computerclub (geen punten, geen fitheid, wel munten). Het seizoen eindigt als alle divisies hun lijst leeg hebben.
- Teambaas en Clubbaas: team of club gaat mee als het account gewist wordt, en is weg na 2 jaar zonder gebruik.
## Tried and ruled out
- Het rondeschema van een kleinere divisie laten herhalen tot de grootste klaar is: dan speel je vaker dan twee keer tegen elkaar; de gebruiker wil nooit meer dan twee officiele wedstrijden.
- Plan in lijstvolgorde: een instapper in ronde 3 rekte het seizoen op tot 30 rondes; op last eerst wordt het 19 (het minimum).
## Watch out
- Testen in een schone liga: launch-config worker-schoon (eigen persist-map), scratchpad cbtweekeer.js (twee keer tegen iedereen), cbtest.js (posities, markt, oefen), cbvrij.js, cbkiek5.js.
- Bot-id's zijn plekken (bot:<div>:<i>); wie instapt of vertrekt, ruilt zijn wedstrijden in d.rest met die bot.
- De markt is lokaal alleen open in ronde 0 en 1; speel het seizoen uit met /test/speel.
