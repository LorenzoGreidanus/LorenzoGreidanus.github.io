---
title: "Clubbaas: vrije voetbalmotor, tactiek in combinatie via spelmechaniek en spelhervattingen in beeld"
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
- Derde ronde aan de vrije stand van de voetbalmotor (inv.vrij). Niets live, niets gecommit; de server bepaalt nog steeds de uitslag.
- Tactiek in combinatie opgelost met spelmechaniek in plaats van grote factoren: (1) de bal in de diepte (steek): hoe verder de laatste man van zijn doel staat, hoe vaker een aanvaller erachter komt en alleen op de keeper afgaat, met buitenspel en een duel op snelheid en kwaliteit; (2) de counter: tegenstanders die achter de bal zijn gebleven verhogen die kans; (3) het blok blijft bij elkaar: een diepe linie trekt in de vrije stand ook middenveld (-6) en aanval (-4) terug, een hoge linie schuift ze mee op; (4) verdedigers tussen bal en doel maken schieten en scoren moeilijker (tussen); (5) moeie spelers lopen trager (moeSnel).
- De factoren per tactiekkeuze zijn daarna opnieuw afgesteld en zijn klein geworden (linie diep 0,82 en 1,32 in plaats van 1,00 en 1,98; linie hoog 1,15 en 1,07 in plaats van 1,10 en 0,56). Eindinstelling: standaard in de motor en scratchpad vrij/P8-eind.json.
- Uitkomst met wedstrijden die niet voor het afstellen zijn gebruikt (motor tegen server, punten per wedstrijd, gelijk is 1,37 tot 1,43): alles hoog en snel 1,35 tegen 1,53; alles laag en rustig 1,19 tegen 1,29; hoog tegen laag 1,36 tegen 1,48. Losse keuzes 1,25 tot 1,53 tegen 1,29 tot 1,43. Kwaliteit +5 1,66, +10 2,03, +20 2,41 tegen 1,63, 1,90 en 2,26.
- Aantallen: schoten 23,5 tegen 23,9, geel 3,0 tegen 3,6, rood 0,25 tegen 0,18, strafschoppen 0,21 per wedstrijd.
- Beeld: vrij/filmvrij.js filmt van bovenaf een strafschop, hoekschop, vrije trap en bal in de diepte. Daaruit verbeterd: de nemer van een strafschop is een van de voorste vier (was een verdediger die niet op tijd kwam), meer tijd om op te stellen, een muur van drie bij een vrije trap binnen 30 meter.

## Tried and ruled out
- De volle zestien tellen (verdedigers binnen 18 meter van het doel) en verdedigers binnen 9 meter van de bal: maakt geen verschil tussen een diepe en een hoge linie, want bij een schot staat de laatste man altijd rond 8 meter van zijn doel.
- Een factor op de diepte van de laatste man (pakS, pakX): raakt elke ploeg even hard, om dezelfde reden. Staat op nul.
- Hoge druk 1,35 keer zoveel ruimte laten weggeven: samen met een hoge linie en aanvallend spel stapelt dat te hard (alles hoog en snel zakte naar 1,13). Nu 1,12 en een bovengrens (diepMax 0,8).

## Watch out
- De oorzaak van de scheve linie was meetbaar: tegen een diepe linie had de tegenstander de bal 44 procent van zijn balbezit binnen 31 meter van het doel, tegen 32 procent normaal, en schoot twee keer zo vaak. Eerst meten waar de schoten vandaan komen (vrij/soort.js, waar.js, lijn.js) voordat je aan factoren draait.
- De combinaties zitten nog 0,10 tot 0,18 onder de server. Middenvelders +10 geeft 1,43 tegen 1,54, aanvallers +10 1,72 tegen 1,49.
- Bij een strafschop staan de andere spelers in een strakke rij op de rand van de zestien: klopt, maar oogt stijf.
- De vrije stand is alleen van bovenaf gefilmd, niet in de 3D-herhaling van het spel. Safari en Firefox blijven ongetest.
