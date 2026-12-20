---
title: "Clubbaas v774: doelpunt in de herhaling met net, stuit en keeperduik"
author: LorenzoGreidanus
date: 2026-12-20
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
---

## Decided
- Het doelpunt in de herhaling (v774) is alleen beeld, in clubbaas-speler.js en clubbaas.css. De motor (v10) is niet aangeraakt.
- mvx() zet de motor-x bij het doel recht op de geschilderde lijn (1,905 / 98,095 %). De motor rekent van 0 tot 100 % van de hele tekening, inclusief 2 m rand, dus de keeper stond vroeger half in het net.
- Per goal worden vooraf berekend:
  - mLijn: het moment dat de bal de lijn passeert;
  - mGy: de hoek (laag, halfhoog of kruising), gekozen met zaadje;
  - mGz: de hoogte als deel van de lat, per soort schot;
  - mKy: waar de keeper staat.
- doelBal() tekent de bal:
  - hoogte in pixels op basis van --dh, en nooit over de lat naar binnen;
  - vaart tot het achternet, dan een terugduw, een val met twee stuiters en een korte rol;
  - mKrap: bij een schot uit een krappe hoek een Bezierboog die van voren binnenkomt.
- Net, GOAL, vonken en geluid gaan af op mLijn, niet op f 0,745.
- De deuk in het net is een eigen element op het achternet. Hij wordt per beeld gezet op motortijd, dus pauzeren en zoeken kloppen.
- De keeper duikt naar de kant van de bal en komt net te kort (afstanden gemeten op het gezichtje). Alleen bij een laag schot recht op hem af kiest hij de verkeerde hoek.

## Tried and ruled out
- Het hele doel laten uitrekken met scaleX/scaleY als nettenbol: dat oogt als een witte plaat.
- De bal een vaste rustplek in het net geven ({x: 1/99}): daardoor lag hij in het net na een schot over de lat. Dat geldt nu alleen na een echte goal, zonder schot ertussen.

## Watch out
- Op 320 tot 375 px is het gezichtje van de keeper ongeveer zo breed als het doel. Een hoge bal schuift dan over zijn gezicht.
- De kreet bij een goal uit een krappe hoek zegt nog "haalt uit van afstand".
