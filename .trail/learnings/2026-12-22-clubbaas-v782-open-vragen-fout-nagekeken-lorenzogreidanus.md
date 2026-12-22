---
title: "Clubbaas v782: open vragen fout nagekeken na het inslapen van de server"
author: LorenzoGreidanus
date: 2026-12-22
touches:
  - leermiddelen/clubbaas.css
  - server/clubbaas.js
  - server/typen-server.js
  - sw.js
---

## Decided
- De goede antwoorden van open vragen (this.open) staan alleen in het geheugen van het Durable Object. Slaapt het in tussen de vraag en het antwoord, dan was de lijst leeg en telde een goed antwoord als fout. zorgOpen(vak, url) laadt hem nu voor het nakijken opnieuw en onthoudt een lege lading niet.
- Lukt het laden niet bij een herschreven vraag, dan geeft /antwoord 503 en blijft tm.vraag staan.
- openJuist toont het antwoord van de herschreven vraag (zeil) en niet het antwoord van de meerkeuzevraag.
## Tried and ruled out
- Alleen de vraag in open/ned.json nakijken: de gegevens klopten, de fout zat in het geheugen van de server.
## Watch out
- Alles wat op this.vragen, this.open of this.waarom leunt, moet ertegen kunnen dat die leeg zijn bij een nieuw verzoek.
- Na het laden (await) opnieuw kijken of tm.vraag nog dezelfde is, anders kan een antwoord dubbel tellen.
- Gemiste munten worden niet teruggegeven.
