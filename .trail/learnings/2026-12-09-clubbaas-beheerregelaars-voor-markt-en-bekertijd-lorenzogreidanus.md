---
title: "Clubbaas: beheerregelaars voor markt en bekertijd, eerste stappen en seizoentest (v626)"
author: LorenzoGreidanus
date: 2026-12-09
branch: Live-branch
touches:
  - leermiddelen/beheer.html
  - leermiddelen/clubbaas-data.js
  - leermiddelen/clubbaas.css
  - leermiddelen/clubbaas.js
  - server/clubbaas.js
  - server/index.js
  - sw.js
  - ".impeccable/critique/2026-09-23T19-57-02Z__leermiddelen-klas-html.md"
  - ".impeccable/critique/2026-09-24T15-01-37Z__leermiddelen-index-html.md"
  - ".impeccable/critique/2026-09-24T16-36-26Z__leermiddelen-index-html.md"
---

## Decided
- Het beheerscherm (leermiddelen/beheer.html, tab Clubbaas) heeft regelaars die meteen werken, zonder release. Ze staan in de liga in lg.inst:
  - lg.inst.markt[div] = { open, tot }: de transfermarkt van een divisie met de hand open (tot verplicht) of dicht (tot mag leeg: tot weghalen). hand(div) in de liga gaat voor alle andere regels in marktOpen, venster, marktDicht, divTotDag en marktOpent. Met de hand dicht geldt ook voor clubs met verlengde transferdagen (venster.handDicht).
  - lg.inst.beker['jjjj-mm-dd'] = [uur, minuut]: een bekerronde op een andere tijd. zetBekerTijden() zet de tijden uit de code (BEKER_BASIS) en die van het scherm samen in C.BEKERANDERS, bij het laden van de liga en na elke wijziging; daarna wordt het alarm opnieuw gezet.
  - tm.marktUit op de club (via /beheer-zet): geen verlengde transferdagen en geen veilingen voor inhalers. verlengUit(tm) kijkt naar die vlag en naar de lijst VERLENG_UIT in de code.
- Route: POST /api/beheer/clubbaas-inst (index.js) naar /liga/beheer-inst. Lokaal testen via /api/clubbaas/test/beheer-inst en /test/beheer-zet.
- Nieuwe clubs zien bovenaan het clubhuis de kaart "Zo begin je" (startKaart in leermiddelen/clubbaas.js): elftal bekijken, een vraag, een oefenwedstrijd. Alleen voor een club jonger dan twee weken met minder dan 15 antwoorden. De kaarten over de app en de meldingen komen pas als deze kaart weg is.
- server/test-clubbaas.mjs is de seizoentest: zonder argumenten de kalender, met het adres van de lokale worker en een testclub ook een heel seizoen via /test/speel.

## Tried and ruled out
- De bekertijd alleen in de opslag van de liga houden en overal een eigen functie gebruiken in plaats van C.volgendeBeker: te veel plekken. C.BEKERANDERS aanpassen in de liga is genoeg, want alleen de liga rekent met bekertijden; de pagina krijgt het moment van de server.
- De eerste stappen onthouden per club.id: de pagina krijgt geen id van de club. De sleutel is nu cb-start-<club.gemaakt>.
- In de seizoentest eisen dat iedereen na elke ronde evenveel gespeeld heeft: clubs die halverwege instappen lopen een of twee wedstrijden achter. De grens is twee.

## Watch out
- De pagina van de leerling toont een verzette bekertijd uit C.BEKERANDERS van het databestand. Een tijd die alleen via het beheerscherm is gezet, staat dus wel goed in Mijn programma en in de melding (die komen van de server), maar niet in het regeltje "elke vrijdag om 12.00" op de kaart Klassenbeker.
- Seizoen 1 heeft precies genoeg speeldagen tot en met 20 februari 2027 (28 nodig, 28 beschikbaar). Valt er een dag uit, dan loopt het seizoen de voorjaarsvakantie in.
- Een testscript met een regex of backslash nooit via een heredoc in Bash schrijven: de backslashes verdwijnen. Met Write schrijven.
- De oefenstap van de startkaart telt als gedaan zodra de leerling op de knop van de oefenwedstrijd drukt: tegen een echte club is het eerst een uitnodiging.
