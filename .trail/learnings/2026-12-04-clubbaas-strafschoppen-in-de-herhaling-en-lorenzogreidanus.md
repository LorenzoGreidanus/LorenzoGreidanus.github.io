---
title: "Clubbaas: strafschoppen in de herhaling en bekerverslag per divisie (v551)"
author: LorenzoGreidanus
date: 2026-12-04
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Strafschoppen in de herhaling (v551): segs 'pen' duren 3.4 s met nr, hoek (0/1/2), mis ('gered'/'naast'/'over') en hoog, vast via zaadje(n+1, ...). Beide ploegen op een rij bij de middenlijn, schutter loopt naar de stip (f 0-0.3), aanloop 0.46-0.56, trap op 0.56, bal binnen op 0.68. Keeper duikt bij raak de verkeerde kant, bij gered de goede. Net bolt bij raak. Scorebord met bolletjes (#cbPensBord, onderin). 'pens' duurt 4.5 s, winnaars rennen naar de stip.
- Bekerkrant per divisie: liga.bekerKrant() vervangt krantOveral(schrijfBeker) bij Klassenbeker en Kerstbeker. Per divisie een verslag (schrijfBekerVerslag: schrijfVerslag plus strafschoppen, door/eruit, bekerstunt bij lagere divisie, "Finale: ") van de mooiste wedstrijd met een club uit die divisie, en het overzicht met eigen kop, wie doorgaat, de loting en eerst de eigen uitslagen. Verslag heeft beker, rondeNaam, pens en wed {dag, div:0, m}.
- De roep (cbRoep) staat op top 30px, onder het stadionnaambordje.

## Tried and ruled out
- De roep bovenaan (top 10 of 14px): hij viel over de stadionnaam.

## Watch out
- Een bekerverslag is soort "verslag" met wed.div 0: /bord pakt het als topper als het nieuwer is.
- strafschoppen() op de server geeft bij een gelijke serie een punt aan een willekeurige ploeg zonder extra schop; de missers in de tekst kloppen dan niet helemaal met de stand.
- De keuze in bekerKrant weegt strafschoppen met 3; voor een test tijdelijk hoger zetten en terugzetten.
