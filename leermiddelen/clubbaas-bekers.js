/* CBW_BEKERS: de bekers van een club, voor de prijzenkast in 3D (clubbaas-kamer.js) en de huldiging (clubbaas-hulde.js), update 2.3.
     CBW_BEKERS.prijzen(club, dicht)   alles wat een club won, nieuwste eerst: { id, soort, metaal, plek, titel, t, datum, seizoen, finale }
        finale: de sleutel dag|div|m van de wedstrijd, of '' als die niet bewaard is. dicht(prijs): waar = nog niet laten zien (de finale is nog niet gekeken)
     CBW_BEKERS.svg(soort, metaal, maat)   een beker als gewone tekening
     CBW_BEKERS.groep(T, prijs, L, tekst, logo)   een beker met voet en naamplaatje op een toneel; L: lenteTekenaar(T, ja)
   De Lentebeker in 3D staat in clubbaas-lente-beker.js (CBLENTEBEKER). Is die er niet, dan krijgt de Lentebeker de vorm van een gewone beker. */
window.CBW_BEKERS = (function(){
  'use strict';
  var TN = window.TONEEL, C = window.CLUBBAAS, K = TN.K, PI = Math.PI, doek = TN.doek;
  function letters(g, tekst, x, y, maat, breed, dik){ g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = (dik || 600) + ' ' + maat + 'px Poppins, system-ui, sans-serif'; maat -= 2; } while (g.measureText(tekst).width > breed && maat > 8); g.fillText(tekst, x, y); }

  /* ---------- de bekers: hoe ze heten, hoe je ze wint, en hun omtrek voor een lege plek en het platte beeld ---------- */
  var NIS = {
    schaal: ['Kampioensschaal', 'Word kampioen van je divisie. Dan komt de schaal hier te staan. Ook voor een tweede of derde plek is er ruimte.'],
    klassen: ['Klassenbeker', 'Clubs uit alle divisies doen mee. Wie verliest, ligt eruit. Wie overblijft, zet de beker op deze plank.'],
    kerst: ['Kerstbeker', 'Rond kerst speel je eerst drie wedstrijden in een poule, daarna de knock-out. De ster op de deksel hoort bij de winnaar.'],
    lente: ['Lentebeker', 'De beker van het voorjaar, met bloesem als oren. Er zijn er twee: een gouden en een zilveren.'],
    super: ['Supercup', 'De kampioen speelt tegen de bekerwinnaar. Een wedstrijd, een beker.'],
    derby: ['Derbybeker', 'Win de derby van je aartsrivaal, dan verhuist deze beker naar jou. Verlies je de volgende, dan gaat hij weer terug.']
  };
  var METAAL = ['goud', 'zilver', 'brons'], PLEK = ['', 'Gewonnen', 'Tweede plek', 'Derde plek'];
  function soortVan(p){ return /^lentez/.test(p.soort) ? 'lente' : NIS[p.soort] ? p.soort : 'klassen'; }
  var OMTREK = {
    klassen: [[0.23, 0], [0.23, 0.09], [0.2, 0.14], [0.17, 0.18], [0.08, 0.23], [0.05, 0.3], [0.085, 0.33], [0.05, 0.36], [0.065, 0.41], [0.19, 0.49], [0.27, 0.61], [0.3, 0.74], [0.335, 0.86], [0.327, 0.88]],
    super: [[0.19, 0], [0.19, 0.09], [0.17, 0.14], [0.12, 0.18], [0.05, 0.24], [0.045, 0.34], [0.085, 0.375], [0.045, 0.41], [0.07, 0.5], [0.15, 0.64], [0.2, 0.84], [0.125, 0.86]],
    derby: [[0.23, 0], [0.23, 0.09], [0.19, 0.14], [0.1, 0.2], [0.07, 0.27], [0.12, 0.32], [0.3, 0.4], [0.4, 0.52], [0.42, 0.66], [0.44, 0.68]]
  };
  OMTREK.kerst = OMTREK.klassen.concat([[0.24, 0.92], [0.1, 0.97], [0.03, 1], [0.014, 1.02], [0.014, 1.05]]);
  /* de omtrek als pad, midden op x = 0, y omhoog wordt omlaag: 1 meter is f punten */
  function omtrek(so, f){
    var r = function(x){ return (x * f).toFixed(1); }, pt = OMTREK[so], s = '', i, a;
    if (so === 'schaal') return 'M' + r(-0.468) + ' ' + r(-0.56) + 'a' + r(0.468) + ' ' + r(0.468) + ' 0 1 0 ' + r(0.936) + ' 0a' + r(0.468) + ' ' + r(0.468) + ' 0 1 0 ' + r(-0.936) + ' 0zM' + r(-0.26) + ' 0V' + r(-0.08) + 'H' + r(0.26) + 'V0z';
    if (so === 'lente') return ['M', -0.21, 0, 'V', -0.16, 'Q', -0.04, -0.2, -0.04, -0.4, 'Q', -0.34, -0.44, -0.3, -0.96, 'Q', -0.2, -0.9, -0.15, -0.8, 'Q', -0.1, -0.95, 0, -1.02, 'Q', 0.1, -0.95, 0.15, -0.8, 'Q', 0.2, -0.9, 0.3, -0.96, 'Q', 0.34, -0.44, 0.04, -0.4, 'Q', 0.04, -0.2, 0.21, -0.16, 'V', 0, 'z'].map(function(q){ return typeof q === 'number' ? r(q) : q; }).join(' ');
    s = 'M' + pt.map(function(q){ return r(-q[0]) + ' ' + r(-q[1]); }).join('L') + 'L' + pt.slice().reverse().map(function(q){ return r(q[0]) + ' ' + r(-q[1]); }).join('L') + 'z';
    if (so === 'super') s += 'M' + r(-0.125) + ' ' + r(-0.95) + 'a' + r(0.125) + ' ' + r(0.125) + ' 0 1 1 ' + r(0.25) + ' 0a' + r(0.125) + ' ' + r(0.125) + ' 0 1 1 ' + r(-0.25) + ' 0z';
    if (so === 'kerst'){ for (i = 0; i < 10; i++){ a = i / 10 * 2 * PI; s += (i ? 'L' : 'M') + r(Math.sin(a) * (i % 2 ? 0.05 : 0.115)) + ' ' + r(-1.115 - Math.cos(a) * (i % 2 ? 0.05 : 0.115)); } s += 'z'; }
    return s;
  }
  function oren(so, f){ var r = function(x){ return (x * f).toFixed(1); }; if (so === 'klassen' || so === 'kerst') return [-1, 1].map(function(e){ return 'M' + r(e * 0.29) + ' ' + r(-0.84) + 'C' + r(e * 0.46) + ' ' + r(-0.88) + ' ' + r(e * 0.44) + ' ' + r(-0.56) + ' ' + r(e * 0.25) + ' ' + r(-0.58); }).join(''); if (so === 'lente') return [-1, 1].map(function(e){ return 'M' + r(e * 0.27) + ' ' + r(-0.55) + 'Q' + r(e * 0.5) + ' ' + r(-0.55) + ' ' + r(e * 0.44) + ' ' + r(-0.86); }).join(''); if (so === 'derby') return [-1, 1].map(function(e){ return 'M' + r(e * 0.4) + ' ' + r(-0.6) + 'Q' + r(e * 0.62) + ' ' + r(-0.9) + ' ' + r(e * 0.5) + ' ' + r(-0.92) + 'Q' + r(e * 0.42) + ' ' + r(-0.92) + ' ' + r(e * 0.425) + ' ' + r(-0.7); }).join(''); return ''; }
  function bekerSvg(so, metaal, maat){ var k = K[metaal] || K.goud; return '<svg viewBox="-60 -128 120 134" width="' + maat + '" aria-hidden="true"><path d="' + oren(so, 100) + '" fill="none" stroke="' + K.inkt + '" stroke-width="8"/><path d="' + oren(so, 100) + '" fill="none" stroke="' + k + '" stroke-width="4"/><path d="' + omtrek(so, 100) + '" fill="' + k + '" stroke="' + K.inkt + '" stroke-width="3" stroke-linejoin="round"/>' + (so === 'schaal' ? '<circle cy="-56" r="29" fill="none" stroke="' + K.inkt + '" stroke-width="2" opacity=".5"/>' : '') + '</svg>'; }

  /* de Derbybeker: een lage brede schaal in zilver, met een blauwe band en twee rechte oren */
  function derbyBeker(h){
    var G = K.zilver; h.draai(0, 0.14, 0, [[0.19, 0], [0.16, 0.03], [0.09, 0.07], [0.065, 0.13], [0.11, 0.17], [0.07, 0.19], [0.14, 0.2], [0.3, 0.26], [0.39, 0.36], [0.405, 0.4]], G, 0, 44);
    h.draai(0, 0.14, 0, [[0.405, 0.4], [0.418, 0.405], [0.425, 0.485], [0.412, 0.49]], '#5E8BF5', 0, 44); h.draai(0, 0.14, 0, [[0.412, 0.49], [0.418, 0.53], [0.44, 0.54], [0.435, 0.56], [0.395, 0.545], [0.36, 0.42], [0, 0.3]], G, 0, 44);
    [1, -1].forEach(function(e){ h.slang([[0.39, 0.5], [0.44, 0.53], [0.49, 0.6], [0.53, 0.69], [0.525, 0.76], [0.475, 0.78], [0.435, 0.74], [0.425, 0.67]].map(function(q){ return [e * q[0], q[1], 0]; }), 0.021, G, 0, 10); h.bol(e * 0.425, 0.66, 0, 0.032, 0.032, 0.032, G, 0, 0, 14); });
  }
  /* een beker als groep: de beker, zijn voet, een naamplaatje, en op de schaal het logo. zet(pos, hoek, maat, kantel) verplaatst alles tegelijk en kantelt om het midden */
  function groep(T, p, L, tekst, logo){
    var so = soortVan(p), g = { p: p, so: so, items: [], pos: [0, 0, 0], hoek: 0, maat: 1, kantel: 0, zicht: true }, lente = so === 'lente' && L;
    function erbij(q, off, extra){ q._o = off || [0, 0, 0]; q._e = extra || 0; g.items.push(q); return q; }
    if (!lente){
      erbij(T.model(function(h){ if (so === 'derby') derbyBeker(h); else TN.beker(h, so === 'lente' ? 'klassen' : so, p.metaal); }, { metaal: 1 }));
      erbij(T.model(function(h){ TN.voet(h, so); }));
      if (so === 'schaal' && logo) erbij(T.beeld({ b: 0.5, h: 0.5, nx: 2, ny: 2, plaat: logo, gloei: 0.35 }), [0, 0.56, 0.068]);
      if (tekst){ var sch = so === 'schaal', r = so === 'super' ? 0.194 : 0.234, sp = sch ? 0 : 1.9; erbij(T.beeld({ nx: 14, ny: 1, gloei: 0.25, vorm: function(u, v){ var a = (u - 0.5) * sp; return sch ? [(u - 0.5) * 0.44, 0.072 - v * 0.062, 0.135] : [Math.sin(a) * r, 0.08 - v * 0.07, Math.cos(a) * r]; }, plaat: doek(512, 80, function(c, b, h){ var v = c.createLinearGradient(0, 0, b, 0); v.addColorStop(0, '#C98A35'); v.addColorStop(0.4, '#FFE2A6'); v.addColorStop(1, '#C98A35'); c.fillStyle = v; c.fillRect(0, 0, b, h); c.fillStyle = K.inkt; letters(c, tekst, b / 2, h / 2 + 3, 40, b - 30); }) })); }
    } else T.naTeken(function(B){ if (g.zicht && !g.dood) L.teken(B.m, B.oog, { soort: p.metaal, plek: g.pos, maat: g.maat * 0.215, draai: g.hoek, sfeer: g.sfeer || 'avond', licht: g.licht || 1.25 }); });
    g.zet = function(pos, hoek, maat, kantel){
      g.pos = pos; g.hoek = hoek; g.maat = maat; g.kantel = kantel || 0; var a = hoek, b = lente ? 0 : g.kantel, m = maat, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), M = 0.55 * m;
      g.items.forEach(function(q){ var o = q._o, x = o[0] * m, y = o[1] * m - M, z = o[2] * m, z2 = y * sb + z * cb; q.pos = [pos[0] + x * ca + z2 * sa, pos[1] + M + y * cb - z * sb, pos[2] - x * sa + z2 * ca]; q.hoek = a; q.kantel = b; q.maat = m; }); T.vraag(); return g;
    };
    g.toon = function(aan){ g.zicht = aan; g.items.forEach(function(q){ q.zicht = aan; }); T.vraag(); }; g.weg = function(){ g.dood = true; g.items.slice().forEach(function(q){ q.weg(); }); g.items = []; };
    return g;
  }
  function lenteTekenaar(T, ja){ try { return ja && window.CBLENTEBEKER ? CBLENTEBEKER.tekenaar(T.cv.getContext('webgl'), true) : null; } catch (e){ return null; } }

  function logoRond(club){ return !TN.kan() ? Promise.resolve(null) : new Promise(function(goed){ var i = new Image(); i.onload = function(){ goed(doek(256, 256, function(g, b){ g.fillStyle = club.k1; g.beginPath(); g.arc(b / 2, b / 2, b / 2 - 2, 0, 2 * PI); g.fill(); g.drawImage(i, 34, 34, b - 68, b - 68); })); }; i.onerror = function(){ goed(null); }; i.src = CB3D.deel.bron(C.clubLogo(club, 256), 256); }); }
  var MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  function datum(t){ var d = new Date(t); return t ? d.getDate() + ' ' + MAAND[d.getMonth()] + ' ' + d.getFullYear() : ''; }
  function prijzen(c, dicht){
    var uit = [], sz = {};
    (c.bekers || []).forEach(function(b, i){
      var so = NIS[b.soort] || /^lentez/.test(b.soort) ? b.soort : 'klassen', z = /^lentez/.test(so), plek = b.plek || 1, naam = z ? 'Zilveren Lentebeker' : NIS[so][0];
      uit.push({ id: 'b' + i, soort: so, metaal: z ? (plek > 2 ? 'brons' : 'zilver') : METAAL[plek - 1] || 'brons', plek: plek, titel: naam + (so === 'super' || !b.nr ? '' : ' ' + b.nr), t: b.t || 0, datum: datum(b.t), seizoen: b.seizoen || 1, finale: b.wed ? b.wed.dag + '|' + (b.wed.div || 0) + '|' + b.wed.m : '' });
    });
    /* een kampioenschap heeft geen dag en geen finale: alleen een seizoen */
    (c.geschiedenis || []).forEach(function(g){ if (!(g.plek >= 1 && g.plek <= 3) || g.test && c.geschiedenis.some(function(x){ return !x.test && x.seizoen === g.seizoen; }) || sz[g.seizoen]) return; sz[g.seizoen] = 1;
      uit.push({ id: 's' + g.seizoen, soort: 'schaal', metaal: METAAL[g.plek - 1], plek: g.plek, titel: ['Kampioen', 'Tweede plek', 'Derde plek'][g.plek - 1] + (g.div ? ', ' + C.divNaam(g.div) : ''), t: 0, datum: '', seizoen: g.seizoen, finale: '' }); });
    if (c.rivaal && c.rivaal.beker === 'ik') uit.push({ id: 'derby', soort: 'derby', metaal: 'zilver', plek: 1, titel: 'Derbybeker' + (c.rivaal.naam ? ' tegen ' + c.rivaal.naam : ''), t: 0, datum: '', seizoen: c.seizoen || 1, finale: '' });
    return uit.filter(function(p){ return !dicht || !dicht(p); }).sort(function(a, b){ return b.seizoen - a.seizoen || b.t - a.t; });
  }
  return { NIS: NIS, METAAL: METAAL, PLEK: PLEK, soortVan: soortVan, omtrek: omtrek, oren: oren, svg: bekerSvg, groep: groep, lenteTekenaar: lenteTekenaar, logoRond: logoRond, letters: letters, datum: datum, prijzen: prijzen };
})();
