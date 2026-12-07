---
title: "Clubbaas: altijd voorstellen, seizoenshuur, spelergiften en transfernieuws meteen (v588)"
author: LorenzoGreidanus
date: 2026-12-07
branch: Live-branch
touches:
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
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
- Voorstellen aan klasgenoten (kopen en huren) kunnen altijd: de liga controleert marktOpen en koopVanaf niet meer bij /vs-nieuw, en vsOpruimen laat voorstellen alleen nog verlopen op x.tot.
- Huur met dagen 0 is huur voor de rest van het seizoen: tot = seizoenEindT (laatste speelronde + 3 uur, minstens een week). nieuwSeizoen zet seizoenshuur op tot 0 en meldt de huurder "huurEind", zodat de speler bij het volgende laden teruggaat.
- SPELERGIFTEN in server/clubbaas.js: een stille spelergift van de beheerder. De club staat er als C.hash(naam in kleine letters), niet leesbaar. De liga route /giftspeler pakt de beste vrije speler van de markt (eerst de eigen divisie). Lukt het niet, dan probeert de club het bij het volgende laden opnieuw.
- Transfernieuws: trfErbij(div, clubId, item) verzamelt veilingen, markt, koop en huur in trf:<div>. transferKrant(div) zet meteen een artikel in de krant na het sluiten van veilingen met een winnaar en na elke vsDoen. schrijfTransfer kiest de kop op het bijzonderste: record (strikt hoger dan het vorige), docent, koop tussen klasgenoten, seizoenshuur, kw 80+, koopje of dure aankoop, of een club met 3+ aankopen.
## Watch out
- De krant op 8787 lees je met GET /api/clubbaas/kijk?div=1&test=q2, niet met /stand.
- server/clubbaas.js is niet in node te importeren (cloudflare:workers en kamer.js); test schrijfTransfer end-to-end met /test/docentveil, /bied en /test/veilklaar.
- Lokaal heet testclub q2 nu FC Strafregels (de naam terugzetten lukte niet).
