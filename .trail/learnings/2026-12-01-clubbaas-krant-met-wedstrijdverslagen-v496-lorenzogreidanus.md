---
title: Clubbaas krant met wedstrijdverslagen (v496)
author: LorenzoGreidanus
date: 2026-12-01
branch: Live-branch
touches:
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
  - ".impeccable/critique/2026-09-26T11-03-31Z__leermiddelen-democratie-html.md"
---

## Decided
- De krant wordt op de server geschreven (schrijfVerslag, schrijfOverzicht, schrijfBeker boven kopVan in server/clubbaas.js) en bewaard in krant:<div> (laatste 30). spelen schrijft per divisie het verslag van de topper (laagste som van plekVoor, liefst met een echte club), een tweede verslag bij 5+ goals en een rondeoverzicht; bekerSpelen en kerstSpelen zetten via krantOveral een artikel in elke divisie.
- De stand geeft uit.krant (12) mee; de pagina tekent tab krant (tekenKrant) als een vel papier (Room-achtergrond, ink-tekst) met kort nieuws en topscorers ernaast.
- Teksten zijn verzonnen rond echte uitslagen, zonder citaten van echte mensen; goalZin zet het werkwoord voor de naam (In minuut 12 schiet X raak).
## Tried and ruled out
- "In minuut 12 X schiet raak": geen goede Nederlandse woordvolgorde.
## Watch out
- Een header in de pagina krijgt van de site display:flex; .kr-kop zet display:block. Koppen in de krant krijgen expliciet de inktkleur, anders erven ze de lichte kleur van de app.
