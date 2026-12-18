---
title: "Clubbaas v749: breedbeeld in volledig scherm en intro met neon, water en doorlopende duik"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/clubbaas-intro.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Volledig scherm in breedbeeld: window.CBVOLMAAT(tv) in clubbaas.js is de enige plek die de maat rekent (--volb breedte van het stadion, --volh hoogte van het beeld, --voly schuif omhoog). Het stadion wordt groter dan het scherm hoog is, zodat het veld 93% van de hoogte vult; de tribunes boven en onder vallen buiten beeld. De speler (volMaat, CBVOLM) roept alleen die functie aan.
- Zonder volledig scherm groeit het beeld op een groot scherm mee (media min-width 1500 en min-height 900): de wrap wordt 1640 breed en .cb-tv krijgt een max-breedte uit de hoogte.
- Intro: tijdens de intro in volledig scherm vult de lens het hele scherm (klasse cb-introbezig op #cbTv, weg bij opLanden). De knop Pauze werkt tijdens de intro (CBINTRO geeft pauze(aan) terug; die zet ook o.audio stil).
- Intro, nieuwe stijl: laag .cbi-prisma met prisma's bij de opening, neonlijnen langs de randen en een veeg bij elke snede. Alles hangt aan css-variabelen die teken(t) zet (--tel, --veeg, --open, --draai), zodat pauze en o.hand het ook stilzetten.
- Stadion in de intro: dak diepblauw met eigen licht, neonrand in prismakleuren (functie prisma) op de buiten- en binnenrand, een meer aan de noordkant (z > 212) met weerschijn; stad, dennen en laan wijken daar.
- De duik eindigt op de camera van het eerste doelpunt (achter het doel), de eerste 0,7 s van dat doelpunt mengt nog met het duikpad. Vanaf 7,2 s staan de spelers van het eerste doelpunt er al en bewegen ze: plek = beginplek + beginsnelheid * tijd tot het doelpunt, dus plek en snelheid kloppen op de snede.

## Tried and ruled out
- De lens in volledig scherm op de vorm van het stadion houden (bijna vierkant): het veld bleef dan smal met donkere stroken links en rechts.
- Het water als gewoon vlak met mist: viel weg in de nacht. Het is nu een vlak zonder mist (lucht()).
- Brede, felle weerschijnstroken in volle prismakleur: oogde als een gestreept tapijt.
- Het sterrendak en de ster op de middenstip van de Champions League namaken: niet gedaan, dat is hun beeldmerk.

## Watch out
- De tijdelijke testpagina (leermiddelen/introtest-tijdelijk.html) weghalen terwijl wrangler dev draait, kan de testserver laten stoppen met ENOENT. Daarna opnieuw starten.
- Bij stadion niveau 1 wordt de duik in z gespiegeld; de aansluiting op het eerste doelpunt heeft daar nog een sprongetje.
- De neonpuls gaat uit van een tel per seconde vanaf 0,2 s (kerst-hymne.mp3); bij o.kort is de tijd vervormd door naarLang.
