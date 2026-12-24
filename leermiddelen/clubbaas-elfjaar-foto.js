/* CBELFFOTO: de elftalfoto van het Elftal van het jaar (update 2.4): elf spelers van elf clubs, elk in het tenue van zijn eigen club, met de speler van het
   jaar midden voor. clubbaas-elfjaar.js laadt dit bestand.
     CBELFFOTO.rijen(win)          wie staat waar: { achter: [q x 6], voor: [q x 5] }. win: per plek (q, 0 tot en met 10, volgorde van de 4-3-3) de winnaar of null
     CBELFFOTO.plat(win)           Promise van een canvas van 1920 bij 1080, zonder 3D: het lege stadion als plaatje (beeld/clubbaas-elfjaar.webp) met de gezichtjes erop
     CBELFFOTO.echt(win)           hetzelfde in 3D, of null als dat niet gaat. Nodig: clubbaas-3d.js, clubbaas-toneel.js en clubbaas-doek.js
     CBELFFOTO.bordjes(win)        de namen met hun plek op de foto: [{ q, x, y (0 tot 1), soort: 'achter', 'voor' of 'top', naam, club }]
     CBELFFOTO.a4(win, foto, jaar) de foto met alle namen eronder, liggend A4, om te printen
   Een winnaar: { naam, kit: { k1, k2, patroon } of null (gestopte club), club (naam of ''), ster, blij: svg }. Allebei de foto's hebben dezelfde maten. */
window.CBELFFOTO = (function(){
  'use strict';
  var C = window.CLUBBAAS, W = 1920, H = 1080, INKT = '#14224C', ROOM = '#FBF6F1', OKER = '#EA9836', LICHT = '#83A5F2';
  /* de plekken op de foto, gemeten op het beeld in 3D: midden en straal van de schijf, en waar het bordje komt */
  var PA = [[278, 254], [524, 508], [773, 735], [1147, 1187], [1395, 1412], [1642, 1666]], PV = [[337, 321], [649, 640], [960, 960], [1271, 1280], [1583, 1599]];
  function doek(b, h){ var c = document.createElement('canvas'); c.width = b; c.height = h; return c; }
  /* de speler van het jaar staat midden voor. Is dat niet de aanvallende middenvelder, dan neemt die zijn plek in */
  function rijen(win){
    var a = [1, 2, 0, 3, 4, 5], v = [10, 9, 7, 8, 6], s = 7; win.forEach(function(w, q){ if (w && w.ster) s = q; });
    if (s !== 7){ var i = a.indexOf(s); if (i >= 0) a[i] = 7; else v[v.indexOf(s)] = 7; v[2] = s; }
    return { achter: a, voor: v };
  }
  /* past de naam niet, dan de eerste letter van de voornaam, en anders alleen de achternaam */
  function kort(n, max){ if (n.length <= max) return n; var i = n.indexOf(' '), r = n.slice(i + 1); return i < 0 ? n : r.length + 3 <= max ? n.charAt(0) + '. ' + r : r; }
  function bordjes(win){
    var R = rijen(win), uit = [], zet = function(q, x, y, soort, max){ var w = win[q]; if (w) uit.push({ q: q, x: x / W, y: y / H, soort: soort, naam: kort(w.naam, max), club: w.club || '' }); };
    R.achter.forEach(function(q, i){ zet(q, PA[i][1], 627, 'achter', 15); }); R.voor.forEach(function(q, i){ if (i === 2) zet(q, 960, 888, 'top', 19); else zet(q, PV[i][1], 921, 'voor', 19); });
    return uit;
  }
  function plaatje(svg, m){ return new Promise(function(goed){ var i = new Image(); i.onload = function(){ goed(i); }; i.onerror = function(){ goed(null); }; i.src = /^</.test(svg) ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent((/xmlns=/.test(svg) ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')).replace(/width="\d+"/, 'width="' + m + '"').replace(/height="\d+"/, 'height="' + m + '"')) : svg; }); }
  function mix(k, f){ var n = parseInt(k.slice(1), 16), d = f > 0 ? 255 : 0, g = Math.abs(f); return 'rgb(' + [16, 8, 0].map(function(s){ var v = n >> s & 255; return Math.round(v + (d - v) * g); }).join(',') + ')'; }

  /* ---------- zonder 3D ---------- */
  function plat(win){
    var R = rijen(win), c = doek(W, H), g = c.getContext('2d'), l = R.achter.map(function(q, i){ return [win[q], PA[i][0], 521, 93]; }).concat(R.voor.map(function(q, i){ return [win[q], PV[i][0], i === 2 ? 736 : 801, i === 2 ? 126 : 107]; })).filter(function(e){ return e[0]; });
    return Promise.all([plaatje('beeld/clubbaas-elfjaar.webp')].concat(l.map(function(e){ return plaatje(e[0].blij, 320); }))).then(function(p){
      if (p[0]) g.drawImage(p[0], 0, 0, W, H);
      else { g.fillStyle = '#0E1838'; g.fillRect(0, 0, W, H); g.fillStyle = '#204ECF'; g.fillRect(0, H * 0.68, W, H * 0.32); g.fillStyle = INKT; g.fillRect(92, 614, 1736, 268); g.fillStyle = ROOM; g.fillRect(80, 612, 1760, 18); g.fillStyle = OKER; g.fillRect(785, 880, 350, 46);
        g.textAlign = 'center'; g.font = '700 96px Poppins, sans-serif'; g.fillText('Elftal van het jaar', W / 2, 300); }
      l.forEach(function(e, i){
        var x = e[1], y = e[2], r = e[3], k = e[0].ster ? OKER : (e[0].kit && e[0].kit.k1) || LICHT, v;
        g.fillStyle = 'rgba(11,16,54,.32)'; g.beginPath(); g.ellipse(x, y + r * 0.98, r * 0.95, r * 0.13, 0, 0, 7); g.fill();
        v = g.createLinearGradient(x - r, y - r, x + r, y + r); v.addColorStop(0, mix(k, 0.3)); v.addColorStop(0.5, k); v.addColorStop(1, mix(k, -0.35)); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = mix(k, -0.28); g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); g.fill(); g.fillStyle = k; g.beginPath(); g.arc(x, y + r * 0.02, r * 0.83, 0, 7); g.fill();
        if (p[i + 1]) g.drawImage(p[i + 1], x - r * 0.84, y - r * 0.84, r * 1.68, r * 1.68);
      });
      return c;
    });
  }

  /* ---------- in 3D ---------- */
  var club = null;
  /* een stadion van niemand: in de merkkleuren, zonder clubnaam */
  function stadion(){ return club || (club = { naam: 'ELFTAL', k1: '#204ECF', k2: LICHT, patroon: 'schuin', logo: 'ster', vorm: 'schild', letters: '', tenues: { thuis: { k1: '#204ECF', k2: ROOM, patroon: 'schuin' } }, bezit: [], stadionNaam: '', stoelen: 'club', stadion: 7, complex: 6, medisch: 1, academie: 1, fans: 18000, spelers: [], basis: [], bekers: [], geschiedenis: [], ster: { st: 'boog', kl: 'goud', nee: [] } }); }
  function echt(win){
    var TN = window.TONEEL, D = window.CBW_DOEK; if (!TN || !D || !TN.kan()) return Promise.resolve(null);
    var K = TN.K, Z = -12, BH = 3.05, bb = 9.9, RUG = [-8.05, -5.15, -2.2, 2.2, 5.15, 8.05], R = rijen(win), cl = stadion();
    var x = D.keur({ doek: { tekst: 'Elftal van het jaar', k1: INKT, k2: '#1D3270', kl: ROOM, patroon: 'stralen', letter: 'strak', emb: 'geen' }, sjaal: { k1: '#F26749', k2: ROOM, kl: INKT, patroon: 'blokken', tekst: 'geen', emb: 'nee' } }, cl);
    var t = { label: 'De elftalfoto', stadion: cl, klein: true, avond: true, schaduw: 60, beweeg: false, zonderBomen: true, cam: { fov: 0.5 },
      modellen: function(T){
        T.model(function(h){ h.blok(0, 0, Z - 2.1, bb, BH - 0.16, 1.15, K.wand); h.blok(0, BH - 0.16, Z - 2.1, bb + 0.12, 0.16, 1.27, K.room); h.blok(0, 0, Z - 0.93, bb - 0.18, 0.12, 0.05, K.inkt); }); T.schaduw({ x: 0, z: Z - 1.7, rx: bb * 1.22, rz: 2.4, k: 0.95 });
        T.model(function(h){ h.blok(0, 0, Z + 1, 1.75, 0.4, 0.95, K.oker, 0.5); h.blok(0, 0.4, Z + 1, 1.85, 0.1, 1.05, K.room); }); T.schaduw({ x: 0, z: Z + 1.2, rx: 2.4, rz: 1.6, k: 1 });
        R.achter.forEach(function(q, i){ var s = win[q]; if (s) T.schijf({ svg: s.blij, x: RUG[i], y: BH, z: Z - 1.75, maat: 1.08, ring: s.kit ? s.kit.k1 : LICHT, kijk: 0, schaduw: 0.8 }); });
        R.voor.forEach(function(q, i){ var s = win[q], m = i === 2; if (s) T.schijf({ svg: s.blij, x: (i - 2) * 3.3, y: m ? 0.5 : 0, z: m ? Z + 1.05 : Z + 0.75, maat: m ? 1.32 : 1.12, ring: m && s.ster ? OKER : s.kit ? s.kit.k1 : LICHT, kijk: 0 }); });
        D.hang(T, cl, x, { ver: 1 });
      },
      prentKlaar: function(T){ T.film(1, function(){ return { oog: [0, 3.5, 11.2], doel: [0, 3.9, -12], fov: 0.5, breed: 1.7 }; }, null, true); T.confetti({ x: 0, z: Z - 6, rx: 14, rz: 2, hoog: 11 }); for (var i = 0; i < 26; i++) T.stap(0.05); } };
    return TN.fonts().then(function(){ return D.metDoek(cl, function(){ return TN.prent(t, W, H); }, x); }).catch(function(e){ console.warn('elftalfoto in 3D lukte niet', e); return null; });
  }

  /* ---------- op A4 ---------- */
  function a4(win, foto, jaar){
    return (document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('600 40px Poppins'), document.fonts.load('500 40px Poppins')]), new Promise(function(k){ setTimeout(k, 1500); })]).catch(function(){}) : Promise.resolve()).then(function(){
      var B = 2000, c = doek(B, 1414), g = c.getContext('2d'), m = 70, fb = B - 2 * m, fh = 1006, sch = fb / W, R = rijen(win);
      function lt(d, mt){ g.font = d + ' ' + mt + 'px Poppins, system-ui, sans-serif'; }
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, B, 1414); g.drawImage(foto, 0, 0, W, fh / sch, m, m, fb, fh); g.textBaseline = 'alphabetic'; g.textAlign = 'center';
      bordjes(win).forEach(function(b){
        var x = m + b.x * fb, y = m + b.y * H * sch, mt = (b.soort === 'achter' ? 25 : b.soort === 'voor' ? 27 : 31), max = b.soort === 'achter' ? 222 : 290, q = b.club, br, hb; lt(600, mt); while (g.measureText(b.naam).width > max && mt > 16) lt(600, --mt); br = g.measureText(b.naam).width;
        var kl = 22; if (q){ lt(500, kl); while (kl > 16 && g.measureText(q).width > max) lt(500, --kl); while (q.length > 3 && g.measureText(q).width > max) q = q.replace(/.\u2026?$/, '\u2026'); }
        if (b.soort === 'top'){ g.fillStyle = INKT; lt(600, mt); g.fillText(b.naam, x, y + 29); if (q){ lt(500, kl); hb = g.measureText(q).width / 2 + 14; g.fillRect(x - hb, y + 45, 2 * hb, 36); g.fillStyle = '#C9D6FB'; g.fillText(q, x, y + 71); } return; }
        if (b.soort === 'voor'){ lt(500, kl); hb = Math.max(br, q ? g.measureText(q).width : 0) / 2 + 13; g.fillStyle = INKT; g.fillRect(x - hb, y, 2 * hb, q ? 72 : 42); }
        g.fillStyle = ROOM; lt(600, mt); g.fillText(b.naam, x, y + 30); if (q){ g.fillStyle = '#C9D6FB'; lt(500, kl); g.fillText(q, x, y + 60); }
      });
      g.textAlign = 'left'; var y0 = m + fh + 74; g.fillStyle = INKT; lt(600, 56); g.fillText('Elftal van', m, y0); g.fillText('het jaar', m, y0 + 62); g.fillStyle = '#46527A'; lt(500, 27); g.fillText('Schooljaar ' + jaar, m, y0 + 112); g.fillStyle = OKER; g.fillRect(m + 350, y0 - 48, 7, 216);
      var X = m + 392, br2 = fb - 392, ster = win.filter(function(w){ return w && w.ster; })[0], met = function(l){ return l.map(function(q){ return win[q]; }).filter(Boolean).map(function(w){ return w.naam + (w.club ? ' (' + w.club + ')' : ''); }).join(', ') + '.'; };
      var blok = [['Achter: ', met(R.achter)], ['Voor: ', met(R.voor)]].concat(ster ? [['Speler van het jaar: ', ster.naam + '.']] : []), mt = 27, rr;
      do { mt--; rr = []; blok.forEach(function(b){ lt(600, mt); var in0 = g.measureText(b[0]).width, z = '', eerst = true, zet = function(){ rr.push([eerst ? b[0] : '', z, eerst ? in0 : 0]); eerst = false; }; lt(500, mt); b[1].split(' ').forEach(function(w){ if (z && g.measureText(z + ' ' + w).width > br2 - (eerst ? in0 : 0)){ zet(); z = w; } else z = z ? z + ' ' + w : w; }); zet(); }); } while (rr.length * mt * 1.42 > 236 && mt > 17);
      rr.forEach(function(r, i){ var y = y0 - 24 + i * mt * 1.42; g.fillStyle = INKT; if (r[0]){ lt(600, mt); g.fillText(r[0], X, y); } lt(500, mt); g.fillText(r[1], X + r[2], y); });
      return c;
    });
  }
  return { rijen: rijen, plat: plat, echt: echt, bordjes: bordjes, a4: a4, kort: kort };
})();
