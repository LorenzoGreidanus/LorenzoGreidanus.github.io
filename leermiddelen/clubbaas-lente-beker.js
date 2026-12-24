/* CLUBBAAS: de Lentebeker in 3D, voor de intro (clubbaas-lente-intro.js) en de huldiging (clubbaas-lente-huldiging.js): een kelk van zes bloemblaadjes op een steel met bladeren, met twee bloesemtakken als oren.
     CBLENTEBEKER.vorm(soort)          de punten van de beker, soort 'goud', 'zilver' of 'brons' (blijft bewaard)
     CBLENTEBEKER.tekenaar(gl)         { teken(m, oog, o), weg() } in een WebGL-beeld dat er al is (de intro, de huldiging)
     (de beker als plaatje: CBLENTE.foto(soort) in clubbaas-lente.js)
   Maten: y omhoog, van 0 tot 4,8 hoog en 4,8 breed. */
window.CBLENTEBEKER = (function(){
  'use strict';
  var PI = Math.PI, TAU = 2 * PI;
  function lerp(a, b, f){ return a + (b - a) * f; }
  function klem(x, a, b){ return x < a ? a : x > b ? b : x; }
  function zacht(a, b, x){ x = klem((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function min(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function plus(a, b, f){ f = f == null ? 1 : f; return [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f]; }
  function kruis(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function eenh(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function hex(h){ var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function meng(a, b, f){ return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  /* een vloeiende lijn door punten, f van 0 tot 1 */
  function lijn(p, f){ var n = p.length - 1, x = klem(f, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)]; return b.map(function(_, k){ return 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); }); }

  /* stoffen: het vierde getal van de kleur. 1 metaal, 0.5 email, 0.25 marmer, 0 de band met de naam */
  var STOF = {
    goud:   { metaal: [1, .765, .36], blad: [.98, .55, .36], email: hex('#FCDED6'), emailD: hex('#F26749'), bl: [hex('#FFF1EC'), hex('#FCDED6'), hex('#F26749')], hart: [1, .8, .4] },
    zilver: { metaal: [.87, .9, .97], blad: [.5, .64, .97], email: hex('#A9C0F5'), emailD: hex('#204ECF'), bl: [hex('#FBF6F1'), hex('#E4EBFD'), hex('#83A5F2')], hart: [.95, .96, 1] },
    /* de derde plek in de prijzenkast (clubbaas-bekers.js) */
    brons:  { metaal: [.72, .44, .26], blad: [.66, .36, .22], email: hex('#FCDED6'), emailD: hex('#B4532F'), bl: [hex('#FFF1EC'), hex('#F6CDBD'), hex('#C9643C')], hart: [.9, .62, .4] }
  };
  var bewaard = {};
  /* grof: half zoveel vakjes rondom, voor als de beker klein in beeld staat (de intro en de huldiging) */
  function vorm(soort, grof){
    var sleutel = soort + (grof ? '-grof' : ''); if (bewaard[sleutel]) return bewaard[sleutel];
    if (soort === 'podium' || soort === 'plank') return podium(soort);
    var S = STOF[soort] || STOF.goud, uit = { pos: [], nor: [], kl: [], ao: [], ix: [] }, nv = 0;
    /* een rooster van nu bij nw vakken. f(u, w) geeft de plek, k(u, w) de kleur met stof, ao(u, w) hoe open het ligt.
       o.rond: u = 0 en u = 1 zijn dezelfde plek; o.om: draai de voorkant om. De normalen volgen uit de vlakken zelf, ook over de naad en op een pool */
    function rooster(nu, nw, f, k, ao, o){
      if (grof && nu >= 28) nu /= 2; o = o || {}; var i, j, P = [], N = [], b = nu + 1, i0 = nv;
      for (j = 0; j <= nw; j++) for (i = 0; i <= nu; i++){ P.push(o.rond && i === nu ? P[j * b] : f(i / nu, j / nw)); N.push([0, 0, 0]); }
      for (j = 0; j < nw; j++) for (i = 0; i < nu; i++){
        var A = j * b + i, B = A + 1, D = A + b, C = D + 1, n = kruis(min(P[C], P[A]), min(P[D], P[B])); if (o.om) n = [-n[0], -n[1], -n[2]];
        [A, B, C, D].forEach(function(q){ N[q][0] += n[0]; N[q][1] += n[1]; N[q][2] += n[2]; }); uit.ix.push(i0 + A, i0 + B, i0 + C, i0 + A, i0 + C, i0 + D);
      }
      for (j = 0; j <= nw; j++){
        if (o.rond){ var a = N[j * b], z = N[j * b + nu], s = plus(a, z); N[j * b] = s; N[j * b + nu] = s; }
        var p0 = P[j * b], pool = true; for (i = 1; i < nu && pool; i++) if (Math.hypot(P[j * b + i][0] - p0[0], P[j * b + i][1] - p0[1], P[j * b + i][2] - p0[2]) > 1e-5) pool = false;
        if (pool){ var t = [0, 0, 0]; for (i = 0; i < nu; i++) t = plus(t, N[j * b + i]); for (i = 0; i <= nu; i++) N[j * b + i] = t; }
      }
      for (j = 0; j <= nw; j++) for (i = 0; i <= nu; i++){ var q = P[j * b + i], m = eenh(N[j * b + i]), c = k(i / nu, j / nw), g = ao ? ao(i / nu, j / nw) : 1; uit.pos.push(q[0], q[1], q[2]); uit.nor.push(m[0], m[1], m[2]); uit.kl.push(c[0], c[1], c[2], c[3]); uit.ao.push(g); nv++; }
    }
    function vast(k, s){ var c = [k[0], k[1], k[2], s]; return function(){ return c; }; }
    var METAAL = vast(S.metaal, 1), BLAD = vast(S.blad, 1);

    /* ---- de kelk ---- */
    var NB = 6, Y0 = 1.95, YD = 4.02, YT = 4.62, DIK = .07;
    /* waar in zijn blaadje een hoek ligt: 0 in het midden, -1 en 1 op de rand. Het voorste blaadje kijkt naar z */
    function plekB(h){ var x = (h - PI / 2) / (TAU / NB); x -= Math.round(x); return x * 2; }
    var RAND = [.2, .47, .78, .985, 1.1, 1.15, 1.14, 1.1, 1.07, 1.09, 1.17].map(function(x){ return [x]; });
    function kelk(h, v){
      var u = plekB(h), a = Math.min(1, Math.abs(u)), top = YD + (YT - YD) * Math.pow(1 - Math.pow(a, 1.9), .72) + .1 * Math.exp(-a * 6), g = zacht(.04, .5, v);
      var r = lijn(RAND, v)[0], bol = (1 - a * a), kr = zacht(.8, 1, v);
      r *= 1 + g * (.05 * bol - .075 * Math.pow(a, 5));
      r += kr * .05 * bol;
      return [r, Y0 + (top - Y0) * v];
    }
    function opKelk(h, v, uitst){ var q = kelk(h, v); return [Math.cos(h) * (q[0] + (uitst || 0)), q[1], Math.sin(h) * (q[0] + (uitst || 0))]; }
    /* buitenkant, een ronde rand en de binnenkant zijn een doorlopend vlak: nergens een gat */
    var nB = 50, nR = 6, nI = 26, nT = nB + nR + nI;
    rooster(NB * 44, nT, function(a, w){
      var h = a * TAU, j = Math.round(w * nT), q, r, y;
      if (j <= nB){ q = kelk(h, j / nB); r = q[0]; y = q[1]; }
      else if (j <= nB + nR){ var f = (j - nB) / nR * PI; q = kelk(h, 1); r = q[0] - DIK / 2 + Math.cos(f) * DIK / 2; y = q[1] + Math.sin(f) * DIK * .42; }
      else { var g = (j - nB - nR) / nI; q = kelk(h, 1 - g * .9); r = q[0] - DIK - .015 * g; y = q[1] + (g === 1 ? 0 : 0); if (g > .92) r *= (1 - g) / .08 * .999; r = Math.max(r, 0); }
      return [Math.cos(h) * r, y, Math.sin(h) * r];
    }, function(a, w){
      var j = Math.round(w * nT); if (j <= nB + nR + 2) return [S.metaal[0], S.metaal[1], S.metaal[2], 1];
      var k = meng(S.email, S.emailD, zacht(.1, .95, (j - nB - nR) / nI)); return [k[0], k[1], k[2], .5];
    }, function(a, w){ var j = Math.round(w * nT); if (j <= nB) return .62 + .38 * zacht(0, .22, j / nB) - .22 * Math.pow(Math.min(1, Math.abs(plekB(a * TAU))), 14); if (j <= nB + nR) return 1; return lerp(.92, .3, (j - nB - nR) / nI); }, { rond: true, om: true });

    /* ---- zes kelkbladen die om de kelk liggen: hun rand verdwijnt in de kelk ---- */
    for (var kb = 0; kb < NB; kb++) (function(mid){
      rooster(22, 44, function(a, w){
        var x = a * 2 - 1, br = .47 * lerp(.62, 1, zacht(0, .36, w)) * Math.pow(Math.max(0, 1 - Math.pow(w, 1.9)), 1.22), h = mid + x * br, v = .012 + w * .62;
        var dk = (.05 * Math.pow(Math.max(0, 1 - x * x), .5) + .016 * Math.exp(-x * x / .03)) * (1 - .4 * zacht(.6, 1, w)) - .012;
        return opKelk(h, v, dk);
      }, BLAD, function(a, w){ return .6 + .4 * zacht(0, .3, w); }, { om: true });
    })(kb * TAU / NB);

    /* ---- voet, steel en knoop: een doorlopend vlak ---- */
    var DOOR = [[1.03, .6, .6], [1.08, .63, 1], [1.075, .68, 1], [1.02, .73, 1], [.86, .8, .9], [.66, .88, .8], [.47, .97, .7], [.32, 1.07, .6], [.225, 1.18, .6], [.2, 1.27, .5], [.24, 1.33, .4], [.345, 1.4, .9], [.4, 1.49, 1], [.37, 1.59, 1], [.27, 1.67, .7], [.19, 1.74, .4], [.175, 1.82, .5], [.19, 1.9, .4], [.225, 1.98, .2]];
    rooster(NB * 28, 74, function(a, w){
      var q = lijn(DOOR, w), h = a * TAU, dr = zacht(1.0, 1.9, q[1]) * TAU / NB, u = plekB(h + dr), r = q[0] * (1 + .085 * q[2] * (.62 - u * u)); return [Math.cos(h) * r, q[1], Math.sin(h) * r];
    }, METAAL, function(a, w){ var y = lijn(DOOR, w)[1]; return .55 + .45 * zacht(.62, .72, y) - .3 * zacht(1.75, 1.98, y); }, { rond: true, om: true });
    /* een kraag over de naad tussen steel en kelk */
    ring([0, 1.965, 0], .225, .052, METAAL);
    function ring(m, R, r, k){ rooster(72, 12, function(a, w){ var h = a * TAU, g = w * TAU; return [m[0] + Math.cos(h) * (R + Math.cos(g) * r), m[1] + Math.sin(g) * r, m[2] + Math.sin(h) * (R + Math.cos(g) * r)]; }, k, function(){ return .8; }, { rond: true, om: true }); }

    /* ---- de sokkel van nachtblauw marmer met een band ---- */
    function draai(pr, k, n, aof){ var np = pr.length - 1; rooster(n || 96, np, function(a, w){ var q = pr[Math.round(w * np)], h = a * TAU; return [Math.cos(h) * q[0], q[1], Math.sin(h) * q[0]]; }, k, aof, { rond: true, om: true }); }
    function bocht(cx, cy, r, h0, h1, n){ var u = []; for (var i = 0; i <= n; i++){ var h = lerp(h0, h1, i / n); u.push([cx + Math.cos(h) * r, cy + Math.sin(h) * r]); } return u; }
    var MARM = vast(hex('#14224C'), .25), SR = 1.3;
    draai([[0, 0], [SR - .06, 0]].concat(bocht(SR - .06, .06, .06, -PI / 2, 0, 5), [[SR, .1], [SR, .5]], bocht(SR - .08, .53, .08, 0, PI / 2, 6), [[SR - .12, .61], [SR - .2, .61], [.6, .61], [0, .61]]), MARM, 96);
    draai([[SR - .02, .15]].concat(bocht(SR + .008, .165, .012, -PI / 2, 0, 3), bocht(SR + .008, .455, .012, 0, PI / 2, 3), [[SR - .02, .467]]), vast(S.metaal, 0), 96);

    /* ---- de bloesemtakken ---- */
    /* vast: schuift de rand van het begin (0) en het eind (1) naar het vlak waar de buis uit groeit */
    function buis(pad, straal, k, n, m, dicht, vast){
      /* het assenkruis schuift mee langs de tak, zodat hij niet knikt */
      var i, pn = [], ts = [], ns = []; for (i = 0; i <= m; i++) pn.push(pad(i / m)); for (i = 0; i <= m; i++) ts.push(eenh(min(pn[Math.min(m, i + 1)], pn[Math.max(0, i - 1)])));
      var nn = eenh(kruis(ts[0], Math.abs(ts[0][1]) > .8 ? [1, 0, 0] : [0, 1, 0])); for (i = 0; i <= m; i++){ var d = nn[0] * ts[i][0] + nn[1] * ts[i][1] + nn[2] * ts[i][2]; nn = eenh(plus(nn, ts[i], -d)); ns.push(nn); }
      var kap = dicht ? 5 : 0, tot = m + kap;
      rooster(n, tot, function(a, w){ var j = Math.round(w * tot), q = Math.min(j, m), h = a * TAU, r = straal(q / m), c = pn[q], b = kruis(ts[q], ns[q]); if (j > m){ var f = (j - m) / kap * PI / 2; c = plus(c, ts[q], Math.sin(f) * r); r = Math.cos(f) * r; if (j === tot) r = 0; } var uitk = plus(plus(c, ns[q], Math.cos(h) * r), b, Math.sin(h) * r); return vast && (j === 0 || j === tot) ? vast(uitk) : uitk; }, k, null, { rond: true });
    }
    function bolletje(c, r, k, nU, ax){ ax = ax || [0, 1, 0]; var s = eenh(kruis(ax, Math.abs(ax[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = kruis(ax, s); rooster(nU || 14, 9, function(a, w){ var h = a * TAU, f = w * PI, z = Math.sin(f) * r; return plus(plus(plus(c, ax, Math.cos(f) * r), s, Math.cos(h) * z), t, Math.sin(h) * z); }, k, null, { rond: true, om: true }); }
    /* een bloesem met vijf blaadjes op plek c, open naar n; draai: hoe hij gedraaid zit. Een kelkje verbindt hem met de tak */
    function bloesem(c, n, R, dr, voet){
      var s = eenh(kruis(n, Math.abs(n[1]) > .8 ? [1, 0, 0] : [0, 1, 0])), t = kruis(n, s), nr = 9, tot = nr * 2 + 2;
      function op(x, y, z){ return plus(plus(plus(c, s, x), t, y), n, z); }
      function hoog(p, l){ return R * (.05 + .42 * p * p * (.55 + .45 * l) - .1 * (1 - l) * p); }
      rooster(60, tot, function(a, w){
        var j = Math.round(w * tot), h = a * TAU, l = Math.pow(Math.abs(Math.cos(2.5 * h)), .5), rr = R * (.44 + .56 * l) * (1 - .07 * Math.exp(-Math.pow((1 - Math.abs(Math.cos(2.5 * h))) / .012, 2))), p, z, dik = R * .05;
        if (j <= nr){ p = j / nr; z = hoog(p, l) + dik * .5; } else if (j >= nr + 2){ p = (tot - j) / nr; z = hoog(p, l) - dik * (1 + .6 * (1 - p)); } else { p = 1.022; z = hoog(1, l) - dik * .2; }
        return op(Math.cos(h + dr) * rr * p, Math.sin(h + dr) * rr * p, z);
      }, function(a, w){ var j = Math.round(w * tot), p = j <= nr ? j / nr : j >= nr + 2 ? (tot - j) / nr : 1, k = p < .45 ? meng(S.bl[2], S.bl[1], zacht(.12, .45, p)) : meng(S.bl[1], S.bl[0], zacht(.45, 1, p)); return [k[0], k[1], k[2], .5]; }, function(a, w){ var j = Math.round(w * tot); return j <= nr ? .72 + .28 * j / nr : .7; }, { rond: true });
      bolletje(op(0, 0, R * .1), R * .15, vast(S.hart, 1), 16, n);
      for (var i = 0; i < 5; i++){ var h = i / 5 * TAU + dr + TAU / 10; buis(function(f){ return op(Math.cos(h) * R * lerp(.08, .33, f), Math.sin(h) * R * lerp(.08, .33, f), R * lerp(.12, .3, Math.sqrt(f))); }, function(){ return R * .018; }, vast(S.hart, 1), 6, 6); bolletje(op(Math.cos(h) * R * .33, Math.sin(h) * R * .33, R * .3), R * .045, vast(S.hart, 1), 8, n); }
      buis(function(f){ return plus(c, n, lerp(-voet, R * .03, f)); }, function(f){ return lerp(R * .13, R * .3, f * f); }, BLAD, 14, 5);
    }
    function blad(c, richt, n, L, B){ /* een blad met een nerf en een punt, dicht aan alle kanten */
      richt = eenh(richt); n = eenh(plus(n, richt, -(n[0] * richt[0] + n[1] * richt[1] + n[2] * richt[2]))); var s = kruis(richt, n);
      rooster(28, 18, function(a, w){
        var h = a * TAU, x = Math.cos(h), b = B * Math.pow(Math.sin(PI * Math.pow(klem(w, 0, 1), .72)), .85) + .012 * (1 - w), up = L * .22 * Math.sin(w * PI * .8), dz = Math.sin(h) * .016 * (1 - .6 * w) + Math.abs(x) * b * .32 - .012 * Math.exp(-x * x / .03) * (Math.sin(h) > 0 ? 1 : 0); if (w > .999){ b = 0; dz = 0; }
        return plus(plus(plus(c, richt, w * L), s, x * b), n, dz + up);
      }, BLAD, null, { rond: true });
    }
    [0, PI].forEach(function(hk, zij){
      var c = Math.cos(hk), s = Math.sin(hk); function W(p){ return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; }
      function vind(y){ var a = 0, b = 1, i; for (i = 0; i < 30; i++){ var m = (a + b) / 2; if (kelk(0, m)[1] < y) a = m; else b = m; } return kelk(0, (a + b) / 2)[0]; }
      var y1 = 2.62, y2 = 3.7, x1 = vind(y1) - .01, x2 = vind(y2) + .012;
      var TAK = [[x1, y1, 0], [1.4, 2.56, .03], [1.74, 2.76, -.02], [1.92, 3.12, .03], [1.9, 3.5, -.02], [1.68, 3.8, .02], [1.38, 3.83, 0], [x2, y2, 0]];
      var pad = function(f){ return W(lijn(TAK, f)); }, dikte = function(f){ return lerp(.088, .05, f) * (1 + .16 * Math.exp(-Math.pow((f - .3) / .035, 2)) + .16 * Math.exp(-Math.pow((f - .56) / .035, 2)) + .14 * Math.exp(-Math.pow((f - .8) / .035, 2))) * (1 + .75 * Math.exp(-f * 26) + .95 * Math.exp((f - 1) * 34)); };
      /* beide uiteinden lopen de kelk in: de rand ligt net onder het vlak van de kelk, dus je ziet nergens een afgesneden eind */
      function inKelk(p){ var h = Math.atan2(p[2], p[0]), a = 0, b = 1, i, m; for (i = 0; i < 26; i++){ m = (a + b) / 2; if (kelk(h, m)[1] < p[1]) a = m; else b = m; } var r = kelk(h, (a + b) / 2)[0] - .035; return [Math.cos(h) * r, p[1], Math.sin(h) * r]; }
      buis(pad, dikte, METAAL, 24, 110, false, inKelk);
      /* onderaan een kelkje van blad om de tak, met een ronde rand: daar groeit hij uit de kelk */
      buis(function(f){ return pad(lerp(0, .05, f)); }, function(f){ return lerp(.2, .1, zacht(0, 1, f)) + .022 * Math.exp(-Math.pow((f - .86) / .12, 2)); }, BLAD, 24, 16, true, function(p){ return Math.hypot(p[0], p[2]) < Math.hypot(pad(.02)[0], pad(.02)[2]) ? inKelk(p) : p; });
      /* een zijtakje dat boven de kelk uitkomt, met een knop */
      var T0 = lijn(TAK, .6), ZT = [T0, [2.02, 3.86, .05], [2.06, 4.12, .02], [2.0, 4.38, .06]]; buis(function(f){ return W(lijn(ZT, f)); }, function(f){ return lerp(.045, .026, f); }, METAAL, 12, 24);
      /* de knop: dichte blaadjes in een kelkje */
      (function(){ var e = lijn(ZT, 1), d = eenh(min(e, lijn(ZT, .92))), ax = W(d), q = W(e), s1 = eenh(kruis(ax, [0, 0, 1])), t1 = kruis(ax, s1);
        rooster(30, 16, function(a, w){ var h = a * TAU, f = w, r = .105 * Math.pow(Math.sin(PI * Math.pow(f, .75)), .8) * (1 + .07 * Math.cos(h * 5 + f * 3)); if (w > .999 || w < .001) r = 0; return plus(plus(plus(q, ax, -.03 + f * .33), s1, Math.cos(h) * r), t1, Math.sin(h) * r); }, function(a, w){ var k = meng(S.bl[2], S.bl[0], zacht(.3, .95, w)); return [k[0], k[1], k[2], .5]; }, null, { rond: true, om: false });
        buis(function(f){ return plus(q, ax, lerp(-.05, .1, f)); }, function(f){ return lerp(.03, .112, Math.sqrt(f)); }, BLAD, 14, 8); })();
      /* bloesems en bladeren, om en om naar voren en naar achteren */
      [[.31, [.55, -.35, .8], .3, .3], [.56, [.75, .1, -.66], .27, .9], [.58, [.35, .1, .93], .33, .2], [.8, [.1, .75, .66], .25, .5], [.33, [.4, -.5, -.77], .25, .1], [.83, [.05, .6, -.8], .23, .7]].forEach(function(q){ var f = q[0], ct = lijn(TAK, f), n = eenh(q[1]), v = dikte(f); bloesem(W(plus(ct, n, v + q[2] * .16)), W(n), q[2], q[3] * 2 + zij, v + q[2] * .16); });
      [[.17, [.5, -.8, .25], [.6, .3, .7], .42, .11], [.45, [.95, .15, .1], [.1, .7, .7], .46, .12], [.7, [.45, .85, -.2], [.7, -.1, .7], .4, .1]].forEach(function(q){ var ct = lijn(TAK, q[0]); blad(W(ct), W(q[1]), W(q[2]), q[3], q[4]); });
    });
    return (bewaard[sleutel] = { pos: new Float32Array(uit.pos), nor: new Float32Array(uit.nor), kl: new Uint8Array(uit.kl.map(function(x){ return Math.round(klem(x, 0, 1) * 255); })), ao: new Float32Array(uit.ao), ix: new Uint32Array(uit.ix), n: uit.ix.length });
  }

  /* het erepodium van de huldiging: ronde trommels van nachtblauw marmer met een gouden rand, uit een doorlopend profiel gedraaid.
     'podium' is een trommel van straal 1 en hoogte 1 (de rand schaalt niet mee), PODIUM zegt hoe groot en waar */
  function podium(soort){
    var uit = { pos: [], nor: [], kl: [], ao: [], ix: [] }, nv = 0, n = 96, INKT = hex('#14224C'), GOUD = STOF.goud.metaal, ZIL = [.74, .87, 1], ROOM = hex('#FBF6F1'), KOR = hex('#F26749');
    /* pr: [straal, hoogte, normaal naar buiten, normaal omhoog, kleur, stof] */
    function draai(x, z, pr){ var i, j, i0 = nv, b = n + 1; pr.forEach(function(q){ for (i = 0; i <= n; i++){ var h = i / n * TAU, c = Math.cos(h), s = Math.sin(h), m = Math.hypot(q[2], q[3]) || 1; uit.pos.push(x + c * q[0], q[1], z + s * q[0]); uit.nor.push(c * q[2] / m, q[3] / m, s * q[2] / m); uit.kl.push(q[4][0], q[4][1], q[4][2], q[5]); uit.ao.push(q[6] == null ? 1 : q[6]); nv++; } }); for (j = 0; j < pr.length - 1; j++) for (i = 0; i < n; i++){ var A = i0 + j * b + i; uit.ix.push(A, A + 1, A + b + 1, A, A + b + 1, A + b); } }
    function trommel(x, z, R, y0, y1, M, zijde){ var r = .09, p = [], i, h; zijde = zijde || INKT;
      p.push([R + .05, y0, 1, 0, zijde, .25, .5], [R + .05, y0 + .16, 1, 0, zijde, .25, .7]); for (i = 0; i <= 4; i++){ h = i / 4 * PI / 2; p.push([R + Math.cos(h) * .05, y0 + .16 + Math.sin(h) * .05, Math.cos(h), Math.sin(h), zijde, .25, .7]); }
      p.push([R, y0 + .212, 1, 0, zijde, .25, .6], [R, y1 - .44, 1, 0, zijde, .25, 1]); /* de metalen band steekt iets uit, met een eigen bovenkant en onderkant */
      p.push([R, y1 - .44, 0, -1, M, 1, .6], [R + .05, y1 - .44, 0, -1, M, 1, .8]); for (i = 0; i <= 3; i++){ h = -PI / 2 + i / 3 * PI / 2; p.push([R + .05 + Math.cos(h) * .03, y1 - .41 + Math.sin(h) * .03, Math.cos(h), Math.sin(h), M, 1]); }
      for (i = 0; i <= 6; i++){ h = i / 6 * PI / 2; p.push([R + .08 - r + Math.cos(h) * r, y1 - r + Math.sin(h) * r, Math.cos(h), Math.sin(h), M, 1]); } p.push([R - .16, y1, 0, 1, M, 1], [R - .16, y1, 0, 1, ROOM, .5], [0, y1, 0, 1, ROOM, .5]); draai(x, z, p); }
    var P = PODIUM; trommel(0, 0, P.vloer.r, 0, P.vloer.h, GOUD, KOR); trommel(P.zilver.x, P.zilver.z, P.zilver.r + 1.1, 0, P.vloer.h, ZIL, hex('#204ECF'));
    trommel(P.een.x, P.een.z, P.een.r, P.vloer.h, P.een.h, GOUD); trommel(P.twee.x, P.twee.z, P.twee.r, P.vloer.h, P.twee.h, ZIL); trommel(P.drie.x, P.drie.z, P.drie.r, P.vloer.h, P.drie.h, [.86, .5, .3]); trommel(P.zilver.x, P.zilver.z, P.zilver.r, P.vloer.h, P.zilver.h, ZIL);
    return (bewaard[soort] = { pos: new Float32Array(uit.pos), nor: new Float32Array(uit.nor), kl: new Uint8Array(uit.kl.map(function(x){ return Math.round(klem(x, 0, 1) * 255); })), ao: new Float32Array(uit.ao), ix: new Uint32Array(uit.ix), n: uit.ix.length });
  }
  var PODIUM = { vloer: { r: 9.6, h: .42 }, een: { x: 0, z: -.6, r: 3.5, h: 2.8 }, twee: { x: -6.35, z: .5, r: 2.35, h: 2.2 }, drie: { x: 6.35, z: .5, r: 2.35, h: 1.8 }, zilver: { x: 16.4, z: 2.6, r: 3, h: 1.75 } };

  /* ---------- tekenen ---------- */
  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec4 c;attribute float a;uniform mat4 m;uniform vec4 pl;uniform vec2 dr;varying vec3 w;varying vec3 vn;varying vec4 k;varying float ao;varying vec3 q;vec3 dd(vec3 x){return vec3(x.x*dr.x+x.z*dr.y,x.y,-x.x*dr.y+x.z*dr.x);}void main(){q=p;w=dd(p)*pl.w+pl.xyz;vn=dd(n);k=c;ao=a;gl_Position=m*vec4(w,1.);}';
  /* de omgeving zit in een formule: een lichte horizon, een donkere vloer en drie lampen. Zo spiegelt het metaal zonder plaatje */
  var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 w;varying vec3 vn;varying vec4 k;varying float ao;varying vec3 q;uniform vec3 oog;uniform vec3 hor;uniform vec3 top;uniform vec3 vlo;uniform sampler2D s;uniform float licht;' +
    'float vak(vec3 r,vec3 d,vec3 z,float b,float h,float e){float f=dot(r,d);if(f<=0.)return 0.;vec3 y=cross(d,z);vec2 u=vec2(dot(r,z),dot(r,y))/f;return smoothstep(b+e,b-e,abs(u.x))*smoothstep(h+e,h-e,abs(u.y));}' +
    'vec3 om(vec3 r,float e){vec3 c=mix(vlo*mix(1.25,.5,smoothstep(-1.,-.3,r.y)),hor,smoothstep(-.3,.04,r.y));c=mix(c,top,smoothstep(.02,.62,r.y));' +
      'c+=vec3(1.,.96,.9)*1.5*vak(r,vec3(-.71,.42,.565),vec3(.62,0.,.78),.17,.75,.1+e);c+=vec3(1.,.9,.8)*.42*vak(r,vec3(.83,.2,.52),vec3(-.53,0.,.848),.2,1.1,.2+e);c+=vec3(.75,.84,1.)*.7*vak(r,vec3(.16,.5,-.85),vec3(1.,0.,.19),.7,.2,.08+e);c+=vec3(1.)*.8*smoothstep(.86,.98,r.y);return c;}' +
    'void main(){vec3 n=normalize(vn),v=normalize(oog-w);float nv=dot(n,v);if(nv<0.){n=normalize(n-v*nv*1.02);nv=.02;}vec3 r=reflect(-v,n);float st=k.a,f=pow(1.-clamp(nv,0.,1.),4.);vec3 L=normalize(vec3(-.55,.75,.5)),kl;float nl=max(dot(n,L),0.);' +
      'if(st>.75||st<.1){vec3 b=k.rgb;if(st<.1){float h=atan(q.x,q.z)/6.28318;float hu=fract(h*2.+.5);vec4 t=texture2D(s,vec2(hu,clamp((.467-q.y)/.317,0.,1.)));t.a*=step(.03,min(hu,1.-hu));b=mix(b,vec3(.045,.075,.2),t.a*step(.16,q.y)*step(q.y,.46));}' +
        'vec3 e=om(r,0.),d=om(n,.55);kl=b*(e*.86+d*.3)+f*e*.35;kl*=mix(ao,1.,.25);}' +
      'else if(st>.4){kl=k.rgb*(.64+.13*n.y+.38*nl)*mix(ao,1.,.5)+om(r,.02)*(.045+.4*f)*ao;}' +
      'else{float a=sin(q.x*3.1+q.y*7.+2.2*sin(q.z*2.7+q.y*4.)+1.4*sin(q.x*6.3)),g=smoothstep(.965,1.,abs(a))*.0+smoothstep(.055,.0,abs(a))*.5;vec3 b=mix(k.rgb,vec3(.42,.5,.78),g*.55);kl=b*(.5+.25*n.y+.45*nl)+om(r,.01)*(.05+.5*f);float d=length(q.xz);if(q.y>.6&&q.y<.62&&d<1.3)kl*=.35+.65*smoothstep(1.,1.2,d);}' +
      'kl*=licht;kl=kl/(1.+max(max(kl.r,max(kl.g,kl.b))-.82,0.)*.62);gl_FragColor=vec4(kl,1.);}';
  var SFEER = {
    studioZ: { hor: [.86, .9, 1], top: [.76, .8, .92], vlo: [.31, .33, .45], licht: 1 },
    avondZ: { hor: [.95, .93, 1], top: [.74, .74, .9], vlo: [.3, .31, .48], licht: 1 },
    studio: { hor: [.98, .85, .78], top: [.74, .6, .7], vlo: [.36, .29, .36], licht: 1.04 },
    avond: { hor: [1, .84, .68], top: [.86, .68, .74], vlo: [.42, .36, .46], licht: 1.16 }
  };
  function bandPlaat(){ var c = document.createElement('canvas'); c.width = 2048; c.height = 256; var g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 74px Poppins, system-ui, sans-serif'; try { g.letterSpacing = '10px'; } catch (e){} g.fillText('LENTEBEKER', 512, 70); [90, 934].forEach(function(x){ for (var i = 0; i < 5; i++){ var h = i / 5 * TAU - PI / 2; g.beginPath(); g.ellipse(x + Math.cos(h) * 15, 65 + Math.sin(h) * 15, 13, 9, h, 0, TAU); g.fill(); } }); return c; }
  function tekenaar(gl, grof){
    if (!gl || !gl.getExtension('OES_element_index_uint')) return null;
    var p = gl.createProgram(), B = {}, tex, U = {}, A = {};
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function(x){ var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); ['m', 'pl', 'dr', 'oog', 'hor', 'top', 'vlo', 's', 'licht'].forEach(function(n){ U[n] = gl.getUniformLocation(p, n); }); ['p', 'n', 'c', 'a'].forEach(function(n){ A[n] = gl.getAttribLocation(p, n); });
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bandPlaat()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); (function(){ var x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameteri(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); })();
    function buf(d, s){ var b = gl.createBuffer(); gl.bindBuffer(s || gl.ARRAY_BUFFER, b); gl.bufferData(s || gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
    function laad(so){ if (!B[so]){ var v = vorm(so, grof); B[so] = { p: buf(v.pos), n: buf(v.nor), c: buf(v.kl), a: buf(v.ao), ix: buf(v.ix, gl.ELEMENT_ARRAY_BUFFER), t: v.n }; } return B[so]; }
    /* o: { soort, plek: [x, y, z], maat, draai, sfeer } */
    function teken(m, oog, o){
      var b = laad(o.soort || 'goud'), sf = SFEER[(o.sfeer || 'studio') + (o.soort === 'zilver' ? 'Z' : '')], d = o.draai || 0, pl = o.plek || [0, 0, 0], i; for (i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
      gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.uniformMatrix4fv(U.m, false, m); gl.uniform4f(U.pl, pl[0], pl[1], pl[2], o.maat || 1); gl.uniform2f(U.dr, Math.cos(d), Math.sin(d)); gl.uniform3fv(U.oog, oog); gl.uniform3fv(U.hor, sf.hor); gl.uniform3fv(U.top, sf.top); gl.uniform3fv(U.vlo, sf.vlo); gl.uniform1f(U.licht, (o.licht || 1) * sf.licht); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.s, 0);
      [['p', 3, gl.FLOAT, false], ['n', 3, gl.FLOAT, false], ['c', 4, gl.UNSIGNED_BYTE, true], ['a', 1, gl.FLOAT, false]].forEach(function(q){ gl.bindBuffer(gl.ARRAY_BUFFER, b[q[0]]); gl.enableVertexAttribArray(A[q[0]]); gl.vertexAttribPointer(A[q[0]], q[1], q[2], q[3], 0, 0); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ix); gl.drawElements(gl.TRIANGLES, b.t, gl.UNSIGNED_INT, 0); for (i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    }
    return { teken: teken, laad: laad, weg: function(){ Object.keys(B).forEach(function(s){ ['p', 'n', 'c', 'a', 'ix'].forEach(function(x){ gl.deleteBuffer(B[s][x]); }); }); gl.deleteTexture(tex); gl.deleteProgram(p); B = {}; } };
  }
  function laatLos(gl){ try { var x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e){} }
  return { PODIUM: PODIUM, vorm: vorm, tekenaar: tekenaar, laatLos: laatLos };
})();
