/* Clubbaas: het draaiboek voor de docent, in Beheer bij Regelen. window.CBDRAAIBOEK. Leerlingen laden dit nooit.

   CBDRAAIBOEK.stap(C, d, nu)        het lesmoment van nu of het eerstvolgende, of null. d is het antwoord van /api/beheer/clubbaas (seizoen, ronde,
                                     rondes, extra, slot, playoff, inst). De tijden komen uit dezelfde functies als de roadmap (hypeT, lenteT, elfT),
                                     dus wat de docent verzet, verschuift hier mee
   CBDRAAIBOEK.html(s, schoon, nu)   de kaart
   De duur: een hele wedstrijd duurt op het bord 9 minuten (gemeten), de slotdag 3 minuten met daarna de huldiging, de indeling hoogstens een
   minuut en de onthulling van het Elftal ruim 2,5 minuut zonder te wachten op een tik (uit de code van die shows). Naar boven afgerond. */
(function(g){
  'use strict';
  var DAG = 864e5;
  function dagStart(C, t){ return C.lokaal(C.dagVan(t) + 'T00:00'); }
  function dagEind(C, t){ return C.lokaal(C.dagVan(dagStart(C, t) + 30 * 36e5) + 'T00:00'); }
  /* de eerste schooldag op of na t */
  function schooldag(C, t){
    for (var i = 0; i < 90; i++){ var w = new Date(C.dagVan(t) + 'T12:00:00Z').getUTCDay(); if (w > 0 && w < 6 && !C.vakantieVan(t)) return t; t = C.lokaal(C.dagVan(dagEind(C, t)) + 'T08:00'); }
    return t;
  }
  /* de loting: op het bord gemeten, 9,5 seconden per club. Boven de 40 clubs gaan de balletjes van de eerste pot tegelijk (geschat) */
  function lotDuur(n){ return !n ? 'ongeveer 5 minuten' : 'ongeveer ' + Math.max(2, Math.round(n <= 40 ? (n * 9.5 + 15) / 60 : 7 + (n - 40) * 2.5 / 55)) + ' minuten'; }

  function stappen(C, d, nu){
    var l = [], sz = d.seizoen || 1, le = (d.inst || {}).lente || {}, clubs = (d.divs || []).reduce(function(a, x){ return a + ((x.clubs || []).length); }, 0);
    /* van: vanaf dan werkt de knop. eind: daarna is de volgende stap aan de beurt. live: hoort bij een vast moment en kan niet later */
    function zet(s){
      if (!(s.t > 0 && s.t < Infinity)) return; s.les = s.live ? s.t : schooldag(C, s.t); s.van = s.van || s.t;
      s.eind = s.eind || (s.live ? dagEind(C, s.t) : Math.max(s.t + 7 * DAG, dagEind(C, s.les))); if (nu < s.eind) l.push(s);
    }
    var bord = 'clubbaas.html?bord=1';
    /* wanneer een onderdeel opengaat. Met Nu aan in Beheer geeft hypeT 0: dan telt het moment waarop de docent dat deed */
    function open(id){ var t = C.hypeT(id), a = ((((d.inst || {}).updates || {}).hype || {})[id] || {}).aan; return t || (a > 1 ? a : dagStart(C, nu)); }
    C.zetUpdates((d.inst || {}).updates || {}); C.zetExtra(d.extra); C.zetVanaf(C.seizoenVanaf(sz));

    if (sz === 1) zet({ id: 'trailer', nu: !C.hypeT('trailer'), t: open('trailer'), naam: 'De trailer van seizoen 2', wat: 'Laat de trailer zien op het digibord. Hij gaat over stadions en goals uit jullie eigen divisies.', duur: 'nog geen minuut', knop: 'Open de trailer', link: bord + '&show=trailer',
      geen: 'Leerlingen vinden de trailer ook zelf, bij de roadmap. Op het bord blijft hij staan tot seizoen 2 loopt.' });

    /* de slotdag: na de laatste speelronde. d.slot is het moment waarop die echt gespeeld is */
    var over = (d.rondes || 0) - (d.ronde || 0), eerder = d.slot && nu - d.slot < 21 * DAG, slotUit = C.hypeT('slotdag') === Infinity, ind = C.hypeT('indeling');
    function slot(t, nr, klaar){
      if (slotUit) return; var bij = ind < Infinity && !(klaar && d.playoff);
      zet({ id: 'slotdag', t: Math.max(t, C.hypeT('slotdag')), eind: klaar ? 0 : Infinity, naam: 'De slotdag van seizoen ' + nr, wat: (klaar ? 'De laatste speelronde is gespeeld.' : 'De laatste speelronde begint om ' + uur(C, t) + ' uur. Open het bord daarna.') + ' Je ziet alle wedstrijden tegelijk, met een stand die meeloopt, en daarna de huldiging.' + (bij ? ' Sluit af met de nieuwe indeling.' : ''),
        duur: bij ? 'ongeveer 5 minuten' : 'ongeveer 4 minuten', knop: 'Open de slotdag', link: bord + '&show=slotdag', knop2: bij ? 'Open de nieuwe indeling' : '', link2: bord + '&show=indeling',
        geen: 'De slotdag blijft drie weken op het bord staan' + (bij ? ', de nieuwe indeling tot de tweede speelronde van het nieuwe seizoen. Leerlingen kunnen ze ook zelf openen.' : '. Leerlingen kunnen hem ook zelf openen.') });
    }
    /* een kleine divisie is soms weken eerder klaar: pas als het hele seizoen voorbij is */
    if (eerder && (over <= 0 || !d.ronde)) slot(d.slot, sz > 1 && !d.ronde ? sz - 1 : sz, true);
    if (over > 0) slot(C.rondeDag(nu, over), sz, false);
    if (d.playoff && ind < Infinity) zet({ id: 'indeling', t: Math.max(d.playoff, ind), naam: 'De nieuwe indeling', wat: 'Om ' + uur(C, d.playoff) + ' uur zijn de play-offs. Daarna laat je op het bord zien wie in welke divisie speelt.', duur: 'ongeveer een minuut', knop: 'Open de nieuwe indeling', link: bord + '&show=indeling', geen: 'De indeling blijft op het bord staan tot de tweede speelronde van het nieuwe seizoen. Leerlingen kunnen hem ook zelf openen, vanuit de krant.' });

    if (!le.klaar && !le.uit) zet({ id: 'loting', live: 1, t: C.lenteT('loting'), van: dagStart(C, C.lenteT('loting')), naam: 'De loting van de Lentebeker', wat: 'Alle clubs worden in poules geloot. Open het bord een paar minuten eerder: het telt af en de loting begint vanzelf.', duur: lotDuur(clubs), knop: 'Open de loting', link: bord + '&loting=1',
      geen: 'De loting gaat dan vanzelf door en leerlingen zien hun poule in het spel. Je kunt hem daarna nog op het bord laten zien.' });
    var open1 = open('opening'), fin = !le.uit && (le.finale || C.lenteT('finale')), zil = (le.stappen || []).filter(function(s){ return /^Zilveren/.test(s.naam); })[0];
    if (!le.klaar || nu - le.klaar < DAG) zet({ id: 'finale', live: 1, t: fin || Infinity, van: dagStart(C, fin || nu), naam: 'De finale van de Lentebeker', wat: (zil && C.dagVan(zil.t) === C.dagVan(fin || 0) ? 'Om ' + uur(C, zil.t) + ' uur is de zilveren finale. ' : '') + 'De finale is live om ' + uur(C, fin || nu) + ' uur. Open het bord een paar minuten eerder. Na de finale komt de huldiging vanzelf.' + (fin && C.dagVan(fin) === C.dagVan(open1 < Infinity ? open1 : 0) ? ' Die dag staat ook de openingskrant klaar. Je vindt hem op het bord bij Samen lezen.' : ''), duur: 'ongeveer 12 minuten', knop: 'Open het digibord', link: bord,
      geen: 'De finale wordt gewoon gespeeld. Leerlingen kunnen hem daarna terugkijken in het spel.' });
    if (sz <= 2) zet({ id: 'opening', nu: !C.hypeT('opening'), t: open1, naam: 'De openingskrant van seizoen 2', wat: 'Kies op het bord Samen lezen. Zie je die knop niet, kijk dan onder Meer. De openingskrant staat bovenaan de lijst. Je leest wat je houdt en wat opnieuw begint, met een leesvraag erbij.', duur: 'ongeveer 10 minuten', knop: 'Open het digibord', link: bord, geen: 'Leerlingen lezen de krant ook zelf in het spel.' });

    var nr = sz > 1 && !d.ronde ? sz : sz + 1, begin = C.seizoenVanaf(nr);
    if (begin > 0 || nr === sz) zet({ id: 'ronde1', live: 1, t: C.volgendeWedstrijd(Math.max(nu, begin - 1)), van: 1, naam: 'De eerste speelronde van seizoen ' + nr, wat: 'De wedstrijd van de ronde speelt vanzelf af op het bord. Open het een paar minuten voor de aftrap.', duur: 'ongeveer 9 minuten', knop: 'Open het digibord', link: bord, geen: 'De ronde wordt gewoon gespeeld. Op het bord kun je hem daarna nog bekijken.' });

    zet({ id: 'stem', live: 1, t: C.elfT('open'), eind: C.elfT('dicht'), naam: 'Stemmen op het Elftal van het jaar', wat: 'Laat de klas in het spel stemmen op de beste spelers. De stembus is open tot en met ' + dagTekst(C.elfT('dicht')) + '.', duur: 'ongeveer 5 minuten', geen: 'Leerlingen kunnen ook thuis stemmen.' });
    zet({ id: 'elf', live: 1, t: C.elfT('les'), eind: C.elfT('thuis'), naam: 'De onthulling van het Elftal van het jaar', wat: 'Open de onthulling voordat je je scherm deelt. Dezelfde link werkt in elke les.', duur: 'ongeveer 5 minuten', knop: 'Naar de onthulling', link: '#cbElf', geen: 'Iedereen ziet de uitslag vanzelf vanaf ' + dagTekst(C.elfT('thuis')) + '.' });
    return l;
  }
  /* wat vandaag of al eerder begon gaat voor: daarvan het laatst begonnen moment. Anders het eerste dat komt; op dezelfde dag gaat
     iets met een vast uur voor. In een vakantie kijkt het vooruit */
  function stap(C, d, nu){
    var l = stappen(C, d, nu), bezig = l.filter(function(s){ return dagStart(C, s.t) <= nu && (!C.vakantieVan(nu) || dagEind(C, s.t) > nu); }).sort(function(a, b){ return b.t - a.t; });
    return bezig[0] || l.filter(function(s){ return s.t > nu; }).sort(function(a, b){ return dagStart(C, a.t) - dagStart(C, b.t) || (b.live || 0) - (a.live || 0) || a.t - b.t; })[0] || null;
  }
  function uur(C, t){ var x = new Date(t + C.verschil(t)); return x.getUTCHours() + '.' + String(x.getUTCMinutes()).padStart(2, '0'); }
  function dagTekst(t){ return isFinite(t) ? new Date(t).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' }) : ''; }
  function html(s, schoon, nu){
    var C = g.CLUBBAAS; if (!s) return '<h2>Volgend lesmoment</h2><p class="tip" style="margin:0">Er staat nu niets gepland.</p>';
    var zelfde = C.dagVan(s.t) === C.dagVan(nu), u = uur(C, s.t), kan = nu >= s.van, w = s.nu ? 'Kan nu' : zelfde ? 'Vandaag' : s.t < nu ? 'Kan sinds ' + dagTekst(s.t) : dagTekst(s.t);
    var knop = function(t, l, stil){ return '<a class="knop' + (stil ? ' stil' : '') + '" style="text-decoration:none" href="' + schoon(l) + '"' + (l.charAt(0) === '#' ? ' data-cbdraai' : ' target="_blank" rel="noopener"') + '>' + schoon(t) + '</a>'; };
    return '<p class="tip" style="margin:0">Volgend lesmoment</p><h2>' + schoon(s.naam) + '</h2><p class="cbdraai-t"><strong>' + schoon(w.charAt(0).toUpperCase() + w.slice(1)) + (u !== '0.00' && !s.nu && (zelfde || s.t > nu) ? ' om ' + u + ' uur' : '') + '</strong><span>Duurt ' + schoon(s.duur) + '</span></p><p>' + schoon(s.wat) + '</p>' +
      (s.les !== s.t && C.dagVan(s.les) > C.dagVan(nu) ? '<p>' + (s.nu ? 'De eerste schooldag is ' : 'Dat is geen schooldag. De eerste schooldag daarna is ') + schoon(dagTekst(s.les)) + '.</p>' : '') +
      (s.knop ? kan ? '<div class="rij">' + knop(s.knop, s.link) + (s.knop2 ? knop(s.knop2, s.link2, 1) : '') + '</div>' : '<p class="tip" style="margin:0">De knop naar het digibord staat hier vanaf ' + schoon(dagTekst(s.van)) + (uur(C, s.van) !== '0.00' ? ' om ' + uur(C, s.van) + ' uur' : '') + '.</p>' : '') +
      '<p class="tip" style="margin:10px 0 0"><strong>Geen les?</strong> ' + schoon(s.geen) + '</p>';
  }
  g.CBDRAAIBOEK = { stap: stap, stappen: stappen, html: html };
})(typeof globalThis !== 'undefined' ? globalThis : window);
