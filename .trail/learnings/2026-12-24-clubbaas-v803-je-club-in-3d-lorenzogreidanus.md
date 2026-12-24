---
title: "Clubbaas v803: je club in 3D, prijzenkast, spandoek, huldiging, presentatie en elftalfoto"
author: LorenzoGreidanus
date: 2026-12-24
touches:
  - leermiddelen/avatar.js
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-atelier.js
  - leermiddelen/clubbaas-bekers.js
  - leermiddelen/clubbaas-competitie.js
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-doek.js
  - leermiddelen/clubbaas-drie.js
  - leermiddelen/clubbaas-elftal.css
  - leermiddelen/clubbaas-elftal.js
---

## Decided
- Het spandoek heeft een eigen, strenger filter (doekVies). Een nette tekst te veel weigeren is beter dan een lelijke doorlaten.
- Of je een finale al zag, bepaalt de bewaarde wedstrijd bij de beker en de lijst cb-gezien, niet het nieuws. Bij een titel stuurt de server de laatste wedstrijd mee (hulde.na).
- laagje() regelt het sluiten voor alle 3D-onderdelen, ook als de browser de dialog zelf sluit.
- Wat vanzelf begint, is op een computer zonder videokaart eerst plat.
- Of je een wedstrijd al zag, hangt nooit alleen af van club.nieuws: de server stuurt maar zes berichten. K.lenteOngezien() kijkt in het schema, K.bekerOngezien() ook bij de bewaarde wedstrijd van een beker.
- Prijzenkast en huldiging op 2.3; presentatie, elftalfoto en rugnummers op 2.2.
- Een huldiging wordt afgemeld als de show opengaat (viert in huldeOpen), op een plek voor alle ingangen.
- clubbaas-later.js houdt alleen dunne ingangen (drie, viaDrie); het openen staat in clubbaas-drie.js.

## Tried and ruled out
- Alleen e.preventDefault() op cancel: de browser sluit bij de tweede Escape toch, en dan ruimt niemand op.
- Het patroon rond het gezicht wegpoetsen zonder de ogen aan te passen: op een wit shirt zijn witte ogen dan helemaal weg.
- Woorden als turk of moslim altijd verbieden: dan mag Trots op Marokko ook niet. Ze vallen alleen af met een lelijk woord erbij.
- Je bekerfinale is gespeeld als zin: verklapt dat je de halve finale won.
- Alleen de finale van de Lentebeker dichthouden: een oudere wedstrijd buiten het nieuws verklapt net zo goed hoe het verderging.

## Watch out
- Aan elkaar geplakte gewone woorden vormen soms een scheldwoord (het water, ik kreeg, hou moed). Die staan als uitzondering in doekVies.
- Scripts met async=false wachten op elkaar. Hangt er een, dan komt een nieuwe poging er pas door zonder die volgorde (haalMis).
- S.B in de prijzenkamer wordt tijdens het tekenen overschreven: reken daar niet mee.
- De schermtest van prijzen heeft een lege opslag van de worker nodig.
- Een nieuw apparaat zet alles op gezien (zetGezienStart): komt er een nieuwe bron van ongeziene wedstrijden bij, zet die daar ook in.
- Code in clubbaas-drie.js ziet niets uit clubbaas-later.js, behalve via window.CBLATER (zoals PRIJS).
- De schermtest heeft verse testclubs nodig (samen-bouw/zaai.mjs), anders vallen er punten uit.
