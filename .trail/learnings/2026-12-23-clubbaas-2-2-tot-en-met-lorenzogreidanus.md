---
title: "Clubbaas: 2.2 tot en met 2.4, Clubatelier, hype en motorversie 11"
author: LorenzoGreidanus
date: 2026-12-23
branch: Live-branch
cost: { minutes: 270, tokens: 2862938 }
touches:
  - ".assetsignore"
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-3d.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas-motor.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas-uitleg.css
  - leermiddelen/clubbaas-uitleg.js
---

## Decided
- Alles zit achter een datum: 2.2 (25 januari), 2.2.1 Clubatelier (8 februari), hype voor seizoen 2 (C.HYPE-onderdelen vanaf 1 februari), 2.3 (1 maart), 2.4 (10 mei). Update 2.5 is door de gebruiker geschrapt.
- Motorversie 11: koppers lopen mee, doorlopen bij een steekbal, geen pass naar buitenspel, licht slotoffensief, moeheid per gespeelde minuut (C.wedMoe) en Balbezit sterk tegen een diepe linie. Pas vanaf seizoen 2; versie 4 tot en met 10 spelen gelijk terug.
- Clubatelier: embleem als vaste keuzes (nooit svg in de opslag), gekeurd en geprijsd door de server. Bestaande logo's en tenues blijven gelijk tot de leerling zelf opslaat. C.clubLogo is de ingang voor elk logo.
- Tussenstappen bij het seizoensdoel verdelen de bestaande beloning. Het clubboek gaat open na 3 juli.
- /lees wacht per club op de vorige: twee open pagina's telden een wedstrijd dubbel.
## Tried and ruled out
- Quizduel met je rivaal: de zwakste leerling verliest zichtbaar op schoolwerk.
- Een rem op Vol gas in 4-2-3-1: niet nodig na de andere veranderingen.
- Het oude logo opslaan dat een pagina meestuurt naast een embleem: dan was een duur logo gratis.
- De klasse cb-tip hergebruiken voor de docententip: botste met de verkooptips. Heet cb-doctip.
## Watch out
- Nieuwe serverbestanden (clubbaas-boek, -doel, -hype, -kleding, -seizoen) moeten mee in de commit, anders start de server niet. Interne notities staan in .assetsignore, maar niet in .gitignore: nooit git add -A.
- Middenvelders maken in versie 11 over alle formaties 51% van de goals; in 4-3-3 28%.
- 3D, Clubatelier en trailer zijn niet bekeken op een schoollaptop of iPhone.
