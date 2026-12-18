---
title: "Clubbaas v753: legendeprijs volgt de marktwaarde plus vijftien procent, 51 legendes erbij"
author: LorenzoGreidanus
date: 2026-12-18
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
  - ".impeccable/critique/2026-09-26T11-24-37Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-26T11-59-34Z__leermiddelen-index-html.md"
---

## Decided
- C.legendePrijs volgt de marktwaarde: waarde(kw) plus vijftien procent, afgerond op 50, nooit onder 1.500 (keuze van de gebruiker; tien procent was mijn eerste voorstel). De oude trap van 1.500 plus 250 per punt liep achter sinds v722: een legende van 95 was goedkoper dan een gewone speler van 95.
- 51 legendes erbij (113 in C.LEGENDES), vooral keepers en verdedigers, kwaliteit 87 tot 91.

## Tried and ruled out
- Namen toevoegen die al in C.NAMEN staan (Davids, Van Bommel, Huntelaar, Kahn en 23 anderen): een legende mag niet ook een gewone speler zijn. Controleer nieuwe namen tegen JSON.stringify(C.NAMEN).

## Watch out
- De prijs wordt vastgezet als de legende op de markt komt (lg.legende.prijs); een wijziging geldt pas vanaf de volgende legende.
- Een vierde veld in een LEGENDES-regel is een vaste prijs (Wim van Hanegem 2.400) en gaat voor de formule.
- Het rooster loot uit de lijst van vrije legendes: een langere lijst verschuift welke legende op welke dag komt.
