---
title: Vakregel hoofdvak en schema-import voor toetsen (v508)
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - leermiddelen/maken.html
  - leermiddelen/teambaas.js
  - server/clubbaas.js
  - server/teambaas.js
  - server/vakregels.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Vakregel (server/vakregels.js): alleen het hoofdvak van gisteren (meeste munten, uit tm.vakMunten[dag][vak]) levert vandaag geen munten. vakInfo.geblokt is dat ene vak of leeg. Zonder bedragen van gisteren is niets geblokkeerd.
- maken.html importVragen: { vorm:schema, soort, bron, onth, tussen, alles, vraag, punten, uitleg } wordt met SCHEMA.bouw opnieuw gemaakt. Zo kan een kant-en-klare toets met DHTE-schema als link (#import=items&naam=&vak=reken&w=base64url).
## Tried and ruled out
- Elk vak van gisteren blokkeren: een leerling die gisteren alle vakken deed, kon vandaag niets verdienen.
## Watch out
- Keersommen met een komma kunnen nog steeds niet in het schema; in de rekentoets staan ze als open vragen. Open antwoorden worden letterlijk vergeleken: geef varianten (1,2 en 1.2, en bij geld ook 1,20 en het euroteken).
