/* CBW_BUS: de spelersbus in 3D (update 2.1, bij de kaart). Laadt pas als je hem opent.
     CBW_BUS.openen({ in, club, kijk, ploeg, opslaan(ontwerp), sluit() })
        ploeg     belooft de namen van de spelers van de club. Hun gezichten zitten achter de ramen, in hun eigen kleur: in tenue vallen ze weg tegen de bus
        kijk      true: alleen bekijken, zonder keuzes (de bus van een andere club)
        opslaan   belooft { club } of { fout }. De server keurt altijd zelf
     CBW_BUS.sluiten()     vraagt eerst of je wilt bewaren als dat nodig is
     CBW_BUS.opruimen()    meteen alles weg, zonder vraag
   Nodig: clubbaas-bus (CBBUS), clubbaas-toneel, en de css van clubbaas-elftal (.cbo) en -ontwerp */
window.CBW_BUS = (function(){
  'use strict';
  var TN = window.TONEEL, C = window.CLUBBAAS, B = window.CBBUS, K = TN.K, nu = null, PI = Math.PI;
  function esc(t){ return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------- de bus als model. Geeft { zet(ontwerp), rijd(x, draai) } ---------- */
  function bouw(T, club, x, logo, koppen){
    var los = [], wielen = [], plek = 0;
    function erbij(q){ q.x0 = q.pos[0]; q.pos = [q.x0 + plek, q.pos[1], q.pos[2]]; los.push(q); return q; }
    function zet(n){
      x = n; los.forEach(function(q){ q.weg(); }); los = []; wielen = [];
      var M = B.BUS[x.type], b = M.b, r = B.rand(M), top = M.top;
      erbij(T.model(function(h){
        M.delen.forEach(function(d){
          romp(h, d.p, b);
        });
        [-1, 1].forEach(function(z){
          var vx = r[1] - 0.12, vy = x.type === 'oud' ? 1.02 : 0.95;
          h.buis([vx - 0.1, vy, z * (b - 0.34)], [r[1] + 0.05, vy, z * (b - 0.34)], 0.23, K.beton, -0.5, 0.21, 22, true); h.bol(r[1] + 0.03, vy, z * (b - 0.34), 0.08, 0.18, 0.18, '#FFF1D6', 0, 0.8, 18); h.buis([vx - 0.05, vy - 0.33, z * (b - 0.3)], [r[1] - 0.01, vy - 0.33, z * (b - 0.3)], 0.08, K.oker, 0.5, 0.08, 12, true);
          /* spatborden: een donkere rand om de wielkast */
          M.wiel.forEach(function(a){ for (var i = 0; i < 12; i++){ var t = i / 12 * PI, u = (i + 1) / 12 * PI, R = M.r + 0.15; h.buis([a + Math.cos(t) * R, M.r + Math.sin(t) * R, z * (b + 0.02)], [a + Math.cos(u) * R, M.r + Math.sin(u) * R, z * (b + 0.02)], 0.045, K.inkt, 0, 0.045, 6); } });
          h.blok(r[0] - 0.03, 0.85, z * (b - 0.2), 0.05, 0.42, 0.12, K.koraal, 0.4);
          /* spiegels */
          var sx = x.type === 'oud' ? 2.15 : r[1] - 0.25, sy = x.type === 'oud' ? 2.3 : 2.65; h.buis([sx, sy, z * b], [sx + 0.3, sy, z * (b + 0.32)], 0.035, K.inkt, 0, 0.035, 6); h.blok(sx + 0.32, sy - 0.45, z * (b + 0.34), 0.05, 0.5, 0.12, K.inkt);
        });
        h.blok(r[1] - 0.06, 0.38, 0, 0.14, 0.24, b - 0.05, K.inkt); h.blok(r[0] + 0.06, 0.38, 0, 0.14, 0.24, b - 0.05, K.inkt);
        [-1, 1].forEach(function(z){ h.buis([r[1] - 0.1, 0.52, z * 0.45], [r[1] + 0.09, 0.52, z * 0.45], 0.06, K.beton, 0, 0.06, 8, true); });
        if (x.dak === 'geen' && x.type !== 'oud') h.blok(-1.6, top, 0, 1.1, 0.2, 0.7, K.room);
        if (x.dak === 'koffers'){
          [-1, 1].forEach(function(z){ h.buis([-3, top + 0.14, z * 0.8], [2, top + 0.14, z * 0.8], 0.045, K.inkt, 0, 0.045, 6); });
          [[-2.6, x.k2, 0.62], [-1, K.oker, 0.8], [0.4, x.k2, 0.55]].forEach(function(q, i){ h.blok(q[0] + 0.6, top + 0.12, i % 2 ? 0.1 : -0.1, 0.58, q[2], 0.62, q[1]); h.blok(q[0] + 0.6, top + 0.12 + q[2] * 0.4, i % 2 ? 0.1 : -0.1, 0.6, 0.09, 0.64, K.inkt); h.buis([q[0] + 0.45, top + 0.18 + q[2], 0], [q[0] + 0.75, top + 0.18 + q[2], 0], 0.05, K.inkt, 0, 0.05, 6); });
        }
        if (x.dak === 'vlaggen') [-3, 1].forEach(function(a){ h.buis([a, top, 0], [a, top + 1.95, 0], 0.05, K.inkt, 0, 0.045, 8); h.bol(a, top + 2, 0, 0.09, 0.09, 0.09, K.oker); });
        if (x.dak === 'bal'){ h.buis([-0.8, top, 0], [-0.8, top + 0.16, 0], 0.55, K.inkt, 0, 0.45, 20); bal(h, -0.8, top + 0.12, 0.85); }
      }));
      M.wiel.forEach(function(a){ [-1, 1].forEach(function(z){
        var w = erbij(T.model(function(h){ h.buis([0, 0, -0.16], [0, 0, 0.16], M.r, '#1B2347', 0, M.r, 28, true); h.buis([0, 0, -0.18], [0, 0, 0.18], M.r * 0.58, K.beton, 0, M.r * 0.58, 20, true); h.buis([0, 0, -0.2], [0, 0, 0.2], M.r * 0.2, x.k2, 0, M.r * 0.2, 12, true); for (var i = 0; i < 5; i++){ var h0 = i * 2 * PI / 5; h.buis([Math.cos(h0) * M.r * 0.38, Math.sin(h0) * M.r * 0.38, -0.19], [Math.cos(h0) * M.r * 0.38, Math.sin(h0) * M.r * 0.38, 0.19], M.r * 0.07, K.inkt, 0, M.r * 0.07, 8, true); } }, { pos: [a, M.r, z * (b - 0.1)] })); wielen.push(w);
      }); });
      /* de verf: patroon, naam en embleem. Buiten de vorm van de bus is het plaatje doorzichtig */
      var lb = r[1] - r[0], H = top + 0.05;
      [1, -1].forEach(function(z){
        erbij(T.beeld({ b: lb, h: H, nx: 2, ny: 1, pos: [(r[0] + r[1]) / 2, H / 2, z * (b + 0.015)], hoek: z > 0 ? 0 : PI, spiegel: 1, plaat: TN.doek(2048, 1024, function(g){ g.setTransform(2048 / lb, 0, 0, 1024 / H, 0, 1024); B.verfZij(g, x, { links: z < 0, naam: club.naam, logo: logo }); }) }));
      });
      [1, -1].forEach(function(z){
        erbij(T.beeld({ b: lb, h: H, nx: 2, ny: 1, pos: [(r[0] + r[1]) / 2, H / 2, z * (b + 0.03)], hoek: z > 0 ? 0 : PI, spiegel: 1, gloei: 0.45, plaat: TN.doek(2048, 1024, function(g){ g.setTransform(2048 / lb, 0, 0, 1024 / H, 0, 1024); B.verfRamen(g, x, { links: z < 0, koppen: koppen }); }) }));
      });
      neus(M, b, r);
      if (x.emb === 'ja' && logo) erbij(T.beeld({ b: 0.62, h: 0.62, nx: 1, ny: 1, pos: [r[0] - 0.05, 1.22, 0], hoek: -PI / 2, spiegel: 1, plaat: logo }));
      if (x.dak === 'vlaggen') [-3, 1].forEach(function(a){ erbij(T.beeld({ nx: 14, ny: 2, golf: [0.07, 5, 3], pos: [a, top + 1.45, 0], vorm: function(u, v){ return [-u * 1.45, (0.5 - v) * 0.9, 0]; }, plaat: TN.doek(256, 128, function(g){ g.fillStyle = x.k2; g.fillRect(0, 0, 256, 128); g.fillStyle = x.k1; g.fillRect(0, 44, 256, 40); }) })); });
      T.vraag();
    }
    /* de carrosserie met ronde randen. Het patroon loopt door over de rand, de neus en het dak */
    function romp(h, p, b){
      var ps = B.patroon(x.type, x.patroon), M = B.BUS[x.type], n = 4, ringen = [], i, j;
      function kl(q, dak){ var X = q[0] - q[2] * 0.04, Y = q[1] - q[3] * 0.04; if (dak && x.patroon === 'banen' && q[3] > 0.5) return x.k1; if (!dak && Y < 1.3 && M.wiel.some(function(a){ return Math.hypot(X - a, Y - M.r) < M.r + 0.13; })) return K.inkt; return ps.some(function(v){ return B.binnen(v, X, Y); }) ? x.k2 : x.k1; }
      for (i = 0; i <= n; i++){ var t = i / n * PI / 2; ringen.push({ z: b - B.RAND * (1 - Math.cos(t)), l: B.rondom(p, B.RAND * (1 - Math.sin(t))) }); }
      var R0 = ringen[n].l, m = R0.length, rand = R0.map(function(q){ return kl(q); }), dak = R0.map(function(q){ return kl(q, true); });
      for (j = 0; j < m; j++){ var k = (j + 1) % m, q = R0[j];
        for (i = 0; i < n; i++) [1, -1].forEach(function(z){ var a = ringen[i], c = ringen[i + 1], hf = (i + 0.5) / n * PI / 2, naar = [q[2] * Math.sin(hf), q[3] * Math.sin(hf), z * Math.cos(hf)]; h.vlak([a.l[j][0], a.l[j][1], z * a.z], [a.l[k][0], a.l[k][1], z * a.z], [c.l[k][0], c.l[k][1], z * c.z], [c.l[j][0], c.l[j][1], z * c.z], rand[j], naar, -0.35); });
        h.vlak([q[0], q[1], -ringen[n].z], [R0[k][0], R0[k][1], -ringen[n].z], [R0[k][0], R0[k][1], ringen[n].z], [q[0], q[1], ringen[n].z], dak[j], [q[2], q[3], 0], -0.35);
      }
      var f = ringen[0].l, mx = 0, my = 0; f.forEach(function(q){ mx += q[0] / m; my += q[1] / m; });
      for (j = 0; j < m; j++) [1, -1].forEach(function(z){ var a = f[j], c = f[(j + 1) % m]; h.vlak([mx, my, z * b], [a[0], a[1], z * b], [c[0], c[1], z * b], [c[0], c[1], z * b], x.k1, [0, 0, z], -0.35); });
    }
    /* een plaatje op de neus of de achterkant, tussen de punten p en q (van onder naar boven). voor: 1 of -1 */
    function opNeus(p, q, half, voor, gl, f, W, H){
      var nx = q[1] - p[1], ny = p[0] - q[0], l = Math.hypot(nx, ny) * voor, dx = nx / l * 0.03, dy = ny / l * 0.03, bb = half * 2, hh = Math.abs(l);
      erbij(T.beeld({ nx: 2, ny: 1, spiegel: 1, gloei: gl, vorm: function(u, v){ return [q[0] + (p[0] - q[0]) * v + dx, q[1] + (p[1] - q[1]) * v + dy, (0.5 - u) * bb * voor]; }, plaat: TN.doek(W, H, function(g){ g.setTransform(W / bb, 0, 0, H / hh, W / 2, 0); f(g, bb, hh); }) }));
    }
    function neus(M, b, r){
      var d = M.delen[0], p = d.p[d.ruit], q = d.p[d.ruit + 1], u = function(y){ var f = (y - p[1]) / (q[1] - p[1]); return [p[0] + (q[0] - p[0]) * f, y]; }, w = b - 0.17;
      function ruit(y0, y1, bord, man){ opNeus(u(y0), u(y1), w, 1, 0.45, function(g, bb, hh){
        B.glas(g, -bb / 2 + 0.05, 0.05, bb - 0.1, hh - 0.1, 0.16, man ? function(){ B.hoofd(g, koppen, -1, 0.52, hh, hh * (bord ? 0.68 : 0.92)); } : null);
        if (bord){ var n = String(club.naam || ''), m; g.fillStyle = '#0F1838'; g.fillRect(-bb / 2 + 0.3, 0.1, bb - 0.6, 0.3); g.save(); g.translate(0, 0.26); g.scale(0.01, 0.01); g.font = '700 21px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFC45A'; m = g.measureText(n).width; if (m > (bb - 0.75) * 100) g.scale((bb - 0.75) * 100 / m, 1); g.fillText(n, 0, 0); g.restore(); }
        if (man){ g.strokeStyle = '#0F1838'; g.lineWidth = 0.035; [-0.75, 0.15].forEach(function(a){ g.beginPath(); g.moveTo(a, hh - 0.06); g.lineTo(a + 0.55, hh * 0.68); g.stroke(); }); }
      }, 1024, 512); }
      if (x.type === 'dubbel'){ ruit(1.35, 2.35, true, true); ruit(2.95, 3.9); } else if (x.type === 'oud') ruit(1.82, 2.62, false, true); else ruit(1.45, 2.68, true, true);
      /* de grille met het nummerbord, en op de achterkant een raam */
      var e = x.type === 'oud' ? [[4.58, 0.85], [4.47, 1.4]] : x.type === 'dubbel' ? [[5.45, 0.97], [5.44, 1.26]] : [[5.9, 0.97], [5.86, 1.36]];
      opNeus(e[0], e[1], 0.52, 1, 0, function(g, bb, hh){ g.fillStyle = '#D5DBF0'; g.fillRect(-bb / 2, 0, bb, hh); g.fillStyle = '#0F1838'; g.fillRect(-bb / 2 + 0.05, 0.05, bb - 0.1, hh - 0.1); g.fillStyle = '#8F9BC4'; for (var i = 1; i < 6; i++) g.fillRect(-bb / 2 + 0.05, i * hh / 6 - 0.01, bb - 0.1, 0.025); }, 512, 256);
      var y0 = x.type === 'dubbel' ? 3.05 : 1.65, y1 = x.type === 'dubbel' ? 3.9 : 2.4;
      opNeus([r[0], y0], [r[0], y1], b - 0.28, -1, 0.45, function(g, bb, hh){ B.glas(g, -bb / 2 + 0.05, 0.05, bb - 0.1, hh - 0.1, 0.14, function(){ B.hoofd(g, koppen, -2, -0.45, hh, hh * 0.96); B.hoofd(g, koppen, -3, 0.45, hh, hh * 0.96); }); }, 512, 256);
    }
    function rijd(p){ plek = p; var g = B.BUS[x.type].r; los.forEach(function(q){ q.pos = [q.x0 + p, q.pos[1], q.pos[2]]; }); wielen.forEach(function(w){ w.rol = -p / g; }); sch.x = p; }
    var sch = T.schaduw({ x: 0, z: 0, rx: 7, rz: 1.9, k: 1.3 });
    zet(x); return { zet: zet, rijd: rijd };
  }
  function bal(h, bx, by, r){ h.bol(bx, by + r, 0, r, r, r, '#FFFFFF', 0, 0.1, 26); var f = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, f); [[0, 1, f], [1, f, 0], [f, 0, 1]].forEach(function(q){ [-1, 1].forEach(function(a){ [-1, 1].forEach(function(b){ var v = q.map(function(e){ return e * (e === 1 ? a : e === f ? b : 0) / l; }); h.bol(bx + v[0] * r * 0.73, by + r + v[1] * r * 0.73, v[2] * r * 0.73, r * 0.335, r * 0.335, r * 0.335, K.inkt, 0, 0, 16); }); }); }); }

  /* ---------- het scherm ---------- */
  var KIJK = { schuin: { a: 0.62, h: 0.24 }, zij: { a: 0, h: 0.1 }, voor: { a: 1.2, h: 0.16 }, achter: { a: -2.3, h: 0.24 } };
  function openen(o){
    if (nu) opruimen(); var club = o.club, kijk = !!o.kijk, x = B.vol(club), bewaard = JSON.stringify(x), terug = [], el = document.createElement('div'), T = null, H = null, slot = 'k1', stand = 'schuin', avond = false, dwing = false, teller = 0, klok = 0, dood = false, bezig = false, LG = null, KP = [];
    el.className = 'cbo cbo-bus' + (kijk ? ' cbo-kijker' : ''); el.setAttribute('data-deel', 'bus'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', kijk ? 'De spelersbus van ' + club.naam : 'Ontwerp je spelersbus');
    el.innerHTML = '<header><button type="button" class="cbo-terug" data-d="sluit"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Terug</span></button><h2>' + (kijk ? 'Bus van ' + esc(club.naam) : 'Je spelersbus') + '</h2>' + (kijk ? '<span></span>' : '<div class="cbo-acties"><button type="button" class="cbo-stil" data-d="ongedaan" disabled>Ongedaan</button><button type="button" class="cbo-hoofd" data-d="bewaar">Bewaren</button></div>') + '</header>' +
      '<main>' + (kijk ? '' : '<section class="cbo-paneel" tabindex="-1" aria-label="Kiezen"></section>') + '<section class="cbo-beeld" aria-label="Zo ziet de bus eruit"><div class="tn-vak cbo-vak"></div><div class="cbo-kijk" role="group" aria-label="Kijken"></div><p class="cbo-laadt" aria-hidden="true">De bus komt eraan</p></section></main><p class="cbo-meld" role="status" aria-live="polite"></p><div class="cbo-vraag" hidden></div>';
    var S = function(q){ return el.querySelector(q); }, vak = S('.cbo-vak'), paneel = S('.cbo-paneel'); (o['in'] || document.body).appendChild(el);

    function pillen(kop, veld){ return '<fieldset class="cbo-groep"><legend>' + kop + '</legend><div class="cbo-rij">' + B.KEUS[veld].map(function(q){ return '<button type="button" class="cbo-pil" data-zet="' + veld + '" data-w="' + q[0] + '" aria-pressed="' + (q[0] === x[veld]) + '">' + q[1] + '</button>'; }).join('') + '</div></fieldset>'; }
    function tegels(kop, veld){ return '<fieldset class="cbo-groep"><legend>' + kop + '</legend><div class="cbo-tegels">' + B.KEUS[veld].map(function(q){ return '<button type="button" class="cbo-tegel" data-zet="' + veld + '" data-w="' + q[0] + '" aria-pressed="' + (q[0] === x[veld]) + '"><canvas data-staal="' + veld + '" data-s="' + q[0] + '" aria-hidden="true"></canvas><span>' + q[1] + '</span></button>'; }).join('') + '</div></fieldset>'; }
    function palet(){
      var l = [], KN = {}; C.KLEUREN.forEach(function(k){ KN[k[0].toUpperCase()] = k[1]; });
      [club.k1, club.k2].concat(C.KLEUREN.map(function(k){ return k[0]; })).forEach(function(k){ k = B.kleur(k); if (k && l.indexOf(k) < 0) l.push(k); });
      return '<fieldset class="cbo-groep"><legend>Kleuren</legend><div class="cbo-slots">' + [['k1', 'Bus'], ['k2', 'Patroon'], ['kl', 'Letters']].map(function(s){ return '<button type="button" data-slot="' + s[0] + '" aria-pressed="' + (s[0] === slot) + '"><i style="background:' + x[s[0]] + '"></i>' + s[1] + '</button>'; }).join('') + '</div><div class="cbo-stalen" role="group" aria-label="Kies een kleur">' + l.map(function(k){ return '<button type="button" data-zet="' + slot + '" data-w="' + k + '" style="--k:' + k + ';--vk:' + B.beste(k) + '" aria-pressed="' + (x[slot] === k) + '" aria-label="' + (KN[k] || 'clubkleur') + '" title="' + (KN[k] || 'clubkleur') + '"></button>'; }).join('') + '<label class="cbo-eigen" title="Eigen kleur"><span class="cbo-sr">Eigen kleur kiezen</span><input type="color" data-kleur value="' + x[slot].toLowerCase() + '"></label></div></fieldset>';
    }
    function verfZij(c, y, b){ var k = B.zijkant(club, b, { ontwerp: y, los: 1, logo: LG, koppen: KP }); c.width = k.width; c.height = k.height; c.getContext('2d').drawImage(k, 0, 0); }
    function stalen(){ if (kijk) return; [].forEach.call(paneel.querySelectorAll('[data-staal]'), function(c){ var y = Object.assign({}, x, { tekst: 'geen', emb: 'nee', dak: 'geen' }); y[c.getAttribute('data-staal')] = c.getAttribute('data-s'); verfZij(c, y, 260); }); }
    function teken(){
      if (kijk) return; var sc = paneel.scrollTop, a = document.activeElement, sl = a && paneel.contains(a) && (a.hasAttribute('data-slot') ? '[data-slot="' + a.getAttribute('data-slot') + '"]' : a.hasAttribute('data-zet') ? '[data-zet="' + a.getAttribute('data-zet') + '"][data-w="' + a.getAttribute('data-w') + '"]' : a.hasAttribute('data-kleur') ? '[data-kleur]' : '');
      paneel.innerHTML = '<h2>Deze bus rijdt over de kaart</h2>' + tegels('Soort bus', 'type') + palet() + tegels('Patroon', 'patroon') + pillen('Op het dak', 'dak') + pillen('Tekst', 'tekst') + pillen('Embleem', 'emb');
      stalen(); paneel.scrollTop = sc; if (sl){ a = paneel.querySelector(sl); if (a) a.focus({ preventScroll: true }); } S('[data-d=ongedaan]').disabled = !terug.length;
    }
    function zeg(t, lang){ var m = S('.cbo-meld'); m.textContent = t; m.classList.toggle('aan', !!t); clearTimeout(zeg.k); if (t) zeg.k = setTimeout(function(){ m.classList.remove('aan'); }, lang || 3200); }

    /* ---------- het beeld ---------- */
    function cam(){ var t = B.BUS[x.type].top; return Object.assign({ z: 1, af: 21, doel: [0, t * 0.5 + 0.1, 0] }, KIJK[stand]); }
    function toneelO(){
      return { label: 'De spelersbus van ' + club.naam + '.', R: 70, avond: avond, dwing: dwing, wapper: 8, schaduw: 30, nabij: 0.5,
        cam: Object.assign({ fov: 0.5, breed: 1.5, hMin: 0.03, hMax: 1.1, zMin: 0.45, zMax: 1.5 }, cam()),
        grond: function(g){ g.fillStyle = K.tegel; g.fillRect(-70, -12, 140, 22); g.fillStyle = K.asfalt; g.fillRect(-70, -5.4, 140, 10.8); g.fillStyle = K.room; for (var i = -70; i < 70; i += 6) g.fillRect(i, 3.4, 3, 0.22); g.fillRect(-70, -4.6, 140, 0.18); },
        decor: function(h){ [-33, -25, -17, -9, 0, 9, 17, 25, 33].forEach(function(a, i){ h.boom(a, -14 - (i % 3) * 2.2, 2.1 + (i % 2) * 0.5, i % 3, i); }); [-21, -4, 13].forEach(function(a){ h.lantaarn(a, -8.2, 5.4); }); },
        modellen: function(t){ H = bouw(t, club, x, LG, KP); }, plat: function(v){ v.innerHTML = '<div class="cbo-plat"><canvas role="img" aria-label="De spelersbus van ' + esc(club.naam) + '"></canvas></div>'; verfPlat(v); setTimeout(function(){ if (!dood){ el.classList.remove('laadt'); knoppen(); } }, 0); } };
    }
    function verfPlat(v){ var c = (v || vak).querySelector('.cbo-plat canvas'); if (c) verfZij(c, x, 1100); }
    function aankomst(t, ver){ if (t.stil || t.plat || !H) return; var h = H; t.anim(1.9, function(f){ if (H === h) h.rijd(-ver * Math.pow(1 - f, 3)); }); }
    function begin(){
      clearTimeout(klok); if (T) T.weg(); T = H = null; vak.textContent = ''; el.classList.add('laadt'); var nr = ++teller; if (TN.kan() && TN.rustig() && !dwing) return prent(nr);
      var t = T = TN.maak(vak, toneelO()); knoppen(); t.klaar.then(function(goed){ if (dood || nr !== teller) return; el.classList.remove('laadt'); knoppen(); if (goed) aankomst(t, 26); });
    }
    /* minder beweging: een stilstaand beeld dat meegaat met je keuzes */
    function prent(nr){ var b = Math.max(320, Math.min(1280, vak.clientWidth)), h = Math.round(b * vak.clientHeight / Math.max(1, vak.clientWidth)) || 400, q = toneelO(); knoppen(); TN.prent(q, b, h).then(function(c){ if (dood || nr !== teller) return; vak.textContent = ''; if (c){ c.className = 'cbo-prent'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', q.label); vak.appendChild(c); } else q.plat(vak); el.classList.remove('laadt'); }); }
    function levend(){ return T && !T.plat && T.leeft() && H; }
    function verver(){ if (T && T.plat) return verfPlat(); if (levend()){ H.zet(x); return; } if (TN.kan() && TN.rustig()){ clearTimeout(klok); klok = setTimeout(function(){ prent(++teller); }, 200); } }
    function knoppen(){ var k = S('.cbo-kijk'); k.hidden = !!(T && T.plat) || !TN.kan(); if (k.hidden) return; k.innerHTML = [['schuin', 'Schuin'], ['zij', 'Zijkant'], ['voor', 'Voor'], ['achter', 'Achter']].map(function(q){ return '<button type="button" data-kijk="' + q[0] + '" aria-pressed="' + (stand === q[0]) + '">' + q[1] + '</button>'; }).join('') + '<button type="button" data-kijk="avond" aria-pressed="' + avond + '">Avond</button>' + (TN.rustig() && !dwing ? '<button type="button" data-kijk="draai">Draaien</button>' : ''); }
    function kijkNaar(k){
      if (k === 'avond'){ avond = !avond; if (levend()) T.avond(avond); else verver(); } else if (k === 'draai'){ dwing = true; return begin(); } else { stand = k; if (levend()){ var q = cam(); Object.assign(T.grenzen, q); T.naar(q, 5); } else verver(); }
      knoppen(); k = S('[data-kijk="' + k + '"]'); if (k) k.focus();
    }

    /* ---------- wat er gebeurt ---------- */
    function vuil(){ return !kijk && JSON.stringify(x) !== bewaard; }
    function zet(veld, w){
      if (x[veld] === w) return; terug.push(JSON.stringify(x)); if (terug.length > 40) terug.shift();
      /* letters die nog vanzelf bij de kleur van de bus passen, gaan mee */
      var mee = veld === 'k1' && x.kl === B.beste(x.k1); x = Object.assign({}, x); x[veld] = w; if (mee) x.kl = B.beste(w); teken(); verver();
    }
    function bewaar(){
      if (bezig) return Promise.resolve(false); if (!vuil()){ zeg('Dit is al bewaard.'); return Promise.resolve(true); }
      bezig = true; var b = S('.cbo-acties .cbo-hoofd'), stuur = JSON.stringify(x); b.disabled = true;
      return Promise.resolve().then(function(){ return o.opslaan(JSON.parse(stuur)); }).catch(function(){ return { fout: 'Geen verbinding. Probeer het nog eens.' }; }).then(function(r){
        bezig = false; if (r && r.fout){ if (!dood){ b.disabled = false; zeg(r.fout, 6000); } return false; } bewaard = stuur; if (dood) return true; b.disabled = false; zeg('Bewaard. Zo rijdt je bus nu over de kaart.'); if (levend()) aankomst(T, 26); return true; });
    }
    function vraagDicht(){ var v = S('.cbo-vraag'); v.hidden = false; v.innerHTML = '<div role="alertdialog" aria-label="Bewaren?"><p>Je bus is nog niet bewaard.</p><div><button type="button" class="cbo-hoofd" data-d="bewaarweg">Bewaren</button><button type="button" class="cbo-stil" data-d="gooiweg">Niet bewaren</button><button type="button" class="cbo-stil" data-d="blijf">Verder ontwerpen</button></div></div>'; v.querySelector('button').focus(); }
    function klaar(){ var f = o.sluit; opruimen(); if (f) f(); }
    /* de eigen kleur wacht even tot het schuiven klaar is. Wie meteen bewaart of sluit, neemt hem toch mee */
    var kl = null, klT = 0;
    function kleurNu(){ clearTimeout(klT); var q = kl; kl = null; if (q && !dood) zet(q[0], q[1]); }
    function doe(d){
      kleurNu();
      if (d === 'sluit') return vuil() ? vraagDicht() : klaar(); if (d === 'bewaar') return bewaar(); if (d === 'gooiweg') return klaar(); if (d === 'blijf'){ S('.cbo-vraag').hidden = true; return S('[data-d=sluit]').focus(); }
      if (d === 'bewaarweg'){ S('.cbo-vraag').hidden = true; return bewaar().then(function(g){ if (g) klaar(); }); }
      if (d === 'ongedaan' && terug.length){ x = JSON.parse(terug.pop()); teken(); verver(); }
    }
    el.addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; var g = function(k){ return b.getAttribute(k); }; if (g('data-d')) doe(g('data-d')); else if (g('data-slot')){ slot = g('data-slot'); teken(); } else if (g('data-zet')) zet(g('data-zet'), g('data-w')); else if (g('data-kijk')) kijkNaar(g('data-kijk')); });
    el.addEventListener('input', function(e){ if (!e.target.hasAttribute('data-kleur')) return; clearTimeout(klT); kl = [slot, e.target.value.toUpperCase()]; klT = setTimeout(kleurNu, 90); });
    el.addEventListener('keydown', function(e){
      if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); return doe(S('.cbo-vraag').hidden ? 'sluit' : 'blijf'); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !kijk){ e.preventDefault(); return doe('ongedaan'); }
      if (e.key === 'Tab' && !S('.cbo-vraag').hidden){ var b = S('.cbo-vraag').querySelectorAll('button'), i = [].indexOf.call(b, document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
    });
    nu = { el: el, toneel: function(){ return T; }, ontwerp: function(){ return x; }, vuil: vuil, doe: doe, weg: function(){ if (dood) return; dood = true; teller++; clearTimeout(klok); clearTimeout(klT); clearTimeout(zeg.k); if (T) T.weg(); T = H = null; el.remove(); } };
    teken(); el.classList.add('laadt'); S('[data-d=sluit]').focus({ preventScroll: true });
    /* de gezichten horen erbij, maar de bus wacht er niet eindeloos op */
    var gz = Promise.resolve(o.ploeg && window.AVATAR ? o.ploeg() : []).then(function(l){ return Promise.all((l || []).slice(0, 26).map(function(n){ return TN.plaatje(window.AVATAR.svg(n, 240, '', { stemming: 'blij' }), 200); })); }).then(function(l){ return l.filter(Boolean); }).catch(function(){ return []; });
    Promise.all([TN.logo(club), TN.fonts(), Promise.race([gz, new Promise(function(k){ setTimeout(k, 5000, []); })])]).then(function(r){ if (dood) return; LG = r[0]; KP = r[2]; stalen(); begin(); });
    return nu;
  }
  function sluiten(){ if (!nu) return true; nu.doe('sluit'); return !nu; }
  function opruimen(){ if (nu){ var n = nu; nu = null; n.weg(); } }
  return { openen: openen, sluiten: sluiten, opruimen: opruimen, bouw: bouw, kijk: function(){ return nu; } };
})();
