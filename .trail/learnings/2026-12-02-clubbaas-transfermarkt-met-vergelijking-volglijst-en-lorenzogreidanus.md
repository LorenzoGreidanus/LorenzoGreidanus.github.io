---
title: "Clubbaas: transfermarkt met vergelijking, volglijst en nieuwe opstelling (v520)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Transfermarkt (v520): elke marktspeler wordt vergeleken met je eigen selectie (perLinie, vergelijk): "wordt basisspeler: +N op X" als hij beter is dan de zwakste basisspeler op die linie in de huidige formatie, anders verschil met je beste.
- Kaart "Waar heb je spelers nodig?": per linie aantal, beste en zwakste basis; tekort als aantal kleiner is dan plekken in de formatie + 1. Klik zet marktFilter.
- Spelers die je niet kunt betalen: gedimd met "nog N munten nodig", geen knop.
- Volglijst staat op de server: tm.volg (max R.volgMax = 12), route /volg {speler, aan}, in publiek() als volg. Na kopen gaat de speler eraf.
- Verkopen in twee klikken (zeker = {id, t}, 5 seconden).
- Opstelling: bank onder het veld (cb-bankgrid), slepen met HTML5 drag-and-drop naast klikken, op het veld alleen een fitbalk (fitStreep) met details in title, korte assistentregel met knop (data-advies: moe, geschorst, beste).

## Tried and ruled out
- Verhuren aan computerclubs en onderhandelen (bod doen op de markt, tegenbod op een bod van een computerclub) zijn gebouwd en getest, maar de gebruiker wilde ze er niet in. Niet opnieuw voorstellen zonder dat erom gevraagd wordt.

## Watch out
- fitBalk bestond al (regel ~82, klasse cb-fit). Een tweede function fitBalk in dezelfde IIFE overschrijft de eerste door hoisting; de nieuwe heet daarom fitStreep.
- Slepen werkt niet op touchschermen; klikken blijft daar de manier.
- De proefserver op 8789 staat na het testen op ronde 2 met een dichte markt. Voor een open markt: wrangler dev op een vrije poort met een nieuwe --persist-to map in de scratchpad.
