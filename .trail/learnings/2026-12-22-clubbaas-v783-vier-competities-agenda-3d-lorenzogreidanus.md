---
title: "Clubbaas v783: vier competities, agenda, 3D-modellen en Pupil in het schema"
author: LorenzoGreidanus
date: 2026-12-22
branch: Live-branch
cost: { minutes: 1, tokens: 10904 }
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - package.json
  - server/clubbaas.js
---

## Decided
- De gebruiker wil vier competities per schooljaar en koos: hoogstens 14 clubs per divisie vanaf seizoen 2 (C.maxDivisie), thuis en uit, di, do en za plus waar nodig ma of wo. Dit schooljaar drie competities, vanaf augustus 2027 vier. De meivakantie duurt op deze school twee weken. C.SEIZOENEN en C.VAKANTIES zijn de bron.
- In het jaar dat de divisies krimpen (krimp()) zijn er geen play-offs: wie die wint, kon anders alsnog doorschuiven. De stand toont het hele seizoen wie doorschuift (geen straf, 150 munten, per.door = 1).
- C.zetVanaf en C.seizoenVanaf: tussen twee seizoenen bestaat er geen speeldag, op server en pagina (liga.vanaf).
- Agenda: jaarStrook, geplande speeldagen, vakanties, updates. Vragenscherm: doelenKaart en Lees voor.
- 3D: ingang per niveau, bal met hetzelfde patroon als de 2D-bal, maker met ring en naam in de herhaling.
- Pupil van de week is update 2.0.1 (4 januari); pupilVanaf() volgt het schema.
## Tried and ruled out
- Play-offs houden in het krimpjaar: de winnaar of de nummer 12 voelt zich bekocht.
- Alle doorschuivers rood in de stand: leek een straf. Alleen de laatste twee zijn rood.
- data-doel als naam op de doelenkaart: botst met een bestaande klikafhandeling (seizoensdoel). Heet nu data-doelrij.
## Watch out
- clubbaas-3d.js zit op 39,9 van 40 kB gzip: eerst inkorten, dan uitbreiden.
- C.SEIZOENEN loopt tot en met seizoen 7 (juli 2028); vul hem op tijd aan. Seizoen 8 wacht tot 28 augustus 2028.
- De vakantiedata van 2027-2028 zijn de landelijke van regio Noord, niet die van de school.
- 3D is alleen gemeten op een snelle pc.
