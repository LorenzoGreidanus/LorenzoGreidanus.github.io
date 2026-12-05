---
title: "Clubbaas: bod doen en huren tussen leerlingenclubs"
author: LorenzoGreidanus
date: 2026-12-05
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Voorstellen (kopen of huren) alleen tussen leerlingenclubs in dezelfde divisie en alleen als de markt open is. De liga bewaart lg.vs en lg.huur; de koper zet het bod opzij in tm.vsGeld.
- Uitkomsten reizen als meldingen via vmeld (vsTerug, vsJa, vsAkkoord, huurTerug) en worden verwerkt in meldingen() bij /lees. Een akkoord wordt pas uitgevoerd als de verkoper laadt (vs-uitvoer), zodat elke club alleen zijn eigen staat wijzigt.
- Een tegenbod mag één keer. Open voorstellen vervallen na een dag (R.vsUren 24) of bij het sluiten van de markt; vsOpruimen() aan het begin van /uitslag geeft geld terug en stuurt verlopen huur terug.
- Een huurling heeft s.huur = {club, tot}, kan niet verkocht worden en verdwijnt bij /lees als tot voorbij is.
- Beheer toont posities als de vier groepen uit het spel (keeper, verdediger, middenvelder, aanvaller), niet de rollen.

## Tried and ruled out
- Clubknoppen in een segmentgroep: te veel clubs, nu een select. De kaart stond onder de lange marktlijst; nu direct onder "Waar heb je spelers nodig?".

## Watch out
- Een akkoord-voorstel wordt bij marktsluiting niet terugbetaald; het vervalt na drie dagen als de verkoper nooit laadt.
- Testen met scratchpad vstest.js (A=v1 B=v2) op 8787; /test/huurklaar laat huur direct aflopen.
