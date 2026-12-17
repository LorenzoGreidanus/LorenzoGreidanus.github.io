---
title: "Clubbaas: vrije voetbalmotor in de 3D-herhaling achter motor=vrij"
author: LorenzoGreidanus
date: 2026-12-17
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- Vierde ronde aan de vrije stand van de voetbalmotor. Niets live, niets gecommit; de server bepaalt nog steeds de uitslag.
- De vrije stand draait nu in de 3D-herhaling achter de schakelaar ?motor=vrij (of localStorage cb-motor = vrij). clubbaas.js zet window.CBMOTOR_VRIJ; in clubbaas-speler.js staat VRIJ: de herhaling krijgt een kopie van sim zonder momenten, elke minuut duurt 5,56 seconde (samen twee helften van 250 s, daarop is de motor afgesteld), de stand in beeld komt uit MO.ev en er zijn kreten voor goal, strafschop, hoekschop, kaarten, buitenspel en bal in de diepte. Linksonder staat "Proef: vrije motor. Deze uitslag telt niet."
- De motor kent vrij.minSeg: bij een stuk per minuut is de minuut gewoon die van het stuk.
- Kwaliteit per linie beter verdeeld: bij de bal in de diepte telt de passer mee (mPass) en de loper half zo zwaar. Eindinstelling: standaard in de motor en scratchpad vrij/P10-eind.json.
- Uitkomst met nieuwe wedstrijden (motor tegen server, punten per wedstrijd): +5 1,62 tegen 1,63; +10 1,86 tegen 1,90; +20 2,35 tegen 2,26; keeper +10 1,48 tegen 1,48; verdedigers 1,55 tegen 1,47; middenvelders 1,51 tegen 1,54; aanvallers 1,54 tegen 1,49. Alles hoog en snel 1,50 tegen 1,53; alles laag en rustig 1,34 tegen 1,29; hoog tegen laag 1,28 tegen 1,48.
- Strafschop: de andere spelers staan nu verspreid rond de zestien in plaats van in een rij. De muur bij een directe vrije trap is gefilmd (filmvrij.js kiest een vrije trap van 17 tot 27 meter).

## Tried and ruled out
- rust0 op 5,56 seconde zetten waar de stukken worden gemaakt: de oude regie overschrijft die duur daarna per minuut (1,4 tot 2,8 s), waardoor de wedstrijd maar 232 seconden duurde. De duur wordt nu vlak voor het rekenen van de motor gezet.
- mPass 2: maakte het geheel te sterk (+10 gaf 2,14). Met 1,2 en iets lagere andere gewichten past het.

## Watch out
- In de 3D-proef hebben alle spelers kwaliteit 70: de server slaat in sim.elf alleen naam en positie op, geen kwaliteit of fitheid. Voor een echte vrije wedstrijd moet de server die meesturen, en de bank.
- De panelen naast het veld (cijfers, waarom deze uitslag, spelerscijfers, verslag) tonen in de proef nog de echte wedstrijd van de server, niet de vrije.
- Bij gelijke ploegen met standaardtactiek verandert een andere instelling van kwaliteit of tactiekfactoren de wedstrijd niet: zelfde startgetal, zelfde beelden. Dat is geen cache.
- Hoog tegen laag zit nog 0,20 onder de server. Safari en Firefox blijven ongetest.
