---
title: "Clubbaas v718: talenten op de markt, opstelling met slepen en spelers alleen in hun eigen linie"
author: LorenzoGreidanus
date: 2026-12-15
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
- pasBij (v718): een speler past alleen op plekken van zijn eigen linie, gemeten aan de rij van de plek (p.pos). Een linksbuiten (rol LB, linie AAN) op de buitenkant van het middenveld van een 4-4-2 is nu 0.8, net als elke andere linie. De gebruiker: je koopt alleen keepers, verdedigers, middenvelders en aanvallers, buitenspelers bestaan voor de leerling niet. Nog steeds 20% verlies, geen verbod.
- besteElf gebruikt nu dezelfde maat (voorkeur via pasBij met rij); eerst keek hij alleen naar de linie van de rol en zette hij bij een automatische nieuwe elf (verhuur, verkoop, huur terug via zorgElf) een spits op het middenveld. speelElf kiest bij de aftrap eerst een invaller die echt past.
- zorgElf zet een nieuwsregel s:"opstauto" (weg, scheef) als de server de elf vervangt. basisZorgen() kent nu scheef; Wat nu, elftalkaart en tabstip melden het.
- Talenten: snap kort() geeft pt (plafond), vs-lijst geeft jeugd/pot, verkocht/markt/koop nemen pot, jeugd en groei mee. Markt: filter Talenten, zoeken op naam of club (rijen verbergen, niet hertekenen).
- Opstelling: slepen met vinger via pointer events (veld meteen, bank na 380 ms vasthouden, touchmove preventDefault tijdens slepen), alle zorgen als lijst met knoppen, talentenkaart, fitverschil bij vergelijken.

## Tried and ruled out
- Talent op de bank altijd als zorg melden: raadde een keeper van 58 aan boven een van 77. Nu alleen als hij hoogstens 3 onder een basisspeler op een passende plek zit.

## Watch out
- Lokaal de markt openen: POST /api/clubbaas/test/beheer-inst?test=q2 {"markt":{"div":2,"open":true,"tot":<ms>}} en daarna {"markt":{"div":2,"weg":true}}.
- Bestaande elf met een buitenspeler op het middenveld wordt niet stil aangepast; die club ziet een waarschuwing.
