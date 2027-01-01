/* ============================================================================
   CLUBBAAS, het deel dat later laadt: de schermen die je niet meteen ziet.
   clubbaas.js haalt dit bestand op na het eerste beeld (zie later() daar).
   K is de kern (window.CBKERN). Alles wat in clubbaas.js staat, bereik je hier als K.naam;
   heb je een naam nodig die K nog niet kent, zet hem dan in de lijst bij window.CBKERN in clubbaas.js.
   Wat hieronder staat, kent clubbaas.js alleen via de ingangen onderaan (window.CBLATER).
   Ingangen: tekenKrant, tekenClub, tekenTransfers, tekenStand, tekenBeker, tekenErelijst, startLoting, szOverzicht.
   ============================================================================ */
(function(){
  'use strict';
  var K = window.CBKERN;
  if (!K) return;
  /* draait er nog een oud clubbaas-data.js of clubbaas.js uit de cache, dan kennen die deze functies niet */
  if (!K.C.maxDivisie) K.C.maxDivisie = function(){ return K.R.maxDivisie || 16; };
  if (!K.ic) K.ic = function(oud){ return oud; };
  if (!K.C.updateAan) K.C.updateAan = function(){ return false; };
  if (!K.C.vakNaam) K.C.vakNaam = function(s){ return s ? s + 'vakantie' : 'vakantie'; };
  /* het einde van een huur is een moment, geen dag: zeg vandaag of morgen met het uur erbij, anders de dag met het uur */
  function totMoment(t){
    if (!t) return '';
    var nu = new Date(), d = new Date(t), dag = function(x){ return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
    var n = Math.round((dag(d) - dag(nu)) / 864e5), uur = K.uurTekst(t) + ' uur';
    return n === 0 ? 'vandaag ' + uur : n === 1 ? 'morgen ' + uur : K.dagKort(t) + ' ' + uur;
  }
  /* de bekers die je al mag zien: een finale die je nog niet keek, verraadt zich nergens */
  function bekersNu(){ return (K.club.bekers || []).filter(function(b){ return !(K.C.nogNiet && K.C.nogNiet(b)); }); }
  /* (2.4) wie van deze club er in het Elftal van het jaar stond. Zag de leerling de onthulling nog niet, dan staat het er nog niet */
  function elfPrijzen(){ return K.elfDicht && K.elfDicht() ? [] : (K.club.elfjaar || []).filter(function(e){ return e && e.sp && e.sp.length; }); }
  function elfErelijst(){
    var x = K.elfNu && K.elfNu(), l = elfPrijzen(); if (!l.length && (!x || x.fase !== 'uitslag')) return '';
    if (K.elfDicht()) return '<section class="cb-kaart cb-elfere"><h3>Elftal van het jaar</h3><p class="cb-klein" style="margin:0">De uitslag is er. Bekijk eerst de onthulling.</p><div class="cb-rij"><button type="button" class="cb-knop cb-koraal cb-smal" data-elfjaar="show">Bekijk de onthulling</button></div></section>';
    return '<section class="cb-kaart cb-elfere"><div class="cb-rij"><h3>Elftal van het jaar</h3></div>' + (l.length ? '<ul class="cb-svw">' + l.map(function(e){ return e.sp.map(function(s){ return '<li><i class="cb-legendeteken">' + K.ic('&#9733;', 'ster', 16) + '</i> ' + K.esc(s.naam) + ' <small>' + (s.ster ? 'speler van het jaar' : K.esc((K.C.ROLLEN[s.rol] || [''])[0])) + ', ' + K.esc(e.jaar) + '</small></li>'; }).join(''); }).join('') + '</ul>' : '<p class="cb-klein" style="margin:0">De elf beste spelers van het schooljaar, uit alle divisies.</p>') +
      (x && x.fase === 'uitslag' ? '<div class="cb-rij"><button type="button" class="cb-knop cb-blauw cb-smal" data-elfjaar="na">Bekijk het elftal</button></div>' : '') + '</section>';
  }
  function prijzen(){
    var uit = []; elfPrijzen().forEach(function(e){ e.sp.forEach(function(s){ uit.push({ vorm: 'medaille', kleur: '#EA9836', titel: 'Elftal van het jaar ' + e.jaar + ': ' + s.naam + (s.ster ? ', speler van het jaar' : '') }); }); });
    bekersNu().forEach(function(x){ var p = PRIJS[x.soort || 'klassen'] || PRIJS.klassen; uit.push({ vorm: 'beker', kleur: x.plek === 1 ? PRIJS.lentez[1] : x.plek ? PLEKKLEUR[x.plek] : '#D4A93A', titel: p[0] + (x.soort === 'super' ? '' : ' ' + (x.nr || '')) + (x.plek > 1 ? (x.plek === 2 ? ', tweede' : ', derde') : ', gewonnen') }); });
    /* de Derbybeker staat in de kast zolang je de laatste derby tegen je aartsrivaal niet verloor */
    var rv = K.club.rivaal; if (rv && rv.beker === 'ik') uit.push({ vorm: 'beker', kleur: '#83A5F2', titel: 'Derbybeker' + (rv.naam ? ' tegen ' + rv.naam : '') });
    (K.club.geschiedenis || []).forEach(function(g){ if (g.plek >= 1 && g.plek <= 3) uit.push({ vorm: g.plek === 1 ? 'schaal' : 'medaille', kleur: g.plek === 1 ? '#D4A93A' : PLEKKLEUR[g.plek], titel: (g.plek === 1 ? 'Kampioen' : g.plek === 2 ? 'Tweede' : 'Derde') + ' in seizoen ' + g.seizoen + (g.div ? ', ' + K.C.divNaam(g.div) : '') }); });
    return uit;
  }
  function muur(n, wat){
    return '<div class="cb-kaart cb-muur"><h2>Eerst kijken?</h2><p>Je hebt je ' + (n.wat || (n.s === 'beker' ? 'bekerwedstrijd' : 'wedstrijd') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + K.esc(n.tegen)) + ' nog niet gezien. ' + wat + ' verraadt de uitslag.</p>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-oker" data-kijk="' + K.esc(K.wedSleutel(n)) + '">De wedstrijd kijken</button><button type="button" class="cb-knop cb-rand" data-toon="' + K.esc(K.wedSleutel(n)) + '">Toch laten zien</button></div></div>';
  }
  /* elke vrijdag om 12.00, tenzij de volgende ronde op een andere tijd is (C.BEKERANDERS) */
  function bekerTijd(){
    var dag = K.C.dagVan(K.C.volgendeBeker(Date.now())), a = (K.C.BEKERANDERS || {})[dag];
    return a ? 'vrijdag ' + (+dag.slice(8)) + ' ' + ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][+dag.slice(5, 7) - 1] + ' om ' + a[0] + '.' + String(a[1]).padStart(2, '0') + ', daarna elke vrijdag om 12.00' : 'elke vrijdag om 12.00';
  }
  var PLEKKLEUR = { 2: '#B9C3D3', 3: '#B87333' };
  var PRIJS = { klassen: ['Klassenbeker', '#EA9836'], kerst: ['Kerstbeker', '#F26749'], super: ['Supercup', '#83A5F2'], lente: ['Lentebeker', '#F26749'], lentez: ['Zilveren Lentebeker', '#B9C3D3'] };
  /* prestaties: [id, naam, uitleg, teken op de medaille] */
  var PRESTATIES = [['zege', 'Eerste zege', 'Win je eerste wedstrijd in de competitie.', 'W'], ['nul', 'De nul gehouden', 'Speel een wedstrijd zonder tegengoal.', '0'],
    ['muur', 'De muur', 'Drie keer op rij de nul in de competitie.', '000'], ['hattrick', 'Hattrick', 'Een van je spelers scoort drie keer in een wedstrijd.', '3'],
    ['festijn', 'Doelpuntenfestijn', 'Scoor vijf keer of meer in een wedstrijd.', '5+'], ['reeks', 'Ongeslagen', 'Vijf keer op rij niet verloren in de competitie.', '5x'],
    ['derby', 'Derbywinnaar', 'Win een derby tegen je aartsrivaal.', 'D'], ['beker', 'Bekerwinnaar', 'Win een beker.', 'B'],
    ['svw', 'Speler van de week', 'Een van je spelers wordt speler van de week.', '★'], ['voorspeller', 'Helderziende', 'Voorspel een hele speelronde goed.', '1X2'],
    ['veiling', 'Hoogste bieder', 'Win een veiling op de transfermarkt.', 'V'], ['talent', 'Eigen kweek', 'Een talent uit je jeugdopleiding groeit tot zijn plafond.', 'J'],
    ['stadion', 'Groot stadion', 'Bouw je stadion uit tot niveau 5.', 'S'], ['vragen', 'Bolleboos', 'Geef 250 goede antwoorden.', '250'],
    ['kampioen', 'Kampioen', 'Word eerste van je divisie aan het eind van een seizoen.', '1']];
  /* (2.2) op de medaille een icoon in plaats van een letter */
  var PRESTATIEIC = { zege: 'goed', nul: 'handschoen', muur: 'muur', hattrick: 'wedstrijd', festijn: 'knal', reeks: 'vorm', derby: 'rivaal', beker: 'beker', svw: 'ster', voorspeller: 'voorspellen', veiling: 'veiling', talent: 'talent', stadion: 'stadion', vragen: 'vragen', kampioen: 'topper' };
  function prestatieKaart(){
    var p = K.club.prestaties || {}, n = PRESTATIES.filter(function(x){ return p[x[0]]; }).length;
    return '<div class="cb-kaart cb-prestaties"><div class="cb-rij"><h3>Prestaties</h3><span class="cb-klein">' + n + ' van ' + PRESTATIES.length + '</span></div><ul class="cb-medailles">' +
      PRESTATIES.map(function(x){ var ja = !!p[x[0]]; return '<li class="' + (ja ? 'ja' : 'nee') + '" title="' + K.esc(x[1] + ': ' + x[2]) + '"><span class="cb-medaille">' + K.ic(K.esc(x[3]), PRESTATIEIC[x[0]], 24, { klasse: 'ic-effen' }) + '</span><b>' + K.esc(x[1]).replace('enfestijn', 'en&shy;festijn') + '</b>' + (ja ? '' : '<small>' + K.esc(x[2]) + '</small>') + '</li>'; }).join('') + '</ul></div>';
  }
  var PLAATSNAAM = { lente: 'Lentebeker', lentez: 'Zilveren Lentebeker', klassen: 'Klassenbeker', kerst: 'Kerstbeker', super: 'Supercup' };
  function recordsHtml(){
    var r = K.club.rec; if (!r) return '';
    var li = [];
    if (r.groot) li.push(['Grootste zege', r.groot.voor + '-' + r.groot.tegen + ' tegen ' + K.esc(r.groot.naam) + (r.groot.seizoen ? ' (seizoen ' + r.groot.seizoen + ')' : '')]);
    if (r.meeste && r.meeste.voor > 0) li.push(['Meeste goals in een wedstrijd', r.meeste.voor + ', tegen ' + K.esc(r.meeste.naam) + ' (' + r.meeste.voor + '-' + r.meeste.tegen + ')']);
    if (r.reeks > 1) li.push(['Langste zegereeks', r.reeks + ' competitiezeges op rij']);
    if (r.top && r.top.length) li.push(['Topscorers aller tijden', r.top.map(function(x){ return K.esc(x.naam) + ' (' + x.g + ')'; }).join(', ')]);
    return li.length ? '<dl class="cb-records">' + li.map(function(x){ return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>' : '';
  }
  /* de clubgeschiedenis op een lijn: oprichting, seizoenen, promotie en degradatie, prijzen en de duurste aankoop */
  function tijdlijnKaart(){
    var g = echteSeizoenen().sort(function(a, b){ return a.seizoen - b.seizoen; }), ev = [];
    var eerste = g.length ? g[0].seizoen : (K.club.seizoen || 1);
    ev.push({ s: eerste, o: 0, soort: 'start', kop: 'Opgericht', tekst: 'als ' + (g.length && g[0].naam ? g[0].naam : K.club.naam) + (K.club.gemaakt ? ', ' + datumKort(K.club.gemaakt) : '') });
    (K.club.svw || []).forEach(function(x){ ev.push({ s: x.seizoen || seizoenVan(x.t), o: 2, soort: 'svw', kop: 'Speler van de week', tekst: x.naam }); });
    if (K.club.duurste) ev.push({ s: K.club.duurste.seizoen || eerste, o: 3, soort: 'trf', kop: 'Duurste aankoop', tekst: K.club.duurste.naam + ' voor ' + K.munt(K.club.duurste.prijs) + ' munten' });
    elfPrijzen().forEach(function(e){ ev.push({ s: K.C.SEIZOENEN.filter(function(z){ return z.jaar === e.jaar; }).reduce(function(n, z){ return Math.max(n, z.nr); }, 1), o: 4, soort: 'svw', kop: 'Elftal van het jaar', tekst: e.sp.map(function(x){ return x.naam; }).join(' en ') }); });
    bekersNu().forEach(function(b){ ev.push({ s: b.seizoen || eerste, o: 4, soort: b.plek > 1 ? 'plek' : 'beker', kop: (PLAATSNAAM[b.soort] || 'Beker') + (b.plek > 1 ? ': ' + b.plek + 'e' : ' gewonnen'), tekst: b.plek > 1 ? (b.plek === 2 ? 'zilver' : 'brons') : 'een prijs in de kast' }); });
    g.forEach(function(x, i){
      ev.push({ s: x.seizoen, o: 5, soort: x.plek === 1 ? 'kampioen' : 'eind', kop: x.plek === 1 ? 'Kampioen!' : x.plek + 'e' + (x.van != null ? ' van ' + x.van : ''), tekst: K.C.divNaam(x.div) + (x.p != null ? ', ' + x.p + ' punten' : '') });
      var na = g[i + 1] ? g[i + 1].div : K.club.div;
      if (na && na < x.div) ev.push({ s: x.seizoen, o: 6, soort: 'op', kop: 'Promotie', tekst: 'naar de ' + K.C.divNaam(na) });
      if (na && na > x.div) ev.push({ s: x.seizoen, o: 6, soort: x.door ? 'eind' : 'neer', kop: x.door ? 'Doorgeschoven' : 'Degradatie', tekst: 'naar de ' + K.C.divNaam(na) });
    });
    ev.push({ s: K.club.seizoen || (K.ligaNu().seizoen || 1), o: 9, soort: 'nu', kop: 'Nu', tekst: K.C.divNaam(K.club.div || 1) });
    ev.sort(function(a, b){ return a.s - b.s || a.o - b.o; });
    var vorig = 0;
    var lijst = ev.map(function(e){
      var kop = e.s !== vorig ? '<span class="cb-tl-sz">Seizoen ' + e.s + '</span>' : ''; vorig = e.s;
      return '<li class="cb-tl-' + e.soort + (kop ? ' nieuw' : '') + '">' + kop + '<i aria-hidden="true">' + (TLTEKEN[e.soort] ? K.ic(TLTEKEN[e.soort], TLIC[e.soort][0], TLIC[e.soort][1]) : '') + '</i><b>' + K.esc(e.kop) + '</b><small>' + K.esc(e.tekst) + '</small></li>';
    }).join('');
    return '<div class="cb-kaart cb-clubtijdlijn"><div class="cb-rij"><h3>Tijdlijn van ' + K.esc(K.club.naam) + '</h3><span class="cb-klein">' + ev.length + ' momenten</span></div><ol class="cb-tl">' + lijst + '</ol></div>';
  }
  /* (r1) een seizoen dat er echt staat gaat voor een testseizoen met hetzelfde nummer */
  function echteSeizoenen(){ var g = (K.club.geschiedenis || []).slice(); return g.filter(function(x){ return !x.test || !g.some(function(y){ return !y.test && y.seizoen === x.seizoen; }); }); }
  /* (r1) de eindplek in een zin, zonder de delen die bij een oud seizoen ontbreken */
  function eindZin(x){ return x.plek + 'e' + (x.van != null ? ' van ' + x.van : '') + (x.p != null ? ' met ' + x.p + ' punten' : '') + (x.w != null ? ' (' + x.w + '-' + x.g + '-' + x.v + (x.dv != null ? ', ' + x.dv + '-' + x.dt : '') + ')' : ''); }
  var TLTEKEN = { start: '&#9733;', svw: '&#9733;', trf: '&euro;', beker: '&#127942;', plek: '&#9679;', kampioen: '&#127942;', eind: '&#9679;', op: '&#9650;', neer: '&#9660;', nu: '&#9679;' };
  /* (2.2) [icoon, maat]: de kleine houden hun gekleurde rondje */
  var TLIC = { start: ['seizoen', 24], svw: ['ster', 24], trf: ['transfermarkt', 24], beker: ['beker', 24], plek: ['pupil', 24], kampioen: ['beker', 24], eind: ['cijfers', 24], op: ['omhoog', 16], neer: ['omlaag', 16], nu: ['stip', 16] };
  function seizoenVan(){ return K.club.seizoen || 1; }
  function datumKort(t){ var d = new Date(t); return d.getDate() + ' ' + K.MAAND[d.getMonth()] + ' ' + d.getFullYear(); }
  function geschiedenisKaart(){
    var g = echteSeizoenen().sort(function(a, b){ return b.seizoen - a.seizoen; }), l = K.liga || {}, mij = (l.clubs || []).filter(function(x){ return x.jij; })[0], plek = (l.clubs || []).indexOf(mij) + 1, dit = K.club.dit, sp = K.spoiler('competitie');
    /* een wedstrijd die je nog niet zag: plek, punten, topscorer en grootste zege verraden de uitslag */
    if (sp) dit = null;
    var top = dit ? Object.keys(dit.goals || {}).sort(function(a, b){ return dit.goals[b] - dit.goals[a]; })[0] : null;
    var nu = '<li class="nu"><b>Seizoen ' + (l.seizoen || K.club.seizoen || 1) + ' (bezig)</b><span>' + K.C.divNaam(l.div || K.club.div || 1) + (mij && !sp ? ', nu ' + plek + 'e met ' + mij.p + ' punten' : '') + '</span>' +
      (sp ? '<span>Hoe je ervoor staat, zie je als je je laatste wedstrijd hebt gekeken. <button type="button" class="cb-link" data-kijk="' + K.esc(K.wedSleutel(sp)) + '">Bekijk je wedstrijd</button></span>' : '') +
      (top ? '<span>Topscorer: ' + K.esc(top) + ' (' + dit.goals[top] + ')</span>' : '') + (dit && dit.groot ? '<span>Grootste zege: ' + dit.groot.voor + '-' + dit.groot.tegen + ' tegen ' + K.esc(dit.groot.naam) + '</span>' : '') + '</li>';
    /* (r4) de laatste twee seizoenen open, oudere in een inklapblok */
    var oudLi = g.map(function(x){
      return '<li><b>Seizoen ' + x.seizoen + (x.plek === 1 ? ' · kampioen' : '') + ' <button type="button" class="cb-link" data-szov="' + x.seizoen + '">' + (filmKan(x) ? 'overzicht en filmpje' : 'overzicht') + '</button></b><span>' + K.C.divNaam(x.div) + ': ' + eindZin(x) + '</span>' +
        (x.topscorer ? '<span>Topscorer: ' + K.esc(x.topscorer.naam) + ' (' + x.topscorer.g + ')</span>' : '') + (x.groot ? '<span>Grootste zege: ' + x.groot.voor + '-' + x.groot.tegen + ' tegen ' + K.esc(x.groot.naam) + '</span>' : '') +
        (x.doel && K.C.doel(x.doel.k) ? '<span>Doel ' + K.esc(K.C.doel(x.doel.k)[1].toLowerCase()) + ': ' + (x.doel.ok ? 'gehaald' : 'niet gehaald') + '</span>' : '') +
        (x.prijzen && x.prijzen.length ? '<span class="cb-gs-prijs">' + x.prijzen.map(function(s){ var d = String(s).split(':'); return K.esc((PLAATSNAAM[d[0]] || d[0]) + (d[1] ? ' (' + d[1] + 'e)' : '')); }).join(', ') + '</span>' : '') + (x.naam && x.naam !== K.club.naam ? '<small>als ' + K.esc(x.naam) + '</small>' : '') + '</li>';
    });
    var oudOpen = oudLi.slice(0, 2).join(''), oudDicht = oudLi.slice(2).join('');
    /* (2.4) is er een clubboek, dan vervangt dat de lange lijst: alle seizoenen blijven te vinden onder Alle seizoenen */
    var boek = K.club.boeken || []; if (boek.length){ oudOpen = ''; oudDicht = oudLi.join(''); }
    var beste = g.length ? Math.min.apply(null, g.map(function(x){ return x.plek + (x.div - 1) * 100; })) : 0;
    return '<div class="cb-kaart cb-geschiedenis"><div class="cb-rij"><h3>Clubgeschiedenis</h3><span class="cb-klein">' + (g.length + 1) + (g.length ? ' seizoenen' : ' seizoen') + '</span></div>' +
      '<p class="cb-klein" style="margin:0">' + (K.club.goedTotaal || 0) + ' goede antwoorden · ' + (sp || K.spoiler('beker') ? '' : (K.club.zeges || 0) + ' zeges · ') + bekersNu().length + ' prijzen' + (beste ? ' · beste eindplek: ' + (beste % 100) + 'e in de ' + K.C.divNaam(Math.floor(beste / 100) + 1) : '') + '</p>' +
      (boek.length ? '<div class="cb-boekrij"><i aria-hidden="true">' + K.C.clubLogo(K.club, 34) + '</i><span><b>Clubboek ' + K.esc(boek[0]) + '</b><small>Een boekje over je schooljaar, ook om te printen.</small></span><button type="button" class="cb-knop cb-koraal cb-smal" data-boek="' + K.esc(boek[0]) + '">Openen</button></div>' : '') +
      '<ol class="cb-gs">' + nu + oudOpen + '</ol>' + (oudDicht ? '<details class="cb-meer cb-gsmeer"><summary>' + (boek.length ? 'Alle seizoenen (' + g.length : 'Eerdere seizoenen (' + (g.length - 2)) + ')</summary>' + (boek.length > 1 ? '<p class="cb-klein">Eerdere clubboeken: ' + boek.slice(1).map(function(j){ return '<button type="button" class="cb-link" data-boek="' + K.esc(j) + '">' + K.esc(j) + '</button>'; }).join(', ') + '</p>' : '') + '<ol class="cb-gs">' + oudDicht + '</ol></details>' : '') + '</div>';
  }
  /* de erelijst: prijzenkast, clubrecords, geschiedenis en prestaties op een eigen plek */
  function recordsKaart(){
    if (K.club.rec && (K.spoiler('competitie') || K.spoiler('beker'))) return '<div class="cb-kaart cb-recordkaart"><div class="cb-rij"><h3>Clubrecords</h3><span class="cb-klein">over alle seizoenen</span></div><p class="cb-klein" style="margin:0">Je records zie je als je je laatste wedstrijd hebt gekeken.</p></div>';
    var r = recordsHtml();
    return '<div class="cb-kaart cb-recordkaart"><div class="cb-rij"><h3>Clubrecords</h3><span class="cb-klein">over alle seizoenen</span></div>' +
      (r || '<p class="cb-klein" style="margin:0">Na je eerste competitiewedstrijd staan hier je records: je grootste zege, je langste zegereeks en je topscorers aller tijden.</p>') + '</div>';
  }
  /* (2.3) de drie prestaties waar je het dichtst bij bent. Een reeks of een record uit een wedstrijd die je nog niet zag, telt nog niet mee */
  function bijna(){
    var c = K.club, p = c.prestaties || {}, r = c.reeks || {}, sp = K.spoiler('competitie'), bk = K.spoiler('beker'), l = [];
    function erbij(id, heb, doel, wat, naar, knop){ if (!p[id] && heb > 0 && heb < doel) l.push({ id: id, heb: heb, doel: doel, wat: wat, naar: naar, knop: knop }); }
    erbij('vragen', c.goedTotaal || 0, 250, 'goede antwoorden', 'vragen', 'Naar de vragen');
    erbij('stadion', c.stadion || 1, 5, 'niveaus van je stadion', 'training', 'Naar Bouwen');
    if (!sp){ erbij('muur', r.nul || 0, 3, 'wedstrijden op rij zonder tegengoal'); erbij('reeks', r.ong || 0, 5, 'wedstrijden op rij niet verloren'); }
    if (!sp && !bk && c.rec && c.rec.meeste) erbij('festijn', c.rec.meeste.voor || 0, 5, 'goals in een wedstrijd, je record');
    return l.sort(function(a, b){ return b.heb / b.doel - a.heb / a.doel; }).slice(0, 3);
  }
  function bijnaKaart(){
    var l = bijna(); if (!l.length) return '';
    return '<div class="cb-kaart cb-bijna"><h3>' + (l[0].heb / l[0].doel >= .6 ? 'Bijna gehaald' : 'Hier werk je aan') + '</h3><ul>' + l.map(function(x){
      var q = PRESTATIES.filter(function(y){ return y[0] === x.id; })[0], pct = Math.round(100 * x.heb / x.doel);
      return '<li><span class="cb-medaille">' + K.ic(K.esc(q[3]), PRESTATIEIC[x.id], 24, { klasse: 'ic-effen' }) + '</span><div><b>' + K.esc(q[1]) + '</b><small>' + x.heb + ' van ' + x.doel + ' ' + x.wat + '</small><span class="cb-meter" aria-hidden="true"><i style="width:' + pct + '%"></i></span></div>' +
        (x.naar ? '<button type="button" class="cb-knop cb-rand cb-smal" data-naar="' + x.naar + '"' + '>' + x.knop + '</button>' : '') + '</li>'; }).join('') + '</ul></div>';
  }
  /* wat je hebt staat open, de rest zit achter een klik */
  function prestatieKort(){
    var h = document.createElement('div'); h.innerHTML = prestatieKaart(); var ul = h.querySelector('.cb-medailles'), nee = [].slice.call(ul.querySelectorAll('.nee')), ja = ul.children.length - nee.length;
    if (!nee.length) return h.innerHTML;
    var dt = document.createElement('details'), u2 = ul.cloneNode(false); dt.className = 'cb-meer'; dt.innerHTML = '<summary>Nog te halen (' + nee.length + ')</summary>'; nee.forEach(function(x){ u2.appendChild(x); }); dt.appendChild(u2); ul.parentNode.appendChild(dt);
    if (!ja){ ul.outerHTML = '<p class="cb-klein" style="margin:0">Je hebt nog geen prestaties. Je eerste komt vanzelf als je speelt.</p>'; dt.open = true; }
    return h.innerHTML;
  }
  function tekenErelijst(){
    if (!K.$('cb-erelijst')) return;
    var ere = K.C.updateAan('2.2', K.nu());
    if (K.C.updateAan('2.3', K.nu())){
      K.$('cb-erelijst').innerHTML = '<h2 class="sronly">Erelijst</h2><div class="cb-ere23">' + prijzenkast() + '<div class="cb-erelijst"><section class="cb-kol" aria-label="Prestaties">' + bijnaKaart() + prestatieKort() + '</section>' +
        '<section class="cb-kol" aria-label="Geschiedenis en records">' + elfErelijst() + geschiedenisKaart() + recordsKaart() + '</section></div><div id="cbEre"></div>' + tijdlijnKaart() + '</div>';
      eregalerij(); return;
    }
    K.$('cb-erelijst').innerHTML = '<h2 class="sronly">Erelijst</h2>' + (ere ? '<div id="cbEre"></div>' : '') + tijdlijnKaart() + '<div class="cb-erelijst"><section class="cb-kol" aria-label="Prijzen en records">' + prijzenkast() + elfErelijst() + recordsKaart() + '</section>' +
      '<section class="cb-kol" aria-label="Geschiedenis en prestaties">' + geschiedenisKaart() + prestatieKaart() + '</section></div>';
    if (ere) eregalerij();
  }
  /* (2.2) de eregalerij: je elf aller tijden. Nog een wedstrijd niet gezien: eerst kijken, anders verklapt hij doelpunten. */
  function eregalerij(){
    var sp = K.spoiler('competitie') || K.spoiler('beker'), el = K.$('cbEre');
    if (sp){ el.innerHTML = '<div class="cb-kaart"><h3>Eregalerij</h3><p class="cb-klein" style="margin:0">Je elf aller tijden zie je als je je laatste wedstrijd hebt gekeken.</p></div>'; return; }
    K.metUitleg(function(){
      K.api('/eregalerij').then(function(d){
        var x = K.$('cbEre'); if (!x || !d || !d.elf || !window.CBUITLEG) return;
        var t = K.club.tenues || K.C.tenues(K.club); x.innerHTML = window.CBUITLEG.eregalerij(d, { tenue: function(naam, pos){ return pos === 'KEE' && t.keeper ? t.keeper : t.thuis; } });
      });
    });
  }
  function prijzenkast(){
    var p = bekersNu(), sv = K.club.svw || [];
    var alles = prijzen();
    return '<div class="cb-kaart cb-prijskast">' + (K.embleemKan && K.embleemKan() ? '<p class="cb-s1rij">' + K.embleem(44) + '<span><b>Embleem Seizoen 1</b>Je club was erbij in het allereerste seizoen.</span></p>' : '') + '<div class="cb-rij"><h3>Prijzenkast</h3><span class="cb-klein">' + alles.length + (alles.length === 1 ? ' prijs' : ' prijzen') + '</span></div><div class="cb-vitrine">' + K.vitrineSvg(alles) + '</div>' +
      (K.C.updateAan('2.3', K.nu()) ? '<div class="cb-rij"><button type="button" class="cb-knop cb-blauw" data-kamer>' + (K.kan3d() ? 'Je prijzenkast in 3D' : 'Bekijk je prijzenkast') + '</button></div>' : '') +
      (alles.length ? '<p class="cb-klein" style="margin:0">' + alles.map(function(x){ return K.esc(x.titel); }).join(' · ') + '</p>' : '<p class="cb-klein" style="margin:0">Win een beker of eindig in de top drie van je divisie: dan krijgt je prijs hier een plek.</p>') + (sv.length ? '<p class="cb-svw-kop">Speler van de week</p><ul class="cb-svw">' + sv.slice(-6).reverse().map(function(x){ return '<li><i class="cb-legendeteken">' + K.ic('&#9733;', 'ster', 16) + '</i> ' + K.esc(x.naam) + ' <small>' + x.g + 'g ' + x.a + 'a</small></li>'; }).join('') + '</ul>' : '') + (p.some(function(x){ return !x.plek; }) ? '<p class="cb-klein" style="margin:0">Elke gewonnen beker is een gouden ster op je shirt.</p>' : '') + '</div>';
  }
  /* (v754) titelsterren kiezen: stijl, kleur en welke prijzen meetellen. Elke klik wordt meteen bewaard */
  function sterKaart(){
    var C = K.C, alle = C.sterAlle(K.club), k = C.sterOk(K.club.ster), cats = [];
    alle.forEach(function(x){ if (cats.indexOf(x.c) < 0) cats.push(x.c); });
    var kop = '<section class="cb-kaart cb-sterkaart" id="cbSterKaart" aria-label="Titelsterren"><div class="cb-rij"><h3>Titelsterren</h3><span class="cb-klein"><b class="cb-sterbewaard" id="cbSterBewaard" role="status"></b>' + alle.length + (alle.length === 1 ? ' titel' : ' titels') + '</span></div>';
    if (!alle.length) return kop + '<p class="cb-klein" style="margin:0">Word kampioen of win een beker: dan krijgt je logo een ster. Daarna kies je hier hoe je sterren eruitzien.</p></section>';
    var knop = function(attr, w, tekst, aan){ return '<button type="button" class="cb-sterknop" ' + attr + '="' + w + '" aria-pressed="' + aan + '">' + tekst + '</button>'; };
    var kleuren = [['goud', 'Goud', '#E3B341'], ['zilver', 'Zilver', '#C9D1DC'], ['wit', 'Wit', '#FBF6F1'], ['club', 'Clubkleur', K.club.k2 || '#83A5F2']];
    return kop + '<div class="cb-sterin"><div class="cb-stervb">' + C.metSterren(C.clubLogo(K.club, 84), C.sterVoor(K.club), 84, K.club.k2) + '</div><div>' +
      '<p class="cb-sterlabel">Stijl</p><div class="cb-sterrij">' + knop('data-sterst', 'boog', 'Boog', k.st === 'boog') + knop('data-sterst', 'rij', 'Rij', k.st === 'rij') + '</div>' +
      '<p class="cb-sterlabel">Kleur</p><div class="cb-sterrij">' + kleuren.map(function(c){ return knop('data-sterkl', c[0], '<i style="background:' + c[2] + '"></i>' + c[1], k.kl === c[0]); }).join('') + '</div>' +
      '<p class="cb-sterlabel">Deze prijzen tellen mee</p><div class="cb-sterrij">' + cats.map(function(c){ var n = alle.filter(function(x){ return x.c === c; }).length; return knop('data-stercat', c, K.esc(C.STERPRIJS[c]) + ' <small>' + n + '</small>', k.nee.indexOf(c) < 0); }).join('') + '</div></div></div>' +
      '<p class="cb-klein" style="margin:8px 0 0">Bij meer dan vijf sterren komt er een grote ster met het aantal. Andere clubs zien jouw keuze. Elke klik wordt meteen bewaard.</p></section>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-sterst],[data-sterkl],[data-stercat]'); if (!b || !K.club) return;
    var k = K.C.sterOk(K.club.ster), c = b.getAttribute('data-stercat');
    if (b.hasAttribute('data-sterst')) k.st = b.getAttribute('data-sterst'); else if (b.hasAttribute('data-sterkl')) k.kl = b.getAttribute('data-sterkl'); else if (k.nee.indexOf(c) >= 0) k.nee = k.nee.filter(function(x){ return x !== c; }); else k.nee.push(c);
    K.club.ster = k; var el = K.$('cbSterKaart'); if (el) el.outerHTML = sterKaart();
    K.api('/ster', k).then(function(j){ if (j && j.club) K.club = j.club; var bw = K.$('cbSterBewaard'); if (bw) bw.textContent = j && j.club ? 'Bewaard · ' : 'Niet bewaard · '; });
  });
  function bekerClub(c, kant, w, label){
    if (!c) return '<div class="cb-bk-club leeg"><span>vrij</span></div>';
    var wint = w.door === kant, score = w.s ? (kant === 'a' ? w.s[0] : w.s[1]) : '', pen = w.p ? (kant === 'a' ? w.p[0] : w.p[1]) : null;
    return '<div class="cb-bk-club' + (wint ? ' wint' : w.door ? ' eruit' : '') + (c.jij ? ' jij' : '') + '">' + (c.logo ? K.C.metSterren(K.C.clubLogo(c, 20), K.C.sterVan(c), 20, c.k2) : '<i class="cb-pr-stip"></i>') + '<b>' + K.esc(c.naam) + '</b>' +
      '<span class="cb-bk-score">' + (wint && label ? '<i class="cb-pl-door">' + label + '</i>' : '') + score + (pen != null ? '<small title="na strafschoppen ' + w.p[0] + '-' + w.p[1] + '">pen. ' + pen + '</small>' : '') + '</span></div>';
  }
  /* de troostfinale van de Klassenbeker speelt tien minuten voor de finale (server: TROOST_VOOR, v695); is dat moment
     voorbij, dan de tijd van de finale zelf (de uitslag komt dan met de finale) */
  function troostTijd(volgende){ return volgende && volgende - 600000 > K.nu() ? volgende - 600000 : volgende; }
  function troostBlok(w, volgende){
    if (!w) return '';
    var kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w, 'derde') + bekerClub(w.b, 'b', w, 'derde');
    return '<div class="cb-bk-troost"><p class="cb-bk-troostkop">Troostfinale (3e plek)</p>' + (kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + K.esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: troostfinale, ' + K.esc((w.a || {}).naam) + ' tegen ' + K.esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + '">' + inhoud + '</button>' :
      '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + K.tijdTekst(volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">derde zonder te spelen</span>' : '') + '</div>') + '</div>';
  }
  function koKolommen(rondes, nog, volgende, troost, troostVoor){
    return rondes.map(function(r){
      return '<div class="cb-bk-ronde"><h3>' + K.esc(r.naam.charAt(0).toUpperCase() + r.naam.slice(1)) + '</h3><div class="cb-bk-lijst">' + r.wedstrijden.map(function(w){
        if (!w.b) return '<div class="cb-bk-wed vrij">' + bekerClub(w.a, 'a', w).replace('<span class="cb-bk-score"></span>', '<span class="cb-bk-score"><small>vrij, door</small></span>') + '</div>';
        var lab = r.wedstrijden.length === 1 ? 'winnaar' : 'door', kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w, lab) + bekerClub(w.b, 'b', w, lab);
        return kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + K.esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: ' + K.esc((w.a || {}).naam) + ' tegen ' + K.esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + (w.p ? ', strafschoppen ' + w.p[0] + '-' + w.p[1] : '') + '">' + inhoud + '</button>' :
          '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + K.tijdTekst(volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">door zonder te spelen</span>' : '') + '</div>';
      }).join('') + (r.wedstrijden.length === 1 && troost ? troostBlok(troost, troostVoor ? troostTijd(volgende) : volgende) : '') + '</div></div>';
    }).concat((nog || []).map(function(n, i){
      /* (r4) een ronde die nog niet is geloot: een regel in plaats van lege vakjes */
      var aantal = Math.max(1, Math.pow(2, (nog.length - 1 - i))), naam = typeof n === 'string' ? n : n.naam;
      return '<div class="cb-bk-ronde later"><h3>' + K.esc(naam.charAt(0).toUpperCase() + naam.slice(1)) + (n.t ? ' <small class="cb-klein">' + K.dagKort(n.t) + '</small>' : '') + '</h3><p class="cb-bk-nogrij">' + (aantal === 1 ? '1 wedstrijd' : aantal + ' wedstrijden') + ' · nog te loten</p></div>';
    })).join('');
  }
  function lotFinale(){ if (!K.MUZ.fin){ try { K.MUZ.fin = new Audio('kerst-finale-2.mp3'); K.MUZ.fin.preload = 'auto'; K.MUZ.fin.load(); } catch (e){ K.MUZ.fin = null; } } return K.MUZ.fin; }
  function wacht(ms){ return new Promise(function(k){ var t0 = performance.now(); (function f(){ if (!K.lot || K.lot.over) return k(); if (performance.now() - t0 >= ms / K.lot.snel) return k(); requestAnimationFrame(f); })(); }); }
  function lotKop(c, maat){ return c && c.logo ? K.C.clubLogo(c, maat) : '<i class="cb-pr-stip"></i>'; }
  function startLoting(k, opt){
    if (K.lot) return;
    opt = opt || {};
    var potten = {}, groepen = k.groepen.map(function(g){ return g.naam; });
    k.loting.forEach(function(x){ (potten[x.pot] = potten[x.pot] || []).push(x); });
    var aantalPotten = Object.keys(potten).length, perGroep = {};
    k.groepen.forEach(function(g){ perGroep[g.naam] = g.tabel.length; });
    var el = document.createElement('div');
    el.className = 'cb-lot' + (opt.vanAftel ? ' vanaf' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Loting van de Kerstbeker');
    el.innerHTML = '<div class="cb-lot-kop"><div><p class="cb-lot-sub">de loting van de</p><h2>' + K.bekerIcoon(30, '#F26749') + ' Kerstbeker</h2></div>' +
      '<div class="cb-lot-knoppen">' + (window.GELUID ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotGeluid" aria-pressed="' + (GELUID.aan() ? 'true' : 'false') + '">Geluid</button>' : '') + '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotSnel" aria-pressed="false">2×</button><button type="button" class="cb-knop cb-rand cb-smal" id="cbLotKlaar">Naar de uitslag</button><button type="button" class="cb-knop cb-oker cb-smal" id="cbLotSluit">Sluiten</button></div></div>' +
      '<div class="cb-lot-podium">' +
        '<div class="cb-lot-potten">' + Object.keys(potten).map(function(p){ return '<div class="cb-lot-pot" data-pot="' + p + '"><span>Pot ' + p + '</span><div class="cb-lot-bol">' + potten[p].map(function(){ return '<i class="cb-lot-balletje"></i>'; }).join('') + '</div></div>'; }).join('') + '</div>' +
        '<div class="cb-lot-midden"><div class="cb-lot-spot" id="cbLotSpot"><p class="cb-lot-uitleg">Alle clubs zijn naar sterkte verdeeld over ' + aantalPotten + ' potten. Uit elke pot komt een club in elke poule.</p></div></div>' +
        '<div class="cb-lot-groepen">' + groepen.map(function(g){ var n = perGroep[g]; return '<div class="cb-lot-groep" data-groep="' + K.esc(g) + '"><h3>Poule ' + g + '</h3>' + Array.apply(null, Array(n)).map(function(x, i){ return '<div class="cb-lot-plek" data-g="' + g + '" data-i="' + i + '"><span>' + (i + 1) + '</span></div>'; }).join('') + '</div>'; }).join('') + '</div>' +
      '</div><p class="cb-lot-regel" id="cbLotRegel" aria-live="polite"></p><div class="cb-lot-voortgang" aria-hidden="true"><i id="cbLotVoort"></i></div>';
    /* sneeuw die rustig naar beneden valt */
    var sneeuw = document.createElement('div'); sneeuw.className = 'cb-lot-sneeuw'; sneeuw.setAttribute('aria-hidden', 'true');
    for (var sn = 0; sn < 42; sn++){ var vl = document.createElement('i'); var gr = 2 + (sn * 7) % 5; vl.style.cssText = 'left:' + ((sn * 37) % 100) + '%;width:' + gr + 'px;height:' + gr + 'px;animation-duration:' + (9 + (sn * 13) % 9) + 's;animation-delay:-' + ((sn * 29) % 17) + 's;opacity:' + (0.35 + ((sn * 11) % 6) / 10); sneeuw.appendChild(vl); }
    el.insertBefore(sneeuw, el.firstChild);
    document.body.appendChild(el);
    document.documentElement.classList.add('cb-lot-open');
    K.lot = { el: el, snel: 1, over: false, gevuld: {} };
    var sluit = function(){ if (!K.lot) return; K.lotMuziekStop(); K.lot.over = true; el.remove(); document.documentElement.classList.remove('cb-lot-open'); K.lot = null; try { localStorage.setItem('cb-loting-' + k.v, '1'); } catch (e){} };
    el.querySelector('#cbLotSluit').onclick = sluit;
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape') sluit(); });
    el.querySelector('#cbLotSnel').onclick = function(){ K.lot.snel = K.lot.snel === 1 ? 3 : 1; this.setAttribute('aria-pressed', K.lot.snel > 1); };
    var gk = el.querySelector('#cbLotGeluid');
    if (gk) gk.onclick = function(){ GELUID.zetAan(!GELUID.aan()); this.setAttribute('aria-pressed', GELUID.aan() ? 'true' : 'false'); if (K.MUZ.el) K.MUZ.el.muted = !GELUID.aan(); if (K.MUZ.fin) K.MUZ.fin.muted = !GELUID.aan(); };
    try { if (window.GELUID && GELUID.aan()) lotFinale(); } catch (e){}
    var klank = function(n){ try { if (window.GELUID && GELUID.aan()) GELUID.speel(n); } catch (e){} };
    var vulPlek = function(x){
      var i = K.lot.gevuld[x.groep] = (K.lot.gevuld[x.groep] || 0), plek = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"][data-i="' + i + '"]');
      K.lot.gevuld[x.groep]++; K.lot.gedaan = (K.lot.gedaan || 0) + 1; var vg = K.$('cbLotVoort'); if (vg) vg.style.width = (K.lot.gedaan / k.loting.length * 100) + '%';
      if (plek){ plek.innerHTML = '<span>' + (i + 1) + '</span>' + lotKop(x.club, 22) + '<b>' + K.esc(x.club.naam) + '</b>'; plek.classList.add('vol'); if (x.club.jij) plek.classList.add('jij'); }
      return plek;
    };
    el.querySelector('#cbLotKlaar').onclick = function(){
      if (!K.lot) return;
      var rest = k.loting.slice(K.lot.gedaan || 0); K.lot.over = true;
      el.querySelectorAll('.cb-lot-balletje').forEach(function(b){ b.remove(); });
      rest.forEach(vulPlek);
      K.$('cbLotSpot').innerHTML = '<p class="cb-lot-uitleg">De poules zijn compleet. Succes!</p>';
      this.disabled = true;
      K.$('cbLotRegel').textContent = ''; el.classList.remove('span', 'rad'); el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.remove('kans', 'doel'); }); el.querySelectorAll('.cb-lot-titel').forEach(function(t){ t.remove(); }); el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.remove('aan'); }); el.querySelectorAll('.cb-lot-kaart').forEach(function(c){ c.remove(); });
    };
    el.querySelector('#cbLotSluit').focus();
    var rustig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* vonken rond het balletje als het opengaat */
    var vonken = function(op, n){ if (rustig) return; var kl = ['#F2D649', '#F26749', '#FBF6F1', '#EA9836', '#83A5F2']; for (var i = 0; i < n; i++){ var v = document.createElement('i'); v.className = 'cb-lot-vonk'; v.style.cssText = '--a:' + Math.round(360 * i / n + (i % 3) * 9) + 'deg;--d:' + (120 + (i * 37) % 80) + 'px;background:' + kl[i % kl.length]; op.appendChild(v); } };
    (async function(){
      /* de openingstitel: eerst de beker groot in beeld, dan pas het podium */
      var titel = document.createElement('div'); titel.className = 'cb-lot-titel';
      titel.innerHTML = K.bekerGroot(200) + '<p>de loting van de</p><h2>Kerstbeker</h2><span>' + k.loting.length + ' clubs · ' + groepen.length + ' poules · ' + aantalPotten + ' potten</span>';
      /* met geluid: de hymne van de Kerstbeker, en de titel blijft staan tot het koor is ingezet */
      var metHymne = !!(window.GELUID && GELUID.aan());
      /* vanaf het aftelscherm is de hymne al begonnen in het donker: de titel blijft tot het koor zingt */
      el.appendChild(titel); if (!opt.vanAftel) klank(metHymne ? 'kerst-hymne' : 'ronde');
      await wacht(rustig ? 1200 : opt.vanAftel ? 5000 : metHymne ? 7200 : 2800); titel.classList.add('weg'); await wacht(450); titel.remove();
      if (!K.lot || K.lot.over) return;
      await wacht(1600);
      if (K.lot && !K.lot.over) K.$('cbLotSpot').innerHTML = '';
      for (var s = 0; s < k.loting.length; s++){
        if (!K.lot || K.lot.over) return;
        K.lot.stap = s;
        var x = k.loting[s], pot = el.querySelector('.cb-lot-pot[data-pot="' + x.pot + '"]');
        el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.toggle('aan', p === pot); });
        if (s === 0 || k.loting[s - 1].pot !== x.pot){
          /* een nieuwe pot: eerst wie erin zitten */
          var inPot = k.loting.filter(function(y){ return y.pot === x.pot; });
          K.$('cbLotSpot').innerHTML = '<div class="cb-lot-potintro"><b>Pot ' + x.pot + '</b><span>' + (x.pot === 1 ? 'de sterkste clubs' : x.pot === aantalPotten ? 'de laatste pot' : 'uit elke poule een') + '</span><ul>' + inPot.map(function(y){ return '<li' + (y.club.jij ? ' class="jij"' : '') + '>' + lotKop(y.club, 16) + K.esc(y.club.naam) + '</li>'; }).join('') + '</ul></div>';
          K.$('cbLotRegel').textContent = 'Pot ' + x.pot + ': ' + inPot.length + ' clubs, voor elke poule een';
          klank('ronde');
          await wacht(2600 / K.lot.snel);
          if (!K.lot || K.lot.over) return;
          K.$('cbLotSpot').innerHTML = '';
        }
        K.$('cbLotRegel').textContent = 'Bal ' + (s + 1) + ' van ' + k.loting.length + ' · uit pot ' + x.pot + '...';
        klank('klik');
        /* een balletje komt uit de pot en draait in de spot open */
        var bal = pot.querySelector('.cb-lot-balletje'), spot = K.$('cbLotSpot');
        var van = bal ? bal.getBoundingClientRect() : pot.getBoundingClientRect(), doel = spot.getBoundingClientRect();
        if (bal) bal.remove();
        var kaart = document.createElement('div');
        kaart.className = 'cb-lot-kaart' + (x.club.jij ? ' jij' : '');
        kaart.innerHTML = '<div class="cb-lot-voor"><i></i></div><div class="cb-lot-achter">' + lotKop(x.club, 72) + '<b>Wie is dit?</b>' + (x.club.div ? '<em>' + K.esc(K.C.divNaam(x.club.div)) + '</em>' + (x.club.plek ? '<em class="st">nummer ' + x.club.plek + ' · ' + x.club.p + ' punten</em>' : '') : '') + '<small>Pot ' + x.pot + '</small></div><span class="cb-lot-knal"></span>';
        el.appendChild(kaart);
        var kb = 220, cx = doel.left + doel.width / 2 - kb / 2, cy = doel.top + doel.height / 2 - kb / 2;
        var vx = van.left + van.width / 2 - kb / 2, vy = van.top + van.height / 2 - kb / 2, mx = (vx + cx) / 2, my = Math.min(vy, cy) - 120;
        if (!rustig) await kaart.animate([
          { transform: 'translate(' + vx + 'px,' + vy + 'px) scale(.12) rotate(0deg)' },
          { transform: 'translate(' + mx + 'px,' + my + 'px) scale(.55) rotate(200deg)', offset: .45 },
          { transform: 'translate(' + cx + 'px,' + (cy + 10) + 'px) scale(1.06,.94) rotate(360deg)', offset: .85 },
          { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(1) rotate(360deg)' }], { duration: 900 / K.lot.snel, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }).finished.catch(function(){});
        else kaart.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        /* spanning: de rest van het podium wordt donker en het balletje trilt, dan pas gaat het open */
        el.classList.add('span');
        kaart.classList.add('raad');
        if (!rustig){
          kaart.classList.add('wiebel');
          var trom = x.club.jij || x.pot === 1 ? 1500 : 900 + (s * 137) % 500, tikken = Math.floor(trom / 150);
          for (var ti = 0; ti < tikken; ti++){ if (!K.lot || K.lot.over) break; if (ti % 2 === 0) klank('klik'); await wacht(150); }
          kaart.classList.remove('wiebel');
        }
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        /* de onthulling in drie stappen, zodat de klas kan raden: eerst de schim van het logo en de divisie, dan de kleuren, dan de naam */
        kaart.classList.add('open'); klank('klik');
        K.$('cbLotRegel').innerHTML = x.club.div ? (x.club.plek ? 'De <b>nummer ' + x.club.plek + '</b> van de <b>' : 'Een club uit de <b>') + K.esc(K.C.divNaam(x.club.div)) + '</b>. Wie is het?' : 'Wie is het?';
        await wacht(x.club.jij ? 1500 : 1100);
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        kaart.classList.add('kleur'); klank('klik');
        await wacht(x.club.jij ? 1300 : 900);
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        var nm = kaart.querySelector('.cb-lot-achter b'); if (nm) nm.textContent = x.club.naam;
        kaart.classList.remove('raad'); kaart.classList.add('naam'); klank('plop'); vonken(kaart, x.club.jij ? 24 : 14);
        K.$('cbLotRegel').innerHTML = '<b>' + K.esc(x.club.naam) + '</b>' + (x.club.jij ? ' (jouw club!)' : '') + ' gaat naar...';
        await wacht(x.club.jij ? 1300 : 800);
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        /* het rad: het licht springt langs de poules die voor deze pot nog een plek hebben, steeds trager, en blijft dan staan */
        el.classList.remove('span'); el.classList.add('rad');
        var gehad = {}; k.loting.slice(0, s).forEach(function(y){ if (y.pot === x.pot) gehad[y.groep] = 1; });
        var kand = groepen.filter(function(g){ return !gehad[g]; }), gEl = function(g){ return el.querySelector('.cb-lot-groep[data-groep="' + g + '"]'); };
        var doelG = gEl(x.groep);
        if (kand.length > 1 && !rustig){
          var nT = 8 + (s * 7) % 5 + (x.club.jij ? 5 : 0), tIdx = kand.indexOf(x.groep), begin = ((tIdx - (nT - 1)) % kand.length + kand.length) % kand.length, vorig = null;
          for (var q = 0; q < nT; q++){
            if (!K.lot || K.lot.over) break;
            if (vorig) vorig.classList.remove('kans');
            vorig = gEl(kand[(begin + q) % kand.length]); if (vorig) vorig.classList.add('kans'); klank('klik');
            await wacht(80 + 330 * Math.pow(q / (nT - 1), 2.6));
          }
          if (vorig) vorig.classList.remove('kans');
        } else if (kand.length === 1 && !rustig){ K.$('cbLotRegel').innerHTML = 'Nog één plek over voor <b>' + K.esc(x.club.naam) + '</b>...'; await wacht(600); }
        el.classList.remove('rad');
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        if (doelG) doelG.classList.add('doel');
        var bij = k.loting.slice(0, s).filter(function(y){ return y.groep === x.groep; }).map(function(y){ return K.esc(y.club.naam); });
        K.$('cbLotRegel').innerHTML = '<b>' + K.esc(x.club.naam) + '</b>' + (x.club.jij ? ' (jouw club!)' : '') + ' gaat naar <b>poule ' + K.esc(x.groep) + '</b>' + (bij.length ? ', bij <b>' + (bij.length > 1 ? bij.slice(0, -1).join(', ') + ' en ' + bij[bij.length - 1] : bij[0]) + '</b>' : '');
        await wacht((x.club.jij ? 1500 : 850) + (bij.length ? 500 : 0));
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        /* naar de poule */
        var plek = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"][data-i="' + (K.lot.gevuld[x.groep] || 0) + '"]'), pr = plek ? plek.getBoundingClientRect() : doel;
        if (!rustig) await kaart.animate([{ transform: 'translate(' + cx + 'px,' + cy + 'px) scale(1)', opacity: 1 }, { transform: 'translate(' + (pr.left + pr.width / 2 - kb / 2) + 'px,' + (pr.top + pr.height / 2 - kb / 2) + 'px) scale(.2)', opacity: .2 }], { duration: 520 / K.lot.snel, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished.catch(function(){});
        kaart.remove();
        if (!K.lot || K.lot.over) return;
        var gevuld = vulPlek(x); klank('munt');
        if (gevuld && !rustig) gevuld.animate([{ transform: 'scale(1.08)', background: 'rgba(242,103,73,.45)' }, { transform: 'scale(1)' }], { duration: 500 / K.lot.snel, easing: 'ease-out' });
        await wacht(260);
        if (doelG) doelG.classList.remove('doel');
      }
      if (K.lot && !K.lot.over){
        el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.remove('aan'); }); el.querySelector('#cbLotKlaar').disabled = true;
        /* een rondgang: elke poule komt even groot in de spot */
        for (var ri = 0; ri < groepen.length; ri++){
          if (!K.lot || K.lot.over) return;
          /* de finale komt zacht op, veertien seconden voor de klap: bij zeven poules meteen aan het begin van de rondgang */
          if (ri === Math.max(0, groepen.length - Math.round(K.MUZ.klap / 2)) && window.GELUID && GELUID.aan() && K.MUZ.fin && K.MUZ.fin.readyState >= 3){
            try { if (K.MUZ.el) K.MUZ.el.pause(); K.MUZ.fin.muted = false; K.MUZ.fin.volume = 0.9; K.MUZ.fin.currentTime = Math.max(0, K.MUZ.klap - (groepen.length - ri) * 2); var pf = K.MUZ.fin.play(); if (pf && pf.catch) pf.catch(function(){}); K.lot.fin = true; } catch (e){}
          }
          var rg = groepen[ri], rEl = el.querySelector('.cb-lot-groep[data-groep="' + rg + '"]');
          el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.toggle('doel', g === rEl); });
          K.$('cbLotSpot').innerHTML = '<div class="cb-lot-recap"><b>Poule ' + K.esc(rg) + '</b><ul>' + k.loting.filter(function(y){ return y.groep === rg; }).map(function(y){ return '<li' + (y.club.jij ? ' class="jij"' : '') + '>' + lotKop(y.club, 26) + '<span>' + K.esc(y.club.naam) + '</span>' + (y.club.plek ? '<small>' + y.club.plek + 'e div. ' + y.club.div + '</small>' : '') + '</li>'; }).join('') + '</ul></div>';
          K.$('cbLotRegel').textContent = 'Poule ' + rg + ' · ' + (ri + 1) + ' van ' + groepen.length; klank('klik');
          await wacht(2000);
        }
        if (!K.lot || K.lot.over) return;
        /* het slot wacht op de klap in de muziek, hooguit tweeenhalve seconde */
        if (K.lot.fin && K.MUZ.fin && !K.MUZ.fin.paused){ var tw = performance.now(); while (K.lot && !K.lot.over && K.MUZ.fin.currentTime < K.MUZ.klap && performance.now() - tw < 2500) await new Promise(function(kk){ setTimeout(kk, 25); }); }
        if (!K.lot || K.lot.over) return;
        el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.remove('doel'); });
        K.$('cbLotSpot').innerHTML = '<div class="cb-lot-slot">' + K.bekerGroot(120) + '<b>De poules zijn compleet!</b><span>Succes in de Kerstbeker</span></div>';
        K.$('cbLotRegel').textContent = 'Zo zien de ' + groepen.length + ' poules eruit';
        klank('gewonnen'); el.classList.add('klaar');
        if (!rustig){ var cf = document.createElement('div'); cf.className = 'cb-lot-confetti'; cf.setAttribute('aria-hidden', 'true'); for (var ci = 0; ci < 70; ci++){ var snip = document.createElement('i'); snip.style.cssText = 'left:' + ((ci * 53) % 100) + '%;background:' + ['#F2D649', '#F26749', '#FBF6F1', '#EA9836', '#83A5F2', '#D4A93A'][ci % 6] + ';animation-duration:' + (2.4 + ((ci * 7) % 20) / 10) + 's;animation-delay:' + (((ci * 11) % 14) / 10) + 's'; cf.appendChild(snip); } el.appendChild(cf); }
        var gs = el.querySelectorAll('.cb-lot-groep');
        for (var gi = 0; gi < gs.length && !rustig; gi++){ if (!K.lot || K.lot.over) return; gs[gi].classList.add('glans'); await wacht(180); }
      }
    })();
  }
  /* (v736) de poules voorspellen: per poule twee keuzelijsten (eerste en tweede) tot de eerste poulewedstrijd; daarna
     staat je voorspelling eronder, en na de poulefase of hij klopte. g.vsp = [plek van nummer 1, plek van nummer 2] in g.ids */
  function vspTel(k){ var n = k.groepen.filter(function(g){ return g.vsp; }).length; return n + ' van ' + k.groepen.length + ' ingevuld'; }
  function pouleVsp(k, g){
    var naam = {}; g.tabel.forEach(function(r){ naam[r.nr] = (r.club || {}).naam || ''; });
    if (k.vspOpen){
      var clubs = g.tabel.slice().sort(function(x, y){ return (naam[x.nr] || '').localeCompare(naam[y.nr] || ''); });
      var lijst = function(plek){ var gek = g.vsp ? g.vsp[plek] : -1; return '<label><span>' + (plek ? '2e' : '1e') + '</span><select data-kvsp="' + K.esc(g.naam) + '" data-plek="' + plek + '" aria-label="Nummer ' + (plek + 1) + ' van poule ' + K.esc(g.naam) + '"><option value="">kies een club</option>' + clubs.map(function(r){ return '<option value="' + r.nr + '"' + (r.nr === gek ? ' selected' : '') + '>' + K.esc(naam[r.nr]) + '</option>'; }).join('') + '</select></label>'; };
      return '<div class="cb-pl-vsp" data-kvspblok="' + K.esc(g.naam) + '"><b>Wie gaan er door?</b>' + lijst(0) + lijst(1) + '<small role="status">' + (g.vsp ? 'bewaard' : '') + '</small></div>';
    }
    if (!g.vsp) return '';
    var goed = k.pouleKlaar ? g.tabel[0] && g.tabel[1] && g.tabel[0].nr === g.vsp[0] && g.tabel[1].nr === g.vsp[1] : null;
    return '<div class="cb-pl-vsp vast' + (goed === true ? ' goed' : goed === false ? ' fout' : '') + '"><b>Jouw voorspelling</b><span>1. ' + K.esc(naam[g.vsp[0]] || '') + ' · 2. ' + K.esc(naam[g.vsp[1]] || '') + '</span>' + (goed === true ? '<small>goed, +' + K.R.kerstPoule + ' munten</small>' : goed === false ? '<small>niet goed</small>' : '') + '</div>';
  }
  document.addEventListener('change', function(e){
    var sel = e.target.closest && e.target.closest('select[data-kvsp]'); if (!sel) return;
    var blok = sel.closest('.cb-pl-vsp'), ss = blok.querySelectorAll('select'), st = blok.querySelector('small'), k = K.liga && K.liga.kerst;
    if (ss[0].value === '' || ss[1].value === ''){ st.textContent = 'kies ook de andere'; return; }
    if (ss[0].value === ss[1].value){ st.textContent = 'kies twee verschillende clubs'; return; }
    var gn = sel.getAttribute('data-kvsp'), a = +ss[0].value, b = +ss[1].value;
    st.textContent = 'bezig...';
    K.api('/kerstvoorspel', { g: gn, a: a, b: b }).then(function(j){
      if (!j || !j.ok){ st.textContent = (j && j.fout) || 'dat lukte niet'; return; }
      st.textContent = 'bewaard';
      if (k) k.groepen.forEach(function(g){ if (g.naam === gn) g.vsp = [a, b]; });
      var tel = K.$('cbVspTel'); if (tel && k) tel.textContent = vspTel(k);
    });
  });
  function kerstHtml(k){
    /* (v607) een poule als kaart: een donkere kop met de letter, de stand met logo's en daaronder de wedstrijden met een scorevak */
    var lg = function(c, m){ return c && c.logo ? K.C.metSterren(K.C.clubLogo(c, m), c.jij ? K.C.sterVoor(K.club) : K.C.sterVan(c), m, c.k2) : '<i class="cb-pl-leeg"></i>'; };
    /* (v652) voor de eerste wedstrijd is er nog geen stand: dan zijn de plekken die doorgaan gemerkt, zonder label bij een club */
    var nogNiet = !k.groepen.some(function(g){ return g.tabel.some(function(r){ return r.door; }); }) && !k.ko.length;
    /* (v654) hoeveel plekken per poule zeker doorgaan (vastP), en of de plek daaronder nog kans geeft (de beste nummers 2 of 3) */
    var nG = Math.max(1, k.groepen.length), vastP = Math.floor(k.q / nG), restP = k.q - vastP * nG;
    var pouleLijst = k.groepen.map(function(g){
      var gespeeld = g.wedstrijden.filter(function(w){ return w.s; }).length;
      var rijen = g.tabel.map(function(r, i){
        var c = r.club || {}, saldo = r.dv - r.dt;
        return '<tr class="' + (c.jij ? 'mijn' : '') + (r.door || (nogNiet && i < vastP) ? ' door' : !k.pouleKlaar && restP > 0 && i === vastP ? ' kans' : '') + '"><td><span class="cb-pl-nr">' + (i + 1) + '</span></td><td><div class="cb-pl-club">' + lg(c, 22) + '<span>' + K.esc(c.naam || '') + '</span>' + (r.door ? '<i class="cb-pl-door" title="' + (k.pouleKlaar ? 'Gaat door naar de knock-out' : 'Staat er nu voor om door te gaan') + '">' + (k.pouleKlaar ? 'door' : 'gaat door') + '</i>' : '') + '</div></td><td class="r">' + r.g + '</td><td class="r">' + (saldo > 0 ? '+' : '') + saldo + '</td><td class="r"><b>' + r.p + '</b></td></tr>';
      }).join('');
      var weds = g.wedstrijden.map(function(w){
        var A = w.a || {}, B = w.b || {}, win = w.s ? (w.s[0] > w.s[1] ? 0 : w.s[1] > w.s[0] ? 1 : -1) : -1;
        var inhoud = '<span class="cb-pl-t' + (win === 0 ? ' win' : '') + (A.jij ? ' jij' : '') + '"><em>' + K.esc(A.naam || '') + '</em>' + lg(A, 18) + '</span>' +
          (w.s ? '<b class="cb-pl-score">' + w.s[0] + '<i>-</i>' + w.s[1] + '</b>' : '<b class="cb-pl-dag">' + K.dagKort(w.t) + '</b>') +
          '<span class="cb-pl-u' + (win === 1 ? ' win' : '') + (B.jij ? ' jij' : '') + '">' + lg(B, 18) + '<em>' + K.esc(B.naam || '') + '</em></span>';
        return '<li>' + (w.s ? '<button type="button" data-kijk="' + K.esc(w.dag) + '|0|' + w.m + '" title="Kijk deze wedstrijd terug">' + inhoud + '</button>' : '<div class="cb-kp-komt">' + inhoud + '</div>') + '</li>';
      }).join('');
      return '<section class="cb-poule' + (g.mijn ? ' mijn' : '') + '"><header class="cb-pl-kop"><span class="cb-pl-letter">' + K.esc(g.naam) + '</span><h3>Poule ' + K.esc(g.naam) + '</h3>' + (g.mijn ? '<span class="cb-pl-jouw">jouw poule</span>' : '') + '<small>' + gespeeld + ' van ' + g.wedstrijden.length + ' gespeeld</small></header>' +
        '<table class="cb-tabel"><thead><tr><th>#</th><th>Club</th><th class="r" title="gespeeld">Gs</th><th class="r" title="doelsaldo">+/-</th><th class="r" title="punten">P</th></tr></thead><tbody>' + rijen + '</tbody></table><ul class="cb-kp-weds">' + weds + '</ul>' + pouleVsp(k, g) + '</section>';
    });
    /* (r4) voor de knock-out: jouw poule bovenaan en de rest ingeklapt (open zolang je kunt voorspellen); daarna de knock-out eerst */
    var koEerst = !!(k.pouleKlaar || k.klaar || (k.ko && k.ko.length)), mijnI = k.groepen.map(function(g){ return !!g.mijn; }).indexOf(true);
    var eigen = !koEerst && mijnI >= 0 ? pouleLijst[mijnI] : '', rest = pouleLijst.filter(function(x, i){ return koEerst || i !== mijnI; });
    var poules = pouleLijst.join('');
    var poulesHtml = (eigen ? '<div class="cb-poules cb-poules-eigen">' + eigen + '</div>' : '') +
      (rest.length ? '<details class="cb-allepoules"' + (k.vspOpen || (!koEerst && mijnI < 0) ? ' open' : '') + '><summary>' + (eigen ? 'Alle andere poules (' + rest.length + ')' : 'Alle poules (' + rest.length + ')') + '</summary><div class="cb-poules">' + rest.join('') + '</div></details>' : '');
    var koHtml = '<h3 class="cb-kp-kop">Knock-out vanaf ' + K.dagKort(k.koStart) + '</h3><div class="cb-bk-schema">' + koKolommen(k.ko, k.nog, k.volgende, k.troost) + '</div>';
    var wieDoor = vastP < 1 ? 'de beste ' + k.q + ' clubs' : (vastP === 1 ? 'de nummer 1' : vastP === 2 ? 'de nummers 1 en 2' : 'de nummers 1 tot en met ' + vastP) + ' van elke poule' + (restP ? ' en de beste ' + (restP === 1 ? 'nummer ' + (vastP + 1) : restP + ' nummers ' + (vastP + 1)) + (k.groepen.some(function(g){ return g.tabel.length === 3; }) && k.groepen.some(function(g){ return g.tabel.length > 3; }) ? ' (in een poule van vier tellen bij die vergelijking de uitslagen tegen de nummer 4 niet mee, zodat iedereen evenveel wedstrijden heeft)' : '') : '');
    var plekTekens = ''; for (var pi = 1; pi <= vastP; pi++) plekTekens += '<span class="cb-pl-nr cb-pl-nrdoor">' + pi + '</span>'; if (restP) plekTekens += '<span class="cb-pl-nr cb-pl-nrkans">' + (vastP + 1) + '</span>';
    var status = k.klaar ? (k.winnaar ? (k.winnaar.jij ? 'Jij hebt de Kerstbeker gewonnen!' : K.esc(k.winnaar.naam) + ' heeft de Kerstbeker gewonnen.') : 'De Kerstbeker is klaar.') + K.podium(k) :
      (k.volgende ? 'Volgende ronde ' + K.tijdTekst(k.volgende) + '.' : '');
    return '<div class="cb-kaart cb-kerst"><div class="cb-rij"><h2>' + K.bekerIcoon(22, '#F26749') + ' Kerstbeker ' + (k.nr > 1 ? k.nr : '') + '</h2>' + (k.loting && k.loting.length ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLoting">Bekijk de loting</button><a class="cb-lot-bordlink cb-bordlink" href="clubbaas.html?bord=1&amp;loting=1" target="_blank" rel="noopener" title="De loting met de klas op het digibord">Loting op het digibord</a>' : '<span class="cb-klein">di, do en za om 12.00 in de kerstvakantie</span>') + '</div>' +
      '<p class="cb-bk-status">' + status + '</p>' +
      (k.groepen.some(function(g){ return g.tabel.some(function(r){ return r.door; }); }) ? '<p class="cb-pl-uitleg"><i class="cb-pl-door">' + (k.pouleKlaar ? 'door' : 'gaat door') + '</i> ' + (k.pouleKlaar ? 'Deze ' + k.q + ' clubs zijn door naar de knock-out: ' + wieDoor + '.' : 'Door gaan ' + wieDoor + '. Deze ' + k.q + ' clubs staan er nu voor.') + '</p>' : nogNiet ? '<p class="cb-pl-uitleg">' + plekTekens + ' Door naar de knock-out gaan ' + wieDoor + '. Er is nog niet gespeeld.</p>' : '') +
      (k.vspOpen ? '<p class="cb-pl-vspkop"><b>Voorspel de poules.</b> Kies bij elke poule wie eerste en wie tweede wordt. Per poule die helemaal klopt krijg je ' + K.R.kerstPoule + ' munten. Wijzigen kan tot ' + K.tijdTekst(k.vspTot) + '. <span id="cbVspTel">' + vspTel(k) + '</span></p>' : '') +
      (koEerst ? koHtml + poulesHtml : poulesHtml + koHtml) +
      '<p class="cb-klein">In de kerstvakantie ligt de competitie stil. Alle clubs zijn ingeloot in poules van vier, naar sterkte verdeeld. Elke club speelt drie poulewedstrijden; daarna gaan ' + wieDoor + ' door naar de knock-out. Winst in de poule is 3 punten, gelijk 1. De winnaar krijgt ' + K.R.kerstWinst + ' munten en de Kerstbeker in de prijzenkast. De verliezers van de halve finale spelen op de dag van de finale de troostfinale om de derde plek. Nummer twee krijgt ' + K.R.kerstZilver + ' munten, nummer drie ' + K.R.kerstBrons + '; allebei krijgen ze een prijs in de prijzenkast.</p></div>';
  }
  /* de play-offs na het seizoen: per wedstrijd de twee clubs, thuis bij de club van de hogere divisie */
  function playoffHtml(p){
    var lijst = p.weds.map(function(w){
      var x = { s: w.s, p: w.p, door: w.winnaar, dag: p.dag, m: w.m }, inhoud = bekerClub(w.a, 'a', x) + bekerClub(w.b, 'b', x);
      return '<div class="cb-po-wed"><p class="cb-po-om">Om een plek in de ' + K.esc(K.C.divNaam(w.boven)) + '</p>' + (p.klaar && p.dag && w.s ? '<button type="button" class="cb-bk-wed" data-kijk="' + K.esc(p.dag) + '|0|' + w.m + '">' + inhoud + '</button>' : '<div class="cb-bk-wed komt">' + inhoud + '</div>') + '</div>';
    }).join('');
    return '<div class="cb-kaart cb-super cb-po"><div class="cb-rij"><h2>Play-offs</h2><span class="cb-klein">' + (p.klaar ? 'gespeeld' : K.tijdTekst(p.t)) + '</span></div><div class="cb-po-lijst">' + lijst + '</div>' +
      '<details class="cb-meer"><summary>Hoe werken de play-offs?</summary><p class="cb-klein">Na het seizoen spelen de nummers 3 en 4 van onderen tegen de nummers 3 en 4 van de divisie eronder: de betere van boven tegen de mindere van onder. Er is een wedstrijd, thuis bij de club uit de hogere divisie. Bij gelijkspel volgen strafschoppen. Wie wint, speelt volgend seizoen in de hogere divisie. Daarna begint het nieuwe seizoen.</p></details></div>';
  }
  function superHtml(s){
    var w = { s: s.s, p: s.p, door: s.winnaar, dag: s.dag, m: 0 }, inhoud = bekerClub(s.a, 'a', w) + bekerClub(s.b, 'b', w);
    return '<div class="cb-kaart cb-super"><div class="cb-rij"><h2>' + K.bekerIcoon(22, '#83A5F2') + ' Supercup</h2><span class="cb-klein">' + (s.klaar ? 'gespeeld' : K.tijdTekst(s.t)) + '</span></div>' +
      '<div class="cb-bk-lijst" style="max-width:360px">' + (s.klaar && s.dag ? '<button type="button" class="cb-bk-wed" data-kijk="' + K.esc(s.dag) + '|0|0">' + inhoud + '</button>' : '<div class="cb-bk-wed komt">' + inhoud + '</div>') + '</div>' +
      '<p class="cb-klein">Aan het begin van het seizoen speelt de kampioen van de ' + K.C.divNaam(1) + ' tegen de winnaar van de Klassenbeker' + (s.reden === 'tweede' ? ' (die was ook kampioen, dus speelt de nummer twee)' : '') + '. De winnaar krijgt ' + K.R.superWinst + ' munten en de Supercup in de prijzenkast.</p></div>';
  }
  /* een bekerwedstrijd als blokje: gespeeld (klik om terug te kijken), nog te spelen of vrij */
  function bekerWed(w, volgende){
    if (!w.b) return '<div class="cb-bk-wed vrij">' + bekerClub(w.a, 'a', w).replace('<span class="cb-bk-score"></span>', '<span class="cb-bk-score"><small>vrij, door</small></span>') + '</div>';
    var kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w, 'door') + bekerClub(w.b, 'b', w, 'door');
    return kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + K.esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: ' + K.esc((w.a || {}).naam) + ' tegen ' + K.esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + (w.p ? ', strafschoppen ' + w.p[0] + '-' + w.p[1] : '') + '">' + inhoud + '</button>' :
      '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + K.tijdTekst(volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">door zonder te spelen</span>' : '') + '</div>';
  }
  /* bij heel veel clubs heten de eerste rondes allemaal "eerste ronde": nummer ze voor op het scherm */
  function rondeNamen(b){
    var n = 0, tel = ['eerste', 'tweede', 'derde', 'vierde', 'vijfde'];
    return b.rondes.map(function(r){ return r.naam; }).concat((b.nog || []).map(function(x){ return typeof x === 'string' ? x : x.naam; })).map(function(x){ return x === 'eerste ronde' ? (tel[n++] || 'volgende') + ' ronde' : x; });
  }
  function mijnWed(w){ return (w.a && w.a.jij) || (w.b && w.b.jij); }
  /* jouw weg door de Klassenbeker: per ronde tegen wie en hoe het afliep */
  function bekerWeg(b){
    var stappen = [], namen = rondeNamen(b);
    b.rondes.forEach(function(r, k){
      var w = r.wedstrijden.filter(mijnWed)[0]; if (!w) return;
      var ikA = w.a && w.a.jij, tegen = ikA ? w.b : w.a, s = w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door = w.door ? w.door === (ikA ? 'a' : 'b') : null;
      stappen.push('<li class="' + (door === true ? 'door' : door === false ? 'eruit' : 'komt') + '"><span>' + K.esc(namen[k]) + '</span><b>' + (tegen ? K.esc(tegen.naam) : 'vrij') + '</b><em>' + (s ? s[0] + '-' + s[1] + (w.p ? ' ns' : '') : !w.b ? 'door' : door === null ? K.dagKort(b.volgende) : door ? 'door' : 'eruit') + '</em></li>');
    });
    if (!stappen.length) return '';
    var uit = b.ik && b.ik.uit;
    if (!uit && !b.klaar) namen.slice(b.rondes.length).forEach(function(n){ stappen.push('<li class="later"><span>' + K.esc(n) + '</span><b>?</b><em></em></li>'); });
    return '<ol class="cb-bk-weg" aria-label="Jouw weg door de beker">' + stappen.join('') + '</ol>';
  }
  function klassenHtml(b){
    if (!b) return '<div class="cb-kaart" style="max-width:640px"><h2>' + K.bekerIcoon(22) + ' Klassenbeker</h2><p class="cb-klein">De Klassenbeker begint zodra er minstens twee clubs zijn. Alle clubs uit alle divisies spelen tegen elkaar, elke vrijdag om 12.00 een ronde. Wie verliest, ligt eruit.</p></div>';
    /* standaard: de ronde die nu speelt (of als laatste speelde) */
    var nu2 = b.rondes.findIndex(function(r){ return r.wedstrijden.some(function(w){ return w.b && !w.door; }); });
    if (nu2 < 0) nu2 = b.rondes.length - 1;
    var i = K.bekerRonde >= 0 && K.bekerRonde < b.rondes.length ? K.bekerRonde : nu2, r = b.rondes[i];
    var namen = rondeNamen(b), tabsR = b.rondes.length > 1 ? '<div class="cb-binnentabs" role="tablist" aria-label="Ronde">' + b.rondes.map(function(x, k){ return '<button type="button" role="tab" data-bkronde="' + k + '" aria-selected="' + (k === i) + '">' + K.esc(namen[k].charAt(0).toUpperCase() + namen[k].slice(1)) + '</button>'; }).join('') + '</div>' : '<h3 class="cb-bk-rondekop">' + K.esc(namen[i].charAt(0).toUpperCase() + namen[i].slice(1)) + '</h3>';
    /* (r4) ligt je club eruit: volg je klasgenoten, die uit je eigen divisie eerst */
    var bkUit = !!(b.ik && b.ik.uit), mijnDiv = K.club.div, eigenDiv = function(w){ return (w.a && w.a.div === mijnDiv) || (w.b && w.b.div === mijnDiv) ? 1 : 0; };
    var klasgen = bkUit && r && !b.klaar ? r.wedstrijden.reduce(function(l, w){ ['a', 'b'].forEach(function(z){ var c = w[z]; if (c && c.div === mijnDiv && !c.jij && (!w.door || w.door === z) && l.indexOf(c.naam) < 0) l.push(c.naam); }); return l; }, []) : [];
    var volgHtml = bkUit && r && !b.klaar ? '<p class="cb-bk-volg"><b>Volg je klasgenoten.</b> ' + (klasgen.length ? 'Uit jouw divisie ' + (klasgen.length === 1 ? 'doet nog mee: ' : 'doen nog mee: ') + K.esc(klasgen.slice(0, 8).join(', ')) + (klasgen.length > 8 ? ' en nog ' + (klasgen.length - 8) : '') + '.' + (r.wedstrijden.length > 8 ? ' Hun wedstrijden staan vooraan.' : '') : 'Uit jouw divisie doet in deze ronde niemand meer mee.') + '</p>' : '';
    var inhoud;
    if (!r) inhoud = '';
    else if (r.wedstrijden.length <= 8) inhoud = '<div class="cb-bk-schema">' + koKolommen(b.rondes.slice(i), b.nog, b.volgende, b.troost, true) + '</div>';
    else {
      var vrij = r.wedstrijden.filter(function(w){ return !w.b; }), weds = r.wedstrijden.filter(function(w){ return w.b; }).sort(function(a, c){ return !!mijnWed(c) - !!mijnWed(a) || (bkUit ? eigenDiv(c) - eigenDiv(a) : 0); });
      var toon = K.bekerAlles ? weds : weds.slice(0, 12);
      inhoud = '<p class="cb-klein" style="margin:0">' + weds.length + ' wedstrijden' + (vrij.length ? ', en ' + vrij.length + (vrij.length === 1 ? ' club is vrij en gaat' : ' clubs zijn vrij en gaan') + ' zo door' : '') + '. ' + (weds.some(mijnWed) ? 'Die van jou staat vooraan. ' : '') + 'Vanaf de kwartfinale zie je hier het schema tot de finale.</p>' +
        '<div class="cb-bk-raster">' + toon.map(function(w){ return bekerWed(w, b.volgende); }).join('') + '</div>' +
        (weds.length > 12 ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbBekerAlles" style="align-self:flex-start">' + (K.bekerAlles ? 'Minder wedstrijden tonen' : 'Alle ' + weds.length + ' wedstrijden tonen') + '</button>' : '') +
        (vrij.length ? '<details class="cb-meer"><summary>Wie is er vrij?</summary><p class="cb-klein">' + vrij.map(function(w){ return K.esc((w.a || {}).naam || ''); }).join(', ') + '</p></details>' : '');
    }
    return '<div class="cb-kaart"><div class="cb-rij"><h2>' + K.bekerIcoon(22) + ' Klassenbeker ' + b.nr + '</h2><span class="cb-klein">' + bekerTijd() + '</span></div>' +
      '<p class="cb-bk-status">' + K.bekerStatus(b) + '</p>' + bekerWeg(b) +
      '<a class="cb-live cb-bk-live cb-bordlink" href="clubbaas.html?bord=1" target="_blank" rel="noopener" title="Kijk de bekerwedstrijd met de klas op het digibord">Bekerwedstrijd op het digibord</a>' +
      tabsR + volgHtml + inhoud +
      '<details class="cb-meer"><summary>Hoe werkt de Klassenbeker?</summary><p class="cb-klein">Alle clubs uit alle divisies doen mee. Wie verliest, ligt eruit; bij een gelijkspel volgen strafschoppen. Elke bekerwedstrijd levert munten op, meer naarmate je verder komt, en de winnaar krijgt er ' + K.R.bekerWinst + ' bij en een beker in het clubhuis. De verliezers van de halve finale spelen tegelijk met de finale de troostfinale om de derde plek. Nummer twee krijgt er ' + K.R.bekerZilver + ' munten bij, nummer drie ' + K.R.bekerBrons + ', en allebei een prijs in de prijzenkast. Bekerwedstrijden maken je spelers moe, net als een competitiewedstrijd. Klik een uitslag om hem terug te kijken.</p></details></div>';
  }
  function tekenBeker(){
    var l = K.liga || {}, b = l.beker, sp = K.spoiler('beker');
    /* de Lentebeker houdt zelf dicht wat je nog niet zag */
    if (sp && !(sp.lente && window.CBLENTE)){ K.$('cb-beker').innerHTML = '<div style="max-width:640px">' + muur(sp, 'Het bekerschema') + '</div>'; return; }
    if (l.kerst && l.kerst.loting && l.kerst.loting.length && !l.kerst.ko.length){ var gezienLot = null; try { gezienLot = localStorage.getItem('cb-loting-' + l.kerst.v); } catch (e){} if (!gezienLot) setTimeout(function(){ if (K.scherm === 'beker') startLoting(l.kerst); }, 400); }
    /* welke bekers er zijn; de lopende Kerstbeker of Lentebeker gaat voor */
    var soorten = [], le = window.CBLENTE && (l.lente || (K.C.lenteAan(K.nu()) && K.C.lenteT('loting') > K.nu()));
    if (le) soorten.push(['lente', 'Lentebeker']);
    if (l.kerst && !l.kerst.klaar) soorten.push(['kerst', 'Kerstbeker']);
    soorten.push(['klassen', 'Klassenbeker']);
    if ((l.kerst && l.kerst.klaar) || (!l.kerst && K.kerstStraks())) soorten.push(['kerst', 'Kerstbeker']);
    if (l.supercup) soorten.push(['super', 'Supercup']);
    if (l.playoff) soorten.push(['playoff', 'Play-offs']);
    if (!soorten.some(function(x){ return x[0] === K.bekerSoort; })) K.bekerSoort = soorten[0][0];
    var inhoud = K.bekerSoort === 'lente' ? CBLENTE.beker() : K.bekerSoort === 'kerst' ? (l.kerst ? kerstHtml(l.kerst) : kerstAankondiging()) : K.bekerSoort === 'super' ? superHtml(l.supercup) : K.bekerSoort === 'playoff' ? playoffHtml(l.playoff) : klassenHtml(b);
    K.$('cb-beker').innerHTML = (soorten.length > 1 ? '<div class="cb-rij cb-standkop"><h2 class="sronly">Bekers</h2><div class="cb-binnentabs cb-bksoorten" role="tablist" aria-label="Welke beker">' + soorten.map(function(x){ return '<button type="button" role="tab" data-bksoort="' + x[0] + '" aria-selected="' + (x[0] === K.bekerSoort) + '">' + x[1] + '</button>'; }).join('') + '</div></div>' : '') + inhoud;
  }
  /* de divisie als klein keuzemenu in de kop; zonder tweede divisie gewoon de naam */
  function divKeuze(soort){
    var n = (K.liga && K.liga.divisies) || 1, eigen = (K.liga && K.liga.div) || 1, nu2 = K.ligaNu().div || eigen, k = '';
    if (n < 2) return K.C.divNaam(nu2);
    for (var d = 1; d <= n; d++) k += '<button type="button" role="option" class="cb-divopt" data-kijkdiv="' + d + '" aria-selected="' + (d === nu2) + '"><span>' + K.C.divNaam(d) + '</span>' + (d === eigen ? '<small>jij</small>' : '') + '</button>';
    return '<span class="cb-divmenu cb-divmenu-' + soort + '"><button type="button" class="cb-divsel" data-divopen aria-haspopup="listbox" aria-expanded="false" aria-label="' + K.C.divNaam(nu2) + ', kies een divisie om mee te kijken">' + K.C.divNaam(nu2) + '</button>' +
      '<span class="cb-divlijst' + (n > 6 ? ' veel' : '') + '" role="listbox" aria-label="Divisies" hidden>' + k + '</span></span>';
  }
  /* (r3) de kop van de stand: in de h2 alleen de divisie (de knop), de lijst ernaast */
  function divKop(){
    var n = (K.liga && K.liga.divisies) || 1, eigen = (K.liga && K.liga.div) || 1, nu2 = K.ligaNu().div || eigen;
    if (n < 2) return '<h2>' + K.C.divNaam(nu2) + '</h2>';
    var m = divKeuze('stand'), i = m.indexOf('<span class="cb-divlijst');
    return '<div class="cb-divmenu cb-divmenu-stand cb-divkop"><h2>' + m.slice(m.indexOf('<button'), i) + '</h2>' + m.slice(i, -7) + '</div>';
  }
  function toeschouwer(l){
    return l.kijk ? '<p class="cb-toeschouwer">Je kijkt mee als toeschouwer. <button type="button" class="cb-link" data-kijkdiv="' + ((K.liga && K.liga.div) || 1) + '">Terug naar jouw divisie</button></p>' : '';
  }
  function tekenStand(){
    var l = K.ligaNu(), kijk = !!l.kijk, st = l.clubs || [], sp = K.spoiler('competitie');
    if (sp){ K.$('cb-stand').innerHTML = '<div style="max-width:640px">' + muur(sp, 'De stand') + '</div>'; return; }
    var echt = st.filter(function(x){ return !x.bot; });
    /* (2.0) worden de divisies na dit seizoen kleiner (l.krimp), dan gaan er meer clubs omlaag en zijn er geen play-offs */
    var kr = l.krimp, degN = l.div < l.divisies ? K.R.promotie : 0, neerN = kr ? kr.omlaag : degN, poN = kr ? 0 : K.R.playoff;
    var tabel = '<table class="cb-tabel"><thead><tr><th>Plek</th><th>Club</th><th class="r" title="gespeeld">Gs</th><th class="r cb-wgv" title="gewonnen">W</th><th class="r cb-wgv" title="gelijk">G</th><th class="r cb-wgv" title="verloren">V</th><th class="r" title="doelpunten voor en tegen"><span class="cb-lang">Doelsaldo</span><span class="cb-kort">Goals</span></th><th class="r"><span class="cb-lang">Punten</span><span class="cb-kort">Ptn</span></th></tr></thead><tbody>' + st.map(function(x, i){
      var er = x.bot ? -1 : echt.indexOf(x), ne = echt.length;
      var zone = er < 0 ? '' : er === 0 && (l.div || 1) === 1 ? ' kampioen' : er < K.R.promotie && l.div > 1 ? ' op' : er >= ne - degN ? ' neer' : er >= ne - neerN ? ' po' :
        poN && ((er < K.R.promotie + poN && l.div > 1) || (er >= ne - K.R.promotie - poN && l.div < l.divisies)) ? ' po' : '';
      return '<tr class="' + (x.jij ? 'mijn' : '') + zone + '"><td>' + (i + 1) + '</td><td>' + K.C.metSterren(K.C.clubLogo(x, 18), x.jij ? K.C.sterVoor(K.club) : K.C.sterVan(x), 18, x.k2) + (x.bot ? '' : '<i class="cb-status ' + (x.jij ? 'online' : K.esc(x.status || 'weg')) + '"' + (x.jij ? '' : ' data-stn="' + K.esc(x.naam) + '"') + ' title="' + (x.jij || x.status === 'online' ? 'nu online' : x.status === 'recent' ? 'het afgelopen uur online' : 'langer dan een uur weg') + '"></i>') + K.esc(x.naam) + (x.bot ? ' <small class="cb-klein">(vult aan)</small>' : '') + (K.club.rivaal && !x.bot && x.naam === K.club.rivaal.naam ? ' <b class="cb-derbyteken">rivaal</b>' : '') + '</td><td class="r">' + (x.w + x.g + x.v) + '</td><td class="r cb-wgv">' + x.w + '</td><td class="r cb-wgv">' + x.g + '</td><td class="r cb-wgv">' + x.v + '</td><td class="r">' + x.dv + '-' + x.dt + '</td><td class="r"><b>' + x.p + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    /* de legenda: wat de gekleurde streep voor de plek betekent */
    var leg = [];
    if ((l.div || 1) === 1) leg.push(['kampioen', 'Kampioen: speelt de Supercup en krijgt een prijs in de prijzenkast']);
    if (l.div > 1) leg.push(['op', 'De beste ' + K.R.promotie + ' gaan naar de ' + K.C.divNaam(l.div - 1)]);
    if (kr && neerN > degN) leg.push(['po', (neerN - degN === 1 ? 'De nummer ' + (echt.length - degN) + ' schuift' : 'De nummers ' + (echt.length - neerN + 1) + ' tot en met ' + (echt.length - degN) + ' schuiven') + ' door naar de ' + K.C.divNaam(l.div + 1) + ', want vanaf volgend seizoen heeft een divisie hoogstens ' + kr.max + ' clubs. Dat is geen straf: elke club die doorschuift, krijgt ' + kr.munten + ' munten. Play-offs zijn er dit seizoen niet.']);
    if (l.div < l.divisies) leg.push(['neer', 'De laatste ' + K.R.promotie + ' gaan naar de ' + K.C.divNaam(l.div + 1)]);
    if (poN && l.div > 1) leg.push(['po', 'De nummers 3 en 4 spelen play-offs tegen de nummers 3 en 4 van onderen uit de ' + K.C.divNaam(l.div - 1)]);
    if (poN && l.div < l.divisies) leg.push(['po', 'De nummers 3 en 4 van onderen spelen play-offs tegen de nummers 3 en 4 van de ' + K.C.divNaam(l.div + 1)]);
    if ((l.divisies || 1) <= 1) leg.push(['geen', 'Er is nu een divisie, dus niemand promoveert of degradeert. Bij meer dan ' + K.C.maxDivisie((K.liga || {}).seizoen) + ' clubs komt er een tweede divisie bij.']);
    tabel += '<p class="cb-statusuitleg"><span><i class="cb-status online"></i>nu online</span><span><i class="cb-status recent"></i>het afgelopen uur online</span><span><i class="cb-status weg"></i>langer dan een uur weg</span></p>';
    tabel += '<ul class="cb-legenda">' + leg.map(function(x){ return '<li><i class="' + x[0] + '"></i>' + x[1] + '</li>'; }).join('') + '</ul>';
    var leegUit = '<p class="cb-klein">Er zijn nog geen uitslagen in dit seizoen.' + (l.volgende ? ' De volgende speelronde is ' + K.dagKort(l.volgende) + '.' : '') + '</p>' + (kijk ? '' : '<button type="button" class="cb-link" data-standtab="programma">Bekijk je agenda</button>');
    var vorigSz = (K.club.geschiedenis || []).filter(function(x){ return x.seizoen === (l.seizoen || 1) - 1 && !x.test; })[0];
    var laatste = l.laatste && !(l.laatste.wedstrijden || []).length ? leegUit : l.laatste ? '<ul class="cb-uitslagen">' + l.laatste.wedstrijden.map(function(a){ return '<li><button type="button" data-kijk="' + K.esc(l.laatste.dag) + '|' + l.laatste.div + '|' + a.m + '"><span>' + K.esc(a.t) + '</span><b>' + a.s[0] + ' - ' + a.s[1] + '</b><span>' + K.esc(a.u) + '</span></button></li>'; }).join('') + '</ul><p class="cb-klein">Klik een wedstrijd om hem terug te kijken.</p>' : '<p class="cb-klein">Na de eerste speelronde zie je hier de uitslagen.</p>';
    var tabsS = [['stand', 'Tabel', 'Tabel']].concat(kijk ? [] : [['programma', 'Agenda', 'Agenda']], [['uitslagen', 'Uitslagen en nieuws', 'Uitslagen'], ['seizoen', 'Seizoen en topscorers', 'Seizoen']]);
    if (!tabsS.some(function(x){ return x[0] === K.standTab; })) K.standTab = 'stand';
    var erS = kijk ? null : K.eigenRondes(l);
    var kop = '<div class="cb-rij cb-standkop"><div class="cb-standtitel">' + divKop() + '<p class="cb-standsub">Seizoen ' + (l.seizoen || 1) + (erS ? ', jouw club: ' + erS.gesp + ' van ' + erS.tot + ' gespeeld' : ', na ' + (l.ronde || 0) + ' van ' + K.rondes() + ' speelrondes') + '</p></div>' +
      '<div class="cb-binnentabs" role="tablist" aria-label="Onderdeel van de stand">' + tabsS.map(function(x){ return '<button type="button" role="tab" data-standtab="' + x[0] + '" aria-selected="' + (K.standTab === x[0]) + '"' + (x[1] !== x[2] ? ' aria-label="' + x[1] + '"' : '') + '>' + (x[1] !== x[2] ? '<span class="cb-lang">' + x[1] + '</span><span class="cb-kort">' + x[2] + '</span>' : x[1]) + '</button>'; }).join('') + '</div></div>' + toeschouwer(l);
    var live = '<a class="cb-live cb-bordlink" href="clubbaas.html?bord=1' + (kijk ? '&amp;div=' + l.div : '') + '" target="_blank" rel="noopener" title="Clubbaas live: de wedstrijd van de ronde met de klas op het digibord">Wedstrijd van de ronde op het digibord</a>';
    var inhoud = K.standTab === 'uitslagen' ? '<div class="cb-kol"><div class="cb-kaart"><h2>Uitslagen van de laatste ronde</h2>' + laatste + '</div>' + live + '</div><div class="cb-kol">' + nieuwsKaart(l) + '</div>' :
      K.standTab === 'seizoen' ? '<div class="cb-kol">' + (verloopKaart(l) || '<div class="cb-kaart"><p class="cb-klein" style="margin:0">Na de eerste speelronde zie je hier hoe het seizoen loopt.</p>' + (vorigSz && !kijk ? '<button type="button" class="cb-link" data-szov="' + vorigSz.seizoen + '">Bekijk hoe seizoen ' + vorigSz.seizoen + ' afliep</button>' : '') + '</div>') + '</div><div class="cb-kol">' + topscorersKaart(l) + '</div>' :
      K.standTab === 'programma' ? '<div class="cb-kol">' + mijnProgramma(l) + '</div><div class="cb-kol">' + jaarStrook(l) + K.oefenKaart() + '</div>' :
      '<div class="cb-kol"><div class="cb-kaart">' + tabel +
        '<details class="cb-meer"><summary>Hoe werkt de competitie?</summary><p class="cb-klein">Een divisie heeft 8 tot ' + K.C.maxDivisie((K.liga || {}).seizoen) + ' clubs. Clubs met "vult aan" zijn computerclubs, zodat er altijd minstens acht spelen. Bij een oneven aantal is elke ronde een club vrij; die speelt vriendschappelijk. Winst is 3 punten, gelijk 1. De beste ' + K.R.promotie + ' gaan na het seizoen een divisie omhoog, de laatste ' + K.R.promotie + ' een omlaag. ' + (kr ? 'Dit seizoen gaan er meer clubs omlaag, omdat de divisies kleiner worden. Zo passen er vier competities in een schooljaar.' : 'De nummers 3 en 4 van onderen spelen daarna play-offs tegen de nummers 3 en 4 van de divisie eronder.') + ' Computerclubs tellen hierbij niet mee.</p></details></div></div>' +
        '<div class="cb-kol">' + spanningKaart(l) + (K.club.plaats !== undefined ? '<div class="cb-kaart"><h3>Clubs op de kaart</h3><img src="beeld/clubbaas-kaartje.webp" alt="" width="640" height="320" loading="lazy" style="width:100%;height:120px;object-fit:cover;border-radius:12px"><p class="cb-klein">Rijd met je bus langs alle stadions.</p><button type="button" class="cb-knop cb-rand cb-smal" data-landkaart="kijk">Open de kaart</button></div>' : '') + (l.playoff && !l.playoff.klaar && !kijk ? playoffHtml(l.playoff) : '') + (kijk ? '' : kampKaart(l) + voorspelKaart(l)) + (l.indeling && !kijk ? '<button type="button" class="cb-live cb-showlink" data-chopen="indeling">Bekijk de nieuwe indeling als show</button>' : live) + '</div>';
    var vspOpen = K.standTab === 'stand' && !kijk && l.voorspel && l.voorspel.wedstrijden.length && l.voorspel.wedstrijden.some(function(w){ return !w.k; });
    K.$('cb-stand').innerHTML = kop + '<div class="cb-standscherm' + (vspOpen ? ' cb-vspopen' : '') + '">' + inhoud + '</div>';
  }
  /* ---------- de krant: artikelen na elke speelronde en bekerronde ---------- */
  var DAGLANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function krantDatum(t){ var d = new Date(t); return DAGLANG[d.getDay()] + ' ' + d.getDate() + ' ' + K.MAAND[d.getMonth()] + ' ' + d.getFullYear(); }
  /* ---------- beeld in de krant: getekende persfoto's, het doelpunt als filmpje, het scorebord en de beker ---------- */
  var krantNr = 0;
  function krantKleur(a, k){ var c = a.clubs && a.clubs[k]; return c ? [c.k1 || '#204ECF', c.k2 || '#FBF6F1'] : ['#D4A93A', '#FBF6F1']; }
  function gezichtSvg(naam, x, y, r, ring, stemming){
    return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + (r + r * 0.12) + '" fill="' + ring + '"/><circle r="' + r + '" fill="#FBF6F1"/>' +
      '<g transform="scale(' + (r / 50).toFixed(3) + ')">' + (window.AVATAR && AVATAR.inhoud ? AVATAR.inhoud(naam, '', stemming || '') : '') + '</g></g>';
  }
  /* de persfoto: avond in het stadion, de tribune in clubkleuren, flitsers, en de held die juicht */
  function persFoto(a){
    var f = a.foto || (a.soort === 'svw' ? { naam: String(a.kop || '').replace(/ is de speler van de week$/, ''), svw: true } : null);
    if (!f || !f.naam) return '';
    var id = 'krf' + (++krantNr), kl = f.svw ? ['#D4A93A', '#14224C'] : krantKleur(a, f.k || 0), r = K.C.rng(K.C.hash('foto:' + f.naam + ':' + (a.id || a.t))), x, y, rij, g = '';
    /* de tribune: rijen supporters als stipjes, achteraan donkerder */
    for (rij = 0; rij < 6; rij++){
      y = 22 + rij * 15;
      for (x = 6 + (rij % 2) * 5; x < 320; x += 10){
        var c = r() < 0.5 ? kl[0] : r() < 0.7 ? kl[1] : '#83A5F2';
        g += '<circle cx="' + (x + r() * 3).toFixed(1) + '" cy="' + (y + r() * 3).toFixed(1) + '" r="' + (3.6 + rij * 0.35).toFixed(1) + '" fill="' + c + '" opacity="' + (0.3 + rij * 0.1).toFixed(2) + '"/>';
      }
    }
    var flits = ''; for (var i = 0; i < 7; i++){ x = 12 + r() * 296; y = 20 + r() * 70; var m = 2 + r() * 3; flits += '<path d="M' + x.toFixed(1) + ' ' + (y - m * 2).toFixed(1) + 'L' + (x + m * 0.4).toFixed(1) + ' ' + y.toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y + m * 2).toFixed(1) + 'L' + (x - m * 0.4).toFixed(1) + ' ' + y.toFixed(1) + 'ZM' + (x - m * 2).toFixed(1) + ' ' + y.toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y - m * 0.4).toFixed(1) + 'L' + (x + m * 2).toFixed(1) + ' ' + y.toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y + m * 0.4).toFixed(1) + 'Z" fill="#FBF6F1"/>'; }
    var snip = ''; for (i = 0; i < 30; i++){ x = 40 + r() * 240; y = 8 + r() * 150; snip += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (3 + r() * 3).toFixed(1) + '" height="' + (1.6 + r() * 1.4).toFixed(1) + '" rx=".6" fill="' + [kl[0], kl[1], '#EA9836', '#FBF6F1'][i % 4] + '" transform="rotate(' + Math.round(r() * 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }
    var banen = ''; for (i = 0; i < 8; i++) banen += '<rect x="' + (i * 40) + '" y="150" width="40" height="50" fill="' + (i % 2 ? '#1E4BC9' : '#2353D6') + '"/>';
    var svg = '<svg viewBox="0 0 320 200" role="img" aria-label="' + K.esc(f.bij || f.naam) + '">' +
      '<defs><linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1029"/><stop offset="1" stop-color="#14224C"/></linearGradient>' +
      '<radialGradient id="' + id + 'g" cx="50%" cy="56%" r="45%"><stop offset="0" stop-color="#FBF6F1" stop-opacity=".34"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'm" cx="0" cy="0" r="1"><stop offset="0" stop-color="#FBF6F1" stop-opacity=".55"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="320" height="200" fill="url(#' + id + 'l)"/>' + g + flits + banen +
      '<rect y="146" width="320" height="5" fill="' + kl[0] + '"/>' +
      '<ellipse cx="18" cy="6" rx="80" ry="60" fill="url(#' + id + 'm)"/><ellipse cx="302" cy="6" rx="80" ry="60" fill="url(#' + id + 'm)"/>' +
      '<rect width="320" height="200" fill="url(#' + id + 'g)"/>' + snip +
      gezichtSvg(f.naam, 160, 112, 50, kl[0], 'blij') +
      (f.svw ? '<path d="M160 44l5.3 10.7 11.8 1.7-8.5 8.3 2 11.7-10.6-5.6-10.6 5.6 2-11.7-8.5-8.3 11.8-1.7z" fill="#D4A93A" stroke="#14224C" stroke-width="1.5"/>' : '') +
      '</svg>';
    return '<figure class="kr-foto">' + svg + '<figcaption>' + K.esc(f.bij || f.naam) + ' <i>Foto: Clubbaas Courant</i></figcaption></figure>';
  }
  /* het filmpje: het beslissende doelpunt op het veld, de bal volgt de echte weg uit de wedstrijd */
  /* o (Jouw seizoen): { duur, keer: een keer spelen, label, balk(): de scorebalk, gz(naam, maat): een gezichtje in tenue } */
  function doelFilm(a, vast, o){
    var f = a.film; if (!f || !f.pad || f.pad.length < 2) return '';
    var kl = krantKleur(a, f.k), stil = vast || K.rustig(), D = (o && o.duur) || '5.2s', H = o && o.keer ? 'fill="freeze"' : 'repeatCount="indefinite"';
    var p = f.pad.map(function(q){ return [(q[0] * 1.05).toFixed(1), (q[1] * 0.68).toFixed(1)]; });
    var d = 'M' + p.map(function(q){ return q.join(' '); }).join('L'), eind = p[p.length - 1], schot = p[p.length - 2];
    var anim = function(attr, waarden, tijden){ return stil ? '' : '<animate attributeName="' + attr + '" values="' + waarden + '" keyTimes="' + tijden + '" dur="' + D + '" ' + H + '/>'; };
    var spoor = '<path d="' + d + '" fill="none" stroke="#FBF6F1" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round" opacity=".75" pathLength="1" stroke-dasharray="1"' + (stil ? '' : ' stroke-dashoffset="1"') + '>' + anim('stroke-dashoffset', '1;0;0', '0;.55;1') + '</path>';
    var stippen = p.slice(0, -1).map(function(q){ return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r=".8" fill="#FBF6F1" opacity=".8"/>'; }).join('');
    var wie = '', pt = p.map(function(q){ return [+q[0], +q[1]]; }), hoogst = Math.min.apply(null, pt.map(function(q){ return q[1]; })), laagst = Math.max.apply(null, pt.map(function(q){ return q[1]; }));
    /* de scorebalk staat boven, tenzij de bal daar langs gaat. Een gezichtje dat eronder zou vallen, komt onder de bal te staan */
    var balkOnder = !!o && hoogst < 9 && laagst < 59, rand = o && !balkOnder ? 10 : 1, naamY = 0;
    var kopY = function(q, naam){ return +q[1] - 6.5 - (o ? 5.2 : -99) - (naam ? 4.6 : 0) >= rand ? +q[1] - 6.5 : o ? +q[1] + 6.5 : +q[1] - 6.5; };
    var kopje = function(naam, q, blij, metNaam){
      var y = kopY(q, metNaam), x = +q[0]; if (metNaam) naamY = y < +q[1] ? y - 6.6 : y + 9.2;
      if (!o || !o.gz) return gezichtSvg(naam, x, y, 4.6, kl[0], blij);
      return '<circle cx="' + x + '" cy="' + y + '" r="5.15" fill="' + kl[0] + '"/><circle cx="' + x + '" cy="' + y + '" r="4.6" fill="#FBF6F1"/>' + o.gz(naam, 9.2).replace(/^<svg\b/, '<svg x="' + (x - 4.6).toFixed(1) + '" y="' + (y - 4.6).toFixed(1) + '"');
    };
    if (f.asNaam) wie += '<g' + (stil ? '' : ' opacity="0"') + '>' + kopje(f.asNaam, p[0], '') + anim('opacity', '0;1;1;0', '0;.06;.95;1') + '</g>';
    wie += '<g' + (stil ? '' : ' opacity="0"') + '>' + kopje(f.naam, schot, f.s === 'goal' ? 'blij' : '', !!o) +
      (o ? '<text class="kr-filmnaam" x="' + Math.max(1.4 * f.naam.length + 1, Math.min(104 - 1.4 * f.naam.length, +schot[0])).toFixed(1) + '" y="' + naamY.toFixed(1) + '" text-anchor="middle">' + K.esc(f.naam) + '</text>' : '') + anim('opacity', '0;0;1;1;0', '0;.3;.36;.95;1') + '</g>';
    var bal = stil ? '<circle cx="' + eind[0] + '" cy="' + eind[1] + '" r="1.25" fill="#FBF6F1" stroke="#0B1029" stroke-width=".35"/>' :
      '<circle r="1.25" fill="#FBF6F1" stroke="#0B1029" stroke-width=".35"><animateMotion path="' + d + '" keyPoints="0;1;1" keyTimes="0;.55;1" calcMode="linear" dur="' + D + '" ' + H + '/></circle>';
    var roep = f.s === 'goal' ? 'GOAL!' : 'GERED!';
    /* GOAL! komt op de hoogte waar de minste bal, gezichtjes en namen staan */
    var roepY = 20;
    if (o){
      var vol = function(y){ var n = 0, i, k, x, h; for (i = 1; i < pt.length; i++) for (k = 0; k <= 10; k++){ x = pt[i - 1][0] + (pt[i][0] - pt[i - 1][0]) * k / 10; h = pt[i - 1][1] + (pt[i][1] - pt[i - 1][1]) * k / 10; if (x > 27 && x < 78 && h > y - 10 && h < y + 3) n++; }
        [[p[0], f.asNaam ? 5 : 0, 8], [schot, 20, 22]].forEach(function(q){ var a = kopY(q[0], q[0] === schot); if (q[1] && +q[0][0] > 52 - 20 - q[2] && +q[0][0] < 52 + 20 + q[2] && a > y - 20 && a < y + 13) n += q[1]; }); return n; };
      roepY = [balkOnder ? 18 : 22, 38, balkOnder ? 54 : 55].map(function(y){ return [vol(y), y]; }).sort(function(a, b){ return a[0] - b[0]; })[0][1];
    }
    var tekst = '<text x="52.5" y="' + roepY + '" text-anchor="middle" font-size="10" font-weight="800" fill="#FBF6F1" stroke="' + (f.s === 'goal' ? kl[0] : '#14224C') + '" stroke-width="1.6" paint-order="stroke" letter-spacing=".5"' + (stil ? '' : ' opacity="0"') + '>' + roep + anim('opacity', '0;0;1;1;0', '0;.55;.6;.92;1') + '</text>';
    var wat = f.s === 'goal' ? (f.sh === 'pen' ? 'strafschop' : f.sh === 'vrij' ? 'vrije trap' : f.sh === 'hoek' ? 'na een hoekschop' : '') : 'redding';
    var onder = f.m + "' &middot; " + K.esc(f.naam) + (f.s === 'goal' ? ' (' + f.stand[0] + '-' + f.stand[1] + ')' : ' schiet, de keeper redt') + (f.asNaam && f.s === 'goal' ? ', pass van ' + K.esc(f.asNaam) : '') + (wat && f.s === 'goal' ? ', ' + wat : '');
    return '<figure class="kr-film"><div class="kr-filmvak' + (o ? balkOnder ? ' balkonder' : ' balkboven' : '') + '">' + K.veldLijnen(false) +
      '<svg class="kr-filmlaag" viewBox="0 0 105 68" aria-hidden="true">' + spoor + stippen + wie + bal + tekst + '</svg>' +
      '<span class="kr-filmlabel">' + (o && o.label ? o.label : vast ? 'Foto van de week' : f.s !== 'goal' ? 'De redding van de wedstrijd' : a.score && a.score[0] === a.score[1] ? 'Het laatste doelpunt' : 'Het beslissende doelpunt') + '</span>' + (o && o.balk ? o.balk() : '') + '</div>' +
      '<figcaption>' + onder + '</figcaption></figure>';
  }
  /* het scorebord bij het rondeoverzicht */
  function scoreBord(a){
    var b = a.bord; if (!b || !b.length) return '';
    var kort = function(t){ t = String(t || ''); return t.length > 15 ? t.slice(0, 14) + '.' : t; }, rij = 22, H = 46 + b.length * rij, g = '';
    b.forEach(function(w, i){
      var y = 52 + i * rij;
      g += '<text x="20" y="' + y + '" fill="#FBF6F1">' + K.esc(kort(w.t)) + '</text><text x="160" y="' + y + '" text-anchor="middle" fill="#EA9836" font-weight="700">' + w.s[0] + ' - ' + w.s[1] + '</text><text x="300" y="' + y + '" text-anchor="end" fill="#FBF6F1">' + K.esc(kort(w.u)) + '</text>';
    });
    return '<figure class="kr-foto kr-bord"><svg viewBox="0 0 320 ' + H + '" role="img" aria-label="Scorebord van speelronde ' + (a.ronde || '') + '">' +
      '<rect width="320" height="' + H + '" rx="10" fill="#0B1029"/><rect x="4" y="4" width="312" height="' + (H - 8) + '" rx="7" fill="none" stroke="#2A3766" stroke-width="2"/>' +
      '<text x="160" y="26" text-anchor="middle" fill="#EA9836" font-size="12" font-weight="700" letter-spacing="3">SPEELRONDE ' + (a.ronde || '') + '</text>' +
      '<g font-family="ui-monospace,Consolas,monospace" font-size="12.5">' + g + '</g></svg></figure>';
  }
  /* de beker: een glanzende trofee op een sokkel in het licht van een spot, met de naam van de winnaar of de ronde */
  /* de loting van de Kerstbeker: de poules als kaartjes, je eigen club gemarkeerd */
  function pouleBeeld(a){
    var mijn = K.club && K.club.naam;
    /* (v719) in de voorbeschouwing (a.alle) alle poules met de gemiddelde sterkte, een label en de kwaliteit per club */
    return '<div class="kr-poules"><span class="kr-poules-kop">' + (a.beker === 'Lentebeker' ? 'Lentebeker' : 'Kerstbeker') + ' &middot; ' + (a.alle ? 'de sterkte van de elftallen' : 'de poules' + (a.div ? ' met clubs uit de ' + K.C.divNaam(a.div) : '')) + '</span><div class="kr-poules-rij">' + (a.poules || []).map(function(g){
      return '<div class="kr-poule' + (g.clubs.some(function(c){ return c.naam === mijn; }) ? ' jouw' : '') + '"><b>Poule ' + K.esc(g.naam) + (g.gem ? ' <small>gem. ' + String(g.gem).replace('.', ',') + '</small>' : '') + '</b>' + (g.label ? '<em class="kr-poule-label">' + K.esc(g.label) + '</em>' : '') + '<ul>' + g.clubs.map(function(c){
        return '<li' + (c.naam === mijn ? ' class="jij"' : '') + '>' + (c.k1 ? K.C.clubLogo(c, 16) : '') + '<span>' + K.esc(c.naam) + '</span>' + (c.kw && a.alle ? '<i class="kr-poule-kw">' + c.kw + '</i>' : '') + '</li>';
      }).join('') + '</ul></div>';
    }).join('') + '</div></div>';
  }
  /* na de play-offs: wie er in de divisie bij komt en wie er vertrekt */
  /* de aanloop naar seizoen 2: de beelden en knoppen bij de drie artikelen */
  function hypeBeeld(a){
    if (a.soort === 'jeugdblik'){
      var r = K.club && K.club.jeugdBlik, l = [0, 1, 2, 3].map(function(i){ var q = r && K.C.ROLLEN[r[i]]; return '<li><span class="kr-schim">' + (window.AVATAR ? AVATAR.svg('Geheim talent ' + (i + 1), 76) : '') + '<i>?</i></span><b>' + (q ? K.esc(q[0]) : 'nog geheim') + '</b></li>'; }).join('');
      return '<figure class="kr-foto kr-schimmen"><ul aria-label="De vier talenten: alleen hun positie is bekend">' + l + '</ul><figcaption>' + (r ? 'Deze vier staan klaar voor ' + K.esc(K.club.naam) + '.' : 'De vier talenten blijven nog even in het donker.') + '</figcaption></figure>';
    }
    var c = K.club && K.club.k1 ? K.club : { k1: '#204ECF', k2: '#FBF6F1' };
    return '<figure class="kr-foto kr-hype"><div class="kr-hypeplaat">' + (window.CBTEKEN ? CBTEKEN.stadionSvg(Math.max(3, c.stadion || 3), c) : '') + '<span><small>' + (a.soort === 'opening' ? 'het begint' : 'trailer') + '</small><b>Seizoen 2</b></span></div></figure>';
  }
  function hypeKnop(a){
    if (a.soort === 'trailer' && K.C.hypeAan('trailer', K.nu())) return '<button type="button" class="kr-kijk" data-chopen="trailer">Bekijk de trailer</button>';
    if (a.komt && K.C.hypeAan('indeling', K.nu()) && (K.liga || {}).seizoen === 2) return '<button type="button" class="kr-kijk" data-chopen="indeling">Bekijk de indelingsshow</button>';
    if (a.soort === 'opening' && (K.liga || {}).kampvsp) return '<button type="button" class="kr-kijk" data-naar="stand">' + (K.liga.kampvsp.k ? 'Bekijk je voorspelling' : 'Voorspel de kampioen') + '</button>';
    return '';
  }
  /* wie wordt er kampioen? Een keer kiezen; daarna staat de keuze er tot het eind van het seizoen */
  function kampKaart(l){
    var v = l.kampvsp; if (!v) return '';
    if (v.k) return '<div class="cb-kaart cb-kampvsp vast" id="cbKampKaart"><div class="cb-rij"><h2>Jouw kampioen</h2><span class="cb-klein">goed is ' + v.munten + ' munten</span></div><p class="cb-kampkeus">' + (v.k.logo ? K.C.clubLogo(v.k, 34) : '') + '<b>' + K.esc(v.k.naam) + '</b></p><p class="cb-klein">' + (v.zelfde > 0 ? (v.zelfde === 1 ? 'Nog 1 club koos' : 'Nog ' + v.zelfde + ' clubs kozen') + ' dezelfde kampioen. ' : '') + 'Aan het eind van het seizoen zie je of het klopt.</p></div>';
    return '<div class="cb-kaart cb-kampvsp" id="cbKampKaart"><div class="cb-rij"><h2>Wie wordt kampioen?</h2><span class="cb-klein">goed is ' + v.munten + ' munten</span></div><p class="cb-klein">Voorspel wie er wint in de ' + K.esc(K.C.divNaam(l.div || 1)) + '. Je kiest een keer. Het kan tot halverwege het seizoen.' + ((l.clubs || []).some(function(c){ return c.bot; }) ? ' Computerclubs tellen niet mee.' : '') + '</p><div class="cb-kampvorm"><label class="sronly" for="cbKampKeus">Kies een club</label><select id="cbKampKeus"><option value="">Kies een club</option>' + (v.clubs || []).map(function(c){ return '<option value="' + c.h + '">' + K.esc(c.naam) + (c.jij ? ' (jouw club)' : '') + '</option>'; }).join('') + '</select><button type="button" class="cb-knop cb-koraal" data-kampkies="1">Zet vast</button></div><p class="cb-klein" id="cbKampStatus" role="status"></p></div>';
  }
  function indelingBeeld(a){
    var kol = function(titel, l, op){ return '<div><h4>' + titel + '</h4><ul>' + l.map(function(x){ var omhoog = /^promo|^won/.test(x.r); return '<li><i class="' + (omhoog ? 'op' : 'neer') + '" aria-hidden="true">' + (omhoog ? K.ic('&#9650;', 'op', 16) : K.ic('&#9660;', 'neer', 16)) + '</i><b>' + K.esc(x.n) + '</b><small>' + K.esc(x.r) + '</small></li>'; }).join('') + '</ul></div>'; };
    return '<div class="kr-indeling"><p>' + K.esc(a.divNaam || '') + ' &middot; volgend seizoen</p>' + kol('Erbij', a.komt || []) + kol('Weg', a.gaat || []) + '</div>';
  }
  /* de Lentebeker: de beker zelf in de avondzon, met blaadjes en de naam eronder. Zilver heeft zijn eigen beker */
  function lentePlaat(a){
    var z = /Zilveren/.test((a.beker || '') + ' ' + (a.kop || '')), t = String(a.winnaar || (/loting|poule|knock/.test(a.rondeNaam || '') ? a.rondeNaam : a.plek ? ['', '', 'finalist', 'derde plek', 'vierde plek'][a.plek] : a.rondeNaam) || ''), r = K.C.rng(K.C.hash('lente:' + (a.id || a.t))), id = 'krl' + (++krantNr), bl = '', i;
    if (t.length > 26) t = t.slice(0, 25) + '.'; for (i = 0; i < 26; i++) bl += '<path transform="translate(' + (r() * 320).toFixed(1) + ' ' + (r() * 176).toFixed(1) + ') rotate(' + Math.round(r() * 360) + ') scale(' + (0.5 + r() * 0.7).toFixed(2) + ')" d="M0 7C-5 4 -6 -3 -2 -6L0 -4L2 -6C6 -3 5 4 0 7Z" fill="' + ['#FCDED6', '#F9C3B6', '#F4A595'][i % 3] + '"/>';
    return '<figure class="kr-foto"><svg viewBox="0 0 320 200" role="img" aria-label="De ' + (z ? 'Zilveren ' : '') + 'Lentebeker' + (t ? ', ' + K.esc(t) : '') + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D2D69"/><stop offset=".45" stop-color="#4A4590"/><stop offset=".72" stop-color="#A65D86"/><stop offset="1" stop-color="#F0806A"/></linearGradient></defs><rect width="320" height="200" fill="url(#' + id + ')"/><circle cx="160" cy="112" r="46" fill="#FFE3BF" opacity=".55"/>' + bl +
      '<image href="beeld/clubbaas-lente-' + (z ? 'zilver' : 'goud') + '.webp" x="84" y="8" width="152" height="' + (t ? 146 : 176) + '"/>' + (t ? '<rect x="34" y="160" width="252" height="30" rx="8" fill="#14224C"/><text x="160" y="180" text-anchor="middle" fill="#FBF6F1" font-family="Poppins,sans-serif" font-size="14" font-weight="600">' + K.esc(t.charAt(0).toUpperCase() + t.slice(1)) + '</text>' : '') + '</svg></figure>';
  }
  function bekerBeeld(a){
    var naam = a.beker || (/Kerstbeker/.test(a.kop || '') ? 'Kerstbeker' : 'Klassenbeker'), plaat = a.winnaar || a.rondeNaam || '', kerst = naam === 'Kerstbeker', lente = /Lentebeker$/.test(naam), wint = !!a.winnaar; if (lente) return lentePlaat(a);
    var r = K.C.rng(K.C.hash('beker:' + (a.id || a.t))), id = 'krb' + (++krantNr), i, x, y, n;
    var ster = function(cx, cy, m, kl){ return '<path d="M' + cx + ' ' + (cy - m) + 'Q' + cx + ' ' + cy + ' ' + (cx + m) + ' ' + cy + 'Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy + m) + 'Q' + cx + ' ' + cy + ' ' + (cx - m) + ' ' + cy + 'Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy - m) + 'Z" fill="' + (kl || '#FFF8DC') + '"/>'; };
    var achter = '';
    /* sneeuw bij de Kerstbeker, sterretjes in de lucht bij de Klassenbeker */
    for (i = 0; i < (kerst ? 46 : 22); i++){ x = r() * 320; y = r() * 170; achter += kerst ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.7 + r() * 1.6).toFixed(1) + '" fill="#FBF6F1" opacity="' + (0.35 + r() * 0.5).toFixed(2) + '"/>' : '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.5 + r() * 0.9).toFixed(1) + '" fill="#83A5F2" opacity="' + (0.3 + r() * 0.5).toFixed(2) + '"/>'; }
    var snip = '';
    if (wint) for (i = 0; i < 44; i++){ x = 10 + r() * 300; y = 4 + r() * 180; n = (3 + r() * 4).toFixed(1); snip += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + n + '" height="' + (n * 0.45).toFixed(1) + '" rx=".6" fill="' + ['#F26749', '#EA9836', '#83A5F2', '#FBF6F1', '#F6DC8A'][i % 5] + '" transform="rotate(' + Math.round(r() * 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }
    var goud = 'url(#' + id + 'g)', kort = function(t, m){ t = String(t || ''); return t.length > m ? t.slice(0, m - 1) + '.' : t; };
    var lint = wint ? '<path d="M113 96l11 3-4 46-6-7-7 6z" fill="#F26749"/><path d="M113 96l11 3-1 12-11-3z" fill="#0B1029" opacity=".18"/>' +
      '<path d="M207 96l-11 3 4 46 6-7 7 6z" fill="#204ECF"/><path d="M207 96l-11 3 1 12 11-3z" fill="#0B1029" opacity=".18"/>' : '';
    var strik = kerst ? '<path d="M160 128c-10-8-20-6-18 0c2 6 12 4 18 0zM160 128c10-8 20-6 18 0c-2 6-12 4-18 0z" fill="#F26749"/><path d="M158 128l-6 14 5-2 3 4zM162 128l6 14-5-2-3 4z" fill="#D9472F"/><circle cx="160" cy="128" r="3" fill="#D9472F"/>' : '';
    return '<figure class="kr-foto"><svg viewBox="0 0 320 200" role="img" aria-label="De ' + K.esc(naam) + (plaat ? ', ' + K.esc(plaat) : '') + '">' +
      '<defs>' +
        '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A560F"/><stop offset=".22" stop-color="#C8952E"/><stop offset=".4" stop-color="#FFF1BE"/><stop offset=".52" stop-color="#F2CF6E"/><stop offset=".78" stop-color="#B9852A"/><stop offset="1" stop-color="#6B4A0C"/></linearGradient>' +
        '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4C8"/><stop offset="1" stop-color="#C8952E"/></linearGradient>' +
        '<radialGradient id="' + id + 'b" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#5A400C"/><stop offset="1" stop-color="#2E2006"/></radialGradient>' +
        '<linearGradient id="' + id + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3766"/><stop offset="1" stop-color="#0B1029"/></linearGradient>' +
        '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF6F1" stop-opacity=".24"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></linearGradient>' +
        '<radialGradient id="' + id + 'l" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="' + (kerst ? '#2A3766' : '#204ECF') + '"/><stop offset="1" stop-color="#0B1029"/></radialGradient>' +
        '<radialGradient id="' + id + 'h" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F6DC8A" stop-opacity=".45"/><stop offset="1" stop-color="#F6DC8A" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="' + id + 'k"><path d="M104 40C104 92 128 116 160 118C192 116 216 92 216 40Z"/></clipPath>' +
      '</defs>' +
      '<rect width="320" height="200" fill="url(#' + id + 'l)"/>' + achter +
      /* de spot van boven en de lichtvlek op de vloer */
      '<path d="M132 0H188L262 200H58Z" fill="url(#' + id + 's)"/>' +
      '<ellipse cx="160" cy="186" rx="128" ry="12" fill="#FBF6F1" opacity=".08"/>' +
      '<circle cx="160" cy="78" r="78" fill="url(#' + id + 'h)"/>' + snip + lint +
      /* de oren */
      '<g fill="none" stroke-linecap="round"><path d="M108 50C74 46 70 96 120 100" stroke="#6B4A0C" stroke-width="10"/><path d="M108 50C74 46 70 96 120 100" stroke="' + goud + '" stroke-width="7"/><path d="M104 54C84 54 80 84 108 94" stroke="#FFF1BE" stroke-width="1.6" opacity=".7"/>' +
        '<path d="M212 50C246 46 250 96 200 100" stroke="#6B4A0C" stroke-width="10"/><path d="M212 50C246 46 250 96 200 100" stroke="' + goud + '" stroke-width="7"/></g>' +
      /* de kelk met een gegraveerde band en een ster */
      '<path d="M104 40C104 92 128 116 160 118C192 116 216 92 216 40Z" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1.2"/>' +
      '<g clip-path="url(#' + id + 'k)"><rect x="96" y="58" width="128" height="9" fill="#8A6414" opacity=".55"/><rect x="96" y="58" width="128" height="1.4" fill="#FFF1BE" opacity=".6"/><rect x="96" y="66" width="128" height="1" fill="#FFF1BE" opacity=".35"/></g>' +
      '<path d="M160 76l4.4 8.9 9.8 1.4-7.1 6.9 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.1-6.9 9.8-1.4z" fill="#C8952E" stroke="#7A560F" stroke-width="1"/><path d="M160 79l3.2 6.6" stroke="#FFF1BE" stroke-width="1" opacity=".7"/>' +
      '<path d="M118 48C120 78 132 100 150 112" stroke="#FFFBEA" stroke-width="4.5" fill="none" opacity=".55" stroke-linecap="round"/><path d="M128 46C129 60 133 72 139 82" stroke="#FFFBEA" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>' +
      /* de rand van boven */
      '<ellipse cx="160" cy="40" rx="56" ry="9" fill="url(#' + id + 'r)" stroke="#7A560F" stroke-width="1"/><ellipse cx="160" cy="41" rx="49" ry="6" fill="url(#' + id + 'b)"/>' +
      /* steel, knoop en voet */
      '<path d="M150 116H170L166 138H154Z" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1"/>' +
      '<ellipse cx="160" cy="127" rx="12" ry="4.2" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1"/>' + strik +
      '<path d="M136 138H184L196 152H124Z" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1"/><rect x="122" y="151" width="76" height="4" rx="1.5" fill="url(#' + id + 'r)" stroke="#6B4A0C" stroke-width=".8"/>' +
      /* de sokkel met het naambordje */
      '<rect x="98" y="155" width="124" height="34" rx="3" fill="url(#' + id + 'p)" stroke="#0B1029" stroke-width="1"/><rect x="98" y="155" width="124" height="1.5" fill="#F2CF6E" opacity=".7"/>' +
      '<rect x="107" y="160" width="106" height="24" rx="2" fill="' + goud + '" stroke="#6B4A0C" stroke-width=".8"/>' +
      '<text x="160" y="170" text-anchor="middle" fill="#14224C" font-size="8.5" font-weight="800" letter-spacing="1.2">' + K.esc(naam.toUpperCase()) + '</text>' +
      (plaat ? '<text x="160" y="180" text-anchor="middle" fill="#14224C" font-size="7.5" font-weight="600">' + K.esc(kort(plaat, 24)) + '</text>' : '') +
      /* glinsters */
      ster(122, 46, 6) + ster(208, 37, 4.5) + ster(182, 104, 3.5) + (wint ? ster(70, 40, 5, '#F6DC8A') + ster(252, 58, 6, '#F6DC8A') + ster(240, 128, 4, '#FBF6F1') : '') +
      '</svg></figure>';
  }
  /* vooruitblik: de twee clubs met hun plek en hun vorm (laatste vijf) */
  function vooruitBeeld(a){
    if (!a.clubs || a.clubs.length < 2) return '';
    var chips = function(v){ v = String(v || ''); return v ? v.split('').map(function(u){ return '<i class="kr-vorm ' + u + '">' + ({ w: 'W', g: 'G', v: 'V' })[u] + '</i>'; }).join('') : '<small>nog geen wedstrijden</small>'; };
    /* de voorbeschouwing van de hele ronde: elke wedstrijd op een regel, met plek en vorm */
    if (a.duels && a.duels.length){
      var klein = function(c){ return K.C.clubLogo(c, 34); };
      var eigen = K.club && K.club.naam, nD = a.duels.length;
      return '<div class="kr-vsl"><div class="kr-vsl-kop"><span>' + (a.om ? K.dagKort(a.om) + ' ' + K.uurTekst(a.om) : 'de volgende ronde') + '</span><small>' + nD + (nD === 1 ? ' wedstrijd' : ' wedstrijden') + '</small></div><ul>' + a.duels.map(function(d){
        var pl = d.plekken || [], top = pl[0] && pl[1] && pl[0] <= 4 && pl[1] <= 4, mijn = eigen && (d.clubs[0].naam === eigen || d.clubs[1].naam === eigen);
        var zij = function(i){ var plek = pl[i] || 0; return '<span class="kr-vsl-club' + (i ? ' u' : ' t') + '">' + klein(d.clubs[i]) + '<span class="kr-vsl-naam"><b>' + K.esc(d.clubs[i].naam) + '</b><em class="kr-vsl-plek' + (plek && plek <= 3 ? ' hoog' : '') + '">' + (plek ? plek + 'e' : '-') + '</em></span><span class="kr-vs-vorm" aria-label="Vorm: ' + K.esc(String((d.vorm || [])[i] || '').toUpperCase() || 'nog geen wedstrijden') + '">' + chips((d.vorm || [])[i]).replace('<small>nog geen wedstrijden</small>', '') + '</span></span>'; };
        var soort = d.derby ? 'derby' : top ? 'topper' : '';
        return '<li class="' + soort + (mijn ? ' mijn' : '') + '">' + zij(0) + '<i class="kr-vsl-mid">' + (soort ? '<b>' + soort + '</b>' : '') + '<span>' + (mijn ? 'jouw wedstrijd' : d.label ? K.esc(d.label) : 'tegen') + '</span></i>' + zij(1) + '</li>';
      }).join('') + '</ul></div>';
    }
    var kant = function(i){ var c = a.clubs[i]; return '<div class="kr-vs-club">' + K.C.clubLogo(c, 52) + '<b>' + K.esc(c.naam) + '</b><small>plek ' + ((a.plekken || [])[i] || '-') + '</small><span class="kr-vs-vorm" aria-label="Vorm: ' + K.esc(String((a.vorm || [])[i] || '').toUpperCase()) + '">' + chips((a.vorm || [])[i]) + '</span></div>'; };
    var d = a.om ? new Date(a.om) : null;
    var l = K.ligaNu(), vw = l && l.voorspel && l.voorspel.ronde === (a.ronde || 0) + 1 ? l.voorspel.wedstrijden.filter(function(w){ return w.t === a.clubs[0].naam && w.u === a.clubs[1].naam; })[0] : null;
    var na = vw && vw.n ? anderen(vw.n, vw.k) : null, nk = na ? na[0] + na[1] + na[2] : 0;
    var klas = nk ? '<div class="kr-vs-klas"><span>Zo voorspellen de andere clubs &middot; ' + nk + (nk === 1 ? ' club' : ' clubs') + '</span>' + klasBalk(na, a.clubs[0].naam, a.clubs[1].naam, '') + (function(){
      /* onder de balk in woorden wat 1, X en 2 betekenen, met het percentage */
      var lab = [a.clubs[0].naam + ' wint', 'gelijk', a.clubs[1].naam + ' wint'];
      return '<p class="kr-vs-uitleg">' + lab.map(function(t, i){ return '<span class="d' + i + '"><i></i>' + K.esc(t) + ' <b>' + Math.round(100 * (na[i] || 0) / nk) + '%</b></span>'; }).join('') + '</p>';
    })() + '</div>' : '';
    return '<div class="kr-vs">' + kant(0) + '<div class="kr-vs-mid"><span>tegen</span>' + (d ? '<small>' + K.dagKort(a.om) + '<br>' + K.uurTekst(a.om) + '</small>' : '') + '</div>' + kant(1) + klas + '</div>';
  }
  /* het elftal van de week op een half veld, 4-3-3, met de gezichtjes in clubkleur */
  function elftalBeeld(a){
    var e = a.elf; if (!e || e.length !== 11) return '';
    var rijen = [[e[0]], e.slice(1, 5), e.slice(5, 8), e.slice(8, 11)], ys = [236, 178, 118, 58], g = '';
    var kort = function(n){ n = String(n || ''); var d = n.split(' '); n = d.length > 1 ? d[d.length - 1] : n; return n.length > 12 ? n.slice(0, 11) + '.' : n; };
    var standClub = {}; try { ((K.ligaNu() || {}).clubs || []).forEach(function(c){ if (c && c.naam && c.logo) standClub[c.naam] = c; }); } catch (e){}
    rijen.forEach(function(rij, ri){
      rij.forEach(function(sp, i){
        var x = Math.round((i + 1) * 320 / (rij.length + 1)), y = ys[ri];
        /* (v608) het clublogo rechtsonder bij het gezicht; oudere artikelen zonder logo zoeken het op in de stand */
        var cl = sp.logo ? sp : standClub[sp.club] || null;
        g += gezichtSvg(sp.naam, x, y, 15, sp.k1 || '#204ECF', 'blij') + (cl && cl.logo ? '<g transform="translate(' + (x + 7) + ' ' + (y + 1) + ')"><circle cx="8" cy="8" r="9.5" fill="#0B1029" opacity=".55"/>' + K.C.clubLogo(cl, 16) + '</g>' : '') +
          '<rect x="' + (x - 34) + '" y="' + (y + 19) + '" width="68" height="14" rx="4" fill="#0B1029" opacity=".82"/>' +
          '<text x="' + x + '" y="' + (y + 29.5) + '" text-anchor="middle" fill="#FBF6F1" font-size="8.5" font-weight="600">' + K.esc(kort(sp.naam)) + '</text>';
      });
    });
    var lijnen = '<rect x="10" y="10" width="300" height="262" rx="3" fill="none" stroke="#FBF6F1" stroke-opacity=".45" stroke-width="1.5"/>' +
      '<path d="M10 10H310" stroke="#FBF6F1" stroke-opacity=".45"/><path d="M110 272V226H210V272" fill="none" stroke="#FBF6F1" stroke-opacity=".45" stroke-width="1.5"/>' +
      '<path d="M120 10A40 40 0 0 0 200 10" fill="none" stroke="#FBF6F1" stroke-opacity=".45" stroke-width="1.5"/>';
    var banen = ''; for (var i = 0; i < 7; i++) banen += '<rect x="10" y="' + (10 + i * 37.5) + '" width="300" height="37.5" fill="' + (i % 2 ? '#1E4BC9' : '#2353D6') + '"/>';
    return '<figure class="kr-foto"><svg viewBox="0 0 320 282" role="img" aria-label="Het elftal van de week: ' + K.esc(e.map(function(x){ return x.naam; }).join(', ')) + '">' +
      '<rect width="320" height="282" rx="8" fill="#14224C"/>' + banen + lijnen + g + '</svg><figcaption>' + K.esc(e.map(function(x){ return x.naam + ' (' + x.club + ')'; }).join(', ')) + ' <i>Opstelling: Clubbaas Courant</i></figcaption></figure>';
  }
  /* jouw club bovenaan de krant: plek, punten, vorm, de laatste uitslag en de volgende tegenstander */
  function jouwKrant(l){
    var ik = (l.clubs || []).filter(function(x){ return x.jij; })[0]; if (!ik) return '';
    var plek = (l.clubs || []).indexOf(ik) + 1, gesp = (l.programma || []).filter(function(r){ return !r.t && !r.niet && r.uitslag; });
    var vorm = gesp.slice(-5).map(function(r){ var u = r.uitslag; return u.voor > u.tegen ? 'w' : u.voor === u.tegen ? 'g' : 'v'; });
    var laatst = gesp[gesp.length - 1], tg = l.tegen;
    var laatstTekst = laatst ? (laatst.uitslag.voor > laatst.uitslag.tegen ? 'gewonnen' : laatst.uitslag.voor === laatst.uitslag.tegen ? 'gelijk' : 'verloren') + ' ' + laatst.uitslag.voor + '-' + laatst.uitslag.tegen + (laatst.thuis ? ' thuis tegen ' : ' uit bij ') + K.esc(laatst.naam) : 'nog geen wedstrijd gespeeld';
    return '<section class="kr-jouw" aria-label="Jouw club"><span class="kr-jouw-kop">Jouw club</span>' +
      '<span><b>' + plek + 'e</b><small>plek</small></span><span><b>' + (ik.p || 0) + '</b><small>punten</small></span>' +
      '<span class="kr-jouw-vorm"><span class="kr-vs-vorm">' + (vorm.length ? vorm.map(function(u){ return '<i class="kr-vorm ' + u + '">' + ({ w: 'W', g: 'G', v: 'V' })[u] + '</i>'; }).join('') : '<small>-</small>') + '</span><small>vorm</small></span>' +
      '<span class="kr-jouw-tekst"><small>laatste wedstrijd</small>' + laatstTekst + '</span>' +
      (tg && !tg.vrij && l.volgende ? '<span class="kr-jouw-tekst"><small>volgende</small>' + (tg.thuis ? 'thuis tegen ' : 'uit bij ') + K.esc(tg.naam) + ', ' + K.dagKort(l.volgende) + '</span>' : '') + '</section>';
  }
  /* reacties uit de persconferentie bij het verslag van die wedstrijd */
  function citatenHtml(a){
    var p = K.liga && K.liga.pers;
    if (a.soort !== 'verslag' || !p || a.ronde !== p.ronde || !a.clubs) return '';
    var namen = a.clubs.map(function(c){ return c.naam; }), q = (p.lijst || []).filter(function(x){ return namen.indexOf(x.naam) >= 0; });
    return q.map(function(x){ return '<blockquote class="kr-citaat"><p>&ldquo;' + K.esc(x.zin) + '&rdquo;</p><cite>De clubbaas van ' + K.esc(x.naam) + ' na afloop</cite></blockquote>'; }).join('');
  }
  function persRuimte(l, kijk){
    var p = l.pers && l.pers.ronde === l.ronde ? l.pers.lijst || [] : [], w = K.club && K.club.persWed, mijn = K.club && K.club.pers && w && K.club.pers.ronde === w.ronde;
    var kan = !kijk && w && w.ronde === l.ronde && !mijn;
    if (!p.length && !kan) return '';
    return '<section><h3>Persruimte</h3>' + (p.length ? '<ul class="kr-pers">' + p.slice(-6).reverse().map(function(x){ return '<li><b>' + K.esc(x.naam) + '</b>&ldquo;' + K.esc(x.zin) + '&rdquo;</li>'; }).join('') + '</ul>' : '<p class="cb-klein">Nog niemand gaf een reactie op deze ronde.</p>') +
      (kan ? '<button type="button" class="cb-link" data-naar="huis">Geef je reactie in het clubhuis</button>' : '') + '</section>';
  }
  /* de man van de wedstrijd onder een verslag */
  function mvdwHtml(a){
    var m = a.mvdw; if (!m) return '';
    return '<p class="kr-mvdw">' + gezichtMini(m.naam, krantKleur(a, m.k || 0)[0]) + '<span><b>Man van de wedstrijd</b>' + K.esc(m.naam) + ' <small>' + K.esc(m.club) + (m.g ? ', ' + m.g + (m.g === 1 ? ' goal' : ' goals') : '') + (m.a ? ', ' + m.a + (m.a === 1 ? ' assist' : ' assists') : '') + '</small></span><em>' + String(m.cijfer).replace('.', ',') + '</em></p>';
  }
  function gezichtMini(naam, ring){ return '<svg class="kr-gezicht" viewBox="-28 -28 56 56" aria-hidden="true">' + gezichtSvg(naam, 0, 0, 24, ring, 'blij') + '</svg>'; }
  /* de leesvraag: het antwoord staat in het artikel; goed levert munten op */
  function lvKan(a){ return !!(a && a.lv && a.id) && !((K.liga && K.liga.kijk) || K.ligaNu().kijk); }
  function lvGedaan(a){ return ((K.club && K.club.gelezen) || []).filter(function(x){ return x.id === a.id; })[0] || null; }
  function lvOpen(a){ return lvKan(a) && !lvGedaan(a); }
  function lvMis(a){ return ((K.club && K.club.leesMis) || []).filter(function(x){ return x.id === a.id; })[0] || null; }
  function lvWaard(a){ return lvMis(a) ? (K.R.leesTwee || 0) : K.R.leesGoed; }
  /* (v748) de leesvraag sluit het artikel af. Fout: de alinea met het antwoord wordt geel en je krijgt een tweede kans voor de helft */
  function leesHtml(a){
    if (!lvKan(a)) return '';
    var al = lvGedaan(a), mis = al ? null : lvMis(a), u = K.leesUitslag && K.leesUitslag.id === a.id ? K.leesUitslag : null;
    var graf = a.soort === 'grafiek', naam = graf ? 'Grafiekvraag' : 'Leesvraag';
    var knoppen = a.lv.o.map(function(o, i){
      var kl = al ? (u && u.juist === o ? 'goed' : u && !u.goed && u.keuze === i ? 'fout' : '') : mis && mis.k === i ? 'fout' : '';
      return '<button type="button" data-lees="' + i + '"' + (al || (mis && mis.k === i) ? ' disabled' : '') + (kl ? ' class="' + kl + '"' : '') + '><i aria-hidden="true">' + 'ABCDEF'.charAt(i) + '</i><span>' + K.esc(o) + '</span></button>';
    }).join('');
    var uit = al ? '<p class="kr-lees-uit ' + (al.goed ? 'goed' : 'mis') + '" role="status">' + (al.goed ? '<b>Goed gelezen!</b>' + (al.m ? ' Je kreeg ' + al.m + ' munten.' : '') : '<b>Helaas, niet goed.</b>' + (u && u.juist ? ' Het goede antwoord was: ' + K.esc(u.juist) + '.' : '')) + '</p>'
      : mis ? '<p class="kr-lees-uit mis" role="status"><b>Nog niet.</b> ' + (graf ? 'Bekijk de grafiek nog een keer' : mis.h >= 0 ? 'Lees de gele alinea nog een keer' : 'Lees het artikel nog een keer') + ' en kies opnieuw. Je tweede kans is ' + (K.R.leesTwee || 0) + ' munten waard.</p>'
      : '<small>In een keer goed: +' + K.R.leesGoed + ' munten, bovenop je dagmaximum. Fout? Dan krijg je een tweede kans voor ' + (K.R.leesTwee || 0) + ' munten.</small>';
    return '<section class="kr-lees" data-art="' + K.esc(a.id) + '" aria-label="' + naam + '"><div class="kr-lees-kop"><span>goed gelezen?</span>' + (al ? '' : '<b>' + lvWaard(a) + ' munten</b>') + '</div>' +
      '<h4><small>' + naam + '</small>' + K.esc(a.lv.v) + '</h4><div class="kr-lees-o">' + knoppen + '</div>' + uit + '</section>';
  }
  function leesTijd(a){ var n = [a.kop, a.intro].concat(a.tekst || []).join(' ').split(/\s+/).filter(Boolean).length, m = Math.max(1, Math.round(n / 130)); return m === 1 ? '1 minuut lezen' : m + ' minuten lezen'; }
  /* de leestip hoort bij het soort vraag: zo leert een leerling waar hij op moet letten */
  function leesTip(a){
    var v = String((a.lv && a.lv.v) || '').toLowerCase();
    if (!a.lv) return ['Lees met een doel', 'Lees eerst de kop en de dikke eerste alinea. Dan weet je al waar het stuk over gaat.'];
    if (a.soort === 'grafiek') return ['Lees eerst de grafiek', 'Kijk wat er bij de balken staat. Zoek daarna de hoogste en de laagste.'];
    if (/^(waarom|waardoor|hoe komt)/.test(v)) return ['Zoek het signaalwoord', 'Een vraag met waarom vraagt om een reden. Let in de tekst op woorden als omdat, daarom, want en doordat.'];
    if (/^(hoeveel|hoe vaak|hoe laat|in welke minuut|wat werd|wat was de)/.test(v)) return ['Zoek het getal', 'Deze vraag gaat over een getal. Laat je ogen over de tekst gaan en stop bij elk cijfer.'];
    if (/^(wie|welke speler|welke club|welke ploeg)/.test(v)) return ['Zoek de naam', 'Deze vraag gaat over een naam. Namen beginnen met een hoofdletter, dus die vind je snel terug.'];
    return ['Lees eerst de vraag', 'Weet je wat er gevraagd wordt? Zoek dan in de tekst naar woorden uit de vraag.'];
  }
  /* de teller boven de krant: wat er vandaag nog met lezen te verdienen is */
  function leesBalk(art){
    var met = art.filter(lvKan); if (!met.length) return '';
    var open = met.filter(function(a){ return !lvGedaan(a); }), klaar = met.length - open.length, te = open.reduce(function(n, a){ return n + lvWaard(a); }, 0);
    return '<div class="kr-teller"><p><span>' + (open.length ? '<b>' + K.munt(te) + ' munten</b> te verdienen met lezen' : '<b>Knap gelezen!</b> Alle leesvragen gedaan') + '</span>' +
      '<small>' + klaar + ' van ' + met.length + ' gedaan' + (open.length ? ' · bovenop je dagmaximum' : '') + '</small></p>' +
      '<div class="kr-teller-b" role="img" aria-label="' + klaar + ' van ' + met.length + ' leesvragen gedaan">' + met.map(function(a, i){ return '<i' + (i < klaar ? ' class="aan"' : '') + '></i>'; }).join('') + '</div></div>';
  }
  /* de leesroute: de artikelen met een open leesvraag op een rij, met wat je al deed erboven */
  function leesRoute(art){
    var met = art.filter(function(a){ return lvKan(a) && (a.tekst || []).length; }), open = met.filter(function(a){ return !lvGedaan(a); }), klaar = met.filter(lvGedaan);
    if (!open.length) return '';
    return '<section class="kr-route" aria-label="Jouw leesroute"><span>jouw leesroute</span><h3>Zo haal je alle munten</h3><ol>' +
      klaar.slice(0, 2).map(function(a){ return '<li class="klaar"><i aria-hidden="true">' + K.ic('&#10003;', 'vink', 16) + '</i><span>' + K.esc(a.kop) + '</span></li>'; }).join('') +
      open.slice(0, 5).map(function(a, i){ return '<li' + (i === 0 ? ' class="nu"' : '') + '><i aria-hidden="true">' + (klaar.length + i + 1) + '</i><button type="button" class="kr-route-knop" data-krantopen="' + K.esc(K.artSleutel(a)) + '">' + K.esc(a.kop) + '</button><b>+' + lvWaard(a) + '</b></li>'; }).join('') +
      '</ol>' + (open.length > 5 ? '<small>Nog ' + (open.length - 5) + ' ' + (open.length - 5 === 1 ? 'leesvraag' : 'leesvragen') + ' verderop in de krant.</small>' : '') + '</section>';
  }
  /* de columnist: oud-trainer Toon Kraak */
  function columnBeeld(a){
    return '<div class="kr-column">' + '<svg viewBox="-30 -30 60 60" aria-hidden="true">' + gezichtSvg(a.schrijver || 'Toon Kraak', 0, 0, 26, '#EA9836', '') + '</svg><div><b>' + K.esc(a.schrijver || 'Toon Kraak') + '</b><span>oud-trainer, schrijft elke week over de ' + K.esc(K.C.divNaam(K.ligaNu().div || 1)) + '</span></div></div>';
  }
  /* de lezersvraag: balkjes met de stemmen, of knoppen om te stemmen */
  function pollBeeld(a){
    var tel = a.tel, n = tel ? tel.reduce(function(x, y){ return x + y; }, 0) : 0, hoog = tel ? Math.max.apply(null, tel) : 0;
    return '<div class="kr-poll"><ul>' + a.opties.map(function(o, i){
      if (!tel) return '<li><button type="button" data-stem="' + i + '">' + K.esc(o) + '</button></li>';
      var pct = n ? Math.round(100 * tel[i] / n) : 0;
      return '<li class="' + (tel[i] === hoog && n ? 'top' : '') + (a.mijn === i ? ' mijn' : '') + '"><span>' + K.esc(o) + '</span><i style="width:' + pct + '%"></i><b>' + pct + '%</b></li>';
    }).join('') + '</ul>' + (a.soort === 'pollLive' ? '<small>' + (tel ? 'Jij stemde. ' + (n === 1 ? 'Een club stemde.' : n + ' clubs stemden.') + ' De uitslag staat na de volgende ronde in de krant.' : 'Stem mee: na de volgende ronde lees je hier de uitslag.') + '</small>' : '') + '</div>';
  }
  function livePoll(l){
    var p = l && l.poll; if (!p || l.kijk) return null;
    return { soort: 'pollLive', kop: 'Lezersvraag: ' + p.vraag, intro: p.deed ? (p.deed === 1 ? 'Een club heeft al gestemd.' : p.deed + ' clubs hebben al gestemd.') : 'Nog niemand heeft gestemd. Wees de eerste.', tekst: [], vraag: p.vraag, opties: p.opties, tel: p.tel, mijn: p.mijn, t: K.nu() };
  }
  /* live artikelen (de voorspellingen van deze ronde) krijgen elke keer een nieuwe tijd: die herken je aan hun kop */
  /* ---------- de cartoon van de week ---------- */
  /* tekst in regels van hoogstens max tekens, voor in een tekstballon */
  function regels(t, max){
    var w = String(t || '').split(' '), uit = [], r = '';
    w.forEach(function(x){ if (r && (r + ' ' + x).length > max){ uit.push(r); r = x; } else r = r ? r + ' ' + x : x; });
    if (r) uit.push(r);
    return uit;
  }
  /* een tekstballon met een staartje naar (px, py) */
  function ballonSvg(tekst, x, y, w, px, py){
    var l = regels(tekst, Math.max(10, Math.round(w / 10.5))), h = 22 + l.length * 23, mx = x + w / 2, by = y + h;
    var staart = py > by ? 'M' + (mx - 12) + ' ' + (by - 2) + 'L' + px + ' ' + py + 'L' + (mx + 10) + ' ' + (by - 2) : '';
    return '<g class="kr-ballon"><path d="' + staart + '" fill="#FFFFFF" stroke="#14224C" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="16" fill="#FFFFFF" stroke="#14224C" stroke-width="2.5"/>' +
      (staart ? '<rect x="' + (mx - 11) + '" y="' + (by - 5) + '" width="20" height="6" fill="#FFFFFF"/>' : '') +
      l.map(function(s, i){ return '<text x="' + mx + '" y="' + (y + 29 + i * 23) + '" text-anchor="middle">' + K.esc(s) + '</text>'; }).join('') + '</g>';
  }
  function doelSvg(x, y, w, h, gezicht){
    var net = ''; for (var i = 1; i < 6; i++) net += '<path d="M' + (x + i * w / 6) + ' ' + y + 'V' + (y + h) + '"/>'; for (i = 1; i < 4; i++) net += '<path d="M' + x + ' ' + (y + i * h / 4) + 'H' + (x + w) + '"/>';
    return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#DCE6FC" opacity=".55"/><g stroke="#FFFFFF" stroke-width="1" opacity=".8">' + net + '</g>' +
      '<path d="M' + x + ' ' + (y + h) + 'V' + y + 'H' + (x + w) + 'V' + (y + h) + '" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round"/>' +
      '<path d="M' + x + ' ' + (y + h) + 'V' + y + 'H' + (x + w) + 'V' + (y + h) + '" fill="none" stroke="#14224C" stroke-width="2.5" stroke-linejoin="round" transform="translate(0 -0.5)" opacity=".9"/>' +
      (gezicht ? '<circle cx="' + (x + w * 0.36) + '" cy="' + (y + h * 0.42) + '" r="4" fill="#14224C"/><circle cx="' + (x + w * 0.64) + '" cy="' + (y + h * 0.42) + '" r="4" fill="#14224C"/><path d="M' + (x + w * 0.38) + ' ' + (y + h * 0.72) + 'Q' + (x + w / 2) + ' ' + (y + h * 0.6) + ' ' + (x + w * 0.62) + ' ' + (y + h * 0.72) + '" fill="none" stroke="#14224C" stroke-width="3" stroke-linecap="round"/>' : '') + '</g>';
  }
  function balSvg(x, y, r){ return '<g><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFFFFF" stroke="#14224C" stroke-width="2"/><path d="M' + x + ' ' + (y - r * 0.45) + 'l' + (r * 0.42) + ' ' + (r * 0.3) + 'l-' + (r * 0.16) + ' ' + (r * 0.5) + 'h-' + (r * 0.52) + 'l-' + (r * 0.16) + '-' + (r * 0.5) + 'z" fill="#14224C"/></g>'; }
  function bordSvg(x, y, tekst){ return '<g><rect x="' + x + '" y="' + y + '" width="74" height="34" rx="6" fill="#0B1029" stroke="#14224C" stroke-width="2.5"/><text x="' + (x + 37) + '" y="' + (y + 23) + '" text-anchor="middle" fill="#EA9836" font-family="ui-monospace,Consolas,monospace" font-size="17" font-weight="700">' + K.esc(tekst) + '</text></g>'; }
  function cartoonBeeld(a){
    var c = a.cartoon; if (!c) return '';
    var k1 = (c.club && c.club.k1) || '#204ECF', k2 = (c.tegen && c.tegen.k1) || '#F26749', r = K.C.rng(K.C.hash('ct:' + (a.id || a.t))), pub = '', i;
    for (i = 0; i < 40; i++) pub += '<circle cx="' + (6 + i * 8 + r() * 3).toFixed(1) + '" cy="' + (96 + r() * 18).toFixed(1) + '" r="4.2" fill="' + (r() < 0.5 ? k1 : r() < 0.6 ? k2 : '#83A5F2') + '" opacity=".55"/>';
    var bg = '<rect width="320" height="220" fill="#FBF6F1"/><rect y="88" width="320" height="34" fill="#E9E1D6"/>' + pub + '<rect y="122" width="320" height="98" fill="#2353D6"/><path d="M0 150H320" stroke="#FFFFFF" stroke-width="2" opacity=".5"/>';
    var s = '', bal = '', spx = 0, spy = 0, bx = 14, bw = 200;
    /* een inktrand om het gezichtje: een ring in de clubkleur valt anders weg tegen het blauwe veld */
    var hoofd = function(naam, x, y, rr, ring, st){ return '<circle cx="' + x + '" cy="' + y + '" r="' + (rr * 1.12 + 2.5).toFixed(1) + '" fill="#14224C"/>' + gezichtSvg(naam, x, y, rr, ring, st); };
    if (c.scene === 'pen'){
      s = doelSvg(206, 100, 100, 62) + hoofd(c.tegen.naam + ' keeper', 256, 132, 24, k2, c.red ? 'blij' : 'oeps') + hoofd(c.naam, 92, 160, 36, k1, c.red ? 'sip' : 'oeps');
      bal = c.red ? balSvg(286, 122, 9) : balSvg(298, 62, 9) + '<path d="M140 150Q230 60 288 66" fill="none" stroke="#14224C" stroke-width="2" stroke-dasharray="4 5"/>';
      if (c.spreker === 'keeper'){ spx = 248; spy = 104; bx = 40; bw = 196; } else { spx = 100; spy = 120; bx = 12; bw = 190; }
    } else if (c.scene === 'laat'){
      s = doelSvg(222, 104, 88, 56) + balSvg(266, 146, 8) + bordSvg(16, 128, c.m + "'") + hoofd(c.naam, 160, 158, 38, k1, 'trots');
      spx = 168; spy = 116; bx = 80; bw = 228;
    } else if (c.scene === 'comeback'){
      s = bordSvg(16, 130, c.score[0] + '-' + c.score[1]) + hoofd(c.club.naam + ' held', 168, 158, 38, k1, 'trots') + '<path d="M246 186V136M232 150l14-16 14 16" fill="none" stroke="#EA9836" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
      spx = 168; spy = 116; bx = 60; bw = 236;
    } else if (c.scene === 'hattrick'){
      s = hoofd(c.naam, 160, 150, 38, k1, 'blij') + balSvg(206, 192, 13) + balSvg(36, 150, 9) + balSvg(60, 170, 9) + balSvg(36, 190, 9);
      spx = 168; spy = 108; bx = 70; bw = 236;
    } else if (c.scene === 'rood'){
      s = hoofd('Scheidsrechter', 92, 158, 34, '#14224C', 'denkt') + '<g transform="rotate(-14 140 120)"><rect x="128" y="96" width="26" height="36" rx="4" fill="#F26749" stroke="#14224C" stroke-width="2.5"/></g>' + hoofd(c.naam, 232, 160, 34, k1, 'sip');
      spx = 92; spy = 120; bx = 12; bw = 190;
    } else if (c.scene === 'groot'){
      var balletjes = ''; for (i = 0; i < Math.min(8, c.score[0]); i++) balletjes += balSvg(214 + (i % 4) * 20, 146 - Math.floor(i / 4) * 16, 7);
      s = doelSvg(200, 100, 100, 62) + balletjes + hoofd(c.tegen.naam + ' keeper', 112, 160, 34, k2, 'au') + bordSvg(16, 128, c.score[0] + '-' + c.score[1]);
      spx = 112; spy = 122; bx = 14; bw = 196;
    } else {
      s = doelSvg(110, 100, 100, 70, true) + hoofd(c.club.naam + ' spits', 54, 170, 26, k1, 'denkt') + hoofd(c.tegen.naam + ' spits', 266, 170, 26, k2, 'denkt');
      spx = 160; spy = 98; bx = 52; bw = 216;
    }
    var bal2 = ballonSvg(c.ballon, bx, 10, bw, spx, spy);
    return '<figure class="kr-foto kr-cartoon"><svg viewBox="0 0 320 220" role="img" aria-label="Cartoon: ' + K.esc(c.ballon) + ' ' + K.esc(a.intro || '') + '">' + bg + s + bal + bal2 +
      '<rect x="1.5" y="1.5" width="317" height="217" rx="8" fill="none" stroke="#14224C" stroke-width="3"/></svg><figcaption><i>Tekening: Clubbaas Courant</i></figcaption></figure>';
  }
  /* ---------- de grafiek van de week ---------- */
  function grafiekBeeld(a){
    var g = a.grafiek; if (!g || !g.rijen || !g.rijen.length) return '';
    var mijn = K.club && K.club.naam, rij = 20, top = 30, H = top + g.rijen.length * rij + 10, L = 112, W = 320, kort = function(t){ t = String(t || ''); return t.length > 15 ? t.slice(0, 14) + '.' : t; };
    var max = 1, uit = '', leg = '';
    g.rijen.forEach(function(x){ max = Math.max(max, Math.abs(x.a), Math.abs(x.b || 0)); });
    if (g.type === 'schoten'){
      var B = W - L - 34;
      leg = '<rect x="' + L + '" y="8" width="10" height="10" rx="2" fill="#AFC0EA"/><text x="' + (L + 14) + '" y="17">schoten</text><rect x="' + (L + 72) + '" y="8" width="10" height="10" rx="2" fill="#204ECF"/><text x="' + (L + 86) + '" y="17">doelpunten</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn;
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + K.esc(kort(x.naam)) + '</text>' +
          '<rect x="' + L + '" y="' + (y + 3) + '" width="' + Math.max(2, x.a / max * B).toFixed(1) + '" height="13" rx="3" fill="#AFC0EA"/>' +
          (x.b ? '<rect x="' + L + '" y="' + (y + 3) + '" width="' + (x.b / max * B).toFixed(1) + '" height="13" rx="3" fill="#204ECF"/>' : '') +
          '<text x="' + (L + x.a / max * B + 5).toFixed(1) + '" y="' + (y + 13) + '" class="w">' + x.b + ' / ' + x.a + '</text>';
      });
    } else if (g.type === 'sterkte'){
      /* de ranglijst van de sterkste elftallen: de balk begint niet bij nul, anders lijken alle clubs even sterk */
      var lo = 1e9, hi = 0; g.rijen.forEach(function(x){ lo = Math.min(lo, x.a); hi = Math.max(hi, x.a); });
      lo = Math.max(0, Math.floor(lo) - 6);
      var B3 = W - L - 34, komma = function(n){ return String(n).replace('.', ','); };
      leg = '<text x="' + L + '" y="17">gemiddelde sterkte van de basis</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn, w = Math.max(3, (x.a - lo) / Math.max(1, hi - lo) * B3);
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + (i + 1) + '. ' + K.esc(kort(x.naam)) + '</text>' +
          '<rect x="' + L + '" y="' + (y + 3) + '" width="' + w.toFixed(1) + '" height="13" rx="3" fill="' + (i < 3 ? '#D4A93A' : '#204ECF') + '"/>' +
          '<text x="' + (L + w + 5).toFixed(1) + '" y="' + (y + 13) + '" class="w">' + komma(x.a) + '</text>';
      });
      if (g.gem > lo && g.gem < hi){ var gx = L + (g.gem - lo) / Math.max(1, hi - lo) * B3; uit = '<path d="M' + gx.toFixed(1) + ' ' + (top - 2) + 'V' + (H - 8) + '" stroke="#F26749" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7"/>' + uit; }
    } else if (g.type === 'doelen'){
      /* (v780) de seizoensdoelen: per club het gekozen doel als label, en of de club met de plek van nu op koers ligt */
      var KL = { kampioen: ['#D4A93A', '#14224C'], promotie: ['#204ECF', '#FFFFFF'], boven: ['#AFC0EA', '#14224C'], handhaven: ['#E4E8F3', '#14224C'] }, BD = 104, KX = L + BD + 10;
      leg = '<text x="' + L + '" y="17">seizoensdoel</text>' + (g.koers ? '<text x="' + KX + '" y="17">nu</text>' : '');
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn, dl = K.C.doel(x.k), kl = KL[x.k] || ['#E4E8F3', '#14224C'];
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" style="fill:#14224C"' : '') + '>' + x.plek + '. ' + K.esc(kort(x.naam)) + '</text>' +
          (dl ? '<rect x="' + L + '" y="' + (y + 3) + '" width="' + BD + '" height="14" rx="7" fill="' + kl[0] + '"/><text x="' + (L + BD / 2) + '" y="' + (y + 13.5) + '" text-anchor="middle" font-weight="700" style="fill:' + kl[1] + '">' + K.esc(dl[1]) + '</text>'
            : '<rect x="' + (L + 0.75) + '" y="' + (y + 3.75) + '" width="' + (BD - 1.5) + '" height="12.5" rx="6.25" fill="none" stroke="#8A93AD" stroke-width="1.5" stroke-dasharray="3 2"/><text x="' + (L + BD / 2) + '" y="' + (y + 13.5) + '" text-anchor="middle" style="fill:#5B6687">geen doel</text>') +
          (g.koers && dl ? '<text x="' + KX + '" y="' + (y + 13.5) + '" font-weight="700" style="fill:' + (x.ok ? '#1D7A4A' : '#C2412A') + '">' + (x.ok ? (K.kan('2.2') ? '' : '\u2713 ') + 'op koers' : 'nog niet') + '</text>' : '');
      });
    } else if (g.type === 'stijgers'){
      var mid = L + (W - L) / 2, half = (W - L) / 2 - 22;
      leg = '<text x="' + (mid - 6) + '" y="17" text-anchor="end" fill="#F26749">gezakt</text><text x="' + (mid + 6) + '" y="17" fill="#204ECF">gestegen</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn, w = Math.abs(x.a) / max * half;
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + x.b + '. ' + K.esc(kort(x.naam)) + '</text>' +
          (x.a ? '<rect x="' + (x.a > 0 ? mid : mid - w).toFixed(1) + '" y="' + (y + 3) + '" width="' + w.toFixed(1) + '" height="13" rx="3" fill="' + (x.a > 0 ? '#204ECF' : '#F26749') + '"/>' +
            '<text x="' + (x.a > 0 ? mid + w + 4 : mid - w - 4).toFixed(1) + '" y="' + (y + 13) + '" class="w" text-anchor="' + (x.a > 0 ? 'start' : 'end') + '">' + (x.a > 0 ? '+' : '&minus;') + Math.abs(x.a) + '</text>' : '<text x="' + (mid + 4) + '" y="' + (y + 13) + '" class="w">0</text>');
      });
      uit += '<path d="M' + mid + ' ' + (top - 2) + 'V' + (H - 8) + '" stroke="#14224C" stroke-width="1.5"/>';
    } else {
      var m2 = L + (W - L) / 2, h2 = (W - L) / 2 - 20;
      leg = '<text x="' + (m2 - 6) + '" y="17" text-anchor="end" fill="#F26749">tegen</text><text x="' + (m2 + 6) + '" y="17" fill="#204ECF">voor</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn, wa = x.a / max * h2, wb = x.b / max * h2;
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + K.esc(kort(x.naam)) + '</text>' +
          '<rect x="' + (m2 - wb).toFixed(1) + '" y="' + (y + 3) + '" width="' + Math.max(1, wb).toFixed(1) + '" height="13" rx="3" fill="#F26749"/><rect x="' + m2 + '" y="' + (y + 3) + '" width="' + Math.max(1, wa).toFixed(1) + '" height="13" rx="3" fill="#204ECF"/>' +
          '<text x="' + (m2 - wb - 4).toFixed(1) + '" y="' + (y + 13) + '" class="w" text-anchor="end">' + x.b + '</text><text x="' + (m2 + wa + 4).toFixed(1) + '" y="' + (y + 13) + '" class="w">' + x.a + '</text>';
      });
      uit += '<path d="M' + m2 + ' ' + (top - 2) + 'V' + (H - 8) + '" stroke="#14224C" stroke-width="1.5"/>';
    }
    var band = ''; g.rijen.forEach(function(x, i){ if (x.naam === mijn) band = '<rect x="0" y="' + (top + i * rij) + '" width="' + W + '" height="' + rij + '" rx="5" fill="#F2D649" opacity=".45"/>'; });
    return '<figure class="kr-foto kr-grafiek"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + K.esc(a.kop) + '">' + band + leg + uit + '</svg>' +
      '<figcaption>' + (g.type === 'sterkte' ? 'De top drie is goud. De stippellijn is het gemiddelde van de divisie. ' : '') + (g.type === 'doelen' ? (g.koers ? 'Op koers: met de plek van nu haal je je doel. ' : 'Het getal is de plek in de stand. ') : '') + (band ? 'Jouw club heeft een gele achtergrond. ' : '') + '<i>Bron: Clubbaas Courant</i></figcaption></figure>';
  }
  var WOORDLIJST = Object.keys(K.WOORDEN).sort(function(a, b){ return b.length - a.length; });
  var WOORDRE = new RegExp('(^|[^A-Za-z\u00C0-\u017F-])(' + WOORDLIJST.map(function(w){ return w.replace(/[-]/g, '\\-'); }).join('|') + ')(?![A-Za-z\u00C0-\u017F])', 'gi');
  /* in al ontsnapte tekst: hoogstens vier moeilijke woorden per artikel, elk de eerste keer */
  function metWoorden(html, gebruikt){
    return html.replace(WOORDRE, function(heel, voor, w){
      var k = w.toLowerCase();
      if (gebruikt[k] || gebruikt._n >= 4) return heel;
      gebruikt[k] = 1; gebruikt._n = (gebruikt._n || 0) + 1;
      return voor + '<button type="button" class="kr-woord" data-woord="' + k + '" aria-expanded="false">' + w + '</button>';
    });
  }
  function voorleesKnop(a){ if (!K.KAN_VOORLEZEN) return ''; var aan = K.voorleesSleutel === K.artSleutel(a); return '<button type="button" class="kr-voorlees" data-voorlees="' + K.esc(K.artSleutel(a)) + '" aria-pressed="' + aan + '">' + K.ic('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', 'geluid', 16, { klasse: 'ic-effen' }) + '<span>' + (aan ? 'Stop met voorlezen' : 'Lees voor') + '</span></button>'; }
  /* artikelen (nieuwste eerst) in edities: een nieuwe editie begint bij een artikel van een andere speelronde */
  function edities(lijst){
    var oud = lijst.slice().sort(function(a, b){ return (a.t || 0) - (b.t || 0); }), uit = [], cur = null;
    oud.forEach(function(a){
      if (!cur || (a.ronde && a.ronde !== cur.ronde && a.soort !== 'column')) { cur = { ronde: a.ronde || (cur ? cur.ronde : 0), t: a.t || 0, art: [] }; uit.push(cur); }
      cur.art.unshift(a);
    });
    uit.forEach(function(e, i){ e.nr = i; });
    return uit.reverse();
  }
  function archiefBalk(l){
    var d = l.div || 1, ar = K.krantArchief[d];
    if (!ar) return '<button type="button" class="kr-archiefknop" data-archief="laad">Eerdere kranten</button>';
    var ed = edities(ar);
    return '<nav class="kr-archief" aria-label="Eerdere kranten"><span>Krant van</span>' + ed.map(function(e, i){
      var aan = K.krantEditie == null ? i === 0 : K.krantEditie === e.nr;
      return '<button type="button" data-editie="' + (i === 0 ? 'nu' : e.nr) + '" aria-pressed="' + aan + '">' + (i === 0 ? 'nieuwste' : e.ronde ? 'ronde ' + e.ronde : 'special') + '<small>' + K.dagKort(e.t) + '</small></button>';
    }).join('') + '</nav>';
  }
  /* deze week in 30 seconden: de eerste zin van de drie belangrijkste stukken */
  function kortWeek(art, oud){
    var volg = ['verslag', 'overzicht', 'voorbeschouwing', 'transfer', 'beker', 'cartoon'], uit = [], vandaag = K.C.dagVan(K.nu());
    /* 'Morgen speelt...' klopt alleen op de dag zelf, en niet meer als die ronde al gespeeld is */
    art = art.filter(function(x){ return x.soort !== 'voorbeschouwing' || !/^(Morgen|Vandaag)\b/.test(x.intro || '') || (!oud && K.C.dagVan(x.t) === vandaag && !art.some(function(v){ return (v.soort === 'verslag' || v.soort === 'overzicht') && v.t > x.t; })); });
    volg.forEach(function(s){ if (uit.length >= 3) return; var a = art.filter(function(x){ return x.soort === s && x.intro; })[0]; if (!a) return; var mz = String(a.intro).match(/^.*?[.!?](?=\s|$)/), z = mz ? mz[0] : String(a.intro); if (z && uit.indexOf(z) < 0) uit.push(z); });
    if (uit.length < 2) return '';
    return '<section class="kr-30" aria-label="' + (oud ? 'Die week' : 'Deze week') + ' in 30 seconden"><h3>' + (oud ? 'Die week' : 'Deze week') + ' in 30 seconden</h3><ol>' + uit.map(function(z){ return '<li>' + K.esc(z) + '</li>'; }).join('') + '</ol></section>';
  }
  var RUBRIEKEN = [['voor', 'Voorpagina'], ['wed', 'Wedstrijden'], ['elftal', 'Elftal van de week'], ['svw', 'Speler van de week'], ['grafiek', 'Grafiek van de week'], ['transfer', 'Transfers'], ['beker', 'Beker'], ['meer', 'Meedoen en column']];
  function rubVan(a){
    var x = a.soort;
    if (x === 'elftal' || x === 'svw' || x === 'grafiek' || x === 'transfer') return x;
    if (x === 'beker' && a.komt) return 'meer';
    if (x === 'beker' || ((x === 'verslag' || x === 'voorbeschouwing') && a.beker)) return 'beker';
    if (x === 'verslag' || x === 'overzicht' || x === 'voorbeschouwing' || x === 'fotoweek' || x === 'cartoon') return 'wed';
    return 'meer';
  }
  function inRubriek(a, k){ return k === 'nieuw' ? isNieuw(a) : k === 'vraag' ? lvOpen(a) : rubVan(a) === k; }
  /* (v748) de balk filtert ook op wat nieuw is en op wat nog een leesvraag heeft, met het aantal erbij */
  function rubBalk(lijst){
    var n = {}; lijst.forEach(function(a){ var r = rubVan(a); n[r] = (n[r] || 0) + 1; });
    var knop = function(k, naam, aantal){ return '<button type="button" data-rub="' + k + '" aria-pressed="' + (K.krantRub === k) + '">' + naam + (aantal ? ' <small>' + aantal + '</small>' : '') + '</button>'; };
    return '<nav class="kr-rub" aria-label="Kies wat je wilt lezen">' + knop('voor', 'Voorpagina') + (lijst.some(isNieuw) ? knop('nieuw', 'Nieuw', lijst.filter(isNieuw).length) : '') +
      (lijst.some(lvOpen) ? knop('vraag', 'Met leesvraag', lijst.filter(lvOpen).length) : '') +
      RUBRIEKEN.filter(function(r){ return r[0] !== 'voor' && n[r[0]]; }).map(function(r){ return knop(r[0], r[1], n[r[0]]); }).join('') + '</nav>';
  }
  function alleenSvg(h){ return String(h || '').replace(/^<figure[^>]*>/, '').replace(/<figcaption>[\s\S]*$/, '').replace(/<\/figure>\s*$/, ''); }
  function eersteZin(t){ var m = String(t || '').match(/^.*?[.!?](?=\s|$)/); return m ? m[0] : String(t || ''); }
  /* de drie vaste rubrieken op de voorpagina: de nieuwste speler, het nieuwste elftal en de nieuwste grafiek */
  function vasteRubrieken(lijst){
    var eerste = function(x){ return lijst.filter(function(a){ return a.soort === x; })[0]; }, sv = eerste('svw'), el = eerste('elftal'), gr = eerste('grafiek'), uit = '';
    var tegel = function(rub, label, a, beeld, kop, onder){ return '<button type="button" class="kr-vast-tegel kr-vast-' + rub + '" data-rub="' + rub + '"><span class="kr-vast-label">' + label + '</span><span class="kr-vast-beeld">' + beeld + '</span><b>' + K.esc(kop) + '</b><span class="kr-vast-onder">' + K.esc(onder) + '</span><i>Bekijk <small>' + K.dagKort(a.t) + '</small></i></button>'; };
    if (sv){ var nm = String(sv.kop || '').replace(/ is de speler van de week$/, ''); uit += tegel('svw', 'Speler van de week', sv, gezichtMini(nm, '#D4A93A'), nm, eersteZin(sv.intro)); }
    if (el && el.elf && el.elf.length === 11) uit += tegel('elftal', 'Elftal van de week', el, alleenSvg(elftalBeeld(el)), el.kop, el.elf.filter(function(x){ return x.club === (K.club && K.club.naam); }).length ? 'Met een speler van jouw club.' : eersteZin(el.intro));
    if (gr && gr.grafiek) uit += tegel('grafiek', 'Grafiek van de week', gr, alleenSvg(grafiekBeeld(gr)), gr.kop, gr.lv && gr.id && !((K.club && K.club.gelezen) || []).some(function(x){ return x.id === gr.id; }) ? 'Met een grafiekvraag: +' + K.R.leesGoed + ' munten.' : eersteZin(gr.intro));
    return uit ? '<section class="kr-vast" aria-label="Vaste rubrieken">' + uit + '</section>' : '';
  }
  /* (v748) drie vormen: een kaart in het rooster, de opener van de voorpagina (groot) en voluit in het leesscherm (vol).
     Een stuk zonder lopende tekst (lezersvraag, cartoon) staat altijd voluit in het rooster */
  var woordenNu = {};
  function artikelHtml(a, groot, vol){
    var dicht = !vol && (a.tekst || []).length, sl = K.esc(K.artSleutel(a));
    var beeld = '';
    if (a.clubs && a.score) beeld = '<div class="kr-uitslag">' + K.C.clubLogo(a.clubs[0], groot ? 44 : 30) + '<b>' + a.score[0] + ' - ' + a.score[1] + '</b>' + (a.pens ? '<small class="kr-ns">' + a.pens[0] + '-' + a.pens[1] + ' ns</small>' : '') + K.C.clubLogo(a.clubs[1], groot ? 44 : 30) + '</div>';
    var soort = a.soort === 'voorbeschouwing' ? (a.alle ? 'Voorbeschouwing' + (a.beker ? ' ' + a.beker : '') : a.derby ? 'Vooruitblik op de derby' : 'Vooruitblik') : a.soort === 'verslag' && a.beker ? a.beker + (a.rondeNaam ? ', ' + a.rondeNaam : '') : a.derby ? 'Derby' : a.stunt ? 'Stunt van de ronde' : a.soort === 'verslag' ? 'Wedstrijdverslag' : a.soort === 'overzicht' ? 'Speelronde ' + a.ronde : a.soort === 'beker' ? (a.beker === 'Play-offs' ? 'Play-offs' : a.komt ? 'Nieuwe indeling' : 'Beker') : a.soort === 'svw' ? 'Speler van de week' : a.soort === 'elftal' ? 'Elftal van de week' : a.soort === 'transfer' ? 'Transfermarkt' : a.soort === 'voorspel' ? 'Voorspelspel' : a.soort === 'column' ? 'Column' : a.soort === 'fotoweek' ? 'Foto van de week' : a.soort === 'poll' || a.soort === 'pollLive' ? 'Lezersvraag' : a.soort === 'cartoon' ? 'Cartoon' : a.soort === 'grafiek' ? 'Grafiek van de week' : a.soort === 'doelen' ? 'Seizoensdoelen' : a.soort === 'ziekenboeg' ? 'Ziekenboeg en schorsingen' : a.soort === 'talent' ? 'Talent van de week' : a.soort === 'vorm' ? 'In vorm, uit vorm' : a.soort === 'titel' ? 'Titelstrijd' : a.soort === 'trailer' || a.soort === 'opening' ? 'Seizoen 2' : a.soort === 'jeugdblik' ? 'Jeugddag' : a.soort === 'record' ? 'Record' : a.soort === 'regel' ? 'De regel uitgelegd' : a.soort === 'brieven' ? 'Ingezonden brieven' : a.soort === 'gerucht' ? 'Het gerucht' : 'Nieuws';
    var foto = a.soort === 'cartoon' ? cartoonBeeld(a) : a.soort === 'grafiek' || a.soort === 'doelen' ? grafiekBeeld(a) : a.hype ? hypeBeeld(a) : a.soort === 'column' ? columnBeeld(a) : a.soort === 'fotoweek' ? doelFilm(a, true) : a.soort === 'poll' || a.soort === 'pollLive' ? pollBeeld(a) : a.soort === 'overzicht' ? scoreBord(a) : a.soort === 'voorspel' ? voorspelBeeld(a) : a.soort === 'beker' ? (a.komt ? indelingBeeld(a) : a.poules ? pouleBeeld(a) : bekerBeeld(a)) : a.soort === 'elftal' ? elftalBeeld(a) : a.soort === 'voorbeschouwing' ? (a.poules ? pouleBeeld(a) : vooruitBeeld(a)) : persFoto(a), film = groot ? doelFilm(a) : '';
    /* in de opener en het leesscherm het filmpje en de foto naast elkaar; in een kaart alleen de foto (of het filmpje als er geen foto is) */
    if (a.soort === 'fotoweek') film = '';
    if (!groot && !foto && a.film) foto = doelFilm(a);
    var media = film && foto ? '<div class="kr-media">' + film + foto + '</div>' : film || foto;
    var labels = '<span class="kr-labels"><span class="kr-soort">' + soort + '</span>' + (isNieuw(a) ? '<span class="kr-nieuw">nieuw</span>' : '') + '</span>';
    var gedaan = lvKan(a) ? lvGedaan(a) : null, vraag = lvOpen(a) ? '<span class="kr-munt">' + (a.soort === 'grafiek' ? 'Grafiekvraag' : 'Leesvraag') + ': ' + lvWaard(a) + ' munten</span>' : gedaan ? '<span class="kr-gedaan">Gelezen en beantwoord</span>' : '';
    if (dicht && groot) return '<article class="kr-art kr-hoofd kr-trek">' + labels + '<h3>' + K.esc(a.kop) + '</h3>' + beeld + media + '<p class="kr-intro">' + K.esc(a.intro) + '</p>' +
      '<div class="kr-trek-voet"><button type="button" class="kr-lees-knop" data-krantopen="' + sl + '">Lees het verhaal</button>' + hypeKnop(a) + '<small>' + leesTijd(a) + ' · ' + K.dagKort(a.t) + '</small>' + vraag + '</div></article>';
    if (dicht) return '<article class="kr-art kr-dicht kr-kaart' + (gedaan ? ' kr-klaar' : '') + (a.soort === 'grafiek' || a.soort === 'doelen' ? ' kr-breed' : '') + '">' + labels + '<h3>' + K.esc(a.kop) + '</h3>' + beeld + (a.soort === 'grafiek' || a.soort === 'doelen' ? foto : '') + '<p class="kr-intro">' + K.esc(a.intro) + '</p>' +
      '<div class="kr-kaart-voet"><small class="kr-tijd">' + leesTijd(a) + ' · ' + K.dagKort(a.t) + '</small>' + vraag + '</div><button type="button" class="kr-verder" data-krantopen="' + sl + '">Lees het verhaal</button></article>';
    var mis = !gedaan && lvKan(a) && a.soort !== 'grafiek' ? lvMis(a) : null, hint = mis && mis.h >= 0 ? mis.h : -1, gb = {};
    var tekst = [a.intro].concat(a.tekst || []).map(function(p, i){ return '<p class="' + (i === 0 ? 'kr-intro' : '') + (i === hint ? ' kr-hint' : '') + '">' + metWoorden(K.esc(p), gb) + '</p>'; }).join('');
    if (vol) woordenNu = gb;
    return '<article class="kr-art' + (groot ? ' kr-hoofd' : '') + (vol ? ' kr-vol' : '') + (!groot && (a.soort === 'grafiek' || a.soort === 'doelen') ? ' kr-breed' : '') + '">' + labels + '<h3>' + K.esc(a.kop) + '</h3>' + (vol ? '<small class="kr-tijd">' + leesTijd(a) + ' · ' + K.dagKort(a.t) + '</small>' : '') + beeld + media +
      (!vol && (a.intro || (a.tekst || []).length) && !/^(poll|pollLive|voorspel|voorspelLive)$/.test(a.soort) ? voorleesKnop(a) : '') + tekst + citatenHtml(a) + mvdwHtml(a) + leesHtml(a) +
      hypeKnop(a) + (a.naarStand ? '<button type="button" class="kr-kijk" data-naar="stand">Zelf voorspellen</button>' : '') +
      (a.wed && a.film && a.film.m ? '<button type="button" class="kr-kijk" data-kijk="' + K.esc(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '|' + (+a.film.m) + '">' + (a.film.s === 'goal' ? 'Bekijk deze goal' : 'Bekijk dit moment') + '</button>' : '') +
      (a.wed ? '<button type="button" class="kr-kijk" data-kijk="' + K.esc(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '">Kijk de wedstrijd terug</button>' : '') +
      (vol ? '' : '<small class="kr-tijd">' + K.dagKort(a.t) + '</small>') + '</article>';
  }
  /* (v748) het leesscherm: een artikel in een smalle kolom met grote letters, de leesvraag eronder en hulp in de marge */
  function leesScherm(a, art){
    /* (2.2) de knop zet de schakelaar voor het hele spel om (data-letters, html.cb-ruim); daarvoor alleen de krant */
    var v22 = K.kan('2.2'), groot = v22 ? K.lettersGroot() : K.ls('cb-krant-groot') === '1', body = artikelHtml(a, true, true), tip = leesTip(a);
    var wl = Object.keys(woordenNu).filter(function(k){ return k !== '_n' && K.WOORDEN[k]; });
    var volg = lvKan(a) && lvGedaan(a) ? art.filter(function(x){ return x !== a && lvOpen(x) && (x.tekst || []).length; })[0] : null;
    return '<div class="kr-krant kr-lezen' + (groot && !v22 ? ' kr-groot' : '') + '"><div class="kr-leesbalk"><button type="button" class="kr-terug" data-krantopen="' + K.esc(K.artSleutel(a)) + '">' + K.ic('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'eerder', 16) + 'Terug naar de krant</button>' +
      '<span>' + voorleesKnop(a) + '<button type="button" class="kr-grootknop" ' + (v22 ? 'data-letters' : 'data-krantgroot') + ' aria-pressed="' + groot + '">' + (groot && !v22 ? 'Kleinere letters' : 'Grotere letters') + '</button></span></div>' +
      '<div class="kr-leesblad"><div class="kr-leeskolom">' + body + (volg ? '<button type="button" class="kr-volgende" data-krantopen="' + K.esc(K.artSleutel(volg)) + '"><small>Volgende artikel met een leesvraag · ' + lvWaard(volg) + ' munten</small>' + K.esc(volg.kop) + '</button>' : '') + '</div>' +
      '<aside class="kr-leeszij"><section class="kr-tip"><span>leestip</span><h3>' + tip[0] + '</h3><p>' + tip[1] + '</p></section>' +
      (wl.length ? '<section><h3>Woorden uit dit artikel</h3><dl class="kr-woorden">' + wl.map(function(k){ return '<div><dt>' + K.esc(k) + '</dt><dd>' + K.esc(K.WOORDEN[k]) + '</dd></div>'; }).join('') + '</dl></section>' : '') + '</aside></div></div>';
  }
  /* (v721) een artikel is nieuw als het verscheen na je vorige bezoek aan de krant (niet bij je allereerste bezoek, niet in het archief) */
  function isNieuw(a){ var v = K.krantVorig; return !!(v && a && a.id && a.t > v && !a.live && !/^(pollLive|voorspelLive)$/.test(a.soort) && K.krantEditie == null); }
  function tekenKrant(){
    var l = K.ligaNu(), kijk = !!l.kijk, sp = K.spoiler('competitie') || K.spoiler('beker');
    if (sp){ K.$('cb-krant').innerHTML = '<div style="max-width:640px">' + muur(sp, 'De krant') + '</div>'; return; }
    var ar = K.krantArchief[l.div || 1], ed = ar && K.krantEditie != null ? edities(ar).filter(function(x){ return x.nr === K.krantEditie; })[0] : null;
    if (!ed) K.krantEditie = null;
    var oud = !!ed, alle = K.zonderLente(ed ? ed.art : l.krant), kort = K.zonderLente(l.nieuws), top = (l.topscorers || []).slice(0, 5);
    var cijfers = alle.filter(function(a){ return a.soort === 'cijfers'; })[0], art = alle.filter(function(a){ return a.soort !== 'cijfers'; });
    var lv = kijk || oud ? null : liveVoorspel(l), lp = kijk || oud ? null : livePoll(l);
    K.krantLijst = art.concat(lp ? [lp] : [], lv ? [lv] : []);
    var balkLijst = K.krantLijst;
    /* (v748) staat er een artikel open, dan toont de krant alleen het leesscherm */
    var leesA = K.krantLijst.filter(function(a){ return K.krantOpen[K.artSleutel(a)] && (a.tekst || []).length; })[0];
    if (leesA && leesA.hype) K.ls('cb-hype-' + leesA.hype, '1');
    if (leesA){ K.$('cb-krant').innerHTML = leesScherm(leesA, art); return; }
    if (K.krantRub !== 'voor' && !balkLijst.some(function(a){ return inRubriek(a, K.krantRub); })) K.krantRub = 'voor';
    var voor = K.krantRub === 'voor', vast = voor ? vasteRubrieken(art) : '', hoofd, rest;
    if (voor){
      /* de dag voor een speelronde opent de krant met de voorbeschouwing, tot de wedstrijden gespeeld zijn */
      /* (v721) is er nieuw nieuws, dan opent de voorpagina met het nieuwste artikel dat als hoofdartikel kan */
      var nieuwHoofd = art.filter(function(a){ return isNieuw(a) && !/^(poll|pollLive|voorspel|voorspelLive|cartoon|svw|elftal|grafiek)$/.test(a.soort); })[0];
      hoofd = nieuwHoofd || (art[0] && art[0].alle && art[0].om > K.nu() ? art[0] : null) || art.filter(function(a){ return a.soort === 'verslag'; })[0] || art[0];
      /* wat een vaste rubriek heeft, staat niet nog eens tussen het nieuws; het nieuwe nieuws staat vooraan */
      rest = art.filter(function(a){ return a !== hoofd && !(vast && /^(svw|elftal|grafiek)$/.test(a.soort)); });
      if (lp) rest.unshift(lp);
      if (lv) rest.unshift(lv);
      rest = rest.filter(isNieuw).concat(rest.filter(function(a){ return !isNieuw(a); }));
      /* de aanloop naar seizoen 2 zakt een week lang niet weg, tenzij je het artikel al opende: het ruilt dan van plek met een ander artikel */
      rest.filter(function(a){ return a.hype && K.nu() - a.t < 7 * 864e5 && K.ls('cb-hype-' + a.hype) !== '1' && rest.indexOf(a) > 2; }).forEach(function(a, i){ rest.splice(rest.indexOf(a), 1); rest.splice(2 + i, 0, a); });
    } else {
      var inRub = balkLijst.filter(function(a){ return inRubriek(a, K.krantRub); });
      hoofd = inRub.filter(function(a){ return !a.live; })[0] || inRub[0]; rest = inRub.filter(function(a){ return a !== hoofd; });
    }
    var alles = K.krantAlles || oud || !voor;
    var editie = oud ? ed.ronde : (l.ronde || 0);
    K.$('cb-krant').innerHTML = '<div class="kr-krant"><header class="kr-kop"><p class="kr-boven"><span>' + divKeuze('krant') + '</span><span>' + krantDatum(K.nu()) + (K.krantArchief[l.div || 1] ? '' : ' <span class="kr-archiefstuk"><span class="kr-archiefpunt" aria-hidden="true">·\u00a0</span><button type="button" class="kr-archiefknop kr-archieflink" data-archief="laad">Eerdere kranten</button></span>') + '</span><span>' + (editie ? 'editie ' + editie : 'seizoensspecial') + (oud ? '' : ' · seizoen ' + (l.seizoen || 1)) + '</span></p>' +
      '<h2>De Clubbaas Courant</h2><p class="kr-motto">' + (oud ? 'uit het archief: de krant na speelronde ' + ed.ronde : 'het laatste nieuws uit ' + 'de ' + K.C.divNaam(l.div || 1)) + '</p>' + toeschouwer(l) + (K.krantArchief[l.div || 1] ? archiefBalk(l) : '') + '</header>' + (kijk || oud ? '' : leesBalk(art)) + (art.length ? rubBalk(balkLijst) : '') +
      (hoofd ? '<div class="kr-blad"><div class="kr-links">' + artikelHtml(hoofd, true) + (voor ? vast : '') + (rest.length ? '<div class="kr-meer"><h3>' + (voor ? 'Meer uit de krant' : 'Meer in deze rubriek') + '</h3><small>' + rest.length + (rest.length === 1 ? ' artikel' : ' artikelen') + '</small></div><div class="kr-kolommen">' + (alles ? rest : rest.slice(0, 6)).map(function(a){ return artikelHtml(a, false); }).join('') + '</div>' +
        (rest.length > 6 && !oud && voor ? '<button type="button" class="kr-kijk kr-alles" id="cbKrantAlles">' + (K.krantAlles ? 'Alleen het nieuwste' : 'Eerder in de krant: nog ' + (rest.length - 6) + ' artikelen') + '</button>' : '') : '') + '</div>' +
        '<aside class="kr-zij">' + (kijk || oud ? '' : leesRoute(art)) + (voor && !kijk && !oud ? jouwKrant(l) : '') + (voor ? kortWeek(art, oud) : '') + (oud ? '' : '<section><h3>Kort nieuws</h3><ul class="kr-kort">' + kort.slice(0, 10).map(function(n){ return '<li><b>' + (NIEUWSSOORT[n.s] || 'Nieuws') + '</b> ' + K.esc(n.tekst) + '</li>'; }).join('') + '</ul></section>') +
        (cijfers && cijfers.rijen && cijfers.rijen.length ? '<section><h3>' + K.esc(cijfers.kop) + '</h3><dl class="kr-cijfers">' + cijfers.rijen.map(function(c){ return '<div><dt>' + K.esc(c.l) + '</dt><dd><b>' + K.esc(c.w) + '</b>' + K.esc(c.c) + '</dd></div>'; }).join('') + '</dl></section>' : '') +
        (oud ? '' : persRuimte(l, kijk)) +
        (top.length && !oud ? '<section><h3>Topscorers</h3><ol class="kr-top">' + top.map(function(x){ return '<li><span>' + K.esc(x.naam) + ' <small>' + K.esc(x.club) + '</small></span><b>' + x.g + '</b></li>'; }).join('') + '</ol></section>' : '') + '</aside></div>' :
        '<p class="kr-leeg">De eerste krant verschijnt na de eerste speelronde. Dan lees je hier het verslag van de topper, een overzicht van de ronde en het bekernieuws.</p>') +
      '</div>';
  }
  /* het nieuws uit de divisie, als een sportkrant */
  var NIEUWSSOORT = { derby: 'Derby', talent: 'Talent', svw: 'Speler van de week', uitslag: 'Uitslag', stunt: 'Stunt', hattrick: 'Hattrick', rood: 'Rood', transfer: 'Transfer', legende: 'Legende', koploper: 'Koploper', beker: 'Beker', playoff: 'Play-offs', programma: 'Programma' };
  function nieuwsLijst(lijst, max){
    return '<ul class="cb-krant">' + lijst.slice(0, max).map(function(n){ var d = new Date(n.t); return '<li class="' + K.esc(n.s) + '"><span class="cb-krantsoort">' + (NIEUWSSOORT[n.s] || 'Nieuws') + '</span><p>' + K.esc(n.tekst) + '</p><small>' + K.DAGKORT[d.getDay()] + ' ' + d.getDate() + ' ' + K.MAANDKORT[d.getMonth()] + '</small></li>'; }).join('') + '</ul>';
  }
  function nieuwsKaart(l){
    var n = K.zonderLente(l.nieuws);
    return '<div class="cb-kaart"><div class="cb-rij"><h2>Divisienieuws</h2><button type="button" class="cb-link" data-naar="krant">lees de krant</button></div>' + (n.length ? nieuwsLijst(n, 12) : '<p class="cb-klein" style="margin:0">Nog geen nieuws. Na de volgende speelronde staat hier wat er gebeurde in je divisie.</p>') + '</div>';
  }
  /* de seizoensgrafiek: de plek na elke speelronde. Je eigen club in koraal, de koploper in goud, de rest grijs */
  function verloopKaart(l){
    var v = l.verloop; if (!v || !v.rondes || v.rondes.length < 2) return '';
    var st = l.clubs || [], n = st.length, R2 = v.rondes.length, mijn = (st.filter(function(x){ return x.jij; })[0] || {}).naam, kop = st[0] && st[0].naam;
    var B = 320, H = 150, L = 22, T = 8, W = B - L - 10, HH = H - T - 20;
    var x = function(i){ return (L + (R2 === 1 ? 0 : i / (R2 - 1) * W)).toFixed(1); }, y = function(p){ return (T + (n <= 1 ? 0 : (p - 1) / (n - 1) * HH)).toFixed(1); };
    var raster = '';
    [1, Math.ceil(n / 2), n].forEach(function(p){ raster += '<text x="' + (L - 5) + '" y="' + (+y(p) + 3) + '" text-anchor="end">' + p + '</text>'; });
    v.rondes.forEach(function(r, i){ if (i === 0 || i === R2 - 1 || (R2 > 8 && i % Math.ceil(R2 / 6) === 0)) raster += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + r + '</text>'; });
    var namen = Object.keys(v.namen).filter(function(nm){ return st.some(function(c){ return c.naam === nm; }); });
    namen.sort(function(a, b){ return (a === mijn) - (b === mijn) || (a === kop) - (b === kop); });
    var paden = namen.map(function(nm){
      var p = v.namen[nm], d = '', klasse = nm === mijn ? 'mijn' : nm === kop ? 'kop' : '';
      p.forEach(function(pl, i){ if (pl) d += (d ? 'L' : 'M') + x(i) + ' ' + y(pl); });
      var eind = p[p.length - 1];
      return '<g class="' + klasse + '"><title>' + K.esc(nm) + ': nu ' + (eind || '?') + 'e</title><path d="' + d + '"/>' + (klasse && eind ? '<circle cx="' + x(p.length - 1) + '" cy="' + y(eind) + '" r="3"/>' : '') + '</g>';
    }).join('');
    var mp = mijn && v.namen[mijn], beste = mp ? Math.min.apply(null, mp.filter(Boolean)) : 0, slechtste = mp ? Math.max.apply(null, mp.filter(Boolean)) : 0;
    return '<div class="cb-kaart cb-verloop"><div class="cb-rij"><h2>Zo liep het seizoen</h2><span class="cb-klein">plek na elke ronde</span></div>' +
      '<svg viewBox="0 0 ' + B + ' ' + H + '" role="img" aria-label="Seizoensgrafiek' + (mp ? ': ' + K.esc(mijn) + ' stond het hoogst ' + beste + 'e en het laagst ' + slechtste + 'e' : '') + '"><g class="as">' + raster + '</g><g class="lijnen">' + paden + '</g></svg>' +
      '<p class="cb-legenda cb-verloopleg">' + (mp ? '<span><i class="mijn"></i>' + K.esc(mijn) + ' (hoogst ' + beste + 'e, laagst ' + slechtste + 'e)</span>' : '') + (kop && kop !== mijn ? '<span><i class="kop"></i>' + K.esc(kop) + ', de koploper</span>' : '') + '</p>' +
      (v.punten ? '<button type="button" class="cb-knop cb-koraal cb-smal" data-verloopspeel="1">Speel de stand af</button>' : '') + '</div>';
  }
  /* de stand als film. De plek per ronde wordt hier opnieuw bepaald uit de punten van de clubs die nu in de divisie
     spelen (zo kunnen twee clubs nooit dezelfde plek hebben, ook niet als er clubs bij kwamen of weggingen). Een stap
     duurt langer dan het schuiven, zodat de rijen altijd stilstaan voor de volgende ronde. */
  function speelVerloop(){
    var l = K.ligaNu(), v = l.verloop; if (!v || !v.punten || !v.rondes || v.rondes.length < 2) return;
    var per = {}; (l.clubs || []).forEach(function(c){ per[c.naam] = c; });
    var namen = (l.clubs || []).map(function(c){ return c.naam; }), n = namen.length, R2 = v.rondes.length, RIJ = 30;
    if (!n) return;
    var STAP = Math.max(650, Math.min(1300, 17000 / R2)), SCHUIF = Math.round(STAP * 0.6);
    /* per ronde: punten en plek van elke club; zonder gegevens (nog niet in de divisie) telt de club als 0 punten */
    var pt = [], plek = [];
    for (var r = 0; r < R2; r++){
      var p = namen.map(function(nm){ var a = v.punten[nm]; if (r === R2 - 1 && per[nm].p != null) return +per[nm].p; return a && a[r] != null ? +a[r] : (r && pt[r - 1] ? pt[r - 1][namen.indexOf(nm)] : 0); });
      var oud = r ? plek[r - 1] : namen.map(function(x, k){ return k; });
      var sv = namen.map(function(nm){ var a = v.namen[nm]; return a && a[r] ? a[r] : 99; });
      var volg = namen.map(function(x, k){ return k; }).sort(function(a, b){ return p[b] - p[a] || (r === R2 - 1 ? a - b : sv[a] - sv[b] || oud[a] - oud[b]); });
      var pl = []; volg.forEach(function(k, q){ pl[k] = q; });
      pt.push(p); plek.push(pl);
    }
    var maxPt = Math.max(1, Math.max.apply(null, pt[R2 - 1]));
    var d = document.createElement('dialog'); d.className = 'cb-update cb-race'; d.setAttribute('aria-labelledby', 'cbRaceKop');
    d.style.setProperty('--schuif', SCHUIF + 'ms');
    d.innerHTML = '<p class="cb-update-sub">zo liep het seizoen</p><h2 id="cbRaceKop">' + K.esc(K.C.divNaam(l.div || 1)) + '</h2>' +
      '<div class="cb-racekop"><b class="cb-racestand" aria-live="polite"></b><span class="cb-raceteller"></span></div>' +
      '<div class="cb-racetijd"><i></i></div>' +
      '<div class="cb-racebaan" style="height:' + (n * RIJ) + 'px">' + namen.map(function(nm, k){
        var c = per[nm];
        return '<div class="cb-racerij' + (c.jij ? ' mijn' : '') + '" data-race="' + k + '" style="transform:translateY(' + (k * RIJ) + 'px);--kl:' + K.esc(c.k1 || '#83A5F2') + '"><b class="cb-raceplek">' + (k + 1) + '</b>' + K.C.clubLogo(c, 22) +
          '<span class="cb-racebalk"><i></i><span class="cb-racenaam">' + K.esc(nm) + '</span></span><em class="cb-racept">0</em><span class="cb-racepijl" aria-hidden="true"></span></div>';
      }).join('') + '</div>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-rand" data-racepauze="1">Pauze</button><button type="button" class="cb-knop cb-rand" data-racenog="1">Opnieuw</button><button type="button" class="cb-knop cb-koraal" data-racedicht="1">Sluiten</button></div>';
    document.body.appendChild(d);
    var rijen = [].slice.call(d.querySelectorAll('[data-race]')), kop = d.querySelector('.cb-racestand'), tel = d.querySelector('.cb-raceteller'), tijd = d.querySelector('.cb-racetijd i'), pauzeKnop = d.querySelector('[data-racepauze]');
    var klok = 0, nu = -1, loopt = false, telAnim = 0, stil = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function zet(r, direct){
      var vorig = nu; nu = r;
      if (direct){ d.classList.add('cb-racedirect'); void d.offsetHeight; }
      rijen.forEach(function(el, k){
        var q = plek[r][k], van = vorig >= 0 ? plek[vorig][k] : q;
        el.style.transform = 'translateY(' + (q * RIJ) + 'px)';
        el.querySelector('.cb-raceplek').textContent = q + 1;
        el.querySelector('.cb-racebalk i').style.width = (pt[r][k] / maxPt * 100).toFixed(1) + '%';
        el.classList.toggle('kop', q === 0);
        var pijl = el.querySelector('.cb-racepijl');
        pijl.className = 'cb-racepijl' + (direct || vorig < 0 || q === van ? '' : q < van ? ' op' : ' neer');
        pijl.innerHTML = direct || vorig < 0 || q === van ? '' : q < van ? K.ic('▲', 'op', 16) : K.ic('▼', 'neer', 16);
      });
      /* de punten tellen mee op met het schuiven */
      cancelAnimationFrame(telAnim);
      var van0 = vorig >= 0 && !direct ? pt[vorig] : pt[r], t0 = performance.now();
      var telStap = function(t){
        var f = direct ? 1 : Math.min(1, (t - t0) / SCHUIF);
        rijen.forEach(function(el, k){ el.querySelector('.cb-racept').textContent = Math.round(van0[k] + (pt[r][k] - van0[k]) * f); });
        if (f < 1) telAnim = requestAnimationFrame(telStap);
      };
      telAnim = requestAnimationFrame(telStap);
      if (direct){ void d.offsetHeight; d.classList.remove('cb-racedirect'); }
      kop.textContent = 'Na speelronde ' + v.rondes[r];
      tel.textContent = (r + 1) + ' van ' + R2 + (r === R2 - 1 ? ' · de stand van nu' : '');
      tijd.style.width = ((r + 1) / R2 * 100).toFixed(1) + '%';
    }
    function stop(){ clearTimeout(klok); loopt = false; pauzeKnop.textContent = nu >= R2 - 1 ? 'Pauze' : 'Verder'; pauzeKnop.disabled = nu >= R2 - 1; }
    function verder(){
      loopt = true; pauzeKnop.textContent = 'Pauze'; pauzeKnop.disabled = false;
      var stap = function(){ if (nu >= R2 - 1){ stop(); return; } zet(nu + 1); klok = setTimeout(stap, nu === R2 - 1 ? 0 : STAP); };
      klok = setTimeout(stap, nu < 0 ? 0 : STAP);
    }
    function speel(){ clearTimeout(klok); nu = -1; zet(0, true); if (stil){ zet(R2 - 1, true); stop(); return; } nu = 0; klok = setTimeout(verder, 900); }
    var dicht = function(){ clearTimeout(klok); cancelAnimationFrame(telAnim); if (d.open) d.close(); d.remove(); };
    d.addEventListener('cancel', function(){ clearTimeout(klok); cancelAnimationFrame(telAnim); setTimeout(function(){ d.remove(); }, 0); });
    d.addEventListener('click', function(e){
      if (e.target.closest('[data-racedicht]') || e.target === d) dicht();
      else if (e.target.closest('[data-racenog]')) speel();
      else if (e.target.closest('[data-racepauze]')){ if (loopt) stop(); else if (nu < R2 - 1) verder(); }
    });
    d.showModal(); speel();
  }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-verloopspeel]')) speelVerloop(); });
  /* de laatste rondes: wat kan er nog? Alleen op punten: gelijk eindigen telt als "kan nog" */
  function spanningKaart(l){
    var tot = l.rondes || K.rondes(), rest = tot - (l.ronde || 0);
    if (rest < 1 || rest > 3 || !l.clubs || l.playoff) return '';
    var echt = l.clubs.filter(function(x){ return !x.bot; }), ne = echt.length, div = l.div || 1;
    if (ne < 2) return '';
    /* wedstrijden die een club nog speelt: in een divisie met een oneven aantal is soms een club vrij; dan rekenen we ruim */
    var max = function(c){ return c.p + 3 * rest; };
    var info = echt.map(function(c){
      var boven = echt.filter(function(o){ return o !== c && o.p > max(c); }).length;   /* zeker boven je */
      var onder = echt.filter(function(o){ return o !== c && max(o) < c.p; }).length;   /* zeker onder je */
      return { c: c, best: boven + 1, slechtst: ne - onder };
    });
    var zin = [], mijn = info.filter(function(x){ return x.c.jij; })[0];
    var kampKan = info.filter(function(x){ return x.best === 1; });
    if (kampKan.length === 1 && kampKan[0].slechtst === 1) zin.push('<b>' + K.esc(kampKan[0].c.naam) + '</b> is zeker kampioen van de ' + K.esc(K.C.divNaam(div)) + '!');
    else zin.push('Kampioen kan nog worden: ' + kampKan.map(function(x){ return '<b>' + K.esc(x.c.naam) + '</b>'; }).join(', ') + '.');
    if (div > 1){
      var zekerOp = info.filter(function(x){ return x.slechtst <= K.R.promotie; });
      if (zekerOp.length) zin.push('Zeker van promotie: ' + zekerOp.map(function(x){ return K.esc(x.c.naam); }).join(', ') + '.');
    }
    var nN = l.krimp ? l.krimp.omlaag : div < (l.divisies || 1) ? K.R.promotie : 0;
    if (nN){
      var zekerNeer = info.filter(function(x){ return x.best > ne - nN; });
      var gevaar = info.filter(function(x){ return x.best <= ne - nN && x.slechtst > ne - nN; });
      if (zekerNeer.length) zin.push((l.krimp ? 'Gaan zeker een divisie omlaag: ' : 'Zeker gedegradeerd: ') + zekerNeer.map(function(x){ return K.esc(x.c.naam); }).join(', ') + '.');
      if (gevaar.length) zin.push((l.krimp ? 'Kunnen nog een divisie omlaag gaan: ' : 'Kan nog degraderen: ') + gevaar.map(function(x){ return K.esc(x.c.naam); }).join(', ') + '.');
    }
    var eigen = '';
    if (mijn){
      var b = mijn.best, s = mijn.slechtst;
      eigen = '<p class="cb-spanning-jij">Jouw club eindigt ' + (b === s ? 'zeker als <b>' + b + 'e</b>' : 'ergens tussen <b>' + b + 'e</b> en <b>' + s + 'e</b>') + ' van de echte clubs.' +
        (div > 1 && b <= K.R.promotie && s > K.R.promotie ? ' Promotie zit er nog in!' : '') + (div > 1 && s <= K.R.promotie ? ' Je promoveert sowieso.' : '') +
        (nN && s > ne - nN && b <= ne - nN ? ' Pas op: je kunt nog een divisie omlaag gaan.' : '') + '</p>';
    }
    return '<div class="cb-kaart cb-spanning"><div class="cb-rij"><h3>' + (rest === 1 ? 'De laatste ronde!' : 'Nog ' + rest + ' rondes') + '</h3><span class="cb-klein">wat kan er nog?</span></div>' + eigen +
      '<ul>' + zin.map(function(z){ return '<li>' + z + '</li>'; }).join('') + '</ul><p class="cb-klein" style="margin:0">Alleen op punten gerekend: eindig je gelijk, dan beslist het doelsaldo.</p></div>';
  }
  function topscorersKaart(l){
    var t = l.topscorers || [];
    if (!t.length) return '';
    return '<div class="cb-kaart"><h3>Topscorers</h3><table class="cb-tabel cb-topscorers"><thead><tr><th>#</th><th>Speler</th><th class="r" title="doelpunten">Goals</th><th class="r" title="assists">Assists</th></tr></thead><tbody>' +
      t.map(function(x, i){ var mijn = x.club === K.club.naam; return '<tr' + (mijn ? ' class="mijn"' : '') + '><td>' + (i + 1) + '</td><td><b>' + K.esc(x.naam) + '</b><small class="cb-klein" style="display:block">' + K.esc(x.club) + (x.huur ? ' &middot; verhuurd aan ' + K.esc(x.huur) : '') + '</small></td><td class="r"><b>' + x.g + '</b></td><td class="r">' + x.a + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  /* jouw bekerwedstrijden (Klassenbeker, Supercup, Kerstbeker) als rijen voor de agenda (mijnProgramma) */
  function bekerRijen(l){
    var rijen = [];
    function rij(r){ rijen.push(r); }
    /* Klassenbeker: jouw wedstrijden uit het schema */
    if (l.beker) l.beker.rondes.forEach(function(r){ r.wedstrijden.forEach(function(w){
      var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
      if (!ikA && !ikB) return;
      if (!w.b){ rij({ soort: 'Klassenbeker', kleur: '#EA9836', ronde: r.naam, vrij: true, t: w.door ? 0 : l.beker.volgende }); return; }
      rij({ soort: 'Klassenbeker', kleur: '#EA9836', ronde: r.naam, t: w.s || w.door ? 0 : l.beker.volgende, tegen: ikA ? w.b : w.a, thuis: ikA,
        s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door: w.door ? (w.door === (ikA ? 'a' : 'b')) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '', walk: w.walk });
    }); });
    function troostRij(w, soort, kleur, volgende){
      if (!w) return;
      var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
      if ((!ikA && !ikB) || !w.a || !w.b) return;
      rij({ soort: soort, kleur: kleur, ronde: 'troostfinale', troost: true, t: w.s || w.door ? 0 : volgende, tegen: ikA ? w.b : w.a, thuis: ikA,
        s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door: w.door ? (w.door === (ikA ? 'a' : 'b')) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '' });
    }
    if (l.beker) troostRij(l.beker.troost, 'Klassenbeker', '#EA9836', troostTijd(l.beker.volgende));
    /* Supercup */
    var su = l.supercup;
    if (su && (su.a.jij || su.b.jij)) rij({ soort: 'Supercup', kleur: '#83A5F2', ronde: 'Supercup', t: su.klaar ? 0 : su.t, tegen: su.a.jij ? su.b : su.a, thuis: su.a.jij,
      s: su.s ? (su.a.jij ? su.s : [su.s[1], su.s[0]]) : null, door: su.winnaar ? (su.winnaar === (su.a.jij ? 'a' : 'b')) : null, kijk: su.klaar && su.dag ? su.dag + '|0|0' : '' });
    /* Kerstbeker: na de loting jouw poulewedstrijden en de knock-outdagen, daarvoor alleen de data */
    var k = l.kerst, ks = K.kerstStraks();
    if (k){
      k.groepen.forEach(function(g){ if (!g.mijn) return; g.wedstrijden.forEach(function(w){
        var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
        if (!ikA && !ikB) return;
        rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: 'poule ' + g.naam + ', ronde ' + w.ronde, t: w.s ? 0 : w.t, tegen: ikA ? w.b : w.a, thuis: ikA, s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '' });
      }); });
      k.ko.forEach(function(r){ r.wedstrijden.forEach(function(w){
        var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
        if (!ikA && !ikB) return;
        rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: r.naam, t: w.s || w.door ? 0 : k.volgende, tegen: ikA ? w.b : w.a, thuis: ikA, s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door: w.door ? (w.door === (ikA ? 'a' : 'b')) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '' });
      }); });
      troostRij(k.troost, 'Kerstbeker', '#F26749', k.volgende);
      (k.nog || []).forEach(function(n){ if (n.t > K.nu()) rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: n.naam, t: n.t, open: 'als je doorgaat' }); });
    } else if (ks){
      ks.dagen.forEach(function(t, i){
        var ko = ks.dagen.length - i;
        rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: i < 3 ? 'poule, ronde ' + (i + 1) : ko <= 4 ? ['finale', 'halve finale', 'kwartfinale', 'achtste finale'][ko - 1] : 'rustdag', t: t, open: i < 3 ? 'loting ' + K.lotTekst(ks.loting) : 'als je doorgaat', rust: i >= 3 && ko > 4 });
      });
    }
    if (l.lente && window.CBLENTE) CBLENTE.rijen(l).forEach(rij);
    return rijen.filter(function(r){ return !r.rust; });
  }
  function bekerLi(r, isEerst){
    var verstop = !!K.spoiler('beker');
      var ronde = '<span class="cb-pr-beker" style="--bk:' + r.kleur + '">' + K.bekerIcoon(16, r.kleur, r.soort === 'Play-offs' ? 'playoffs' : '') + '</span>';
      var naam = '<b>' + (r.vrij ? 'Vrij, je gaat door' : r.tegen ? K.esc(r.tegen.naam) : K.esc(r.open || 'nog niet bekend')) + '</b><small class="cb-klein">' + K.esc(r.soort) + ', ' + K.esc(r.ronde) + '</small>';
      var tegen = '<span class="tegen">' + (r.tegen && r.tegen.logo ? K.C.clubLogo(r.tegen, 22) : '<i class="cb-pr-stip"></i>') + '<span class="cb-pr-naam">' + naam + '</span></span>';
      var waar = r.tegen ? '<span class="cb-pr-waar' + (r.thuis ? ' thuis' : '') + '">' + (r.thuis ? 'thuis' : 'uit') + '</span>' : '';
      if (r.t) return '<li class="' + (isEerst ? 'volgende' : 'later') + '">' + ronde + '<span class="wanneer"><b>' + K.dagKort(r.t) + '</b>' + K.uurTekst(r.t) + '</span>' + tegen + '<span class="uit">' + waar + (isEerst ? '<span class="cb-pr-aftel" data-eind="' + r.t + '">' + K.duur(r.t - K.nu()) + '</span>' : '') + '</span></li>';
      var uk = r.s ? (r.s[0] > r.s[1] ? 'w' : r.s[0] < r.s[1] ? 'v' : r.door === true ? 'w' : r.door === false ? 'v' : 'g') : '';
      var score = r.walk ? '<span class="cb-pr-score leeg">door</span>' : !r.s ? '' : verstop ? '<button type="button" class="cb-pr-score leeg" data-kijk="' + K.esc(r.kijk) + '">kijk</button>' :
        '<button type="button" class="cb-pr-score ' + uk + '" data-kijk="' + K.esc(r.kijk) + '" aria-label="Terugkijken: ' + r.s[0] + '-' + r.s[1] + '">' + r.s[0] + '-' + r.s[1] + '</button>';
      return '<li class="gespeeld">' + ronde + '<span class="wanneer"><b>' + (r.vrij ? 'vrij' : verstop || !r.s ? 'gespeeld' : r.door === true ? (r.troost ? 'derde' : 'door') : r.door === false ? (r.troost ? 'vierde' : 'eruit') : ({ w: 'winst', g: 'gelijk', v: 'verlies' })[uk]) + '</b></span>' + tegen + '<span class="uit">' + waar + score + '</span></li>';
  }
  /* de Kerstbeker aankondigen voordat de loting er is */
  function kerstAankondiging(){
    var ks = K.kerstStraks();
    if (!ks || (K.liga && K.liga.kerst)) return '';
    var d = ks.dagen, ko = d.slice(3), koNaam = ['finale', 'halve finale', 'kwartfinale', 'achtste finale'];
    return '<div class="cb-kaart cb-kerst"><div class="cb-rij"><h2>' + K.bekerIcoon(22, '#F26749') + ' Kerstbeker</h2><span class="cb-klein">loting ' + K.lotTekst(ks.loting) + '</span></div>' +
      '<p class="cb-bk-status">In de kerstvakantie (' + K.dagKort(Date.parse(ks.v[0] + 'T12:00:00Z')) + ' tot en met ' + K.dagKort(ks.eind) + ') ligt de competitie stil. Dan speelt iedereen de Kerstbeker.</p>' + K.lotKlok(ks) +
      '<ul class="cb-kp-plan"><li><b>Loting</b><span>' + K.lotTekst(ks.loting) + ': alle clubs naar sterkte verdeeld over poules van vier</span></li>' +
      '<li><b>Poules</b><span>' + d.slice(0, 3).map(K.dagKort).join(', ') + ', om 12.00</span></li>' +
      '<li><b>Knock-out</b><span>' + ko.map(function(t, i){ return (koNaam[ko.length - 1 - i] || 'ronde ' + (i + 1)) + ' ' + K.dagKort(t); }).join(', ') + '</span></li></ul>' +
      '<p class="cb-klein">Elke club speelt drie poulewedstrijden; uit elke poule gaan de nummers 1 en 2 door naar de knock-out. De winnaar krijgt ' + K.R.kerstWinst + ' munten en de Kerstbeker in de prijzenkast.</p></div>';
  }
  /* wat de klas koos: een balk in drie delen (thuis, gelijk, uit), met de uitslag gemarkeerd als die er is */
  function klasBalk(n, t, u, uit, mijn){
    var tot = (n[0] || 0) + (n[1] || 0) + (n[2] || 0); if (!tot) return '';
    var lab = [t, 'gelijk', u], k3 = ['1', 'X', '2'];
    return '<div class="kr-klas" role="img" aria-label="' + K.esc(k3.map(function(k, i){ return lab[i] + ' ' + Math.round(100 * n[i] / tot) + ' procent'; }).join(', ')) + '">' + k3.map(function(k, i){
      if (!n[i]) return '';
      var p = Math.round(100 * n[i] / tot);
      return '<span class="kr-klas-deel d' + i + (uit === k ? ' raak' : '') + (mijn === k ? ' mijn' : '') + '" style="flex-grow:' + n[i] + '"><b>' + k + '</b>' + (p >= 12 ? '<small>' + p + '%</small>' : '') + '</span>';
    }).join('') + '</div>';
  }
  /* de keuzes van de andere clubs: zonder je eigen keuze */
  function anderen(n, mijn){ var x = n.slice(), i = ['1', 'X', '2'].indexOf(mijn); if (i >= 0 && x[i] > 0) x[i]--; return x; }
  /* het voorspelspel in de krant: per wedstrijd de uitslag en wat de clubs kozen */
  function voorspelBeeld(a){
    if (!a.vsp || !a.vsp.length) return '';
    var live = !!a.live;
    return '<div class="kr-vsp"><div class="kr-vsp-kop"><span>' + (live ? 'Zo voorspellen de andere clubs' : 'Zo voorspelden de clubs') + '</span><small>' + a.deed + (live ? (a.deed === 1 ? ' club' : ' clubs') : ' deden mee') + '</small></div><ul>' + a.vsp.map(function(x){
      var s = x.s || [];
      return '<li><div class="kr-vsp-wed">' + [[x.tk, x.t, s[0], s[0] > s[1]], [x.uk, x.u, s[1], s[1] > s[0]]].map(function(c){ return '<div class="kr-vsp-club' + (c[3] ? ' won' : '') + '">' + K.C.clubLogo(c[0], 16) + '<span>' + K.esc(c[1]) + '</span>' + (c[2] != null ? '<b>' + c[2] + '</b>' : '') + '</div>'; }).join('') + '</div>' +
        (x.tot ? klasBalk(x.n, x.t, x.u, x.uit) : '<div class="kr-vsp-leeg">nog geen voorspellingen</div>') +
        (live ? '' : '<small class="kr-vsp-goed">' + (x.goed === x.tot ? 'iedereen goed' : x.goed ? x.goed + ' van de ' + x.tot + ' goed' : 'niemand goed') + '</small>') + '</li>';
    }).join('') + '</ul><div class="kr-vsp-uitleg"><p><span><i class="d0"></i>thuis</span><span><i class="d1"></i>gelijk</span><span><i class="d2"></i>uit</span></p>' + (live ? '' : '<p><span><i class="raak"></i>goud omrand: de uitslag</span></p>') + '</div></div>';
  }
  /* een artikel in de krant met de voorspellingen van de andere clubs voor de komende ronde, live uit de stand */
  function liveVoorspel(l){
    var v = l && l.voorspel; if (!v || !v.wedstrijden || !v.wedstrijden.length || l.kijk) return null;
    var rij = v.wedstrijden.map(function(w){ var n = w.n ? anderen(w.n, w.k) : [0, 0, 0]; return { t: w.t, u: w.u, tk: w.tk, uk: w.uk, n: n, tot: n[0] + n[1] + n[2] }; });
    var deed = Math.max.apply(null, rij.map(function(x){ return x.tot; }));
    if (!deed) return null;
    var wat = function(x, i){ return i === 0 ? 'een zege van ' + x.t : i === 2 ? 'een zege van ' + x.u : 'een gelijkspel'; };
    var met = rij.filter(function(x){ return x.tot >= 2; }), tekst = [];
    var zeker = met.slice().sort(function(a, b){ return Math.max.apply(null, b.n) / b.tot - Math.max.apply(null, a.n) / a.tot; })[0];
    var open = met.slice().sort(function(a, b){ return Math.max.apply(null, a.n) / a.tot - Math.max.apply(null, b.n) / b.tot; })[0];
    if (zeker){ var zi = zeker.n.indexOf(Math.max.apply(null, zeker.n)), zp = Math.round(100 * zeker.n[zi] / zeker.tot); tekst.push((zp === 100 ? 'Alle andere clubs rekenen' : zp + ' procent van de andere clubs rekent') + ' bij ' + zeker.t + ' tegen ' + zeker.u + ' op ' + wat(zeker, zi) + '.'); }
    if (open && open !== zeker && Math.max.apply(null, open.n) / open.tot <= 0.5) tekst.push('Over ' + open.t + ' tegen ' + open.u + ' zijn de andere clubs het oneens. Daar kan alles gebeuren.');
    var mijn = v.wedstrijden.filter(function(w){ return w.k; }).length;
    tekst.push(mijn === v.wedstrijden.length ? 'Jij hebt alles al ingevuld. Na de ronde lees je hier wie het goed had.' : 'Doe mee: bij ' + (K.kan('2.2') ? 'Wedstrijden' : 'de stand') + ' voorspel je de uitslagen tot de aftrap, ' + K.tijdTekst(v.t) + '.');
    return { soort: 'voorspel', live: true, kop: 'Wie wint ronde ' + v.ronde + '? Zo voorspellen de andere clubs', intro: (deed === 1 ? 'Een andere club heeft' : deed + ' andere clubs hebben') + ' al een voorspelling ingevuld voor ronde ' + v.ronde + '.', tekst: tekst, vsp: rij, deed: deed, t: K.nu(), naarStand: mijn < v.wedstrijden.length };
  }
  /* ---------- voorspellingen: 1, X of 2 voor elke wedstrijd van de volgende ronde ---------- */
  function voorspelKaart(l){
    var v = l.voorspel;
    if (!v || !v.wedstrijden.length) return '';
    var klaar = v.wedstrijden.filter(function(w){ return w.k; }).length;
    return '<div class="cb-kaart cb-voorspel"><div class="cb-rij"><h2>Voorspel ronde ' + v.ronde + '</h2><span class="cb-klein">' + klaar + ' van ' + v.wedstrijden.length + ' ingevuld</span></div>' +
      '<p class="cb-klein" style="margin:0">Kies per wedstrijd: 1 is winst voor de thuisploeg, X gelijk, 2 winst voor de uitploeg. Elke goede voorspelling levert ' + K.R.voorspelGoed + ' munten op, alles goed nog ' + K.R.voorspelAlles + ' extra. Kan tot de aftrap, ' + K.tijdTekst(v.t) + '.</p>' +
      '<ul class="cb-vsp">' + v.wedstrijden.map(function(w){
        return '<li><span class="cb-vsp-ploeg">' + K.C.clubLogo(w.tk, 18) + '<b>' + K.esc(w.t) + '</b></span><div class="cb-seg cb-drie" role="group" aria-label="' + K.esc(w.t) + ' tegen ' + K.esc(w.u) + '">' +
          ['1', 'X', '2'].map(function(k){ return '<button type="button" data-vsp="' + w.i + '" data-k="' + k + '" aria-pressed="' + (w.k === k) + '">' + k + '</button>'; }).join('') +
          '</div><span class="cb-vsp-ploeg rechts"><b>' + K.esc(w.u) + '</b>' + K.C.clubLogo(w.uk, 18) + '</span>' +
          (w.k && w.n && w.n[0] + w.n[1] + w.n[2] > 1 ? '<div class="cb-vsp-klas">' + klasBalk(anderen(w.n, w.k), w.t, w.u, '') + '</div>' : '') + '</li>';
      }).join('') + '</ul>' + (v.wedstrijden.some(function(w){ return w.k && w.n && w.n[0] + w.n[1] + w.n[2] > 1; }) ? '<div class="kr-vsp-uitleg cb-vsp-leg"><p>De balk onder je keuze laat zien hoe de andere clubs voorspellen.</p><p><span><i class="d0"></i>thuis</span><span><i class="d1"></i>gelijk</span><span><i class="d2"></i>uit</span></p></div>' : '') + '</div>';
  }
  function compLi(r, isEerst){
      if (r.vrij && r.t) return '<li class="' + (isEerst ? 'volgende' : 'later') + ' vrij"><span class="ronde">' + r.ronde + '</span><span class="wanneer"><b>' + K.dagKort(r.t) + '</b>' + K.uurTekst(r.t) + '</span><span class="tegen"><b>Vrij</b><small class="cb-klein">vriendschappelijk</small></span><span class="uit"><span class="cb-pr-waar">vrij</span></span></li>';
      var tegen = '<span class="tegen">' + (r.logo ? K.C.clubLogo(r, 22) : '<i class="cb-pr-stip"></i>') + '<span class="cb-pr-naam"><b>' + K.esc(r.naam) + '</b><small class="cb-klein">' + (r.vrij ? 'vriendschappelijk' : 'Competitie, ronde ' + r.ronde) + '</small></span></span>',
        waar = '<span class="cb-pr-waar' + (r.vrij ? '' : r.thuis ? ' thuis' : '') + '">' + (r.vrij ? 'vrij' : r.thuis ? 'thuis' : 'uit') + '</span>';
      if (r.t){
        var eerst = isEerst;
        return '<li class="' + (eerst ? 'volgende' : 'later') + '"><span class="ronde">' + r.ronde + '</span><span class="wanneer"><b>' + K.dagKort(r.t) + '</b>' + K.uurTekst(r.t) + '</span>' + tegen + '<span class="uit">' + waar + (eerst ? '<span class="cb-pr-aftel" data-eind="' + r.t + '">' + K.duur(r.t - K.nu()) + '</span>' : '') + '</span></li>';
      }
      var u = r.uitslag, uk = u ? (u.voor > u.tegen ? 'w' : u.voor === u.tegen ? 'g' : 'v') : '';
      return '<li class="gespeeld"><span class="ronde">' + r.ronde + '</span><span class="wanneer">' + (u ? '<b>' + ({ w: 'winst', g: 'gelijk', v: 'verlies' })[uk] + '</b>' : '<b>gespeeld</b>') + '</span>' + tegen + '<span class="uit">' + waar +
        (u ? '<button type="button" class="cb-pr-score ' + uk + '" data-kijk="' + K.esc(u.dag) + '|' + u.div + '|' + u.m + '" aria-label="Terugkijken: ' + ({ w: 'gewonnen', g: 'gelijk', v: 'verloren' })[uk] + ', ' + u.voor + '-' + u.tegen + '">' + u.voor + '-' + u.tegen + '</button>' : '<span class="cb-pr-score leeg" title="Toen deed je club nog niet mee">-</span>') + '</span></li>';
  }
  /* ---------- Agenda: competitie, Klassenbeker, Supercup, Kerstbeker en de veilingen als maandkalender.
     Klik een dag voor de details eronder (met dezelfde regels als vroeger, dus terugkijken werkt nog).
     In een smalle kaart (telefoon) wordt het een lijst per week. */
  var agMaand = '', agDag = '', agL = null;
  var AG_SOORT = { comp: 'Competitie', beker: 'Klassenbeker', super: 'Supercup', kerst: 'Kerstbeker', lente: 'Lentebeker', veil: 'Veiling', markt: 'Transfermarkt', plan: 'Speeldag', sz: 'Seizoen', nieuw: 'Update', vak: 'Vakantie' };
  function agPad(n){ return (n < 10 ? '0' : '') + n; }
  /* een moment in Nederlandse tijd: dag 'jjjj-mm-dd' om uur */
  function agNl(dag, uur){ var x = Date.parse(dag + 'T' + agPad(uur) + ':00:00Z'); return x - K.C.verschil(x); }
  function agPlus(dag, n){ return new Date(Date.parse(dag + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function agWd(dag){ return (new Date(dag + 'T12:00:00Z').getUTCDay() + 6) % 7; }
  function agDagTekst(dag, lang){ var d = new Date(dag + 'T12:00:00Z'); return (lang ? DAGLANG[d.getUTCDay()] : K.DAGKORT[d.getUTCDay()]) + ' ' + d.getUTCDate() + ' ' + (lang ? K.MAAND[d.getUTCMonth()] : K.MAANDKORT[d.getUTCMonth()]); }
  function hamerSvg(maat){ return K.ic('<svg class="cb-ag-hamer" viewBox="0 0 24 24" width="' + maat + '" height="' + maat + '" aria-hidden="true"><g transform="rotate(-45 12 12)" fill="currentColor"><rect x="5" y="2.5" width="14" height="7" rx="1.8"/><rect x="10.6" y="9" width="2.8" height="13" rx="1.4"/></g></svg>', 'veiling', 16); }
  /* een veiling als regel in de lijst, in dezelfde vorm als een wedstrijd */
  function veilLi(v){
    var nu = K.nu(), open = !v.klaar && !v.straks && v.t > nu && (!v.van || v.van <= nu);
    var naam = '<span class="tegen"><span class="cb-ag-veilteken">' + hamerSvg(15) + '</span><span class="cb-pr-naam"><b>' + K.esc(v.kop) + '</b><small class="cb-klein">' + K.esc(v.sub) + '</small></span></span>';
    var uit = v.klaar || v.t <= nu ? '<span class="cb-pr-waar">hamer gevallen</span>' :
      open ? '<button type="button" class="cb-link" data-naar="transfers">' + (v.knop || 'bied mee') + '</button>' : '<span class="cb-pr-waar">' + (v.straks ? 'komt nog' : v.van && K.C.dagVan(v.van) !== K.C.dagVan(v.t) ? 'vanaf ' + K.dagKort(v.van) : v.van ? 'vanaf ' + K.uurTekst(v.van) : 'komt nog') + '</span>';
    return '<li class="cb-ag-veil' + (v.t <= nu || v.klaar ? ' gespeeld' : '') + '"><span class="ronde">' + hamerSvg(16) + '</span><span class="wanneer"><b>' + K.dagKort(v.t) + '</b>hamer ' + K.uurTekst(v.t) + '</span>' + naam + '<span class="uit">' + uit + '</span></li>';
  }
  /* alles wat in de agenda kan staan: { dag, t, soort, li, chip } */
  function agendaItems(l){
    var nu = K.nu(), vandaag = K.C.dagVan(nu), uit = [], zonder = [];
    var comp = l.programma || [], beker = bekerRijen(l);
    var volgende = null;
    comp.forEach(function(r){
      if (r.niet || (r.t && r.rust)) return;
      if (r.t){ uit.push({ dag: K.C.dagVan(r.t), t: r.t, soort: 'comp', r: r, komt: !r.vrij, chip: r.vrij ? 'vrij' : K.uurTekst(r.t) }); return; }
      var u = r.uitslag;
      var x = { soort: 'comp', r: r, chip: u ? u.voor + '-' + u.tegen : 'gespeeld' };
      if (u && u.dag){ x.dag = String(u.dag).slice(0, 10); x.t = agNl(x.dag, 12); uit.push(x); } else zonder.push(x);
    });
    beker.forEach(function(r){
      var soort = r.soort === 'Supercup' ? 'super' : r.soort === 'Kerstbeker' ? 'kerst' : r.soort === 'Lentebeker' ? 'lente' : 'beker';
      if (r.t){ uit.push({ dag: K.C.dagVan(r.t), t: r.t, soort: soort, r: r, beker: true, komt: !r.vrij && !r.open, chip: K.uurTekst(r.t) }); return; }
      var dag = r.kijk ? r.kijk.split('|')[0].slice(0, 10) : '';
      var x = { soort: soort, r: r, beker: true, chip: r.s && !K.spoiler('beker') ? r.s[0] + '-' + r.s[1] : r.vrij ? 'vrij' : 'door' };
      if (/^\d{4}-\d\d-\d\d$/.test(dag)){ x.dag = dag; x.t = agNl(dag, 12); uit.push(x); } else zonder.push(x);
    });
    /* de eerstvolgende wedstrijd: daar loopt de aftelklok bij */
    uit.filter(function(x){ return x.komt && x.t > nu; }).sort(function(a, b){ return a.t - b.t; }).slice(0, 1).forEach(function(x){ x.eerst = true; volgende = x; });
    /* veilingen */
    var va = l.veilAgenda || {}, veil = [];
    var lopend = {}; (va.lopend || []).forEach(function(v){ if (v.docent && (va.docent || []).some(function(g){ return g.tot === v.eind; })) return; lopend[v.eind] = (lopend[v.eind] || 0) + 1; });
    Object.keys(lopend).forEach(function(e){ var n = lopend[e]; veil.push({ t: +e, kop: n === 1 ? 'Veiling: 1 speler' : 'Veiling: ' + n + ' spelers', sub: 'Bied op de transfermarkt. De hoogste bieder krijgt de speler.' }); });
    var vn = l.venster || {};
    if (vn.open && vn.dicht){
      var eindDag = K.C.dagVan(vn.dicht), d = vandaag, al = {};
      veil.forEach(function(v){ al[K.C.dagVan(v.t)] = 1; });
      var vstop = Array.isArray(va.stop) ? va.stop : null, vuur = K.R.veilEindUur || 16;
      for (var i = 0; i < 60 && d <= eindDag; i++, d = agPlus(d, 1)){
        if (al[d] || (vstop && d >= vstop[0] && d <= vstop[1])) continue;
        /* een veiling die vandaag later dan drie uur voor de hamer begint, loopt tot morgen */
        if (d === vandaag && agNl(d, vuur) - nu < 3 * 3600000) continue;
        var h = Math.min(agNl(d, vuur), vn.dicht);
        if (h > nu) veil.push({ t: h, kop: 'Nieuwe veilingen', sub: 'Elke dag dat de transfermarkt open is, komen er spelers onder de hamer.', straks: d !== vandaag, gewoon: true });
      }
    }
    (va.docent || []).forEach(function(g){ veil.push({ t: g.tot, van: g.van, kop: g.naam ? 'Docentveiling: ' + g.naam : 'Docentveiling', sub: 'Een docent onder de hamer, van ' + K.uurTekst(g.van) + ' tot ' + K.uurTekst(g.tot) + ' uur.', knop: 'bied mee' }); });
    if (l.topper && !l.topper.klaar && l.topper.eind) veil.push({ t: l.topper.eind, kop: 'Topper van de week: ' + l.topper.naam, sub: 'Een geheim bod. De hamer valt vrijdag.', knop: 'bekijk' });
    /* pupil van de week: maandag tot vrijdag 12.00, niet in een vakantie */
    var pv = va.pupil, pu = l.pupil;
    if (pv && (l.div || 1) <= pv.divMax){
      var start = agMaandStart(uit.length ? uit.map(function(x){ return x.dag; }).sort()[0] : vandaag), eind = agPlus(start, 200);
      var ma = agPlus(start, -agWd(start)), j;
      for (j = 0; j < 40 && ma <= eind; j++, ma = agPlus(ma, 7)){
        if (ma < pv.vanaf) continue;
        var vr = agPlus(ma, 4), e2 = agNl(vr, 12);
        var huidig = pu && pu.week === ma ? pu : null;
        if (!huidig && (e2 < nu || K.C.vakantieVan(agNl(ma, 12)) || K.C.vakantieVan(e2))) continue;
        veil.push({ t: huidig ? huidig.eind : e2, van: huidig ? 0 : agNl(ma, 8), klaar: huidig && huidig.klaar, kop: 'Pupil van de week' + (huidig ? ': ' + huidig.naam : ''), sub: huidig && huidig.mijn ? 'Jouw geheime bod: ' + K.munt(huidig.mijn) + ' munten.' : 'Een groot talent. Elke club doet een geheim bod.', knop: huidig && huidig.mijn ? 'bekijk' : 'bied mee' });
      }
    }
    veil.forEach(function(v){ uit.push({ dag: K.C.dagVan(v.t), t: v.t, soort: 'veil', v: v, chip: K.uurTekst(v.t) }); });
    /* (v780) de transfermarkt: wanneer een extra transferperiode opengaat en dichtgaat, met de inhaaldag ervoor */
    var balken = [];
    (K.C.extraLijst ? K.C.extraLijst() : []).forEach(function(e){
      if (e.tot <= nu - 864e5 * 31) return;
      var meer = e.tot - e.van > 864e5, ik = vn.inhaalIk || vn.verleng;
      /* (v780) in de kalender als balk: de inhaaldag apart, daarna een doorlopende balk tot de laatste dag */
      if (e.inhaal) balken.push({ van: K.C.dagVan(e.inhaal), tot: K.C.dagVan(e.inhaal), soort: 'markt', tekst: 'inhalers', zacht: true });
      balken.push({ van: K.C.dagVan(e.van), tot: K.C.dagVan(e.tot), soort: 'markt', tekst: meer ? 'transfermarkt' : 'markt ' + K.uurTekst(e.van) });
      if (e.inhaal) uit.push({ balk: true, dag: K.C.dagVan(e.inhaal), t: e.inhaal, soort: 'markt', m: { t: e.inhaal, kop: 'Transfermarkt open voor inhalers', sub: ik ? 'Jouw club heeft de inhaalregeling: jij mag vandaag al kopen en verkopen.' : 'Vandaag alleen voor clubs met de inhaalregeling. Morgen mag iedereen.', open: e.inhaal, dicht: e.van }, chip: K.uurTekst(e.inhaal) });
      uit.push({ balk: true, dag: K.C.dagVan(e.van), t: e.van, soort: 'markt', m: { t: e.van, kop: meer ? 'Transfermarkt open voor iedereen' : 'Extra transferdag', sub: meer ? 'Open tot en met ' + K.dagKort(e.tot) + ' ' + K.uurTekst(e.tot) + ' uur, met elke dag nieuwe spelers.' : 'Open tot ' + K.uurTekst(e.tot) + ' uur.', open: e.van, dicht: e.tot }, chip: K.uurTekst(e.van) });
      if (meer) uit.push({ balk: true, dag: K.C.dagVan(e.tot), t: e.tot, soort: 'markt', m: { t: e.tot, kop: 'Transfermarkt gaat dicht', sub: 'Na ' + K.uurTekst(e.tot) + ' uur kun je niet meer kopen of verkopen.', dicht: e.tot, eind: true }, chip: 'dicht' });
    });
    /* (2.0) het hele schooljaar: begin en einde van elk seizoen, de speeldagen van de volgende seizoenen, vakanties en updates */
    var J = agJaar(l);
    if (J) J.lijst.forEach(function(s){
      var dagen = K.C.speeldagenTot(agNl(s.van, 0) - 60000, s.tot), straks = s.nr > J.ik.nr;
      if (straks) dagen.forEach(function(d, i){ uit.push({ dag: d, t: agNl(d, 12), soort: 'plan', p: { uur: true, kop: i ? 'Speeldag in seizoen ' + s.nr : 'Seizoen ' + s.nr + ' begint', sub: i ? 'Je tegenstander staat er zodra het seizoen begint.' : 'De eerste speelronde, met een nieuwe indeling.' }, chip: i ? K.uurTekst(agNl(d, 12)) : 'start' }); });
      if (s.nr >= J.ik.nr) uit.push({ dag: s.tot, t: agNl(s.tot, 13), soort: 'sz', p: { kop: 'Seizoen ' + s.nr + ' is uiterlijk vandaag klaar', sub: 'Daarna zijn de prijzen en de nieuwe indeling bekend.' }, chip: 'einde' });
    });
    (K.C.UPDATES || []).forEach(function(u){ var t = K.C.updateT(u.id); if (t > nu && t < Infinity) uit.push({ dag: K.C.dagVan(t), t: t, soort: 'nieuw', p: { kop: 'Update ' + u.id + ': ' + u.naam, sub: 'Vanaf dan staat hij in het spel. Kijk op de roadmap wat erin zit.' }, chip: 'update' }); });
    (K.C.VAKANTIES || []).forEach(function(v){ balken.push({ van: v[0], tot: agPlus(v[1], -1), soort: 'vak', tekst: K.C.vakNaam(v[2]), vak: true }); });
    uit.sort(function(a, b){ return a.t - b.t; });
    return { lijst: uit, zonder: zonder, volgende: volgende, balken: balken };
  }
  function agMaandStart(dag){ return dag.slice(0, 7) + '-01'; }
  /* (v780) een regel voor de transfermarkt in de agenda */
  function marktLi(m){
    var nu = K.nu(), nuOpen = m.open && m.open <= nu && m.dicht > nu, voorbij = m.eind ? m.t <= nu : m.dicht <= nu;
    var uit = voorbij ? '<span class="cb-pr-waar">voorbij</span>' : nuOpen ? '<button type="button" class="cb-link" data-naar="transfers">naar de markt</button>' : '<span class="cb-pr-waar">komt nog</span>';
    return '<li class="cb-ag-markt' + (voorbij ? ' gespeeld' : '') + '"><span class="ronde">' + marktSvg(16) + '</span><span class="wanneer"><b>' + K.dagKort(m.t) + '</b>' + K.uurTekst(m.t) + ' uur</span><span class="tegen"><span class="cb-ag-veilteken">' + marktSvg(15) + '</span><span class="cb-pr-naam"><b>' + K.esc(m.kop) + '</b><small class="cb-klein">' + K.esc(m.sub) + '</small></span></span><span class="uit">' + uit + '</span></li>';
  }
  function marktSvg(n){ return K.ic('<svg width="' + n + '" height="' + n + '" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6.5 4 2.5h8l1.5 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 6.5v7h10v-7M6.5 13.5v-4h3v4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>', 'transfermarkt', 16); }
  /* (2.0) een vaste mededeling in de agenda: begin of einde van een seizoen, een geplande speeldag of een update */
  function vastLi(x){
    var voorbij = x.t <= K.nu(), p = x.p;
    return '<li class="cb-ag-vast s-' + x.soort + (voorbij ? ' gespeeld' : '') + '"><span class="ronde"><i class="cb-ag-c s-' + x.soort + '"></i></span><span class="wanneer"><b>' + K.dagKort(x.t) + '</b>' + (p.uur ? K.uurTekst(x.t) : '') + '</span><span class="tegen"><span class="cb-pr-naam"><b>' + K.esc(p.kop) + '</b><small class="cb-klein">' + K.esc(p.sub) + '</small></span></span><span class="uit"><span class="cb-pr-waar">' + (voorbij ? 'voorbij' : 'komt nog') + '</span></span></li>';
  }
  /* het schooljaar waar dit seizoen in valt; in de zomer het volgende */
  function agJaar(l){
    var S = K.C.SEIZOENEN || [], vandaag = K.C.dagVan(K.nu()), nr = l.seizoen || 1, ik = S.filter(function(s){ return s.nr === nr; })[0];
    return ik ? { lijst: S.filter(function(s){ return s.jaar === ik.jaar; }), ik: ik, vandaag: vandaag, volgend: S.filter(function(s){ return s.jaar > ik.jaar; }) } : null;
  }
  function agDagen(a, b){ return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  /* de strook boven de agenda: alle competities van dit schooljaar op schaal, met de vakanties ertussen */
  function jaarStrook(l){
    var J = agJaar(l); if (!J) return '';
    var a = J.lijst[0].van, z = J.lijst[J.lijst.length - 1].tot, breed = agDagen(a, z) + 1, pct = function(d){ return Math.max(0, Math.min(100, agDagen(a, d) / breed * 100)); };
    var kort = function(d){ return +d.slice(8) + ' ' + K.MAANDKORT[+d.slice(5, 7) - 1]; };
    var blok = J.lijst.map(function(s){
      var st = s.nr < J.ik.nr ? 'klaar' : s.nr === J.ik.nr ? 'nu' : 'later', x = pct(s.van), w = pct(agPlus(s.tot, 1)) - x;
      var stand = st === 'klaar' ? 'gespeeld' : st === 'nu' && J.vandaag >= s.van ? 'nu bezig' : 'begint ' + kort(s.van);
      return '<button type="button" class="cb-jr-blok ' + st + '" style="left:' + x.toFixed(2) + '%;width:' + w.toFixed(2) + '%" data-agmaand="' + (st === 'nu' && J.vandaag >= s.van ? J.vandaag : s.van).slice(0, 7) + '" aria-label="Seizoen ' + s.nr + ', ' + kort(s.van) + ' tot en met ' + kort(s.tot) + ', ' + stand + '. Bekijk in de kalender"><b>Seizoen ' + s.nr + '</b><small>' + kort(s.van) + ' <span>t/m ' + kort(s.tot) + '</span></small></button>';
    }).join('');
    var vak = (K.C.VAKANTIES || []).filter(function(v){ return v[0] > a && v[1] <= z; }).map(function(v){ var x = pct(v[0]); return '<i class="cb-jr-vak" style="left:' + x.toFixed(2) + '%;width:' + (pct(v[1]) - x).toFixed(2) + '%" title="' + K.C.vakNaam(v[2]) + '"></i>'; }).join('');
    var hier = J.vandaag >= a && J.vandaag <= z ? '<i class="cb-jr-hier" style="left:' + pct(J.vandaag).toFixed(2) + '%"><span>vandaag</span></i>' : '';
    return '<div class="cb-kaart cb-jaar"><div class="cb-rij"><h3>Schooljaar ' + J.ik.jaar.replace('-', ' tot ') + '</h3><span class="cb-klein">' + J.lijst.length + ' competities</span></div><div class="cb-jr-baan">' + blok + vak + hier + '</div>' +
      '<p class="cb-klein cb-ag-noot"><i class="cb-jr-vakleg"></i> vakantie, dan ligt de competitie stil.' + (J.volgend.length ? ' Volgend schooljaar zijn er ' + J.volgend.length + ' competities.' : '') + '</p></div>';
  }
  function agLi(x){ if (x.p) return vastLi(x); return x.soort === 'markt' ? marktLi(x.m) : x.soort === 'veil' ? veilLi(x.v) : x.beker ? bekerLi(x.r, !!x.eerst) : compLi(x.r, !!x.eerst); }
  function agChip(x){
    var r = x.r || {}, tk = x.beker ? r.tegen : r;
    /* (v780) wedstrijden met het logo van de tegenstander; veiling en transfermarkt alleen als kleur (zie de legenda) */
    var logo = x.soort !== 'markt' && x.soort !== 'veil' && tk && tk.logo ? K.C.clubLogo(tk, 12) : '';
    return '<i class="cb-ag-c s-' + x.soort + (x.t <= K.nu() ? ' oud' : '') + '">' + logo + '<span>' + K.esc(x.chip) + '</span></i>';
  }
  function mijnProgramma(l){
    agL = l;
    var nu = K.nu(), vandaag = K.C.dagVan(nu), A = agendaItems(l), lijst = A.lijst, comp = l.programma || [];
    var niet = comp.filter(function(r){ return r.niet; });
    if (!lijst.length && !A.zonder.length && !niet.length) return '';
    var perDag = {}; lijst.forEach(function(x){ (perDag[x.dag] = perDag[x.dag] || []).push(x); });
    /* welke maanden: van het eerste tot het laatste dat er staat, en altijd deze maand */
    var dagen = lijst.map(function(x){ return x.dag; }).concat([vandaag]).sort();
    var minM = dagen[0].slice(0, 7), maxM = lijst.filter(function(x){ return x.soort !== 'veil' && x.soort !== 'nieuw'; }).map(function(x){ return x.dag; }).concat([vandaag]).sort().pop().slice(0, 7);
    if (!agMaand) agMaand = vandaag.slice(0, 7);
    if (agMaand < minM) agMaand = minM; if (agMaand > maxM) agMaand = maxM;
    if (!agDag || agDag.slice(0, 7) !== agMaand){
      var eerst = A.volgende && A.volgende.dag.slice(0, 7) === agMaand ? A.volgende.dag : '';
      agDag = perDag[vandaag] && vandaag.slice(0, 7) === agMaand ? vandaag : eerst || (vandaag.slice(0, 7) === agMaand ? vandaag : (lijst.filter(function(x){ return x.dag.slice(0, 7) === agMaand; })[0] || { dag: agMaand + '-01' }).dag);
    }
    var y = +agMaand.slice(0, 4), m = +agMaand.slice(5, 7) - 1, eersteDag = agMaand + '-01', nDagen = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var vorigeM = new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 7), volgM = new Date(Date.UTC(y, m + 1, 1)).toISOString().slice(0, 7);
    var titel = K.MAAND[m].charAt(0).toUpperCase() + K.MAAND[m].slice(1) + ' ' + y;
    var nav = '<div class="cb-ag-nav"><button type="button" class="cb-ag-pijl" data-agmaand="' + vorigeM + '"' + (vorigeM < minM ? ' disabled' : '') + ' aria-label="Vorige maand">' + K.ic('&#8249;', 'eerder', 20) + '</button>' +
      '<h3 aria-live="polite" tabindex="-1">' + titel + '</h3><button type="button" class="cb-ag-pijl" data-agmaand="' + volgM + '"' + (volgM > maxM ? ' disabled' : '') + ' aria-label="Volgende maand">' + K.ic('&#8250;', 'verder', 20) + '</button>' +
      (agMaand !== vandaag.slice(0, 7) || agDag !== vandaag ? '<button type="button" class="cb-knop cb-rand cb-ag-vandaag" data-agdag="' + vandaag + '">Vandaag</button>' : '') + '</div>';
    /* het raster: ma t/m zo */
    var leeg = agWd(eersteDag), cel = '', d, i;
    for (i = 0; i < leeg; i++) cel += '<span class="cb-ag-cel leeg" aria-hidden="true"></span>';
    for (i = 1; i <= nDagen; i++){
      d = agMaand + '-' + agPad(i);
      var its = perDag[d] || [], losse = its.filter(function(x){ return !x.balk; }), toon = losse.slice(0, 3);
      /* (v780) een gebeurtenis van meer dagen loopt als balk door: tekst aan het begin en op elke maandag */
      var bk = (A.balken || []).filter(function(b){ return b.van <= d && d <= b.tot; }).map(function(b){
        var begin = d === b.van || agWd(d) === 0, eind = d === b.tot || agWd(d) === 6;
        return '<i class="cb-ag-balk s-' + b.soort + (b.zacht ? ' zacht' : '') + (begin ? ' begin' : '') + (eind ? ' eind' : '') + (b.tot < vandaag ? ' oud' : '') + '"><span>' + (begin ? K.esc(b.tekst) : '&nbsp;') + '</span></i>'; }).join('');
      var label = agDagTekst(d, true) + (d === vandaag ? ', vandaag' : '') + (its.length ? ': ' + its.map(function(x){ return AG_SOORT[x.soort]; }).join(', ') : ': niets');
      var inVak = (A.balken || []).some(function(b){ return b.vak && b.van <= d && d <= b.tot; });
      if (inVak) label += ', vakantie';
      cel += '<button type="button" class="cb-ag-cel' + (inVak ? ' vak' : '') + (d === vandaag ? ' vandaag' : '') + (d === agDag ? ' gekozen' : '') + (its.length ? ' heeft' : '') + (d < vandaag ? ' voorbij' : '') + '" data-agdag="' + d + '" aria-pressed="' + (d === agDag) + '" aria-label="' + K.esc(label) + '">' +
        '<span class="nr">' + i + '</span>' + (bk || losse.length ? '<span class="cb-ag-evs">' + bk + toon.map(agChip).join('') + (losse.length > 3 ? '<i class="cb-ag-meer">+' + (losse.length - 3) + '</i>' : '') + '</span>' : '') + '</button>';
    }
    var rest = (7 - (leeg + nDagen) % 7) % 7;
    for (i = 0; i < rest; i++) cel += '<span class="cb-ag-cel leeg" aria-hidden="true"></span>';
    var raster = '<div class="cb-ag-raster"><div class="cb-ag-wk" aria-hidden="true"><span>ma</span><span>di</span><span>wo</span><span>do</span><span>vr</span><span>za</span><span>zo</span></div><div class="cb-ag-dagen">' + cel + '</div></div>';
    /* de details van de gekozen dag */
    var gek = perDag[agDag] || [];
    var detail = '<div class="cb-ag-detail"><h4>' + agDagTekst(agDag, true) + (agDag === vandaag ? ' <small>vandaag</small>' : '') + '</h4>' +
      (gek.length ? '<ol class="cb-programma cb-bekerprog">' + gek.map(agLi).join('') + '</ol>' : '<p class="cb-klein cb-ag-niets">' + ((K.C.vakantieVan(agNl(agDag, 12)) || [])[2] ? 'Het is ' + K.C.vakNaam(K.C.vakantieVan(agNl(agDag, 12))[2]) + '. Je speelt niet en er is geen veiling.' : 'Op deze dag speel je niet en is er geen veiling.') + '</p>') + '</div>';
    /* telefoon: een lijst per week van deze maand */
    var weken = '', ma = agPlus(eersteDag, -leeg), vnD = (l.venster || {}).dicht || 0;
    for (; ma <= agMaand + '-' + agPad(nDagen); ma = agPlus(ma, 7)){
      var blok = '', gewoon = [], plan = [];
      for (i = 0; i < 7; i++){
        d = agPlus(ma, i);
        if (d.slice(0, 7) !== agMaand || !perDag[d]) continue;
        var rest2 = perDag[d].filter(function(x){ if (x.v && x.v.gewoon){ gewoon.push(x); return false; } if (x.soort === 'plan' && x.chip !== 'start'){ plan.push(x); return false; } return true; });
        if (rest2.length) blok += '<div class="cb-ag-ldag' + (d === vandaag ? ' vandaag' : '') + '"><h5>' + agDagTekst(d, true) + (d === vandaag ? ' <small>vandaag</small>' : '') + '</h5><ol class="cb-programma cb-bekerprog">' + rest2.map(agLi).join('') + '</ol></div>';
      }
      if (plan.length) blok += '<p class="cb-ag-weekveil"><i class="cb-ag-c s-plan"></i><span>' + (plan.length === 1 ? 'Speeldag op ' : 'Speeldagen op ') + plan.map(function(x){ return agDagTekst(x.dag, false); }).join(', ').replace(/, ([^,]*)$/, ' en $1') + ', om 12.00 uur. Je tegenstander staat er zodra het seizoen begint.</span></p>';
      if (gewoon.length){
        var uren = {}, hoofd = '';
        gewoon.forEach(function(x){ var u = K.uurTekst(x.t); uren[u] = (uren[u] || 0) + 1; if (!hoofd || uren[u] > uren[hoofd]) hoofd = u; });
        var anders = gewoon.filter(function(x){ return K.uurTekst(x.t) !== hoofd; });
        var hamer = ' De hamer valt om ' + hoofd + (anders.length ? ', ' + anders.map(function(x){ return 'op ' + agDagTekst(x.dag, false) + ' om ' + K.uurTekst(x.t) + (vnD && x.t === vnD ? ' (dan sluit de markt)' : ''); }).join(' en ') : '') + '.';
        blok += '<p class="cb-ag-weekveil">' + hamerSvg(15) + '<span>' + (gewoon.length === 1 ? 'Nieuwe veilingen op ' + agDagTekst(gewoon[0].dag, false) + '.' :
          'Nieuwe veilingen elke dag van ' + agDagTekst(gewoon[0].dag, false) + ' tot en met ' + agDagTekst(gewoon[gewoon.length - 1].dag, false) + '.') + hamer + '</span> <button type="button" class="cb-link" data-naar="transfers">naar de markt</button></p>';
      }
      if (blok) weken += '<section class="cb-ag-week"><h4>Week van ' + agDagTekst(ma < eersteDag ? eersteDag : ma, false) + '</h4>' + blok + '</section>';
    }
    (A.balken || []).filter(function(b){ return b.vak && b.van.slice(0, 7) <= agMaand && b.tot.slice(0, 7) >= agMaand; }).reverse().forEach(function(b){ weken = '<p class="cb-ag-weekveil cb-ag-vakregel"><span>' + b.tekst.charAt(0).toUpperCase() + b.tekst.slice(1) + ' van ' + agDagTekst(b.van, false) + ' tot en met ' + agDagTekst(b.tot, false) + '. De competitie ligt stil.</span></p>' + weken; });
    if (!weken) weken = '<p class="cb-klein cb-ag-niets">In deze maand speel je niet en is er geen veiling.</p>';
    /* legenda */
    var leg = '<p class="cb-ag-leg"><span><i class="cb-ag-c s-comp"></i>competitie</span><span><i class="cb-ag-c s-beker"></i>Klassenbeker</span>' + (lijst.some(function(x){ return x.soort === 'super'; }) ? '<span><i class="cb-ag-c s-super"></i>Supercup</span>' : '') + '<span><i class="cb-ag-c s-kerst"></i>Kerstbeker</span>' + (lijst.some(function(x){ return x.soort === 'lente'; }) ? '<span><i class="cb-ag-c s-lente"></i>Lentebeker</span>' : '') + '<span><i class="cb-ag-c s-veil"></i>veiling</span>' + (lijst.some(function(x){ return x.soort === 'markt'; }) ? '<span><i class="cb-ag-c s-markt"></i>transfermarkt</span>' : '') + (lijst.some(function(x){ return x.soort === 'plan'; }) ? '<span><i class="cb-ag-c s-plan"></i>speeldag, tegenstander nog niet bekend</span>' : '') + '<span><i class="cb-ag-c s-vak"></i>vakantie</span></p>';
    /* de eerstvolgende wedstrijd met aftelklok */
    var vlg = A.volgende ? '<div class="cb-ag-volgende"><span class="cb-klein">Je volgende wedstrijden</span><ol class="cb-programma cb-bekerprog">' + lijst.filter(function(x){ return x.komt && x.t >= A.volgende.t; }).slice(0, 3).map(agLi).join('') + '</ol></div>' : '';
    var erP = K.eigenRondes(l), gespeeld = erP ? erP.gesp : l.ronde || 0, totP = erP ? erP.tot : K.rondes();
    var rust = comp.filter(function(r){ return !r.niet && r.t && r.rust; }), laatste = comp.filter(function(r){ return !r.niet && r.t && !r.rust; }).pop();
    var zonder = A.zonder.length ? '<details class="cb-meer cb-ag-zonder"><summary>Ook gespeeld, zonder vaste dag (' + A.zonder.length + ')</summary><ol class="cb-programma cb-bekerprog">' + A.zonder.map(agLi).join('') + '</ol></details>' : '';
    return '<div class="cb-kaart cb-prog cb-agenda" id="cbAgenda"><div class="cb-rij"><h2>Agenda</h2><button type="button" class="cb-link" data-naar="beker">bekerschema</button></div>' +
      (comp.length ? '<div class="cb-prog-voortgang"><div class="cb-meter"><i style="width:' + (gespeeld / Math.max(1, totP) * 100).toFixed(1) + '%;background:#F26749"></i></div><span class="cb-klein">competitie: ' + gespeeld + ' van ' + totP + ' wedstrijden gespeeld</span></div>' : '') +
      vlg + nav + '<div class="cb-ag-groot">' + raster + leg + detail + '</div><div class="cb-ag-klein">' + weken + '</div>' + zonder +
      (niet.length ? '<p class="cb-klein cb-ag-noot">' + (niet.length > 1 ? 'Ronde ' + niet[0].ronde + ' tot en met ' + niet[niet.length - 1].ronde : 'Ronde ' + niet[0].ronde) + ' speelde je club nog niet mee.</p>' : '') +
      (rust.length ? '<p class="cb-klein cb-ag-noot">' + (laatste ? 'Je divisie speelt de laatste competitiewedstrijd op ' + K.dagKort(laatste.t) + '.' : 'Je divisie is klaar met de competitie.') + ' Op ' + rust.length + (rust.length === 1 ? ' speeldag' : ' speeldagen') + ' tot ' + K.dagKort(comp[comp.length - 1].t) + ' speelt alleen een grotere divisie; jij speelt dan vriendschappelijk.</p>' : '') +
      '<details class="cb-meer"><summary>Wanneer wordt er gespeeld?</summary><p class="cb-klein">De competitie speelt op dinsdag, donderdag en zaterdag om 12.00 uur. Soms komt er een maandag of woensdag bij, zodat het seizoen voor de vakantie klaar is. Een schooljaar heeft vier competities.' + ((agJaar(l) || { lijst: [0, 0, 0, 0] }).lijst.length < 4 ? ' Dit schooljaar zijn het er drie, omdat Clubbaas pas in november begon.' : '') + ' Veilingen sluiten om 16.00, de pupil van de week op vrijdag om 12.00.</p></details>' +
      '<p class="cb-klein cb-ag-noot">Klik een uitslag om de wedstrijd terug te kijken.</p></div>';
  }
  function agTeken(focus){
    var el = document.getElementById('cbAgenda');
    if (!el || !agL) return;
    var tmp = document.createElement('div'); tmp.innerHTML = mijnProgramma(agL);
    if (tmp.firstChild) el.replaceWith(tmp.firstChild);
    var f = focus && document.querySelector('#cbAgenda ' + focus);
    if (focus && (!f || f.disabled || !f.getClientRects().length)) f = document.querySelector('#cbAgenda .cb-ag-nav h3');
    if (f) f.focus({ preventScroll: true });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#cbAgenda [data-agdag], #cbAgenda [data-agmaand], .cb-jaar [data-agmaand]'); if (!b || b.disabled) return;
    if (b.hasAttribute('data-agmaand')){ agMaand = b.getAttribute('data-agmaand'); agDag = ''; if (b.closest('.cb-jaar')){ agTeken('.cb-ag-nav h3'); var ka = document.getElementById('cbAgenda'); if (ka && ka.getBoundingClientRect().top < 0) ka.scrollIntoView({ block: 'start' }); return; } agTeken('.cb-ag-pijl[aria-label="' + b.getAttribute('aria-label') + '"]'); return; }
    agDag = b.getAttribute('data-agdag'); agMaand = agDag.slice(0, 7);
    agTeken('.cb-ag-cel[data-agdag="' + agDag + '"]');
  });
  /* (v718) een talent: groeit nog tot zijn plafond (pot) als hij speelt. Ook op de markt en bij andere clubs zichtbaar. */
  function isTalent(s){ return !!(s && s.jeugd && s.pot > s.kw); }
  function talentTag(s){ return isTalent(s) ? ' <i class="cb-talent" title="Talent: groeit tot ' + s.pot + ' als hij speelt">talent</i>' : ''; }
  function talentTekst(s){ return isTalent(s) ? ' · <b class="cb-talgroei">groeit tot ' + s.pot + '</b>' : ''; }
  function zoekPast(s){ var z = (K.marktZoek || '').trim().toLowerCase(); return !z || s.naam.toLowerCase().indexOf(z) >= 0 || (s.club || '').toLowerCase().indexOf(z) >= 0; }
  /* (r4) hoeveel beter een marktspeler je elftal maakt: tegen je zwakste basisspeler in zijn linie */
  function winstVan(s, per){ var x = per && per[K.linie(s)]; if (!x || !x.n) return 100 + s.kw; return s.kw - (x.zwak ? x.zwak.kw : x.beste ? x.beste.kw : 0); }
  var marktAlle = false, vsAlleClub = '';
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-marktalle], [data-vsalle]'); if (!b) return;
    var markt = b.hasAttribute('data-marktalle');
    if (markt) marktAlle = true; else vsAlleClub = K.vsClub;
    tekenTransfers();
    var r = document.querySelectorAll(markt ? '#cb-transfers .cb-markt .cb-mrij[data-zoek] .cb-ster' : '#cbAndere .cb-vsrij')[markt ? 8 : 6];
    if (r){ if (!markt) r.setAttribute('tabindex', '-1'); r.focus(); }
  });
  function marktSorteer(lijst, vandaag, per){
    var l = lijst.filter(function(s){ return (K.marktFilter === 'alles' || (K.marktFilter === 'talent' ? isTalent(s) : s.pos === K.marktFilter)) && (!K.marktBetaal || s.prijs <= K.club.munten) && zoekPast(s); });
    var f = { beter: function(a, b){ return winstVan(b, per) - winstVan(a, per) || b.kw - a.kw; }, nieuw: function(a, b){ return (b.dag === vandaag) - (a.dag === vandaag); }, kw: function(a, b){ return b.kw - a.kw; }, prijs: function(a, b){ return a.prijs - b.prijs; }, waarde: function(a, b){ return (b.kw / b.prijs) - (a.kw / a.prijs); } }[K.marktSort] || function(){ return 0; };
    return l.sort(f);
  }
  /* het uur waarop de lopende veilingen sluiten (meestal 16.00, eerder als de transfermarkt eerder dichtgaat) */
  function veilUur(){ var e = K.veilLijst.filter(function(v){ return !v.klaar && v.eind && !v.verlengd; }).map(function(v){ return v.eind; }).sort(function(a, b){ return a - b; })[0]; if (!e) return K.R.veilEindUur + '.00'; var d = new Date(e); return d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0'); }
  /* de veiling: per speler een kavel met de stand, wat hij voor jouw elftal betekent, de laatste biedingen en snel bieden */
  function veilStatus(v){
    if (v.klaar) return v.jij ? 'gewonnen' : 'klaar';
    if (v.jij) return 'hoogst';
    if (v.jijBood) return 'overboden';
    return v.bod ? 'open' : 'leeg';
  }
  function kavel(v, per){
    var st = veilStatus(v), rest = v.eind - K.nu(), slot = rest < K.R.veilVerleng * 60000 * 2;
    var w = v.waarde || K.C.waarde(v.kw), pct = v.bod ? Math.round(100 * v.bod / w) : 0;
    var band = {
      hoogst: '<b>Jij biedt het hoogst</b><span>' + K.munt(v.bod) + ' munten</span>',
      overboden: '<b>Je bent overboden</b><span>' + K.esc(v.doorNaam) + ' biedt ' + K.munt(v.bod) + '. Je munten zijn terug.</span>',
      open: '<b>Hoogste bod ' + K.munt(v.bod) + '</b><span>van ' + K.esc(v.doorNaam) + '</span>',
      leeg: '<b>Nog geen bod</b><span>startbod ' + K.munt(v.start) + ' munten</span>'
    }[st];
    var hist = (v.biedingen || []).length ? '<ol class="cb-kv-hist" aria-label="Laatste biedingen">' + v.biedingen.map(function(b, k){ var d = new Date(b.t); return '<li' + (k ? '' : ' class="top"') + '><span>' + K.esc(b.n) + '</span><b>' + K.munt(b.b) + '</b><time>' + d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0') + '</time></li>'; }).join('') + '</ol>' : '';
    var min = v.minimum, stappen = [min, min + 50, min + 100, min + 250].filter(function(x, k){ return k === 0 || x <= K.club.munten; });
    var kv = K.C.koopVanaf(K.nu()), vol = plaatsenNu() >= K.R.selectieMax(K.club.complex);
    var bied = kv ? '<p class="cb-kv-rust">Bieden kan vandaag vanaf ' + kv.uur + ' uur. Kijk alvast wie je wilt hebben.</p>' : v.jij ? '<p class="cb-kv-rust">Wacht rustig af. Biedt iemand meer, dan krijg je je ' + K.munt(v.bod) + ' munten terug en kun je opnieuw bieden.</p>' :
      vol && !K.kavelToch[v.id] ? '<div class="cb-kv-vol"><p>Je selectie is vol. Win je nu, dan krijg je je munten terug en komt hij niet bij je club.' + (K.liga && K.liga.open ? '' : ' Verkopen kan pas als de transfermarkt weer open is.') + '</p>' + (K.liga && K.liga.open ? '<button type="button" class="cb-knop cb-oker" data-naarverkoop="1">Eerst een speler verkopen</button>' : '') + '<button type="button" class="cb-link" data-kaveltoch="' + v.id + '">Toch bieden</button></div>' :
      K.club.munten < min ? '<p class="cb-kv-rust">Je hebt ' + K.munt(K.club.munten) + ' munten. Je hebt er minstens ' + K.munt(min) + ' nodig om te bieden.</p>' :
      '<div class="cb-kv-bied"><div class="cb-kv-snel" role="group" aria-label="Snel een bedrag kiezen">' + stappen.map(function(x, k){ return '<button type="button" data-veilzet="' + v.id + '|' + x + '"' + (k ? '' : ' aria-pressed="true"') + '>' + (k ? '+' + K.munt(x - min) : K.munt(x)) + '</button>'; }).join('') + '</div>' +
      '<div class="cb-kv-invoer"><label for="cbBod_' + v.id + '">Jouw bod</label><input type="number" inputmode="numeric" id="cbBod_' + v.id + '" data-veil="' + v.id + '" min="' + min + '" max="' + K.club.munten + '" step="10" value="' + min + '"><button type="button" class="cb-knop cb-oker" data-bied="' + v.id + '">Bied ' + K.munt(min) + '</button></div>' +
      '<p class="cb-kv-over" id="cbOver_' + v.id + '">Daarna heb je nog ' + K.munt(K.club.munten - min) + ' munten.</p></div>';
    return '<article class="cb-kavel kv-' + st + (slot ? ' kv-slot' : '') + '" aria-label="' + K.esc(v.naam) + '">' +
      '<div class="cb-kv-kop">' + K.gezicht(v.naam, 52, v.pos) + '<div><b>' + K.esc(v.naam) + docentTag(v.naam) + '</b><small>' + (v.inhaal ? '<i class="cb-verlengd" title="Alleen clubs met de inhaalregeling kunnen bieden">inhaalveiling</i> ' : '') + K.rolTag(v) + ' · waard ' + K.munt(w) + ' munten</small>' + vergelijk(v, per) + '</div><span class="cb-kv-kw" title="kwaliteit">' + v.kw + '</span></div>' +
      '<div class="cb-kv-band">' + band + '</div>' +
      '<div class="cb-kv-tijd"><span>' + (v.verlengd ? '<i class="cb-verlengd" title="Er kwam een bod in de laatste minuten">verlengd</i> ' : '') + 'sluit over <b data-eind="' + v.eind + '">' + K.duur(rest) + '</b></span><span>' + (v.bieders ? v.bieders + (v.bieders === 1 ? ' club biedt' : ' clubs bieden') : 'nog geen bieders') + (pct ? ' · ' + pct + '% van zijn waarde' : '') + '</span></div>' +
      hist + bied + '</article>';
  }
  /* geen veiling bezig: wat er komt, zodat je weet waarvoor je spaart */
  function veilVooruit(vn){
    if (!vn || !vn.opent || vn.opent <= K.nu()) return '';
    var dag = K.C.dagVan(vn.opent), ex = (K.R.veilExtra || {})[dag], n = ex ? ex.n : K.R.veilPerDag;
    var lo = ex ? ex.min : null, hi = ex ? ex.max : null;
    var start = function(kw){ return Math.max(50, Math.round(K.C.waarde(kw) * K.R.veilStart / 10) * 10); };
    return '<section class="cb-kaart cb-veilingen cb-veilvooruit"><div class="cb-rij"><div><span class="cb-hand">straks onder de hamer</span><h2>Veiling ' + K.esc(K.tijdTekst(vn.opent).replace(/ om .*/, '')) + '</h2></div><div class="cb-kv-klok"><span>begint over</span><b data-eind="' + vn.opent + '">' + K.duur(vn.opent - K.nu()) + '</b></div></div>' +
      '<div class="cb-kv-vooruit"><div><b>' + n + '</b><span>spelers' + (ex ? ' in plaats van ' + K.R.veilPerDag : '') + '</span></div>' + (ex ? '<div><b>' + lo + ' tot ' + hi + '</b><span>kwaliteit</span></div><div><b>' + K.munt(start(lo)) + ' tot ' + K.munt(start(hi)) + '</b><span>startbod in munten</span></div>' : '') + '<div><b>' + K.munt(K.club.munten) + '</b><span>munten heb jij nu</span></div></div>' +
      '<p class="cb-klein" style="margin:0">De veiling loopt tot ' + K.R.veilEindUur + '.00 uur. Het hoogste bod wint. Je bod gaat meteen van je munten af; word je overboden, dan krijg je ze terug.' + (plaatsenNu() >= K.R.selectieMax(K.club.complex) ? ' <b>Je selectie is vol: verkoop maandag eerst een speler, anders kun je niemand winnen.</b>' : '') + '</p></section>';
  }
  function docentTag(naam){ return K.C.isDocent(naam) ? ' <span class="cb-docent">docent</span>' : ''; }
  /* (r2) selectie vol: een keer bovenaan, met beide uitwegen. Verkopen, of het trainingscomplex uitbouwen als dat plekken oplevert */
  function volBanner(){
    var max = K.R.selectieMax(K.club.complex), n = plaatsenNu(); if (n < max) return '';
    var open = K.liga && K.liga.open, c = K.club.complex || 1, meer = c < K.R.complexMax && K.R.selectieMax(c + 1) > max ? K.R.selectieMax(c + 1) : 0;
    return '<div class="cb-kaart cb-volbanner" role="status"><p><b>Je selectie is vol: ' + n + ' van ' + max + ' spelers.</b> ' +
      (open ? 'Wil je iemand kopen of een veiling winnen? Verkoop dan eerst een speler' + (meer ? ', of bouw je trainingscomplex uit naar niveau ' + (c + 1) + '. Dan heb je ' + meer + ' plekken.' : '.') :
        'Verkopen kan pas als de transfermarkt weer opengaat. Win je toch een veiling, dan krijg je je munten terug.' + (meer ? ' Je kunt wel je trainingscomplex uitbouwen naar niveau ' + (c + 1) + ': dan heb je ' + meer + ' plekken.' : '')) + '</p>' +
      '<div class="cb-volknoppen">' + (open ? '<button type="button" class="cb-knop cb-oker" data-naarverkoop="1">Verkoop een speler</button>' : '') + (meer ? '<button type="button" class="cb-knop cb-rand" data-naarcomplex="1">Bouw je complex uit</button>' : '') + '</div></div>';
  }
  /* (r2) op een smal scherm: snel naar een deel van de transferpagina */
  function trSpring(open){
    var d = [];
    if ((K.veilLijst || []).some(function(v){ return !v.klaar; })) d.push(['.cb-veilingen', 'Veiling']);
    if (open) d.push(['#cbMarkt', 'Markt']);
    d.push(['#cbAndere', 'Andere clubs'], ['#cbSelectie', 'Je selectie']);
    return '<nav class="cb-trspring" aria-label="Spring naar">' + d.map(function(x){ return '<button type="button" data-trspring="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</nav>';
  }
  function veilKaart(vn){
    var loopt = K.veilLijst.filter(function(v){ return !v.klaar; }), klaar = K.veilLijst.filter(function(v){ return v.klaar; });
    if (!loopt.length) return veilVooruit(vn) + (klaar.length ? '<section class="cb-kaart cb-veilklaar"><h3>Afgelopen veilingen</h3>' + klaarLijst(klaar) + '</section>' : '');
    var per = perLinie();
    loopt.sort(function(a, b){ var o = { overboden: 0, hoogst: 1, open: 2, leeg: 3 }; return o[veilStatus(a)] - o[veilStatus(b)] || a.eind - b.eind; });
    return '<section class="cb-kaart cb-veilingen"><div class="cb-rij"><div><span class="cb-hand">onder de hamer</span><h2>Veiling</h2></div><div class="cb-kv-klok"><span>het hoogste bod wint om</span><b>' + veilUur() + ' uur</b></div></div>' +
      '<div class="cb-kavels">' + loopt.map(function(v){ return kavel(v, per); }).join('') + '</div>' +
      (klaar.length ? '<details class="cb-meer"><summary>Eerder vandaag (' + klaar.length + ')</summary>' + klaarLijst(klaar) + '</details>' : '') +
      '<details class="cb-meer"><summary>Hoe werkt de veiling?</summary><p class="cb-klein">Je bod gaat meteen van je munten af. Biedt een andere club meer, dan krijg je je munten terug en kun je opnieuw bieden. Elk nieuw bod is minstens ' + K.R.veilStap + ' munten (of 5%) hoger. Komt er een bod in de laatste ' + K.R.veilVerleng + ' minuten, dan loopt de veiling nog ' + K.R.veilVerleng + ' minuten door: zo heeft iedereen tijd om terug te bieden. Wint niemand een veiling, dan komt de speler op de gewone markt.</p></details></section>';
  }
  function klaarLijst(l){
    return '<ul class="cb-kv-klaar">' + l.map(function(v){ return '<li>' + K.gezicht(v.naam, 28, v.pos) + '<span><b>' + K.esc(v.naam) + docentTag(v.naam) + '</b> ' + K.rolTag(v) + ' · ' + v.kw + '</span><em>' + (v.doorNaam ? (v.jij ? 'jij, ' : K.esc(v.doorNaam) + ', ') + K.munt(v.bod) : 'geen bod, nu op de markt') + '</em></li>'; }).join('') + '</ul>';
  }
  /* hoe je selectie er per linie voor staat: aantal, de beste en de zwakste basisspeler, en hoeveel plekken de formatie heeft */
  function plaatsenNu(){ return K.club.spelers.length; }
  function achternaam(n){ return String(n).split(' ').slice(1).join(' ') || n; }
  function perLinie(){
    var pl = K.C.plekken(K.club.formatie), per = {};
    ['KEE', 'VER', 'MID', 'AAN'].forEach(function(l){ per[l] = { n: 0, beste: null, zwak: null, plekken: pl.filter(function(p){ return p.pos === l; }).length }; });
    K.club.spelers.forEach(function(s){ var x = per[K.linie(s)]; x.n++; if (!x.beste || s.kw > x.beste.kw) x.beste = s; });
    pl.forEach(function(p, i){ var s = K.speler(K.club.basis[i]), x = per[p.pos]; if (s && (!x.zwak || s.kw < x.zwak.kw)) x.zwak = s; });
    return per;
  }
  /* een speler van de markt naast je eigen selectie gelegd */
  function vergelijk(s, per){
    var l = K.linie(s), x = per[l];
    if (!x.n) return '<span class="cb-vgl beter">je hebt geen ' + K.LINIE[l] + '</span>';
    if (x.zwak && s.kw > x.zwak.kw) return '<span class="cb-vgl beter">wordt basisspeler: +' + (s.kw - x.zwak.kw) + ' op ' + K.esc(achternaam(x.zwak.naam)) + '</span>';
    var d = s.kw - x.beste.kw;
    if (isTalent(s) && s.pot > x.beste.kw && d <= 0) return '<span class="cb-vgl beter">nu ' + (d === 0 ? 'even goed als' : -d + ' onder') + ' je beste ' + K.LINIE[l] + ', later +' + (s.pot - x.beste.kw) + '</span>';
    return '<span class="cb-vgl">' + (d > 0 ? '+' + d + ' op je beste ' + K.LINIE[l] : d === 0 ? 'even goed als je beste ' + K.LINIE[l] : d + ' onder je beste ' + K.LINIE[l]) + '</span>';
  }
  /* (r3) de beste betaalbare speler op de markt die in deze linie je zwakste basisspeler verbetert */
  function versterking(l, x){
    if (!x.zwak || !(K.liga && K.liga.open) || !K.marktLijst) return 0;
    var munten = K.club.munten, eigen = {}; K.club.spelers.forEach(function(s){ eigen[s.id] = 1; });
    return K.marktLijst.filter(function(s){ return K.linie(s) === l && !eigen[s.id] && s.prijs <= munten && s.kw > x.zwak.kw; }).reduce(function(m, s){ return Math.max(m, s.kw - x.zwak.kw); }, 0);
  }
  function nodigKaart(per){
    var vol = plaatsenNu() >= K.R.selectieMax(K.club.complex);
    return '<div class="cb-nodig" role="group" aria-label="Waar heb je spelers nodig">' + ['KEE', 'VER', 'MID', 'AAN'].map(function(l){
      var x = per[l], wil = x.plekken + 1, kort = x.n < wil, plus = kort ? 0 : versterking(l, x), filt = [['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']].filter(function(f){ return f[0] === l; })[0][1];
      return '<button type="button" class="cb-nodigvak' + (kort ? ' kort' : plus ? ' beter' : '') + '" data-mf="' + l + '" aria-pressed="' + (K.marktFilter === l) + '"><span>' + filt + '</span><b>' + x.n + '</b>' +
        '<small>' + (x.beste ? 'beste ' + x.beste.kw : 'nog niemand') + (x.zwak ? ' · zwakste basis ' + x.zwak.kw : '') + '</small><em>' + (kort ? (x.n < x.plekken ? 'te weinig voor je formatie' : 'geen reserve') : plus ? 'versterking te koop: +' + plus + (vol ? ' (eerst verkopen)' : '') : 'genoeg') + '</em></button>';
    }).join('') + '</div>';
  }
  function marktRij(s, per, vandaag){
    var t = K.club, te = t.munten < s.prijs, vol = plaatsenNu() >= K.R.selectieMax(K.club.complex), gevolgd = (t.volg || []).some(function(v){ return v.id === s.id; }), kv = K.C.koopVanaf(K.nu());
    var actie = kv ? '<span class="cb-tekort">kopen vanaf ' + kv.uur + '</span>' : te ? '<span class="cb-tekort">nog ' + K.munt(s.prijs - t.munten) + ' munten nodig</span>' :
      vol ? '<span class="cb-koopknoppen"><button type="button" class="cb-knop cb-oker" disabled title="Je selectie is vol. Verkoop eerst een speler of bouw je complex uit.">' + (s.club ? 'Kopen' : 'Contract geven') + '</button></span>' :
      '<span class="cb-koopknoppen"><button type="button" class="cb-knop cb-oker" data-koop="' + s.id + '">' + (s.club ? 'Kopen' : 'Contract geven') + '</button></span>';
    var ster = '<button type="button" class="cb-ster" data-volg="' + s.id + '" aria-pressed="' + gevolgd + '" title="' + (gevolgd ? 'Van je volglijst halen' : 'Op je volglijst zetten') + '" aria-label="' + K.esc(s.naam) + (gevolgd ? ' van je volglijst halen' : ' volgen') + '">' + (gevolgd ? K.ic('★', 'ster', 20) : K.ic('☆', 'sterleeg', 20)) + '</button>';
    return '<div class="cb-mrij' + (te ? ' cb-te' : '') + (isTalent(s) ? ' cb-mtalent' : '') + '" data-zoek="' + K.esc((s.naam + ' ' + (s.club || '')).toLowerCase()) + '">' + spGz(s, K.gezicht(s.naam, 30, s.pos), 'markt') + '<div><b>' + spNaam(s, 'markt') + docentTag(s.naam) + talentTag(s) + (s.dag === vandaag ? ' <span class="cb-vers">nieuw</span>' : '') + '</b><small>' + (s.club ? 'van ' + K.esc(s.club) : 'vrije speler') + '<span class="cb-telkw"> · ' + K.linie(s) + ' · kwaliteit ' + s.kw + '</span>' + talentTekst(s) + '</small>' + vergelijk(s, per) + '</div><b class="cb-mplek">' + K.rolTag(s) + '</b><span class="cb-weg"><b>' + s.kw + '</b></span><b class="cb-mprijs">' + (s.was ? '<s class="cb-was">' + K.munt(s.was) + '</s> ' : '') + K.munt(s.prijs) + '</b>' + actie + ster + '</div>';
  }
  /* een speler uit je selectie: basis of bank, fit, wat hij oplevert en of de assistent hem zou laten gaan */
  function selectieRij(s, per, open){
    var t = K.club, basis = t.basis.indexOf(s.id) >= 0, x = per[K.linie(s)];
    var laatsteKee = s.pos === 'KEE' && t.spelers.filter(function(y){ return y.pos === 'KEE' && (s.huur || !y.huur); }).length <= 1, terugVanaf = s.huur && s.huur.sinds ? s.huur.sinds + K.R.huurTerugDagen * 864e5 : 0, teVroeg = !!s.huur && terugVanaf > K.nu(), kan = (open || !!s.huur) && t.spelers.length > K.R.selectieMin && !laatsteKee && !teVroeg;
    var waarom = teVroeg ? 'Terugsturen kan na ' + K.R.huurTerugDagen + ' dagen: vanaf ' + K.dagKort(terugVanaf) : s.huur && kan ? 'Stuur hem eerder terug naar ' + s.huur.club + '. De huur krijg je niet terug.' : !open && !s.huur ? 'De markt is dicht' : laatsteKee ? 'Je hebt een eigen keeper nodig' : t.spelers.length <= K.R.selectieMin ? 'Je hebt minstens ' + K.R.selectieMin + ' spelers nodig' : '';
    var tip = '';
    if (s.jeugd && s.kw < s.pot) tip = '<p class="cb-tip houden">Talent: hij groeit nog tot ' + s.pot + '. Houden loont.</p>';
    else if (!basis && !s.legende && !s.huur && x.beste && x.beste.id !== s.id && s.kw <= x.beste.kw - 6 && x.n > x.plekken + 1) tip = '<p class="cb-tip">Tip: verkopen. Hij zit op de bank en is ' + (x.beste.kw - s.kw) + ' zwakker dan je beste ' + K.LINIE[K.linie(s)] + '.</p>';
    var z = K.zeker && K.zeker.id === s.id && K.zeker.t > K.nu();
    return '<div class="cb-selrij' + (basis ? ' basis' : '') + '">' + spGz(s, K.gezicht(s.naam, 26, s.pos), 'eigen') + '<div class="cb-selinfo"><b>' + spNaam(s, 'eigen') + docentTag(s.naam) + K.kaartjes(s) + '</b><small><i class="cb-rolchip' + (basis ? ' basis' : '') + '">' + (basis ? 'basis' : 'bank') + '</i>' + K.rolTag(s) + ' · ' + s.kw + (s.jeugd ? ' · talent' : '') + (s.huur ? ' · <b class="cb-huurtag">gehuurd tot ' + totMoment(s.huur.tot) + '</b>' : '') + '</small>' + K.uitRegel(s) + K.fitStreep(s.fit, true) + '</div>' +
      '<div class="cb-selknop"><button type="button" class="cb-knop ' + (z ? 'cb-oker' : 'cb-rand') + ' cb-smal" data-verkoop="' + s.id + '"' + (kan ? '' : ' disabled') + ' title="' + waarom + '">' + (s.huur ? (teVroeg ? 'Terugsturen vanaf ' + K.dagKort(terugVanaf) : z ? 'Zeker? Geen munten terug' : 'Terugsturen') : z ? 'Zeker? +' + K.munt(K.verkoopPrijs(s)) : 'Verkopen · ' + K.munt(K.verkoopPrijs(s))) + '</button>' +
      '</div>' + tip + '</div>';
  }
  /* een bericht bij een voorstel: zelf typen (hoogstens C.VS_ZINMAX tekens), met voorbeelden uit C.VS_ZINNEN; en het bericht tonen */
  function vsZinKeuze(soort, id, tekst){ return '<label class="cb-veld cb-vszinkeuze"><span>' + (soort === 'antwoord' ? 'Bericht bij nee of een tegenbod' : 'Bericht erbij') + ' <small>(mag)</small></span><input type="text" id="' + id + '" maxlength="' + K.C.VS_ZINMAX + '" autocomplete="off" list="cbVsTips_' + soort + '" placeholder="typ een kort bericht" value="' + K.esc(tekst || '') + '"><datalist id="cbVsTips_' + soort + '">' + (K.C.VS_ZINNEN[soort] || []).map(function(z){ return '<option value="' + K.esc(z) + '">'; }).join('') + '</datalist></label>'; }
  function vsZinToon(tekst, wie){ return tekst ? '<q class="cb-vszin">' + (wie ? '<b>' + K.esc(wie) + ':</b> ' : '') + K.esc(tekst) + '</q>' : ''; }
  function huurDuur(d){ return d ? 'voor ' + d + ' dagen' : 'voor de rest van het seizoen'; }
  function vsTekst(x, ik){ return (x.soort === 'huur' ? 'huren ' + huurDuur(x.dagen) : 'kopen') + ' voor ' + K.munt(x.status === 'tegen' || x.status === 'akkoord' ? x.tegen : x.bedrag) + ' munten'; }
  function vsAndereKaart(){
    if (!K.vsData) return '<section class="cb-kaart" id="cbAndere"><h2>Spelers van andere clubs</h2>' + K.skelet('rijen') + '</section>';
    var clubs = K.vsData.clubs || [], kr = K.vsData.kruis || null, toon = K.vsData.toon || K.vsData.div || 0;
    /* kiezen in welke divisie je kijkt: je eigen divisie eerst */
    var divs = (K.vsData.divs || []).slice(); if (K.vsData.div && divs.indexOf(K.vsData.div) < 0) divs.push(K.vsData.div); divs.sort(function(a, b){ return a - b; });
    /* (r4) de divisie als keuzelijst naast de club, je eigen divisie bovenaan */
    var divsV = divs.filter(function(n){ return n === K.vsData.div; }).concat(divs.filter(function(n){ return n !== K.vsData.div; }));
    var kies = divs.length > 1 ? '<label class="cb-veld cb-vsdivkies"><span>Divisie</span><select id="cbVsDiv">' + divsV.map(function(n){ return '<option value="' + n + '"' + (n === toon ? ' selected' : '') + '>' + K.esc(K.C.divNaam(n)) + (n === K.vsData.div ? ' (jouw divisie)' : '') + '</option>'; }).join('') + '</select></label>' : '';
    var krRegel = !kr ? '' : '<p class="cb-klein cb-vsregel cb-vskruis"><b>Transfer met een andere divisie.</b> ' + (kr.dicht ? K.esc(kr.dicht.charAt(0).toUpperCase() + kr.dicht.slice(1)) + '.' :
      'De prijs moet bij de waarde van de speler liggen. Per week kun je ' + kr.max + (kr.max === 1 ? ' speler' : ' spelers') + ' halen (kopen of huren, deze week ' + kr.n + ' van ' + kr.max + ') en ' + kr.max + (kr.max === 1 ? ' speler' : ' spelers') + ' laten gaan (verkopen of verhuren, deze week ' + (kr.uit || 0) + ' van ' + kr.max + '). Dezelfde speler wisselt niet twee keer binnen ' + (kr.dagen || 7) + ' dagen.' + (kr.grens ? ' Uit een hogere divisie kan een speler van hoogstens kwaliteit ' + kr.grens + ' komen.' : '') + ' In de laatste ' + kr.slot + ' speelrondes kan het niet.') + '</p>';
    if (!clubs.length) return '<section class="cb-kaart" id="cbAndere"><h2>Spelers van andere clubs</h2>' + kies + '<p class="cb-klein">Er zitten nog geen andere leerlingenclubs in ' + (kr ? 'deze' : 'je') + ' divisie.</p></section>';
    if (!clubs.some(function(c){ return c.id === K.vsClub; })) K.vsClub = clubs[0].id;
    var c = clubs.filter(function(x){ return x.id === K.vsClub; })[0], lopend = {};
    /* kopen van klasgenoten: hoogstens zoveel per week, en een gekochte speler zit een week vast (huren kan altijd) */
    var kp = K.vsData.koop || { n: 0, max: 99, dagen: 7 }, weekVol = kp.n >= kp.max;
    (K.vsData.uit || []).forEach(function(x){ lopend[x.speler.id] = 1; });
    var vsSort = c.spelers.slice().sort(function(a, b){ return b.kw - a.kw; }), vsVouw = vsAlleClub !== K.vsClub && vsSort.length > 8;
    var rijen = vsSort.filter(function(sp, i){ return !vsVouw || i < 6 || sp.id === K.vsOpen; }).map(function(sp){
      var pr = K.vsOpen === sp.id ? K.vsKruisPrijs(sp) : null, krVol = kr && kr.n >= kr.max;
      var knop = sp.huur ? '<span class="cb-tekort">gehuurd</span>' : lopend[sp.id] ? '<span class="cb-tekort">voorstel loopt</span>' : K.vsData.dicht || (kr && kr.dicht) ? '' : kr && kr.grens && sp.kw > kr.grens ? '<span class="cb-tekort">te sterk voor jouw divisie</span>' :
        '<button type="button" class="cb-knop ' + (K.vsOpen === sp.id ? 'cb-oker' : 'cb-rand') + ' cb-smal" data-vsopen="' + K.esc(sp.id) + '" aria-expanded="' + (K.vsOpen === sp.id) + '">Bod doen</button>';
      var form = K.vsOpen !== sp.id ? '' : '<div class="cb-vsform"><div class="cb-seg" role="group" aria-label="Kopen of huren"><button type="button" data-vssoort="koop" aria-pressed="' + (K.vsSoort === 'koop') + '">Kopen</button><button type="button" data-vssoort="huur" aria-pressed="' + (K.vsSoort === 'huur') + '">Huren</button></div>' +
        (K.vsSoort === 'huur' ? '<label class="cb-veld"><span>Hoe lang</span><select id="cbVsDagen">' + [3, 7, 14, 0].map(function(d){ return '<option value="' + d + '"' + (d === K.vsDagen ? ' selected' : '') + '>' + (d ? d + ' dagen' : 'rest van het seizoen') + '</option>'; }).join('') + '</select></label>' : '') +
        (krVol ? '<p class="cb-vsnee">Je hebt deze week al een speler uit een andere divisie gehaald. Maandag kan het weer.</p>' :
        K.vsSoort === 'koop' && (sp.vast > K.nu() || weekVol) ? '<p class="cb-vsnee">' + (sp.vast > K.nu() ? K.esc(sp.naam) + ' is net van club gewisseld en kan tot ' + K.tijdTekst(sp.vast).split(' om ')[0] + ' niet gekocht worden.' : 'Je hebt deze week al ' + kp.max + ' transfers met klasgenoten gedaan. Maandag kan het weer.') + ' Huren kan wel.</p>' :
        '<label class="cb-veld"><span>Jouw bod in munten' + (pr ? ' <small>(tussen ' + K.munt(pr[0]) + ' en ' + K.munt(pr[1]) + ')</small>' : '') + '</span><input type="number" inputmode="numeric" id="cbVsBedrag" min="' + (pr ? pr[0] : K.R.vsMin) + '" max="' + (pr ? Math.min(pr[1], K.club.munten) : K.club.munten) + '" step="10" value="' + Math.min(K.club.munten, K.vsVoorstel(sp)) + '"></label>' + vsZinKeuze('bod', 'cbVsZin', K.vsZinBod) +
        '<button type="button" class="cb-knop cb-oker" data-vsstuur="' + K.esc(sp.id) + '">Voorstel sturen</button>') +
        (isTalent(sp) ? '<p class="cb-klein cb-talentuitleg"><i class="cb-talent">talent</i> ' + K.esc(sp.naam) + ' is nu ' + sp.kw + ' en groeit tot ' + sp.pot + ' als hij speelt: elke ' + K.R.jeugdGroeiPer + ' wedstrijden een punt. Hij blijft een talent als je hem koopt of huurt.</p>' : '') +
        '<p class="cb-klein">Hij is ' + K.munt(K.vsWaarde(sp.kw)) + ' munten waard. Je munten gaan opzij tot ' + K.esc(c.naam) + ' antwoordt; zegt de club nee of antwoordt hij niet binnen een dag, dan krijg je ze terug.' + (K.vsSoort === 'huur' ? ' Na de huur gaat hij vanzelf terug.' : '') + '</p></div>';
      return '<div class="cb-vsrij">' + spGz(sp, K.gezicht(sp.naam, 28, sp.pos), 'vs') + '<div><b>' + spNaam(sp, 'vs') + talentTag(sp) + '</b><small>' + K.rolTag(sp) + ' · kwaliteit ' + sp.kw + talentTekst(sp) + ' · waard ' + K.munt(K.vsWaarde(sp.kw)) + '</small></div>' + knop + form + '</div>';
    }).join('');
    return '<section class="cb-kaart" id="cbAndere"><div class="cb-rij"><h2>Spelers van andere clubs</h2><span class="cb-klein">altijd kopen of huren, de andere club beslist</span></div>' +
      '<div class="cb-vskies">' + kies + '<label class="cb-veld cb-vsclubs"><span>Club</span><select id="cbVsClub">' + clubs.map(function(x){ return '<option value="' + K.esc(x.id) + '"' + (x.id === K.vsClub ? ' selected' : '') + '>' + K.esc(x.naam) + ' (' + x.spelers.length + ' spelers)</option>'; }).join('') + '</select></label></div>' +
      (K.vsData.dicht ? '<p class="cb-klein cb-vsregel cb-vskruis"><b>' + K.esc(K.vsData.dicht.charAt(0).toUpperCase() + K.vsData.dicht.slice(1)) + '.</b> Na de ' + (/Lentebeker/.test(K.vsData.dicht) ? 'Lentebeker' : 'Kerstbeker') + ' kan het weer.</p>' : kr && kr.dicht ? krRegel : '') +
      '<details class="cb-meer cb-vsregels"><summary>Regels voor kopen en huren' + (kp.max < 99 ? ' · deze week ' + kp.n + ' van ' + kp.max : '') + (kr && !kr.dicht ? ' · andere divisie ' + kr.n + ' van ' + kr.max : '') + '</summary>' +
      '<p class="cb-klein cb-vsregel">Kopen van een klasgenoot: hoogstens ' + kp.max + ' transfers per week (kopen en verkopen samen), deze week ' + kp.n + ' van ' + kp.max + '. Een gekochte speler kan ' + kp.dagen + ' dagen niet opnieuw verkocht worden. Voor huren geldt dit niet.</p>' + (!K.vsData.dicht && kr && !kr.dicht ? krRegel : '') + '</details>' +
      '<div class="cb-vslijst">' + rijen + '</div>' + (vsVouw ? '<button type="button" class="cb-knop cb-rand cb-smal cb-marktalle" data-vsalle="1">Toon alle ' + vsSort.length + ' spelers</button>' : '') + '</section>';
  }
  function vsKaart(){
    if (!K.vsData) return '';
    var bij = K.vsData.in || [], van = K.vsData.uit || [], huur = K.vsData.huur || [];
    if (!bij.length && !van.length && !huur.length) return '';
    var nog = function(x){ var u = Math.max(0, Math.round((x.tot - K.nu()) / 3600000)); return u >= 1 ? 'nog ' + u + ' uur' : 'nog even'; };
    var rij = function(x, isIn){
      if (isIn){
        if (x.status === 'tegen') return '<li><b>' + K.esc(x.vanNaam) + '</b> wil ' + K.esc(x.speler.naam) + ' ' + (x.soort === 'huur' ? 'huren ' + huurDuur(x.dagen) : 'kopen') + '. Jij vroeg ' + K.munt(x.tegen) + ' munten in plaats van ' + K.munt(x.bedrag) + '. <span class="cb-klein">Wacht op antwoord (' + nog(x) + ').</span></li>';
        if (x.status === 'akkoord') return '<li><b>' + K.esc(x.vanNaam) + '</b> zegt ja op je tegenbod voor ' + K.esc(x.speler.naam) + '. De ' + (x.soort === 'huur' ? 'huur' : 'verkoop') + ' gaat nu door.</li>';
        return '<li class="cb-vsvraag"><span><b>' + K.esc(x.vanNaam) + '</b> wil ' + K.esc(x.speler.naam) + ' ' + vsTekst(x) + '. Hij is ' + K.munt(K.vsWaarde(x.speler.kw)) + ' waard. <span class="cb-klein">' + nog(x) + ' om te antwoorden</span>' + (x.soort === 'huur' ? '' : zelfVerkopen(K.speler(x.speler.id), x.bedrag, K.liga && K.liga.open, 'span')) + vsZinToon(x.zin, x.vanNaam) + '</span>' + vsZinKeuze('antwoord', 'cbVsZin_' + K.esc(x.id), '') +
          '<span class="cb-vsknoppen"><button type="button" class="cb-knop cb-oker cb-smal" data-vsant="' + K.esc(x.id) + '|ja">Ja</button><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + K.esc(x.id) + '|nee">Nee</button>' +
          '<label class="cb-vstegen"><span class="sronly">Tegenbod</span><input type="number" inputmode="numeric" min="' + K.R.vsMin + '" step="10" id="cbVsTegen_' + K.esc(x.id) + '" placeholder="ander bedrag"></label><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + K.esc(x.id) + '|tegen">Tegenbod</button></span></li>';
      }
      if (x.status === 'tegen') return '<li class="cb-vsvraag"><span><b>' + K.esc(x.naarNaam) + '</b> wil ' + K.esc(x.speler.naam) + ' ' + (x.soort === 'huur' ? 'verhuren' : 'verkopen') + ' voor ' + K.munt(x.tegen) + ' munten, niet voor ' + K.munt(x.bedrag) + '. <span class="cb-klein">' + nog(x) + ' om te antwoorden</span>' + vsZinToon(x.zin2, x.naarNaam) + '</span>' +
        '<span class="cb-vsknoppen"><button type="button" class="cb-knop cb-oker cb-smal" data-vsant="' + K.esc(x.id) + '|ja">Ja, voor ' + K.munt(x.tegen) + '</button><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + K.esc(x.id) + '|nee">Nee</button></span></li>';
      if (x.status === 'akkoord') return '<li>Afgesproken: je ' + (x.soort === 'huur' ? 'huurt' : 'koopt') + ' ' + K.esc(x.speler.naam) + ' van ' + K.esc(x.naarNaam) + ' voor ' + K.munt(x.tegen) + ' munten. Hij komt bij je zodra ' + K.esc(x.naarNaam) + ' Clubbaas opent.</li>';
      return '<li class="cb-vsvraag"><span>Je wilt ' + K.esc(x.speler.naam) + ' van <b>' + K.esc(x.naarNaam) + '</b> ' + vsTekst(x) + '. <span class="cb-klein">Wacht op antwoord (' + nog(x) + ').</span></span><span class="cb-vsknoppen"><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + K.esc(x.id) + '|nee">Intrekken</button></span></li>';
    };
    return '<div class="cb-kaart cb-vskaart"><h3>Voorstellen</h3>' +
      (bij.length ? '<p class="cb-vskop">Voor jouw spelers</p><ul class="cb-vsul">' + bij.map(function(x){ return rij(x, true); }).join('') + '</ul>' : '') +
      (van.length ? '<p class="cb-vskop">Jouw voorstellen</p><ul class="cb-vsul">' + van.map(function(x){ return rij(x, false); }).join('') + '</ul>' : '') +
      (huur.length ? '<p class="cb-vskop">Huur</p><ul class="cb-vsul">' + huur.map(function(h){ return '<li>' + (h.uit ? K.esc(h.naam) + ' speelt tot ' + totMoment(h.tot) + ' bij ' + K.esc(h.club) + '.' : 'Je huurt ' + K.esc(h.naam) + ' van ' + K.esc(h.club) + ' tot ' + totMoment(h.tot) + '.') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }
  function volgKaart(open){
    var l = K.club.volg || [];
    if (!l.length) return '<div class="cb-kaart cb-volgkaart"><h3>Volglijst</h3><p class="cb-klein" style="margin:0">Zet een ster bij een speler op de markt. Dan zie je hier of hij nog te koop is.</p></div>';
    return '<div class="cb-kaart cb-volgkaart"><div class="cb-rij"><h3>Volglijst</h3><span class="cb-klein">' + l.length + ' van ' + K.R.volgMax + '</span></div><div class="cb-bank">' + l.map(function(v){
      var m = (K.marktLijst || []).filter(function(s){ return s.id === v.id; })[0];
      var stand = !open ? 'de markt is dicht' : !K.marktLijst ? '...' : m ? 'te koop voor <b>' + K.munt(m.prijs) + '</b>' + (m.prijs < v.prijs ? ' (was ' + K.munt(v.prijs) + ')' : '') : 'niet meer te koop';
      return '<div class="cb-selrij' + (open && K.marktLijst && !m ? ' weg' : '') + '">' + K.gezicht(v.naam, 26, v.pos) + '<div class="cb-selinfo"><b>' + K.esc(v.naam) + '</b><small>' + K.rolTag(v) + ' · ' + v.kw + ' · ' + stand + '</small></div>' +
        '<div class="cb-selknop">' + (open && m && !K.C.koopVanaf(K.nu()) && K.club.munten >= m.prijs && plaatsenNu() < K.R.selectieMax(K.club.complex) ? '<button type="button" class="cb-knop cb-oker cb-smal" data-koop="' + m.id + '">Kopen</button>' : '') + '<button type="button" class="cb-link" data-volg="' + v.id + '">weghalen</button></div></div>';
    }).join('') + '</div></div>';
  }
  /* (r3) naast een bod: wat zelf verkopen op de markt oplevert en of hij in je basis staat */
  function zelfVerkopen(s, bod, open, tag){
    if (!s) return '';
    tag = tag || 'p';
    var rol = K.club.basis.indexOf(s.id) >= 0 ? 'hij staat in je basis' : 'hij zit op de bank', zelf = K.verkoopPrijs(s);
    if (!open) return '<' + tag + ' class="cb-zelfverkoop">Zelf verkopen kan nu niet, de markt is dicht. ' + rol.charAt(0).toUpperCase() + rol.slice(1) + '.</' + tag + '>';
    return '<' + tag + ' class="cb-zelfverkoop">Zelf verkopen op de markt levert ' + K.munt(zelf) + ' munten op. ' + rol.charAt(0).toUpperCase() + rol.slice(1) + '.' + (bod > zelf ? ' <b>+' + K.munt(bod - zelf) + ' meer dan zelf verkopen</b>' : '') + '</' + tag + '>';
  }
  function tekenTransfers(){
    var open = K.liga && K.liga.open, t = K.club, vn = (K.liga && K.liga.venster) || { tot: K.R.transferTot, weer: 'seizoen' }, vandaag = K.C.dagVan(Date.now()), per = perLinie();
    var bod = t.bod ? '<div class="cb-kaart cb-bod"><h3>Bod op ' + K.esc(t.bod.naam) + '</h3><p class="cb-klein" style="margin:0">' + K.esc(t.bod.club) + ' biedt ' + K.munt(t.bod.prijs) + ' munten. Hij is ' + K.munt((K.speler(t.bod.id) || {}).waarde || 0) + ' waard.</p>' + zelfVerkopen(K.speler(t.bod.id), t.bod.prijs, open) +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-rand" data-bod="0">Weigeren</button><button type="button" class="cb-knop cb-oker" data-bod="1">Verkopen voor ' + K.munt(t.bod.prijs) + '</button></div></div>' : '';
    var filters = [['alles', 'Alles'], ['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']];
    if ((K.marktLijst || []).some(isTalent) || K.marktFilter === 'talent') filters.push(['talent', 'Talenten']);
    /* (v780) een transferweek die nog komt: van tot en met, en de inhaaldag ervoor */
    var weekKomt = !open && vn.opentExtra && vn.extraTot && vn.extraTot - vn.opent > 864e5;
    /* een extra periode van een paar dagen is geen transferdag: ook niet op de laatste dag */
    var ex = open && K.C.extraVenster(K.nu()), week = !!ex && ex[1] - ex[0] > 864e5;
    var inhaalZin = weekKomt && vn.inhaal ? (vn.inhaalIk ? ' Jouw club heeft de inhaalregeling: jij mag er al op ' + K.dagKort(vn.inhaal) + ' vanaf ' + K.uurTekst(vn.inhaal) + ' uur in.' : ' Op ' + K.dagKort(vn.inhaal) + ' mogen alleen clubs met de inhaalregeling er al in.') : '';
    var markt = !open ? '<p class="cb-klein">De transfermarkt is dicht. ' + (weekKomt ? 'Van ' + K.dagKort(vn.opent) + ' tot en met ' + K.dagKort(vn.extraTot) + ' is hij open, met elke dag nieuwe spelers.' + inhaalZin : vn.weer === 'midden' ? 'Halverwege het seizoen gaat hij ' + K.R.middenRondes + ' speelrondes open, met nieuwe spelers.' : 'Hij gaat weer open na de laatste speelronde van het seizoen en blijft open tot en met speelronde ' + K.R.transferTot + '.') + '</p>' :
      !K.marktLijst ? K.skelet('rijen') :
      (function(){
        var rijen = marktSorteer(K.marktLijst, vandaag, per), MAX = 8, vouw = !marktAlle && rijen.length > MAX + 2;
        return '<div class="cb-markt' + ((K.marktZoek || '').trim() ? ' zoekt' : '') + '"><div class="cb-mrij cb-kop"><span></span><span>Speler</span><span>Plek</span><span class="cb-weg">Kwaliteit</span><span>Prijs</span><span></span><span></span></div>' +
          rijen.map(function(s, i){ var h = marktRij(s, per, vandaag); return vouw && i >= MAX ? h.replace('<div class="cb-mrij', '<div class="cb-mvouw cb-mrij') : h; }).join('') + '</div>' +
          (vouw ? '<button type="button" class="cb-knop cb-rand cb-smal cb-marktalle" data-marktalle="1">Toon alle ' + rijen.length + ' spelers</button>' : '');
      })();
    var groepen = [['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']].map(function(g){
      var l = t.spelers.filter(function(s){ return K.linie(s) === g[0]; }).sort(function(a, b){ return (t.basis.indexOf(b.id) >= 0) - (t.basis.indexOf(a.id) >= 0) || b.kw - a.kw; });
      return '<div class="cb-selgroep"><h4>' + g[1] + ' <span>' + l.length + '</span></h4>' + (l.length ? l.map(function(s){ return selectieRij(s, per, open); }).join('') : '<p class="cb-klein">Niemand. Kijk op de markt.</p>') + '</div>';
    }).join('');
    var selectie = '<div class="cb-kaart' + (open ? '' : ' cb-selbreed') + '" id="cbSelectie"><div class="cb-rij"><h3>Je selectie</h3><span class="cb-klein">' + plaatsenNu() + ' van ' + K.R.selectieMax(K.club.complex) + ' plekken</span></div><div class="cb-selgroepen">' + groepen + '</div>' +
      '<p class="cb-klein">De markt is voor iedereen in je divisie hetzelfde, en elke speler bestaat maar een keer: wie hem het eerst koopt, heeft hem. Verkopen levert ' + Math.round(K.R.verkoop * 100) + '% van de waarde op; de speler komt dan op de markt van je divisie.</p></div>';
    /* (2.2) markt dicht: geen lijst met lege plekken en geen filters; eerst je eigen selectie, de rest klap je open */
    var kort = !open && K.C.updateAan('2.2', K.nu());
    K.$('cb-transfers').innerHTML = '<div class="cb-transfer' + (kort ? ' cb-trkort' : '') + '"><div class="cb-kol">' + (kort ? '' : trSpring(open)) + volBanner() + veilKaart(vn) + (kort ? '' :
      '<section class="cb-kaart"><div class="cb-rij"><h2>Waar heb je spelers nodig?</h2><span class="cb-klein">met je formatie ' + K.esc(t.formatie) + ' · klik om op de markt te zoeken</span></div>' + nodigKaart(per) + '</section>') +
      '<section class="cb-kaart' + (open ? '' : ' cb-dicht') + '" id="cbMarkt"><div class="cb-rij"><h2>Transfermarkt</h2><span class="cb-klein" style="color:#EA9836;font-weight:600">' + (open ? (vn.verleng ? 'extra transferdagen voor jouw club, open tot ' + K.tijdTekst(vn.dicht) + ' uur' : vn.extra && week ? 'transferweek, open tot ' + K.tijdTekst(vn.dicht) + ' uur' : vn.extra ? 'extra transferdag, open tot ' + new Date(vn.dicht).getHours() + '.' + String(new Date(vn.dicht).getMinutes()).padStart(2, '0') + ' uur' : vn.totDag ? 'open tot ' + K.tijdTekst(vn.totDag) + ' uur' : vn.midden ? 'halverwege open tot en met speelronde ' + vn.tot : 'open tot en met speelronde ' + vn.tot) + (vn.verleng ? '' : ' · elke dag nieuwe spelers') : weekKomt ? 'transferweek ' + K.dagKort(vn.opent).replace(/^[a-z]+ /, '') + ' t/m ' + K.dagKort(vn.extraTot).replace(/^[a-z]+ /, '') : vn.opentExtra && vn.opent ? 'dicht tot ' + K.tijdTekst(vn.opent).replace(/ om .*/, '') : vn.weer === 'midden' ? 'dicht tot halverwege het seizoen' : 'dicht tot het volgende seizoen') + '</span></div>' +
      (!open && vn.opent && vn.opent > K.nu() ? '<div class="cb-dichtklok cb-opentklok"><span>De transfermarkt gaat weer open over</span><b data-eind="' + vn.opent + '">' + K.duur(vn.opent - K.nu()) + '</b><small>' + K.tijdTekst(vn.opent) + ' uur' + (weekKomt ? ': de transferweek, tot en met ' + K.dagKort(vn.extraTot) + ' ' + K.uurTekst(vn.extraTot) + ' uur.' : vn.opentExtra ? ': een extra transferdag.' : ', na ' + (vn.weer === 'midden' ? 'de speelronde halverwege het seizoen' : 'de laatste speelronde van het seizoen') + '.') + '</small></div>' : '') +
      (K.club.achter && K.club.achter.korting ? '<div class="cb-inhaal"><b>Inhaalregeling</b><p>' + (K.club.achter.heel ? 'Je beste elf en je training tellen samen. ' + K.esc(K.club.naam) + ' is ' : 'De elf van ' + K.esc(K.club.naam) + ' is gemiddeld ') + String(K.club.achter.verschil).replace('.', ',') + (K.club.achter.heel ? ' punten zwakker dan de clubs van je klasgenoten in de divisie. Daarom' : ' punten zwakker dan die van je klasgenoten in de divisie. Daarom') + ' koop je spelers op de markt met ' + Math.round(K.club.achter.korting * 100) + '% korting, en laat elke ' + K.R.inhaalPer + ' goede antwoorden je zwakste basisspeler een punt groeien.</p></div>' : '') +
      (open && K.C.koopVanaf(K.nu()) ? '<div class="cb-dichtklok cb-opentklok"><span>Kopen en bieden kan over</span><b data-eind="' + K.C.koopVanaf(K.nu()).t + '">' + K.duur(K.C.koopVanaf(K.nu()).t - K.nu()) + '</b><small>Om ' + K.C.koopVanaf(K.nu()).uur + ' uur. Tot die tijd kun je rondkijken, spelers volgen en verkopen.</small></div>' : '') +
      (open && vn.dicht && vn.dicht > K.nu() ? '<div class="cb-dichtklok"><span>De transfermarkt sluit over</span><b data-eind="' + vn.dicht + '">' + K.duur(vn.dicht - K.nu()) + '</b><small>' + K.dagKort(vn.dicht) + ' om ' + new Date(vn.dicht).getHours() + '.' + String(new Date(vn.dicht).getMinutes()).padStart(2, '0') + ' uur. Daarna kun je geen spelers meer kopen of verkopen tot de markt weer opengaat.</small></div>' : '') +
      (open ? '<div class="cb-seg" role="group" aria-label="Welke spelers">' + filters.map(function(f){ return '<button type="button" data-mf="' + f[0] + '" aria-pressed="' + (f[0] === K.marktFilter) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-marktopties"><label>Sorteer op <select id="cbMarktSort">' + [['beter', 'beste versterking eerst'], ['nieuw', 'nieuw eerst'], ['kw', 'kwaliteit (hoog eerst)'], ['prijs', 'prijs (laag eerst)'], ['waarde', 'meeste kwaliteit per munt']].map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === K.marktSort ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="cb-vink"><input type="checkbox" id="cbMarktBetaal"' + (K.marktBetaal ? ' checked' : '') + '> alleen wat ik kan betalen</label>' +
        '<label class="cb-marktzoek"><span class="sronly">Zoek een speler</span><input type="search" id="cbMarktZoek" placeholder="Zoek op naam of club" autocomplete="off" value="' + K.esc(K.marktZoek || '') + '"></label></div>' : '') + markt + '</section>' + (kort ? selectie + '<details class="cb-huismeer"><summary>Spelers van andere clubs</summary>' + vsAndereKaart() + '</details>' : vsAndereKaart() + (open ? '' : selectie)) + '</div><aside class="cb-kol">' + bod + vsKaart() + volgKaart(open) + K.pupilKaart(true) + K.topperKaart(true) + K.legendeKaart(true) + (open ? selectie : '') + '</aside></div>';
    /* om het koopmoment opnieuw tekenen, zodat de koopknoppen verschijnen */
    var kvT = K.C.koopVanaf(K.nu()); clearTimeout(tekenTransfers.kv);
    if (kvT) tekenTransfers.kv = setTimeout(function(){ if (K.scherm === 'transfers') tekenTransfers(); }, Math.min(kvT.t - K.nu() + 800, 2147483000));
    if (!K.vsData && !tekenTransfers.vsBezig){ tekenTransfers.vsBezig = 1; K.api(K.vsPad()).then(function(j){ tekenTransfers.vsBezig = 0; K.vsData = j && !j.fout ? j : { clubs: [], in: [], uit: [], huur: [] }; if (K.scherm === 'transfers') tekenTransfers(); }); }
    if (!K.marktLijst) K.api('/markt').then(function(j){ K.marktLijst = j.spelers || []; K.veilLijst = j.veilingen || []; if (K.scherm === 'transfers') tekenTransfers(); });
  }
  var KLEURDELEN = [['k1', 'Hoofdkleur'], ['k2', 'Tweede kleur'], ['mouw', 'Mouwen'], ['boord', 'Mouwboordjes'], ['kraag', 'Kraag'], ['broek', 'Broek'], ['sok', 'Sokken'], ['sokband', 'Sokbanden']];
  var KASTTABS = [['kleuren', 'Kleuren'], ['patroon', 'Patroon'], ['details', 'Details'], ['rug', 'Rug'], ['logo', 'Logo'], ['club', 'Naam en sponsor']];
  function heeft(x){ return (K.club.bezit || []).indexOf(x) >= 0; }
  function embleemPrijs(em){ return (heeft('v:' + em[1]) ? 0 : K.C.vormPrijs(em[1])) + (heeft('l:' + em[2]) ? 0 : K.C.uiterlijkPrijs('l:' + em[2])) + (heeft('s:' + em[4]) ? 0 : K.C.symboolPrijs(em[4])); }
  function tenueKosten(x){
    var nodig = [];
    function wil(k){ if (K.C.uiterlijkPrijs(k) && !heeft(k) && nodig.indexOf(k) < 0) nodig.push(k); }
    K.KITS.forEach(function(k){ var kt = x.tenues[k[0]]; wil('p:' + kt.patroon); wil('h:' + kt.hals); wil('n:' + (kt.nrStijl || 'blok')); if (kt.band) wil('a:band'); });
    wil('v:' + x.vorm); wil('l:' + x.vul);
    if (x.symbool !== 'letters') wil('s:' + x.logo);
    if (K.C.sponsorOk(x.sponsor)) wil('b:sponsor');
    return nodig.reduce(function(s, k){ return s + K.C.uiterlijkPrijs(k); }, 0);
  }
  /* (r1) wijkt wat je kiest af van wat bewaard is? */
  function tenueAnders(x){
    var c = K.club, dl = K.C.vormDelen(c.vorm), r = K.C.rugOk(c.rug);
    return (x.stoelen || '') !== (c.stoelen || '') || JSON.stringify(x.tenues) !== JSON.stringify(c.tenues) || x.logo !== c.logo || x.vorm !== dl.vorm || x.vul !== dl.vul || x.extra !== dl.extra ||
      (x.symbool === 'letters' ? x.letters : '') !== (c.letters || '') || x.stadionNaam !== (c.stadionNaam || '') || x.sponsor !== (c.sponsor || '') || x.rug.naam !== r.naam || x.rug.nr !== r.nr;
  }
  function prijsLabel(prijs, sleutel){ return !prijs ? 'gratis' : heeft(sleutel) ? 'gekocht' : K.munt(prijs) + ' munten'; }
  /* (2.1) een stukje tribune in jouw kleuren, met dezelfde verdeling als in 3D (stoel() in clubbaas-3d.js) */
  function stoelSvg(soort, k1, k2){
    var s = '<rect width="66" height="40" rx="6" fill="#222E6B"/>';
    for (var r = 0; r < 6; r++) for (var i = 0; i < 12; i++){ var vak = Math.floor(i / 4), k = soort === 'strepen' ? ((5 - r) >> 1) % 2 : soort === 'twee' ? vak % 2 : -1;
      s += '<rect x="' + (4 + i * 4.6 + vak * 2) + '" y="' + (4 + r * 5.6) + '" width="3.6" height="4" rx="1" fill="' + (k < 0 ? '#4A5AB2' : k ? K.esc(k2) : K.esc(k1)) + '"/>'; }
    return '<svg viewBox="0 0 66 40" width="66" height="40" aria-hidden="true">' + s + '</svg>';
  }
  function stoelKeuze(x, k1, k2){
    if (!K.C.STOELEN || !K.C.updateAan('2.1', K.nu())) return '';
    return '<div class="cb-veld" role="group" aria-label="Stoelen in je stadion"><span>Stoelen in je stadion</span><div class="cb-patronen drie">' + K.C.STOELEN.map(function(s){ return tegel('data-lg="stoelen" data-w="' + s[0] + '"', (x.stoelen || 'effen') === s[0], stoelSvg(s[0], k1, k2), s[1], 0); }).join('') + '</div>' +
      '<span class="cb-klein">Effen is altijd blauw. Strepen en twee kleuren krijgen de kleuren van je thuisshirt. Iedereen ziet je stoelen in 3D: in je stadion, bij goals en in de intro.</span>' +
      (K.C.deelAan('stadion') ? '<button type="button" class="cb-knop cb-rand cb-smal cb-3dkknop" data-cb3d="proef">Bekijk in 3D</button>' : '') + '</div>';
  }
  /* een keuzetegel met een plaatje, een naam en een prijs */
  function tegel(attr, aan, plaatje, naam, prijs, sleutel){ return '<button type="button" class="cb-pat" ' + attr + ' aria-pressed="' + !!aan + '">' + plaatje + '<b>' + naam + '</b><small>' + prijsLabel(prijs, sleutel) + '</small></button>'; }
  /* zelf een kleur kiezen: het kleurvenster van het apparaat */
  function kleurKies(veld, naam, kit){ return '<input type="color" class="cb-kleurkies" data-kleur="' + veld + '" value="' + K.esc(kit[veld]) + '" aria-label="' + naam + ': kies zelf een kleur" title="Kies zelf een kleur">'; }
  function stalen(veld, naam, kit){
    return '<div class="cb-kleurrij"><span>' + naam + '</span><div class="cb-stalen klein">' + kleurKies(veld, naam, kit) + K.C.KLEUREN.map(function(k){ return '<button type="button" class="cb-staal' + (kit[veld] === k[0] ? ' aan' : '') + '" style="background:' + k[0] + '" data-tk2="' + veld + '" data-w="' + k[0] + '" aria-pressed="' + (kit[veld] === k[0]) + '" aria-label="' + naam + ': ' + k[1] + '" title="' + k[1] + '"></button>'; }).join('') + '</div></div>';
  }
  function kastInhoud(x, kit, k1, k2, lt){
    if (x.tab === 'kleuren') return '<div class="cb-veld"><span>Kies zelf je kleuren</span><div class="cb-eigenkleur">' + [['k1', 'Shirt'], ['k2', 'Tweede kleur'], ['broek', 'Broek'], ['sok', 'Sokken']].map(function(o){
        return '<label>' + kleurKies(o[0], o[1], kit) + '<span>' + o[1] + '</span></label>'; }).join('') + '</div><p class="cb-kleurlet" id="cbKleurLet" role="status"' + (K.kleurLet(kit) ? '' : ' hidden') + '>' + K.esc(K.kleurLet(kit)) + '</p></div>' +
      '<div class="cb-veld"><span>Snel kiezen: een kleurencombinatie</span><div class="cb-patronen cb-presets">' + K.PRESETS.map(function(pr, i){
        var nieuw = K.presetKit(kit, pr), aan = ['k1', 'k2', 'broek', 'sok'].every(function(k){ return kit[k] === nieuw[k]; });
        return '<button type="button" class="cb-pat" data-preset="' + i + '" aria-pressed="' + aan + '">' + K.C.tenueSvg(nieuw, 44, { heel: true }) + '<b>' + pr[0] + '</b></button>'; }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Snel kiezen: de kleuren van een bekende club</span><div class="cb-patronen cb-presets">' + K.PROFS.map(function(pr, i){
        var nieuw = K.profKit(kit, pr), aan = ['k1', 'k2', 'broek', 'sok', 'patroon', 'mouw'].every(function(k){ return kit[k] === nieuw[k]; }), prijs = K.C.patroonPrijs(pr[3]);
        return '<button type="button" class="cb-pat" data-prof="' + i + '" aria-pressed="' + aan + '">' + K.C.tenueSvg(nieuw, 44, { heel: true }) + '<b>' + pr[0] + '</b>' + (prijs && !heeft('p:' + pr[3]) ? '<small>' + K.munt(prijs) + ' munten</small>' : '') + '</button>'; }).join('') + '</div></div>' +
      '<details class="cb-meer" id="cbZelfKleur"' + (x.zelf ? ' open' : '') + '><summary>Zelf elk onderdeel kiezen</summary>' + KLEURDELEN.map(function(o){ return stalen(o[0], o[1], kit); }).join('') +
      '<p class="cb-klein" style="margin:0">Kies je mouwen, sokken of kraag niet apart, dan lopen ze mee met je shirtkleuren.</p></details>';
    if (x.tab === 'patroon') return '<div class="cb-patronen">' + K.C.PATRONEN.map(function(p){ return tegel('data-tk2="patroon" data-w="' + p[0] + '"', kit.patroon === p[0], K.C.tenueSvg(Object.assign({}, kit, { patroon: p[0] }), 44), p[1], p[2], 'p:' + p[0]); }).join('') + '</div>';
    if (x.tab === 'details') return '<div class="cb-veld"><span>Hals</span><div class="cb-patronen drie">' + K.C.HALZEN.map(function(h){ return tegel('data-tk2="hals" data-w="' + h[0] + '"', kit.hals === h[0], K.C.tenueSvg(Object.assign({}, kit, { hals: h[0], patroon: 'effen' }), 44), h[1], h[2], 'h:' + h[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Letters van rugnummer en rugnaam</span><div class="cb-patronen drie">' + K.C.NRSTIJLEN.map(function(n){ return tegel('data-tk2="nrStijl" data-w="' + n[0] + '"', (kit.nrStijl || 'blok') === n[0], '<svg viewBox="0 0 60 40" width="60" height="40" aria-hidden="true"><rect width="60" height="40" rx="6" fill="' + kit.k1 + '"/>' + K.C.nummerSvg(10, 30, 32, 30, K.C.tenue(Object.assign({}, kit, { nrStijl: n[0] })), K.C.helderheid(kit.k1) > 0.55 ? '#14224C' : '#FBF6F1') + '</svg>', n[1], n[2], 'n:' + n[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Aanvoerdersband (' + prijsLabel(K.C.BANDPRIJS, 'a:band') + ')</span><div class="cb-seg"><button type="button" data-tk2="band" data-w="1" aria-pressed="' + !!kit.band + '">Om</button><button type="button" data-tk2="band" data-w="" aria-pressed="' + !kit.band + '">Geen</button></div></div>' +
      (kit.band ? stalen('bandKleur', 'Kleur van de band', kit) : '');
    if (x.tab === 'rug') return '<p class="cb-klein" style="margin:0">De naam en het nummer op de rug van je shirts. Het voorbeeld laat nu de achterkant zien.</p>' +
      '<label class="cb-veld"><span>Rugnaam (hoogstens 10 letters)</span><input id="cbRugNaam" maxlength="10" autocomplete="off" value="' + K.esc(x.rug.naam) + '" placeholder="bijvoorbeeld DE JONG"></label>' +
      '<label class="cb-veld"><span>Rugnummer (1 tot 99)</span><input id="cbRugNr" type="number" min="1" max="99" inputmode="numeric" value="' + x.rug.nr + '"></label>';
    if (x.tab === 'logo') return '<div class="cb-veld"><span>Kies een compleet embleem</span><div class="cb-emblemen">' + K.EMBLEMEN.map(function(em, i){
        var prijs = embleemPrijs(em), aan = x.vorm === em[1] && x.vul === em[2] && x.extra === em[3] && x.symbool !== 'letters' && x.logo === em[4];
        return '<button type="button" class="cb-pat" data-embleem="' + i + '" aria-pressed="' + aan + '">' + K.C.logoSvg(em[4], k1, k2, 64, '', K.vormToon(x, em[1] + ':' + em[2] + ':' + em[3]), '') + '<b>' + em[0] + '</b><small>' + (prijs ? K.munt(prijs) + ' munten' : aan || !prijs ? 'gratis' : '') + '</small></button>'; }).join('') + '</div>' +
        '<span class="cb-klein">Bij de helft staat je clubnaam erin, die komt er vanzelf in. Onder Zelf aanpassen zet je de naam aan of uit. De kleuren zijn die van je thuistenue.</span></div>' +
      '<details class="cb-meer" id="cbZelfLogo"' + (x.zelfLogo ? ' open' : '') + '><summary>Zelf aanpassen: vorm, vulling, naam en symbool</summary>' +
      '<div class="cb-veld"><span>Naam in het logo</span><div class="cb-patronen drie">' + K.C.LOGOEXTRA.map(function(e){ return '<button type="button" class="cb-pat" data-lg="extra" data-w="' + e[0] + '" aria-pressed="' + (x.extra === e[0]) + '">' + K.C.logoSvg(x.logo, k1, k2, 44, '', K.vormToon(x, x.vorm + ':' + x.vul + ':' + e[0]), lt) + '<b>' + e[1] + '</b><small>gratis</small></button>'; }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Vorm</span><div class="cb-patronen vier">' + K.C.LOGOVORMEN.map(function(v){ return tegel('data-lg="vorm" data-w="' + v[0] + '"', x.vorm === v[0], K.C.logoSvg(x.logo, k1, k2, 32, '', K.vormToon(x, v[0] + ':' + x.vul + ':' + x.extra), lt), v[1], v[2], 'v:' + v[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Vulling</span><div class="cb-patronen vijf">' + K.C.LOGOVULLING.map(function(v){ return tegel('data-lg="vul" data-w="' + v[0] + '"', x.vul === v[0], K.C.logoSvg(x.logo, k1, k2, 32, '', K.vormToon(x, x.vorm + ':' + v[0] + ':' + x.extra), lt), v[1], v[2], 'l:' + v[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Symbool of letters</span><div class="cb-logos">' + Object.keys(K.C.LOGOS).map(function(l){ var pr = K.C.symboolPrijs(l), te = pr && !heeft('s:' + l); return '<button type="button" data-lg="logo" data-w="' + l + '" aria-pressed="' + (x.symbool === 'symbool' && l === x.logo) + '" aria-label="' + K.C.LOGOS[l].naam + (te ? ', ' + pr + ' munten' : '') + '" title="' + K.C.LOGOS[l].naam + (te ? ' · ' + pr + ' munten' : '') + '">' + K.C.logoSvg(l, k1, k2, 30, '', 'rond') + (te ? '<i class="cb-prijsje">' + pr + '</i>' : '') + '</button>'; }).join('') +
        '<button type="button" data-lg="letters" data-w="1" aria-pressed="' + (x.symbool === 'letters') + '" aria-label="Letters" title="Letters"><b style="color:var(--ink);font-size:.8rem">ABC</b></button></div></div>' +
      (x.symbool === 'letters' ? '<label class="cb-veld"><span>Letters (hoogstens drie)</span><input id="cbLetters" maxlength="3" autocomplete="off" value="' + K.esc(x.letters) + '" placeholder="bijvoorbeeld FCV"></label>' : '') + '</details>';
    var kanNaam = !K.club.naamVast && (K.club.naamKan || 0) <= K.nu();
    return '<div class="cb-veld"><span>Naam van je club</span><div class="cb-naamrij"><input id="cbClubNaam" maxlength="24" autocomplete="off" value="' + K.esc(K.club.naam) + '"' + (kanNaam ? '' : ' disabled') + '>' +
        '<button type="button" class="cb-knop cb-oker cb-smal" id="cbClubNaamBewaar"' + (kanNaam ? '' : ' disabled') + '>Naam wijzigen</button></div>' +
        '<span class="cb-klein">' + (K.club.naamVast ? 'Je docent heeft je clubnaam vastgezet.' : kanNaam ? 'Je kunt je clubnaam een keer per maand veranderen.' : 'Je hebt je clubnaam onlangs veranderd. Dat kan weer vanaf ' + K.tijdTekst(K.club.naamKan).replace(/ om .*/, '') + '.') + '</span></div>' +
      '<label class="cb-veld"><span>Naam van je stadion</span><input id="cbStadionNaam" maxlength="28" autocomplete="off" value="' + K.esc(x.stadionNaam) + '" placeholder="bijvoorbeeld Het Valkennest"></label>' + stoelKeuze(x, k1, k2) +
      '<p class="cb-klein" style="margin:0">Je stadion in het clubhuis krijgt de kleuren van je thuisshirt. Wat je hier kiest, bewaar je met Opslaan bij het voorbeeld.</p>' +
      '<label class="cb-veld"><span>Sponsor op je shirts (' + (heeft('b:sponsor') ? 'gekocht' : K.munt(K.C.SPONSORPRIJS) + ' munten, een keer') + ')</span><input id="cbSponsor" maxlength="14" autocomplete="off" value="' + K.esc(x.sponsor) + '" placeholder="bijvoorbeeld Bakkerij Jan"></label>' +
      '<p class="cb-klein" style="margin:0">Verzin zelf een sponsor, zoals een bakker of garage uit je dorp. Laat het leeg voor geen sponsor.</p>';
  }
  function golfSvg(id){
    var g = K.golfVan(id); if (!g) return '';
    var balk = g.w.map(function(w, i){ var h = Math.max(2, Math.round(w * 20)); return '<rect x="' + (i * 3) + '" y="' + (11 - h / 2) + '" width="2" height="' + h + '" rx="1"/>'; }).join('');
    var svg = '<svg viewBox="0 0 120 22" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + balk + '</svg>';
    return '<span class="cb-golf" style="--duur:' + g.lengte.toFixed(2) + 's">' + svg + '<span class="cb-golfvol">' + svg + '</span></span>';
  }
  /* goaltune: een deuntje als je club scoort, in de herhaling (met geluid aan) */
  function tuneKaart(){
    var nu1 = K.club.goaltune || '', heb = function(id){ return (K.club.bezit || []).indexOf('tune:' + id) >= 0; };
    return '<section class="cb-kaart cb-tunes" aria-label="Goaltune"><div class="cb-rij"><div><span class="cb-hand">als je scoort</span><h2>Goaltune</h2></div><span class="cb-klein">' + K.munt(K.R.tunePrijs) + ' munten per tune, daarna altijd te kiezen</span></div>' +
      '<p class="cb-klein">Je hoort je goaltune in de herhaling als jouw club scoort, als het geluid aanstaat.</p><ul class="cb-tunelijst">' +
      K.C.TUNES.map(function(x){ var aan = nu1 === x[0], h = heb(x[0]);
        return '<li class="' + (aan ? 'aan' : '') + '" data-tuneli="' + x[0] + '"><button type="button" class="cb-tuneplay" data-tuneluister="' + x[0] + '" aria-label="Luister naar ' + K.esc(x[1]) + '">' + K.ic('&#9654;', 'speel', 16) + '</button><span class="cb-tunenaam"><b>' + K.esc(x[1]) + '</b>' + golfSvg(x[0]) + '</span>' +
          (aan ? '<span class="cb-tunegekozen">jouw goaltune</span>' : '<button type="button" class="cb-knop ' + (h ? 'cb-rand' : 'cb-oker') + ' cb-smal" data-tune="' + x[0] + '"' + (!h && K.club.munten < K.R.tunePrijs ? ' disabled title="Niet genoeg munten"' : '') + '>' + (h ? 'Kiezen' : 'Kopen · ' + K.munt(K.R.tunePrijs)) + '</button>') + '</li>'; }).join('') +
      '</ul>' + (nu1 ? '<button type="button" class="cb-link" data-tune="">Geen goaltune</button>' : '') + '</section>';
  }
  /* ---------- (2.1) de kleedkamer ----------
     Vanaf update 2.1 (8 januari 2027) vervangt het atelier (clubbaas-atelier.js) dit scherm. Het laadt pas als je het opent. Is de update dicht, of lukt het
     laden niet, dan staat hieronder gewoon het oude scherm. */
  var atelierMis = false, atelierWacht = null;
  function metAtelier(f){
    if (window.ATELIER) return f(window.ATELIER); if (atelierWacht){ atelierWacht.push(f); return; }
    atelierWacht = [f]; var el = document.createElement('script'); el.src = 'clubbaas-atelier.js';
    el.onload = el.onerror = function(){ var w = atelierWacht; atelierWacht = null; if (!window.ATELIER){ el.remove(); atelierMis = true; } w.forEach(function(g){ g(window.ATELIER || null); }); };
    document.head.appendChild(el);
  }
  function atelierOpen(deel){
    var c = K.club, r = K.C.rugOk(c.rug), knop = K.$('cbAtelier'); if (knop) knop.setAttribute('aria-busy', 'true');
    metAtelier(function(A){
      /* ging je al naar een ander scherm, dan gaat het atelier daar niet alsnog overheen */
      if (K.scherm !== 'club'){ if (knop) knop.removeAttribute('aria-busy'); return; } if (!A) return tekenClub('stil'); if (A.isOpen()) return;
      A.open({ club: c, deel: deel, profs: K.PROFS, nu: K.nu(), seizoen: c.seizoen, tijdTekst: K.tijdTekst,
        tegen: K.liga && K.liga.tegen && K.liga.tegen.naam ? K.liga.tegen : null,
        opslaan: function(p){ return K.api('/kleding', Object.assign({ atelier: 1, rug: r }, p)).then(function(j){ if (j.club){ K.club = j.club; K.tenue = null; K.tekenBalk(); eigenInStand(j.club); } return j; }); },
        ontwerpen: function(p){ return p ? K.api('/ontwerpen', p) : K.api('/ontwerpen'); },
        clubnaam: function(n){ return K.api('/clubnaam', { naam: n }).then(function(j){ if (j.club){ K.club = j.club; K.tekenBalk(); } return j; }); },
        stadion: K.C.updateAan('2.1', K.nu()) && K.C.deelAan('stadion') ? function(cl, van){ metStadion3d(cl, van); } : null,
        doek: c.doek ? function(b){ drieKnop('doekOpen', b, 'doek'); } : null,
        sluit: function(){ if (K.scherm === 'club'){ tekenKleedkamer('stil'); var b = K.$('cbAtelier'); if (b) b.focus({ preventScroll: true }); } } }).then(function(goed){ if (knop) knop.removeAttribute('aria-busy'); if (!goed && K.scherm === 'club' && !A.isOpen()){ atelierMis = true; tekenClub('stil'); } });
    });
  }
  /* je eigen regel in de stand meteen bijwerken, zodat je nieuwe embleem daar niet pas na het verversen staat */
  function eigenInStand(c){ ((K.liga && K.liga.clubs) || []).forEach(function(x){ if (x.jij) ['naam', 'k1', 'k2', 'logo', 'vorm', 'letters', 'emb'].forEach(function(v){ x[v] = c[v]; }); if (x.jij) x.ster = K.C.sterVoor(c); }); }
  function metStadion3d(cl, van){ var v = van && van.closest && van.closest('dialog'), klaar = function(){ if (van){ van.disabled = false; van.removeAttribute('aria-busy'); } }; if (v && !v.isConnected) return; if (window.CB3D) return window.CB3D.open(cl, van, { ander: true }); if (van){ if (van.disabled) return; van.disabled = true; van.setAttribute('aria-busy', 'true'); } var el = document.createElement('script'); el.src = 'clubbaas-3d.js'; el.onload = function(){ klaar(); if (v && !v.isConnected || document.getElementById('cb3dk')) return; if (window.CB3D) window.CB3D.open(cl, van, { ander: true }); }; el.onerror = function(){ klaar(); el.remove(); K.melding('3D laden lukte niet. Probeer het nog eens.'); }; document.head.appendChild(el); }
  function atelierAan(){ return !atelierMis && !!K.C.tenueX && !!K.C.EMBLEEM && !!K.C.atelierOpen && K.C.atelierOpen(K.nu()); }
  function tekenKleedkamer(extra){
    var c = K.club, tn = K.C.tenues(c), lg = { logo: c.logo, k1: c.k1, k2: c.k2, vorm: c.vorm, letters: c.letters, emb: c.emb }, r = K.C.rugOk(c.rug);
    K.$('cb-club').innerHTML = '<section class="cb-kaart cb-atelier" aria-label="Clubatelier"><div class="cb-atelier-t"><span class="cb-hand">het Clubatelier van</span><h2>' + K.esc(c.naam) + '</h2>' +
        '<p>Verander je tenues, je embleem, je sponsor en je stadion. Je betaalt pas als je opslaat, en wat je al kocht blijft van jou.</p><button type="button" class="cb-knop cb-blauw" id="cbAtelier">Open het Clubatelier</button></div>' +
        '<div class="cb-atelier-p" aria-hidden="true">' + K.C.metSterren(K.C.clubLogo(c, 92), K.C.sterVoor(c), 92, c.k2) + K.KITS.map(function(k){ return K.C.tenueSvg(tn[k[0]], k[0] === 'thuis' ? 118 : 88, { heel: true, nr: k[0] === 'keeper' ? 1 : r.nr, logo: lg, sponsor: c.sponsor }); }).join('') + '</div></section>';
    K.$('cbAtelier').addEventListener('click', function(){ atelierOpen(''); });
    K.$('cb-club').insertAdjacentHTML('beforeend', landKaart() + doekKaart() + (K.C.TUNES.length ? tuneKaart() : ''));
    if (extra !== 'stil' && !(window.ATELIER && window.ATELIER.isOpen())) atelierOpen(extra === 'naam' ? 'club' : '');
  }
  function tekenClub(extra){
    /* gaat het Clubatelier open terwijl iemand hier iets kiest, dan blijft dit scherm staan tot het bewaard is of tot hij zelf doorgaat */
    var over = atelierAan();
    if (over && !(K.tenue && tenueAnders(K.tenue))){ K.tenue = null; return tekenKleedkamer(extra); }
    if (!K.tenue){
      var dl = K.C.vormDelen(K.club.vorm);
      K.tenue = { tenues: JSON.parse(JSON.stringify(K.club.tenues)), logo: K.club.logo, vorm: dl.vorm, vul: dl.vul, extra: dl.extra, letters: K.club.letters || '', stadionNaam: K.club.stadionNaam || '', stoelen: K.club.stoelen || '', sponsor: K.club.sponsor || '', rug: K.C.rugOk(K.club.rug), kit: 'thuis', zijde: 'voor', tab: 'kleuren', symbool: K.club.letters ? 'letters' : 'symbool' };
    }
    if (extra === 'naam'){ K.tenue.tab = 'club'; K.tenue.zijde = 'voor'; setTimeout(function(){ var i = K.$('cbStadionNaam'); if (i){ i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } }, 80); }
    var x = K.tenue, kit = x.tenues[x.kit], kosten = tenueKosten(x), k1 = x.tenues.thuis.k1, k2 = x.tenues.thuis.k2, lt = x.symbool === 'letters' ? x.letters : '';
    var achter = x.zijde === 'achter' || x.tab === 'rug', nr = x.kit === 'keeper' ? 1 : x.rug.nr;
    var lgNu = { logo: x.logo, k1: k1, k2: k2, vorm: K.vormToon(x), letters: lt };
    var groot = K.C.tenueSvg(kit, 210, { heel: true, achter: achter, nr: nr, logo: lgNu, sterren: (K.club.bekers || []).filter(function(x){ return !x.plek; }).length, sponsor: x.sponsor, rug: { naam: x.rug.naam, nr: nr }, label: (achter ? 'Achterkant' : 'Voorkant') + ' van je ' + x.kit + 'tenue' });
    var kleintjes = K.KITS.map(function(k){ return '<button type="button" class="cb-kit" data-kit="' + k[0] + '" aria-pressed="' + (k[0] === x.kit) + '">' + K.C.tenueSvg(x.tenues[k[0]], 46, { nr: k[0] === 'keeper' ? 1 : x.rug.nr, logo: lgNu }) + '<b>' + k[1] + '</b></button>'; }).join('');
    K.$('cb-club').innerHTML = '<div class="cb-kast">' +
      '<section class="cb-kaart cb-paspop" aria-label="Voorbeeld"><div class="cb-rij"><h2>' + K.esc(K.club.naam) + '</h2>' + K.C.logoSvg(x.logo, k1, k2, 76, 'Het logo van je club', K.vormToon(x), lt) + '</div>' +
        '<div class="cb-kits" role="group" aria-label="Welk tenue">' + kleintjes + '</div>' +
        '<div class="cb-pop">' + groot + '<div class="cb-seg cb-zijde" role="group" aria-label="Kant"><button type="button" data-zijde="voor" aria-pressed="' + !achter + '">Voorkant</button><button type="button" data-zijde="achter" aria-pressed="' + achter + '">Achterkant</button></div></div>' +
        (over ? '<p class="cb-klein">Het Clubatelier is open. Sla dit eerst op, dan ga je daar verder.</p><button type="button" class="cb-knop cb-rand" id="cbNaarAtelier">Verder zonder op te slaan</button>' : '') +
        '<p class="cb-fout" id="cbTenueFout" hidden></p>' +
        '<div class="cb-rij cb-kastbalk"><span class="cb-klein"><b class="cb-nietbewaard" id="cbNietBewaard"' + (tenueAnders(x) ? '' : ' hidden') + '>Nog niet bewaard. </b>' + (kosten ? 'Nieuw gekozen: ' + K.munt(kosten) + ' munten. Wat je koopt, houd je.' : 'Kleuren zijn gratis. Wat je al kocht, mag je steeds weer kiezen.') + '</span>' +
        '<button type="button" class="cb-knop cb-blauw" id="cbTenueBewaar"' + (kosten > K.club.munten ? ' disabled title="Niet genoeg munten"' : '') + '>' + (kosten ? 'Kopen en opslaan · ' + K.munt(kosten) : 'Opslaan') + '</button></div></section>' +
      '<section class="cb-kaart cb-kiezer" aria-label="Kiezen"><div class="cb-kasttabs" role="tablist">' + KASTTABS.map(function(tb){ return '<button type="button" role="tab" data-kasttab="' + tb[0] + '" aria-selected="' + (x.tab === tb[0]) + '">' + tb[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-kastvak"><h3>' + (['logo', 'club', 'rug'].indexOf(x.tab) >= 0 ? KASTTABS.filter(function(tb){ return tb[0] === x.tab; })[0][1] : K.KITS.filter(function(k){ return k[0] === x.kit; })[0][1] + 'tenue · ' + KASTTABS.filter(function(tb){ return tb[0] === x.tab; })[0][1].toLowerCase()) + '</h3>' + kastInhoud(x, kit, k1, k2, lt) + '</div></section></div>';
    K.$('cb-club').insertAdjacentHTML('beforeend', landKaart() + doekKaart() + (K.C.TUNES.length ? tuneKaart() : ''));
    K.$('cb-club').insertAdjacentHTML('beforeend', sterKaart());
    if (over) K.$('cbNaarAtelier').addEventListener('click', function(){ K.tenue = null; tekenClub(); });
    /* tekstvelden: het voorbeeld loopt mee; de cursor blijft staan */
    [['cbLetters', function(v){ K.tenue.letters = K.C.lettersOk(v); }], ['cbSponsor', function(v){ K.tenue.sponsor = v.slice(0, 14); }], ['cbRugNaam', function(v){ K.tenue.rug.naam = K.C.rugOk({ naam: v }).naam; }], ['cbRugNr', function(v){ K.tenue.rug.nr = K.C.rugOk({ nr: v }).nr; }], ['cbStadionNaam', function(v){ K.tenue.stadionNaam = v; }]].forEach(function(v){
      var el = K.$(v[0]); if (!el) return;
      el.addEventListener('input', function(){ v[1](this.value); if (v[0] === 'cbStadionNaam'){ var nb = K.$('cbNietBewaard'); if (nb) nb.hidden = !tenueAnders(K.tenue); return; } var pos = this.selectionStart; tekenClub(); var n = K.$(v[0]); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e){} });
    });
  }
  /* (2.3) Jouw seizoen: een filmpje en drie rekenvragen, voor elk seizoen waarin de club echt speelde. Een server van voor deze
     versie stuurt geen szv mee: dan staat de knop er niet */
  function filmKan(g){ return !!(K.club.szv && K.metSeizoen && !g.test && g.w + g.g + g.v > 0); }
  /* het seizoensoverzicht: een keer na het einde van een seizoen, en terug te zien bij de clubgeschiedenis */
  function szOverzicht(g){
    var lijst = (K.club.geschiedenis || []).slice().sort(function(a, b){ return a.seizoen - b.seizoen; }), auto = !g;
    if (auto){
      g = lijst[lijst.length - 1];
      if (!g || g.seizoen !== (K.club.seizoen || 1) - 1 || K.ls('cb-szov') === String(g.seizoen) || document.querySelector('dialog[open]') || K.scherm === 'vragen' || K.scherm === 'wedstrijd') return;
      var gesp = ((K.liga && K.liga.programma) || []).filter(function(r){ return !r.niet && !r.t && !r.vrij && r.uitslag; }).length;
      if (gesp > 3) return;
    }
    var vorig = lijst.filter(function(x){ return x.seizoen === g.seizoen - 1; })[0], laatste = g === lijst[lijst.length - 1];
    var verschil = function(nu, oud){ if (oud == null) return ''; var d = nu - oud; return !d ? '<small>net als vorig seizoen</small>' : '<small class="' + (d > 0 ? 'op' : 'af') + '">' + (d > 0 ? '+' : '&minus;') + Math.abs(d) + ' op vorig seizoen</small>'; };
    /* een plek lager is een hoger getal: daarom in woorden */
    var plekVerschil = function(nu, oud){ if (oud == null) return ''; var d = nu - oud, n = Math.abs(d); return !d ? '<small>net als vorig seizoen</small>' : '<small class="' + (d < 0 ? 'op' : 'af') + '">' + n + (n === 1 ? ' plek ' : ' plekken ') + (d < 0 ? 'hoger' : 'lager') + ' dan vorig seizoen</small>'; };
    var zelfde = vorig && vorig.div === g.div;
    var cijfers = [
      ['Eindplek', g.plek + 'e', 'van ' + g.van, zelfde ? plekVerschil(g.plek, vorig.plek) : vorig ? '<small>vorig seizoen ' + vorig.plek + 'e in de ' + K.esc(K.C.divNaam(vorig.div)) + '</small>' : ''],
      ['Punten', g.p, g.w + ' gewonnen, ' + g.g + ' gelijk, ' + g.v + ' verloren', vorig ? verschil(g.p, vorig.p) : ''],
      ['Doelpunten', g.dv + '-' + g.dt, 'saldo ' + (g.dv - g.dt > 0 ? '+' : g.dv - g.dt < 0 ? '&minus;' : '') + Math.abs(g.dv - g.dt), vorig ? verschil(g.dv, vorig.dv) : '']
    ];
    var div = K.club.div || g.div, verder = !laatste ? '' : div < g.div ? 'Je promoveert! Volgend seizoen speel je in de ' + K.esc(K.C.divNaam(div)) + '.' : div > g.div && g.door ? 'De divisies zijn kleiner geworden, dus je schuift door. Dat is geen straf: je krijgt er munten voor. Volgend seizoen speel je in de ' + K.esc(K.C.divNaam(div)) + '.' : div > g.div ? 'Je degradeert. Volgend seizoen speel je in de ' + K.esc(K.C.divNaam(div)) + '.' : 'Volgend seizoen speel je weer in de ' + K.esc(K.C.divNaam(div)) + '.';
    var punten = [];
    if (g.doel){ var dl = K.C.doel(g.doel.k); if (dl) punten.push([g.doel.ok ? '🎯' : '🎯', 'Seizoensdoel: ' + dl[1].toLowerCase(), g.doel.ok ? 'Gehaald! Je kreeg ' + K.munt(g.doel.m) + ' munten.' : 'Niet gehaald. Je eindigde ' + g.plek + 'e en je moest ' + (K.C.doelGrens(g.doel.k, g.van) > 1 ? 'bij de eerste ' + K.C.doelGrens(g.doel.k, g.van) + ' eindigen.' : 'eerste worden.') + (g.doel.st ? ' Met je tussenstappen verdiende je wel ' + K.munt(g.doel.st) + ' munten.' : '')]); }
    if ((K.club.boeken || []).some(function(j){ var x = K.C.boekJaren([g])[0]; return x && x.jaar === j; })) punten.push(['📖', 'Je clubboek is klaar', 'Je vindt het op de erelijst, bij Clubgeschiedenis.']);
    if (g.kv) punten.push(['🔮', 'Jouw kampioen', g.kv.ok ? 'Je voorspelde ' + K.esc(g.kv.naam) + ', en dat klopt! Je kreeg ' + K.munt(g.kv.m) + ' munten.' : 'Je voorspelde ' + K.esc(g.kv.naam) + '. Het werd ' + K.esc(g.kv.kamp) + '.']);
    if (g.topscorer) punten.push(['⚽', 'Topscorer', K.esc(g.topscorer.naam) + ' maakte ' + g.topscorer.g + (g.topscorer.g === 1 ? ' goal.' : ' goals.')]);
    if (g.groot) punten.push(['💥', 'Grootste zege', g.groot.voor + '-' + g.groot.tegen + ' tegen ' + K.esc(g.groot.naam) + '.']);
    if (g.aankoop) punten.push(['💰', 'Duurste aankoop', K.esc(g.aankoop.naam) + ' voor ' + K.munt(g.aankoop.prijs) + ' munten.']);
    if (g.prijzen && g.prijzen.length) punten.push(['🏆', 'Prijzen', g.prijzen.map(function(s){ var d = String(s).split(':'); return K.esc((PLAATSNAAM[d[0]] || d[0]) + (d[1] ? ' (' + d[1] + 'e)' : '')); }).join(', ') + '.']);
    /* het gala: de vijf prijzen van de divisie, met de eigen prijzen gemarkeerd */
    var galaIcoon = { schoen: '👟', assist: '🤝', handschoen: '🧤', talent: '🌱', stunt: '⚡' };
    var gala = (g.galaLijst || []).map(function(a){
      var wat = a.k === 'schoen' ? a.naam + ' (' + a.club + '), ' + a.n + (a.n === 1 ? ' goal' : ' goals')
        : a.k === 'assist' ? a.naam + ' (' + a.club + '), ' + a.n + (a.n === 1 ? ' assist' : ' assists')
        : a.k === 'handschoen' ? a.naam + ' (' + a.club + '), ' + a.n + (a.n === 1 ? ' goal' : ' goals') + ' tegen'
        : a.k === 'talent' ? a.naam + ' (' + a.club + '), ' + a.n + (a.n === 1 ? ' goal' : ' goals') + ' en ' + a.a + (a.a === 1 ? ' assist' : ' assists')
        : a.club + ' won met ' + a.s[0] + '-' + a.s[1] + ' van ' + a.tegen;
      return [galaIcoon[a.k] || '🏅', K.C.GALA[a.k] || a.k, wat + '.' + (a.mijn ? ' Jouw club: +' + K.munt(K.R.galaMunten) + ' munten.' : ''), a.mijn, a.k === 'assist' ? 'assist' : ''];
    });
    var d = document.createElement('dialog');
    d.className = 'cb-update cb-szov'; d.setAttribute('aria-labelledby', 'cbSzovKop');
    /* de afsluiting: de schaal voor de kampioen, een pijl omhoog bij promotie (allebei met confetti), een pijl omlaag bij degradatie */
    var szSoort = g.plek === 1 ? 'kampioen' : laatste && div < g.div ? 'promotie' : laatste && div > g.div && !g.door ? 'degradatie' : g.plek <= 3 ? 'podium' : 'klaar';
    var szPijl = function(op){ return '<svg viewBox="0 0 64 64" width="104" height="104" aria-hidden="true"><path d="' + (op ? 'M32 6 56 32H42v26H22V32H8z' : 'M32 58 8 32h14V6h20v26h14z') + '" fill="' + (op ? '#EA9836' : '#83A5F2') + '" stroke="#14224C" stroke-width="3" stroke-linejoin="round"/></svg>'; };
    /* de huldiging van de kampioen in 3D: de topscorer op het podium krijgt de kampioensschaal van zijn divisie, de ploeg juicht ernaast */
    var szHuldiging = function(){
      var sp = (K.club.spelers || []).slice().sort(function(a, b){ return b.kw - a.kw; }), kit = Object.assign({ k1: K.club.k1, k2: K.club.k2, patroon: K.club.patroon || 'effen' }, K.C.px && K.C.px(K.club, 't'));
      var gz = function(n, m){ return window.AVATAR ? (K.C.gezichtTenue ? K.C.gezichtTenue(n, m, kit) : AVATAR.svg(n, m)) : ''; };
      var held = (g.topscorer && g.topscorer.naam) || (sp[0] && sp[0].naam) || K.club.naam, maten = sp.filter(function(s){ return s.naam !== held; }).slice(0, 4);
      /* de kampioensschaal: een gouden schaal (een platte achtkantige rol, rechtop) met in het midden het logo van de club */
      var rol = function(r, h, kl){
        var ap = r * 0.92, w = (ap * 0.87).toFixed(1), uit = '';
        for (var i = 0; i < 8; i++) uit += '<i class="k' + (i % 4) + '" style="left:' + (-w / 2) + 'px;bottom:' + (-h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;transform:rotateY(' + i * 45 + 'deg) translateZ(' + ap.toFixed(1) + 'px)"></i>';
        var kap = function(y){ return '<i class="kap ' + kl + '" style="left:' + (-r) + 'px;bottom:' + (y - r) + 'px;width:' + 2 * r + 'px;height:' + 2 * r + 'px"></i>'; };
        return uit + kap(h / 2) + kap(-h / 2);
      };
      var gravure = K.C.clubLogo(K.club, 38);
      var trofee = '<div class="cb-tr"><div class="cb-tr-g" style="bottom:50px;transform:rotateX(90deg)">' + rol(46, 7, 'schaal') + '</div>' +
        '<span class="cb-tr-emb" style="transform:translateZ(4px)">' + gravure + '</span><span class="cb-tr-emb" style="transform:rotateY(180deg) translateZ(4px)">' + gravure + '</span></div>';
      return '<div class="cb-szwereld"><i class="cb-szvloer"></i>' +
        maten.map(function(s, n){ return '<span class="cb-szmaat m' + n + '" style="--ring:' + K.club.k1 + '">' + gz(s.naam, 40) + '</span>'; }).join('') +
        '<div class="cb-szpod"><i class="links"></i><i class="rechts"></i><i class="boven"></i><i class="voor"><b>1</b></i></div>' +
        '<div class="cb-szgroep"><span class="cb-szheld" style="--ring:' + K.club.k1 + '">' + gz(held, 64) + '</span>' +
        '<div class="cb-szschaal"><div class="cb-szschijf">' + trofee + '</div></div></div></div>';
    };
    var szScene = '<div class="cb-kdoos cb-szscene ' + szSoort + '" aria-hidden="true">' + (szSoort === 'kampioen' || szSoort === 'promotie' ? '<div class="cb-kconf cb-szconf">' + K.cadeauConfetti() + '</div><i class="cb-szstraal"></i>' : '') +
      (szSoort === 'kampioen' ? szHuldiging() : '') + '<div class="cb-sz3d">' + (szSoort === 'kampioen' ? '' : szSoort === 'promotie' ? szPijl(true) : szSoort === 'degradatie' ? szPijl(false) : '<span class="cb-szplek">' + g.plek + '<small>e</small></span>') + '</div>' +
      '<div class="cb-szschild">' + K.C.clubLogo(K.club, 46) + '</div><b class="cb-szlint">' + (szSoort === 'kampioen' ? 'Kampioen' : szSoort === 'promotie' ? 'Promotie' : szSoort === 'degradatie' ? 'Degradatie' : 'Seizoen ' + g.seizoen) + '</b></div>';
    var film = filmKan(g), af = film ? K.club.szv[g.seizoen] || 0 : 0, meer = punten.length + gala.length;
    d.innerHTML = '<div class="cb-szlijf">' + szScene + '<p class="cb-update-sub">seizoen ' + g.seizoen + ' is voorbij</p><h2 id="cbSzovKop">' + (g.plek === 1 ? 'Kampioen van de ' + K.esc(K.C.divNaam(g.div)) + '!' : g.plek + 'e in de ' + K.esc(K.C.divNaam(g.div))) + '</h2>' +
      (film ? '<div class="cb-szfilm"><button type="button" class="cb-knop cb-koraal" data-szfilm="1">' + (af >= 3 ? 'Bekijk jouw seizoen nog eens' : 'Bekijk jouw seizoen') + '</button><small>' + (af >= 3 ? 'Een kort filmpje.' : 'Een kort filmpje en daarna drie rekenvragen over je eigen cijfers. Goed is ' + K.R.leesGoed + ' munten per vraag.') + '</small></div>' : '') +
      '<div class="cb-szcijfers">' + cijfers.map(function(c){ return '<div><span>' + c[0] + '</span><b>' + c[1] + '</b><em>' + c[2] + '</em>' + c[3] + '</div>'; }).join('') + '</div>' +
      (verder ? '<p class="cb-szverder">' + verder + (laatste && (K.liga || {}).slotdag && K.liga.slotdag.sz === g.seizoen ? ' <button type="button" class="cb-link" data-chopen="slotdag" data-chd="' + K.liga.slotdag.div + '">Bekijk de slotdag en de huldiging</button>' : '') + (laatste && (K.liga || {}).indeling ? ' <button type="button" class="cb-link" data-chopen="indeling">Bekijk de nieuwe indeling als show</button>' : '') + '</p>' : '') +
      (film && meer ? '<details class="cb-szmeer"><summary>Alle punten van dit seizoen (' + meer + ')</summary>' : '') +
      (punten.length ? K.updateLijst(punten) : '') +
      (gala.length ? '<h3 class="cb-szgala">Gala van de ' + K.esc(K.C.divNaam(g.div)) + '</h3>' + K.updateLijst(gala) : '') + (film && meer ? '</details>' : '') +
      '<div class="cb-rij"><span></span><button type="button" class="cb-knop ' + (film ? 'cb-rand' : 'cb-koraal') + '" data-szdicht="1">' + (laatste ? 'Op naar seizoen ' + (g.seizoen + 1) : 'Sluiten') + '</button></div></div>';
    document.body.appendChild(d);
    var dicht = function(){ if (auto) K.ls('cb-szov', String(g.seizoen)); if (d.open) d.close(); d.remove(); };
    d.addEventListener('cancel', function(){ if (auto) K.ls('cb-szov', String(g.seizoen)); setTimeout(function(){ d.remove(); }, 0); });
    d.addEventListener('click', function(e){
      /* naast het venster klikken sluit het overzicht, maar niet midden in het filmpje of een vraag */
      if (e.target.closest('[data-szdicht]') || (e.target === d && !d.querySelector('.cs'))) dicht();
      else if (e.target.closest('[data-szfilm]') && !d.querySelector('.cs')) K.metSeizoen(function(S){ if (S){ if (d.open && !d.querySelector('.cs')) S.open(d, g, window.CBLATER); } else K.melding('Het filmpje laden lukte niet. Probeer het straks nog eens.'); });
    });
    d.showModal();
    d.querySelector(film ? '[data-szfilm]' : '[data-szdicht]').focus({ preventScroll: true }); d.scrollTop = 0;
  }
  /* ---------- (v739) het beoordelingsgesprek van de manager (burgerschap) ----------
     Na elk toernooi: zes zinnen met een score van 1 tot 4, ernaast wat het spel zelf zag, dan het web (met het vorige
     gesprek als stippellijn) en een leerdoel in eigen woorden. Zonder open gesprek: het overzicht van eerdere gesprekken. */
  var GS_KORT = { deal: 'Afspraken', eerlijk: 'Eerlijk spel', geld: 'Geld', verlies: 'Winst en verlies', online: 'Online', samen: 'Samen' };
  function gsWeb(nu, oud){
    var D = K.C.GESPREK_DELEN, n = D.length, cx = 180, cy = 138, r = 90, uit = '';
    var punt = function(i, v){ var a = -Math.PI / 2 + i * 2 * Math.PI / n, d = r * v / 4; return [+(cx + d * Math.cos(a)).toFixed(1), +(cy + d * Math.sin(a)).toFixed(1)]; };
    var veel = function(f){ return D.map(function(d, i){ return punt(i, f(d[0])).join(','); }).join(' '); };
    [1, 2, 3, 4].forEach(function(k){ uit += '<polygon points="' + veel(function(){ return k; }) + '" fill="none" stroke="#FBF6F1" stroke-opacity="' + (k === 4 ? .5 : .2) + '"/>'; });
    D.forEach(function(d, i){
      var e = punt(i, 4), l = punt(i, 4.7);
      uit += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0] + '" y2="' + e[1] + '" stroke="#FBF6F1" stroke-opacity=".2"/>' +
        '<text x="' + l[0] + '" y="' + l[1] + '" text-anchor="' + (Math.abs(l[0] - cx) < 8 ? 'middle' : l[0] > cx ? 'start' : 'end') + '" dominant-baseline="middle" font-size="11.5" font-weight="600" fill="#FBF6F1">' + K.esc(GS_KORT[d[0]] || d[1]) + '</text>';
    });
    if (oud) uit += '<polygon points="' + veel(function(k){ return oud[k] || 0; }) + '" fill="none" stroke="#83A5F2" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>';
    if (nu){
      uit += '<polygon points="' + veel(function(k){ return nu[k] || 0; }) + '" fill="#F26749" fill-opacity=".3" stroke="#F26749" stroke-width="2.5" stroke-linejoin="round"/>';
      D.forEach(function(d, i){ var q = punt(i, nu[d[0]] || 0); uit += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="4" fill="#F26749" stroke="#14224C" stroke-width="1.5"/>'; });
    }
    var zeg = nu ? D.map(function(d){ return d[1] + ' ' + (nu[d[0]] || 0) + ' van 4'; }).join(', ') : 'nog geen scores';
    return '<svg class="cb-gs-web" viewBox="0 0 360 276" role="img" aria-label="Jouw web: ' + K.esc(zeg) + '">' + uit + '</svg>' +
      '<p class="cb-gs-leg"><span><i></i>dit gesprek</span>' + (oud ? '<span><i class="oud"></i>vorig gesprek</span>' : '') + '<span>midden = nog niet, rand = altijd</span></p>';
  }
  function gesprek(klaar){
    var gs = K.club.gesprek; if (!gs || document.getElementById('cbGesprek')) return;
    var D = K.C.GESPREK_DELEN, SCH = K.C.GESPREK_SCHAAL, lijst = gs.lijst || [], vorig = lijst[lijst.length - 1] || null, open = gs.open, munten = K.R.gesprekMunten;
    var st = { stap: open ? (vorig ? 0 : 1) : 9, zelf: {}, vorig: '', dk: '', tekst: '', start: Date.now() };
    var titel = function(k){ var x = D.filter(function(y){ return y[0] === k; })[0]; return x ? x[1] : k; };
    var datum = function(t){ return new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }); };
    var GELUKT = { ja: 'gelukt', deels: 'een beetje gelukt', nee: 'nog niet gelukt' };
    var d = document.createElement('dialog');
    d.id = 'cbGesprek'; d.className = 'cb-update cb-gesprek'; d.setAttribute('aria-labelledby', 'cbGesprekKop');
    var kop = function(t, stap){
      var n = vorig ? 3 : 2, nu = vorig ? stap : stap - 1, balk = '';
      if (stap <= 2) for (var i = 0; i < n; i++) balk += '<span' + (i <= nu ? ' class="aan"' : '') + '></span>';
      return '<p class="cb-update-sub">beoordelingsgesprek' + (open ? ' · ' + K.esc(open.titel.toLowerCase()) : '') + '</p><h2 id="cbGesprekKop" tabindex="-1">' + t + '</h2>' + (balk ? '<div class="cb-gs-stap" aria-hidden="true">' + balk + '</div>' : '');
    };
    var doelBlok = function(g, kopje){ return '<div class="cb-gs-oud"><b>' + kopje + ': ' + K.esc(titel(g.doel.k).toLowerCase()) + '</b><p>“' + K.esc(g.doel.tekst) + '”</p></div>'; };
    function teken(){
      var h = '';
      if (st.stap === 0){
        h = kop('Eerst terugkijken', 0) + doelBlok(vorig, 'Je doel van ' + datum(vorig.t)) +
          '<p class="cb-gs-intro">Is dat gelukt? Wees eerlijk: van een doel dat niet lukte leer je ook.</p>' +
          '<div class="cb-gs-chips" role="group" aria-label="Is je vorige doel gelukt?">' + [['ja', 'Ja, gelukt'], ['deels', 'Een beetje'], ['nee', 'Nee, nog niet']].map(function(x){ return '<button type="button" data-gsvorig="' + x[0] + '" aria-pressed="' + (st.vorig === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          '<div class="cb-rij"><button type="button" class="cb-knop cb-rand" data-gs="dicht">Later</button><button type="button" class="cb-knop cb-koraal" data-gs="verder"' + (st.vorig ? '' : ' disabled') + '>Verder</button></div>';
      } else if (st.stap === 1){
        h = kop('Hoe leidde jij je club?', 1) +
          '<p class="cb-gs-intro">Een manager wordt beoordeeld op meer dan de uitslag. Geef jezelf bij elke zin een eerlijke score. Er is geen goed of fout. Je docent leest mee. Onder elke zin staat wat het spel zag sinds ' + datum(gs.sinds) + '.</p>' +
          D.map(function(x){
            return '<div class="cb-gs-rij"><div><h3>' + K.esc(x[1]) + '</h3><p>' + K.esc(x[2]) + '</p><small>' + K.esc((gs.feiten || {})[x[0]] || '') + '</small></div>' +
              '<div class="cb-gs-keus" role="group" aria-label="' + K.esc(x[1]) + '">' + [1, 2, 3, 4].map(function(v){ return '<button type="button" data-gsdeel="' + x[0] + '" data-gsv="' + v + '" aria-pressed="' + (st.zelf[x[0]] === v) + '"><b>' + v + '</b>' + SCH[v] + '</button>'; }).join('') + '</div></div>';
          }).join('') +
          '<div class="cb-rij"><span class="cb-gs-tel" id="cbGsTel"></span>' + (vorig ? '<button type="button" class="cb-knop cb-rand" data-gs="terug">Terug</button>' : '<button type="button" class="cb-knop cb-rand" data-gs="dicht">Later</button>') + '<button type="button" class="cb-knop cb-koraal" data-gs="verder">Verder</button></div>';
      } else if (st.stap === 2){
        var laag = D.slice().sort(function(a, b){ return st.zelf[a[0]] - st.zelf[b[0]]; })[0];
        h = kop('Dit is jouw web', 2) + '<div class="cb-gs-twee"><div>' + gsWeb(st.zelf, vorig && vorig.zelf) + '</div><div>' +
          '<p class="cb-gs-intro">Waar het web naar binnen deukt, valt het meest te winnen. Bij jou is dat <b>' + K.esc(laag[1].toLowerCase()) + '</b>. Kies zelf een onderdeel waar je de komende weken aan werkt.</p>' +
          '<div class="cb-gs-chips" role="group" aria-label="Kies een onderdeel">' + D.map(function(x){ return '<button type="button" data-gsdoel="' + x[0] + '" aria-pressed="' + (st.dk === x[0]) + '">' + K.esc(x[1]) + '</button>'; }).join('') + '</div>' +
          '<label class="cb-gs-label" for="cbGsTekst">Schrijf in een zin wat je gaat doen.</label>' +
          '<textarea id="cbGsTekst" class="cb-gs-tekst" maxlength="160" rows="2" placeholder="Bijvoorbeeld: ik spaar eerst 500 munten voordat ik een speler koop.">' + K.esc(st.tekst) + '</textarea>' +
          '<p class="cb-gs-fout" id="cbGsFout" role="status"></p></div></div>' +
          '<div class="cb-rij"><button type="button" class="cb-knop cb-rand" data-gs="terug">Terug</button><button type="button" class="cb-knop cb-koraal" data-gs="klaar">Afronden: +' + K.munt(munten) + ' munten</button></div>';
      } else if (st.stap === 3){
        var g = lijst[lijst.length - 1], eerder = lijst[lijst.length - 2];
        h = kop('Afspraak gemaakt', 3) + '<div class="cb-gs-twee"><div>' + gsWeb(g.zelf, eerder && eerder.zelf) + '</div><div>' + doelBlok(g, 'Jouw doel') +
          '<p class="cb-gs-intro">Bij het volgende gesprek kijk je of het gelukt is. Je kreeg ' + K.munt(munten) + ' munten. Je gesprekken vind je terug bij Wat nu.</p></div></div>' +
          '<div class="cb-rij"><button type="button" class="cb-knop cb-koraal" data-gs="dicht">Sluiten</button></div>';
      } else {
        var l = lijst[lijst.length - 1], e2 = lijst[lijst.length - 2];
        h = kop('Mijn beoordelingsgesprekken', 9) + (l ? '<div class="cb-gs-twee"><div>' + gsWeb(l.zelf, e2 && e2.zelf) + '</div><div class="cb-gs-lijst">' +
          lijst.slice().reverse().map(function(g, i){ var na = lijst[lijst.length - i]; return '<div class="cb-gs-oud"><b>' + K.esc(g.titel) + ' · ' + datum(g.t) + '</b><p>Doel bij ' + K.esc(titel(g.doel.k).toLowerCase()) + ': “' + K.esc(g.doel.tekst) + '”' + (na && na.vorig ? ' <em>Later zei je: ' + GELUKT[na.vorig] + '.</em>' : '') + '</p></div>'; }).join('') + '</div></div>'
          : '<p class="cb-gs-intro">Je hebt nog geen gesprek gevoerd. Na het volgende toernooi staat het bij Wat nu.</p>') +
          '<div class="cb-rij"><button type="button" class="cb-knop cb-koraal" data-gs="dicht">Sluiten</button></div>';
      }
      d.innerHTML = h; d.scrollTop = 0;
      var k = d.querySelector('#cbGesprekKop'); if (k && d.open) k.focus();
      telBij();
    }
    function telBij(){
      var t = d.querySelector('#cbGsTel'); if (!t) return;
      var n = D.filter(function(x){ return st.zelf[x[0]]; }).length;
      t.textContent = n < D.length ? n + ' van ' + D.length + ' ingevuld' : 'Alles ingevuld';
    }
    var fout = function(t){ var f = d.querySelector('#cbGsFout'); if (f) f.textContent = t; };
    var dicht = function(){ if (d.open) d.close(); d.remove(); };
    d.addEventListener('cancel', function(){ setTimeout(function(){ d.remove(); }, 0); });
    d.addEventListener('input', function(e){ if (e.target.id === 'cbGsTekst'){ st.tekst = e.target.value; fout(''); } });
    d.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b){ if (e.target === d && (st.stap === 3 || st.stap === 9)) dicht(); return; }
      var groep = function(attr, waarde){ [].forEach.call(d.querySelectorAll('[' + attr + ']'), function(x){ if (!waarde || x.getAttribute(waarde[0]) === waarde[1]) x.setAttribute('aria-pressed', String(x === b)); }); };
      if (b.hasAttribute('data-gsvorig')){ st.vorig = b.getAttribute('data-gsvorig'); groep('data-gsvorig'); d.querySelector('[data-gs="verder"]').disabled = false; return; }
      if (b.hasAttribute('data-gsdeel')){ var dl = b.getAttribute('data-gsdeel'); st.zelf[dl] = +b.getAttribute('data-gsv'); groep('data-gsdeel', ['data-gsdeel', dl]); telBij(); return; }
      if (b.hasAttribute('data-gsdoel')){ st.dk = b.getAttribute('data-gsdoel'); groep('data-gsdoel'); fout(''); return; }
      var wat = b.getAttribute('data-gs');
      if (wat === 'dicht') return dicht();
      if (wat === 'terug'){ st.stap--; return teken(); }
      if (wat === 'verder'){
        var zegTel = function(z){ var t = d.querySelector('#cbGsTel'); if (t){ t.textContent = z; t.classList.add('fout'); } };
        if (st.stap === 1 && D.some(function(x){ return !st.zelf[x[0]]; })) return zegTel('Geef eerst elke zin een score.');
        if (st.stap === 1 && D.every(function(x){ return st.zelf[x[0]] === st.zelf[D[0][0]]; })) return zegTel('Je gaf overal hetzelfde cijfer. Niemand is overal even goed: kies per zin wat echt bij je past.');
        st.stap++; return teken();
      }
      if (wat === 'klaar'){
        var tekst = st.tekst.replace(/\s+/g, ' ').trim();
        if (!st.dk) return fout('Kies eerst een onderdeel.');
        var zf = K.C.gesprekZin(tekst, 6); if (zf) return fout(zf);
        b.disabled = true;
        K.api('/gesprek', { zelf: st.zelf, doel: { k: st.dk, tekst: tekst }, vorig: st.vorig, duur: Math.round((Date.now() - st.start) / 1000) }).then(function(j){
          if (!j || !j.club){ b.disabled = false; return fout((j && j.fout) || 'Dat lukte niet. Probeer het nog eens.'); }
          if (klaar) klaar(j);
          gs = j.club.gesprek; lijst = gs.lijst || []; st.stap = 3; teken();
        });
      }
    });
    document.body.appendChild(d);
    teken();
    d.showModal();
    var k0 = d.querySelector('#cbGesprekKop'); if (k0) k0.focus();
  }
  /* ---------- (v779) de spelerskaart: wat een speler meemaakte ----------
     Een knop rond het gezichtje (alleen voor de muis) en rond de naam (ook voor het toetsenbord) opent de kaart.
     bron: 'eigen' (je selectie), 'markt' (de transfermarkt) of 'vs' (de spelers van andere clubs). */
  function spGz(s, html, bron){ return '<button type="button" class="cb-spgz" data-spkaart="' + K.esc(s.id) + '" data-spbron="' + bron + '" tabindex="-1" aria-hidden="true">' + html + '</button>'; }
  function spNaam(s, bron){ return '<button type="button" class="cb-spnaam" data-spkaart="' + K.esc(s.id) + '" data-spbron="' + bron + '" title="Bekijk de spelerskaart van ' + K.esc(s.naam) + '">' + K.esc(s.naam) + '</button>'; }
  function spZoek(id, bron){
    if (bron === 'markt') return { s: (K.marktLijst || []).filter(function(x){ return x.id === id; })[0] };
    if (bron === 'vs'){
      var c = ((K.vsData && K.vsData.clubs) || []).filter(function(x){ return (x.spelers || []).some(function(y){ return y.id === id; }); })[0];
      return c ? { s: c.spelers.filter(function(y){ return y.id === id; })[0], club: c } : {};
    }
    return { s: ((K.club && K.club.spelers) || []).filter(function(x){ return x.id === id; })[0], eigen: true };
  }
  function spCijfer(x){ return (Math.round(x * 10) / 10).toFixed(1).replace('.', ','); }
  function spDatum(t){ var d = new Date(t); return d.getDate() + ' ' + K.MAAND[d.getMonth()] + ' ' + d.getFullYear(); }
  /* (2.2) de kaart als verzamelkaart staat in clubbaas-spelkaart.js. Lukt het laden niet, of duurt het te lang, dan komt de gewone kaart */
  var spkMis = 0, spkVraag = 0;
  function spelerskaart(id, bron, terug){
    var nieuw = K.C.updateAan('2.2') && Date.now() - spkMis > 30000;
    if (nieuw && !window.CBSPELKAART){
      var vr = ++spkVraag, sch = K.scherm, el = document.createElement('script'), af = function(){ clearTimeout(tt); if (!window.CBSPELKAART){ spkMis = Date.now(); el.remove(); } if (vr !== spkVraag || K.scherm !== sch) return; spkVraag++; spelerskaart(id, bron, terug); }, tt = setTimeout(af, 4000);
      el.src = 'clubbaas-spelkaart.js'; el.onload = el.onerror = af; document.head.appendChild(el); return;
    }
    var z = spZoek(id, bron || 'eigen'), s = z.s; if (!s) return;
    var C = K.C, l = K.linie(s), car = s.car || null, vol = !!(car && car.cl), w = car ? car.w || 0 : 0, g = car ? car.g || 0 : 0;
    var rolNaam = ((C.ROLLEN[C.rolVan(s)] || [K.LINIE[l] || 'speler'])[0]);
    rolNaam = rolNaam.charAt(0).toUpperCase() + rolNaam.slice(1);
    var kit = null;
    if (z.eigen){ var tn = K.club.tenues || C.tenues(K.club); kit = l === 'KEE' ? tn.keeper : tn.thuis; }
    else if (z.club){ var tc = C.tenues(z.club); kit = l === 'KEE' ? tc.keeper : tc.thuis; }
    var gz = window.AVATAR ? (kit ? C.gezichtTenue(s.naam, 88, kit) : AVATAR.svg(s.naam, 88)) : '';
    var waar = z.eigen ? (s.huur ? 'Gehuurd van ' + K.esc(s.huur.club) : 'Speelt bij ' + K.esc(K.club.naam)) : z.club ? 'Speelt bij ' + K.esc(z.club.naam) : s.club ? 'Op de markt, komt van ' + K.esc(s.club) : 'Vrije speler op de markt';
    var extra = (s.jeugd && s.pot > s.kw ? '<span class="cb-spk-tag">talent, groeit tot ' + s.pot + '</span>' : '') + (s.legende ? '<span class="cb-spk-tag">legende</span>' : '') +
      (K.elfDicht && K.elfDicht() ? '' : ((car && car.ej) || []).map(function(e){ return '<span class="cb-spk-tag cb-spk-ej">' + K.ic('&#9733;', 'ster', 16) + ' ' + (e.s ? 'Speler' : 'Elftal') + ' van het jaar ' + K.esc(e.j) + '</span>'; }).join(''));
    var getal = function(n, een, meer, klein, onder){ return '<div class="cb-spk-getal"><b' + (klein ? ' class="klein"' : '') + '>' + n + '</b><span>' + (n === 1 ? een : meer) + '</span>' + (onder ? '<small>' + onder + '</small>' : '') + '</div>'; };
    var lijf = '';
    if (!w && !g){
      lijf += '<div class="cb-spk-leeg"><p>' + (z.eigen ? 'Zijn verhaal begint bij de volgende wedstrijd.' : bron === 'markt' ? 'Zijn verhaal begint bij zijn eerste wedstrijd voor jouw club.' : 'Hij speelde nog geen wedstrijd waarin het spel meetelde.') + '</p><small>Wedstrijden, doelpunten, assists, kaarten en cijfers komen hier vanzelf bij. Oefenwedstrijden tellen niet mee.</small></div>';
    } else if (!vol){
      lijf += '<div class="cb-spk-getallen twee">' + getal(w, 'wedstrijd', 'wedstrijden') + getal(g, 'doelpunt', 'doelpunten') + '</div>';
    } else {
      lijf += '<div class="cb-spk-getallen">' + getal(w, 'wedstrijd', 'wedstrijden') + getal(g, 'doelpunt', 'doelpunten', false, car.og && car.og <= g ? 'waarvan ' + car.og + (car.hv ? ' uit de clubrecords' : ' van eerder') : '') + getal(car.a || 0, 'assist', 'assists') +
        (car.cn ? getal(spCijfer(car.c / car.cn / 10), '', 'gemiddeld cijfer') : '<div class="cb-spk-getal"><b class="klein">nog geen</b><span>gemiddeld cijfer</span></div>') + '</div>';
      lijf += '<div class="cb-spk-duo">' + (car.b ? '<div class="cb-spk-beste"><b class="cb-spk-cijfer">' + spCijfer(car.b.c) + '</b><span><b>Beste cijfer</b><small>' + (car.b.tg ? 'tegen ' + K.esc(car.b.tg) : '') + (car.b.t ? ' op ' + K.dagKort(car.b.t) : '') + '</small></span></div>' :
        '<div class="cb-spk-beste leeg"><b class="cb-spk-cijfer">?</b><span><b>Beste cijfer</b><small>na zijn volgende wedstrijd</small></span></div>') +
        '<div class="cb-spk-kaarten" role="group" aria-label="Kaarten"><span><i class="geel" aria-hidden="true"></i><b>' + (car.ge || 0) + '</b> ' + ((car.ge || 0) === 1 ? 'gele kaart' : 'gele kaarten') + '</span><span><i class="rood" aria-hidden="true"></i><b>' + (car.ro || 0) + '</b> ' + ((car.ro || 0) === 1 ? 'rode kaart' : 'rode kaarten') + '</span></div></div>';
    }
    /* (2.3) een talent dat je volgt of volgde: zijn eerste stappen bij je club, en hoeveel hij groeide */
    var vg = z.eigen && K.club.volgt, tp = vg && vg.per && vg.per[s.id], isV = !!(vg && vg.id === s.id), kanV = vg && !isV && s.jeugd && s.pot > s.kw && !s.huur;
    if (tp || kanV){
      /* nog een wedstrijd niet gekeken: niets verklappen, ook niet dat er iets gebeurde. Daarom staat dit er dan altijd */
      var kee = l === 'KEE', dicht = (K.club.nieuws || []).filter(function(n){ return n.s !== 'oefen' && K.ongezien && K.ongezien(n); }).reduce(function(a, n){ return Math.min(a, n.t); }, Infinity);
      var stap = function(m, leeg){ return dicht < Infinity && (!m || m.t >= dicht) ? '<b>nog geheim</b><small>Kijk eerst je wedstrijd terug.</small>' : m ? '<b>' + (m.t ? spDatum(m.t) : 'al eerder') + '</b><small>' + (m.tg ? 'tegen ' + K.esc(m.tg) : '') + '</small>' : '<b>' + leeg + '</b>'; };
      lijf += '<section class="cb-spk-tal" aria-label="Talent volgen"><div class="cb-rij"><h3>' + (isV ? 'Je volgt dit talent' : tp ? 'Zijn eerste stappen' : 'Volg dit talent') + '</h3>' + (kanV ? '<button type="button" class="cb-knop cb-blauw cb-smal" data-cstvolg="' + K.esc(s.id) + '">Volg hem</button>' : '') + '</div>' +
        (tp ? '<dl><div><dt>Eerste wedstrijd</dt><dd>' + stap(tp.m1, w && !tp.h ? 'niet bekend' : 'nog niet') + '</dd></div><div><dt>' + (kee ? 'Eerste keer de nul' : 'Eerste goal') + '</dt><dd>' + (kee ? stap(tp.n1, tp.nx || (w && !tp.h) ? 'niet bekend' : 'nog niet') : stap(tp.g1, g && !tp.h ? 'niet bekend' : 'nog niet')) + '</dd></div><div><dt>Groei</dt><dd><b>' + (s.kw > tp.k0 ? 'van ' + tp.k0 + ' naar ' + s.kw : 'nu ' + s.kw) + '</b><small>' + (tp.v ? tp.v + (tp.v === 1 ? ' punt' : ' punten') + ' door je goede antwoorden' : s.pot > s.kw ? 'kan ' + s.pot + ' worden' : 'volgroeid') + '</small></dd></div></dl>' : '<p class="cb-spk-noot">Dan groeit hij als eerste van je goede antwoorden, en zie je hier zijn eerste wedstrijd en ' + (kee ? 'de eerste keer dat hij de nul houdt' : 'zijn eerste goal') + '.</p>') + '</section>';
    }
    var cl = vol ? car.cl.slice() : [];
    if (!cl.length && (z.eigen || z.club)) cl = [{ n: z.eigen ? K.club.naam : z.club.naam, t: 0, jij: z.eigen ? 1 : 0 }];
    if (cl.length){
      var nu = z.eigen || z.club;
      lijf += '<h3>Clubs</h3><ol class="cb-spk-clubs">' + cl.map(function(c, i){
        var laatst = i === cl.length - 1;
        var wanneer = c.t ? (laatst && nu ? 'sinds ' : 'vanaf ') + spDatum(c.t) : laatst && nu ? 'al langer bij de club' : 'eerder';
        return '<li' + (laatst && nu ? ' class="nu"' : '') + '><b>' + K.esc(c.n || 'een club') + '</b><small>' + wanneer + (c.h ? ' · gehuurd' : '') + (laatst && nu ? ' · nu' : '') + '</small></li>';
      }).join('') + '</ol>';
    }
    /* (v780) herbouwd uit alle bewaarde wedstrijden */
    if (vol && car.hv) lijf += '<p class="cb-spk-noot">Geteld over alle seizoenen; oefenwedstrijden tellen niet mee.' + (car.og ? (car.og === 1 ? ' Eén doelpunt komt' : ' ' + car.og + ' doelpunten komen') + ' uit de clubrecords, omdat ' + (car.og === 1 ? 'die wedstrijd niet bewaard is.' : 'die wedstrijden niet bewaard zijn.') : '') + '</p>';
    else if (vol && car.s) lijf += '<p class="cb-spk-noot">Wedstrijden, assists, kaarten en cijfers tellen vanaf ' + spDatum(car.s) + '.' + (car.og ? (car.og === 1 ? ' Het doelpunt' : ' De ' + car.og + ' doelpunten') + ' van daarvoor bij deze club ' + (car.og === 1 ? 'is' : 'zijn') + ' meegeteld.' : '') + ' Oefenwedstrijden tellen niet mee.</p>';
    else if (z.club && (w || g)) lijf += '<p class="cb-spk-noot">Van spelers van andere clubs zie je alleen wedstrijden en doelpunten.</p>';
    var oud = document.getElementById('cbSpk'); if (oud){ if (oud.open) oud.close(); if (oud.parentNode) oud.parentNode.removeChild(oud); }
    var d = document.createElement('dialog');
    d.id = 'cbSpk'; d.className = 'cb-spk'; d.setAttribute('aria-labelledby', 'cbSpkKop');
    d.style.setProperty('--spk', C.POSKLEUR[l] || '#83A5F2');
    d.innerHTML = '<div class="cb-spk-kop"><span class="cb-spk-gz">' + gz + '</span><div class="cb-spk-wie"><p class="cb-spk-rol">Spelerskaart · ' + K.esc(rolNaam) + (z.eigen && s.nr ? ' · nr\u00A0' + s.nr : '') + '</p>' +
      '<h2 id="cbSpkKop" tabindex="-1">' + K.esc(s.naam) + '</h2><p class="cb-spk-sub"><span class="cb-spk-kw">' + s.kw + '</span>kwaliteit' + extra + '</p><p class="cb-spk-waar">' + waar + '</p></div>' +
      '<button type="button" class="cb-knop cb-rand cb-smal cb-spk-dicht" data-spkdicht="1">Sluiten</button></div><div class="cb-spk-lijf">' + lijf + '</div>';
    if (nieuw && window.CBSPELKAART) try {
      var kitVan = function(x){ if (x.id === s.id) return kit; var t = K.club.tenues || C.tenues(K.club); return K.linie(x) === 'KEE' ? t.keeper : t.thuis; };
      CBSPELKAART(d, { s: s, K: K, kit: kit, kitVan: kitVan, club: z.eigen ? K.club : z.club, eigen: !!z.eigen, open: function(n){ spelerskaart(n, 'eigen', terug); } });
    } catch (e){ if (window.console) console.error(e); }
    (K.$('cb') || document.body).appendChild(d);
    d.addEventListener('close', function(){ if (d.parentNode) d.parentNode.removeChild(d); if (terug && terug.isConnected && terug.getAttribute('tabindex') !== '-1') try { terug.focus({ preventScroll: true }); } catch (e){} });
    d.addEventListener('click', function(e){ if (e.target === d || e.target.closest('[data-spkdicht]')) d.close(); });
    d.showModal();
    var k = d.querySelector('#cbSpkKop'); if (k) k.focus({ preventScroll: true });
  }
  /* ---------- (2.2 en 2.3) de 3D-onderdelen staan in clubbaas-drie.js. Dat laadt pas als er een nodig is ----------
     drie(f): f(CBDRIE), of f(null) als het laden mislukte of na 20 tellen nog niet klaar is. Een volgende keer gaat er een nieuw verzoek uit */
  var drieWacht = null, drieMis = 0;
  function drie(f){
    if (window.CBDRIE) return f(window.CBDRIE); if (drieWacht) return drieWacht.push(f);
    var l = drieWacht = [f], el = document.createElement('script'), af = function(){ if (drieWacht !== l) return; clearTimeout(t); drieWacht = null; if (!window.CBDRIE){ drieMis++; el.remove(); } l.forEach(function(g){ g(window.CBDRIE || null); }); }, t = setTimeout(af, 20000);
    el.src = 'clubbaas-drie.js' + (drieMis ? '?n=' + drieMis : ''); el.onload = el.onerror = af; document.head.appendChild(el);
  }
  /* een onderdeel openen vanaf een knop. Is de leerling intussen op een ander scherm, dan gaat er niets meer open */
  function drieKnop(naam, b, wat){
    var sch = K.scherm; if (b && b.disabled) return; if (b) b.disabled = true;
    drie(function(D){ if (b) b.disabled = false; if (!D) return K.melding('Dat laden lukte niet. Probeer het straks nog eens.'); if (K.scherm === sch) D[naam](b, wat); });
  }
  function viaDrie(naam){ return function(){ var a = arguments; drie(function(D){ if (D) D[naam].apply(null, a); }); }; }
  /* de kaart bij het Clubatelier: je doek en je sjaal, getekend zonder 3D */
  /* (2.1) je club op de kaart van Nederland. Zonder plaats in de club is dit onderdeel dicht */
  function landKaart(){
    var p = K.club.plaats; if (p === undefined) return ''; setTimeout(function(){ K.metLandkaart(function(X){ var e = K.$('cbKaartMini'); if (X && e) X.mini(e); }); }, 0);
    return '<section class="cb-kaart cb-doekkaart" aria-label="Je club op de kaart"><div class="cb-doekkaart-t"><h2>Je club op de kaart</h2><p data-lkplaats>' + (p ? 'Je club staat bij ' + K.esc(p.naam) + '.' : 'Je club staat nog niet op de kaart.') + '</p><button type="button" class="cb-knop cb-blauw" data-landkaart="kies">Kies een plaats</button><button type="button" class="cb-knop cb-rand" data-landkaart="kijk">Bekijk alle clubs</button>' + (K.club.bus ? '<button type="button" class="cb-knop cb-rand" data-spelersbus>Ontwerp je spelersbus</button>' : '') + '</div><div class="cb-doekkaart-p" id="cbKaartMini"></div></section>';
  }
  function doekKaart(){
    if (!K.club.doek) return ''; setTimeout(function(){ drie(function(D){ if (D) D.doekKaartVerf(); }); }, 0);
    return '<section class="cb-kaart cb-doekkaart" aria-label="Spandoek en sjaal"><div class="cb-doekkaart-t"><h2>Spandoek en sjaal</h2><p>Ze hangen op je tribune, en je tegenstander ziet ze in de intro als jij thuis speelt. Ontwerpen is gratis.</p><button type="button" class="cb-knop cb-blauw" data-doek="doek">Ontwerp je spandoek</button></div><div class="cb-doekkaart-p" id="cbDoekBeeld"></div></section>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-elftalfoto],[data-terrein],[data-doek],[data-kamer],[data-spelersbus]'); if (!b || !K.club) return;
    if (b.hasAttribute('data-spelersbus')) return drieKnop('busOpen', b);
    if (b.hasAttribute('data-kamer')) return drieKnop('kamerOpen', b);
    if (b.hasAttribute('data-elftalfoto')) drieKnop('elftalOpen', b); else if (b.hasAttribute('data-terrein')) drieKnop('terreinOpen', b); else if (K.club.doek) drieKnop('doekOpen', b, b.getAttribute('data-doek'));
  });
  window.CBLATER = { huldeOpen: viaDrie('huldeOpen'), huldeVanzelf: viaDrie('huldeVanzelf'), naFinale: viaDrie('naFinale'), doekOpen: viaDrie('doekOpen'), busOpen: viaDrie('busOpen'), nieuweSpeler: viaDrie('nieuweSpeler'), PRIJS: PRIJS, agendaItems: agendaItems, jaarStrook: jaarStrook, kerstAankondiging: kerstAankondiging, pouleVsp: pouleVsp, vspTel: vspTel, speelVerloop: speelVerloop, bekerTijd: bekerTijd, troostTijd: troostTijd, kampKaart: kampKaart, spelerskaart: spelerskaart, gesprek: gesprek, tekenKrant: tekenKrant, tekenClub: tekenClub, stadion3d: metStadion3d, tekenTransfers: tekenTransfers, tekenStand: tekenStand, tekenBeker: tekenBeker, tekenErelijst: tekenErelijst, startLoting: startLoting, szOverzicht: szOverzicht, doelFilm: doelFilm,
    /* (2.2) de tekeningen en regels die de nieuwe krant (clubbaas-krant.js) ook gebruikt */
    krant: { cartoonBeeld: cartoonBeeld, grafiekBeeld: grafiekBeeld, pouleBeeld: pouleBeeld, indelingBeeld: indelingBeeld, bekerBeeld: bekerBeeld, hypeBeeld: hypeBeeld, hypeKnop: hypeKnop, voorspelBeeld: voorspelBeeld, vooruitBeeld: vooruitBeeld, livePoll: livePoll, liveVoorspel: liveVoorspel, edities: edities, leesTip: leesTip, metWoorden: metWoorden, NIEUWSSOORT: NIEUWSSOORT } };
  if (K.laterKlaar) K.laterKlaar();
})();
