/* ============================================================================
   CLUBBAAS: de Lentebeker op de pagina. clubbaas.js laadt dit bestand (metLente) zodra de Lentebeker te zien is (C.lenteAan of liga.lente).
   De server stuurt liga.lente (lenteOverzicht in server/clubbaas-lente.js): elke club een keer, daarna alleen het nummer van de club.
   Dezelfde weergave voor en na update 2.2. Klassen cl-, opmaak in clubbaas-lente.css.

   Ingangen (window.CBLENTE):
     maak(x)      liga.lente uitgepakt: poules, schemas en rondes met de clubs erin
     kaart()      de kaart in het clubhuis
     beker()      het scherm Beker, met voor de loting de aankondiging
     rijen(l)     jouw wedstrijden voor de agenda
     met(l, f)    haalt de grote onderdelen op als ze nodig zijn: 'beker' (3D), 'intro', 'loting' en 'hulde'. f krijgt true als alles er is
     startLoting(x, o), startHulde(x, s)   de shows, op de pagina en op het digibord. s: { seizoen, ronde, volgende }
     metIntro(w, f)                        f krijgt de extra opties voor CBINTRO.speel bij wedstrijd w (of null)

   Geen spoilers: D is de dag van je eerste Lentebekerwedstrijd die je nog niet zag. Vanaf die dag staat er nergens een uitslag, en ook niet tegen
   wie je daarna speelt of in welk schema je zit: dat verklapt hoe het afliep. De gouden finale blijft voor iedereen dicht tot je hem hebt gezien.
   ============================================================================ */
(function(){
  'use strict';
  var K = window.CBKERN; if (!K || window.CBLENTE) return;
  var C = K.C, R = K.R, esc = K.esc, NAAM = { goud: 'Lentebeker', zilver: 'Zilveren Lentebeker' };
  var MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'], DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function klem(x, a, b){ return Math.max(a, Math.min(b, x)); }
  function hl(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  /* dagen en tijden in Nederlandse tijd, wat het apparaat ook zegt */
  function dl(t){ var d = new Date(C.dagVan(t) + 'T12:00:00Z'); return DAG[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MND[d.getUTCMonth()]; }
  function uur(t){ var d = new Date(t + C.verschil(t)); return d.getUTCHours() + '.' + ('0' + d.getUTCMinutes()).slice(-2) + ' uur'; }
  function rij(l){ return l.length > 1 ? l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1] : l[0] || ''; }
  function kaal(c, m){ return c && c.logo ? C.clubLogo(c, m) : ''; }
  function kijk(w){ return w.dag + '|0|' + w.m; }
  function mijn(w){ return !!((w.a && w.a.jij) || (w.b && w.b.jij)); }
  function ander(w){ return (w.a && w.a.jij ? w.b : w.a) || {}; }

  /* ---------- uitpakken ---------- */
  function maak(x){
    var c = function(i){ return i < 0 ? null : x.clubs[i]; };
    var duel = function(w){ return { a: c(w[0]), b: c(w[1]), s: w[2], p: w[3], door: w[4] < 0 ? '' : w[4] ? 'b' : 'a', dag: w[5], m: w[6], vrij: w[7] === 1, walk: w[7] === 2 }; };
    var schema = function(s, soort){ return s && { soort: soort, naam: NAAM[soort], rondes: s.rondes.map(function(r){ return { naam: r.naam, t: r.t, wed: r.wed.map(duel) }; }), nog: s.nog, troost: s.troost ? duel(s.troost) : null, troostT: s.troostT }; };
    var m = { x: x, id: x.id, klaar: x.klaar, volgende: x.volgende, koStart: x.koStart, finale: x.finale, vspOpen: x.vspOpen && K.nu() < x.vspTot, vspTot: x.vspTot, mijn: x.mijn, clubs: x.clubs, stappen: x.stappen,
      groepen: x.groepen.map(function(g){ return { naam: g.naam, mijn: !!g.mijn, ids: g.ids, vsp: g.vsp, clubs: g.ids.map(c), stand: g.tabel.slice(0, 2).map(function(r){ return g.ids.indexOf(r[0]); }), wed: g.wed.map(function(w){ return { ronde: w[0], a: c(w[1]), b: c(w[2]), s: w[3], dag: w[4], m: w[5], t: w[6], reg: w[7] }; }) }; }),
      goud: schema(x.goud, 'goud'), zilver: schema(x.zilver, 'zilver'), eind: x.eind };
    m.poule = m.groepen.filter(function(g){ return g.mijn; })[0] || null;
    var on = ongezien()[0]; m.D = on ? String(on.dag) : ''; m.on = on || null;
    var f = m.goud && m.goud.rondes[m.goud.rondes.length - 1].wed[0], sl = f && m.goud.rondes[m.goud.rondes.length - 1].wed.length === 1 && f.dag ? kijk(f) : '';
    m.fin = sl; m.finDicht = !!sl && !!m.klaar && !K.gezien(sl) && K.nu() - m.klaar < 5 * 864e5;
    return m;
  }
  /* jouw wedstrijden die je nog niet zag, de oudste eerst */
  function ongezien(){ return ((K.club && K.club.nieuws) || []).filter(function(n){ return n.s === 'beker' && n.lente && K.ongezien(n); }).sort(function(a, b){ return String(a.dag) < String(b.dag) ? -1 : 1; }); }
  function dicht(m, dag, finale){ return !!(m.D && dag && dag >= m.D) || !!(finale && m.finDicht); }

  /* ---------- waar sta jij? { st, w, ronde, t, soort }. st: kijk (er staat een wedstrijd klaar), poule, later, speelt, vrij, wacht, uit, prijs (plek) of niet ---------- */
  function ik(m){
    if (m.on) return { st: 'kijk' };
    if (m.mijn === 'later') return { st: 'later' };
    if (m.mijn === 'poule'){ var w0 = m.poule && m.poule.wed.filter(function(w){ return mijn(w) && !w.s; })[0]; return w0 ? { st: 'poule', w: w0, t: w0.t, ronde: 'ronde ' + w0.ronde } : { st: 'wacht' }; }
    var s = m[m.mijn]; if (!s) return { st: 'niet' };
    var i, w = null; for (i = s.rondes.length - 1; i >= 0 && !w; i--) w = s.rondes[i].wed.filter(mijn)[0]; i++;
    if (!w) return { st: 'niet' };
    var r = s.rondes[i], tr = s.troost && mijn(s.troost) ? s.troost : null, uit = { w: w, ronde: r.naam, t: r.t, soort: m.mijn }, won = w.door && w[w.door] && w[w.door].jij, laatst = r.wed.length === 1;
    if (tr) return Object.assign(uit, tr.door ? { st: 'prijs', w: tr, plek: tr[tr.door].jij ? 3 : 4 } : { st: 'speelt', w: tr, ronde: 'troostfinale', t: s.troostT });
    if (w.vrij && !laatst) return Object.assign(uit, { st: 'vrij', dan: (s.rondes[i + 1] || s.nog[0] || {}).t });
    if (!w.door) return Object.assign(uit, { st: 'speelt' });
    if (laatst) return Object.assign(uit, { st: 'prijs', plek: won ? 1 : 2 });
    return Object.assign(uit, { st: won ? 'wacht' : 'uit' });
  }
  /* een regel over jouw toernooi */
  function regel(m){
    var q = ik(m), n = q.soort ? 'de ' + NAAM[q.soort] : 'de Lentebeker';
    if (q.st === 'kijk') return 'Je wedstrijd tegen ' + esc(m.on.tegen) + ' is gespeeld.';
    if (q.st === 'poule') return 'Jij zit in poule ' + esc(m.poule.naam) + '. Je speelt ' + dl(q.t) + ' om ' + uur(q.t) + ' tegen ' + esc(ander(q.w).naam) + '.';
    if (q.st === 'later') return 'De loting was al. Je speelt vanaf ' + dl(m.koStart) + ' mee in de Zilveren Lentebeker.';
    if (q.st === 'speelt') return 'Je speelt ' + dl(q.t) + ' om ' + uur(q.t) + ' de ' + esc(q.ronde) + ' van ' + n + ' tegen ' + esc(ander(q.w).naam) + '.';
    if (q.st === 'vrij') return 'Je slaat de ' + esc(q.ronde) + ' van ' + n + ' over: dat is de beloning voor je poule.' + (q.dan ? ' Je speelt weer op ' + dl(q.dan) + '.' : '');
    if (q.st === 'uit') return 'Jouw toernooi zit erop. Je kwam tot de ' + esc(q.ronde) + ' van ' + n + '.';
    if (q.st === 'prijs') return q.plek === 1 ? 'Jij wint ' + n + '!' : 'Je werd ' + ['', '', 'tweede', 'derde', 'vierde'][q.plek] + ' in ' + n + '.';
    if (q.st === 'wacht') return 'Je wacht op je volgende tegenstander.';
    if (m.klaar) return 'Jouw club begon na de start van dit toernooi. Bij de competitie doe je gewoon mee.';
    return 'De Lentebeker is al begonnen en zit vol. Je eerste wedstrijd is ' + K.tijdTekst((K.liga && K.liga.volgende) || C.volgendeWedstrijd(K.nu())) + '. Tot die tijd kun je oefenen.';
  }
  function kijkKnoppen(m){
    var n = ongezien().length; if (!n) return '';
    return '<div class="cl-rijen"><button type="button" class="cb-knop cb-koraal cb-smal" data-kijk="' + esc(K.wedSleutel ? K.wedSleutel(m.on) : m.on.dag + '|0|' + m.on.m) + '">Bekijk je wedstrijd</button><button type="button" class="cb-knop cb-rand cb-smal" data-lentetoon>' + (n > 1 ? 'Toon al mijn uitslagen' : 'Toon de uitslag') + '</button></div>';
  }
  function finKnoppen(m){ return m.fin ? '<div class="cl-rijen"><button type="button" class="cb-knop cb-koraal cb-smal" data-kijk="' + esc(m.fin) + '">Bekijk de finale</button>' + (m.finDicht ? '<button type="button" class="cb-knop cb-rand cb-smal" data-toon="' + esc(m.fin) + '">Toon de uitslag</button>' : hulde(m) ? '<button type="button" class="cb-knop cb-rand cb-smal" data-lentehulde>Bekijk de huldiging</button>' : '') + '</div>' : ''; }
  function winnaars(m){
    var g = m.eind && m.eind.goud || [], z = m.eind && m.eind.zilver || [], nm = function(i){ return i == null || i < 0 ? '' : m.clubs[i].jij ? 'jouw club' : esc(m.clubs[i].naam); };
    if (m.finDicht) return 'De finale is gespeeld.' + (m.on ? '' : ' Kijk eerst, dan staat hier wie er won.');
    if (m.clubs[g[0]] && m.clubs[g[0]].jij) g = [];   /* dat staat er al: jij wint */
    if (m.clubs[z[0]] && m.clubs[z[0]].jij) z = [];
    return (nm(g[0]) ? hl(nm(g[0])) + ' wint de Lentebeker. ' : '') + (nm(z[0]) ? hl(nm(z[0])) + ' wint de Zilveren Lentebeker.' : '');
  }
  function klok(t, kop){ return t > K.nu() ? '<div class="cb-dichtklok"><span>' + kop + '</span><b data-eind="' + t + '">' + K.duur(t - K.nu()) + '</b><small>' + hl(dl(t)) + ' om ' + uur(t) + '.</small></div>' : ''; }

  /* ---------- het clubhuis ---------- */
  function kop(knop){ return '<img class="cl-kaartbeker" alt="" src="' + foto('goud', 1) + '"><div class="cb-rij"><h3>Lentebeker</h3><button type="button" class="cb-link" data-naarlente>' + knop + '</button></div>'; }
  function kaart(){
    var l = K.liga || {}, nu = K.nu(), lt = C.lenteT('loting');
    if (!l.lente){
      if (!C.lenteAan(nu) || lt < nu) return '';
      return '<div class="cb-kaart cl-kaart">' + kop('hoe werkt het?') + '<p class="cb-klein">In de voorjaarsvakantie speelt elke club de Lentebeker. Wie bij de loting een club heeft, doet mee.</p>' + klok(lt, 'De loting begint over') + '<p class="cb-klein">Van de loting tot de finale kun je geen spelers van klasgenoten kopen of huren.</p></div>';
    }
    var m = maak(l.lente); if (m.klaar && nu - m.klaar > 7 * 864e5) return '';
    var straks = m.stappen.filter(function(s){ return !s[2]; })[0], rust = !m.on && !m.klaar && straks && nu > m.stappen[0][0] && C.dagVan(straks[0]) > C.dagVan(nu) && !m.stappen.some(function(s){ return C.dagVan(s[0]) === C.dagVan(nu); });
    return '<div class="cb-kaart cl-kaart">' + kop(m.goud ? 'schema' : 'poules') + '<p class="cb-klein">' + (rust ? 'Vandaag is er rust. ' : '') + regel(m) + '</p>' + kijkKnoppen(m) + (m.stappen[0][2] ? '' : '<div class="cl-rijen"><button type="button" class="cb-knop cb-koraal cb-smal" data-lenteloting>Bekijk de loting</button></div>') +
      (m.klaar ? '<p class="cb-klein">' + winnaars(m) + '</p>' + (m.on ? '' : finKnoppen(m)) : !m.on && straks && C.dagVan(m.finale) === C.dagVan(nu) ? klok(m.finale, 'De finale begint over') : '') + '</div>';
  }

  /* ---------- het scherm Beker ---------- */
  function foto(s, klein){ return 'beeld/clubbaas-lente-' + (s === 'zilver' ? 'zilver' : 'goud') + (klein ? '-klein' : '') + '.webp'; }
  function icoon(m){ return C.icoon ? C.icoon('lentebeker', m, { klasse: 'ic-opdonker' }) : ''; }
  function ic(n, m, k){ return C.icoon ? C.icoon(n, m || 22, k ? { klasse: k } : null) : ''; }
  function D(){ return window.CBLENTEDECOR || { bloem: function(){ return ''; } }; }
  function kd(t){ var d = dl(t).split(' '); return d[0].slice(0, 2) + ' ' + d[1] + ' ' + (d[2] === 'maart' ? 'mrt' : d[2].slice(0, 3)); }
  function plekje(p, kl){ return '<span class="ll-pl ' + kl + '">' + p + '</span>'; }
  function munt(k, i){ return ic('munten', 18) + R.lentePrijs[k][i] + ' munten voor de winnaar'; }
  function prijzen(){ var p = function(k, n){ return '<li>' + n + ': <b>' + R.lentePrijs[k][0] + '</b>, <b>' + R.lentePrijs[k][1] + '</b> en <b>' + R.lentePrijs[k][2] + '</b> munten voor de beste drie</li>'; }; return '<ul class="cl-prijs">' + p('g', 'Lentebeker') + p('z', 'Zilveren Lentebeker') + '</ul>'; }
  function hoe(){ return '<details class="ll-vak"><summary>Hoe werkt de Lentebeker?</summary><p>Alle clubs uit alle divisies doen mee. Je begint in een poule. Winst is 3 punten, gelijk is 1. Daarna is het winnen of eruit, en bij een gelijke stand volgen strafschoppen. Wie zijn poule goed afsluit, kan de eerste ronde overslaan. Voor elke wedstrijd krijg je munten, ook als je verliest.</p>' + prijzen() + '</details>'; }
  function regels(na){ var p = function(n, k, t){ return '<li>' + ic(n, 26) + '<div><b>' + k + '</b><p>' + t + '</p></div></li>'; };
    return '<section class="ll-vak ll-regels"><h2>' + (na ? 'Hoe gaat het verder?' : 'Goed om te weten') + '</h2><ul>' + (na ? (K.nu() - K.liga.lente.klaar < 2 * 864e5 ? p('transfermarkt', 'De spelersmarkt is weer open', 'Kopen en huren bij klasgenoten kan weer.') : '') + p('seizoen', 'De competitie gaat verder', 'Je volgende competitiewedstrijd is ' + K.tijdTekst((K.liga && K.liga.volgende) || C.volgendeWedstrijd(K.nu())) + '. Zet je opstelling klaar.') + p('film', 'Alles is bewaard', 'Al je wedstrijden van de Lentebeker kun je hier terugkijken, ook de finale.')
      : p('fit', 'Iedereen is fit', 'In de Lentebeker is iedereen fit. Moeheid, blessures en schorsingen tellen niet mee.') + p('vakantie', 'Je hoeft niets te doen', 'Je club speelt vanzelf. Alles is later terug te kijken.') + p('transfermarkt', 'Geen handel met klasgenoten', 'Van de loting tot de finale kun je geen spelers van klasgenoten kopen of huren. De gewone markt blijft open.')) + '</ul></section>'; }
  function naPoules(fin){ return '<section class="ll-vak ll-na"><h2>Na de poules: goud en zilver</h2><p>Iedereen speelt door. Na de poules is het winnen of eruit. Blijft het gelijk, dan volgen strafschoppen.</p><div class="ll-twee"><div class="g"><img alt="" src="' + foto('goud', 1) + '"><div><h3>Lentebeker</h3><p>Voor de nummers 1 en 2 van elke poule. Finale op ' + dl(fin) + ' om ' + uur(fin) + '.</p><small>' + munt('g', 0) + '</small></div></div><div class="z"><img alt="" src="' + foto('zilver', 1) + '"><div><h3>Zilveren Lentebeker</h3><p>Voor de nummers 3 en 4 van elke poule. Finale op ' + dl(fin) + ' om ' + uur(fin - 6e5) + '.</p><small>' + munt('z', 0) + '</small></div></div></div></section>'; }
  function held(o){ return '<section class="ll-weg"><div class="ll-kop"><div><p class="ll-hand">' + o.hand + '</p><h2 class="ll-titel">' + o.kop + '</h2><p>' + o.zin + '</p>' + (o.knop ? '<div class="ll-knoppen">' + o.knop + '</div>' : '') + '</div><img class="ll-beker" alt="" src="' + foto(o.zilver ? 'zilver' : 'goud') + '"></div>' + (o.weg || '') + '</section>'; }
  function wit(d, t){ return '<button type="button" class="cb-knop cb-room" ' + d + '>' + t + '</button>'; } function lijn(d, t){ return '<button type="button" class="cb-knop cb-rand" ' + d + '>' + t + '</button>'; }
  function omslag(h, z){ return '<div class="cl"><div class="ll' + (z ? ' isz' : '') + '">' + h + '</div></div>'; }

  /* de speeldagen van de poules, zoals de server ze nu verwacht (liga.lentePlan): hij kent de loting, de finale en het einde van seizoen 1 */
  function pouleDagen(){
    var p = ((K.liga && K.liga.lentePlan) || []).filter(function(s){ return s[1] === 'p'; }).map(function(s){ return s[0]; }); if (!p.length) return ['daarna', 'Er zijn drie speelrondes. Na de loting zie je de dagen en de tijden.'];
    var achter = p.every(function(t, i){ return uur(t) === uur(p[0]) && (!i || C.dagVan(t) === C.dagVan(p[i - 1] + 864e5)); });
    return ['vanaf ' + kd(p[0]), achter ? 'Drie dagen achter elkaar wordt er om ' + uur(p[0]) + ' gespeeld.' : 'Er wordt gespeeld op ' + rij(p.map(function(t){ return kd(t) + ' om ' + uur(t); })) + '.'];
  }
  function vooraf(){
    var lt = C.lenteT('loting'), f = C.lenteT('finale'), pd = pouleDagen(), n = [['De loting', kd(lt) + ', ' + uur(lt), 'Alle clubs uit alle divisies worden verdeeld over poules. Je kijkt mee op het digibord. Thuis kun je de loting hier terugkijken.'], ['De poules', pd[0], pd[1] + ' Je club speelt vanzelf.'], ['De knock-out', 'tot en met ' + kd(f), 'De nummers 1 en 2 spelen om goud, de nummers 3 en 4 om zilver. De finale is op ' + dl(f) + ' om ' + uur(f) + '.']];
    return omslag(held({ hand: 'nog even wachten', kop: 'De loting is ' + dl(lt) + ' om ' + uur(lt) + '.', zin: 'In de voorjaarsvakantie speelt elke club de Lentebeker. Na de loting weet je tegen welke clubs je in de poule speelt. Iedereen doet mee, ook als je in de vakantie niet inlogt.' }) +
      '<div class="ll-lijf">' + klok(lt, 'De loting begint over') + '<section class="ll-vak ll-straks"><h2>Zo gaat het</h2><ol>' + n.map(function(q, i){ return '<li>' + D().bloem(40, i ? 'dicht' : 'knop') + '<div><small>' + q[1] + '</small><b>' + q[0] + '</b><p>' + q[2] + '</p></div></li>'; }).join('') + '</ol></section>' + naPoules(f) + regels() + hoe() + '</div>');
  }

  /* een wedstrijd: twee clubs met de uitslag. o: { dicht, t (de tijd, als hij nog komt), fin } */
  function duel(w, o){
    o = o || {}; var ds = o.dicht && !!w.dag, s = o.dicht ? null : w.s, dr = o.dicht ? '' : w.door, me = mijn(w), noot = '';
    if (w.vrij && w.a) return '<div class="ll-duel vrij' + (w.a.jij ? ' ik' : '') + '"><span class="ll-k">' + kaal(w.a, 26) + '<b>' + esc(w.a.naam) + '</b></span><span class="ll-k"><em>slaat deze ronde over</em></span></div>';
    function kant(c, i){ return '<span class="ll-k' + (dr === (i ? 'b' : 'a') ? ' wint' : '') + (c && c.jij ? ' ik' : '') + '">' + (c ? kaal(c, 26) + '<b title="' + esc(c.naam) + '">' + esc(c.naam) + '</b>' : '<i class="ll-leeg"></i><em>nog niet bekend</em>') + '<u>' + (s ? s[i] + (w.p ? '<small>(' + w.p[i] + ')</small>' : '') : '') + '</u></span>'; }
    if (ds) noot = '<span class="ll-slot">' + ic('klok', 18) + (o.fin ? 'Bekijk de finale' : me ? 'Bekijk je wedstrijd' : 'gaat daarna open') + '</span>'; else if (w.walk || w.reg) noot = '<span class="ll-noot">zonder te spelen: de andere club is gestopt</span>'; else if (!w.s && o.t) noot = '<span class="ll-noot">' + kd(o.t) + ', ' + uur(o.t) + '</span>';
    var kl = 'll-duel' + (me ? ' ik' : '') + (ds ? ' dicht' : ''), in_ = kant(w.a, 0) + kant(w.b, 1) + noot;
    return w.dag && (me || !ds || o.fin) ? '<button type="button" class="' + kl + '" data-kijk="' + esc(kijk(w)) + '" title="' + (ds ? '' : 'Kijk terug') + '">' + in_ + '</button>' : '<div class="' + kl + '">' + in_ + '</div>';
  }
  /* de eerste ronde van je eigen poule die je nog niet zag: vanaf daar staat er nergens een stand of een uitslag van de poules. 9: alles is te zien */
  function pouleRonde(m){ if (!m.D || !m.poule) return 9; var r = 9; m.poule.wed.forEach(function(w){ if (mijn(w) && w.dag && w.dag >= m.D) r = Math.min(r, w.ronde); }); return r; }
  function standVan(g, tot){
    var st = g.clubs.map(function(c, i){ return { c: c, nr: i, g: 0, p: 0, dv: 0, dt: 0 }; }), vol = tot > 8 && g.wed.every(function(w){ return w.s; });
    g.wed.forEach(function(w){ if (!w.s || w.ronde >= tot) return; [[w.a, 0], [w.b, 1]].forEach(function(q){ var r = st.filter(function(x){ return x.c === q[0]; })[0], a = w.s[q[1]], b = w.s[1 - q[1]]; r.g++; r.dv += a; r.dt += b; r.p += a > b ? 3 : a === b ? 1 : 0; }); });
    st.sort(function(a, b){ return b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv || (vol ? 0 : a.nr - b.nr); });
    /* helemaal gelijk: de volgorde van de server */
    if (vol && g.stand.length === 2){ var een = st.filter(function(r){ return r.nr === g.stand[0]; })[0], twee = st.filter(function(r){ return r.nr === g.stand[1]; })[0]; st = [een, twee].concat(st.filter(function(r){ return r !== een && r !== twee; })); }
    st.vol = vol; st.gespeeld = st.some(function(r){ return r.g; }); return st;
  }
  function pouleTabel(m, g, tot){
    var st = standVan(g, tot);
    return '<table><thead><tr><th><span class="sronly">Plek</span></th><th>Club</th><th><abbr title="gespeeld">Gs</abbr></th><th>Saldo</th><th><abbr title="punten">Ptn</abbr></th></tr></thead><tbody>' + st.map(function(r, i){ var d = r.dv - r.dt; return '<tr class="' + (r.c.jij ? 'ik' : '') + (i === 1 ? ' streep' : '') + '"><td>' + (st.gespeeld ? plekje(i + 1, i < 2 ? 'g' : 'z') : '<span class="ll-pl"></span>') + '</td><td><span class="ll-cl">' + kaal(r.c, 26) + '<span title="' + esc(r.c.naam) + '">' + esc(r.c.naam) + '</span></span></td><td>' + r.g + '</td><td>' + (d > 0 ? '+' : '') + d + '</td><td><b>' + r.p + '</b></td></tr>'; }).join('') + '</tbody></table>' + vsp(m, g, st, st.vol);
  }
  function pouleDuels(g, tot){ var u = '', oud = 0; g.wed.forEach(function(w){ if (w.ronde !== oud){ oud = w.ronde; u += '<h3>' + kd(w.t) + ', ' + uur(w.t) + '</h3>'; } u += duel(Object.assign({}, w, { door: w.s && w.s[0] !== w.s[1] ? (w.s[0] > w.s[1] ? 'a' : 'b') : '' }), { dicht: w.ronde >= tot, t: 0 }); }); return '<div class="ll-duels">' + u + '</div>'; }
  function eigenPoule(m, tot){ var g = m.poule;
    return '<div class="ll-rij"><section class="ll-vak ll-poule"><h2>Poule ' + esc(g.naam) + '</h2>' + (tot < 9 ? '<p class="ll-let">' + ic('klok', 20) + 'De stand gaat open zodra je je wedstrijd hebt bekeken.</p>' : '') + pouleTabel(m, g, tot) + '<p class="ll-leg"><span><i class="ll-pl g"></i>naar de Lentebeker</span><span><i class="ll-pl z"></i>naar de Zilveren Lentebeker</span></p></section><section class="ll-vak"><h2>Wedstrijden in poule ' + esc(g.naam) + '</h2>' + pouleDuels(g, tot) + '</section></div>'; }
  function poule(m, g, tot){ return '<section class="cl-poule"><h3>Poule ' + esc(g.naam) + '</h3>' + pouleTabel(m, g, tot) + '<details><summary>Wedstrijden</summary>' + pouleDuels(g, tot) + '</details></section>'; }
  /* voorspellen: hooguit R.lenteVsp poules */
  function aantalVsp(m){ return m.groepen.filter(function(g){ return g.vsp; }).length; }
  function vsp(m, g, st, vol){
    if (m.vspOpen){
      if (!g.vsp && (aantalVsp(m) >= R.lenteVsp || !m.mijn)) return '';
      var l = function(p){ return '<label><span>' + (p + 1) + 'e</span><select data-lvsp="' + esc(g.naam) + '" aria-label="Nummer ' + (p + 1) + ' van poule ' + esc(g.naam) + '"><option value="">kies een club</option>' + g.clubs.map(function(c, i){ return '<option value="' + i + '"' + (g.vsp && g.vsp[p] === i ? ' selected' : '') + '>' + esc(c.naam) + '</option>'; }).join('') + '</select></label>'; };
      return '<div class="cb-pl-vsp"><b>Wie worden eerste en tweede?</b>' + l(0) + l(1) + '<small role="status">' + (g.vsp ? 'bewaard' : '') + '</small></div>';
    }
    if (!g.vsp) return ''; var goed = vol ? st[0].nr === g.vsp[0] && st[1].nr === g.vsp[1] : null;
    return '<div class="cb-pl-vsp vast"><b>Jouw voorspelling</b><span>1. ' + esc(g.clubs[g.vsp[0]].naam) + ', 2. ' + esc(g.clubs[g.vsp[1]].naam) + '</span>' + (goed == null ? '' : '<small>' + (goed ? 'goed, +' + R.kerstPoule + ' munten' : 'niet goed') + '</small>') + '</div>';
  }
  var zoek = '', zoekS = '', volgt = '', kiesS = '';
  function poules(m, tot){
    var veel = m.groepen.length > 12, q = zoek.trim().toLowerCase(), div = (K.club && K.club.div) || 0, l = m.groepen.filter(function(g){ return !g.mijn; });
    if (q) l = l.filter(function(g){ return g.naam.toLowerCase() === q || g.clubs.some(function(c){ return c.naam.toLowerCase().indexOf(q) >= 0; }); });
    else if (veel) l = l.filter(function(g){ return g.vsp || g.clubs.some(function(c){ return c.div === div; }); }).slice(0, 14);
    return '<p class="cb-klein" role="status">' + (q ? l.length ? '' : 'Niets gevonden. Typ een deel van een clubnaam, of de letter van een poule.' : veel ? 'Dit zijn de poules met clubs uit jouw divisie. Zoek om een andere poule te zien.' : '') + '</p><div class="cl-poules">' + l.map(function(g){ return poule(m, g, tot); }).join('') + '</div>';
  }
  /* ---------- jouw weg: een tak met een knop per wedstrijd. Een bloem die open is, heb je gezien ---------- */
  function uitslag(w){ var a = w.a && w.a.jij ? 0 : 1; return w.s ? w.s[a] + '-' + w.s[1 - a] : ''; }
  /* mijn schema, als het niets verklapt: tijdens een poulewedstrijd die je nog niet zag, weet je niet of je in goud of zilver zit */
  function mijnSchema(m){ return (m.mijn === 'goud' || m.mijn === 'zilver') && !(m.on && m.on.poule) ? m[m.mijn] : null; }
  function weg(m){
    var s = mijnSchema(m), uit = [], v = '', kst = m.stappen.filter(function(q){ return q[1] === 'k'; }), fin = m.finale, nu = false, klaar = false;
    function voeg(x){ if (!x.nu && !nu && x.soort !== 'open' && x.t) x.nu = 1; if (x.nu) nu = true; uit.push(x); }
    var ps = m.stappen.filter(function(q){ return q[1] === 'p'; });
    if (m.poule) ps.forEach(function(q, i){
      var w = m.poule.wed.filter(function(y){ return mijn(y) && y.ronde === i + 1; })[0], x = { d: q[0], r: 'Poule, ronde ' + (i + 1), soort: 'dicht', extra: s ? 1 : 0 };
      if (!w) x.vrij = 'Je hebt deze dag vrij'; else { x.t = ander(w); x.w = w; if (w.reg){ x.soort = 'open'; x.u = uitslag(w); } else if (w.s) if (m.D && w.dag >= m.D) x.soort = 'klaar'; else { x.soort = 'open'; x.u = uitslag(w); } }
      if (x.vrij && q[2]) x.soort = 'open'; voeg(x);
    });
    if (s){
      var R0 = s.rondes.length, eruit = false, stop = false;
      s.rondes.map(function(r){ return { naam: r.naam, t: r.t, wed: r.wed }; }).concat(s.nog.map(function(n){ return { naam: n.naam, t: n.t, wed: [] }; })).forEach(function(r, i, alle){
        var w = r.wed.filter(mijn)[0], eind = i === alle.length - 1, x = { d: r.t, r: hl(r.naam), soort: 'dicht', eind: eind };
        if (eind && s.troost && mijn(s.troost) && !stop){ x.r = 'Om de derde plek'; w = s.troost; x.d = s.troostT; eruit = false; }
        if (eruit || (!w && i < R0 && !stop)){ x.soort = 'weg'; if (eind) x.vrij = s.soort === 'zilver' ? uur(r.t) : 'live in de klas'; uit.push(x); return; }
        if (stop || !w){ voeg(x); return; }
        if (w.vrij){ x.vrij = 'Je slaat deze ronde over'; x.soort = r.t <= K.nu() || i < R0 - 1 ? 'open' : 'dicht'; }
        else { x.t = ander(w); x.w = w; if (w.walk){ x.soort = 'open'; x.vrij = 'Door zonder te spelen'; x.t = null; } else if (w.s) if (m.D && w.dag >= m.D){ x.soort = 'klaar'; stop = true; } else { x.soort = 'open'; x.u = uitslag(w); x.p = w.p; if (w.door && !w[w.door].jij && w !== s.troost && alle.length - i > 1){ eruit = true; x.laatst = 1; } } }
        voeg(x);
      });
    } else if (m.mijn !== '') kst.forEach(function(q, i){ voeg({ d: q[0], r: i ? hl(C.bekerRonde(Math.pow(2, kst.length - i + 1), i)) : 'Eerste ronde', soort: 'dicht', extra: 1 }); }), voeg({ d: fin, r: 'Finale', soort: 'dicht', extra: 1, eind: 1 });
    if (!uit.length) return '';
    var Z = s && s.soort === 'zilver', inP = !s;
    return '<ol style="--n:' + uit.length + '">' + uit.map(function(x, i){
      var bl = x.soort === 'weg' ? (x.eind ? icoon(34) : D().bloem(30, 'weg')) : D().bloem(x.soort === 'open' && !x.vrij ? 40 : 34, x.vrij ? 'blad' : x.soort === 'open' ? 'open' : x.soort === 'klaar' ? 'knop' : 'dicht', Z && !/^Poule/.test(x.r) ? 'zilver' : '');
      return '<li class="' + x.soort + (x.nu ? ' nu' : '') + (x.laatst ? ' laatst' : '') + (x.eind ? ' ll-laatste' : '') + (x.extra ? ' extra' : '') + '"><span class="ll-bol">' + bl + '</span><span class="ll-wat"><small>' + kd(x.d) + '</small><b>' + x.r + '</b>' + (x.vrij ? '<span class="ll-teg"><i>' + x.vrij + '</i></span>' : x.t ? '<span class="ll-teg">' + kaal(x.t, 22) + '<i>' + esc(x.t.naam) + '</i></span>' : '') + (x.u ? '<strong>' + x.u + (x.p ? '<small>na strafschoppen</small>' : '') + '</strong>' : x.soort === 'klaar' ? '<strong class="ll-kijk">klaar om te kijken</strong>' : '') + '</span></li>'; }).join('') +
      '</ol><button type="button" class="ll-meer" data-lentemeer="' + (inP ? 1 : 0) + '" aria-expanded="false">' + (inP ? 'Toon ook de knock-out' : 'Toon ook je poulewedstrijden') + '</button>';
  }
  /* wat er in de kop staat: { hand, kop, zin } */
  function vertel(w){ if (!w.s) return 'De andere club is gestopt.'; var a = w.a && w.a.jij ? 'a' : 'b', t = esc(ander(w).naam), won = w.door ? w.door === a : null, s = uitslag(w), c = s.split('-'); if (won == null) won = +c[0] > +c[1] ? true : +c[0] < +c[1] ? false : null; return won == null ? 'Het werd ' + s + ' tegen ' + t + '.' : w.p ? (won ? 'Je wint na strafschoppen van ' : 'Je verliest na strafschoppen van ') + t + '.' : won ? 'Je wint met ' + s + ' van ' + t + '.' : t + ' wint met ' + c[1] + '-' + c[0] + '.'; }
  function kopVan(m, q, tot){
    var NR = ['eerste', 'tweede', 'derde', 'vierde'], DOOR = ' De nummers 1 en 2 gaan door naar de Lentebeker, de nummers 3 en 4 naar de Zilveren Lentebeker.', nm = q.soort ? 'de ' + NAAM[q.soort] : '', o = { hand: 'jouw weg naar de finale', zilver: q.soort === 'zilver' && q.st !== 'kijk' };
    if (q.st === 'kijk'){ var f = m.on.rondeNaam === 'finale'; o.zilver = m.on.lente === 'z'; o.hand = f ? 'de grote dag' : o.hand; o.kop = (f ? 'De finale tegen ' : 'Je wedstrijd tegen ') + esc(m.on.tegen) + ' staat klaar.'; o.zin = f ? 'Kijk hem terug wanneer je wilt. Tot die tijd zie je hier niets van de uitslag.' : 'Kijk hem eerst terug. Daarna ' + (m.on.poule ? 'gaat de stand van je poule open.' : 'zie je hoe het verdergaat.'); return o; }
    if (q.st === 'poule' || q.st === 'wacht' && m.mijn === 'poule'){ var st = standVan(m.poule, tot), p = st.map(function(r){ return !!r.c.jij; }).indexOf(true) + 1; o.kop = st.gespeeld ? 'Je staat ' + (p === 1 ? 'bovenaan' : p + 'e') + ' in poule ' + esc(m.poule.naam) + '.' : 'Jij zit in poule ' + esc(m.poule.naam) + '.'; o.zin = (q.w ? 'Je ' + (st.gespeeld ? 'volgende' : 'eerste') + ' wedstrijd is ' + dl(q.t) + ' om ' + uur(q.t) + ' tegen ' + esc(ander(q.w).naam) + '.' : 'Je poulewedstrijden zijn gespeeld.') + DOOR; return o; }
    var s = m[m.mijn];
    if (q.st === 'uit' || q.st === 'prijs' && q.plek > 1){ o.hand = 'goed gespeeld'; o.kop = q.st === 'uit' ? 'Jouw toernooi zit erop.' : 'Je wordt ' + NR[q.plek - 1] + ' in ' + nm + '.'; o.zin = vertel(q.w) + (q.st === 'uit' ? ' Je kwam tot de ' + esc(q.ronde) + ' van ' + nm + '.' : q.plek < 4 ? ' Er staat een prijs in je kast.' : ' Je hoorde bij de laatste vier.'); return o; }
    if (q.st === 'prijs'){ o.hand = 'de grote dag'; o.kop = 'Jij wint ' + nm + '!'; o.zin = vertel(q.w) + ' De beker staat in je prijzenkast.'; return o; }
    if (s && s.rondes.length === 1){ var stp = m.poule && standVan(m.poule, 9), pl = stp ? stp.map(function(r){ return !!r.c.jij; }).indexOf(true) : -1; o.kop = pl === 0 ? 'Je wint poule ' + esc(m.poule.naam) + ' en gaat door naar ' + nm + '.' : 'Je speelt verder om ' + nm + '.'; o.zin = (pl > 0 ? 'Je bent ' + NR[pl] + ' geworden in poule ' + esc(m.poule.naam) + '. ' : '') + regel(m); return o; }
    o.kop = q.st === 'speelt' ? (q.ronde === 'troostfinale' ? 'Je speelt om de derde plek.' : 'Je staat in de ' + esc(q.ronde) + '.') : q.st === 'niet' || q.st === 'later' ? 'De Lentebeker is ' + (m.klaar ? 'afgelopen.' : 'bezig.') : 'Je bent een ronde verder.';
    var L = s ? s.rondes.reduce(function(a, r){ return a.concat(r.wed.filter(mijn)); }, []).filter(function(w){ return w.s; }).pop() : null; o.zin = (L && L !== q.w ? vertel(L) + ' ' : '') + regel(m); if (q.st === 'niet') o.hand = m.klaar ? 'kijk terug' : 'kijk mee'; return o;
  }

  /* ---------- het schema: het deel waar een club in zit, drie rondes en de finale. Zoek een club om zijn weg te zien ---------- */
  function clubsIn(s){ var u = []; s.rondes[0].wed.forEach(function(w){ [w.a, w.b].forEach(function(c){ if (c) u.push(c); }); }); return u; }
  /* de eerste ronde die nog dicht is (of het aantal rondes) */
  function dichtVanaf(m, s){ for (var i = 0; i < s.rondes.length; i++){ var dag = (s.rondes[i].wed.filter(function(w){ return w.dag; })[0] || {}).dag || ''; if (dicht(m, dag, s.rondes[i].wed.length === 1 && s.soort === 'goud')) return i; } return s.rondes.length; }
  function boom(m, s){
    var RR = s.rondes.length + s.nog.length, dv = dichtVanaf(m, s), zicht = Math.min(dv, s.rondes.length - 1), lijst = clubsIn(s), wie = lijst.filter(function(c){ return volgt ? c.naam === volgt : c.jij; })[0] || lijst.filter(function(c){ return c.jij; })[0] || lijst[0], k = 0, p = 0, i, q;
    for (i = 0; i <= zicht; i++) s.rondes[i].wed.forEach(function(w, j){ if (w.a === wie || w.b === wie){ k = i; p = j; } });
    /* de ronde van nu in de tweede kolom, zodat je ook ziet waar de clubs vandaan komen */
    var nk = Math.min(3, RR - 1), van = klem(Math.min(zicht, k + 1) - 1, 0, RR - 1 - nk), pos = function(j){ return j >= k ? p >> (j - k) : p << (k - j); }, laatst = van + nk - 1, ql = nk ? pos(laatst) : 0, rn = function(j){ return j < s.rondes.length ? s.rondes[j] : s.nog[j - s.rondes.length]; }, kol = '';
    /* wie deze ronde al zeker is: wie de ronde ervoor oversloeg */
    function vast(j, n){ var v = j && j - 1 <= dv && s.rondes[j - 1], c = function(i){ var x = v && v.wed[i]; return x && x.vrij ? x.a : null; }; return { a: c(2 * n), b: c(2 * n + 1) }; }
    function w(j, n){ var r = s.rondes[j], x = r && r.wed[n], open = x && j <= dv; return duel(open ? x : vast(j, n), { dicht: j === dv, fin: j === dv && RR - 1 === j && s.soort === 'goud' && !m.on }); }
    for (i = van; i <= laatst; i++){ var a = 1 << (laatst - i), b0 = ql * a, u = ''; for (q = 0; q < a; q++) u += '<div class="ll-tak">' + w(i, b0 + q) + '</div>'; kol += '<div class="ll-kolom a' + a + '"><h3>' + esc(hl(rn(i).naam)) + '<small>' + kd(rn(i).t) + '</small></h3><div>' + u + '</div></div>'; }
    var fin = laatst + 1 === RR - 1, ft = rn(RR - 1).t, tr = fin && s.troost && !s.troost.vrij && dv >= s.rondes.length - 1 && s.rondes.length === RR;
    return { wie: wie, html: '<div class="ll-boom" style="--k:' + nk + '">' + kol + '<div class="ll-kolom ll-eindkol' + (fin ? ' fin' : '') + '"><h3>' + (fin ? 'Finale' : 'Daarna') + '<small>' + (fin ? kd(ft) + ', ' + uur(ft) : 'tot en met de finale, ' + kd(ft)) + '</small></h3><div><img alt="" src="' + foto(s.soort) + '">' + (fin ? w(RR - 1, 0) : '') + '</div></div></div>' +
      (tr ? '<div class="ll-troost" style="--k:' + nk + '"><h3>Om de derde plek<small>' + kd(s.troostT) + ', ' + uur(s.troostT) + '</small></h3>' + duel(s.troost, { dicht: dicht(m, s.troost.dag), t: s.troostT }) + '</div>' : '') };
  }
  /* alle wedstrijden per ronde, de ronde van nu eerst */
  function rondeLijst(m, s){
    var dv = dichtVanaf(m, s), blok = [];
    s.rondes.forEach(function(r, i){ if (i > dv) return; var ws = r.wed.filter(function(w){ return !w.vrij; }), vr = r.wed.filter(function(w){ return w.vrij && w.a; });
      blok.push('<h3>' + esc(hl(r.naam)) + ' <small>' + dl(r.t) + ', ' + uur(r.t) + '</small></h3><div class="ll-duels drie">' + ws.map(function(w){ return duel(w, { dicht: i === dv, fin: i === dv && r.wed.length === 1 && s.soort === 'goud' && !m.on }); }).join('') + '</div>' + (vr.length ? '<p class="cb-klein">Slaan deze ronde over: ' + vr.map(function(w){ return esc(w.a.naam); }).join(', ') + '.</p>' : '')); });
    return '<details class="ll-alle"><summary>Alle wedstrijden per ronde</summary>' + blok.reverse().join('') + '</details>';
  }
  function schema(m){
    var s0 = mijnSchema(m), s = m[kiesS] || (volgt && [m.goud, m.zilver].filter(function(q){ return clubsIn(q).some(function(c){ return c.naam === volgt; }); })[0]) || s0 || m.goud, b = boom(m, s), eigen = b.wie && b.wie.jij, dv = dichtVanaf(m, s), eruit = eigen && ik(m).st === 'uit';
    return '<div class="ll-skop"><h2 tabindex="-1">Het schema</h2><div class="ll-keus" role="group" aria-label="Kies een beker"><button type="button" data-lentetab="goud" aria-pressed="' + (s === m.goud) + '"><i class="ll-pl g"></i>Lentebeker</button><button type="button" data-lentetab="zilver" aria-pressed="' + (s === m.zilver) + '"><i class="ll-pl z"></i>Zilveren Lentebeker</button></div></div>' +
      '<div class="ll-zoekrij"><label class="cl-zoek"><span>Zoek een club om zijn weg te volgen</span><input id="clZoekS" type="search" list="clClubs" autocomplete="off" value="' + esc(zoekS) + '"></label><datalist id="clClubs">' + clubsIn(m.goud).concat(clubsIn(m.zilver)).map(function(c){ return '<option value="' + esc(c.naam) + '">'; }).join('') + '</datalist>' + (!eigen && s0 ? '<button type="button" class="cb-knop cb-rand cb-smal" data-lentevolg="ik">Terug naar jouw club</button>' : '') + '</div>' +
      '<p id="clZoekUit" role="status">' + (eigen ? (eruit ? 'Dit is het deel van het schema waar jij in zat.' : 'Dit is jouw deel van het schema.') : b.wie ? 'Dit is het deel van het schema met <b>' + esc(b.wie.naam) + '</b>.' : '') + (dv < s.rondes.length && m.on ? ' De volgende ronde zie je als je je wedstrijd hebt bekeken.' : '') + '</p>' + b.html + rondeLijst(m, s);
  }
  /* uitgeschakeld: wat je nog kunt volgen */
  function volg(m, q){
    var s = m[q.soort], w = q.w, c = w.door && w[w.door], i = s.rondes.map(function(r){ return r.wed.indexOf(w) >= 0; }).indexOf(true), v = s.rondes[i + 1], n = v && v.wed.filter(function(y){ return y.a === c || y.b === c; })[0], ft = s.soort === 'zilver' ? m.finale - 6e5 : m.finale; if (!c) return ''; var nz = n && n.door && !dicht(m, n.dag, s.soort === 'goud' && v.wed.length === 1);
    /* na de finale staat onderaan hoe het verdergaat (regels): hier dan alleen de club die van jou won */
    var in_ = (n && !n.vrij ? '<div><small>' + kd(v.t) + ', ' + uur(v.t) + '</small><b>' + esc(hl(v.naam)) + '</b>' + duel(n, { dicht: dicht(m, n.dag, s.soort === 'goud' && v.wed.length === 1), fin: s.soort === 'goud' && v.wed.length === 1 }) + '<p>' + esc(c.naam) + ' won van jou. ' + (nz ? n[n.door] === c ? 'Daarna wonnen ze weer.' : 'Een ronde later verloren zij ook.' : 'Hoe ver komen ze?') + '</p></div>' : '') +
      (m.klaar ? '' : '<div><small>' + kd(ft) + ', ' + uur(ft) + '</small><b>' + (s.soort === 'zilver' ? 'Finale van de Zilveren Lentebeker' : 'De finale, live in de klas') + '</b><div class="ll-fin"><img alt="" src="' + foto(s.soort, 1) + '"><p>' + (s.soort === 'zilver' ? 'Om ' + uur(m.finale) + ' is de finale van de Lentebeker. Daarna is de huldiging van alle winnaars.' : 'Daarna is de huldiging van de winnaars.') + '</p></div></div><div><small>' + K.tijdTekst((K.liga && K.liga.volgende) || C.volgendeWedstrijd(K.nu())) + '</small><b>' + ((K.liga || {}).ronde ? 'De competitie gaat verder' : 'Het nieuwe seizoen begint') + '</b><p>' + ((K.liga || {}).open ? 'Je kunt nu al spelers kopen op de transfermarkt en je opstelling klaarzetten.' : 'Je kunt je opstelling vast klaarzetten.') + '</p></div>');
    return in_ && '<section class="ll-vak"><h2>Kijk verder mee</h2><div class="ll-volg">' + in_ + '</div></section>';
  }
  function hulde(m){ return !!(m.x.hulde && !m.finDicht && !m.on); }
  function beker(){
    var l = K.liga || {}; if (!l.lente) return vooraf();
    var m = maak(l.lente), tot = pouleRonde(m), q = ik(m), ko = tot > 8 && m.goud, o = kopVan(m, q, tot), knop = '', n = ongezien().length, c = q.st === 'uit' && q.w.door && q.w[q.w.door];
    if (q.st === 'kijk') knop = wit('data-kijk="' + esc(K.wedSleutel ? K.wedSleutel(m.on) : kijk(m.on)) + '"', ic('speel', 20, 'ic-effen') + (m.on.rondeNaam === 'finale' ? 'Bekijk de finale' : 'Bekijk de wedstrijd')) + lijn('data-lentetoon', n > 1 ? 'Toon al mijn uitslagen' : 'Toon de uitslag');
    else if (m.klaar){ if (!(q.st === 'prijs' && q.soort === 'goud' && q.plek < 3)) o.zin += ' ' + winnaars(m); knop = (hulde(m) ? wit('data-lentehulde', 'Bekijk de huldiging') : '') + (m.fin ? (hulde(m) ? lijn : wit)('data-kijk="' + esc(m.fin) + '"', 'Bekijk de finale') : '') + (m.finDicht ? lijn('data-toon="' + esc(m.fin) + '"', 'Toon de uitslag') : ''); }
    else if (!m.stappen[0][2]) knop = wit('data-lenteloting', 'Bekijk de loting');
    else if (c) knop = wit('data-lentevolg="' + m.clubs.indexOf(c) + '"', kaal(c, 24) + 'Volg ' + esc(c.naam)) + lijn('data-naar="huis"', 'Oefenwedstrijd spelen');
    var P = '<section class="ll-vak"><h2>' + (m.poule ? 'De andere poules' : 'De poules') + '</h2>' + (m.vspOpen && m.mijn ? '<p>Kies wie eerste en tweede wordt. Je mag ' + R.lenteVsp + ' poules voorspellen. Per goede poule krijg je ' + R.kerstPoule + ' munten. Het kan tot ' + dl(m.vspTot) + ' om ' + uur(m.vspTot) + '. <b id="clVspTel">' + aantalVsp(m) + ' van ' + R.lenteVsp + ' ingevuld</b></p>' : '') + (m.groepen.length > 12 ? '<label class="cl-zoek"><span>Zoek een club of poule</span><input id="clZoek" type="search" value="' + esc(zoek) + '"></label>' : '') + '<div id="clPoules">' + poules(m, tot) + '</div></section>';
    return omslag(held(Object.assign(o, { knop: knop, weg: weg(m) })) + '<div class="ll-lijf">' + (q.st === 'uit' ? volg(m, q) : '') + (ko ? '<section class="ll-vak ll-schema" id="clSchema">' + schema(m) + '</section>' : '') +
      (ko ? '<details class="ll-vak"><summary>Zo gingen de poules</summary>' + (m.poule ? eigenPoule(m, tot) : '') + P + '</details>' : (m.poule ? eigenPoule(m, tot) : '') + naPoules(m.finale) + P) + regels(m.klaar && !m.on) + hoe() +
      '<div class="cl-rijen"><button type="button" class="cb-link" data-lenteloting>Bekijk de loting</button><a class="cb-link" href="clubbaas.html?bord=1&amp;loting=1" target="_blank" rel="noopener">Loting op het digibord</a></div></div>', o.zilver);
  }

  /* ---------- de agenda: jouw wedstrijden, in de vorm van bekerRijen (clubbaas-later.js) ---------- */
  function rijen(l){
    if (!l || !l.lente) return []; var m = maak(l.lente), uit = [], q = ik(m), kl = '#EA9836';
    function zet(w, ronde, t, s){ var a = w.a && w.a.jij; uit.push(Object.assign({ soort: 'Lentebeker', kleur: kl, ronde: ronde, t: w.s || w.door ? 0 : t, tegen: w.b ? ander(w) : null, vrij: !w.b, thuis: !!a, s: w.s ? (a ? w.s : [w.s[1], w.s[0]]) : null, door: s && w.door ? w.door === (a ? 'a' : 'b') : null, kijk: w.s && w.dag ? kijk(w) : '', walk: !!w.walk }, w.vrij && t > K.nu() ? { t: t } : {})); }
    if (m.poule) m.poule.wed.filter(mijn).forEach(function(w){ zet(w, 'poule ' + m.poule.naam + ', ronde ' + w.ronde, w.t, 0); });
    /* alleen goud en zilver: m.poule is je eigen poule, geen schema */
    var s = m.mijn === 'goud' || m.mijn === 'zilver' ? m[m.mijn] : null, v = m.mijn === 'zilver' ? 'zilver, ' : ''; if (!s) return uit;
    /* zag je een wedstrijd nog niet, dan staan de rondes erna er niet: die verklappen of je won, en of je in goud of zilver speelt */
    var stop = !!(m.on && m.on.poule);
    s.rondes.forEach(function(r){ if (stop) return; r.wed.filter(mijn).forEach(function(w){ zet(w, v + r.naam, r.t, 1); if (m.D && w.dag && w.dag >= m.D) stop = true; }); });
    if (!stop && s.troost && s.troost.b && mijn(s.troost)) zet(s.troost, v + 'troostfinale', s.troostT, 1);
    if (q.st === 'speelt' && q.ronde !== 'troostfinale' || q.st === 'vrij') s.nog.forEach(function(n){ uit.push({ soort: 'Lentebeker', kleur: kl, ronde: v + n.naam, t: n.t, open: 'als je doorgaat' }); });
    return uit;
  }

  /* ---------- de shows: de loting, de intro en de huldiging ---------- */
  var DEEL = { beker: 'CBLENTEBEKER', intro: 'CBLENTEINTRO', loting: 'CBLENTELOTING', hulde: 'CBLENTEHULDE' }, BESTAND = { hulde: 'huldiging' }, wacht = {}, grootCss = false;
  function haal(n, f){
    if (window[DEEL[n]]) return f(); if (wacht[n]){ wacht[n].push(f); return; } wacht[n] = [f]; var el = document.createElement('script'); el.async = false;   /* op volgorde: de huldiging heeft de beker nodig */
    el.onload = el.onerror = function(){ var w = wacht[n]; wacht[n] = null; if (!window[DEEL[n]]) el.remove(); w.forEach(function(g){ g(); }); }; el.src = 'clubbaas-lente-' + (BESTAND[n] || n) + '.js'; document.head.appendChild(el);
  }
  function met(l, f){
    function af(){ if (--nog) return; f(!!window.CBLENTEDECOR && l.every(function(n){ return !!window[DEEL[n]]; })); } var nog = l.length + 1;
    if (grootCss) af(); else { var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'clubbaas-lente-groot.css'; css.onload = function(){ grootCss = true; af(); }; css.onerror = function(){ css.remove(); af(); }; document.head.appendChild(css); }
    l.forEach(function(n){ haal(n, af); });
  }
  function mis(){ if (K.melding) K.melding('Dat laden lukte niet. Probeer het straks nog eens.'); }
  function loting(x){
    var G = x.groepen.length, lot = [], p, i, g, st = x.stappen[0][0], c = x.clubs.map(function(q){ return q.rang ? Object.assign({}, q, { div: q.rang[0], plek: q.rang[1], p: q.rang[2] }) : q; });
    for (p = 0; p < 4; p++) for (i = 0; i < G; i++){ g = x.groepen[p % 2 ? G - 1 - i : i]; if (g.ids[p] != null) lot.push({ pot: p + 1, groep: g.naam, club: c[g.ids[p]] }); }
    return { v: 'lente-' + x.id, bal: 'cb-lotbal-' + x.t, begin: (C.dagVan(st) === C.dagVan(K.nu() + 864e5) ? 'Morgen' : hl(dl(st))) + ' om ' + uur(st) + ' begint de Lentebeker', groepen: x.groepen.map(function(q){ return { naam: q.naam, tabel: q.ids.map(function(n){ return { club: c[n] }; }) }; }), loting: lot };
  }
  /* o.over: het aftelscherm op het digibord, dan volgt de overgang. o.klaar: na de overgang. o.bewaar: onthoud hoe ver de loting is, en ga daar verder */
  function startLoting(x, o){ o = o || {}; met(['loting'], function(ok){ if (!ok){ mis(); if (o.klaar) o.klaar(); return; } if (o.over) CBLENTELOTING.over(o.over, loting(x), o.klaar || function(){}, o); else { CBLENTELOTING.start(loting(x), { bewaar: o.bewaar }); if (o.klaar) o.klaar(); } }); }
  function startHulde(x, s){
    if (!x || !x.hulde) return; s = s || {}; var n = x.clubs.length, t = s.volgende || 0, morgen = t && C.dagVan(t) === C.dagVan(K.nu() + 864e5), nieuw = t && !s.ronde && s.seizoen > 1;
    var o = { plekken: [0, 1, 2].map(function(i){ return x.hulde.goud[i] || null; }).concat([x.hulde.zilver[0] || null]), begin: n + ' clubs begonnen op ' + dl(x.stappen[0][0]) + '. Dit zijn de winnaars van de Lentebeker en de Zilveren Lentebeker.',
      slot: nieuw ? { hand: morgen ? 'morgen begint' : 'straks begint', kop: 'seizoen ' + s.seizoen, zin: 'Speelronde 1 is ' + dl(t) + ' om ' + uur(t) + '.' } : { hand: 'dit was de', kop: 'Lentebeker', zin: t ? 'De competitie gaat verder op ' + dl(t) + ' om ' + uur(t) + '.' : '' } };
    met(['beker', 'intro', 'hulde'], function(ok){ if (!ok) return mis(); var nog = 2, af = function(){ if (--nog) return; CBLENTEHULDE.start(o); }; K.metIntro(af); K.met3d(af, af); });
  }
  /* de poules: de lentesfeer zonder beker. De knock-out en de finales: de camera draait ook om de beker. Alleen de gouden finale heeft de lange intro */
  function metIntro(w, f){
    var ko = w.lente === 'g' || w.lente === 'z', soort = !ko ? '' : w.lente === 'z' ? 'zilver' : 'goud';
    met(ko ? ['beker', 'intro'] : ['intro'], function(ok){ f(ok ? { kleed: CBLENTEINTRO.kleed(soort), kort: !(w.lente === 'g' && w.rondeNaam === 'finale'), soort: soort } : null); });
  }

  /* ---------- bedienen ---------- */
  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target; if (!t || !t.closest) return;
    if (t.closest('[data-lentetoon]')){ ongezien().forEach(function(n){ K.markeer(n.dag + '|' + n.div + '|' + n.m); }); K.naar(K.scherm, 'stil'); }
    else if (t.closest('[data-naarlente]')){ K.bekerSoort = 'lente'; K.naar('beker', 'ronde'); }
    else if (t.closest('[data-lenteloting]') && K.liga && K.liga.lente) startLoting(K.liga.lente);
    else if (t.closest('[data-lentehulde]') && K.liga && K.liga.lente) startHulde(K.liga.lente, K.liga);
    else if (t.closest('[data-lentetab]')){ kiesS = t.closest('[data-lentetab]').getAttribute('data-lentetab'); volgt = ''; zoekS = ''; tekenSchema('[data-lentetab=' + kiesS + ']'); }
    else if (t.closest('[data-lentevolg]')){ var vn = t.closest('[data-lentevolg]').getAttribute('data-lentevolg'); kiesS = ''; zoekS = ''; volgt = vn === 'ik' ? '' : (K.liga.lente.clubs[+vn] || {}).naam || ''; tekenSchema(); var sk = K.$('clSchema'), hs = sk && sk.querySelector('h2'); if (hs){ sk.scrollIntoView({ behavior: D().rustig && D().rustig() ? 'auto' : 'smooth', block: 'start' }); hs.focus({ preventScroll: true }); } }
    else if (t.closest('[data-lentemeer]')){ var mk = t.closest('[data-lentemeer]'), ol = mk.parentNode.querySelector('ol'), open = ol.classList.toggle('alles'); mk.setAttribute('aria-expanded', open); mk.textContent = open ? 'Toon minder' : +mk.getAttribute('data-lentemeer') ? 'Toon ook de knock-out' : 'Toon ook je poulewedstrijden'; }
  });
  function tekenSchema(focus){ var el = K.$('clSchema'); if (!el || !K.liga || !K.liga.lente) return; el.innerHTML = schema(maak(K.liga.lente)); var f = focus && el.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
  /* zoeken in het schema: zodra er precies een club overblijft (of de naam helemaal klopt), schuift het schema naar die club */
  document.addEventListener('input', function(e){
    if (!e.target || e.target.id !== 'clZoekS' || !K.liga || !K.liga.lente) return; zoekS = e.target.value; var q = zoekS.trim().toLowerCase(), m = maak(K.liga.lente), l = q ? clubsIn(m.goud).concat(clubsIn(m.zilver)).filter(function(c){ return c.naam.toLowerCase().indexOf(q) >= 0; }) : [], goed = l.filter(function(c){ return c.naam.toLowerCase() === q; })[0] || (l.length === 1 ? l[0] : null), u = K.$('clZoekUit');
    if (goed && goed.naam !== volgt){ volgt = goed.naam; kiesS = ''; tekenSchema('#clZoekS'); var iv = K.$('clZoekS'); if (iv) try { iv.setSelectionRange(iv.value.length, iv.value.length); } catch (x){} } else if (q && !goed && u) u.textContent = l.length ? l.length + ' clubs met deze letters. Typ nog iets meer.' : 'Geen club gevonden met die naam.';
  });
  document.addEventListener('input', function(e){ if (!e.target || e.target.id !== 'clZoek' || !K.liga || !K.liga.lente) return; zoek = e.target.value; var m = maak(K.liga.lente), v = K.$('clPoules'); if (v) v.innerHTML = poules(m, pouleRonde(m)); });
  document.addEventListener('change', function(e){
    var s = e.target.closest && e.target.closest('select[data-lvsp]'); if (!s) return;
    var vak = s.closest('.cb-pl-vsp'), ss = vak.querySelectorAll('select'), st = vak.querySelector('small'), a = ss[0].value, b = ss[1].value, x = K.liga && K.liga.lente, n = s.getAttribute('data-lvsp');
    if (a === '' || b === ''){ st.textContent = 'kies ook de andere'; return; } if (a === b){ st.textContent = 'kies twee verschillende clubs'; return; }
    st.textContent = 'bezig...';
    K.api('/lentevoorspel', { g: n, a: +a, b: +b }).then(function(j){
      if (!j || !j.ok){ st.textContent = (j && j.fout) || 'dat lukte niet'; return; } st.textContent = 'bewaard'; if (!x) return;
      x.groepen.forEach(function(g){ if (g.naam === n) g.vsp = [+a, +b]; }); var tel = x.groepen.filter(function(g){ return g.vsp; }).length, el = K.$('clVspTel'); if (el) el.textContent = tel + ' van ' + R.lenteVsp + ' ingevuld';
      if (tel >= R.lenteVsp) document.querySelectorAll('select[data-lvsp]').forEach(function(q){ var g = x.groepen.filter(function(y){ return y.naam === q.getAttribute('data-lvsp'); })[0]; if (g && !g.vsp){ var v = q.closest('.cb-pl-vsp'); if (v) v.remove(); } });
    });
  });
  window.CBLENTE = { maak: maak, ik: ik, regel: regel, kaart: kaart, beker: beker, rijen: rijen, loting: loting, foto: foto, icoon: icoon, met: met, startLoting: startLoting, startHulde: startHulde, metIntro: metIntro };
})();
