---
title: "Clubbaas v779: spelerskaart met carrière en de agenda"
author: LorenzoGreidanus
date: 2026-12-21
branch: Live-branch
touches:
  - leermiddelen/clubbaas-later.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Spelerskaart met carrière (v779). Per speler s.car = { w, g, a, ge, ro, c (som cijfers x10), cn, b: { c, t, tg }, cl: [{ id, n, t, h? }], s?, og? }. Telt vanaf de release; doelpunten van eerder bij de huidige club komen eenmalig uit tm.rec.goals of tm.dit.goals (carMigreer, vlag tm.carV = 1, og = aantal oude goals, op de kaart "waarvan N van eerder").
- De Liga stuurt per club sp: spelerCijfers(sim, A, B)[z] mee bij competitie, Klassenbeker, troostfinale, Kerstbeker, Supercup en play-offs; oefenwedstrijden en het vriendentoernooi niet. De man van de wedstrijd komt uit dezelfde berekening (wedstrijdCijfers), bewezen gelijk aan v778.
- De kaart gaat mee bij elke wissel van club: markt kopen en verkopen, veiling, pupil, legende (leeg), gift, klasgenoot kopen of huren, huur terug. Bij huur telt carErbij alleen op wat de speler bij de lener deed (kaart van de lener min de kaart bij het begin, bewaard in lg.huurOud).
- Pagina: venster spelerskaart (CBLATER.spelerskaart) via [data-spkaart] op naam of gezichtje in Je selectie, de markt en andere clubs; in de opstelling via de knop Spelerskaart in het vergelijkvak, zodat tikken blijft wisselen.
- Mijn programma is Agenda: maandkalender met kaartjes per soort (competitie, Klassenbeker, Supercup, Kerstbeker, veiling met hamer), details per dag met de bestaande compLi en bekerLi, op de telefoon een lijst per week (container query onder 520px). Veilingtijden: server /stand geeft veilAgenda { lopend, docent, pupil, stop }; komende gewone veilingen rekent de pagina uit met dezelfde regels als eindVanDag.
- K.MAANDKORT (mrt in plaats van maa) in dagKort, agenda en krant.

## Tried and ruled out
- huurCar die de kaart van de eigenaar vervangt door die van de lener: dan gaan wedstrijden bij de eigen club verloren als de melding laat binnenkomt.

## Watch out
- Lokaal staat "poule undefined" bij de Kerstbeker: groepen krijgen hun naam uit "ABCDEFGHIJKLMNOP"[g], dus vanaf 17 poules (meer dan ongeveer 64 clubs) ontbreekt de letter. Live zijn er nu minder poules.
- Testclubs p1 en p2 zitten lokaal in divisie 13: daar zie je geen pupil en geen docentveiling in de agenda.
- Tests: scratchpad agenda-sk/cartest.js en controle/srv2.js.
