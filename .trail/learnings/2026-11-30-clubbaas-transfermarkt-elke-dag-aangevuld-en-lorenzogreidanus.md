---
title: Clubbaas transfermarkt elke dag aangevuld en tweede periode halverwege (v494)
author: LorenzoGreidanus
date: 2026-11-30
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- De transfermarkt is open als lg.ronde < R.transferTot (begin van het seizoen) of als lg.ronde === lg.midden: de tweede transferperiode van een speeldag halverwege. Alles gaat via marktOpen() en venster() in de liga (server/clubbaas.js); stand stuurt venster { open, midden, tot, weer } mee.
- lg.midden wordt gezet in spelen zodra lg.ronde > transferTot en >= helft van rondes(); seizoenKlaar wist het. Zo gaat hij maar een keer per seizoen open, ook als het aantal rondes later groeit.
- laadMarkt vult bij elke nieuwe dag (C.dagVan) zolang de markt open is R.marktPerDag (3) spelers bij, bij het openen halverwege R.marktMidden (8, via m.midden), max R.marktMax (30): de oudste eraf en hun naam weer vrij in eig. Nieuwe spelers krijgen sp.dag; de pagina zet die van vandaag bovenaan met "nieuw".
## Tried and ruled out
- Alleen tot en met speelronde 2 transfers (eerdere learning): de gebruiker wil er een tweede periode halverwege bij.
- Halverwege alleen bijvullen als m.dag niet vandaag is: dan kwamen er geen 8 bij als de markt die dag al geladen was. Daarom middenNieuw los van de dag.
## Watch out
- De 3 per dag zijn lokaal niet over meerdere dagen te testen; ze lopen via dezelfde tak als de 8 halverwege.
- /test/speel noemt de testdag -t<seizoen>.<ronde>; met dagen.length liep hij na 40 rondes vast (dagen wordt op 40 afgekapt).
