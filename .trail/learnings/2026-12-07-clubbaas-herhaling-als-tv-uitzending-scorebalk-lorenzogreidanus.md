---
title: "Clubbaas-herhaling als tv-uitzending: scorebalk, commentaar, samenvatting, volledig scherm (v595)"
author: LorenzoGreidanus
date: 2026-12-07
branch: Live-branch
touches:
  - leermiddelen/clubbaas-speler.js
  - leermiddelen/clubbaas.css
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
- Voetbal: passes naar de vier dichtstbijzijnde (zaadje 12 < 0,12 een lange bal), s.actie (zaadje 15) is een dribbel langs de dichtstbijzijnde tegenstander. plaats() schuift de ploeg zonder bal verder mee en smaller. In teken(): vrijlopen (aanbieden bij de bal, AAN loopt diep tot de laatste man) en na de druk een rechte laatste linie plus mandekking binnen 12.
- Tv: #cbBug (stand uit s.sc, klok uit s.klok0/klok1 per minuut), #cbComm (zin per moment, keuze via zaadje 61-65, blijft 1,5 s staan), #cbTvStats bij intro, rust en eind, herhaling met .cb-lens.replay (balken), #cbWipe en #cbSchotL.
- Samenvatting: st.samen; tijden() geeft alleen stukken met inSamen een duur (duurS), alle goals plus de mooiste momenten tot 62 s. Een stuk 'intro' staat altijd vooraan met duur 0. rood[] wordt in tijden() opnieuw berekend.
- Beeld: .cb-msch schaduwen, veren en hellen uit st.vp, st.mtr is de transform zonder dat (naamkaart gebruikt die), bal draait, #cbPof, confetti #cbConf, schok .cb-lens.schud.
- Volledig scherm: #cbTv.vol (vaste laag) plus requestFullscreen; --volb is de lensbreedte, --vols de maat (W/700, max 2,4) voor spelers, bal en teksten. In bordmodus knop #cbBordVol. window.CBVOLAAN houdt de laag aan bij een nieuwe wedstrijd.
## Tried and ruled out
- Het veld draaien (rotateZ) voor een andere camerahoek in de herhaling: de tribunes staan op een canvas en draaien niet mee.
- Een blur-filter op 22 schaduwen: te zwaar per beeld; nu een radial-gradient.
## Watch out
- segs[0] is nu 'intro': wie op segNr 0 rekent (het beginfluitje) moet <= 1 gebruiken.
- weg() bestaat pas na regel met posn; eerder in teken() rood[k][i] zelf vergelijken.
- Testen: herhaalspoel.js (alle wedstrijden doorspoelen, gewoon en samenvatting), samenkiek.js, volkiek.js <naam> <breed> <hoog> [bord], herhaalkiek.js met actie/pass/rust/eind.
- Headless kan niet echt schermvullend: getest is de laag.
