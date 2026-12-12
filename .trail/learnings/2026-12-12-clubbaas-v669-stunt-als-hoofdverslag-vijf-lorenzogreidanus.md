---
title: "Clubbaas v669: stunt als hoofdverslag, vijf krantrubrieken, transfernieuws met divisie"
author: LorenzoGreidanus
date: 2026-12-12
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
- Een stunt krijgt het hoofdverslag van de krant: in het krantblok van een speelronde zoekt stuntVan(v) een wedstrijd waarin een club minstens drie plekken lager won van de nummer een of twee, of waarin de winnaar gemiddeld minstens 6 zwakker was. Het verslag krijgt stunt: true, de kop "Stunt: ..." en gaat vooraan (art.unshift); de client toont het label "Stunt van de ronde".
- Vijf rubrieken die alleen verschijnen als er iets te melden is: schrijfZiekenboeg, schrijfTalent, schrijfVorm, schrijfTitel, schrijfRecord (soorten ziekenboeg, talent, vorm, titel, record; ze vallen in de rubriek meer).
- snap() geeft per speler bl (geblesseerd tot) en jg (jeugdspeler) mee, zodat de liga het weet.
- Records per divisie en seizoen staan in krec:<div> (vs, gl, rk en reeks per club-id); talenten van de laatste drie keer in ktal:<div>.
- Het transfernieuws noemt de divisie van de verkoper (item.vanDiv) bij een transfer tussen divisies.

## Tried and ruled out
- Een jeugdspeler herkennen aan een id dat met j begint: gewone spelers hebben dat ook, er kwamen echte voetballers als talent in de krant.
- Reeksen bijhouden per clubnaam: namen kunnen dubbel voorkomen, dus per id en opgebouwd uit d.vorm.
- Elke geblesseerde met de dag erbij in de ziekenboeg: veel te lang; nu hoogstens drie per club, de beste eerst.
- Schorsing na vijf keer geel in de ziekenboeg: de liga kent de gele kaarten per speler niet betrouwbaar.

## Watch out
- Blessures ontstaan pas als de club de uitslag verwerkt (bij het openen). De ziekenboeg loopt daar dus een ronde op achter.
- /test/speel zet de klok niet vooruit: lokaal blijft dezelfde ziekenboeg staan.
- De krant bewaart 40 artikelen; per ronde zijn het er nu 8 tot 11.
- Een bestaand transferartikel met de zin over dezelfde divisie wordt niet achteraf hersteld.
