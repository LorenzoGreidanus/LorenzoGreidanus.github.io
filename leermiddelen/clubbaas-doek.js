/* CBW_DOEK: het spandoek en de sjaal van een club (update 2.3): tekenen en ophangen. Klein bestand, laadt overal waar het doek te zien is: het
   Clubatelier, je terrein, de presentatie, de elftalfoto, de intro van een wedstrijd en het blok in Beheer.
     CBW_DOEK.keur(x, club)   een net ontwerp uit wat de server stuurt (club.doek, of thuisDoek bij een wedstrijd). weg: 1 bij een deel: de docent haalde het weg
     CBW_DOEK.tekstFout(t, clubnaam)    '' of een vriendelijke uitleg; de server keurt altijd zelf (server/clubbaas-doek.js)
     CBW_DOEK.tekenDoek(club, x, breed) en tekenSjaal(club, x, breed)   een canvas (Promise), ook zonder 3D
     CBW_DOEK.metDoek(club, f, x)      bouw een stadion binnen f: dan staan er geen letters in de stoelen en zit er niemand onder het doek
     CBW_DOEK.hang(T, club, x, o)   hangt doek en sjaals in een toneel; geeft { zet(x), weg() }. o.ver: zonder de grote supporters; o.dim: 0 tot 1, rustiger als er iets voor staat
     CBW_DOEK.vlakken(M, x)   voor de intro, die zijn eigen tekenaar heeft: { doek: { p, uv }, sjaal: { p, uv } }, driehoeken in meters; M is info().M
   Nodig: clubbaas-data, -tenue en -embleem. Alleen metDoek vraagt clubbaas-3d.js, en alleen hang het toneel. */
window.CBW_DOEK = (function(){
  'use strict';
  var C = window.CLUBBAAS, K = { koraal: '#F26749', inkt: '#14224C', room: '#FBF6F1', zacht: '#FCDED6', wand: '#222E6B', gevel: '#8FA3E2' }, PI = Math.PI, MAX = 24;
  function lerp(a, b, f){ return a + (b - a) * f; }
  function klem(x, a, b){ return x < a ? a : x > b ? b : x; }
  function zacht(f){ f = klem(f, 0, 1); return f * f * (3 - 2 * f); }
  function hex(h){ var n = parseInt(String(h).slice(1), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function reeks(z){ return function(){ z = (z * 9301 + 49297) % 233280; return z / 233280; }; }
  function doekje(b, h){ var c = document.createElement('canvas'); c.width = b; c.height = h; return c; }

  /* ---------- wat er bewaard wordt ---------- */
  var DP = [['effen', 'Effen'], ['banen', 'Banen'], ['helft', 'Helften'], ['schuin', 'Schuin'], ['stralen', 'Stralen'], ['blokken', 'Blokken'], ['golven', 'Golven'], ['rand', 'Rand']];
  var SP = [['blokken', 'Blokken'], ['effen', 'Effen'], ['banen', 'Lange banen'], ['strepen', 'Strepen'], ['helft', 'Helften'], ['ruiten', 'Ruiten']];
  var DE = [['links', 'Links'], ['twee', 'Twee kanten'], ['geen', 'Geen']], LT = [['strak', 'Strak'], ['schuin', 'Schuin'], ['verf', 'Geverfd']], ST = [['naam', 'Clubnaam'], ['doek', 'Van je doek'], ['geen', 'Geen']], SE = [['ja', 'Wel'], ['nee', 'Niet']];
  function uit(l, w){ return l.some(function(q){ return q[0] === w; }) ? w : l[0][0]; }
  function kleur(k, d){ return /^#[0-9a-f]{6}$/i.test(k || '') ? k.toUpperCase() : d; }
  /* een ontwerp dat altijd klopt: { doek: { tekst, k1, k2, kl, patroon, letter, emb }, sjaal: { k1, k2, kl, patroon, tekst, emb } }. De server stuurt altijd alles
     mee; de standaard hier is dezelfde als in server/clubbaas-doek.js */
  function keur(x, club){
    x = x || {}; var d = x.doek || {}, s = x.sjaal || {}, a = kleur(club && club.k1, K.koraal), b = kleur(club && club.k2, K.room), n0 = (club && club.naam) || '', t = schoon(d.tekst == null ? (n0.length > MAX - 4 ? n0 : 'Hup ' + n0) : d.tekst).trim();
    var u = { doek: { tekst: tekstFout(t, n0) ? '' : t, k1: kleur(d.k1, a), k2: kleur(d.k2, b), kl: kleur(d.kl, beste(kleur(d.k1, a))), patroon: uit(DP, d.patroon || 'stralen'), letter: uit(LT, d.letter), emb: uit(DE, d.emb) },
      sjaal: { k1: kleur(s.k1, a), k2: kleur(s.k2, b), kl: kleur(s.kl, beste(kleur(s.k1, a))), patroon: uit(SP, s.patroon), tekst: uit(ST, s.tekst), emb: uit(SE, s.emb) } };
    if (d.weg) u.doek.weg = 1; if (s.weg) u.sjaal.weg = 1; return u;
  }
  function schoon(t){ return window.EMBLEEM ? EMBLEEM.schoon(String(t || ''), MAX) : String(t || '').replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ &.\-]/g, '').slice(0, MAX); }
  /* dezelfde keuring als de server (server/naamfilter.js), en geen telefoonnummers op de tribune */
  function tekstFout(t, naam){
    t = String(t || ''); var F = window.NAAMFILTER; if (!t.trim()) return '';
    if (F && F.doekVies && F.doekVies(t, C.clubVies, naam)) return 'Deze tekst kan niet op de tribune. Iedereen in de klas ziet je doek, dus houd het leuk voor allemaal.';
    if ((t.match(/\d/g) || []).length > 5) return 'Zet geen telefoonnummer of code op je doek. Een jaartal of rugnummer mag wel.';
    return '';
  }

  /* ---------- kleuren ---------- */
  function hel(k){ return C.helderheid(k); }
  function lum(k){ return hex(k).reduce(function(s, c, i){ c = c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); return s + c * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contrast(a, b){ a = lum(a); b = lum(b); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  function beste(k){ return contrast(k, K.inkt) > contrast(k, K.room) ? K.inkt : K.room; }
  function maalK(k, f){ return 'rgb(' + hex(k).map(function(c){ return Math.round(klem(c * f, 0, 1) * 255); }).join(',') + ')'; }

  /* ---------- het logo als plaatje, een keer per club ---------- */
  var logos = {};
  function plaatje(svg, m){ return new Promise(function(goed){ var i = new Image(), b = /xmlns=/.test(svg) ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); i.onload = function(){ var c = doekje(m, m), f = m / Math.max(i.width, i.height); c.getContext('2d').drawImage(i, (m - i.width * f) / 2, (m - i.height * f) / 2, i.width * f, i.height * f); goed(c); }; i.onerror = function(){ goed(null); }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b); }); }
  function logo(club){ var svg = C.clubLogo(club, 320); if (logos.svg === svg) return logos.p; logos.svg = svg; return (logos.p = plaatje(svg, 384)); }
  function fonts(){ var f = document.fonts; return f && f.load ? Promise.race([Promise.all([f.load('700 60px Poppins'), f.load('600 60px Poppins'), f.load('600 60px Caveat')]), new Promise(function(k){ setTimeout(k, 1500); })]).catch(function(){}) : Promise.resolve(); }

  /* ---------- tekst die altijd past ---------- */
  var FONT = { strak: '700 100px Poppins, system-ui, sans-serif', schuin: '700 100px Poppins, system-ui, sans-serif', verf: '600 100px Caveat, cursive' };
  /* een of twee regels, de verdeling met de grootste letters */
  function verdeel(g, t, st, b, h, een){
    g.font = FONT[st]; var w = t.split(' '), i, best = null, hoog = (st === 'verf' ? 0.78 : 0.87) + (/[À-Þ]/.test(t) ? 0.14 : 0);
    function probeer(l){ var br = Math.max.apply(0, l.map(function(r){ return g.measureText(r).width; })), m = Math.min(b / br, h / (l.length * hoog + (st === 'verf' ? 0.18 : 0)) / 100) * 100; if (!best || m > best.m * (l.length > best.l.length ? 1.12 : 1.001) || l.length > 1 && best.l.length > 1 && m > best.m * 0.97 && br < best.br) best = { l: l, m: m, br: br }; }
    probeer([t]); if (!een) for (i = 1; i < w.length; i++) if (w.length < 3 || !/^(fc|sc|sv|vv|rksv|de|het|een)$/i.test(w[i - 1])) probeer([w.slice(0, i).join(' '), w.slice(i).join(' ')]);
    best.rh = best.m * hoog; return best;
  }
  /* lijken letters en ondergrond op elkaar, dan komt er een dikke rand in een kleur die wel opvalt */
  function lijkt(kl, l){ return l.some(function(k){ return contrast(kl, k) < 1.9; }); }
  function zet(g, t, st, x, y, b, h, kl, achter, een){
    if (!t) return; t = st === 'verf' ? t : t.toLocaleUpperCase('nl'); var q = verdeel(g, t, st, b, h, een), om = beste(kl), n = q.l.length, dik = (st === 'verf' ? 0.13 : 0.15) * (lijkt(kl, achter) ? 1.75 : 1);
    /* een rand om de letters: zo blijven ze op elke kleur en elk patroon leesbaar */
    g.save(); g.translate(x, y); if (st === 'schuin') g.transform(1, 0, -0.16, 1, 0, 0); if (st === 'verf') g.rotate(-0.012);
    g.font = FONT[st].replace('100px', q.m.toFixed(1) + 'px'); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    [0, 1].forEach(function(laag){ q.l.forEach(function(r, i){ var yy = (i - (n - 1) / 2) * q.rh + q.m * (st === 'verf' ? 0.24 : 0.352); if (!laag){ g.strokeStyle = om; g.lineWidth = q.m * dik; return g.strokeText(r, 0, yy); } g.fillStyle = kl; g.fillText(r, 0, yy); if (st === 'verf'){ g.strokeStyle = kl; g.lineWidth = q.m * 0.028; g.strokeText(r, 0, yy); } }); });
    g.restore();
  }

  /* is de tekst lang, dan gaat eerst het tweede embleem weg en daarna het eerste: de letters gaan voor. n: emblemen (0, 1 links, 2), ruimte(n) geeft de breedte */
  function minder(g, t, st, n, ruimte, h, een, goed){ var b = n, m = 0, i, q; t = st === 'verf' ? t : t.toLocaleUpperCase('nl'); for (i = n; i >= 0; i--){ q = verdeel(g, t, st, ruimte(i), h, een).m; if (q >= goed) return i; if (q > m * 1.05){ m = q; b = i; } } return b; }

  /* ---------- het doek: 4 bij 1 ---------- */
  function patroonDoek(g, b, h, p, k1, k2){
    var i, j; g.fillStyle = k1; g.fillRect(0, 0, b, h); g.fillStyle = k2;
    if (p === 'banen'){ g.fillRect(0, 0, b, h * 0.17); g.fillRect(0, h * 0.83, b, h * 0.17); }
    if (p === 'helft') g.fillRect(b / 2, 0, b / 2, h);
    if (p === 'schuin') for (i = -1; i < 9; i += 2){ g.beginPath(); g.moveTo(i * b / 8 + h * 0.5, 0); g.lineTo((i + 1) * b / 8 + h * 0.5, 0); g.lineTo((i + 1) * b / 8 - h * 0.1, h); g.lineTo(i * b / 8 - h * 0.1, h); g.fill(); }
    if (p === 'stralen') for (i = 0; i < 9; i++){ var a = -PI + (i * 2 + 0.5) * PI / 18, c = a + PI / 18; g.beginPath(); g.moveTo(b / 2, h * 1.12); g.lineTo(b / 2 + Math.cos(a) * b, h * 1.12 + Math.sin(a) * b); g.lineTo(b / 2 + Math.cos(c) * b, h * 1.12 + Math.sin(c) * b); g.fill(); }
    if (p === 'blokken') for (i = 0; i < 24; i++) for (j = 0; j < 6; j++) if ((i + j) % 2 && (j === 0 || j === 5 || i < 2 || i > 21)) g.fillRect(i * b / 24, j * h / 6, b / 24 + 0.5, h / 6 + 0.5);
    if (p === 'golven'){ [[0.12, 1], [0.88, 0]].forEach(function(q){ g.beginPath(); g.moveTo(0, q[1] ? 0 : h); for (i = 0; i <= 96; i++) g.lineTo(i / 96 * b, h * (q[0] + 0.065 * Math.sin(i / 96 * PI * 10 + (q[1] ? 0 : PI)))); g.lineTo(b, q[1] ? 0 : h); g.fill(); }); }
    if (p === 'rand'){ g.fillRect(0, 0, b, h); g.fillStyle = k1; g.fillRect(h * 0.09, h * 0.09, b - h * 0.18, h * 0.82); g.strokeStyle = k2; g.lineWidth = h * 0.018; g.strokeRect(h * 0.14, h * 0.14, b - h * 0.28, h * 0.72); }
  }
  function verfDoek(c, d, lg){
    var g = c.getContext('2d'), b = c.width, h = c.height, i, x, r = reeks(91), v = lg && d.emb !== 'geen', e = h * 0.7, m = h * 0.13;
    g.save(); patroonDoek(g, b, h, d.patroon, d.k1, d.k2);
    if (v && !d.tekst) g.drawImage(lg, b / 2 - h * 0.41, h * 0.09, h * 0.82, h * 0.82);
    else { var kn = d.patroon === 'blokken' ? 0.4 : 0.17, n = v ? d.emb === 'twee' ? 2 : 1 : 0, kl0 = function(q){ return q ? m + e + h * 0.1 : h * kn; }, l, re; if (d.patroon === 'blokken') m = h * 0.36; n = minder(g, d.tekst, d.letter, n, function(q){ return b - kl0(q > 0) - kl0(q > 1); }, h * 0.68, false, h * 0.22); l = kl0(n > 0); re = kl0(n > 1); if (n) g.drawImage(lg, m, (h - e) / 2, e, e); if (n > 1) g.drawImage(lg, b - m - e, (h - e) / 2, e, e); zet(g, d.tekst, d.letter, (l + b - re) / 2, h / 2, b - l - re, h * 0.68, d.kl, d.patroon === 'effen' ? [d.k1] : [d.k1, d.k2]); }
    /* stof: zachte vouwen van boven naar beneden, een zoom met stiksel, en ringen in de bovenkant */
    for (i = 0, x = 0; x < b; i++){ var w = h * (0.16 + r() * 0.34), f = g.createLinearGradient(x, 0, x + w, 0), s = 0.05 + r() * 0.07; f.addColorStop(0, 'rgba(11,16,54,0)'); f.addColorStop(0.55, 'rgba(11,16,54,' + s.toFixed(3) + ')'); f.addColorStop(0.75, 'rgba(255,255,255,' + (s * 0.8).toFixed(3) + ')'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(x, 0, w, h); x += w * 0.92; }
    g.strokeStyle = 'rgba(11,16,54,.22)'; g.lineWidth = h * 0.01; g.strokeRect(h * 0.035, h * 0.035, b - h * 0.07, h * 0.93); g.setLineDash([h * 0.022, h * 0.016]); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = h * 0.006; g.strokeRect(h * 0.026, h * 0.026, b - h * 0.052, h * 0.948); g.setLineDash([]);
    g.restore(); return c;
  }

  /* ---------- de sjaal: 5,5 bij 1, met franje aan de korte kanten ---------- */
  var SB = 5.5, FR = 0.055;
  var breiC = null;
  function brei(b, h){
    if (breiC) return breiC; breiC = doekje(b, Math.ceil(h)); var g = breiC.getContext('2d'), y, i; g.lineWidth = 1.5;
    [[3, 'rgba(11,16,54,.17)'], [5, 'rgba(255,255,255,.12)']].forEach(function(q){ g.strokeStyle = q[1]; g.beginPath(); for (y = q[0]; y < h; y += 7.2) for (i = 0; i < b; i += 8){ g.moveTo(i, y); g.lineTo(i + 4, y + 3.4); g.lineTo(i + 8, y); } g.stroke(); }); return breiC;
  }
  function verfSjaal(c, s, tekst, lg, deel){
    var g = c.getContext('2d'), b = 1024, h = b / SB, i, j, u = b * FR; g.save(); g.setTransform(c.width / b, 0, 0, c.height / h, 0, 0); g.clearRect(0, 0, b, h);
    var A = s.k1, B = s.k2, v = lg && s.emb === 'ja', y; g.fillStyle = A; g.fillRect(u, 0, b - 2 * u, h); g.fillStyle = B;
    if (s.patroon === 'blokken') [0, 2.2, 4.4].forEach(function(q){ g.fillRect(u + q * 17, 0, 19, h); g.fillRect(b - u - q * 17 - 19, 0, 19, h); });
    if (s.patroon === 'banen'){ g.fillRect(u, 0, b - 2 * u, h * 0.16); g.fillRect(u, h * 0.84, b - 2 * u, h * 0.16); }
    if (s.patroon === 'strepen') for (i = 0; i < 24; i += 2) g.fillRect(u + i * (b - 2 * u) / 23, 0, (b - 2 * u) / 23, h);
    if (s.patroon === 'helft') g.fillRect(b / 2, 0, b / 2 - u, h);
    if (s.patroon === 'ruiten') for (i = 0; i < 24; i++) if (i < 3 || i > 20 || deel === true) for (j = 0; j < 4; j++) if (true){ var cx = u + (i + 0.5) * (b - 2 * u) / 24, cy = (j + 0.5) * h / 4, R = h / 8.6; g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx + R, cy); g.lineTo(cx, cy + R); g.lineTo(cx - R, cy); g.fill(); }
    if (!deel || deel === 'staal'){
      var kant = s.patroon === 'blokken' ? u + 100 : s.patroon === 'ruiten' ? u + 122 : u + 14, e = h * 0.76, hh = h * (s.patroon === 'banen' ? 0.56 : 0.66), br = function(q){ return b - 2 * (kant + 8) - (q ? 2 * (e + 4) : 0); }; if (v && tekst) v = minder(g, tekst, 'strak', 1, br, hh, true, h * 0.24);
      if (v){ g.drawImage(lg, kant, (h - e) / 2, e, e); g.drawImage(lg, b - kant - e, (h - e) / 2, e, e); }
      if (tekst) zet(g, tekst, 'strak', b / 2, h / 2, br(v), hh, s.kl, [A], true); else if (v) g.drawImage(lg, b / 2 - e / 2, (h - e) / 2, e, e);
    }
    /* breiwerk: rijen kleine v'tjes, en iets donkerder langs de lange randen */
    if (deel !== 'staal') g.drawImage(brei(b, h), u, 0, b - 2 * u, h, u, 0, b - 2 * u, h);
    [0, 1].forEach(function(e){ var q = g.createLinearGradient(0, e ? h : 0, 0, e ? h - 14 : 14); q.addColorStop(0, 'rgba(11,16,54,.28)'); q.addColorStop(1, 'rgba(11,16,54,0)'); g.fillStyle = q; g.fillRect(u, e ? h - 14 : 0, b - 2 * u, 14); });
    /* franje: losse kwastjes, om en om in de twee kleuren, met een knoop aan de rand */
    var n = 11, st = h / n; [0, 1].forEach(function(e){ for (i = 0; i < n; i++){ var X = e ? b - u : u, r = e ? 1 : -1, k = i % 2 ? B : A, yy = i * st + st * 0.12, d = st * 0.76, L = u * (0.86 + 0.12 * Math.sin(i * 2.4)); g.fillStyle = maalK(k, 0.94); g.beginPath(); g.moveTo(X - r, yy + d * 0.12); g.quadraticCurveTo(X + r * u * 0.4, yy - d * 0.02, X + r * L, yy); g.lineTo(X + r * L, yy + d); g.quadraticCurveTo(X + r * u * 0.4, yy + d * 1.02, X - r, yy + d * 0.88); g.fill(); g.strokeStyle = 'rgba(11,16,54,.25)'; g.lineWidth = 1.2; g.beginPath(); [0.35, 0.65].forEach(function(f){ g.moveTo(X + r * u * 0.3, yy + d * f); g.lineTo(X + r * L * 0.98, yy + d * f); }); g.stroke(); g.fillStyle = maalK(k, 0.78); g.fillRect(e ? X : X - 7, yy + d * 0.08, 7, d * 0.84); } });
    g.restore(); return c;
  }
  function sjaalTekst(club, x){ return x.sjaal.tekst === 'naam' ? club.naam : x.sjaal.tekst === 'doek' && !x.doek.weg ? x.doek.tekst : ''; }
  function tekenDoek(club, x, breed){ x = keur(x, club); return Promise.all([logo(club), fonts()]).then(function(r){ return verfDoek(doekje(breed || 1024, (breed || 1024) / 4), x.doek, r[0]); }); }
  function tekenSjaal(club, x, breed){ x = keur(x, club); breed = breed || 1024; return Promise.all([logo(club), fonts()]).then(function(r){ return verfSjaal(doekje(breed, Math.round(breed / SB)), x.sjaal, sjaalTekst(club, x), r[0]); }); }

  /* ---------- waar alles hangt ---------- */
  /* het doek ligt over de tribune aan de overkant, vlak boven de hoofden: tot niveau 4 op de onderste ring, daarna op de tweede ring, want
     daar zitten geen ingangen in de weg. Het groeit mee met het stadion */
  function plek(M){
    if (M.niv >= 5){ /* over de rand van de tweede ring: het grootste deel over de eerste rijen, de onderkant hangt voor de rand. Zo snijdt het dak er niets af */
      var H1 = [8.6, 9.2, 9.8][M.niv - 5], K0 = [M.d2 - 0.3, M.y2 + 1.75], neer = 2.5, hel = Math.atan2(1.02, 1.1), op = H1 - neer, T0 = [K0[0] + Math.cos(hel) * op, K0[1] + Math.sin(hel) * op], B0 = [K0[0] - 0.12, K0[1] - neer];
      return { ob: 1, B: H1 * 4, H: H1, o: B0, b: T0, m: [0, (B0[1] + T0[1]) / 2, -34 - (B0[0] + T0[0]) / 2], weg: K0[1] - 1, langs: function(f){ /* f: 0 boven, 1 onder, in meters langs het doek; de knik is rond */ var s = f * H1 - op, r = 0.7, g; if (s <= -r) return [K0[0] - Math.cos(hel) * s, K0[1] - Math.sin(hel) * s]; if (s >= r) return [K0[0] - 0.12 * s / neer, K0[1] - s]; g = (s + r) / (2 * r); var a = [K0[0] + Math.cos(hel) * r, K0[1] + Math.sin(hel) * r], b = [K0[0] - 0.05, K0[1] - r], q = 1 - g; return [q * q * a[0] + 2 * q * g * K0[0] + g * g * b[0], q * q * a[1] + 2 * q * g * K0[1] + g * g * b[1]]; } };
    }
    var ring = 0, l = M.rijen.filter(function(r){ return r.ring === ring; }), a = l[1], z = l[l.length - 1], p = [a.d + a.b * 0.35, a.y + 1.1], q = [z.d + z.b * 0.4, z.y + (M.dak ? 2.3 : 1.6)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), H = Math.min(L, [0, 6, 6.4, 6.8, 7][M.niv]), f = 0.5 * (L - H) / L;
    var o = [lerp(p[0], q[0], f), lerp(p[1], q[1], f)], b = [lerp(p[0], q[0], 1 - f), lerp(p[1], q[1], 1 - f)];
    return { ob: 0, B: H * 4, H: H, o: o, b: b, m: [0, (o[1] + b[1]) / 2, -34 - (o[0] + b[0]) / 2], weg: o[1] - 0.45, langs: function(f){ return [lerp(b[0], o[0], f), lerp(b[1], o[1], f)]; } };
  }
  /* CB3D zet de clubnaam in de stoelen en laat het publiek daar weg. Met een doek ervoor is dat rommelig: de stoelen blijven leeg van letters,
     het publiek zit er weer, en onder het doek en op de plek van de grote supporters zit niemand. */
  function metDoek(club, f, x){
    if (x && x.doek && x.doek.weg || !window.CB3D || !CB3D.deel) return f(); var D = CB3D.deel, oud = D.bouw; D.bouw = function(q){ var naam = String(q.club || '').toUpperCase().slice(0, 28); q.club = ' '; var G = oud(q), laatst = G.stappen.pop(); G.stappen.push(function(){
      laatst(); var U = G.uit, M = U.M, p = plek(M), i, n = 0, g = U.tekstPlaat.getContext('2d'), y1 = p.weg, y2 = p.b[1], d0 = -34 - M.rijen[1].d - 0.62, licht = hel((x && x.sjaal || club).k1) < 0.8, r = reeks(417), zit = [], wie;
      for (i = 0; i < U.pfa.length; i++){ var x = Math.abs(U.ppos[i * 3]), y = U.ppos[i * 3 + 1], z = U.ppos[i * 3 + 2]; if (z < -34 && (x < p.B / 2 - 0.2 && y > y1 && y < y2 || x > 16.3 && x < 28 && Math.abs(z - d0) < 0.5)) continue; U.ppos[n * 3] = U.ppos[i * 3]; U.ppos[n * 3 + 1] = y; U.ppos[n * 3 + 2] = z; for (var j = 0; j < 4; j++) U.pkl[n * 4 + j] = U.pkl[i * 4 + j]; U.pfa[n++] = U.pfa[i]; }
      U.ppos.length = n * 3; U.pkl.length = n * 4; U.pfa.length = n;
      /* wie een sjaal omhoog houdt: een echte supporter, verspreid over de tribune. Achter hem zitten lichte (of juist donkere) gezichtjes, zodat de sjaal opvalt */
      for (wie = 0; wie < 900 && zit.length < 34; wie++){ i = Math.floor(r() * n); var a = [U.ppos[i * 3], U.ppos[i * 3 + 1], U.ppos[i * 3 + 2]], ax = Math.abs(a[0]); if (a[2] > -36.4 || ax > 50 || a[2] > -46 && ax > 11 && ax < 32 || ax < p.B / 2 + 1.6 && a[1] > y1 - 2 && a[1] < y2 + 0.4 || zit.some(function(e){ return Math.abs(e[0] - a[0]) < 3 && Math.abs(e[2] - a[2]) < 3.4; })) continue; zit.push(a); }
      function achter(x0, x1, z0, z1){ for (var q = 0; q < n; q++) if (U.ppos[q * 3] > x0 && U.ppos[q * 3] < x1 && U.ppos[q * 3 + 2] > z0 && U.ppos[q * 3 + 2] < z1) hex(licht ? (q % 4 ? K.room : K.zacht) : (q % 3 ? K.wand : K.gevel)).forEach(function(k, e){ U.pkl[q * 4 + e] = k * 245; }); }
      zit.forEach(function(e){ achter(e[0] - 1.35, e[0] + 1.35, e[2] - 1.7, e[2] - 0.4); }); achter(16.2, 28.4, d0 - 4.4, d0 - 0.5); achter(-28.4, -16.2, d0 - 4.4, d0 - 0.5); M.sjaals = zit;
      [[256, club.k1, naam], [512, club.k2, 'HUP ' + naam]].forEach(function(b){ var m = 92; g.fillStyle = b[1]; g.fillRect(170, b[0], 684, 128); do { g.font = '700 ' + m + 'px Poppins, system-ui, sans-serif'; m -= 3; } while (g.measureText(b[2]).width > 680 && m > 20); g.fillStyle = beste(b[1]); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b[2], 512, b[0] + 70); });
    }); return G; }; try { return f(); } finally { D.bouw = oud; }
  }
  /* de vorm: u van links naar rechts, v van boven naar beneden. extra: iets groter (de schaduw), op: zoveel hoger */
  function punt(p, extra, op){ return function(u, v){ var a = (u - 0.5) * (p.B + extra), f = (v - 0.5) * (p.H + extra) / p.H + 0.5, e = p.langs(f), d = e[0], y = e[1] + op; if (!extra) y += 0.1 * Math.sin(u * 23 + v * 2) * (0.35 + 0.65 * v) + 0.05 * Math.sin(v * 7 + u * 9) + 0.12 * Math.cos(u * 2 * PI * 3) * Math.pow(1 - v, 4); return [a, y, -34 - d]; }; }
  function klein1(u, v){ var e = Math.abs(2 * u - 1); return [(u - 0.5) * 1.9, (0.5 - v) * 0.4 - 0.32 * Math.pow(e, 2), 0.1 * Math.cos(e * PI / 2)]; }
  function vlakken(M, x){
    function net(uit, nx, ny, f){ var i, j; for (i = 0; i < nx; i++) for (j = 0; j < ny; j++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function(q){ var u = (i + q[0]) / nx, v = (j + q[1]) / ny, w = f(u, v); uit.p.push(w[0], w[1], w[2]); uit.uv.push(u, v); }); return uit; }
    var r = {}; if (!x.doek.weg) r.doek = net({ p: [], uv: [] }, 48, 8, punt(plek(M), 0, 0));
    if (!x.sjaal.weg && (M.sjaals || []).length){ r.sjaal = { p: [], uv: [] }; M.sjaals.forEach(function(q){ net(r.sjaal, 6, 1, function(u, v){ var w = klein1(u, v); return [q[0] + w[0] * 1.25, q[1] + 0.6 + w[1] * 1.25, q[2] + 0.12 + w[2]]; }); }); }
    return r;
  }
  var FANS = ['Fenna Kruidnagel', 'Teun Wolkenveld', 'Yara Steenbreek', 'Bas Kiezelhof', 'Lina Zandloper', 'Omar Sterrenberg', 'Saar Bosuil', 'Finn Hazelaar', 'Mila Vlinderhof', 'Jurre Kabelbaan'];
  function hang(T, club, x, op){
    x = keur(x, club); var M = T.info().M, p = plek(M), r = reeks(417), i, lijst = [], klein = [], beurt = 0, dood = false, soft = T.software, zd = !!x.doek.weg, zs = !!x.sjaal.weg, sch, D;
    /* een sjaal om de hals: aan de voorkant onder de mond langs. De uiteinden worden smal en verdwijnen om de rand achter het hoofd */
    function kraag(u, v){ var w = 2 * u - 1, a = PI * (1.5 + w * 0.42), e = zacht((Math.abs(w) - 0.55) / 0.45), f = lerp(1.65, -2, e) + (0.5 - v) * 1.7 * (1 - 0.85 * e), ra = R * (0.91 + 0.19 * Math.cos(f)); return [Math.cos(a) * ra, Math.sin(a) * ra, R * 0.28 * Math.sin(f)]; }
    /* een zachte schaduw op het publiek eronder */
    if (!zd) (function(){ var dk = doekje(256, 64), g = dk.getContext('2d'); g.fillStyle = 'rgba(12,18,60,.4)'; g.fillRect(4, 2, 248, 60); g.fillStyle = 'rgba(12,18,60,.6)'; g.fillRect(8, 5, 240, 55);
    sch = T.beeld({ nx: 4, ny: 1, vorm: punt(p, p.ob ? 0.5 : 0.9, p.ob ? -0.4 : -0.75), zicht: !p.ob, plaat: dk, al: 0.5 }), D = T.beeld({ nx: soft ? 36 : 72, ny: soft ? 6 : 12, vorm: punt(p, 0, 0), golf: [0.09, 15, 1.7] }); lijst.push(sch, D); })();
    /* grote supporters aan weerszijden van de spelerstunnel, op de tweede rij: om en om een sjaal in de lucht en een sjaal om de hals */
    var rij = M.rijen[1], sj = null, nek = [], y0 = rij.y, z0 = -34 - rij.d - 0.24, R = 0.8, kit = C.tenues(club).thuis;
    [-1, 1].forEach(function(kant){ for (i = 0; i < (zs || op && op.ver ? 0 : 5); i++) (function(i){
      var fx = kant * (17.4 + i * 2.35), hoog = i % 2 === 0, naam = FANS[(kant > 0 ? 5 : 0) + i], q = T.schijf({ svg: window.TONEEL.gezicht(naam, kit, true), x: fx, y: y0 + (hoog ? 0 : 0.14), z: z0, maat: R, ring: hoog ? x.sjaal.k1 : x.sjaal.k2, kijk: 0 }); q.fan = i; q.hoogSj = hoog; lijst.push(q);
      if (hoog){ var h = T.beeld({ nx: 28, ny: 3, golf: [0.03, 7, 2.4], pos: [fx, y0 + 2 * R + 0.2, z0 + 0.12], rol: [0.03, 0, -0.03, 0, 0.02][i], vorm: function(u, v){ var e = Math.abs(2 * u - 1), b = 3.5; return [(u - 0.5) * b, (0.5 - v) * 0.66 - 0.52 * Math.pow(e, 2.2), 0.16 * Math.cos(e * PI / 2)]; } }); if (!sj) sj = h; h.fan = q; h.y0 = h.pos[1]; lijst.push(h); klein.push(h); }
      else {
        var kr = T.beeld({ nx: 40, ny: 2, pos: [fx, y0 + R + 0.14, z0], vorm: kraag }), s2 = T.beeld({ nx: 3, ny: 6, pos: [fx - 0.12, y0 + 0.34, z0 + 0.27], rol: 0.16, golf: [0.03, 3, 2.2], vorm: function(u, v){ return [(u - 0.5) * 0.42, 0.1 - v * 0.86, 0.05 * Math.cos((u - 0.5) * PI)]; } }), st = T.beeld({ nx: 3, ny: 8, pos: [fx - 0.36, y0 + 0.36, z0 + 0.32], rol: -0.1, golf: [0.04, 3, 2.2], vorm: function(u, v){ return [(u - 0.5) * 0.44, 0.1 - v * 1.12, 0.05 * Math.sin(v * PI) + 0.05 * Math.cos((u - 0.5) * PI)]; } });
        kr.fan = st.fan = q; kr.y0 = kr.pos[1]; st.y0 = st.pos[1]; s2.fan = q; s2.y0 = s2.pos[1]; nek.push([kr, st, s2]); lijst.push(kr, st, s2);
      }
    })(i); });
    /* kleine sjaals verspreid door het publiek */
    (zs ? [] : M.sjaals || []).slice(0, soft || op && op.ver ? 14 : 34).forEach(function(q){ var k = T.beeld({ nx: 8, ny: 1, golf: [0.02, 6, 3], pos: [q[0], q[1] + 0.5, q[2] + 0.12], rol: (r() - 0.5) * 0.12, vorm: klein1 }); if (!sj) sj = k; klein.push(k); lijst.push(k); });
    var was = ['', ''], cd = doekje(soft ? 1024 : 2048, soft ? 256 : 512), cs = doekje(1024, 256), cn = doekje(1024, 128), ck = doekje(128, 256);
    function verf(){ var b = ++beurt; return Promise.all([logo(club), fonts()]).then(function(q){
      if (dood || b !== beurt || !T.leeft()) return; var nw = [JSON.stringify(x.doek), JSON.stringify(x.sjaal) + sjaalTekst(club, x)], o1 = nw[0] !== was[0], o2 = nw[1] !== was[1]; was = nw; if (o1 && D) { verfDoek(cd, x.doek, q[0]); if (op && op.dim){ var gd = cd.getContext('2d'); gd.fillStyle = 'rgba(20,34,76,' + op.dim + ')'; gd.fillRect(0, 0, cd.width, cd.height); } D.verf(cd); } if (!o2 || !sj) return T.vraag(); sj.verf(verfSjaal(cs, x.sjaal, sjaalTekst(club, x), q[0])); klein.forEach(function(h){ h.t = sj.t; }); if (!nek.length) return T.vraag();
      /* om de hals: de kraag is het gebreide midden, het uiteinde heeft de franje */
      var h0 = doekje(1024, 186), c; verfSjaal(h0, x.sjaal, '', null, true); c = cn.getContext('2d'); c.drawImage(h0, 180, 0, 664, 186, 0, 0, 1024, 128); c = ck.getContext('2d'); c.clearRect(0, 0, 128, 256); c.save(); c.translate(0, 256); c.rotate(-PI / 2); c.drawImage(h0, 0, 0, 372, 186, 0, 0, 256, 128); c.restore();
      nek[0][0].verf(cn); nek[0][1].verf(ck); nek.forEach(function(e){ e[0].t = nek[0][0].t; e[1].t = e[2].t = nek[0][1].t; });
      lijst.forEach(function(e){ if (e.fan != null && typeof e.fan === 'number') e.ring = e.hoogSj ? x.sjaal.k1 : x.sjaal.k2; }); T.vraag();
    }); }
    return { plek: p, klaar: verf(), sjaalPlek: [22.1, y0 + 1.5, z0], zet: function(y){ x = keur(y, club); return verf(); },
      /* de supporters springen: f 0 tot 1 */
      spring: function(t){ lijst.forEach(function(q){ if (typeof q.fan === 'number') q.hup = t == null ? 0 : Math.max(0, Math.sin(t * 7 + q.fan * 1.3)) * 0.4; }); lijst.forEach(function(q){ if (q.fan && q.fan.x != null) q.pos[1] = q.y0 + (q.fan.hup || 0); }); T.vraag(); },
      weg: function(){ dood = true; lijst.forEach(function(q){ if (klein.indexOf(q) >= 0 && q !== sj || nek.some(function(e, j){ return e.indexOf(q) >= (j ? 0 : 2); })) q.t = null; q.weg(); }); } };
  }

  return { keur: keur, tekstFout: tekstFout, schoon: schoon, tekenDoek: tekenDoek, tekenSjaal: tekenSjaal, hang: hang, metDoek: metDoek, vlakken: vlakken, MAX: MAX,
    /* voor het ontwerpscherm */
    deel: { klem: klem, verfDoek: verfDoek, verfSjaal: verfSjaal, patroonDoek: patroonDoek, sjaalTekst: sjaalTekst, logo: logo, fonts: fonts, beste: beste, lijkt: lijkt, DP: DP, SP: SP, DE: DE, LT: LT, ST: ST, SE: SE } };
})();
