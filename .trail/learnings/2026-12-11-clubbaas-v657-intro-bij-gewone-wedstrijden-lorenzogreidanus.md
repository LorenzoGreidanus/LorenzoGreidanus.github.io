---
title: "Clubbaas v657: intro bij gewone wedstrijden die op de herhaling landt, goaltunes weg"
author: LorenzoGreidanus
date: 2026-12-11
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Gewone wedstrijden van de eigen club krijgen een korte intro in 3D (o.kort, 11,7 s): om het stadion van de thuisclub, naar binnen, opstellingen. Het stadion volgt het niveau (opt.niv 1-5); de Kerstbeker houdt de lange intro met niv 5.
- De intro landt op de herhaling (o.opLanden): vlak voor het eind start clubbaas.js de herhaling eronder met opties.wacht, meet met landMeting() de vier hoeken van #cbWedVeld en de plek van elke .cb-man in de lens, en de intro zoekt met Nelder-Mead een camera waarbij de veldhoeken daarop vallen. In LT = 1,3 s (de introtijd staat dan stil) glijden camera en gezichtjes naar dat beeld; daarna vervaagt de intro over een gelijk beeld.
- De herhaling begint na een intro met een segment 'begin' (0,7 s, aftrapopstelling). Zonder dat segment staan de ploegen meteen door elkaar en kruisen de gezichtjes tijdens de landing.
- Goaltunes zijn uit het spel: C.TUNES is leeg, C.TUNES_OUD houdt de oude ids. De server geeft eenmalig per club (tm.tuneTerug) 150 munten per gekochte tune terug en haalt ze uit bezit.

## Tried and ruled out
- Zes goaltunes als mp3-opnames via een opname-laag in geluid.js: gebouwd en getoond, daarna wilde de gebruiker de goaltunes helemaal weg. geluid.js is teruggezet.
- De herhaling pas starten als de intro klaar is en alleen vervagen: veld en spelers verspringen dan zichtbaar.
- Segment 'begin' van 1,5 s: het beeld staat dan te lang stil na de landing.

## Watch out
- Staand beeld (telefoon rechtop) slaat de landing over: daar staat het veld gedraaid en vervaagt de intro zoals voorheen.
- Past de camera slechter dan 6 px op de hoeken, of komt er binnen 14 beelden geen meting, dan valt de intro terug op gewoon vervagen (land.mislukt).
- st.wacht houdt ook de klanken van de herhaling tegen; clubbaas.js zet wacht uit en speelt aan in opKlaar.
- De muziek (12,3 s) is net voor het eind van de intro (13 s) uit.
- tm.tuneTerug is niet terug te draaien: komen goaltunes ooit terug, dan onder nieuwe ids.
