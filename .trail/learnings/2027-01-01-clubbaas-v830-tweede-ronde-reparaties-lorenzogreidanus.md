---
title: "Clubbaas v830: goede antwoorden tellen, en niets raakt meer kwijt"
author: LorenzoGreidanus
date: 2027-01-01
touches:
  - server/clubbaas.js
  - server/typen-server.js
  - server/stadvragen.js
  - leermiddelen/clubbaas.js
  - leermiddelen/beheer.html
  - sw.js
---

## Decided
- Getypte antwoorden: los() in typen-server.js schrijft een getal, bedrag, tijd of breuk op een manier voor het vergelijken (9 = € 9,00, 10.000 = 10000, zonder "ongeveer"). Een tikfout in de eerste letter telt als fout: anders is Gambia goed bij Zambia. leermiddelen/typen.js heeft deze regels nog niet.
- Topografie: andere goede namen (Den Bosch, Engeland) gaan via topo.json mee, per land over alle kaarten bij elkaar. Na een wijziging in topo-kaarten.js: node server/maak-topovragen.js.
- Opdrachten die munten of spelers verplaatsen gaan via zeker() met een kenmerk (bn); de liga bewaart per club het laatste antwoord (eens:). Meldingen blijven in vmeldk: tot de club zegt dat ze bewaard zijn (gehad, meldG).
- Kenmerken komen uit tijd plus teller, niet uit willekeur(): dat schuift de vaste toevalsreeks van de tests op.
- Een club houdt minstens elf eigen spelers; zakt hij toch onder de elf, dan vult noodElf aan met jeugd van hoogstens 50.
- Een lange beheersleutel (20 tekens of meer) gaat voor op de rem bij foute sleutels.

## Watch out
- vs-uitvoer heeft een vast kenmerk (het id van het voorstel) en vraagt altijd eerst het bewaarde antwoord op: valt de club van de verkoper om voor het bewaren, dan rondt dezelfde melding de verkoop alsnog af.
- meldingen() kort het nieuws van de club altijd in tot twaalf, ook als er niets klaarligt. De Lentebekertest vergelijkt met oude code en merkt het als dat wegvalt.
