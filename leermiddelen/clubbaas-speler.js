/* (snel 9) hoe scherp een goal in 3D getekend wordt: 1, 0,7 of 0,5 keer de beeldpunten, en 0 is uit. duren: de tijd tussen 24 beelden, eigen: de tekentijd
   van een beeld, nu: de trede van nu. Pas bij minder dan 28 beelden per seconde een trede omlaag. Loopt alles precies even traag terwijl het tekenen zelf
   weinig kost, dan houdt het apparaat zich in (spaarstand) en helpt minder scherp niet */
window.CB3DTREDE = function(duren, eigen, nu){
  if (duren.length < 24) return nu;
  var d = duren.slice().sort(function(a, b){ return a - b; }), n = d.length;
  if (d[n >> 1] <= 36 || (eigen < 8 && d[n - 4] - d[3] < 4)) return nu;
  return nu > 0.7 ? 0.7 : nu > 0.5 ? 0.5 : 0;
};
/* Clubbaas: de herhaling van een wedstrijd (stadion, veld en spelers). Los van clubbaas.js; die geeft de eigen club mee. */
window.CBSPELER = function(ctx){
  'use strict';
  var C = window.CLUBBAAS, R = C.REGELS;
  /* Stadiongeluid bij de herhaling (v697): echte opnamen uit clubbaas-sfx/, zacht gemengd. Onder de wedstrijd loopt een
     publiek dat aanzwelt bij een kans; daarboven korte effecten per moment. Alles staat uit tot de knop Geluid aan staat.
     Het publiek dooft vanzelf als de speler stopt met tekenen (pauze, weg van het scherm, wedstrijd dicht). */
  var SFX = window.CBSFX || (window.CBSFX = (function(){
    var MAP = 'clubbaas-sfx/', NAMEN = ['publiek', 'spanning1', 'spanning2', 'schot', 'kop', 'pass', 'goal', 'net', 'mis', 'paal', 'redding', 'stilte'];
    /* hoe hard elk geluid meedoet (0 tot 1): bewust laag, het is achtergrond bij de beelden. Afgesteld op het gemeten
       gemiddelde volume van elk bestand (v714): publiek en spanning rond -43 dB, de pass het zachtst van de knallen (-36),
       kop, mis en stilte rond -33, schot, paal en redding rond -31, het net -30 en de goal het hardst (-28). */
    var VOL = { publiek: 0.13, spanning: 0.17, schot: 0.36, kop: 0.23, pass: 0.12, goal: 0.53, net: 0.34, mis: 0.19, paal: 0.33, redding: 0.42, stilte: 0.15 };
    var ctx = null, uit = null, buf = {}, bezig = false, pubG = null, spanG = null, spanBron = null, spanNr = 0, tik = 0, klok = 0, hard = 1, basis = 0.85, gespeeld = [];
    function haal(naam){
      fetch(MAP + (naam === 'pass' ? 'pass2' : naam) + '.mp3').then(function(r){ return r.ok ? r.arrayBuffer() : null; }).then(function(a){
        if (!a || !ctx) return;
        ctx.decodeAudioData(a, function(b){ buf[naam] = b; if (naam === 'publiek') lus(); }, function(){});
      }).catch(function(){});
    }
    function lus(){
      if (!ctx || !buf.publiek || pubG) return;
      var b = ctx.createBufferSource(); b.buffer = buf.publiek; b.loop = true; b.loopStart = 0.06; b.loopEnd = Math.max(1, buf.publiek.duration - 0.06);
      pubG = ctx.createGain(); pubG.gain.value = 0; b.connect(pubG); pubG.connect(uit); b.start();
      spanG = ctx.createGain(); spanG.gain.value = 0; spanG.connect(uit);
    }
    function start(){
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      if (!ctx){
        try { ctx = new AC(); } catch (e){ ctx = null; return false; }
        uit = ctx.createGain(); uit.gain.value = basis; uit.connect(ctx.destination);
        NAMEN.forEach(haal);
        /* zonder klik mag een browser geen geluid starten: de eerste klik of toets maakt het los */
        var los = function(){ if (ctx && ctx.state === 'suspended') ctx.resume(); };
        document.addEventListener('pointerdown', los, true); document.addEventListener('keydown', los, true);
        klok = setInterval(function(){ if (ctx && pubG && Date.now() - tik > 450) zacht(0, 0); }, 300);
      }
      if (ctx.state === 'suspended') try { ctx.resume(); } catch (e){}
      return true;
    }
    function zacht(pub, span){
      if (!pubG) return;
      var t = ctx.currentTime;
      pubG.gain.setTargetAtTime(pub * VOL.publiek * hard, t, 0.35);
      spanG.gain.setTargetAtTime(span * VOL.spanning * hard, t, 0.5);
    }
    /* elke tekening: staat het geluid aan en loopt de wedstrijd, en hoe spannend is het (0 tot 1)? */
    function sfeer(aan, span){
      if (!aan){ if (pubG && tik) { tik = 0; zacht(0, 0); } return; }
      if (!start()) return;
      tik = Date.now();
      if (!pubG) return;
      if (span > 0.05 && !spanBron && (buf.spanning1 || buf.spanning2)){
        var b = buf['spanning' + (1 + spanNr % 2)] || buf.spanning1 || buf.spanning2; spanNr++;
        spanBron = ctx.createBufferSource(); spanBron.buffer = b; spanBron.connect(spanG); spanBron.onended = function(){ spanBron = null; }; spanBron.start();
      }
      zacht(1, span);
    }
    function speel(naam, keer){
      if (!ctx || ctx.state !== 'running' || !buf[naam]) return false;
      gespeeld.push(naam); if (gespeeld.length > 40) gespeeld.shift();
      var b = ctx.createBufferSource(), g = ctx.createGain(); b.buffer = buf[naam]; g.gain.value = (VOL[naam] || 0.25) * hard * (keer || 1);
      b.connect(g); g.connect(uit); b.start();
      return true;
    }
    /* de schuif bij de herhaling: 1 is het gewone volume, 0 is stil, 2 is twee keer zo hard */
    function volume(v){ basis = 0.85 * v; if (uit) uit.gain.setTargetAtTime(basis, ctx.currentTime, 0.03); }
    return { sfeer: sfeer, speel: speel, start: start, volume: volume, tel: function(){ return { ctx: ctx ? ctx.state : '', geladen: Object.keys(buf).length, pub: pubG ? +pubG.gain.value.toFixed(3) : -1, gespeeld: gespeeld.slice() }; } };
  })());
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function staand(){ return window.innerWidth < 720; }
  /* de herhaling: elke minuut een stukje, langer bij een kans */
  /* ---------- het stadion in de herhaling: echte 3D-tribunes, met de hand geprojecteerd op een canvas ----------
     Dezelfde camera als het veld (CSS: perspective 1100px vanuit het midden bovenaan, veld 32 graden gekanteld om
     zijn onderrand). Een ring om het veld met afgeronde hoeken; per niveau meer: 1 hoofdtribune, 2 een tweede,
     3 rondom, 4 een tweede ring en een dak, 5 hoger met lichtmasten. Een keer tekenen per wedstrijd. */
  function hexRgb(h){ var x = parseInt(String(h || '#888888').slice(1), 16); return [(x >> 16) & 255, (x >> 8) & 255, x & 255]; }
  function tint(rgb, f){ return 'rgb(' + rgb.map(function(c){ return Math.max(0, Math.min(255, Math.round(c * f))); }).join(',') + ')'; }
  function tekenStadion(niveau, k1, k2){
    var st = $('cbStadion'), veld = $('cbWedVeld'), doek = $('cbDoek');
    if (!st || !veld || !doek || !doek.getContext) return;
    var W = st.offsetWidth, H = st.offsetHeight; if (!W || !H) return;
    /* de camera zoomt tot 2 keer in: het doek is daarom tot 2 keer zo fijn als het beeld, anders wordt het stadion bij een herhaling wazig.
       Samen hooguit 8 miljoen beeldpunten (32 MB); alleen een heel groot scherm houdt minstens 1 op 1, tot 16 miljoen (de grens van een iPhone) */
    var opp = W * H, dpr = Math.min(Math.max(1, Math.min(2, 2 * (window.devicePixelRatio || 1), Math.sqrt(8e6 / opp))), Math.sqrt(16e6 / opp));
    doek.width = Math.round(W * dpr); doek.height = Math.round(H * dpr);
    var g = doek.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var P = 1100 * (W > 790 && veld.offsetWidth >= 500 ? W / 790 : 1), ox = W / 2, oy = 0, th = KANTEL * Math.PI / 180, ct = Math.cos(th), sn = Math.sin(th);
    var fx = veld.offsetLeft, fy = veld.offsetTop, fw = veld.offsetWidth, fh = veld.offsetHeight;
    /* op een groot scherm (volledig scherm, digibord) groeien de tribunes mee met het veld; de ruimte eromheen doet dat in de opmaak (cqw) */
    var klein = fw < 500, schaal = klein ? 0.62 : Math.max(1, W / 790);
    /* (u, v, z): u naar rechts, v naar beneden over het veld, z omhoog uit het gras */
    function proj(u, v, z){
      var X = fx + u, Y = fy + fh + (v - fh) * ct - z * sn, Z = (v - fh) * sn + z * ct, f = P / (P - Z);
      return { x: ox + (X - ox) * f, y: oy + (Y - oy) * f, Z: Z, f: f };
    }
    /* een punt op de ring op afstand d van het veld: vier rechte stukken en vier kwartcirkels */
    var NZ = 18, NB = 7;
    function ringPunt(d, deel, t){
      var r = d;
      if (deel === 0) return { u: t * fw, v: -d, z0: 'n' };
      if (deel === 2) return { u: fw + d, v: t * fh, z0: 'o' };
      if (deel === 4) return { u: fw - t * fw, v: fh + d, z0: 'z' };
      if (deel === 6) return { u: -d, v: fh - t * fh, z0: 'w' };
      var hoek = [Math.PI, 0, Math.PI * 1.5, Math.PI * 0.5][0], c;
      if (deel === 1){ c = { u: fw, v: 0 }; hoek = -Math.PI / 2 + t * Math.PI / 2; }
      if (deel === 3){ c = { u: fw, v: fh }; hoek = t * Math.PI / 2; }
      if (deel === 5){ c = { u: 0, v: fh }; hoek = Math.PI / 2 + t * Math.PI / 2; }
      if (deel === 7){ c = { u: 0, v: 0 }; hoek = Math.PI + t * Math.PI / 2; }
      return { u: c.u + Math.cos(hoek) * r, v: c.v + Math.sin(hoek) * r, z0: 'h' };
    }
    /* de stappen langs de ring (de hoeken alleen als er rondom tribunes zijn) */
    var kanten = niveau >= 3 ? ['n', 'o', 'z', 'w'] : niveau === 2 ? ['n', 'w'] : ['n'];
    var rondom = niveau >= 3, stappen = [];
    [[0, 'n'], [1, 'h'], [2, 'o'], [3, 'h'], [4, 'z'], [5, 'h'], [6, 'w'], [7, 'h']].forEach(function(x){
      var deel = x[0], recht = x[1] !== 'h';
      if (recht && kanten.indexOf(x[1]) < 0) return;
      if (!recht && !rondom) return;
      var n = recht ? NZ : NB;
      for (var i = 0; i < n; i++) stappen.push({ deel: deel, t0: i / n, t1: (i + 1) / n, kant: x[1], eind: recht && !rondom && (i === 0 || i === n - 1) ? (i === 0 ? 'begin' : 'eind') : '' });
    });
    /* het profiel: [afstand tot het veld, hoogte] van onder naar boven */
    var m = 16 * schaal, rij = 7.5 * schaal, op = 4.6 * schaal, profiel = [[m, 0], [m, 9 * schaal]];
    var rijen1 = (niveau >= 5 ? 8 : niveau >= 4 ? 7 : 5 + niveau);
    for (var k = 1; k <= rijen1; k++) profiel.push([m + k * rij, 9 * schaal + k * op]);
    var top1 = profiel[profiel.length - 1], tweede = niveau >= 4;
    if (tweede){
      /* de omloop, de wand van de tweede ring en de tweede ring zelf (steiler) */
      profiel.push([top1[0] + 9 * schaal, top1[1]]); profiel.push([top1[0] + 9 * schaal, top1[1] + 10 * schaal]);
      var b2 = profiel[profiel.length - 1], rijen2 = niveau >= 7 ? 10 : niveau >= 6 ? 9 : niveau >= 5 ? 7 : 5;   /* (v724) niveau 6 en 7: een hogere tweede ring */
      for (var k2 = 1; k2 <= rijen2; k2++) profiel.push([b2[0] + k2 * 6.5 * schaal, b2[1] + k2 * 6.2 * schaal]);
    }
    var top = profiel[profiel.length - 1];
    /* de vlakken verzamelen, met diepte, zodat we van achter naar voor kunnen schilderen */
    var vlakken = [], c1 = hexRgb(k1), c2 = hexRgb(k2), stoel = hexRgb('#34418C'), wand = hexRgb('#141B3E'), licht = [0.25, -0.55, 0.8];
    function norm(a, b, c){
      var ux = b.u - a.u, uy = b.v - a.v, uz = b.z - a.z, vx = c.u - a.u, vy = c.v - a.v, vz = c.z - a.z;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      return (nx * licht[0] + ny * licht[1] + nz * licht[2]) / l;
    }
    function vlak(pts, kleur, soort, extra){
      var pr = pts.map(function(q){ return proj(q.u, q.v, q.z); }), Z = pr.reduce(function(a, q){ return a + q.Z; }, 0) / pr.length;
      vlakken.push({ pr: pr, pts: pts, Z: Z, kleur: kleur, soort: soort, extra: extra });
    }
    function P3(d, s, t, z){ var q = ringPunt(d, s.deel, t); return { u: q.u, v: q.v, z: z }; }
    var zaad = 7;
    function kans(){ zaad = (zaad * 9301 + 49297) % 233280; return zaad / 233280; }
    stappen.forEach(function(s){
      for (var i = 0; i < profiel.length - 1; i++){
        var a = profiel[i], b = profiel[i + 1];
        var q = [P3(a[0], s, s.t0, a[1]), P3(a[0], s, s.t1, a[1]), P3(b[0], s, s.t1, b[1]), P3(b[0], s, s.t0, b[1])];
        var stoelen = b[1] > a[1] && b[0] > a[0], verticaal = b[0] === a[0];
        var licht2 = 0.62 + 0.5 * Math.max(0, norm(q[0], q[1], q[3]));
        /* niveau 7: de wand van de tweede ring in de clubkleur */
        vlak(q, verticaal && niveau >= 7 && i > 2 ? tint(c1, 0.6) : tint(verticaal ? wand : stoel, verticaal ? 0.9 : licht2), stoelen ? 'stoel' : 'wand', stoelen ? { rij: i } : null);
      }
      /* de achterwand en het dak */
      var achter = [P3(top[0], s, s.t0, 0), P3(top[0], s, s.t1, 0), P3(top[0], s, s.t1, top[1]), P3(top[0], s, s.t0, top[1])];
      vlak(achter, tint(wand, 0.7), 'wand');
      if (tweede){
        var dh = top[1] + 14 * schaal, overstek = (top[0] - m) * 0.55;
        var dak = [P3(top[0] + 3, s, s.t0, dh), P3(top[0] + 3, s, s.t1, dh), P3(top[0] - overstek, s, s.t1, dh - 4), P3(top[0] - overstek, s, s.t0, dh - 4)];
        vlak(dak, 'rgba(232,236,248,.93)', 'dak');
      }
      /* open uiteinden (niveau 1 en 2): een zijwand met het profiel */
      if (s.eind){
        var t = s.eind === 'begin' ? s.t0 : s.t1, kap = profiel.map(function(p2){ return P3(p2[0], s, t, p2[1]); });
        kap.push(P3(top[0], s, t, 0)); kap.push(P3(m, s, t, 0));
        vlak(kap, tint(wand, 1.1), 'wand');
      }
    });
    /* de reclameborden langs het veld (alleen langs de rechte stukken met een tribune) */
    /* niveau 7: de borden zijn een lichtkrant in de clubkleuren */
    var borden = [], bordKleuren = niveau >= 7 ? [k1, '#0B1029', k2, '#0B1029'] : ['#F26749', '#14224C', '#EA9836', '#204ECF'];
    stappen.forEach(function(s, i){
      if (s.kant === 'h') return;
      var q = [P3(m * 0.45, s, s.t0, 0), P3(m * 0.45, s, s.t1, 0), P3(m * 0.45, s, s.t1, 7 * schaal), P3(m * 0.45, s, s.t0, 7 * schaal)];
      vlak(q, bordKleuren[Math.floor(i / 3) % 4], 'bord');
    });
    /* het gras rond het veld */
    var gras = [proj(-m * 0.8, -m * 0.8, 0), proj(fw + m * 0.8, -m * 0.8, 0), proj(fw + m * 0.8, fh + m * 0.8, 0), proj(-m * 0.8, fh + m * 0.8, 0)];
    g.fillStyle = '#163A9E'; g.beginPath(); gras.forEach(function(q, i){ i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }); g.closePath(); g.fill();
    vlakken.sort(function(a, b){ return a.Z - b.Z; });
    vlakken.forEach(function(vk){
      g.beginPath(); vk.pr.forEach(function(q, i){ i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }); g.closePath();
      g.fillStyle = vk.kleur; g.fill();
      if (vk.soort === 'stoel'){
        /* een rand voor de rij en het publiek: stipjes langs het midden van de rij */
        g.strokeStyle = 'rgba(11,16,41,.45)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(vk.pr[0].x, vk.pr[0].y); g.lineTo(vk.pr[1].x, vk.pr[1].y); g.stroke();
        var p0 = vk.pts[0], p1 = vk.pts[1], p3 = vk.pts[3], lang = Math.hypot(p1.u - p0.u, p1.v - p0.v), n = Math.max(1, Math.round(lang / (6.5 * schaal)));
        var vol = [0, 0.5, 0.62, 0.74, 0.86, 0.95, 0.99, 0.99][niveau];
        for (var j = 0; j < n; j++){
          var f = (j + 0.5) / n, u = p0.u + (p1.u - p0.u) * f + (p3.u - p0.u) * 0.5, v = p0.v + (p1.v - p0.v) * f + (p3.v - p0.v) * 0.5, z = p0.z + (p3.z - p0.z) * 0.5 + 1.2;
          var x = kans(); if (x > vol) continue;
          var q = proj(u, v, z), kl = x < vol * 0.62 ? c1 : x < vol * 0.9 ? c2 : [200, 208, 232];
          g.fillStyle = tint(kl, 0.62 + kans() * 0.22); g.beginPath(); g.arc(q.x, q.y, 1.45 * q.f * schaal, 0, 6.283); g.fill();
        }
      } else if (vk.soort === 'dak'){
        g.strokeStyle = 'rgba(11,16,41,.5)'; g.lineWidth = 0.8; g.stroke();
        /* niveau 6: lampen onder de dakrand; niveau 7: de dakrand is een lichtkrant in de clubkleur */
        if (niveau >= 6){
          var da = vk.pr[2], db = vk.pr[3], mx2 = (da.x + db.x) / 2, my2 = (da.y + db.y) / 2, fz = (da.f + db.f) / 2;
          if (niveau >= 7){ g.strokeStyle = k1; g.lineWidth = 3 * fz * schaal; g.beginPath(); g.moveTo(da.x, da.y); g.lineTo(db.x, db.y); g.stroke(); }
          g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(mx2, my2 + 3 * fz, 7 * fz * schaal, 0, 6.283); g.fill();
          g.fillStyle = '#FBF6F1'; g.beginPath(); g.arc(mx2, my2 + 3 * fz, 1.8 * fz * schaal, 0, 6.283); g.fill();
        }
      } else if (vk.soort === 'bord'){
        g.strokeStyle = 'rgba(251,246,241,.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(vk.pr[3].x, vk.pr[3].y); g.lineTo(vk.pr[2].x, vk.pr[2].y); g.stroke();
      }
    });
    /* niveau 5: vier lichtmasten met een gloed (vanaf 6 hangen de lampen onder het dak) */
    if (niveau === 5){
      var uit = top[0] + 22 * schaal;
      [[-uit * 0.75, -uit * 0.75], [fw + uit * 0.75, -uit * 0.75], [fw + uit * 0.75, fh + uit * 0.75], [-uit * 0.75, fh + uit * 0.75]].forEach(function(mp){
        var voet = proj(mp[0], mp[1], 0), kop = proj(mp[0], mp[1], top[1] + 70 * schaal);
        g.strokeStyle = '#8F9BC4'; g.lineWidth = 2 * kop.f; g.beginPath(); g.moveTo(voet.x, voet.y); g.lineTo(kop.x, kop.y); g.stroke();
        var gl = g.createRadialGradient(kop.x, kop.y, 0, kop.x, kop.y, 40 * kop.f * schaal);
        gl.addColorStop(0, 'rgba(255,255,255,.85)'); gl.addColorStop(0.25, 'rgba(255,255,255,.3)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gl; g.beginPath(); g.arc(kop.x, kop.y, 40 * kop.f * schaal, 0, 6.283); g.fill();
        g.fillStyle = '#FBF6F1'; g.fillRect(kop.x - 7 * kop.f * schaal, kop.y - 3 * kop.f * schaal, 14 * kop.f * schaal, 6 * kop.f * schaal);
      });
    }
  }
  var KANTEL = 32;
  function kantelNu(){ KANTEL = staand() ? 18 : 32; return KANTEL; }
  /* (r4) kreten in niveaus. Routine (ingooi, doelschop, uitworp...) staat klein in beeld, zonder ballon.
     Zegt het commentaar binnen 1 s hetzelfde, dan valt de kreet weg. Goals, kaarten, wissels, de VAR en
     strafschoppen houden altijd hun kreet; het verslag houdt alle momenten. */
  var RP_KLEIN = /^(Onderschept!|Ingooi|Terug naar de keeper|Klemvast|Uitworp|Weggewerkt|Doelschop|Terug naar de middenstip|Aftrap|Overtreding|Lange bal|Spelverlegging|Opgeruimd!|Verre uittrap|Bal in de diepte)$| neemt de bal mee$/;
  var RP_WOORD = [['paal'], ['lat'], ['vingertoppen'], ['naast'], ['over'], ['geblokt'], ['gered', 'redt', 'redding'], ['redding', 'redt', 'gered'], ['klemvast', 'pakt de bal'], ['los', 'niet klem'], ['scrimmage'], ['buitenspel'], ['rebound'], ['counter', 'schakelt snel om'], ['hoekschop'], ['vrije trap'], ['steekpass'], ['een-tweetje'], ['kopduel'], ['lange bal'], ['spelverlegging', 'verlegt het spel'], ['overtreding'], ['omhaal'], ['volley'], ['van afstand']];
  function rpHeeft(t, w){ return new RegExp('(^|[^a-z\u00e0-\u00ff])' + w + '($|[^a-z\u00e0-\u00ff])', 'i').test(t); }
  function zegtHetzelfde(roep, comm){
    for (var i = 0; i < RP_WOORD.length; i++){ if (!rpHeeft(roep, RP_WOORD[i][0])) continue; return RP_WOORD[i].some(function(w){ return rpHeeft(comm, w); }); }
    return false;
  }
  function startSpeler(w, ring, ploeg, opEind, opties){
    /* proef: met motor=vrij speelt de voetbalmotor de wedstrijd zelf, zonder de momenten van de server. De echte uitslag blijft onaangeroerd. */
    /* ECHT: de server heeft deze wedstrijd zelf met de motor gespeeld (sim.motor). De herhaling rekent hem na met dezelfde invoer;
       komt daar een andere uitslag uit, dan speelt de oude herhaling de momenten van de server af. */
    var ECHT = !!(w.sim.motor && window.CBMOTOR && window.CBMOTOR.wedstrijd && w.sim.motor.v >= (window.CBMOTOR.OUDSTE || window.CBMOTOR.VERSIE) && w.sim.motor.v <= (window.CBMOTOR.NIEUWST || window.CBMOTOR.VERSIE)), VW = null, geenMotor = false;
    var VRIJ = !!(window.CBMOTOR && window.CBMOTOR.wedstrijd && (ECHT || (window.CBMOTOR_AAN && window.CBMOTOR_VRIJ)));
    if (VRIJ){
      try {
        VW = window.CBMOTOR.wedstrijd({ C: C, formatie: w.sim.formatie, tk: w.sim.tactiek || [], zaad: ECHT ? w.sim.motor.zaad : C.hash(w.dag + ':' + w.div + ':' + w.sim.elf[0][0].naam + w.sim.elf[1][0].naam + ':motor'), elf: w.sim.elf, bank: w.sim.bank || [[], []], clubs: [ploeg[0].naam, ploeg[1].naam], ploeg: ECHT ? w.sim.motor.ploeg : null, verlenging: ECHT && !!w.sim.motor.verl, v: ECHT ? w.sim.motor.v : 0 });
        if (ECHT && (VW.MO.score[0] !== w.sim.score[0] || VW.MO.score[1] !== w.sim.score[1] || VW.momenten.length !== w.sim.momenten.length)){ if (window.console) console.warn('motor: andere uitkomst dan de server', VW.MO.score, w.sim.score); VW = null; }
      } catch (e){ VW = null; if (window.console) console.warn('motor', e); }
      if (!VW){ VRIJ = false; geenMotor = ECHT; }
    }
    window.CBMOTOR_STAND = VRIJ ? (ECHT ? 'echt' : 'proef') : (w.sim.motor ? 'terugval' : '');
    var sim = VRIJ ? Object.assign({}, w.sim, { momenten: [], score: [0, 0], schoten: [0, 0], opDoel: [0, 0], pens: ECHT ? w.sim.pens || null : null, verlengd: ECHT && !!w.sim.verlengd }) : w.sim, pl = [C.plekken(sim.formatie[0]), C.plekken(sim.formatie[1])];
    /* de tactiek van een ploeg op tijdstip t: het begin, en plan B vanaf zijn moment (een lijstje, opnieuw als de tijden veranderen) */
    var tkBegin = [C.tactiek((sim.tactiek || [])[0]), C.tactiek((sim.tactiek || [])[1])], tkLijst = null, tkTot = -1;
    function tkOp(k, tijd){
      if (tkTot !== st.totaal){ tkTot = st.totaal; tkLijst = []; segs.forEach(function(sg){ if (sg.mom && sg.mom.s === 'tactiek' && sg.mom.tk) tkLijst.push([sg.mom.k, sg.start, C.tactiek(sg.mom.tk)]); }); }
      var tk = tkBegin[k];
      tkLijst.forEach(function(x){ if (x[0] === k && x[1] <= tijd) tk = x[2]; });
      return tk;
    }
    var namen = [sim.elf[0].map(function(x){ return x.naam; }), sim.elf[1].map(function(x){ return x.naam; })];
    var st = { t: 0, snel: 1, kansen: false, speelt: true, laatst: 0, raf: 0, regels: -1, opEind: opEind || null, verstop: !!opEind, gezienTot: -1, vis: {}, snap: true, dtv: 0, klank: {}, linies: false, vp: {}, mtr: {}, samen: false };
    /* wacht: de herhaling staat klaar onder de intro en begint pas als die weg is (st.wacht en st.speelt worden dan omgezet) */
    if (opties && opties.wacht){ st.wacht = true; st.speelt = false; }
    var stil = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var RECHT = ' translateZ(' + (staand() ? 12 : 15) + 'px) rotateX(-' + KANTEL + 'deg)', BALRECHT = ' translateZ(6px) rotateX(-' + KANTEL + 'deg)';
    function zaadje(m, n){ var h = C.hash(w.dag + ':' + w.div + ':' + m + ':' + n); return (h % 1000) / 1000; }
    ctx.zet(st);
    var segs = [];
    /* paal, lat en buitenspel: in de herhaling gemaakt van een deel van de schoten naast, dus de uitslag en de cijfers blijven gelijk */
    sim.momenten.forEach(function(x){
      if (x.s !== 'naast' || !x.pad || x.pad.length < 3) return;
      if (x.extra === 'paal' || x.extra === 'lat') return;   /* (v10) de motor liet hem echt de paal of de lat raken */
      /* een gemiste hoekschop is soms een scrimmage voor het doel; een schot naast soms een blok van een verdediger */
      if (x.sh){ x.extra = x.sh === 'hoek' && zaadje(x.m, 17 + x.k) < 0.45 ? 'scrim' : ''; return; }
      /* sinds de berekening van v644 (sim.v 2) beslist de server of een verdediger het schot blokte */
      var z = zaadje(x.m, 11 + x.k), bsKan = x.as >= 0 && x.as !== x.sp; x.extra = sim.v >= 2 ? (x.blok ? 'blok' : z < 0.13 ? 'paal' : z < 0.2 ? 'lat' : z < 0.3 && bsKan ? 'buitenspel' : '') : z < 0.13 ? 'paal' : z < 0.2 ? 'lat' : z < 0.3 && bsKan ? 'buitenspel' : z < 0.44 ? 'blok' : '';
    });
    /* de VAR: de helft van de afgekeurde goals, een op de acht goals en een deel van de strafschoppen krijgt een controle.
       Alleen beeld en tekst: wat er gebeurt en de uitslag veranderen niet. */
    sim.momenten.forEach(function(x){
      if (x.s === 'naast' && x.extra === 'buitenspel'){ if (zaadje(x.m, 23 + x.k) < 0.5) x.var = 'bs'; }
      else if (x.s === 'goal' && !x.sh){ if (zaadje(x.m, 29 + x.k) < 0.12) x.var = 'goal'; }
      else if (x.sh === 'pen'){ if (zaadje(x.m, 31 + x.k) < 0.4) x.var = 'pen'; }
    });
    var eindM = sim.verlengd ? 120 : 90;
    /* het titelkaartje van de samenvatting: in de gewone herhaling duurt het niets */
    segs.push({ m: 1, soort: 'intro', duur: 0, duurS: 2.4 });
    /* voor de aftrap: beide opstellingen in beeld (niet als de intro van de Kerstbeker ze net in 3D op het veld liet zien) */
    if (!(opties && opties.zonderOpst)) segs.push({ m: 1, soort: 'opst', duur: 6 });
    /* na de intro in 3D: eerst kort de aftrap, elke ploeg op de eigen helft. Daar landt de intro op */
    else if (opties.wacht) segs.push({ m: 1, soort: 'begin', duur: 0.7 });
    /* (v754) de aftrap is een eigen moment: de ploegen staan klaar op de eigen helft, de bal ligt op de stip, de scheidsrechter fluit.
       Aan het begin, na de rust en voor de verlenging. Alleen beeld: de wedstrijd zelf staat intussen stil */
    segs.push({ m: 1, soort: 'begin', aanv: 1, hf: 0, duur: 3.6 });
    for (var m = 1; m <= eindM; m++){
      if (!VRIJ && m === 46) segs.push({ m: 46, soort: 'begin', aanv: 1, hf: 1, duur: 3.2 });
      if (!VRIJ && m === 91) segs.push({ m: 91, soort: 'begin', aanv: 1, hf: 2, duur: 3.2 });
      segs.push({ m: m, soort: 'rust0', duur: VRIJ ? 5.56 : 0.9 });
      sim.momenten.filter(function(x){ return x.m === m; }).forEach(function(x){
        if (x.s !== 'wissel' && x.s !== 'tactiek' && x.s !== 'geel' && x.s !== 'rood' && !x.sh && x.pad && x.pad.length) segs.push({ m: m, soort: 'opbouw', voor: x, duur: ({ snel: 1.9, normaal: 2.6, rustig: 3.3 })[tkBegin[x.k].tempo] || 2.6, keten: keten(x) });
        segs.push({ m: m, soort: x.s === 'wissel' || x.s === 'tactiek' ? 'wissel' : x.s === 'geel' || x.s === 'rood' ? 'kaart' : 'kans', mom: x, duur: x.s === 'wissel' ? 3.2 : x.s === 'geel' ? 2.5 : x.s === 'tactiek' ? 2.4 : x.s === 'rood' ? 3 : 4.2 });
        if (x.s === 'goal'){ segs.push({ m: m, soort: 'herhaal', mom: x, duur: 4 }); segs.push({ m: m, soort: 'aftrap', mom: x, duur: 2.2 }); }
        else if (x.s === 'redding' || x.s === 'naast') segs.push({ m: m, soort: 'na', mom: x, duur: x.var === 'bs' ? 3.8 : 1.8 });
      });
      if (m === 45) segs.push({ m: 45, soort: 'rust', duur: 3.6 });
      if (m === 90 && sim.verlengd) segs.push({ m: 90, soort: 'rust', verl: true, duur: 2.4 });
    }
    segs.push({ m: eindM, soort: 'eind', duur: sim.pens ? 2.5 : 4.4 });
    (function(){
      var vorig = -1, ontv = -1, veld = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], gewonnen = -1, reeks = 0;
      segs.forEach(function(s, ix){
        if (s.soort === 'kans'){ reeks = 0; vorig = 1 - s.mom.k; /* na een goal aftrap, anders een uittrap of de keeper heeft hem */ ontv = s.mom.s === 'goal' ? 6 : 0; gewonnen = -1; return; }
        if (s.soort === 'opbouw'){
          var kx = s.voor.k, pv = segs[ix - 1]; reeks = 0;
          /* de opbouw begint bij wie de bal nu heeft, ook als de pass ervoor anders liep */
          if (vorig === kx && ontv > 0 && pl[kx][ontv].pos !== 'KEE' && ontv !== s.keten[1] && ontv !== s.keten[2]) s.keten[0] = ontv;
          var k0b = s.keten[0];
          /* de laatste pass voor de opbouw gaat naar wie de opbouw begint: geen sprong van de bal */
          if (pv && pv.soort === 'rust0' && !pv.verlies && pv.bez === kx){ if (pv.een2 && pv.a !== k0b){ pv.een2 = false; pv.duur = 0.9; } if (pv.c != null){ if (pv.b !== k0b) pv.c = k0b; } else if (pv.a !== k0b){ pv.b = k0b; pv.terug = false; } }
          /* had de andere ploeg de bal: eerst de balverovering, dan snel vooruit (een counter) */
          if (vorig === 1 - kx && ontv >= 0 && !s.voor.sh){ s.counter = { steal: true, van: ontv > 0 ? ontv : 6 }; s.duur = 2.6; }
          else if (gewonnen === kx){ s.counter = { steal: false }; s.duur = 1.9; }
          /* na een counter gaat ook de kans zelf sneller */
          if (s.counter && segs[ix + 1] && segs[ix + 1].soort === 'kans'){ segs[ix + 1].counter = true; segs[ix + 1].duur = 3.5; }
          vorig = kx; ontv = s.keten[2]; gewonnen = -1; return;
        }
        if (s.soort === 'na' || s.soort === 'aftrap'){
          /* na een redding gooit de keeper uit naar een verdediger, na naast een doelschop naar het middenveld, na een goal de aftrap */
          var kd = 1 - s.mom.k, wil = s.soort === 'aftrap' ? 'AAN' : s.mom.s === 'redding' ? 'VER' : 'MID', kand = [], mid = [];
          for (var jn = 1; jn < 11; jn++){ if (pl[kd][jn].pos === wil) kand.push(jn); if (pl[kd][jn].pos === 'MID') mid.push(jn); }
          if (!kand.length) kand = veld.slice();
          s.kee = keeperVan(kd); s.naar = kand[Math.floor(zaadje(s.m, 7) * kand.length)];
          if (s.soort === 'aftrap'){ mid = mid.filter(function(j){ return j !== s.naar; }); s.mid = mid.length ? mid[Math.floor(zaadje(s.m, 8) * mid.length)] : (s.naar === 5 ? 6 : 5); ontv = s.mid; }
          else ontv = s.naar;
          vorig = kd; gewonnen = -1; reeks = 0; return;
        }
        if (s.soort !== 'rust0') return;
        var bez = zaadje(s.m, 0) * 100 < sim.bezit[0] ? 0 : 1;
        /* de bal blijft vaker bij dezelfde ploeg: verspringt alleen als het toeval het ook echt wil */
        if (vorig >= 0 && bez !== vorig && zaadje(s.m, 3) < 0.55) bez = vorig;
        /* komt er meteen een kaart of een kans: dan heeft de goede ploeg de bal al (anders sprong hij over naar de tegenstander).
           Bij een kaart is dat de ploeg die de overtreding krijgt, bij een kans de aanvallende ploeg; zonodig eerst een onderschepping */
        var nx = segs[ix + 1], slO = -1;
        if (nx && nx.soort === 'kaart'){ bez = 1 - nx.mom.k; slO = slachtoffer(nx.mom); }
        else if (nx && nx.soort === 'kans') bez = nx.mom.k;
        if (vorig >= 0 && bez !== vorig && ontv >= 0){
          /* balverlies: de pass van de ploeg met de bal wordt onderschept door wie het dichtst bij staat */
          var b0 = veld[Math.floor(zaadje(s.m, 2) * 10)]; if (b0 === ontv) b0 = ontv === 10 ? 9 : ontv + 1;
          var mb = lerp(basis(vorig, ontv), basis(vorig, b0), 0.5), best = 1, bd = 1e9;
          for (var j = 1; j < 11; j++){ var q = basis(bez, j), dq = Math.hypot(q.x - mb.x, q.y - mb.y); if (dq < bd){ bd = dq; best = j; } }
          if (slO > 0) best = slO;
          reeks = 0; s.verlies = { k: vorig, i: ontv, b: b0 }; s.duur = 1.7; s.bez = bez; s.a = best; s.b = best; vorig = bez; ontv = best; gewonnen = bez;
          return;
        }
        var a = bez === vorig && ontv >= 0 ? ontv : veld[Math.floor(zaadje(s.m, 1) * 10)], ri0 = bez ? -1 : 1;
        reeks = bez === vorig ? reeks + 1 : 0;
        /* balbezit in reeksen: liefst naar voren of opzij, en soms twee passes achter elkaar */
        var vooruit = veld.filter(function(j){ return j !== a && ri0 * (basis(bez, j).x - basis(bez, a).x) > -6; });
        if (!vooruit.length) vooruit = veld.filter(function(j){ return j !== a; });
        /* liever een korte pass naar wie dichtbij staat; af en toe een lange bal */
        var dichtbij = function(van){ return function(p1, p2){ var q0 = basis(bez, van), q1 = basis(bez, p1), q2 = basis(bez, p2); return Math.hypot(q1.x - q0.x, (q1.y - q0.y) * 0.65) - Math.hypot(q2.x - q0.x, (q2.y - q0.y) * 0.65); }; };
        if (zaadje(s.m, 12) > 0.12) vooruit = vooruit.slice().sort(dichtbij(a)).slice(0, 4);
        var b = vooruit[Math.floor(zaadje(s.m, 2) * vooruit.length)];
        s.bez = bez; s.a = a; s.b = b; s.reeks = reeks; vorig = bez; ontv = b; gewonnen = -1;
        /* soms terug naar de eigen keeper, soms een ingooi */
        if (pl[bez][a].pos === 'VER' && zaadje(s.m, 6) < 0.12){ s.b = b = keeperVan(bez); ontv = b; s.terug = true; }
        else if (zaadje(s.m, 9) < 0.07){ s.ingooi = true; s.duur = 1.7; }
        if (!s.ingooi && zaadje(s.m, 4) < 0.45){
          var verder = veld.filter(function(j){ return j !== a && j !== b && ri0 * (basis(bez, j).x - basis(bez, b).x) > -6; });
          if (verder.length){ verder = verder.sort(dichtbij(b)).slice(0, 4); s.c = verder[Math.floor(zaadje(s.m, 5) * verder.length)]; s.duur = 1.4; ontv = s.c; }
        }
        /* soms een actie: de man met de bal gaat zelf langs zijn tegenstander */
        if (!s.ingooi && !s.terug && s.c == null && (pl[bez][a].pos === 'MID' || pl[bez][a].pos === 'AAN') && zaadje(s.m, 15) < 0.14){ s.actie = true; s.duur = 2; }
        /* soms een een-tweetje: afgeven, doorlopen en de bal terugkrijgen */
        if (!s.ingooi && !s.terug && !s.actie && s.c == null && zaadje(s.m, 16) < 0.12){ s.een2 = true; s.duur = 1.9; ontv = a; }
        /* drie momenten die alleen beeld zijn: een overtreding met een vrije trap, een spelverlegging en een lange bal met een kopduel */
        if (!s.ingooi && !s.terug && !s.actie && !s.een2 && s.c == null){
          var zN = zaadje(s.m, 41), posA = pl[bez][a].pos;
          if (zN < 0.07 && (posA === 'MID' || posA === 'AAN')){ s.fout = true; s.duur = 2.8; }
          else if (zN < 0.15){
            var ver2 = veld.filter(function(j){ return j !== a && Math.abs(basis(bez, j).y - basis(bez, a).y) > 34 && ri0 * (basis(bez, j).x - basis(bez, a).x) > -12; });
            if (ver2.length){ s.b = b = ver2[Math.floor(zaadje(s.m, 42) * ver2.length)]; ontv = b; s.verleg = true; s.duur = 1.9; }
          } else if (zN < 0.24 && posA === 'VER'){
            var spitsen = veld.filter(function(j){ return j !== a && pl[bez][j].pos === 'AAN'; });
            if (spitsen.length){ s.b = b = spitsen[Math.floor(zaadje(s.m, 43) * spitsen.length)]; ontv = b; s.kopd = true; s.duur = 2.2; }
          }
        }
        /* voor een kaart: de laatste pass gaat naar wie straks onderuit wordt gehaald */
        if (slO > 0 && ontv !== slO){
          s.ingooi = s.terug = s.actie = s.een2 = s.fout = s.verleg = s.kopd = false; s.c = null;
          if (s.a === slO){ s.a = a = veld.filter(function(j){ return j !== slO; }).sort(dichtbij(slO))[0]; }
          s.b = b = slO; ontv = slO; s.duur = 0.9;
        }
      });
    })();
    /* strafschoppen na een gelijkspel in de beker */
    if (sim.pens){
      var ps = [0, 0];
      sim.pens.reeks.forEach(function(p, n){
        if (p.raak) ps[p.k]++;
        /* waar de bal heen gaat (links, midden, rechts) en hoe een misser misgaat: gestopt, naast of over */
        var h = zaadje(n + 1, 31), hoek = h < 0.4 ? 0 : h < 0.55 ? 1 : 2, m2 = zaadje(n + 1, 47), mis = p.raak ? '' : m2 < 0.6 ? 'gered' : m2 < 0.82 ? 'naast' : 'over';
        segs.push({ m: eindM, soort: 'pen', pen: p, nr: n, hoek: hoek, mis: mis, hoog: zaadje(n + 1, 53) < 0.35, stand: ps.slice(), duur: 3.4 });
      });
      segs.push({ m: eindM, soort: 'pens', stand: sim.pens.stand, duur: 4.5 });
    }
    /* de stand voor elk stuk, en de wedstrijdklok (elke minuut 60 seconden, verdeeld over zijn stukken) */
    (function(){
      var sc = [0, 0], perM = {};
      segs.forEach(function(s){
        s.sc = sc.slice(); if (s.soort === 'kans' && s.mom.s === 'goal') sc = s.mom.stand.slice();
        if (s.soort !== 'intro' && s.soort !== 'opst' && s.soort !== 'begin' && s.soort !== 'rust' && s.soort !== 'eind' && s.soort !== 'pen' && s.soort !== 'pens') (perM[s.m] = perM[s.m] || []).push(s);
      });
      Object.keys(perM).forEach(function(m){ var tot = 0, cum = 0; perM[m].forEach(function(s){ tot += s.duur; }); perM[m].forEach(function(s){ s.klok0 = (m - 1) * 60 + cum / tot * 60; cum += s.duur; s.klok1 = (m - 1) * 60 + cum / tot * 60; }); });
    })();
    /* de samenvatting: alle goals, en verder de mooiste momenten, samen ongeveer een minuut */
    /* (v751) het kaartje bij een moment in de samenvatting: de minuut en wat je gaat zien */
    function samenLabel(s){
      var x = s.samNoot || s.mom || {}, wie = function(n){ var d = String(n || '').split(' '); return d.length > 1 ? d.slice(1).join(' ') : d[0]; };
      var l = x.s === 'rood' ? 'Rode kaart ' + wie(x.naam) : x.s === 'geel' ? 'Gele kaart ' + wie(x.naam) : x.s === 'wissel' ? 'Wissel: ' + wie(x['in']) + ' voor ' + wie(x.uit) : x.sh === 'pen' ? 'Strafschop' : x.sh === 'hoek' ? 'Hoekschop' : x.sh === 'vrij' ? (x.kop ? 'Voorzet uit een vrije trap' : 'Vrije trap') :
        ({ afstand: 'Afstandsschot', krul: 'Krulbal', stift: 'Stiftje', intik: 'Intikker', ineens: 'Ineens', volley: 'Volley', omhaal: 'Omhaal' }[x.mSoort || ''] || (x.groot ? 'Grote kans' : s.counter ? 'Counter' : s.soort === 'kans' && x.naam ? wie(x.naam) : ''));
      return l ? ' · ' + l : '';
    }
    function kiesSamen(){
      var goals = segs.filter(function(s){ return s.soort === 'kans' && s.mom.s === 'goal'; }), tijd = 0, kand = [];
      /* (v751) de samenvatting kiest niet meer met een lot tussen gelijke kansen: grote kansen, bijzondere schoten en de slotfase
         van een spannende wedstrijd gaan voor. De beslissende goal (of anders de mooiste) krijgt altijd zijn herhaling */
      /* (v751) een kans begint 1,2 s voor het schot en loopt op gewone snelheid door tot het eind; daarna blijft het beeld nog even staan,
         zodat je de afloop echt ziet. Een goal zonder herhaling krijgt zo anderhalve seconde om uit te juichen */
      var knip = function(q, hold){ q.fS0 = 0.6 - Math.min(0.6, 1.2 / q.duur); q.fS1 = 1; q.holdS = hold; q.duurS = (1 - q.fS0) * q.duur + hold; return q.duurS; };
      var krap = Math.abs(sim.score[0] - sim.score[1]) <= 1, mooi = { omhaal: 3, volley: 2, stift: 2, krul: 1 };
      var besl = !goals.length ? null : krap ? goals[goals.length - 1].mom : (goals.filter(function(g){ return mooi[g.mom.mSoort] >= 2; })[0] || {}).mom || null;
      segs.forEach(function(s){
        if (s.soort === 'intro'){ s.inSamen = true; tijd += s.duurS; return; }
        if (s.soort === 'eind'){ s.inSamen = true; s.duurS = s.duur + 1.4; tijd += s.duurS; return; }
        if (s.soort === 'pens'){ s.inSamen = true; tijd += s.duur; return; }
        /* (v751) het rustbord blijft kort staan, zodat je het verloop kunt volgen */
        if (s.soort === 'rust'){ s.inSamen = true; s.duurS = 2; tijd += 2; return; }
        if (s.soort === 'pen'){ s.inSamen = true; s.duurS = 2.6; tijd += 2.6; return; }
        if (s.soort === 'kans' && s.mom.s === 'goal'){ s.inSamen = true; tijd += knip(s, goals.length <= 2 || s.mom.var === 'goal' || s.mom === besl ? 0 : 1.5); return; }
        /* de herhaling van een goal waar de VAR naar kijkt hoort er altijd bij: daar valt de beslissing */
        if (s.soort === 'herhaal' && s.mom && s.mom.s === 'goal' && (goals.length <= 2 || (s.mom && (s.mom.var === 'goal' || s.mom === besl)))){ s.inSamen = true; tijd += s.duur; return; }
        if (s.soort === 'kans'){ var x = s.mom; kand.push([(x.sh === 'pen' ? 9 : x.extra === 'paal' || x.extra === 'lat' ? 8 : x.extra === 'buitenspel' && x.var ? 8 : x.s === 'redding' ? 6 : x.extra === 'buitenspel' ? 5 : 3) + (x.groot ? 2 : 0) + Math.min(2, (x.xg || 0) * 5) + (mooi[x.mSoort] || 0) + (x.mRed === 'voet' ? 1 : 0) + (x.mBijna ? 2 : 0) + (x.mTwee ? 1.5 : 0) + (x.dubbel ? 3 : x.los ? 1 : 0) + (krap && x.m >= 80 ? 1.5 : 0), s]); }
        if (s.soort === 'kaart') kand.push([s.mom.s === 'rood' ? 10 : 4.6, s]);
        if (s.soort === 'wissel' && s.mom && s.mom.s === 'wissel') kand.push([2.2, s]);
        /* met de motor zijn een kaart en een wissel geen eigen stuk maar een merkje in het doorlopende spel */
        if (s.soort === 'rust0' && s.mom && s.mT0 != null && (s.mom.s === 'rood' || s.mom.s === 'geel' || s.mom.s === 'wissel')) kand.push([s.mom.s === 'rood' ? 10 : s.mom.s === 'geel' ? 4.6 : 2.2, s]);
      });
      kand.sort(function(p1, p2){ return p2[0] - p1[0] || zaadje(p1[1].m, 21) - zaadje(p2[1].m, 21); });
      var nWis = 0, nGeel = 0, nKans = 0, maxKans = goals.length >= 5 ? 4 : 99, MAXT = 74;
      kand.forEach(function(x){
        var q = x[1], isWis = q.mom && q.mom.s === 'wissel', isGeel = q.soort !== 'kans' && q.mom && q.mom.s === 'geel';
        if ((isWis && nWis >= 3) || (isGeel && nGeel >= 4)) return;
        if (q.soort === 'rust0'){
          /* de seconden voor de overtreding en de kaart zelf; bij een wissel alleen het moment dat de nieuwe man erin komt */
          var ix = segs.indexOf(q), vr = segs[ix - 1], na = segs[ix + 1], L0 = q.mom.s === 'rood' ? 2.2 : q.mom.s === 'geel' ? 1.6 : 0, L1 = q.mom.s === 'rood' ? 2.2 : q.mom.s === 'geel' ? 1.6 : 2.2;
          var okV = L0 && vr && vr.soort === 'rust0' && !vr.mom && vr.mT0 != null && !vr.inSamen, okN = na && na.soort === 'rust0' && !na.mom && na.mT0 != null && !na.inSamen;
          var dV = okV ? Math.min(L0, vr.duur) : 0, dN = okN ? Math.min(L1, na.duur) : 0;
          if (dN < 1.2 || tijd + dV + dN > MAXT) return;
          if (dV){ vr.inSamen = true; vr.fS0 = 1 - dV / vr.duur; vr.fS1 = 1; vr.duurS = dV; vr.samNoot = q.mom; }
          na.inSamen = true; na.fS0 = 0; na.fS1 = dN / na.duur; na.duurS = dN; na.samNoot = q.mom;
          tijd += dV + dN; if (isWis) nWis++; if (isGeel) nGeel++; return;
        }
        if (q.soort === 'kans'){ if (nKans >= maxKans) return; var dk = (1 - (0.6 - Math.min(0.6, 1.2 / q.duur))) * q.duur + 0.45; if (tijd + dk > 64) return; q.inSamen = true; tijd += knip(q, 0.45); nKans++; return; }
        /* een kaart of wissel met een eigen stuk (wedstrijden zonder motor): op gewone snelheid */
        var d = q.soort === 'wissel' ? Math.min(q.duur, 2.6) : q.duur; if (tijd + d > MAXT) return; q.inSamen = true; q.fS0 = 0; q.fS1 = d / q.duur; q.holdS = 0; q.duurS = d; tijd += d; if (isWis) nWis++; if (isGeel) nGeel++;
      });
      /* (v10) de herhaling van een bijna-goal hoort er alleen bij als de kans zelf in de samenvatting zit */
      segs.forEach(function(s, ix){ if (s.soort !== 'herhaal' || !s.mom || s.mom.s === 'goal') return; var kq = segs[ix - 1]; if (!kq || kq.soort !== 'kans' || kq.mom !== s.mom || !kq.inSamen || tijd + s.duur > MAXT) return; s.inSamen = true; tijd += s.duur; });
      /* keurt de VAR een goal af, dan valt de beslissing pas in het stuk erna: dat hoort bij de samenvatting, anders breekt het af bij 'De VAR kijkt mee' */
      segs.forEach(function(s){ if (s.soort !== 'na' || !s.mom || s.mom.var !== 'bs') return; if (!segs.some(function(k){ return k.soort === 'kans' && k.mom === s.mom && k.inSamen; })) return; s.inSamen = true; s.duurS = s.duur; tijd += s.duur; });
      st.samenDuur = tijd;
    }
    kiesSamen();
    /* wanneer wie met rood van het veld gaat (laat in het kaartmoment); opnieuw als de tijden veranderen */
    /* de voetbalmotor (clubbaas-motor.js, proef achter een schakelaar): rekent het spel tussen de momenten een keer door
       en geeft een spoor terug. De oude tekening van balbezit, opbouw en kans staat dan uit; de rest tekent eroverheen. */
    var MO = null, MOb = null, MOf = null;
    /* vrij spel: de stukken van de herhaling opnieuw opgebouwd uit wat de motor liet gebeuren. Elk schot wordt een kans
       (het schot op 0,6 van het stuk, zoals overal), elk doelpunt krijgt een herhaling, de rest is doorlopend spel.
       Zo werken het verslag, de cijfers, de spelerscijfers, het juichen en de duik van de keeper vanzelf mee. */
    function vrijSegs(){
      segs.forEach(function(s){ s.mT0 = null; });
      var eng = segs.slice(), kop = eng.filter(function(s){ return s.soort === 'intro' || s.soort === 'opst' || (s.soort === 'begin' && !s.hf); });
      var jR = VW.jSpel, PER = VW.PER, segRust = eng.filter(function(s){ return s.soort === 'rust' && !s.verl; })[0], segVerl = eng.filter(function(s){ return s.soort === 'rust' && s.verl; })[0], staart = eng.filter(function(s){ return s.soort === 'pen' || s.soort === 'pens'; }), segEind = eng.filter(function(s){ return s.soort === 'eind'; })[0];
      var H = VW.H, moms = VW.kansen, noten = VW.noten.slice();
      var klokVan = VW.klok, perVan = function(mt){ for (var q = 0; q < PER.length; q++) if (mt < PER[q].b) return PER[q]; return PER[PER.length - 1]; };
      /* welke schoten krijgen een eigen stuk: alle doelpunten, en de andere als ze niet over een ander stuk heen vallen */
      var gekozen = [], past = function(x){ var a = x.vT - 2.52, b = x.vT + 1.68; return a >= 0 && !gekozen.some(function(y){ return a < y.vT + 1.68 + 0.3 && b > y.vT - 2.52 - 0.3; }); };
      moms.forEach(function(x){ if (x.s === 'goal' && past(x)) gekozen.push(x); });
      moms.forEach(function(x){ if (x.s !== 'goal'){ var pz = perVan(x.vT); if (x.vT - 2.52 >= pz.a && x.vT + 1.68 <= pz.b && past(x)) gekozen.push(x); } });
      gekozen.sort(function(a, b){ return a.vT - b.vT; });
      /* een schot zonder eigen stuk (vlak na een ander schot) komt als losse regel in het verslag en telt mee in de stand */
      moms.forEach(function(x){ if (gekozen.indexOf(x) < 0) noten.push(x); });
      noten.sort(function(a, b){ return a.vT - b.vT; });
      var uit = kop.slice(), sc = [0, 0], ni = 0;
      function deel(a, b, tempo){ if (b - a < 0.08) return; var kl = klokVan(a); uit.push({ m: Math.max(1, Math.min(90, 1 + Math.floor(kl / 60))), soort: 'rust0', duur: (b - a) / (tempo || 1), mDuur: b - a, mT0: a, mJ: jR, klok0: kl, klok1: klokVan(b), sc: sc.slice() }); }
      /* (motorversie 11) valt er 25 tellen lang geen schot, dan speelt het middenveld twee keer zo snel af. Tussendoor gaat het steeds even
         terug naar het gewone tempo, ook zonder dat er een kans komt: anders verklapt het tempo wat er gaat gebeuren. mDuur is de tijd van de motor */
      var vlotAan = ECHT && w.sim.motor.v >= 11, laatst = 0;
      function stuk(a, b){
        var van = Math.max(a + 3, laatst + 25), tot = b - 4, n = 0;
        if (!vlotAan || tot - van < 6){ deel(a, b); return; }
        deel(a, van);
        while (van < tot){ var lot = zaadje(Math.round(van), 91), e = van + (n % 2 ? 3 + 2 * lot : 16 + 10 * lot); if (tot - e < 3) e = tot; deel(van, e, n % 2 ? 1 : 2); van = e; n++; }
        deel(tot, b);
      }
      function spel(a, b){
        var t0 = a;
        while (ni < noten.length && (noten[ni].vT < b || b >= PER[PER.length - 1].b)){   /* een schot op de laatste tel (net na het einde) hoort er ook nog bij */
          var nt = noten[ni++], tt = Math.max(t0, Math.min(nt.vT, b - 0.06));
          stuk(t0, tt); if (tt - t0 < 0.08) tt = t0;
          if (nt.s === 'goal') sc = nt.stand.slice(); if (nt.xg != null) laatst = nt.vT;
          uit.push({ m: nt.m, soort: 'rust0', mom: nt, duur: 0.05, mT0: tt, mJ: jR, klok0: klokVan(tt), klok1: klokVan(tt + 0.05), sc: sc.slice() });
          t0 = tt + 0.05;
        }
        stuk(t0, b);
      }
      kop.forEach(function(s){ if (s.aanv){ s.mT0 = PER[0].a; s.mJ = jR; s.stil = 1; s.klok0 = s.klok1 = klokVan(PER[0].a); s.sc = [0, 0]; } });
      PER.forEach(function(pz, hf){
        var t = pz.a, hBest = null; laatst = Math.max(laatst, pz.a - 10);
        if (hf > 0){ var kla = klokVan(pz.a); uit.push({ m: Math.max(1, 1 + Math.floor(kla / 60)), soort: 'begin', aanv: 1, hf: hf, duur: 3.2, mT0: pz.a, mJ: jR, stil: 1, klok0: kla, klok1: kla, sc: sc.slice() }); }
        gekozen.forEach(function(x){
          var a = x.vT - 2.52; if (a < t - 0.001 || a >= pz.b) return;
          spel(t, a); x.mT0 = a; x.mD = 4.2; x.mJ = jR; laatst = x.vT;
          /* (v750) wanneer ligt de bal echt in het doel? De motor laat een schot van ver langer onderweg zijn dan de 0,34 s waar de effecten op rekenen */
          /* (v750) elk schot uit het spel krijgt een eigen karakter, afgeleid van de afstand, de pass ervoor en een vast lot per minuut:
             afstandsschot, krulbal, stiftje, intikker, volley of omhaal. Het verandert alleen het beeld en de tekst, niet de wedstrijd */
          /* een strafschop of een vrije trap die er direct op gaat, heeft geen aangever. In oudere wedstrijden staat er soms wel een bij: die noemen we niet */
          x.mZelf = x.sh === 'pen' || (x.sh === 'vrij' && !MO.ev.some(function(q){ return q.s === 'schot' && q.kop && q.t === x.vT; }));
          x.mSoort = '';
          if (!x.sh && x.pad && x.pad.length){
            var sdx = (x.pad[0][0] - (x.k ? 0 : 100)) * 1.05, sdy = (x.pad[0][1] - 50) * 0.68, sd = Math.hypot(sdx, sdy), lot = zaadje(x.m, 61 + x.k), hoogIn = false, ineens = false;
            for (var pi2 = MO.ev.length - 1; pi2 >= 0; pi2--){ var pe = MO.ev[pi2]; if (pe.t > x.vT) continue; if (pe.t < x.vT - 3) break; if (pe.s === 'pass'){ ineens = pe.k === x.k && pe.nk === x.k && pe.naar === x.sp && pe.t + (pe.T || 0) > x.vT - 0.5; hoogIn = ineens && pe.hoog > 0; break; } }
            x.mSoort = hoogIn && sd < 22 ? (lot < 0.35 ? 'omhaal' : 'volley') : ineens && sd < 20 && lot < 0.12 ? 'omhaal' : ineens && sd < 20 && lot < 0.4 ? 'volley' : sd >= 23 ? 'afstand' : sd < 9 ? 'intik' : ineens ? 'ineens' : sd < 15 && lot < 0.3 ? 'stift' : sd >= 12 && lot > 0.62 ? 'krul' : ''; if (x.over && (x.mSoort === 'krul' || x.mSoort === 'stift' || x.mSoort === 'intik')) x.mSoort = '';   /* (v771) over de lat is geen krulbal, stiftje of intikker */
            if (x.kop) x.mSoort = '';   /* een kopbal uit een voorzet is geen volley of omhaal */
          }
          /* (motorversie 11) kwam de keeper vlak voor dit schot echt zijn doel uit? Dan staat hier wanneer. Alleen dan zegt de herhaling dat ook */
          x.mUit = null; for (var ku = 0; ku < MO.ev.length; ku++){ var kue = MO.ev[ku]; if (kue.t > x.vT) break; if (kue.s === 'keeuit' && kue.k !== x.k && kue.t > x.vT - 3) x.mUit = kue.t; }
          /* wanneer de laatste pass vertrok (mPas) en aankwam (mPasT), of het een steekbal was, en vanaf wanneer de schutter de bal zelf heeft
             (mHeeft). Daar kiest het commentaar zijn zin op, en niet op een vast deel van het stuk. mPlek: waar hij de bal kreeg */
          x.mPas = x.mPasT = null; x.mSteek = false; x.mPlek = '';
          for (var ap = MO.ev.length - 1; ap >= 0; ap--){ var ape = MO.ev[ap]; if (ape.t > x.vT) continue; if (ape.t < x.vT - 8 || x.mPas != null && ape.t < x.mPas - 0.1) break;
            if (x.mPas == null && ape.s === 'pass' && ape.k === x.k && ape.nk === x.k && ape.naar === x.sp && ape.i !== x.sp){ x.mPas = ape.t; x.mPasT = Math.min(x.vT, ape.t + (ape.T || 0)); }
            else if (x.mPas != null && ape.s === 'steek' && ape.k === x.k && ape.naar === x.sp) x.mSteek = true; }
          /* mEer: een eerder schot van dezelfde ploeg dat nog in dit stuk valt. Zonder kreet lijkt de bal ineens los te liggen. De kreet blijft
             tot de laatste pass of tot de schutter de bal heeft */
          x.mEer = null;
          for (var es = 0; es < MO.ev.length; es++){ var ese = MO.ev[es]; if (ese.t > x.vT - 0.3) break;
            if (ese.s === 'schot' && ese.uit && ese.k === x.k && ese.t > a - 0.4){ x.mEer = { t: ese.t, i: ese.i, kop: ese.kop, pt: null, lat: 0, rt: ese.t + 0.4, uit: ese.uit === 'redding' ? (ese.los ? 'Hij laat hem los!' : 'Gered!') : ese.uit === 'blok' ? 'Geblokt!' : ese.over ? 'Over!' : 'Naast!' }; if (ese.uit === 'naast') x.mEer.rt = null; }
            else if (ese.s === 'paal' && ese.k === x.k && x.mEer){ x.mEer.pt = ese.t; x.mEer.lat = ese.lat; } }
          for (x.mHeeft = x.vT; x.mHeeft > x.vT - 2.6 && MO.op(x.mHeeft - 0.05).houder === x.k * 11 + x.sp; ) x.mHeeft -= 0.05;
          if (x.mEer) x.mEer.tot = Math.min(x.vT - 0.05, x.mPas != null && x.mPas > x.mEer.t ? x.mPas : x.mHeeft > x.mEer.t + 0.3 ? x.mHeeft : x.vT, x.mEer.t + 2);
          if (x.mPasT != null){ var apo = MO.op(x.mPasT), adx = Math.abs(apo.x[x.k * 11 + x.sp] - (x.k ? 0 : 100)) * 1.05, ady = Math.abs(apo.y[x.k * 11 + x.sp] - 50) * 0.68; x.mPlek = adx < 16.5 && ady < 20.16 ? 'in' : Math.hypot(adx, ady) < 28 ? 'voor' : 'ver'; }
          /* (v750) ook de verdediging krijgt een gezicht: hoe de keeper redt (klemvast, over de lat, weggebokst, met de voet)
             en welke verdediger een schot blokt. Alleen beeld en tekst */
          /* (v773) hoe de keeper redt volgt uit het spoor van de motor: volgt er binnen 2 s een hoekschop, dan tikte hij hem weg;
             een grote kans van dichtbij is een voetredding; anders pakt hij hem klemvast (de motor geeft hem de bal) */
          x.mRed = ''; x.mRt = null; x.mRz = 0; if (x.s === 'redding' && x.sh !== 'pen'){ var rTik = false;
            for (var rj = 0; rj < MO.ev.length; rj++){ var re = MO.ev[rj]; if (re.t > x.vT + 2) break; if (re.s === 'hoek' && re.k === x.k && re.t >= x.vT - 0.001){ rTik = true; break; } }
            var rsd = x.pad && x.pad.length ? Math.hypot((x.pad[0][0] - (x.k ? 0 : 100)) * 1.05, (x.pad[0][1] - 50) * 0.68) : 99;
            x.mRed = x.los ? 'boks' : rTik ? 'tik' : x.groot && rsd < 11 ? 'voet' : 'vang';   /* (v10) x.los: de keeper laat hem los, de bal springt terug */
            /* wanneer de bal bij de keeper is, en hoe ver hij opzij moet reiken (een meter reikt hij zelf) */
            var rok = 1 - x.k, rkee = rok * 11 + keeperVan(rok), rdir = rok ? 1 : -1;
            for (var rt = x.vT; rt < x.vT + 1.4; rt += 0.02){ var ro = MO.op(rt); if ((ro.bal.x - ro.x[rkee]) * rdir >= 0 || (!rTik && ro.houder === rkee)){ x.mRt = rt; var rd = ro.bal.y - ro.y[rkee]; if (rTik && Math.abs(rd) > 1.47) x.mRz = rd - (rd > 0 ? 1.47 : -1.47); break; } } }
          /* (v10) de keeper liet los: komt er binnen 3 s een reboundschot van dezelfde ploeg, dan hoort de kreet daarbij */
          x.mRb = null; if (x.los) for (var lj = 0; lj < MO.ev.length; lj++){ var le = MO.ev[lj]; if (le.t > x.vT + 3) break; if (le.s === 'schot' && le.reb && le.k === x.k && le.t > x.vT){ x.mRb = { t: le.t, uit: le.uit, over: !!le.over }; break; } }
          /* (v773) een dribbel langs twee man in de 5 s voor het schot van dezelfde speler */
          x.mTwee = false; for (var tj = 0; tj < MO.ev.length; tj++){ var te = MO.ev[tj]; if (te.t > x.vT) break; if (te.t >= x.vT - 5 && te.s === 'drib' && te.k === x.k && te.i === x.sp && dribInfo(tj).twee){ x.mTwee = true; break; } }
          x.mBlok = -1; if (x.blok){ var bo = MO.op(x.vT + 0.25), ok = 1 - x.k, bd = 1e9, kee = -1, kx = 1e9, bi;
            for (bi = 0; bi < 11; bi++){ var gx = Math.abs(bo.x[ok * 11 + bi] - (ok ? 100 : 0)); if (gx < kx){ kx = gx; kee = bi; } }
            for (bi = 0; bi < 11; bi++) if (bi !== kee){ var bdd = Math.hypot((bo.x[ok * 11 + bi] - bo.bal.x) * 1.05, (bo.y[ok * 11 + bi] - bo.bal.y) * 0.68); if (bdd < bd){ bd = bdd; x.mBlok = bi; } } }
          /* (v772) rakelings naast of net over: hoe ver gaat de bal naast de paal op het moment dat hij de doellijn passeert? Buiten de paal
             en binnen 1 m is het een bijna-goal; gaat hij (bij een oudere motor) binnen de palen over de lijn, dan niet. Over de lat telt
             als bijna bij een echte kans. Alleen beeld en tekst: MO.op leest alleen */
          x.mBijna = false; if (x.s === 'naast' && !x.blok && !x.extra && x.sh !== 'pen' && x.sh !== 'hoek'){ if (x.over) x.mBijna = (x.xg || 0) >= 0.15;
            else for (var nj = 0; nj < MO.ev.length; nj++){ var ne = MO.ev[nj]; if (ne.t > x.vT + 1.5) break; if (ne.s === 'naast' && ne.k === x.k && ne.t >= x.vT - 0.001){
              var nv = MO.op(x.vT).bal, nyl = null; for (var ntb = x.vT + 0.02; ntb <= ne.t + 0.001 && nyl == null; ntb += 0.02){ var no = MO.op(ntb).bal, nx0 = nv.x * 1.05, nx1 = no.x * 1.05;
                for (var gl = 0; gl <= 105; gl += 105) if (nx0 !== nx1 && (nx0 - gl) * (nx1 - gl) <= 0) nyl = (nv.y + (no.y - nv.y) * (gl - nx0) / (nx1 - nx0)) * 0.68; nv = no; }
              var ndl = Math.abs((nyl != null ? nyl : MO.op(ne.t).bal.y * 0.68) - 34) - 3.66; x.mBijna = ndl >= 0 && ndl < 1; break; } } }
          /* (v10) wanneer de bal van de motor de paal of de lat raakt: daar horen de kreet en het geluid bij */
          x.mPt = null; if (x.extra === 'paal' || x.extra === 'lat') for (var pj = 0; pj < MO.ev.length; pj++){ var pe2 = MO.ev[pj]; if (pe2.t > x.vT + 1.5) break; if (pe2.s === 'paal' && pe2.k === x.k && pe2.t >= x.vT - 0.001){ x.mPt = pe2.t; break; } }
          x.mG = null; if (x.s === 'goal') for (var gi = 0; gi < MO.ev.length; gi++){ var ge = MO.ev[gi]; if (ge.t > x.vT + 1.3) break; if (ge.s === 'goal' && ge.k === x.k && ge.t >= x.vT - 0.001){ x.mG = ge.t; break; } }
          /* (v775) het doelpunt in beeld: het moment dat de bal van de motor de lijn passeert (mLijn), hoe hard (mLv), in welke hoek (mGy)
             en hoe hoog (mGz, deel van de lat) hij binnenkomt, en hoe ver de keeper opzij duikt (mKz). Alles uit zaadje en MO.op: alleen beeld */
          x.mLijn = null; if (x.mG != null){ var lp = MO.op(x.vT).bal, lt = x.vT;
            for (var lt2 = x.vT + 0.01; lt2 <= x.mG + 0.6; lt2 += 0.01){ var lo = MO.op(lt2).bal; if ((lo.x <= 0 && lp.x > 0) || (lo.x >= 100 && lp.x < 100)){ var luu = ((lo.x <= 0 ? 0 : 100) - lp.x) / ((lo.x - lp.x) || 1e-6); x.mLijn = lt + (lt2 - lt) * luu; x.mLy = lp.y + (lo.y - lp.y) * luu; x.mLv = Math.abs(lo.x - lp.x) / (lt2 - lt); break; } lp = lo; lt = lt2; }
            if (x.mLijn == null){ x.mLijn = x.mG; x.mLy = MO.op(x.mG).bal.y; x.mLv = 20; }
            var gl1 = zaadje(x.m, 71 + x.k), gl2 = zaadje(x.m, 73 + x.k), gl3 = zaadje(x.m, 79 + x.k), gdv = x.mLy - 50, grc = Math.abs(gdv) < 0.6 ? (gl1 < 0.5 ? -1 : 1) : gdv < 0 ? -1 : 1;
            /* (v775) passeert de bal van de motor de lijn buiten de palen (een schot uit een krappe hoek), dan buigt het beeld hem
               vanaf het schot in een boog via het veld de korte hoek in, zodat hij van voren binnenkomt en niet langs de lijn door het zijnet */
            x.mKrap = Math.abs(gdv) > 5.4 && x.sh !== 'pen';
            if (x.mKrap){ var kp0 = MO.op(x.vT).bal; x.mP0 = { x: mvx(kp0.x), y: kp0.y }; }
            x.mGy = 50 + grc * (x.mKrap ? 2.8 + gl2 * 1.2 : gl1 < 0.42 ? 3 + gl2 * 0.6 : gl1 < 0.78 ? 1.6 + gl2 * 1.2 : Math.min(1.2, Math.abs(gdv)));
            var gsr = x.sh === 'pen' ? 'pen' : x.kop ? 'kop' : x.mKrap ? 'krul' : x.mSoort;
            x.mGz = Math.min(0.95, gsr === 'stift' ? 0.35 + gl3 * 0.35 : gsr === 'afstand' ? (gl3 < 0.6 ? 0.8 + gl3 * 0.25 : 0.05 + gl3 * 0.15) : gsr === 'kop' ? 0.1 + gl3 * 0.45 : gsr === 'volley' || gsr === 'omhaal' ? 0.3 + gl3 * 0.6 : gsr === 'krul' ? 0.45 + gl3 * 0.5 : gsr === 'intik' ? gl3 * 0.12 : gsr === 'pen' ? (gl3 < 0.5 ? gl3 * 0.3 : 0.4 + (gl3 - 0.5) * 1.1) : gl3 * 0.65);
            /* de keeper: waar hij staat als de bal de lijn passeert; hoe ver hij duikt rekent kzDuik uit (dat hangt af van liggend of staand) */
            x.mKy = MO.op(x.mLijn).y[(1 - x.k) * 11 + keeperVan(1 - x.k)]; x.mKz = 0; x.mKo = null; }
          uit.push({ m: x.m, soort: 'kans', mom: x, duur: 4.2, mT0: a, mJ: jR, klok0: klokVan(a), klok1: klokVan(a + 4.2), sc: sc.slice() });
          /* (v10) de mooiste bijna-goal van de helft krijgt ook een herhaling: dubbele redding, paal of lat, grote redding, rakelings naast.
             De schotlijn loopt van het schot tot het moment van raken (paal, keeper) of 0,6 s; daar staat de herhaling even stil */
          x.mHt = null; x.mL = x.s === 'goal' ? { a: x.vT, b: x.mG != null ? x.mG : x.vT + 0.6 } : null;
          if (x.s !== 'goal'){ var hw = x.dubbel ? 10 : x.extra === 'paal' || x.extra === 'lat' ? 9 : x.s === 'redding' && x.groot ? 7 : x.mBijna ? 6 : 0;
            if (hw){ hw += Math.min(2, (x.xg || 0) * 5); if (!hBest || hw > hBest.w) hBest = { w: hw, x: x, i: uit.length }; } }
          if (x.s === 'goal'){ sc = x.stand.slice(); uit.push({ m: x.m, soort: 'herhaal', mom: x, duur: 4, klok0: klokVan(a + 4.2), klok1: klokVan(a + 4.2), sc: sc.slice() }); }
          t = a + 4.2;
        });
        spel(t, pz.b);
        if (hBest){ var hx = hBest.x, hk = uit[hBest.i - 1], hRaak = hx.mPt != null ? hx.mPt : hx.s === 'redding' && hx.mRt != null ? hx.mRt : null;
          hx.mHt = hRaak != null ? hRaak : hx.vT; hx.mL = { a: hx.vT, b: hRaak != null ? Math.min(hRaak, hx.vT + 1.2) : hx.vT + 0.6 };
          uit.splice(hBest.i, 0, { m: hx.m, soort: 'herhaal', bijna: 1, mom: hx, duur: 4, klok0: hk.klok1, klok1: hk.klok1, sc: hk.sc.slice() }); }
        var na = hf === PER.length - 1 ? segEind : hf === 0 ? segRust : hf === 1 ? segVerl : null; if (na){ na.sc = sc.slice(); uit.push(na); }
      });
      staart.forEach(function(s2){ uit.push(s2); });
      segs.length = 0; uit.forEach(function(s){ segs.push(s); });
      /* alleen de schoten met een eigen stuk tellen in het verslag en de cijfers; de uitslag komt van de motor */
      sim.momenten = gekozen.concat(noten).sort(function(a, b){ return a.vT - b.vT; }); sim.score = MO.score.slice(); sim.schoten = MO.schoten.slice(); sim.opDoel = MO.opDoel.slice();
      sim.bezit = VW.bezit.slice();
      kiesSamen();
      if (!ECHT && !document.getElementById('cbVrijStijl')){ var stl = document.createElement('style'); stl.id = 'cbVrijStijl'; stl.textContent = '.cb-waarom{display:none}'; document.head.appendChild(stl); }
    }
    if (window.CBMOTOR && (window.CBMOTOR_AAN || VRIJ) && !geenMotor){
      try {
        /* vrij spel: elke minuut even lang, samen twee helften van 250 seconden (daarop is de motor afgesteld) */
        if (VRIJ) segs.forEach(function(s){ if (s.soort === 'rust0') s.duur = 5.56; });
        segs.forEach(function(s){ if (s.soort === 'rust0') Object.keys(s).forEach(function(kk){ if (['m', 'soort', 'duur', 'bez', 'a', 'b', 'klok0', 'klok1'].indexOf(kk) < 0) delete s[kk]; }); if (s.soort === 'opbouw'){ s.mCounter = !!(s.counter && s.counter.steal); s.counter = null; } });
        MO = VRIJ ? VW.MO : window.CBMOTOR.reken({ pl: pl, segs: segs, tk0: tkBegin, norm: C.tactiek, bezit0: (sim.bezit ? sim.bezit[0] : 50) / 100, zaad: C.hash(w.dag + ':' + w.div + ':' + namen[0][0] + namen[1][0] + ':motor'), wie: slachtoffer,
          vrij: VRIJ ? { minSeg: true, kw: [0, 1].map(function(k){ return pl[k].map(function(q, i){ var e = sim.elf[k][i] || {}; return e.kw || 70; }); }), spelers: [0, 1].map(function(k){ return pl[k].map(function(q, i){ var e = sim.elf[k][i] || {}; return { kw: e.kw || 70, fit: e.fit == null ? 100 : e.fit, pf: e.pf || 1 }; }); }), bank: [0, 1].map(function(k){ return ((sim.bank || [])[k] || []).map(function(b){ return { pos: b.pos, kw: b.kw, fit: b.fit == null ? 100 : b.fit }; }); }), moeTot: tkBegin.map(function(tk){ return ({ laag: 18, midden: 28, hoog: 40 })[tk.druk] * ({ rustig: 0.8, normaal: 1, snel: 1.3 })[tk.tempo] * (tk.linie === 'hoog' ? 1.05 : 1) * 0.75; }), wissels: tkBegin.map(function(tk){ return ({ geen: [], normaal: [[62, 2, 85]], vroeg: [[55, 3, 90]], vijf: [[60, 3, 95], [75, 2, 100]] })[tk.wissels] || []; }) } : null });
        if (VRIJ){ vrijSegs(); var lz0 = $('cbLens'); if (lz0 && !ECHT && !$('cbVrijProef')){ var pv = document.createElement('div'); pv.id = 'cbVrijProef'; pv.textContent = 'Proef: vrije motor. Deze uitslag telt niet.'; pv.style.cssText = 'position:absolute;right:8px;top:44px;z-index:60;background:#14224C;color:#FBF6F1;font:600 13px Poppins,sans-serif;padding:4px 10px;border-radius:8px;pointer-events:none'; lz0.appendChild(pv); } }
        /* waar de bal van de motor in een tel naar een andere plek gaat (hoekschop, doelschop): van waar hij stil kwam te liggen tot kort erna */
        if (MO && MO.BF && !MO.sprong){ MO.sprong = []; for (var jb = 1; jb < MO.BX.length; jb++){ if (!(MO.BF[jb] & 1)) continue;
          var dsp = Math.hypot((MO.BX[jb] - MO.BX[jb - 1]) * 1.05, (MO.BY[jb] - MO.BY[jb - 1]) * 0.68); if (dsp < 4 || dsp > 45) continue;
          var ib = jb - 1; while (ib > 0 && jb - ib < 18 && Math.abs(MO.BX[ib - 1] - MO.BX[jb - 1]) < 0.3 && Math.abs(MO.BY[ib - 1] - MO.BY[jb - 1]) < 0.3) ib--;
          MO.sprong.push({ t0: ib * MO.dt, tj: jb * MO.dt, t1: jb * MO.dt + 0.3, van: { x: MO.BX[jb - 1], y: MO.BY[jb - 1], h: MO.BH[jb - 1] }, naar: { x: MO.BX[jb], y: MO.BY[jb] } }); } }
        if (!VRIJ) segs.forEach(function(s, j){ s.mT0 = MO.T0[j]; s.mJ = j; if (s.soort === 'kans' && s.mom){ s.mom.mT0 = MO.T0[j]; s.mom.mD = s.duur; s.mom.mJ = j; } });
        MOb = { x: new Float32Array(22), y: new Float32Array(22), fl: new Uint8Array(22), bal: { x: 50, y: 50, h: 0 } };
        st.mo = MO; segs.forEach(function(s){ if (s.soort === 'kans' && s.mom) s.counter = !!s.mom.mCounter; });
      } catch (e){ MO = null; if (window.console) console.warn('motor', e); }
    }
    var rood = [{}, {}];
    function tijden(){
      var t = 0; segs.forEach(function(s){ s.start = t; s.d = st.samen ? (s.inSamen ? s.duurS || s.duur : 0) : s.soort === 'rust0' && st.kansen ? 0.05 : s.duur; t += s.d; }); st.totaal = t;
      rood = [{}, {}]; segs.forEach(function(s){ if (s.mom && s.mom.s === 'rood') rood[s.mom.k][s.mom.sp] = s.start + s.d * 0.88; });
    }
    tijden();
    /* de spelerscijfers en de man van de wedstrijd: dezelfde rekensom als de krant (server: manVanDeWedstrijd) */
    var rapport = (function(){
      var cf = {}, lijst = [];
      [0, 1].forEach(function(k){ (sim.elf[k] || []).forEach(function(sp, i){
        var x = 6 + (sim.score[k] > sim.score[1 - k] ? 0.5 : sim.score[k] < sim.score[1 - k] ? -0.5 : 0);
        if (sim.score[1 - k] === 0 && sp.pos === 'KEE') x += 0.9;
        if (sim.score[1 - k] === 0 && sp.pos === 'VER') x += 0.4;
        var o = { naam: sp.naam, pos: sp.pos, k: k, i: i, x: x, g: 0, a: 0, r: 0, rd: 0 }; cf[k + '|' + sp.naam] = o; lijst.push(o);
      }); });
      sim.momenten.forEach(function(m){
        var g = cf[m.k + '|' + m.naam];
        if (m.s === 'goal' && g){ g.x += 1.1; g.g++; }
        if (m.s === 'goal' && m.asNaam){ var a = cf[m.k + '|' + m.asNaam]; if (a){ a.x += 0.6; a.a++; } }
        if (m.s === 'redding'){ var kp = lijst.filter(function(y){ return y.k !== m.k && y.pos === 'KEE'; })[0]; if (kp && kp.rd < 4){ kp.x += 0.25; kp.rd++; } }
        if (m.s === 'rood' && g){ g.x -= 2; g.r++; }
      });
      lijst.forEach(function(o){ o.c = Math.max(1, Math.min(o.g >= 3 ? 10 : 9.5, Math.round(o.x * 10) / 10)); });
      var best = lijst.slice().sort(function(p, q){ return q.x - p.x || q.g - p.g || q.a - p.a; })[0] || null;
      return { lijst: lijst, best: best };
    })();
    var cijferT = function(c){ return c.toFixed(1).replace('.', ','); };
    (function(){
      var vak = $('cbRapport'); if (!vak || !rapport.lijst.length) return;
      vak.innerHTML = '<div class="cb-kaart cb-wcijf"><h3>Spelerscijfers</h3><p class="cb-klein" style="margin:0 0 8px">Een goal, een assist, de nul houden, reddingen en de uitslag tellen mee.</p><div class="cb-rap2">' + [0, 1].map(function(k){
        return '<div><b class="cb-rapclub"><i style="background:' + ring[k] + '"></i>' + esc(ploeg[k].naam) + '</b><ol>' + rapport.lijst.filter(function(o){ return o.k === k; }).map(function(o){
          return '<li' + (o === rapport.best ? ' class="mvp"' : '') + '><small>' + o.pos + '</small><span>' + esc(o.naam) + (o.g ? ' <i class="g">' + o.g + (o.g === 1 ? ' goal' : ' goals') + '</i>' : '') + (o.a ? ' <i>' + o.a + (o.a === 1 ? ' assist' : ' assists') + '</i>' : '') + (o.r ? ' <i class="r">rood</i>' : '') + (o === rapport.best ? ' <i class="m">man van de wedstrijd</i>' : '') + '</span><em class="' + (o.c >= 8 ? 'top' : o.c < 5.5 ? 'laag' : '') + '">' + cijferT(o.c) + '</em></li>';
        }).join('') + '</ol></div>';
      }).join('') + '</div></div>';
    })();
    /* na afloop: waar had elke ploeg de bal (uit de opbouw, de passes en de kansen) */
    (function(){
      var vak = $('cbHeat'); if (!vak) return;
      var NX = 21, NY = 14, tel = [[], []];
      for (var k = 0; k < 2; k++) for (var c = 0; c < NX * NY; c++) tel[k][c] = 0;
      function zet(k, p, g){ var cx = Math.max(0, Math.min(NX - 1, Math.floor(p.x / 100 * NX))), cy = Math.max(0, Math.min(NY - 1, Math.floor(p.y / 100 * NY))); tel[k][cy * NX + cx] += g || 1; }
      segs.forEach(function(sg){
        if (sg.soort === 'rust0' && !sg.verlies && sg.a != null){ var r = [sg.a, sg.b].concat(sg.c != null ? [sg.c] : []); for (var i = 0; i < r.length - 1; i++) for (var q = 0; q <= 4; q++) zet(sg.bez, lerp(basis(sg.bez, r[i]), basis(sg.bez, r[i + 1]), q / 4)); }
        else if (sg.soort === 'opbouw') sg.keten.forEach(function(j){ zet(sg.voor.k, basis(sg.voor.k, j), 1.5); });
        else if (sg.soort === 'kans' && sg.mom.pad) sg.mom.pad.slice(0, -1).forEach(function(p){ zet(sg.mom.k, { x: p[0], y: p[1] }, 2); });
      });
      var lijnen = '<g fill="none" stroke="#EEF2FF" stroke-width=".45" opacity=".55"><rect x="2" y="2" width="101" height="64"/><path d="M52.5 2V66"/><circle cx="52.5" cy="34" r="9.15"/><rect x="2" y="13.85" width="16.5" height="40.3"/><rect x="86.5" y="13.85" width="16.5" height="40.3"/></g>';
      vak.innerHTML = '<div class="cb-kaart"><h3>Waar had elke ploeg de bal?</h3><p class="cb-klein" style="margin:0 0 8px">Hoe feller de kleur, hoe vaker de bal daar was.</p><div class="cb-heat">' + [0, 1].map(function(k){
        var mx = Math.max.apply(null, tel[k]) || 1, cel = '';
        tel[k].forEach(function(v, c){ if (!v) return; cel += '<rect x="' + ((c % NX) * 105 / NX).toFixed(2) + '" y="' + (Math.floor(c / NX) * 68 / NY).toFixed(2) + '" width="' + (105 / NX + 0.3).toFixed(2) + '" height="' + (68 / NY + 0.3).toFixed(2) + '" fill="' + ring[k] + '" opacity="' + Math.min(1, 0.2 + Math.sqrt(v / mx)).toFixed(2) + '"/>'; });
        return '<figure><svg viewBox="0 0 105 68" role="img" aria-label="Waar ' + esc(ploeg[k].naam) + ' de bal had"><filter id="cbHeatB' + k + '"><feGaussianBlur stdDeviation="1.8"/></filter><rect width="105" height="68" rx="2" fill="#14224C"/><g filter="url(#cbHeatB' + k + ')">' + cel + '</g>' + lijnen + '</svg><figcaption>' + esc(ploeg[k].naam) + ' speelt naar ' + (k ? 'links' : 'rechts') + '</figcaption></figure>';
      }).join('') + '</div></div>';
    })();
    /* de spelers: 22 gezichtjes */
    var html = '';
    var club = ctx.club(); var mijnKant = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1;
    /* elke ploeg in zijn shirt: thuis het thuistenue, de uitploeg het uittenue (bij botsende kleuren een ander tenue); de keeper (de eerste) in geel */
    var kits = [w.thuis, w.uit].map(function(c, k){
      if (!k) return Object.assign({ k1: c.k1, k2: c.k2, patroon: c.patroon }, C.px && C.px(c, 't'));
      /* de uitploeg in het uittenue (een club zonder eigen uittenue: de standaard, wit of de tweede kleur) */
      var u1 = c.uitK1 || (c.k2 === '#FBF6F1' ? '#FBF6F1' : c.k2), u2 = c.uitK2 || c.k1, up = c.uitPat || 'effen';
      if (ring[1] === u1 || !(ring[1] === c.k1 || ring[1] === u2)) return Object.assign({ k1: u1, k2: u2, patroon: up }, C.px && C.px(c, 'u'));
      if (ring[1] === u2) return { k1: u2, k2: u1, patroon: 'effen' };
      return Object.assign({ k1: c.k1, k2: c.k2, patroon: c.patroon }, C.px && C.px(c, 't'));
    }), GEEL = { k1: '#F2D649', k2: '#14224C', patroon: 'effen' }, KEEPER = [null, null];
    /* (v815) de keeper draagt altijd het keeperstenue van zijn club, ook als het op een veldtenue lijkt. Alleen een oude wedstrijd zonder keeperstenue krijgt geel, groen of oranje */
    [w.thuis, w.uit].forEach(function(c, k){
      var ver = function(a, b){ return !C.kleurAfstand || C.kleurAfstand(a, b) > 0.1; }, kan = [Object.assign({ k1: c.keeK1, k2: c.keeK2 || '#14224C', patroon: c.keePat || 'effen' }, C.px && C.px(c, 'k')), GEEL, { k1: '#2FA36B', k2: '#14224C', patroon: 'effen' }, { k1: '#EA9836', k2: '#14224C', patroon: 'effen' }];
      KEEPER[k] = c.keeK1 ? kan[0] : kan.filter(function(q){ return q.k1 && ver(q.k1, kits[0].k1) && ver(q.k1, kits[1].k1) && (!k || ver(q.k1, KEEPER[0].k1)); })[0] || GEEL;
    });
    st.kitVan = function(k, i){ return i === 0 ? KEEPER[k] : kits[k]; };
    var gz = function(n, k, i){ return window.AVATAR ? (C.gezichtTenue ? C.gezichtTenue(n, 30, st.kitVan(k, i)) : AVATAR.svg(n, 30)) : ''; };
    st.gz = gz;
    [0, 1].forEach(function(k){ namen[k].forEach(function(n, i){ html += '<span class="cb-man' + (mijnKant < 0 ? '' : k === mijnKant ? ' eigen' : ' ander') + '" id="cbM' + k + '_' + i + '" style="--ring:' + ring[k] + '">' + gz(n, k, i) + '</span>'; }); });
    /* onder elke speler een schaduw op het gras */
    var schHtml = ''; [0, 1].forEach(function(k){ for (var i = 0; i < 11; i++) schHtml += '<i class="cb-msch" id="cbS' + k + '_' + i + '"></i>'; });
    $('cbMannen').innerHTML = schHtml + html + '<span class="cb-man cb-scheids" id="cbScheids" aria-hidden="true">' + (window.AVATAR ? (C.gezichtTenue ? C.gezichtTenue('Scheidsrechter ' + w.thuis.naam + w.uit.naam, 30, { k1: '#14224C', k2: '#F2D649', patroon: 'effen' }) : AVATAR.svg('Scheidsrechter', 30)) : '') + '<i class="cb-skaart"></i></span>';
    var scheids = $('cbScheids');
    var veld = $('cbWedVeld'), bal = $('cbBal'), schaduw = $('cbBalSchaduw'), sporen = [0, 1, 2, 3].map(function(n){ return $('cbSpoor' + n); }), mannen = [[], []], schad = [[], []];
    st.gevierd = {};
    [0, 1].forEach(function(k){ for (var i = 0; i < 11; i++){ mannen[k].push($('cbM' + k + '_' + i)); schad[k].push($('cbS' + k + '_' + i)); } });
    /* de tijdlijn: goals in de kleur van de ploeg, kaarten geel of rood, kansen als stipje */
    function streepjes(){
      $('cbStreepjes').innerHTML = sim.momenten.filter(function(x){ return x.s !== 'wissel'; }).map(function(x){
        var s = segs.filter(function(y){ return y.mom === x; })[0];
        if (!s || (st.verstop && s.start > st.t)) return '';
        var links = (s.start / st.totaal * 100).toFixed(1) + '%', ix = segs.indexOf(s), wieN = esc(x.naam || naamOp(x.k, x.sp, s.start + 0.1)), mt = (s.m || x.m || 0) + "'";
        /* (r4) elk streepje zegt wat het is; goals en kaarten zijn aan te klikken en springen naar dat moment */
        if (x.s === 'goal'){ var tg = mt + ' goal van ' + wieN + ' (' + esc(ploeg[x.k].naam) + ')' + (x.stand ? ', ' + x.stand[0] + '-' + x.stand[1] : ''); return '<i class="mk-goal" data-seg="' + ix + '" role="img" aria-label="' + tg + '" title="' + tg + ', klik om te kijken" style="left:' + links + ';background:' + ring[x.k] + '"></i>'; }
        if (x.s === 'geel' || x.s === 'rood'){ var tk = mt + (x.s === 'rood' ? ' rode kaart voor ' : ' gele kaart voor ') + wieN; return '<i class="mk-kaart mk-' + x.s + '" data-seg="' + ix + '" role="img" aria-label="' + tk + '" title="' + tk + ', klik om te kijken" style="left:' + links + '"></i>'; }
        var tn = mt + ' kans voor ' + esc(ploeg[x.k].naam);
        return '<i class="mk-kans" role="img" aria-label="' + tn + '" title="' + tn + '" style="left:' + links + ';background:' + ring[x.k] + '"></i>';
      }).join('');
    }
    streepjes();
    var sjE = $('cbStreepjes');
    if (sjE) sjE.onclick = function(e){ var i = e.target.closest('i[data-seg]'); if (!i) return; e.preventDefault(); spring(+i.getAttribute('data-seg')); };
    /* wie bij een kaart onderuit gaat: de tegenstander die het dichtst bij de overtreder staat (zelfde keuze als in het kaartsegment) */
    function slachtoffer(mo){
      var dk = mo.k, vk = 1 - dk, Bd = basis(dk, mo.sp), sl = 1, sd = 1e9;
      for (var j = 1; j < 11; j++){ if (pl[vk][j].pos === 'KEE') continue; var bv = basis(vk, j), dv = Math.hypot(bv.x - Bd.x, bv.y - Bd.y); if (dv < sd){ sd = dv; sl = j; } }
      return sl;
    }
    function keten(x){
      var k = x.k, ri = k ? -1 : 1, veld = [];
      for (var i = 1; i < 11; i++) if (pl[k][i].pos !== 'KEE') veld.push(i);
      veld.sort(function(a, b){ return ri * (basis(k, a).x - basis(k, b).x); });
      var eind = x.as >= 0 ? x.as : x.sp, h = C.hash(w.dag + ':' + w.div + ':' + x.m + ':keten');
      var achter = veld.slice(0, 4).filter(function(i){ return i !== eind; }), midden = veld.slice(3, 8).filter(function(i){ return i !== eind; });
      var i0 = achter[h % achter.length], i1 = midden.filter(function(i){ return i !== i0; })[(h >> 3) % Math.max(1, midden.length - 1)];
      if (i1 == null || i1 === eind || i1 === i0) i1 = veld.filter(function(i){ return i !== i0 && i !== eind; })[(h >>> 5) % Math.max(1, veld.length - 2)];
      if (i0 === eind) i0 = veld.filter(function(i){ return i !== i1 && i !== eind; })[0];
      return [i0, i1, eind];
    }
    /* de buitenspellijn van een afgekeurde goal: een paar meter voor de plek waar de schutter de bal krijgt, altijd op de helft van de tegenstander */
    function bsLijn(mo){ if (mo.bsX == null){ var q = mo.pad[mo.pad.length - 2], rq = mo.k ? -1 : 1, xq = q[0] - rq * 4.5; if (rq * (xq - 50) < 1.5) xq = 50 + rq * 1.5; mo.bsX = xq; } return mo.bsX; }
    function keeperVan(k){ for (var i = 0; i < 11; i++) if (pl[k][i].pos === 'KEE') return i; return 0; }
    /* (v772) een fout krijgt een naam: wie de pass verkeerd speelde (en naar wie), wie de bal slecht aannam, wie te vroeg vertrok.
       Alleen gelezen uit het spoor van de motor, een keer per gebeurtenis bewaard */
    var foutC = {}, plekC = {};
    function foutInfo(ej){
      var ee = MO.ev[ej], sl = ej + ':' + ee.t; if (foutC[sl]) return foutC[sl];
      var u = { soort: '', a: -1, mate: -1, bsX: null, i: -1 }, k = ee.k, o = MO.op(ee.t), j, q, d;
      if (ee.hoe === 'pass'){
        var pe = null; for (j = ej - 1; j >= 0 && ee.t - MO.ev[j].t < 0.2; j--) if (MO.ev[j].s === 'pass' && MO.ev[j].k === k){ pe = MO.ev[j]; break; }
        u.soort = 'kort';
        if (pe){ u.a = pe.i;
          var Px = o.x[k * 11 + pe.i] * 1.05, Py = o.y[k * 11 + pe.i] * 0.68, ux = pe.x1 - Px, uy = pe.y1 - Py, ul = Math.hypot(ux, uy) || 1, bh = 0.8, o2 = MO.op(ee.t + 0.5);
          for (q = 0; q < 11; q++){ if (q === pe.i) continue; var vx = o.x[k * 11 + q] * 1.05 - Px, vy = o.y[k * 11 + q] * 0.68 - Py; d = Math.hypot(vx, vy); if (d < 8 || d > 34) continue;
            var hk = Math.acos(Math.max(-1, Math.min(1, (vx * ux + vy * uy) / (d * ul)))); if (hk < bh){ bh = hk; u.mate = q; } }
          if (u.mate >= 0){ var mx = o.x[k * 11 + u.mate] * 1.05, my = o.y[k * 11 + u.mate] * 0.68, rx = mx - Px, ry = my - Py, rl = Math.hypot(rx, ry) || 1,
              lx = o2.x[k * 11 + u.mate] * 1.05 - mx, ly = o2.y[k * 11 + u.mate] * 0.68 - my, al = (lx * rx + ly * ry) / rl, dw = Math.abs(lx * ry - ly * rx) / rl;
            u.soort = Math.abs(dw) > Math.abs(al) * 1.2 ? 'achter' : al > 0 ? 'ver' : 'kort'; }
        }
      } else if (ee.hoe === 'uitglijden'){
        u.soort = 'uitglijden'; u.a = ee.i != null ? ee.i : -1;
      } else if (ee.hoe === 'aanname'){
        u.soort = 'aanname'; d = 1e9;
        /* (v10) de motor geeft zelf mee wie de bal slecht aannam */
        if (ee.i != null){ u.a = ee.i; d = -1; }
        if (d > 0) for (q = 0; q < 11; q++){ var ad = Math.hypot((o.x[k * 11 + q] - o.bal.x) * 1.05, (o.y[k * 11 + q] - o.bal.y) * 0.68); if (ad < d){ d = ad; u.a = q; } }
      } else if (ee.hoe === 'buitenspel'){
        u.soort = 'buitenspel'; for (j = ej - 1; j >= 0 && ee.t - MO.ev[j].t < 0.01; j--) if (MO.ev[j].s === 'buitenspel'){ u.a = MO.ev[j].i; break; }
        var dx = []; for (q = 0; q < 11; q++) dx.push(o.x[(1 - k) * 11 + q]); dx.sort(function(p1, p2){ return k ? p1 - p2 : p2 - p1; }); u.bsX = dx[1];
      }
      foutC[sl] = u; return u;
    }
    /* (v773) wat een dribbel was: langs een man in een duel (die glijdt er nu naast, binnen 2,5 m), met een lot een panna, een schaar of gewoon
       erlangs; en of hij sinds hij de bal kreeg langs twee man ging (twee tegenstanders voor hem staan een tel later achter hem) */
    var dribC = null;
    function dribInfo(ej){
      if (!dribC) dribC = {};
      var ee = MO.ev[ej], sl = ej + ':' + ee.t; if (dribC[sl]) return dribC[sl];
      var k = ee.k, o = 1 - k, me = k * 11 + ee.i, A = MO.op(ee.t + 0.03), u = { duel: -1, twee: false, soort: 'solo' }, q, bd = 2.5, kO = keeperVan(o), j;
      for (q = 0; q < 11; q++){ var dd = Math.hypot((A.x[o * 11 + q] - A.x[me]) * 1.05, (A.y[o * 11 + q] - A.y[me]) * 0.68); if (dd < bd && (A.fl[o * 11 + q] & 1)){ bd = dd; u.duel = q; } }
      if (u.duel >= 0){ var lot = zaadje(Math.round(ee.t * 10), 87); u.soort = lot < 0.06 ? 'panna' : lot < 0.28 ? 'schaar' : 'passeer'; }
      var t0 = ee.t - 4, al = false;
      for (j = ej - 1; j >= 0 && MO.ev[j].t > ee.t - 4; j--){ var pe = MO.ev[j]; if ((pe.s === 'pass' && pe.nk === k && pe.naar === ee.i) || pe.s === 'verlies'){ t0 = pe.t + (pe.T || 0); break; } }
      for (j = ej - 1; j >= 0 && MO.ev[j].t > t0; j--) if (MO.ev[j].s === 'drib' && MO.ev[j].k === k && MO.ev[j].i === ee.i && dribInfo(j).twee){ al = true; break; }
      if (!al){ var P0 = MO.op(t0), P1 = MO.op(ee.t + 1), ri = k ? -1 : 1, n = 0;
        for (q = 0; q < 11; q++){ if (q === kO) continue; var z = o * 11 + q, voor = (P0.x[z] - P0.x[me]) * 1.05 * ri, lat = Math.abs(P0.y[z] - P0.y[me]) * 0.68, na = (P1.x[z] - P1.x[me]) * 1.05 * ri;
          if (((voor > 0 && voor < 16 && lat < 9) || q === u.duel) && na < 0) n++; }
        u.twee = n >= 2; }
      dribC[sl] = u; return u;
    }
    /* wie de bal onderschept en wanneer hij hem heeft: dat staat in de pass die er vlak voor vertrok. Een keer per gebeurtenis bewaard */
    var paktC = {};
    function wiePakt(ej){
      var ee = MO.ev[ej], sl = ej + ':' + ee.t; if (sl in paktC) return paktC[sl];
      paktC[sl] = null;
      for (var j = Math.min(MO.ev.length - 1, ej + 1); j >= 0 && ee.t - MO.ev[j].t < 0.05; j--){ var pe = MO.ev[j]; if (pe.s === 'pass' && pe.k === ee.k && pe.nk === 1 - ee.k && pe.t <= ee.t){ paktC[sl] = { k: pe.nk, i: pe.naar, t: pe.t + (pe.T || 0) }; break; } }
      return paktC[sl];
    }
    function foutTekst(ej, t){
      var ee = MO.ev[ej], u = foutInfo(ej), lot = zaadje(Math.round(ee.t * 10), 83 + ej), k = ee.k, nA = u.a >= 0 ? naamOp(k, u.a, t) : '', nM = u.mate >= 0 ? naamOp(k, u.mate, t) : '';
      if (u.soort === 'aanname') return nA ? (lot < 0.3 ? 'Slechte aanname van ' + nA + '!' : lot < 0.55 ? nA + ' neemt de bal slecht aan' : lot < 0.8 ? 'De bal springt van de voet van ' + nA : 'De bal stuit weg bij ' + nA) : 'Slechte aanname';
      if (u.soort === 'uitglijden') return nA ? (lot < 0.4 ? nA + ' glijdt uit!' : lot < 0.7 ? 'Oei, ' + nA + ' gaat onderuit!' : nA + ' verliest zijn evenwicht') : 'Oei, onderuit!';
      if (u.soort === 'buitenspel') return nA ? (lot < 0.5 ? 'Buitenspel! ' + nA + ' vertrok te vroeg' : 'Vlag omhoog: ' + nA + ' stond buitenspel') : 'Buitenspel';
      if (u.soort === 'achter' && nM) return 'Achter ' + nM + ' langs';
      if (u.soort === 'ver' && nM) return lot < 0.5 ? 'Te ver doorgestoken' : 'Net te ver voor ' + nM;
      if (nM && lot < 0.5) return 'Te zacht: ' + nM + ' komt er niet bij';
      return nA ? 'Pass van ' + nA + ' komt niet aan' : 'Pass komt niet aan';
    }
    /* gebeurt er lang niets bijzonders, dan komt er om de 16 tellen een gewone zin over het spel. Hij kijkt alleen terug (de laatste tien tellen
       van de motor en de tactiek van dat moment), dus hij verklapt niets. Een keer gemaakt voor de hele wedstrijd: { a, b, tx } in motortijd */
    var praatL = null;
    function praatNu(mT){
      if (!praatL){ praatL = []; var stilte = 0, net = [];
        segs.forEach(function(s){
          if (s.soort !== 'rust0' || s.mT0 == null || s.mDuur == null){ if (s.soort !== 'rust0') stilte = 0; return; }
          var snel = s.mDuur / s.duur, u = Math.max(0, 16 - stilte);
          for (; u + 1.5 < s.duur; u += 16){ var a = s.mT0 + u * snel, tx = praatZin(a, s.start + u, s, net); praatL.push({ a: a, b: a + 4 * snel, tx: tx }); stilte = -u; }
          stilte += s.duur;
        }); }
      for (var j = 0; j < praatL.length; j++) if (mT >= praatL[j].a && mT < praatL[j].b) return praatL[j].tx;
      return '';
    }
    function praatZin(mT, tijd, s, net){
      var bez = [0, 0], dp = [0, 0], tik = {}, best = '', f1 = Math.min(MO.n - 1, Math.floor(mT / MO.dt)), f0 = Math.max(0, f1 - Math.round(10 / MO.dt));
      for (var q = f0; q < f1; q += 4){ var h = MO.HO[q]; if (h < 0) continue; var kk = h >= 11 ? 1 : 0; bez[kk]++; dp[kk] += kk ? 100 - MO.BX[q] : MO.BX[q]; if (pl[kk][h - kk * 11].pos !== 'KEE'){ tik[h] = (tik[h] || 0) + 1; if (!best || tik[h] > tik[best]) best = h; } }
      var k = bez[0] >= bez[1] ? 0 : 1, A = ploeg[k].naam, B = ploeg[1 - k].naam, deel = bez[k] / Math.max(1, bez[0] + bez[1]), a = tkOp(k, tijd), v = tkOp(1 - k, tijd), l = [], m = Math.floor((s.klok0 + (s.klok1 - s.klok0) * (mT - s.mT0) / s.mDuur) / 60), sc = s.sc || [0, 0], vs = sc[0] - sc[1];
      if (m >= 78 && m < 88 && Math.abs(vs) <= 1){ var nog = 'Nog ' + (90 - m) + ' minuten: '; l.push(['slot', vs ? nog + ploeg[vs > 0 ? 1 : 0].naam + ' staat met ' + sc[0] + '-' + sc[1] + ' achter.' : nog + 'het staat ' + sc[0] + '-' + sc[1] + '.']); }
      if (deel >= 0.62){
        if (dp[k] / bez[k] > 62) l.push(['druk' + k, A + ' speelt vooral op de helft van ' + B + '.']);
        if (dp[k] / bez[k] < 42) l.push(['eigen' + k, A + ' heeft de bal, maar komt nog niet ver.']);
        if (a.via === 'vleugels') l.push(['via' + k, A + ' zoekt de ruimte over de vleugels.']);
        if (a.via === 'lang') l.push(['via' + k, A + ' zoekt de spitsen met lange ballen.']);
        if (a.tempo === 'rustig') l.push(['tempo' + k, A + ' speelt rustig rond en wacht op een opening.']);
        if (v.linie === 'diep') l.push(['diep' + k, B + ' staat diep. Voor ' + A + ' is er weinig ruimte.']);
        if (v.druk === 'hoog') l.push(['hoog' + k, B + ' zet hoge druk, maar ' + A + ' houdt de bal.']);
        if (best !== '' && (best >= 11 ? 1 : 0) === k && tik[best] >= 10) l.push(['man' + best, naamOp(k, best - k * 11, tijd) + ' heeft de bal vaak bij ' + A + '.']);
        l.push(['bal' + k, A + ' houdt de bal in de ploeg.'], ['meer' + k, A + ' heeft nu meer de bal dan ' + B + '.']);
      } else l.push(['gelijk', 'Het gaat gelijk op.'], ['wissel', 'De bal gaat van de ene ploeg naar de andere.'], ['samen', 'Geen van beide ploegen houdt de bal lang vast.']);
      var van = Math.floor(zaadje(Math.round(mT), 97) * l.length), z = null;
      if (l[0][0] === 'slot' && net.indexOf('slot') < 0) z = l[0];
      for (var n = 0; n < l.length && !z; n++){ var c = l[(van + n) % l.length]; if (net.slice(-5).indexOf(c[0]) < 0 && (c[0] !== 'slot' || net.indexOf('slot') < 0)) z = c; }
      z = z || l[l.length - 1]; net.push(z[0]); return z[1];
    }
    function basis(k, i){ var p = pl[k][i]; return k ? { x: 100 - p.x, y: 100 - p.y } : { x: p.x, y: p.y }; }
    /* (v775) de motor rekent met de doellijn op x = 0 en 100, de tekening heeft 2 m rand: de lijn staat op 1,905 en 98,095.
       Dicht bij het doel schuift het beeld van de motor daarom op, zodat de keeper voor zijn lijn staat en niet in het net */
    function mvx(x){ return x < 6 ? 1.905 + x * 0.6825 : x > 94 ? 98.095 - (100 - x) * 0.6825 : x; }
    function plaats(k, i, anker, bezit, tijd){
      if (MOf) return { x: mvx(MOf.x[k * 11 + i]), y: MOf.y[k * 11 + i] };
      /* het blok schuift mee met de bal; de ploeg zonder bal kantelt verder naar de balkant en staat smaller */
      var b = basis(k, i), kee = pl[k][i].pos === 'KEE', zonder = bezit === 1 - k, dx = (anker.x - 50) * (kee ? 0.1 : zonder ? 0.26 : 0.2), dy = (anker.y - 50) * (kee ? 0.08 : zonder ? 0.22 : 0.12);
      var tk = tkOp(k, tijd), ri = k ? -1 : 1, pos = pl[k][i].pos;
      if (!kee){
        /* breed of smal: de spelers liggen verder uit elkaar of dichter op elkaar */
        b = { x: b.x, y: 50 + (b.y - 50) * (tk.breedte === 'breed' ? 1.2 : tk.breedte === 'smal' ? 0.74 : 1) };
        /* de linie: een hoge linie staat verder naar voren, een diepe dicht bij het eigen doel */
        if (pos === 'VER') b.x += ri * (tk.linie === 'hoog' ? 8 : tk.linie === 'diep' ? -7 : 0);
        if (pos === 'MID') b.x += ri * (tk.linie === 'hoog' ? 4 : tk.linie === 'diep' ? -4 : 0);
        /* de speelstijl schuift het hele blok */
        b.x += ri * (tk.stijl === 'aanvallend' ? 4 : tk.stijl === 'verdedigend' ? -5 : 0);
        if (zonder) b.y = 50 + (b.y - 50) * 0.86;
      }
      var duw = bezit === k ? (k ? -5 : 5) : (k ? 2 : -2);
      var x = b.x + dx + (kee ? 0 : duw) + Math.sin(tijd * (0.45 + (i % 4) * 0.12) + i * 1.7 + k * 3) * (kee ? 0.6 : 1.5),
        y = b.y + dy + Math.cos(tijd * (0.38 + (i % 3) * 0.15) + i * 2.3 + k * 5) * (kee ? 0.6 : 1.8);
      if (kee) x = k ? Math.min(97, Math.max(86, x)) : Math.max(3, Math.min(14, x));
      return { x: Math.max(2, Math.min(98, x)), y: Math.max(4, Math.min(96, y)) };
    }
    function lerp(a, b, f){ return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; }
    function langs(pad, f){
      var pts = pad.map(function(p){ return { x: p[0], y: p[1] }; }), n = pts.length - 1, g = Math.min(n - 1e-6, f * n), i = Math.floor(g);
      var p = lerp(pts[i], pts[i + 1], g - i), L = Math.sqrt(Math.pow(pts[i + 1].x - pts[i].x, 2) + Math.pow(pts[i + 1].y - pts[i].y, 2));
      /* een lange bal of een schot gaat door de lucht: een boog, hoger naarmate het stuk langer is */
      p.h = Math.sin(Math.PI * (g - i)) * Math.min(1, L / 55) * (i === n - 1 ? 0.55 : 0.85);
      return p;
    }
    function naamOp(k, i, t){
      var n = namen[k][i];
      sim.momenten.forEach(function(x){ if (x.s === 'wissel' && x.k === k && x.sp === i){ var s = segs.filter(function(y){ return y.mom === x; })[0]; if (s && s.start + s.d * 0.5 <= t) n = x.in; } });
      return n;
    }
    function regel(x){
      var me = ploeg[x.k], tegen = ploeg[1 - x.k], t = segs.filter(function(y){ return y.mom === x; })[0];
      var sp = naamOp(x.k, x.sp, t.start + 0.1), as = x.as >= 0 ? naamOp(x.k, x.as, t.start + 0.1) : '';
      if (x.s === 'tactiek') return x.tekst;
      var hoe = x.sh === 'pen' ? (x.var ? 'Strafschop na ingrijpen van de VAR: ' : 'Strafschop: ') : x.sh === 'hoek' ? 'Hoekschop: ' : x.sh === 'vrij' ? (x.kop ? 'Voorzet uit een vrije trap: ' : 'Vrije trap: ') : '';
      if (hoe && x.extra === 'scrim') return 'Hoekschop: scrimmage voor het doel van ' + tegen.naam + ', maar de bal wordt weggewerkt.';
      if (hoe) return hoe + sp + (x.s === 'goal' ? ' scoort voor ' + me.naam + ': ' + x.stand[0] + '-' + x.stand[1] + '.' : x.s === 'redding' ? ', maar de keeper van ' + tegen.naam + ' houdt hem tegen.' : ' (' + me.naam + ') mist.');
      var hoeS = x.reb ? ' uit de rebound' : { omhaal: ' met een omhaal', volley: ' met een volley', stift: ' met een stiftje over de keeper', krul: ' met een krulbal', intik: ' van dichtbij', ineens: ' ineens uit de pass', afstand: ' met een afstandsschot' }[x.mSoort || ''] || '';
      if (x.s === 'goal') return 'Goal! ' + sp + ' scoort' + hoeS + ' voor ' + me.naam + (as ? ', na een pass van ' + as : '') + ': ' + x.stand[0] + '-' + x.stand[1] + '.' + (x.var ? ' De VAR keurt de goal goed.' : '');
      /* een grote kans die er niet in gaat, krijgt dat erbij */
      var gk = x.groot ? 'Grote kans! ' : '';
      if (x.s === 'redding' && x.dubbel) return 'Dubbele redding! ' + sp + ' (' + me.naam + ') schiet de rebound, maar de keeper van ' + tegen.naam + ' redt opnieuw.';
      if (x.s === 'redding') return gk + sp + ' schiet, maar de keeper van ' + tegen.naam + ({ vang: ' pakt de bal klemvast.', tik: ' tikt hem om de paal.', boks: ' krijgt hem niet klem en laat los.', voet: ' redt met de voet.' }[x.mRed || ''] || ' houdt hem tegen.');
      if (x.mBlok >= 0) return gk + sp + ' (' + me.naam + ') schiet, maar ' + naamOp(1 - x.k, x.mBlok, t.start + 0.1) + ' gooit zich ervoor en blokt het schot.';
      if (x.s === 'naast' && x.extra === 'paal') return gk + sp + ' (' + me.naam + ') raakt de paal.';
      if (x.s === 'naast' && x.extra === 'lat') return gk + sp + ' (' + me.naam + ') schiet op de lat.';
      if (x.s === 'naast' && x.extra === 'buitenspel' && x.var) return sp + ' (' + me.naam + ') scoort, maar de VAR keurt de goal af: buitenspel.';
      if (x.s === 'naast' && x.extra === 'buitenspel') return sp + ' (' + me.naam + ') scoort, maar staat buitenspel: afgekeurd.';
      if (x.s === 'naast' && x.extra === 'blok') return gk + sp + ' (' + me.naam + ') schiet, maar een verdediger van ' + tegen.naam + ' blokt het schot.';
      if (x.s === 'naast' && x.reb && !x.extra) return sp + ' (' + me.naam + ') schiet de rebound ' + (x.over ? 'over.' : 'naast.');
      if (x.s === 'naast' && x.over) return gk + sp + ' (' + me.naam + ') schiet over.';
      if (x.s === 'naast') return gk + sp + ' (' + me.naam + ') schiet naast.';
      if (x.s === 'wissel') return 'Wissel bij ' + me.naam + ': ' + x.in + ' erin voor ' + x.uit + '.';
      if (x.s === 'geel') return 'Gele kaart voor ' + x.naam + ' (' + me.naam + ').';
      if (x.s === 'rood') return (x.tweede ? 'Tweede gele kaart, dus rood voor ' : 'Rode kaart voor ') + x.naam + '. ' + me.naam + ' speelt verder met een man minder.';
      return '';
    }
    /* (v808) schoten, op doel en verwachte goals uit een rij stukken: het tabblad Cijfers en de borden (rust, einde) tellen hiermee
       hetzelfde. Een herhaling, een nabeeld en de aftrap na een goal gaan over hetzelfde moment en tellen niet nog eens mee. Is het
       laatste schot geweest, dan gelden de verwachte goals die bij de uitslag bewaard zijn: dat getal staat ook in de uitleg eronder. */
    function isEcht(s){ return s.soort !== 'herhaal' && s.soort !== 'na' && s.soort !== 'aftrap'; }
    function isSchot(s){ return isEcht(s) && (s.soort === 'kans' || !!(VRIJ && s.mom && s.mom.pad)); }
    function telSchoten(lijst){
      var t = { sch: [0, 0], od: [0, 0], vg: [0, 0] }, l = lijst.filter(isSchot);
      l.forEach(function(s){ t.sch[s.mom.k]++; if (s.mom.s !== 'naast') t.od[s.mom.k]++; t.vg[s.mom.k] += s.mom.xg || 0; });
      if (l.length === segs.filter(isSchot).length && sim.v >= 2 && sim.xg) t.vg = sim.xg.slice();
      return t;
    }
    function verslag(t){
      var klaar = segs.filter(function(s){ return isEcht(s) && (s.mom || s.soort === 'rust' || s.soort === 'eind' || s.soort === 'pen' || s.soort === 'pens') && s.start + s.d * 0.8 <= t; });
      if (klaar.length === st.regels) return;
      st.regels = klaar.length;
      var score = function(){ var g = sim.momenten.filter(function(x){ return x.s === 'goal'; }), s2 = [0, 0]; klaar.forEach(function(s){ if (s.mom && s.mom.s === 'goal') s2 = s.mom.stand; }); return s2; };
      var lijst = ['<li><b>1\'</b><span>Aftrap in ' + (ploeg[0].stadionNaam ? esc(ploeg[0].stadionNaam) : 'het stadion van ' + esc(ploeg[0].naam)) + '.</span></li>'].concat(klaar.map(function(s){
        if (s.soort === 'rust') return s.verl ? '<li><b>90\'</b><span>Gelijk na 90 minuten: verlenging.</span></li>' : '<li><b>45\'</b><span>Rust.</span></li>';
        var spr = ' data-spring="' + segs.indexOf(s) + '" tabindex="0" role="button" title="Bekijk dit moment"';
        if (s.soort === 'pen') return '<li' + (s.pen.raak ? ' class="goal"' : '') + spr + '><b>ns</b><span>' + esc(s.pen.naam) + ' (' + esc(ploeg[s.pen.k].naam) + ') ' + (s.pen.raak ? 'scoort' : 'mist') + ': ' + s.stand[0] + '-' + s.stand[1] + '.</span></li>';
        if (s.soort === 'pens') return '<li class="goal"><b>ns</b><span>' + esc(ploeg[s.stand[0] > s.stand[1] ? 0 : 1].naam) + ' wint na strafschoppen, ' + s.stand[0] + '-' + s.stand[1] + '.</span></li>';
        if (s.soort === 'eind') { var sc = sim.score; return '<li class="goal"><b>' + s.m + '\'</b><span>Einde' + (sim.verlengd ? ' na verlenging' : '') + ': ' + esc(ploeg[0].naam) + ' ' + sc[0] + ', ' + esc(ploeg[1].naam) + ' ' + sc[1] + '.</span></li>'; }
        return '<li' + (s.mom.s === 'goal' ? ' class="goal"' : '') + (s.soort === 'kans' || s.soort === 'kaart' ? spr : '') + '><b>' + s.m + '\'</b><span>' + esc(regel(s.mom)) + '</span></li>';
      }));
      var ol = $('cbVerslag'); if (!ol) return;
      ol.innerHTML = lijst.reverse().join('');
      var tel = telSchoten(klaar), sch = tel.sch, od = tel.od, vg = tel.vg;
      var rijen = [['Balbezit', sim.bezit[0] + '%', sim.bezit[1] + '%', sim.bezit[0]], ['Schoten', sch[0], sch[1], sch[0] + sch[1] ? sch[0] / (sch[0] + sch[1]) * 100 : 50], ['Op doel', od[0], od[1], od[0] + od[1] ? od[0] / (od[0] + od[1]) * 100 : 50]];
      /* verwachte goals: hoeveel goals je met deze kansen gemiddeld maakt (alleen wedstrijden met de berekening van v644) */
      if (sim.v >= 2) rijen.push(['Verwachte goals', vg[0].toFixed(1).replace('.', ','), vg[1].toFixed(1).replace('.', ','), vg[0] + vg[1] ? vg[0] / (vg[0] + vg[1]) * 100 : 50]);
      $('cbCijfers').innerHTML = rijen.map(function(r){ return '<div class="cb-cijfer"><b>' + r[1] + '</b><div><span>' + r[0] + '</span><span class="cb-twee"><i style="width:' + r[3] + '%;background:' + ring[0] + '"></i><i style="flex:1;background:' + ring[1] + '"></i></span></div><b style="text-align:right">' + r[2] + '</b></div>'; }).join('');
    }
    /* het bord bij de rust, het einde en het begin van de samenvatting */
    /* het clublogo in de borden van de uitzending */
    function lgo(k, maat){ var c = ploeg[k], h = C.logoSvg ? C.clubLogo(c, maat) : ''; return h && C.metSterren && maat >= 30 ? C.metSterren(h, C.sterVan(c), maat, c.k2) : h; }
    /* (v751) wie er scoorde, per ploeg, op het eindbord */
    function makersHtml(){
      var per = [{}, {}], kort = function(n){ var d = String(n || '').split(' '); return d.length > 1 ? d.slice(1).join(' ') : d[0]; };
      (sim.momenten || []).forEach(function(x){ if (x.s !== 'goal') return; var n = kort(x.naam || (namen[x.k] || [])[x.sp]); (per[x.k][n] = per[x.k][n] || []).push(x.m + "'"); });
      var kant = function(k){ return Object.keys(per[k]).map(function(n){ return esc(n) + ' <small>' + per[k][n].join(', ') + '</small>'; }).join('<br>'); };
      return kant(0) || kant(1) ? '<div class="cb-tv-makers"><span>' + kant(0) + '</span><i>' + (window.CBKERN && CBKERN.ic ? CBKERN.ic('\u26bd', 'wedstrijd', 16) : '\u26bd') + '</i><span>' + kant(1) + '</span></div>' : '';
    }
    function paneelHtml(soort, s, nr){
      var sc = soort === 'eind' ? sim.score : s.sc, krt = [0, 0], tel = telSchoten(segs.slice(0, nr)), sch = tel.sch, od = tel.od, vg = tel.vg;
      segs.forEach(function(x, ix){ if (ix >= nr) return; if (x.soort === 'kaart' || (VRIJ && x.mom && (x.mom.s === 'geel' || x.mom.s === 'rood'))) krt[x.mom.k]++; });
      if (soort === 'opst'){
        /* de opstellingen als op tv: een plat veld, thuis links en uit rechts, elk gezichtje op zijn plek */
        var clubT = function(k){ return '<span class="cb-tvo-club' + (k ? ' uit' : '') + '">' + lgo(k, 30) + '<span><b>' + esc(ploeg[k].naam) + '</b><small><i style="background:' + ring[k] + '"></i>' + esc(sim.formatie[k]) + '</small></span></span>'; };
        var mannen = [0, 1].map(function(k){
          return sim.elf[k].map(function(e2, i){
            var q = pl[k][i] || { x: 50, y: 50 }, la = q.x < 10 ? 4.5 : Math.min(45, 14 + (q.x - 20) * 0.56), lb = 50 + (q.y - 50) * 1.2;
            var lm = { KEE: 4.5, VER: 17, MID: 30, AAN: 43 }[e2.pos] || la;
            if (k){ la = 100 - la; lb = 100 - lb; lm = 100 - lm; }
            var delen = String(e2.naam).split(' '), kort = delen.length > 1 ? delen.slice(1).join(' ') : e2.naam;
            return '<span class="cb-tvo-man" style="--a:' + la.toFixed(1) + '%;--am:' + lm.toFixed(1) + '%;--b:' + lb.toFixed(1) + '%;--ring:' + ring[k] + ';--d:' + (k * 11 + i) * 28 + 'ms">' + gz(e2.naam, k, i) + '<em>' + esc(kort) + '</em></span>';
          }).join('');
        }).join('');
        return '<div class="cb-tvo-kop">' + clubT(0) + '<span class="cb-tv-kop">Opstellingen</span>' + clubT(1) + '</div>' +
          '<div class="cb-tvo-veld"><i class="cb-tvo-l m"></i><i class="cb-tvo-l c"></i><i class="cb-tvo-l s0"></i><i class="cb-tvo-l s1"></i>' + mannen + '</div>';
      }
      var rij = function(l, naam, r){ return '<div class="cb-tv-rij"><b>' + l + '</b><span>' + naam + '</span><b>' + r + '</b></div>'; };
      return '<span class="cb-tv-kop">' + (soort === 'intro' ? 'Samenvatting' : soort === 'rust' ? 'Rust' : sim.verlengd ? 'Einde na verlenging' : 'Einde') + '</span>' +
        '<div class="cb-tv-stand"><span>' + lgo(0, 40) + esc(ploeg[0].naam) + '</span><b>' + (soort === 'intro' ? 'tegen' : sc[0] + ' - ' + sc[1]) + '</b><span>' + lgo(1, 40) + esc(ploeg[1].naam) + '</span></div>' +
        (soort === 'eind' ? makersHtml() : '') + (soort === 'intro' ? '' : rij(sim.bezit[0] + '%', 'Balbezit', sim.bezit[1] + '%') + rij(sch[0], 'Schoten', sch[1]) + rij(od[0], 'Op doel', od[1]) + (sim.v >= 2 ? rij(vg[0].toFixed(1).replace('.', ','), 'Verwachte goals', vg[1].toFixed(1).replace('.', ',')) : '') + rij(krt[0], 'Kaarten', krt[1])) +
        (soort === 'eind' && rapport.best ? '<div class="cb-tv-mvp">' + st.gz(rapport.best.naam, rapport.best.k, rapport.best.i) + '<span><small>Man van de wedstrijd</small><b>' + esc(rapport.best.naam) + '</b></span>' + lgo(rapport.best.k, 26) + '<em>' + cijferT(rapport.best.c) + '</em></div>' : '');
    }
    function glad(sleutel, p, k, vmax){
      var o = st.vis[sleutel];
      if (!o || st.snap){ st.vis[sleutel] = { x: p.x, y: p.y, vx: 0, vy: 0 }; return { x: p.x, y: p.y, h: p.h }; }
      if (!vmax){
        var f = 1 - Math.exp(-st.dtv * k);
        o.x += (p.x - o.x) * f; o.y += (p.y - o.y) * f;
        return { x: o.x, y: o.y, h: p.h };
      }
      /* een speler komt op gang en remt af (een gedempte veer met een topsnelheid), in plaats van weg te schieten */
      var dt = st.dtv; if (!(dt > 0)) return { x: o.x, y: o.y, h: p.h };
      var T = 1.6 / k, om = 2 / T, xx = om * dt, ex = 1 / (1 + xx + 0.48 * xx * xx + 0.235 * xx * xx * xx);
      var cx = o.x - p.x, cy = o.y - p.y, cl = Math.hypot(cx, cy), mx = vmax * T;
      if (cl > mx){ cx *= mx / cl; cy *= mx / cl; }
      var tx = o.x - cx, ty = o.y - cy, hx = ((o.vx || 0) + om * cx) * dt, hy = ((o.vy || 0) + om * cy) * dt;
      o.vx = ((o.vx || 0) - om * hx) * ex; o.vy = ((o.vy || 0) - om * hy) * ex;
      o.x = tx + (cx + hx) * ex; o.y = ty + (cy + hy) * ex;
      return { x: o.x, y: o.y, h: p.h };
    }
    /* alleen schrijven wat echt verandert: elke schrijfactie (ook met dezelfde waarde) laat de browser de opmaak opnieuw
       uitrekenen, en met 22 spelers per beeld was dat het grootste deel van de rekentijd. st.wijzig zegt of er iets veranderde. */
    /* (snel 3) st.stilDom: een goal in 3D ligt er helemaal overheen, dus het veld eronder blijft staan zoals het stond */
    function zetS(el, eig, v){ if (st.stilDom) return false; var b = el.cbSt || (el.cbSt = {}); if (b[eig] === v) return false; b[eig] = v; el.style[eig] = v; st.wijzig = true; return true; }
    function zetA(el, eig, v){ var b = el.cbAt || (el.cbAt = {}); if (b[eig] === v) return; b[eig] = v; el.setAttribute(eig, v); st.wijzig = true; }
    function zetK(el, naam, aan){ var b = el.cbKl || (el.cbKl = {}); aan = !!aan; if (b[naam] === aan || (!aan && b[naam] === undefined)) return; b[naam] = aan; el.classList.toggle(naam, aan); st.wijzig = true; }
    function zetH(el, weg){ weg = !!weg; if (el.hidden !== weg){ el.hidden = weg; st.wijzig = true; } }
    function zetT(el, tekst){ if (el.cbTk !== tekst){ el.cbTk = tekst; el.textContent = tekst; st.wijzig = true; } }
    /* een speler of schaduw vervaagt: de overgang staat alleen aan zolang hij nodig is (een overgang op elke speler maakt elk beeld duurder) */
    function vaag(el, v){ if (st.stilDom || (el.cbSt && el.cbSt.opacity || '') === v) return; el.classList.add('vaagt'); zetS(el, 'opacity', v); clearTimeout(el.cbVt); el.cbVt = setTimeout(function(){ el.classList.remove('vaagt'); }, 600); }
    function teken(){
      var t = st.t, s = segs[segs.length - 1];
      for (var i = 0; i < segs.length; i++){ if (t < segs[i].start + segs[i].d){ s = segs[i]; break; } }
      var kaartKleur = '', herhaal = false, f = Math.max(0, Math.min(1, (t - s.start) / Math.max(0.001, s.d))), anker = { x: 50, y: 50 }, balPos = { x: 50, y: 50 }, bezit = -1, roep = '', roepGoal = false, sp = -1, as = -1, bk = -1;
      var segNr = segs.indexOf(s), acties = [], s0 = s, fRuw = f;
      /* (v751) in de samenvatting is een stuk doorlopend spel soms een uitsnede: alleen de seconden rond een kaart of wissel */
      st.holdNu = false;
      if (st.samen && s.fS1){ var pS = s.holdS ? (s.duurS - s.holdS) / s.duurS : 1; st.holdNu = !!s.holdS && f > pS; f = Math.min(0.999, s.fS0 + (s.fS1 - s.fS0) * Math.min(1, f / pS)); }
      /* in de samenvatting is elk moment een nieuw shot: niet glijden vanaf het vorige */
      if (st.samen && st.segNu !== segNr) st.snap = true;
      st.segNu = segNr;
      if (s.soort === 'herhaal'){ herhaal = true; /* de aanloop en het juichen op gewone snelheid, het schot zelf vertraagd */ f = f < 0.22 ? 0.42 + f / 0.22 * 0.16 : f < 0.8 ? 0.58 + (f - 0.22) / 0.58 * 0.22 : 0.8 + (f - 0.8) / 0.2 * 0.2; s = { soort: 'kans', mom: s.mom, m: s.m, start: s.start, d: s.d }; }
      /* het beeld van de motor op dit moment (de herhaling van een goal leest het spoor van de kans zelf) */
      MOf = null; var MOe = false, MObal = false;
      /* de herhaling van een goal is een ander shot: erin en eruit zonder glijden */
      if (MO && st.moSeg !== segNr){ if (s0.soort === 'herhaal' || st.moSoort === 'herhaal') st.snap = true; st.moSeg = segNr; st.moSoort = s0.soort; }
      if (MO){ var fM = f, gm = s.mom && s.mom.mG != null && s.mom.vT != null && (herhaal || s.soort === 'kans') ? 0.6 + (s.mom.mG - s.mom.vT) / 4.2 : 0;
        /* (v750) een doelpunt in de vrije stand: het schot blijft op f = 0,6, maar de bal ligt op f = 0,7 in het doel, voor het juichen,
           de kreet en de flits beginnen (0,745). De vlucht loopt daarvoor iets versneld, het stuk erna iets vertraagd */
        if (gm > 0.705 && gm < 0.95) fM = f < 0.6 ? f : f < 0.7 ? 0.6 + (f - 0.6) / 0.1 * (gm - 0.6) : gm + (f - 0.7) / 0.3 * (1 - gm);
        var mT = herhaal ? (s.mom.mT0 != null ? s.mom.mT0 + fM * s.mom.mD : null) : s.mT0 != null ? s.mT0 + (s.stil ? 0 : fM * (s.mDuur || s.duur)) : null, mJ = herhaal ? s.mom.mJ : s.mJ;
        if (mT != null && herhaal && s.mom && s.mom.s !== 'goal' && s.mom.mHt != null){ var dH2 = mT - s.mom.mHt; if (dH2 > 0) mT = s.mom.mHt + (dH2 < 0.06 ? 0 : dH2 < 0.21 ? (dH2 - 0.06) * 1.4 : dH2); }
        if (mT != null && herhaal && s.mom && s.mom.s === 'goal' && s.mom.mLijn != null && !stil){ var gH0 = s.mom.mLijn - 0.18, dG0 = mT - gH0; if (dG0 > 0) mT = gH0 + (dG0 < 0.36 ? dG0 * 0.5 : dG0 < 0.46 ? 0.18 : 0.18 + (dG0 - 0.46)); }
        if (mT != null && !herhaal && s.soort === 'kans' && s.mom && s.mom.mRed === 'tik' && s.mom.mRt != null){ var dH = mT - s.mom.mRt; if (dH > 0) mT = s.mom.mRt + (dH < 0.12 ? 0 : dH < 0.42 ? (dH - 0.12) * 1.4 : dH); }
        if (mT != null){ st.moT = mT; MOf = MO.op(mT, MOb); MOe = !!MO.eigen[mJ]; MObal = !!MO.bal[mJ]; } }
      var W = veld.clientWidth, H = veld.clientHeight, op = veld.classList.contains('staand');
      /* (snel 3) alleen tijdens het spelen, in hetzelfde stuk en nooit na een sprong; daarna staat de camera meteen weer goed */
      var wasStil = st.stilDom; st.stilDom = !!D3 && D3.aan() && st.d3vol === segNr && st.speelt && !st.snap; if (wasStil && !st.stilDom) st.camKlaar = false;
      /* op een groot scherm (volledig scherm, digibord) groeien de spelers, de bal en de teksten mee met het veld */
      var maat = Math.max(1, Math.min(2.4, W / (op ? 400 : 700))), maatT = maat > 1.02 ? ' scale(' + maat.toFixed(2) + ')' : '';
      /* de hoogte van het doel: een derde van de breedte, iets ruimer zodat het leest */
      var doelH = Math.round((op ? W : H) * 0.108 / 2.5); if (st.doelH !== doelH){ st.doelH = doelH; veld.style.setProperty('--dh', doelH + 'px'); }
      if (st.maat !== maat){ st.maat = maat; var lz = $('cbLens'); if (lz) lz.style.setProperty('--vols', maat.toFixed(2)); }
      /* rechtop: de thuisploeg speelt naar boven */
      function tr(p){ return op ? 'translate(' + (p.y / 100 * W).toFixed(1) + 'px,' + ((100 - p.x) / 100 * H).toFixed(1) + 'px)' : 'translate(' + (p.x / 100 * W).toFixed(1) + 'px,' + (p.y / 100 * H).toFixed(1) + 'px)'; }
      var gkKlein = null, kaartToon = null, moGooi = null, fasen = null, roepSoort = '', bp = st.balVorig || { x: 50, y: 50 }, stuk = null, duik = null, glij = null, valt = null, aftrap = false, juichers = [], drukkers = [], kopper = null, springer = null, gooier = null, wisselVaag = null, wbord = null, pluk = false, uitK = null, kop = false, vastP = null, blokker = null, ver = false, steek = false;
      var fase = function(a, b){ return Math.max(0, Math.min(1, (f - a) / (b - a))); };
      var zacht = function(u){ return u * u * (3 - 2 * u); };
      var misMan = null, bsMo = null, schaarMan = null, panna = null, foutMo = null;
      if (MOe && (s.soort === 'rust0' || s.soort === 'opbouw')){ bezit = MOf.houder >= 0 ? (MOf.houder >= 11 ? 1 : 0) : (st.moBez || 0); st.moBez = bezit;
        /* wat de motor net liet gebeuren, als korte kreet boven het veld */
        var evs = MO.ev, ei = st.moEv || 0; if (ei >= evs.length || (ei && evs[ei - 1].t > mT)) ei = 0;
        while (ei < evs.length && evs[ei].t <= mT) ei++; st.moEv = ei;
        /* (v754) een kaart van de motor: de scheidsrechter loopt naar de speler en houdt de kaart omhoog */
        for (var kj = ei - 1; kj >= 0 && mT - evs[kj].t < 2.8; kj--) if ((evs[kj].s === 'geel' || evs[kj].s === 'rood') && evs[kj].i != null){ kaartToon = [evs[kj].k, evs[kj].i, evs[kj].s, mT - evs[kj].t]; break; }
        /* een onderschepte bal: de kreet komt als de verdediger hem heeft, met zijn naam erbij, en blijft minstens 0,8 s staan, ook als hij hem
           meteen weer afspeelt. Alleen een kreet die er echt toe doet gaat voor */
        var gepakt = null, vlot = s.mDuur && s.duur ? Math.max(1, s.mDuur / s.duur) : 1;   /* vlot: hoeveel keer zo snel dit stuk speelt */
        for (var gj = ei - 1; gj >= 0 && mT - evs[gj].t < 1.8 + 1.2 * vlot; gj--){ var ge = evs[gj];
          if (ge.s === 'verlies' && ge.hoe === 'onderschept'){ var gi = wiePakt(gj); if (gi && mT >= gi.t){ if (mT < gi.t + 0.8 * vlot) gepakt = gi; break; } }
          else if (/^(schot|goal|fout|geel|rood|pen|hoek|paal|los|plukt|buitenspel)$/.test(ge.s)) break; }
        if (gepakt){ roep = (zaadje(Math.round(gepakt.t * 10), 83) < 0.5 ? 'Onderschept door ' : 'Goed gelezen door ') + naamOp(gepakt.k, gepakt.i, t) + '!'; roepSoort = 'balwissel'; }
        else for (var ej = ei - 1; ej >= 0 && mT - evs[ej].t < 1.5 * vlot; ej--){
          var ee = evs[ej], kr = '';
          var hK = MOf.houder >= 11 ? 1 : 0, hI = MOf.houder - hK * 11, lotE = zaadje(Math.round(ee.t * 10), 83 + ej);
          if (ee.s === 'verlies'){ kr = ee.hoe === 'onderschept' ? '' : ee.hoe === 'uit' ? 'Over de zijlijn' : ee.hoe === 'keeper' ? 'Te hard: de keeper pakt hem' : ee.hoe === 'kop' ? 'Weggekopt door de verdediging!' : ee.hoe === 'pass' || ee.hoe === 'aanname' || ee.hoe === 'buitenspel' || ee.hoe === 'uitglijden' ? foutTekst(ej, t) : '';
            if (ee.hoe === 'keeper' && MOf.houder >= 0 && hK !== ee.k && mT - ee.t > 0.5) moGooi = [hK, hI]; }
          else if (ee.s === 'tackle' && ee.i != null && ee.laatst) kr = lotE < 0.5 ? 'Laatste redmiddel! Sliding van ' + naamOp(ee.k, ee.i, t) + '!' : naamOp(ee.k, ee.i, t) + ' glijdt hem op het laatste moment weg!';
          else if (ee.s === 'plukt' && ee.i != null){ kr = lotE < 0.5 ? 'Keeper plukt hem eruit!' : naamOp(ee.k, ee.i, t) + ' plukt hem uit de lucht!';
            if (MOf.houder === ee.k * 11 + ee.i && mT - ee.t > 0.5) moGooi = [ee.k, ee.i]; }
          else if (ee.s === 'tackle' && ee.i != null) kr = lotE < 0.34 ? 'Sliding van ' + naamOp(ee.k, ee.i, t) + '!' : lotE < 0.67 ? naamOp(ee.k, ee.i, t) + ' pakt de bal af!' : naamOp(ee.k, ee.i, t) + ' zet zijn lichaam ertussen!';
          else if (ee.s === 'kop' && ee.i != null) kr = naamOp(ee.k, ee.i, t) + ' wint het kopduel!';
          else if (ee.s === 'blok') kr = 'Geblokt door de verdediging!';
          else if (ee.s === 'drib' && ee.i != null){ var du = dribInfo(ej), nD = naamOp(ee.k, ee.i, t);
            kr = du.twee && mT - ee.t > 0.5 ? nD + ' gaat langs twee man!' : du.soort === 'panna' ? 'Panna van ' + nD + '!' : du.soort === 'schaar' ? 'Schaar! ' + nD + ' is erlangs' : du.soort === 'passeer' ? nD + ' passeert zijn man!' : lotE < 0.3 ? nD + ' neemt de bal mee' : ''; }
          /* hoort dit bij de kans die net in beeld was, dan is het al gezegd */
          else if ((ee.s === 'paal' || ee.s === 'los') && segs.some(function(g){ return g.soort === 'kans' && g.mT0 != null && ee.t >= g.mT0 && ee.t < g.mT0 + g.duur; })) kr = '';
          else if (ee.s === 'paal') kr = ee.lat ? 'Op de lat!' : 'Paal!';
          else if (ee.s === 'los') kr = 'Hij laat hem los!';
          else if (ee.s === 'schot' && ee.i != null && (ee.uit === 'redding' || ee.uit === 'naast')){ var rb = false;
            for (var rj2 = ej - 1; rj2 >= 0 && ee.t - evs[rj2].t < 4; rj2--) if (evs[rj2].s === 'schot' && evs[rj2].k === ee.k){ rb = evs[rj2].uit === 'redding' ? 2 : 1; break; }
            kr = ee.reb ? (mT - ee.t < 0.35 || ee.paal || ee.lat ? 'Rebound!' : ee.dubbel ? 'Dubbele redding!' : ee.uit === 'redding' ? 'Weer gered!' : ee.over ? 'Over!' : 'Naast!') : mT - ee.t < 0.35 || ee.paal || ee.lat ? (rb ? 'Nog een kans!' : naamOp(ee.k, ee.i, t) + (ee.kop ? ' kopt!' : ' schiet!')) : ee.uit === 'redding' ? (rb === 2 ? 'Weer gered!' : 'Gered!') : ee.over ? 'Over!' : 'Naast!'; }
          else if (ee.s === 'fout' && ee.i != null) kr = 'Overtreding van ' + naamOp(ee.k, ee.i, t);
          else if (ee.s === 'pass' && ee.hoog > 0 && (ee.k ? ee.x0 > 84 : ee.x0 < 21) && Math.abs(ee.x1 - ee.x0) > 18 && (pl[ee.k][ee.i].pos === 'KEE' || lotE < 0.4)) kr = pl[ee.k][ee.i].pos === 'KEE' ? 'Verre uittrap' : 'Opgeruimd!';
          else if (ee.s === 'ingooi') kr = 'Ingooi';
          else if (ee.s === 'pen') kr = 'Strafschop!';
          else if (ee.s === 'hoek') kr = evs.slice(Math.max(0, ej - 4), ej).some(function(e2){ return e2.dubbel && ee.t - e2.t < 1.5; }) ? '' : 'Hoekschop';
          else if (ee.s === 'rood') kr = 'Rode kaart!';
          else if (ee.s === 'geel') kr = 'Gele kaart';
          else if (ee.s === 'buitenspel') kr = 'Buitenspel';
          else if (ee.s === 'steek') kr = 'Bal in de diepte';
          /* (motorversie 11) de keeper komt echt uit na een steekbal, en een voorzet uit het spel */
          else if (ee.s === 'keeuit') kr = mT - ee.t < 1.2 ? 'De keeper komt uit!' : '';
          else if (ee.s === 'voorzet') kr = 'Voorzet!';
          else if (ee.s === 'fout') kr = 'Overtreding';
          else if (ee.s === 'wissel') kr = 'Wissel';
          else if (ee.s === 'tackle') kr = 'Bal veroverd!';
          else if (ee.s === 'kop') kr = 'Kopduel!';
          else if (ee.s === 'eentwee') kr = 'Een-tweetje!';
          else if (ee.s === 'counter') kr = 'Counter!';
          else if (ee.s === 'pass' && ee.hoog > 0.5 && Math.abs(ee.x1 - ee.x0) > 26) kr = 'Lange bal';
          else if (ee.s === 'pass' && Math.abs(ee.y1 - ee.y0) > 30) kr = 'Spelverlegging';
          if (kr){ roep = kr; if (ee.s === 'verlies' || ee.s === 'tackle') roepSoort = 'balwissel'; break; }
          if (ee.s === 'verlies') break;
        }
        /* (v772) de bedoelde ontvanger van een mislukte pass krijgt even een rode ring; bij buitenspel de lijn en de vlag */
        for (var fj = ei - 1; fj >= 0 && mT - evs[fj].t < 1.2; fj--){ var fe = evs[fj]; if (fe.s !== 'verlies') continue;
          if (fe.hoe === 'buitenspel' && bsMo == null){ var fu = foutInfo(fj); if (fu.a >= 0){ var fo = MO.op(fe.t); bsMo = fo.x[fe.k * 11 + fu.a] - (fe.k ? -1 : 1) * 0.8; } }
          if (fe.hoe === 'pass' && !misMan && mT - fe.t < 0.8){ var fm = foutInfo(fj); if (fm.mate >= 0) misMan = [fe.k, fm.mate]; } }
        /* (v774) een overtreding: de scheidsrechter fluit, loopt naar de plek en wijst de kant op van de ploeg die de vrije trap krijgt */
        for (var oj = ei - 1; oj >= 0 && mT - evs[oj].t < 2.4; oj--) if (evs[oj].s === 'fout'){ var oe = evs[oj], ol = oj + ':' + oe.t;
          if (!plekC[ol]){ var ob = MO.op(oe.t + 0.1).bal; plekC[ol] = { x: ob.x, y: ob.y }; } foutMo = { t: oe.t, d: mT - oe.t, p: plekC[ol], r: oe.k ? 1 : -1 }; break; }
        /* (v773) een schaar: het gezichtje wiebelt vlak voor hij erlangs gaat; een panna: de bal gaat door de benen van de verdediger */
        for (var dj = Math.max(0, ei - 6); dj < evs.length && evs[dj].t - mT < 0.35; dj++){ var de = evs[dj]; if (de.s !== 'drib' || de.i == null || mT - de.t > 0.4) continue; var dI = dribInfo(dj);
          if (dI.soort === 'schaar' && de.t - mT < 0.35 && mT - de.t < 0.05) schaarMan = [de.k, de.i];
          if (dI.soort === 'panna' && mT >= de.t && dI.duel >= 0) panna = { t: de.t, z: (1 - de.k) * 11 + dI.duel }; }
        /* (v773) een schot zonder eigen stuk: de keeper duikt; na een redding houdt hij de bal vast en gooit hem uit */
        for (var rj3 = ei - 1; rj3 >= 0 && mT - evs[rj3].t < 3.5; rj3--){ var r3 = evs[rj3];
          if (r3.s === 'schot' && r3.uit === 'redding' && mT - r3.t > 0.12 && mT - r3.t < 0.8){ var rk3 = 1 - r3.k, ri3 = keeperVan(rk3); duik = [rk3, ri3, MOf.bal.y < MOf.y[rk3 * 11 + ri3]]; }
          if (r3.s === 'redding'){ var gk3 = keeperVan(r3.k); if (MOf.houder === r3.k * 11 + gk3 && mT - r3.t > 0.3) moGooi = [r3.k, gk3]; break; } }
      }
      else if (s.soort === 'rust0'){
        bezit = s.bez; var rich = bezit ? -1 : 1;
        if (s.verlies){
          /* balverlies: de pass gaat naar een ploeggenoot, maar een tegenstander stapt ertussen */
          var vk = s.verlies.k, vi = s.verlies.i, vb = s.verlies.b, ik = s.a, rv = vk ? -1 : 1;
          anker = bp;
          var qa = plaats(vk, vi, anker, vk, t), qb = plaats(vk, vb, anker, vk, t), mid = lerp(qa, qb, 0.5);
          acties.push([vk, vi, { x: qa.x + rv * 4 * Math.min(1, f / 0.3), y: qa.y }, 1]);
          acties.push([vk, vb, lerp(qb, mid, 0.25), 1]);
          acties.push([bezit, ik, f < 0.48 ? mid : { x: mid.x + rich * 10 * (f - 0.48), y: mid.y }, Math.min(1, 0.4 + f * 1.6)]);
          fasen = [{ a: 0, b: 0.3, wie: [vk, vi] }, { a: 0.3, b: 0.48, van: [vk, vi], naar: [bezit, ik] }, { a: 0.48, b: 1.01, wie: [bezit, ik] }];
          if (f > 0.42){ roep = 'Onderschept!'; roepSoort = 'balwissel'; }
        } else if (s.ingooi){
          /* de bal gaat over de zijlijn: een ploeggenoot pakt hem en gooit hem in */
          var ia = s.a, ib = s.b, pa0 = plaats(bezit, ia, anker, bezit, s.start), yS = basis(bezit, ia).y < 50 ? 0.8 : 99.2, Bl = { x: pa0.x, y: yS };
          anker = { x: pa0.x, y: 50 + (yS - 50) * 0.5 };
          var pb0 = plaats(bezit, ib, anker, bezit, s.start), Gp = { x: Bl.x - rich * 1.3, y: Bl.y - 0.7 };
          acties.push([bezit, ia, lerp(pa0, Gp, zacht(fase(0, 0.38))), 1], [bezit, ib, lerp(pb0, { x: pb0.x, y: pb0.y + (yS < 50 ? -6 : 6) }, zacht(fase(0.2, 0.5))), 1]);
          fasen = [{ a: 0, b: 0.14, rol: [bp, Bl] }, { a: 0.14, b: 0.4, rust: Bl }, { a: 0.4, b: 0.5, wie: [bezit, ia] }, { a: 0.5, b: 0.78, van: [bezit, ia], naar: [bezit, ib], lang: true }, { a: 0.78, b: 1.01, wie: [bezit, ib] }];
          if (f > 0.3 && f < 0.55) gooier = [bezit, ia];
          if (f < 0.85) roep = 'Ingooi';
        } else {
          if (s.terug && f > 0.15 && f < 0.9) roep = 'Terug naar de keeper';
          var a = s.a, b = s.b, cc = s.c, drift = rich * Math.min(15, (s.reeks || 0) * 3);
          /* hoe langer een ploeg de bal heeft, hoe verder het blok opschuift */
          anker = cc != null ? (f < 0.5 ? lerp(basis(bezit, a), basis(bezit, b), f * 2) : lerp(basis(bezit, b), basis(bezit, cc), (f - 0.5) * 2)) : s.een2 ? lerp(basis(bezit, a), basis(bezit, b), 0.35 * Math.min(1, f * 2.5)) : lerp(basis(bezit, a), basis(bezit, b), f);
          anker = { x: anker.x + drift, y: anker.y };
          var pa = plaats(bezit, a, anker, bezit, t), pb = plaats(bezit, b, anker, bezit, t);
          /* de tegenstander die het dichtst bij een punt staat */
          var naast = function(pt){ var kT9 = 1 - bezit, tg9 = -1, d9 = 1e9; for (var j9 = 1; j9 < 11; j9++){ if (pl[kT9][j9].pos === 'KEE' || (rood[kT9][j9] != null && t > rood[kT9][j9])) continue; var q9 = plaats(kT9, j9, anker, bezit, s.start), e9 = Math.hypot(q9.x - pt.x, q9.y - pt.y); if (e9 < d9){ d9 = e9; tg9 = j9; } } return tg9; };
          if (s.fout){
            /* een overtreding: de man met de bal wordt onderuit gehaald, de scheidsrechter fluit en de vrije trap gaat naar een ploeggenoot */
            var F0 = { x: pa.x + rich * 6, y: pa.y }, tgF = naast({ x: pa.x + rich * 7, y: pa.y }), Fb = { x: F0.x + rich * 1.3, y: F0.y + 0.7 };
            acties.push([bezit, a, f < 0.3 ? lerp(pa, F0, fase(0, 0.3)) : F0, 1], [bezit, b, { x: pb.x + rich * 3 * fase(0.6, 1), y: pb.y }, 1]);
            if (tgF >= 0){ acties.push([1 - bezit, tgF, f < 0.55 ? { x: F0.x + rich * 1.6, y: F0.y + 1.4 } : { x: F0.x + rich * 7, y: F0.y + 3 }, zacht(fase(0.04, 0.3))]); if (f > 0.2 && f < 0.48) glij = [1 - bezit, tgF]; }
            if (f > 0.3 && f < 0.6) valt = [bezit, a];
            fasen = [{ a: 0, b: 0.3, wie: [bezit, a] }, { a: 0.3, b: 0.74, rust: Fb }, { a: 0.74, b: 0.94, van: [bezit, a], naar: [bezit, b] }, { a: 0.94, b: 1.01, wie: [bezit, b] }];
            if (f > 0.3 && f < 0.92) roep = 'Overtreding';
          } else if (s.kopd){
            /* een lange bal naar voren: de spits en zijn verdediger springen, de spits wint het duel */
            var tgK = naast(pb);
            acties.push([bezit, a, pa, 1], [bezit, b, pb, 1]);
            if (tgK >= 0) acties.push([1 - bezit, tgK, { x: pb.x + rich * 1.7, y: pb.y + 1.3 }, zacht(fase(0.1, 0.5))]);
            fasen = [{ a: 0, b: 0.22, wie: [bezit, a] }, { a: 0.22, b: 0.66, van: [bezit, a], naar: [bezit, b], lang: true }, { a: 0.66, b: 1.01, wie: [bezit, b] }];
            if (f > 0.56 && f < 0.72){ kopper = [bezit, b]; if (tgK >= 0) springer = [1 - bezit, tgK]; }
            if (f > 0.25 && f < 0.92) roep = f < 0.6 ? 'Lange bal' : 'Kopduel!';
          } else if (s.verleg){
            /* een spelverlegging: een hoge bal naar de vrije man aan de andere kant */
            acties.push([bezit, a, { x: pa.x + rich * 3 * Math.min(1, f / 0.3), y: pa.y }, 1], [bezit, b, { x: pb.x + rich * 5 * fase(0.3, 1), y: pb.y }, 1]);
            fasen = [{ a: 0, b: 0.3, wie: [bezit, a] }, { a: 0.3, b: 0.8, van: [bezit, a], naar: [bezit, b], lang: true }, { a: 0.8, b: 1.01, wie: [bezit, b] }];
            if (f > 0.3 && f < 0.92) roep = 'Spelverlegging';
          } else if (s.actie){
            /* een actie: de man met de bal kapt zijn tegenstander uit en gaat erlangs */
            var kT2 = 1 - bezit, tg = -1, tgd = 1e9;
            for (var ja = 1; ja < 11; ja++){ if (pl[kT2][ja].pos === 'KEE' || (rood[kT2][ja] != null && t > rood[kT2][ja])) continue; var qt = plaats(kT2, ja, anker, bezit, s.start), dt2 = Math.hypot(qt.x - pa.x - rich * 7, qt.y - pa.y); if (dt2 < tgd){ tgd = dt2; tg = ja; } }
            var zw = (a % 2 ? 1 : -1) * 4.5, K0 = { x: pa.x + rich * 5, y: pa.y }, K1 = { x: pa.x + rich * 9, y: pa.y + zw }, K2 = { x: pa.x + rich * 15, y: pa.y + zw * 0.4 };
            acties.push([bezit, a, f < 0.25 ? lerp(pa, K0, fase(0, 0.25)) : f < 0.45 ? lerp(K0, K1, zacht(fase(0.25, 0.45))) : lerp(K1, K2, fase(0.45, 0.7)), 1]);
            if (tg >= 0){ acties.push([kT2, tg, { x: pa.x + rich * 8, y: pa.y - zw * 0.3 }, zacht(fase(0.05, 0.3))]); if (f > 0.3 && f < 0.62) glij = [kT2, tg]; }
            acties.push([bezit, b, { x: pb.x + rich * 5 * fase(0.3, 1), y: pb.y }, 1]);
            fasen = [{ a: 0, b: 0.7, wie: [bezit, a] }, { a: 0.7, b: 0.9, van: [bezit, a], naar: [bezit, b] }, { a: 0.9, b: 1.01, wie: [bezit, b] }];
            if (f > 0.28 && f < 0.75) roep = 'Mooie actie van ' + naamOp(bezit, a, t) + '!';
          } else if (s.een2){
            /* een een-tweetje: afgeven, doorlopen en de bal meteen terugkrijgen */
            var Fw = { x: pa.x + rich * 11, y: pa.y + (pb.y - pa.y) * 0.25 };
            acties.push([bezit, a, f < 0.25 ? pa : lerp(pa, Fw, zacht(fase(0.25, 0.8))), 1], [bezit, b, { x: pb.x + rich * 2 * fase(0.2, 0.6), y: pb.y }, 1]);
            fasen = [{ a: 0, b: 0.25, wie: [bezit, a] }, { a: 0.25, b: 0.45, van: [bezit, a], naar: [bezit, b] }, { a: 0.45, b: 0.55, wie: [bezit, b] }, { a: 0.55, b: 0.8, van: [bezit, b], naar: [bezit, a] }, { a: 0.8, b: 1.01, wie: [bezit, a] }];
            if (f > 0.5 && f < 0.95) roep = 'Een-tweetje!';
          } else if (cc != null){
            var pc = plaats(bezit, cc, anker, bezit, t);
            acties.push([bezit, a, { x: pa.x + rich * 5 * Math.min(1, f / 0.28), y: pa.y }, 1], [bezit, b, { x: pb.x + rich * 4 * Math.min(1, f * 2), y: pb.y }, 1], [bezit, cc, { x: pc.x + rich * 4 * fase(0.4, 1), y: pc.y }, 1]);
            fasen = [{ a: 0, b: 0.28, wie: [bezit, a] }, { a: 0.28, b: 0.48, van: [bezit, a], naar: [bezit, b] }, { a: 0.48, b: 0.64, wie: [bezit, b] }, { a: 0.64, b: 0.84, van: [bezit, b], naar: [bezit, cc] }, { a: 0.84, b: 1.01, wie: [bezit, cc] }];
          } else {
            acties.push([bezit, a, { x: pa.x + rich * 6 * Math.min(1, f / 0.45), y: pa.y }, 1], [bezit, b, { x: pb.x + rich * 4 * Math.min(1, f * 1.4), y: pb.y }, 1]);
            fasen = [{ a: 0, b: 0.45, wie: [bezit, a] }, { a: 0.45, b: 0.78, van: [bezit, a], naar: [bezit, b] }, { a: 0.78, b: 1.01, wie: [bezit, b] }];
          }
        }
      } else if (s.soort === 'opbouw'){
        var mv = s.voor, kk = mv.k, rk = kk ? -1 : 1, kt = s.keten;
        bezit = kk; anker = bp;
        if (s.counter && s.counter.steal){
          /* de counter: eerst de balverovering op de man met de bal, dan in een paar tikken vooruit */
          var ok2 = 1 - kk, hi = s.counter.van, Pc = { x: mv.pad[0][0], y: mv.pad[0][1] };
          bezit = f < 0.2 ? ok2 : kk;
          var ph0 = plaats(ok2, hi, anker, ok2, t), ph = { x: 50 - rk * 26, y: Math.max(24, Math.min(76, ph0.y)) }, C1 = { x: ph.x + rk * 20, y: ph.y + (Pc.y - ph.y) * 0.4 };
          anker = f < 0.3 ? ph : lerp(ph, Pc, fase(0.3, 1));
          acties.push([ok2, hi, f < 0.2 ? { x: ph.x - rk * 2 * fase(0, 0.2), y: ph.y } : { x: ph.x - rk * 2 - rk * 3 * fase(0.2, 0.5), y: ph.y }, 1]);
          /* de meelopers: de twee voorste spelers die niet in de keten zitten, de diepte in */
          var vrij = []; for (var jv = 1; jv < 11; jv++) if (kt.indexOf(jv) < 0 && pl[kk][jv].pos !== 'KEE') vrij.push(jv);
          vrij.sort(function(p1, p2){ return rk * (basis(kk, p2).x - basis(kk, p1).x); });
          vrij.slice(0, 2).forEach(function(jv, nv){ var ry = Pc.y < 50 ? 1 : -1; acties.push([kk, jv, { x: 50 + rk * (10 + nv * 9), y: 50 + ry * (nv ? -24 : 18) }, zacht(fase(0.2, 0.95)) * 0.9]); });
          /* de veroveraar komt aangelopen en tackelt; hij was er al, dus hij verschijnt niet uit het niets */
          var Pk1 = plaats(kk, kt[1], ph, kk, s.start), Tk = { x: ph.x + rk * 1.6, y: ph.y + 1.2 };
          acties.push([kk, kt[1], f < 0.2 ? lerp(Pk1, Tk, zacht(fase(0, 0.2))) : f < 0.45 ? lerp(Tk, C1, fase(0.24, 0.45)) : lerp(C1, { x: C1.x + rk * 5, y: C1.y }, fase(0.45, 1)), 1]);
          if (f > 0.1 && f < 0.26) glij = [kk, kt[1]];
          if (f > 0.2 && f < 0.5) valt = [ok2, hi];
          var D2c = plaats(kk, kt[2], { x: 50 + rk * 12, y: 50 }, kk, t);
          acties.push([kk, kt[2], lerp(D2c, Pc, zacht(fase(0.25, 0.66))), 1]);
          fasen = [{ a: 0, b: 0.2, wie: [ok2, hi] }, { a: 0.2, b: 0.27, van: [ok2, hi], naar: [kk, kt[1]], kort: true }, { a: 0.27, b: 0.45, wie: [kk, kt[1]] },
            { a: 0.45, b: 0.66, van: [kk, kt[1]], naar: [kk, kt[2]], lang: Math.hypot(Pc.x - C1.x, Pc.y - C1.y) > 28 }, { a: 0.66, b: 1.01, wie: [kk, kt[2]] }];
          if (f < 0.32){ roep = 'Balverovering!'; roepSoort = 'balwissel'; } else if (f < 0.95){ roep = 'Counter!'; roepSoort = 'counter'; }
        } else {
        var P0 = plaats(kk, kt[0], { x: 50 - rk * 15, y: 50 }, kk, t), P1 = plaats(kk, kt[1], { x: 50, y: 50 }, kk, t), P2 = { x: mv.pad[0][0], y: mv.pad[0][1] };
        var tkA = tkOp(kk, t), via = tkA.via, zij = P2.y < 50 ? -1 : 1;
        var D0b = { x: P0.x + rk * 5, y: P0.y + (P1.y - P0.y) * 0.1 }, D1 = { x: P1.x + rk * 2, y: P1.y }, D1b = { x: P1.x + rk * 9, y: P1.y + (P2.y - P1.y) * 0.3 }, D2 = { x: P2.x - rk * 7, y: P2.y + (P2.y < 50 ? -4 : 4) };
        if (via === 'vleugels'){ D1 = { x: P1.x + rk * 4, y: 50 + zij * 36 }; D1b = { x: P1.x + rk * 14, y: 50 + zij * 40 }; D2 = { x: P2.x - rk * 9, y: 50 + zij * 42 }; }
        else if (via === 'midden'){ D1 = { x: P1.x + rk * 3, y: 50 + (P1.y - 50) * 0.3 }; D1b = { x: P1.x + rk * 11, y: 50 + (P2.y - 50) * 0.2 }; D2 = { x: P2.x - rk * 6, y: 50 + (P2.y - 50) * 0.5 }; }
          if (via === 'lang') fasen = [{ a: 0, b: 0.3, wie: [kk, kt[0]] }, { a: 0.3, b: 0.72, van: [kk, kt[0]], naar: [kk, kt[2]], lang: true }, { a: 0.72, b: 1.01, wie: [kk, kt[2]] }];
          else fasen = [{ a: 0, b: 0.22, wie: [kk, kt[0]] }, { a: 0.22, b: 0.38, van: [kk, kt[0]], naar: [kk, kt[1]] }, { a: 0.38, b: 0.6, wie: [kk, kt[1]] }, { a: 0.6, b: 0.78, van: [kk, kt[1]], naar: [kk, kt[2]] }, { a: 0.78, b: 1.01, wie: [kk, kt[2]] }];
          acties.push([kk, kt[0], f < 0.22 ? lerp(P0, D0b, fase(0, 0.22)) : lerp(D0b, { x: D0b.x + rk * 4, y: D0b.y }, fase(0.22, 1)), 1]);
          acties.push([kk, kt[1], f < 0.38 ? lerp(P1, D1, zacht(fase(0.05, 0.38))) : f < 0.6 ? lerp(D1, D1b, fase(0.38, 0.6)) : lerp(D1b, { x: D1b.x + rk * 6, y: D1b.y }, fase(0.6, 1)), 1]);
          acties.push([kk, kt[2], f < 0.72 ? D2 : lerp(D2, P2, zacht(fase(0.72, 1))), Math.min(1, f * 1.6)]);
          if (s.counter && f < 0.9){ roep = 'Counter!'; roepSoort = 'counter'; }
        }
      } else if (s.soort === 'kans'){
        var mo = s.mom, fb = Math.min(1, f / 0.75);
        bezit = mo.k; sp = mo.sp; as = mo.as; anker = langs(mo.pad, fb);
        if (mo.sh){
          /* een spelhervatting: eerst staat iedereen klaar, dan de bal erin */
          var pd2 = mo.pad, n2 = pd2.length, rs = mo.k ? -1 : 1, dX = mo.k ? 0 : 100, B0 = { x: pd2[0][0], y: pd2[0][1] }, E2 = { x: pd2[n2 - 1][0], y: pd2[n2 - 1][1] };
          var dxm = (dX - B0.x) * 1.05, dym = (50 - B0.y) * 0.68, dl = Math.hypot(dxm, dym) || 1, rx = dxm / dl / 1.05, ry = dym / dl / 0.68;
          anker = { x: dX - rs * 22, y: 50 };
          stuk = { soort: mo.sh, B0: B0, rs: rs, dX: dX, rx: rx, ry: ry, nem: -1 };
          /* de bal lag ergens anders: hij rolt eerst naar de plek van de hoekschop, vrije trap of strafschop (niet in de herhaling van een goal) */
          if (!herhaal && (s.balIn == null || f < 0.02)) s.balIn = { x: bp.x, y: bp.y };
          var inRol = function(eind){ var v = herhaal ? null : s.balIn; return v && Math.hypot(v.x - B0.x, v.y - B0.y) > 3 ? [{ a: 0, b: 0.16, rol: [v, B0] }, { a: 0.16, b: eind, rust: B0 }] : [{ a: 0, b: eind, rust: B0 }]; };
          if (mo.sh === 'hoek'){
            var S2 = { x: pd2[n2 - 2][0], y: pd2[n2 - 2][1] }, nem = -1, nd = 1e9;
            for (var jh = 1; jh < 11; jh++){ if (jh === sp || pl[mo.k][jh].pos === 'KEE' || (rood[mo.k][jh] != null && t > rood[mo.k][jh])) continue; var bh = basis(mo.k, jh), dh = Math.hypot(bh.x - B0.x, bh.y - B0.y); if (dh < nd){ nd = dh; nem = jh; } }
            stuk.nem = nem;
            var wacht0 = { x: dX - rs * 17, y: 50 + (B0.y < 50 ? 9 : -9) };
            acties.push([mo.k, nem, { x: B0.x - rs * 0.6, y: B0.y + (B0.y < 50 ? -1.6 : 1.6) }, 1]);
            acties.push([mo.k, sp, f < 0.3 ? wacht0 : lerp(wacht0, { x: S2.x - rs * 1.3, y: S2.y - 0.7 }, zacht(fase(0.3, 0.6))), 1]);
            pluk = !MOe && mo.s === 'redding' && zaadje(mo.m, 13 + mo.k) < 0.5;   /* (v10) met de motor plukt de keeper alleen bij een plukt-event */
            if (pluk){
              var kVh = 1 - mo.k, keeH = keeperVan(kVh), lijnH = { x: dX - rs * 2, y: 50 }, vangH = { x: S2.x + rs * 1.3, y: S2.y - 0.7 };
              acties.push([kVh, keeH, f < 0.3 ? lijnH : lerp(lijnH, vangH, zacht(fase(0.3, 0.58))), 1]);
              fasen = inRol(0.36).concat([{ a: 0.36, b: 0.6, van: [mo.k, nem], naar: [kVh, keeH], lang: true }, { a: 0.6, b: 1.01, wie: [kVh, keeH] }]);
              mo.uitK = vangH;
              if (f > 0.5 && f < 0.68) springer = [kVh, keeH];
            } else {
              kop = true;
              var Es = E2, naK = { a: 0.75, b: 1.01, rust: E2 };
              /* een scrimmage: de kopbal blijft hangen in de drukte en kaatst terug */
              if (mo.extra === 'scrim'){ Es = lerp(S2, E2, 0.55); var Rs = { x: dX - rs * 15, y: 50 + (S2.y < 50 ? 13 : -13) }; naK = { a: 0.75, b: 1.01, kaats: [Es, Rs] }; mo.blokR = Rs; }
              fasen = inRol(0.36).concat([{ a: 0.36, b: 0.6, van: [mo.k, nem], naar: [mo.k, sp], lang: true }, { a: 0.6, b: 0.62, wie: [mo.k, sp] }, { a: 0.62, b: 0.75, schot: true, kop: true, van: S2, naar: Es }, naK]);
              if (f > 0.57 && f < 0.68) kopper = [mo.k, sp];
            }
          } else if (mo.kop){
            /* een voorgezette vrije trap: het pad begint bij de kopper. Hij springt en kopt, de vrije trap zelf nam iemand anders */
            kop = true;
            acties.push([mo.k, sp, lerp({ x: B0.x - rs * 7, y: B0.y }, { x: B0.x - rs * 1.3, y: B0.y - 0.7 }, zacht(fase(0.2, 0.6))), 1]);
            fasen = inRol(0.62).concat([{ a: 0.62, b: 0.75, schot: true, kop: true, van: B0, naar: E2 }, { a: 0.75, b: 1.01, rust: E2 }]);
            if (f > 0.57 && f < 0.68) kopper = [mo.k, sp];
          } else {
            /* vrije trap of strafschop: de nemer neemt een aanloop en schiet zelf */
            var los = mo.sh === 'pen' ? 0.6 : 0.5, aan0 = { x: B0.x - rx * 5, y: B0.y - ry * 5 };
            acties.push([mo.k, sp, f < los - 0.14 ? aan0 : lerp(aan0, { x: B0.x - rs * 1.3, y: B0.y - 0.7 }, zacht(fase(los - 0.14, los))), 1]);
            fasen = inRol(los).concat([{ a: los, b: 0.75, schot: true, van: B0, naar: E2 }, { a: 0.75, b: 1.01, rust: E2 }]);
          }
        }
        if (!mo.sh && mo.pad.length >= 3){
          /* de aanval: de aangever neemt de bal mee, speelt de schutter in, die schiet */
          var pd = mo.pad, n = pd.length, rr = mo.k ? -1 : 1, A0 = { x: pd[0][0], y: pd[0][1] }, A1 = { x: pd[1][0], y: pd[1][1] }, S = { x: pd[n - 2][0], y: pd[n - 2][1] }, E = { x: pd[n - 1][0], y: pd[n - 1][1] };
          var terug = function(q){ return { x: q.x - rr * 1.3, y: q.y - 0.7 }; }, Sv = { x: S.x, y: S.y };
          if (as >= 0 && as !== sp){
            var c1 = s.counter ? 0.26 : 0.34, c2 = s.counter ? 0.54 : 0.6;
            acties.push([mo.k, as, terug(f < c1 ? lerp(A0, A1, zacht(fase(0, c1))) : A1), 1]);
            if (mo.extra === 'buitenspel'){ var Pbs = { x: bsLijn(mo) + rr * 2.6, y: S.y }; acties.push([mo.k, sp, f < c1 ? Pbs : lerp(Pbs, terug(S), zacht(fase(c1, c2))), f < c1 ? zacht(fase(0, c1 * 0.8)) : 1]); }
            else acties.push([mo.k, sp, terug(S), zacht(fase(0, c2))]);
            fasen = [{ a: 0, b: c1, wie: [mo.k, as] }, { a: c1, b: c2, van: [mo.k, as], naar: [mo.k, sp] }, { a: c2, b: 0.62, wie: [mo.k, sp] }];
          } else {
            acties.push([mo.k, sp, terug(lerp(A0, S, zacht(fase(0, 0.6)))), 1]);
            fasen = [{ a: 0, b: 0.62, wie: [mo.k, sp] }];
          }
          /* een voorzet vanaf de zijkant: de bal gaat door de lucht en de schutter kopt */
          kop = MOe ? !!(mo.kop && as >= 0 && as !== sp) : as >= 0 && as !== sp && Math.abs(A1.y - 50) > 28;
          if (kop){ fasen[1].lang = true; if (f > 0.57 && f < 0.68) kopper = [mo.k, sp]; }
          /* van ver geschoten, of een steekpass de diepte in */
          ver = Math.abs(S.x - (mo.k ? 0 : 100)) > 26; steek = as >= 0 && as !== sp && !kop && (MOe ? !!mo.mSteek : rr * (S.x - A1.x) > 16);
          /* een een-tegen-een of een counter: de keeper komt uit en maakt zich groot */
          if (!MOe && mo.s === 'redding' && (s.counter || zaadje(mo.m, 14 + mo.k) < 0.35)){
            var gK = mo.k ? 0 : 100, oK = mo.k ? 1 : -1;
            uitK = { x: gK + oK * Math.min(13, Math.abs(S.x - gK) * 0.6), y: 50 + (S.y - 50) * 0.6 }; mo.uitK = uitK;
          }
          var Edoel = uitK || E, naSchot = { a: 0.75, b: 1.01, rust: uitK || E };
          if (mo.extra === 'paal' || mo.extra === 'lat'){
            var Ep = { x: mo.k ? 0.4 : 99.6, y: mo.extra === 'lat' ? 50 + (E.y < 50 ? -1.5 : 1.5) : (E.y < 50 ? 44.8 : 55.2) }, Rb = { x: mo.k ? 12 : 88, y: 50 + (E.y < 50 ? -14 : 14) };
            Edoel = Ep; naSchot = { a: 0.75, b: 1.01, kaats: [Ep, Rb] };
          } else if (mo.extra === 'buitenspel'){ Edoel = { x: mo.k ? 0.6 : 99.4, y: 50 + (E.y < 50 ? -2 : 2) }; naSchot = { a: 0.75, b: 1.01, rust: Edoel }; }
          else if (mo.extra === 'blok'){
            /* een verdediger gooit zich voor het schot: de bal kaatst terug het veld in */
            var kB = 1 - mo.k, Bp = lerp(Sv, E, 0.4), bj = -1, bjd = 1e9;
            for (var jb = 1; jb < 11; jb++){ if (pl[kB][jb].pos === 'KEE' || (rood[kB][jb] != null && t > rood[kB][jb])) continue; var qb2 = basis(kB, jb), db2 = Math.hypot(qb2.x - Bp.x, qb2.y - Bp.y); if (db2 < bjd){ bjd = db2; bj = jb; } }
            var Rk = { x: Bp.x - rr * 10, y: Math.max(8, Math.min(92, Bp.y + (E.y < 50 ? 11 : -11))) };
            if (bj >= 0){ vastP = [kB, bj, { x: Bp.x + rr * 1.4, y: Bp.y }, zacht(fase(0.38, 0.62))]; blokker = [kB, bj]; if (f > 0.64 && f < 0.9) glij = blokker; }
            Edoel = Bp; naSchot = { a: 0.75, b: 1.01, kaats: [Bp, Rk] }; mo.blokR = Rk;
          }
          fasen.push({ a: 0.62, b: 0.75, schot: true, kop: kop, lat: mo.extra === 'lat', van: Sv, naar: Edoel }, naSchot);
        } else if (!mo.sh) balPos = langs(mo.pad, fb);
        if (pluk && f >= 0.58) roep = 'De keeper plukt hem uit de lucht';
        else if (f >= 0.75 && mo.extra === 'buitenspel' && mo.var){ roep = f < 0.84 ? 'Hij zit erin...' : 'De VAR kijkt mee...'; roepSoort = f < 0.84 ? '' : 'var'; }
        else if (f >= 0.75 && mo.extra === 'buitenspel'){ roep = f < 0.8 ? 'Hij zit erin...' : 'Vlag omhoog: buitenspel!'; roepSoort = f < 0.8 ? '' : 'balwissel'; }
        else if (MOe && mo.mPt != null ? st.moT >= mo.mPt : MOe && mo.mLijn != null ? st.moT >= mo.mLijn : f >= 0.75){ roep = mo.s === 'goal' ? 'GOAL! ' + naamOp(mo.k, mo.sp, t) : mo.s === 'redding' ? mo.dubbel ? 'Dubbele redding!' : ({ vang: 'Klemvast gepakt!', tik: mo.groot ? 'Met de vingertoppen!' : 'Om de paal getikt!', boks: 'Hij laat hem los!', voet: 'Voetredding!' }[mo.mRed || ''] || 'Redding!') : mo.extra === 'paal' ? 'Paal!' : mo.extra === 'lat' ? 'Op de lat!' : mo.extra === 'blok' || mo.mBlok >= 0 ? (mo.mBlok >= 0 ? 'Geblokt door ' + naamOp(1 - mo.k, mo.mBlok, t) + '!' : 'Geblokt!') : mo.extra === 'scrim' ? 'Scrimmage!' : mo.mBijna ? (mo.over ? 'Net over!' : 'Rakelings naast!') : mo.over ? 'Over!' : 'Naast!'; roepGoal = mo.s === 'goal'; }
        else if (fb > 0.8 && mo.reb) roep = 'Rebound! ' + naamOp(mo.k, mo.sp, t) + ' schiet!';
        else if (fb > 0.8) roep = mo.mSoort === 'omhaal' ? 'Omhaal van ' + naamOp(mo.k, mo.sp, t) + '!' : naamOp(mo.k, mo.sp, t) + (mo.mSoort === 'volley' ? ' neemt hem op de volley!' : mo.mSoort === 'stift' ? (mo.s === 'redding' ? ' probeert een stiftje!' : ' stift hem over de keeper!') : mo.mSoort === 'krul' ? ' krult hem naar de hoek!' : mo.mSoort === 'intik' ? ' tikt hem binnen!' : mo.mSoort === 'ineens' ? ' schiet ineens!' : kop ? ' kopt!' : ver || mo.mSoort === 'afstand' ? ' haalt uit van afstand!' : ' schiet!');
        else if (MOe && mo.mEer && st.moT >= mo.mEer.t && st.moT < mo.mEer.tot) roep = mo.mEer.pt != null && st.moT >= mo.mEer.pt ? (mo.mEer.lat ? 'Op de lat!' : 'Paal!') : mo.mEer.rt != null && st.moT >= mo.mEer.rt ? mo.mEer.uit : naamOp(mo.k, mo.mEer.i, t) + (mo.mEer.kop ? ' kopt!' : ' schiet!');
        else if (MOe ? mo.mUit != null && st.moT >= mo.mUit && st.moT < Math.min(mo.vT, mo.mUit + 1.2) : uitK && f > 0.4) roep = 'De keeper komt uit!';
        else if (steek && (MOe ? st.moT >= mo.mPas && st.moT < mo.mPas + 1.2 && st.moT < mo.vT : f > 0.3 && f < 0.6)) roep = 'Steekpass!';
        else if (mo.sh && fb < 0.3) roep = mo.sh === 'pen' ? 'Strafschop!' : mo.sh === 'hoek' ? 'Hoekschop' : mo.kop ? 'Vrije trap: voorzet' : 'Vrije trap';
        else if (s.counter && fb < 0.7){ roep = 'Counter!'; roepSoort = 'counter'; }
        if (MOe && mo.mRb && st.moT >= mo.mRb.t) roep = st.moT - mo.mRb.t < 0.35 ? 'Rebound!' : mo.mRb.uit === 'redding' ? 'Dubbele redding!' : mo.mRb.uit === 'goal' ? 'GOAL!' : mo.mRb.over ? 'Over!' : 'Naast!';
      } else if (s.soort === 'na'){
        var mn = s.mom, kd2 = 1 - mn.k, kp = s.kee, En = { x: mn.pad[mn.pad.length - 1][0], y: mn.pad[mn.pad.length - 1][1] };
        bezit = kd2; anker = { x: kd2 ? 74 : 26, y: 50 };
        var ontP = plaats(kd2, s.naar, anker, kd2, t);
        acties.push([kd2, s.naar, ontP, 1]);
        if (mn.s === 'redding'){
          /* de keeper heeft hem: opstaan, naar de rand van de zestien en uitgooien */
          var Ein = mn.uitK ? { x: mn.uitK.x, y: mn.uitK.y } : { x: kd2 ? Math.min(98, Math.max(90, En.x)) : Math.max(2, Math.min(10, En.x)), y: En.y }, Rand = { x: kd2 ? 86 : 14, y: 50 + (En.y - 50) * 0.5 };
          acties.push([kd2, kp, f < 0.3 ? Ein : lerp(Ein, Rand, zacht(fase(0.3, 0.55))), 1]);
          fasen = [{ a: 0, b: 0.56, wie: [kd2, kp] }, { a: 0.56, b: 0.8, van: [kd2, kp], naar: [kd2, s.naar] }, { a: 0.8, b: 1.01, wie: [kd2, s.naar] }];
          roep = f < 0.45 ? 'Klemvast' : 'Uitworp';
          if (f < 0.25) duik = [kd2, kp, En.y < 50];
        } else if (mn.extra === 'paal' || mn.extra === 'lat' || mn.extra === 'blok' || mn.extra === 'scrim'){
          /* de bal kaatst terug het veld in: de dichtstbijzijnde verdediger werkt hem weg */
          var Rb2 = (mn.extra === 'blok' || mn.extra === 'scrim') && mn.blokR ? mn.blokR : { x: mn.k ? 12 : 88, y: 50 + (En.y < 50 ? -14 : 14) }, wd = -1, wdd = 1e9;
          for (var jw = 1; jw < 11; jw++){ if (jw === s.naar || pl[kd2][jw].pos === 'KEE' || (rood[kd2][jw] != null && t > rood[kd2][jw])) continue; var bw = basis(kd2, jw), dw = Math.hypot(bw.x - Rb2.x, bw.y - Rb2.y); if (dw < wdd){ wdd = dw; wd = jw; } }
          var Pw = plaats(kd2, wd, anker, kd2, s.start), Wv = { x: Rb2.x - (kd2 ? -1 : 1) * 1.3, y: Rb2.y - 0.7 };
          acties.push([kd2, wd, lerp(Pw, Wv, zacht(fase(0, 0.3))), 1]);
          fasen = [{ a: 0, b: 0.3, rust: Rb2 }, { a: 0.3, b: 0.4, wie: [kd2, wd] }, { a: 0.4, b: 0.7, van: [kd2, wd], naar: [kd2, s.naar], lang: true }, { a: 0.7, b: 1.01, wie: [kd2, s.naar] }];
          roep = 'Weggewerkt';
        } else {
          /* naast: de bal is uit, de keeper legt hem op de hoek van de doelgebied en trapt ver uit */
          var plek = { x: kd2 ? 94.8 : 5.2, y: En.y < 50 ? 40 : 60 }, achter = { x: plek.x + (kd2 ? 1.6 : -1.6), y: plek.y + 0.7 };
          var lijnK = { x: kd2 ? 97 : 3, y: 50 };
          acties.push([kd2, kp, lerp(lijnK, achter, zacht(fase(0.12, 0.5))), 1]);
          fasen = [{ a: 0, b: 0.16, rust: En }, { a: 0.16, b: 0.48, rol: [En, plek] }, { a: 0.48, b: 0.62, rust: plek }, { a: 0.62, b: 0.88, van: [kd2, kp], naar: [kd2, s.naar], lang: true }, { a: 0.88, b: 1.01, wie: [kd2, s.naar] }];
          roep = mn.var === 'bs' ? (f < 0.5 ? 'De VAR kijkt mee...' : 'VAR: buitenspel, geen goal') : mn.extra === 'buitenspel' ? 'Vrije trap na buitenspel' : 'Doelschop';
          if (mn.var === 'bs') roepSoort = 'var';
        }
      } else if (s.soort === 'aftrap'){
        /* na een goal: iedereen terug naar de eigen helft, de bal naar de middenstip, en dan de aftrap */
        var ka2 = 1 - s.mom.k, ra2 = ka2 ? -1 : 1, Enet = { x: s.mom.pad[s.mom.pad.length - 1][0], y: s.mom.pad[s.mom.pad.length - 1][1] };
        bezit = -1; anker = { x: 50, y: 50 }; aftrap = true;
        acties.push([ka2, s.naar, { x: 50 - ra2 * 1.3, y: 49.3 }, 1]);
        acties.push([ka2, s.mid, { x: 50 - ra2 * 9, y: 50 + (s.mid % 2 ? 8 : -8) }, 1]);
        fasen = [{ a: 0, b: 0.5, rol: [Enet, { x: 50, y: 50 }] }, { a: 0.5, b: 0.8, rust: { x: 50, y: 50 } }, { a: 0.8, b: 0.94, van: [ka2, s.naar], naar: [ka2, s.mid] }, { a: 0.94, b: 1.01, wie: [ka2, s.mid] }];
        roep = f < 0.72 ? 'Terug naar de middenstip' : 'Aftrap';
      } else if (s.soort === 'wissel'){
        roep = s.mom.s === 'tactiek' ? s.mom.tekst : 'Wissel bij ' + ploeg[s.mom.k].naam;
        if (s.mom.s === 'wissel'){
          var wk = s.mom.k, wi = s.mom.sp, lijnW = { x: 50 + (wk ? 3 : -3), y: 99 };
          bezit = -1; anker = bp;
          var thuisW = plaats(wk, wi, anker, -1, s.start);
          acties.push([wk, wi, f < 0.45 ? lerp(thuisW, lijnW, zacht(fase(0, 0.4))) : lerp(lijnW, thuisW, zacht(fase(0.58, 1))), 1]);
          fasen = [{ a: 0, b: 1.01, rust: bp }];
          if (f > 0.4 && f < 0.6) wisselVaag = [wk, wi];
          wbord = s.mom;
        }
      }
      else if (s.soort === 'kaart'){
        /* eerst de overtreding: een sliding op wie de bal heeft, het fluitsignaal, dan de kaart */
        var dk = s.mom.k, di = s.mom.sp, vk2 = 1 - dk, rv2 = vk2 ? -1 : 1, Bd = basis(dk, di), sl = slachtoffer(s.mom), sd = 1e9;
        if (rood[vk2][sl] != null && t > rood[vk2][sl]) for (var jk = 1; jk < 11; jk++){ if (pl[vk2][jk].pos === 'KEE' || (rood[vk2][jk] != null && t > rood[vk2][jk])) continue; var bv = basis(vk2, jk), dv = Math.hypot(bv.x - Bd.x, bv.y - Bd.y); if (dv < sd){ sd = dv; sl = jk; } }
        bezit = vk2; anker = lerp(Bd, basis(vk2, sl), 0.5);
        var Pv = plaats(vk2, sl, anker, vk2, s.start), Pd = plaats(dk, di, anker, vk2, s.start);
        var stap5 = MOf ? 0 : 5, Vv = { x: Pv.x + rv2 * stap5 * Math.min(1, f / 0.3), y: Pv.y }, Cp = { x: Pv.x + rv2 * stap5, y: Pv.y };
        acties.push([vk2, sl, Vv, 1]);
        var zyd = Cp.y < 50 ? 7 : -7;
        acties.push([dk, di, f < 0.3 ? lerp(Pd, { x: Cp.x - rv2 * 1.5, y: Cp.y + zyd }, zacht(fase(0.05, 0.3))) : { x: Cp.x - rv2 * 1.5 + rv2 * 3 * zacht(fase(0.3, 0.5)), y: Cp.y + zyd }, 1]);
        fasen = [{ a: 0, b: 0.3, wie: [vk2, sl] }, { a: 0.3, b: 0.45, rol: [{ x: Cp.x + rv2 * 1.3, y: Cp.y + 0.7 }, { x: Cp.x + rv2 * 4, y: Cp.y + 1.5 }] }, { a: 0.45, b: 1.01, rust: { x: Cp.x + rv2 * 4, y: Cp.y + 1.5 } }];
        /* met de motor komt de bal zelf bij de man die de overtreding krijgt */
        if (MOf && MObal && f < 0.3) fasen = null;
        if (f > 0.16 && f < 0.5) glij = [dk, di];
        if (f > 0.3 && f < 0.78) valt = [vk2, sl];
        if (f >= 0.3 && f < 0.46){ roep = 'Overtreding!'; roepSoort = 'balwissel'; }
        else if (f >= 0.46){ roep = (s.mom.s === 'rood' ? (s.mom.tweede ? 'Tweede geel: rood voor ' : 'Rood voor ') : 'Geel voor ') + s.mom.naam; kaartKleur = s.mom.s; kaartToon = [dk, di, s.mom.s, (f - 0.46) * s.d + 0.4]; }
      }
      else if (s.soort === 'intro' || s.soort === 'opst' || s.soort === 'begin'){ aftrap = true; if (s.aanv) roep = f < 0.62 ? (s.hf === 1 ? 'Tweede helft' : s.hf === 2 ? 'Verlenging' : 'Klaar voor de aftrap') : 'Aftrap!'; }
      else if (s.soort === 'rust'){ roep = s.verl ? 'Verlenging!' : 'Rust'; }
      else if (s.soort === 'eind'){ roep = sim.pens ? 'Gelijk: strafschoppen!' : 'Einde wedstrijd'; }
      else if (s.soort === 'pen'){
        roep = f < 0.3 ? s.pen.naam + ' loopt naar de stip' : f < 0.68 ? s.pen.naam + ' legt aan' : s.pen.raak ? 'Raak! ' + s.stand[0] + '-' + s.stand[1] : (s.mis === 'gered' ? 'Gestopt! ' : s.mis === 'over' ? 'Over! ' : 'Naast! ') + s.stand[0] + '-' + s.stand[1];
        roepGoal = f >= 0.68 && s.pen.raak;
      } else if (s.soort === 'pens'){ roep = ploeg[s.stand[0] > s.stand[1] ? 0 : 1].naam + ' wint na strafschoppen!'; roepGoal = true; }
      if (MOe){
        /* de motor speelt dit stuk: niets van de oude choreografie, wel wie er glijdt, valt of kopt */
        acties = []; fasen = null; vastP = null; stuk = null; glij = valt = kopper = springer = gooier = blokker = null; uitK = null; pluk = false; aftrap = false;
        anker = { x: MOf.bal.x, y: MOf.bal.y };
        for (var qm = 0; qm < 22; qm++){ var fm = MOf.fl[qm], km = qm >= 11 ? 1 : 0, im = qm - km * 11; if (fm & 1) glij = [km, im]; if (fm & 2) valt = [km, im]; if (fm & 4){ if (kopper) springer = [km, im]; else kopper = [km, im]; } }
        if (s.soort === 'kans' && s.mom && s.mom.mBlok >= 0 && f > 0.6 && f < 0.74) glij = [1 - s.mom.k, s.mom.mBlok];
        if (moGooi) gooier = moGooi;
      }
      var posn = [[], []], weg = function(k, i){ return rood[k][i] != null && t > rood[k][i]; };
      for (var k0 = 0; k0 < 2; k0++) for (var j0 = 0; j0 < 11; j0++){
        var p0 = plaats(k0, j0, anker, bezit, t);
        if (MOe && s.soort === 'kans' && k0 !== s.mom.k && pl[k0][j0].pos === 'KEE'){
          var vkEy = s.mom.pad[s.mom.pad.length - 1][1], vkLinks = vkEy < 50;
          /* (v750) bij een goal in de vrije stand stond de keeper stil op de lijn van de bal en ging de bal door hem heen. Hij duikt nu:
             naar de bal maar te kort, of (bij een schot recht op hem af) naar de verkeerde hoek, zodat de bal langs hem gaat */
          var duikG = false;
          /* (v775) de keeper duikt naar de kant van de bal, maar komt te kort: hij stopt waar zijn (tijdens de duik iets kleinere) gezichtje
             de bal net niet raakt (gemeten: liggend 6,4 boven en 5,6 onder, staand 7,5, maal 0,82), en is altijd minstens een stap onderweg.
             Alleen bij een laag schot recht op hem af gaat hij de verkeerde hoek in. Daarbij komt hij een stap van zijn lijn */
          if (s.mom.s === 'goal' && s.mom.mKy != null && s.mom.mKo !== op){ var gm9 = s.mom, gd9 = gm9.mGy - gm9.mKy, gs9 = gd9 >= 0 ? 1 : -1, gr9 = 0.82 * (op ? 7.5 : gs9 > 0 ? 6.4 : 5.6), gt9;
            if (Math.abs(gd9) < 0.8 && gm9.mGz < 0.5){ gt9 = gm9.mGy + gs9 * 0.82 * (op ? 7.5 : gs9 > 0 ? 5.6 : 6.4); }
            else gt9 = gm9.mKy + gs9 * Math.max(1.2, Math.abs(gd9) - gr9);
            gm9.mKz = Math.max(41, Math.min(59, gt9)) - gm9.mKy; gm9.mKo = op; }
          if (s.mom.s === 'goal' && s.mom.mKy != null){ var gkz = s.mom.mKz, gk0 = s.mom.vT + (s.mom.sh === 'pen' ? 0 : 0.04), gku = 1 - Math.pow(1 - Math.max(0, Math.min(1, (st.moT - gk0) / Math.max(0.1, (s.mom.mLijn - gk0) * 0.72))), 2.5);   /* hij zet zich snel af en is net te laat */
            var gkt = gku * (1 - zacht(fase(0.92, 1)));
            p0 = { x: p0.x + (s.mom.k ? 1 : -1) * 1.4 * gkt, y: p0.y + gkz * gkt }; vkLinks = gkz < 0; duikG = gku > 0.05 && st.moT < s.mom.mLijn + 1.1; if (duikG) gkKlein = [k0, j0, 1 - (op ? 0.28 : 0.18) * Math.min(1, gku * 2)]; }   /* op een staand scherm is het doel smal: daar nog iets kleiner */
          else if (s.mom.s === 'goal' && f > 0.6){ if (s.mom.mBy == null) s.mom.mBy = s.mom.mG != null ? MO.op(s.mom.mG).bal.y : vkEy;
            if (s.mom.mZij == null){ var vkD = s.mom.mBy - p0.y; s.mom.mZij = Math.abs(vkD) < 3.2 ? (vkD >= 0 ? -4.2 : 4.2) : vkD * 0.45; } var vkZij = s.mom.mZij; p0 = { x: p0.x, y: p0.y + vkZij * zacht(fase(0.6, 0.69)) * (1 - zacht(fase(0.9, 1))) }; vkLinks = vkZij < 0; }
          if (s.mom.s === 'goal' && s.mom.mKy != null){ if (duikG) duik = [k0, j0, vkLinks]; }
          else if ((s.mom.s !== 'naast' || s.mom.extra === 'buitenspel') && f > 0.64) duik = [k0, j0, vkLinks];
          /* (v773) bij een tik reikt de keeper opzij naar de bal (de motor laat hem staan) en schuift daarna terug */
          if (s.mom.s === 'redding' && s.mom.mRed === 'tik' && s.mom.mRz && s.mom.mRt != null){ var rz = s.mom.mRz, ru = zacht(Math.max(0, Math.min(1, (st.moT - s.mom.vT) / Math.max(0.1, s.mom.mRt - s.mom.vT)))) * (1 - zacht(fase(0.9, 1)));
            p0 = { x: p0.x, y: p0.y + rz * ru }; vkLinks = rz < 0; if (f > 0.6 && f < 0.88) duik = [k0, j0, vkLinks]; }
          if (s.mom.s === 'redding' && s.mom.mRed === 'vang' && s.mom.mRt != null && st.moT - s.mom.mRt > 0.12 && MOf.houder === k0 * 11 + j0) gooier = [k0, j0];
          if (s.mom.s === 'redding' && f > 0.62){ if (s.mom.mRed === 'tik' && s.mom.mRz){ if (f >= 0.88) duik = null; } else if (s.mom.mRed === 'tik'){ duik = null; if (f < 0.82) springer = [k0, j0]; } else if (s.mom.mRed === 'voet'){ duik = null; if (f < 0.82) glij = [k0, j0]; } else if (s.mom.mRed === 'vang' && f > 0.7) duik = null; } }
        else if (s.soort === 'kans' && k0 !== s.mom.k && pl[k0][j0].pos === 'KEE'){
          p0 = s.mom.sh ? { x: k0 ? 98 : 2, y: 50 } : { x: k0 ? Math.min(97, Math.max(90, anker.x)) : Math.max(3, Math.min(10, anker.x)), y: 40 + (anker.y - 50) * 0.25 + 10 };
          /* de keeper duikt naar de bal: bij een redding pakt hij hem, bij een goal is hij te laat */
          var Ek = s.mom.pad[s.mom.pad.length - 1];
          if (uitK) p0 = lerp(p0, uitK, zacht(fase(0.35, 0.62)));
          if ((s.mom.s !== 'naast' || s.mom.extra === 'buitenspel') && f > 0.6 && !pluk){ p0 = lerp(p0, uitK || { x: k0 ? Math.min(98, Math.max(90, Ek[0])) : Math.max(2, Math.min(10, Ek[0])), y: Ek[1] }, (s.mom.s === 'redding' ? 1 : 0.55) * zacht(Math.min(1, (f - 0.6) / 0.14))); if (f > 0.64) duik = [k0, j0, (uitK ? uitK.y : Ek[1]) < 50]; }
        }
        if (aftrap) p0 = { x: k0 ? Math.max(53, p0.x) : Math.min(47, p0.x), y: p0.y };
        posn[k0][j0] = p0;
      }
      /* vrijlopen: wie dicht bij de bal staat biedt zich aan, de aanvallers lopen om beurten de diepte in (nooit voorbij de laatste man) */
      if (!MOf && (s.soort === 'rust0' || s.soort === 'opbouw') && (bezit === 0 || bezit === 1) && !s.ingooi){
        var rl = bezit ? -1 : 1, kT = 1 - bezit, lijnX = [];
        for (var jl = 0; jl < 11; jl++) if (pl[kT][jl].pos !== 'KEE' && !weg(kT, jl)) lijnX.push(posn[kT][jl].x);
        lijnX.sort(function(p1, p2){ return rl * (p2 - p1); });
        var grens = lijnX.length ? lijnX[0] - rl * 1.5 : 50 + rl * 30;
        for (var jf = 0; jf < 11; jf++){
          if (pl[bezit][jf].pos === 'KEE' || weg(bezit, jf)) continue;
          var qf = posn[bezit][jf], df = Math.hypot(qf.x - bp.x, (qf.y - bp.y) * 0.65);
          if (df > 7 && df < 26){ qf.x += (bp.x - qf.x) * 0.1; qf.y += (bp.y - qf.y) * 0.1; }
          if (pl[bezit][jf].pos === 'AAN'){
            var fz0 = t * 0.3 + jf * 0.37, deel = fz0 - Math.floor(fz0), loop = deel < 0.62 ? zacht(deel / 0.62) : 1 - zacht((deel - 0.62) / 0.38);
            qf.x += rl * 8 * loop; qf.y += Math.sin(Math.floor(fz0) * 2.4 + jf) * 5 * loop;
          }
          qf.x = rl > 0 ? Math.min(qf.x, grens) : Math.max(qf.x, grens);
        }
      }
      /* een kans: twee aanvallers breken door naar de zestien, aan weerszijden van de bal */
      if (!MOe && s.soort === 'kans' && !s.mom.sh){
        var ka = s.mom.k, ri = ka ? -1 : 1, doelX = ka ? 3 : 97, fbr = Math.min(1, f / 0.75);
        var lopers = [];
        for (var j1 = 1; j1 < 11; j1++) if (j1 !== sp && j1 !== as && pl[ka][j1].pos !== 'KEE' && !weg(ka, j1)) lopers.push(j1);
        lopers.sort(function(p1, p2){ return ri * (basis(ka, p2).x - basis(ka, p1).x); });
        lopers.slice(0, 2).forEach(function(j2, n){
          var kant = (anker.y < 50 ? 1 : -1) * (n ? -1 : 1), doelPlek = { x: doelX - ri * (11 + n * 7), y: 50 + kant * (12 + n * 6) };
          var sterk = Math.min(1, fbr * 1.5) * (1 - Math.max(0, f - 0.82) * 2.5);
          acties.push([ka, j2, lerp(posn[ka][j2], doelPlek, Math.max(0, sterk)), 1]);
        });
      }
      /* met de motor loopt iedereen zelf naar zijn plek; de nemer en de keeper nemen het rustig over */
      if (MOf && !MOe && stuk) acties.forEach(function(x){ x[3] *= zacht(Math.min(1, f / 0.3)); });
      if (stuk && !MOf){
        /* iedereen op zijn plek bij de spelhervatting */
        var kA = s.mom.k, kV = 1 - kA, rsx = stuk.rs, dXx = stuk.dX, aanv = [], verd = [];
        var dichtBij = function(k){ return function(p1, p2){ return Math.abs(basis(k, p1).x - dXx) - Math.abs(basis(k, p2).x - dXx); }; };
        for (var js = 1; js < 11; js++){
          if (js !== sp && js !== stuk.nem && pl[kA][js].pos !== 'KEE' && !(rood[kA][js] != null && t > rood[kA][js])) aanv.push(js);
          if (pl[kV][js].pos !== 'KEE' && !(rood[kV][js] != null && t > rood[kV][js])) verd.push(js);
        }
        aanv.sort(dichtBij(kA)); verd.sort(dichtBij(kA));
        if (stuk.soort === 'pen'){
          /* strafschop: iedereen buiten de zestien, de keeper op de lijn */
          var alle = aanv.map(function(j){ return [kA, j]; }).concat(verd.map(function(j){ return [kV, j]; })).slice(0, 12);
          alle.forEach(function(x, n){ posn[x[0]][x[1]] = { x: dXx - rsx * (21.5 + (n % 2) * 3.5), y: 22 + n * (56 / Math.max(1, alle.length - 1)) }; });
        } else if (stuk.soort === 'hoek'){
          var vakA = [[7, 36], [12, 46], [7.5, 60], [15.5, 64]], vakV = [[4.5, 40], [5.5, 51], [4.5, 62], [10, 33], [10.5, 55], [14.5, 44]];
          aanv.slice(0, 4).forEach(function(j, n){ posn[kA][j] = { x: dXx - rsx * vakA[n][0], y: vakA[n][1] }; });
          verd.slice(0, 6).forEach(function(j, n){ posn[kV][j] = { x: dXx - rsx * vakV[n][0], y: vakV[n][1] }; });
        } else {
          /* vrije trap: een muurtje op 9,15 meter, aanvallers en hun bewakers in de zestien */
          var Wm = { x: stuk.B0.x + stuk.rx * 9.15, y: stuk.B0.y + stuk.ry * 9.15 }, px = -stuk.ry * 0.68 / 1.05, py = stuk.rx * 1.05 / 0.68, pl2 = Math.hypot(px, py) || 1;
          verd.slice(0, 4).forEach(function(j, n){ posn[kV][j] = { x: Wm.x + px / pl2 * (n - 1.5) * 3.2, y: Wm.y + py / pl2 * (n - 1.5) * 3.2 }; });
          aanv.slice(0, 3).forEach(function(j, n){ var q = { x: dXx - rsx * (10 + n * 2), y: 36 + n * 14 }; posn[kA][j] = q; var w2 = verd[4 + n]; if (w2 != null) posn[kV][w2] = { x: q.x + rsx * 2, y: q.y + 2 }; });
        }
      }
      /* strafschoppen: beide ploegen op een rij in de middencirkel, de schutter loopt naar de stip,
         de keeper staat op de lijn en duikt; de keeper van de schutter wacht naast de zestien */
      if (s.soort === 'pen' || s.soort === 'pens' || (s.soort === 'eind' && sim.pens)){
        bezit = -1;
        var rij = [[], []];
        for (var kq = 0; kq < 2; kq++) for (var jq2 = 0; jq2 < 11; jq2++) if (pl[kq][jq2].pos !== 'KEE' && !weg(kq, jq2)) rij[kq].push(jq2);
        [0, 1].forEach(function(kq){ rij[kq].forEach(function(jq, n){ posn[kq][jq] = { x: kq ? 53 : 47, y: 50 + (n - (rij[kq].length - 1) / 2) * 5.6 }; }); });
        posn[0][keeperVan(0)] = { x: 80, y: 84 }; posn[1][keeperVan(1)] = { x: 80, y: 16 };
        if (s.soort === 'pen'){
          var kS = s.pen.k, kK = 1 - kS, jK = keeperVan(kK), jS = -1;
          for (var jq3 = 0; jq3 < 11; jq3++) if (naamOp(kS, jq3, t) === s.pen.naam) jS = jq3;
          if (jS < 0) jS = rij[kS][s.nr % Math.max(1, rij[kS].length)] || 1;
          /* de keeper van de schutter wacht aan de kant, de andere keeper op de doellijn */
          posn[kS][keeperVan(kS)] = { x: 80, y: kS ? 16 : 84 };
          var Kl = { x: 98.6, y: 50 }, doelY = [46, 50, 54][s.hoek], kantL = doelY < 50 || (s.hoek === 1 && s.nr % 2 === 0);
          /* bij raak duikt de keeper de verkeerde kant op (of blijft staan bij een schop door het midden), bij gestopt de goede */
          var duikY = s.mis === 'gered' ? doelY : s.hoek === 1 ? (kantL ? 45 : 55) : 100 - doelY;
          var Kd = s.mis === 'gered' && s.hoek === 1 ? Kl : { x: 98.3, y: duikY };
          posn[kK][jK] = f < 0.56 ? { x: Kl.x, y: Kl.y + Math.sin(t * 7) * 0.6 * Math.min(1, f / 0.4) } : lerp(Kl, Kd, zacht(Math.min(1, (f - 0.56) / 0.12)));
          if (f > 0.6 && !(s.mis === 'gered' && s.hoek === 1) && !(s.pen.raak && s.hoek === 1 && s.nr % 3 === 0)) duik = [kK, jK, duikY < 50];
          /* de schutter: van de rij naar achter de bal, even stilstaan, aanloop, schieten */
          var van = posn[kS][jS], achter = { x: 83.5, y: 48.5 }, stip = { x: 87.4, y: 49.6 };
          posn[kS][jS] = f < 0.3 ? lerp(van, achter, zacht(f / 0.3)) : f < 0.46 ? achter : f < 0.56 ? lerp(achter, stip, zacht((f - 0.46) / 0.1)) : stip;
          acties.push([kS, jS, posn[kS][jS], 1]);
          if (f > 0.72 && s.pen.raak) juichers.push([kS, jS]);
          if (f > 0.74 && s.mis === 'gered') juichers.push([kK, jK]);
          if (f > 0.74 && !s.pen.raak && s.mis !== 'gered') valt = [kS, jS];
          /* de bal: op de stip, dan het doel in, tegen de keeper of ernaast */
          var B0p = { x: 88.5, y: 50, h: 0 }, eind;
          if (s.pen.raak) eind = { x: 100.5, y: doelY, h: s.hoog ? 0.55 : 0.12 };
          else if (s.mis === 'gered') eind = { x: Kd.x - 0.6, y: Kd.y, h: s.hoog ? 0.4 : 0.1 };
          else if (s.mis === 'over') eind = { x: 103, y: doelY, h: 1.5 };
          else eind = { x: 102.5, y: doelY < 50 || s.hoek === 1 && s.nr % 2 ? 42.5 : 57.5, h: 0.15 };
          if (f < 0.56) balPos = { x: B0p.x, y: B0p.y, h: 0 };
          else if (f < 0.68){ var ub = (f - 0.56) / 0.12; balPos = lerp(B0p, eind, ub); balPos.h = eind.h * ub; }
          else if (s.mis === 'gered'){ var ur = Math.min(1, (f - 0.68) / 0.2); balPos = lerp(eind, { x: 93, y: 50 + (eind.y - 50) * 1.6 }, 1 - Math.pow(1 - ur, 2)); balPos.h = Math.sin(Math.PI * ur) * 0.2; }
          else balPos = { x: eind.x, y: eind.y, h: Math.max(0, eind.h * (1 - (f - 0.68) * 4)) };
        } else if (s.soort === 'pens' && f > 0.15){
          /* de winnaars rennen naar elkaar toe bij de stip */
          var kW = s.stand[0] > s.stand[1] ? 0 : 1, wie = rij[kW].concat([keeperVan(kW)]);
          wie.forEach(function(jq, n){ var hoekje = n / wie.length * Math.PI * 2; acties.push([kW, jq, { x: 80 + Math.cos(hoekje) * 6, y: 50 + Math.sin(hoekje) * 9 }, zacht(Math.min(1, (f - 0.15) / 0.35))]); juichers.push([kW, jq]); });
          balPos = { x: 88.5, y: 50, h: 0 };
        } else balPos = { x: 88.5, y: 50, h: 0 };
      }
      /* (v772) rakelings naast: de schutter en de twee dichtstbijzijnde ploeggenoten grijpen naar hun hoofd */
      var balers = [];
      if (MOf && !herhaal && s.soort === 'kans' && s.mom.mBijna && f > 0.76){ var bk0 = s.mom.k, bs0 = s.mom.sp, bmd = [];
        balers.push(bk0 + '_' + bs0);
        for (var bq = 0; bq < 11; bq++) if (bq !== bs0 && bq !== keeperVan(bk0)) bmd.push([Math.hypot((MOf.x[bk0 * 11 + bq] - MOf.x[bk0 * 11 + bs0]) * 1.05, (MOf.y[bk0 * 11 + bq] - MOf.y[bk0 * 11 + bs0]) * 0.68), bq]);
        bmd.sort(function(p1, p2){ return p1[0] - p2[0]; }); bmd.slice(0, 2).forEach(function(z){ if (z[0] < 25) balers.push(bk0 + '_' + z[1]); }); }
      /* een goal: de maker rent naar de hoekvlag, zijn ploeggenoten springen erachteraan */
      /* (v774) een goal uit de motor: de schutter juicht op zijn eigen manier (knieslide, vliegtuigje of vuist), vier ploeggenoten rennen
         naar hem toe en de aangever geeft hem een high five. De keeper ligt even op de grond en zit dan, de verdedigers bij het doel
         laten hun hoofd hangen. Alleen beeld: de motor rekent hier niets van */
      var juichStijl = '', vijfM = null, hangers = [];
      if (MOe && s.soort === 'kans' && s.mom.s === 'goal' && f > 0.74){ var gk = s.mom.k, gs = s.mom.sp, gq = posn[gk][gs], rG = gk ? -1 : 1, gm2 = [], gz = zaadje(s.mom.m, 91 + gk);
        juichers.push([gk, gs]); juichStijl = gz < 0.34 ? 'knie' : gz < 0.67 ? 'vlieg' : 'vuist';
        if (juichStijl === 'knie') acties.push([gk, gs, { x: gq.x - rG * 1.5 / 1.05, y: gq.y + (gq.y < 50 ? -1 : 1) * 3.5 / 0.68 }, zacht(fase(0.78, 0.9))]);
        for (var gj = 0; gj < 11; gj++){ if (gj === gs || pl[gk][gj].pos === 'KEE' || weg(gk, gj)) continue; var gd2 = Math.hypot((posn[gk][gj].x - gq.x) * 1.05, (posn[gk][gj].y - gq.y) * 0.68); if (gd2 < 35) gm2.push([gd2, gj]); }
        gm2.sort(function(p1, p2){ return p1[0] - p2[0]; });
        var gmee = gm2.slice(0, 4).map(function(z){ return z[1]; }), gas = s.mom.as;
        if (gas >= 0 && gas !== gs && gmee.indexOf(gas) < 0 && gm2.some(function(z){ return z[1] === gas; })){ if (gmee.length < 4) gmee.push(gas); else gmee[3] = gas; }
        gmee.forEach(function(gjj, n){ var qm2 = posn[gk][gjj], ga = Math.atan2((qm2.y - gq.y) * 0.68, (qm2.x - gq.x) * 1.05), gR = gjj === gas ? 2.2 : 3 + (n % 2) * 1.4;
          acties.push([gk, gjj, { x: gq.x + Math.cos(ga) * gR / 1.05, y: gq.y + Math.sin(ga) * gR / 0.68 }, zacht(fase(0.76, 0.95)) * 0.9]); juichers.push([gk, gjj]); });
        var kGK = 1 - gk, jGK = keeperVan(kGK), gX = gk ? 0 : 100;
        if (f > 0.78){ if (duik && duik[0] === kGK) duik = null; if (f < 0.93) valt = [kGK, jGK]; else balers.push(kGK + '_' + jGK);
          for (var gh = 0; gh < 11; gh++) if (gh !== jGK && !weg(kGK, gh) && Math.hypot((posn[kGK][gh].x - gX) * 1.05, (posn[kGK][gh].y - 50) * 0.68) < 20) hangers.push(kGK + '_' + gh); } }
      else if (s.soort === 'kans' && s.mom.s === 'goal' && f > 0.78){
        var kj = s.mom.k, rj = kj ? -1 : 1, pdj = s.mom.pad, Sj = { x: pdj[pdj.length - 2][0], y: pdj[pdj.length - 2][1] }, Hj = { x: (kj ? 0 : 100) - rj * 5, y: Sj.y < 50 ? 9 : 91 };
        var Mj = lerp(Sj, Hj, zacht(fase(0.78, 0.94)));
        acties.push([kj, sp, Mj, 1]); juichers.push([kj, sp]);
        var mee = []; for (var jj = 1; jj < 11; jj++) if (jj !== sp && pl[kj][jj].pos !== 'KEE' && !(rood[kj][jj] != null && t > rood[kj][jj])) mee.push(jj);
        mee.sort(function(p1, p2){ return Math.hypot(posn[kj][p1].x - Sj.x, posn[kj][p1].y - Sj.y) - Math.hypot(posn[kj][p2].x - Sj.x, posn[kj][p2].y - Sj.y); });
        mee.slice(0, 4).forEach(function(jj, n){ acties.push([kj, jj, { x: Mj.x - rj * (3 + (n % 2) * 3), y: Mj.y + (n - 1.5) * 4 }, zacht(fase(0.8, 0.97)) * 0.92]); juichers.push([kj, jj]); });
      }
      acties.forEach(function(x){ posn[x[0]][x[1]] = lerp(posn[x[0]][x[1]], x[2], x[3]); });
      /* de verdedigers: de dichtstbijzijnde zet druk op de bal, de tweede dekt af */
      if (!MOf && (bezit === 0 || bezit === 1) && !stuk && s.soort !== 'na' && s.soort !== 'kaart'){
        var kv = 1 - bezit, eigen = kv ? 1 : -1, dichtst = [];
        var balPos0 = balPos; balPos = fasen || s.soort === 'opbouw' ? bp : balPos;
        for (var j3 = 0; j3 < 11; j3++) if (pl[kv][j3].pos !== 'KEE' && !weg(kv, j3)) dichtst.push([j3, Math.hypot(posn[kv][j3].x - balPos.x, posn[kv][j3].y - balPos.y)]);
        dichtst.sort(function(p1, p2){ return p1[1] - p2[1]; });
        var tkV = tkOp(kv, t), opEigen = kv ? balPos.x > 50 : balPos.x < 50;
        var kracht = tkV.druk === 'hoog' ? 1 : tkV.druk === 'laag' ? (opEigen ? 0.8 : 0.15) : (opEigen ? 0.9 : 0.55);
        if (dichtst[0]) posn[kv][dichtst[0][0]] = lerp(posn[kv][dichtst[0][0]], { x: balPos.x + eigen * 2.5, y: balPos.y + 1.2 }, 0.8 * kracht);
        if (dichtst[1]) posn[kv][dichtst[1][0]] = lerp(posn[kv][dichtst[1][0]], tkV.druk === 'hoog' ? { x: balPos.x + eigen * 4, y: balPos.y + (balPos.y < 50 ? 5 : -5) } : { x: balPos.x + eigen * 9, y: balPos.y + (balPos.y < 50 ? 7 : -7) }, (tkV.druk === 'hoog' ? 0.7 : 0.45) * kracht);
        if (dichtst[2] && tkV.druk === 'hoog') posn[kv][dichtst[2][0]] = lerp(posn[kv][dichtst[2][0]], { x: balPos.x + eigen * 5, y: balPos.y + (balPos.y < 50 ? -6 : 6) }, 0.75);
        /* zichtbaar wie er druk zet: bij hoge druk altijd drie, met de linies aan ook bij de andere ploeg */
        if (tkV.druk === 'hoog' || st.linies) dichtst.slice(0, tkV.druk === 'hoog' ? 3 : 1).forEach(function(x){ drukkers.push(kv + '_' + x[0]); });
        /* de laatste linie blijft een lijn, en wie niet drukt dekt de man in zijn buurt */
        var isDruk = {}; dichtst.slice(0, 2).forEach(function(x){ isDruk[x[0]] = 1; });
        var vX = 0, vAant = 0;
        for (var jd = 0; jd < 11; jd++) if (pl[kv][jd].pos === 'VER' && !weg(kv, jd)){ vX += posn[kv][jd].x; vAant++; }
        if (vAant) vX /= vAant;
        for (var je = 0; je < 11; je++){
          if (pl[kv][je].pos === 'KEE' || weg(kv, je) || isDruk[je]) continue;
          var qe = posn[kv][je], isV = pl[kv][je].pos === 'VER';
          if (isV) qe.x += (vX - qe.x) * 0.5;
          var dm = 1e9, man = null;
          for (var jg = 0; jg < 11; jg++){ if (pl[bezit][jg].pos === 'KEE' || weg(bezit, jg)) continue; var qg = posn[bezit][jg], dg = Math.hypot(qg.x - qe.x, (qg.y - qe.y) * 0.65); if (dg < dm){ dm = dg; man = qg; } }
          if (man && dm < 12){ qe.y += (man.y - qe.y) * 0.35; if (!isV) qe.x += (man.x + eigen * 3 - qe.x) * 0.25; }
        }
        balPos = balPos0;
      }
      /* niemand op elkaar: wie te dicht bij een ander staat, schuift een stukje op (in meters gerekend) */
      var opVeld = []; for (var ko = 0; ko < 2; ko++) for (var io = 0; io < 11; io++) if (!weg(ko, io)) opVeld.push(posn[ko][io]);
      for (var it = 0; it < (MOe ? 0 : 3); it++) for (var q1 = 0; q1 < opVeld.length; q1++) for (var q2 = q1 + 1; q2 < opVeld.length; q2++){
        var PA = opVeld[q1], PB = opVeld[q2], dxo = (PB.x - PA.x) * 1.05, dyo = (PB.y - PA.y) * 0.68, ddo = Math.hypot(dxo, dyo);
        if (ddo < 4.3){ var dw2 = (4.3 - ddo) / 2, ux = ddo > 0.01 ? dxo / ddo : 1, uy = ddo > 0.01 ? dyo / ddo : 0; PA.x -= ux * dw2 / 1.05; PA.y -= uy * dw2 / 0.68; PB.x += ux * dw2 / 1.05; PB.y += uy * dw2 / 0.68; }
      }
      /* buitenspel: de verdediging stapt uit tot op de lijn en de schutter staat er echt voorbij, ook als de VAR terugkijkt */
      var bsM = (s.soort === 'kans' || s.soort === 'na') && s.mom && s.mom.extra === 'buitenspel' && s.mom.pad && s.mom.pad.length >= 3 ? s.mom : null;
      if (bsM && (s.soort === 'na' ? bsM.var === 'bs' && f < 0.92 : f < 0.8)){
        var kB = 1 - bsM.k, rB = bsM.k ? -1 : 1, xB = bsLijn(bsM), diepst = -1, dvB = -1e9;
        for (var ibs = 0; ibs < 11; ibs++){ if (pl[kB][ibs].pos === 'KEE' || weg(kB, ibs)) continue; var qB = posn[kB][ibs]; if (rB * (qB.x - xB) > -0.7) qB.x = xB - rB * 0.7; if (rB * qB.x > dvB){ dvB = rB * qB.x; diepst = ibs; } }
        if (diepst >= 0) posn[kB][diepst].x = xB - rB * 0.7;
        var qS = posn[bsM.k][bsM.sp]; if ((s.soort === 'na' || f >= 0.34) && qS && rB * (qS.x - xB) < 2.4) qS.x = xB + rB * 2.4;
      }
      if (vastP) posn[vastP[0]][vastP[1]] = lerp(posn[vastP[0]][vastP[1]], vastP[2], vastP[3]);
      /* de topsnelheid van een speler, in procenten van het veld per seconde (de wedstrijd is versneld) */
      var VMAX = MOe ? 95 : s.soort === 'kans' || s.soort === 'opbouw' || s.soort === 'pen' || s.soort === 'pens' ? 60 : 34;
      var sm = [[], []];
      for (var k = 0; k < 2; k++) for (var i2 = 0; i2 < 11; i2++){
        var p = posn[k][i2];
        var el = mannen[k][i2];
        p = glad('m' + k + '_' + i2, p, MOe ? 18 : aftrap ? 2.6 : s.soort === 'kans' && (i2 === sp || i2 === as) && k === s.mom.k ? 10 : acties.some(function(x){ return x[0] === k && x[1] === i2; }) || (vastP && vastP[0] === k && vastP[1] === i2) ? 8 : 4.5, VMAX);
        sm[k][i2] = p;
        /* wie rent, veert en helt een beetje in de looprichting */
        var vsl = k + '_' + i2, vo = st.vp[vsl], extra = '';
        if (!stil && vo && !st.snap && st.dtv > 0){
          var vxs = (op ? p.y - vo.y : p.x - vo.x) / st.dtv, vv = Math.hypot((p.x - vo.x) * 1.05, (p.y - vo.y) * 0.68) / st.dtv;
          vo.s += (Math.min(1, vv / 8) - vo.s) * 0.2; vo.l += (Math.max(-1, Math.min(1, vxs / 8)) - vo.l) * 0.2; vo.x = p.x; vo.y = p.y;
          extra = ' translateY(' + (-Math.abs(Math.sin(t * 12 + i2 * 1.3 + k * 2)) * 3 * vo.s).toFixed(1) + 'px) rotate(' + (vo.l * 7).toFixed(1) + 'deg)';
        } else st.vp[vsl] = { x: p.x, y: p.y, s: 0, l: 0 };
        st.mtr[vsl] = tr(p) + RECHT;
        zetS(el, 'transform', st.mtr[vsl] + extra + maatT + (gkKlein && gkKlein[0] === k && gkKlein[1] === i2 ? ' scale(' + gkKlein[2].toFixed(2) + ')' : ''));
        zetS(schad[k][i2], 'transform', tr(p) + maatT);
        /* met rood van het veld: na de kaart verdwijnt het gezichtje */
        var opaak = rood[k][i2] != null && t > rood[k][i2] ? '0' : wisselVaag && wisselVaag[0] === k && wisselVaag[1] === i2 ? '0.25' : '';
        vaag(el, opaak); vaag(schad[k][i2], opaak);
        /* na een wissel het gezicht van de nieuwe speler */
        if (window.AVATAR && (st.snap || s.soort === 'wissel' || VRIJ)){ var nmw = naamOp(k, i2, t); if (el.cbNaam !== nmw){ el.cbNaam = nmw; el.dataset.naam = nmw; el.innerHTML = st.gz(nmw, k, i2); st.wijzig = true; } }
      }
      /* de bal: bij een speler aan de voet, of onderweg van de ene speler naar de andere (snel weg, rustig aankomen) */
      var voet = function(k, i){ var q = sm[k][i], r2 = k ? -1 : 1; return { x: q.x + r2 * 1.3, y: q.y + 0.7 }; };
      var houder = null, ontvanger = null, lijn = null;
      if (fasen){
        var fz = fasen[fasen.length - 1];
        for (var z = 0; z < fasen.length; z++) if (f < fasen[z].b){ fz = fasen[z]; break; }
        var fzNr = z;
        var u = Math.max(0, Math.min(1, (f - fz.a) / (fz.b - fz.a)));
        if (fz.wie){ balPos = voet(fz.wie[0], fz.wie[1]); balPos.h = 0; houder = fz.wie; }
        else if (fz.rust){ balPos = { x: fz.rust.x, y: fz.rust.y, h: 0 }; }
        else if (fz.rol){ balPos = lerp(fz.rol[0], fz.rol[1], zacht(u)); balPos.h = 0; }
        else if (fz.kaats){ balPos = lerp(fz.kaats[0], fz.kaats[1], 1 - Math.pow(1 - u, 2)); balPos.h = Math.sin(Math.PI * u) * 0.3 * (1 - u); }
        else if (fz.schot){
          var Ls = Math.hypot(fz.naar.x - fz.van.x, fz.naar.y - fz.van.y);
          balPos = lerp(fz.van, fz.naar, 1 - Math.pow(1 - u, 1.6)); balPos.h = Math.sin(Math.PI * u) * Math.min(1, Ls / 55) * 0.55;
          if (fz.kop) balPos.h = 0.75 * (1 - u) + Math.sin(Math.PI * u) * 0.12;
          if (fz.lat) balPos.h = Math.max(balPos.h, 0.9 * u);
        } else {
          var Av = voet(fz.van[0], fz.van[1]), Bv = voet(fz.naar[0], fz.naar[1]), Lp = Math.hypot(Bv.x - Av.x, Bv.y - Av.y);
          balPos = lerp(Av, Bv, 1 - Math.pow(1 - u, 2.2));
          balPos.h = fz.lang ? Math.sin(Math.PI * u) * 0.9 : Lp > 22 ? Math.sin(Math.PI * u) * 0.25 : 0;
          if (!fz.kort){ ontvanger = fz.naar; lijn = [balPos, Bv, u]; }
        }
      }
      /* (v775) de bal bij een doelpunt, in getekende procenten en pixels: zc is de hoogte van het midden, bs de schaal */
      var gBal = null, doelBal = function(mq, T){
        var lk = mq.k ? -1 : 1, xL = mq.k ? 1.905 : 98.095, xB = mq.k ? 0.95 : 99.05, dh = st.doelH || 20, bsN = 0.72 * maat, r0 = 7 * bsN;
        var topC = Math.max(r0, dh - r0 - 1), zL = r0 + (topC - r0) * mq.mGz, yR = Math.max(45.4, Math.min(54.6, mq.mGy + (mq.mGy < 50 ? -0.35 : 0.35)));
        var v = Math.max(8, (mq.mLv || 20) * 0.6825), t1 = Math.max(0.03, Math.min(0.16, Math.abs(xB - xL) / v));
        if (T < mq.mLijn){
          var u = Math.max(0, Math.min(1, (T - mq.vT) / Math.max(0.05, mq.mLijn - mq.vT))), mb = MOf.bal, x = mvx(mb.x), y;
          if (mq.mKrap && mq.mP0){
            /* krappe hoek: een boog (Bezier) van het schot via een punt 7 m voor het doel naar de korte hoek; de bal blijft voor de lijn tot hij binnen is */
            var kP = mq.mP0, kCx = xL - lk * 7, kCy = mq.mGy + (kP.y - mq.mGy) * 0.3, kv = 1 - u;
            x = kv * kv * kP.x + 2 * kv * u * kCx + u * u * xL; y = kv * kv * kP.y + 2 * kv * u * kCy + u * u * mq.mGy;
          } else y = mb.y + (mq.mGy - mq.mLy) * u * u + (mq.mSoort === 'krul' ? (mq.pad[0][1] < 50 ? -1 : 1) * Math.sin(Math.PI * u) * 3.2 : 0);
          var dl = Math.abs(x - xL);
          var bs = maat * (1 - 0.28 * Math.max(0, Math.min(1, 1 - dl / 8))), rr = 7 * bs, srt = mq.kop ? 'kop' : mq.mKrap ? 'krul' : mq.mSoort;
          var z0 = srt === 'kop' ? 24 * maat : srt === 'volley' ? 18 * maat : srt === 'omhaal' ? 22 * maat : rr, A = (srt === 'stift' ? 48 : srt === 'afstand' ? 14 : srt === 'krul' ? 7 : srt === 'intik' ? 0 : srt === 'kop' ? 3 : 5) * maat;
          var zc = z0 * (1 - u) + zL * u + A * Math.sin(Math.PI * (srt === 'stift' ? Math.pow(u, 1.6) : u));   /* een stift piekt laat: vlak voor het doel nog hoog boven de keeper */
          /* nooit over de lat het doel in: vlak voor de lijn duikt hij eronder */
          zc = Math.max(rr, Math.min(zc, topC + dl * 6 * maat));
          return { x: x, y: y, zc: zc, bs: bs, net: false, hit: false, zL: zL };
        }
        var d0 = T - mq.mLijn, xx, hb = 0, h0 = Math.max(0, zL - r0), yy;
        if (stil){ var us2 = zacht(Math.min(1, d0 / 0.3)); return { x: xL + (xB - xL) * us2, y: mq.mGy + (yR - mq.mGy) * us2, zc: r0 + h0 * (1 - us2), bs: bsN, net: true, hit: d0 >= t1, dt: d0 - t1, zL: zL }; }
        if (d0 < t1){ xx = xL + (xB - xL) * d0 / t1; hb = h0; yy = mq.mGy; }
        else {
          var d = d0 - t1, g = 320 * maat;
          /* het net geeft mee en duwt de bal terug; ondertussen valt hij en stuitert hij twee keer na */
          xx = d < 0.18 ? xB + lk * 0.55 * Math.sin(Math.PI * d / 0.18) : xB - lk * 0.12 * zacht(Math.min(1, (d - 0.18) / 0.3));
          var tf = Math.sqrt(2 * h0 / g);
          if (d < tf) hb = h0 - 0.5 * g * d * d;
          else { var tt = d - tf, vb = 0.6 * g * tf; for (var nb = 0; nb < 2; nb++){ var tb = 2 * vb / g; if (tt < tb){ hb = vb * tt - 0.5 * g * tt * tt; break; } tt -= tb; vb *= 0.6; } }
          yy = mq.mGy + (yR - mq.mGy) * zacht(Math.min(1, d / 0.9));
        }
        return { x: xx, y: yy, zc: r0 + Math.max(0, hb), bs: bsN, net: true, hit: d0 >= t1, dt: d0 - t1, zL: zL };
      };
      if (MObal && MOf){
        /* de bal van de motor; bij een nieuwe bal (doelschop, aftrap) of na een sprong in de tijd niet glijden */
        balPos = { x: MOf.bal.x, y: MOf.bal.y, h: MOf.bal.h }; houder = MOf.houder >= 0 ? [MOf.houder >= 11 ? 1 : 0, MOf.houder % 11] : null; ontvanger = null; lijn = null;
        /* de motor legt de bal na een redding of een bal over de lijn in een keer op de nieuwe plek; in beeld vliegt of rolt hij erheen */
        var sj = null, vlieg = false; if (MO.sprong) for (var isj = 0; isj < MO.sprong.length; isj++){ var qs = MO.sprong[isj]; if (st.moT >= qs.t0 && st.moT < qs.t1){ sj = qs; break; } if (qs.t0 > st.moT) break; }
        if (sj && Math.abs(MOf.tel - (st.moTel == null ? MOf.tel : st.moTel)) <= 8){ var us = Math.min(1, Math.max(0, (st.moT - sj.t0) / (sj.t1 - sj.t0))), ue = us * us * (3 - 2 * us), dl = st.moT >= sj.tj ? MOf.bal : sj.naar;
          balPos = { x: sj.van.x + (dl.x - sj.van.x) * ue, y: sj.van.y + (dl.y - sj.van.y) * ue, h: sj.van.h * (1 - ue) + Math.sin(Math.PI * us) * 0.3 }; vlieg = true; }
        if ((MOf.nieuw && !vlieg) || st.moTel == null || Math.abs(MOf.tel - st.moTel) > 8) delete st.vis.bal;
        st.moTel = MOf.tel;
        var mq = (s.soort === 'kans' || herhaal) && s.mom ? s.mom : null;
        if (panna && !herhaal){ var up = (st.moT - panna.t) / 0.4; if (up > 0 && up < 1){ var wp = Math.sin(Math.PI * up) * 0.85; balPos = { x: balPos.x + (MOf.x[panna.z] - balPos.x) * wp, y: balPos.y + (MOf.y[panna.z] - balPos.y) * wp, h: 0 }; } }
        balPos.x = mvx(balPos.x);
        /* (v775) een doelpunt: de bal houdt zijn vaart, komt laag, halfhoog of in de kruising binnen, raakt het net, valt, stuitert na en rolt uit.
           Ligt hij later nog in het doel (tot de motor hem op de stip legt), dan op dezelfde plek in het net */
        if (mq && mq.s === 'goal' && mq.mLijn != null && st.moT > mq.vT) gBal = doelBal(mq, st.moT);
        else if (MOf.houder < 0 && (balPos.h || 0) < 0.6 && ((balPos.x < 1.905 && balPos.x > 0) || (balPos.x > 98.095 && balPos.x < 100)) && Math.abs(balPos.y - 50) < 5.38){ var gLg = null;
          for (var gsi = 0; gsi < segs.length; gsi++){ var gsm = segs[gsi].mom; if (segs[gsi].soort === 'kans' && gsm && gsm.s === 'goal' && gsm.mLijn != null && gsm.mLijn <= st.moT && (gsm.k ? balPos.x < 50 : balPos.x > 50) && (!gLg || gsm.mLijn > gLg.mLijn)) gLg = gsm; }
          /* alleen na een echt doelpunt: geen schot meer tussen die goal en nu (een schot over de lat landt achter het doel en blijft daar liggen) */
          if (gLg && st.moT - gLg.mLijn < 60) for (var gse = 0; gse < MO.ev.length; gse++){ var gev = MO.ev[gse]; if (gev.t > st.moT) break; if (gev.s === 'schot' && gev.t > gLg.mLijn + 0.5){ gLg = null; break; } }
          if (gLg && st.moT - gLg.mLijn < 60) gBal = doelBal(gLg, st.moT); }
        if (gBal) balPos = { x: gBal.x, y: gBal.y, h: 0 };
      }
      for (var k4 = 0; k4 < 2; k4++) for (var i4 = 0; i4 < 11; i4++){
        var heeft = fasen || (MObal && MOf) ? !!(houder && houder[0] === k4 && houder[1] === i4) : (k4 === bezit) && (((s.soort === 'rust0' || s.soort === 'opbouw') && i4 === bk) || (s.soort === 'kans' && ((f < 0.3 && i4 === as) || (f >= 0.3 && f < 0.6 && i4 === sp))));
        var mE = mannen[k4][i4]; zetK(mE, 'bal', heeft);
        zetK(mE, 'krijgt', !!(ontvanger && ontvanger[0] === k4 && ontvanger[1] === i4));
        var isDuik = !!(duik && duik[0] === k4 && duik[1] === i4);
        zetK(mE, 'duikt', isDuik); zetK(mE, 'dl', isDuik && duik[2]);
        zetK(mE, 'glijdt', !!(glij && glij[0] === k4 && glij[1] === i4));
        zetK(mE, 'valt', !!(valt && valt[0] === k4 && valt[1] === i4));
        zetK(mE, 'juicht', juichers.some(function(x){ return x[0] === k4 && x[1] === i4; }));
        zetK(mE, 'drukt', drukkers.indexOf(k4 + '_' + i4) >= 0);
        zetK(mE, 'kopt', !!(kopper && kopper[0] === k4 && kopper[1] === i4));
        var schutS = MObal && MOf && s.soort === 'kans' && s.mom && s.mom.k === k4 && s.mom.sp === i4 && f > 0.56 && f < 0.68 ? s.mom.mSoort : '';
        zetK(mE, 'springt', schutS === 'volley' || !!(springer && springer[0] === k4 && springer[1] === i4));
        zetK(mE, 'omhaal', schutS === 'omhaal');
        zetK(mE, 'gooit', !!(gooier && gooier[0] === k4 && gooier[1] === i4));
        zetK(mE, 'mis', !!(misMan && misMan[0] === k4 && misMan[1] === i4));
        zetK(mE, 'baalt', balers.indexOf(k4 + '_' + i4) >= 0);
        zetK(mE, 'schaar', !!(schaarMan && schaarMan[0] === k4 && schaarMan[1] === i4));
        var isJS = !!juichStijl && f > 0.76 && s.mom.k === k4 && s.mom.sp === i4;
        zetK(mE, 'knie', isJS && juichStijl === 'knie'); zetK(mE, 'vlieg', isJS && juichStijl === 'vlieg'); zetK(mE, 'vuist', isJS && juichStijl === 'vuist');
        zetK(mE, 'hangt', hangers.indexOf(k4 + '_' + i4) >= 0);
      }
      /* de passlijn: een stippellijn over het gras van de bal naar wie hem krijgt */
      var pll = $('cbPassL');
      if (pll){
        if (lijn && !herhaal){ var v1 = op ? [lijn[0].y, 100 - lijn[0].x] : [lijn[0].x, lijn[0].y], v2 = op ? [lijn[1].y, 100 - lijn[1].x] : [lijn[1].x, lijn[1].y];
          zetA(pll, 'x1', v1[0].toFixed(2)); zetA(pll, 'y1', v1[1].toFixed(2)); zetA(pll, 'x2', v2[0].toFixed(2)); zetA(pll, 'y2', v2[1].toFixed(2)); zetS(pll, 'opacity', (0.85 * (1 - lijn[2] * 0.7)).toFixed(2)); }
        else zetS(pll, 'opacity', '0');
      }
      /* buitenspel: een gele lijn bij de laatste verdediger en de vlag van de grensrechter */
      var bsl = $('cbBuitenL'), vlag = $('cbVlag');
      if (bsl && vlag){
        /* met de VAR gaat de vlag niet omhoog: de lijn komt pas in beeld als de VAR de beelden bekijkt */
        if ((s.soort === 'kans' && s.mom.extra === 'buitenspel' && !s.mom.var && f >= 0.5) || (s.soort === 'na' && s.mom.var === 'bs' && f >= 0.2)){
          st.bsx = bsLijn(s.mom);
          var lx2 = st.bsx;
          if (op){ zetA(bsl, 'x1', '0'); zetA(bsl, 'x2', '100'); zetA(bsl, 'y1', (100 - lx2).toFixed(2)); zetA(bsl, 'y2', (100 - lx2).toFixed(2)); }
          else { zetA(bsl, 'y1', '0'); zetA(bsl, 'y2', '100'); zetA(bsl, 'x1', lx2.toFixed(2)); zetA(bsl, 'x2', lx2.toFixed(2)); }
          zetS(bsl, 'opacity', '0.95'); zetH(vlag, f < 0.76 || !!s.mom.var); zetS(vlag, 'transform', tr({ x: lx2, y: 1 }) + RECHT);
        } else if (bsMo != null && !herhaal){ var lx3 = Math.max(0, Math.min(100, bsMo));
          if (op){ zetA(bsl, 'x1', '0'); zetA(bsl, 'x2', '100'); zetA(bsl, 'y1', (100 - lx3).toFixed(2)); zetA(bsl, 'y2', (100 - lx3).toFixed(2)); }
          else { zetA(bsl, 'y1', '0'); zetA(bsl, 'y2', '100'); zetA(bsl, 'x1', lx3.toFixed(2)); zetA(bsl, 'x2', lx3.toFixed(2)); }
          zetS(bsl, 'opacity', '0.95'); zetH(vlag, false); zetS(vlag, 'transform', tr({ x: lx3, y: 1 }) + RECHT);
        } else { zetS(bsl, 'opacity', '0'); zetH(vlag, true); }
      }
      /* strafschoppen: per ploeg een rij bolletjes, raak of mis */
      var pb = $('cbPensBord');
      if (pb){
        var inPens = sim.pens && (s.soort === 'pen' || s.soort === 'pens');
        var pbs = '';
        if (inPens){
          var tot = s.soort === 'pens' ? 1e9 : s.nr + (f >= 0.68 ? 1 : 0), rijen2 = [[], []];
          sim.pens.reeks.forEach(function(p, n){ if (n < tot) rijen2[p.k].push(p.raak ? 'raak' : 'mis'); });
          var lang = Math.max(5, rijen2[0].length, rijen2[1].length);
          pbs = [0, 1].map(function(k){
            var bol = ''; for (var b = 0; b < lang; b++) bol += '<i class="' + (rijen2[k][b] || 'nog') + (s.soort === 'pen' && s.pen.k === k && b === rijen2[k].length && f < 0.68 ? ' nu' : '') + '"></i>';
            return '<span class="cb-pb-rij"><span class="cb-pb-club" style="--ring:' + ring[k] + '">' + esc(ploeg[k].naam) + '</span><span class="cb-pb-bol">' + bol + '</span><b>' + rijen2[k].filter(function(x){ return x === 'raak'; }).length + '</b></span>';
          }).join('');
        }
        if (st.pbs !== pbs){ st.wijzig = true; st.pbs = pbs; pb.hidden = !inPens; pb.innerHTML = pbs; }
      }
      var wb = $('cbWbord');
      if (wb){
        var wbs = wbord ? wbord.k + '|' + wbord.in + '|' + wbord.uit : '';
        if (st.wbs !== wbs){ st.wijzig = true; st.wbs = wbs; wb.hidden = !wbord; if (wbord) wb.innerHTML = '<span class="cb-wb-club" style="--ring:' + ring[wbord.k] + '">' + esc(ploeg[wbord.k].naam) + '</span><span class="cb-wb-in"><b>In</b>' + esc(wbord.in) + '</span><span class="cb-wb-uit"><b>Uit</b>' + esc(wbord.uit) + '</span>'; }
      }
      /* de linies: per ploeg een lijn door elke rij spelers */
      var linG = $('cbLinG');
      if (linG){
        var linH = '';
        if (st.linies) [0, 1].forEach(function(k){
          var rijen = {};
          for (var il = 0; il < 11; il++){ if (pl[k][il].pos === 'KEE' || (rood[k][il] != null && t > rood[k][il])) continue; var sl2 = pl[k][il].pos + Math.round(pl[k][il].x / 12); (rijen[sl2] = rijen[sl2] || []).push(sm[k][il]); }
          Object.keys(rijen).forEach(function(r2){ var ps = rijen[r2]; if (ps.length < 2) return; ps.sort(function(p1, p2){ return p1.y - p2.y; }); linH += '<polyline points="' + ps.map(function(q){ return op ? q.y.toFixed(1) + ',' + (100 - q.x).toFixed(1) : q.x.toFixed(1) + ',' + q.y.toFixed(1); }).join(' ') + '" stroke="' + ring[k] + '" vector-effect="non-scaling-stroke"/>'; });
        });
        if (st.linH !== linH){ st.wijzig = true; st.linH = linH; linG.innerHTML = linH; }
      }
      if (MObal && MOf && !gBal){ var hT = balPos.h || 0; if (st.balH != null && !st.snap && st.vis.bal && hT < st.balH - 0.02) balPos.h = st.balH + (hT - st.balH) * (1 - Math.exp(-st.dtv * 16)); st.balH = balPos.h || 0; } else st.balH = null;
      balPos = glad('bal', balPos, MObal && MOf ? 55 : fasen ? (s.soort === 'kans' && f >= 0.6 ? 60 : 24) : s.soort === 'kans' ? (f < 0.18 ? 7 : 40) : s.soort === 'pen' ? 30 : 6);
      if (gBal){ balPos = { x: gBal.x, y: gBal.y, h: 0 }; st.vis.bal = { x: gBal.x, y: gBal.y, vx: 0, vy: 0 }; st.balH = 0; }
      st.balVorig = { x: balPos.x, y: balPos.y };
      /* de scheidsrechter loopt mee, schuin achter het spel en nooit in de baan van de bal */
      if (scheids){
        var zonderS = s.soort === 'intro' || s.soort === 'opst' || (s.soort === 'begin' && !s.aanv) || s.soort === 'rust' || s.soort === 'eind' || s.soort === 'pens';
        var rS = bezit === 1 ? 1 : -1, dS = s.soort === 'rust0' && s.fout && f > 0.3 || s.soort === 'kaart' ? 4 : 9;
        /* bij een kans blijft hij buiten het strafschopgebied */ var randS = s.soort === 'kans' || s.soort === 'pen' || s.soort === 'na' ? 21 : 10;
        var doelS = { x: Math.max(randS, Math.min(100 - randS, balPos.x + rS * dS * 0.8)), y: Math.max(10, Math.min(90, balPos.y + (balPos.y < 50 ? dS : -dS))) }, kP = kaartToon && sm[kaartToon[0]] && sm[kaartToon[0]][kaartToon[1]];
        if (kP) doelS = { x: kP.x + (kP.x < 50 ? 3.4 : -3.4), y: Math.max(8, Math.min(92, kP.y + (kP.y < 50 ? 1.5 : -1.5))) };
        else if (foutMo && !herhaal) doelS = { x: Math.max(3, Math.min(97, foutMo.p.x - foutMo.r * 3 / 1.05)), y: Math.max(8, Math.min(92, foutMo.p.y + (foutMo.p.y < 50 ? 3 : -3) / 0.68)) };
        var naarS = !!kaartToon || (!!foutMo && !herhaal);
        var pS = glad('scheids', doelS, naarS ? 9 : 2.6, MO ? (naarS ? 26 : 10) : 30);
        var kS = kaartToon && kaartToon[3] > 0.45 ? kaartToon[2] : '';
        if (kS !== (st.kaartS || '')){ st.kaartS = kS; scheids.classList.toggle('toont', !!kS); scheids.classList.toggle('rood', kS === 'rood'); }
        zetS(scheids, 'transform', tr(pS) + RECHT + maatT); vaag(scheids, zonderS ? '0' : '');
        var fluitS = s.soort === 'rust0' && s.fout && f > 0.3 && f < 0.7 || s.soort === 'kaart' && f > 0.25 && f < 0.75 || !!s.aanv && f >= 0.62 && f < 0.9 || !!kaartToon && kaartToon[3] < 0.45 || !!foutMo && !herhaal && foutMo.d < 0.55;
        if (fluitS !== !!st.fluitS){ st.fluitS = fluitS; scheids.classList.toggle('fluit', fluitS); }
        /* (v774) na de fluit wijst hij met een pijl de kant op van de ploeg die de vrije trap krijgt */
        var wijsS = !!foutMo && !herhaal && !kS && foutMo.d > 0.3 && foutMo.d < 2.3 ? (op ? (foutMo.r > 0 ? -90 : 90) : (foutMo.r > 0 ? 0 : 180)) : null;
        if (wijsS !== (st.wijsS == null ? null : st.wijsS)){ st.wijsS = wijsS; scheids.classList.toggle('wijst', wijsS != null); if (wijsS != null) scheids.style.setProperty('--wr', wijsS + 'deg'); }
      }
      /* (v774) de high five: een ster tussen de schutter en de aangever als ze dicht bij elkaar staan */
      if (juichStijl && s.mom.as >= 0 && s.mom.as !== s.mom.sp && f > 0.8){ var vA = sm[s.mom.k][s.mom.as], vS = sm[s.mom.k][s.mom.sp];
        if (vA && vS && Math.hypot((vA.x - vS.x) * 1.05, (vA.y - vS.y) * 0.68) < 6) vijfM = { x: (vA.x + vS.x) / 2, y: (vA.y + vS.y) / 2 }; }
      var vijfEl = $('cbVijf');
      if (!vijfEl && vijfM && $('cbMannen')){ vijfEl = document.createElement('i'); vijfEl.className = 'cb-vijf'; vijfEl.id = 'cbVijf'; vijfEl.setAttribute('aria-hidden', 'true'); $('cbMannen').appendChild(vijfEl); }
      if (vijfEl){ zetK(vijfEl, 'aan', !!vijfM); if (vijfM) zetS(vijfEl, 'transform', tr(vijfM) + RECHT + maatT); }
      /* de bal: hoog in de lucht groter, met een schaduw op het gras en een spoortje erachter */
      var hoog = gBal ? Math.max(0, (gBal.zc - 7 * gBal.bs) / 34) : balPos.h || 0;
      /* de bal rolt: hij draait met de afstand die hij aflegt */
      var bv0 = st.balVorig2 || balPos; st.balRot = st.snap ? 0 : ((st.balRot || 0) + Math.hypot((balPos.x - bv0.x) * 1.05, (balPos.y - bv0.y) * 0.68) * 38) % 360; st.balVorig2 = { x: balPos.x, y: balPos.y };
      /* (v775) bij een doelpunt: hoe hoger de bal, hoe groter, en de schaduw blijft op het gras achter (schuin onder de bal) */
      var gHz = gBal ? Math.max(0, gBal.zc - 7 * gBal.bs) : 0, balS = gBal ? gBal.bs * (1 + Math.min(0.45, gHz / (40 * maat))) : (1 + hoog * 0.18) * maat;
      /* in het doel: de bal ligt in het net (iets voor de achterkant, laag, kleiner, met de mazen eroverheen) en niet erbovenop */
      var inNet = gBal ? !!gBal.net : (s.soort === 'kans' && s.mom && s.mom.s === 'goal' || s.soort === 'pen' && s.pen && s.pen.raak) && (balPos.x > 98.3 || balPos.x < 1.7) && Math.abs(balPos.y - 50) < 5.6;
      /* het net vangt de bal op: in een paar beelden kleiner en naar de grond, niet in een keer (bij een doelpunt doet doelBal dat) */ var netT = inNet && !gBal ? 1 : 0; st.netU = st.snap || st.netU == null ? netT : st.netU + (netT - st.netU) * (1 - Math.exp(-(st.dtv || 0.016) * (inNet ? 13 : 40))); var nU = st.netU < 0.01 ? 0 : st.netU > 0.99 ? 1 : st.netU; var netP = { x: balPos.x > 50 ? Math.min(balPos.x, 99.1) : Math.max(balPos.x, 0.9), y: Math.max(46, Math.min(54, balPos.y)) }, balP = nU ? { x: balPos.x + (netP.x - balPos.x) * nU, y: balPos.y + (netP.y - balPos.y) * nU } : balPos;
      balS *= 1 - 0.2 * nU; if (gBal) balP = { x: gBal.x, y: gBal.y };
      if (inNet !== !!st.inNet){ st.inNet = inNet; bal.classList.toggle('innet', inNet); }
      /* de bal staat rechtop: til hem zijn eigen straal op, anders zakt de onderste helft door het gras */
      zetS(bal, 'transform', tr(balP) + ' translateZ(' + (gBal ? gBal.zc - 6 : (1 - nU) * (hoog * 34 + Math.max(0, 10 * balS - 6))).toFixed(1) + 'px)' + BALRECHT + ' scale(' + balS.toFixed(2) + ') rotate(' + (nU >= 1 || (gBal && gBal.net && gBal.hit && gBal.zc - 7 * gBal.bs < 0.3) ? 0 : st.balRot).toFixed(0) + 'deg)');
      /* een ring op de plek van het schot */
      var pof = $('cbPof'), schiet = (s.soort === 'kans' && f >= 0.62 && f < 0.7 && !pluk) || (s.soort === 'pen' && f >= 0.56 && f < 0.64), pofSl = segNr + (herhaal ? 'h' : '');
      if (pof && schiet && !stil && st.pofSeg !== pofSl){ st.pofSeg = pofSl; pof.style.transform = tr(balPos); pof.classList.remove('ga'); void pof.offsetWidth; pof.classList.add('ga'); }
      /* in de herhaling: een gele lijn langs de baan van het schot */
      var sl3 = $('cbSchotL'), fsch = herhaal && fasen ? fasen.filter(function(x){ return x.schot; })[0] : null;
      var mL = herhaal && MO && MOf && s.mom && s.mom.mL && st.moT != null && st.moT >= s.mom.mL.a ? s.mom.mL : null;
      if (sl3){
        if (mL){ var l0 = mL.p0 || (mL.p0 = { x: mvx(MO.op(mL.a).bal.x), y: MO.op(mL.a).bal.y }), l1r = MO.op(Math.min(st.moT, mL.b)).bal, l1 = gBal ? (gBal.net ? { x: s.mom.k ? 1.905 : 98.095, y: s.mom.mGy } : balP) : { x: mvx(l1r.x), y: l1r.y };
          var u1 = op ? [l0.y, 100 - l0.x] : [l0.x, l0.y], u2 = op ? [l1.y, 100 - l1.x] : [l1.x, l1.y];
          zetA(sl3, 'x1', u1[0].toFixed(2)); zetA(sl3, 'y1', u1[1].toFixed(2)); zetA(sl3, 'x2', u2[0].toFixed(2)); zetA(sl3, 'y2', u2[1].toFixed(2)); zetS(sl3, 'opacity', '0.9');
        } else if (fsch && f >= fsch.a){
          var e3 = f < fsch.b ? balPos : fsch.naar, w1 = op ? [fsch.van.y, 100 - fsch.van.x] : [fsch.van.x, fsch.van.y], w2 = op ? [e3.y, 100 - e3.x] : [e3.x, e3.y];
          zetA(sl3, 'x1', w1[0].toFixed(2)); zetA(sl3, 'y1', w1[1].toFixed(2)); zetA(sl3, 'x2', w2[0].toFixed(2)); zetA(sl3, 'y2', w2[1].toFixed(2)); zetS(sl3, 'opacity', '0.9');
        } else zetS(sl3, 'opacity', '0');
      }
      zetS(schaduw, 'transform', tr(balP) + (gBal ? ' translate(' + (gHz * 0.35).toFixed(1) + 'px,' + (gHz * 0.8).toFixed(1) + 'px) scale(' + (Math.max(0.45, 1 - gHz / 45) * gBal.bs).toFixed(2) + ')' : ' scale(' + (Math.max(0.35, 1 - hoog * 0.35) * maat).toFixed(2) + ')')); zetS(schaduw, 'opacity', (gBal ? Math.max(0.2, 0.55 - gHz / 70) : Math.max(0.15, 0.55 - hoog * 0.3)).toFixed(2));
      st.spoor = gBal && gBal.net ? [] : (s.soort === 'kans' && f < 0.8) || hoog > 0.15 ? [{ p: balPos, h: hoog }].concat((st.spoor || []).slice(0, 7)) : [];
      sporen.forEach(function(el, n){ var q = st.spoor[2 * n + 2]; zetS(el, 'opacity', q ? (0.45 - n * 0.1).toFixed(2) : '0'); if (q) zetS(el, 'transform', tr(q.p) + ' translateZ(' + (q.h * 34).toFixed(1) + 'px)' + BALRECHT); });
      /* een naamkaartje boven de schutter, vlak voor het schot */
      var nk = $('cbNaamkaart');
      var toon = null;
      /* (v775) bij een doelpunt (live, samenvatting en herhaling) gaat het kaartje weg zodra het schot vertrekt: het mag het doel niet bedekken */
      var nkWeg = s.soort === 'kans' && s.mom && s.mom.s === 'goal' && (f >= 0.6 || (MOe && s.mom.vT != null && st.moT > s.mom.vT + 0.15));
      if (s.soort === 'kans' && !s.mom.sh) toon = f < 0.75 && !nkWeg ? ontvanger || houder : null;
      else if (s.soort === 'kans' && f > 0.25 && f < 0.78 && !nkWeg) toon = [s.mom.k, s.mom.sp];
      else if (s.soort === 'opbouw' || (s.soort === 'rust0' && s.verlies) || s.soort === 'na') toon = ontvanger || houder;
      else if (s.soort === 'kaart' && f >= 0.3) toon = [s.mom.k, s.mom.sp];
      else if (st.samen && s.samNoot && s.samNoot.sp != null) toon = [s.samNoot.k, s.samNoot.sp];
      if (toon && !(rood[toon[0]][toon[1]] != null && t > rood[toon[0]][toon[1]])){ zetH(nk, false); zetT(nk, naamOp(toon[0], toon[1], t)); zetK(nk, 'krijgt', toon === ontvanger); zetS(nk, 'transform', st.mtr[toon[0] + '_' + toon[1]] + ' translate(-50%, ' + (-34 * maat).toFixed(0) + 'px)'); }
      else zetH(nk, true);
      zetH($('cbHerhaal'), !herhaal);
      /* de herhaling: zwarte balken boven en onder, en een veeg in de clubkleur bij het begin en het einde */
      var lens2 = $('cbLens');
      if (lens2 && lens2.classList.contains('replay') !== herhaal){
        lens2.classList.toggle('replay', herhaal);
        var wp = $('cbWipe'); if (wp && !stil && !st.snap){ wp.style.setProperty('--wk', ring[s.mom ? s.mom.k : 0]); wp.classList.remove('ga'); void wp.offsetWidth; wp.classList.add('ga'); }
      }
      /* het net bolt op bij een goal */
      var gTr = s.soort === 'kans' && s.mom && s.mom.s === 'goal' && MOe && s.mom.mLijn != null ? s.mom : null;
      var bolt = (s.soort === 'kans' && s.mom.s === 'goal' && (gTr ? !!(gBal && gBal.hit) : f >= 0.745)) || (s.soort === 'pen' && s.pen.raak && f >= 0.68 && f < 0.95);
      /* het echte doel in 3D deukt naar achteren uit en het net licht even op; er ligt geen plat net meer op het gras */
      var bolKant = bolt ? ((s.soort === 'pen' ? true : !s.mom.k) ? (op ? 'b' : 'r') : (op ? 'o' : 'l')) : '';
      if (st.bolKant !== bolKant || bolKant){ var doelen = document.querySelectorAll('#cbWedVeld .cb-doel3d'); for (var idl = 0; idl < doelen.length; idl++){ var aanB = !!bolKant && doelen[idl].classList.contains(bolKant);
          if (aanB && !doelen[idl].classList.contains('bol')){ var ach = doelen[idl].querySelector('.achter'); if (ach && !ach.querySelector('.bult')){ var bu = document.createElement('b'); bu.className = 'bult'; ach.appendChild(bu); }
            doelen[idl].style.setProperty('--nb', (gTr ? (gTr.mGy - 44.6) / 10.8 * 100 : 50).toFixed(1) + '%'); doelen[idl].style.setProperty('--nz', (gTr && gBal ? Math.max(18, Math.min(82, gBal.zL / (st.doelH || 20) * 100)) : 35).toFixed(1) + '%'); }
          if (aanB !== doelen[idl].classList.contains('bol')) doelen[idl].classList.toggle('bol', aanB);
          /* (v775) de deuk loopt op de tijd van de wedstrijd (pauzeren en zoeken kloppen): naar buiten, twee keer natrillen, dan weg.
             Hij blijft op het achternet (hooguit 0,16 van de doelhoogte uit het vlak); bij verminderde beweging staat hij even stil en verdwijnt */
          var buE = doelen[idl].querySelector('.bult');
          if (buE){ var bdT = aanB ? (gTr && gBal ? gBal.dt : (f - 0.68) * (s.duur || 4)) : -1;
            if (bdT == null || bdT < 0 || bdT > 1.2){ if (buE.style.opacity !== '0') buE.style.opacity = '0'; }
            else { var bdU = doelen[idl].classList.contains('r') || doelen[idl].classList.contains('o') ? -1 : 1, bdZ = stil ? 0.1 : 0.16 * Math.exp(-3 * bdT) * Math.cos(bdT * 12) * Math.min(1, bdT / 0.05);
              buE.style.opacity = (Math.min(1, bdT / 0.04) * (bdT < 0.5 ? 1 : Math.max(0, 1 - (bdT - 0.5) / 0.6))).toFixed(2);
              buE.style.transform = 'translateZ(' + (bdU * Math.max(-0.03, bdZ) * (st.doelH || 20)).toFixed(1) + 'px) scale(' + (0.7 + 0.3 * Math.min(1, bdT / 0.08)).toFixed(2) + ')'; } } }
        st.bolKant = bolKant; }
      /* de camera: bij een kans iets dichterbij, bij de herhaling van een goal nog dichterbij */
      if (!stil && !st.stilDom){
        var cam = st.cam || (st.cam = { z: 1, x: 0, y: 0 }), stad = $('cbStadion'), lens = $('cbLens');
        /* in het gewone spel kijkt de camera iets dichterbij mee, bij een kans schuift hij in en bij de herhaling zit hij er bovenop */
        var zSpel = s.soort === 'rust0' ? (s.fout || s.actie ? 1.2 : 1.1) : s.soort === 'opbouw' ? 1.16 : s.soort === 'aftrap' ? 1.05 : 0;
        var zDoel = herhaal ? 1.6 + 0.4 * zacht(fase(0.5, 0.66)) : s.soort === 'kans' ? 1.16 + 0.28 * zacht(fase(0.3, 0.6)) : s.soort === 'kaart' ? 1.1 + 0.16 * zacht(Math.min(fase(0.05, 0.3), 1 - fase(0.8, 1))) : s.soort === 'na' ? 1.34 - 0.24 * zacht(fase(0.4, 1)) : zSpel || 1;
        /* op een staand scherm zijn de gezichtjes al groot: daar zoomt de camera maar half zo ver in */
        if (op) zDoel = herhaal ? 1.85 - (s.mom && s.mom.s === 'goal' ? 0.3 * zacht(fase(0.55, 0.66)) : 0) : 1 + (zDoel - 1) * 0.5;
        /* (v775) op een staand scherm (live en samenvatting) zoomt de camera bij een doelpunt iets in, zodat hij het doel onder de scorebalk vandaan kan halen */
        if (op && !herhaal && s.soort === 'kans' && s.mom && s.mom.s === 'goal' && s.mom.mLijn != null) zDoel = Math.max(zDoel, 1 + 0.25 * zacht(fase(0.5, 0.64)));
        if (stad && lens){
          var lr = lens.getBoundingClientRect(), brr = bal.getBoundingClientRect();
          var qx = cam.x + (brr.left + brr.width / 2 - lr.left - stad.offsetLeft - cam.x) / cam.z, qy = cam.y + (brr.top + brr.height / 2 - lr.top - stad.offsetTop - cam.y) / cam.z;
          var hSch = herhaal && s.mom && s.mom.sp >= 0 && mannen[s.mom.k] ? mannen[s.mom.k][s.mom.sp] : null, hW = hSch ? 0.3 * (1 - zacht(fase(s.mom.s === 'goal' ? 0.56 : 0.66, s.mom.s === 'goal' ? 0.62 : 0.8))) : 0;
          if (hW > 0){ var srr = hSch.getBoundingClientRect(); if (srr.width){ qx += (cam.x + (srr.left + srr.width / 2 - lr.left - stad.offsetLeft - cam.x) / cam.z - qx) * hW; qy += (cam.y + (srr.top + srr.height / 2 - lr.top - stad.offsetTop - cam.y) / cam.z - qy) * hW; } }
          /* (v775) bij een doelpunt kijkt de camera naar een punt tussen de bal en het doel, en zet dat punt aan de kant van het doel in beeld */
          var gCm = s.soort === 'kans' && s.mom && s.mom.s === 'goal' && s.mom.mLijn != null ? s.mom : null, gWc = gCm ? (herhaal ? 0.7 : 0.55) * zacht(fase(0.5, 0.64)) : 0;
          if (gWc > 0 && zDoel > 1.02){ var gEl = document.querySelector('#cbWedVeld .cb-doel3d.' + (gCm.k ? (op ? 'o' : 'l') : (op ? 'b' : 'r')));
            if (gEl){ var grr = gEl.getBoundingClientRect(), gqx = cam.x + (grr.left + grr.width / 2 - lr.left - stad.offsetLeft - cam.x) / cam.z, gqy = cam.y + (grr.top + grr.height / 2 - lr.top - stad.offsetTop - cam.y) / cam.z;
              var gpx = qx + (gqx - qx) * 0.55, gpy = qy + (gqy - qy) * 0.55, gSx = (op ? 0.5 : gCm.k ? 0.4 : 0.6) * lr.width - stad.offsetLeft, gSy = (op ? (gCm.k ? 0.6 : 0.4) : 0.5) * lr.height - stad.offsetTop;
              var gMx = (op ? 0.05 : 0.14) * lr.width / (zDoel - 1), gMy = (op ? 0.16 : 0.05) * lr.height / (zDoel - 1);
              var gOx = Math.max(-gMx, Math.min(stad.offsetWidth + gMx, (zDoel * gpx - gSx) / (zDoel - 1))), gOy = Math.max(-gMy, Math.min(stad.offsetHeight + gMy, (zDoel * gpy - gSy) / (zDoel - 1)));
              qx += (gOx - qx) * gWc; qy += (gOy - qy) * gWc; } }
          if (st.snap || !st.camKlaar){ cam.z = zDoel; cam.x = qx; cam.y = qy; st.camKlaar = true; }
          else { var kz = 1 - Math.exp(-st.dtv * 2.2), kf = 1 - Math.exp(-st.dtv * 3.5); cam.z += (zDoel - cam.z) * kz; cam.x += (qx - cam.x) * kf; cam.y += (qy - cam.y) * kf; }
          if (cam.z < 1.003){ zetS(stad, 'transform', ''); }
          else { zetS(stad, 'transformOrigin', cam.x.toFixed(1) + 'px ' + cam.y.toFixed(1) + 'px'); zetS(stad, 'transform', 'scale(' + cam.z.toFixed(4) + ')'); }
        }
      }
      /* geluid: een zacht publiek eronder dat aanzwelt bij een kans, en per moment een kort effect (een keer per moment) */
      var inSpel = s.soort !== 'intro' && s.soort !== 'opst' && s.soort !== 'begin' && s.soort !== 'eind';
      /* ligt het aftelscherm van het bord over de wedstrijd, dan is hij stil: anders hoor je een wedstrijd die je niet ziet */
      var afEl = document.getElementById('cbBordAf'), lotEl = document.getElementById('cbLotAf'), bedekt = !!((afEl && !afEl.hidden) || (lotEl && !lotEl.hidden));
      SFX.sfeer(!!(st.geluid && st.speelt && !st.wacht && !bedekt && inSpel && st.t < st.totaal), s.soort === 'kans' && !herhaal ? (f < 0.2 ? f * 5 : f < 0.78 ? 1 : Math.max(0, 1 - (f - 0.78) * 6)) : s.soort === 'pen' && f < 0.56 ? 0.6 : 0);
      if (st.geluid && st.speelt && !bedekt && window.GELUID){
        var klank = function(naam, sl, keer){ if (st.wacht || st.klank[sl]) return; st.klank[sl] = 1; if (naam.charAt(0) === '~') SFX.speel(naam.slice(1), keer); else GELUID.speel(naam, { volume: st.volume }); };
        /* elke pass: een tik op de bal als hij vertrekt, iets harder bij een lange bal (v698) */
        if (fasen && fz && fz.van && fz.naar && !fz.schot && !fz.kort && !herhaal && !(s.soort === 'aftrap')) klank('~pass', segNr + 'p' + fzNr, fz.lang ? 1.5 : 1);
        if (MObal && MOf){ if (st.moTrap != null && MOf.trapNr === st.moTrap + 1 && !herhaal) klank('~pass', 'mo' + MOf.trapNr, 1); st.moTrap = MOf.trapNr; }
        if (s.aanv){ if (f >= 0.62) klank('fluit', s.hf ? segNr + 'f' : 'begin'); } else if (segNr <= 2 && s.soort !== 'intro' && s.soort !== 'opst') klank('fluit', 'begin');
        if (s.soort === 'na' && s.mom.var === 'bs' && f >= 0.5) klank('fluit', segNr + 'v');
        if (s.soort === 'kans' && !herhaal){
          if (f >= 0.62 && !pluk) klank(kopper ? '~kop' : '~schot', segNr + 't');
          if ((s.mom.extra === 'paal' || s.mom.extra === 'lat') && (s.mom.mPt != null && MOe ? st.moT >= s.mom.mPt : f >= 0.75)) klank('~paal', segNr + 'p');
          if (s.mom.extra === 'buitenspel' && !s.mom.var && f >= 0.79) klank('fluit', segNr + 'f');
          if (gTr && gBal && gBal.hit) klank('~net', segNr + 'n');
          if ((gTr ? st.moT >= gTr.mLijn + 0.05 : f >= 0.77) && s.mom.extra !== 'paal' && s.mom.extra !== 'lat') klank(s.mom.s === 'goal' ? '~goal' : s.mom.s === 'redding' ? '~redding' : '~mis', segNr + 'u', s.mom.mBijna ? 1.6 : 1);
        }
        if (s.soort === 'kaart' && f >= 0.3) klank('fluit', segNr + 'f');
        if (s.soort === 'rust0' && s.fout && f >= 0.32) klank('fluit', segNr + 'f');
        if (foutMo && !herhaal && foutMo.d < 0.6) klank('fluit', 'mf' + foutMo.t.toFixed(2));
        if (s.soort === 'aftrap' && f >= 0.78){ klank('fluit', segNr + 'f'); klank('~pass', segNr + 'a'); }
        if (s.soort === 'rust' || s.soort === 'eind') klank('fluitlang', segNr + 'f');
        if (s.soort === 'pen'){ if (f < 0.3) klank('~stilte', segNr + 's'); if (f >= 0.56) klank('~schot', segNr + 't'); if (f >= 0.68) klank(s.pen.raak ? '~net' : '~mis', segNr + 'u'); if (f >= 0.72 && s.pen.raak) klank('~goal', segNr + 'g'); }
      }
      /* goal: het publiek springt en er spatten vonken in de kleur van de ploeg (een keer per goal) */
      var juich = s.soort === 'kans' && s.mom.s === 'goal' && (gTr ? st.moT >= gTr.mLijn : f >= 0.75);
      zetK($('cbStadion'), 'juich', juich);
      if (juich && !herhaal && !st.gevierd[segNr]){
        st.gevierd[segNr] = 1;
        if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){
          var doel = tr({ x: s.mom.k ? 3 : 97, y: 50 }), html = '';
          for (var v = 0; v < 18; v++){ var a = (v / 18) * Math.PI * 2, af = 40 + (v % 3) * 22; html += '<i class="cb-vonk" style="--pos:' + doel + ';--dx:' + (Math.cos(a) * af).toFixed(0) + 'px;--dy:' + (Math.sin(a) * af).toFixed(0) + 'px;background:' + (v % 2 ? ring[s.mom.k] : '#FBF6F1') + '"></i>'; }
          $('cbVonken').innerHTML = html; setTimeout(function(){ var vk = $('cbVonken'); if (vk) vk.innerHTML = ''; }, 1300);
          var cf = $('cbConf'), ch = '';
          for (var c2 = 0; c2 < 26; c2++) ch += '<i style="left:' + (3 + (c2 * 37) % 94) + '%;--dx:' + (((c2 * 53) % 80) - 40) + 'px;--ro:' + (200 + (c2 * 97) % 500) + 'deg;--du:' + (1.6 + (c2 % 5) * 0.25).toFixed(2) + 's;--dl:' + ((c2 % 7) * 0.08).toFixed(2) + 's;background:' + (c2 % 3 ? ring[s.mom.k] : c2 % 2 ? '#F2D649' : '#FBF6F1') + '"></i>';
          if (cf){ cf.innerHTML = ch; setTimeout(function(){ var c3 = $('cbConf'); if (c3) c3.innerHTML = ''; }, 3200); }
          var ln = $('cbLens'); if (ln){ ln.classList.remove('schud'); void ln.offsetWidth; ln.classList.add('schud'); }
        }
      }
      var tkTekst = function(k){ var x = tkOp(k, t), d = []; d.push(sim.formatie[k]); d.push(x.via === 'vleugels' ? 'via de vleugels' : x.via === 'lang' ? 'lange ballen' : 'door het midden'); d.push(x.druk === 'hoog' ? 'hoge druk' : x.druk === 'laag' ? 'lage druk' : 'gewone druk'); d.push(x.linie === 'hoog' ? 'hoge linie' : x.linie === 'diep' ? 'diepe linie' : 'linie midden'); if (x.stijl !== 'gebalanceerd') d.push(x.stijl); if (x.breedte !== 'normaal') d.push(x.breedte); if (x.tempo !== 'normaal') d.push('tempo ' + x.tempo); return d.join(' · '); };
      var tk0 = tkTekst(0), tk1 = tkTekst(1);
      if (st.tk0 !== tk0){ st.tk0 = tk0; $('cbTk0').textContent = tk0; } if (st.tk1 !== tk1){ st.tk1 = tk1; $('cbTk1').textContent = tk1; }
      /* het bord: rust, einde of het begin van de samenvatting */
      var paneel = s.soort === 'intro' ? 'intro' : s.soort === 'opst' ? 'opst' : s.soort === 'rust' && !s.verl ? 'rust' : s.soort === 'eind' && !sim.pens ? 'eind' : '', tvs = $('cbTvStats');
      if (tvs){ var pk2 = paneel ? paneel + segNr : ''; if (st.tvs !== pk2){ st.tvs = pk2; tvs.hidden = !paneel; tvs.classList.toggle('breed', paneel === 'opst'); if (paneel) tvs.innerHTML = paneelHtml(paneel, s, segNr); } }
      if (paneel) roep = '';
      /* het commentaar: een zin onderin over wat er gebeurt */
      var ctekst = '', cgoal = false, kiesC = function(lijst, n){ return lijst[Math.min(lijst.length - 1, Math.floor(zaadje(s.m, n) * lijst.length))]; };
      if (herhaal && s.mom.var === 'goal') ctekst = fRuw < 0.55 ? 'De VAR kijkt nog even naar deze goal van ' + naamOp(s.mom.k, s.mom.sp, t) + '...' : 'Niets aan de hand: de goal telt.';
      else if (herhaal && s.mom.s !== 'goal'){ var hb = s.mom, hn = naamOp(hb.k, hb.sp, t);
        ctekst = hb.dubbel ? 'Nog een keer: de rebound van ' + hn + ', en weer redt de keeper.' : hb.extra === 'paal' ? 'Nog een keer: ' + hn + ' raakt de paal. Zo dichtbij!' : hb.extra === 'lat' ? 'Nog een keer: ' + hn + (hb.kop ? ' kopt' : ' schiet') + ' op de lat. Zo dichtbij!' : hb.s === 'redding' ? 'Nog een keer: wat een redding op ' + (hb.kop ? 'de kopbal' : 'het schot') + ' van ' + hn + '!' : hb.over ? 'Nog een keer: ' + hn + (hb.kop ? ' kopt' : ' schiet') + ' net over.' : 'Nog een keer: rakelings naast van ' + hn + '.'; }
      else if (herhaal){ var hm = s.mom; ctekst = 'Nog een keer: de ' + hm.stand[0] + '-' + hm.stand[1] + ' van ' + naamOp(hm.k, hm.sp, t) + (hm.as >= 0 && hm.as !== hm.sp && !hm.mZelf ? ', op aangeven van ' + naamOp(hm.k, hm.as, t) + '.' : '.'); }
      else if (s.soort === 'kans'){
        var cm0 = s.mom, cN = ploeg[cm0.k].naam, tN = ploeg[1 - cm0.k].naam, spN = naamOp(cm0.k, cm0.sp, t), asN = cm0.as >= 0 && cm0.as !== cm0.sp ? naamOp(cm0.k, cm0.as, t) : '', keN = naamOp(1 - cm0.k, keeperVan(1 - cm0.k), t), stN = cm0.stand ? cm0.stand[0] + '-' + cm0.stand[1] : '';
        if (f >= 0.75){
          if (cm0.s === 'goal'){
            var vs = cm0.stand[cm0.k] - cm0.stand[1 - cm0.k]; cgoal = true;
            ctekst = vs === 0 ? 'De gelijkmaker! ' + spN + ' zet ' + cN + ' weer naast ' + tN + ': ' + stN + '.' : vs === 1 ? (s.m >= 85 ? 'Diep in de slotfase! ' + spN + (cm0.kop ? ' kopt ' : ' schiet ') + cN + ' naar ' + stN + '.' : spN + ' zet ' + cN + ' op voorsprong: ' + stN + '.') : vs > 1 ? kiesC([spN + ' bouwt de voorsprong uit: ' + stN + '.', 'Daar is de ' + stN + '. ' + cN + ' loopt uit.'], 61) : spN + ' doet iets terug voor ' + cN + ': ' + stN + '.';
          } else if (cm0.s === 'redding'){ var rbN = MOe && cm0.mRb && st.moT >= cm0.mRb.t ? cm0.mRb : null;
            ctekst = pluk ? keN + ' plukt de hoekschop uit de lucht.' : cm0.dubbel ? keN + ' redt de rebound ook nog!'
              : cm0.mRed === 'boks' ? (rbN && rbN.uit === 'redding' ? 'Dubbele redding! ' + keN + ' redt twee keer.' : rbN && rbN.uit === 'goal' ? keN + ' laat los en de rebound zit erin.' : rbN ? keN + ' laat los, maar de rebound gaat ' + (rbN.over ? 'over.' : 'naast.') : keN + ' krijgt hem niet klem!')
              : cm0.mRed === 'tik' ? (cm0.groot ? 'Met de vingertoppen! ' + keN + ' tikt hem om de paal.' : keN + ' tikt hem om de paal.')
              : cm0.mRed === 'voet' ? keN + ' redt met zijn voet!'
              : cm0.mRed === 'vang' ? kiesC(['Wat een redding van ' + keN + '!', keN + ' houdt ' + tN + ' op de been.', keN + ' ligt er goed bij en pakt de bal.'], 62)
              : kiesC(['Wat een redding van ' + keN + '!', keN + ' houdt ' + tN + ' op de been.'], 62); }
          else if (cm0.extra === 'paal') ctekst = 'De paal redt ' + tN + '!';
          else if (cm0.extra === 'lat') ctekst = 'Tegen de lat! ' + tN + ' komt goed weg.';
          else if (cm0.extra === 'buitenspel' && cm0.var) ctekst = f < 0.84 ? '' : spN + ' juicht al, maar de VAR wil dit nog even zien.';
          else if (cm0.extra === 'buitenspel') ctekst = f < 0.8 ? '' : 'De vlag gaat omhoog. De goal van ' + spN + ' telt niet.';
          else if (cm0.extra === 'blok') ctekst = 'Geblokt! ' + (blokker ? naamOp(blokker[0], blokker[1], t) + ' gooit zich voor de bal.' : tN + ' gooit zich voor de bal.');
          else if (cm0.extra === 'scrim') ctekst = 'Scrimmage voor het doel van ' + tN + ', maar de bal gaat er niet in.';
          else if (cm0.mBlok >= 0) ctekst = 'Geblokt! ' + naamOp(1 - cm0.k, cm0.mBlok, t) + ' gooit zich voor de bal.';
          else if (cm0.mBijna) ctekst = cm0.over ? kiesC(['Net over! ' + spN + ' heeft het hoofd in zijn handen.', 'Zo dichtbij! De bal scheert over de lat.'], 63) : kiesC(['Zo dichtbij! ' + spN + ' heeft het hoofd in zijn handen.', 'Rakelings naast! Het publiek zucht.'], 63);
          else if (cm0.over) ctekst = kiesC(['Over de lat.', spN + (cm0.kop ? ' kopt over het doel.' : ' schiet over het doel.')], 63);
          else ctekst = kiesC(['Ruim naast. Geen gevaar.', spN + (cm0.kop ? ' kopt naast het doel.' : ' schiet naast het doel.'), 'Geen gevaar, de bal gaat naast.'], 63);
        } else if (cm0.sh){
          if (f < 0.5) ctekst = cm0.sh === 'pen' ? (cm0.var ? 'De VAR grijpt in: strafschop voor ' + cN + '! ' : 'Strafschop voor ' + cN + '! ') + spN + ' gaat achter de bal staan.' : cm0.sh === 'hoek' ? 'Hoekschop voor ' + cN + '.' : 'Vrije trap voor ' + cN + ', op een gevaarlijke plek.';
        } else if (MOe && cm0.mHeeft != null){
          /* de motor weet precies wanneer de pass kwam: tot dan gaat het over de aangever, daarna over de schutter. Komt de pass meteen na het
             begin van het stuk, of was hij er al, dan begint het commentaar bij de schutter */
          var nuM = st.moT, pasN = asN && cm0.mPas != null && !cm0.reb && cm0.mHeeft < Math.max(cm0.mPasT + 0.5, cm0.vT - 2.5), vers = pasN && cm0.mPas - cm0.mT0 > -1;
          if (f >= 0.6) ctekst = pasN || cm0.reb ? '' : spN + ' haalt uit!';
          else if (pasN && nuM < cm0.mPas) ctekst = cm0.mPas - cm0.mT0 < 0.8 ? '' : kiesC([asN + ' heeft de bal en kijkt op.', cN + ' komt eruit via ' + asN + '.', cm0.mSteek ? asN + ' zoekt de diepte.' : asN + ' zoekt een vrije man.'], 64);
          else if (pasN) ctekst = kop ? 'Voorzet van ' + asN + ', ' + spN + ' komt eraan!' : cm0.mSteek ? (vers ? 'Steekpass van ' + asN + ', ' + spN + ' is erdoor!' : spN + ' is erdoor en gaat op de keeper af!')
            : !vers ? (ver ? spN + ' heeft de bal en kijkt naar het doel.' : spN + ' gaat zelf op het doel af.')
            : kiesC(['Daar is de pass op ' + spN + '!', spN + (cm0.mPlek === 'ver' ? ' wordt aangespeeld.' : ' wordt aangespeeld voor het doel.'), spN + (cm0.mPlek === 'in' ? ' krijgt de bal in de zestien.' : cm0.mPlek === 'voor' ? ' krijgt de bal voor de zestien.' : ' krijgt de bal en kijkt op.')], 65);
          else ctekst = nuM < cm0.mHeeft ? '' : cm0.reb ? 'De bal springt los en ' + spN + ' is er het eerst bij!' : cm0.vT - cm0.mHeeft < 0.6 ? 'De bal valt voor ' + spN + '!' : spN + ' gaat zelf op het doel af.';
        } else if (f < 0.34) ctekst = asN ? kiesC([asN + ' heeft de bal en kijkt op.', cN + ' komt eruit via ' + asN + '.', asN + ' zoekt de diepte.'], 64) : spN + ' gaat alleen op het doel af.';
        else if (f < 0.62) ctekst = kop ? 'Voorzet van ' + asN + ', ' + spN + ' komt eraan!' : steek ? 'Steekpass van ' + asN + ', ' + spN + ' is erdoor!' : ver ? spN + ' probeert het van afstand.' : asN ? kiesC(['Daar is de pass op ' + spN + '!', spN + ' wordt aangespeeld voor het doel.', spN + ' krijgt de bal in de zestien.'], 65) : spN + ' haalt uit!';
      } else if (s.soort === 'opbouw'){
        var oN = ploeg[s.voor.k].naam, viaO = tkOp(s.voor.k, t).via;
        ctekst = s.counter ? oN + ' schakelt snel om!' : viaO === 'vleugels' ? oN + ' zoekt de aanval over de vleugel.' : viaO === 'lang' ? oN + ' probeert het met een lange bal.' : oN + ' bouwt op door het midden.';
      } else if (s.soort === 'rust0' && s.fout && f > 0.32) ctekst = 'Overtreding op ' + naamOp(s.bez, s.a, t) + '. Vrije trap voor ' + ploeg[s.bez].naam + '.';
      else if (s.soort === 'rust0' && s.kopd && f > 0.3) ctekst = f < 0.62 ? ploeg[s.bez].naam + ' zoekt de spits met een lange bal.' : naamOp(s.bez, s.b, t) + ' wint het kopduel.';
      else if (s.soort === 'rust0' && s.verleg && f > 0.3) ctekst = ploeg[s.bez].naam + ' verlegt het spel naar de andere kant.';
      else if (s.soort === 'rust0' && s.een2 && f > 0.5) ctekst = 'Mooi een-tweetje van ' + ploeg[s.bez].naam + '.';
      else if (s.soort === 'rust0' && !s.verlies && !s.ingooi && !s.actie && (s.reeks || 0) >= 3 && f > 0.2) ctekst = ploeg[s.bez].naam + ' houdt de bal rustig in de ploeg.';
      else if (s.soort === 'kaart' && f >= 0.46) ctekst = s.mom.s === 'rood' ? 'Rood! ' + ploeg[s.mom.k].naam + ' moet verder met een man minder.' : 'Geel voor ' + s.mom.naam + '. Dat was te laat.';
      else if (s.aanv) ctekst = f < 0.62 ? (s.hf === 1 ? 'De ploegen zijn terug voor de tweede helft.' : s.hf === 2 ? 'Nog twee keer een kwartier: de verlenging.' : ploeg[0].naam + ' en ' + ploeg[1].naam + ' staan klaar. De bal ligt op de stip.') : ploeg[s.hf === 1 ? 1 : 0].naam + ' trapt af.';
      else if (s.soort === 'aftrap' && f > 0.5) ctekst = ploeg[1 - s.mom.k].naam + ' trapt weer af.';
      else if (s.soort === 'na' && s.mom.var === 'bs') ctekst = f < 0.5 ? 'De VAR bekijkt de beelden: stond ' + naamOp(s.mom.k, s.mom.sp, t) + ' buitenspel?' : 'Buitenspel! De goal van ' + naamOp(s.mom.k, s.mom.sp, t) + ' wordt afgekeurd.';
      else if (s.soort === 'rust0' && MOe && !herhaal && !st.samen && !st.kansen) ctekst = praatNu(st.moT);
      if (st.snap){ st.cmTekst = ''; var cfS = $('cbConf'); if (cfS && cfS.firstChild) cfS.innerHTML = ''; var vkS = $('cbVonken'); if (vkS && vkS.firstChild && !st.gevierd[segNr]) vkS.innerHTML = ''; }
      if (ctekst){ st.cmTekst = ctekst; st.cmGoal = cgoal; st.cmTot = t + 1.5; }
      var toonC = paneel || wbord || s.soort === 'pen' || s.soort === 'pens' ? '' : ctekst || (st.cmTekst && t <= st.cmTot && t > st.cmTot - 4 ? st.cmTekst : '');
      var cmEl = $('cbComm');
      /* op een staand scherm staan de doelen boven en onder: het commentaar wijkt uit naar de kant waar de bal niet is */
      if (cmEl && staand()){
        var lensC = $('cbLens'), lrC = lensC && lensC.getBoundingClientRect(), brC = bal.getBoundingClientRect();
        if (lrC && lrC.height){ var yC = (brC.top + brC.height / 2 - lrC.top) / lrC.height; if (yC > 0.58 && !st.cmBoven || yC < 0.42 && st.cmBoven){ st.cmBoven = !st.cmBoven; cmEl.classList.toggle('boven', st.cmBoven); }
          /* de roep bovenaan gaat naar onderen als de bal bij het bovenste doel is */
          var rpC = $('cbRoep'); if (rpC && (yC < 0.3 && !st.rpOnder || yC > 0.45 && st.rpOnder)){ st.rpOnder = !st.rpOnder; rpC.classList.toggle('onder', st.rpOnder); } }
      } else if (cmEl && st.cmBoven){ st.cmBoven = false; cmEl.classList.remove('boven'); }
      if (cmEl && st.cmDom !== toonC){ st.cmDom = toonC; st.cmT0 = performance.now(); cmEl.hidden = !toonC; if (toonC) cmEl.textContent = toonC; cmEl.classList.toggle('goal', !!toonC && !!st.cmGoal); }
      /* de scorebalk linksboven: stand en een lopende klok */
      var bS = $('cbBugS');
      if (bS){
        var scN = s.soort === 'kans' && s.mom.s === 'goal' && (MOe && s.mom.mLijn != null && st.moT != null ? st.moT >= s.mom.mLijn : f >= 0.75) && !herhaal ? s.mom.stand : s0.sc || [0, 0], scT = scN[0] + ' - ' + scN[1];
        if (st.bugS !== scT){ var eerst = st.bugS == null || st.snap; st.bugS = scT; bS.textContent = scT; if (!eerst && !stil){ bS.classList.remove('flits'); void bS.offsetWidth; bS.classList.add('flits'); } }
        var klokT = '0:00';
        if (s0.soort === 'rust') klokT = 'rust'; else if (s0.soort === 'eind') klokT = 'einde'; else if (s0.soort === 'pen' || s0.soort === 'pens') klokT = 'strafsch.';
        else if (s0.aanv && s0.klok0 == null) klokT = s0.hf === 1 ? '45:00' : s0.hf === 2 ? '90:00' : '0:00';
        else if (s0.klok0 != null){ var kl = Math.floor(s0.klok0 + (s0.klok1 - s0.klok0) * fRuw); klokT = Math.floor(kl / 60) + ':' + (kl % 60 < 10 ? '0' : '') + (kl % 60); }
        if (st.bugK !== klokT){ st.bugK = klokT; $('cbBugK').textContent = klokT; }
      }
      /* onder de scorebalk: wie er scoorde, en een rood blokje voor een ploeg met een man minder */
      var bM = $('cbBugM');
      if (bM){
        var per = [{}, {}], volg = [[], []], rk2 = [0, 0];
        for (var ig = 0; ig <= segNr; ig++){
          var sg2 = segs[ig]; if (sg2.soort !== 'kans' || sg2.mom.s !== 'goal' || (ig === segNr && fRuw < 0.75)) continue;
          var gm = sg2.mom, nm2 = String(gm.naam || naamOp(gm.k, gm.sp, sg2.start + 0.1)).split(' ').pop();
          if (!per[gm.k][nm2]){ per[gm.k][nm2] = []; volg[gm.k].push(nm2); }
          per[gm.k][nm2].push(sg2.m + "'" + (gm.sh === 'pen' ? ' (p)' : ''));
        }
        [0, 1].forEach(function(k){ Object.keys(rood[k]).forEach(function(i){ if (t > rood[k][i]) rk2[k]++; }); });
        var bmH = [0, 1].map(function(k){
          if (!volg[k].length && !rk2[k]) return '';
          /* (r1) elke maker blijft heel; bij meer dan drie makers de laatste twee en hoeveel er nog meer waren */
          var mk = volg[k].map(function(n){ return '<b class="cb-bugmk">' + esc(n + ' ' + per[k][n].join(', ')) + '</b>'; });
          /* (r5) op een groot scherm alle makers; op de telefoon bij meer dan drie '+N' en de laatste twee */
          if (mk.length > 3) mk = mk.slice(0, -2).map(function(x){ return x.replace('cb-bugmk', 'cb-bugmk vroeg'); }).concat(['<b class="cb-bugmk cb-bugmeer">+' + (mk.length - 2) + '</b>'], mk.slice(-2));
          return '<span><i style="background:' + ring[k] + '"></i>' + mk.join(' ') + (rk2[k] ? '<em><b class="cb-bugrood"></b>' + (11 - rk2[k]) + ' man</em>' : '') + '</span>';
        }).join('');
        if (st.bmH !== bmH){ st.bmH = bmH; bM.hidden = !bmH; bM.innerHTML = bmH; }
      }
      /* in de samenvatting: bij elk moment even de minuut in beeld */
      var stg = $('cbSting');
      var stStand = st.samen && !herhaal && st.holdNu && s.soort === 'kans' && s.mom.s === 'goal' && s.mom.stand;
      if (stg) zetK(stg, 'stand', !!stStand);
      if (stg){ var stT = stStand ? s.mom.stand[0] + ' - ' + s.mom.stand[1] : st.samen && !herhaal && s.samNoot ? s.samNoot.m + "'" + samenLabel(s) : st.samen && !herhaal && (s.soort === 'kans' || s.soort === 'kaart' || s.soort === 'wissel') && fRuw < 0.5 ? s.m + "'" + samenLabel(s) : st.samen && herhaal && fRuw < 0.5 ? 'Herhaling' : ''; if (st.stg !== stT){ st.stg = stT; stg.hidden = !stT; if (stT) stg.textContent = stT; } }
      if (herhaal && s.mom.var === 'goal'){ roep = fRuw < 0.55 ? 'De VAR kijkt mee...' : 'VAR: de goal telt'; roepSoort = 'var'; roepGoal = false; }
      else if (s.soort === 'kans' && s.mom.var === 'pen' && f < 0.3 && !paneel){ roep = 'VAR: strafschop!'; roepSoort = 'var'; }
      if (st.samen && s.samNoot && !herhaal) roep = '';
      /* (r4) in een herhaling geen kreten: het label Herhaling en het commentaar zeggen genoeg (een VAR-check blijft) */
      if (herhaal && s.mom.var !== 'goal') roep = '';
      var rpNu = performance.now(); if (roep !== st.rpTxt){ st.rpTxt = roep; st.rpT0 = rpNu; }
      var rpVast = roepGoal || !!kaartKleur || roepSoort === 'var' || s.soort === 'wissel' || s.soort === 'pen' || s.soort === 'pens' || /^Wissel/.test(roep);
      if (roep && !rpVast && toonC && Math.abs((st.rpT0 || 0) - (st.cmT0 || 0)) <= 1000 && zegtHetzelfde(roep, toonC)) roep = '';
      var rpKlein = !!roep && !rpVast && RP_KLEIN.test(roep);
      var r = $('cbRoep'); zetH(r, !roep); zetT(r, roep); zetK(r, 'klein', rpKlein); zetK(r, 'var', roepSoort === 'var'); zetK(r, 'goal', roepGoal); zetK(r, 'counter', roepSoort === 'counter'); zetK(r, 'balwissel', roepSoort === 'balwissel'); zetK(r, 'geel', kaartKleur === 'geel'); zetK(r, 'rood', kaartKleur === 'rood');
      var sch = $('cbSchuif'); if (document.activeElement !== sch){ var schW = String(Math.round(t / st.totaal * 1000)); if (sch.value !== schW) sch.value = schW; }
      verslag(t);
      d3Beeld();
      st.snap = false;
      /* (2.1) goals van dichtbij: in de herhaling van een doelpunt ligt het beeld van clubbaas-3d.js over het veld. Het krijgt precies de plekken,
         de bal en de tijd van dit beeld; hieronder worden ze alleen omgerekend naar meters. Buiten die herhaling gebeurt hier niets */
      function d3Beeld(){
        if (!D3) return;
        if (!herhaal || s.mom.s !== 'goal'){
          if (D3.aan()) d3Dicht();
          /* de gezichtjes staan klaar voor de herhaling begint */
          if (s.soort === 'kans' && s.mom.s === 'goal' && st.d3Gz !== segNr && D3.staat() === 'klaar'){ st.d3Gz = segNr; D3.gezichten(d3Gezichten()); }
          return;
        }
        var lens3 = $('cbLens'), stad3 = $('cbStadion'), nuR = performance.now(), nieuw = !D3.aan();
        if (!lens3 || !stad3 || (nieuw && !D3.begin(lens3, d3Dicht))) return;
        var K3 = window.CB3D.maten, mo3 = s.mom, s3 = mo3.k ? -1 : 1, g3 = zacht(Math.max(0, Math.min(1, (fRuw - 0.03) / 0.25))), sc = op ? W / 68 : W / 105, X = function(x){ return (x - 50) * 1.05; }, Z = function(y){ return (y - 50) * 0.68; };
        var mt = 'P' + W + 'x' + H + '|' + stad3.offsetWidth; if (st.d3Mt !== mt){ st.d3Mt = mt; st.d3P = parseFloat(getComputedStyle(stad3).perspective) || 1100; }
        var cam3 = st.cam && st.cam.z >= 1.003 ? st.cam : { z: 1, x: 0, y: 0 };
        /* de bal: de hoogte onder de lat houdt zijn plaats tussen gras en lat, daarboven loopt hij gewoon door */
        var echt = MOe && mo3.mLijn != null, dh3 = st.doelH || 20, r03 = 7 * 0.72 * maat, ruim = Math.max(4, dh3 - 2 * r03 - 1), onder = K3.DOELH - 2 * K3.BALR - 0.12, hpx = gBal ? gHz : hoog * 34 * (1 - nU), inM = function(h){ return h <= ruim ? h / ruim * onder : onder + (h - ruim) / sc; };
        var bx = X(balP.x), by = hpx / sc + (7 * balS / sc) * (1 - g3) + g3 * (inM(hpx) + K3.BALR - hpx / sc), bz = Z(balP.y), net3 = null, xLijn = mo3.k ? 1.905 : 98.095, diep = (balP.x - xLijn) * s3 / 0.955;
        var gy3 = echt ? mo3.mGy : Math.max(46, Math.min(54, mo3.pad[mo3.pad.length - 1][1]));
        if (diep > 0){
          var ver3 = K3.DIEP - 0.6 * Math.min(1, by / K3.DOELH) - K3.BALR, d3 = diep <= 1 ? diep * ver3 : ver3 + (diep - 1) * 0.9; bx = bx + (s3 * (K3.GX + d3) - bx) * g3;
          var nt = echt ? (gBal && gBal.hit ? gBal.dt : -1) : f >= 0.75 ? (f - 0.75) * 7 : -1;
          if (nt >= 0) net3 = { t: nt, u: Math.max(diep > 1 ? (diep - 1) * 0.9 : 0, 0.6 * Math.exp(-3 * nt) * Math.cos(nt * 12) * Math.min(1, nt / 0.05)), y: Math.min(2.5, echt && gBal ? inM(Math.max(0, gBal.zL - r03)) + K3.BALR : by), z: Z(gy3) };
        }
        var vl = echt ? (st.moT - mo3.vT) / Math.max(0.05, mo3.mLijn - mo3.vT) : (f - 0.62) / 0.13, vlucht = Math.max(0, Math.min(1, vl)), kK = 1 - mo3.k, kI = keeperVan(kK), man3 = [];
        /* de keeper duikt ook hier net te kort: het gezichtje is in dit beeld kleiner, dus hij komt dichter bij de bal */
        var na3 = echt ? st.moT - mo3.mLijn : (f - 0.75) * 4.2, ku = 0; /* hij is pas uitgestrekt als de bal bij de lijn is; eerder klaar, dan hangt hij stil in de lucht te wachten */ if (vl > 0) ku = (1 - Math.pow(1 - Math.min(1, vl / 0.97), 1.8)) * (1 - zacht(Math.max(0, Math.min(1, (na3 - 1.1) / 0.4)))) * g3;
        var kz = Z(sm[kK][kI].y), ks = echt ? (mo3.mKy + mo3.mKz >= mo3.mGy ? 1 : -1) : kz >= Z(gy3) ? 1 : -1, bocht = echt && mo3.mSoort === 'krul' && !mo3.mKrap ? (mo3.pad[0][1] < 50 ? -1.1 : 1.1) : 0, naar3 = Z(gy3) + (bocht * ks > 0 ? bocht : 0) + ks * (K3.MR * 0.95 + K3.BALR + 0.1);
        for (var k5 = 0; k5 < 2; k5++) for (var i5 = 0; i5 < 11; i5++){
          var q5 = sm[k5][i5], is = function(x){ return !!x && x[0] === k5 && x[1] === i5; }, isK = k5 === kK && i5 === kI, m5 = { k: k5, x: X(q5.x), z: Z(q5.y), weg: weg(k5, i5), y: 0, rol: 0, plat: 0, hup: false, kee: isK };
          if (is(kopper) || is(springer)) m5.y = 0.8;
          if (is(glij)) m5.plat = 0.45;
          if (is(valt)) m5.plat = 1;
          if (hangers.indexOf(k5 + '_' + i5) >= 0) m5.plat = 0.1;
          if (juichers.some(is)) m5.hup = true;
          if (isK && ku > 0){ m5.z = kz + (naar3 - kz) * ku; if (!m5.plat){ m5.duik = ks * -1 * (na3 < 0.5 ? 1 : 0); m5.y = ku * Math.min(1.1, (net3 ? net3.y : by) * 0.5) * Math.max(0, 1 - Math.max(0, na3 - 0.05) / 0.3); if (na3 > 0.35) m5.plat = 0.5; } }
          if (is([mo3.k, mo3.sp])){ m5.mak = true; m5.naam = naamOp(k5, i5, t); }
          var g5 = gezicht3(k5, i5); m5.sl = g5.sl; m5.svg = g5.svg; man3.push(m5);
        }
        if (scheids){ var o5 = st.vis.scheids; man3.push({ k: 2, x: X(o5 ? o5.x : 50), z: Z(o5 ? o5.y : 50), weg: !o5, y: 0, rol: 0, plat: 0, sl: 'scheids', svg: function(){ return (scheids.querySelector('svg') || {}).outerHTML || ''; } }); }
        var S3 = mo3.mL && mo3.mL.p0 ? mo3.mL.p0 : echt ? { x: mvx(MO.op(mo3.vT).bal.x), y: MO.op(mo3.vT).bal.y } : { x: mo3.pad[Math.max(0, mo3.pad.length - 2)][0], y: mo3.pad[Math.max(0, mo3.pad.length - 2)][1] };
        var laag3 = mo3.sh !== 'pen' && Math.abs(X(S3.x) - s3 * K3.GX) > 15 && (mo3.sh === 'vrij' || mo3.mSoort === 'krul' || mo3.mSoort === 'afstand') && zaadje(mo3.m, 97 + mo3.k) < 0.6, ok3 = false;
        try { ok3 = D3.teken({ sch: d3Scherp(), u: fRuw, dt: st.dtv, snap: st.snap || nieuw, W: lens3.clientWidth, H: lens3.clientHeight, op: op, s: s3, g: g3, tijd: t, maat: ((op ? 13 : 15) + 4.5) * maat / sc, midden: (op ? 12 : 15) / sc, balr: 7 * balS / sc, bal: [bx, by, bz], net: net3, vlucht: vlucht, schot: [X(S3.x), 0, Z(S3.y)], gz: Z(gy3), ks: ks, laag: laag3, juich: na3 > 0 ? Math.min(1, na3 * 3) : 0, mannen: man3,
          cam: window.CB3D.cssCam({ P: st.d3P, bx: stad3.offsetWidth, fx: veld.offsetLeft, fy: veld.offsetTop, fw: W, fh: H, k: KANTEL, z: cam3.z, cx: cam3.x, cy: cam3.y, ox: stad3.offsetLeft, oy: stad3.offsetTop, op: op }) }); } catch (e){ if (window.console) console.warn('3d', e); }
        if (!ok3){ d3Weg(); return; }
        st.wijzig = st.wijzig || st.speelt; zetK(lens3, 'cb-3dkaan', true);
        /* de vangrail: duren de beelden te lang, dan een trede minder scherp (hooguit een per goal), en pas daarna terug naar de gewone herhaling. Dat onthoudt dit apparaat */
        if (st.speelt && !nieuw && st.d3T && !document.hidden){ var td = nuR - st.d3T; if (td < 500 && g3 >= 1 && ++st.d3N > 4) st.d3M.push(td); if (st.d3M.length === 24){ var tr0 = d3Scherp(), tr1 = window.CB3DTREDE(st.d3M, D3.ms, tr0); if (tr1 !== tr0){ st.d3Sch = tr1; try { if (tr1) localStorage.setItem('cb-3dscherp', tr1 + ':' + Date.now()); else { localStorage.setItem('cb-3dgoals', 'traag:' + Date.now()); localStorage.removeItem('cb-3dscherp'); } } catch (e){} if (!tr1){ d3Weg(); d3Knop(); } } } }
        else if (nieuw){ st.d3M = []; st.d3N = 0; }
        st.d3T = nuR; st.d3vol = g3 >= 1 ? segNr : null;
      }
      function gezicht3(k, i){ var n = naamOp(k, i, t); return { sl: k + '|' + i + '|' + n, svg: function(){ return st.gz(n, k, i); } }; }
      function d3Gezichten(){ var l = []; for (var a = 0; a < 2; a++) for (var b = 0; b < 11; b++) l.push(gezicht3(a, b)); return l; }
    }
    /* (2.1) goals van dichtbij: aan of uit. 'uit' koos de kijker zelf, 'traag' zette de vangrail (dertig dagen). Minder beweging: de gewone herhaling */
    var D3 = null, d3Bezig = false;
    /* de update is open en beheer zette dit onderdeel niet los uit */
    function d3Open(){ return C.updateAan('2.1') && (!C.deelAan || C.deelAan('goals')); }
    function d3Keus(){ var v = ''; try { v = localStorage.getItem('cb-3dgoals') || ''; } catch (e){} return v === 'uit' ? 'uit' : /^traag:/.test(v) && Date.now() - (+v.slice(6) || 0) < 30 * 864e5 ? 'traag' : 'aan'; }
    /* (snel 9) de trede die dit apparaat de laatste zeven dagen nodig had */
    function d3Scherp(){ if (!st.d3Sch){ var v = ''; try { v = localStorage.getItem('cb-3dscherp') || ''; } catch (e){} var m = /^(0\.[57]):(\d+)$/.exec(v); st.d3Sch = m && Date.now() - m[2] < 7 * 864e5 ? +m[1] : 1; } return st.d3Sch; }
    function d3Dicht(){ if (D3) D3.eind(); var l = $('cbLens'); if (l) zetK(l, 'cb-3dkaan', false); st.d3T = 0; st.d3vol = null; }
    function d3Weg(){ d3Dicht(); if (D3) D3.weg(); D3 = st.d3 = null; }
    function d3Start(){
      if (D3 || d3Bezig || stil || !d3Open() || d3Keus() !== 'aan' || !segs.some(function(s){ return s.soort === 'herhaal' && s.mom && s.mom.s === 'goal'; })) return;
      d3Bezig = true;
      var maak = function(){ d3Bezig = false; if (ctx.huidig() !== st || !window.CB3D || !CB3D.kan() || d3Keus() !== 'aan') return; D3 = st.d3 = CB3D.goal({ niv: window.CBTESTNIV || (w.beker ? C.REGELS.bekerStadion : Math.max(1, Math.min(C.REGELS.stadionMax, w.thuis.stadion || 1))), k1: w.thuis.k1, k2: w.thuis.k2, naam: w.thuis.stadionNaam || w.thuis.naam, club: w.thuis.naam, logo: w.thuis.logo ? C.clubLogo(w.thuis, 256) : '', stoelen: w.thuis.stoelen, ring: ring }); D3.klaarzetten(); };
      if (window.CB3D) return maak();
      var el3 = document.createElement('script'); el3.src = 'clubbaas-3d.js'; el3.onload = maak; el3.onerror = function(){ d3Bezig = false; el3.remove(); }; document.head.appendChild(el3);
    }
    function d3Knop(){
      var ls3 = document.querySelector('#cbMeer .cb-wmenulijst'); if (!ls3 || stil || !d3Open()) return;
      var b3 = $('cbGoal3d'); if (!b3){ b3 = document.createElement('button'); b3.type = 'button'; b3.id = 'cbGoal3d'; b3.className = 'cb-knop cb-rand cb-smal'; ls3.insertBefore(b3, $('cbEind'));
        b3.onclick = function(){ var aan3 = d3Keus() === 'aan'; try { if (aan3) localStorage.setItem('cb-3dgoals', 'uit'); else { localStorage.removeItem('cb-3dgoals'); localStorage.removeItem('cb-3dscherp'); } } catch (e){} st.d3M = null; st.d3Sch = 0; if (aan3) d3Weg(); else d3Start(); d3Knop(); }; }
      var kz3 = d3Keus(); b3.setAttribute('aria-pressed', kz3 === 'aan'); b3.textContent = kz3 === 'aan' ? 'Goals in 3D: aan' : 'Goals in 3D: uit'; b3.title = kz3 === 'traag' ? 'Dit apparaat was te traag voor goals in 3D. Klik om het nog eens te proberen.' : 'De herhaling van een goal van dichtbij, in 3D';
    }
    /* knipperen: in het gezichtje loopt daarvoor een animatie die nooit stopt, en 23 daarvan laten de browser elk beeld alle
       tekeningen nameten. Hier staat die uit (clubbaas.css) en krijgt een speler alleen de klasse knipt als hij echt knippert, op hetzelfde moment als eerst */
    function knipper(tijd, open){
      for (var kk = 0; kk < 3; kk++) for (var ik = 0; ik < (kk < 2 ? 11 : 1); ik++){
        var ek = kk < 2 ? mannen[kk][ik] : scheids; if (!ek) continue;
        if (ek.cbKnip == null || ek.cbKnipN !== ek.cbNaam){ var og = ek.querySelector('.av-ogen'); ek.cbKnip = og ? Math.abs(parseFloat(og.style.animationDelay)) || 0 : -1; ek.cbKnipN = ek.cbNaam; }
        zetK(ek, 'knipt', !open && ek.cbKnip >= 0 && (tijd / 1000 + ek.cbKnip) % 4.6 > 4.45);   /* (snel 2) alleen de tijd dat de ogen dicht zijn */
      }
    }
    function stap(tijd){
      if (ctx.huidig() !== st){ d3Weg(); return; }
      if (!st.d3Klok && !st.wacht && st.speelt){ st.d3Klok = 1; setTimeout(function(){ if (ctx.huidig() === st) d3Start(); }, 900); }
      var dt = st.laatst ? Math.min(0.1, (tijd - st.laatst) / 1000) : 0; st.laatst = tijd;
      st.dtv = st.speelt ? dt * st.snel : dt * 3;
      if (st.speelt){ st.t = Math.min(st.totaal, st.t + dt * st.snel); if (st.t >= st.totaal){ st.speelt = false; $('cbPauze').textContent = 'Opnieuw'; if (st.opKlaar){ var fk = st.opKlaar; st.opKlaar = null; fk(); } } }
      /* (r4) bij het eindsignaal (of Naar het eindsignaal) gaat Na de wedstrijd vanzelf open */
      if (st.t >= st.totaal && !st.naOpen){ st.naOpen = true; var nwm = $('cbNaWedMeer'); if (nwm && !nwm.open) nwm.open = true; }
      if (st.verstop){
        var voorbij = segs.filter(function(s){ return s.mom && s.start <= st.t; }).length;
        if (voorbij !== st.gezienTot){ st.gezienTot = voorbij; streepjes(); }
        if (st.t >= st.totaal){ st.verstop = false; streepjes(); var f = st.opEind; st.opEind = null; if (f) f(); }
      }
      /* gepauzeerd: alleen tekenen als er iets te doen is. Na een sprong, een andere maat of een andere stand tekent hij door
         tot camera en spelers zijn uitgegleden (15 beelden achter elkaar zonder verandering, en hooguit 4 seconden: de camera kan door
         afronden een tiende pixel heen en weer blijven gaan), daarna staat alles stil */
      var vast = st.t + '|' + st.totaal + '|' + st.linies + '|' + veld.clientWidth + 'x' + veld.clientHeight + '|' + window.innerWidth;
      if (st.speelt || st.wacht || st.snap || st.regels === -1 || vast !== st.vast){ st.vast = vast; st.rust = 0; st.rustT = 0; } else st.rustT += dt;
      if (st.rust < 15 && st.rustT < 4){ st.wijzig = false; teken(); st.rust = st.wijzig ? 0 : st.rust + 1; }
      /* (snel 2) staat het spel stil (pauze of eindsignaal), dan nog een keer met alle ogen open */
      if (!stil && (st.speelt || st.knipAan)){ knipper(tijd, !st.speelt); st.knipAan = st.speelt; }
      if (!st.speelt && !st.wacht && (st.rust >= 15 || st.rustT >= 4)) setTimeout(function(){ st.raf = requestAnimationFrame(stap); }, 100); else st.raf = requestAnimationFrame(stap);
    }
    $('cbPauze').onclick = function(){
      if (st.t >= st.totaal){ st.t = 0; st.regels = -1; st.speelt = true; st.snap = true; st.klank = {}; st.gevierd = {}; }
      else st.speelt = !st.speelt;
      this.textContent = st.speelt ? 'Pauze' : 'Verder';
    };
    /* snelheid: 1x, 2x en 0,5x om een actie rustig te bekijken */
    /* (r4) snelheid: drie knoppen naast elkaar, zodat je ziet wat er te kiezen is */
    $('cbSnel').onclick = function(e){ var b = e.target.closest('[data-snel]'); if (!b) return; st.snel = +b.getAttribute('data-snel'); this.querySelectorAll('[data-snel]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); };
    $('cbLinies').onclick = function(){ st.linies = !st.linies; this.setAttribute('aria-pressed', st.linies); };
    /* het volume van de herhaling, van 0 tot 100. In het midden (50) klinkt het zoals altijd, 100 is twee keer zo hard. Blijft bewaard op dit apparaat */
    var gk = $('cbGeluid'), gv = $('cbVolume'), gvStand = 50;
    try { var gvWas = localStorage.getItem('cb-volume'); if (gvWas != null && +gvWas >= 0 && +gvWas <= 100) gvStand = Math.round(+gvWas); } catch (e){}
    function zetVol(v){ st.volume = v / 50; SFX.volume(st.volume); if (gv) gv.setAttribute('aria-valuetext', v ? v + ' procent' : 'stil'); }
    zetVol(gvStand);
    if (gv){
      gv.value = gvStand;
      gv.oninput = function(){ zetVol(+gv.value); };
      /* pas bij het loslaten bewaren en een fluitje laten horen, zodat je weet hoe hard het is */
      gv.onchange = function(){ zetVol(+gv.value); try { localStorage.setItem('cb-volume', gv.value); } catch (e){} if (st.geluid && window.GELUID) GELUID.speel('fluit', { volume: st.volume }); };
    }
    function zetGk(){ gk.setAttribute('aria-pressed', !!st.geluid); gk.textContent = st.geluid ? 'Geluid aan' : 'Geluid uit'; gk.title = st.geluid ? 'Het geluid staat aan. Klik om het uit te zetten.' : 'Het geluid staat uit. Klik om het aan te zetten.'; if (gv) gv.parentNode.hidden = !st.geluid || gk.hidden; }
    if (!window.GELUID) gk.hidden = true;
    try { st.geluid = !!window.GELUID && localStorage.getItem('cb-geluid') === 'aan' && GELUID.aan(); } catch (e){ st.geluid = false; }
    zetGk();
    gk.onclick = function(){
      st.geluid = !st.geluid;
      try { localStorage.setItem('cb-geluid', st.geluid ? 'aan' : 'uit'); } catch (e){}
      if (st.geluid && window.GELUID){ if (!GELUID.aan()) GELUID.zetAan(true); SFX.start(); setTimeout(function(){ GELUID.speel('fluit', { volume: st.volume }); }, 60); }
      zetGk();
    };
    $('cbKansen').onclick = function(){
      var s = segs.filter(function(x){ return st.t < x.start + x.d; })[0] || segs[segs.length - 1], f = (st.t - s.start) / Math.max(0.001, s.d);
      if (st.samen){ st.samen = false; var sb2 = $('cbSamen'); if (sb2) sb2.setAttribute('aria-pressed', 'false'); }
      st.kansen = !st.kansen; this.setAttribute('aria-pressed', st.kansen); tijden(); st.t = s.start + f * s.d; st.regels = -1;
      streepjes();
    };
    /* de samenvatting: alleen de mooiste momenten, van voren af aan */
    var sk = $('cbSamen');
    if (sk){
      sk.textContent = 'Samenvatting (' + Math.round(st.samenDuur) + ' s)';
      sk.onclick = function(){
        var s = segs.filter(function(x){ return st.t < x.start + x.d; })[0] || segs[segs.length - 1];
        st.samen = !st.samen; this.setAttribute('aria-pressed', st.samen);
        if (st.samen && st.kansen){ st.kansen = false; $('cbKansen').setAttribute('aria-pressed', 'false'); }
        tijden(); st.t = st.samen ? 0 : s.start; st.regels = -1; st.snap = true; st.klank = {}; st.gevierd = {}; st.speelt = true; $('cbPauze').textContent = 'Pauze';
        streepjes();
      };
    }
    /* volledig scherm: het veld en de knoppen vullen het hele scherm (ook op het digibord). Zonder de
       schermvullende stand van de browser (iPhone) ligt het als een laag over de pagina. */
    var vk = $('cbVol'), tv = $('cbTv');
    function volMaat(){
      if (!tv || !tv.isConnected) return;
      if (!tv.classList.contains('vol')){ tv.style.removeProperty('--volb'); tv.style.removeProperty('--volh'); tv.style.removeProperty('--voly'); window.dispatchEvent(new Event('resize')); st.snap = true; return; }
      /* (v749) de maat van het breedbeeld staat in de kern (window.CBVOLMAAT) */
      if (window.CBVOLMAAT) window.CBVOLMAAT(tv);
      window.dispatchEvent(new Event('resize')); st.snap = true;
    }
    function volAan(aan){
      if (!tv) return;
      tv.classList.toggle('vol', aan); document.documentElement.classList.toggle('cb-volopen', aan); window.CBVOLAAN = aan;
      if (vk){ vk.setAttribute('aria-pressed', aan); vk.textContent = aan ? 'Sluit volledig scherm' : 'Volledig scherm'; }
      if (!aan) st.echtVol = false;
      volMaat(); setTimeout(volMaat, 120); setTimeout(volMaat, 500);
    }
    if (vk && tv){
      vk.onclick = function(){
        if (!tv.classList.contains('vol')){
          volAan(true);
          if (tv.requestFullscreen){ st.echtVol = true; var b = tv.requestFullscreen(); if (b && b.catch) b.catch(function(){ st.echtVol = false; }); }
        } else { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); volAan(false); }
      };
      /* een nieuwe wedstrijd terwijl de vorige schermvullend stond (het digibord): als laag verder */
      if (window.CBVOLAAN){ if (document.fullscreenElement === tv) st.echtVol = true; volAan(true); }
      window.CBVOLF = function(){ if (document.fullscreenElement) volMaat(); else if (st.echtVol) volAan(false); };
      window.CBVOLESC = function(){ if (tv.isConnected && tv.classList.contains('vol') && !document.fullscreenElement) volAan(false); };
      if (!window.CBVOLL){
        window.CBVOLL = 1;
        document.addEventListener('fullscreenchange', function(){ if (window.CBVOLF) window.CBVOLF(); });
        document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && window.CBVOLESC) window.CBVOLESC(); });
        window.addEventListener('resize', function(){ clearTimeout(window.CBVOLT); window.CBVOLT = setTimeout(function(){ var x = document.getElementById('cbTv'); if (x && x.classList.contains('vol') && window.CBVOLM) window.CBVOLM(); }, 150); });
      }
      window.CBVOLM = function(){ if (!tv.isConnected || !tv.classList.contains('vol')) return; if (window.CBVOLMAAT) window.CBVOLMAAT(tv); st.snap = true; };
    }
    $('cbEind').onclick = function(){ st.t = st.totaal; st.regels = -1; st.snap = true; st.klank = {}; };
    /* naar een moment springen: vanuit het verslag (klik op een regel) of vanuit de krant (Bekijk deze goal) */
    function spring(ix){
      var sg = segs[ix]; if (!sg) return;
      if (st.samen && !sg.inSamen){ st.samen = false; var sb3 = $('cbSamen'); if (sb3) sb3.setAttribute('aria-pressed', 'false'); tijden(); streepjes(); }
      var vr = segs[ix - 1]; if (sg.soort === 'kans' && vr && vr.soort === 'opbouw' && vr.d > 0) sg = vr;
      st.t = sg.start + 0.01; st.regels = -1; st.snap = true; st.klank = {}; st.gevierd = {}; st.speelt = true; $('cbPauze').textContent = 'Pauze';
    }
    st.springM = function(m){
      var doel = -1, kans = -1;
      segs.forEach(function(sg, ix){ if (sg.soort !== 'kans' || sg.m !== m) return; if (kans < 0) kans = ix; if (doel < 0 && sg.mom.s === 'goal') doel = ix; });
      if (doel < 0) doel = kans;
      if (doel >= 0) spring(doel);
      return doel >= 0;
    };
    var olV = $('cbVerslag');
    if (olV){
      olV.onclick = function(e){ var li = e.target.closest('[data-spring]'); if (li) spring(+li.getAttribute('data-spring')); };
      olV.onkeydown = function(e){ if (e.key !== 'Enter' && e.key !== ' ') return; var li = e.target.closest('[data-spring]'); if (li){ e.preventDefault(); spring(+li.getAttribute('data-spring')); } };
    }
    /* toetsen: spatie is pauze, de pijltjes spoelen vijf seconden, F is volledig scherm */
    window.CBTOETS = function(e){
      if (ctx.huidig() !== st || !tv || !tv.isConnected || !tv.getClientRects().length) return;
      var el = e.target, tag = el && el.tagName;
      if (e.ctrlKey || e.metaKey || e.altKey || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || (el && el.isContentEditable) || document.querySelector('dialog[open]')) return;
      if (e.key === ' '){ if (tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'A' || (el && el.getAttribute && el.getAttribute('role') === 'button')) return; e.preventDefault(); $('cbPauze').click(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); st.t = Math.max(0, Math.min(st.totaal, st.t + (e.key === 'ArrowLeft' ? -5 : 5))); st.regels = -1; st.snap = true; st.klank = {}; st.gevierd = {}; }
      else if ((e.key === 'f' || e.key === 'F') && vk){ e.preventDefault(); vk.click(); }
    };
    if (!window.CBTOETSL){
      window.CBTOETSL = 1;
      document.addEventListener('keydown', function(e){ if (window.CBTOETS) window.CBTOETS(e); });
      /* het menu Meer klapt dicht bij een klik ernaast */
      document.addEventListener('click', function(e){ var mm = document.querySelector('details.cb-wmenu[open]'); if (mm && !mm.contains(e.target)) mm.removeAttribute('open'); });
    }
    $('cbSchuif').oninput = function(){ st.t = +this.value / 1000 * st.totaal; st.regels = -1; st.gevierd = {}; st.snap = true; st.klank = {}; };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){ st.kansen = true; tijden(); $('cbKansen').setAttribute('aria-pressed', 'true'); }
    d3Knop();
    st.segs = segs; window.CBWED = st;
    st.raf = requestAnimationFrame(stap);
  }

  return { tekenStadion: tekenStadion, startSpeler: startSpeler, kantelNu: kantelNu };
};
