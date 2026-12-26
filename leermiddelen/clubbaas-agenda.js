/* ============================================================================
   CLUBBAAS, update 2.2: de agenda. Het schooljaar als strook, een week groot en vandaag het grootst.
   clubbaas-competitie.js laadt dit bestand (metAgenda) als de leerling bij Wedstrijden op Agenda tikt. Lukt dat niet,
   dan tekent dat bestand zijn eigen maandkalender. Klassen ka-, attributen data-ka, opmaak in clubbaas-agenda.css.

   Ingangen (window.CLUBBAASAGENDA):
     html(o)   de agenda als tekst. o: { M: het model van de competitie, A: agLijst(M), dicht: bekDicht(), oefen: oefenen(), kaal: logo(club, maat) }
     na()      na het plaatsen in de pagina: de strook op de goede plek en de rest ophalen bij de server
     maak(o)   alleen de gegevens, voor de test

   De regels (wat staat erin, wanneer) komen uit agendaItems in clubbaas-later.js en uit clubbaas-data.js. De server geeft alleen wat
   de pagina niet weet: je biedingen en eerdere seizoenen (server/clubbaas-agenda.js).

   Geen spoilers: x.dicht is een wedstrijd die je nog niet bekeek. Die heeft nergens een uitslag, ook niet in een label of een telling.
   Of je in de play-offs of de Supercup staat, verraadt je laatste wedstrijd: die staan er pas in als je bij bent.
   ============================================================================ */
(function(){
  'use strict';
  var K = window.CBKERN;
  if (!K || window.CLUBBAASAGENDA) return;
  var C = K.C, R = K.R, esc = K.esc, $ = function(i){ return document.getElementById(i); };
  var MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var MK = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var TEL = ['geen', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen'];
  var KLEIN = window.matchMedia ? matchMedia('(max-width:960px)') : { matches: false };
  var st = { week: '', uit: {}, alles: false, eerder: false, meer: 0 }, X = null, O = null, rolWas = null;

  /* ---------- datums als jjjj-mm-dd en tijden altijd in Nederlandse tijd ---------- */
  function D(s){ return new Date(s + 'T12:00:00Z'); }
  function plus(s, n){ return new Date(+D(s) + n * 864e5).toISOString().slice(0, 10); }
  function wd(s){ return (D(s).getUTCDay() + 6) % 7; }
  function maandag(s){ return plus(s, -wd(s)); }
  function dagen(a, b){ return Math.round((D(b) - D(a)) / 864e5); }
  function dkort(s){ return DAG[D(s).getUTCDay()].slice(0, 2); }
  function dnaam(s){ return DAG[D(s).getUTCDay()]; }
  function dm(s, lang){ return +s.slice(8) + ' ' + (lang ? MND : MK)[+s.slice(5, 7) - 1]; }
  function dl(s){ return dnaam(s) + ' ' + dm(s, 1); }
  function nl(dag, uur){ var x = Date.parse(dag + 'T' + (uur < 10 ? '0' : '') + uur + ':00:00Z'); return x - C.verschil(x); }
  function klok(t){ var u = new Date(t + C.verschil(t)).toISOString().slice(11, 16); return u === '00:00' ? '' : u.replace(/^0/, '').replace(':', '.'); }
  function hl(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function mv(n, e, m){ return (TEL[n] || n) + ' ' + (n === 1 ? e : m); }
  function rustig(){ return K.rustig(); }
  function isDag(s){ return /^\d{4}-\d\d-\d\d$/.test(s || ''); }

  /* ---------- soorten: [naam in de uitleg, icoon uit clubbaas-iconen.js] ---------- */
  var S = {
    c: ['competitie', 'wedstrijd'], b: ['Klassenbeker', 'beker'], su: ['Supercup', 'supercup'], k: ['Kerstbeker', 'kerstbeker'], le: ['Lentebeker', 'lentebeker'], po: ['play-offs', 'playoffs'], o: ['oefenen', 'oefenen'],
    m: ['transfermarkt', 'transfermarkt'], v: ['veiling', 'veiling'], p: ['Pupil van de week', 'pupil'], t: ['Topper van de week', 'topper'],
    g: ['beoordelingsgesprek', 'gesprek'], j: ['jeugddag', 'talent'], bl: ['blessure voorbij', 'blessure'], ac: ['terug van de academie', 'academie'], bo: ['bouw klaar', 'bouwen'],
    s: ['seizoen', 'seizoen'], u: ['update', 'update'], h: ['aanloop naar seizoen 2', 'megafoon'], x: ['vakantie', 'vakantie'] };
  var GROEP = [['wed', 'Wedstrijden', ['c', 'b', 'su', 'k', 'le', 'po', 'o']], ['markt', 'Markt', ['m', 'v', 'p', 't']], ['club', 'Jouw club', ['g', 'j', 'bo', 'bl', 'ac']], ['nieuw', 'Seizoen en updates', ['s', 'u', 'h', 'x']]];
  var BEKER = { 'Klassenbeker': 'b', 'Kerstbeker': 'k', 'Lentebeker': 'le', 'Supercup': 'su', 'Play-offs': 'po' }, BNAAM = { b: 'Klassenbeker', k: 'Kerstbeker', le: 'Lentebeker', su: 'Supercup', po: 'Play-offs' };
  /* zonder de iconenset staat er een rustige stip, zodat alles op zijn plek blijft. Maten: 16, 20, 24 of 32 */
  function icoon(naam, m, anders){ return typeof C.icoon === 'function' ? C.icoon(naam, m) : anders || '<i class="ka-stip" style="width:' + m + 'px;height:' + m + 'px" aria-hidden="true"></i>'; }
  function teken(k, m){ return '<i class="ka-tk ka-s-' + k + '">' + icoon(S[k][1], m || 20) + '</i>'; }
  function logo(c, m){ return c && c.logo ? O.kaal(c, m) : teken('c', m > 28 ? 32 : 20); }

  /* ---------- alles wat in de agenda staat ----------
     EV: een moment. { d dag, t tijd, u '12.00', k soort, n naam, s regel eronder, attr waar een tik heen gaat }
         wed: een wedstrijd met c (tegenstander), th (thuis), sub, uit [voor, tegen], dicht, vriend (telt niet mee), oef
         plan: een wedstrijd waarvan de tegenstander nog niet bekend is
     SP: een periode, als balk. { van, tot, eind (tijd), k, n, s, attr, doe: wat je vandaag kunt doen, af: al gedaan } */
  function maak(o){
    O = o;
    var M = o.M, l = M.l || {}, club = K.club || {}, nu = K.nu(), VD = C.dagVan(nu), EV = [], SP = [], los = [];
    var alle = C.SEIZOENEN || [], ik = alle.filter(function(s){ return s.nr === (l.seizoen || 1); })[0], J = ik ? alle.filter(function(s){ return s.jaar === ik.jaar; }) : [];
    var gemaakt = club.gemaakt ? C.dagVan(club.gemaakt) : '', bijWas = M.bij && !(M.los || []).length;
    X = { l: l, M: M, nu: nu, VD: VD, J: J, ik: ik, EV: EV, SP: SP, los: los, gemaakt: gemaakt, bij: bijWas, rivaal: (club.rivaal || {}).naam || '' };
    function ev(t, k, n, s, attr, x){ x = x || {}; x.t = t; x.d = C.dagVan(t); if (x.u == null) x.u = klok(t); x.k = k; x.n = n; x.s = s || ''; x.attr = attr || ''; x.voorbij = t <= nu; EV.push(x); return x; }
    var KIJK = function(s){ return 'data-kijk="' + esc(s) + '"'; }, OPST = 'data-naar="opstelling"', MARKT = 'data-naar="transfers"', ROAD = 'data-roadmap="1"', UITL = 'data-kadoe="uitleg"', STAND = 'data-naar="stand"', KRANT = 'data-naar="krant"';

    /* --- wedstrijden: uit agendaItems --- */
    var al = {};
    function wed(x){
      var r = x.r, bk = !!x.beker, k = bk ? BEKER[r.soort] || 'b' : 'c', c = bk ? r.tegen : r.naam ? r : null, uit = bk ? r.s : r.uitslag ? [r.uitslag.voor, r.uitslag.tegen] : null, sl = bk ? r.kijk || '' : r.uitslag ? r.uitslag.dag + '|' + r.uitslag.div + '|' + r.uitslag.m : '';
      var sub = bk ? r.ronde === 'Supercup' ? 'de finale' : r.ronde : 'ronde ' + r.ronde, naarB = 'data-cpbeker="' + esc(r.soort) + '"';
      /* wie in de play-offs of de Supercup staat, verraadt hoe je laatste wedstrijd ging */
      if (!bijWas && (k === 'po' || k === 'su')) return;
      if (sl) al[sl] = 1;
      if (!r.t){
        var y = { t: x.t || 0, d: x.dag || '', u: '', k: k, wed: !!c, c: c, n: c ? c.naam : r.vrij || r.walk ? 'Vrije ronde' : 'Gespeeld', s: r.vrij || r.walk ? 'je ging meteen door' : '', th: !!r.thuis, sub: sub, uit: x.dicht ? null : uit, dicht: !!x.dicht, door: x.dicht ? null : r.door, vriend: !bk && !!r.vrij, voorbij: true, attr: sl ? KIJK(sl) : bk ? naarB : '' };
        if (y.vriend) y.sub = sub + ', vriendschappelijk';
        if (bk && !c && !(r.vrij || r.walk)) return;
        if (bk && !c) y.vrijB = k + '|' + r.ronde;
        if (y.d){ if (isDag(y.d)) EV.push(y); } else los.push(y); return;
      }
      if (r.vrij) return void ev(r.t, k, bk ? 'Vrije ronde' : 'Je bent vrij', bk ? sub + ', je gaat meteen door' : sub + ', je speelt vriendschappelijk', bk ? naarB : 'data-cpronde="' + r.ronde + '"', { u: '' });
      if (!c){ var weg = k === 'k' && kerstUit(l.kerst); return void ev(r.t, k, hl(sub), weg ? 'tussen andere clubs' : r.open || 'als je doorgaat', naarB, { plan: !weg }); }
      if (!bk && c.naam === X.rivaal) sub += ', je rivaal';
      ev(r.t, k, c.naam, '', bk ? naarB : 'data-cpronde="' + r.ronde + '"', { wed: true, c: c, th: !!r.thuis, sub: sub });
    }
    var A = o.A || { lijst: [], zonder: [] };
    A.lijst.concat((A.zonder || []).filter(function(x){ return A.lijst.indexOf(x) < 0; })).forEach(function(x){ if (x.soort === 'comp' || x.beker) wed(x); });
    /* speeldagen waarop alleen een grotere divisie speelt: dan speelt jouw club vriendschappelijk */
    (l.programma || []).forEach(function(r){ if (r.t && r.rust && !r.niet) ev(r.t, 'o', 'Vriendschappelijk', 'alleen een grotere divisie speelt', UITL); });
    /* een wedstrijd van vorig seizoen die je nog niet bekeek */
    (M.los || []).forEach(function(q){ var sl = K.wedSleutel(q), d = String(q.dag || '').slice(0, 10); if (al[sl] || !isDag(d)) return; al[sl] = 1; EV.push({ t: nl(d, 12), d: d, u: '', k: 'c', wed: true, c: (M.per || {})[q.tegen] || null, n: q.tegen, th: !!q.thuis, sub: 'ronde ' + q.ronde, dicht: true, voorbij: true, vriend: q.s === 'vrij', attr: KIJK(sl), s: '' }); });
    (o.oefen || []).forEach(function(q){ if (!q.t) return; var u = /^(\d+)-(\d+)$/.exec(q.s || ''); EV.push({ t: q.t, d: C.dagVan(q.t), u: klok(q.t), k: 'o', wed: true, oef: true, vriend: true, c: (M.per || {})[q.tegen] || null, n: q.tegen, sub: 'oefenwedstrijd', uit: u && !q.dicht ? [+u[1], +u[2]] : null, dicht: !!q.dicht, voorbij: true, attr: KIJK(q.k), s: '' }); });
    /* eerder dit schooljaar, van de server */
    var oud = X.oud = oudVan(club, l); X.einde = {};
    if (oud){
      oud.comp.forEach(function(w){ if (!X.einde[w[0]] || w[2] > X.einde[w[0]]) X.einde[w[0]] = w[2]; var sl = w[2] + '|' + w[3] + '|' + w[4]; if (al[sl] || !isDag(w[2])) return; al[sl] = 1; var c = oud.clubs[w[8]] || {}; EV.push({ t: nl(w[2], 12), d: w[2], u: '', k: 'c', wed: true, c: c, n: c.naam || '', th: !!w[5], sub: 'ronde ' + w[1], uit: [w[6], w[7]], voorbij: true, attr: KIJK(sl), s: '' }); });
      oud.beker.forEach(function(w){
        var sl = w[2] + '|0|' + w[3], vrij = w[7] < 0, d = (o.dicht || {})[BNAAM[w[0]]], dicht = !!(d && w[2] >= d), dg = String(w[2]).slice(0, 10); if (!isDag(dg) || al[sl] && !vrij) return;
        /* de Lentebeker: een ronde na een wedstrijd die je nog niet zag, verklapt dat je won of in welk schema je zit. De poules staan al vast */
        if (w[0] === 'le' && d && w[2] > d && !/^poule /.test(w[1])) return;
        if (!bijWas && (w[0] === 'po' || w[0] === 'su')) return;
        if (vrij){ if (dicht) return; for (var i = los.length - 1; i >= 0; i--) if (los[i].vrijB === w[0] + '|' + w[1]) los.splice(i, 1); return void EV.push({ t: nl(dg, 12), d: dg, u: '', k: w[0], n: 'Vrije ronde', s: 'je ging meteen door', voorbij: true, attr: '' }); }
        al[sl] = 1; var c = oud.clubs[w[7]] || {};
        EV.push({ t: nl(dg, 12), d: dg, u: '', k: w[0], wed: true, c: c, n: c.naam || '', th: !!w[4], sub: w[1].replace(/^(Play-offs|Kerstbeker|Klassenbeker),? /, '') || BNAAM[w[0]], uit: dicht ? null : [w[5], w[6]], dicht: dicht, door: dicht || w[8] < 0 ? null : !!w[8], voorbij: true, attr: KIJK(sl), s: '' });
      });
    }
    /* de Klassenbeker verder: elke vrijdag een ronde, zolang je er nog in zit */
    var bk = l.beker, bd = (o.dicht || {}).Klassenbeker;
    if (bk && !bk.klaar && !bd && bk.ik && bk.ik.mee && !bk.ik.uit && !bk.ik.troost){ var bt = bk.volgende; (bk.nog || []).forEach(function(n){ bt = C.volgendeBeker(bt + 60000); ev(bt, 'b', hl(typeof n === 'string' ? n : n.naam), 'als je doorgaat', 'data-cpbeker="Klassenbeker"', { plan: true }); }); }
    /* de Lentebeker: voor de loting de data, daarna de finale (je eigen wedstrijden komen uit agendaItems) */
    if (C.lenteAan && C.lenteT('loting') < Infinity){
      var lx = l.lente, NB = 'data-cpbeker="Lentebeker"';
      if (!lx && C.lenteAan(nu) && C.lenteT('loting') > nu) ev(C.lenteT('loting'), 'le', 'Loting Lentebeker', 'wie dan een club heeft, doet mee', NB);
      if (lx || C.lenteAan(nu) && C.lenteT('loting') > nu) ev(lx ? lx.finale : C.lenteT('finale'), 'le', 'Finale Lentebeker', 'live op het digibord', NB);
    }
    var su = l.supercup;
    if (su && su.t && bijWas && su.a && su.b && !su.a.jij && !su.b.jij && !(o.dicht || {}).Supercup) ev(su.t, 'su', 'Supercup', su.a.naam + ' tegen ' + su.b.naam, 'data-cpbeker="Supercup"');

    /* --- seizoenen: de rondes van straks, begin, einde en play-offs --- */
    var prog = (l.programma || []).filter(function(r){ return r.t || r.uitslag; }), laatst = prog[prog.length - 1], laatsteT = laatst ? laatst.t || (isDag(laatst.uitslag.dag) ? nl(laatst.uitslag.dag, 12) : 0) : 0;
    J.forEach(function(s){
      var straks = ik && s.nr > ik.nr, nuS = ik && s.nr === ik.nr, van = nl(s.van, 0);
      if (straks) C.speeldagenTot(van - 60000, s.tot).filter(function(d){ return nl(d, 12) > laatsteT; }).forEach(function(d, i){ ev(nl(d, 12), 'c', i ? 'Speeldag' : 'Eerste ronde', i ? '' : 'van seizoen ' + s.nr, UITL, { plan: true, sz: s.nr }); });
      if (straks) ev(C.volgendeBeker(van - 1), 'b', 'Beker begint', 'de Klassenbeker, eerste ronde', UITL, { plan: true });
      if (s.nr > 1) ev(van, 's', 'Seizoen ' + s.nr + ' begint', 'met een nieuwe indeling', straks ? UITL : STAND);
      if (nuS){
        var po = l.playoff && l.playoff.seizoen === s.nr ? l.playoff : null, kans = !po && laatsteT > nu && !l.krimp, eind = po && !po.klaar ? po.t : kans ? C.volgendeWedstrijd(laatsteT + 60000) : laatsteT || nl(s.tot, 13);
        if (kans && C.dagVan(eind) <= s.tot) ev(eind, 'po', 'Play-offs', 'of je meespeelt, weet je na de laatste ronde', UITL); else if (kans) eind = laatsteT;
        if (eind > nu || laatst) ev(eind, 's', 'Seizoen ' + s.nr + ' klaar', eind > nu ? 'naar verwachting' : 'bekijk de stand', STAND, { u: '' });
      } else ev(!straks && X.einde[s.nr] ? nl(X.einde[s.nr], 12) : nl(s.tot, 12), 's', 'Seizoen ' + s.nr + ' klaar', straks ? 'uiterlijk vandaag' : 'je resultaat staat in de erelijst', straks ? UITL : 'data-naar="erelijst"', { u: '' });
      /* de markt aan het begin van een seizoen: tot en met speelronde transferTot */
      if (s.nr > 1){
        var dg = nuS ? (l.programma || []).slice(0, R.transferTot).map(function(r){ return r.t ? C.dagVan(r.t) : r.uitslag ? String(r.uitslag.dag).slice(0, 10) : ''; }) : straks ? C.speeldagenTot(van - 60000, s.tot).slice(0, R.transferTot) : [], tot = dg[R.transferTot - 1];
        if (nuS && l.ronde < R.transferTot && l.venster && l.venster.dicht) tot = C.dagVan(l.venster.dicht);
        if (isDag(tot)) SP.push({ van: nuS && !l.ronde && l.open && VD < s.van ? X.einde[s.nr - 1] || VD : s.van, tot: tot, eind: 12, k: 'm', n: 'Transfermarkt open', s: 'met elke dag nieuwe veilingen', attr: MARKT, doe: 'Kijk op de markt', begin: true });
        /* de jeugddag (2.3): bij het begin van een seizoen vier talenten. In het lopende seizoen zegt club.jeugddag of je nog kunt kiezen */
        var j3 = C.updateT('2.3'), jt = Math.max(van, j3); if (jt < van + 30 * 864e5 && (straks || nuS && j3 > nu)) ev(jt, 'j', 'Jeugddag', 'kies twee van je vier talenten', UITL);
      }
    });
    if (club.jeugddag) SP.push({ van: C.dagVan(Math.min(nu, Math.max(ik ? nl(ik.van, 0) : 0, C.updateT('2.3')))), tot: C.dagVan(club.jeugddag.tot - 864e5), k: 'j', n: 'Jeugddag', s: 'kies je talenten', attr: 'data-jeugddag="1"', doe: 'Kies je talenten' });

    /* --- de transfermarkt --- */
    var vn = l.venster || {}, hele = vn.inhaalIk || vn.verleng;
    (C.extraLijst ? C.extraLijst() : []).forEach(function(e){
      var meer = e.tot - e.van > 864e5;
      if (e.inhaal) SP.push({ van: C.dagVan(e.inhaal), tot: C.dagVan(e.inhaal), k: 'm', n: 'Voor inhalers', s: '', zacht: true, attr: MARKT, eigen: hele, doe: hele ? 'Kijk op de markt' : '', eindT: e.van });
      SP.push({ van: C.dagVan(e.van), tot: C.dagVan(e.tot), eindT: e.tot, k: 'm', n: meer ? 'Transferweek' : 'Extra transferdag', s: meer ? 'elke dag nieuwe spelers, de hamer valt om ' + (R.veilEindUur || 16) + '.00 uur' : klok(e.van) + ' tot ' + klok(e.tot) + ' uur', attr: MARKT, doe: 'Kijk op de markt', begin: true });
    });
    /* halverwege het seizoen, tenzij een extra periode dat venster vervangt */
    if (ik && l.rondes){ var h = Math.max(R.transferTot + 1, Math.floor(l.rondes / 2)), P = (l.programma || []), ht = function(i){ var r = P[i - 1]; return r ? r.t || (r.uitslag && isDag(r.uitslag.dag) ? nl(r.uitslag.dag, 12) : 0) : 0; }, h1 = ht(h), h2 = ht(h + (R.middenRondes || 1));
      if (vn.open && vn.midden && vn.dicht) h2 = vn.dicht; if (h1 && h2 && !C.middenWeg(h1)) SP.push({ van: C.dagVan(h1), tot: C.dagVan(h2), eindT: h2, k: 'm', n: 'Transfermarkt open', s: 'halverwege het seizoen', attr: MARKT, doe: 'Kijk op de markt', begin: true, vanT: h1 }); }
    SP.forEach(function(s){ s.eindT = s.eindT || (s.eind ? nl(s.tot, s.eind) : nl(plus(s.tot, 1), 0)); });
    var nuM = SP.filter(function(s){ return s.k === 'm' && !s.zacht && s.van <= VD && s.eindT > nu && !(s.vanT > nu); })[0];
    /* de docent kan de markt van een divisie met de hand openen of dichtdoen: wat de server zegt, gaat voor */
    if (l.open && nuM && vn.dicht){ nuM.tot = C.dagVan(vn.dicht); nuM.eindT = vn.dicht; }
    else if (l.open && !nuM) SP.push({ van: VD, tot: vn.dicht ? C.dagVan(vn.dicht) : VD, eindT: vn.dicht || nl(plus(VD, 1), 0), k: 'm', n: 'Transfermarkt open', s: vn.dicht ? '' : 'tot je docent hem sluit', attr: MARKT, doe: 'Kijk op de markt', open: !vn.dicht });
    else if (l.open === false && nuM){ nuM.doe = ''; if (vn.handDicht){ nuM.n = 'Transfermarkt dicht'; nuM.s = 'je docent heeft hem dichtgezet' + (vn.opent ? ', hij gaat open op ' + dl(C.dagVan(vn.opent)) : ''); nuM.dichtM = true; } }

    /* --- veilingen buiten een open markt, docent, Topper en Pupil --- */
    var va = l.veilAgenda || {};
    (A.lijst || []).forEach(function(x){
      var v = x.v; if (!v || v.gewoon || /^Pupil van de week/.test(v.kop)) return;
      if (/^Topper van de week/.test(v.kop)) return;
      var docent = /^Docentveiling/.test(v.kop), d = C.dagVan(v.t);
      if (!docent && SP.some(function(s){ return s.k === 'm' && !s.zacht && !s.dichtM && s.van <= d && s.tot >= d; })) return;
      ev(v.t, 'v', docent ? v.kop : v.kop.replace(/^Veiling: /, 'Veiling, '), docent ? 'bieden van ' + klok(v.van) + ' tot ' + klok(v.t) + ' uur' : 'de hamer valt om ' + klok(v.t) + ' uur', v.t > nu && (!v.van || v.van <= nu) ? MARKT : '', { inS: true });
    });
    (oud && oud.bodT > nu - 36e5 ? oud.bod : bod).forEach(function(b){ if (b[1] > nu) ev(b[1], 'v', 'Jouw bod', b[0] + (b[2] ? ', jij biedt het meest' : ', je bent overboden') + '. De hamer valt om ' + klok(b[1]) + ' uur', MARKT, { inS: true }); });
    var tp = l.topper;
    if (tp && tp.eind){ ev(tp.eind, 't', 'Topper van de week', tp.naam + (tp.klaar || tp.eind <= nu ? ', de hamer is gevallen' : tp.mijn ? ', jouw geheime bod ligt klaar' : ', een geheim bod tot ' + klok(tp.eind) + ' uur'), MARKT, { inS: true }); if (!tp.klaar && tp.eind > nu) X.topper = tp; }
    var pv = va.pupil, pu = l.pupil;
    X.W0 = grens(J, EV, VD); X.NW = weken(J, X.W0, VD);
    if (pv && (l.div || 1) <= pv.divMax) for (var i = 0, m = X.W0; i < X.NW; i++, m = plus(m, 7)){
      if (m < pv.vanaf) continue;
      var vr = plus(m, 4), hui = pu && pu.week === m ? pu : null, e2 = hui ? hui.eind : nl(vr, 12);
      if (!hui && (e2 < nu || C.vakantieVan(nl(m, 12)) || C.vakantieVan(e2))) continue;
      var mijn = hui && hui.mijn, open = e2 > nu && !(hui && hui.klaar);
      SP.push({ van: m, tot: C.dagVan(e2), eindT: e2, k: 'p', n: 'Pupil van de week', s: (hui ? hui.naam + ', ' : '') + (!open ? 'de hamer is gevallen' : mijn ? 'jouw geheime bod ligt klaar' : 'één geheim bod, tot vrijdag ' + klok(e2) + ' uur'), attr: hui ? MARKT : '', doe: hui && open ? mijn ? 'Bod op de Pupil' : 'Bied op de Pupil' : '', af: !!mijn });
    }

    /* --- jouw club --- */
    var gs = club.gesprek || {}, klaarG = (gs.lijst || []).map(function(x){ return x.id; });
    (C.GESPREKKEN || []).forEach(function(g){
      var t = Date.parse(g.vanaf), van = C.dagVan(t), tot = plus(C.dagVan(t + 21 * 864e5), -1); if (gemaakt && tot < gemaakt) return;
      var nuG = gs.open && gs.open.id === g.id, af = klaarG.indexOf(g.id) >= 0; if (tot < VD && !af) return;
      SP.push({ van: van, tot: tot, eindT: nl(plus(tot, 1), 0), k: 'g', n: 'Beoordelingsgesprek', s: af ? 'gevoerd' : String(g.titel || '').replace(/^N/, 'n') + ', tot en met ' + dm(tot, 1), attr: nuG || af ? 'data-gesprek="1"' : '', doe: nuG ? 'Voer je gesprek' : '' });
    });
    (club.jobs || []).forEach(function(j){ var n = { stadion: ['Stadion klaar', 'je stadion wordt groter'], complex: ['Trainingscomplex klaar', 'met meer plek om te trainen'] }[j.wat]; if (n && j.eind > nu) ev(j.eind, 'bo', n[0], n[1], 'data-naar="training"'); });
    (club.spelers || []).forEach(function(s){
      if (s.blessure > nu) ev(s.blessure, 'bl', s.naam + ' is weer fit', 'dan kan hij weer spelen', OPST);
      if (s.academie > nu) ev(s.academie, 'ac', s.naam + ' is terug', 'van de academie', 'data-naar="training"');
    });

    /* --- updates en de aanloop naar seizoen 2 --- */
    (C.UPDATES || []).forEach(function(u){ var t = C.updateT(u.id); if (t > 0 && t < Infinity) ev(t, 'u', 'Update ' + u.id, u.naam, ROAD); });
    /* de slotdag van een later seizoen hoort niet bij de aanloop naar seizoen 2 */
    var sd = l.slotdag, sd1 = sd && (sd.sz || 1) === 1 ? sd : null, SLOT = sd ? bijWas ? 'data-chopen="slotdag" data-chd="' + (+sd.div || 1) + '"' : ROAD : '';
    if (sd && !sd1) ev(sd.t, 's', 'Slotdag', 'zie de laatste ronde nog eens, goal voor goal', bijWas ? SLOT : '');
    var HT = { trailer: ['Trailer', 'van seizoen 2'], jeugd: ['Eerste blik', 'op je vier talenten'], slotdag: ['Slotdag', 'de stand loopt mee met elke goal'], indeling: ['Indelingsshow', 'bij wie speel jij in seizoen 2?'], opening: ['Opening', 'voorspel je kampioen'] };
    (C.HYPE || []).forEach(function(h){
      if (h.id === 'titel'){ var a = C.hypeT('titel'); if (a > 0 && a < Infinity && h.eind) SP.push({ van: C.dagVan(a), tot: C.dagVan(h.eind - 1), eindT: h.eind, k: 'h', n: 'Titelstrijd in de krant', s: 'wie kan nog kampioen worden?', attr: a <= nu ? KRANT : ROAD }); return; }
      var x = HT[h.id], slot = X.einde[1] ? nl(X.einde[1], 12) : sd1 ? sd1.t : 0; if (!x || h.na && (l.seizoen || 1) > 1 && !slot) return;
      var t = C.hypeDag(h.id, { seizoen: l.seizoen || 1, ronde: l.ronde, rondes: l.rondes, slot: slot, nu: nu }); if (!(t > 0 && t < Infinity)) return;
      /* de shows laten uitslagen zien: eerst je eigen wedstrijd kijken */
      var open = t <= nu, naar = !open ? ROAD : h.id === 'trailer' ? 'data-chopen="trailer"' : h.id === 'slotdag' ? sd1 ? SLOT : '' : h.id === 'indeling' ? l.indeling ? bijWas ? 'data-chopen="indeling"' : ROAD : STAND : h.id === 'jeugd' ? KRANT : 'data-naar="wedstrijd" data-job="voorspel"';
      ev(t, 'h', x[0], x[1], naar, h.id === 'indeling' ? { u: '' } : null);
    });

    (C.VAKANTIES || []).forEach(function(v){ SP.push({ van: v[0], tot: plus(v[1], -1), k: 'x', n: hl(C.vakNaam(v[2])), s: 'de competitie ligt stil', attr: UITL, eindT: nl(v[1], 0) }); });
    var W1 = plus(X.W0, X.NW * 7);
    X.EV = EV.filter(function(x){ return x.d >= X.W0 && x.d < W1; }).sort(function(a, b){ return a.d < b.d ? -1 : a.d > b.d ? 1 : (b.wed || b.plan && b.k === 'c' ? 1 : 0) - (a.wed || a.plan && a.k === 'c' ? 1 : 0) || a.t - b.t; });
    X.SP = SP.filter(function(s){ return s.tot >= X.W0 && s.van < W1; });
    X.per = {}; X.EV.forEach(function(x){ (X.per[x.d] = X.per[x.d] || []).push(x); });
    X.nieuw = !!gemaakt && dagen(gemaakt, VD) < 14 && !X.EV.some(function(x){ return x.wed && !x.vriend && x.voorbij; });
    X.kijk = X.EV.filter(function(x){ return x.wed && x.dicht && !x.oef; });
    return X;
  }
  function kerstUit(k){
    if (!k) return false; var mee = false, weg = false, ko = (k.ko || []).length;
    (k.ko || []).forEach(function(r){ r.wedstrijden.forEach(function(w){ var a = w.a && w.a.jij, b = w.b && w.b.jij; if (!a && !b) return; mee = true; weg = !!w.door && w.door !== (a ? 'a' : 'b'); }); });
    return weg || ko > 0 && !mee;
  }
  /* de strook begint in de eerste week van het schooljaar en loopt door tot de zomer. In de zomervakantie telt al het volgende schooljaar:
     dan staan de laatste vier weken er nog voor */
  function grens(J, EV, VD){
    var van = J.length ? J[0].van : plus(VD, -28); if (J.length && wd(van) > 4) van = plus(van, 7 - wd(van));
    if (VD < van) van = plus(VD, -28);
    return maandag(van);
  }
  function weken(J, W0, VD){ var tot = J.length ? plus(J[J.length - 1].tot, 7) : plus(VD, 84); if (tot < plus(VD, 14)) tot = plus(VD, 14); return Math.round(dagen(W0, maandag(tot)) / 7) + 1; }

  /* ---------- wat alleen de server weet. Eerdere seizoenen: hoogstens een keer per week per apparaat ---------- */
  var bod = [], bodT = 0, oudMem = null, haalt = false;
  function oudSl(club, l){ return [club.naam, l.seizoen || 1, maandag(C.dagVan(K.nu())), 1].join('|'); }
  function goed(j){ return !!j && Array.isArray(j.comp) && Array.isArray(j.beker) && Array.isArray(j.clubs); }
  function oudVan(club, l){
    var sl = oudSl(club, l); if (oudMem && oudMem.sl === sl) return oudMem.j;
    try { var x = JSON.parse(localStorage.getItem('cb-agenda') || 'null'); if (x && x.sl === sl && goed(x.j)){ oudMem = x; return x.j; } } catch (e){}
    return null;
  }
  function haal(){
    if (!X || haalt || !K.api) return;
    /* na de vakantie geeft de server de Kerstbeker niet meer mee */
    var kerst = !X.l.kerst && (C.VAKANTIES || []).some(function(v){ return v[2] === 'kerst' && v[1] <= X.VD && v[0] > X.W0; });
    var l = X.l, nodig = !X.oud && ((l.seizoen || 1) > 1 || X.los.length > 0 || kerst), bied = ((l.veilAgenda || {}).lopend || []).length > 0 && Date.now() - bodT > 60000;
    if (!nodig && !bied) return;
    haalt = true; bodT = Date.now();
    K.api('/agenda' + (nodig ? '?oud=1' : '')).then(function(j){
      haalt = false; if (!j || !j.ok) return;
      var was = JSON.stringify(bod); bod = Array.isArray(j.bod) ? j.bod : [];
      if (nodig && goed(j)){ oudMem = { sl: oudSl(K.club || {}, l), j: { clubs: j.clubs, comp: j.comp, beker: j.beker } }; try { localStorage.setItem('cb-agenda', JSON.stringify(oudMem)); } catch (e){} }
      if ((nodig && goed(j)) || JSON.stringify(bod) !== was) opnieuw(null, true);
    });
  }

  /* ---------- lezen uit X ---------- */
  function groepUit(k){ return GROEP.some(function(g){ return st.uit[g[0]] && g[2].indexOf(k) >= 0; }); }
  function vanDag(d){ return (X.per[d] || []).filter(function(x){ return !groepUit(x.k); }); }
  function vakVan(d){ return (C.VAKANTIES || []).filter(function(v){ return d >= v[0] && d < v[1]; })[0]; }
  function vakTekst(v){ return hl(C.vakNaam(v[2])); }
  function spWeek(ma){ var zo = plus(ma, 6); return X.SP.filter(function(s){ return s.van <= zo && s.tot >= ma && !groepUit(s.k); }).sort(function(a, b){ return dagen(b.van, b.tot) - dagen(a.van, a.tot); }); }
  function uitslag(x){ return x.uit[0] > x.uit[1] ? 'gewonnen' : x.uit[0] < x.uit[1] ? 'verloren' : x.door === true ? 'gewonnen' : x.door === false ? 'verloren' : 'gelijk'; }
  function telt(x){ return x.wed && !x.vriend; }
  function tijd(x){ return x.u ? x.u + ' uur' : ''; }
  /* een gebeurtenis als zin, voor een label */
  function stil(x){ return hl(S[x.k][0]) + ': ' + (x.wed ? (x.oef ? 'tegen ' : x.th ? 'thuis tegen ' : 'uit bij ') + x.n + (x.dicht ? ', nog niet bekeken' : x.uit ? ', ' + uitslag(x) + ' ' + x.uit.join('-') : x.voorbij ? '' : ', ' + tijd(x)) : x.n + (x.s ? ', ' + x.s : '')); }
  function volgendeWed(){ return X.EV.filter(function(x){ return telt(x) && !x.voorbij; })[0]; }
  function vrijeDagen(ma){ var v = 0; for (var i = 0; i < 7; i++) if (vakVan(plus(ma, i))) v++; return v; }
  function marktIn(ma){ var zo = plus(ma, 6); return X.SP.some(function(s){ return s.k === 'm' && !s.zacht && !s.dichtM && s.van <= zo && s.tot >= ma; }); }
  function naarWeek(w){ var i = Math.max(0, Math.min(X.NW - 1, Math.round(dagen(X.W0, w) / 7))); st.week = plus(X.W0, i * 7); st.meer = 0; }

  /* ---------- het schooljaar: elk vakje is een week, met zeven plekken van maandag tot zondag ---------- */
  function strook(){
    var li = '', vorige = '', VD = X.VD;
    for (var i = 0; i < X.NW; i++){
      var ma = plus(X.W0, i * 7), zo = plus(ma, 6), nu = VD >= ma && VD <= zo, gek = ma === st.week, bars = '', dicht = 0, vk = 0, ster = false, n = 0;
      for (var j = 0; j < 7; j++){
        var d = plus(ma, j), l = vanDag(d), w = l.filter(telt)[0], pl = l.filter(function(x){ return x.plan; })[0];
        if (vakVan(d)) vk++; if (l.some(function(x){ return x.k === 'u'; })) ster = true;
        bars += '<i class="' + (w ? (w.k === 'c' ? '' : 'ka-bk ') + (w.dicht ? 'ka-open' : w.voorbij ? w.uit ? { gewonnen: 'ka-w', gelijk: 'ka-g', verloren: 'ka-v' }[uitslag(w)] : '' : 'ka-punt') : pl ? 'ka-punt ka-vaag' + (pl.k === 'c' ? '' : ' ka-bk') : '') + '"></i>';
        l.forEach(function(x){ if (telt(x) || x.plan && x.k === 'c') n++; if (telt(x) && x.dicht) dicht++; });
      }
      var mk = !groepUit('m') && marktIn(ma), mnd = !i ? MK[+(ma.slice(8) > '24' ? zo : ma).slice(5, 7) - 1] : +zo.slice(8) <= 7 ? MK[+zo.slice(5, 7) - 1] : ''; if (mnd === vorige) mnd = ''; if (mnd) vorige = mnd;
      var t = 'Week van ' + dm(ma, 1) + (nu ? ', deze week' : '') + ': ' + (n ? mv(n, 'wedstrijd', 'wedstrijden') : 'geen wedstrijden') + (vk > 3 ? ', ' + C.vakNaam(vakVan(plus(ma, 3))[2]) : '') + (mk ? ', transfermarkt open' : '') + (ster ? ', update' : '') + (dicht ? ', ' + mv(dicht, 'wedstrijd', 'wedstrijden') + ' nog niet bekeken' : '');
      li += '<li><button type="button" data-kaweek="' + ma + '" tabindex="' + (gek ? 0 : -1) + '" class="' + (vk > 3 ? 'ka-vak ' : '') + (nu ? 'ka-nu ' : '') + (mk ? 'ka-mk' : '') + '"' + (gek ? ' aria-current="true"' : '') + ' aria-label="' + t + '" title="' + t + '"><small>' + mnd + '</small><b>' + (+ma.slice(8)) + '</b><span class="ka-mini">' + bars + '</span>' + (ster ? '<em></em>' : '') + '</button></li>';
    }
    var tot = X.NW * 7, i0 = Math.round(dagen(X.W0, st.week) / 7);
    var lijn = X.J.map(function(s){ var a = Math.max(0, dagen(X.W0, s.van)), b = Math.min(tot, dagen(X.W0, s.tot) + 1); return b <= a ? '' : '<span class="' + (X.ik && s.nr === X.ik.nr && VD >= s.van ? 'ka-nu' : '') + '" style="left:' + (a / tot * 100).toFixed(2) + '%;width:' + ((b - a) / tot * 100).toFixed(2) + '%"><u><b>Seizoen ' + s.nr + '</b><small>' + dm(s.van) + ' tot en met ' + dm(s.tot) + '</small></u></span>'; }).join('');
    return '<nav class="ka-strook" aria-label="Weken van dit schooljaar, blader met de pijltjes"><button type="button" data-kastap="-1"' + (i0 <= 0 ? ' disabled' : '') + ' aria-label="Vorige week">' + icoon('eerder', 20, '&#8249;') + '</button><div class="ka-rol" id="kaRol"><div class="ka-rolin" style="--ka-n:' + X.NW + '"><div class="ka-szlijn" aria-hidden="true">' + lijn + '</div><ol class="cp-num">' + li + '</ol></div></div><button type="button" data-kastap="1"' + (i0 >= X.NW - 1 ? ' disabled' : '') + ' aria-label="Volgende week">' + icoon('verder', 20, '&#8250;') + '</button></nav>';
  }

  /* ---------- de kop van de week ---------- */
  function wanneer(ma){ var n = Math.round(dagen(maandag(X.VD), ma) / 7); return n === 0 ? 'deze week' : n === 1 ? 'volgende week' : n === -1 ? 'vorige week' : n > 0 ? 'over ' + mv(n, 'week', 'weken') : mv(-n, 'week', 'weken') + ' geleden'; }
  function weekNaam(ma){ var zo = plus(ma, 6); return (ma.slice(5, 7) === zo.slice(5, 7) ? +ma.slice(8) : dm(ma, 1)) + ' tot en met ' + dm(zo, 1); }
  function zin(ma){
    var l = [], i, zo = plus(ma, 6), VD = X.VD, t = [], vk = vrijeDagen(ma), hier = ma === maandag(VD); for (i = 0; i < 7; i++) l = l.concat(vanDag(plus(ma, i)));
    var w = l.filter(telt), pl = l.filter(function(x){ return x.plan && x.k === 'c'; }), dicht = w.filter(function(x){ return x.dicht; }), kl = w.filter(function(x){ return x.voorbij && x.uit; }), komt = w.filter(function(x){ return !x.voorbij; }), vakN = vk > 3 ? vakTekst(vakVan(plus(ma, 3))) : '';
    if (st.uit.wed) return 'Wedstrijden staan nu uit. Zet ze onderaan weer aan.';
    if (zo < VD){
      if (w.length){
        var g = kl.filter(function(x){ return uitslag(x) === 'gewonnen'; }).length;
        t.push(hl(mv(w.length, 'wedstrijd', 'wedstrijden')) + (dicht.length || !g ? ' gespeeld.' : g === w.length ? g === 1 ? ', en die won je.' : ', en je won ze allemaal.' : ', waarvan je er ' + (TEL[g] || g) + ' won.'));
        if (dicht.length) t.push(hl(TEL[dicht.length] || String(dicht.length)) + ' heb je nog niet bekeken.');
      } else t.push((vakN ? vakN + '. ' : '') + (X.gemaakt && zo < X.gemaakt ? 'Jouw club bestond toen nog niet.' : vakN ? 'De competitie lag stil.' : 'Je speelde deze week niet.'));
      return t.join(' ');
    }
    if (vakN && !w.length && !pl.length) t.push(vakN + '. De competitie ligt stil.');
    else if (w.length || pl.length){
      var q = hier ? komt.length + pl.filter(function(x){ return !x.voorbij; }).length : w.length + pl.length;
      t.push(!q ? hier && dicht.length && (O.dicht || {}).Lentebeker ? 'Kijk eerst je wedstrijd, dan zie je wat er nog komt.' : 'Je speelt deze week niet meer.' : (hier && q < w.length + pl.length ? 'Nog ' + mv(q, 'wedstrijd', 'wedstrijden') : hl(mv(q, 'wedstrijd', 'wedstrijden'))) + (hier ? ' deze week.' : ' in deze week.'));
    } else t.push('Geen wedstrijden.');
    if (dicht.length) t.push(dicht.length > 1 ? hl(TEL[dicht.length] || String(dicht.length)) + ' heb je nog niet bekeken.' : 'Die ' + (dicht[0].d === VD ? 'van vandaag' : 'van ' + dnaam(dicht[0].d)) + ' heb je nog niet bekeken.');
    else if (hier && komt.length){ var v = komt[0]; t.push((v.d === VD ? 'Vandaag' : v.d === plus(VD, 1) ? 'Morgen' : hl(dnaam(v.d))) + ' speel je om ' + tijd(v) + (X.nieuw ? ' je eerste.' : v.k === 'c' ? '.' : ' voor de beker.')); }
    else if (pl.length && !w.length) t.push('Je tegenstanders staan er zodra het seizoen begint.');
    if (hier && !komt.length && !pl.some(function(x){ return !x.voorbij; })) t.push(straks());
    return t.filter(Boolean).join(' ');
  }
  /* deze week is klaar: wanneer dan wel. Moet je eerst nog iets bekijken voor je dat mag weten, dan staat het er niet */
  function straks(){
    var v = volgendeWed(); if (!v || (X.kijk.length && (O.dicht || {}).Lentebeker)) return '';
    return 'Je volgende wedstrijd is ' + dl(v.d) + ' om ' + tijd(v) + ', ' + (v.th ? 'thuis tegen ' : 'uit bij ') + v.n + (v.k === 'c' ? '.' : ', voor de beker.');
  }
  function weekkop(ma){
    return '<header class="ka-wkop ic-opdonker"><div><p class="cp-hand">' + wanneer(ma) + '</p><h3 id="kaTitel" tabindex="-1">' + hl(weekNaam(ma)) + '</h3></div><p class="ka-wzin" aria-live="polite">' + zin(ma) + '</p>' + (ma === maandag(X.VD) ? '' : '<button type="button" class="cb-knop cb-rand ka-licht" data-kadoe="vandaag">Naar vandaag</button>') + '</header>';
  }

  /* ---------- wat je vandaag kunt doen. Het mag, het hoeft niet: dus geen teller en geen klok ---------- */
  function totT(t){ var d = C.dagVan(t), u = klok(t); if (!u){ d = C.dagVan(t - 1); u = ''; } return d === X.VD ? u ? 'tot ' + u : 'vandaag' : d === plus(X.VD, 1) ? 'tot morgen' : dagen(X.VD, d) < 5 ? 'tot ' + dnaam(d) : 'tot ' + dkort(d) + ' ' + dm(d); }
  function doen(){
    var l = [], L = X.l, VD = X.VD, nu = X.nu, v = volgendeWed(), zo = plus(maandag(VD), 6), kijk = X.kijk[0], club = K.club || {}, OPST = 'data-naar="opstelling"', VRAGEN = 'data-naar="vragen"';
    if (kijk) l.push({ t: X.kijk.length > 1 ? 'Bekijk je wedstrijden' : 'Bekijk je wedstrijd', s: X.kijk.length > 1 ? 'er staan er ' + (TEL[X.kijk.length] || X.kijk.length) + ' klaar' : 'daarna zie je de uitslag', a: kijk.attr, een: 1 });
    else if (v && (v.d <= zo || X.nieuw || dagen(VD, v.d) < 3)) l.push({ t: 'Zet je opstelling klaar', s: v.d === VD ? 'kan tot ' + tijd(v) : X.nieuw ? (v.d === plus(VD, 1) ? 'morgen' : dl(v.d)) + ' speel je je eerste wedstrijd' : 'voor ' + (v.d === plus(VD, 1) ? 'morgen' : dnaam(v.d)) + ', ' + (v.th ? 'thuis tegen ' : 'uit bij ') + v.n, a: OPST, een: 1 });
    if (X.nieuw){ l.push({ t: 'Beantwoord vragen', s: 'voor munten', a: VRAGEN }); if (!kijk) l.push({ t: 'Speel een oefenwedstrijd', s: '', a: 'data-kadoe="oefen"' }); }
    var vs = L.voorspel, k = vs ? vs.wedstrijden.filter(function(w){ return w.k; }).length : 0;
    if (vs && vs.wedstrijden.length && X.bij && vs.t > nu && C.dagVan(vs.t) <= plus(zo, 1)) l.push({ t: 'Voorspel ronde ' + vs.ronde, s: k === vs.wedstrijden.length ? 'ingevuld' : totT(vs.t), a: 'data-naar="wedstrijd" data-job="voorspel"', af: k === vs.wedstrijden.length, tot: vs.t });
    X.SP.forEach(function(s){ if (s.doe && s.van <= VD && s.eindT > nu && !(s.vanT > nu)) l.push({ t: s.doe, s: s.af ? 'ligt klaar' : s.open ? 'nu open' : totT(s.eindT), a: s.attr, af: s.af, tot: s.eindT }); });
    if (X.topper) l.push({ t: X.topper.mijn ? 'Bod op de Topper' : 'Bied op de Topper', s: X.topper.mijn ? 'ligt klaar' : totT(X.topper.eind), a: 'data-naar="transfers"', af: !!X.topper.mijn, tot: X.topper.eind });
    var un = ((L.oefen || {}).uitnodigingen || [])[0], of = club.oefen && club.oefen.d === VD ? club.oefen.n || 1 : 0;
    if (un && of < R.oefenPerDag) l.push({ t: 'Oefenen met ' + un.naam, s: 'uitnodiging', a: 'data-kadoe="oefen"', tot: nu });
    var een = l[0] && l[0].een ? l.shift() : null, vast = X.nieuw ? l.splice(0, kijk ? 1 : 2) : [];
    l.sort(function(a, b){ return (a.af ? 1 : 0) - (b.af ? 1 : 0) || a.tot - b.tot; });
    return { een: een, l: vast.concat(l) };
  }
  function doeLijst(){
    var q = doen(), l = q.l, een = q.een;
    if (!een && !l.length) return '<p class="ka-niets">' + (vakVan(X.VD) ? 'Vandaag hoef je niets te doen.' : 'Er staat vandaag niets klaar.') + ' Een paar vragen oefenen mag altijd.</p><button type="button" class="ka-blink" data-naar="vragen">Naar de vragen</button>';
    return (een ? '<button type="button" class="cb-knop cb-koraal ka-breed" ' + een.a + '>' + een.t + '</button><p class="ka-onderk">' + esc(hl(een.s)) + '</p>' : '') +
      (l.length ? '<h5>' + (een ? 'Dit kan ook' : 'Dit kun je doen') + '</h5><ul class="ka-ook">' + l.map(function(x){ return '<li><button type="button" ' + x.a + '><b>' + (x.af ? icoon('vink', 16, '&#10003;') + '<span class="sronly">Gedaan: </span>' : '') + '<span>' + esc(x.t) + '</span></b><small>' + esc(x.s) + '</small></button></li>'; }).join('') + '</ul>' : '');
  }

  /* ---------- een gebeurtenis ---------- */
  function kaart(x, groot){
    var cls = 'ka-ev' + (x.wed ? ' ka-wed' : '') + (x.plan ? ' ka-plan' : '') + (x.voorbij ? ' ka-oud' : ''), h;
    if (x.wed){
      var cup = x.k !== 'c' && x.k !== 'o' ? '<span class="ka-srt">' + teken(x.k) + '<span>' + (x.k === 'b' ? 'Beker' : hl(S[x.k][0])) + '</span></span>' : '';
      var eind = x.dicht ? groot && !x.oef ? '' : '<span class="ka-kijk">Bekijk</span>' : x.uit ? '<span class="ka-sco cp-num ka-u-' + uitslag(x) + '"><b>' + x.uit.join('-') + '</b><small>' + uitslag(x) + '</small></span>' : x.voorbij ? '' : '<span class="ka-tijd cp-num">' + tijd(x) + '</span>';
      h = cup + '<span class="ka-lg">' + logo(x.c, groot ? 44 : 34) + '</span><span class="ka-nm"><b>' + esc(x.n) + '</b><small>' + (x.oef ? '' : x.th ? 'thuis, ' : 'uit, ') + esc(x.sub) + (x.dicht ? ', nog niet bekeken' : '') + '</small></span>' + eind;
    } else {
      var u = x.u && !x.plan && !x.inS ? tijd(x) : x.plan && x.k === 'c' && !x.s ? tijd(x) : '';
      h = teken(x.k, KLEIN.matches ? 32 : 24) + '<span class="ka-nm"><b>' + esc(x.n) + '</b><small>' + u + (u && x.s ? ', ' : '') + esc(x.s) + '</small></span>';
    }
    return '<li>' + (x.attr ? '<button type="button" class="' + cls + '" ' + x.attr + '>' + h + '</button>' : '<div class="' + cls + '">' + h + '</div>') + '</li>';
  }
  function lijst(l, d, groot){ return l.length ? '<ul aria-label="' + hl(dl(d)) + '">' + l.map(function(x){ return kaart(x, groot); }).join('') + '</ul>' : ''; }

  /* ---------- laptop: de week groot, de weken erna klein in dezelfde zeven kolommen ---------- */
  function kolommen(ma){
    var uit = []; for (var i = 0; i < 7; i++){ var d = plus(ma, i), l = vanDag(d); uit.push('minmax(0,' + (d === X.VD ? 1.95 : l.some(function(x){ return !x.plan; }) ? 1.2 : l.length ? .95 : .8) + 'fr)'); }
    return uit.join(' ');
  }
  function rust(ma){ if (vrijeDagen(ma) < 7) return false; for (var i = 0; i < 7; i++) if (vanDag(plus(ma, i)).length) return false; return true; }
  function vrijVak(ma){
    var v = vakVan(ma), tot = plus(v[1], -1), mkt = marktIn(ma);
    return '<div class="ka-vrij ic-oplicht">' + icoon('vakantie', 32) + '<span class="cp-hand">' + (tot < X.VD ? 'dat was vrij' : 'fijne vakantie') + '</span><p>' + vakTekst(v) + ' van ' + dm(v[0], 1) + ' tot en met ' + dm(tot, 1) + '.</p><p>' + (tot < X.VD ? 'Je miste niets: er waren geen wedstrijden.' : mkt ? 'Je mist geen wedstrijden. De transfermarkt is wel open.' : 'Je mist niets: er zijn geen wedstrijden en geen veilingen.') + '</p></div>';
  }
  function naVak(ma){
    var v = vakVan(ma), per = {}, h = ''; if (v[1] <= X.VD) return '';
    X.EV.forEach(function(x){ if (x.d >= v[1] && !groepUit(x.k) && (Object.keys(per).length < 2 || per[x.d])) (per[x.d] = per[x.d] || []).push(x); });
    Object.keys(per).forEach(function(d){ h += '<li><b class="ka-nd">' + dl(d) + '</b>' + lijst(per[d].slice(0, 5), d) + '</li>'; });
    return h ? '<div class="ka-erna"><h4>Na de vakantie</h4><ul>' + h + '</ul></div>' : '';
  }
  function balk(s, kort){ return teken(s.k, kort === 1 ? 20 : 24) + '<span><b>' + (s.k === 'x' && kort === 2 ? 'Vakantie' : esc(s.n)) + '</b>' + (s.s && !kort && s.van !== s.tot ? ' <small>' + esc(s.s) + '</small>' : '') + '</span>'; }
  function balkCls(s){ return ' ka-k-' + s.k + (s.zacht || s.dichtM ? ' ka-zacht' : '') + (s.k === 'x' || s.zacht || s.dichtM ? '' : ' ic-oplicht'); }
  function week(ma){
    var hier = ma === maandag(X.VD), i, d, h = '', banen = [], sp = spWeek(ma), kop = '<section class="ka-week' + (hier ? ' ka-hier' : '');
    if (rust(ma)) return kop + ' ka-rustig" aria-labelledby="kaTitel">' + weekkop(ma) + '<div class="ka-rvak">' + (hier ? '<div class="ka-vandaag ic-opdonker"><h4><span class="cp-hand">vandaag</span>' + hl(dl(X.VD)) + '</h4>' + doeLijst() + '</div>' : '') + vrijVak(ma) + naVak(ma) + '</div></section>';
    sp.forEach(function(s){ var i = 0; while (banen[i] && banen[i].some(function(q){ return q.van <= s.tot && s.van <= q.tot; })) i++; (banen[i] = banen[i] || []).push(s); s.baan = i; });
    for (i = 0; i < 7; i++){
      d = plus(ma, i); var l = vanDag(d), vk = vakVan(d), nu = d === X.VD;
      h += '<div class="ka-dagk' + (nu ? ' ka-nu' : '') + (vk ? ' ka-vak' : '') + (d < X.VD ? ' ka-voor' : '') + '" style="grid-column:' + (i + 1) + ';grid-row:1/' + (banen.length + 4) + '"></div>' +
        '<h4 class="ka-dkop' + (nu ? ' ka-nu' : '') + '" style="grid-column:' + (i + 1) + '">' + (nu ? '<span class="cp-hand">vandaag</span> <span>' + hl(dl(d)) + '</span>' : '<span><abbr title="' + dnaam(d) + '">' + dkort(d) + '</abbr> <b>' + (i === 0 || d.slice(8) === '01' ? dm(d) : +d.slice(8)) + '</b></span>') + '</h4>' +
        '<div class="ka-dvak' + (vk ? ' ka-vak' : '') + (nu ? ' ka-nu ic-opdonker' : '') + '" style="grid-column:' + (i + 1) + ';grid-row:2">' + (lijst(l, d, nu) || (nu ? '' : '<p class="sronly">Niets</p>')) + (nu ? doeLijst() : '') + '</div>';
    }
    sp.forEach(function(s){
      var a = Math.max(0, dagen(ma, s.van)), na = dagen(ma, s.tot), b = Math.min(6, na), door = na > 6, cls = 'ka-balk' + balkCls(s) + (door ? ' ka-door' : '') + (dagen(ma, s.van) < 0 ? ' ka-eer' : ''), stijl = ' style="grid-row:' + (s.baan + 3) + ';grid-column:' + (a + 1) + '/' + (b + 2) + '" title="' + esc(s.n) + ', ' + dm(s.van) + ' tot en met ' + dm(s.tot) + '"';
      var inh = balk(s, a === b && s.k === 'x' ? 2 : b - a < 2 && s.k === 'x' ? 3 : 0) + (door && b - a > 2 && !/tot en met/.test(s.s) ? '<em>tot en met ' + dkort(s.tot) + ' ' + dm(s.tot) + '</em>' : '');
      h += s.attr ? '<button type="button" class="' + cls + '" ' + s.attr + stijl + '>' + inh + '</button>' : '<div class="' + cls + '"' + stijl + '>' + inh + '</div>';
    });
    return kop + '" aria-labelledby="kaTitel">' + weekkop(ma) + '<div class="ka-wgrid">' + h + (banen.length ? '<i class="ka-voet" style="grid-row:' + (banen.length + 3) + '"></i>' : '') + '</div></section>';
  }
  function chip(x){
    if (x.wed) return '<span class="ka-ch">' + (x.k === 'c' || x.oef ? '' : teken(x.k)) + logo(x.c, 20) + '<span class="cp-num">' + (x.dicht ? 'kijk' : x.uit ? x.uit.join('-') : x.th ? 'thuis' : 'uit') + '</span></span>';
    return '<span class="ka-ch">' + teken(x.k) + '<span class="ka-ct">' + esc((x.plan && x.k === 'c' ? 'speeldag' : x.k === 'v' && !/^Jouw/.test(x.n) ? 'veiling' : x.n).replace(/ (is|begint|klaar|van de week)( .*)?$/, '')) + '</span></span>';
  }
  function rij(ma){
    var h = '', lab = [], i, sp = spWeek(ma).filter(function(s){ return s.k !== 'p' && !s.zacht && (s.van >= ma || s.k === 'x'); });
    for (i = 0; i < 7; i++){
      var d = plus(ma, i), l = vanDag(d), nu = d === X.VD;
      if (l.length) lab.push(dl(d) + ': ' + l.map(stil).join(', '));
      h += '<span class="ka-cel' + (vakVan(d) ? ' ka-vak' : '') + (nu ? ' ka-nu ic-opdonker' : '') + '"><span class="ka-dn">' + (nu ? '<span class="cp-hand">vandaag</span> ' : '') + dkort(d) + ' <b>' + (i === 0 || d.slice(8) === '01' ? dm(d) : +d.slice(8)) + '</b></span>' + l.slice(0, 4).map(chip).join('') + (l.length > 4 ? '<span class="ka-ch">en nog ' + (l.length - 4) + '</span>' : '') + '</span>';
    }
    sp.forEach(function(s){ var a = Math.max(0, dagen(ma, s.van)), b = Math.min(6, dagen(ma, s.tot)); h += '<span class="ka-balkje' + balkCls(s) + (s.van < ma ? ' ka-eer' : '') + (dagen(ma, s.tot) > 6 ? ' ka-door' : '') + '" style="grid-column:' + (a + 1) + '/' + (b + 2) + '">' + teken(s.k, 20) + '<span><b>' + (a === b && s.k === 'x' ? 'Vakantie' : esc(s.n)) + '</b></span></span>'; lab.push(s.n + ' van ' + dm(s.van, 1) + ' tot en met ' + dm(s.tot, 1)); });
    return '<li><button type="button" class="ka-rij" data-karij="' + ma + '" aria-label="' + esc('Maak de week van ' + dm(ma, 1) + ' groot. ' + (hl(lab.join('. ')) || 'Niets gepland')) + '">' + h + '</button></li>';
  }

  /* ---------- telefoon: een lijst per dag, vandaag eerst ---------- */
  function dagRij(d){
    var l = vanDag(d);
    if (d === X.VD) return '<div class="ka-vandaag ka-tel ic-opdonker"><h4><span class="cp-hand">vandaag</span>' + hl(dl(d)) + '</h4>' + lijst(l, d, 1) + doeLijst() + '</div>';
    return l.length ? '<div class="ka-tdag' + (vakVan(d) ? ' ka-vak' : '') + '"><h4><span>' + dkort(d) + '</span><b class="cp-num">' + (+d.slice(8)) + '</b><small>' + MK[+d.slice(5, 7) - 1] + '</small></h4>' + lijst(l, d) + '</div>' : '';
  }
  function loopt(ma){
    var hier = ma === maandag(X.VD), sp = spWeek(ma).filter(function(s){ return s.k !== 'x' && (!hier || s.eindT > X.nu && !(s.doe && s.van <= X.VD)); }); if (!sp.length) return '';
    return '<ul class="ka-loopt">' + sp.map(function(s){ var cls = 'ka-balk' + balkCls(s), inh = teken(s.k, 32) + '<span><b>' + esc(s.n) + '</b><small>' + (s.van === s.tot ? hl(dl(s.van)) : hl(dkort(s.van)) + ' ' + dm(s.van) + ' tot en met ' + dkort(s.tot) + ' ' + dm(s.tot)) + '</small></span>'; return '<li>' + (s.attr ? '<button type="button" class="' + cls + '" ' + s.attr + '>' + inh + '</button>' : '<div class="' + cls + '">' + inh + '</div>') + '</li>'; }).join('') + '</ul>';
  }
  function legeDagen(ma, van){ var l = []; for (var i = 0; i < 7; i++){ var d = plus(ma, i); if (d > van && !vanDag(d).length) l.push(dnaam(d)); } return l.length && l.length < 7 ? '<p class="ka-tvrij">Verder niets op ' + l.join(', ').replace(/, (\w+)$/, ' en $1') + '.</p>' : l.length ? '<p class="ka-tvrij">Er staat niets in deze week.</p>' : ''; }
  function telWeek(ma){
    var hier = ma === maandag(X.VD), i, d, voor = '', na = '', nv = 0, vk = '';
    if (rust(ma)) return (hier ? dagRij(X.VD) : '') + vrijVak(ma);
    for (i = 0; i < 7; i++){ d = plus(ma, i); if (hier && d < X.VD){ voor += dagRij(d); nv += vanDag(d).length; } else if (d !== X.VD || !hier) na += dagRij(d); }
    for (i = 0; i < 7; i++){ var q = vakVan(plus(ma, i)); if (q){ vk = groepUit('x') ? '' : '<p class="ka-tvak">' + teken('x', 32) + '<span>' + vakTekst(q) + ' van ' + dm(q[0], 1) + ' tot en met ' + dm(plus(q[1], -1), 1) + '</span></p>'; break; } }
    return (hier ? dagRij(X.VD) + (nv ? '<button type="button" class="ka-eerder" data-kadoe="eerder" aria-expanded="' + st.eerder + '">' + (st.eerder ? 'Verberg eerder deze week' : 'Eerder deze week (' + nv + ')') + '</button>' + (st.eerder ? voor : '') : '') : '') + loopt(ma) + na + vk + legeDagen(ma, hier ? X.VD : '');
  }
  function telefoon(){
    var ma = st.week, h = '<section class="ka-week ka-telw' + (ma === maandag(X.VD) ? ' ka-hier' : '') + '" aria-labelledby="kaTitel">' + weekkop(ma) + telWeek(ma) + '</section>', n = 1 + st.meer, i, v;
    for (i = 1; i <= n; i++){ v = plus(ma, i * 7); if (dagen(X.W0, v) / 7 >= X.NW) break; h += '<section class="ka-week ka-telw ka-na"><h3 class="cp-k2"><span class="cp-hand">' + wanneer(v) + '</span>' + hl(weekNaam(v)) + '</h3>' + telWeek(v) + '</section>'; }
    v = plus(ma, i * 7); return h + (dagen(X.W0, v) / 7 < X.NW ? '<button type="button" class="cb-knop cb-rand ka-breed ka-meer" data-kadoe="meer">Toon ook de week van ' + dm(v, 1) + '</button>' : '');
  }

  /* ---------- onder de planner: uitleg en schakelaars, oefenen, en wat geen vaste dag heeft ---------- */
  function onder(){
    var er = {}, l = X.l, niet = (l.programma || []).filter(function(r){ return r.niet; }), rust = (l.programma || []).filter(function(r){ return !r.niet && r.t && r.rust; }), volg = (C.SEIZOENEN || []).filter(function(s){ return X.J.length && s.jaar > X.J[0].jaar; }), nv = volg.filter(function(s){ return s.jaar === volg[0].jaar; }).length;
    X.EV.concat(X.SP).forEach(function(x){ er[x.k] = 1; });
    return '<div class="ka-onderw"><section class="ka-soort"><h3 class="cp-k2">Wat zie je?</h3><p class="cb-klein">Zet uit wat je even niet wilt zien.</p><div class="ka-grp">' + GROEP.map(function(g){ var s = g[2].filter(function(k){ return er[k]; }); return s.length ? '<div><button type="button" role="switch" aria-checked="' + !st.uit[g[0]] + '" data-kagroep="' + g[0] + '"><i></i>' + g[1] + '</button><ul>' + s.map(function(k){ return '<li>' + teken(k) + '<span>' + S[k][0] + '</span></li>'; }).join('') + '</ul></div>' : ''; }).join('') + '</div>' +
      '<p class="ka-leg"><b>De streepjes bovenaan</b><span><i class="ka-w"></i>winst</span><span><i class="ka-g"></i>gelijk</span><span><i class="ka-v"></i>verlies</span><span><i class="ka-punt"></i>komt nog</span><span><i class="ka-bk ka-w"></i>beker</span><span><i class="ka-open"></i>nog niet bekeken</span><span><i class="ka-lijn"></i>markt open</span><span><em></em>update</span></p></section>' +
      '<section class="ka-oefv"><h3 class="cp-k2">Tussendoor oefenen</h3><div class="cp-oefenvak" id="cpOefen" tabindex="-1">' + K.oefenKaart() + '</div><button type="button" class="cb-link" data-naar="beker">Bekijk het bekerschema</button></section></div>' +
      '<details class="ka-uitl" id="kaUitleg"><summary>Wanneer wordt er gespeeld?</summary><p>De competitie speelt op dinsdag, donderdag en zaterdag om 12.00 uur. Soms komt er een andere dag bij, zodat het seizoen voor de vakantie klaar is. De beker is op vrijdag om 12.00 uur. Bij een oneven aantal clubs is elke ronde één club vrij. Die speelt vriendschappelijk. Veilingen sluiten om 16.00 uur, de Pupil van de week op vrijdag om 12.00 uur.</p>' +
      (X.J.length ? '<p>Dit schooljaar ' + (X.J.length === 1 ? 'is er één competitie' : 'zijn er ' + (TEL[X.J.length] || X.J.length) + ' competities') + (X.J[0].nr === 1 ? ', omdat Clubbaas pas in november begon' : '') + '.' + (nv ? ' Volgend schooljaar zijn het er ' + (TEL[nv] || nv) + '.' : '') + '</p>' : '') +
      (rust.length ? '<p>Op ' + mv(rust.length, 'speeldag', 'speeldagen') + ' speelt alleen een grotere divisie. Jouw club speelt dan vriendschappelijk, en die uitslag telt niet mee.</p>' : '') +
      (niet.length ? '<p>' + (niet.length > 1 ? 'Ronde ' + niet[0].ronde + ' tot en met ' + niet[niet.length - 1].ronde : 'Ronde ' + niet[0].ronde) + ' speelde je club nog niet mee.</p>' : '') + '</details>' +
      (X.los.length ? '<details class="ka-uitl"><summary>Ook gespeeld, zonder vaste dag (' + X.los.length + ')</summary><ul class="ka-zonder">' + X.los.map(function(x){ var y = Object.assign({}, x, { sub: x.k === 'c' ? x.sub : S[x.k][0] + ', ' + x.sub }); if (!y.wed) y.s = S[x.k][0] + ', ' + x.sub; return kaart(y); }).join('') + '</ul></details>' : '');
  }

  /* ---------- tekenen en bedienen ---------- */
  function binnen(){
    var ma = st.week, h = '', r = $('kaRol'), i, l = '', rest = X.NW - 1 - Math.round(dagen(X.W0, ma) / 7), n = st.alles ? rest : Math.min(4, rest); rolWas = r ? r.scrollLeft : null;
    if (KLEIN.matches) h = telefoon();
    else {
      h = week(ma); for (i = 1; i <= n; i++) l += rij(plus(ma, i * 7));
      if (l) h += '<section class="ka-daarna"><div class="ka-dk"><h3 class="cp-k2">Daarna</h3><p class="cb-klein">Tik op een week, dan wordt hij groot.</p></div><ol>' + l + '</ol>' + (rest > 4 ? '<button type="button" class="cb-link" data-kadoe="alles">' + (st.alles ? 'Toon alleen de komende maand' : 'Toon alles tot de zomer') + '</button>' : '') + '</section>';
    }
    return '<div class="ka-plank" style="--k7:' + kolommen(ma) + '">' + strook() + h + '</div>' + onder();
  }
  function html(o){
    /* staat de agenda nog niet in beeld, dan kom je van een ander scherm: begin bij deze week */
    var er = $('kaAgenda'), was = X && X.VD; maak(o);
    if (!er || !st.week || was !== X.VD){ st.meer = 0; st.eerder = false; st.alles = false; naarWeek(maandag(X.VD)); } else { var w = st.meer; naarWeek(st.week); st.meer = w; }
    return '<div class="ka" id="kaAgenda">' + binnen() + '</div>';
  }
  function na(){
    var o = $('kaRol'), c = o && o.querySelector('[aria-current]'); if (!c) return;
    var wil = c.parentNode.offsetLeft - o.clientWidth / 2 + c.offsetWidth / 2;
    if (rolWas != null) o.scrollLeft = rolWas;
    if (rolWas != null && !rustig()) o.scrollTo({ left: wil, behavior: 'smooth' }); else o.scrollLeft = wil;
    haal();
  }
  /* alleen de agenda opnieuw. Het oefenformulier blijft hetzelfde element, zodat een keuze daarin niet wegvalt */
  function opnieuw(focus, vers){
    var el = $('kaAgenda'); if (!el || !O) return;
    var a = document.activeElement, oef = $('cpOefen'), uitl = $('kaUitleg') && $('kaUitleg').open;
    if (vers && a && el.contains(a) && !oef.contains(a)) ['data-kaweek', 'data-kastap', 'data-karij', 'data-kadoe', 'data-kagroep', 'data-kijk', 'data-naar'].some(function(n){ if (!a.hasAttribute(n)) return false; focus = '[' + n + '="' + a.getAttribute(n).replace(/["\\]/g, '\\$&') + '"]'; return true; });
    if (vers) maak(O);
    var inOef = a && oef && oef.contains(a);
    el.innerHTML = binnen();
    var nw = $('cpOefen'); if (oef && nw) nw.parentNode.replaceChild(oef, nw);
    if (uitl) $('kaUitleg').open = true;
    na();
    if (inOef) a.focus({ preventScroll: true });
    else if (focus){ var f = el.querySelector(focus); if (!f || f.disabled) f = $('kaTitel'); if (f) f.focus({ preventScroll: true }); }
  }
  function schuif(el, blok){ if (el) el.scrollIntoView({ block: blok || 'start', behavior: rustig() ? 'auto' : 'smooth' }); }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#kaAgenda button'); if (!b || b.disabled || !X) return;
    var g = function(k){ return b.getAttribute(k); }, a = g('data-kadoe');
    if (g('data-kaweek')){ naarWeek(g('data-kaweek')); opnieuw('#kaRol [aria-current]'); }
    else if (g('data-kastap')){ naarWeek(plus(st.week, 7 * +g('data-kastap'))); opnieuw('[data-kastap="' + g('data-kastap') + '"]'); }
    else if (g('data-karij')){ naarWeek(g('data-karij')); opnieuw('#kaTitel'); schuif(document.querySelector('#kaAgenda .ka-plank')); }
    else if (g('data-kagroep')){ var q = g('data-kagroep'); st.uit[q] = !st.uit[q]; opnieuw('[data-kagroep="' + q + '"]'); }
    else if (a === 'vandaag'){ naarWeek(maandag(X.VD)); opnieuw('#kaTitel'); }
    else if (a === 'alles' || a === 'eerder'){ st[a] = !st[a]; opnieuw('[data-kadoe="' + a + '"]'); }
    else if (a === 'meer'){ st.meer++; opnieuw('[data-kadoe="meer"]'); }
    else if (a === 'uitleg'){ var u = $('kaUitleg'); u.open = true; schuif(u, 'center'); u.querySelector('summary').focus({ preventScroll: true }); }
    else if (a === 'oefen'){ var v = $('cpOefen'); schuif(v, 'center'); (v.querySelector('[data-oefenja], select, button') || v).focus({ preventScroll: true }); }
  });
  document.addEventListener('keydown', function(e){
    if (!X || !e.target.closest || !e.target.closest('#kaRol')) return;
    var z = { ArrowLeft: plus(st.week, -7), ArrowRight: plus(st.week, 7), PageUp: plus(st.week, -28), PageDown: plus(st.week, 28), Home: X.W0, End: plus(X.W0, X.NW * 7 - 7) }[e.key];
    if (z){ e.preventDefault(); naarWeek(z); opnieuw('#kaRol [aria-current]'); }
  });
  if (KLEIN.addEventListener) KLEIN.addEventListener('change', function(){ opnieuw(); });
  window.CLUBBAASAGENDA = { html: html, na: na, maak: maak };
})();
