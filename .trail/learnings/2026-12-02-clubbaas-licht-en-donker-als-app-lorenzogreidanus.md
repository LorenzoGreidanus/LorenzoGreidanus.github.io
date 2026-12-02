---
title: "Clubbaas licht en donker, als app, en stadionopbrengst (v511)"
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- Clubbaas heeft licht en donker. De kleuren in leermiddelen/clubbaas.html zijn variabelen op .cb: --bg, --kaart, --ink, --zacht, --stil, --vlak1..4, --lijn1..3, --link, --kies/--kiesinkt (gekozen tab of knop), --veldvlak. Doorzichtige lagen gaan via rgb(var(--op) / a) en rgb(var(--diep) / a): --op is crème in het donker en navy in het licht.
- Het lichte blok staat direct onder .cb, twee keer: :root[data-theme="light"] .cb en @media (prefers-color-scheme: light) :root:not([data-theme="dark"]) .cb. Zonder keuze volgt Clubbaas dus het apparaat, net als thema.js.
- Vaste vlakken houden hun eigen kleuren in beide standen: het veld en het stadion (cb-veldvak, cb-3d, cb-doek, cb-stadionplaat), de loting (cb-lot), het bord, de rondleiding (cb-ronde) en de krant (kr-*, een crème vel papier).
- Stadionopbrengst per thuiswedstrijd: R.recette(n) = 20, 40, 80, 140, 220. Elke stap verdient zich in één seizoen (15 thuiswedstrijden) terug.
- Clubbaas is een eigen webapp: /clubbaas.webmanifest (id /clubbaas, scope /leermiddelen/), iconen /clubbaas-192.png, /clubbaas-512.png, /clubbaas-maskable-512.png en /clubbaas.svg (een echte voetbal, afgeknotte icosaëder, op oranje). De kaart "Clubbaas als app" staat bovenaan het clubhuis: beforeinstallprompt, of de uitleg voor Safari op een iPhone.

## Tried and ruled out
- Een schild met een bal als logo: de gebruiker wilde alleen een bal. Een bal met spaken leest als een stuur; vlakken zonder spaken lezen wel als een bal.

## Watch out
- Nieuwe CSS in clubbaas.html: gebruik de variabelen, geen vaste crème of nachtblauw. Anders verdwijnt tekst in het licht (crème op crème) of wordt een gekozen knop een donker blok zonder tekst.
- Inline stijlen in clubbaas.js met color:#FBF6F1 hebben hetzelfde probleem: gebruik var(--ink).
- Controle van het donker: schermafbeeldingen voor en na, pixel voor pixel (sharp staat in node_modules). Alleen de aftelklokjes en de vraag mogen verschillen.
