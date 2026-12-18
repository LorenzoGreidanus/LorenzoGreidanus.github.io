---
title: "Clubbaas v747: strookje voor schorsing en blessure, gesprekken in beheer als kaarten"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-later.js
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
- Wie niet kan spelen krijgt in de rij van de speler een strookje (uitRegel in clubbaas.js, ook via K.uitRegel in clubbaas-later.js): tegeltje met teken, reden en "tot <dag>", rechts groot het aantal dagen (blessure, academie) of wedstrijden (schorsing). Op de bank in de opstelling een compacte vorm zonder het woord.
- redenLang(s) geeft de lange zin voor Wat nu, de kaart Je elftal en het advies in de opstelling; redenUit blijft het korte woord.
- mistTot telt alleen competitiewedstrijden (liga.volgende en C.volgendeWedstrijd), geen bekers.
- Beheer, gesprekken: geen brede tabel meer maar een samenvatting met balken en per club een kaart (ges-klassen in beheer.html); wat het spel zag staat onder elk onderdeel in plaats van in een title.

## Tried and ruled out
- Een roze vak met twee tekstregels: de gebruiker vond het niet mooi.
- Het volledige strookje in de banktegels: die zijn te smal, het woord brak per lettergreep af.

## Watch out
- cb-selinfo is een grid: een kind uitlijnen gaat met justify-self, niet met align-self.
- Het losse kruisje en rode kaartje naast de naam worden met :has verborgen als het strookje er staat.
- Geschorst en academie zijn niet in beeld getest, alleen blessures.
