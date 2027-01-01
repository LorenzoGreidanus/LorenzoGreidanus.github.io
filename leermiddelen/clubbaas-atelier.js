/* CLUBBAAS, (2.1) HET ATELIER: de kleedkamer, de embleemtafel, ontwerpen, thuis en uit naast elkaar en de ploegfoto. Laadt pas als je het opent.

     ATELIER.open({
       club,                  de club zoals de server hem stuurt (tenues, embleem, logo, vorm, letters, ster, stoelen, bezit, munten, spelers, ...)
       munten, bezit,         mag: anders uit club
       opslaan(pakket),       belooft { club, kosten } of { fout }. pakket: { tenues, embleem, ster, stoelen, stadionNaam, sponsor, rug, gezien }
       ontwerpen(opdracht),   mag: belooft { ontwerpen } of { fout }. Zonder opdracht: de lijst; { actie: 'bij', ontwerp, plek } of { actie: 'weg', id }
       clubnaam(naam),        mag: de bestaande route, een keer per maand. belooft { club } of { fout }
       stadion(club, knop),   mag: het stadion in 3D met de gekozen stoelen
       sluit(),               als de kleedkamer dicht is
       deel: 'club', profs, tegen, seizoen, nu, tijdTekst, plek, beeld: '3d' | 'licht' | 'plat'
     })                       belooft true, of false als het niet lukte (dan is alles weer opgeruimd)
     ATELIER.isOpen(), ATELIER.vuil() (is er iets niet bewaard?), ATELIER.magWeg(dan) (vraag het zo nodig, en doe daarna dan), ATELIER.ververs(club)

   Er blijft niets achter: open() maakt alles, sluiten ruimt alles op, ook de verbinding met de videokaart.
   Nodig: avatar.js, clubbaas-data.js, clubbaas-tenue.js, clubbaas-embleem.js. Zelf laadt het clubbaas-atelier.css, naamfilter.js en (alleen
   voor 3D) clubbaas-atelier-3d.js. Opmaak: elke klasse staat onder .atl. Veld en gras zijn blauw. */
(function(){
  'use strict';
  var C = window.CLUBBAAS, E = window.EMBLEEM, HIER = (document.currentScript && document.currentScript.src) || new URL('clubbaas-atelier.js', location.href).href;
  if (!C || !C.tenueX || !E || window.ATELIER) return;
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* licht of donker: net als het spel zelf, dus eerst de keuze van de leerling en dan die van het apparaat */
  function donker(){ var t = document.documentElement.getAttribute('data-theme'); return t ? t === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches; }
  /* de halslijn (in tekenmaat): dezelfde lijn knipt het gat in de stof. Gelijk aan halsLijn in clubbaas-atelier-3d.js */
  var Y0 = 10.4, HALSB = 22.7673;
  function halsLijn(soort, f, achter){
    var k = Math.cos(Math.PI * f), s = Math.sin(Math.PI * f), diepte = achter ? 3 : soort === 'v' ? 24 : soort === 'polo' ? 13 : soort === 'opstaand' ? 8.6 : soort === 'boot' ? 7.4 : 12.4;
    return [60 + HALSB * k, Y0 + diepte * (achter ? s : soort === 'v' ? Math.pow(1 - Math.abs(k), .92) : soort === 'polo' ? Math.pow(1 - Math.abs(k), .7) : Math.pow(s, .95))];
  }
  var laadt = {};
  function laad(naam, klaar){ if (klaar()) return Promise.resolve(true); return laadt[naam] || (laadt[naam] = new Promise(function(k){ var css = /css$/.test(naam), el = document.createElement(css ? 'link' : 'script'), u = new URL(naam, HIER).href; if (css){ el.rel = 'stylesheet'; el.href = u; } else el.src = u; el.onload = function(){ delete laadt[naam]; k(true); }; el.onerror = function(){ delete laadt[naam]; el.remove(); k(false); }; document.head.appendChild(el); })); }
  function laad3d(){ return laad('clubbaas-atelier-3d.js', function(){ return !!window.ATELIER3D; }); }

/* ==================== de stof: plaatjes die op het tenue geplakt worden ==================== */
  var U = (function(){
  var NIEUW = C.NIEUWEPATRONEN, PATRONEN = C.PATRONENALLE, INKT = '#14224C', nr = 0, patroon = function(k){ return C.patroon(k); };
  /* ---------- een plat shirt voor de keuzekaarten: geen zwarte lijntjes, wel stof ---------- */
  var LIJF = 'M43 9C37 12.5 29 15 23 18L30.5 48C32 72 30.5 98 28.5 121Q60 126 91.5 121C89.5 98 88 72 89.5 48L97 18C91 15 83 12.5 77 9C73 21.5 47 21.5 43 9z', ML = 'M23 18C15 23 8 36 3 50.5L20.5 58.5C23.5 53 27 49 30.5 47z', MR = 'M97 18C105 23 112 36 117 50.5L99.5 58.5C96.5 53 93 49 89.5 47z';
  function vlak(kit, maat){
    var id = 'kv' + (++nr);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 4 120 122" width="' + maat + '" height="' + Math.round(maat * 1.016) + '" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="' + LIJF + '"/></clipPath><linearGradient id="' + id + 's"><stop offset="0" stop-color="#0B1029" stop-opacity=".34"/><stop offset=".3" stop-color="#0B1029" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".14"/><stop offset=".7" stop-color="#0B1029" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".36"/></linearGradient></defs>' +
      '<path d="' + ML + MR + '" fill="' + kit.mouw + '"/><path d="M4.4 47.5 21.6 55.6M115.6 47.5 98.4 55.6" stroke="' + kit.boord + '" stroke-width="5.5"/><path d="' + ML + MR + '" fill="#0B1029" opacity=".15"/>' +
      '<g clip-path="url(#' + id + ')"><path d="M0 0h120v130H0z" fill="' + kit.k1 + '"/>' + patroon(kit) + '<path d="M0 0h120v130H0z" fill="url(#' + id + 's)"/><path d="M33 52q9 12 6 34M86 50q-9 14-5 38M60 92q3 14 0 30" stroke="#0B1029" stroke-width="3" fill="none" opacity=".09"/></g><path d="M43 9C47 21.5 73 21.5 77 9" fill="none" stroke="' + kit.kraag + '" stroke-width="5"/></svg>';
  }

  /* ---------- plaatjes voor de stof ---------- */
  var fontCss = '', cache = new Map();
  /* de letters gaan als tekst mee in elk plaatje: een los plaatje kent de lettertypes van de pagina niet. Lukt het laden niet, dan gewone letters */
  var letters_ = null;
  function laadLetters(){ return letters_ || (letters_ = Promise.all([haal('poppins-700-latin-v2.woff2', 'Poppins', 700), haal('caveat-600-latin-v2.woff2', 'Caveat', 600), document.fonts.load('700 40px Poppins'), document.fonts.load('600 20px Poppins'), document.fonts.load('600 20px Caveat')]).then(function(r){ fontCss = '<style>' + r[0] + r[1] + '</style>'; }).catch(function(){ letters_ = null; })); }
  function haal(f, n, g){ return fetch(new URL('../fonts/' + f, HIER)).then(function(r){ if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then(function(b){ var s = '', a = new Uint8Array(b); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return '@font-face{font-family:' + n + ';font-weight:' + g + ';src:url(data:font/woff2;base64,' + btoa(s) + ')}'; }); }
  /* de volgnummers in de id's beginnen in elk plaatje opnieuw: dezelfde tekening is dan ook hetzelfde plaatje, voor ons en voor de browser */
  function beeld(svg, w, h){ var ids = {}, telt = 0; svg = svg.replace(/\b(k[pev]|emb?|cb[ltsr])(\d+)/g, function(m, a){ return ids[m] || (ids[m] = a + (++telt)); }); var k = svg + w; if (cache.has(k)) return cache.get(k);
    var p = new Promise(function(klaar){ var i = new Image(); i.onload = function(){ klaar(i); }; i.onerror = function(){ klaar(null); }; if (svg.indexOf('xmlns=') < 0) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/^(<svg[^>]*?) width="[^"]*" height="[^"]*"/, '$1 width="' + w + '" height="' + h + '"').replace(/^(<svg[^>]*>)/, '$1' + (svg.indexOf('<text') >= 0 ? fontCss : ''))); });
    cache.set(k, p); if (cache.size > 60) cache.delete(cache.keys().next().value); return p; }
  function doek(b, h, s){ var c = document.createElement('canvas'); c.width = Math.round(b * s); c.height = Math.round(h * s); var x = c.getContext('2d'); x.scale(s, s); x.lineCap = 'round'; x.lineJoin = 'round'; return x; }
  function lijn(x, p, kl, b, streep){ x.strokeStyle = kl; x.lineWidth = b; x.setLineDash(streep || []); x.beginPath(); p.forEach(function(q, i){ i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.stroke(); x.setLineDash([]); }
  var NRSTIJL = C.NRSTIJLENALLE;
  var FONT = { rond: '700 {}px "Trebuchet MS",Verdana,sans-serif', college: '700 {}px Georgia,"Times New Roman",serif' };
  /* tekst in de stijl van de club; xs krijgt dezelfde vorm als hoogte en glans */
  function schrijf(x, xs, t, cx, cy, gr, kit, kleur, tweede, max){
    var st = kit.nrStijl || 'blok', font = (FONT[st] || '700 {}px Poppins,sans-serif').replace('{}', gr), sx = st === 'smal' ? .7 : 1, ruim = gr / 13;
    [x, xs].forEach(function(c, h){
      if (!c) return; c.save(); c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; var b = c.measureText(t).width * sx, k = max && b > max ? max / b : 1; c.translate(cx, cy + gr * .35); c.scale(sx * k, st === 'smal' ? 1.12 : 1); c.lineJoin = 'round';
      function vul(kl, dx, dy){ c.fillStyle = h ? 'rgb(120,150,0)' : kl; c.fillText(t, dx || 0, dy || 0); } function rand(kl, b2){ c.strokeStyle = h ? 'rgb(90,150,0)' : kl; c.lineWidth = b2; c.strokeText(t, 0, 0); }
      if (st === 'schaduw'){ for (var i = 6; i > 0; i--) vul(tweede, i * gr * .013, i * gr * .013); rand(tweede, ruim * .7); vul(kleur); }
      else if (st === 'dubbel'){ rand(tweede, ruim * 3.2); rand(kleur, ruim * 1.9); rand(tweede, ruim * .8); vul(kleur); }
      else if (st === 'open'){ rand(kleur, ruim * 1.9); c.globalCompositeOperation = 'source-over'; vul(kit.k1); }
      else { rand(tweede, ruim * (kit.dun || (st === 'college' ? 2.4 : st === 'rond' ? .9 : 1.5))); vul(kleur); }
      c.restore();
    });
  }
  var nummerKleur = C.nummerKleur, nummerRand = C.nummerRand;
  function hals(x, soort, achter){ x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(120, -5); x.lineTo(120, Y0); for (var i = 0; i <= 60; i++){ var p = halsLijn(soort, i / 60, achter); x.lineTo(p[0], p[1]); } x.lineTo(0, Y0); x.lineTo(0, -5); x.closePath(); x.fill(); x.restore(); }
  var S = 10;
  /* de sponsor blijft op hoogstens 78 procent van de borst die je van voren ziet */
  var SPB = 46, SPG = 8.8;
  function sponsorBreed(t){ var c = doek(4, 4, 1); c.font = '700 ' + SPG + 'px Poppins,sans-serif'; return Math.min(SPB, c.measureText(String(t).toUpperCase()).width); }
  async function shirt(kit, st, achter){
    var x = doek(120, 130, S), v = doek(120, 130, S); x.fillStyle = kit.k1; x.fillRect(0, 0, 120, 130); v.fillStyle = '#000'; v.fillRect(0, 0, 120, 130);
    var p = patroon(kit); if (p){ var im = await beeld('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130" width="1" height="1">' + p + '</svg>', 1200, 1300); if (im) x.drawImage(im, 0, 0, 120, 130); }
    /* zijbaan van gaasstof, naden en zoom */
    if (kit.zij){ [[14, 27], [93, 106]].forEach(function(z, i){ x.fillStyle = kit.zijK || kit.k2; x.beginPath(); x.moveTo(i ? 120 : 0, 44); x.lineTo(i ? 100 : 20, 44); x.quadraticCurveTo(i ? 92 : 28, 74, i ? 95 : 25, 130); x.lineTo(i ? 120 : 0, 130); x.fill(); }); }
    var zoom = []; for (var i = 0; i <= 20; i++) zoom.push([i * 6, 117.4]);
    v.fillStyle = 'rgb(46,0,0)'; v.fillRect(0, 117.4, 120, 13); [zoom, zoom.map(function(q){ return [q[0], q[1] + 1.2]; })].forEach(function(z){ lijn(v, z, 'rgb(105,30,0)', .34, [.95, .5]); }); lijn(x, zoom, 'rgba(11,16,41,.16)', .4);
    lijn(x, zoom.map(function(q){ return [q[0], q[1] + .6]; }), 'rgba(255,255,255,.12)', .3, [.95, .5]);
    if (kit.hals === 'polo' && !achter){ x.fillStyle = kit.kraag; x.beginPath(); x.roundRect(57, 18, 6, 21, 1); x.fill(); v.fillStyle = 'rgb(60,0,0)'; v.beginPath(); v.roundRect(57, 18, 6, 21, 1); v.fill(); lijn(v, [[57.7, 20], [57.7, 38.3], [62.3, 38.3], [62.3, 20]], 'rgb(120,0,0)', .3, [.9, .5]); lijn(x, [[60, 18], [60, 38]], 'rgba(11,16,41,.25)', .35);
      [27, 34].forEach(function(y){ x.fillStyle = 'rgba(11,16,41,.35)'; x.beginPath(); x.arc(60, y + .3, 1.25, 0, 7); x.fill(); x.fillStyle = '#FBF6F1'; x.beginPath(); x.arc(60, y, 1.1, 0, 7); x.fill(); v.fillStyle = 'rgb(200,190,0)'; v.beginPath(); v.arc(60, y, 1.1, 0, 7); v.fill(); x.fillStyle = INKT; [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]].forEach(function(g){ x.fillRect(60 + g[0] - .11, y + g[1] - .11, .22, .22); }); }); }
    var nk = nummerKleur(kit), nr2 = nummerRand(kit), nummer = String(st.kit === 'keeper' ? 1 : st.rug.nr);
    if (achter){ if (st.rug.naam) schrijf(x, v, st.rug.naam, 60, 32, 9.4, kit, nk, nr2, 54); schrijf(x, v, nummer, 60, 68, 46 * (kit.nrMaat || 100) / 100, kit, nk, nr2, 62); }
    else { if (st.sponsor && kit.spVlak){ var sy = kit.spY || 61; x.fillStyle = kit.spVlakK || kit.k1; x.beginPath(); var sb = sponsorBreed(st.sponsor) + 7; x.roundRect(60 - sb / 2, sy - 6, sb, 12, 1.6); x.fill(); v.fillStyle = 'rgb(38,60,0)'; v.beginPath(); v.roundRect(60 - sb / 2, sy - 6, sb, 12, 1.6); v.fill(); }
      if (st.sponsor) schrijf(x, v, st.sponsor.toUpperCase(), 60, kit.spY || 61, SPG, Object.assign({}, kit, { nrStijl: 'blok', dun: kit.spVlak ? .01 : .8 }), kit.spK || nk, C.helderheid(kit.spK || nk) > .55 ? INKT : '#FBF6F1', SPB); if (!kit.nrUit) schrijf(x, v, nummer, kit.nrX || 60, kit.nrY || 88, 25 * (kit.nrMaat || 100) / 100, kit, nk, nr2, 50); }
    hals(x, kit.hals, achter); return [x.canvas, v.canvas];
  }
  async function mouw(kit, band){
    var x = doek(80, 36, 9); x.fillStyle = kit.mouw; x.fillRect(0, 0, 80, 36); var p = kit.mouwPat || 'effen', k = kit.mouwK || kit.k2;
    if (p === 'shirt'){ var s = patroon(kit); x.fillStyle = kit.k1; x.fillRect(0, 0, 80, 36); if (s){ var im = await beeld('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130" width="1" height="1">' + s + '</svg>', 1200, 1300); if (im) x.drawImage(im, 200, 400, 800, 360, 0, 0, 80, 36); } }
    x.fillStyle = k;
    if (p === 'baan') x.fillRect(35, 0, 10, 36); if (p === 'dubbel'){ x.fillRect(35, 0, 3.6, 36); x.fillRect(41.4, 0, 3.6, 36); } if (p === 'ringen') for (var i = 0; i < 4; i++) x.fillRect(0, 4 + i * 7.4, 80, 3.6);
    if (p === 'punt'){ x.beginPath(); x.moveTo(22, 0); x.lineTo(58, 0); x.lineTo(40, 27); x.fill(); } if (p === 'half') x.fillRect(0, 18, 80, 18);
    if (band){ x.fillStyle = 'rgba(11,16,41,.3)'; x.fillRect(0, 12.6, 80, 9.2); x.fillStyle = kit.bandKleur; x.fillRect(0, 13, 80, 8.4); var bk = C.helderheid(kit.bandKleur) > .5 ? INKT : '#FBF6F1'; x.fillStyle = bk; x.fillRect(0, 13.8, 80, .5); x.fillRect(0, 20.1, 80, .5); x.font = '700 6px Poppins'; x.textAlign = 'center'; [40, 53, 27].forEach(function(c){ x.fillText('C', c, 19.3); }); }
    x.fillStyle = kit.boord; x.fillRect(0, 31, 80, 5); if (kit.bies){ x.fillStyle = kit.biesK || kit.k1; x.fillRect(0, 32.6, 80, 1.3); } lijn(x, [[0, 31], [80, 31]], 'rgba(11,16,41,.28)', .35); return x.canvas;
  }
  function mouwV(){ var v = doek(80, 36, 9); v.fillStyle = '#000'; v.fillRect(0, 0, 80, 36); v.fillStyle = 'rgb(56,0,0)'; v.fillRect(0, 31, 80, 5); for (var i = 0; i < 80; i += .8) lijn(v, [[i, 31.3], [i, 36]], 'rgb(20,0,0)', .22); lijn(v, [[0, 30.3], [80, 30.3]], 'rgb(90,0,0)', .3, [.9, .5]); return v.canvas; }
  function kraag(kit){ var x = doek(100, 14, 8); x.fillStyle = kit.kraag; x.fillRect(0, 0, 100, 14); if (kit.bies){ x.fillStyle = kit.biesK || kit.k1; x.fillRect(0, 3, 100, 1.5); } return x.canvas; }
  function kraagV(){ var v = doek(100, 14, 8); v.fillStyle = '#000'; v.fillRect(0, 0, 100, 14); lijn(v, [[0, 1.4], [100, 1.4]], 'rgb(110,0,0)', .3, [.4, .22]); return v.canvas; }
  async function broek(kit, st, kant, logo){
    var x = doek(108, 50, 7), p = kit.broekPat || 'bies', k = kit.broekK || kit.k2, bk = C.helderheid(kit.broek) > .55 ? INKT : '#FBF6F1'; x.fillStyle = kit.broek; x.fillRect(0, 0, 108, 50); x.fillStyle = k;
    if (p === 'bies') x.fillRect(51.4, 0, 5.2, 50); if (p === 'dubbel'){ x.fillRect(49.6, 0, 2.6, 50); x.fillRect(55.8, 0, 2.6, 50); } if (p === 'vleug'){ x.beginPath(); x.moveTo(51, 0); x.lineTo(57, 0); x.quadraticCurveTo(58, 32, 74, 50); x.lineTo(34, 50); x.quadraticCurveTo(50, 32, 51, 0); x.fill(); } if (p === 'zoom') x.fillRect(0, 42, 108, 8);
    lijn(x, [[0, 46.6], [108, 46.6]], 'rgba(11,16,41,.18)', .4);
    if (kant < 0){ x.fillStyle = bk; x.font = '700 9.5px Poppins'; x.textAlign = 'center'; x.fillText(st.kit === 'keeper' ? 1 : st.rug.nr, 79, 38); } else if (logo) x.drawImage(logo, 24, 28, 7.6, 7.6 * logo.height / logo.width);
    return x.canvas;
  }
  function broekV(){ var v = doek(108, 50, 7); v.fillStyle = '#000'; v.fillRect(0, 0, 108, 50); v.fillStyle = 'rgb(40,0,0)'; v.fillRect(0, 46.6, 108, 4); lijn(v, [[0, 47.3], [108, 47.3]], 'rgb(100,0,0)', .34, [1, .55]); lijn(v, [[54, 0], [54, 50]], 'rgb(60,0,0)', .3); return v.canvas; }
  function sok(kit){ var x = doek(46, 40, 9), p = kit.sokPat || 'banden', b = kit.sokband; x.fillStyle = kit.sok; x.fillRect(0, 0, 46, 40); x.fillStyle = b;
    if (p === 'banden'){ x.fillRect(0, 3, 46, 4.4); x.fillRect(0, 9.4, 46, 1.9); } if (p === 'ringen') for (var i = 0; i < 4; i++) x.fillRect(0, 2 + i * 6.6, 46, 3.3); if (p === 'top') x.fillRect(0, 0, 46, 9.5); if (p === 'blok') for (i = 0; i < 12; i++) x.fillRect(i * 3.84, i % 2 ? 6.4 : 2.6, 3.84, 3.8); if (p === 'streep') x.fillRect(20.6, 0, 4.8, 40); return x.canvas; }
  function sokV(){ var v = doek(46, 40, 9); v.fillStyle = '#000'; v.fillRect(0, 0, 46, 40); lijn(v, [[0, 5.9], [46, 5.9]], 'rgb(70,0,0)', .3, [.9, .5]); return v.canvas; }
  /* de schoen: rondom, met de hiel links en rechts (0 en 40) en de neus in het midden (20). y 0 is de zoolrand, 18.8 de enkel. Onderaan vier vakjes: zool, veters, voering, noppen */
  function schoen(kit){
    var x = doek(40, 25, 14), k = kit.schoen || INKT, a = kit.schoenK || kit.k2, licht = C.helderheid(k) > .6; x.fillStyle = k; x.fillRect(0, 0, 40, 25); x.fillStyle = a;
    /* twee schuine banen op elke zijkant, en een lipje op de hiel */
    [10.6, 29.4].forEach(function(q, z){ var r = z ? -1 : 1; [0, 1].forEach(function(i){ var o = q + r * (i * 2.5 - 1.2); x.beginPath(); x.moveTo(o + r * 1.9, 1.6); x.lineTo(o + r * 3.3, 1.6); x.lineTo(o + r * .1, 16.4); x.lineTo(o - r * 1.3, 16.4); x.fill(); }); });
    x.fillRect(0, 10.5, 1.5, 8.6); x.fillRect(38.5, 10.5, 1.5, 8.6);
    /* de tong onder de veters */
    x.fillStyle = licht ? 'rgba(11,16,41,.13)' : 'rgba(251,246,241,.13)'; x.beginPath(); x.moveTo(19.1, 8.6); x.lineTo(20.9, 8.6); x.lineTo(22.6, 19); x.lineTo(17.4, 19); x.fill();
    [[C.helderheid(a) > .85 && licht ? INKT : a], [licht ? INKT : '#FBF6F1'], [licht ? '#C9C2BA' : '#0B1029'], ['#FBF6F1']].forEach(function(v, i){ x.fillStyle = v[0]; x.fillRect(i * 10, 19.6, 10, 5.4); });
    return x.canvas; }
  function schoenV(){ var v = doek(40, 25, 14); v.fillStyle = 'rgb(0,150,0)'; v.fillRect(0, 0, 40, 25);
    [[[12.8, 1], [15.4, 9], [16.6, 18.4]], [[27.2, 1], [24.6, 9], [23.4, 18.4]], [[3.6, 1], [3.2, 18.4]], [[36.4, 1], [36.8, 18.4]]].forEach(function(p){ lijn(v, p, 'rgb(70,120,0)', .22, [.5, .35]); });
    v.fillStyle = 'rgb(0,60,0)'; v.fillRect(0, 19.6, 10, 5.4); v.fillRect(30, 19.6, 10, 5.4); v.fillStyle = '#000'; v.fillRect(10, 19.6, 20, 5.4); return v.canvas; }
  async function logoDoek(svg, verh, rand, dik){ var w = 640, h = Math.round(w * verh), i = await beeld(svg, w, h), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; if (!i) return c;
    if (rand){ x.drawImage(i, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = rand; x.fillRect(0, 0, w, h); var s = document.createElement('canvas'); s.width = w; s.height = h; s.getContext('2d').drawImage(c, 0, 0); x.globalCompositeOperation = 'source-over'; for (var a = 0; a < 20; a++) x.drawImage(s, Math.cos(a * .314) * dik, Math.sin(a * .314) * dik); }
    x.drawImage(i, 0, 0, w, h); return c; }
  /* welke kleuren zie je van een afstand, en hoeveel van elk? Een plaatje van 16 bij 16, met elk punt geteld als de kleur die er het meest op lijkt */
  var geteld = new Map();
  function tel(kit){ var s = [kit.patroon, kit.k1, kit.k2, kit.k3, kit.schaal, kit.draai].join(); if (geteld.has(s)) return geteld.get(s);
    var q = (async function(){ var x = doek(16, 16, 1), p = patroon(kit); x.fillStyle = kit.k1; x.fillRect(0, 0, 16, 16); if (p){ var im = await beeld('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130" width="1" height="1">' + p + '</svg>', 1200, 1300); if (im){ x.imageSmoothingQuality = 'high'; var g = doek(128, 128, 1); g.drawImage(im, 280, 180, 640, 1030, 0, 0, 128, 128); x.drawImage(g.canvas, 0, 0, 16, 16); } }
      var d = x.getImageData(0, 0, 16, 16).data, l = [], r = 0, gr = 0, b = 0; for (var i = 0; i < d.length; i += 4){ r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
      function h(a){ return '#' + a.map(function(v){ return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
      [kit.k1, kit.k2, kit.k3 || kit.k2].forEach(function(k){ if (!l.some(function(y){ return y[0] === k; })) l.push([k, 0]); }); for (i = 0; i < d.length; i += 4){ var k = h([d[i], d[i + 1], d[i + 2]]), best = l[0]; l.forEach(function(y){ if (C.kleurAfstand(y[0], k) < C.kleurAfstand(best[0], k)) best = y; }); best[1] += 1 / 256; }
      return { gem: h([r / 256, gr / 256, b / 256]), deel: l }; })(); geteld.set(s, q); return q; }
  /* hoeveel kleur moet je verschuiven om van het ene shirt het andere te maken? 0 is gelijk, 1 is zwart tegen wit */
  function schuif(a, b){ var p = [], A = a.map(function(y){ return y[1]; }), B = b.map(function(y){ return y[1]; }), s = 0; a.forEach(function(y, i){ b.forEach(function(z, j){ p.push([C.kleurAfstand(y[0], z[0]), i, j]); }); }); p.sort(function(u, v){ return u[0] - v[0]; }); p.forEach(function(q){ var m = Math.min(A[q[1]], B[q[2]]); s += m * q[0]; A[q[1]] -= m; B[q[2]] -= m; }); return s; }
  async function verschil(a, b){ var p = await tel(a), q = await tel(b), m = function(t){ return t.mouwPat === 'shirt' ? t.k1 : t.mouw; }, lijf = Math.max(schuif(p.deel, q.deel), C.kleurAfstand(p.gem, q.gem)), mouw = C.kleurAfstand(m(a), m(b)), shirt = lijf * .8 + mouw * .2, heel = shirt * .7 + C.kleurAfstand(a.broek, b.broek) * .3; return { shirt: shirt, heel: heel, goed: shirt >= .2 && heel >= .22 }; }
  return { leeg: function(){ cache.clear(); geteld.clear(); }, PATRONEN: PATRONEN, NIEUW: NIEUW, groep: C.patroonGroep, derde: C.derdeKleur, herhaalt: C.herhaalt, patroon: patroon, NRSTIJL: NRSTIJL, vlak: vlak, laadLetters: laadLetters, beeld: beeld, shirt: shirt, mouw: mouw, mouwV: mouwV, kraag: kraag, kraagV: kraagV, broek: broek, broekV: broekV, sok: sok, sokV: sokV, schoen: schoen, schoenV: schoenV, logoDoek: logoDoek, verschil: verschil, sponsorBreed: sponsorBreed, schrijf: schrijf, doek: doek, nummerKleur: nummerKleur, nummerRand: nummerRand };
  })();

  /* ==================== PLAT ==================== */
  /* PLAT: hetzelfde tenue zonder videokaart. Zelfde aanroepen als PODIUM.maak, maar getekend op een gewoon canvas.
   Werkt met dezelfde stofplaatjes, dezelfde maten (x 0..120, y 0..215) en dezelfde stippen. */
var PLAT = (function(){
  var P2 = function(d){ return new Path2D(d); };
  var HALSKNIP = P2('M42.300 8.800C40 10.300 36 12 30 14.500L30 60H90L90 14.500C84 12 80 10.300 77.700 8.800Q60 12.600 42.300 8.800z');
  var LIJF = P2('M42 9C37 12.5 29 15 23 18L30.5 48C32 72 30.500 98 28.500 121Q60 126 91.500 121C89.500 98 88 72 89.500 48L97 18C91 15 83 12.500 78 9z'),
    MR = P2('M96 17.500C105 23 112 36 117 50.500L99.500 58.500C96.500 53 93 49 88.500 47z'), BROEK = P2('M31 116h58l7.500 45q-17 5-33 2l-3.500-17-3.500 17q-16 3-33-2z'),
    SOK = P2('M70.500 171h16l-1.800 34h-12z'), SCHOEN = P2('M71.500 201h14c1 4 13 5 13.500 10 0 2-1.500 3.500-4 3.500H74c-2.500 0-4-2-3.500-4z');
  function hex(k){ var x = parseInt(k.slice(1), 16); return [(x >> 16 & 255) / 255, (x >> 8 & 255) / 255, (x & 255) / 255]; }
  function maak(doek){
    var x = doek.getContext('2d'), pl = {}, m = null;
    var beeld = { hoek: -.42, slinger: 0, zoom: 1, mx: 0, my: -112, hals: 'rond', stof: 0, binnen: [.5, .5, .5], led: [.2, .4, 1], podiumKleur: '#E9E1D8', logoVak: [78, 38, 8, 8.6], logoAan: 1, heet: null, gloei: 0, schuifX: 0, schuifY: 0, donker: 0, podiumAan: 1, kraagKl: '#FBF6F1', schoenKl: ['#14224C', '#FBF6F1'] };
    function rgb(a, f){ return 'rgb(' + a.map(function(v){ return Math.round(v * 255 * (f || 1)); }).join(',') + ')'; }
    function maten(){ var w = doek.width, h = doek.height, s = h * beeld.zoom / 232.9, c = Math.cos(beeld.hoek); m = { s: s, q: s * Math.max(.06, Math.min(1, Math.abs(c) / .7)), ox: w / 2 + beeld.schuifX, oy: h / 2 + beeld.schuifY + beeld.my * s, mx: beeld.mx, achter: c < 0 }; return m; }
    function zet0(){ x.setTransform(m.q, 0, 0, m.s, m.ox - (60 + m.mx) * m.q, m.oy); }
    function spiegel(){ x.translate(120, 0); x.scale(-1, 1); }
    function stof(pad, f, licht){ x.save(); x.clip(pad); f(); if (licht) licht(); x.restore(); }
    /* schaduw is een donkerder tint van de stof zelf (vermenigvuldigen), hoogstens 12 procent; geen grijs vlak eroverheen */
    function tint(p){ var w = Math.round(255 * (1 - p)); return 'rgb(' + w + ',' + w + ',' + Math.min(255, w + 4) + ')'; }
    function schaduw(x0, x1, y0, y1, sterk){ var g = x.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, tint(sterk)); g.addColorStop(.22, tint(sterk * .3)); g.addColorStop(.42, tint(0)); g.addColorStop(.7, tint(sterk * .2)); g.addColorStop(1, tint(sterk)); x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = g; x.fillRect(x0, y0, x1 - x0, y1 - y0); x.restore(); }
    function halsPad(achter){ x.beginPath(); for (var i = 0; i <= 40; i++){ var p = halsLijn(beeld.hals, i / 40, achter); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } }
    function mouw(im, links){ x.save(); if (links) spiegel(); x.clip(MR); x.transform(links ? -.55 : .55, links ? .25 : -.25, 20 / 36, 34.5 / 36, 97 - 40 * (links ? -.55 : .55), 16 - 40 * (links ? .25 : -.25)); if (im) x.drawImage(im, 0, 0, 80, 36); x.restore();
      x.save(); if (links) spiegel(); x.clip(MR); var g = x.createLinearGradient(88, 47, 108, 34); g.addColorStop(0, tint(.12)); g.addColorStop(.5, tint(.03)); g.addColorStop(.8, tint(0)); g.addColorStop(1, tint(.08)); x.globalCompositeOperation = 'multiply'; x.fillStyle = g; x.fillRect(80, 10, 40, 50); x.restore(); }
    function teken(){
      if (!doek.width || !pl.voor) return; maten(); var a = m.achter; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, doek.width, doek.height); zet0(); x.imageSmoothingQuality = 'high'; x.lineCap = 'round'; x.lineJoin = 'round';
      if (beeld.podiumAan){ [[60, 221, 58, 9, .8], [60, 215.5, 47, 7.5, 1]].forEach(function(e){ x.fillStyle = rgb(hex(beeld.podiumKleur), .82); x.beginPath(); x.ellipse(e[0], e[1] + 5, e[2], e[3], 0, 0, 7); x.fill(); x.strokeStyle = rgb(beeld.led); x.lineWidth = 1.2; x.beginPath(); x.ellipse(e[0], e[1] + 2, e[2], e[3], 0, 0, Math.PI); x.stroke(); x.fillStyle = beeld.podiumKleur; x.beginPath(); x.ellipse(e[0], e[1], e[2], e[3], 0, 0, 7); x.fill(); }); x.fillStyle = 'rgba(11,16,41,.16)'; x.beginPath(); x.ellipse(60, 214.5, 36, 4.5, 0, 0, 7); x.fill(); }
      [0, 1].forEach(function(l){ x.save(); if (l) spiegel();
        stof(SCHOEN, function(){ x.fillStyle = beeld.schoenKl[0]; x.fillRect(66, 198, 36, 18); x.fillStyle = beeld.schoenKl[1]; x.fillRect(76, 206, 2.4, 6); x.fillRect(80.5, 206.5, 2.4, 6); x.fillStyle = '#FBF6F1'; x.fillRect(66, 212.4, 36, 3); });
        stof(SOK, function(){ if (pl.sok) x.drawImage(pl.sok, 8 * 9, 0, 30 * 9, 40 * 9, 70, 171, 17, 36); schaduw(69, 88, 168, 210, .12); }); x.restore(); });
      /* broek: het plaatje loopt van het midden naar de zijkant */
      stof(BROEK, function(){ var R = a ? pl.broekL : pl.broekR, L = a ? pl.broekR : pl.broekL; for (var i = 0; i < 27; i++){ var q0 = 18.5 + 18.5 * Math.sin((i * 2 - 27) / 54 * Math.PI), q1 = 18.5 + 18.5 * Math.sin((i * 2 - 25) / 54 * Math.PI), b = q1 - q0 + .3; if (R) x.drawImage(R, i * 14, 0, 14, 350, 60 + q0, 115, b, 49); if (L) x.drawImage(L, (106 - i * 2) * 7, 0, 14, 350, 60 - q1 - .15, 115, b, 49); } }, function(){ schaduw(22, 60, 112, 168, .12); schaduw(60, 98, 112, 168, .12); x.save(); x.globalCompositeOperation = 'multiply'; var gb = x.createLinearGradient(0, 118, 0, 130); gb.addColorStop(0, tint(.12)); gb.addColorStop(1, tint(0)); x.fillStyle = gb; x.fillRect(20, 112, 80, 20); x.restore(); });
      mouw(a ? pl.mouwL : pl.mouwR, false); mouw(a ? pl.mouwR : pl.mouwL, true);
      /* binnenkant van de hals, dan het lijf */
      if (!a){ x.save(); x.beginPath(); x.moveTo(42, 9.2); x.quadraticCurveTo(60, 12.6, 78, 9.2); x.lineTo(80, 14); x.lineTo(78, 38); x.lineTo(42, 38); x.lineTo(40, 14); x.closePath(); x.clip(); x.fillStyle = rgb(beeld.binnen, .72); x.fillRect(38, 8, 44, 32); x.strokeStyle = beeld.kraagKl; x.lineWidth = 9; x.beginPath(); x.moveTo(40, 8.6); x.quadraticCurveTo(60, 12.6, 80, 8.6); x.stroke(); x.save(); x.globalCompositeOperation = 'multiply'; x.strokeStyle = tint(.12); x.stroke(); x.restore(); x.restore(); }
      stof(LIJF, function(){ x.drawImage(a ? pl.achter : pl.voor, 0, 0, 120, 130);
        if (!a && beeld.logoAan && pl.logo){ var v = beeld.logoVak; x.drawImage(pl.logo, v[0] - v[2], v[1] - v[3], v[2] * 2, v[3] * 2); } x.globalCompositeOperation = 'source-atop';
        x.globalCompositeOperation = 'source-over'; schaduw(27, 93, 0, 130, .12); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(11,16,41,.07)'; x.lineWidth = 3.4; [[33, 50, 43, 66, 39, 88], [87, 50, 76, 66, 81, 90], [50, 94, 47, 108, 48, 121], [72, 96, 75, 108, 73, 121]].forEach(function(p){ x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); }); x.globalCompositeOperation = 'source-over'; });
      /* kraag: uitgeknipt met de vorm van het shirt, dus hij stopt op de schoudernaad */
      x.save(); x.clip(HALSKNIP);
      function band(kl, b){ x.strokeStyle = kl; x.lineWidth = b; halsPad(a); x.stroke(); }
      var br = beeld.hals === 'opstaand' ? 6.6 : beeld.hals === 'boot' ? 3.4 : 4.4; band('rgba(11,16,41,.22)', br + .8); band(beeld.kraagKl, br); x.setLineDash([.4, 1]); band('rgba(11,16,41,.1)', br - 1); x.setLineDash([]); x.restore();
      if (beeld.hals === 'polo' && !a){ x.fillStyle = beeld.kraagKl; x.strokeStyle = 'rgba(11,16,41,.35)'; x.lineWidth = .6; [0, 1].forEach(function(l){ x.save(); if (l) spiegel(); var f = P2('M43 7 34 21 51 27 57 21C50 18 46 13 43 7z'); x.fill(f); x.stroke(f); x.restore(); }); }
      /* wat je aanwijst */
      if (beeld.gloei > .05 && beeld.heet && beeld.heet.vak && !(a && beeld.heet.nrs[0] !== 2)){ var q = beeld.heet.vak; x.globalAlpha = beeld.gloei; x.strokeStyle = '#F26749'; x.lineWidth = .8; x.strokeRect(q[0] - q[2] - 1, q[1] - q[3] - 1, q[2] * 2 + 2, q[3] * 2 + 2); x.globalAlpha = 1; }
    }
    function terug(cx, cy){ var d = doek.width / doek.clientWidth; return [(cx * d - m.ox) / m.q + 60 + m.mx, (cy * d - m.oy) / m.s]; }
    function raak(cx, cy){ if (!m) return null; var t = terug(cx, cy), a = m.achter; x.setTransform(1, 0, 0, 1, 0, 0); function in_(p, l){ return x.isPointInPath(p, l ? 120 - t[0] : t[0], t[1]); }
      if (!a && Math.abs(t[0] - 60) < 21 && t[1] > 6 && t[1] < 25){ for (var i = 0; i <= 20; i++){ var h = halsLijn(beeld.hals, i / 20, false); if (Math.hypot(h[0] - t[0], h[1] - t[1]) < 4) return { nr: 5, u: .5, v: .5 }; } }
      if (in_(LIJF)) return { nr: a ? 2 : 1, u: t[0] / 120, v: t[1] / 130 }; if (in_(MR)) return { nr: 3, u: .5, v: .5 }; if (in_(MR, 1)) return { nr: 4, u: .5, v: .5 };
      if (in_(BROEK)) return { nr: 6, u: .5, v: .5 }; if (in_(SOK) || in_(SOK, 1)) return { nr: 7, u: .5, v: .5 }; if (in_(SCHOEN) || in_(SCHOEN, 1)) return { nr: 8, u: .5, v: .5 }; return null; }
    var VAST = { mouwR: [106, 38], broekR: [80, 142], sokL: [41, 188], schoenR: [86, 209] };
    function plek(n, u, v){ var p = VAST[n] || [u * 120, v * 130]; return { x: p[0], y: p[1], achter: n === 'achter' }; }
    function scherm(p){ if (!m) maten(); var d = doek.width / doek.clientWidth; return { x: (m.ox + (p.x - 60 - m.mx) * m.q) / d, y: (m.oy + p.y * m.s) / d, z: p.achter === m.achter ? 1 : -1 }; }
    return { plat: true, beeld: beeld, zet: function(n, c){ pl[n] = c; }, teken: teken, raak: raak, plek: plek, scherm: scherm, hex: hex, roer: function(){}, weg: function(){ pl = {}; doek.width = doek.height = 1; } };
  }
  return { maak: maak };
})();

  /* VERHALEN: complete ontwerpen voor thuis, uit, keeper en embleem.
   Kleuren zijn rollen: a hoofdkleur, b tweede kleur, c accent, w wit, i inkt. Zo past elk verhaal in je eigen clubkleuren. */
var VERHALEN = (function(){
  function T(k1, k2, k3, patroon, x){ return Object.assign({ k1: k1, k2: k2, k3: k3, patroon: patroon, mouw: k1, kraag: k2, boord: k2, broek: k2, sok: k1, sokband: k2, hals: 'rond' }, x || {}); }
  function K(patroon, x){ return T('#F2D649', '#EA9836', 'i', patroon, Object.assign({ kraag: 'i', boord: 'i', broek: 'i', sokband: 'i' }, x || {})); }
  var L = [
    { id: 'eerste', naam: 'De eerste training', zin: 'Nieuwe bal, nieuw gras, en iedereen is op tijd.', pal: { a: '#204ECF', b: '#FBF6F1', c: '#EA9836' },
      thuis: T('a', 'b', 'c', 'helft', { mouwPat: 'shirt', broek: 'a', sok: 'b', sokband: 'a', sokPat: 'ringen' }), uit: T('b', 'a', 'c', 'baan', { hals: 'v', broek: 'b', broekPat: 'dubbel', sok: 'b', sokband: 'a' }), keeper: K('effen'),
      e: { vorm: 'schild', rand: { st: 'dun' }, vul: { st: 'helft', k2: 4 }, s1: { id: 'bal', s: 7, y: -3, k: 1, k2: 3 }, lint: { st: 'banderol', k: 2 } } },
    { id: 'pleintje', naam: 'Van het pleintje', zin: 'Twee jassen als doel en de laatste goal telt dubbel.', pal: { a: '#14224C', b: '#F26749', c: '#FCDED6' },
      thuis: T('a', 'b', 'c', 'strepen', { hals: 'v', broek: 'a', sokPat: 'blok' }), uit: T('c', 'a', 'b', 'effen', { mouw: 'b', kraag: 'a', boord: 'a', broek: 'a', broekPat: 'vleug', sok: 'c', sokband: 'b', sokPat: 'top' }), keeper: K('strepen'),
      e: { vorm: 'rond', rand: { st: 'breed', k: 2 }, vul: { st: 'effen' }, s1: { id: 'ster', s: 6, k: 1, k2: 2 }, lint: { st: 'ring', k: 1, k2: 0 } } },
    { id: 'haven', naam: 'Nachtploeg', zin: 'De haven slaapt nooit, en jullie middenveld ook niet.', pal: { a: '#14224C', b: '#3CC6E8', c: '#F28A2E' },
      thuis: T('a', 'b', 'c', 'hoogte', { mouwPat: 'baan', mouwK: 'c', kraag: 'c', boord: 'c', broek: 'a', broekK: 'c', sokband: 'c', hals: 'v' }), uit: T('b', 'a', 'c', 'effen', { mouwPat: 'baan', mouwK: 'a', broek: 'b', sokband: 'a', hals: 'v' }), keeper: K('hoogte'),
      e: { vorm: 'schild', rand: { st: 'dubbel' }, vul: { st: 'golven', k2: 1 }, s1: { id: 'anker', s: 8, y: -2, k: 2, k2: 1, om: 2 } } },
    { id: 'opa', naam: 'Uit opa\u2019s kast', zin: 'Zwaar katoen, een echte kraag en geen gram te veel.', pal: { a: '#8C2B3A', b: '#FBF6F1', c: '#D4A93A' },
      thuis: T('a', 'b', 'c', 'drieluik', { hals: 'polo', broek: 'w', sokPat: 'top', nrStijl: 'college', stof: 3 }), uit: T('w', 'c', 'a', 'effen', { hals: 'polo', kraag: 'a', boord: 'a', broek: 'a', sok: 'w', sokband: 'a', sokPat: 'top', nrStijl: 'college', stof: 3 }), keeper: K('effen', { hals: 'polo', nrStijl: 'college', stof: 3 }),
      e: { vorm: 'rond', rand: { st: 'touw', k: 2 }, s1: { id: 'boek', s: 0 }, tekst: { st: 'recht', y: 0, s: 8, let: 'college', k: 1, k2: 3 }, s2: { id: 'lauwer', s: 9, y: 1, k: 2, k2: 1, ach: 1 } } },
    { id: 'kermis', naam: 'Kermis in mei', zin: 'Drie dagen feest op het plein, en jullie hangen de slingers op.', pal: { a: '#9B6BF2', b: '#F2D649', c: '#F27BB0' },
      thuis: T('a', 'b', 'c', 'confetti', { broek: 'a', sok: 'c', sokPat: 'ringen' }), uit: T('b', 'c', 'a', 'zonsopgang', { kraag: 'a', boord: 'a', broek: 'c', sokband: 'a', mouwPat: 'shirt' }), keeper: T('#3CC6E8', 'i', 'w', 'confetti', { broek: 'i' }),
      e: { vorm: 'bloem', rand: { st: 'dun' }, vul: { st: 'stralen', k2: 2 }, s1: { id: 'ster', s: 7, k: 1, k2: 2, om: 2 } } },
    { id: 'storm', naam: 'Code geel', zin: 'Donker, stil, en dan ineens: raak.', pal: { a: '#1A1C24', b: '#F2D649', c: '#C9CED8' },
      thuis: T('a', 'b', 'c', 'bliksem', { hals: 'v', broek: 'a', mouwPat: 'ringen' }), uit: T('w', 'c', 'b', 'scherven', { kraag: 'a', boord: 'a', broek: 'w', broekK: 'b', sok: 'w', sokband: 'a' }), keeper: T('#0E6BA8', '#3CC6E8', 'w', 'bliksem', { broek: 'i' }),
      e: { vorm: 'spits', rand: { st: 'studs' }, vul: { st: 'punt', k2: 4 }, s1: { id: 'bliksem', s: 10, k: 1, k2: 2, y: 0 } } },
    { id: 'dijk', naam: 'Dijkwacht', zin: 'Wie achter het water woont, geeft niets zomaar weg.', pal: { a: '#0E6BA8', b: '#FBF6F1', c: '#F26749' },
      thuis: T('a', 'b', 'c', 'golf', { boord: 'c', sokband: 'c', broekK: 'c' }), uit: T('w', 'a', 'c', 'schubben', { broek: 'a', sok: 'w', sokband: 'c' }), keeper: K('golf'),
      e: { vorm: 'wapen', rand: { st: 'dun' }, vul: { st: 'kop', k2: 2 }, s1: { id: 'molen', s: 9, y: -1, k: 1, k2: 2 }, lint: { st: 'banderol' } } },
    { id: 'roedel', naam: 'De roedel', zin: 'Alleen ben je snel. Met elf ben je niet te houden.', pal: { a: '#F26749', b: '#14224C', c: '#F6A38E' },
      thuis: T('a', 'b', 'c', 'camo', { hals: 'opstaand', sok: 'b', sokband: 'a', mouw: 'b' }), uit: T('w', 'c', 'b', 'bergen', { kraag: 'a', boord: 'a', broek: 'a', broekK: 'w', sok: 'w', sokband: 'a' }), keeper: K('camo'),
      e: { vorm: 'zeshoek', rand: { st: 'dubbel', k: 2, k2: 1 }, vul: { st: 'punt', k: 1, k2: 0 }, s1: { id: 'wolf', s: 9, y: -1, k: 2, k2: 1 } } }
  ];
  /* bij opa hoort geen symbool maar letters */
  L[3].e.s1.id = '';
  var VELD = ['k1', 'k2', 'k3', 'mouw', 'mouwK', 'kraag', 'boord', 'broek', 'broekK', 'sok', 'sokband'];
  function kleur(x, p){ return p[x] || (x === 'w' ? '#FBF6F1' : x === 'i' ? '#14224C' : x); }
  function kit(v, deel, p){ var o = {}, b = v[deel]; Object.keys(b).forEach(function(k){ o[k] = VELD.indexOf(k) >= 0 ? kleur(b[k], p) : b[k]; }); return o; }
  function pal(p){ var d = C.helderheid(p.a) < .2 ? '#0B1433' : '#14224C'; return [p.a, p.b, p.c, d]; }
  return { L: L, kit: kit, pal: pal };
})();

  /* ==================== de embleemtafel ==================== */
  /* TAFEL: de embleemtafel. Lagen links, het embleem groot in het midden, keuzes rechts.
   H is de gastheer (kleed.js): H.S() geeft het ontwerp, H.onthoud(groep) zet een stap in ongedaan maken, H.klaar(delen) werkt de rest bij. */
function maakTafel($){
  var H = null, wortel = null, open_ = false;
  function esc(t){ return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function kopie(x){ return JSON.parse(JSON.stringify(x)); }
  var KNAAM = ['Hoofdkleur', 'Tweede', 'Accent', 'Omlijning'];
  var COMBIS = [['Blauw en oker', '#204ECF', '#FBF6F1', '#EA9836', '#14224C'], ['Koraal', '#F26749', '#FBF6F1', '#14224C', '#14224C'], ['Bordeaux en goud', '#8C2B3A', '#D4A93A', '#FBF6F1', '#1A1C24'], ['Zwart en geel', '#1A1C24', '#F2D649', '#FBF6F1', '#1A1C24'], ['Paars', '#9B6BF2', '#FBF6F1', '#F2D649', '#14224C'],
    ['IJs', '#0E6BA8', '#3CC6E8', '#FBF6F1', '#14224C'], ['Oranje', '#F28A2E', '#14224C', '#FBF6F1', '#14224C'], ['Roze en nacht', '#14224C', '#F27BB0', '#FBF6F1', '#0B1433'], ['Hemel', '#83A5F2', '#FBF6F1', '#F26749', '#14224C'], ['Zilver', '#FBF6F1', '#14224C', '#C9CED8', '#14224C']];
  var U = { laag: 'begin', groep: 'dieren', kleur: null }, fout = '';
  var LAGEN = [['ster', 'Titelsterren'], ['tekst', 'Tekst'], ['lint', 'Lint'], ['s2', 'Tweede symbool'], ['s1', 'Symbool'], ['vul', 'Vulling'], ['rand', 'Rand'], ['vorm', 'Vorm']];
  var KORT = { ster: 'Sterren', s2: 'Tweede' };
  var IC = { ster: 'M12 3l2.600 6 6.400.500-4.900 4.200 1.500 6.300L12 16.600 6.400 20l1.500-6.300L3 9.500 9.400 9z', kruis: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', l: 'M15 5l-7 7 7 7', r: 'M9 5l7 7-7 7', o: 'M5 15l7-7 7 7', n: 'M5 9l7 7 7-7', min: 'M5 12h14', plus: 'M5 12h14M12 5v14', dl: 'M8 4L4 8l4 4M4 8h9a6 6 0 1 1-6 7', dr: 'M16 4l4 4-4 4M20 8h-9a6 6 0 1 0 6 7', sp: 'M12 3v18M9 7L3 17h6zM15 7l6 10h-6z', mid: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 12h.01', oog: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 .01 0z', dicht: 'M3 3l18 18M6 7c-3 2-4 5-4 5s4 7 10 7c2 0 4-1 5-2M10 5c7-1 12 7 12 7l-2 3', plek: 'M12 21s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12zM12 7a2 2 0 1 0 .01 0z' };
  function ic(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '"/></svg>'; }
  function S(){ return H.S(); }
  function dicht(k){ return E.prijs(k); }
  function pr(k){ return H.prijs('e:' + k); }
  function vol(e){ return kopie(e); }

  /* elke verandering is een stap terug waard. Pas bij een echte keuze wordt het oude logo omgezet in lagen, met hetzelfde symbool en dezelfde kleuren.
     kaal: er komt meteen een heel ander embleem, dus omzetten hoeft niet */
  function zorg(){ if (!S().e){ var o = H.oudPal(); S().e = E.ok(o.e); S().pal = o.pal; } }
  function doe(groep, f, kaal){ H.onthoud(groep); if (!kaal) zorg(); f(S()); S().e = E.ok(S().e); H.klaar(['logo']); teken(); }

  function mini(l){ var s = S(), P = s.pal; if (l === 'ster') return '<svg viewBox="0 0 24 24" width="24"><path d="' + C.sterPad(12, 12.5, 10, 4.4, 5) + '" fill="' + (s.ster.st === 'uit' ? 'none' : '#D4A93A') + '" stroke="' + (s.ster.st === 'uit' ? 'currentColor' : '#14224C') + '" stroke-width="1.5"/></svg>';
    var e = s.e, leeg = E.maak({ vorm: e.vorm, rand: { st: 'geen' }, vul: { st: 'effen', k: e.vul.k }, s1: { id: '' } });
    if (l === 's1' || l === 's2') return e[l].id ? '<svg viewBox="-6 -6 112 112" width="30">' + E.symbool(e[l].id, P[e[l].k], P[e[l].k2], P[3], 1, P[3]) + '</svg>' : ic('plus');
    if (l === 'vul') leeg.vul = e.vul; if (l === 'rand') leeg.rand = e.rand; if (l === 'lint' || l === 'tekst'){ leeg[l] = e[l]; return e[l].st === 'geen' ? ic('plus') : E.svg(leeg, P, 34, { club: H.club(), vol: 1 }); }
    return E.svg(leeg, P, 26, { club: H.club() }); }
  function naamVan(lijst, id){ var x = lijst.filter(function(y){ return y[0] === id; })[0]; return x ? x[1] : ''; }
  function wat(l){ var s = S(), e = s.e; if (l === 'ster') return { boog: 'In een boog', rij: 'Op een rij', uit: 'Uit' }[s.ster.st]; return l === 's1' || l === 's2' ? (e[l].id ? E.SYMBOLEN[e[l].id][0] : 'Nog leeg') : l === 'vorm' ? naamVan(E.VORMEN, e.vorm) : l === 'rand' ? naamVan(E.RANDEN, e.rand.st) : l === 'vul' ? naamVan(E.VULLINGEN, e.vul.st) : l === 'lint' ? naamVan(E.LINTEN, e.lint.st) : naamVan(E.TEKSTEN, e.tekst.st); }
  function aanUit(l){ var s = S(), e = s.e; if (l === 'ster') return s.ster.st !== 'uit'; if (!e) return null; return l === 's1' || l === 's2' ? !!e[l].id : l === 'lint' || l === 'tekst' ? e[l].st !== 'geen' : null; }
  function tekenLagen(){
    var s = '<button type="button" class="et-begin" data-laag="begin" aria-pressed="' + (U.laag === 'begin') + '"><span class="et-mini">' + ic('ster') + '</span><span class="et-t">Ontwerpen<small>Begin met een voorbeeld</small></span></button>', oud = !S().e;
    /* zolang het oude logo er staat, zijn er nog geen lagen: een kaart met een duidelijke knop */
    if (oud) s += '<div class="et-nu"><div>' + H.logo(64, null, 1) + '<p><b>Je logo van nu</b>Het blijft bewaard, wat je hier ook maakt.</p></div><button type="button" class="blauw" data-doe="lagen">Maak er lagen van</button><small>Dan kun je elk onderdeel los verschuiven en veranderen.</small></div>';
    LAGEN.forEach(function(l){ if (oud && l[0] !== 'ster') return; var a = aanUit(l[0]); s += '<div class="et-laag' + (U.laag === l[0] ? ' aan' : '') + '"><button type="button" data-laag="' + l[0] + '" aria-pressed="' + (U.laag === l[0]) + '"><span class="et-mini">' + mini(l[0]) + '</span><span class="et-t">' + (KORT[l[0]] ? '<span class="lang">' + l[1] + '</span><span class="kort2">' + KORT[l[0]] + '</span>' : l[1]) + '<small>' + esc(wat(l[0])) + '</small></span></button>' +
      (a === null ? '' : '<button type="button" class="et-oog" data-doe="oog" data-l="' + l[0] + '" aria-label="' + l[1] + (a ? ' weghalen' : ' erbij zetten') + '" title="' + (a ? 'Weghalen' : 'Erbij zetten') + '">' + ic(a ? 'oog' : 'dicht') + '</button>') + '</div>'; });
    s += '<div class="et-laag"><button type="button" data-doe="plek"><span class="et-mini">' + ic('plek') + '</span><span class="et-t"><span class="lang">Plek op je shirt</span><span class="kort2">Op shirt</span><small>Verslepen en groter maken</small></span></button></div>';
    zet($('et-lagen'), s);
  }
  /* waarschuwen als iets niet te zien is, met een knop die het herstelt */
  function beste(P, tegen){ return [1, 2, 3, 0].sort(function(a, b){ return C.kleurAfstand(P[b], tegen) - C.kleurAfstand(P[a], tegen); })[0]; }
  function letOp(){ var e = S().e, P = S().pal; if (!e) return null; var s = e.s1, veld = P[e.vul.k], druk = e.lint.st === 'ring';
    if (s.id && C.kleurAfstand(P[s.k], veld) < .16 && (!s.om || s.k === e.vul.k)) return ['Je symbool valt weg tegen de vulling.', 'Kies een betere kleur', function(x){ x.e.s1.k = beste(x.pal, veld); x.e.s1.om = x.e.s1.om || 1; }];
    if (e.lint.st !== 'geen' && C.kleurAfstand(P[e.lint.k], P[e.lint.k2]) < .3) return ['De letters op je ' + (druk ? 'ring' : 'lint') + ' zijn slecht te lezen.', 'Maak ze leesbaar', function(x){ x.e.lint.k2 = beste(x.pal, x.pal[x.e.lint.k]); }];
    if (e.tekst.st !== 'geen' && C.kleurAfstand(P[e.tekst.k], veld) < .2 && C.kleurAfstand(P[e.tekst.k2], veld) < .2) return ['Je tekst valt weg tegen de vulling.', 'Maak hem leesbaar', function(x){ x.e.tekst.k = beste(x.pal, veld); }];
    return null; }
  function tekenTafel(){
    var s = S(), l = letOp(), wit = getComputedStyle(wortel).getPropertyValue('--a-et-wit').trim();
    var h = '<div class="et-groot" id="et-groot">' + (s.e ? E.svg(vol(s.e), s.pal, 400, { club: H.club(), titels: H.titels(), ster: S().ster, kader: 1, pak: 1, wit: wit, label: 'Je embleem' }) : H.oud(300)) + '</div>' +
      '<div class="et-hang">' + ['thuis', 'uit'].map(function(k){ return '<button type="button" data-doe="naarkit" data-k="' + k + '" aria-label="Naar je ' + k + 'tenue">' + H.shirt(k, 118) + (k === 'thuis' ? 'Thuis' : 'Uit') + '</button>'; }).join('') + '</div>';
    wortel.classList.toggle('oud', !s.e); if (s.e && l) h += '<div class="et-let">' + l[0] + '<button type="button" data-doe="let">' + l[1] + '</button></div>';
    zet($('et-tafel'), h); if (s.e) kaders();
  }
  var NS = 'http://www.w3.org/2000/svg';
  function el(n, a, op){ var x = document.createElementNS(NS, n); for (var k in a) x.setAttribute(k, a[k]); op.appendChild(x); return x; }
  function kaders(gids){
    var svg = $('et-groot') && $('et-groot').firstElementChild, l = U.laag; if (!svg || ['s1', 's2', 'lint', 'tekst'].indexOf(l) < 0) return; var g = svg.querySelector('[data-laag="' + l + '"]'); if (!g || !g.firstChild) return;
    var b = g.getBBox(), tx = l === 'tekst' && g.querySelector('text'); if (tx){ var rr = tx.getBoundingClientRect(), mm = svg.getScreenCTM().inverse(), pp = svg.createSVGPoint(); pp.x = rr.left; pp.y = rr.top; var p1 = pp.matrixTransform(mm); pp.x = rr.right; pp.y = rr.bottom; var p2 = pp.matrixTransform(mm); b = { x: p1.x, y: p1.y, width: p2.x - p1.x, height: p2.y - p1.y }; }
    var q = el('g', { id: 'et-kader' }, svg), sel = getComputedStyle(wortel).getPropertyValue('--a-kies').trim(), x = b.x - 1, y = b.y - 1, w = b.width + 2, h = b.height + 2, klein = wortel.clientWidth < 961, r = klein ? 2.9 : 1.9;
    if (gids && gids.x) el('path', { d: 'M20-10V52', stroke: '#F26749', 'stroke-width': .4 }, q); if (gids && gids.y) el('path', { d: 'M-9 22.500H49', stroke: '#F26749', 'stroke-width': .4 }, q);
    el('rect', { x: x, y: y, width: w, height: h, rx: 1, fill: 'none', stroke: '#FFFFFF', 'stroke-width': .7, 'pointer-events': 'none' }, q); el('rect', { x: x, y: y, width: w, height: h, rx: 1, fill: 'none', stroke: sel, 'stroke-width': .35, 'stroke-dasharray': '1.6 1', 'pointer-events': 'none' }, q);
    function greep(cx, cy, vul, rand, naam, kl){ var c = el('circle', { cx: cx, cy: cy, r: r, fill: vul, stroke: rand, 'stroke-width': .7, 'class': kl }, q), v = el('circle', { cx: cx, cy: cy, r: klein ? 7 : 3.6, fill: 'transparent', 'class': kl }, q); c.dataset.greep = v.dataset.greep = naam; }
    if (l[0] === 's'){ var dy = Math.max(-7, y - 3.4); el('path', { d: 'M' + (x + w / 2) + ' ' + y + 'V' + dy, stroke: sel, 'stroke-width': .5 }, q); greep(x + w / 2, dy, '#FFFFFF', sel, 'draai', 'et-draai'); el('path', { d: 'M.95-.3A1 1 0 1 0 .6.8M.98-1v.75h-.75', transform: 'translate(' + (x + w / 2) + ' ' + dy + ') scale(' + r * .52 + ')', fill: 'none', stroke: sel, 'stroke-width': .42, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' }, q); }
    greep(Math.min(46, x + w), Math.min(49, y + h), '#FFFFFF', sel, 'maat', 'et-maat');
  }
  function kan(){ var l = U.laag, e = S().e; if (!e) return {}; var iets = aanUit(l); return l === 's1' || l === 's2' ? (iets ? { x: 1, y: 1, s: 1, r: 1, m: 1 } : {}) : l === 'lint' ? (iets ? { y: 1, s: 1 } : {}) : l === 'tekst' ? (iets ? { x: 1, y: 1, s: 1 } : {}) : l === 'vul' && e.vul.st !== 'effen' ? { s: 1, r: 1 } : {}; }
  function tekenBalk(){
    var k = kan(), l = U.laag, e = (S().e && S().e[l]) || {};
    function kn(a, i, naam, mag, t){ return '<button type="button" data-tool="' + a + '" aria-label="' + naam + '" title="' + naam + '"' + (mag ? '' : ' disabled') + '>' + ic(i) + (t ? '<span>' + t + '</span>' : '') + '</button>'; }
    $('et-balk').classList.toggle('precies', !!U.precies);
    zet($('et-balk'), '<div class="vier">' + kn('l', 'l', 'Naar links', k.x) + kn('o', 'o', 'Omhoog', k.y) + kn('n', 'n', 'Omlaag', k.y) + kn('r', 'r', 'Naar rechts', k.x) + '</div><div class="ruw">' + kn('min', 'min', 'Kleiner', k.s) + kn('plus', 'plus', 'Groter', k.s) + '</div><div class="ruw">' + kn('dl', 'dl', 'Naar links draaien', k.r) + kn('dr', 'dr', 'Naar rechts draaien', k.r) + '</div><div class="ruw">' + kn('m', 'sp', 'Spiegelen', k.m, 'Spiegel') + kn('mid', 'mid', 'In het midden zetten', k.y, 'Midden') + '</div>' +
      '<div class="alleen-smal"><button type="button" data-doe="precies" aria-pressed="' + !!U.precies + '" aria-label="Precies zetten met pijltjes"' + (k.y ? '' : ' disabled') + '>' + ic('kruis') + '<span>' + (U.precies ? 'Klaar' : 'Precies') + '</span></button></div>' +
      '<output>' + (k.s ? 'maat ' + (l === 'vul' ? e.gr : e.s) + (k.r ? ' · ' + (l === 'vul' ? e.dr : e.r) + '&deg;' : '') : '') + '</output>');
  }
  function gereedschap(a){ var k = kan(), l = U.laag; if (!S().e || !Object.keys(k).length) return hoor('Kies eerst een laag die je kunt verschuiven.'); var voor = JSON.stringify(S().e[l]);
    doe(a === 'm' || a === 'mid' ? '' : 'tool' + a + l, function(s){ var e = s.e[l]; if (a === 'l' && k.x) e.x--; if (a === 'r' && k.x) e.x++; if (a === 'o' && k.y) e.y--; if (a === 'n' && k.y) e.y++;
      if ((a === 'min' || a === 'plus') && k.s) e[l === 'vul' ? 'gr' : 's'] += a === 'plus' ? 1 : -1; if ((a === 'dl' || a === 'dr') && k.r){ if (l === 'vul') e.dr = (e.dr + (a === 'dr' ? 45 : 315)) % 360; else e.r = (e.r + (a === 'dr' ? 15 : 345)) % 360; }
      if (a === 'm' && k.m) e.m = e.m ? 0 : 1; if (a === 'mid' && k.y){ e.y = 0; if (k.x) e.x = 0; } });
    var zelfde = voor === JSON.stringify(S().e[l]), schuif = 'lron'.indexOf(a) >= 0;
    hoor((zelfde && a !== 'mid' ? (!k[{ l: 'x', r: 'x', o: 'y', n: 'y', min: 's', plus: 's', dl: 'r', dr: 'r', m: 'm' }[a]] ? 'Dat kan niet bij deze laag. ' : schuif ? 'Je bent aan de rand. ' : a === 'plus' ? 'Groter kan niet. ' : a === 'min' ? 'Kleiner kan niet. ' : '') : '') + stand(l, k)); }
  /* voor een schermlezer: waar de laag nu staat, na een korte pauze zodat niet elke toets wordt voorgelezen */
  var hoorT = null;
  function hoor(t){ clearTimeout(hoorT); hoorT = setTimeout(function(){ var h = $('et-hoor'); if (h) h.textContent = h.textContent === t ? t + '\u00a0' : t; }, 400); }
  function stand(l, k){ var e = S().e[l], d = [], g = l === 'vul' ? e.dr : e.r;
    if (k.x || k.y){ if (k.x && e.x) d.push(Math.abs(e.x) + ' naar ' + (e.x > 0 ? 'rechts' : 'links')); if (e.y) d.push(Math.abs(e.y) + ' naar ' + (e.y > 0 ? 'beneden' : 'boven')); if (!d.length) d.push(k.x ? 'in het midden' : 'op de gewone plek'); }
    if (k.s) d.push('maat ' + (l === 'vul' ? e.gr : e.s)); if (k.r) d.push(g ? g + ' graden gedraaid' : 'niet gedraaid'); if (k.m && e.m) d.push('gespiegeld');
    return naamVan(LAGEN, l) + ': ' + d.join(', ') + '.'; }
  function paletHtml(){ var s = S(); return '<h3>Kleuren van je embleem</h3>' + s.pal.map(function(k, i){ return '<button type="button" class="et-verf" data-verf="' + i + '" aria-expanded="' + (U.kleur === i) + '" aria-label="' + KNAAM[i] + ' veranderen"><i style="background:' + k + '"></i><span>' + KNAAM[i] + '</span></button>'; }).join('') +
    '<button type="button" class="et-volg" role="switch" aria-checked="' + !!s.volg + '" data-doe="volg"><i></i>Tenue volgt</button>'; }
  function tekenPalet(){ zet($('et-palet'), paletHtml()); }
  /* kleur kiezen. Zolang het venster open is, rekent "Tenue volgt embleem" vanaf het begin, zodat twee kleuren niet per ongeluk samenvallen */
  var openKleur = null, begin = null;
  function volg(s, b){ if (!s.volg) return; ['thuis', 'uit'].forEach(function(k){ var t = s.tenues[k], o = b.tenues[k]; Object.keys(o).forEach(function(v){ if (typeof o[v] === 'string' && o[v][0] === '#'){ var i = b.pal.indexOf(o[v]); if (i >= 0) t[v] = s.pal[i]; } }); }); }
  function kleurVak(anker, i){
    begin = kopie({ tenues: S().tenues, pal: S().pal }); var v = $('et-kleurvak'), nu = S().pal[i];
    openKleur = function(k, hele){ doe('pal' + i, function(s){ if (hele) s.pal = hele.slice(); else s.pal[i] = k; volg(s, begin); }); if (S().volg) H.klaar(null); };
    v.innerHTML = '<h3>' + KNAAM[i] + '</h3><div class="stalen">' + C.KLEUREN.map(function(k){ return '<button type="button" data-staal="' + k[0] + '" style="background:' + k[0] + '" aria-label="' + k[1] + '" title="' + k[1] + '" aria-pressed="' + (nu === k[0]) + '"></button>'; }).join('') + '<label class="eigen" title="Eigen kleur"><span class="sr">Eigen kleur kiezen</span><input type="color" id="et-eigenkleur" value="' + nu + '"></label></div>' +
      '<h3>Of kies vier kleuren tegelijk</h3><div class="et-combis">' + COMBIS.map(function(c, j){ return '<button type="button" data-combi="' + j + '" aria-label="' + c[0] + '" title="' + c[0] + '">' + c.slice(1).map(function(k){ return '<i style="background:' + k + '"></i>'; }).join('') + '</button>'; }).join('') + '</div><button type="button" class="breed" data-doe="kleurklaar">Klaar</button>';
    v.hidden = false; (v.querySelector('[aria-pressed=true]') || v.querySelector('button')).focus({ preventScroll: true }); }
  function sluitKleur(focus){ if ($('et-kleurvak').hidden) return false; $('et-kleurvak').hidden = true; var i = U.kleur; U.kleur = null; openKleur = null; H.groepKlaar(); tekenPalet(); if (focus && i !== null){ var b = wortel.querySelector('[data-verf="' + i + '"]'); if (b) b.focus(); } return true; }

  function rol(l, veld, naam, nu, tint){ var P = S().pal; return '<div class="et-rol" role="group" aria-label="' + naam + '"><span>' + naam + '</span>' + P.map(function(k, i){ return '<button type="button" class="et-stip" data-rol="' + l + '.' + veld + '.' + i + '" aria-pressed="' + (nu === i) + '" aria-label="' + KNAAM[i] + '" title="' + KNAAM[i] + '"><i style="background:' + k + '"></i></button>'; }).join('') + (tint ? '<button type="button" class="et-stip tint" data-rol="' + l + '.' + veld + '.4" aria-pressed="' + (nu === 4) + '" aria-label="Zelfde kleur, iets donkerder of lichter" title="Zelfde kleur, iets donkerder of lichter"><i style="background:' + E.tint(P[S().e.vul.k]) + '"></i></button>' : '') + '</div>'; }
  function tegel(attr, aan, plaat, naam, sl){ return '<button type="button" class="et-tegel" ' + attr + ' aria-pressed="' + !!aan + '">' + plaat + naam + (sl ? H.pr('e:' + sl) : '') + '</button>'; }
  function met(w){ var e = kopie(S().e); for (var k in w){ if (typeof w[k] === 'object') Object.assign(e[k], w[k]); else e[k] = w[k]; } return e; }
  var KAAL = { s1: { id: '' }, s2: { id: '' }, lint: { st: 'geen' }, tekst: { st: 'geen' } };
  function chips(naam, attr, l, nu){ return '<div class="keus" role="group" aria-label="' + naam + '">' + l.map(function(x){ return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (String(nu) === String(x[0])) + '">' + x[1] + (x[2] || '') + '</button>'; }).join('') + '</div>'; }
  function tekstVeld(l){ var x = S().e[l]; return chips('Wat staat er', 'data-bron', [['naam', 'Clubnaam'], ['afk', 'Afkorting'], ['jaar', 'Jaar'], ['eigen', 'Eigen tekst']], x.bron) + (x.bron === 'eigen' ? '<label class="tekstveld"><h3>Jouw tekst, hoogstens 16 tekens</h3><input id="et-eigen" maxlength="16" autocomplete="off" value="' + esc(x.eigen) + '"></label>' + (fout ? '<p class="fout" role="alert">' + fout + '</p>' : '') : '') + chips('Letters', 'data-let', E.LETTERS.map(function(y){ return [y[0], y[1], H.pr('e:t:' + y[0])]; }), x.let); }
  function kostVan(e){ return H.kostVan(e); }
  function regel(naam, h){ return '<div class="et-regel"><span>' + naam + '</span>' + h + '</div>'; }
  function tekenKeuze(){
    var s = '', stijl = '', l = U.laag, e = S().e, P = S().pal, club = H.club(), kop = function(t, r){ return '<div class="et-kopje"><h2>' + t + '</h2>' + (r || '') + '</div>'; };
    if (l !== 'begin' && l !== 'ster' && !e) l = U.laag = 'begin';
    if (l === 'begin'){ var o = H.oudPal(); s = kop('Kies een begin', '<button type="button" data-doe="idee">Geef een idee</button>') + '<p>Daarna pas je alles aan. Een idee gebruikt alleen wat gratis is of al van jou.</p><div class="et-tegels drie hoog">' +
      '<button type="button" class="et-tegel" data-doe="vanoud">' + E.svg(o.e, o.pal, 74, { club: club, vol: 1 }) + 'Je logo, in lagen</button>' +
      E.START.map(function(b, i){ var x = E.maak(b[1]), k = kostVan(x); return '<button type="button" class="et-tegel" data-begin="' + i + '">' + E.svg(x, P, 74, { club: club, vol: 1 }) + b[0] + (k ? H.muntjes(k) : '') + '</button>'; }).join('') + '</div>' + H.mijnHtml('embleem'); }
    if (l === 'vorm') s = kop('Vorm') + '<div class="et-tegels">' + E.VORMEN.map(function(v){ return tegel('data-zet="vorm" data-w="' + v[0] + '"', e.vorm === v[0], E.svg(met(Object.assign({ vorm: v[0] }, KAAL)), P, 50, {}), v[1], 'v:' + v[0]); }).join('') + '</div>';
    if (l === 'rand'){ stijl = '<div class="et-rollen">' + rol('rand', 'k', 'Rand', e.rand.k) + (['dubbel', 'stiksel', 'geblokt', 'studs'].indexOf(e.rand.st) >= 0 ? rol('rand', 'k2', 'Tweede', e.rand.k2) : '') + '</div>'; s = kop('Rand') + '<div class="et-tegels">' + E.RANDEN.map(function(v){ return tegel('data-zet="rand.st" data-w="' + v[0] + '"', e.rand.st === v[0], E.svg(met(Object.assign({ rand: { st: v[0] } }, KAAL)), P, 60, {}), v[1], 'r:' + v[0]); }).join('') + '</div>'; }
    if (l === 'vul'){ stijl = '<div class="et-rollen">' + rol('vul', 'k', 'Veld', e.vul.k) + (e.vul.st !== 'effen' ? rol('vul', 'k2', 'Patroon', e.vul.k2, 1) : '') + '</div>'; s = kop('Vulling') + '<div class="et-tegels">' + E.VULLINGEN.map(function(v){ return tegel('data-zet="vul.st" data-w="' + v[0] + '"', e.vul.st === v[0], E.svg(met(Object.assign({ rand: { st: 'geen' }, vul: { st: v[0], k2: e.vul.k2 === e.vul.k ? (e.vul.k + 1) % 4 : e.vul.k2 } }, KAAL)), P, 41, {}), v[1], 'l:' + v[0]); }).join('') + '</div><p>Draai het patroon of maak het fijner met de knoppen onder je embleem.</p>'; }
    if (l === 's1' || l === 's2'){ var x = e[l];
      /* symbolen eerst, want daar kom je voor; daaronder hoe het eruitziet */
      s = kop(l === 's1' ? 'Symbool' : 'Tweede symbool', x.id && e.s2.id ? '<button type="button" data-doe="wissel">Wissel 1 en 2</button>' : '') + '<div class="et-soort" role="group" aria-label="Soort symbool">' + E.GROEPEN.map(function(g){ return '<button type="button" data-groep="' + g[0] + '" aria-pressed="' + (U.groep === g[0]) + '">' + g[1] + '</button>'; }).join('') + '</div><div class="et-lijst"><div class="et-tegels ruim">' +
        Object.keys(E.SYMBOLEN).filter(function(k){ return E.SYMBOLEN[k][1] === U.groep; }).map(function(k){ return tegel('data-sym="' + k + '"', x.id === k, '<span class="et-vlakje" style="background:' + P[e.vul.k] + '"><svg viewBox="-8 -8 116 116" width="58" height="58" aria-hidden="true">' + E.symbool(k, P[x.k === e.vul.k ? (e.vul.k + 1) % 4 : x.k], P[x.k2 === e.vul.k ? (k.slice(0, 2) === 'o_' ? x.k2 : (e.vul.k + 2) % 4) : x.k2], P[3], 1, P[3]) + '</svg></span>', E.SYMBOLEN[k][0], 's:' + k); }).join('') + '</div></div>';
      stijl = x.id ? '<div class="et-rollen">' + rol(l, 'k', 'Kleur', x.k) + rol(l, 'k2', 'Detail', x.k2) + '</div>' + regel('Rand', chips('Rand om je symbool', 'data-om', [[0, 'Geen'], [1, 'Dun'], [2, 'Dik']], x.om)) + (l === 's2' ? regel('Aantal', chips('Hoe vaak', 'data-her', [[1, '1'], [2, '2'], [3, '3']], x.her)) + regel('Plek', chips('Voor of achter je eerste symbool', 'data-ach', [[0, 'Vooraan'], [1, 'Achteraan']], x.ach)) : '') : ''; }
    if (l === 'lint'){ stijl = e.lint.st !== 'geen' ? '<div class="et-rollen">' + rol('lint', 'k', 'Lint', e.lint.k) + rol('lint', 'k2', 'Letters', e.lint.k2) + '</div>' : ''; s = kop('Lint') + '<div class="et-tegels drie">' + E.LINTEN.map(function(v){ return tegel('data-zet="lint.st" data-w="' + v[0] + '"', e.lint.st === v[0], E.svg(met({ lint: { st: v[0], y: 0 }, s2: { id: '' }, tekst: { st: 'geen' }, s1: { s: v[0] === 'ring' ? 6 : e.s1.s } }), P, 70, { club: club, vol: 1 }), v[1], 'b:' + v[0]); }).join('') + '</div>' + (e.lint.st !== 'geen' ? tekstVeld('lint') : ''); }
    if (l === 'tekst'){ stijl = e.tekst.st !== 'geen' ? '<div class="et-rollen">' + rol('tekst', 'k', 'Letters', e.tekst.k) + rol('tekst', 'k2', 'Rand', e.tekst.k2) + '</div>' : ''; s = kop('Tekst') + (e.tekst.st !== 'geen' ? '' : '<p>Zet je afkorting groot in beeld, of het jaar onder je symbool.</p>') + '<div class="et-tegels">' + E.TEKSTEN.map(function(v){ return tegel('data-zet="tekst.st" data-w="' + v[0] + '"', e.tekst.st === v[0], E.svg(met({ tekst: { st: v[0], x: 0, y: 0, s: 10 }, s1: { id: '' }, s2: { id: '' }, lint: { st: 'geen' } }), P, 60, { club: club, vol: 1 }), v[1]); }).join('') + '</div>' + (e.tekst.st !== 'geen' ? tekstVeld('tekst') : ''); }
    if (l === 'ster'){ var st = S().ster; s = kop('Titelsterren') + '<p>' + H.titelZin() + '</p><div class="et-tegels drie">' + [['boog', 'In een boog'], ['rij', 'Op een rij'], ['uit', 'Uit']].map(function(v){ return tegel('data-ster="st" data-w="' + v[0] + '"', st.st === v[0], H.logo(66, { ster: { st: v[0], kl: st.kl, nee: st.nee } }), v[1]); }).join('') + '</div><h3>Kleur</h3>' + chips('Kleur', 'data-sterkl', [['goud', 'Goud'], ['zilver', 'Zilver'], ['wit', 'Wit'], ['club', e ? 'Accentkleur' : 'Clubkleur']], st.kl) + '<h3>Deze prijzen tellen mee</h3><div class="keus" role="group" aria-label="Deze prijzen tellen mee">' + H.prijzen().map(function(p){ return '<button type="button" data-stercat="' + p[0] + '" aria-pressed="' + (st.nee.indexOf(p[0]) < 0) + '">' + p[1] + ' ' + p[2] + '</button>'; }).join('') + '</div><p>Bij meer dan vijf titels krijg je een grote ster met het aantal.</p>'; }
    var v = $('et-keuze'), oudL = v.querySelector('.et-lijst'), y = oudL && v.dataset.l === l + U.groep ? oudL.scrollTop : 0; v.dataset.l = l + U.groep; v.classList.toggle('klap', !!U.klap); v.classList.toggle('vast', l === 's1' || l === 's2');
    /* op de telefoon zitten kleuren en stijl samen achter een regel */
    zet(v, (e ? '<button type="button" class="et-klap" data-doe="klap" aria-expanded="' + !!U.klap + '"><span>' + P.map(function(k){ return '<i style="background:' + k + '"></i>'; }).join('') + '</span>Kleur en stijl' + ic('n') + '</button><div class="et-palet smal">' + paletHtml() + '</div>' : '') + s + (stijl ? '<div class="et-stijl"><h3>Stijl</h3>' + stijl + '</div>' : ''));
    var nl = v.querySelector('.et-lijst'); if (nl) nl.scrollTop = y;
  }
  function tekenStrook(){ var t = S().tenues;
    zet($('et-strook'), '<div class="et-bord">' + H.logo(38) + '<span>' + H.club().afk + '</span><b>2 - 1</b><span>' + H.gast().afk + '</span>' + H.gast().logo(34) + '</div><div class="et-ploeg" aria-hidden="true">' + [t.keeper, t.thuis, t.thuis, t.uit, t.uit].map(function(k, i){ return [H.namen()[i], k]; }).map(function(p){ return '<span>' + H.gezicht(p[0], 54, p[1]) + '</span>'; }).join('') + '</div>' +
      '<div class="et-vlag" aria-hidden="true"><svg viewBox="4 0 114 92" width="100"><path d="M10 4V92" stroke="#C9CED8" stroke-width="4" stroke-linecap="round"/><path d="M12 8C36-2 60 20 114 8V66C70 78 48 56 12 66z" fill="' + t.thuis.k1 + '" stroke="#0B1433" stroke-width="2"/><path d="M12 46C48 36 70 58 114 46V56C70 68 48 46 12 56z" fill="' + t.thuis.k2 + '"/><path d="M40 4C60 8 60 60 44 60M84 12C96 20 96 60 86 68" fill="none" stroke="#0B1029" stroke-width="9" opacity=".14"/>' + H.logo(38).replace('<svg', '<svg x="42" y="10"') + '</svg></div>'); }
  function sleutel(x){ return x.id ? '#' + x.id : [].map.call(x.attributes, function(a){ return /^data-/.test(a.name) ? '[' + a.name + '="' + a.value + '"]' : ''; }).join(''); }
  function zet(vak, html){ var a = document.activeElement, s = a && a !== vak && vak.contains(a) ? sleutel(a) : '', p = s && a.selectionStart, st = vak.scrollTop, sl = vak.scrollLeft; vak.innerHTML = html; vak.scrollTop = st; vak.scrollLeft = sl; if (s){ var n = [].filter.call(vak.querySelectorAll(s), function(q){ return q.offsetParent; })[0]; if (n){ n.focus({ preventScroll: true }); if (p != null) try { n.setSelectionRange(p, p); } catch (e){} } } }
  function teken(){ if (!open_) return; tekenLagen(); tekenTafel(); tekenBalk(); tekenPalet(); tekenKeuze(); tekenStrook(); }
  function pak(l){ return l[Math.floor(Math.random() * l.length)]; }
  function kiesLaag(l){ fout = ''; if (l !== 'begin' && l !== 'ster' && !S().e) return; U.laag = l; U.precies = false; H.groepKlaar(); if ((l === 's1' || l === 's2') && S().e[l].id) U.groep = E.SYMBOLEN[S().e[l].id][1]; $('et-keuze').scrollTop = 0; teken(); var a = $('et-lagen').querySelector('.aan'), n = $('et-lagen'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }

  var DOE = {
    lagen: function(){ doe('', function(){}); H.meld('Je logo staat nu in lagen. Pak een laag vast of kies er een.'); kiesLaag('s1'); $('et-tafel').focus({ preventScroll: true }); }, klap: function(){ U.klap = !U.klap; tekenKeuze(); $('et-keuze').scrollTop = 0; }, precies: function(){ U.precies = !U.precies; tekenBalk(); },
    oog: function(b){ var l = b.dataset.l, a = aanUit(l); if (l === 'ster'){ H.onthoud(''); S().ster.st = a ? 'uit' : 'boog'; H.klaar(['logo']); } else doe('', function(s){ var e = s.e; if (l[0] === 's'){ if (a){ U['w' + l] = e[l].id; e[l].id = ''; } else e[l].id = U['w' + l] || (l === 's1' ? 'leeuw' : 'ster'); } else e[l].st = a ? 'geen' : l === 'lint' ? 'banderol' : 'recht'; }); U.laag = l; teken(); },
    volg: function(){ H.onthoud(''); S().volg = !S().volg; H.klaar([]); teken(); H.meld(S().volg ? 'Verander je hier een kleur, dan verandert je tenue mee.' : 'Je tenue houdt zijn eigen kleuren.'); },
    let: function(){ var l = letOp(); if (l) doe('', l[2]); }, plek: function(){ H.plek(); }, naarkit: function(b){ H.naarKit(b.dataset.k); }, kleurklaar: function(){ sluitKleur(true); },
    wissel: function(){ doe('', function(s){ var a = s.e.s1.id; s.e.s1.id = s.e.s2.id; s.e.s2.id = a; }); },
    vanoud: function(){ doe('', function(s){ var o = H.oudPal(); s.e = E.maak(o.e); s.pal = o.pal; }, 1); H.meld('Je logo van nu, in lagen. Je oude logo blijft bewaard.'); },
    idee: function(){ doe('', function(s){ function v(l, p){ return pak(l.filter(function(x){ return !pr(p + x[0]); }))[0]; } var sy = Object.keys(E.SYMBOLEN).filter(function(k){ return !pr('s:' + k) && ['extra', 'eerder'].indexOf(E.SYMBOLEN[k][1]) < 0; }), li = v(E.LINTEN, 'b:'), ring = li === 'ring';
      s.e = E.maak({ vorm: v(E.VORMEN, 'v:'), rand: { st: v(E.RANDEN.slice(1), 'r:'), k: pak([1, 1, 2]) }, vul: { st: v(E.VULLINGEN, 'l:'), k2: pak([4, 4, 3]) }, s1: { id: pak(sy), k: pak([1, 1, 2]), y: li === 'geen' || ring ? 0 : -2, s: li === 'geen' ? 9 : ring ? 6 : 8 }, lint: { st: li } }); if (s.e.s1.k === 2) s.e.s1.k2 = 1; var l = letOp(); if (l) l[2](s); }, 1); }
  };
  function klik(ev){
    var b = ev.target.closest('button'); if (!b){ if (!ev.target.closest('#et-kleurvak') && !ev.target.closest('label')) sluitKleur(); return; }
    var q = b.dataset; if (!b.closest('#et-kleurvak') && q.verf == null) sluitKleur();
    if (q.doe) return DOE[q.doe](b); if (q.tool) return gereedschap(q.tool); if (q.laag && b.closest('#et-lagen')) return kiesLaag(q.laag);
    if (q.verf != null){ var i = +q.verf, was = U.kleur; sluitKleur(); if (was === i) return; U.kleur = i; tekenPalet(); return kleurVak(b, i); }
    if (q.staal){ openKleur(q.staal); [].forEach.call($('et-kleurvak').querySelectorAll('[data-staal]'), function(x){ x.setAttribute('aria-pressed', x === b); }); return; }
    if (q.combi) return openKleur('', COMBIS[+q.combi].slice(1));
    if (q.begin) return doe('', function(s){ s.e = E.maak(E.START[+q.begin][1]); }, 1);
    if (q.zet) return doe('', function(s){ var p = q.zet.split('.'); if (p.length === 1) s.e[p[0]] = q.w; else { var voor = s.e.lint.st; s.e[p[0]][p[1]] = q.w; if (q.zet === 'lint.st'){ if (q.w === 'ring' && s.e.s1.s > 6){ s.e.s1.s = 6; s.e.s1.y = 0; } else if (voor === 'ring' && q.w !== 'ring') s.e.s1.s = 9; s.e.lint.y = 0; } if (q.zet === 'vul.st' && s.e.vul.k2 === s.e.vul.k) s.e.vul.k2 = (s.e.vul.k + 1) % 4; } });
    if (q.sym) return doe('', function(s){ var x = s.e[U.laag]; if (U.laag === 's2' && (q.sym === 'lauwer' || q.sym === 'kompaan')){ x.s = 11; x.y = 0; x.ach = 1; } x.id = q.sym; });
    if (q.rol){ var r = q.rol.split('.'); return doe('', function(s){ s.e[r[0]][r[1]] = +r[2]; }); }
    if (q.groep){ U.groep = q.groep; return teken(); }
    if (q.ster || q.sterkl || q.stercat){ H.onthoud(''); var st = S().ster; if (q.ster) st.st = q.w; if (q.sterkl) st.kl = q.sterkl; if (q.stercat){ var j = st.nee.indexOf(q.stercat); if (j < 0) st.nee.push(q.stercat); else st.nee.splice(j, 1); } H.klaar(['logo']); return teken(); }
    [['om'], ['her'], ['ach'], ['bron'], ['let']].forEach(function(v){ v = v[0]; if (q[v] != null){ fout = ''; doe('', function(s){ s.e[U.laag][v] = isNaN(q[v]) ? q[v] : +q[v]; }); } });
  }
  function invoer(ev){ var i = ev.target.id, v = ev.target.value; if (i === 'et-eigenkleur') return openKleur && openKleur(v.toUpperCase()); if (i !== 'et-eigen') return;
    if (H.vies(v)){ fout = 'Deze tekst kan niet. Kies iets anders.'; if (!$('et-keuze').querySelector('.fout')) ev.target.parentNode.insertAdjacentHTML('afterend', '<p class="fout" role="alert">' + fout + '</p>'); return; } fout = '';
    var net = E.schoon(v, 99); if (!ev.isComposing && net.replace(/ /g, '') !== v.normalize('NFC').replace(/\s/g, '')){ ev.target.value = net; fout = 'Je kunt hier letters, cijfers, een spatie, &, een punt en een streepje gebruiken.'; } doe('tekst' + U.laag, function(s){ s.e[U.laag].eigen = E.regel(net); }); }
  /* slepen: schuiven, en met de grepen groter maken en draaien, altijd in hele stappen */
  var sleep = null;
  function plek(ev){ var s = $('et-groot').firstElementChild, p = s.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(s.getScreenCTM().inverse()); }
  function neer(ev){ if (!S().e || ev.target.closest('button')) return; var gr = ev.target.dataset && ev.target.dataset.greep, g = ev.target.closest('.pak'), l = gr ? U.laag : g && g.dataset.laag; if (!l) return; if (l === 'ster') return kiesLaag(l);
    ev.preventDefault(); $('et-tafel').focus({ preventScroll: true }); if (U.laag !== l) kiesLaag(l); var p = plek(ev), e = S().e[l], c = { x: 20 + (l === 'lint' ? 0 : e.x), y: l === 'lint' ? (e.st === 'ring' ? 23 : 37) + e.y : 22.5 + e.y };
    sleep = { l: l, gr: gr, p: p, e: kopie(e), c: c, d: Math.hypot(p.x - c.x, p.y - c.y) || 1, op: 0 }; try { $('et-tafel').setPointerCapture(ev.pointerId); } catch (x){} }
  function sleur(ev){ if (!sleep) return; if (!sleep.op){ var q = plek(ev); if (Math.hypot(q.x - sleep.p.x, q.y - sleep.p.y) < .5) return; H.onthoud(''); sleep.op = 1; } var p = plek(ev), e = S().e[sleep.l], o = sleep.e;
    if (sleep.gr === 'maat') e.s = Math.round(o.s * Math.hypot(p.x - sleep.c.x, p.y - sleep.c.y) / sleep.d); else if (sleep.gr === 'draai') e.r = Math.round((Math.atan2(p.x - sleep.c.x, sleep.c.y - p.y) * 180 / Math.PI) / 15) * 15;
    else { if (sleep.l !== 'lint') e.x = e.her === 2 && sleep.l === 's2' ? (sleep.p.x < 20 ? -1 : 1) * Math.round(p.x - sleep.p.x) + o.x : o.x + Math.round(p.x - sleep.p.x); e.y = o.y + Math.round(p.y - sleep.p.y); }
    S().e = E.ok(S().e); e = S().e[sleep.l]; tekenTafel(); var k = $('et-kader'); if (k){ k.remove(); kaders({ x: e.x === 0 && !sleep.gr, y: e.y === 0 && !sleep.gr }); } tekenBalk(); }
  function los(){ if (!sleep) return; var o = sleep.op; sleep = null; if (o){ H.klaar(['logo']); teken(); } }
  function toets(ev){ if (ev.target.id !== 'et-tafel' || ev.ctrlKey || ev.metaKey || ev.altKey) return; var t = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'o', ArrowDown: 'n', '+': 'plus', '=': 'plus', '-': 'min', r: 'dr', R: 'dl', s: 'm' }[ev.key]; if (t){ ev.preventDefault(); gereedschap(t); } }
  function start(gast){ H = gast; wortel = $('et');
    wortel.innerHTML = '<nav class="et-lagen" id="et-lagen" aria-label="Lagen van je embleem"></nav><div class="et-midden"><section class="et-tafel" id="et-tafel" tabindex="0" role="application" aria-label="Je embleem. Kies een laag en gebruik de pijltjes om te schuiven, plus en min voor groter en kleiner, R om te draaien en S om te spiegelen."></section><div class="et-balk" id="et-balk" role="toolbar" aria-label="Schuiven, vergroten, draaien en spiegelen"></div><section class="et-palet" id="et-palet" aria-label="Kleuren van je embleem"></section><section class="et-strook" id="et-strook" aria-label="Zo zien anderen je club"></section></div><section class="et-keuze" id="et-keuze" aria-label="Keuzes"></section><div class="et-kleurvak" id="et-kleurvak" hidden role="dialog" aria-label="Kleur kiezen"></div><p class="sr" id="et-hoor" aria-live="polite"></p>';
    wortel.addEventListener('click', klik); wortel.addEventListener('input', invoer); wortel.addEventListener('keydown', toets); var t = $('et-tafel'); t.addEventListener('pointerdown', neer); t.addEventListener('pointermove', sleur); t.addEventListener('pointerup', los); t.addEventListener('pointercancel', los); }
  return { start: start, teken: teken, laag: kiesLaag, open: function(){ open_ = true; wortel.hidden = false; U.laag = S().e ? (S().e.s1.id ? 's1' : 'vorm') : 'begin'; if (S().e && S().e.s1.id) U.groep = E.SYMBOLEN[S().e.s1.id][1]; teken(); $('et-tafel').focus({ preventScroll: true }); }, dicht: function(){ open_ = false; sluitKleur(); wortel.hidden = true; }, isOpen: function(){ return open_; }, sluitKleur: sluitKleur };
}

  /* ==================== de ploegfoto ==================== */
  /* TOON: de presentatie na het opslaan (ploegfoto en wedstrijd), en de tribune met jouw stoelen */
function maakToon($, luister){
  var H = null, nu = 'foto', kit = 'thuis', klok = 0, vakje = null, nieuw = false;
  var RUSTIG = matchMedia('(prefers-reduced-motion:reduce)').matches, NAMEN = [];
  /* dezelfde verdeling als stoel() in clubbaas-3d.js: strepen per twee rijen, twee kleuren per vak */
  function tribune(soort, k1, k2){ var p = ['', '', ''], R = 18, V = 11, s = '', r, v, i; for (r = 0; r < R; r++) for (v = 0; v < V; v++) for (i = 0; i < 10; i++){ var k = soort === 'club' ? 1 : soort === 'strepen' ? 1 + ((R - 1 - r) >> 1) % 2 : soort === 'twee' ? 1 + v % 2 : 0, y = 70 + r * 13, x = 12 + v * 126 + i * 11.4; p[k] += 'M' + x.toFixed(1) + ' ' + y + 'h8.600v7.500q0 1.500-1.500 1.500h-5.600q-1.500 0-1.500-1.500z'; }
    s += '<path d="M0 60H1400V310H0z" fill="#1B2A66"/>'; for (r = 0; r < R; r++) s += '<path d="M0 ' + (80.5 + r * 13) + 'H1400" stroke="#101B47" stroke-width="2.400"/>'; for (v = 0; v <= V; v++) s += '<path d="M' + (4 + v * 126) + ' 62V310" stroke="#2D3F88" stroke-width="7"/>';
    return '<svg viewBox="0 0 1400 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + '<path d="' + p[0] + '" fill="#4A5AB2"/><path d="' + p[1] + '" fill="' + k1 + '"/><path d="' + p[2] + '" fill="' + k2 + '"/><path d="M0 0H1400V52Q700 76 0 52z" fill="#0B1433"/><path d="M0 52Q700 76 1400 52" fill="none" stroke="#83A5F2" stroke-width="3"/>' + [140, 420, 700, 980, 1260].map(function(x){ return '<g fill="#FBF6F1"><rect x="' + (x - 40) + '" y="26" width="80" height="12" rx="6"/></g>'; }).join('') + '<path d="M0 304H1400V330H0z" fill="#0B1433"/></svg>'; }
  /* de tribune op de foto: donkerder en onscherper naar achteren, met publiek als stipjes. Zelfde verdeling van de stoelen als hierboven */
  function foto2(c){ var S = H.S(), t = S.tenues.thuis, w = c.clientWidth, h = c.clientHeight, X = c.getContext('2d'), los = document.createElement('canvas'), x = X, z = 77, r, i, R = 15, y = h; function toeval(){ z = z * 16807 % 2147483647; return z / 2147483647; } c.width = los.width = w; c.height = los.height = h;
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#070C1F'); g.addColorStop(1, '#152150'); x.fillStyle = g; x.fillRect(0, 0, w, h); var mens = ['#F0C9A4', '#8A5A3C', '#F5DCC4', t.k1, t.k2, t.k2, H.accent()];
    for (r = 0; r < R; r++){ var d = r / (R - 1), rh = h * (.098 - .052 * d), st = rh * .8, n = Math.ceil(w / st) + 1; y -= rh; if (y < -rh) break; /* elke rij eerst scherp op een los doek, dan in een keer onscherp erop: per stoel vervagen is veel te traag */
      x = los.getContext('2d'); x.clearRect(0, 0, w, h);
      for (i = 0; i < n; i++){ var px = i * st - st / 2, vak = Math.floor((px - w / 2) / (w / 11) + 50), gang = Math.abs(((px - w / 2) / (w / 11) + 50) % 1 - .5) > .46, k = S.stoelen === 'strepen' ? (r >> 1) % 2 : S.stoelen === 'twee' ? vak % 2 : S.stoelen === 'club' ? 0 : 2; if (gang) continue;
        x.globalAlpha = .62 - .5 * d; x.fillStyle = k === 2 ? '#4A5AB2' : k ? t.k2 : t.k1; x.beginPath(); x.roundRect(px + st * .1, y + rh * .3, st * .8, rh * .62, st * .2); x.fill();
        if (toeval() < .66){ x.globalAlpha = .8 - .62 * d; x.fillStyle = mens[Math.floor(toeval() * mens.length)]; x.beginPath(); x.arc(px + st * (.42 + toeval() * .16), y + rh * (.42 + toeval() * .14), st * .3, 0, 7); x.fill(); } }
      X.filter = 'blur(' + (.6 + d * 2.2).toFixed(1) + 'px)'; X.drawImage(los, 0, Math.max(0, y - 4), w, rh + 8, 0, Math.max(0, y - 4), w, rh + 8); }
    x = X; x.filter = 'none'; var mi = x.createRadialGradient(w / 2, h * .6, 0, w / 2, h * .6, Math.min(w * .42, h * 1.1)); mi.addColorStop(0, 'rgba(9,14,36,.82)'); mi.addColorStop(.45, 'rgba(9,14,36,.6)'); mi.addColorStop(1, 'rgba(9,14,36,0)'); x.fillStyle = mi; x.fillRect(0, 0, w, h); [.14, .86].forEach(function(p){ var q = x.createRadialGradient(w * p, 0, 0, w * p, 0, h * 1.1); q.addColorStop(0, 'rgba(214,226,255,.42)'); q.addColorStop(1, 'rgba(214,226,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }); }
  /* de achternaam, met tussenvoegsel, zoals achternaam() in het spel. Heeft een speler alleen een achternaam (Van Dijk), dan blijft die heel */
  function kort(n){ n = String(n || '').trim(); var d = n.split(/\s+/); return d.length < 2 || /^(van|von|de|den|der|het|ter|ten|te|el|al|da|dos|di|le|la)$/i.test(d[0]) ? n : d.slice(1).join(' '); }
  function foto(){ var S = H.S(), t = S.tenues, k = t[kit === 'keeper' ? 'thuis' : kit], keeper = kit === 'keeper', bord = '';
    for (var i = 0; i < 4; i++) bord += '<span>' + esc(S.sponsor || H.club().naam) + '</span><span>' + esc(S.stadionNaam || H.club().naam) + '</span>';
    function rij(l){ return '<div class="tn-rij">' + l.map(function(n){ return '<div class="tn-kop' + (n === NAMEN[0] && keeper ? ' groot' : '') + '">' + H.gezicht(n, 120, n === NAMEN[0] ? t.keeper : k) + '</div>'; }).join('') + '</div>'; }
    return '<canvas class="tn-tribune" aria-hidden="true"></canvas><div class="tn-rand" aria-hidden="true">' + bord + '</div><div class="tn-gras"></div><div class="tn-club">' + H.logo(200, null, 1) + '<p><b>' + esc(H.club().naam) + '</b><span class="a-hand">' + esc(H.bij()) + '</span></p></div>' +
      '<div class="tn-ploeg' + (keeper ? ' keeper' : '') + '" role="img" aria-label="Je ploeg: tien spelers in het ' + (keeper ? 'thuis' : kit) + 'tenue en je keeper">' + (matchMedia('(max-width:760px)').matches ? rij(NAMEN.slice(1, 5)) + rij(NAMEN.slice(5, 9)) + rij([NAMEN[9], NAMEN[0], NAMEN[10]]) : rij(NAMEN.slice(1, 7)) + rij([NAMEN[7], NAMEN[8], NAMEN[0], NAMEN[9], NAMEN[10]])) + '</div>'; }
  /* anderhalve tel confetti in je clubkleuren; niet als je liever minder beweging hebt */
  function feest(){ if (RUSTIG || nu !== 'foto') return; var S = H.S(), t = S.tenues.thuis, kl = [t.k1, t.k2, H.accent(), '#FBF6F1'], c = document.createElement('canvas'), b = vakje.querySelector('.tn-beeld'), x = c.getContext('2d'), w = b.clientWidth, h = b.clientHeight, p = [], t0 = performance.now(), i; c.className = 'tn-feest'; c.width = w; c.height = h; b.appendChild(c);
    for (i = 0; i < 150; i++){ var li = i % 2; p.push({ x: li ? -10 : w + 10, y: h * .72, vx: (li ? 1 : -1) * w * (.25 + Math.random() * .85), vy: -h * (.8 + Math.random() * .95), g: 5 + Math.random() * 7, d: Math.random() * 6, s: 6 + Math.random() * 10, k: kl[(i >> 1) % 4] }); }
    (function stap(n){ var s = (n - t0) / 1000; if (s > 1.5 || !c.isConnected){ c.remove(); return; } x.clearRect(0, 0, w, h); x.globalAlpha = Math.min(1, (1.5 - s) * 2.5); p.forEach(function(q){ x.save(); x.translate(q.x + q.vx * s * (1 - s * .22), q.y + q.vy * s + h * .95 * s * s); x.rotate(q.d + q.s * s); x.scale(1, Math.cos(q.d + s * q.s)); x.fillStyle = q.k; x.fillRect(-q.g / 2, -q.g / 3.4, q.g, q.g / 1.7); x.restore(); }); requestAnimationFrame(stap); })(t0); }
  function veld(){
    var S = H.S(), k = S.tenues[kit], kp = S.tenues.keeper, gast = { k1: C.kleurAfstand(k.k1, '#F26749') < .3 ? '#9B6BF2' : '#F26749', k2: '#14224C', patroon: 'helft', schaal: 100, draai: 0 };
    var L = [[NAMEN[0], kp, 8, 52], [NAMEN[1], k, 26, 24], [NAMEN[2], k, 25, 80], [NAMEN[3], k, 44, 56], [NAMEN[4], k, 60, 28], [NAMEN[5], k, 63, 76], ['Lars', gast, 91, 50], ['Tess', gast, 75, 14], ['Jip', gast, 74, 90], ['Bram', gast, 50, 26], ['Lina', gast, 37, 62]];
    var h = '<div class="bord">' + H.logo(48) + '<span>' + esc(H.club().naam) + '</span><b id="at-stand">0 - 0</b><span>' + esc(H.gast().naam) + '</span>' + H.gast().logo(46) + '</div><div class="gras"><div class="mat"><svg viewBox="0 0 200 100" preserveAspectRatio="none" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".7"><path d="M3 4h194v92H3zM100 4v92M3 26h26v48H3M197 26h-26v48h26M3 38h10v24H3M197 38h-10v24h10"/><ellipse cx="100" cy="50" rx="15" ry="17"/></svg>' +
      L.map(function(p, i){ return '<div class="sp" data-s="' + i + '" style="left:' + p[2] + '%;top:' + p[3] + '%;--r1:' + p[1].k1 + ';--r2:' + p[1].k2 + '"><div>' + H.gezicht(p[0], 72, p[1]) + '<span>' + esc(kort(p[0])) + '</span></div></div>'; }).join('') + '<div class="sp bal" id="at-bal" style="left:52%;top:62%;z-index:200"><div><svg viewBox="0 0 100 100">' + E.symbool('bal', '#FFFFFF', '#14224C', '#14224C', 0) + '</svg></div></div></div></div>';
    setTimeout(function(){ if (nu !== 'veld' || vakje.hidden) return; var st = 0, loop = [3, 1, 4, 5, 3, 4, 'g'], g = 0;
      function speel(){ var el = vakje.querySelectorAll('[data-s]'), n = loop[st % loop.length], pos = [], b = $('bal'); if (!b) return; L.forEach(function(p, i){ var a = i === 0 || i === 6 ? 2 : 7, x = p[2] + (Math.random() - .5) * a + (i > 0 && i !== 6 ? (st % loop.length) * 1.6 : 0), y = p[3] + (Math.random() - .5) * a * 1.6; pos[i] = [x, y]; el[i].style.left = x + '%'; el[i].style.top = y + '%'; el[i].style.zIndex = Math.round(y); });
        if (n === 'g'){ b.style.left = '98.6%'; b.style.top = '46%'; g++; setTimeout(function(){ var q = $('stand'); if (q) q.textContent = g + ' - 0'; }, 1000); } else { b.style.left = pos[n][0] + 2.6 + '%'; b.style.top = pos[n][1] + 5 + '%'; } st++; }
      clearInterval(klok); if (!RUSTIG){ speel(); klok = setInterval(speel, 1400); } }, 60);
    return h; }
  function teken(){ clearInterval(klok); var f = document.activeElement, s = f && vakje.contains(f) ? f.getAttribute('data-tn') + '|' + (f.getAttribute('data-k') || '') : '';
    vakje.className = 'toon ' + (nu === 'veld' ? 'a-veld' : nu); vakje.innerHTML = '<div class="tn-beeld">' + (nu === 'foto' ? foto() : veld()) + '</div><div class="tn-voet"><div class="draai" role="group" aria-label="Wat wil je zien"><button type="button" data-tn="foto" aria-pressed="' + (nu === 'foto') + '">Ploegfoto</button><button type="button" data-tn="veld" aria-pressed="' + (nu === 'veld') + '">In de wedstrijd</button></div>' +
      '<div class="tn-kits" role="group" aria-label="Welk tenue">' + [['thuis', 'Thuis'], ['uit', 'Uit'], ['keeper', 'Keeper']].map(function(n){ return nu === 'veld' && n[0] === 'keeper' ? '' : '<button type="button" data-tn="kit" data-k="' + n[0] + '" aria-pressed="' + (kit === n[0]) + '"><canvas width="60" height="78" data-toonkit="' + n[0] + '" aria-hidden="true"></canvas>' + n[1] + '</button>'; }).join('') + '</div>' +
      '<p>' + H.zin(nieuw) + '</p><button type="button" class="tn-knop" data-tn="dicht">Nog iets aanpassen</button><button type="button" class="tn-knop vol" data-tn="klaar">' + (H.anders() ? 'Opslaan' : 'Naar je club') + '</button></div>';
    [].forEach.call(vakje.querySelectorAll('[data-toonkit]'), function(c){ var p = H.portret(c.getAttribute('data-toonkit')), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (p) x.drawImage(p, 0, 0, 60, 78); });
    var tr = vakje.querySelector('.tn-tribune'); if (tr) foto2(tr);
    if (s) [].forEach.call(vakje.querySelectorAll('[data-tn]'), function(b){ if (b.getAttribute('data-tn') + '|' + (b.getAttribute('data-k') || '') === s) b.focus(); }); }
  function start(gast){ H = gast; NAMEN = H.namen(); vakje = $('toon'); vakje.addEventListener('click', function(e){ var b = e.target.closest('[data-tn]'); if (!b) return; var w = b.getAttribute('data-tn'); if (w === 'dicht') return H.dicht(); if (w === 'klaar') return H.klaar(); if (w === 'kit') kit = b.getAttribute('data-k'); else { nu = w; if (nu === 'veld' && kit === 'keeper') kit = 'thuis'; vakje.classList.remove('vers'); } teken(); }); var hm; luister(window, 'resize', function(){ clearTimeout(hm); hm = setTimeout(function(){ var tr = !vakje.hidden && vakje.querySelector('.tn-tribune'); if (tr) foto2(tr); }, 150); }); }
  return { start: start, tribune: tribune, open: function(w, vers){ nu = w || 'foto'; nieuw = !!vers; kit = 'thuis'; vakje.hidden = false; teken(); vakje.classList.add('vers'); setTimeout(feest, 350); var b = vakje.querySelector('.vol'); if (b) b.focus({ preventScroll: true }); }, dicht: function(){ clearInterval(klok); vakje.hidden = true; }, isOpen: function(){ return vakje && !vakje.hidden; } };
}

/* ==================== de kleedkamer: het tenue op het podium is het menu ==================== */
  function maakKamer(O, wortel, $, luister, TAFEL, TOON){
  var RUSTIG = matchMedia('(prefers-reduced-motion:reduce)').matches, SMAL = matchMedia('(max-width:760px)'), LAAG = matchMedia('(min-width:761px) and (max-height:480px)'), V = VERHALEN, dood = false;
  var munt = function(n){ return n.toLocaleString('nl-NL'); };
  /* ---------- de club ---------- */
  /* zo staat de club nu opgeslagen. Wat nieuw is, krijgt een standaardwaarde die niets verandert */
  function basis(x){ return C.tenueVol(x); }
  function leesClub(c){
    var alle = C.sterAlle(c), p = Object.keys(C.STERPRIJS).map(function(k){ return [k, C.STERPRIJS[k], alle.filter(function(x){ return x.c === k; }).length]; }).filter(function(x){ return x[2]; });
    return { naam: c.naam, afk: C.afkVan(c.naam, c.letters, window.NAAMFILTER && NAAMFILTER.vies), jaar: c.jaar || +C.vormDelen(c.vorm).jaar || new Date(O.nu || Date.now()).getFullYear(), munten: c.munten || 0, prijzen: p, bezit: c.bezit || [], draagt: C.clubDraagt(c), oud: { logo: c.logo, vorm: C.vormOk(c.vorm), letters: C.lettersOk(c.letters) } };
  }
  function staatVan(c){
    var tn = C.tenues(c), t = tn.thuis, em = c.embleem ? E.keur(c.embleem) : null, k1 = t.k1.toUpperCase(), k2 = t.k2.toUpperCase();
    var acc = ['#EA9836', '#F26749', '#83A5F2', '#FBF6F1'].filter(function(k){ return C.kleurAfstand(k, k1) > .2 && C.kleurAfstand(k, k2) > .15; })[0] || '#EA9836';
    /* e: het nieuwe embleem. Leeg betekent: overal het oude logo, precies zoals nu */
    return { kit: 'thuis', tenues: { thuis: basis(t), uit: basis(tn.uit), keeper: basis(tn.keeper) }, e: em ? E.ok(em.e) : null, pal: em ? em.pal : [k1, k2, acc, C.helderheid(k1) < .2 ? '#0B1433' : '#14224C'], volg: !!(em && em.volg), ster: C.sterOk(c.ster),
      stoelen: C.stoelenOk(c.stoelen) || 'effen', stadionNaam: c.stadionNaam || '', sponsor: C.sponsorOk(c.sponsor), rug: C.rugOk(c.rug) };
  }
  /* wat er naar de server gaat: alleen wat bewaard mag worden, zonder prijs die telt */
  function pakket(s){ s = s || S; return { tenues: { thuis: C.tenue(s.tenues.thuis), uit: C.tenue(s.tenues.uit), keeper: C.tenue(s.tenues.keeper) }, embleem: s.e ? E.keur({ pal: s.pal, volg: s.volg, e: s.e }) : null, ster: C.sterOk(s.ster), stoelen: s.stoelen === 'effen' ? '' : s.stoelen, stadionNaam: s.stadionNaam.replace(/\s+/g, ' ').trim(), sponsor: C.sponsorOk(s.sponsor), rug: C.rugOk(s.rug) }; }
  /* College op een tenue van voor 2.1 houdt zijn oude rand tot je er iets aan verandert; daarna steekt de rand altijd af */
  function randen(){ var was = JSON.parse(bewaard).tenues; Object.keys(was).forEach(function(n){ var k = S.tenues[n], a = C.tenue(k); if (k.nrStijl !== 'college'){ k.nrRand = false; return; } delete a.nrRand; k.nrRand = !!was[n].nrRand || JSON.stringify(a) !== JSON.stringify(was[n]); }); }
  function anders(){ return JSON.stringify(pakket()) !== bewaard; }
  function zin(t){ t = String(t || 'Dat lukte niet'); return t[0].toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.'); }
  /* een vraag aan de server. Komt er niets terug, dan is er een nette melding in plaats van een fout */
  function vraag(f, x){ return Promise.resolve().then(function(){ return f(x); }).then(function(j){ return j || { fout: 'dat lukte niet' }; }, function(){ return { fout: 'geen verbinding. Probeer het nog eens' }; }); }
  var club = leesClub(O.club), S = staatVan(O.club), bewaard = JSON.stringify(pakket()), ui = { deel: '', tab: {}, slot: {}, groep: '', kant: 'voor', verhaalKleur: 'eigen', verhaal: -1, stip: false }, heen = [], weer = [], rek = [], slaatOp = false, naSluit = null;
  /* de namen op de ploegfoto: je eigen elf, de keeper voorop */
  var NAMEN = (function(){ var per = {}, sp = O.club.spelers || [], l; sp.forEach(function(x){ per[x.id] = x; }); l = (O.club.basis || []).map(function(i){ return per[i]; }).filter(Boolean); if (l.length < 11) l = l.concat(sp.filter(function(x){ return l.indexOf(x) < 0; })); l = l.slice(0, 11); var k = l.filter(function(x){ return x.pos === 'KEE'; })[0]; if (k) l = [k].concat(l.filter(function(x){ return x !== k; })); l = l.map(function(x){ return x.naam; });
    ['Noor', 'Sem', 'Yara', 'Milan', 'Fenna', 'Daan', 'Lotte', 'Yusuf', 'Amira', 'Sven', 'Jip'].forEach(function(n){ if (l.length < 11 && l.indexOf(n) < 0) l.push(n); }); return l; })();
  function gast(){ var t = O.tegen; return t && t.naam ? { naam: t.naam, afk: C.afkVan(t.naam, t.letters, window.NAAMFILTER && NAAMFILTER.vies), logo: function(m){ return C.clubLogo(t, m); } } : { naam: 'SV Duinrand', afk: 'DUI', logo: function(m){ return C.logoSvg('golf', '#8C2B3A', '#D4A93A', m, '', 'rond'); } }; }
  function kit(){ return S.tenues[S.kit]; }
  function haal(p){ var a = p.split('.'), o = a[0] === 'kit' ? kit() : S[a[0]]; return a[1] ? o[a[1]] : o; }
  function zetW(p, w){ var a = p.split('.'); if (a[0] === 'kit') kit()[a[1]] = w; else if (a[1]) S[a[0]][a[1]] = w; else S[a[0]] = w; }
  var TEKENS = 'Je kunt hier letters, cijfers, een spatie, &, een punt en een streepje gebruiken.';
  function vies(w){ return !!(window.NAAMFILTER && C.clubVies(w, NAAMFILTER.vies)); }
  function titels(s){ s = s || S; return s.ster.st === 'uit' ? 0 : club.prijzen.reduce(function(a, p){ return a + (s.ster.nee.indexOf(p[0]) < 0 ? p[2] : 0); }, 0); }
  function clubNu(){ return { naam: club.naam, afk: club.afk, jaar: club.jaar }; }
  function kaal(svg){ return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }
  function vakVan(svg){ var v = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number); return { x: v[0], y: v[1], w: v[2], h: v[3] }; }
  /* het oude logo, met dezelfde tekenfunctie als nu; de sterren erboven */
  function oudLogo(maat, s, kaalSter, gr){ gr = gr || 1;
    var t = s.tenues.thuis, svg = C.logoSvg(club.oud.logo, t.k1, t.k2, maat, '', C.vormVol(club.oud.vorm, club.naam, club.jaar), club.oud.letters), n = kaalSter || maat < 44 ? 0 : titels(s), v = vakVan(svg); if (!n) return svg;
    var kl = { goud: '#E3B341', zilver: '#C9D1DC', wit: '#FBF6F1', club: t.k2 }[s.ster.kl], u = '', i; function st(x, y, r){ return '<path d="' + C.sterPad(x, y, r, r * .45, 5) + '" fill="' + kl + '" stroke="#14224C" stroke-width="1" stroke-linejoin="round"/>'; }
    if (n > 5) u = st(20, -6, 6) + '<text x="20" y="-4" text-anchor="middle" font-family="Poppins" font-weight="700" font-size="4.4" fill="#14224C">' + n + '</text>'; else for (i = 0; i < n; i++){ var k = i - (n - 1) / 2; u += st(20 + k * 8 * gr, -4.6 - (gr - 1) * 3 + (s.ster.st === 'rij' ? 0 : k * k * .8), 3.6 * gr); }
    return '<svg viewBox="' + v.x + ' ' + (v.y - 10 * gr) + ' ' + v.w + ' ' + (v.h + 10 * gr) + '" width="' + maat + '" height="' + Math.round(maat * (v.h + 10 * gr) / v.w) + '" aria-hidden="true">' + kaal(svg) + u + '</svg>'; }
  /* een tekenfunctie voor alles: kiest zelf tussen het oude logo en het nieuwe embleem */
  function clubLogo(maat, over, vol, zonder, gr){ var s = Object.assign({}, S, over || {}); if (!s.e) return oudLogo(maat, s, zonder, gr); return E.svg(s.e, s.pal, maat, { club: clubNu(), titels: zonder ? 0 : titels(s), ster: s.ster, vol: vol, sterM: gr }); }
  /* het oude logo in lagen, met hetzelfde symbool en dezelfde twee kleuren, zodat er bij het omzetten niets verspringt */
  function oudAlsLagen(){ return E.vanOud(club.oud); }
  function oudPal(){ var t = S.tenues.thuis, teken = C.helderheid(t.k1) > .6 ? (C.helderheid(t.k2) < .6 ? t.k2 : '#14224C') : '#FBF6F1', e = oudAlsLagen(), p = [t.k1, t.k2, S.pal[2], '#14224C']; e.s1.k = teken === t.k2 ? 1 : teken === '#14224C' ? 3 : 2; if (e.s1.k === 2) p[2] = teken; return { e: e, pal: p }; }
  /* hetzelfde gezichtje als in de rest van het spel: wat je hier ziet, zien je klasgenoten ook */
  function gezicht(n, maat, t){ return C.gezichtTenue(n, maat, t); }
  function shirtje(k, maat){ var lg = clubLogo(17, null, 1); return U.vlak(S.tenues[k], maat).replace(/<\/svg>$/, lg.replace('<svg', '<svg x="68" y="28"') + '</svg>'); }

  /* ---------- toneel ---------- */
  var doek3 = $('doek'), doek2 = $('doekplat'), doek = doek3, T = null, motor = '', DWING = O.beeld || '';
  var B = null, doel = { hoek: -.42, zoom: 1, mx: 0, my: -117, sx: 0, sy: 0, gloei: 0 }, snel = { hoek: 0, sl: 0 }, sleep = null, warm = '';
  /* drie standen: 3d, licht (minder scherp, lichtere schaduw) en plat (gewoon canvas, zonder videokaart) */
  function stoffen(t){ if (!t.plat) ['mouwV', 'kraagV', 'broekV', 'sokV', 'schoenV'].forEach(function(n){ t.zet(n, U[n]()); }); }
  function zetMotor(m){
    var t = null, oud = B, oudT = T; if (oudT){ oudT.weg(false); T = null; } if (P){ P.weg(true); P = null; } if (m !== 'plat' && window.ATELIER3D){ try { t = ATELIER3D.maak(doek3, m === 'licht', DWING === '3d' || DWING === 'licht'); } catch (e){ console.error(e); } }
    if (!t){ m = 'plat'; t = PLAT.maak(doek2); } T = t; motor = m; doek = m === 'plat' ? doek2 : doek3; doek2.hidden = m !== 'plat'; doek3.hidden = m === 'plat'; B = T.beeld;
    if (oud) ['hoek', 'zoom', 'mx', 'my', 'schuifX', 'schuifY'].forEach(function(k){ B[k] = oud[k]; });
    stoffen(T); $('zaal').dataset.motor = m; $('rustig').setAttribute('aria-checked', m === 'plat'); maatDoek(); }
  function wissel(m){ zetMotor(m); return bouw().then(function(){ maakPins(); richt(true); Object.assign(B, { zoom: doel.zoom, mx: doel.mx, my: doel.my, schuifX: doel.sx, schuifY: doel.sy }); T.teken(); volgPins(); }); }
  var ZICHT = { shirt: [60, 68, 1.62, -.3], mouw: [90, 44, 2.3, -.72], kraag: [60, 25, 2.9, -.16], logo: [78, 40, 3.3, -.2], sponsor: [60, 58, 2.3, -.1], nummer: [60, 82, 1.9, -.1], rug: [60, 56, 1.75, Math.PI - .2], broek: [60, 138, 2, -.5], sok: [60, 190, 2.6, -.5], schoen: [60, 203, 3.1, -.75] };
  var DELEN = [['kraag', 'Kraag', 'voor'], ['mouw', 'Mouwen', 'voor'], ['logo', 'Embleem', 'voor'], ['sponsor', 'Sponsor', 'voor'], ['shirt', 'Patroon', 'voor'], ['nummer', 'Nummer', 'voor'], ['broek', 'Broek', 'voor'], ['sok', 'Sokken', 'voor'], ['schoen', 'Schoenen', 'voor'], ['rug', 'Naam en nummer', 'achter'], ['shirt', 'Patroon', 'achter']];
  /* waar het lijntje het onderdeel raakt: op de rand, zodat het ontwerp zelf vrij blijft */
  function plekVan(d, kant){ var k = kit(); if (kant === 'achter') return d === 'rug' ? ['achter', 1 - (60 - 13 * k.nrMaat / 46) / 120, 74 / 130] : ['achter', 1 - 82 / 120, 104 / 130];
    return d === 'kraag' ? (function(){ var h = halsLijn(k.hals, .74, false); return ['voor', h[0] / 120, (h[1] + 1.4) / 130]; })() : d === 'mouw' ? ['mouwR', .36, .45] : d === 'logo' ? ['voor', (k.logoX + k.logoM * .3) / 120, (k.logoY - k.logoM * 1.15) / 130] : d === 'sponsor' ? ['voor', (62 + U.sponsorBreed(S.sponsor || 'sponsor') / 2) / 120, k.spY / 130] : d === 'nummer' ? ['voor', (k.nrX - .19 * k.nrMaat) / 120, k.nrY / 130] : d === 'shirt' ? ['voor', 86 / 120, 106 / 130] : d === 'broek' ? ['broekR', .45, .5] : d === 'sok' ? ['sokL', .62, .5] : ['schoenR', .4, .6]; }
  /* en waar de stip zelf hangt: naast het tenue, in tekenmaat vanaf het midden */
  function stipVan(d, kant){ var k = kit(); if (kant === 'achter') return d === 'rug' ? [49, 78] : [-49, 106]; return { kraag: [-29, 5], logo: [31, 3], mouw: [63, 24], sponsor: [50, Math.max(68, k.spY)], nummer: [-50, Math.max(70, k.nrY)], shirt: [48, 108], broek: [51, 140], sok: [-42, 188], schoen: [50, 203] }[d]; }
  var pins = [];
  function maakPins(){ $('stippen').innerHTML = DELEN.map(function(d, i){ return '<button type="button" data-d="deel:' + d[0] + '" data-i="' + i + '"><i></i><span>' + d[1] + '</span></button>'; }).join(''); pins = [].map.call($('stippen').children, function(el, i){ return { el: el, d: DELEN[i] }; }); plaatsPins(); }
  function plaatsPins(){ if (T) pins.forEach(function(p){ var q = plekVan(p.d[0], p.d[2]); p.pl = T.plek(q[0], q[1], q[2]); }); }
  function ruimte(){ var w = doek.clientWidth, h = doek.clientHeight; if (ui.deel === 'embleem') return { x: 0, y: 66, w: w, h: h - 66 }; if (SMAL.matches) return ui.deel ? { x: 0, y: 114, w: w, h: h * .46 - 116 } : { x: 66, y: 70, w: w - 66, h: h - (S.kit === 'uit' ? 262 : 192) }; if (LAAG.matches) return ui.deel ? { x: 176, y: 60, w: w - 176 - 400, h: h - 68 } : { x: 176, y: 56, w: w - 280, h: h - 56 - 76 }; return ui.deel ? { x: 140, y: 66, w: w - 140 - 450, h: h - 66 - 76 } : { x: 120, y: 66, w: w - 240, h: h - 66 - 84 }; }
  function richt(hou){
    if (!T) return; var r = ruimte(), h = doek.clientHeight, dpr = doek.width / doek.clientWidth, z = ZICHT[ui.deel], k = kit(), pas = Math.min(r.h / h, r.w / (h * .6));
    if (ui.deel === 'logo' || ui.deel === 'embleem') z = [k.logoX, k.logoY, 3.3, -.2 - (k.logoX - 60) * .012];
    if (z){ if (ui.deel === 'shirt' && ui.kant === 'achter') z = [60, 68, 1.62, Math.PI - .3]; doel.zoom = z[2] * Math.min(1, pas * (SMAL.matches ? 1.12 : 1.08)); var hh = z[3], x3 = (z[0] - 60) * .92; doel.mx = x3 * Math.cos(hh) + 15 * Math.sin(hh) * (ui.deel === 'broek' || ui.deel === 'sok' || ui.deel === 'schoen' ? 0 : 1); doel.my = -z[1]; if (T.plat) doel.mx = (z[0] - 60) * (hh > 1.6 ? 0 : 1); if (!hou) draaiNaar(hh); }
    else { doel.zoom = pas * 1.01; doel.mx = 0; doel.my = -119; if (!hou) draaiNaar(ui.kant === 'achter' ? Math.PI - .36 : -.42); }
    doel.sx = (r.x + r.w / 2 - doek.clientWidth / 2) * dpr; doel.sy = (r.y + r.h / 2 - h / 2) * dpr;
    $('zaal').style.setProperty('--a-mx', (r.x + r.w / 2) + 'px'); $('zaal').style.setProperty('--a-my', (r.y + r.h / 2) + 'px'); wek();
  }
  function draaiNaar(h){ var n = Math.round((B.hoek - h) / (2 * Math.PI)); doel.hoek = h + n * 2 * Math.PI; }
  function maatDoek(){ var d = motor === 'licht' ? .85 : Math.min(2, devicePixelRatio || 1) * (motor === 'plat' || devicePixelRatio > 1.4 ? 1 : 1.35); doek.width = Math.round(doek.clientWidth * d); doek.height = Math.round(doek.clientHeight * d); }
  var loopt = false, vorige = 0;
  function wek(){ if (!loopt && T && !dood){ loopt = true; vorige = performance.now(); requestAnimationFrame(stap); } }
  function stap(t){
    if (dood || !T){ loopt = false; return; }
    var dt = Math.min(.05, (t - vorige) / 1000 || .016); vorige = t; var k = RUSTIG ? 1 : 1 - Math.exp(-dt * 8.5), oudH = B.hoek, rust = true;
    if (sleep && sleep.soort === 'draai') B.hoek += (sleep.hoek - B.hoek) * (1 - Math.exp(-dt * 22)); else B.hoek += (doel.hoek - B.hoek) * k * .82;
    [['zoom', 'zoom'], ['mx', 'mx'], ['my', 'my'], ['schuifX', 'sx'], ['schuifY', 'sy'], ['gloei', 'gloei']].forEach(function(p){ var d = doel[p[1]] - B[p[0]]; B[p[0]] += d * k; if (Math.abs(d) > (p[0].length > 5 ? .4 : .004)) rust = false; });
    if (!RUSTIG){ var v = (B.hoek - oudH) / dt; snel.sl += ((v * .075 - B.slinger) * 70 - snel.sl * 8.5) * dt; B.slinger += snel.sl * dt; if (Math.abs(snel.sl) > .004 || Math.abs(B.slinger) > .003) rust = false; }
    if (Math.abs(doel.hoek - B.hoek) > .002 || sleep) rust = false;
    T.teken(); volgPins(); if (rust) loopt = false; else requestAnimationFrame(stap);
  }
  function asPunt(y){ return T.scherm(T.plat ? { x: 60, y: y } : { p: [0, -y, 0], n: [0, 0, 1] }); }
  function volgPins(){
    var actief = null, r = ruimte(), lijntjes = '', a0 = asPunt(20), a1 = asPunt(120), eh = (a1.y - a0.y) / 100, smal = SMAL.matches;
    pins.forEach(function(p){ var s = T.scherm(p.pl), aan = p.d[0] === ui.deel, q = stipVan(p.d[0], p.d[2]), as = asPunt(q[1]), x = as.x + q[0] * eh, y = as.y; x = Math.max(r.x + 14, Math.min(r.x + r.w - (smal ? 18 : 4), x));
      var bin = y > 58 && y < r.y + r.h + 40, weg = s.z < .12 || !bin || !!ui.deel; p.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; p.el.classList.toggle('weg', weg); p.el.classList.toggle('links', smal ? q[0] > 0 : q[0] < 0);
      if (!weg) lijntjes += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + s.x.toFixed(1) + ' ' + s.y.toFixed(1); if (aan && s.z > .05 && s.y > 58 && s.y < r.y + r.h + 40) actief = s; });
    $('poot1').setAttribute('d', lijntjes); $('poot2').setAttribute('d', lijntjes);
    var f = $('focuskader'), t0 = asPunt(2), t1 = asPunt(219), fy = Math.max(66, t0.y), fh = Math.min(r.y + r.h + 20, t1.y) - fy; f.style.cssText = 'left:' + Math.max(r.x, t0.x - 66 * eh) + 'px;width:' + Math.min(r.w, 132 * eh) + 'px;top:' + fy + 'px;height:' + Math.max(40, fh) + 'px';
    var pn = $('paneel'), dr = $('draad'), pt = $('draadpunt'), toon = actief && !pn.hidden; pt.style.display = toon ? '' : 'none'; if (toon){ pt.setAttribute('cx', actief.x); pt.setAttribute('cy', actief.y); }
    if (toon && !smal){ var px = pn.offsetLeft, py = Math.max(pn.offsetTop + 36, Math.min(actief.y, pn.offsetTop + pn.offsetHeight - 40)); dr.setAttribute('d', 'M' + actief.x + ' ' + actief.y + 'C' + (actief.x + (px - actief.x) * .5) + ' ' + actief.y + ' ' + (actief.x + (px - actief.x) * .5) + ' ' + py + ' ' + px + ' ' + py); dr.style.display = ''; } else dr.style.display = 'none';
  }
  /* met Tab bij een stip op de andere kant: het tenue draait mee */
  $('stippen').addEventListener('focusin', function(e){ if (wortel.dataset.muis != null) return; var i = [].indexOf.call($('stippen').children, e.target.closest('button')), k = i >= 0 && DELEN[i][2]; if (k && k !== ui.kant && !ui.deel){ ui.kant = k; balk(); richt(); } });
  /* de stippen vervagen na twee tellen en komen terug zodra je beweegt */
  function wakker(){ var z = $('zaal'); z.classList.remove('stipstil'); clearTimeout(wakker.t); if (!ui.stip) wakker.t = setTimeout(function(){ z.classList.add('stipstil'); }, 2000); }
  luister(window, 'pointermove', wakker); luister(window, 'pointerdown', wakker); luister(window, 'keydown', wakker);
  /* ---------- plaatjes bijwerken: alleen wat veranderd is ---------- */
  var bezig = Promise.resolve(), klein = Promise.resolve(), P = null, sleutels = {}, portret = {};
  var LV = { x: -1.8, y: -10.5, w: 43.6, h: 58 };
  function legLogo(t, k){ t = t || T; k = k || kit(); var v = t.beeld.lv || LV, s = k.logoM * 2 / 43.6; t.beeld.logoVak = [k.logoX + (v.x + v.w / 2 - 20) * s, k.logoY + (v.y + v.h / 2 - 22.5) * s, v.w * s / 2, v.h * s / 2]; t.roer(); }
  /* alle plaatjes van een tenue. Werkt met een kopie van het ontwerp, dus een klik onderweg kan er niets aan veranderen */
  async function platenVan(naam, wat){
    var s = JSON.parse(JSON.stringify(S)), k = s.tenues[naam], st = { kit: naam, sponsor: s.sponsor, rug: s.rug }, w = function(x){ return !wat || wat.indexOf(x) >= 0; }, uit = {}, lv = null, a;
    if (w('voor')){ a = await U.shirt(k, st, false); uit.voor = a[0]; uit.voorV = a[1]; } if (w('achter')){ a = await U.shirt(k, st, true); uit.achter = a[0]; uit.achterV = a[1]; }
    if (w('mouw')){ uit.mouwR = await U.mouw(k, k.band); uit.mouwL = await U.mouw(k, false); uit.kraag = U.kraag(k); }
    if (w('logo')){ var lsv = clubLogo(640, s, 1, false, 1.5); lv = vakVan(lsv); uit.logo = await U.logoDoek(lsv, lv.h / lv.w, C.helderheid(k.k1) < .5 ? '#FBF6F1' : '#14224C', 15); }
    if (w('broek') || w('logo')){ var bl = clubLogo(320, s, 1, true), bv = vakVan(bl), l = await U.logoDoek(bl, bv.h / bv.w); uit.broekR = await U.broek(k, st, 1, l); uit.broekL = await U.broek(k, st, -1); }
    if (w('sok')){ uit.sok = U.sok(k); uit.schoen = U.schoen(k); }
    return { naam: naam, k: k, uit: uit, lv: lv };
  }
  function zetOp(t, r){ var b = t.beeld, k = r.k; b.hals = k.hals; b.kraagKl = k.kraag; b.schoenKl = [k.schoen, k.schoenK || k.k2]; b.stof = k.stof; b.binnen = t.hex(k.k1); b.binnenBroek = t.hex(k.broek); b.led = t.hex(C.helderheid(k.k1) < .2 || C.helderheid(k.k1) > .85 ? k.k2 : k.k1); b.donker = donker() ? 1 : 0; b.podiumKleur = donker() ? '#4A5165' : '#EFE6DD'; if (r.lv) b.lv = r.lv; Object.keys(r.uit).forEach(function(n){ t.zet(n, r.uit[n]); }); legLogo(t, k); }
  async function bouwNu(wat){ var r = await platenVan(S.kit, wat); if (dood || r.naam !== S.kit) return; zetOp(T, r); legLogo(); $('zaal').style.setProperty('--a-club1', r.k.k1); $('zaal').style.setProperty('--a-club2', C.kleurAfstand(r.k.k1, r.k.k2) < .1 ? r.k.broek : r.k.k2); }
  var wachtrij = null;
  function bouw(wat, licht){ if (!T) return Promise.resolve(); randen(); clearTimeout(bouw.t); bouw.t = setTimeout(kleintjes, licht ? 700 : 300); if (wachtrij){ wachtrij = wachtrij === 'alles' || !wat ? 'alles' : wachtrij.concat(wat); return bezig; } wachtrij = wat || 'alles'; bezig = bezig.then(function(){ var w = wachtrij; wachtrij = null; return bouwNu(w === 'alles' ? null : w); }).then(function(){ if (dood) return; plaatsPins(); if (!RUSTIG && !licht) snel.sl += .55; wek(); }).catch(function(e){ console.error(e); }); return bezig; }
  /* kleine portretten voor de knoppen en het rek. Ze worden op een eigen doek getekend: het podium merkt er niets van */
  function sleutel(n){ var t = S.tenues.thuis; return JSON.stringify([motor, donker(), S.tenues[n], t.k1, t.k2, S.e, S.pal, S.ster, S.sponsor, S.rug, club.naam]); }
  function klaarDoek(){ if (P) return P; var c = document.createElement('canvas'), t = null; c.width = 720; c.height = 936; if (motor !== 'plat') try { t = ATELIER3D.maak(c, motor === 'licht', true); } catch (e){} P = t || PLAT.maak(c); P.doek = c; stoffen(P); Object.assign(P.beeld, { hoek: -.42, slinger: 0, zoom: 1.03, mx: 0, my: -114, podiumAan: 0 }); return P; }
  function kleintjes(){ clearTimeout(bouw.t); return klein = klein.then(async function(){ if (!T) return; for (var beurt = 0; beurt < 12 && !dood; beurt++){ var n = [S.kit, 'thuis', 'uit', 'keeper'].filter(function(q){ return sleutels[q] !== sleutel(q); })[0]; if (!n) break; var z = sleutel(n), r = await platenVan(n); if (dood) return; var p = klaarDoek(); zetOp(p, r); p.teken(); var c = document.createElement('canvas'); c.width = 480; c.height = 624; c.getContext('2d').drawImage(p.doek, 0, 0, 480, 624); portret[n] = c; sleutels[n] = z;
      var k = wortel.querySelector('[data-kit="' + n + '"]'); if (k){ var x = k.getContext('2d'); x.clearRect(0, 0, 200, 260); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 200, 260); } await new Promise(function(g){ setTimeout(g, 0); }); } }).catch(function(e){ console.error(e); }); }

  /* ---------- prijzen: dezelfde rekensom als op de server (C.kledingKosten) ---------- */
  function heb(s){ return C.uiterlijkHeeft(club.bezit.concat(club.draagt), s); }
  function prijs(s){ return heb(s) ? 0 : C.uiterlijkPrijs(s); }
  function kostVan(e){ return E.delen(e).reduce(function(a, k){ return a + prijs(k); }, 0); }
  function kosten(s){ s = s || S; return C.kledingKosten({ tenues: s.tenues, embleem: s.e ? { e: s.e } : null, sponsor: s.sponsor, logo: club.oud.logo, vorm: club.oud.vorm, letters: club.oud.letters }, club.bezit, club.draagt); }
  function vind(l, id){ var x = l.filter(function(y){ return y[0] === id; })[0]; return x ? x[1] : id; }
  function noem(s){ var a = s.split(':'), i = a[a.length - 1]; if (a[0] === 'e') return a[1] === 'v' ? 'Embleem, vorm: ' + vind(E.VORMEN, i) : a[1] === 'r' ? 'Embleem, rand: ' + vind(E.RANDEN, i) : a[1] === 'l' ? 'Embleem, vulling: ' + vind(E.VULLINGEN, i) : a[1] === 'b' ? 'Embleem, lint: ' + vind(E.LINTEN, i) : a[1] === 't' ? 'Embleem, letters: ' + vind(E.LETTERS, i) : 'Embleem, symbool: ' + E.SYMBOLEN[i][0];
    return s === 'a:band' ? 'Aanvoerdersband' : s === 'b:sponsor' ? 'Sponsor op je shirt' : a[0] === 'p' ? 'Patroon: ' + vind(C.PATRONENALLE, i) : a[0] === 'h' ? 'Kraag: ' + { polo: 'Polo', opstaand: 'Opstaand' }[i] : a[0] === 'n' ? 'Nummers: ' + vind(U.NRSTIJL, i) : a[0] === 'm' ? 'Mouwen: ' + { baan: 'Baan', dubbel: 'Dubbele baan', ringen: 'Ringen', punt: 'Punt' }[i] : 'Stof: ' + ['', 'Satijn', 'Ribstof', 'Katoen'][i]; }
  /* overal dezelfde manier: een munt met de prijs, of een vinkje als je het al hebt gekocht */
  function muntjes(n){ return '<span class="prijs">' + munt(n) + '<span class="sr"> munten</span></span>'; }
  var VINK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3.200L13 4.800"/></svg>';
  function pr(s){ var p = prijs(s); return p ? muntjes(p) : C.uiterlijkPrijs(s) > 0 ? '<span class="hebt">' + VINK + '<span class="sr">heb je al</span></span>' : ''; }

  /* ---------- keuzes ---------- */
  function kaart(d, aan, plaatje, naam, sleutel){ return '<button type="button" data-d="' + d + '" aria-pressed="' + !!aan + '">' + plaatje + '<span>' + naam + '</span>' + (sleutel ? pr(sleutel) : '') + '</button>'; }
  function kleuren(sl){ var key = ui.deel + (ui.tab[ui.deel] || ''), a = sl.some(function(s){ return s[0] === ui.slot[key]; }) ? ui.slot[key] : sl[0][0], nu = String(haal(a) || U.nummerKleur(kit())).toUpperCase(), naam = sl.filter(function(s){ return s[0] === a; })[0][1];
    return '<div>' + (sl.length > 1 ? '<div class="potten" role="group" aria-label="Welke kleur">' + sl.map(function(s){ return '<button type="button" data-d="slot:' + s[0] + '" aria-pressed="' + (s[0] === a) + '"><i style="background:' + (haal(s[0]) || (s[0] === 'kit.spVlakK' ? kit().k1 : s[0] === 'kit.nrK' || s[0] === 'kit.spK' ? U.nummerKleur(kit()) : kit().k2)) + '"></i>' + s[1] + '</button>'; }).join('') + '</div>' : '<h3>' + naam + '</h3>') +
      '<div class="stalen" role="group" aria-label="' + naam + '">' + C.KLEUREN.concat([['#C8102E', 'rood']]).map(function(k){ return '<button type="button" style="background:' + k[0] + '" data-d="zet:' + a + ':' + k[0] + '" aria-pressed="' + (nu === k[0]) + '" aria-label="' + k[1] + '" title="' + k[1] + '"></button>'; }).join('') + '<label class="eigen" title="Eigen kleur"><span class="sr">Eigen kleur kiezen</span><input type="color" data-kleur="' + a + '" value="' + nu + '"></label></div></div>'; }
  function schuif(p, naam, min, max, st, toon){ var v = haal(p), e = toon || ''; return '<label class="a-schuif"><span>' + naam + '</span><input type="range" data-r="' + p + '" data-e="' + e + '" min="' + min + '" max="' + max + '" step="' + st + '" value="' + v + '" style="--a-p:' + (v - min) / (max - min) * 100 + '%"><output>' + eenheid(v, e) + '</output></label>'; }
  function eenheid(v, e){ return e === '%' ? Math.round(v) + '%' : e === 'g' ? Math.round(v) + '°' : ''; }
  function keus(kop, p, opties, sl){ return '<div><h3>' + kop + '</h3><div class="keus">' + opties.map(function(o){ return '<button type="button" data-d="zet:' + p + ':' + o[0] + '" aria-pressed="' + (String(haal(p)) === String(o[0])) + '">' + o[1] + (sl ? ' ' + pr(sl + o[0]) : '') + '</button>'; }).join('') + '</div></div>'; }
  function aanuit(p, naam, sl){ return '<button type="button" class="aanuit" role="switch" aria-checked="' + !!haal(p) + '" data-d="wissel:' + p + '"><i></i>' + naam + (sl ? pr(sl) : '') + '</button>'; }
  var SETS = [['#F26749', '#FBF6F1', '#14224C'], ['#14224C', '#83A5F2', '#EA9836'], ['#8C2B3A', '#D4A93A', '#FBF6F1'], ['#F28A2E', '#FBF6F1', '#14224C'], ['#1A1C24', '#FBF6F1', '#F26749'], ['#83A5F2', '#FBF6F1', '#14224C'], ['#F2D649', '#1A1C24', '#FBF6F1'], ['#9B6BF2', '#C9B3F2', '#14224C'], ['#0E6BA8', '#3CC6E8', '#FBF6F1'], ['#F27BB0', '#14224C', '#FBF6F1'], ['#FBF6F1', '#204ECF', '#83A5F2'], ['#C8102E', '#FBF6F1', '#1A1C24']];
  var SETNAAM = ['Koraal', 'Nachtblauw', 'Bordeaux', 'Oranje', 'Zwart en wit', 'Hemelsblauw', 'Geel en zwart', 'Paars', 'Zee en ijs', 'Roze', 'Wit en blauw', 'Rood en wit'];
  var PROFS = O.profs || [];
  var IDEE = [['Delfts blauw', { k1: '#FBF6F1', k2: '#204ECF', k3: '#83A5F2', patroon: 'delfts', mouw: '#204ECF', kraag: '#204ECF', boord: '#83A5F2', broek: '#204ECF', sok: '#FBF6F1', sokband: '#204ECF' }], ['Avondgracht', { k1: '#14224C', k2: '#EA9836', k3: '#204ECF', patroon: 'gevels', mouw: '#14224C', kraag: '#EA9836', boord: '#EA9836', broek: '#14224C', sok: '#EA9836', sokband: '#14224C' }], ['Winterstop', { k1: '#C8102E', k2: '#FBF6F1', k3: '#14224C', patroon: 'noors', mouw: '#C8102E', kraag: '#14224C', boord: '#14224C', broek: '#14224C', sok: '#C8102E', sokband: '#FBF6F1', stof: 3 }],
    ['Bollenveld', { k1: '#F27BB0', k2: '#FBF6F1', k3: '#8C2B3A', patroon: 'tulpen', mouw: '#8C2B3A', kraag: '#FBF6F1', boord: '#F27BB0', broek: '#8C2B3A', sok: '#F27BB0', sokband: '#FBF6F1' }], ['Wadlopen', { k1: '#0E6BA8', k2: '#3CC6E8', k3: '#FBF6F1', patroon: 'hoogte', mouw: '#0E6BA8', kraag: '#FBF6F1', boord: '#3CC6E8', broek: '#0E6BA8', sok: '#3CC6E8', sokband: '#FBF6F1' }], ['Cassettebandje', { k1: '#FBF6F1', k2: '#F26749', k3: '#204ECF', patroon: 'jaren90', mouw: '#204ECF', kraag: '#F26749', boord: '#F26749', broek: '#F26749', sok: '#FBF6F1', sokband: '#204ECF' }]];
  function halsPlaat(h){ var k = kit(), p = h === 'v' ? 'M14 8 30 40 46 8' : h === 'polo' ? 'M12 10Q30 34 48 10' : h === 'opstaand' ? 'M16 6v12Q30 28 44 18V6' : h === 'boot' ? 'M8 13Q30 24 52 13' : 'M13 8Q16 30 30 30T47 8'; return '<svg viewBox="0 0 60 48" width="68" height="54" aria-hidden="true"><path d="M13 8Q2 12-4 18V48H64V18Q58 12 47 8' + (h === 'v' ? 'L30 40z' : 'Q46 30 30 30T13 8z') + '" fill="' + k.k1 + '"/><path d="' + p + '" fill="none" stroke="#0B1029" stroke-opacity=".25" stroke-width="' + (h === 'opstaand' ? 13 : 9) + '"/><path d="' + p + '" fill="none" stroke="' + k.kraag + '" stroke-width="' + (h === 'opstaand' ? 11 : 7) + '" stroke-linejoin="round"/>' + (h === 'polo' ? '<path d="M12 7 4 24l19 5 7-6zM48 7l8 17-19 5-7-6z" fill="' + k.kraag + '" stroke="#0B1029" stroke-opacity=".35" stroke-width="1.2" stroke-linejoin="round"/><path d="M30 24v18" stroke="' + k.kraag + '" stroke-width="6"/><circle cx="30" cy="32" r="1.4" fill="#14224C"/><circle cx="30" cy="39" r="1.4" fill="#14224C"/>' : '') + '</svg>'; }
  function nrPlaat(s){ var k = Object.assign({}, kit(), { nrStijl: s, k1: kit().k1 }), x = U.doek(60, 40, 2); x.fillStyle = k.k1; x.fillRect(0, 0, 60, 40); U.schrijf(x, null, '10', 30, 20, 30, k, U.nummerKleur(k), U.nummerRand(k)); return '<img alt="" width="68" height="45" style="border-radius:8px" src="' + x.canvas.toDataURL() + '">'; }
  function tabs(l){ var a = ui.tab[ui.deel] || l[0][0]; ui.tab[ui.deel] = a; return '<div class="tabs" role="tablist">' + l.map(function(t){ return '<button type="button" role="tab" aria-selected="' + (t[0] === a) + '" data-d="tab:' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  var INHOUD = {
    shirt: function(){ var t = tabs([['patroon', 'Patroon'], ['kleur', 'Kleuren'], ['stof', 'Stof']]), k = kit(), a = ui.tab.shirt, h = '';
      if (a === 'patroon'){ var g = ui.groep || (ui.groep = U.groep(k.patroon)); h = '<div><div class="filter" role="group" aria-label="Soort patroon">' + [['klassiek', 'Klassiek'], ['speels', 'Speels'], ['nieuw', 'Nieuw']].map(function(x){ return '<button type="button" data-d="groep:' + x[0] + '" aria-pressed="' + (g === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          (k.patroon !== 'effen' ? '<div style="margin-bottom:12px">' + schuif('kit.schaal', 'Grootte', U.herhaalt(k.patroon) ? 50 : 100, 200, 5, '%') + schuif('kit.draai', 'Draaien', -90, 90, 5, 'g') + '</div>' : '') +
          '<div class="kaarten">' + U.PATRONEN.filter(function(p){ return U.groep(p[0]) === g; }).map(function(p){ return kaart('zet:kit.patroon:' + p[0], k.patroon === p[0], U.vlak(Object.assign({}, k, { patroon: p[0], schaal: 100, draai: 0 }), 74), p[1], 'p:' + p[0]); }).join('') + '</div></div>'; }
      else if (a === 'kleur') h = kleuren([['kit.k1', 'Shirt'], ['kit.k2', 'Patroon']].concat(U.derde(k.patroon) ? [['kit.k3', 'Accent']] : []).concat([['kit.mouw', 'Mouwen']])) + '<div><h3>Hele tenue in een keer</h3><div class="sets">' + SETS.map(function(s, i){ return '<button type="button" data-d="set:' + i + '" aria-pressed="' + (k.k1 === s[0] && k.k2 === s[1]) + '"><span><i style="background:' + s[0] + '"></i><i style="background:' + s[1] + '"></i><i style="background:' + s[2] + '"></i></span>' + SETNAAM[i] + '</button>'; }).join('') + '</div></div><div><h3>Kleuren van bekende clubs</h3><div class="kaarten">' + PROFS.map(function(q, i){ return kaart('prof:' + i, k.k1 === q[1] && k.k2 === q[2] && k.patroon === q[3] && k.broek === q[4], U.vlak(Object.assign({}, k, { k1: q[1], k2: q[2], patroon: q[3], schaal: 100, draai: 0, mouw: q[6] || q[1], kraag: q[2], boord: q[2], mouwPat: 'effen' }), 62), q[0], 'p:' + q[3]); }).join('') + '</div></div><p>Kleuren zijn altijd gratis. Een patroon met een munt erbij niet.</p>';
      else h = '<div class="kaarten drie">' + [['0', 'Sportgaas', 'radial-gradient(circle,rgba(11,16,41,.45) 1.2px,transparent 1.6px) 0 0/7px 7px'], ['1', 'Satijn', 'linear-gradient(115deg,transparent 20%,rgba(255,255,255,.75) 42%,transparent 60%)'], ['2', 'Ribstof', 'repeating-linear-gradient(90deg,rgba(11,16,41,.32) 0 1.5px,transparent 1.5px 6px)'], ['3', 'Katoen', 'repeating-linear-gradient(45deg,rgba(255,255,255,.18) 0 1px,transparent 1px 3px)']].map(function(s){ return kaart('zet:kit.stof:' + s[0], k.stof == s[0], '<i style="width:84px;height:70px;border-radius:10px;background:' + s[2] + ',' + k.k1 + '"></i>', s[1], 'f:' + s[0]); }).join('') + '</div><p>De stof verandert hoe het licht op je shirt valt. Draai het tenue om het te zien.</p>';
      return ['Shirt', t, h]; },
    mouw: function(){ var k = kit(); return ['Mouwen', '', '<div class="kaarten drie">' + [['effen', 'Effen'], ['baan', 'Baan'], ['dubbel', 'Dubbele baan'], ['ringen', 'Ringen'], ['punt', 'Punt'], ['shirt', 'Zoals je shirt']].map(function(m){ var q = { effen: '', baan: 'M34 0h12v60H34z', dubbel: 'M30 0h6v60h-6zM44 0h6v60h-6z', ringen: 'M0 6h80v7H0zM0 20h80v7H0zM0 34h80v7H0z', punt: 'M22 0h36L40 42z', shirt: '' }[m[0]]; return kaart('zet:kit.mouwPat:' + m[0], k.mouwPat === m[0], '<svg viewBox="0 0 80 56" width="80" height="56" aria-hidden="true"><defs><clipPath id="ms' + m[0] + '"><path d="M10 0h60l-5 54H15z"/></clipPath></defs><g clip-path="url(#ms' + m[0] + ')"><path d="M0 0h80v56H0z" fill="' + (m[0] === 'shirt' ? k.k1 : k.mouw) + '"/>' + (m[0] === 'shirt' ? '<g transform="translate(-20 -40)">' + U.patroon(k) + '</g>' : '<path d="' + q + '" fill="' + (k.mouwK || k.k2) + '"/>') + '<path d="M0 47h80v10H0z" fill="' + k.boord + '"/></g></svg>', m[1], 'm:' + m[0]); }).join('') + '</div>' +
      kleuren([['kit.mouw', 'Mouw']].concat(k.mouwPat !== 'effen' && k.mouwPat !== 'shirt' ? [['kit.mouwK', 'Versiering']] : []).concat([['kit.boord', 'Boord']]).concat(k.band ? [['kit.bandKleur', 'Band']] : [])) + aanuit('kit.band', 'Aanvoerdersband', 'a:band')]; },
    kraag: function(){ var k = kit(); return ['Kraag', '', '<div class="kaarten drie">' + [['rond', 'Rond'], ['v', 'V-hals'], ['polo', 'Polo'], ['opstaand', 'Opstaand'], ['boot', 'Boothals']].map(function(h){ return kaart('zet:kit.hals:' + h[0], k.hals === h[0], halsPlaat(h[0]), h[1], 'h:' + h[0]); }).join('') + '</div>' + kleuren([['kit.kraag', 'Kraag'], ['kit.boord', 'Mouwboord']].concat(k.bies ? [['kit.biesK', 'Bies']] : [])) + aanuit('kit.bies', 'Bies op kraag en mouwboord')]; },
    sponsor: function(){ return ['Sponsor', '', '<label class="tekstveld"><h3>Naam op je borst</h3><input data-t="sponsor" maxlength="14" value="' + esc(S.sponsor) + '" autocomplete="off"></label><p aria-live="polite" id="at-tekstfout">Verzin zelf een bakker of garage uit je dorp. Laat leeg voor geen sponsor.</p>' + '<div class="a-tip" id="at-sptip"' + (spTip() ? '' : ' hidden') + '><p>Je shirt heeft een patroon. Met een vlak erachter lees je de naam beter.</p><button type="button" class="breed" data-d="wissel:kit.spVlak">Zet er een vlak achter</button></div>' + schuif('kit.spY', 'Hoogte', 48, 100, 1) + aanuit('kit.spVlak', 'Vlak achter de letters') + kleuren([['kit.spK', 'Letters']].concat(kit().spVlak ? [['kit.spVlakK', 'Vlak']] : [])) + '<p>Je kunt de sponsor ook op je shirt vastpakken en verschuiven.</p>']; },
    nummer: function(){ return ['Naam en nummer', '', nummerIn(false)]; }, rug: function(){ return ['Naam en nummer', '', nummerIn(true)]; },
    broek: function(){ var k = kit(); return ['Broek', '', keus('Versiering', 'kit.broekPat', [['effen', 'Geen'], ['bies', 'Bies'], ['dubbel', 'Dubbele bies'], ['vleug', 'Vleugel'], ['zoom', 'Gekleurde zoom']]) + kleuren([['kit.broek', 'Broek']].concat(k.broekPat !== 'effen' ? [['kit.broekK', 'Versiering']] : []))]; },
    sok: function(){ return ['Sokken', '', keus('Versiering', 'kit.sokPat', [['effen', 'Geen'], ['banden', 'Banden'], ['ringen', 'Ringen'], ['top', 'Brede band'], ['blok', 'Geblokt'], ['streep', 'Streep']]) + kleuren([['kit.sok', 'Sokken'], ['kit.sokband', 'Versiering']])]; },
    schoen: function(){ return ['Schoenen', '', kleuren([['kit.schoen', 'Schoen'], ['kit.schoenK', 'Strepen']]) + '<p>Alleen voor het mooi: schoenen maken je spelers niet sneller.</p>']; },
    logo: function(){ return ['Plek op je shirt', '', schuif('kit.logoM', 'Grootte', 5, 13, 1) + schuif('kit.logoX', 'Opzij', 40, 80, 1) + schuif('kit.logoY', 'Hoogte', 32, 90, 1) + '<div class="keus">' + [['79:38', 'Op het hart'], ['60:40', 'In het midden'], ['41:38', 'Andere kant']].map(function(q){ return '<button type="button" data-d="logoplek:' + q[0] + '">' + q[1] + '</button>'; }).join('') + '</div><p>Of pak je embleem op het shirt vast en versleep het.</p><button type="button" class="breed" data-d="deel:embleem">Terug naar je embleem</button>']; },
    rek: function(){ var t = tabs([['verhaal', 'Verhalen'], ['mijn', 'Mijn ontwerpen'], ['los', 'Losse tenues']]), a = ui.tab.rek, h;
      if (a === 'verhaal') h = '<div class="draai vol" role="group" aria-label="Welke kleuren"><button type="button" data-d="vk:eigen" aria-pressed="' + (ui.verhaalKleur === 'eigen') + '">Mijn clubkleuren</button><button type="button" data-d="vk:verhaal" aria-pressed="' + (ui.verhaalKleur !== 'eigen') + '">Verhaalkleuren</button></div><div class="verhalen">' + V.L.map(function(v, i){ var s = metVerhaal(v), k = kosten(s).som, d = s.tenues, aan = ui.verhaal === i; return '<button type="button" data-d="verhaal:' + i + '" aria-pressed="' + aan + '"><span class="vb">' + U.vlak(d.thuis, 106) + '<span>' + E.svg(s.e, s.pal, 46, { club: clubNu(), vol: 1 }) + U.vlak(d.uit, 42) + U.vlak(d.keeper, 42) + '</span></span><span class="vn"><b>' + v.naam + '</b>' + (k ? muntjes(k) : '<span class="hebt">' + VINK + '<span class="sr">kost niets</span></span>') + '</span>' + (aan ? '<small>' + v.zin + '</small>' : '') + '</button>'; }).join('') + '</div><p>Je krijgt een thuistenue, uittenue, keeperstenue en embleem. Daarna pas je alles aan. Je betaalt pas als je opslaat.</p>';
      else if (a === 'mijn') h = mijnHtml('alles') + '<p>Er passen zes ontwerpen in. Bewaren is gratis: je betaalt pas als je opslaat voor je club.</p>';
      else h = '<p>Alleen voor je ' + { thuis: 'thuistenue', uit: 'uittenue', keeper: 'keeperstenue' }[S.kit] + '. De rest van je club blijft zoals het is.</p><div class="kaarten drie">' + IDEE.map(function(d, i){ return kaart('idee:' + i, false, U.vlak(Object.assign({}, kit(), { schaal: 100, draai: 0 }, d[1]), 88), d[0], 'p:' + d[1].patroon); }).join('') + '</div>';
      return ['Ontwerpen', t, h]; },
    club: function(){ var c = O.club, kan = O.clubnaam && !c.naamVast && (c.naamKan || 0) <= (O.nu || Date.now()), mis = c.naamVast ? 'Je docent heeft je clubnaam vastgezet.' : kan ? 'Je kunt je clubnaam een keer per maand veranderen. Dat gaat meteen in, los van Opslaan.' : 'Je hebt je clubnaam onlangs veranderd.' + (c.naamKan && O.tijdTekst ? ' Dat kan weer vanaf ' + O.tijdTekst(c.naamKan).replace(/ om .*/, '') + '.' : '');
      return ['Club', '', '<div><label class="tekstveld"><h3>Naam van je club</h3><input id="at-clubnaam" maxlength="24" value="' + esc(ui.naam == null ? club.naam : ui.naam) + '" autocomplete="off"' + (kan ? '' : ' disabled') + '></label>' + (kan ? '<button type="button" class="breed los2" data-d="naamvraag">Naam veranderen</button>' : '') + '<p class="onder2" id="at-naamfout">' + mis + '</p></div>' +
      '<label class="tekstveld"><h3>Naam van je stadion</h3><input data-t="stadionNaam" maxlength="28" value="' + esc(S.stadionNaam) + '" autocomplete="off" placeholder="bijvoorbeeld Het Valkennest"></label><p aria-live="polite" id="at-tekstfout" hidden></p>' +
      '<div><h3>Stoelen in je stadion</h3><div class="kaarten drie">' + [['club', 'Effen'], ['strepen', 'Strepen'], ['twee', 'Twee kleuren']].concat(!C.stoelenOk(c.stoelen) || S.stoelen === 'effen' ? [['effen', 'Blauw, zoals nu']] : []).map(function(s){ return kaart('zet:stoelen:' + s[0], S.stoelen === s[0], stoelSvg(s[0]), s[1]); }).join('') + '</div></div><p>De stoelen krijgen de kleuren van je thuisshirt. Ze zijn gratis en iedereen ziet ze in je stadion.</p>' +
      (O.stadion ? '<button type="button" class="breed" data-d="stadion3d">Bekijk je stadion in 3D</button>' : '') + (O.doek ? '<button type="button" class="breed" data-d="spandoek">Spandoek en sjaal ontwerpen</button>' : '') + '<button type="button" class="breed" data-d="sterren">Titelsterren kiezen</button>']; }
  };
  function stoelSvg(soort){ var t = S.tenues.thuis, s = '<rect width="66" height="40" rx="6" fill="#1B2A66"/>'; for (var r = 0; r < 6; r++) for (var i = 0; i < 12; i++){ var vak = Math.floor(i / 4), k = soort === 'strepen' ? ((5 - r) >> 1) % 2 : soort === 'twee' ? vak % 2 : soort === 'club' ? 0 : -1; s += '<rect x="' + (4 + i * 4.6 + vak * 2) + '" y="' + (4 + r * 5.6) + '" width="3.6" height="4" rx="1" fill="' + (k < 0 ? '#4A5AB2' : k ? t.k2 : t.k1) + '"/>'; } return '<svg viewBox="0 0 66 40" width="92" height="56" aria-hidden="true">' + s + '</svg>'; }
  /* wat je club wordt met dit verhaal, zonder iets te veranderen */
  function metVerhaal(v){ var p = v.pal, s = JSON.parse(JSON.stringify(S)), t = S.tenues.thuis; if (ui.verhaalKleur === 'eigen'){ var q = S.e ? S.pal : [t.k1, t.k2, S.pal[2]]; p = { a: q[0], b: q[1], c: q[2] }; }
    ['thuis', 'uit', 'keeper'].forEach(function(k){ var o = S.tenues[k], n = V.kit(v, k, p); s.tenues[k] = Object.assign(basis({ k1: n.k1, k2: n.k2 }), { mouwK: '', broekK: '', nrK: '', spK: '', stof: 0 }, n, { logoX: o.logoX, logoY: o.logoY, logoM: o.logoM, nrX: o.nrX, nrY: o.nrY, nrMaat: o.nrMaat, spY: o.spY, spVlak: n.patroon !== 'effen' && n.patroon !== 'baan', band: o.band, bandKleur: o.bandKleur, nrUit: o.nrUit }); });
    s.pal = V.pal(p); s.e = E.ok(E.maak(v.e)); return s; }
  function mijnHtml(soort){ var emb = soort === 'embleem'; if (!O.ontwerpen) return emb ? '<div class="mijn"><div class="rekjes klein"><div><button type="button" class="o" data-d="oudemb">' + oudLogo(54, S, true) + 'Oude logo</button></div></div></div>' : ''; return '<div class="mijn"><h3>' + (emb ? 'Uit je eigen ontwerpen' : 'Mijn ontwerpen') + '</h3><div class="rekjes' + (emb ? ' klein' : '') + '">' + (emb ? '<div><button type="button" class="o" data-d="oudemb">' + oudLogo(54, S, true) + 'Oude logo</button></div>' : '') +
      rek.map(function(r, i){ var lg = clubLogo(emb ? 54 : 34, { e: r.d.e, pal: r.d.pal, tenues: r.d.tenues }, 1, true); return '<div><button type="button" class="o" data-d="' + (emb ? 'pakemb' : 'pak') + ':' + i + '">' + (emb ? lg : U.vlak(r.d.tenues.thuis, 92) + '<span class="rl">' + lg + '</span>') + 'Ontwerp ' + (i + 1) + '</button><button type="button" class="x" data-d="wegrek:' + i + '" aria-label="Ontwerp ' + (i + 1) + ' weghalen">&times;</button></div>'; }).join('') + (rek.length < 6 ? '<button type="button" class="a-leeg" data-d="hang">+ Bewaar wat<br>je nu hebt</button>' : '') + '</div></div>'; }
  /* de tip staat altijd in het paneel en komt tevoorschijn tijdens het typen: het paneel zelf wordt dan niet opnieuw getekend */
  function spTip(){ return !!S.sponsor && !kit().spVlak && kit().patroon !== 'effen'; }
  function nummerIn(rug){ var k = kit(); return '<div class="regel"><label>Naam op de rug<input data-t="rug.naam" maxlength="10" value="' + esc(S.rug.naam) + '" autocomplete="off"></label><label class="kort">Nummer<input data-t="rug.nr" type="number" min="1" max="99" inputmode="numeric" value="' + S.rug.nr + '"' + (S.kit === 'keeper' ? ' disabled' : '') + '></label></div><p aria-live="polite" id="at-tekstfout"' + (S.kit === 'keeper' ? '' : ' hidden') + '>Je keeper speelt altijd met nummer 1.</p><div><h3>Letters</h3><div class="kaarten">' + U.NRSTIJL.map(function(n){ return kaart('zet:kit.nrStijl:' + n[0], k.nrStijl === n[0], nrPlaat(n[0]), n[1], 'n:' + n[0]); }).join('') + '</div></div>' + kleuren([['kit.nrK', 'Kleur van het nummer']]) + '<div>' + schuif('kit.nrMaat', 'Grootte', 60, 130, 5, '%') + '</div>' + (rug ? '' : aanuit('kit.nrUit', 'Geen nummer op de borst')); }

  /* ---------- tekenen van het scherm ---------- */
  function paneel(houScroll){
    var p = $('paneel'), l = p.querySelector('.lijf'), y = houScroll && l ? l.scrollTop : 0, foc = document.activeElement && p.contains(document.activeElement) ? document.activeElement.getAttribute('data-d') : null;
    $('zaal').classList.toggle('kiest', !!ui.deel); $('zaal').dataset.deel = ui.deel; if (ui.deel === 'club') $('tribune').innerHTML = TOON.tribune(S.stoelen, S.tenues.thuis.k1, S.tenues.thuis.k2); if (!ui.deel || ui.deel === 'embleem'){ p.hidden = true; return; }
    var a = INHOUD[ui.deel](); p.innerHTML = '<div class="kop"><h2>' + a[0] + '</h2><button type="button" class="rond" data-d="dicht" aria-label="Klaar, paneel sluiten"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' + a[1] + '<div class="lijf">' + a[2] + '</div>'; p.hidden = false; p.querySelector('.lijf').scrollTop = y;
    if (foc){ var f = p.querySelector('[data-d="' + CSS.escape(foc) + '"]'); if (f) f.focus({ preventScroll: true }); }
  }
  var IC = { hanger: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.500V7a2 2 0 1 0-2-2M12 8.500 3 16h18z"/></svg>', huis: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11M4 20h16M9 20v-6h6v6"/></svg>', ster: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.600 6 6.400.500-4.900 4.200 1.500 6.300L12 16.600 6.400 20l1.500-6.300L3 9.500 9.400 9z"/></svg>' };
  function kits(){
    var nav = $('kits'); if (!nav.children.length) nav.innerHTML = [['thuis', 'Thuis'], ['uit', 'Uit'], ['keeper', 'Keeper']].map(function(k){ return '<button type="button" data-d="kit:' + k[0] + '"><canvas width="200" height="260" data-kit="' + k[0] + '" aria-hidden="true"></canvas>' + k[1] + '</button>'; }).join('') + '<button type="button" class="compleet" data-d="compleet">' + IC.ster + '<span>Kies een ontwerp</span></button><button type="button" class="rek" data-d="mijnrek" id="at-rekknop">' + IC.hanger + '<span>Mijn ontwerpen</span><b id="at-rektel"></b></button><button type="button" class="rek" data-d="deel:club">' + IC.huis + '<span>Club</span></button><div class="uitlet" id="at-uitlet" hidden></div>';
    nav.querySelectorAll('[data-d^="kit:"]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-d') === 'kit:' + S.kit); });
    var t = $('rektel'); t.textContent = rek.length || ''; t.hidden = !rek.length; starten(); uitlet();
  }
  /* de kaart rechts: laat meteen zien wat er te halen is */
  function starten(){ var el = $('start'), z = JSON.stringify([S.tenues.thuis.k1, S.tenues.thuis.k2, S.pal, S.e && 1]); el.hidden = !!ui.deel; if (el.hidden || el.dataset.z === z) return; el.dataset.z = z; var a = [2, 6, 7].map(function(i){ return metVerhaal(V.L[i]); });
    el.innerHTML = '<div class="waaier" aria-hidden="true">' + a.map(function(s){ return '<span>' + U.vlak(s.tenues.thuis, 104) + '</span>'; }).join('') + '<i>' + E.svg(a[1].e, a[1].pal, 58, { club: clubNu(), vol: 1 }) + '</i></div><h2>Acht complete ontwerpen</h2><p>Thuis, uit, keeper en embleem, in jouw kleuren.</p><button type="button" class="blauw" data-d="compleet">Kies een compleet ontwerp</button>'; }
  /* thuis en uit: kijkt naar het hele shirt, de mouwen en de broek, niet alleen naar de hoofdkleur */
  var oordeel = { z: '', goed: true };
  function uitlet(){ var el = $('uitlet'), t = S.tenues.thuis, u = S.tenues.uit, z = JSON.stringify([t, u]); el.hidden = S.kit !== 'uit'; if (el.hidden) return; function zet(){ var h = '<p>' + (oordeel.goed ? 'Van ver goed uit elkaar te houden met thuis.' : '<b>Dit lijkt te veel op je thuistenue.</b>') + '</p><button type="button" data-d="naast">Bekijk voorstellen</button>'; if (el.dataset.h !== h){ el.dataset.h = h; el.innerHTML = h; } }
    zet(); if (oordeel.z !== z) U.verschil(t, u).then(function(r){ oordeel = { z: z, goed: r.goed }; zet(); }); }
  function balk(){
    randen(); var k = kosten(), ander = anders(), o = $('opslaan'); $('naam').textContent = club.naam; $('munten').textContent = munt(club.munten);
    /* op een telefoon is er geen plek voor de losse munten: daar staat je saldo altijd klein in deze knop */
    function knop(t, kort, klein){ return '<span class="lang">' + t + '</span><span class="kort2">' + kort + '<small>' + klein + '</small></span>'; }
    o.disabled = !ander || slaatOp; o.innerHTML = slaatOp ? 'Even bezig' : !ander || !k.som ? knop(ander ? 'Opslaan' : 'Opgeslagen', ander ? 'Opslaan' : 'Opgeslagen', munt(club.munten) + (club.munten === 1 ? ' munt' : ' munten')) : knop('Opslaan voor ' + munt(k.som), 'Opslaan', munt(k.som) + ' van ' + munt(club.munten)); o.setAttribute('aria-label', !ander ? 'Opgeslagen. Je hebt ' + munt(club.munten) + ' munten.' : k.som ? 'Opslaan voor ' + munt(k.som) + ' munten. Je hebt er ' + munt(club.munten) + '.' : 'Opslaan');
    $('ongedaan').disabled = !heen.length; $('opnieuw').disabled = !weer.length; $('kvoor').setAttribute('aria-pressed', ui.kant === 'voor'); $('kachter').setAttribute('aria-pressed', ui.kant === 'achter');
  }
  function scherm(hou){ kits(); balk(); paneel(hou); if (TAFEL.isOpen()) TAFEL.teken(); }
  function meld(t, knop, f, duur){ if (!t || dood) return; var m = $('melding'); m.textContent = t; if (knop){ var b = document.createElement('button'); b.type = 'button'; b.textContent = knop; b.onclick = function(){ m.classList.remove('aan'); f(); }; m.appendChild(b); } m.classList.add('aan'); clearTimeout(meld.t); meld.t = setTimeout(function(){ m.classList.remove('aan'); }, duur || (knop ? 5000 : 2400)); }
  var groepS = '';
  function onthoud(g){ if (g && g === groepS) return; groepS = g || ''; ui.verhaal = -1; heen.push(JSON.stringify(S)); if (heen.length > 60) heen.shift(); weer = []; }
  function deelVan(p){ if (p === 'stoelen' || p === 'stadionNaam') return []; var w = p.split('.')[1]; return /^(sok|sokband|sokPat|schoen|schoenK)$/.test(w) ? ['sok'] : /^(mouw|mouwPat|mouwK|boord|band|bandKleur|bies|biesK)$/.test(w) ? ['mouw'] : /^(broek|broekPat|broekK)$/.test(w) ? ['broek'] : /^(spY|spK|spVlak|spVlakK|nrX|nrY|nrUit)$/.test(w) || p === 'sponsor' ? ['voor'] : w === 'kraag' ? ['mouw', 'voor'] : w === 'hals' || w === 'nrMaat' || w === 'nrK' || w === 'nrStijl' ? ['voor', 'achter'] : p.indexOf('rug.') === 0 ? ['voor', 'achter', 'broek'] : null; }
  function kies(d, kant){ groepS = ''; if (d) geraakt(); ui.deel = d; if (d === 'shirt') ui.groep = ''; if (kant) ui.kant = kant; else if (d === 'rug') ui.kant = 'achter'; else if (d && d !== 'shirt' && d !== 'rek') ui.kant = 'voor'; if (TAFEL.isOpen() && d !== 'embleem'){ TAFEL.dicht(); stil(false); } if (B) B.heet = null; scherm(); richt(d === 'rek'); wakker(); clearTimeout(kies.t); if (d === 'embleem') kies.t = setTimeout(function(){ if (ui.deel === 'embleem'){ TAFEL.open(); stil(true); } }, RUSTIG || T.plat ? 0 : 420); if (!d) doek.focus({ preventScroll: true }); }
  var DOE = {
    deel: function(d, b){ var i = b && b.getAttribute('data-i'); if (d === 'logo' && i != null) d = 'embleem'; kies(d, i != null ? DELEN[i][2] : null); var h = $('paneel').querySelector('.kop .rond'); if (h && b && b.matches(':focus-visible')) h.focus(); }, dicht: function(){ kies(''); }, compleet: function(){ ui.tab.rek = 'verhaal'; kies('rek'); var h = $('paneel').querySelector('.tabs [aria-selected=true]'); if (h) h.focus({ preventScroll: true }); }, mijnrek: function(){ ui.tab.rek = 'mijn'; kies('rek'); },
    meer: function(){ var m = $('meermenu'); m.hidden = !m.hidden; $('meer').setAttribute('aria-expanded', !m.hidden); if (!m.hidden) m.querySelector('button').focus({ preventScroll: true }); }, stip: function(){ ui.stip = !ui.stip; $('stipaan').setAttribute('aria-checked', ui.stip); wakker(); },
    prof: function(i){ onthoud(); var q = PROFS[i]; Object.assign(kit(), { k1: q[1], k2: q[2], patroon: q[3], schaal: 100, draai: 0, mouw: q[6] || q[1], kraag: q[2], boord: q[2], broek: q[4], sok: q[5], sokband: q[2], mouwPat: 'effen', mouwK: '', broekK: '', nrK: '', spK: '' }); scherm(true); bouw(); },
    sterren: function(){ kies('embleem'); clearTimeout(kies.t); TAFEL.open(); stil(true); TAFEL.laag('ster'); }, vk: function(k){ ui.verhaalKleur = k; paneel(true); },
    verhaal: function(i){ onthoud(); S = metVerhaal(V.L[i]); ui.verhaal = +i; ui.kant = 'voor'; scherm(true); richt(true); alle(); meld(V.L[i].naam + ': thuis, uit, keeper en embleem') ; },
    naast: function(){ naast(); }, naastweg: function(){ $('naast').hidden = true; stil(false); var b = wortel.querySelector('[data-d="naast"]'); if (b) b.focus(); }, voorstel: function(i){ onthoud(); S.tenues.uit = voor[+i][1]; scherm(true); alle().then(naast); },
    oudemb: function(){ onthoud(); S.e = null; scherm(true); bouw(['logo']); meld('Je oude logo staat er weer op'); }, pakemb: function(i){ onthoud(); var r = rek[i].d; S.e = r.e ? E.ok(r.e) : null; if (r.pal) S.pal = r.pal.slice(); scherm(true); bouw(['logo']); },
    toon: function(){ kleintjes().then(function(){ if (dood) return; $('melding').classList.remove('aan'); TOON.open('foto', false); stil(true); }); }, rustig: async function(){ var m = motor === 'plat' ? 'licht' : 'plat', w = motor; if (m !== 'plat'){ await laad3d(); if (dood) return; } try { localStorage.setItem('cb-beeld', m === 'plat' ? 'plat' : ''); localStorage.removeItem('cb-motor'); } catch (e){} wissel(m === 'plat' ? 'plat' : beste3d || 'licht').then(function(){ meld(motor === 'plat' ? 'Rustig beeld staat aan: een plat tenue, zonder 3D' : w === motor ? '' : 'Je tenue staat weer in 3D'); alle(); }); },
    kit: function(k){ S.kit = k; groepS = ''; scherm(true); richt(true); bouw(); }, kant: function(k){ ui.kant = k; if (ui.deel && ui.deel !== 'shirt' && ui.deel !== 'rek' && ui.deel !== 'club') ui.deel = ''; scherm(true); richt(); },
    tab: function(t){ ui.tab[ui.deel] = t; paneel(); if (T) richt(true); }, groep: function(g){ ui.groep = g; paneel(); }, slot: function(s){ ui.slot[ui.deel + (ui.tab[ui.deel] || '')] = s; paneel(true); },
    zet: function(r){ var i = r.indexOf(':'), p = r.slice(0, i), w = r.slice(i + 1); onthoud(); if (p === 'kit.stof') w = +w; var oud = haal(p); zetW(p, w); var k = kit();
      if (p === 'kit.k1' && k.mouw === oud) k.mouw = w; if (p === 'kit.k1' && k.sok === oud) k.sok = w; if (p === 'kit.k2'){ ['kraag', 'boord', 'sokband'].forEach(function(q){ if (k[q] === oud) k[q] = w; }); } if (p === 'kit.kraag' && k.boord === oud) k.boord = w; if (p === 'kit.patroon'){ k.schaal = 100; k.draai = 0; }
      scherm(true); bouw(deelVan(p)); }, wissel: function(p){ onthoud(); zetW(p, !haal(p)); scherm(true); bouw(deelVan(p)); },
    set: function(i){ onthoud(); var s = SETS[i], k = kit(); Object.assign(k, { k1: s[0], k2: s[1], k3: s[2], mouw: s[0], kraag: s[1], boord: s[1], broek: s[2], sok: s[0], sokband: s[1], nrK: '', spK: '' }); scherm(true); bouw(); },
    idee: function(i){ onthoud(); Object.assign(kit(), { schaal: 100, draai: 0, nrK: '', spK: '', stof: 0 }, IDEE[i][1]); scherm(true); bouw(); meld(IDEE[i][0] + ' aangetrokken'); },
    logoplek: function(w){ onthoud(); var q = w.split(':'); kit().logoX = +q[0]; kit().logoY = +q[1]; scherm(true); legLogo(); plaatsPins(); richt(true); bouw([], true); },
    hang: async function(){ if (rek.length > 5){ meld('Je zes plekken zijn vol. Haal er eerst een weg.'); return false; } var p = pakket(), j = await vraag(O.ontwerpen, { actie: 'bij', ontwerp: { tenues: p.tenues, embleem: p.embleem } }); if (dood) return false; if (!j.ontwerpen){ meld(zin(j.fout), '', null, 6000); return false; } rekUit(j); scherm(true); vlieg(); meld('Bewaard bij Mijn ontwerpen, als ontwerp ' + rek.length); return true; },
    pak: function(i){ onthoud(); var d = kopie(rek[i].d); S.tenues = d.tenues; S.e = d.e; if (d.pal) S.pal = d.pal; scherm(true); alle(); meld('Ontwerp ' + (+i + 1) + ' aangetrokken'); },
    wegrek: async function(i){ var r = rek[i], j = r && await vraag(O.ontwerpen, { actie: 'weg', id: r.id }); if (dood || !r) return; if (!j.ontwerpen) return meld(zin(j.fout), '', null, 6000); rekUit(j); scherm(true); meld('Ontwerp weggehaald', 'Terugzetten', async function(){ var p = pakket(r.d.e ? Object.assign({}, S, r.d) : Object.assign({}, S, { tenues: r.d.tenues, e: null })), t = await vraag(O.ontwerpen, { actie: 'bij', plek: +i, ontwerp: { tenues: p.tenues, embleem: p.embleem } }); if (dood) return; if (t.ontwerpen){ rekUit(t); scherm(true); } else meld(zin(t.fout), '', null, 6000); }); },
    terugzet: function(){ if (!heen.length) return; weer.push(JSON.stringify(S)); S = JSON.parse(heen.pop()); groepS = ''; TAFEL.sluitKleur(); scherm(true); alle(); }, opnieuw: function(){ if (!weer.length) return; heen.push(JSON.stringify(S)); S = JSON.parse(weer.pop()); groepS = ''; TAFEL.sluitKleur(); scherm(true); alle(); },
    opslaan: function(){ if (kosten().som) bon(); else bewaar(); }, koop: function(){ $('bon').close(); bewaar(); }, bonweg: function(){ naSluit = null; $('bon').close(); },
    terug: function(){ if (ui.deel) return kies(''); vraagWeg(null); }, wegopslaan: function(){ $('bon').close(); bewaar(true); }, wegbewaar: async function(){ $('bon').close(); if (await DOE.hang()) sluit(); }, weggooien: function(){ $('bon').close(); sluit(); },
    spandoek: function(x, b){ O.doek(b); },
    stadion3d: function(x, b){ var t = S.tenues.thuis; O.stadion(Object.assign({}, O.club, { k1: t.k1, k2: t.k2, stoelen: S.stoelen === 'effen' ? '' : S.stoelen, stadionNaam: S.stadionNaam, emb: S.e ? E.uit({ pal: S.pal, e: S.e }, clubNu()) : undefined }), b); },
    /* de clubnaam gaat meteen in en kan daarna een maand niet veranderen: dus eerst een vraag */
    naamvraag: function(){ var i = $('clubnaam'), n = i.value.replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim(), f = $('naamfout'); function mis(t){ f.className = 'onder2 fout'; f.textContent = t; i.focus(); } ui.naam = n; if (n === club.naam) return mis('Zo heet je club al. Vul eerst een andere naam in.'); if (n.length < 2) return mis('Vul een naam van minstens twee letters in.'); if (vies(n)) return mis('Deze naam kan niet. Kies een andere naam.');
      var d = $('bon'); d.innerHTML = '<h2 id="at-bonkop">Je club ' + esc(n) + ' noemen?</h2><p>Dat gaat meteen in, voor iedereen. Daarna kun je de naam een maand niet veranderen.</p><div class="bonvoet"><button type="button" class="tn-knop" data-d="bonweg">Terug</button><button type="button" class="tn-knop vol" data-d="naamja">Ja, verander de naam</button></div>'; d.showModal(); },
    naamja: async function(){ $('bon').close(); var j = await vraag(O.clubnaam, ui.naam); if (dood) return; if (!j.club) return meld(zin(j.fout), '', null, 6000); ui.naam = null; O.club = j.club; club = leesClub(j.club); scherm(true); alle(); meld('Je club heet nu ' + club.naam); }
  };
  /* de rest van het scherm even niet bereikbaar als er iets overheen ligt */
  function stil(aan){ ['vakdoek', 'stippen', 'kits', 'onder', 'paneel', 'start'].forEach(function(i){ $(i).inert = aan; }); }
  /* het podium eerst, daarna de kleine tenues die veranderd zijn */
  function alle(){ return bouw().then(kleintjes); }
  function rekUit(j){ rek = (j.ontwerpen || []).map(function(x){ var t = x.tenues || {}, em = E.keur(x.embleem); return { id: x.id, d: { tenues: { thuis: basis(t.thuis), uit: basis(t.uit), keeper: basis(t.keeper) }, e: em ? E.ok(em.e) : null, pal: em ? em.pal : null } }; }); }
  function kopie(x){ return JSON.parse(JSON.stringify(x)); }
  /* opslaan voor je club. De server keurt, rekent en stuurt de club terug; pas daarna is het bewaard */
  async function bewaar(gaWeg){
    var k = kosten(); if (slaatOp || k.som > club.munten) return; slaatOp = true; balk();
    var j = await vraag(O.opslaan, Object.assign(pakket(), { gezien: k.som })); slaatOp = false; if (dood) return;
    if (!j.club){ naSluit = null; balk(); return meld(zin(j.fout || 'opslaan lukte niet'), '', null, 6000); }
    var kit = S.kit; O.club = j.club; club = leesClub(j.club); S = staatVan(j.club); S.kit = kit; bewaard = JSON.stringify(pakket()); groepS = ''; if (gaWeg) return sluit();
    if (TAFEL.isOpen() || ui.deel) kies(''); scherm(true); alle().then(function(){ if (dood) return; $('melding').classList.remove('aan'); TOON.open('foto', true); stil(true); });
  }
  /* weggaan met werk dat nog niet bewaard is */
  function wegvraag(){ var k = kosten(), kort = k.som > club.munten, d = $('bon'), vol = rek.length > 5; d.innerHTML = '<h2 id="at-bonkop">Je ontwerp is nog niet opgeslagen</h2><p>' + (kort ? 'Opslaan kost ' + munt(k.som) + ' munten en je hebt er ' + munt(club.munten) + '. Bewaar het als ontwerp, dan kun je later verder.' : k.som ? 'Opslaan kost ' + munt(k.som) + ' munten. Bewaren als ontwerp is gratis: dan verandert er nog niets aan je club.' : 'Opslaan is gratis. Bewaar je het als ontwerp, dan verandert er nog niets aan je club.') + (vol ? ' <b>Je zes plekken zijn vol.</b>' : '') + '</p><div class="bonvoet rij3"><button type="button" class="tn-knop vol" data-d="wegopslaan"' + (kort ? ' disabled' : '') + '>Opslaan' + (k.som ? ' voor ' + munt(k.som) : '') + '</button><button type="button" class="tn-knop" data-d="wegbewaar"' + (vol ? ' disabled' : '') + '>Bewaar als ontwerp</button><button type="button" class="tn-knop" data-d="weggooien">Weggooien</button><button type="button" class="stilknop" data-d="bonweg">Verder ontwerpen</button></div>'; d.showModal(); }
  /* weg uit de kleedkamer. Is er iets niet bewaard, dan eerst de vraag; dan is wat er daarna moet gebeuren (een ander scherm van het spel) */
  function vraagWeg(dan){ if (slaatOp) return; naSluit = dan || null; if ($('bon').open) $('bon').close(); naSluit = dan || null; if (anders()) wegvraag(); else sluit(); }
  function sluit(){ var d = naSluit; naSluit = null; O.klaar(d); }
  /* het tenue vliegt naar de knop waar het voortaan hangt */
  function vlieg(){ var doelEl = $('rekknop'), c = portret.thuis, t = $('rektel'); t.classList.remove('nieuw'); void t.offsetWidth; t.classList.add('nieuw'); if (RUSTIG || !c || !doelEl.offsetParent) return; var v = document.createElement('canvas'); v.width = 240; v.height = 312; v.getContext('2d').drawImage(c, 0, 0, 240, 312); v.className = 'vlieg'; $('zaal').appendChild(v); var r = ruimte(), d = doelEl.getBoundingClientRect(), x = r.x + r.w / 2 - 120, y = r.y + r.h / 2 - 156; v.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(1.2)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translate(' + (d.left + d.width / 2 - 120) + 'px,' + (d.top + d.height / 2 - 156) + 'px) scale(.12)', opacity: .9 }], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function(){ v.remove(); }; }
  /* de bon: per onderdeel de prijs */
  function bon(){ var k = kosten(), kort = k.som - club.munten, d = $('bon'); d.innerHTML = '<h2 id="at-bonkop">Dit is nieuw</h2><ul>' + k.wat.map(function(s){ return '<li><span>' + noem(s) + '</span>' + muntjes(prijs(s)) + '</li>'; }).join('') + '<li class="som"><span>Samen</span>' + muntjes(k.som) + '</li></ul><p>' + (kort > 0 ? '<b>Je komt nog ' + munt(kort) + ' munten tekort.</b> Bewaar het bij Mijn ontwerpen en kom later terug.' : 'Je houdt ' + munt(-kort) + ' munten over. Wat je koopt, houd je. Je ploeg wordt er niet sterker van.') + '</p><div class="bonvoet"><button type="button" class="tn-knop" data-d="bonweg">Terug</button>' + (kort > 0 ? '<button type="button" class="tn-knop vol" data-d="bonbewaar"' + (rek.length > 5 ? ' disabled' : '') + '>Bewaar bij Mijn ontwerpen</button>' : '<button type="button" class="tn-knop vol" data-d="koop">Kopen en opslaan</button>') + '</div>'; d.showModal(); }
  DOE.bonbewaar = function(){ $('bon').close(); DOE.hang(); };
  /* thuis en uit naast elkaar. Alleen voorstellen die zelf de toets halen en ook onderling verschillen */
  var voor = [];
  async function voorstellen(){ var t = S.tenues.thuis, u = S.tenues.uit, L = '#FBF6F1', D = C.kleurAfstand('#14224C', t.k1) < .22 ? '#1A1C24' : '#14224C', A = [S.pal[2], '#EA9836', '#F26749', '#83A5F2'].filter(function(k){ return C.kleurAfstand(k, t.k1) > .25 && C.kleurAfstand(k, t.k2) > .2; })[0] || '#F2D649', Z = C.kleurAfstand('#83A5F2', t.k1) > C.kleurAfstand('#FCDED6', t.k1) ? '#83A5F2' : '#FCDED6';
    function m(k1, k2, pat, broek, sok, kraag, band){ return Object.assign({}, u, { k1: k1, k2: k2, k3: t.k3, patroon: pat, schaal: 100, draai: 0, mouw: k1, kraag: kraag, boord: kraag, broek: broek, sok: sok, sokband: band, mouwPat: 'effen', mouwK: '', broekK: '', nrK: '', spK: '', spVlak: false }); }
    var pool = [['Donker', m(D, t.k1, 'effen', D, D, A, A)], ['Licht met band', m(L, t.k1, 'baan', L, L, t.k1, t.k1)], ['Accent', m(A, D, 'effen', D, A, D, D)], ['Omgekeerd', Object.assign(m(t.k2, t.k1, t.patroon, t.k1, t.k2, t.k1, t.k1), { schaal: t.schaal, draai: t.draai })], ['Donkere strepen', m(D, A, 'strepen', D, A, A, D)], ['Helften', m(A, D, 'helft', D, D, L, A)], ['Zacht', m(Z, D, 'baan', D, Z, D, D)], ['Licht', m(L, D, 'effen', D, L, D, D)], ['Tweede kleur', m(t.k2, t.k1, 'effen', t.k2, t.k2, t.k1, t.k1)]], uit = [];
    for (var i = 0; i < pool.length && uit.length < 5; i++){ if (!(await U.verschil(t, pool[i][1])).goed) continue; var dubbel = false; for (var q of uit) if ((await U.verschil(q[1], pool[i][1])).heel < .12) dubbel = true; if (!dubbel) uit.push(pool[i]); } return uit; }
  async function naast(){ voor = await voorstellen(); var n = $('naast'), goed = (await U.verschil(S.tenues.thuis, S.tenues.uit)).goed, ver = function(k){ return '<span>' + NAMEN.slice(1, 4).map(function(q){ return gezicht(q, 38, S.tenues[k]); }).join('') + '</span>'; };
    n.innerHTML = '<div class="a-nk"><h2>Thuis en uit naast elkaar</h2><button type="button" class="rond" data-d="naastweg" aria-label="Klaar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="np"><figure><canvas width="480" height="624" data-n="thuis"></canvas><figcaption>Thuis</figcaption></figure><div class="ver ' + (goed ? 'goed' : 'mis') + '"><b>' + (goed ? 'Goed uit elkaar te houden' : 'Dit lijkt te veel op elkaar') + '</b><small>zo ziet het eruit vanaf de tribune</small><div aria-hidden="true">' + ver('thuis') + ver('uit') + '</div></div><figure><canvas width="480" height="624" data-n="uit"></canvas><figcaption>Uit</figcaption></figure></div><h3>Uittenues die goed afsteken bij thuis</h3><div class="nv">' + voor.map(function(v, i){ var k = kosten(Object.assign({}, S, { tenues: Object.assign({}, S.tenues, { uit: v[1] }) })).som - kosten().som; return '<button type="button" data-d="voorstel:' + i + '"><em class="a-vink">' + VINK + '<span class="sr">steekt goed af: </span></em>' + U.vlak(v[1], 82) + '<span>' + v[0] + '</span>' + (k > 0 ? muntjes(k) : '') + '</button>'; }).join('') + '</div>';
    n.querySelectorAll('canvas').forEach(function(c){ var p = portret[c.dataset.n]; if (p) c.getContext('2d').drawImage(p, 0, 0); }); n.hidden = false; stil(true); if (!n.contains(document.activeElement)) n.querySelector('.rond').focus({ preventScroll: true }); }
  /* de aanwijzing verdwijnt na de eerste tik */
  function geraakt(){ $('zaal').classList.add('geraakt'); }
    luister(wortel, 'click', function(e){ if (!$('meermenu').hidden && !e.target.closest('#at-meermenu,#at-meer')) DOE.meer(); var b = e.target.closest('[data-d]'); if (!b || b.disabled) return; var d = b.getAttribute('data-d'), i = d.indexOf(':'); DOE[i < 0 ? d : d.slice(0, i)](i < 0 ? '' : d.slice(i + 1), b); });
  luister(wortel, 'input', function(e){
    var el = e.target, p;
    if ((p = el.getAttribute('data-r'))){ onthoud('r' + p); zetW(p, +el.value); el.style.setProperty('--a-p', (el.value - el.min) / (el.max - el.min) * 100 + '%'); el.nextElementSibling.textContent = eenheid(+el.value, el.getAttribute('data-e')); if (/logo[XYM]$/.test(p)){ legLogo(); plaatsPins(); if (ui.deel === 'logo') richt(true); wek(); } else bouw(deelVan(p), true); balk(); }
    else if ((p = el.getAttribute('data-kleur'))){ onthoud('k' + p); zetW(p, el.value.toUpperCase()); bouw(deelVan(p), true); balk(); }
    else if ((p = el.getAttribute('data-t'))){ var w = el.value, f = $('tekstfout'), mis, gek = false;
      /* een leeg nummerveld is even niets: het nummer blijft staan tot er een nieuw staat */
      if (p === 'rug.nr' && w === '' && !(el.validity && el.validity.badInput)) return;
      if ((p === 'sponsor' || p === 'stadionNaam') && !e.isComposing){ var net = E.schoon(w, 99); if (net.replace(/ /g, '') !== w.normalize('NFC').replace(/\s/g, '')){ if (!vies(w)){ gek = true; el.value = w = net; } } }
      mis = vies(w); mis = p === 'rug.nr' && !/^0*[1-9]\d?$/.test(w) ? 'Kies een nummer van 1 tot en met 99.' : mis ? 'Dit woord kan niet. Kies iets anders.' : (p === 'stadionNaam' && w.trim() && w.trim().length < 3) ? 'Vul minstens drie letters in, of laat het leeg.' : p === 'sponsor' && w.trim().length === 1 ? 'Vul minstens twee letters in, of laat het leeg.' : ''; if (mis){ if (!f.dataset.o) f.dataset.o = f.hidden ? ' ' : f.textContent || ' '; f.hidden = false; f.className = 'fout'; f.textContent = mis; return; } if (f && f.className){ f.className = ''; f.textContent = f.dataset.o; f.hidden = !f.dataset.o.trim(); } if (gek && f){ if (!f.dataset.o) f.dataset.o = f.hidden ? ' ' : f.textContent || ' '; f.hidden = false; f.className = 'fout'; f.textContent = TEKENS; } if (p === 'stadionNaam') w = E.schoon(w, 28);
      onthoud('t' + p); if (p === 'sponsor') w = C.sponsorOk(w); if (p === 'rug.naam') w = C.rugOk({ naam: w }).naam; if (p === 'rug.nr') w = C.rugOk({ nr: w }).nr; zetW(p, w); if (p === 'sponsor' && $('sptip')) $('sptip').hidden = !spTip(); bouw(deelVan(p), true); balk(); }
  });
  /* verlaat je het nummerveld met iets dat niet kan, dan staat er weer het nummer dat je hebt. De uitleg blijft staan */
  luister(wortel, 'focusout', function(e){ if (e.target.getAttribute && e.target.getAttribute('data-t') === 'rug.nr' && e.target.value !== String(S.rug.nr)) e.target.value = S.rug.nr; });
  luister(wortel, 'change', function(e){ if (e.target.getAttribute('data-kleur')) scherm(true); groepS = ''; });
  luister(document, 'keydown', function(e){
    if ((e.ctrlKey || e.metaKey) && !/INPUT/.test(e.target.tagName + (e.target.type === 'range' ? 'x' : ''))){ var z = e.key.toLowerCase(); if (z === 'z' && !e.shiftKey){ e.preventDefault(); DOE.terugzet(); } else if (z === 'y' || (z === 'z' && e.shiftKey)){ e.preventDefault(); DOE.opnieuw(); } }
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')){ e.preventDefault(); if (!$('meermenu').hidden){ DOE.meer(); $('meer').focus(); } else if (TOON.isOpen()) toonDicht(); else if (!$('naast').hidden) DOE.naastweg(); else if (TAFEL.sluitKleur(true)) return; else if (ui.deel) kies(''); else DOE.terug(); }
    if ((e.target === doek3 || e.target === doek2) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){ e.preventDefault(); doel.hoek += (e.key === 'ArrowLeft' ? -1 : 1) * .35; kantUitHoek(); wek(); }
  });
  /* ---------- aanraken: draaien, aanwijzen, vastpakken ---------- */
  function deelBij(r){ if (!r) return ''; var k = kit(); if (r.nr === 1){ var x = r.u * 120, y = r.v * 130; if (Math.abs(x - k.logoX) < k.logoM + 1 && Math.abs(y - k.logoY) < k.logoM * 1.2 + 2) return 'logo'; if (S.sponsor && Math.abs(y - k.spY) < 6 && Math.abs(x - 60) < 27) return 'sponsor'; if (!k.nrUit && Math.abs(y - k.nrY) < .11 * k.nrMaat && Math.abs(x - k.nrX) < .17 * k.nrMaat) return 'nummer'; return 'shirt'; }
    if (r.nr === 2) return Math.abs(r.u - .5) < .25 && r.v > .2 && r.v < .68 ? 'rug' : 'shirt'; return { 3: 'mouw', 4: 'mouw', 5: 'kraag', 6: 'broek', 7: 'sok', 8: 'schoen' }[r.nr]; }
  function heet(d, r){ var k = kit(); if (!d) return null; var n = { shirt: r && r.nr === 2 ? [2] : [1], rug: [2], mouw: [3, 4], kraag: [5], broek: [6], sok: [7], schoen: [8] }[d] || [1], v = d === 'logo' ? [k.logoX, B.logoVak[1], B.logoVak[2] + .4, B.logoVak[3] + .4] : d === 'sponsor' ? [60, k.spY, 28, 6] : d === 'nummer' ? [k.nrX, k.nrY, .17 * k.nrMaat, .114 * k.nrMaat] : d === 'rug' ? [60, 60, 33, 35] : null; return { nrs: n, vak: v }; }
  function kantUitHoek(){ var a = Math.cos(doel.hoek) >= 0 ? 'voor' : 'achter'; if (a !== ui.kant && !ui.deel){ ui.kant = a; balk(); } }
  {
    var opPin = 0;
    $('stippen').addEventListener('click', function(e){ if (opPin){ e.stopPropagation(); e.preventDefault(); opPin = 0; } }, true);
    function begin(e){ geraakt(); var pin = e.currentTarget === $('stippen'); opPin = 0; if (!pin) doek.setPointerCapture(e.pointerId); var r = pin ? null : T.raak(e.clientX, e.clientY), d = deelBij(r); sleep = { x: e.clientX, y: e.clientY, h0: B.hoek, hoek: B.hoek, d: d, r: r, ver: 0, soort: 'draai', v: 0, t: e.timeStamp };
      if (r && r.nr === 1 && d === ui.deel && (d === 'logo' || d === 'sponsor' || d === 'nummer')){ var k = kit(); sleep.soort = 'stuk'; sleep.dx = (d === 'logo' ? k.logoX : d === 'nummer' ? k.nrX : 60) - r.u * 120; sleep.dy = (d === 'logo' ? k.logoY : d === 'nummer' ? k.nrY : k.spY) - r.v * 130; } if (pin) sleep.pin = 1; }
    doek3.addEventListener('pointerdown', begin); doek2.addEventListener('pointerdown', begin); $('stippen').addEventListener('pointerdown', begin);
    luister(window, 'pointermove', function(e){
      if (!sleep){ if (e.target !== doek) return; var r = T.raak(e.clientX, e.clientY), d = deelBij(r), s = d + (r ? r.nr : ''); doek.classList.toggle('wijs', !!d); doek.classList.toggle('sleep', d && d === ui.deel && /logo|sponsor|nummer/.test(d)); if (s !== warm){ warm = s; if (d){ B.heet = heet(d, r); } doel.gloei = d && d !== ui.deel ? 1 : 0; pins.forEach(function(p){ p.el.classList.toggle('bij', p.d[0] === d && p.d[2] === (r && r.nr === 2 ? 'achter' : 'voor') && d !== ui.deel); }); wek(); } return; }
      sleep.ver = Math.max(sleep.ver, Math.hypot(e.clientX - sleep.x, e.clientY - sleep.y)); if (sleep.ver < 5) return;
      if (sleep.soort === 'stuk'){ var q = T.raak(e.clientX, e.clientY); if (!q || q.nr !== 1) return; if (!sleep.op){ onthoud(); sleep.op = 1; } var k = kit(), x = q.u * 120 + sleep.dx, y = q.v * 130 + sleep.dy, kl = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
        if (sleep.d === 'logo'){ k.logoX = Math.round(kl(Math.abs(x - 60) < 1.6 ? 60 : x, 40, 80)); k.logoY = Math.round(kl(y, 32, 90)); legLogo(); wek(); } else if (sleep.d === 'sponsor'){ k.spY = Math.round(kl(y, 48, 100)); bouw(['voor'], true); } else { k.nrX = Math.round(kl(Math.abs(x - 60) < 2 ? 60 : x, 40, 80)); k.nrY = Math.round(kl(y, 40, 106)); bouw(['voor'], true); } return; }
      doek.classList.add('pak'); var nh = sleep.h0 + (e.clientX - sleep.x) * .0095; sleep.v = (nh - sleep.hoek) / Math.max(8, e.timeStamp - sleep.t) * 1000; sleep.t = e.timeStamp; sleep.hoek = nh; wek(); });
    function los(e){ if (!sleep) return; var s = sleep; sleep = null; doek.classList.remove('pak'); if (s.pin){ if (s.ver < 5) return; opPin = 1; setTimeout(function(){ opPin = 0; }, 50); } if (s.soort === 'draai' && s.ver >= 5){ doel.hoek = s.hoek + Math.max(-2.4, Math.min(2.4, s.v * .22)); kantUitHoek(); wek(); return; } if (s.soort === 'stuk' && s.op){ plaatsPins(); scherm(true); bouw(['voor'], true); return; } if (e.type === 'pointerup'){ if (s.d) kies(s.d === 'logo' && ui.deel !== 'logo' ? 'embleem' : s.d, s.r.nr === 2 ? 'achter' : null); else if (ui.deel) kies(''); doel.gloei = 0; } }
    luister(window, 'pointerup', los); luister(window, 'pointercancel', los); $('vakdoek').addEventListener('pointerleave', function(){ if (!sleep){ warm = ''; doel.gloei = 0; pins.forEach(function(p){ p.el.classList.remove('bij'); }); wek(); } });
  }

  /* ---------- begin en eind ---------- */
  var begonnen = false, meting = [], beste3d = '';
  luister(window, 'resize', function(){ if (T && begonnen && !dood){ maatDoek(); richt(true); T.teken(); volgPins(); } });
  /* sluit de leerling het tabblad met onbewaard werk, dan vraagt de browser het na */
  luister(window, 'beforeunload', function(e){ if (anders()){ e.preventDefault(); e.returnValue = ''; } });
  $('bon').addEventListener('close', function(){ if (!dood && !slaatOp) $('bon').innerHTML = ''; });
  /* pakt het apparaat de videokaart af (te weinig geheugen, slaapstand), dan gaat het verder met een plat tenue */
  doek3.addEventListener('webglcontextlost', function(e){ e.preventDefault(); if (!dood && motor !== 'plat'){ wissel('plat'); meld('Je tenue staat nu plat: 3D lukte even niet.'); } });
  function toonDicht(){ TOON.dicht(); stil(false); $('toonknop').focus({ preventScroll: true }); }
  TOON.start({ S: function(){ return S; }, club: clubNu, gast: gast, namen: function(){ return NAMEN; }, bij: function(){ return 'seizoen ' + (O.seizoen || O.club.seizoen || 1) + (S.stadionNaam ? ', ' + S.stadionNaam : ''); }, logo: clubLogo, gezicht: gezicht, portret: function(k){ return portret[k]; }, anders: anders, dicht: toonDicht, klaar: function(){ toonDicht(); if (anders()) DOE.opslaan(); else sluit(); }, accent: function(){ return S.pal[2]; }, zin: function(nieuw){ return anders() ? 'Nog niet opgeslagen. Zo komt het eruit te zien.' : nieuw ? 'Opgeslagen. Je klasgenoten zien dit vanaf nu.' : 'Zo ziet je ploeg eruit.'; } });
  TAFEL.start({ S: function(){ return S; }, onthoud: onthoud, gast: gast, namen: function(){ return NAMEN; }, groepKlaar: function(){ groepS = ''; }, klaar: function(d){ balk(); if (d === null) bouw(null, true); else if (d.length) bouw(d, true); }, prijs: prijs, pr: pr, muntjes: muntjes, kostVan: kostVan, oudPal: oudPal, club: clubNu, titels: titels, prijzen: function(){ return club.prijzen; }, titelZin: function(){ var n = club.prijzen.reduce(function(a, p){ return a + p[2]; }, 0); return n ? 'Je won ' + n + (n === 1 ? ' prijs' : ' prijzen') + '. Elke prijs is een ster boven je embleem.' : 'Win een kampioenschap of een beker, dan komt er een ster boven je embleem.'; }, shirt: shirtje, gezicht: gezicht, logo: clubLogo, oud: function(m){ return oudLogo(m, S); }, mijnHtml: mijnHtml, vies: vies, meld: meld, plek: function(){ kies('logo'); }, naarKit: function(k){ S.kit = k; kies(''); bouw(); } });
  async function begin(){
    scherm(); await U.laadLetters(); if (dood) return;
    /* was dit apparaat de vorige keer te traag voor 3D, dan begint het een week lang meteen in de lichtere stand */
    var ken = ''; if (!O.wil) try { var km = JSON.parse(localStorage.getItem('cb-motor') || 'null'); if (km && Date.now() - km.t >= 0 && Date.now() - km.t < 7 * 864e5) ken = km.m; } catch (e){}
    var start = O.wil || ken; zetMotor(start === 'plat' ? 'plat' : start === 'licht' ? 'licht' : '3d'); await bouwNu(); if (dood) return; richt(true); Object.assign(B, { zoom: doel.zoom, mx: doel.mx, my: doel.my });
    /* meet een paar beelden: snel genoeg blijft 3D, anders lichter, en anders plat */
    if (!T.plat && !DWING){ T.teken(); var ms = T.meet(); meting.push([motor, ms]); if (ms > 14 && motor !== 'licht'){ zetMotor('licht'); await bouwNu(); if (dood) return; T.teken(); ms = T.plat ? 0 : T.meet(); meting.push(['licht', ms]); } if (motor === 'licht' && ms > 40){ zetMotor('plat'); await bouwNu(); if (dood) return; } }
    if (!O.wil && !DWING && motor !== '3d' && motor !== ken) try { localStorage.setItem('cb-motor', JSON.stringify({ t: Date.now(), m: motor })); } catch (e){}
    if (motor !== 'plat') beste3d = motor;
    begonnen = true; maakPins(); kits(); richt(); Object.assign(B, { zoom: doel.zoom * .94, mx: doel.mx, my: doel.my, schuifX: doel.sx, schuifY: doel.sy, hoek: RUSTIG ? doel.hoek : doel.hoek - 2.2 }); wek(); wakker(); if (O.deel === 'club') kies('club');
    if (O.ontwerpen) vraag(O.ontwerpen).then(function(j){ if (!dood && j.ontwerpen){ rekUit(j); scherm(true); } });
    await kleintjes(); if (!dood) wortel.dataset.klaar = 1;
  }
  /* alles teruggeven: twee doeken op de videokaart, de tussenplaatjes en de klokken */
  function ruim(){
    dood = true; loopt = false; [wakker.t, bouw.t, kies.t, meld.t].forEach(clearTimeout); TOON.dicht(); if ($('bon').open) $('bon').close();
    [T, P].forEach(function(t){ if (t) t.weg(true); }); T = P = null; Object.keys(portret).forEach(function(k){ portret[k].width = portret[k].height = 1; }); portret = {}; sleutels = {}; heen = []; weer = []; rek = [];
  }
  return { begin: begin, ruim: ruim, vraagWeg: vraagWeg, anders: anders, thema: function(){ if (begonnen && !dood){ scherm(true); alle(); } }, ververs: function(c){ club.munten = c.munten || 0; club.bezit = c.bezit || []; O.club.munten = club.munten; O.club.bezit = club.bezit; if (!dood) balk(); },
    test: { doe: function(d){ var i = d.indexOf(':'); return DOE[i < 0 ? d : d.slice(0, i)](i < 0 ? '' : d.slice(i + 1)); }, staat: function(){ return S; }, club: function(){ return club; }, stil: function(){ return bezig.then(function(){ return klein; }); }, midden: function(){ var k = kit(), s = T.scherm(T.plek('voor', k.logoX / 120, k.logoY / 130)); return [s.x, s.y]; }, bouwt: function(){ return [S.kit, B.binnen]; }, verschil: U.verschil, voorstellen: voorstellen, ui: ui, motor: function(){ return motor; }, wissel: wissel, vies: vies, prijs: prijs, kosten: kosten, metVerhaal: metVerhaal, clubLogo: clubLogo, pakket: pakket, meting: meting, rek: function(){ return rek; }, V: V } };
}

  /* ==================== openen en sluiten ==================== */
  var MARKUP = "<div class=\"zaal\" id=\"at-zaal\"><p class=\"laden\" id=\"at-laden\">Het Clubatelier gaat open<\/p><div class=\"wand\" aria-hidden=\"true\"><i class=\"schijf\"><\/i><i class=\"bundel een\"><\/i><i class=\"bundel twee\"><\/i><div class=\"tribune\" id=\"at-tribune\"><\/div><\/div><div id=\"at-vakdoek\"><canvas id=\"at-doek\" class=\"doek\" tabindex=\"0\" role=\"application\" aria-label=\"Je tenue in 3D. Draai met de pijltjes links en rechts. Kies een onderdeel met de knoppen op het tenue.\" aria-describedby=\"at-hulp\"><\/canvas><canvas id=\"at-doekplat\" class=\"doek\" tabindex=\"0\" role=\"application\" aria-label=\"Je tenue. Draai om met de pijltjes links en rechts. Kies een onderdeel met de knoppen op het tenue.\" aria-describedby=\"at-hulp\" hidden><\/canvas><svg class=\"lijnen\" aria-hidden=\"true\"><g class=\"pootjes\"><path id=\"at-poot1\"/><path id=\"at-poot2\"/><\/g><path id=\"at-draad\"/><circle id=\"at-draadpunt\" r=\"5\"/><\/svg><\/div><header class=\"balk\"><button type=\"button\" class=\"rond\" data-d=\"terug\" aria-label=\"Terug\"><svg viewBox=\"0 0 24 24\"><path d=\"M15 5l-7 7 7 7\"/><\/svg><\/button><div class=\"titel\"><span>het Clubatelier van<\/span><h1 id=\"at-naam\"><\/h1><\/div><div class=\"acties\"><button type=\"button\" class=\"rond\" data-d=\"terugzet\" id=\"at-ongedaan\" aria-label=\"Ongedaan maken\" title=\"Ongedaan maken (Ctrl+Z)\"><svg viewBox=\"0 0 24 24\"><path d=\"M8 5 4 9l4 4M4.6 9H14a5.500 5.500 0 0 1 0 11h-4\"/><\/svg><\/button><button type=\"button\" class=\"rond\" data-d=\"opnieuw\" id=\"at-opnieuw\" aria-label=\"Opnieuw doen\" title=\"Opnieuw doen (Ctrl+Y)\"><svg viewBox=\"0 0 24 24\"><path d=\"M16 5l4 4-4 4M19.400 9H10a5.500 5.500 0 0 0 0 11h4\"/><\/svg><\/button><span class=\"munten\"><i><\/i><b id=\"at-munten\"><\/b><span class=\"sr\">munten<\/span><\/span><button type=\"button\" class=\"opslaan\" id=\"at-opslaan\" data-d=\"opslaan\"><\/button><\/div><\/header><div class=\"stippen\" id=\"at-stippen\" role=\"group\" aria-label=\"Onderdelen van je tenue\"><\/div><nav class=\"kits\" id=\"at-kits\" aria-label=\"Welk tenue\"><\/nav><div class=\"onder\" id=\"at-onder\"><div class=\"draai\" role=\"group\" aria-label=\"Kant\"><button type=\"button\" data-d=\"kant:voor\" id=\"at-kvoor\">Voor<span class=\"lang\">kant<\/span><\/button><button type=\"button\" data-d=\"kant:achter\" id=\"at-kachter\">Achter<span class=\"lang\">kant<\/span><\/button><\/div><button type=\"button\" class=\"los\" data-d=\"naast\"><svg viewBox=\"0 0 24 24\"><path d=\"M3 7l3-2h4l1 2M3 7v12h7V7M14 7l1-2h4l3 2v12h-8V7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/><\/svg><span>Naast elkaar<\/span><\/button><button type=\"button\" class=\"los\" data-d=\"toon\" id=\"at-toonknop\"><svg viewBox=\"0 0 24 24\"><path d=\"M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 1 0 .01 0z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/><\/svg><span>Ploegfoto<\/span><\/button><button type=\"button\" class=\"los\" data-d=\"meer\" id=\"at-meer\" aria-expanded=\"false\" aria-controls=\"at-meermenu\"><svg viewBox=\"0 0 24 24\"><path d=\"M5 12h.01M12 12h.01M19 12h.01\" stroke=\"currentColor\" stroke-width=\"3.500\" stroke-linecap=\"round\"/><\/svg><span>Meer<\/span><\/button><div class=\"meermenu\" id=\"at-meermenu\" hidden><button type=\"button\" class=\"aanuit\" role=\"switch\" aria-checked=\"false\" id=\"at-rustig\" data-d=\"rustig\"><i><\/i><span>Rustig beeld<small>Een plat tenue zonder 3D. Fijn op een trage laptop.<\/small><\/span><\/button><button type=\"button\" class=\"aanuit\" role=\"switch\" aria-checked=\"false\" id=\"at-stipaan\" data-d=\"stip\"><i><\/i><span>Stippen altijd zien<small>Ze vervagen niet meer na twee tellen.<\/small><\/span><\/button><\/div><\/div><aside class=\"start\" id=\"at-start\" aria-label=\"Complete ontwerpen\"><\/aside><div class=\"focuskader\" id=\"at-focuskader\" aria-hidden=\"true\"><\/div><p class=\"hulp\" id=\"at-hulp\">tik op het tenue om iets te veranderen<\/p><section class=\"paneel\" id=\"at-paneel\" aria-label=\"Aanpassen\" hidden><\/section><section class=\"et\" id=\"et\" aria-label=\"Embleem maken\" hidden><\/section><section class=\"naast\" id=\"at-naast\" role=\"dialog\" aria-label=\"Thuis en uit naast elkaar\" hidden><\/section><section class=\"toon\" id=\"at-toon\" role=\"dialog\" aria-label=\"Presentatie van je club\" hidden><\/section><dialog class=\"bon\" id=\"at-bon\" aria-labelledby=\"at-bonkop\"><\/dialog><p class=\"a-melding\" id=\"at-melding\" role=\"status\" aria-live=\"polite\"><\/p><\/div>";
  var nu = null;
  function voorkeur(){ try { return localStorage.getItem('cb-beeld') || ''; } catch (e){ return ''; } }
  async function open(o){
    if (nu) return true; if (!o || !o.club || !o.opslaan) return false;
    var klok = new AbortController(), w = document.createElement('div'), van = document.activeElement, doc = document.documentElement, rol = doc.style.overflow, stilgezet = [], plek = o.plek || document.querySelector('.cb') || document.body, kamer = null, kijker = null, ik = {};
    function luister(d, t, f, op){ d.addEventListener(t, f, Object.assign({ signal: klok.signal }, op)); }
    var $ = function(i){ return w.querySelector('#' + (i.slice(0, 2) === 'et' ? i : 'at-' + i)); };
    function dicht(dan){
      if (nu !== ik) return; nu = null; if (kamer) kamer.ruim(); klok.abort(); if (kijker) kijker.disconnect(); w.remove(); w.innerHTML = ''; stilgezet.forEach(function(x){ x.inert = false; }); doc.style.overflow = rol; U.leeg(); kamer = kijker = ik.kamer = ik.w = ik.o = null; stilgezet = []; delete ATELIER.test;
      if (o.sluit) o.sluit(); if (dan) dan(); else if (van && van.isConnected && document.activeElement === document.body) van.focus({ preventScroll: true });
    }
    w.className = 'atl'; w.dataset.muis = ''; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Clubatelier'); w.style.cssText = 'position:fixed;inset:0;z-index:1100;background:var(--bg,#F3EEE7)'; w.toggleAttribute('data-donker', donker()); w.tabIndex = -1;
    nu = ik; ik.o = o; ik.w = w; ik.dicht = dicht; plek.appendChild(w); doc.style.overflow = 'hidden'; w.focus({ preventScroll: true });
    /* de rest van de pagina is even niet te bereiken, ook niet met de tabtoets of een schermlezer */
    for (var el = w; el && el !== document.body; el = el.parentElement) [].forEach.call(el.parentElement ? el.parentElement.children : [], function(x){ if (x !== el && !x.inert && !/^(SCRIPT|STYLE|LINK|DIALOG)$/.test(x.tagName)){ x.inert = true; stilgezet.push(x); } });
    try {
      var wil = o.beeld || voorkeur(), goed = await Promise.all([laad('clubbaas-atelier.css', function(){ return !!document.querySelector('link[href*="clubbaas-atelier.css"]'); }), laad('naamfilter.js', function(){ return !!window.NAAMFILTER; }), wil === 'plat' ? true : laad3d()]);
      if (nu !== ik) return false; if (!goed[0]) throw new Error('opmaak niet geladen');
      w.innerHTML = MARKUP; o = Object.assign({}, o, { club: Object.assign({}, o.club), wil: wil, klaar: dicht }); if (o.munten != null) o.club.munten = o.munten; if (o.bezit) o.club.bezit = o.bezit;
      /* de ring om wat gekozen is alleen voor wie met toetsen werkt */
      luister(document, 'keydown', function(e){ if (/^(Tab|Arrow|Enter| )/.test(e.key) && !/INPUT/.test(e.target.tagName)) delete w.dataset.muis; }, { capture: true }); luister(document, 'pointerdown', function(){ w.dataset.muis = ''; }, { capture: true });
      kamer = ik.kamer = maakKamer(o, w, $, luister, maakTafel($), maakToon($, luister));
      var thema = function(){ var d = donker(); if (w.hasAttribute('data-donker') !== d){ w.toggleAttribute('data-donker', d); kamer.thema(); } }; kijker = new MutationObserver(thema); kijker.observe(doc, { attributes: true, attributeFilter: ['data-theme'] }); luister(matchMedia('(prefers-color-scheme: light)'), 'change', thema);
      if (o.test) ATELIER.test = kamer.test;
      await kamer.begin(); if (nu === ik){ var l = $('laden'); if (l) l.remove(); } return nu === ik;
    } catch (e){ console.error(e); if (nu === ik) { var s = o.sluit; o.sluit = null; dicht(); o.sluit = s; } return false; }
  }
  window.ATELIER = { open: open, isOpen: function(){ return !!nu; }, vuil: function(){ return !!(nu && nu.kamer && nu.kamer.anders()); }, /* laadt het atelier nog, dan is er niets te bewaren: meteen dicht. Alleen dan() roepen gaf een rondje zonder eind, want isOpen() bleef waar */ magWeg: function(dan){ if (!nu) return dan && dan(); if (!nu.kamer) return nu.dicht(dan); nu.kamer.vraagWeg(dan); }, ververs: function(c){ if (nu && nu.kamer) nu.kamer.ververs(c); } };
})();
