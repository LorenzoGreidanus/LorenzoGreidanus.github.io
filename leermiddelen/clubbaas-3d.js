/* Clubbaas in 3D (update 2.1), met een eigen tekenaar in WebGL (de CSP laat geen bibliotheek toe):

     CB3D.kan()             kan dit apparaat het aan?
     CB3D.open(club, van)   het venster 'Je stadion in 3D'; van: de knop die de aandacht terugkrijgt
     CB3D.deel              voor clubbaas-intro.js
     CB3D.goal(o)           het beeld over de herhaling van een doelpunt: { klaarzetten(), begin(lens), teken(d), eind(), weg() }

   Dit bestand laadt pas als het nodig is. Het stadion volgt tekenStadion in clubbaas-speler.js: dezelfde ring, rijen en daken per niveau.
   Alles in meters, y omhoog; de doellijn ligt op x = 50,5 en de zijlijn op z = 32. */
window.CB3D = (function(){
  'use strict';
  var PI = Math.PI, LX = 52.5, LZ = 34, GX = 50.5, DOELB = 3.67, DOELH = 2.9, DIEP = 2, BALR = 0.34, MR = 1.02;

  /* ---------- rekenen ---------- */
  function lerp(a, b, f){ return a + (b - a) * f; }
  function klem(x, a, b){ return x < a ? a : x > b ? b : x; }
  function zacht(f){ f = klem(f, 0, 1); return f * f * (3 - 2 * f); }
  function v3(a, b, f){ return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  function min(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function kruis(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function punt(a, b){ return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function eenh(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function hex(h){ var n = parseInt(String(h || '#204ECF').replace('#', ''), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function maal(k, f){ return [k[0] * f, k[1] * f, k[2] * f]; }
  function reeks(z){ return function(){ z = (z * 9301 + 49297) % 233280; return z / 233280; }; }
  /* het beeld van een camera: oog, r (rechts), u (boven), f (vooruit), brandpunt fl in pixels, en het midden px, py; kx rekt x op */
  function beeldM(c, W, H, na, ve){
    var a = 2 * c.fl / W, b = 2 * c.fl / H, sx = 2 * c.px / W - 1, sy = 1 - 2 * c.py / H, kx = c.kx || 1, o = c.oog, r = c.r, u = c.u, f = c.f, d = (ve + na) / (ve - na), e = -2 * ve * na / (ve - na);
    var R = [r[0] * kx, r[1], r[2], -(r[0] * o[0] + r[1] * o[1] + r[2] * o[2])], U = [u[0] * kx, u[1], u[2], -(u[0] * o[0] + u[1] * o[1] + u[2] * o[2])], F = [f[0] * kx, f[1], f[2], -(f[0] * o[0] + f[1] * o[1] + f[2] * o[2])], m = [];
    for (var i = 0; i < 4; i++) m.push(a * R[i] + sx * F[i], b * U[i] + sy * F[i], d * F[i] + (i === 3 ? e : 0), F[i]);
    return m;
  }
  function kijk(oog, doel, fl, px, py){ var f = eenh(min(doel, oog)), r = eenh(kruis(f, [0, 1, 0])); return { oog: oog, f: f, r: r, u: kruis(r, f), fl: fl, px: px, py: py, kx: 1 }; }

  /* ---------- de maten van het stadion ---------- */
  function maten(niv){
    var tweede = niv >= 4, rijen = [], prof = [[2.6, 0], [2.6, 1.4]], k, n1 = niv >= 5 ? 8 : niv >= 4 ? 7 : 5 + niv, n2 = tweede ? (niv >= 7 ? 10 : niv >= 6 ? 9 : niv >= 5 ? 7 : 5) : 0;
    for (k = 0; k < n1; k++) rijen.push({ d: 2.6 + k * 1.25, y: 1.4 + (k + 1) * 0.76, b: 1.25, h: 0.76, ring: 0 });
    var d1 = 2.6 + n1 * 1.25, y1 = 1.4 + n1 * 0.76, d2 = d1 + 1.6, y2 = y1 + 1.8;
    for (k = 0; k < n2; k++) rijen.push({ d: d2 + k * 1.1, y: y2 + (k + 1) * 1.02, b: 1.1, h: 1.02, ring: 1 });
    var top = tweede ? { d: d2 + n2 * 1.1, y: y2 + n2 * 1.02 } : { d: d1, y: y1 };
    var over = top.d - (top.d - 2.6) * 0.55, w = top.d + 0.5, y0 = top.y + 3, dak = null, H = top.y + (tweede ? 0.5 : 1.1);
    /* het dak als doorsnede van buiten naar binnen */
    if (niv === 4) dak = { pt: [[w + 1.1, y0 - 0.2], [over, y0 + 1.3]], dik: 0.7, glas: 0 };
    if (niv === 5) dak = { pt: [[w + 2.1, y0 - 0.2], [w + 0.4, y0 + 0.7], [lerp(w, over, 0.5), y0 + 1.2], [over, y0 + 0.3]], dik: 0.8, glas: 3.6 };
    if (niv === 6) dak = { pt: [[w + 3.6, y0 + 0.1], [w + 2.6, y0 + 0.5], [over, y0 + 1.9]], dik: 1.3, glas: 3.2 };
    if (niv === 7) dak = { pt: [[w + 3.4, y0 - 0.9], [w + 0.6, y0 + 0.9], [w - 4, y0 + 1.7], [w - 9, y0 + 1.3], [over, y0 - 0.2]], dik: 0.9, glas: 3.4, gv: [[w + 1.6, 4.4], [w + 3.9, 7], [w + 5.3, 10.6], [w + 5.8, 14.4], [w + 5.1, 18.3], [w + 3.4, y0 - 0.9]] };
    if (dak){ dak.uit = dak.pt[0][0]; dak.over = over; dak.y = y0; }
    return { niv: niv, rijen: rijen, d1: d1, y1: y1, d2: d2, y2: y2, top: top, tweede: tweede, dak: dak, kanten: niv >= 3 ? 'nozwh' : niv === 2 ? 'nw' : 'n', wand: w, H: H };
  }
  /* de hoogte van het dak op afstand d */
  function dakY(M, d){ var p = M.dak.pt, i = 0; while (i < p.length - 2 && d < p[i + 1][0]) i++; return lerp(p[i][1], p[i + 1][1], klem((d - p[i][0]) / (p[i + 1][0] - p[i][0]), 0, 1)); }
  function kantVan(x, z){ var ax = Math.abs(x), az = Math.abs(z); return ax > LX && az > LZ ? 'h' : ax - LX > az - LZ ? (x > 0 ? 'o' : 'w') : (z > 0 ? 'z' : 'n'); }
  function afst(x, z){ return Math.hypot(Math.max(0, Math.abs(x) - LX), Math.max(0, Math.abs(z) - LZ)); }
  /* de ring als stukjes: elk stukje heeft een begin en eind op afstand 0, met de richting naar buiten */
  function ringStukken(M, vakken){
    var uit = [], n, i, L1 = vakken ? 6 : 30, L2 = vakken ? 4 : 20;
    function recht(k, x0, z0, x1, z1, nx, nz, aantal){ if (M.kanten.indexOf(k) < 0) return; for (i = 0; i < aantal; i++) uit.push({ kant: k, a: [lerp(x0, x1, i / aantal), lerp(z0, z1, i / aantal), nx, nz], b: [lerp(x0, x1, (i + 1) / aantal), lerp(z0, z1, (i + 1) / aantal), nx, nz], i: i, begin: M.kanten.indexOf('h') < 0 && i === 0, eind: M.kanten.indexOf('h') < 0 && i === aantal - 1 }); }
    function bocht(cx, cz, h0){ if (M.kanten.indexOf('h') < 0) return; for (n = 0; n < 12; n++){ var a = h0 + n / 12 * PI / 2, b = h0 + (n + 1) / 12 * PI / 2; uit.push({ kant: 'h', a: [cx, cz, Math.cos(a), Math.sin(a)], b: [cx, cz, Math.cos(b), Math.sin(b)], i: n }); } }
    recht('n', -LX, -LZ, LX, -LZ, 0, -1, L1); bocht(LX, -LZ, -PI / 2); recht('o', LX, -LZ, LX, LZ, 1, 0, L2); bocht(LX, LZ, 0);
    recht('z', LX, LZ, -LX, LZ, 0, 1, L1); bocht(-LX, LZ, PI / 2); recht('w', -LX, LZ, -LX, -LZ, -1, 0, L2); bocht(-LX, -LZ, PI);
    return uit;
  }
  function op(q, d, y){ return [q[0] + q[2] * d, y, q[1] + q[3] * d]; }

  /* ---------- licht ---------- */
  /* hoe ingesloten een plek is volgt uit vijf stralen in de doorsnede van de tribune */
  var ZON = eenh([-0.5, 0.86, 0.56]);
  function dichtMaker(M){
    var N = 160, hg = new Float32Array(N), stapD = 40 / N, i, bewaard = {};
    for (i = 0; i < N; i++){ var d = i * stapD, y = 0; M.rijen.forEach(function(r){ if (d >= r.d && d < r.d + r.b) y = r.y; }); if (M.tweede && d >= M.d1 && d < M.d2) y = M.y1; if (d >= M.top.d && d < M.wand) y = M.top.y + (M.tweede ? 0.5 : 1.1); hg[i] = y; }
    var ST = [[0, 1], [0.78, 0.62], [-0.78, 0.62], [0.97, 0.24], [-0.97, 0.24]];
    return function(d, y, nd, ny){
      var sl = d.toFixed(1) + '|' + y.toFixed(1) + '|' + nd.toFixed(1) + '|' + ny.toFixed(1); if (sl in bewaard) return bewaard[sl];
      var s = 0, w = 0; ST.forEach(function(r){
        var g = Math.max(0, r[0] * nd + r[1] * ny) + 0.12, t, vrij = 1, x0 = d + nd * 0.35, y0 = y + ny * 0.35, vs = 0;
        for (t = 0.6; t < 15; t += 1.1){ var x = x0 + r[0] * t, q = y0 + r[1] * t, h; if (x < 0) break; if (x < M.wand && q < hg[(x / stapD) | 0] - 0.1){ vrij = t / 15; break; }
          if (M.dak && x > M.dak.over && x < M.dak.uit){ h = q - dakY(M, x) + M.dak.dik / 2; if (vs && h * vs < 0){ vrij = 0.3 + 0.5 * t / 15; break; } vs = h; } else vs = 0; }
        w += g; s += g * vrij; });
      s = s / w; if (Math.abs(ny) < 0.6 && y < 3) s *= 0.7 + 0.1 * y; return (bewaard[sl] = klem(0.12 + 0.88 * s, 0, 1));
    };
  }

  /* ---------- het stadion bouwen ---------- */
  /* geeft een lijst korte stappen en uit: de punten, kleuren en platen. o.binnen: alleen wat je vanaf het veld ziet */
  function bouw(o){
    var M = maten(klem(Math.round(o.niv || 1), 1, 7)), niv = M.niv, uit = { M: M, pos: [], nor: [], kl: [], ix: [], ixDak: [], ixM: [], ppos: [], pkl: [], pfa: [], tp: [], tu: [], tk: [] }, S = ringStukken(M), V = ringStukken(M, true), rnd = reeks(20270108), dicht = dichtMaker(M);
    var A = hex(o.k1), B = hex(o.k2 || '#FBF6F1'), INKT = hex('#14224C'), ROOM = hex('#FBF6F1'), STOEL = v3(hex('#3C4BA4'), A, 0.2), WAND = hex('#222E6B'), BETON = hex('#D5DBF0'), GEVEL = hex('#8FA3E2'), GLAS = hex('#5F86DE'), WARM = hex('#FFD694'), STAAL = hex('#8F9BC4'), WIT = [1, 1, 1], ZACHT = hex('#FCDED6'), KOEL = hex('#8FA6E4');
    /* een lichte clubkleur krijgt een donkere partner voor letters, banden en randen */
    var licht1 = A[0] * 0.3 + A[1] * 0.59 + A[2] * 0.11, BAND = licht1 > 0.86 ? v3(A, INKT, 0.1) : A, LICHT = licht1 > 0.78, BOOG = !LICHT ? A : B[0] * 0.3 + B[1] * 0.59 + B[2] * 0.11 < 0.6 ? B : INKT, KRAAG = LICHT ? BOOG : ROOM, SCHIL = LICHT ? maal(A, 0.9) : A;
    if (niv > 1 && niv < 5) GEVEL = v3(GEVEL, INKT, 0.26);
    var lijst = uit.ix, til = null, tr = null, nv = 0;
    /* een punt met normaal, kleur, stof (boven 0: geeft zelf licht, onder 0: glanst) en hoe open het ligt */
    function P(p, n, k, stof, ao){
      var x = p[0], z = p[2], a = n[0], b = n[2]; if (tr){ x = tr[2] + p[0] * tr[0] + p[2] * tr[1]; z = tr[3] - p[0] * tr[1] + p[2] * tr[0]; a = n[0] * tr[0] + n[2] * tr[1]; b = -n[0] * tr[1] + n[2] * tr[0]; }
      uit.pos.push(x, p[1], z); uit.nor.push(a * 127, n[1] * 127, b * 127, klem(stof || 0, -1, 1) * 127); uit.kl.push(klem(k[0], 0, 1) * 255, klem(k[1], 0, 1) * 255, klem(k[2], 0, 1) * 255, klem(ao == null ? 1 : ao, 0, 1) * 255); return nv++;
    }
    function V4(a, b, c, d){ lijst.push(a, b, c, a, c, d); }
    /* alles wat f tekent komt op (x, z) te staan, gedraaid over hoek h */
    function op3(x, z, h, f){ var oud = tr; tr = [Math.cos(h), Math.sin(h), x, z]; f(); tr = oud; }
    function aoG(y, ny){ return ny > 0.5 ? 1 : ny < -0.5 ? 0.45 : klem(0.62 + y * 0.12, 0, 1); }
    /* een vlak met een harde rand; naar is de kant waar de voorkant heen kijkt */
    function vlak(a, b, c, d, k, naar, stof, ao){ var n = eenh(kruis(min(b, a), min(d, a))); if (punt(n, naar) < 0) n = maal(n, -1); V4(P(a, n, k, stof, ao == null ? aoG(a[1], n[1]) : ao), P(b, n, k, stof, ao == null ? aoG(b[1], n[1]) : ao), P(c, n, k, stof, ao == null ? aoG(c[1], n[1]) : ao), P(d, n, k, stof, ao == null ? aoG(d[1], n[1]) : ao)); }
    function blok(x, y, z, bx, by, bz, k, stof){
      var a = [x - bx, y, z - bz], b = [x + bx, y, z - bz], c = [x + bx, y, z + bz], d = [x - bx, y, z + bz], h = function(q){ return [q[0], y + by, q[2]]; };
      vlak(a, b, h(b), h(a), k, [0, 0, -1], stof); vlak(b, c, h(c), h(b), k, [1, 0, 0], stof); vlak(c, d, h(d), h(c), k, [0, 0, 1], stof); vlak(d, a, h(a), h(d), k, [-1, 0, 0], stof); vlak(h(a), h(b), h(c), h(d), k, [0, 1, 0], stof); if (y > 0.4) vlak(a, b, c, d, k, [0, -1, 0], stof);
    }
    /* een ronde buis of kegel van p naar q, met een echte ronding in het licht */
    function buis(p, q, r, k, stof, r2, n, dop){
      n = n || 8; r2 = r2 == null ? r : r2; var f = eenh(min(q, p)), s = eenh(kruis(f, Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = kruis(s, f), i, i0 = nv, L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), sch = (r - r2) / L;
      for (i = 0; i <= n; i++){ var a = i / n * 2 * PI, c = Math.cos(a), e = Math.sin(a), v = [s[0] * c + t[0] * e, s[1] * c + t[1] * e, s[2] * c + t[2] * e], no = eenh([v[0] + f[0] * sch, v[1] + f[1] * sch, v[2] + f[2] * sch]); P([p[0] + v[0] * r, p[1] + v[1] * r, p[2] + v[2] * r], no, k, stof, aoG(p[1], 0)); P([q[0] + v[0] * r2, q[1] + v[1] * r2, q[2] + v[2] * r2], no, k, stof, aoG(q[1], 0)); }
      for (i = 0; i < n; i++) V4(i0 + i * 2, i0 + i * 2 + 2, i0 + i * 2 + 3, i0 + i * 2 + 1);
      if (dop){ var m = P(q, f, k, stof, 1); for (i = 0; i < n; i++){ var w0 = i / n * 2 * PI, w1 = (i + 1) / n * 2 * PI, g = function(w){ return P([q[0] + (s[0] * Math.cos(w) + t[0] * Math.sin(w)) * r2, q[1] + (s[1] * Math.cos(w) + t[1] * Math.sin(w)) * r2, q[2] + (s[2] * Math.cos(w) + t[2] * Math.sin(w)) * r2], f, k, stof, 1); }, g0 = g(w0), g1 = g(w1); V4(m, g0, g1, g1); } }
    }
    /* een bol of ei; bult maakt hem onregelmatig (boomkruinen) */
    function bol(x, y, z, rx, ry, rz, k, bult, stof){
      var a, b, NA = 10, NB = 7, i0 = nv, f0 = x * 1.7 + z;
      for (b = 0; b <= NB; b++) for (a = 0; a <= NA; a++){ var t = a / NA * 2 * PI, f = b / NB * PI, n = [Math.cos(t) * Math.sin(f), Math.cos(f), Math.sin(t) * Math.sin(f)], r = 1 + (bult || 0) * Math.sin(3 * t + f0) * Math.sin(f) * Math.cos(2.3 * f + f0), no = eenh([n[0] / rx, n[1] / ry, n[2] / rz]); P([x + n[0] * rx * r, y + n[1] * ry * r, z + n[2] * rz * r], no, k, stof, 0.8 + 0.2 * n[1]); }
      for (b = 0; b < NB; b++) for (a = 0; a < NA; a++) V4(i0 + b * (NA + 1) + a, i0 + b * (NA + 1) + a + 1, i0 + (b + 1) * (NA + 1) + a + 1, i0 + (b + 1) * (NA + 1) + a);
    }
    /* een zijaanzicht (bolle veelhoek in x en y) met breedte: autos, puntdaken */
    function pers(pt, z0, z1, k, stof){ var i, n = pt.length, mx = 0, my = 0; pt.forEach(function(q){ mx += q[0] / n; my += q[1] / n; }); for (i = 0; i < n; i++){ var a = pt[i], b = pt[(i + 1) % n]; vlak([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], k, [(a[0] + b[0]) / 2 - mx, (a[1] + b[1]) / 2 - my, 0], stof); } [[z0, -1], [z1, 1]].forEach(function(e){ for (i = 1; i < n - 1; i++) vlak([pt[0][0], pt[0][1], e[0]], [pt[i][0], pt[i][1], e[0]], [pt[i + 1][0], pt[i + 1][1], e[0]], [pt[i + 1][0], pt[i + 1][1], e[0]], k, [0, 0, e[1]], stof); }); }
    /* een stuk van de ring: pt is de doorsnede als [afstand, hoogte]; kl: een kleur of een functie van het strookje */
    function deelS(s, f0, f1){ function q(f){ var n = eenh([lerp(s.a[2], s.b[2], f), 0, lerp(s.a[3], s.b[3], f)]); return [lerp(s.a[0], s.b[0], f), lerp(s.a[1], s.b[1], f), n[0], n[2]]; } return { kant: s.kant, a: q(f0), b: q(f1), i: s.i }; }
    function schil(s, pt, kl, stof, hard){
      var j, m = pt.length - 1, nn = [], hoog = function(q, y){ return til ? y + til(q) : y; };
      for (j = 0; j < m; j++){ var dd = pt[j + 1][0] - pt[j][0], dy = pt[j + 1][1] - pt[j][1], l = Math.hypot(dd, dy) || 1; nn.push([dy / l, -dd / l]); }
      for (j = 0; j < m; j++){
        var n0 = hard || !j ? nn[j] : [nn[j][0] + nn[j - 1][0], nn[j][1] + nn[j - 1][1]], n1 = hard || j === m - 1 ? nn[j] : [nn[j][0] + nn[j + 1][0], nn[j][1] + nn[j + 1][1]], k = typeof kl === 'function' ? kl(j) : kl, st = typeof stof === 'function' ? stof(j) : stof;
        var pu = function(q, e, n){ var h = eenh([q[2] * n[0], n[1], q[3] * n[0]]); return P(op(q, e[0], hoog(q, e[1])), h, k, st, dicht(e[0], e[1], n[0], n[1])); };
        V4(pu(s.a, pt[j], n0), pu(s.b, pt[j], n0), pu(s.b, pt[j + 1], n1), pu(s.a, pt[j + 1], n1));
      }
    }
    /* een plek op de ring, t meter opzij */
    function opzij(q, d, y, t){ var p = op(q, d, y); return [p[0] - q[3] * t, y, p[2] + q[2] * t]; }
    /* tekst: r is de rij in de tekstplaat, van u0 tot u1; de hoeken beginnen linksonder */
    function tekst(a, b, c, d, r, u0, u1, k, stof, rh){ var v0 = r / 8 + 0.004, v1 = (r + (rh || 1)) / 8 - 0.004, pp = [a, b, c, d], uv = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; [0, 1, 2, 0, 2, 3].forEach(function(i){ var p = pp[i], x = p[0], z = p[2]; if (tr){ x = tr[2] + p[0] * tr[0] + p[2] * tr[1]; z = tr[3] - p[0] * tr[1] + p[2] * tr[0]; } uit.tp.push(x, p[1], z); uit.tu.push(uv[i][0], uv[i][1]); uit.tk.push(k[0] * 255, k[1] * 255, k[2] * 255, (stof || 0) * 255); }); }
    function naamOp(x, y, z, b, k, stof){ var h = b / 8; tekst([x - b / 2, y - h / 2, z], [x + b / 2, y - h / 2, z], [x + b / 2, y + h / 2, z], [x - b / 2, y + h / 2, z], 0, 0, 1, k || ROOM, stof == null ? 0.7 : stof); }
    function schildOp(x, y, z, m){ if (o.logo) tekst([x - m / 2, y - m / 2, z], [x + m / 2, y - m / 2, z], [x + m / 2, y + m / 2, z], [x - m / 2, y + m / 2, z], 6, 0, 0.25, WIT, 0.5, 2); }

    var stappen = [], KRANT = niv >= 7, ZIT = Math.min(26, 2.2 + String(o.club || o.naam || '').length * 2.3), VOL = [0, 0.5, 0.6, 0.7, 0.84, 0.92, 0.95, 0.96][niv], KOL = [];
    /* de tribunes: treden, gangpaden, een poort per vak en het publiek */
    function tribune(s, si){
      var recht = s.kant !== 'h', lang = recht ? Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) : 0, zit = niv < 5 && s.kant === 'n', poort = recht && niv >= 3 && !zit;
      schil(s, [[2.6, 1.4], [2.6, 0]], WAND); schil(s, [[2.95, 1.5], [2.6, 1.5], [2.6, 1.25]], BETON, 0, true);
      M.rijen.forEach(function(r, ri){ var kl = maal(STOEL, ri % 2 ? 0.95 : 1.05); schil(s, [[r.d, r.y], [r.d, r.y - r.h]], maal(kl, 0.7), 0, true); schil(s, [[r.d + r.b, r.y], [r.d, r.y]], kl, 0, true); });
      /* de gangpaden */
      var paden = recht ? [0, 0.5] : s.i % 4 === 0 ? [0] : []; if (recht && s.eind) paden.push(1);
      paden.forEach(function(f){ var q = deelS(s, f, f).a; if (f === 1) q = s.b; M.rijen.forEach(function(r, ri){ if (poort && f === 0.5 && ri >= 3 && ri <= 5) return; var k = hex('#8996CF'), ao = dicht(r.d + 0.5, r.y, 0, 1), no = [-q[2], 0, -q[3]], bn = 0.62;
        [[0.02, 0.02], [r.b / 2, r.h / 2]].forEach(function(e, h){ var d0 = r.d + e[0] - (h ? 0 : 0.05), d1 = h ? r.d + r.b : r.d + r.b / 2, y = r.y + e[1]; vlak(opzij(q, d0, y, -bn), opzij(q, d0, y, bn), opzij(q, d1, y, bn), opzij(q, d1, y, -bn), k, [0, 1, 0], 0, ao); vlak(opzij(q, d0, y - r.h / 2, -bn), opzij(q, d0, y - r.h / 2, bn), opzij(q, d0, y, bn), opzij(q, d0, y, -bn), maal(k, 0.78), no, 0, ao); if (h) [-bn, bn].forEach(function(t){ vlak(opzij(q, d0, y - r.h / 2, t), opzij(q, d1, y - r.h / 2, t), opzij(q, d1, y, t), opzij(q, d0, y, t), maal(k, 0.7), [-q[3] * t, 0, q[2] * t], 0, ao); }); }); }); });
      /* de poort waar het publiek binnenkomt */
      if (poort)(function(q){ var r = M.rijen[3], y0 = M.rijen[2].y, y1 = y0 + 2.5, d0 = r.d, d1 = r.d + 3.75, no = [-q[2], 0, -q[3]], b = 1.35; vlak(opzij(q, d0 + 0.5, y0, -b), opzij(q, d0 + 0.5, y0, b), opzij(q, d0 + 0.5, y1, b), opzij(q, d0 + 0.5, y1, -b), hex('#0B1136'), no, 0, 0.5); [-1, 1].forEach(function(t){ var b2 = b + 0.28; vlak(opzij(q, d0, y0, t * b), opzij(q, d0, y0, t * b2), opzij(q, d0, y1 + 0.3, t * b2), opzij(q, d0, y1 + 0.3, t * b), hex('#8C99D2'), no); vlak(opzij(q, d0, y0, t * b2), opzij(q, d1, y0, t * b2), opzij(q, d1, y1 + 0.3, t * b2), opzij(q, d0, y1 + 0.3, t * b2), hex('#8C99D2'), [-q[3] * t, 0, q[2] * t], 0, 0.6); vlak(opzij(q, d0, y0, t * b), opzij(q, d0 + 0.5, y0, t * b), opzij(q, d0 + 0.5, y1, t * b), opzij(q, d0, y1, t * b), hex('#8C99D2'), [q[3] * t, 0, -q[2] * t], 0, 0.5); }); vlak(opzij(q, d0, y1, -b), opzij(q, d0, y1, b), opzij(q, d0, y1 + 0.3, b), opzij(q, d0, y1 + 0.3, -b), BAND, no, 0.2); vlak(opzij(q, d0, y1 + 0.3, -b - 0.28), opzij(q, d0, y1 + 0.3, b + 0.28), opzij(q, d1, y1 + 0.3, b + 0.28), opzij(q, d1, y1 + 0.3, -b - 0.28), hex('#5A68AE'), [0, 1, 0]); })(deelS(s, 0.5, 0.5).a);
      /* het publiek: per vak een rustig kleurbeeld in plaats van ruis */
      M.rijen.forEach(function(r, ri){
        var rad = r.d + 0.62, l = recht ? lang : rad * PI / 2 / 12, n = Math.max(1, Math.floor(l / 0.94)), ao = dicht(r.d + 0.6, r.y + 0.5, 0, 1), vk = (si * 5 + r.ring * 2) % 7, H1 = vk === 2 || vk === 5 ? B : A, H2 = H1 === A ? B : A;
        for (var j = 0; j < n; j++){
          var f = (j + 0.5) / n, x = rnd(), t; if (x > VOL) continue;
          if (recht){ t = Math.min(f, 1 - f, Math.abs(f - 0.5)) * l; if (t < 1.05 && !(niv < 3 && !s.i && f < 0.05)) continue; if (poort && ri >= 2 && ri <= 5 && Math.abs(f - 0.5) * l < 2.1) continue; } else if (s.i % 4 === 0 && f * l < 1.05 || s.i % 4 === 3 && (1 - f) * l < 0.7) continue;
          var q = deelS(s, f, f).a, p = op(q, rad, r.y + 0.42); if (s.kant === 'n' && r.y < 3.6 && Math.abs(p[0]) < 4 || zit && !r.ring && ri && Math.abs(p[0]) < ZIT && rnd() < 0.8) continue;
          var w = x / VOL, kk = maal(w < 0.8 ? H1 : w < 0.93 ? H2 : ZACHT, 0.84 + rnd() * 0.2);
          uit.ppos.push(p[0] + (rnd() - 0.5) * 0.16, p[1] + rnd() * 0.12, p[2] + (rnd() - 0.5) * 0.16); uit.pkl.push(klem(kk[0], 0, 1) * 255, klem(kk[1], 0, 1) * 255, klem(kk[2], 0, 1) * 255, ao * 255); uit.pfa.push(rnd());
        }
      });
      if (M.tweede){
        schil(s, [[M.d2, M.y1], [M.d1, M.y1]], hex('#5A68AE'), 0, true);
        schil(s, [[M.d2, M.y2], [M.d2, M.y1]], KRANT ? A : hex('#2B3A80'), KRANT ? 0.55 : 0, true); schil(s, [[M.d2 + 0.1, M.y2 + 0.25], [M.d2 - 0.12, M.y2 + 0.25], [M.d2 - 0.12, M.y2 - 0.15]], KRANT ? ROOM : BAND, 0.25, true);
        if (recht) [0.25, 0.75].forEach(function(f){ var q = deelS(s, f, f).a, no = [-q[2], 0, -q[3]]; vlak(opzij(q, M.d2 - 0.05, M.y1, -1.1), opzij(q, M.d2 - 0.05, M.y1, 1.1), opzij(q, M.d2 - 0.05, M.y2 - 0.3, 1.1), opzij(q, M.d2 - 0.05, M.y2 - 0.3, -1.1), hex('#0B1136'), no, 0, 0.6); });
      }
      var hW = M.H; schil(s, [[M.top.d, hW], [M.top.d, M.top.y]], M.tweede ? WAND : BAND, 0, true); schil(s, [[M.wand, hW], [M.top.d, hW]], BETON, 0, true);
      /* een open uiteinde (niveau 1 en 2): de zijwand volgt de treden */
      [[s.begin, s.a, s.b], [s.eind, s.b, s.a]].forEach(function(e){ if (!e[0]) return; var na = [e[1][0] - e[2][0], 0, e[1][1] - e[2][1]]; M.rijen.forEach(function(r){ vlak(op(e[1], r.d, 0), op(e[1], r.d + r.b, 0), op(e[1], r.d + r.b, r.y), op(e[1], r.d, r.y), GEVEL, na); }); vlak(op(e[1], M.top.d, 0), op(e[1], M.wand, 0), op(e[1], M.wand, hW), op(e[1], M.top.d, hW), GEVEL, na); });
    }
    for (var sv = 0; sv < V.length; sv += 3) (function(v0){ stappen.push(function(){ for (var i = v0; i < Math.min(V.length, v0 + 3); i++) tribune(V[i], i); }); })(sv);

    /* de gevel en het dak, elk niveau met een eigen vorm */
    function gevel(s){
      var w = M.wand, H = M.H, i = s.i, bn = s.a, D = M.dak, k = i % 2 ? 0.97 : 1.03, uitw = [s.a[2] + s.b[2], 0, s.a[3] + s.b[3]], m = deelS(s, 0.14, 0.86), h = s.kant === 'h';
      if (o.binnen && niv >= 3){ if (M.dak) dakDeel(s, h); return; }
      if (niv <= 3){
        schil(s, [[w + 0.12, 0], [w + 0.12, 0.9], [w, 0.9]], hex('#5E70BC'), 0, true); schil(s, [[w, 0.9], [w, H - 1.5]], maal(GEVEL, k)); schil(s, [[w, H - 1.5], [w + 0.22, H - 1.5], [w + 0.22, H + 0.12], [w - 0.7, H + 0.12]], BAND, 0.08, true);
        if (niv === 3 || i % 2) schil(m, [[w + 0.05, 3.6], [w + 0.05, H - 2.4]], GLAS, -0.9);
        schil(s, [[w + 0.06, 2.9], [w + 0.06, 3.3]], BAND, 0.08); if (i % 5 === 2){ schil(m, [[w + 0.14, 0], [w + 0.14, 2.8]], WARM, 0.4); schil(m, [[w, 2.8], [w + 1.3, 2.7], [w + 1.3, 3], [w, 3.35]], BAND, 0.1, true); }
        if (i % 2 === 0) steun(bn, w, 0.35, 0.8, H - 1.5, BETON);
        return;
      }
      if (niv === 4){
        schil(s, [[w, 0], [w, 3.4]], i % 4 === 1 ? WARM : GLAS, i % 4 === 1 ? 0.35 : -0.9); schil(s, [[w, 3.4], [w + 0.5, 3.4], [w + 0.5, 4], [w, 4]], BETON, 0, true); schil(s, [[w, 4], [w, H - 1.6]], maal(GEVEL, k));
        [5.1, 8.4].forEach(function(y){ if (y + 1.8 < H - 1.8) schil(m, [[w + 0.05, y], [w + 0.05, y + 1.8]], (i * 7 + y | 0) % 5 === 0 ? WARM : GLAS, (i * 7 + y | 0) % 5 === 0 ? 0.25 : -0.9); });
        schil(s, [[w, H - 1.6], [w + 0.35, H - 1.6], [w + 0.35, H + 0.1], [w - 0.7, H + 0.1]], BAND, 0.1, true); steun(bn, w, 0.22, 0.55, H - 1.6, BETON);
      }
      if (niv === 5){
        schil(s, [[w, 0], [w, 4]], i % 3 === 1 ? WARM : GLAS, i % 3 === 1 ? 0.35 : -0.9); schil(s, [[w, 4], [w + 1.3, 4.2]], hex('#5E70BC'), 0.1, true); schil(s, [[w + 1.3, 4.2], [w + 1.3, 5], [w + 1.1, 5]], BETON, 0, true); schil(s, [[w + 1.1, 5], [w + 1.1, H - 1.2]], i % 2 ? GLAS : maal(GEVEL, 0.86), i % 2 ? -0.9 : 0);
        [0, 0.5].forEach(function(f){ var q = deelS(s, f, f).a; steun(q, w + 1.05, 0.13, 0.75, H - 0.8, ROOM, 5); }); [8.2, 11.4].forEach(function(y){ schil(s, [[w + 1.1, y], [w + 1.35, y], [w + 1.35, y + 0.3], [w + 1.1, y + 0.3]], BETON, 0, true); });
        schil(s, [[w + 1.1, H - 1.2], [w + 1.7, H - 1.2], [w + 1.7, H + 0.7], [w - 0.5, H + 0.7]], BAND, 0.15, true); if (i % 3 === 0) kolom(bn, w + 0.9, 4.1, 0.24, 0);
      }
      if (niv === 6){
        schil(s, [[w, 0], [w, 4.2]], i % 3 === 1 ? WARM : GLAS, i % 3 === 1 ? 0.4 : -0.9); for (var y6 = 4.2, n6 = 0; y6 < H - 1; y6 += 3.1, n6++){ schil(s, [[w, y6], [w + 1.5, y6 + 0.1], [w + 1.6, y6 + 0.45], [w + 1.5, y6 + 0.8], [w + 0.2, y6 + 1]], n6 === 0 ? BAND : ROOM, n6 === 0 ? 0.15 : 0); schil(s, [[w + 0.2, y6 + 1], [w + 0.2, Math.min(H, y6 + 3.1)]], (i * 5 + n6 * 3) % 11 < 2 ? WARM : GLAS, (i * 5 + n6 * 3) % 11 < 2 ? 0.3 : -0.9); }
        if (i % 3 === 0) kolom(bn, w + 1.1, 4.3, 0.3, 0);
      }
      if (niv === 7){
        /* een bolle huid van panelen die doorloopt in het dak */
        schil(s, [[w, 0], [w, 4.6]], i % 3 === 1 ? WARM : GLAS, i % 3 === 1 ? 0.45 : -0.9); schil(s, [[w, 4.6], [w + 1.6, 4.4]], hex('#5E70BC'), 0.15, true); if (i % 3 === 0) kolom(bn, w + 1, 4.6, 0.32, 0);
        var g7 = D.gv, n7 = g7.length - 1; for (var j = 0; j < n7; j++) (function(j){ var a = g7[j], b = g7[j + 1], mm = [(a[0] + b[0]) / 2 + 0.28, (a[1] + b[1]) / 2], kj = v3(v3(hex('#E9E4EE'), hex('#AFC2F8'), 0.2), SCHIL, klem((j + 0.7 + 0.55 * Math.sin((i + j * 1.5) / (h ? 12 : 10) * 2 * PI)) / n7, 0, 1)); schil(s, [a, mm, b], v3(kj, KOEL, (i + j) % 2 * (LICHT ? 0.2 : 0.1)), -0.35); })(j);
      }
      dakDeel(s, h);
    }
    /* een steunbeer: een smalle staande plaat tegen de gevel */
    function steun(q, d, b, uitS, H, k, y0){ y0 = y0 || 0; var no = [q[2], 0, q[3]], z = [-q[3], 0, q[2]]; [-1, 1].forEach(function(t){ vlak(opzij(q, d, y0, t * b), opzij(q, d + uitS, y0, t * b), opzij(q, d + uitS * 0.8, H, t * b), opzij(q, d, H, t * b), k, maal(z, t)); }); vlak(opzij(q, d + uitS, y0, -b), opzij(q, d + uitS, y0, b), opzij(q, d + uitS * 0.8, H, b), opzij(q, d + uitS * 0.8, H, -b), k, no); }
    /* hoe ver de schaal van niveau 7 op hoogte y uitsteekt */
    function uitS(y){ var g = M.dak.gv, i = 0; while (i < 4 && y > g[i + 1][1]) i++; return lerp(g[i][0], g[i + 1][0], klem((y - g[i][1]) / (g[i + 1][1] - g[i][1]), 0, 1)) - M.wand; }
    function kolom(q, d, y1, r, y0){ var p = op(q, d, y0 || 0), t = op(q, d, y1); buis(p, t, r, BETON, 0, r, 8); }
    function dakDeel(s, h){
      if (niv === 4 && h) return;
      var D = M.dak, pt = D.pt, dik = D.dik, i = s.i, w = M.wand, H = M.H, k = i % 2 ? 0.94 : 1.02, nP = pt.length - 1; lijst = uit.ixDak; if (niv === 6) til = golf;
      schil(s, pt, function(j){ var f = j / nP; return maal(niv === 7 ? v3(SCHIL, hex('#B9C8F4'), zacht(f * 1.9)) : niv === 6 ? v3(hex('#EEF0FA'), hex('#C6D2F7'), f) : niv === 5 ? v3(hex('#A6B6EA'), hex('#D3DCF7'), f) : hex('#C6D1F4'), k); }, -0.12);
      if (niv >= 5) schil(s, [[D.over + D.glas, dakY(M, D.over + D.glas) + 0.06], [D.over, dakY(M, D.over) + 0.06]], hex('#7FA2F2'), -0.8);
      /* de onderkant, met spanten die naar binnen dunner worden */
      var on = pt.slice().reverse().filter(function(q){ return q[0] <= D.uit - 0.01 || niv !== 7; }).map(function(q){ return [q[0], q[1] - dik]; }); if (niv === 7) on.push([w, M.H]); schil(s, on, hex('#7384C6'), 0.05);
      schil(s, [[D.over, pt[nP][1]], [D.over, pt[nP][1] - dik - (KRANT ? 0.9 : 0)]], niv >= 6 ? A : BAND, KRANT ? 0.6 : 0.2, true); if (KRANT) schil(s, [[D.over, pt[nP][1] - dik - 0.9], [D.over + 0.4, pt[nP][1] - dik]], INKT, 0, true);
      if (niv !== 7) schil(s, [[pt[0][0], pt[0][1] - dik], pt[0]], niv === 6 ? ROOM : BAND, 0.1, true);
      if (i % 3 === 0) (function(q){ var d0 = w - 0.4, d1 = D.over + 0.8, lf = til ? til(q) : 0, y0 = dakY(M, d0) - dik + lf, y1 = dakY(M, d1) - dik + lf, z = [-q[3], 0, q[2]]; [-1, 1].forEach(function(t){ vlak(opzij(q, d0, y0, t * 0.16), opzij(q, d1, y1, t * 0.16), opzij(q, d1, y1 - 0.2, t * 0.16), opzij(q, d0, y0 - 1.1, t * 0.16), hex('#5767AE'), maal(z, t), 0, 0.7); }); vlak(opzij(q, d0, y0 - 1.1, -0.16), opzij(q, d1, y1 - 0.2, -0.16), opzij(q, d1, y1 - 0.2, 0.16), opzij(q, d0, y0 - 1.1, 0.16), hex('#5767AE'), [0, -1, 0], 0, 0.6); })(s.a);
      if (niv >= 6 && i % 2 === 0){ var ml = deelS(s, 0.2, 0.8), yl = pt[nP][1] - dik - (KRANT ? 0.9 : 0); schil(ml, [[D.over + 0.45, yl - 0.05], [D.over + 0.15, yl - 0.55]], WIT, 1, true); schil(ml, [[D.over + 0.15, yl - 0.55], [D.over + 0.6, yl - 0.05]], INKT, 0, true); }
      /* achter de laatste rij */
      if (niv >= 5 && niv < 7){ var lA = dakY(M, w) - dik, oud = til; til = niv === 6 ? golf : null; (function(){ var q0 = s.a, q1 = s.b, l0 = til ? til(q0) : 0, l1 = til ? til(q1) : 0, no = [q0[2] + q1[2], 0, q0[3] + q1[3]]; [[1, -0.7], [-1, 0]].forEach(function(e){ vlak(op(q0, w - 0.2, H - 0.1), op(q1, w - 0.2, H - 0.1), op(q1, w - 0.2, lA + l1), op(q0, w - 0.2, lA + l0), e[0] > 0 ? hex('#6C8FE6') : hex('#4C62B4'), maal(no, e[0]), e[1], 0.8); }); })(); til = oud; }
      else if (niv === 4 && i % 3 === 0) kolom(s.a, w - 0.3, dakY(M, w) - dik, 0.2, H);
      /* niveau 4: vier losse daken, dus ook een dichte kopse kant */
      if (niv === 4) [[0, s.a, s.b], [s.kant === 'n' || s.kant === 'z' ? 29 : 19, s.b, s.a]].forEach(function(e){ if (i !== e[0]) return; var no = [e[1][0] - e[2][0], 0, e[1][1] - e[2][1]]; for (var j = 0; j < nP; j++) vlak(op(e[1], pt[j][0], pt[j][1] - dik), op(e[1], pt[j + 1][0], pt[j + 1][1] - dik), op(e[1], pt[j + 1][0], pt[j + 1][1]), op(e[1], pt[j][0], pt[j][1]), BAND, no, 0.1, 1); });
      lijst = uit.ix; til = null;
    }
    function golf(q){ return Math.abs(q[2]) > 0.02 ? 0 : 5.2 * Math.pow(Math.cos(PI * q[0] / (2 * LX)), 2); }
    for (var sg = 0; sg < S.length; sg += 12) (function(v0){ stappen.push(function(){ for (var i = v0; i < Math.min(S.length, v0 + 12); i++) gevel(S[i]); }); })(sg);

    /* ---------- langs het veld ---------- */
    function mast(x, z, h, m){
      var r = eenh([-x, 0, -z]), hk = Math.atan2(r[0], r[2]); op3(x, z, hk, function(){
        blok(0, 0, 0, m * 0.32, 0.5, m * 0.32, BETON); buis([0, 0.4, 0], [0, h, 0], m * 0.17, STAAL, -0.3, m * 0.09, 10);
        var b = m, hb = m * 0.72; vlak([-b, h - hb, 0.1], [b, h - hb, 0.1], [b, h + hb, 0.65], [-b, h + hb, 0.65], INKT, [0, -0.3, 1]); vlak([-b, h - hb, -0.25], [b, h - hb, -0.25], [b, h + hb, 0.3], [-b, h + hb, 0.3], STAAL, [0, 0.3, -1]); vlak([-b, h + hb, 0.65], [b, h + hb, 0.65], [b, h + hb, 0.3], [-b, h + hb, 0.3], STAAL, [0, 1, 0]); [-0.9, -0.3, 0.3, 0.9].forEach(function(t){ var e = 0.07 * b; vlak([t * b - e, h - hb, -0.31], [t * b + e, h - hb, -0.31], [t * b + e, h + hb, 0.24], [t * b - e, h + hb, 0.24], INKT, [0, 0.3, -1]); e = t * hb; vlak([-b, h + e - 0.07 * b, 0.27 * t - 0.03], [b, h + e - 0.07 * b, 0.27 * t - 0.03], [b, h + e + 0.07 * b, 0.27 * t + 0.02], [-b, h + e + 0.07 * b, 0.27 * t + 0.02], INKT, [0, 0.3, -1]); }); [-1, 1].forEach(function(t){ vlak([t * b, h - hb, 0.1], [t * b, h - hb, -0.25], [t * b, h + hb, 0.3], [t * b, h + hb, 0.65], STAAL, [t, 0, 0]); }); vlak([-b, h - hb, 0.1], [b, h - hb, 0.1], [b, h - hb, -0.25], [-b, h - hb, -0.25], STAAL, [0, -1, 0]);
        for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++){ var cx = (i - 1.5) * b * 0.48, cy = (j - 1) * hb * 0.62, rr = b * 0.17, zz = 0.42 + cy / hb * 0.275; vlak([cx - rr, h + cy - rr, zz - 0.02], [cx + rr, h + cy - rr, zz - 0.02], [cx + rr, h + cy + rr, zz + 0.08], [cx - rr, h + cy + rr, zz + 0.08], WIT, [0, -0.3, 1], 1); } });
    }
    function vlag(x, z, h, k, m){ buis([x, 0, z], [x, h, z], 0.09, ROOM, 0, 0.06, 8); bol(x, h + 0.08, z, 0.16, 0.16, 0.16, hex('#EA9836'), 0); var i, N = 5, w = 2.9 * m, hv = 1.8 * m; for (i = 0; i < N; i++) (function(a, b){ var g = function(f){ return Math.sin(f * 5.2 + x) * 0.34 * f * m; }; [1, -1].forEach(function(t){ vlak([x + a * w, h - 0.15 - hv - a * 0.25, z + g(a)], [x + b * w, h - 0.15 - hv - b * 0.25, z + g(b)], [x + b * w, h - 0.15 - b * 0.25, z + g(b)], [x + a * w, h - 0.15 - a * 0.25, z + g(a)], k, [0, 0, t], 0.72, 0.95); }); })(i / N, (i + 1) / N); }
    function lamp(x, z){ buis([x, 0, z], [x, 4.4, z], 0.1, INKT, 0, 0.06, 6); buis([x, 0, z], [x, 0.4, z], 0.2, INKT, 0, 0.16, 6); bol(x, 4.6, z, 0.34, 0.34, 0.34, hex('#FFF1D6'), 0, 0.85); }
    function bank(x, z, h){ op3(x, z, h, function(){ [-0.8, 0.8].forEach(function(t){ blok(t, 0, 0, 0.07, 0.45, 0.25, INKT); }); blok(0, 0.45, 0, 1.1, 0.09, 0.3, hex('#EA9836')); blok(0, 0.72, -0.3, 1.1, 0.34, 0.04, hex('#EA9836')); }); }
    var BOMEN = [], AUTOS = [], BK = ['#7F9FE8', '#F2A18C', '#A9C0F5', '#F7C3B2', '#EDB066', '#94AFEF'].map(hex);
    function boom(x, z, m, soort, ki){
      var k = maal(BK[ki % 6], 0.97 + rnd() * 0.1), st = hex('#7A6482'); BOMEN.push([x, z, m * (soort === 2 ? 0.7 : 1)]);
      buis([x, 0, z], [x, m * 1.35, z], m * 0.11, st, 0, m * 0.07, 6);
      if (soort === 1){ [[0.75, 1.02, 1.7], [1.5, 0.8, 1.5], [2.25, 0.55, 1.35]].forEach(function(e){ buis([x, m * e[0], z], [x, m * (e[0] + e[2]), z], m * e[1], k, 0.2, 0.02, 10); buis([x, m * e[0], z], [x, m * e[0] + 0.02, z], m * e[1], maal(k, 0.6), 0, 0.02, 10); }); }
      else if (soort === 2) bol(x, m * 2.3, z, m * 0.62, m * 1.75, m * 0.62, k, 0.05, 0.22);
      else { var a = rnd() * 6; bol(x, m * 2, z, m * 0.95, m * 0.9, m * 0.95, k, 0.06, 0.22); bol(x + Math.cos(a) * m * 0.55, m * 1.6, z + Math.sin(a) * m * 0.55, m * 0.62, m * 0.56, m * 0.62, maal(k, 0.96), 0.06, 0.22); bol(x - Math.cos(a) * m * 0.5, m * 1.75, z - Math.sin(a) * m * 0.45, m * 0.58, m * 0.54, m * 0.58, maal(k, 1.03), 0.06, 0.22); }
    }
    function auto(x, z, h, k){ AUTOS.push([x, z]); op3(x, z, h, function(){ pers([[-2.05, 0.32], [2.0, 0.32], [2.12, 0.62], [1.95, 0.86], [0.95, 1.0], [-1.95, 1.02], [-2.14, 0.74]], -0.88, 0.88, k, -0.35); pers([[-1.75, 1.0], [0.98, 1.0], [0.3, 1.46], [-1.3, 1.48]], -0.76, 0.76, hex('#26336E'), -0.8); blok(-0.5, 1.46, 0, 0.8, 0.07, 0.7, k, -0.35); [-1.25, 1.3].forEach(function(a){ [-1, 1].forEach(function(t){ buis([a, 0.33, t * 0.6], [a, 0.33, t * 0.92], 0.34, hex('#1B2347'), 0, 0.34, 10, true); }); }); [-0.6, 0.6].forEach(function(t){ blok(2.02, 0.6, t, 0.06, 0.14, 0.2, WARM, 0.8); blok(-2.1, 0.7, t, 0.05, 0.14, 0.2, hex('#F26749'), 0.4); }); }); }
    function bus(x, z, h){ AUTOS.push([x - 2.4, z], [x + 2.4, z]); op3(x, z, h, function(){ pers([[-5.8, 0.4], [5.7, 0.4], [5.9, 0.9], [5.7, 2.9], [5.4, 3.15], [-5.7, 3.15], [-5.9, 2.9]], -1.25, 1.25, BAND, -0.35); [-1, 1].forEach(function(t){ for (var i = 0; i < 7; i++) vlak([-5.3 + i * 1.45, 1.55, t * 1.27], [-4 + i * 1.45, 1.55, t * 1.27], [-4 + i * 1.45, 2.7, t * 1.27], [-5.3 + i * 1.45, 2.7, t * 1.27], hex('#26336E'), [0, 0, t], -0.9, 1); blok(0, 0.95, t * 1.26, 5.75, 0.22, 0.02, ROOM); [-3.8, 3.8].forEach(function(a){ buis([a, 0.48, t * 0.9], [a, 0.48, t * 1.3], 0.48, hex('#1B2347'), 0, 0.48, 12, true); }); }); vlak([5.83, 1.4, -1.1], [5.83, 1.4, 1.1], [5.74, 2.8, 1.1], [5.74, 2.8, -1.1], hex('#26336E'), [1, 0, 0], -0.9, 1); }); }
    function hek(x0, z0, x1, z1, h, k, st){ var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / (st || 3))), i; op3((x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), function(){ for (i = 0; i <= n; i++) buis([-L / 2 + L * i / n, 0, 0], [-L / 2 + L * i / n, h, 0], 0.075, k, 0, 0.075, 6, true); [h * 0.5, h * 0.9].forEach(function(y){ buis([-L / 2, y, 0], [L / 2, y, 0], 0.05, k, 0, 0.05, 6); }); }); }

    stappen.push(function(){
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function(h){ var x = h[0] * GX, z = h[1] * 32; buis([x, 0, z], [x, 1.7, z], 0.05, ROOM, 0, 0.04, 6); [1, -1].forEach(function(t){ vlak([x, 1.68, z], [x - h[0] * 0.42, 1.6, z + 0.1], [x - h[0] * 0.42, 1.25, z + 0.1], [x, 1.25, z], A, [0, 0, t], 0.2, 1); vlak([x - h[0] * 0.42, 1.6, z + 0.1], [x - h[0] * 0.8, 1.55, z - 0.02], [x - h[0] * 0.8, 1.22, z - 0.02], [x - h[0] * 0.42, 1.25, z + 0.1], A, [0, 0, t], 0.2, 1); }); });
      /* de dug-outs en de spelerstunnel, aan de overkant van de hoofdingang */
      [-1, 1].forEach(function(t){ op3(t * 11, -LZ - 1.75, 0, function(){ blok(0, 0, -0.62, 3.6, 2, 0.06, BAND, 0.05); vlak([-3.7, 2.05, -0.7], [3.7, 2.05, -0.7], [3.7, 2.25, 0.55], [-3.7, 2.25, 0.55], ROOM, [0, 1, 0]); vlak([-3.7, 1.95, -0.7], [3.7, 1.95, -0.7], [3.7, 2.15, 0.55], [-3.7, 2.15, 0.55], BETON, [0, -1, 0]); vlak([-3.7, 2.15, 0.55], [3.7, 2.15, 0.55], [3.7, 2.25, 0.55], [-3.7, 2.25, 0.55], BAND, [0, 0, 1]); [-1, 1].forEach(function(e){ blok(e * 3.62, 0, 0, 0.05, 2.05, 0.6, hex('#8FB0F6'), -0.8); }); for (var i = 0; i < 7; i++){ blok(-2.7 + i * 0.9, 0.32, -0.2, 0.36, 0.14, 0.28, INKT); blok(-2.7 + i * 0.9, 0.46, -0.46, 0.36, 0.6, 0.06, i % 2 ? BAND : INKT); } }); });
      op3(0, -LZ - 2.6, 0, function(){ vlak([-2.3, 0, 0.12], [2.3, 0, 0.12], [2.3, 2.7, 0.12], [-2.3, 2.7, 0.12], hex('#0B1136'), [0, 0, 1], 0, 0.7); [-1, 1].forEach(function(t){ blok(t * 2.55, 0, -1.6, 0.25, 3, 1.85, BETON); }); blok(0, 2.7, -1.6, 2.8, 0.5, 1.95, BAND, 0.1); [-1, 1].forEach(function(t){ blok(t * 2.2, 0, 1, 0.05, 2.3, 0.8, hex('#8FB0F6'), -0.8); }); vlak([-2.35, 2.3, 1.85], [2.35, 2.3, 1.85], [2.35, 2.62, 0.2], [-2.35, 2.62, 0.2], ROOM, [0, 1, 0]); vlak([-2.35, 2.2, 1.85], [2.35, 2.2, 1.85], [2.35, 2.52, 0.2], [-2.35, 2.52, 0.2], BETON, [0, -1, 0]); vlak([-2.35, 2.2, 1.85], [2.35, 2.2, 1.85], [2.35, 2.32, 1.85], [-2.35, 2.32, 1.85], BAND, [0, 0, 1], 0.2); });
      /* de doelen */
      [-1, 1].forEach(function(s){ var x = s * GX, r = 0.1, W = WIT, K = hex('#DCE4FA'); [-1, 1].forEach(function(t){ buis([x, 0, t * DOELB], [x, DOELH, t * DOELB], r, W, 0.55, r, 14); bol(x, DOELH, t * DOELB, r, r, r, W, 0, 0.55); buis([x, DOELH, t * DOELB], [x + s * 1.4, DOELH, t * DOELB], 0.035, K, 0.1, 0.035, 8); buis([x + s * 1.4, DOELH, t * DOELB], [x + s * DIEP, 0, t * DOELB], 0.035, K, 0.1, 0.035, 8); buis([x, 0.03, t * DOELB], [x + s * DIEP, 0.03, t * DOELB], 0.04, K, 0.1, 0.04, 8); }); buis([x, DOELH, -DOELB], [x, DOELH, DOELB], r, W, 0.55, r, 14); buis([x + s * DIEP, 0.03, -DOELB], [x + s * DIEP, 0.03, DOELB], 0.04, K, 0.1, 0.04, 8); });
      /* de borden */
      [['n', 0, -LZ - 1.25, 12, 105, 0], ['z', 0, LZ + 1.25, 12, 105, PI], ['o', LX + 1.25, 0, 8, 68, -PI / 2], ['w', -LX - 1.25, 0, 8, 68, PI / 2]].forEach(function(b, bi){ op3(b[1], b[2], b[5], function(){ var i, l = b[4] / b[3]; for (i = 0; i < b[3]; i++){ var x0 = -b[4] / 2 + i * l, x1 = x0 + l; if (b[0] === 'n' && x1 > -16 && x0 < 16) continue; blok((x0 + x1) / 2, 0, -0.1, l / 2, 1.06, 0.08, hex('#8C99D2')); tekst([x0 + 0.03, 0.03, 0], [x1 - 0.03, 0.03, 0], [x1 - 0.03, 1.04, 0], [x0 + 0.03, 1.04, 0], 1 + (i + bi) % 4, 0, 1, WIT, KRANT ? 0.75 : 0.25); } }); });
      /* licht: vanaf niveau 6 hangen de lampen onder het dak */
      if (niv === 1) [-1, 1].forEach(function(t){ mast(t * 30, LZ + 5.2, 12, 1.3); });
      if (niv === 2) [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function(t){ mast(t[0] * 32, t[1] > 0 ? LZ + 5.2 : -LZ - M.wand - 1.6, 16, 1.7); });
      /* een eigen lijst: een mast die voor het stadion staat, lost op */
      lijst = uit.ixM; if (niv >= 3 && niv <= 5) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function(t){ var d = (M.wand + (niv === 5 ? 6 : 2.6)) * 0.707, x = t[0] * (LX + d), z = t[1] * (LZ + d); mast(x, z, [0, 0, 0, 20, 29, 41][niv], [0, 0, 0, 2.3, 3, 4][niv]); }); lijst = uit.ix;
      /* schermen */
      var sb = [0, 0, 5, 6, 5, 6.5, 8, 10][niv], sh = sb * 0.42;
      if (niv >= 2) (niv === 2 ? [1] : [-1, 1]).forEach(function(t){ var d = niv <= 3 ? M.wand + (niv === 2 ? -4 : 0.4) : M.dak.over + 1.4, y1 = niv === 2 ? 7.6 : niv === 3 ? M.H + 5.6 : dakY(M, d) - M.dak.dik - (KRANT ? 1.6 : 0.7), y0 = y1 - 2 * sh; op3(t * (LX + d), niv === 2 ? -20 : 0, -t * PI / 2, function(){ blok(0, y0, -0.35, sb, 2 * sh, 0.3, INKT); [-0.6, 0.6].forEach(function(e){ if (niv <= 3) buis([e * sb, niv === 2 ? 0 : M.H - 1, -0.4], [e * sb, y0 + 0.2, -0.4], 0.16, STAAL, 0, 0.16, 8); else buis([e * sb, y1 - 0.1, -0.3], [e * sb, y1 + 1.4, -0.3], 0.1, STAAL, 0, 0.1, 6); }); vlak([-sb + 0.25, y0 + 0.25, 0], [sb - 0.25, y0 + 0.25, 0], [sb - 0.25, y1 - 0.25, 0], [-sb + 0.25, y1 - 0.25, 0], v3(A, INKT, 0.55), [0, 0, 1], 0.7, 1); vlak([-sb + 0.25, y0 + 0.25, 0.04], [sb - 0.25, y0 + 0.25, 0.04], [sb - 0.25, y0 + 0.6, 0.04], [-sb + 0.25, y0 + 0.6, 0.04], B, [0, 0, 1], 0.8, 1); if (o.logo) schildOp(0, y0 + sh * 1.32, 0.08, sh * 1.05); naamOp(0, y0 + (o.logo ? sh * 0.55 : sh), 0.08, sb * 1.7, ROOM, 1); });
        /* de achterkant */
        if (niv <= 3) op3(t * (LX + d), niv === 2 ? -20 : 0, t * PI / 2, function(){ blok(0, y0 + 0.3, 0.6, sb - 0.35, 2 * sh - 0.6, 0.1, v3(A, INKT, 0.55)); [-1, -0.5, 0.5, 1].forEach(function(e){ blok(e * (sb - 0.2), y0, 0.7, 0.14, 2 * sh, 0.14, STAAL); if (niv === 2 && e * e < 1) buis([e * sb, 0, 4], [e * sb, y0 + sh, 0.8], 0.13, STAAL, 0, 0.13, 8); }); [0, 2 * sh - 0.26].forEach(function(y){ blok(0, y0 + y, 0.7, sb, 0.26, 0.12, STAAL); }); schildOp(0, y0 + sh, 0.75, sh * 1.3); }); });
    });

    /* ---------- de hoofdingang ---------- */
    var Z0 = LZ + (niv <= 2 ? 12 : M.wand), IN = [0, 0, 0, { b: 9.5, h: 8, d: 3.4, t: 3, g: 0 }, { b: 14, h: 11.2, d: 5, t: 4, g: 0 }, { b: 21, h: 15.6, d: 7, t: 6, g: 0 }, { b: 25, h: 17.5, d: 8.5, t: 7, g: 3 }, { b: 30, h: 13, d: 13, t: 9, g: 5.6 }][niv], PLEIN = niv <= 2 ? Z0 + 3 : Z0 + IN.d + 4 + IN.t * 0.5;
    function kassa(x, z, h, t){ op3(x, z, h, function(){ blok(0, 0, 0, 1.9, 0.25, 1.5, BETON); blok(0, 0.25, 0, 1.7, 2.5, 1.3, ROOM); pers([[-2.1, 2.75], [2.1, 2.75], [0, 3.75]], -1.6, 1.6, BAND, 0); vlak([-1.2, 1.15, 1.33], [1.2, 1.15, 1.33], [1.2, 2.15, 1.33], [-1.2, 2.15, 1.33], WARM, [0, 0, 1], 0.45, 1); blok(0, 1.02, 1.45, 1.35, 0.1, 0.22, hex('#EA9836')); [-0.4, 0.4].forEach(function(e){ blok(e, 1.15, 1.35, 0.03, 1, 0.03, INKT); }); for (var i = 0; i < 6; i++) vlak([-1.5 + i * 0.5, 2.62, 1.32], [-1 + i * 0.5, 2.62, 1.32], [-1 + i * 0.5, 2.25, 2.15], [-1.5 + i * 0.5, 2.25, 2.15], i % 2 ? ROOM : BAND, [0, 1, 0.4], 0.05, 1); tekst([-1, 2.85, 1.62], [1, 2.85, 1.62], [1, 3.3, 1.62], [-1, 3.3, 1.62], 5, 0, 0.5, ROOM, 0.4); }); }
    function poortHek(x, h, n, k){ /* een open hek van staande spijlen, scharnierend aan de poortpaal */ op3(x, Z0, h, function(){ for (var i = 0; i <= n; i++) buis([i * 0.36 + 0.2, 0.15, 0], [i * 0.36 + 0.2, 1.9 + 0.35 * Math.sin(i / n * PI / 2), 0], 0.035, k, 0, 0.035, 5); [0.3, 1.6].forEach(function(y){ buis([0.1, y, 0], [n * 0.36 + 0.3, y, 0], 0.05, k, 0, 0.05, 6); }); }); }
    if (niv <= 2 || !o.binnen) stappen.push(function(){
      if (niv <= 2){
        /* niveau 1 en 2: een poort met de clubnaam, een kassa en een hek */
        var pb = niv === 1 ? 5.2 : 7, ph = niv === 1 ? 5.8 : 7.6, sB = niv === 1 ? 12 : 16, HK = niv === 1 ? ROOM : INKT;
        [-1, 1].forEach(function(t){ var x = t * pb; blok(x, 0, Z0, 0.7, 0.5, 0.7, BETON); blok(x, 0.5, Z0, 0.52, ph - 0.5, 0.52, niv === 1 ? hex('#F2A18C') : BAND); blok(x, ph, Z0, 0.72, 0.22, 0.72, ROOM); bol(x, ph + 0.62, Z0, 0.4, 0.4, 0.4, hex('#FFF1D6'), 0, 0.8); if (niv === 2) [1.7, 3.1, 4.5].forEach(function(y){ blok(x, y, Z0, 0.57, 0.14, 0.57, ROOM); }); });
        var sh2 = sB / 8, ys = ph - 0.35 - sh2; blok(0, ys, Z0, pb - 0.4, sh2 + 0.5, 0.2, INKT); blok(0, ys + sh2 + 0.5, Z0, pb - 0.3, 0.16, 0.3, BAND, 0.1); [1, -1].forEach(function(t){ op3(0, Z0, t > 0 ? 0 : PI, function(){ naamOp(0, ys + sh2 / 2 + 0.25, 0.24, Math.min(sB, 2 * pb - 1.2), ROOM, 0.7); if (o.logo){ schildOp(0, ph + 1.75, 0.18, 2.3); } }); }); if (o.logo) buis([0, ph + 0.3, Z0], [0, ph + 0.8, Z0], 0.12, STAAL, 0, 0.12, 6);
        poortHek(-pb + 0.5, 1.15, niv === 1 ? 10 : 14, HK); poortHek(pb - 0.5, PI - 1.15, niv === 1 ? 10 : 14, HK);
        hek(-58, Z0, -pb - 0.8, Z0, 1.5, HK, 2.6); hek(pb + 4.9, Z0, 60, Z0, 1.5, HK, 2.6); hek(pb + 0.8, Z0, pb + 1.2, Z0, 1.5, HK, 1);
        kassa(pb + 3, Z0 - 0.2, 0); if (niv === 2) kassa(-pb - 3, Z0 + 1.7, 0);
        if (niv === 2){ [-1, 1].forEach(function(t){ vlag(t * 13.5 - 1, Z0 + 4, 7.5, t < 0 ? A : B, 0.9); }); }
        [-1, 1].forEach(function(t){ lamp(t * 4.9, Z0 + 8); lamp(t * 4.9, Z0 + 20); bank(t * 5.6, Z0 + 14, -t * PI / 2); if (niv === 1) for (var i = 0; i < 5; i++) bol(t * (16 + i * 2.1), 0.5, Z0 + 1.6, 1.25, 0.8, 0.8, BK[5], 0.05); else for (i = 0; i < 9; i++) bol(t * (16 + i * 2.1), 0.55, Z0 + 1.6, 1.25, 0.9, 0.8, BK[i % 3 === 2 ? 3 : 0], 0.05); });
        rek(-15, Z0 + 6, niv === 1 ? 6 : 10);
        hek(-55, 37.4, -3, 37.4, 1.05, ROOM, 3.5); hek(3, 37.4, 55, 37.4, 1.05, ROOM, 3.5); hek(55.6, -36, 55.6, 37.4, 1.05, ROOM, 3.5); if (niv < 2) hek(-55.6, -36, -55.6, 37.4, 1.05, ROOM, 3.5);
        /* het clubhuis */
        op3(72, 8, -PI / 2, function(){ blok(0, 0, 0, 10.5, 0.3, 6.5, BETON); blok(0, 0.3, 0, 10, 3.5, 5, hex('#FFF3E8')); op3(72, 8, 0, function(){ pers([[-6, 3.8], [6, 3.8], [0, 7.1]], -10.6, 10.6, BAND, 0); pers([[-5, 3.75], [5, 3.75], [0, 6.5]], -10.68, 10.68, hex('#FFF3E8')); }); [-7.6, -4.4, 4.4, 7.6].forEach(function(x){ blok(x, 1.2, 5.02, 1.25, 1.7, 0.05, ROOM); vlak([x - 1.1, 1.35, 5.1], [x + 1.1, 1.35, 5.1], [x + 1.1, 2.75, 5.1], [x - 1.1, 2.75, 5.1], GLAS, [0, 0, 1], -0.9, 1); }); vlak([-1.7, 0.3, 5.06], [1.7, 0.3, 5.06], [1.7, 2.9, 5.06], [-1.7, 2.9, 5.06], WARM, [0, 0, 1], 0.5, 1); blok(0, 0.3, 5.1, 0.05, 2.6, 0.04, INKT); for (var i = 0; i < 12; i++) vlak([-9.6 + i * 1.6, 3.5, 5], [-8 + i * 1.6, 3.5, 5], [-8 + i * 1.6, 3, 6.9], [-9.6 + i * 1.6, 3, 6.9], i % 2 ? ROOM : BAND, [0, 1, 0.3], 0.05, 1); [-6, 0.2, 6].forEach(function(x){ buis([x, 0, 10], [x, 2.7, 10], 0.05, ROOM, 0, 0.05, 6); buis([x, 2.4, 10], [x, 3.1, 10], 1.7, x ? BAND : hex('#EA9836'), 0, 0.05, 10); buis([x, 0, 10], [x, 0.75, 10], 0.09, INKT, 0, 0.09, 6); buis([x, 0.75, 10], [x, 0.82, 10], 0.75, ROOM, 0, 0.75, 12, true); }); });
        return;
      }
      /* vanaf niveau 3: een gebouw tegen de tribune */
      op3(0, Z0, 0, function(){
        var b = IN.b, H = IN.h, dz = IN.d, gb = IN.g, st = IN.t, p = st * 0.17, terras = 4, top = function(x){ return H + gb * (1 - Math.pow(x / b, 2)); }, n = Math.round(b / 1.3), i, j, K = KRANT ? BOOG : BAND, diepA = niv === 7 ? -6 : -1.2;
        /* het bordes */
        for (i = 0; i < st; i++) blok(0, i * 0.17, (dz + terras + (st - i) * 0.5) / 2 - 0.5, b * 0.82 + (st - i) * 0.5, 0.17, (dz + terras + (st - i) * 0.5) / 2 + 0.5, i % 2 ? hex('#F3E8DD') : ROOM);
        [-1, 1].forEach(function(t){ if (niv >= 5) { var x = t * b * 0.26; for (var e = 0; e < 2; e++) buis([x, p * (1 - e), dz + terras + 0.3 + e * st * 0.5], [x, p * (1 - e) + 1, dz + terras + 0.3 + e * st * 0.5], 0.05, INKT, 0, 0.05, 6); buis([x, p + 1, dz + terras + 0.3], [x, 1, dz + terras + 0.3 + st * 0.5], 0.05, INKT, 0, 0.05, 6); } });
        var V0 = p + 3.3, vd = 3.1;
        for (i = 0; i < n; i++){
          var x0 = -b + 2 * b * i / n, x1 = -b + 2 * b * (i + 1) / n, xm = (x0 + x1) / 2, deur = Math.abs(xm) < b * (niv <= 4 ? 0.62 : 0.55), t0 = top(x0), t1 = top(x1);
          vlak([x0, p, dz], [x1, p, dz], [x1, V0, dz], [x0, V0, dz], deur ? WARM : GLAS, [0, 0, 1], deur ? 0.6 : -0.9, 0.95);
          if (deur){ blok(x0, p, dz + 0.1, 0.13, 3.3, 0.1, INKT); blok(xm, p, dz + 0.08, (x1 - x0) / 2, 0.3, 0.05, hex('#C98A4B')); blok(xm, p, dz + 0.04, 0.05, 2.5, 0.09, INKT); blok(xm, p + 2.5, dz + 0.04, (x1 - x0) / 2, 0.14, 0.1, INKT); [-0.22, 0.22].forEach(function(e){ blok(xm + e, p + 0.95, dz + 0.14, 0.035, 0.6, 0.03, ROOM); }); }
          for (j = 0; V0 + j * vd < Math.max(t0, t1); j++){ var y0 = V0 + j * vd, a0 = Math.min(t0, y0 + vd), a1 = Math.min(t1, y0 + vd), wrm = (i * 5 + j * 7) % 13 < 2; if (a0 <= y0 && a1 <= y0) break; vlak([x0, Math.min(y0, a0), dz], [x1, Math.min(y0, a1), dz], [x1, a1, dz], [x0, a0, dz], wrm ? WARM : maal(GLAS, 0.95 + 0.1 * ((i + j) % 2)), [0, 0, 1], wrm ? 0.4 : -0.95, 0.95); }
          blok(x0, p, dz + 0.05, 0.06, t0 - p, 0.09, niv >= 6 ? ROOM : INKT);
          /* de rand langs de bovenkant en het dak erachter */
          var bd = niv >= 6 ? 1.5 : 1.1, uitz = niv >= 6 ? 1.6 : 0.6; vlak([x0, t0 - 0.1, dz + uitz], [x1, t1 - 0.1, dz + uitz], [x1, t1 + bd, dz + uitz], [x0, t0 + bd, dz + uitz], K, [0, 0, 1], 0.12, 1); vlak([x0, t0 - 0.1, dz], [x1, t1 - 0.1, dz], [x1, t1 - 0.1, dz + uitz], [x0, t0 - 0.1, dz + uitz], maal(K, 0.8), [0, -1, 0], 0.2); t0 += bd; t1 += bd;
          if (niv < 7){ vlak([x0, t0, dz + uitz], [x1, t1, dz + uitz], [x1, t1, diepA], [x0, t0, diepA], hex('#C3D0F6'), [0, 1, 0]); continue; }
          /* niveau 7: het dak loopt in panelen tot in de schaal, met een kraag over de naad */
          var q0 = uitS(t0) - 0.3, q1 = uitS(t1) - 0.3, rij = function(e, y){ return [[x0, t0 + y, lerp(dz + uitz, q0, e)], [x1, t1 + y, lerp(dz + uitz, q1, e)]]; }; for (j = 0; j < 5; j++){ var r0 = rij(j / 5, 0), r1 = rij((j + 1) / 5, 0); vlak(r0[0], r0[1], r1[1], r1[0], v3(v3(SCHIL, ROOM, 0.1), KOEL, (i + j) % 2 * (LICHT ? 0.2 : 0.1)), [0, 1, 0], -0.35); }
          [[0, 0.09], [0.84, 1]].forEach(function(e){ var a = rij(e[0], 0.35), c = rij(e[1], 0.35), f = rij(e[0], 0); vlak(a[0], a[1], c[1], c[0], KRAAG, [0, 1, 0]); vlak(a[0], a[1], f[1], f[0], KRAAG, [0, 0, 1]); a = rij(e[1], 0); if (!e[0]) vlak(c[0], c[1], a[1], a[0], KRAAG, [0, 0, -1]); });
        }
        for (j = 0; V0 + j * vd < H; j++) blok(0, V0 + j * vd - 0.14, dz + 0.06, b, 0.28, 0.1, niv >= 6 ? ROOM : INKT);
        [-1, 1].forEach(function(t){ var x = t * b; vlak([x, 0, diepA], [x, 0, dz], [x, H + 1.1, dz], [x, H + 1.1, diepA], maal(GEVEL, 1.02), [t, 0, 0]); for (j = 0; V0 + j * vd + 2.2 < H; j++) vlak([x + t * 0.04, V0 + j * vd + 0.5, 0.6], [x + t * 0.04, V0 + j * vd + 0.5, dz - 0.8], [x + t * 0.04, V0 + j * vd + 2.3, dz - 0.8], [x + t * 0.04, V0 + j * vd + 2.3, 0.6], GLAS, [t, 0, 0], -0.9, 1); var pb = niv >= 6 ? 1.1 : 0.7; blok(x, 0, dz + 0.2, pb, H + (niv >= 6 ? 1.5 : 1.1), niv >= 6 ? 1.45 : 0.45, niv === 7 ? v3(SCHIL, KOEL, 0.12) : BETON); });
        /* de luifel */
        var lb = b * (niv <= 4 ? 0.74 : 0.66), ld = niv <= 3 ? 2.6 : niv === 4 ? 3.4 : 4.6, ly = V0 + 0.15; blok(0, ly, dz + ld / 2, lb, 0.32, ld / 2, ROOM); vlak([-lb, ly + 0.02, dz + ld + 0.03], [lb, ly + 0.02, dz + ld + 0.03], [lb, ly + 0.52, dz + ld + 0.03], [-lb, ly + 0.52, dz + ld + 0.03], K, [0, 0, 1], 0.15, 1); [-1, 1].forEach(function(t){ vlak([t * (lb + 0.03), ly + 0.02, dz], [t * (lb + 0.03), ly + 0.02, dz + ld], [t * (lb + 0.03), ly + 0.52, dz + ld], [t * (lb + 0.03), ly + 0.52, dz], K, [t, 0, 0], 0.15, 1); }); vlak([-lb + 0.3, ly - 0.02, dz + 0.3], [lb - 0.3, ly - 0.02, dz + 0.3], [lb - 0.3, ly - 0.02, dz + ld - 0.3], [-lb + 0.3, ly - 0.02, dz + ld - 0.3], WARM, [0, -1, 0], 0.7, 1);
        var kn = niv === 3 ? 2 : niv === 4 ? 4 : 6; for (i = 0; i < kn; i++) buis([-lb + 0.6 + (2 * lb - 1.2) * i / (kn - 1), p, dz + ld - 0.45], [-lb + 0.6 + (2 * lb - 1.2) * i / (kn - 1), ly, dz + ld - 0.45], niv >= 5 ? 0.17 : 0.13, niv >= 6 ? ROOM : INKT, 0, niv >= 5 ? 0.17 : 0.13, 10);
        var nb = niv === 3 ? 14 : niv === 4 ? 20 : niv === 5 ? 28 : niv === 6 ? 33 : 34, nh = nb / 8, ny = niv <= 4 ? H - 0.35 - nh / 2 : niv === 5 ? H - 0.6 - nh / 2 : H - 0.2 - nh / 2 + (niv === 7 ? -1.2 : 0.4), zb = dz + 0.35; blok(0, ny - nh * 0.56, dz + 0.17, nb / 2 + 0.4, nh * 1.12, 0.15, INKT); naamOp(0, ny, zb, nb, ROOM, 0.85);
        if (o.logo){ if (niv <= 4){ var lm = niv === 3 ? 3 : 3.8; blok(0, H + 0.9, dz + 0.1, 0.5, 0.6, 0.2, STAAL); schildOp(0, H + 1.2 + lm / 2, dz + 0.45, lm); op3(0, Z0, PI, function(){ schildOp(0, H + 1.2 + lm / 2, -dz + 0.1, lm); }); } else { var on = ly + 0.8, bo = niv === 7 ? top(0) - 0.6 : ny - nh * 0.6, bl = niv === 7 ? ny + nh * 0.62 : on, l2 = bo - bl - 0.4; if (niv === 7){ schildOp(0, (bo + bl) / 2, dz + 0.5, l2 * 1.0); } else schildOp(0, (bl + bo) / 2, dz + 0.5, l2); } }
        /* kleine poortjes naast het gebouw */
        [-1, 1].forEach(function(t){ for (var e = 0; e < (niv >= 5 ? 3 : 2); e++){ var x = t * (b + 5 + e * 6.5); var zg = niv === 7 ? 1.2 : 0; blok(x, 0, 0.4 + zg / 2, 1.7, 3.1, 0.45 + zg / 2, BETON); vlak([x - 1.3, 0, 0.88 + zg], [x + 1.3, 0, 0.88 + zg], [x + 1.3, 2.4, 0.88 + zg], [x - 1.3, 2.4, 0.88 + zg], WARM, [0, 0, 1], 0.5, 0.9); blok(x, 0, 0.9 + zg, 0.04, 2.4, 0.04, INKT); blok(x, 3.1, 0.9 + zg, 1.9, 0.22, 1, K, 0.1);  [-0.95, -0.3, 0.35, 1].forEach(function(q){ blok(x + q, 0, 3 + zg, 0.09, 1, 0.42, INKT); buis([x + q, 0.8, 3 + zg], [x + q + 0.42, 0.8, 3 + zg], 0.035, STAAL, 0, 0.035, 5); }); } });
      });
      plein();
    });
    function rek(x, z, n){ op3(x, z, 0, function(){ for (var i = 0; i < n; i++){ var a = -i * 0.75, j; for (j = 0; j < 6; j++){ var h0 = j / 6 * PI, h1 = (j + 1) / 6 * PI; buis([a, Math.sin(h0) * 0.85, Math.cos(h0) * 0.45], [a, Math.sin(h1) * 0.85, Math.cos(h1) * 0.45], 0.04, STAAL, -0.3, 0.04, 5); } } }); }
    /* het supportersplein */
    function plein(){
      var z = PLEIN, i, nv2 = [0, 0, 0, 2, 3, 4, 5, 6][niv], b = IN.b;
      [-1, 1].forEach(function(t){
        for (i = 0; i < nv2; i++) vlag(t * (b * 0.82 + 5.5 + i * 4.2) - 1.4, z + 1.5, 8 + niv * 0.5, i % 2 ? B : A, 1 + niv * 0.05);
        for (i = 0; i < (niv >= 5 ? 3 : 2); i++){ lamp(t * 7.5, z + 5 + i * 9); bank(t * 8, z + 9.5 + i * 9, -t * PI / 2); }
        for (i = 0; i < (niv >= 6 ? 4 : niv >= 4 ? 3 : 2); i++){ var x = t * 13, zz = z + 6 + i * 6.5; blok(x, 0, zz, 1.5, 0.6, 1.5, ROOM); blok(x, 0.55, zz, 1.3, 0.08, 1.3, hex('#7A6482')); boom(x, zz, 1.35, niv >= 6 ? 2 : 0, niv >= 6 ? 0 : i + (t > 0 ? 1 : 0)); }
      });
      rek(30, z + 5, niv >= 5 ? 14 : 9); if (niv >= 5) rek(30, z + 8.5, 14); if (niv >= 4) bus(-27, z + 9, 0.02); kassa(22.5, z + 14, -0.5); if (niv >= 6) kassa(-24, z + 17, 0.45);
    }
    /* niveau 4: trappenhuizen; niveau 6: ronde torens */
    if (niv === 4 || niv === 6) stappen.push(function(){
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function(t){
        if (niv === 4){ [[t[0] * (LX - 1.6), t[1] * (LZ + M.wand + 1), 0], [t[0] * (LX + M.wand + 1), t[1] * (LZ - 1.6), 1]].forEach(function(q){ var hh = M.dak.y + 2.6; blok(q[0], 0, q[1], 2.2, hh, 2.2, maal(GEVEL, 1.06)); blok(q[0], hh, q[1], 2.45, 0.9, 2.45, BAND, 0.1); [0, PI / 2, PI, -PI / 2].forEach(function(h){ op3(q[0], q[1], h, function(){ for (var y = 2.2; y < hh - 2.4; y += 2.9) vlak([-0.8, y, 2.23], [0.8, y, 2.23], [0.8, y + 2.1, 2.23], [-0.8, y + 2.1, 2.23], GLAS, [0, 0, 1], -0.9, 1); }); }); }); return; }
        var d = (M.wand + 1.6) * 0.707, x = t[0] * (LX + d), z = t[1] * (LZ + d), R = 4.6, hh = M.dak.y + 5.5, y, k = 0; buis([x, 0, z], [x, hh, z], R, GLAS, -0.9, R, 28); for (y = 0; y < hh - 0.6; y += 2.05, k++){ buis([x, y, z], [x, y + 0.75, z], R + 0.28, k % 4 === 2 ? BAND : ROOM, k % 4 === 2 ? 0.15 : 0, R + 0.28, 28); buis([x, y + 0.75, z], [x, y + 0.76, z], R + 0.28, BETON, 0, R - 0.1, 28); buis([x, y, z], [x, y - 0.01, z], R + 0.28, hex('#7384C6'), 0, R - 0.1, 28); }
        buis([x, hh, z], [x, hh + 1.5, z], R + 0.55, BAND, 0.2, R + 0.55, 28, true); buis([x, hh, z], [x, hh - 0.01, z], R + 0.55, INKT, 0, R - 0.2, 28); buis([x, hh + 1.5, z], [x, hh + 1.8, z], R - 0.8, WARM, 0.8, R - 0.8, 28, true); buis([x, hh + 1.5, z], [x, hh + 8, z], 0.12, ROOM, 0, 0.05, 6); [1, -1].forEach(function(e){ vlak([x, hh + 7.8, z], [x + 3.2, hh + 7.5, z + 0.3], [x + 3.2, hh + 5.7, z + 0.3], [x, hh + 6, z], t[0] * t[1] > 0 ? A : B, [0, 0, e], 0.2, 1); });
      });
    });

    var PX = -(niv <= 2 ? 40 : LX + 4), PZ = PLEIN + (niv <= 2 ? 7 : 6), PB = niv === 1 ? 22 : 30, PR = niv <= 2 ? 2 : 3, WEG = PZ + PR * 9.5 + 5;
    stappen.push(function(){
      var n, a, i, KA = ['#FBF6F1', '#F26749', '#204ECF', '#83A5F2', '#EA9836', '#14224C'].map(hex);
      for (n = 0; n < PR; n++) for (i = 0; i < Math.floor(PB / 3); i++) if (rnd() < 0.3 + niv * 0.09) auto(PX - 1.5 - i * 3, PZ + 3.6 + n * 9, PI / 2 + (rnd() < 0.5 ? PI : 0), KA[Math.floor(rnd() * 6)]);
      if (niv >= 5) [0, 1].forEach(function(e){ bus(PX - PB - 9, PZ + 6 + e * 5, 0); });
      var vrijD = M.wand + (niv >= 3 ? 11 : 5), vol = function(x, z, r){ return afst(x, z) < vrijD || (Math.abs(x) < (niv <= 2 ? 16 : 42) && z > 0 && z < WEG + 9) || (z > WEG - 6 && z < WEG + 6) || (x < PX + 3 && x > PX - PB - 18 && z > PZ - 4 && z < WEG) || (niv <= 2 && x > 54 && x < 90 && z > -8 && z < 24) || BOMEN.some(function(b){ return Math.hypot(b[0] - x, b[1] - z) < r; }); };
      for (n = 0; n < 60 && BOMEN.length < 74; n++){ a = rnd() * 2 * PI; var rr = 66 + rnd() * 62, cx = Math.cos(a) * rr * 1.2, cz = Math.sin(a) * rr, soort = Math.floor(rnd() * 3), ki = Math.floor(rnd() * 6), m = 2 + Math.floor(rnd() * 4); for (i = 0; i < m; i++){ var x = cx + (rnd() - 0.5) * 15, z = cz + (rnd() - 0.5) * 15; if (Math.hypot(x, z) > 140 || vol(x, z, 5)) continue; boom(x, z, 1.7 + rnd() * 1.1, soort, i === 2 ? ki + 1 : ki); } }
    });

    /* spullen van de intro */
    if (o.extra) stappen.push(function(){ o.extra({ blok: blok, buis: buis, bol: bol, vlak: vlak, pers: pers, op3: op3 }, M, Z0, PLEIN, WEG, BOMEN); });
    /* de grond */
    stappen.push(function(){
      var N = o.klein ? 1024 : 2048, c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), R = 170, s = N / 2 / R, w = niv >= 3 ? M.wand + 9 : 7, i, j;
      g.setTransform(s, 0, 0, s, N / 2, N / 2); g.fillStyle = '#B9CBF5'; g.fillRect(-R, -R, 2 * R, 2 * R);
      for (i = 0; i < 90; i++){ var vx = (rnd() - 0.5) * 2 * R, vz = (rnd() - 0.5) * 2 * R, vr = 8 + rnd() * 26, vg = g.createRadialGradient(vx, vz, 0, vx, vz, vr); vg.addColorStop(0, i % 3 ? 'rgba(160,184,240,.5)' : 'rgba(214,225,252,.6)'); vg.addColorStop(1, 'rgba(185,203,245,0)'); g.fillStyle = vg; g.fillRect(vx - vr, vz - vr, 2 * vr, 2 * vr); }
      for (i = 0; i < 5000; i++){ g.fillStyle = i % 2 ? 'rgba(130,158,226,.35)' : 'rgba(232,239,255,.4)'; g.fillRect((rnd() - 0.5) * 2 * R, (rnd() - 0.5) * 2 * R, 0.25 + rnd() * 0.4, 0.25); }
      function rond(x0, z0, x1, z1, r, kl, rand){ g.beginPath(); if (g.roundRect) g.roundRect(x0, z0, x1 - x0, z1 - z0, r); else g.rect(x0, z0, x1 - x0, z1 - z0); g.fillStyle = kl; g.fill(); if (rand){ g.strokeStyle = rand; g.lineWidth = 0.55; g.stroke(); } }
      function tegels(x0, z0, x1, z1, m, r){ g.save(); g.beginPath(); if (g.roundRect) g.roundRect(x0, z0, x1 - x0, z1 - z0, r || 0.01); else g.rect(x0, z0, x1 - x0, z1 - z0); g.clip(); var x, z; for (x = x0; x < x1; x += m) for (z = z0; z < z1; z += m) if (rnd() < 0.3){ g.fillStyle = rnd() < 0.5 ? 'rgba(234,152,54,.07)' : 'rgba(255,255,255,.45)'; g.fillRect(x, z, m, m); } g.strokeStyle = 'rgba(20,34,76,.075)'; g.lineWidth = 0.14; g.beginPath(); for (x = x0; x < x1; x += m){ g.moveTo(x, z0); g.lineTo(x, z1); } for (z = z0; z < z1; z += m){ g.moveTo(x0, z); g.lineTo(x1, z); } g.stroke(); g.restore(); }
      /* in de herhaling loopt het blauw rondom het veld door */
      if (o.binnen){ g.fillStyle = '#1D45BA'; g.fillRect(-R, -R, 2 * R, 2 * R); klaarG(); return; }
      var TEG = '#F6EADF', RND = '#D9CEDA', pb = niv <= 2 ? 6 : IN.b + 12, pz = niv <= 2 ? Z0 + 5 : WEG - 5;
      g.fillStyle = '#D9CEDA'; g.fillRect(-R, WEG - 4.6, 2 * R, 9.2); g.fillStyle = '#8E9CC9'; g.fillRect(-R, WEG - 3.6, 2 * R, 7.2); g.fillStyle = 'rgba(255,255,255,.85)'; for (i = -R; i < R; i += 7) g.fillRect(i, WEG - 0.12, 3.4, 0.24);
      rond(PX - PB - (niv >= 5 ? 18 : 3), PZ - 1.6, PX + 2, WEG - 3, 2, '#9AA8D3', RND); g.fillStyle = 'rgba(255,255,255,.75)'; for (j = 0; j < PR; j++) for (i = 0; i <= Math.floor(PB / 3); i++) g.fillRect(PX - i * 3 - 0.09, PZ + 0.9 + j * 9, 0.18, 5.2);
      if (niv <= 2) rond(-LX - 6, -LZ - (M.wand + 4), LX + 6, LZ + 6, 5, TEG, RND); else rond(-LX - w, -LZ - w, LX + w, LZ + w, w, TEG, RND);
      if (niv === 2) rond(-LX - M.wand - 4, -LZ - 6, -LX, LZ + 6, 4, TEG);
      rond(-pb, niv <= 2 ? LZ + 3 : LZ + w - 6, pb, WEG - 3.6, 3, TEG, RND); rond(PX - 8, PZ - 8, 0, PZ - 1.2, 2, TEG, RND); if (niv <= 2){ rond(3, 40, 62, 44, 1, TEG, RND); rond(57, -5, 66, 22, 1.5, TEG, RND); }
      tegels(-pb, niv <= 2 ? LZ + 3 : LZ + w - 6, pb, WEG - 3.6, 1.6, 3); if (niv >= 3) tegels(-LX - w, -LZ - w, LX + w, LZ + w, 2.2, w); else tegels(-LX - 6, -LZ - 10, LX + 6, LZ + 6, 2.2, 5);
      /* een loper in de clubkleur naar de deuren */
      var lz = niv <= 2 ? LZ + 4 : PLEIN - 1, lb = niv <= 2 ? 1.6 : 2 + niv * 0.35; g.globalAlpha = 0.8; g.fillStyle = 'rgb(' + BOOG.map(function(x){ return Math.round(x * 255); }) + ')'; g.fillRect(-lb, lz, 2 * lb, WEG - 3.6 - lz); g.globalAlpha = 1; g.fillStyle = 'rgba(251,246,241,.9)'; g.fillRect(-lb + 0.35, lz, 0.28, WEG - 3.6 - lz); g.fillRect(lb - 0.63, lz, 0.28, WEG - 3.6 - lz);
      /* zebrapad */ g.fillStyle = '#FFFFFF'; for (i = -4; i < 4; i++) g.fillRect(i * 1.2 + 0.25, WEG - 3.4, 0.7, 6.8); rond(-5, WEG + 4.6, 5, R, 0, TEG, RND);
      /* contactschaduw */
      if (niv >= 3){ g.strokeStyle = 'rgba(28,38,100,.05)'; for (i = 1; i < 9; i++){ g.lineWidth = i * 0.9; var q = M.wand; g.beginPath(); if (g.roundRect) g.roundRect(-LX - q, -LZ - q, 2 * (LX + q), 2 * (LZ + q), q); g.stroke(); } } else { g.fillStyle = 'rgba(28,38,100,.06)'; for (i = 1; i < 7; i++){ g.fillRect(-LX - i * 0.4, -LZ - M.wand - i * 0.4, 2 * LX + i * 0.8, M.wand); if (niv === 2) g.fillRect(-LX - M.wand - i * 0.4, -LZ - i * 0.4, M.wand, 2 * LZ + i * 0.8); } }
      BOMEN.concat(AUTOS.map(function(a){ return [a[0], a[1], 1.9]; })).forEach(function(b){ var r = b[2] * 0.95, bg = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], r); bg.addColorStop(0, 'rgba(32,42,108,.42)'); bg.addColorStop(1, 'rgba(32,42,108,0)'); g.fillStyle = bg; g.fillRect(b[0] - r, b[1] - r, 2 * r, 2 * r); });
      klaarG(); function klaarG(){ uit.grondPlaat = c; uit.GR = R; uit.VX = 56; uit.VZ = 37.5; }
    });

    /* alle letters in een plaat */
    stappen.push(function(){
      var c = document.createElement('canvas'); c.width = c.height = 1024; var g = c.getContext('2d'), naam = String(o.naam || '').toUpperCase().slice(0, 28), club = String(o.club || o.naam || 'Clubbaas').toUpperCase().slice(0, 28); g.textAlign = 'center'; g.textBaseline = 'middle';
      function zeg(t, x, y, b, m, k){ do { g.font = '700 ' + m + 'px Poppins, system-ui, sans-serif'; m -= 3; } while (g.measureText(t).width > b && m > 20); g.fillStyle = k; g.fillText(t, x, y); }
      function inkt(k){ return k[0] * 0.3 + k[1] * 0.59 + k[2] * 0.11 > 0.6 ? '#14224C' : '#FBF6F1'; }
      zeg(naam || 'STADION', 512, 70, 990, 100, '#FFFFFF');
      [['#14224C', 'CLUBBAAS', '#FBF6F1'], [o.k1 || '#204ECF', club, inkt(A)], ['#EA9836', 'SAMEN STERK', '#14224C'], [o.k2 || '#FBF6F1', 'HUP ' + club, inkt(B)]].forEach(function(b, i){ var y = 128 * (i + 1); g.fillStyle = b[0]; g.fillRect(0, y, 1024, 128); g.fillStyle = b[2]; g.globalAlpha = 0.16; for (var j = 0; j < 4; j++){ g.beginPath(); g.moveTo(j * 34, y); g.lineTo(j * 34 + 16, y); g.lineTo(j * 34 - 24, y + 128); g.lineTo(j * 34 - 40, y + 128); g.fill(); g.beginPath(); g.moveTo(1024 - j * 34, y); g.lineTo(1008 - j * 34, y); g.lineTo(1048 - j * 34, y + 128); g.lineTo(1064 - j * 34, y + 128); g.fill(); } g.globalAlpha = 1; zeg(b[1], 512, y + 70, 700, 92, b[2]); });
      zeg('KASSA', 256, 708, 460, 104, '#FFFFFF'); zeg(club, 640, 838, 740, 124, '#FFFFFF');
      uit.tekstPlaat = c; uit.logo = o.logo || '';
      /* de naam ook op het dak van de overkant, leesbaar vanaf de start */
      if (M.dak && niv !== 7){ var D = M.dak, d0 = niv === 5 ? D.pt[1][0] - 0.2 : lerp(D.uit, D.over + D.glas, 0.12), d1 = niv === 5 ? D.pt[2][0] + 0.2 : lerp(D.uit, D.over + D.glas, 0.88), l = Math.min(62, (d0 - d1) * 8), n = niv === 6 ? 12 : 1; for (var i = 0; i < n; i++){ M.dakTekst = 6 * n; var x0 = -l / 2 + l * i / n, x1 = -l / 2 + l * (i + 1) / n, G = function(x){ return niv === 6 ? golf([x, 0, 0, -1]) : 0; }, mz = function(x, d){ return [x, dakY(M, d) + G(x) + 0.16, -LZ - d]; }; tekst(mz(x0, d1), mz(x1, d1), mz(x1, d0), mz(x0, d0), 0, i / n, (i + 1) / n, hex('#1B2A66'), 0); } }
      /* de clubnaam in de stoelen van de lange tribune */
      if (niv < 5){ var r1 = M.rijen[1], r2 = M.rijen[niv < 4 ? niv + 4 : 6], zl = (r2.d - r1.d) * 3.5, zp = function(x, r){ return [x, r.y + 0.14, -LZ - r.d]; }; tekst(zp(-zl, r1), zp(zl, r1), zp(zl, r2), zp(-zl, r2), 6, 0.26, 0.99, ROOM, 0.35); }
      if (!M.dak){ var y = M.H, zz = -LZ - M.wand + 0.2; blok(0, y, zz - 0.25, 15.6, 4.3, 0.16, INKT); blok(0, y + 4.3, zz - 0.25, 15.8, 0.2, 0.3, BAND); [[0, zz], [PI, zz - 0.5]].forEach(function(e){ op3(0, e[1], e[0], function(){ naamOp(0, y + 2.1, 0, 29, ROOM, 0.8); schildOp(0, y + 6.4, 0, 3.6); }); }); }
      /* de naam op het dak lees je alleen van voren */
      else if (!o.binnen){ var yb = M.H * 0.62; op3(0, -LZ - M.wand - (niv === 7 ? uitS(yb) + 0.5 : niv === 4 ? 0.75 : 2.05), PI, function(){ blok(0, yb - 2, 0, 14.4, 4, 0.2, INKT); blok(0, yb + 2, 0, 14.6, 0.2, 0.3, BAND); naamOp(0, yb, 0.26, 27, ROOM, 0.8); }); }
    });
    return { stappen: stappen, uit: uit };
  }

  /* ---------- WebGL ---------- */
  /* de schaduwkaart: de diepte vanuit de zon in drie kleuren, gelezen met negen buren */
  var FKOP = '#ifdef GL_OES_standard_derivatives\n#extension GL_OES_standard_derivatives : enable\n#endif\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  /* knip: de tribune achter het doel lost op (teken: welke kant), zodat de camera vrij zicht heeft */
  var KNIP = 'uniform float knip;float kn(float x){return x*sign(knip)>53.?abs(knip):0.;}';
  var SCHAD = 'uniform sampler2D sm;uniform float sn;varying vec3 sp;float sz(vec2 i){return step(sp.z,dot(texture2D(sm,(i+.5)/sn).rgb,vec3(1.,.00392157,.0000153787)));}float sch(){if(sp.x<.01||sp.x>.99||sp.y<.01||sp.y>.99)return 1.;vec2 u=sp.xy*sn-.5,i=floor(u),f=u-i,g=1.-f;return (g.x*(g.y*sz(i+vec2(-1.,-1.))+sz(i+vec2(-1.,0.))+f.y*sz(i+vec2(-1.,1.)))+g.y*sz(i+vec2(0.,-1.))+sz(i)+f.y*sz(i+vec2(0.,1.))+f.x*(g.y*sz(i+vec2(1.,-1.))+sz(i+vec2(1.,0.))+f.y*sz(i+vec2(1.,1.))))/4.;}';
  var VS_VLAK = 'attribute vec3 p;attribute vec4 n;attribute vec4 c;uniform mat4 m;uniform mat4 lm;uniform float groei;varying vec3 vn;varying vec3 w;varying vec4 k;varying float st;varying float mist;varying vec3 sp;void main(){gl_Position=m*vec4(p.x,p.y*groei,p.z,1.);vn=n.xyz;st=n.w;w=p;k=c;sp=(lm*vec4(p+n.xyz*.32,1.)).xyz*.5+.5;mist=smoothstep(98.,165.,length(p.xz));}';
  /* schaduw is koel, zon is warm; glas en lak spiegelen de lucht */
  var FS_VLAK = KNIP + SCHAD + 'varying vec3 vn;varying vec3 w;varying vec4 k;varying float st;varying float mist;uniform vec3 hor;uniform vec3 top;uniform vec3 zon;uniform vec3 oog;void main(){if(fract(52.983*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))<kn(w.x))discard;vec3 n=normalize(vn);float nl=max(dot(n,zon),0.),z=nl>0.?sch()*nl*.66:0.,a=(.54+.07*n.y+.22*max(-dot(n.xz,zon.xz),0.))*(.28+.72*k.a);vec3 c=k.rgb*vec3(a*.98+z*1.02,a+z,a*1.1+z*.95);float mx=max(c.r,max(c.g,c.b));if(mx>.82)c*=(.82+(mx-.82)*.4)/mx;if(st<-.01){vec3 v=normalize(oog-w),r=reflect(-v,n);float fr=.16+.84*pow(1.-max(dot(n,v),0.),3.);vec3 l=mix(mix(vec3(.56,.62,.86),hor,smoothstep(-.35,.02,r.y)),top,smoothstep(.02,.7,r.y));c=mix(c,l*(.55+.45*k.a),-st*fr*.8)+pow(max(dot(r,zon),0.),40.)*-st*.5*step(.01,z);}else c=mix(c,k.rgb,st);gl_FragColor=vec4(mix(c,hor,mist),1.);}';
  var VS_DIEP = 'attribute vec3 p;uniform mat4 lm;varying float d;void main(){gl_Position=lm*vec4(p,1.);d=gl_Position.z*.5+.5;}';
  var FS_DIEP = 'varying float d;void main(){vec3 e=fract((d+.0007)*vec3(1.,255.,65025.));e-=e.yzz*vec3(.00392157,.00392157,0.);gl_FragColor=vec4(e,1.);}';
  var VS_PLAAT = 'attribute vec3 p;attribute vec2 uv;uniform mat4 m;uniform mat4 lm;uniform float groei;varying vec2 t;varying vec2 q;varying float mist;varying vec3 sp;void main(){gl_Position=m*vec4(p.x,p.y*groei,p.z,1.);t=uv;q=p.xz;sp=(lm*vec4(p.x,p.y+.1,p.z,1.)).xyz*.5+.5;mist=smoothstep(98.,165.,length(p.xz));}';
  var FS_PLAAT = 'varying vec2 t;varying float mist;uniform sampler2D s;uniform vec3 hor;uniform vec4 kl;void main(){vec4 x=texture2D(s,t);gl_FragColor=vec4(mix(x.rgb*kl.rgb,hor,mist),x.a*kl.a);if(gl_FragColor.a<.01)discard;}';
  var LICHTG = 'vec3 dag(vec3 c,float s){return c*mix(vec3(.5,.54,.7),vec3(1.04,1.02,1.),s);}';
  var FS_GROND = KNIP + SCHAD + LICHTG + 'varying vec2 t;varying vec2 q;varying float mist;uniform sampler2D s;uniform sampler2D kr;uniform vec3 hor;void main(){vec3 c=texture2D(s,t).rgb*(.94+.12*texture2D(kr,q/5.).r);gl_FragColor=vec4(mix(dag(c,kn(q.x)>0.?.2:sch()),hor,mist),1.);}';
  /* het veld wordt per beeldpunt uitgerekend, dus ook van vlakbij scherp */
  var FS_VELD = KNIP + SCHAD + LICHTG + 'varying vec2 q;uniform sampler2D kr;uniform float voet;float ln(float x,float o,float h,float a){return clamp((h+a*.5-abs(x-o))/a,0.,1.)*min(1.,2.*h/a);}void main(){\n#ifdef GL_OES_standard_derivatives\nvec2 f=max(fwidth(q),vec2(.004));\n#else\nvec2 f=vec2(voet);\n#endif\n' +
    'vec2 a=abs(q);float h=.075,l=0.;if(a.y<32.+h)l=max(ln(a.x,50.5,h,f.x),ln(q.x,0.,h,f.x));if(a.x<50.5+h){l=max(l,ln(a.y,32.,h,f.y));if(a.x>34.-h)l=max(l,ln(a.y,20.15,h,f.y));if(a.x>45.-h)l=max(l,ln(a.y,9.16,h,f.y));}if(a.y<20.15+h)l=max(l,ln(a.x,34.,h,f.x));if(a.y<9.16+h)l=max(l,ln(a.x,45.,h,f.x));float r=length(q),e=dot(a/max(r,.01),f);l=max(l,ln(r,9.15,h,e));l=max(l,clamp((.3-r)/e+.5,0.,1.));vec2 b=vec2(a.x-39.5,a.y);r=length(b);e=dot(abs(b)/max(r,.01),f);if(a.x<34.)l=max(l,ln(r,9.15,h,e));l=max(l,clamp((.22-r)/e+.5,0.,1.));b=vec2(a.x-50.5,a.y-32.);r=length(b);if(b.x<0.&&b.y<0.)l=max(l,ln(r,1.,h,dot(abs(b)/max(r,.01),f)));' +
    'float g=clamp(sin((q.x+52.5)*.418879)*2.4/max(f.x,.12),-1.,1.)*.5+.5,d=clamp(sin((q.y+34.)*.369599)*2.7/max(f.y,.12),-1.,1.)*.5+.5;vec3 c=mix(vec3(.125,.29,.795),vec3(.232,.43,.955),g)*(.95+.07*d);float buiten=clamp(max((a.x-52.5)/f.x,(a.y-34.)/f.y)+.5,0.,1.);c=mix(c,vec3(.115,.27,.73),buiten);float k1=texture2D(kr,q/2.1).r,k2=texture2D(kr,q.yx/13.).r;c*=.80+.27*k1+.13*k2;c=mix(c,vec3(.955,.97,1.)*(.93+.1*k1),l*.96);gl_FragColor=vec4(dag(c,kn(q.x)>0.?.2:sch()),1.);}';
  var VS_TEKST = KNIP + 'attribute vec3 p;attribute vec2 uv;attribute vec4 c;uniform mat4 m;uniform mat4 lm;uniform float groei;varying vec2 t;varying vec4 k;varying float mist;varying vec3 sp;void main(){gl_Position=m*vec4(p.x,p.y*groei,p.z,1.);if(kn(p.x)>.5)gl_Position=vec4(2.);t=uv;k=c;sp=(lm*vec4(p+vec3(0.,.3,.2),1.)).xyz*.5+.5;mist=smoothstep(98.,165.,length(p.xz));}';
  var FS_TEKST = SCHAD + LICHTG + 'varying vec2 t;varying vec4 k;varying float mist;uniform sampler2D s;uniform vec3 hor;void main(){vec4 x=texture2D(s,t);if(x.a<.02)discard;vec3 c=x.rgb*k.rgb;gl_FragColor=vec4(mix(mix(dag(c,sch())*.94,c,k.a),hor,mist),x.a);}';
  /* het publiek: van ver een bolletje, van dichtbij een gezichtje */
  var VS_PUBL = KNIP + 'attribute vec3 p;attribute vec4 c;attribute float fa;uniform mat4 m;uniform mat4 lm;uniform float groei;uniform float maat;uniform float juich;uniform float tijd;uniform vec3 oog;varying vec4 k;varying float gz;varying float f;varying vec3 sp;void main(){vec3 q=p;q.y+=juich*.5*abs(sin(tijd*(6.+fa*3.)+fa*40.));q.y*=groei;gl_Position=m*vec4(q,1.);k=c;f=fa;float g=clamp(maat/gl_Position.w,1.,64.)*(1.-kn(p.x));if(g<.5)gl_Position=vec4(2.);gl_PointSize=g;gz=dot(oog.xz-p.xz,p.xz)<0.?smoothstep(10.,20.,g):0.;sp=(lm*vec4(p+vec3(0.,.7,0.),1.)).xyz*.5+.5;}';
  var FS_PUBL = SCHAD + 'uniform float dim;varying vec4 k;varying float gz;varying float f;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float s=step(sp.z,dot(texture2D(sm,sp.xy).rgb,vec3(1.,.00392157,.0000153787)));vec3 c=k.rgb;if(gz>0.){vec3 h=mix(vec3(.99,.87,.78),vec3(.56,.37,.3),smoothstep(.55,.9,fract(f*7.3)));vec2 e=vec2(abs(d.x)-.23,d.y+.04);float o=smoothstep(.022,.012,dot(e,e));vec2 b=vec2(d.x,d.y-.12);float mo=smoothstep(.07,.03,abs(length(b)-.2))*step(.05,b.y);h=mix(h,vec3(.08,.13,.3),max(o,mo));c=mix(c,h,gz*smoothstep(.5,.42,r));}float l=(.5+.22*k.a)+s*(.22+.12*k.a);l*=1.-dim;gl_FragColor=vec4(c*l*(1.14-.36*r-.2*d.y-.08*d.x)*vec3(1.,1.,1.06),1.);}';
  var VS_LUCHT = 'attribute vec2 p;varying float y;void main(){gl_Position=vec4(p,0.,1.);y=p.y*.5+.5;}';
  var FS_LUCHT = 'varying float y;uniform float hy;uniform vec3 hor;uniform vec3 top;void main(){gl_FragColor=vec4(mix(hor,top,smoothstep(hy,hy+.75,y)),1.);}';
  /* een munt. vo: zoveel dichterbij in de diepte. d: 1 = voorkant (plaat), 0 = rand in de ringkleur */
  var VS_MUNT = 'attribute vec3 p;attribute vec3 n;attribute float d;uniform mat4 m;uniform float vo;uniform vec3 pl;uniform mat3 rt;uniform float sc;uniform float draai;uniform vec4 uv;varying vec2 t;varying float dv;varying vec3 vn;varying vec3 w;varying vec2 q;void main(){w=pl+rt*p*sc;vn=rt*mix(n,normalize(vec3(p.xy*.55,1.)),d);gl_Position=m*vec4(w,1.);gl_Position.z-=vo/gl_Position.w;float c=cos(draai),s=sin(draai);vec2 a=vec2(p.x*c-p.y*s,p.x*s+p.y*c)/.85;q=a;t=uv.xy+vec2(a.x*.5+.5,.5-a.y*.5)*uv.zw;dv=d;}';
  var FS_MUNT = 'varying vec2 t;varying float dv;varying vec3 vn;varying vec3 w;varying vec2 q;uniform sampler2D s;uniform vec3 ring;uniform vec3 zon;uniform vec3 oog;void main(){vec3 n=normalize(vn),v=normalize(oog-w),h=normalize(v+zon);float nl=max(dot(n,zon),0.),l=.74+.36*nl+.08*n.y,g=pow(max(dot(n,h),0.),38.),rf=pow(1.-max(dot(n,v),0.),3.);vec3 k;if(dv>.5){vec4 x=texture2D(s,t);float r=length(q);k=mix(ring*.8,x.rgb,x.a)*mix(1.,l,.4)*mix(1.,.74,smoothstep(.84,1.,r))+g*.1;}else k=ring*l+g*.55+rf*vec3(.1,.13,.2);gl_FragColor=vec4(k,1.);}';
  /* de bal lijkt op .cb-bal: twaalf vijfhoeken en twintig zeshoeken op een echte bol, per beeldpunt uitgerekend */
  var VS_BAL = 'attribute vec2 p;uniform mat4 m;uniform float vo;uniform vec3 pl;uniform vec3 re;uniform vec3 bo;uniform float sc;varying vec2 q;void main(){q=p*1.06;gl_Position=m*vec4(pl+(re*q.x+bo*q.y)*sc,1.);gl_Position.z-=vo/gl_Position.w;}';
  var FS_BAL = 'varying vec2 q;uniform mat3 rt;uniform vec3 re;uniform vec3 bo;uniform vec3 na;uniform vec3 zon;uniform float px;void main(){float r=length(q),al=clamp((1.-r)/px+.5,0.,1.);if(al<=0.)discard;vec3 n=re*q.x+bo*q.y+na*sqrt(max(0.,1.-r*r));vec3 a=abs(vec3(dot(rt[0],n),dot(rt[1],n),dot(rt[2],n)));' +
    'float v=max(a.y*.850651+a.x*.525731,max(a.z*.850651+a.y*.525731,a.x*.850651+a.z*.525731))*1.064699;float z1=0.,z2=0.,d;' +
    ['dot(a,vec3(.57735))', 'a.z*.934172+a.x*.356822', 'a.z*.934172-a.x*.356822', 'a.y*.934172+a.z*.356822', 'a.y*.934172-a.z*.356822', 'a.x*.934172+a.y*.356822', 'a.x*.934172-a.y*.356822'].map(function(e){ return 'd=(' + e.replace(/934172/g, '9341724').replace(/356822/g, '3568221') + ')*1.092950;if(d>z1){z2=z1;z1=d;}else if(d>z2)z2=d;'; }).join('') +
    'float e=max(px/max(.25,sqrt(max(0.,1.-r*r))),.01),vk=smoothstep(-e,e,(v-z1)/.70+.036),nd=1.-smoothstep(.034-e*.5,.034+e,(z1-z2)/.78);float ink=max(vk,nd),rand=smoothstep(.885-px,.885+px,r);vec3 k=mix(vec3(.984,.965,.945),vec3(.078,.133,.298),ink);k*=mix(vec3(.85,.86,.92),vec3(1.03,1.025,1.02),clamp(.18+1.05*dot(n,zon)*.8+.08*n.y,0.,1.));vec3 h=normalize(zon+na);k+=pow(max(dot(n,h),0.),46.)*mix(.16,.1,ink);k=mix(k,vec3(.078,.133,.298)*(.85+.4*max(dot(n,zon),0.)),rand);gl_FragColor=vec4(k,al);}';
  function laatLos(gl){ try { var x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e){} }
  var kanHet = null;
  function kan(){ if (kanHet === null){ try { var c = document.createElement('canvas'), g = c.getContext('webgl'); kanHet = !!g && !!g.getExtension('OES_element_index_uint'); laatLos(g); } catch (e){ kanHet = false; } } return kanHet; }

  function maakGl(cv, aa){
    var gl = cv.getContext('webgl', { antialias: aa !== false, alpha: false, powerPreference: 'default' }); if (!gl || !gl.getExtension('OES_element_index_uint')) return null;
    gl.getExtension('OES_standard_derivatives'); var progs = {}, aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function prog(naam, vs, fs){ if (progs[naam]) return progs[naam]; var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, FKOP + fs]].forEach(function(x){ var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(naam + ' ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(naam + ' ' + gl.getProgramInfoLog(p)); p.U = {}; p.A = {}; return (progs[naam] = p); }
    var X = { gl: gl,
      prog: prog,
      U: function(p, n){ return n in p.U ? p.U[n] : (p.U[n] = gl.getUniformLocation(p, n)); },
      buf: function(data, soort, dyn){ var b = gl.createBuffer(); gl.bindBuffer(soort || gl.ARRAY_BUFFER, b); gl.bufferData(soort || gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; },
      attr: function(p, n, b, a, soort, norm){ var l = n in p.A ? p.A[n] : (p.A[n] = gl.getAttribLocation(p, n)); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a, soort || gl.FLOAT, !!norm, 0, 0); },
      /* open attributen van een ander programma eerst dicht */
      gebruik: function(p){ for (var i = 0; i < 4; i++) gl.disableVertexAttribArray(i); gl.useProgram(p); return p; },
      plaat: function(bron, herhaal, t){ t = t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bron); gl.generateMipmap(gl.TEXTURE_2D); var w = herhaal ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t; }
    };
    return X;
  }
  var HOR = hex('#F6ECE6'), LUCHT = hex('#A9C4FA');
  /* het net als plaat; ook wit waar niets is, anders worden de draden van ver grijs */
  function netPlaat(){ var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'); g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.strokeRect(0, 0, 64, 64); g.fillStyle = '#FFFFFF'; [[0, 0], [64, 0], [0, 64], [64, 64]].forEach(function(q){ g.beginPath(); g.arc(q[0], q[1], 7, 0, 7); g.fill(); }); var d = g.getImageData(0, 0, 64, 64), i; for (i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; g.putImageData(d, 0, 0); return c; }
  /* korrel voor gras en tegels: korte sprietjes in grijs, zonder naad */
  function korrelPlaat(){ var N = 256, c = document.createElement('canvas'); c.width = c.height = N; var g = c.getContext('2d'), r = reeks(77), i, a, b; g.fillStyle = '#808080'; g.fillRect(0, 0, N, N); for (i = 0; i < 2600; i++){ var x = r() * N, y = r() * N, l = 5 + r() * 12, h = (r() - 0.5) * 0.9, v = Math.round(60 + r() * 150); g.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',.55)'; g.lineWidth = 1 + r() * 1.6; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++){ var X = x + a * N, Y = y + b * N; if (X < -20 || X > N + 20 || Y < -20 || Y > N + 20) continue; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.sin(h) * l, Y - Math.cos(h) * l); g.stroke(); } } return c; }
  /* het net van een doel als rooster. deuk: de uitslag op de plek (y, z), t: de tijd sinds de bal erin ging */
  var NN = 22, NH = 10, MAAS = 0.24;
  function netPunten(s, deuk, dy, dz, t, uitP, uitUv){
    var pos = uitP || [], uv = uitUv || (uitP ? null : []), n = 0, i, j, golf = deuk != null && t >= 0 && t < 2.2 ? 0.2 * Math.exp(-2.1 * t) * Math.min(1, t / 0.06) : 0;
    function duw(y, z, vast){ if (deuk == null) return 0; var q = (y - dy) * (y - dy) + (z - dz) * (z - dz), r = Math.sqrt(q); return (deuk * Math.exp(-q / 1.15) + golf * Math.sin(r * 3.4 - t * 15) * Math.exp(-r * 0.45)) * vast; }
    function P(d, y, z, u, v){ pos[n * 3] = s * (GX + d); pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; if (uv){ uv[n * 2] = u; uv[n * 2 + 1] = v; } n++; }
    function vak(f, nx, ny){ for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){ var a = i / nx, b = (i + 1) / nx, c = j / ny, d = (j + 1) / ny; f(a, c); f(b, c); f(b, d); f(a, c); f(b, d); f(a, d); } }
    function rand(a){ return Math.min(1, 6 * a * (1 - a)); }
    /* de achterkant: bolt een beetje naar achteren en de bovenrand hangt door */
    vak(function(a, b){ var z = lerp(-DOELB, DOELB, a), y = b * DOELH - 0.13 * Math.sin(PI * a) * b * b, bol = 0.1 * Math.sin(PI * a) * Math.sin(PI * b); P(lerp(DIEP, 1.4, b) + bol + duw(y, z, Math.min(1, a * 9, (1 - a) * 9, b * 7 + 0.1)), y, z, z / MAAS, b * DOELH / MAAS); }, NN, NH);
    vak(function(a, b){ var z = lerp(-DOELB, DOELB, a), db = duw(DOELH, z, b * rand(a)); P(0.04 + b * 1.36 + db, DOELH - 0.13 * Math.sin(PI * a) * b * b - 0.07 * rand(a) * Math.sin(PI * b) + Math.max(0, db) * 0.2, z, z / MAAS, b * 1.4 / MAAS); }, NN, 4);
    [-1, 1].forEach(function(k){ vak(function(a, b){ var y = b * DOELH, d = a * lerp(DIEP, 1.4, b); P(d, y, k * (DOELB + 0.07 * rand(a) * Math.sin(PI * b)), d / MAAS, y / MAAS); }, 5, 6); });
    return { pos: pos, uv: uv, n: n };
  }
  /* het stadion op de videokaart */
  function toneel(X){
    var gl = X.gl, B = null, knip = 0, netT = X.plaat(netPlaat(), true), krT = X.plaat(korrelPlaat(), true), hoekB = X.buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    var P1 = X.prog('vlak', VS_VLAK, FS_VLAK), P2 = X.prog('plaat', VS_PLAAT, FS_PLAAT), P3 = X.prog('publ', VS_PUBL, FS_PUBL), P4 = X.prog('lucht', VS_LUCHT, FS_LUCHT), P5 = X.prog('grond', VS_PLAAT, FS_GROND), P6 = X.prog('veld', VS_PLAAT, FS_VELD), P7 = X.prog('tekst', VS_TEKST, FS_TEKST), P8 = X.prog('diep', VS_DIEP, FS_DIEP);
    /* de schaduwkaart beslaat 226 bij 226 meter */
    var SN = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), smT = gl.createTexture(), smF = gl.createFramebuffer(), smR = gl.createRenderbuffer(), zr = eenh(kruis([0, 1, 0], ZON)), zu = kruis(ZON, zr), LS = 1 / 113, LD = 1 / 150;
    var LM = []; [0, 1, 2].forEach(function(i){ LM.push(zr[i] * LS, zu[i] * LS, -ZON[i] * LD, 0); }); LM.push(0, 0, 0, 1);
    gl.bindTexture(gl.TEXTURE_2D, smT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SN, SN, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function(f){ gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function(f){ gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); });
    gl.bindRenderbuffer(gl.RENDERBUFFER, smR); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SN, SN);
    function schaduwkaart(){
      gl.bindFramebuffer(gl.FRAMEBUFFER, smF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smT, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, smR);
      gl.viewport(0, 0, SN, SN); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      X.gebruik(P8); gl.uniformMatrix4fv(X.U(P8, 'lm'), false, LM); X.attr(P8, 'p', B.pos, 3); /* zonder de hoekmasten: die leggen een losse streep op het dak */ [[B.ix, B.n], [B.xd, B.nd]].forEach(function(q){ if (!q[1]) return; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q[0]); gl.drawElements(gl.TRIANGLES, q[1], gl.UNSIGNED_INT, 0); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function weg(b){ if (!b) return; ['pos', 'nor', 'kl', 'ix', 'xd', 'pp', 'pk', 'pf', 'qp', 'qu', 'np', 'nu', 'tp', 'tu', 'tk'].forEach(function(k){ if (b[k]) gl.deleteBuffer(b[k]); }); ['gt', 'tt'].forEach(function(k){ if (b[k]) gl.deleteTexture(b[k]); }); }
    function laad(G, klaar){
      weg(B); var VX = G.VX, VZ = G.VZ, R = G.GR, vp = [], uv = [], n0 = netPunten(-1), n1 = netPunten(1);
      /* het veld en de grond als rooster, want de mist rekent per hoekpunt */
      function rooster(X0, Z0, y, n){ for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function(q){ var a = (i + q[0]) / n, b = (j + q[1]) / n; vp.push(lerp(-X0, X0, a), y, lerp(-Z0, Z0, b)); uv.push(a, b); }); }
      rooster(VX, VZ, 0, 1); rooster(R, R, -0.08, 16);
      var b = B = { M: G.M, pos: X.buf(new Float32Array(G.pos)), nor: X.buf(new Int8Array(G.nor)), kl: X.buf(new Uint8Array(G.kl)), ix: X.buf(new Uint32Array(G.ix.concat(G.ixM)), gl.ELEMENT_ARRAY_BUFFER), n: G.ix.length, nm: G.ixM.length / 4, xd: X.buf(new Uint32Array(G.ixDak), gl.ELEMENT_ARRAY_BUFFER), nd: G.ixDak.length, pp: X.buf(new Float32Array(G.ppos)), pk: X.buf(new Uint8Array(G.pkl)), pf: X.buf(new Float32Array(G.pfa)), pn: G.pfa.length,
        qp: X.buf(new Float32Array(vp)), qu: X.buf(new Float32Array(uv)), gt: X.plaat(G.grondPlaat), tt: X.plaat(G.tekstPlaat), tp: X.buf(new Float32Array(G.tp)), tu: X.buf(new Float32Array(G.tu)), tk: X.buf(new Uint8Array(G.tk)), tn: G.tp.length / 3, np: X.buf(new Float32Array(n0.pos.concat(n1.pos)), 0, true), nu: X.buf(new Float32Array(n0.uv.concat(n1.uv))), nn: n0.n };
      /* het clublogo komt erbij als de browser het heeft ingelezen */
      if (G.logo){ var c = G.tekstPlaat, img = new Image(); img.onload = function(){ if (B !== b || gl.isContextLost()) return; c.getContext('2d').drawImage(img, 6, 774, 244, 244); X.plaat(c, false, b.tt); if (klaar) klaar(); }; img.src = svgBron(G.logo, 256); }
      G.grondPlaat = G.tekstPlaat = null; schaduwkaart();
    }
    /* de vaste dingen voor een programma met schaduw en mist */
    function zet(P, m, groei){ X.gebruik(P); gl.uniform1f(X.U(P, 'knip'), knip); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform1f(X.U(P, 'groei'), groei); gl.uniform3fv(X.U(P, 'hor'), HOR); gl.uniformMatrix4fv(X.U(P, 'lm'), false, LM); gl.uniform1i(X.U(P, 's'), 0); gl.uniform1i(X.U(P, 'sm'), 1); gl.uniform1i(X.U(P, 'kr'), 2); gl.uniform1f(X.U(P, 'sn'), SN); }
    function plek(i, t){ gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE0); }
    /* hy: waar de horizon in beeld staat (0 onder, 1 boven) */
    function teken(m, W, H, fl, o){
      o = o || {}; knip = o.knip || 0; var groei = o.groei == null ? 1 : o.groei, oog = o.oog || [0, 60, 120];
      gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); plek(1, smT); plek(2, krT);
      X.gebruik(P4); X.attr(P4, 'p', hoekB, 2); gl.uniform1f(X.U(P4, 'hy'), o.hy == null ? 0.5 : o.hy); gl.uniform3fv(X.U(P4, 'hor'), HOR); gl.uniform3fv(X.U(P4, 'top'), LUCHT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      zet(P1, m, groei); gl.uniform3fv(X.U(P1, 'top'), LUCHT); gl.uniform3fv(X.U(P1, 'zon'), ZON); gl.uniform3fv(X.U(P1, 'oog'), oog);
      X.attr(P1, 'p', B.pos, 3); X.attr(P1, 'n', B.nor, 4, gl.BYTE, true); X.attr(P1, 'c', B.kl, 4, gl.UNSIGNED_BYTE, true); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.ix); gl.drawElements(gl.TRIANGLES, B.n, gl.UNSIGNED_INT, 0);
      if (B.nm) for (var i = 0; i < 4; i++){ var sx = i < 2 ? 1 : -1; if (o.mast) gl.uniform1f(X.U(P1, 'knip'), sx * 1.3 * zacht(((oog[0] * 0.8 * sx + oog[2] * (i % 2 ? -0.6 : 0.6)) / Math.hypot(oog[0], oog[2]) - 0.66) * 18)); gl.drawElements(gl.TRIANGLES, B.nm, gl.UNSIGNED_INT, (B.n + i * B.nm) * 4); } gl.uniform1f(X.U(P1, 'knip'), knip);
      if (B.nd && !o.zonderDak){ gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.xd); gl.drawElements(gl.TRIANGLES, B.nd, gl.UNSIGNED_INT, 0); }
      zet(P6, m, groei); gl.uniform1f(X.U(P6, 'voet'), 45 / fl); X.attr(P6, 'p', B.qp, 3); X.attr(P6, 'uv', B.qu, 2); gl.drawArrays(gl.TRIANGLES, 0, 6);
      zet(P5, m, groei); X.attr(P5, 'p', B.qp, 3); X.attr(P5, 'uv', B.qu, 2); plek(0, B.gt); gl.drawArrays(gl.TRIANGLES, 6, 16 * 16 * 6);
      zet(P3, m, groei); gl.uniform3fv(X.U(P3, 'oog'), oog); gl.uniform1f(X.U(P3, 'maat'), 0.9 * fl); gl.uniform1f(X.U(P3, 'juich'), o.juich || 0); gl.uniform1f(X.U(P3, 'tijd'), o.tijd || 0); gl.uniform1f(X.U(P3, 'dim'), o.dim || 0);
      X.attr(P3, 'p', B.pp, 3); X.attr(P3, 'c', B.pk, 4, gl.UNSIGNED_BYTE, true); X.attr(P3, 'fa', B.pf, 1); gl.drawArrays(gl.POINTS, 0, B.pn);
      if (B.tn){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); zet(P7, m, groei); X.attr(P7, 'p', B.tp, 3); X.attr(P7, 'uv', B.tu, 2); X.attr(P7, 'c', B.tk, 4, gl.UNSIGNED_BYTE, true); plek(0, B.tt); gl.drawArrays(gl.TRIANGLES, 0, B.tn - (o.zonderDak ? B.M.dakTekst || 0 : 0)); gl.depthMask(true); gl.disable(gl.BLEND); }
    }
    function net(m, groei, deuk){
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); zet(P2, m, groei == null ? 1 : groei); gl.uniform4fv(X.U(P2, 'kl'), [1, 1, 1, 0.9]); plek(0, netT); X.attr(P2, 'p', B.np, 3); X.attr(P2, 'uv', B.nu, 2);
      if (deuk){ var d = netPunten(deuk.s, deuk.u, deuk.y, deuk.z, deuk.t, deuk.vak || (deuk.vak = new Float32Array(B.nn * 3)), null); gl.bindBuffer(gl.ARRAY_BUFFER, B.np); gl.bufferSubData(gl.ARRAY_BUFFER, deuk.s < 0 ? 0 : B.nn * 12, d.pos); }
      gl.drawArrays(gl.TRIANGLES, 0, B.nn * 2); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    return { laad: laad, teken: teken, net: net, M: function(){ return B && B.M; } };
  }
  /* een tekening (svg) als bron voor een plaatje, op een vaste maat */
  function svgBron(svg, n){ if (svg.indexOf('xmlns=') < 0) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); svg = svg.replace(/(<svg[^>]*?) width="[^"]*"/, '$1 width="' + n + '"').replace(/(<svg[^>]*?) height="[^"]*"/, '$1 height="' + n + '"'); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

  /* ---------- je stadion in 3D: het venster ---------- */
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function logoVan(c){ try { return window.CLUBBAAS && CLUBBAAS.logoSvg && c.logo ? CLUBBAAS.logoSvg(c.logo, c.k1, c.k2, 256, '', c.vorm, c.letters) : ''; } catch (e){ return ''; } }
  function rustig(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  var PIJL = { links: 'M15 5l-7 7 7 7', rechts: 'M9 5l7 7-7 7', in: 'M12 5v14M5 12h14', uit: 'M5 12h14' };
  function icoon(n){ return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + PIJL[n] + '"/></svg>'; }
  function openStadion(club, van){
    if (!club || document.getElementById('cb3dk')) return;
    var C = window.CLUBBAAS, R = C.REGELS, niv = klem(club.stadion || 1, 1, R.stadionMax), kies = niv, d = document.createElement('dialog'), naam = club.stadionNaam || 'Stadion van ' + club.naam;
    d.id = 'cb3dk'; d.className = 'cb-3dk'; d.setAttribute('aria-labelledby', 'cb3dkKop');
    d.innerHTML = '<div class="cb-3dk-kop"><h2 id="cb3dkKop">' + esc(naam) + '</h2><button type="button" class="cb-knop cb-rand cb-smal" data-d="dicht">Sluiten</button></div>' +
      '<div class="cb-3dk-beeld"><canvas tabindex="0" role="img" aria-label="Je stadion in 3D. Draai met de pijltjestoetsen, zoom met plus en min."></canvas><p class="cb-3dk-tip">Sleep om te draaien</p></div>' +
      '<div class="cb-3dk-voet"><div class="cb-3dk-wat"><b data-t="kop"></b><span data-t="sub" role="status"></span></div>' +
      (niv < R.stadionMax ? '<div class="cb-3dk-seg" role="group" aria-label="Welk niveau"><button type="button" data-niv="' + niv + '" aria-pressed="true">Nu</button><button type="button" data-niv="' + (niv + 1) + '" aria-pressed="false">Niveau ' + (niv + 1) + '</button></div>' : '') +
      '<div class="cb-3dk-knoppen" role="group" aria-label="Kijken">' + [['links', 'Links'], ['rechts', 'Rechts'], ['in', 'Dichterbij'], ['uit', 'Verder weg']].map(function(k){ return '<button type="button" data-d="' + k[0] + '">' + icoon(k[0]) + '<span>' + k[1] + '</span></button>'; }).join('') + '</div></div>';
    (document.querySelector('.cb') || document.body).appendChild(d);
    var cv = d.querySelector('canvas'), beeld = d.querySelector('.cb-3dk-beeld'), tip = d.querySelector('.cb-3dk-tip'), stil = rustig(), X = null, T = null, dood = false, raf = 0, vorige = 0;
    /* de camera: draaihoek, hoogte en afstand; w is waar hij heen glijdt */
    var cam = { a: 0.42, h: 0.56, z: 1 }, w = { a: 0.42, h: 0.56, z: 1 }, duw = 0, autoT = stil ? 0 : 26, groei = 1, basis = 150, wBasis = 150;
    function tekst(){ d.querySelector('[data-t="kop"]').textContent = 'Niveau ' + kies + ': ' + R.tribune(kies); d.querySelector('[data-t="sub"]').textContent = R.plaatsen(kies).toLocaleString('nl-NL') + ' plaatsen' + (kies === niv ? '' : ' (nu ' + R.plaatsen(niv).toLocaleString('nl-NL') + ')'); }
    /* geen WebGL, of het beeld valt weg: de tekening die er al was, met een vriendelijke zin */
    function terugval(){ if (dood) return; dood = true; cancelAnimationFrame(raf); beeld.innerHTML = '<div class="cb-3dk-plat"><p>3D lukt nu niet op dit apparaat. Dit is je stadion als tekening.</p><div class="cb-stadionplaat"></div></div>'; d.classList.add('plat'); plat(); }
    function plat(){ var p = beeld.querySelector('.cb-stadionplaat'); if (p && window.CBTEKEN) p.innerHTML = CBTEKEN.stadionSvg(kies, club); }
    function zet(n, eerst){
      kies = n; tekst(); if (dood){ plat(); return; }
      try { var G = bouw({ niv: n, k1: club.k1, k2: club.k2, naam: club.stadionNaam || club.naam, club: club.naam, logo: logoVan(club) }); G.stappen.forEach(function(f){ f(); }); T.laad(G.uit, vraag); wBasis = [0, 164, 178, 208, 224, 240, 246, 254][n]; if (eerst) basis = wBasis; groei = stil || eerst ? 1 : 0.25; } catch (e){ if (window.console) console.warn('3d', e); terugval(); return; }
      vraag();
    }
    function teken(){
      var b = cv.clientWidth, h = cv.clientHeight; if (!b || !h) return; var dpr = Math.min(1.5, window.devicePixelRatio || 1), W = Math.round(b * dpr), H = Math.round(h * dpr);
      if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
      var asp = W / H, af = basis * cam.z * Math.max(1, (kies < 3 ? 1.68 : 1.3) / asp), fl = H / (2 * Math.tan(0.29)), oog = [Math.sin(cam.a) * Math.cos(cam.h) * af, 3 + Math.sin(cam.h) * af, 7 + Math.cos(cam.a) * Math.cos(cam.h) * af], c = kijk(oog, [0, 3, 7], fl, W / 2, H * 0.47);
      var m = beeldM(c, W, H, 4, 900); T.teken(m, W, H, fl, { groei: zacht(groei), oog: oog, mast: 1, hy: klem(0.5 + Math.tan(cam.h) * fl / H, 0, 1) }); T.net(m, zacht(groei));
    }
    function lus(nu){
      raf = 0; if (dood) return; var dt = vorige ? Math.min(0.05, (nu - vorige) / 1000) : 0.016, bezig = false; vorige = nu;
      if (autoT > 0){ autoT -= dt; w.a += dt * 0.13 * Math.min(1, autoT / 2); bezig = true; }
      if (Math.abs(duw) > 0.02){ w.a += duw * dt; duw *= Math.exp(-dt * 3.2); bezig = true; }
      var f = stil ? 1 : 1 - Math.exp(-dt * 11); ['a', 'h', 'z'].forEach(function(k){ if (Math.abs(w[k] - cam[k]) > 0.0006){ cam[k] += (w[k] - cam[k]) * f; bezig = true; } else cam[k] = w[k]; });
      if (Math.abs(wBasis - basis) > 0.1){ basis += (wBasis - basis) * (stil ? 1 : 1 - Math.exp(-dt * 6)); bezig = true; } else basis = wBasis;
      if (groei < 1){ groei = Math.min(1, groei + dt * 1.5); bezig = true; }
      teken(); if (bezig) vraag(); else vorige = 0;
    }
    function vraag(){ if (!raf && !dood) raf = requestAnimationFrame(lus); }
    function raak(){ autoT = 0; tip.classList.add('weg'); }
    setTimeout(function(){ tip.classList.add('weg'); }, 5000);
    function doe(wat){ raak(); duw = 0; if (wat === 'links') w.a -= 0.42; if (wat === 'rechts') w.a += 0.42; if (wat === 'in') w.z *= 0.84; if (wat === 'uit') w.z /= 0.84; if (wat === 'op') w.h += 0.12; if (wat === 'neer') w.h -= 0.12; w.z = klem(w.z, 0.5, 1.3); w.h = klem(w.h, 0.2, 1.25); vraag(); }
    d.addEventListener('click', function(e){
      if (e.target === d){ d.close(); return; }
      var b = e.target.closest('button'); if (!b) return; var n = b.getAttribute('data-niv'), wat = b.getAttribute('data-d');
      if (wat === 'dicht') d.close(); else if (wat) doe(wat);
      if (n && +n !== kies){ d.querySelectorAll('[data-niv]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); zet(+n); }
    });
    d.addEventListener('keydown', function(e){ var k = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'op', ArrowDown: 'neer', '+': 'in', '=': 'in', '-': 'uit' }[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey || dood) return; e.preventDefault(); e.stopPropagation(); doe(k); });
    /* slepen met een vinger of de muis, knijpen met twee vingers */
    var vingers = {}, knijp = 0, snelT = 0;
    function lijst(){ return Object.keys(vingers).map(function(k){ return vingers[k]; }); }
    cv.addEventListener('pointerdown', function(e){ vingers[e.pointerId] = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x){} raak(); duw = 0; knijp = 0; snelT = e.timeStamp; cv.classList.add('vast'); });
    cv.addEventListener('pointermove', function(e){
      var v = vingers[e.pointerId]; if (!v) return; var dx = e.clientX - v.x, dy = e.clientY - v.y; v.x = e.clientX; v.y = e.clientY; var l = lijst();
      if (l.length === 2){ var a = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y); if (knijp) w.z = klem(w.z * knijp / Math.max(20, a), 0.5, 1.3); knijp = a; w.a -= dx * 0.002; }
      else { w.a -= dx * 0.0062; w.h = klem(w.h + dy * 0.0045, 0.2, 1.25); var dt = Math.max(4, e.timeStamp - snelT); duw = duw * 0.6 - dx * 0.0062 / dt * 1000 * 0.4; snelT = e.timeStamp; }
      vraag();
    });
    function los(e){ if (!vingers[e.pointerId]) return; delete vingers[e.pointerId]; knijp = 0; if (!lijst().length) cv.classList.remove('vast'); if (stil || e.timeStamp - snelT > 80) duw = 0; duw = klem(duw, -3, 3); vraag(); }
    cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
    cv.addEventListener('wheel', function(e){ e.preventDefault(); raak(); w.z = klem(w.z * Math.exp(klem(e.deltaY, -120, 120) * 0.0016), 0.5, 1.3); vraag(); }, { passive: false });
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); terugval(); });
    var maatW = function(){ vraag(); }; window.addEventListener('resize', maatW);
    d.addEventListener('close', function(){ dood = true; cancelAnimationFrame(raf); window.removeEventListener('resize', maatW); d.remove(); if (X) laatLos(X.gl); X = T = null; if (van && van.isConnected) van.focus(); });
    d.showModal(); tekst(); cv.focus({ preventScroll: true });
    try { X = maakGl(cv); if (X) T = toneel(X); } catch (e){ X = X || null; T = null; }
    if (!T) terugval(); else requestAnimationFrame(function(){ if (!dood) zet(niv, true); });
    d.cb3d = { cam: cam, w: w, stil: function(){ autoT = 0; duw = 0; }, teken: teken };
  }

  /* de munt: voorkant is +z, de normalen lopen over de rand mee */
  function maakMunt(X){
    var p = [], n = [], d = [], N = 56, i, j, pr = [[0.85, 0.135, -0.75, 0.66], [0.875, 0.165, -0.3, 0.95], [0.91, 0.175, 0.12, 0.99], [0.955, 0.155, 0.55, 0.83], [0.985, 0.105, 0.87, 0.5], [1, 0.03, 1, 0], [1, -0.1, 1, 0], [0.97, -0.16, 0.6, -0.8], [0.9, -0.175, 0, -1], [0, -0.175, 0, -1]];
    function v(x, y, z, a, b, c, w){ p.push(x, y, z); n.push(a, b, c); d.push(w); }
    for (i = 0; i < N; i++){ var a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), cb2 = Math.cos(b), sb = Math.sin(b), z0 = pr[0][1];
      v(0, 0, z0, 0, 0, 1, 1); v(ca * 0.85, sa * 0.85, z0, 0, 0, 1, 1); v(cb2 * 0.85, sb * 0.85, z0, 0, 0, 1, 1);
      for (j = 0; j < pr.length - 1; j++){ var q = pr[j], r = pr[j + 1]; [[q, ca, sa], [q, cb2, sb], [r, cb2, sb], [q, ca, sa], [r, cb2, sb], [r, ca, sa]].forEach(function(h){ var e = h[0]; v(h[1] * e[0], h[2] * e[0], e[1], h[1] * e[2], h[2] * e[2], e[3], 0); }); } }
    return { p: X.buf(new Float32Array(p)), n: X.buf(new Float32Array(n)), d: X.buf(new Float32Array(d)), m: d.length };
  }
  /* de assen van de bal, zo dat een zeshoek naar de camera kijkt */
  function balStand(re, bo, na){ var n = eenh([1, 1, 1]), v = [0.525731, 0.850651, 0], u = eenh(min(v, maal(n, punt(v, n)))), w = kruis(u, n), i, uit = []; for (i = 0; i < 3; i++) uit.push(re[0] * w[i] + bo[0] * u[i] + na[0] * n[i], re[1] * w[i] + bo[1] * u[i] + na[1] * n[i], re[2] * w[i] + bo[2] * u[i] + na[2] * n[i]); return uit; }
  /* ---------- goals van dichtbij: het beeld over de herhaling ---------- */
  /* o: { niv, k1, k2, naam, ring: [k0, k1] }. Geeft teken() false, dan blijft de gewone herhaling in beeld */
  function goal(o){
    var cv = document.createElement('canvas'), X = null, T = null, G = null, staat = 'nieuw', timer = 0, atlas = null, ag = null, atT = null, vuil = false, cel = {}, muntB = null, balB = null, sluit = null;
    var ringD = o.ring.map(hex), hist = [], rot = null, oudB = null, mannen = {}, cb = null, W = 0, H = 0, deuk = { s: 1, u: 0, y: 1, z: 0 }, deukNa = 0, aan = false;
    cv.className = 'cb-3dk-goal'; cv.setAttribute('aria-hidden', 'true');
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); staat = 'weg'; cv.remove(); if (sluit) sluit(); });
    /* de bal is een vierkantje dat naar de camera kijkt */
    function maakBol(){ return { p: X.buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])), m: 6 }; }
    function maakVlek(){ var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return X.plaat(c); }
    var naamT = null, naamNu = '';
    function naamKaart(){ var c = document.createElement('canvas'); c.width = 1024; c.height = 128; var g = c.getContext('2d'); g.font = '600 58px Poppins, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; var b = Math.min(1000, g.measureText(naamNu).width + 60); g.fillStyle = '#FBF6F1'; g.beginPath(); if (g.roundRect) g.roundRect(512 - b / 2, 14, b, 100, 26); else g.rect(512 - b / 2, 14, b, 100); g.fill(); g.fillStyle = '#14224C'; g.fillText(naamNu, 512, 68, 960); naamT = X.plaat(c, false, naamT); }
    var vlekT = null, vlB = null, vlU = null, vp = new Float32Array(60 * 18), vu = new Float32Array(60 * 12);
    /* klaarzetten in stukjes: het beeld eronder loopt door */
    function klaarzetten(){
      if (staat !== 'nieuw') return; staat = 'bezig'; var stappen = [
        function(){ X = maakGl(cv); if (!X) throw new Error('geen webgl'); T = toneel(X); },
        function(){ muntB = maakMunt(X); balB = maakBol(); vlekT = maakVlek(); vlB = X.buf(vp, 0, true); vlU = X.buf(vu, 0, true); X.prog('munt', VS_MUNT, FS_MUNT); X.prog('bal', VS_BAL, FS_BAL); atlas = document.createElement('canvas'); atlas.width = 2048; atlas.height = 1024; ag = atlas.getContext('2d'); },
        function(){ G = bouw({ niv: o.niv, k1: o.k1, k2: o.k2, naam: o.naam, club: o.club, logo: o.logo, binnen: true, klein: true }); stappen = stappen.concat(G.stappen); stappen.push(function(){ T.laad(G.uit); G = null; }, function(){ cv.width = 64; cv.height = 48; var c = kijk([60, 6, 0], [40, 0, 0], 50, 32, 24); T.teken(beeldM(c, 64, 48, 0.5, 400), 64, 48, 50, {}); T.net(beeldM(c, 64, 48, 0.5, 400), 1); X.gl.finish(); }); }
      ], i = 0;
      (function volg(){ if (staat !== 'bezig') return; var t0 = performance.now(); try { while (i < stappen.length && performance.now() - t0 < 9) stappen[i++](); } catch (e){ if (window.console) console.warn('3d', e); weg(); return; } if (i < stappen.length) timer = setTimeout(volg, 24); else staat = 'klaar'; })();
    }
    /* de gezichtjes: een plaat met 32 vakken van 256 */
    function gezichten(lijst){ lijst.forEach(function(m, i){ if (cel[i] === m.sl) return; cel[i] = m.sl; var svg = m.svg(); if (!svg) return; if (svg.indexOf('_t"') > 0) svg = svg.replace(/<g clip-path="url\(#\w+_k/, '<radialGradient id="z"><stop offset=".55" stop-color="#FBF6F1" stop-opacity=".8"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></radialGradient><ellipse cy="2" rx="38" ry="29" fill="url(#z)"/>$&'); var img = new Image(); img.onload = function(){ if (staat === 'weg' || cel[i] !== m.sl) return; var x = (i % 8) * 256, y = Math.floor(i / 8) * 256; ag.clearRect(x, y, 256, 256); ag.drawImage(img, x + 2, y + 2, 252, 252); vuil = true; }; img.src = svgBron(svg, 256); }); }
    function naarTex(){ if (!vuil && atT) return; vuil = false; atT = X.plaat(atlas, false, atT); }
    function begin(lens, sluitF){ if (staat !== 'klaar') return false; sluit = sluitF; if (cv.parentNode !== lens){ var st = lens.querySelector('.cb-stadion'); if (st && st.nextSibling) lens.insertBefore(cv, st.nextSibling); else lens.appendChild(cv); } aan = true; hist = []; oudB = rot = null; mannen = {}; cb = null; deukNa = 0; return true; }
    function eind(){ if (!aan) return; aan = false; cv.remove(); cv.style.opacity = '0'; }
    function weg(){ if (staat === 'weg') return; staat = 'weg'; clearTimeout(timer); eind(); if (X) laatLos(X.gl); X = T = G = null; atlas = ag = null; }

    /* de camera bij het schot: achter het doel, of laag naast de schutter. Staand scherm: bij het bovenste doel in het veld, anders tolt het beeld rond */
    function doelCam(d, asp){
      var s = d.s, B = d.B, zij = d.gz > 0 ? -1 : 1, laag = d.laag && !d.op, veldkant = d.op && s > 0 || laag, oog, naar, fov;
      var bz = klem(B[2], -9, 9);
      if (veldkant){ var S = d.schot, kant = S[2] > 0 ? -1 : 1; if (!laag){ var ver = klem(GX - s * B[0] + 6, 9.5, 30), vz = klem(B[2] * 0.75, -14, 14); oog = [s * (GX - ver), 5.6 + ver * 0.19, lerp(bz * 0.2, vz, (ver - 9.5) / 20.5) + (d.ks ? -d.ks : zij) * 2.6]; naar = [s * (GX - 1), 2.1, d.gz * 0.2 + bz * 0.12]; return { oog: oog, naar: naar, th: 0.84, vast: [s * GX, 1, 0] }; } oog = [S[0] - s * 9, 4.6, S[2] * 1.12 - kant * 2.6]; var dx = s * GX - oog[0]; oog = v3(oog, [s * (GX - 13), 4.4, S[2] * 0.35 - kant * 2.6], 0.72 * d.vlucht); naar = [s * (GX + 0.5), 1.1, d.gz * 0.35 + oog[2] * 0.08]; fov = asp < 1 ? 0.86 : 0.74; }
      else { oog = [s * (GX + 8.8), 6, zij * 2.2 - bz * 0.1]; naar = [s * (GX - 4.8), 1.1, bz * 0.12 + d.gz * 0.1 + zij * 0.4]; fov = 0.95; }
      /* een smal beeld kijkt wijder, zodat het hele doel erin past */
      var th = Math.tan(fov / 2) * Math.max(1, 1.28 / asp * 0.92); return { oog: oog, naar: naar, th: Math.min(th, 0.92) };
    }
    function vlak4(i, p, a, b, uv){ var q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (var k = 0; k < 6; k++){ var j = i * 18 + k * 3; vp[j] = p[0] + a[0] * q[k][0] + b[0] * q[k][1]; vp[j + 1] = p[1] + a[1] * q[k][0] + b[1] * q[k][1]; vp[j + 2] = p[2] + a[2] * q[k][0] + b[2] * q[k][1]; vu[i * 12 + k * 2] = q[k][0] * 0.5 + 0.5; vu[i * 12 + k * 2 + 1] = q[k][1] * 0.5 + 0.5; } }
    function vlekken(m, n, kl, plaat){ var gl = X.gl, p = X.gebruik(X.prog('plaat')); gl.uniformMatrix4fv(X.U(p, 'm'), false, m); gl.uniform1f(X.U(p, 'groei'), 1); gl.uniform3fv(X.U(p, 'hor'), HOR); gl.uniform4fv(X.U(p, 'kl'), kl); gl.bindTexture(gl.TEXTURE_2D, plaat || vlekT); gl.bindBuffer(gl.ARRAY_BUFFER, vlB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vp); gl.bindBuffer(gl.ARRAY_BUFFER, vlU); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vu); X.attr(p, 'p', vlB, 3); X.attr(p, 'uv', vlU, 2); gl.drawArrays(gl.TRIANGLES, 0, n * 6); }

    /* d: zie d3Beeld in clubbaas-speler.js. u: 0 tot 1 in de herhaling, s: 1 of -1 (welk doel), g: glijden 0 tot 1, op: staand scherm */
    function teken(d){
      if (staat !== 'klaar' || !aan) return false; var t0 = performance.now(), gl = X.gl;
      var dpr = Math.min(1.5, window.devicePixelRatio || 1); if (d.W * d.H * dpr * dpr > 2.4e6) dpr = Math.max(0.75, Math.sqrt(2.4e6 / (d.W * d.H)));
      W = Math.round(d.W * dpr); H = Math.round(d.H * dpr); if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
      gezichten(d.mannen); naarTex();
      var g = d.g, asp = W / H, B = d.bal.slice(), dt = klem(d.dt || 0, 0, 0.1), glad = function(k){ return d.snap || !dt ? 1 : 1 - Math.exp(-dt * k); };
      if (!cb || d.snap) cb = B.slice(); else cb = v3(cb, B, glad(5));
      var K = d.cam, D = doelCam({ s: d.s, B: cb, op: d.op, laag: d.laag, schot: d.schot, gz: d.gz, ks: d.ks, vlucht: d.vlucht }, asp), e = kijk(D.oog, D.naar, H / 2 / D.th, W / 2, H * 0.5), c;
      if (g >= 1) c = e; else {
        /* onderweg blijft de bal (staand: het doel) in beeld; bij g = 0 klopt alles precies met de gewone herhaling */
        var V = D.vast || B, va = min(K.oog, V), vb = min(e.oog, V), la = Math.hypot(va[0], va[1], va[2]), lb = Math.hypot(vb[0], vb[1], vb[2]), vr = eenh(v3(maal(va, 1 / la), maal(vb, 1 / lb), g)), af0 = Math.exp(lerp(Math.log(la), Math.log(lb), g)), oog = [V[0] + vr[0] * af0, Math.max(1.5, V[1] + vr[1] * af0), V[2] + vr[2] * af0];
        /* onderweg blijft hij binnen de opening van het dak, anders vliegt het dak door het beeld */
        var MM = T.M(), rx = LX + (MM.dak ? MM.dak.over - 1.6 : 30), rz = LZ + (MM.dak ? MM.dak.over - 1.6 : 30), kn = Math.min(1, g * 2.2); oog[0] = lerp(oog[0], klem(oog[0], -rx, rx), kn); if (oog[1] < 60) oog[2] = lerp(oog[2], klem(oog[2], -rz, rz), kn);
        var plek = function(q){ var t = min(V, q.oog), z = Math.max(0.5, punt(t, q.f)); return [klem(punt(t, q.r) / z, -1.3, 1.3), klem(punt(t, q.u) / z, -1.3, 1.3)]; }, k0 = plek(K), k1 = plek(e), tx = lerp(k0[0], k1[0], g), ty = lerp(k0[1], k1[1], g), up = eenh(v3(K.u, [0, 1, 0], Math.min(1, g * 1.6))), dr = eenh(min(V, oog)), f = K.f.slice(), r, u;
        for (var ir = 0; ir < 12; ir++){ r = eenh(kruis(f, up)); u = kruis(r, f); f = eenh([dr[0] - r[0] * tx * punt(dr, f) - u[0] * ty * punt(dr, f), dr[1] - r[1] * tx * punt(dr, f) - u[1] * ty * punt(dr, f), dr[2] - r[2] * tx * punt(dr, f) - u[2] * ty * punt(dr, f)]); if (!ir && g > 0.2) f = dr.slice(); }
        r = eenh(kruis(f, up)); c = { oog: oog, f: f, r: r, u: kruis(r, f), fl: Math.exp(lerp(Math.log(K.fl * dpr), Math.log(e.fl), g)), px: lerp(K.px * dpr, e.px, g), py: lerp(K.py * dpr, e.py, g), kx: lerp(K.kx || 1, 1, g) };
      }
      var veldkant = d.op && d.s > 0 || d.laag && !d.op, m = beeldM(c, W, H, 0.6, 420);
      /* wie overlapt schuift een stapje op */
      var R = lerp(d.maat, MR, g), br = lerp(d.balr, BALR, g), L = d.mannen.map(function(q, i){ return { q: q, i: i, x: q.x, z: q.z, zwaar: q.kee ? 0.15 : q.mak ? 0.3 : 1 }; }).filter(function(q){ return !q.q.weg; }), a, b2;
      if (g > 0.05) for (var it = 0; it < 4; it++){
        for (a = 0; a < L.length; a++){ var pa = L[a]; for (b2 = a + 1; b2 < L.length; b2++){ var pb = L[b2], dx = pb.x - pa.x, dz = pb.z - pa.z, dd = Math.hypot(dx, dz), wil = 2.06 * MR * g; if (dd < wil){ var ux = dd > 0.02 ? dx / dd : 1, uz = dd > 0.02 ? dz / dd : 0, sch = (wil - dd) / (pa.zwaar + pb.zwaar); pa.x -= ux * sch * pa.zwaar; pa.z -= uz * sch * pa.zwaar; pb.x += ux * sch * pb.zwaar; pb.z += uz * sch * pb.zwaar; } } }
        L.forEach(function(q){ if (q.q.kee && d.vlucht > 0 || B[1] - br > 2 * MR) return; var dx = q.x - B[0], dz = q.z - B[2], dd = Math.hypot(dx, dz), wil = (MR * 0.72 + br) * g; if (dd < wil){ var ux = dd > 0.05 ? dx / dd : -d.s, uz = dd > 0.05 ? dz / dd : 0; q.x = B[0] + ux * wil; q.z = B[2] + uz * wil; } });
      }
      /* niemand loopt door het net of de palen */
      L.forEach(function(q){ var gr = GX - 0.9 * g; if (Math.abs(q.z) < DOELB + MR + 0.2) q.x = klem(q.x, -gr, gr); });
      L.forEach(function(q){
        var M = mannen[q.i], w = { ox: q.x - q.q.x, oz: q.z - q.q.z, y: q.q.y || 0, rol: q.q.rol || 0, plat: q.q.plat || 0 }; if (!M || d.snap) M = mannen[q.i] = { ox: w.ox, oz: w.oz, y: w.y, rol: w.rol, plat: w.plat, lx: q.x, lz: q.z, v: 0, loop: 0 };
        var gk = glad(14); M.ox += (w.ox - M.ox) * gk; M.oz += (w.oz - M.oz) * gk; ['y', q.q.duik ? 'y' : 'rol', 'plat'].forEach(function(k){ M[k] += (w[k] - M[k]) * glad(q.q.kee ? 26 : 15); });
        if (q.q.duik){ var rw = 1.4 * (c.r[2] * q.q.duik >= 0 ? 1 : -1); M.rol += (rw - M.rol) * glad(22); }
        var x = q.q.x + M.ox, z = q.q.z + M.oz, v = dt ? Math.hypot(x - M.lx, z - M.lz) / dt : 0; M.v += (Math.min(9, v) - M.v) * glad(7); M.loop += dt * (4 + M.v * 1.6); M.lx = x; M.lz = z;
        q.px = x; q.pz = z; q.hup = Math.abs(Math.sin(M.loop)) * 0.2 * Math.min(1, M.v / 4) + (q.q.hup ? Math.abs(Math.sin((d.tijd || 0) * 8 + q.i)) * 0.75 : 0); q.M = M;
        q.af = (x - c.oog[0]) * c.f[0] + (0 - c.oog[1]) * c.f[1] + (z - c.oog[2]) * c.f[2];
      });
      var hy = klem(0.5 - (c.f[1] / Math.max(0.05, Math.hypot(c.f[0], c.f[2]))) * c.fl / H, -0.4, 1);
      T.teken(m, W, H, c.fl, { hy: hy, oog: c.oog, juich: d.juich, tijd: d.tijd, knip: veldkant ? 0 : d.s * klem((g - 0.01) / 0.12, 0, 1), dim: veldkant ? 0.2 * klem(d.vlucht * 6, 0, 1) * (1 - d.juich) : 0, zonderDak: g < 0.72 });
      /* de schaduwen op het gras: ze liggen er plat op en komen niet in de diepte terecht */
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); var n = 0;
      L.forEach(function(q){ var hoog = q.M.y + q.hup, k = 1 - klem(hoog / 5, 0, 0.45); vlak4(n++, [q.px + hoog * 0.35, 0.03, q.pz - hoog * 0.4 + 0.05], [R * 1.02 * k, 0, 0], [0, 0, R * lerp(0.52, 0.9, q.M.plat) * k]); }); vlekken(m, n, [0.03, 0.06, 0.24, 0.42]); n = 0; L.forEach(function(q){ var hoog = q.M.y + q.hup, k = 1 - klem(hoog / 1.6, 0, 1); if (k <= 0) return; var tc = eenh([c.oog[0] - q.px, 0, c.oog[2] - q.pz]), ts = R * g * (0.2 + 0.5 * q.M.plat); vlak4(n++, [q.px + tc[0] * ts, 0.04, q.pz + tc[2] * ts], [R * lerp(0.5, 0.95, q.M.plat) * k, 0, 0], [0, 0, R * lerp(0.26, 0.85, q.M.plat) * k]); }); if (n) vlekken(m, n, [0.02, 0.04, 0.17, 0.62]);
      var bh = Math.max(0, B[1] - br), bk = klem(1 - bh / 9, 0.45, 1); vlak4(0, [B[0] + bh * 0.35, 0.035, B[2] - bh * 0.4], [br * 1.5 / bk, 0, 0], [0, 0, br * 1.25 / bk]); vlekken(m, 1, [0.03, 0.06, 0.24, 0.62 * bk]);
      /* het spoor van het schot: een lichte streep die achter de bal uitdooft */
      if (d.snap || (hist.length && Math.hypot(hist[0][0] - B[0], hist[0][2] - B[2]) > 9)) hist = []; if (dt || !hist.length) hist.unshift(B.slice()); if (hist.length > 26) hist.length = 26;
      if (d.vlucht > 0 && !d.net){ n = 0; for (a = 0; a < hist.length - 1 && n < 26; a++){ var h0 = hist[a], h2 = hist[a + 1], ri = min(h2, h0), ln = Math.hypot(ri[0], ri[1], ri[2]); if (ln < 0.05) continue; var bq = eenh(kruis(ri, min(h0, c.oog))), sm = br * 0.62 * (1 - a / hist.length); vlak4(n++, v3(h0, h2, 0.5), maal(ri, 0.75), maal(bq, sm)); } if (n) vlekken(m, n, [1, 0.93, 0.62, 0.5]); }
      gl.depthMask(true); gl.disable(gl.BLEND);
      /* de munten. Van bovenaf liggen de maker en de bal voor de anderen; in de aanvlucht loopt dat naar nul */
      var voor = 10 * (1 - zacht((g - 0.35) / 0.6)), maker = null;
      L.sort(function(p, q){ return p.af - q.af; });
      var P = X.gebruik(X.prog('munt')); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform3fv(X.U(P, 'zon'), ZON); gl.uniform3fv(X.U(P, 'oog'), c.oog); gl.bindTexture(gl.TEXTURE_2D, atT); gl.uniform1i(X.U(P, 's'), 0); gl.uniform1f(X.U(P, 'sc'), R);
      X.attr(P, 'p', muntB.p, 3); X.attr(P, 'n', muntB.n, 3); X.attr(P, 'd', muntB.d, 1);
      L.forEach(function(q){ if (q.af < 1.2) return;
        /* rechtop naar de camera; wie valt ligt plat */
        var naar = eenh([c.oog[0] - q.px, 0, c.oog[2] - q.pz]), kant = lerp(q.i % 2 ? 0.2 : -0.2, 0, Math.min(1, q.M.plat + Math.abs(q.M.rol))), nx = naar[0] * Math.cos(kant) - naar[2] * Math.sin(kant), nz = naar[0] * Math.sin(kant) + naar[2] * Math.cos(kant);
        /* van boven gezien helt de munt mee */
        var hel = lerp(Math.asin(klem(-c.f[1], 0, 0.95)) * lerp(1, 0.55, g), 1.35, q.M.plat), z = [nx * Math.cos(hel), Math.sin(hel), nz * Math.cos(hel)], x = eenh(kruis([0, 1, 0], z)), y = kruis(z, x);
        var py = Math.max(R * Math.cos(hel) + 0.17 * R * Math.sin(hel), 0.2 * R) + 0.02 + q.M.y + q.hup; py = lerp(d.midden, py, g); q.py = py;
        gl.uniform1f(X.U(P, 'vo'), q.q.mak ? voor : 0); gl.uniform3f(X.U(P, 'pl'), q.px, py, q.pz); gl.uniformMatrix3fv(X.U(P, 'rt'), false, [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]]); gl.uniform1f(X.U(P, 'draai'), q.M.rol); gl.uniform3fv(X.U(P, 'ring'), q.q.k === 2 ? [0.95, 0.84, 0.29] : ringD[q.q.k]); gl.uniform4f(X.U(P, 'uv'), (q.i % 8) / 8, Math.floor(q.i / 8) / 4, 1 / 8, 1 / 4); gl.drawArrays(gl.TRIANGLES, 0, muntB.m);
        /* wie scoort heeft een gele ring: een iets grotere munt erachter */
        if (q.q.mak){ maker = q; gl.uniform3fv(X.U(P, 'ring'), [0.97, 0.84, 0.25]); gl.uniform3f(X.U(P, 'pl'), q.px - z[0] * R * 0.1, py - z[1] * R * 0.1, q.pz - z[2] * R * 0.1); gl.uniform1f(X.U(P, 'sc'), R * 1.17); gl.drawArrays(gl.TRIANGLES, 0, muntB.m); gl.uniform1f(X.U(P, 'sc'), R); } });
      /* de bal rolt precies zo ver als hij aflegt */
      if (oudB && rot && !d.snap){ var bx = B[0] - oudB[0], bz = B[2] - oudB[2], bl = Math.hypot(bx, bz); if (bl > 0.0005 && bl < 6){ var hk = Math.min(bl / br, 0.9), ax = [bz / bl, 0, -bx / bl], cs = Math.cos(hk), sn = Math.sin(hk), q1 = [cs + ax[0] * ax[0] * (1 - cs), ax[2] * sn, ax[0] * ax[2] * (1 - cs), -ax[2] * sn, cs, ax[0] * sn, ax[0] * ax[2] * (1 - cs), -ax[0] * sn, cs + ax[2] * ax[2] * (1 - cs)], nr = []; for (a = 0; a < 3; a++) for (b2 = 0; b2 < 3; b2++) nr[a * 3 + b2] = q1[b2] * rot[a * 3] + q1[3 + b2] * rot[a * 3 + 1] + q1[6 + b2] * rot[a * 3 + 2]; var ra = eenh(nr.slice(0, 3)), rb = nr.slice(3, 6), rp = punt(ra, rb); rb = eenh([rb[0] - ra[0] * rp, rb[1] - ra[1] * rp, rb[2] - ra[2] * rp]); rot = ra.concat(rb, kruis(ra, rb)); } }
      oudB = B.slice(); P = X.gebruik(X.prog('bal'));
      /* het vierkantje van de bal staat dwars op de blik */
      var bn = eenh(min(c.oog, B)), br3 = eenh(kruis(c.u, bn)), bu = kruis(bn, br3), bz2 = punt(min(B, c.oog), c.f); if (!rot) rot = balStand(br3, bu, bn);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform3fv(X.U(P, 'pl'), B); gl.uniform3fv(X.U(P, 're'), br3); gl.uniform3fv(X.U(P, 'bo'), bu); gl.uniform3fv(X.U(P, 'na'), bn); gl.uniformMatrix3fv(X.U(P, 'rt'), false, rot); gl.uniform1f(X.U(P, 'vo'), voor * 1.5); gl.uniform1f(X.U(P, 'sc'), br); gl.uniform1f(X.U(P, 'px'), klem(bz2 / (c.fl * br), 0.002, 0.3)); gl.uniform3fv(X.U(P, 'zon'), ZON); X.attr(P, 'p', balB.p, 2); gl.drawArrays(gl.TRIANGLES, 0, balB.m); gl.disable(gl.BLEND);
      /* het net: bolt op waar de bal hem raakt en trilt na */
      if (d.net || deukNa){ deuk.s = d.s; deuk.u = d.net ? d.net.u : 0; deuk.y = d.net ? d.net.y : 1; deuk.z = d.net ? d.net.z : 0; deuk.t = d.net ? d.net.t : 9; deukNa = d.net ? 1 : 0; T.net(m, 1, deuk); } else T.net(m, 1);
      /* het naamkaartje boven de maker, tot het schot vertrekt */
      var nz = 1 - klem(d.vlucht * 8, 0, 1); if (maker && maker.q.naam && nz > 0 && maker.af > 1.2){
        if (naamNu !== maker.q.naam){ naamNu = maker.q.naam; naamKaart(); }
        /* onder de balk met de stand vervaagt het */
        var ph = 15 * dpr * maker.af / c.fl, pu = R * 1.25 + ph; nz *= klem((c.py - (punt(min([maker.px, maker.py, maker.pz], c.oog), c.u) + pu + ph) * c.fl / maker.af) / dpr / 14 - 4.4, 0, 1); vlak4(0, [maker.px + c.u[0] * pu, maker.py + c.u[1] * pu, maker.pz + c.u[2] * pu], maal(c.r, ph * 8), maal(c.u, -ph)); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); vlekken(m, 1, [1, 1, 1, nz], naamT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }
      cv.style.opacity = '1';
      api.ms = performance.now() - t0; return true;
    }
    var api = { klaarzetten: klaarzetten, begin: begin, teken: teken, eind: eind, weg: weg, gezichten: function(l){ if (staat === 'klaar') gezichten(l); }, staat: function(){ return staat; }, aan: function(){ return aan; }, cv: cv, ms: 0 };
    return api;
  }
  /* de camera van de gewone herhaling (CSS) in meters, zie proj() in clubbaas-speler.js */
  function cssCam(s){
    var th = s.k * PI / 180, ct = Math.cos(th), sn = Math.sin(th), sc = s.op ? s.fw / 68 : s.fw / 105, dy = -(s.fy + s.fh), v = s.fh + dy * ct + s.P * sn, h = -dy * sn + s.P * ct, u = s.bx / 2 - s.fx, K;
    if (s.op){ var kx = (s.fh / 105) / sc; K = { oog: [LX - v / (s.fh / 105), h / sc, u / sc - LZ], r: [0, 0, 1], u: [ct, sn, 0], f: [sn, -ct, 0], kx: kx }; K.oog[0] = (LX - v / (sc * kx)) * kx; }
    else K = { oog: [u / sc - LX, h / sc, v / sc - LZ], r: [1, 0, 0], u: [0, sn, -ct], f: [0, -ct, -sn], kx: 1 };
    K.fl = s.P * s.z; K.px = s.ox + s.cx + (s.bx / 2 - s.cx) * s.z; K.py = s.oy + s.cy - s.cy * s.z; return K;
  }
  return { kan: kan, open: openStadion, goal: goal, cssCam: cssCam, deel: { bouw: bouw, maakGl: maakGl, toneel: toneel, munt: maakMunt, stand: balStand, logo: logoVan, bron: svgBron, VM: VS_MUNT, FM: FS_MUNT, VB: VS_BAL, FB: FS_BAL }, maten: { GX: GX, LX: LX, LZ: LZ, DOELH: DOELH, DIEP: DIEP, BALR: BALR, MR: MR } };
})();
