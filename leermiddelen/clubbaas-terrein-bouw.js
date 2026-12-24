/* CBW_BOUW: alles wat er op het clubterrein staat (gebouwen, velden, paden, bomen, mensen). Hoort bij clubbaas-terrein.js en laadt ervoor.
   Alles onder de weg ligt vast ten opzichte van die weg (v = 0 is het midden van de weg). Zo past het terrein bij elk stadion. */
window.CBW_BOUW = (function(){
  'use strict';
  var PI = Math.PI, C = window.CLUBBAAS, R = C.REGELS, K = TONEEL.K, LX = 52.5, LZ = 34, klem = TONEEL.klem;
  /* zelfde maten als clubbaas-3d.js: de weg schuift op met het stadion */
  function wegZ(n){ return [0, 80, 80, 96, 104, 110, 114, 121][n]; }
  function niveaus(c){ return { stadion: klem(c.stadion || 1, 1, 7), complex: klem(c.complex || 1, 1, 6), medisch: klem(c.medisch || 1, 1, 4), academie: klem(c.academie || 1, 1, 4) }; }
  function bouwt(c, nu){ var u = {}; (c.jobs || []).forEach(function(j){ if ((j.wat === 'stadion' || j.wat === 'complex') && !(j.eind <= nu)) u[j.wat] = j; }); return u; }
  var VELD = [[-42, -14], [-74, -46], [-106, -78]], V0 = 38, V1 = 76, KRUIS = 32;

  /* ---------- het decor. Alles hieronder in (x, v): v telt vanaf het midden van de weg naar voren ---------- */
  function decor(h, info, c, nu){
    var n = niveaus(c), b = bouwt(c, nu), W = info.WEG, A = c.k1, B = c.k2, cx = n.complex, vrij = [], PAD = '#FFF3E2';
    function kant(x, z, hoek, f, y){ h.op3(x, z, hoek, f, y); }
    /* een strook bestrating als dun vlak, in stukken omdat de mist per hoekpunt gaat */
    function strook(x0, z0, x1, z1, k, y, st){ var nx = Math.ceil((x1 - x0) / 14), nz = Math.ceil((z1 - z0) / 14), i, j; y = y || 0.034; for (i = 0; i < nx; i++) for (j = 0; j < nz; j++){ var a = x0 + (x1 - x0) * i / nx, d = x0 + (x1 - x0) * (i + 1) / nx, e = z0 + (z1 - z0) * j / nz, g = z0 + (z1 - z0) * (j + 1) / nz; h.vlak([a, y, e], [d, y, e], [d, y, g], [a, y, g], k, [0, 1, 0], st || 0, 1); } }
    /* een pad met een stoeprand: de rand ligt lager en steekt eronder uit, zo sluiten alle paden vanzelf aan */
    function pad(x0, z0, x1, z1){ strook(x0 - 0.35, z0 - 0.35, x1 + 0.35, z1 + 0.35, '#C9BFD2', 0.016); strook(x0, z0, x1, z1, PAD, 0.034, 0.22); }
    function schijfje(x, z, r, k, y, st){ var i, m = 48; for (i = 0; i < m; i++){ var a = i / m * 2 * PI, d = (i + 1) / m * 2 * PI; h.vlak([x, y, z], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(d) * r, y, z + Math.sin(d) * r], [x, y, z], k, [0, 1, 0], st || 0, 1); } }
    function haag(x0, z0, x1, z1){ var L = Math.hypot(x1 - x0, z1 - z0); kant((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), function(){ h.pers([[-0.7, 0], [0.7, 0], [0.68, 1.15], [0.42, 1.5], [-0.42, 1.5], [-0.68, 1.15]], -L / 2, L / 2, '#8FACF0', 0.12); }); }
    function struik(x, z, m, k){ h.bol(x, m * 0.42, z, m, m * 0.62, m * 0.9, TONEEL.BOOM[k % 6], 0.05, 0.2, 9); var w = h.waar([x, 0, z]); h.bomen.push([w[0], w[2], m * 1.1]); }
    function bank(x, z, a){ kant(x, z, a, function(){ [-0.8, 0.8].forEach(function(t){ h.blok(t, 0, 0, 0.07, 0.45, 0.25, K.inkt); }); h.blok(0, 0.45, 0, 1.1, 0.09, 0.3, K.oker); h.blok(0, 0.72, -0.3, 1.1, 0.34, 0.04, K.oker); }); }
    function vlag(x, z, H, k, k2){ h.buis([x, 0, z], [x, H, z], 0.09, K.room, 0, 0.06, 6, true); [[0.15, 1.05, k], [1.05, 1.65, k2 || k]].forEach(function(q){ [1, -1].forEach(function(e){ h.vlak([x + 0.07, H - q[0], z], [x + 2.6, H - q[0] - 0.2, z + 0.35], [x + 2.6, H - q[1] - 0.2, z + 0.35], [x + 0.07, H - q[1], z], q[2], [0, 0, e], 0.2, 1); }); }); }
    /* auto's en busjes staan in de lengte langs x */
    function auto(x, z, a, k, bus){
      var w = h.waar([x, 0, z]); h.bomen.push([w[0], w[2], bus ? 2.6 : 2]); kant(x, z, a, function(){
        if (bus === 2){ h.pers([[-5.8, 0.4], [5.7, 0.4], [5.9, 0.9], [5.7, 2.9], [5.4, 3.15], [-5.7, 3.15], [-5.9, 2.9]], -1.25, 1.25, k, -0.35); [-1, 1].forEach(function(t){ for (var i = 0; i < 7; i++) h.vlak([-5.3 + i * 1.45, 1.55, t * 1.29], [-4 + i * 1.45, 1.55, t * 1.29], [-4 + i * 1.45, 2.7, t * 1.29], [-5.3 + i * 1.45, 2.7, t * 1.29], '#26336E', [0, 0, t], -0.9, 1); [-3.8, 3.8].forEach(function(a2){ h.buis([a2, 0.48, t * 0.9], [a2, 0.48, t * 1.3], 0.48, '#1B2347', 0, 0.48, 12, true); }); }); h.vlak([5.85, 1.4, -1.1], [5.85, 1.4, 1.1], [5.76, 2.8, 1.1], [5.76, 2.8, -1.1], '#26336E', [1, 0, 0], -0.9, 1); return; }
        if (bus){ h.pers([[-2.9, 0.4], [2.9, 0.4], [3, 1.2], [2.2, 2.3], [-2.9, 2.35]], -1.05, 1.05, k, -0.3); [-1, 1].forEach(function(t){ h.vlak([-2.4, 1.35, t * 1.08], [1.9, 1.35, t * 1.08], [1.7, 2.05, t * 1.08], [-2.4, 2.05, t * 1.08], '#26336E', [0, 0, t], -0.8, 1); }); h.vlak([2.96, 1.35, -0.9], [2.96, 1.35, 0.9], [2.3, 2.2, 0.9], [2.3, 2.2, -0.9], '#26336E', [1, 0.6, 0], -0.8, 1); if (bus === 3){ [-1, 1].forEach(function(t){ h.blok(-0.1, 0.72, t * 1.06, 2.75, 0.34, 0.03, K.blauw); kant(-1.5, t * 1.1, t > 0 ? 0 : PI, function(){ [[0.17, 0.52], [0.52, 0.17]].forEach(function(q, j){ h.blok(0, 1.7 - q[1], 0, q[0], 2 * q[1], 0.03 + j * 0.012, K.blauw, 0.2); }); }); }); h.blok(-1.3, 2.33, 0, 1.15, 0.05, 0.95, K.blauw); [[0.2, 0.68], [0.68, 0.2]].forEach(function(q, j){ h.blok(-1.3, 2.38, 0, q[0], 0.03 + j * 0.012, q[1], K.room, 0.2); }); h.blok(1.35, 2.3, 0, 0.16, 0.24, 0.75, '#5E8BF5', 0.5); } }
        else { h.pers([[-2.05, 0.32], [2, 0.32], [2.12, 0.62], [1.95, 0.86], [0.95, 1], [-1.95, 1.02], [-2.14, 0.74]], -0.88, 0.88, k, -0.35); h.pers([[-1.75, 1], [0.98, 1], [0.3, 1.46], [-1.3, 1.48]], -0.76, 0.76, '#26336E', -0.8); h.blok(-0.5, 1.46, 0, 0.8, 0.07, 0.7, k, -0.35); }
        var l = bus ? 1.9 : 1.28, wr = bus ? 1.1 : 0.92, e = bus ? 3 : 2.02; [-l, l].forEach(function(q){ [-1, 1].forEach(function(t){ h.buis([q, 0.36, t * (wr - 0.3)], [q, 0.36, t * wr], 0.36, '#1B2347', 0, 0.36, 10, true); }); }); [-0.6, 0.6].forEach(function(t){ h.blok(e, 0.62, t, 0.06, 0.14, 0.2, K.warm, 0.8); h.blok(-e - 0.05, 0.7, t, 0.05, 0.14, 0.2, K.koraal, 0.4); });
      });
    }
    /* een gebouw van rechte blokken met ramen rondom. o: ramen: [voor, rechts, achter, links] aantallen, deur: x, dak, plat */
    function huis(x, z, bx, bz, y, hg, o){
      o = o || {}; var r = o.ramen || [0, 0, 0, 0], rb = o.rb || 2, rh = o.rh || 1.9, ry = o.ry || 1.1;
      kant(x, z, 0, function(){
        h.blok(0, 0, 0, bx, hg, bz, o.muur || K.room, 0.2); if (!y) h.blok(0, 0, 0, bx + 0.14, 0.45, bz + 0.14, K.plint);
        if (o.band) h.blok(0, hg - 0.95, 0, bx + 0.1, 0.5, bz + 0.1, A);
        [[0, bz, bx], [PI / 2, bx, bz], [PI, bz, bx], [-PI / 2, bx, bz]].forEach(function(s, i){ kant(0, 0, s[0], function(){ var m = r[i], st = 2 * s[2] / m, j; for (j = 0; j < m; j++){ var rx = -s[2] + (j + 0.5) * st; if (i === 0 && o.deur != null && Math.abs(rx - o.deur) < rb / 2 + (o.db || 2.4) / 2 + 0.3) continue; if (i === 0 && o.vrij && o.vrij(rx)) continue; h.raam(rx, ry, s[1], Math.min(rb, st - 0.7), rh, (j * 7 + i * 3 + Math.round(hg)) % 4 !== 1, 2); } }); });
        if (o.deur != null) deur(o.deur, bz, o.db || 2.4, o.luifel !== false);
        if (!o.zonderDak){ var ov = o.over == null ? 0.45 : o.over; h.blok(0, hg, 0, bx + ov, 0.5, bz + ov, o.dak || A); h.blok(0, hg + 0.5, 0, bx + ov - 0.5, 0.08, bz + ov - 0.5, K.dak); }
      }, y || 0);
    }
    function deur(x, z, br, luifel){ h.blok(x, 0, z + 0.7, br / 2 + 0.5, 0.14, 0.75, K.rand); h.raam(x, 0.14, z, br, 2.5, true, 2, K.inkt); if (luifel){ h.blok(x, 3.05, z + 0.85, br / 2 + 0.7, 0.22, 0.95, A); [-1, 1].forEach(function(t){ h.buis([x + t * (br / 2 + 0.45), 0.1, z + 1.55], [x + t * (br / 2 + 0.45), 3.1, z + 1.55], 0.09, K.inkt, 0, 0.09, 6); }); } h.licht(x, 2.7, z + 1.5, 5); }
    /* glazen gevel met stijlen: rust op een muur die naar +z kijkt */
    function glasgevel(x, y, z, bx, hg, st, k){ h.blok(x, y, z + 0.06, bx, hg, 0.06, k || K.room); var m = Math.max(1, Math.round(2 * bx / st)), l = (2 * bx - 0.24) / m, i, rij = Math.max(1, Math.round(hg / 3)), rl = (hg - 0.24) / rij, j; for (i = 0; i < m; i++) for (j = 0; j < rij; j++) h.vlak([x - bx + 0.12 + i * l + 0.07, y + 0.12 + j * rl + 0.07, z + 0.17], [x - bx + 0.12 + (i + 1) * l - 0.07, y + 0.12 + j * rl + 0.07, z + 0.17], [x - bx + 0.12 + (i + 1) * l - 0.07, y + 0.12 + (j + 1) * rl - 0.07, z + 0.17], [x - bx + 0.12 + i * l + 0.07, y + 0.12 + (j + 1) * rl - 0.07, z + 0.17], K.glas, [0, 0, 1], (i * 5 + j * 3) % 7 === 2 ? -0.38 : -0.46, 1); }
    /* puntdak: nok langs x */
    function puntdak(x, y, z, bx, bz, hg, k){ kant(x, z, PI / 2, function(){ [-1, 1].forEach(function(t){ var d = 0.28, l = Math.hypot(bz + 0.6, hg), nx = hg / l * d, ny = (bz + 0.6) / l * d; h.pers([[0, hg], [t * (bz + 0.6), -0.6 * hg / bz], [t * (bz + 0.6) + t * nx, -0.6 * hg / bz + ny], [0, hg + d * l / (bz + 0.6)]], -bx - 0.6, bx + 0.6, k); }); h.pers([[-bz, 0], [bz, 0], [0, hg * bz / (bz + 0.6) + 0.25]], -bx, bx, K.room); }, y); }
    /* een hek op een balkon of dak: y is de hoogte van de vloer */
    function hekOp(y, x0, z0, x1, z1, H, st){ h.op3(0, 0, 0, function(){ h.hek(x0, z0, x1, z1, H, K.room, st); }, y); }
    function lichtmast(x, z, H, naar){ h.buis([x, 0, z], [x, H, z], 0.17, K.staal, 0, 0.12, 8); h.blok(x, 0, z, 0.35, 0.3, 0.35, K.beton); kant(x, z, naar, function(){ h.blok(0, H - 0.1, 0.1, 1.15, 0.9, 0.14, K.inkt); [-0.72, 0, 0.72].forEach(function(e){ h.blok(e, H + 0.05, 0.27, 0.29, 0.6, 0.05, '#FFF6E4', 0.95); }); h.licht(0, H + 0.35, 0.5, 0, '#DCE6FF', 1); }); }
    /* een trainingsveld met banen, lijnen en twee doelen op de korte kanten (z) */
    function veld(x0, z0, x1, z1, banen, licht, dwars){
      var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, i, L = '#EAF0FF', y = 0.09, d = 0.16, dz = (z1 - z0) / banen;
      strook(x0 - 1.6, z0 - 1.6, x1 + 1.6, z1 + 1.6, '#4C78E6', 0.03); for (i = 0; i < banen; i++) strook(x0, z0 + i * dz, x1, z0 + (i + 1) * dz, i % 2 ? '#2A5BDC' : K.veld, 0.06, licht);
      function lijn(a, b, e, f){ strook(a, b, e, f, L, y, licht); }
      lijn(x0, z0, x1, z0 + d); lijn(x0, z1 - d, x1, z1); lijn(x0, z0 + d, x0 + d, z1 - d); lijn(x1 - d, z0 + d, x1, z1 - d);
      function boog(cx2, cz, r, a0, a1, m){ for (var j = 0; j < m; j++){ var a = a0 + (a1 - a0) * j / m, e = a0 + (a1 - a0) * (j + 1) / m; h.vlak([cx2 + Math.cos(a) * r, y, cz + Math.sin(a) * r], [cx2 + Math.cos(e) * r, y, cz + Math.sin(e) * r], [cx2 + Math.cos(e) * (r - d), y, cz + Math.sin(e) * (r - d)], [cx2 + Math.cos(a) * (r - d), y, cz + Math.sin(a) * (r - d)], L, [0, 1, 0], 0, 1); } }
      if (dwars){ lijn(mx - d / 2, z0 + d, mx + d / 2, z1 - d); boog(mx, mz, 2.6, 0, 2 * PI, 24); [[x0, 1], [x1, -1]].forEach(function(q){ var g = q[0] + q[1] * 4.2; strook(Math.min(g, g + d), mz - 4, Math.max(g, g + d), mz + 4, L, y); [-4, 4 - d].forEach(function(e){ strook(Math.min(q[0] + q[1] * d, g), mz + e, Math.max(q[0] + q[1] * d, g), mz + e + d, L, y); }); doel(q[0], mz, q[1] > 0 ? -PI / 2 : PI / 2, 1.7, 1.7); }); }
      else { lijn(x0 + d, mz - d / 2, x1 - d, mz + d / 2); boog(mx, mz, 4, 0, 2 * PI, 32); [[z0, 1], [z1, -1]].forEach(function(q){ var g = q[0] + q[1] * 7; strook(mx - 6.5, Math.min(g, g + d), mx + 6.5, Math.max(g, g + d), L, y); [-6.5, 6.5 - d].forEach(function(e){ strook(mx + e, Math.min(q[0] + q[1] * d, g), mx + e + d, Math.max(q[0] + q[1] * d, g), L, y); }); doel(mx, q[0], q[1] > 0 ? PI : 0, 2.6, 2.2); }); }
    }
    /* een doel: de lijn ligt op (x, z), het net hangt naar achteren (+z in de gedraaide richting) */
    function doel(x, z, a, br, hg){ kant(x, z, a, function(){ var w = K.room, i; [-br, br].forEach(function(e){ h.buis([e, 0, 0], [e, hg, 0], 0.11, w, 0.1, 0.11, 8); h.buis([e, hg, 0], [e, 0.05, 1.3], 0.05, K.staal, 0, 0.05, 5); h.buis([e, 0.05, 0], [e, 0.05, 1.3], 0.05, K.staal, 0, 0.05, 5); }); h.buis([-br - 0.1, hg, 0], [br + 0.1, hg, 0], 0.11, w, 0.1, 0.11, 8, true); h.buis([-br, 0.05, 1.3], [br, 0.05, 1.3], 0.05, K.staal, 0, 0.05, 5); for (i = 1; i < 7; i++){ var q = -br + 2 * br * i / 7; h.buis([q, hg, 0], [q, 0.05, 1.3], 0.022, '#E4EBFF', 0, 0.022, 3); } for (i = 1; i < 4; i++){ var f = i / 4; h.buis([-br, hg * (1 - f) + 0.05 * f, 1.3 * f], [br, hg * (1 - f) + 0.05 * f, 1.3 * f], 0.022, '#E4EBFF', 0, 0.022, 3); } }); }
    function pion(x, z){ h.blok(x, 0.06, z, 0.26, 0.05, 0.26, K.oker); h.buis([x, 0.1, z], [x, 0.72, z], 0.19, K.oker, 0.1, 0.04, 10); }
    function bal(x, z){ h.bol(x, 0.42, z, 0.34, 0.34, 0.34, K.room, 0, 0.1, 10); }
    function net(x0, x1, z, H){ var m = Math.round((x1 - x0) / 5), i, y; for (i = 0; i <= m; i++) h.buis([x0 + (x1 - x0) * i / m, 0, z], [x0 + (x1 - x0) * i / m, H, z], 0.09, K.inkt, 0, 0.09, 6, true); for (y = 0.6; y <= H; y += 0.85) h.buis([x0, y, z], [x1, y, z], 0.03, '#DDE6FF', 0, 0.03, 3); m = Math.round((x1 - x0) / 1.2); for (i = 1; i < m; i++) h.buis([x0 + (x1 - x0) * i / m, 0.6, z], [x0 + (x1 - x0) * i / m, H - 0.1, z], 0.022, '#DDE6FF', 0, 0.022, 3); }
    function terras(x, z, m){ for (var i = 0; i < m; i++) kant(x + i * 4.4, z + (i % 2) * 0.9, i, function(){ h.buis([0, 0, 0], [0, 2.5, 0], 0.06, K.inkt, 0, 0.06, 6); h.buis([0, 2.15, 0], [0, 2.85, 0], 1.6, i % 2 ? B : A, 0.1, 0.05, 8); h.buis([0, 2.15, 0], [0, 2.16, 0], 1.6, h.maal(i % 2 ? B : A, 0.6), 0, 0.05, 8); h.buis([0, 0.72, 0], [0, 0.8, 0], 0.62, K.room, 0, 0.62, 12, true); [0, 1, 2, 3].forEach(function(j){ var a = j * PI / 2 + 0.4; h.buis([Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05], [Math.cos(a) * 1.05, 0.46, Math.sin(a) * 1.05], 0.24, K.oker, 0, 0.26, 8, true); }); }); }
    function zonnepaneel(x, y, z, m){ for (var i = 0; i < m; i++) kant(x + i * 2.5, z, 0, function(){ h.pers([[-0, 0], [1.1, 0], [1.1, 0.1], [0, 0.1]], 0, 0.01, K.inkt); h.vlak([-1.05, 0.12, 0.75], [1.05, 0.12, 0.75], [1.05, 0.85, -0.6], [-1.05, 0.85, -0.6], '#2B4BB0', [0, 1, 0.5], -0.6, 1); h.vlak([-1.05, 0.05, 0.75], [1.05, 0.05, 0.75], [1.05, 0.78, -0.62], [-1.05, 0.78, -0.62], K.inkt, [0, -1, -0.5], 0, 0.6); h.blok(0, 0, -0.5, 0.9, 0.7, 0.05, K.staal); }, y); }
    function luchtkast(x, y, z){ kant(x, z, 0, function(){ h.blok(0, 0, 0, 1, 0.95, 0.8, K.beton); h.buis([0, 0.95, 0], [0, 1.1, 0], 0.55, K.staal, 0, 0.55, 12, true); }, y); }
    function kruis(x, y, z, m){ h.blok(x, y - m, z + 0.08, m, 2 * m, 0.08, K.blauw, 0.2); h.blok(x, y - m * 0.62, z + 0.18, m * 0.22, m * 1.24, 0.05, K.room, 0.7); h.blok(x, y - m * 0.22, z + 0.185, m * 0.62, m * 0.44, 0.05, K.room, 0.7); }

    /* ---------- een bouwplaats: steigers, een skelet en een kraan ---------- */
    function steiger(x0, x1, z, H, a, x, y){ /* langs een gevel; z is de voorkant van de gevel */
      var m = Math.max(2, Math.round((x1 - x0) / 2.6)), i, t, vl = Math.max(1, Math.round(H / 2.3)), dh = H / vl, q = [z + 0.45, z + 1.65];
      for (i = 0; i <= m; i++){ var sx = x0 + (x1 - x0) * i / m; q.forEach(function(zz, j){ h.buis([sx, 0, zz], [sx, H + (j ? 1.1 : 0.1), zz], 0.075, K.staal, 0, 0.075, 6, true); }); for (t = 1; t <= vl; t++) h.buis([sx, t * dh - 0.12, q[0]], [sx, t * dh - 0.12, q[1]], 0.05, K.staal, 0, 0.05, 5); }
      for (t = 1; t <= vl; t++){ h.blok((x0 + x1) / 2, t * dh - 0.06, (q[0] + q[1]) / 2, (x1 - x0) / 2 + 0.2, 0.12, 0.62, K.oker); h.blok((x0 + x1) / 2, t * dh + 0.06, q[1] + 0.02, (x1 - x0) / 2, 0.2, 0.04, K.oker); [0.6, 1.05].forEach(function(e){ h.buis([x0, t * dh + e, q[1]], [x1, t * dh + e, q[1]], 0.045, K.staal, 0, 0.045, 5); }); for (i = t % 2; i < m; i += 2){ var s0 = x0 + (x1 - x0) * i / m, s1 = x0 + (x1 - x0) * (i + 1) / m; h.buis([s0, (t - 1) * dh, q[1] + 0.09], [s1, t * dh, q[1] + 0.09], 0.045, K.staal, 0, 0.045, 5); } }
      /* een ladder */
      var lx = x1 - (x1 - x0) / m * 0.5; [-0.22, 0.22].forEach(function(e){ h.buis([lx + e, 0, q[1] + 0.75], [lx + e, dh + 0.7, q[1] + 0.2], 0.04, K.inkt, 0, 0.04, 5); }); for (t = 1; t < 7; t++) h.buis([lx - 0.22, dh * t / 7, q[1] + 0.75 - 0.5 * t / 7], [lx + 0.22, dh * t / 7, q[1] + 0.75 - 0.5 * t / 7], 0.03, K.inkt, 0, 0.03, 4);
    }
    function kraan(x, z, H, arm, a){
      kant(x, z, a, function(){ var y, i, s = 0.75, k = K.oker, HK = [[-s, -s], [s, -s], [s, s], [-s, s]];
        h.blok(0, 0, 0, 2.2, 0.55, 2.2, K.beton); HK.forEach(function(q){ h.buis([q[0], 0.5, q[1]], [q[0], H, q[1]], 0.13, k, 0, 0.13, 6); });
        var m = Math.round(H / 2), dh = (H - 0.5) / m; for (y = 0; y < m; y++) for (i = 0; i < 4; i++){ var p = HK[i], q = HK[(i + 1) % 4], y0 = 0.5 + y * dh; h.buis([p[0], y0, p[1]], [q[0], y0 + dh, q[1]], 0.06, k, 0, 0.06, 5); h.buis([p[0], y0 + dh, p[1]], [q[0], y0 + dh, q[1]], 0.06, k, 0, 0.06, 5); }
        h.buis([0, H, 0], [0, H + 0.6, 0], 1.25, K.inkt, 0, 1.25, 16, true); h.blok(1.25, H + 0.2, 1.15, 0.75, 1.9, 0.75, K.room); h.raam(1.25, H + 0.75, 1.9, 1.2, 1.1, true, 1, K.inkt); kant(1.25, 1.15, PI / 2, function(){ h.raam(0, H + 0.75, 0.75, 1.2, 1.1, true, 1, K.inkt); });
        var t = H + 1, top = H + 5; [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]].forEach(function(q){ h.buis([q[0], H + 0.5, q[1]], [0, top, 0], 0.1, k, 0, 0.08, 6); });
        /* de arm naar +x en de korte arm met het gewicht naar -x */
        [-0.6, 0.6].forEach(function(e){ h.buis([-arm * 0.36, t, e], [arm, t, e], 0.1, k, 0, 0.1, 6, true); }); h.buis([0, t + 1.3, 0], [arm - 1, t + 1.3, 0], 0.1, k, 0, 0.1, 6, true); m = Math.round(arm / 1.9); for (i = 0; i < m; i++){ var a0 = arm * i / m, a1 = Math.min(arm - 1, arm * (i + 0.5) / m), a2 = arm * (i + 1) / m; [-0.6, 0.6].forEach(function(e){ h.buis([a0, t, e], [a1, t + 1.3, 0], 0.05, k, 0, 0.05, 4); h.buis([a1, t + 1.3, 0], [a2, t, e], 0.05, k, 0, 0.05, 4); }); h.buis([a2, t, -0.6], [a2, t, 0.6], 0.05, k, 0, 0.05, 4); }
        h.buis([0, top, 0], [arm * 0.72, t + 1.35, 0], 0.045, K.inkt, 0, 0.045, 4); h.buis([0, top, 0], [-arm * 0.34, t + 0.1, 0], 0.045, K.inkt, 0, 0.045, 4); h.blok(-arm * 0.3, t - 1.7, 0, 0.9, 2.1, 0.75, K.plint);
        /* de kat, de kabel en een bundel balken aan de haak */
        var kx = arm * 0.68, ky = Math.max(5, H * 0.45); h.blok(kx, t - 0.3, 0, 0.6, 0.25, 0.72, K.inkt); h.buis([kx, ky + 1.6, 0], [kx, t - 0.2, 0], 0.04, K.inkt, 0, 0.04, 5); h.bol(kx, ky + 1.55, 0, 0.2, 0.28, 0.2, K.koraal, 0, 0.1, 8); [-1, 1].forEach(function(e){ h.buis([kx, ky + 1.45, 0], [kx + e * 1.5, ky + 0.36, 0], 0.03, K.inkt, 0, 0.03, 4); }); [[-0.25, 0], [0.25, 0], [0, 0.32]].forEach(function(q){ h.blok(kx, ky + q[1], q[0], 2, 0.3, 0.22, K.hout); });
      }); h.bomen.push([x, z + W, 3]);
    }
    function schutting(x0, z0, x1, z1, gat){ /* een bouwhek rondom; gat: de poort in het midden van de voorkant */
      [[x0, z0, x1, z0], [x0, z0, x0, z1], [x1, z0, x1, z1], [x0, z1, (x0 + x1) / 2 - gat, z1], [(x0 + x1) / 2 + gat, z1, x1, z1]].forEach(function(q){ var L = Math.hypot(q[2] - q[0], q[3] - q[1]), m = Math.max(1, Math.round(L / 3)), i; kant((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, -Math.atan2(q[3] - q[1], q[2] - q[0]), function(){ for (i = 0; i < m; i++) h.blok(-L / 2 + (i + 0.5) * L / m, 0.12, 0, L / m / 2 - 0.05, 1.5, 0.05, i % 2 ? K.room : K.licht); for (i = 0; i <= m; i++) h.blok(-L / 2 + i * L / m, 0, 0, 0.09, 1.75, 0.1, K.inkt); }); });
    }
    function skelet(x, z, bx, bz, vl, dh){ kant(x, z, 0, function(){ var i, j, t, mx = Math.max(1, Math.round(2 * bx / 5)), mz = Math.max(1, Math.round(2 * bz / 5)); h.blok(0, 0, 0, bx + 0.3, 0.22, bz + 0.3, K.beton); for (t = 0; t < vl; t++){ for (i = 0; i <= mx; i++) for (j = 0; j <= mz; j++) h.blok(-bx + 0.3 + (2 * bx - 0.6) * i / mx, 0.2 + t * dh, -bz + 0.3 + (2 * bz - 0.6) * j / mz, 0.22, dh - 0.3, 0.22, K.gevel); h.blok(0, (t + 1) * dh - 0.12, 0, bx + 0.1, 0.32, bz + 0.1, K.beton); }
      /* de achterwand en een stuk zijwand staan al */ h.blok(-bx * 0.35, 0.2, -bz + 0.3, bx * 0.6, dh - 0.35, 0.16, K.room); h.blok(-bx + 0.3, 0.2, -bz * 0.4, 0.16, dh - 0.35, bz * 0.5, K.room); }); }
    function hopen(x, z){ h.buis([x, 0, z], [x, 1.3, z], 1.9, '#EDC48E', 0, 0.12, 14); h.bomen.push([x, z + W, 2.2]); [0, 1, 2].forEach(function(i){ h.blok(x + 4.2, i * 0.42, z, 1.1 - i * 0.12, 0.38, 0.75, i % 2 ? '#F6A48C' : K.koraal); }); }
    function keet(x, z){ h.blok(x, 0.2, z, 3, 2.5, 1.3, K.blauw); h.blok(x, 0, z, 2.8, 0.2, 1.1, K.inkt); h.blok(x, 2.7, z, 3.1, 0.16, 1.4, K.room); h.raam(x - 1.2, 1.1, z + 1.3, 1.5, 1, true, 1); h.raam(x + 1.5, 0.25, z + 1.3, 0.95, 2.05, false, 1, K.inkt); }

    /* ---------- de grond: de weg scherp over de verf, de paden, het plein ---------- */
    kant(0, W, 0, function(){
      var G = T_R(info), i;
      strook(-G, -3.6, G, 3.6, K.asfalt, 0.02); for (i = -Math.floor(G / 7) * 7; i < G; i += 7) if (Math.abs(i + 1.7) > 7) strook(i, -0.12, i + 3.4, 0.12, '#F4F6FF', 0.04); for (i = -4; i < 4; i++) strook(i * 1.2 + 0.25, -3.2, i * 1.2 + 0.95, 3.2, '#FFFFFF', 0.04);
      var west = cx >= 4 ? -106 : cx >= 3 ? -80 : cx >= 2 ? -60 : -34, oost = n.academie >= 3 ? 89 : 64;
      pad(-5, 4.75, 5, G - W); strook(-1.6, 4.75, 1.6, KRUIS - 8, h.meng(A, PAD, 0.25), 0.046, 0.15); strook(-1.6, KRUIS + 8, 1.6, G - W, h.meng(A, PAD, 0.25), 0.046, 0.15);
      pad(west, KRUIS - 2, -5, KRUIS + 2); pad(5, KRUIS - 2, oost + 2, KRUIS + 2);
      schijfje(0, KRUIS, 11.35, '#C9BFD2', 0.016); schijfje(0, KRUIS, 11, PAD, 0.034, 0.22); vrij.push([-13, KRUIS - 13, 13, KRUIS + 13], [-11, 0, 11, 90], [west - 3, KRUIS - 4, oost + 4, KRUIS + 4]);
      /* het rondeel: een bloembak met een bal erop */
      h.draai(0, 0, KRUIS, [[4.2, 0], [4.2, 0.6], [3.8, 0.6], [3.8, 0.45], [0, 0.45]], K.room, 0, 40); for (i = 0; i < 14; i++){ var a = i / 14 * 2 * PI; h.bol(Math.cos(a) * 3, 0.65, KRUIS + Math.sin(a) * 3, 0.62, 0.5, 0.62, [K.koraal, K.licht, K.oker, K.zacht][i % 4], 0.05, 0.2, 8); }
      h.draai(0, 0.4, KRUIS, [[1.5, 0], [1.5, 0.9], [1.25, 1.1], [0.7, 1.1], [0.55, 1.5], [0, 1.5]], K.inkt, 0, 28); voetbal(0, 3.35, KRUIS, 1.6);

      /* langs de laan: bomen in de maat, lantaarns en banken */
      [14, 21, 45, 56, 67].forEach(function(z, j){ [-1, 1].forEach(function(t){ h.boom(t * 8.6, z, 1.75, 0, [0, 4, 2, 1, 5][j]); }); });
      [10, 17.5, 49.5, 61.5, 73].forEach(function(z){ [-1, 1].forEach(function(t){ h.lantaarn(t * 6, z, 4.6); }); }); [-1, 1].forEach(function(t){ bank(t * 7.8, KRUIS - 6.2, t * -PI / 4); bank(t * 7.8, KRUIS + 6.2, t * -3 * PI / 4); bank(t * 6.2, 70, -t * PI / 2); });
      for (i = west + 5; i < -12; i += 13) h.lantaarn(i, KRUIS + 3, 4.2); for (i = 22; i < oost; i += 14) h.lantaarn(i, KRUIS + 3, 4.2);

      /* de hoofdingang van het terrein */
      [-1, 1].forEach(function(t){ h.blok(t * 6.6, 0, 80, 1.1, 0.5, 1.1, K.plint); h.blok(t * 6.6, 0.5, 80, 0.9, 5.9, 0.9, K.room); h.blok(t * 6.6, 5.1, 80, 0.98, 0.5, 0.98, A); h.licht(t * 6.6, 7.35, 80, 9); h.blok(t * 6.6, 6.4, 80, 1.1, 0.3, 1.1, K.inkt); h.bol(t * 6.6, 7.2, 80, 0.52, 0.52, 0.52, '#FFF1D6', 0, 0.85, 14); });
      h.blok(0, 5.6, 80, 5.75, 1.9, 0.28, K.inkt); h.blok(0, 7.5, 80, 5.9, 0.22, 0.4, A); h.blok(0, 5.38, 80, 5.75, 0.22, 0.4, A);
      /* open hekken tegen de palen aan */
      [-1, 1].forEach(function(t){ kant(t * 5.5, 79.2, t > 0 ? PI / 2 - 0.35 : PI / 2 + 0.35, function(){ var j; for (j = 0; j < 11; j++) h.buis([0.2 + j * 0.36, 0.15, 0], [0.2 + j * 0.36, 2.2, 0], 0.045, K.inkt, 0, 0.045, 5); [0.3, 1.9].forEach(function(y){ h.buis([0.1, y, 0], [4, y, 0], 0.07, K.inkt, 0, 0.07, 6, true); }); }); });
      /* de haag om het terrein heen; aan de kanten zo ver als er iets staat */
      var hw = randW(cx, b.complex), ho = randO(n.academie); haag(hw, 82, -8.2, 82); haag(8.2, 82, ho, 82); haag(hw, 9, hw, 81.4); haag(ho, 9, ho, 81.4); haag(hw + 0.8, 8.4, -9, 8.4); haag(9, 8.4, ho - 0.8, 8.4); vrij.push([hw - 3, 3, hw + 3, 84], [ho - 3, 3, ho + 3, 84], [hw, 79, ho, 85], [hw, 4, ho, 11]);
      if (cx >= 3) [[-6.6, 84.5], [6.6, 84.5]].forEach(function(q, j){ vlag(q[0] + (j ? 3 : -5.4), q[1], 8.4, A, B); }); if (cx >= 5) [[-16.4, 84.5], [14, 84.5]].forEach(function(q){ vlag(q[0], q[1], 8.4, B, A); });

      TRAINING(); CLUBHUIS(); ACADEMIE(); MEDISCH(); PARKEREN(); if (b.stadion) STADIONBOUW(); BOMEN(hw, ho);
    });
    function voetbal(x, y, z, r){ h.bol(x, y, z, r, r, r, K.room, 0, 0.1, 24); /* vlakjes die net boven de bal liggen */ var g = (1 + Math.sqrt(5)) / 2, p = []; [-1, 1].forEach(function(a){ [-g, g].forEach(function(d){ p.push([0, a, d], [a, d, 0], [d, 0, a]); }); }); p.forEach(function(q){ var l = Math.hypot(q[0], q[1], q[2]), m = q.map(function(e){ return e / l; }), u = Math.abs(m[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [m[1] * u[2] - m[2] * u[1], m[2] * u[0] - m[0] * u[2], m[0] * u[1] - m[1] * u[0]], sl = Math.hypot(s[0], s[1], s[2]); s = s.map(function(e){ return e / sl; }); var t = [m[1] * s[2] - m[2] * s[1], m[2] * s[0] - m[0] * s[2], m[0] * s[1] - m[1] * s[0]], mid = [x + m[0] * r * 1.03, y + m[1] * r * 1.03, z + m[2] * r * 1.03], pt = [], i; for (i = 0; i <= 10; i++){ var a = i / 10 * 2 * PI, v = [0, 1, 2].map(function(e){ return m[e] + (s[e] * Math.cos(a) + t[e] * Math.sin(a)) * (i % 2 ? 0.3 : 0.36); }), vl = Math.hypot(v[0], v[1], v[2]); pt.push([x + v[0] / vl * r * 1.02, y + v[1] / vl * r * 1.02, z + v[2] / vl * r * 1.02]); } for (i = 0; i < 10; i++) h.vlak(mid, pt[i], pt[i + 1], mid, K.inkt, m, 0, 1); }); }

    /* ---------- trainingscomplex: 1 veld en container, 2 tweede veld en kleedgebouw, 3 krachthal en licht, 4 derde veld, hek en analysekamer, 5 verdieping met glas en lichtmasten, 6 overdekte hal ---------- */
    function TRAINING(){
      var vl = Math.min(3, R.trainingen(cx)), i, w = b.complex, x = -32, Hm = cx >= 5 ? 12 : 9;
      for (i = 0; i < vl; i++){ veld(VELD[i][0], V0, VELD[i][1], V1, 8, cx >= 3 ? 0.42 : 0); }
      /* pionnen, een slalom en ballen */
      [[-37, 46], [-35, 49], [-37, 52], [-35, 55], [-37, 58]].forEach(function(q){ pion(q[0], q[1]); }); bal(-33.6, 47); bal(-20, 63); bal(-21.4, 64.4); bal(-18.8, 65);
      if (vl > 1){ [[-66, 50], [-60, 50], [-54, 50], [-66, 57], [-60, 57], [-54, 57]].forEach(function(q){ pion(q[0], q[1]); }); kant(-60, 66, 0, function(){ [-3, -1, 1, 3].forEach(function(e){ h.blok(e, 0.1, 0, 0.42, 1.7, 0.16, A); h.bol(e, 2.05, 0, 0.3, 0.3, 0.17, A, 0, 0.1, 10); }); h.blok(0, 0.06, 0, 3.7, 0.12, 0.4, K.inkt); }); }
      if (vl > 2){ bal(-92, 57); [[-98, 46], [-86, 46], [-98, 68], [-86, 68]].forEach(function(q){ pion(q[0], q[1]); }); }
      if (cx >= 3){ var mx = [-12.2, -44]; if (vl > 1) mx.push(-76); if (vl > 2) mx.push(-108); mx.forEach(function(q, j){ [V0 + 6, V1 - 6].forEach(function(z){ if (q === -12.2 && z > 60) { lichtmast(q, z, Hm, -PI / 2); return; } if (q === -44 || q === -76){ lichtmast(q, z, Hm, -PI / 2); if (cx >= 5) kant(q, z, PI / 2, function(){ h.blok(0, Hm - 0.1, 0.4, 1.15, 0.9, 0.14, K.inkt); [-0.72, 0, 0.72].forEach(function(e){ h.blok(e, Hm + 0.05, 0.57, 0.29, 0.6, 0.05, '#FFF6E4', 0.95); }); }); } else lichtmast(q, z, Hm, q > -20 ? -PI / 2 : PI / 2); }); }); }
      else lichtmast(-12.2, V0 + 6, 7, -PI / 2);
      if (cx >= 2) net(VELD[vl - 1][0], -14, V1 + 2.6, 4);
      if (cx >= 4){ h.hek(VELD[2][0] - 2.5, V0 - 1, VELD[2][0] - 2.5, V1 + 2.4, 1.1, K.room, 3); }
      vrij.push([VELD[vl - 1][0] - 4, V0 - 4, -11, V1 + 6]);

      /* het kleedgebouw */
      pad(x - 2, 23, x + 2, KRUIS - 2);
      if (cx === 1){ h.blok(x, 0.25, 17, 6, 2.7, 2.3, K.licht); h.blok(x, 0, 17, 5.6, 0.25, 2, K.inkt); h.blok(x, 2.95, 17, 6.12, 0.2, 2.42, A); for (i = 0; i < 11; i++) h.blok(x - 5.5 + i * 1.1, 0.45, 14.66, 0.12, 2.3, 0.06, K.gevel); h.raam(x - 3.6, 1.25, 19.3, 2, 1.1, true, 2); h.raam(x + 3.6, 1.25, 19.3, 2, 1.1, true, 2); h.raam(x, 0.32, 19.3, 1.2, 2.2, false, 1, K.inkt); h.blok(x, 0, 20.1, 1.1, 0.26, 0.8, K.rand); pad(x - 2, 20.8, x + 2, 23); h.licht(x, 2.6, 20, 5); bank(x - 4.6, 21, 0); bank(x + 4.6, 21, 0); vrij.push([x - 9, 10, x + 9, 26]); }
      else {
        var bx = cx >= 4 ? 11 : 9.5; huis(x, 16.5, bx, 6, 0, 4, { ramen: [cx >= 4 ? 7 : 6, 3, 5, 3], deur: 0, rh: 1.6, ry: 1.3, zonderDak: cx >= 5, band: cx < 5 });
        if (cx >= 5){ h.blok(x, 4, 16.5, bx + 0.45, 0.45, 6.45, A); h.blok(x + 1.6, 4.45, 16, bx - 2.6, 3.4, 5, K.inkt); kant(x + 1.6, 16, 0, function(){ glasgevel(0, 4.45, 5, bx - 2.7, 3.35, 2.1); }); [[PI / 2, bx - 2.6, 4.9], [-PI / 2, bx - 2.6, 4.9], [PI, 5, bx - 2.7]].forEach(function(s){ kant(x + 1.6, 16, s[0], function(){ glasgevel(0, 4.45, s[1], s[2], 3.35, 2.4); }); }); h.blok(x + 1.6, 7.85, 16, bx - 2.1, 0.42, 5.5, A); h.blok(x + 1.6, 8.27, 16, bx - 2.6, 0.08, 5, K.dak); zonnepaneel(x - 3, 8.35, 15, 5); [[x - bx, 22.6, x + bx, 22.6], [x - bx, 10.5, x - bx, 22.6], [x + bx, 10.5, x + bx, 22.6]].forEach(function(q){ hekOp(4.45, q[0], q[1], q[2], q[3], 1, 2.4); }); h.op3(0, 0, 0, function(){ vlag(x - bx - 1.6, 21, 10.5, A, B); }); }
        else { zonnepaneel(x - 6.5, 4.58, 14.5, 4); luchtkast(x + 6.5, 4.58, 14); }
        if (cx >= 4){ /* de analysekamer met een schotel, tegen de rechterkant aan */ h.blok(x + bx + 2.4, 0, 17.5, 2.4, 3.2, 3.6, K.licht); h.blok(x + bx + 2.5, 0, 17.5, 2.45, 0.45, 3.75, K.plint); h.blok(x + bx + 2.6, 3.2, 17.5, 2.6, 0.35, 3.9, K.inkt); h.raam(x + bx + 2.5, 1.1, 21.1, 3, 1.5, true, 2); kant(x + bx + 2.5, 17, -0.6, function(){ h.buis([0, 3.5, -0.2], [0, 5.12, -0.2], 0.13, K.staal, 0, 0.13, 10, true); h.blok(0, 3.5, -0.2, 0.32, 0.12, 0.32, K.staal); h.blok(0, 4.78, -0.02, 0.17, 0.42, 0.22, K.inkt); for (var j = 0; j < 14; j++){ var a = j / 14 * 2 * PI, e = (j + 1) / 14 * 2 * PI, P = function(q, r, d){ return [Math.cos(q) * r, 5 + Math.sin(q) * r * 0.8 + d * 0.5, 0.2 + d - Math.sin(q) * r * 0.55]; }; [[0, 1, 1], [1, 1, -1]].forEach(function(s){ h.vlak(P(a, 1.25, 0.35), P(e, 1.25, 0.35), P(e, 0.05, s[0] ? -0.12 : -0.05), P(a, 0.05, s[0] ? -0.12 : -0.05), K.room, [0, 0.5 * s[2], s[2]], 0, 1); }); } h.buis([0, 5, 0.1], [0, 5.5, 1.1], 0.05, K.inkt, 0, 0.05, 5); h.bol(0, 5.5, 1.1, 0.14, 0.14, 0.14, K.koraal, 0, 0, 8); }); }
        vrij.push([x - bx - 3, 8, x + bx + 8, 27]);
      }
      /* de krachthal of de overdekte hal */
      if (cx >= 3 && cx <= 5){
        huis(-72, 16, 12, 7, 0, 6, { ramen: [0, 0, 5, 0], ry: 2.8, rh: 1.8, dak: K.wand }); pad(-74, 24.4, -70, KRUIS - 2); glasgevel(-78.4, 0.5, 23, 4.7, 4.9, 2.2); glasgevel(-65.6, 0.5, 23, 4.7, 4.9, 2.2); kant(-72, 16, PI / 2, function(){ glasgevel(0, 0.5, 12, 5.8, 4.9, 2.3); }); kant(-72, 16, -PI / 2, function(){ glasgevel(0, 0.5, 12, 5.8, 4.9, 2.3); }); deur(-72, 23, 2, true); luchtkast(-78, 6.58, 14); luchtkast(-74, 6.58, 14); zonnepaneel(-70, 6.58, 16, 3); vrij.push([-88, 6, -57, 27]);
      }
      if (cx >= 6) HAL(-80, 10.6, 27, 24, 11.5);
      if (w && cx < 6){ /* wat er nu bij komt */
        var P = { 1: [-60, 17, 9, 5.5, 1], 2: [-72, 16, 12, 7, 1], 3: [-99, 17, 6, 6, 1], 4: [-32, 16.5, 9, 6, 0], 5: [-98, 17, 6, 7.5, 2] }[cx];
        if (cx === 4){ steiger(-42.6, -21.4, 22.6, 5.2); kant(-43, 16.5, -PI / 2, function(){ steiger(-5.6, 5.6, 0.2, 5.2); }); skeletOp(-32, 16.5, 9, 5, 4.58, 3); kraan(-49.5, 19, 19, 21, 0.12); keet(-51, 25.2); h.blok(-46.8, 0, 11.5, 1.3, 0.8, 0.9, K.hout); vrij.push([-56, 8, -44, 29]); }
        else { var px = P[0], pz = P[1], bx2 = P[2], bz2 = P[3], q0 = px - bx2 - (cx === 3 ? 5 : cx === 2 ? 4 : 6), q1 = px + bx2 + (cx === 3 ? 6.6 : 7), z1 = 29; schutting(q0, 9.8, q1, z1, 2.4); skelet(px, pz, bx2, bz2, P[4], 3.6); steiger(px - bx2, px + bx2, pz + bz2 + 0.3, 3.7 * P[4]); kraan(q1 - 3.2, 13.4, 20, 20, PI - 0.25); hopen(q0 + 3, 26.3); keet(q1 - 4.2, 26.5); vrij.push([q0 - 2, 8, q1 + 2, z1 + 1]); }
      }
      function skeletOp(x2, z2, bx3, bz3, y, dh){ kant(x2, z2, 0, function(){ var i2, j2; for (i2 = 0; i2 <= 4; i2++) for (j2 = 0; j2 < 2; j2++) h.blok(-bx3 + 0.3 + (2 * bx3 - 0.6) * i2 / 4, 0, (j2 ? 1 : -1) * (bz3 - 0.3), 0.2, dh, 0.2, K.gevel); h.blok(0, dh - 0.1, bz3 - 0.3, bx3, 0.3, 0.25, K.koraal); h.blok(0, dh - 0.1, -bz3 + 0.3, bx3, 0.3, 0.25, K.koraal); for (i2 = 0; i2 <= 4; i2++) h.blok(-bx3 + 0.3 + (2 * bx3 - 0.6) * i2 / 4, dh - 0.12, 0, 0.18, 0.28, bz3 - 0.3, K.koraal); }, y); }
    }
    /* de overdekte trainingshal: een boogdak in een stuk, open glazen kopgevels en een echt veldje binnen */
    function HAL(x, z0, z1, br, hg){
      var N = 28, i, d = 0.5, m = 1.6; function p(i, r){ var a = PI * i / N; return [x - Math.cos(a) * (br + r), m + Math.sin(a) * (hg - m + r)]; }
      strook(x - br, z0, x + br, z1, '#4C78E6', 0.03); kant(0, 0, 0, function(){ veld(x - br + 3, z0 + 2.4, x + br - 3, z1 - 2.4, 6, 0.5, true); });
      for (i = 0; i < N; i++){ var a = p(i, 0), e = p(i + 1, 0), A2 = p(i, d), E = p(i + 1, d), mx = (a[0] + e[0]) / 2 - x, my = (a[1] + e[1]) / 2, k = i % 7 === 3 ? A : K.dak, u = 1.1; h.vlak([A2[0], A2[1], z0 - u], [E[0], E[1], z0 - u], [E[0], E[1], z1 + u], [A2[0], A2[1], z1 + u], k, [mx, my, 0], 0, 1); h.vlak([a[0], a[1], z0 - u], [e[0], e[1], z0 - u], [e[0], e[1], z1 + u], [a[0], a[1], z1 + u], '#C9D5F6', [-mx, -my, 0], 0.46, 0.95); [[z0 - u, -1], [z1 + u, 1]].forEach(function(s){ h.vlak([a[0], a[1], s[0]], [e[0], e[1], s[0]], [E[0], E[1], s[0]], [A2[0], A2[1], s[0]], A, [0, 0, s[1]], 0.1, 1); }); }
      /* de lage muren waar de boog op staat */
      [-1, 1].forEach(function(t){ h.blok(x + t * (br + 0.25), 0, (z0 + z1) / 2, 0.45, m, (z1 - z0) / 2 + 1.1, K.plint); });
      /* lampen onder het dak */
      [0.32, 0.5, 0.68].forEach(function(f){ var a = PI * f; h.blok(x - Math.cos(a) * (br - 0.6), m + Math.sin(a) * (hg - m) - 0.75, (z0 + z1) / 2, 0.5, 0.18, 6, '#FFF6E4', 0.95); [z0 + 4, (z0 + z1) / 2, z1 - 4].forEach(function(z){ h.licht(x - Math.cos(a) * 17, m + Math.sin(a) * (hg - m) - 1.1, z, f === 0.5 ? 9 : 8, '#FFE2B4', 0.8); }); });
      /* stijlen in de kopgevels; het glas zelf is een los doorzichtig model */
      [z0, z1].forEach(function(z){ var s; for (i = 1; i < 12; i++){ var sx = x - br + 2 * br * i / 12, c2 = (sx - x) / br, y = m + Math.sqrt(Math.max(0, 1 - c2 * c2)) * (hg - m); if (z === z1 && Math.abs(i - 6) < 1 ){ h.blok(sx, 3.2, z, 0.12, y - 3.2, 0.12, K.room); continue; } h.blok(sx, 0, z, 0.12, y, 0.12, K.room); } [3.2, 6.6].forEach(function(y){ var l = y <= m ? br : br * Math.sqrt(1 - Math.pow((y - m) / (hg - m), 2)); h.blok(x, y - 0.1, z, l, 0.2, 0.13, K.room); }); });
      h.raam(x, 0.06, z1 + 0.1, 5, 3, true, 4, K.inkt); h.blok(x, 3.3, z1 + 1.2, 4.6, 0.24, 1.3, A); [-1, 1].forEach(function(t){ h.buis([x + t * 4.2, 0, z1 + 2.2], [x + t * 4.2, 3.35, z1 + 2.2], 0.1, K.inkt, 0, 0.1, 6); }); h.licht(x, 2.9, z1 + 1.8, 7); pad(x - 4, z1 + 0.3, x + 4, KRUIS - 2);
      vrij.push([x - br - 4, 5, x + br + 4, 31]);
    }

    /* ---------- clubhuis: groeit mee met het complex ---------- */
    function CLUBHUIS(){
      var x = 27, z = 16; pad(x - 2, 23, x + 2, KRUIS - 2); vrij.push([12, 8, 44, 30]);
      if (cx === 1){ /* een houten keet met een veranda */ pad(x - 9, 20.5, x + 9, KRUIS - 2); h.blok(x, 0, 16.5, 6, 0.3, 4, K.hout); h.blok(x, 0.3, 15.8, 5.6, 2.7, 3, K.oker); [0.9, 1.5, 2.1].forEach(function(y){ h.blok(x, y, 15.8, 5.65, 0.07, 3.05, '#C97F2B'); }); puntdak(x, 3, 16.2, 5.6, 3.6, 1.5, A); [-5.2, -1.7, 1.7, 5.2].forEach(function(e){ h.buis([x + e, 0.3, 19.9], [x + e, 3, 19.9], 0.1, K.room, 0, 0.1, 6); }); h.raam(x - 3.4, 1.2, 18.8, 2, 1.3, true, 2); h.raam(x + 3.4, 1.2, 18.8, 2, 1.3, true, 2); h.raam(x, 0.32, 18.8, 1.4, 2.2, true, 1, K.inkt); h.licht(x, 2.7, 19.6, 5); h.blok(x, 0, 20.9, 1.2, 0.16, 0.5, K.rand); terras(x - 6, 24, 1); terras(x + 6, 24, 1); return; }
      if (cx === 2){ pad(x - 11, 21, x + 11, KRUIS - 2); huis(x, z, 8, 5, 0, 3.4, { ramen: [4, 2, 3, 2], deur: 0, zonderDak: true, rh: 1.6 }); puntdak(x, 3.4, z, 8, 5, 2.4, A); h.blok(x + 5, 4.4, z - 2, 0.5, 2.3, 0.5, K.koraal); terras(x - 9.4, 25, 1); terras(x + 5, 25, 2); return; }
      if (cx === 3 || cx === 4){ var g = cx === 4 ? 11 : 9.5; pad(x - 14, 21, x + 14, KRUIS - 2); huis(x, z, g, 5.5, 0, 3.7, { ramen: [cx === 4 ? 7 : 6, 2, 5, 2], deur: 0, zonderDak: true, rh: 1.8 }); puntdak(x, 3.7, z, g, 5.5, 2.7, A);
        /* een dwarskap boven de ingang */ kant(x, 21.5, 0, function(){ h.pers([[-3.2, 3.7], [3.2, 3.7], [0, 6]], -5, 0.5, K.room); [-1, 1].forEach(function(t){ h.pers([[0, 6], [t * 3.75, 3.3], [t * 3.75, 3.62], [0, 6.35]], -5.4, 0.95, A); }); h.buis([0, 4.75, 0.5], [0, 4.75, 0.62], 0.62, K.glas, -0.46, 0.62, 20, true); h.vlak([-0.62, 4.71, 0.66], [0.62, 4.71, 0.66], [0.62, 4.79, 0.66], [-0.62, 4.79, 0.66], K.room, [0, 0, 1]); });
        if (cx === 4){ huis(x + g + 2.6, z + 0.5, 2.6, 4, 0, 3, { ramen: [1, 2, 1, 0], muur: K.licht, over: 0.3 }); vlag(x - 13.6, 27, 8, A, B); } terras(x - 11.6, 25.4, 2); terras(x + 5.4, 25.4, 2); return; }
      /* 5 en 6: twee lagen met glas, een balkon en op 6 een dakterras */
      var g2 = cx === 6 ? 13 : 11; pad(x - g2 - 1.5, 22, x + g2 + 1.5, KRUIS - 2);
      huis(x, z, g2, 6, 0, 4, { ramen: [0, 3, 5, 3], zonderDak: true, rh: 2 }); glasgevel(x - g2 / 2 - 1, 0.5, z + 6, g2 / 2 - 1.2, 3.2, 2.1); glasgevel(x + g2 / 2 + 1, 0.5, z + 6, g2 / 2 - 1.2, 3.2, 2.1); deur(x, z + 6, 3, false);
      h.blok(x, 4, z + 0.8, g2 + 0.4, 0.4, 7.2, A); [[-1, 7.7, 1, 7.7], [-1, 4.6, -1, 7.7], [1, 4.6, 1, 7.7]].forEach(function(q){ hekOp(4.4, x + q[0] * (g2 + 0.1), z + q[1], x + q[2] * (g2 + 0.1), z + q[3], 1.05, 2.2); }); [-1, 1].forEach(function(t){ h.buis([x + t * (g2 - 0.4), 0, z + 7.4], [x + t * (g2 - 0.4), 4, z + 7.4], 0.16, K.inkt, 0, 0.16, 8); });
      h.blok(x, 4.4, z - 0.6, g2 - 1, 3.6, 4.8, cx === 6 ? K.inkt : K.room); glasgevel(x, 4.4, z + 4.2, g2 - 1.1, 3.5, 2.2); [1, -1].forEach(function(t){ kant(x, z - 0.6, t * PI / 2, function(){ if (cx === 6) glasgevel(0, 4.4, g2 - 1, 4.7, 3.5, 2.3); else [-2.4, 0, 2.4].forEach(function(e){ h.raam(e, 5.4, g2 - 1, 1.7, 1.8, e !== 0, 1); }); }); }); kant(x, z - 0.6, PI, function(){ [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].forEach(function(e, j){ h.raam(e, 5.4, 4.8, 1.8, 1.7, j % 3 !== 1, 1); }); });
      h.blok(x, 8, z - 0.4, g2 - 0.4, 0.45, 5.5, A); h.blok(x, 8.45, z - 0.4, g2 - 0.9, 0.08, 5, K.dak);
      if (cx === 6){ [[-1, 4.8, 1, 4.8], [-1, -5.6, -1, 4.8], [1, -5.6, 1, 4.8], [-1, -5.6, 1, -5.6]].forEach(function(q){ hekOp(8.45, x + q[0] * (g2 - 0.7), z + q[1], x + q[2] * (g2 - 0.7), z + q[3], 1.05, 2.4); }); kant(0, 0, 0, function(){ h.op3(x - 6, z + 0.6, 0, function(){ terras(0, 0, 2); terras(9, 0, 1); }, 8.5); }); h.blok(x + 8.6, 8.45, z - 2.4, 2.6, 2.6, 2.2, K.licht); h.blok(x + 8.6, 11.05, z - 2.4, 2.9, 0.3, 2.5, A); h.raam(x + 8.6, 8.9, z - 0.2, 1.4, 1.9, true, 1, K.inkt); vlag(x - g2 - 3, 27, 9.5, A, B); vlag(x + g2 + 1, 27.4, 9.5, B, A); } else { zonnepaneel(x - 6, 8.53, z - 1.4, 5); vlag(x - g2 - 2.6, 27, 9, A, B); }
      terras(x - g2 + 1, 26, 2); terras(x + g2 - 5.4, 26, 2);
    }

    /* ---------- academie: 1 oefenveld, 2 gebouw met trainer, 3 fitnesszaal, 4 topacademie met een tweede veld ---------- */
    function ACADEMIE(){
      var na = n.academie, i; veld(50, 39, 78, 56, 6, na >= 3 ? 0.4 : 0, true); [[56, 43], [59, 45], [62, 43], [65, 45], [68, 43]].forEach(function(q){ pion(q[0], q[1]); }); bal(55, 46); bal(66, 51.4); bal(67.4, 52); vrij.push([46, 35, 82, 60]);
      /* het bord van de trainer */
      kant(74, 37.2, 0, function(){ if (na >= 2){ [-1.5, 1.5].forEach(function(e){ h.buis([e, 0, 0], [e, 2.6, 0], 0.08, K.inkt, 0, 0.08, 6); }); h.blok(0, 0.9, 0, 1.75, 1.6, 0.07, K.wand); h.blok(0, 1, 0.09, 1.6, 1.4, 0.03, K.room); [[-0.9, 1.4], [-0.2, 1.9], [0.5, 1.4], [1.1, 2]].forEach(function(q, j){ h.blok(q[0], q[1], 0.14, 0.13, 0.26, 0.02, j % 2 ? K.blauw : K.koraal); }); } });
      BUITEN(na); if (na === 1){ /* een materiaalhok en een klein tribunetje van hout */ pad(62, KRUIS - 8, 66, KRUIS - 2); h.blok(64, 0, 21, 3.4, 2.5, 2.2, K.licht); h.blok(64, 0, 21, 3.5, 0.35, 2.3, K.plint); h.pers([[60.2, 2.5], [67.8, 2.5], [67.8, 2.85], [60.2, 3.2]], 18.3, 23.7, A); h.raam(64, 0.1, 23.2, 1.8, 2.1, false, 2, K.inkt); kant(64, 59.6, PI, function(){ [0, 1, 2].forEach(function(t){ h.blok(0, 0, -t * 0.9, 6, 0.4 + t * 0.4, 0.45, t % 2 ? K.oker : '#F3B565'); }); }); vrij.push([57, 15, 71, 30], [56, 57, 72, 64]); return; }
      pad(62, 23, 66, KRUIS - 2); vrij.push([47, 8, 80, 28]);
      if (na < 4){ huis(64, 16, 12, 5.5, 0, 4, { ramen: [7, 2, 6, 2], deur: 0, band: true }); luchtkast(57, 4.58, 14); zonnepaneel(62, 4.58, 15, 4); }
      else { huis(64, 16, 12.5, 6, 0, 4, { ramen: [0, 3, 6, 3], zonderDak: true }); glasgevel(57.1, 0.5, 22, 5, 3.2, 2); glasgevel(70.9, 0.5, 22, 5, 3.2, 2); deur(64, 22, 3, true); [0, 1].forEach(function(t){ var y = 4 + t * 3.9, s = 12.5 - t * 1.6, q = t ? K.licht : K.room; h.blok(64 + t * 1.4, y, 16, s + 0.35, 0.4, 6.35, A); huis(64 + t * 1.4, 16, s, 6, y + 0.4, 3.5, { ramen: [8 - t, 3, 6, 3], zonderDak: true, muur: q, ry: 0.9, rb: 2.3, rh: 1.9 }); }); h.blok(65.4, 11.8, 16, 11.4, 0.45, 6.5, A); h.blok(65.4, 12.25, 16, 10.9, 0.08, 6, K.dak); zonnepaneel(58, 12.33, 15, 5); luchtkast(73, 12.33, 14); vlag(53.4, 20, 15.4, A, B); veld(83, 39, 103, 56, 6, na >= 3 ? 0.4 : 0, true); [[88, 43], [92, 46], [96, 43]].forEach(function(q){ pion(q[0], q[1]); }); vrij.push([80, 35, 107, 60]); [[80.5, 38.5, 0], [80.5, 57, PI]].forEach(function(q){ lichtmast(q[0], q[1], 9, q[2]); }); }
      if (na >= 3){ /* de fitnesszaal met grote ramen, met een glazen gang aan het gebouw vast */
        huis(89, 16, 8.5, 6, 0, 5, { ramen: [0, 0, 4, 0], dak: K.wand, ry: 2.4 }); glasgevel(84.6, 0.5, 22, 3.3, 4.1, 2); glasgevel(93.4, 0.5, 22, 3.3, 4.1, 2); deur(89, 22, 2.2, true); kant(89, 16, PI / 2, function(){ glasgevel(0, 0.5, 8.5, 5.4, 4.1, 2.1); }); luchtkast(93, 5.58, 14); var gx = na === 4 ? 76.5 : 76; h.blok((gx + 80.5) / 2, 0, 15, (80.5 - gx) / 2, 3, 1.9, K.licht); kant((gx + 80.5) / 2, 15, 0, function(){ glasgevel(0, 0.4, 1.9, (80.5 - gx) / 2 - 0.2, 2.4, 1.9); }); h.blok((gx + 80.5) / 2, 3, 15, (80.5 - gx) / 2 - 0.02, 0.25, 2.2, A); pad(87, 22.6, 91, KRUIS - 2); vrij.push([78, 8, 100, 28]); }
      else lichtmast(80.5, 38.5, 7, -0.6);
    }

    /* rond de academie: een plein met een tafeltennistafel en een fietsenrek, en bomen langs de haag */
    function BUITEN(na){
      var ho = randO(na), X = na === 4 ? 86 : na === 3 ? 84 : 72, Z = 70.4, i; pad(X - 9, Z - 3.6, X + 9, Z + 3.6); /* vanaf het pad van de medische staf */ pad(28, 68.4, X - 9, 72.4); vrij.push([X - 12, Z - 6, X + 12, Z + 6], [28, 66, X, 75]);
      [-5, 0.2].slice(0, na > 1 ? 2 : 1).forEach(function(e){ kant(X + e, Z, 0.12, function(){ [-1.1, 1.1].forEach(function(t){ h.blok(t, 0, 0, 0.09, 0.74, 0.55, K.inkt); }); h.blok(0, 0.74, 0, 1.55, 0.09, 0.85, K.blauw, 0.1); [[0, 0.025, 0.83]].forEach(function(q){ h.vlak([-1.5, 0.835, -q[1]], [1.5, 0.835, -q[1]], [1.5, 0.835, q[1]], [-1.5, 0.835, q[1]], K.room, [0, 1, 0], 0, 1); }); h.blok(0, 0.83, 0, 0.03, 0.2, 0.95, K.room); }); });
      kant(X + 5.8, Z + 1.6, 0, function(){ h.buis([-2.4, 0.62, 0], [2.4, 0.62, 0], 0.05, K.staal, 0, 0.05, 6, true); for (i = 0; i < 6; i++) h.buis([-2.4 + i * 0.96, 0, 0], [-2.4 + i * 0.96, 0.62, 0], 0.05, K.staal, 0, 0.05, 6); for (i = 0; i < (na > 1 ? 4 : 2); i++) kant(0, -0.98, 0, function(){ fiets(-1.92 + i * 0.96 + (i > 1 ? 0.96 : 0), [A, K.blauw, K.oker, K.koraal][i]); }); });
      [[X + 8, Z - 3], [X - 9.4, Z + 3], [X - 24, Z + 3]].forEach(function(q){ if (q[0] > 44) h.lantaarn(q[0], q[1], 4.2); });
      [[ho - 5, 14], [ho - 4.6, 21], [ho - 4.2, 60], [ho - 4.6, 77.6], [ho - 14, 78], [ho - 25, 77.4], [ho - 37, 77.8]].forEach(function(q, j){ if (na < 3 || j !== 1) h.boom(q[0], q[1], 1.9 + (j % 3) * 0.22, j % 3 === 2 ? 2 : 0, [0, 4, 2, 5, 1, 3, 0][j]); }); vrij.push([ho - 9, 10, ho, 82], [ho - 41, 74, ho, 82]);
    }
    /* een fiets van opzij: twee wielen, een frame, een zadel en een stuur; staat langs z */
    function fiets(x, k){ [-0.55, 0.55].forEach(function(z){ var p = [], i; for (i = 0; i <= 14; i++){ var a = i / 14 * 2 * PI; p.push([x, 0.36 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32]); } h.slang(p, 0.035, K.inkt, 0, 5); }); [[[0.36, -0.55], [0.86, -0.25]], [[0.36, 0.55], [0.98, 0.4]], [[0.8, -0.28], [0.86, 0.42]], [[0.36, -0.55], [0.4, 0]], [[0.4, 0], [0.84, 0.42]], [[0.4, 0], [0.95, -0.3]]].forEach(function(q){ h.buis([x, q[0][0], q[0][1]], [x, q[1][0], q[1][1]], 0.035, k, 0, 0.035, 6, true); }); h.blok(x, 0.93, -0.3, 0.07, 0.06, 0.14, K.inkt); h.buis([x - 0.24, 1, 0.4], [x + 0.24, 1, 0.4], 0.03, K.inkt, 0, 0.03, 5, true); }

    /* ---------- medische staf: 1 een bank met een verbanddoos, 2 fysio, 3 fysio en arts, 4 medisch centrum. Kijkt naar de laan ---------- */
    function MEDISCH(){ kant(0, 6, 0, medisch); }
    function medisch(){
      var m = n.medisch, x = 28; vrij.push([13, 46, 45, 82]); pad(5, 62.4, x + 2, 66.4);
      if (m === 1){ pad(x - 6, 55, x + 6, 62.4); bank(x - 1.6, 56.6, 0); [1.7, 3.1].forEach(function(e){ h.buis([x + e, 0, 56.2], [x + e, 2.7, 56.2], 0.07, K.inkt, 0, 0.07, 6, true); }); h.blok(x + 2.4, 1.2, 56.25, 1.05, 1.4, 0.22, K.room); kruis(x + 2.4, 1.9, 56.45, 0.5); h.pers([[x + 0.9, 2.75], [x + 3.9, 2.75], [x + 3.9, 2.9], [x + 0.9, 2.9]], 55.6, 57.1, A); h.lantaarn(x + 5, 56, 3.8); h.boom(x - 7, 52, 1.9, 0, 1); h.boom(x + 2, 49.6, 2.2, 2, 0); struik(x - 3.6, 54, 0.9, 3); struik(x + 6.8, 53.4, 1, 0); return; }
      pad(x - 2, 58, x + 2, 62.4);
      if (m === 2){ huis(x, 52, 6.5, 4.5, 0, 3.5, { ramen: [4, 2, 3, 2], deur: 0, rb: 1.9, rh: 1.6, dak: K.blauw }); kruisbord(x, 4.05, 56.9, 1.1); bank(x - 4.4, 60.6, 0); }
      if (m === 3){ huis(x - 2.5, 52, 7, 5, 0, 3.9, { ramen: [5, 2, 4, 2], deur: 2.5, rb: 1.9, dak: K.blauw }); huis(x + 8, 51, 3.5, 3.5, 0, 3, { ramen: [2, 2, 2, 0], muur: K.licht, rb: 1.7, rh: 1.4, dak: K.wand, over: 0.3 }); kruisbord(x, 4.45, 57.4, 1.25); auto(x + 9, 60, PI, K.room, 3); bank(x - 4.4, 61, 0); strook(x + 4, 57.4, x + 14, 62.4, K.asfalt); pad(x + 2, 62.4, x + 14, 66.4); }
      if (m === 4){ huis(x, 52, 11, 6, 0, 4, { ramen: [0, 3, 5, 3], zonderDak: true }); glasgevel(x - 6.5, 0.5, 58, 4.2, 3.2, 2.1); glasgevel(x + 6.5, 0.5, 58, 4.2, 3.2, 2.1); deur(x, 58, 3, true); h.blok(x, 4, 52, 11.4, 0.4, 6.4, K.blauw); huis(x + 1.5, 51.4, 9.5, 5, 4.4, 3.5, { ramen: [7, 3, 5, 3], dak: K.blauw, ry: 0.9, rb: 1.9, rh: 1.8, vrij: function(e){ return Math.abs(e + 1.4) < 1.6; } });
        h.blok(x - 9.4, 4.4, 55.6, 1.2, 5.2, 1.2, K.blauw); kruis(x - 9.4, 8.2, 56.8, 0.95); kant(x - 9.4, 55.6, -PI / 2, function(){ kruis(0, 8.2, 1.2, 0.95); }); luchtkast(x + 7.5, 8.48, 49.5); zonnepaneel(x - 1, 8.48, 50.6, 3); strook(x + 5, 59.4, x + 14, 62.4, K.asfalt); pad(x + 2, 62.4, x + 14, 66.4); auto(x + 9.6, 60.9, PI, K.room, 3); bank(x - 4.4, 61, 0); }
      function kruisbord(kx, ky, kz, r){ h.blok(kx, ky - 0.1, kz - 0.35, r + 0.35, 0.35, 0.3, K.inkt); kruis(kx, ky + r + 0.15, kz - 0.4, r); h.blok(kx, ky + 0.15, kz - 0.5, r, 2 * r, 0.09, K.blauw); }
    }

    /* ---------- auto's op de parkeerplaats en langs de weg; bij een groot stadion staat het vol ---------- */
    function PARKEREN(){
      var s = n.stadion, PX = -(s <= 2 ? 40 : LX + 4), PB = s === 1 ? 22 : 30, PR = s <= 2 ? 2 : 3, z0 = -(PR * 9.5 + 5), r = TONEEL.reeks(77 + s), KA = [K.room, K.koraal, K.blauw, K.licht, K.oker, K.inkt], i, j;
      for (j = 0; j < PR; j++) for (i = 0; i < Math.floor(PB / 3); i++){ var q = r(), k = r(); if (q < 0.22 + s * 0.085) auto(PX - 1.5 - i * 3, z0 + 3.6 + j * 9, k < 0.5 ? PI / 2 : -PI / 2, KA[Math.floor(k * 11.99) % 6]); }
      [[PX + 3.6, -6.8], [PX - PB / 2, -6.6], [PX + 3.6, z0 + 6]].forEach(function(q){ h.lantaarn(q[0], q[1] + (q[1] > -7 ? 0.2 : 0), 5); }); vrij.push([PX - PB - 22, z0 - 10, PX + 6, 4]);
      auto(-22, 1.8, 0, K.koraal); auto(34, -1.8, PI, K.licht); if (s >= 4) auto(66, 1.8, 0, K.room, 1); if (s >= 5) [0, 1, 2].forEach(function(e){ auto(PX - PB - 9.5, z0 + 5 + e * 6, 0, [A, K.room, K.blauw][e], 2); });
    }
    /* ---------- het stadion wordt verbouwd: een steiger tegen de linkerkant en een grote kraan ---------- */
    function STADIONBOUW(){
      var s = n.stadion, uit = LX + (info.M.dak ? info.M.dak.uit : info.M.wand) + 0.8, H = [0, 0, 6.6, 9, 14, 17, 19, 20][s];
      kant(0, -W, 0, function(){
        if (s === 1){ var x = -LX - 9.5; kant(x, 0, -PI / 2, function(){ skelet(0, 0, 15, 3.6, 1, 3.4); steiger(-15, 15, 3.9, 6.2); [0, 1, 2, 3].forEach(function(i){ h.blok(0, 3.4, -2.8 + i * 1.8, 14.6, 0.5 + i * 0.75, 0.88, i % 2 ? K.beton : K.dak); }); }); kraan(x - 9, 9, 24, 22, 0.5); keet(x - 9, -10); vrij.push([x - 18, -W - 20, x + 18, -W + 20]); return; }
        kant(-uit, 0, -PI / 2, function(){ steiger(-19, 19, 0, H); }); kraan(-uit - 11, 16, H + 20, 34, 0.35); keet(-uit - 9, -9); hopen(-uit - 12, -2); vrij.push([-uit - 24, -W - 26, -uit, -W + 26]);
      });
    }

    /* ---------- bomen op wat vrij is, in groepjes ---------- */
    function BOMEN(hw, ho){
      var s = n.stadion, r = TONEEL.reeks(41), M = LX + info.M.wand + (s >= 3 ? 12 : 9), pb = s <= 2 ? 9 : [0, 0, 0, 24, 28, 35, 39, 44][s], P = [], i, j, G = T_R(info); vrij.push([-M, -W - LZ - info.M.wand - 13, M, -W + LZ + (s <= 2 ? 16 : info.M.wand + 12)], [-pb, -W + 34, pb, 6], [-G, -6.4, G, 6.6], [-6, 80, 6, 200]); if (s <= 2) vrij.push([54, -W - 12, 92, -W + 28]);
      function mag(x, z, m){ if (Math.hypot(x, z + W) > G - 34) return false; return !vrij.some(function(q){ return x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m; }) && !P.some(function(p){ return Math.hypot(p[0] - x, p[1] - z) < 4.6; }); }
      function groep(x, z, m, straal){ var so = Math.floor(r() * 3), ki = Math.floor(r() * 6); for (j = 0; j < m; j++){ var a = r() * 2 * PI, l = Math.sqrt(r()) * straal, bx = x + Math.cos(a) * l, bz = z + Math.sin(a) * l, mt = 1.7 + r() * 1.1; if (!mag(bx, bz, 1.4)) continue; P.push([bx, bz]); var laag = (bx > hw && bx < ho && bz > 57 && bz < 82) || (bx > 9 && bx < 48 && bz > 33 && bz < 58) || (bz > 82 && bz < 130 && bx > hw - 12 && bx < ho + 12); if (laag && (bz > 82 || r() < 0.6)) continue; if (laag || so === 0 && r() < 0.35) struik(bx, bz, 0.9 + r() * 0.5, ki); else h.boom(bx, bz, mt, so, r() < 0.3 ? ki + 1 : ki); } }
      /* eerst op het terrein zelf: lege stukken worden een parkje */
      for (i = 0; i < 90 && P.length < 40; i++) groep(hw + 5 + r() * (ho - hw - 10), 13 + r() * 63, 3, 6);
      for (i = 0; i < 90 && P.length < 105; i++){ var a = r() * 2 * PI, l = 0.32 + r() * 0.68; groep(Math.cos(a) * G * l, Math.sin(a) * G * l - W + 40, 4, 8); }
    }
  }
  function randW(cx, werk){ if (werk) cx++; return cx >= 4 ? -112 : cx >= 2 ? -90 : -52; }
  function randO(na){ return na >= 4 ? 109 : na >= 3 ? 104 : 86; }
  /* de halve maat van de wereld: ruim genoeg voor dit stadion en dit terrein */
  function maatR(c, w){ var n = niveaus(c), W = wegZ(n.stadion) + 84; return Math.ceil(Math.hypot(Math.max(-randW(n.complex, w), randO(n.academie)), W) / 10) * 10 + 40; }
  var huidigR = 260; function T_R(){ return huidigR; }

  function grond(g, G, info, c, w){
    var n = niveaus(c), W = info.WEG, r = TONEEL.reeks(9), i, hw = randW(n.complex, w), ho = randO(n.academie);
    /* het gras loopt door voorbij de grondplaat van het stadion */
    for (i = 0; i < 150; i++){ var x = (r() - 0.5) * 2 * G, z = (r() - 0.5) * 2 * G, m = 8 + r() * 26, buiten = Math.max(Math.abs(x), Math.abs(z)) - 170 + m; if (buiten < 0 || (z > 0 && z < W + 8 + m)) continue; var v = g.createRadialGradient(x, z, 0, x, z, m); v.addColorStop(0, i % 3 ? 'rgba(160,184,240,.5)' : 'rgba(214,225,252,.6)'); v.addColorStop(1, 'rgba(185,203,245,0)'); g.fillStyle = v; g.fillRect(x - m, z - m, 2 * m, 2 * m); }
    g.fillStyle = K.rand; g.fillRect(-G, W - 4.6, 2 * G, 9.2); g.fillStyle = K.asfalt; g.fillRect(-G, W - 3.6, 2 * G, 7.2);
    /* het terrein zelf een tint lichter, met een rand om de paden */
    g.save(); g.translate(0, W); g.fillStyle = 'rgba(214,226,255,.55)'; g.beginPath(); if (g.roundRect) g.roundRect(hw, 8, ho - hw, 74, 3); else g.rect(hw, 8, ho - hw, 74); g.fill(); g.restore();
  }

  /* ---------- losse dingen: borden met letters, het glas van de hal, mensen ---------- */
  function losse(T, c, nu, mis){
    var n = niveaus(c), W = T.info().WEG, L = [], cx = n.complex, A = c.k1;
    function bord(tekst, x, y, z, b, h, o){ o = o || {}; var q = T.beeld({ b: b, h: h, nx: 1, ny: 1, pos: [x, y, z], hoek: o.hoek || 0, gloei: 0.85, spiegel: 0, plaat: T.doek(o.px || 512, Math.round((o.px || 512) * h / b / 32) * 32 || 64, function(g, bb, hh){ if (o.vlak){ g.fillStyle = o.vlak; g.fillRect(0, 0, bb, hh); } g.fillStyle = o.kleur || K.inkt; g.textAlign = 'center'; g.textBaseline = 'middle'; var m = hh * (o.vul || 0.78); do { g.font = '700 ' + m + 'px Poppins, sans-serif'; m -= 2; } while (g.measureText(tekst).width > bb * 0.94 && m > 8); g.fillText(tekst, bb / 2, hh * 0.54); }) }); L.push(q); return q; }
    var naam = c.naam.toUpperCase(); bord(naam, 0, 6.55, W + 80.34, 11, 1.7, { kleur: K.room, vlak: K.inkt, px: 1024 }); bord(naam, 0, 6.55, W + 79.66, 11, 1.7, { kleur: K.room, vlak: K.inkt, px: 1024, hoek: PI });
    /* namen op de gevels */
    if (cx >= 5) bord('CLUBHUIS', 27, 4.2, W + 24.05, 4.4, 0.34, { kleur: K.room, vlak: K.inkt, vul: 0.95 }); else if (cx === 2) bord('CLUBHUIS', 27, 3.42, W + 23, 3.4, 0.4, { kleur: K.room, vlak: K.inkt }); else if (cx === 1) bord('CLUBHUIS', 27, 2.85, W + 20.05, 3.2, 0.5, { kleur: K.room, vlak: K.inkt });
    if (cx >= 2) bord('TRAINING', -32, 3.3, W + 24.32, 3.4, 0.42, { kleur: K.room, vlak: K.inkt }); if (cx === 6) bord('TRAININGSHAL', -80, 5, W + 27.3, 11, 1.2, { kleur: K.room, vlak: K.inkt, px: 1024 }); if (n.academie >= 2) bord('ACADEMIE', 64, 3.3, W + (n.academie === 4 ? 23.82 : 23.32), 3.4, 0.42, { kleur: K.room, vlak: K.inkt });
    /* het embleem op het clubhuis vanaf niveau 3 */
    if (cx >= 3) T.svgDoek(C.clubLogo(c, 256), 256).then(function(d){ if (!T.leeft() || mis()) return; var q = T.beeld(cx >= 5 ? { b: 2.6, h: 2.6, nx: 1, ny: 1, pos: [27, 6.3, W + 20.5], plaat: d, gloei: 0.4 } : { b: 1.5, h: 1.5, nx: 1, ny: 1, pos: [27, 4.72, W + 22.25], plaat: d, gloei: 0.4 }); L.push(q); T.vraag(); });
    if (cx === 6) [W + 10.6, W + 27].forEach(function(z){ L.push(T.model(function(h){ var N = 24, i; for (i = 0; i < N; i++){ var a = PI * i / N, e = PI * (i + 1) / N; h.vlak([-Math.cos(a) * 23.8, 0, 0], [-Math.cos(e) * 23.8, 0, 0], [-Math.cos(e) * 23.8, 1.6 + Math.sin(e) * 9.8, 0], [-Math.cos(a) * 23.8, 1.6 + Math.sin(a) * 9.8, 0], '#BFD2FF', [0, 0, 1], 0, 1); } }, { pos: [-80, 0, z], glas: 0.16 })); });
    /* mensen als gezichtjes: ze trainen, zitten op het terras of zijn bij de fysio */
    var kit = C.tenues(c), sp = (c.spelers || []).filter(function(s){ return !(s.academie > nu) && !(s.blessure > nu); }), weg = (c.spelers || []).filter(function(s){ return s.academie > nu; }), ziek = (c.spelers || []).filter(function(s){ return s.blessure > nu; });
    function sip(s, k){ var A2 = window.AVATAR, oud = A2.svg; A2.svg = function(n, m, q, y){ return oud.call(A2, n, m, q, Object.assign({ stemming: 'sip' }, y)); }; try { return C.gezichtTenue(s.naam, 128, k).replace(/<\/svg>\s*$/, '<g transform="translate(17 -20) rotate(-24)"><rect x="-13" y="-5" width="26" height="10" rx="5" fill="#FBF6F1" stroke="#14224C" stroke-width="2"/><path d="M-3 0h6M0 -3v6" stroke="#F26749" stroke-width="2.4" stroke-linecap="round"/></g></svg>'); } finally { A2.svg = oud; } }
    function mens(s, x, v, y, zk){ if (!s) return; L.push(T.schijf({ svg: zk ? sip(s, s.pos === 'KEE' ? kit.keeper : kit.thuis) : C.gezichtTenue(s.naam, 128, s.pos === 'KEE' ? kit.keeper : kit.thuis), x: x, y: y || 0.07, z: W + v, maat: 0.95, ring: s.pos === 'KEE' ? kit.keeper.k1 : kit.thuis.k1, vak: L.vak = (L.vak || 0) + 1 })); }
    [[-34, 44], [-39, 50], [-33.4, 54], [-23, 60.5], [-18, 61.5], [-28, 73.4]].forEach(function(q, i){ mens(sp[(i + 5) % sp.length], q[0], q[1]); }); if (cx >= 2) [[-60, 61.5], [-57, 46]].forEach(function(q, i){ mens(sp[11 + i] || sp[i], q[0], q[1]); });
    (weg.length ? weg.slice(0, 2) : []).forEach(function(s, i){ mens(s, 60 + i * 5, 48.5); }); ziek.slice(0, 2).forEach(function(s, i){ mens(s, (n.medisch > 1 ? 20.4 : 24.4) - i * 2.4, n.medisch > 1 ? 70.4 : 64.4, 0, 1); }); if (cx >= 6) [[-86, 17], [-74, 21]].forEach(function(q, i){ mens(sp[(i + 3) % sp.length], q[0], q[1]); });
    return L;
  }

  return { decor: decor, grond: grond, losse: losse, maatR: maatR, randW: randW, randO: randO, niveaus: niveaus, bouwt: bouwt, wegZ: wegZ, VELD: VELD, V0: V0, V1: V1, R: function(r){ huidigR = r; } };
})();
