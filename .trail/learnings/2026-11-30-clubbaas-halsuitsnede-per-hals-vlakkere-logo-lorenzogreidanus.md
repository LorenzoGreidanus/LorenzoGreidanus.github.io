---
title: "Clubbaas: halsuitsnede per hals, vlakkere logo's, banier op de homepage (v489)"
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - index.html
  - leermiddelen/clubbaas-data.js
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
- Het shirt in clubbaas-data.js heeft een halsuitsnede per hals: rond, een V tot y 33, of op de rug hoog en smal. Een V of polo over het ronde gat tekenen gaf een vreemde driehoek; daarom hoort de uitsnede bij het lijfpad (body) en dus ook bij de clip.
- Logo's minder 3D op verzoek: schaduw .18 en .8 omlaag, glans .12 boven en .08 onder, binnenrand .14.
- Clubbaas staat op de homepage als tweede banier onder Teambaas (zelfde tb-banier-stijl, klasse cb-banier, shirt en logo uit clubbaas-data.js, aftellen tot aftrap of bekerronde).
## Watch out
- index.html is rechtstreeks aangepast. Als de voorpagina ooit opnieuw uit een bron (romp.html + bouw.js) gebouwd wordt, moet de Clubbaas-banier daar ook in.
