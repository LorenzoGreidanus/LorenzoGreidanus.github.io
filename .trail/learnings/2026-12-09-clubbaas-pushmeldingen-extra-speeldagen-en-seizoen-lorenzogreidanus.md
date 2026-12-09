---
title: "Clubbaas: pushmeldingen, extra speeldagen en seizoen 1 klaar voor de voorjaarsvakantie (v623)"
author: LorenzoGreidanus
date: 2026-12-09
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - privacy.html
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
Pushmeldingen voor Clubbaas zonder bibliotheek: server/push.js versleutelt volgens RFC 8291 (aes128gcm) en tekent met VAPID. Het geheim PUSH_SLEUTEL is "d.x.y" (base64url van een P-256-paar); zonder dat geheim geeft de server geen openbare sleutel en toont de app geen kaart. Abonnementen staan in de club-DO onder "push" (hoogstens vijf apparaten), de keuze per soort in tm.pushSoort. De liga houdt in lg.push bij welke clubs meldingen hebben en stuurt alleen die een verzoek (/pushnu). Momenten: een uur voor competitie, Klassenbeker en Kerstbeker (alleen wie speelt, met tegenstander), en elke dag om 16.30 uur voor wie die dag nog geen vraag deed (ook weekend en vakanties, keuze van de gebruiker). lg.pushGedaan wordt vooraf gezet: liever een keer niet dan twee keer.

Seizoen 1 moet op zaterdag 20 februari 2027 klaar zijn: EXTRADAGEN in clubbaas-data.js (drie woensdagen) zit in speeldagenRond, de voorjaarsvakantie staat in VAKANTIES (einddatum telt niet mee) en SEIZOEN_VANAF in de server houdt seizoen 2 tegen tot 1 maart.

## Tried and ruled out
De openbare sleutel als constante in de code: dan staat de kaart aan voordat het geheim er is. De vragenmelding om 16.00 uur: de gebruiker wil 16.30. Alle clubs langsgaan bij elke ronde meldingen: onnodig veel verzoeken, daarom lg.push.

## Watch out
Testen: scratchpad push/rfc.mjs moet GELIJK geven (testwaarden uit de standaard); push/keten.mjs en keten2.mjs draaien tegen een worker op 8789 met --var PUSH_SLEUTEL en --var PUSH_PROEF (een nagemaakte pushdienst die ontsleutelt). Een Kerstbeker lokaal heeft meer dan twee clubs nodig. Een heredoc in bash eet backslashes in regexen: schrijf testscripts met Write of vermijd ze. Headless Edge weigert meldingen; de kaart testen met een nagemaakte Notification via defineProperty. Komt er een club bij in de grootste divisie, dan groeit het aantal rondes en passen de extra dagen niet meer.
