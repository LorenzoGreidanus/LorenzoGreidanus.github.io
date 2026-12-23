---
title: "Clubbaas v793: sneller openen, vloeiender wedstrijden en een lichtere server"
author: LorenzoGreidanus
date: 2026-12-23
branch: Live-branch
cost: { minutes: 3, tokens: 222454 }
touches:
  - leermiddelen/avatar.js
  - leermiddelen/clubbaas-3d.js
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/test-alles.mjs
  - server/test-clubbaas-scherm.mjs
---

## Decided
- Gezichtjes staan alleen op trage apparaten stil (klasse cb-rustig, gemeten in clubhuis en Opstelling, een week bewaard in cb-traag). Keuze van de docent; snelle apparaten houden de beweging.
- clubbaas-kern.css staat in de kop en wordt gemaakt met server/maak-kern.mjs. De volledige clubbaas.css komt na het clubhuis (metCss). avatar, geluid en vraaghulpjes komen via metBij.
- Staat alleen Clubbaas open, dan haalt sw.js alleen CLUBSET op. Keuze van de docent.
- De liga leest via een geheugen met vaste schrijfplekken (snapZet, bresZet, planWeg). Leercijfers gaan gebundeld naar de liga: bij openen, /hier en weggaan, hoogstens ongeveer 5 minuten later.
- Een club staat in /voorstellen met een sleutel, niet met het accountnummer.
## Tried and ruled out
- Een timer van 45 s in het clubobject voor de laatste cijfers: het object kan dan niet slapen en verbruikt veel rekentijd.
- Wat al verstuurd is alleen in het geheugen bewaren: een slapende club vergeet het, en dan gaat elke vraag weer naar de liga. Het staat nu in de opslag onder stand.
- Bij een nieuwe versie Clubbaas-bestanden uit de oude voorraad meenemen: dan komt een oude motor bij een nieuwe pagina.
- Eerst alles meten en dan pas zetten in de muisluisteraar: geen winst.
## Watch out
- Draai node server/maak-kern.mjs na een wijziging in clubbaas.css, clubbaas.html of het clubhuis.
- Stap 5, 6 en 7 (late bestanden, kern, service worker) horen bij elkaar. Terugdraaien: eerst de kern, dan de late bestanden.
- Schrijf snap:, bres: en slot: alleen via de vaste functies, anders geeft het geheugen een oude kopie.
- Gemeten op een vertraagde pc, niet op een echte schoollaptop of telefoon.
- npm test duurt nu twee tot drie minuten.
