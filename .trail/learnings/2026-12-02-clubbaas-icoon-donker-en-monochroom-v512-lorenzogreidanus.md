---
title: Clubbaas-icoon donker en monochroom (v512)
author: LorenzoGreidanus
date: 2026-12-02
branch: Live-branch
touches:
  - clubbaas.svg
  - clubbaas.webmanifest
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
Het Clubbaas-icoon heeft een donkere variant. clubbaas.svg kleurt zelf mee via een style-blok met prefers-color-scheme: in het licht een oranje tegel, in het donker een nachtblauwe tegel met een oranje rand en een dunne oranje ring om de bal. Android krijgt clubbaas-mono-512.png (purpose monochrome in clubbaas.webmanifest): een witte bal met uitgespaarde vlakken en een ring, op doorzichtig, binnen de veilige zone. Gemaakt met scratchpad cbdonker.js (kiek of schrijf) op basis van cbbal3d.js.

## Tried and ruled out
Een nachtblauwe tegel zonder ring om de bal: de randvlakken van de bal lopen dan over in de achtergrond en de bal oogt rafelig. Hetzelfde gold voor het monochrome icoon, daarom ook daar een ring.

## Watch out
Een apple-touch-icon en een maskable icoon kunnen niet meekleuren; die blijven oranje. Toon je meerdere inline svg's met een .dk-klasse op één proefpagina, dan lekt de stijl van de ene naar de andere: zet ze als img met een data-uri.
