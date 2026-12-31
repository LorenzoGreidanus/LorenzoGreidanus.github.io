/* CBBUS: de spelersbus van een club. De regels, de maten en het tekenwerk zonder 3D. De server laadt dit bestand ook, dus hier staat niets dat
   bij het laden een pagina nodig heeft. De echte 3D-bus en het ontwerpscherm staan in clubbaas-busscherm.js.
     CBBUS.vol(club)            het hele ontwerp: { type, patroon, tekst, emb, dak, k1, k2, kl }. club.bus mag ontbreken of maar een deel zijn
     CBBUS.zet(tm, o)           bewaart alleen wat anders is dan de standaard in tm.bus. Geeft { fout } of { ok }
     CBBUS.svg(club, hoek, s)   de bus als kleine tekening met diepte, voor op de kaart. hoek: de rijrichting op het scherm, s: beeldpunten per meter
     CBBUS.verfZij(g, x, o)     de zijkant op een canvas, in meters. o: { links, naam, logo, los } (los: ook ramen, wielen en lampen)
   Er kan geen eigen tekst op de bus: alleen de clubnaam, en die is al gekeurd. Zo hoeft de docent hier niets te controleren.
   Maten in meters: x is de lengte (voorkant op +x), y omhoog, z de breedte. De deur zit rechts, op +z. */
globalThis.CBBUS = (function(){
  'use strict';
  var KEUS = { type: [['tour', 'Touringcar'], ['dubbel', 'Dubbeldekker'], ['oud', 'Oude bus']],
    patroon: [['banen', 'Banen'], ['effen', 'Effen'], ['schuin', 'Schuin'], ['helft', 'Half om half'], ['golf', 'Golf'], ['blokken', 'Blokjes'], ['vlam', 'Vlammen']],
    tekst: [['naam', 'Clubnaam'], ['hup', 'Hup + clubnaam'], ['geen', 'Geen']], emb: [['ja', 'Ja'], ['nee', 'Nee']],
    dak: [['geen', 'Niets'], ['vlaggen', 'Vlaggen'], ['bal', 'Grote bal'], ['koffers', 'Koffers']] };
  var INKT = '#14224C', ROOM = '#FBF6F1', GLAS = '#26336E', PI = Math.PI;
  /* delen: bolle zijaanzichten. ruit: welke rand (nummer van het beginpunt) de voorruit is. ramen: [x0, x1, y0, y1, aantal] */
  var BUS = {
    tour: { b: 1.25, delen: [{ p: [[-5.8, 0.4], [5.6, 0.4], [5.9, 0.95], [5.72, 2.75], [5.35, 3.2], [-5.6, 3.2], [-5.9, 2.9]], ruit: 2 }], wiel: [-3.7, 3.75], r: 0.52, ramen: [[-4.05, 5.35, 1.6, 2.8, 6]], deur: [4.42, 5.35], tekst: [0, 1.17, 5.9, 0.56], emb: [-4.97, 2.2, 1.3], top: 3.2 },
    dubbel: { b: 1.25, delen: [{ p: [[-5.3, 0.4], [5.1, 0.4], [5.45, 0.95], [5.35, 4], [5, 4.4], [-5.15, 4.4], [-5.45, 4.1]], ruit: 2 }], wiel: [-3.35, 3.4], r: 0.52, ramen: [[-4.9, 5, 1.35, 2.15, 6], [-3.75, 5, 3.05, 3.9, 6]], deur: [3.9, 5], tekst: [0, 2.6, 9.2, 0.6], emb: [-4.62, 3.48, 1.05], top: 4.4 },
    oud: { b: 1.15, delen: [{ p: [[-4.7, 0.45], [2.4, 0.45], [2.55, 1.7], [2.1, 2.7], [1.6, 2.95], [-4.2, 2.95], [-4.7, 2.5]], ruit: 2 }, { p: [[2.4, 0.45], [4.4, 0.45], [4.6, 0.8], [4.45, 1.45], [4.1, 1.62], [2.4, 1.7]] }], wiel: [-2.95, 3.35], r: 0.55, ramen: [[-3.2, 1.95, 1.65, 2.5, 4]], deur: [0.72, 1.9], tekst: [-0.82, 1.05, 2.85, 0.5], emb: [-3.95, 2.05, 1.05], top: 2.95 }
  };

  function kleur(k){ return typeof k === 'string' && /^#[0-9a-f]{6}$/i.test(k) ? k.toUpperCase() : ''; }
  function rgb(k){ return [1, 3, 5].map(function(i){ return parseInt(k.slice(i, i + 2), 16); }); }
  function lum(k){ return rgb(k).reduce(function(s, c, j){ c /= 255; c = c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); return s + c * [0.2126, 0.7152, 0.0722][j]; }, 0); }
  function contrast(a, b){ a = lum(a); b = lum(b); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  function beste(k){ return contrast(k, INKT) > contrast(k, ROOM) ? INKT : ROOM; }
  function mag(k, w){ return KEUS[k].some(function(q){ return q[0] === w; }); }
  function standaard(club, k1){ var a = kleur(club.k1) || '#F26749'; return { type: 'tour', patroon: 'banen', tekst: 'naam', emb: 'ja', dak: 'geen', k1: a, k2: kleur(club.k2) || ROOM, kl: beste(k1 || a) }; }
  function vol(club){
    var b = club && club.bus && typeof club.bus === 'object' ? club.bus : {}, x = standaard(club || {}, kleur(b.k1));
    Object.keys(x).forEach(function(k){ if (!Object.prototype.hasOwnProperty.call(b, k)) return; if (KEUS[k] ? mag(k, b[k]) : kleur(b[k])) x[k] = KEUS[k] ? b[k] : kleur(b[k]); });
    return x;
  }
  /* o: het hele ontwerp of een deel ervan. Wat er niet bij zit, blijft zoals het was */
  function zet(tm, o){
    if (!o || typeof o !== 'object' || Array.isArray(o)) return { fout: 'dit ontwerp klopt niet' };
    var x = vol(tm), k, n = 0, vast = tm.bus && tm.bus.kl || o.kl !== undefined;
    for (k in x) if (Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined){
      if (KEUS[k] ? !mag(k, o[k]) : !kleur(o[k])) return { fout: KEUS[k] ? 'dit ontwerp klopt niet' : 'deze kleur klopt niet' };
      x[k] = KEUS[k] ? o[k] : kleur(o[k]); n++;
    }
    if (!n) return { fout: 'er is niets om te bewaren' };
    var s = standaard(tm, x.k1), u = {}; if (!vast) x.kl = s.kl;
    Object.keys(x).forEach(function(q){ if (x[q] !== s[q]) u[q] = x[q]; });
    if (Object.keys(u).length) tm.bus = u; else delete tm.bus;
    return { ok: true };
  }
  function tekstVan(x, naam){ return x.tekst === 'geen' ? '' : (x.tekst === 'hup' ? 'Hup ' : '') + String(naam || ''); }

  /* ---------- de patronen: bolle vlakken in meters op de zijkant ---------- */
  function rand(B){ var p = [].concat.apply([], B.delen.map(function(d){ return d.p; })), xs = p.map(function(q){ return q[0]; }); return [Math.min.apply(0, xs), Math.max.apply(0, xs), 0.4, B.top]; }
  function patroon(type, soort){
    var B = BUS[type], r = rand(B), a = r[0], b = r[1], o = r[2], t = r[3], l = [], i, x, st = (b - a) / 12;
    function vak(x0, y0, x1, y1){ l.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); }
    if (soort === 'banen'){ vak(a, o, b, o + 0.3); vak(a, t - 0.28, b, t); }
    if (soort === 'schuin') for (i = 0; i < 3; i++){ x = a + 0.5 + i * 1.15; l.push([[x, o], [x + 0.65, o], [x + 0.65 + (t - o) * 0.6, t], [x + (t - o) * 0.6, t]]); }
    if (soort === 'helft'){ x = (a + b) / 2 - 0.8; l.push([[a, o], [x, o], [x + (t - o) * 0.5, t], [a, t]]); }
    if (soort === 'golf') for (i = 0; i < 12; i++){ var g = function(n){ return o + 0.42 + 0.24 * Math.sin(n * PI / 2); }; l.push([[a + i * st, o], [a + (i + 1) * st, o], [a + (i + 1) * st, g(i + 1)], [a + i * st, g(i)]]); }
    if (soort === 'blokken') for (i = 0; i < 24; i++) vak(a + i * st / 2, o + (i % 2) * 0.24, a + (i + 1) * st / 2, o + 0.24 + (i % 2) * 0.24);
    if (soort === 'vlam') for (i = 0; i < 4; i++){ var h = (t - o) / 4; l.push([[b, o + i * h], [b, o + (i + 1) * h], [b - [4.6, 3, 5.4, 3.6][i], o + (i + 0.5) * h]]); }
    return l;
  }
  /* de vorm van een deel met ronde hoeken, rondom in stukjes van hoogstens 12 centimeter: [x, y, naar buiten x, naar buiten y]. d: zoveel meter naar binnen (hoogstens RAND) */
  var RAND = 0.2;
  function rondom(p, d){
    var l = [], n = p.length, i, j, r = RAND, uit = p.map(function(a, k){ var b = p[(k + 1) % n], h = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / h, (a[0] - b[0]) / h]; });
    for (i = 0; i < n; i++){
      var u = uit[(i + n - 1) % n], v = uit[i], k = 1 + u[0] * v[0] + u[1] * v[1], c = [p[i][0] - r * (u[0] + v[0]) / k, p[i][1] - r * (u[1] + v[1]) / k];
      for (j = 0; j <= 3; j++){ var a = [u[0] + (v[0] - u[0]) * j / 3, u[1] + (v[1] - u[1]) * j / 3], h = Math.hypot(a[0], a[1]); l.push([c[0] + a[0] / h * (r - d), c[1] + a[1] / h * (r - d), a[0] / h, a[1] / h]); }
      var q = p[(i + 1) % n], w = uit[(i + 1) % n], m = 1 + v[0] * w[0] + v[1] * w[1], e = [q[0] - r * (v[0] + w[0]) / m, q[1] - r * (v[1] + w[1]) / m], s = Math.ceil(Math.hypot(e[0] - c[0], e[1] - c[1]) / 0.12);
      for (j = 1; j < s; j++) l.push([c[0] + (e[0] - c[0]) * j / s + v[0] * (r - d), c[1] + (e[1] - c[1]) * j / s + v[1] * (r - d), v[0], v[1]]);
    }
    return l;
  }
  function binnen(v, x, y){ var ja = 0, nee = 0; v.forEach(function(a, i){ var b = v[(i + 1) % v.length], d = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (d > 0) ja++; if (d < 0) nee++; }); return !ja || !nee; }
  /* een bol vlak bijsnijden op de vorm van de bus */
  function knip(v, p){
    for (var i = 0; i < p.length && v.length; i++){
      var a = p[i], b = p[(i + 1) % p.length], uit = [], kant = function(q){ return (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); };
      v.forEach(function(q, j){ var n = v[(j + 1) % v.length], d = kant(q), e = kant(n); if (d >= 0) uit.push(q); if (d * e < 0){ var f = d / (d - e); uit.push([q[0] + (n[0] - q[0]) * f, q[1] + (n[1] - q[1]) * f]); } }); v = uit;
    }
    return v;
  }
  function ramen(B){ var l = []; B.ramen.forEach(function(r, n){ var b = (r[1] - r[0]) / r[4]; for (var i = 0; i < r[4]; i++) if (n || !B.deur || r[0] + (i + 0.5) * b < B.deur[0]) l.push([r[0] + i * b + 0.06, Math.min(r[0] + (i + 1) * b - 0.06, !n && B.deur ? B.deur[0] - 0.08 : 99), r[2], r[3]]); }); return l; }

  /* ---------- een kleine bus met diepte, als svg ---------- */
  var HEL = 35 * PI / 180, SE = Math.sin(HEL), CE = Math.cos(HEL);
  function donker(k, f){ return '#' + rgb(k).map(function(c){ return ('0' + Math.max(0, Math.min(255, Math.round(c * f))).toString(16)).slice(-2); }).join(''); }
  function svg(club, hoek, s){
    var x = vol(club), B = BUS[x.type], w = Math.atan2(Math.sin(hoek) / SE, Math.cos(hoek)), c = Math.cos(w), n = Math.sin(w), uit = '', om = '', kant = c >= 0 ? 1 : -1, m = (rand(B)[0] + rand(B)[1]) / 2, naar = n * CE;   /* naar: boven 0 kijkt de voorkant naar ons */
    function P(q){ var a = q[0] - m; return ((a * c - q[2] * n) * s).toFixed(1) + ' ' + (((a * n + q[2] * c) * SE - q[1] * CE) * s).toFixed(1); }
    function weg(l){ return 'M' + l.map(P).join('L') + 'Z'; }
    function vlak(l, k){ uit += '<path d="' + weg(l) + '" fill="' + k + '"/>'; }
    function zij(l, z){ return l.map(function(q){ return [q[0], q[1], z]; }); }
    function rond(cx, cy, z, r, k){ var l = []; for (var i = 0; i < 10; i++) l.push([cx + Math.cos(i * PI / 5) * r, cy + Math.sin(i * PI / 5) * r, z]); vlak(l, k); }
    var z = B.b * kant, pat = patroon(x.type, x.patroon), delen = B.delen.slice(); if (naar < 0) delen.reverse();
    delen.forEach(function(d){
      d.p.forEach(function(a, i){
        var b = d.p[(i + 1) % d.p.length], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny), kijk = (nx * n * CE + ny * SE) / l; if (kijk <= 0.001) return;
        var q = [[a[0], a[1], -B.b], [b[0], b[1], -B.b], [b[0], b[1], B.b], [a[0], a[1], B.b]]; om += weg(q); vlak(q, donker(x.k1, ny / l > 0.5 ? 1.08 : 0.82));
        if (i === d.ruit) vlak([[a[0], a[1] + 0.35 * (b[1] - a[1]), -B.b + 0.12], [b[0], b[1], -B.b + 0.12], [b[0], b[1], B.b - 0.12], [a[0], a[1] + 0.35 * (b[1] - a[1]), B.b - 0.12]], GLAS);
      });
      om += weg(zij(d.p, z)); vlak(zij(d.p, z), donker(x.k1, 0.95));
      pat.forEach(function(v){ v = knip(v, d.p); if (v.length > 2) vlak(zij(v, z), donker(x.k2, 0.97)); });
    });
    var r = B.ramen; r.forEach(function(q){ var g = knip([[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]], B.delen[0].p); if (g.length > 2) vlak(zij(g, z), GLAS); g = knip([[q[0] + 0.2, q[3] - 0.45], [q[1] - 0.3, q[3] - 0.45], [q[1] - 0.3, q[3] - 0.15], [q[0] + 0.2, q[3] - 0.15]], B.delen[0].p); if (g.length > 2) vlak(zij(g, z), '#8FA8F0'); });
    if (naar > -0.15) [-1, 1].forEach(function(k){ var a = rand(B)[1] + 0.02; vlak([[a, 0.75, k * 0.95 - 0.22], [a, 0.75, k * 0.95 + 0.22], [a, 1.15, k * 0.95 + 0.22], [a, 1.15, k * 0.95 - 0.22]], '#FFE9B8'); });
    B.wiel.forEach(function(a){ rond(a, B.r, z, B.r + 0.1, '#14224C'); rond(a, B.r, z, B.r * 0.5, '#FFFFFF'); });
    /* wat er op het dak staat */
    var y = B.top;
    if (x.dak === 'koffers') [[-2.6, x.k2], [-1, '#EA9836'], [0.4, x.k2]].forEach(function(q){ var a = q[0], b = a + 1.2; vlak([[a, y, 0.6 * kant], [b, y, 0.6 * kant], [b, y + 0.7, 0.6 * kant], [a, y + 0.7, 0.6 * kant]], donker(q[1], 0.85)); vlak([[a, y + 0.7, -0.6], [b, y + 0.7, -0.6], [b, y + 0.7, 0.6], [a, y + 0.7, 0.6]], q[1]); });
    if (x.dak === 'vlaggen') [-3, 1].forEach(function(a){ vlak([[a, y, 0], [a + 0.18, y, 0], [a + 0.18, y + 2.5, 0], [a, y + 2.5, 0]], INKT); vlak([[a, y + 2.5, 0], [a - 1.7, y + 2, 0], [a, y + 1.4, 0]], x.k2); });
    if (x.dak === 'bal'){ var p = P([-0.8, y + 0.9, 0]).split(' '); uit += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + s.toFixed(1) + '" fill="#fff" stroke="' + INKT + '" stroke-width="' + (0.2 * s).toFixed(1) + '"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (0.4 * s).toFixed(1) + '" fill="' + INKT + '"/>'; }
    var sch = weg([[rand(B)[0] - 0.4, 0, -B.b - 0.3], [rand(B)[1] + 0.4, 0, -B.b - 0.3], [rand(B)[1] + 0.4, 0, B.b + 0.3], [rand(B)[0] - 0.4, 0, B.b + 0.3]]);
    return '<path d="' + sch + '" fill="#14224C" opacity=".22"/><path d="' + om + '" fill="#fff" stroke="#fff" stroke-width="' + (0.75 * s).toFixed(1) + '" stroke-linejoin="round"/>' + uit;
  }

  /* ---------- de zijkant op een canvas ---------- */
  /* g staat al op meters met (0, 0) links onder de bus en y omlaag; links: de linkerkant, dan rijdt de bus naar links. De letters blijven gewoon leesbaar */
  function verfZij(g, x, o){
    o = o || {}; var B = BUS[x.type], r = rand(B), X = function(a){ return o.links ? r[1] - a : a - r[0]; }, Y = function(y){ return -y; };
    function pad(p){ p.forEach(function(q, i){ g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])); }); g.closePath(); }
    function vak(a, b, y0, y1, k, rr){ var p = X(a), q = X(b), l = Math.min(p, q), w = Math.abs(p - q), h = y1 - y0; rr = rr || 0; g.fillStyle = k; g.beginPath(); if (g.roundRect) g.roundRect(l, Y(y1), w, h, rr); else g.rect(l, Y(y1), w, h); g.fill(); }
    function rond(a, y, s, k){ g.fillStyle = k; g.beginPath(); g.arc(X(a), Y(y), s, 0, 2 * PI); g.fill(); }
    g.save(); g.beginPath(); B.delen.forEach(function(d){ pad(rondom(d.p, o.los ? 0 : RAND - 0.01)); }); g.clip();
    g.fillStyle = x.k1; g.fillRect(-1, Y(B.top) - 1, r[1] - r[0] + 2, B.top + 2);
    g.fillStyle = x.k2; g.strokeStyle = x.k2; g.lineWidth = 0.012; patroon(x.type, x.patroon).forEach(function(p){ g.beginPath(); pad(p); g.fill(); g.stroke(); });
    B.wiel.forEach(function(a){ rond(a, B.r, B.r + 0.13, INKT); });
    g.restore();
    if (o.los){
      verfRamen(g, x, o);
      B.wiel.forEach(function(a){ rond(a, B.r, B.r, '#0D1533'); rond(a, B.r, B.r * 0.56, '#D5DBF0'); rond(a, B.r, B.r * 0.2, x.k2); });
    }
    var t = tekstVan(x, o.naam), q = B.tekst;
    if (t){
      var m = q[3], wit; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      /* canvas rekent slecht met letters kleiner dan een punt: teken ze honderd keer zo groot */
      g.translate(X(q[0]), Y(q[1])); g.scale(0.01, 0.01); g.font = '700 ' + m * 100 + 'px Poppins, sans-serif'; wit = g.measureText(t).width; if (wit > q[2] * 100){ var f = q[2] * 100 / wit; g.scale(f, Math.max(f, Math.min(1, f * 1.35))); }
      if (contrast(x.kl, x.k1) < 2.5 || (x.patroon !== 'effen' && x.patroon !== 'banen' && contrast(x.kl, x.k2) < 2.5)){ g.strokeStyle = beste(x.kl); g.lineWidth = 11; g.strokeText(t, 0, 3); }
      g.fillStyle = x.kl; g.fillText(t, 0, 3); g.restore();
    }
    if (x.emb === 'ja' && o.logo){ var e = B.emb; g.drawImage(o.logo, X(e[0]) - e[2] / 2, Y(e[1]) - e[2] / 2, e[2], e[2]); }
  }
  /* de ramen met de spelers erachter, en rechts de deur. Zelfde maten als verfZij; in 3D is dit een eigen laag, die 's avonds licht geeft */
  var HUID = ['#F2A18C', '#83A5F2', '#EA9836', '#9B6BF2', '#7FC8A9', '#F27BB0'];
  function glas(g, l, t, w, h, r, f){
    function vorm(d){ g.beginPath(); if (g.roundRect) g.roundRect(l - d, t - d, w + 2 * d, h + 2 * d, r + d); else g.rect(l - d, t - d, w + 2 * d, h + 2 * d); }
    g.fillStyle = '#0F1838'; vorm(0.045); g.fill(); g.save(); vorm(0); g.clip();
    var v = g.createLinearGradient(0, t, 0, t + h); v.addColorStop(0, '#8FA8EE'); v.addColorStop(0.45, '#4A60B4'); v.addColorStop(1, '#2A3878'); g.fillStyle = v; g.fillRect(l, t, w, h); if (f) f();
    g.fillStyle = 'rgba(255,255,255,.2)'; [[0.1, 0.24], [0.42, 0.08]].forEach(function(q){ var a = l + w * q[0], b = w * q[1]; g.beginPath(); g.moveTo(a + h * 0.45, t); g.lineTo(a + h * 0.45 + b, t); g.lineTo(a + b, t + h); g.lineTo(a, t + h); g.fill(); });
    g.restore();
  }
  function hoofd(g, x, y, r, k, shirt){
    g.fillStyle = shirt; g.beginPath(); g.ellipse(x, y + r * 1.95, r * 1.35, r * 1.1, 0, 0, 2 * PI); g.fill(); g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill();
    g.fillStyle = INKT; [-1, 1].forEach(function(e){ g.beginPath(); g.arc(x + e * r * 0.36, y - r * 0.08, r * 0.13, 0, 2 * PI); g.fill(); }); g.strokeStyle = INKT; g.lineWidth = r * 0.13; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + r * 0.08, r * 0.42, 0.45, PI - 0.45); g.stroke();
  }
  function verfRamen(g, x, o){
    var B = BUS[x.type], r = rand(B), X = function(a){ return o.links ? r[1] - a : a - r[0]; }, D = B.deur, y0 = o.links ? B.ramen[0][2] : 0.6, m = (D[0] + D[1] - 0.05) / 2;
    ramen(B).forEach(function(q, i){ var w = q[1] - q[0], h = q[3] - q[2], l = Math.min(X(q[0]), X(q[1])); glas(g, l, -q[3], w, h, 0.12, i % 5 === 3 ? null : function(){ hoofd(g, l + w * (0.36 + i % 3 * 0.14), -q[2] - h * 0.42, Math.min(0.27, h * 0.3), HUID[(i * 5 + (o.links ? 2 : 0)) % 6], x.k2); }); });
    glas(g, Math.min(X(D[0]), X(D[1] - 0.05)), -B.ramen[0][3], D[1] - D[0] - 0.05, B.ramen[0][3] - y0, 0.1); if (!o.links){ g.fillStyle = '#0F1838'; g.fillRect(X(m) - 0.025, -B.ramen[0][3], 0.05, B.ramen[0][3] - y0); g.fillStyle = '#D5DBF0'; g.fillRect(X(m) - 0.13, -1.55, 0.045, 0.5); g.fillRect(X(m) + 0.085, -1.55, 0.045, 0.5); }
  }
  /* de hele zijkant op een nieuw canvas van b punten breed */
  function zijkant(club, b, o){
    var x = o && o.ontwerp || vol(club), B = BUS[x.type], r = rand(B), extra = x.dak === 'geen' || !(o && o.los) ? 0.1 : x.dak === 'vlaggen' ? 2 : 1.6, c = document.createElement('canvas'), s = b / (r[1] - r[0] + 0.2); c.width = b; c.height = Math.ceil((B.top + extra + 0.1) * s);
    var g = c.getContext('2d'); g.setTransform(s, 0, 0, s, 0.1 * s, (B.top + extra) * s); verfZij(g, x, Object.assign({ naam: club.naam }, o));
    if (o && o.los){
      var X = function(a){ return o.links ? r[1] - a : a - r[0]; }, y = -B.top; g.lineWidth = 0.09;
      if (x.dak === 'vlaggen') [-3, 1].forEach(function(a){ g.fillStyle = INKT; g.fillRect(X(a) - 0.04, y - 1.8, 0.08, 1.8); g.fillStyle = x.k2; g.fillRect(X(a) + (o.links ? 0.04 : -1.44), y - 1.8, 1.4, 0.85); });
      if (x.dak === 'koffers') [[-2.6, x.k2], [-1, '#EA9836'], [0.4, x.k2]].forEach(function(q){ g.fillStyle = q[1]; g.strokeStyle = INKT; g.beginPath(); g.rect(Math.min(X(q[0]), X(q[0] + 1.2)), y - 0.72, 1.2, 0.7); g.fill(); g.stroke(); });
      if (x.dak === 'bal'){ g.fillStyle = '#FFFFFF'; g.strokeStyle = INKT; g.beginPath(); g.arc(X(-0.8), y - 0.72, 0.7, 0, 2 * PI); g.fill(); g.stroke(); g.fillStyle = INKT; g.beginPath(); g.arc(X(-0.8), y - 0.72, 0.26, 0, 2 * PI); g.fill(); }
    }
    return c;
  }
  return { KEUS: KEUS, BUS: BUS, GLAS: GLAS, vol: vol, zet: zet, standaard: standaard, svg: svg, verfZij: verfZij, verfRamen: verfRamen, glas: glas, hoofd: hoofd, rondom: rondom, binnen: binnen, RAND: RAND, zijkant: zijkant, ramen: ramen, rand: rand, patroon: patroon, knip: knip, tekst: tekstVan, beste: beste, contrast: contrast, kleur: kleur };
})();
