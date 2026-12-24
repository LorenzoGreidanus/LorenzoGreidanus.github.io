/* CLUBBAAS: het getekende decor van de Lentebeker. Laadt pas met het scherm, de loting of de huldiging (CBLENTE.met in clubbaas-lente.js).
   Het decor: avondzon, een rij bomen en het stadion in inkt, en bloesemtakken in de hoeken.
   CBLENTEDECOR.achter({ zon })   svg voor de hele achtergrond; zon 0 (hoog) tot 1 (onder)
   CBLENTEDECOR.tak(kant)         een bloesemtak die vanuit een bovenhoek naar binnen hangt
   CBLENTEDECOR.bloem(maat, soort, stand)   een losse bloesem: 'open', 'knop', 'dicht' */
window.CBLENTEDECOR = (function(){
  'use strict';
  var INKT = '#14224C';
  function r1(x){ return Math.round(x * 10) / 10; }
  function rks(z){ return function(){ z = (z * 9301 + 49297) % 233280; return z / 233280; }; }
  /* een bloesem van vijf blaadjes met een inkeping */
  function bloemPad(x, y, r, dr, k){
    var s = '', i; k = k || ['#FCDED6', '#F26749', '#EA9836'];
    for (i = 0; i < 5; i++) s += '<path transform="rotate(' + r1(dr + i * 72) + ')" d="M0 0C' + r1(-r * .5) + ' ' + r1(-r * .3) + ' ' + r1(-r * .58) + ' ' + r1(-r * .86) + ' ' + r1(-r * .13) + ' ' + r1(-r) + 'Q' + r1(-r * .03) + ' ' + r1(-r * 1.02) + ' 0 ' + r1(-r * .88) + 'Q' + r1(r * .03) + ' ' + r1(-r * 1.02) + ' ' + r1(r * .13) + ' ' + r1(-r) + 'C' + r1(r * .58) + ' ' + r1(-r * .86) + ' ' + r1(r * .5) + ' ' + r1(-r * .3) + ' 0 0Z"' + (i % 2 ? ' opacity=".94"' : '') + '/>';
    return '<g transform="translate(' + r1(x) + ' ' + r1(y) + ')"><g fill="' + k[0] + '">' + s + '</g><path fill="' + k[1] + '" opacity=".85" d="' + [0, 1, 2, 3, 4].map(function(i){ var h = (dr + i * 72 - 90) * Math.PI / 180, a = h - .32, b = h + .32; return 'M0 0L' + r1(Math.cos(a) * r * .24) + ' ' + r1(Math.sin(a) * r * .24) + 'L' + r1(Math.cos(h) * r * .5) + ' ' + r1(Math.sin(h) * r * .5) + 'L' + r1(Math.cos(b) * r * .24) + ' ' + r1(Math.sin(b) * r * .24) + 'Z'; }).join('') + '"/><circle r="' + r1(r * .17) + '" fill="' + k[2] + '"/></g>';
  }
  function kwad(a, b, c, t){ var u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; }
  /* een tak die van dik naar dun loopt, als een gesloten vorm */
  function takVorm(a, b, c, d0, d1){ var L = [], R = [], n = 14, i; for (i = 0; i <= n; i++){ var t = i / n, p = kwad(a, b, c, t), q = kwad(a, b, c, Math.min(1, t + .01)), o = kwad(a, b, c, Math.max(0, t - .01)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, w = (d0 + (d1 - d0) * t) / 2 * (1 + .12 * Math.sin(t * 19)); L.push([p[0] - dy / l * w, p[1] + dx / l * w]); R.unshift([p[0] + dy / l * w, p[1] - dx / l * w]); } return 'M' + L.concat(R).map(function(p){ return r1(p[0]) + ' ' + r1(p[1]); }).join('L') + 'Z'; }
  function tak(kant){
    var rn = rks(kant === 'r' ? 771 : 1289), hoofd = [[-20, 18], [170, 6], [372, 118]], d = takVorm(hoofd[0], hoofd[1], hoofd[2], 19, 4), bl = [], kn = [];
    [[.26, 92, 128, 9], [.42, 262, 176, 8], [.6, 250, -14, 6], [.74, 404, 44, 5], [.13, 26, 176, 8]].forEach(function(z, i){ var p = kwad(hoofd[0], hoofd[1], hoofd[2], z[0]), e = [z[1], z[2]], m = [(p[0] + e[0]) / 2 + (i % 2 ? 16 : -8), (p[1] + e[1]) / 2 - 12]; d += takVorm(p, m, e, z[3], 2.4); for (var j = 0; j < 3; j++) bl.push(kwad(p, m, e, .4 + j * .24)); kn.push(kwad(p, m, e, 1)); });
    for (var i = 0; i < 6; i++) bl.push(kwad(hoofd[0], hoofd[1], hoofd[2], .2 + i * .15)); kn.push(hoofd[2]);
    var s = bl.map(function(p, i){ var r = 15 + rn() * 11; return bloemPad(p[0] + (rn() - .5) * 9, p[1] + (rn() - .5) * 9, r, rn() * 72, i % 3 === 1 ? ['#FBEFE9', '#F6A595', '#EA9836'] : i % 3 === 2 ? ['#F9C3B6', '#F26749', '#EA9836'] : null); });
    var knop = kn.map(function(p){ return '<g transform="translate(' + r1(p[0]) + ' ' + r1(p[1]) + ') rotate(' + r1(rn() * 50 - 10) + ')"><path d="M-6 0C-8 9 -4 17 0 20C4 17 8 9 6 0Z" fill="#F4A595"/><path d="M-6 0C-7 5 -3 8 0 5C3 8 7 5 6 0C3 -4 -3 -4 -6 0Z" fill="#8B5E7B"/></g>'; }).join('');
    return '<svg class="l-tak ' + (kant || 'l') + '" viewBox="-20 -24 450 230" aria-hidden="true"><g><path d="' + d + '" fill="#8B5E7B"/>' + knop + s.join('') + '</g></svg>';
  }
  function boom(x, y, h, rn, k){ var s = '<path d="' + takVorm([x, y], [x + 2, y - h * .3], [x - 1, y - h * .56], h * .09, h * .05) + takVorm([x, y - h * .3], [x + h * .1, y - h * .45], [x + h * .2, y - h * .62], h * .05, h * .02) + takVorm([x, y - h * .32], [x - h * .12, y - h * .48], [x - h * .2, y - h * .6], h * .05, h * .02) + '" fill="#0E1838"/>', i; for (i = 0; i < 8; i++){ var a = i / 8 * 6.28, q = i ? 1 : 0; s += '<circle cx="' + r1(x + Math.cos(a) * h * .22 * q) + '" cy="' + r1(y - h * .72 + Math.sin(a) * h * .15 * q) + '" r="' + r1(h * (.15 + rn() * .05)) + '" fill="' + k + '"/>'; } return s; }
  /* het stadion als silhouet, met lampjes onder de dakrand */
  function achter(o){
    o = o || {}; var rn = rks(4242), s = '', i; var st = 'M470 742C452 700 462 640 520 616C620 584 980 584 1080 616C1138 640 1148 700 1130 742Z', lamp = ''; for (i = 0; i <= 26; i++){ var f = i / 26, x = 500 + f * 600, y = 640 - Math.sin(f * Math.PI) * 26; lamp += '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="2.6"/>'; }
    var stad = ''; for (i = 0; i < 30; i++){ var bw = 26 + rn() * 40, bx = i * 55 + rn() * 20 - 20, bh = 24 + rn() * 84; stad += 'M' + r1(bx) + ' 742V' + r1(742 - bh) + 'H' + r1(bx + bw) + 'V742Z'; }
    for (i = 0; i < 15; i++){ var bx2 = [30, 95, 168, 236, 300, 365, 432, 1172, 1236, 1300, 1362, 1432, 1498, 1556, 1600][i]; s += boom(bx2, 752 + rn() * 14, 96 + rn() * 62, rn, ['#8D4E77', '#A85B78', '#7A4675'][i % 3]); }
    for (i = 0; i < 8; i++){ var bx3 = [-6, 118, 252, 388, 1214, 1346, 1484, 1606][i]; s += boom(bx3, 812 + rn() * 20, 150 + rn() * 74, rn, ['#D9796F', '#E58D7D', '#C96B73'][i % 3]); }
    return '<svg class="l-achter" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"' + (o.zon == null ? '' : ' style="--zon:' + o.zon + '"') + '><defs><linearGradient id="lLucht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E1838"/><stop offset=".26" stop-color="#1D2D69"/><stop offset=".5" stop-color="#4A4590"/><stop offset=".66" stop-color="#A65D86"/><stop offset=".77" stop-color="#F0806A"/><stop offset=".84" stop-color="#F9B79C"/></linearGradient><radialGradient id="lZon"><stop offset="0" stop-color="#FFF6EC"/><stop offset=".2" stop-color="#FFE3BF"/><stop offset=".235" stop-color="#FDBB86" stop-opacity=".62"/><stop offset=".55" stop-color="#F58A62" stop-opacity=".2"/><stop offset="1" stop-color="#F26749" stop-opacity="0"/></radialGradient><linearGradient id="lGrond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22347A"/><stop offset="1" stop-color="#0E1838"/></linearGradient><linearGradient id="lStad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3A80"/><stop offset="1" stop-color="#14224C"/></linearGradient></defs><rect width="1600" height="900" fill="url(#lLucht)"/><g class="l-zon"><circle cx="800" cy="520" r="330" fill="url(#lZon)"/></g><path d="' + stad + '" fill="#8A4F86" opacity=".55"/><path d="' + st + '" fill="url(#lStad)"/><path d="M520 616C620 584 980 584 1080 616C980 602 620 602 520 616Z" fill="#83A5F2" opacity=".55"/><g fill="#FFE3BF">' + lamp + '</g><path d="M0 742C300 726 1300 726 1600 742V900H0Z" fill="url(#lGrond)"/>' + s + '<path d="M0 846C420 818 1180 818 1600 846V900H0Z" fill="#0E1838"/></svg>';
  }
  function bloem(maat, soort, kl){
    var k = kl === 'zilver' ? ['#E4EBFD', '#83A5F2', '#204ECF'] : ['#FCDED6', '#F26749', '#EA9836'], s;
    if (soort === 'open') s = bloemPad(0, 0, 19, 0, k);
    /* een ronde die je oversloeg: een blad, want een open bloem betekent altijd: bekeken */
    else if (soort === 'blad') s = '<path d="M0 15C-12 8 -13 -6 0 -17C13 -6 12 8 0 15Z" fill="#83A5F2" stroke="' + INKT + '" stroke-width="1.6"/><path d="M0 19V-10M0 5L-5 0M0 5L5 0M0 -2L-4 -6M0 -2L4 -6" fill="none" stroke="' + INKT + '" stroke-width="1.6" stroke-linecap="round"/>';
    /* een ronde zonder jou: alleen een rondje */
    else if (soort === 'weg') s = '<circle r="6" fill="#204ECF" stroke="#83A5F2" stroke-width="2.5"/>';
    else if (soort === 'klaar') s = '<g>' + bloemPad(0, 0, 14, 36, k) + '</g>';
    else s = '<path d="M-8.5 -1C-11 -9 -5 -15.500 0 -18C5 -15.500 11 -9 8.500 -1C6 6 -6 6 -8.500 -1Z" fill="' + k[0] + '"/><path d="M0 -18C-3 -10 -3 -3 0 4C3 -3 3 -10 0 -18Z" fill="' + k[1] + '" opacity=".5"/><path d="M-9 0C-9 7 -4 11 0 12C4 11 9 7 9 0C5 5 2 2 0 -2C-2 2 -5 5 -9 0Z" fill="#83A5F2"/>';
    return '<svg class="l-bloem b-' + soort + '" viewBox="-20 -20 40 40" width="' + maat + '" height="' + maat + '" aria-hidden="true">' + s + '</svg>';
  }
  /* vallende bloesemblaadjes over een scherm, in een los 2D-beeld. Een blaadje is een plaatje dat draait en kantelt: dat kost bijna niets.
     blaad(houder, { aantal }) geeft { stop, storm(aantal) }. Bij minder beweging gebeurt er niets. */
  var KL = [['#FCDED6', '#F6B8A8'], ['#F9C3B6', '#F2937F'], ['#FBEFE9', '#FCDED6'], ['#F4A595', '#F26749']], vorm = null;
  function platen(){ if (vorm) return vorm; vorm = KL.map(function(k){ var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), l = g.createLinearGradient(32, 6, 32, 60); l.addColorStop(0, k[0]); l.addColorStop(1, k[1]); g.fillStyle = l; g.beginPath(); g.moveTo(32, 61); g.bezierCurveTo(12, 50, 6, 24, 20, 7); g.quadraticCurveTo(27, 3, 32, 13); g.quadraticCurveTo(37, 3, 44, 7); g.bezierCurveTo(58, 24, 52, 50, 32, 61); g.fill(); g.strokeStyle = 'rgba(242,103,73,.28)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(32, 56); g.lineTo(32, 24); g.stroke(); return c; }); return vorm; }
  function rustig(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function blaad(houder, o){
    o = o || {}; if (rustig()) return { stop: function(){}, storm: function(){} };
    var c = document.createElement('canvas'), g = c.getContext('2d'), P = platen(), L = [], raf = 0, oud = 0, uit = false, W = 0, H = 0; c.className = 'l-blaad'; c.setAttribute('aria-hidden', 'true'); houder.appendChild(c);
    function maat(){ W = c.width = houder.clientWidth || innerWidth; H = c.height = houder.clientHeight || innerHeight; }
    function nieuw(boven, st){ return { x: Math.random() * (W + 160) - 160, y: boven ? -20 - Math.random() * H * (st ? .9 : .3) : Math.random() * H, m: (9 + Math.random() * 13) * Math.max(.75, Math.min(1.5, H / 800)), v: (st ? 90 : 26) + Math.random() * (st ? 90 : 30), w: 12 + Math.random() * 30, r: Math.random() * 6.3, d: (Math.random() - .5) * 2.4, k: Math.random() * 6.3, s: Math.random() * 6.3, p: P[Math.random() * P.length | 0], st: st }; }
    maat(); for (var i = 0; i < (o.aantal || 34); i++) L.push(nieuw(false));
    function lus(nu){ if (uit) return; raf = requestAnimationFrame(lus); if (nu - oud < 30) return; var d = Math.min(.08, (nu - oud) / 1000); oud = nu; if (!W) maat(); g.clearRect(0, 0, W, H);
      for (var i = L.length - 1; i >= 0; i--){ var b = L[i]; b.y += b.v * d; b.s += d * 1.1; b.x += (b.w + Math.sin(b.s) * 26) * d; b.r += b.d * d; b.k += d * 1.9; if (b.y > H + 24 || b.x > W + 30){ if (b.st) L.splice(i, 1); else L[i] = nieuw(true); continue; } g.setTransform(Math.cos(b.r), Math.sin(b.r), -Math.sin(b.r), Math.cos(b.r), b.x, b.y); g.scale(1, .3 + .7 * Math.abs(Math.cos(b.k))); g.drawImage(b.p, -b.m / 2, -b.m / 2, b.m, b.m); g.setTransform(1, 0, 0, 1, 0, 0); } }
    raf = requestAnimationFrame(lus); window.addEventListener('resize', maat);
    return { stop: function(){ uit = true; cancelAnimationFrame(raf); window.removeEventListener('resize', maat); c.remove(); L = []; }, storm: function(n){ for (var i = 0; i < n; i++) L.push(nieuw(true, true)); } };
  }
  return { achter: achter, tak: tak, bloem: bloem, blaad: blaad, rustig: rustig };
})();
