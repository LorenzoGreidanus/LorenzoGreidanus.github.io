---
title: "Clubbaas v750: doelpunt op tijd in het net, soorten schoten en acties van keepers en verdedigers"
author: LorenzoGreidanus
date: 2026-12-18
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
- Goal in de vrije motor (clubbaas-speler.js): de vlucht van het schot wordt in de tijd gestaucht (`fM`, met `x.mG` = tijd van het goal-event van de motor), zodat de bal in het net ligt voor de kreet op f 0,75. De motor zelf is niet aangeraakt.
- De keeper duikt bij een goal naar de echte eindplek van de bal maar te kort, of naar de verkeerde hoek als het schot recht op hem af komt; anders ging de bal door hem heen.
- Elk schot uit het spel krijgt `x.mSoort` (afstand, krul, stift, intik, ineens, volley, omhaal) uit afstand, de pass ervoor en `zaadje`. Het stuurt kreet, verslagregel en bij een goal de balvlucht (boog of krul tussen vT en mG).
- Verdediging: `x.mRed` (vang, tik, boks, voet) bepaalt kreet, verslag en houding van de keeper; `x.mBlok` is de dichtstbijzijnde verdediger bij een geblokt schot. Kreten in het open spel noemen de speler uit het motor-event (tackle, kop, fout, drib) of de nieuwe balbezitter (onderschept).

## Tried and ruled out
- De motor aanpassen voor nieuwe aanvalspatronen of om de bal niet langs een verdediger te laten gaan: dat verandert uitslagen en laat opgeslagen wedstrijden anders naspelen.
- De keeper laten kiezen op het eindpunt van `mom.pad`: dat is het midden van het doel, niet waar de bal binnenkomt. Gebruik `MO.op(mG).bal.y`.

## Watch out
- Alles hier is beeld en tekst; het lot komt uit `zaadje`, dus elke kijker ziet hetzelfde.
- Het soort redding is geloot en niet afgeleid van de baan van de bal.
- De oude gescripte herhaling (oefenwedstrijden zonder motor) heeft nog een schutter die bij een counter te snel naar zijn plek sprint; niet aangepast.
- De lokale testclubs spelen een oefenwedstrijd: test de motor in de browser met `&motor=vrij`.
