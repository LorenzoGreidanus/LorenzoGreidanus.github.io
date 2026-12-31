# Clubbaas v823: een verhaal in de krant

- `server/clubbaas-verhaal.js` schrijft de alinea's met goals opnieuw. `schrijfVerslag` geeft via `weet()` door welke alinea's dat zijn (`delen`), zodat de tekst van de beker eromheen blijft staan.
- Het loopt mee in `beter()`, dus vanaf update 2.2. De column, brieven en geruchten zijn direct aangepast.
- `kiezer()` onthoudt per krant welke vormen al gebruikt zijn: twee verslagen in dezelfde krant krijgen zo weinig dezelfde zinnen.
- Spelers en docenten heten naar echte mensen. Een verzonnen uitspraak is daarom altijd van een supporter zonder naam.
## Watch out
- De leesvraag zoekt vaste woorden: "pass van X", "na een hoekschop", "kreeg in minuut N rood". Noem een hoekschop nooit bij een kans die mis ging.
- `node server/test-clubbaas-krant.mjs verhaal` laat voorbeelden zien.
