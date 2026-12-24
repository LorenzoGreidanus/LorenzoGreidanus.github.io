/* CBW_KAMER: de prijzenkast in 3D (update 2.3), een vitrine met de echte bekers en titels van een club. Pak er een op, draai hem rond en lees wanneer hij gewonnen is.
     CBW_KAMER.openen({ 'in', club, prijzen, wacht, bij, finale(sleutel, prijs), hulde(prijs), klaar })
        prijzen: uit CBW_BEKERS.prijzen(club, dicht). wacht: er is nog een wedstrijd die de leerling niet zag. bij: het id van de prijs die meteen in beeld komt
   Zonder 3D staat er dezelfde kast als tekening; bij minder beweging een stilstaand beeld, met een knop om toch zelf te draaien.
   Nodig: clubbaas-toneel, clubbaas-podium (het venster) en clubbaas-bekers, met clubbaas-prijzen.css */
window.CBW_KAMER = (function(){
  'use strict';
  var TN = window.TONEEL, C = window.CLUBBAAS, D = window.CBW_PODIUM.deel, W = window.CBW_BEKERS, K = TN.K, PI = Math.PI, lerp = TN.lerp, klem = TN.klem, zacht = TN.zacht, doek = TN.doek, SCENE = D.SCENE,
    venster = D.venster, begin = D.begin, staand = D.staand, esc = D.esc, opKleur = D.opKleur, NIS = W.NIS, METAAL = W.METAAL, PLEK = W.PLEK, soortVan = W.soortVan, bekerSvg = W.svg, groep = W.groep, lenteTekenaar = W.lenteTekenaar, logoRond = W.logoRond, omtrek = W.omtrek, oren = W.oren, letters = W.letters;

  var VOLG = ['klassen', 'schaal', 'kerst', 'lente', 'super', 'derby'], NB = 2.7, NH = 1.66, GX = 0.16, GY = 0.34, VOET = 0.5, DIEP = 0.95;
  /* de plekken op een plank, per aantal bekers: altijd gelijk verdeeld en met minstens 10 cm lucht, ook bij takken en oren.
     Zijn het er meer dan drie, dan staan de laatste twee achterin op een hoge trede. [x, y, z, maat] */
  var VP = 0.045, TREDE = 0.56, PLEKKEN = [[], [[0, VP, -0.4, 1.12]], [[-0.66, VP, -0.4, 1.04], [0.66, VP, -0.4, 1.04]], [[0, VP, -0.36, 0.98], [-0.9, VP, -0.42, 0.7], [0.9, VP, -0.42, 0.7]],
    [[-0.46, VP, -0.3, 0.8], [0.46, VP, -0.3, 0.8], [-0.92, TREDE + 0.025, -0.7, 0.68], [0.92, TREDE + 0.025, -0.7, 0.68]], [[0, VP, -0.3, 0.88], [-0.88, VP, -0.3, 0.7], [0.88, VP, -0.3, 0.7], [-0.46, TREDE + 0.025, -0.7, 0.72], [0.46, TREDE + 0.025, -0.7, 0.72]]];
  SCENE.kamer = function(o, smal){
    var club = o.club, prijzen = o.prijzen || [], kol = smal ? 2 : 3, rijen = 6 / kol, volg = smal ? ['schaal', 'klassen', 'kerst', 'lente', 'super', 'derby'] : VOLG;
    var B = kol * NB + (kol + 1) * GX, H = VOET + rijen * (NH + GY) + 0.12, RB = B / 2 + (smal ? 1.7 : 2.7), RH = H + (smal ? 5 : 2.1), nis = volg.map(function(so, i){
      var k = i % kol, r = Math.floor(i / kol), l = prijzen.filter(function(p){ return soortVan(p) === so; }).sort(function(a, b){ return METAAL.indexOf(a.metaal) - METAAL.indexOf(b.metaal) || b.seizoen - a.seizoen || b.t - a.t; });
      return { so: so, x: -B / 2 + GX + NB / 2 + k * (NB + GX), y: VOET + GY + (rijen - 1 - r) * (NH + GY), lijst: l, groepen: [], open: 0 };
    });
    var S = { nis: nis, B: B, H: H, smal: smal, logo: null }, k1 = club.k1, muur = '#F4CDB4', L = null;
    var midden = smal ? [0, H / 2 + 0.5, 0] : [0, H / 2 + 0.38, 0];
    S.begin = smal ? { a: 0, h: 0.05, af: 17.4, doel: midden } : { a: 0, h: 0.06, af: 11.5, doel: midden };
    /* hoe ver je mag draaien: de camera blijft tussen de zijmuren, anders kijk je tegen de achterkant van een muur. Hangt af van de vorm van het scherm */
    S.draai = function(asp){ asp = asp || window.innerWidth / Math.max(1, window.innerHeight); return Math.min(0.52, Math.asin(Math.min(1, (RB - 0.55) / (S.begin.af * 1.06 * Math.max(1, (smal ? 0.46 : 1.72) / asp))))); };
    function kast(h){
      var i, r, z = -DIEP / 2, d = DIEP / 2;
      h.blok(0, 0, z + 0.06, B / 2 - 0.06, VOET - 0.08, d + 0.0, K.inkt); h.blok(0, VOET - 0.08, z + 0.09, B / 2 + 0.07, 0.08, d + 0.03, K.goud);
      h.blok(0, VOET, -DIEP + 0.04, B / 2 - 0.05, H - VOET, 0.04, K.inkt);
      for (i = 0; i <= kol; i++) h.blok(-B / 2 + GX / 2 + i * (NB + GX), VOET, z, GX / 2, H - VOET, d, K.room, 0.5);
      for (i = 0; i < kol; i++) for (r = 0; r <= rijen; r++){ var yy = VOET + r * (NH + GY); h.blok(-B / 2 + GX + NB / 2 + i * (NB + GX), yy, z - 0.02, NB / 2 + 0.005, r === rijen ? 0.12 : GY, d - 0.04, K.room, 0.5); }
      nis.forEach(function(n){ h.blok(n.x, n.y + NH - 0.07, -0.2, NB / 2 - 0.12, 0.045, 0.045, '#FFF1D6', 0.9); if (n.lijst.length > 3) { h.blok(n.x, n.y + 0.02, -0.7, NB / 2 - 0.1, TREDE - 0.02, 0.17, K.wand); h.blok(n.x, n.y + TREDE - 0.04, -0.52, NB / 2 - 0.1, 0.04, 0.012, K.goud); } });
      /* de lijst bovenop, met plek voor het naambord */
      h.blok(0, H, z + 0.05, B / 2 + 0.14, 0.14, d + 0.05, K.room, 0.5); h.blok(0, H + 0.14, z + 0.07, B / 2 + 0.22, 0.07, d + 0.09, K.goud);
    }
    function planten(h){
      [-1, 1].forEach(function(e){ var x = e * (B / 2 + 1.35), zz = 0.1; h.draai(x, 0, zz, [[0, 0], [0.3, 0], [0.4, 0.66], [0.43, 0.7], [0.43, 0.76], [0.37, 0.76], [0.35, 0.68], [0, 0.68]], K.room, 0.22, 28); h.buis([x, 0.6, zz], [x, 1.3, zz], 0.05, K.hout, 0, 0.04, 8); h.bol(x, 1.62, zz, 0.52, 0.62, 0.52, e < 0 ? '#7F9FE8' : '#EDB066', 0.05, 0.15, 18); h.bol(x + 0.26, 1.28, zz + 0.12, 0.32, 0.32, 0.32, e < 0 ? '#94AFEF' : '#F2B97A', 0.05, 0.15, 14); });
    }
    /* de vloer: planken in visgraat zou te druk zijn; gewone brede delen, met een rond kleed in de clubkleur */
    function vloer(g){
      var r = TN.reeks(7), x, z, c = [214, 158, 118]; g.fillStyle = '#D69E76'; g.fillRect(-14, -14, 28, 28);
      for (x = -14; x < 14; x += 0.42){ z = -14 - r() * 3; while (z < 14){ var l = 2 + r() * 2.4, f = 0.93 + r() * 0.13; g.fillStyle = 'rgb(' + c.map(function(q){ return Math.round(Math.min(255, q * f)); }).join() + ')'; g.fillRect(x, z, 0.405, l - 0.02); z += l; } }
      g.save(); g.translate(0, 3.3); g.scale(1, 0.72); [[3.1, K.inkt], [3, k1], [2.55, K.room], [2.48, k1]].forEach(function(q){ g.fillStyle = q[1]; g.beginPath(); g.arc(0, 0, q[0], 0, 2 * PI); g.fill(); }); g.restore();
      var v = g.createLinearGradient(0, 0, 0, 1.1); v.addColorStop(0, 'rgba(32,30,80,.42)'); v.addColorStop(1, 'rgba(32,30,80,0)'); g.fillStyle = v; g.fillRect(-B / 2 - 0.1, 0, B + 0.2, 1.1);
    }
    function schil(h){ var z = -DIEP - 0.24, V = 12.5;
      h.vlak([-RB, 0, z], [RB, 0, z], [RB, RH, z], [-RB, RH, z], muur, [0, 0, 1], 0.2); [-1, 1].forEach(function(e){ h.vlak([e * RB, 0, z], [e * RB, 0, V], [e * RB, RH, V], [e * RB, RH, z], h.maal(muur, 0.97), [-e, 0, 0], 0.55);
        h.blok(e * (RB - 0.04), 0, V / 2, 0.04, 1.15, V / 2 - z, K.room, 0.5); h.blok(e * (RB - 0.07), 1.15, V / 2, 0.07, 0.08, V / 2 - z, K.goud); h.blok(e * (RB - 0.08), 0, V / 2, 0.08, 0.16, V / 2 - z, K.inkt); });
      h.blok(0, 0, z + 0.04, RB - 0.09, 1.15, 0.04, K.room, 0.5); h.blok(0, 1.15, z + 0.07, RB - 0.15, 0.08, 0.07, K.goud); h.blok(0, 0, z + 0.08, RB - 0.17, 0.16, 0.08, K.inkt);
      h.vlak([-RB, RH, z], [RB, RH, z], [RB, RH, V], [-RB, RH, V], '#FBE9DC', [0, -1, 0], 0.2);
    }
    function nisPlaat(n){ return doek(512, 320, function(g, b, h){
      var v = g.createRadialGradient(b / 2, 20, 20, b / 2, h * 0.45, b * 0.62); v.addColorStop(0, '#5C74D6'); v.addColorStop(0.45, '#2E4196'); v.addColorStop(1, '#162250'); g.fillStyle = v; g.fillRect(0, 0, b, h);
      [-0.32, 0, 0.32].forEach(function(e){ var x = b * (0.5 + e), c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, 'rgba(255,220,160,.42)'); c.addColorStop(1, 'rgba(255,214,148,.04)'); g.fillStyle = c; g.beginPath(); g.moveTo(x - 14, 0); g.lineTo(x + 14, 0); g.lineTo(x + 78, h); g.lineTo(x - 78, h); g.fill(); });
      if (!n.lijst.length){ /* een lege plek: de omtrek van wat hier komt */ var f = 200; g.save(); g.translate(b / 2, h - 34); g.lineJoin = 'round'; g.lineCap = 'round'; var p = new Path2D(omtrek(n.so, f)), q = new Path2D(oren(n.so, f)); g.shadowColor = 'rgba(255,214,148,.9)'; g.shadowBlur = 22; g.fillStyle = 'rgba(255,222,170,.2)'; g.fill(p); g.shadowBlur = 8; g.strokeStyle = '#FFDFA8'; g.lineWidth = 3.4; g.setLineDash([9, 8]); g.stroke(p); g.stroke(q); g.restore(); }
    }); }
    function vloerPlaat(){ return doek(256, 128, function(g, b, h){ g.fillStyle = '#1B2A66'; g.fillRect(0, 0, b, h); [0.2, 0.5, 0.8].forEach(function(e){ g.save(); g.translate(b * e, h * 0.5); g.scale(1, 0.8); var v = g.createRadialGradient(0, 0, 4, 0, 0, 58); v.addColorStop(0, 'rgba(255,214,148,.6)'); v.addColorStop(1, 'rgba(255,214,148,0)'); g.fillStyle = v; g.fillRect(-60, -80, 120, 160); g.restore(); }); }); }
    function bordje(n){ return doek(1024, 128, function(g, b, h){ var v = g.createLinearGradient(0, 0, b, h); v.addColorStop(0, '#E0A24A'); v.addColorStop(0.45, '#FFE4AE'); v.addColorStop(1, '#D9953C'); g.fillStyle = K.inkt; g.fillRect(0, 0, b, h); g.fillStyle = v; g.fillRect(6, 6, b - 12, h - 12); g.fillStyle = K.inkt; var a = n.lijst.length; letters(g, NIS[n.so][0] + (a > 1 ? '  ' + a + ' x' : ''), b / 2, h / 2 + 5, 74, b - 60); }); }
    function lijst3(T, x, y, z, hoek, b, h2, svg){ T.model(function(h){ h.blok(0, -h2 / 2, 0, b / 2, h2, 0.05, K.inkt); h.blok(0, -h2 / 2 + 0.07, 0.03, b / 2 - 0.07, h2 - 0.14, 0.045, K.room); }, { pos: [x, y, z], hoek: hoek }); var q = T.beeld({ b: b - 0.4, h: h2 - 0.4, nx: 2, ny: 2, pos: [x + Math.sin(hoek) * 0.1, y, z + Math.cos(hoek) * 0.1], hoek: hoek }); T.svgDoek(svg, 512, Math.round(512 * (h2 - 0.4) / (b - 0.4))).then(function(c){ if (T.leeft()) q.verf(c); }); }
    function modellen(T){
      S.T = T; /* onthoud alles wat bij de kast hoort: zonder videokaart verdwijnt dat achter een stilstaand beeld zolang je een beker draait */
      var M0 = T.model, B0 = T.beeld; S.vast = []; T.model = function(f, x){ var q = M0(f, x); S.vast.push(q); return q; }; T.beeld = function(x){ var q = B0(x); S.vast.push(q); return q; }; T.naTeken(function(B){ S.B = B; });
      T.model(schil); T.model(kast); if (!smal) T.model(planten);
      /* het licht van de vitrine op de muur, met een zachte schaduw vlak naast de kast */
      T.beeld({ b: 2 * RB - 0.1, h: RH - 1.3, nx: 2, ny: 2, pos: [0, 1.27 + (RH - 1.3) / 2, -DIEP - 0.17], gloei: 0.75, plaat: doek(1024, 512, function(g, b, h){ var f = b / (2 * RB), bx = b / 2 - B / 2 * f, top = (RH - H + 0.35) * f, v; g.fillStyle = '#F0C6AC'; g.fillRect(0, 0, b, h); g.save(); g.translate(b / 2, h * 0.42); g.scale(1, 0.62); v = g.createRadialGradient(0, 0, 60, 0, 0, b * 0.62); v.addColorStop(0, '#FFE6CB'); v.addColorStop(0.55, '#FADABF'); v.addColorStop(1, 'rgba(240,198,172,0)'); g.fillStyle = v; g.fillRect(-b, -b, 2 * b, 2 * b); g.restore(); g.shadowColor = 'rgba(96,52,60,.5)'; g.shadowBlur = 34; g.shadowOffsetY = 12; g.fillStyle = '#C99C8C'; g.fillRect(bx - 4, top, b - 2 * bx + 8, h); }) }); T.schaduw({ x: -B / 2 - 1.35, y: 0, z: 0.1, rx: 0.75, rz: 0.65, k: smal ? 0 : 0.9 }); T.schaduw({ x: B / 2 + 1.35, y: 0, z: 0.1, rx: 0.75, rz: 0.65, k: smal ? 0 : 0.9 });
      L = lenteTekenaar(T, prijzen.some(function(p){ return soortVan(p) === 'lente'; })); S.L = L; var vp = vloerPlaat();
      var glasM = function(e){ return function(h){ h.vlak([0, 0.03, 0], [e * (NB / 2 - 0.02), 0.03, 0], [e * (NB / 2 - 0.02), NH - 0.03, 0], [0, NH - 0.03, 0], '#E4ECFF', [0, 0, 1]); }; };
      var raamM = function(e){ return function(h){ var b = NB / 4 + 0.001; [0.015, NH - 0.045].forEach(function(y){ h.blok(e * b, y, 0, b, 0.03, 0.016, K.goud); }); h.blok(e * 0.015, 0.045, 0, 0.015, NH - 0.09, 0.016, K.goud); }; };
      nis.forEach(function(n){
        T.beeld({ b: NB, h: NH, nx: 2, ny: 2, pos: [n.x, n.y + NH / 2, -DIEP + 0.1], gloei: 1, plaat: nisPlaat(n) }); T.beeld({ b: NB, h: DIEP - 0.1, nx: 2, ny: 2, pos: [n.x, n.y + 0.035, -DIEP / 2 - 0.02], kantel: -PI / 2, gloei: 1, plaat: vp });
        T.beeld({ b: NB * 0.78, h: NB * 0.78 / 8, nx: 2, ny: 2, pos: [n.x, n.y - GY / 2, 0.0], gloei: 0.5, plaat: bordje(n) });
        n.deur = [-1, 1].map(function(e){ var opt = { pos: [n.x + e * NB / 2, n.y, 0.03] }; return { e: e, l: [T.model(raamM(-e), Object.assign({}, opt)), T.model(glasM(-e), Object.assign({ glas: 0.07 }, opt))] }; });
        n.lijst.slice(0, 5).forEach(function(p, i){ var q = PLEKKEN[Math.min(5, n.lijst.length)][i], g = groep(T, p, L, naamPlaat(p), S.logo); g.plek = [n.x + q[0], n.y + q[1], q[2]]; g.m0 = q[3]; g.a0 = -q[0] * 0.18; g.zet(g.plek, g.a0, g.m0); n.groepen.push(g); T.schaduw({ x: g.plek[0], y: g.plek[1], z: g.plek[2], rx: 0.4 * q[3], rz: 0.32 * q[3], k: 0.95 });
          T.doel({ id: p.id, naam: p.titel, bol: [g.plek[0], g.plek[1] + 0.55 * q[3], g.plek[2], 0.5 * q[3]], opHeet: function(aan){ g.items.forEach(function(x){ x.licht = aan ? 1 : 0; }); }, doe: function(){ if (S.kies) S.kies(p, n); } }); });
        T.doel({ id: n.so, naam: NIS[n.so][0], doos: [[n.x - NB / 2, n.y - GY, -DIEP], [n.x + NB / 2, n.y + NH, -DIEP + 0.05]], doe: function(){ if (S.kies) S.kies(n.lijst[0], n); } });
      });
      /* houd je een beker vast, dan wordt de kast erachter donkerder */
      S.sluier = T.model(function(h){ h.vlak([-9, -9, 0], [9, -9, 0], [9, 9, 0], [-9, 9, 0], '#0C1538', [0, 0, 1]); }, { pos: [0, 2, 1.45], glas: 0.01, zicht: false });
      /* het naambord en het embleem boven de kast */
      var bb = smal ? 4.6 : 5.4; T.model(function(h){ h.blok(0, 0, 0, bb / 2, 0.68, 0.06, K.inkt); }, { pos: [0, H + 0.21, -0.3] });
      T.beeld({ b: bb - 0.12, h: 0.56, nx: 2, ny: 2, pos: [0, H + 0.55, -0.232], gloei: 0.6, plaat: doek(1024, 128, function(g, b, h){ g.fillStyle = k1; g.fillRect(0, 0, b, h); g.fillStyle = opKleur(k1); letters(g, 'De prijzen van ' + club.naam, b / 2, h / 2 + 5, 74, b - 70); }) });
      if (!smal){ lijst3(T, -RB + 0.13, 2.75, 3.1, PI / 2, 1.9, 2.1, C.tenueSvg(C.tenues(club).thuis, 256, { logo: club, nr: 10 })); lijst3(T, RB - 0.13, 2.75, 3.1, -PI / 2, 1.9, 2.1, C.tenueSvg(C.tenues(club).uit, 256, { logo: club, nr: 10 })); }
    }
    S.vries = function(g){
      var T = S.T, B = S.B, c = B && B.c; if (S.ijs || !B || !g) return; var d = 0, i, k = T.cam(), h = [0, 1, 2].reduce(function(s, j){ return s + Math.abs(k.d[j] - S.kijk.doel[j]); }, Math.abs(k.af - S.kijk.af)); if (h > 0.05) return;
      g.toon(false); T.teken(); B = S.B; c = B.c; var pl = doek(B.W, B.H, function(x){ x.drawImage(T.cv, 0, 0); }), D = [0, 1, 2].reduce(function(s, j){ return s + (g.pos[j] - c.oog[j]) * c.f[j]; }, 0) + 1.3, hw = D * B.W / 2 / c.fl, hh = D * B.H / 2 / c.fl; g.toon(true);
      S.uit = S.vast.filter(function(q){ return q.zicht && g.items.indexOf(q) < 0; }); S.nis.forEach(function(n){ n.groepen.forEach(function(x){ if (x !== g && x.zicht){ x.toon(false); S.uit.push(x); } }); }); S.uit.forEach(function(q){ if (!q.toon) q.zicht = false; });
      S.ijs = T.beeld({ nx: 1, ny: 1, gloei: 1, plaat: pl, vorm: function(u, v){ return [0, 1, 2].map(function(j){ return c.oog[j] + c.f[j] * D + c.r[j] * (u - 0.5) * 2 * hw + c.u[j] * (0.5 - v) * 2 * hh; }); } }); T.kwaliteit(1);
    };
    S.dooi = function(){ if (!S.ijs) return; S.T.kwaliteit(4); S.ijs.weg(); S.vast.splice(S.vast.indexOf(S.ijs), 1); S.ijs = null; S.uit.forEach(function(q){ if (q.toon) q.toon(true); else q.zicht = true; }); S.T.vraag(); };
    S.deur = function(n, f){ n.open = f; n.deur.forEach(function(d){ d.l.forEach(function(q){ q.hoek = d.e * f * 1.95; }); }); S.T.vraag(); };
    S.dim = function(f){ if (S.sluier){ S.sluier.glas = Math.max(0.01, f * 0.66); S.sluier.zicht = f > 0.01; S.sluier.f = f; } };
    S.opt = { binnen: true, R: 13, schaduw: 8, grondKleur: K.tegel, mist: [60, 80], label: 'De prijzenkast van ' + club.naam + '. ' + (prijzen.length ? prijzen.length + (prijzen.length === 1 ? ' prijs' : ' prijzen') + ' achter glas.' : 'Zes plekken wachten op de eerste prijs.'), cam: Object.assign({ breed: smal ? 0.46 : 1.72, fov: smal ? 0.62 : 0.52, hMin: -0.05, hMax: 0.42, aMin: -S.draai(), aMax: S.draai(), zMin: 0.42, zMax: 1.06 }, S.begin), grond: vloer, modellen: modellen, wapper: 0 };
    S.eind = function(){};
    return S;
  };
  function naamPlaat(p){ return p.soort === 'schaal' ? 'Seizoen ' + p.seizoen : p.datum ? p.datum : 'Seizoen ' + p.seizoen; }

  function openen(o){
    var prijzen = o.prijzen || [], leeg = !prijzen.length, V = venster(o, 'Prijzenkast', 'pd-kamer', '<header class="pd-kop"><button type="button" class="pd-knop pd-terug" data-d="sluit"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Terug</button><div><h2>Prijzenkast</h2><p>' + (leeg ? 'Zes plekken wachten op je eerste prijs.' : prijzen.length + (prijzen.length === 1 ? ' prijs' : ' prijzen') + '. Pak er een op om hem van dichtbij te zien.') + (o.wacht ? ' Je laatste wedstrijd heb je nog niet gezien. Wat die opleverde, staat hier daarna.' : '') + '</p></div><button type="button" class="pd-knop" data-d="draaien" hidden>Zelf draaien</button></header><section class="pd-kaart" aria-live="polite" hidden></section><nav class="pd-strook" aria-label="De planken"></nav>');
    var kaart = V.$('.pd-kaart'), strook = V.$('.pd-strook'), S = null, T = null, dwing = false, vast = null, spin = 0, bezig = false, wasSmal;
    function rij(so){ return prijzen.filter(function(p){ return soortVan(p) === so; }).sort(function(a, b){ return METAAL.indexOf(a.metaal) - METAAL.indexOf(b.metaal) || b.t - a.t; }); }
    strook.innerHTML = VOLG.map(function(so){ var n = rij(so).length; return '<button type="button" data-d="plank" data-so="' + so + '">' + NIS[so][0] + (n ? ' <b>' + n + '</b>' : '<span class="pd-stil"> nog leeg</span>') + '</button>'; }).join('');
    function maak(){
      wasSmal = staand(V); S = null; vast = null; T = null; V.el.classList.remove('is-vast');
      Promise.resolve(window.CB3D && TN.kan() ? logoRond(o.club) : null).then(function(l){ if (!V.open()) return; var s = SCENE.kamer(o, wasSmal); s.logo = l; s.kies = kies; s.opt.dwing = dwing;
        s.opt.sleep = function(dx, dy){ if (!vast) return false; if (T && T.software && vast.los) S.vries(vast); vast.hoek += dx * 0.011; vast.kantel = klem(vast.kantel + dy * 0.007, -0.35, 0.75); spin = spin * 0.5 + dx * 0.011 * 30; vast.vrij(); return true; };
        s.opt.sleepBegin = function(){ spin = 0; if (vast) vast.wil = null; }; s.opt.naast = function(){ if (vast) terug(); };
        s.opt.tik = function(dt, tijd, t){ if (t && t.cv.clientHeight){ var g = s.draai(t.cv.clientWidth / t.cv.clientHeight); t.grenzen.aMin = -g; t.grenzen.aMax = g; } if (!vast || !vast.los) return false; if (vast.wil != null){ var d = vast.wil - vast.hoek; if (Math.abs(d) < 0.004){ vast.hoek = vast.wil; vast.wil = null; } else vast.hoek += d * (1 - Math.exp(-dt * 6)); vast.vrij(); return true; } if (Math.abs(spin) > 0.05){ vast.hoek += spin * dt; spin *= Math.exp(-dt * 2.4); vast.vrij(); return true; } return false; };
        S = s; begin(V, s.opt, function(t){ T = t; if (V.bij) kies(V.bij); V.bij = null; }, platBeeld); });
    }
    /* zonder 3D: dezelfde kast als gewone tekening */
    function platBeeld(vak){ vak.innerHTML = '<div class="pd-kast">' + VOLG.map(function(so){ var l = rij(so); return '<button type="button" data-d="plank" data-so="' + so + '" class="' + (l.length ? '' : 'leeg') + '"><span>' + (l.length ? l.slice(0, 3).map(function(p, i){ return bekerSvg(so, p.metaal, i ? 90 : 130); }).join('') : bekerSvg(so, 'zilver', 120)) + '</span><b>' + NIS[so][0] + (l.length > 1 ? ' ' + l.length + ' x' : '') + '</b></button>'; }).join('') + '</div>'; }
    /* waar de beker hangt als je hem vasthoudt: naast of boven de kaart */
    function plekVast(n){ return [n.x * 0.35, S.smal ? S.H * 0.55 : 2.35, 2.5]; }
    function kies(p, n){ if (bezig) return; toonKaart(p, n && n.so || soortVan(p)); if (!T || T.plat) return; S.dooi(); if (!n) n = S.nis.filter(function(x){ return x.so === soortVan(p); })[0];
      if (vast) weer(vast, true); if (!p){ licht(); V.el.classList.remove('is-vast'); T.naar({ a: 0, h: 0.05, af: S.smal ? 9 : 6.2, z: 1, doel: [n.x + (S.smal ? 0 : 0.7), n.y + (S.smal ? -0.5 : 0.75), 0] }, 4); return; }
      var g = n.groepen.filter(function(x){ return x.p === p; })[0], extra = !g; if (extra){ g = groep(T, p, S.L, naamPlaat(p), S.logo); g.plek = [n.x, n.y + 0.36, -0.66]; g.m0 = 0.6; g.a0 = 0; g.extra = true; }
      var pv = plekVast(n), mv = p.soort === 'schaal' ? 1.12 : 1.05; g.los = false; g.n = n; g.wil = null; spin = 0; vast = g; V.el.classList.add('is-vast'); g.vrij = function(){ g.zet(g.pos, g.hoek, g.maat, g.kantel); };
      S.kijk = { a: 0, h: 0.09, af: S.smal ? 5.6 : 4.1, z: 1, doel: [pv[0] + (S.smal ? 0 : 0.72), pv[1] + (S.smal ? -0.22 : 0.5), pv[2]] }; T.naar(S.kijk, 4.5);
      var o0 = n.open, d0 = S.sluier.f || 0; T.anim(0.7, function(f){ if (vast === g) S.dim(lerp(d0, 1, zacht(f))); }); T.anim(0.45, function(f){ if (vast === g) S.deur(n, lerp(o0, 1, zacht(f))); });
      T.anim(1.05, function(f){ if (vast !== g) return; reis(g, f, pv, mv); }, function(){ if (vast === g){ g.los = true; g.pos = pv; g.maat = mv; g.hoek = 2 * PI - 0.12; g.hoek -= 2 * PI; g.vrij(); } }, T.stil ? 0 : 0.28);
    }
    /* eerst recht naar voren uit de kast, dan pas opzij */
    function reis(g, f, pv, mv){ var a = zacht(klem(f / 0.45, 0, 1)), b = zacht(klem((f - 0.25) / 0.75, 0, 1)), z = lerp(lerp(g.plek[2], 0.75, a), pv[2], b); g.zet([lerp(g.plek[0], pv[0], b), lerp(g.plek[1] + a * 0.05, pv[1], b), z], lerp(g.a0, 2 * PI - 0.12, zacht(f)), lerp(g.m0, mv, b), 0); }
    function weer(g, snel){
      var p0 = g.pos.slice(), h0 = g.hoek % (2 * PI), m0 = g.maat, k0 = g.kantel, n = g.n; g.los = false; vast = null; if (h0 > PI) h0 -= 2 * PI; if (h0 < -PI) h0 += 2 * PI;
      T.anim(snel ? 0.55 : 0.8, function(f){ var a = zacht(klem(f / 0.7, 0, 1)), b = zacht(klem((f - 0.6) / 0.4, 0, 1)); if (g.dood) return; g.zet([lerp(p0[0], g.plek[0], a), lerp(p0[1], g.plek[1] + 0.05 * (1 - b), a), lerp(lerp(p0[2], 0.75, a), g.plek[2], b)], lerp(h0, g.a0, a), lerp(m0, g.m0, a), lerp(k0, 0, a)); }, function(){ if (g.extra) g.weg(); });
      T.anim(0.45, function(f){ if (!vast || vast.n !== n) S.deur(n, 1 - zacht(f)); }, null, T.stil ? 0 : snel ? 0.5 : 0.75);
    }
    function licht(){ var d0 = S && S.sluier && S.sluier.f || 0; if (d0) T.anim(0.6, function(f){ if (!vast) S.dim(d0 * (1 - f)); }); }
    function terug(){ var was = !kaart.hidden; if (S && S.dooi && T && !T.plat) S.dooi(); if (vast){ weer(vast); licht(); } kaart.hidden = true; V.el.classList.remove('is-vast', 'is-kaart'); if (T && !T.plat) T.doe('begin'); if (was && kaart.contains(document.activeElement) || document.activeElement === document.body) (T && T.cv || strook.firstChild).focus({ preventScroll: true }); return was; }
    function toonKaart(p, so){
      var i = prijzen.indexOf(p), h; V.kaartPrijs = p;
      if (p) h = '<p class="pd-metaal ' + p.metaal + '">' + PLEK[p.plek] + '</p><h3>' + esc(p.titel) + '</h3><p>' + (p.datum ? (p.plek > 1 ? 'Gespeeld' : 'Gewonnen') + ' op <b>' + esc(p.datum) + '</b>, in seizoen&nbsp;' + p.seizoen + '.' : p.soort === 'derby' ? 'Hij staat bij jou zolang je de volgende derby niet verliest.' : (p.plek > 1 ? 'Behaald' : 'Gewonnen') + ' in <b>seizoen&nbsp;' + p.seizoen + '</b>, over alle speelrondes samen.') + '</p>' +
        (p.finale && o.finale ? '<button type="button" class="pd-knop pd-hoofd" data-d="finale">' + (p.plek === 3 ? 'Kijk de troostfinale terug' : 'Kijk de finale terug') + '</button>' : '') + (o.hulde && p.plek === 1 && p.soort !== 'derby' ? '<button type="button" class="pd-knop" data-d="hulde">Bekijk de huldiging</button>' : '') + '<div class="pd-blader"><button type="button" class="pd-knop" data-d="vorige" aria-label="Vorige prijs">Vorige</button><span>' + (i + 1) + ' van ' + prijzen.length + '</span><button type="button" class="pd-knop" data-d="volgende" aria-label="Volgende prijs">Volgende</button></div><p class="pd-hulp">Sleep om te draaien, of gebruik de pijltjes.</p><button type="button" class="pd-knop" data-d="terug">Zet terug</button>';
      else h = '<p class="pd-metaal leeg">Nog leeg</p><h3>' + NIS[so][0] + '</h3><p>' + NIS[so][1] + '</p><button type="button" class="pd-knop" data-d="terug">Terug naar de kast</button>';
      kaart.innerHTML = (V.el.classList.contains('is-plat') ? '<div class="pd-los">' + bekerSvg(so, p ? p.metaal : 'zilver', 150) + '</div>' : '') + h; kaart.hidden = false; V.el.classList.add('is-kaart'); if (prijzen.length < 2) [].forEach.call(kaart.querySelectorAll('.pd-blader'), function(x){ x.remove(); });
      var b = kaart.querySelector('[data-d=' + (V.focus || 'terug') + ']') || kaart.querySelector('button'); V.focus = null; b.focus({ preventScroll: true });
    }
    function stap(d){ var i = prijzen.indexOf(V.kaartPrijs); V.focus = d > 0 ? 'volgende' : 'vorige'; kies(prijzen[(i + d + prijzen.length) % prijzen.length]); }
    /* minder beweging: eerst een stilstaand beeld; wie zelf wil draaien, zet dat zelf aan. Alles springt dan meteen naar zijn plek */
    V.platKlaar = function(r){ if (r === 'rustig') V.$('[data-d=draaien]').hidden = false; if (V.bij) kies(V.bij); V.bij = null; };
    Object.assign(V.doe, { terug: terug, draaien: function(b){ dwing = true; b.hidden = true; kaart.hidden = true; V.el.classList.remove('is-kaart', 'is-plat', 'is-prent'); V.T.weg(); maak(); V.$('[data-d=sluit]').focus(); }, vorige: function(){ stap(-1); }, volgende: function(){ stap(1); }, finale: function(){ o.finale(V.kaartPrijs.finale, V.kaartPrijs); }, hulde: function(){ o.hulde(V.kaartPrijs); }, plank: function(b){ var so = b.dataset.so, l = rij(so), n = S && S.nis.filter(function(x){ return x.so === so; })[0]; kies(n ? n.lijst[0] : l[0], n || { so: so }); } });
    V.terug = function(){ if (kaart.hidden) return false; terug(); return true; };
    ['wheel', 'keydown'].forEach(function(w){ V.el.addEventListener(w, function(e){ if (S && S.ijs && (w === 'wheel' || /^([-+=]|Home)$/.test(e.key))) S.dooi(); }, true); });
    V.toets = function(e){ var d = { ArrowLeft: -0.4, ArrowRight: 0.4 }[e.key], k = { ArrowUp: -0.15, ArrowDown: 0.15 }[e.key]; if (!vast || !vast.los || !d && !k) return false; if (T.software) S.vries(vast); if (d) vast.wil = (vast.wil == null ? vast.hoek : vast.wil) + d; if (k) vast.kantel = klem(vast.kantel + k, -0.35, 0.75); vast.vrij(); T.vraag(); return true; };
    V.wissel = function(){ if (V.T && !V.T.plat && staand(V) !== wasSmal){ kaart.hidden = true; V.el.classList.remove('is-kaart'); V.T.weg(); maak(); } };
    if (o.bij){ var bij = prijzen.filter(function(p){ return p.id === o.bij; })[0]; if (bij) V.bij = bij; }
    maak(); V.S = function(){ return S; }; V.kies = kies; V.vast = function(){ return vast; }; return V;
  }
  return { openen: openen };
})();
