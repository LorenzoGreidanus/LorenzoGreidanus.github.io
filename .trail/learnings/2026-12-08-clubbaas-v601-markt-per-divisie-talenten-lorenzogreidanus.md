---
title: "Clubbaas v601: markt per divisie, talenten bij verhuur, digibord-intro"
author: LorenzoGreidanus
date: 2026-12-08
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Markt per divisie: kwaliteit tussen divisiegemiddelde min R.marktOnder (8) en plus R.marktBoven (6). Toppers (vulToppers) en docenten op de veiling alleen in divisie 1; veiling in lagere divisies hoogstens R.veilKwLaag (79). laadMarkt ruimt per lagere divisie eenmalig op (sleutel marktlaag:<div>).
- C.pasBij(a, b, rij): een speler uit de linie van de plek past altijd. In 4-4-2 staan LB/RB in de MID-rij; zonder het derde argument stond er dat een middenvelder geen middenvelder was.
- Talent blijft talent bij verkoop en huur: vsJa kopieert jeugd en groei, huurTerug ook. Groei bij de lener gaat terug via de liga-route /huur-kw (lg.huur-snapshot, of melding huurKw aan de eigenaar via lg.huurOud). Spelers met pot zonder jeugd worden bij het laden hersteld.
- C.besteElf vult lege plekken met wie er nog is. Met minder dan elf fitte spelers kwam er anders een lege id in de basis en gaf snap() een serverfout, waardoor de club niet meer openging.
- Digibord: /bord geeft volgende (eerste van competitie, Klassenbeker, Kerstbeker) en straks (wedstrijden met clublogo's; beker en rondeNaam bij een beker). bordAfTeken bouwt het geraamte van de tv-intro een keer en ververst per seconde alleen de klok, anders herstarten de animaties.
- Beheer: /beheer-lijst geeft per divisie markt (bewaarde markt en open veilingen, niets wordt gemaakt) en verleng; kaart Transfermarkt nu in beheer.html.
- Doelen in 3D: .cb-doel3d met --dh (doelhoogte) vanuit clubbaas-speler.js.

## Tried and ruled out
- Een vaste bovengrens (75) voor de markt van divisie 2: de gebruiker wil het divisiegemiddelde plus 6.
- Een gesynthetiseerd stadiongeluid (v598-v600): bleef als ruis klinken en is er weer uit. Niet opnieuw proberen zonder verzoek.

## Watch out
- Lokaal testen van het bord op een andere dag: /api/clubbaas/bord?nu=<ms> (alleen lokaal), en in de pagina Date.now verschuiven. /test/beheer-lijst geeft lokaal het beheerantwoord zonder sleutel.
- Kerstbeker op de intro heeft nog geen wedstrijden in beeld, alleen de badge en de logoband.
- VERLENG.namen zijn hashes van de clubnaam in kleine letters; de naam moet precies kloppen.
