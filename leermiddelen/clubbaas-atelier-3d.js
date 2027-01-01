/* CLUBBAAS, (2.1) HET PODIUM VAN HET ATELIER: een klein eigen WebGL2-toneel met een los hangend tenue. Geen bibliotheken.
   Laadt alleen als het apparaat 3D aankan en de leerling geen rustig beeld koos (clubbaas-atelier.js). weg(true) ruimt alles op.
   Maten in "tekenmaat": x 0..120 (midden 60), y 0..215 naar beneden, net als tenueSvg.
   De stof krijgt plaatjes (canvas) voor kleur en een tweede plaatje voor hoogte (rood) en glans (groen). */
window.ATELIER3D = (function(){
  'use strict';
  var PI = Math.PI;
  function zacht(a, b, x){ var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function meng(a, b, t){ return a + (b - a) * t; }
  function reeks(p){ /* vloeiende lijn door punten (Catmull-Rom, monotoon genoeg) */
    return function(y){
      if (y <= p[0][0]) return p[0][1]; if (y >= p[p.length - 1][0]) return p[p.length - 1][1];
      var i = 0; while (y > p[i + 1][0]) i++;
      var a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], h = c[0] - b[0], t = (y - b[0]) / h;
      var m1 = i ? (c[1] - a[1]) / (c[0] - a[0]) * h : c[1] - b[1], m2 = i + 2 < p.length ? (d[1] - b[1]) / (d[0] - b[0]) * h : c[1] - b[1];
      var t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2;
    };
  }
  function keer(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function min(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function plus(a, b, s){ return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]; }
  function punt(a, b){ return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function een(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  /* ---------- het lijf ---------- */
  var RIB = 9.6, NN = 2.35;
  var BREED = reeks([[RIB, 15.5], [11, 20], [14, 28.5], [17, 33.5], [21, 37], [27, 38], [36, 35.6], [48, 32.6], [70, 30.6], [95, 31.2], [121, 33.4]]);
  var DIEP = reeks([[RIB, 9], [12, 10.4], [16, 12.6], [22, 15.6], [32, 18.2], [46, 19.2], [70, 17.6], [95, 17.6], [121, 19]]);
  function sp(v, p){ return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), p); }
  /* booglengte per hoogte, zodat een patroon om het lijf niet uitrekt */
  var boog = {};
  function rij(y){
    var k = Math.round(y * 40); if (boog[k]) return boog[k];
    var W = BREED(k / 40), D = DIEP(k / 40), l = [0], n = 48, ox = 0, oz = D;
    for (var i = 1; i <= n; i++){ var h = PI / 2 * (1 - i / n), x = W * sp(Math.cos(h), 2 / NN), z = D * sp(Math.sin(h), 2 / NN); l.push(l[i - 1] + Math.hypot(x - ox, z - oz)); ox = x; oz = z; }
    return (boog[k] = l);
  }
  function boogVan(h, y){ /* h: 0..PI/2 hoek vanaf de zijkant */
    var l = rij(y), t = (1 - h / (PI / 2)) * 48, i = Math.min(47, Math.floor(t)); return l[i] + (l[i + 1] - l[i]) * (t - i);
  }
  function hoekVan(s, y){ var l = rij(y), i = 0; if (s >= l[48]) return 0; while (l[i + 1] < s) i++; return PI / 2 * (1 - (i + (s - l[i]) / (l[i + 1] - l[i])) / 48); }
  /* plooien: [x1, y1, x2, y2, breedte, hoogte] in tekenmaat, links en rechts net anders */
  var PLOOI = [[25, 47, 45, 61, 3, .95], [95, 46, 74, 63, 3.2, .9], [24, 53, 50, 79, 3.8, .8], [96, 54, 71, 77, 3.4, .75], [23, 60, 37, 88, 3, .7], [97, 62, 84, 90, 3.2, .7],
    [24, 92, 46, 99, 2.6, .7], [96, 90, 70, 98, 2.8, .65], [22, 101, 40, 105, 2.4, .7], [98, 100, 80, 106, 2.4, .6], [44, 18, 40, 38, 3, .4], [77, 18, 81, 37, 3, .4],
    [48, 104, 44, 121, 3, .7], [66, 100, 69, 121, 3.4, .6], [83, 106, 80, 121, 2.8, .7], [32, 104, 31, 121, 2.6, .6], [57, 88, 58, 110, 4, .35]];
  var PLOOIA = [[25, 47, 47, 56, 3, .9], [95, 46, 72, 57, 3.2, .85], [24, 54, 52, 70, 3.6, .7], [96, 55, 68, 72, 3.4, .7], [23, 64, 36, 90, 3, .7], [97, 63, 85, 92, 3.2, .7], [25, 92, 50, 98, 2.8, .7], [95, 94, 72, 101, 2.8, .65],
    [50, 100, 47, 121, 3, .7], [70, 104, 73, 121, 3.4, .6], [36, 106, 34, 121, 2.8, .6], [85, 104, 86, 121, 2.6, .7], [58, 18, 58, 34, 5, .3]];
  function plooi(lijst, x, y){
    var s = 0;
    for (var i = 0; i < lijst.length; i++){
      var p = lijst[i], dx = p[2] - p[0], dy = p[3] - p[1], L = dx * dx + dy * dy, t = ((x - p[0]) * dx + (y - p[1]) * dy) / L;
      if (t < -.2 || t > 1.2) continue;
      var a = ((x - p[0]) * dy - (y - p[1]) * dx) / Math.sqrt(L) / p[4]; if (a > 4 || a < -4) continue;
      s += p[5] * (Math.exp(-a * a * 1.3) - .75 * Math.exp(-(a - 1.25) * (a - 1.25) * 1.6)) * zacht(-.2, .25, t) * (1 - zacht(.55, 1.2, t));
    }
    return s;
  }
  function lijf(h, y){ /* h 0..2PI; 0..PI voor, PI..2PI achter */
    var W = BREED(y), D = DIEP(y), c = Math.cos(h), s = Math.sin(h), voor = s >= 0;
    var x = W * sp(c, 2 / NN), z = D * sp(s, 2 / NN), q = boogVan(Math.asin(Math.min(1, Math.abs(s))), y), ax = 60 + ((c < 0) === voor ? -q : q);
    var rand = zacht(0, .5, Math.abs(s)), zoom = zacht(84, 121, y);
    var f = plooi(voor ? PLOOI : PLOOIA, ax, y) * rand + zoom * zoom * .75 * Math.sin(ax * .42 + (voor ? 0 : 2) + y * .02) * rand;
    var nl = Math.hypot(x / W / W, z / D / D) || 1;
    z += (voor ? 1.2 : 1.6) * zacht(26, 46, y) * (1 - zacht(46, 78, y)) * Math.abs(s) * (voor ? 1 : -1); /* borst en schouderbladen */
    return { p: [x + x / W / W / nl * f, -y, z + z / D / D / nl * f], uv: [ax / 120, y / 130], f: f };
  }
  function opLijf(ax, y, achter){ var q = Math.abs(ax - 60), h = hoekVan(q, y); if (ax < 60) h = PI - h; return achter ? 2 * PI - h : h; }

  /* ---------- halslijn (in tekenmaat); dezelfde lijn knipt het gat in het plaatje ---------- */
  var Y0 = 10.4;
  function halsLijn(soort, f, achter){ /* f 0..1 van rechts naar links in beeld */
    var q0 = rij(Y0)[48] - .02, k = Math.cos(PI * f), s = Math.sin(PI * f), diepte = achter ? 3 : soort === 'v' ? 24 : soort === 'polo' ? 13 : soort === 'opstaand' ? 8.6 : soort === 'boot' ? 7.4 : 12.4;
    var y = Y0 + diepte * (achter ? s : soort === 'v' ? Math.pow(1 - Math.abs(k), .92) : soort === 'polo' ? Math.pow(1 - Math.abs(k), .7) : Math.pow(s, .95));
    return [60 + q0 * k * (soort === 'boot' && !achter ? 1 : 1), y];
  }

  /* ---------- roosters bouwen ---------- */
  function rooster(nu, nv, fn, rond){ /* rond: de vorm sluit in de rondte, dus ook de naad krijgt een vloeiende normaal */
    var v = new Float32Array((nu + 1) * (nv + 1) * 9), idx = new Uint32Array(nu * nv * 6), o = 0, e = .0025, i, j, stem = 0;
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++){
      var u = i / nu, w = j / nv, a = fn(u, w), u1 = fn(rond ? u + e : Math.min(1, u + e), w).p, u0 = fn(rond ? u - e : Math.max(0, u - e), w).p, w1 = fn(u, Math.min(1, w + e)).p, w0 = fn(u, Math.max(0, w - e)).p;
      var n = een(keer(min(w1, w0), min(u1, u0)));
      if (a.uit) stem += punt(n, a.uit) > 0 ? 1 : -1;
      v.set([a.p[0], a.p[1], a.p[2], n[0], n[1], n[2], a.uv[0], a.uv[1], a.ao == null ? 1 : a.ao], o); o += 9;
    }
    if (stem < 0) for (o = 3; o < v.length; o += 9){ v[o] *= -1; v[o + 1] *= -1; v[o + 2] *= -1; }
    o = 0;
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++){
      var p = j * (nu + 1) + i, r = p + nu + 1;
      if (stem >= 0) idx.set([p, r, p + 1, p + 1, r, r + 1], o); else idx.set([p, p + 1, r, p + 1, r + 1, r], o);
      o += 6;
    }
    return { v: v, i: idx };
  }
  /* meer roosters als een onderdeel */
  function samen(L){
    var nv = 0, ni = 0; L.forEach(function(r){ nv += r.v.length; ni += r.i.length; });
    var v = new Float32Array(nv), idx = new Uint32Array(ni), a = 0, b = 0;
    L.forEach(function(r){ v.set(r.v, a); for (var i = 0; i < r.i.length; i++) idx[b + i] = r.i[i] + a / 9; a += r.v.length; b += r.i.length; });
    return { v: v, i: idx };
  }
  /* het armsgat: een lijn over het lijf van de schouder (h = 0) voorlangs naar de oksel (h = PI). De mouw begint precies op die lijn */
  var ARM = { boven: 14.6, onder: 45.5, diep: .74 };
  function armY(h){ return meng(ARM.boven, ARM.onder, (1 - Math.cos(h)) / 2); }
  function armHoek(y){ var c = 1 - 2 * (y - ARM.boven) / (ARM.onder - ARM.boven); return Math.abs(c) >= 1 ? 0 : ARM.diep * Math.pow(1 - c * c, .42); }
  function armPunt(kant, h){ /* h: 0 schouder, positief voorlangs, negatief achterlangs */
    var y = armY(h), b = armHoek(y), voor = Math.sin(h) >= 0; return lijf(kant > 0 ? (voor ? b : 2 * PI - b) : (voor ? PI - b : PI + b), y).p;
  }
  function lijfVlak(achter){
    return rooster(110, 150, function(u, w){
      var y = RIB + (121.5 - RIB) * (w < .25 ? w * w * 1.6 + w * .1 : .125 + (w - .25) * (.875 / .75));
      var h = achter ? PI + 1e-6 + (PI - 2e-6) * u : PI * u, a = lijf(h, y), ax = a.uv[0] * 120, q = Math.abs(ax - 60);
      var oksel = 1 - .5 * zacht(24, 38, q) * zacht(24, 40, y) * (1 - zacht(58, 84, y));
      var inMouw = zacht(.02, .16, armHoek(y) - Math.min(PI * u, PI - PI * u)); /* wat in de mouw zit, is donker */
      a.uit = [a.p[0], 0, a.p[2]]; a.ao = Math.min(1, oksel * (1 - Math.max(0, -a.f) * .22)) * (1 - .85 * inMouw); return a;
    });
  }
  function mouw(kant){ /* kant 1: rechts in beeld, -1: links */
    var dx = .66, dy = -.751, mx = 48.8, my = -53.6; /* de richting van de arm, en het midden van de boord */
    return rooster(80, 64, function(u, w){
      var h = (u - .5) * 2 * PI, c = Math.cos(h), s = Math.sin(h), A = armPunt(kant, h), a = [A[0] * kant, A[1], A[2]];
      var rb = 11.9 + .22 * Math.sin(h * 5 + 1), e = [mx - dy * rb * c, my + dx * rb * c, s * 11.5 - .8], L = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]);
      /* boven loopt de stof eerst door in de lijn van de schouder, onder gaat hij meteen met de arm mee */
      var k = (1 + c) / 2, t0 = een([meng(dx, .93, k * k), meng(dy, -.36, k * k), .3 * s]), t2 = w * w, t3 = t2 * w, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + w, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2, p = [];
      for (var i = 0; i < 3; i++) p.push(h0 * a[i] + h1 * t0[i] * L * 1.05 + h2 * e[i] + h3 * [dx, dy, 0][i] * L * .95);
      var uit = [-dy * c, dx * c, s], d = (mx - p[0]) * dx + (my - p[1]) * dy; /* d: hoe ver nog tot de boord */
      var golf = (.8 * Math.sin(d * .55 - h * 1.3) + .5 * Math.sin(d * .33 + h * 2.1 + 1)) * (1 - .6 * c) * zacht(.08, .4, w) * (1 - zacht(.7, .86, w));
      var naad = -.15 + .55 * zacht(0, .035, w) - .3 * zacht(.05, .3, w) + .35 * zacht(.845, .87, w); /* een bolle naad bij het armsgat, en de boord ligt iets op */
      p = plus(p, uit, golf * .7 + naad);
      return { p: [kant * p[0], p[1], p[2]], uv: [kant > 0 ? 1 - u : u, Math.max(0, 1 - d / 40)], ao: (1 - .42 * zacht(.1, -1, c) * (1 - .4 * w)) * (.55 + .45 * zacht(0, .05, w)), uit: [kant * uit[0], uit[1], uit[2]] };
    }, true);
  }
  /* kraag: een geribde band langs de halslijn, met een ronde bovenkant */
  function halsRing(soort){
    var n = 200, P = [], N = [], T = [], B = [], i;
    for (i = 0; i <= n; i++){
      var f = i / n, a = f < .5, g = a ? f * 2 : (1 - f) * 2, l = halsLijn(soort, a ? g : g, !a), h = opLijf(l[0], l[1], !a), q = lijf(h, l[1]).p, e = .02;
      P.push(q); var q1 = lijf(h + e, l[1]).p, q0 = lijf(h - e, l[1]).p, y1 = lijf(h, l[1] + .3).p, y0 = lijf(h, l[1] - .3).p, nn = een(keer(min(y0, y1), min(q1, q0)));
      if (nn[0] * q[0] + nn[2] * q[2] + nn[1] * 2 < 0) nn = nn.map(function(x){ return -x; }); N.push(nn);
    }
    for (i = 0; i < 6; i++) P = P.map(function(x, j){ if (Math.abs(j - n / 2) > n * .06 && j > n * .06 && j < n * .94) return x; var a = P[(j - 1 + n) % n], b = P[(j + 1) % n]; return [0, 1, 2].map(function(c){ return (a[c] + x[c] * 2 + b[c]) / 4; }); }); P[n] = P[0];
    function glad(L, keren){ for (var k = 0; k < keren; k++) L = L.map(function(x, j){ var a = L[(j - 1 + n) % n], b = L[(j + 1) % n]; return [0, 1, 2].map(function(c){ return (a[c] + x[c] * 2 + b[c]) / 4; }); }); return L.map(een); }
    N = glad(N, 26);
    for (i = 0; i <= n; i++) T.push(een(min(P[(i + 1) % n], P[(i - 1 + n) % n])));
    T = glad(T, soort === 'v' ? 2 : 8);
    for (i = 0; i <= n; i++){ var b = een(keer(T[i], N[i])), naar = [-P[i][0], 14 + 8, -P[i][2]]; if (punt(b, naar) < 0) b = b.map(function(x){ return -x; }); B.push(b); }
    B = glad(B, 3); var R = [];
    /* boven op de schouder staat de band als een kegel om de nek; naar de punt van een V volgt hij de stof */
    for (i = 0; i <= n; i++){ var p = P[i], rx = -p[0], rz = -(p[2] - 2), rl = Math.hypot(rx, rz) || 1, st = soort === 'opstaand' ? .32 : .72, k = een([rx / rl * st, 1, rz / rl * st]), m = zacht(1.5, 13, -p[1] - Y0) * (soort === 'v' || soort === 'polo' ? .85 : .3); R.push([0, 1, 2].map(function(c){ return k[c] * (1 - m) + B[i][c] * m; })); }
    R = glad(R, soort === 'v' ? 2 : 8);
    for (i = 0; i <= n; i++){ var o = een(keer(R[i], T[i])); if (punt(o, N[i]) < 0) o = o.map(function(x){ return -x; }); N[i] = o; } N = glad(N, soort === 'v' ? 2 : 8);
    return { P: P, N: N, B: B, R: R, n: n };
  }
  function kraagVlak(soort){
    var R = halsRing(soort), op = soort === 'opstaand' ? 8.4 : soort === 'polo' ? 4.4 : soort === 'boot' ? 2.6 : 3.5, dik = 1.05, omhoog = soort === 'opstaand' ? 1.5 : soort === 'polo' ? .9 : .5;
    return rooster(R.n, 18, function(u, w){
      var i = Math.min(R.n - 1, Math.floor(u * R.n)), t = u * R.n - i, P = R.P[i].map(function(x, k){ return meng(x, R.P[i + 1][k], t); }), N = R.N[i].map(function(x, k){ return meng(x, R.N[i + 1][k], t); }), B = R.B[i].map(function(x, k){ return meng(x, R.B[i + 1][k], t); });
      var r = een(R.R[i].map(function(x, k){ return meng(x, R.R[i + 1][k], t); })), o, d, uit;
      if (w < .5){ var a = w / .5; o = meng(soort === 'v' ? -2 : -1.2, op, a); d = a < .06 ? -.3 : dik; uit = N; }
      else if (w < .72){ var b = (w - .5) / .22 * PI; o = op + Math.sin(b) * dik * .8; d = Math.cos(b) * dik; uit = null; }
      else { var c = (w - .72) / .28; o = meng(op, -1, c); d = -dik; uit = null; }
      return { p: plus(plus(P, r, o), N, d + .25), uv: [u, w], uit: uit, ao: w > .7 ? .6 : .82 + .18 * zacht(0, .2, w) };
    });
  }
  /* de omgeslagen flappen van een polokraag */
  function flapVlak(){
    var R = halsRing('polo');
    return rooster(150, 16, function(u, w){
      /* van de rechter punt voor, achterom, naar de linker punt voor */
      var f = (.262 + u * .976) % 1; f = (1 - f + 1) % 1; f = (f + .5) % 1; 
      f = (.25 + .02 + u * (1 - .04)) % 1;
      var i = Math.min(R.n - 1, Math.floor(f * R.n)), t = f * R.n - i, P = R.P[i].map(function(x, k){ return meng(x, R.P[(i + 1) % R.n][k], t); }), N = een(R.N[i].map(function(x, k){ return meng(x, R.N[(i + 1) % R.n][k], t); })), B = R.R[i];
      var r = B, punthoek = Math.pow(Math.abs(u - .5) * 2, 6), lang = 8.6 + punthoek * 5;
      var top = plus(P, r, 4.6), q = plus(plus(top, B, -lang * w), N, 1.5 + 1.3 * Math.sin(Math.min(1, w * 1.4) * PI) + .5 * w);
      var zij = (u < .5 ? -1 : 1) * punthoek * w * 4.4; q[0] += zij;
      return { p: q, uv: [u, w], uit: N, ao: 1 };
    });
  }
  function broekVlak(kant){
    return rooster(90, 64, function(u, w){
      var y = meng(115, 164, w), kruis = 142, s = Math.pow(zacht(119, kruis, y), 2.6), a = 2 * PI * u, b = PI * u;
      var Wb = meng(28, 34.5, zacht(116, 142, y)), D = meng(15.5, 18.6, zacht(116, 140, y)), cx = meng(17.6, 20.2, zacht(130, 164, y)), rx = meng(16.7, 17, zacht(130, 164, y)), rz = meng(17.8, 17, zacht(140, 164, y));
      var hx = Wb * sp(Math.sin(b), .86), hz = D * sp(Math.cos(b), .86), vx = cx - rx * sp(Math.cos(a), .94), vz = rz * sp(Math.sin(a), .94), x = meng(hx, vx, s), z = meng(hz, vz, s);
      var g = zacht(136, 164, y) * .7 * Math.sin(a * 4 + kant) + .8 * Math.sin((y - 118) * .3 + a * 1.5) * Math.exp(-Math.pow((y - 141) / 12, 2)) * (Math.abs(Math.cos(a)) * .6 + .2) + .45 * Math.sin(b * 24) * (1 - zacht(117, 130, y));
      x += Math.sin(b) * g * .8; z += Math.sin(a) * g;
      var ao = (1 - .5 * (1 - zacht(120, 131, y))) * (1 - .35 * zacht(.6, 1, Math.cos(a)) * s);
      return { p: [kant * x, -y, z], uv: [kant > 0 ? u : 1 - u, w], uit: [kant * (x - (s > .5 ? cx : 0)), 0, z], ao: ao };
    });
  }
  /* de sok: een kuit met een rechte scheen, een smalle enkel die in de schoen verdwijnt, en bovenaan een omgeslagen rand */
  var VOETX = 18.4, ENKELZ = -1.6;
  function sokVlak(kant){
    var voor = reeks([[172, 7.1], [178, 7.4], [186, 7], [195, 5.7], [203, 4.8], [206, 4.6], [209, 3.4]]), kuit = reeks([[172, 7.1], [178, 8.3], [184, 8.9], [191, 7.7], [198, 5.7], [203, 4.7], [206, 4.4], [209, 3.2]]), zij = reeks([[172, 7.2], [180, 7.8], [186, 7.5], [195, 5.7], [203, 4.4], [206, 4.2], [209, 3]]);
    return rooster(56, 72, function(u, w){
      var rand = w < .06, y = rand ? 175.4 - (w / .06) * 3.4 : 172 + (w - .06) / .94 * 37, a = (u - .25) * 2 * PI, c = Math.cos(a), s = Math.sin(a);
      var op = rand ? -.55 : .5 * (1 - zacht(177.6, 178.1, y)) * zacht(171.8, 172.6, y), plooi_ = .3 * Math.sin(y * 1.25 + Math.sin(a) * 1.6 + kant) * zacht(195, 200, y) * (1 - zacht(204, 207, y));
      var r = op + plooi_; return { p: [kant * (VOETX + (zij(y) + r) * c), -y, ENKELZ + ((s > 0 ? voor(y) : kuit(y)) + r) * s], uv: [u, rand ? 0 : (y - 172) / 40], uit: [kant * c, 0, s], ao: rand ? .45 : 1 - .45 * zacht(203, 206.5, y) };
    }, true);
  }
  /* de voetbalschoen: een zool met noppen, een bovenkant van zoolrand tot enkel, een voering en veters.
     Het plaatje (clubbaas-atelier.js, schoen): boven de bovenkant (rondom, hiel op 0 en 1, neus op .5), onderaan vakjes met een kleur */
  function schoenVlak(kant){
    var B = reeks([[-8.4, 4.3], [-4, 4.7], [1, 4.3], [6, 4.9], [11, 5.8], [15, 5.6], [19, 4.6]]), VAK = { zool: [.125, .89], veter: [.375, .89], voering: [.625, .89], nop: [.875, .89] };
    function op(x, y, z){ return [kant * (VOETX + x + z * .16), -215 + y, z]; }
    function omtrek(a, ruim){ var z = 5 - 13.2 * Math.cos(a), x = (B(z) + ruim) * sp(Math.sin(a), .66) - .9 * zacht(4, 18, z); return [x, z - ruim * Math.cos(a)]; }
    function boven(u, t){ /* t: 0 zoolrand, 1 enkel */
      var a = u * 2 * PI, o = omtrek(a, .05), c = Math.cos(a), s = Math.sin(a), neus = zacht(.1, -1, c);
      var e = [4.95 * s, 9.1 + 1.1 * Math.pow(Math.max(0, c), 2) + 1.9 * neus, ENKELZ - 5.5 * c], b = [o[0], 1.5, o[1]], L = Math.hypot(e[0] - b[0], e[1] - b[1], e[2] - b[2]);
      var m0 = [s * 1.2, meng(L * 1.15, 12.5, neus), -c * meng(1.5, 3.2, neus)], m1 = [-s * 1.2 * (1 - neus), meng(L * .8, 9.5, neus), -neus * 7.5 - (1 - neus) * .4 * c], t2 = t * t, t3 = t2 * t, p = [];
      for (var i = 0; i < 3; i++) p.push((2 * t3 - 3 * t2 + 1) * b[i] + (t3 - 2 * t2 + t) * m0[i] + (3 * t2 - 2 * t3) * e[i] + (t3 - t2) * m1[i]);
      p[1] += .35 * zacht(.88, .97, t); return p;
    }
    var L = [], uitB = function(u){ var a = u * 2 * PI; return [kant * Math.sin(a), .5, -Math.cos(a)]; };
    L.push(rooster(72, 30, function(u, w){ var p = boven(u, w); return { p: op(p[0], p[1], p[2]), uv: [u, w * .74 + .01], uit: uitB(u), ao: .72 + .28 * zacht(0, .12, w) }; }, true));
    /* de dikke rand van de voering, naar binnen omgeslagen */
    L.push(rooster(48, 8, function(u, w){ var p = boven(u, 1), a = u * 2 * PI, b = w * PI, n = [-Math.sin(a), 0, Math.cos(a)], d = (1 - Math.cos(b)) * .45 - .02; return { p: op(p[0] + n[0] * d, p[1] + Math.sin(b) * .55 - (w > .9 ? 2 : 0), p[2] + n[2] * d), uv: VAK.voering, uit: [0, 1, 0], ao: 1 - .5 * w }; }, true));
    /* de zool: een rand die iets uitsteekt, met een vlakke onderkant */
    L.push(rooster(72, 8, function(u, w){ var k = Math.min(1, w / .7), o = omtrek(u * 2 * PI, .1 + .42 * Math.sin(Math.min(1, k * 1.05) * PI)), dicht = w > .7 ? 1 - (w - .7) / .3 : 1, z = 5 + (o[1] - 5) * dicht; return { p: op(o[0] * dicht, meng(1.95, .55, k), z), uv: VAK.zool, uit: w > .7 ? [0, -1, 0] : uitB(u), ao: w > .7 ? .4 : 1 - .3 * k }; }, true));
    [[-2.6, -5], [2.6, -5], [-3.2, 6.5], [3.3, 6.5], [-3.3, 12], [2.5, 12]].forEach(function(n){
      L.push(rooster(12, 5, function(u, w){ var a = u * 2 * PI, k = Math.min(1, w / .8), r = meng(1.15, .8, k) * (w > .8 ? 0.01 : 1); return { p: op(n[0] + r * Math.cos(a), .75 - 1.7 * k, n[1] + r * Math.sin(a)), uv: VAK.nop, uit: [kant * Math.cos(a), -.2, Math.sin(a)], ao: .8 }; }, true)); });
    /* vijf veters over de wreef */
    function wreef(x, t){ var a = .3, b = .7, i, m; for (i = 0; i < 18; i++){ m = (a + b) / 2; if (boven(m, t)[0] > x) a = m; else b = m; } return boven((a + b) / 2, t); }
    [.5, .59, .68, .77, .86].forEach(function(t, nr){
      var half = 1.55 + nr * .12, P = [], i; for (i = 0; i <= 12; i++) P.push(wreef((i / 6 - 1) * half - .25, t + (nr % 2 ? 1 : -1) * (i / 12 - .5) * .035));
      var m = P[6], v = een(min(wreef(-.25, t + .03), wreef(-.25, t - .03))), n = een([0, -v[2], v[1]]); if (n[1] < 0) n = n.map(function(q){ return -q; });
      L.push(rooster(12, 8, function(u, w){ var f = Math.max(0, Math.min(11.999, u * 12)), j = Math.floor(f), q = f - j, b = w * 2 * PI, eind = Math.sin(Math.max(0, Math.min(1, u)) * PI), hoog = .5 * Math.pow(eind, .4) - .25, c = [0, 1, 2].map(function(x){ return meng(P[j][x], P[j + 1][x], q); }), uit = plus([n[0] * Math.sin(b), n[1] * Math.sin(b), n[2] * Math.sin(b)], v, Math.cos(b));
        c = plus(plus(c, n, hoog), uit, .36); return { p: op(c[0], c[1], c[2]), uv: VAK.veter, uit: [kant * uit[0], uit[1], uit[2]], ao: 1 }; }));
    });
    return samen(L);
  }
  function podiumVlak(){
    var L = [[0, 0], [40, 0], [47.2, 0], [48, -.8], [48, -5.6], [48.6, -6], [58, -6], [59, -6.8], [59, -13], [60, -13.4]];
    return rooster(120, (L.length - 1) * 4, function(u, w){
      var t = w * (L.length - 1), i = Math.min(L.length - 2, Math.floor(t)), f = t - i, r = meng(L[i][0], L[i + 1][0], f), y = meng(L[i][1], L[i + 1][1], f), a = u * 2 * PI;
      return { p: [r * Math.sin(a), -216 + y, r * Math.cos(a)], uv: [r / 60, -y / 14], uit: [Math.sin(a) * .5, 1, Math.cos(a) * .5], ao: 1 };
    });
  }

  var vorm = {}; function vast(n, f){ return vorm[n] || (vorm[n] = f()); }
  /* ---------- schaduwprogramma's ---------- */
  var DRAAI = 'uniform float uHoek,uSlinger,uDraait;vec3 dr(vec3 p,float y){float a=uDraait*(uHoek-uSlinger*clamp((-y-10.)/110.,0.,1.8));float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}';
  var VS = '#version 300 es\nlayout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in float aA;uniform mat4 uM,uL;' + DRAAI + 'out vec3 vP,vN,vQ;out vec2 vU;out float vA;out vec4 vS;void main(){vQ=aP;vP=dr(aP,aP.y);vN=dr(aN,aP.y);vU=aU;vA=aA;vS=uL*vec4(vP+vN*.7,1.);gl_Position=uM*vec4(vP,1.);}';
  var FS = '#version 300 es\nprecision highp float;precision highp sampler2DShadow;in vec3 vP,vN,vQ;in vec2 vU;in float vA;in vec4 vS;out vec4 uit;' +
    'uniform sampler2D uKleur,uVlak,uLogo;uniform sampler2DShadow uDonker;uniform vec3 uOog,uBinnen,uLed,uLicht;uniform float uSoort,uStof,uStap,uGloei,uDonkerThema,uLogoAan;uniform vec4 uLogoVak,uHeet;uniform vec2 uMaat;' +
    'vec3 lin(vec3 c){return pow(c,vec3(2.2));}' +
    'float schaduw(){vec3 q=vS.xyz/vS.w*.5+.5;float s=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=texture(uDonker,vec3(q.xy+vec2(i,j)*1.1/1536.,q.z-.0022));return s/25.;}' +
    'float vak(vec2 p,vec4 r){vec2 d=abs(p-r.xy)-r.zw;return max(d.x,d.y);}' +
    'float ruis(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.98,78.23)),dot(i+vec2(1,0),vec2(12.98,78.23)),dot(i+vec2(0,1),vec2(12.98,78.23)),dot(i+vec2(1,1),vec2(12.98,78.23))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}' +
    'float weef(vec2 a){float fw=max(length(dFdx(a)),length(dFdy(a)));float h=0.;' +
      'if(uStof<.5){vec2 q=a*1.25;float k=1.-smoothstep(.1,.24,fw*1.25);q.x+=mod(floor(q.y),2.)*.5;vec2 c=fract(q)-.5;h=-smoothstep(.3,.12,length(c))*.11*k;}' +
      'else if(uStof<1.5){float k=1.-smoothstep(.25,.6,fw*3.);h=sin((a.x+a.y)*9.)*.02*k;}' +
      'else if(uStof<2.5){float k=1.-smoothstep(.3,.8,fw);h=abs(sin(a.x*2.1))*.3*k;}' +
      'else{float k=1.-smoothstep(.2,.7,fw*2.);h=(ruis(a*4.)+ruis(a*vec2(9.,3.)))*.09*k;}return h;}' +
    'void main(){vec3 N=normalize(vN),V=normalize(uOog-vP);bool binnen=!gl_FrontFacing;vec2 art=vU*uMaat;vec4 t=texture(uKleur,vU);' +
    'if(uSoort<4.5&&t.a<.5)discard;vec3 kleur=t.a>0.?t.rgb/max(t.a,.001):t.rgb;vec4 vl=texture(uVlak,vU);float hg=vl.r*1.3,glans=vl.g;' +
    /* het logo ligt als los stuk op de borst */
    'if(uLogoAan>.5&&!binnen){vec2 q=(art-uLogoVak.xy)/uLogoVak.zw*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 l=texture(uLogo,q);kleur=mix(kleur,l.rgb/max(l.a,.001),l.a);float dr=dot(l.rgb,vec3(.33));float px=length(dFdx(art)),groot=2.*uLogoVak.z/max(px,.0001),k=(1.-smoothstep(.06,.2,px))*smoothstep(88.,120.,groot);hg+=l.a*(.42+.08*dr)+k*l.a*.035*sin((art.x*1.+art.y*(dr>.5?1.:-1.))*13.);glans=mix(glans,.42,l.a);}}' +
    'if(binnen){kleur=uBinnen*mix(.95,.62,smoothstep(0.,1.,vU.y));N=-N;glans=0.;hg=0.;if(uSoort>.5&&uSoort<1.5){float d=vak(art,vec4(60.,21.6,5.6,3.6));if(d<0.){kleur=vec3(.98,.965,.945);vec2 q=(art-vec2(60.,21.6))/vec2(3.,3.5)*.5+.5;q.x=1.-q.x;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 l=texture(uLogo,q);kleur=mix(kleur,l.rgb/max(l.a,.001),l.a);}}}}' +
    'if(uSoort<4.5&&!binnen)hg+=weef(art);' +
    /* hoogte naar normaal (Mikkelsen) */
    'if(uSoort<5.5){vec3 sx=dFdx(vP),sy=dFdy(vP);float hx=dFdx(hg),hy=dFdy(hg);vec3 r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);N=normalize(abs(det)*N-g*.85);}' +
    'vec3 a=lin(kleur);float ao=vA*(binnen?.5:1.);float s=schaduw();vec3 L=normalize(uLicht),L2=normalize(vec3(.85,.15,.5)),L3=normalize(vec3(-.5,.35,-.85)),L4=normalize(vec3(.75,.5,-.6));' +
    'float d=max(0.,(dot(N,L)+.12)/1.12);d*=mix(.1,1.,s);float d2=max(0.,(dot(N,L2)+.35)/1.35);float lucht=.5+.5*N.y;' +
    'vec3 warm=vec3(1.,.965,.91),koel=vec3(.80,.87,1.);' +
    'vec3 c=a*(warm*d*1.12*mix(1.,ao,.6)+koel*d2*.17*ao+mix(vec3(.17,.15,.16),vec3(.27,.30,.36),lucht)*ao*mix(1.,.85,uDonkerThema));' +
    'float nv=max(0.,dot(N,V));float fr=pow(1.-nv,4.);float fz=pow(1.-nv,2.6);' +
    'float gl=max(glans,uSoort<4.5?(uStof<.5?.12:uStof<1.5?.5:uStof<2.5?.12:.0):0.);if(binnen)gl=0.;vec3 H=normalize(L+V),R=reflect(-V,N);float n=mix(12.,70.,gl);float spec=pow(max(0.,dot(N,H)),n)*(gl*.6)*s;' +
    'float doos=smoothstep(.25,.6,R.y)*smoothstep(-.75,-.35,R.x)*(1.-smoothstep(-.1,.3,R.x))*smoothstep(-.2,.3,R.z);spec+=doos*gl*.2*ao;' +
    'c+=spec*mix(warm,a+.25,uStof>.5&&uStof<1.5&&uSoort<4.5?.6:.0);' +
    'float rl=max(0.,dot(N,L3))*fz*1.5+max(0.,dot(N,L4))*fz*1.3;c+=(a*.75+.09)*rl*mix(.75,1.25,uDonkerThema)*(binnen?0.:1.);c+=(a+.06)*fr*.24*ao*(uStof>2.5?1.7:1.)*(binnen?0.:1.);' +
    /* podium: ledrand in de clubkleur, en een zachte plas licht */
    'if(uSoort>5.5){float r=length(vP.xz);float plas=smoothstep(62.,6.,r);c=a*(warm*s*max(0.,dot(N,L))*1.25+.5+.25*plas);float led=(1.-smoothstep(.0,.55,abs(vP.y+219.4)-.7))*step(47.4,r)*step(r,48.7)+(1.-smoothstep(.0,.55,abs(vP.y+226.)-.7))*step(58.5,r);c=mix(c,lin(uLed)*2.1+.12,clamp(led,0.,1.));c+=lin(uLed)*.28*exp(-max(0.,r-48.)*.35)*step(48.,r)*step(.5,N.y);}' +
    /* wat je aanwijst, licht even op */
    'if(uGloei>0.){float m=1.;if(uHeet.z>0.){float dd=vak(art,uHeet);m=1.-smoothstep(-.1,.5,dd);float fw=fwidth(dd);float lijn=1.-smoothstep(fw,fw*2.4,abs(dd-.6));c=mix(c,vec3(.98,.15,.075),lijn*uGloei);}c=mix(c,c*1.08+vec3(.075,.08,.11),m*uGloei);}' +
    'c=c/(1.+max(vec3(0.),c-.72)*.62);uit=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}';
  var VD = '#version 300 es\nlayout(location=0)in vec3 aP;layout(location=2)in vec2 aU;uniform mat4 uL;' + DRAAI + 'out vec2 vU;void main(){vU=aU;gl_Position=uL*vec4(dr(aP,aP.y),1.);}';
  var FD = '#version 300 es\nprecision mediump float;in vec2 vU;uniform sampler2D uKleur;uniform float uSoort;void main(){if(uSoort<1.5&&texture(uKleur,vU).a<.5)discard;}';
  var FI = '#version 300 es\nprecision highp float;in vec2 vU;out vec4 uit;uniform sampler2D uKleur;uniform float uSoort,uNr;void main(){if(uSoort<1.5&&texture(uKleur,vU).a<.5)discard;uit=vec4(uNr/255.,vU.x,vU.y,1.);}';

  function maal(a, b){ var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; }
  function kijk(o, d){ var z = een(min(o, d)), x = een(keer([0, 1, 0], z)), y = keer(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punt(x, o), -punt(y, o), -punt(z, o), 1]); }

  function maak(doek, licht, dwing){
    var gl = doek.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !dwing });
    if (!gl) return null;
    function prog(vs, fs){
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function(x){ var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++){ var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      spul.p.push(p); return { p: p, u: u };
    }
    var spul = { b: [], v: [], p: [], t: [], dood: false };
    var P = prog(VS, licht ? FS.replace('i=-2;i<=2', 'i=-1;i<=1').replace('j=-2;j<=2', 'j=-1;j<=1').replace('/25.', '/9.') : FS), PD = prog(VD, FD), PI_ = prog(VD, FI);
    function net(r){
      var a = gl.createVertexArray(), b = gl.createBuffer(), c = gl.createBuffer(); spul.v.push(a); spul.b.push(b, c); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, r.v, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 1, 32]].forEach(function(x){ gl.enableVertexAttribArray(x[0]); gl.vertexAttribPointer(x[0], x[1], gl.FLOAT, false, 36, x[2]); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, r.i, gl.STATIC_DRAW); gl.bindVertexArray(null);
      return { a: a, n: r.i.length, r: r };
    }
    var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function plaat(){ var t = gl.createTexture(); spul.t.push(t); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }
    var platen = {};
    function zet(naam, c){ if (spul.dood) return; var t = platen[naam] || (platen[naam] = plaat()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); vuil = idVuil = true; }
    var netten = { voor: net(vast('v', function(){ return lijfVlak(false); })), achter: net(vast('a', function(){ return lijfVlak(true); })), mouwR: net(vast('m1', function(){ return mouw(1); })), mouwL: net(vast('m2', function(){ return mouw(-1); })), broekR: net(vast('b1', function(){ return broekVlak(1); })), broekL: net(vast('b2', function(){ return broekVlak(-1); })), sokR: net(vast('s1', function(){ return sokVlak(1); })), sokL: net(vast('s2', function(){ return sokVlak(-1); })), schoenR: net(vast('c1', function(){ return schoenVlak(1); })), schoenL: net(vast('c2', function(){ return schoenVlak(-1); })), podium: net(vast('p', podiumVlak)), flap: net(vast('f', flapVlak)) }, kragen = {};
    /* onderdeel: [net, soort, kleurplaat, vlakplaat, nummer, maat in tekenmaat] */
    function delen(){
      var h = beeld.hals; if (!kragen[h]) kragen[h] = net(vast('k' + h, function(){ return kraagVlak(h); }));
      var d = [[netten.voor, 0, 'voor', 'voorV', 1, [120, 130]], [netten.achter, 1, 'achter', 'achterV', 2, [120, 130]], [netten.mouwR, 2, 'mouwR', 'mouwV', 3, [80, 36]], [netten.mouwL, 2, 'mouwL', 'mouwV', 4, [80, 36]], [kragen[h], 3, 'kraag', 'kraagV', 5, [100, 14]],
        [netten.broekR, 2, 'broekR', 'broekV', 6, [108, 50]], [netten.broekL, 2, 'broekL', 'broekV', 6, [108, 50]], [netten.sokR, 4, 'sok', 'sokV', 7, [46, 40]], [netten.sokL, 4, 'sok', 'sokV', 7, [46, 40]], [netten.schoenR, 5, 'schoen', 'schoenV', 8, [40, 25]], [netten.schoenL, 5, 'schoen', 'schoenV', 8, [40, 25]]];
      if (h === 'polo') d.push([netten.flap, 3, 'kraag', 'kraagV', 5, [100, 10]]);
      return d;
    }
    var SM = licht ? 768 : 1536, dt = gl.createTexture(), df = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, dt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(x){ gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, df); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    var it = gl.createTexture(), ir = gl.createRenderbuffer(), iff = gl.createFramebuffer(), iw = 0, ih = 0;
    var beeld = { hoek: -.42, slinger: 0, zoom: 1, mx: 0, my: -112, hals: 'rond', stof: 0, binnen: [.5, .5, .5], led: [.2, .4, 1], podiumKleur: '#E9E1D8', logoVak: [76, 36, 7.4, 8.6], logoAan: 1, heet: null, gloei: 0, schuifX: 0, schuifY: 0, donker: 0, podiumAan: 1 };
    var vuil = true, idVuil = true, LICHT = een([-.42, .72, .86]);
    function lichtM(){ var o = [LICHT[0] * 300, -112 + LICHT[1] * 300, LICHT[2] * 300], v = kijk(o, [0, -118, 0]), a = 122, n = 120, f = 520; return maal(new Float32Array([1 / a, 0, 0, 0, 0, 1 / a, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]), v); }
    var L = lichtM();
    function camera(w, h){
      var fov = .36, af = 640 / beeld.zoom, f = 1 / Math.tan(fov / 2), oog = [beeld.mx * .15, beeld.my + 26 / beeld.zoom + 6, af], n = 20, v = af + 800;
      var p = new Float32Array([f / (w / h), 0, 0, 0, 0, f, 0, 0, beeld.schuifX * 2 / w * -1, beeld.schuifY * 2 / h, (v + n) / (n - v), -1, 0, 0, 2 * v * n / (n - v), 0]);
      return { m: maal(p, kijk(oog, [beeld.mx, beeld.my, 0])), oog: oog };
    }
    function bind(e, t){ gl.activeTexture(gl.TEXTURE0 + e); gl.bindTexture(gl.TEXTURE_2D, t); }
    function draaiU(u){ gl.uniform1f(u.uHoek, beeld.hoek); gl.uniform1f(u.uSlinger, beeld.slinger); gl.uniform1f(u.uDraait, 1); }
    function schaduwPas(D){
      gl.bindFramebuffer(gl.FRAMEBUFFER, df); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(PD.p); gl.uniformMatrix4fv(PD.u.uL, false, L); draaiU(PD.u); gl.uniform1i(PD.u.uKleur, 0);
      D.forEach(function(d){ gl.uniform1f(PD.u.uSoort, d[1]); bind(0, platen[d[2]]); gl.bindVertexArray(d[0].a); gl.drawElements(gl.TRIANGLES, d[0].n, gl.UNSIGNED_INT, 0); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function hex(k){ var x = parseInt(k.slice(1), 16); return [(x >> 16 & 255) / 255, (x >> 8 & 255) / 255, (x & 255) / 255]; }
    function teken(){
      if (spul.dood) return; var w = doek.width, h = doek.height; if (!w || !platen.voor) return;
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); var D = delen(), c = camera(w, h), u = P.u; beeld.m = c.m;
      schaduwPas(D);
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.p);
      gl.uniformMatrix4fv(u.uM, false, c.m); gl.uniformMatrix4fv(u.uL, false, L); draaiU(u); gl.uniform3fv(u.uOog, c.oog); gl.uniform3fv(u.uLicht, LICHT); gl.uniform3fv(u.uLed, beeld.led); gl.uniform1f(u.uDonkerThema, beeld.donker); gl.uniform4fv(u.uLogoVak, beeld.logoVak);
      gl.uniform1i(u.uKleur, 0); gl.uniform1i(u.uVlak, 1); gl.uniform1i(u.uLogo, 2); gl.uniform1i(u.uDonker, 3); bind(2, platen.logo); bind(3, dt);
      D.forEach(function(d){
        gl.uniform1f(u.uSoort, d[1]); gl.uniform1f(u.uStof, d[0] === netten.flap ? 3 : d[1] === 3 || d[1] === 4 ? 2 : beeld.stof); gl.uniform2fv(u.uMaat, d[5]); gl.uniform3fv(u.uBinnen, d[1] > 2.5 ? beeld.binnen.map(function(x){ return x * .8; }) : d[4] === 6 ? beeld.binnenBroek || beeld.binnen : beeld.binnen);
        gl.uniform1f(u.uLogoAan, d[4] === 1 && beeld.logoAan ? 1 : 0); var ht = beeld.heet && beeld.heet.nrs.indexOf(d[4]) >= 0; gl.uniform1f(u.uGloei, ht ? beeld.gloei : 0); gl.uniform4fv(u.uHeet, ht && beeld.heet.vak || [0, 0, 0, 0]);
        bind(0, platen[d[2]]); bind(1, platen[d[3]]); gl.bindVertexArray(d[0].a); gl.drawElements(gl.TRIANGLES, d[0].n, gl.UNSIGNED_INT, 0);
      });
      if (beeld.podiumAan){ if (beeld.pk !== beeld.podiumKleur){ var pc = document.createElement('canvas'); pc.width = pc.height = 2; var x = pc.getContext('2d'); x.fillStyle = beeld.pk = beeld.podiumKleur; x.fillRect(0, 0, 2, 2); zet('podium', pc); x.fillStyle = '#000'; x.fillRect(0, 0, 2, 2); zet('leeg', pc); }
        gl.uniform1f(u.uSoort, 6); gl.uniform1f(u.uLogoAan, 0); gl.uniform1f(u.uGloei, 0); gl.uniform1f(u.uDraait, 0); bind(0, platen.podium); bind(1, platen.leeg); gl.bindVertexArray(netten.podium.a); gl.drawElements(gl.TRIANGLES, netten.podium.n, gl.UNSIGNED_INT, 0); }
      gl.bindVertexArray(null); vuil = false; idVuil = true;
    }
    /* wat ligt er onder de muis? Een klein tweede plaatje met nummers in plaats van kleuren. */
    function raak(x, y){
      if (spul.dood) return null; var s = 1, w = Math.round(doek.clientWidth * s), h = Math.round(doek.clientHeight * s); if (!w || !beeld.m) return null;
      if (iw !== w || ih !== h){ iw = w; ih = h; gl.bindTexture(gl.TEXTURE_2D, it); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.bindRenderbuffer(gl.RENDERBUFFER, ir); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, iff); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, it, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ir); idVuil = true; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, iff);
      if (idVuil){ gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(PI_.p); gl.uniformMatrix4fv(PI_.u.uL, false, beeld.m); draaiU(PI_.u); gl.uniform1i(PI_.u.uKleur, 0);
        delen().forEach(function(d){ gl.uniform1f(PI_.u.uSoort, d[1]); gl.uniform1f(PI_.u.uNr, d[4]); bind(0, platen[d[2]]); gl.bindVertexArray(d[0].a); gl.drawElements(gl.TRIANGLES, d[0].n, gl.UNSIGNED_INT, 0); }); gl.bindVertexArray(null); idVuil = false; }
      var px = new Uint8Array(4); gl.readPixels(Math.round(x * s), h - 1 - Math.round(y * s), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return px[0] ? { nr: px[0], u: px[1] / 255, v: px[2] / 255 } : null;
    }
    function draaiP(p){ var a = beeld.hoek, c = Math.cos(a), s = Math.sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; }
    /* van een plek op het tenue naar een plek op het scherm */
    function plek(net3, u, v){
      var r = net3 === 'kraag' ? (kragen[beeld.hals] || netten.voor).r : netten[net3].r, best = 1e9, k = 0; for (var i = 0; i < r.v.length; i += 9){ var d = (r.v[i + 6] - u) * (r.v[i + 6] - u) + (r.v[i + 7] - v) * (r.v[i + 7] - v); if (d < best){ best = d; k = i; } }
      return { p: [r.v[k], r.v[k + 1], r.v[k + 2]], n: [r.v[k + 3], r.v[k + 4], r.v[k + 5]] };
    }
    function scherm(pl){ if (!beeld.m) return null; var p = draaiP(pl.p), n = draaiP(pl.n), m = beeld.m, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return { x: ((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * doek.clientWidth, y: (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * doek.clientHeight, z: n[2] }; }
    /* alles teruggeven. los: ook de verbinding met de videokaart (bij het sluiten); een ander beeld op hetzelfde doek heeft die nog nodig */
    function weg(los){
      if (spul.dood) return; spul.dood = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      spul.v.forEach(function(x){ gl.deleteVertexArray(x); }); spul.b.forEach(function(x){ gl.deleteBuffer(x); }); spul.t.concat([dt, it]).forEach(function(x){ gl.deleteTexture(x); });
      spul.p.forEach(function(x){ (gl.getAttachedShaders(x) || []).forEach(function(s){ gl.deleteShader(s); }); gl.deleteProgram(x); }); gl.deleteFramebuffer(df); gl.deleteFramebuffer(iff); gl.deleteRenderbuffer(ir);
      if (los){ var q = gl.getExtension('WEBGL_lose_context'); if (q) q.loseContext(); doek.width = doek.height = 1; }
    }
    return { weg: weg, licht: !!licht, /* de snelste van drie rondes: een hik van de computer telt zo niet mee */
      meet: function(){ var px = new Uint8Array(4), snelst = 1e9; for (var j = 0; j < 3; j++){ var t = performance.now(); for (var i = 0; i < 2; i++){ teken(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } snelst = Math.min(snelst, (performance.now() - t) / 2); if (j && snelst > 80) break; } return snelst; }, beeld: beeld, zet: zet, teken: teken, raak: raak, plek: plek, scherm: scherm, hex: hex, gl: gl, roer: function(){ vuil = true; }, isVuil: function(){ return vuil; } };
  }
  return { maak: maak, halsLijn: halsLijn, Y0: Y0 };
})();
