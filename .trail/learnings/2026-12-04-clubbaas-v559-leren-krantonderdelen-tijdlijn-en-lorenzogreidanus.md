---
title: "Clubbaas v559: leren, krantonderdelen, tijdlijn en bijzondere marktdagen"
author: LorenzoGreidanus
date: 2026-12-04
branch: Live-branch
touches:
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.html
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T19-38-45Z__leermiddelen-beheer-html.md"
  - ".impeccable/critique/2026-09-24T19-42-42Z__leermiddelen-maken-html.md"
---

## Decided
- Trainingskamp: een reeks van R.kampReeks goede antwoorden geeft eenmaal per dag (tm.kampDag) +R.kampFit fitheid aan alle spelers.
- Zwakke plek: per vak en type telt tm.zwak goed en fout bij. Een oefenset van R.zwakSet vragen geeft dubbele munten en halveert de fouten als hij (bijna) goed is. Een zwak-set start ook als er nog een vraag openstaat.
- In de krant: man van de wedstrijd (manVanDeWedstrijd, hoogstens 9.5, een 10 alleen bij een hattrick), een leesvraag bij elk verslag (lv.g wordt met zonderAntwoord weggehaald voor de client, eenmaal per artikel via tm.gelezen), een column van Toon Kraak en een foto van de week per week, en een lezersvraag (poll:<div>) met de uitslag in de volgende krant.
- Met terugwerkende kracht: krantExtra(div) doet eenmalig (d.krantExtra) de oude verslagen en de oude weken. De poll en de man van de wedstrijd in het clubnieuws gaan niet terug.
- Tijdlijn op de erelijst; tm.duurste houdt de duurste veilingaankoop bij, met als terugval de veilingregels in het nieuws.
- Bijzondere dagen staan in de data: veilExtra per datum {n, min, max} en marktMaxKw per datum. Op een dag met marktMaxKw gaan de duurdere marktspelers bij de eerste verversing van de markt af en ze komen niet terug.
- Update-popup: een punt met een vierde element (tijdstip) verdwijnt na dat tijdstip.

## Tried and ruled out
- De poll-vraag als <p> in de kaart: donkere tekst op een donkere achtergrond.

## Watch out
- De tijdlijnkaart zit in een flex-kaart met align-items:center; zet align-items:stretch en width:100%, anders wordt hij smal en afgeknipt.
- Een testclub die dagMax al heeft gehaald krijgt 0 munten, ook bij dubbele munten.
