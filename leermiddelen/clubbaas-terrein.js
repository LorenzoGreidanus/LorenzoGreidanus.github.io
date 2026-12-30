/* CBW_TERREIN: het clubterrein van Clubbaas in 3D (update 2.3). Ligt bovenop clubbaas-toneel.js en het echte stadion uit clubbaas-3d.js.
     CBW_TERREIN.openen(o)   o: { club, naar(id, gebouw), acties(id), ontwerp, licht(aan), dicht(), avond: true | false | niets (kijkt naar de klok), nu, el, draai }
                             acties: [{ id, tekst, stil }] zijn de knoppen in het paneel (anders een knop met naar(id));
                             ontwerp: het spandoek hangt op de tribune als CBW_DOEK er is; licht(aan) meldt de avondknop
                             zonder el schermvullend; geeft { klaar, zet(club), avond(aan), ga(id), sluiten() }
     CBW_TERREIN.sluiten()   sluit wat er open staat en ruimt alles op
   De club heeft de velden van publiek() op de server: stadion, complex, medisch, academie, jobs, k1, k2, naam, stadionNaam, spelers.
   Nodig: clubbaas-terrein-bouw.js (CBW_BOUW). metDeel('terrein') in clubbaas-later.js laadt alles pas als iemand het terrein opent. */
window.CBW_TERREIN = (function(){
  'use strict';
  var PI = Math.PI, C = window.CLUBBAAS, R = C.REGELS, K = TONEEL.K, LX = 52.5, LZ = 34, open = null;
  function klem(x, a, b){ return x < a ? a : x > b ? b : x; }
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function duizend(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, '.'); }
  function hoofd(t){ return t.charAt(0).toUpperCase() + t.slice(1); }

  /* ---------- wat er staat: niveaus, plekken en teksten ---------- */
  var B = window.CBW_BOUW, wegZ = B.wegZ, niveaus = B.niveaus, bouwt = B.bouwt, VELD = B.VELD, V0 = B.V0, V1 = B.V1, randW = B.randW, randO = B.randO, maatR = B.maatR, decor = B.decor, grond = B.grond, losse = B.losse, huidigR = 0;

  function gebouwen(c, nu){
    var n = niveaus(c), b = bouwt(c, nu), W = wegZ(n.stadion), sb = LX + [0, 11, 14, 15, 21, 25, 29, 30][n.stadion], sh = [0, 9, 10, 12, 17, 20, 23, 24][n.stadion], vl = R.trainingen(n.complex);
    var hal = n.complex >= 6, veld = Math.min(3, vl), x0 = VELD[veld - 1][0];
    function tri(i){ return R.tribune(i) + (i === 7 ? '' : ' met ' + duizend(R.plaatsen(i)) + ' plaatsen'); }
    return [
      { id: 'stadion', naam: 'Stadion', kop: c.stadionNaam || 'Stadion', niv: n.stadion, max: R.stadionMax, werk: b.stadion, doos: [[-sb, 0, n.stadion === 1 ? -50 : -LZ - sb + LX], [sb, sh, n.stadion <= 2 ? 46 : LZ + sb - LX]], anker: n.stadion <= 3 ? [-34, sh, -38] : [0, sh + 1, -LZ], cam: b.stadion ? { a: -0.95, h: 0.4, af: 150 + n.stadion * 13, doel: [-26, 2, 6] } : { a: -0.5, h: 0.44, af: 138 + n.stadion * 13, doel: [0, 2, 12] },
        nu: hoofd(tri(n.stadion)) + '.', extra: 'Elke thuiswedstrijd in de competitie levert ' + R.recette(n.stadion) + ' munten aan kaartjes op.', dan: n.stadion < 7 ? tri(n.stadion + 1) : '', knop: 'Naar je stadion' },
      { id: 'training', naam: 'Training', kop: 'Trainingscomplex', niv: n.complex, max: R.complexMax, werk: b.complex, doos: [[x0, 0, W + V0], [-13, 3, W + V1]], dozen: [[[-44, 0, W + 9], [-20, 8, W + 25]]].concat(hal || n.complex >= 3 ? [[[hal ? -104 : -84, 0, W + (hal ? 10 : 7)], [hal ? -56 : -58, hal ? 12 : 7, W + 28]]] : []), anker: hal ? [-80, 13, W + 20] : n.complex >= 3 ? [-58, 8, W + 20] : [(x0 - 14) / 2, 5, W + 40],
        cam: b.complex ? { a: -0.3, h: 0.46, af: [0, 92, 104, 118, 76, 122][n.complex], doel: [[0, -44, -56, -66, -36, -72][n.complex], 3, W + [0, 30, 32, 34, 24, 34][n.complex]] } : { a: -0.3, h: 0.5, af: [0, 74, 96, 104, 126, 128, 128][n.complex], doel: [[0, -28, -42, -46, -60, -60, -60][n.complex], 0, W + 40] },
        nu: (vl === 1 ? 'Een trainingsveld' : ['', '', 'Twee', 'Drie', 'Vier'][vl] + ' plekken om te trainen') + ' en ' + R.selectieMax(n.complex) + ' plekken in je selectie.', extra: 'Je kunt hier trainen tot niveau ' + R.maxTraining(n.complex) + '.', dan: n.complex < 6 ? 'training tot niveau ' + R.maxTraining(n.complex + 1) + (R.trainingen(n.complex + 1) > vl ? n.complex === 5 ? ' en een overdekte hal' : ' en een veld erbij' : '') : '', knop: 'Naar de training' },
      { id: 'clubhuis', naam: 'Clubhuis', kop: 'Clubhuis', niv: n.complex, max: R.complexMax, meegroei: 1, doos: [[13, 0, W + 8], [42, [0, 5, 6, 7, 7, 10, 11][n.complex], W + 26]], anker: [27, [0, 5.4, 7, 8, 8.5, 10.5, 12][n.complex], W + 17], cam: { a: -0.35, h: 0.4, af: [0, 40, 44, 48, 50, 52, 56][n.complex], doel: [27, 3, W + 19] },
        nu: 'Hier begint je dag als clubbaas. Je ziet wat er speelt en wat je nog moet doen.', extra: 'Het clubhuis groeit vanzelf mee met je trainingscomplex.', dan: '', knop: 'Naar je clubhuis' },
      { id: 'academie', naam: 'Academie', kop: 'Jeugdacademie', niv: n.academie, max: R.academieMax, doos: [[49, 0, W + (n.academie < 2 ? 30 : 8)], [n.academie >= 4 ? 105 : n.academie === 3 ? 99 : 79, n.academie >= 4 ? 13 : n.academie > 1 ? 6 : 3, W + 57]], anker: n.academie < 2 ? [64, 3, W + 42] : [64, n.academie >= 4 ? 15 : 7, W + 18], cam: { a: -0.25, h: 0.36, af: [0, 50, 62, 74, 80][n.academie], doel: [[0, 63, 64, 71, 74][n.academie], 2, W + [0, 40, 32, 30, 30][n.academie]] },
        nu: hoofd(R.academieNaam(n.academie)) + ', voor spelers tot kwaliteit ' + R.academieTot[n.academie] + '.', extra: 'Een speler gaat ' + R.academieDagen + ' dagen weg en komt ' + R.academiePlus + ' beter terug.' + (R.academiePlekken(n.academie) > 1 ? ' Er kunnen twee spelers tegelijk heen.' : ''), dan: n.academie < 4 ? R.academieNaam(n.academie + 1) + ', tot kwaliteit ' + R.academieTot[n.academie + 1] : '', knop: 'Naar de academie' },
      { id: 'medisch', naam: 'Medisch', kop: ['', 'Medische staf', 'Fysiopraktijk', 'Medische post', 'Medisch centrum'][n.medisch], niv: n.medisch, max: R.medischMax, doos: [[16, 0, W + 51], [41, [0, 3, 5, 6, 10][n.medisch], W + 68]], anker: [28, [0, 3.4, 6.5, 6.5, 11][n.medisch], W + 59], cam: { a: -0.35, h: 0.34, af: [0, 34, 40, 46, 52][n.medisch], doel: [28, 2, W + 62] },
        nu: n.medisch < 2 ? 'Je hebt nog geen medische staf. Er staat alleen een bank met een verbanddoos.' : 'Hier werkt ' + R.medischNaam(n.medisch).replace(/^een medisch centrum/, 'een heel medisch team') + '.', extra: n.medisch < 2 ? 'Neem een fysiotherapeut aan, dan zijn je spelers sneller fit.' : 'Je spelers herstellen ' + Math.round((R.medischHerstel[n.medisch] - 1) * 100) + '% sneller en blessures duren ' + Math.round((1 - R.medischBlessure[n.medisch]) * 100) + '% korter.', dan: n.medisch < 4 ? R.medischNaam(n.medisch + 1) : '', knop: 'Naar de medische staf' }
    ];
  }

  /* ---------- openen ---------- */
  function openen(o){
    sluiten(); var c = o.club, nu = function(){ return o.nu || Date.now(); }, vorig = document.activeElement, vol = !o.el, el = document.createElement('div'), T = null, dood = false, G, gekozen = '', LS = [], loos = [], laag, beurt = 0, paneel, L = [];
    var uur = new Date(nu()).getHours(), avond = o.avond == null ? uur >= 18 || uur < 7 : !!o.avond;
    el.className = 'ct' + (vol ? ' ct-vol' : ''); if (vol){ el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); } else el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Het terrein van ' + c.naam);
    el.innerHTML = '<div class="ct-toneel tn-vak"></div><div class="ct-labels"></div><div class="ct-kop"><strong>' + esc('Het terrein van ' + c.naam) + '</strong><span class="ct-rek"></span><button type="button" class="ct-knop ct-over" data-ct="over" hidden>Overzicht</button><button type="button" class="ct-knop ct-licht" data-ct="avond" aria-pressed="' + avond + '"><i aria-hidden="true"></i><span>Avond</span></button>' + (vol ? '<button type="button" class="ct-knop ct-x" data-ct="dicht" aria-label="Sluiten"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 4 16 16M16 4 4 16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>' : '') + '</div><div class="ct-paneel" hidden></div><p class="ct-laden">Het terrein wordt klaargezet</p>';
    (o.el || o['in'] || document.body).appendChild(el); if (vol) document.documentElement.classList.add('ct-slot');
    var vak = el.querySelector('.ct-toneel'); laag = el.querySelector('.ct-labels'); paneel = el.querySelector('.ct-paneel'); G = gebouwen(c, nu());
    function hoor(t, e, f){ t.addEventListener(e, f); L.push([t, e, f]); }
    hoor(el, 'click', function(e){ var b = e.target.closest('[data-ct]'); if (!b) return; var w = b.getAttribute('data-ct'); if (w === 'dicht') klaar(); if (w === 'over') overzicht(true); if (w === 'avond'){ zetAvond(!avond); if (o.licht) o.licht(avond); } if (w === 'naar' && o.naar) o.naar(b.getAttribute('data-id'), gekozen); if (w === 'doe' && o.doe && !b.disabled){ b.disabled = true; var fl = b.nextElementSibling; fl.hidden = true; o.doe(b.getAttribute('data-id'), function(fout){ if (dood) return; if (!fout){ var h = paneel.querySelector('h3'); if (h) h.focus({ preventScroll: true }); return; } b.disabled = false; fl.textContent = fout; fl.hidden = false; }); } if (w === 'draai3d') begin(true); if (w === 'kies') kies(b.getAttribute('data-id'), true); });
    hoor(vol ? document : el, 'keydown', function(e){ if (e.defaultPrevented || vol && !el.contains(e.target) && e.target !== document.body) return; if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); if (gekozen) overzicht(true); else if (vol) klaar(); return; } if (e.key === 'Tab' && vol){ var l = Array.prototype.filter.call(el.querySelectorAll('button,canvas[tabindex]'), function(b){ return !b.disabled && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden'; }), i = l.indexOf(document.activeElement); if (!l.length) return; if (e.shiftKey ? i <= 0 : i === l.length - 1){ e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } } });
    function klaar(){ sluit(); if (o.dicht) o.dicht(); }
    function zetAvond(a){ avond = a; el.querySelector('.ct-licht').setAttribute('aria-pressed', a); if (T && !T.plat) T.avond(a); else if (T && T.reden === 'rustig') begin(false); }

    /* ---------- de camera: het hele terrein past in beeld, tussen de kop en de rand ---------- */
    function werk(){ return !!bouwt(c, nu()).complex; }
    function laagBeeld(){ return vak.clientHeight < 480 && vak.clientWidth > vak.clientHeight * 1.3; }
    /* op een staand of laag beeld zie je verder weg: dan loopt de grond ook verder door */
    function halveR(){ return maatR(c, werk()) + (vak.clientHeight > vak.clientWidth * 1.2 ? 80 : laagBeeld() ? 150 : 0); }
    function hoeken(){ var n = niveaus(c), W = wegZ(n.stadion), s = G[0].doos, p = []; [[s[0][0], s[0][2]], [s[1][0], s[0][2]], [s[0][0], s[1][2]], [s[1][0], s[1][2]]].forEach(function(q){ p.push([q[0], s[1][1], q[1]], [q[0], 0, q[1]]); }); p.push([0, s[1][1] + 6, s[0][2]]); [randW(n.complex, werk()), randO(n.academie)].forEach(function(x){ p.push([x, 0, W + 10], [x, 0, W + 84], [x, 8, W + 20]); }); return p; }
    function overCam(){
      var b = vak.clientWidth || 960, h = vak.clientHeight || 540, v = b / h, lg = laagBeeld(), a = v > 1.15 ? -0.4 : -0.22, hg = lg ? 0.33 : v > 1.15 ? 0.5 : 0.86, fov = 0.5, fl = h / 2 / Math.tan(fov / 2), m = lg ? { l: 4, r: 4, b: 52, o: 0 } : v > 1.15 ? { l: 24, r: 24, b: 74, o: 18 } : { l: -22, r: -14, b: 92, o: 24 }, pt = hoeken(), af = 300, d = [0, 0, 60], k;
      var f = [-Math.sin(a) * Math.cos(hg), -Math.sin(hg), -Math.cos(a) * Math.cos(hg)], r = [Math.cos(a), 0, -Math.sin(a)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      for (k = 0; k < 24; k++){ var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pt.forEach(function(p){ var q = [p[0] - d[0], p[1] - d[1], p[2] - d[2]], z = q[0] * f[0] + q[1] * f[1] + q[2] * f[2] + af, x = (q[0] * r[0] + q[2] * r[2]) * fl / z, y = -(q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) * fl / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
        var s = Math.max((x1 - x0) / (b - m.l - m.r), (y1 - y0) / (h - m.b - m.o)); af *= 1 + (s - 1) * 0.7; var mx = ((x0 + x1) / 2 - (m.l - m.r) / 2) * af / fl, my = ((y0 + y1) / 2 - (m.b - m.o) / 2) * af / fl; d[0] += r[0] * mx * 0.7; d[2] += r[2] * mx * 0.7; /* omhoog of omlaag in beeld wordt vooruit of achteruit over de grond */ d[0] += Math.sin(a) * my / Math.sin(hg) * 0.7; d[2] += Math.cos(a) * my / Math.sin(hg) * 0.7; }
      return { a: a, h: hg, z: 1, af: af, doel: d };
    }
    function richt(q, traag){ /* schuif het doel zo op dat het paneel het gebouw niet bedekt */
      var b = vak.clientWidth, h = vak.clientHeight, laagte = b < 700 && h > b, k = Object.assign({ z: 1 }, q.cam), fl = h / 2 / Math.tan(0.25), af = k.af * Math.max(1, (laagte ? 0.95 : 1.05) / (b / h)), pb = laagte ? 0 : 360, ph = laagte ? Math.min(paneel.offsetHeight || 260, h * 0.5) : 0, sx = pb / 2 * af / fl, sy = (ph - 60) / 2 * af / fl / Math.sin(k.h); if (laagte) af *= 1.02;
      k.af = af; k.doel = [k.doel[0] + Math.cos(k.a) * sx + Math.sin(k.a) * (laagte ? sy : 0), k.doel[1], k.doel[2] - Math.sin(k.a) * sx + Math.cos(k.a) * (laagte ? sy : 0)]; T.naar(k, traag || 2.8);
    }
    function overzicht(focus){ var was = gekozen; gekozen = ''; paneel.hidden = true; el.classList.remove('ct-dicht'); el.querySelector('.ct-over').hidden = true; if (T && !T.plat){ T.wijs(null); T.naar(overCam(), 2.8); } if (focus && was){ var k = laag.querySelector('[data-id="' + was + '"]'); if (k){ k.classList.remove('uit'); k.focus({ preventScroll: true }); } } }
    function kies(id, focus){
      var q = G.filter(function(x){ return x.id === id; })[0]; if (!q) return; gekozen = id; paneel.innerHTML = inhoud(q); paneel.hidden = false; el.classList.add('ct-dicht'); el.querySelector('.ct-over').hidden = false;
      if (T && !T.plat){ T.wijs(null); richt(q); } if (focus !== false){ var k = paneel.querySelector('h3'); k.focus({ preventScroll: true }); }
    }
    function bolletjes(q){ var s = '', i; for (i = 1; i <= q.max; i++) s += '<i' + (i <= q.niv ? ' class="aan"' : q.werk && i === q.niv + 1 ? ' class="werk"' : '') + '></i>'; return '<span class="ct-bol" aria-hidden="true">' + s + '</span>'; }
    function inhoud(q){
      var w = q.werk, over = w && w.eind ? Math.max(1, Math.ceil((w.eind - nu()) / 36e5 - .1)) : 0;
      return '<div class="ct-pk"><h3 tabindex="-1">' + esc(q.kop) + '</h3><button type="button" class="ct-sluit" data-ct="over" aria-label="Terug naar het overzicht"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4 16 16M16 4 4 16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div><p class="ct-niv">' + bolletjes(q) + 'Niveau ' + q.niv + ' van ' + q.max + '</p>' + (w ? '<p class="ct-werk">Er wordt gebouwd aan niveau ' + (q.niv + 1) + (over ? '. Klaar over ' + (over > 47 ? Math.ceil(over / 24) + ' dagen' : over + ' uur') : '') + '.</p>' : '') + '<p>' + esc(q.nu) + ' ' + esc(q.extra) + '</p>' + (q.dan && !w ? '<p class="ct-dan"><b>Volgend niveau:</b> ' + esc(q.dan) + '.</p>' : !q.dan && !q.meegroei ? '<p class="ct-dan">Dit is het hoogste niveau.</p>' : '') + '<div class="ct-acties">' + (o.acties && o.acties(q.id) || [{ id: q.id, tekst: q.knop }]).map(function(a){ if (a.doe) return '<button type="button" class="ct-naar ct-bouw" data-ct="doe" data-id="' + a.id + '"' + (a.uit ? ' disabled' : '') + '><span>' + esc(a.tekst) + '</span><small>' + esc(a.klein) + '</small></button><p class="ct-fout" role="alert" hidden></p>'; return '<button type="button" class="ct-naar' + (a.stil ? ' ct-stil' : '') + '" data-ct="naar" data-id="' + a.id + '">' + esc(a.tekst) + '</button>'; }).join('') + '</div>';
    }

    /* ---------- de labels: gewone knoppen boven het gebouw, met een lijntje; ze schuiven uit elkaar ---------- */
    function labels(){
      laag.innerHTML = ''; LS = G.map(function(q){ var b = document.createElement('button'), l = document.createElement('i'); b.type = 'button'; b.className = 'ct-label' + (q.werk ? ' werk' : ''); b.setAttribute('data-ct', 'kies'); b.setAttribute('data-id', q.id); b.setAttribute('aria-label', q.naam + ', niveau ' + q.niv + ' van ' + q.max + (q.werk ? ', er wordt gebouwd' : '')); b.innerHTML = '<b>' + esc(q.naam) + '</b><span>' + (q.werk ? 'in aanbouw' : 'niveau ' + q.niv) + '</span>'; l.className = 'ct-lijn'; laag.appendChild(l); laag.appendChild(b); var s = { q: q, b: b, l: l, w: 0, h: 0 }; ['pointerenter', 'focus'].forEach(function(e){ b.addEventListener(e, function(){ if (T && !T.plat) T.wijs(doelVan(q.id)); }); }); ['pointerleave', 'blur'].forEach(function(e){ b.addEventListener(e, function(){ if (T && !T.plat) T.wijs(null); }); }); return s; });
    }
    function doelVan(id){ return loos.doelen && loos.doelen.filter(function(d){ return d.id === id; })[0]; }
    /* het vak om een gebouw in beeld, en welk deel van een ander gebouw een label bedekt */
    function omtrek(d){ var r = [1e9, 1e9, -1e9, -1e9], i; for (i = 0; i < 8; i++){ var p = T.schermplek([d[i & 1][0], d[i >> 1 & 1][1], d[i >> 2][2]]); if (!p || !p.voor) return null; r = [Math.min(r[0], p.x), Math.min(r[1], p.y), Math.max(r[2], p.x), Math.max(r[3], p.y)]; } return r; }
    function bedekt(s, y, l){ var m = 0; l.forEach(function(q){ var v = q.vak; if (q === s || !v || q.q.id === 'stadion') return; var a = Math.min(s.x + s.w / 2, v[2]) - Math.max(s.x - s.w / 2, v[0]), b = Math.min(y, v[3]) - Math.max(y - s.h, v[1]); if (a > 0 && b > 0) m = Math.max(m, a * b / Math.max(1, (v[2] - v[0]) * (v[3] - v[1]))); }); return m; }
    var maatW = 0;
    function plaats(){
      if (!T || T.plat) return; var b = vak.clientWidth, h = vak.clientHeight, smal = b < 700 && h > b, i, j, k, l = []; if (b !== maatW){ maatW = b; LS.forEach(function(s){ s.w = 0; }); }
      LS.forEach(function(s){ if (!s.w){ s.w = s.b.offsetWidth; s.h = s.b.offsetHeight; } var p = T.schermplek(s.q.anker), uit = !p || !p.voor || p.x < -10 || p.x > b + 10 || p.y < 20 || p.y > h + 10 || s.q.id === gekozen; if (!uit && gekozen){ if (smal ? p.y > h - paneel.offsetHeight - 20 : p.x > b - 380) uit = true; } s.b.classList.toggle('uit', uit); s.l.classList.toggle('uit', uit); if (uit) return; s.ax = p.x; s.ay = p.y; s.x = klem(p.x, s.w / 2 + 6, b - s.w / 2 - 6); s.y = p.y - 16; l.push(s); });
      if (smal) l.forEach(function(s){ s.vak = omtrek(s.q.doos); }); if (smal) l.forEach(function(s){ /* ligt het label over een ander gebouw, dan komt het onder zijn eigen gebouw: zo raak je met een tik altijd het goede */ var v = s.vak, o2 = bedekt(s, s.y, l); if (o2 > 0.2 && v){ var y2 = v[3] + 8 + s.h; if (y2 < h - 6 && bedekt(s, y2, l) < o2){ s.y = y2; s.ay = v[3]; s.onder = 1; return; } } s.onder = 0; });
      l.sort(function(p, q){ return q.ay - p.ay; });
      for (i = 0; i < l.length; i++) for (k = 0; k < 6; k++){ var om = false; for (j = 0; j < i; j++){ var p = l[i], q = l[j]; if (Math.abs(p.x - q.x) < (p.w + q.w) / 2 + 6 && p.y > q.y - q.h - 6 && p.y - p.h < q.y + 6){ p.y = q.y - q.h - 7; om = true; } } if (!om) break; }
      /* niet onder de kop: dan van bovenaf weer naar beneden duwen */
      var boven = (smal ? 64 : 62); l.slice().reverse().forEach(function(p, i2, r){ p.y = Math.max(p.y, boven + p.h); for (j = 0; j < i2; j++){ var q = r[j]; if (Math.abs(p.x - q.x) < (p.w + q.w) / 2 + 6 && p.y - p.h < q.y + 6 && p.y > q.y - q.h) p.y = q.y + p.h + 7; } });
      l.forEach(function(s){ s.b.style.transform = 'translate(' + (s.x - s.w / 2).toFixed(1) + 'px,' + (s.y - s.h).toFixed(1) + 'px)'; var dx = s.ax - klem(s.ax, s.x - s.w / 2 + 12, s.x + s.w / 2 - 12), lx = s.ax - dx, dy = s.onder ? 0 : Math.max(0, s.ay - s.y), len = s.onder ? 0 : Math.hypot(dx, dy); s.l.style.transform = 'translate(' + lx.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) rotate(' + Math.atan2(-dx, dy).toFixed(3) + 'rad)'; s.l.style.height = len.toFixed(1) + 'px'; });
    }

    /* ---------- het toneel ---------- */
    function doelen(){ (loos.doelen || []).forEach(function(d){ d.weg(); }); loos.doelen = []; G.forEach(function(q){ [q.doos].concat(q.dozen || []).forEach(function(ds, i){ var l = null; loos.doelen.push(T.doel({ id: q.id, naam: q.naam, doos: ds, vak: [(ds[0][0] + ds[1][0]) / 2, (ds[0][2] + ds[1][2]) / 2, (ds[1][0] - ds[0][0]) / 2 + 1, (ds[1][2] - ds[0][2]) / 2 + 1], doe: function(){ kies(q.id, false); } })); LS.forEach(function(s){ if (s.q === q && !i) loos.doelen[loos.doelen.length - 1].el = s.b; }); }); }); }
    function maakLos(){ var nr = ++beurt; loos.forEach(function(q){ q.weg(); }); var d = loos.doelen; loos = losse(T, c, nu(), function(){ return nr !== beurt; }); loos.doelen = d; doelen(); }
    function opties(){ B.R(huidigR = halveR()); var k = overCam(); return { label: 'Het terrein van ' + c.naam + ' met het stadion, de training, het clubhuis, de academie en de medische staf.', stadion: c, R: huidigR, schaduw: Math.min(huidigR - 30, 215), mist: [huidigR - (vak.clientHeight > vak.clientWidth * 1.2 ? 95 : 38), huidigR - 3], zonderBomen: true, avond: avond, cam: { a: k.a, h: k.h, af: k.af, doel: k.doel, fov: 0.5, breed: 0.01, hMin: 0.14, hMax: 1.35, zMin: 0.3, zMax: 1.25 }, draai: o.draai == null ? 0 : o.draai,
      decor: function(h, info){ decor(h, info, c, nu()); }, grond: function(g, r, info){ grond(g, r, info, c, werk()); }, modellen: function(t){ T = t; labels(); maakLos(); doek(t); t.naTeken(plaats); }, naast: function(){ if (gekozen) overzicht(false); } }; }
    /* het spandoek van de club op zijn eigen tribune */
    function doek(t){ if (o.ontwerp && window.CBW_DOEK) CBW_DOEK.hang(t, c, o.ontwerp, { ver: true }); }
    function metDoek(f){ return o.ontwerp && window.CBW_DOEK ? CBW_DOEK.metDoek(c, f, o.ontwerp) : f(); }
    var af;
    function begin(dwing){
      var nr = ++beurt; if (T) T.weg(); T = null; loos = []; el.classList.remove('ct-plat', 'ct-rustig'); laag.innerHTML = ''; el.querySelector('.ct-laden').hidden = false; var op = opties(); op.dwing = !!dwing; op.plat = function(v, reden){ if (reden === 'rustig' && !dwing) rustig(v); else plat(v); };
      var t = T = metDoek(function(){ return TONEEL.maak(vak, op); }); return t.klaar.then(function(goed){ if (dood || T !== t) return false; el.querySelector('.ct-laden').hidden = true; if (goed && !t.plat && window.ResizeObserver && !af){ af = new ResizeObserver(function(){ if (!T || T.plat || dood) return; var k = overCam(); Object.assign(T.grenzen, { a: k.a, h: k.h, af: k.af, doel: k.doel }); if (gekozen) richt(G.filter(function(q){ return q.id === gekozen; })[0], 11); else T.naar(k, 11); }); af.observe(vak); } return goed; });
    }
    /* minder beweging: een stilstaande prent met de labels op hun plek */
    function rustig(v){ var op = opties(), nr = beurt; labels(); el.classList.add('ct-rustig'); op.modellen = function(t){ losse(t, c, nu(), function(){ return false; }); doek(t); }; op.prentKlaar = function(t){ var ec = T; t.stap(0.01); var s = LS; T = t; plaats(); T = ec; }; metDoek(function(){ return TONEEL.prent(op, vak.clientWidth || 960, vak.clientHeight || 540); }).then(function(cv){ if (dood || !cv || nr !== beurt) return; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', op.label); v.appendChild(cv); var b = document.createElement('button'); b.type = 'button'; b.className = 'ct-draai3d'; b.setAttribute('data-ct', 'draai3d'); b.textContent = 'Toch ronddraaien'; v.appendChild(b); }); }
    /* geen 3D: de tekeningen die het spel al heeft, elk als een kaart */
    function plat(v){ var t = window.CBTEKEN, n = niveaus(c); laag.innerHTML = ''; el.classList.add('ct-plat'); function pl(q){ if (!t) return ''; return q.id === 'stadion' ? t.stadionSvg(n.stadion, c) : q.id === 'training' ? t.complexSvg(n.complex, c, 0, !!q.werk) : q.id === 'academie' ? t.academieSvg(n.academie, c) : q.id === 'medisch' ? t.medischSvg(n.medisch, c) : C.clubLogo(c, 120); } v.innerHTML = '<div class="ct-kaarten">' + G.map(function(q){ return '<button type="button" class="ct-kaart" data-ct="kies" data-id="' + q.id + '"><span class="ct-tek">' + pl(q) + '</span><b>' + esc(q.naam) + '</b><span>Niveau ' + q.niv + ' van ' + q.max + '</span></button>'; }).join('') + '</div>'; }

    /* een andere stand van de club: wat veranderd is, groeit uit de grond */
    function zet(nieuw){
      var oud = niveaus(c), nn = niveaus(nieuw), ow = Object.keys(bouwt(c, nu())).join(); c = nieuw; G = gebouwen(c, nu()); var wat = Object.keys(nn).filter(function(k){ return nn[k] !== oud[k]; }), nw = Object.keys(bouwt(c, nu())).join(), hou = gekozen;
      function erna(){ if (hou) kies(hou, false); else if (T && !T.plat) T.naar(overCam(), 4); }
      if (!T || T.plat || nn.stadion !== oud.stadion || halveR() !== huidigR){ var ad = T && !T.plat && T.stil; return begin(ad).then(function(){ erna(); }); }
      var W = wegZ(nn.stadion), gv = wat[0] === 'complex' || (!wat.length && ow !== nw) ? [-10, W + 45, 104, 40] : wat[0] === 'academie' ? [78, W + 30, 32, 29] : wat[0] === 'medisch' ? [28, W + 54, 16, 12] : null, nr = beurt; if (gv && wat[0] === 'complex') gv = [-31, W + 42, 80, 40];
      loos.forEach(function(q){ q.weg(); }); var d = loos.doelen; loos = []; loos.doelen = d;
      return metDoek(function(){ return T.zet({ stadion: c, decor: function(h, i){ decor(h, i, c, nu()); }, grond: function(g, r, i){ grond(g, r, i, c, werk()); } }, gv); }).then(function(goed){ if (!goed || dood) return; var k = overCam(); Object.assign(T.grenzen, { a: k.a, h: k.h, af: k.af, doel: k.doel }); labels(); maakLos(); erna(); });
    }
    function sluit(){ if (dood) return; dood = true; beurt++; if (af) af.disconnect(); if (T) T.weg(); T = null; L.forEach(function(q){ q[0].removeEventListener(q[1], q[2]); }); el.remove(); if (vol) document.documentElement.classList.remove('ct-slot'); LS = loos = []; if (open === api) open = null; if (vorig && vorig.focus && document.contains(vorig)) vorig.focus({ preventScroll: true }); }
    var api = { el: el, zet: zet, avond: zetAvond, ga: function(id){ if (id) kies(id, false); else overzicht(false); }, sluiten: sluit, toneel: function(){ return T; }, gebouwen: function(){ return G; } }; open = api;
    api.klaar = begin(false); if (vol){ var kx = el.querySelector('[data-ct=dicht]'); kx.focus({ preventScroll: true }); }
    return api;
  }
  function sluiten(){ if (open) open.sluiten(); }
  return { openen: openen, sluiten: sluiten, kan: TONEEL.kan };
})();
