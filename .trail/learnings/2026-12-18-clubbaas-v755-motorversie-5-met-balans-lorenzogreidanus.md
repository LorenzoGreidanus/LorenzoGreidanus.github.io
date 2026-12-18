---
title: "Clubbaas v755: motorversie 5 met balans in rood, formaties, speelwijze en verdedigers"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-speler.js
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
- Motorversie 5 (CBMOTOR.VERSIE 5, OUDSTE 4). Alles wat de uitslag verandert zit achter N5 = (vrij.v || 4) >= 5 in reken(). De server slaat sim.motor.v op; de browser speelt na met die versie. Versie 4 blijft bit voor bit gelijk.
- Rood kost nu: elke Q maal 0,86 per man minder en sneller moe. Geel 2,0 en rood 0,19 per wedstrijd, overtredingen 11.
- Hoekschoppen 6,3 per wedstrijd; twee beste verdedigers komen mee op. Goals van verdedigers 7%.
- Dekking: xg maal 0,8 na een goal van die speler, maal 0,5 na twee. Hattrick in 7% van de wedstrijden.
- Late wissel in minuut 72 voor fitte ploegen (twee spelers), tenzij wissels op geen staat.
- Formaties: tabel FORMF [aanval, verdediging] per formatie, afgesteld tegen een gelijke 4-3-3. Spreiding elk tegen elk 1,24 tot 1,47 punten per wedstrijd (was 1,15 tot 1,73).
- Speelwijze: in tkF onder N5 een bonus op de aanval bij stijl verdedigend en of linie diep, groter bij een spits (def1 0,3), en een rem op de verdediging bij stijl aanvallend plus linie hoog (aanV 0,75). Blokken tegen standaard: aanvallend 1,49, verdedigend 1,37, counter 1,41.
- Verdedigers: Qv per ploeg (gemiddelde Q van de VER op het veld); xg van de tegenstander maal ((Qg0+Qg1)/2/Qv)^0,6.
- Kopbal uit een vrije trap heet in het verslag Voorzet uit een vrije trap (x.kop).
- Docentveiling Meneer Greidanus op dinsdag 5 januari 2027, 8.00 tot 16.00, divisie 1.

## Tried and ruled out
- Rekentijd versnellen: profiel is verspreid over doelen, tel en beweeg; herschrijven breekt het gelijk naspelen. Echte tijd 130 tot 180 ms per wedstrijd; een eerder cijfer van 231 ms kwam door veertien metingen tegelijk.
- Plekken van vrije trap, strafschop en hoekschop aanpassen: gemeten in 150 wedstrijden, klopten al (0,1 m van de overtreding, 0,6 m van de hoekvlag, strafschop alleen in het gebied). Let op: MO.BX en MO.BY zijn procenten, reken om met 1,05 en 0,68.
- aanV als sterke knop: van 1 naar 0,7 scheelt maar 0,1 tegengoal; de factor raakt alleen schoten uit open spel.

## Watch out
- Ruis: bij 300 duels is de onzekerheid ongeveer 0,07 punten per wedstrijd. Een standaard tegen standaard meting gaf een keer 1,48 in plaats van 1,37.
- Meetharnas in de scratchpad (onderzoek/maak.js bouwt kern.cjs uit server/clubbaas.js); gelijk.js vergelijkt versie 4 met de bewaarde motor-v4.js. Draai die na elke wijziging aan de motor.
- Instellingen overschrijven voor afstellen: inv.V5x en inv.formF in CBMOTOR.wedstrijd; in productie niet gezet.
- Buitenspel is niet aangepast (0,9 per wedstrijd). 4-3-1-2 aanvallend (1,76) en 4-3-2-1 aanvallend (1,18) wijken nog af.
- Een browser met de oude motor in de cache toont een wedstrijd van versie 5 in het terugvalbeeld tot hij ververst.
