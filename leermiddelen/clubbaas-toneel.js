/* TONEEL: het gedeelde toneel voor de 3D-onderdelen van Clubbaas (update 2.2 en later). Ligt bovenop CB3D.deel (clubbaas-3d.js) en verandert daar
   niets aan. metToneel in clubbaas.js laadt het pas als een onderdeel het nodig heeft. Hoogstens een toneel tegelijk open, en altijd T.weg().
     TONEEL.uit = true        geen 3D (de docent zette het uit in Beheer): alles krijgt zijn platte weergave
     TONEEL.kan(), TONEEL.rustig(), TONEEL.software() (geen videokaart)
     TONEEL.maak(el, o)       een levend toneel in el (geeft T)
     TONEEL.prent(o, w, h)    een stilstaand beeld als canvas (Promise): voor print, krant, minder beweging
     TONEEL.beker(h, soort, metaal)   klassen, kerst, super of schaal
     TONEEL.gezicht, elf, nr, logo, plaatje, fonts, knip   gedeeld tekenwerk: gezichtjes in tenue, de elf met hun vaste rugnummer, het logo
   Meters, y omhoog, hoek 0 kijkt naar +z (de kant van de hoofdingang).
   o.plat(vak, reden) is verplicht: geen WebGL ('geen3d'), 3D uit, of een fout onderweg ('fout'). Bij minder beweging ('rustig') een stilstaande prent. */
window.TONEEL = (function(){
  'use strict';
  var PI = Math.PI;
  function lerp(a, b, f){ return a + (b - a) * f; }
  function klem(x, a, b){ return x < a ? a : x > b ? b : x; }
  function zacht(f){ f = klem(f, 0, 1); return f * f * (3 - 2 * f); }
  function v3(a, b, f){ return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  function min(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function kruis(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function punt(a, b){ return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function eenh(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function maal(k, f){ return [k[0] * f, k[1] * f, k[2] * f]; }
  function hex(h){ if (h && h.length === 3 && typeof h !== 'string') return h; var n = parseInt(String(h || '#204ECF').replace('#', ''), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function reeks(z){ return function(){ z = (z * 9301 + 49297) % 233280; return z / 233280; }; }
  /* dezelfde camera als clubbaas-3d.js */
  function kijk(oog, doel, fl, px, py){ var f = eenh(min(doel, oog)), r = eenh(kruis(f, [0, 1, 0])); return { oog: oog, f: f, r: r, u: kruis(r, f), fl: fl, px: px, py: py }; }
  function beeldM(c, W, H, na, ve){
    var a = 2 * c.fl / W, b = 2 * c.fl / H, sx = 2 * c.px / W - 1, sy = 1 - 2 * c.py / H, d = (ve + na) / (ve - na), e = -2 * ve * na / (ve - na), m = [], i;
    var rij = function(v){ return [v[0], v[1], v[2], -punt(v, c.oog)]; }, R = rij(c.r), U = rij(c.u), F = rij(c.f);
    for (i = 0; i < 4; i++) m.push(a * R[i] + sx * F[i], b * U[i] + sy * F[i], d * F[i] + (i === 3 ? e : 0), F[i]);
    return m;
  }
  /* de plek van een model: hoek om y, dan kantel om x, dan rol om z */
  function plekM(q){
    var s = q.maat == null ? 1 : q.maat, p = q.pos || [0, 0, 0], a = q.hoek || 0, b = q.kantel || 0, c = q.rol || 0, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return [s * (ca * cc + sa * sb * sc), s * cb * sc, s * (-sa * cc + ca * sb * sc), 0, s * (-ca * sc + sa * sb * cc), s * cb * cc, s * (sa * sc + ca * sb * cc), 0, s * sa * cb, -s * sb, s * ca * cb, 0, p[0], p[1], p[2], 1];
  }

  var K = { blauw: '#204ECF', koraal: '#F26749', oker: '#EA9836', inkt: '#14224C', room: '#FBF6F1', licht: '#83A5F2', zacht: '#FCDED6', wand: '#222E6B', beton: '#D5DBF0', gevel: '#8FA3E2', plint: '#5E70BC', glas: '#5F86DE', warm: '#FFD694', staal: '#8F9BC4', hout: '#7A6482', dak: '#C6D1F4', tegel: '#F6EADF', rand: '#D9CEDA', gras: '#B9CBF5', asfalt: '#8E9CC9', veld: '#2F62DE', goud: '#F2A942', zilver: '#C9D1DC', brons: '#C77F45' };
  var BOOM = ['#7F9FE8', '#F2A18C', '#A9C0F5', '#F7C3B2', '#EDB066', '#94AFEF'];

  /* ---------- de bouwdoos: dezelfde vormen als in bouw() van clubbaas-3d.js ---------- */
  /* k: een kleur ('#...' of [r, g, b]). stof: boven 0 geeft het zelf licht (0,45 en hoger: ook 's avonds), onder 0 spiegelt het (-0,9 is glas) */
  function maker(U){
    var tr = null, nv = U.pos.length / 3, lijst = U.ix, h = { K: K, lampen: [], bomen: [], hex: hex, meng: function(a, b, f){ return v3(hex(a), hex(b), f); }, maal: function(k, f){ return maal(hex(k), f); } };
    function P(p, n, k, stof, ao){
      var x = p[0], y = p[1], z = p[2], a = n[0], b = n[2]; if (tr){ x = tr[2] + p[0] * tr[0] + p[2] * tr[1]; z = tr[3] - p[0] * tr[1] + p[2] * tr[0]; y += tr[4]; a = n[0] * tr[0] + n[2] * tr[1]; b = -n[0] * tr[1] + n[2] * tr[0]; }
      U.pos.push(x, y, z); U.nor.push(a * 127, n[1] * 127, b * 127, klem(stof || 0, -1, 1) * 127); U.kl.push(klem(k[0], 0, 1) * 255, klem(k[1], 0, 1) * 255, klem(k[2], 0, 1) * 255, klem(ao == null ? 1 : ao, 0, 1) * 255); return nv++;
    }
    function V4(a, b, c, d){ lijst.push(a, b, c, a, c, d); }
    function ao(y, ny){ return U.binnen ? 1 : ny > 0.5 ? 1 : ny < -0.5 ? 0.45 : klem(0.62 + (y + (tr ? tr[4] : 0)) * 0.12, 0, 1); }
    h.P = function(p, n, k, stof, a){ return P(p, n, hex(k), stof, a); }; h.V4 = V4;
    /* f tekent op (x, z), gedraaid over hoek (en op hoogte y); mag in elkaar */
    h.op3 = function(x, z, hoek, f, y){ var o = tr, c = Math.cos(hoek), s = Math.sin(hoek); tr = o ? [c * o[0] - s * o[1], s * o[0] + c * o[1], o[2] + x * o[0] + z * o[1], o[3] - x * o[1] + z * o[0], o[4] + (y || 0)] : [c, s, x, z, y || 0]; f(); tr = o; };
    /* waar een punt uit deze op3 in de wereld ligt */
    h.waar = function(p){ return tr ? [tr[2] + p[0] * tr[0] + p[2] * tr[1], p[1] + tr[4], tr[3] - p[0] * tr[1] + p[2] * tr[0]] : p.slice(); };
    h.vlak = function(a, b, c, d, k, naar, stof, a0){ k = hex(k); var n = eenh(kruis(min(b, a), min(d, a))); if (n[0] === 0 && n[1] === 0 && n[2] === 0) n = eenh(kruis(min(c, b), min(d, b))); if (punt(n, naar) < 0) n = maal(n, -1); V4.apply(0, [a, b, c, d].map(function(q){ return P(q, n, k, stof, a0 == null ? ao(q[1], n[1]) : a0); })); };
    /* een blok: (x, y, z) is het midden van de onderkant; bx en bz zijn de halve breedte en diepte, by is de hele hoogte */
    h.blok = function(x, y, z, bx, by, bz, k, stof){
      var a = [x - bx, y, z - bz], b = [x + bx, y, z - bz], c = [x + bx, y, z + bz], d = [x - bx, y, z + bz], t = function(q){ return [q[0], y + by, q[2]]; };
      h.vlak(a, b, t(b), t(a), k, [0, 0, -1], stof); h.vlak(b, c, t(c), t(b), k, [1, 0, 0], stof); h.vlak(c, d, t(d), t(c), k, [0, 0, 1], stof); h.vlak(d, a, t(a), t(d), k, [-1, 0, 0], stof); h.vlak(t(a), t(b), t(c), t(d), k, [0, 1, 0], stof); if (y + (tr ? tr[4] : 0) > 0.02 || U.los) h.vlak(a, b, c, d, k, [0, -1, 0], stof);
    };
    /* buis of kegel van p naar q; dop: ook het eind dicht */
    h.buis = function(p, q, r, k, stof, r2, n, dop){
      k = hex(k); n = n || 10; r2 = r2 == null ? r : r2; var f = eenh(min(q, p)), s = eenh(kruis(f, Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = kruis(s, f), i, i0 = nv, l = min(q, p), sch = (r - r2) / Math.hypot(l[0], l[1], l[2]);
      for (i = 0; i <= n; i++){ var w = i / n * 2 * PI, c = Math.cos(w), e = Math.sin(w), v = [s[0] * c + t[0] * e, s[1] * c + t[1] * e, s[2] * c + t[2] * e], no = eenh([v[0] + f[0] * sch, v[1] + f[1] * sch, v[2] + f[2] * sch]); P([p[0] + v[0] * r, p[1] + v[1] * r, p[2] + v[2] * r], no, k, stof, ao(p[1], 0)); P([q[0] + v[0] * r2, q[1] + v[1] * r2, q[2] + v[2] * r2], no, k, stof, ao(q[1], 0)); }
      for (i = 0; i < n; i++) V4(i0 + i * 2, i0 + i * 2 + 2, i0 + i * 2 + 3, i0 + i * 2 + 1);
      if (dop){ var m = P(q, f, k, stof, 1), j0 = nv; for (i = 0; i <= n; i++){ var g = i / n * 2 * PI; P([0, 1, 2].map(function(x){ return q[x] + (s[x] * Math.cos(g) + t[x] * Math.sin(g)) * r2; }), f, k, stof, 1); } for (i = 0; i < n; i++) lijst.push(m, j0 + i, j0 + i + 1); }
    };
    h.bol = function(x, y, z, rx, ry, rz, k, bult, stof, fijn){
      k = hex(k); var a, b, NA = fijn || 10, NB = Math.round(NA * 0.7), i0 = nv, f0 = x * 1.7 + z;
      for (b = 0; b <= NB; b++) for (a = 0; a <= NA; a++){ var t = a / NA * 2 * PI, f = b / NB * PI, n = [Math.cos(t) * Math.sin(f), Math.cos(f), Math.sin(t) * Math.sin(f)], r = 1 + (bult || 0) * Math.sin(3 * t + f0) * Math.sin(f) * Math.cos(2.3 * f + f0); P([x + n[0] * rx * r, y + n[1] * ry * r, z + n[2] * rz * r], eenh([n[0] / rx, n[1] / ry, n[2] / rz]), k, stof, 0.8 + 0.2 * n[1]); }
      for (b = 0; b < NB; b++) for (a = 0; a < NA; a++) V4(i0 + b * (NA + 1) + a, i0 + b * (NA + 1) + a + 1, i0 + (b + 1) * (NA + 1) + a + 1, i0 + (b + 1) * (NA + 1) + a);
    };
    /* een zijaanzicht (bolle veelhoek in x en y) met diepte van z0 tot z1: puntdaken, auto's */
    h.pers = function(pt, z0, z1, k, stof){ var i, n = pt.length, mx = 0, my = 0; pt.forEach(function(q){ mx += q[0] / n; my += q[1] / n; }); for (i = 0; i < n; i++){ var a = pt[i], b = pt[(i + 1) % n]; h.vlak([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], k, [(a[0] + b[0]) / 2 - mx, (a[1] + b[1]) / 2 - my, 0], stof); } [[z0, -1], [z1, 1]].forEach(function(e){ for (i = 1; i < n - 1; i++) h.vlak([pt[0][0], pt[0][1], e[0]], [pt[i][0], pt[i][1], e[0]], [pt[i + 1][0], pt[i + 1][1], e[0]], [pt[i + 1][0], pt[i + 1][1], e[0]], k, [0, 0, e[1]], stof); }); };
    /* een draaivorm (bekers, zuilen, bloembakken). pr: [straal, hoogte] van onder naar boven langs de buitenkant; een knik van meer dan 40 graden blijft hard */
    h.draai = function(x, y, z, pr, k, stof, n){
      k = hex(k); n = n || 32; var nn = [], i, j; for (j = 0; j < pr.length - 1; j++){ var dr = pr[j + 1][0] - pr[j][0], dy = pr[j + 1][1] - pr[j][1], l = Math.hypot(dr, dy) || 1; nn.push([dy / l, -dr / l]); }
      function glad(a, b){ if (!b || a[0] * b[0] + a[1] * b[1] < 0.766) return a; var l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; }
      for (j = 0; j < nn.length; j++){ var i0 = nv, n0 = glad(nn[j], nn[j - 1]), n1 = glad(nn[j], nn[j + 1]); for (i = 0; i <= n; i++){ var a = i / n * 2 * PI, c = Math.cos(a), s = Math.sin(a); P([x + c * pr[j][0], y + pr[j][1], z + s * pr[j][0]], [c * n0[0], n0[1], s * n0[0]], k, stof, 1); P([x + c * pr[j + 1][0], y + pr[j + 1][1], z + s * pr[j + 1][0]], [c * n1[0], n1[1], s * n1[0]], k, stof, 1); } for (i = 0; i < n; i++) V4(i0 + i * 2, i0 + i * 2 + 2, i0 + i * 2 + 3, i0 + i * 2 + 1); }
    };
    /* een gebogen buis langs punten (oren van een beker, slierten) */
    h.slang = function(pt, r, k, stof, n){
      k = hex(k); n = n || 10; var i0 = nv, m = pt.length, i, j, z = null; for (i = 0; i < m; i++){ var f = eenh(min(pt[Math.min(m - 1, i + 1)], pt[Math.max(0, i - 1)])), s = z ? eenh(min(z, maal(f, punt(z, f)))) : eenh(kruis(f, Math.abs(f[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), t = kruis(s, f), R = typeof r === 'function' ? r(i / (m - 1)) : r; z = s; for (j = 0; j <= n; j++){ var w = j / n * 2 * PI, v = [0, 1, 2].map(function(x){ return s[x] * Math.cos(w) + t[x] * Math.sin(w); }); P([pt[i][0] + v[0] * R, pt[i][1] + v[1] * R, pt[i][2] + v[2] * R], v, k, stof, 1); } }
      for (i = 0; i < m - 1; i++) for (j = 0; j < n; j++) V4(i0 + i * (n + 1) + j, i0 + i * (n + 1) + j + 1, i0 + (i + 1) * (n + 1) + j + 1, i0 + (i + 1) * (n + 1) + j);
    };
    /* een raam of glazen deur op een muur die naar +z kijkt: (x, y) is het midden van de onderkant, z de muur. aan: brandt 's avonds. b en hg in meters, stijl: aantal ruiten naast elkaar */
    h.raam = function(x, y, z, b, hg, aan, stijl, k){ var n = stijl || 1, i, l = b / n; h.blok(x, y - 0.08, z + 0.05, b / 2 + 0.1, hg + 0.18, 0.05, k || K.room); for (i = 0; i < n; i++) h.vlak([x - b / 2 + i * l + 0.06, y + 0.04, z + 0.125], [x - b / 2 + (i + 1) * l - 0.06, y + 0.04, z + 0.125], [x - b / 2 + (i + 1) * l - 0.06, y + hg - 0.04, z + 0.125], [x - b / 2 + i * l + 0.06, y + hg - 0.04, z + 0.125], K.glas, [0, 0, 1], aan ? -0.46 : -0.38); };
    /* bomen en lantaarns zoals op het plein van het stadion; ze krijgen vanzelf een schaduw op de grond, en de lamp een plas licht in de avond */
    h.boom = function(x, z, m, soort, ki){
      var k = hex(BOOM[(ki || 0) % 6]), st = K.hout, w = h.waar([x, 0, z]); h.bomen.push([w[0], w[2], m * (soort === 2 ? 0.7 : 1)]); h.buis([x, 0, z], [x, m * 1.35, z], m * 0.11, st, 0, m * 0.07, 6);
      if (soort === 1) [[0.75, 1.02, 1.7], [1.5, 0.8, 1.5], [2.25, 0.55, 1.35]].forEach(function(e){ h.buis([x, m * e[0], z], [x, m * (e[0] + e[2]), z], m * e[1], k, 0.2, 0.02, 12); h.buis([x, m * e[0], z], [x, m * e[0] + 0.02, z], m * e[1], maal(k, 0.6), 0, 0.02, 12); });
      else if (soort === 2) h.bol(x, m * 2.3, z, m * 0.62, m * 1.75, m * 0.62, k, 0.05, 0.22);
      else { var a = x * 2.1 + z; h.bol(x, m * 2, z, m * 0.95, m * 0.9, m * 0.95, k, 0.06, 0.22); h.bol(x + Math.cos(a) * m * 0.55, m * 1.6, z + Math.sin(a) * m * 0.55, m * 0.62, m * 0.56, m * 0.62, maal(k, 0.96), 0.06, 0.22); h.bol(x - Math.cos(a) * m * 0.5, m * 1.75, z - Math.sin(a) * m * 0.45, m * 0.58, m * 0.54, m * 0.58, maal(k, 1.03), 0.06, 0.22); }
    };
    h.lantaarn = function(x, z, H){ H = H || 4.4; h.buis([x, 0, z], [x, H, z], 0.13, K.inkt, 0, 0.1, 6); h.buis([x, 0, z], [x, 0.4, z], 0.2, K.inkt, 0, 0.16, 6); h.bol(x, H + 0.2, z, 0.34, 0.34, 0.34, '#FFF1D6', 0, 0.85); h.licht(x, H + 0.2, z, 7); };
    /* een lichtbron in de avond: een gloed op (x, y, z) en een plas licht met straal r op de grond (r 0: geen plas) */
    h.licht = function(x, y, z, r, k, f){ var w = h.waar([x, y, z]); h.lampen.push([w[0], w[1], w[2], r || 0, hex(k || '#FFC98A'), f == null ? 1 : f]); };
    h.hek = function(x0, z0, x1, z1, H, k, st){ var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / (st || 3))), i; h.op3((x0 + x1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), function(){ for (i = 0; i <= n; i++) h.buis([-L / 2 + L * i / n, 0, 0], [-L / 2 + L * i / n, H, 0], 0.075, k, 0, 0.075, 6, true); [H * 0.5, H * 0.9].forEach(function(y){ h.buis([-L / 2, y, 0], [L / 2, y, 0], 0.05, k, 0, 0.05, 6); }); }); };
    return h;
  }
  function leeg(){ return { pos: [], nor: [], kl: [], ix: [], ixDak: [], ixM: [], ppos: [], pkl: [], pfa: [], tp: [], tu: [], tk: [] }; }
  function doek(b, h, f){ var c = document.createElement('canvas'); c.width = b; c.height = h; if (f) f(c.getContext('2d'), b, h); return c; }

  /* ---------- de shaders van clubbaas-3d.js met een avond erbij ---------- */
  var HN = 'vec3(.135,.185,.43)', KOP = 'uniform float na;uniform float ru;uniform vec3 hr;uniform vec3 tp;vec4 KL;float SC=1.;';
  function vsVlak(SS, MI){ return 'attribute vec3 p;attribute vec4 n;attribute vec4 c;uniform mat4 m;uniform mat4 lm;uniform mat4 mm;uniform float groei;uniform vec4 gv;uniform float gg;varying vec3 vn;varying vec3 w;varying vec4 k;varying float st;varying float mist;varying vec3 sp;void main(){vec3 q=p;if(abs(q.x-gv.x)<gv.z&&abs(q.z-gv.y)<gv.w)q.y*=gg;vec4 W=mm*vec4(q,1.);W.y*=groei;gl_Position=m*W;vn=normalize((mm*vec4(n.xyz,0.)).xyz);st=n.w;w=W.xyz;k=c;sp=(lm*vec4(w+vn*(1.2-max(dot(vn,vec3(-.438,.753,.491)),0.))*' + (0.5 / SS).toFixed(4) + ',1.)).xyz*' + SS.toFixed(5) + '*.5+.5;mist=' + MI + 'length(w.xz));}'; }
  var MAIN = {
    vlak: 'uniform vec4 vk;uniform float hl;uniform float al;uniform float me;uniform vec2 mt;void main(){vec3 n=normalize(vn),v=normalize(oog-w);if(me>.5){vec3 r=reflect(-v,n);float x=dot(r,normalize(cross(vec3(0.,1.,.001),v))),e=.46+.2*smoothstep(.0,.9,r.y)+.3*smoothstep(-.12,-.75,r.y)-.2*(1.-smoothstep(.0,.16,abs(r.y+.05)))+.5*smoothstep(.34,.46,r.y)*(1.-smoothstep(.66,.82,r.y))+(.62*smoothstep(.36,.46,-x)*(1.-smoothstep(.62,.72,-x))+.38*smoothstep(.7,.78,x)*(1.-smoothstep(.86,.94,x)))*(1.-smoothstep(.55,.85,abs(r.y)));vec3 c=k.rgb*mix(k.rgb,vec3(1.),.35)*e*1.35+vec3(1.,.97,.9)*(.85*pow(max(dot(r,zon),0.),36.)+.22*pow(1.-max(dot(n,v),0.),3.));gl_FragColor=vec4(mix(c,c*1.12+.05,hl),1.);return;}' +
      'dagM();vec3 c=KL.rgb;if(na>0.){float d=length(max(abs(w.xz)-vec2(52.5,34.),0.)),bi=step(d,mt.x-.12)*(1.-smoothstep(mt.y,mt.y+1.5,w.y)),warm=k.r>.96&&k.g>.8&&k.b>.5&&k.b<.66&&st>.05?1.:0.,em=max(smoothstep(.24,.62,st),warm);' +
      'vec3 l=vec3(.27,.31,.49)*(.74+.26*n.y)*(.42+.58*k.a)+vec3(.30,.35,.52)*SC*max(dot(n,zon),0.)+vec3(1.,.8,.66)*.34*exp(-max(w.y-1.,0.)*.16)*(1.-abs(n.y));l=mix(l,vec3(.95,.98,1.1)*(.42+.44*max(n.y,0.)+.16*abs(n.x))*(.45+.55*k.a),bi);vec3 b=k.rgb*l;' +
      /* ramen: zes van de tien zijn aan, elk een beetje anders */
      'if(st<-.5&&k.b>.75&&k.r<.5){vec2 g=floor(vec2(abs(n.z)>abs(n.x)?w.x:w.z,w.y)/vec2(2.6,3.1)+.01);float h=fract(sin(dot(g,vec2(12.99,78.23)))*4375.5);b=mix(b+vec3(.03,.05,.12),mix(vec3(.93,.56,.28),vec3(1.,.83,.55),h),step(.4,h)*(.7+.3*h)*(1.-abs(n.y)));}if(st<-.43&&st>-.5)b=vec3(1.,.76,.46);b=mix(b,k.rgb*mix(.95,1.08,warm),em);c=mix(c,b,na);}' +
      'float hi=abs(w.x-vk.x)<vk.z&&abs(w.z-vk.y)<vk.w?hl:0.;c=mix(c,c*1.1+vec3(.07,.075,.09),hi);c=mix(c,mix(hr,HN,na),mist);gl_FragColor=vec4(c,al<1.?al+(1.-al)*.6*pow(1.-abs(dot(n,v)),3.):1.);}',
    grond: 'void main(){dagM();vec3 c=KL.rgb;c=mix(c,c*vec3(.33,.38,.60),na);gl_FragColor=vec4(mix(c,mix(hr,HN,na),mist),1.);}',
    veld: 'void main(){dagM();gl_FragColor=vec4(KL.rgb*mix(vec3(1.),vec3(.84,.9,1.02),na),1.);}',
    publ: 'void main(){dagM();gl_FragColor=vec4(KL.rgb*mix(1.,.9,na),1.);}',
    tekst: 'void main(){dagM();vec3 c=KL.rgb*mix(vec3(1.),mix(vec3(.42,.46,.66),vec3(1.),k.a),na);gl_FragColor=vec4(mix(c,mix(hr,HN,na),mist),KL.a);}',
    plaat: 'void main(){dagM();gl_FragColor=vec4(mix(KL.rgb,mix(hr,HN,na),mist),KL.a);}',
    munt: 'void main(){dagM();gl_FragColor=vec4(KL.rgb*mix(1.,.93,na),1.);}'
  };
  function avond(naam, fs){
    if (naam === 'lucht') return KOP + 'varying float y;uniform float hy;void main(){float h=y-hy;vec3 n=mix(' + HN + ',vec3(.055,.085,.25),smoothstep(0.,.3,h));n=mix(n,vec3(.022,.034,.115),smoothstep(.2,.7,h));gl_FragColor=vec4(mix(mix(hr,tp,smoothstep(0.,.75,h)),n,na),1.);}';
    if (!MAIN[naam]) return fs;
    return KOP + fs.replace('void main()', 'void dagM()').replace(/gl_FragColor/g, 'KL').replace(/,mist\)/g, ',0.)').replace(/([?:,])sch\(\)/g, '$1(SC=sch())').replace('return 1.;vec2 u=', 'return 1.;if(ru>.5)return sz(floor(sp.xy*sn));vec2 u=') + MAIN[naam].replace(/HN/g, HN);
  }
  var LICHT = 'uniform vec3 zon;uniform float na;';
  /* een plaatje op een gebogen vlak: doek, bord, shirt. sp: 0 leest aan twee kanten goed, 1 gespiegeld aan de achterkant */
  function vsBeeld(MI){ return 'attribute vec3 p;attribute vec3 n;attribute vec2 uv;uniform mat4 m;uniform mat4 mm;uniform vec3 go;uniform float tijd;varying vec2 t;varying vec3 vn;varying vec3 w;varying float mist;void main(){vec3 q=p;float f=uv.x*go.y-tijd*go.z,a=go.x*mix(1.,uv.y,step(0.,go.z));q+=n*a*sin(f)*uv.y;vec4 W=mm*vec4(q,1.);gl_Position=m*W;t=uv;w=W.xyz;vn=normalize((mm*vec4(n+vec3(-cos(f)*a*uv.y*.8,0.,0.),0.)).xyz);mist=' + MI + 'length(w.xz));}'; }
  var FS_BEELD = LICHT + 'varying vec2 t;varying vec3 vn;varying vec3 w;varying float mist;uniform sampler2D s;uniform vec3 oog;uniform vec3 hr;uniform float gl;uniform float al;uniform float sp;uniform float hl;uniform vec2 mt;void main(){vec3 n=normalize(vn);float v=dot(n,oog-w)<0.?1.:0.;vec4 x=texture2D(s,vec2(v>.5&&sp<.5?1.-t.x:t.x,t.y));if(x.a<.3)discard;n*=1.-2.*v;float l=.66+.3*max(dot(n,zon),0.)+.1*n.y;vec3 c=x.rgb*mix(vec3(l),vec3(1.),gl);c=mix(c,x.rgb*mix(mix(vec3(.5,.55,.78)*l,vec3(.96,.98,1.06)*(l*.35+.65),step(length(max(abs(w.xz)-vec2(52.5,34.),0.)),mt.x-.12)*(1.-smoothstep(mt.y,mt.y+1.5,w.y))),vec3(1.),gl),na);c=mix(c,c*1.1+.05,hl);gl_FragColor=vec4(mix(c,mix(hr,' + HN + ',na),mist),x.a*al);}';
  /* zachte ronde vlekken: h = [hoek x, hoek y, straal], c.a = 1 plat op de grond, 0 naar de camera */
  var VS_VLEK = 'attribute vec3 p;attribute vec3 h;attribute vec4 c;uniform mat4 m;uniform vec3 re;uniform vec3 bo;varying vec2 q;varying vec3 k;void main(){k=c.rgb;q=sign(h.xy);gl_Position=m*vec4(p+(c.a>.5?vec3(h.x,0.,h.y):re*h.x+bo*h.y)*h.z,1.);}';
  var FS_VLEK = 'varying vec2 q;varying vec3 k;uniform vec4 st;uniform float pl;void main(){float a=max(0.,1.-dot(q,q));a*=a*st.a;gl_FragColor=vec4(k*st.rgb*mix(1.,a,pl),a);}';
  var VS_CONF = 'attribute vec3 p;attribute vec3 h;attribute vec4 c;uniform mat4 m;uniform vec4 vk;uniform vec3 t;varying vec3 k;void main(){float s=h.z,y=vk.y*(1.+p.y)-t.x*(2.+2.2*s),a=t.x*(2.+5.*s)+s*40.,z=t.z*(.6+.8*s);vec3 q=vec3(vk.x+(p.x-.5)*2.*vk.w+sin(t.x*(1.+s)+s*30.)*.5,y,vk.z+(p.z-.5)*2.*t.y+cos(t.x*(.8+s)+s*20.)*.5);if(y<.05)z=0.;q+=vec3(cos(a)*h.x,sin(a*1.3)*h.x*.5+cos(a*.7)*h.y*.6,sin(a)*h.x+sin(a*.7)*h.y)*z;k=c.rgb*(.82+.18*sin(a*1.7));gl_Position=m*vec4(q,1.);}';
  var FS_CONF = 'varying vec3 k;void main(){gl_FragColor=vec4(k,1.);}';

  function rustig(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function kan(){ return !!(!window.TONEEL.uit && window.CB3D && CB3D.deel && CB3D.kan()); }
  var ZON = eenh([-0.5, 0.86, 0.56]);

  /* geen videokaart: de processor tekent dan alles zelf. Een keer opzoeken */
  var zwak = null;
  function software(){ if (zwak === null) try { var pr = document.createElement('canvas').getContext('webgl'), dx = pr && pr.getExtension('WEBGL_debug_renderer_info'); zwak = !!dx && /swiftshader|llvmpipe|basic render|software/i.test(pr.getParameter(dx.UNMASKED_RENDERER_WEBGL)); pr.getExtension('WEBGL_lose_context').loseContext(); } catch (e){ zwak = false; } return zwak; }
  function maak(el, o){
    o = o || {}; var stil = rustig(), prent = o.prentMaat, reden = !kan() ? 'geen3d' : stil && !prent && !o.dwing ? 'rustig' : '';
    if (reden) return plat(el, o, reden);
    var D = CB3D.deel, cv = document.createElement('canvas'), X = null, gl, T = null, dood = false, raf = 0, vorige = 0, tijd = 0, golfT = 0;
    var B = null, info = null, R = o.R || 170, SS = o.schaduw ? 113 / o.schaduw : R > 170 ? 120 / R : 1, mi = o.mist || (R === 170 ? [98, 165] : [R * 0.6, R * 0.97]), MI = 'smoothstep(' + mi[0].toFixed(2) + ',' + mi[1].toFixed(2) + ',';
    var modellen = [], beelden = [], schijven = [], schaduwen = [], doelen = [], anims = [], naTeken = [], lampB = null, vlekB = null, confB = null, conf = null, muntB = null, atlas = null, atT = null, atVuil = false, open = 0, wachters = [], film = null, warm = null, groeit = null, naT = null;
    var staat = { na: o.avond ? 1 : 0, wNa: o.avond ? 1 : 0, juich: o.juich || 0, zonderDak: false, dim: 0 };
    var C0 = Object.assign({ a: 0.42, h: 0.5, z: 1, af: 150, doel: [0, 3, 0], fov: 0.58, breed: 1.3, hMin: 0.12, hMax: 1.3, zMin: 0.45, zMax: 1.4, aMin: null, aMax: null, py: 0.5 }, o.cam), cam, w, duw = 0, autoT = !stil && o.draai ? o.draai : 0, wapper = o.wapper == null ? 6 : o.wapper;
    function begincam(){ cam = { a: C0.a, h: C0.h, z: C0.z, af: C0.af, d: C0.doel.slice() }; w = { a: C0.a, h: C0.h, z: C0.z, af: C0.af, d: C0.doel.slice() }; } begincam();
    cv.className = 'tn-doek'; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', (o.label || 'Een beeld in 3D.') + ' Draai met de pijltjestoetsen, zoom met plus en min.');
    if (!prent) el.appendChild(cv);

    /* ---------- kwaliteit ---------- */
    var software = window.TONEEL.software(), KW = [1, 0.8, 0.62, 0.48, 0.36], kw = 0, duren = [], scherpT = 0, scherpMs = 0, vast = false;
    if (software) kw = 2;
    try {
      X = D.maakGl(cv, prent ? true : !software); if (!X) throw new Error('geen webgl'); gl = X.gl; var maakP = X.prog;
      X.prog = function(n, vs, fs){
        if (!vs) return maakP(n); if (n === 'vlak') vs = vsVlak(SS, MI); if (n === 'diep') vs = vs.replace('lm*vec4(p,1.);', 'lm*vec4(p,1.);gl_Position.xyz*=' + SS.toFixed(5) + ';');
        return maakP(n, vs.replace('smoothstep(98.,165.,', MI).replace('.xyz*.5+.5', '.xyz*' + SS.toFixed(5) + '*.5+.5').replace('p.y+.1,', 'p.y+' + (0.1 / Math.max(1, SS)).toFixed(4) + ','), avond(n, fs));
      };
      SS = +SS.toFixed(5); T = D.toneel(X); X.prog('munt', D.VM, D.FM); X.prog('beeld', vsBeeld(MI), FS_BEELD); X.prog('vlek', VS_VLEK, FS_VLEK); X.prog('conf', VS_CONF, FS_CONF);
    } catch (e){ if (window.console) console.error('toneel', e); try { gl.getExtension('WEBGL_lose_context').loseContext(); } catch (x){} cv.remove(); return plat(el, o, 'geen3d'); }

    /* ---------- bouwen, in stukjes zodat de pagina blijft reageren ---------- */
    var klaarF, klaar = new Promise(function(k){ klaarF = k; }), beurt = 0;
    function bouwen(eerst){
      var nr = ++beurt, G = null, stappen, i = 0, s = o.stadion, U, t00 = performance.now();
      if (s){
        G = D.bouw({ niv: s.stadion || s.niv || 1, k1: s.k1, k2: s.k2, naam: s.stadionNaam || s.naam, club: s.naam, logo: s.logoSvg || D.logo(s), stoelen: s.stoelen, klein: !!o.klein, extra: function(h, M, Z0, PLEIN, WEG){ info = { M: M, Z0: Z0, PLEIN: PLEIN, WEG: WEG, niv: M.niv }; } });
        U = G.uit; stappen = G.stappen.slice();
        /* de stappen eindigen met: parkeerplaats en losse bomen, extra, de grond, de letters */
        if (o.zonderBomen) stappen[stappen.length - 4] = function(){};
      } else { U = leeg(); U.M = { niv: 0, dak: null, wand: 0, top: { y: 0, d: 0 } }; U.binnen = !!o.binnen; info = { M: U.M, Z0: 0, PLEIN: 0, WEG: 0, niv: 0 }; stappen = []; }
      stappen.push(function(){
        var h = maker(U); if (o.decor) o.decor(h, info); U.VX = s ? U.VX : 0; U.VZ = s ? U.VZ : 0;
        if (!s || R !== 170 || o.grond || h.bomen.length){
          var N = o.klein ? 1024 : 2048, oud = U.grondPlaat, r0 = U.GR, c = doek(N, N), g = c.getContext('2d'), f = N / 2 / R; g.setTransform(f, 0, 0, f, N / 2, N / 2); g.fillStyle = o.grondKleur || K.gras; g.fillRect(-R, -R, 2 * R, 2 * R);
          if (oud) g.drawImage(oud, -r0, -r0, 2 * r0, 2 * r0);
          if (o.grond) o.grond(g, R, info);
          h.bomen.forEach(function(b){ var r = b[2] * 0.95, bg = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], r); bg.addColorStop(0, 'rgba(32,42,108,.42)'); bg.addColorStop(1, 'rgba(32,42,108,0)'); g.fillStyle = bg; g.fillRect(b[0] - r, b[1] - r, 2 * r, 2 * r); });
          U.grondPlaat = c; U.GR = R;
        }
        if (!U.tekstPlaat) U.tekstPlaat = doek(4, 4);
        B = { lampen: h.lampen }; api.punten = U.pos.length / 3; api.driehoeken = (U.ix.length + U.ixDak.length + U.ixM.length) / 3;
        if (U.logo) open++; T.laad(U, function(){ open--; vraag(); }); lampen(h.lampen); U = G = null;
      });
      var fonts = document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('700 100px Poppins'), document.fonts.load('600 40px Poppins')]), new Promise(function(k){ setTimeout(k, 1500); })]) : Promise.resolve();
      return fonts.catch(function(){}).then(function(){ return new Promise(function(goed){
        (function volg(){ if (dood || nr !== beurt) return goed(false); var t0 = performance.now(); try { while (i < stappen.length && performance.now() - t0 < 12) stappen[i++](); } catch (e){ if (window.console) console.error('toneel', e); naarPlat(); return goed(false); }
          if (i < stappen.length) return setTimeout(volg, 0); api.bouwMs = Math.round(performance.now() - t00); if (eerst && o.modellen) try { o.modellen(api); } catch (e){ console.error('toneel', e); naarPlat(); return goed(false); } goed(true); vraag(); })(); }); });
    }

    /* ---------- lampen, schaduwvlekken, schijven, plaatjes, losse modellen ---------- */
    function vlekPak(l){ var p = [], h = [], c = [], HK = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; l.forEach(function(q){ HK.forEach(function(e){ p.push(q.p[0], q.p[1], q.p[2]); h.push(e[0] * (q.rx || 1), e[1] * (q.rz || 1), q.r); c.push(q.k[0] * 255, q.k[1] * 255, q.k[2] * 255, q.plat ? 255 : 0); }); }); return { p: new Float32Array(p), h: new Float32Array(h), c: new Uint8Array(c), n: p.length / 3 }; }
    function vlekBuf(b, l, dyn){ var q = vlekPak(l); if (b) ['p', 'h', 'c'].forEach(function(k){ gl.deleteBuffer(b[k]); }); return { p: X.buf(q.p, 0, dyn), h: X.buf(q.h, 0, dyn), c: X.buf(q.c, 0, dyn), n: q.n }; }
    function lampen(l){ var v = []; l.forEach(function(q){ var f = q[5]; if (q[3]) v.push({ p: [q[0], 0.05, q[2]], r: q[3], k: maal(q[4], 0.6 * f), plat: 1 }); v.push({ p: [q[0], q[1], q[2]], r: 1.5 * (q[6] || 1), k: maal(q[4], 0.7 * f) }); }); lampB = v.length ? vlekBuf(lampB, v) : null; }
    function vlekken(b, m, c, st, plus){ var P = X.gebruik(X.prog('vlek')); gl.enable(gl.BLEND); if (plus) gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(X.U(P, 'pl'), plus ? 1 : 0); gl.depthMask(false); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform3fv(X.U(P, 're'), c.r); gl.uniform3fv(X.U(P, 'bo'), c.u); gl.uniform4fv(X.U(P, 'st'), st); X.attr(P, 'p', b.p, 3); X.attr(P, 'h', b.h, 3); X.attr(P, 'c', b.c, 4, gl.UNSIGNED_BYTE, true); gl.drawArrays(gl.TRIANGLES, 0, b.n); gl.depthMask(true); gl.disable(gl.BLEND); }
    function lijstWeg(L, q){ var i = L.indexOf(q); if (i >= 0) L.splice(i, 1); }
    /* een los model: f(h) bouwt met dezelfde bouwdoos rond (0, 0, 0). Daarna: pos, hoek, kantel, rol, maat, zicht, licht (0 tot 1), glas (0 tot 1), metaal */
    function model(f, opt){ var U = leeg(); U.los = true; U.binnen = true; f(maker(U)); var q = Object.assign({ pos: [0, 0, 0], hoek: 0, kantel: 0, rol: 0, maat: 1, zicht: true, licht: 0, glas: 0, metaal: 0 }, opt); q.b = { p: X.buf(new Float32Array(U.pos)), n: X.buf(new Int8Array(U.nor)), c: X.buf(new Uint8Array(U.kl)), i: X.buf(new Uint32Array(U.ix), gl.ELEMENT_ARRAY_BUFFER), m: U.ix.length }; q.weg = function(){ if (dood) return; ['p', 'n', 'c', 'i'].forEach(function(k){ gl.deleteBuffer(q.b[k]); }); lijstWeg(modellen, q); }; modellen.push(q); vraag(); return q; }
    function pot(c){ var a = Math.pow(2, Math.round(Math.log2(c.width))), b = Math.pow(2, Math.round(Math.log2(c.height))); return a === c.width && b === c.height ? c : doek(a, b, function(g){ g.drawImage(c, 0, 0, a, b); }); }
    /* een plaatje op een vlak van b bij h meter met het midden op pos. bol: meters bolling, golf: [hoogte, golven, snelheid], vorm(u, v): eigen punten */
    function beeld(opt){
      var q = Object.assign({ b: 1, h: 1, nx: 16, ny: 6, bol: 0, golf: null, pos: [0, 0, 0], hoek: 0, kantel: 0, rol: 0, maat: 1, zicht: true, licht: 0, gloei: 0, al: 1, spiegel: 0 }, opt), p = [], n = [], uv = [], i, j;
      var F = q.vorm || function(u, v){ return [(u - 0.5) * q.b, (0.5 - v) * q.h, q.bol * Math.cos((u - 0.5) * PI)]; };
      function pn(u, v){ var e = 0.004, a = min(F(Math.min(1, u + e), v), F(Math.max(0, u - e), v)), b = min(F(u, Math.max(0, v - e)), F(u, Math.min(1, v + e))), N = eenh(kruis(a, b)), P = F(u, v); p.push(P[0], P[1], P[2]); n.push(N[0], N[1], N[2]); uv.push(u, v); }
      for (j = 0; j < q.ny; j++) for (i = 0; i < q.nx; i++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function(e){ pn((i + e[0]) / q.nx, (j + e[1]) / q.ny); });
      q.bf = { p: X.buf(new Float32Array(p)), n: X.buf(new Float32Array(n)), u: X.buf(new Float32Array(uv)), m: p.length / 3 }; q.t = null;
      q.verf = function(c){ if (dood) return; q.t = X.plaat(pot(c), false, q.t); vraag(); }; if (q.plaat){ q.verf(q.plaat); q.plaat = null; }
      q.weg = function(){ if (dood) return; ['p', 'n', 'u'].forEach(function(k){ gl.deleteBuffer(q.bf[k]); }); if (q.t) gl.deleteTexture(q.t); lijstWeg(beelden, q); }; beelden.push(q); return q;
    }
    /* een svg (shirt, logo) als canvas; ook voor een eigen tekening op een doek */
    function svgDoek(svg, b, h){ open++; return new Promise(function(goed){ var i = new Image(), af = function(){ open--; goed(c); vraag(); }, c = doek(b, h || b); i.onload = function(){ if (dood) return af(); var v = Math.min(b / i.width, (h || b) / i.height), x = i.width * v, y = i.height * v; c.getContext('2d').drawImage(i, (b - x) / 2, ((h || b) - y) / 2, x, y); af(); }; i.onerror = af; i.src = D.bron(svg, 512).replace('width%3D%22512%22%20height%3D%22512%22', 'width%3D%22512%22%20height%3D%22512%22'); }); }
    /* een mens: een schijf met zijn gezichtje. nr is een vak in de plaat (32 vakken). x, y, z: waar de onderkant staat */
    var vakken = 0;
    function schijf(opt){
      var q = Object.assign({ svg: '', x: 0, y: 0, z: 0, maat: 1, ring: K.room, rol: 0, zicht: true, schaduw: 1, kijk: null }, opt); q.vak = q.vak == null ? vakken++ % 32 : q.vak;
      if (!atlas) atlas = doek(2048, 1024);
      q.verf = function(svg){ if (!svg) return; open++; var i = new Image(), x = q.vak % 8 * 256, y = Math.floor(q.vak / 8) * 256; i.onload = function(){ open--; if (dood || !atlas) return; var g = atlas.getContext('2d'); g.clearRect(x, y, 256, 256); g.drawImage(i, x + 2, y + 2, 252, 252); atVuil = true; vraag(); }; i.onerror = function(){ open--; }; i.src = D.bron(svg, 256); };
      q.verf(q.svg); q.svg = ''; q.weg = function(){ lijstWeg(schijven, q); }; schijven.push(q); return q;
    }
    /* een ronde schaduw onder iets wat beweegt: { x, y, z, rx, rz, k } */
    function schaduw(q){ schaduwen.push(q); q.weg = function(){ lijstWeg(schaduwen, q); }; return q; }
    /* confetti die een keer valt boven een vlak. q: { x, z, rx, rz, hoog, maat, kleuren } */
    function confetti(q){
      if (stil && !prent) return 0; q = Object.assign({ x: 0, z: 0, rx: 12, rz: 8, hoog: 14, maat: 0.16, n: software ? 260 : 520, kleuren: [K.koraal, K.oker, K.room, K.licht, K.blauw] }, q); var r = reeks(q.n + 5), p = [], h = [], c = [], i;
      for (i = 0; i < q.n; i++){ var a = [r(), r(), r()], s = r(), k = hex(q.kleuren[i % q.kleuren.length]); [[-1, -0.7], [1, -0.7], [1, 0.7], [-1, -0.7], [1, 0.7], [-1, 0.7]].forEach(function(e){ p.push(a[0], a[1], a[2]); h.push(e[0], e[1], s); c.push(k[0] * 255, k[1] * 255, k[2] * 255, 255); }); }
      confWeg(); confB = { p: X.buf(new Float32Array(p)), h: X.buf(new Float32Array(h)), c: X.buf(new Uint8Array(c)), n: p.length / 3 }; conf = q; q.t = 0; q.duur = q.hoog * 2 / 2; vraag(); return q.duur;
    }
    function confWeg(){ if (confB) ['p', 'h', 'c'].forEach(function(k){ gl.deleteBuffer(confB[k]); }); confB = conf = null; }

    /* ---------- de camera ---------- */
    function maten(){
      if (prent) return { b: prent[0], h: prent[1], W: prent[0], H: prent[1], dpr: 1 };
      var b = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(o.scherp || 1.5, window.devicePixelRatio || 1); if (b * h * dpr * dpr > 2.4e6) dpr = Math.sqrt(2.4e6 / (b * h)); dpr *= warm ? 1 : KW[kw]; return { b: b, h: h, W: Math.max(2, Math.round(b * dpr)), H: Math.max(2, Math.round(h * dpr)), dpr: dpr };
    }
    function camera(W, H){
      var F = film && film.f(klem(film.t / film.duur, 0, 1), film.t, W / H), fov = (F && F.fov) || C0.fov, fl = H / (2 * Math.tan(fov / 2)), oog, doel;
      if (F){ if (F.breed && W / H < F.breed) fl *= W / H / F.breed; oog = F.oog; doel = F.doel; } else { var af = cam.af * cam.z * Math.max(1, C0.breed / (W / H)); if (C0.ruim && af > C0.ruim){ fl *= C0.ruim / af; af = C0.ruim; } doel = cam.d; oog = [doel[0] + Math.sin(cam.a) * Math.cos(cam.h) * af, doel[1] + Math.sin(cam.h) * af, doel[2] + Math.cos(cam.a) * Math.cos(cam.h) * af]; }
      return kijk(oog, doel, fl, W / 2, H * ((F && F.py) || C0.py));
    }
    var laatste = null;
    function teken(){
      if (!B || dood || gl.isContextLost()) return; var M = maten(), W = M.W, H = M.H; if (!M.b || !M.h) return;
      if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
      var c = camera(W, H), ver = Math.hypot.apply(0, min(c.oog, cam.d)), nabij = o.nabij || klem(ver * 0.03, 0.08, 4), m = beeldM(c, W, H, nabij, o.ver || Math.max(R * 3.4, ver * 4)), g3 = info.M, P;
      laatste = { gl: gl, m: m, oog: c.oog, c: c, W: W, H: H, b: M.b, h: M.h };
      var hr = hex((o.lucht || [])[0] || '#F6ECE6'), tp = hex((o.lucht || [])[1] || '#A9C4FA'), hy = klem(1 - c.py / H - c.f[1] / Math.max(0.05, Math.hypot(c.f[0], c.f[2])) * c.fl / H, -0.6, 1.5);
      ['vlak', 'grond', 'veld', 'publ', 'lucht', 'tekst', 'plaat', 'munt', 'beeld'].forEach(function(n){ var p = X.prog(n); gl.useProgram(p); gl.uniform1f(X.U(p, 'na'), staat.na); gl.uniform1f(X.U(p, 'ru'), !prent && !warm && KW[kw] < 0.7 ? 1 : 0); gl.uniform3fv(X.U(p, 'hr'), hr); gl.uniform3fv(X.U(p, 'tp'), tp); });
      var hh = heet && heet.vak ? heet.vak : null; P = X.prog('vlak'); gl.useProgram(P); gl.uniformMatrix4fv(X.U(P, 'mm'), false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); gl.uniform4fv(X.U(P, 'vk'), hh || [0, 0, 0, 0]); gl.uniform1f(X.U(P, 'hl'), hh ? 1 : 0); gl.uniform1f(X.U(P, 'al'), 1); gl.uniform1f(X.U(P, 'me'), 0); gl.uniform2f(X.U(P, 'mt'), g3.wand || -9, g3.top.y + 2.6); gl.uniform4fv(X.U(P, 'gv'), groeit ? groeit.vak : [0, 0, 0, 0]); gl.uniform1f(X.U(P, 'gg'), groeit ? groeit.f : 1);
      T.teken(m, W, H, c.fl, { oog: c.oog, mast: staat.mast == null ? 1 : staat.mast, juich: staat.juich, tijd: tijd, hy: hy, zonderDak: staat.zonderDak, dim: staat.dim }); if (o.stadion) T.net(m, 1);
      gl.enable(gl.DEPTH_TEST);
      if (modellen.length) modelTeken(false);
      if (beelden.length){
        P = X.gebruik(X.prog('beeld')); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform3fv(X.U(P, 'zon'), ZON); gl.uniform3fv(X.U(P, 'oog'), c.oog); gl.uniform1f(X.U(P, 'tijd'), golfT); gl.uniform1i(X.U(P, 's'), 0); gl.uniform2f(X.U(P, 'mt'), g3.wand || -9, g3.top.y + 2.6); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        beelden.forEach(function(q){ if (!q.zicht || !q.t) return; gl.uniformMatrix4fv(X.U(P, 'mm'), false, q.mm || plekM(q)); gl.uniform3fv(X.U(P, 'go'), q.golf || [0, 0, 0]); gl.uniform1f(X.U(P, 'gl'), q.gloei); gl.uniform1f(X.U(P, 'al'), q.al); gl.uniform1f(X.U(P, 'sp'), q.spiegel ? 1 : 0); gl.uniform1f(X.U(P, 'hl'), q.licht); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.t); X.attr(P, 'p', q.bf.p, 3); X.attr(P, 'n', q.bf.n, 3); X.attr(P, 'uv', q.bf.u, 2); gl.drawArrays(gl.TRIANGLES, 0, q.bf.m); }); gl.disable(gl.BLEND);
      }
      var sl = schaduwen.concat(schijven.filter(function(q){ return q.zicht && q.schaduw; }).map(function(q){ var hoog = q.hup || 0; return { x: q.x, y: q.y, z: q.z, rx: q.maat * 1.1, rz: q.maat * 0.6, k: q.schaduw * (1 - klem(hoog / 4, 0, 0.6)) }; })).filter(function(q){ return q.zicht !== false; });
      if (sl.length){ vlekB = vlekBuf(vlekB, sl.map(function(q){ return { p: [q.x, (q.y || 0) + 0.03, q.z], r: 1, rx: q.rx, rz: q.rz, k: [1, 1, 1], plat: 1 }; }), true); vlekSchaduw(vlekB, m, c, sl); }
      if (schijven.length) muntTeken();
      if (lampB && staat.na > 0.01) vlekken(lampB, m, c, [1, 1, 1, staat.na], true);
      naTeken.forEach(function(f){ f(laatste, api); });
      if (modellen.length) modelTeken(true);
      if (conf){ P = X.gebruik(X.prog('conf')); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform4f(X.U(P, 'vk'), conf.x, conf.hoog, conf.z, conf.rx); gl.uniform3f(X.U(P, 't'), conf.t, conf.rz, conf.maat); X.attr(P, 'p', confB.p, 3); X.attr(P, 'h', confB.h, 3); X.attr(P, 'c', confB.c, 4, gl.UNSIGNED_BYTE, true); gl.drawArrays(gl.TRIANGLES, 0, confB.n); }
      labels();

      function modelTeken(glas){
        var l = modellen.filter(function(q){ return q.zicht && !!q.glas === glas; }); if (!l.length) return; P = X.gebruik(X.prog('vlak')); gl.uniform4f(X.U(P, 'vk'), 0, 0, 1e5, 1e5); gl.uniform4f(X.U(P, 'gv'), 0, 0, 0, 0);
        if (glas){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); l.sort(function(a, b){ return punt(min(b.pos, a.pos), c.f); }); }
        l.forEach(function(q){ gl.uniformMatrix4fv(X.U(P, 'mm'), false, q.mm || plekM(q)); gl.uniform1f(X.U(P, 'hl'), q.licht); gl.uniform1f(X.U(P, 'al'), glas ? q.glas : 1); gl.uniform1f(X.U(P, 'me'), q.metaal ? 1 : 0); X.attr(P, 'p', q.b.p, 3); X.attr(P, 'n', q.b.n, 4, gl.BYTE, true); X.attr(P, 'c', q.b.c, 4, gl.UNSIGNED_BYTE, true); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.b.i); gl.drawElements(gl.TRIANGLES, q.b.m, gl.UNSIGNED_INT, 0); });
        if (glas){ gl.depthMask(true); gl.disable(gl.BLEND); }
      }
      function muntTeken(){
        if (atVuil || !atT){ atVuil = false; atT = X.plaat(atlas, false, atT); } if (!muntB) muntB = D.munt(X);
        P = X.gebruik(X.prog('munt')); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform3fv(X.U(P, 'zon'), ZON); gl.uniform3fv(X.U(P, 'oog'), c.oog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atT); gl.uniform1i(X.U(P, 's'), 0); gl.uniform1f(X.U(P, 'vo'), 0); X.attr(P, 'p', muntB.p, 3); X.attr(P, 'n', muntB.n, 3); X.attr(P, 'd', muntB.d, 1);
        schijven.forEach(function(q){
          if (!q.zicht) return; var r = q.maat, dx = c.oog[0] - q.x, dy = c.oog[1] - q.y - r, dz = c.oog[2] - q.z, a = q.kijk == null ? Math.atan2(dx, dz) : q.kijk, hel = q.kijk == null ? klem(Math.atan2(dy, Math.hypot(dx, dz)) * 0.6, -0.4, 0.9) : 0, z = [Math.sin(a) * Math.cos(hel), Math.sin(hel), Math.cos(a) * Math.cos(hel)], re = eenh(kruis([0, 1, 0], z)), u = kruis(z, re);
          gl.uniform1f(X.U(P, 'sc'), r); gl.uniform3f(X.U(P, 'pl'), q.x, q.y + (q.hup || 0) + r * Math.cos(hel) + 0.17 * r * Math.abs(Math.sin(hel)) + 0.01, q.z); gl.uniformMatrix3fv(X.U(P, 'rt'), false, re.concat(u, z)); gl.uniform1f(X.U(P, 'draai'), q.rol); gl.uniform3fv(X.U(P, 'ring'), hex(q.ring)); gl.uniform4f(X.U(P, 'uv'), q.vak % 8 / 8, Math.floor(q.vak / 8) / 4, 0.125, 0.25); gl.drawArrays(gl.TRIANGLES, 0, muntB.m);
        });
      }
    }
    function vlekSchaduw(b, m, c, sl){ var P = X.prog('vlek'); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); var i; vlekken({ p: b.p, h: b.h, c: b.c, n: b.n }, m, c, [0.05, 0.09, 0.28, 0.5], false); gl.disable(gl.POLYGON_OFFSET_FILL); }

    /* ---------- de lus: alleen als er iets beweegt ---------- */
    function vraag(){ if (!raf && !dood && !prent) raf = requestAnimationFrame(lus); }
    function lus(nu){
      raf = 0; if (dood) return; var ms = vorige ? nu - vorige : 0, dt = vorige ? Math.min(0.1, ms / 1000) : 0.016, bezig = stap(dt); vorige = nu; clearTimeout(scherpT);
      if (bezig && ms > 0 && ms < 900) tempo(ms);
      teken();
      if (bezig) vraag(); else { vorige = 0; duren = []; if (KW[kw] < 1 && scherpMs < 1500) scherpT = setTimeout(scherp, 160); }
    }
    /* staat het beeld stil, dan een keer op volle scherpte */
    function scherp(){ if (dood || raf) return; warm = 1; var t = performance.now(), px = new Uint8Array(4); teken(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); scherpMs = performance.now() - t; warm = null; }
    function tempo(ms){ if (vast) return; duren.push(ms); if (duren.length < 8) return; var md = duren.sort(function(a, b){ return a - b; })[4]; duren = []; if (md > 42 && kw < KW.length - 1){ if (tempo.was && md > tempo.was * 0.92){ kw = Math.max(0, kw - 1); vast = true; return; } tempo.was = md; kw++; } else tempo.was = 0; }
    function stap(dt){
      var bezig = false; tijd += dt;
      if (film && !film.stil){ film.t += dt; bezig = true; if (film.t >= film.duur){ var f = film.klaar, fo = film; film = null; var e = fo.f(1, fo.duur, laatste ? laatste.W / laatste.H : 1.6); if (fo.blijf) film = { f: fo.f, t: fo.duur, duur: fo.duur, stil: 1 }; if (f) f(); if (film && film.stil) bezig = false; } }
      if (autoT > 0){ autoT -= dt; w.a += dt * (o.draaiSnel || 0.13) * Math.min(1, autoT / 2); bezig = true; }
      if (Math.abs(duw) > 0.02 && !lijst().length){ w.a += duw * dt; duw *= Math.exp(-dt * 3.2); bezig = true; } klemCam();
      var g = stil ? 1 : 1 - Math.exp(-dt * (w.traag || 11)); ['a', 'h', 'z', 'af'].forEach(function(k){ if (Math.abs(w[k] - cam[k]) > (k === 'af' ? 0.01 : 0.0006)){ cam[k] += (w[k] - cam[k]) * g; bezig = true; } else cam[k] = w[k]; });
      for (var i = 0; i < 3; i++) if (Math.abs(w.d[i] - cam.d[i]) > 0.004){ cam.d[i] += (w.d[i] - cam.d[i]) * g; bezig = true; } else cam.d[i] = w.d[i];
      if (staat.na !== staat.wNa){ var r = stil ? 1 : dt / 1.1; staat.na = Math.abs(staat.wNa - staat.na) <= r ? staat.wNa : staat.na + (staat.wNa > staat.na ? r : -r); bezig = true; }
      if (conf){ conf.t += dt; bezig = true; if (conf.t > conf.duur) confWeg(); }
      if (groeit){ groeit.t += dt / 0.7; var q = klem(groeit.t, 0, 1); groeit.f = 1 + (q < 1 ? -Math.pow(1 - q, 3) * Math.cos(q * 7) : 0); bezig = true; if (q >= 1) groeit = null; }
      anims.slice().forEach(function(a){ if (a.wacht > 0){ a.wacht -= dt; bezig = true; return; } a.t += dt; var f = klem(a.t / a.duur, 0, 1); a.f(stil ? 1 : f, a.t); bezig = true; if (f >= 1 || stil){ lijstWeg(anims, a); if (a.klaar) a.klaar(); } });
      if (bezig) wapper = Math.max(wapper, 1.5); if (staat.juich) bezig = true;
      if (!stil && !software && kw < 3 && wapper > 0 && beelden.some(function(q){ return q.zicht && q.golf && q.golf[2]; })){ wapper -= dt; golfT += dt * Math.min(1, wapper / 1.5); bezig = true; }
      if (o.tik && o.tik(dt, tijd, api)) bezig = true; return bezig;
    }
    function klemCam(){ w.z = klem(w.z, C0.zMin, C0.zMax); w.h = klem(w.h, C0.hMin, C0.hMax); if (C0.aMin != null) w.a = klem(w.a, C0.aMin, C0.aMax); }

    /* ---------- bedienen ---------- */
    var heet = null, vingers = {}, knijp = 0, snelT = 0, sleep = 0, neer = null;
    function lijst(){ return Object.keys(vingers).map(function(k){ return vingers[k]; }); }
    function raakt(){ autoT = 0; wapper = o.wapper == null ? 6 : o.wapper; if (o.raak){ o.raak(); } }
    function doe(wat){ raakt(); duw = 0; w.traag = 0; if (wat === 'links') w.a -= 0.3; if (wat === 'rechts') w.a += 0.3; if (wat === 'in') w.z *= 0.84; if (wat === 'uit') w.z /= 0.84; if (wat === 'op') w.h += 0.12; if (wat === 'neer') w.h -= 0.12; if (wat === 'begin'){ var a = Math.round((cam.a - C0.a) / (2 * PI)) * 2 * PI; Object.assign(w, { a: C0.a + a, h: C0.h, z: C0.z, af: C0.af, d: C0.doel.slice() }); } klemCam(); vraag(); }
    var L = [];
    function hoor(t, e, f, op){ t.addEventListener(e, f, op); L.push([t, e, f, op]); }
    function straal(x, y){ if (!laatste) return null; var c = laatste.c, sx = x * laatste.W / laatste.b, sy = y * laatste.H / laatste.h; return { o: c.oog, d: eenh([0, 1, 2].map(function(i){ return c.f[i] * c.fl + c.r[i] * (sx - c.px) - c.u[i] * (sy - c.py); })) }; }
    /* welk doel ligt er onder (x, y) in css-punten? doos: [min, max], bol: [x, y, z, r] of een functie die dat geeft */
    function kies(x, y){
      var s = straal(x, y), best = null, ver = 1e9; if (!s) return null;
      doelen.forEach(function(q){ if (q.uit) return; var t = null, i;
        if (q.bol){ var b = typeof q.bol === 'function' ? q.bol() : q.bol, v = min(b, s.o), l = punt(v, s.d), a = punt(v, v) - l * l; if (l > 0 && a < b[3] * b[3]) t = l - Math.sqrt(b[3] * b[3] - a); }
        if (q.doos){ var t0 = 0, t1 = 1e9; for (i = 0; i < 3; i++){ var a0 = (q.doos[0][i] - s.o[i]) / s.d[i], a1 = (q.doos[1][i] - s.o[i]) / s.d[i]; t0 = Math.max(t0, Math.min(a0, a1)); t1 = Math.min(t1, Math.max(a0, a1)); } if (t0 < t1) t = t0; }
        if (t != null && t < ver){ ver = t; best = q; } }); return best;
    }
    function wijs(q){ if (q === heet) return; if (heet && heet.opHeet) heet.opHeet(false); heet = q; if (q && q.opHeet) q.opHeet(true); cv.style.cursor = q ? 'pointer' : ''; doelen.forEach(function(x){ if (x.el) x.el.classList.toggle('heet', x === q); }); vraag(); }
    if (!prent){
      if (o.beweeg !== false){
        hoor(cv, 'keydown', function(e){ var k = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'op', ArrowDown: 'neer', '+': 'in', '=': 'in', '-': 'uit', Home: 'begin' }[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); doe(k); });
        hoor(cv, 'wheel', function(e){ if (o.scroll) return; e.preventDefault(); raakt(); w.z *= Math.exp(klem(e.deltaY, -120, 120) * 0.0016); klemCam(); vraag(); }, { passive: false });
      }
      cv.style.touchAction = o.beweeg === false ? 'auto' : o.scroll ? 'pan-y' : 'none';
      hoor(cv, 'pointerdown', function(e){ vingers[e.pointerId] = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x){} raakt(); duw = 0; knijp = 0; sleep = 0; snelT = e.timeStamp; w.traag = 0; neer = lijst().length === 1 ? { x: e.offsetX, y: e.offsetY, t: e.timeStamp } : null; if (o.sleepBegin) o.sleepBegin(neer && kies(neer.x, neer.y)); });
      hoor(cv, 'pointermove', function(e){
        var v = vingers[e.pointerId]; if (!v){ if (e.pointerType === 'mouse') wijs(kies(e.offsetX, e.offsetY)); return; } var dx = e.clientX - v.x, dy = e.clientY - v.y; v.x = e.clientX; v.y = e.clientY; sleep += Math.abs(dx) + Math.abs(dy); var l = lijst(); if (sleep < 7 && l.length < 2) return;
        if (o.sleep && l.length === 1 && o.sleep(dx, dy, e) === true){ vraag(); return; } if (o.beweeg === false) return;
        if (l.length === 2){ var a = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y); if (knijp) w.z *= knijp / Math.max(20, a); knijp = a; w.a -= dx * 0.002; neer = null; }
        else { var g = o.gevoel || 1; w.a -= dx * 0.0062 * g; w.h += dy * 0.0045 * g; var dt = Math.max(4, e.timeStamp - snelT); duw = duw * 0.6 - dx * 0.0062 * g / dt * 1000 * 0.4; snelT = e.timeStamp; } klemCam(); vraag();
      });
      var los = function(e){ if (!vingers[e.pointerId]) return; delete vingers[e.pointerId]; knijp = 0; if (stil || e.timeStamp - snelT > 80) duw = 0; duw = klem(duw, -1.8, 1.8); if (e.type === 'pointerup' && neer && sleep < 8 && e.timeStamp - neer.t < 600){ var q = kies(neer.x, neer.y); if (q && q.doe) q.doe(q); else if (!q && o.naast) o.naast(); } if (o.sleepEind) o.sleepEind(); neer = null; vraag(); };
      hoor(cv, 'pointerup', los); hoor(cv, 'pointercancel', los); hoor(cv, 'pointerleave', function(e){ if (e.pointerType === 'mouse') wijs(null); });
      hoor(cv, 'webglcontextlost', function(e){ e.preventDefault(); if (!dood) naarPlat(); }); hoor(window, 'resize', vraag);
      var ro = window.ResizeObserver ? new ResizeObserver(vraag) : null; if (ro) ro.observe(cv);
    }
    /* een doel om op te tikken: { id, naam, doos of bol, doe, anker: [x, y, z], vak: [x, z, halve breedte, halve diepte] die oplicht } */
    var laag = null;
    function doel(q){ doelen.push(q); q.weg = function(){ lijstWeg(doelen, q); if (q.el) q.el.remove(); if (heet === q) heet = null; }; if (laag) knop(q); return q; }
    function knop(q){ var b = document.createElement('button'); b.type = 'button'; b.className = 'tn-doel'; b.innerHTML = q.html || ''; if (!q.html) b.textContent = q.naam || ''; b.addEventListener('click', function(){ if (q.doe) q.doe(q); }); b.addEventListener('focus', function(){ raakt(); wijs(q); }); b.addEventListener('blur', function(){ wijs(null); }); b.addEventListener('pointerenter', function(){ wijs(q); }); b.addEventListener('pointerleave', function(){ wijs(null); }); q.el = b; laag.appendChild(b); }
    /* van elk doel een echte knop boven zijn plek; zo werkt het ook met Tab en een schermlezer */
    function knoppen(){ if (laag || prent) return laag; laag = document.createElement('div'); laag.className = 'tn-laag'; el.appendChild(laag); doelen.forEach(knop); vraag(); return laag; }
    function schermplek(p){ if (!laatste) return null; var c = laatste.c, q = min(p, c.oog), z = punt(q, c.f), s = laatste.b / laatste.W; return { x: (c.px + punt(q, c.r) * c.fl / z) * s, y: (c.py - punt(q, c.u) * c.fl / z) * s, z: z, voor: z > 0 }; }
    function labels(){ if (!laag || !laatste) return; doelen.forEach(function(q){ if (!q.el || !q.anker) return; var s = schermplek(q.anker); if (!s) return; var hb = (q.el.offsetWidth || 90) / 2 + 8, naast = !s.voor || s.x < -40 || s.x > laatste.b + 40 || s.y < -40 || s.y > laatste.h + 60; q.el.style.transform = 'translate(' + klem(s.x, hb, laatste.b - hb).toFixed(1) + 'px,' + klem(s.y, 52, laatste.h - 6).toFixed(1) + 'px) translate(-50%,-100%)'; q.el.classList.toggle('achter', naast); }); }

    /* ---------- opruimen ---------- */
    function weg(){
      if (dood) return; dood = true; beurt++; cancelAnimationFrame(raf); clearTimeout(scherpT); L.forEach(function(q){ q[0].removeEventListener(q[1], q[2], q[3]); }); if (ro) ro.disconnect(); if (laag) laag.remove(); cv.remove();
      try { gl.getExtension('WEBGL_lose_context').loseContext(); } catch (e){} cv.width = cv.height = 1; modellen = []; beelden = []; schijven = []; doelen = []; anims = []; atlas = atT = B = X = T = null;
    }
    /* valt de videokaart weg, dan komt het platte beeld. Wie dan nog iets aan T vraagt, krijgt een los ding dat niets doet */
    function naarPlat(){ if (dood) return; weg(); if (prent) return; api.plat = true; api.reden = 'fout'; ['teken', 'vraag', 'juich', 'avond', 'naar', 'film', 'filmWeg', 'doe', 'stap', 'wijs', 'knoppen', 'naTeken'].forEach(function(k){ api[k] = function(){}; }); api.confetti = function(){ return 0; }; ['model', 'beeld', 'schijf', 'schaduw', 'doel', 'anim'].forEach(function(k){ api[k] = function(){ return { pos: [0, 0, 0], verf: function(){}, weg: function(){} }; }; }); var np = api.naPlat = plat(el, o, 'fout'); api.weg = function(){ np.weg(); }; }

    var api = {
      cv: cv, K: K, klaar: klaar, vraag: vraag, teken: teken, weg: weg, leeft: function(){ return !dood; }, stil: stil, software: software, staat: staat, info: function(){ return info; },
      model: model, beeld: beeld, schijf: schijf, schaduw: schaduw, svgDoek: svgDoek, confetti: confetti, doek: doek,
      doel: doel, doelen: doelen, knoppen: knoppen, wijs: wijs, kies: kies, schermplek: schermplek, doe: doe, naTeken: function(f){ naTeken.push(f); },
      avond: function(aan, meteen){ staat.wNa = aan ? 1 : 0; if (meteen) staat.na = staat.wNa; vraag(); }, juich: function(f){ staat.juich = stil ? 0 : f; vraag(); },
      /* camera ergens heen: { a, h, z, af, doel }; traag: 11 is vlot, 3 is een rustige vlucht. De kortste kant om */
      naar: function(q, traag){ autoT = 0; duw = 0; w.traag = traag || 4; if (q.a != null) w.a = q.a + Math.round((cam.a - q.a) / (2 * PI)) * 2 * PI; ['h', 'z', 'af'].forEach(function(k){ if (q[k] != null) w[k] = q[k]; }); if (q.doel) w.d = q.doel.slice(); vraag(); }, cam: function(){ return cam; }, grenzen: C0,
      /* een vaste camerabeweging: f(0 tot 1, seconden, beeldverhouding) geeft { oog, doel, fov, breed, py }. blijf: daarna op het laatste beeld */
      film: function(duur, f, klaarF2, blijf){ film = { duur: duur, f: f, t: 0, klaar: klaarF2, blijf: blijf }; if (stil) film.t = duur; vraag(); }, filmWeg: function(){ film = null; vraag(); },
      anim: function(duur, f, klaarF2, wacht){ var a = { duur: duur, f: f, t: 0, klaar: klaarF2, wacht: wacht || 0 }; anims.push(a); vraag(); return a; },
      /* o aanpassen (bijvoorbeeld een ander niveau) en opnieuw bouwen op dezelfde videokaartverbinding. vak: dit stuk groeit uit de grond */
      zet: function(nieuw, vak){ Object.assign(o, nieuw); return bouwen(false).then(function(goed){ if (goed && vak && !stil) groeit = { vak: vak, t: 0, f: 0.02 }; vraag(); return goed; }); },
      wachtBeeld: function(){ return new Promise(function(k){ (function kijkOf(){ if (!open || dood) return setTimeout(k, 0); setTimeout(kijkOf, 20); })(); }); },
      /* de tijd per beeld in ms, met de videokaart erbij */
      meet: function(n){ var px = new Uint8Array(4), t, i; teken(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t = performance.now(); n = n || 10; for (i = 0; i < n; i++){ teken(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { ms: +((performance.now() - t) / n).toFixed(1), kwaliteit: KW[kw], W: cv.width, H: cv.height, software: software }; },
      kwaliteit: function(i){ if (i != null){ kw = i; vast = true; vraag(); } return KW[kw]; }, stap: function(dt){ stap(dt); teken(); }
    };
    bouwen(true).then(function(goed){ if (goed) api.wachtBeeld().then(function(){ vraag(); klaarF(true); }); else klaarF(false); });
    return api;
  }

  /* zonder 3D: o.plat(el, reden) tekent zelf iets. Met minder beweging maken we een stilstaande prent van hetzelfde beeld */
  function plat(el, o, reden){
    var vak = document.createElement('div'), api = { plat: true, reden: reden, vak: vak, klaar: Promise.resolve(true), leeft: function(){ return !!vak; }, weg: function(){ if (vak) vak.remove(); vak = null; } }; vak.className = 'tn-plat'; if (!el) return api; el.appendChild(vak);
    if (o.plat) o.plat(vak, reden);
    else if (reden === 'rustig') api.klaar = prent(o, Math.max(320, el.clientWidth || 960), Math.max(200, el.clientHeight || 540)).then(function(c){ if (!vak || !c) return false; c.setAttribute('role', 'img'); c.setAttribute('aria-label', o.label || ''); vak.appendChild(c); return true; });
    return api;
  }
  /* een stilstaand beeld van w bij h beeldpunten. o.prentKlaar(T) mag nog iets klaarzetten (T.film met blijf, T.confetti, T.stap) */
  function prent(o, w, h){
    if (!kan()) return Promise.resolve(null); var T = maak(null, Object.assign({}, o, { prentMaat: [w, h], draai: 0 })); if (T.plat) return Promise.resolve(null);
    return T.klaar.then(function(goed){ if (!goed) return null; if (o.prentKlaar) o.prentKlaar(T); return T.wachtBeeld().then(function(){ T.teken(); var c = doek(w, h, function(g){ g.drawImage(T.cv, 0, 0); }); T.weg(); return c; }); });
  }

  /* ---------- de bekers ---------- */
  /* metaal: goud, zilver of brons. Bouw een beker als eigen model met metaal: 1, en zijn voet als tweede model zonder. Hoogte ongeveer 1 meter: schaal met maat */
  function beker(h, soort, metaal){
    var G = K[metaal || 'goud'], i, k;
    function oor(kant, y0, r, hoog, dik){ var p = []; for (i = 0; i <= 16; i++){ var a = -1.95 + i / 16 * 3.35; p.push([kant * (r + Math.cos(a) * hoog * 0.62), y0 + Math.sin(a) * hoog, 0]); } h.slang(p, function(f){ return dik * (0.75 + 0.5 * Math.sin(f * PI)); }, G, 0, 10); }
    if (soort === 'schaal'){ /* de kampioensschaal: rond, staat rechtop, met twaalf knopjes op de rand; het logo komt er als beeld op (rond, straal 0,27 op z = 0,065) */
      var y0 = 0.56, N = 64, pr = [[0, 0.056], [0.29, 0.056], [0.305, 0.075], [0.32, 0.06], [0.36, 0.05], [0.425, 0.066], [0.45, 0.062], [0.465, 0.04], [0.468, 0]];
      [1, -1].forEach(function(kant){ for (k = 0; k < pr.length - 1; k++){ var A = pr[k], B = pr[k + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nr = (A[1] - B[1]) / L, nz = (B[0] - A[0]) / L * kant, q = []; for (i = 0; i <= N; i++){ var a = i / N * 2 * PI, s = Math.sin(a), c = Math.cos(a); [A, B].forEach(function(e){ q.push(h.P([s * e[0], y0 + c * e[0], e[1] * kant], [s * nr, c * nr, nz], G, 0, 1)); }); } for (i = 0; i < N; i++) h.V4(q[i * 2], q[i * 2 + 2], q[i * 2 + 3], q[i * 2 + 1]); } });
      for (i = 0; i < 12; i++){ var w = i / 12 * 2 * PI; h.bol(Math.sin(w) * 0.392, y0 + Math.cos(w) * 0.392, 0.058, 0.02, 0.02, 0.014, G, 0, 0, 12); }
      return;
    }
    if (soort === 'super'){ /* slank en hoog, zonder oren, met een bal bovenop */
      h.draai(0, 0.14, 0, [[0.17, 0], [0.12, 0.04], [0.05, 0.1], [0.045, 0.2], [0.085, 0.235], [0.045, 0.27], [0.07, 0.36], [0.15, 0.5], [0.185, 0.64], [0.2, 0.7], [0.185, 0.71], [0.17, 0.69], [0, 0.6]], G, 0, 36); h.bol(0, 0.86, 0, 0.125, 0.125, 0.125, G, 0, 0, 24); return;
    }
    h.draai(0, 0.14, 0, [[0.2, 0], [0.17, 0.04], [0.08, 0.09], [0.05, 0.16], [0.085, 0.19], [0.05, 0.22], [0.065, 0.27], [0.19, 0.35], [0.27, 0.47], [0.3, 0.6], [0.315, 0.71], [0.335, 0.72], [0.327, 0.74], [0.295, 0.725], [0.25, 0.56], [0, 0.42]], G, 0, 40);
    [1, -1].forEach(function(e){ oor(e, 0.7, 0.27, soort === 'kerst' ? 0.12 : 0.15, 0.021); });
    if (soort === 'kerst'){ /* een deksel met een kerstster */ h.draai(0, 0.855, 0, [[0.3, 0], [0.24, 0.06], [0.1, 0.11], [0.03, 0.14], [0, 0.15]], G, 0, 36); h.bol(0, 1.005, 0, 0.032, 0.032, 0.032, G, 0, 0, 14); h.buis([0, 1.02, 0], [0, 1.085, 0], 0.014, G, 0, 0.014, 10); ster(1.115, 0.115, 0.05); }
    function ster(y, r, r2){ var p = []; for (i = 0; i < 10; i++){ var a = i / 10 * 2 * PI, l = i % 2 ? r2 : r; p.push([Math.sin(a) * l, y + Math.cos(a) * l, 0]); } for (i = 0; i < 10; i++) [1, -1].forEach(function(e){ h.vlak([0, y, e * 0.035], p[i], p[(i + 1) % 10], p[(i + 1) % 10], G, [0, 0, e]); }); }
  }
  /* de voet onder een beker: donkerblauw met een gouden band. Hoogte 0,14; de schaal krijgt een standaard */
  function voet(h, soort){
    if (soort === 'schaal'){ h.blok(0, 0, 0, 0.26, 0.066, 0.13, K.wand, 0.12); h.blok(0, 0.066, 0, 0.268, 0.014, 0.138, K.goud, 0.2); h.blok(0, 0.08, 0.02, 0.17, 0.07, 0.075, K.gevel, 0.15); h.blok(0, 0.08, -0.075, 0.03, 0.3, 0.02, K.gevel, 0.15); return; }
    var r = soort === 'super' ? 0.19 : 0.23; h.draai(0, 0, 0, [[0, 0], [r, 0], [r, 0.09], [r - 0.02, 0.115], [r - 0.02, 0.14], [0, 0.14]], K.inkt, 0, 36);
  }

  /* ---------- gedeeld tekenwerk ---------- */
  /* een gezichtje in het tenue; blij: met een lach. Rond ogen en mond is het patroon weg: op zo'n grote schijf vallen ze anders weg in de strepen */
  function gezicht(naam, kit, blij, maat){
    var C = window.CLUBBAAS, A = window.AVATAR, oud = A.svg; if (!blij) return C.gezichtTenue(naam, maat || 128, kit, 'groot');
    A.svg = function(n, m, s, x){ return oud.call(A, n, m, s, Object.assign({ stemming: 'blij' }, x)); }; try { return C.gezichtTenue(naam, maat || 128, kit, 'groot'); } finally { A.svg = oud; }
  }
  /* het vaste rugnummer uit de server; een club zonder nummers (een oud antwoord) krijgt ze volgens de plek in de basis, wie daar niet staat krijgt '' */
  function nr(club, s){ if (!s) return ''; if (s.nr) return s.nr; if ((club.spelers || []).some(function(q){ return q.nr; })) return ''; var i = s.id ? (club.basis || []).indexOf(s.id) : -1; return i >= 0 && i < 11 ? i + 1 : ''; }
  function elf(club, uit){
    var k = window.CLUBBAAS.tenues(club), sp = {}; (club.spelers || []).forEach(function(s){ sp[s.id] = s; });
    return (club.basis || []).map(function(id){ return sp[id]; }).filter(Boolean).slice(0, 11).map(function(s){ return { id: s.id, naam: s.naam, pos: s.pos, kw: s.kw, nr: nr(club, s), kit: s.pos === 'KEE' ? k.keeper : uit ? k.uit : k.thuis }; });
  }
  /* een svg als vierkant plaatje van m punten (Promise), en het logo van de club: een keer per club */
  var logos = {};
  function plaatje(svg, m){ return new Promise(function(goed){ var i = new Image(), b = /xmlns=/.test(svg) ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); i.onload = function(){ var c = doek(m, m), f = m / Math.max(i.width, i.height); c.getContext('2d').drawImage(i, (m - i.width * f) / 2, (m - i.height * f) / 2, i.width * f, i.height * f); goed(c); }; i.onerror = function(){ goed(null); }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b); }); }
  function logo(club){ var svg = window.CLUBBAAS.clubLogo(club, 320); if (logos.svg !== svg){ logos.svg = svg; logos.p = plaatje(svg, 384); } return logos.p; }
  function fonts(){ var f = document.fonts; return f && f.load ? Promise.race([Promise.all([f.load('700 60px Poppins'), f.load('600 60px Poppins'), f.load('600 60px Caveat')]), new Promise(function(k){ setTimeout(k, 1500); })]).catch(function(){}) : Promise.resolve(); }
  /* een tenue (120 bij 130) in een vierkant doek: de lege randen eraf, zodat hij het hele vlak vult */
  function knip(c){ return doek(1024, 1024, function(g){ var b = c.height * 120 / 130; g.drawImage(c, (c.width - b) / 2, 0, b, c.height, 0, 0, 1024, 1024); }); }
  return { gezicht: gezicht, nr: nr, elf: elf, plaatje: plaatje, logo: logo, fonts: fonts, knip: knip, kan: kan, software: software, rustig: rustig, maak: maak, prent: prent, beker: beker, voet: voet, K: K, BOOM: BOOM, hex: hex, lerp: lerp, klem: klem, zacht: zacht, v3: v3, reeks: reeks, doek: doek };
})();
