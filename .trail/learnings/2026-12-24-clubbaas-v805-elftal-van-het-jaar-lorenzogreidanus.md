---
title: "Clubbaas v805: Elftal van het jaar, slotshow voor een kleine divisie"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-boek.css
  - leermiddelen/clubbaas-boek.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-krant.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.js
  - privacy.html
  - server/clubbaas.js
  - server/index.js
---

## Decided
- Het Elftal van het jaar hoort bij update 2.4: cijfers tot en met 29 mei, stemmen 2 tot en met 11 juni, onthullen in de les van 14 tot en met 18 juni, thuis vanaf 18 juni 16.00 uur. Verzetten of uitzetten kan in Beheer.
- Er wordt nooit geteld zonder dat de stembus minstens een dag echt open was. Stilleggen loopt via elfVoor en elfNa, voor de eigen uitknop en voor update 2.4.
- C.elfPlan geeft de tijden zoals ze gelden, C.elfT geeft Infinity als het uit staat. Beheer leest elfPlan.
- Eigen speler: naam plus spelersnummer. Alleen op naam als een nummer ontbreekt of de club van de kandidaat stopte.
- Clubnamen alleen met sleutel of inlog, ook na de onthulling. Beheer toont geen aantal stemmen, alleen niemand, te weinig of genoeg.
- De slotshow blijft tot 21 dagen na de laatste ronde van alle divisies (slotLaatst). Een divisie van vier clubs wordt aangevuld tot acht en is na 14 rondes klaar, weken eerder dan de rest; die clubs kregen de show daardoor niet.
- Bij Opstelling telt moeheid niet als de volgende wedstrijd voor de Lentebeker is (lenteFit).

## Tried and ruled out
- Alle tijden op de datum van 2.4 zetten als die later is: cijfers, open en dicht vielen dan samen.
- De knop om verder te gaan alleen in bordKop: op een bord zonder inlog wordt die nooit getekend.
- Lange clubnamen kleiner maken: te klein op een laag scherm. Twee regels werkt wel.

## Watch out
- Een kleine divisie die voor februari klaar is, krijgt geen titelverhalen meer en speelt tot het nieuwe seizoen alleen nog beker en vriendschappelijk.
- Chromium kan een dialog bij een tweede Esc sluiten zonder cancel te sturen. Daarom vangt toets() Escape zelf af.
- Een nieuw veld in het antwoord voor leerlingen laat test-clubbaas-elftal.mjs vallen (OPEN). Kijk dan eerst of het iets verklapt.
- De browsertest van de schermen (test-clubbaas-elfjaar-scherm.mjs) draait in npm test alleen zijn deel zonder browser.
