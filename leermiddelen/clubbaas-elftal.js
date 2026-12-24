/* CBW_ELFTAL: de elftalfoto (update 2.2). De elf van je basis voor je eigen tribune, met hun vaste rugnummers. Laadt pas als je hem opent.
     CBW_ELFTAL.openen({ club, ontwerp, sluit() })   het scherm: tenue, licht, gezichten en plekken kiezen, dan printen of bewaren. Er gaat niets naar de server
     CBW_ELFTAL.foto({ club, ontwerp }, keuze)       de foto als canvas (Promise), met c.bijschrift. keuze: { vorm: 'a4' of 'krant', tenue: 'thuis' of 'uit',
                                                     licht: 'dag' of 'avond', blij, draai, plat }
     CBW_ELFTAL.sluiten()
   Met CBW_DOEK en een ontwerp erbij (update 2.3) hangen je spandoek en je sjaals op de foto. Zonder 3D: dezelfde opstelling, plat getekend.
   Nodig: avatar, clubbaas-data, -tenue, -embleem, clubbaas-toneel.js en clubbaas-elftal.css; clubbaas-3d.js voor het beeld in 3D */
window.CBW_ELFTAL = (function(){
  'use strict';
  var TN = window.TONEEL, C = window.CLUBBAAS, K = TN.K, W = null, nu = null;
  function esc(t){ return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------- de elftalfoto ---------- */
  var MAAT = { a4: [2000, 1414], krant: [1200, 960] };
  /* achter zes, voor vijf; de keeper staat achter in het midden. draai: een andere volgorde */
  function rijen(l, draai){ var k = l[0], r = l.slice(1), n = Math.ceil(l.length / 2) - 1, i; for (i = 0; i < (draai || 0) % 10; i++) r.push(r.shift()); if ((draai || 0) % 2) r = r.filter(function(q, j){ return j % 2; }).concat(r.filter(function(q, j){ return !(j % 2); })); var a = r.slice(0, n), v = r.slice(n); if (k) a.splice(Math.ceil(a.length / 2), 0, k); return { achter: a, voor: v }; }
  function voetbal(h, r){ h.bol(0, r, 0, r, r, r, '#FFFFFF', 0, 0.1, 26); var f = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, f); [[0, 1, f], [1, f, 0], [f, 0, 1]].forEach(function(q){ [-1, 1].forEach(function(a){ [-1, 1].forEach(function(b){ var v = q.map(function(e, i){ return e * (e === 1 ? a : e === f ? b : 0) / l; }); h.bol(v[0] * r * 0.73, r + v[1] * r * 0.73, v[2] * r * 0.73, r * 0.335, r * 0.335, r * 0.335, K.inkt, 0, 0, 16); }); }); }); }
  function fotoToneel(o, x, w){
    var club = o.club, l = TN.elf(club, w.tenue === 'uit'), R = rijen(l, w.draai), Z = -12, kits = C.tenues(club), nA = R.achter.length, bb = nA * 1.12 + 0.3, naam = club.naam.toUpperCase();
    return { label: 'De elftalfoto van ' + club.naam + '.', stadion: club, klein: true, avond: w.licht === 'avond', schaduw: 60, beweeg: false, zonderBomen: true,
      cam: { fov: 0.5 },
      modellen: function(T){
        /* een tribunetje van een trede; de voorkant in de clubkleur met de naam erop */
        T.model(function(h){ h.blok(0, 0, Z - 2.1, bb, 1.55, 1.15, K.wand); h.blok(0, 1.55, Z - 2.1, bb + 0.12, 0.16, 1.27, K.room); h.blok(0, 0, Z - 0.93, bb - 0.18, 0.12, 0.05, K.inkt); });
        T.schaduw({ x: 0, z: Z - 1.7, rx: bb * 1.22, rz: 2.4, k: 0.95 });
        R.achter.forEach(function(s, i){ T.schijf({ svg: TN.gezicht(s.naam, s.kit, w.blij), x: (i - (nA - 1) / 2) * 2.24, y: 1.71, z: Z - 1.75, maat: 1.05, ring: s.kit.k1, kijk: 0, schaduw: 0.8 }); });
        R.voor.forEach(function(s, i){ T.schijf({ svg: TN.gezicht(s.naam, s.kit, w.blij), x: (i - (R.voor.length - 1) / 2) * 2.5, y: 0, z: Z + 0.55, maat: 1.05, ring: s.kit.k1, kijk: 0 }); });
        T.model(function(h){ voetbal(h, 0.46); }, { pos: [6.8, 0, Z + 0.95], hoek: 0.35, kantel: 0.3 }); T.schaduw({ x: 6.8, z: Z + 0.8, rx: 0.62, rz: 0.4, k: 1 });
        /* links het shirt van de ploeg en rechts dat van de keeper, los aan een kapstok */
        [[-1, w.tenue === 'uit' ? kits.uit : kits.thuis], [1, kits.keeper]].forEach(function(q, i){
          var X = q[0] * (bb + 1.15), zz = Z - 0.7; T.model(function(h){ h.draai(0, 0, 0, [[0, 0], [0.75, 0], [0.75, 0.12], [0.66, 0.18], [0, 0.18]], K.inkt, 0, 32); h.buis([0, 0.1, -0.16], [0, 4.62, -0.16], 0.075, K.inkt, 0, 0.075, 12, true); h.bol(0, 4.68, -0.16, 0.14, 0.14, 0.14, K.oker, 0, 0, 14); h.buis([-0.62, 4.3, -0.1], [0.62, 4.3, -0.1], 0.055, K.oker, 0, 0.055, 10, true); }, { pos: [X, 0, zz] });
          T.schaduw({ x: X, z: zz, rx: 1.05, rz: 0.75, k: 0.95 });
          var b = T.beeld({ b: 2.5, h: 2.5 * 130 / 120, nx: 14, ny: 6, bol: 0.2, pos: [X, 3.05, zz + 0.04], hoek: -q[0] * 0.12, zicht: false }); T.svgDoek(C.tenueSvg(q[1], 480, { nr: shirtNr(l, i), logo: club }), 1024, 1024).then(function(c){ if (!T.leeft()) return; b.verf(TN.knip(c)); b.zicht = true; });
        });
        /* de naam op het tribunetje, achter de voorste rij langs te zien */
        T.beeld({ b: bb * 2 - 0.5, h: 0.9, pos: [0, 0.98, Z - 0.93], nx: 1, ny: 1, plaat: TN.doek(1024, 64, function(g, b, h){ g.fillStyle = club.k1; g.fillRect(0, 0, b, h); }) });
        if (W && x) W.hang(T, club, x);
      } };
  }
  /* op het losse shirt het nummer van iemand die op de foto staat: links een aanvaller, rechts de keeper */
  function shirtNr(l, keeper){ var s = l.filter(function(q){ return keeper ? q.pos === 'KEE' : q.pos === 'AAN'; }), t = s.filter(function(q){ return q.nr === 10 || q.nr === 9; })[0] || s[0] || l[0]; return t && t.nr || null; }
  /* zonder spandoek kijkt de camera op een laag stadion iets hoger: dan staat het bord met het logo er heel op. Op niveau 1 hangt het logo boven het bord:
     daar kijkt hij altijd hoger, van iets verder weg */
  function fotoCam(T, metDoek){ var niv = T.info().M.niv, ob = niv >= 5; T.film(1, function(){ return { oog: [0, ob ? 3.4 : 5.2, 9.7], doel: [0, ob ? 4.15 : niv < 2 ? 4.55 : metDoek || niv > 3 ? 3.75 : 4.7, -12], fov: 0.45, breed: niv < 2 ? 1.95 : 1.83 }; }, null, true); T.stap(1); }
  function bijschrift(o, w){ var R = rijen(TN.elf(o.club, w.tenue === 'uit'), w.draai); function n(l){ return l.map(function(s){ return s.naam + (s.nr ? ' (' + s.nr + ')' : ''); }).join(', '); } return { achter: n(R.achter), voor: n(R.voor), tekst: 'De elf van ' + o.club.naam + '. Achter, van links naar rechts: ' + n(R.achter) + '. Voor: ' + n(R.voor) + '.', R: R }; }
  function platteFoto(o, x, w, b, h){ /* zonder 3D: dezelfde opstelling, plat getekend */
    var l = TN.elf(o.club, w.tenue === 'uit'), R = rijen(l, w.draai), c = TN.doek(b, h), g = c.getContext('2d'), s = b / 17.5, i, r = TN.reeks(5), a = w.licht === 'avond';
    g.fillStyle = a ? '#1B2456' : '#A9C4FA'; g.fillRect(0, 0, b, h); for (i = 0; i < 9; i++){ g.fillStyle = i % 2 ? '#2B3A80' : '#34448F'; g.fillRect(0, h * (0.06 + i * 0.06), b, h * 0.06 + 1); for (var j = 0; j < 70; j++) if (r() < 0.8){ g.fillStyle = r() < 0.75 ? o.club.k1 : o.club.k2; g.beginPath(); g.arc((j + 0.5) * b / 70, h * (0.09 + i * 0.06), b / 190, 0, 7); g.fill(); } }
    g.fillStyle = K.inkt; g.fillRect(0, h * 0.6, b, h * 0.03); g.fillStyle = K.veld; g.fillRect(0, h * 0.63, b, h * 0.37);
    return Promise.resolve(W && x ? W.tekenDoek(o.club, x, 1024) : null).then(function(d){ var db = b * 0.74; if (d) g.drawImage(d, (b - db) / 2, h * 0.09, db, db / 4); g.fillStyle = K.wand; g.fillRect(b / 2 - s * 7.6, h * 0.7, s * 15.2, h * 0.13); g.fillStyle = K.room; g.fillRect(b / 2 - s * 7.7, h * 0.69, s * 15.4, h * 0.018);
      return Promise.all(R.achter.map(function(q, i){ return [q, (i - (R.achter.length - 1) / 2) * 2.34, h * 0.69]; }).concat(R.voor.map(function(q, i){ return [q, (i - (R.voor.length - 1) / 2) * 2.5, h * 0.93]; })).map(function(e){ return TN.plaatje(TN.gezicht(e[0].naam, e[0].kit, w.blij), 256).then(function(p){ return [e, p]; }); })).then(function(l){ l.forEach(function(q){ var X = b / 2 + q[0][1] * s, Y = q[0][2] - s; g.fillStyle = 'rgba(11,16,54,.25)'; g.beginPath(); g.ellipse(X, q[0][2], s * 0.9, s * 0.18, 0, 0, 7); g.fill(); g.fillStyle = q[0][0].kit.k1; g.beginPath(); g.arc(X, Y, s * 1.08, 0, 7); g.fill(); if (q[1]) g.drawImage(q[1], X - s * 0.94, Y - s * 0.94, s * 1.88, s * 1.88); }); return c; }); });
  }
  function foto(o, w){
    W = window.CBW_DOEK || null;
    var club = o.club, x = W && o.ontwerp ? W.keur(o.ontwerp, club) : null; w = Object.assign({ vorm: 'a4', tenue: 'thuis', licht: 'dag', blij: true, draai: 0 }, w);
    var M = MAAT[w.vorm] || MAAT.a4, a4 = w.vorm !== 'krant', m = a4 ? 70 : 0, fb = M[0] - 2 * m, fh = a4 ? 1010 : 800, t = fotoToneel(o, x, w);
    var beeld = TN.kan() && !w.plat ? TN.fonts().then(function(){ return TN.logo(club); }).then(function(){ var maak = function(){ return TN.prent(t, fb, fh); }; t.prentKlaar = function(T){ fotoCam(T, !!(W && x)); }; return W && x ? W.metDoek(club, maak, x) : maak(); }).then(function(c){ return c || platteFoto(o, x, w, fb, fh); }) : platteFoto(o, x, w, fb, fh);
    return Promise.all([beeld, TN.logo(club), TN.fonts()]).then(function(r){
      var c = TN.doek(M[0], M[1]), g = c.getContext('2d'), n = bijschrift(o, w); g.fillStyle = a4 ? K.room : '#FFFFFF'; g.fillRect(0, 0, M[0], M[1]); g.drawImage(r[0], m, m, fb, fh); g.textBaseline = 'alphabetic'; g.fillStyle = K.inkt;
      function regels(tk, mt, br, dik){ g.font = (dik || 500) + ' ' + mt + 'px Poppins, system-ui, sans-serif'; var u = [], z = ''; tk.split(' ').forEach(function(q){ if (z && g.measureText(z + ' ' + q).width > br){ u.push(z); z = q; } else z = z ? z + ' ' + q : q; }); u.push(z); return u; }
      if (a4){
        var y = m + fh + 30, e = 210; if (r[1]) g.drawImage(r[1], m, y + 14, e, e); var X = m + e + 44, mt = 76; do { g.font = '700 ' + mt + 'px Poppins, sans-serif'; mt -= 3; } while (g.measureText(club.naam).width > 520); g.fillText(club.naam, X, y + 98);
        g.font = '500 30px Poppins, sans-serif'; g.fillStyle = '#46527A'; g.fillText('Seizoen ' + (club.seizoen || 1), X, y + 150); if (club.stadionNaam) g.fillText(club.stadionNaam, X, y + 192); g.fillStyle = club.k1; g.fillRect(m + 800, y + 22, 6, 214);
        X = m + 836; [['Achter', n.achter], ['Voor', n.voor]].forEach(function(q, i){ var yy = y + 48 + i * 122; g.fillStyle = K.inkt; g.font = '700 29px Poppins, sans-serif'; g.fillText(q[0], X, yy); g.fillStyle = K.inkt; regels(q[1], 28, fb - 836 - 122).slice(0, 3).forEach(function(z, j){ g.fillText(z, X + 122, yy + j * 39); }); });
      } else { g.fillStyle = '#2A3358'; var mt2 = 25, rr; do rr = regels(n.tekst, mt2--, M[0] - 48); while (rr.length > 4 && mt2 > 16); rr.forEach(function(z, i){ g.fillText(z, 24, fh + 42 + i * (mt2 + 10)); }); }
      c.bijschrift = n.tekst; return c;
    });
  }

  /* ---------- het scherm ---------- */
  var KEUS = [['vorm', 'Formaat', [['a4', 'Om te printen (A4)'], ['krant', 'Zonder rand']]], ['tenue', 'Tenue', [['thuis', 'Thuis'], ['uit', 'Uit']]], ['licht', 'Licht', [['dag', 'Overdag'], ['avond', 'In de avond']]], ['blij', 'Gezichten', [['ja', 'Lachen'], ['nee', 'Gewoon kijken']]]];
  function openen(o){
    if (nu) nu.weg(); var club = o.club, wf = { vorm: 'a4', tenue: 'thuis', licht: 'dag', blij: true, draai: 0 }, plaat = null, beurt = 0, dood = false, klok = 0, zegK = 0, inert = [], focus0 = document.activeElement, bij = o['in'] || document.body, el = document.createElement('div'), ov = document.documentElement.style.overflow;
    el.className = 'cbo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'De elftalfoto'); el.setAttribute('data-deel', 'foto');
    el.innerHTML = '<header><button type="button" class="cbo-terug" data-d="sluit"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Terug</span></button><h2>De elftalfoto</h2><span></span></header>' +
      '<main><section class="cbo-paneel" aria-label="Kiezen"><p class="cbo-uitleg">Je basiself voor je eigen tribune, met hun rugnummers.' + (o.ontwerp ? ' Je spandoek en je sjaals staan er ook op.' : '') + '</p>' + KEUS.map(function(k){ return '<fieldset class="cbo-groep"><legend>' + k[1] + '</legend><div class="cbo-rij">' + k[2].map(function(q){ return '<button type="button" class="cbo-pil" data-k="' + k[0] + '" data-w="' + q[0] + '">' + q[1] + '</button>'; }).join('') + '</div></fieldset>'; }).join('') +
      '<div class="cbo-groep"><button type="button" class="cbo-stil breed" data-d="wissel">Zet ze op een andere plek</button></div><div class="cbo-knoppen"><button type="button" class="cbo-hoofd" data-d="print" disabled>Printen</button><button type="button" class="cbo-stil" data-d="groot" disabled>Bekijk hem groot</button><button type="button" class="cbo-stil" data-d="plaatje" disabled>Bewaar als plaatje</button></div></section>' +
      '<section class="cbo-beeld" aria-label="De foto"><div class="cbo-foto"></div><p class="cbo-laadt" aria-hidden="true">Even lachen, de foto wordt gemaakt</p><button type="button" class="cbo-stil cbo-klein" data-d="klein" hidden>Maak weer klein</button></section></main><p class="cbo-meld" role="status" aria-live="polite"></p>';
    function $(q){ return el.querySelector(q); }
    [].forEach.call(bij.children, function(e){ if (!e.inert){ e.inert = true; inert.push(e); } }); bij.appendChild(el); document.documentElement.style.overflow = 'hidden';
    function zeg(t){ var m = $('.cbo-meld'); m.textContent = t; m.classList.toggle('aan', !!t); clearTimeout(zegK); if (t) zegK = setTimeout(function(){ m.classList.remove('aan'); }, 3600); }
    function knoppen(){ [].forEach.call(el.querySelectorAll('[data-k]'), function(b){ var w = wf[b.getAttribute('data-k')]; b.setAttribute('aria-pressed', b.getAttribute('data-w') === (w === true ? 'ja' : w === false ? 'nee' : w)); }); }
    function klaar(ja){ ['print', 'plaatje', 'groot'].forEach(function(d){ $('[data-d=' + d + ']').disabled = !ja; }); el.classList.toggle('laadt', !ja); }
    /* een klein beetje wachten: zo staat Even lachen er voordat er gerekend wordt, en telt bij snel tikken alleen de laatste keuze */
    function maakFoto(){
      var b = ++beurt; knoppen(); plaat = null; klaar(false); clearTimeout(klok);
      klok = setTimeout(function(){ foto(o, wf).catch(function(){ return foto(o, Object.assign({}, wf, { plat: true })); }).then(function(c){
        if (dood || b !== beurt) return; plaat = c; c.setAttribute('role', 'img'); c.setAttribute('aria-label', c.bijschrift); var f = $('.cbo-foto'), p = document.createElement('p'); f.textContent = ''; f.className = 'cbo-foto ' + wf.vorm; f.appendChild(c); p.className = 'cbo-namen'; p.textContent = c.bijschrift; f.appendChild(p); klaar(true);
      }).catch(function(){ if (!dood && b === beurt){ el.classList.remove('laadt'); $('.cbo-foto').textContent = ''; zeg('De foto maken lukte niet. Probeer het nog eens.'); } }); }, 60);
    }
    function png(){ return new Promise(function(k){ plaat.toBlob(k, 'image/png'); }); }
    function print(){ png().then(function(b){ if (dood || !b) return; var u = URL.createObjectURL(b), f = document.createElement('iframe'); f.className = 'cbo-print'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.srcdoc = '<!DOCTYPE html><title>Elftalfoto</title><style>@page{size:A4 landscape;margin:0}html,body{margin:0;height:100%}img{display:block;width:100vw;height:100vh;object-fit:contain}</style><img src="' + u + '" alt="">';
      f.onload = function(){ var i = f.contentDocument.images[0], doe = function(){ if (openen.proef) return openen.proef(f); f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function(){ f.remove(); URL.revokeObjectURL(u); }, 60000); }; if (i.complete && i.naturalWidth) doe(); else i.onload = doe; }; el.appendChild(f); }); }
    function bewaar(){ png().then(function(b){ if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'elftalfoto-' + (club.naam.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'club') + '.png'; el.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 10000); zeg('De foto staat bij je downloads.'); }); }
    /* de foto over het hele scherm. Op een smal scherm is hij zo hoog als het scherm: dan schuif je hem opzij en zijn de namen te lezen */
    function groot(ja){ el.classList.toggle('is-groot', ja); $('[data-d=klein]').hidden = !ja; $('.cbo-paneel').inert = $('header').inert = ja; var f = $('.cbo-foto'); f.scrollLeft = ja ? (f.scrollWidth - f.clientWidth) / 2 : 0; f.scrollTop = 0; $('[data-d=' + (ja ? 'klein' : 'groot') + ']').focus({ preventScroll: true }); }
    function sluit(){ nu.weg(); if (o.sluit) o.sluit(); }
    el.addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b || b.disabled) return; var d = b.getAttribute('data-d'), k = b.getAttribute('data-k'), w = b.getAttribute('data-w');
      if (k){ w = k === 'blij' ? w === 'ja' : w; if (wf[k] !== w){ wf[k] = w; maakFoto(); } } else if (d === 'sluit') sluit(); else if (d === 'klein') groot(false); else if (plaat && d === 'groot') groot(true); else if (d === 'wissel'){ wf.draai++; maakFoto(); } else if (plaat && d === 'print') print(); else if (plaat && d === 'plaatje') bewaar(); });
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); return el.classList.contains('is-groot') ? groot(false) : sluit(); }
      if (e.key === 'Tab'){ var f = [].filter.call(el.querySelectorAll('button'), function(x){ return !x.disabled && x.offsetParent && !x.closest('[inert]'); }), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1){ e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } });
    nu = { el: el, foto: function(){ return plaat; }, keuze: wf, weg: function(){ if (dood) return; dood = true; nu = null; clearTimeout(klok); clearTimeout(zegK); plaat = null; el.remove(); inert.forEach(function(e){ e.inert = false; }); document.documentElement.style.overflow = ov; if (focus0 && focus0.focus && document.contains(focus0)) focus0.focus({ preventScroll: true }); } };
    maakFoto(); $('[data-d=sluit]').focus({ preventScroll: true }); return nu;
  }
  return { openen: openen, foto: foto, bijschrift: bijschrift, sluiten: function(){ if (nu) nu.weg(); }, kijk: function(){ return nu; } };
})();
