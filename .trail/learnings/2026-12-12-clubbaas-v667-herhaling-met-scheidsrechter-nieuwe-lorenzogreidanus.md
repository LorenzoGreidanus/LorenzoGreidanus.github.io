---
title: "Clubbaas v667: herhaling met scheidsrechter, nieuwe momenten en camera, 170 vragen herschreven"
author: LorenzoGreidanus
date: 2026-12-12
branch: Live-branch
touches:
  - leermiddelen/bank-aard.js
  - leermiddelen/bank-bio.js
  - leermiddelen/bank-burg.js
  - leermiddelen/bank-eco.js
  - leermiddelen/bank-ges.js
  - leermiddelen/bank-ned.js
  - leermiddelen/bank-spellen.js
  - leermiddelen/bank-wis.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
---

## Decided
- De herhaling (leermiddelen/clubbaas-speler.js) heeft drie nieuwe momenten in het gewone balbezit (rust0): s.fout (overtreding met vrije trap), s.kopd (lange bal met kopduel) en s.verleg (spelverlegging). Ze worden gekozen met zaadje(s.m, 41..43), zijn alleen beeld en veranderen uitslag en cijfers niet.
- Er loopt een scheidsrechter mee (#cbScheids in #cbMannen): een AVATAR-gezichtje via C.gezichtTenue in donkerblauw met een gele ring, de naam als zaad is 'Scheidsrechter ' plus beide clubnamen. Hij volgt de bal via glad('scheids') en blijft bij een kans buiten het strafschopgebied.
- De camera staat in het gewone spel iets ingezoomd (1,1 tot 1,2), bij een kans tot 1,44. Op een staand scherm de helft daarvan. De herhaling van een goal vertraagt alleen het schot zelf (f-kromme in drie stukken).
- 170 vragen kregen nieuwe foute antwoorden die even lang zijn als het goede; de gebruiker heeft ze niet nagelezen en koos toch voor live. De lijst oud en nieuw staat in de scratchpad (vragen/nieuw.json).
- maak-stadvragen.js ontdubbelt rekenvragen met een plaatje (svg) ook op het goede antwoord: klokkijken had daardoor maar een vraag per niveau.
- VSEXTRA in server/clubbaas.js geeft een club (als hash van de naam) in een week eenmalig extra transfers met klasgenoten; vsMaxVan(id) leest de naam uit snap:<id>. vsMag is daardoor async.

## Tried and ruled out
- De scheidsrechter als eigen getekend svg-poppetje: de gebruiker wilde een gezichtje, zoals overal op de site.
- De scheidsrechter met een donkerblauwe ring: viel weg tegen het veld.
- Spelers vloeiender laten lopen: gemeten over een hele wedstrijd verspringt er geen speler, daar zat geen winst.

## Watch out
- Meten van de herhaling op dubbele snelheid geeft valse sprongen; meet op gewone snelheid.
- De bal schiet bij een hoekschop nog in een ruk naar de cornervlag (bestond al).
- De extra transfer geldt niet voor transfers tussen divisies (vsKruisMax) en hoort niet in het updatevenster.
- Elke bouw van de vragenbank maakt rekenen, wiskunde en Engels opnieuw aan, dus die json-bestanden wijzigen altijd mee.
