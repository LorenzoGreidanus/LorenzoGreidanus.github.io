/* ============================================================================
   CLUBBAAS: de tekeningen voor clubbaas.js. Het stadion en het trainingscomplex
   (isometrisch, per niveau groter), de trainingsstations, de prijzenkast en de
   kamer van de scout. Alleen tekenen: geen toestand, geen server.
   ============================================================================ */
window.CBTEKEN = (function(){
  'use strict';
  var C = window.CLUBBAAS, R = C.REGELS;
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* het stadion in het clubhuis, isometrisch van opzij. Elk niveau bouwt erbij:
     1 een hoofdtribune, 2 een tweede tribune, 3 tribunes rondom, 4 daken erop, 5 hoger, lichtmasten en een scorebord. */
  function stadionSvg(n, c){
    var t1 = (c && c.k1) || '#F26749', t2 = (c && c.k2) || '#EA9836';
    n = Math.max(1, Math.min(7, n || 1));
    /* (v724) vanaf niveau 5 is het stadion een ronde kom, zoals in de herhaling: iets kleiner getekend, zodat hij past */
    var KOM = n >= 5, SC = KOM ? 0.86 : 0.92, OY = KOM ? 88 : 74, ZS = KOM ? 0.92 : 0.95;
    function p(x, y, z){ return (160 + (x - y) * SC).toFixed(1) + ',' + (OY + (x + y) * SC * 0.5 - (z || 0) * ZS).toFixed(1); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik){ return '<line x1="' + p(a[0], a[1], a[2]).split(',')[0] + '" y1="' + p(a[0], a[1], a[2]).split(',')[1] + '" x2="' + p(b[0], b[1], b[2]).split(',')[0] + '" y2="' + p(b[0], b[1], b[2]).split(',')[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"/>'; }
    function mix(a, b, f){ return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    /* een tribune langs een rand: van de binnenlijn (laag, bij het veld) schuin omhoog naar de buitenlijn */
    var S = isoSet(160, OY, SC, ZS), reeks = (c && c.reeks) || { ong: 0 };
    function tribune(i1, i2, uit, hoog, dak, vol, eigen){
      var o1 = [i1[0] + uit[0], i1[1] + uit[1], hoog], o2 = [i2[0] + uit[0], i2[1] + uit[1], hoog], b1 = [i1[0], i1[1], 3], b2 = [i2[0], i2[1], 3];
      var s = vlak([[o1[0], o1[1], 0], [o2[0], o2[1], 0], o2, o1], '#0E1430');
      s += vlak([[i1[0], i1[1], 0], [o1[0], o1[1], 0], o1, b1], '#141B3E') + vlak([[i2[0], i2[1], 0], [o2[0], o2[1], 0], o2, b2], '#141B3E');
      s += vlak([b1, b2, o2, o1], '#2A3572');
      if (eigen) s += vlak([b1, b2, o2, o1], t1, ' opacity=".3"');
      /* rijen stoelen en het publiek in de clubkleuren */
      for (var r = 1; r < 7; r++){ var f = r / 7; s += lijn(mix(b1, o1, f), mix(b2, o2, f), '#151C42', 0.8); }
      for (var r2 = 0; r2 < 6; r2++) for (var k = 0; k < 22; k++){
        if (((r2 * 7 + k * 13) % 10) / 10 > vol) continue;
        var q = mix(mix(b1, o1, (r2 + 0.5) / 6.5), mix(b2, o2, (r2 + 0.5) / 6.5), (k + 0.5) / 22), xy = p(q[0], q[1], q[2]).split(',');
        s += '<circle cx="' + xy[0] + '" cy="' + (xy[1] - 0.8).toFixed(1) + '" r="1.05" fill="' + ((r2 + k) % 3 ? t1 : t2) + '"/>';
      }
      /* niveau 6: een tweede ring, te zien aan de balkonrand halverwege; niveau 7: een lichtkrant op die rand */
      if (n >= 6){
        var r1 = mix(b1, o1, eigen ? 0.04 : 0.47), r2b = mix(b2, o2, eigen ? 0.04 : 0.47), r3 = mix(b2, o2, eigen ? 0.12 : 0.56), r4 = mix(b1, o1, eigen ? 0.12 : 0.56);
        s += vlak([r1, r2b, [r2b[0], r2b[1], r2b[2] + 2.2], [r1[0], r1[1], r1[2] + 2.2]], n >= 7 ? t1 : '#0B1029') + vlak([[r1[0], r1[1], r1[2] + 2.2], [r2b[0], r2b[1], r2b[2] + 2.2], r3, r4], '#0B1029');
        if (n >= 7) s += lijn([r1[0], r1[1], r1[2] + 2.2], [r2b[0], r2b[1], r2b[2] + 2.2], '#FBF6F1', 0.7);
      }
      if (eigen && c && c.naam){
        var L = Math.hypot(o1[1] - b1[1], o1[2] - b1[2]), ey = [(b1[0] - o1[0]) / L, (b1[1] - o1[1]) / L, (b1[2] - o1[2]) / L];
        s += S.tekst(o1, [1, 0, 0], ey, String(c.naam).toUpperCase(), Math.min(L * 0.36, n >= 6 ? 10.2 : 11.7).toFixed(1), t2, ' x="' + (57.5 - o1[0]) + '" y="' + (L * 0.66).toFixed(1) + '" text-anchor="middle" letter-spacing="1" opacity=".9" stroke="#0B1029" stroke-width=".35" paint-order="stroke"');
        /* 4. een spandoek als je vijf wedstrijden ongeslagen bent */
        if (reeks.ong >= 5){
          var sw = reeks.ong + ' ONGESLAGEN', a0 = [2, o1[1] + ey[1] * L * 0.74, o1[2] + ey[2] * L * 0.74], a1 = [46, a0[1], a0[2]], a2 = [46, o1[1] + ey[1] * L * 0.97, o1[2] + ey[2] * L * 0.97], a3 = [2, a2[1], a2[2]];
          s += vlak([a0, a1, a2, a3], t2, ' stroke="#0B1029" stroke-width=".4"') + S.tekst(a0, [1, 0, 0], ey, sw, Math.min(L * 0.17, 40 / (sw.length * 0.66)).toFixed(1), t1, ' x="22" y="' + (L * 0.175).toFixed(1) + '" text-anchor="middle" font-weight="700"');
        }
      }
      s += vlak([[i1[0], i1[1], 0], [i2[0], i2[1], 0], b2, b1], '#1B2452');
      if (dak){
        var d1 = mix(o1, b1, 0.75), d2 = mix(o2, b2, 0.75);
        s += lijn([d1[0], d1[1], 0], [d1[0], d1[1], hoog + 6], '#0B1029', 1.2) + lijn([d2[0], d2[1], 0], [d2[0], d2[1], hoog + 6], '#0B1029', 1.2);
        s += vlak([[o1[0], o1[1], hoog + 6], [o2[0], o2[1], hoog + 6], [d2[0], d2[1], hoog + 6], [d1[0], d1[1], hoog + 6]], '#E3E8F7', ' opacity=".88"');
        s += lijn([d1[0], d1[1], hoog + 6], [d2[0], d2[1], hoog + 6], n >= 7 ? t2 : '#FBF6F1', n >= 7 ? 2 : 1.2);
        /* niveau 7: lampen onder de dakrand */
        if (n >= 7) for (var lp = 0; lp < 9; lp++){ var lq = mix(d1, d2, (lp + 0.5) / 9), lx = p(lq[0], lq[1], hoog + 5).split(','); s += '<circle cx="' + lx[0] + '" cy="' + lx[1] + '" r="1.3" fill="#FBF6F1"/><circle cx="' + lx[0] + '" cy="' + lx[1] + '" r="3.4" fill="#FBF6F1" opacity=".18"/>'; }
      }
      /* 4. vlaggen op de bovenrand als je drie wedstrijden ongeslagen bent */
      if (reeks.ong >= 3) for (var v = 0; v <= 4; v++){
        var vq = mix(o1, o2, (v + 0.5) / 5.2), top = [vq[0], vq[1], vq[2] + 9], tp = S.xy(top[0], top[1], top[2]);
        s += lijn(vq, top, '#A9B4D6', 0.7) + '<polygon points="' + tp[0] + ',' + tp[1] + ' ' + (tp[0] + 8) + ',' + (tp[1] + 2.5) + ' ' + tp[0] + ',' + (tp[1] + 5) + '" fill="' + (v % 2 ? t2 : t1) + '" stroke="#0B1029" stroke-width=".4"/>';
      }
      return s;
    }
    var hoog = n >= 7 ? 33 : n >= 6 ? 29 : n >= 5 ? 24 : n >= 4 ? 17 : 13, dak = n >= 4, vol = [0, .45, .6, .72, .85, .97, 1, 1][n];
    var s = '<svg viewBox="0 0 320 214" role="img" aria-label="Je stadion, niveau ' + n + ': ' + esc(R.tribune(n)) + '">';
    /* de grond en het veld met maaibanen en lijnen */
    s += vlak([[-26, -26, 0], [131, -26, 0], [131, 94, 0], [-26, 94, 0]], 'rgba(251,246,241,.05)');
    s += vlak([[-4, -4, 0], [109, -4, 0], [109, 72, 0], [-4, 72, 0]], '#1A44B8');
    for (var b = 0; b < 10; b++) s += vlak([[b * 10.5, 0, 0], [b * 10.5 + 10.5, 0, 0], [b * 10.5 + 10.5, 68, 0], [b * 10.5, 68, 0]], b % 2 ? '#1F4CC8' : '#2353D6');
    var wit = 'rgba(238,242,255,.85)';
    s += lijn([0, 0, 0], [105, 0, 0], wit) + lijn([105, 0, 0], [105, 68, 0], wit) + lijn([105, 68, 0], [0, 68, 0], wit) + lijn([0, 68, 0], [0, 0, 0], wit) + lijn([52.5, 0, 0], [52.5, 68, 0], wit);
    s += lijn([0, 14, 0], [16.5, 14, 0], wit) + lijn([16.5, 14, 0], [16.5, 54, 0], wit) + lijn([16.5, 54, 0], [0, 54, 0], wit) + lijn([105, 14, 0], [88.5, 14, 0], wit) + lijn([88.5, 14, 0], [88.5, 54, 0], wit) + lijn([88.5, 54, 0], [105, 54, 0], wit);
    var cirkel = []; for (var a = 0; a <= 24; a++) cirkel.push(p(52.5 + Math.cos(a / 24 * Math.PI * 2) * 9.15, 34 + Math.sin(a / 24 * Math.PI * 2) * 9.15, 0));
    s += '<polyline points="' + cirkel.join(' ') + '" fill="none" stroke="' + wit + '" stroke-width="1"/>';
    s += lijn([0, 30.5, 0], [0, 30.5, 4], '#FBF6F1', 1.2) + lijn([0, 37.5, 0], [0, 37.5, 4], '#FBF6F1', 1.2) + lijn([0, 30.5, 4], [0, 37.5, 4], '#FBF6F1', 1.2);
    s += lijn([105, 30.5, 0], [105, 30.5, 4], '#FBF6F1', 1.2) + lijn([105, 37.5, 0], [105, 37.5, 4], '#FBF6F1', 1.2) + lijn([105, 30.5, 4], [105, 37.5, 4], '#FBF6F1', 1.2);
    if (KOM) return s + kom() + '</svg>';
    /* de kom (niveau 5, 6 en 7): een ring met ronde hoeken om het veld, twee ringen stoelen boven elkaar, een dak.
       Achter (noord en west) op volle hoogte, voor (oost en zuid) lager, zodat je het veld blijft zien.
       5: dak boven de achterkant en vier lichtmasten. 6: groter en het dak rondom. 7: nog groter, lichtkrant en twee schermen. */
    function kom(){
      var fw = 105, fh = 68, m = 5, prof = [[m, 0], [m, 2.6]], r1 = n >= 7 ? 7 : 6, r2 = n >= 7 ? 8 : n >= 6 ? 7 : 5, k;
      for (k = 1; k <= r1; k++) prof.push([m + k * 2.2, 2.6 + k * 1.45]);
      var t1p = prof[prof.length - 1]; prof.push([t1p[0] + 2.6, t1p[1]]); prof.push([t1p[0] + 2.6, t1p[1] + 3.6]);
      var b2 = prof[prof.length - 1]; for (k = 1; k <= r2; k++) prof.push([b2[0] + k * 1.8, b2[1] + k * 1.95]);
      var top = prof[prof.length - 1], rondDak = n >= 6;
      function ring(d, deel, t){
        if (deel === 0) return [t * fw, -d]; if (deel === 2) return [fw + d, t * fh]; if (deel === 4) return [fw - t * fw, fh + d]; if (deel === 6) return [-d, fh - t * fh];
        var c = deel === 1 ? [fw, 0] : deel === 3 ? [fw, fh] : deel === 5 ? [0, fh] : [0, 0], h = (deel === 1 ? -0.5 : deel === 3 ? 0 : deel === 5 ? 0.5 : 1) * Math.PI + t * Math.PI / 2;
        return [c[0] + Math.cos(h) * d, c[1] + Math.sin(h) * d];
      }
      /* hoe hoog de kom op deze plek is: achter 1, voor lager, in de hoeken ertussen een vloeiende overgang */
      var LAAG = 0.56;
      function fac(deel, t){ var g = function(x){ return x * x * (3 - 2 * x); }; return deel === 0 || deel === 6 || deel === 7 ? 1 : deel === 1 ? 1 - (1 - LAAG) * g(t) : deel === 5 ? LAAG + (1 - LAAG) * g(t) : LAAG; }
      function P(d, deel, t, z){ var q = ring(d, deel, t); return [q[0], q[1], z * fac(deel, t)]; }
      var V = [], zaad = 11;
      function kans(){ zaad = (zaad * 9301 + 49297) % 233280; return zaad / 233280; }
      function leg(pts, svg, extraZ){ var u = 0, z = 0; pts.forEach(function(q){ u += q[0] + q[1]; z += q[2]; }); V.push({ k: u / pts.length + z / pts.length * 0.55 + (extraZ || 0), s: svg }); }
      function veelhoek(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
      function tintHex(hex, f){ var x = parseInt(hex.slice(1), 16), c = [(x >> 16) & 255, (x >> 8) & 255, x & 255].map(function(v){ return Math.max(0, Math.min(255, Math.round(v * f))); }); return 'rgb(' + c.join(',') + ')'; }
      var LICHT = { 0: 1.08, 1: 1.0, 2: 0.9, 3: 0.95, 4: 1.02, 5: 0.9, 6: 0.84, 7: 0.94 };
      var stappen = [];
      [0, 1, 2, 3, 4, 5, 6, 7].forEach(function(deel){ var aantal = deel % 2 ? 5 : deel === 0 || deel === 4 ? 10 : 7; for (var i = 0; i < aantal; i++) stappen.push([deel, i / aantal, (i + 1) / aantal]); });
      stappen.forEach(function(st){
        var deel = st[0], a0 = st[1], a1 = st[2], li = LICHT[deel];
        for (var i = 0; i < prof.length - 1; i++){
          var a = prof[i], b = prof[i + 1], q = [P(a[0], deel, a0, a[1]), P(a[0], deel, a1, a[1]), P(b[0], deel, a1, b[1]), P(b[0], deel, a0, b[1])];
          var stoel = b[1] > a[1] && b[0] > a[0], muur = b[0] === a[0];
          var svg = veelhoek(q, muur ? tintHex(n >= 7 && i > 2 ? t1 : '#141B3E', n >= 7 && i > 2 ? 0.55 : 0.95) : tintHex(stoel ? '#34418C' : '#1B2452', li * (stoel && i % 2 ? 0.93 : 1)), ' stroke="#0B1029" stroke-width=".35" stroke-linejoin="round"');
          if (stoel){
            /* het publiek: stipjes in de clubkleuren langs het midden van de rij */
            var lang = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), aantal = Math.max(1, Math.round(lang / 2.6)), vol = n >= 6 ? 0.99 : 0.94;
            for (var j = 0; j < aantal; j++){
              var x = kans(); if (x > vol) continue;
              var f = (j + 0.5) / aantal, c = p(q[0][0] + (q[1][0] - q[0][0]) * f + (q[3][0] - q[0][0]) * 0.5, q[0][1] + (q[1][1] - q[0][1]) * f + (q[3][1] - q[0][1]) * 0.5, (q[0][2] + q[3][2]) / 2 + 0.9).split(',');
              svg += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r=".85" fill="' + (x < vol * 0.6 ? t1 : x < vol * 0.9 ? t2 : '#C8D0E8') + '"/>';
            }
          }
          leg(q, svg);
        }
        /* de buitenwand, met op niveau 7 een band in de clubkleur */
        var w = [P(top[0], deel, a0, 0), P(top[0], deel, a1, 0), P(top[0], deel, a1, top[1]), P(top[0], deel, a0, top[1])];
        var wand = veelhoek(w, tintHex('#141B3E', 0.75 + 0.25 * li), ' stroke="#0B1029" stroke-width=".35"');
        if (n >= 7){ var w2 = [P(top[0], deel, a0, top[1] * 0.55), P(top[0], deel, a1, top[1] * 0.55), P(top[0], deel, a1, top[1] * 0.72), P(top[0], deel, a0, top[1] * 0.72)]; wand += veelhoek(w2, t1, ' opacity=".85"'); }
        leg(w, wand, 0.2);
        /* het dak: achter dicht en wit, voor van glas zodat je de tribune eronder nog ziet */
        var achter = fac(deel, (a0 + a1) / 2) > 0.98;
        if (rondDak || deel === 0 || deel === 6 || deel === 7){
          var dh = top[1] + 6.5, over = (top[0] - m) * 0.5;
          var dk = [P(top[0] + 1.5, deel, a0, dh), P(top[0] + 1.5, deel, a1, dh), P(top[0] - over, deel, a1, dh - 2.2), P(top[0] - over, deel, a0, dh - 2.2)];
          var dak = veelhoek(dk, achter ? '#E3E8F7' : '#B9CCF7', ' opacity="' + (achter ? '.94' : '.3') + '" stroke="' + (achter ? '#A9B4D6' : '#E3E8F7') + '" stroke-width=".4"');
          /* de dakrand: op niveau 7 een lichtkrant in de clubkleur, daaronder lampen */
          var r0 = p(dk[3][0], dk[3][1], dk[3][2]).split(','), r1b = p(dk[2][0], dk[2][1], dk[2][2]).split(',');
          dak += '<line x1="' + r0[0] + '" y1="' + r0[1] + '" x2="' + r1b[0] + '" y2="' + r1b[1] + '" stroke="' + (n >= 7 ? t1 : '#FBF6F1') + '" stroke-width="' + (n >= 7 ? 2 : 1) + '" stroke-linecap="round"/>';
          if (n >= 6 && achter){ var lm = p((dk[2][0] + dk[3][0]) / 2, (dk[2][1] + dk[3][1]) / 2, (dk[2][2] + dk[3][2]) / 2 - 1.2).split(','); dak += '<circle cx="' + lm[0] + '" cy="' + lm[1] + '" r="3.2" fill="#FBF6F1" opacity=".16"/><circle cx="' + lm[0] + '" cy="' + lm[1] + '" r="1.1" fill="#FBF6F1"/>'; }
          leg(dk, dak, 6);
        }
        /* reclameborden langs het veld */
        if (deel % 2 === 0){ var rb = [P(m * 0.5, deel, a0, 0), P(m * 0.5, deel, a1, 0), P(m * 0.5, deel, a1, 2.2 / fac(deel, 0.5)), P(m * 0.5, deel, a0, 2.2 / fac(deel, 0.5))]; leg(rb, veelhoek(rb, [t1, '#0B1029', t2, '#204ECF'][Math.floor(a0 * 10 + deel) % 4], ' stroke="#0B1029" stroke-width=".3"'), -0.5); }
      });
      V.sort(function(a, b){ return a.k - b.k; });
      var uit = V.map(function(v){ return v.s; }).join('');
      /* de naam van het stadion (of van de club) op het dak van de hoofdtribune */
      var naam = String((c && (c.stadionNaam || c.naam)) || '').toUpperCase();
      if (naam){ var dz = (top[1] + 6.5), ov = (top[0] - m) * 0.5, br = ov + 1.5; uit += S.tekst([52.5, -(top[0] + 1.5), dz], [1, 0, 0], [0, 1, -2.2 / br], naam, Math.min(br * 0.5, 96 / Math.max(6, naam.length) * 1.5).toFixed(1), '#14224C', ' y="' + (br * 0.68).toFixed(1) + '" text-anchor="middle" letter-spacing="1.2" opacity=".85"'); }
      /* niveau 7: twee schermen boven op het dak; niveau 5: vier lichtmasten zoals in de herhaling */
      if (n >= 7){
        var sh = top[1] + 7;
        uit += veelhoek([[34, -(top[0] + 1), sh], [71, -(top[0] + 1), sh], [71, -(top[0] + 1), sh + 12], [34, -(top[0] + 1), sh + 12]], '#0B1029') + veelhoek([[36, -(top[0] + 1), sh + 1.5], [69, -(top[0] + 1), sh + 1.5], [69, -(top[0] + 1), sh + 10.5], [36, -(top[0] + 1), sh + 10.5]], t1, ' opacity=".92"');
        uit += veelhoek([[-(top[0] + 1), 48, sh], [-(top[0] + 1), 20, sh], [-(top[0] + 1), 20, sh + 12], [-(top[0] + 1), 48, sh + 12]], '#0B1029') + veelhoek([[-(top[0] + 1), 46, sh + 1.5], [-(top[0] + 1), 22, sh + 1.5], [-(top[0] + 1), 22, sh + 10.5], [-(top[0] + 1), 46, sh + 10.5]], t2, ' opacity=".92"');
      }
      if (n === 5){
        var ud = top[0] + 5;
        [[-ud, -ud, 1], [fw + ud, -ud, 0.8], [fw + ud, fh + ud, LAAG], [-ud, fh + ud, 0.8]].forEach(function(mp){
          var hz = (top[1] + 18) * (0.55 + 0.45 * mp[2]), voet = p(mp[0], mp[1], 0).split(','), kop = p(mp[0], mp[1], hz).split(',');
          uit += '<line x1="' + voet[0] + '" y1="' + voet[1] + '" x2="' + kop[0] + '" y2="' + kop[1] + '" stroke="#A9B4D6" stroke-width="1.3" stroke-linecap="round"/><circle cx="' + kop[0] + '" cy="' + kop[1] + '" r="9" fill="#FBF6F1" opacity=".16"/><rect x="' + (kop[0] - 5) + '" y="' + (kop[1] - 3) + '" width="10" height="5" rx="1" fill="#FBF6F1"/>';
        });
      }
      return uit;
    }
    /* de achterste tribunes eerst: de hoofdtribune (noord) en vanaf niveau 2 de linker (west) */
    var H0 = hoog + (n >= 5 ? 6 : 2);
    s += tribune([-5, -6], [110, -6], [0, -18], H0, dak, vol, true);
    /* 6. de stadionnaam op het dak (of op een bord bovenop de tribune) */
    if (c && c.stadionNaam){
      if (dak) s += S.tekst([52.5, -24, H0 + 6], [1, 0, 0], [0, 1, 0], String(c.stadionNaam).toUpperCase(), 6.5, '#14224C', ' y="9.4" text-anchor="middle" letter-spacing="1.5" opacity=".85"');
      else s += lijn([30, -24, H0], [30, -24, H0 + 5], '#A9B4D6', 0.8) + lijn([75, -24, H0], [75, -24, H0 + 5], '#A9B4D6', 0.8) + vlak([[26, -24, H0 + 4], [79, -24, H0 + 4], [79, -24, H0 + 8], [26, -24, H0 + 8]], '#0B1029') + S.tekst([52.5, -24, H0 + 8], [1, 0, 0], [0, 0, -1], String(c.stadionNaam).toUpperCase(), 2.6, '#FBF6F1', ' y="2.9" text-anchor="middle" letter-spacing=".6"');
    }
    /* 6. reclameborden langs het veld met je sponsor */
    var reclame = (c && c.sponsor) || (c && c.naam) || 'Clubbaas';
    s += vlak([[0, -2.6, 0], [105, -2.6, 0], [105, -2.6, 2.3], [0, -2.6, 2.3]], '#0B1029');
    for (var rb = 0; rb < 3; rb++) s += S.tekst([rb * 35, -2.6, 2.3], [1, 0, 0], [0, 0, -1], String(reclame).toUpperCase(), 1.7, rb % 2 ? '#FBF6F1' : t1, ' x="17.5" y="1.75" text-anchor="middle"');
    var zijH = Math.min(hoog, 25);
    /* niveau 6: de hoek tussen de twee achterste tribunes is dichtgebouwd, zodat het een kom wordt */
    if (n >= 6){
      s += vlak([[-24, -6, 0], [-6, -6, 0], [-6, -6, zijH], [-24, -6, zijH]], '#141B3E') + vlak([[-6, -24, 0], [-6, -6, 0], [-6, -6, zijH], [-6, -24, zijH]], '#0E1430');
      s += vlak([[-24, -24, zijH], [-6, -24, zijH], [-6, -6, zijH], [-24, -6, zijH]], '#2A3572') + vlak([[-24, -24, zijH + 6], [-6, -24, zijH + 6], [-6, -6, zijH + 6], [-24, -6, zijH + 6]], '#E3E8F7', ' opacity=".88"');
      s += lijn([-6, -6, 0], [-6, -6, zijH + 6], '#0B1029', 1.2);
    }
    if (n >= 2) s += tribune([-6, 73], [-6, -5], [-18, 0], zijH, dak, vol);
    if (n >= 2){ s += vlak([[-2.6, 0, 0], [-2.6, 68, 0], [-2.6, 68, 2.3], [-2.6, 0, 2.3]], '#0B1029'); for (var rw = 0; rw < 2; rw++) s += S.tekst([-2.6, rw * 34 + 34, 2.3], [0, -1, 0], [0, 0, -1], String(reclame).toUpperCase(), 1.7, rw % 2 ? t1 : '#FBF6F1', ' x="17" y="1.75" text-anchor="middle"'); }
    else s += vlak([[-6, 8, 0], [-14, 8, 0], [-14, 60, 0], [-6, 60, 0]], 'rgba(251,246,241,.08)');
    /* vanaf niveau 3 rondom: de voorste twee lager, zodat je het veld blijft zien */
    if (n >= 3){ s += tribune([111, -5], [111, 73], [14, 0], Math.round(hoog * 0.55), dak, vol); s += tribune([110, 74], [-5, 74], [0, 14], Math.round(hoog * 0.55), dak, vol); }
    /* niveau 5: een scorebord en lichtmasten in de vier hoeken */
    if (n >= 5){
      s += vlak([[30, -27, hoog + 16], [75, -27, hoog + 16], [75, -27, hoog + 30], [30, -27, hoog + 30]], '#0B1029') + vlak([[33, -27, hoog + 18], [72, -27, hoog + 18], [72, -27, hoog + 28], [33, -27, hoog + 28]], t1, ' opacity=".9"');
      /* niveau 7: een tweede scherm op de zijtribune */
      if (n >= 7) s += vlak([[-27, 20, zijH + 8], [-27, 48, zijH + 8], [-27, 48, zijH + 20], [-27, 20, zijH + 20]], '#0B1029') + vlak([[-27, 22.5, zijH + 10], [-27, 45.5, zijH + 10], [-27, 45.5, zijH + 18], [-27, 22.5, zijH + 18]], t2, ' opacity=".9"');
      (n >= 6 ? [[127, -22], [127, 90], [-22, 90]] : [[-22, -22], [127, -22], [127, 90], [-22, 90]]).forEach(function(m){
        s += lijn([m[0], m[1], 0], [m[0], m[1], 50], '#A9B4D6', 1.4);
        var xy = p(m[0], m[1], 52).split(',');
        s += '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="9" fill="#FBF6F1" opacity=".16"/><rect x="' + (xy[0] - 5) + '" y="' + (xy[1] - 3) + '" width="10" height="5" rx="1" fill="#FBF6F1"/>';
      });
    }
    return s + '</svg>';
  }
  /* ---------- tekeningen die meegroeien (v522) ----------
     Een kleine isometrische tekenset: dezelfde blik als het stadion en het complex. */
  function isoSet(ox, oy, sc, zs){
    function p(x, y, z){ return (ox + (x - y) * sc).toFixed(1) + ',' + (oy + (x + y) * sc * 0.5 - (z || 0) * (zs || sc)).toFixed(1); }
    function xy(x, y, z){ return p(x, y, z).split(',').map(Number); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik, extra){ var A = xy(a[0], a[1], a[2]), B = xy(b[0], b[1], b[2]); return '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"' + (extra || '') + '/>'; }
    function blok(x0, y0, x1, y1, h, kl, z0){
      kl = kl || {}; z0 = z0 || 0;
      return vlak([[x0, y1, z0], [x1, y1, z0], [x1, y1, z0 + h], [x0, y1, z0 + h]], kl.voor || '#1B2452') + vlak([[x1, y0, z0], [x1, y1, z0], [x1, y1, z0 + h], [x1, y0, z0 + h]], kl.zij || '#141B3E') + vlak([[x0, y0, z0 + h], [x1, y0, z0 + h], [x1, y1, z0 + h], [x0, y1, z0 + h]], kl.dak || '#2A3572');
    }
    /* tekst op een vlak: oorsprong o, ex de richting van de regel, ey omlaag; maten in wereldeenheden */
    function tekst(o, ex, ey, woord, maat, kleur, extra){
      var A = xy(o[0], o[1], o[2]), X = xy(o[0] + ex[0], o[1] + ex[1], o[2] + ex[2]), Y = xy(o[0] + ey[0], o[1] + ey[1], o[2] + ey[2]);
      return '<text transform="matrix(' + [X[0] - A[0], X[1] - A[1], Y[0] - A[0], Y[1] - A[1], A[0], A[1]].map(function(v){ return v.toFixed(3); }).join(' ') + ')" font-family="Poppins,sans-serif" font-weight="700" font-size="' + maat + '" fill="' + kleur + '"' + (extra || '') + '>' + esc(woord) + '</text>';
    }
    function pion(x, y){ var c = xy(x, y, 0); return '<polygon points="' + c[0] + ',' + (c[1] - 3.2) + ' ' + (c[0] - 1.5) + ',' + c[1] + ' ' + (c[0] + 1.5) + ',' + c[1] + '" fill="#EA9836"/>'; }
    function bal(x, y, z){ var c = xy(x, y, z || 0); return '<circle cx="' + c[0] + '" cy="' + (c[1] - 1.2) + '" r="1.4" fill="#FBF6F1"/>'; }
    function gras(x0, y0, x1, y1){ var s = vlak([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], '#1A44B8'), w = (x1 - x0) / 4; for (var i = 0; i < 4; i++) s += vlak([[x0 + i * w, y0, 0], [x0 + i * w + w, y0, 0], [x0 + i * w + w, y1, 0], [x0 + i * w, y1, 0]], i % 2 ? '#1F4CC8' : '#2353D6'); return s; }
    return { p: p, xy: xy, vlak: vlak, lijn: lijn, blok: blok, tekst: tekst, pion: pion, bal: bal, gras: gras };
  }
  /* 1. de vijf trainingen als plekken op het complex; stap 1 tot 5 per twee trainingsniveaus */
  function stationSvg(id, n){
    var T = Math.max(1, Math.min(5, Math.ceil((n || 1) / 2))), I = isoSet(68, 26, 1.95), s = '<svg viewBox="0 0 160 96" role="img" aria-label="Trainingsplek ' + esc(id) + ', niveau ' + (n || 1) + '">';
    /* (v725) niveau 11 en 12 (alleen met trainingscomplex 6): de plek staat in de hal. Een lichte vloer met een gouden rand,
       daarachter twee glazen wanden, en twee lampen aan een spant erboven */
    var TOP = (n || 1) >= 11;
    if (TOP){
      s += I.vlak([[-2, -2, 0], [38, -2, 0], [38, -2, 15], [-2, -2, 15]], '#1F2B63') + I.vlak([[-2, -2, 0], [-2, 24, 0], [-2, 24, 15], [-2, -2, 15]], '#172050');
      for (var gw = 2; gw < 38; gw += 6) s += I.vlak([[gw, -2, 3], [gw + 4, -2, 3], [gw + 4, -2, 12], [gw, -2, 12]], '#83A5F2', ' opacity=".28"');
      for (var gz = 1; gz < 22; gz += 6) s += I.vlak([[-2, gz, 3], [-2, gz + 4, 3], [-2, gz + 4, 12], [-2, gz, 12]], '#83A5F2', ' opacity=".2"');
      s += I.lijn([-2, -2, 15], [38, -2, 15], '#D4A93A', 1.1) + I.lijn([-2, -2, 15], [-2, 24, 15], '#D4A93A', 1.1);
    }
    s += I.vlak([[-2, -2, 0], [38, -2, 0], [38, 24, 0], [-2, 24, 0]], TOP ? 'rgba(251,246,241,.13)' : 'rgba(251,246,241,.06)', TOP ? ' stroke="#D4A93A" stroke-width="1"' : '');
    var wit = 'rgba(238,242,255,.85)';
    if (id === 'snelheid'){
      /* een atletiekbaan: elke stap een baan erbij, dan een ladder, horden en een tijdpoort */
      for (var b = 0; b < T; b++){ var y0 = 20 - (b + 1) * 3.6; s += I.vlak([[0, y0, 0], [36, y0, 0], [36, y0 + 3.4, 0], [0, y0 + 3.4, 0]], '#B8503A') + I.lijn([0, y0, 0], [36, y0, 0], wit, 0.6); }
      s += I.lijn([0, 20, 0], [36, 20, 0], wit, 0.6);
      if (T >= 2) for (var r = 0; r < 7; r++) s += I.lijn([4 + r * 2, 0.5, 0.2], [4 + r * 2, 3.5, 0.2], '#F2D649', 0.9);
      if (T >= 3) [12, 20, 28].forEach(function(x){ var y1 = 20 - 3.6 * Math.min(T, 2) + 0.4; s += I.lijn([x, y1, 0], [x, y1, 3], '#FBF6F1', 0.7) + I.lijn([x, y1 + 2.6, 0], [x, y1 + 2.6, 3], '#FBF6F1', 0.7) + I.lijn([x, y1, 3], [x, y1 + 2.6, 3], '#F26749', 1.3); });
      if (T >= 5) s += I.lijn([33, 20 - 3.6 * T, 0], [33, 20 - 3.6 * T, 9], '#A9B4D6', 1) + I.lijn([33, 20, 0], [33, 20, 9], '#A9B4D6', 1) + I.lijn([33, 20 - 3.6 * T, 9], [33, 20, 9], '#F2D649', 1.4);
      for (var k = 0; k < Math.min(T + 1, 4); k++) s += I.pion(2 + k * 3, 22.5);
    } else if (id === 'schieten'){
      /* een muur met doelwitten, daarna een doel, ballen, een balmachine en een scorebord */
      s += I.gras(0, 0, 36, 22) + I.blok(4, -1, 32, 1, 13, { voor: '#2A3572', zij: '#1B2452', dak: '#3A4A8E' });
      for (var d = 0; d < T; d++){ var c = I.xy(6.5 + d * 5.4, 1, 7 + (d % 2) * 2.5); s += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="3.4" ry="3.9" fill="#FBF6F1"/>' + '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="1.6" fill="#F26749"/>'; }
      if (T >= 2){ s += I.lijn([12, 12, 0], [12, 12, 6], '#FBF6F1', 1.1) + I.lijn([24, 12, 0], [24, 12, 6], '#FBF6F1', 1.1) + I.lijn([12, 12, 6], [24, 12, 6], '#FBF6F1', 1.1); }
      if (T >= 3) for (var q = 0; q < 6; q++) s += I.bal(28 + (q % 3) * 1.8, 18 + Math.floor(q / 3) * 1.8);
      if (T >= 4) s += I.blok(4, 16, 9, 20, 4, { voor: '#EA9836', zij: '#B8702A', dak: '#F2B566' });
      if (T >= 5){ s += I.blok(14, -1.6, 22, -1, 4, { voor: '#0B1029' }, 13); var sb = I.xy(18, -1, 15); s += '<text x="' + sb[0] + '" y="' + (sb[1] + 1.5) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="4" fill="#F2D649">9/10</text>'; }
    } else if (id === 'passen'){
      /* een vierkant voor positiespel met kaatsborden rondom */
      s += I.gras(0, 0, 36, 22);
      s += I.lijn([6, 3, 0], [30, 3, 0], wit, 0.6) + I.lijn([30, 3, 0], [30, 19, 0], wit, 0.6) + I.lijn([30, 19, 0], [6, 19, 0], wit, 0.6) + I.lijn([6, 19, 0], [6, 3, 0], wit, 0.6);
      var borden = [[6, 1, 12, 2], [24, 1, 30, 2], [31, 8, 32, 14], [12, 20, 18, 21], [3, 8, 4, 14]];
      for (var e = 0; e < T; e++){ var bd = borden[e]; s += I.blok(bd[0], bd[1], bd[2], bd[3], 3, { voor: '#83A5F2', zij: '#5C7CC8', dak: '#B9CCF7' }); }
      [[10, 7], [22, 7], [16, 11], [10, 15], [22, 15]].slice(0, 2 + T).forEach(function(q2){ s += I.pion(q2[0], q2[1]); });
      s += I.bal(17, 9) + (T >= 3 ? I.bal(12, 13) + I.bal(25, 12) : '');
    } else if (id === 'verdedigen'){
      /* tackledummy's in een rij, een slee om te duwen en tot slot een muur van poppen */
      s += I.gras(0, 0, 36, 22);
      for (var m = 0; m < T; m++){ var x = 6 + m * 6, y = 8 + (m % 2) * 4, a = I.xy(x, y, 0), b2 = I.xy(x, y, 7); s += '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="2.6" ry="1.3" fill="#0B1029" opacity=".45"/><rect x="' + (b2[0] - 2) + '" y="' + b2[1] + '" width="4" height="' + (a[1] - b2[1]) + '" rx="1.8" fill="#EA9836"/><rect x="' + (b2[0] - 2) + '" y="' + (b2[1] + 3) + '" width="4" height="1.6" fill="#14224C"/><circle cx="' + b2[0] + '" cy="' + b2[1] + '" r="2" fill="#F2B566"/>'; }
      if (T >= 4) s += I.blok(24, 15, 33, 18, 2, { voor: '#1B2452' }) + I.blok(30, 15, 33, 16, 5, { voor: '#F26749', zij: '#B8503A', dak: '#F48D74' }, 2);
      for (var k2 = 0; k2 < 3; k2++) s += I.pion(3 + k2 * 4, 19.5);
    } else {
      /* keepen: een doel met net, dan een ballenkanon, matten en een tweede doel */
      s += I.gras(0, 0, 36, 22);
      var g0 = 6, g1 = 6 + 8 + T * 2.4, gh = 4 + T * 0.6;
      if (T >= 2) for (var nx = g0; nx <= g1; nx += 1.6) s += I.lijn([nx, 2, gh], [nx, 5, 0], 'rgba(251,246,241,.35)', 0.4);
      s += I.lijn([g0, 5, 0], [g0, 5, gh], '#FBF6F1', 1.3) + I.lijn([g1, 5, 0], [g1, 5, gh], '#FBF6F1', 1.3) + I.lijn([g0, 5, gh], [g1, 5, gh], '#FBF6F1', 1.3);
      if (T >= 4) s += I.vlak([[g0 + 1, 7, 0.2], [g1 - 1, 7, 0.2], [g1 - 1, 11, 0.2], [g0 + 1, 11, 0.2]], '#83A5F2', ' opacity=".8"');
      var kp = I.xy((g0 + g1) / 2, 6.5, 0); s += '<rect x="' + (kp[0] - 1.8) + '" y="' + (kp[1] - 7) + '" width="3.6" height="6" rx="1.4" fill="#F2D649"/><circle cx="' + kp[0] + '" cy="' + (kp[1] - 8.4) + '" r="1.7" fill="#FBF6F1"/>';
      if (T >= 3) s += I.blok(26, 16, 31, 20, 3, { voor: '#1B2452' }) + I.lijn([28.5, 17, 3], [26, 13, 5], '#A9B4D6', 1.6) + I.bal(20, 12, 2);
      if (T >= 5) s += I.lijn([2, 18, 0], [2, 18, 3], '#FBF6F1', 0.9) + I.lijn([2, 22, 0], [2, 22, 3], '#FBF6F1', 0.9) + I.lijn([2, 18, 3], [2, 22, 3], '#FBF6F1', 0.9);
    }
    if (TOP) [[8, 4], [28, 4]].concat(n >= 12 ? [[18, 16]] : []).forEach(function(lp){
      var c = I.xy(lp[0], lp[1], 15), v = I.xy(lp[0], lp[1], 0);
      s += '<polygon points="' + (c[0] - 2) + ',' + c[1] + ' ' + (c[0] + 2) + ',' + c[1] + ' ' + (v[0] + 9) + ',' + v[1] + ' ' + (v[0] - 9) + ',' + v[1] + '" fill="#F2D649" opacity=".07"/><rect x="' + (c[0] - 3) + '" y="' + (c[1] - 1.5) + '" width="6" height="2.6" rx="1" fill="#FBF6F1"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="5" fill="#FBF6F1" opacity=".14"/>';
    });
    return s + '</svg>';
  }
  /* 2. de prijzenkast als vitrine: bekers, schalen en medailles op planken; vol = een plank erbij */
  function vitrineSvg(items){
    var perPlank = 5, planken = Math.max(2, Math.ceil(items.length / perPlank)), W = 300, H = 28 + planken * 52, s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Prijzenkast met ' + items.length + (items.length === 1 ? ' prijs' : ' prijzen') + '">';
    s += '<rect x="6" y="4" width="' + (W - 12) + '" height="' + (H - 8) + '" rx="10" fill="#0E1430" stroke="#D4A93A" stroke-width="2"/>';
    s += '<rect x="14" y="12" width="' + (W - 28) + '" height="' + (H - 24) + '" rx="6" fill="#151C42"/>';
    s += '<path d="M24 16 L60 16 L34 ' + (H - 16) + ' L20 ' + (H - 16) + 'Z" fill="#FBF6F1" opacity=".05"/>';
    for (var r = 0; r < planken; r++){ var py = 12 + (r + 1) * 52; s += '<rect x="14" y="' + (py - 4) + '" width="' + (W - 28) + '" height="5" fill="#2A3572"/><rect x="14" y="' + (py + 1) + '" width="' + (W - 28) + '" height="2" fill="#0B1029" opacity=".6"/>'; }
    items.forEach(function(it, i){
      var r2 = Math.floor(i / perPlank), k = i % perPlank, cx = 14 + (W - 28) * (k + 0.5) / perPlank, by = 12 + (r2 + 1) * 52 - 4, kl = it.kleur;
      var g = '<g><title>' + esc(it.titel) + '</title>';
      if (it.vorm === 'beker'){
        g += '<rect x="' + (cx - 9) + '" y="' + (by - 6) + '" width="18" height="6" rx="1" fill="#3A2A1E"/><rect x="' + (cx - 2) + '" y="' + (by - 14) + '" width="4" height="8" fill="' + kl + '"/>' +
          '<path d="M' + (cx - 11) + ' ' + (by - 36) + ' h22 c0 12 -5 20 -11 22 c-6 -2 -11 -10 -11 -22z" fill="' + kl + '"/>' +
          '<path d="M' + (cx - 11) + ' ' + (by - 32) + ' c-6 0 -6 8 1 9 M' + (cx + 11) + ' ' + (by - 32) + ' c6 0 6 8 -1 9" fill="none" stroke="' + kl + '" stroke-width="2"/>' +
          '<path d="M' + (cx - 7) + ' ' + (by - 33) + ' c0 6 2 11 4 13" fill="none" stroke="#FBF6F1" stroke-width="1.4" opacity=".5"/>';
      } else if (it.vorm === 'schaal'){
        g += '<rect x="' + (cx - 4) + '" y="' + (by - 8) + '" width="8" height="8" fill="#3A2A1E"/><ellipse cx="' + cx + '" cy="' + (by - 26) + '" rx="15" ry="17" fill="' + kl + '"/><ellipse cx="' + cx + '" cy="' + (by - 26) + '" rx="10" ry="11.5" fill="none" stroke="#FBF6F1" stroke-width="1.2" opacity=".45"/>' +
          '<path d="M' + cx + ' ' + (by - 32) + ' l1.8 3.6 4 .6 -2.9 2.8 .7 4 -3.6 -1.9 -3.6 1.9 .7 -4 -2.9 -2.8 4 -.6z" fill="#FBF6F1" opacity=".8"/>';
      } else {
        g += '<path d="M' + (cx - 5) + ' ' + (by - 40) + ' l5 12 5 -12" fill="none" stroke="#204ECF" stroke-width="4"/><circle cx="' + cx + '" cy="' + (by - 20) + '" r="9" fill="' + kl + '"/><circle cx="' + cx + '" cy="' + (by - 20) + '" r="5.5" fill="none" stroke="#FBF6F1" stroke-width="1" opacity=".5"/><rect x="' + (cx - 8) + '" y="' + (by - 6) + '" width="16" height="6" rx="1" fill="#3A2A1E"/>';
      }
      s += g + '</g>';
    });
    if (!items.length) s += '<text x="' + (W / 2) + '" y="' + (12 + 40) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-size="11" fill="#A9B4D6">Nog leeg</text>';
    return s + '</svg>';
  }
  function scoutSvg(L){
    L = Math.max(1, Math.min(5, L || 1));
    var I = isoSet(73, 56, 2.25), s = '<svg viewBox="0 0 168 124" role="img" aria-label="Je scoutkamer, niveau ' + L + '">';
    s += I.vlak([[0, 0, 0], [34, 0, 0], [34, 24, 0], [0, 24, 0]], '#2A2440');
    s += I.vlak([[0, 0, 0], [0, 24, 0], [0, 24, 22], [0, 0, 22]], '#1B2452') + I.vlak([[0, 0, 0], [34, 0, 0], [34, 0, 22], [0, 0, 22]], '#141B3E');
    for (var v = 4; v < 34; v += 6) s += I.lijn([v, 0, 0], [v, 24, 0], 'rgba(251,246,241,.05)', 0.6);
    /* bureau, stoel en map */
    s += I.blok(10, 8, 26, 15, 6, { voor: '#5A3F2C', zij: '#46301F', dak: '#7A5A3F' }) + I.blok(16, 17, 20, 20, 3.5, { voor: '#14224C' }) + I.blok(16, 19.5, 20, 20, 4, { voor: '#14224C' }, 3.5);
    s += I.vlak([[12, 9, 6.1], [18, 9, 6.1], [18, 13, 6.1], [12, 13, 6.1]], '#F2D649') + I.lijn([13, 10, 6.2], [17, 12, 6.2], '#14224C', 0.5);
    if (L >= 2) s += I.vlak([[20, 9.5, 6.1], [25, 9.5, 6.1], [25, 13, 6.1], [20, 13, 6.1]], '#0B1029') + I.vlak([[20, 9.5, 6.1], [25, 9.5, 6.1], [25, 9.5, 10], [20, 9.5, 10]], '#83A5F2', ' opacity=".9"');
    if (L >= 3){ s += I.vlak([[6, 0, 8], [18, 0, 8], [18, 0, 17], [6, 0, 17]], '#FBF6F1'); s += I.tekst([7.5, 0, 15.5], [1, 0, 0], [0, 0, -1], 'X  O', 3.6, '#F26749'); s += I.lijn([9, 0, 11], [15, 0, 13], '#204ECF', 0.7); }
    if (L >= 4) [[3, 10], [9, 10], [3, 16], [9, 16]].forEach(function(q){ s += I.vlak([[0, q[0], q[1]], [0, q[0] + 5, q[1]], [0, q[0] + 5, q[1] - 4.5], [0, q[0], q[1] - 4.5]], '#204ECF') + I.vlak([[0, q[0] + 0.6, q[1] - 0.6], [0, q[0] + 4.4, q[1] - 0.6], [0, q[0] + 4.4, q[1] - 3.9], [0, q[0] + 0.6, q[1] - 3.9]], '#83A5F2', ' opacity=".7"'); });
    if (L >= 5){ s += I.vlak([[21, 0, 8], [32, 0, 8], [32, 0, 17], [21, 0, 17]], '#14224C') + I.vlak([[22, 0, 11], [25, 0, 10], [26, 0, 14], [23, 0, 15]], '#2A3572') + I.vlak([[27, 0, 9.5], [30, 0, 11], [30, 0, 15], [27.5, 0, 14]], '#2A3572'); [[23.5, 13], [28, 12], [29, 10.5], [24.5, 11]].forEach(function(q){ var c = I.xy(q[0], 0, q[1]); s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="1.3" fill="#F26749"/>'; }); }
    var lamp = I.xy(17, 11, 21); s += '<ellipse cx="' + lamp[0] + '" cy="' + (lamp[1] + 26) + '" rx="24" ry="10" fill="#F2D649" opacity=".07"/>';
    return s + '</svg>';
  }
  /* 5. sterren boven je logo: elke gewonnen beker en elk kampioenschap */
  /* het trainingscomplex, isometrisch zoals het stadion. Elk niveau bouwt erbij:
     1 een veld en een kleedkamercontainer, 2 een tweede veld en een clubgebouw, 3 een krachthal en licht,
     4 een derde veld, een hek en een analysekamer, 5 een tweede verdieping met glas, vlag en lichtmasten.
     Op velden waar getraind wordt, staan spelers; tijdens de bouw staan er een kraan en de omtrek van wat erbij komt. */
  function complexSvg(n, c, bezig, bouwt){
    var t1 = (c && c.k1) || '#F26749', t2 = (c && c.k2) || '#FBF6F1';
    n = Math.max(1, Math.min(6, n || 1)); bezig = bezig || 0;
    function p(x, y, z){ return (136 + (x - y) * 1.36).toFixed(1) + ',' + (66 + (x + y) * 0.68 - (z || 0) * 1.3).toFixed(1); }
    function xy(x, y, z){ return p(x, y, z).split(',').map(Number); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik, extra){ var A = xy(a[0], a[1], a[2]), B = xy(b[0], b[1], b[2]); return '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"' + (extra || '') + '/>'; }
    /* een blok: achterkant valt weg, je ziet de bovenkant, de voorkant (y = y1) en de rechterkant (x = x1) */
    function blok(x0, y0, x1, y1, h, kl){
      kl = kl || {};
      return vlak([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]], kl.voor || '#1B2452') +
        vlak([[x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h]], kl.zij || '#141B3E') +
        vlak([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], kl.dak || '#2A3572');
    }
    /* ramen op de voorkant of de zijkant */
    function ramenVoor(x0, x1, y, z0, z1, aantal, kleur){ var s = '', w = (x1 - x0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x0 + i * w + w * 0.2, y, z0], [x0 + i * w + w * 0.8, y, z0], [x0 + i * w + w * 0.8, y, z1], [x0 + i * w + w * 0.2, y, z1]], kleur || '#83A5F2', ' opacity=".75"'); return s; }
    function ramenZij(y0, y1, x, z0, z1, aantal, kleur){ var s = '', w = (y1 - y0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x, y0 + i * w + w * 0.2, z0], [x, y0 + i * w + w * 0.8, z0], [x, y0 + i * w + w * 0.8, z1], [x, y0 + i * w + w * 0.2, z1]], kleur || '#83A5F2', ' opacity=".6"'); return s; }
    /* een trainingsveld met maaibanen, lijnen, doeltjes en (als er getraind wordt) spelers en pionnen */
    function veld(x0, y0, x1, y1, actief, licht){
      var s = vlak([[x0 - 2, y0 - 2, 0], [x1 + 2, y0 - 2, 0], [x1 + 2, y1 + 2, 0], [x0 - 2, y1 + 2, 0]], '#1A44B8');
      var b = 6, w = (x1 - x0) / b;
      for (var i = 0; i < b; i++) s += vlak([[x0 + i * w, y0, 0], [x0 + i * w + w, y0, 0], [x0 + i * w + w, y1, 0], [x0 + i * w, y1, 0]], i % 2 ? '#1F4CC8' : '#2353D6');
      var wit = 'rgba(238,242,255,.85)', mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hy = (y1 - y0) * 0.2;
      s += lijn([x0, y0, 0], [x1, y0, 0], wit) + lijn([x1, y0, 0], [x1, y1, 0], wit) + lijn([x1, y1, 0], [x0, y1, 0], wit) + lijn([x0, y1, 0], [x0, y0, 0], wit) + lijn([mx, y0, 0], [mx, y1, 0], wit);
      var cirkel = []; for (var a = 0; a <= 20; a++) cirkel.push(p(mx + Math.cos(a / 20 * Math.PI * 2) * 4, my + Math.sin(a / 20 * Math.PI * 2) * 4, 0));
      s += '<polyline points="' + cirkel.join(' ') + '" fill="none" stroke="' + wit + '" stroke-width="1"/>';
      [x0, x1].forEach(function(gx){ s += lijn([gx, my - 3, 0], [gx, my - 3, 3], '#FBF6F1', 1.2) + lijn([gx, my + 3, 0], [gx, my + 3, 3], '#FBF6F1', 1.2) + lijn([gx, my - 3, 3], [gx, my + 3, 3], '#FBF6F1', 1.2); });
      if (licht) [[x0 - 2, y0 - 2], [x1 + 2, y0 - 2], [x1 + 2, y1 + 2], [x0 - 2, y1 + 2]].forEach(function(m){
        s += lijn([m[0], m[1], 0], [m[0], m[1], 22], '#A9B4D6', 1.1);
        var q = xy(m[0], m[1], 23); s += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="6" fill="#FBF6F1" opacity=".14"/><rect x="' + (q[0] - 3.5) + '" y="' + (q[1] - 2) + '" width="7" height="3.5" rx="1" fill="#FBF6F1"/>';
      });
      if (actief){
        /* pionnen in een slalom en spelers in de clubkleur */
        for (var k = 0; k < 5; k++){ var c2 = xy(x0 + (x1 - x0) * (0.18 + k * 0.08), my + (k % 2 ? hy : -hy) * 0.6, 0); s += '<polygon points="' + c2[0] + ',' + (c2[1] - 3) + ' ' + (c2[0] - 1.4) + ',' + c2[1] + ' ' + (c2[0] + 1.4) + ',' + c2[1] + '" fill="#EA9836"/>'; }
        [[0.3, 0.3], [0.42, 0.62], [0.6, 0.4], [0.7, 0.7], [0.8, 0.28], [0.55, 0.8]].forEach(function(q, j){
          var m = xy(x0 + (x1 - x0) * q[0], y0 + (y1 - y0) * q[1], 0);
          s += '<g class="cb-traint" style="animation-delay:' + (j * 0.17).toFixed(2) + 's"><ellipse cx="' + m[0] + '" cy="' + m[1] + '" rx="2.4" ry="1.1" fill="#0B1029" opacity=".45"/><rect x="' + (m[0] - 1.5) + '" y="' + (m[1] - 6) + '" width="3" height="5" rx="1.2" fill="' + (j % 3 ? t1 : t2) + '"/><circle cx="' + m[0] + '" cy="' + (m[1] - 7.4) + '" r="1.6" fill="#FBF6F1"/></g>';
        });
        var bal = xy(mx + 3, my + 2, 0); s += '<circle cx="' + bal[0] + '" cy="' + (bal[1] - 1) + '" r="1.3" fill="#FBF6F1"/>';
      }
      return s;
    }
    function boom(x, y){ var a = xy(x, y, 0), b = xy(x, y, 9); return '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="4" ry="2" fill="#0B1029" opacity=".4"/>' + lijn([x, y, 0], [x, y, 5], '#3A2A1E', 1.4) + '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5" fill="#2A3572"/><circle cx="' + (b[0] - 1.5) + '" cy="' + (b[1] - 1.5) + '" r="2.6" fill="#3B4A92"/>'; }
    function omtrek(x0, y0, x1, y1, h){ var pts = [[x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x1, y0, h], [x0, y0, h], [x0, y1, h]]; return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="rgba(234,152,54,.10)" stroke="#EA9836" stroke-width="1" stroke-dasharray="3 2"/>'; }
    function kraan(x, y){
      var s = lijn([x, y, 0], [x, y, 34], '#EA9836', 2) + lijn([x - 6, y, 34], [x + 22, y, 34], '#EA9836', 1.6) + lijn([x, y, 38], [x + 22, y, 34], '#EA9836', 0.8) + lijn([x, y, 38], [x - 6, y, 34], '#EA9836', 0.8);
      s += lijn([x + 16, y, 34], [x + 16, y, 22], '#A9B4D6', 0.7) + vlak([[x - 6, y - 1, 33], [x - 2, y - 1, 33], [x - 2, y + 1, 31], [x - 6, y + 1, 31]], '#1B2452');
      return s;
    }
    /* wat het volgende niveau erbij bouwt: de plek van de omtrek tijdens de bouw */
    var VOLGENDE = { 2: [0, 44, 30, 62, 12], 3: [36, 42, 52, 70, 15], 4: [60, 40, 108, 72, 2], 5: [0, 44, 30, 62, 22], 6: [34, 42, 56, 74, 22] };
    var s = '<svg viewBox="0 0 320 214" role="img" aria-label="Je trainingscomplex, niveau ' + n + '">';
    /* de grond met paden */
    s += vlak([[-12, -12, 0], [116, -12, 0], [116, 80, 0], [-12, 80, 0]], 'rgba(251,246,241,.05)');
    s += vlak([[52, -10, 0], [58, -10, 0], [58, 78, 0], [52, 78, 0]], 'rgba(251,246,241,.07)') + vlak([[-10, 36, 0], [114, 36, 0], [114, 40, 0], [-10, 40, 0]], 'rgba(251,246,241,.07)');
    /* de velden: achteraan eerst */
    s += veld(0, 0, 48, 32, bezig >= 1, n >= 3);
    if (n >= 2) s += veld(62, 0, 106, 32, bezig >= 2, n >= 3);
    else s += vlak([[62, 0, 0], [106, 0, 0], [106, 32, 0], [62, 32, 0]], 'rgba(251,246,241,.06)');
    /* niveau 4: een hek om het complex (achterkant) */
    if (n >= 4){ var hek = 'rgba(169,180,214,.55)'; for (var hx = -10; hx <= 114; hx += 6) s += lijn([hx, -12, 0], [hx, -12, 5], hek, 0.7); s += lijn([-12, -12, 5], [116, -12, 5], hek, 0.8); for (var hy2 = -12; hy2 <= 78; hy2 += 6) s += lijn([-12, hy2, 0], [-12, hy2, 5], hek, 0.7); s += lijn([-12, -12, 5], [-12, 80, 5], hek, 0.8); }
    if (n >= 4) s += veld(62, 44, 106, 72, bezig >= 3, n >= 5);
    /* het clubgebouw: eerst een container, vanaf 2 een gebouw, op 5 met een glazen verdieping en een vlag */
    if (n === 1) s += blok(2, 46, 18, 56, 7, { voor: t1, zij: '#141B3E', dak: '#2A3572' }) + vlak([[6, 56, 0], [10, 56, 0], [10, 56, 5], [6, 56, 5]], '#0B1029');
    else {
      s += blok(0, 44, 30, 62, 12) + ramenVoor(2, 22, 62, 4, 9, 4) + vlak([[24, 62, 0], [28, 62, 0], [28, 62, 8], [24, 62, 8]], '#0B1029') + ramenZij(46, 60, 30, 4, 9, 3);
      s += vlak([[0, 62, 10.5], [30, 62, 10.5], [30, 62, 12], [0, 62, 12]], t1);
      if (n >= 5){
        s += blok(2, 46, 28, 60, 22, { voor: '#2B3B7E', zij: '#1E2A63', dak: '#E3E8F7' });
        s += ramenVoor(3, 27, 60, 13, 20, 1, '#B9CCF7') + ramenZij(47, 59, 28, 13, 20, 1, '#B9CCF7');
        s += vlak([[2, 60, 20], [28, 60, 20], [28, 60, 22], [2, 60, 22]], t1);
        var vl = xy(4, 48, 22); s += lijn([4, 48, 22], [4, 48, 38], '#A9B4D6', 1) + '<polygon points="' + vl[0] + ',' + (vl[1] - 20) + ' ' + (vl[0] + 12) + ',' + (vl[1] - 17) + ' ' + vl[0] + ',' + (vl[1] - 14) + '" fill="' + t1 + '"/>';
      }
    }
    /* niveau 6: de krachthal maakt plaats voor een overdekte trainingshal met een gebogen dak en een glazen kopgevel.
       Wordt er op vier plekken getraind, dan brandt het licht in de hal. */
    if (n >= 6){
      var aan = bezig >= 4, glas = aan ? '#F2D649' : '#B9CCF7';
      s += blok(34, 42, 56, 74, 13, { voor: '#2B3B7E', zij: '#1E2A63', dak: '#3A4A8E' });
      /* het gebogen dak in een stuk: de linkerhelft licht, de rechterhelft in de schaduw, met een paar spanten en een glazen kopgevel */
      var bg = function(hf, y){ return [34 + 22 * hf, y, 13 + Math.sin(hf * Math.PI) * 8]; }, pad = function(pts){ return pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' '); };
      var links = [], rechts = [], kop = [], hk;
      for (hk = 0; hk <= 6; hk++) links.push(bg(hk / 12, 42)); for (hk = 6; hk >= 0; hk--) links.push(bg(hk / 12, 74));
      for (hk = 6; hk <= 12; hk++) rechts.push(bg(hk / 12, 42)); for (hk = 12; hk >= 6; hk--) rechts.push(bg(hk / 12, 74));
      for (hk = 0; hk <= 12; hk++) kop.push(bg(hk / 12, 74));
      s += '<polygon points="' + pad(links) + '" fill="#E9EDF9"/><polygon points="' + pad(rechts) + '" fill="#C3CDE9"/>';
      [50, 58, 66].forEach(function(sy){ var sp = []; for (var hs = 0; hs <= 12; hs++) sp.push(bg(hs / 12, sy)); s += '<polyline points="' + pad(sp) + '" fill="none" stroke="#9FACD0" stroke-width=".6"/>'; });
      s += lijn(bg(0.5, 42), bg(0.5, 74), '#FBF6F1', 0.9);
      s += '<polygon points="' + pad(kop) + '" fill="' + glas + '" opacity=".9"/>';
      [0.25, 0.5, 0.75].forEach(function(hm){ var q = bg(hm, 74); s += lijn([q[0], 74, 13], q, '#2B3B7E', 0.7); });
      s += '<polyline points="' + pad(kop) + '" fill="none" stroke="' + t1 + '" stroke-width="1.4" stroke-linejoin="round"/>';
      s += ramenVoor(36, 54, 74, 3, 10, 4, glas) + ramenZij(44, 72, 56, 3, 10, 5, glas) + vlak([[34, 74, 11.5], [56, 74, 11.5], [56, 74, 13], [34, 74, 13]], t1);
    }
    /* niveau 3: de krachthal, met een lichte dakrand */
    else if (n >= 3){ s += blok(36, 42, 52, 70, 15, { dak: '#3A4A8E' }) + ramenZij(44, 68, 52, 6, 12, 4) + ramenVoor(38, 50, 70, 6, 12, 2); s += vlak([[36, 70, 13.5], [52, 70, 13.5], [52, 70, 15], [36, 70, 15]], t2, ' opacity=".9"'); }
    /* niveau 4: een analysekamer met een schotel */
    if (n >= 4){ s += blok(-10, 66, 8, 78, 8, { dak: '#2A3572' }) + ramenVoor(-8, 6, 78, 3, 6, 3); var sc = xy(-2, 72, 8); s += '<ellipse cx="' + sc[0] + '" cy="' + (sc[1] - 4) + '" rx="3.5" ry="2" fill="#E3E8F7"/>' + lijn([-2, 72, 8], [-2, 72, 10], '#A9B4D6', 1); }
    /* bomen langs de rand */
    [[112, 2], [112, 22], [-8, 2], [-8, 20], [20, 74]].forEach(function(b){ s += boom(b[0], b[1]); });
    if (bouwt && VOLGENDE[n + 1]){ var v = VOLGENDE[n + 1]; s += omtrek(v[0], v[1], v[2], v[3], v[4]) + kraan(v[2] + 4, v[1] - 2); }
    return s + '</svg>';
  }
  /* de medische staf: niveau 1 alleen een verbanddoos op een bankje, 2 een fysiopraktijk met behandeltafel,
     3 er een clubarts en een ijsbad bij, 4 een medisch centrum met glazen verdieping, kruis op het dak en een ambulance */
  function medischSvg(n, c){
    var t1 = (c && c.k1) || '#F26749';
    n = Math.max(1, Math.min(4, n || 1));
    function p(x, y, z){ return (146 + (x - y) * 1.7).toFixed(1) + ',' + (70 + (x + y) * 0.85 - (z || 0) * 1.6).toFixed(1); }
    function xy(x, y, z){ return p(x, y, z).split(',').map(Number); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik){ var A = xy(a[0], a[1], a[2]), B = xy(b[0], b[1], b[2]); return '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"/>'; }
    function blok(x0, y0, x1, y1, h, kl, z0){
      kl = kl || {}; z0 = z0 || 0;
      return vlak([[x0, y1, z0], [x1, y1, z0], [x1, y1, h], [x0, y1, h]], kl.voor || '#1B2452') +
        vlak([[x1, y0, z0], [x1, y1, z0], [x1, y1, h], [x1, y0, h]], kl.zij || '#141B3E') +
        vlak([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], kl.dak || '#2A3572');
    }
    function ramenVoor(x0, x1, y, z0, z1, aantal, kleur){ var s = '', w = (x1 - x0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x0 + i * w + w * 0.2, y, z0], [x0 + i * w + w * 0.8, y, z0], [x0 + i * w + w * 0.8, y, z1], [x0 + i * w + w * 0.2, y, z1]], kleur || '#83A5F2', ' opacity=".75"'); return s; }
    function ramenZij(y0, y1, x, z0, z1, aantal, kleur){ var s = '', w = (y1 - y0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x, y0 + i * w + w * 0.2, z0], [x, y0 + i * w + w * 0.8, z0], [x, y0 + i * w + w * 0.8, z1], [x, y0 + i * w + w * 0.2, z1]], kleur || '#83A5F2', ' opacity=".6"'); return s; }
    /* een rood kruis op een wit bord tegen de voorgevel (y vast), midden mx, hoogte mz, maat m */
    function kruisVoor(mx, y, mz, m){
      var a = m * 0.32;
      return vlak([[mx - m, y, mz - m], [mx + m, y, mz - m], [mx + m, y, mz + m], [mx - m, y, mz + m]], '#FBF6F1') +
        vlak([[mx - a, y, mz - m * 0.75], [mx + a, y, mz - m * 0.75], [mx + a, y, mz + m * 0.75], [mx - a, y, mz + m * 0.75]], '#F26749') +
        vlak([[mx - m * 0.75, y, mz - a], [mx + m * 0.75, y, mz - a], [mx + m * 0.75, y, mz + a], [mx - m * 0.75, y, mz + a]], '#F26749');
    }
    /* een kruis plat op een dak of op de grond */
    function kruisPlat(mx, my, z, m, kleur){
      var a = m * 0.34;
      return vlak([[mx - a, my - m, z], [mx + a, my - m, z], [mx + a, my + m, z], [mx - a, my + m, z]], kleur) + vlak([[mx - m, my - a, z], [mx + m, my - a, z], [mx + m, my + a, z], [mx - m, my + a, z]], kleur);
    }
    /* een gezichtje-achtig poppetje: lijf in een kleur, rond hoofd */
    function mens(x, y, kleur, z){ var m = xy(x, y, z || 0); return '<ellipse cx="' + m[0] + '" cy="' + m[1] + '" rx="2.6" ry="1.2" fill="#0B1029" opacity=".45"/><rect x="' + (m[0] - 1.7) + '" y="' + (m[1] - 6.5) + '" width="3.4" height="5.5" rx="1.3" fill="' + kleur + '"/><circle cx="' + m[0] + '" cy="' + (m[1] - 8) + '" r="1.8" fill="#FBF6F1"/>'; }
    /* behandeltafel met een speler erop in de clubkleur */
    function tafel(x, y){
      var s = lijn([x, y, 0], [x, y, 4], '#A9B4D6', 0.9) + lijn([x + 10, y, 0], [x + 10, y, 4], '#A9B4D6', 0.9) + lijn([x, y + 4, 0], [x, y + 4, 4], '#A9B4D6', 0.9) + lijn([x + 10, y + 4, 0], [x + 10, y + 4, 4], '#A9B4D6', 0.9);
      s += blok(x - 0.5, y - 0.5, x + 10.5, y + 4.5, 5, { voor: '#E3E8F7', zij: '#B9C3E2', dak: '#FBF6F1' }, 4);
      s += blok(x + 2, y + 0.8, x + 8.5, y + 3.2, 6.6, { voor: t1, zij: t1, dak: t1 }, 5);
      var h = xy(x + 9.4, y + 2, 6.4); s += '<circle cx="' + h[0] + '" cy="' + h[1] + '" r="2" fill="#FBF6F1"/>';
      return s;
    }
    function boom(x, y){ var a = xy(x, y, 0), b = xy(x, y, 9); return '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="4" ry="2" fill="#0B1029" opacity=".4"/>' + lijn([x, y, 0], [x, y, 5], '#3A2A1E', 1.4) + '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5" fill="#2A3572"/><circle cx="' + (b[0] - 1.5) + '" cy="' + (b[1] - 1.5) + '" r="2.6" fill="#3B4A92"/>'; }
    var s = '<svg viewBox="0 0 320 214" role="img" aria-label="Je medische staf, niveau ' + n + '">';
    s += vlak([[-8, -8, 0], [84, -8, 0], [84, 66, 0], [-8, 66, 0]], 'rgba(251,246,241,.05)');
    s += vlak([[-8, 44, 0], [84, 44, 0], [84, 50, 0], [-8, 50, 0]], 'rgba(251,246,241,.07)');
    if (n === 1){
      /* alleen een bankje met een verbanddoos, en de plek waar de staf kan komen */
      s += '<polygon points="' + [p(4, 4, 0), p(44, 4, 0), p(44, 34, 0), p(4, 34, 0)].join(' ') + '" fill="rgba(234,152,54,.08)" stroke="#EA9836" stroke-width="1" stroke-dasharray="3 2"/>';
      s += blok(50, 26, 70, 30, 4, { voor: '#3A2A1E', zij: '#2A1E15', dak: '#5A4130' });
      s += blok(56, 26.5, 63, 29.5, 8, { voor: '#FBF6F1', zij: '#E3E8F7', dak: '#FBF6F1' }, 4) + kruisVoor(59.5, 29.5, 6, 1.4);
      s += boom(78, 4) + boom(-4, 56);
      return s + '</svg>';
    }
    /* de praktijk: vanaf 2 een laag gebouw, op 4 met een glazen verdieping */
    s += blok(0, 0, 40, 26, 13, { dak: '#2A3572' }) + ramenVoor(2, 26, 26, 4, 10, 4) + vlak([[30, 26, 0], [35, 26, 0], [35, 26, 9], [30, 26, 9]], '#0B1029') + ramenZij(2, 24, 40, 4, 10, 3);
    s += vlak([[0, 26, 11.5], [40, 26, 11.5], [40, 26, 13], [0, 26, 13]], t1);
    if (n < 4) s += kruisVoor(32.5, 26, 16.5, 3) + lijn([32.5, 26, 13], [32.5, 26, 13.6], '#A9B4D6', 1);
    /* niveau 3: een vleugel voor de clubarts en een ijsbad */
    if (n >= 3){
      s += blok(44, 0, 64, 18, 10, { dak: '#3A4A8E' }) + ramenVoor(46, 62, 18, 4, 8, 3, '#B9CCF7') + ramenZij(2, 16, 64, 4, 8, 2, '#B9CCF7');
      s += blok(48, 30, 64, 40, 3.5, { voor: '#E3E8F7', zij: '#B9C3E2', dak: '#E3E8F7' }) + vlak([[49.5, 31.5, 3.5], [62.5, 31.5, 3.5], [62.5, 38.5, 3.5], [49.5, 38.5, 3.5]], '#83A5F2');
      [[52, 34], [57, 35.5], [60, 33]].forEach(function(b){ var q = xy(b[0], b[1], 3.6); s += '<rect x="' + (q[0] - 1.2) + '" y="' + (q[1] - 1.2) + '" width="2.4" height="2.4" fill="#FBF6F1" opacity=".85" transform="rotate(20 ' + q[0] + ' ' + q[1] + ')"/>'; });
      s += mens(66, 38, '#FBF6F1');
    }
    if (n >= 4){
      /* glazen verdieping met kruis op het dak en een ambulance */
      s += blok(2, 2, 38, 24, 24, { voor: '#2B3B7E', zij: '#1E2A63', dak: '#E3E8F7' }, 13);
      s += ramenVoor(3, 37, 24, 15, 22, 1, '#B9CCF7') + ramenZij(3, 23, 38, 15, 22, 1, '#B9CCF7');
      s += vlak([[2, 24, 22.5], [38, 24, 22.5], [38, 24, 24], [2, 24, 24]], t1);
      s += kruisPlat(20, 13, 24.05, 6, '#F26749');
      s += kruisVoor(32.5, 26, 7.5, 2.4);
      /* ambulance */
      s += blok(66, 50, 82, 58, 7, { voor: '#FBF6F1', zij: '#E3E8F7', dak: '#FBF6F1' }) + vlak([[66, 58, 3], [82, 58, 3], [82, 58, 4.4], [66, 58, 4.4]], '#F26749') + kruisVoor(72, 58, 5.2, 1.3);
      s += vlak([[78, 50, 7], [82, 50, 7], [82, 58, 7], [78, 58, 7]], '#83A5F2', ' opacity=".8"');
      var zw = xy(70, 54, 7.2); s += '<rect x="' + (zw[0] - 2) + '" y="' + (zw[1] - 2.4) + '" width="4" height="2.2" rx="1" fill="#204ECF"/>';
      [[69, 58], [79, 58]].forEach(function(w){ var q = xy(w[0], w[1], 0.6); s += '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="2" ry="1.4" fill="#0B1029"/>'; });
    }
    /* behandeltafel buiten met de fysio erbij */
    s += tafel(8, 32) + mens(22, 36, '#83A5F2');
    s += boom(78, 4) + boom(-4, 56) + (n < 4 ? boom(76, 56) : '');
    return s + '</svg>';
  }
  /* (v604) de academie: niveau 1 een oefenveldje met pionnen, 2 een gebouwtje met een trainersbord, 3 een fitnesszaal erbij,
     4 een hoog gebouw met een vlag en een tweede veld */
  function academieSvg(n, c){
    var t1 = (c && c.k1) || '#F26749';
    n = Math.max(1, Math.min(4, n || 1));
    function p(x, y, z){ return (146 + (x - y) * 1.7).toFixed(1) + ',' + (70 + (x + y) * 0.85 - (z || 0) * 1.6).toFixed(1); }
    function xy(x, y, z){ return p(x, y, z).split(',').map(Number); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik){ var A = xy(a[0], a[1], a[2]), B = xy(b[0], b[1], b[2]); return '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"/>'; }
    function blok(x0, y0, x1, y1, h, kl, z0){
      kl = kl || {}; z0 = z0 || 0;
      return vlak([[x0, y1, z0], [x1, y1, z0], [x1, y1, h], [x0, y1, h]], kl.voor || '#1B2452') +
        vlak([[x1, y0, z0], [x1, y1, z0], [x1, y1, h], [x1, y0, h]], kl.zij || '#141B3E') +
        vlak([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], kl.dak || '#2A3572');
    }
    function ramenVoor(x0, x1, y, z0, z1, aantal, kleur){ var s = '', w = (x1 - x0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x0 + i * w + w * 0.2, y, z0], [x0 + i * w + w * 0.8, y, z0], [x0 + i * w + w * 0.8, y, z1], [x0 + i * w + w * 0.2, y, z1]], kleur || '#83A5F2', ' opacity=".75"'); return s; }
    function ramenZij(y0, y1, x, z0, z1, aantal, kleur){ var s = '', w = (y1 - y0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x, y0 + i * w + w * 0.2, z0], [x, y0 + i * w + w * 0.8, z0], [x, y0 + i * w + w * 0.8, z1], [x, y0 + i * w + w * 0.2, z1]], kleur || '#83A5F2', ' opacity=".6"'); return s; }
    function boom(x, y){ var a = xy(x, y, 0), b = xy(x, y, 9); return '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="4" ry="2" fill="#0B1029" opacity=".4"/>' + lijn([x, y, 0], [x, y, 5], '#3A2A1E', 1.4) + '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5" fill="#2A3572"/><circle cx="' + (b[0] - 1.5) + '" cy="' + (b[1] - 1.5) + '" r="2.6" fill="#3B4A92"/>'; }
    function pion(x, y){ var a = xy(x, y, 0), b = xy(x, y, 3.4); return '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="2.4" ry="1.1" fill="#0B1029" opacity=".4"/><polygon points="' + (a[0] - 2) + ',' + a[1] + ' ' + (a[0] + 2) + ',' + a[1] + ' ' + b[0] + ',' + b[1] + '" fill="#EA9836"/>'; }
    function bal(x, y){ var a = xy(x, y, 0.8); return '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="2" fill="#FBF6F1" stroke="#14224C" stroke-width=".6"/>'; }
    function veld(x0, y0, x1, y1){
      var s = vlak([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], '#2353D6') + vlak([[x0, y0, 0], [(x0 + x1) / 2, y0, 0], [(x0 + x1) / 2, y1, 0], [x0, y1, 0]], '#1E4BC9');
      s += '<polygon points="' + [p(x0, y0, 0), p(x1, y0, 0), p(x1, y1, 0), p(x0, y1, 0)].join(' ') + '" fill="none" stroke="#FBF6F1" stroke-opacity=".6" stroke-width="1"/>';
      s += lijn([(x0 + x1) / 2, y0, 0], [(x0 + x1) / 2, y1, 0], 'rgba(251,246,241,.6)', 1);
      /* een doeltje aan de korte kant */
      var my = (y0 + y1) / 2;
      s += lijn([x1, my - 4, 0], [x1, my - 4, 5], '#FBF6F1', 1.2) + lijn([x1, my + 4, 0], [x1, my + 4, 5], '#FBF6F1', 1.2) + lijn([x1, my - 4, 5], [x1, my + 4, 5], '#FBF6F1', 1.2);
      return s;
    }
    var s = '<svg viewBox="0 0 320 214" role="img" aria-label="Je academie, niveau ' + n + '">';
    s += vlak([[-8, -8, 0], [84, -8, 0], [84, 66, 0], [-8, 66, 0]], 'rgba(251,246,241,.05)');
    s += veld(2, 34, 50, 62);
    s += pion(10, 40) + pion(18, 46) + pion(26, 40) + pion(34, 46) + bal(14, 54) + bal(38, 56);
    if (n === 1){
      s += '<polygon points="' + [p(4, 2, 0), p(44, 2, 0), p(44, 26, 0), p(4, 26, 0)].join(' ') + '" fill="rgba(234,152,54,.08)" stroke="#EA9836" stroke-width="1" stroke-dasharray="3 2"/>';
      s += boom(78, 4) + boom(70, 56);
      return s + '</svg>';
    }
    /* het academiegebouw met een band in de clubkleur en een trainersbord */
    s += blok(2, 0, 40, 24, n >= 4 ? 13 : 12, { dak: '#2A3572' }) + ramenVoor(4, 28, 24, 4, 9, 4) + vlak([[31, 24, 0], [36, 24, 0], [36, 24, 8.5], [31, 24, 8.5]], '#0B1029') + ramenZij(2, 22, 40, 4, 9, 3);
    s += vlak([[2, 24, 10.5], [40, 24, 10.5], [40, 24, 12], [2, 24, 12]], t1);
    s += lijn([56, 30, 0], [56, 30, 9], '#A9B4D6', 1) + lijn([64, 30, 0], [64, 30, 9], '#A9B4D6', 1) + vlak([[54, 30, 4], [66, 30, 4], [66, 30, 11], [54, 30, 11]], '#FBF6F1') + lijn([56, 30, 6], [60, 30, 9], '#204ECF', 1) + lijn([60, 30, 9], [64, 30, 6.5], '#F26749', 1);
    if (n >= 3){
      /* de fitnesszaal: een vleugel met grote ramen en gewichten buiten */
      s += blok(44, 0, 70, 18, 10, { dak: '#3A4A8E' }) + ramenVoor(46, 68, 18, 2.5, 8, 3, '#B9CCF7') + ramenZij(2, 16, 70, 2.5, 8, 2, '#B9CCF7');
      s += lijn([72, 38, 1.5], [80, 38, 1.5], '#A9B4D6', 1.4) + blok(71, 36.5, 73, 39.5, 3, { voor: '#14224C', zij: '#0B1029', dak: '#2A3572' }) + blok(79, 36.5, 81, 39.5, 3, { voor: '#14224C', zij: '#0B1029', dak: '#2A3572' });
    }
    if (n >= 4){
      /* een glazen verdieping, een vlag in de clubkleur en een tweede veld */
      s += blok(4, 2, 38, 22, 23, { voor: '#2B3B7E', zij: '#1E2A63', dak: '#E3E8F7' }, 13) + ramenVoor(5, 37, 22, 15, 21, 1, '#B9CCF7') + ramenZij(3, 21, 38, 15, 21, 1, '#B9CCF7');
      s += vlak([[4, 22, 21.5], [38, 22, 21.5], [38, 22, 23], [4, 22, 23]], t1);
      s += lijn([21, 12, 23], [21, 12, 34], '#FBF6F1', 1.2) + vlak([[21, 12, 34], [29, 12, 32], [21, 12, 30]], t1);
      s += veld(56, 44, 82, 62);
    }
    s += boom(78, 4) + (n < 4 ? boom(70, 56) : '') + boom(-4, 20);
    return s + '</svg>';
  }
  return { stadionSvg: stadionSvg, isoSet: isoSet, stationSvg: stationSvg, vitrineSvg: vitrineSvg, scoutSvg: scoutSvg, complexSvg: complexSvg, medischSvg: medischSvg, academieSvg: academieSvg };
})();
