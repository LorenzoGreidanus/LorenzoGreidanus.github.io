/* ============================================================================
   CLUBBAAS: de pagina van de voetbalmanager (clubbaas.html).
   Alles wat telt (munten, training, antwoorden, transfers, de wedstrijden) doet
   de server (server/clubbaas.js); deze pagina laat het zien en stuurt keuzes door.
   De regels, het shirt en het logo staan in clubbaas-data.js.

   Schermen (tabbladen): clubhuis, vragen, opstelling, wedstrijd, stand, transfers, club.
   Lokaal testen zonder Microsoft: clubbaas.html?test=naam (de server staat dat
   alleen op localhost toe).
   ============================================================================ */
(function(){
  'use strict';
  var C = window.CLUBBAAS, R = C.REGELS;
  /* een oud clubbaas-data.js uit de cache kent het updateschema nog niet: dan staat alles uit, tot de volgende keer laden */
  if (!C.updateAan){ C.UPDATES = []; C.zetUpdates = function(){}; C.updateT = function(){ return Infinity; }; C.updateAan = function(){ return false; }; R.weetNietMax = R.weetNietMax || 3; }
  if (!C.hypeAan){ C.HYPE = []; C.hypeT = function(){ return Infinity; }; C.hypeAan = function(){ return false; }; C.zetSeizoenNu = function(){}; }
  /* hetzelfde voor de regels van motorversie 11 */
  if (!C.motorNu){ C.motorNu = function(){ return 10; }; C.moePerMinuut = function(){ return false; }; C.planTekst = function(p){ return p[2]; }; }
  if (!C.tipNu){ C.tipNu = function(){ return null; }; C.doelStapTekst = function(s, n){ return n + ' ' + (s === 'goed' ? 'goede antwoorden' : s); }; C.boekJaren = function(){ return []; }; }
  if (!C.wedMoe) C.wedMoe = function(t){ return Math.round(R.moe[t.druk] * C.TKM.moeTempo[t.tempo] * (t.linie === 'hoog' ? 1.05 : 1)); };
  if (!C.deelAan) C.deelAan = function(){ return true; };
  if (!C.atelierOpen) C.atelierOpen = function(){ return false; };
  if (!C.maxDivisie) C.maxDivisie = function(){ return R.maxDivisie || 16; };
  if (!C.vakNaam) C.vakNaam = function(s){ return s ? s + 'vakantie' : 'vakantie'; };
  if (!C.zetVanaf) C.zetVanaf = function(){};
  if (!C.clubLogo) C.clubLogo = function(x, maat, o){ return C.logoSvg.call(C, x.logo, x.k1, x.k2, maat, (o && o.label) || '', x.vorm, x.letters); };
  var q = new URLSearchParams(location.search), TEST = /^[a-z0-9]{1,20}$/.test(q.get('test') || '') ? q.get('test') : '';
  var $ = function(id){ return document.getElementById(id); };
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var eigenT = 0;
  function api(pad, body){
    var u = '/api/clubbaas' + pad;
    if (TEST) u += (u.indexOf('?') >= 0 ? '&' : '?') + 'test=' + TEST;
    var o = body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' };
    /* wat je zelf net deed, hoeft de directe lijn je niet te melden (zie lijnOpen) */
    var stil = pad === '/hier' || pad === '/gebruikt';
    if (body && !stil) eigenT = Date.now();
    if (body && !stil && club){ var fd = /^\/([a-z-]{2,18})$/.exec(pad); if (fd) gebruikt('doe:' + fd[1]); }
    var dr = stil ? null : drukAan(body);
    return fetch(u, o).then(function(r){ if (body && !stil) eigenT = Date.now(); return r.json().catch(function(){ return {}; }).then(function(j){ j = j || {}; j._status = r.status;
      /* (2.2) sliep de server net, dan weet hij even niet dat 2.2 open is en stuurt hij het overzicht Wat kan ik al? niet mee: hou dan het vorige */
      if (j.club && !j.club.kent && club && club.kent) j.club.kent = club.kent;
      return j; }); })
      .catch(function(){ return { _status: 0, fout: 'geen verbinding met de server' }; })
      .then(function(j){ drukUit(dr); return j; });
  }
  /* (v743) Laden zichtbaar. Klik je op een knop en duurt het antwoord langer dan een kwart seconde, dan draait er een
     rondje in die knop en loopt er een streep bovenaan. Alleen na een klik: het verversen op de achtergrond blijft stil. */
  var klikT = 0, klikEl = null, streepTel = 0;
  document.addEventListener('click', function(e){ klikT = Date.now(); klikEl = e.target && e.target.closest ? e.target.closest('button,.cb-knop') : null; }, true);
  function streep(d){
    streepTel = Math.max(0, streepTel + d);
    var el = document.getElementById('cbStreep');
    if (streepTel && !el){ el = document.createElement('div'); el.id = 'cbStreep'; el.className = 'cb-streep'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Bezig'); document.body.appendChild(el); }
    else if (!streepTel && el) el.remove();
  }
  function drukAan(body){
    var sinds = Date.now() - klikT; if (sinds > 1500) return null;
    var o = { el: body && sinds < 300 ? klikEl : null, aan: false };
    o.t = setTimeout(function(){ o.aan = true; streep(1); if (o.el && o.el.isConnected){ o.el.classList.add('cb-druk'); o.el.setAttribute('aria-busy', 'true'); } }, 250);
    return o;
  }
  function drukUit(o){
    if (!o) return; clearTimeout(o.t);
    if (o.el){ o.el.classList.remove('cb-druk'); o.el.removeAttribute('aria-busy'); }
    if (o.aan) streep(-1);
  }
  /* het geraamte van een scherm dat nog laadt */
  function skelet(soort){
    var regel = '<div class="cb-sk-regel"><i class="bol"></i><i class="lang"></i><i style="width:54px"></i></div>', regels = function(n){ var u = ''; for (var i = 0; i < n; i++) u += regel; return u; };
    var kaart = function(n){ return '<div class="cb-kaart"><i class="kop"></i>' + regels(n) + '</div>'; }, blok = '<div class="cb-kaart"><i class="vlak"></i><i class="kop"></i><i style="width:90%"></i><i style="width:72%"></i></div>';
    var in1 = soort === 'wedstrijd' ? '<i class="veld"></i>' + kaart(3) : soort === 'krant' ? '<div class="cb-kaart"><i class="vlak" style="height:180px"></i><i class="kop"></i><i style="width:88%"></i></div><div class="cb-sk-rij">' + blok + blok + blok + '</div>'
      : soort === 'rijen' ? regels(5) : soort === 'twee' ? '<div class="cb-sk-rij" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">' + kaart(5) + kaart(5) + '</div>' : kaart(7);
    return '<div class="cb-sk" role="status" aria-label="Bezig met laden">' + in1 + '</div>';
  }
  /* het late bestand of de krant is er nog niet: laat in een leeg scherm alvast het geraamte zien */
  function eerstSkelet(id, soort){ var el = $(id); if (el && !el.firstChild) el.innerHTML = skelet(soort); }
  function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e){ return null; } }
  function duur(ms){
    ms = Math.max(0, ms); var s = Math.ceil(ms / 1000), d = Math.floor(s / 86400), u = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    if (d) return d + ' d' + (u ? ' ' + u + ' u' : '');
    if (u) return u + ' u' + (m ? ' ' + m + ' min' : '');
    if (m >= 10 || (m && !r)) return m + ' min';
    return m ? m + ' min ' + r + ' s' : r + ' s';
  }
  function munt(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  /* (r1) een duur voluit voor op een knop: 4 uur, 2 dagen */
  function duurWoord(ms){ return duur(ms).replace(/(\d+) d(?= |$)/g, function(x, n){ return n + (n === '1' ? ' dag' : ' dagen'); }).replace(/(\d+) u(?= |$)/g, '$1 uur').replace(/(\d+) s(?= |$)/g, '$1 sec'); }
  /* (r1) een koop- of bouwknop: wat je doet, en klein eronder wat het kost */
  function knopRegels(wat, onder){ return '<span>' + wat + '</span><small>' + onder + '</small>'; }
  var MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var MAANDKORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  function tijdTekst(t){ var d = new Date(t); return ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()] + ' om ' + d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0'); }
  /* (2.0) een melding tegelijk, elk minstens 2,5 seconde; de laatste blijft zes seconden staan */
  function melding(t){
    var m = $('cbMelding'), rij = melding.rij = melding.rij || [];
    if (!t){ rij.length = 0; clearTimeout(melding.k); melding.k = 0; m.hidden = true; return; }
    if (melding.k && !m.hidden && Date.now() - melding.t < 2500){ if (m.textContent !== t && rij.indexOf(t) < 0) rij.push(t); clearTimeout(melding.k); melding.k = setTimeout(volgende, 2500 - (Date.now() - melding.t)); return; }
    toon(t);
    function toon(x){ m.textContent = x; m.hidden = false; melding.t = Date.now(); clearTimeout(melding.k); melding.k = setTimeout(volgende, rij.length ? 2500 : 6000); }
    function volgende(){ if (rij.length) toon(rij.shift()); else { m.hidden = true; melding.k = 0; } }
  }

  var club = null, liga = null, scherm = 'huis', klokVerschil = 0;
  function nu(){ return Date.now() + klokVerschil; }
  /* wat de liga meegeeft voor de spelregels: extra speeldagen en wat beheer aan het updateschema veranderde */
  /* de Lentebeker: zolang je een wedstrijd nog niet zag, verklapt je volgende tegenstander dat je won. Dan staat de competitie er */
  /* ook de nieuwe ster en titel van de winnaar wachten tot je de finale zag: in jouw stand, in een divisie waar je meekijkt en bij de andere bekers */
  function lenteSter(){
    var x = liga && liga.lente, w = x && x.klaar && x.eind && x.eind.goud && x.clubs[x.eind.goud[0]], f = w && lenteFin(); if (!w) return;
    function op(c){
      if (!c || typeof c !== 'object') return; if (Array.isArray(c)) return c.forEach(op);
      if (c.naam && (c.ster || c.sterVol)){
        if (c.sterVol){ c.ster = c.sterVol[0]; c.titels = c.sterVol[1]; c.sterVol = null; } var l = f && c.naam === w.naam && c.ster.l, i = l ? l.map(function(t){ return /^Lentebeker/.test(t); }).lastIndexOf(true) : -1;
        if (i >= 0){ c.sterVol = [c.ster, c.titels]; c.ster = Object.assign({}, c.ster, { l: l.filter(function(t, j){ return j !== i; }) }); if (c.titels) c.titels--; }
      } else Object.keys(c).forEach(function(k){ op(c[k]); });
    }
    op([liga.clubs, liga.beker, liga.kerst, liga.supercup, liga.playoff]); Object.keys(kijkData || {}).forEach(function(d){ op((kijkData[d] || {}).clubs); });
  }
  /* het pouleschema staat sinds de loting vast: een poulewedstrijd verklapt niets, ook niet als je de vorige nog niet zag */
  function lentePoule(t){ return !!t && /^poule /.test(t.rondeNaam || ''); }
  function lenteTegen(){ lentePrijs(); lenteSter(); if (!liga) return; if (liga.tegen && /Lentebeker$/.test(liga.tegen.beker || '')) liga.lenteT = liga.tegen; if (liga.lenteT) liga.tegen = lenteDicht() && !lentePoule(liga.lenteT) ? liga.tegenComp || null : liga.lenteT; }
  /* de wedstrijd die je nog niet zag, als je volgende tegenstander in de Lentebeker daardoor dicht blijft */
  function lenteBlind(){ return liga && liga.lente && !liga.lente.klaar && !lentePoule(liga.lenteT) && lenteDicht() || null; }
  /* de kaart met je volgende wedstrijd, als je nog in het toernooi zit maar je tegenstander er niet staat: { kop, t, zin, span, na } of niets.
     Anders telt de klok af naar de competitie, dagen nadat je weer speelt */
  function lenteTussen(){
    var x = liga && liga.lente; if (!x || x.klaar) return null;
    if (lenteBlind()) return { kop: 'Volgende wedstrijd', zin: 'Bekijk eerst je wedstrijd in de Lentebeker. Daarna zie je hier wanneer je weer speelt.' };
    if (liga.tegen && liga.tegen.beker) return null;
    if (x.mijn === 'later' || x.mijn === 'poule') return { kop: 'Lentebeker, knock-out', t: x.koStart, span: 'tot de knock-out begint', zin: x.mijn === 'later' ? 'Je speelt mee in de Zilveren Lentebeker. Na de poules weet je tegen wie.' : 'Je poulewedstrijden zijn gespeeld. Na de poules weet je tegen wie je verder speelt.' };
    var s = x.mijn && x[x.mijn], n = s && s.nog[0], w = n && s.rondes[s.rondes.length - 1].wed.filter(function(q){ return [q[0], q[1]].some(function(i){ return x.clubs[i] && x.clubs[i].jij; }); })[0];
    return w && w[7] === 1 ? { kop: (x.mijn === 'zilver' ? 'Zilveren Lentebeker, ' : 'Lentebeker, ') + n.naam, t: n.t, span: 'tot de aftrap', zin: 'Je tegenstander is nog niet bekend.', na: 1 } : null;
  }
  /* wat er na deze Lentebekerwedstrijd komt: je volgende poulewedstrijd, de knock-out, of dat hangt van de uitslag af. null: de competitie */
  function lenteDaarna(tg){
    var x = liga && liga.lente, r = tg.rondeNaam || ''; if (!x || !/Lentebeker$/.test(tg.beker || '') || r === 'finale' || r === 'troostfinale') return null; if (!lentePoule(tg)) return 'hangt af van je uitslag';
    var g = x.groepen.filter(function(q){ return q.mijn; })[0], ik = function(i){ return !!(x.clubs[i] && x.clubs[i].jij); }, w = ((g && g.wed) || []).filter(function(q){ return q[6] > tg.tijd && (ik(q[1]) || ik(q[2])); })[0];
    return w ? dagKort(w[6]) + ', ' + (ik(w[1]) ? 'thuis tegen ' : 'uit bij ') + esc(x.clubs[ik(w[1]) ? w[2] : w[1]].naam) : 'de knock-out, vanaf ' + dagKort(x.koStart);
  }
  /* won je een beker met een wedstrijd die je nog niet zag, dan staan de prijs, de ster en de prestatie er nog niet: die verklappen de uitslag */
  function lentePrijs(){
    if (!club) return; if (club.lenteAf){ club.bekers = club.lenteAf[0]; club.prestaties = club.lenteAf[1]; club.lenteAf = null; }
    var d = lenteDicht(), b = club.bekers || [], weg = d ? b.filter(function(x){ return /^lente/.test(x.soort || '') && (!x.wed || x.wed.dag >= d.dag) && nu() - x.t < 5 * 864e5; }) : []; if (!weg.length) return;
    club.lenteAf = [club.bekers, club.prestaties]; club.bekers = b.filter(function(x){ return weg.indexOf(x) < 0; });
    if (weg.some(function(x){ return !x.plek; }) && club.prestaties && club.prestaties.beker >= d.t - 6e4){ club.prestaties = Object.assign({}, club.prestaties); delete club.prestaties.beker; }
  }
  /* al je gespeelde wedstrijden in de Lentebeker, uit het schema. In het nieuws staan maar zes berichten: daar valt een wedstrijd uit terwijl je hem nog niet zag */
  function lenteMijn(){
    var x = liga && liga.lente, uit = [], ik = function(i){ return !!(x.clubs[i] && x.clubs[i].jij); }; if (!x) return uit;
    function zet(a, b, s, dag, m, t, o){ if (s && dag && (ik(a) || ik(b))) uit.push(Object.assign({ s: 'beker', dag: dag, div: 0, m: m, t: t, thuis: ik(a), tegen: (x.clubs[ik(a) ? b : a] || {}).naam || '' }, o)); }
    x.groepen.forEach(function(g){ if (g.mijn) g.wed.forEach(function(w){ zet(w[1], w[2], w[3], w[4], w[5], w[6], { lente: 'p', poule: true, rondeNaam: 'poule ' + g.naam + ', ronde ' + w[0] }); }); });
    ['goud', 'zilver'].forEach(function(k){
      var q = x[k], l = k.charAt(0), tr = q && q.troost; if (!q) return;
      q.rondes.forEach(function(r){ r.wed.forEach(function(w){ zet(w[0], w[1], w[2], w[5], w[6], r.t, { lente: l, rondeNaam: r.naam }); }); });
      if (tr) zet(tr[0], tr[1], tr[2], tr[5], tr[6], q.troostT, { lente: l, rondeNaam: 'troostfinale', troost: true });
    });
    return uit;
  }
  /* wat je daarvan nog niet zag, de oudste eerst */
  function lenteOngezien(){
    var l = ((club && club.nieuws) || []).filter(function(n){ return n.lente && ongezien(n); }), er = l.map(wedSleutel);
    return l.concat(lenteMijn().filter(function(n){ return ongezien(n) && er.indexOf(wedSleutel(n)) < 0; })).sort(function(a, b){ return String(a.dag) < String(b.dag) ? -1 : 1; });
  }
  function lenteDicht(){ return lenteOngezien()[0]; }
  /* de finale van de Lentebeker (dag|0|m) zolang je hem nog niet zag, hooguit vijf dagen. zonderLente(l) haalt de winnaar uit een lijst met kort nieuws of
     krantenartikelen: het nieuws wordt een neutrale regel, het verslag van de finale komt terug als je hebt gekeken */
  function lenteFin(){
    var x = liga && liga.lente, r = x && x.goud && x.goud.rondes, w = r && r.length && r[r.length - 1].wed; if (!x || !x.klaar || nu() - x.klaar >= 5 * 864e5 || !w || w.length !== 1 || !w[0][5]) return '';
    var sl = w[0][5] + '|0|' + w[0][6]; return gezien(sl) ? '' : sl;
  }
  function zonderLente(l){
    var f = lenteFin(); if (!f || !l) return l || []; f = f.split('|')[0];
    return l.filter(function(a){ return a.dag !== f; }).map(function(a){ return a.s === 'beker' && / wint de Lentebeker!$/.test(a.tekst || '') ? Object.assign({}, a, { tekst: 'De finale van de Lentebeker is gespeeld. Kijk hem terug bij Competitie, onder Beker.' }) : a; });
  }
  function zetLiga(){ lenteTegen(); C.zetExtra(liga && liga.extra); C.zetVanaf(liga && liga.vanaf); if (liga && liga.updates) C.zetUpdates(liga.updates); C.zetSeizoenNu(liga && liga.seizoen); }
  function kan(id){ return C.updateAan(id, nu()); }
  /* (2.2) een eigen icoon uit clubbaas-iconen.js. Is 2.2 nog dicht of is de set er niet, dan precies het oude teken. oud: het teken of de tekening van nu,
     naam: het icoon ('' is: zoek het bij het teken), maat: 16, 20, 24 of 32, o: { label, klasse }. De uitkomst is svg: niet door esc() halen */
  function ic(oud, naam, maat, o){ return C.icoon && kan('2.2') ? C.icoon(naam || oud, maat || 20, o) : oud; }
  /* (2.2) grotere letters: een schakelaar voor vragen, antwoorden, uitleg, krant en vensters, bewaard op het apparaat. De klassen staan op html,
     zodat ze ook in een dialoog werken. cb-lees22: leestekst minstens 14 en labels minstens 12 punten, voor iedereen. Wie in de krant al
     grotere letters koos, houdt die */
  function lettersGroot(){ var g = ls('cb-letters'); return (g == null ? ls('cb-krant-groot') : g) === '1'; }
  function zetLetters(){
    var h = document.documentElement, aan = kan('2.2') && !bordModus, groot = aan && lettersGroot();
    h.classList.toggle('cb-lees22', aan); h.classList.toggle('cb-ruim', groot);
    document.querySelectorAll('[data-letters]').forEach(function(b){ b.setAttribute(b.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', groot); });
  }
  document.addEventListener('click', function(e){
    if (!e.target.closest || !e.target.closest('[data-letters]')) return;
    ls('cb-letters', lettersGroot() ? '0' : '1'); zetLetters(); if (club) gebruikt(lettersGroot() ? 'letters:groot' : 'letters:gewoon');
  });
  var VAKKEN = [['reken', 'Rekenen'], ['ned', 'Nederlands'], ['eng', 'Engels'], ['wis', 'Wiskunde'], ['ges', 'Geschiedenis'], ['aard', 'Aardrijkskunde'], ['bio', 'Biologie'], ['burg', 'Mens en maatschappij'], ['eco', 'Economie'], ['topo', 'Topografie']];
  var NIVEAUS = [[1, 'vmbo-bb'], [2, 'vmbo-kgt'], [3, 'havo'], [4, 'vwo']];
  /* de echte positie van een speler: kort (LA) en voluit (linksachter) */
  function rol(s){ return C.rolVan(s); }
  /* een speler is keeper, verdediger, middenvelder of aanvaller (zijn linie) */
  var LINIE = { KEE: 'keeper', VER: 'verdediger', MID: 'middenvelder', AAN: 'aanvaller' }, LINIEVOLG = { KEE: 0, VER: 1, MID: 2, AAN: 3 };
  function linie(s){ return (C.ROLLEN[rol(s)] || [0, s.pos || 'MID'])[1]; }
  function rolTag(s){ var l = linie(s); return '<abbr title="' + LINIE[l] + '">' + l + '</abbr>'; }
  function volg(s){ return LINIEVOLG[linie(s)]; }
  /* gele kaarten van dit seizoen en een schorsing, als kaartjes */
  /* wie niet kan spelen: geschorst of nog geblesseerd */
  function weg(s){ return !!(s && (s.geschorst || (s.blessure || 0) > nu() || (s.academie || 0) > nu())); }
  function redenUit(s){ return s.geschorst ? 'geschorst' : (s.academie || 0) > nu() ? 'op de academie' : 'geblesseerd'; }
  /* hoe lang iemand niet kan spelen (v747): hoeveel competitiewedstrijden hij mist en tot wanneer. Bekers tellen niet mee. */
  function mistTot(tot){ var x = (liga && liga.volgende) || C.volgendeWedstrijd(nu()), n = 0; for (var i = 0; i < 30 && x < tot; i++){ n++; x = C.volgendeWedstrijd(x + 60000); } return n; }
  function nogDagen(tot){ var d = Math.max(1, Math.ceil((tot - nu()) / 86400000)); return d === 1 ? 'nog 1 dag' : 'nog ' + d + ' dagen'; }
  function wedN(n){ return n === 1 ? '1 wedstrijd' : n + ' wedstrijden'; }
  /* de bekerwedstrijd die voor de volgende competitieronde komt, als iemand dan nog geblesseerd is */
  function mistBeker(tot){ var tg = liga && liga.tegen; return tg && tg.beker && !tg.vrij && !lenteFit() && tg.tijd > nu() && tg.tijd < tot ? tg : null; }
  function redenLang(s){
    if (s.geschorst){ var g = Math.max(1, +s.geschorst || 1), v = (liga && liga.volgende) || C.volgendeWedstrijd(nu()); return 'geschorst voor ' + (g === 1 ? 'de volgende competitiewedstrijd (' + dagKort(v) + ')' : 'de volgende ' + g + ' competitiewedstrijden'); }
    if ((s.academie || 0) > nu()) return 'op de academie tot ' + dagKort(s.academie) + ' (' + nogDagen(s.academie) + ')';
    var m = mistTot(s.blessure || 0), bk = mistBeker(s.blessure || 0);
    if (bk) return 'geblesseerd tot ' + dagKort(s.blessure) + ' (' + nogDagen(s.blessure) + ', mist de ' + (/play/i.test(bk.beker) ? 'play-offwedstrijd' : 'bekerwedstrijd') + ' van ' + dagKort(bk.tijd) + (m ? ' en ' + (m === 1 ? '1 competitiewedstrijd' : m + ' competitiewedstrijden') : '') + ')';
    return 'geblesseerd tot ' + dagKort(s.blessure) + ' (' + nogDagen(s.blessure) + (m ? ', mist ' + wedN(m) : ', op tijd terug voor de volgende wedstrijd') + ')';
  }
  /* (v808) op een smal scherm is er op het veld geen plaats voor het woord onder de naam: dan staat er een rood rondje bij het gezichtje */
  function wegTeken(s){
    if (!weg(s)) return '';
    var r = redenUit(s), t = r === 'geschorst' ? ['<u></u>', 'geschorst'] : r === 'geblesseerd' ? ['+', 'blessure'] : ['A', 'academie'];
    return '<i class="cb-plekweg" aria-hidden="true">' + ic(t[0], t[1], 16, { klasse: 'ic-effen' }) + '</i>';
  }
  /* een duidelijk label in de rij van een speler: waarom hij er niet bij is en hoe lang nog */
  function uitRegel(s){
    if (!weg(s)) return '';
    /* een strookje: teken, wat er is en wanneer hij terug is, en rechts groot hoe lang nog */
    function strook(soort, teken, kop, onder, getal, eenheid){
      return '<span class="cb-uit ' + soort + '" title="' + esc(kop + ': ' + onder + ', nog ' + getal + ' ' + eenheid) + '"><i class="cb-uit-ico" aria-hidden="true">' + teken + '</i><span class="cb-uit-wat"><b>' + kop + '</b><small>' + onder + '</small></span><em><b>' + getal + '</b>' + eenheid + '</em></span>';
    }
    function dgn(t){ return Math.max(1, Math.ceil((t - nu()) / 86400000)); }
    if (s.geschorst){ var g = Math.max(1, +s.geschorst || 1), v = (liga && liga.volgende) || C.volgendeWedstrijd(nu()); return strook('rood', ic('<u></u>', 'geschorst', 20), 'Geschorst', g === 1 ? 'mist ' + dagKort(v) : 'mist de volgende ' + g, g, g === 1 ? 'wedstrijd' : 'wedstrijden'); }
    if ((s.academie || 0) > nu()) return strook('acad', ic('A', 'academie', 20), 'Academie', 'tot ' + dagKort(s.academie), dgn(s.academie), dgn(s.academie) === 1 ? 'dag' : 'dagen');
    var m = mistTot(s.blessure || 0) + (mistBeker(s.blessure || 0) ? 1 : 0), d = dgn(s.blessure);
    return strook('bles', ic('+', 'blessure', 20), 'Geblesseerd', 'tot ' + dagKort(s.blessure) + (m ? ' \u00b7 mist ' + wedN(m) : ''), d, d === 1 ? 'dag' : 'dagen');
  }
  function kaartjes(s){
    var lg = s.legende ? ' <i class="cb-legendeteken" title="Legende">' + ic('&#9733;', 'ster', 16, { label: 'Legende' }) + '</i>' : '';
    if ((s.blessure || 0) > nu()) lg += ' <i class="cb-blessure" title="Geblesseerd tot ' + dagKort(s.blessure) + '">' + ic('+', 'blessure', 16, { label: 'Geblesseerd' }) + '</i>';
    if ((s.academie || 0) > nu()) lg += ' <i class="cb-academieteken" title="Op de academie tot ' + dagKort(s.academie) + '">' + ic('A', 'academie', 16, { label: 'Op de academie' }) + '</i>';
    if (s.geschorst) return lg + ' <i class="cb-kaartje rood" title="Geschorst: speelt de volgende competitiewedstrijd niet">' + ic('', 'geschorst', 16, { label: 'Geschorst' }) + '</i>';
    var g = ''; for (var i = 0; i < (s.geel || 0); i++) g += '<i class="cb-kaartje" title="' + s.geel + ' gele kaart' + (s.geel > 1 ? 'en' : '') + ' dit seizoen; bij ' + R.geelSchorsing + ' ben je een wedstrijd geschorst"></i>';
    return lg + (g ? ' ' + g : '');
  }
  /* de legende van vandaag: een kaart met wie het is, wat hij kost en hoe lang hij nog te koop is */
  function legendeKaart(groot){
    var l = liga && liga.legende;
    if (!l || l.geen) return '';
    var eind = (function(){ var d = new Date(nu()); d.setHours(24, 0, 0, 0); return d.getTime(); })();
    var mijn = club.spelers.some(function(s){ return s.naam === l.naam; }), te = club.munten < l.prijs, vol = club.spelers.length >= R.selectieMax(club.complex);
    var knop = l.verkocht ? '<p class="cb-klein" style="margin:0">' + (mijn ? 'Jij hebt ' + esc(l.naam) + ' gekocht!' : esc(l.naam) + ' is vandaag al gekocht door ' + esc(l.verkocht) + '.') + ' Morgen komt er een nieuwe legende.</p>' :
      vol && liga.open ? '<button type="button" class="cb-knop cb-oker" data-naarverkoop="1">Eerst een speler verkopen</button>' :
      '<button type="button" class="cb-knop cb-oker" data-legende="' + esc(l.id) + '"' + (te || vol ? ' disabled' : '') + '>' + (vol ? 'Selectie vol' : te ? 'Nog ' + munt(l.prijs - club.munten) + ' munten nodig' : 'Kopen · ' + munt(l.prijs)) + '</button>';
    return '<div class="cb-kaart cb-legende' + (groot ? ' groot' : '') + '"><div class="cb-rij"><h3><i class="cb-legendeteken">' + ic('&#9733;', 'ster', 24) + '</i> Legende van vandaag</h3>' + (l.verkocht ? '' : '<span class="cb-klein">nog <b data-eind="' + eind + '">' + duur(eind - nu()) + '</b></span>') + '</div>' +
      '<div class="cb-legende-wie">' + gezicht(l.naam, groot ? 54 : 40, l.pos) + '<div><b>' + esc(l.naam) + '</b><span class="cb-klein">' + LINIE[l.pos] + ' · kwaliteit ' + l.kw + '</span></div></div>' +
      (groot ? '<p class="cb-klein" style="margin:0">Elke dag is een andere legende een dag lang te koop, voor de hele liga, ook buiten de transferperiode. Wie hem het eerst koopt, heeft hem.</p>' : '') + knop +
      (vol && !l.verkocht ? '<p class="cb-klein" style="margin:0">Je selectie is vol. ' + (liga.open ? 'Verkoop een speler, dan kun je hem kopen.' : 'Verkopen kan weer als de transfermarkt open is. Een groter trainingscomplex geeft meer plekken.') + '</p>' : '') + '</div>';
  }
  /* (v719) Pupil van de week: een groot talent waar divisie 1 t/m 3 een week lang geheim op biedt. Je ziet alleen je eigen bod
     en hoeveel clubs boden; vrijdag om 12.00 valt de hamer. */
  function pupilKaart(groot){
    var p = liga && liga.pupil;
    if (!p) return '';
    var w = Math.round(100 * p.kw / Math.max(1, p.pot)), kanDiv = club.div >= 1 && club.div <= p.divMax;
    var vol = club.spelers.length + Object.keys(club.biedt || {}).length + Object.keys(club.vsGeld || {}).length >= R.selectieMax(club.complex);
    var wie = '<div class="cb-legende-wie">' + gezicht(p.naam, groot ? 54 : 40, p.pos) + '<div><b>' + esc(p.naam) + ' <i class="cb-talent">talent</i></b><span class="cb-klein">' + LINIE[p.pos] + ' · nu ' + p.kw + ', kan <strong class="cb-talgroei">' + p.pot + '</strong> worden</span>' +
      '<span class="cb-talbalk" role="img" aria-label="' + p.kw + ' van de ' + p.pot + '"><i style="width:' + w + '%"></i></span></div></div>';
    var onder;
    if (p.klaar) onder = p.winnaar ? '<p class="cb-pupil-uit">' + (p.winnaar.jij ? '<b>Jij hebt hem!</b> ' + esc(p.naam) + ' komt voor ' + munt(p.winnaar.bedrag) + ' munten naar je club.' : esc(p.winnaar.club) + ' (' + esc(divNaamKort(p.winnaar.div)) + ') won met ' + munt(p.winnaar.bedrag) + ' munten.' + (p.mijn ? ' Jouw ' + munt(p.mijn) + ' munten zijn terug.' : '')) + '</p>' : '<p class="cb-klein" style="margin:0">Niemand bood deze week.</p>';
    else if (p.mijn) onder = '<p class="cb-pupil-uit">Jouw geheime bod: <b>' + munt(p.mijn) + ' munten</b>. Vrijdag om 12.00 hoor je of je hem hebt. Verlies je, dan krijg je je munten terug.</p>';
    else if (!kanDiv) onder = '<p class="cb-klein" style="margin:0">Alleen clubs uit divisie 1 tot en met ' + p.divMax + ' kunnen bieden.</p>';
    else if (vol) onder = '<p class="cb-klein" style="margin:0">Je selectie is vol. Verkoop eerst een speler of bouw je trainingscomplex uit, dan kun je bieden.</p>';
    else onder = '<form class="cb-pupil-bod" data-pupilbod="1"><label class="cb-klein" for="cbPupilBod">Jouw geheime bod (minstens ' + munt(p.start) + ')</label><div><input id="cbPupilBod" type="number" inputmode="numeric" min="' + p.start + '" max="' + club.munten + '" step="10" value="' + Math.min(club.munten, p.start) + '" required><button type="submit" class="cb-knop cb-blauw"' + (club.munten < p.start ? ' disabled' : '') + '>' + (club.munten < p.start ? 'Nog ' + munt(p.start - club.munten) + ' munten nodig' : 'Bod doen') + '</button></div></form>';
    return '<div class="cb-kaart cb-pupil' + (groot ? ' groot' : '') + '"><div class="cb-rij"><h3>Pupil van de week</h3>' + (p.klaar ? '<span class="cb-klein">hamer gevallen</span>' : '<span class="cb-klein">nog <b data-eind="' + p.eind + '">' + duur(p.eind - nu()) + '</b></span>') + '</div>' + wie +
      (p.klaar ? '' : '<p class="cb-klein" style="margin:0">' + (p.n ? p.n + (p.n === 1 ? ' club heeft' : ' clubs hebben') + ' geboden.' : 'Nog niemand heeft geboden.') + (groot ? ' Elke club uit divisie 1 tot en met ' + p.divMax + ' biedt één keer, en niemand ziet wat de anderen bieden. Vrijdag om 12.00 wint het hoogste bod.' : '') + '</p>') + onder + '</div>';
  }
  /* (v722) Topper van de week: per divisie een topspeler met geheim bod, tot vrijdag 15.00 */
  function topperKaart(groot){
    var p = liga && liga.topper;
    if (!p) return '';
    var vol = club.spelers.length + Object.keys(club.biedt || {}).length + Object.keys(club.vsGeld || {}).length >= R.selectieMax(club.complex);
    var wie = '<div class="cb-legende-wie">' + gezicht(p.naam, groot ? 54 : 40, p.pos) + '<div><b>' + esc(p.naam) + '</b><span class="cb-klein">' + LINIE[p.pos] + ' · kwaliteit <strong class="cb-talgroei">' + p.kw + '</strong> · waarde ' + munt(p.waarde) + '</span></div></div>';
    var onder;
    if (p.klaar) onder = p.winnaar ? '<p class="cb-pupil-uit">' + (p.winnaar.jij ? '<b>Jij hebt hem!</b> ' + esc(p.naam) + ' komt voor ' + munt(p.winnaar.bedrag) + ' munten naar je club.' : esc(p.winnaar.club) + ' won met ' + munt(p.winnaar.bedrag) + ' munten.' + (p.mijn ? ' Jouw ' + munt(p.mijn) + ' munten zijn terug.' : '')) + '</p>' : '<p class="cb-klein" style="margin:0">Niemand bood deze week.</p>';
    else if (p.mijn) onder = '<p class="cb-pupil-uit">Jouw geheime bod: <b>' + munt(p.mijn) + ' munten</b>. Vrijdag om 15.00 hoor je of je hem hebt. Verlies je, dan krijg je je munten terug.</p>';
    else if (vol) onder = '<p class="cb-klein" style="margin:0">Je selectie is vol. Verkoop eerst een speler of bouw je trainingscomplex uit, dan kun je bieden.</p>';
    else onder = '<form class="cb-pupil-bod" data-topperbod="1"><label class="cb-klein" for="cbTopperBod">Jouw geheime bod (minstens ' + munt(p.start) + ')</label><div><input id="cbTopperBod" type="number" inputmode="numeric" min="' + p.start + '" max="' + club.munten + '" step="10" value="' + Math.min(club.munten, p.start) + '" required><button type="submit" class="cb-knop cb-blauw"' + (club.munten < p.start ? ' disabled' : '') + '>' + (club.munten < p.start ? 'Nog ' + munt(p.start - club.munten) + ' munten nodig' : 'Bod doen') + '</button></div></form>';
    return '<div class="cb-kaart cb-pupil cb-topper' + (groot ? ' groot' : '') + '"><div class="cb-rij"><h3>Topper van de week</h3>' + (p.klaar ? '<span class="cb-klein">hamer gevallen</span>' : '<span class="cb-klein">nog <b data-eind="' + p.eind + '">' + duur(p.eind - nu()) + '</b></span>') + '</div>' + wie +
      (p.klaar ? '' : '<p class="cb-klein" style="margin:0">' + (p.n ? p.n + (p.n === 1 ? ' club heeft' : ' clubs hebben') + ' geboden.' : 'Nog niemand heeft geboden.') + (groot ? ' Elke club in je divisie biedt één keer, en niemand ziet wat de anderen bieden. Vrijdag om 15.00 wint het hoogste bod. Sparen loont dus.' : '') + '</p>') + onder + '</div>';
  }
  document.addEventListener('submit', function(e){
    var f = e.target.closest('[data-topperbod]'); if (!f) return;
    e.preventDefault();
    var b = Math.floor(+f.querySelector('input').value || 0), p = liga && liga.topper;
    if (!p) return;
    if (b < p.start){ melding('Bied minstens ' + munt(p.start) + ' munten.'); return; }
    if (b > club.munten){ melding('Zoveel munten heb je niet.'); return; }
    if (!confirm('Je biedt ' + munt(b) + ' munten op ' + p.naam + '. Je kunt dit bod niet meer veranderen. Verlies je, dan krijg je je munten vrijdag terug. Doorgaan?')) return;
    f.querySelector('button').disabled = true;
    api('/topper-bied', { bedrag: b }).then(function(j){
      if (j.club){ club = j.club; if (j.liga){ liga = j.liga; zetLiga(); } tekenBalk(); naar(scherm, 'stil'); melding('Je geheime bod staat. Vrijdag om 15.00 hoor je of je ' + p.naam + ' hebt.'); }
      else { melding(j.fout || 'Dat lukte niet.'); laad(); }
    });
  });
  function divNaamKort(d){ return C.divNaam ? C.divNaam(d) : 'divisie ' + d; }
  document.addEventListener('submit', function(e){
    var f = e.target.closest('[data-pupilbod]'); if (!f) return;
    e.preventDefault();
    var b = Math.floor(+f.querySelector('input').value || 0), p = liga && liga.pupil;
    if (!p) return;
    if (b < p.start){ melding('Bied minstens ' + munt(p.start) + ' munten.'); return; }
    if (b > club.munten){ melding('Zoveel munten heb je niet.'); return; }
    if (!confirm('Je biedt ' + munt(b) + ' munten op ' + p.naam + '. Je kunt dit bod niet meer veranderen. Verlies je, dan krijg je je munten vrijdag terug. Doorgaan?')) return;
    f.querySelector('button').disabled = true;
    api('/pupil-bied', { bedrag: b }).then(function(j){
      if (j.club){ club = j.club; if (j.liga){ liga = j.liga; zetLiga(); } tekenBalk(); naar(scherm, 'stil'); melding('Je geheime bod staat. Vrijdag om 12.00 hoor je of je ' + p.naam + ' hebt.'); }
      else { melding(j.fout || 'Dat lukte niet.'); laad(); }
    });
  });
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-legende]'); if (!b || b.disabled) return;
    if (!confirm('Wil je deze legende kopen voor ' + munt(liga.legende.prijs) + ' munten?')) return;
    b.disabled = true;
    api('/legende', { id: b.getAttribute('data-legende') }).then(function(j){
      if (j.club){ club = j.club; if (j.liga){ liga = j.liga; zetLiga(); } opst = null; tekenBalk(); naar(scherm, 'stil'); melding(liga.legende.naam + ' speelt nu bij jouw club!'); }
      else { melding(j.fout || 'Dat lukte niet.'); laad(); }
    });
  });
  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  function dagKort(t){ var d = new Date(t); return DAGKORT[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDKORT[d.getMonth()]; }
  function uurTekst(t){ var d = new Date(t); return d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0'); }
  function watTekst(wat){ var m = /^tr\.(\w+)$/.exec(wat); if (m){ var t = C.TRAINING.filter(function(x){ return x.id === m[1]; })[0]; return 'Training ' + (t ? t.naam.toLowerCase() : m[1]); } return wat === 'complex' ? 'Trainingscomplex' : wat === 'stadion' ? 'Stadion' : wat === 'medisch' ? 'Medische staf' : wat === 'academie' ? 'Academie' : wat; }
  /* een gezichtje met de ring van zijn plek; spelers van je eigen club dragen het clubshirt (de keeper het keepersshirt) */
  function eigenKit(naam, pos){
    if (!club || !(club.spelers || []).some(function(s){ return s.naam === naam; })) return null;
    var tn = club.tenues || C.tenues(club);
    var tg = liga && liga.tegen, uit = tg && !tg.vrij && tg.thuis === false;
    return pos === 'KEE' ? tn.keeper : uit ? tn.uit : tn.thuis;
  }
  function gezicht(naam, maat, pos, kit){
    var k = kit === false ? null : kit || eigenKit(naam, pos);
    return '<span class="cb-gz" style="--ring:' + (C.POSKLEUR[pos] || '#83A5F2') + '">' + gzSvg(naam, maat, k) + '</span>'; }
  /* (snel, stap 6) De pagina begint met clubbaas-kern.css: de opmaak van de kop, de tabs, het geraamte en het clubhuis. De volledige clubbaas.css
     komt na het eerste scherm. Alles buiten het clubhuis (andere schermen, vensters, inloggen, een nieuwe club, het digibord) wacht daarop:
     metCss(f). Lukt het laden niet, dan gaat f toch door en probeert het volgende gebruik het opnieuw. */
  var cssKern = $('cbKern'), cssVol = !cssKern, cssWacht = [], cssBezig = false, cssKeer = false;
  function metCss(f){
    if (cssVol) return f();
    cssWacht.push(f); if (cssBezig) return;
    cssBezig = true;
    var el = document.createElement('link'); el.rel = 'stylesheet'; el.href = 'clubbaas.css';
    el.onload = el.onerror = function(e){
      cssBezig = false; if (e.type === 'load') cssVol = true; else { el.remove(); if (window.VANGNET) VANGNET.meld('laden mislukt: clubbaas.css'); }
      var w = cssWacht; cssWacht = []; w.forEach(function(g){ try { g(); } catch (x){ setTimeout(function(){ throw x; }, 0); } });
    };
    cssKern.parentNode.insertBefore(el, cssKern.nextSibling);   /* op de plek waar clubbaas.css altijd stond: zo blijft de volgorde gelijk */
  }
  /* een klik in het clubhuis voordat de volledige opmaak er is: even wachten en dan alsnog doen. Van scherm wisselen regelt naar() zelf */
  if (!cssVol) window.addEventListener('click', function(e){
    var t = e.target; if (cssVol || cssKeer || !t || !t.closest || !t.closest('button, summary, [data-kijk], [data-spkaart], [role="button"]') || t.closest('#themaknop, [data-g], [data-s], [data-naar]')) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var k = t.closest('button'); if (k) k.classList.add('cb-druk');
    metCss(function(){ if (k) k.classList.remove('cb-druk'); if (!t.isConnected) return; cssKeer = true; try { t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } finally { cssKeer = false; } });
  }, true);
  /* (snel, stap 5) Bestanden die het clubhuis niet nodig heeft om te verschijnen. Ze laden na het eerste scherm (zie laad), of meteen als een
     onderdeel ze eerder nodig heeft: metBij(['avatar'], f) roept f als ze binnen zijn. Lukt een bestand niet, dan gaat f door zonder (net als
     vroeger) en probeert een volgend gebruik het na tien tellen opnieuw. */
  var BIJ = { avatar: ['avatar.js', 'AVATAR'], schema: ['schema.js', 'SCHEMA'], rekenmachine: ['rekenmachine.js', 'REKENMACHINE'], topo: ['topo-vraag.js', 'TOPOVRAAG'], geluid: ['geluid.js', 'GELUID'] }, bijWacht = {}, bijMis = {}, gzWacht = [];
  function bijKlaar(l){ return l.every(function(k){ return window[BIJ[k][1]] || Date.now() - (bijMis[k] || 0) < 10000; }); }
  function metBij(l, f){
    var open = l.filter(function(k){ return !bijKlaar([k]); }), n = open.length; if (!n) return f();
    open.forEach(function(k){ bijHaal(k, function(){ if (!--n) f(); }); });
  }
  function bijHaal(k, f){
    if (bijWacht[k]){ bijWacht[k].push(f); return; }
    bijWacht[k] = [f]; var el = document.createElement('script'); el.src = BIJ[k][0]; el.async = false;
    el.onload = el.onerror = function(){
      var w = bijWacht[k]; bijWacht[k] = null;
      if (!window[BIJ[k][1]]){ bijMis[k] = Date.now(); el.remove(); if (window.VANGNET) VANGNET.meld('laden mislukt: ' + BIJ[k][0]); }
      else if (k === 'avatar') gzVul();
      w.forEach(function(g){ try { g(); } catch (e){ setTimeout(function(){ throw e; }, 0); } });
    };
    document.head.appendChild(el);
  }
  /* een gezichtje; is avatar.js er nog niet, dan een lege plek van dezelfde maat die gzVul straks invult */
  function gzSvg(naam, maat, k){
    if (window.AVATAR) return k ? C.gezichtTenue(naam, maat, k) : AVATAR.svg(naam, maat);
    return '<svg class="avatar" width="' + maat + '" height="' + maat + '" aria-hidden="true" data-gzw="' + (gzWacht.push([naam, maat, k]) - 1) + '"></svg>';
  }
  function gzVul(){
    document.querySelectorAll('svg[data-gzw]').forEach(function(el){ var x = gzWacht[+el.getAttribute('data-gzw')]; if (x) el.outerHTML = gzSvg(x[0], x[1], x[2]); });
    gzWacht = [];
  }
  function fitKleur(f){ return f >= 80 ? '#83A5F2' : f >= 60 ? '#EA9836' : '#F26749'; }
  function fitBalk(f){ return '<span class="cb-fit" title="fit ' + f + '%"><i style="width:' + f + '%;background:' + fitKleur(f) + '"></i></span>'; }
  function logo(c, maat, label){ return C.clubLogo(c, maat, { label: label ? esc(label) : '' }); }
  function speler(id){ return club.spelers.filter(function(s){ return s.id === id; })[0] || null; }
  function selectieFit(){ var b = club.basis.map(speler).filter(Boolean); return b.length ? Math.round(b.reduce(function(a, s){ return a + s.fit; }, 0) / b.length) : 100; }

  /* ---------- tabbladen: vijf hoofdplekken; Team, Competitie en Club hebben een tweede rij ---------- */
  /* (r3) Training staat ook onder Team; de trainingskaart in het clubhuis blijft. De krant blijft onder Club. */
  var SCHERMEN = [['huis', 'Clubhuis'], ['vragen', 'Vragen'], ['opstelling', 'Opstelling'], ['transfers', 'Transfers'], ['training', 'Training'], ['stand', 'Stand'], ['wedstrijd', 'Wedstrijd'], ['beker', 'Beker'], ['krant', 'Krant'], ['erelijst', 'Erelijst'], ['club', 'Tenue en logo']];
  var GROEPEN = [['huis', 'Clubhuis', ['huis']], ['vragen', 'Vragen', ['vragen']], ['team', 'Team', ['opstelling', 'transfers', 'training']], ['competitie', 'Competitie', ['stand', 'wedstrijd', 'beker']], ['vereniging', 'Club', ['krant', 'erelijst', 'club']]];
  function groepVan(s){ return GROEPEN.filter(function(g){ return g[2].indexOf(s) >= 0; })[0] || GROEPEN[0]; }
  /* (2.1) het Clubatelier is open en de pagina kent het */
  function atelierKan(){ return C.atelierOpen(nu()) && !!C.tenueX && !!C.EMBLEEM; }
  function schermNaam(s){ if (s === 'training' && kan('2.2')) return 'Bouwen'; if (s === 'wedstrijd' && kan('2.2')) return 'Wedstrijden'; if (s === 'club' && atelierKan()) return 'Clubatelier'; return (SCHERMEN.filter(function(x){ return x[0] === s; })[0] || ['', ''])[1]; }
  /* hoe fit een speler bij de volgende aftrap is (hij herstelt elk uur een beetje) */
  function fitAftrap(s){ var tb = liga && liga.tegen && liga.tegen.beker && liga.tegen.tijd, t = tb || (liga && liga.volgende) || C.volgendeWedstrijd(nu()); return Math.min(100, Math.round((s.fit || 0) + Math.max(0, t - nu()) / 3600000 * R.herstel)); }
  /* is de volgende wedstrijd voor de Lentebeker? Dan is iedereen fit en telt moeheid niet */
  function lenteFit(){ return !!(liga && liga.tegen && /Lentebeker$/.test(liga.tegen.beker || '')); }
  /* (v808) kan hij bij de aftrap van je volgende wedstrijd niet spelen? In de Lentebeker tellen blessures en schorsingen niet mee. */
  function mistAftrap(s){
    if (!weg(s)) return false;
    var tb = liga && liga.tegen && liga.tegen.beker && liga.tegen.tijd, t = tb || (liga && liga.volgende) || C.volgendeWedstrijd(nu());
    if ((s.academie || 0) > t) return true;
    return !lenteFit() && (!!s.geschorst || (s.blessure || 0) > t);
  }
  /* problemen in de basis: geschorst of erg moe bij de aftrap */
  function basisZorgen(){
    var b = (club.basis || []).map(speler).filter(Boolean);
    /* (v718) ook wie op een plek staat waar hij niet past (bijvoorbeeld na een automatische wijziging) */
    var pl = C.plekken(club.formatie), scheef = (club.basis || []).map(function(id, i){ var s = speler(id); return s && pl[i] && C.pasBij(rol(s), pl[i].rol, pl[i].pos) < 0.9 ? { s: s, p: pl[i] } : null; }).filter(Boolean);
    /* wie geblesseerd is maar bij de eerstvolgende wedstrijd (ook een bekerduel) weer kan spelen, is geen zorg: anders staat er in de vakantie een rode taak voor niets */
    var straks = Math.min((liga && liga.volgende) || C.volgendeWedstrijd(nu()), C.volgendeBeker(nu()) || Infinity, C.volgendeKerst(nu()) || Infinity);
    /* in de Lentebeker tellen moeheid, blessures en schorsingen niet mee; wie op de academie zit, speelt niet */
    if (lenteFit()) return { geschorst: b.filter(function(s){ return (s.academie || 0) > liga.tegen.tijd; }), moe: [], scheef: scheef };
    return { geschorst: b.filter(function(s){ return weg(s) && (s.geschorst || (s.academie || 0) > nu() || (s.blessure || 0) > straks); }), moe: b.filter(function(s){ return !weg(s) && fitAftrap(s) < 50; }), scheef: scheef };
  }
  /* ---------- een melding bij een tab: waarom je daar moet kijken (leeg: niets) ---------- */
  function lsGetal(k){ return +(ls(k) || 0); }
  function tabStip(s){
    if (!club || !club.nieuws) return '';
    var l = liga || {};
    if (s === 'vragen') return (club.dag || 0) < R.dagMinimum ? 'munten te halen' : '';
    if (s === 'opstelling'){ var z = basisZorgen(); return z.geschorst.length ? (z.geschorst[0].geschorst ? 'geschorste speler' : 'geblesseerde speler') : z.scheef.length ? 'verkeerde plek' : z.moe.length ? 'moe in de basis' : ''; }
    /* (2.2) een bekerwedstrijd die klaarstaat, hoort bij Beker */
    if (s === 'beker' && kan('2.2') && spoiler('beker')) return 'nieuwe wedstrijd';
    /* (2.2) voorspellen doe je bij Wedstrijden, daarvoor bij Stand */
    var vsp = l.voorspel && l.voorspel.wedstrijden.length && !l.voorspel.wedstrijden.some(function(w){ return w.k; }) ? 'voorspellen' : '';
    if (s === 'wedstrijd') return spoiler('competitie') || (!kan('2.2') && spoiler('beker')) ? 'nieuwe wedstrijd' : kan('2.2') ? vsp : '';
    if (s === 'stand') return kan('2.2') ? '' : vsp;
    if (s === 'krant') return (l.krantT || ((l.krant || [])[0] || {}).t || 0) > lsGetal('cb-krant-t') ? 'nieuwe krant' : '';
    if (s === 'transfers') return l.vs && l.vs.in > 1 ? l.vs.in + ' biedingen' : club.bod || (l.vs && l.vs.in) ? 'bod op je speler' : l.vs && l.vs.tegen ? (l.vs.tegen > 1 ? l.vs.tegen + ' tegenbiedingen' : 'tegenbod') : veilLijst.some(function(v){ return !v.klaar && v.jijBood && !v.jij; }) ? 'overboden' : club.nieuws.some(function(n){ return (n.s === 'overboden' || n.s === 'veiling' || n.s === 'veilvol') && n.t > lsGetal('cb-tr-t'); }) ? 'veilingnieuws' : '';
    if (s === 'beker'){ var b = l.beker; return b && b.ik && b.ik.tegen && b.volgende && b.volgende - nu() < 864e5 && lsGetal('cb-bk-t') < b.volgende - 864e5 ? 'bekerwedstrijd' : ''; }
    return '';
  }
  /* (r2) rood alleen voor echte actie: nieuws en kansen (krant, voorspellen, munten) krijgen een rustig blauw label */
  var TAB_RUSTIG = ['munten te halen', 'nieuwe wedstrijd', 'voorspellen', 'nieuwe krant', 'veilingnieuws'];
  function tabRustig(r){ return TAB_RUSTIG.indexOf(r) >= 0 ? 1 : 0; }
  function tabLabel(redenen){
    if (!redenen.length) return '';
    redenen = redenen.slice().sort(function(a, b){ return tabRustig(a) - tabRustig(b); });
    var rustig = redenen.every(tabRustig);
    return '<i class="cb-tabreden' + (rustig ? ' cb-tabreden-rustig' : '') + '">' + esc(redenen[0]) + (redenen.length > 1 ? ' +' + (redenen.length - 1) : '') + '</i>';
  }
  /* iconen voor de tabbalk onderaan op de telefoon */
  var TABICOON = {
    huis: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z"/>',
    vragen: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
    team: '<path d="M8.5 4 4 6.5l1.6 4 2.2-.9V20h8.4V9.6l2.2.9 1.6-4L15.5 4c-.6 1.6-1.9 2.5-3.5 2.5S9.1 5.6 8.5 4z"/>',
    competitie: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4"/>',
    vereniging: '<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/>'
  };
  function tabs(){
    var g = groepVan(scherm);
    $('cbTabs').innerHTML = GROEPEN.map(function(x){
      var redenen = x[0] === g[0] ? [] : x[2].map(tabStip).filter(Boolean);
      return '<button type="button" role="tab" data-g="' + x[0] + '" aria-selected="' + (x[0] === g[0]) + '">' + (TABICOON[x[0]] ? '<svg class="cb-tabicoon" viewBox="0 0 24 24" aria-hidden="true">' + TABICOON[x[0]] + '</svg>' : '') + '<span class="cb-tabnaam">' + x[1] + '</span>' + tabLabel(redenen) + '</button>';
    }).join('');
    var sub = $('cbSub');
    sub.hidden = g[2].length < 2;
    sub.innerHTML = g[2].length < 2 ? '' : g[2].map(function(s){
      var reden = s === scherm ? '' : tabStip(s);
      return '<button type="button" role="tab" data-s="' + s + '" aria-selected="' + (s === scherm) + '"' + (reden ? ' title="' + esc(schermNaam(s) + ': ' + reden) + '"' : '') + '>' + schermNaam(s) + tabLabel(reden ? [reden] : []) + '</button>';
    }).join('');
    if (rondeNu) rondeNu();   /* de rondleiding loopt: markering terugzetten, of wegzetten op een ander scherm */
  }
  /* (r3) een rij tabs die verder loopt dan het scherm: rechts vervaagt hij, de actieve tab staat in beeld */
  function veegRand(){
    document.querySelectorAll('.cb-binnentabs').forEach(function(r){
      var a = r.querySelector('[aria-selected="true"]');
      if (a && r.scrollWidth > r.clientWidth + 2 && !r.getAttribute('data-veeg')){ r.setAttribute('data-veeg', '1'); var dl = a.offsetLeft - r.offsetLeft, dr = dl + a.offsetWidth; if (dr > r.scrollLeft + r.clientWidth || dl < r.scrollLeft) r.scrollLeft = dl - (r.clientWidth - a.offsetWidth) / 2; }
      r.classList.toggle('cb-veegmeer', r.scrollWidth > r.clientWidth + 2 && r.scrollLeft + r.clientWidth < r.scrollWidth - 4);
      r.classList.toggle('cb-veegterug', r.scrollWidth > r.clientWidth + 2 && r.scrollLeft > 4);
    });
  }
  document.addEventListener('scroll', function(e){ if (e.target && e.target.classList && e.target.classList.contains('cb-binnentabs')) veegRand(); }, true);
  /* (v778) de menubalk krijgt de klasse vast zodra hij bovenaan blijft staan, zodat hij dan als kop vastzit aan de bovenrand */
  (function(){ var tik = false; function kijk(){ tik = false; var nb = document.querySelector('.cb-navbalk'); if (!nb) return; var v = nb.getBoundingClientRect().top <= 12.5 && window.scrollY > 0; if (nb.classList.contains('vast') !== v) nb.classList.toggle('vast', v); }
    window.addEventListener('scroll', function(){ if (!tik){ tik = true; requestAnimationFrame(kijk); } }, { passive: true }); window.addEventListener('resize', kijk); })();
  window.addEventListener('resize', function(){ veegRand(); });
  function tabsInBeeld(sec){
    [$('cbTabs'), $('cbSub')].forEach(function(nav){
      var a = nav.querySelector('[aria-selected="true"]');
      if (a && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += (a.getBoundingClientRect().left - nav.getBoundingClientRect().left) - (nav.clientWidth - a.offsetWidth) / 2;
    });
    var nav = $('cbTabs'), s = $(sec), onder = getComputedStyle(nav).position === 'fixed', nb = nav.closest('.cb-navbalk');
    if (nb && getComputedStyle(nb).position === 'sticky') nav = nb;
    if (s && !onder && s.getBoundingClientRect().top < nav.offsetHeight) window.scrollTo(0, window.scrollY + s.getBoundingClientRect().top - nav.offsetHeight - 10);
  }
  /* (2.0) welke onderdelen gebruikt worden: per dag telt elk onderdeel een keer per club, zonder namen (server: /gebruikt) */
  var gebrNieuw = [], gebrKlok = 0;
  function gebruikt(f){
    var d = C.dagVan(nu()), g = null; try { g = JSON.parse(ls('cb-gebr') || 'null'); } catch (e){}
    if (!g || g.d !== d || g.c !== (club && club.naam)) g = { d: d, c: club && club.naam, f: [] };
    if (g.f.indexOf(f) >= 0) return;
    g.f.push(f); ls('cb-gebr', JSON.stringify(g)); gebrNieuw.push(f);
    clearTimeout(gebrKlok); gebrKlok = setTimeout(function(){ var l = gebrNieuw; gebrNieuw = []; api('/gebruikt', { f: l }); }, 4000);
  }
  function naar(s, extra){
    /* (2.1) het atelier staat nog open: eerst vragen wat er met onbewaard werk moet, daarna pas naar het andere scherm */
    if (window.ATELIER && ATELIER.isOpen() && s !== 'club'){ ATELIER.magWeg(function(){ naar(s, extra); }); return; }
    if (!SCHERMEN.some(function(x){ return x[0] === s; })) s = 'huis';
    if (s !== 'krant'){ stopVoorlezen(); woordDicht(); }
    var kwamVan = scherm;
    scherm = s; ls('cb-scherm', s); ls('cb-sub-' + groepVan(s)[0], s);
    if (!club) return;
    gebruikt('scherm:' + s);
    if ($('cb')) $('cb').classList.toggle('v22', kan('2.2'));
    zetLetters();
    /* er is een nieuwe versie en je wisselt zelf van scherm: nu bijwerken, je komt op het gekozen scherm terug */
    if (versieNieuw && extra !== 'stil' && kwamVan !== s && kalm()){ bijwerken(); return; }   /* nog geen club geladen (of nog geen club gemaakt): niets te tekenen */
    /* (v721) wat nieuw is in de krant: alles na je vorige bezoek. Het moment van dat bezoek blijft staan zolang je in de krant bent */
    if (s === 'krant'){ if (kwamVan !== 'krant' || krantVorig === null) krantVorig = lsGetal('cb-krant-t'); ls('cb-krant-t', String(Date.now())); }
    if (s === 'opstelling') startZet('opst');
    if (s === 'transfers') ls('cb-tr-t', String(Date.now()));
    if (s === 'beker') ls('cb-bk-t', String(Date.now()));
    if (s !== 'wedstrijd') stopWedstrijd();
    tabs();
    SCHERMEN.forEach(function(x){ var el = $('cb-' + x[0]); if (el) el.hidden = x[0] !== s; });
    var toon = function(){
      if (scherm !== s) return;
      ({ huis: tekenHuis, vragen: tekenVragen, opstelling: tekenOpstelling, training: tekenTraining, wedstrijd: tekenWedstrijd, stand: tekenStand, krant: tekenKrant, beker: tekenBeker, erelijst: tekenErelijst, transfers: tekenTransfers, club: tekenClub })[s](extra);
      tabsInBeeld('cb-' + s); veegRand();
      var kop = $('cb-' + s) && $('cb-' + s).querySelector('h2'); if (kop && extra !== 'stil'){ kop.setAttribute('tabindex', '-1'); kop.focus({ preventScroll: true }); }
    };
    /* (snel, stap 6) alleen het clubhuis kan met de kern-css; de rest toont zolang het geraamte */
    if (s === 'huis' || cssVol) toon(); else { eerstSkelet('cb-' + s, 'lijst'); metCss(toon); }
  }
  /* een hoofdtab: eerst het onderdeel waar iets te doen is, anders waar je de vorige keer was */
  function naarGroep(id){
    var g = GROEPEN.filter(function(x){ return x[0] === id; })[0]; if (!g) return;
    var bezig = g[2].filter(function(s){ return tabStip(s); })[0], vorig = ls('cb-sub-' + id);
    bezig = bezig || (g[2].indexOf(vorig) >= 0 ? vorig : g[2][0]); wedLeeg(bezig); naar(bezig);
  }
  $('cbTabs').addEventListener('click', function(e){ var b = e.target.closest('[data-g]'); if (b) naarGroep(b.getAttribute('data-g')); });
  $('cbSub').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if (b){ wedLeeg(b.getAttribute('data-s')); naar(b.getAttribute('data-s')); } });
  $('cbTabs').addEventListener('keydown', function(e){
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var g = groepVan(scherm), i = GROEPEN.indexOf(g), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + GROEPEN.length) % GROEPEN.length;
    naarGroep(GROEPEN[j][0]); $('cbTabs').querySelector('[data-g="' + GROEPEN[j][0] + '"]').focus();
  });
  $('cbSub').addEventListener('keydown', function(e){
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var l = groepVan(scherm)[2], i = l.indexOf(scherm), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length;
    wedLeeg(l[j]); naar(l[j]); $('cbSub').querySelector('[data-s="' + l[j] + '"]').focus();
  });
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-naar]'); if (!b) return; if (kan('2.2') && b.matches('.kr-kijk[data-naar="stand"]')){ wedLeeg('wedstrijd'); naar('wedstrijd', 'voorspel'); return; } /* (2.2) voorspellen vanuit de krant */ wedLeeg(b.getAttribute('data-naar')); naar(b.getAttribute('data-naar'), b.getAttribute('data-job') || undefined); });

  /* ---------- de balk bovenaan: je club, je munten en waar je bent in het seizoen ---------- */
  /* (2.2) munten in een bod of voorstel: die zijn al van je munten af */
  function vastNu(){ var n = 0; if (kan('2.2')) [club.biedt, club.vsGeld].forEach(function(o){ Object.keys(o || {}).forEach(function(k){ n += +o[k] || 0; }); }); return n; }
  function tekenBalk(){
    lentePrijs();
    var l = liga || {}, ronde = Math.min(l.ronde || 0, rondes()), er = eigenRondes(), pct = er ? Math.round(100 * er.gesp / er.tot) : Math.round(100 * ronde / Math.max(1, rondes()));
    $('cbBalk').innerHTML =
      '<div class="cb-club">' + metSterren(logo(club, 40), C.sterVoor(club), 40, club.k2) + '<div><span class="cb-hand">jouw club</span><b>' + esc(club.naam) + (embleemKan() ? embleem(22) : '') + '</b></div></div>' +
      '<button type="button" class="cb-tel cb-munt" data-uitleg="munten" title="Zo verdien en besteed je munten">' + ic('<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#EA9836"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0B1029" stroke-width="2"/></svg>', 'munten', 24) + '<div><b>' + munt(club.munten) + '</b><span>' + (vastNu() ? 'en ' + munt(vastNu()) + ' vast' : 'munten') + '</span></div></button>' +
      '<button type="button" class="cb-tel cb-seizoenchip" data-uitleg="seizoen" title="' + (er ? 'Jouw club speelt dit seizoen ' + er.tot + ' competitiewedstrijden. Klik voor de kalender.' : 'De kalender van dit seizoen') + '"><div><span>Seizoen ' + (l.seizoen || 1) + (l.vakantie ? ' · vakantie' : '') + '</span><b>' + (er ? er.gesp + ' van ' + er.tot + ' gespeeld' : 'Ronde ' + ronde + ' van ' + rondes()) + '</b></div><div class="cb-meter" aria-hidden="true"><i style="width:' + pct + '%;background:#F26749"></i></div></button>' +
      (versieNieuw ? '<button type="button" class="cb-tel cb-bijwerk" data-bijwerk title="Er is een nieuwe versie van Clubbaas">' + ic('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 0 1 12-4.9L19 9M19 4v5h-5M19 12a7 7 0 0 1-12 4.9L5 15M5 20v-5h5" fill="none" stroke="#204ECF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'herhalen', 24) + '<span><b>Nieuw</b><small>werk bij</small></span></button>' : '') +
      (club.cadeau && !club.cadeau.open ? '<button type="button" class="cb-tel cb-pakje" data-cadeau title="Het kerstcadeau van vandaag ligt nog klaar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v10H4z" fill="#F26749" stroke="#14224C" stroke-width="1.4" stroke-linejoin="round"/><path d="M3 6.5h18V10H3z" fill="#F26749" stroke="#14224C" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 6.5V20M12 6.5C10 6.5 8 5.5 8 4s2.5-.5 4 2.5C13.5 3.5 16 2.5 16 4s-2 2.5-4 2.5z" fill="none" stroke="#F2D649" stroke-width="1.6" stroke-linejoin="round"/></svg><div><b>Cadeau</b><span>pak uit</span></div></button>' : '') +
      (C.UPDATES.length ? '<button type="button" class="cb-knop cb-rand cb-smal cb-roadknop" data-roadmap title="Wat komt er nieuw in Clubbaas, en wanneer?">Roadmap</button>' : '') +
      '<button type="button" class="cb-knop cb-rand cb-smal cb-hulpknop" data-uitleg="munten" title="Zo werkt het: uitleg en rondleiding"><span aria-hidden="true">?</span><span class="cb-hulptekst">Zo werkt het</span></button>';
  }

  /* ---------- clubhuis ---------- */
  function pips(n, max){ var s = '', tot = Math.max(R.trainingMax || 10, max || 0, n || 0); for (var i = 1; i <= tot; i++) s += '<i class="' + (i <= n ? 'aan' : i <= max ? '' : 'dicht') + '"></i>'; return '<span class="cb-pips" aria-label="niveau ' + n + ' van ' + tot + '">' + s + '</span>'; }
  /* (v604) de academie: een speler gaat een week weg en komt beter terug; het niveau bepaalt tot welke kwaliteit */
  function academieKaart(t){
    var n = t.academie || 1, naar = n + 1, tot = R.academieTot[n], plekken = R.academiePlekken(n), bezet = (t.spelers || []).filter(function(s){ return (s.academie || 0) > nu(); });
    var knop = naar > R.academieMax ? '' : '<button type="button" class="cb-knop cb-oker cb-knop2" data-up="academie"' + (t.munten < R.academie(naar).munten ? ' disabled title="Niet genoeg munten"' : '') + '>' + knopRegels('Naar niveau ' + naar, t.munten < R.academie(naar).munten ? 'nog ' + munt(R.academie(naar).munten - t.munten) + ' munten nodig' : munt(R.academie(naar).munten) + ' munten · meteen klaar') + '</button>';
    var midden = bezet.map(function(bezig){
      var dagen = Math.max(1, Math.round((bezig.academie - nu()) / 864e5));
      return '<div class="cb-acbezig"><span><b>' + esc(bezig.naam) + '</b> traint op de academie. Hij is terug op ' + dagKort(bezig.academie) + ' (nog ' + dagen + (dagen === 1 ? ' dag' : ' dagen') + ') en is dan ' + Math.min(99, bezig.kw + R.academiePlus) + ' in plaats van ' + bezig.kw + '.</span>' +
        '<button type="button" class="cb-link" data-acterug="' + esc(bezig.id) + '">Eerder terughalen</button></div>';
    }).join('');
    if (bezet.length < plekken){
      var kan = (t.spelers || []).filter(function(s){ return !s.huur && !((s.blessure || 0) > nu()) && !((s.academie || 0) > nu()) && s.kw < 99; }).sort(function(a, b){ return b.kw - a.kw; });
      var mag = kan.filter(function(s){ return s.kw <= tot; });
      midden += mag.length ? '<div class="cb-ackies"><label for="cbAcSpeler">' + (bezet.length ? 'Wie stuur je erbij?' : 'Wie stuur je?') + '</label><select id="cbAcSpeler">' + mag.map(function(s){ return '<option value="' + esc(s.id) + '">' + esc(s.naam) + ' · ' + esc(C.rolVan(s)) + ' · ' + s.kw + ' wordt ' + Math.min(99, s.kw + R.academiePlus) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="cb-knop cb-koraal" id="cbAcStuur"' + (t.munten < R.academiePrijs ? ' disabled title="Niet genoeg munten"' : '') + '>Stuur ' + R.academieDagen + ' dagen · ' + R.academiePrijs + ' munten</button></div>' :
        '<p class="cb-klein" style="margin:0">Al je spelers zijn beter dan ' + tot + '. Bouw je academie uit om ze te trainen.</p>';
    }
    return '<div class="cb-kaart cb-bouwkaart cb-academie"><div class="cb-rij"><h3>Academie</h3><span class="cb-klein">niveau ' + n + ' van ' + R.academieMax + '</span></div><div class="cb-stadionplaat">' + window.CBTEKEN.academieSvg(n, t) + '</div>' +
      '<p class="cb-medtekst">Je hebt ' + R.academieNaam(n) + '. Stuur een speler tot kwaliteit ' + tot + ' weg: hij is ' + R.academieDagen + ' dagen niet beschikbaar en komt ' + R.academiePlus + ' beter terug. ' + (plekken > 1 ? 'Er kunnen ' + plekken + ' spelers tegelijk heen.' : 'Er kan een speler tegelijk heen.') + '</p>' + midden +
      '<span class="cb-klein">' + (naar <= R.academieMax ? 'Niveau ' + naar + ': ' + R.academieNaam(naar) + ', voor spelers tot kwaliteit ' + R.academieTot[naar] + (R.academiePlekken(naar) > plekken ? ' en plek voor ' + R.academiePlekken(naar) + ' spelers tegelijk' : '') + '. Meteen geregeld, je hoeft niet te wachten.' : 'Je academie is compleet.') + '</span>' + knop + '</div>';
  }
  document.addEventListener('click', function(e){
    var st = e.target.closest('#cbAcStuur'), tr = e.target.closest('[data-acterug]'); if (!st && !tr) return;
    var b = st || tr; if (b.disabled) return;
    if (tr && !window.confirm('Haal je hem nu terug? Dan wordt hij niet beter en krijg je de munten niet terug.')) return;
    var sel = st && st.closest('.cb-academie') ? st.closest('.cb-academie').querySelector('select') : null; b.disabled = true;
    api('/academie', st ? { id: sel && sel.value } : { id: tr.getAttribute('data-acterug'), terug: true }).then(function(j){ if (j.club){ club = j.club; tekenBalk(); tekenHuis(); melding(st ? 'Hij is vertrokken naar de academie.' : 'Hij is terug bij de selectie.'); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
  });
  /* de medische staf: meteen ingehuurd, dus geen bouwtijd */
  function medischKaart(t){
    var n = t.medisch || 1, naar = n + 1, extra = function(m){ return Math.round((R.medischHerstel[m] - 1) * 100); };
    var knop = naar > R.medischMax ? '' : '<button type="button" class="cb-knop cb-oker cb-knop2" data-up="medisch"' + (t.munten < R.medisch(naar).munten ? ' disabled title="Niet genoeg munten"' : '') + '>' + knopRegels('Naar niveau ' + naar, t.munten < R.medisch(naar).munten ? 'nog ' + munt(R.medisch(naar).munten - t.munten) + ' munten nodig' : munt(R.medisch(naar).munten) + ' munten · meteen klaar') + '</button>';
    return '<div class="cb-kaart cb-bouwkaart cb-medisch"><div class="cb-rij"><h3>Medische staf</h3><span class="cb-klein">niveau ' + n + ' van ' + R.medischMax + '</span></div><div class="cb-stadionplaat">' + window.CBTEKEN.medischSvg(n, t) + '</div>' +
      '<p class="cb-medtekst">Je hebt ' + R.medischNaam(n) + '. ' + (n > 1 ? 'Je spelers herstellen ' + extra(n) + '% sneller hun fitheid en blessures duren ' + Math.round((1 - R.medischBlessure[n]) * 100) + '% korter.' : 'Je spelers herstellen in het gewone tempo.') + '</p>' +
      '<span class="cb-klein">' + (naar <= R.medischMax ? 'Niveau ' + naar + ': ' + R.medischNaam(naar) + ', ' + extra(naar) + '% sneller herstel en ' + Math.round((1 - R.medischBlessure[naar]) * 100) + '% kortere blessures. Meteen geregeld, je hoeft niet te wachten.' : 'Je medische staf is compleet.') + '</span>' + knop + '</div>';
  }
  function upgradeKnop(wat, huidig){
    var bezig = club.jobs.filter(function(j){ return j.wat === wat; })[0];
    if (bezig) return '<span class="cb-bezig">' + (/^tr\./.test(wat) ? 'wordt getraind' : 'wordt gebouwd') + ': <span data-eind="' + bezig.eind + '">' + duur(bezig.eind - nu()) + '</span></span>';
    var bouw = wat === 'complex' || wat === 'stadion', naar = huidig + 1, max = wat === 'complex' ? R.complexMax : wat === 'stadion' ? R.stadionMax : R.maxTraining(club.complex);
    if (naar > max) return '<span class="cb-klein">' + (bouw || max >= 10 ? 'hoogste niveau' : 'max bij complex ' + club.complex) + '</span>';
    var k = wat === 'complex' ? R.complex(naar) : wat === 'stadion' ? R.stadion(naar) : R.training(naar);
    var vol = bouw ? club.jobs.some(function(j){ return j.wat === 'complex' || j.wat === 'stadion'; }) : club.jobs.filter(function(j){ return /^tr\./.test(j.wat); }).length >= R.trainingen(club.complex);
    var arm = club.munten < k.munten;
    return '<button type="button" class="cb-knop ' + (bouw ? 'cb-oker' : 'cb-rand') + ' cb-knop2" data-up="' + wat + '"' + (vol || arm ? ' disabled' : '') + ' title="' + (vol ? (bouw ? 'Er wordt al gebouwd' : 'Alle trainingsvelden zijn bezet') : arm ? 'Niet genoeg munten: het kost ' + munt(k.munten) + ' munten' : '') + '">' +
      knopRegels((bouw ? 'Bouw niveau ' : 'Naar niveau ') + naar, arm ? 'nog ' + munt(k.munten - club.munten) + ' munten nodig' : munt(k.munten) + ' munten · ' + duurWoord(k.tijd)) + '</button>';
  }
  /* het embleem voor clubs die seizoen 1 speelden: alleen voor de sier, vanaf de start van seizoen 2 */
  function embleemKan(){ return C.hypeAan('sier', nu()) && ((club && club.geschiedenis) || []).some(function(g){ return g.seizoen === 1 && !g.test && g.w + g.g + g.v > 0; }); }
  function embleem(m){ return '<svg class="cb-s1" viewBox="0 0 48 48" width="' + m + '" height="' + m + '" role="img" aria-label="Embleem Seizoen 1"><title>Speelde mee in seizoen 1</title><path d="M24 2l5.4 4.4 6.9-.7 2 6.7 5.9 3.6-2.4 6.5 2.4 6.5-5.9 3.6-2 6.7-6.9-.7L24 43l-5.4-4.4-6.9.7-2-6.7-5.9-3.600L6.2 22.5 3.8 16l5.9-3.6 2-6.7 6.9.7z" fill="#EA9836" stroke="#14224C" stroke-width="2.4" stroke-linejoin="round"/><circle cx="24" cy="22.5" r="12.5" fill="#204ECF" stroke="#FBF6F1" stroke-width="2"/><path d="M19.5 19.500L25 15.500V30" fill="none" stroke="#FBF6F1" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  /* de tekeningen (stadion, trainingsstations, prijzenkast, scout, complex) staan in clubbaas-teken.js */
  var TK = window.CBTEKEN, stadionSvg = TK.stadionSvg, stationSvg = TK.stationSvg, vitrineSvg = TK.vitrineSvg, scoutSvg = TK.scoutSvg, complexSvg = TK.complexSvg;
  /* 3. de scoutkamer: een bureau met een map, dan een laptop, een tactiekbord, schermen en een wereldkaart */
  function titelsVan(c){ return c && c.titels != null ? c.titels : ((c && c.bekers) || []).filter(function(x){ return !x.plek; }).length + ((c && c.geschiedenis) || []).filter(function(g){ return g.plek === 1; }).length; }
  /* (v754) de sterren zelf tekent C.metSterren: ze schalen mee met het logo (maat is de maat van het logo) */
  function metSterren(html, st, maat, k2){ return C.metSterren(html, typeof st === 'number' ? C.sterVan({ titels: st }) : st, maat, k2); }
  /* geen spoilers: een eigen wedstrijd die je nog niet hebt gekeken, verraadt nergens de uitslag */
  var GEZIEN = null;
  try { GEZIEN = JSON.parse(localStorage.getItem('cb-gezien') || 'null'); } catch (e){ GEZIEN = null; }
  function wedSleutel(n){ return n.s === 'oefen' ? 'oefen:' + n.sl : n.dag + '|' + n.div + '|' + n.m; }
  function telt(n){ return !!n && !!n.dag && (n.s === 'wedstrijd' || n.s === 'vrij' || (n.s === 'beker' && !n.walk)); }
  /* 400 sleutels: genoeg voor een heel seizoen, ook met bekers en twee oefenwedstrijden per dag (nodig voor vorigeKeer) */
  function bewaarGezien(){ try { localStorage.setItem('cb-gezien', JSON.stringify(GEZIEN.slice(-400))); } catch (e){} }
  /* een nieuw apparaat telt alles van nu als gezien, ook een finale die niet meer tussen het nieuws staat */
  function zetGezienStart(){ if (GEZIEN) return; GEZIEN = (club.nieuws || []).filter(telt).concat(club.bekers || [], club.hulde || [], lenteMijn()).map(function(n){ return n.dag ? wedSleutel(n) : n.wed || n.na ? wedSleutel(n.wed || n.na) : ''; }).filter(Boolean); bewaarGezien(); }
  function ongezien(n){ return (telt(n) || (!!n && n.s === 'oefen' && !!n.sl)) && nietGezien(n, n.t); }
  /* het zelfde voor een wedstrijd die niet meer tussen het nieuws staat, zoals de finale bij een beker. w: { dag, div, m }, t: wanneer hij gespeeld is */
  function nietGezien(w, t){ return !!w && !!GEZIEN && GEZIEN.indexOf(wedSleutel(w)) < 0 && nu() - (t || 0) < 5 * 864e5; }
  /* de derby tegen deze club die je nog niet zag (t: alleen die van dat moment), of niets. Een gewone wedstrijd van voor jullie rivalen waren, telt niet */
  function derbyOngezien(naam, t){ return (club.nieuws || []).filter(function(n){ return n.s === 'wedstrijd' && n.derby && n.tegen === naam && (!t || n.t === t) && ongezien(n); }).pop(); }
  function markeer(sleutel){ if (GEZIEN && GEZIEN.indexOf(sleutel) < 0){ GEZIEN.push(sleutel); bewaarGezien(); lenteTegen(); } }
  function gezien(sleutel){ return !!GEZIEN && GEZIEN.indexOf(sleutel) >= 0; }
  function spoiler(soort){ var x = (club.nieuws || []).filter(function(n){ return ongezien(n) && n.s !== 'oefen' && (soort === 'beker' ? n.s === 'beker' : soort === 'competitie' ? n.s !== 'beker' : true); })[0] || (soort === 'competitie' ? undefined : lenteDicht() || prijsWacht()); return x && x.lente ? lenteDicht() : x; }
  /* won of verloor je een finale die je nog niet zag, dan staat die bij je bekers, ook als het nieuws al vol staat met andere berichten */
  /* wat: zo heet hij dan. De tegenstander weten we niet meer, en 'finale' zou verklappen dat je de halve finale won */
  function prijsWacht(){
    var b = (club.bekers || []).filter(function(x){ return nietGezien(x.wed, x.t); })[0], N = { kerst: 'Kerstbeker', lente: 'Lentebeker', lentez: 'Zilveren Lentebeker' };
    return b && { s: 'beker', dag: b.wed.dag, div: b.wed.div || 0, m: b.wed.m, t: b.t, kerst: b.soort === 'kerst', supercup: b.soort === 'super', wat: b.soort === 'super' ? 'wedstrijd om de Supercup' : 'laatste wedstrijd in de ' + (N[b.soort] || 'Klassenbeker') };
  }
  /* alle bekerwedstrijden die je nog niet zag, ook als ze niet meer tussen het nieuws staan */
  function bekerOngezien(){
    var l = (club.nieuws || []).filter(function(n){ return n.s === 'beker' && !n.lente && ongezien(n); }).concat(lenteOngezien()), p = prijsWacht();
    return p && !l.some(function(n){ return wedSleutel(n) === wedSleutel(p); }) ? l.concat([p]) : l;
  }
  /* een prijs uit een bekerwedstrijd die je nog niet zag: geen ster op je logo en niets in je prijzenkast, anders weet je de uitslag al */
  C.nogNiet = function(b){ return !!club && !!b.t && (nietGezien(b.wed, b.t) || (club.nieuws || []).some(function(n){ return n.s === 'beker' && n.t === b.t && ongezien(n); })); };
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-toon]'); if (!b) return;
    markeer(b.getAttribute('data-toon'));
    naar(scherm, 'stil');
  });
  function nietGezienRegel(n){
    if (n.s === 'oefen') return '<li>Je oefenwedstrijd tegen ' + esc(n.tegen) + ' is gespeeld. <button type="button" class="cb-link" data-kijk="' + (n.sl ? 'oefen:' + esc(n.sl) : 'oefen') + '">Kijken</button></li>';
    return '<li>' + (n.s === 'beker' ? (n.playoff ? 'De ' + esc(n.rondeNaam.charAt(0).toLowerCase() + n.rondeNaam.slice(1)) : n.supercup ? 'De Supercup' : n.lente ? 'Lentebeker' + (n.poule ? ', ' + esc(n.rondeNaam) + ',' : ':') : (n.kerst ? 'Kerstbeker, ' : 'Klassenbeker, ') + esc(n.rondeNaam)) : n.s === 'vrij' ? vrijTekst(n.ronde) : 'Speelronde ' + n.ronde) + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ' is gespeeld. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(n)) + '">Kijk hoe het afliep</button></li>';
  }
  function lenteRegel(n){
    var naam = n.lente === 'z' ? 'Zilveren Lentebeker' : 'Lentebeker', laatst = n.troost || n.rondeNaam === 'finale';
    return '<li>' + naam + ', ' + esc(n.rondeNaam) + ': ' + (n.walk ? (n.poule ? 'gewonnen' : laatst ? 'gewonnen' : 'door') + ' zonder te spelen' : (n.u === 'w' ? (n.poule || laatst ? 'gewonnen' : 'gewonnen, door') : n.u === 'g' ? 'gelijk' : n.poule || laatst ? 'verloren' : 'verloren, eruit') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' +
      (n.lplek === 1 ? ' Je wint de ' + naam + '!' : n.lplek === 2 ? ' Je wordt tweede.' : n.lplek === 3 ? ' Je wordt derde.' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
  }
  function nieuwsRegel(n){
    if (n.s === 'elfjaar') return elfDicht() ? '' : '<li><b>' + esc((n.namen || []).join(' en ')) + '</b> ' + ((n.namen || []).length > 1 ? 'staan' : 'staat') + ' in het Elftal van het jaar! <button type="button" class="cb-link" data-elfjaar="na">Bekijk het elftal</button></li>';
    /* de Lentebeker: na een wedstrijd die je nog niet zag, verklapt elke volgende regel hoe hij afliep */
    if (n.lente){ var ld = lenteDicht(); if (ld && ld !== n && (n.s !== 'beker' || String(n.dag) > String(ld.dag))) return ''; }
    if (ongezien(n)) return nietGezienRegel(n);
    if (n.s === 'beker' && n.lente) return lenteRegel(n);
    if (n.s === 'wedstrijd') return '<li>' + (n.derby ? '<b class="cb-derbyteken">Derby</b> ' : '') + (n.u === 'w' ? 'Gewonnen' : n.u === 'g' ? 'Gelijk' : 'Verloren') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ': ' + (n.thuis ? n.voor + '-' + n.tegenGoals : n.tegenGoals + '-' + n.voor) + '.' + (n.mvdw ? ' Man van de wedstrijd: ' + esc(n.mvdw.naam) + ' (' + esc(n.mvdw.club) + ', ' + String(n.mvdw.cijfer).replace('.', ',') + ').' : '') + ' +' + n.munten + ' munten' + (n.underdog ? ', waarvan ' + n.underdog + ' underdogbonus omdat de tegenstander sterker was' : '') + '. <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|' + n.div + '|' + n.m + '">Terugkijken</button></li>';
    if (n.s === 'vrij') return '<li>' + vrijTekst(n.ronde) + ' tegen ' + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + ' (telt niet mee). +' + n.munten + ' munten. <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|' + n.div + '|' + n.m + '">Terugkijken</button></li>';
    if (n.s === 'beker' && n.troost) return '<li>' + (n.kerst ? 'Kerstbeker' : 'Klassenbeker') + ', troostfinale: ' + (n.walk ? 'derde zonder te spelen' : (n.door ? 'gewonnen, je wordt derde' : 'verloren, je wordt vierde') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.plek === 3 ? ' Brons in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'beker' && n.playoff) return '<li>' + esc(n.rondeNaam) + ': ' + (n.walk ? 'gewonnen zonder te spelen' : (n.door ? 'gewonnen' : 'verloren') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.divNaar ? ' Volgend seizoen speel je in de ' + esc(C.divNaam(n.divNaar)) + '.' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'beker' && (n.kerst || n.supercup)) return '<li>' + (n.supercup ? 'Supercup' : 'Kerstbeker, ' + esc(n.rondeNaam)) + ': ' + (n.walk ? 'door zonder te spelen' : (n.u === 'w' ? (n.poule ? 'gewonnen' : 'gewonnen, door') : n.u === 'g' ? 'gelijk' : n.poule ? 'verloren' : 'verloren, eruit') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.winnaar ? (n.supercup ? ' Jij wint de Supercup!' : ' Je wint de Kerstbeker!') : n.plek === 2 ? ' Je wordt tweede: zilver in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'leesterug') return '<li>Alsnog uitbetaald: +' + munt(n.munten) + ' munten voor ' + n.n + (n.n === 1 ? ' goede leesvraag' : ' goede leesvragen') + ' in de krant. Leesvragen tellen niet meer mee voor je dagmaximum.</li>';
    if (n.s === 'kamp') return '<li>Trainingskamp: door ' + R.kampReeks + ' goede antwoorden op rij kreeg je hele selectie +' + n.fit + ' fitheid.</li>';
    if (n.s === 'start') return '<li>Je hebt de eerste stappen gedaan: ' + munt(n.munten) + ' munten voor je club.</li>';
    if (n.s === 'kerstcadeau') return n.titel ? '<li>Kerstcadeau: ' + esc(n.titel.charAt(0).toLowerCase() + n.titel.slice(1)) + '. ' + (n.naam ? esc(n.naam) + ' ging van ' + n.van + ' naar ' + n.naar + '.' : esc(n.tekst || '')) + '</li>' : '<li>Je hebt een kerstcadeau uitgepakt.</li>';
    if (n.s === 'tuneterug') return '<li>De goaltunes zijn uit het spel gehaald. Voor ' + (n.n === 1 ? 'je goaltune' : 'je ' + n.n + ' goaltunes') + ' kreeg je ' + munt(n.munten) + ' munten terug.</li>';
    if (n.s === 'gift') return '<li>Cadeau van de beheerder: ' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'prestatie') return '<li><i class="cb-legendeteken">' + ic('&#9733;', 'ster', 16) + '</i> Prestatie behaald: <b>' + esc(n.naam) + '</b>.</li>';
    if (n.s === 'svw') return '<li><i class="cb-legendeteken">' + ic('&#9733;', 'ster', 16) + '</i> ' + esc(n.naam) + ' is de speler van de week van je divisie (' + n.g + (n.g === 1 ? ' goal' : ' goals') + ', ' + n.a + (n.a === 1 ? ' assist' : ' assists') + '). Dat staat nu in je prijzenkast.</li>';
    if (n.s === 'gesprek') return '<li>Beoordelingsgesprek gevoerd en een leerdoel gekozen. +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'kampvsp') return '<li>Je voorspelde ' + esc(n.naam) + ' als kampioen van seizoen ' + n.seizoen + '. ' + (n.ok ? 'Dat klopt! +' + munt(n.munten) + ' munten.' : 'Het werd ' + esc(n.kamp) + '.') + '</li>';
    if (n.s === 'kerstvoorspeld') return '<li>Poules van de ' + (n.lente ? 'Lentebeker' : 'Kerstbeker') + ' voorspeld: ' + n.goed + ' van de ' + n.van + ' goed. +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'voorspeld') return '<li>Voorspellingen ronde ' + n.ronde + ': ' + n.goed + ' van de ' + n.van + ' goed. +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'jeugd') return '<li>Uit je jeugdopleiding: ' + n.namen.map(esc).join(' en ') + ' ' + (n.namen.length === 1 ? 'komt' : 'komen') + ' bij de selectie. Laat ze spelen en beantwoord vragen goed, dan worden ze beter.</li>';
    if (n.s === 'instap') return '<li>Je stapt later in: je divisie speelde al ' + n.rondes + ' rondes. Daarom krijg je ' + munt(n.munten) + ' munten extra, en groeit je zwakste basisspeler de eerste ' + n.dagen + ' dagen twee keer zo snel door goede antwoorden.</li>';
    if (n.s === 'inhaal') return '<li>Inhaalgroei: door je goede antwoorden groeit ' + esc(n.naam) + ' naar kwaliteit ' + n.kw + '.</li>';
    if (n.s === 'talent') return '<li>' + (n.vraag ? 'Door je goede antwoorden groeit talent ' : 'Talent ') + esc(n.naam) + (n.klaar ? (n.vraag ? ' verder. Hij is nu uitgegroeid tot kwaliteit ' : ' is uitgegroeid tot kwaliteit ') + n.kw + '.' : (n.vraag ? '' : ' groeit') + ': nu kwaliteit ' + n.kw + '.') + '</li>';
    if (n.s === 'aanvul') return '<li>Aangevuld: je krijgt ' + munt(n.munten) + ' munten, omdat je ' + (n.dagen === 1 ? 'een dag' : n.dagen + ' dagen') + ' minder dan ' + R.dagMinimum + ' munten verdiende met vragen. Zo raak je niet ver achter.</li>';
    if (n.s === 'salaris') return '<li>Salarissen betaald: ' + munt(n.munten) + ' munten voor je selectie. Dat gebeurt elke week; een sterke selectie kost meer.</li>';
    if (n.s === 'overboden' && n.topper) return '<li>Topper van de week: ' + esc(n.door || 'een andere club') + ' bood meer voor ' + esc(n.naam) + '. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'veiling' && n.topper) return '<li><i class="cb-legendeteken">' + ic('&#9733;', 'ster', 16) + '</i> Topper van de week gewonnen: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    if (n.s === 'overboden' && n.pupil) return '<li>Pupil van de week: ' + esc(n.door || 'een andere club') + ' bood meer voor ' + esc(n.naam) + '. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'overboden') return '<li>Overboden: ' + esc(n.door || 'een andere club') + ' biedt meer voor ' + esc(n.naam) + '. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'veiling' && n.pupil) return '<li><i class="cb-legendeteken">' + ic('&#9733;', 'ster', 16) + '</i> Pupil van de week gewonnen: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten. Hij is een talent en groeit als hij speelt.</li>';
    if (n.s === 'veiling') return '<li>Veiling gewonnen: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten. Hij staat in je selectie.</li>';
    if (n.s === 'veilvol') return '<li>Je won de veiling om ' + esc(n.naam) + ', maar je selectie was vol. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'beker') return '<li>Klassenbeker, ' + esc(n.rondeNaam) + ': ' + (n.walk ? 'door zonder te spelen' : (n.door ? 'door' : 'uitgeschakeld') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.winnaar ? ' Je wint de Klassenbeker!' : n.plek === 2 ? ' Je wordt tweede: zilver in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'oefen') return '<li>Oefenwedstrijd tegen ' + esc(n.tegen) + ': ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : n.verl ? ' (na verlenging)' : '') + ' (telt niet mee). <button type="button" class="cb-link" data-kijk="' + (n.sl ? 'oefen:' + esc(n.sl) : 'oefen') + '">Terugkijken</button></li>';
    if (n.s === 'blessure') return '<li><i class="cb-blessure">' + ic('+', 'blessure', 16) + '</i> ' + esc(n.naam) + ' is geblesseerd geraakt en is ' + n.dagen + (n.dagen === 1 ? ' dag' : ' dagen') + ' uit de roulatie, tot ' + dagKort(n.tot) + '.' + (club && (club.medisch || 1) > 1 ? ' Dankzij je medische staf korter.' : '') + '</li>';
    if (n.s === 'schorsing') return '<li><i class="cb-kaartje' + (n.rood ? ' rood' : '') + '">' + ic('', 'geschorst', 16) + '</i> ' + esc(n.naam) + (n.rood ? ' kreeg rood' : ' heeft ' + R.geelSchorsing + ' gele kaarten') + ' en is de volgende competitiewedstrijd geschorst.</li>';
    if (n.s === 'legende') return '<li><i class="cb-legendeteken">' + ic('&#9733;', 'ster', 16) + '</i> Legende gekocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    if (n.s === 'naamvast') return '<li>Je docent heeft je clubnaam veranderd in ' + esc(n.naam) + ' (eerst ' + esc(n.oud) + ').' + (n.vast === false ? '' : ' Deze naam staat vast.') + '</li>';
    if (n.s === 'beheer') return '<li>Je docent heeft de teksten van je club aangepast, zoals je stadionnaam, sponsor of rugnaam.</li>';
    if (n.s === 'naam') return '<li>Je club heet voortaan ' + esc(n.naam) + ' (eerst ' + esc(n.oud) + ').</li>';
    if (n.s === 'academie') return '<li><i class="cb-academieteken">' + ic('A', 'academie', 16) + '</i> ' + esc(n.naam) + ' is terug van de academie en is beter geworden: van ' + n.van + ' naar ' + n.kw + '.</li>';
    if (n.s === 'academieheen') return '<li><i class="cb-academieteken">' + ic('A', 'academie', 16) + '</i> ' + esc(n.naam) + ' is naar de academie. Hij is terug op ' + dagKort(n.tot) + '.</li>';
    if (n.s === 'academieterug') return '<li><i class="cb-academieteken">' + ic('A', 'academie', 16) + '</i> Je hebt ' + esc(n.naam) + ' eerder teruggehaald van de academie. Hij is niet beter geworden.</li>';
    if (n.s === 'klaar') return '<li>Klaar: ' + esc(watTekst(n.wat)) + ' is nu niveau ' + n.naar + '.</li>';
    if (n.s === 'koop') return '<li>Gekocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    if (n.s === 'overgenomen') return '<li>Gekocht van ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten. Hij staat in je selectie.</li>';
    if (n.s === 'gehuurd') return '<li>Gehuurd van ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten. Hij speelt bij jou tot ' + dagKort(n.tot) + ' ' + uurTekst(n.tot) + ' uur.</li>';
    if (n.s === 'vsverkocht') return '<li>Verkocht aan ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten.</li>';
    if (n.s === 'verhuurd') return '<li>Verhuurd aan ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten' + (n.tot ? '. Hij komt terug op ' + dagKort(n.tot) + ' om ' + uurTekst(n.tot) + ' uur' : '') + '.</li>';
    if (n.s === 'vsterug') return '<li>' + (n.reden === 'nee' ? esc(n.club) + ' wil ' + esc(n.naam) + ' niet kwijt.' : n.reden === 'markt' ? 'De transfermarkt is dicht: je voorstel voor ' + esc(n.naam) + ' gaat niet door.' : n.reden === 'weg' ? esc(n.naam) + ' speelt niet meer bij ' + esc(n.club) + '.' : esc(n.club) + ' antwoordde niet op je voorstel voor ' + esc(n.naam) + '.') + (n.reden === 'nee' && n.zin ? ' "' + esc(n.zin) + '"' : '') + ' Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'verdeeld') return '<li>De divisies zijn kleiner geworden: je speelt nu in de ' + esc(C.divNaam(n.div)) + '. Je krijgt ' + munt(n.munten) + ' munten verhuispremie.</li>';
    if (n.s === 'huurklaar') return '<li>' + (n.eerder ? 'Je stuurde ' + esc(n.naam) + ' eerder terug naar ' + esc(n.club) + '.' : 'De huur is voorbij: ' + esc(n.naam) + ' gaat terug naar ' + esc(n.club) + '.') + '</li>';
    if (n.s === 'huurterug') return '<li>' + esc(n.naam) + (n.eerder ? ' is eerder terug: ' + esc(n.club) + ' stuurde hem terug voor de huur voorbij was.' : ' is terug van zijn huurperiode bij ' + esc(n.club) + '.') + '</li>';
    if (n.s === 'opstauto') return '<li>Je opstelling is aangepast: ' + (n.weg === 1 ? 'een basisspeler speelt' : (n.weg || 'een paar') + ' basisspelers spelen') + ' niet meer bij je club. De assistent zette een nieuwe elf neer' + (n.scheef ? ', maar ' + n.scheef + (n.scheef === 1 ? ' speler staat' : ' spelers staan') + ' niet op de eigen plek. Kijk bij Opstelling.' : '.') + '</li>';
    if (n.s === 'record') return '<li>Nieuw weekrecord: ' + n.n + ' goede antwoorden in een week. +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'welkom') return '<li>Welkom terug na de ' + esc(C.vakNaam(n.naam)) + ': +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'weekdoel') return '<li>Weekdoel gehaald: ' + R.weekDoelN + ' goede antwoorden bij ' + esc(vakNaam(n.vak).toLowerCase()) + '. +' + munt(n.munten) + ' munten.</li>';
    /* de Derbybeker verklapt de derby: pas te zien als je die hebt gekeken */
    if (n.s === 'derbybeker') return derbyOngezien(n.naam, n.t) ? '' : '<li>' + (n.kwijt ? 'De Derbybeker gaat naar ' + esc(n.naam) + '. Win de volgende derby om hem terug te halen.' : 'Je pakt de Derbybeker van ' + esc(n.naam) + ': +' + munt(n.munten) + ' munten.') + '</li>';
    if (n.s === 'gala'){ return '<li>Gala: ' + (n.k.length === 1 ? 'een prijs' : n.k.length + ' prijzen') + ' voor je club (' + n.k.map(function(k){ return esc(C.GALA[k] || k); }).join(', ') + '): +' + munt(n.munten) + ' munten.</li>'; }
    /* (2.4) een tussenstap met goals of punten verklapt de uitslag: pas te zien als je de wedstrijd hebt gekeken */
    if (n.s === 'doelstap') return n.w !== 'goed' && spoiler('competitie') ? '' : '<li>Tussenstap gehaald: ' + esc(C.doelStapTekst(n.w, n.n, n.na)) + '.' + (n.munten ? ' +' + munt(n.munten) + ' munten.' : '') + '</li>';
    if (n.s === 'doel'){ var dd = C.doel(n.k); return dd ? '<li>Seizoensdoel ' + esc(dd[1].toLowerCase()) + (n.ok ? ' gehaald' + (n.munten ? ': +' + munt(n.munten) + ' munten.' : '.') : ' niet gehaald: je eindigde ' + n.plek + 'e.' + (n.st ? ' De ' + munt(n.st) + ' munten van je tussenstappen houd je.' : '')) + '</li>' : ''; }
    if (n.s === 'verkoop') return '<li>Verkocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    return '';
  }
  /* ---------- de Klassenbeker ---------- */
  function bekerIcoon(maat, kleur, naam){
    if (C.icoon && kan('2.2')) return ic('', naam || (kleur === '#F26749' ? 'kerstbeker' : kleur === '#83A5F2' ? 'supercup' : 'beker'), maat <= 16 ? 16 : maat <= 18 ? 20 : maat <= 26 ? 24 : 32);
    return '<svg viewBox="0 0 24 24" width="' + maat + '" height="' + maat + '" aria-hidden="true"><path d="M7 3h10v4a5 5 0 0 1-10 0z" fill="' + (kleur || '#EA9836') + '"/><path d="M7 5H4v1a3 3 0 0 0 3 3M17 5h3v1a3 3 0 0 1-3 3" fill="none" stroke="' + (kleur || '#EA9836') + '" stroke-width="1.6"/><path d="M11 12h2v4h-2z" fill="' + (kleur || '#EA9836') + '"/><path d="M8 17h8v3H8z" fill="' + (kleur || '#EA9836') + '"/></svg>';
  }
  /* de grote beker voor de loting: goud met glans, oren, een ster op de kelk, een voet met plaatje en fonkels eromheen */
  var bekerNr = 0;
  function bekerGroot(maat){
    var id = 'cbbk' + (++bekerNr), ster = function(x, y, r, k){ return '<path class="cb-fonkel' + (k || '') + '" d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'z" fill="#FBF6F1"/>'; };
    return '<svg class="cb-bekergroot" viewBox="0 0 140 150" width="' + maat + '" height="' + Math.round(maat * 150 / 140) + '" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'a" x1="0" x2="1"><stop offset="0" stop-color="#A8761F"/><stop offset=".28" stop-color="#F2D649"/><stop offset=".46" stop-color="#FFF3B8"/><stop offset=".68" stop-color="#D4A93A"/><stop offset="1" stop-color="#8F6418"/></linearGradient>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8F6418"/><stop offset="1" stop-color="#D4A93A"/></linearGradient></defs>' +
      '<path d="M38 30C10 28 10 66 46 70M102 30c28-2 28 36-8 40" fill="none" stroke="url(#' + id + 'a)" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M36 20h68c0 40-12 62-34 67-22-5-34-27-34-67z" fill="url(#' + id + 'a)" stroke="#8F6418" stroke-width="1.5"/>' +
      '<ellipse cx="70" cy="20" rx="34" ry="7" fill="url(#' + id + 'b)" stroke="#FFF3B8" stroke-width="2"/>' +
      '<path d="M45 28c1 24 7 40 17 50" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".45"/>' +
      '<path d="M70 34l5.3 10.7 11.8 1.7-8.5 8.3 2 11.8L70 61l-10.6 5.5 2-11.8-8.5-8.3 11.8-1.7z" fill="#FBF6F1" stroke="#A8761F" stroke-width="1.2"/>' +
      '<path d="M63 86h14l2 16H61z" fill="url(#' + id + 'a)"/><ellipse cx="70" cy="95" rx="13" ry="4.5" fill="url(#' + id + 'a)" stroke="#8F6418" stroke-width="1"/>' +
      '<path d="M50 102h40l7 14H43z" fill="url(#' + id + 'a)" stroke="#8F6418" stroke-width="1.2"/>' +
      '<rect x="34" y="116" width="72" height="22" rx="4" fill="#14224C" stroke="#D4A93A" stroke-width="2"/><rect x="52" y="122" width="36" height="10" rx="2" fill="url(#' + id + 'a)"/>' +
      ster(18, 16, 9) + ster(124, 50, 7, ' b') + ster(112, 8, 5, ' c') + ster(22, 92, 5, ' b') + '</svg>';
  }
  function bekerStatus(b){
    var ik = b.ik || {};
    if (b.klaar) return (b.winnaar ? (b.winnaar.jij ? 'Jij hebt de Klassenbeker gewonnen!' : esc(b.winnaar.naam) + ' heeft de Klassenbeker gewonnen.') : 'De Klassenbeker is klaar.') + podium(b);
    if (!ik.mee) return 'Je club doet mee met de volgende Klassenbeker.';
    if (ik.uit) return 'Je bent uitgeschakeld in de ' + esc(ik.ronde) + '.';
    if (ik.vrij) return 'Je bent vrij in de ' + esc(ik.ronde) + ' en gaat zo door.';
    if (ik.tegen) return esc(ik.ronde.charAt(0).toUpperCase() + ik.ronde.slice(1)) + ' ' + (ik.thuis ? 'thuis tegen ' : 'uit bij ') + esc(ik.tegen.naam) + ', ' + tijdTekst(b.volgende) + '.';
    return 'Je wacht op je volgende tegenstander.';
  }
  /* wie tweede en derde werd, onder de winnaar */
  function podium(b){
    var t = b.tweede && !b.tweede.weg ? b.tweede : null, d = b.derde && !b.derde.weg ? b.derde : null;
    if (!t && !d) return '';
    return ' ' + (t ? (t.jij ? 'Jij bent tweede' : esc(t.naam) + ' is tweede') : '') + (t && d ? ', ' : '') + (d ? (d.jij ? (t ? 'jij bent derde' : 'Jij bent derde') : esc(d.naam) + ' is derde') : '') + '.';
  }
  /* de persconferentie: na je laatste competitiewedstrijd een reactie bouwen uit drie vaste blokken */
  var persKeuze = null, persBewerk = false;
  var PERSVRAAG = ['Hoe voel je je?', 'Wat zeg je over de wedstrijd?', 'Hoe sluit je af?'];
  function persKaart(){
    var w = club && club.persWed, l = liga || {};
    if (!w || !l.ronde || w.ronde !== l.ronde) return '';
    /* de vraag van de pers noemt de uitslag: pas als je de wedstrijd hebt gekeken */
    if (spoiler('competitie')) return '';
    var mijn = club.pers && club.pers.ronde === w.ronde && club.pers.div === l.div ? club.pers : null;
    var uitslag = (w.u === 'w' ? 'de zege' : w.u === 'g' ? 'het gelijkspel' : 'de nederlaag') + ' (' + w.voor + '-' + w.tegenGoals + ') ' + (w.thuis ? 'tegen ' : 'bij ') + esc(w.tegen);
    var kop = '<div class="cb-rij"><h3>Persconferentie</h3><span class="cb-klein">ronde ' + w.ronde + '</span></div>';
    if (mijn && !persBewerk) return '<div class="cb-kaart cb-pers" id="cbPers">' + kop + '<blockquote class="cb-pers-citaat">' + esc(mijn.zin) + '</blockquote>' +
      '<p class="cb-klein" style="margin:0">Je reactie op ' + uitslag + ' staat in de krant. <button type="button" class="cb-link" id="cbPersAnders">Andere reactie</button></p></div>';
    var keuze = persKeuze || (mijn ? mijn.keuze.slice() : [null, null, null]), delen = C.persDelen(w.u);
    var blok = delen.map(function(opties, i){
      return '<fieldset class="cb-pers-blok"><legend>' + (i + 1) + '. ' + PERSVRAAG[i] + '</legend><div class="cb-pers-opties">' + opties.map(function(z, n){
        return '<button type="button" class="cb-pers-optie" data-pers="' + i + ':' + n + '" aria-pressed="' + (keuze[i] === n) + '">' + esc(z.replace(/\{t\}/g, w.tegen)) + '</button>';
      }).join('') + '</div></fieldset>';
    }).join('');
    var zin = C.persZin(w.u, keuze, w.tegen);
    return '<div class="cb-kaart cb-pers" id="cbPers">' + kop + '<p class="cb-klein" style="margin:0 0 6px">De pers wil weten wat je vindt van ' + uitslag + '. Kies uit elk blok een zin; je reactie komt in de krant.</p>' + blok +
      '<blockquote class="cb-pers-citaat' + (zin ? '' : ' leeg') + '">' + (zin ? esc(zin) : 'Kies uit elk blok een zin.') + '</blockquote>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-koraal" id="cbPersStuur"' + (zin ? '' : ' disabled') + '>Naar de pers</button>' + (mijn ? '<button type="button" class="cb-link" id="cbPersTerug">annuleren</button>' : '') + '</div></div>';
  }
  function persKoppel(){
    var k = $('cbPers'); if (!k) return;
    var opnieuw = function(){ k.outerHTML = persKaart(); persKoppel(); };
    k.querySelectorAll('[data-pers]').forEach(function(b){ b.addEventListener('click', function(){
      var d = b.getAttribute('data-pers').split(':'), w = club.persWed, mijn = club.pers && club.pers.ronde === w.ronde ? club.pers : null;
      persKeuze = persKeuze || (mijn ? mijn.keuze.slice() : [null, null, null]); persKeuze[+d[0]] = +d[1]; opnieuw();
      var nieuw = $('cbPers') && $('cbPers').querySelector('[data-pers="' + d[0] + ':' + d[1] + '"]'); if (nieuw) nieuw.focus();
    }); });
    if ($('cbPersAnders')) $('cbPersAnders').addEventListener('click', function(){ persBewerk = true; opnieuw(); });
    if ($('cbPersTerug')) $('cbPersTerug').addEventListener('click', function(){ persBewerk = false; persKeuze = null; opnieuw(); });
    if ($('cbPersStuur')) $('cbPersStuur').addEventListener('click', function(){
      var kz = persKeuze || [], knop = $('cbPersStuur'); knop.disabled = true;
      api('/pers', { b: kz[0], k: kz[1], s: kz[2] }).then(function(j){
        if (!j || !j.ok){ knop.disabled = false; melding((j && j.fout) || 'Dat lukte niet.'); return; }
        if (j.club) club = j.club;
        persKeuze = null; persBewerk = false;
        if (liga){ var mijnNaam = club.naam, p = liga.pers && liga.pers.ronde === liga.ronde ? liga.pers : { ronde: liga.ronde, lijst: [] }; p.lijst = p.lijst.filter(function(x){ return x.naam !== mijnNaam; }).concat([{ naam: mijnNaam, zin: j.zin }]); liga.pers = p; }
        melding('Je reactie staat in de krant.');
        opnieuw();
      });
    });
  }
  function bekerKaart(){
    var b = liga && liga.beker, gewonnen = 0;
    if (!b) return '';
    return '<div class="cb-kaart cb-bekerkaart"><div class="cb-rij"><h3>' + bekerIcoon(20) + ' Klassenbeker</h3><button type="button" class="cb-link" data-naar="beker">schema</button></div>' +
      (b ? '<p class="cb-klein" style="margin:0">' + (spoiler('beker') ? 'Je bekerwedstrijd is gespeeld. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(spoiler('beker'))) + '">Kijk hoe het afliep</button>' : bekerStatus(b)) + '</p>' : '') +
      '</div>';
  }
  /* ---------- de loting: pot voor pot komen de clubs uit een bol en schuiven ze naar hun poule ---------- */
  var lot = null;
  /* de muziek bij de onthulling (kerst-hymne.mp3). De slagen in de opname: licht uit, spot een, spot twee, de beker vertrekt, het koor zet in. */
  /* De opname is in tweeen geknipt: het begin (tot de muziek inzakt) en de finale. De finale begint tijdens de rondgang langs de poules,
     zo dat de grote klap (klap, in seconden) valt als 'De poules zijn compleet!' verschijnt. */
  var MUZ = { el: null, fin: null, licht: 0.2, spot1: 2.2, spot2: 3.2, weg: 4.2, koor: 5.2, klap: 14 };
  function lotMuziek(){ if (!MUZ.el){ try { MUZ.el = new Audio('kerst-hymne.mp3'); MUZ.el.preload = 'auto'; MUZ.el.load(); } catch (e){ MUZ.el = null; } } return MUZ.el; }
  function lotMuziekStop(){ try { if (MUZ.el) MUZ.el.pause(); if (MUZ.fin) MUZ.fin.pause(); } catch (e){} }
  document.addEventListener('click', function(e){ if (e.target.closest('#cbLoting') && liga && liga.kerst && liga.kerst.loting) startLoting(liga.kerst); });
  var bekerSoort = '', bekerRonde = -1, bekerAlles = false;
  document.addEventListener('click', function(e){ if (e.target.closest('#cbBekerAlles')){ bekerAlles = !bekerAlles; tekenBeker(); } });
  document.addEventListener('click', function(e){
    var s = e.target.closest('[data-bksoort]'), r = e.target.closest('[data-bkronde]');
    if (s){ bekerSoort = s.getAttribute('data-bksoort'); tekenBeker(); veegRand(); var n = document.querySelector('[data-bksoort="' + bekerSoort + '"]'); if (n) n.focus(); }
    if (r){ bekerRonde = +r.getAttribute('data-bkronde'); tekenBeker(); veegRand(); var m = document.querySelector('[data-bkronde="' + bekerRonde + '"]'); if (m) m.focus(); }
  });
  function oefenKaart(){
    var o = club.oefen && club.oefen.d === C.dagVan(nu()) ? club.oefen : null, over = Math.max(0, R.oefenPerDag - (o ? o.n || 1 : 0)), tegen = ((liga && liga.clubs) || []).filter(function(x){ return !x.jij && x.plek != null; });
    var info = (liga && liga.oefen) || {}, uitn = info.uitnodigingen || [], vz = info.verzoek;
    var kop = '<div class="cb-rij"><h3>Oefenwedstrijd</h3><span class="cb-klein">gratis</span></div>';
    /* uitnodigingen van klasgenoten */
    var binnen = over && uitn.length ? '<div class="cb-uitn">' + uitn.map(function(u){ return '<div class="cb-uitn-rij">' + C.clubLogo(u, 26) + '<span><b>' + esc(u.naam) + '</b> wil een oefenwedstrijd tegen je spelen' + (u.bij === 'verlenging' ? ', bij gelijkspel met verlenging en strafschoppen' : u.bij === 'strafschoppen' ? ', bij gelijkspel met strafschoppen' : '') + '.</span>' +
      '<div class="cb-uitn-knoppen"><button type="button" class="cb-knop cb-oker cb-smal" data-oefenja="' + esc(u.code) + '">Accepteren</button><button type="button" class="cb-knop cb-rand cb-smal" data-oefennee="' + esc(u.code) + '">Nee, bedankt</button></div></div>'; }).join('') + '</div>' : '';
    var wacht = over && vz ? '<p class="cb-klein cb-uitn-wacht">' + (vz.status === 'nee' ? esc(vz.naam) + ' heeft je uitnodiging afgewezen. Nodig een andere club uit.' : 'Je hebt ' + esc(vz.naam) + ' uitgenodigd. Zodra die accepteert, wordt de wedstrijd gespeeld; je ziet hem dan hier en bij Wedstrijd.') + '</p>' : '';
    /* (v609) elke oefenwedstrijd van vandaag een eigen regel met een eigen knop: de eerste blijft te kijken na de tweede */
    var vandaag = o ? (o.vorige && o.vorige.sleutel ? [o.vorige, o] : [o]) : [], meer = vandaag.length > 1;
    var uitslag = vandaag.map(function(w, i){
      var nog = ongezien({ s: 'oefen', sl: w.sleutel, t: w.t }), kijk = w.sleutel ? 'oefen:' + esc(w.sleutel) : 'oefen', welke = meer ? (i ? 'Tweede' : 'Eerste') + ' oefenwedstrijd: ' : '';
      return '<div class="cb-oefenrij"><p class="cb-klein" style="margin:0">' + (nog ? (welke || 'Je oefenwedstrijd ') + (welke ? 'tegen ' : 'tegen ') + esc(w.tegen) + (welke ? ', gespeeld.' : ' is gespeeld.')
        : welke + (welke ? '' : 'Vandaag ') + (w.u === 'w' ? 'gewonnen van ' : w.u === 'g' ? 'gelijkgespeeld tegen ' : 'verloren van ') + esc(w.tegen) + ': <b style="color:var(--ink)">' + w.voor + '-' + w.tegenGoals + '</b>' + (w.pens ? ' (' + w.pens[0] + '-' + w.pens[1] + ' na strafschoppen)' : w.verl ? ' (na verlenging)' : '') + '.') + '</p>' +
        '<button type="button" class="cb-knop ' + (nog ? 'cb-oker' : 'cb-rand') + '" data-kijk="' + kijk + '">' + (nog ? 'De wedstrijd kijken' : 'Terugkijken') + '</button></div>';
    }).join('') + (o ? '<p class="cb-klein" style="margin:0">' + (over ? 'Je kunt vandaag nog ' + over + ' oefenwedstrijd' + (over > 1 ? 'en' : '') + ' spelen.' : 'Morgen kun je weer oefenwedstrijden spelen.') + '</p>' : '');
    if (!over) return '<div class="cb-kaart cb-oefen">' + kop + uitslag + '</div>';
    if (!tegen.length) return '';
    /* die je net uitnodigde; (2.1) nog nooit gespeeld: een computerclub, die speelt meteen */
    var kies = tegen.filter(function(x){ return vz && vz.status === 'wacht' && vz.naam === x.naam; })[0] || tegen[0]; if (kan('2.1') && !club.oefenOoit) kies = tegen.filter(function(x){ return x.bot; })[0] || kies;
    return '<div class="cb-kaart cb-oefen">' + kop + uitslag + binnen + wacht + '<p class="cb-klein" style="margin:0">' + (o ? '' : 'Twee per dag tegen een club uit je divisie. ') + 'Kost geen fitheid en telt niet mee. Een klasgenoot moet eerst accepteren.</p>' +
      '<label class="cb-veld"><span>Tegen wie</span><select id="cbOefenTegen">' + tegen.map(function(x){ return '<option value="' + x.plek + '" data-naam="' + esc(x.naam) + '" data-bot="' + (x.bot ? 1 : 0) + '"' + (x === kies ? ' selected' : '') + '>' + esc(x.naam) + (x.bot ? ' (computerclub)' : '') + '</option>'; }).join('') + '</select></label>' +
      '<label class="cb-veld"><span>Bij gelijkspel</span><select id="cbOefenBij">' + [['', 'blijft het gelijk'], ['verlenging', 'verlenging, daarna strafschoppen'], ['strafschoppen', 'meteen strafschoppen']].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === oefenBij ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="cb-knop cb-oker" id="cbOefen">' + (kies.bot ? 'Speel de oefenwedstrijd' : 'Uitnodigen') + '</button></div>';
  }
  /* de knop past zich aan: uitnodigen (klasgenoot) of meteen spelen (computerclub) */
  var oefenBij = '';
  document.addEventListener('change', function(e){
    if (e.target.id === 'cbOefenBij'){ oefenBij = e.target.value; return; }
    if (e.target.id !== 'cbOefenTegen') return;
    var opt = e.target.options[e.target.selectedIndex], b = (e.target.closest('.cb-oefen') || document).querySelector('#cbOefen');
    if (b) b.textContent = opt && opt.getAttribute('data-bot') === '1' ? 'Speel de oefenwedstrijd' : 'Uitnodigen';
  });
  function naOefen(j, bericht){
    if (!j.club){ melding(j.fout || 'Dat lukte niet.'); return false; }
    club = j.club; if (j.liga){ liga = j.liga; zetLiga(); }
    if (j.gespeeld){ wed = null; wedKeuze = { oefen: true }; naar('wedstrijd'); }
    else { melding(bericht); naar(scherm, 'stil'); }
    return true;
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('#cbOefen'), ja = e.target.closest('[data-oefenja]'), nee = e.target.closest('[data-oefennee]');
    if (b){
      var kz = (b.closest('.cb-oefen') || document).querySelector('#cbOefenTegen'), opt = kz.options[kz.selectedIndex], bot = opt && opt.getAttribute('data-bot') === '1', tekst = b.textContent;
      b.disabled = true; b.textContent = bot ? 'De wedstrijd wordt gespeeld...' : 'Uitnodiging versturen...';
      api('/oefen', { plek: +kz.value, naam: opt ? opt.getAttribute('data-naam') || '' : '', bij: oefenBij }).then(function(j){
        if (!naOefen(j, j.verstuurd ? 'Uitnodiging verstuurd naar ' + j.verstuurd + '.' : '')){ b.disabled = false; b.textContent = tekst; }
      });
    } else if (ja || nee){
      (ja || nee).disabled = true;
      api(ja ? '/oefen-ja' : '/oefen-nee', { code: (ja || nee).getAttribute(ja ? 'data-oefenja' : 'data-oefennee') }).then(function(j){
        if (!naOefen(j, ja ? '' : 'Uitnodiging afgewezen.')) (ja || nee).disabled = false;
      });
    }
  });
  function rondes(){ return (liga && liga.rondes) || R.rondes; }
  /* (r3) hoeveel competitiewedstrijden jouw club dit seizoen speelt en al speelde, uit je eigen programma.
     Het seizoen duurt tot de grootste divisie klaar is (liga.rondes); vrije rondes en rondes van voor je club meedeed tellen niet. */
  /* (r3) de uitleg bij de tactiek: je eigen keuze, anders aan op een breed scherm */
  function tkUitlegAan(){ var v = ls('cb-tkuitleg'); return v ? v === 'aan' : window.innerWidth >= 1200; }
  function eigenRondes(l){
    var pr = ((l || liga) || {}).programma || [], eigen = pr.filter(function(r){ return !r.niet && !r.vrij; });
    return eigen.length ? { gesp: eigen.filter(function(r){ return !r.t; }).length, tot: eigen.length } : null;
  }
  /* een vriendschappelijke wedstrijd in een vrije ronde; staat de ronde verder dan dit seizoen, dan was het vorig seizoen */
  function vorigSeizoen(ronde){ var l = liga || {}; return ronde > (l.ronde || 0) + 1 && (l.seizoen || 1) > 1 ? l.seizoen - 1 : 0; }
  function vrijTekst(ronde){ var vs = vorigSeizoen(ronde); return 'Vriendschappelijk, speelronde ' + ronde + (vs ? ' van seizoen ' + vs : '') + ' (je was vrij)'; }
  /* de rivaal kiezen: een lijst met de clubs uit je divisie */
  function rivaalKeuze(){
    var el = $('cbRivaalKies'); if (!el) return;
    var kandidaten = ((liga && liga.clubs) || []).filter(function(x){ return !x.jij && !x.bot && x.plek != null; });
    el.hidden = false;
    el.innerHTML = '<label class="sronly" for="cbRivaalSel">Kies een club</label><select id="cbRivaalSel">' + kandidaten.map(function(x){ return '<option value="' + x.plek + '">' + esc(x.naam) + '</option>'; }).join('') + '</select><button type="button" class="cb-knop cb-oker cb-smal" id="cbRivaalOk">Dit is mijn rivaal</button>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#cbRivaalAnders')){ rivaalKeuze(); return; }
    var ok = e.target.closest('#cbRivaalOk'); if (!ok) return;
    ok.disabled = true;
    api('/rivaal', { plek: +$('cbRivaalSel').value, naam: ($('cbRivaalSel').options[$('cbRivaalSel').selectedIndex] || {}).text || '' }).then(function(j){ if (j.club){ club = j.club; melding('Je aartsrivaal is ' + club.rivaal.naam + '. Op naar de derby!'); tekenHuis(); } else { melding(j.fout || 'Dat lukte niet.'); ok.disabled = false; } });
  });
  /* wat kun je nu het beste doen? hoogstens drie dingen, het belangrijkste eerst */
  /* ---------- Clubbaas als app: op het beginscherm van je telefoon of laptop ---------- */
  var appVraag = null;
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); appVraag = e; if (club && scherm === 'huis' && !document.querySelector('.cb-appkaart')) naar('huis', 'stil'); });
  window.addEventListener('appinstalled', function(){ appVraag = null; ls('cb-app', 'ja'); var k = document.querySelector('.cb-appkaart'); if (k) k.remove(); });
  function alsApp(){ return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function isIos(){ return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function appKaart(){
    if (bordModus || alsApp() || ls('cb-app') === 'ja' || nu() - Number(ls('cb-app-weg') || 0) < 14 * 864e5) return '';
    if (!appVraag && !isIos()) return '';
    return '<div class="cb-kaart cb-appkaart"><div class="cb-rij"><div class="cb-appkop"><img src="/clubbaas-192.png" alt=""><h3>Clubbaas als app</h3></div><button type="button" class="cb-link" data-appweg="1">niet nu</button></div>' +
      '<p class="cb-klein" style="margin:0">Zet Clubbaas op je beginscherm. Dan open je je club met één tik.</p>' +
      (appVraag ? '<button type="button" class="cb-knop cb-oker" data-app="1">Installeren</button>' : '<p class="cb-klein" style="margin:0">Tik in Safari op <b>Delen</b> en kies <b>Zet op beginscherm</b>.</p>') + '</div>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-app]') && appVraag){
      var v = appVraag; appVraag = null;
      v.prompt(); v.userChoice.then(function(k){ if (k && k.outcome === 'accepted') ls('cb-app', 'ja'); naar(scherm, 'stil'); }).catch(function(){});
    }
    if (e.target.closest('[data-appweg]')){ ls('cb-app-weg', String(nu())); var k = document.querySelector('.cb-appkaart'); if (k) k.remove(); }
  });
  /* ---------- meldingen: een seintje voor de aftrap en voor de vragen van vandaag (server/push.js) ----------
     Alleen als de browser het kan (op een iPhone pas als Clubbaas op het beginscherm staat) en de server een sleutel heeft.
     In localStorage staat het adres van het abonnement van dit apparaat (cb-push). */
  function pushKan(){ return !bordModus && !!club && !!club.push && !!club.push.sleutel && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function pushStaatAan(){ return pushKan() && Notification.permission === 'granted' && !!ls('cb-push'); }
  function pushSleutel(){ var t = atob(club.push.sleutel.replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
  function meldKaart(){
    if (!pushKan() || Notification.permission === 'denied') return '';
    if (pushStaatAan()){
      var so = club.push.soort || {};
      return '<details class="cb-kaart cb-meldkaart"><summary>Meldingen staan aan op dit apparaat</summary>' +
        '<label class="cb-meldkeuze"><input type="checkbox" data-meldsoort="wed"' + (so.wed !== false ? ' checked' : '') + '><span>Een uur voor de aftrap, ook in de beker: tegen wie je speelt</span></label>' +
        '<label class="cb-meldkeuze"><input type="checkbox" data-meldsoort="vragen"' + (so.vragen !== false ? ' checked' : '') + '><span>Om half vijf, als je die dag nog geen vragen hebt gedaan</span></label>' +
        '<label class="cb-meldkeuze"><input type="checkbox" data-meldsoort="bod"' + (so.bod !== false ? ' checked' : '') + '><span>Als een andere club een bod doet op een van je spelers</span></label>' +
        '<button type="button" class="cb-link" data-meld="uit">Meldingen uitzetten op dit apparaat</button></details>';
    }
    if (nu() - Number(ls('cb-push-weg') || 0) < 14 * 864e5) return '';
    return '<div class="cb-kaart cb-appkaart cb-meldkaart"><div class="cb-rij"><div class="cb-appkop"><img src="/clubbaas-192.png" alt=""><h3>Meldingen van je club</h3></div><button type="button" class="cb-link" data-meld="weg">niet nu</button></div>' +
      '<p class="cb-klein" style="margin:0">Krijg een seintje een uur voor de aftrap. En om half vijf, als je die dag nog geen vragen hebt gedaan.</p>' +
      '<button type="button" class="cb-knop cb-oker" data-meld="aan">Meldingen aan</button></div>';
  }
  /* het abonnement bij de browser halen en naar de server brengen */
  function pushAbonneer(opnieuw){
    return navigator.serviceWorker.ready.then(function(reg){
      return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushSleutel() }).catch(function(f){
        /* een oud abonnement met een andere sleutel: eerst weg, dan opnieuw */
        if (opnieuw) throw f;
        return reg.pushManager.getSubscription().then(function(oud){ if (!oud) throw f; return oud.unsubscribe().then(function(){ return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushSleutel() }); }); });
      });
    }).then(function(sub){
      return api('/push', { sub: sub.toJSON() }).then(function(j){
        if (!j.ok){ return sub.unsubscribe().catch(function(){}).then(function(){ throw new Error(j.fout || 'Dat lukte niet.'); }); }
        ls('cb-push', sub.endpoint); if (j.soort) club.push.soort = j.soort;
      });
    });
  }
  /* een keer per bezoek: staat het aan, dan moet het abonnement er nog zijn (de browser kan het vernieuwen of weggooien) */
  var pushGekeken = false;
  function pushBijhouden(){
    if (pushGekeken || !pushStaatAan()) return;
    pushGekeken = true;
    navigator.serviceWorker.ready.then(function(reg){ return reg.pushManager.getSubscription(); }).then(function(sub){
      if (sub && sub.endpoint === ls('cb-push')) return;
      var oud = ls('cb-push');
      return pushAbonneer(true).then(function(){ if (oud && oud !== ls('cb-push')) api('/push', { uit: oud }); });
    }).catch(function(){});
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-meld]'); if (!b) return;
    var wat = b.getAttribute('data-meld');
    if (wat === 'weg'){ ls('cb-push-weg', String(nu())); var k = b.closest('.cb-meldkaart'); if (k) k.remove(); return; }
    if (wat === 'aan'){
      b.disabled = true;
      Promise.resolve(Notification.requestPermission()).then(function(mag){
        if (mag !== 'granted') throw new Error('Je hebt meldingen niet toegestaan. Je kunt het later nog aanzetten in de instellingen van je browser.');
        return pushAbonneer();
      }).then(function(){ melding('Meldingen staan aan op dit apparaat.'); if (scherm === 'huis') tekenHuis(); })
        .catch(function(f){ melding((f && f.message && /[.!]$/.test(f.message) ? f.message : '') || 'Meldingen aanzetten lukte niet op dit apparaat.'); if (scherm === 'huis') tekenHuis(); });
      return;
    }
    if (wat === 'uit'){
      var adres = ls('cb-push') || '';
      ls('cb-push', '');
      navigator.serviceWorker.ready.then(function(reg){ return reg.pushManager.getSubscription(); }).then(function(sub){ if (sub){ adres = sub.endpoint; return sub.unsubscribe(); } }).catch(function(){})
        .then(function(){ if (adres) api('/push', { uit: adres }); melding('Meldingen staan uit op dit apparaat.'); if (scherm === 'huis') tekenHuis(); });
    }
  });
  document.addEventListener('change', function(e){
    if (!e.target.matches || !e.target.matches('[data-meldsoort]')) return;
    var so = {};
    document.querySelectorAll('[data-meldsoort]').forEach(function(x){ so[x.getAttribute('data-meldsoort')] = x.checked; });
    api('/push', { soort: so }).then(function(j){ if (j.ok && club.push) club.push.soort = j.soort; else melding(j.fout || 'Dat lukte niet.'); });
  });
  /* ---------- de eerste stappen van een nieuwe club: vier dingen doen, dan een beloning (/startklaar) ----------
     Hoogstens twee weken, en minder dan 15 antwoorden. (2.1) Antwoorden tellen niet meer, weekdoel en oefenwedstrijd komen van de
     server, de knop voor de munten blijft 21 dagen. De rest onthoudt het apparaat (cb-start-<gemaakt>) */
  function startStaat(){
    var st = {}; try { st = JSON.parse(ls('cb-start-' + ((club && club.gemaakt) || '')) || '{}') || {}; } catch (e){ st = {}; }
    return st;
  }
  function startZet(wat){
    if (!club) return;
    var st = startStaat(); if (st[wat]) return;
    st[wat] = 1; ls('cb-start-' + (club.gemaakt || ''), JSON.stringify(st));
  }
  /* (r2) zolang Zo begin je loopt, staan de stappen in Wat nu? (startDeel) in plaats van in een eigen kaart */
  var startDeel = null;
  function startKaart(){
    startDeel = null;
    if (!club) return '';
    var st = startStaat(); if (st.weg) return '';
    var n21 = kan('2.1'), dagen = (nu() - (club.gemaakt || 0)) / 864e5;
    if (!club.gemaakt || (n21 ? club.startBeloond || dagen > 21 : (club.antwoorden || 0) >= 15 || dagen > 14)) return '';
    if ((club.antwoorden || 0) > 0) st.vraag = 1;
    if (club.oefen || club.oefenOoit || (club.nieuws || []).some(function(n){ return n.s === 'oefen'; })) st.oefen = 1;
    if (club.weekdoel && club.weekdoel.vak) st.doel = 1;
    if (n21){ st.oefen = club.oefenOoit ? 1 : 0; st.doel = club.doelOoit ? 1 : 0; }
    ls('cb-start-' + (club.gemaakt || ''), JSON.stringify(st));
    var l = liga || {}, bots = n21 && (l.clubs || []).some(function(x){ return !x.jij && x.bot && x.plek != null; }), stappen = [
      ['opst', 'Bekijk je elftal', 'Elf spelers staan al opgesteld. Kijk wie er speelt en kies je formatie.', 'Naar de opstelling', 'data-naar="opstelling"'],
      ['vraag', 'Beantwoord een vraag', 'Met goede antwoorden verdien je munten voor training, stadion en spelers.', 'Naar de vragen', 'data-naar="vragen"'],
      ['doel', 'Kies je weekdoel', 'Kies bij Vragen een vak voor deze week. Haal je het doel, dan krijgt je club een bonus.', 'Naar het weekdoel', 'data-naar="vragen"'],
      ['oefen', 'Speel een oefenwedstrijd', (bots ? 'Er staat een computerclub voor je klaar.' : 'Kies een tegenstander uit je divisie.') + ' Het kost geen fitheid en telt niet mee.', 'Naar de oefenwedstrijd', 'data-startoefen="1"']];
    var klaar = stappen.filter(function(x){ return st[x[0]]; }).length, eerst = stappen.filter(function(x){ return !st[x[0]]; })[0];
    if (eerst && dagen > 14) return '';
    if (!eerst) return '<div class="cb-kaart cb-start klaar"><div class="cb-rij"><h2>Je club staat</h2>' + (club.startBeloond ? '<button type="button" class="cb-knop cb-rand cb-smal" data-startweg="1">Sluiten</button>' : '<button type="button" class="cb-knop cb-oker cb-smal" data-startklaar="1">Haal ' + R.startBeloning + ' munten op</button>') + '</div>' +
      '<p class="cb-klein" style="margin:0">Je hebt de vier eerste stappen gedaan.' + (l.volgende && !l.vakantie ? (n21 ? ' Je volgende wedstrijd is ' : ' Je eerste wedstrijd is ') + tijdTekst(l.volgende) + '.' : '') + ' Onder Wat nu? staat steeds wat je het beste kunt doen.</p></div>';
    var lijst = '<ol class="cb-startlijst">' + stappen.map(function(x, i){
        var af = !!st[x[0]], nu_ = x === eerst;
        return '<li class="' + (af ? 'af' : nu_ ? 'nu' : '') + '"><span class="cb-startnr" aria-hidden="true">' + (af ? ic('\u2713', 'vink', 16) : i + 1) + '</span><div><b>' + x[1] + '</b>' + (af ? '<span class="sronly"> (gedaan)</span>' : '') + '<span class="cb-klein">' + x[2] + '</span>' +
          (af ? '' : '<button type="button" class="cb-knop ' + (nu_ ? 'cb-koraal' : 'cb-rand') + ' cb-smal" ' + x[4] + '>' + x[3] + '</button>') + '</div></li>';
      }).join('') + '</ol>';
    startDeel = { klaar: klaar, lijst: lijst };
    return '<div class="cb-kaart cb-start"><div class="cb-rij"><h2>Zo begin je</h2><span class="cb-klein">' + klaar + ' van 4 gedaan' + (club.startBeloond ? '' : ', daarna ' + R.startBeloning + ' munten') + ' · <button type="button" class="cb-link" data-startweg="1">overslaan</button></span></div>' + lijst + '</div>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#cbOefen') && !kan('2.1')) startZet('oefen');
    if (e.target.closest('[data-startweg]')){ startZet('weg'); if (scherm === 'huis') tekenHuis(); return; }
    var sk = e.target.closest('[data-startklaar]');
    if (sk){ sk.disabled = true; api('/startklaar', {}).then(function(j){ if (j.club){ club = j.club; tekenBalk(); melding('Je club krijgt ' + R.startBeloning + ' munten. Veel succes!'); } else { melding(j.fout || 'Dat lukte niet.'); sk.disabled = false; } if (scherm === 'huis') tekenHuis(); }); return; }
    if (e.target.closest('[data-startoefen]')){ var k = document.querySelector('#cb-huis .cb-oefen'); if (k){ var kd = k.closest('details'); if (kd) kd.open = true; k.scrollIntoView({ behavior: 'smooth', block: 'center' }); k.classList.add('cb-licht'); setTimeout(function(){ k.classList.remove('cb-licht'); }, 1800); var kn = k.querySelector('#cbOefen'); if (kn) kn.focus({ preventScroll: true }); } }
  });
  /* hoe maak je plek in een volle selectie? Verkopen als de markt open is, anders een groter trainingscomplex: [zin, knop, wat de knop doet] */
  function plekTip(){
    if (liga && liga.open) return ['Verkoop eerst een speler.', 'Naar Transfers', 'data-naar="transfers"'];
    var c = club.complex || 1; if (c < R.complexMax && R.selectieMax(c + 1) > R.selectieMax(c) && !club.jobs.some(function(j){ return j.wat === 'complex' || j.wat === 'stadion'; })) return ['De markt is dicht. Met een groter trainingscomplex krijg je twee plekken erbij.', 'Naar het complex', 'data-naar="training"'];
    return null;
  }
  function watNu(){
    var l = liga || {}, uit = [], z = basisZorgen(), sp = spoiler('competitie') || spoiler('beker');
    if (z.geschorst.length) uit.push(['schorst', 'In je basis staat een speler die niet kan spelen: ' + esc(z.geschorst[0].naam) + ' is ' + redenLang(z.geschorst[0]) + '.', 'Beste elf kiezen', 'data-huisbeste="1"']);
    else if (z.scheef.length) uit.push(['scheef', esc(z.scheef[0].s.naam) + ' staat niet op zijn eigen plek: een ' + esc(ROLNAAM(z.scheef[0].s)) + ' als ' + esc(LINIE[z.scheef[0].p.pos]) + (z.scheef.length > 1 ? ', en nog ' + (z.scheef.length - 1) + ' andere' : '') + '. Dat kost kracht.', 'Beste elf kiezen', 'data-huisbeste="1"']);
    else if (z.moe.length) uit.push(['moe', esc(z.moe[0].naam) + (z.moe.length > 1 ? ' en nog ' + (z.moe.length - 1) : '') + ' ' + (z.moe.length > 1 ? 'zijn' : 'is') + ' bij de aftrap erg moe.', 'Beste elf kiezen', 'data-huisbeste="1"']);
    if (sp) uit.push(['kijk', 'Je ' + (sp.wat || (sp.s === 'beker' ? 'bekerwedstrijd' : 'wedstrijd') + ' tegen ' + esc(sp.tegen)) + ' is gespeeld.', 'Kijk hem terug', 'data-kijk="' + esc(wedSleutel(sp)) + '"']);
    /* (v739) het beoordelingsgesprek van de manager staat open (na een toernooi). (r2) Ook voor een nieuwe club, maar dan
       als rustige taak onderaan: wie net begint, heeft nog weinig om op terug te kijken. */
    var clubNieuw = !!startDeel || (club.gemaakt && nu() - club.gemaakt < 3 * 864e5);
    if (club.gesprek && club.gesprek.open) uit.push(['gesprek', clubNieuw ? 'Je beoordelingsgesprek als manager staat open' + gesprekTot() + '. Speel eerst een paar dagen, dan heb je meer om op terug te kijken: +' + munt(R.gesprekMunten) + ' munten.' : 'Tijd voor je beoordelingsgesprek als manager. Kijk terug op hoe je je club leidde en kies een leerdoel: +' + munt(R.gesprekMunten) + ' munten.', 'Gesprek voeren', 'data-gesprek="1"']);
    /* (2.0) klaar bij het dagminimum; wat daarboven nog kan, staat bij 'Als je nog tijd hebt' */
    if ((club.dag || 0) < R.dagMinimum) uit.push(['vragen', 'Verdien vandaag ' + R.dagMinimum + ' munten met vragen: nog ' + (R.dagMinimum - (club.dag || 0)) + ' te gaan.', 'Vragen beantwoorden', 'data-naar="vragen"']);
    else if ((club.dag || 0) < R.dagMax) uit.push(['meer', 'Met vragen kun je vandaag nog ' + (R.dagMax - (club.dag || 0)) + ' munten extra verdienen.', 'Vragen beantwoorden', 'data-naar="vragen"']);
    { var lr = club.leerRec; if (lr && lr.vorig && lr.week <= lr.vorig) uit.push(['beter', 'Nog ' + (lr.vorig - lr.week + 1) + ' goede ' + (lr.vorig - lr.week + 1 === 1 ? 'antwoord' : 'antwoorden') + ' en je bent beter dan vorige week (' + lr.vorig + ').', 'Vragen beantwoorden', 'data-naar="vragen"']); }
    /* leesvragen in de krant die je nog niet beantwoord hebt: munten bovenop het dagmaximum */
    { var lvIds = l.krant ? zonderLente(l.krant).filter(function(x){ return x.lv && x.id; }).map(function(x){ return x.id; }) : (l.krantLv || []), gel = club.gelezen || [];
      var lvOver = lvIds.filter(function(id){ return !gel.some(function(x){ return x.id === id; }); }).length;
      if (lvOver > 0) uit.push(['lees', 'In de krant ' + (lvOver === 1 ? 'staat nog 1 leesvraag' : 'staan nog ' + lvOver + ' leesvragen') + ': tot ' + munt(lvOver * R.leesGoed) + ' munten extra, bovenop je dagmaximum.', 'Naar de krant', 'data-naar="krant"']); }
    if (club.jeugddag){
      /* de knop opent altijd de talenten: dan zie je ook wie je kunt missen. tot is een moment, dus de dag ervoor is de laatste hele dag */
      var jp = club.jeugddag.plek, jTot = ' tot en met ' + dagNaam(C.dagVan(club.jeugddag.tot - 864e5)) + '.';
      uit.push(['jeugddag', 'Jeugddag! Vier talenten willen bij je club' + (!jp ? ', maar je selectie is vol. Ze wachten tot je plek hebt.' : jp === 1 ? '. Je hebt maar één plek, dus je kunt er één kiezen. Wil je er twee? Maak dan eerst plek. Kiezen kan' + jTot : '. Kies er twee,' + jTot), 'Talenten bekijken', 'data-jeugddag="1"']);
    }
    /* op tijd plek maken: na speelronde 2 gaat de markt dicht */
    if (!club.jeugddag && club.jeugdStraks && club.jeugdStraks.plek < 2 && plekTip()) uit.push(['plek', 'Op ' + dagNaam(C.dagVan(club.jeugdStraks.op)) + ' is de jeugddag. Je hebt nu ' + (club.jeugdStraks.plek ? 'maar één plek' : 'nog geen plek') + ' voor je twee talenten. ' + plekTip()[0], plekTip()[1], plekTip()[2]]);
    var pw = club.persWed, pg = club.pers; if (kan('2.2') && !(pg && pw && pg.ronde === pw.ronde && pg.div === l.div) && persKaart()) uit.push(['pers', 'De pers wil weten wat je van je laatste wedstrijd vond.', 'Reageren', 'data-persnaar="1"']);
    if (club.bod) uit.push(['bod', esc(club.bod.club) + ' biedt ' + munt(club.bod.prijs) + ' munten op ' + esc(club.bod.naam) + '.', 'Bekijk het bod', 'data-naar="transfers" data-job="selectie"']);
    if (l.vs && l.vs.in) uit.push(['vs', l.vs.in === 1 ? 'Een andere club wil een van je spelers kopen of huren.' : l.vs.in + ' voorstellen van andere clubs voor je spelers.', 'Bekijk het voorstel', 'data-naar="transfers" data-job="andere"']);
    /* een uitnodiging voor een oefenwedstrijd van een klasgenoot: meteen accepteren kan hier ook */
    { var oo = club.oefen && club.oefen.d === C.dagVan(nu()) ? club.oefen : null, oefOver = R.oefenPerDag - (oo ? oo.n || 1 : 0), un = ((l.oefen || {}).uitnodigingen || []);
      if (un.length && oefOver > 0) uit.push(['oefen', esc(un[0].naam) + ' nodigt je uit voor een oefenwedstrijd' + (un.length > 1 ? ' (en nog ' + (un.length - 1) + ' ' + (un.length > 2 ? 'andere clubs' : 'andere club') + ')' : '') + '. Hij telt niet mee en kost geen fitheid.', 'Accepteren', 'data-oefenja="' + esc(un[0].code) + '"']); }
    if (l.vs && l.vs.tegen) uit.push(['tegen', 'Je kreeg een tegenbod op je voorstel.', 'Bekijk het tegenbod', 'data-naar="transfers" data-job="andere"']);
    if (l.voorspel && l.voorspel.wedstrijden.length && l.voorspel.wedstrijden.some(function(w){ return !w.k; })) uit.push(['voorspel', 'Voorspel de uitslagen van ronde ' + l.voorspel.ronde + ' en verdien munten.', 'Voorspellen', kan('2.2') ? 'data-naar="wedstrijd" data-job="voorspel"' : 'data-naar="stand"']);
    { var ex = elfTaak(); if (ex) uit.push(ex); }
    if (!club.doel && doelKanNu()) uit.push(['doel', 'Kies een doel voor dit seizoen. Zo win je met je club, ook als je niet elke wedstrijd wint. Kiezen kan ' + doelTotTekst() + '.', 'Doel kiezen', 'data-doelnaar="1"']);
    var vrij = R.trainingen(club.complex) - club.jobs.filter(function(j){ return /^tr\./.test(j.wat); }).length;
    if (vrij > 0) uit.push(['training', 'Er ' + (vrij === 1 ? 'is een trainingsveld' : 'zijn ' + vrij + ' trainingsvelden') + ' vrij.', kan('2.2') ? 'Naar Bouwen' : 'Naar de training', 'data-naartraining="1"']);
    /* (r2) eerst wat haast heeft: je elftal, terugkijken, biedingen, dan wat een einddatum heeft (voorspellen, je doel). Krant en training het laatst. */
    var RANG = { schorst: 0, scheef: 0, moe: 0, kijk: 1, jeugddag: 1.5, gesprek: clubNieuw ? 20 : 2, plek: 2.5, bod: 3, tegen: 3, vs: 3, oefen: 4, voorspel: 5, doel: 5, vragen: 6, meer: 7, beter: 7, lees: 8, elfjaar: 6.5, training: 9 }, EXTRA = ['meer', 'beter', 'lees', 'training', 'pers', 'elfjaar'];
    uit = uit.map(function(x, i){ return [x, i]; }).sort(function(a, b){ var ra = RANG[a[0][0]], rb = RANG[b[0][0]]; return ((ra == null ? 10 : ra) - (rb == null ? 10 : rb)) || a[1] - b[1]; }).map(function(a){ return a[0]; });
    /* wat je deze ronde al gedaan hebt: taken die eerder op de lijst stonden en nu weg zijn, krijgen een vinkje */
    var ronde = (l.tegen && l.tegen.ronde) || ((l.ronde || 0) + 1), sl = 'cb-watnu-' + (club.id || ''), sleutel = (l.seizoen || 1) + ':' + ronde, bewaard = null;
    try { bewaard = JSON.parse(ls(sl) || 'null'); } catch (e){ bewaard = null; }
    if (!bewaard || bewaard.k !== sleutel) bewaard = { k: sleutel, ids: [] };
    var los = uit.filter(function(x){ return EXTRA.indexOf(x[0]) >= 0; }), alles = uit;
    uit = uit.filter(function(x){ return EXTRA.indexOf(x[0]) < 0; });
    var nu_ = uit.map(function(x){ return x[0]; });
    nu_.forEach(function(id){ if (bewaard.ids.indexOf(id) < 0) bewaard.ids.push(id); });
    ls(sl, JSON.stringify(bewaard));
    var klaar = bewaard.ids.filter(function(id){ return nu_.indexOf(id) < 0 && WATNU_KLAAR[id] && (id !== 'plek' || (club.jeugdStraks || club.jeugddag || { plek: 0 }).plek >= 2) && EXTRA.indexOf(id) < 0; });
    var totaal = klaar.length + uit.length, groei = vooruitgang(), laterK = vensterKaartjes(), gesprekken = club.gesprek && club.gesprek.lijst.length ? '<button type="button" class="cb-link" data-gesprek="1">mijn gesprekken</button>' : '';
    var taak = function(x){ return '<li><span>' + x[1] + '</span><button type="button" class="cb-knop cb-rand cb-smal" ' + x[3] + '>' + x[2] + '</button></li>'; };
    var meerLijst = function(l, woord){ return l.length ? '<details class="cb-watnu-meer"><summary>Nog ' + l.length + ' ' + woord + '</summary><ul>' + l.map(taak).join('') + '</ul></details>' : ''; };
    var tijdOver = los.length ? '<details class="cb-watnu-meer cb-watnu-extra"' + (uit.length ? '' : ' open') + '><summary>Als je nog tijd hebt</summary><ul>' + los.map(taak).join('') + '</ul></details>' : '';
    /* (r2) een nieuwe club: een begeleider. Wat nu? begint met de eerste stappen, de rest staat ingeklapt eronder, zonder teller. */
    if (startDeel){
      /* wat echt haast heeft (je elftal, een wedstrijd terugkijken, een bod) blijft ook nu zichtbaar */
      var dringend = alles.filter(function(x){ return RANG[x[0]] != null && RANG[x[0]] <= 3; }), rustig = alles.filter(function(x){ return dringend.indexOf(x) < 0; });
      return '<div class="cb-kaart cb-watnu cb-watnu-start"><div class="cb-rij"><h3>Wat nu? <span class="cb-watnu-sub">Zo begin je</span></h3><span class="cb-klein">' + startDeel.klaar + ' van 4 gedaan' + (club.startBeloond ? '' : ', daarna ' + R.startBeloning + ' munten') + ' · <button type="button" class="cb-link" data-startweg="1">overslaan</button></span></div>' + laterK +
        startDeel.lijst +
        '<div class="cb-watnu-startvoet"><button type="button" class="cb-knop cb-rand cb-smal" data-rondleiding="1">Rondleiding (1 minuut)</button>' + gesprekken + '</div>' +
        (dringend.length ? '<ul class="cb-watnu-dringend">' + dringend.map(taak).join('') + '</ul>' : '') +
        meerLijst(rustig, rustig.length === 1 ? 'ander ding' : 'andere dingen') + groei + '</div>';
    }
    var kop = '<div class="cb-rij"><h3>Wat nu?</h3>' + (gesprekken ? '<span class="cb-watnu-links">' + gesprekken + '</span>' : '') + '</div>';
    var tel = totaal >= 2 ? '<div class="cb-watnu-tel"><span>Deze speelronde: <b>' + klaar.length + ' van ' + totaal + '</b> taken klaar</span><span class="cb-watnu-meter" role="img" aria-label="' + klaar.length + ' van ' + totaal + ' taken klaar"><i style="width:' + Math.round(100 * klaar.length / totaal) + '%"></i></span></div>' : '';
    var vinkjes = klaar.length ? '<ul class="cb-watnu-klaar" aria-label="Al gedaan">' + klaar.slice(0, 5).map(function(id){ return '<li><i aria-hidden="true">' + ic('\u2713', 'goed', 20) + '</i>' + WATNU_KLAAR[id] + '</li>'; }).join('') + '</ul>' : '';
    if (!uit.length) return '<div class="cb-kaart cb-watnu rustig">' + kop + tel + '<p class="cb-watnu-groot">' + (klaar.length ? 'Klaar voor vandaag!' : 'Alles staat klaar voor de volgende wedstrijd.') + '</p>' + laterK +
      '<p class="cb-klein" style="margin:0">' + (l.tegen && l.tegen.naam && (l.tegen.tijd || l.volgende) ? 'Je volgende wedstrijd is ' + tijdTekst(l.tegen.tijd || l.volgende) + ' uur, tegen ' + esc(l.tegen.naam) + '. ' : '') + 'Tot dan kun je de krant lezen of een oefenwedstrijd spelen.</p>' + tijdOver + groei + vinkjes + '</div>';
    /* (r2) de eerste taak groot, drie eronder, de rest ingeklapt: samen zoveel als de teller zegt. Het gesprek van een nieuwe club is nooit een rood vlak. */
    var eerst = uit[0], stil = eerst[0] === 'gesprek' && clubNieuw;
    return '<div class="cb-kaart cb-watnu">' + kop + tel + '<div class="cb-watnu-eerst' + (stil ? ' stil' : '') + '"><p class="cb-watnu-groot">' + eerst[1] + '</p><button type="button" class="cb-knop ' + (stil ? 'cb-rand' : 'cb-koraal') + '" ' + eerst[3] + '>' + eerst[2] + '</button></div>' + laterK +
      (uit.length > 1 ? '<ul>' + uit.slice(1, 4).map(taak).join('') + '</ul>' : '') + meerLijst(uit.slice(4), uit.length - 4 === 1 ? 'andere taak' : 'andere taken') + tijdOver + groei + vinkjes + '</div>';
  }
  /* (r2) tot wanneer het open gesprek loopt (21 dagen vanaf de start) */
  function gesprekTot(){
    var o = club.gesprek && club.gesprek.open, g = o && (C.GESPREKKEN || []).filter(function(x){ return x.id === o.id; })[0];
    return g ? ' tot en met ' + dagNaam(C.dagVan(Date.parse(g.vanaf) + 20 * 864e5)) : '';
  }
  var ROLNAAM = function(s){ return (C.ROLLEN[rol(s)] || ['speler'])[0]; };
  var WATNU_KLAAR = { plek: 'Plek gemaakt voor je talenten', jeugddag: 'Talenten gekozen op de jeugddag', gesprek: 'Beoordelingsgesprek gevoerd', scheef: 'Iedereen staat op zijn eigen plek', beter: 'Beter dan vorige week', schorst: 'Je elftal kan spelen', moe: 'Je elftal is fit genoeg', kijk: 'Wedstrijd teruggekeken', vragen: 'Munten van vandaag verdiend', lees: 'Leesvragen in de krant beantwoord', bod: 'Bod op je speler afgehandeld', vs: 'Voorstel afgehandeld', oefen: 'Uitnodiging voor een oefenwedstrijd beantwoord', tegen: 'Tegenbod afgehandeld', voorspel: 'Uitslagen voorspeld', doel: 'Seizoensdoel gekozen', training: 'Trainingsvelden bezet' };
  /* (v717) na een vakantie mag je je seizoensdoel een keer bijstellen (club.doelWinter, de server houdt het bij) */
  function doelKanNu(){ return R.doelKan(club.szRonde, nu()) || !!club.doelWinter; }
  function doelTotTekst(){
    var winter = doelKanNu() && !R.doelKan(club.szRonde, nu());
    return winter ? 'na de vakantie nog een keer, tot en met ' + dagNaam(club.doelWinter.tot) : R.doelOpenTot && C.dagVan(nu()) <= R.doelOpenTot ? 'tot en met ' + doelDag() : 'tot en met speelronde ' + R.doelTot;
  }
  function dagNaam(d){ var t = new Date(d + 'T12:00:00Z'); return ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][t.getUTCDay()] + ' ' + t.getUTCDate() + ' ' + ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][t.getUTCMonth()]; }
  /* (v717) jouw vooruitgang: goede antwoorden deze week tegen vorige week en je records. Een ranglijst motiveert vooral de
     top; dit is een wedstrijd tegen jezelf. */
  function vooruitgang(){
    var r = club.leerRec; if (!r || (!r.week && !r.vorig && !r.weekBest)) return '';
    /* achter op vorige week: dat zegt de regel eronder in Wat nu al, met een knop */
    var verschil = r.vorig != null && r.week > r.vorig ? '<em class="op">+' + (r.week - r.vorig) + ' t.o.v. vorige week</em>' : '';
    var regel = r.weekGrens && r.week <= r.weekGrens ? 'Meer dan ' + r.weekGrens + ' goed deze week is een nieuw record: +' + R.recordMunten + ' munten.' : r.weekGrens && r.week > r.weekGrens ? 'Nieuw weekrecord gehaald!' : '';
    /* (r2) onder de taken, als een regel; de vier getallen klappen open */
    return '<div class="cb-groei"><details><summary><span class="cb-groei-kop"><b>' + r.week + '</b> goed deze week ' + verschil + '</span><span class="cb-groei-kort">beste week ' + r.weekBest + ' · langste reeks ' + r.reeksBest + '</span></summary>' +
      '<div class="cb-groei-cijfers"><span><small>vorige week</small><b>' + (r.vorig == null ? '–' : r.vorig) + '</b></span><span><small>beste week</small><b>' + r.weekBest + '</b></span>' +
      '<span><small>vandaag</small><b>' + r.dag + '</b></span><span><small>langste reeks</small><b>' + r.reeksBest + '</b></span></div></details>' +
      (club.knie && !kan('2.2') ? '<p class="cb-groei-regel">Je hebt ' + club.knie + (club.knie === 1 ? ' vraag' : ' vragen') + ' die je eerst fout had nu echt onder de knie.</p>' : '') +
      (regel ? '<p class="cb-groei-regel">' + regel + '</p>' : '') + '</div>';
  }
  /* het seizoensdoel: kiezen tot en met ronde doelTot, daarna een strook met de stand en waar je doel ligt */
  var doelKies = false;
  function doelDag(){ var t = new Date(R.doelOpenTot + 'T12:00:00Z'); return ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][t.getUTCDay()] + ' ' + t.getUTCDate() + ' ' + ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][t.getUTCMonth()]; }
  function doelKaart(){
    var l = liga || {}, stand = l.clubs || [], van = stand.length || R.perDivisie, d = club.doel, kan = doelKanNu();
    var winter = kan && !R.doelKan(club.szRonde, nu());
    var totTekst = doelTotTekst();
    if (!d && !kan) return '';
    /* wat de tussenstappen al opleverden: bij een ander doel gaat dat van de beloning af. Een stap die nog verklapt hoe je wedstrijd afliep, telt niet mee */
    var sp = spoiler('competitie'), al = d && d.st ? d.st.reduce(function(a, s){ return a + (s.ok && !stapDicht(s, sp) ? s.m : 0); }, 0) : 0;
    if (!d || doelKies){
      return '<div class="cb-kaart cb-doelkaart" id="cbDoel"><div class="cb-rij"><h3>Kies je seizoensdoel</h3>' + (d ? '<button type="button" class="cb-link" data-doelterug="1">annuleren</button>' : '') + '</div>' +
        (C.updateAan('2.4', nu()) ? '<p class="cb-klein" style="margin:0">Kies wat bij je club past. Onderweg verdien je al munten met drie tussenstappen. Kiezen of wijzigen kan ' + totTekst + '.' + (al ? ' Je kreeg al ' + munt(al) + ' munten, die zijn er bij elk doel al af.' : '') + '</p>' :
        '<p class="cb-klein" style="margin:0"><b>Je seizoensdoel is hoe jij wint met je club.</b> Niet elke club kan kampioen worden. Kies een doel dat bij je club past: haal je het, dan heb je je seizoen gewonnen en krijg je munten, ook als je onderweg wedstrijden verliest. Hoe moeilijker, hoe meer. Kiezen of wijzigen kan ' + totTekst + '.</p>') +
        '<div class="cb-doelkeus">' + C.DOELEN.map(function(x){ var g = C.doelGrens(x[0], van), aan = d && d.k === x[0];
          return '<button type="button" class="cb-doelknop' + (aan ? ' aan' : '') + '" data-doel="' + x[0] + '"' + (aan ? ' aria-pressed="true"' : '') + '><b>' + esc(x[1]) + '</b><span>' + (g === 1 ? 'eerste plek' : 'bij de eerste ' + g) + '</span><em>+' + munt(Math.max(0, x[3] - al)) + '</em></button>'; }).join('') + '</div></div>';
    }
    var x = C.doel(d.k), g = C.doelGrens(d.k, van), mi = stand.findIndex(function(c){ return c.jij; }), plek = mi + 1, ik = stand[mi];
    var bezig = stand.some(function(c){ return (c.w || 0) + (c.g || 0) + (c.v || 0) > 0; }), toon = bezig && !sp && plek > 0;
    var cellen = '';
    for (var i = 1; i <= van; i++) cellen += '<i class="' + (i <= g ? 'zone' : '') + (toon && i === plek ? ' jij' : '') + '"' + (toon && i === plek ? ' title="Hier sta jij"' : '') + '>' + i + '</i>';
    var grensClub = stand[g - 1], achter = toon && grensClub && ik ? grensClub.p - ik.p : 0;
    var tekst = !toon ? (sp ? 'Kijk eerst je laatste wedstrijd terug, dan zie je hier waar je staat.' : 'Na de eerste speelronde zie je hier waar je staat.')
      : plek <= g ? '<b class="cb-doelok">Op koers.</b> Je staat ' + plek + 'e' + (g > 1 ? ' en je wilt bij de eerste ' + g + ' eindigen' : '') + '.' + (stand[g] && ik ? ' Je hebt ' + (ik.p - stand[g].p) + (ik.p - stand[g].p === 1 ? ' punt' : ' punten') + ' voorsprong op de eerste club eronder.' : '')
      : '<b class="cb-doelnog">Nog ' + (plek - g) + (plek - g === 1 ? ' plek' : ' plekken') + ' omhoog.</b> Je staat ' + plek + 'e' + (achter > 0 ? ', ' + achter + (achter === 1 ? ' punt' : ' punten') + ' achter de ' + g + 'e plek' : '') + '.';
    return '<div class="cb-kaart cb-doelkaart" id="cbDoel"><div class="cb-rij"><h3>Seizoensdoel: ' + esc(x[1].toLowerCase()) + '</h3>' + (kan ? '<button type="button" class="cb-link" data-doelwijzig="1">wijzigen</button>' : '') + '</div>' +
      '<div class="cb-doelstrook" role="img" aria-label="Stand met ' + van + ' plekken; je doel is plek 1' + (g > 1 ? ' tot en met ' + g : '') + (toon ? '; je staat ' + plek + 'e' : '') + '">' + cellen + '</div>' +
      '<p class="cb-doeltekst">' + tekst + '</p>' + (d.st ? stappenLijst(d, sp) + '<p class="cb-klein cb-doelrest">' + (d.rest ? 'Haal je je doel, dan krijg je nog <b>' + munt(d.rest) + ' munten</b>.' : d.st.some(function(s){ return s.m && (!s.ok || stapDicht(s, sp)); }) ? 'De munten van dit doel zitten in je tussenstappen.' : 'Alle munten van dit doel heb je al.') + (kan ? ' Wijzigen kan ' + totTekst + '.' : '') + '</p></div>' : '<p class="cb-doelwin">Zo win jij dit seizoen: ' + esc(x[2].charAt(0).toLowerCase() + x[2].slice(1)).replace(/\.$/, '') + '. Een verloren wedstrijd is niet erg, zolang je je doel maar haalt.</p>' +
      '<span class="cb-klein">Haal je het, dan krijg je ' + munt(x[3]) + ' munten.' + (kan ? ' Past een ander doel beter bij je club? Wijzigen kan ' + totTekst + '.' : '') + '</span></div>');
  }
  /* (2.4) de drie tussenstappen: wat gehaald is, blijft staan. Goals en punten wachten tot je de laatste wedstrijd hebt gekeken */
  function stapDicht(s, sp){
    /* de vroegste wedstrijd die nog niet bekeken is: alles van daarna blijft dicht */
    return sp && s.s !== 'goed' && (!s.ok || s.ok >= Math.min.apply(null, (club.nieuws || []).filter(function(n){ return ongezien(n) && n.s !== 'oefen'; }).map(function(n){ return n.t; })) - 6e4);
  }
  function stappenLijst(d, sp){
    return '<ol class="cb-stappen" aria-label="Drie tussenstappen">' + d.st.map(function(s, i){
      var dicht = stapDicht(s, sp), klaar = s.ok && !dicht, tekst = C.doelStapTekst(s.s, s.n, s.na);
      return '<li class="' + (klaar ? 'klaar' : '') + '"><i aria-hidden="true">' + (klaar ? ic('&#10003;', 'vink', 16) : i + 1) + '</i><span><b>' + esc(tekst.charAt(0).toUpperCase() + tekst.slice(1)) + '</b><small>' + (klaar ? 'gehaald' : dicht ? 'kijk eerst je wedstrijd' : s.h + ' van ' + s.n) + '</small></span>' +
        (s.m ? '<em' + (klaar ? ' class="binnen"' : '') + '>+' + munt(s.m) + '<span class="sronly"> munten' + (klaar ? ', gekregen' : '') + '</span></em>' : '') + (klaar || dicht ? '' : '<u class="cb-meter" aria-hidden="true"><i style="width:' + (100 * s.h / s.n).toFixed(0) + '%;background:#EA9836"></i></u>') + '</li>';
    }).join('') + '</ol>';
  }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-doelterug]')){ doelKies = false; tekenHuis(); } });
  /* je elftal in een oogopslag: wie er in de basis staat, hoe sterk en hoe fit (nu en bij de aftrap) */
  function elftalKaart(){
    var t = club, b = t.basis.map(speler).filter(Boolean), z = basisZorgen();
    var kw = b.length ? Math.round(b.reduce(function(a, s){ return a + s.kw; }, 0) / b.length) : 0;
    var fNu = selectieFit(), fAf = b.length ? Math.round(b.reduce(function(a, s){ return a + fitAftrap(s); }, 0) / b.length) : 100;
    var talent = t.spelers.some(function(s){ return s.jeugd && s.kw < s.pot; }), nog = R.jeugdVraagPer - (t.talentV || 0);
    return '<div class="cb-kaart cb-elftal"><div class="cb-rij"><h3>Je elftal</h3><button type="button" class="cb-link" data-naar="opstelling">opstelling</button></div>' +
      '<div class="cb-elftal-gz" aria-hidden="true">' + b.map(function(s){ return gezicht(s.naam, 26, s.pos); }).join('') + '</div>' +
      '<div class="cb-elftal-cijfers"><div><b>' + kw + '</b><span>kwaliteit van je basis</span></div><div><b>' + fAf + '%</b><span>fit bij de aftrap' + (fNu < fAf ? ' (nu ' + fNu + '%)' : '') + '</span></div><div><b>' + t.spelers.length + '</b><span>van ' + R.selectieMax(t.complex) + ' spelers</span></div></div>' +
      '<div class="cb-meter" role="img" aria-label="Fit bij de aftrap: ' + fAf + ' procent"><i style="width:' + fAf + '%;background:' + fitKleur(fAf) + '"></i></div>' +
      (z.geschorst.length ? '<p class="cb-elftal-let">' + z.geschorst.map(function(s){ return esc(s.naam) + ' is ' + redenLang(s); }).join('. ') + '.</p>' : z.scheef.length ? '<p class="cb-elftal-let">' + (z.scheef.length === 1 ? esc(z.scheef[0].s.naam) + ' staat niet op zijn eigen plek.' : z.scheef.length + ' spelers staan niet op hun eigen plek.') + '</p>' : z.moe.length ? '<p class="cb-elftal-let">' + z.moe.length + (z.moe.length > 1 ? ' basisspelers zijn' : ' basisspeler is') + ' bij de aftrap erg moe.</p>' : '') +
      (kan('2.3') && t.volgt ? talentRegel(t, nog) : talent ? '<p class="cb-klein" style="margin:0"><i class="cb-talent">talent</i> Nog ' + nog + (nog === 1 ? ' goed antwoord' : ' goede antwoorden') + ' tot je talent een punt groeit.</p>' : '') +
      '<button type="button" class="cb-knop cb-rand cb-smal" data-huisbeste="1">Beste elf kiezen</button></div>';
  }
  /* (2.3) het talent dat je volgt, op de kaart Je elftal. Is hij weg of volgroeid, dan vraagt de regel vriendelijk om een ander;
     de teller tot de volgende groei loopt door, dus je raakt niets kwijt */
  function talentRegel(t, nog){
    var v = t.volgt, s = v.id && speler(v.id), meer = t.spelers.filter(function(x){ return x.jeugd && x.pot > x.kw && !x.huur; }).length;
    if (s) return '<div class="cb-volgt">' + gezicht(s.naam, 38, s.pos) + '<div><b>Je volgt <button type="button" class="cb-spnaam" data-spkaart="' + esc(s.id) + '" data-spbron="eigen" title="Bekijk de spelerskaart van ' + esc(s.naam) + '">' + esc(s.naam) + '</button></b><small>Kwaliteit ' + s.kw + ', kan ' + s.pot + ' worden. Nog ' + nog + (nog === 1 ? ' goed antwoord' : ' goede antwoorden') + ' tot hij groeit.</small></div>' + (meer > 1 ? '<button type="button" class="cb-link" data-cstkies="1">wissel</button>' : '') + '</div>';
    if (!meer) return '';
    return '<div class="cb-volgt cb-volgtkies"><p>' + (v.uit === 'klaar' ? esc(v.naam) + ' is volgroeid. Mooi gedaan! Kies een nieuw talent om te volgen.' : v.uit === 'weg' ? esc(v.naam) + ' speelt nu niet bij je club. Kies een ander talent, je raakt niets kwijt.' : 'Volg een talent. Hij groeit dan als eerste van je goede antwoorden.') + '</p><button type="button" class="cb-knop cb-blauw cb-smal" data-cstkies="1">Kies een talent</button></div>';
  }
  /* Jouw seizoen en Volg een talent staan in een eigen bestand. f krijgt CBSEIZOEN, of niets als het laden mislukt */
  var seizoenWacht = null;
  function metSeizoen(f){
    if (!bijKlaar(['avatar'])) return metBij(['avatar'], function(){ metSeizoen(f); });   /* (snel, stap 5) */
    if (window.CBSEIZOEN) return f(window.CBSEIZOEN); if (seizoenWacht){ seizoenWacht.push(f); return; }
    seizoenWacht = [f]; var el = document.createElement('script'); el.src = 'clubbaas-seizoen.js';
    el.onload = el.onerror = function(){ var w = seizoenWacht; seizoenWacht = null; if (!window.CBSEIZOEN) el.remove(); w.forEach(function(g){ g(window.CBSEIZOEN); }); };
    document.head.appendChild(el);
  }
  /* de aanloop naar seizoen 2 (C.HYPE): de trailer, de indelingsshow en de slotdag staan in een eigen bestand */
  var hypeWacht = null;
  function metHype(f){
    if (!bijKlaar(['avatar'])) return metBij(['avatar'], function(){ metHype(f); });   /* (snel, stap 5) */
    if (window.CBHYPE) return f(window.CBHYPE); if (hypeWacht){ hypeWacht.push(f); return; }
    hypeWacht = [f]; var el = document.createElement('script'); el.src = 'clubbaas-hype.js';
    el.onload = el.onerror = function(){ var w = hypeWacht; hypeWacht = null; if (!window.CBHYPE) el.remove(); w.forEach(function(g){ g(window.CBHYPE); }); };
    document.head.appendChild(el);
  }
  /* de Lentebeker staat in een eigen bestand met eigen opmaak. lenteNodig: is er iets van te zien? f krijgt CBLENTE, of niets als het laden mislukt */
  var lenteWacht = null, lenteT0 = 0;
  function lenteNodig(){ return !!(liga && liga.lente) || C.lenteAan(nu()); }
  function metLente(f, moet){
    if (window.CBLENTE || !lenteNodig() && !bordModus && !moet) return f(window.CBLENTE); if (lenteWacht){ lenteWacht.push(f); return; }
    if (Date.now() - lenteT0 < 15000) return f(null);   /* net mislukt: niet meteen opnieuw */
    lenteWacht = [f]; var over = 3, el = document.createElement('script'), dec = document.createElement('script'), css = document.createElement('link'), klaar = function(){ if (--over || !lenteWacht) return; var w = lenteWacht; lenteWacht = null; if (!window.CBLENTE){ lenteT0 = Date.now(); el.remove(); dec.remove(); css.remove(); } w.forEach(function(g){ g(window.CBLENTE); }); };
    css.rel = 'stylesheet'; css.href = 'clubbaas-lente.css'; css.onload = css.onerror = klaar; el.src = 'clubbaas-lente.js'; dec.src = 'clubbaas-lente-decor.js'; el.onload = el.onerror = dec.onload = dec.onerror = klaar; [css, dec, el].forEach(function(x){ document.head.appendChild(x); });
  }
  /* de kaart in het clubhuis: staat er zodra het bestand binnen is */
  function lenteKaart(){ if (!lenteNodig()) return ''; if (window.CBLENTE) return CBLENTE.kaart(); if (Date.now() - lenteT0 >= 15000) metLente(function(X){ if (X && scherm === 'huis') tekenHuis(); }); return ''; }
  /* (2.2) Competitie: Stand, Wedstrijden, Beker en het digibord staan in een eigen bestand. f krijgt CBCOMP, of niets als het laden mislukt */
  var compWacht = null, compT = 0;
  function metCompetitie(f){
    if (lenteNodig() && !window.CBLENTE && Date.now() - lenteT0 >= 15000) return metLente(function(){ metCompetitie(f); });
    if (window.CBCOMP) return f(window.CBCOMP); /* lukte het laden van het late deel niet, dan probeert de volgende klik het opnieuw */
    if (compWacht && Date.now() - compT < 8000){ compWacht.push(f); return; }
    compWacht = (compWacht || []).concat(f); compT = Date.now();
    later(function(){ if (window.CBCOMP || !compWacht) return;
      /* de opmaak en het script samen: pas tekenen als allebei binnen zijn */
      var over = 2, css = document.getElementById('cpStijl') ? null : document.createElement('link'), el = document.createElement('script');
      var klaar = function(){ if (--over > 0 || !compWacht) return; var w = compWacht; compWacht = null; w.forEach(function(g){ g(window.CBCOMP); }); };
      if (css){ css.id = 'cpStijl'; css.rel = 'stylesheet'; css.href = 'clubbaas-competitie.css'; css.onload = klaar; css.onerror = function(){ css.remove(); klaar(); }; document.head.appendChild(css); } else over = 1;
      el.src = 'clubbaas-competitie.js'; el.onload = klaar; el.onerror = function(){ el.remove(); klaar(); }; document.head.appendChild(el);
    });
  }
  /* wil het niet laden, dan het scherm van voor 2.2 (anders) */
  function competitie(s, extra, anders){ metCompetitie(function(X){ if (scherm !== s) return; if (X) X.teken(s, extra); else anders(); }); }
  /* de tab Wedstrijden begint bij de rondes, niet bij de wedstrijd die je het laatst keek */
  function wedLeeg(s){ if (s === 'wedstrijd' && kan('2.2')) wedKeuze = null; }
  /* staat de wedstrijdspeler in beeld? Dan niet storen */
  function kijktWed(){ return scherm === 'wedstrijd' && (!kan('2.2') || !!wedKeuze); }
  /* (2.4) het Elftal van het jaar, in een eigen bestand (clubbaas-elfjaar.js). De server zet liga.elfjaar pas klaar als de stembus opengaat.
     elfDicht: de uitslag is er, maar deze leerling zag de onthulling nog niet. Dan staat er nergens een naam, hoogstens tot het eind van het schooljaar */
  function elfNu(){ return (kan('2.4') && liga && liga.elfjaar) || null; }
  function elfDicht(){ var x = elfNu(); return !!x && x.fase === 'uitslag' && ls(elfGezienSl()) !== x.jaar && nu() < C.elfT('tot'); }
  /* per club: op een gedeelde laptop heeft een andere leerling de onthulling misschien nog niet gezien */
  function elfGezienSl(){ return 'cb-elf-gezien-' + ((club && club.gemaakt) || ''); }
  /* op het digibord, in dit tabblad: de sleutel van de show ({ s, open }). Verversen opent de show weer; is hij gestopt, dan staat er een knop op het bord */
  function elfBord(o){ try { if (o) sessionStorage.setItem('cb-elf-bord', JSON.stringify(o)); else if (o === null) sessionStorage.removeItem('cb-elf-bord'); return JSON.parse(sessionStorage.getItem('cb-elf-bord') || 'null'); } catch (e){ return o || null; } }
  function elfIn(){ var x = null; try { x = JSON.parse(ls('cb-elf-' + ((club && club.gemaakt) || '')) || 'null'); } catch (e){} return !!x && !!x['in'] && x.j === elfNu().jaar; }
  function elfTaak(){
    var x = elfNu(); if (!x) return null; if (elfDicht()) return ['elfjaar', 'De uitslag van het Elftal van het jaar is er.', 'Bekijk de onthulling', 'data-elfjaar="show"'];
    return x.fase === 'stemmen' && x.mag && x.n < x.van && !elfIn() ? ['elfjaar', 'Stem op het Elftal van het jaar' + (x.n ? ': nog ' + (x.van - x.n) + ' te kiezen' : '') + '. Dat kan tot ' + tijdTekst(x.dicht) + ' uur.', x.n ? 'Verder kiezen' : 'Stemmen', 'data-elfjaar="stem"'] : null;
  }
  function elfKaart(){
    var x = elfNu(); if (!x || x.fase === 'uitslag' && nu() >= C.elfT('tot')) return '';
    var knop = function(w, t, k){ return '<button type="button" class="cb-knop ' + (k || 'cb-rand') + ' cb-smal" data-elfjaar="' + w + '">' + t + '</button>'; }, k, z, dicht = elfDicht();
    if (x.fase === 'stemmen' && x.mag){ z = (x.n ? (elfIn() ? 'Je stem is binnen. ' : 'Je koos ' + x.n + ' van de ' + x.van + ' spelers. ') : 'Kies de beste elf spelers uit alle divisies. ') + 'Stemmen kan tot ' + tijdTekst(x.dicht) + ' uur.'; k = knop('stem', !x.n ? 'Kies je elftal' : elfIn() ? 'Bekijk je stem' : x.n < x.van ? 'Verder kiezen' : 'Stem inleveren', elfIn() ? '' : 'cb-koraal'); }
    else if (x.fase === 'stemmen'){ z = 'De clubs kiezen nu de beste elf spelers. Jouw club kan dit keer niet stemmen. De uitslag zie je ' + tijdTekst(x.thuis) + ' uur.'; k = knop('stem', 'Waarom niet?'); }
    else if (x.fase === 'wacht'){ z = 'De stembus is dicht. In de les zie je de onthulling op het bord. Thuis zie je hem vanaf ' + tijdTekst(x.thuis) + ' uur.'; k = knop('stem', 'Bekijk meer'); }
    else if (dicht){ z = 'De uitslag is er. Wie staan erin, en wie is de speler van het jaar?'; k = knop('show', 'Bekijk de onthulling', 'cb-koraal'); }
    else { z = ((club.elfjaar || []).some(function(e){ return e.jaar === x.jaar; }) ? 'Er staat een speler van jou in! ' : '') + 'Bekijk de elf winnaars, de krant en de elftalfoto.'; k = knop('na', 'Bekijk het elftal', 'cb-blauw') + ' ' + knop('krant', 'Lees de krant'); }
    return '<div class="cb-kaart cb-elfjaar"><div class="cb-rij"><h3>' + ic('', 'ster', 24) + ' Elftal van het jaar</h3></div><p class="cb-klein" style="margin:0">' + z + '</p><div class="cb-rij" style="justify-content:flex-start">' + k + '</div></div>';
  }
  var elfWacht = null;
  function metElfjaar(f){
    if (!bijKlaar(['avatar'])) return metBij(['avatar'], function(){ metElfjaar(f); });   /* (snel, stap 5) */
    if (window.CBELFJAAR && elfWacht === null) return f(window.CBELFJAAR); if (elfWacht){ elfWacht.push(f); return; }
    elfWacht = [f]; var over = 2, el = document.createElement('script'), css = document.createElement('link'), goed = true, klaar = function(e){ if (e.type === 'error') goed = false; if (--over) return; var w = elfWacht; elfWacht = null; if (!goed){ el.remove(); css.remove(); delete window.CBELFJAAR; } w.forEach(function(g){ g(goed ? window.CBELFJAAR : null); }); };
    css.rel = 'stylesheet'; css.href = 'clubbaas-elfjaar.css'; el.src = 'clubbaas-elfjaar.js'; el.onload = el.onerror = css.onload = css.onerror = klaar; document.head.appendChild(css); document.head.appendChild(el);
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-elfjaar]'), w = b && b.getAttribute('data-elfjaar'); if (!b || b.disabled || !club) return; b.disabled = true; gebruikt('elfjaar:' + w);
    metElfjaar(function(X){ b.disabled = false; if (X) X.open(w, b); else melding('Dat laden lukte niet. Probeer het straks nog eens.'); });
  });
  /* (2.4) het clubboek van een schooljaar, in een eigen bestand */
  var boekWacht = null;
  function metBoek(f){
    if (!bijKlaar(['avatar'])) return metBij(['avatar'], function(){ metBoek(f); });   /* (snel, stap 5) */
    if (window.CBBOEK) return f(window.CBBOEK); if (boekWacht){ boekWacht.push(f); return; }
    boekWacht = [f]; var el = document.createElement('script'); el.src = 'clubbaas-boek.js';
    el.onload = el.onerror = function(){ var w = boekWacht; boekWacht = null; if (!window.CBBOEK) el.remove(); w.forEach(function(g){ g(window.CBBOEK); }); };
    document.head.appendChild(el);
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-boek]'); if (!b || !club) return; gebruikt('boek:open');
    metBoek(function(B){ if (B) B.open(b.getAttribute('data-boek'), b); else melding('Het clubboek laden lukte niet. Probeer het straks nog eens.'); });
  });
  /* alleen de intro, zonder de herhaling: voor de trailer. metSpeler laadt hem anders zelf */
  function metIntro(f){ if (window.CBINTRO) return f(); var el = document.createElement('script'); el.src = 'clubbaas-intro.js'; el.onload = f; el.onerror = function(){ el.remove(); f(); }; document.head.appendChild(el); }
  function hypeOpen(wat, o){ metHype(function(H){ if (H) H.open(wat, o); else melding('Dat laden lukte niet. Probeer het straks nog eens.'); }); }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-chopen]'); if (!b) return;
    if (b.getAttribute('data-chopen') === 'trailer') ls('cb-hype-trailer', '1');
    hypeOpen(b.getAttribute('data-chopen'), { div: +b.getAttribute('data-chd') || (bordModus ? bordDiv : (liga && liga.div) || 0), van: b, bord: bordModus ? 1 : 0 });
  });
  /* wie wordt er kampioen? Een keer kiezen, de keuze staat daarna vast */
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-kampkies]'); if (!b || !liga) return;
    var s = $('cbKampKeus'), h = s && s.value, st = $('cbKampStatus'); if (!h){ st.textContent = 'Kies eerst een club.'; if (s) s.focus(); return; }
    b.disabled = true; st.textContent = 'Even bewaren.';
    api('/kampvsp', { h: +h }).then(function(j){ if (!j || !j.ok){ b.disabled = false; st.textContent = ((j && j.fout) || 'dat lukte niet') + '.'; return; } liga.kampvsp = j.kampvsp; var k = $('cbKampKaart'); later(function(L){ if (k && k.isConnected){ k.outerHTML = L.kampKaart(liga); var n = $('cbKampKaart'); if (n){ n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); } } }); melding('Je voorspelling staat vast.'); });
  });
  function naTalent(t){ tekenBalk(); if (scherm === 'huis') tekenHuis(); else if (scherm === 'opstelling') tekenOpstelling(); melding(t); }
  document.addEventListener('click', function(e){
    if (!e.target.closest || !club) return;
    var b = e.target.closest('[data-cstvolg]'), mis = function(){ melding('Dat laden lukte niet. Probeer het straks nog eens.'); };
    if (b){
      var id = b.getAttribute('data-cstvolg'); b.disabled = true;
      metSeizoen(function(S){ if (!S){ b.disabled = false; return mis(); } S.volg(id).then(function(j){ if (!j.club){ b.disabled = false; melding((j.fout || 'Dat lukte niet') + '.'); return; } if ($('cbSpk')) later(function(L){ L.spelerskaart(id, 'eigen'); }); }); });
    } else if (e.target.closest('[data-cstkies]')) metSeizoen(function(S){ if (S) S.kiesTalent(); else mis(); });
  });
  /* supporters, kort: hoeveel, wat de laatste wedstrijd deed en hoe vol de tribune zit */
  function supportersKort(t){
    var fans = t.fans || R.fansStart, vorig = t.fansVorig || fans, d = fans - vorig, plaatsen = R.plaatsen(t.stadion), toe = C.toeschouwers(fans, t.stadion), vul = Math.min(100, Math.round(100 * toe / plaatsen));
    return '<div class="cb-fans"><div class="cb-rij"><span><b>' + munt(fans) + '</b> supporters</span>' + (d ? '<span class="cb-fans-d ' + (d > 0 ? 'op' : 'af') + '">' + (d > 0 ? '+' : '&minus;') + munt(Math.abs(d)) + '</span>' : '') + '</div>' +
      '<div class="cb-meter" role="img" aria-label="Tribune ' + vul + ' procent vol"><i style="width:' + vul + '%;background:' + (fans >= plaatsen ? '#F26749' : '#83A5F2') + '"></i></div>' +
      '<span class="cb-klein">' + (fans >= plaatsen ? 'Uitverkocht!' : munt(toe) + ' van de ' + munt(plaatsen) + ' plaatsen bezet') + ((t.reeks || {}).ong >= 3 ? ' · ' + t.reeks.ong + ' duels ongeslagen' : '') + '</span></div>';
  }
  function huisBeste(){
    var o = nieuweOpst();
    o.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: fitAftrap(s), fitT: nu(), geschorst: weg(s) }; }), o.formatie, nu());
    api('/opstelling', o).then(function(j){ if (j.club){ club = j.club; opst = null; tekenBalk(); tabs(); tekenHuis(); melding('Je beste elf staat klaar voor de volgende wedstrijd.'); } else melding(j.fout || 'Dat lukte niet.'); });
  }
  document.addEventListener('click', function(e){
    var hs = e.target.closest('[data-huisset]');
    if (hs){
      var st = (club.opstSets || [])[+hs.getAttribute('data-huisset')]; if (!st || setActief(st)) return;
      var o = nieuweOpst(), n = zetSet(o, st);
      hs.disabled = true;
      api('/opstelling', o).then(function(j){ if (j.club){ club = j.club; opst = null; tekenBalk(); tabs(); tekenHuis(); melding(st.naam + ' staat klaar voor de volgende wedstrijd.' + (n < 11 ? ' Niet iedereen zit nog in je selectie; de assistent heeft de gaten opgevuld.' : '')); } else { melding(j.fout || 'Dat lukte niet.'); hs.disabled = false; } });
      return;
    }
    if (e.target.closest('[data-doelwijzig]')){ doelKies = true; tekenHuis(); var dk = $('cbDoel'); if (dk) dk.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (e.target.closest('[data-doelnaar]')){ var dn = $('cbDoel'); if (dn){ dn.scrollIntoView({ behavior: 'smooth', block: 'center' }); dn.classList.add('cb-licht'); setTimeout(function(){ dn.classList.remove('cb-licht'); }, 1600); } return; }
    var dg = e.target.closest('[data-doel]');
    if (dg){
      dg.disabled = true;
      api('/doel', { k: dg.getAttribute('data-doel') }).then(function(j){ if (j.club){ club = j.club; doelKies = false; tekenHuis(); melding('Je doel voor dit seizoen: ' + C.doel(club.doel.k)[1].toLowerCase() + '. Succes!'); } else { melding(j.fout || 'Dat lukte niet.'); dg.disabled = false; } });
      return;
    }
    if (e.target.closest('[data-huisbeste]')){ huisBeste(); return; }
    if (e.target.closest('[data-naarverkoop]')){
      if (scherm !== 'transfers' || window.CBTRANS) naar('transfers', 'selectie');
      setTimeout(function(){ var s = $('cbSelectie'); if (!s) return; s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.classList.add('cb-licht'); setTimeout(function(){ s.classList.remove('cb-licht'); }, 1600); }, 60);
    }
    var kt = e.target.closest('[data-kaveltoch]'); if (kt){ kavelToch[kt.getAttribute('data-kaveltoch')] = 1; tekenTransfers(); }
    if (e.target.closest('[data-naarcomplex]')){
      var cs = kan('2.2') ? 'training' : 'huis'; if (scherm !== cs) naar(cs);
      setTimeout(function(){ var c = document.querySelector('#cb-' + cs + ' .cb-complexkaart'); if (!c) return; var dv = c.closest('details'); if (dv) dv.open = true; c.scrollIntoView({ behavior: rustig() ? 'auto' : 'smooth', block: 'center' }); c.classList.add('cb-licht'); setTimeout(function(){ c.classList.remove('cb-licht'); }, 1600); }, 60);
    }
    var tsp = e.target.closest('[data-trspring]');
    if (tsp){ var doel = document.querySelector(tsp.getAttribute('data-trspring')); if (doel){ doel.scrollIntoView({ behavior: rustig() ? 'auto' : 'smooth', block: 'start' }); doel.classList.add('cb-licht'); setTimeout(function(){ doel.classList.remove('cb-licht'); }, 1600); } }
    if (e.target.closest('[data-naartraining]') && kan('2.2')){ naar('training'); return; }
    if (e.target.closest('[data-naartraining]')){ var tr = document.querySelector('.cb-train'); if (tr){ tr.scrollIntoView({ behavior: 'smooth', block: 'center' }); tr.classList.add('cb-licht'); setTimeout(function(){ tr.classList.remove('cb-licht'); }, 1600); } }
  });
  /* het kerstcadeau van vandaag: een laag over het spel met de doos. Opent vanzelf als je Clubbaas opent en er een cadeau
     ligt (cadeauAuto). Wie 'Later' kiest, vindt het terug als pakje in de kop (tekenBalk). Wat erin zit, weet alleen de
     server: de pagina hoort het pas na het uitpakken. Moet je eerst een speler kiezen, dan vraagt de server daarom. */
  function cadeauDicht(){ var l = $('cbKlaag'); if (l){ l.remove(); document.removeEventListener('keydown', cadeauToets); } }
  function cadeauToets(e){ if (e.key === 'Escape') cadeauDicht(); }
  function cadeauConfetti(){
    var kl = ['#F26749', '#EA9836', '#D4A93A', '#204ECF', '#83A5F2', '#FBF6F1'], h = '';
    for (var i = 0; i < 36; i++) h += '<i style="left:' + (4 + (i * 53) % 92) + '%;background:' + kl[i % kl.length] + ';--dl:' + ((i * 37) % 60 / 100).toFixed(2) + 's;--du:' + (1.5 + (i * 29) % 12 / 10).toFixed(1) + 's;--dr:' + ((i * 71) % 90 - 45) + 'px"></i>';
    return h;
  }
  /* de doos in 3D, met alleen css: een bak van vijf vlakken, een los deksel met een strik, en licht dat eruit komt als hij open gaat */
  function cadeau3d(){
    var zij = '<i class="v voor"></i><i class="v achter"></i><i class="v links"></i><i class="v rechts"></i>';
    return '<div class="cb-k3d" id="cbKdoos"><div class="cb-k3-draai"><div class="cb-k3-schaduw"></div>' +
      '<div class="cb-k3-doos">' + zij + '<i class="v bodem"></i><i class="cb-k3-gloed"></i><i class="cb-k3-straal a"></i><i class="cb-k3-straal b"></i></div>' +
      '<div class="cb-k3-deksel">' + zij + '<i class="v boven"></i><span class="cb-k3-strik"><i class="a"></i><i class="b"></i><i class="knoop"></i></span></div>' +
      '</div></div>';
  }
  function toonCadeau(){
    var k = club && club.cadeau; if (!k || k.open) return;
    cadeauDicht();
    var l = document.createElement('div'); l.className = 'cb-klaag'; l.id = 'cbKlaag'; l.setAttribute('role', 'dialog'); l.setAttribute('aria-modal', 'true'); l.setAttribute('aria-label', 'Kerstcadeau');
    l.innerHTML = '<div class="cb-klaag-in"><div class="cb-kconf" id="cbKconf" aria-hidden="true"></div><div class="cb-kdoos" aria-hidden="true">' + cadeau3d() + '</div>' +
      '<span class="cb-hand">dag ' + k.nr + ' van ' + k.van + '</span><h2 id="cbKkop">Er ligt een kerstcadeau voor je club</h2><div class="cb-klaag-tekst" id="cbKtekst"><p>Wat erin zit, zie je als je het uitpakt. Het kan alleen vandaag.</p></div>' +
      '<div class="cb-klaag-knoppen" id="cbKknoppen"><button type="button" class="cb-knop cb-oker" id="cbKpak">Pak uit</button><button type="button" class="cb-link" id="cbKlater">Later</button></div></div>';
    document.body.appendChild(l); document.addEventListener('keydown', cadeauToets);
    var pak = $('cbKpak'); if (pak) pak.focus({ preventScroll: true });
  }
  function cadeauKlaar(j){
    club = j.club; opst = null; tekenBalk(); if (scherm === 'huis') tekenHuis();
    var k = club.cadeau || {}, c = { titel: k.titel, tekst: k.tekst };
    $('cbKdoos').classList.add('open'); $('cbKconf').innerHTML = cadeauConfetti(); $('cbKlaag').classList.add('uit');
    $('cbKkop').textContent = c.titel || 'Uitgepakt';
    $('cbKtekst').innerHTML = '<p>' + (k.naam ? esc(k.naam) + ' gaat van ' + k.vanKw + ' naar ' + k.naarKw + '.' : esc(c.tekst || '')) + '</p><p class="cb-klein">' + (k.nr < k.van ? 'Morgen ligt er weer een cadeau.' : 'Dat was het laatste cadeau. Fijne kerstvakantie!') + '</p>';
    $('cbKknoppen').innerHTML = '<button type="button" class="cb-knop cb-oker" id="cbKlater">Mooi!</button>'; $('cbKlater').focus({ preventScroll: true });
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-bijwerk]')){ bijwerken(); return; }
    if (e.target.closest('[data-cadeau]')){ toonCadeau(); return; }
    if (e.target.closest('#cbKlater') || e.target.id === 'cbKlaag'){ cadeauDicht(); return; }
    var b = e.target.closest('#cbKpak'), kies = e.target.closest('[data-kkies]');
    if (!b && !kies) return;
    if (!club || !club.cadeau) return;
    var knop = b || kies; knop.disabled = true;
    api('/cadeau', kies ? { speler: kies.getAttribute('data-kkies') } : {}).then(function(j){
      if (!$('cbKlaag')) { if (j.club){ club = j.club; tekenBalk(); if (scherm === 'huis') tekenHuis(); } return; }
      if (j.kies){
        /* de doos gaat open en je kiest zelf wie de training krijgt */
        $('cbKdoos').classList.add('open'); $('cbKlaag').classList.add('kies'); $('cbKkop').textContent = j.titel || 'Kies een speler';
        $('cbKtekst').innerHTML = '<p>Kies wie ' + j.plus + ' punten beter wordt.</p><div class="cb-kkies">' + club.spelers.filter(function(s){ return !s.huur && s.kw < 99; }).sort(function(x, y){ return y.kw - x.kw; }).map(function(s){
          return '<button type="button" data-kkies="' + esc(s.id) + '">' + gezicht(s.naam, 30, s.pos) + '<span><b>' + esc(s.naam) + '</b><small>' + esc(s.pos) + ' · ' + s.kw + ' wordt ' + Math.min(99, s.kw + j.plus) + '</small></span></button>'; }).join('') + '</div>';
        $('cbKknoppen').innerHTML = '<button type="button" class="cb-link" id="cbKlater">Later kiezen</button>';
        return;
      }
      if (!j.club){ melding(j.fout || 'Dat lukte niet.'); knop.disabled = false; return; }
      $('cbKlaag').classList.remove('kies'); cadeauKlaar(j);
    });
  });
  /* (v717) welkom terug na een vakantie: wat er gebeurde, waar je staat, een cadeau en een keer je doel bijstellen.
     Opent vanzelf, een keer per club (de server onthoudt het na Aan de slag). */
  function welkomAuto(n){
    if (!club || !club.welkom) return;
    if ($('cbKlaag') || document.querySelector('.cb-ronde, dialog[open]') || scherm === 'wedstrijd' || scherm === 'vragen'){ if ((n || 0) < 120) setTimeout(function(){ welkomAuto((n || 0) + 1); }, 1000); return; }
    toonWelkom();
  }
  function toonWelkom(){
    var w = club && club.welkom; if (!w) return;
    cadeauDicht();
    var l = liga || {}, stand = l.clubs || [], mi = stand.findIndex(function(c){ return c.jij; }), ik = stand[mi];
    var plek = ik && stand.some(function(c){ return (c.w || 0) + (c.g || 0) + (c.v || 0) > 0; }) ? 'Je staat ' + (mi + 1) + 'e met ' + ik.p + (ik.p === 1 ? ' punt' : ' punten') + '. ' : '';
    var verder = l.volgende ? 'De competitie gaat verder ' + tijdTekst(l.volgende) + (function(q){ return q && q.naam ? ', tegen ' + esc(q.naam) : ''; })(l.tegen && /Lentebeker$/.test(l.tegen.beker || '') ? l.tegenComp : l.tegen) + '.' : '';
    /* wie in de vakantie vaker keek, kreeg per keer een aanvulling: hier staan ze samen op een regel */
    var vul = (w.nieuws || []).filter(function(n){ return n.s === 'aanvul'; }), som = function(k){ return vul.reduce(function(a, n){ return a + (n[k] || 0); }, 0); };
    var nieuws = (w.nieuws || []).filter(function(n){ return n.s !== 'aanvul'; }).concat(vul.length ? [{ s: 'aanvul', munten: som('munten'), dagen: som('dagen') }] : []).map(nieuwsRegel).join('') + (l.lente && !l.lente.test ? '<li>Je club speelde de Lentebeker. Bij Competitie, onder Beker, zie je hoe het ging.</li>' : '');
    var vers = !stand.some(function(c){ return (c.w || 0) + (c.g || 0) + (c.v || 0) > 0; });
    var doel = club.doelWinter ? '<p class="cb-welkom-doel"><b>' + (vers ? 'Een nieuw seizoen.' : 'Een nieuwe start.') + '</b> ' + (club.doel ? 'Past je seizoensdoel nog bij je club? Je mag het tot en met ' + dagNaam(club.doelWinter.tot) + ' een keer bijstellen.' : 'Kies een seizoensdoel' + (vers ? '' : ' voor de tweede helft') + ': zo win je met je club, ook als je niet bovenaan staat.') + '</p>' : '';
    var l2 = document.createElement('div'); l2.className = 'cb-klaag'; l2.id = 'cbKlaag'; l2.setAttribute('role', 'dialog'); l2.setAttribute('aria-modal', 'true'); l2.setAttribute('aria-labelledby', 'cbKkop');
    l2.innerHTML = '<div class="cb-klaag-in cb-welkom"><div class="cb-kconf" id="cbKconf" aria-hidden="true"></div><span class="cb-hand">welkom terug</span><h2 id="cbKkop">Fijn dat je er weer bent</h2>' +
      '<div class="cb-klaag-tekst"><p>' + plek + verder + '</p>' + (nieuws ? '<p class="cb-welkom-sub">Dit gebeurde er in de ' + esc(C.vakNaam(w.naam)) + ':</p><ul class="cb-welkom-nieuws">' + nieuws + '</ul>' : '') + doel +
      '<p class="cb-welkom-kado">Een welkomstcadeau voor je club: <b>+' + munt(w.munten) + ' munten</b>.</p></div>' +
      '<div class="cb-klaag-knoppen"><button type="button" class="cb-knop cb-oker" id="cbWstart">Aan de slag</button>' + (club.doelWinter ? '<button type="button" class="cb-link" id="cbWdoel">Naar mijn seizoensdoel</button>' : '') + '</div></div>';
    document.body.appendChild(l2); document.addEventListener('keydown', cadeauToets);
    $('cbWstart').focus({ preventScroll: true });
  }
  function welkomKlaar(naarDoel){
    var b = $('cbWstart'); if (b) b.disabled = true;
    api('/welkom', {}).then(function(j){
      if (j && j.club){ club = j.club; tekenBalk(); if (scherm === 'huis') tekenHuis(); }
      var c = $('cbKconf'); if (c) c.innerHTML = cadeauConfetti();
      setTimeout(function(){ cadeauDicht(); if (naarDoel){ doelKies = !!club.doel; naar('huis'); setTimeout(function(){ var dn = $('cbDoel'); if (dn) dn.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300); } }, naarDoel ? 300 : 1300);
    }, function(){ cadeauDicht(); });
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#cbWstart')) welkomKlaar(false);
    else if (e.target.closest('#cbWdoel')) welkomKlaar(true);
  });
  /* bij het openen van Clubbaas: het cadeau komt vanzelf in beeld, zodra er geen ander venster open staat */
  function cadeauAuto(n){
    if (!club || !club.cadeau || club.cadeau.open || $('cbKlaag')) return;
    if (document.querySelector('dialog[open]') || scherm === 'wedstrijd' || scherm === 'vragen'){ if ((n || 0) < 120) setTimeout(function(){ cadeauAuto((n || 0) + 1); }, 1000); return; }
    toonCadeau();
  }
  /* (r2) een venster per bezoek. Welkom of cadeau gaat voor, dan het seizoensoverzicht, dan de update. Wat niet open mag,
     staat als kaartje bovenaan Wat nu? en opent daar alsnog. De keuze valt een keer, voor het eerste beeld (laad). */
  function szovKlaar(){
    var lijst = (club.geschiedenis || []).slice().sort(function(a, b){ return a.seizoen - b.seizoen; }), g = lijst[lijst.length - 1];
    if (!g || g.seizoen !== (club.seizoen || 1) - 1 || ls('cb-szov') === String(g.seizoen)) return null;
    var gesp = ((liga && liga.programma) || []).filter(function(r){ return !r.niet && !r.t && !r.vrij && r.uitslag; }).length;
    return gesp > 3 ? null : g;
  }
  /* (v794) de trailer over de komende updates gaat voor alles, een keer per apparaat. Een club van vandaag begint gewoon met spelen */
  function trailerAan(){ return !!(C.trailerAan && C.trailerAan(nu())); }
  function trailerNieuw(){ return trailerAan() && ls('cb-updtrailer') !== '1' && !(club.gemaakt && nu() - club.gemaakt < 36e5); }
  var trailerWacht = false;
  function trailerOpen(van){
    if (trailerWacht) return; laad.trailer = true; var bezig = false, tik = function(){ bezig = true; };
    if (!van) ['pointerdown', 'keydown'].forEach(function(n){ document.addEventListener(n, tik, { once: true, capture: true }); });
    trailerWacht = true; var film = null, nog = 2;
    /* is er een besloten film met de echte clubs? Weet de server het niet binnen drie tellen, dan speelt de gewone trailer */
    var filmAf = function(){ if (filmAf.al) return; filmAf.al = true; klaar(); }; setTimeout(filmAf, 3000);
    api('/film' + (bordModus ? '?bord=1' : '')).then(function(j){
      if (j.aan && j.film && !filmAf.al){ film = {}; Object.keys(j.film).forEach(function(s){ film[s] = { duur: j.film[s].duur, src: '/api/clubbaas/film/' + s + '.mp4?v=' + j.film[s].v + (TEST ? '&test=' + TEST : '') }; }); }
      filmAf();
    });
    function klaar(){ if (!--nog){ trailerWacht = false; if (window.CBTRAILER) ga(); } }
    if (window.CBTRAILER) return klaar();
    function ga(){
      /* deed de leerling al iets terwijl hij laadde, of staat er iets anders open? Dan wacht hij tot het clubhuis weer in beeld is */
      ['pointerdown', 'keydown'].forEach(function(n){ document.removeEventListener(n, tik, { capture: true }); });
      if (!van && ((bezig && !trailerVrij()) || $('cbKlaag') || document.querySelector('dialog[open]'))){ laad.trailer = false; naKaartje(); return; }
      ls('cb-updtrailer', '1'); if (bordModus){ var pz = $('cbPauze'); if (pz && pz.textContent === 'Pauze') pz.click(); }
      window.CBTRAILER.open({ van: van, film: film, bord: bordModus ? 1 : 0, klaar: bordModus ? null : naKaartje });
    }
    var el = document.createElement('script'); el.src = 'clubbaas-trailer.js';
    el.onload = klaar;
    el.onerror = function(){ nog = -1; trailerWacht = false; el.remove(); if (van) melding('De trailer laden lukte niet. Probeer het straks nog eens.'); };
    document.head.appendChild(el);
  }
  document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-updtrailer]'); if (b) trailerOpen(b); });
  /* staat er niets anders open en is de leerling niet met een vraag of wedstrijd bezig? */
  function trailerVrij(){ return document.visibilityState === 'visible' && scherm === 'huis' && !$('cbKlaag') && !document.querySelector('.cb-ronde, .cb-lot, dialog[open], .cp-bordlaag') && !(window.ATELIER && ATELIER.isOpen()); }
  function eersteVenster(){
    if (trailerNieuw()) return 'trailer';
    if (club.welkom) return 'welkom';
    if (club.cadeau && !club.cadeau.open) return 'cadeau';
    /* is de laatste wedstrijd nog niet gekeken, dan verklapt het overzicht de uitslag: dan blijft het een kaartje */
    if (szovKlaar() && !spoiler('competitie')) return 'szov';
    if (ls('cb-update') !== updateNu().id) return 'update';
    return '';
  }
  function vensterKaartjes(){
    if (!club || laad.venster == null) return '';
    var v = laad.venster, af = laad.vensterAf, uit = [], g = szovKlaar();
    var mag = function(s){ return v !== s || af; };
    /* na het venster zelf geen kaartje meer: het cadeau blijft liggen en het venster komt bij een volgend bezoek terug */
    if (club.welkom && v !== 'welkom') uit.push(['Welkom terug: zo ging het in de vakantie', 'Bekijken', 'data-vensterkaart="welkom"']);
    if (club.cadeau && !club.cadeau.open && mag('cadeau')) uit.push(['Er ligt een cadeau voor je klaar', 'Uitpakken', 'data-cadeau="1"']);
    var over = g && mag('szov') ? ['Zo ging seizoen ' + g.seizoen + ' voor je club', 'Bekijken', 'data-vensterkaart="szov" data-szov="' + g.seizoen + '"'] : null;
    var upd = ls('cb-update') !== updateNu().id && mag('update') ? ['Nieuw in Clubbaas: ' + esc(updateNu().titel || 'de laatste update'), 'Lezen', 'data-vensterkaart="update" data-updates="1"'] : null;
    /* allebei tegelijk (bij de start van een seizoen): een kaartje met twee knoppen */
    if (over && upd) uit.push(['Kijk terug op seizoen ' + g.seizoen + ', of lees wat er nieuw is' + (/^Update/.test(updateNu().titel) ? ' in ' + esc(updateNu().titel.split(':')[0].toLowerCase()) : '') + '.', 'Seizoen ' + g.seizoen, over[2], 'Wat is er nieuw', upd[2]]);
    else if (over || upd) uit.push(over || upd);
    if (!uit.length) return '';
    return '<div class="cb-watnu-later" role="group" aria-label="Nog te bekijken">' + uit.map(function(x){ var knop = function(tekst, attr){ return '<button type="button" class="cb-knop cb-rand cb-smal" ' + attr + '>' + tekst + '</button>'; }; return '<p><span>' + x[0] + '</span>' + (x[3] ? '<span class="cb-watnu-twee">' + knop(x[1], x[2]) + knop(x[3], x[4]) + '</span>' : knop(x[1], x[2])) + '</p>'; }).join('') + '</div>';
  }
  function naKaartje(){ setTimeout(function(){ if (club && scherm === 'huis') tekenHuis(); }, 0); }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-vensterkaart]'); if (!b || !club) return;
    var w = b.getAttribute('data-vensterkaart');
    if (w === 'szov') ls('cb-szov', b.getAttribute('data-szov'));
    else if (w === 'update') ls('cb-update', updateNu().id);
    else if (w === 'welkom'){ toonWelkom(); return; }
    naKaartje();
  });
  /* (r3) de trainingskaart en het trainingscomplex: in het clubhuis en op het scherm Training (Team) */
  function trainBouw(t, kop){
    /* (2.1) wat een uit11 heeft, telt in seizoen 1 nog bijna niet mee */
    var later11 = kan('2.1') && C.motorNu() < 11;
    var training = C.TRAINING.map(function(x){ var n = t.tr[x.id] || 1; return '<div class="cb-deel"><div class="cb-station">' + stationSvg(x.id, n) + '</div><b>' + x.naam + '</b><span class="cb-klein">' + (C.motorNu() >= 11 && x.uit11 || x.uit) + (later11 && x.uit11 ? '. <b class="cb-trainlater">Telt pas echt mee vanaf seizoen 2</b>' : '') + '</span>' + pips(n, R.maxTraining(t.complex)) + upgradeKnop('tr.' + x.id, n) + '</div>'; }).join('');
    var velden = R.trainingen(t.complex), tjobs = t.jobs.filter(function(j){ return /^tr\./.test(j.wat); }), bjob = t.jobs.filter(function(j){ return !/^tr\./.test(j.wat); })[0], jobs = '';
    function jobHtml(j, kop){ var pct = Math.max(0, Math.min(100, 100 - 100 * (j.eind - nu()) / Math.max(1, j.duur))); return '<div class="cb-job"><div class="cb-job-kop"><b>' + kop + ' · ' + esc(watTekst(j.wat)) + ' ' + j.naar + '</b><span data-eind="' + j.eind + '">' + duur(j.eind - nu()) + '</span></div><div class="cb-meter"><i style="width:' + pct.toFixed(1) + '%"></i></div><button type="button" class="cb-knop cb-blauw cb-smal" data-naar="vragen" data-job="' + j.id + '">Versnellen met vragen</button></div>'; }
    for (var i = 0; i < velden; i++) jobs += tjobs[i] ? jobHtml(tjobs[i], 'Veld ' + (i + 1)) : '<div class="cb-job cb-vrij">Trainingsveld ' + (i + 1) + ' is vrij. Kies hierboven een training.</div>';
    if (bjob) jobs += jobHtml(bjob, 'Bouw');
    var complex = '<div class="cb-kaart cb-bouwkaart cb-complexkaart"><div class="cb-rij"><h3>Trainingscomplex</h3><span class="cb-klein">niveau ' + t.complex + ' · ' + velden + (velden === 1 ? ' veld' : ' velden') + '</span></div><div class="cb-stadionplaat">' + complexSvg(t.complex, t, tjobs.length, !!(bjob && bjob.wat === 'complex')) + '</div>' +
      '<span class="cb-klein">' + (t.complex < R.complexMax ? 'Niveau ' + (t.complex + 1) + ': training tot ' + R.maxTraining(t.complex + 1) + (R.trainingen(t.complex + 1) > velden ? (t.complex + 1 >= 6 ? ', een overdekte hal als vierde trainingsplek' : ', een veld erbij') : '') + ' en ' + R.selectieMax(t.complex + 1) + ' plekken in je selectie.' : 'Je complex is af.') + '</span>' + upgradeKnop('complex', t.complex) + '</div>';
    return { velden: velden, complex: complex, kaart: '<div class="cb-kaart cb-trainkaart"><div class="cb-rij"><h3>' + (kop || 'Training') + '</h3><span class="cb-klein">geldt voor het hele elftal · ' + velden + (velden === 1 ? ' trainingsveld' : ' trainingsvelden') + '</span></div><div class="cb-train">' + training + '</div><div class="cb-jobs">' + jobs + '</div></div>' };
  }
  function tekenTraining(){
    if (!club) return;
    var tb = trainBouw(club, 'Trainingsvelden'), sec = $('cb-training');
    /* (r5) een oude clubbaas.html uit de cache heeft deze section nog niet */
    if (!sec && $('cb-club')){ sec = document.createElement('section'); sec.id = 'cb-training'; sec.setAttribute('aria-label', 'Training'); $('cb-club').parentNode.insertBefore(sec, $('cb-club')); }
    if (!sec) return;
    if (kan('2.2')){
      sec.innerHTML = '<div class="cb-trainscherm cb-bouwscherm"><h2>Bouwen</h2><p class="cb-klein cb-trainintro">Hier maak je je club blijvend sterker. Goede antwoorden maken elke training en elke bouw sneller klaar.</p>' +
        tb.kaart + '<div class="cb-bouw">' + stadionKaart(club) + tb.complex + medischKaart(club) + academieKaart(club) + '</div>' +
        '<p class="cb-klein cb-trainvoet">De focus van de week kies je bij <button type="button" class="cb-link" data-naar="opstelling">Opstelling</button>.</p></div>';
      return;
    }
    sec.innerHTML = '<div class="cb-trainscherm"><h2>Training</h2>' +
      '<p class="cb-klein cb-trainintro">Hier maak je je hele elftal blijvend beter. Kies een onderdeel voor een vrij trainingsveld. Met een groter trainingscomplex train je hoger en heb je meer velden.</p>' +
      tb.kaart + '<div class="cb-bouw cb-trainbouw">' + tb.complex + '</div>' +
      '<p class="cb-klein cb-trainvoet">De focus van de week kies je bij <button type="button" class="cb-link" data-naar="opstelling">Opstelling</button>. Je stadion, medische staf en academie staan in het <button type="button" class="cb-link" data-naar="huis">Clubhuis</button>.</p></div>';
  }
  /* (r4) op de telefoon staan de vier bouwkaarten samen onder Bouwen, standaard dicht; op een groter scherm altijd open */
  function bouwVak(t, inhoud){
    var open = window.innerWidth > 720 || ls('cb-bouwvak') === 'open', bezig = (t.jobs || []).filter(function(j){ return !/^tr\./.test(j.wat); })[0];
    var sam = 'stadion ' + t.stadion + ' · complex ' + t.complex + ' · medische staf ' + (t.medisch || 1) + ' · academie ' + (t.academie || 1);
    return '<details class="cb-bouwvak"' + (open ? ' open' : '') + '><summary><b>Bouwen</b><small>' + sam + (bezig ? ' · <em>er wordt gebouwd</em>' : '') + '</small><i aria-hidden="true"></i></summary><div class="cb-bouw">' + inhoud + '</div></details>';
  }
  document.addEventListener('click', function(e){ var sm = e.target.closest && e.target.closest('.cb-bouwvak > summary'); if (sm) ls('cb-bouwvak', sm.parentNode.open ? 'dicht' : 'open'); });
  if (window.matchMedia) (function(mq){ var f = function(){ if (!mq.matches) return; [].forEach.call(document.querySelectorAll('.cb-bouwvak'), function(d){ d.open = true; }); }; if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f); })(window.matchMedia('(min-width:721px)'));
  function stadionKaart(t){
    var volgendStadion = t.stadion < R.stadionMax ? 'Niveau ' + (t.stadion + 1) + ': ' + R.tribune(t.stadion + 1) + ', ' + R.recette(t.stadion + 1) + ' munten per thuiswedstrijd.' : 'Je stadion is af.';
    return '<div class="cb-kaart cb-bouwkaart"><div class="cb-rij"><h3>' + (t.stadionNaam ? esc(t.stadionNaam) : 'Stadion') + '</h3><span class="cb-klein">niveau ' + t.stadion + ' · ' + munt(R.plaatsen(t.stadion)) + ' plaatsen</span></div><div class="cb-stadionplaat">' + stadionSvg(t.stadion, t) + '</div>' +
      (kan3d() ? '<button type="button" class="cb-knop cb-rand cb-smal cb-3dkknop" data-cb3d="1">Bekijk in 3D</button>' : '') +
      '<button type="button" class="cb-link cb-naamgeven" data-naar="club" data-job="naam">' + (t.stadionNaam ? 'Andere naam voor je stadion' : 'Geef je stadion een naam') + '</button>' +
      supportersKort(t) + '<span class="cb-klein">Elke thuiswedstrijd: +' + R.recette(t.stadion) + ' munten. Bij een zege: +' + C.fansWinst(t.stadion) + '% supporters. ' + volgendStadion + '</span>' + upgradeKnop('stadion', t.stadion) + '</div>';
  }
  /* (2.1) je stadion in 3D: de tekenaar (clubbaas-3d.js) laadt pas bij de eerste klik op de knop */
  var laden3d = null;
  function met3d(f, mis){
    if (window.CB3D) return f(window.CB3D);
    if (laden3d){ laden3d.push([f, mis]); return; }
    laden3d = [[f, mis]];
    var el = document.createElement('script'); el.src = 'clubbaas-3d.js';
    el.onload = el.onerror = function(){ var l = laden3d; laden3d = null; if (!window.CB3D) el.remove(); l.forEach(function(x){ if (window.CB3D) x[0](window.CB3D); else if (x[1]) x[1](); }); };
    document.head.appendChild(el);
  }
  function kan3d(){ return kan('2.1') && C.deelAan('stadion'); }
  /* loont de verbouwing: hoe vol het nu en straks zit, en een rekenvraag met de echte getallen uit de regels. Een stadion geeft per
     competitiewedstrijd thuis een vast bedrag (R.recette), hoe vol het ook zit. In een vrije ronde speel je thuis tegen een computerclub en
     krijg je dat bedrag ook, dus die tellen mee. Zonder programma: een keer thuis tegen elke andere club */
  function verbouwing(t){
    var n = t.stadion || 1; if (n >= R.stadionMax) return '';
    var kost = R.stadion(n + 1).munten, was = R.recette(n), wordt = R.recette(n + 1), meer = wordt - was, wed = Math.ceil(kost / meer), prog = ((liga && liga.programma) || []).filter(function(r){ return !r.niet; }),
      thuis = prog.filter(function(r){ return r.thuis && !r.vrij; }).length, vrij = prog.filter(function(r){ return r.vrij; }).length, bezig = (t.jobs || []).some(function(j){ return j.wat === 'stadion'; });
    if (!thuis){ vrij = 0; thuis = Math.max(1, ((liga && liga.clubs) || []).length - 1 || Math.round(rondes() / 2)); }
    var keer = thuis + vrij, sz = Math.round(wed / keer * 10) / 10;
    function vol(kop, m){ var p = R.plaatsen(m), b = C.toeschouwers(t.fans, m), v = Math.round(100 * b / p); return '<div class="cb-verb-vol"><b>' + kop + '</b><div class="cb-meter" role="img" aria-label="' + v + ' procent bezet"><i style="width:' + v + '%"></i></div><span>' + munt(b) + ' van de ' + munt(p) + ' plaatsen bezet</span></div>'; }
    return '<section class="cb-verb" aria-label="Loont de verbouwing?"><div><h3>Loont de verbouwing?</h3>' + vol('Nu, niveau ' + n, n) + vol('Na de verbouwing, niveau ' + (n + 1), n + 1) + '</div>' +
      '<div><p>' + (bezig ? 'Je bent al aan het verbouwen. Dat kostte' : 'De verbouwing kost') + ' <b>' + munt(kost) + ' munten</b>. Per thuiswedstrijd in de competitie krijg je daarna <b>' + wordt + '</b> munten, nu zijn dat er <b>' + was + '</b>. Dit seizoen speel je <b>' + thuis + (thuis === 1 ? ' thuiswedstrijd' : ' thuiswedstrijden') + '</b>.' +
        (vrij ? ' Ook ben je <b>' + vrij + (vrij === 1 ? ' ronde' : ' rondes') + ' vrij</b>. Dan speel je thuis tegen een computerclub, en daar krijg je evenveel voor.' : '') + '</p>' +
      '<p><b>Na hoeveel thuiswedstrijden heb je de verbouwing terug? En hoeveel seizoenen zoals dit is dat?</b></p>' +
      '<details><summary class="cb-knop cb-rand cb-smal" data-verb="1">Bekijk het antwoord</summary><p>Je krijgt ' + wordt + ' &minus; ' + was + ' = ' + meer + ' munten per thuiswedstrijd meer.<br>' + munt(kost) + ' : ' + meer + ' = <b>' + wed + ' thuiswedstrijden</b>.<br>' + (vrij ? 'Dit seizoen zijn het er ' + thuis + ' + ' + vrij + ' = ' + keer + '.<br>' : '') + wed + ' : ' + keer + ' = ' + (Math.abs(wed / keer - sz) > 0.001 ? 'ongeveer ' : '') + '<b>' + String(sz).replace('.', ',') + (sz <= 1 ? ' seizoen' : ' seizoenen') + '</b>.</p>' +
      '<p>Deze som is niet het hele verhaal. Een groter stadion kan ook meer supporters geven: na een zege komt er dan ' + C.fansWinst(n + 1) + '% bij, nu is dat ' + C.fansWinst(n) + '%. Hoeveel dat wordt, hangt af van hoe vaak je wint. Meer supporters geven in het spel geen extra munten.' + (n < 5 ? ' Je thuisvoordeel wordt ook iets groter, dus je wint thuis wat makkelijker.' : '') + '</p></details></div></section>';
  }
  /* data-cb3d: 1 is je eigen stadion, tegen het stadion van de thuisclub van de wedstrijd die je bekijkt, proef je stadion met wat je nu kiest bij Tenue en logo */
  document.addEventListener('click', function(e){
    var vb = e.target.closest && e.target.closest('[data-verb]'); if (vb){ if (club) gebruikt('stadion:rekenen'); setTimeout(function(){ if (vb.parentNode.open) vb.parentNode.scrollIntoView({ block: 'nearest', behavior: rustig() ? 'auto' : 'smooth' }); }, 30); return; }
    var b = e.target.closest && e.target.closest('[data-cb3d]'), wat = b && b.getAttribute('data-cb3d'), c = club, o = {}; if (!b || !kan3d()) return;
    if (wat === 'tegen'){
      if (!wed) return; c = wed.thuis;
      o = { ander: true, voet: wed.beker || c.stadionNaam ? '<p class="cb-klein cb-3dk-noot">' + (wed.beker ? 'Deze wedstrijd is in het bekerstadion. Dit is het eigen stadion van ' : 'Dit is het stadion van ') + esc(c.naam) + '.</p>' : '' };
      var pz = $('cbPauze'), mn = $('cbMeer'); if (pz && pz.textContent === 'Pauze') pz.click(); if (mn){ mn.open = false; b = mn.querySelector('summary'); }
    }
    if (!c) return;
    if (wat === 'proef' && tenue){ c = Object.assign({}, club, { k1: tenue.tenues.thuis.k1, k2: tenue.tenues.thuis.k2, stoelen: tenue.stoelen, stadionNaam: tenue.stadionNaam }); o = { ander: true }; }
    if (wat === '1') o = { voet: verbouwing(c) };
    if (club) gebruikt('stadion:' + (wat === '1' ? 'eigen' : wat));
    b.setAttribute('aria-busy', 'true');
    met3d(function(D){ b.removeAttribute('aria-busy'); D.open(c, b, o); }, function(){ b.removeAttribute('aria-busy'); melding('3D laden lukte niet. Probeer het nog eens.'); });
  });
  /* ---------- (2.2) het rustige clubhuis ----------
     Vier blokken: Wat nu, je volgende wedstrijd met je elftal, jouw seizoen, en vandaag (hooguit een ding tegelijk). Bouwen en trainen
     staan op een eigen scherm (Team, Bouwen); hier alleen een regel met hoe het ervoor staat. Wat je minder vaak nodig hebt, staat
     onder 'Meer van je club'. Niets is weg. */
  function huisRustig(k){
    var t = club, bouwt = (t.jobs || []).slice().sort(function(a, b){ return a.eind - b.eind; }), velden = R.trainingen(t.complex), tr = bouwt.filter(function(j){ return /^tr\./.test(j.wat); }).length;
    var start = startKaart(), pers = persKaart(), beker = bekerKaart();
    /* wat vandaag speelt: het eerste dat er is, in deze volgorde. De rest staat onder Meer. */
    var rij = [elfKaart(), k.lente, k.super, pupilKaart(false), topperKaart(false), k.kerst, beker, legendeKaart(false)].filter(Boolean), vandaag = rij.shift() || '';
    var bouwRegel = '<div class="cb-kaart cb-bouwregel"><div class="cb-rij"><h3>Bouwen en trainen</h3><button type="button" class="cb-knop cb-rand cb-smal" data-naar="training">Naar Bouwen</button></div><p class="cb-klein" style="margin:0">' +
      (bouwt.length ? bouwt.slice(0, 2).map(function(j){ return esc(watTekst(j.wat)) + ' ' + j.naar + ': nog <b data-eind="' + j.eind + '">' + duur(j.eind - nu()) + '</b>'; }).join(' · ') : 'Er wordt nu niets gebouwd of getraind.') + (velden > tr ? ' ' + (velden - tr === 1 ? 'Er is een trainingsveld vrij.' : 'Er zijn ' + (velden - tr) + ' trainingsvelden vrij.') : '') + '</p></div>';
    /* (2.3) je clubterrein: laadt pas als je op de knop drukt */
    var terrein = kan('2.3') ? '<div class="cb-kaart cb-terreinkaart"><div class="cb-stadionplaat" aria-hidden="true">' + stadionSvg(t.stadion, t) + '</div><div><h3>' + (kan3d() ? 'Je hele club in 3D' : 'Je hele club') + '</h3><p class="cb-klein" style="margin:0">Je stadion, je velden en je gebouwen bij elkaar. Alles groeit mee.</p><button type="button" class="cb-knop cb-blauw cb-smal" data-terrein>' + (kan3d() ? 'Loop er rond' : 'Bekijk je terrein') + '</button></div></div>' : '';
    var open = document.querySelector('#cb-huis .cb-huismeer'), wasOpen = !!(open && open.open);
    var meer = pers + rij.join('') + k.rivaal + oefenKaart() + (k.nieuws ? '<div class="cb-kaart"><div class="cb-rij"><h3>Nieuws van je club</h3><button type="button" class="cb-link" data-naar="krant">krant</button></div><ul class="cb-nieuws">' + k.nieuws + '</ul></div>' : '') + (startDeel ? '' : appKaart() + meldKaart());
    $('cb-huis').innerHTML = '<h2 class="sronly">Clubhuis</h2>' + (startDeel ? '' : start || '') +
      '<div class="cb-huiskop">' + watNu() + k.wedstrijd + elftalKaart() + '</div>' +
      '<div class="cb-huisrust"><section class="cb-kol" aria-label="Jouw seizoen">' + k.stand + doelKaart() + '</section><section class="cb-kol" aria-label="Vandaag">' + vandaag + bouwRegel + terrein + '</section></div>' +
      '<details class="cb-huismeer"' + (wasOpen ? ' open' : '') + '><summary>Meer van je club</summary><div class="cb-huisrust">' + meer + '</div></details>' + roadmapRegel();
    pushBijhouden(); persKoppel();
    if (!club.rivaal) rivaalKeuze();
  }
  /* (2.3) de jeugddag: vier talenten, kies er twee */
  function jeugddag(){
    var j = club && club.jeugddag; if (!j || $('cbJeugd')) return;
    var nodig = Math.min(2, j.plek), keus = [], d = document.createElement('dialog');
    d.id = 'cbJeugd'; d.className = 'cb-update cb-jeugd'; d.setAttribute('aria-labelledby', 'cbJeugdKop');
    d.innerHTML = '<p class="cb-update-sub">jeugddag</p><h2 id="cbJeugdKop">Wie krijgt een kans?</h2><p>' + (nodig ? 'Kies ' + (nodig === 1 ? 'een talent' : 'twee talenten') + ' voor je selectie. Hoe goed iemand kan worden, is een schatting van je scout.' : 'Je selectie is vol. ' + (plekTip() ? plekTip()[0] + ' Daarna kun je hier kiezen.' : (liga && liga.open ? 'Maak eerst plek, dan kun je hier kiezen.' : 'De markt is dicht. Zodra hij weer opengaat, kun je een speler verkopen.')) + ' De talenten wachten tot je plek hebt.') + '</p>' +
      '<div class="cb-jeugdrij">' + j.kand.map(function(k){ return (nodig ? '<button type="button" class="cb-jeugdkaart" data-jk="' + esc(k.id) + '" aria-pressed="false">' : '<div class="cb-jeugdkaart vol">') + gzSvg(k.naam, 76) + '<b>' + esc(k.naam) + '</b><span>' + esc((C.ROLLEN[k.rol] || [''])[0]) + '</span><span class="cb-jeugdbalk" aria-hidden="true"><i style="left:' + (k.kw - 40) * 2 + '%;width:' + (k.van - k.kw) * 2 + '%"></i><em style="left:' + (k.van - 40) * 2 + '%;width:' + (k.tot - k.van) * 2 + '%"></em></span><small>Nu ' + k.kw + ', later ' + k.van + ' tot ' + k.tot + '</small>' + (nodig ? '</button>' : '</div>'); }).join('') + '</div>' +
      '<p class="cb-fout" id="cbJeugdFout" role="alert" hidden></p><div class="cb-rij">' + (nodig ? '<button type="button" class="cb-knop cb-koraal" data-jok="1" disabled>' + (nodig === 1 ? 'Neem dit talent aan' : 'Neem deze twee aan') + '</button>' : (plekTip() ? '<button type="button" class="cb-knop cb-koraal" data-jweg="1" ' + plekTip()[2] + '>' + plekTip()[1] + '</button>' : '')) + '<button type="button" class="cb-knop cb-rand" data-jweg="1">Later kiezen</button></div>';
    document.body.appendChild(d);
    d.addEventListener('close', function(){ d.remove(); });
    d.addEventListener('click', function(e){
      if (e.target === d || e.target.closest('[data-jweg]')){ d.close(); return; }
      var b = e.target.closest('[data-jk]'), ok = d.querySelector('[data-jok]');
      if (b){
        var id = b.getAttribute('data-jk'), i = keus.indexOf(id);
        if (i >= 0) keus.splice(i, 1); else { if (keus.length >= nodig) keus.shift(); keus.push(id); }
        d.querySelectorAll('[data-jk]').forEach(function(x){ x.setAttribute('aria-pressed', keus.indexOf(x.getAttribute('data-jk')) >= 0); });
        ok.disabled = keus.length !== nodig; return;
      }
      if (!e.target.closest('[data-jok]') || ok.disabled) return;
      ok.disabled = true;
      api('/jeugddag', { ids: keus }).then(function(r){
        if (!r.club){ var f = $('cbJeugdFout'); f.textContent = (r.fout || 'Dat lukte niet') + '.'; f.hidden = false; ok.disabled = false; return; }
        club = r.club; opst = null; tekenBalk(); if (scherm === 'huis') tekenHuis();
        var zin = r.erbij.join(' en ') + (r.erbij.length === 1 ? ' hoort' : ' horen') + ' nu bij je club.';
        /* in hetzelfde venster de tweede stap: wie volg je? */
        if (club.volgt) metSeizoen(function(S){ if (S && d.open) S.kiesTalent(d, zin); else { d.close(); melding(zin); } });
        else { d.close(); melding(zin + ' Laat ze spelen, dan worden ze beter.'); }
      });
    });
    d.showModal();
  }
  document.addEventListener('click', function(e){
    if (!e.target.closest) return;
    if (e.target.closest('[data-jeugddag]')) jeugddag();
    if (e.target.closest('[data-persnaar]')){ var m = document.querySelector('#cb-huis .cb-huismeer'); if (m){ m.open = true; m.scrollIntoView({ behavior: rustig() ? 'auto' : 'smooth', block: 'start' }); } }
  });
  /* (2.2) de vorige keer dat je dit seizoen tegen deze club speelde (tg.vorige, van de server). Heb je die wedstrijd nog niet gekeken op
     dit apparaat, dan staat de uitslag er niet bij. Hier telt GEZIEN zelf en niet ongezien(): die geeft na vijf dagen altijd false, en twee clubs
     treffen elkaar meestal pas weken later weer */
  function vorigeKeer(tg){
    var v = kan('2.2') && tg && tg.vorige; if (!v) return '';
    var sl = wedSleutel({ s: 'wedstrijd', dag: v.dag, div: v.div, m: v.m }), gezien = !!GEZIEN && GEZIEN.indexOf(sl) >= 0;
    return '<button type="button" class="cb-link cb-vorigekeer" data-kijk="' + esc(sl) + '" title="Kijk deze wedstrijd terug">' + (gezien ? 'Eerder dit seizoen: ' + v.voor + '-' + v.tegen + ' ' + ({ w: 'gewonnen', g: 'gelijk', v: 'verloren' })[v.u] + ', ' + (v.thuis ? 'thuis' : 'uit') : 'Jullie speelden dit seizoen al. Kijk hoe het afliep') + '</button>';
  }
  function tekenHuis(){
    if (!club) return;
    if (scherm === 'training' && kan('2.2')) return tekenTraining();   /* bouwen gaat nu op een eigen scherm */
    var t = club, tg = liga && liga.tegen, l = liga || {};
    var stand = l.clubs || [], mij = stand.findIndex(function(x){ return x.jij; }), rij = stand.slice(Math.max(0, mij - 1), Math.max(0, mij - 1) + 3);
    var kerstKaart = '';
    if (l.kerst && !l.kerst.klaar){
      var kk = l.kerst, mijnG = kk.groepen.filter(function(g){ return g.mijn; })[0];
      kerstKaart = '<div class="cb-kaart cb-kerstkaart"><div class="cb-rij"><h3>' + bekerIcoon(20, '#F26749') + ' Kerstbeker</h3><button type="button" class="cb-link" data-naar="beker">schema</button></div>' +
        '<p class="cb-klein" style="margin:0">' + (l.vakantie ? 'Het is kerstvakantie: geen competitie, wel de Kerstbeker. ' : 'In de kerstvakantie ligt de competitie stil. Dan speelt iedereen de Kerstbeker. ') +
        (mijnG ? 'Jij zit in poule ' + mijnG.naam + '. ' : 'Je club doet niet mee: de loting was al. ') + (kk.volgende ? 'Volgende ronde ' + tijdTekst(kk.volgende) + '. ' : '') + (mijnG ? '<button type="button" class="cb-link" data-naar="beker">Bekijk de loting</button>' : '') + '</p></div>';
    }
    if (!l.kerst){
      var ksL = kerstStraks();
      if (ksL && ksL.loting > nu() && ksL.loting - nu() < 14 * 864e5) kerstKaart = '<div class="cb-kaart cb-kerstkaart"><div class="cb-rij"><h3>' + bekerIcoon(20, '#F26749') + ' Kerstbeker</h3><button type="button" class="cb-link" data-naar="beker">schema</button></div>' + lotKlok(ksL) + '</div>';
    }
    var lenteK = lenteKaart();
    var rivaalKaart = '';
    {
      var rv = club.rivaal, kandidaten = (l.clubs || []).filter(function(x){ return !x.jij && !x.bot && x.plek != null; });
      /* de derbystand en de Derbybeker tellen een wedstrijd meteen mee: wachten tot je die derby bekeken hebt */
      var derby = rv && derbyOngezien(rv.naam);
      if (derby) rivaalKaart = '<div class="cb-kaart cb-rivaal"><div class="cb-rij"><h3>' + ic('&#9876;', 'rivaal', 24) + ' Aartsrivaal</h3></div><p class="cb-rv-naam">' + esc(rv.naam) + '</p><p class="cb-klein" style="margin:0">Je hebt jullie laatste derby nog niet gezien. Daarna staat hier weer de onderlinge stand. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(derby)) + '">Bekijk de derby</button></p></div>';
      else if (rv) rivaalKaart = '<div class="cb-kaart cb-rivaal"><div class="cb-rij"><h3>' + ic('&#9876;', 'rivaal', 24) + ' Aartsrivaal</h3>' + (rv.kan <= nu() && kandidaten.length ? '<button type="button" class="cb-link" id="cbRivaalAnders">wijzigen</button>' : '') + '</div>' +
        '<p class="cb-rv-naam">' + esc(rv.naam) + '</p><p class="cb-klein" style="margin:0">Onderling: ' + rv.w + ' gewonnen, ' + rv.g + ' gelijk, ' + rv.v + ' verloren. Een derby winnen levert ' + R.derbyBonus + ' munten extra op, gelijk ' + R.derbyGelijk + '.</p>' +
        '<p class="cb-rv-beker' + (rv.beker === 'ik' ? ' ik' : '') + '">' + bekerIcoon(20, rv.beker === 'ik' ? '#D4A93A' : '#83A5F2', 'beker') + '<span>' + (rv.beker === 'ik' ? '<b>De Derbybeker staat bij jou.</b> Verlies je de volgende derby, dan verhuist hij.' : rv.beker === 'rivaal' ? '<b>De Derbybeker staat bij ' + esc(rv.naam) + '.</b> Win de volgende derby en hij is van jou: +' + R.derbyBeker + ' munten.' : '<b>De Derbybeker is nog van niemand.</b> Wie de eerstvolgende derby wint, krijgt hem.') + '</span></p>' +
        ((rv.lijst || []).length ? '<ul class="cb-rv-lijst" aria-label="De laatste derby\'s">' + rv.lijst.slice().reverse().map(function(x){ return '<li class="' + x.u + '"><b>' + x.voor + '-' + x.tegen + '</b><span>' + (x.thuis ? 'thuis' : 'uit') + ', ' + new Date(x.t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }) + '</span><i>' + ({ w: 'gewonnen', g: 'gelijk', v: 'verloren' })[x.u] + '</i></li>'; }).join('') + '</ul>' : '') +
        '<div class="cb-rv-kies" id="cbRivaalKies" hidden></div></div>';
      else if (kandidaten.length) rivaalKaart = '<div class="cb-kaart cb-rivaal"><h3>' + ic('&#9876;', 'rivaal', 24) + ' Kies je aartsrivaal</h3><p class="cb-klein" style="margin:0">Een wedstrijd tegen je rivaal is een derby: winnen levert ' + R.derbyBonus + ' munten extra op en je komt in de krant. Je kunt je rivaal na ' + R.rivaalWachten + ' dagen weer wijzigen.</p><div class="cb-rv-kies" id="cbRivaalKies"></div></div>';
    }
    var superKaart = '';
    if (l.supercup && !l.supercup.klaar && (l.supercup.a.jij || l.supercup.b.jij)){
      var su = l.supercup, ikA = su.a.jij;
      superKaart = '<div class="cb-kaart cb-bekerkaart"><div class="cb-rij"><h3>' + bekerIcoon(20, '#83A5F2') + ' Supercup</h3><button type="button" class="cb-link" data-naar="beker">meer</button></div><p class="cb-klein" style="margin:0">Jij speelt ' + tijdTekst(su.t) + ' de Supercup ' + (ikA ? 'thuis tegen ' + esc(su.b.naam) : 'uit bij ' + esc(su.a.naam)) + '. ' + (ikA ? 'Je bent kampioen van de ' + C.divNaam(1) + '.' : su.reden === 'beker' ? 'Je won de Klassenbeker.' : 'Je werd tweede in de ' + C.divNaam(1) + '.') + '</p></div>';
    }
    var mijnPo = l.playoff && !l.playoff.klaar ? l.playoff.weds.filter(function(w){ return w.a.jij || w.b.jij; })[0] : null;
    if (mijnPo){
      var poA = mijnPo.a.jij;
      superKaart += '<div class="cb-kaart cb-bekerkaart cb-po"><div class="cb-rij"><h3>Play-offs</h3><button type="button" class="cb-link" data-naar="stand">stand</button></div><p class="cb-klein" style="margin:0">Jij speelt ' + tijdTekst(l.playoff.t) + ' play-offs ' + (poA ? 'thuis tegen ' + esc(mijnPo.b.naam) : 'uit bij ' + esc(mijnPo.a.naam)) + '. ' +
        (poA ? 'Win je, dan blijf je in de ' + esc(C.divNaam(mijnPo.boven)) + '. Verlies je, dan speel je volgend seizoen in de ' + esc(C.divNaam(mijnPo.onder)) + '.' : 'Win je, dan promoveer je naar de ' + esc(C.divNaam(mijnPo.boven)) + '. Verlies je, dan blijf je in de ' + esc(C.divNaam(mijnPo.onder)) + '.') + ' Bij gelijkspel volgen strafschoppen.</p></div>';
    }
    var lw = lenteTussen(), wedstrijd = l.vakantie && !tg && !lw ? '' : '<div class="cb-kaart cb-huiswed">' + (lw ? '<div class="cb-rij"><h3>' + esc(lw.kop) + '</h3>' + (lw.t ? '<span class="cb-klein">' + dagKort(lw.t) + ' ' + uurTekst(lw.t) + '</span>' : '') + '</div><p class="cb-klein" style="margin:0">' + lw.zin + '</p>' +
      (lw.t ? '<div class="cb-aftel"><b id="cbAftel" data-t="' + lw.t + '">' + duur(lw.t - nu()) + '</b><span>' + lw.span + '</span></div>' : '') : '<div class="cb-rij"><h3>' + (tg ? (tg.beker ? esc(tg.beker) + ', ' + esc(tg.rondeNaam || '') : 'Speelronde ' + tg.ronde) : 'Volgende wedstrijd') + '</h3><span class="cb-klein">' + (tg ? (tg.vrij ? 'vrij' : tg.thuis ? 'thuis' : 'uit') + ' · ' : '') + dagKort((tg && tg.tijd) || l.volgende || C.volgendeWedstrijd(nu())) + ' ' + uurTekst((tg && tg.tijd) || l.volgende || C.volgendeWedstrijd(nu())) + '</span></div>' +
      (tg && tg.vrij ? '<p class="cb-klein" style="margin:0">Deze ronde ben je vrij. Je speelt vriendschappelijk tegen een computerclub: telt niet mee en kost geen fitheid, maar levert wel munten op.</p>' : '') +
      (tg && !tg.vrij ? '<div class="cb-duel"><div>' + logo(tg.thuis ? t : tg, 40) + '<b>' + esc(tg.thuis ? t.naam : tg.naam) + '</b></div><span class="cb-tegen">tegen</span><div>' + logo(tg.thuis ? tg : t, 40) + '<b>' + esc(tg.thuis ? tg.naam : t.naam) + '</b></div></div>' + vorigeKeer(tg) : '') +
      '<div class="cb-aftel"><b id="cbAftel" data-t="' + ((tg && tg.tijd) || l.volgende || C.volgendeWedstrijd(nu())) + '">' + duur(((tg && tg.tijd) || l.volgende || C.volgendeWedstrijd(nu())) - nu()) + '</b><span>tot de aftrap</span></div>') +
      ((t.opstSets || []).length ? '<div class="cb-huissets"><span class="cb-klein">Snel kiezen</span>' + t.opstSets.map(function(x, i){ var aan = setActief(x); return '<button type="button" class="cb-knop cb-smal ' + (aan ? 'cb-oker' : 'cb-rand') + '" data-huisset="' + i + '" aria-pressed="' + aan + '" title="' + esc(x.formatie) + '">' + esc(x.naam) + '</button>'; }).join('') + '</div>' : '') +
      '<button type="button" class="cb-knop cb-rand cb-smal" data-naar="opstelling">Opstelling en tactiek</button>' +
      (function(){ var ld = lw ? (lw.na ? 'hangt af van je uitslag' : '') : tg ? lenteDaarna(tg) : null; if (lw || ld) return ld ? '<span class="cb-klein">Daarna: ' + ld + '</span>' : '';
        var dn = tg && tg.beker ? l.tegenComp : l.daarna, dt = tg && tg.beker ? (l.volgende || C.volgendeWedstrijd(nu())) : C.daarna(nu()); return dn ? '<span class="cb-klein">Daarna: ' + dagKort(dt) + ', ' + (dn.vrij ? 'vrij' : (dn.thuis ? 'thuis tegen ' : 'uit bij ') + esc(dn.naam)) + '</span>' : ''; })() + '</div>';
    var ministand = '<div class="cb-kaart"><div class="cb-rij"><h3>' + C.divNaam(t.div || 1) + '</h3><button type="button" class="cb-link" data-naar="stand">hele stand</button></div>' +
      (rij.length ? '<ol class="cb-ministand">' + rij.map(function(x){ return '<li' + (x.jij ? ' class="jij"' : '') + '><span>' + (stand.indexOf(x) + 1) + '</span><i style="background:' + x.k1 + '"></i><b>' + esc(x.naam) + '</b><em>' + x.p + '</em></li>'; }).join('') + '</ol>' : '<p class="cb-klein" style="margin:0">Na de eerste speelronde staat hier de stand.</p>') + '</div>';
    var tb = trainBouw(t), complex = tb.complex;
    var nieuws = (t.nieuws || []).slice(0, 3).map(nieuwsRegel).join(''), sp = spoiler('competitie');
    if (sp) ministand = '<div class="cb-kaart"><div class="cb-rij"><h3>' + C.divNaam(t.div || 1) + '</h3></div><p class="cb-klein" style="margin:0">De stand zie je als je je laatste wedstrijd hebt gekeken. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(sp)) + '">Nu kijken</button></p></div>';
    var stadion = stadionKaart(t);
    if (kan('2.2')){ huisRustig({ wedstrijd: wedstrijd, lente: lenteK, kerst: kerstKaart, super: superKaart, stand: ministand, rivaal: rivaalKaart, nieuws: nieuws }); return; }
    /* een nieuwe club ziet eerst de drie eerste stappen; de kaarten over de app en de meldingen komen daarna */
    var start = startKaart();
    $('cb-huis').innerHTML = '<h2 class="sronly">Clubhuis</h2>' + (startDeel ? '' : start || appKaart() + (pushStaatAan() ? '' : meldKaart())) +
      '<div class="cb-huiskop">' + watNu() + wedstrijd + elftalKaart() + '</div>' +
      '<div class="cb-huis">' +
        '<section class="cb-kol cb-midden" aria-label="Training en bouw">' + persKaart() +
          tb.kaart +
          bouwVak(t, stadion + complex + medischKaart(t) + academieKaart(t)) + '</section>' +
        '<section class="cb-kol" aria-label="Je club en je divisie">' + elfKaart() + lenteK + kerstKaart + superKaart + bekerKaart() + pupilKaart(false) + topperKaart(false) + legendeKaart(false) + ministand + doelKaart() + rivaalKaart + oefenKaart() +
          (nieuws ? '<div class="cb-kaart"><div class="cb-rij"><h3>Nieuws van je club</h3><button type="button" class="cb-link" data-naar="krant">krant</button></div><ul class="cb-nieuws">' + nieuws + '</ul></div>' : '') + '</section></div>';
    if (pushStaatAan()) $('cb-huis').insertAdjacentHTML('beforeend', meldKaart());
    $('cb-huis').insertAdjacentHTML('beforeend', roadmapRegel());
    pushBijhouden();
    persKoppel();
    if (!club.rivaal) rivaalKeuze();
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-up]'); if (!b || b.disabled) return;
    b.disabled = true;
    api('/upgrade', { wat: b.getAttribute('data-up') }).then(function(j){ if (j.club){ club = j.club; tekenBalk(); if (scherm === 'training') tekenTraining(); else tekenHuis(); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
  });
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-kijk]'); if (!b) return;
    var w2 = b.getAttribute('data-kijk');
    if (w2 === 'oefen' || w2.indexOf('oefen:') === 0){ wedKeuze = { oefen: true, sl: w2.slice(6) }; naar('wedstrijd'); return; }
    var x = w2.split('|'); wedKeuze = { dag: x[0], div: +x[1], m: +x[2] }; if (x[3]) wedKeuze.spring = +x[3]; naar('wedstrijd');
  });

  /* ---------- vragen ---------- */
  var vraag = null, versnelJob = '';
  /* de vakregels: niet twee dagen op rij munten met hetzelfde vak, en de weekbonus (server/vakregels.js) */
  function vakInfo(){ return (club && club.vakken) || { geblokt: [], week: [], bonus: 0, nodig: R.weekVakken, weekBonus: R.weekBonus }; }
  function geblokt(v){ return vakInfo().geblokt.indexOf(v) >= 0; }
  function vakNaam(v){ return (VAKKEN.filter(function(x){ return x[0] === v; })[0] || [v, v])[1]; }
  function vakWaarschuwing(v){ return geblokt(v) ? '<p class="cb-waarschuw">Met ' + esc(vakNaam(v)) + ' verdiende je gisteren de meeste munten. Vandaag levert dit vak geen munten op, wel gaat je training of bouw sneller. Kies een ander vak.</p>' : ''; }
  function weekKaart(){
    var i = vakInfo(), n = i.week.length, nodig = i.nodig || R.weekVakken;
    return '<div class="cb-kaart cb-week' + (i.bonus ? ' gehaald' : '') + '"><div class="cb-rij"><h3>Weekbonus</h3><b>' + (i.bonus ? '+' + i.bonus + ' gehaald' : Math.min(n, nodig) + ' van ' + nodig + ' vakken') + '</b></div>' +
      '<div class="cb-meter"><i style="width:' + Math.min(100, n / nodig * 100) + '%;background:' + (i.bonus ? '#83A5F2' : '#EA9836') + '"></i></div>' +
      '<p class="cb-klein" style="margin:0">' + (i.bonus ? 'Deze week heb je ' + n + ' vakken geoefend. Maandag begint een nieuwe week.' : 'Beantwoord deze week in ' + nodig + ' verschillende vakken een vraag goed: +' + i.weekBonus + ' munten. Nog ' + (nodig - n) + (nodig - n === 1 ? ' vak' : ' vakken') + ' te gaan.') + '</p>' +
      '<div class="cb-vakchips">' + VAKKEN.map(function(v){ var aan = i.week.indexOf(v[0]) >= 0, weg = geblokt(v[0]); return '<span class="' + (aan ? 'aan' : '') + (weg ? ' weg' : '') + '" title="' + (aan ? 'deze week gedaan' : 'nog niet deze week') + (weg ? '; gisteren munten, vandaag niet' : '') + '">' + (aan ? ic('&#10003; ', 'vink', 16) : '') + esc(v[1]) + '</span>'; }).join('') + '</div></div>';
  }
  function tekenVragen(job){
    if (job && job !== 'stil') versnelJob = job;
    if (!club.jobs.some(function(j){ return j.id === versnelJob; })) versnelJob = club.jobs.length ? club.jobs.slice().sort(function(a, b){ return a.eind - b.eind; })[0].id : '';
    var vak = ls('cb-vak') || ls('tb-vak') || 'reken', niv = +(ls('cb-niv') || ls('tb-niv') || 2);
    var j = club.jobs.filter(function(x){ return x.id === versnelJob; })[0];
    $('cb-vragen').innerHTML = tipStrook() + '<div class="cb-vragen"><aside class="cb-kol">' +
      '<div class="cb-kaart"><h2>Vragen beantwoorden</h2><p class="cb-klein">Elk goed antwoord: ' + R.perGoed[niv] + ' munten en ' + R.versnelPer[niv] + ' minuten van je training of bouw. Een hoger niveau levert meer op.</p>' +
        '<label class="cb-veld"><span>Vak</span><select id="cbVak">' + vakOpties(vak) + '</select></label>' +
        '<label class="cb-veld"><span>' + (vak === 'topo' ? 'Kaart' : 'Onderdeel') + '</span><select id="cbDeel">' + deelOpties(vak) + '</select></label>' +
        '<label class="cb-veld"><span>Niveau</span><select id="cbNiv">' + NIVEAUS.map(function(v){ return '<option value="' + v[0] + '"' + (v[0] === niv ? ' selected' : '') + '>' + v[1] + ' · ' + R.perGoed[v[0]] + ' munten</option>'; }).join('') + '</select></label>' + vakWaarschuwing(vak) + '</div>' + kentKaart(vak) + doelenKaart(vak) +
      '<div class="cb-kaart"><h3>Wat je versnelt</h3>' + (club.jobs.length ? '<label class="cb-veld"><span class="sronly">Training of bouw</span><select id="cbJob">' + club.jobs.map(function(x){ return '<option value="' + x.id + '"' + (x.id === versnelJob ? ' selected' : '') + '>' + esc(watTekst(x.wat)) + ' ' + x.naar + '</option>'; }).join('') + '</select></label>' +
        '<div class="cb-groot" id="cbJobTijd">' + (j ? duur(j.eind - nu()) : '') + '</div>' : '<p class="cb-klein">Er wordt nu niets getraind of gebouwd. Je verdient wel munten.</p>') + '</div>' +
      '<div class="cb-kaart"><div class="cb-rij"><span>Vandaag verdiend</span><b>' + club.dag + ' / ' + R.dagMax + '</b></div><div class="cb-meter"><i style="width:' + Math.min(100, club.dag / R.dagMax * 100) + '%;background:#EA9836"></i></div><p class="cb-klein" style="margin:0">Haal je vandaag minder dan ' + R.dagMinimum + ', dan vullen we morgen aan tot ' + R.dagMinimum + '.</p></div>' +
      '</aside><section class="cb-kaart cb-vraagvak" id="cbVraag" aria-live="polite"><p class="cb-klein">Even een vraag ophalen...</p></section></div>';
    $('cbVak').addEventListener('change', function(){ ls('cb-vak', this.value); vraag = null; vakTerug = 'cbVak'; tekenVragen('stil'); });
    $('cbDeel').addEventListener('change', function(){ ls('cb-deel-' + vak, this.value); vraag = null; tipBij(); nieuweVraag(); });
    $('cbNiv').addEventListener('change', function(){ ls('cb-niv', this.value); vraag = null; vakTerug = 'cbNiv'; tekenVragen('stil'); });
    if ($('cbJob')) $('cbJob').addEventListener('change', function(){ versnelJob = this.value; tekenVragen('stil'); });
    if (vakTerug){ var vt = $(vakTerug); vakTerug = ''; if (vt) vt.focus({ preventScroll: true }); }
    if (vraag && vraag.vak === vak && !vraag.klaar) toonVraag(); else nieuweVraag();
  }
  /* (2.4) de tip van je docent: een onderwerp met een reden. Meedoen mag, en het levert evenveel munten op als andere vragen */
  function tipStrook(){
    var t = C.tipNu(nu()); if (!t) return '';
    var bezig = (ls('cb-vak') || ls('tb-vak') || 'reken') === t.vak && (!t.tp || deelNu(t.vak) === t.tp), deel = t.deel || '';
    return '<section class="cb-doctip" id="cbTip" aria-labelledby="cbTipKop"><div><h2 id="cbTipKop">Tip van je docent</h2><p class="cb-tipwat"><b>' + esc(vakNaam(t.vak)) + (deel ? ': ' + esc(deel) : '') + '</b>' + (t.reden ? '<q>' + esc(t.reden) + '</q>' : '') + '</p>' +
      (bezig && !geblokt(t.vak) ? '' : '<p class="cb-tipmag">' + (geblokt(t.vak) ? 'Vandaag geeft dit vak geen munten, want gisteren verdiende je er de meeste mee. Oefenen mag wel.' : 'Meedoen mag. Je verdient evenveel munten als met andere vragen.') + '</p>') + '</div>' +
      (bezig ? '<span class="cb-tipbezig">Je oefent dit nu</span>' : '<button type="button" class="cb-knop cb-oker" data-tip="1">Oefen dit</button>') + '</section>';
  }
  function tipBij(){ var el = $('cbTip'); if (el && !el.contains(document.activeElement)) el.outerHTML = tipStrook(); }
  document.addEventListener('click', function(e){
    if (!e.target.closest || !e.target.closest('[data-tip]')) return;
    var t = C.tipNu(nu()); if (!t){ tekenVragen('stil'); return; }
    gebruikt('tip:oefen'); oefenDeel(t.vak, t.tp || '');
  });
  /* de onderdelen van een vak (de server stuurt ze mee met een vraag); bij topografie de kaarten */
  var delenVan = {}, vakTerug = '', vraagFocus = false, vraagNr = 0;
  function deelNu(vak){ var d = ls('cb-deel-' + vak) || ''; return vak === 'topo' ? d || 'eu' : d; }
  function deelOpties(vak){
    var l = delenVan[vak] || [], nu1 = deelNu(vak);
    if (!l.length && nu1) l = [[nu1, 'Even laden...']];
    return (vak === 'topo' ? '' : '<option value="">Alle onderdelen door elkaar</option>') + l.map(function(d){ return '<option value="' + esc(d[0]) + '"' + (d[0] === nu1 ? ' selected' : '') + '>' + esc(d[1].charAt(0).toUpperCase() + d[1].slice(1)) + '</option>'; }).join('');
  }
  /* het weekdoel: een vak dat je zelf kiest, en daarin een aantal goede antwoorden */
  var wdKies = false;
  function weekdoelKaart(){
    var w = club.weekdoel; if (!w) return '';
    if (w.klaar) return '<div class="cb-kaart cb-weekdoel gehaald"><div class="cb-rij"><h3>Weekdoel</h3><b>+' + w.munten + ' gehaald</b></div><div class="cb-meter"><i style="width:100%"></i></div><p class="cb-klein" style="margin:0">' + w.doel + ' goede antwoorden bij ' + esc(vakNaam(w.vak).toLowerCase()) + '. Maandag kies je een nieuw doel.</p></div>';
    if (!w.vak || (wdKies && !w.n)){
      var anders = VAKKEN.filter(function(v){ return w.keus.indexOf(v[0]) < 0; })[0];
      return '<div class="cb-kaart cb-weekdoel"><h3>Kies je weekdoel</h3><p class="cb-klein">Kies een vak en geef daarin deze week ' + w.doel + ' goede antwoorden: +' + w.munten + ' munten, bovenop wat je per dag kunt verdienen.' + (anders ? ' ' + esc(anders[1]) + ' deed je vorige week het meest; dat vak staat er daarom niet bij.' : '') + '</p>' +
        '<div class="cb-wdkies"><label class="sronly" for="cbWdVak">Vak voor je weekdoel</label><select id="cbWdVak">' + VAKKEN.filter(function(v){ return w.keus.indexOf(v[0]) >= 0; }).map(function(v){ return '<option value="' + v[0] + '"' + (v[0] === w.vak ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('') + '</select><button type="button" class="cb-knop cb-rand" id="cbWdKies">Kies</button></div></div>';
    }
    return '<div class="cb-kaart cb-weekdoel"><div class="cb-rij"><h3>Weekdoel: ' + esc(vakNaam(w.vak)) + '</h3><b>' + w.n + ' van ' + w.doel + '</b></div><div class="cb-meter"><i style="width:' + Math.min(100, w.n / w.doel * 100) + '%;background:#EA9836"></i></div>' +
      '<p class="cb-klein" style="margin:0">Nog ' + (w.doel - w.n) + (w.doel - w.n === 1 ? ' goed antwoord' : ' goede antwoorden') + ' bij ' + esc(vakNaam(w.vak).toLowerCase()) + ' voor +' + w.munten + ' munten.' + (w.n ? '' : ' <button type="button" class="cb-link" id="cbWdAnders">ander vak</button>') + '</p></div>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#cbWdAnders')){ wdKies = true; doelOpen.week = true; tekenVragen('stil'); return; }
    var b = e.target.closest('#cbWdKies'); if (!b) return;
    b.disabled = true;
    api('/weekdoel', { vak: $('cbWdVak').value }).then(function(j){
      if (!j.club){ melding(j.fout || 'Dat lukte niet.'); b.disabled = false; return; }
      club = j.club; wdKies = false; delete doelOpen.week; ls('cb-vak', club.weekdoel.vak); vraag = null; tekenVragen('stil');
    });
  });
  /* (2.0) alle doelen bij de vragen in een kaart: per doel een regel met de stand, de uitleg klapt open */
  var doelOpen = {}, tipVakken = false;   /* tipVakken: zelf opengeklapt terwijl er een tip staat */
  function doelenKaart(vak){
    var w = club.weekdoel, i = vakInfo(), nodig = i.nodig || R.weekVakken, kr = Math.min(club.goedReeks || 0, R.kampReeks), zs = club.zwakSet, zn = (club.zwak || []).length;
    var rij = [];
    if (w) rij.push(['week', w.klaar || w.vak ? 'Weekdoel: ' + esc(vakNaam(w.vak)) : 'Weekdoel', w.klaar ? 'gehaald' : w.vak ? w.n + ' van ' + w.doel : 'kies een vak', w.klaar ? 1 : w.vak ? w.n / w.doel : 0, weekdoelKaart(), !w.klaar && (!w.vak || wdKies)]);
    /* (2.4) staat er een tip van de docent, dan is deze rij een dichte regel zonder balk, onderaan */
    var tip = C.tipNu(nu()), vakRij = (['vakken', 'Verschillende vakken', i.bonus ? 'gehaald' : Math.min(i.week.length, nodig) + ' van ' + nodig, tip ? null : i.bonus ? 1 : i.week.length / nodig, weekKaart()]); if (!tip) rij.push(vakRij);
    rij.push(['kamp', 'Goed op rij', club.kampVandaag ? 'gehaald' : kr + ' van ' + R.kampReeks, club.kampVandaag ? 1 : kr / R.kampReeks, kampKaart()]);
    if ((zs || zn) && !kan('2.2')) rij.push(['zwak', 'Zwakke plek oefenen', zs ? 'nog ' + zs.n : 'dubbele munten', null, zwakKaart(vak), !!zs]);
    if (tip) rij.push(vakRij);
    return '<div class="cb-kaart cb-doelen"><h3>Jouw doelen</h3>' + rij.map(function(r){
      var open = tip && r[0] === 'vakken' && !tipVakken ? false : r[0] in doelOpen ? doelOpen[r[0]] : !!r[5];
      return '<details data-doelrij="' + r[0] + '"' + (open ? ' open' : '') + '><summary><span>' + r[1] + '</span><b' + (r[2] === 'gehaald' ? ' class="gehaald"' : '') + '>' + r[2] + '</b>' + (r[3] == null ? '' : '<i class="cb-meter"><i style="width:' + Math.min(100, r[3] * 100).toFixed(0) + '%;background:' + (r[3] >= 1 ? '#83A5F2' : '#EA9836') + '"></i></i>') + '</summary>' + r[4] + '</details>';
    }).join('') + '</div>';
  }
  document.addEventListener('toggle', function(e){ var d = e.target; if (d && d.matches && d.matches('.cb-doelen details')){ var dr = d.getAttribute('data-doelrij'); if (dr === 'vakken' && C.tipNu(nu())){ tipVakken = d.open; if (!d.open) return; } doelOpen[dr] = d.open; } }, true);
  /* trainingskamp: goede antwoorden op rij */
  function kampKaart(){
    var r = Math.min(club.goedReeks || 0, R.kampReeks), stip = '';
    for (var i = 0; i < R.kampReeks; i++) stip += '<i' + (i < r ? ' class="aan"' : '') + '></i>';
    return '<div class="cb-kaart cb-kamp"><div class="cb-rij"><h3>Trainingskamp</h3><span class="cb-klein">' + (club.kampVandaag ? 'vandaag gehaald' : r + ' / ' + R.kampReeks) + '</span></div>' +
      (club.kampVandaag ? '<p class="cb-klein" style="margin:0">Je selectie kreeg vandaag al een dag herstel extra. Morgen kan het weer.</p>' :
        '<div class="cb-kamp-stip" aria-hidden="true">' + stip + '</div><p class="cb-klein" style="margin:0">Beantwoord ' + R.kampReeks + ' vragen op rij goed: je hele selectie krijgt dan een dag herstel extra (+' + R.kampFit + ' fitheid). Een fout zet de teller op nul.</p>') + '</div>';
  }
  /* zwakke plek: het onderwerp dat vaak fout gaat, met een oefenset met dubbele munten */
  function zwakKaart(vak){
    var zs = club.zwakSet, naam = function(v){ return (VAKKEN.filter(function(x){ return x[0] === v; })[0] || [0, ''])[1]; };
    if (zs) return '<div class="cb-kaart cb-zwak"><h3>Oefenset: ' + esc(zs.deel || 'je zwakke plek') + '</h3><p class="cb-klein" style="margin:0">Nog ' + zs.n + (zs.n === 1 ? ' vraag' : ' vragen') + ' uit ' + esc(naam(zs.vak).toLowerCase()) + ', elk goed antwoord levert dubbele munten op.' + (zs.vak !== vak ? ' Kies het vak ' + esc(naam(zs.vak).toLowerCase()) + ' om verder te gaan.' : '') + '</p></div>';
    var l = club.zwak || [];
    if (!l.length) return '<div class="cb-kaart cb-zwak"><h3>Zwakke plek</h3><p class="cb-klein" style="margin:0">Gaat een onderwerp vaak fout, dan zie je het hier. Je kunt het dan oefenen voor dubbele munten.</p></div>';
    return '<div class="cb-kaart cb-zwak"><h3>Zwakke plek</h3><ul class="cb-zwaklijst">' + l.map(function(x){
      return '<li><div><b>' + esc(x.deel || 'een onderwerp') + '</b><small>' + esc(naam(x.vak)) + ' &middot; ' + x.g + ' van de ' + (x.g + x.f) + ' goed</small></div><button type="button" class="cb-knop cb-rand" data-zwak="' + esc(x.vak) + '|' + esc(x.tp) + '">Oefen ' + R.zwakSet + ' vragen</button></li>';
    }).join('') + '</ul><p class="cb-klein" style="margin:0">In de oefenset levert elk goed antwoord dubbele munten op.</p></div>';
  }
  var zwakStart = '';
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-zwak]'); if (!b) return;
    var d = b.getAttribute('data-zwak'), i = d.indexOf('|');
    ls('cb-vak', d.slice(0, i)); zwakStart = d.slice(i + 1); vraag = null; tekenVragen('stil');
    if (kan('2.2')) naarVraag();
  });
  /* ---------- (2.2) Wat kan ik al? ----------
     club.kent (server, kentVan) = { vak: { n: aantal antwoorden, o: [[onderdeel, naam, stand]] } }. De stand is een van de drie woorden hieronder.
     Nooit negatief: er staat wat je oefende en hoe je verder kunt. De oefenset met dubbele munten hoort hier ook bij. */
  var KENTWOORD = ['net begonnen', 'onderweg', 'gaat goed'], kentOpen = null, kentVakOpen = {};
  function kentLijst(){ var k = club.kent || {}; return VAKKEN.filter(function(v){ return k[v[0]] && k[v[0]].o.length; }).map(function(v, i){ return [v, i]; }).sort(function(a, b){ return k[b[0][0]].n - k[a[0][0]].n || a[1] - b[1]; }).map(function(x){ return x[0]; }); }
  /* de keuzelijst van vakken: wat je vaak doet bovenaan (hoogstens drie, na tien antwoorden), daarna de vaste volgorde */
  function vakOpties(vak){
    function optie(v){ return '<option value="' + v[0] + '"' + (v[0] === vak ? ' selected' : '') + '>' + v[1] + (geblokt(v[0]) ? ' (vandaag geen munten)' : '') + '</option>'; }
    var vaak = kan('2.2') ? kentLijst().filter(function(v){ return club.kent[v[0]].n >= 10; }).slice(0, 3) : [];
    if (!vaak.length) return VAKKEN.map(optie).join('');
    return '<optgroup label="Doe je vaak">' + vaak.map(optie).join('') + '</optgroup><optgroup label="Andere vakken">' + VAKKEN.filter(function(v){ return vaak.indexOf(v) < 0; }).map(optie).join('') + '</optgroup>';
  }
  function kentKaart(vak){
    if (!kan('2.2')) return '';
    var k = club.kent || {}, l = kentLijst(), zs = club.zwakSet, goed = 0, tot = 0, dubbel = {}, bezig = false;
    l.forEach(function(v){ tot += k[v[0]].n; k[v[0]].o.forEach(function(x){ if (x[2] === 2) goed++; else if (x[2]) bezig = true; }); });
    if (!zs) (club.zwak || []).forEach(function(x){ dubbel[x.vak + '|' + x.tp] = 1; });
    function naam(v, x){ var d = x[1] || ((delenVan[v] || []).filter(function(y){ return y[0] === x[0]; })[0] || [0, ''])[1] || x[0]; return d.charAt(0).toUpperCase() + d.slice(1); }
    var eerst = l.some(function(v){ return v[0] === vak; }) ? vak : l.length ? l[0][0] : '';
    var html = '';
    if (zs) html += '<div class="cb-kentset"><b>Oefenset: ' + esc(zs.deel || vakNaam(zs.vak)) + '</b><p class="cb-klein">Nog ' + zs.n + (zs.n === 1 ? ' vraag' : ' vragen') + ' uit ' + esc(vakNaam(zs.vak).toLowerCase()) + '. Elk goed antwoord levert dubbele munten op.</p>' +
      (zs.vak !== vak ? '<button type="button" class="cb-knop cb-oker cb-smal" data-zwak="' + esc(zs.vak + '|' + zs.tp) + '">Verder met de oefenset</button>' : '') + '</div>';
    if (!l.length) html += '<p class="cb-klein">Hier zie je straks per vak wat al goed gaat. Beantwoord een paar vragen, dan komt het eerste onderdeel er vanzelf bij.</p>';
    else if (tot < 10) html += '<p class="cb-klein">Je bent net begonnen. Beantwoord nog een paar vragen, dan zie je hier steeds beter wat je al kunt.</p>';
    html += l.map(function(v){
      var o = k[v[0]].o.map(function(x){ return [x, dubbel[v[0] + '|' + x[0]] ? 1 : 0]; }).sort(function(a, b){ return b[1] - a[1]; }), g = o.filter(function(x){ return x[0][2] === 2; }).length,
        open = v[0] in kentVakOpen ? kentVakOpen[v[0]] : v[0] === eerst;
      return '<details class="cb-kentvak" data-kentvak="' + v[0] + '"' + (open ? ' open' : '') + '><summary><span>' + esc(v[1]) + '</span><small>' + (g ? g + ' van ' + o.length + ' goed' : KENTWOORD[o.some(function(x){ return x[0][2]; }) ? 1 : 0]) + '</small></summary><ul>' + o.map(function(r){
        var x = r[0], n = naam(v[0], x), sl = esc(v[0] + '|' + x[0]);
        return '<li><div><b>' + esc(n) + '</b><span class="cb-kentw s' + x[2] + '">' + KENTWOORD[x[2]] + '</span>' + (r[1] ? ' <span class="cb-kentw dubbel">dubbele munten</span>' : '') + '</div>' +
          '<button type="button" class="cb-knop cb-rand cb-smal" ' + (r[1] ? 'data-zwak' : 'data-kentdeel') + '="' + sl + '">Oefen dit<span class="sronly">: ' + esc(n) + '</span></button></li>';
      }).join('') + '</ul></details>';
    }).join('');
    if (Object.keys(dubbel).length) html += '<p class="cb-klein">Bij dubbele munten krijg je ' + R.zwakSet + ' vragen over dat onderdeel. Elk goed antwoord telt dan dubbel.</p>';
    if (l.length || club.knie) html += '<p class="cb-klein">' + (l.length ? 'Gaat goed: van je laatste 10 antwoorden waren er minstens 8 goed. ' : '') + (club.knie ? 'Je hebt ' + club.knie + (club.knie === 1 ? ' vraag' : ' vragen') + ' die je eerst fout had nu echt onder de knie.' : '') + '</p>';
    return '<details class="cb-kaart cb-kent" id="cbKent"' + ((kentOpen == null ? zs : kentOpen) ? ' open' : '') + '><summary><h3>Wat kan ik al?</h3><b>' + (zs ? 'oefenset: nog ' + zs.n : goed ? goed + (goed === 1 ? ' onderdeel goed' : ' onderdelen goed') : l.length ? KENTWOORD[bezig ? 1 : 0] : '') + '</b></summary>' + html + '</details>';
  }
  /* na een antwoord: het overzicht bijwerken, maar niet onder iemands vingers */
  function kentBij(){ var el = $('cbKent'); if (el && !el.contains(document.activeElement)) el.outerHTML = kentKaart(ls('cb-vak') || ls('tb-vak') || 'reken'); }
  /* naar de vraag: op de telefoon staat die boven de doelen */
  function naarVraag(){
    var v = $('cbVraag'); if (!v) return; v.setAttribute('tabindex', '-1'); v.focus({ preventScroll: true });
    var r = v.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.6) v.scrollIntoView({ block: 'start', behavior: rustig() ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function(e){
    if (!e.target.closest) return;
    var s = e.target.closest('.cb-kent summary');
    if (s){ var d = s.parentNode; if (d.id === 'cbKent'){ kentOpen = !d.open; if (kentOpen) gebruikt('kent:open'); } else kentVakOpen[d.getAttribute('data-kentvak')] = !d.open; return; }
    var b = e.target.closest('[data-kentdeel]'); if (!b) return;
    var x = b.getAttribute('data-kentdeel'), i = x.indexOf('|'); gebruikt('kent:oefen'); oefenDeel(x.slice(0, i), x.slice(i + 1));
  });
  /* een onderdeel kiezen en meteen naar de vraag */
  function oefenDeel(vak, tp){
    var zs = club.zwakSet;
    ls('cb-vak', vak); ls('cb-deel-' + vak, tp); vraag = null; tekenVragen('stil'); naarVraag();
    if (zs && zs.vak === vak && zs.tp !== tp) melding('Maak eerst je oefenset af: nog ' + zs.n + (zs.n === 1 ? ' vraag' : ' vragen') + '. Daarna krijg je dit onderdeel.');
  }
  function nieuweVraag(){
    var vak = ls('cb-vak') || ls('tb-vak') || 'reken', niv = +(ls('cb-niv') || ls('tb-niv') || 2);
    var zw = zwakStart || (club.zwakSet && club.zwakSet.vak === vak ? club.zwakSet.tp : ''); zwakStart = '';
    $('cbVraag').innerHTML = '<p class="cb-klein">Even een vraag ophalen...</p>';
    var deel = deelNu(vak), nr = ++vraagNr;
    api('/vraag?vak=' + vak + '&niv=' + niv + (zw ? '&zwak=' + encodeURIComponent(zw) : '') + (deel ? '&deel=' + encodeURIComponent(deel) : '')).then(function(j){
      if (nr !== vraagNr || !$('cbVraag')) return;   /* er is alweer een andere vraag gekozen */
      if (j.delen){ delenVan[vak] = j.delen; if ($('cbDeel')) $('cbDeel').innerHTML = deelOpties(vak); }
      if (j.wacht){ if (j.club){ club = j.club; tekenBalk(); } wachtScherm(); return; }
      if (!j.token){ $('cbVraag').innerHTML = '<p>' + esc(j.fout || 'Er kwam geen vraag.') + '</p><button type="button" class="cb-knop cb-rand" id="cbOpnieuw">Opnieuw</button>'; $('cbOpnieuw').onclick = nieuweVraag; return; }
      if ('zwakSet' in j){ club.zwakSet = j.zwakSet; var zk = document.querySelector('.cb-zwak'); if (zk) zk.outerHTML = zwakKaart(vak); kentBij(); }
      vraag = j; toonVraag();
    });
  }
  function toonVraag(){
    /* (snel, stap 5) heeft de vraag een kaart, een kladblad of een rekenmachine, dan moet dat bestand er zijn */
    var bij = vraag.topo ? ['topo'] : []; if (vraag.hulp === 'schema' || vraag.hulp === 'rekenmachine') bij.push(vraag.hulp);
    if (!bijKlaar(bij)){ var vw = vraag; return metBij(bij, function(){ if (vraag === vw && $('cbVraag')) toonVraag(); }); }
    if (window.REKENMACHINE && REKENMACHINE.dicht) REKENMACHINE.dicht();
    stopVoorlezen();
    var v = vraag, naam = (VAKKEN.filter(function(x){ return x[0] === v.vak; })[0] || [0, ''])[1];
    var VORM = { getal: 'Typ alleen het getal. Een kommagetal schrijf je met een komma.', eenheid: 'Typ het getal. De eenheid (zoals kg of cm) mag erbij, met of zonder spatie.', 'eenheid!': 'Typ het getal met de eenheid erbij, bijvoorbeeld 3 kg. Een spatie ertussen hoeft niet.',
      geld: 'Typ het bedrag, bijvoorbeeld 2,50. Het euroteken mag erbij.', procent: 'Typ het getal. Het procentteken mag erbij.', breuk: 'Typ de breuk met een schuine streep, bijvoorbeeld 3/4.', woord: 'Het antwoord is één woord.', tijd: 'Typ de tijd met een dubbele punt, bijvoorbeeld 14:05.',
      zin: 'Het antwoord kan uit meer woorden bestaan. Hoofdletters en de, het of een doen er niet toe.', 'zin!': 'Het antwoord kan uit meer woorden bestaan. Let op de spelling.' };
    $('cbVraag').innerHTML = '<div class="cb-rij cb-vraagkop"><span class="cb-label">' + esc(naam) + (v.deel ? ' · ' + esc(v.deel) : '') + '</span>' +
      (v.her ? '<span class="cb-label cb-her">Terugkomer: deze had je eerder fout. Nu goed levert meer munten op.</span>' : v.uitZwak ? '<span class="cb-label cb-her">' + (kan('2.2') ? 'Extra oefening' : 'Uit je zwakke plek') + '</span>' : '') +
        (KAN_VOORLEZEN && v.vak !== 'eng' ? '<button type="button" class="kr-voorlees cb-vraagvoor" data-voorlees="vraag" aria-pressed="false">' + ic('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', 'geluid', 16, { klasse: 'ic-effen' }) + '<span>Lees voor</span></button>' : '') + '</div>' +
      (v.nog ? '<p class="cb-vraagnog">Maak eerst deze vraag af. Daarna krijg je vragen ' + (v.nog === 'deel' ? 'uit het onderdeel dat' : 'op het niveau dat') + ' je koos.</p>' : '') +
      '<p class="cb-vraag" tabindex="-1">' + esc(v.v) + '</p>' + (v.svg ? '<div class="cb-vraagbeeld">' + v.svg + '</div>' : '') + (v.topo ? '<div class="cb-topo" id="cbTopo"><p class="cb-klein">De kaart laden...</p></div>' : '') +
      (v.open && VORM[v.vorm] ? '<p class="cb-typhint"><b>Zo typ je het:</b> ' + VORM[v.vorm] + '</p>' : '') +
      (v.open ? '<form class="cb-typ" id="cbTyp"><label class="sronly" for="cbTypIn">Jouw antwoord</label><input id="cbTypIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" enterkeyhint="done" placeholder="Typ je antwoord">' +
        '<button type="submit" class="cb-knop cb-room">Controleer</button><span class="cb-klein">Open vraag: ' + Math.round(R.perGoed[v.n] * R.openFactor) + ' munten als het goed is. ' + (v.vak === 'ned' || v.vak === 'eng' ? 'Let op de spelling.' : 'Hoofdletters doen er niet toe.') + '</span></form>' +
        (v.hulp === 'schema' ? '<div class="cb-hulp"><button type="button" class="cb-knop cb-rand" id="cbKlad" aria-expanded="false">Stappenplan: onder elkaar uitrekenen</button><div id="cbKladVak" hidden></div></div>'
          : v.hulp === 'rekenmachine' ? '<div class="cb-hulp"><button type="button" class="cb-knop cb-rand" id="cbRm">Rekenmachine</button><p class="cb-klein">Bedenk eerst hoe je het uitrekent; de rekenmachine doet alleen het cijferwerk.</p><div id="cbRmPlek"></div></div>' : '')
      : '<div class="cb-opties">' + (v.o || []).map(function(o, i){ return '<button type="button" class="cb-optie" data-k="' + i + '"><b>' + 'ABCD'[i] + '</b>' + esc(o) + '</button>'; }).join('') + '</div>') + '<div id="cbUitleg"></div>' +
      '<div class="cb-vraagvoet"><button type="button" class="cb-knop cb-rand cb-smal" id="cbWeetniet"' + (club.wnOver === 0 ? ' disabled' : '') + '>Ik weet het niet</button><span class="cb-klein">' + (club.wnOver === 0 ? 'Dit kan drie keer op rij. Probeer deze vraag zelf.' : v.open || (window.matchMedia && matchMedia('(pointer:coarse)').matches) ? '' : 'Kiezen kan ook met de toetsen A tot en met ' + 'ABCD'[Math.max(0, Math.min(3, (v.o || []).length - 1))] + '.') + '</span></div>';
    $('cbVraag').querySelectorAll('[data-k]').forEach(function(b){ b.addEventListener('click', kies); });
    $('cbWeetniet').addEventListener('click', weetNiet);
    v.sinds = Date.now();
    if (vraagFocus && !v.open) $('cbVraag').querySelector('.cb-vraag').focus({ preventScroll: true });
    if (vraagFocus) uitlegInBeeld(1);
    vraagFocus = false;
    var geenKaart = function(){ if ($('cbTopo')) $('cbTopo').innerHTML = '<p class="cb-klein">De kaart kon niet laden. Ververs de pagina.</p>'; };
    if (v.topo){ if (window.TOPOVRAAG) TOPOVRAAG.toon($('cbTopo'), v.topo, {}).catch(geenKaart); else geenKaart(); }
    if (v.hulp === 'schema' && $('cbKlad')) $('cbKlad').addEventListener('click', function(){
      var vak = $('cbKladVak'), aan = vak.hidden, knop = this;
      if (aan && !window.SCHEMA) return metBij(['schema'], function(){ if (!window.SCHEMA) melding('Het stappenplan laden lukte niet. Probeer het straks nog eens.'); else if (knop.isConnected && vak.hidden) knop.click(); });
      if (aan && !vak.innerHTML && window.SCHEMA){
        var it = SCHEMA.bouw('onder', v.bron, { onth: true });
        vak.innerHTML = it.fout ? '<p class="cb-klein">' + esc(it.fout) + '</p>' : '<div class="cb-klad"><p class="cb-klein" style="margin:0 0 6px">Kladblad: dit telt niet mee. Begin rechts, en typ daarna je uitkomst hierboven.</p>' + SCHEMA.html(Object.assign({ soort: 'onder' }, it), { modus: 'invul' }) + '</div>';
      }
      vak.hidden = !aan; this.setAttribute('aria-expanded', aan ? 'true' : 'false');
    });
    var rmKoppel = function(){ REKENMACHINE.koppel($('cbRm'), { naar: $('cbTypIn'), binnen: $('cbRmPlek') }); };
    if (v.hulp === 'rekenmachine' && $('cbRm')){
      if (window.REKENMACHINE) rmKoppel();
      else $('cbRm').onclick = function(){ var knop = this; metBij(['rekenmachine'], function(){ if (!window.REKENMACHINE) melding('De rekenmachine laden lukte niet. Probeer het straks nog eens.'); else if (knop.isConnected){ knop.onclick = null; rmKoppel(); knop.click(); } }); };
    }
    if (v.open){ $('cbTyp').addEventListener('submit', function(e){ e.preventDefault(); if ($('cbTypIn').value.trim()) kies(null); }); setTimeout(function(){ try { if (!/^(SELECT)$/.test((document.activeElement || {}).tagName || '')) $('cbTypIn').focus({ preventScroll: true }); } catch (e){} }, 30); }
  }
  /* (2.3) vanaf seizoen 2 telt een andere tactiek na de rust mee voor de moeheid: { als, tk } uit het wedstrijdplan, of null */
  function rustOm(){
    var ru = C.moePerMinuut() && opst.wedplan && opst.wedplan.rust, rp = ru && C.PLANNEN.filter(function(p){ return p[0] === ru.plan; })[0];
    return ru ? { als: ru.als, tk: rp ? rp[3] : ru.plan === 'eigen' ? C.rustTk(ru.tk) : null } : null;
  }
  /* (2.2) hoe fit je elf is bij de aftrap van de volgende drie wedstrijden, met een voorstel om de moeste drie te laten rusten */
  function fitVooruit(){
    if (!kan('2.2') || !window.CBUITLEG || !opst) return null;
    var l = liga || {}, wd = [], t = l.volgende || C.volgendeWedstrijd(nu());
    if (l.tegen && l.tegen.beker && l.tegen.tijd) wd.push({ t: l.tegen.tijd, uit: !l.tegen.thuis });
    for (var i = 0; wd.length < 3; i++){ var x = i === 0 ? (l.tegen && l.tegen.beker ? l.tegenComp : l.tegen) : i === 1 ? l.daarna : null; wd.push({ t: t, uit: !!(x && x.naam && !x.thuis) }); t = C.volgendeWedstrijd(t + 60000); }
    wd.sort(function(a, b){ return a.t - b.t; });
    var o = { nu: nu(), formatie: opst.formatie, medisch: club.medisch, geheim: club.geheim, tactiekUit: opst.tactiekUit };
    /* (2.3) vanaf seizoen 2 telt een wijziging in de rust mee voor de moeheid */
    if (C.moePerMinuut()){ o.perMinuut = true; o.rust = rustOm() || undefined; }
    try { return { rust: CBUITLEG.restVoorstel(club.spelers, opst.basis, opst.tactiek, wd, o), toe: CBUITLEG.fitVooruit(club.spelers, opst.basis, opst.tactiek, wd, o) }; } catch (e){ if (window.VANGNET) VANGNET.meld('fitheid vooruit: ' + (e && e.message)); return null; }
  }
  /* na een fout even wachten: de server telt af, de pagina laat het zien */
  var wachtKlok = 0;
  function wachtScherm(){
    clearInterval(wachtKlok);
    var doel = $('cbVraag'); if (!doel) return;
    function stap(){
      var rest = Math.ceil(((club && club.wachtTot) || 0) - nu()) / 1000;
      if (!$('cbWachtTijd') || rest <= 0){ clearInterval(wachtKlok); if ($('cbWachtTijd')) nieuweVraag(); return; }
      $('cbWachtTijd').textContent = Math.ceil(rest) + ' s';
    }
    doel.innerHTML = '<div class="cb-wacht"><span class="cb-label">Even wachten</span><div class="cb-groot" id="cbWachtTijd"></div><p class="cb-klein">Na een fout antwoord wacht je even voor de volgende vraag, en bij meer fouten op rij langer. Gokken heeft dus geen zin: denk rustig na.</p></div>';
    stap(); wachtKlok = setInterval(stap, 250);
  }
  function weetNiet(){
    var v = vraag; if (!v || v.klaar) return; v.klaar = true;
    $('cbVraag').querySelectorAll('[data-k], #cbTyp input, #cbTyp button, #cbWeetniet').forEach(function(x){ x.disabled = true; });
    api('/weetniet', { token: v.token }).then(function(j){ if (j.club){ club = j.club; tekenBalk(); } if (vraag === v && $('cbUitleg')) naAntwoord(v, j, -1); });
  }
  /* (2.0) A tot en met D of 1 tot en met 4 kiest een antwoord. Niet terwijl je typt, niet met Ctrl of Alt, en niet als de vraag er net staat. */
  document.addEventListener('keydown', function(e){
    if (scherm !== 'vragen' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || !vraag || vraag.klaar || vraag.open || Date.now() - (vraag.sinds || 0) < 300) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || document.querySelector('dialog[open]')) return;
    var i = 'abcd'.indexOf(String(e.key).toLowerCase()); if (i < 0) i = '1234'.indexOf(e.key);
    var b = i >= 0 && String(e.key).length === 1 && $('cbVraag') && $('cbVraag').querySelector('[data-k="' + i + '"]');
    if (b && !b.disabled){ e.preventDefault(); b.click(); }
  });
  function kies(e){
    var v = vraag, k = e ? +e.currentTarget.getAttribute('data-k') : -1, tekst = v.open ? $('cbTypIn').value.trim() : undefined;
    if (v.klaar) return; v.klaar = true;
    $('cbVraag').querySelectorAll('[data-k], #cbTyp input, #cbTyp button, #cbWeetniet').forEach(function(x){ x.disabled = true; });
    hierRest = true;
    api('/antwoord', { token: v.token, keuze: k, tekst: tekst, job: versnelJob }).then(function(j){
      if (j.club){ club = j.club; tekenBalk(); }
      if (vraag === v && $('cbUitleg')) naAntwoord(v, j, k);   /* intussen een ander vak of scherm: alleen de club bijwerken */
    });
  }
  /* (2.2) smal scherm: schuif tot de hele uitleg boven het menu staat, of het begin bovenaan. terug: de volgende vraag weer in beeld */
  function uitlegInBeeld(terug){
    var u = terug ? $('cbVraag').querySelector('.cb-vraag') : $('cbUitleg'); if (!kan('2.2') || window.innerWidth > 720 || !u) return;
    var r = u.getBoundingClientRect(), m = $('cbTabs').getBoundingClientRect(), onder = m.top > window.innerHeight / 2 ? m.top : window.innerHeight, op = r.top - 12, d = terug ? op : Math.min(r.bottom - onder + 14, op);
    if (terug ? d < -12 : d > 1) window.scrollBy({ top: d, behavior: rustig() ? 'auto' : 'smooth' });
  }
  function naAntwoord(v, j, k){
      if (typeof j.goed !== 'boolean'){
        /* (2.0) geen oordeel van de server: niets goed of fout kleuren. Zonder verbinding mag het nog een keer. */
        var nogEens = j._status === 0 || j._status === 429 || j._status >= 500 || /op rij gekozen/.test(j.fout || '');
        $('cbUitleg').innerHTML = '<div class="cb-uitleg fout"><div><b>Je antwoord is niet nagekeken</b><p>' + esc(j.fout || 'Dat lukte even niet.') + '.</p></div><button type="button" class="cb-knop cb-room" id="cbVolgende">' + (nogEens ? 'Opnieuw kiezen' : 'Volgende vraag') + '</button></div>';
        $('cbVolgende').addEventListener('click', function(){ vraagFocus = true; if (nogEens){ v.klaar = false; toonVraag(); } else { vraag = null; tekenVragen('stil'); } });
        $('cbVolgende').focus({ preventScroll: true }); uitlegInBeeld();
        return;
      }
      if (v.open && $('cbTypIn') && !j.weetniet) $('cbTypIn').classList.add(j.goed ? 'goed' : 'fout');
      /* (2.0) alles wat dit antwoord opleverde, bij elkaar onder het antwoord */
      var winst = [], erbij = function(t){ winst.push(t); };
      if (j.inhaal) erbij('Inhaalgroei: door je goede antwoorden groeit ' + j.inhaal.naam + ' naar kwaliteit ' + j.inhaal.kw + '.');
      if (j.talent) erbij('Door je goede antwoorden groeit talent ' + j.talent.naam + ': nu kwaliteit ' + j.talent.kw + (j.talent.klaar ? ', uitgegroeid!' : '.'));
      if (j.kamp) erbij('Trainingskamp! ' + R.kampReeks + ' goed op rij: je hele selectie krijgt +' + R.kampFit + ' fitheid.');
      if (j.zwakKlaar) erbij('Oefenset ' + (j.zwakKlaar.deel || '') + ' klaar: ' + j.zwakKlaar.goed + ' van de ' + j.zwakKlaar.van + ' goed.');
      if (j.weekBonus) erbij('Weekbonus gehaald: +' + j.weekBonus + ' munten! Je hebt deze week ' + R.weekVakken + ' vakken geoefend.');
      if (j.record) erbij(j.record.soort === 'week' ? 'Nieuw weekrecord: ' + j.record.n + ' goed deze week! +' + j.record.munten + ' munten.' : j.record.soort === 'dag' ? 'Nieuw dagrecord: ' + j.record.n + ' goed vandaag!' : 'Nieuw record: ' + j.record.n + ' keer goed op rij!');
      if (j.doelStap) erbij('Tussenstap van je seizoensdoel gehaald: ' + C.doelStapTekst(j.doelStap.s, j.doelStap.n, j.doelStap.na) + (j.doelStap.m ? '. +' + j.doelStap.m + ' munten!' : '!'));
      if (j.weekDoel) erbij('Weekdoel gehaald: +' + j.weekDoel.munten + ' munten! ' + R.weekDoelN + ' goede antwoorden bij ' + vakNaam(j.weekDoel.vak).toLowerCase() + '.');
      if (v.topo && window.TOPOVRAAG && $('cbTopo')) try { TOPOVRAAG.merk($('cbTopo'), j.juist, !j.goed && !v.open && k >= 0 ? (v.o || [])[k] : null); } catch (e2){}
      $('cbVraag').querySelectorAll('[data-k]').forEach(function(x){ var tekst = x.textContent.slice(1); if (tekst === j.juist) x.classList.add('goed'); else if (+x.getAttribute('data-k') === k) x.classList.add('fout'); });
      var kop = j.goed ? 'Goed!' + (j.munten ? ' +' + j.munten + ' munten' + (j.zwak ? ' (dubbel)' : j.her ? ' (terugkomer: anderhalf keer zoveel)' : '') : j.geblokt ? ' (geen munten: met dit vak verdiende je gisteren de meeste munten)' : j.dagVol ? ' (je munten voor vandaag zijn op)' : '') + (j.sneller ? ', ' + Math.round(j.sneller / 60000) + ' minuten sneller' : '') : (j.weetniet ? 'Het antwoord is: ' : 'Helaas, het was: ') + j.juist;
      $('cbUitleg').innerHTML = '<div class="cb-uitleg ' + (j.goed ? 'goed' : j.weetniet ? 'weetniet' : 'fout') + '"><div class="cb-uitlegtekst" tabindex="-1"><b>' + esc(kop) + '</b>' + (!j.goed && j.koos ? '<p class="cb-waaromniet">' + (j.waarom ? '<b>Waarom niet ' + esc(j.koos) + '?</b> ' + esc(j.waarom) : 'Jij koos: <b>' + esc(j.koos) + '</b>.') + '</p>' : '') + (j.uitleg ? '<p>' + (!j.goed && j.koos ? '<b>Wel goed:</b> ' : '') + esc(j.uitleg) + '</p>' : '') + (winst.length ? '<ul class="cb-winst">' + winst.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') + '</div><button type="button" class="cb-knop cb-room" id="cbVolgende" aria-live="off">Volgende vraag</button></div>';
      if (j.eenheid) $('cbUitleg').insertAdjacentHTML('afterbegin', '<p class="cb-klein" style="margin:0 0 6px">Het getal klopt, maar de eenheid ontbrak. Bij deze vraag hoort de eenheid erbij: <b>' + esc(j.juist) + '</b></p>');
      else if (!j.goed) $('cbUitleg').insertAdjacentHTML('beforeend', '<p class="cb-klein" style="margin:6px 0 0">Deze vraag komt later terug. Dan levert een goed antwoord extra munten op.</p>');
      if (j.goed && j.herDag != null) $('cbUitleg').insertAdjacentHTML('beforeend', '<p class="cb-klein" style="margin:6px 0 0">' + (j.herDag ? 'Deze had je eerder fout. Over ' + (j.herDag === 7 ? 'een week' : j.herDag === 2 ? 'twee dagen' : j.herDag + ' dagen') + ' vragen we hem nog een keer, om te kijken of je hem onthoudt.' : 'Deze had je eerder fout en nu drie keer goed. Je hebt hem onder de knie!') + '</p>');
      if (v.open && j.bijna) $('cbUitleg').insertAdjacentHTML('afterbegin', '<p class="cb-klein" style="margin:0 0 6px">Bijna goed gespeld. Zo schrijf je het: <b>' + esc(j.juist) + '</b></p>');
      if (j.wacht){ var vk = $('cbVolgende'), eind = nu() + j.wacht; vk.disabled = true; (function tel(){ var r = Math.ceil((eind - nu()) / 1000); if (!$('cbVolgende')) return; if (r <= 0){ vk.disabled = false; vk.textContent = 'Volgende vraag'; if (!document.activeElement || document.activeElement === document.body || document.activeElement.classList.contains('cb-uitlegtekst')) vk.focus({ preventScroll: true }); return; } vk.textContent = 'Volgende vraag over ' + r + ' s'; setTimeout(tel, 250); })(); }
      $('cbVolgende').addEventListener('click', function(){ vraagFocus = true; tekenVragen('stil'); });
      (j.wacht ? $('cbUitleg').querySelector('.cb-uitlegtekst') : $('cbVolgende')).focus({ preventScroll: true });
      $('cbWeetniet').parentNode.hidden = true;
      kentBij(); uitlegInBeeld();
      var jt = $('cbJobTijd'), jb = club && club.jobs.filter(function(x){ return x.id === versnelJob; })[0]; if (jt) jt.textContent = jb ? duur(jb.eind - nu()) : 'Klaar!';
  }

  /* ---------- opstelling en tactiek ---------- */
  var opst = null, gekozen = null, bewaarTimer = 0, pwKeus = { m: 60, uit: '' };
  /* op een smal scherm staat het veld rechtop: we spelen naar boven */
  function staand(){ return window.innerWidth < 720; }
  /* (v764) op het opstellingsscherm staat het veld ook rechtop als er drie kolommen zijn: links tactiek, midden het veld, rechts het wedstrijdplan */
  function veldStaand(){ return window.innerWidth < 720 || window.innerWidth >= 1200; }
  /* het veld: maaibanen, de echte lijnen (105 bij 68 meter), doelen met een net en wat licht van de masten.
     Rechtop is hetzelfde veld een kwartslag gedraaid. */
  var veldNr = 0;
  function veldLijnen(rechtop){
    var id = 'cbv' + (++veldNr), banen = '', lijn = 'class="cb-vl" stroke="#EEF2FF" stroke-width="1.5" fill="none"';
    for (var i = 0; i < 14; i++) banen += '<rect x="' + (i * 7.5) + '" y="0" width="7.5" height="68" fill="' + (i % 2 ? '#1E4BC9' : '#2353D6') + '"/>';
    var veld = '<rect width="105" height="68" fill="#2150d3"/>' + banen +
      '<rect width="105" height="68" fill="url(#' + id + 'k)"/>' +
      '<g ' + lijn + ' opacity=".82">' +
        '<rect x="2" y="2" width="101" height="64"/><path d="M52.5 2V66"/><circle cx="52.5" cy="34" r="9.15"/>' +
        '<rect x="2" y="13.85" width="16.5" height="40.3"/><rect x="86.5" y="13.85" width="16.5" height="40.3"/>' +
        '<rect x="2" y="24.84" width="5.5" height="18.32"/><rect x="97.5" y="24.84" width="5.5" height="18.32"/>' +
        '<path d="M18.5 26.69A9.15 9.15 0 0 1 18.5 41.31M86.5 26.69A9.15 9.15 0 0 0 86.5 41.31"/>' +
        '<path d="M2 3.2A1.2 1.2 0 0 0 3.2 2M101.8 2A1.2 1.2 0 0 0 103 3.2M103 64.8A1.2 1.2 0 0 0 101.8 66M3.2 66A1.2 1.2 0 0 0 2 64.8"/>' +
      '</g>' +
      '<g fill="#EEF2FF" opacity=".85"><circle cx="52.5" cy="34" r=".55"/><circle cx="13" cy="34" r=".45"/><circle cx="92" cy="34" r=".45"/></g>' +
      /* de doelen: een wit kader met een net erin */
      '<rect x="0" y="30.34" width="2" height="7.32" fill="url(#' + id + 'n)"/><rect x="103" y="30.34" width="2" height="7.32" fill="url(#' + id + 'n)"/>' +
      '<g ' + lijn + '><path d="M2 30.34H0V37.66H2M103 30.34H105V37.66H103"/></g>' +
      /* licht van de vier masten en donkere randen */
      '<rect width="105" height="68" fill="url(#' + id + 'l)"/><rect width="105" height="68" fill="url(#' + id + 'v)"/>';
    var defs = '<defs><pattern id="' + id + 'k" width="105" height="13.6" patternUnits="userSpaceOnUse"><rect width="105" height="6.8" fill="#FFFFFF" opacity=".035"/></pattern>' +
      '<pattern id="' + id + 'n" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#0B1029" opacity=".35"/><path d="M0 0L1 1M1 0L0 1" stroke="#EEF2FF" stroke-width=".12" opacity=".7"/></pattern>' +
      '<radialGradient id="' + id + 'v" cx="50%" cy="50%" r="70%"><stop offset=".55" stop-color="#0B1029" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".45"/></radialGradient>' +
      '<radialGradient id="' + id + 'l" cx="50%" cy="-20%" r="90%"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".16"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs>';
    if (rechtop) return '<svg viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true">' + defs + '<g transform="translate(0 105) rotate(-90)">' + veld + '</g></svg>';
    return '<svg viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true">' + defs + veld + '</svg>';
  }
  function herschik(basis, formatie){
    var pool = basis.map(speler).filter(Boolean), uit = [];
    var pl = C.plekken(formatie);
    /* eerst wie precies op die plek hoort, dan wie er het best past */
    [1, 0.9, 0.8].forEach(function(drempel){ pl.forEach(function(p, i){ if (uit[i]) return; var k = pool.filter(function(s){ return C.pasBij(rol(s), p.rol, p.pos) >= drempel; }).sort(function(a, b){ return b.kw - a.kw; })[0]; if (k){ uit[i] = k.id; pool.splice(pool.indexOf(k), 1); } }); });
    pl.forEach(function(p, i){ if (!uit[i]){ var k = pool.shift(); uit[i] = k ? k.id : ''; } });
    return uit;
  }
  /* de tactiek op het veld: de linie schuift naar voren of achteren, de stijl duwt het middenveld en de aanval mee,
     de breedte trekt de ploeg uit elkaar of naar binnen. De keeper blijft staan. */
  var LINIEDX = { diep: -5, midden: 0, hoog: 6 }, STIJLDX = { verdedigend: -4, gebalanceerd: 0, aanvallend: 4 }, BREEDF = { smal: 0.8, normaal: 1, breed: 1.14 };
  function tkPlek(p, tk){
    if (p.pos === 'KEE') return p;
    var dx = p.pos === 'VER' ? LINIEDX[tk.linie] : p.pos === 'MID' ? STIJLDX[tk.stijl] + LINIEDX[tk.linie] * 0.4 : STIJLDX[tk.stijl] * 1.2 + LINIEDX[tk.linie] * 0.3;
    return { pos: p.pos, rol: p.rol, x: p.x + dx, y: Math.max(7, Math.min(93, Math.round(50 + (p.y - 50) * BREEDF[tk.breedte]))) };
  }
  /* pijlen over het veld: waarlangs je aanvalt, en een stippellijn waar je verdediging staat */
  /* de tactiek als op een tactiekbord: elke pass is een gebogen pijl van speler naar speler die net voor
     het volgende gezichtje stopt, met een gloed eronder. Een bal loopt het hele pad af. De laatste pijl is
     het schot op de goal. Een lange bal is een hoge gestippelde boog. */
  function tkPijlen(tk, rechtop, pl){
    var W = rechtop ? 68 : 105, H = rechtop ? 105 : 68, rand = rechtop ? 4.8 : 3.4;
    function P(q){ var l = 5 + q.x * 1.1, t = q.y; if (rechtop){ var o = l; l = t; t = 100 - o; } return [l * W / 100, t * H / 100, q.speler]; }
    function n(v){ return v.toFixed(1); }
    function van(pos){ return pl.filter(function(p){ return p.pos === pos; }).map(function(p){ return { x: p.x, y: p.y, speler: 1 }; }); }
    function midst(lijst){ return lijst.slice().sort(function(a, c){ return Math.abs(a.y - 50) - Math.abs(c.y - 50) || c.x - a.x; })[0]; }
    var midden = P({ x: 45, y: 50 });
    /* een gebogen stuk van a naar b: de bocht wijst van het midden van het veld af, de uiteinden blijven van de gezichtjes af */
    function stuk(a, b, bocht){
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len;
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, px = -uy, py = ux;
      if ((mx - midden[0]) * px + (my - midden[1]) * py < 0){ px = -px; py = -py; }
      var cx = mx + px * len * bocht, cy = my + py * len * bocht;
      var s = a[2] ? rand : 0, e = b[2] ? rand + 0.6 : 0;
      var da = Math.hypot(cx - a[0], cy - a[1]) || 1, db = Math.hypot(b[0] - cx, b[1] - cy) || 1;
      var sx = a[0] + (cx - a[0]) / da * s, sy = a[1] + (cy - a[1]) / da * s, ex = b[0] - (b[0] - cx) / db * e, ey = b[1] - (b[1] - cy) / db * e;
      return { kort: 'M' + n(sx) + ' ' + n(sy) + 'Q' + n(cx) + ' ' + n(cy) + ' ' + n(ex) + ' ' + n(ey), heel: 'Q' + n(cx) + ' ' + n(cy) + ' ' + n(b[0]) + ' ' + n(b[1]) };
    }
    var ballen = [];
    function ketting(punten, lang){
      var pt = punten.filter(Boolean).map(P), uit = '', heel = '';
      if (pt.length < 2) return '';
      for (var i = 0; i + 1 < pt.length; i++){
        var schot = i + 2 === pt.length, s = stuk(pt[i], pt[i + 1], lang && !schot ? 0.32 : schot ? 0.04 : 0.1);
        var klasse = 'pass' + (schot ? ' schot' : '') + (lang && !schot ? ' lang' : '');
        uit += '<path class="gloed" d="' + s.kort + '"/><path class="' + klasse + '" d="' + s.kort + '" marker-end="url(#' + (schot ? 'cbPijlwit' : 'cbPijlkop') + ')"/>';
        heel += s.heel;
      }
      ballen.push({ d: 'M' + n(pt[0][0]) + ' ' + n(pt[0][1]) + heel, tel: pt.length - 1 });
      return uit;
    }
    var goal = { x: 81, y: 50 }, pad = '';
    if (tk.via === 'midden'){
      var mids = van('MID').filter(function(p){ return Math.abs(p.y - 50) <= 20; }).sort(function(a, c){ return a.x - c.x; });
      if (!mids.length && van('MID').length) mids = [midst(van('MID'))];
      pad = ketting([midst(van('VER'))].concat(mids.slice(-2), [midst(van('AAN'))], [goal]));
    } else if (tk.via === 'vleugels'){
      [-1, 1].forEach(function(kant){
        function buiten(pos, grens){ var l = van(pos).filter(function(p){ return kant < 0 ? p.y < 50 - grens : p.y > 50 + grens; }); return l.sort(function(a, c){ return kant < 0 ? a.y - c.y : c.y - a.y; })[0]; }
        pad += ketting([buiten('VER', 15), buiten('MID', 12), buiten('AAN', 10), { x: 79, y: 50 + kant * 10 }]);
      });
    } else {
      var voor = van('AAN').sort(function(a, c){ return c.x - a.x || Math.abs(a.y - 50) - Math.abs(c.y - 50); })[0] || midst(van('MID'));
      pad = ketting([midst(van('VER')), voor, goal], true);
    }
    /* (snel, stap 1) twee rondjes na een keuze en dan stil: een bal die blijft lopen laat de browser elk beeld opnieuw tekenen */
    var bal = ballen.map(function(b, i){ return '<circle class="bal" r="' + (rechtop ? 1.3 : 1.1) + '"><animateMotion dur="' + (b.tel * 0.8 + 0.8) + 's" begin="' + (i * 0.4) + 's" repeatCount="2" fill="freeze" keyPoints="0;1;1" keyTimes="0;' + (b.tel * 0.8 / (b.tel * 0.8 + 0.8)).toFixed(2) + ';1" calcMode="linear" path="' + b.d + '"/></circle>'; }).join('');
    var lx = 24 + LINIEDX[tk.linie] - 3, l1 = P({ x: lx, y: 6 }), l2 = P({ x: lx, y: 94 });
    return '<svg class="cb-tkpijl" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="cbPijlkop" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="#F2D649" stroke="#F2D649" stroke-width="1.5" stroke-linejoin="round"/></marker><marker id="cbPijlwit" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="#FBF6F1" stroke="#FBF6F1" stroke-width="1.5" stroke-linejoin="round"/></marker></defs>' +
      '<path class="linie" d="M' + n(l1[0]) + ' ' + n(l1[1]) + 'L' + n(l2[0]) + ' ' + n(l2[1]) + '"/>' + pad + bal + '</svg>';
  }
  /* de uitslagen van dit seizoen, de nieuwste eerst: uit je programma (ook de oude wedstrijden), met de gemiddelde
     kwaliteit van je basis erbij voor de wedstrijden die de server daarvoor heeft bewaard */
  function vormData(){
    /* een ronde die je nog niet zag, doet hier niet mee */
    var dicht = (club.nieuws || []).filter(function(n){ return n.s === 'wedstrijd' && ongezien(n); }).map(function(n){ return n.dag; }), open = function(dag){ return !dag || dicht.indexOf(dag) < 0; };
    var eigen = (club.vormlijst || []).filter(function(x){ return open(x.dag); }), prog = (liga && liga.programma) || [];
    var gesp = prog.filter(function(r){ return !r.niet && !r.t && !r.vrij && r.uitslag && open(r.uitslag.dag); }).map(function(r){
      var v = r.uitslag.voor, tg = r.uitslag.tegen, e = eigen.filter(function(x){ return x.dag && x.dag === r.uitslag.dag; })[0];
      return { r: r.ronde, dag: r.uitslag.dag, u: v > tg ? 'w' : v < tg ? 'v' : 'g', v: v, tg: tg, naar: r.naam, th: r.thuis, g: e ? e.g : 0 };
    }).sort(function(a, b){ return b.r - a.r; });
    return gesp.length ? gesp : eigen;
  }
  /* het lijntje met de gemiddelde kwaliteit van je basis per wedstrijd, de oudste links */
  function vormLijn(vl){
    var g = vl.slice(0, 12).reverse().map(function(x){ return x.g; }).filter(function(x){ return x > 0; });
    if (g.length < 2) return '';
    var lo = Math.min.apply(null, g) - 1, hi = Math.max.apply(null, g) + 1, w = 90, h = 30;
    var pts = g.map(function(v, i){ return (i * w / (g.length - 1)).toFixed(1) + ',' + (h - (v - lo) / (hi - lo) * h).toFixed(1); });
    return '<svg class="cb-vormlijn" viewBox="-3 -3 ' + (w + 6) + ' ' + (h + 6) + '" aria-hidden="true"><polyline points="' + pts.join(' ') + '"/><circle r="2.6" cx="' + pts[pts.length - 1].split(',')[0] + '" cy="' + pts[pts.length - 1].split(',')[1] + '"/></svg><span class="cb-vormgetal" title="Gemiddelde kwaliteit van je basis: in de oudste en in de nieuwste wedstrijd">basis ' + g[0] + ' \u2192 ' + g[g.length - 1] + '</span>';
  }
  /* 3. wie er ook kan staan: bij een gekozen veldspeler de bank, bij een gekozen bankspeler de plekken op het veld */
  /* (v718) talenten: groeien alleen als ze spelen, elke R.jeugdGroeiPer wedstrijden een punt tot hun plafond */
  function isTalentS(s){ return !!(s && s.jeugd && s.pot > s.kw); }
  function talentKaart(){
    var l = club.spelers.filter(isTalentS).sort(function(a, b){ return (opst.basis.indexOf(b.id) >= 0) - (opst.basis.indexOf(a.id) >= 0) || (b.pot - b.kw) - (a.pot - a.kw); });
    if (!l.length) return '';
    return '<div class="cb-kaart cb-talkaart"><div class="cb-rij"><h3>Je talenten</h3><span class="cb-klein">groeien als ze spelen</span></div><ul>' + l.map(function(s){
      var inBasis = opst.basis.indexOf(s.id) >= 0, per = R.jeugdGroeiPer || 2, nog = per - ((s.groei || 0) % per), w = Math.round(100 * s.kw / Math.max(1, s.pot));
      return '<li>' + gezicht(s.naam, 28, s.pos) + '<div class="cb-talinfo"><b>' + esc(s.naam) + (club.volgt && club.volgt.id === s.id ? ' <i class="cb-talent">je volgt hem</i>' : '') + '</b><small>' + rolTag(s) + ' · ' + s.kw + ' van ' + s.pot + '</small>' +
        '<span class="cb-talbalk" role="img" aria-label="' + s.kw + ' van de ' + s.pot + '"><i style="width:' + w + '%"></i></span>' +
        '<small class="' + (inBasis ? 'ok' : 'let') + '">' + (weg(s) ? esc(redenUit(s)) + ': hij groeit nu niet.' : inBasis ? 'In de basis: nog ' + nog + (nog === 1 ? ' wedstrijd' : ' wedstrijden') + ' tot ' + (s.kw + 1) + '.' : 'Op de bank: hij groeit niet.') + '</small></div>' +
        (!inBasis && !weg(s) ? '<button type="button" class="cb-knop cb-rand cb-smal" data-talentkies="' + esc(s.id) + '">Opstellen</button>' : '') + '</li>';
    }).join('') + '</ul><p class="cb-klein" style="margin:0">Een talent groeit ook als hij invalt: na elke ' + R.jeugdGroeiPer + ' wedstrijden komt er een punt bij, tot zijn plafond.</p></div>';
  }
  function vergelijkKaart(pl){
    if (!gekozen) return '';
    var rijen = [], kop = '', lente = lenteFit(), gat = false;
    function verschil(a, b){ var d = a - b; return '<em class="' + (d > 0 ? 'plus' : d < 0 ? 'min' : '') + '">' + (d > 0 ? '+' : '') + d + '</em>'; }
    /* (v808) wat een speler op een plek waard is: buiten zijn eigen linie telt hij voor 80 procent, precies zoals in de wedstrijd */
    function waard(s, p){ return Math.round(s.kw * C.pasBij(rol(s), p.rol, p.pos)); }
    function kracht(s, p){ return s.kw * C.pasBij(rol(s), p.rol, p.pos) * (0.7 + 0.3 * (lente ? 100 : fitAftrap(s)) / 100); }
    function hoeFit(s){ return weg(s) ? redenUit(s) : 'fit ' + fitAftrap(s) + '%'; }
    function pastTekst(s, p){ return C.pasBij(rol(s), p.rol, p.pos) >= 1 ? 'eigen plek' : 'niet zijn plek: ' + s.kw + ', hier ' + waard(s, p); }
    if (gekozen.veld){
      var p = pl[gekozen.i], nu1 = speler(opst.basis[gekozen.i]); if (!p || !nu1) return '';
      kop = 'Wie kan er staan op de plek van ' + esc(nu1.naam) + ' (' + nu1.kw + ', ' + hoeFit(nu1) + ')?';
      var fitV = function(c){ var d = fitAftrap(c) - fitAftrap(nu1); return d ? ' <em class="' + (d > 0 ? 'plus' : 'min') + '">' + (d > 0 ? '+' : '') + d + '% fit</em>' : ''; };
      rijen = club.spelers.filter(function(c){ return opst.basis.indexOf(c.id) < 0 && C.pasBij(rol(c), p.rol, p.pos) >= 0.8; })
        .sort(function(a, b){ return weg(a) - weg(b) || kracht(b, p) - kracht(a, p); }).slice(0, 5)
        .map(function(c){ return '<button type="button" class="cb-vglrij" data-ruil="' + gekozen.i + '|' + c.id + '"' + (weg(c) ? ' disabled' : '') + '>' + gezicht(c.naam, 28, c.pos) + '<span><b>' + esc(c.naam) + (isTalentS(c) ? ' <i class="cb-talent">talent</i>' : '') + '</b><small>' + (weg(c) ? redenUit(c) : pastTekst(c, p)) + ' · fit ' + fitAftrap(c) + '%' + fitV(c) + (isTalentS(c) ? ' · groeit als hij speelt' : '') + '</small></span><span class="cb-vglkw">' + waard(c, p) + verschil(waard(c, p), waard(nu1, p)) + '</span></button>'; });
    } else {
      var b = speler(gekozen.id); if (!b) return '';
      gat = opst.basis.some(function(id, i){ return pl[i] && C.pasBij(rol(b), pl[i].rol, pl[i].pos) >= 0.8 && mistAftrap(speler(id)); });
      kop = 'Waar kan ' + esc(b.naam) + ' (' + b.kw + ', ' + hoeFit(b) + ') staan?';
      rijen = pl.map(function(p, i){ return { p: p, i: i, s: speler(opst.basis[i]), past: C.pasBij(rol(b), p.rol, p.pos) }; }).filter(function(x){ if (!x.s || x.past < 0.8) return false; x.mist = mistAftrap(x.s); x.wint = kracht(b, x.p) - kracht(x.s, x.p); return true; })
        /* eerst de plekken van wie bij de aftrap niet kan spelen, zijn eigen linie voorop; daarna waar hij het meeste helpt */
        .sort(function(a, c){ return c.mist - a.mist || (a.mist ? c.past - a.past : 0) || c.wint - a.wint || c.past - a.past; }).slice(0, 5)
        .map(function(x){ return '<button type="button" class="cb-vglrij" data-ruil="' + x.i + '|' + b.id + '"' + (weg(b) ? ' disabled' : '') + '>' + gezicht(x.s.naam, 28, x.p.pos) + '<span><b>Voor ' + esc(x.s.naam) + '</b><small>' + pastTekst(b, x.p) + ' · ' + esc(x.s.naam.split(' ').slice(-1)[0]) + ' is ' + (x.mist ? redenUit(x.s) : weg(x.s) ? redenUit(x.s) + ', maar kan bij de aftrap spelen' : fitAftrap(x.s) + '% fit') + '</small></span><span class="cb-vglkw">' + waard(b, x.p) + verschil(waard(b, x.p), waard(x.s, x.p)) + '</span></button>'; });
    }
    var spId = gekozen.veld ? opst.basis[gekozen.i] : gekozen.id;
    return '<div class="cb-vergelijk"><div class="cb-rij"><b>' + kop + '</b><span class="cb-vglknoppen"><button type="button" class="cb-link" data-spkaart="' + esc(spId) + '">Spelerskaart</button><button type="button" class="cb-link" data-vglweg="1">Sluiten</button></span></div>' +
      (rijen.length ? '<div class="cb-vgllijst">' + rijen.join('') + '</div><span class="cb-klein">' + (gekozen.veld ? 'Rechts staat wat een speler op deze plek waard is, met het verschil met wie er nu staat. De sterkste staat bovenaan' : 'Rechts staat wat hij op die plek waard is, met het verschil met wie er nu staat. ' + (gat ? 'Eerst zie je wie er bij de aftrap niet kan spelen, daarna waar hij het meeste helpt' : 'Waar hij het meeste helpt, staat bovenaan')) + (lente ? '. In de Lentebeker is iedereen fit.' : ', fitheid telt mee.') + ' Klik om te wisselen.</span>' : '<span class="cb-klein">Er is niemand die hier goed past.</span>') + '</div>';
  }
  /* 5. bewaarde opstellingen */
  /* een bewaarde opstelling in o zetten; geeft terug hoeveel spelers er nog in je selectie zitten */
  function zetSet(o, st){
    var ids = club.spelers.map(function(s){ return s.id; }), nog = (st.basis || []).filter(function(id){ return ids.indexOf(id) >= 0; });
    o.formatie = C.FORMATIES[st.formatie] ? st.formatie : o.formatie;
    o.basis = nog.length === 11 ? st.basis.slice() : herschik(nog.concat(o.basis.filter(function(id){ return nog.indexOf(id) < 0; })).slice(0, 11), o.formatie);
    Object.assign(o.bewerk === 'uit' && o.tactiekUit ? o.tactiekUit : o.tactiek, C.tactiek(st.tactiek));
    return nog.length;
  }
  /* staat deze bewaarde opstelling er nu in? */
  function setActief(st){
    return st.formatie === club.formatie && (st.basis || []).join() === (club.basis || []).join() && JSON.stringify(C.tactiek(st.tactiek)) === JSON.stringify(C.tactiek(club.tactiek));
  }
  function setsKaart(){
    var sets = club.opstSets || [];
    return '<div class="cb-sets"><span class="cb-plantitel">Bewaarde opstellingen</span><div class="cb-setrij">' +
      sets.map(function(x, i){ return '<span class="cb-set"><button type="button" class="cb-knop cb-rand cb-smal" data-setlaad="' + i + '" title="' + esc(x.formatie) + '">' + esc(x.naam) + ' <small>' + esc(x.formatie) + '</small></button><button type="button" class="cb-setweg" data-setweg="' + i + '" aria-label="' + esc(x.naam) + ' weggooien">' + ic('×', 'kruis', 16) + '</button></span>'; }).join('') +
      (sets.length < 3 ? '<span class="cb-setnieuw"><input type="text" id="cbSetNaam" maxlength="18" placeholder="naam, bijv. Thuis sterk" aria-label="Naam voor deze opstelling"><button type="button" class="cb-knop cb-oker cb-smal" id="cbSetBewaar">Bewaar deze</button></span>' : '') +
      '</div><span class="cb-klein">Je formatie, basis en tactiek. Tot drie opstellingen; met een klik zet je er een neer.</span></div>';
  }
  var tkAnim = false;
  var tkLaatst = '';   /* (v770) de tactiekkeuze die je net veranderde: daarvan blijft de uitleg staan */
  var uitlegGevraagd = false;
  function tekenOpstelling(){
    if (!opst) opst = nieuweOpst();
    /* (2.2) Fitheid vooruit staat in een eigen bestand: een keer ophalen en dan opnieuw tekenen */
    if (kan('2.2') && !window.CBUITLEG && !uitlegGevraagd){ uitlegGevraagd = true; metUitleg(function(){ if (window.CBUITLEG && scherm === 'opstelling') tekenOpstelling(); }); }
    var pl = C.plekken(opst.formatie), tg = liga && liga.tegen, rechtop = veldStaand();
    var set0 = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek;
    pl = pl.map(function(p){ return tkPlek(p, set0); });
    /* waar de spelers stonden, om ze na een andere tactiek naar hun nieuwe plek te laten schuiven */
    var oud = {};
    if (tkAnim) [].forEach.call(document.querySelectorAll('#cbVeld [data-plek]'), function(el){ var r = el.getBoundingClientRect(); oud[el.getAttribute('data-plek')] = [r.left, r.top]; });
    var plekken = pl.map(function(p, i){
      var s = speler(opst.basis[i]); if (!s) return '';
      var past = C.pasBij(rol(s), p.rol, p.pos), fout = past < 0.9 || weg(s), kies = gekozen && gekozen.veld && gekozen.i === i, isMoe = !fout && !lenteFit() && fitAftrap(s) < 70;
      return '<button type="button" draggable="true" class="cb-plek' + (kies ? ' kies' : '') + (fout ? ' fout' : '') + '" data-plek="' + i + '" title="' + esc(s.naam) + ': ' + linie(s) + ', kwaliteit ' + s.kw + ', fit ' + s.fit + '% nu en ' + fitAftrap(s) + '% bij de aftrap" style="' + (rechtop ? 'left:' + p.y + '%;top:' + (95 - p.x * 1.1).toFixed(1) + '%' : 'left:' + (5 + p.x * 1.1).toFixed(1) + '%;top:' + p.y + '%') + '" aria-pressed="' + !!kies + '" aria-label="' + esc(s.naam) + ', ' + LINIE[linie(s)] + ', op de plek van een ' + LINIE[p.pos] + ', kwaliteit ' + s.kw + (weg(s) ? ', ' + redenLang(s) : ', fit ' + s.fit + ' procent') + '">' +
        '<span class="cb-gzw">' + gezicht(s.naam, rechtop ? (window.innerWidth >= 1200 ? 46 : 32) : 40, p.pos) + '<b class="cb-kwb' + (s.kw >= 75 ? ' top' : '') + '" aria-hidden="true">' + s.kw + '</b>' + (isTalentS(s) ? '<i class="cb-plektal" aria-hidden="true" title="Talent: groeit tot ' + s.pot + '">T</i>' : '') + wegTeken(s) + '</span><span class="cb-naam"><span class="cb-voluit">' + esc(s.naam) + '</span><span class="cb-achter">' + esc(s.naam.split(' ').slice(1).join(' ') || s.naam) + '</span></span>' + (fout ? '<small>' + (weg(s) ? redenUit(s) : 'geen ' + LINIE[p.pos]) + '</small>' : isMoe ? '<small class="moe">moe</small>' : '') + fitStreep(fitAftrap(s)) + '</button>';
    }).join('');
    /* (r1) wie niet kan spelen staat onderaan de bank, onder een eigen kopje en zonder fitheid */
    var bankN = club.spelers.filter(function(s){ return opst.basis.indexOf(s.id) < 0 && weg(s); }).length, bankWeg = 0;
    var bank = club.spelers.filter(function(s){ return opst.basis.indexOf(s.id) < 0; }).sort(function(a, b){ return weg(a) - weg(b) || volg(a) - volg(b) || b.kw - a.kw; }).map(function(s){
      var kies = gekozen && !gekozen.veld && gekozen.id === s.id;
      return (weg(s) && !bankWeg++ ? '<p class="cb-bankkop">Kan niet spelen (' + bankN + ')</p>' : '') + '<button type="button" draggable="true" class="cb-bankrij cb-bankspeler' + (kies ? ' kies' : '') + '" data-bank="' + s.id + '" aria-pressed="' + !!kies + '" title="fit ' + s.fit + '% nu, ' + fitAftrap(s) + '% bij de aftrap">' + gezicht(s.naam, 30, s.pos) + '<span class="cb-selinfo"><b>' + esc(s.naam) + kaartjes(s) + (isTalentS(s) ? ' <i class="cb-talent">talent</i>' : '') + '</b><small>' + rolTag(s) + ' · ' + s.kw + (isTalentS(s) ? ' → ' + s.pot : '') + (weg(s) ? '' : ' · ' + fitAftrap(s) + '%') + '</small>' + uitRegel(s) + (weg(s) ? '' : fitStreep(fitAftrap(s), true)) + '</span></button>';
    }).join('');
    var perLinie = ['VER', 'MID', 'AAN'].map(function(pos){ return [pos, gem(pl.map(function(p, i){ return p.pos === pos ? speler(opst.basis[i]) : null; }).filter(Boolean))]; }).filter(function(x){ return x[1]; });
    /* 6. een linie die duidelijk zwakker is dan de rest */
    var lijnSort = perLinie.slice().sort(function(a, b){ return a[1] - b[1]; }), zwakLinie = lijnSort.length > 1 && lijnSort[lijnSort.length - 1][1] - lijnSort[0][1] >= 5 ? lijnSort : null;
    var moe = opst.basis.map(speler).filter(function(s){ return s && !lenteFit() && fitAftrap(s) < 70; }), verkeerd = pl.filter(function(p, i){ var s = speler(opst.basis[i]); return s && C.pasBij(rol(s), p.rol, p.pos) < 1; }).length;   /* op de positie van de plek (een linksbuiten op LB in een 4-4-2 staat goed), niet op de rij */
    var geschorst = opst.basis.map(speler).filter(function(s){ return s && weg(s); });
    var gemMoe = moe.length ? Math.round(moe.reduce(function(a, s){ return a + fitAftrap(s); }, 0) / moe.length) : 0;
    var advies = geschorst.length ? [geschorst.map(function(s){ return s.naam + ' is ' + redenLang(s); }).join('. ') + '.', 'geschorst', 'Zet een vervanger neer'] :
      moe.length ? [(moe.length === 1 ? moe[0].naam + ' is moe (' + gemMoe + '% bij de aftrap).' : moe.length + ' basisspelers zijn moe (' + gemMoe + '% bij de aftrap).') + ' Zet frisse spelers in.', 'moe', 'Wissel de moeste'] :
      verkeerd ? [verkeerd + (verkeerd === 1 ? ' speler staat' : ' spelers staan') + ' niet op de eigen plek. Dat kost kracht.', 'beste', 'Beste elf kiezen'] :
      zwakLinie ? ['Je ' + { VER: 'verdediging', MID: 'middenveld', AAN: 'aanval' }[zwakLinie[0][0]] + ' (' + zwakLinie[0][1] + ') is ' + (zwakLinie[zwakLinie.length - 1][1] - zwakLinie[0][1]) + ' punten zwakker dan je ' + { VER: 'verdediging', MID: 'middenveld', AAN: 'aanval' }[zwakLinie[zwakLinie.length - 1][0]] + ' (' + zwakLinie[zwakLinie.length - 1][1] + '). Kijk of er op de bank of op de markt iemand beter is.', 'zwak', 'Wie kan er beter staan?'] : ['Iedereen is fit en staat op de goede plek.', '', ''];
    /* (v718) alle zorgen op een rij, de belangrijkste eerst, elk met een knop die het oplost */
    var zorgen = [];
    /* wie er bij de aftrap voor een uitvaller speelt, zoals de server het doet (speelElf): eerst wie op die plek past */
    if (geschorst.length){
      var bezetA = {}; opst.basis.forEach(function(id){ var s = speler(id); if (s && !weg(s)) bezetA[id] = 1; });
      var invul = opst.basis.map(function(id, i){
        var s = speler(id); if (!s || !weg(s)) return '';
        var p = pl[i], past = function(c){ return C.pasBij(rol(c), p.rol, p.pos); };
        var k = club.spelers.filter(function(c){ return !weg(c) && !bezetA[c.id]; }).sort(function(x, y){ return (past(y) >= 1) - (past(x) >= 1) || past(y) * y.kw - past(x) * x.kw; })[0];
        if (!k) return s.naam + ' is ' + redenUit(s) + ' en er is niemand om in te vallen.';
        bezetA[k.id] = 1;
        return s.naam + ' is ' + redenUit(s) + '. Bij de aftrap speelt ' + k.naam + ' op zijn plek' + (past(k) < 0.9 ? ', maar die is geen ' + LINIE[p.pos] + '.' : '.');
      }).filter(Boolean);
      zorgen.push(['geschorst', invul.join(' '), 'Zet zelf een vervanger neer']);
    }
    if (moe.length) zorgen.push(['moe', (moe.length === 1 ? moe[0].naam + ' is moe (' + gemMoe + '% bij de aftrap).' : moe.length + ' basisspelers zijn moe (' + gemMoe + '% bij de aftrap).'), 'Wissel de moeste']);
    if (verkeerd) zorgen.push(['beste', verkeerd + (verkeerd === 1 ? ' speler staat' : ' spelers staan') + ' niet op de eigen plek. Dat kost kracht.', 'Beste elf kiezen']);
    if (!pl.some(function(p, i){ var s = speler(opst.basis[i]); return p.pos === 'KEE' && s && s.pos === 'KEE' && !weg(s); })) zorgen.push(['beste', 'Er staat geen fitte keeper in het doel.', 'Beste elf kiezen']);
    /* alleen een talent dat bijna net zo goed is als een basisspeler op een plek waar hij past: anders kost het te veel kracht */
    var talBank = club.spelers.filter(function(s){ return isTalentS(s) && opst.basis.indexOf(s.id) < 0 && !weg(s) && pl.some(function(p, i){ var b = speler(opst.basis[i]); return b && C.pasBij(rol(s), p.rol, p.pos) >= 0.9 && s.kw >= b.kw - 3; }); }).sort(function(a, b){ return b.kw - a.kw; })[0];
    if (talBank) zorgen.push(['talent:' + talBank.id, 'Talent ' + talBank.naam + ' zit op de bank. Alleen als hij speelt, groeit hij (nu ' + talBank.kw + ', kan ' + talBank.pot + ' worden).', 'Waar kan hij staan?']);
    if (zwakLinie && !zorgen.length) zorgen.push(['zwak', advies[0], advies[2]]);
    /* (r4) de assistent staat standaard ingeklapt: een regel met het eerste punt en de knop die het oplost */
    var zAttr = function(z){ return z[0].indexOf('talent:') === 0 ? 'data-talentkies="' + esc(z[0].slice(7)) + '"' : 'data-advies="' + z[0] + '"'; };
    var adviesHtml = !zorgen.length ? '<div class="cb-advies2"><b>Je assistent</b><span>' + esc(advies[0]) + '</span></div>' :
      '<div class="cb-assistwrap"><details class="cb-advies2 let cb-zorgen cb-assist"' + (ls('cb-assist') === 'open' || (ls('cb-assist') !== 'dicht' && zorgen[0][0] === 'geschorst') ? ' open' : '') + '><summary><b>Je assistent · ' + zorgen.length + (zorgen.length > 1 ? ' punten' : ' punt') + '</b><span class="cb-assistkort">' + esc(zorgen[0][1]) + '</span><i aria-hidden="true"></i></summary><ul>' + zorgen.map(function(z, n){
        return '<li><span>' + esc(z[1]) + '</span><button type="button" class="cb-knop ' + (n ? 'cb-rand' : 'cb-oker') + ' cb-smal" ' + zAttr(z) + '>' + z[2] + '</button></li>'; }).join('') + '</ul></details></div>';
    var set = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek;
    function keuzes(lijst){ return lijst.map(function(k){
      var g = C.TACTIEK[k], nu2 = set[k], uitleg = (g.keuzes.filter(function(x){ return x[0] === nu2; })[0] || g.keuzes[0])[2];
      return '<div class="cb-veld"><span style="font-weight:600;color:var(--ink);font-size:.88rem">' + g.naam + '</span><div class="cb-seg ' + (g.keuzes.length === 4 ? 'cb-vier' : 'cb-drie') + '">' + g.keuzes.map(function(x){ return '<button type="button" data-tk="' + k + '" data-w="' + x[0] + '" aria-pressed="' + (x[0] === nu2) + '">' + x[1] + '</button>'; }).join('') + '</div><span class="cb-klein">' + uitleg + '</span>' + sterkZwak(k, nu2) + '</div>';
    }).join(''); }
    function sterkZwak(k, w){
      var o = C.tegenOver(k, w, C.motorNu()); if (!o.sterk.length && !o.zwak.length) return '';
      return '<span class="cb-sterkzwak">' + (o.sterk.length ? '<span class="sterk"><b>Sterk tegen</b> ' + esc(o.sterk.join(' en ')) + '</span>' : '') + (o.zwak.length ? '<span class="zwak"><b>Zwak tegen</b> ' + esc(o.zwak.join(' en ')) + '</span>' : '') + '</span>';
    }
    var thuisUit = '<div class="cb-veld cb-thuisuit"><label class="cb-vink"><input type="checkbox" id="cbApartUit"' + (opst.tactiekUit ? ' checked' : '') + '> Een aparte tactiek voor uitwedstrijden</label>' +
        (opst.tactiekUit ? '<div class="cb-seg" role="group" aria-label="Welke tactiek bewerk je"><button type="button" data-bewerk="thuis" aria-pressed="' + (opst.bewerk !== 'uit') + '">Thuis</button><button type="button" data-bewerk="uit" aria-pressed="' + (opst.bewerk === 'uit') + '">Uit</button></div>' : '') + '</div>';
    /* (v654) per speler kiezen: wie mag eruit en wie mag invallen */
    function wieWissel(){
      if (set.wissels === 'geen') return '';
      var per = {}; club.spelers.forEach(function(s){ per[s.id] = s; });
      var knop = function(s){ var mag = opst.nietWissel.indexOf(s.id) < 0; return '<button type="button" data-nw="' + s.id + '" aria-pressed="' + mag + '">' + esc(s.naam) + ' <small>' + linie(s) + ' ' + s.kw + '</small></button>'; };
      var basis = opst.basis.map(function(id){ return per[id]; }).filter(function(s){ return s && s.pos !== 'KEE'; });
      var bank = club.spelers.filter(function(s){ return opst.basis.indexOf(s.id) < 0 && !weg(s); }).sort(function(a, b){ return b.kw - a.kw; }).slice(0, 6); bank = bank.filter(function(s){ return s.pos !== 'KEE'; });
      var nUit = basis.filter(function(s){ return opst.nietWissel.indexOf(s.id) >= 0; }).length, nBank = bank.filter(function(s){ return opst.nietWissel.indexOf(s.id) >= 0; }).length, nEerst = opst.eersteWissel.filter(function(id){ return bank.some(function(s){ return s.id === id; }); }).length;
      var wieSam = [nUit ? nUit + (nUit === 1 ? ' basisspeler blijft staan' : ' basisspelers blijven staan') : '', nBank ? nBank + (nBank === 1 ? ' bankspeler valt niet in' : ' bankspelers vallen niet in') : '', nEerst ? nEerst + ' op volgorde' : ''].filter(Boolean).join(' · ') || 'de trainer kiest zelf';
      return '<details class="cb-wieregels"' + (ls('cb-wieregels') === 'open' ? ' open' : '') + '><summary><b>Meer wisselregels</b><small>' + wieSam + '</small><i aria-hidden="true"></i></summary><p class="cb-klein cb-wievoor">Een geplande wissel gaat altijd voor. Deze regels gelden voor de wissels die de trainer zelf doet.</p><div class="cb-veld cb-wiewissel"><span style="font-weight:600;color:var(--ink);font-size:.88rem">Wie mag eruit?</span><div class="cb-seg">' + basis.map(knop).join('') + '</div>' +
        '<span style="font-weight:600;color:var(--ink);font-size:.88rem">Wie mag invallen?</span><div class="cb-seg">' + (bank.length ? bank.map(knop).join('') : '<span class="cb-klein">Je bank is leeg.</span>') + '</div>' +
        (bank.filter(function(s){ return opst.nietWissel.indexOf(s.id) < 0; }).length > 1 ? '<span style="font-weight:600;color:var(--ink);font-size:.88rem">Wie valt als eerste in?</span><div class="cb-seg cb-eerst">' + bank.filter(function(s){ return opst.nietWissel.indexOf(s.id) < 0; }).map(function(s){ var nr = opst.eersteWissel.indexOf(s.id); return '<button type="button" data-ew="' + s.id + '" aria-pressed="' + (nr >= 0) + '">' + (nr >= 0 ? '<b>' + (nr + 1) + '</b> ' : '') + esc(s.naam) + ' <small>' + linie(s) + ' ' + s.kw + '</small></button>'; }).join('') + '</div>' +
          '<span class="cb-klein">Klik spelers aan in de volgorde waarin je ze wilt brengen. Moet er iemand uit zijn linie af, dan komt jouw eerste keus erin, ook als hij minder goed is. Kies je niemand, dan pakt de trainer de beste.</span>' : '') +
        '<span class="cb-klein">Klik een speler uit en de trainer blijft van hem af: een basisspeler speelt dan de hele wedstrijd, een bankspeler valt niet in. De trainer wisselt alleen wie moe is, en je keeper nooit.</span></div></details>';
    }
    var geheim = '<label class="cb-vink"><input type="checkbox" id="cbGeheim"' + (opst.geheim ? ' checked' : '') + '> Houd je tactiek geheim</label><span class="cb-klein">Scouts van andere clubs vergissen zich dan vaker over jou, maar je spelers worden iets moeier.</span>';
    function wegWoord(s){ return s.geschorst ? 'geschorst' : (s.academie || 0) > nu() ? 'op de academie' : 'geblesseerd'; }
    function kiesSpec(k, naam, uitleg){
      var nuId = opst.specialisten[k], wie = speler(nuId), inB = function(s){ return opst.basis.indexOf(s.id) >= 0; };
      var alle = club.spelers.slice().sort(function(a, b){ return volg(a) - volg(b) || b.kw - a.kw; });
      var opt = function(s){ return '<option value="' + s.id + '"' + (nuId === s.id ? ' selected' : '') + '>' + esc(s.naam) + ' (' + linie(s) + ', ' + s.kw + ')' + (weg(s) ? ' ' + wegWoord(s) : '') + '</option>'; };
      var groep = function(label, l){ return l.length ? '<optgroup label="' + label + '">' + l.map(opt).join('') + '</optgroup>' : ''; };
      var niet = wie && (!inB(wie) || weg(wie)) ? '<span class="cb-specniet" role="status">' + esc(wie.naam) + (weg(wie) ? ' is ' + wegWoord(wie) : ' staat niet in de basis') + ': ' + (k === 'aanvoerder' ? 'dan telt de aanvoerdersbonus niet.' : 'dan kiest de trainer een nemer op het veld.') + '</span>' : '';
      return '<label class="cb-veld"><span style="font-weight:600;color:var(--ink);font-size:.88rem">' + naam + '</span><select data-spec="' + k + '"><option value="">De trainer kiest</option>' +
        groep('In de basis', alle.filter(function(s){ return inB(s) && !weg(s); })) + groep('Op de bank', alle.filter(function(s){ return !inB(s) && !weg(s); })) + groep('Kan niet spelen', alle.filter(weg)) + '</select>' + niet + '<span class="cb-klein">' + uitleg + '</span></label>';
    }
    var specialisten = kiesSpec('aanvoerder', 'Aanvoerder', 'Op het veld: iets meer rust en kracht, en minder kaarten.') + kiesSpec('strafschop', 'Strafschopnemer', 'Neemt de strafschoppen, ook als eerste in een serie.') + kiesSpec('spelhervatting', 'Vrije trappen en hoekschoppen', 'Een goede nemer maakt spelhervattingen gevaarlijker.');
    var focus = '<div class="cb-seg cb-vier">' + [['', 'Geen'], ['aanval', 'Aanvallen'], ['verdediging', 'Verdedigen'], ['spelhervattingen', 'Spelhervattingen']].map(function(x){ return '<button type="button" data-focus="' + x[0] + '" aria-pressed="' + ((opst.focus || '') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<span class="cb-klein">Waar je elftal deze week extra op traint. Dat geeft een kleine bonus in de wedstrijden van deze week; maandag kies je opnieuw.</span>' +
      '<button type="button" class="cb-link cb-naartrain" data-naar="training">Blijvend beter worden? Dat doe je bij ' + schermNaam('training') + '.</button>';
    /* (v761) Stel bij: blok (de linie), intensiteit (druk en tempo samen) en aanvalsroute, met wat het je spelers kost */
    function snelVeld(naam, vraag, knoppen, uitleg, extra){ return '<div class="cb-veld cb-snelveld"><span class="cb-snelkop"><b>' + naam + '</b><small>' + vraag + '</small></span><div class="cb-seg cb-drie">' + knoppen + '</div><span class="cb-klein">' + uitleg + '</span>' + (extra || '') + '</div>'; }
    function tkTekst(k, w){ return (C.TACTIEK[k].keuzes.filter(function(x){ return x[0] === w; })[0] || [0, 0, ''])[2]; }
    function snelKeuzes(){
      var nuI = Object.keys(INTENS).filter(function(i){ return INTENS[i][0] === set.druk && INTENS[i][1] === set.tempo; })[0] || '';
      var blok = snelVeld('Blok', 'Hoe ver van je eigen doel sta je?', [['diep', 'Laag'], ['midden', 'Midden'], ['hoog', 'Hoog']].map(function(x){ return '<button type="button" data-tk="linie" data-w="' + x[0] + '" aria-pressed="' + (set.linie === x[0]) + '">' + x[1] + '</button>'; }).join(''), tkTekst('linie', set.linie), sterkZwak('linie', set.linie));
      var intens = snelVeld('Intensiteit', 'Hoe hard jaag je?', [['rustig', 'Rustig'], ['normaal', 'Normaal'], ['vol', 'Vol gas']].map(function(x){ return '<button type="button" data-intens="' + x[0] + '" aria-pressed="' + (nuI === x[0]) + '">' + x[1] + '</button>'; }).join(''),
        nuI === 'rustig' ? 'Lage druk en een rustig tempo: meer balbezit, minder kansen voor allebei en weinig kaarten.' : nuI === 'normaal' ? 'Gewone druk en een gewoon tempo.' : nuI === 'vol' ? 'Hoge druk en een snel tempo: vaker de bal terug en meer kansen, maar veel meer kaarten en moeie spelers.' : 'Eigen keuze: druk ' + esc(set.druk) + ', tempo ' + esc(set.tempo) + '. Los aanpassen kan bij Fijnregelen.', sterkZwak('druk', set.druk) + sterkZwak('tempo', set.tempo));
      var route = snelVeld('Aanvalsroute', 'Waar zoek je de ruimte?', C.TACTIEK.via.keuzes.map(function(x){ return '<button type="button" data-tk="via" data-w="' + x[0] + '" aria-pressed="' + (set.via === x[0]) + '">' + x[1] + '</button>'; }).join(''), tkTekst('via', set.via), sterkZwak('via', set.via));
      /* dezelfde rekensom als de server en Fitheid vooruit. Vanaf seizoen 2 telt een wijziging die altijd in de rust gebeurt mee */
      var om = rustOm(), kost = C.wedMoe(set, om && om.als === 'altijd' && om.tk ? [{ m: 46, tk: Object.assign({}, set, om.tk) }] : [], 90, opst.geheim), erbij = Math.round(R.herstel * 48);
      return blok + intens + route + '<p class="cb-tkkost' + (kost > 40 ? ' zwaar' : '') + '"><b>Wat het je spelers kost:</b> ongeveer ' + kost + ' punten fitheid per wedstrijd. In twee dagen rust komt er ' + erbij + ' bij' + (kost > erbij + 8 ? ', dus bij twee wedstrijden kort na elkaar begin je de tweede moe.' : '.') + (om && om.tk ? om.als === 'altijd' ? ' Je andere tactiek na de rust telt daarin mee.' : ' Schakel je in de rust om, dan verandert dat ook wat het kost.' : '') + '</p>';
    }
    /* wat je tactiek doet tegen de tegenstander, als de scout er geweest is */
    function tegenBlok(){
      var r = club.scoutRapport && tg && !tg.vrij && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null; if (!r) return '';
      var t = {}; (r.items || []).forEach(function(x){ t[x.k] = x.w; }); var zij = t, rij = [];   /* alleen wat de scout zag: geen standaardwaarden invullen */
      C.tegenRegels(set, zij, C.motorNu()).forEach(function(x){ if (x.f > 1 && x.aSterk) rij.push(['sterk', 'Sterk', 'jouw aanval past tegen ' + x.aSterk + '.']); else if (x.f < 1 && x.aZwak) rij.push(['zwak', 'Zwak', 'jouw aanval loopt vast tegen ' + x.aZwak + '.']); });
      C.tegenRegels(zij, set, C.motorNu()).forEach(function(x){ if (x.f > 1 && x.dZwak) rij.push(['zwak', 'Let op', 'jouw tactiek is kwetsbaar voor ' + x.dZwak + '.']); else if (x.f < 1 && x.dSterk) rij.push(['sterk', 'Goed', 'jouw tactiek houdt ' + x.dSterk + ' tegen.']); });
      if (!rij.length) rij.push(['', 'Geen voordeel', 'deze keuzes raken hun zwakke plekken niet, en zij die van jou ook niet.']);
      return '<div class="cb-tktegen"><span class="cb-plantitel">Tegen ' + esc(tg.naam) + '</span>' + rij.map(function(x){ return '<p class="' + x[0] + '"><b>' + x[1] + ':</b> ' + esc(x[2]) + '</p>'; }).join('') + '<span class="cb-klein">Volgens je scout. Hij ziet nooit alles en kan zich vergissen.</span></div>';
    }
    var tabInhoud = opstTab === 'snel' ? thuisUit + snelKeuzes() : opstTab === 'wedstrijd' ? thuisUit + keuzes(['planB', 'wissels']) + wieWissel() + geheim :
      opstTab === 'spec' ? specialisten : opstTab === 'training' ? focus : thuisUit + keuzes(['stijl', 'breedte', 'druk', 'tempo']) + '<p class="cb-klein cb-fijnnoot">Blok en aanvalsroute kies je bij Stel bij. Druk en tempo zet je daar samen met Intensiteit; hier kun je ze los van elkaar zetten.</p>';
    var samenvatting = [['stijl', 'Stijl'], ['via', 'Aanval'], ['breedte', 'Breedte'], ['druk', 'Druk'], ['linie', 'Linie'], ['tempo', 'Tempo']].map(function(x){ return '<span><small>' + x[1] + '</small>' + esc((C.TACTIEK[x[0]].keuzes.filter(function(y){ return y[0] === set[x[0]]; })[0] || [0, ''])[1]) + '</span>'; }).join('');
    /* 4. kant-en-klare plannen en 2. de meters: wat je tactiek doet vergeleken met een gebalanceerde */
    var plan = C.welkPlan(set), planInfo = C.PLANNEN.filter(function(p){ return p[0] === plan; })[0];
    var meters = '<div class="cb-tkmeters" aria-label="Wat je tactiek doet"><span class="cb-plantitel">Wat je tactiek doet</span>' + C.tactiekMeters(set).map(function(m){
      return '<div class="cb-tkmeter ' + (m.goed > 0 ? 'goed' : m.goed < 0 ? 'slecht' : '') + '"><span>' + m.naam + '</span><span class="cb-tkbalk2"><i style="width:' + m.w + '%"></i></span><b>' + m.woord + '</b></div>';
    }).join('') + '<span class="cb-klein">Vergeleken met een tactiek in balans, met dezelfde spelers. Je spelers zelf tellen het zwaarst.</span></div>';
    var fb = opst.basis.map(speler).filter(Boolean), fAf = fb.length ? Math.round(fb.reduce(function(a, s){ return a + fitAftrap(s); }, 0) / fb.length) : 100;
    /* gemiddelde kwaliteit: de hele basiself, per linie (naar de plek waar ze staan) en de hele selectie */
    function gem(lijst){ return lijst.length ? Math.round(lijst.reduce(function(a, s){ return a + s.kw; }, 0) / lijst.length) : 0; }
    /* (r4) gemiddelden, tegenstander, vorm en fitheid als een rij chips, zodat het veld eerder in beeld staat */
    var LNAAM = { VER: 'verdediging', MID: 'middenveld', AAN: 'aanval' };
    var gemTegel = '<div class="cb-chip cb-chip-gem" title="De gemiddelde kwaliteit van je basis. Per linie telt de plek waar ze staan. ' + perLinie.map(function(x){ return LNAAM[x[0]] + ' ' + x[1]; }).join(', ') + ', hele selectie ' + gem(club.spelers) + '."><span>Gemiddeld in je basis</span><b>' + gem(fb) + '</b><span class="cb-chiplinies">' +
      perLinie.map(function(x){ return '<span>' + LNAAM[x[0]] + ' <b>' + x[1] + '</b></span>'; }).join('') + '<span>selectie <b>' + gem(club.spelers) + '</b></span></span></div>';
    var gemZonder = fb.some(weg) ? '<p class="cb-gemzonder">Zonder ' + esc(fb.filter(weg).map(function(s){ return s.naam.split(' ').slice(-1)[0]; }).join(' en ')) + ': <b>' + gem(fb.filter(function(s){ return !weg(s); })) + '</b>. Wie niet kan spelen, wordt bij de aftrap vervangen.</p>' : '';
    var rap = club.scoutRapport && tg && !tg.vrij && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null, mijnGem = gem(fb.filter(function(s){ return !weg(s); }));
    var tegenTegel = !tg || tg.vrij ? '' : '<div class="cb-chip cb-chip-tegen" title="Een schatting van je scout: hoe beter je scout, hoe kleiner de marge."><span>' + esc(tg.naam) + '</span>' +
      (rap && rap.gem ? '<b>' + rap.gem.laag + ' tot ' + rap.gem.hoog + '</b><small>' + (mijnGem > rap.gem.hoog ? 'jij bent waarschijnlijk sterker' : mijnGem < rap.gem.laag ? 'zij zijn waarschijnlijk sterker' : 'ongeveer even sterk') + '</small>' :
        '<b>?</b><small>' + (rap ? 'je scout keek niet naar hun kwaliteit' : lenteBlind() ? 'bekijk eerst je wedstrijd' : 'stuur een scout om het te weten') + '</small>') + '</div>';
    var vl = vormData(), vijf = vl.slice(0, 5).reverse();
    var vormTegel = '<div class="cb-chip cb-chip-vorm" title="Je laatste competitiewedstrijden, de oudste links."><span>Vorm</span>' +
      (vijf.length ? '<span class="cb-vormrij">' + vijf.map(function(x){ return '<i class="' + x.u + '" title="Ronde ' + x.r + ': ' + (x.th ? 'thuis tegen ' : 'uit bij ') + esc(x.naar) + ', ' + (x.th ? x.v + '-' + x.tg : x.tg + '-' + x.v) + '">' + ({ w: 'W', g: 'G', v: 'V' }[x.u] || '') + '</i>'; }).join('') + '</span>' : '<small>nog geen wedstrijden</small>') + vormLijn(vl) + '</div>';
    var fitTegel = '<div class="cb-chip cb-chip-fit" title="Hoe fit je basiself gemiddeld is bij de aftrap. Spelers herstellen elk uur een beetje."><span>Fit bij de aftrap</span><b>' + fAf + '%</b><span class="cb-meter" aria-hidden="true"><i style="width:' + fAf + '%;background:' + fitKleur(fAf) + '"></i></span></div>';
    /* (v764) drie kolommen. Links: de tactiek als keuzelijsten. Rechts: tegenstander, wedstrijdplan en wat nu meetelt. */
    function tkGroep(t){ return '<p class="cb-tkgroep">' + t + '</p>'; }
    function kiesRij(k, zonder){
      var g = C.TACTIEK[k], nu2 = set[k], uitleg = (g.keuzes.filter(function(x){ return x[0] === nu2; })[0] || g.keuzes[0])[2];
      return '<div class="cb-tkrij' + (k === tkLaatst ? ' toon' : '') + '"><label><span>' + ({ linie: 'Linie', druk: 'Druk', via: 'Route' }[k] || g.naam) + '</span><select data-tks="' + k + '">' + g.keuzes.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === nu2 ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label><span class="cb-klein">' + uitleg + '</span>' + (zonder ? '' : sterkZwak(k, nu2)) + '</div>';
    }
    var effSamen = '';
    var effectKaart = (function(){
      var rij = [], samen = 1, thuis = tg && !tg.vrij && tg.thuis !== false, pr = function(f){ var v = Math.round((f - 1) * 1000) / 10; return (v > 0 ? '+' : '−') + String(Math.abs(v)).replace('.', ',') + '%'; };
      function zet(naam, f, opAanval, goedAlsMeer, bij){ if (Math.abs(f - 1) < 0.004) return; rij.push('<span class="' + ((f > 1) === (goedAlsMeer !== false) ? 'goed' : 'slecht') + '" title="' + esc(bij) + '"><b>' + naam + '</b> ' + pr(f) + '</span>'); if (opAanval) samen *= f; }
      if (thuis) zet('Thuis', 1 + R.thuisVoordeel(club.stadion || 1), true, true, 'Thuisvoordeel van je stadion');
      if (opst.specialisten.aanvoerder && opst.basis.indexOf(opst.specialisten.aanvoerder) >= 0) zet('Aanvoerder', 1.01, true, true, 'Je aanvoerder staat in de basis');
      if (opst.focus === 'aanval') zet('Training', 1.04, true, true, 'Deze week extra getraind op aanvallen');
      if (opst.focus === 'verdediging') zet('Training', 1 / 1.04, false, false, 'Deze week extra getraind op verdedigen: minder kansen tegen');
      if (opst.focus === 'spelhervattingen') zet('Spelhervattingen', 1.25, false, true, 'Deze week extra getraind op vrije trappen en hoekschoppen');
      zet('Fitheid', 0.7 + 0.3 * fAf / 100, true, true, 'Je basiself is gemiddeld ' + fAf + '% fit bij de aftrap');
      var r = club.scoutRapport && tg && !tg.vrij && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null;
      if (r){ var zij = {}; (r.items || []).forEach(function(x){ zij[x.k] = x.w; }); var sch = function(a, d){ return Math.max(0.84, Math.min(1.25, C.tegenRegels(a, d, C.motorNu()).reduce(function(f, x){ return f * (1 + (x.f - 1) * 1.8); }, 1))); };
        zet('Jouw aanval', sch(set, zij), true, true, 'Jouw tactiek tegen wat de scout van hun tactiek zag'); zet('Hun aanval', sch(zij, set), false, false, 'Hun tactiek tegen die van jou, volgens de scout'); }
      effSamen = rij.length ? pr(samen) : '';
      return '<div class="cb-kaart cb-effecten"><div class="cb-rij"><h3>Wat nu meetelt</h3></div>' + (rij.length ? '<p class="cb-effectrij">' + rij.join('') + '</p><p class="cb-effecttot"><span>Samen op jouw kansen</span><b>' + pr(samen) + '</b></p>' : '<p class="cb-klein" style="margin:0">Nog niets bijzonders.</p>') +
        '<span class="cb-klein">' + (r ? 'De regels over de tegenstander komen van je scout.' : 'Stuur een scout om te zien wat je tactiek doet tegen de tegenstander.') + ' Je spelers zelf tellen het zwaarst.</span></div>';
    })();
    var linksKol = '<aside class="cb-kol cb-links"><div class="cb-kaart cb-tklijst"><div class="cb-rij"><h3>Tactiek' + (opst.tactiekUit ? (opst.bewerk === 'uit' ? ' · uit' : ' · thuis') : '') + '</h3><button type="button" class="cb-knop cb-rand cb-smal cb-uitlegknop" id="cbTkUitleg" aria-pressed="' + tkUitlegAan() + '">Uitleg</button></div>' + thuisUit +
      '<div class="cb-tkrij"><label><span>Speelwijze</span><select id="cbPlan">' + (plan ? '' : '<option value="" selected>Eigen speelwijze</option>') + C.PLANNEN.map(function(p){ return '<option value="' + p[0] + '"' + (p[0] === plan ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label><span class="cb-klein">' + (planInfo ? esc(C.planTekst(planInfo, C.motorNu())) : 'Je hebt zelf geschoven. Kies een speelwijze om opnieuw te beginnen.') + '</span></div>' +
      tkGroep('Aanvallen') + ['stijl', 'tempo', 'via', 'breedte'].map(function(k){ return kiesRij(k); }).join('') + tkGroep('Verdedigen') + kiesRij('druk') + kiesRij('linie') + kiesRij('dekking', true) + kiesRij('tackelen', true) + '</div>' +
      '<div class="cb-kaart cb-mmeters">' + meters + tegenBlok() + (effSamen ? '<p class="cb-effecttot cb-mmsamen" title="Alles uit Wat nu meetelt bij elkaar: thuis, fitheid, training, aanvoerder en de scout"><span>Samen op jouw kansen</span><b>' + effSamen + '</b></p>' : '') + '</div>' +
      '<div class="cb-kaart cb-tklijst"><div class="cb-rij"><h3>Specialisten</h3></div>' + specialisten + '</div>' +
      '<div class="cb-kaart cb-tklijst"><div class="cb-rij"><h3>Focus van de week</h3></div>' + focus + '</div></aside>';
    function label(k){ return (C.TACTIEK[k].keuzes.filter(function(x){ return x[0] === set[k]; })[0] || [0, ''])[1]; }
    /* (v764) het wedstrijdplan: wat je bij de aftrap speelt, wat je in de rust verandert en welke wissels je vooraf plant */
    var wp = opst.wedplan || (opst.wedplan = { rust: null, wissels: [] });
    var wpIn = club.spelers.filter(function(s){ return opst.basis.indexOf(s.id) < 0; }).filter(function(s){ return !weg(s); }).sort(function(a, b){ return b.kw - a.kw; }).slice(0, 6);
    /* een keeper wisselt alleen voor een keeper: de eerste plek van de opstelling is het doel */
    var isKee = function(s){ return !!s && linie(s) === 'KEE'; };
    var wpLijst = (wp.wissels || []).filter(function(x){ return opst.basis.indexOf(x.uit) >= 0 && wpIn.some(function(s){ return s.id === x.in; }) && (opst.basis[0] !== x.uit || isKee(speler(x.in))); });
    wp.wissels = wpLijst;
    var wpBezet = {}; wpLijst.forEach(function(x){ wpBezet[x.uit] = wpBezet[x.in] = 1; });
    var ALS = [['', 'Niets veranderen'], ['altijd', 'Altijd'], ['voor', 'Als ik voor sta'], ['gelijk', 'Bij een gelijke stand'], ['achter', 'Als ik achter sta']];
    var rustHtml = '<div class="cb-tkrij"><label><span>In de rust</span><select id="cbRustAls">' + ALS.map(function(a){ return '<option value="' + a[0] + '"' + ((wp.rust ? wp.rust.als : '') === a[0] ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select></label>' +
      (wp.rust ? '<label><span>Schakel over naar</span><select id="cbRustPlan">' + C.PLANNEN.map(function(p){ return '<option value="' + p[0] + '"' + (p[0] === wp.rust.plan ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + (function(){ var sets = (club.opstSets || []), heeft = false, o = sets.map(function(x, n){ var sel = wp.rust.plan === 'eigen' && wp.rust.naam === x.naam; if (sel) heeft = true; return '<option value="set:' + n + '"' + (sel ? ' selected' : '') + '>' + esc(x.naam) + ' (bewaard)</option>'; }).join('');
        if (wp.rust.plan === 'eigen' && !heeft) o += '<option value="eigen" selected>' + esc(wp.rust.naam || 'Bewaarde tactiek') + ' (bewaard)</option>';
        return (o ? '<optgroup label="Je bewaarde opstellingen">' + o + '</optgroup>' : ''); })() + '</select></label>' +
        (wp.rust.plan === 'eigen' ? '<span class="cb-klein">Je neemt de tactiek van deze opstelling over. Formatie en spelers blijven zoals ze zijn.</span>' : (club.opstSets || []).length ? '' : '<span class="cb-klein">Bewaar een opstelling hieronder om ook je eigen tactiek te kunnen kiezen.</span>')
        : '<span class="cb-klein">Je speelt na de rust door zoals je begon.</span>') + '</div>';
    var wpRijen = wpLijst.slice().sort(function(a, b){ return a.m - b.m; }).map(function(x){ var a = speler(x.uit), b = speler(x.in);
      return '<li><b class="cb-min">' + x.m + '\'</b><div class="cb-pwrij"><span><strong>' + esc(a.naam) + '</strong> eruit, <strong>' + esc(b.naam) + '</strong> erin</span><button type="button" class="cb-pwweg" data-pwweg="' + esc(x.uit) + '" aria-label="Wissel van ' + esc(a.naam) + ' schrappen">' + ic('×', 'kruis', 16) + '</button></div></li>'; }).join('');
    var pwUit = opst.basis.map(speler).filter(function(s){ return s && !wpBezet[s.id]; }), pwIn = wpIn.filter(function(s){ return !wpBezet[s.id]; });
    /* Erin: eerst wie in dezelfde linie speelt, de rest onder "Andere linie"; voor de keeper alleen een keeper */
    var pwUitNu = pwUit.filter(function(s){ return s.id === pwKeus.uit; })[0] || pwUit.filter(function(s){ return s.id !== opst.basis[0]; })[0] || pwUit[0], pwDoel = !!pwUitNu && opst.basis[0] === pwUitNu.id;
    var pwLin = pwUitNu ? (pwDoel ? 'KEE' : linie(pwUitNu)) : '', pwMag = pwIn.filter(function(s){ return !pwDoel || isKee(s); });
    var pwOpt = function(l){ return l.map(function(s){ return '<option value="' + esc(s.id) + '">' + esc(s.naam) + ' (' + linie(s).toLowerCase() + ', ' + s.kw + ')</option>'; }).join(''); };
    var pwZelf = pwMag.filter(function(s){ return linie(s) === pwLin; }), pwAnder = pwMag.filter(function(s){ return linie(s) !== pwLin; });
    var pwForm = wpLijst.length >= 3 ? '<p class="cb-klein" style="margin:0">Je kunt drie wissels plannen.</p>' : !pwIn.length ? '<p class="cb-klein" style="margin:0">Er zit niemand op de bank om in te plannen.</p>' :
      '<div class="cb-pwform"><label><span>Minuut</span><select id="cbPwMin">' + [46, 55, 60, 65, 70, 75, 80, 85].map(function(m){ return '<option value="' + m + '"' + (m === pwKeus.m ? ' selected' : '') + '>' + m + '\'</option>'; }).join('') + '</select></label>' +
      '<label><span>Eruit</span><select id="cbPwUit">' + pwUit.map(function(s){ return '<option value="' + esc(s.id) + '"' + (s === pwUitNu ? ' selected' : '') + '>' + esc(s.naam) + ' (' + s.kw + ')</option>'; }).join('') + '</select></label>' +
      '<label><span>Erin</span><select id="cbPwIn">' + (pwMag.length ? pwOpt(pwZelf) + (pwAnder.length ? '<optgroup label="Andere linie">' + pwOpt(pwAnder) + '</optgroup>' : '') : '<option value="">' + (pwDoel ? 'Geen fitte keeper op de bank' : 'Niemand op de bank') + '</option>') + '</select></label>' +
      '<button type="button" class="cb-knop cb-oker" id="cbPwBij"' + (pwMag.length ? '' : ' disabled') + '>Wissel plannen</button></div>';
    /* (r3) een zin over wat er in de rust en na een uur gebeurt, en welke voorgaat */
    var ALSZIN = { altijd: '', voor: ' als je voor staat', gelijk: ' bij een gelijke stand', achter: ' als je achter staat' };
    var rustNaam = wp.rust ? (wp.rust.plan === 'eigen' ? 'de tactiek van ' + (wp.rust.naam || 'je bewaarde opstelling') : (C.PLANNEN.filter(function(p){ return p[0] === wp.rust.plan; })[0] || [0, ''])[1]) : '';
    var omZin = (wp.rust ? 'In de rust schakel je over naar ' + rustNaam + (ALSZIN[wp.rust.als] || '') + '.' : 'In de rust blijft je tactiek gelijk.') + ' ' +
      ({ aanvallen: 'Na een uur ga je aanvallen als je achter staat.', verdedigen: 'Na een uur ga je verdedigen als je voor staat.', beide: 'Na een uur ga je aanvallen als je achter staat en verdedigen als je voor staat.' }[set.planB] || 'Na een uur blijft je tactiek gelijk.') +
      (wp.rust && set.planB && set.planB !== 'geen' ? ' Plan B komt bovenop wat je in de rust koos.' : '');
    var planKaart = '<div class="cb-kaart cb-wedplan"><div class="cb-rij"><h3>Wedstrijdplan</h3></div><ol class="cb-planlijst">' +
      '<li><b class="cb-min">0\'</b><div><strong>' + esc(opst.formatie) + '</strong><span class="cb-klein">' + esc(label('stijl')) + ' · tempo ' + esc(label('tempo').toLowerCase()) + ' · druk ' + esc(label('druk').toLowerCase()) + '</span></div></li>' +
      '<li class="cb-planom"><span aria-hidden="true"></span><div><strong>Tijdens de wedstrijd omschakelen</strong><span class="cb-klein">' + omZin + '</span></div></li>' +
      '<li><b class="cb-min">45\'</b><div>' + rustHtml + '</div></li>' +
      '<li><b class="cb-min">60\'</b><div>' + kiesRij('planB', true) + '</div></li>' + wpRijen +
      '</ol><div class="cb-pwblok"><h4>Wissel plannen</h4>' + pwForm + '<span class="cb-klein">Een geplande wissel gaat altijd door, ook als de speler nog fit is. Is hij al van het veld, dan vervalt de wissel.</span></div>' +
      '<div class="cb-pwblok">' + kiesRij('wissels', true) + wieWissel() + '</div>' + geheim + '</div>';
    /* (v768) op een telefoon vier tabbladen: eerst het veld, de rest achter een tik */
    var mtabs = '<div class="cb-mtabs" role="tablist" aria-label="Onderdelen van je opstelling">' + [['veld', 'Veld'], ['tactiek', 'Tactiek'], ['plan', 'Wissels'], ['scout', 'Scout']].map(function(t){ return '<button type="button" role="tab" data-mtab="' + t[0] + '" aria-selected="' + (opstMTab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    $('cb-opstelling').innerHTML = '<div class="cb-opst cb-opst3" data-mtab="' + opstMTab + '"' + (tkUitlegAan() ? ' data-tkuitleg="1"' : '') + '>' + mtabs + linksKol + '<section class="cb-kaart"><div class="cb-rij"><h2>Opstelling' + (tg && !tg.vrij ? ' tegen ' + esc(tg.naam) : '') + '</h2><span class="cb-hand" id="cbOpgeslagen">' + (bewaarTimer ? 'even opslaan...' : 'opgeslagen') + '</span></div>' +
      '<div class="cb-formrij"><label class="cb-veld cb-formkies"><span>Formatie</span><select id="cbFormatie">' + Object.keys(C.FORMATIES).map(function(f){ return '<option value="' + f + '"' + (f === opst.formatie ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label>' +
      '<p class="cb-klein">' + esc(C.FORMUITLEG[opst.formatie] || '') + '</p>' +
      '</div><div class="cb-opstchips">' + gemTegel + tegenTegel + vormTegel + fitTegel + '</div>' + gemZonder + adviesHtml + (function(){ var fv = fitVooruit(); return fv ? CBUITLEG.fitStrook(fv.toe, fv.rust) : ''; })() +
      '<div class="cb-veldvak' + (rechtop ? ' staand' : '') + '" id="cbVeld">' + veldLijnen(rechtop) + plekken + '<span class="cb-hand" style="position:absolute;right:12px;top:8px;color:#FCDED6">' + (rechtop ? 'we spelen naar boven' : 'we spelen naar rechts') + '</span>' + tkPijlen(set0, rechtop, pl) + '</div>' +
      '<p class="cb-klein cb-tklegenda" style="margin:0"><span><i class="pijl"></i>zo val je aan: ' + esc({ midden: 'door het midden', vleugels: 'via de vleugels', lang: 'met de lange bal' }[set0.via]) + '</span><span><i class="lijn"></i>je verdedigingslinie (' + esc(set0.linie) + ')</span></p>' +
      '<p class="cb-klein cb-ringlegenda" style="margin:0"><span>Ring om een gezichtje:</span>' + ['KEE', 'VER', 'MID', 'AAN'].map(function(k){ return '<span><i style="background:' + C.POSKLEUR[k] + '"></i>' + LINIE[k] + '</span>'; }).join('') + '<span><i class="fout"></i>staat niet op de eigen plek</span></p>' +
      vergelijkKaart(pl) +
      '<p class="cb-klein cb-veldhulp" style="margin:0">Klik of sleep een speler naar een andere plek of naar de bank om te wisselen. Klik je een speler aan, dan zie je wie er ook kan staan.</p>' +
      (kan('2.2') ? '<button type="button" class="cb-knop cb-rand cb-smal cb-3dkknop" id="cbElftalfoto" data-elftalfoto>' + ic('', 'foto', 20) + ' Maak een elftalfoto</button>' : '') +
      setsKaart() +
      '<div class="cb-bankvak"><div class="cb-rij"><h3>Bank</h3><button type="button" class="cb-knop cb-rand cb-smal" id="cbBeste">Beste elf kiezen</button></div><div class="cb-bankgrid">' + bank + '</div></div></section>' +
      '<aside class="cb-kol cb-rechts">' + scoutKaart(tg) + planKaart + effectKaart + talentKaart() + '</aside></div>';
    if (tkAnim){
      tkAnim = false;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) oud = {};
      [].forEach.call(document.querySelectorAll('#cbVeld [data-plek]'), function(el){
        var o = oud[el.getAttribute('data-plek')]; if (!o) return;
        var r = el.getBoundingClientRect(), dx = o[0] - r.left, dy = o[1] - r.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        el.style.transition = 'none'; el.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px))';
        void el.offsetWidth;
        el.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)'; el.style.transform = '';
      });
    }
  }
  function beste(){ opst.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: s.fit, fitT: nu(), geschorst: weg(s) }; }), opst.formatie, nu()); return ''; }
  /* de assistent wisselt: geschorste spelers eruit, of de moeste basisspeler voor een frissere van de bank */
  function assistentWissel(wat){
    var pl = C.plekken(opst.formatie), uit = [];
    function vervanger(i, eis){
      var p = pl[i];
      return club.spelers.filter(function(c){ return opst.basis.indexOf(c.id) < 0 && !weg(c) && fitAftrap(c) >= eis && C.pasBij(rol(c), p.rol, p.pos) >= 0.9; })
        .sort(function(a, b){ return b.kw * (0.4 + 0.6 * fitAftrap(b) / 100) - a.kw * (0.4 + 0.6 * fitAftrap(a) / 100); })[0];
    }
    var volgorde = opst.basis.map(function(id, i){ return i; }).filter(function(i){ var s = speler(opst.basis[i]); return s && (wat === 'geschorst' ? weg(s) : fitAftrap(s) < 70); })
      .sort(function(a, b){ return fitAftrap(speler(opst.basis[a])) - fitAftrap(speler(opst.basis[b])); });
    for (var k = 0; k < volgorde.length; k++){
      var i = volgorde[k], s = speler(opst.basis[i]), c = vervanger(i, wat === 'geschorst' ? 0 : fitAftrap(s) + 10);
      if (!c) continue;
      opst.basis[i] = c.id; uit.push(s.naam + ' eruit, ' + c.naam + ' erin');
      if (wat === 'moe') break;
    }
    return uit.length ? uit.join('; ') + '.' : '';
  }
  /* slepen: een speler naar een andere plek of naar de bank (klikken kan ook) */
  var sleep = null;
  function plekVan(el){ return el.hasAttribute('data-plek') ? { veld: true, i: +el.getAttribute('data-plek') } : { veld: false, id: el.getAttribute('data-bank') }; }
  $('cb-opstelling').addEventListener('dragstart', function(e){
    var el = e.target.closest && e.target.closest('[data-plek],[data-bank]'); if (!el) return;
    sleep = plekVan(el); gekozen = null; el.classList.add('sleept');
    try { e.dataTransfer.setData('text/plain', el.getAttribute('data-plek') || el.getAttribute('data-bank')); e.dataTransfer.effectAllowed = 'move'; } catch (x){}
  });
  $('cb-opstelling').addEventListener('dragover', function(e){
    var el = sleep && e.target.closest('[data-plek],[data-bank]'); if (!el) return;
    var d = plekVan(el); if (!sleep.veld && !d.veld) return;
    e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch (x){}
    [].forEach.call($('cb-opstelling').querySelectorAll('.doel'), function(x){ if (x !== el) x.classList.remove('doel'); }); el.classList.add('doel');
  });
  $('cb-opstelling').addEventListener('dragend', function(){ sleep = null; [].forEach.call($('cb-opstelling').querySelectorAll('.doel,.sleept'), function(x){ x.classList.remove('doel', 'sleept'); }); });
  $('cb-opstelling').addEventListener('drop', function(e){
    var el = sleep && e.target.closest('[data-plek],[data-bank]'); if (!el) return;
    e.preventDefault();
    var a = sleep; sleep = null;
    sleepWissel(a, plekVan(el));
  });
  function sleepWissel(a, b){
    if (a.veld && b.veld){ if (a.i === b.i) return tekenOpstelling(); var x = opst.basis[b.i]; opst.basis[b.i] = opst.basis[a.i]; opst.basis[a.i] = x; }
    else if (a.veld) opst.basis[a.i] = b.id;
    else if (b.veld) opst.basis[b.i] = a.id;
    else return tekenOpstelling();
    gekozen = null; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbVeld');
  }
  /* (v718) slepen met een vinger of pen: HTML-slepen werkt niet op een touchscherm. Op het veld begint slepen
     meteen (het veld scrollt niet); op de bank na even vasthouden, zodat je de bank nog kunt scrollen. */
  (function(){
    var v = null, geest = null, klikWeg = false;
    function doelOnder(x, y){ var el = document.elementFromPoint(x, y); return el && el.closest && el.closest('#cb-opstelling [data-plek], #cb-opstelling [data-bank]'); }
    function begin(){
      v.bezig = true; gekozen = null; v.el.classList.add('sleept');
      var r = v.el.getBoundingClientRect(); geest = v.el.cloneNode(true); geest.className += ' cb-geest'; geest.removeAttribute('data-plek'); geest.removeAttribute('data-bank');
      geest.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;margin:0;transform:none;pointer-events:none;z-index:2000;opacity:.92';
      document.body.appendChild(geest); v.dx = v.x - r.left; v.dy = v.y - r.top;
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (e){}
    }
    function stop(){ clearTimeout(v && v.wacht); if (geest) geest.remove(); geest = null; [].forEach.call(document.querySelectorAll('#cb-opstelling .doel, #cb-opstelling .sleept'), function(x){ x.classList.remove('doel', 'sleept'); }); v = null; }
    $('cb-opstelling').addEventListener('pointerdown', function(e){
      if (e.pointerType === 'mouse' || !e.isPrimary) return;
      var el = e.target.closest('[data-plek],[data-bank]'); if (!el) return;
      v = { el: el, van: plekVan(el), x: e.clientX, y: e.clientY, id: e.pointerId, bezig: false, veld: el.hasAttribute('data-plek') };
      if (!v.veld) v.wacht = setTimeout(function(){ if (v && !v.bezig) begin(); }, 380);
    });
    document.addEventListener('pointermove', function(e){
      if (!v || e.pointerId !== v.id) return;
      var dx = e.clientX - v.x, dy = e.clientY - v.y;
      if (!v.bezig){ if (Math.abs(dx) + Math.abs(dy) < 10) return; if (!v.veld){ clearTimeout(v.wacht); v = null; return; } begin(); }
      e.preventDefault();
      geest.style.left = (e.clientX - v.dx) + 'px'; geest.style.top = (e.clientY - v.dy) + 'px';
      var d = doelOnder(e.clientX, e.clientY);
      [].forEach.call(document.querySelectorAll('#cb-opstelling .doel'), function(x){ if (x !== d) x.classList.remove('doel'); });
      if (d && d !== v.el && (v.van.veld || d.hasAttribute('data-plek'))) d.classList.add('doel');
    }, { passive: false });
    document.addEventListener('pointerup', function(e){
      if (!v || e.pointerId !== v.id) return;
      if (!v.bezig){ stop(); return; }
      var d = doelOnder(e.clientX, e.clientY), a = v.van; klikWeg = true; setTimeout(function(){ klikWeg = false; }, 400);
      stop();
      if (d){ var b = plekVan(d); if (a.veld || b.veld) sleepWissel(a, b); }
    });
    document.addEventListener('pointercancel', function(e){ if (v && e.pointerId === v.id) stop(); });
    /* na vasthouden op de bank: niet scrollen maar slepen (anders breekt de browser het slepen af) */
    document.addEventListener('touchmove', function(e){ if (v && v.bezig) e.preventDefault(); }, { passive: false });
    /* na slepen geen klik: anders kiest de klik de speler opnieuw */
    $('cb-opstelling').addEventListener('click', function(e){ if (klikWeg){ e.stopPropagation(); e.preventDefault(); klikWeg = false; } }, true);
    /* tijdens vasthouden op de bank geen tekstselectie of menu */
    $('cb-opstelling').addEventListener('contextmenu', function(e){ if (v && v.bezig) e.preventDefault(); });
  })();
  /* wat je in de opstelling kiest: ook een aparte tactiek voor uitwedstrijden, specialisten en de training van de week */
  function nieuweOpst(bewerk){
    return { formatie: club.formatie, basis: club.basis.slice(), tactiek: C.tactiek(club.tactiek), tactiekUit: club.tactiekUit ? C.tactiek(club.tactiekUit) : null,
      specialisten: Object.assign({}, club.specialisten || {}), focus: club.focus || '', geheim: !!club.geheim, nietWissel: (club.nietWissel || []).slice(), eersteWissel: (club.eersteWissel || []).slice(), wedplan: club.wedplan ? JSON.parse(JSON.stringify(club.wedplan)) : { rust: null, wissels: [] }, bewerk: club.tactiekUit && bewerk === 'uit' ? 'uit' : 'thuis' };
  }
  var opstTab = 'snel', opstMTab = 'veld';
  /* (v761) eerst drie grote knoppen (Stel bij), de zes losse keuzes staan onder Fijnregelen */
  var TTABS = [['snel', 'Stel bij'], ['spel', 'Fijnregelen'], ['wedstrijd', 'Wedstrijd'], ['spec', 'Specialisten'], ['training', 'Training']];
  var INTENS = { rustig: ['laag', 'rustig'], normaal: ['midden', 'normaal'], vol: ['hoog', 'snel'] };
  /* de scout: wat je weet over de volgende tegenstander (nooit alles, en hij kan zich vergissen) */
  function scoutKaart(tg){
    if (!tg || tg.vrij) return '';
    var r = club.scoutRapport && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null, L = club.scout || 1, volgendePrijs = R.scoutNiveau[L + 1];
    var html = '<div class="cb-kaart cb-scout"><div class="cb-rij"><h3>Scout: ' + esc(tg.naam) + '</h3><span class="cb-klein">scoutniveau ' + L + '</span></div><div class="cb-stadionplaat cb-scoutplaat">' + scoutSvg(L) + '</div>';
    /* (v759) wat iedereen kan zien: plek, punten, vorm en goals. Wat ze gaan spelen weet alleen je scout. */
    var rij = null, plek = 0, alle = (liga && liga.clubs) || []; alle.forEach(function(c, i){ if (!rij && c.naam === tg.naam){ rij = c; plek = i + 1; } });
    if (rij){
      var nW = rij.w + rij.g + rij.v, pw = function(x){ return nW ? String(Math.round(x / nW * 10) / 10).replace('.', ',') : '0'; }, gesp = alle.filter(function(c){ return c.w + c.g + c.v > 0; });
      var hoger = function(veld){ return gesp.filter(function(c){ return c[veld] / (c.w + c.g + c.v) > rij[veld] / nW; }).length; }, oordeel = [];
      if (nW >= 3 && gesp.length >= 6){
        if (hoger('dv') < gesp.length / 4) oordeel.push('ze scoren veel');
        else if (hoger('dv') >= gesp.length * 3 / 4) oordeel.push('ze scoren weinig');
        if (hoger('dt') >= gesp.length * 3 / 4) oordeel.push('ze geven weinig weg');
        else if (hoger('dt') < gesp.length / 4) oordeel.push('ze krijgen veel goals tegen');
      }
      var reeks = String(tg.reeks || '').slice(-5);
      html += '<ul class="cb-rapport cb-openbaar"><li><span>Hun stand</span><b>plek ' + plek + ' van ' + alle.length + '</b><small>' + rij.p + ' punten</small></li>' +
        '<li><span>Hun vorm</span><b class="cb-reeks">' + (reeks ? reeks.split('').map(function(u){ return '<i class="kr-vorm ' + u + '">' + ({ w: 'W', g: 'G', v: 'V' })[u] + '</i>'; }).join('') : 'nog niets') + '</b><small>laatste ' + (reeks.length || 5) + '</small></li>' +
        '<li><span>Hun goals</span><b title="gemiddeld per wedstrijd">' + pw(rij.dv) + ' voor · ' + pw(rij.dt) + ' tegen</b><small>per wedstrijd, ' + nW + ' gespeeld</small></li></ul>' +
        '<p class="cb-klein" style="margin:0">' + (tg.thuis === false ? 'Je speelt uit.' : 'Je speelt thuis.') + (oordeel.length ? ' Opvallend: ' + oordeel.join(' en ') + '.' : '') + '</p>';
    }
    if (r){
      var bekend = {}; r.items.forEach(function(x){ bekend[x.k] = x; });
      var rijen = ['formatie', 'stijl', 'druk', 'via', 'linie', 'tempo', 'breedte', 'planB'].map(function(k){
        var x = bekend[k], naam = k === 'formatie' ? 'Formatie' : C.TACTIEK[k].naam;
        return '<li><span>' + naam + '</span>' + (x ? '<b>' + esc(x.label || x.w) + '</b><small class="' + (x.zeker ? 'zeker' : '') + '">' + (x.zeker ? 'zeker' : 'waarschijnlijk') + '</small>' : '<b class="onbekend">onbekend</b><small></small>') + '</li>';
      }).join('');
      html += '<ul class="cb-rapport">' + rijen + '</ul>' +
        (r.gevaar ? '<p class="cb-klein" style="margin:0">Gevaarlijkste speler: <b style="color:var(--ink)">' + esc(r.gevaar) + '</b>.</p>' : '') +
        (r.fit != null ? '<p class="cb-klein" style="margin:0">Hun basiself is ongeveer <b style="color:var(--ink)">' + r.fit + '%</b> fit.</p>' : '') +
        (r.geheim ? '<p class="cb-klein" style="margin:0">Let op: zij houden hun tactiek geheim, het rapport is minder zeker.</p>' : '') +
        '<p class="cb-tipregel">' + tegenTip(tg) + '</p>';
    } else if (lenteBlind()){
      /* de liga stuurt de scout naar je volgende bekertegenstander, en die staat hier nog niet: dat verklapt hoe je wedstrijd afliep */
      html += '<p class="cb-klein" style="margin:0">Bekijk eerst je wedstrijd in de Lentebeker. Daarna kun je een scout sturen.</p>' +
        '<button type="button" class="cb-knop cb-koraal cb-smal" data-kijk="' + esc(wedSleutel(lenteBlind())) + '">Bekijk je wedstrijd</button>';
    } else {
      html += '<p class="cb-klein" style="margin:0">Wat gaat ' + esc(tg.naam) + ' spelen? Stuur een scout voor een rapport. Hij ziet nooit alles en kan zich vergissen; een betere scout ziet meer en vergist zich minder.</p>' +
        '<button type="button" class="cb-knop cb-oker cb-smal" id="cbScout"' + (club.munten < R.scoutPrijs ? ' disabled' : '') + '>Scout sturen · ' + R.scoutPrijs + ' munten</button>';
    }
    /* (2.2) de regel over hun formatie maakt plaats voor de vorige keer; hun laatste wedstrijd blijft te zien, behalve als dat dezelfde is */
    var v22 = kan('2.2'), zelfde = v22 && tg.laatste && tg.vorige && tg.laatste.dag === tg.vorige.dag && tg.laatste.div === tg.vorige.div && tg.laatste.m === tg.vorige.m;
    html += (v22 ? vorigeKeer(tg) : '') + (v22 && (!tg.laatste || zelfde) ? '' : '<p class="cb-klein" style="margin:0">' + (v22 ? '' : 'Hun formatie in de laatste wedstrijd: <b style="color:var(--ink)">' + esc(tg.formatie || 'onbekend') + '</b>.') +
      (tg.laatste ? ' <button type="button" class="cb-link" data-kijk="' + esc(tg.laatste.dag) + '|' + tg.laatste.div + '|' + tg.laatste.m + '">Hun laatste wedstrijd terugkijken</button>' : '') + '</p>') +
      (volgendePrijs ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbScoutNiveau"' + (club.munten < volgendePrijs ? ' disabled' : '') + '>Betere scout (niveau ' + (L + 1) + ') · ' + munt(volgendePrijs) + '</button>' : '');
    return html + '</div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('#cbScout, #cbScoutNiveau'); if (!b || b.disabled) return;
    b.disabled = true;
    api(b.id === 'cbScout' ? '/scout' : '/scoutniveau', {}).then(function(j){
      if (j.club){ club = j.club; tekenBalk(); naar(scherm, 'stil'); melding(b.id === 'cbScout' ? 'Je scout is terug met een rapport.' : 'Je scout is beter geworden.'); }
      else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; }
    });
  });
  /* de tip van de assistent: hoe je het best speelt tegen de tactiek van de volgende tegenstander */
  function tegenTip(tg){
    var r = club.scoutRapport && tg && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null;
    if (!tg || tg.vrij || !r) return '';
    var t = {}, tips = []; r.items.forEach(function(x){ t[x.k] = x.w; });
    if (t.druk === 'hoog') tips.push('zij zetten hoog druk: met <b>verdedigend</b> spelen counter je ze');
    if (t.linie === 'hoog') tips.push('hun verdediging staat hoog: <b>lange ballen</b> of <b>de vleugels</b> gaan erachter langs');
    if (t.linie === 'diep') tips.push(C.motorNu() >= 11 ? 'zij staan diep voor hun doel: speel in een <b>rustig tempo</b> rond en zoek de vleugels, dan vallen er gaten' : 'zij staan diep voor hun doel: <b>door het midden</b> kom je er moeilijk door, kies de vleugels');
    if (t.breedte === 'smal') tips.push('zij spelen smal: <b>de vleugels</b> liggen open');
    if (t.breedte === 'breed') tips.push('zij spelen breed: <b>door het midden</b> ligt het hart open');
    if (t.stijl === 'aanvallend') tips.push('zij spelen aanvallend: een <b>diepe linie</b> en de counter kunnen pijn doen');
    if (t.via === 'lang') tips.push('zij spelen veel lange ballen: met een <b>hoge linie</b> loop je risico');
    var tw = tipWijziging(tg);
    return (tips.length ? 'Tip van je assistent: ' + tips.slice(0, 3).join('; ') + '. Maar let op: je scout kan zich vergissen.' : 'Tip van je assistent: in wat je scout zag, vallen geen uitschieters op. Speel je eigen spel.') +
      (tw ? '<span class="cb-tipover"><span>' + esc(tw.tekst.join(' · ')) + '</span><button type="button" class="cb-knop cb-oker cb-smal" data-tipover="1">Neem de tip over</button></span>' : '');
  }
  /* wat de tip in je tactiek verandert: alleen wat nu anders staat */
  function tipWijziging(tg){
    var r = club.scoutRapport && tg && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null;
    if (!tg || tg.vrij || !r || !opst) return null;
    var t = {}, set = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek, w = {};
    r.items.forEach(function(x){ t[x.k] = x.w; });
    if (t.druk === 'hoog') w.stijl = 'verdedigend';
    var via = t.linie === 'hoog' ? (set.via === 'vleugels' || t.breedte === 'smal' ? 'vleugels' : 'lang') : (t.linie === 'diep' || t.breedte === 'smal') ? 'vleugels' : t.breedte === 'breed' ? 'midden' : null;
    if (via) w.via = via;
    if (t.linie === 'diep' && C.motorNu() >= 11) w.tempo = 'rustig';
    if (t.stijl === 'aanvallend') w.linie = 'diep';
    else if (t.via === 'lang' && set.linie === 'hoog') w.linie = 'midden';
    var tekst = [];
    Object.keys(w).forEach(function(k){ if (set[k] === w[k]) delete w[k]; else tekst.push(C.TACTIEK[k].naam + ': ' + C.TACTIEK[k].keuzes.filter(function(x){ return x[0] === w[k]; })[0][1]); });
    return tekst.length ? { w: w, tekst: tekst } : null;
  }
  /* (v764) een antwoord van de server op een oudere versie mag een nieuwere keuze niet terugdraaien */
  var bewaarNr = 0;
  function bewaarOpstelling(){
    clearTimeout(bewaarTimer); bewaarNr++; var o = $('cbOpgeslagen'); if (o) o.textContent = 'even opslaan...';
    bewaarTimer = setTimeout(function(){
      var nr = bewaarNr;
      api('/opstelling', opst).then(function(j){ if (nr !== bewaarNr){ if (j.club) club = j.club; return; } bewaarTimer = 0; if (j.club){ club = j.club; opst = nieuweOpst(opst.bewerk); tekenBalk(); var o2 = $('cbOpgeslagen'); if (o2) o2.textContent = 'opgeslagen'; } else melding(j.fout || 'Opslaan lukte niet.'); });
    }, 500);
  }
  $('cb-opstelling').addEventListener('click', function(e){
    if (e.target.closest('[data-spkaart]')) return;
    var ulK = e.target.closest('#cbTkUitleg');
    if (ulK){ var aan = !tkUitlegAan(); ls('cb-tkuitleg', aan ? 'aan' : 'uit'); ulK.setAttribute('aria-pressed', String(aan)); var o4 = ulK.closest('.cb-opst3'); if (o4){ if (aan) o4.setAttribute('data-tkuitleg', '1'); else o4.removeAttribute('data-tkuitleg'); } return; }
    var mtK = e.target.closest('.cb-mtabs [data-mtab]');
    if (mtK){ opstMTab = mtK.getAttribute('data-mtab'); var o3 = mtK.closest('.cb-opst3'); o3.setAttribute('data-mtab', opstMTab); [].forEach.call(o3.querySelectorAll('.cb-mtabs [data-mtab]'), function(b){ b.setAttribute('aria-selected', String(b === mtK)); }); var r3 = o3.getBoundingClientRect(); if (r3.top < 0) window.scrollBy(0, r3.top - 4); return; }
    var pwW = e.target.closest('[data-pwweg]'), pwB = e.target.closest('#cbPwBij');
    if (pwW && opst.wedplan){ opst.wedplan.wissels = (opst.wedplan.wissels || []).filter(function(x){ return x.uit !== pwW.getAttribute('data-pwweg'); }); tekenOpstelling(); bewaarOpstelling(); focusNa('#cbPwBij'); return; }
    if (pwB){ var pm = +$('cbPwMin').value, pu = $('cbPwUit').value, pi = $('cbPwIn').value, wl = opst.wedplan.wissels || (opst.wedplan.wissels = []); if (pu && pi && wl.length < 3 && !wl.some(function(x){ return x.uit === pu || x.in === pi; })){ wl.push({ m: pm, uit: pu, in: pi }); pwKeus.uit = ''; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbPwBij'); } return; }
    var ewK = e.target.closest('[data-ew]');
    if (ewK){ var ewId = ewK.getAttribute('data-ew'), ewI = opst.eersteWissel.indexOf(ewId); if (ewI >= 0) opst.eersteWissel.splice(ewI, 1); else if (opst.eersteWissel.length < 6) opst.eersteWissel.push(ewId); bewaarOpstelling(); naar(scherm, 'stil'); return; }
    var nwK = e.target.closest('[data-nw]');
    if (nwK){ var nwId = nwK.getAttribute('data-nw'), nwI = opst.nietWissel.indexOf(nwId); if (nwI >= 0) opst.nietWissel.splice(nwI, 1); else { opst.nietWissel.push(nwId); var ewJ = opst.eersteWissel.indexOf(nwId); if (ewJ >= 0) opst.eersteWissel.splice(ewJ, 1); } bewaarOpstelling(); naar(scherm, 'stil'); return; }
    var f = e.target.closest('[data-form]'), tk = e.target.closest('[data-tk]'), p = e.target.closest('[data-plek]'), b = e.target.closest('[data-bank]');
    if (f){ opst.formatie = f.getAttribute('data-form'); opst.basis = herschik(opst.basis, opst.formatie); gekozen = null; }
    else if (tk){ (opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek)[tk.getAttribute('data-tk')] = tk.getAttribute('data-w'); tkAnim = true; }
    else if (e.target.closest('[data-intens]')){
      var iid = e.target.closest('[data-intens]').getAttribute('data-intens'), iw = INTENS[iid], iset = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek;
      if (iw){ iset.druk = iw[0]; iset.tempo = iw[1]; tkAnim = true; tekenOpstelling(); bewaarOpstelling(); focusNa('[data-intens="' + iid + '"]'); }
      return;
    }
    else if (e.target.closest('[data-tipover]')){
      var tw = tipWijziging(liga && liga.tegen);
      if (tw){ Object.assign(opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek, tw.w); tkAnim = true; melding('Overgenomen: ' + tw.tekst.join(', ') + '.'); tekenOpstelling(); bewaarOpstelling(); focusNa('.cb-tactiekkaart'); }
      return;
    }
    else if (e.target.closest('[data-ttab]')){ opstTab = e.target.closest('[data-ttab]').getAttribute('data-ttab'); tekenOpstelling(); focusNa('[data-ttab="' + opstTab + '"]'); return; }
    else if (e.target.closest('[data-bewerk]')){ opst.bewerk = e.target.closest('[data-bewerk]').getAttribute('data-bewerk'); tekenOpstelling(); focusNa('[data-bewerk="' + opst.bewerk + '"]'); return; }
    else if (e.target.closest('[data-focus]')){ opst.focus = e.target.closest('[data-focus]').getAttribute('data-focus'); tekenOpstelling(); bewaarOpstelling(); focusNa('[data-focus="' + opst.focus + '"]'); return; }
    else if (e.target.closest('[data-ruil]')){
      var rw = e.target.closest('[data-ruil]').getAttribute('data-ruil').split('|'), ri = +rw[0], rid = rw[1], oudId = opst.basis[ri], waar = opst.basis.indexOf(rid);
      if (waar >= 0) opst.basis[waar] = oudId;
      opst.basis[ri] = rid; gekozen = null;
    }
    else if (e.target.closest('[data-vglweg]')){ gekozen = null; tekenOpstelling(); focusNa('#cbVeld'); return; }
    else if (e.target.closest('[data-talentkies]')){
      var tid = e.target.closest('[data-talentkies]').getAttribute('data-talentkies');
      gekozen = { veld: false, id: tid }; tekenOpstelling();
      var vk2 = document.querySelector('.cb-vergelijk'); if (vk2) vk2.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    else if (e.target.closest('[data-advies="zwak"]')){
      /* de zwakste speler in de zwakste linie aanklikken, zodat je ziet wie er beter kan staan */
      var plz = C.plekken(opst.formatie), zw = null;
      var lijnen = ['VER', 'MID', 'AAN'].map(function(pos){ var l = plz.map(function(p, i){ return p.pos === pos ? speler(opst.basis[i]) : null; }).filter(Boolean); return [pos, l.length ? l.reduce(function(a, s){ return a + s.kw; }, 0) / l.length : 99]; }).sort(function(a, b){ return a[1] - b[1]; });
      plz.forEach(function(p, i){ var s = speler(opst.basis[i]); if (p.pos === lijnen[0][0] && s && (!zw || s.kw < speler(opst.basis[zw]).kw)) zw = i; });
      if (zw != null){ gekozen = { veld: true, i: zw }; tekenOpstelling(); var vk = document.querySelector('.cb-vergelijk'); if (vk) vk.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); focusNa('[data-plek="' + zw + '"]'); }
      return;
    }
    else if (e.target.closest('[data-setlaad]')){
      var st = (club.opstSets || [])[+e.target.closest('[data-setlaad]').getAttribute('data-setlaad')]; if (!st) return;
      var nogN = zetSet(opst, st);
      gekozen = null; tkAnim = true;
      melding(st.naam + ' staat erin.' + (nogN < 11 ? ' Niet iedereen zit nog in je selectie; de assistent heeft de gaten opgevuld.' : ''));
    }
    else if (e.target.closest('[data-setweg]')){
      var nr = +e.target.closest('[data-setweg]').getAttribute('data-setweg');
      api('/opstsets', { actie: 'weg', nr: nr }).then(function(j){ if (j.club){ club = j.club; tekenOpstelling(); } else melding(j.fout || 'Dat lukte niet.'); });
      return;
    }
    else if (e.target.closest('#cbSetBewaar')){
      var inv = $('cbSetNaam'), nm2 = inv ? inv.value.trim() : '';
      if (!nm2){ melding('Geef je opstelling eerst een naam.'); if (inv) inv.focus(); return; }
      /* eerst de opstelling van nu opslaan, dan bewaren onder die naam */
      clearTimeout(bewaarTimer); bewaarTimer = 0;
      api('/opstelling', opst).then(function(j){
        if (!j.club){ melding(j.fout || 'Opslaan lukte niet.'); return; }
        club = j.club;
        return api('/opstsets', { actie: 'bewaar', naam: nm2 }).then(function(j2){ if (j2.club){ club = j2.club; opst = nieuweOpst(opst.bewerk); tekenOpstelling(); melding('Bewaard als ' + nm2 + '.'); } else melding(j2.fout || 'Dat lukte niet.'); });
      });
      return;
    }
    else if (e.target.closest('[data-curust]')){ var fr = fitVooruit(); if (!fr || !fr.rust) return; opst.basis = fr.rust.elf.slice(); gekozen = null; }
    else if (e.target.closest('[data-advies]')){
      var wat = e.target.closest('[data-advies]').getAttribute('data-advies'), r = wat === 'beste' ? beste() : assistentWissel(wat);
      if (r) melding(r); else if (wat !== 'beste'){ melding('Er zit niemand op de bank die frisser is voor die plek.'); return; }
      gekozen = null;
    }
    else if (e.target.closest('#cbBeste')){ opst.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: s.fit, fitT: nu(), geschorst: weg(s) }; }), opst.formatie, nu()); gekozen = null; }
    else if (p){
      var i = +p.getAttribute('data-plek');
      if (!gekozen) gekozen = { veld: true, i: i };
      else if (gekozen.veld){ if (gekozen.i !== i){ var x = opst.basis[i]; opst.basis[i] = opst.basis[gekozen.i]; opst.basis[gekozen.i] = x; } gekozen = null; }
      else { opst.basis[i] = gekozen.id; gekozen = null; }
      if (gekozen){ tekenOpstelling(); focusNa('[data-plek="' + i + '"]'); return; }
    } else if (b){
      var id = b.getAttribute('data-bank');
      if (gekozen && gekozen.veld){ opst.basis[gekozen.i] = id; gekozen = null; }
      else if (gekozen && gekozen.id === id) gekozen = null;
      else { gekozen = { veld: false, id: id }; tekenOpstelling(); focusNa('[data-bank="' + id + '"]'); return; }
    } else return;
    tekenOpstelling(); bewaarOpstelling();
    var doel = f ? '[data-form="' + opst.formatie + '"]' : tk ? '[data-tk="' + tk.getAttribute('data-tk') + '"][data-w="' + tk.getAttribute('data-w') + '"]' : p ? '[data-plek="' + p.getAttribute('data-plek') + '"]' : b ? '#cbVeld' : '#cbBeste';
    focusNa(doel);
  });
  $('cb-opstelling').addEventListener('change', function(e){
    if (e.target.id === 'cbFormatie'){ opst.formatie = e.target.value; opst.basis = herschik(opst.basis, opst.formatie); gekozen = null; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbFormatie'); return; }
    if (e.target.hasAttribute('data-tks')){ var tkk = e.target.getAttribute('data-tks'); tkLaatst = tkk; (opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek)[tkk] = e.target.value; if (tkk === 'wissels' && e.target.value === 'geen'){ opst.eersteWissel = []; } tkAnim = true; tekenOpstelling(); bewaarOpstelling(); focusNa('select[data-tks="' + tkk + '"]'); return; }
    if (e.target.id === 'cbPwUit'){ pwKeus.uit = e.target.value; tekenOpstelling(); focusNa('#cbPwUit'); return; }
    if (e.target.id === 'cbPwMin'){ pwKeus.m = +e.target.value; return; }
    if (e.target.id === 'cbRustAls'){ opst.wedplan.rust = e.target.value ? { als: e.target.value, plan: (opst.wedplan.rust && opst.wedplan.rust.plan) || C.PLANNEN[0][0] } : null; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbRustAls'); return; }
    if (e.target.id === 'cbRustPlan'){ var rr = opst.wedplan.rust; if (rr){ var vs = /^set:(\d+)$/.exec(e.target.value), st = vs && (club.opstSets || [])[+vs[1]]; if (st){ rr.plan = 'eigen'; rr.naam = st.naam; rr.tk = C.rustTk(st.tactiek); } else if (e.target.value !== 'eigen'){ rr.plan = e.target.value; delete rr.naam; delete rr.tk; } } tekenOpstelling(); bewaarOpstelling(); focusNa('#cbRustPlan'); return; }
    if (e.target.id === 'cbPlan'){ var pp2 = C.PLANNEN.filter(function(x){ return x[0] === e.target.value; })[0]; if (pp2){ Object.assign(opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek, pp2[3]); tkAnim = true; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbPlan'); } return; }
    if (e.target.id === 'cbApartUit'){ opst.tactiekUit = e.target.checked ? C.tactiek(opst.tactiek) : null; opst.bewerk = e.target.checked ? 'uit' : 'thuis'; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbApartUit'); }
    else if (e.target.id === 'cbGeheim'){ opst.geheim = e.target.checked; bewaarOpstelling(); }
    else if (e.target.hasAttribute('data-spec')){ var k = e.target.getAttribute('data-spec'); if (e.target.value) opst.specialisten[k] = e.target.value; else delete opst.specialisten[k]; tekenOpstelling(); bewaarOpstelling(); focusNa('select[data-spec="' + k + '"]'); }
  });
  /* (v765) de assistent kan dicht; de keuze blijft bewaard */
  document.addEventListener('click', function(e){ var sm = e.target.closest && e.target.closest('.cb-assist > summary'); if (sm) ls('cb-assist', sm.parentNode.open ? 'dicht' : 'open'); });
  document.addEventListener('click', function(e){ var sm = e.target.closest && e.target.closest('.cb-wieregels > summary'); if (sm) ls('cb-wieregels', sm.parentNode.open ? 'dicht' : 'open'); });
  var wasStaand = veldStaand(), doekTimer = 0;
  window.addEventListener('resize', function(){ clearTimeout(doekTimer); doekTimer = setTimeout(function(){ if (scherm === 'wedstrijd' && wed && $('cbDoek') && tekenStadion) tekenStadion(stadionNiv(wed), wed.thuis.k1, wed.thuis.k2 || '#FBF6F1'); }, 150); });
  window.addEventListener('resize', function(){ if (veldStaand() !== wasStaand){ wasStaand = veldStaand(); if (scherm === 'opstelling' && club) tekenOpstelling(); } });
  function focusNa(sel){ var el = $('cb-opstelling').querySelector(sel); if (el){ if (!el.hasAttribute('tabindex') && el.tagName !== 'BUTTON') el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }

  /* ---------- de wedstrijd terugkijken ---------- */
  var wedKeuze = null, wed = null, speler2 = null;
  var intro3d = null;
  /* in welk stadion de herhaling speelt: dat van de thuisclub, maar een bekerwedstrijd altijd in een stadion van niveau R.bekerStadion */
  /* (v724) het getekende stadion in de herhaling kent ook niveau 6 en 7; de opmaak eromheen en de intro blijven bij 5 */
  function stadionEcht(w){ return window.CBTESTNIV || (w.beker ? R.bekerStadion : Math.max(1, Math.min(R.stadionMax, (w.thuis && w.thuis.stadion) || 1))); }
  function stadionNiv(w){ return w.beker ? R.bekerStadion : Math.max(1, Math.min(5, (w.thuis && w.thuis.stadion) || 1)); }
  /* De doelpunten in de intro van de Kerstbeker (v699): vier vaste duels met clubs uit de competitie, op volgorde van
     de vier fragmenten. In het eerste en derde scoort de eerste ploeg, in het tweede en vierde de tweede; FC Strafregels
     scoort dus altijd het eerste doelpunt. namen: zeven veldspelers (de eerste is meestal de schutter) en dan de keeper. */
  var KERSTGOALS = (function(){
    var c = {
      str: { naam: 'FC Strafregels', k1: '#121214', k2: '#6E0202', patroon: 'pixels', ring: '#6E0202', logo: { logo: 'kroonster', k1: '#6E0202', k2: '#121214', vorm: 'schild:strepen:lint:FC STRAFREGELS' }, namen: ['Lamine Yamal', 'Alexander Isak', 'Florian Wirtz', 'Kevin De Bruyne', 'Declan Rice', 'Frenkie de Jong', 'Achraf Hakimi', 'Joe Hart'] },
      boys: { naam: 'Flevo Boys', k1: '#24242C', k2: '#83A5F2', patroon: 'effen', ring: '#83A5F2', namen: ['Lukeba', 'Pezzella', 'Maffeo', 'Gusto', 'Reijnders', 'Musiala', 'Buurmeester', 'Onana'] },
      girls: { naam: 'FC Girls4thewin', k1: '#F07AAE', k2: '#FBF6F1', patroon: 'helft', ring: '#F07AAE', namen: ['Iheanacho', 'Yamal', 'Mito', 'Kroos', 'van Dijk', 'Viergever', 'Mendes', 'Courtois'] },
      heer: { naam: 'SC Heerenveen', k1: '#1F5BB4', k2: '#FBF6F1', patroon: 'strepen', ring: '#1F5BB4', namen: ['Ibrahimović', 'Raphinha', 'Balde', 'Morita', 'Saliba', 'Gvardiol', 'Arambarri', 'García'] },
      jung: { naam: 'Jung Union FC', k1: '#1B2650', k2: '#C8323C', patroon: 'strepen', ring: '#C8323C', namen: ['Kvaratskhelia', 'Agüero', 'Kimmich', 'Touré', 'Upamecano', 'Koundé', 'Phillips', 'Verbruggen'] },
      utd: { naam: 'Flevo United', k1: '#F2C230', k2: '#2F5AA8', patroon: 'strepen', ring: '#F2C230', namen: ['Vanaken', 'van den Berg', 'Rodri', 'Barella', 'Souček', 'Chiellini', 'Haddou', 'Martínez'] }
    };
    return [['str', 'boys'], ['girls', 'heer'], ['jung', 'utd'], ['utd', 'girls']].map(function(p){
      var a = c[p[0]], b = c[p[1]];
      return { ploeg: [a, b], ring: [a.ring, b.ring], namen: [a.namen, b.namen] };
    });
  })();
  function stopWedstrijd(){ if (intro3d){ intro3d.stop(true); intro3d = null; lotMuziekStop(); } if (speler2){ cancelAnimationFrame(speler2.raf); if (speler2.d3) speler2.d3.weg(); speler2 = null; } }
  /* De intro van een wedstrijd (clubbaas-intro.js): een keer per wedstrijd en per apparaat, en altijd over te slaan.
     In de Kerstbeker in het grootste stadion in de sneeuw. Daarbuiten bij elke wedstrijd die je terugkijkt, ook van andere clubs,
     in het stadion van de thuisclub en zonder de doelpunten: de camera vliegt naar binnen en landt bij de opstellingen. Niet bij een oefenwedstrijd.
     Niet bij Alle wedstrijden op het digibord, niet als je vanuit de krant naar een goal springt, en niet voor wie minder beweging wil. */
  /* (v749) volledig scherm in breedbeeld: het beeld vult het hele scherm. Het stadion wordt groter dan het scherm hoog is,
     zodat het veld de hoogte vult; de tribunes boven en onder vallen buiten beeld. --volb is de breedte van het stadion,
     --volh de hoogte van het beeld, --voly schuift het stadion omhoog tot het veld in het midden staat */
  window.CBVOLMAAT = function(tv){
    var bed = tv.querySelector('.cb-bediening'), st = $('cbStadion'), veld = $('cbWedVeld'); if (!bed) return;
    /* de ruimte voor de notch zit in de rand van tv: die telt niet mee */
    var cs = getComputedStyle(tv), rand = function(k){ return parseFloat(cs[k]) || 0; };
    var W = tv.clientWidth - rand('paddingLeft') - rand('paddingRight'), H = Math.max(160, tv.clientHeight - rand('paddingTop') - Math.max(0, rand('paddingBottom') - 6) - bed.offsetHeight - 14);
    if (!st || !veld || !st.offsetHeight){ tv.style.setProperty('--volh', H + 'px'); return; }
    for (var n = 0; n < 3; n++){
      var sr = st.getBoundingClientRect(), vr = veld.getBoundingClientRect(); if (!sr.height || !vr.height) break;
      var asp = sr.width / sr.height, deel = vr.height / sr.height, mid = ((vr.top + vr.bottom) / 2 - sr.top) / sr.height;
      var Ws = Math.max(240, Math.floor(Math.min(W, 0.93 * H / deel * asp))), Hs = Ws / asp, y = Math.max(Math.min(H, Hs) - Hs, Math.min(0, H / 2 - mid * Hs));
      tv.style.setProperty('--volb', Ws + 'px'); tv.style.setProperty('--volh', Math.floor(Math.min(H, Hs)) + 'px'); tv.style.setProperty('--voly', Math.round(y) + 'px');
    }
  };
  function introSleutel(w){ return 'cb-intro3d-' + w.dag + '-' + (w.kerst ? '' : (w.beker ? 'b' : w.div || 0) + '-') + (w.m != null ? w.m : wedKeuze && wedKeuze.m != null ? wedKeuze.m : (w.thuis.naam + '|' + w.uit.naam)); }
  function introNodig(w){
    if (w.oefen || !window.CBINTRO || !CBINTRO.kan() || (bordModus && bordConf) || (wedKeuze && wedKeuze.spring)) return false;
    try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false; } catch (e){}
    try { if (localStorage.getItem(introSleutel(w))) return false; } catch (e){}
    return true;
  }
  /* (2.3) alleen als er een intro komt waarin een spandoek hangt. Duurt het laden langer dan 1,8 tellen, dan begint de wedstrijd zonder */
  function metDoekJs(w, f){ if (!w.thuisDoek || window.CBW_DOEK || !C.deelAan('intro') || !introNodig(w)) return f(); var el = document.createElement('script'), af = false, klaar = function(){ if (af) return; af = true; clearTimeout(t); f(); }, t = setTimeout(klaar, 1800); el.src = 'clubbaas-doek.js'; el.onload = klaar; el.onerror = function(){ el.remove(); klaar(); }; document.head.appendChild(el); }
  /* kl: wat de Lentebeker aan de intro verandert (CBLENTE.metIntro), of niets */
  function speelIntro(w, ring, daarna, landen, kl){
    /* (2.3) speelt een club thuis, dan hangen zijn spandoek en sjaals op de tribune. De server stuurt ze mee; clubbaas-doek.js laadt terwijl de opening dicht is */
    var doek = w.thuisDoek && !w.kerst && window.CBW_DOEK ? w.thuisDoek : null;
    var elf = (w.sim && w.sim.elf) || [[], []], kies = function(k){ var n = (elf[k] || []).map(function(x){ return x.naam; }); return [10, 9, 8, 7, 6, 5, 4, 0].map(function(i){ return n[i] || ''; }); };
    var a = null; try { if (window.GELUID && GELUID.aan()){ /* alleen de Kerstbeker heeft muziek bij de intro; een gewone wedstrijd is stil */ a = w.kerst ? lotMuziek() : null; if (a){ a.muted = false; a.volume = 0.9; a.currentTime = 0; var pr = a.play(); if (pr && pr.catch) pr.catch(function(){}); } } } catch (e){ a = null; }
    try { localStorage.setItem(introSleutel(w), '1'); } catch (e){}
    /* wat er op de titelkaart en de affiche staat */
    var soort = w.lente ? (w.lente === 'z' ? 'Zilveren Lentebeker' : 'Lentebeker') : w.kerst ? 'Kerstbeker' : w.supercup ? 'Supercup' : w.beker ? 'Klassenbeker' : w.vrij ? 'Vriendschappelijk' : C.divNaam(w.div || (club && club.div) || 1);
    var ronde = w.beker ? (w.supercup ? '' : w.rondeNaam || '') : w.vrij && vorigSeizoen(w.ronde) ? 'Seizoen ' + vorigSeizoen(w.ronde) + ' · speelronde ' + w.ronde : w.ronde ? 'Speelronde ' + w.ronde : '';
    /* de eerste speelronde van seizoen 2 heeft een eigen titel */
    var s2 = C.SEIZOENEN && C.SEIZOENEN[1]; if (!w.beker && w.ronde === 1 && s2 && String(w.dag || '').slice(0, 10) >= s2.van && String(w.dag || '').slice(0, 10) <= s2.tot && C.hypeAan('ronde1', nu())){ ronde = 'Speelronde 1'; soort = 'Seizoen 2'; }
    /* de spelers in het tenue van hun club, net als in de herhaling: thuis het thuistenue, uit het uittenue, de keeper (de laatste) in geel */
    var kits = [w.thuis, w.uit].map(function(c, k){
      if (!k) return Object.assign({ k1: c.k1, k2: c.k2, patroon: c.patroon }, C.px && C.px(c, 't'));
      var u1 = c.uitK1 || c.k2, u2 = c.uitK2 || c.k1, up = c.uitPat || 'effen';
      if (ring[1] === u1 || !(ring[1] === c.k1 || ring[1] === u2)) return Object.assign({ k1: u1, k2: u2, patroon: up }, C.px && C.px(c, 'u'));
      if (ring[1] === u2) return { k1: u2, k2: u1, patroon: 'effen' };
      return Object.assign({ k1: c.k1, k2: c.k2, patroon: c.patroon }, C.px && C.px(c, 't'));
    });
    /* (v759) de keeper in het keeperstenue van zijn club, net als in de wedstrijd; botst dat met een veldtenue of met de andere keeper, dan geel, groen of oranje */
    var GEELK = { k1: '#F2D649', k2: '#14224C', patroon: 'effen' }, keepers = [];
    [w.thuis, w.uit].forEach(function(c, k){ var ver = function(x, y){ return !C.kleurAfstand || C.kleurAfstand(x, y) > 0.2; }, kan = [Object.assign({ k1: c.keeK1, k2: c.keeK2 || '#14224C', patroon: c.keePat || 'effen' }, C.px && C.px(c, 'k')), GEELK, { k1: '#2FA36B', k2: '#14224C', patroon: 'effen' }, { k1: '#EA9836', k2: '#14224C', patroon: 'effen' }];
      keepers[k] = kan.filter(function(q){ return q.k1 && ver(q.k1, kits[0].k1) && ver(q.k1, kits[1].k1) && (!k || ver(q.k1, keepers[0].k1)); })[0] || GEELK; });
    /* een lang woord in de clubnaam: kleinere letters op de kaart, zodat het woord heel blijft */
    var lang = function(c){ return String(c.naam || '').split(/\s+/).some(function(x){ return x.length > 7; }) ? ' lang' : ''; };
    /* in de Kerstbeker komen de doelpunten van vaste clubs uit de competitie (KERSTGOALS); s is het doelpunt, -1 de wedstrijd zelf */
    var gezicht = function(naam, k, i, s){ var kit = w.kerst && s >= 0 && KERSTGOALS[s] ? KERSTGOALS[s].ploeg[k] : kits[k]; return C.gezichtTenue ? C.gezichtTenue(naam, 100, i === 7 ? (w.kerst && s >= 0 && KERSTGOALS[s] ? GEELK : keepers[k]) : kit) : ''; };
    /* volledig scherm werkt ook al tijdens de intro: de herhaling (die de knop anders bedient) is er dan nog niet.
       Zodra de herhaling start, neemt die de knop over en gaat schermvullend verder (window.CBVOLAAN) */
    (function(){
      var vk = $('cbVol'), tv = $('cbTv'); if (!vk || !tv) return;
      function maat(){
        if (!tv.isConnected) return;
        if (!tv.classList.contains('vol')){ tv.style.removeProperty('--volb'); tv.style.removeProperty('--volh'); tv.style.removeProperty('--voly'); }
        else window.CBVOLMAAT(tv);
        window.dispatchEvent(new Event('resize'));
      }
      function zet(aan){
        tv.classList.toggle('vol', aan); document.documentElement.classList.toggle('cb-volopen', aan); window.CBVOLAAN = aan;
        vk.setAttribute('aria-pressed', aan); vk.textContent = aan ? 'Sluit volledig scherm' : 'Volledig scherm';
        maat(); setTimeout(function(){ if (vk.onclick === klik) maat(); }, 120); setTimeout(function(){ if (vk.onclick === klik) maat(); }, 500);
      }
      function klik(){
        if (!tv.classList.contains('vol')){ zet(true); if (tv.requestFullscreen){ var b = tv.requestFullscreen(); if (b && b.catch) b.catch(function(){}); } }
        else { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); zet(false); }
      }
      vk.onclick = klik;
      /* de echte schermvullende stand komt pas even na de klik: meet opnieuw zodra het scherm echt groot is,
         anders blijft de intro zo klein als het venster daarvoor was. Esc sluit ook de laag */
      var echt = false, bezig = false, klik0 = klik;
      klik = function(){ echt = !tv.classList.contains('vol') && !!tv.requestFullscreen; klik0(); }; vk.onclick = klik;
      function vanMij(){ return tv.isConnected && vk.onclick === klik; }
      function opMaat(){ if (!vanMij()){ window.removeEventListener('resize', opMaat); return; } if (bezig || !tv.classList.contains('vol')) return; bezig = true; maat(); bezig = false; }
      function opVol(){
        if (!vanMij()){ document.removeEventListener('fullscreenchange', opVol); return; }
        if (document.fullscreenElement){ opMaat(); setTimeout(opMaat, 250); setTimeout(opMaat, 900); }
        else if (echt && tv.classList.contains('vol')){ echt = false; zet(false); }
      }
      window.addEventListener('resize', opMaat); document.addEventListener('fullscreenchange', opVol);
      if (window.CBVOLAAN) zet(true);
    })();
    intro3d = CBINTRO.speel($('cbLens'), { laad3d: met3d, oud: !C.deelAan('intro'), stoelen: kan('2.1'), doek: doek, thuis: w.thuis, uit: w.uit, ring: ring, namen: [kies(0), kies(1)], gezicht: gezicht, sets: w.kerst ? KERSTGOALS : null, goalKop: w.kerst ? function(s, wie){ var x = KERSTGOALS[s] && KERSTGOALS[s].ploeg[wie]; return x ? (x.logo ? C.logoSvg(x.logo.logo, x.logo.k1, x.logo.k2, 64, '', x.logo.vorm) : '') + '<span><small>Doelpunt</small>' + esc(x.naam) + '</span>' : ''; } : null, ronde: ronde, titel: soort, tag: soort + ' · de mooiste doelpunten', niv: w.kerst ? 7 : stadionEcht(w), kerst: !!w.kerst, kort: kl ? kl.kort : !w.kerst, kleed: kl && kl.kleed, traag: kl ? introPlat : null, audio: a, opst: [0, 1].map(function(k){ return (elf[k] || []).slice(0, 11).map(function(x){ return { naam: x.naam, pos: x.pos }; }); }),
      kaart: affiche(),
      opLanden: landen ? function(x){ introUit(); return landen(x); } : null, opKlaar: introKlaar });
    if (kl && intro3d && intro3d.el) intro3d.el.classList.add('lente');
    function introKlaar(x){ intro3d = null; introUit(); lotMuziekStop(); daarna(x); }
    /* redt de computer het stadion niet, dan dezelfde aankondiging zonder 3D */
    function introPlat(){ setTimeout(function(){ if (wed === w && $('cbLens')) intro3d = CBLENTEINTRO.plat($('cbLens'), { soort: kl.soort, kaart: affiche(), klaar: introKlaar }); }, 0); }
    function affiche(){ return '<div class="cbi-affiche"><span class="rond">' + esc(soort) + (ronde ? ' · ' + esc(ronde) : '') + '</span><div class="duel"><div class="club' + lang(w.thuis) + '" style="--k:' + esc(w.thuis.k1 || '#F26749') + '">' + metSterren(logo(w.thuis, 120), C.sterVan(w.thuis), 120, w.thuis.k2) + '<span>' + esc(w.thuis.naam) + '</span></div><div class="club u' + lang(w.uit) + '" style="--k:' + esc(w.uit.k1 || '#EA9836') + '">' + metSterren(logo(w.uit, 120), C.sterVan(w.uit), 120, w.uit.k2) + '<span>' + esc(w.uit.naam) + '</span></div><b class="tegen">VS</b></div><span class="stad"><i>Straks</i>' + esc(w.thuis.stadionNaam || 'Stadion van ' + w.thuis.naam) + '</span></div>'; }
    /* (v749) schermvullend vult de intro het hele scherm (klasse cb-introbezig); vlak voor de landing krijgt het veld zijn eigen maat terug.
       De knop Pauze zet de intro stil; zodra de herhaling start, neemt die de knop over */
    function introUit(){ var tv = $('cbTv'), pz = $('cbPauze'); if (pz && pz.onclick === introPauze) pz.textContent = 'Pauze'; if (tv && tv.classList.contains('cb-introbezig')){ tv.classList.remove('cb-introbezig'); window.dispatchEvent(new Event('resize')); } }
    var introStil = false;
    function introPauze(){ if (!intro3d || !intro3d.pauze) return; introStil = !introStil; intro3d.pauze(introStil); $('cbPauze').textContent = introStil ? 'Verder' : 'Pauze'; }
    if (intro3d && intro3d.el){ var tvI = $('cbTv'), pzI = $('cbPauze'); if (tvI){ tvI.classList.add('cb-introbezig'); window.dispatchEvent(new Event('resize')); } if (pzI && intro3d.pauze){ pzI.textContent = 'Pauze'; pzI.onclick = introPauze; } }
    /* de intro hoort helemaal in beeld: staat het speelveld half onder de rand (telefoon, laptop), dan schuift de pagina ernaartoe */
    lensInBeeld();
  }
  /* (r2) het beeld in beeld, bij elke wedstrijd (ook oefenen en terugkijken): past de kop met het beeld en de knoppen erin, dan vanaf de kop;
     anders het beeld met de knoppen eronder; anders het beeld vanaf de bovenkant. De vaste balken boven en onder tellen mee */
  function lensInBeeld(){
    var L = $('cbLens'), tv = $('cbTv'); if (!L || !tv || tv.classList.contains('vol') || bordModus) return;
    var boven = 0, bodem = 0, vh = window.innerHeight;
    document.querySelectorAll('.cb-sub, .cb-tabs, .cb-navbalk').forEach(function(e){
      var cs = getComputedStyle(e); if (cs.position !== 'sticky' && cs.position !== 'fixed') return;
      var r = e.getBoundingClientRect(); if (!r.height || r.top >= vh) return;
      if (r.top < vh / 2) boven = Math.max(boven, r.height); else bodem = Math.max(bodem, vh - r.top);
    });
    boven += 8; var onder = vh - bodem - 8, ruimte = onder - boven;
    var lr = L.getBoundingClientRect(), tr = tv.getBoundingClientRect(), kaart = tv.closest('.cb-kaart'), h2 = kaart && kaart.querySelector('h2'), hr = h2 && h2.getBoundingClientRect();
    var stap;
    if (hr && tr.bottom - hr.top <= ruimte){ if (hr.top >= boven && tr.bottom <= onder) return; stap = hr.top - boven; }
    else if (tr.bottom - lr.top <= ruimte){ if (lr.top >= boven && tr.bottom <= onder) return; stap = tr.bottom - onder; }
    else { if (lr.top >= boven && lr.bottom <= onder) return; stap = lr.top - boven; }
    if (Math.abs(stap) > 2) window.scrollBy({ top: stap, behavior: rustig() ? 'auto' : 'smooth' });
  }
  /* waar het veld en de spelers van de herhaling in de lens staan: de intro landt precies op dat beeld. Nog niets getekend: null */
  function landMeting(){
    var L = $('cbLens'), V = $('cbWedVeld'), m0 = $('cbM0_0');
    if (!L || !V || !m0 || !m0.style.transform) return null;
    var lr = L.getBoundingClientRect();
    var hoek = [[0, 0], [100, 0], [100, 100], [0, 100]].map(function(h){ var i = document.createElement('i'); i.style.cssText = 'position:absolute;width:0;height:0;left:' + h[0] + '%;top:' + h[1] + '%'; V.appendChild(i); var r = i.getBoundingClientRect(); i.remove(); return [r.left - lr.left, r.top - lr.top]; });
    var spelers = [0, 1].map(function(k){ var uit = []; for (var i = 0; i < 11; i++){ var e = $('cbM' + k + '_' + i); if (!e) break; var r = e.getBoundingClientRect(); uit.push([r.left + r.width / 2 - lr.left, r.top + r.height / 2 - lr.top, r.width]); } return uit; });
    return { lens: [lr.width, lr.height], hoek: hoek, spelers: spelers };
  }
  function laatsteWedstrijd(){ var n = (club.nieuws || []).filter(function(x){ return x.s === 'wedstrijd' || x.s === 'vrij' || (x.s === 'beker' && !x.walk); })[0];
    /* wie veel handelt, heeft in zijn laatste twaalf berichten geen wedstrijd meer staan: dan de laatste uit het programma */
    var p = n ? null : ((liga && liga.programma) || []).filter(function(r){ return r.uitslag && r.uitslag.m != null; }).pop();
    return n ? { dag: n.dag, div: n.div, m: n.m } : p ? { dag: p.uitslag.dag, div: p.uitslag.div, m: p.uitslag.m, terug: 1 } : null; }
  function tekenWedstrijd(extra){
    stopWedstrijd();
    if (kan('2.2') && !bordModus && !wedKeuze){ wed = null; if (!window.CBCOMP) eerstSkelet('cb-wedstrijd', 'twee'); competitie('wedstrijd', extra, function(){ wedKeuze = laatsteWedstrijd(); if (wedKeuze) tekenWedstrijd(); }); return; }
    var k = wedKeuze || laatsteWedstrijd();
    if (!k){
      $('cb-wedstrijd').innerHTML = '<div class="cb-wed"><div class="cb-kaart"><h2>' + ((club.geschiedenis || []).length ? 'Het nieuwe seizoen begint nog' : 'Nog geen wedstrijd gespeeld') + '</h2><p class="cb-klein">Je eerste wedstrijd is ' + tijdTekst((liga && liga.volgende) || C.volgendeWedstrijd(nu())) + '. Daarna kun je hem hier terugkijken, van boven, met alle kansen en goals.</p><button type="button" class="cb-knop cb-rand" data-naar="opstelling">Opstelling kiezen</button></div><aside class="cb-kol">' + oefenKaart() + '</aside></div>';
      return;
    }
    $('cb-wedstrijd').innerHTML = skelet('wedstrijd');
    /* de intro en de goals van dichtbij tekenen met clubbaas-3d.js: dat laadt alvast, terwijl de wedstrijd nog onderweg is */
    if (!k.oefen && C.deelAan('intro')) met3d(function(){});
    api(k.oefen ? '/oefen' + (k.sl ? '?sl=' + encodeURIComponent(k.sl) : '') : '/wedstrijd?dag=' + encodeURIComponent(k.dag) + '&div=' + k.div + '&m=' + k.m).then(function(w){
      if (!w.sim){ $('cb-wedstrijd').innerHTML = '<div class="cb-kaart"><h2>Deze wedstrijd is er niet meer</h2><p class="cb-klein">' + esc(w.fout || '') + '</p></div>'; return; }
      wed = w; wedKeuze = k; (kan('2.2') ? metUitleg : function(g){ g(); })(function(){}); (kan('2.2') && !bordModus ? metCompetitie : function(g){ g(); })(function(X){ metSpeler(function(){ metDoekJs(w, function(){ if (wed !== w || scherm !== 'wedstrijd') return; toonWedstrijd(); if (X) X.kijk(w); }); }); });
    });
  }
  /* een korte uitleg waarom het zo afliep: balbezit, afwerking, tactiek tegen tactiek, rood, plan B, vermoeidheid */
  function waarom(w){
    /* (2.2) de nieuwe uitleg met hoogstens drie oorzaken (clubbaas-uitleg.js); is er te weinig bewaard, dan hieronder de oude */
    if (C.updateAan('2.2') && window.CBUITLEG){
      var ek = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1, nieuw = window.CBUITLEG.waarom(w, { eigen: ek });
      if (nieuw){ requestAnimationFrame(function(){ window.CBUITLEG.koppel($('cbNaWed'), w, ek); }); return nieuw; }
    }
    var sim = w.sim, nm = [w.thuis.naam, w.uit.naam], s = sim.score, uit = [];
    var tk = [C.tactiek((sim.tactiek || [])[0]), C.tactiek((sim.tactiek || [])[1])], heeftTk = !!sim.tactiek;
    var meer = sim.bezit[0] >= sim.bezit[1] ? 0 : 1;
    if (Math.abs(sim.bezit[0] - sim.bezit[1]) >= 12) uit.push(esc(nm[meer]) + ' had veel meer de bal (' + sim.bezit[meer] + '%)' + (s[meer] < s[1 - meer] ? ', maar kon er niets mee.' : '.'));
    [0, 1].forEach(function(k){
      var od = sim.opDoel[k], g = s[k];
      if (od >= 4 && g <= od * 0.2) uit.push(esc(nm[k]) + ' schoot ' + od + ' keer op doel en scoorde ' + (g === 1 ? 'maar een keer' : g ? 'maar ' + g + ' keer' : 'niet') + ': de afwerking was zwak of de keeper sterk.');
      else if (g >= 2 && g >= od * 0.6) uit.push(esc(nm[k]) + ' maakte bijna elke kans af (' + g + ' van ' + od + ' op doel).');
    });
    /* de kern in een zin: wie kreeg de beste kansen, en liep het ook zo af? Alleen bij wedstrijden met de
       berekening van v644 (sim.v 2): die bewaart per kans de verwachte goals, de blokken, de vorm en de fitheid aan het eind. */
    var kern = '';
    if (sim.v >= 2 && sim.xg){
      var xg = sim.xg, kom = function(v){ return v.toFixed(1).replace('.', ','); }, beter = xg[0] >= xg[1] ? 0 : 1, win = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1;
      var cijfers = kom(xg[beter]) + ' tegen ' + kom(xg[1 - beter]) + ' verwachte goals';
      kern = Math.abs(xg[0] - xg[1]) < 0.5 ? 'De kansen waren ongeveer even groot (' + kom(xg[0]) + ' tegen ' + kom(xg[1]) + ' verwachte goals)' + (win < 0 ? ': een gelijkspel past daarbij.' : ': ' + esc(nm[win]) + ' maakte ze beter af.')
        : win === beter ? esc(nm[beter]) + ' kreeg de betere kansen (' + cijfers + ') en won verdiend.'
        : win < 0 ? esc(nm[beter]) + ' kreeg de betere kansen (' + cijfers + '), maar maakte ze niet af: gelijk.'
        : esc(nm[beter]) + ' kreeg de betere kansen (' + cijfers + '), maar ' + esc(nm[win]) + ' won: scherp afgewerkt of een sterke keeper.';
      [0, 1].forEach(function(k){
        var gemist = sim.momenten.filter(function(x){ return x.k === k && x.groot && x.s !== 'goal'; }).length;
        if (gemist >= 3) uit.push(esc(nm[k]) + ' liet ' + gemist + ' grote kansen liggen.');
        if ((sim.geblokt || [])[k] >= 4) uit.push('De verdedigers van ' + esc(nm[1 - k]) + ' blokten ' + sim.geblokt[k] + ' schoten van ' + esc(nm[k]) + '.');
        var vf = (sim.vorm || [])[k] || 1;
        if (Math.abs(vf - 1) >= 0.015) uit.push(esc(nm[k]) + (vf > 1 ? ' was in vorm door de laatste uitslagen: ' : ' was uit vorm door de laatste uitslagen: ') + Math.round(Math.abs(vf - 1) * 100) + '% ' + (vf > 1 ? 'sterker' : 'zwakker') + ' dan normaal.');
      });
      if (sim.eindFit && Math.abs(sim.eindFit[0] - sim.eindFit[1]) >= 8){
        var moeK = sim.eindFit[0] < sim.eindFit[1] ? 0 : 1;
        uit.push(esc(nm[moeK]) + ' was aan het eind veel moeier dan ' + esc(nm[1 - moeK]) + ' (fitheid ' + sim.eindFit[moeK] + ' tegen ' + sim.eindFit[1 - moeK] + '). Verse invallers of minder druk helpen.');
      }
    }
    /* hoeveel tactiek tegen tactiek scheelde: de kans op een schot per aanval is 0,12 + 0,6 × q, met q ongeveer de helft
       bij even sterke ploegen. Een factor f maakt de aanval f keer zo zwaar. */
    function schotKans(f){ return 0.12 + 0.6 * f / (f + 1); }
    function procent(f){ var p = Math.round((schotKans(f) / schotKans(1) - 1) * 100); return (p > 0 ? '+' : '') + p + '%'; }
    /* (v759) een wedstrijd van de voetbalmotor: daar bestaan die vaste procenten niet. De uitleg komt uit wat er echt gebeurde:
       waar de schoten vandaan kwamen, wanneer de kansen vielen, spelhervattingen en invallers. */
    var motorW = !!sim.motor, schM = (sim.momenten || []).filter(function(x){ return x.s === 'goal' || x.s === 'redding' || x.s === 'naast'; }), somXg = function(l){ return l.reduce(function(a, x){ return a + (x.xg || 0); }, 0); };
    var verVan = function(k, l){ return l.filter(function(x){ return !x.sh && x.pad && Math.abs((k ? 0 : 100) - x.pad[0][0]) * 1.05 > 20; }); };
    if (motorW) [0, 1].forEach(function(k){
      var mijn = schM.filter(function(x){ return x.k === k; }), n = esc(nm[k]), m = esc(nm[1 - k]);
      var shG = mijn.filter(function(x){ return x.sh && x.s === 'goal'; }).length, ver = verVan(k, mijn), laat = mijn.filter(function(x){ return x.m > 60; });
      if (shG) uit.push(n + ' scoorde ' + (shG === 1 ? 'een keer' : shG + ' keer') + ' uit een spelhervatting (hoekschop, vrije trap of strafschop).');
      if (mijn.length >= 6 && ver.length >= mijn.length * 0.6) uit.push(n + ' schoot vooral van ver: ' + ver.length + ' van de ' + mijn.length + ' schoten kwamen van buiten het strafschopgebied. ' + m + ' hield het daar dicht.');
      if (somXg(mijn) >= 1 && somXg(laat) >= somXg(mijn) * 0.6 && laat.length >= 3) uit.push(n + ' kreeg de beste kansen na een uur spelen (' + laat.length + ' van de ' + mijn.length + ' schoten).');
      var inv = (sim.momenten || []).filter(function(x){ return x.s === 'wissel' && x.k === k; }).map(function(x){ return x['in']; }), ig = mijn.filter(function(x){ return x.s === 'goal' && inv.indexOf(x.naam) >= 0; });
      if (ig.length) uit.push('Invaller ' + esc(ig[0].naam) + ' scoorde voor ' + n + '.');
    });
    var extra = [0, 1].map(function(k){ var f = C.tegenFactor(tk[k], tk[1 - k]); return heeftTk && !motorW && f !== 1 ? sim.schoten[k] * (1 - schotKans(1) / schotKans(f)) : 0; });
    /* sinds motorversie 8 tellen deze regels ook in de motor: dan zonder procenten, want die zijn van de oude berekening */
    var m8 = motorW && (sim.motor.v || 4) >= 8, staart = function(f, tekst){ return m8 ? (f > 1 ? ' Dat gaf grotere kansen.' : ' Dat gaf kleinere kansen.') : tekst; };
    if (heeftTk && (!motorW || m8)) [0, 1].forEach(function(k){
      var a = tk[k], d = tk[1 - k], n = esc(nm[k]), m = esc(nm[1 - k]);
      if (d.linie === 'hoog' && (a.via === 'lang' || a.via === 'vleugels')) uit.push(n + ' speelde ' + (a.via === 'lang' ? 'lange ballen' : 'via de vleugels') + ' achter de hoge linie van ' + m + '.' + staart(1.12, ' Dat werkte: ' + procent(1.12) + ' kans op een schot per aanval.'));
      if (d.linie === 'diep' && a.via === 'midden') uit.push(n + ' zocht het door het midden, maar ' + m + ' stond diep en dicht' + (m8 ? '.' : '') + staart(0.92, ': ' + procent(0.92) + ' kans op een schot per aanval.'));
      if (a.stijl === 'verdedigend' && d.druk === 'hoog') uit.push(n + ' liet ' + m + ' komen en counterde op hun hoge druk' + (m8 ? '.' : '') + staart(1.1, ': ' + procent(1.1) + ' kans op een schot per aanval.'));
      if (d.breedte === 'smal' && a.via === 'vleugels') uit.push(m + ' speelde smal, dus de vleugels van ' + n + ' lagen open' + (m8 ? '.' : '') + staart(1.08, ': ' + procent(1.08) + ' kans op een schot per aanval.'));
      if (d.breedte === 'breed' && a.via === 'midden') uit.push(m + ' speelde breed, dus het midden lag open voor ' + n + (m8 ? '.' : '') + staart(1.06, ': ' + procent(1.06) + ' kans op een schot per aanval.'));
      if (m8 && a.tempo === 'rustig' && d.druk === 'hoog') uit.push(n + ' speelde rustig onder de hoge druk van ' + m + ' uit. Dat gaf grotere kansen.');
      if (motorW && sim.motor.v >= 11 && a.tempo === 'rustig' && d.linie === 'diep') uit.push(n + ' speelde geduldig rond tegen de diepe linie van ' + m + '. Dat gaf grotere kansen.');
    });
    sim.momenten.forEach(function(x){
      if (x.s === 'rood') uit.push(esc(x.naam) + ' (' + esc(nm[x.k]) + ') kreeg in minuut ' + x.m + ' rood; daarna speelde ' + esc(nm[x.k]) + ' met tien.');
      /* de slotfase (x.slot) is er bijna elke wedstrijd: die hoeft niet in de uitleg */
      if (x.s === 'tactiek' && !x.slot) uit.push('Minuut ' + x.m + ': ' + esc(x.tekst));
    });
    /* moe: meer dan bij een gewone druk en een gewoon tempo */
    if (sim.moeKost) [0, 1].forEach(function(k){ if (sim.moeKost[k] >= R.moe.midden + 4) uit.push(esc(nm[k]) + ' liep zich leeg (hoge druk of een snel tempo): de spelers zijn na deze wedstrijd extra moe.'); });
    if (!uit.length) uit.push('Een gelijkopgaande wedstrijd: geen van beide ploegen had echt een voordeel.');
    var mk = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1, netto = mk < 0 ? 0 : extra[mk] - extra[1 - mk];
    var half = Math.round(Math.abs(netto) * 2) / 2, schotTekst = half === 0.5 ? 'een half schot' : String(half).replace('.', ',') + (half === 1 ? ' schot' : ' schoten');
    var jouw = mk < 0 || !heeftTk ? '' : '<p class="cb-tipregel" style="margin:6px 0 0">' + (half >= 0.5 ? 'Jouw tactiek tegen die van ' + esc(nm[1 - mk]) + ' leverde je ongeveer <b>' + schotTekst + ' ' + (netto > 0 ? 'meer' : 'minder') + '</b> op dan hen.' : !extra[0] && !extra[1] ? 'Jouw tactiek en die van ' + esc(nm[1 - mk]) + ' werkten niet speciaal tegen elkaar: niemand had daar voordeel van.' : 'Jouw tactiek en die van ' + esc(nm[1 - mk]) + ' hieven elkaar ongeveer op.') + ' Kijk bij je opstelling wat sterk en zwak is tegen hun spel.</p>';
    if (motorW && mk >= 0){
      var ik = schM.filter(function(x){ return x.k === mk; }), zij = schM.filter(function(x){ return x.k !== mk; }), kom2 = function(v){ return v.toFixed(1).replace('.', ','); }, grootN = function(l){ return l.filter(function(x){ return x.groot; }).length; };
      var regel = function(l, k){ return l.length + (l.length === 1 ? ' schot' : ' schoten') + ', ' + grootN(l) + (grootN(l) === 1 ? ' grote kans' : ' grote kansen') + ', ' + verVan(k, l).length + ' van ver'; };
      var bewaard = sim.v >= 2 && sim.xg;   /* (v808) hetzelfde getal als op het eindbord en bij Cijfers */
      jouw = '<p class="cb-tipregel" style="margin:6px 0 0">Jij: <b>' + regel(ik, mk) + '</b> (' + kom2(bewaard ? bewaard[mk] : somXg(ik)) + ' verwachte goals). ' + esc(nm[1 - mk]) + ': <b>' + regel(zij, 1 - mk) + '</b> (' + kom2(bewaard ? bewaard[1 - mk] : somXg(zij)) + '). Kijk op de schotenkaart waar ze vandaan kwamen: daar zie je wat je tactiek deed.</p>';
    }
    return '<div class="cb-kaart cb-waarom"><h3>Waarom deze uitslag?</h3>' + (kern ? '<p class="cb-tipregel cb-kern"><b>' + kern + '</b><small>Verwachte goals: zoveel goals maak je gemiddeld met deze kansen.</small></p>' : '') + '<ul>' + uit.slice(0, kern ? 6 : 5).map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>' + jouw +
      (heeftTk ? '' : '<p class="cb-klein" style="margin:0">Van deze wedstrijd is de tactiek niet bewaard.</p>') + '</div>';
  }
  /* de schotenkaart: waar elke ploeg vandaan schoot, en hoe het afliep. Een ploeg speelt naar rechts (thuis) of links (uit) */
  function schotenKaart(w, ring){
    var sim = w.sim, nm = [w.thuis.naam, w.uit.naam], sch = (sim.momenten || []).filter(function(x){ return x.pad && x.pad.length >= 2 && (x.s === 'goal' || x.s === 'redding' || x.s === 'naast'); });
    if (!sch.length) return '';
    var X = function(v){ return (2 + v * 1.01).toFixed(1); }, Y = function(v){ return (2 + v * 0.64).toFixed(1); };
    var lijnen = '<g fill="none" stroke="#EEF2FF" stroke-width=".45" opacity=".5"><rect x="2" y="2" width="101" height="64"/><path d="M52.5 2V66"/><circle cx="52.5" cy="34" r="9.15"/><rect x="2" y="13.85" width="16.5" height="40.3"/><rect x="86.5" y="13.85" width="16.5" height="40.3"/><rect x="2" y="24.84" width="5.5" height="18.32"/><rect x="97.5" y="24.84" width="5.5" height="18.32"/></g>';
    var tel = [{ s: 0, d: 0, g: 0 }, { s: 0, d: 0, g: 0 }];
    var punten = sch.map(function(x){
      var van = x.pad[x.pad.length - 2], naar = x.pad[x.pad.length - 1], k = x.k, kl = ring[k], t = tel[k];
      t.s++; if (x.s !== 'naast') t.d++; if (x.s === 'goal') t.g++;
      var titel = x.m + "' " + x.naam + ' (' + nm[k] + '): ' + (x.s === 'goal' ? 'goal' : x.s === 'redding' ? 'gered' : 'naast') + (x.sh === 'pen' ? ', strafschop' : x.sh === 'hoek' ? ', uit een hoekschop' : x.sh === 'vrij' ? ', uit een vrije trap' : '');
      var lijn = '<path d="M' + X(van[0]) + ' ' + Y(van[1]) + 'L' + X(naar[0]) + ' ' + Y(naar[1]) + '" stroke="' + kl + '" stroke-width="' + (x.s === 'goal' ? '.7' : '.35') + '" opacity="' + (x.s === 'goal' ? '.9' : '.45') + '"' + (x.s === 'naast' ? ' stroke-dasharray="1 1"' : '') + '/>';
      var stip = x.s === 'goal' ? '<circle cx="' + X(van[0]) + '" cy="' + Y(van[1]) + '" r="2.3" fill="' + kl + '" stroke="#14224C" stroke-width=".5"/>'
        : x.s === 'redding' ? '<circle cx="' + X(van[0]) + '" cy="' + Y(van[1]) + '" r="1.7" fill="#14224C" stroke="' + kl + '" stroke-width=".7"/>'
        : '<path d="M' + (+X(van[0]) - 1.2) + ' ' + (+Y(van[1]) - 1.2) + 'l2.4 2.4m0 -2.4l-2.4 2.4" stroke="' + kl + '" stroke-width=".6"/>';
      return '<g><title>' + esc(titel) + '</title>' + lijn + stip + '</g>';
    }).join('');
    return '<div class="cb-kaart cb-schoten"><h3>Schotenkaart</h3><p class="cb-klein" style="margin:0 0 8px">Elk schot op de plek waar het genomen werd. ' + esc(nm[0]) + ' speelt naar rechts, ' + esc(nm[1]) + ' naar links.</p>' +
      '<svg viewBox="0 0 105 68" role="img" aria-label="Schotenkaart: ' + esc(nm[0]) + ' ' + tel[0].s + ' schoten, ' + esc(nm[1]) + ' ' + tel[1].s + ' schoten"><rect width="105" height="68" rx="2" fill="#14224C"/>' + lijnen + punten + '</svg>' +
      '<ul class="cb-schotlegenda"><li><i class="goal"></i>goal</li><li><i class="gered"></i>gered</li><li><i class="naast">&times;</i>naast</li></ul>' +
      '<div class="cb-schottel">' + [0, 1].map(function(k){ return '<p><i style="background:' + ring[k] + '"></i><b>' + esc(nm[k]) + '</b> ' + tel[k].s + (tel[k].s === 1 ? ' schot' : ' schoten') + ', ' + tel[k].d + ' op doel, ' + tel[k].g + (tel[k].g === 1 ? ' goal' : ' goals') + (tel[k].d ? ' (' + Math.round(tel[k].g / tel[k].d * 100) + '% van de schoten op doel erin)' : '') + '</p>'; }).join('') + '</div></div>';
  }
  function verschilKleur(a, b){ var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.abs((x >> 16) - (y >> 16)) + Math.abs(((x >> 8) & 255) - ((y >> 8) & 255)) + Math.abs((x & 255) - (y & 255)); }
  /* drie letters voor de scorebalk in de herhaling: FC Voorbeeld wordt VOO */
  function afkClub(n){ var s = String(n || '').replace(/^(FC|SC|SV|VV)\s+/i, '').replace(/[^A-Za-z0-9\u00C0-\u024F]/g, ''); return (s || String(n || '?')).slice(0, 3).toUpperCase(); }
  /* twee clubs met dezelfde drie letters: dan de eerste twee en de laatste */
  function afkPaar(a, b){ var x = afkClub(a), y = afkClub(b); if (x !== y) return [x, y]; var kort = function(n){ var s = String(n || '').replace(/[^A-Za-z0-9À-ɏ]/g, ''); return (s.slice(0, 2) + s.slice(-1)).toUpperCase(); }; return [kort(a), kort(b)]; }
  /* (2.3) een finale van de Klassenbeker, de Kerstbeker of de Supercup: na de wedstrijd de huldiging. De Lentebeker heeft zijn eigen show */
  function isFinale(w){ return !!w.beker && !w.lente && !w.vriend && !w.playoff && (w.supercup || w.rondeNaam === 'finale') && kan('2.3'); }
  function naFinale(w, meteen){ if (isFinale(w)) later(function(L){ if (wed === w && L.naFinale) L.naFinale(w, meteen, function(){ return wed === w; }); }); }
  function toonWedstrijd(){
    var w = wed, sim = w.sim, ploeg = [w.thuis, w.uit];
    /* de ring van een ploeg: zijn eerste kleur, tenzij die wegvalt op het blauwe veld of op de kleur van de thuisploeg */
    function zichtbaar(k){ return ['#204ECF', '#14224C', '#1A1C24', '#163A9E'].every(function(x){ return verschilKleur(k, x) >= 170; }) && verschilKleur(k, '#F2D649') >= 90; }
    /* de uitploeg: eerst zijn eigen kleur, botst die met de thuisploeg dan het uittenue, anders een vaste kleur die wel afsteekt */
    function ringVan(c, niet){ var kies = (niet ? [c.uitK1, c.uitK2, c.k1, c.k2] : [c.k1, c.k2]).concat(['#FBF6F1', '#F26749', '#EA9836', '#83A5F2']).filter(function(k){ return k && /^#[0-9a-fA-F]{6}$/.test(k) && zichtbaar(k); }); if (!niet) return kies[0] || '#FBF6F1'; var goed = kies.filter(function(k){ return verschilKleur(k, niet) >= 200; }); return goed[0] || kies.sort(function(p, q){ return verschilKleur(q, niet) - verschilKleur(p, niet); })[0]; }
    var r0 = ringVan(w.thuis), ring = [r0, ringVan(w.uit, r0)];
    var afk2 = afkPaar(w.thuis.naam, w.uit.naam);
    var bron = liga && liga.laatste && liga.laatste.dag === w.dag && liga.laatste.div === w.div ? liga.laatste : kijkData[w.div] && kijkData[w.div].laatste && kijkData[w.div].laatste.dag === w.dag ? kijkData[w.div].laatste : null;
    var andere = bron ? bron.wedstrijden : [];
    var eerder = (club.nieuws || []).filter(function(x){ return x.s === 'wedstrijd' || x.s === 'oefen' || x.s === 'vrij' || (x.s === 'beker' && !x.walk); });
    var deze = !wedKeuze ? '' : wedKeuze.oefen ? (wedKeuze.sl ? 'oefen:' + wedKeuze.sl : club.oefen && club.oefen.sleutel ? 'oefen:' + club.oefen.sleutel : '') : wedSleutel(wedKeuze), verstop = !!deze && (eerder.some(function(x){ return wedSleutel(x) === deze && ongezien(x); }) || !!wedKeuze.terug && !!GEZIEN && GEZIEN.indexOf(deze) < 0 && nu() - (w.gespeeld || 0) < 5 * 864e5);
    /* op het digibord: een verse wedstrijd en Alle wedstrijden verklappen de uitslag niet */
    if (bordModus && (bordVers || bordConf)) verstop = true;
    if (bordModus && bordVol) window.CBVOLAAN = true;
    var volKnop = '<button type="button" class="cb-knop cb-rand cb-smal cb-volknop' + (staand() ? ' cb-volhoek' : '') + '" id="cbVol" aria-pressed="false">Volledig scherm</button>';
    $('cb-wedstrijd').innerHTML = '<div class="cb-wed"><section class="cb-kaart">' +
      '<div class="cb-rij"><h2>' + (w.oefen ? 'Oefenwedstrijd' : w.beker ? (w.supercup ? 'Supercup' : (w.lente ? (w.lente === 'z' ? 'Zilveren Lentebeker, ' : 'Lentebeker, ') : w.kerst ? 'Kerstbeker, ' : 'Klassenbeker, ') + esc(w.rondeNaam)) : w.vrij ? vrijTekst(w.ronde) : 'Speelronde ' + w.ronde) + ' · ' + esc(w.thuis.naam) + ' tegen ' + esc(w.uit.naam) + '</h2><span class="cb-klein">gespeeld ' + tijdTekst(w.gespeeld) + '</span></div>' +
      (function(){
        var mk = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1;
        return '<div class="cb-wiewie">' + [0, 1].map(function(k){ return '<span class="cb-ww' + (mk < 0 ? '' : k === mk ? ' eigen' : ' ander') + '"><i style="--ring:' + ring[k] + '"></i>' + logo(ploeg[k], 26) + '<span class="cb-ww-t"><b>' + (k === mk ? 'Jouw spelers: ' : '') + esc(ploeg[k].naam) + '</b><small id="cbTk' + k + '"></small></span></span>'; }).join('') + '</div>';
      })() +
      '<div class="cb-tv" id="cbTv"><div class="cb-lens' + (staand() ? ' staand' : '') + '" id="cbLens"><div class="cb-stadion cb-3dst niv' + stadionNiv(w) + (staand() ? ' staand' : '') + '" id="cbStadion" style="--t1:' + w.thuis.k1 + ';--t2:' + (w.thuis.k2 || '#FBF6F1') + ';--rij:max(' + (22 + 5 * stadionNiv(w)) + 'px,' + ((22 + 5 * stadionNiv(w)) / 7.9).toFixed(2) + 'cqw)">' +
        '<canvas class="cb-doek" id="cbDoek" aria-hidden="true"></canvas>' +
        '<span class="cb-stadionnaam">' + esc(w.thuis.stadionNaam || 'Stadion van ' + w.thuis.naam) + '</span>' +
      '<i class="cb-mast lb"></i><i class="cb-mast rb"></i><i class="cb-mast lo"></i><i class="cb-mast ro"></i>' +
      '<div class="cb-veldvak cb-3d' + (staand() ? ' staand' : '') + '" id="cbWedVeld" style="transform:rotateX(' + kantelNu() + 'deg)"><div class="cb-wand n"></div><div class="cb-wand z"></div><div class="cb-wand w"></div><div class="cb-wand o"></div>' + veldLijnen(staand()) + '<svg class="cb-passlijn" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g id="cbLinG"></g><line id="cbPassL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/><line id="cbBuitenL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/><line id="cbSchotL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/></svg>' +
        /* de doelen in 3D: palen en lat, een dak, een achterkant en twee zijkanten van net */
        [staand() ? 'o' : 'l', staand() ? 'b' : 'r'].map(function(k){ return '<div class="cb-doel3d ' + k + '" aria-hidden="true"><i class="dak"></i><i class="achter"></i><i class="zij a"></i><i class="zij b"></i><i class="voor"></i></div>'; }).join('') + '<div id="cbMannen"></div>' +
        '<i class="cb-spoor" id="cbSpoor0"></i><i class="cb-spoor" id="cbSpoor1"></i><i class="cb-spoor" id="cbSpoor2"></i><i class="cb-spoor" id="cbSpoor3"></i>' +
        '<i class="cb-balschaduw" id="cbBalSchaduw"></i><i class="cb-bal" id="cbBal"></i><span class="cb-naamkaart" id="cbNaamkaart" hidden></span><i class="cb-net" id="cbNet"></i><i class="cb-vlag" id="cbVlag" hidden><b></b></i><i class="cb-pof" id="cbPof"></i><div id="cbVonken"></div></div></div><span class="cb-herhaal" id="cbHerhaal" hidden>Herhaling</span><div class="cb-wisselbord" id="cbWbord" hidden></div><div class="cb-pensbord" id="cbPensBord" hidden></div>' +
        '<i class="cb-letter" aria-hidden="true"></i><div class="cb-conf" id="cbConf" aria-hidden="true"></div><i class="cb-wipe" id="cbWipe" aria-hidden="true"></i>' +
        '<div class="cb-bug" aria-hidden="true"><span class="cb-bug-t"><i style="background:' + ring[0] + '"></i>' + metSterren(logo(w.thuis, 20), C.sterVan(w.thuis), 20, w.thuis.k2) + esc(afk2[0]) + '</span><b id="cbBugS">0 - 0</b><span class="cb-bug-t">' + esc(afk2[1]) + metSterren(logo(w.uit, 20), C.sterVan(w.uit), 20, w.uit.k2) + '<i style="background:' + ring[1] + '"></i></span><em id="cbBugK">0:00</em></div><div class="cb-bugm" id="cbBugM" aria-hidden="true" hidden></div>' +
        '<span class="cb-sting" id="cbSting" hidden></span><div class="cb-tvstats" id="cbTvStats" hidden></div><p class="cb-comm" id="cbComm" hidden></p>' +
        '<p class="cb-roep" id="cbRoep" hidden></p>' + (staand() ? volKnop : '') +
        (bordModus && !bordVol && !bordConf && !document.fullscreenElement ? '<div class="cb-bordstart" id="cbBordStart"><button type="button" class="cb-knop cb-koraal cb-groot" id="cbBordStartVol">Speel af op volledig scherm</button><button type="button" class="cb-knop cb-rand cb-smal" id="cbBordStartNiet">Nee, hier kijken</button></div>' : '') + '</div>' +
      '<div class="cb-bediening"><button type="button" class="cb-knop cb-rand cb-smal" id="cbPauze">Pauze</button>' +
      '<button type="button" class="cb-knop cb-rand cb-smal cb-geluidknop" id="cbGeluid" aria-pressed="false">Geluid uit</button>' +
      '<label class="cb-schuif"><span class="sronly">Waar in de wedstrijd</span><input type="range" min="0" max="1000" value="0" id="cbSchuif"><span id="cbStreepjes"></span></label>' +
      '<button type="button" class="cb-knop cb-rand cb-smal" id="cbSamen" aria-pressed="false">Samenvatting</button>' +
      '<details class="cb-wmenu" id="cbMeer"><summary class="cb-knop cb-rand cb-smal">Meer<i aria-hidden="true"></i></summary><div class="cb-wmenulijst">' +
        '<div class="cb-seg cb-snelseg" id="cbSnel" role="group" aria-label="Snelheid"><span aria-hidden="true">Snelheid</span><button type="button" data-snel="0.5" aria-pressed="false">0,5×</button><button type="button" data-snel="1" aria-pressed="true">1×</button><button type="button" data-snel="2" aria-pressed="false">2×</button></div>' +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbKansen" aria-pressed="false">Alleen de kansen</button>' +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLinies" aria-pressed="false" title="Lijnen tussen de verdediging, het middenveld en de aanval">Linies tonen</button>' +
        (kan3d() ? '<button type="button" class="cb-knop cb-rand cb-smal" data-cb3d="tegen" title="' + esc(w.thuis.stadionNaam || 'Stadion van ' + w.thuis.naam) + '">' + (club && w.thuis.naam === club.naam ? 'Jouw stadion in 3D' : club && w.uit.naam === club.naam ? 'Stadion van je tegenstander' : 'Stadion van de thuisclub') + '</button>' : '') +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbEind">Naar het eindsignaal</button>' +
        '<p>Toetsen: spatie is pauze, de pijltjes spoelen, F is volledig scherm.</p></div></details>' +
      (staand() ? '' : volKnop) + '</div></div></section>' +
      '<aside class="cb-kol"><div class="cb-kaart"><h3>Verslag</h3><ol class="cb-verslag" id="cbVerslag" aria-live="polite"><li class="cb-verslagleeg"><span>Het verslag loopt mee terwijl je kijkt.</span></li></ol></div>' +
      '<div class="cb-kaart"><h3>Cijfers</h3><div id="cbCijfers"><p class="cb-klein cb-verslagleeg">De cijfers komen erbij zodra de wedstrijd begint.</p></div></div>' +
      '<div id="cbNaWed"' + (verstop ? ' hidden' : '') + '>' + (verstop ? '' : '<details class="cb-nawedmeer" id="cbNaWedMeer"><summary><b>Na de wedstrijd</b><span>waarom deze uitslag, spelers en schoten</span></summary>') + waarom(w) + '<div id="cbRapport"></div><div id="cbHeat"></div>' + schotenKaart(w, ring) + (verstop ? '' : '</details>') + (andere.length ? '<div class="cb-kaart"><h3>Uitslagen van deze ronde</h3><ul class="cb-uitslagen">' + andere.map(function(a){ return '<li><button type="button" data-kijk="' + esc(w.dag) + '|' + w.div + '|' + a.m + '"' + (!wedKeuze.oefen && a.m === wedKeuze.m ? ' aria-current="true"' : '') + '><span>' + esc(a.t) + '</span><b>' + a.s[0] + ' - ' + a.s[1] + '</b><span>' + esc(a.u) + '</span></button></li>'; }).join('') + '</ul></div>' : '') +
      (eerder.length > 1 ? '<div class="cb-kaart"><h3>Je vorige wedstrijden</h3><ul class="cb-nieuws">' + eerder.slice(0, 5).map(nieuwsRegel).join('') + '</ul></div>' : '') +
      '</div></aside></div>';
    /* de uitslag staat er meteen (ouder dan vijf dagen, of van een ander): dan heb je hem nu ook gezien, voor vorigeKeer */
    if (deze && !verstop && !bordModus) markeer(deze);
    if (!verstop) naFinale(w);
    requestAnimationFrame(function(){ tekenStadion(stadionEcht(w), w.thuis.k1, w.thuis.k2 || '#FBF6F1'); });
    var begin = function(naIntro, wacht){
    /* liet de intro de opstellingen al in 3D zien, dan slaat de herhaling zijn eigen opstellingenscherm over */
    startSpeler(w, ring, ploeg, verstop ? function(){
      if (!bordModus) markeer(deze);
      var em = $('cbNaWed'); if (em){ em.hidden = false; var lijst = em.querySelector('.cb-nieuws'); if (lijst) lijst.innerHTML = eerder.slice(0, 5).map(nieuwsRegel).join(''); }
      naFinale(w);
    } : null, { zonderOpst: !!(naIntro && naIntro.opst), wacht: !!wacht });
    /* Alle wedstrijden op het digibord: elke wedstrijd als samenvatting, en dan door naar de volgende */
    if (bordModus && bordConf && speler2){ speler2.opKlaar = confKlaar; var sk2 = $('cbSamen'); if (sk2) sk2.click(); }
    /* de gouden finale van de Lentebeker op het digibord: na het eindsignaal de huldiging */
    if (bordModus && !bordConf && bordVers && speler2 && w.lente === 'g' && w.rondeNaam === 'finale') speler2.opKlaar = function(){ setTimeout(function(){ if (wed === w && !document.querySelector('.lh')) bordHulde(); }, 7000); };
    /* (2.3) op het digibord begint de huldiging vanzelf, zeven tellen na het eindsignaal */
    if (bordModus && !bordConf && bordVers && speler2 && isFinale(w)) speler2.opKlaar = function(){ setTimeout(function(){ if (wed === w && !bordFase) naFinale(w, true); }, 7000); };
    /* vanuit de krant: meteen naar het moment van de goal */
    if (wedKeuze && wedKeuze.spring && speler2 && speler2.springM){ speler2.springM(wedKeuze.spring); delete wedKeuze.spring; }
    /* (r2) de herhaling vult de kop (tactiek) en kan het beeld laten verschuiven: daarna opnieuw in beeld */
    requestAnimationFrame(lensInBeeld);
    };
    /* een wedstrijd van je eigen club en elke wedstrijd in de Kerstbeker begint met de intro; de herhaling start als die klaar is of wordt overgeslagen */
    if (introNodig(w)){ var metKleed = function(g){ if (w.lente) metLente(function(X){ if (X) X.metIntro(w, g); else g(null); }, true); else g(null); };
      /* vlak voor het eind van de intro start de herhaling er al onder, stil en wachtend: de intro landt op dat beeld */
      var geland = false;
      metKleed(function(kl){ if (wed === w && $('cbLens')) speelIntro(w, ring, function(x){
        if (wed !== w || !$('cbLens')) return;
        if (!geland) begin(x); else if (speler2 && speler2.wacht){ speler2.wacht = false; speler2.speelt = true; }
      }, function(x){
        if (wed !== w || !$('cbLens') || staand() || geland) return null;
        geland = true; begin(x, true); return landMeting;
      }, kl); });
    } else begin();
  }
  /* De herhaling (clubbaas-speler.js) en de intro (clubbaas-intro.js) laden pas na het eerste beeld, of meteen als je
     een wedstrijd opent: samen 200 kB die het clubhuis niet nodig heeft. */
  /* (2.2) de uitleg bij een uitslag, de fitheid vooruit en de eregalerij staan in een eigen bestand; laadt pas als de update open is */
  var uitlegWacht = null;
  /* stond de wedstrijd er al voordat dit bestand binnen was, dan nu alsnog de nieuwe uitleg in het paneel */
  function uitlegBij(){ var p = $('cbNaWed') && $('cbNaWed').querySelector('.cb-waarom'); if (scherm !== 'wedstrijd' || !wed || !p) return; var h = waarom(wed); if (h) p.outerHTML = h; }
  function metUitleg(f){
    if (!bijKlaar(['avatar'])) return metBij(['avatar'], function(){ metUitleg(f); });   /* (snel, stap 5) */
    if (window.CBUITLEG) return f(); if (uitlegWacht){ uitlegWacht.push(f); return; }
    uitlegWacht = [f]; var el = document.createElement('script'); el.src = 'clubbaas-uitleg.js';
    el.onload = function(){ var w = uitlegWacht; uitlegWacht = null; w.forEach(function(g){ g(); }); uitlegBij(); };
    el.onerror = function(){ uitlegWacht = null; el.remove(); }; document.head.appendChild(el);
  }
  /* (2.0) niet meer bij elk bezoek: alleen als er een wedstrijd te bekijken is, of zodra je naar Competitie wijst */
  ['pointerover', 'focusin'].forEach(function(n){ document.addEventListener(n, function(e){ if (club && !SP && !spelerWacht && e.target.closest && e.target.closest('#cbTabs [data-g="competitie"], #cbSub [data-s="wedstrijd"], [data-kijk]')) metSpeler(function(){}); }, { passive: true }); });
  var SP = null, tekenStadion = null, startSpeler = null, kantelNu = null, spelerWacht = null;
  function metSpeler(f){
    if (SP) return f();
    if (!bijKlaar(['avatar', 'geluid'])) return metBij(['avatar', 'geluid'], function(){ metSpeler(f); });   /* (snel, stap 5) */
    if (spelerWacht){ spelerWacht.push(f); return; }
    spelerWacht = [f];
    var n = 0, mis = false;
    /* (v740) de voetbalmotor laadt altijd mee: een wedstrijd die de server met de motor speelde (sim.motor) rekent de herhaling ermee na.
       De proefstanden blijven achter ?motor=1 of ?motor=vrij in het adres, of cb-motor in localStorage */
    var bronnen = ['clubbaas-speler.js', 'clubbaas-intro.js', 'clubbaas-motor.js'], motorAan = false;
    var motorVrij = false;
    try { motorVrij = /[?&]motor=vrij/.test(location.search) || localStorage.getItem('cb-motor') === 'vrij'; motorAan = motorVrij || /[?&]motor=1/.test(location.search) || localStorage.getItem('cb-motor') === '1'; } catch (e){}
    /* motor=vrij: de motor speelt de wedstrijd zelf. Alleen om te bekijken: de uitslag in beeld is niet de echte. */
    if (motorAan){ window.CBMOTOR_AAN = true; window.CBMOTOR_VRIJ = motorVrij; }
    bronnen.forEach(function(u){
      var el = document.createElement('script'); el.src = u;
      el.onload = function(){
        if (++n < bronnen.length || mis) return;
        SP = window.CBSPELER({ club: function(){ return club; }, zet: function(st){ speler2 = st; }, huidig: function(){ return speler2; } });
        tekenStadion = SP.tekenStadion; startSpeler = SP.startSpeler; kantelNu = SP.kantelNu;
        var w = spelerWacht; spelerWacht = null; w.forEach(function(g){ g(); });
      };
      el.onerror = function(){ if (u === 'clubbaas-motor.js') return el.onload(); /* zonder motor speelt de gewone herhaling */ if (mis) return; mis = true; spelerWacht = null; if (el.parentNode) el.parentNode.removeChild(el); if (window.VANGNET) VANGNET.meld('laden mislukt: ' + u); };
      document.head.appendChild(el);
    });
  }
  /* ---------- stand ---------- */
  /* meekijken bij een andere divisie: alleen als toeschouwer (stand, uitslagen en krant) */
  var kijkDiv = 0, kijkData = {};
  function ligaNu(){ return kijkDiv && liga && kijkDiv !== liga.div && kijkData[kijkDiv] ? kijkData[kijkDiv] : (liga || {}); }
  /* het menu open en dicht: klik op de knop, klik ernaast of Escape */
  function divMenuDicht(behalve){
    Array.prototype.forEach.call(document.querySelectorAll('.cb-divmenu'), function(m){
      if (m === behalve) return;
      var l = m.querySelector('.cb-divlijst'), b = m.querySelector('[data-divopen]');
      if (l && !l.hidden){ l.hidden = true; b.setAttribute('aria-expanded', 'false'); }
    });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-divopen]'), m = e.target.closest('.cb-divmenu');
    if (b){
      var bm = b.closest('.cb-divmenu') || b.parentNode, l = bm.querySelector('.cb-divlijst'), open = l.hidden;
      divMenuDicht(bm); l.hidden = !open; b.setAttribute('aria-expanded', String(open));
      /* alleen met het toetsenbord meteen naar de lijst; met de muis geen focusrand */
      if (open && e.detail === 0){ var huidig = l.querySelector('[aria-selected="true"]') || l.querySelector('.cb-divopt'); if (huidig) huidig.focus(); }
      return;
    }
    if (!m) divMenuDicht(null);
  });
  document.addEventListener('keydown', function(e){
    var m = e.target.closest && e.target.closest('.cb-divmenu'); if (!m) return;
    var l = m.querySelector('.cb-divlijst'); if (!l || l.hidden) return;
    var opts = Array.prototype.slice.call(l.querySelectorAll('.cb-divopt')), i = opts.indexOf(document.activeElement);
    if (e.key === 'Escape'){ e.preventDefault(); divMenuDicht(null); m.querySelector('[data-divopen]').focus(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight'){ e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)].focus(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft'){ e.preventDefault(); opts[Math.max(0, i - 1)].focus(); }
  });
  function kijkNaar(d){
    var terug = scherm;
    if (!liga || d === liga.div){ kijkDiv = 0; naar(terug, 'stil'); return; }
    api('/kijk?div=' + d).then(function(j){
      if (!j || !j.kijk){ melding((j && j.fout) || 'Dat lukte niet.'); naar(terug, 'stil'); return; }
      kijkData[d] = j; kijkDiv = d; lenteSter(); naar(terug, 'stil');
    });
  }
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-kijkdiv]'); if (b) kijkNaar(+b.getAttribute('data-kijkdiv')); });
  var standTab = ls('cb-standtab') || 'stand';
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-standtab]'); if (!b) return; standTab = b.getAttribute('data-standtab'); ls('cb-standtab', standTab); tekenStand(); veegRand(); var n = document.querySelector('[data-standtab="' + standTab + '"]'); if (n) n.focus(); });

  function rustig(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  /* (v748) de leesvraag: na het antwoord tekent de krant zich opnieuw. Een fout antwoord geeft een tweede kans;
     leesUitslag onthoudt voor deze sessie welk antwoord het goede was */
  var leesUitslag = null;
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-lees]'); if (!b) return;
    var vak = b.closest('.kr-lees'), id = vak.getAttribute('data-art'), k = +b.getAttribute('data-lees');
    vak.querySelectorAll('[data-lees]').forEach(function(x){ x.disabled = true; });
    api('/leesvraag', { art: id, keuze: k }).then(function(j){
      if (j.fout){ melding(j.fout); tekenKrant(); return; }
      if (j.club){ club = j.club; tekenBalk(); }
      leesUitslag = j.opnieuw ? null : { id: id, goed: !!j.goed, juist: j.juist || '', keuze: k, munten: j.munten || 0 };
      tekenKrant();
      var n = document.querySelector('.kr-lees[data-art="' + CSS.escape(id) + '"] [role="status"]');
      if (n){ n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); var doel = j.opnieuw ? document.querySelector('.kr-hint') || n : n; doel.scrollIntoView({ block: 'center', behavior: rustig() ? 'auto' : 'smooth' }); }
    });
  });
  /* grotere letters in het leesscherm van de krant */
  document.addEventListener('click', function(e){
    if (!e.target.closest('[data-krantgroot]')) return;
    ls('cb-krant-groot', ls('cb-krant-groot') === '1' ? '0' : '1'); tekenKrant();
    var n = document.querySelector('[data-krantgroot]'); if (n) n.focus({ preventScroll: true });
  });
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-stem]'); if (!b) return;
    b.closest('.kr-poll').querySelectorAll('[data-stem]').forEach(function(x){ x.disabled = true; });
    api('/stem', { keuze: +b.getAttribute('data-stem') }).then(function(j){
      if (j.fout){ melding(j.fout); return; }
      if (liga && j.poll) liga.poll = j.poll;
      if (scherm === 'krant') tekenKrant();
    });
  });
  /* in de kolommen staat een artikel eerst ingeklapt: kop, uitslag en intro, met "Lees verder" */
  var krantOpen = {}, krantAlles = false, krantVorig = null;
  /* ---------- moeilijke woorden: tik erop voor de uitleg ---------- */
  var WOORDEN = {
    'degradeert': 'Gaat naar een lagere divisie, omdat de club onderaan eindigde.', 'degradatie': 'Naar een lagere divisie gaan, omdat je onderaan eindigde.', 'degraderen': 'Naar een lagere divisie gaan, omdat je onderaan eindigde.',
    'promoveert': 'Gaat naar een hogere divisie, omdat de club bovenaan eindigde.', 'promotie': 'Naar een hogere divisie gaan, omdat je bovenaan eindigde.', 'promoveren': 'Naar een hogere divisie gaan.',
    'doelsaldo': 'Je doelpunten voor min je doelpunten tegen. 20 voor en 15 tegen geeft doelsaldo +5.', 'strafschop': 'Een vrije schop vanaf elf meter, alleen tegen de keeper. Ook wel penalty.', 'strafschoppen': 'Om de beurt vanaf elf meter op doel schieten, om een winnaar te kiezen.',
    'hattrick': 'Drie doelpunten van dezelfde speler in één wedstrijd.', 'balbezit': 'Hoe lang een ploeg de bal had, in procenten van de wedstrijd.', 'koploper': 'De club die bovenaan de stand staat.',
    'ongepasseerd': 'De keeper kreeg geen enkel doelpunt tegen.', 'achterstand': 'Je staat achter: de andere ploeg heeft meer doelpunten.', 'voorsprong': 'Je staat voor: je hebt meer doelpunten dan de andere ploeg.',
    'toeschouwers': 'Mensen die naar de wedstrijd komen kijken.', 'tribune': 'De rijen met stoelen rond het veld, waar het publiek zit.', 'competitie': 'Alle wedstrijden van een seizoen, met een stand.',
    'divisie': 'Een groep clubs die tegen elkaar speelt. Er zijn hogere en lagere divisies.', 'geschorst': 'Mag een of meer wedstrijden niet meedoen, als straf na kaarten.', 'blessure': 'Een lichamelijk letsel, waardoor een speler even niet kan spelen.',
    'geblesseerd': 'Heeft een letsel en kan even niet spelen.', 'scheidsrechter': 'De leider van de wedstrijd, die fluit en kaarten geeft.', 'transfermarkt': 'De plek waar clubs spelers kopen en verkopen.',
    'veiling': 'Verkoop waarbij wie het meeste biedt de speler krijgt.', 'topscorer': 'De speler met de meeste doelpunten.', 'topper': 'Een belangrijke wedstrijd tussen twee clubs uit de top van de stand.',
    'vooruitblik': 'Een artikel over een wedstrijd die nog moet komen.', 'stunt': 'Een verrassende uitslag: een zwakke club wint van een sterke.', 'derby': 'Een wedstrijd tegen je aartsrivaal.',
    'aartsrivaal': 'De club waar je het allerliefst van wint.', 'ongeslagen': 'Al een paar wedstrijden niet verloren.', 'gelijkspel': 'Een wedstrijd waarin beide ploegen evenveel doelpunten maken.',
    'zege': 'Een overwinning.', 'nederlaag': 'Een verloren wedstrijd.', 'invaller': 'Een speler die tijdens de wedstrijd in het veld komt.', 'verdediger': 'Een speler die vooral doelpunten moet voorkomen.',
    'middenvelder': 'Een speler tussen de verdediging en de aanval in.', 'aanvaller': 'Een speler die vooral doelpunten moet maken.', 'counter': 'Een snelle aanval meteen nadat je de bal hebt veroverd.',
    'thuiswedstrijd': 'Een wedstrijd in je eigen stadion.', 'uitwedstrijd': 'Een wedstrijd in het stadion van de andere club.', 'seizoen': 'Een jaar competitie, van de eerste tot de laatste speelronde.',
    'speelronde': 'Een ronde waarin elke club een wedstrijd speelt.', 'play-offs': 'Extra wedstrijden na het seizoen om promotie of degradatie.', 'column': 'Een vast stukje in de krant waarin iemand zijn mening geeft.',
    'assist': 'De laatste pass voor een doelpunt.', 'favoriet': 'De club waarvan de meesten denken dat hij wint.', 'beslissende': 'Zorgt ervoor hoe het afloopt.'
  };
  function woordDicht(){ var u = $('krWoordUitleg'); if (u){ u.remove(); document.querySelectorAll('.kr-woord[aria-expanded="true"]').forEach(function(b){ b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-describedby'); }); } }
  document.addEventListener('click', function(e){
    var b = e.target.closest('.kr-woord');
    if (!b){ if (!e.target.closest('#krWoordUitleg')) woordDicht(); return; }
    var al = b.getAttribute('aria-expanded') === 'true'; woordDicht(); if (al) return;
    var u = document.createElement('div'); u.id = 'krWoordUitleg'; u.setAttribute('role', 'tooltip');
    u.innerHTML = '<b>' + esc(b.textContent) + '</b>' + esc(WOORDEN[b.getAttribute('data-woord')] || '');
    document.body.appendChild(u);
    var r = b.getBoundingClientRect(), w = u.offsetWidth, x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    u.style.left = (x + window.scrollX) + 'px'; u.style.top = (r.bottom + window.scrollY + 8) + 'px';
    b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-describedby', 'krWoordUitleg');
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') woordDicht(); });
  /* ---------- voorlezen ---------- */
  var voorleesSleutel = null, KAN_VOORLEZEN = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
  if (KAN_VOORLEZEN){ try { speechSynthesis.getVoices(); } catch (e){} }
  function stopVoorlezen(){ if (KAN_VOORLEZEN && voorleesSleutel){ voorleesSleutel = null; try { speechSynthesis.cancel(); } catch (e){} document.querySelectorAll('.kr-voorlees[aria-pressed="true"]').forEach(function(b){ b.setAttribute('aria-pressed', 'false'); b.lastChild.textContent = 'Lees voor'; }); } }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-voorlees]'); if (!b || !KAN_VOORLEZEN) return;
    var k = b.getAttribute('data-voorlees');
    if (voorleesSleutel === k){ stopVoorlezen(); return; }
    stopVoorlezen();
    /* (2.0) ook een vraag kan worden voorgelezen, met de antwoorden erbij */
    var a = k === 'vraag' && vraag ? { kop: vraag.v, tekst: (vraag.o || []).map(function(o, i){ return 'ABCD'[i] + ': ' + o; }) } : (krantLijst || []).filter(function(x){ return artSleutel(x) === k; })[0]; if (!a) return;
    var tekst = [a.kop, a.intro].concat(a.tekst || []).concat(a.cartoon ? [a.cartoon.ballon] : []).filter(Boolean).join('. ').replace(/\.\./g, '.');
    var u = new SpeechSynthesisUtterance(tekst), stemmen = speechSynthesis.getVoices().filter(function(v){ return /^nl/i.test(v.lang); });
    if (!stemmen.length){ melding('Op deze computer staat geen Nederlandse voorleesstem. Probeer het in een andere browser, zoals Edge of Chrome.'); return; }
    u.lang = 'nl-NL'; u.rate = 0.95; if (stemmen.length) u.voice = stemmen.filter(function(v){ return /nl-NL/i.test(v.lang); })[0] || stemmen[0];
    u.onend = u.onerror = function(){ if (voorleesSleutel === k) stopVoorlezen(); };
    voorleesSleutel = k; b.setAttribute('aria-pressed', 'true'); b.lastChild.textContent = 'Stop met voorlezen';
    speechSynthesis.speak(u);
  });
  /* ---------- het archief: eerdere kranten per speelronde ---------- */
  var krantArchief = {}, krantEditie = null, krantLijst = [];
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-archief]');
    if (b){
      var d = ligaNu().div || 1; b.disabled = true;
      api('/krantarchief?div=' + d).then(function(j){ if (j.krant){ krantArchief[d] = j.krant; tekenKrant(); var n = document.querySelector('.kr-archief'); if (n) n.querySelector('button').focus(); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
      return;
    }
    var ed = e.target.closest('[data-editie]');
    if (ed){ stopVoorlezen(); var v = ed.getAttribute('data-editie'); krantEditie = v === 'nu' ? null : +v; krantOpen = {}; tekenKrant(); var k = document.querySelector('.kr-krant'); if (k) k.scrollIntoView({ block: 'start', behavior: rustig() ? 'auto' : 'smooth' }); var f = document.querySelector('[data-editie][aria-pressed="true"]'); if (f) f.focus({ preventScroll: true }); }
  });
  /* (v604) rubrieken: elk soort artikel heeft een vaste plek, zodat je het elftal, de speler en de grafiek van de week meteen vindt */
  var krantRub = 'voor';
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-rub]'); if (!b) return;
    stopVoorlezen(); krantRub = b.getAttribute('data-rub'); tekenKrant();
    var k = document.querySelector('.kr-rub'); if (k && b.classList.contains('kr-vast-tegel')) k.scrollIntoView({ block: 'start', behavior: rustig() ? 'auto' : 'smooth' });
    var f = document.querySelector('.kr-rub [aria-pressed="true"]'); if (f) f.focus({ preventScroll: true });
  });
  function artSleutel(a){ return String(a.id || (a.live ? 'live|' + a.kop : (a.t || 0) + '|' + a.kop)); }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-krantopen]');
    if (b){
      /* (v748) een artikel opent in een eigen leesscherm: een tegelijk. De knop Terug draagt dezelfde sleutel en sluit het weer */
      var k = b.getAttribute('data-krantopen'), was = !!krantOpen[k]; stopVoorlezen(); woordDicht(); krantOpen = {}; if (!was) krantOpen[k] = true; tekenKrant();
      if (!was){ var top = document.querySelector('.kr-krant'); if (top) top.scrollIntoView({ block: 'start', behavior: 'auto' }); }
      var n = was ? document.querySelector('[data-krantopen="' + CSS.escape(k) + '"]') : document.querySelector('.kr-terug'); if (n) n.focus({ preventScroll: !was });
      return;
    }
    if (e.target.closest('#cbKrantAlles')){ krantAlles = !krantAlles; tekenKrant(); }
  });
  /* het programma van het seizoen: wat gespeeld is met de uitslag (klik om terug te kijken), wat komt met dag en tijd */
  /* ---------- de bekerwedstrijden in het programma: Klassenbeker, Kerstbeker en Supercup ---------- */
  /* de komende kerstvakantie (of null) met de speeldagen en de dag van de loting */
  function kerstStraks(){
    var t = nu(), d = C.dagVan(t), v = (C.VAKANTIES || []).filter(function(x){ return x[2] === 'kerst' && d < x[1]; })[0];
    if (!v) return null;
    var dagen = C.kerstDagen(v), begin = Date.parse(v[0] + 'T12:00:00Z');
    if (begin - t > 60 * 864e5) return null;
    return { v: v, dagen: dagen, loting: C.kerstLoting(v), eind: Date.parse(v[1] + 'T12:00:00Z') - 864e5 };
  }
  /* de dag van de loting, met de tijd erbij als die niet om 0.00 is */
  function lotTekst(t){ var d = new Date(t); return dagKort(t) + (d.getHours() || d.getMinutes() ? ' om ' + d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0') : ''); }
  /* aftelklok tot de loting van de Kerstbeker; op 0 komt de loting vanzelf binnen (het kenmerk van /hier) */
  function lotKlok(ks){
    if (!ks || ks.loting <= nu()) return '';
    var d = new Date(ks.loting);
    return '<div class="cb-dichtklok"><span>De loting begint over</span><b data-eind="' + ks.loting + '">' + duur(ks.loting - nu()) + '</b><small>Loting ' + lotTekst(ks.loting) + (d.getHours() || d.getMinutes() ? ' uur' : '') + '. Wie dan een club heeft, doet mee.</small></div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-vsp]'); if (!b || !liga || !liga.voorspel) return;
    var i = +b.getAttribute('data-vsp'), k = b.getAttribute('data-k'), w = liga.voorspel.wedstrijden.filter(function(x){ return x.i === i; })[0];
    if (!w) return;
    var oud = w.k, ki = ['1', 'X', '2'];
    if (w.n){ if (oud) w.n[ki.indexOf(oud)]--; w.n[ki.indexOf(k)]++; }
    w.k = k; tekenStand();
    api('/voorspel', { i: i, k: k }).then(function(j){ if (!j.ok){ if (w.n){ w.n[ki.indexOf(k)]--; if (oud) w.n[ki.indexOf(oud)]++; } w.k = oud; melding(j.fout || 'Dat lukte niet.'); tekenStand(); } });
  });
  var programmaAlles = false;
  document.addEventListener('click', function(e){ if (e.target.closest('#cbProgAlles, #cbProgLater')){ programmaAlles = !programmaAlles; tekenStand(); } });

  /* ---------- transfers ---------- */
  var marktZoek = '', marktLijst = null, marktFilter = 'alles', veilLijst = [], marktSort = ls('cb-marktsort') || 'beter', marktBetaal = ls('cb-marktbetaal') === '1';
  document.addEventListener('change', function(e){
    if (e.target.id === 'cbMarktSort'){ marktSort = e.target.value; ls('cb-marktsort', marktSort); tekenTransfers(); }
    if (e.target.id === 'cbMarktBetaal'){ marktBetaal = e.target.checked; ls('cb-marktbetaal', marktBetaal ? '1' : '0'); tekenTransfers(); }
  });
  /* (v718) zoeken op naam of club: rijen verbergen zonder opnieuw te tekenen, zodat je door kunt typen */
  document.addEventListener('input', function(e){
    if (e.target.id !== 'cbMarktZoek') return;
    marktZoek = e.target.value; var z = marktZoek.trim().toLowerCase(), n = 0, mk = document.querySelector('#cb-transfers .cb-markt'); if (mk) mk.classList.toggle('zoekt', !!z);
    [].forEach.call(document.querySelectorAll('#cb-transfers .cb-markt .cb-mrij[data-zoek]'), function(r){ var ok = !z || r.getAttribute('data-zoek').indexOf(z) >= 0; r.hidden = !ok; if (ok) n++; });
    var leeg = $('cbMarktLeeg'), m = document.querySelector('#cb-transfers .cb-markt');
    if (!n && z && m && !leeg) m.insertAdjacentHTML('beforeend', '<p class="cb-klein" id="cbMarktLeeg">Niemand gevonden met deze naam.</p>');
    else if ((n || !z) && leeg) leeg.remove();
  });
  var kavelToch = {};
  /* snel een bedrag kiezen en zien wat je overhoudt */
  document.addEventListener('click', function(e){
    var z = e.target.closest('[data-veilzet]'); if (!z) return;
    var d = z.getAttribute('data-veilzet').split('|'), inp = $('cbBod_' + d[0]); if (!inp) return;
    inp.value = d[1]; veilBedrag(inp);
    z.parentNode.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', String(b === z)); });
  });
  document.addEventListener('input', function(e){ if (e.target.matches && e.target.matches('[data-veil]')) veilBedrag(e.target); });
  function veilBedrag(inp){
    var id = inp.getAttribute('data-veil'), b = Math.floor(+inp.value || 0), min = +inp.min, knop = document.querySelector('[data-bied="' + id + '"]'), over = $('cbOver_' + id);
    var te = b > club.munten, laag = b < min;
    if (knop){ knop.textContent = te ? 'Te weinig munten' : laag ? 'Minstens ' + munt(min) : 'Bied ' + munt(b); knop.disabled = te || laag; }
    if (over) over.textContent = te ? 'Je hebt maar ' + munt(club.munten) + ' munten.' : laag ? 'Bied minstens ' + munt(min) + ' munten.' : 'Daarna heb je nog ' + munt(club.munten - b) + ' munten.';
    inp.closest('.cb-kv-snel, .cb-kv-bied').querySelectorAll('[data-veilzet]').forEach(function(x){ x.setAttribute('aria-pressed', String(+x.getAttribute('data-veilzet').split('|')[1] === b)); });
  }
  function fitStreep(f, klein){ return '<span class="cb-fitstreep' + (klein ? ' klein' : '') + '" role="img" aria-label="fit ' + f + ' procent"><i style="width:' + Math.max(4, Math.min(100, f)) + '%;background:' + fitKleur(f) + '"></i></span>'; }
  var zeker = null;
  function verkoopPrijs(s){ return Math.round(s.waarde * R.verkoop / 10) * 10; }
  /* ---------- voorstellen aan klasgenoten: kopen of huren ---------- */
  var vsData = null, vsClub = '', vsOpen = '', vsSoort = 'koop', vsDagen = 7, vsZinBod = '', vsDiv = 0;
  function vsPad(){ return '/voorstellen' + (vsDiv ? '?div=' + vsDiv : ''); }
  /* een transfer tussen twee divisies: de prijs moet bij de waarde liggen (dezelfde som als op de server) */
  function vsKruisPrijs(sp){
    var kr = vsData && vsData.kruis; if (!kr) return null;
    var g = vsSoort === 'huur' ? kr.huur : kr.koop, b = vsVoorstel(sp);
    return [Math.max(R.vsMin, Math.ceil(b * g[0] / 10) * 10), Math.max(R.vsMin, Math.floor(b * g[1] / 10) * 10)];
  }
  function vsWaarde(kw){ return C.waarde(kw); }
  function vsVoorstel(sp){ var w = vsWaarde(sp.kw); return vsSoort === 'huur' ? Math.max(R.vsMin, Math.round(w * 0.15 * (vsDagen || 28) / 7 / 10) * 10) : w; }
  function vsHaal(){ api(vsPad()).then(function(j){ if (j && !j.fout){ vsData = j; if (liga) liga.vs = { in: (j.in || []).filter(function(x){ return x.status === 'open'; }).length, tegen: (j.uit || []).filter(function(x){ return x.status === 'tegen'; }).length }; tekenBalk(); if (scherm === 'transfers') tekenTransfers(); } }); }
  function vsKlaar(j, tekst){
    if (!j.club){ melding(j.fout || 'Dat lukte niet.'); return; }
    club = j.club; if (j.lijst && !j.lijst.fout) vsData = j.lijst; vsOpen = ''; opst = null; tekenBalk(); if (tekst) melding(tekst);
    if (vsData && liga) liga.vs = { in: (vsData.in || []).filter(function(x){ return x.status === 'open'; }).length, tegen: (vsData.uit || []).filter(function(x){ return x.status === 'tegen'; }).length };
    tekenTransfers();
    if (vsDiv && vsData && vsData.toon !== vsDiv) vsHaal();
  }
  document.addEventListener('input', function(e){ if (e.target.id === 'cbVsZin') vsZinBod = e.target.value; });
  document.addEventListener('change', function(e){ if (e.target.id === 'cbVsDiv'){ vsDiv = +e.target.value || 0; if (vsData && vsDiv === vsData.div) vsDiv = 0; vsOpen = ''; vsClub = ''; vsHaal(); return; } if (e.target.id === 'cbVsClub'){ vsClub = e.target.value; vsOpen = ''; tekenTransfers(); return; } if (e.target.id === 'cbVsDagen'){ vsDagen = +e.target.value; var c = (vsData.clubs || []).filter(function(x){ return x.id === vsClub; })[0], sp = c && c.spelers.filter(function(x){ return x.id === vsOpen; })[0], b = $('cbVsBedrag'); if (sp && b) b.value = Math.min(club.munten, vsVoorstel(sp)); } });
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-vsclub]'); if (b){ vsClub = b.getAttribute('data-vsclub'); vsOpen = ''; tekenTransfers(); return; }
    b = e.target.closest('[data-vsdiv]'); if (b){ vsDiv = +b.getAttribute('data-vsdiv') || 0; if (vsData && vsDiv === vsData.div) vsDiv = 0; vsOpen = ''; vsClub = ''; vsHaal(); return; }
    b = e.target.closest('[data-vsopen]'); if (b){ var id = b.getAttribute('data-vsopen'); vsOpen = vsOpen === id ? '' : id; tekenTransfers(); var f = document.querySelector('.cb-vsform'); if (f) f.scrollIntoView({ block: 'nearest' }); return; }
    b = e.target.closest('[data-vssoort]'); if (b){ vsSoort = b.getAttribute('data-vssoort'); tekenTransfers(); return; }
    b = e.target.closest('[data-vsstuur]'); if (b){
      var bedrag = Math.floor(+($('cbVsBedrag') || {}).value || 0);
      if (bedrag < R.vsMin){ melding('Bied minstens ' + R.vsMin + ' munten.'); return; }
      if (bedrag > club.munten){ melding('Zoveel munten heb je niet.'); return; }
      { var kc = (vsData.clubs || []).filter(function(x){ return x.id === vsClub; })[0], ksp = kc && kc.spelers.filter(function(x){ return x.id === vsOpen; })[0], kpr = ksp && vsKruisPrijs(ksp);
        if (kpr && (bedrag < kpr[0] || bedrag > kpr[1])){ melding('Tussen divisies moet de prijs eerlijk zijn: tussen ' + munt(kpr[0]) + ' en ' + munt(kpr[1]) + ' munten.'); return; } }
      b.disabled = true;
      api('/voorstel', { naar: vsClub, speler: b.getAttribute('data-vsstuur'), soort: vsSoort, dagen: vsDagen, bedrag: bedrag, zin: vsZinBod }).then(function(j){ if (j.club) vsZinBod = ''; vsKlaar(j, j.club ? 'Je voorstel is verstuurd.' : ''); });
      return;
    }
    b = e.target.closest('[data-vsant]'); if (b){
      var d = b.getAttribute('data-vsant').split('|'), body = { vs: d[0], keuze: d[1] }, zk = $('cbVsZin_' + d[0]);
      if (zk && zk.value.trim() && d[1] !== 'ja') body.zin = zk.value;
      if (d[1] === 'tegen'){ var inp = $('cbVsTegen_' + d[0]), w = Math.floor(+(inp && inp.value) || 0); if (w < R.vsMin){ melding('Vul een ander bedrag in.'); if (inp) inp.focus(); return; } body.bedrag = w; }
      b.disabled = true;
      api('/voorstel-antwoord', body).then(function(j){ vsKlaar(j, j.club ? (d[1] === 'tegen' ? 'Je tegenbod is verstuurd.' : d[1] === 'ja' ? 'Afgesproken.' : 'Gedaan.') : ''); });
    }
  });
  function naTransfer(j, tekst){
    if (j.club){ club = j.club; opst = null; marktLijst = null; tekenBalk(); if (tekst) melding(tekst); }
    else melding(j.fout || 'Dat lukte niet.');
    tekenTransfers();
  }
  $('cb-transfers').addEventListener('click', function(e){
    if (e.target.closest('[data-spkaart]')) return;
    var bi = e.target.closest('[data-bied]');
    if (bi){
      var vid = bi.getAttribute('data-bied'), inp = $('cbBod_' + vid), bedrag = Math.floor(+(inp && inp.value) || 0);
      bi.disabled = true;
      api('/bied', { veiling: vid, bedrag: bedrag }).then(function(j){
        if (j.club){ club = j.club; marktLijst = null; tekenBalk(); melding('Je bod van ' + munt(bedrag) + ' munten staat. Word je overboden, dan krijg je je munten terug.'); api('/markt').then(function(m){ marktLijst = m.spelers || []; veilLijst = m.veilingen || []; if (scherm === 'transfers') tekenTransfers(); }); }
        else { melding(j.fout || 'Dat bod lukte niet.'); marktLijst = null; }
        tekenTransfers();
      });
      return;
    }
    var f = e.target.closest('[data-mf]'), k = e.target.closest('[data-koop]'), v = e.target.closest('[data-verkoop]'), b = e.target.closest('[data-bod]');
    var st = e.target.closest('[data-volg]');
    if (f){ marktFilter = f.getAttribute('data-mf'); tekenTransfers(); var m = $('cb-transfers').querySelector('.cb-markt'); if (m && f.classList.contains('cb-nodigvak')) m.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (st){
      var sid = st.getAttribute('data-volg'), aan = st.getAttribute('aria-pressed') !== 'true' && !st.classList.contains('cb-link'), sp = (marktLijst || []).filter(function(x){ return x.id === sid; })[0] || (club.volg || []).filter(function(x){ return x.id === sid; })[0];
      if (aan && (club.volg || []).length >= R.volgMax){ melding('Je volglijst is vol: haal eerst iemand weg.'); return; }
      st.disabled = true;
      api('/volg', { speler: sp ? { id: sp.id, naam: sp.naam, pos: sp.pos, kw: sp.kw, prijs: sp.prijs } : { id: sid }, aan: aan }).then(function(j){ if (j.club){ club = j.club; melding(aan ? (sp ? sp.naam : 'Hij') + ' staat op je volglijst.' : 'Van je volglijst gehaald.'); } else melding(j.fout || 'Dat lukte niet.'); tekenTransfers(); });
      return;
    }
    if (v){
      var vid2 = v.getAttribute('data-verkoop'), vs = speler(vid2);
      /* eerst bevestigen: de eerste klik vraagt het, de tweede verkoopt */
      if (!(zeker && zeker.id === vid2 && zeker.t > nu())){ zeker = { id: vid2, t: nu() + 5000 }; tekenTransfers(); var z2 = $('cb-transfers').querySelector('[data-verkoop="' + vid2 + '"]'); if (z2) z2.focus(); setTimeout(function(){ if (zeker && zeker.id === vid2 && zeker.t <= nu() + 50){ zeker = null; if (scherm === 'transfers') tekenTransfers(); } }, 5100); return; }
      zeker = null; v.disabled = true;
      /* een gehuurde speler gaat eerder terug naar zijn club */
      if (vs && vs.huur){ api('/huur-terug', { id: vid2 }).then(function(j){ vsData = null; naTransfer(j, j.club ? vs.naam + ' is terug naar ' + vs.huur.club + '.' : ''); }); return; }
      api('/verkoop', { id: vid2 }).then(function(j){ naTransfer(j, j.club ? 'Verkocht: ' + (vs ? vs.naam + ' voor ' + munt(verkoopPrijs(vs)) + ' munten.' : '') : ''); });
      return;
    }
    var verzoek = k ? api('/koop', { id: k.getAttribute('data-koop') }) : b ? api('/bod', { ja: b.getAttribute('data-bod') === '1' }) : null;
    if (!verzoek) return;
    (k || b).disabled = true;
    verzoek.then(function(j){
      if (!j.club && k) marktLijst = null;
      naTransfer(j, j.club ? (k ? 'Gekocht! Je nieuwe speler staat in je selectie.' : b.getAttribute('data-bod') === '1' ? 'Verkocht.' : 'Bod geweigerd.') : '');
    });
  });

  /* ---------- club en tenue ----------
     Een kleedkamer: links een groot voorbeeld van het gekozen tenue (voor- of achterkant) en het logo, met
     de prijs en de knop om op te slaan; rechts tabjes per onderdeel. Kleuren zijn gratis; extra patronen,
     halzen, nummerstijlen, de aanvoerdersband, logovormen, vullingen, symbolen en de sponsor koop je een
     keer (club.bezit). Mouwen, sokken, kraag en boordjes lopen mee met de shirtkleur zolang je ze niet zelf
     anders kiest. */
  var tenue = null;
  var KITS = [['thuis', 'Thuis'], ['uit', 'Uit'], ['keeper', 'Keeper']];
  var MEELOPEN = { k1: ['mouw', 'sok'], k2: ['kraag', 'boord', 'sokband'], kraag: ['boord'] };
  /* vaste kleurencombinaties: [naam, shirt, tweede kleur, broek, sokken]; mouwen, kraag en boordjes lopen mee */
  var PRESETS = [['Koraal en wit', '#F26749', '#FBF6F1', '#FBF6F1', '#F26749'], ['Nachtblauw', '#14224C', '#FBF6F1', '#14224C', '#14224C'], ['Bordeaux en goud', '#8C2B3A', '#D4A93A', '#8C2B3A', '#8C2B3A'],
    ['Oranje en wit', '#F28A2E', '#FBF6F1', '#FBF6F1', '#F28A2E'], ['Zwart en wit', '#1A1C24', '#FBF6F1', '#1A1C24', '#1A1C24'], ['Hemelsblauw', '#83A5F2', '#FBF6F1', '#FBF6F1', '#83A5F2'],
    ['Geel en zwart', '#F2D649', '#1A1C24', '#1A1C24', '#F2D649'], ['Paars en wit', '#9B6BF2', '#FBF6F1', '#FBF6F1', '#9B6BF2'], ['Zee en ijs', '#0E6BA8', '#3CC6E8', '#0E6BA8', '#0E6BA8'],
    ['Roze en zwart', '#F27BB0', '#1A1C24', '#1A1C24', '#1A1C24'], ['Zilver', '#C9CED8', '#14224C', '#14224C', '#C9CED8'], ['Oker en nacht', '#EA9836', '#14224C', '#14224C', '#EA9836']];
  function presetKit(kit, pr){ return Object.assign({}, kit, { k1: pr[1], k2: pr[2], mouw: pr[1], kraag: pr[2], boord: pr[2], broek: pr[3], sok: pr[4], sokband: pr[2] }); }
  /* snelle keuzes naar de kleuren van bekende clubs: [naam, shirt, tweede kleur, patroon, broek, sok, mouw] in de clubkleuren zoals teamcolorcodes.com ze geeft (opgezocht 12 december 2026) */
  var WT = '#FFFFFF', ZW = '#000000';
  var PROFS = [['Ajax', WT, '#D2122E', 'middenbaan', WT, WT], ['Feyenoord', '#FF0000', WT, 'helft', ZW, ZW], ['PSV', '#F00000', WT, 'strepen', ZW, WT], ['AZ', '#DB0021', WT, 'effen', WT, '#DB0021'],
    ['Vitesse', '#FCD205', ZW, 'strepen', WT, WT], ['Heerenveen', '#004993', WT, 'strepen', WT, '#004993'], ['Nederland', '#F36C21', ZW, 'effen', WT, '#F36C21'], ['Barcelona', '#004D98', '#A50044', 'strepen', '#004D98', '#004D98'],
    ['Real Madrid', WT, '#00529F', 'effen', WT, WT], ['Juventus', WT, ZW, 'strepen', WT, WT], ['Inter', ZW, '#010E80', 'strepen', ZW, ZW], ['AC Milan', '#FB090B', ZW, 'strepen', WT, WT],
    ['Dortmund', '#FDE100', ZW, 'effen', ZW, '#FDE100'], ['PSG', '#004170', '#DA291C', 'middenbaan', '#004170', '#004170'], ['Man City', '#6CABDD', WT, 'effen', WT, '#6CABDD'], ['Chelsea', '#034694', WT, 'effen', '#034694', WT], ['Arsenal', '#EF0107', WT, 'effen', WT, '#EF0107', WT]];
  function profKit(kit, pr){ return Object.assign({}, kit, { k1: pr[1], k2: pr[2], patroon: pr[3], mouw: pr[6] || pr[1], kraag: pr[2], boord: pr[2], broek: pr[4], sok: pr[5], sokband: pr[2] }); }
  /* complete emblemen: vorm, vulling, de naam erin en een groot symbool als geheel. [naam, vorm, vulling, naam erin, symbool] */
  var EMBLEMEN = [['Leeuw', 'rond', 'effen', 'naamring', 'kopleeuw'], ['Adelaar', 'schild', 'kop', 'lint', 'arend'], ['Wolf', 'spits', 'effen', '', 'kopwolf'], ['Stier', 'rondkroon', 'effen', 'naamring', 'kopstier'],
    ['Uil', 'wapen', 'smal', 'lint', 'kopuil'], ['Hert', 'kroon', 'effen', '', 'kophert'], ['Beer', 'blok', 'rand', '', 'kopbeer'], ['Vos', 'ovaal', 'effen', 'naamring', 'kopvos'],
    ['Burcht', 'burcht', 'effen', '', 'burchttoren'], ['Zeilschip', 'rond', 'effen', 'naamring', 'zeilschip'], ['Sterren', 'schild', 'sterren', '', 'voetbal'], ['Kroon', 'rondkroon', 'ring', '', 'kroon'],
    ['Anker', 'rond', 'effen', 'naamring', 'anker'], ['Bliksem', 'blok', 'effen', 'naamring', 'bliksem'], ['Geblokt', 'wapen', 'blokken', '', 'haan'], ['Chevrons', 'spits', 'chevron', '', 'ster']];
  /* het logo zoals het eruit komt te zien: met de clubnaam en het jaar erin */
  function vormToon(x, v){ return C.vormVol(v || vormMet(x), club.naam, C.vormDelen(club.vorm).jaar || new Date().getFullYear()); }
  function vormMet(x){ return x.extra ? x.vorm + ':' + x.vul + ':' + x.extra : x.vorm + (x.vul !== 'effen' ? ':' + x.vul : ''); }
  /* het golfje van een goaltune: hoe hard hij klinkt over de tijd, uit geluid.js. Een tweede, gekleurde laag loopt mee als hij speelt. */
  var GOLVEN = {};
  function golfVan(id){ if (!window.GELUID) return null; if (!(id in GOLVEN)) GOLVEN[id] = GELUID.golf ? GELUID.golf('tune-' + id, 40) : null; return GOLVEN[id]; }
  document.addEventListener('click', function(e){
    var l = e.target.closest('[data-tuneluister]');
    if (l){
      if (!window.GELUID){ metBij(['geluid'], function(){ if (window.GELUID && l.isConnected) l.click(); }); return; }
      var li = l.closest('[data-tuneli]'); if (li && li.classList.contains('speelt')) return;
      if (!GELUID.aan()) GELUID.zetAan(true);
      GELUID.speel('tune-' + l.getAttribute('data-tuneluister'));
      if (li){ var gv = golfVan(l.getAttribute('data-tuneluister')); li.classList.add('speelt'); l.setAttribute('aria-pressed', 'true'); setTimeout(function(){ li.classList.remove('speelt'); l.removeAttribute('aria-pressed'); }, ((gv && gv.lengte) || 6) * 1000); }
      return;
    }
    var b = e.target.closest('[data-tune]'); if (!b || b.disabled) return;
    b.disabled = true;
    api('/goaltune', { id: b.getAttribute('data-tune') }).then(function(j){ if (j.club){ club = j.club; tekenBalk(); tekenClub(); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
  });
  /* alleen het voorbeeld opnieuw tekenen: tijdens het slepen in het kleurvenster mag de rest niet verspringen */
  /* twee kleuren die te veel op elkaar lijken: strepen, het logo of het rugnummer vallen dan weg */
  function kleurLet(kit){
    if (C.kleurAfstand(kit.k1, kit.k2) < 0.13) return 'Let op: je shirt en je tweede kleur lijken veel op elkaar. Strepen, banen en je logo zie je dan bijna niet.';
    if (C.kleurAfstand(kit.k1, kit.broek) < 0.05 && C.kleurAfstand(kit.k1, kit.sok) < 0.05) return 'Tip: shirt, broek en sokken hebben dezelfde kleur. Met een andere broek of andere sokken valt je tenue meer op.';
    return '';
  }
  function tenueVoorbeeld(){
    var x = tenue, kit = x.tenues[x.kit], k1 = x.tenues.thuis.k1, k2 = x.tenues.thuis.k2, lt = x.symbool === 'letters' ? x.letters : '';
    var achter = x.zijde === 'achter' || x.tab === 'rug', nr = x.kit === 'keeper' ? 1 : x.rug.nr;
    var lgNu = { logo: x.logo, k1: k1, k2: k2, vorm: vormToon(x), letters: lt };
    var groot = C.tenueSvg(kit, 210, { heel: true, achter: achter, nr: nr, logo: lgNu, sterren: (club.bekers || []).filter(function(x){ return !x.plek; }).length, sponsor: x.sponsor, rug: { naam: x.rug.naam, nr: nr }, label: (achter ? 'Achterkant' : 'Voorkant') + ' van je ' + x.kit + 'tenue' });
    var kleintjes = KITS.map(function(k){ return '<button type="button" class="cb-kit" data-kit="' + k[0] + '" aria-pressed="' + (k[0] === x.kit) + '">' + C.tenueSvg(x.tenues[k[0]], 46, { nr: k[0] === 'keeper' ? 1 : x.rug.nr, logo: lgNu }) + '<b>' + k[1] + '</b></button>'; }).join('');
    var pop = $('cb-club').querySelector('.cb-pop>svg'), kits = $('cb-club').querySelector('.cb-kits');
    if (pop) pop.outerHTML = groot;
    if (kits) kits.innerHTML = kleintjes;
    var let_ = $('cbKleurLet'); if (let_){ var lt2 = kleurLet(kit); let_.textContent = lt2; let_.hidden = !lt2; }
  }
  $('cb-club').addEventListener('toggle', function(e){ if (e.target.id === 'cbZelfKleur' && tenue) tenue.zelf = e.target.open; if (e.target.id === 'cbZelfLogo' && tenue) tenue.zelfLogo = e.target.open; }, true);
  function kleurZet(el){
    var veld = el.getAttribute('data-kleur'), w = String(el.value || '').toUpperCase(), kit = tenue && tenue.tenues[tenue.kit];
    if (!kit || !C.kleurOk(w) || kit[veld] === w) return false;
    var oud = kit[veld]; kit[veld] = w;
    (MEELOPEN[veld] || []).forEach(function(f){ if (kit[f] === oud) kit[f] = w; });
    return true;
  }
  $('cb-club').addEventListener('input', function(e){ if (e.target.matches && e.target.matches('[data-kleur]') && kleurZet(e.target)) tenueVoorbeeld(); });
  $('cb-club').addEventListener('change', function(e){
    if (!e.target.matches || !e.target.matches('[data-kleur]')) return;
    kleurZet(e.target); var veld = e.target.getAttribute('data-kleur'), boven = !!e.target.closest('.cb-eigenkleur');
    tekenClub(); var n = $('cb-club').querySelector((boven ? '.cb-eigenkleur ' : '.cb-kleurrij ') + '[data-kleur="' + veld + '"]'); if (n) n.focus({ preventScroll: true });
  });
  $('cb-club').addEventListener('click', function(e){
    var kb = e.target.closest('[data-kit]'), tk = e.target.closest('[data-tk2]'), lg = e.target.closest('[data-lg]'), tb = e.target.closest('[data-kasttab]'), zj = e.target.closest('[data-zijde]'), sel = '';
    if (kb){ tenue.kit = kb.getAttribute('data-kit'); sel = '[data-kit="' + tenue.kit + '"]'; }
    else if (tb){ tenue.tab = tb.getAttribute('data-kasttab'); if (tenue.tab !== 'rug') tenue.zijde = 'voor'; sel = '[data-kasttab="' + tenue.tab + '"]'; }
    else if (zj){ tenue.zijde = zj.getAttribute('data-zijde'); if (tenue.tab === 'rug' && tenue.zijde === 'voor') tenue.tab = 'kleuren'; sel = '[data-zijde="' + tenue.zijde + '"]'; }
    else if (e.target.closest('[data-preset]')){
      var pr = PRESETS[+e.target.closest('[data-preset]').getAttribute('data-preset')];
      tenue.tenues[tenue.kit] = presetKit(tenue.tenues[tenue.kit], pr); sel = '[data-preset="' + PRESETS.indexOf(pr) + '"]';
    }
    else if (e.target.closest('[data-prof]')){
      var pf = +e.target.closest('[data-prof]').getAttribute('data-prof');
      tenue.tenues[tenue.kit] = profKit(tenue.tenues[tenue.kit], PROFS[pf]); sel = '[data-prof="' + pf + '"]';
    }
    else if (tk){
      var kit = tenue.tenues[tenue.kit], veld = tk.getAttribute('data-tk2'), w = tk.getAttribute('data-w'), oud = kit[veld];
      kit[veld] = veld === 'band' ? !!w : w;
      /* wat dezelfde kleur had, loopt mee: zo blijven mouwen, sokken en boordjes bij het shirt passen */
      (MEELOPEN[veld] || []).forEach(function(f){ if (kit[f] === oud) kit[f] = w; });
      sel = '[data-tk2="' + veld + '"][data-w="' + w + '"]';
    }
    else if (e.target.closest('[data-embleem]')){
      var ei = +e.target.closest('[data-embleem]').getAttribute('data-embleem'), em = EMBLEMEN[ei];
      tenue.vorm = em[1]; tenue.vul = em[2]; tenue.extra = em[3]; tenue.logo = em[4]; tenue.symbool = 'symbool'; sel = '[data-embleem="' + ei + '"]';
    }
    else if (lg){
      var soort = lg.getAttribute('data-lg');
      if (soort === 'stoelen') tenue.stoelen = C.stoelenOk(lg.getAttribute('data-w'));
      else if (soort === 'vorm') tenue.vorm = lg.getAttribute('data-w');
      else if (soort === 'vul') tenue.vul = lg.getAttribute('data-w');
      else if (soort === 'extra') tenue.extra = lg.getAttribute('data-w');
      else if (soort === 'logo'){ tenue.logo = lg.getAttribute('data-w'); tenue.symbool = 'symbool'; }
      else { tenue.symbool = 'letters'; if (!tenue.letters) tenue.letters = C.lettersOk(club.naam.split(' ').map(function(d){ return d[0]; }).join('')); }
      sel = '[data-lg="' + soort + '"][data-w="' + lg.getAttribute('data-w') + '"]';
    }
    if (sel){ tekenClub(); var n = $('cb-club').querySelector(sel); if (n) n.focus({ preventScroll: true }); return; }
    if (e.target.closest('#cbClubNaamBewaar')){
      var nk = $('cbClubNaamBewaar'), nieuw = $('cbClubNaam').value.trim();
      if (nieuw === club.naam) return;
      if (!confirm('Wil je je club echt "' + nieuw + '" noemen? Daarna kun je de naam een maand niet veranderen.')) return;
      nk.disabled = true;
      api('/clubnaam', { naam: nieuw }).then(function(j){
        if (j.club){ club = j.club; tekenBalk(); tekenClub(); melding('Je club heet nu ' + club.naam + '.'); }
        else { melding(j.fout || 'Dat lukte niet.'); nk.disabled = false; }
      });
      return;
    }
    if (e.target.closest('#cbTenueBewaar')){
      var f = $('cbTenueFout'), th = tenue.tenues.thuis;
      if (th.k1 === th.k2){ f.textContent = 'Kies voor je thuisshirt twee verschillende kleuren.'; f.hidden = false; return; }
      var knop = $('cbTenueBewaar'); knop.disabled = true;
      api('/kleding', { tenues: tenue.tenues, logo: tenue.logo, vorm: vormMet(tenue), letters: tenue.symbool === 'letters' ? tenue.letters : '', stadionNaam: tenue.stadionNaam, stoelen: tenue.stoelen, sponsor: tenue.sponsor, rug: tenue.rug }).then(function(j){
        if (j.club){ if ((j.club.stoelen || '') !== (club.stoelen || '')) gebruikt('stadion:stoelen'); club = j.club; var bewaar = { kit: tenue.kit, tab: tenue.tab, zijde: tenue.zijde }; tenue = null; tekenBalk(); tekenClub('stil'); /* (2.1) is intussen het Clubatelier open, dan staat daar nu zijn kaart en is er geen concept meer */ if (tenue){ Object.assign(tenue, bewaar); tekenClub(); } melding(j.kosten ? 'Gekocht en opgeslagen.' : 'Opgeslagen.'); }
        else { f.textContent = j.fout || 'Opslaan lukte niet.'; f.hidden = false; knop.disabled = false; }
      });
    }
  });

  /* ---------- nieuwe club, inloggen ---------- */
  /* de logovormen voor een nieuwe club: alleen onderdelen die niets kosten */
  var STARTVORMEN = [['schild', 'Schild'], ['rond', 'Rond'], ['rond:effen:naamring', 'Naam in een ring'], ['schild:effen:lint', 'Naam op een lint']];
  /* Beide schermen (inloggen en een club starten) hebben dezelfde opbouw: links het toneel (een donker vlak in vaste
     merkkleuren, dus met vaste lichte tekst) en rechts de kaart met wat je moet doen. */
  function poort(toneel, kaart){ return '<div class="cb-poort"><div class="cb-toneel" id="cbToneel">' + toneel + '</div><div class="cb-kaart cb-poortkaart">' + kaart + '</div></div>'; }
  var STARTNAMEN = [['FC', 'SC', 'VV', 'SV', 'Sportclub'], ['De Valken', 'Krijtwit', 'De Kanjers', 'Bliksem', 'Noorderlicht', 'De Doorzetters', 'Stormvogels', 'De Uilen', 'Hattrick', 'De Leeuwen', 'Zevensprong', 'De Pauze', 'Volle Bak', 'De Sterren', 'Oranje Boven', 'De Wolven', 'Blauwwit', 'De Toppers']];
  function tekenNieuw(){
    var k1 = '#F26749', k2 = '#FBF6F1', lg = 'vogel', vorm = 'rond:effen:naamring', naam = '', jaar = new Date().getFullYear();
    $('cbInhoud').hidden = true; $('cbStart').hidden = false;
    function vol(v){ return C.vormVol(v, naam.trim() || 'Jouw club', jaar); }
    function stalen(id, label){
      return '<div class="cb-veld"><span>' + label + '</span><div class="cb-stalen" id="' + id + '"><input type="color" class="cb-kleurkies" aria-label="' + label + ': kies zelf een kleur" title="Kies zelf een kleur">' +
        C.KLEUREN.map(function(x){ return '<button type="button" class="cb-staal" style="background:' + x[0] + '" data-k="' + x[0] + '" aria-label="' + x[1] + '"></button>'; }).join('') + '</div></div>';
    }
    $('cbStart').innerHTML = poort(
      '<span class="cb-hand">welkom, clubbaas</span><div class="cb-toneelclub" id="cbNieuwTenue"></div><b class="cb-toneelnaam" id="cbNieuwNaam"></b><span class="cb-toneelsub">opgericht in ' + jaar + '</span>' +
      '<div class="cb-toneelrij" aria-hidden="true">' + [['start-a', 'K'], ['start-b', 'V'], ['start-c', 'M'], ['start-d', 'M'], ['start-e', 'A']].map(function(x){ return gezicht(x[0], 40, x[1], false); }).join('') + '</div>' +
      '<ul class="cb-toneelkrijg"><li><b>16</b>spelers</li><li><b>1</b>eigen stadion</li><li><b>3</b>wedstrijden per week</li></ul>',
      '<h2>Start je voetbalclub</h2><p class="cb-klein">Drie keuzes en je club staat. Je kleuren en je logo kun je later nog veranderen bij Club.</p>' +
      '<div class="cb-stap"><span class="cb-stapnr" aria-hidden="true">1</span><div><label class="cb-veld" for="cbNaam"><span>Naam van je club</span></label>' +
        '<div class="cb-naamrij"><input id="cbNaam" maxlength="24" autocomplete="off" placeholder="bijvoorbeeld FC Valk"><button type="button" class="cb-knop cb-rand" id="cbDobbel">Verzin er een</button></div></div></div>' +
      '<div class="cb-stap"><span class="cb-stapnr" aria-hidden="true">2</span><div class="cb-kleurpaar">' + stalen('cbK1', 'Eerste kleur') + stalen('cbK2', 'Tweede kleur') + '</div></div>' +
      '<div class="cb-stap"><span class="cb-stapnr" aria-hidden="true">3</span><div><div class="cb-veld"><span>Vorm van je logo</span><div class="cb-logos cb-startvormen" id="cbVorm"></div></div>' +
        '<div class="cb-veld"><span>Symbool</span><div class="cb-logos" id="cbLogo"></div></div></div></div>' +
      '<p class="cb-fout" id="cbNieuwFout" role="alert" hidden></p><button type="button" class="cb-knop cb-koraal cb-groot" id="cbMaak">Start mijn club</button>');
    function tekenVoorbeeld(){
      $('cbNieuwTenue').innerHTML = C.logoSvg(lg, k1, k2, 150, '', vol(vorm)) + C.shirtSvg(k1, k2, 'strepen', 124, 9);
      $('cbNieuwNaam').textContent = naam.trim() || 'Jouw club';
      $('cbToneel').style.setProperty('--k1', k1);
    }
    function tekenVormen(){ $('cbVorm').innerHTML = STARTVORMEN.map(function(v){ return '<button type="button" data-v="' + v[0] + '" aria-pressed="' + (v[0] === vorm) + '">' + C.logoSvg(lg, k1, k2, 46, '', vol(v[0])) + '<b>' + v[1] + '</b></button>'; }).join(''); }
    function tekenSymbolen(){ $('cbLogo').innerHTML = Object.keys(C.LOGOS).map(function(l){ return '<button type="button" data-l="' + l + '" aria-pressed="' + (l === lg) + '" aria-label="' + C.LOGOS[l].naam + '" title="' + C.LOGOS[l].naam + '">' + C.logoSvg(l, k1, k2, 26) + '</button>'; }).join(''); }
    function tekenStalen(){
      [['cbK1', k1], ['cbK2', k2]].forEach(function(x){
        $(x[0]).querySelector('input').value = x[1];
        [].forEach.call($(x[0]).querySelectorAll('[data-k]'), function(b){ var aan = b.getAttribute('data-k').toLowerCase() === x[1].toLowerCase(); b.classList.toggle('aan', aan); b.setAttribute('aria-pressed', aan); });
      });
    }
    function alles(){ tekenVoorbeeld(); tekenVormen(); tekenSymbolen(); tekenStalen(); $('cbNieuwFout').hidden = true; }
    alles();
    $('cbNaam').addEventListener('input', function(){ naam = this.value; tekenVoorbeeld(); tekenVormen(); $('cbNieuwFout').hidden = true; });
    $('cbDobbel').onclick = function(){
      var n; do { n = STARTNAMEN[0][Math.floor(Math.random() * STARTNAMEN[0].length)] + ' ' + STARTNAMEN[1][Math.floor(Math.random() * STARTNAMEN[1].length)]; } while (n.length > 24 || n === naam);
      naam = n; $('cbNaam').value = n; tekenVoorbeeld(); tekenVormen(); $('cbNieuwFout').hidden = true;
    };
    [['cbK1', function(k){ k1 = k; }], ['cbK2', function(k){ k2 = k; }]].forEach(function(x){
      $(x[0]).onclick = function(e){ var b = e.target.closest('[data-k]'); if (b){ x[1](b.getAttribute('data-k')); alles(); } };
      $(x[0]).querySelector('input').addEventListener('input', function(){ x[1](this.value); alles(); });
    });
    $('cbVorm').onclick = function(e){ var b = e.target.closest('[data-v]'); if (b){ vorm = b.getAttribute('data-v'); tekenVoorbeeld(); tekenVormen(); $('cbVorm').querySelector('[data-v="' + vorm + '"]').focus(); } };
    $('cbLogo').onclick = function(e){ var b = e.target.closest('[data-l]'); if (b){ lg = b.getAttribute('data-l'); alles(); $('cbLogo').querySelector('[data-l="' + lg + '"]').focus(); } };
    $('cbNaam').addEventListener('keydown', function(e){ if (e.key === 'Enter') $('cbMaak').click(); });
    $('cbMaak').onclick = function(){
      var n = $('cbNaam').value.trim(), f = $('cbNieuwFout'), knop = this;
      function fout(t, veld){ f.textContent = t; f.hidden = false; if (veld) veld.focus(); }
      if (n.length < 2) return fout('Geef je club een naam van minstens twee letters.', $('cbNaam'));
      if (k1.toLowerCase() === k2.toLowerCase()) return fout('Kies twee verschillende kleuren.');
      if (C.kleurAfstand(k1, k2) < 0.13) return fout('Je twee kleuren lijken te veel op elkaar: dan zie je de strepen en je logo niet. Kies een lichtere of donkerdere tweede kleur.');
      knop.disabled = true; knop.textContent = 'Je club wordt gemaakt…';
      api('/start', { naam: n, k1: k1, k2: k2, logo: lg, vorm: vorm }).then(function(j){
        if (j.club){ laad(); return; }
        knop.disabled = false; knop.textContent = 'Start mijn club';
        fout(j.fout === 'kies een andere clubnaam' ? 'Die naam kan niet. Kies een andere clubnaam.' : j.fout || 'Dat lukte niet. Probeer het nog een keer.', $('cbNaam'));
      });
    };
  }
  function tekenInloggen(){
    $('cbInhoud').hidden = true; $('cbStart').hidden = false;
    var adres = window.PROFIEL && PROFIEL.inlogAdres ? PROFIEL.inlogAdres() : '/api/account/inloggen?terug=' + encodeURIComponent(location.pathname), jaar = new Date().getFullYear();
    function vb(l, a, b, v, n){ return C.logoSvg(l, a, b, 104, '', C.vormVol(v, n, jaar)); }
    $('cbStart').innerHTML = poort(
      '<span class="cb-hand">jouw club, jouw keuzes</span><div class="cb-toneelclub cb-toneeldrie" aria-hidden="true">' + vb('kopwolf', '#204ECF', '#FBF6F1', 'schild:effen:lint', 'De Wolven') + vb('vogel', '#F26749', '#FBF6F1', 'rond:effen:naamring', 'FC Valk') + vb('kophert', '#EA9836', '#14224C', 'schild:effen:lint', 'SV Het Hert') + '</div>' +
      '<b class="cb-toneelnaam">Clubbaas</b><span class="cb-toneelsub">Word de baas van je eigen voetbalclub</span>' +
      '<ul class="cb-toneelkrijg"><li><b>16</b>spelers</li><li><b>1</b>eigen stadion</li><li><b>3</b>wedstrijden per week</li></ul>',
      '<h2>Log in om te spelen</h2>' +
      '<ol class="cb-zo"><li><b>Beantwoord vragen</b><span>Elk goed antwoord levert munten op.</span></li><li><b>Bouw je club</b><span>Train je elftal, koop spelers en vergroot je stadion.</span></li><li><b>Speel mee</b><span>Dinsdag, donderdag en zaterdag om 12.00 uur tegen de clubs uit je divisie.</span></li></ol>' +
      '<a class="cb-knop cb-koraal cb-groot" href="' + esc(adres) + '">Inloggen met Microsoft</a>' +
      '<p class="cb-klein">Gebruik je account van school. Je club hoort bij je account en is daardoor op elke computer hetzelfde.</p>');
  }

  /* ---------- laden en de klok ---------- */
  var volgendeOphalen = 0;
  /* ---------- zo werkt het: de munten en de seizoenskalender op een plek (knoppen met data-uitleg) ---------- */
  function uitlegRijen(rijen){ return '<ul class="cb-uitlegrijen">' + rijen.map(function(r){ return '<li><b>' + r[0] + '</b><span>' + r[1] + '</span><em>' + r[2] + '</em></li>'; }).join('') + '</ul>'; }
  /* (r4) deze week: de munten uit het nieuws van je club van de afgelopen 7 dagen, per soort opgeteld */
  var MUNTWEEK = [
    ['in', 'Wedstrijden', ['wedstrijd', 'vrij', 'beker', 'oefen']],
    ['in', 'Voorspellen', ['voorspeld', 'kerstvoorspeld']],
    ['in', 'Spelers verkocht of verhuurd', ['verkoop', 'vsverkocht', 'verhuurd']],
    ['in', 'Bonussen en doelen', ['record', 'weekdoel', 'gesprek', 'doel', 'doelstap', 'welkom', 'start', 'aanvul', 'leesterug', 'gift', 'instap', 'gala', 'tuneterug']],
    ['uit', 'Spelers gekocht of gehuurd', ['koop', 'overgenomen', 'gehuurd', 'veiling', 'legende']],
    ['uit', 'Salarissen', ['salaris']]];
  function muntWeek(){
    var van = nu() - 7 * 864e5, som = { in: 0, uit: 0 };
    var rijen = MUNTWEEK.map(function(g){
      var n = 0, tot = 0;
      (club.nieuws || []).forEach(function(x){ if (!x || x.t < van || g[2].indexOf(x.s) < 0 || ongezien(x)) return; var b = Math.abs(+(x.munten != null ? x.munten : x.prijs != null ? x.prijs : x.bedrag) || 0); if (!b) return; n++; tot += b; });
      som[g[0]] += tot;
      return tot ? [g[1], n + ' keer', (g[0] === 'in' ? '+' : '\u2212') + munt(tot)] : null;
    }).filter(Boolean);
    var saldo = som.in - som.uit;
    return '<h3>Deze week</h3>' + (rijen.length ? uitlegRijen(rijen) + '<p class="cb-muntweeksom"><span>Samen</span><b>' + (saldo < 0 ? '\u2212' : '+') + munt(Math.abs(saldo)) + ' munten</b></p>' : '<p class="cb-klein">In het nieuws van je club staan deze week nog geen munten.</p>') +
      '<p class="cb-klein cb-muntweekuitleg">Uit het nieuws van je club van de afgelopen 7 dagen. Munten uit vragen en wat je aan bouwen en training uitgaf, staan hier niet bij.</p>';
  }
  function muntenUitleg(){
    var vandaag = Math.min(R.dagMax, club.dag || 0);
    return '<div class="cb-uitlegdag"><div class="cb-rij"><b>Vandaag uit vragen</b><span>' + munt(vandaag) + ' van ' + R.dagMax + '</span></div><div class="cb-meter"><i style="width:' + Math.round(100 * vandaag / R.dagMax) + '%;background:#EA9836"></i></div></div>' +
      muntWeek() +
      '<h3>Verdienen</h3>' + uitlegRijen([
        ['Vragen', 'Per goed antwoord, meer op een hoger niveau. Een goede open vraag levert ' + String(R.openFactor).replace('.', ',') + ' keer zoveel op.', R.perGoed[1] + ' tot ' + R.perGoed[4] + ', hoogstens ' + R.dagMax + ' per dag'],
        ['Aanvulling', 'Haal je op een dag minder dan ' + R.dagMinimum + ' munten, dan vullen we dat de dag erna aan.', 'tot ' + R.dagMinimum],
        kan('2.2') ? ['Oefenset', R.zwakSet + ' vragen over iets wat je nog lastig vindt. Kijk bij Vragen, onder Wat kan ik al?', 'dubbele munten'] : ['Zwakke plek', 'Een oefenset van ' + R.zwakSet + ' vragen over een onderwerp dat vaak fout gaat.', 'dubbele munten'],
        ['Weekbonus', 'In een week in ' + R.weekVakken + ' verschillende vakken een vraag goed.', '+' + R.weekBonus],
        ['Leesvraag', 'Een vraag over een verslag in de krant.', '+' + R.leesGoed + ', bovenop je dagmaximum'],
        ['Competitie', 'Winst 120, gelijk 70, verlies 40, plus 10 per goal. Thuis komt de kaartverkoop erbij.', 'thuis nu +' + R.recette(club.stadion)],
        ['Derby', 'Een wedstrijd tegen je aartsrivaal.', '+' + R.derbyBonus + ' bij winst'],
        ['Bekers', 'Elke bekerwedstrijd levert munten op, meer naarmate je verder komt.', 'winnaar +' + R.bekerWinst],
        ['Voorspellen', 'Voorspel de uitslagen van de volgende ronde bij Competitie.', '+' + R.voorspelGoed + ' per goede'],
        ['Verkopen', 'Een speler verkopen als de transfermarkt open is.', Math.round(R.verkoop * 100) + '% van zijn waarde']]) +
      '<h3>Uitgeven</h3>' + uitlegRijen([
        ['Topspelers', 'Een speler boven de 80 is veel meer waard dan vroeger. Een speler van 85 kost ruim ' + munt(C.waarde(85)) + ' munten, een van 90 bijna ' + munt(C.waarde(90)) + '. Sparen loont.', munt(C.waarde(81)) + ' tot ' + munt(C.waarde(90))],
        ['Training', 'Een trainingsniveau hoger, voor je hele elftal.', R.training(2).munten + ' tot ' + munt(R.training(R.trainingMax).munten)],
        ['Trainingscomplex', 'Hogere training, meer trainingsvelden en meer plekken in je selectie.', R.complex(2).munten + ' tot ' + munt(R.complex(R.complexMax).munten)],
        ['Stadion', 'Meer plaatsen, meer supporters en meer kaartverkoop.', R.stadion(2).munten + ' tot ' + munt(R.stadion(R.stadionMax).munten)],
        ['Academie', 'Stuur een speler ' + R.academieDagen + ' dagen weg en hij komt ' + R.academiePlus + ' beter terug. Een hoger niveau traint betere spelers, tot kwaliteit ' + R.academieTot[R.academieMax] + ', en vanaf niveau 3 twee spelers tegelijk.', R.academiePrijs + ' per speler, uitbouwen ' + R.academie(2).munten + ' tot ' + munt(R.academie(R.academieMax).munten)],
        ['Medische staf', 'Je spelers herstellen sneller hun fitheid, tot ' + Math.round((R.medischHerstel[R.medischMax] - 1) * 100) + '% sneller.', R.medisch(2).munten + ' tot ' + munt(R.medisch(R.medischMax).munten)],
        ['Spelers', 'Van de transfermarkt, op een veiling of de legende van de dag.', 'wisselt'],
        ['Scout', 'Een rapport over je volgende tegenstander.', R.scoutPrijs + ' per rapport'],
        atelierKan() ? ['Clubatelier', 'Ontwerp je tenues en je embleem bij Club. Kleuren, proberen en ontwerpen bewaren zijn gratis. Je betaalt pas als je opslaat, en wat je koopt blijft van jou.', 'gratis tot 250'] : ['Tenue en logo', 'Kleuren zijn gratis. Patronen, symbolen en een sponsor koop je een keer.', '60 tot 150']]) +
      '<p class="cb-tipregel">Een goed antwoord doet meer dan munten: het haalt ook ' + R.versnelPer[1] + ' tot ' + R.versnelPer[4] + ' minuten van je training of bouw af.</p>';
  }
  /* de komende momenten van het seizoen, op datum */
  function seizoenUitleg(){
    var l = liga || {}, rij = [], t0 = nu();
    function zet(t, wat, uitleg){ if (t && t > t0) rij.push([t, wat, uitleg || '']); }
    /* is de volgende wedstrijd een bekerwedstrijd, dan staat de competitie in tegenComp */
    var tg = l.tegen && l.tegen.beker ? l.tegenComp : l.tegen;
    if (!l.vakantie || tg) zet(l.volgende || C.volgendeWedstrijd(t0), 'Competitie, ronde ' + Math.min(rondes(), (l.ronde || 0) + 1), tg ? (tg.vrij ? 'vrij, je speelt vriendschappelijk' : (tg.thuis ? 'thuis tegen ' : 'uit bij ') + esc(tg.naam)) : '');
    if (l.daarna) zet(C.daarna(t0), 'Competitie, ronde ' + Math.min(rondes(), (l.ronde || 0) + 2), l.daarna.vrij ? 'vrij' : (l.daarna.thuis ? 'thuis tegen ' : 'uit bij ') + esc(l.daarna.naam));
    var b = l.beker;
    if (b && !b.klaar && b.volgende) zet(b.volgende, 'Klassenbeker', b.ik && b.ik.tegen ? (b.ik.thuis ? 'thuis tegen ' : 'uit bij ') + esc(b.ik.tegen.naam) : b.ik && b.ik.uit ? 'jij ligt eruit' : 'de volgende ronde');
    var vn = l.venster || {};
    if (l.open && vn.dicht) zet(vn.dicht, 'Transfermarkt gaat dicht', 'daarna geen spelers kopen of verkopen');
    if (!l.open && vn.opent) zet(vn.opent, 'Transfermarkt gaat open', vn.opentExtra ? 'een extra transferdag' : 'met nieuwe spelers');
    var ks = kerstStraks();
    if (ks && !l.kerst){ zet(ks.loting, 'Loting Kerstbeker', 'iedereen die dan een club heeft, doet mee'); zet(ks.dagen[0], 'Kerstbeker begint', 'de competitie ligt dan stil'); }
    if (l.kerst && !l.kerst.klaar && l.kerst.volgende) zet(l.kerst.volgende, 'Kerstbeker', 'de volgende ronde');
    if (l.lente && !l.lente.klaar){ if (l.lente.volgende) zet(l.lente.volgende, 'Lentebeker', 'de volgende ronde'); zet(l.lente.finale, 'Finale van de Lentebeker', 'live op het digibord'); }
    else if (!l.lente && C.lenteAan(t0) && C.lenteT('loting') > t0){ zet(C.lenteT('loting'), 'Loting Lentebeker', 'iedereen die dan een club heeft, doet mee'); zet(C.lenteT('finale'), 'Finale van de Lentebeker', 'live op het digibord'); }
    /* het einde van het seizoen: zoveel speeldagen verder */
    var over = rondes() - (l.ronde || 0), eind = l.volgende || C.volgendeWedstrijd(t0);
    for (var i = 1; i < over && i < 60; i++) eind = C.volgendeWedstrijd(eind + 60000);
    if (over > 0) zet(eind, 'Laatste speelronde', 'daarna promotie en degradatie' + (l.krimp ? '' : ' en de play-offs'));
    rij.sort(function(a, c){ return a[0] - c[0]; });
    var gespeeld = Math.min(l.ronde || 0, rondes());
    return '<div class="cb-uitlegdag"><div class="cb-rij"><b>Seizoen ' + (l.seizoen || 1) + ', ' + esc(C.divNaam(club.div || 1)) + '</b><span>' + gespeeld + ' van ' + rondes() + ' rondes gespeeld</span></div><div class="cb-meter"><i style="width:' + Math.round(100 * gespeeld / Math.max(1, rondes())) + '%;background:#F26749"></i></div></div>' +
      '<h3>Wat komt er</h3><ol class="cb-kalender">' + rij.slice(0, 8).map(function(r){ return '<li><span class="wanneer"><b>' + dagKort(r[0]) + '</b>' + uurTekst(r[0]) + '</span><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span><span class="cb-klein">over ' + duur(r[0] - t0) + '</span></li>'; }).join('') + '</ol>' +
      '<h3>Het ritme</h3>' + uitlegRijen([
        ['Competitie', 'Dinsdag, donderdag en zaterdag om 12.00. Na het seizoen gaan de beste ' + R.promotie + ' een divisie omhoog en de laatste ' + R.promotie + ' omlaag.', rondes() + ' rondes'],
        ['Klassenbeker', 'Alle clubs uit alle divisies. Wie verliest, ligt eruit.', 'vrijdag 12.00'],
        ['Underdog', 'Win of speel gelijk tegen een ploeg die minstens ' + R.underdogVanaf + ' punten sterker is: extra munten, en bij winst extra supporters.', 'tot ' + R.underdogMax + ' munten'],
        ['Inhaalregeling', 'Is je elf ' + R.achterstand + ' punten of meer zwakker dan het gemiddelde van je klasgenoten, dan krijg je ' + Math.round(R.marktKorting * 100) + '% korting op de markt en groeit je zwakste basisspeler door goede antwoorden.', 'elke ' + R.inhaalPer + ' goed'],
        ['Transfermarkt', 'Open aan het begin van het seizoen tot en met ronde ' + R.transferTot + ', en halverwege het seizoen ' + R.middenRondes + ' speelrondes.', 'elke dag nieuwe spelers'],
        ['Kerstbeker', 'In de kerstvakantie ligt de competitie stil en speelt iedereen in poules.', 'met loting']]);
  }
  function toonUitleg(wat){
    var oud = $('cbUitlegVenster'); if (oud){ if (oud.open) oud.close(); oud.remove(); }
    var d = document.createElement('dialog');
    d.id = 'cbUitlegVenster'; d.className = 'cb-update cb-uitlegvenster'; d.setAttribute('aria-labelledby', 'cbUitlegKop');
    function teken(){
      d.innerHTML = '<div class="cb-rij"><h2 id="cbUitlegKop">Zo werkt Clubbaas</h2><button type="button" class="cb-knop cb-rand cb-smal" data-uitlegdicht="1">Sluiten</button></div>' +
        '<div class="cb-kasttabs" role="tablist"><button type="button" role="tab" data-uitlegtab="munten" aria-selected="' + (wat === 'munten') + '">Munten</button><button type="button" role="tab" data-uitlegtab="seizoen" aria-selected="' + (wat === 'seizoen') + '">Seizoen</button><button type="button" class="cb-link" data-rondleiding="1" data-uitlegdicht="1">rondleiding</button><button type="button" class="cb-link" data-roadmap>roadmap</button><button type="button" class="cb-link" data-updates="1" data-uitlegdicht="1">updates</button></div>' +
        (kan('2.2') ? '<div class="cb-letterrij"><span id="cbLetterTekst"><b>Grotere letters</b><small>Voor vragen, uitleg, de krant en vensters. Dit apparaat onthoudt je keuze.</small></span><button type="button" class="cb-letterknop" role="switch" data-letters aria-labelledby="cbLetterTekst" aria-checked="' + lettersGroot() + '"><i aria-hidden="true"></i></button></div>' : '') +
        '<div class="cb-uitleginhoud">' + (wat === 'seizoen' ? seizoenUitleg() : muntenUitleg()) + '</div>';
    }
    teken();
    document.body.appendChild(d);
    d.addEventListener('click', function(e){
      var t = e.target.closest('[data-uitlegtab]');
      if (t){ wat = t.getAttribute('data-uitlegtab'); teken(); var n = d.querySelector('[data-uitlegtab="' + wat + '"]'); if (n) n.focus(); return; }
      if (e.target.closest('[data-uitlegdicht]') || e.target === d){ d.close(); d.remove(); }
    });
    d.addEventListener('cancel', function(){ setTimeout(function(){ d.remove(); }, 0); });
    d.showModal();
    var f = d.querySelector('[data-uitlegtab="' + wat + '"]'); if (f) f.focus({ preventScroll: true });
  }
  /* (v779) de spelerskaart: een tik op een speler (naam of gezichtje) in je selectie, op de markt of bij een andere club */
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-spkaart]'); if (!b || !club) return; e.preventDefault(); later(function(L){ L.spelerskaart(b.getAttribute('data-spkaart'), b.getAttribute('data-spbron') || 'eigen', b); }); });
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-uitleg]'); if (b && club) toonUitleg(b.getAttribute('data-uitleg')); if (e.target.closest('[data-updates]')) setTimeout(function(){ watIsNieuw(true); }, 0); });
  /* ---------- de rondleiding: langs de vijf plekken en de knop met uitleg (opnieuw via "rondleiding") ---------- */
  /* (2.2) bouwen en trainen verhuisden van het clubhuis naar Team, Bouwen */
  var RONDE22 = { '[data-g="huis"]': 'Bovenaan staat wat je nu het beste kunt doen. Daaronder zie je je volgende wedstrijd en je seizoen.',
    '[data-g="team"]': 'Kies je opstelling en tactiek, en koop of verkoop spelers als de transfermarkt open is. Bij Bouwen train je je elftal en bouw je je stadion uit.',
    '[data-g="competitie"]': 'Bij Stand zie je je plek en waar je voor speelt. Bij Wedstrijden kijk je terug, voorspel je en staat je agenda. Bij Beker zie je je weg naar de finale. Op dinsdag, donderdag en zaterdag om 12.00 speelt je club.' };
  var RONDE = [['[data-g="huis"]', 'Je clubhuis', 'Bovenaan staat wat je nu het beste kunt doen. Hier train je je elftal en bouw je je stadion en trainingscomplex uit.'],
    ['[data-g="vragen"]', 'Vragen', 'Beantwoord vragen om munten te verdienen: tot ' + R.dagMax + ' per dag. Elk goed antwoord maakt ook je training of bouw sneller klaar.'],
    ['[data-g="team"]', 'Team', 'Kies je opstelling, formatie en tactiek, en koop of verkoop spelers als de transfermarkt open is.'],
    ['[data-g="competitie"]', 'Competitie', 'De stand, je wedstrijden terugkijken en de beker. Op dinsdag, donderdag en zaterdag om 12.00 speelt je club.'],
    ['[data-g="vereniging"]', 'Club', 'De krant met leesvragen, je erelijst, en je tenue en logo.'],
    ['.cb-hulpknop', 'Zo werkt het', 'Hier zie je hoe je munten verdient en wat er dit seizoen nog komt. Ook de rondleiding staat hier. Een rood label of stipje bij een tab betekent dat daar iets te doen is.',
      '.cb-munt', 'Tik op je munten: dan zie je hoe je munten verdient en wat er dit seizoen nog komt. Een rood stipje bij een tab betekent dat daar iets te doen is.']];
  var rondeNu = null;
  function rondleiding(){
    if (document.querySelector('.cb-ronde')) return;
    /* (r1) de rondleiding hoort bij het clubhuis: op een ander scherm verdwijnt hij tot je terug bent */
    if (scherm !== 'huis') naar('huis');
    var i = 0, el = document.createElement('div');
    el.className = 'cb-ronde'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Rondleiding');
    document.body.appendChild(el);
    function uit(){ document.querySelectorAll('.cb-uitgelicht').forEach(function(b){ b.classList.remove('cb-uitgelicht'); }); }
    function klaar(){ el.remove(); uit(); ls('cb-rondleiding', '1'); rondeNu = null; }
    /* een knop die hier niet te zien is (Zo werkt het op de telefoon): dan het tweede doel met een eigen tekst */
    function doelVan(r){ var d = document.querySelector(r[0]); return (!d || !d.offsetWidth) && r[3] ? [document.querySelector(r[3]), r[4]] : [d, r[2]]; }
    function licht(){ uit(); var d = doelVan(RONDE[i])[0]; if (d) d.classList.add('cb-uitgelicht'); return d; }
    rondeNu = function(){ el.hidden = scherm !== 'huis'; if (el.hidden) uit(); else licht(); };
    function stap(){
      var r = RONDE[i], doel = licht(), tekst = (atelierKan() && r[0] === '[data-g="vereniging"]' && 'De krant met leesvragen, je erelijst, en het Clubatelier voor je tenues en je embleem.') || (kan('2.2') && RONDE22[r[0]]) || doelVan(r)[1];
      if (doel) doel.scrollIntoView({ block: 'nearest', inline: 'center' });
      el.innerHTML = '<p class="cb-ronde-stap">' + (i + 1) + ' van ' + RONDE.length + '</p><h2>' + r[1] + '</h2><p>' + tekst + '</p><div class="cb-rij">' + (i < RONDE.length - 1 ? '<button type="button" class="cb-link" data-ronde="weg">Overslaan</button>' : '<span></span>') + '<span>' +
        (i ? '<button type="button" class="cb-knop cb-rand cb-smal" data-ronde="terug">Vorige</button> ' : '') + '<button type="button" class="cb-knop cb-oker cb-smal" data-ronde="verder">' + (i < RONDE.length - 1 ? 'Volgende' : 'Klaar') + '</button></span></div>';
      el.querySelector('[data-ronde="verder"]').focus();
    }
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-ronde]'); if (!b) return;
      var w = b.getAttribute('data-ronde');
      if (w === 'weg' || (w === 'verder' && i === RONDE.length - 1)){ klaar(); return; }
      i += w === 'verder' ? 1 : -1; stap();
    });
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape') klaar(); });
    stap();
  }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-rondleiding]')) rondleiding(); });
  /* (v739) het beoordelingsgesprek openen; na het afronden de munten en Wat nu bijwerken */
  document.addEventListener('click', function(e){ if (e.target.closest('[data-gesprek]')) later(function(L){ L.gesprek(function(j){ club = j.club; tekenBalk(); naar(scherm, 'stil'); }); }); });
  /* wat is er nieuw: een keer per update (per apparaat). Bij een volgende update: id en tekst vervangen. */
  var KERSTEIND = Date.UTC(2026, 11, 18, 23, 0, 0);
  /* (2.0) het updatevenster toont de laatste update die open is; daarna komt pas weer iets nieuws bij de volgende */
  function updateNu(){
    var l = C.UPDATES.filter(function(u){ return kan(u.id); }), u = l[l.length - 1];
    return u ? { id: 'u' + u.id, titel: 'Update ' + u.id + ': ' + u.naam, punten: u.punten, beeld: updateBeeld(u.id) } : UPDATE_OUD;
  }
  /* een voorbeeld bij een update, in je eigen clubkleuren (nu alleen het Clubatelier) */
  function updateBeeld(id){ return id === '2.1' && C.deelAan('atelier') && C.atelierBeeld ? C.atelierBeeld(club && club.k1, club && club.k2) : ''; }
  function eerderNu(){
    var l = C.UPDATES.filter(function(u){ return kan(u.id); }).slice(0, -1).reverse().map(function(u){ return { titel: 'Update ' + u.id + ': ' + u.naam, datum: updDag(C.updateT(u.id) || u.t), punten: u.punten }; });
    return (updateNu() === UPDATE_OUD ? [] : l.concat({ titel: UPDATE_OUD.titel, datum: '20 december', punten: UPDATE_OUD.punten })).concat(EERDER);
  }
  function updDag(t){ var d = new Date(t + C.verschil(t)); return d.getUTCDate() + ' ' + MAAND[d.getUTCMonth()]; }
  /* de eerstvolgende update uit het schema, als een regel met een link naar de roadmap */
  function volgendeUpdate(){ return C.UPDATES.filter(function(u){ var t = C.updateT(u.id); return t > nu() && t < Infinity; }).sort(function(a, b){ return C.updateT(a.id) - C.updateT(b.id); })[0] || null; }
  function roadmapRegel(){
    var u = volgendeUpdate();
    return '<p class="cb-roadmap">' + (u ? 'Volgende update: <b>' + esc(u.naam) + '</b>, ' + updDag(C.updateT(u.id)) + '. ' : '') + '<button type="button" class="cb-link" data-roadmap>Bekijk de roadmap</button></p>';
  }
  /* de roadmap in het spel zelf: dezelfde updates als op clubbaas-updates.html. De eerstvolgende staat open, de rest klapt open */
  function roadmapVenster(van){
    if ($('cbRoadmap') || !C.UPDATES.length) return;
    var v = volgendeUpdate(), d = document.createElement('dialog');
    var n = v ? Math.round((Date.parse(C.dagVan(C.updateT(v.id))) - Date.parse(C.dagVan(nu()))) / 864e5) : 0;
    d.id = 'cbRoadmap'; d.className = 'cb-update cb-roadvenster'; d.setAttribute('aria-labelledby', 'cbRoadKop');
    d.innerHTML = '<div class="cb-rij"><h2 id="cbRoadKop">Wat komt er nieuw?</h2><button type="button" class="cb-knop cb-rand cb-smal" data-roaddicht>Sluiten</button></div>' +
      (trailerAan() ? '<p><button type="button" class="cb-knop cb-oker cb-smal" data-updtrailer>Bekijk de trailer</button></p>' : '') +
      (v ? '<p class="cb-roadtel"><span>De volgende update is <b>' + esc(v.naam) + '</b>.</span><strong>' + (n <= 0 ? 'Vandaag' : n === 1 ? 'Morgen' : 'Nog ' + n + ' dagen') + '</strong></p>' : '') +
      '<div class="cb-roadlijst">' + C.UPDATES.filter(function(u){ return u.id !== '2.2.2' || C.updateT(u.id) < Infinity; }).map(function(u){
        var t = C.updateT(u.id), open = t <= nu(), eerst = v && v.id === u.id;
        return '<details class="' + (open ? 'al' : eerst ? 'eerst' : '') + '"' + (eerst ? ' open' : '') + '><summary><i aria-hidden="true">' + esc(u.id) + '</i><span><b>' + esc(u.naam) + '</b><small>' + (t === Infinity ? 'nog geen datum' : t ? updDag(t) : 'nu te spelen') + '</small></span><em>' + (open ? 'Zit in het spel' : t === Infinity ? 'Komt later' : eerst ? 'Eerstvolgende' : 'Gepland') + '</em></summary><p>' + esc(u.kort) + '</p>' + updateBeeld(u.id) + updateLijst(u.punten) + '</details>';
      }).join('') + '</div>' + hypeLijst() + '<p class="cb-roadvoet">De datums zijn een planning. Werkt iets nog niet goed genoeg, dan komt het later.</p>';
    document.body.appendChild(d);
    var weg = function(){ d.remove(); if (van && van.isConnected) van.focus({ preventScroll: true }); };
    d.addEventListener('click', function(e){ if (e.target === d || e.target.closest('[data-roaddicht]')) d.close(); });
    d.addEventListener('close', weg);
    d.showModal(); d.querySelector('[data-roaddicht]').focus({ preventScroll: true }); d.scrollTop = 0;
  }
  /* onder de updates: wat er op weg naar seizoen 2 te zien is, met de datum of een knop. Weg zodra seizoen 2 op gang is */
  function hypeLijst(){
    var l = C.HYPE.filter(function(x){ return x.kort && C.hypeT(x.id) < Infinity; }), sz = (liga && liga.seizoen) || 1; if (!l.length || sz > 2 || sz === 2 && (liga.ronde || 0) > 3) return '';
    var knopVan = { trailer: 'Bekijk de trailer', slotdag: 'Bekijk de slotdag', indeling: sz === 2 ? 'Bekijk de show' : '' }, sd = liga && liga.slotdag;
    /* pas vanaf een week voor het eerste onderdeel (25 januari): eerder maakt de lijst de roadmap alleen maar lang */
    if (nu() < Math.min.apply(null, l.map(function(x){ return C.hypeT(x.id); })) - 7 * 864e5) return '';
    /* de slotdag en de nieuwe indeling volgen de echte laatste speelronde, niet een vaste dag. Wat op dezelfde dag komt, staat samen */
    var dagen = [];
    l.forEach(function(x){
      var t = C.hypeDag(x.id, { seizoen: sz, ronde: liga && liga.ronde, rondes: liga && liga.rondes, slot: sd && sd.t, nu: nu() }), open = x.id === 'slotdag' ? !!sd : x.id === 'indeling' ? sz === 2 && t <= nu() : t <= nu(), dag = t ? updDag(t) : 'nu', bij = dagen.filter(function(d){ return d.dag === dag; })[0];
      if (!bij) dagen.push(bij = { dag: dag, open: true, h: '' });
      if (!open) bij.open = false;
      bij.h += '<div><span>' + esc(x.kort) + '</span>' + (open && knopVan[x.id] ? '<button type="button" class="cb-knop cb-oker cb-smal" data-chopen="' + x.id + '"' + (x.id === 'slotdag' ? ' data-chd="' + sd.div + '"' : '') + '>' + knopVan[x.id] + '</button>' : '') + '</div>';
    });
    return '<section class="cb-hypelijst"><h3>Op weg naar seizoen 2</h3><ol>' + dagen.map(function(d){ return '<li class="' + (d.open ? 'al' : '') + '"><time>' + d.dag + '</time><div>' + d.h + '</div></li>'; }).join('') + '</ol></section>';
  }
  document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-roadmap]'); if (b) roadmapVenster(b); });
  var UPDATE_OUD = { id: 'v771', titel: 'Echter voetbal en een rustiger clubhuis', punten: [
    ['⚽', 'Meer echte momenten', 'In de herhaling zie je nu ook fouten van spelers: een pass die net te ver is, een slechte aanname, iemand die uitglijdt of een keeper die de bal loslaat. En mooie acties: een schaar, een panna, langs twee man, een sliding als laatste redmiddel, paal en lat, rakelings naast en een dubbele redding. Elke helft krijgt de mooiste kans een herhaling.'],
    ['🧭', 'Overzichtelijker', 'Het clubhuis, de transfers en de opstelling zijn korter: wat je zelden nodig hebt, klap je open. Wat nu? laat al je taken zien, met de belangrijkste eerst. Rood betekent dat je iets moet doen, blauw dat er iets nieuws is. Training heeft een eigen scherm onder Team.'],
    ['📱', 'Beter op je telefoon', 'Een bod op je speler, je voorspelling en de knock-out van de Kerstbeker staan nu bovenaan. Knoppen zijn groter en de wedstrijd kijk je met een knopje voor volledig scherm.'],
    ['🔧', 'Opgelost', 'De erelijst is weer heel, de bekerronde heeft de goede naam, het aftellen op je wedstrijdkaart klopt en een geplande wissel voor je keeper kan alleen met een andere keeper.']
  ] };
  /* eerdere updates: terug te lezen onderaan het updatevenster en via Zo werkt het */
  var EERDER = [
    { titel: 'Elke wedstrijd zoals hij echt gespeeld is', datum: '18 december', punten: [
    ['⚽', 'Een echte wedstrijd', 'Vanaf nu speelt de nieuwe voetbalmotor alle wedstrijden: competitie, bekers en oefenwedstrijden. De finale van de Klassenbeker is de eerste. Je ziet de hele wedstrijd van aftrap tot laatste fluitsignaal: passes, duels, hoekschoppen, vrije trappen, kaarten en wissels. Niets is nagespeeld: wat je ziet, is wat er gebeurd is.'],
    ['🎯', 'Je keuzes tellen zichtbaar mee', 'Kwaliteit, fitheid, opstelling en tactiek bepalen wat er op het veld gebeurt. Een hoge linie geeft ruimte achter je verdediging. Wie in de slotfase achter staat, gaat vol in de aanval. Je aanvoerder en je vaste nemers van strafschoppen en vrije trappen doen wat je hebt ingesteld.'],
    ['⏱️', 'Iets langer kijken', 'Een herhaling duurt nu ongeveer acht minuten. De samenvatting blijft een minuut. Wedstrijden van voor vandaag kijk je terug zoals je gewend bent.']
    ] },
    { titel: 'Sparen loont', datum: '16 december', punten: [
    ['💰', 'Topspelers zijn meer waard', 'Een speler boven de 80 kost nu veel meer munten: een speler van 85 ruim ' + munt(C.waarde(85)) + ', een van 90 bijna ' + munt(C.waarde(90)) + '. Tot en met 80 is er niets veranderd. Wie al een topspeler heeft, houdt hem gewoon. Verkoop je een speler die je voor de oude prijs kreeg, dan krijg je ook de oude prijs terug.'],
    ['🏟️', 'Bouw verder', 'Je stadion kan nu naar niveau 6 en 7: een arena met tot 60.000 plaatsen en meer kaartverkoop. Je trainingscomplex kan naar niveau 6: een overdekte trainingshal als vierde trainingsplek, en training tot niveau 12. Dat kost veel munten, dus begin op tijd met sparen. Hoe groter je stadion, hoe meer supporters erbij komen als je wint.']
    ] },
    { titel: 'De Kerstbeker komt eraan', datum: '15 december', punten: [
    ['🎬', 'Een nieuwe intro voor de Kerstbeker', 'Voor elke wedstrijd in de Kerstbeker zie je eerst het stadion in de sneeuw. De camera duikt naar binnen en laat vier doelpunten van clubs uit de competitie zien. Daarna komen de opstellingen.'],
    ['⚽', 'De herhaling lijkt meer op voetbal', 'De bal springt niet meer van de ene ploeg naar de andere. Bij een counter pakt je speler de bal af met een sliding. Voor een hoekschop of vrije trap rolt de bal eerst naar de plek. Zet het geluid aan, dan hoor je het publiek, elke pass en het net bij een goal.'],
    ['⚡', 'Alles meteen in beeld', 'Doet iemand een bod op je speler of nodigt iemand je uit voor een oefenwedstrijd, dan zie je dat binnen een seconde, zonder te verversen. In de stand zie je meteen wie er online is.'],
    ['📰', 'Lezen in de krant', 'De dag voor een speelronde staat er een voorbeschouwing in de krant, ook voor de Klassenbeker en de Kerstbeker. Er zijn drie nieuwe rubrieken: De regel uitgelegd, Ingezonden brieven en Het gerucht. Bij elke rubriek hoort een leesvraag, en bij Wat nu? zie je hoeveel munten je in de krant nog kunt verdienen.'],
    ['📺', 'Samen kijken', 'Na een speelronde telt een balk af naar de aftrap. Zo kijkt de hele klas tegelijk naar dezelfde minuut.'],
    ['❤️', 'Pompeblêden', 'Bij Tenue staan twee nieuwe patronen met pompeblêden, ook met verticale strepen. Bij Logo staat het pompeblêd als nieuw icoon.']
    ] },
    { titel: 'Je tenue in elke kleur', datum: '13 december', punten: [
    ['🎨', 'Kies elke kleur', 'Bij Club, Tenue en logo kies je nu zelf elke kleur voor je shirt, broek en sokken. Tik op een van de vier rondjes bovenaan en kies je kleur. De vaste kleuren staan er nog als snelle keuze.'],
    ['👕', 'De kleuren van een bekende club', 'Wil je spelen in de kleuren van een bekende club? Bij Tenue staan zeventien snelle keuzes, van Nederlandse clubs tot grote Europese clubs. Een paar gebruiken een patroon dat munten kost.'],
    ['📰', 'Meer in de krant', 'Een stunt staat nu groot vooraan in de krant. Er zijn ook nieuwe rubrieken: de ziekenboeg, het talent van de week, wie in vorm is, de titelstrijd en records.'],
    ['🏆', 'De kampioen wordt gehuldigd', 'Word je kampioen, dan staat je topscorer aan het eind van het seizoen op het podium met de gouden kampioensschaal en het logo van je club.'],
    ['📱', 'Beter op je telefoon', 'De stand, de tabs en het tenuescherm passen beter op een telefoon. Kleine knoppen zijn makkelijker te raken.']
    ] },
    { titel: 'De herhaling is mooier', datum: '12 december', punten: [
    ['🎥', 'De camera kijkt mee', 'In de herhaling van je wedstrijd volgt de camera het spel van dichterbij. Bij een kans schuift hij in, en een goal zie je daarna nog een keer in slow motion.'],
    ['🟨', 'Een scheidsrechter op het veld', 'Er loopt nu een scheidsrechter mee. Bij een overtreding of een kaart loopt hij ernaartoe en fluit hij.'],
    ['⚽', 'Nieuwe momenten', 'Je ziet nu ook overtredingen met een vrije trap, lange ballen met een kopduel en een spelverlegging naar de andere kant. De uitslag blijft dezelfde.'],
    ['✏️', 'Betere vragen', 'Bij 170 vragen zijn de foute antwoorden herschreven: je kunt het goede antwoord niet meer raden aan de lengte. Klokkijken heeft nu veel meer verschillende klokken.']
    ] },
    { titel: 'Slimmer oefenen', datum: '12 december', punten: [
    ['🗺️', 'Topografie en onderdelen kiezen', 'Bij Vragen kies je nu zelf een onderdeel, zoals breuken of een tijdvak. Er is een nieuw vak Topografie: Nederland, Europa, Afrika en de wereld. Een plek licht op de kaart op en jij zegt welke het is.'],
    ['🎯', 'Kies je weekdoel', 'Kies bij Vragen een vak. Geef daarin deze week 15 goede antwoorden en je krijgt 120 munten, bovenop wat je per dag kunt verdienen.'],
    ['🔁', 'Fout gehad? Hij komt terug', 'Een vraag die fout ging, komt later nog een keer. Heb je hem dan goed, dan levert hij anderhalf keer zoveel munten op.'],
    ['⌨️', 'Eerlijker nakijken', '0,25kg en 0,25 kg tellen allebei goed, net als 13.30 en 13:30. Onder het invulveld staat nu hoe je het antwoord typt.'],
    ['⚔️', 'De Derbybeker', 'Wie de laatste derby tegen de aartsrivaal won, heeft de Derbybeker. Pak je hem af, dan krijg je 50 munten. In het clubhuis zie je de laatste derby\'s.'],
    ['🏆', 'Een feestelijk einde van het seizoen', 'Het seizoensoverzicht opent nu met een podium: de beker voor de kampioen en confetti bij een promotie.']
  ] },
    { titel: 'Transfers tussen divisies', datum: '12 december', punten: [
    ['🔁', 'Transfers tussen divisies', 'Bij Transfers kies je nu ook een andere divisie en kun je daar een speler kopen of huren. Er gelden eerlijke regels: de prijs moet bij de waarde van de speler liggen, per week kun je 1 speler halen en 1 speler laten gaan, en een speler uit een hogere divisie mag niet te sterk zijn voor jouw divisie. In de laatste 3 speelrondes kan het niet.'],
    ['🎄', 'Tijdens de Kerstbeker blijft je selectie zoals hij is', 'In de kerstvakantie, zolang de Kerstbeker loopt, kun je geen spelers van andere clubs kopen of huren. Regel het dus voor de vakantie.'],
    ['📅', 'Extra speeldagen', 'Het seizoen is op zaterdag 20 februari klaar, voor de voorjaarsvakantie. Daarvoor kunnen er speeldagen bij komen, op maandag of woensdag om 12.00 uur. Je ziet ze in de kalender.'],
    ['🏟️', 'De intro bij elke wedstrijd', 'De intro speelt nu bij elke wedstrijd die je terugkijkt, ook van andere clubs. Hij past op je telefoon, wordt groot in volledig scherm en is stil. Alleen de Kerstbeker houdt muziek.'],
    ['🧭', 'Een spits is geen middenvelder', 'In een 4-4-2 past op de zijkant van het middenveld een middenvelder of een buitenspeler. Een spits speelt daar 20 procent minder. In een 3-5-2 geldt hetzelfde voor een centrale verdediger op de vleugel.']
  ] },
    { titel: 'Een bericht bij je bod', datum: '12 december', punten: [
    ['💬', 'Een bericht bij je bod', 'Bij een bod op een speler van een klasgenoot kun je nu een kort bericht typen. De andere club kan bij een nee of een tegenbod iets terugzeggen.']
  ] },
    { titel: 'Een intro bij je wedstrijd', datum: '11 december', punten: [
    ['🏟️', 'Een intro bij je wedstrijd', 'Een wedstrijd van je eigen club begint nu met een korte intro: de camera vliegt om het stadion van de thuisclub, duikt naar binnen en laat de opstellingen op het veld zien. Hoe groter het stadion, hoe meer tribunes je ziet. Overslaan kan altijd.'],
    ['🎶', 'Goaltunes zijn weg', 'De goaltunes zijn uit het spel gehaald. Had je er een gekocht, dan heb je de munten teruggekregen.'],
    ['🔄', 'Wie mag invallen?', 'Bij je opstelling, onder Wedstrijd, kies je nu zelf welke spelers gewisseld mogen worden en wie mag invallen.']
  ] },
    { titel: 'De VAR en de loting van de Kerstbeker', datum: '10 december', punten: [
    ['📺', 'De VAR kijkt mee', 'In de herhaling bekijkt de VAR soms een goal, een buitenspelgoal of een strafschop. Je ziet de buitenspellijn en hoort daarna het besluit.'],
    ['🏆', 'De loting met muziek', 'De loting van de Kerstbeker op het digibord begint nu in het donker: het licht gaat uit, twee spots vinden de beker en dan zet het koor in. Als alle poules compleet zijn, klinkt de finale. Zet op het aftelscherm het geluid aan.'],
    ['🛡️', 'Alle clubs in beeld', 'Op het aftelscherm van de Kerstbeker komen nu de clublogo\'s van alle clubs uit alle divisies voorbij, niet alleen die van één divisie.']
  ] },
    { titel: 'Wedstrijden rekenen slimmer', datum: '10 december', punten: [
    ['🥵', 'Moe tijdens de wedstrijd', 'Spelers worden nu tijdens de wedstrijd moe, het meest in het laatste halfuur. Met hoge druk of een snel tempo gaat dat sneller. Een invaller is vers: kies bij je tactiek een wisselbeleid en zorg voor een goede bank.'],
    ['🎯', 'Grote en kleine kansen', 'Niet elk schot is even gevaarlijk. In het verslag zie je de grote kansen, en bij de cijfers staan de verwachte goals: zoveel goals maak je gemiddeld met jouw kansen.'],
    ['🧱', 'Verdedigers blokken schoten', 'Een goede verdediging blokt meer schoten. De keeper blijft belangrijk, maar je verdedigers tellen nu zwaarder mee dan eerst.'],
    ['⏰', 'Spanning in de slotfase', 'Wie in de laatste tien minuten achter staat, gooit alles naar voren. Dat geeft meer kansen, maar ook ruimte voor de tegenstander.'],
    ['📈', 'Vorm telt mee', 'In de competitie tellen je laatste drie wedstrijden een klein beetje mee: elke zege maakt je ploeg 1% sterker, elke nederlaag 1% zwakker.'],
    ['💡', 'Waarom deze uitslag?', 'Onder elke nieuwe wedstrijd staat in een zin waar het op aankwam: wie de betere kansen kreeg en of dat ook de uitslag werd.']
    ] },
    { titel: 'De academie en een krant met rubrieken', datum: '8 december', punten: [
    ['🎓', 'De academie', 'In je clubhuis staat nu een academie. Stuur er een speler heen: hij is ' + R.academieDagen + ' dagen niet beschikbaar en komt ' + R.academiePlus + ' beter terug. Dat kost ' + R.academiePrijs + ' munten. Er kan een speler tegelijk heen, vanaf niveau 3 twee.'],
    ['🏗️', 'Academie uitbouwen', 'Met niveau 1 train je spelers tot kwaliteit ' + R.academieTot[1] + '. Bouw je academie uit en je kunt ook betere spelers sturen, tot kwaliteit ' + R.academieTot[R.academieMax] + '.'],
    ['🗞️', 'Krant met rubrieken', 'Bovenaan de krant kies je een rubriek. De speler, het elftal en de grafiek van de week staan altijd op de voorpagina, zodat je ze niet hoeft te zoeken.'],
    ['🏆', 'Loting van de Kerstbeker', 'De loting is spannender: je ziet eerst uit welke divisie een club komt en hoe hij ervoor staat, daarna pas de naam en de poule.']
    ] },
    { titel: 'Kijken als in het stadion', datum: '7 december', punten: [
    ['📋', 'Opstellingen en cijfers', 'Voor de aftrap zie je beide opstellingen. Na het eindsignaal komt de man van de wedstrijd in beeld, en naast het veld staan de cijfers van alle spelers.'],
    ['⚽', 'Nieuwe momenten', 'Een een-tweetje, een steekpass, een schot van afstand, een verdediger die een schot blokt en een scrimmage voor het doel. Spelers komen rustiger op gang en remmen af.'],
    ['👆', 'Spring naar een moment', 'Klik in het verslag op een regel en je ziet dat moment terug. In de krant staat bij een goal de knop Bekijk deze goal.'],
    ['⌨️', 'Sneller bedienen', 'Onder de scorebalk staat wie er scoorde. Spatie is pauze, de pijltjes spoelen en F is volledig scherm. De overige knoppen staan onder Meer.']
    ] },
    { titel: 'De herhaling als op tv', datum: '7 december', punten: [
    ['📺', 'Kijken als op tv', 'In de herhaling zie je nu een scorebalk met een lopende klok, en onderin staat commentaar bij wat er gebeurt. Een goal zie je nog een keer vertraagd, met een gele lijn langs het schot.'],
    ['⏱️', 'Samenvatting', 'Weinig tijd? Klik onder het veld op Samenvatting. Dan zie je in ongeveer een minuut alle goals en de mooiste momenten.'],
    ['⚽', 'Echter voetbal', 'Spelers lopen zich vrij, dekken hun man en geven vaker een korte pass. Soms gaat iemand met een actie langs zijn tegenstander.'],
    ['📊', 'Cijfers in de rust', 'Bij de rust en na het eindsignaal komt er een bord in beeld met de stand, het balbezit, de schoten en de kaarten.']
    ] },
    { titel: 'Iedereen kan meedoen', datum: '7 december', punten: [
    ['💪', 'Underdogbonus', 'Win of speel gelijk tegen een ploeg die duidelijk sterker is. Dan krijg je extra munten: hoe groter het verschil, hoe meer. Bij winst komen er ook extra supporters.'],
    ['📈', 'Inhaalregeling', 'Is je elf veel zwakker dan die van je klasgenoten? Dan koop je spelers op de transfermarkt met korting, en groeit je zwakste basisspeler door je goede antwoorden.'],
    ['🤝', 'Altijd kopen en huren bij klasgenoten', 'Een speler van een andere club kopen of huren kan nu altijd, ook als de transfermarkt dicht is. Huren kan ook voor de rest van het seizoen.'],
    ['📰', 'Transfernieuws', 'Na de veilingen en na elke koop tussen klasgenoten staat er meteen een artikel in de krant, over de bijzonderste transfer.'],
    ['🛒', 'Markt halverwege langer open', 'Halverwege het seizoen is de transfermarkt nu ' + R.middenRondes + ' speelrondes open.']
    ] },
    { titel: 'Nieuw in de krant', datum: '6 december', punten: [
    ['🗞️', 'Een nieuwe voorpagina', 'Bovenaan de krant staat nu Deze week in 30 seconden: de drie belangrijkste dingen van de ronde in een paar zinnen. Elke krant heeft een editienummer.'],
    ['✏️', 'Cartoon van de week', 'Elke ronde tekent de krant het gekste moment: een gemiste strafschop, een rode kaart, een winnende goal in de laatste minuten of een grote uitslag.'],
    ['📊', 'Grafiek van de week', 'Elke ronde een andere grafiek: wie schoot het best raak, wie steeg en zakte in de stand, en hoe sterk elke aanval en verdediging is. Met een grafiekvraag voor extra munten.'],
    ['📖', 'Moeilijke woorden', 'Woorden met een stippellijn eronder kun je aantikken. Je ziet dan wat ze betekenen, zoals doelsaldo, degradatie of balbezit.'],
    ['🔊', 'Voorlezen', 'Bij elk artikel staat een knop Lees voor. De computer leest het artikel dan hardop voor.'],
    ['🗂️', 'Eerdere kranten', 'Met Eerdere kranten blader je terug naar de krant van vorige speelrondes.']
    ] },
    { titel: 'Seizoensdoel en seizoensoverzicht', datum: '6 december', punten: [
    ['🎯', 'Seizoensdoel', 'Kies in je clubhuis wat je dit seizoen wilt bereiken: kampioen, bij de bovenste twee, in de bovenste helft of handhaven. Een strook laat zien waar je staat en waar je doel ligt. Haal je het, dan krijg je munten. Kiezen kan tot en met speelronde ' + R.doelTot + '.'],
    ['📜', 'Seizoensoverzicht', 'Na het seizoen zie je je eindplek, punten, doelpunten, topscorer, grootste zege en duurste aankoop, vergeleken met vorig seizoen. Bij de clubgeschiedenis kun je het terugzien.'],
    ['⚡', 'Snel je opstelling kiezen', 'Heb je opstellingen bewaard, dan kies je ze nu ook in je clubhuis bij je volgende wedstrijd. Eén klik en hij staat klaar.'],
    ['🎶', 'Goaltunes met golfje', 'Bij elke goaltune zie je een golfje van het geluid. Als je luistert, loopt het mee.']
    ] },
    { titel: 'Gemiddelden, vorm en bewaarde opstellingen', datum: '6 december', punten: [
    ['📈', 'Gemiddelde van je spelers', 'Bij je opstelling zie je de gemiddelde kwaliteit van je basis, per linie en van je hele selectie. Staat er iemand in die niet kan spelen, dan zie je ook het gemiddelde zonder hem.'],
    ['🆚', 'Hoe sterk is de tegenstander?', 'Stuur je een scout, dan schat hij hoe sterk de volgende club is. Hoe beter je scout, hoe preciezer de schatting.'],
    ['🔁', 'Wie kan er beter staan?', 'Klik een speler aan en je ziet wie er ook op die plek kan staan, met kwaliteit, fitheid en het verschil. Met een klik wissel je. Je assistent waarschuwt ook als een linie veel zwakker is dan de rest.'],
    ['💾', 'Opstellingen bewaren', 'Bewaar tot drie opstellingen met een eigen naam, bijvoorbeeld Thuis sterk. Met een klik zet je er een neer, met formatie, basis en tactiek.'],
    ['🔥', 'Vorm', 'Je laatste vijf uitslagen staan bij je opstelling, met een lijntje dat laat zien hoe sterk je basis per wedstrijd was.']
    ] },
    { titel: 'Tactiek uitgelegd en langere goaltunes', datum: '5 december', punten: [
    ['🧭', 'Kies een plan', 'Bij je opstelling staan nu kant-en-klare plannen: In balans, Bus parkeren, Counteren, Balbezit en Vol gas. Eén klik en je tactiek staat goed, met uitleg wanneer het plan werkt. Daarna kun je nog zelf schuiven.'],
    ['📊', 'Wat je tactiek doet', 'Meters laten zien wat je tactiek doet met je kansen, de kansen van de tegenstander, je balbezit, de vermoeidheid en de kaarten. Op het veld schuiven je spelers mee en pijlen laten zien hoe je aanvalt.'],
    ['⚔️', 'Sterk en zwak tegen', 'Bij elke keuze staat waar hij sterk en zwak tegen is. Lange ballen zijn bijvoorbeeld sterk tegen een hoge linie. Heeft je scout een rapport, dan kun je de tip van je assistent in één klik overnemen.'],
    ['🔎', 'Waarom deze uitslag?', 'Na de wedstrijd zie je waar de schoten van jou en van de tegenstander vandaan kwamen, hoeveel grote kansen er waren en wanneer ze vielen.'],
    ['🎶', 'Goaltunes', 'De goaltunes duren langer, met gejuich van de tribune eronder. Er zijn drie nieuwe technotunes: Hoogspanning, Stroomstoot en Neonnacht.']
    ] },
    { titel: 'Blessures, goaltunes en medische staf', datum: '5 december', punten: [
    ['🏥', 'Medische staf', 'In je clubhuis kun je een medische staf inhuren: een fysiotherapeut, een clubarts en uiteindelijk een medisch centrum. Je spelers herstellen sneller hun fitheid en blessures duren korter. Je hebt de staf meteen, zonder bouwtijd.'],
    ['🩹', 'Blessures', 'Na een competitiewedstrijd kan een speler geblesseerd raken. Hij ligt dan een paar dagen uit de roulatie en speelt niet. Spelers die moe zijn, raken vaker geblesseerd. Je ziet het aan een rood kruisje bij de speler.'],
    ['🎵', 'Goaltune', 'Kies bij Club een eigen deuntje voor als jouw club scoort. Je hoort het in de herhaling, als het geluid aanstaat. Luister eerst, en koop daarna de tune die bij je club past.'],
    ['🟨', 'Kaart en vrije trap', 'Na een kaart krijgt de andere ploeg nu altijd een vrije trap. Was het een verdediger of de keeper, dan wordt het soms een strafschop.'],
    ['💪', 'Zwaardere wedstrijden', 'Een wedstrijd kost meer fitheid, vooral als je hoog druk zet. Wissel dus slim, of zorg voor een medische staf. Training, het stadion en het trainingscomplex zijn ook wat duurder geworden.']
    ] },
    { titel: 'Bieden, huren en nieuwe spelers', datum: '5 december', punten: [
    ['🤝', 'Bod doen bij andere clubs', 'Zit er bij een andere club uit je divisie een speler die je wilt hebben? Ga naar Transfers en doe een bod. De andere club zegt ja, nee of doet een tegenbod. Je munten gaan opzij tot er een antwoord is. Zegt de club nee of komt er binnen een dag geen antwoord, dan krijg je ze terug. Bieden kan alleen als de transfermarkt open is.'],
    ['📅', 'Spelers huren', 'Je kunt een speler ook huren, voor 3, 7 of 14 dagen of voor de rest van het seizoen. Kopen en huren bij andere clubs kan altijd, ook als de transfermarkt dicht is. Je kiest zelf hoeveel munten je biedt. Een gehuurde speler kun je niet verkopen, en als de huur voorbij is, gaat hij terug naar zijn club. Na 7 dagen mag je hem ook eerder terugsturen, maar de huur krijg je dan niet terug.'],
    ['⚽', 'Bijna 300 nieuwe spelers', 'Er zitten bijna 300 nieuwe spelers in het spel, vooral bekende namen van de laatste vijftien jaar. Je komt ze tegen op de transfermarkt en bij de computerclubs.'],
    ['🥅', 'Oefenwedstrijd: verlenging of strafschoppen', 'Speel je gelijk in een oefenwedstrijd, dan kies je vooraf of er verlenging komt of meteen strafschoppen. Beide oefenwedstrijden van de dag kun je terugkijken.']] },
    { titel: 'Clubbaas 1.0', datum: '4 december', punten: [
    ['🏷️', 'Nieuwe veiling', 'Elke speler op de veiling heeft een eigen kaart: wie het hoogst biedt, de laatste biedingen en wat hij voor jouw elftal betekent. Met de knoppen kies je snel een bedrag, en je ziet meteen hoeveel munten je overhoudt. Ben je overboden, dan zie je dat in het rood.'],
    ['🧭', 'Alles op vijf plekken', 'Alles staat nu op vijf plekken: Clubhuis, Vragen, Team, Competitie en Club. Onder Team vind je de opstelling en transfers, onder Competitie de stand, wedstrijden en bekers, onder Club de krant, de erelijst en je tenue.'],
    ['📱', 'Beter op je telefoon', 'Op je telefoon staan de vijf plekken nu onderaan in beeld, binnen bereik van je duim. Een stip laat zien waar iets te doen is.'],
    ['🔔', 'Labels die zeggen waarom', 'Moet je ergens heen? Dan staat er een label op de knop, zoals "voorspellen" of "nieuwe krant". Zo zie je meteen wat er te doen is.'],
    ['🏠', 'Nieuw clubhuis', 'Bovenaan zie je wat je nu kunt doen, je volgende wedstrijd en hoe je elftal ervoor staat: hoe sterk, hoe fit en wie er geschorst is.'],
    ['❓', 'Zo werkt het', 'Klik op je munten of op de seizoensbalk. Je ziet dan waar je munten mee verdient en wat er deze week nog gebeurt.'],
    ['📋', 'Opstelling', 'Kies je formatie in een lijst. Naast het veld zie je hoe fit je elftal is bij de aftrap.'],
    ['📊', 'Stand in tabbladen', 'Stand, uitslagen, het seizoen en je eigen programma staan nu elk in een eigen tabblad.'],
    ['🏆', 'Bekers per ronde', 'Kies een beker en een ronde. Bovenaan zie je jouw weg door de Klassenbeker: tegen wie je speelde en hoe het afliep.'],
    ['📰', 'Krant met lees verder', 'Artikelen zijn eerst kort. Klik op Lees verder voor het hele stuk en de leesvraag.'],
    ['🎨', 'Kleurencombinaties', 'Bij je tenue kies je met een klik uit kant-en-klare combinaties. Zelf kleuren kiezen kan nog steeds.'],
    ['👕', 'Spelers in jouw clubkleuren', 'Je spelers hebben nu de kleuren en het patroon van je thuistenue: bij de opstelling, in je selectie, in het clubhuis en tijdens de wedstrijd. De keeper is geel, net als het keepersshirt. Verander je je tenue, dan veranderen je spelers mee. Op het tenue zelf staat nu ook je clublogo.']] },
    { titel: 'Leren, de krant en de tijdlijn', datum: '4 december', punten: [
    ['🏋️', 'Trainingskamp', 'Beantwoord ' + R.kampReeks + ' vragen op rij goed: je hele selectie krijgt een dag herstel extra. Dat kan een keer per dag.'],
    ['🎯', 'Zwakke plek', 'Bij de vragen zie je welk onderwerp vaak fout gaat. Oefen het met ' + R.zwakSet + ' vragen en verdien dubbele munten.'],
    ['🔁', 'Play-offs', 'De nummers 3 en 4 van onderen spelen na het seizoen tegen de nummers 3 en 4 van de divisie eronder. Wie wint, speelt in de hogere divisie.'],
    ['📖', 'Leesvraag in de krant', 'Onder elk verslag staat een vraag over de tekst. Lees goed: een goed antwoord levert ' + R.leesGoed + ' munten op.'],
    ['⭐', 'Man van de wedstrijd', 'Na elke wedstrijd krijgt de beste speler een cijfer. Je ziet hem in de krant en in je nieuws.'],
    ['✍️', 'Column van Toon Kraak', 'Elke week schrijft oud-trainer Toon Kraak wat hij van jouw divisie vindt.'],
    ['📸', 'Foto van de week', 'Het mooiste doelpunt van de week, vastgelegd in de krant.'],
    ['🗳️', 'Lezersvraag', 'Stem in de krant op vragen als wie er kampioen wordt. De uitslag staat in de volgende krant.'],
    ['🧭', 'Tijdlijn', 'Op de erelijst staat nu de hele geschiedenis van je club op een lijn: seizoenen, promoties, prijzen en je duurste aankoop.']] },
    { titel: 'Persconferentie, supporters en erelijst', datum: '3 december', punten: [
    ['🎤', 'Persconferentie', 'Na elke competitiewedstrijd wil de pers weten wat je ervan vindt. Kies in het clubhuis uit drie blokken een zin. Je reactie komt in de krant.'],
    ['📣', 'Supporters', 'Je club heeft nu supporters. Winnen trekt nieuwe fans, verliezen kost er een paar. Is je stadion vol, dan is het uitverkocht. Misschien tijd voor een grotere tribune?'],
    ['⭐', 'Talenten groeien door vragen', 'Je talenten worden beter door te spelen én door goede antwoorden. Na elke ' + R.jeugdVraagPer + ' goede antwoorden gaat er een talent een punt omhoog. Ze kunnen doorgroeien tot 76 à 84.'],
    ['📰', 'Een nieuwe krant', 'Verslagen met een verhaal, een vooruitblik op de topper, transfernieuws, de cijfers van de ronde, een kader over jouw club en elke week het elftal van de week.'],
    ['🏆', 'Erelijst', 'Je prijzenkast, clubrecords, geschiedenis en prestaties staan nu op een eigen pagina. Zie je grootste zege, je langste zegereeks en je topscorers aller tijden.'],
    ['📅', 'Mijn programma', 'Competitie, Klassenbeker en Kerstbeker staan nu in één lijst, op datum.'],
    ['🧩', 'Nieuwe opstellingen', 'Probeer 4-4-2 ruit, 4-2-2-2, 4-3-1-2 of 3-4-2-1.']] }];
  function updateLijst(punten){ return '<ul>' + punten.map(function(p){ return '<li' + (p[3] ? ' class="groot"' : '') + '><span aria-hidden="true">' + ic(p[0], p[4], 24) + '</span><div><b>' + esc(p[1]) + '</b><p>' + esc(p[2]) + '</p></div></li>'; }).join('') + '</ul>'; }
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-szov]'); if (!b || !club) return; var g = (club.geschiedenis || []).filter(function(x){ return x.seizoen === +b.getAttribute('data-szov'); })[0]; if (g) szOverzicht(g); });
  function watIsNieuw(altijd){
    if ((!altijd && ls('cb-update') === updateNu().id) || document.getElementById('cbUpdate')) return;
    var d = document.createElement('dialog');
    d.id = 'cbUpdate'; d.className = 'cb-update'; d.setAttribute('aria-labelledby', 'cbUpdateKop');
    d.innerHTML = '<p class="cb-update-sub">update</p><h2 id="cbUpdateKop">' + esc(updateNu().titel || 'Nieuw in Clubbaas') + '</h2>' + (updateNu().beeld || '') + updateLijst(updateNu().punten) + roadmapRegel() +
      '<details class="cb-eerder"><summary>Eerdere updates</summary>' + eerderNu().map(function(u){ return '<h3>' + esc(u.titel) + ' <span>' + esc(u.datum) + '</span></h3>' + updateLijst(u.punten); }).join('') + '</details>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-koraal" data-update="rondleiding">Laat het me zien</button><button type="button" class="cb-knop cb-rand" data-update="dicht">Sluiten</button></div>';
    document.body.appendChild(d);
    var laatste = updateNu().id, dicht = function(){ ls('cb-update', updateNu().id); if (d.open) d.close(); d.remove(); };
    d.addEventListener('cancel', function(){ ls('cb-update', updateNu().id); setTimeout(function(){ d.remove(); naKaartje(); }, 0); });
    d.addEventListener('click', function(e){
      var b = e.target.closest('[data-update]'); if (!b && e.target === d){ dicht(); naKaartje(); return; } if (!b) return;
      dicht();
      /* (2.1) bij het Clubatelier is Laat het me zien het atelier zelf, bij de andere updates de rondleiding */
      if (b.getAttribute('data-update') === 'rondleiding'){ if (laatste === 'u2.1' && atelierKan()) naar('club'); else rondleiding(); }
      else naKaartje();
    });
    d.showModal();
    var eerste = d.querySelector('[data-update="dicht"]'); if (eerste) eerste.focus({ preventScroll: true }); d.scrollTop = 0;
  }
  function laad(){
    /* de eerste keer: het antwoord dat de pagina in de kop al heeft opgevraagd, terwijl de scripts nog laadden */
    var eerst = window.CBVOOR; window.CBVOOR = null;
    return (eerst || api('?licht=1')).then(function(j){
      if (j._status === 401){ metCss(tekenInloggen); return; }
      if (j.nieuw){ metCss(tekenNieuw); metBij(['avatar', 'geluid'], function(){}); return; }
      if (!j.club && !cssVol && !laad.css){ laad.css = true; return new Promise(function(k){ metCss(k); }).then(laad); }   /* geen verbinding: nog een keer, met de volledige opmaak */
      if (!j.club){ $('cbStart').hidden = false; $('cbStart').innerHTML = '<div class="cb-kaart cb-nieuw"><h2>Even geen verbinding</h2><p>' + esc(j.fout || 'Probeer het zo nog eens.') + '</p></div>'; $('cbInhoud').hidden = true; return; }
      club = j.club; liga = j.liga; if (liga && !liga.krant && krantNu && krantNu.div === liga.div && krantNu.t === liga.krantT) liga.krant = krantNu.art; zetLiga(); hierStempel = (liga && liga.s) || null; hierNieuw = false; klokVerschil = (club.nu || Date.now()) - Date.now(); opst = null; tenue = null; marktLijst = null; zetGezienStart();
      volgendeOphalen = liga && liga.volgende ? liga.volgende + 90000 : 0;
      $('cbStart').hidden = true; $('cbInhoud').hidden = false;
      /* (r2) welk venster dit bezoek vanzelf opent; een nieuwe club begint zonder updatevenster */
      if (laad.venster == null){ if (!ls('cb-update') && club.gemaakt && nu() - club.gemaakt < 14 * 864e5) ls('cb-update', updateNu().id); laad.venster = eersteVenster(); laad.vensterAf = !laad.venster; }
      tekenBalk(); aftrapCheck();
      var s = ls('cb-scherm'); naar(SCHERMEN.some(function(x){ return x[0] === s; }) ? s : 'huis', 'stil');
      /* na het eerste beeld: de schermen die later laden alvast ophalen, zodat een klik niet hoeft te wachten */
      if (!laad.later){ laad.later = true; /* (snel, stap 5 en 6) eerst de volledige opmaak en de gezichtjes, dan de rest */ metCss(function(){}); metBij(['avatar'], function(){ (window.requestIdleCallback || function(f){ return setTimeout(f, 1200); })(function(){ metBij(['schema', 'rekenmachine', 'topo', 'geluid'], function(){}); later(function(){ if (kan('2.2')) metUitleg(function(){}); if (spoiler('competitie') || spoiler('beker')) metSpeler(function(){}); }); }, { timeout: 1500 }); }); versieKijk(); lijnOpen(); }
      /* (r2) maar een venster vanzelf per bezoek (zie eersteVenster); de rest staat als kaartje in Wat nu?. De rondleiding
         start niet meer vanzelf: een nieuwe club vindt hem in Wat nu?, iedereen via 'rondleiding' en Zo werkt het. */
      if (!laad.cadeau){ laad.cadeau = true;
        var v0 = laad.venster, af0 = function(){ laad.vensterAf = true; }, straks = function(f, ms){ setTimeout(function(){ metCss(f); }, ms); };
        if (v0 === 'trailer') straks(function(){ af0(); trailerOpen(); }, 500);   /* ook op Vragen of Wedstrijden: de pagina is net open, er loopt nog niets */
        else if (v0 === 'welkom') straks(function(){ af0(); welkomAuto(); }, 1500);
        else if (v0 === 'cadeau') straks(function(){ af0(); cadeauAuto(); }, 1400);
        else if (v0 === 'szov') straks(function(){ af0(); if (scherm !== 'vragen' && scherm !== 'wedstrijd') szOverzicht(); else naKaartje(); }, 700);
        else if (v0 === 'update') straks(function(){ af0(); if (scherm !== 'vragen' && scherm !== 'wedstrijd') watIsNieuw(); else naKaartje(); }, 700);
      }
    });
  }
  var veilHaal = false, veilGehaald = 0;
  /* gaat er een update open terwijl de pagina open staat, dan haalt hij alles een keer opnieuw op. Een paar tellen later, en niet
     iedereen tegelijk: dan is de update op de server ook open */
  var updZien = null, updOp = 0;
  setInterval(function(){
    if (!club) return;
    var t = nu(), updId = updateNu().id;
    /* stond Clubbaas al open toen het 08.00 uur werd? Dan opent de trailer zodra het clubhuis in beeld staat */
    if (laad.vensterAf && !laad.trailer && trailerNieuw() && (laad.venster === 'trailer' || t - C.TRAILER.van < 30 * 60000) && trailerVrij()){ laad.trailer = true; trailerOpen(); }
    /* (2.3) wacht er een huldiging, of (2.2) kwam er een speler bij: niet tijdens een vraag of wedstrijd, en niet over een ander venster heen */
    if (laad.vensterAf && club.hulde && club.hulde.length && scherm !== 'vragen' && scherm !== 'wedstrijd') later(function(L){ if (L.huldeVanzelf) L.huldeVanzelf(); });
    if (laad.vensterAf && club.nieuwe && club.nieuwe.length && scherm !== 'vragen' && scherm !== 'wedstrijd') later(function(L){ if (L.nieuweSpeler) L.nieuweSpeler(); });
    if (updZien !== updId){ if (updZien !== null) updOp = t + 1500 + Math.random() * 6000; updZien = updId; }
    /* slotfase van een veiling: elke 10 seconden de stand ophalen, zodat je een bod en een verlenging meteen ziet */
    if (scherm === 'transfers' && !veilHaal && document.visibilityState === 'visible' && t - veilGehaald > 10000 && veilLijst.some(function(v){ return !v.klaar && v.eind - t < 15 * 60000 && v.eind - t > -60000; })){
      veilHaal = true; veilGehaald = t;
      api('/markt').then(function(j){
        veilHaal = false;
        var nieuw = j.veilingen || [], sleutel = function(l){ return l.map(function(v){ return v.id + v.bod + v.eind + v.klaar + v.doorNaam; }).join(); };
        if (sleutel(nieuw) === sleutel(veilLijst) || scherm !== 'transfers') return;
        /* wat je al hebt ingetypt, blijft staan */
        var getypt = {}; veilLijst.forEach(function(v){ var el = $('cbBod_' + v.id); if (el && document.activeElement === el) getypt[v.id] = el.value; });
        veilLijst = nieuw; marktLijst = j.spelers || marktLijst; tekenTransfers();
        Object.keys(getypt).forEach(function(id){ var el = $('cbBod_' + id); if (el){ el.value = getypt[id]; el.focus(); } });
      }, function(){ veilHaal = false; });
    }
    document.querySelectorAll('[data-eind]').forEach(function(el){ el.textContent = duur(+el.getAttribute('data-eind') - t); });
    var a = $('cbAftel'); if (a && liga) a.textContent = duur((+a.getAttribute('data-t') || liga.volgende) - t);   /* (v771) de tijd van de wedstrijd op de kaart, ook als dat een bekerwedstrijd is */
    var jt = $('cbJobTijd'), jb = club.jobs.filter(function(x){ return x.id === versnelJob; })[0]; if (jt && jb) jt.textContent = duur(jb.eind - t);
    /* is er een training klaar of een wedstrijd gespeeld: opnieuw ophalen (niet midden in een vraag of herhaling) */
    var klaar = club.jobs.some(function(j){ return j.eind <= t; }) || (volgendeOphalen && t > volgendeOphalen) || hierNieuw;
    var typt = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (updOp && t > updOp && scherm !== 'vragen' && !kijktWed() && !typt && !laad.bezig && !document.querySelector('.cb-lot, dialog[open], .cp-bordlaag') && !(window.ATELIER && ATELIER.isOpen())){
      updOp = 0; laad.bezig = true; var updKlaar = function(){ laad.bezig = false; }; laad().then(updKlaar, updKlaar); return;
    }
    if (klaar && scherm !== 'vragen' && !kijktWed() && !typt && !document.querySelector('.cb-lot') && !laad.bezig){ laad.bezig = true; volgendeOphalen = 0; /* een seintje van de directe lijn: ook de voorstellen opnieuw ophalen (die bewaart de pagina los, in vsData), en zeggen als er een nieuw voorstel voor je is binnengekomen */ var sein = hierNieuw, vsVoor = liga && liga.vs ? (liga.vs.in || 0) + (liga.vs.tegen || 0) : 0; hierNieuw = false; if (sein) vsData = null; laad().then(function(){ laad.bezig = false; if (!sein) return; var vsNa = liga && liga.vs ? (liga.vs.in || 0) + (liga.vs.tegen || 0) : 0; if (vsNa > vsVoor) melding(vsNa - vsVoor === 1 ? 'Er is een nieuw transfervoorstel voor je. Kijk bij Transfers.' : 'Er zijn nieuwe transfervoorstellen voor je. Kijk bij Transfers.'); }); }
  }, 1000);
  /* elke 30 seconden: je bent online, en de server geeft een kenmerk. Verandert dat (een wedstrijd gespeeld, de loting,
     een uitnodiging voor een oefenwedstrijd), dan haalt de pagina alles opnieuw op, zodra je niet midden in iets zit */
  var hierStempel = null, hierNieuw = false;
  /* (snel, stap 10) staat de directe lijn open, dan meldt die alles al en is een vraag per vijf minuten genoeg. Zonder lijn elke halve
     minuut, en ook van twee minuten voor tot acht minuten na een aftrap of loting: de server zet de loting pas in gang als iemand vraagt. */
  var hierGoed = 0, hierMoment = 0;
  function hierNodig(t, open, goed, momenten){
    return !open || t - goed >= 5 * 60000 - 1000 || momenten.some(function(m){ return m && t - m > -2 * 60000 && t - m < 8 * 60000; });
  }
  function hierMomenten(){
    var t = nu(), l = liga || {}, ks = kerstStraks(), m = [hierMoment, l.volgende, l.tegen && l.tegen.tijd, l.beker && l.beker.volgende, l.kerst && l.kerst.volgende, ks && ks.loting, l.lente ? l.lente.volgende : C.lenteAan(t) ? C.lenteT('loting') : 0];
    /* na de aftrap staat de volgende ronde er al: onthoud de vorige */
    m.forEach(function(x){ if (x && x > hierMoment && x - t < 2 * 60000) hierMoment = x; });
    return m;
  }
  function hier(zeker){
    if (!club || document.visibilityState !== 'visible' || bordModus) return;
    if (zeker !== true && !hierNodig(nu(), lijn && lijn.readyState === 1, hierGoed, hierMomenten())) return;
    /* zonder directe lijn (die meldt een nieuwe versie zelf, zie lijnOpen): af en toe zelf kijken */
    if (!lijn || lijn.readyState !== 1) versieKijk(600000);
    api('/hier', {}).then(function(j){ if (!j || typeof j.s !== 'string' || !j.s) return; hierGoed = nu(); aftrapKijk(j.s); if (hierStempel !== null && j.s !== hierStempel) hierNieuw = true; hierStempel = j.s; });
  }
  setInterval(hier, 30000);
  /* De directe lijn met de server: een WebSocket waarover alleen een seintje komt dat er voor jouw club iets veranderd is
     (een bod, een antwoord, een huur, een uitnodiging, een speelronde). De pagina haalt dan alles opnieuw op zodra je
     niet midden in iets zit (de klok hierboven). Een seintje vlak na je eigen actie slaan we over: dat scherm is al bij.
     Valt de lijn weg, dan probeert de pagina het opnieuw, steeds wat later; /hier blijft het vangnet. */
  var lijn = null, lijnWacht = 2000, lijnT = 0, lijnOoit = false;
  function lijnOpen(){
    if (bordModus || lijn || !club || !('WebSocket' in window)) return;
    var w;
    try { w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/clubbaas/live?weg=' + (document.visibilityState === 'visible' ? 0 : 1) + (TEST ? '&test=' + TEST : '')); } catch (e){ return; }
    lijn = w;
    /* bij een nieuwe versie van de site herstart de server en valt elke lijn weg: is hij er weer, dan kijken we welke versie er staat */
    w.onopen = function(){ lijnWacht = 2000; hier(true); if (lijnOoit){ versieKijk(); setTimeout(versieKijk, 60000); } lijnOoit = true; };
    w.onmessage = function(e){
      var t = String(e.data || '');
      if (t.charAt(0) === 'o'){ try { statusZet(JSON.parse(t.slice(1))); } catch (f){} return; }
      if (t.charAt(0) === 'v'){ try { voorspelZet(JSON.parse(t.slice(1))); } catch (f){} return; }
      if (t.charAt(0) !== 'n') return;
      var s = t.slice(1);
      if (Date.now() - eigenT < 4000){ if (s) hierStempel = s; return; }
      if (s && s === hierStempel) return;
      /* een speelronde of loting raakt iedereen tegelijk: dan niet allemaal in dezelfde tel ophalen */
      var kop = function(x){ return String(x || '').split('|').slice(0, 5).join('|'); };
      aftrapKijk(s);
      if (s && kop(s) !== kop(hierStempel)) setTimeout(function(){ hierNieuw = true; }, Math.random() * 4000); else hierNieuw = true;
    };
    w.onclose = function(){ if (lijn === w) lijn = null; clearTimeout(lijnT); lijnT = setTimeout(lijnOpen, lijnWacht); lijnWacht = Math.min(60000, lijnWacht * 2); };
    w.onerror = function(){ try { w.close(); } catch (e){} };
  }
  setInterval(function(){ if (lijn && lijn.readyState === 1 && document.visibilityState === 'visible') try { lijn.send('p'); } catch (e){} }, 45000);
  /* de server weet zo of je tabblad in beeld is: alleen dan sta je bij de anderen op online */
  document.addEventListener('visibilitychange', function(){ if (lijn && lijn.readyState === 1) try { lijn.send(document.visibilityState === 'visible' ? 'z' : 'w'); } catch (e){} });
  /* een club van je divisie gaat online of weg: het bolletje in de stand springt meteen om */
  var STATUSTITEL = { online: 'nu online', recent: 'het afgelopen uur online', weg: 'langer dan een uur weg' };
  /* (v729) een andere club voorspelde: de telling van die wedstrijd komt over de lijn en het scherm tekent kort daarna opnieuw */
  var voorspelWacht = 0;
  function voorspelZet(x){
    var v = liga && liga.voorspel; if (!x || !v || v.ronde !== x.r || !x.n || x.n.length !== 3) return;
    var w = v.wedstrijden.filter(function(y){ return y.i === x.i; })[0]; if (!w) return;
    w.n = x.n;
    clearTimeout(voorspelWacht);
    voorspelWacht = setTimeout(function(){
      if (document.querySelector('dialog[open]')) return;
      if (kan('2.2') && window.CBCOMP && (scherm === 'stand' || scherm === 'wedstrijd')){ window.CBCOMP.stil(scherm); return; }
      if (scherm === 'stand'){
        var f = document.activeElement, sel = f && f.getAttribute && f.getAttribute('data-vsp') != null ? '[data-vsp="' + f.getAttribute('data-vsp') + '"][data-k="' + f.getAttribute('data-k') + '"]' : '';
        tekenStand();
        if (sel) setTimeout(function(){ var n = document.querySelector(sel); if (n) n.focus({ preventScroll: true }); }, 0);
      } else if (scherm === 'krant' && !voorleesSleutel && krantEditie == null) tekenKrant();
    }, 700);
  }
  function statusZet(x){
    if (!x || !x.n || !STATUSTITEL[x.s]) return;
    [liga].concat(Object.keys(kijkData || {}).map(function(k){ return kijkData[k]; })).forEach(function(l){ ((l && l.clubs) || []).forEach(function(c){ if (c.naam === x.n && !c.jij) c.status = x.s; }); });
    document.querySelectorAll('.cb-status[data-stn]').forEach(function(el){
      if (el.getAttribute('data-stn') !== x.n) return;
      el.className = 'cb-status ' + x.s; el.title = STATUSTITEL[x.s];
    });
  }
  /* Samen kijken (v679): is er net een speelronde of bekerronde gespeeld terwijl je pagina openstaat, dan telt een balk af
     naar de eerstvolgende hele minuut. Iedereen die dan kijkt, start de herhaling van zijn eigen wedstrijd op hetzelfde
     moment. Wie op Kijk mee klikt, gaat er bij de aftrap vanzelf heen; wie niets doet en niet midden in iets zit ook.
     Wie een vraag maakt of de balk sluit, blijft waar hij is. Had je club geen wedstrijd, dan verdwijnt de balk. */
  var aftrap = null, aftrapKlok = 0;
  /* is er gespeeld sinds het vorige kenmerk: een speelronde (deel 1), een bekerdag (deel 2) of een ronde van de Kerstbeker
     (het tweede getal van deel 4). Elke gespeelde ronde start de balk een keer, ook als je hem daarna sluit. */
  var aftrapKen = null;
  function aftrapKijk(s){
    if (!s) return;
    var deel = function(x){ var d = String(x || '').split('|'); return [d[1], d[2], (String(d[4] || '').split(':')[1] || '')].join('|'); };
    var nieuw = deel(s), oud = aftrapKen || (hierStempel ? deel(hierStempel) : null);
    aftrapKen = nieuw;
    if (oud && nieuw !== oud) aftrapStart();
  }
  function aftrapTijd(ms){ var x = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); }
  function aftrapWeg(){ aftrap = null; clearInterval(aftrapKlok); var b = $('cbAftrap'); if (b && b.parentNode) b.parentNode.removeChild(b); }
  function aftrapStart(){
    if (bordModus || aftrap || !club) return;
    aftrap = { t: Math.ceil((nu() + 20000) / 60000) * 60000, mee: false, klaar: false };
    aftrapTeken(); clearInterval(aftrapKlok); aftrapKlok = setInterval(aftrapTik, 500);
  }
  function aftrapTeken(){
    if (!aftrap) return;
    var b = $('cbAftrap'), rest = aftrap.t - nu();
    if (!b){
      b = document.createElement('div'); b.id = 'cbAftrap'; b.className = 'cb-aftrap'; b.setAttribute('role', 'status'); document.body.appendChild(b);
      b.addEventListener('click', function(e){
        if (!aftrap) return;
        if (e.target.closest('[data-aftrapweg]')) return aftrapWeg();
        if (e.target.closest('[data-aftrapmee]')){ if (nu() < aftrap.t){ aftrap.mee = true; aftrapTeken(); } else aftrapOpen(); }
      });
    }
    b.innerHTML = '<i class="cb-aftrap-stip" aria-hidden="true"></i><span>' +
      (rest > 0 ? '<b>Aftrap over <span id="cbAftrapTijd">' + aftrapTijd(rest) + '</span></b>' + (aftrap.mee ? 'Je gaat vanzelf naar je wedstrijd als hij begint.' : 'De ronde is gespeeld. Kijk tegelijk met je klas.') : '<b>Je wedstrijd is begonnen</b>Kijk hoe het afloopt.') + '</span>' +
      (rest > 0 && aftrap.mee ? '' : '<button type="button" class="cb-knop cb-koraal" data-aftrapmee="1">' + (rest > 0 ? 'Kijk mee' : 'Kijk nu') + '</button>') +
      '<button type="button" class="cb-aftrap-x" data-aftrapweg="1" aria-label="Deze melding sluiten">&times;</button>';
  }
  function aftrapTik(){
    if (!aftrap) return;
    var rest = aftrap.t - nu();
    if (rest > 0){ var el = $('cbAftrapTijd'); if (el) el.textContent = aftrapTijd(rest); return; }
    if (!aftrap.klaar){ aftrap.klaar = true; if (aftrap.mee || kalm()){ aftrapOpen(); return; } aftrapTeken(); }
    if (rest < -15 * 60000) aftrapWeg();
  }
  function aftrapOpen(){
    aftrapWeg(); laad.bezig = true; hierNieuw = false;
    laad().then(function(){
      laad.bezig = false;
      var n = spoiler('competitie') || spoiler('beker'); if (!n) return;
      wedKeuze = { dag: n.dag, div: n.div, m: n.m }; naar('wedstrijd');
    });
  }
  /* na het ophalen: had je club geen wedstrijd in deze ronde (vrij, of niet meer in de beker), dan is er niets om samen te kijken */
  function aftrapCheck(){ if (aftrap && !aftrap.gezien && !(spoiler('competitie') || spoiler('beker'))) aftrapWeg(); else if (aftrap) aftrap.gezien = true; }
  /* Een nieuwe versie van de site: de pagina merkt het zelf (het versienummer in sw.js) zodra de directe lijn opnieuw
     verbindt of je terugkomt op het tabblad, zonder vaste klok. Hij werkt zich bij op een rustig moment:
     als je van scherm wisselt, als je terugkomt op het tabblad, of na een minuut niets doen. Niet midden in een vraag,
     een wedstrijd, het tenue of een open venster. In de kop staat zolang een knop om het meteen te doen. */
  var versieNu = null, versieNieuw = false, versieT = 0, laatstBezig = Date.now();
  window.VANGNET_INFO = function(){ return 'Clubbaas ' + (versieNu || '?') + ', scherm ' + scherm + (kijkDiv ? ', kijkt bij divisie ' + kijkDiv : '') + (window.CBLATER ? '' : ', late deel nog niet geladen'); };
  function versieKijk(pauze){
    if (bordModus || versieNieuw || Date.now() - versieT < (pauze || 20000)) return;
    versieT = Date.now();
    /* no-cache: de browser vraagt of het bestand veranderd is en haalt het alleen dan opnieuw op (snel, stap 10) */
    fetch('/sw.js', { cache: 'no-cache' }).then(function(r){ return r.ok ? r.text() : ''; }).then(function(t){
      var m = /VERSIE = "(v\d+)"/.exec(t || ''); if (!m) return;
      if (versieNu === null) versieNu = m[1];
      else if (m[1] !== versieNu){ versieNieuw = true; if (club) tekenBalk(); }
    }).catch(function(){});
  }
  function kalm(){
    var typt = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    return scherm !== 'vragen' && !kijktWed() && scherm !== 'club' && !typt && !document.querySelector('dialog[open]') && !document.querySelector('.cb-lot') && !laad.bezig;
  }
  function bijwerken(){ versieNieuw = false; location.reload(); }
  ['pointerdown', 'keydown', 'scroll'].forEach(function(n){ addEventListener(n, function(){ laatstBezig = Date.now(); }, { passive: true, capture: true }); });
  setInterval(function(){ if (versieNieuw && kalm() && document.visibilityState === 'visible' && Date.now() - laatstBezig > 60000) bijwerken(); }, 5000);
  document.addEventListener('visibilitychange', function(){ if (document.visibilityState !== 'visible') return; if (versieNieuw && kalm()) bijwerken(); else versieKijk(120000); });
  /* (snel, stap 10) de server stuurt de cijfers van een antwoord niet elke keer door: wie weggaat na een vraag, laat de rest nog even doorsturen */
  var hierRest = false;
  document.addEventListener('visibilitychange', function(){
    if (document.visibilityState === 'visible') return hier(nu() - hierGoed > 60000);
    if (hierRest && club && !bordModus){ hierRest = false; fetch('/api/clubbaas/hier' + (TEST ? '?test=' + TEST : ''), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"rest":1}', credentials: 'same-origin', keepalive: true }).catch(function(){}); }
  });
  /* (snel, stap 1) Gezichtjes stil op een trage computer. De klasse cb-rustig op html zet het ademen en knipperen uit (clubbaas.css) en het
     volgen van de muis (avatar.js); zonder die klasse verandert er niets. Traag wordt gemeten, niet geraden: drie seconden terwijl er niets
     gebeurt en er gezichtjes in beeld zijn, een keer in het clubhuis en een keer in de opstelling. Per beeld tellen de rekentijd (van het
     begin van het beeld tot na het tekenen) en de tijd tussen twee beelden, allebei de middelste waarde, zodat een hapering niets doet.
     Beide helften moeten traag zijn. Een vaste 30 beelden per seconde (spaarstand) met weinig rekentijd is niet traag.
     De uitkomst blijft een week staan (cb-traag); binnen een bezoek gaat het alleen van bewegen naar stil. */
  var RUSTIG_REKEN = { huis: 3.5, opstelling: 7 }, RUSTIG_BEELD = 45, rustigStand = null, rustigBezig = false, rustigInvoer = 0;
  function rustigAan(){
    document.documentElement.classList.add('cb-rustig');
    /* in een dichtgeklapt stuk (details) rekent de browser de opmaak niet opnieuw uit: een gezichtje daarin bleef onzichtbaar doorademen */
    if (document.getAnimations) document.getAnimations().forEach(function(a){ if (/^av(Adem|Knip)$/.test(a.animationName || '')) a.cancel(); });
  }
  try { rustigStand = JSON.parse(ls('cb-traag') || 'null'); } catch (e){}
  if (!rustigStand || !(Date.now() - rustigStand.t >= 0 && Date.now() - rustigStand.t < 7 * 864e5)) rustigStand = { t: 0 };
  if (rustigStand.traag) rustigAan();
  (function(){ var m = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)'); if (!m) return; if (m.matches) rustigAan(); if (m.addEventListener) m.addEventListener('change', function(){ if (m.matches) rustigAan(); }); })();
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'].forEach(function(n){ addEventListener(n, function(){ rustigInvoer = Date.now(); }, { passive: true, capture: true }); });
  function rustigStil(){ return document.visibilityState === 'visible' && Date.now() - rustigInvoer > 1500 && !document.querySelector('dialog[open], .cb-lot, .cb-druk, .cb-streep') && !laad.bezig; }
  /* gemeten op een snelle pc: 0,9 ms in het clubhuis en 2,8 ms in de opstelling (daar staan meer gezichtjes); 4x vertraagd 4,3 en 12,5 ms */
  function rustigMid(l){ return l.slice().sort(function(a, b){ return a - b; })[l.length >> 1]; }
  /* traag of niet, uit twee rijen getallen in ms: de rekentijd per beeld en de tijd tussen de beelden */
  function rustigTraag(waar, reken, tussen){ return rustigMid(reken) >= RUSTIG_REKEN[waar] || rustigMid(tussen) >= RUSTIG_BEELD; }
  function rustigMeet(waar){
    rustigBezig = true;
    var kan2 = new MessageChannel(), reken = [], tussen = [], t0 = performance.now(), vorig = 0;
    var klaar = function(){ rustigBezig = false; try { kan2.port1.close(); } catch (e){} };
    kan2.port1.onmessage = function(e){ reken.push(performance.now() - e.data); };
    (function beeld(){
      if (scherm !== waar || !rustigStil()) return klaar();   /* er gebeurde iets: later opnieuw */
      var t = performance.now(); if (vorig) tussen.push(t - vorig); vorig = t;
      if (t - t0 < 3000){ kan2.port2.postMessage(t); requestAnimationFrame(beeld); return; }
      klaar(); var h = reken.length >> 1; if (h < 6) return;
      var traag = rustigTraag(waar, reken.slice(0, h), tussen.slice(0, h)) && rustigTraag(waar, reken.slice(h), tussen.slice(h));
      if (!rustigStand.t) rustigStand.t = Date.now(); rustigStand[waar] = [reken, tussen].map(function(l){ return +rustigMid(l).toFixed(1); }); if (traag){ rustigStand.traag = 1; rustigAan(); }
      ls('cb-traag', JSON.stringify(rustigStand));
    })();
  }
  /* mag er nu gemeten worden: het scherm staat stil (ook het balletje is klaar), het late deel is binnen en er is een gezichtje te zien */
  function rustigKijk(){
    if (bordModus || !club || rustigBezig || document.documentElement.classList.contains('cb-rustig')) return;
    if ((scherm !== 'huis' && scherm !== 'opstelling') || rustigStand[scherm] || !window.CBLATER || !rustigStil()) return;
    var p = document.querySelector('.cb-tkpijl'); if (p && scherm === 'opstelling' && p.getCurrentTime && p.getCurrentTime() < 12) return;
    var h = innerHeight; if (![].some.call($('cb-' + scherm).querySelectorAll('.av-alles'), function(a){ var r = a.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < h; })) return;
    rustigMeet(scherm);
  }
  if ('MessageChannel' in window) setInterval(rustigKijk, 2000);
  /* het bord: de wedstrijd van de ronde op het digibord, zonder club. Voor de aftrap een klok; daarna speelt de topper
     vanzelf af, en pas aan het eind zie je de uitslag. */
  var bordLente = null, bordKerst = null, bordLotVanzelf = /[?&]loting=1/.test(location.search);
  var bordModus = /[?&]bord=1/.test(location.search), bordDiv = +((location.search.match(/[?&]div=(\d+)/) || [])[1] || 0), bordGezien = '', bordKlok = 0;
  /* (v732) het vriendentoernooi op het bord: ?bord=1&toernooi=1. Alleen op de dag zelf staat er een knop in de kop. */
  var bordToernooi = /[?&]toernooi=1/.test(location.search), VRIENDDAG = '' /* (v738) verborgen: geen knop op het bord; ?bord=1&toernooi=1 werkt nog */, vriend = null;
  var bordVers = false, bordConf = null, bordAlle = null, bordJ = null, bordVol = false, bordAftrap = 0, bordFase = '', bordPeil = 0, bordVolgende = 0, bordAfSl = '';
  function bordKop(){
    var j = bordJ, kop = $('cbBordKop'); if (!j || !kop) return;
    var n = bordAlle && bordAlle.wedstrijden ? bordAlle.wedstrijden.length : 0;
    kop.innerHTML = '<div><span class="cb-hand">' + (bordConf && bordConf.vriend ? esc(vriend.naam) + ' · ' + esc(vriend.wedstrijden[bordConf.i].ronde) + ', wedstrijd ' + (bordConf.i + 1) + ' van ' + bordConf.lijst.length : bordConf ? 'alle wedstrijden, ' + (bordConf.i + 1) + ' van ' + bordConf.lijst.length : j.topper && j.topper.beker ? esc(j.topper.beker) : 'wedstrijd van de ronde') + '</span><h1>Clubbaas live</h1></div><span class="cb-bord-knoppen">' +
      (bordToernooi ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordConf">' + (bordConf ? 'Stop het toernooi' : 'Schema van het toernooi') + '</button>' : (n > 1 ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordConf">' + (bordConf ? 'Stop alle wedstrijden' : 'Alle wedstrijden (' + n + ')') + '</button>' : '') +
        (kan('2.2') && n ? '<button type="button" class="cb-knop cb-bord-lot" data-bordonthul>Uitslagen onthullen</button>' : '') + bordShows(j) + (C.dagVan(nu()) === VRIENDDAG ? '<a class="cb-knop cb-bord-lot" href="?bord=1&toernooi=1">Vriendentoernooi</a>' : '')) +
      (kan('2.2') && !bordToernooi ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordLees">Samen lezen</button>' : '') +
      elfBordKnop() + '<button type="button" class="cb-knop cb-bord-lot" id="cbBordVol">Volledig scherm</button>' +
      (bordKerst ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordLot">' + bekerIcoon(18, '#F26749') + ' Loting Kerstbeker</button>' : '') + (bordLente ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordLente">' + bekerIcoon(18, '#EA9836', 'lentebeker') + (lotBal() ? ' Verder met de loting' : ' Loting Lentebeker') + '</button>' + (lotBal() ? '<button type="button" class="cb-knop cb-bord-lot" data-lotbegin>Loting vanaf het begin</button>' : '') : '') + (bordLente && bordLente.hulde ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordHulde">' + bekerIcoon(18, '#EA9836', 'lentebeker') + ' Huldiging Lentebeker</button>' : '') +
      (lotAfMoment() ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordLotAf">' + bekerIcoon(18, lotAfLente() ? '#EA9836' : '#F26749', lotAfLente() ? 'lentebeker' : '') + ' Aftellen naar de loting</button>' : '') + '</span>' +
      (j.divisies && j.divisies.length > 1 ? '<label class="cb-bord-div"><select id="cbBordDiv" aria-label="Divisie">' + j.divisies.map(function(d){ return '<option value="' + d + '"' + (d === j.div ? ' selected' : '') + '>' + C.divNaam(d) + '</option>'; }).join('') + '</select></label>' : '<span class="cb-bord-div">' + C.divNaam(j.div) + '</span>');
  }
  /* de shows op weg naar seizoen 2, alleen als ze klaarstaan voor deze divisie */
  function bordShows(j){ var s = j.show || {}; return (trailerAan() ? '<button type="button" class="cb-knop cb-bord-lot" data-updtrailer>Trailer updates</button>' : '') + [['slotdag', 'Slotdag'], ['indeling', 'Nieuwe indeling'], ['trailer', 'Trailer seizoen 2']].filter(function(x){ return s[x[0]]; }).map(function(x){ return '<button type="button" class="cb-knop cb-bord-lot" data-chopen="' + x[0] + '">' + x[1] + '</button>'; }).join(''); }
  /* clubbaas.html?bord=1&show=trailer (of indeling, slotdag) opent de show meteen, met een startknop */
  var bordShow = (location.search.match(/[?&]show=(trailer|indeling|slotdag)\b/) || [])[1] || '';
  var bordBegon = 0;
  /* loopt er op het bord een verse wedstrijd (intro of herhaling)? Dan wacht de aftelling en de volgende wedstrijd (v695: troostfinale voor de finale) */
  function bordLoopt(){ return bordVers && (Date.now() - bordBegon < 25000 || !!(speler2 && speler2.speelt && speler2.t < speler2.totaal)); }
  function bordSpeel(t){
    bordBegon = Date.now();
    wedKeuze = { dag: t.wed.dag, div: t.wed.div, m: t.wed.m };
    $('cbBordWacht').style.display = 'none'; $('cb-wedstrijd').hidden = false; tekenWedstrijd();
  }
  /* de onthulling was gestopt: een knop om verder te gaan, ook op een bord waar niemand is ingelogd */
  function elfBordKnop(){ return elfBord() ? '<button type="button" class="cb-knop cb-bord-lot" data-elfbord>Verder met het Elftal van het jaar</button>' : ''; }
  function bordLaad(eerst){
    bordPeil = Date.now();
    api('/bord' + (bordDiv ? '?div=' + bordDiv : '')).then(function(j){
      if (j._status === 401){ tekenInloggen(); if ($('cbBordKop')) $('cbBordKop').innerHTML = elfBordKnop(); return; }
      if (j.updates) C.zetUpdates(j.updates); C.zetSeizoenNu(j.seizoen);
      if (bordShow){ var bs = bordShow; bordShow = ''; hypeOpen(bs, { div: j.div, bord: 1 }); }
      bordDiv = j.div; bordJ = j;
      bordKerst = bordToernooi ? null : j.kerst || null; if (!bordToernooi) bordAlle = j.alle || null;
      bordLente = bordToernooi ? null : j.lente || null;
      if (!bordKerst && bordLente && !lot && !lotAf.over && (lotAf.aan ? !bordBezig() : bordLotVanzelf)){ bordLotVanzelf = false; lenteLoting(); }
      if (bordKerst && lotAf.aan && bordBezig()){ /* de loting wacht tot de wedstrijd is afgelopen: lotAfTeken vraagt het dan opnieuw */ }
      else if (bordKerst && lotAf.aan){ bordLotVanzelf = false; lotAfOver(bordKerst); }
      else if (bordKerst && bordLotVanzelf){ bordLotVanzelf = false; setTimeout(function(){ startLoting(bordKerst); }, 600); }
      /* nog geen loting: aftellen met ?loting=1, en anders vanzelf in de laatste tien minuten */
      else if (!lotAf.aan && !lotAf.dicht){ var lm = lotAfMoment(); if (lm && (bordLotVanzelf || lm - nu() <= 10 * 60000)) lotAfStart(); }
      bordKop();
      if (bordToernooi){ j.topper = null; if (!vriend) vriendLaad(); }
      var t = j.topper, sleutel = t ? t.wed.dag + '|' + t.wed.div + '|' + t.wed.m : '';
      var vers = t && Date.now() - t.t < 3 * 3600000;
      if (bordFase){
        /* tijdens het aftellen en het wachten: alleen de wedstrijd van na de aftrap komt in beeld */
        if (t && sleutel !== bordGezien && t.t >= bordAftrap - 120000){ bordFase = ''; bordAfTeken(); bordGezien = sleutel; bordVers = true; bordConf = null; bordVol = true; bordKop(); bordSpeel(t); }
      } else if (t && (sleutel !== bordGezien) && (vers || eerst) && !(bordGezien && bordLoopt())){
        bordGezien = sleutel; bordVers = !!vers; bordConf = null; bordSpeel(t);
      } else if (!t && !bordToernooi){
        $('cb-wedstrijd').hidden = true; $('cbBordWacht').style.display = '';
      }
      bordVolgende = j.volgende;
      clearInterval(bordKlok);
      bordKlok = setInterval(bordTik, 1000);
      $('cbBordVolgende').innerHTML = 'Volgende wedstrijd: <b>' + tijdTekst(bordVolgende) + '</b> · nog <b id="cbBordAftel">' + duur(bordVolgende - nu()) + '</b>';
      bordTik();
    });
  }
  /* elke seconde: de klok bijwerken. Een half uur voor de aftrap komt de grote klok in beeld; na de aftrap vraagt het
     bord om de paar seconden of de wedstrijd er al is, en speelt hem dan vanzelf af. */
  function bordTik(){
    var r = bordVolgende - nu(), el = $('cbBordAftel'); if (el) el.textContent = r > 0 ? duur(r) : 'nu bezig';
    if (!bordFase && !bordToernooi && r > 0 && r <= 30 * 60000 && !bordLoopt()){
      bordFase = 'af'; bordAftrap = bordVolgende; bordConf = null; bordUitDicht();
      stopWedstrijd(); $('cb-wedstrijd').innerHTML = ''; $('cb-wedstrijd').hidden = true; bordKop();
    }
    if (!bordFase) return;
    var over = bordAftrap - nu();
    if (over <= 0) bordFase = 'wacht';
    if (over < -4 * 60000){ bordFase = ''; bordAfTeken(); bordGezien = ''; bordLaad(true); return; }
    bordAfTeken();
    if (bordFase === 'wacht' && Date.now() - bordPeil > 4000) bordLaad(false);
  }
  /* de aftelling als tv-intro: de wedstrijden van straks komen een voor een in beeld met de clublogo's, onderin loopt
     een band met alle clubs, en de laatste tien tellen vullen het scherm. Het geraamte staat er een keer; elke seconde
     verandert alleen de klok, zodat de bewegingen doorlopen. */
  var bordDuel = -2;
  function bordAfTeken(){
    var el = $('cbBordAf'); if (!el) return;
    if (bordFase !== 'af' && el.classList.contains('lente')){ el.classList.remove('lente'); if (el.blaad) el.blaad.stop(); el.blaad = null; }
    if (!bordFase){ el.hidden = true; bordAfSl = ''; el.classList.remove('cb-introaan', 'slot'); return; }
    var s = Math.max(0, Math.ceil((bordAftrap - nu()) / 1000)), sl = bordFase === 'af' ? 'af' + s : 'wacht';
    if (sl === bordAfSl) return;
    bordAfSl = sl; el.hidden = false;
    if (bordFase !== 'af'){
      el.classList.remove('cb-introaan', 'slot');
      el.innerHTML = '<span class="cb-hand">' + C.divNaam(bordDiv) + '</span><p>De wedstrijden worden gespeeld</p><i class="cb-bordaf-bal"></i><small>Nog even geduld, de wedstrijd van de ronde komt eraan.</small>';
      return;
    }
    var st = (bordJ && bordJ.straks) || {}, weds = st.wedstrijden || [], clubs = (((st.beker === 'Kerstbeker' || /Lentebeker$/.test(st.beker || '')) && st.alle) || st.clubs || []).slice();
    if (!el.querySelector('.cb-intro')){
      weds.forEach(function(w){ w.forEach(function(c){ if (!clubs.some(function(x){ return x.naam === c.naam; })) clubs.push(c); }); });
      var band = clubs.slice(); while (band.length && band.length < 18) band = band.concat(clubs);
      var rij = band.map(function(c){ return logo(c, 84); }).join('');
      bordDuel = -2; el.classList.add('cb-introaan'); el.classList.remove('slot');
      el.innerHTML = '<div class="cb-intro' + (st.beker ? ' beker' : '') + '"><i class="cb-intro-licht a"></i><i class="cb-intro-licht b"></i>' +
        '<header><span class="cb-intro-live"><i></i>' + (st.beker ? esc(st.beker) + ' live' : 'Clubbaas live') + '</span><span class="cb-hand">' + (st.beker ? (st.rondeNaam ? esc(st.rondeNaam.charAt(0).toUpperCase() + st.rondeNaam.slice(1)) + (st.rondeNaam === 'troostfinale' ? ' · om de derde plek' : /^poulefase/.test(st.rondeNaam) ? '' : ' · winnen of eruit') : 'Winnen of eruit') : C.divNaam(bordDiv) + (weds.length && st.ronde ? ' · speelronde ' + st.ronde : '')) + '</span></header>' +
        '<div class="cb-intro-duel" id="cbIntroDuel"></div>' +
        '<div class="cb-intro-klok"><span>Aftrap over</span><b id="cbIntroKlok"></b></div>' +
        (rij ? '<div class="cb-intro-band" aria-hidden="true"><div style="animation-duration:' + Math.max(50, Math.round(band.length * 2.8)) + 's">' + rij + rij + '</div></div>' : '') +
        '<div class="cb-intro-tel" id="cbIntroTel" aria-hidden="true"></div></div>';
      if (el.blaad) el.blaad.stop(); el.blaad = null; el.classList.remove('lente');
      /* de Lentebeker telt af in lentesfeer */
      if (/Lentebeker$/.test(st.beker || '')){ var af0 = el.firstChild; metLente(function(X){ if (X) X.met(['loting'], function(ok){ if (ok && el.contains(af0) && bordFase === 'af') CBLENTELOTING.kleedAf(el, /^Z/.test(st.beker)); }); }); }
    }
    $('cbIntroKlok').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
    var i = weds.length ? Math.floor(Math.max(0, 1800 - s) / 6) % weds.length : -1;
    if (i !== bordDuel){
      bordDuel = i;
      var kant = function(c, k){ return '<div class="cb-intro-club ' + k + '">' + logo(c, 300) + '<b>' + esc(c.naam) + '</b></div>'; };
      $('cbIntroDuel').innerHTML = i < 0 ? '<p>' + (st.beker ? 'De bekerwedstrijden beginnen zo.' : 'De wedstrijd van de ronde begint vanzelf.') + '</p>' :
        kant(weds[i][0], 'l') + '<em>VS</em>' + kant(weds[i][1], 'r') + '<small>' + (st.beker ? 'Bekerwedstrijd ' : 'Wedstrijd ') + (i + 1) + ' van ' + weds.length + ' · de uitslag zie je pas aan het eind</small>';
    }
    if (s <= 10 && s > 0){ el.classList.add('slot'); $('cbIntroTel').innerHTML = '<b>' + s + '</b>'; } else el.classList.remove('slot');
  }
  /* ---------- aftellen naar de loting van de Kerstbeker op het digibord ----------
     Hetzelfde decor als de tv-intro. Het geraamte staat er een keer; alleen de klok verandert. Op het moment zelf
     vraagt het bord om de paar seconden of de loting er is, en begint hem dan vanzelf. */
  var lotAf = { aan: false, t: 0, klok: 0, peil: 0, sl: '', dicht: false };
  function lotAfMoment(){ if (bordKerst) return 0; var ks = kerstStraks(); return ks && ks.loting && nu() < ks.loting + 6 * 3600000 ? ks.loting : lotAfLente(); }
  /* de loting van de Lentebeker: zelfde aftelscherm, zonder kerstmuziek. Op de dag zelf vanaf kwart voor staat hij er vanzelf (bordLaad) */
  function lotAfLente(){ var t = C.lenteAan(nu()) && !bordLente ? C.lenteT('loting') : 0; return t && t < Infinity && nu() < t + 2 * 3600000 ? t : 0; }
  /* was de loting halverwege toen het bord dichtging of herlaadde? Dan het aantal ballen dat al getrokken is (clubbaas-lente-loting.js houdt het bij) */
  function lotBal(){ try { return bordLente ? +sessionStorage.getItem('cb-lotbal-' + bordLente.t) || 0 : 0; } catch (e){ return 0; } }
  document.addEventListener('cb-lotdicht', function(){ if (bordModus) bordKop(); });
  document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('[data-lotbegin]') && bordLente){ try { sessionStorage.removeItem('cb-lotbal-' + bordLente.t); } catch (x){} lenteLoting(); } });
  function lotNaam(){ return !bordKerst && lotAf.t && lotAf.t === C.lenteT('loting') ? 'Lentebeker' : 'Kerstbeker'; }
  /* staat het aftelscherm er, dan gaat dat over in de loting (clubbaas-lente-loting.js) */
  function lenteLoting(){
    var el = lotAf.aan && $('cbLotAf'), beurt = {}, chip = $('cbLotChip'); lotAf.aan = false; clearInterval(lotAf.klok); lotAf.over = beurt; if (chip) chip.remove(); if (el) el.removeAttribute('id');
    metLente(function(X){ var klaar = function(){ if (lotAf.over === beurt) lotAf.over = null; }; if (!X || !bordLente || lotAf.over !== beurt){ if (el) el.remove(); klaar(); return; } X.startLoting(bordLente, { over: el && !el.hidden ? el : null, bewaar: true, klaar: klaar }); if (el && el.hidden) el.remove(); });
  }
  function bordHulde(){ if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); var pz = $('cbPauze'); if (pz && speler2 && speler2.speelt) pz.click(); metLente(function(X){ if (X && bordLente) X.startHulde(bordLente, { seizoen: bordJ.seizoen, ronde: bordJ.ronde, volgende: bordJ.volgende }); }); }
  function lotAfStart(){
    var t = lotAfMoment(); if (lotAf.aan || !t) return;
    lotAf.aan = true; lotAf.t = t; lotAf.sl = ''; lotAf.dicht = false;
    clearInterval(lotAf.klok); lotAf.klok = setInterval(lotAfTeken, 250); lotAfTeken();
  }
  function lotAfStop(){ lotAf.aan = false; lotAf.over = null; clearInterval(lotAf.klok); var el = $('cbLotAf'); if (el) el.remove(); el = $('cbLotChip'); if (el) el.remove(); el = document.querySelector('.cb-lotaf-vlieg'); if (el) el.remove(); if (!lot) document.documentElement.classList.remove('cb-lot-open'); }
  /* De overgang van aftellen naar loten: het licht gaat uit, twee spots vinden de beker, en de beker zweeft door naar
     het titelscherm van de loting. De hymne begint in het donker. */
  function lotAfOver(k){
    var el = $('cbLotAf'), svg = el && el.querySelector('.cb-lotaf-mid svg');
    if (!el || el.hidden || !svg || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){ lotAfStop(); startLoting(k); return; }
    lotAf.aan = false; clearInterval(lotAf.klok);
    var chip = $('cbLotChip'); if (chip) chip.remove();
    document.documentElement.classList.add('cb-lot-open');
    var beurt = lotAf.over = {}, r = svg.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2, W = window.innerWidth, H = window.innerHeight;
    /* de beker houdt op met zweven zonder te verspringen */
    svg.style.transform = getComputedStyle(svg).transform; svg.style.animation = 'none';
    el.style.setProperty('--bx', bx + 'px'); el.style.setProperty('--by', by + 'px'); el.style.setProperty('--br', Math.round(Math.max(r.width, r.height) * 0.62) + 'px');
    var nacht = document.createElement('i'); nacht.className = 'cb-lotaf-nacht'; (el.querySelector('.cb-intro') || el).appendChild(nacht);
    [0.14, 0.86].forEach(function(f, i){
      var x0 = W * f, y0 = -H * 0.14, dx = bx - x0, dy = by + r.height * 0.4 - y0, b = document.createElement('i');
      b.className = 'cb-lotaf-bundel'; b.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;height:' + Math.round(Math.sqrt(dx * dx + dy * dy) * 1.2) + 'px;--hoek:' + (Math.atan2(-dx, dy) * 180 / Math.PI).toFixed(2) + 'deg';
      (el.querySelector('.cb-intro') || el).appendChild(b);
    });
    /* de muziek geeft de maat aan: elke stap gebeurt op een slag in de opname. Zonder opname loopt een gewone klok en klinkt de eigen hymne. */
    var a = null, t0 = performance.now(), nood = function(){ a = null; t0 = performance.now(); try { GELUID.speel('kerst-hymne'); } catch (e){} };
    if (window.GELUID && GELUID.aan()){
      a = lotMuziek();
      if (a && a.readyState >= 3){ try { a.muted = false; a.volume = 0.9; a.currentTime = 0; var pl = a.play(); if (pl && pl.catch) pl.catch(nood); } catch (e){ nood(); } }
      else nood();
    }
    var nuS = function(){ return a ? a.currentTime : (performance.now() - t0) / 1000; };
    var bundels = el.querySelectorAll('.cb-lotaf-bundel'), v = null, schil = null, stap = 0;
    var klaar = function(){ clearInterval(tik); if (schil) schil.classList.add('beker'); if (v) v.remove(); el.remove(); if (lotAf.over === beurt) lotAf.over = null; };
    var tik = setInterval(function(){
      if (lotAf.over !== beurt){ clearInterval(tik); lotMuziekStop(); return; }
      var s = nuS();
      if (stap === 0 && s >= MUZ.licht){ stap = 1; svg.style.transition = 'transform .9s ease, filter 1.2s ease'; svg.style.transform = 'none'; el.classList.add('donker'); }
      if (stap === 1 && s >= MUZ.spot1){ stap = 2; if (bundels[0]) bundels[0].classList.add('aan'); }
      if (stap === 2 && s >= MUZ.spot2){ stap = 3; if (bundels[1]) bundels[1].classList.add('aan'); }
      if (stap === 3 && s >= MUZ.weg){
        stap = 4;
        startLoting(k, { vanAftel: true });
        schil = document.querySelector('.cb-lot.vanaf'); var doel = schil && schil.querySelector('.cb-lot-titel svg'), r1 = svg.getBoundingClientRect();
        /* de beker komt los van het aftelscherm en zweeft naar zijn plek in de titel: hij landt als het koor inzet */
        v = document.createElement('div'); v.className = 'cb-lotaf-vlieg'; v.style.cssText = 'left:' + r1.left + 'px;top:' + r1.top + 'px;width:' + r1.width + 'px;height:' + r1.height + 'px';
        svg.style.cssText = ''; v.appendChild(svg); document.body.appendChild(v);
        el.classList.add('weg');
        if (doel){ var r2 = doel.getBoundingClientRect(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ v.style.transform = 'translate(' + (r2.left + r2.width / 2 - r1.left - r1.width / 2) + 'px,' + (r2.top + r2.height / 2 - r1.top - r1.height / 2) + 'px) scale(' + (r2.height / r1.height) + ')'; }); }); }
      }
      if (stap === 4 && s >= MUZ.koor + 0.05){ stap = 5; klaar(); }
    }, 25);
  }
  /* het bord is bezig met een wedstrijd: de aftelling naar de aftrap, het wachten, of een verse wedstrijd die nog loopt */
  function bordBezig(){ return !!bordFase || !!(bordVers && speler2 && speler2.speelt && speler2.t < speler2.totaal); }
  function lotAfTeken(){
    if (!lotAf.aan) return;
    var el = $('cbLotAf');
    if (!el){
      /* de Kerstbeker is van alle divisies: de band laat alle clubs zien (straks.alle), niet alleen die van de divisie van het bord */
      var clubs = ((bordJ && bordJ.straks && (bordJ.straks.alle || bordJ.straks.clubs)) || []).slice(), band = clubs.slice(); while (band.length && band.length < 18) band = band.concat(clubs);
      var rij = band.map(function(c){ return logo(c, 84); }).join('');
      el = document.createElement('div'); el.id = 'cbLotAf'; el.className = 'cb-bordaf cb-introaan cb-lotaf';
      el.innerHTML = '<div class="cb-intro beker"><i class="cb-intro-licht a"></i><i class="cb-intro-licht b"></i>' +
        '<header><span class="cb-intro-live"><i></i>' + lotNaam() + '</span><span class="cb-hand">de loting met de hele klas</span></header>' +
        '<div class="cb-lotaf-mid">' + bekerGroot(300) + '<p id="cbLotAfZin"></p></div>' +
        '<div class="cb-intro-klok"><span id="cbLotAfLabel"></span><b id="cbLotAfKlok"></b></div>' +
        (rij ? '<div class="cb-intro-band" aria-hidden="true"><div style="animation-duration:' + Math.max(50, Math.round(band.length * 2.8)) + 's">' + rij + rij + '</div></div>' : '<span></span>') +
        '<div class="cb-intro-tel" id="cbLotAfTel" aria-hidden="true"></div>' +
        (window.GELUID ? '<button type="button" class="cb-lotaf-dicht cb-lotaf-geluid" id="cbLotAfGeluid" aria-pressed="' + (GELUID.aan() ? 'true' : 'false') + '">' + (GELUID.aan() ? 'Geluid aan' : 'Geluid uit') + '</button>' : '') +
        '<button type="button" class="cb-lotaf-dicht" id="cbLotAfDicht">Sluiten</button></div>';
      document.body.appendChild(el);
      /* de Lentebeker heeft zijn eigen decor, en is stil */
      if (lotNaam() === 'Kerstbeker') lotMuziek(); else { var lgk = $('cbLotAfGeluid'); if (lgk) lgk.remove(); metLente(function(X){ if (X) X.met(['loting'], function(ok){ if (ok && el.isConnected) CBLENTELOTING.kleedAf(el); }); }); }
      var lg2 = $('cbLotAfGeluid');
      if (lg2) lg2.onclick = function(){ GELUID.zetAan(!GELUID.aan()); this.setAttribute('aria-pressed', GELUID.aan() ? 'true' : 'false'); this.textContent = GELUID.aan() ? 'Geluid aan' : 'Geluid uit'; if (GELUID.aan()) GELUID.speel('ronde'); };
    }
    var s = Math.ceil((lotAf.t - nu()) / 1000), sl = s <= 0 ? 'nu' : s > 3600 ? 'ver' + Math.floor(s / 60) : 'af' + s;
    /* tegelijk met een wedstrijd: de wedstrijd houdt het scherm, de loting telt af in een hoekje en begint na de wedstrijd */
    var bezig = bordBezig() && s <= 15 * 60, chip = $('cbLotChip');
    el.hidden = bezig;
    if (bezig){
      if (!chip){ chip = document.createElement('div'); chip.id = 'cbLotChip'; chip.className = 'cb-lotchip'; document.body.appendChild(chip); }
      var ct = s > 0 ? 'Loting ' + lotNaam() + ' over <b>' + Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60) + '</b>' : 'Loting ' + lotNaam() + ' <b>na deze wedstrijd</b>';
      if (chip.innerHTML !== ct) chip.innerHTML = ct;
      lotAf.sl = ''; return;
    }
    if (chip) chip.remove();
    if (s <= 0 && Date.now() - lotAf.peil > 3000){ lotAf.peil = Date.now(); bordLaad(false); }
    if (sl === lotAf.sl) return;
    lotAf.sl = sl;
    var zin = $('cbLotAfZin'), label = $('cbLotAfLabel'), klok = $('cbLotAfKlok');
    if (s <= 0){
      el.classList.remove('slot'); label.textContent = 'De loting'; klok.textContent = 'begint nu';
      zin.textContent = 'De balletjes gaan in de potten. Nog heel even.';
      return;
    }
    zin.textContent = lotNaam() === 'Lentebeker' ? 'Zoek je club op. In welke poule kom jij?' : 'Alle clubs gaan in potten. Wie komt bij wie in de poule?';
    if (s > 3600){ label.textContent = tijdTekst(lotAf.t) + ' · nog'; var dg = Math.floor(s / 86400), ur = Math.floor((s % 86400) / 3600), mn = Math.floor((s % 3600) / 60); klok.textContent = dg ? dg + (dg === 1 ? ' dag' : ' dagen') + (ur ? ' en ' + ur + ' uur' : '') : ur + ' uur' + (mn ? ' en ' + mn + ' min' : ''); }
    else { label.textContent = 'De loting begint over'; klok.textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
    if (s <= 10){ el.classList.add('slot'); $('cbLotAfTel').innerHTML = '<b>' + s + '</b>'; } else el.classList.remove('slot');
  }
  /* Alle wedstrijden: de hele speelronde achter elkaar als samenvatting, de wedstrijd van de ronde als laatste */
  function confStart(){
    if (bordToernooi){ vriendScherm(false); return; }
    if (!bordAlle || !bordJ || !bordJ.topper) return;
    var top = bordJ.topper.wed, ms = bordAlle.wedstrijden.map(function(x){ return x.m; }).filter(function(m){ return m !== top.m; });
    if (top.div === bordAlle.div && top.dag === bordAlle.dag) ms.push(top.m);
    if (!ms.length) return;
    /* schermvullend kijken: het veld vult het bord (Esc of de knop sluit het) */
    bordVol = true;
    bordConf = { dag: bordAlle.dag, div: bordAlle.div, lijst: ms, i: 0 }; confSpeel();
  }
  function confSpeel(){ var k = bordConf; if (!k) return; bordUitDicht(); bordKop(); if (k.vriend) $('cbBordWacht').style.display = 'none'; bordSpeel({ wed: { dag: k.dag, div: k.div, m: k.lijst[k.i] } }); }
  function confKlaar(){
    var k = bordConf; if (!k) return;
    setTimeout(function(){ if (bordConf !== k) return; k.i++; if (k.i < k.lijst.length) confSpeel(); else { bordConf = null; bordKop(); if (k.vriend) vriendScherm(true); else bordUit(); } }, 3500);
  }
  function confStop(){ bordConf = null; if (speler2) speler2.opKlaar = null; bordKop(); }
  function bordUit(){
    var el = $('cbBordUit'); if (!el || !bordAlle) return;
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    el.innerHTML = '<div class="cb-borduit-in"><span class="cb-hand">' + C.divNaam(bordAlle.div) + '</span><h2>Uitslagen speelronde ' + esc(bordAlle.ronde) + '</h2><ul>' +
      bordAlle.wedstrijden.map(function(a){ return '<li><span>' + esc(a.t) + '</span><b>' + a.s[0] + ' - ' + a.s[1] + '</b><span>' + esc(a.u) + '</span></li>'; }).join('') +
      '</ul><button type="button" class="cb-knop cb-room" id="cbBordUitDicht">Sluiten</button></div>';
    el.hidden = false;
  }
  function bordUitDicht(){ var el = $('cbBordUit'); if (el){ el.hidden = true; el.innerHTML = ''; } }
  /* (v732) het vriendentoernooi: eerst het schema met een startknop, na de finale alle uitslagen met de winnaar.
     De uitslagen staan al in vriend, maar komen pas na de laatste wedstrijd in beeld. */
  function vriendLaad(){
    api('/vriend').then(function(j){
      if (!j || !j.wedstrijden || !j.wedstrijden.length){ var w = $('cbBordWacht'); if (w){ w.style.display = ''; w.innerHTML = '<h2>Het vriendentoernooi is er nog niet</h2><p>' + esc(j && j.fout ? j.fout : j && j._status === 401 ? 'Log eerst in met je club en open het bord daarna opnieuw.' : j && j.gevonden ? (j.gevonden.length ? 'Gevonden: ' + j.gevonden.join(', ') + '. De andere clubs staan onder een andere naam in het spel.' : 'Geen van de clubs is gevonden onder deze naam.') : 'De server gaf geen antwoord (' + ((j && j._status) || 0) + '). Ververs de pagina.') + '</p>'; } return; }
      vriend = j; bordAlle = { dag: j.dag, div: 0, wedstrijden: j.wedstrijden };
      $('cbBordWacht').style.display = 'none'; bordKop(); vriendScherm(false);
    });
  }
  function vriendScherm(klaar){
    var el = $('cbBordUit'); if (!el || !vriend) return;
    if (klaar && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    var groepen = [], per = {};
    vriend.wedstrijden.forEach(function(w){ if (!per[w.ronde]){ per[w.ronde] = []; groepen.push(w.ronde); } per[w.ronde].push(w); });
    var regel = function(w){
      var c = w.clubs || [], mid = klaar ? w.s[0] + ' - ' + w.s[1] + (w.p ? ' <small>(' + w.p[0] + '-' + w.p[1] + ' n.s.)</small>' : '') : 'tegen';
      return '<li><span>' + esc(w.t) + ' ' + (c[0] ? logo(c[0], 34) : '') + '</span><b>' + mid + '</b><span>' + (c[1] ? logo(c[1], 34) : '') + ' ' + esc(w.u) + '</span></li>';
    };
    /* voor de start staat alleen de eerste ronde vast: wie daarna speelt, blijft een verrassing */
    var toon = klaar ? groepen : groepen.slice(0, 1);
    el.innerHTML = '<div class="cb-borduit-in cb-vriend' + (klaar ? ' klaar' : '') + '"><span class="cb-hand">' + (klaar ? 'de uitslagen' : 'voor de lol, het telt nergens voor mee') + '</span><h2>' + esc(vriend.naam) + '</h2>' +
      (klaar && vriend.winnaar ? '<p class="cb-vriend-win">' + bekerIcoon(34, '#F2D649') + ' Winnaar: <b>' + esc(vriend.winnaar) + '</b></p>' : '') +
      toon.map(function(g){ return '<h3>' + esc(g.charAt(0).toUpperCase() + g.slice(1)) + (per[g].length > 1 ? 's' : '') + '</h3><ul>' + per[g].map(regel).join('') + '</ul>'; }).join('') +
      (!klaar && vriend.mist ? '<p class="cb-vriend-mist">' + vriend.mist + (vriend.mist === 1 ? ' club is' : ' clubs zijn') + ' niet gevonden en ' + (vriend.mist === 1 ? 'doet' : 'doen') + ' niet mee.</p>' : '') +
      (klaar ? '' : '<p class="cb-vriend-uitleg">' + vriend.wedstrijden.length + ' wedstrijden achter elkaar als samenvatting: ' + (groepen[0] === 'voorronde' ? 'eerst de voorronde, daarna de kwartfinales met de andere clubs, de halve finales en de finale.' : 'kwartfinales, halve finales en de finale.') + ' Bij gelijkspel volgen strafschoppen.</p>') +
      '<span class="cb-vriend-knoppen"><button type="button" class="cb-knop cb-room" id="cbVriendStart">' + (klaar ? 'Speel het toernooi opnieuw af' : 'Start het toernooi') + '</button><button type="button" class="cb-knop cb-bord-lot" id="cbVriendNieuw" title="Andere tegenstanders en nieuwe uitslagen">Nieuwe loting</button><button type="button" class="cb-knop cb-bord-lot" id="cbBordUitDicht">Sluiten</button></span></div>';
    el.hidden = false;
  }
  function vriendStart(){
    if (!vriend) return;
    bordVol = true; bordVers = false;
    bordConf = { dag: vriend.dag, div: 0, lijst: vriend.wedstrijden.map(function(w){ return w.m; }), i: 0, vriend: true }; confSpeel();
  }
  /* --- het deel dat later laadt (clubbaas-later.js): de schermen die je niet meteen ziet.
     Een ingang hieronder haalt dat bestand op (als dat nog niet gebeurd is) en roept daarna de echte functie aan.
     CBKERN geeft dat bestand toegang tot wat hier staat: het leest en schrijft de namen uit deze lijst als K.naam.
     Hoog LATER_V op als clubbaas-later.js verandert, anders krijgt een browser de oude uit zijn cache. --- */
  var LATER_V = '5f272184';
  var laterWacht = [], laterBezig = false;
  function later(f){
    /* (snel, stap 5) wat hier getekend wordt, heeft gezichtjes nodig: allebei tegelijk ophalen */
    if (!bijKlaar(['avatar'])){ var fg = f; f = function(){ metBij(['avatar'], function(){ fg(window.CBLATER); }); }; bijHaal('avatar', function(){}); }
    if (window.CBLATER) return f(window.CBLATER);
    laterWacht.push(f);
    if (laterBezig) return;
    laterBezig = true;
    var s = document.createElement('script');
    s.src = 'clubbaas-later.js?v=' + LATER_V;
    s.onerror = function(){ laterBezig = false; laterWacht = []; if (s.parentNode) s.parentNode.removeChild(s); if (window.VANGNET) VANGNET.meld('laden mislukt: clubbaas-later.js'); };
    document.head.appendChild(s);
  }
  function laterKlaar(){ var w = laterWacht; laterWacht = []; laterBezig = false; w.forEach(function(f){ try { f(window.CBLATER); } catch (e){ setTimeout(function(){ throw e; }, 0); } }); }
  /* De artikelen van de krant komen niet meer mee bij elk laden (licht=1): de pagina haalt ze op als je de krant opent
     en bewaart ze tot er een nieuwe krant is (liga.krantT, het moment van het nieuwste artikel). */
  var krantNu = null, krantWacht = null;
  function krantHaal(f){
    var l = liga;
    if (!l || l.krant || (kijkDiv && kijkDiv !== l.div)) return f();
    if (krantWacht){ krantWacht.push(f); return; }
    krantWacht = [f];
    api('/krantnu?div=' + l.div).then(function(j){
      if (j.krant){ krantNu = { t: j.t || 0, div: l.div, art: j.krant }; if (liga && liga.div === l.div && !liga.krant) liga.krant = j.krant; }
      var w = krantWacht; krantWacht = null; w.forEach(function(g){ g(); });
    });
  }
  function tekenKrant(){ var a = arguments; eerstSkelet('cb-krant', 'krant'); krantHaal(function(){ later(function(L){ if (kan('2.2')) return metKrant(function(N){ (N || L).tekenKrant.apply(null, a); }); L.tekenKrant.apply(null, a); }); }); }
  /* (2.2) de nieuwe krant en Samen lezen op het digibord, in een eigen bestand. f krijgt CBKRANT, of niets als het laden mislukt (dan de oude krant) */
  var krantLaadt = null;
  function metKrant(f){
    if (window.CBKRANT) return f(window.CBKRANT); if (krantLaadt){ krantLaadt.push(f); return; }
    krantLaadt = [f]; var el = document.createElement('script'); el.src = 'clubbaas-krant.js';
    el.onload = el.onerror = function(){ var w = krantLaadt; krantLaadt = null; if (!window.CBKRANT) el.remove(); w.forEach(function(g){ g(window.CBKRANT); }); };
    document.head.appendChild(el);
  }
  function tekenClub(){ var a = arguments; if (!window.CBLATER) eerstSkelet('cb-club', 'twee'); metBij(['geluid'], function(){}); later(function(L){ metBij(['geluid'], function(){ L.tekenClub.apply(null, a); }); }); }
  /* (2.2) de nieuwe transfermarkt, met de opmaak in een eigen bestand. f krijgt CBTRANS, of niets als het laden mislukt (dan het oude scherm). Zonder
     argument is het opnieuw tekenen: dan blijft staan wat er open stond */
  var transWacht = null, transT = 0;
  function metTransfers(f){
    if (window.CBTRANS) return f(window.CBTRANS);
    if (transWacht && Date.now() - transT < 8000){ transWacht.push(f); return; }
    transWacht = (transWacht || []).concat(f); transT = Date.now();
    metBij(['avatar'], function(){ if (window.CBTRANS || !transWacht) return;
      var over = 2, css = $('tmStijl') ? null : document.createElement('link'), el = document.createElement('script');
      var klaar = function(){ if (--over > 0 || !transWacht) return; var w = transWacht; transWacht = null; w.forEach(function(g){ g(window.CBTRANS); }); };
      if (css){ css.id = 'tmStijl'; css.rel = 'stylesheet'; css.href = 'clubbaas-transfers.css'; css.onload = klaar; css.onerror = function(){ css.remove(); klaar(); }; document.head.appendChild(css); } else over = 1;
      el.src = 'clubbaas-transfers.js'; el.onload = klaar; el.onerror = function(){ el.remove(); klaar(); }; document.head.appendChild(el);
    });
  }
  /* na een opdracht op het nieuwe transferscherm: de club (en soms de liga) die de server teruggaf */
  function naOpdracht(j){ club = j.club; if (j.liga){ liga = j.liga; zetLiga(); } opst = null; tekenBalk(); tabs(); }
  function tekenTransfers(){ var a = arguments; if (kan('2.2') && !bordModus && a[1] !== 'oud'){ if (!window.CBTRANS) eerstSkelet('cb-transfers', 'twee'); metTransfers(function(X){ if (scherm !== 'transfers') return; if (X) X.teken(a.length ? a[0] : 'stil'); else tekenTransfers(a[0], 'oud'); }); return; } if (!window.CBLATER) eerstSkelet('cb-transfers', 'twee'); later(function(L){ L.tekenTransfers.apply(null, a); }); }
  function tekenStand(){ var a = arguments; if (kan('2.2') && !bordModus && !a[1]){ if (!window.CBCOMP) eerstSkelet('cb-stand', 'lijst'); competitie('stand', a[0], function(){ tekenStand(a[0], 1); }); return; } if (!window.CBLATER) eerstSkelet('cb-stand', 'lijst'); later(function(L){ metLente(function(){ L.tekenStand.apply(null, a); }); }); }
  function tekenBeker(){ var a = arguments; if (kan('2.2') && !bordModus && !a[1]){ if (!window.CBCOMP) eerstSkelet('cb-beker', 'twee'); competitie('beker', a[0], function(){ tekenBeker(a[0], 1); }); return; } if (!window.CBLATER) eerstSkelet('cb-beker', 'twee'); later(function(L){ metLente(function(){ L.tekenBeker.apply(null, a); }); }); }
  function tekenErelijst(){ var a = arguments; if (!window.CBLATER) eerstSkelet('cb-erelijst', 'lijst'); later(function(L){ L.tekenErelijst.apply(null, a); }); }
  function startLoting(){ var a = arguments; later(function(L){ metBij(['geluid'], function(){ L.startLoting.apply(null, a); }); }); }
  function szOverzicht(){ var a = arguments; later(function(L){ L.szOverzicht.apply(null, a); }); }
  document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('[data-bordonthul]')) metCompetitie(function(X){ if (X) X.bord({ div: bordDiv }); else melding('Dat laden lukte niet. Probeer het straks nog eens.'); }); });
  window.CBKERN = Object.defineProperties({ startLoting: startLoting, gezien: gezien, zonderLente: zonderLente, later: later, metCss: metCss, laterKlaar: laterKlaar, naOpdracht: naOpdracht, markeer: markeer, naar: naar, tabs: tabs, skelet: skelet, uitRegel: uitRegel }, {
    $: { get: function(){ return $; }, set: function(v){ $ = v; } },
    C: { get: function(){ return C; }, set: function(v){ C = v; } },
    DAGKORT: { get: function(){ return DAGKORT; }, set: function(v){ DAGKORT = v; } },
    EMBLEMEN: { get: function(){ return EMBLEMEN; }, set: function(v){ EMBLEMEN = v; } },
    KAN_VOORLEZEN: { get: function(){ return KAN_VOORLEZEN; }, set: function(v){ KAN_VOORLEZEN = v; } },
    KITS: { get: function(){ return KITS; }, set: function(v){ KITS = v; } },
    LINIE: { get: function(){ return LINIE; }, set: function(v){ LINIE = v; } },
    MAAND: { get: function(){ return MAAND; }, set: function(v){ MAAND = v; } },
    MAANDKORT: { get: function(){ return MAANDKORT; } },
    MUZ: { get: function(){ return MUZ; }, set: function(v){ MUZ = v; } },
    PRESETS: { get: function(){ return PRESETS; }, set: function(v){ PRESETS = v; } },
    PROFS: { get: function(){ return PROFS; }, set: function(v){ PROFS = v; } },
    R: { get: function(){ return R; }, set: function(v){ R = v; } },
    WOORDEN: { get: function(){ return WOORDEN; }, set: function(v){ WOORDEN = v; } },
    api: { get: function(){ return api; } },
    ic: { get: function(){ return ic; } },
    embleem: { get: function(){ return embleem; } },
    embleemKan: { get: function(){ return embleemKan; } },
    met3d: { get: function(){ return met3d; } },
    kan3d: { get: function(){ return kan3d; } }, elfDicht: { get: function(){ return elfDicht; } }, elfNu: { get: function(){ return elfNu; } }, elfGezienSl: { get: function(){ return elfGezienSl; } }, elfBord: { get: function(){ return elfBord; } },
    basisNu: { get: function(){ return (opst && opst.basis) || club.basis; } },
    metIntro: { get: function(){ return metIntro; } },
    artSleutel: { get: function(){ return artSleutel; } },
    bekerAlles: { get: function(){ return bekerAlles; }, set: function(v){ bekerAlles = v; } },
    bekerGroot: { get: function(){ return bekerGroot; } },
    bekerIcoon: { get: function(){ return bekerIcoon; } },
    bekerRonde: { get: function(){ return bekerRonde; }, set: function(v){ bekerRonde = v; } },
    bekerSoort: { get: function(){ return bekerSoort; }, set: function(v){ bekerSoort = v; } },
    bekerStatus: { get: function(){ return bekerStatus; } },
    cadeauConfetti: { get: function(){ return cadeauConfetti; } },
    club: { get: function(){ return club; }, set: function(v){ club = v; } },
    dagKort: { get: function(){ return dagKort; } },
    duur: { get: function(){ return duur; } },
    esc: { get: function(){ return esc; } },
    fitStreep: { get: function(){ return fitStreep; } },
    gezicht: { get: function(){ return gezicht; } },
    golfVan: { get: function(){ return golfVan; } },
    kaartjes: { get: function(){ return kaartjes; } },
    kavelToch: { get: function(){ return kavelToch; }, set: function(v){ kavelToch = v; } },
    kerstStraks: { get: function(){ return kerstStraks; } },
    kijkNaar: { get: function(){ return kijkNaar; } },
    kleurLet: { get: function(){ return kleurLet; } },
    krantAlles: { get: function(){ return krantAlles; }, set: function(v){ krantAlles = v; } },
    krantVorig: { get: function(){ return krantVorig; } },
    krantArchief: { get: function(){ return krantArchief; }, set: function(v){ krantArchief = v; } },
    krantEditie: { get: function(){ return krantEditie; }, set: function(v){ krantEditie = v; } },
    krantLijst: { get: function(){ return krantLijst; }, set: function(v){ krantLijst = v; } },
    krantOpen: { get: function(){ return krantOpen; }, set: function(v){ krantOpen = v; } },
    krantRub: { get: function(){ return krantRub; }, set: function(v){ krantRub = v; } },
    leesUitslag: { get: function(){ return leesUitslag; } },
    legendeKaart: { get: function(){ return legendeKaart; } },
    pupilKaart: { get: function(){ return pupilKaart; } },
    topperKaart: { get: function(){ return topperKaart; } },
    liga: { get: function(){ return liga; }, set: function(v){ liga = v; } },
    ligaNu: { get: function(){ return ligaNu; } },
    linie: { get: function(){ return linie; } },
    lot: { get: function(){ return lot; }, set: function(v){ lot = v; } },
    lotKlok: { get: function(){ return lotKlok; } },
    lotMuziekStop: { get: function(){ return lotMuziekStop; } },
    lotTekst: { get: function(){ return lotTekst; } },
    ls: { get: function(){ return ls; } },
    marktBetaal: { get: function(){ return marktBetaal; }, set: function(v){ marktBetaal = v; } },
    marktFilter: { get: function(){ return marktFilter; }, set: function(v){ marktFilter = v; } },
    marktZoek: { get: function(){ return marktZoek; } },
    marktLijst: { get: function(){ return marktLijst; }, set: function(v){ marktLijst = v; } },
    marktSort: { get: function(){ return marktSort; }, set: function(v){ marktSort = v; } },
    metSterren: { get: function(){ return metSterren; } },
    munt: { get: function(){ return munt; } },
    nu: { get: function(){ return nu; } },
    ongezien: { get: function(){ return ongezien; } }, nietGezien: { get: function(){ return nietGezien; } }, lenteOngezien: { get: function(){ return lenteOngezien; } }, bekerOngezien: { get: function(){ return bekerOngezien; } },
    oefenKaart: { get: function(){ return oefenKaart; } },
    podium: { get: function(){ return podium; } },
    presetKit: { get: function(){ return presetKit; } },
    profKit: { get: function(){ return profKit; } },
    programmaAlles: { get: function(){ return programmaAlles; }, set: function(v){ programmaAlles = v; } },
    rolTag: { get: function(){ return rolTag; } },
    rondes: { get: function(){ return rondes; } },
    eigenRondes: { get: function(){ return eigenRondes; } },
    rustig: { get: function(){ return rustig; } },
    scherm: { get: function(){ return scherm; }, set: function(v){ scherm = v; } },
    speler: { get: function(){ return speler; } },
    lettersGroot: { get: function(){ return lettersGroot; } }, kan: { get: function(){ return kan; } },
    metSeizoen: { get: function(){ return metSeizoen; } },
    melding: { get: function(){ return melding; } },
    tekenBalk: { get: function(){ return tekenBalk; } },
    naTalent: { get: function(){ return naTalent; } },
    metUitleg: { get: function(){ return metUitleg; } }, spoiler: { get: function(){ return spoiler; } },
    standTab: { get: function(){ return standTab; }, set: function(v){ standTab = v; } },
    tenue: { get: function(){ return tenue; }, set: function(v){ tenue = v; } },
    tijdTekst: { get: function(){ return tijdTekst; } },
    titelsVan: { get: function(){ return titelsVan; } },
    updateLijst: { get: function(){ return updateLijst; } },
    uurTekst: { get: function(){ return uurTekst; } },
    veilLijst: { get: function(){ return veilLijst; }, set: function(v){ veilLijst = v; } },
    veldLijnen: { get: function(){ return veldLijnen; } },
    verkoopPrijs: { get: function(){ return verkoopPrijs; } },
    vitrineSvg: { get: function(){ return vitrineSvg; }, set: function(v){ vitrineSvg = v; } },
    voorleesSleutel: { get: function(){ return voorleesSleutel; }, set: function(v){ voorleesSleutel = v; } },
    vormToon: { get: function(){ return vormToon; } },
    vsClub: { get: function(){ return vsClub; }, set: function(v){ vsClub = v; } },
    vsDagen: { get: function(){ return vsDagen; }, set: function(v){ vsDagen = v; } },
    vsData: { get: function(){ return vsData; }, set: function(v){ vsData = v; } },
    vsKruisPrijs: { get: function(){ return vsKruisPrijs; } },
    vsOpen: { get: function(){ return vsOpen; }, set: function(v){ vsOpen = v; } },
    vsPad: { get: function(){ return vsPad; } },
    vsSoort: { get: function(){ return vsSoort; }, set: function(v){ vsSoort = v; } },
    vsVoorstel: { get: function(){ return vsVoorstel; } },
    vsWaarde: { get: function(){ return vsWaarde; } },
    vsZinBod: { get: function(){ return vsZinBod; }, set: function(v){ vsZinBod = v; } },
    wedSleutel: { get: function(){ return wedSleutel; } },
    wedKeuze: { get: function(){ return wedKeuze; }, set: function(v){ wedKeuze = v; } },
    zeker: { get: function(){ return zeker; }, set: function(v){ zeker = v; } }
  });
  if (bordModus){
    document.documentElement.classList.add('cb-bordmodus');
    club = { naam: '', nieuws: [], jobs: [], spelers: [], bekers: [] }; liga = {}; scherm = 'wedstrijd';
    metCss(function(){ $('cbStart').hidden = true; $('cbInhoud').hidden = false; });
    $('cbBalk').outerHTML = '<div class="cb-bordkop" id="cbBordKop"></div><p class="cb-bordvolgende" id="cbBordVolgende"></p><div class="cb-kaart cb-bordwacht" id="cbBordWacht" style="display:none"><h2>Nog geen wedstrijd gespeeld</h2><p>Na de eerste speelronde zie je hier de wedstrijd van de ronde.</p></div><div class="cb-bordaf" id="cbBordAf" hidden></div><div class="cb-borduit" id="cbBordUit" hidden></div>';
    $('cbTabs').hidden = true;
    document.addEventListener('change', function(e){ if (e.target.id === 'cbBordDiv'){ bordDiv = +e.target.value; bordGezien = ''; bordLaad(true); } });
    /* de loting van de Kerstbeker met de klas: met de knop, of vanzelf via ?loting=1 */
    document.addEventListener('click', function(e){ if (e.target.closest('#cbBordLot') && bordKerst) startLoting(bordKerst); if (e.target.closest('#cbBordLente') && bordLente) lenteLoting(); if (e.target.closest('#cbBordHulde') && bordLente) bordHulde(); });
    /* (2.2) een stuk uit de krant samen lezen; een lopende wedstrijd gaat eerst op pauze */
    document.addEventListener('click', function(e){ if (!e.target.closest('#cbBordLees')) return; var pz = $('cbPauze'); if (pz && pz.textContent === 'Pauze') pz.click(); later(function(){ metKrant(function(N){ if (N) N.bord(bordDiv); else melding('Dat lukte even niet.'); }); }); });
    document.addEventListener('click', function(e){
      if (e.target.closest('#cbBordLotAf')) lotAfStart();
      if (e.target.closest('#cbLotAfDicht')){ lotAf.dicht = true; bordLotVanzelf = false; lotAfStop(); }
    });
    /* de wedstrijd schermvullend op het digibord: dezelfde knop als onder het veld */
    document.addEventListener('click', function(e){ if (e.target.closest('#cbBordVol')){ var k = $('cbVol'); if (k) k.click(); } });
    /* (r4) de grote knop over het veld: volledig scherm en van voren af aan, of gewoon hier verder kijken */
    document.addEventListener('click', function(e){
      var ja = e.target.closest('#cbBordStartVol'), nee = e.target.closest('#cbBordStartNiet'); if (!ja && !nee) return;
      var bs = $('cbBordStart'); if (bs) bs.remove();
      if (ja){ var k = $('cbVol'); if (k && !($('cbTv') || {}).classList.contains('vol')) k.click(); if (speler2){ speler2.t = 0; speler2.regels = -1; speler2.snap = true; speler2.klank = {}; speler2.gevierd = {}; speler2.speelt = true; var pz = $('cbPauze'); if (pz) pz.textContent = 'Pauze'; } }
    });
    /* onthouden of het veld schermvullend staat, zodat de volgende wedstrijd zo verdergaat */
    var bordVolPeil = function(){ setTimeout(function(){ var x = $('cbTv'); if (x && x.isConnected) bordVol = x.classList.contains('vol'); }, 60); };
    document.addEventListener('click', function(e){ if (e.target.closest('#cbVol, #cbBordVol')) bordVolPeil(); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' || e.key === 'f' || e.key === 'F') bordVolPeil(); });
    document.addEventListener('fullscreenchange', function(){ if (!document.fullscreenElement) bordVolPeil(); });
    document.addEventListener('click', function(e){
      if (e.target.closest('#cbBordConf')){ if (bordConf) confStop(); else confStart(); }
      if (e.target.closest('#cbBordUitDicht')) bordUitDicht();
      if (e.target.closest('#cbVriendStart')) vriendStart();
      var vn = e.target.closest('#cbVriendNieuw');
      if (vn && !vn.disabled){ vn.disabled = true; vn.textContent = 'Bezig met loten...'; api('/vriend', { nieuw: 1 }).then(function(j){ if (j && j.wedstrijden && j.wedstrijden.length){ vriend = j; bordAlle = { dag: j.dag, div: 0, wedstrijden: j.wedstrijden }; bordKop(); vriendScherm(false); } else { vn.disabled = false; vn.textContent = 'Nieuwe loting'; melding((j && j.fout) || 'De nieuwe loting lukte niet.'); } }); }
    });
    var bordBegin = function(){ bordLaad(true); setInterval(function(){ bordLaad(false); }, 20000); }, elfHash = /^#elftal(?:=(\w{1,20}))?$/.exec(location.hash), elfB = elfBord();
    /* (2.4) de onthulling van het Elftal van het jaar, geopend vanuit beheer. De sleutel staat achter een # en gaat zo in geen enkel logboek. Hij gaat
       meteen uit de adresbalk, want de klas kijkt mee, en blijft alleen in dit tabblad bewaard. Na het sluiten komt het gewone bord */
    if (elfHash){ elfB = { s: elfHash[1] || '', open: 1 }; elfBord(elfB); try { history.replaceState(null, '', location.pathname + location.search); } catch (e){} }
    document.addEventListener('click', function(e){ var x = e.target.closest('[data-elfbord]') && elfBord(); if (x) metElfjaar(function(X){ if (X) X.bord(x.s, bordKop); else melding('De onthulling laden lukte niet.'); }); });
    metCss(function(){ metBij(['avatar', 'geluid'], function(){
      if (elfB && elfB.open) metElfjaar(function(X){ if (X) X.bord(elfB.s, bordBegin); else { bordBegin(); melding('De onthulling laden lukte niet. Ververs de pagina.'); } }); else bordBegin();
    }); });   /* (snel, stap 5 en 6) */
  } else {
    /* begint de pagina op een ander scherm dan het clubhuis, dan meteen ophalen wat dat scherm nodig heeft en niet pas na het antwoord van de server */
    var eerstS = ls('cb-scherm') || 'huis';
    if (eerstS !== 'huis'){
      metCss(function(){});
      if (['vragen', 'opstelling', 'training', 'wedstrijd'].indexOf(eerstS) < 0){ var alvast = document.createElement('link'); alvast.rel = 'preload'; alvast.as = 'script'; alvast.href = 'clubbaas-later.js?v=' + LATER_V; document.head.appendChild(alvast); }
      metBij(eerstS === 'club' || eerstS === 'wedstrijd' ? ['avatar', 'geluid'] : ['avatar'], function(){});
    }
    laad();
  }
})();
