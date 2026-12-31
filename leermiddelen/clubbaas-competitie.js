/* ============================================================================
   CLUBBAAS, update 2.2: het scherm Competitie met Stand, Wedstrijden en Beker, en het digibord dat uitslagen onthult.
   clubbaas.js laadt dit bestand (metCompetitie) zodra 2.2 open is en je een van die schermen opent. Gaat dat mis, dan
   tekent clubbaas.js de schermen van voor 2.2. K is de kern (window.CBKERN), L het late deel (window.CBLATER).
   Alles wat hier getekend wordt staat onder .cp, met klassen cp- en attributen data-cp.

   Ingangen (window.CBCOMP):
     teken(soort, extra)   soort: stand, wedstrijd of beker. extra 'voorspel' opent de ronde waarvoor je kunt voorspellen,
                           'agenda' de agenda, 'ronde' en 'stil' laten staan wat er stond; zonder extra begint het scherm vooraan
     kijk(w)               na het tekenen van de wedstrijdspeler: de weg terug en de knoppen Verslag, Cijfers en Na afloop
     stil(scherm)          opnieuw tekenen omdat er iets binnenkwam (een voorspelling van een andere club)
     bord(o)               het digibord. o.div: ophalen (op ?bord=1), anders de divisie die in beeld staat

   Geen spoilers: M.zien is de laatste ronde waarvan je de uitslag mag zien. Staat er een wedstrijd klaar die je nog niet
   bekeek (K.ongezien), dan rekent alles met de stand van ervoor (standVan). Voor de beker staat die grens in dicht().
   ============================================================================ */
(function(){
  'use strict';
  var K = window.CBKERN, L = window.CBLATER;
  if (!K || !L || window.CBCOMP) return;
  /* een oude clubbaas-later.js uit de voorraad (traag internet) kent deze ingangen niet: dan tekent clubbaas.js de oude schermen */
  if (['agendaItems', 'jaarStrook', 'kerstAankondiging', 'pouleVsp', 'vspTel', 'speelVerloop', 'bekerTijd', 'troostTijd'].some(function(f){ return typeof L[f] !== 'function'; })) return;
  var C = K.C, R = K.R, esc = K.esc, $ = function(i){ return document.getElementById(i); };

  var st = { ronde: 0, wmode: 'ronde', alles: false, meer: false, alletop: false, menu: false, maand: '', dag: '', zoek: '', allep: false, bkalles: {}, vtab: 'verslag', bord: '', onthuld: 0, bordM: null, bordN: 0 };
  var MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var MK = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var VW = { w: 'winst', g: 'gelijk', v: 'verlies', '-': 'vrij' };
  function mv(n, e, m){ return n + ' ' + (n === 1 ? e : m); }
  function hl(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  /* datums als jjjj-mm-dd: zo hangt niets af van de tijdzone van het apparaat */
  function D(s){ return new Date(String(s).slice(0, 10) + 'T12:00:00Z'); }
  function dl(s){ var d = D(s); return DAG[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MND[d.getUTCMonth()]; }
  function dk(s){ var d = D(s); return DAG[d.getUTCDay()].slice(0, 2) + ' ' + d.getUTCDate() + ' ' + MK[d.getUTCMonth()]; }
  function kd(s){ var d = D(s); return DAG[d.getUTCDay()].slice(0, 2) + ' ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1); }
  function plus(s, n){ return new Date(D(s).getTime() + n * 864e5).toISOString().slice(0, 10); }
  function iso(t){ return C.dagVan(t); }
  function vandaag(){ return iso(K.nu()); }
  function uur(t){ return K.uurTekst(t) + ' uur'; }
  function rustig(){ return K.rustig(); }
  function lg(c, m){ return c && c.logo ? K.metSterren(C.clubLogo(c, m), c.jij ? C.sterVoor(K.club) : C.sterVan(c), m, c.k2) : '<i class="cp-leeglogo" style="width:' + m + 'px;height:' + m + 'px"></i>'; }
  function kaal(c, m){ return c && c.logo ? C.clubLogo(c, m) : '<i class="cp-leeglogo" style="width:' + m + 'px;height:' + m + 'px"></i>'; }
  function gz(naam, m, c){ return '<span class="cp-gz" style="--cp-r:' + esc((c && c.k1) || '#83A5F2') + ';width:' + m + 'px;height:' + m + 'px" aria-hidden="true">' + (window.AVATAR ? AVATAR.svg(naam, m) : '') + '</span>'; }
  function link(attr, tekst){ return '<button type="button" class="cb-link" ' + attr + '>' + tekst + '</button>'; }
  function knop(soort, attr, tekst){ return '<button type="button" class="cb-knop ' + soort + '" ' + attr + '>' + tekst + '</button>'; }
  var VOL = 'cb-koraal', RAND = 'cb-rand', LICHT = 'cb-rand cp-licht';
  function ic(oud, naam, maat, o){ return K.ic ? K.ic(oud, naam, maat, o) : oud; }   /* de eigen iconen, zie ic in clubbaas.js */
  function bekerIc(m, wit, naam){ return ic('<svg width="' + m + '" height="' + m + '" viewBox="0 0 40 40" aria-hidden="true"><path d="M11 5h18v10a9 9 0 0 1-18 0zM11 9H5c0 7 3 10 7 10M29 9h6c0 7-3 10-7 10M20 24v6M12 34h16M15 30h10v4H15z" fill="none" stroke="' + (wit || 'currentColor') + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>', naam || 'beker', m > 28 ? 32 : 24, wit ? { klasse: 'ic-opdonker' } : null); }
  var BEKERIC = { 'Lentebeker': 'lentebeker', 'Klassenbeker': 'beker', 'Kerstbeker': 'kerstbeker', 'Supercup': 'supercup', 'Play-offs': 'playoffs' };

  /* ---------- alle uitslagen van een divisie (server/clubbaas-ronde.js). Lukt dat niet, dan werkt het scherm met wat er wel is ---------- */
  var rc = {};
  function rSleutel(l){ return [l.div || 1, l.seizoen || 1, l.ronde || 0].join('|'); }
  function rHaal(l, klaar){
    if (!l || !l.ronde) return null;
    var s = rSleutel(l), x = rc[s];
    if (x && (x.r || x.bezig || Date.now() - x.t < 60000)){ if (x.bezig && klaar) x.wacht.push(klaar); return x.r || null; }
    x = rc[s] = { bezig: true, wacht: klaar ? [klaar] : [], t: Date.now() };
    K.api('/ronde?div=' + (l.div || 1)).then(function(j){
      x.bezig = false; x.t = Date.now();
      if (j && j.ok && Array.isArray(j.r)){
        x.r = {}; x.laatst = 0;
        j.r.forEach(function(q){ x.r[q[0]] = { dag: q[1], w: q[2].map(function(w){ return { m: w[0], t: j.namen[w[1]], u: j.namen[w[2]], s: [w[3], w[4]] }; }) }; x.laatst = Math.max(x.laatst, q[0]); });
      }
      var wl = x.wacht; x.wacht = []; if (x.r) wl.forEach(function(f){ f(); });
    });
    return null;
  }

  /* ---------- het model: een divisie met je eigen programma en wat je al mag zien ---------- */
  function maak(l, eigen){
    var M = { l: l, eigen: !!eigen, clubs: l.clubs || [], N: l.ronde || 0, div: l.div || 1, per: {}, rij: {}, dicht: {}, los: [], ik: null };
    M.R = rHaal(l, function(){ opnieuwStil(); });
    M.clubs.forEach(function(c){ M.per[c.naam] = c; if (c.jij) M.ik = c; });
    var laatsteEcht = 0, straks = 0;
    if (eigen) (l.programma || []).forEach(function(r){
      if (r.rust && r.t) return;
      M.rij[r.ronde] = r; laatsteEcht = Math.max(laatsteEcht, r.ronde);
      if (r.t){ straks++; if (!r.vrij) M.straks = M.straks || r.ronde; }
    });
    /* speelt een andere divisie langer door, dan staan er achteraan alleen nog vrije rondes: die horen niet bij jouw seizoen */
    if (eigen && M.straks){ var ve = laatsteEcht; while (ve > M.N && (M.rij[ve] || { vrij: 1 }).vrij) ve--; if (laatsteEcht - ve > 1){ for (var q0 = laatsteEcht; q0 > ve; q0--) delete M.rij[q0]; laatsteEcht = ve; } }
    M.tot = eigen ? Math.max(laatsteEcht, 1) : l.rondes || M.N;
    /* na de laatste ronde van je divisie spelen grotere divisies soms door: dan telt de laatste ronde met uitslagen */
    if (eigen && !straks){ var x = rc[rSleutel(l)]; if (x && x.laatst) M.tot = Math.min(M.tot, x.laatst); }
    /* meekijken bij een divisie die al klaar is, terwijl een grotere nog speelt */
    if (!eigen){ var y = rc[rSleutel(l)]; if (y && y.laatst && y.laatst < M.N) M.N = M.tot = y.laatst; }
    M.klaar = eigen && M.N > 0 && !straks;
    if (M.klaar) M.N = Math.min(M.N, M.tot);
    M.zien = M.N;
    if (eigen) (K.club.nieuws || []).forEach(function(n){
      if (!K.ongezien(n) || (n.s !== 'wedstrijd' && n.s !== 'vrij')) return;
      var sl = K.wedSleutel(n), r = Object.keys(M.rij).filter(function(k){ var u = M.rij[k].uitslag; return u && u.dag + '|' + u.div + '|' + u.m === sl; })[0];
      if (r){ M.dicht[r] = n; M.zien = Math.min(M.zien, +r - 1); } else M.los.push(n);
    });
    M.bij = M.zien >= M.N;
    M.mem = {};
    return M;
  }
  function eigenM(){ return maak(K.liga || {}, true); }
  function clubVan(M, naam){ return M.per[naam] || { naam: naam, k1: '#83A5F2', k2: '#FBF6F1', logo: 'voetbal', vorm: 'schild' }; }
  function uitslagen(M, r){ if (M.R && M.R[r]) return M.R[r]; var q = M.l.laatste; return q && q.ronde === r && (q.wedstrijden || []).length ? { dag: q.dag, w: q.wedstrijden } : null; }
  /* jouw wedstrijd in een ronde: s met je eigen goals voorop */
  function tegen(M, r){
    var x = M.rij[r]; if (!x || x.niet) return { niet: true };
    var u = x.uitslag, c = x.naam ? { naam: x.naam, k1: x.k1, k2: x.k2, logo: x.logo, vorm: x.vorm, letters: x.letters, emb: x.emb } : null;
    if (c && M.per[c.naam]) c = M.per[c.naam];
    return { vrij: !!x.vrij, thuis: !!x.thuis, c: c, t: x.t || 0, s: u ? [u.voor, u.tegen] : null, kijk: u && u.m != null ? u.dag + '|' + u.div + '|' + u.m : '', dag: u ? u.dag : '' };
  }
  function dagVan(M, r){ var x = M.rij[r] || {}, u = uitslagen(M, r); return x.t ? iso(x.t) : x.uitslag && x.uitslag.dag ? x.uitslag.dag : u ? u.dag : ''; }
  /* de plek en de punten na elke ronde: van de server (verloop), anders uitgerekend uit de uitslagen */
  function historie(M){
    if (M.hist) return M.hist;
    var v = M.l.verloop, h = { r: [], plek: {}, p: {} };
    if (v && v.punten && v.rondes && v.rondes.length) h = { r: v.rondes, plek: v.namen, p: v.punten };
    else if (M.R){
      var stand = {}, echt = M.clubs.map(function(c){ stand[c.naam] = { p: 0, s: 0, d: 0 }; h.plek[c.naam] = []; h.p[c.naam] = []; return c.naam; });
      Object.keys(M.R).map(Number).sort(function(a, b){ return a - b; }).forEach(function(r){
        h.r.push(r);
        M.R[r].w.forEach(function(w){ [[w.t, w.s[0], w.s[1]], [w.u, w.s[1], w.s[0]]].forEach(function(q){ var x = stand[q[0]]; if (!x) return; x.p += q[1] > q[2] ? 3 : q[1] === q[2] ? 1 : 0; x.s += q[1] - q[2]; x.d += q[1]; }); });
        echt.slice().sort(function(a, b){ var x = stand[a], y = stand[b]; return y.p - x.p || y.s - x.s || y.d - x.d; }).forEach(function(n, i){ h.plek[n].push(i + 1); h.p[n].push(stand[n].p); });
      });
    }
    return (M.hist = h);
  }
  function plekNa(M, naam, r){ var h = historie(M), i = h.r.indexOf(r), a = h.plek[naam]; return i >= 0 && a ? a[i] || 0 : 0; }
  /* de stand na ronde k: de stand van nu, min de uitslagen van daarna. null als die uitslagen er (nog) niet zijn */
  function standVan(M, k){
    if (M.mem[k] !== undefined) return M.mem[k];
    var T = M.clubs.map(function(c){ return { c: c, naam: c.naam, p: c.p || 0, w: c.w || 0, g: c.g || 0, v: c.v || 0, dv: c.dv || 0, dt: c.dt || 0 }; }), per = {}, r, ok = true;
    T.forEach(function(x){ per[x.naam] = x; });
    for (r = M.N; r > k; r--){
      var u = uitslagen(M, r); if (!u){ ok = false; break; }
      u.w.forEach(function(w){ [[w.t, w.s[0], w.s[1]], [w.u, w.s[1], w.s[0]]].forEach(function(q){
        var x = per[q[0]]; if (!x) return; var l = q[1] > q[2] ? 'w' : q[1] === q[2] ? 'g' : 'v';
        x[l]--; x.p -= l === 'w' ? 3 : l === 'g' ? 1 : 0; x.dv -= q[1]; x.dt -= q[2];
      }); });
    }
    if (!ok) return (M.mem[k] = null);
    if (!k) T.sort(function(a, b){ return a.naam.localeCompare(b.naam); });
    else if (k < M.N) T.sort(function(a, b){ return b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv || (plekNa(M, a.naam, k) || 99) - (plekNa(M, b.naam, k) || 99); });
    var echt = T.filter(function(x){ return !x.c.bot; });
    T.forEach(function(x, i){ x.plek = i + 1; x.saldo = x.dv - x.dt; x.gs = x.w + x.g + x.v; x.er = echt.indexOf(x); x.vorm = vormVan(M, x.c, k); var o = k > 1 ? plekNa(M, x.naam, k - 1) : 0; x.op = o ? o - x.plek : 0; });
    zones(M, T, echt.length, k);
    T.eind = k > 0 && k === M.N && k >= M.tot && (!M.eigen || M.klaar);
    T.echt = echt; T.ik = T.filter(function(x){ return x.c.jij; })[0] || null; T.k = k;
    return (M.mem[k] = T);
  }
  function vormVan(M, c, k){
    var uit = [], r;
    if (M.R) for (r = k; r > 0 && uit.length < 5; r--){
      if (!M.R[r]) continue;
      var w = M.R[r].w.filter(function(q){ return q.t === c.naam || q.u === c.naam; })[0]; if (!w){ uit.unshift('-'); continue; }
      var a = w.t === c.naam ? w.s[0] : w.s[1], b = w.t === c.naam ? w.s[1] : w.s[0]; uit.unshift(a > b ? 'w' : a === b ? 'g' : 'v');
    }
    if ((!uit.length || !/[wgv]/.test(uit.join(''))) && c.reeks) uit = String(c.reeks).split('').slice(0, k < M.N ? k - M.N : undefined).slice(-5);
    return uit;
  }
  function zones(M, T, ne, k){
    var l = M.l, div = M.div, kr = l.krimp, meer = div < (l.divisies || 1), deg = meer ? R.promotie : 0, neer = kr ? kr.omlaag : deg, po = kr ? 0 : R.playoff;
    M.z = { kr: kr, deg: deg, neer: neer, po: po, meer: meer };
    T.forEach(function(x){
      var e = x.er;
      x.z = !k || e < 0 ? '' : e === 0 && div === 1 ? 'kamp' : e < R.promotie && div > 1 ? 'op' : e >= ne - deg ? 'neer' : e >= ne - neer ? 'door' :
        po && ((e < R.promotie + po && div > 1) || (e >= ne - R.promotie - po && meer)) ? 'po' : '';
    });
  }
  /* pas na de laatste ronde van de divisie staat het vast; tot dan is het de plek waar een club nu op staat */
  var ZN = { kamp: 'kampioen', op: 'promotie', neer: 'degradatie', door: 'schuift door', po: 'play-offs' }, ZNU = { kamp: 'koploper', op: 'plek voor promotie', neer: 'plek voor degradatie', door: 'plek om door te schuiven', po: 'plek voor play-offs' };
  /* in de tabel van de leerling is minder ruimte: anders valt een lange clubnaam weg. Voorlezen krijgt de hele tekst */
  var ZNK = { kamp: 'koploper', op: 'nu promotie', neer: 'nu degradatie', door: 'schuift nu door', po: 'nu play-offs' };
  /* staat er een computerclub boven, dan is deze club geen koploper: een computerclub kan alleen geen kampioen worden */
  function zoneNaam(T, x){ return !T.eind && x.z === 'kamp' && x.plek > 1 ? 'plek voor de titel' : (T.eind ? ZN : ZNU)[x.z]; }
  function zoneKort(T, x){ var l = zoneNaam(T, x), k = T.eind ? l : x.z === 'kamp' && x.plek > 1 ? 'nu titelplek' : ZNK[x.z]; return k === l ? l : '<span aria-hidden="true">' + k + '</span><span class="sronly">' + l + '</span>'; }
  function vorm(v){ return '<span class="cp-vorm" role="img" aria-label="' + (v.length ? 'Laatste wedstrijden, oud naar nieuw: ' + v.map(function(x){ return VW[x]; }).join(', ') : 'nog geen wedstrijden') + '">' + v.map(function(x){ return '<i class="cp-' + (x === '-' ? 'r' : x) + '"></i>'; }).join('') + '</span>'; }
  function letters(v){ return '<span class="cp-letters" role="img" aria-label="Laatste vijf, oud naar nieuw: ' + v.map(function(x){ return VW[x]; }).join(', ') + '">' + v.map(function(x){ return '<i class="cp-' + (x === '-' ? 'r' : x) + '">' + (x === '-' ? '' : x.toUpperCase()) + '</i>'; }).join('') + '</span>'; }
  function volgende(M){ return M.straks || 0; }
  function nogTeSpelen(M){ var n = 0; Object.keys(M.rij).forEach(function(r){ var x = M.rij[r]; if (!x.vrij && !x.niet && (x.t || +r > M.zien)) n++; }); return n; }

  /* ---------- stand: waar speel je voor. Het eerste doel is het enige dat de telefoon bovenaan toont ---------- */
  function volgSeizoen(l){ var s = (C.SEIZOENEN || []).filter(function(x){ return x.nr === (l.seizoen || 1) + 1; })[0]; return s ? 'Seizoen ' + s.nr + ' begint ' + dl(s.van) + '. ' : ''; }
  function bekerStraks(l){
    var ik = (l.beker || {}).ik, t = l.tegen;
    if (K.spoiler('beker')) return '';
    if (t && t.beker && !t.vrij) return hl((iso(t.tijd) === vandaag() ? 'vandaag' : iso(t.tijd) === plus(vandaag(), 1) ? 'morgen' : dl(iso(t.tijd)))) + ' speel je voor de ' + esc(t.beker) + ' tegen ' + esc(t.naam) + '.';
    if (ik && ik.tegen && !l.beker.klaar && l.beker.volgende) return hl(dl(iso(l.beker.volgende))) + ' speel je de ' + esc(ik.ronde) + ' van de Klassenbeker.';
    return '';
  }
  function inzet(M, T){
    var l = M.l, ik = T.ik, uit = [], rest = nogTeSpelen(M), max = rest * 3, z = M.z, opN = M.div > 1 ? C.divNaam(M.div - 1) : '', bk = bekerStraks(l);
    if (!ik) return { kop: '', li: [], slot: '' };
    var E = T.echt, ne = E.length, e = E.indexOf(ik) + 1, B2 = bekerIc(34, '#FBF6F1', /Kerstbeker/.test(bk) ? 'kerstbeker' : /Supercup/.test(bk) ? 'supercup' : 'beker');
    if (!T.k){
      if (opN) uit.push([R.promotie, 'clubs gaan omhoog naar de ' + opN + '. Dat zijn de nummers 1 en 2.']); else uit.push([1, 'Word je eerste, dan ben je kampioen en speel je de Supercup.']);
      if (opN && z.po) uit.push([R.promotie + R.playoff, 'Bij de beste vier? Dan speel je minstens play-offs om promotie.']);
      if (bk) uit.push([B2, bk]);
      return { kop: 'Waar je voor speelt', li: uit, slot: rest ? 'Nog ' + mv(rest, 'wedstrijd', 'wedstrijden') + ', dus nog ' + max + ' punten te halen.' : '' };
    }
    /* hoeveel wedstrijden een andere club nog kan hebben. Bij een oneven aantal clubs is dat niet altijd evenveel als jij; een ruime
       schatting, want hieronder staat alleen wat zeker is */
    var vol = T.reduce(function(m, x){ return Math.max(m, x.gs); }, ik.gs + rest);
    function over(x){ return Math.max(0, Math.min(M.tot - T.k, vol - x.gs + 1)); }
    var hoog = T.filter(function(x){ return x !== ik && x.p > ik.p + max; }).length + 1, laag = T.length - T.filter(function(x){ return x !== ik && x.p + 3 * over(x) < ik.p; }).length;
    var plekZin = hoog === laag ? 'Je eindigt zeker op plek ' + hoog + '.' : 'Je eindigt ergens tussen plek ' + hoog + ' en plek ' + laag + '.';
    var po = l.playoff && !l.playoff.klaar && l.playoff.weds.filter(mijnW)[0];
    /* jij bent klaar (of vrij in de laatste ronde), maar anderen spelen nog */
    if (!rest && M.bij && !M.klaar && !po && T.some(function(x){ return x.gs < ik.gs; })){
      var na = T.filter(function(x){ return x !== ik && x.plek > ik.plek && x.p + 3 * over(x) >= ik.p; });
      if (na.length) uit.push([na.length, (na.length === 1 ? 'club kan' : 'clubs kunnen') + ' je nog voorbij. ' + esc(na[0].naam) + (na[0].p === ik.p ? ' heeft evenveel punten.' : ' staat ' + mv(ik.p - na[0].p, 'punt', 'punten') + ' achter je.')]);
      if (bk) uit.push([B2, bk]);
      return { kop: 'Jij bent klaar, anderen spelen nog', li: uit, slot: plekZin };
    }
    if (!rest && M.bij){
      if (po) uit.push([ik.plek + 'e', 'Je speelt play-offs. Win je, dan speel je volgend seizoen in de ' + C.divNaam(po.boven) + '.'], [R.playoffWinst, 'munten krijg je als je de play-off wint. Verlies je, dan krijg je er ' + R.playoffVerlies + '.']);
      else uit.push([0, 'punten: zo begint iedereen aan het volgende seizoen.']);
      return { kop: 'Het seizoen zit erop', li: uit, slot: volgSeizoen(l) };
    }
    /* de grenzen gelden voor echte clubs; de tekst noemt de plek zoals hij in de tabel staat */
    function q(k){ return E[Math.max(0, Math.min(ne, k) - 1)]; }
    function om(k, tekst){ var g = q(k).p - ik.p; return g > max ? null : g <= 0 ? ['=', 'Evenveel punten als plek ' + q(k).plek + '. ' + tekst] : [g, (g === 1 ? 'punt' : 'punten') + ' tot plek ' + q(k).plek + '. ' + tekst]; }
    function los(k, tekst){ var g = ik.p - q(k).p; return g <= 0 ? ['=', 'Evenveel punten als plek ' + q(k).plek + ', ' + tekst] : [g, (g === 1 ? 'punt' : 'punten') + ' boven plek ' + q(k).plek + ', ' + tekst]; }
    var veilig = z.meer ? ne - Math.max(z.neer, R.promotie + z.po) : ne, a = null, net = null;
    if (veilig < 1) veilig = ne;
    if (e > veilig){
      a = om(veilig, 'Op die plek blijf je in deze divisie.');
      if (!a && z.po && e > ne - z.deg) a = om(ne - z.deg, 'Daar speel je play-offs om te blijven.');
      net = a ? veilig : 0;
    } else if (e === 1) a = ne > 1 ? los(2, 'je eerste achtervolger.') : null;
    else if (M.div === 1 || e === 2){ a = om(1, 'Daar word je kampioen.'); net = 1; }
    else if (e <= R.promotie + z.po || !z.po){ a = om(R.promotie, 'Daar promoveer je.'); net = R.promotie; }
    else { a = om(R.promotie + z.po, 'Daar speel je play-offs om promotie.'); net = R.promotie + z.po; }
    if (a) uit.push(a);
    if (e > 1 && net !== e - 1){ var b = q(e - 1), g1 = b.p - ik.p; uit.push(g1 ? [g1, (g1 === 1 ? 'punt' : 'punten') + ' tot ' + esc(b.naam) + ', de club net boven je.'] : ['=', 'Evenveel punten als ' + esc(b.naam) + '.' + (b.saldo > ik.saldo ? ' Zij hebben een beter doelsaldo.' : b.dv > ik.dv ? ' Zij maakten meer goals.' : '')]); }
    if (e <= veilig){
      if (M.div > 1 && e <= R.promotie && ne > R.promotie) uit.push(los(R.promotie + 1, 'waar je niet meer vanzelf promoveert.'));
      else if (M.div > 1 && z.po && e <= R.promotie + z.po && ne > R.promotie + z.po) uit.push(los(R.promotie + z.po + 1, 'waar je de play-offs net mist.'));
      else if (veilig < ne) uit.push(los(veilig + 1, z.kr ? 'waar clubs doorschuiven.' : z.po ? 'waar je play-offs speelt om te blijven.' : 'waar clubs een divisie omlaag gaan.'));
    }
    if (bk) uit.push([B2, bk]);
    var slot = 'Nog ' + mv(rest, 'wedstrijd', 'wedstrijden') + ', dus nog ' + max + ' punten te halen.';
    if (rest <= 3) slot = 'Nog ' + mv(rest, 'wedstrijd', 'wedstrijden') + '. ' + plekZin;
    return { kop: 'Waar je voor speelt', li: uit.slice(0, 3), slot: slot, troost: e > veilig ? 'Volgend seizoen begint iedereen weer op 0 punten. En in de beker telt je plek hier niet mee.' : '' };
  }
  function doelLi(l){ return l.map(function(x){ return '<li><span class="cp-n cp-num">' + x[0] + '</span><span>' + x[1] + '</span></li>'; }).join(''); }
  function verhaal(M, T){
    var r = volgende(M), ik = T.ik, z = [];
    if (!ik) return [''];
    if (!T.k){ var t0 = r ? tegen(M, r) : null; return ['Iedereen begint op nul punten.', t0 && t0.c ? 'Je eerste tegenstander is ' + esc(t0.c.naam) + '.' : '']; }
    var h = historie(M), pl = (h.plek[ik.naam] || []).filter(function(x, i){ return x && h.r[i] <= T.k; });
    if (M.klaar && M.bij) return ['Je sluit het seizoen af op plek ' + ik.plek + ', met ' + mv(ik.p, 'punt', 'punten') + '.', pl.length ? 'Je hoogste plek was ' + Math.min.apply(null, pl) + '.' : ''];
    var toen = T.k > 3 ? plekNa(M, ik.naam, T.k - 3) : 0;
    if (toen){ var d = toen - ik.plek; z.push(d > 0 ? mv(d, 'plek', 'plekken') + ' omhoog sinds ronde ' + (T.k - 3) + '.' : d === 0 ? 'Net zo hoog als drie rondes terug.' : 'Drie rondes terug stond je ' + toen + 'e.'); }
    var sp = eigenReeks(M, T.k), w = sp.slice(-3).filter(function(u){ return u === 'w'; }).length, n = 0;
    for (var i = sp.length - 1; i >= 0 && sp[i] !== 'v'; i--) n++;
    if (n >= 3) z.push('Je bent al ' + n + ' wedstrijden ongeslagen.'); else if (w && sp.length >= 3) z.push('Je won ' + (w === 1 ? 'er een' : 'er ' + w) + ' van je laatste drie wedstrijden.');
    else if (n) z.push('Je pakte ' + (sp[sp.length - 1] === 'w' ? 'drie punten' : 'een punt') + ' in je laatste wedstrijd.');
    return z.length ? z : ['Elke ronde telt: winst is 3 punten, gelijk is 1.'];
  }
  function eigenReeks(M, k){ var l = []; for (var r = 1; r <= k; r++){ var t = tegen(M, r); if (t.s && !t.vrij) l.push(t.s[0] > t.s[1] ? 'w' : t.s[0] === t.s[1] ? 'g' : 'v'); } return l; }
  function winZin(M, T){
    var r = volgende(M), ik = T.ik; if (!T.k || !r || !M.bij || !ik) return '';
    var b = T.filter(function(x){ return x !== ik && x.p >= ik.p + 3; }).length + 1;
    return b < ik.plek ? 'Win je ' + DAG[D(dagVan(M, r)).getUTCDay()] + ', dan kun je naar plek ' + b + '.' : '';
  }
  function lijntje(M, k){
    var h = historie(M), a = h.plek[(M.ik || {}).naam] || [], v = a.filter(function(x, i){ return x && h.r[i] <= k; }); if (v.length < 2) return '';
    var W = 220, H = 70, n = Math.max(2, M.clubs.length), x = function(i){ return (5 + i / Math.max(1, v.length - 1) * (W - 14)).toFixed(1); }, y = function(p){ return (6 + (p - 1) / (n - 1) * (H - 12)).toFixed(1); };
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6H' + W + 'M0 ' + (H - 6) + 'H' + W + '" stroke="#FBF6F1" stroke-opacity=".28" vector-effect="non-scaling-stroke"/><path d="' + v.map(function(p, i){ return (i ? 'L' : 'M') + x(i) + ' ' + y(p); }).join('') + '" fill="none" stroke="#FBF6F1" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M' + x(v.length - 1) + ' ' + y(v[v.length - 1]) + 'h.01" stroke="#F26749" stroke-width="13" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
  }
  function straksHtml(M, T){
    var l = M.l, r = volgende(M), a = M.ik, b, as, bs = '', dag, waar, thuis, onder = '', tijd, po = !r && l.playoff && !l.playoff.klaar && l.playoff.weds.filter(mijnW)[0];
    if (!a) return '';
    if (po){ thuis = !!(po.a && po.a.jij); b = thuis ? po.b : po.a; as = 'jouw club'; bs = b.plek ? b.plek + 'e' + (b.div ? ' in divisie ' + b.div : '') : ''; dag = iso(l.playoff.t); tijd = uur(l.playoff.t); waar = 'play-off'; }
    else if (!r) return '';
    else {
      var t = tegen(M, r), p = T.filter(function(x){ return x.naam === t.c.naam; })[0];
      b = t.c; thuis = t.thuis; bs = T.k && p ? p.plek + 'e, ' + mv(p.p, 'punt', 'punten') : 'nieuw seizoen'; as = T.k ? 'jij, ' + T.ik.plek + 'e' : 'jouw club'; dag = iso(t.t); tijd = uur(t.t); waar = t.thuis ? 'thuis' : 'uit'; onder = '<small>ronde ' + r + '</small>';
    }
    function kn(c, s){ return '<button type="button" class="cp-club" data-cpclub="' + esc(c.naam) + '">' + lg(c, 44) + '<span>' + esc(c.naam) + '</span><small>' + s + '</small></button>'; }
    return '<div class="cp-straks" aria-label="Je volgende wedstrijd">' + (thuis ? kn(a, as) : kn(b, bs)) + '<div class="cp-rond"><span class="cp-hand">' + waar + '</span><b>' + dk(dag) + '</b>' + tijd + onder + '</div>' + (thuis ? kn(b, bs) : kn(a, as)) + '</div>' +
      '<button type="button" class="cp-straks1" data-cpclub="' + esc(b.naam) + '">' + lg(b, 32) + '<span><b>' + (po ? 'Play-off tegen ' : thuis ? 'Thuis tegen ' : 'Uit bij ') + esc(b.naam) + '</b><small>' + dk(dag) + ', ' + tijd + (T.k && bs ? ', nu ' + bs : '') + '</small></span></button>';
  }
  function klaarstaan(M){
    var r = M.zien + 1, n = Object.keys(M.dicht).length, t = tegen(M, r), x = M.dicht[r];
    return '<p class="cp-verhaal">' + (n > 1 ? 'Je hebt ' + n + ' wedstrijden nog niet gezien. De eerste is ' : 'Je wedstrijd ') + (t.thuis ? 'thuis tegen ' : 'uit bij ') + esc(x.tegen) + (n > 1 ? '. ' : ' heb je nog niet gezien. ') + 'Dit is de stand van ervoor.</p><div class="cp-knoppen">' +
      knop(VOL, 'data-kijk="' + esc(K.wedSleutel(x)) + '"', 'Bekijk ' + (n > 1 ? 'ronde ' + r : 'je wedstrijd')) + knop(LICHT, 'data-cptoon="comp"', 'Toon de nieuwe stand') + '</div>';
  }
  function statusStip(c){ return c.bot ? '' : '<i class="cb-status ' + (c.jij ? 'online' : esc(c.status || 'weg')) + '"' + (c.jij ? '' : ' data-stn="' + esc(c.naam) + '"') + ' title="' + (c.jij || c.status === 'online' ? 'nu online' : c.status === 'recent' ? 'het afgelopen uur online' : 'langer dan een uur weg') + '"></i>'; }
  function tabel(M, T){
    var ik = T.ik, riv = (K.club.rivaal || {}).naam, speelt = T.k > 0;
    return '<table class="cp-st' + (st.alles ? ' cp-alles' : '') + '"><caption class="sronly">Stand van de ' + esc(C.divNaam(M.div)) + '</caption><thead><tr><th class="cp-pl" scope="col"><span class="sronly">Plek</span></th><th class="cp-c" scope="col">Club</th><th class="cp-vo" scope="col">Vorm</th><th class="cp-gs" scope="col"><abbr title="gespeelde wedstrijden">Gs</abbr></th><th class="cp-wgv" scope="col"><abbr title="gewonnen">W</abbr></th><th class="cp-wgv" scope="col"><abbr title="gelijk">G</abbr></th><th class="cp-wgv" scope="col"><abbr title="verloren">V</abbr></th><th class="cp-wgv cp-gl" scope="col">Goals</th><th class="cp-sa" scope="col">Saldo</th><th class="cp-pt" scope="col"><span class="cp-lang">Punten</span><span class="cp-kort">Ptn</span></th>' + (ik ? '<th class="cp-jv" scope="col">met jou</th>' : '') + '</tr></thead><tbody class="cp-num">' +
      T.map(function(x, i){
        var c = x.c, vz = i ? T[i - 1].z : null, d = ik ? x.p - ik.p : 0, na = ik && x !== ik && Math.abs(x.plek - ik.plek) <= 2;
        /* het woord van de zone staat op de eerste rij, maar nooit op je eigen rij: dan schuift het een rij op */
        var woord = x.z && !c.jij && (i === 0 || vz !== x.z || (T[i - 1].c.jij && (i === 1 || T[i - 2].z !== x.z)));
        return '<tr class="' + (c.jij ? 'cp-ik ' : na ? 'cp-na ' : '') + (x.z ? 'cp-z-' + x.z + ' ' : '') + (i && x.z !== vz ? 'cp-grens' : '') + '" data-cpclub="' + esc(c.naam) + '"><td class="cp-pl">' + (speelt ? x.plek + (x.op ? '<i class="' + (x.op > 0 ? 'cp-op' : 'cp-af') + '" role="img" aria-label="' + (x.op > 0 ? 'geklommen' : 'gezakt') + '"></i>' : '') : '') + '</td><td class="cp-c"><div class="cp-clubcel"><span class="cp-lg">' + lg(c, c.jij ? 34 : na ? 23 : 20) + statusStip(c) + '</span><button type="button" data-cpclub="' + esc(c.naam) + '" title="' + esc(c.naam) + '">' + esc(c.naam) + '</button>' + (c.jij ? '<span class="cp-hand">jouw club</span>' : riv && c.naam === riv && !c.bot ? '<span class="cp-hand">rivaal</span>' : c.bot ? '<small>computer</small>' : '') +
          (woord ? '<span class="cp-zone cp-' + x.z + '">' + zoneKort(T, x) + '</span>' : x.z ? '<span class="sronly">' + zoneNaam(T, x) + '</span>' : '') + '</div></td><td class="cp-vo">' + vorm(x.vorm) + '</td><td class="cp-gs">' + x.gs + '</td><td class="cp-wgv">' + x.w + '</td><td class="cp-wgv">' + x.g + '</td><td class="cp-wgv">' + x.v + '</td><td class="cp-wgv cp-gl">' + x.dv + '-' + x.dt + '</td><td class="cp-sa">' + (x.saldo > 0 ? '+' : '') + x.saldo + '</td><td class="cp-pt">' + x.p + '</td>' +
          (ik ? '<td class="cp-jv">' + (na && speelt ? (d > 0 ? d + ' meer' : d < 0 ? -d + ' minder' : 'evenveel') : '') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table>';
  }
  function divKeuze(M){
    var n = (K.liga && K.liga.divisies) || 1, eigen = (K.liga && K.liga.div) || 1, uit = '';
    if (n < 2) return '<h2 class="cp-divnaam">' + esc(C.divNaam(M.div)) + '</h2>';
    for (var d = 1; d <= n; d++) uit += '<button type="button" data-kijkdiv="' + d + '" aria-pressed="' + (d === M.div) + '"><span>' + esc(C.divNaam(d)) + '</span>' + (d === eigen ? '<small>jouw divisie</small>' : '') + '</button>';
    return '<h2 class="cp-divnaam"><button type="button" class="cp-divknop" data-cpmenu aria-expanded="' + st.menu + '">' + esc(C.divNaam(M.div)) + '<span class="sronly">, kies een andere divisie</span></button></h2>' + (st.menu ? '<div class="cp-divlijst">' + uit + '</div>' : '');
  }
  function tabelVak(M, T, eigen){
    var vrij = T.some(function(x){ return x.vorm.indexOf('-') >= 0; }), i = function(k){ return '<span class="cp-vorm"><i class="cp-' + k + '"></i></span>'; };
    var geen = T.k > 0 && !T.some(function(x){ return x.vorm.length; });
    return '<section class="cp-tabelvak' + (geen ? ' cp-geenvorm' : '') + '" aria-label="Stand"><div class="cp-tabelkop">' + divKeuze(M) + '<p>' + (T.k ? 'ronde ' + T.k + ' van ' + Math.max(M.tot, T.k) : 'seizoen ' + (M.l.seizoen || 1)) + '</p>' + link('data-cpdoe="alles" aria-pressed="' + st.alles + '"', st.alles ? 'Minder cijfers' : 'Alle cijfers') + '</div>' + tabel(M, T) + (eigen ? kanNog(M, T) : '') +
      '<div class="cp-onder"><span class="cp-vormleg" aria-hidden="true"><span>' + i('w') + 'winst</span><span>' + i('g') + 'gelijk</span><span>' + i('v') + 'verlies</span>' + (vrij ? '<span>' + i('r') + 'vrij</span>' : '') + '</span>' + link('data-cpdoe="regels"', 'Hoe werkt&nbsp;<span class="cp-lang">de competitie</span><span class="cp-kort">het</span>?') + '</div></section>';
  }
  /* de laatste drie rondes: wat kan er nog? Alleen op punten gerekend, dus gelijk eindigen telt als kan nog */
  function kanNog(M, T){
    var l = M.l, rest = (l.rondes || M.tot) - M.N, E = T.echt, ne = E.length; if (!T.k || !M.bij || M.klaar) rest = 0;
    rest = Math.min(rest, M.tot - M.N); if (rest < 1 || rest > 3 || ne < 2 || l.playoff) return '';
    var nm = function(a){ a = a.map(function(x){ return '<b>' + esc(x.x.naam) + '</b>'; }); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1]; };
    var inf = E.map(function(x){ return { x: x, best: E.filter(function(o){ return o !== x && o.p > x.p + 3 * rest; }).length + 1, slecht: ne - E.filter(function(o){ return o !== x && o.p + 3 * rest < x.p; }).length }; });
    var kamp = inf.filter(function(x){ return x.best === 1; }), z = [], neer = M.z.neer;
    z.push(kamp.length === 1 && kamp[0].slecht === 1 ? nm(kamp) + ' is zeker kampioen.' : 'Kampioen kan nog worden: ' + nm(kamp).replace(/ en (<b>[^<]*<\/b>)$/, ' of $1') + '.');
    if (M.div > 1){ var op = inf.filter(function(x){ return x.slecht <= R.promotie && !(kamp.length === 1 && x === kamp[0]); }); if (op.length) z.push('Zeker van promotie: ' + nm(op) + '.'); }
    if (neer){ var zk = inf.filter(function(x){ return x.best > ne - neer; }), kan = inf.filter(function(x){ return x.best <= ne - neer && x.slecht > ne - neer; }); if (zk.length) z.push('Volgend seizoen in de ' + esc(C.divNaam(M.div + 1)) + ': ' + nm(zk) + '.'); if (kan.length && kan.length <= 6) z.push('Strijdt nog om te blijven: ' + nm(kan) + '.'); }
    return '<p class="cp-kan">' + z.join(' ') + '</p>';
  }
  function tekenStand(){
    var l = K.ligaNu(); if (l.kijk) return kijkStand(maak(l, false));
    var M = eigenM(), T = standVan(M, M.zien);
    if (!T) return '<div class="cp-plek"><section class="cp-veld" aria-label="Jouw plek"><span class="cp-hand">even kijken</span>' + klaarstaan(M) + '</section></div>';
    var ik = T.ik, z = inzet(M, T), v = verhaal(M, T), wz = winZin(M, T), groot = T.length > 14 || M.klaar, h = '', lj = T.k > 1 ? lijntje(M, T.k) : '';
    var lijn = lj ? '<button type="button" class="cp-lijntje' + (groot ? ' cp-groot' : '') + '" data-cpdoe="seizoen">' + lj + '<span>Bekijk je seizoen</span></button>' : '';
    h += '<div class="cp-plek"><section class="cp-veld" aria-label="Jouw plek"><div class="cp-waar"><div><span class="cp-hand">' + (!T.k ? 'jullie beginnen' : M.bij ? 'jouw plek' : 'plek na ronde ' + M.zien) + '</span><p class="cp-cijfer" aria-label="' + (T.k && ik ? 'Je staat ' + ik.plek + 'e' : 'Nog 0 punten') + '">' + (T.k && ik ? ik.plek + '<sup>e</sup>' : '0') + '</p></div>' + (groot ? '<p class="cp-verhaal cp-naastje">' + v.join(' ') + '</p>' + lijn.replace(' cp-groot', ' cp-alleent') : lijn) + '</div>';
    if (!M.bij) h += klaarstaan(M);
    else h += (groot ? '' : '<p class="cp-verhaal"><span class="' + (wz ? 'cp-extra' : '') + '">' + v[0] + '</span> <span class="cp-extra">' + (v[1] || '') + '</span> ' + wz + '</p>') + (groot && wz ? '<p class="cp-verhaal cp-alleent">' + wz + '</p>' : '') + (groot ? lijn : '') + straksHtml(M, T);
    if (z.li.length) h += '<div class="cp-inzet"><h3>' + z.kop + '</h3><ul>' + doelLi(z.li) + '</ul>' + (z.slot ? '<p class="cp-slot">' + z.slot + '</p>' : '') + (z.troost ? '<p class="cp-slot">' + z.troost + '</p>' : '') + '</div>';
    h += '</section>' + tabelVak(M, T, true) + '</div>';
    if (z.li.length > 1 || z.slot) h += '<section class="cp-doelen"><h2 class="cp-k2">Waar je ook voor speelt</h2><ul>' + doelLi(z.li.slice(1)) + '</ul><p class="cb-klein">' + z.slot + ' ' + (z.troost || '') + '</p></section>';
    h += klaarRegels(M);
    if (l.indeling) h += '<section class="cp-regel"><b>De nieuwe indeling</b><p>Bekijk als show wie er dit seizoen in welke divisie speelt.</p>' + knop(RAND, 'data-chopen="indeling"', 'Bekijk de show') + '</section>';
    h += M.bij ? vspRegel(M) : '';
    if (!M.bij) h += '<p class="cb-klein cp-later">Topscorers, records en nieuws komen terug zodra je bij bent.</p>';
    else if (M.N) h += '<div class="cp-duo">' + topscorers(M) + '<div class="cp-meerknop">' + knop(RAND, 'data-cpdoe="meer" aria-expanded="' + st.meer + '"', st.meer ? 'Minder tonen' : 'Records, nieuws en top 10') + '</div><section class="cp-meervak' + (st.meer ? ' cp-aan' : '') + '">' + feiten(M, T) + nieuws(l) + '</section></div>';
    else { var vs = vorigSz(l); h += '<div class="cp-duo' + (vs ? '' : ' cp-begin') + '">' + (vs ? '<section><h2>Vorig seizoen</h2>' + link('data-szov="' + vs.seizoen + '"', 'Bekijk hoe seizoen ' + vs.seizoen + ' afliep') + '</section>' : '') + '<section>' + nieuws(l) + '</section></div>'; }
    if (K.club.plaats !== undefined) h += '<section class="cp-regel cp-metkaart"><img src="beeld/clubbaas-kaartje.webp" alt="" width="640" height="320" loading="lazy"><b>Clubs op de kaart</b><p>Rijd met je bus langs alle stadions.</p>' + knop(RAND, 'data-landkaart="kijk"', 'Open de kaart') + '</section>';
    return h + (M.N ? '<p class="cp-bordlink' + (st.meer ? ' cp-aan' : '') + '">' + link('data-cpbord="ronde"', 'Toon de ronde op het digibord') + '</p>' : '');
  }
  function vorigSz(l){ return (K.club.geschiedenis || []).filter(function(x){ return x.seizoen === (l.seizoen || 1) - 1 && !x.test; })[0]; }
  /* een beker- of vorige wedstrijd die je nog niet zag, en een uitnodiging om te oefenen */
  function klaarRegels(M){
    var h = '';
    M.los.concat(bekOng().slice(-1)).forEach(function(n){
      h += '<section class="cp-regel"><b>' + (n.s === 'beker' ? 'Je bekerwedstrijd staat klaar' : 'Je wedstrijd staat klaar') + '</b><p>' + (n.wat ? 'Je ' + n.wat : (n.s === 'beker' ? esc(hl(bekNaam(n))) + ' ' : '') + 'tegen ' + esc(n.tegen)) + '. Zie je hem eerst, dan lees je hier niets te vroeg.</p>' + knop(RAND, 'data-kijk="' + esc(K.wedSleutel(n)) + '"', 'Bekijk je wedstrijd') + '</section>';
    });
    return h;
  }
  function bekNaam(n){ return n.playoff ? n.rondeNaam : n.supercup ? 'Supercup' : n.lente ? 'Lentebeker' + (n.poule ? ', ' + n.rondeNaam : '') : (n.kerst ? 'Kerstbeker, ' : 'Klassenbeker, ') + (n.rondeNaam || ''); }
  function vspRegel(M){
    var v = M.l.voorspel; if (!v || !v.wedstrijden.length) return '<div class="cp-ruimte"></div>';
    var n = v.wedstrijden.length, k = v.wedstrijden.filter(function(w){ return w.k; }).length;
    return '<section class="cp-regel"><b>Voorspel ronde ' + v.ronde + '</b><p>' + (k === n ? 'Alles ingevuld. Wijzigen kan tot de aftrap.' : k ? k + ' van de ' + n + ' ingevuld.' : 'Goed voorspeld is ' + R.voorspelGoed + ' munten per wedstrijd.') + '</p><span class="cp-stap" role="img" aria-label="' + k + ' van ' + n + ' ingevuld">' + v.wedstrijden.map(function(_, i){ return '<i class="' + (i < k ? 'cp-ja' : '') + '"></i>'; }).join('') + '</span>' + knop(RAND, 'data-cpronde="' + v.ronde + '"', k === n ? 'Bekijken' : k ? 'Verder invullen' : 'Voorspellen') + '</section>';
  }
  function topscorers(M){
    var t = M.l.topscorers || []; if (!t.length) return '<section class="cp-leegvak"></section>';
    var a = t[0], al = st.alletop || st.meer, c = clubVan(M, a.club), huur = function(x){ return x.huur ? ', verhuurd aan ' + esc(x.huur) : ''; };
    return '<section><h2>Topscorers</h2><div class="cp-eerste">' + gz(a.naam, 72, c) + '<div><b>' + esc(a.naam) + '</b><span class="cb-klein">' + esc(a.club) + ', ' + mv(a.a, 'assist', 'assists') + huur(a) + '</span></div><p class="cp-g cp-num">' + a.g + '<small>' + (a.g === 1 ? 'goal' : 'goals') + '</small></p></div><ol class="cp-scl cp-num' + (al ? '' : ' cp-vijf') + '">' + t.slice(1, al ? 10 : 5).map(function(x, i){ return '<li class="' + (x.club === K.club.naam ? 'cp-mijn' : '') + '"><span>' + (i + 2) + '</span>' + gz(x.naam, 34, clubVan(M, x.club)) + '<span><b>' + esc(x.naam) + '</b><small>' + esc(x.club) + ', ' + mv(x.a, 'assist', 'assists') + huur(x) + '</small></span><b>' + x.g + '</b></li>'; }).join('') + '</ol>' + (t.length > 5 ? link('data-cpdoe="alletop" data-cptop', al ? 'Alleen de top 5' : 'Bekijk de top 10').replace('cb-link', 'cb-link cp-top10') : '') + '</section>';
  }
  function feiten(M, T){
    var E = T.echt, l = [];
    function best(f){ return E.slice().sort(function(a, b){ return f(b) - f(a) || (b.c.jij ? 1 : 0) - (a.c.jij ? 1 : 0); })[0]; }
    if (!E.length) return '';
    var a = best(function(x){ return x.dv; }), b = best(function(x){ return -x.dt; });
    l.push([a.dv, 'goals', esc(a.naam) + ' scoort het meest'], [b.dt, 'tegengoals', esc(b.naam) + ' krijgt er het minst']);
    if (M.R){
      var rk = {}, top = {}; Object.keys(M.R).map(Number).sort(function(x, y){ return x - y; }).forEach(function(r){ M.R[r].w.forEach(function(w){ [[w.t, w.s[0], w.s[1]], [w.u, w.s[1], w.s[0]]].forEach(function(q){ rk[q[0]] = q[1] < q[2] ? 0 : (rk[q[0]] || 0) + 1; top[q[0]] = Math.max(top[q[0]] || 0, rk[q[0]]); }); }); });
      var rx = best(function(x){ return top[x.naam] || 0; }); if (top[rx.naam] > 1) l.push([top[rx.naam], 'op rij zonder verlies', 'langste reeks: ' + esc(rx.naam)]);
    }
    var h = historie(M), klim = function(x){ var p = (h.plek[x.naam] || []).slice(2).filter(Boolean); return p.length ? Math.max.apply(null, p) - x.plek : 0; }, s = best(klim); if (klim(s) > 0) l.push([klim(s), klim(s) === 1 ? 'plek omhoog' : 'plekken omhoog', 'grootste klimmer: ' + esc(s.naam)]);
    var eig = 0, tg = null, reeks = 0, mx = 0; for (var r = 1; r <= M.N; r++){ var t = tegen(M, r); if (!t.s || t.vrij) continue; if (t.s[0] - t.s[1] > eig){ eig = t.s[0] - t.s[1]; tg = [t.s.join('-'), 'tegen ' + esc(t.c.naam) + ', ronde ' + r]; } reeks = t.s[0] < t.s[1] ? 0 : reeks + 1; mx = Math.max(mx, reeks); }
    if (tg) l.push([tg[0], 'jouw grootste zege', tg[1]]); if (mx) l.push([mx, 'jouw langste reeks', 'zonder verlies']);
    return '<h2>Records van dit seizoen</h2><ul class="cp-feit cp-num">' + l.map(function(x){ return '<li><span class="cp-n">' + x[0] + '</span><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></li>'; }).join('') + '</ul>';
  }
  var NS = { derby: 'Derby', talent: 'Talent', svw: 'Speler van de week', uitslag: 'Uitslag', stunt: 'Stunt', hattrick: 'Hattrick', rood: 'Rood', transfer: 'Transfer', legende: 'Legende', koploper: 'Koploper', beker: 'Beker', playoff: 'Play-offs', programma: 'Programma' };
  function nieuws(l){
    var sp = K.spoiler('beker'), n = K.zonderLente(l.nieuws).filter(function(x){ return !sp || (x.s !== 'beker' && x.s !== 'playoff'); });
    return '<div class="cp-nws"><h2>Kort nieuws</h2>' + (n.length ? '<ul>' + n.slice(0, st.meernws ? 12 : 4).map(function(x){ return '<li><b>' + (NS[x.s] || 'Nieuws') + '</b> ' + esc(x.tekst).replace(/\d+-\d+/g, '<span class="cp-nb">$&</span>') + '</li>'; }).join('') + '</ul>' : '<p class="cb-klein">Na de volgende speelronde lees je hier wat er gebeurde.</p>') + '<p class="cp-tweelink">' + (n.length > 4 ? link('data-cpdoe="meernws"', st.meernws ? 'Minder nieuws' : 'Meer nieuws') : '') + link('data-naar="krant"', 'Lees alles in de krant') + '</p></div>';
  }
  function kijkStand(M){
    var T = standVan(M, M.N) || [], a = T[0], b = T[1], u = uitslagen(M, M.N);
    return '<div class="cp-plek cp-mee"><section class="cp-veld" aria-label="Je kijkt mee"><span class="cp-hand">je kijkt mee</span><p class="cp-meekop">' + esc(C.divNaam(M.div)) + '</p>' + (M.N && a && b ? '<div class="cp-koploper">' + lg(a.c, 64) + '<p><b>' + esc(a.naam) + '</b> staat bovenaan met ' + mv(a.p, 'punt', 'punten') + (a.p > b.p ? ', ' + (a.p - b.p) + ' meer dan ' : ', evenveel als ') + esc(b.naam) + '.</p></div>' : '<p>Het seizoen begint nog.</p>') +
      (u ? '<div class="cp-inzet"><h3>Ronde ' + M.N + '</h3><ul class="cp-meeuit">' + u.w.map(function(w){ return '<li><button type="button" data-kijk="' + esc(u.dag) + '|' + M.div + '|' + w.m + '" aria-label="Kijk terug: ' + esc(w.t) + ' tegen ' + esc(w.u) + ', ' + w.s.join('-') + '"><span>' + esc(w.t) + '</span><b class="cp-num">' + w.s.join('-') + '</b><span>' + esc(w.u) + '</span></button></li>'; }).join('') + '</ul></div>' : '') +
      '<p class="cp-terug">' + knop(VOL, 'data-kijkdiv="' + ((K.liga && K.liga.div) || 1) + '"', 'Terug naar jouw divisie') + '</p></section>' + tabelVak(M, T, false) + '</div>' + (M.N ? '<div class="cp-duo cp-kijkduo">' + topscorers(M) + '<section class="cp-meervak cp-aan">' + feiten(M, T) + nieuws(M.l) + '</section></div><p class="cp-bordlink cp-aan">' + link('data-cpbord="ronde"', 'Toon de ronde op het digibord') + '</p>' : '');
  }

  /* ---------- wedstrijden: een balk met alle rondes. Gespeeld is je eigen uitslag, wat nog komt is het logo van je tegenstander ---------- */
  function rail(M){
    var r = st.ronde, li = '';
    for (var i = 1; i <= M.tot; i++){
      var t = tegen(M, i), dicht = i > M.zien && i <= M.N, dg = dagVan(M, i);
      var lab = 'Ronde ' + i + (dg ? ', ' + dl(dg) : '') + ', ' + (t.niet ? 'toen speelde je club niet' : t.vrij ? 'vrij' + (dicht && M.dicht[i] ? ', nog niet bekeken' : '') : (t.thuis ? 'thuis tegen ' : 'uit bij ') + t.c.naam + (dicht ? ', nog niet bekeken' : t.s ? ', ' + (t.s[0] > t.s[1] ? 'gewonnen' : t.s[0] < t.s[1] ? 'verloren' : 'gelijk') + ' ' + t.s.join('-') : ''));
      li += '<li><button type="button" data-cpronde="' + i + '" tabindex="' + (i === r ? 0 : -1) + '" class="' + (dicht && !t.niet ? 'cp-kijkt' : t.s && !t.vrij && t.s[0] > t.s[1] ? 'cp-won' : i === M.N + 1 ? 'cp-straksr' : '') + '"' + (i === r ? ' aria-current="true"' : '') + ' aria-label="' + esc(lab) + '" title="' + esc(lab) + '"><small>' + i + '</small>' + (t.niet ? '<em>&middot;</em>' : dicht ? '<em>kijk</em>' : t.vrij ? '<em>vrij</em>' : t.s ? '<b>' + t.s.join('-') + '</b>' : kaal(t.c, 20)) + '</button></li>';
    }
    return '<nav class="cp-rail" aria-label="Speelrondes, blader met de pijltjes"><button type="button" data-cpronde="' + (r - 1) + '" data-cpstap="-1"' + (r <= 1 ? ' disabled' : '') + ' aria-label="Vorige ronde">' + ic('&#8249;', 'eerder', 20) + '</button><ol id="cpRail" class="cp-num">' + li + '</ol><button type="button" data-cpronde="' + (r + 1) + '" data-cpstap="1"' + (r >= M.tot ? ' disabled' : '') + ' aria-label="Volgende ronde">' + ic('&#8250;', 'verder', 20) + '</button></nav><p class="cp-railleg">Je eigen goals staan voorop. Een blauw vakje is winst.</p>';
  }
  function bordje(a, b, mid){ return '<div class="cp-bordje"><span class="cp-t">' + lg(a, 50) + '<span>' + esc(a.naam) + '</span></span><span class="cp-s cp-num">' + mid + '</span><span class="cp-t">' + lg(b, 50) + '<span>' + esc(b.naam) + '</span></span></div>'; }
  function uitnodiging(l){
    var u = ((l.oefen || {}).uitnodigingen || [])[0]; if (!u) return '';
    return '<section class="cp-regel cp-uitn"><b>' + esc(u.naam) + ' wil tegen je oefenen</b><p>Hij telt niet mee en kost geen fitheid.</p>' + knop(RAND, 'data-cpoefen', 'Bekijk de uitnodiging') + '</section>';
  }
  function agJaar(l){ var s = (C.SEIZOENEN || []).filter(function(x){ return x.nr === (l.seizoen || 1); })[0]; return s ? ' <span>schooljaar ' + s.jaar.replace('-', ' tot ') + '</span>' : ''; }
  function tekenWed(){
    var M = eigenM(), l = M.l;
    if (!Object.keys(M.rij).length && st.wmode !== 'agenda') return '<section class="cp-eigen"><h2>Nog geen wedstrijd gespeeld</h2><p>Je eerste wedstrijd is ' + esc(K.tijdTekst(l.volgende || C.volgendeWedstrijd(K.nu()))) + '. Daarna kijk je hem hier terug.</p><div class="cp-voet">' + knop(VOL, 'data-naar="opstelling"', 'Naar je opstelling') + '</div></section>';
    if (!st.ronde || st.ronde > M.tot) st.ronde = !M.bij ? M.zien + 1 : M.klaar ? M.N : Math.min(M.tot, M.N + 1);
    var r = st.ronde, dg = dagVan(M, r);
    var kop = '<div class="cp-boven"><h2>' + (st.wmode === 'agenda' ? 'Agenda' + agJaar(l) : 'Ronde ' + r + (dg ? ' <span>' + dl(dg) + '</span>' : '')) + '</h2><div class="cp-wissel" role="group" aria-label="Hoe je kijkt"><button type="button" data-cpwmode="ronde" aria-pressed="' + (st.wmode === 'ronde') + '">Per ronde</button><button type="button" data-cpwmode="agenda" aria-pressed="' + (st.wmode === 'agenda') + '">Agenda</button></div></div>';
    if (st.wmode === 'agenda') return kop + agendaVak(M);
    var t = tegen(M, r), dicht = r > M.zien && r <= M.N, T = standVan(M, M.zien), h = '', ik = M.ik || K.club, a = t.thuis ? ik : t.c, b = t.thuis ? t.c : ik, riv = t.c && (K.club.rivaal || {}).naam === t.c.naam ? ' <span class="cp-derby">derby</span>' : '';
    if (t.niet) h += '<section class="cp-eigen"><span class="cp-hand">jouw ronde</span><h2>' + (M.rij[r] ? 'Toen deed je club nog niet mee' : 'Je divisie speelde deze ronde niet') + '</h2><p>De uitslagen van de andere clubs kun je wel bekijken.</p></section>';
    else if (dicht){
      var eerst = M.zien + 1, x = M.dicht[r];
      h += '<section class="cp-eigen"><span class="cp-hand">' + (t.vrij ? 'vrij in de competitie' : 'jouw wedstrijd') + '</span>' + riv + (t.c ? bordje(a, b, '? - ?') : '') + '<div class="cp-voet"><p>' + (r === eerst ? (t.vrij ? 'Je was vrij en speelde vriendschappelijk. ' : '') + 'Je hebt deze wedstrijd nog niet gezien. De andere uitslagen komen erna.' : 'Kijk eerst ronde ' + eerst + ', dan is deze aan de beurt.') + '</p><div class="cp-knoppen">' + (r === eerst && x ? knop(VOL, 'data-kijk="' + esc(K.wedSleutel(x)) + '"', 'Bekijk je wedstrijd') : knop(VOL, 'data-cpronde="' + eerst + '"', 'Naar ronde ' + eerst)) + knop(LICHT, 'data-cptoon="comp"', 'Toon de uitslagen') + '</div></div></section>';
    } else if (t.vrij) h += '<section class="cp-eigen"><span class="cp-hand">jouw ronde</span><h2>' + (t.s ? 'Je was deze ronde vrij' : 'Je bent deze ronde vrij') + '</h2>' + (t.s && t.c ? bordje(a, b, (t.thuis ? t.s : [t.s[1], t.s[0]]).join(' - ')) : '') + '<div class="cp-voet"><p>' + (t.s ? 'Je speelde vriendschappelijk. Die uitslag telt niet mee voor de stand.' : 'Bij een oneven aantal clubs slaat er elke ronde een over. Dat kost je niets: elke club is even vaak vrij. Je speelt wel een vriendschappelijke wedstrijd.') + '</p>' + (t.kijk ? knop(VOL, 'data-kijk="' + esc(t.kijk) + '"', 'Kijk terug') : '') + '</div></section>';
    else if (t.s){
      var pn = plekNa(M, ik.naam, r), pv = r > 1 ? plekNa(M, ik.naam, r - 1) : 0;
      h += '<section class="cp-eigen"><span class="cp-hand">jouw wedstrijd</span>' + riv + bordje(a, b, (t.thuis ? t.s : [t.s[1], t.s[0]]).join(' - ')) + '<div class="cp-voet"><p>' + (pn ? 'Na deze ronde stond je <b>' + pn + 'e</b>' + (pv && pn < pv ? ', ' + mv(pv - pn, 'plek', 'plekken') + ' hoger dan ervoor' : '') + '.' : '') + '</p>' + (t.kijk ? knop(VOL, 'data-kijk="' + esc(t.kijk) + '"', 'Kijk terug') : '') + '</div></section>';
    } else {
      var tt = T && T.filter(function(q){ return q.naam === t.c.naam; })[0];
      h += '<section class="cp-eigen"><span class="cp-hand">' + (r === volgende(M) ? ((l.tegen || {}).beker ? 'je volgende competitiewedstrijd' : 'je volgende wedstrijd') : 'komt nog') + '</span>' + riv + bordje(a, b, '<small>' + uur(t.t) + '</small>') + '<div class="cp-voet"><p>' + (M.zien && tt ? esc(t.c.naam) + ' staat ' + tt.plek + 'e. Vorm: ' + vorm(tt.vorm) : 'Jullie beginnen allebei op nul.') + '</p>' + knop(VOL, 'data-naar="opstelling"', 'Naar je opstelling') + '</div></section>';
    }
    if (!dicht && r <= M.N){
      var u = uitslagen(M, r), wacht = !u && (rc[rSleutel(l)] || {}).bezig;
      if (u){
        h += '<ul class="cp-uitsl">' + u.w.filter(function(q){ return t.vrij || (q.t !== ik.naam && q.u !== ik.naam); }).map(function(q){ return uitslagLi(M, u, q); }).join('') + '</ul>';
        var v = (K.club.nieuws || []).filter(function(n){ return n.s === 'voorspeld' && n.ronde === r; })[0]; if (v) h += '<p class="cp-vspuit">Je voorspelde <b>' + v.goed + ' van de ' + v.van + '</b> goed. Dat leverde ' + v.munten + ' munten op.</p>';
      } else h += wacht ? '<p class="cp-rust" role="status">De andere uitslagen komen eraan.</p>' : '<p class="cp-rust">De andere uitslagen van deze ronde zijn er nu niet. Je eigen wedstrijd kun je wel terugkijken.</p>' + link('data-naar="krant"', 'Lees de krant');
    } else if (r === M.N + 1 && M.bij) h += voorspel(M);
    else if (r > M.N) h += '<p class="cp-rust">' + (M.bij ? 'Wie de andere clubs dan treffen, zie je hier zodra deze ronde aan de beurt is. Voorspellen kan dan ook.' : 'Voorspellen kan zodra je bij bent met kijken.') + '</p>';
    return kop + rail(M) + '<div class="cp-rondevak"><div>' + h + '</div><aside>' + uitnodiging(l) + komend(M) + '</aside></div>';
  }
  function uitslagLi(M, u, q){
    var A = clubVan(M, q.t), B = clubVan(M, q.u);
    return '<li><button type="button" data-kijk="' + esc(u.dag) + '|' + M.div + '|' + q.m + '" aria-label="Kijk terug: ' + esc(q.t) + ' tegen ' + esc(q.u) + ', ' + q.s.join('-') + '"><span class="cp-t' + (q.s[0] > q.s[1] ? ' cp-win' : '') + '">' + kaal(A, 24) + '<span>' + esc(q.t) + '</span></span><span class="cp-s cp-num">' + q.s.join(' - ') + '</span><span class="cp-t' + (q.s[1] > q.s[0] ? ' cp-win' : '') + '">' + kaal(B, 24) + '<span>' + esc(q.u) + '</span></span><i class="cp-speel"></i></button></li>';
  }
  function voorspel(M){
    var l = M.l, v = l.voorspel; if (!v || !v.wedstrijden.length) return l.kampvsp ? '<div class="cp-kampvak">' + L.kampKaart(l) + '</div>' : '';
    var k = v.wedstrijden.filter(function(w){ return w.k; }).length, ik = K.club.naam, ws = v.wedstrijden.slice().sort(function(a, b){ return (a.t === ik || a.u === ik ? 0 : 1) - (b.t === ik || b.u === ik ? 0 : 1); });
    return '<section class="cp-vsp"><h2>Wie wint er?</h2><p>Tik op de club die wint, of op gelijk. Goed is ' + R.voorspelGoed + ' munten, alles goed is ' + R.voorspelAlles + ' extra. Kan tot de aftrap, ' + esc(K.tijdTekst(v.t)) + '. <b>' + k + ' van ' + ws.length + '</b> ingevuld.</p><ul>' + ws.map(function(w){
      var i = ['1', 'X', '2'].indexOf(w.k), ook = w.k && w.n ? (w.n[i] || 0) - 1 : 0, som = w.n ? w.n[0] + w.n[1] + w.n[2] : 0;
      function kn(x, inh, c){ return '<button type="button" class="' + (c || '') + '" data-cpvsp="' + w.i + '" data-k="' + x + '" aria-pressed="' + (w.k === x) + '" aria-label="' + esc(x === 'X' ? 'gelijk, ' + w.t + ' tegen ' + w.u : (x === '1' ? w.t : w.u) + ' wint') + '">' + inh + '</button>'; }
      return '<li>' + kn('1', kaal(w.tk, 24) + '<span>' + esc(w.t) + '</span>') + kn('X', 'gelijk', 'cp-mid') + kn('2', kaal(w.uk, 24) + '<span>' + esc(w.u) + '</span>') + (w.k && som > 1 ? '<span class="cp-ook">' + (ook > 0 ? (ook === 1 ? 'Nog 1 club koos' : 'Nog ' + ook + ' clubs kozen') + ' dit ook. ' : 'Jij bent hier de enige. ') + 'Alle clubs samen: ' + w.n[0] + ' keer thuis, ' + w.n[1] + ' keer gelijk, ' + w.n[2] + ' keer uit.</span>' : '') + '</li>';
    }).join('') + '</ul></section>' + (l.kampvsp ? '<div class="cp-kampvak">' + L.kampKaart(l) + '</div>' : '');
  }
  /* een bekerronde die je nog niet zag: alles van die beker vanaf die dag blijft dicht */
  /* (een pagina die nog openstaat van voor deze versie, kent K.bekerOngezien niet) */
  function bekOng(){ return K.bekerOngezien ? K.bekerOngezien() : (K.club.nieuws || []).filter(function(n){ return n.s === 'beker' && K.ongezien(n); }); }
  function bekDicht(){ var d = {}; bekOng().forEach(function(n){ var s = n.playoff ? 'Play-offs' : n.supercup ? 'Supercup' : n.lente ? 'Lentebeker' : n.kerst ? 'Kerstbeker' : 'Klassenbeker'; if (!d[s] || String(n.dag) < d[s]) d[s] = String(n.dag); }); return d; }
  function agLijst(M){
    var A = L.agendaItems(M.l), d = bekDicht();
    var lijst = A.lijst.filter(function(x){ return !(x.beker && d[x.r.soort] && (x.r.t || x.r.open)); }), po = M.l.playoff, w = po && po.weds.filter(mijnW)[0];
    /* de play-off stond niet in de oude agenda */
    if (w){ var ikA = !!(w.a && w.a.jij), pt = po.klaar ? 0 : po.t; lijst.push({ dag: iso(po.t), t: po.t, soort: 'beker', beker: true, komt: !po.klaar, chip: uur(po.t), r: { soort: 'Play-offs', ronde: 'play-off', t: pt, tegen: ikA ? w.b : w.a, thuis: ikA, s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, kijk: po.klaar && po.dag && w.s ? po.dag + '|0|' + w.m : '' } }); lijst.sort(function(a, b){ return a.t - b.t; }); }
    lijst.forEach(function(x){ if (x.beker) x.dicht = !!(d[x.r.soort] && x.r.kijk && x.r.kijk.split('|')[0] >= d[x.r.soort]); else if (x.soort === 'comp') x.dicht = !x.r.t && x.r.ronde > M.zien; });
    A.lijst = lijst; return A;
  }
  function komend(M){
    var nu = K.nu(), li = [], T = standVan(M, M.zien), d = bekDicht();
    Object.keys(d).forEach(function(s){ li.push('<li class="cp-beker"><button type="button" data-cpbeker="' + s + '"><span class="cp-d">Beker</span>' + bekerIc(26, '', BEKERIC[s]) + '<span><b>Je bekerwedstrijd staat klaar</b><small>' + s + '. Kijk eerst, dan staat hier weer je programma.</small></span></button></li>'); });
    agLijst(M).lijst.filter(function(x){ return (x.soort === 'comp' || x.beker) && x.r.t && x.t > nu && !x.r.open; }).slice(0, 5 - li.length).forEach(function(x){
      var r = x.r, tt = T && r.naam ? T.filter(function(q){ return q.naam === r.naam; })[0] : null, dg = iso(x.t);
      li.push(x.beker ? '<li class="cp-beker"><button type="button" data-cpbeker="' + esc(r.soort) + '"><span class="cp-d">' + kd(dg) + '</span>' + (r.tegen ? kaal(r.tegen, 26) : bekerIc(26, '', BEKERIC[r.soort])) + '<span>' + (r.vrij ? 'Je bent vrij en gaat door' : esc(hl(r.ronde)) + (r.tegen ? ' tegen <b>' + esc(r.tegen.naam) + '</b>' : '')) + '<small>' + esc(r.soort) + ', ' + uur(x.t) + '</small></span></button></li>'
        : '<li><button type="button" data-cpronde="' + r.ronde + '"><span class="cp-d">' + kd(dg) + '</span>' + (r.vrij ? '<i class="cp-leeg"></i><span>Je bent vrij<small>ronde ' + r.ronde + '</small></span>' : kaal(r, 26) + '<span>' + (r.thuis ? 'thuis tegen ' : 'uit bij ') + '<b>' + esc(r.naam) + '</b><small>ronde ' + r.ronde + (T && T.k && tt ? ', nu ' + tt.plek + 'e' : '') + ', ' + uur(x.t) + '</small></span>') + '</button></li>');
    });
    return '<section class="cp-prog"><h2 class="cp-k2">' + (li.length ? 'Je volgende wedstrijden' : 'Het seizoen zit erop') + '</h2><ol>' + li.join('') + '</ol>' + (li.length ? '' : '<p class="cb-klein">' + volgSeizoen(M.l) + 'Blader terug om je wedstrijden te bekijken.</p>') + link('data-cpwmode="agenda"', 'Bekijk alles in de agenda') + '</section>';
  }

  /* ---------- de agenda staat in clubbaas-agenda.js en laadt pas als iemand hem opent. Lukt dat niet, dan de maandkalender hieronder (agenda) ---------- */
  var agWacht = null, agMis = 0;
  function metAgenda(f){
    if (window.CLUBBAASAGENDA) return f(window.CLUBBAASAGENDA); if (agWacht){ agWacht.push(f); return; }
    agWacht = [f];
    var over = 2, css = document.getElementById('kaStijl') ? null : document.createElement('link'), el = document.createElement('script'), op = false;
    var klaar = function(){ if (--over > 0 || op) return; op = true; clearTimeout(klok); var w = agWacht; agWacht = null; if (!window.CLUBBAASAGENDA) agMis = Date.now(); w.forEach(function(g){ g(window.CLUBBAASAGENDA); }); };
    var klok = setTimeout(function(){ over = 1; klaar(); }, 8000);
    if (css){ css.id = 'kaStijl'; css.rel = 'stylesheet'; css.href = 'clubbaas-agenda.css'; css.onload = klaar; css.onerror = function(){ css.remove(); klaar(); }; document.head.appendChild(css); } else over = 1;
    el.src = 'clubbaas-agenda.js'; el.onload = klaar; el.onerror = function(){ el.remove(); klaar(); }; document.head.appendChild(el);
  }
  function agendaVak(M){
    if (window.CLUBBAASAGENDA) return window.CLUBBAASAGENDA.html({ M: M, A: agLijst(M), dicht: bekDicht(), oefen: oefenen(), kaal: kaal });
    if (agMis && Date.now() - agMis < 60000) return agenda(M);
    metAgenda(function(){ if (K.scherm === 'wedstrijd' && !K.wedKeuze && st.wmode === 'agenda'){ opnieuwStil(); if (st.naOefen != null) naarOefen(); } });
    return '<p class="cp-rust" role="status">De agenda komt eraan.</p>';
  }
  /* naar het oefenformulier in de agenda, met deze club alvast gekozen. Laadt de agenda nog, dan zodra hij er staat */
  function naarOefen(){
    var nm = st.naOefen, vak = $('cpOefen'), os = vak && vak.querySelector('#cbOefenTegen'); if (!vak) return; st.naOefen = null;
    if (os && nm){ var op = [].slice.call(os.options).filter(function(x){ return x.getAttribute('data-naam') === nm; })[0]; if (op){ os.value = op.value; os.dispatchEvent(new Event('change', { bubbles: true })); } }
    vak.scrollIntoView({ block: 'center', behavior: rustig() ? 'auto' : 'smooth' }); (os || vak).focus({ preventScroll: true });
  }
  /* ---------- de maandkalender: dezelfde gegevens als de oude (agendaItems in clubbaas-later.js) ---------- */
  var AK = { comp: 'c', beker: 'b', super: 'b', kerst: 'b', lente: 'b', veil: 'v', markt: 'v', plan: 'c', sz: 'u', nieuw: 'u' };
  var AN = { comp: 'Competitie', veil: 'Veiling', markt: 'Markt', plan: 'Speeldag', sz: 'Seizoen', nieuw: 'Update' };
  function agTekst(x){
    var r = x.r;
    if (x.v) return '<b>' + esc(x.v.kop) + '</b><small>' + esc(x.v.sub) + ' Hamer om ' + uur(x.v.t) + '.</small>';
    if (x.m) return '<b>' + esc(x.m.kop) + '</b><small>' + esc(x.m.sub) + '</small>';
    if (x.p) return '<b>' + esc(x.p.kop) + '</b><small>' + esc(x.p.sub) + '</small>';
    var c = x.beker ? r.tegen : r.naam ? r : null, s = x.beker ? r.s : r.uitslag ? [r.uitslag.voor, r.uitslag.tegen] : null;
    return (x.beker && r.ronde && r.soort !== 'Supercup' ? esc(hl(r.ronde)) + ' ' : '') + (r.vrij && !s ? 'Je bent vrij' : c ? (x.beker ? 'tegen ' : r.thuis ? 'thuis tegen ' : 'uit bij ') + '<b>' + esc(c.naam) + '</b>' : esc(r.open || '')) + (x.dicht ? ', nog niet bekeken' : s ? ', ' + s.join('-') : r.t ? ', ' + uur(r.t) : r.door === true ? ', door' : '') + (r.vrij && s ? '<small>vriendschappelijk</small>' : '');
  }
  function agRegel(x){
    var nu = K.nu(), r = x.r || {}, kl = AK[x.soort] || 'c', c = x.beker ? r.tegen : x.soort === 'comp' && r.naam ? r : null, attr = '', extra = '';
    if (x.soort === 'comp') attr = 'data-cpronde="' + r.ronde + '"'; else if (x.beker) attr = x.dicht || r.kijk ? 'data-kijk="' + esc(r.kijk) + '"' : 'data-cpbeker="' + esc(r.soort) + '"';
    if (x.v && !x.v.klaar && !x.v.straks && x.v.t > nu && (!x.v.van || x.v.van <= nu)) extra = link('data-naar="transfers"', 'Bied mee');
    if (x.m && x.m.open && x.m.open <= nu && x.m.dicht > nu) extra = link('data-naar="transfers"', 'Naar de markt');
    var inh = '<span class="cp-d">' + (x.soort === 'comp' ? 'Ronde ' + r.ronde : x.beker ? esc(r.soort === 'Play-offs' || r.soort === 'Supercup' ? r.soort : 'Beker') : AN[x.soort] || '') + '</span>' + (c && c.logo ? kaal(c, 26) : '<i class="cp-vh cp-k-' + kl + '"></i>') + '<span>' + agTekst(x) + extra + '</span>';
    return '<li>' + (attr ? '<button type="button" ' + attr + '>' + inh + '</button>' : '<div>' + inh + '</div>') + '</li>';
  }
  function oefenen(){
    var l = [], al = {}, o = K.club.oefen;
    function zet(sl, t, x){ if (!sl || al[sl]) return; al[sl] = 1; l.push({ k: 'oefen:' + sl, t: t, tegen: x.tegen, s: x.voor != null ? x.voor + '-' + x.tegenGoals : '', dicht: K.ongezien({ s: 'oefen', sl: sl, t: t }) }); }
    if (o){ zet(o.sleutel, o.t, o); if (o.vorige) zet(o.vorige.sleutel, o.vorige.t, o.vorige); }
    (K.club.nieuws || []).forEach(function(n){ if (n.s === 'oefen') zet(n.sl, n.t, n); });
    return l;
  }
  function agenda(M){
    var l = M.l, A = agLijst(M), nu = vandaag(), per = {}, i, d; A.lijst.forEach(function(x){ (per[x.dag] = per[x.dag] || []).push(x); });
    var oef = oefenen(); oef.forEach(function(o){ if (o.t) (per[iso(o.t)] = per[iso(o.t)] || []).push({ oefen: o }); });
    var dg = A.lijst.map(function(x){ return x.dag; }).concat([nu]).sort(), min = dg[0].slice(0, 7), max = A.lijst.filter(function(x){ return x.soort !== 'veil' && x.soort !== 'nieuw'; }).map(function(x){ return x.dag; }).concat([nu]).sort().pop().slice(0, 7);
    if (!st.maand) st.maand = nu.slice(0, 7); if (st.maand < min) st.maand = min; if (st.maand > max) st.maand = max;
    if (!st.dag || st.dag.slice(0, 7) !== st.maand) st.dag = nu.slice(0, 7) === st.maand ? nu : (Object.keys(per).sort().filter(function(x){ return x.slice(0, 7) === st.maand; })[0] || st.maand + '-01');
    var y = +st.maand.slice(0, 4), m = +st.maand.slice(5, 7) - 1, leeg = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), cel = '';
    var maandNa = function(q){ return new Date(Date.UTC(y, m + q, 1)).toISOString().slice(0, 7); }, bal = A.balken || [];
    for (i = 0; i < leeg; i++) cel += '<span></span>';
    for (i = 1; i <= n; i++){
      d = st.maand + '-' + ('0' + i).slice(-2); var it = per[d] || [], vk = bal.filter(function(b){ return b.vak && b.van <= d && d <= b.tot; })[0], mk = bal.some(function(b){ return !b.vak && b.van <= d && d <= b.tot; }), los = it.filter(function(x){ return !(x.v && x.v.gewoon); });
      var lab = it.map(function(x){ return x.oefen ? 'Oefenwedstrijd tegen ' + x.oefen.tegen : agTekst(x).replace(/<small>.*/, '').replace(/<[^>]*>/g, ''); });
      cel += '<button type="button" data-cpdag="' + d + '" class="' + (d === nu ? 'cp-nu ' : '') + (vk ? 'cp-vak ' : '') + (mk ? 'cp-mk' : '') + '" aria-pressed="' + (d === st.dag) + '" aria-label="' + dl(d) + (vk ? ', ' + esc(vk.tekst) : '') + (mk ? ', de transfermarkt is open' : '') + ': ' + (lab.join('. ') || 'niets') + '"><b>' + i + '</b>' + (vk && (d === vk.van || i === 1) ? '<em class="cp-vn">' + esc(hl(vk.tekst.replace(/vakantie$/, '')) || 'Vakantie') + '</em>' : '') +
        los.slice(0, 2).map(function(x){ if (x.oefen) return '<em class="cp-k-c"><i></i><span>oefen</span></em>'; var c = x.beker ? x.r.tegen : x.soort === 'comp' && x.r.naam ? x.r : null; return '<em class="cp-k-' + (AK[x.soort] || 'c') + '">' + (c && c.logo ? kaal(c, 15) : '<i></i>') + '<span>' + (x.dicht ? 'kijk' : x.soort === 'comp' && x.r.t && !x.r.vrij ? (x.r.thuis ? 'thuis' : 'uit') : x.beker && x.r.t ? 'beker' : esc(String(x.chip).replace(' uur', ''))) + '</span></em>'; }).join('') + (los.length > 2 ? '<em class="cp-plus">+' + (los.length - 2) + '</em>' : '') + '</button>';
    }
    var gek = per[st.dag] || [], vv = bal.filter(function(b){ return b.vak && b.van <= st.dag && st.dag <= b.tot; })[0];
    var terug = A.lijst.concat(A.zonder || []).filter(function(x){ return x.beker && x.r.kijk; }).map(function(x){ return { k: x.r.kijk, d: x.dag || '', c: x.r.tegen, naam: (x.r.tegen || {}).naam, s: x.dicht ? '' : (x.r.s || []).join('-'), soort: x.r.soort }; }).concat(oef.map(function(o){ return { k: o.k, d: o.t ? iso(o.t) : '', c: M.per[o.tegen], naam: o.tegen, s: o.dicht ? '' : o.s, soort: 'Oefenwedstrijd' }; }));
    M.los.forEach(function(q){ terug.push({ k: K.wedSleutel(q), d: iso(q.t), c: null, naam: q.tegen, s: '', soort: 'Vorig seizoen' }); });
    terug.sort(function(a, b){ return a.d < b.d ? 1 : -1; });
    var niet = (l.programma || []).filter(function(r){ return r.niet; });
    return '<div class="cp-rondevak"><div><div class="cp-agnav"><button type="button" data-cpmaand="' + maandNa(-1) + '" data-cpkant="-1"' + (st.maand <= min ? ' disabled' : '') + ' aria-label="Vorige maand">' + ic('&#8249;', 'eerder', 20) + '</button><h3 aria-live="polite">' + hl(MND[m]) + (y !== +nu.slice(0, 4) ? ' ' + y : '') + '</h3><button type="button" data-cpmaand="' + maandNa(1) + '" data-cpkant="1"' + (st.maand >= max ? ' disabled' : '') + ' aria-label="Volgende maand">' + ic('&#8250;', 'verder', 20) + '</button>' + link('data-cpdag="' + nu + '" data-cpvandaag', 'Vandaag') + '</div><div class="cp-maand cp-num">' + ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(function(x){ return '<span class="cp-wd" aria-hidden="true">' + x + '</span>'; }).join('') + cel + '</div><p class="cp-agleg"><span class="cp-k-c"><i></i>competitie</span><span class="cp-k-b"><i></i>beker</span><span class="cp-k-v"><i></i>veiling en markt</span><span class="cp-k-u"><i></i>seizoen en update</span></p>' +
      '<details><summary>Wanneer wordt er gespeeld?</summary><p class="cb-klein cp-uitlegp">De competitie speelt op dinsdag, donderdag en zaterdag om 12.00 uur. Soms komt er een maandag of woensdag bij, zodat het seizoen voor de vakantie klaar is. De beker is op vrijdag. Veilingen sluiten om 16.00 uur, de pupil van de week op vrijdag om 12.00 uur.' + (niet.length ? ' Ronde ' + niet[0].ronde + (niet.length > 1 ? ' tot en met ' + niet[niet.length - 1].ronde : '') + ' speelde je club nog niet mee.' : '') + '</p></details></div>' +
      '<aside><section class="cp-prog" aria-live="polite"><h3 class="cp-k2">' + hl(dl(st.dag)) + '</h3><ul>' + ((vv ? '<li><p class="cb-klein cp-vakregel">' + esc(hl(vv.tekst)) + '. De competitie ligt stil.</p></li>' : '') + gek.map(function(x){ return x.oefen ? '<li><button type="button" data-kijk="' + esc(x.oefen.k) + '"><span class="cp-d">Oefenen</span>' + kaal(M.per[x.oefen.tegen], 26) + '<span>tegen <b>' + esc(x.oefen.tegen) + '</b>' + (x.oefen.dicht ? ', nog niet bekeken' : ', ' + x.oefen.s) + '</span></button></li>' : agRegel(x); }).join('') || (vv ? '' : '<li><p class="cb-klein cp-vakregel">Op deze dag speel je niet.</p></li>')) + '</ul></section>' +
      (terug.length ? '<section class="cp-prog cp-agterug"><h3 class="cp-k2">Ook terugkijken</h3><ul>' + terug.slice(0, 8).map(function(x){ return '<li><button type="button" data-kijk="' + esc(x.k) + '"><span class="cp-d">' + (x.d ? kd(x.d) : '') + '</span>' + (x.c ? kaal(x.c, 26) : '<i class="cp-vh cp-k-c"></i>') + '<span><b>' + esc(x.naam) + '</b> ' + (x.s || '<em class="cp-nog">nog niet bekeken</em>') + '<small>' + esc(x.soort) + '</small></span></button></li>'; }).join('') + '</ul></section>' : '') +
      '<section class="cp-agterug cp-oefenvak" id="cpOefen" tabindex="-1">' + K.oefenKaart() + '</section></aside></div><section class="cp-agterug">' + L.jaarStrook(l) + '</section>';
  }

  /* ---------- beker ---------- */
  function mijnW(w){ return !!((w.a && w.a.jij) || (w.b && w.b.jij)); }
  function dSleutel(w){ return w && w.dag ? w.dag + '|0|' + w.m : ''; }
  function ongezienW(w){ var s = dSleutel(w); return !!s && bekOng().some(function(n){ return K.wedSleutel(n) === s; }); }
  function prijzen(l){ return '<ul class="cp-prijs cp-num">' + l.map(function(x){ return '<li><b>' + x[0] + '</b> munten <span>' + x[1] + '</span></li>'; }).join('') + '</ul>'; }
  /* een bekerduel. o.dicht: de uitslag nog niet tonen; o.laat: ook niet wie er speelt; o.bron: de twee duels waar de clubs uit komen; o.t: de aftrap */
  function duel(w, o){
    o = o || {}; w = w || {};
    var mijn = !o.laat && mijnW(w), s = o.dicht || o.laat ? null : w.s, door = o.dicht || o.laat ? null : w.door;
    function bron(i){ var v = o.bron && o.bron[i], a = v && !o.laat2 && v.a, b = v && v.b; return a && b && a.logo && b.logo ? '<span class="cp-uit cp-of">' + kaal(a, 20) + kaal(b, 20) + '<span>' + esc(a.naam) + ' of ' + esc(b.naam) + '</span></span>' : a && !b && v ? '<span class="cp-uit">' + kaal(a, 20) + '<span>' + esc(a.naam) + '</span></span>' : '<span class="cp-uit">nog niet bekend</span>'; }
    function k(c, i){ var z = i ? 'b' : 'a'; if (o.laat || !c) return !o.laat && i && w.a && w.door ? '<span class="cp-uit">vrij, dus door</span>' : bron(i); return '<span class="' + (door ? (door === z ? 'cp-win' : 'cp-uit') : '') + '">' + kaal(c, 20) + '<span>' + esc(c.naam) + '</span>' + (s ? '<b class="cp-num">' + s[i] + (w.p ? ' <small>(' + w.p[i] + ')</small>' : '') + '</b>' : '') + '</span>'; }
    if (o.dicht && mijn && w.dag) return '<button type="button" class="cp-duel cp-mijn" data-kijk="' + esc(dSleutel(w)) + '">' + k(w.a, 0) + k(w.b, 1) + '<em>Bekijk je wedstrijd</em></button>';
    if (s && w.dag) return '<button type="button" class="cp-duel' + (mijn ? ' cp-mijn' : '') + '" data-kijk="' + esc(dSleutel(w)) + '" title="Kijk terug">' + k(w.a, 0) + k(w.b, 1) + '</button>';
    return '<div class="cp-duel' + (mijn ? ' cp-mijn' : '') + '">' + k(w.a, 0) + k(w.b, 1) + (w.walk ? '<em class="cp-walk">door zonder te spelen</em>' : '') + '</div>';
  }
  function soorten(l){
    var u = [], ks = K.kerstStraks();
    var le = window.CBLENTE && (l.lente || (C.lenteAan(K.nu()) && C.lenteT('loting') > K.nu()));
    if (le && !(l.lente && l.lente.klaar)) u.push(['lente', 'Lentebeker']);
    if (l.playoff) u.push(['playoff', 'Play-offs']);
    if (l.kerst && !l.kerst.klaar) u.push(['kerst', 'Kerstbeker']);
    u.push(['klassen', 'Klassenbeker']);
    if ((l.kerst && l.kerst.klaar) || (!l.kerst && ks)) u.push(['kerst', 'Kerstbeker']);
    if (l.lente && l.lente.klaar && le) K.nu() - l.lente.klaar < 7 * 864e5 ? u.unshift(['lente', 'Lentebeker']) : u.push(['lente', 'Lentebeker']);
    if (l.supercup) u.push(['super', 'Supercup']);
    return u;
  }
  var BK = { 'Lentebeker': 'lente', 'Klassenbeker': 'klassen', 'Kerstbeker': 'kerst', 'Supercup': 'super', 'Play-offs': 'playoff' };
  function tekenBeker(){
    var l = K.liga || {}, s = soorten(l), d = Object.keys(bekDicht())[0];
    if (!s.some(function(x){ return x[0] === K.bekerSoort; })) K.bekerSoort = d && s.some(function(x){ return x[0] === BK[d]; }) ? BK[d] : s[0][0];
    var k = l.kerst, b = K.bekerSoort;
    if (k && k.loting && k.loting.length && !k.ko.length && !d){ var gez = null; try { gez = localStorage.getItem('cb-loting-' + k.v); } catch (e){} if (!gez) setTimeout(function(){ if (K.scherm === 'beker') L.startLoting(k); }, 400); }
    return '<div class="cp-boven"><h2 class="sronly">Beker</h2><div class="cp-wissel" role="group" aria-label="Welke beker">' + s.map(function(x){ return '<button type="button" data-cpbk="' + x[0] + '" aria-pressed="' + (b === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div><span class="cp-gat"></span>' + (b === 'kerst' && k && k.loting && k.loting.length ? link('id="cbLoting"', 'Bekijk de loting') + '<a class="cb-link" href="clubbaas.html?bord=1&amp;loting=1" target="_blank" rel="noopener">Loting op het digibord</a>' : '') + link('data-cpbord="beker"', 'Op het digibord') + '</div>' +
      (b === 'lente' ? CBLENTE.beker() : b === 'kerst' ? (k ? kerst(k, l) : '<div class="cp-oudvak">' + L.kerstAankondiging() + '</div>') : b === 'super' ? superc(l.supercup) : b === 'playoff' ? playoff(l.playoff) : klas(l.beker, l));
  }
  function klaarKnoppen(w, soort){ return '<div class="cp-knoppen">' + knop(VOL, 'data-kijk="' + esc(dSleutel(w)) + '"', 'Bekijk je wedstrijd') + knop(LICHT, 'data-cptoon="' + soort + '"', 'Toon de uitslagen') + '</div>'; }
  function rondeNamen(b){ return b.rondes.map(function(r){ return r.naam; }).concat((b.nog || []).map(function(x){ return typeof x === 'string' ? x : x.naam; })); }
  /* het schema vanaf de eerste ronde met hoogstens vier wedstrijden. z: de eerste ronde die dicht is (of het aantal rondes) */
  function schema(rondes, nog, volgende, troost, z, tt){
    var i0 = rondes.findIndex(function(r){ return r.wedstrijden.length <= 4; }), kol = [], namen = rondeNamen({ rondes: rondes, nog: nog });
    var vorige = null, i;
    if (i0 < 0){ if (!rondes.length || rondes[rondes.length - 1].wedstrijden.length > 8) return ''; i0 = rondes.length - 1; }
    for (i = i0; i < rondes.length; i++) kol.push({ w: rondes[i].wedstrijden, i: i, dicht: i === z, laat: i > z });
    (nog || []).forEach(function(n, q){ kol.push({ w: null, i: rondes.length + q, t: n.t }); });
    var nuI = Math.min(z, rondes.length - 1);
    return '<div class="cp-schema" style="--cp-kol:' + kol.length + '">' + kol.map(function(c, q){
      var ws = c.w; if (!ws){ ws = []; for (var a = 0; a < Math.max(1, Math.ceil((vorige || []).length / 2)); a++) ws.push(null); }
      var h = ws.map(function(w, a){ var br = vorige && !c.laat ? [vorige[a * 2], vorige[a * 2 + 1]] : null; if (br) br = br.map(function(v){ return v && !kol[q - 1].laat ? v : null; }); return duel(w, { dicht: c.dicht, laat: c.laat || !w, bron: br }); }).join('');
      var gespeeld = c.w && c.w.every(function(w){ return w.door || !w.b; }), wanneer = c.laat || c.dicht ? 'uitslagen na je eigen wedstrijd' : gespeeld ? 'gespeeld' : c.w ? (volgende ? dl(iso(volgende)) + ', ' + uur(volgende) : '') : c.t ? dl(iso(c.t)) + ', ' + uur(c.t) : 'nog te spelen';
      var tr = ws.length === 1 && troost && !c.laat ? '<h3 class="cp-troostkop">Om de derde plek<small>' + (troost.door && !c.dicht ? 'gespeeld' : c.dicht ? '' : dl(iso(tt || volgende)) + ', ' + uur(tt || volgende)) + '</small></h3>' + duel(troost, { dicht: c.dicht }) : '';
      var lijn = q < kol.length - 1 && ws.length > 1; vorige = ws;
      return '<div class="cp-kol' + (c.i === nuI ? ' cp-nu' : '') + '"><h3>' + esc(hl(namen[c.i])) + '<small>' + wanneer + '</small></h3><div class="cp-vakken' + (lijn ? ' cp-lijn' : '') + '" style="--cp-h:' + ([6, 47, 129, 293][q] || 6) + 'px">' + h + '</div>' + tr + '</div>';
    }).join('') + '</div>';
  }
  function lijst(ronde, id, dicht, div){
    var vrij = ronde.wedstrijden.filter(function(w){ return !w.b; }), eig = function(w){ return mijnW(w) ? 0 : (w.a && w.a.div === div) || (w.b && w.b.div === div) ? 1 : 2; };
    var ws = ronde.wedstrijden.filter(function(w){ return w.b; }).sort(function(a, b){ return eig(a) - eig(b); }), al = st.bkalles[id], toon = al ? ws : ws.slice(0, 12);
    return '<div class="cp-rijen">' + toon.map(function(w){ return duel(w, { dicht: dicht }); }).join('') + '</div>' + (ws.length > 12 ? knop(RAND, 'data-cpbkalles="' + id + '"', al ? 'Minder wedstrijden' : 'Alle ' + ws.length + ' wedstrijden') : '') + (vrij.length ? '<p class="cb-klein cp-vrijen">' + (vrij.length === 1 ? 'Vrij en zo door: ' : 'Vrij en zo door (' + vrij.length + '): ') + vrij.map(function(w){ return esc((w.a || {}).naam || ''); }).join(', ') + '.</p>' : '');
  }
  function klas(b, l){
    var pr = prijzen([[R.bekerWinst, 'voor de winnaar'], [R.bekerZilver, 'voor de nummer twee'], [R.bekerBrons, 'voor de nummer drie']]);
    var hoe = '<details><summary>Hoe werkt de Klassenbeker?</summary><p class="cb-klein cp-uitlegp">Alle clubs uit alle divisies doen mee, ' + esc(L.bekerTijd()) + ' uur. Wie verliest, ligt eruit. Bij gelijkspel volgen strafschoppen. Voor elke wedstrijd krijg je munten, ook als je verliest, en meer naarmate je verder komt. De verliezers van de halve finale spelen om de derde plek. De winnaar en de nummers twee en drie krijgen een prijs in de prijzenkast. Je spelers worden net zo moe als van een competitiewedstrijd.</p></details>';
    if (!b) return '<section class="cp-weg"><span class="cp-hand">de Klassenbeker</span><h2>De Klassenbeker begint nog. Alle clubs uit alle divisies doen mee.</h2><p>Win je, dan ga je door. In de beker kan iedereen elkaar treffen, dus ook jij de koploper.</p>' + pr + '</section>' + hoe;
    var ik = b.ik || {}, namen = rondeNamen(b), mijn = b.rondes.map(function(r){ return r.wedstrijden.filter(mijnW)[0] || null; }), z = mijn.findIndex(function(w){ return w && ongezienW(w); }), troostD = ongezienW(b.troost || {}), dichtW = z >= 0 ? mijn[z] : troostD ? b.troost : null;
    if (z < 0) z = troostD ? b.rondes.length - 1 : b.rondes.length;
    var laatst = null; mijn.forEach(function(w, i){ if (w && i <= z) laatst = { w: w, i: i }; });
    var ander = function(w){ return (w.a && w.a.jij ? w.b : w.a) || {}; }, kop;
    if (dichtW) kop = 'Je ' + (troostD && dichtW === b.troost ? 'troostfinale' : namen[z]) + ' tegen ' + esc(ander(dichtW).naam) + ' staat klaar.';
    else if (b.klaar || !ik.mee || ik.vrij) kop = K.bekerStatus(b);
    else if (ik.uit && laatst){ var w = laatst.w, ka = w.a && w.a.jij, s = w.s ? (ka ? [w.s[1], w.s[0]] : w.s) : null; kop = 'Je kwam tot de ' + esc(ik.ronde) + '. ' + esc(ander(w).naam) + (w.p ? ' won na strafschoppen.' : s ? ' won met ' + s.join('-') + '.' : ' ging door.'); }
    else if (ik.tegen) kop = 'Je staat in de ' + esc(ik.ronde) + '. Je speelt ' + dl(iso(b.volgende)) + ' tegen ' + esc(ik.tegen.naam) + '.';
    else kop = K.bekerStatus(b);
    var uit = laatst && laatst.w.door && !laatst.w[laatst.w.door].jij && !dichtW;
    var stap = namen.map(function(nm, i){
      var w = i <= z ? mijn[i] : null, dic = w && i === z && dichtW === w, a = w && w.a && w.a.jij, s = w && w.s && !dic ? (a ? w.s : [w.s[1], w.s[0]]) : null, door = w && w.door && !dic ? w.door === (a ? 'a' : 'b') : null, dg = w && w.dag ? dk(w.dag) : i === b.rondes.length - 1 && w && b.volgende && !b.klaar ? dk(iso(b.volgende)) : '';
      return '<li class="cp-' + (!w ? 'later' : door === true ? 'door' : door === false ? 'eruit' : 'nu') + '"><small>' + esc(hl(nm)) + (dg ? ', ' + dg : '') + '</small><b>' + (w ? (w.b ? esc(ander(w).naam) : 'vrij') : uit || !ik.mee ? '' : 'nog open') + '</b>' + (dic ? 'nog niet bekeken' : s ? s.join('-') + (w.p ? ', na strafschoppen' : door ? ', door' : '') : w && (w.walk || !w.b) ? 'door' : '') + '</li>';
    });
    var weg = '<section class="cp-weg"><span class="cp-hand">jouw weg door de beker</span><h2>' + kop + '</h2>' + (ik.mee || laatst ? '<ol>' + stap.join('') + '</ol>' : '') + (dichtW ? klaarKnoppen(dichtW, 'beker') : '') + pr + '</section>';
    var cur = b.rondes[Math.min(z, b.rondes.length - 1)], div = K.club.div || l.div;
    if (uit && !b.klaar && cur){
      var kl = cur.wedstrijden.reduce(function(q, w){ ['a', 'b'].forEach(function(s){ var c = w[s]; if (c && c.div === div && !c.jij && (!w.door || w.door === s) && q.indexOf(c.naam) < 0) q.push(c.naam); }); return q; }, []);
      weg += '<p class="cp-bekmee">' + (kl.length ? '<b>Uit jouw divisie ' + (kl.length === 1 ? 'doet' : 'doen') + ' nog mee:</b> ' + esc(kl.slice(0, 8).join(', ')) + (kl.length > 8 ? ' en nog ' + (kl.length - 8) : '') + '.' : 'Uit jouw divisie doet in deze ronde niemand meer mee.') + '</p>';
    }
    var sch = schema(b.rondes, b.nog, b.volgende, b.troost, z, L.troostTijd(b.volgende)), i0 = sch ? Math.max(0, b.rondes.findIndex(function(r){ return r.wedstrijden.length <= 4; })) : b.rondes.length; if (sch && b.rondes.every(function(r){ return r.wedstrijden.length > 4; })) i0 = b.rondes.length - 1;
    var h = sch, nuI = Math.min(z, b.rondes.length - 1);
    if (!sch || nuI < i0) h = '<h3 class="cp-rondekop">' + esc(hl(namen[nuI])) + '<small>' + (dichtW ? 'uitslagen na je eigen wedstrijd' : b.volgende && !b.klaar ? dl(iso(b.volgende)) + ', ' + uur(b.volgende) : '') + '</small></h3>' + lijst(b.rondes[nuI], 'r' + nuI, !!dichtW, div) + '<p class="cb-klein cp-onderrij">' + (dichtW ? 'De volgende rondes zie je na je eigen wedstrijd.' : 'Vanaf de kwartfinale zie je hier het schema tot de finale.') + '</p>';
    var oud = b.rondes.map(function(r, i){ return i < Math.min(i0, nuI) ? '<h3>' + esc(hl(namen[i])) + '</h3>' + lijst(r, 'r' + i, false, div) : ''; }).reverse().join('');
    return weg + '<section class="cp-schemavak"><h2 class="sronly">Schema</h2>' + h + (oud ? '<details' + (Object.keys(st.bkalles).length ? ' open' : '') + '><summary>Eerdere rondes</summary>' + oud + '</details>' : '') + hoe + '</section>';
  }
  function superc(s){
    var w = { a: s.a, b: s.b, s: s.s, p: s.p, door: s.winnaar, dag: s.klaar ? s.dag : '', m: 0 }, mijn = mijnW(w), dic = mijn && ongezienW(w);
    return '<section class="cp-weg"><span class="cp-hand">de Supercup</span><h2>' + (dic ? 'Jouw Supercup staat klaar' : s.klaar && s.winnaar ? (s[s.winnaar].jij ? 'Jij wint de Supercup!' : esc(s[s.winnaar].naam) + ' wint de Supercup') : mijn ? 'Jij speelt om de Supercup' : 'Kampioen tegen bekerwinnaar') + '</h2>' + bordje(s.a, s.b, dic ? '? - ?' : s.s ? s.s.join(' - ') : '<small>' + dk(iso(s.t)) + ', ' + uur(s.t) + '</small>') + (s.p && !dic ? '<p class="cp-midp">Na strafschoppen ' + s.p.join('-') + '.</p>' : '') + (dic ? klaarKnoppen(w, 'beker') : w.dag && s.s ? '<p class="cp-midp">' + knop(LICHT, 'data-kijk="' + esc(dSleutel(w)) + '"', 'Kijk terug') + '</p>' : '') + prijzen([[R.superWinst, 'voor de winnaar'], [R.superVerlies, 'voor de andere club']]) + '</section><p class="cb-klein cp-uitlegp">Aan het begin van het seizoen speelt de kampioen van de ' + esc(C.divNaam(1)) + ' tegen de winnaar van de Klassenbeker' + (s.reden === 'tweede' ? '. Die was ook kampioen, dus speelt de nummer twee' : '') + '. De beker komt in de prijzenkast.</p>';
  }
  function playoff(p){
    var ws = p.weds.map(function(w){ return { a: w.a, b: w.b, s: w.s, p: w.p, door: w.winnaar, dag: p.klaar ? p.dag : '', m: w.m, boven: w.boven }; }), m = ws.filter(mijnW)[0], dic = m && ongezienW(m), rest = ws.filter(function(w){ return w !== m; });
    var kop = !m ? 'Vier clubs spelen om een hogere divisie' : dic ? 'Je play-off staat klaar' : p.klaar ? (m.door && m[m.door].jij ? 'Gewonnen! Je speelt volgend seizoen in de ' + esc(C.divNaam(m.boven)) + '.' : 'Je verloor de play-off. Volgend seizoen heb je weer een nieuwe kans.') : 'Win je ' + dl(iso(p.t)) + ', dan speel je volgend seizoen in de ' + esc(C.divNaam(m.boven)) + '.';
    return '<section class="cp-weg"><span class="cp-hand">' + (m ? 'jouw play-off' : 'de play-offs') + '</span><h2>' + kop + '</h2>' + (m ? bordje(m.a, m.b, dic ? '? - ?' : m.s ? m.s.join(' - ') : '<small>' + uur(p.t) + '</small>') : '<p>' + (p.klaar ? 'Ze zijn gespeeld.' : hl(dl(iso(p.t))) + ', ' + uur(p.t) + '.') + '</p>') + (m && m.p && !dic ? '<p class="cp-midp">Na strafschoppen ' + m.p.join('-') + '.</p>' : '') + (dic ? klaarKnoppen(m, 'beker') : m && m.dag && m.s ? '<p class="cp-midp">' + knop(LICHT, 'data-kijk="' + esc(dSleutel(m)) + '"', 'Kijk terug') + '</p>' : '') + prijzen([[R.playoffWinst, 'als je wint'], [R.playoffVerlies, 'als je verliest']]) + '</section><div class="cp-jpoule"><section><h2 class="cp-k2">' + (m ? 'De andere play-offs' : 'De wedstrijden') + '</h2>' + (rest.length ? rest.map(function(w){ return '<p class="cb-klein cp-om">Om een plek in de ' + esc(C.divNaam(w.boven)) + '</p>' + duel(w, { dicht: dic }); }).join('') : '<p class="cb-klein">Er zijn geen andere play-offs bij jouw divisie.</p>') + '</section><section><h2 class="cp-k2">Zo werkt het</h2><p class="cb-klein">Na het seizoen spelen de nummers 3 en 4 van onderen tegen de nummers 3 en 4 van de divisie eronder. Je speelt een wedstrijd, thuis bij de club uit de hogere divisie. Bij gelijkspel volgen strafschoppen. Wie wint, speelt volgend seizoen in de hogere divisie.</p></section></div>';
  }
  /* de Kerstbeker. tot: de eerste pouleronde die nog dicht is (of 9): de tabellen rekenen alleen met de rondes ervoor */
  function kerstTot(k){
    var tot = 9, ko = 99; k.groepen.forEach(function(g){ if (g.mijn) g.wedstrijden.forEach(function(w){ if (mijnW(w) && ongezienW(w)) tot = Math.min(tot, w.ronde); }); });
    k.ko.forEach(function(r, i){ r.wedstrijden.forEach(function(w){ if (mijnW(w) && ongezienW(w)) ko = Math.min(ko, i); }); }); if (ongezienW(k.troost || {})) ko = Math.min(ko, k.ko.length - 1);
    return { p: tot, ko: tot < 9 ? -1 : ko };
  }
  function pouleRijen(g, tot){
    if (tot > 8) return g.tabel;
    var s = g.tabel.map(function(r){ return { club: r.club, nr: r.nr, g: 0, dv: 0, dt: 0, p: 0 }; }), per = {}; s.forEach(function(r){ per[(r.club || {}).naam] = r; });
    g.wedstrijden.forEach(function(w){ if (!w.s || w.ronde >= tot) return; [[w.a, 0], [w.b, 1]].forEach(function(q){ var r = per[(q[0] || {}).naam]; if (!r) return; var a = w.s[q[1]], b = w.s[1 - q[1]]; r.g++; r.dv += a; r.dt += b; r.p += a > b ? 3 : a === b ? 1 : 0; }); });
    return s.sort(function(a, b){ return b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv; });
  }
  function pouleTab(g, tot, vast){
    return '<table class="cp-num"><thead><tr><th><span class="sronly">Plek</span></th><th>Club</th><th><abbr title="gespeelde wedstrijden">Gs</abbr></th><th>Saldo</th><th>Ptn</th></tr></thead><tbody>' + pouleRijen(g, tot).map(function(r, i){ var c = r.club || {}, d = r.dv - r.dt; return '<tr class="' + (c.jij ? 'cp-mij' : '') + '"><td>' + (i < vast || (tot > 8 && r.door) ? '<span class="cp-goud">' + (i + 1) + '</span>' : '<span class="cp-gewoon">' + (i + 1) + '</span>') + '</td><td><span class="cp-clubcel">' + kaal(c, 20) + '<span title="' + esc(c.naam) + '">' + esc(c.naam) + '</span></span></td><td>' + r.g + '</td><td>' + (d > 0 ? '+' : '') + d + '</td><td><b>' + r.p + '</b></td></tr>'; }).join('') + '</tbody></table>';
  }
  function pouleWeds(g, tot){ return g.wedstrijden.map(function(w){ return '<div class="cp-pwed">' + duel({ a: w.a, b: w.b, s: w.s, door: w.s && w.s[0] !== w.s[1] ? (w.s[0] > w.s[1] ? 'a' : 'b') : null, dag: w.dag, m: w.m }, { dicht: w.ronde >= tot }) + (w.s ? '' : '<small>' + dk(iso(w.t)) + ', ' + uur(w.t) + '</small>') + '</div>'; }).join(''); }
  function doorTekst(k){
    var nG = Math.max(1, k.groepen.length), vast = Math.floor(k.q / nG), rest = k.q - vast * nG;
    return { vast: vast, tekst: vast < 1 ? 'de beste ' + k.q + ' clubs' : (vast === 1 ? 'de nummer 1' : 'de nummers 1 en ' + vast) + ' van elke poule' + (rest ? ' en de beste ' + (rest === 1 ? 'nummer ' : rest + ' nummers ') + (vast + 1) : ''), noot: (rest && k.groepen.some(function(g){ return g.tabel.length === 3; }) && k.groepen.some(function(g){ return g.tabel.length > 3; }) ? ' (in een poule van vier tellen bij die vergelijking de uitslagen tegen de nummer 4 niet mee, zodat iedereen evenveel wedstrijden heeft)' : '') };
  }
  function kerst(k, l){
    var z = kerstTot(k), dt = doorTekst(k), m = k.groepen.filter(function(g){ return g.mijn; })[0], pr = prijzen([[R.kerstWinst, 'voor de winnaar'], [R.kerstZilver, 'voor de nummer twee'], [R.kerstBrons, 'voor de nummer drie']]);
    var alles = z.p > 8, koAan = alles && (k.pouleKlaar || k.klaar || k.ko.length > 0), dichtW = null, h = '', kop, zin = '';
    if (m) m.wedstrijden.forEach(function(w){ if (mijnW(w) && w.ronde === z.p) dichtW = w; });
    k.ko.forEach(function(r, i){ if (alles && i === z.ko) r.wedstrijden.forEach(function(w){ if (mijnW(w) && ongezienW(w)) dichtW = w; }); }); if (!dichtW && ongezienW(k.troost || {})) dichtW = k.troost;
    var ander = function(w){ return (w.a && w.a.jij ? w.b : w.a) || {}; }, pl = m ? pouleRijen(m, z.p).findIndex(function(r){ return r.club && r.club.jij; }) + 1 : 0, komt = m && m.wedstrijden.filter(function(w){ return mijnW(w) && !w.s && w.t > K.nu(); })[0];
    if (dichtW) kop = 'Je wedstrijd tegen ' + esc(ander(dichtW).naam) + ' staat klaar.';
    else if (k.klaar) kop = (k.winnaar ? (k.winnaar.jij ? 'Jij wint de Kerstbeker!' : esc(k.winnaar.naam) + ' wint de Kerstbeker.') : 'De Kerstbeker is klaar.') + K.podium(k);
    else if (koAan){ var kw = k.ko.length && k.ko[k.ko.length - 1].wedstrijden.filter(mijnW)[0], erin = k.ko.some(function(r){ return r.wedstrijden.some(mijnW); }); kop = kw && !kw.door ? 'Je staat in de ' + esc(k.ko[k.ko.length - 1].naam) + (kw.b ? ' tegen ' + esc(ander(kw).naam) : '') + '.' : erin ? 'Je kwam ver in de Kerstbeker. De rest speelt nog door.' : k.ko.length ? 'Voor jou zit de Kerstbeker erop. De knock-out is bezig.' : 'De poules zijn klaar. De knock-out begint ' + dl(iso(k.koStart)) + '.'; }
    else if (m){ var gesp = pouleRijen(m, z.p).some(function(r){ return r.g; }); kop = gesp ? 'Je staat ' + pl + 'e in poule ' + esc(m.naam) + '.' : 'Je zit in poule ' + esc(m.naam) + '.'; }
    else kop = 'Je club doet niet mee: de loting was al.';
    if (!dichtW && komt && !koAan) zin = 'Je volgende poulewedstrijd is ' + dl(iso(komt.t)) + ' om ' + uur(komt.t) + ' tegen ' + esc(ander(komt).naam) + '. '; else if (!dichtW && !k.klaar && k.volgende) zin = 'De volgende ronde is ' + esc(K.tijdTekst(k.volgende)) + '. ';
    h = '<section class="cp-weg"><span class="cp-hand">' + (koAan ? 'de Kerstbeker' : m ? 'jouw poule' : 'de Kerstbeker') + '</span><h2>' + kop + '</h2><p>' + zin + (koAan ? '' : 'Door gaan ' + dt.tekst + '.') + '</p>' + (dichtW ? klaarKnoppen(dichtW, 'beker') : '') + pr + '</section>';
    if (k.vspOpen) h += '<section class="cp-regel"><b>Voorspel de poules</b><p>Kies bij elke poule wie eerste en tweede wordt. Klopt een hele poule, dan krijg je ' + R.kerstPoule + ' munten. Kan tot ' + esc(K.tijdTekst(k.vspTot)) + '.</p><span id="cbVspTel">' + L.vspTel(k) + '</span></section>';
    var ko = koAan ? koVak(k, z.ko) : '', pv = function(g){ return alles || !g.vsp ? L.pouleVsp(k, g) : ''; };
    var eigen = m ? '<div class="cp-jpoule"><section class="cp-poule"><h2 class="cp-k2">Poule ' + esc(m.naam) + '</h2>' + pouleTab(m, z.p, dt.vast) + '<div class="cp-oudvak">' + pv(m) + '</div></section><section><h2 class="cp-k2">Wedstrijden</h2><div class="cp-rijen cp-twee">' + pouleWeds(m, z.p) + '</div></section></div>' : '';
    var veel = k.groepen.length > 12, anderen = '<section class="cp-andere"><div class="cp-boven"><h2 class="cp-k2">' + (m ? 'De andere poules' : 'De poules') + '</h2>' + (veel ? '<label class="cp-zoek"><span class="sronly">Zoek een club of poule</span><input id="cpZoek" type="search" placeholder="Zoek een club of poule" value="' + esc(st.zoek) + '"></label>' : '') + '</div><div id="cpPoules">' + pouleLijst(k, l) + '</div></section>';
    return h + ko + eigen + anderen + (koAan ? '' : '<details class="cp-ko"><summary>De knock-out vanaf ' + dl(iso(k.koStart)) + '</summary><p class="cb-klein cp-uitlegp">' + (k.nog || []).map(function(n){ return hl(n.naam) + ' op ' + dl(iso(n.t)); }).join(', ') + '. Het schema staat hier zodra alle poules klaar zijn.</p></details>') +
      '<details class="cp-ko"><summary>Hoe werkt de Kerstbeker?</summary><p class="cb-klein cp-uitlegp">In de kerstvakantie ligt de competitie stil. Alle clubs zijn geloot in poules, naar sterkte verdeeld. Winst is 3 punten, gelijk is 1. Daarna gaan ' + dt.tekst + dt.noot + ' door naar de knock-out. De verliezers van de halve finale spelen op de dag van de finale om de derde plek. De beste drie krijgen een prijs in de prijzenkast.</p></details>';
  }
  function koVak(k, zko){
    var z = zko < 99 ? Math.max(0, zko) : k.ko.length, h = schema(k.ko, k.nog, k.volgende, k.troost, z), cur = k.ko[Math.min(z, k.ko.length - 1)];
    if (cur && (!h || cur.wedstrijden.length > 4)) h = '<h3 class="cp-rondekop">' + esc(hl(cur.naam)) + '</h3>' + lijst(cur, 'k' + k.ko.indexOf(cur), zko < 99, K.club.div) + (h && k.ko.some(function(r){ return r.wedstrijden.length <= 4; }) ? h : '');
    var i0 = k.ko.findIndex(function(r){ return r.wedstrijden.length <= 4; }), nuI = Math.min(z, k.ko.length - 1), oud = k.ko.map(function(r, i){ return i < nuI && (i0 < 0 || i < i0) ? '<h3>' + esc(hl(r.naam)) + '</h3>' + lijst(r, 'k' + i, false, K.club.div) : ''; }).reverse().join('');
    return h ? '<section class="cp-schemavak cp-koboven"><h2 class="cp-k2">De knock-out</h2>' + h + (oud ? '<details><summary>Eerdere rondes</summary>' + oud + '</details>' : '') + '</section>' : '';
  }
  function pouleLijst(k, l){
    var al = k.groepen.filter(function(g){ return !g.mijn; }), q = st.zoek.trim().toLowerCase(), veel = k.groepen.length > 12, lst = al, kop = '', z = kerstTot(k), dt = doorTekst(k);
    if (q){ lst = al.filter(function(g){ return g.naam.toLowerCase() === q || g.tabel.some(function(r){ return ((r.club || {}).naam || '').toLowerCase().indexOf(q) >= 0; }); }); kop = lst.length ? mv(lst.length, 'poule', 'poules') + ' gevonden' : 'Niets gevonden. Typ een deel van een clubnaam, of de letter van een poule.'; }
    else if (veel && !st.allep){ lst = al.filter(function(g){ return g.tabel.some(function(r){ return r.club && r.club.div === l.div; }); }).slice(0, 8); kop = lst.length ? 'Met clubs uit jouw divisie' : ''; if (!lst.length) lst = al.slice(0, 8); }
    return '<p class="cb-klein" role="status">' + kop + '</p><div class="cp-poules">' + lst.map(function(g){ return '<section class="cp-poule"><h3>Poule ' + esc(g.naam) + '</h3>' + pouleTab(g, z.p, dt.vast) + '<div class="cp-oudvak">' + (z.p > 8 || !g.vsp ? L.pouleVsp(k, g) : '') + '</div><details><summary>Wedstrijden</summary><div class="cp-rijen cp-een">' + pouleWeds(g, z.p) + '</div></details></section>'; }).join('') + '</div>' + (veel && !q ? knop(RAND, 'data-cpdoe="allep"', st.allep ? 'Alleen uit jouw divisie' : 'Toon alle ' + k.groepen.length + ' poules') : '');
  }

  /* ---------- vensters: de clubkaart, je seizoen en de regels ---------- */
  function venster(html, soort, terug){
    var oud = $('cpVenster'); if (oud){ if (oud.open) oud.close(); oud.remove(); }
    var d = document.createElement('dialog'); d.id = 'cpVenster'; d.className = 'cp cp-venster ' + (soort || ''); d.setAttribute('aria-labelledby', 'cpVkop');
    d.innerHTML = '<div class="cp-dlg">' + html + '</div>'; (K.$('cb') || document.body).appendChild(d);
    d.addEventListener('close', function(){ d.remove(); if (terug && terug.isConnected) try { terug.focus({ preventScroll: true }); } catch (e){} });
    d.addEventListener('click', function(e){ if (e.target === d || e.target.closest('[data-cpdicht]')) d.close(); });
    d.showModal(); d.scrollTop = 0; return d;
  }
  function vensterDicht(){ var d = $('cpVenster'); if (d) d.close(); }
  var KRUIS = '<button type="button" class="cp-x" data-cpdicht aria-label="Sluiten">' + ic('&#10005;', 'kruis', 20) + '</button>';
  function clubkaart(naam, terug){
    var kijk = K.scherm === 'stand' && K.ligaNu().kijk, M = kijk ? maak(K.ligaNu(), false) : eigenM(), c = M.per[naam]; if (!c) return;
    var T = standVan(M, M.zien), me = T && T.filter(function(x){ return x.c === c; })[0], riv = K.club.rivaal, isR = riv && riv.naam === naam && !c.bot, h;
    h = '<div class="cp-dlgkop">' + lg(c, 60) + '<div><h2 id="cpVkop">' + esc(naam) + '</h2><p>' + (c.bot ? 'computerclub, vult de divisie aan' : c.jij ? 'jouw club' : c.status === 'online' ? '<i class="cp-stip"></i>nu online' : c.status === 'recent' ? '<i class="cp-stip cp-uur"></i>het afgelopen uur online' : 'langer dan een uur weg') + (isR ? ', <b>jouw rivaal</b>' : '') + '</p></div>' + KRUIS + '</div>';
    if (T && T.k && me) h += '<div class="cp-ckplek cp-num"><p><b>' + me.plek + '<sup>e</sup></b> ' + mv(me.p, 'punt', 'punten') + '</p>' + letters(me.vorm) + '</div><p class="cb-klein">' + me.w + ' keer winst, ' + me.g + ' keer gelijk, ' + me.v + ' keer verlies. ' + mv(me.dv, 'goal', 'goals') + ' voor en ' + me.dt + ' tegen.</p>' + lijnen(M, T.k, naam, [], 360, 130);
    else h += '<p>' + (M.N ? 'De cijfers komen terug zodra je bij bent met kijken.' : 'Het seizoen begint nog. Iedereen staat op nul.') + '</p>';
    var ts = M.bij && (M.l.topscorers || []).filter(function(x){ return x.club === naam; })[0]; if (ts) h += '<h3>Topscorer</h3><p class="cp-cksp">' + gz(ts.naam, 40, c) + '<span><b>' + esc(ts.naam) + '</b><small>' + mv(ts.g, 'goal', 'goals') + ', ' + mv(ts.a, 'assist', 'assists') + '</small></span></p>';
    if (!kijk && !c.jij){ var li = ''; Object.keys(M.rij).map(Number).sort(function(a, b){ return a - b; }).forEach(function(i){ var t = tegen(M, i); if (!t.c || t.vrij || t.c.naam !== naam) return; li += '<li><button type="button" data-cpronde="' + i + '"><span>Ronde ' + i + ', ' + (t.thuis ? 'thuis' : 'uit') + '</span><b class="cp-num">' + (i > M.zien && i <= M.N ? 'nog niet bekeken' : t.s ? t.s.join('-') : dk(dagVan(M, i))) + '</b></button></li>'; }); if (li) h += '<h3>Jullie wedstrijden</h3><ul class="cp-ckduel">' + li + '</ul>'; }
    /* de derbystand telt een wedstrijd meteen mee: wachten tot je die gezien hebt */
    var derbyDicht = isR && Object.keys(M.rij).some(function(i){ return +i > M.zien && +i <= M.N && (M.rij[i] || {}).naam === naam; });
    if (isR && !derbyDicht && riv.w + riv.g + riv.v) h += '<p class="cb-klein">Jullie derby\'s: ' + riv.w + ' keer winst, ' + riv.g + ' keer gelijk, ' + riv.v + ' keer verlies.</p>';
    var ster = (c.jij ? C.sterVoor(K.club) : C.sterVan(c)) || {}, ti = (ster.l || []).filter(function(x){ return x !== 'Titel'; }), n = Math.max(c.titels || 0, (ster.l || []).length);
    h += '<h3>Prijzenkast</h3>' + (ti.length ? '<ul class="cp-kast">' + ti.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="cb-klein">' + (n ? mv(n, 'titel', 'titels') + '.' : 'Nog leeg. Dat kan dit seizoen veranderen.') + '</p>');
    if (c.jij) h += '<div class="cp-voet">' + knop(RAND, 'data-cpdoe="seizoen"', 'Bekijk je seizoen') + '</div>';
    else if (!kijk){
      var mag = !riv || !riv.kan || riv.kan <= K.nu();
      h += '<div class="cp-voet">' + knop(VOL, 'data-cpoefen="' + esc(naam) + '"', c.bot ? 'Speel een oefenwedstrijd' : 'Vraag een oefenwedstrijd') + (c.bot || isR ? '' : knop(RAND, 'data-cpriv="' + esc(naam) + '"' + (mag ? '' : ' disabled'), 'Kies als aartsrivaal')) + '</div>' + (c.bot || isR ? '' : '<p class="cb-klein cp-rivnoot" role="status">Een wedstrijd tegen je rivaal is een derby. ' + (mag ? 'Wisselen kan elke ' + R.rivaalWachten + ' dagen.' : 'Een andere rivaal kiezen kan weer vanaf ' + dl(iso(riv.kan)) + '.') + '</p>');
    }
    venster(h, 'cp-zij', terug);
  }
  function lijnen(M, k, dik, naast, W, H){
    var h = historie(M), idx = h.r.map(function(r, i){ return r <= k ? i : -1; }).filter(function(i){ return i >= 0; }), n = Math.max(2, M.clubs.length), m = idx.length, T = standVan(M, k) || [], vlak = '';
    if (m < 2 || !h.plek[dik]) return '';
    var x = function(i){ return 28 + i / (m - 1) * (W - 42); }, y = function(p){ return 12 + (p - 1) / (n - 1) * (H - 40); }, stap = (H - 40) / (n - 1);
    var pad = function(nm, cl){ var a = h.plek[nm] || [], d = ''; idx.forEach(function(q, i){ if (a[q]) d += (d ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(a[q]).toFixed(1); }); return '<path class="' + cl + '" d="' + (d || 'M0 0') + '"/>'; };
    T.forEach(function(q){ if (q.z) vlak += '<rect class="cp-b-' + q.z + '" x="28" y="' + (y(q.plek) - stap / 2).toFixed(1) + '" width="' + (W - 42) + '" height="' + (stap + .3).toFixed(1) + '"/>'; });
    var e = h.plek[dik][idx[m - 1]] || n;
    return '<svg class="cp-graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Plek van ' + esc(dik) + ' na elke ronde: ' + idx.map(function(q){ return h.plek[dik][q] || '?'; }).join(', ') + '">' + vlak + [1, n].map(function(p){ return '<text x="20" y="' + (y(p) + 4).toFixed(1) + '" text-anchor="end">' + p + '</text>'; }).join('') + [0, m - 1].map(function(i){ return '<text x="' + x(i).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="' + (i ? 'end' : 'start') + '">ronde ' + h.r[idx[i]] + '</text>'; }).join('') + naast.map(function(q){ return pad(q[0], q[1]); }).join('') + pad(dik, 'cp-ik') + '<circle cx="' + x(m - 1).toFixed(1) + '" cy="' + y(e).toFixed(1) + '" r="5.5"/></svg>';
  }
  function seizoen(terug){
    var M = eigenM(), T = standVan(M, M.zien), ik = T && T.ik; if (!ik || !T.k) return;
    var h = historie(M), v = (h.plek[ik.naam] || []).filter(function(x, i){ return x && h.r[i] <= T.k; }), kop = T[0], vs = vorigSz(M.l);
    venster('<div class="cp-dlgkop"><div><h2 id="cpVkop">Jouw seizoen tot nu toe</h2><p>' + (v.length ? 'Hoogste plek ' + Math.min.apply(null, v) + ', laagste plek ' + Math.max.apply(null, v) + ', nu ' + ik.plek + '. ' : '') + (kop === ik ? 'Jij staat bovenaan.' : 'De oranje lijn is ' + esc(kop.naam) + ', nu nummer 1.') + '</p></div>' + KRUIS + '</div>' + lijnen(M, T.k, ik.naam, T.filter(function(x){ return x !== ik && x !== kop; }).map(function(x){ return [x.naam, '']; }).concat(kop === ik ? [] : [[kop.naam, 'cp-kopl']]), 760, 260) + '<div class="cp-voet">' + (M.bij && (M.l.verloop || {}).punten ? knop(VOL, 'data-cpfilm', 'Speel de stand af') : '') + (vs ? knop(RAND, 'data-cpdicht data-szov="' + vs.seizoen + '"', 'Seizoen ' + vs.seizoen + ' terugzien') : '') + '</div>' + (M.bij ? '' : '<p class="cb-klein">De film van de stand kun je afspelen zodra je bij bent met kijken.</p>'), 'cp-breed', terug);
  }
  function regels(terug){
    var M = K.ligaNu().kijk && K.scherm === 'stand' ? maak(K.ligaNu(), false) : eigenM(), T = standVan(M, M.zien) || standVan(M, M.N), q = M.z, ne = (T.echt || []).length, d = M.div, b = C.divNaam(d - 1), o = C.divNaam(d + 1), l = [], reeks = function(x, y){ return x >= y ? String(y) : y - x === 1 ? x + ' en ' + y : x + ' t/m ' + y; };
    if (d === 1) l.push(['kamp', '1', 'Kampioen', 'Speelt de Supercup en krijgt een prijs in de prijzenkast.']);
    if (d > 1) l.push(['op', reeks(1, R.promotie), 'Naar de ' + b, 'Deze clubs spelen volgend seizoen een divisie hoger.']);
    if (d > 1 && q.po) l.push(['po', reeks(R.promotie + 1, R.promotie + q.po), 'Play-offs om promotie', 'Een wedstrijd tegen een club uit de ' + b + '. Wie wint, speelt daar volgend seizoen.']);
    if (q.kr && q.neer > q.deg) l.push(['door', reeks(ne - q.neer + 1, ne - q.deg), 'Schuift door, met ' + q.kr.munten + ' munten', 'Vanaf volgend seizoen heeft een divisie hoogstens ' + q.kr.max + ' clubs. Daarom schuiven deze clubs door naar de ' + o + '. Dat is geen straf.']);
    else if (q.meer && q.po) l.push(['po', reeks(ne - R.promotie - q.po + 1, ne - R.promotie), 'Play-offs om te blijven', 'Een wedstrijd tegen een club uit de ' + o + '. Wie wint, blijft.']);
    if (q.meer) l.push(['neer', reeks(ne - q.deg + 1, ne), 'Naar de ' + o + (q.kr ? ', met ' + q.kr.munten + ' munten' : ''), 'Volgend seizoen begint iedereen weer op 0 punten.']);
    var i = function(k, t){ return '<span><span class="cp-vorm"><i class="cp-' + k + '"></i></span>' + t + '</span>'; };
    venster('<div class="cp-dlgkop"><div><h2 id="cpVkop">Zo werkt de competitie</h2></div>' + KRUIS + '</div><p>Je speelt tegen elke club in je divisie. Winst is 3 punten, gelijk is 1. Heb je evenveel punten, dan telt het doelsaldo: je goals min je tegengoals.</p>' + (l.length ? '<h3>Na de laatste ronde</h3><ul class="cp-rgl">' + l.map(function(x){ return '<li class="cp-z-' + x[0] + '"><b class="cp-num">' + x[1] + '</b><span><strong>' + esc(x[2]) + '</strong>' + esc(x[3]) + '</span></li>'; }).join('') + '</ul>' : '') + (q.kr ? '<p class="cb-klein">Dit seizoen zijn er geen play-offs.</p>' : '') + ((M.l.divisies || 1) < 2 ? '<p class="cb-klein">Er is nu een divisie, dus niemand promoveert of degradeert.</p>' : '') +
      '<h3>Vorm</h3><p class="cp-onder cp-rgv">' + i('w', 'winst') + i('g', 'gelijk') + i('v', 'verlies') + i('r', 'vrij') + '</p><h3>De stipjes bij een logo</h3><p><i class="cp-stip"></i>nu online <i class="cp-stip cp-uur cp-tweede"></i>het afgelopen uur online</p><h3>Computerclubs en vrij zijn</h3><p>Een divisie heeft 8 tot ' + C.maxDivisie((K.liga || {}).seizoen) + ' clubs. Zijn er minder dan acht, dan vullen computerclubs aan. Zij promoveren en degraderen niet. Een kleine divisie speelt extra rondes, zodat zij niet veel eerder klaar is dan de rest. Bij een oneven aantal clubs is er elke ronde een vrij. Die speelt vriendschappelijk.</p>', '', terug);
  }

  /* ---------- een wedstrijd kijken: de speler van clubbaas.js blijft zoals hij is. Dit zet er een weg terug bij en verdeelt de kolom ernaast ---------- */
  function kijk(w){
    var el = $('cb-wedstrijd'), wed = el && el.querySelector('.cb-wed'), aside = wed && wed.querySelector('aside.cb-kol'), na = $('cbNaWed'); if (!aside || !na) return;
    var k = K.wedKeuze || {}, M = eigenM(), ik = K.club.naam, eigen = w.thuis.naam === ik || w.uit.naam === ik, eigenDiv = w.div === M.div, comp = !w.oefen && !w.beker && eigenDiv && M.rij[w.ronde], sl = k.dag ? k.dag + '|' + k.div + '|' + k.m : '';
    /* een wedstrijd uit een vorig seizoen heeft een ronde die nu iets anders betekent */
    if (comp && !(uitslagen(M, w.ronde) || { dag: k.dag }).dag === k.dag) comp = null;
    if (comp && uitslagen(M, w.ronde) && uitslagen(M, w.ronde).dag !== k.dag) comp = null;
    var naarW = comp ? ['ronde', 'Ronde ' + w.ronde] : w.beker ? ['beker', w.playoff ? 'Play-offs' : w.supercup ? 'Supercup' : w.lente ? 'Lentebeker' : w.kerst ? 'Kerstbeker' : 'Klassenbeker'] : w.oefen ? ['agenda', 'Agenda'] : !eigenDiv && w.div ? ['stand', C.divNaam(w.div)] : ['ronde0', 'Wedstrijden'];
    var b = document.createElement('div'); b.className = 'cp cp-kijkkop'; b.innerHTML = knop(RAND, 'data-cpterug="' + naarW[0] + '" data-cpwat="' + esc(naarW[0] === 'ronde' ? w.ronde : naarW[1]) + '"', ic('&#8249;', 'eerder', 16) + ' ' + esc(naarW[1]));
    el.insertBefore(b, wed);
    var kaarten = [].slice.call(aside.children); if (kaarten[0]) kaarten[0].setAttribute('data-cppan', 'verslag'); if (kaarten[1]) kaarten[1].setAttribute('data-cppan', 'cijfers'); na.setAttribute('data-cppan', 'na');
    var rij = document.createElement('div'); rij.className = 'cp cp-vtabs'; rij.innerHTML = '<div class="cp-wissel cp-vol3" role="group" aria-label="Naast de wedstrijd">' + [['verslag', 'Verslag'], ['cijfers', 'Cijfers'], ['na', 'Na afloop']].map(function(x){ return '<button type="button" data-cpvtab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var wacht = document.createElement('p'); wacht.className = 'cb-kaart cb-klein cp-wacht'; wacht.setAttribute('data-cppan', 'na'); wacht.textContent = 'Dit lees je na het eindsignaal, samen met de rest van de ronde.';
    aside.classList.add('cp-naast'); aside.insertBefore(rij, aside.firstChild); aside.insertBefore(wacht, na);
    var meer = $('cbNaWedMeer'); if (meer) meer.open = true;
    function zet(t){ st.vtab = t; aside.setAttribute('data-cptab', t); aside.querySelectorAll('[data-cpvtab]').forEach(function(x){ x.setAttribute('aria-pressed', x.getAttribute('data-cpvtab') === t); }); }
    function open(){
      wacht.hidden = true; if (na.querySelector('.cp-extraatje') || !(comp || (w.beker && eigen))) return;
      var N2 = eigenM(), x = document.createElement('div'), h = ''; x.className = 'cp cp-extraatje';
      if (comp){
        var pn = plekNa(N2, ik, w.ronde), pv = w.ronde > 1 ? plekNa(N2, ik, w.ronde - 1) : 0, h2 = historie(N2), pt = (h2.p[ik] || [])[h2.r.indexOf(w.ronde)];
        if (eigen && !w.vrij && pn) h += '<h3>Je plek</h3><p>' + (pv && pn < pv ? 'Je klom van plek ' + pv + ' naar plek ' + pn + '.' : 'Na deze ronde stond je ' + pn + 'e.') + (pt != null ? ' Je had ' + mv(pt, 'punt', 'punten') + '.' : '') + '</p>' + link('data-naar="stand"', 'Naar de stand');
        h += link('data-cpterug="ronde" data-cpwat="' + w.ronde + '"', 'Bekijk de hele ronde');
      } else h += '<h3>Jouw weg</h3>' + link('data-cpterug="beker" data-cpwat="' + esc(naarW[1]) + '"', 'Naar de beker');
      x.innerHTML = h; na.insertBefore(x, na.firstChild);
    }
    zet('verslag');
    if (!na.hidden) open();
    else if (window.MutationObserver){ var mo = new MutationObserver(function(){ if (na.hidden) return; mo.disconnect(); open(); zet('na'); if (K.tabs) K.tabs(); }); mo.observe(na, { attributes: true, attributeFilter: ['hidden'] }); }
    kijk.zet = zet;
    /* je kwam van een ronde verder naar beneden: de knop terug en het begin van de wedstrijd in beeld */
    var vrij = [document.querySelector('.cb-navbalk'), $('cbSub')].reduce(function(m, nav){ var ps = nav && getComputedStyle(nav); return ps && ps.position === 'sticky' && ps.display !== 'contents' ? Math.max(m, nav.offsetHeight + (parseFloat(ps.top) || 0) + 8) : m; }, 8), top = b.getBoundingClientRect().top;
    if (top < vrij || top > window.innerHeight - 200) window.scrollTo({ top: Math.max(0, window.scrollY + top - vrij), behavior: 'instant' });
  }

  /* ---------- digibord: begint altijd met de stand van voor de ronde. De docent onthult ---------- */
  function bordHaal(div){
    K.api('/kijk?div=' + (div || 1)).then(function(j){ if (!j || !j.clubs){ K.melding((j && j.fout) || 'Dat lukte niet.'); return; } bordOpen(maak(j, false), 'ronde'); });
  }
  function bordOpen(M, b){ st.bordM = M; st.bordN = 0; st.onthuld = 0; st.bord = b; st.bordTerug = document.activeElement; tekenBord(); var f = $('cpBord') && $('cpBord').querySelector('.cp-hoofdk, .cp-kop [aria-pressed="true"], .cp-kop button'); if (f) f.focus(); }
  function bordDicht(){ st.bord = ''; tekenBord(); var t = st.bordTerug; if (t && t.isConnected) t.focus({ preventScroll: true }); }
  function bordTabel(M, k){
    var T = standVan(M, k); if (!T) return '<p>De stand van voor deze ronde is er nu niet.</p>';
    return '<table class="cp-num"><tbody>' + T.map(function(x, i){ return '<tr data-cprij="' + esc(x.naam) + '" class="' + (x.z ? 'cp-z-' + x.z : '') + '"><td class="cp-pl">' + (k ? x.plek : '') + '</td><td><span class="cp-clubcel">' + kaal(x.c, 28) + '<span>' + esc(x.naam) + '</span>' + (x.z && (!i || x.z !== T[i - 1].z) ? '<span class="cp-zone">' + zoneNaam(T, x) + '</span>' : '') + '</span></td><td>' + vorm(x.vorm) + '</td><td class="cp-pt">' + x.p + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function bordDuel(M, w, open, net){ var A = clubVan(M, w.t), B = clubVan(M, w.u); return '<li class="' + (open ? 'cp-o' : '') + (net ? ' cp-net' : '') + '"><span class="' + (open && w.s[0] > w.s[1] ? 'cp-win' : '') + '"><em>' + esc(w.t) + '</em>' + kaal(A, 34) + '</span><b class="cp-num">' + (open ? w.s.join(' - ') : 'tegen') + '</b><span class="' + (open && w.s[1] > w.s[0] ? 'cp-win' : '') + '">' + kaal(B, 34) + '<em>' + esc(w.u) + '</em></span></li>'; }
  function tekenBord(){
    var el = $('cpBord'), b = st.bord, M = st.bordM; if (!b){ if (el) el.remove(); document.documentElement.classList.remove('cp-opbord'); return; }
    if (!el){ el = document.createElement('div'); el.id = 'cpBord'; el.className = 'cp cp-bordlaag'; document.body.appendChild(el); } document.documentElement.classList.add('cp-opbord');
    /* je eigen divisie: niet verder dan de eerste ronde die je nog niet bekeek. Pas na het onthullen ga je naar de ronde erna */
    var l = M.l, N = M.eigen ? Math.min(M.N, Math.max(st.bordN, M.zien + 1)) : M.N, u = N ? uitslagen(M, N) : null, ro = u ? u.w : [], klaar = N && ro.length && st.onthuld >= ro.length, k = klaar || (!ro.length && N <= M.zien) ? N : Math.max(0, N - 1), v = l.voorspel, tabs = [], h, bu = 'clubbaas.html?bord=1' + (M.div !== 1 ? '&amp;div=' + M.div : '');
    if (ro.length) tabs.push(['ronde', 'Uitslagen']); if (v && v.wedstrijden.length) tabs.push(['straks', 'Volgende ronde']); if (klaar && N === M.N && (l.topscorers || []).length) tabs.push(['top', 'Topscorers']); if (ro.length) tabs.push(['topper', 'Wedstrijd van de ronde']);
    if (b !== 'beker' && !tabs.some(function(x){ return x[0] === b; })) b = st.bord = (tabs[0] || ['stand'])[0];
    h = '<div class="cp-bord" role="dialog" aria-modal="true" aria-label="Digibord"><div class="cp-kop"><h2>' + (b === 'beker' ? 'De beker' : esc(C.divNaam(M.div))) + '</h2>' + (b === 'beker' ? '' : tabs.map(function(x){ return '<button type="button" data-cpbordtab="' + x[0] + '" aria-pressed="' + (b === x[0]) + '">' + x[1] + '</button>'; }).join('')) + '<button type="button" data-cpborddicht aria-label="Digibord sluiten">Sluiten</button></div>';
    if (b === 'ronde') h += '<div class="cp-in"><section class="cp-bt"><p class="cp-hand">' + (klaar ? 'de nieuwe stand' : 'de stand voor ronde ' + N) + '</p>' + bordTabel(M, k) + '</section><section class="cp-br"><div class="cp-onthul"><p class="cp-hand">ronde ' + N + '</p>' + (klaar ? (N < M.N ? '<button type="button" class="cp-hoofdk" data-cpbordv="' + (N + 1) + '">Naar ronde ' + (N + 1) + '</button>' : '') + '<button type="button" data-cponthul="0">Opnieuw</button>' : '<button type="button" class="cp-hoofdk" data-cponthul="1">' + (st.onthuld ? 'Volgende uitslag' : 'Onthul een uitslag') + '</button><button type="button" data-cponthul="99">Alles tonen</button>') + '</div><ul>' + ro.map(function(w, i){ return bordDuel(M, w, i < st.onthuld, !klaar && i === st.onthuld - 1); }).join('') + '</ul>' + (st.onthuld ? '' : '<p class="cp-letop">Heeft iedereen zijn wedstrijd al gezien? Onthullen laat alle uitslagen zien.</p>') + '</section></div>';
    else if (b === 'straks') h += '<div class="cp-in"><section class="cp-bt"><p class="cp-hand">' + (N ? 'de stand' + (k === N ? '' : ' voor ronde ' + N) : 'iedereen begint op nul') + '</p>' + bordTabel(M, k) + '</section><section class="cp-br"><div class="cp-onthul"><p class="cp-hand">ronde ' + v.ronde + '</p><p class="cp-wn">' + hl(dl(iso(v.t))) + ', ' + uur(v.t) + '</p></div><ul>' + v.wedstrijden.map(function(w){ return bordDuel(M, w, false); }).join('') + '</ul></section></div>';
    else if (b === 'top') h += '<div class="cp-in"><section class="cp-bt"><p class="cp-hand">de nieuwe stand</p>' + bordTabel(M, N) + '</section><section class="cp-br"><div class="cp-onthul"><p class="cp-hand">topscorers</p></div><ol class="cp-btop">' + l.topscorers.slice(0, 5).map(function(x){ return '<li>' + gz(x.naam, 64, clubVan(M, x.club)) + '<span><b>' + esc(x.naam) + '</b>' + esc(x.club) + '</span><strong class="cp-num">' + x.g + '</strong></li>'; }).join('') + '</ol></section></div>';
    else if (b === 'stand') h += '<div class="cp-in"><section class="cp-bt"><p class="cp-hand">de stand</p>' + bordTabel(M, k) + '</section></div>';
    else {
      var a, c, t, dd = K.liga || {};
      if (b === 'beker'){
        var soort = K.bekerSoort, w2 = null, bk = dd.beker, k3 = dd.kerst;
        if (soort === 'kerst' && k3){ var pw = k3.groepen.reduce(function(q, g){ return q.concat(g.wedstrijden); }, []).filter(function(w){ return !w.s; }), kw = k3.ko.length ? k3.ko[k3.ko.length - 1].wedstrijden.filter(function(w){ return w.a && w.b; }) : pw; w2 = bekDicht().Kerstbeker ? null : kw.filter(mijnW)[0] || kw[0]; t = 'de Kerstbeker'; }
        else if (soort === 'lente'){ t = 'de Lentebeker'; var lt9 = dd.tegen && /Lentebeker$/.test(dd.tegen.beker || '') ? dd.tegen : null; if (lt9) w2 = { a: lt9.thuis ? K.club : lt9, b: lt9.thuis ? lt9 : K.club }; }
        else if (soort === 'super' && dd.supercup){ w2 = dd.supercup; t = 'de Supercup'; }
        else if (soort === 'playoff' && dd.playoff){ w2 = dd.playoff.weds.filter(mijnW)[0] || dd.playoff.weds[0]; t = 'de play-offs'; }
        else if (bk){ var br = bk.rondes[bk.rondes.length - 1]; w2 = br.wedstrijden.filter(function(w){ return w.a && w.b; }).sort(function(x, y){ return (mijnW(y) ? 1 : 0) - (mijnW(x) ? 1 : 0); })[0]; t = 'de ' + br.naam; if (bekDicht().Klassenbeker){ w2 = null; t = 'de Klassenbeker'; } }
        a = w2 && w2.a; c = w2 && w2.b;
      } else { var T0 = standVan(M, k) || [], pn = function(n){ var x = T0.filter(function(q){ return q.naam === n; })[0]; return x ? x.plek : 99; }, w = ro.slice().sort(function(p, q){ return pn(p.t) + pn(p.u) - pn(q.t) - pn(q.u); })[0]; a = clubVan(M, w.t); c = clubVan(M, w.u); t = 'de wedstrijd van ronde ' + N; }
      h += '<div class="cp-top"><p class="cp-hand">' + esc(t || 'de beker') + '</p>' + (a && c ? '<div class="cp-tw"><span>' + kaal(a, 170) + esc(a.naam) + '</span><i class="cp-hand">tegen</i><span>' + kaal(c, 170) + esc(c.naam) + '</span></div>' : '') + '<a class="cb-knop cb-koraal" href="' + bu + '" target="_blank" rel="noopener">Speel af op volledig scherm</a></div>';
    }
    el.innerHTML = h + '</div>';
  }
  /* rijen schuiven van hun oude naar hun nieuwe plek */
  function schuif(){
    var o = {}, alle = function(){ return [].slice.call(document.querySelectorAll('#cpBord [data-cprij]')); }; alle().forEach(function(r){ o[r.getAttribute('data-cprij')] = r.getBoundingClientRect().top; }); tekenBord(); if (rustig()) return;
    alle().forEach(function(r){ var d = o[r.getAttribute('data-cprij')] - r.getBoundingClientRect().top; if (d && r.animate) r.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  }

  /* ---------- tekenen en bedienen ---------- */
  function teken(soort, extra){
    if (extra === undefined && soort === 'wedstrijd'){ st.ronde = 0; st.wmode = 'ronde'; }
    if (extra === 'voorspel'){ var l = K.liga || {}; st.ronde = l.voorspel ? l.voorspel.ronde : 0; st.wmode = 'ronde'; }
    if (extra === 'agenda') st.wmode = 'agenda';
    if (extra !== 'stil') st.menu = false;
    var el = K.$('cb-' + soort), or = $('cpRail') ? $('cpRail').scrollLeft : null; if (!el) return;
    el.innerHTML = '<div class="cp cp-' + soort + 'scherm">' + (soort === 'stand' ? tekenStand() : soort === 'beker' ? tekenBeker() : tekenWed()) + '</div>';
    if (soort === 'wedstrijd' && $('kaAgenda') && window.CLUBBAASAGENDA) window.CLUBBAASAGENDA.na();
    var c = document.querySelector('#cpRail [aria-current]'); if (c){ var o = $('cpRail'), wil = c.parentNode.offsetLeft - o.clientWidth / 2 + 21; if (or != null) o.scrollLeft = or; if (or != null && !rustig()) o.scrollTo({ left: wil, behavior: 'smooth' }); else o.scrollLeft = wil; }
  }
  function kiekt(){ return K.scherm === 'stand' || K.scherm === 'beker' || (K.scherm === 'wedstrijd' && !K.wedKeuze); }
  function opnieuw(focus){ if (!kiekt()) return; teken(K.scherm, 'stil'); if (focus){ var f = document.querySelector(focus); if (f) f.focus({ preventScroll: true }); } }
  /* er kwam iets binnen: opnieuw tekenen zonder de focus, het zoekveld of een open keuzelijst kwijt te raken */
  function opnieuwStil(){
    if (st.bord){ if (st.bordM && !st.bordM.R){ var e2 = st.bordM; st.bordM = maak(e2.l, e2.eigen); var fb = document.activeElement && document.activeElement.getAttribute('data-cponthul'); tekenBord(); if (fb){ var q = document.querySelector('#cpBord [data-cponthul="' + fb + '"]'); if (q) q.focus(); } } return; }
    if (!K.club || !K.club.naam || !kiekt()) return; var a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('.cp')) return;
    var s = '', q2 = a && a.closest && a.closest('#cb-stand,#cb-wedstrijd,#cb-beker'); if (q2) [].slice.call(a.attributes).some(function(x){ if (/^data-(cp|ka|kijk|naar)/.test(x.name)){ s = '#' + q2.id + ' ' + a.tagName.toLowerCase() + '[' + x.name + '="' + x.value.replace(/["\\]/g, '\\$&') + '"]' + (a.getAttribute('data-k') ? '[data-k="' + a.getAttribute('data-k') + '"]' : ''); return true; } });
    opnieuw(s);
  }
  function stil(scherm){ if (!kiekt()) return false; opnieuwStil(); return true; }
  function naarRonde(r){ st.ronde = r; st.wmode = 'ronde'; vensterDicht(); if (K.scherm === 'wedstrijd' && !K.wedKeuze) opnieuw('#cpRail [data-cpronde="' + r + '"]'); else { K.wedKeuze = null; K.naar('wedstrijd', 'ronde'); window.scrollTo(0, 0); } }
  document.addEventListener('click', function(e){
    if (!e.target.closest || !K.club) return;
    /* het menu met divisies dicht bij een klik ernaast, en bij een keuze */
    if (st.menu && !e.target.closest('.cp-divlijst, [data-cpmenu]')){ st.menu = false; if (kiekt() && !e.target.closest('button, a')){ opnieuw(); return; } }
    if (e.target.closest('[data-kijkdiv]')) st.menu = false;
    var b = e.target.closest('.cp button, .cp [data-cpclub], .cp-naast button'); if (!b || b.disabled) return;
    var g = function(k){ return b.getAttribute(k); }, h = function(k){ return b.hasAttribute(k); }, a = g('data-cpdoe');
    if (h('data-cpronde')) naarRonde(+g('data-cpronde'));
    else if (h('data-cpwmode')){ st.wmode = g('data-cpwmode'); if (st.wmode === 'ronde') st.ronde = 0; opnieuw('.cp-wissel [data-cpwmode="' + st.wmode + '"]'); }
    else if (h('data-cpvsp')) zetVsp(+g('data-cpvsp'), g('data-k'));
    else if (h('data-cptoon')){ var wat = g('data-cptoon'); (wat === 'beker' ? bekOng() : (K.club.nieuws || []).filter(function(n){ return K.ongezien(n) && (n.s === 'wedstrijd' || n.s === 'vrij'); })).forEach(function(n){ K.markeer(K.wedSleutel(n)); }); K.naar(K.scherm, 'stil'); var sf = K.$('cbSub') && K.$('cbSub').querySelector('[aria-selected="true"]'); if (sf) sf.focus({ preventScroll: true }); }
    else if (h('data-cpbk')){ K.bekerSoort = g('data-cpbk'); opnieuw('[data-cpbk="' + K.bekerSoort + '"]'); }
    else if (h('data-cpbeker')){ K.bekerSoort = BK[g('data-cpbeker')] || 'klassen'; K.naar('beker', 'ronde'); }
    else if (h('data-cpbkalles')){ var id = g('data-cpbkalles'); if (st.bkalles[id]) delete st.bkalles[id]; else st.bkalles[id] = 1; opnieuw('[data-cpbkalles="' + id + '"]'); }
    else if (h('data-cpmaand')){ st.maand = g('data-cpmaand'); st.dag = ''; opnieuw('[data-cpkant="' + g('data-cpkant') + '"]'); }
    else if (h('data-cpdag')){ st.dag = g('data-cpdag'); st.maand = st.dag.slice(0, 7); opnieuw('.cp-maand [data-cpdag="' + st.dag + '"]'); }
    else if (h('data-agmaand')){ st.maand = g('data-agmaand'); st.dag = ''; opnieuw('.cp-agnav button:not([disabled])'); var nv = document.querySelector('.cp-agnav'); if (nv) nv.scrollIntoView({ block: 'center' }); }
    else if (h('data-cpbord')){ var o = g('data-cpbord'), kl = K.ligaNu(); bordOpen(o !== 'beker' && K.scherm === 'stand' && kl.kijk ? maak(kl, false) : eigenM(), o); }
    else if (h('data-cpbordtab')){ st.bord = g('data-cpbordtab'); tekenBord(); var bt = document.querySelector('#cpBord [data-cpbordtab="' + st.bord + '"]'); if (bt) bt.focus(); }
    else if (h('data-cpborddicht')) bordDicht();
    else if (h('data-cpbordv')){ st.bordN = +g('data-cpbordv'); st.onthuld = 0; tekenBord(); var vk = document.querySelector('#cpBord .cp-hoofdk'); if (vk) vk.focus(); }
    else if (h('data-cponthul')){ var q = +g('data-cponthul'); st.onthuld = q === 1 ? st.onthuld + 1 : q; schuif(); var nf = document.querySelector('#cpBord [data-cponthul]'); if (nf) nf.focus(); }
    else if (h('data-cpmenu')){ st.menu = !st.menu; opnieuw('[data-cpmenu]'); var dll = document.querySelector('.cp-divlijst'), dnu = dll && dll.querySelector('[aria-pressed="true"]'); if (dnu) dll.scrollTop = dnu.offsetTop - 60; }
    else if (h('data-cpvtab')){ if (kijk.zet) kijk.zet(g('data-cpvtab')); }
    else if (h('data-cpterug')){ var t = g('data-cpterug'), w = g('data-cpwat'); if (t === 'ronde'){ K.wedKeuze = K.wedKeuze || {}; naarRonde(+w); return; } K.wedKeuze = null; if (t === 'ronde0') K.naar('wedstrijd'); else if (t === 'agenda') K.naar('wedstrijd', 'agenda'); else if (t === 'beker'){ K.bekerSoort = BK[w] || 'klassen'; K.naar('beker', 'ronde'); } else K.naar('stand', 'stil'); }
    else if (h('data-cpoefen')){ var nm = g('data-cpoefen'); vensterDicht(); K.wedKeuze = null; st.naOefen = nm || ''; K.naar('wedstrijd', 'agenda'); naarOefen(); }
    else if (h('data-cpriv')) zetRivaal(g('data-cpriv'), b);
    else if (h('data-cpfilm')){ vensterDicht(); L.speelVerloop(); }
    else if (a === 'alles'){ st.alles = !st.alles; opnieuw('[data-cpdoe="alles"]'); }
    else if (a === 'alletop'){ st.alletop = !st.alletop; opnieuw('[data-cpdoe="alletop"]'); }
    else if (a === 'meer'){ st.meer = !st.meer; opnieuw('[data-cpdoe="meer"]'); }
    else if (a === 'meernws'){ st.meernws = !st.meernws; opnieuw('[data-cpdoe="meernws"]'); }
    else if (a === 'allep'){ st.allep = !st.allep; opnieuw('[data-cpdoe="allep"]'); }
    else if (a === 'seizoen') seizoen(b); else if (a === 'regels') regels(b);
    else if (h('data-cpclub')) clubkaart(g('data-cpclub'), b.tagName === 'TR' ? b.querySelector('button') : b);
  });
  /* voorspellen: dezelfde gegevens naar de server als voor 2.2 */
  function zetVsp(i, k){
    var v = K.liga && K.liga.voorspel, w = v && v.wedstrijden.filter(function(x){ return x.i === i; })[0]; if (!w || w.k === k) return;
    var oud = w.k, ki = ['1', 'X', '2'], tel = function(q, d){ if (w.n && q) w.n[ki.indexOf(q)] += d; }, f = '[data-cpvsp="' + i + '"][data-k="' + k + '"]';
    tel(oud, -1); tel(k, 1); w.k = k; opnieuw(f);
    K.api('/voorspel', { i: i, k: k }).then(function(j){ if (j.ok) return; tel(k, -1); tel(oud, 1); w.k = oud; K.melding(j.fout || 'Dat lukte niet.'); opnieuw(f); });
  }
  function zetRivaal(naam, b){
    var c = ((K.liga || {}).clubs || []).filter(function(x){ return x.naam === naam; })[0]; if (!c) return; b.disabled = true;
    K.api('/rivaal', { plek: c.plek, naam: naam }).then(function(j){ if (j.club){ K.club = j.club; vensterDicht(); K.melding('Je aartsrivaal is ' + K.club.rivaal.naam + '. Op naar de derby!'); opnieuw(); } else { K.melding(j.fout || 'Dat lukte niet.'); var n = document.querySelector('.cp-rivnoot'); if (n) n.textContent = hl(j.fout || 'dat lukte niet') + '.'; b.disabled = false; } });
  }
  document.addEventListener('keydown', function(e){
    if (st.bord){
      if (e.key === 'Escape'){ e.preventDefault(); bordDicht(); return; }
      if (e.key === 'Tab'){ var k = [].slice.call(document.querySelectorAll('#cpBord button, #cpBord a')), i = k.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === k.length - 1){ e.preventDefault(); if (k.length) k[e.shiftKey ? k.length - 1 : 0].focus(); } }
      return;
    }
    if (st.menu){
      if (e.key === 'Escape'){ st.menu = false; opnieuw('[data-cpmenu]'); return; }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest && e.target.closest('.cp-tabelkop')){ e.preventDefault(); var l = [].slice.call(document.querySelectorAll('.cp-divlijst button')), x = l.indexOf(document.activeElement); (l[Math.max(0, Math.min(l.length - 1, x + (e.key === 'ArrowDown' ? 1 : -1)))] || l[0]).focus(); return; }
    }
    var z = { ArrowLeft: st.ronde - 1, ArrowRight: st.ronde + 1, Home: 1, End: 999 }[e.key];
    if (z != null && e.target.closest && e.target.closest('#cpRail')){ e.preventDefault(); naarRonde(Math.max(1, Math.min(document.querySelectorAll('#cpRail li').length, z))); }
  });
  document.addEventListener('input', function(e){ if (e.target.id === 'cpZoek' && K.liga && K.liga.kerst){ st.zoek = e.target.value; $('cpPoules').innerHTML = pouleLijst(K.liga.kerst, K.liga); } });
  window.CBCOMP = { teken: teken, kijk: kijk, stil: stil, bord: function(o){ if (o && o.div) bordHaal(o.div); else bordOpen(eigenM(), 'ronde'); }, reken: { maak: maak, standVan: standVan, inzet: inzet, zoneKort: zoneKort } /* voor server/test-clubbaas-competitie.mjs */ };
})();
