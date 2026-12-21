---
title: "Clubbaas v780: spelerskaart terug, krant seizoensdoelen, transferweek en agenda"
author: LorenzoGreidanus
date: 2026-12-21
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
---

## Decided
- Spelerskaart met terugwerkende kracht (CARH_V 1): de Liga loopt in stukken van 50 over alle wed:-sleutels met gespeeld <= T0 (lg.carH.T0), telt per spelersnaam (alleen mensclubs) in 64 bakken carhb:<n> en zet cursor en bakken in een put. Een stap draait alleen als er geen speelmoment binnen 5 minuten is. Teams halen hun spelers op via /car-herbouw en vervangen de kaart (hv = T0, h0 = totalen tot T0, n = wat sinds T0 zelf geteld is); carNa slaat wedstrijden met t <= hv over. og = clubrecordgoals die in geen bewaarde wedstrijd zitten.
- Krantartikel seizoensdoelen (soort doelen, grafiektype doelen, DOELKRANT_NR 2): per divisie een keer per seizoen zodra niemand meer een doel kan kiezen, opnieuw na het venster na een vakantie (vlag krantDoel.open). Het doel komt via /snapnu (alleen k), niet via snap(tm).
- Transferweek (v780): MARKTEXTRA kent een vierde veld, de inhaaldag. Server maakt daar een VERLENG-groep van (namen leeg, dus alleen achter(tm)). MIDDENWEG schrapt het venster halverwege als het in die periode valt (lg.middenWeg, halverweg(nu) los van gewoonOpent). venster geeft extraTot, inhaal en via de club inhaalIk.
- Markt nieuw: gem - 3 tot gem + 6 (marktOnder 3), marktVast leeg; veiling gem - 3 tot gem + 10 (veilOnder, veilBoven); alles hoogstens KW_PLAFOND = zwakste docent of legende min 1 (86). veilKwLaag 79 blijft onder divisie 1.
- Supporters ook na bekerwedstrijden (niet bij walk-over of vriendentoernooi). Rustplan: vaste plannen plus bewaarde opstellingen (plan eigen met tk en naam, alleen de tactiek). Agenda: wedstrijden met logo, veiling en markt als effen kleur, meerdaagse gebeurtenis als doorlopende balk (A.balken).

## Tried and ruled out
- Zes losse tactiekkeuzes voor na de rust: de gebruiker wilde een bewaarde opstelling kiezen.
- Spelers in de herbouw herkennen op id: ids veranderen bij een deal tussen klasgenoten en staan niet in bewaarde wedstrijden.

## Watch out
- Twee workflows en de hoofdsessie werkten tegelijk in server/clubbaas.js; een sed -i zette regeleinden om en een git checkout gooide even werk weg. Patch alleen met exacte vervanging en newline=''; nooit git checkout op een bestand waar anderen in werken.
- Een hergebruikte spelersnaam voegt twee carrières samen. Marktspelers krijgen hun herbouwde kaart pas bij een club.
- Lokaal valt halverwege het seizoen later dan live, dus venster.weer blijft daar midden.
