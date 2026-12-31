# Clubbaas v822: de kaart als maquette

- De grond (`grond()` in clubbaas-landkaart.js) wordt een keer getekend, de laag met stadions bij elke klik. De omtrek staat er een keer in en komt vijf keer terug met `<use>`: zee in drie dieptes, de rand van de plaat en de bovenkant.
- Zoomen zet alles eerst op zijn nieuwe plek en schuift het beeld er daarna heen met een transform. Zo wordt de zware tekening niet per beeldje opnieuw gemaakt.
- `BOVEN` geeft extra zee boven de Wadden. Reken bij een plek op de kaart dus altijd met `BOVEN` en `HOOG`, niet met `NL.hoog`.
- De buurlanden (`CBNL.buren`) zijn grof getekend uit de rand van Nederland. Alleen achtergrond.
- Het plaatje bij de knop op Stand is `beeld/clubbaas-kaartje.webp`, een foto van de kaart met verzonnen clubs.
## Watch out
- `.lk-st` staat los in de lijst en vast in een speld: regels voor de speld altijd met `.lk-pin` ervoor.
