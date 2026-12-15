---
title: "Clubbaas v717: welkom terug na de vakantie en persoonlijke records"
author: LorenzoGreidanus
date: 2026-12-15
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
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
- Welkom terug na een vakantie (v717): C.welkomNa(t) geeft de vakantie die net voorbij is, vanaf de eerste schooldag (VAKANTIES[x][1]) REGELS.welkomDagen (10) dagen lang. Server: welkomOpen(tm) alleen voor clubs gemaakt voor de vakantie en zolang tm.welkom niet die id heeft; POST /welkom geeft welkomMunten (100) en zet tm.welkom. Publiek: club.welkom (met nieuws uit de vakantie) en club.doelWinter.
- Seizoensdoel na de vakantie een keer bijstellen: /doel accepteert het als R.doelKan niet meer mag maar doelWinterKan(tm) wel; tm.doelWinter = welkom-id. Pagina: doelKanNu().
- Persoonlijke records (tm.leerRec, leerRecVan): week/dag/reeks. Alleen een nieuw weekrecord geeft munten (recordMunten 40, als de oude beste week >= recordMin 10), bovenop het dagmaximum, en een nieuwsregel s:"record". Dag en reeks alleen een melding. De eerste keer telt de vorige week uit tm.leer als beste week.
- Wat nu kreeg een strook (vooruitgang()) en een regel 'beter' als je achter ligt op vorige week. Gebaseerd op onderzoek: ranglijsten motiveren vooral de top, nieuwigheid zakt weg na weken.

## Tried and ruled out
- 'nog N om vorige week te verslaan' in de strook en in de regel eronder: dubbel, de strook zegt het nu alleen als je erboven zit.

## Watch out
- Lokaal testen: POST /api/clubbaas/test/welkom?test=q2 {"dag":"2027-01-04","wis":true}; leeg maken met {"dag":"","wis":true}.
- welkomAuto wacht op het kerstcadeau, de rondleiding (.cb-ronde) en open dialogen.
- Dag- en reeksrecord in hetzelfde antwoord: alleen het dagrecord wordt gemeld.
