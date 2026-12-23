/* CLUBBAAS, (2.1) DE EMBLEMEN VAN HET ATELIER: tekenen, streng nakijken en prijzen. Laden na clubbaas-data.js en clubbaas-tenue.js, in de
   pagina en op de server (net als clubbaas-data.js: zonder DOM, zonder bibliotheken).
     EMBLEEM.svg(e, pal, maat, o)   tekent. e: de lagen, pal: vier kleuren
     EMBLEEM.ok(e)                  maakt van alles een geldig embleem: bekende keuzes, hele getallen binnen de grenzen, en niets anders
     EMBLEEM.keur(x)                wat bewaard mag worden: { pal, volg, e } met in e alleen wat afwijkt van BASIS, of null
     EMBLEEM.uit(x, teksten)        wat andere clubs krijgen: { p, e } met alleen de teksten die in beeld komen
     C.clubLogo(club, maat, opties) een tekenfunctie voor overal: zonder embleem precies logoSvg
     C.kledingKosten(x, bezit, draagt)  wat er nieuw is en wat het kost; de pagina en de server gebruiken dezelfde functie
   Er staat nooit svg in de opslag. De titelsterren staan in club.ster, niet in het embleem.
   Maten van het vlak: 40 x 46, zoals het oude logo. Symbolen staan in een vlak van 100 x 100. */
(function(g){
  'use strict';
  var C = g.CLUBBAAS; if (!C || g.EMBLEEM) return;
  var INKT = '#14224C', nr = 0;
  function hel(k){ return C.helderheid(k); }
  function meng(a, b, t){
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), u = 0;
    [16, 8, 0].forEach(function(s){ var p = (x >> s) & 255, q = (y >> s) & 255; u |= Math.round(p + (q - p) * t) << s; });
    return '#' + ('000000' + u.toString(16)).slice(-6).toUpperCase();
  }
  function tint(k){ return hel(k) < .22 ? meng(k, '#FFFFFF', .14) : meng(k, INKT, .26); }
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function eigen(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
  function pt(cx, cy, r, gr){ var a = (gr - 90) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); }

  /* ---- vormen: [id, naam, prijs, pad] ---- */
  var VORMEN = [
    ['schild', 'Schild', 0, 'M20 1.5C26 5 31.500 6 37 6V22C37 33 29.500 40 20 44.500 10.500 40 3 33 3 22V6C8.500 6 14 5 20 1.500z'],
    ['rond', 'Rond', 0, 'M20 3.500a19.200 19.200 0 1 0 .01 0z'],
    ['wapen', 'Wapen', 100, 'M3 3.500H37V24C37 34.500 29 38.500 20 44.500 11 38.500 3 34.500 3 24z'],
    ['oogst', 'Schild met oren', 120, 'M4 2C7 4.500 11 4.500 14 2.500 16.500 4.500 23.500 4.500 26 2.500 29 4.500 33 4.500 36 2 34 7 37.500 11 37.500 18 37.500 31 29 39 20 44.500 11 39 2.500 31 2.500 18 2.500 11 6 7 4 2z'],
    ['spits', 'Spits', 120, 'M20 1 37 8.500 34.500 29 20 45 5.500 29 3 8.500z'],
    ['vleugel', 'Vleugelschild', 150, 'M20 6 25 2.500 38.500 5 34.500 14C37.500 27 30 38 20 44.500 10 38 2.500 27 5.500 14L1.500 5 15 2.500z'],
    ['zeshoek', 'Zeshoek', 120, 'M20 1.500 38 12V34L20 44.500 2 34V12z'],
    ['ruit', 'Ruit', 100, 'M20 .5 39 23 20 45.500 1 23z'],
    ['banier', 'Banier', 120, 'M4 2.500H36V42L20 35.500 4 42z'],
    ['ovaal', 'Ovaal', 100, 'M20 1.500C30.500 1.500 37 11 37 23S30.500 44.500 20 44.500 3 35 3 23 9.500 1.500 20 1.500z'],
    ['blok', 'Blok', 100, 'M10 3.500H30A7 7 0 0 1 37 10.500V35.500A7 7 0 0 1 30 42.500H10A7 7 0 0 1 3 35.500V10.500A7 7 0 0 1 10 3.500z'],
    ['burcht', 'Burcht', 150, 'M3 2.500H9.500V6.500H15.500V2.500H24.500V6.500H30.500V2.500H37V23C37 33.500 29.500 40 20 44.500 10.500 40 3 33.500 3 23z'],
    ['tand', 'Tandrad', 150, (function(){ var p = [], i; for (i = 0; i < 24; i++){ var a = i * 15; p.push(pt(20, 23, i % 2 ? 17.4 : 20.6, a - 3.7), pt(20, 23, i % 2 ? 17.4 : 20.6, a + 3.7)); } return 'M' + p.join('L') + 'z'; })()],
    ['bloem', 'Rozet', 150, (function(){ var i, s = 'M' + pt(20, 23, 17.4, -22.5); for (i = 0; i < 8; i++) s += 'A7.200 7.200 0 0 1 ' + pt(20, 23, 17.4, i * 45 + 22.5); return s + 'z'; })()],
    ['kroon', 'Kroonschild', 150, 'M3 12V3L9 8 14.500 2 20 7.500 25.500 2 31 8 37 3V23C37 33.500 29.500 40 20 44.500 10.500 40 3 33.500 3 23z'],
    ['ster', 'Ster', 200, C.sterPad(20, 24.5, 22, 13.6, 5)]
  ];
  var RANDEN = [['geen', 'Geen', 0], ['dun', 'Dun', 0], ['breed', 'Breed', 0], ['dubbel', 'Dubbel', 60], ['stiksel', 'Stiksel', 80], ['geblokt', 'Geblokt', 80], ['touw', 'Schulpen', 80], ['studs', 'Dik en dun', 60]];
  var VULLINGEN = [['effen', 'Effen', 0], ['helft', 'Helften', 0], ['kwart', 'Vier vakken', 60], ['strepen', 'Strepen', 60], ['smal', 'Smalle strepen', 60], ['baan', 'Baan', 60], ['chevron', 'Chevrons', 80],
    ['punt', 'Pijlpunt', 80], ['kruis', 'Kruis', 60], ['kop', 'Kop', 60], ['stralen', 'Zonnestralen', 100], ['blokken', 'Geblokt', 80], ['ruiten', 'Ruiten', 80], ['golven', 'Golven', 80], ['net', 'Doelnet', 100], ['verloop', 'Verloop', 100]];
  var LINTEN = [['geen', 'Geen', 0], ['banderol', 'Banderol', 0], ['boog', 'Omhoog', 60], ['recht', 'Recht lint', 60], ['plaat', 'Naamplaat', 60], ['ring', 'Ring', 0]];
  var TEKSTEN = [['geen', 'Geen', 0], ['recht', 'Recht', 0], ['op', 'Boog omhoog', 0], ['neer', 'Boog omlaag', 0]];
  var LETTERS = [['blok', 'Blok', 0], ['smal', 'Smal', 0], ['college', 'College', 60], ['hand', 'Handschrift', 60]];

  /* ---- symbolen: lagen [rol, pad, opties]. a hoofd, b detail, l licht, s schaduw, d donker, h glans.
     Zonder heel: linkerhelft, wordt gespiegeld. w: lijndikte. t: transform ---- */
  function cirkel(x, y, r){ return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0z'; }
  var H = { heel: 1 };
  function facetster(n, r1, r2, rol, dr){ var u = [], i, st = 360 / n; for (i = 0; i < n; i++){ var a = i * st + (dr || 0); u.push([rol, 'M50 50L' + pt(50, 50, r2, a - st / 2) + 'L' + pt(50, 50, r1, a) + 'z', H], [rol === 'a' ? 'as' : 'bs', 'M50 50L' + pt(50, 50, r1, a) + 'L' + pt(50, 50, r2, a + st / 2) + 'z', H]); } return u; }
  function bal(){ var u = [['a', cirkel(50, 50, 45), H], ['s', 'M50 95A45 45 0 0 0 88 26C90 58 74 80 36 93A45 45 0 0 0 50 95z', H]], i, p = [];
    for (i = 0; i < 5; i++) p.push(pt(50, 50, 16, i * 72)); u.push(['b', 'M' + p.join('L') + 'z', H]);
    for (i = 0; i < 5; i++){ var a = i * 72; u.push(['b', 'M' + pt(50, 50, 16, a) + 'L' + pt(50, 50, 31, a), { heel: 1, w: 3 }], ['b', 'M' + pt(50, 50, 31, a) + 'L' + pt(50, 50, 38, a + 20) + 'L' + pt(50, 50, 45, a + 17) + 'A45 45 0 0 0 ' + pt(50, 50, 45, a - 17) + 'L' + pt(50, 50, 38, a - 20) + 'z', H], ['b', 'M' + pt(50, 50, 38, a + 20) + 'L' + pt(50, 50, 38, a + 52), { heel: 1, w: 3 }]); }
    return u; }
  function lauwer(){ var u = [], i; for (i = 0; i < 8; i++){ var a = 192 + i * 19, gr = (a - 90) * Math.PI / 180, x = 50 + 41 * Math.cos(gr), y = 50 + 41 * Math.sin(gr);
      u.push([i % 2 ? 'a' : 'b', 'M0 -10C6 -5 6 4 0 10C-6 4 -6 -5 0 -10z', { t: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (a + 62) + ')' }]);
      if (i < 7){ var x2 = 50 + 31 * Math.cos(gr + .16), y2 = 50 + 31 * Math.sin(gr + .16); u.push([i % 2 ? 'b' : 'a', 'M0 -7C4 -3 4 3 0 7C-4 3 -4 -3 0 -7z', { t: 'translate(' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ') rotate(' + (a + 128) + ')' }]); } } return u; }
  function wieken(){ var u = []; [45, 135, 225, 315].forEach(function(r){ var t = 'translate(50 40) rotate(' + r + ')'; u.push(['b', 'M-2 0H2V-46H13V-12H2z', { heel: 1, t: t }], ['d', 'M2 -23.500H13M2 -34.500H13M7.500 -46V-12', { heel: 1, w: 1.5, t: t }]); }); return u; }
  var ZWAARD = [['l', 'M-5 -44L0 -56L5 -44V22H-5z'], ['s', 'M0 -56L5 -44V22H0z'], ['b', 'M-17 22H17V29H-17zM-4 29H4V44H-4z'], ['b', cirkel(0, 48, 6)]];
  function zwaarden(){ var u = []; [-42, 42].forEach(function(r){ ZWAARD.forEach(function(l){ u.push([l[0], l[1], { heel: 1, t: 'translate(50 52) rotate(' + r + ')' }]); }); }); return u; }

  var SYMBOLEN = {
    leeuw: ['Leeuw', 'dieren', 0, [['b', 'M50 2 41 9 31 4 28 15 15 14 17 27 5 32 12 43 3 54 14 60 7 73 20 75 20 88 32 86 36 97 45 92 50 99z'],
      ['s', 'M50 13 42 17 33 14 31 23 22 24 24 34 15 40 22 48 15 57 24 62 21 72 31 74 33 84 42 83 50 92z'],
      ['a', 'M50 24C41 23 34 25 30 30 24 27 22 35 27 40 26 48 28 55 32 61 34 71 38 78 43 82L50 87z'], ['l', 'M50 30 45 37 43 58 50 60z'],
      ['d', 'M29 43 43 49 41 55 33 52z'], ['b', 'M36 47.500 41 50 39.500 52.500 36.500 51.500z'], ['d', 'M50 58H40L45 67 50 69z'], ['l', 'M49 70 41 66 36 69 39 78 49 81z'], ['d', 'M50 68V75Q45 79 40 75', { w: 2.6 }], ['s', 'M50 24 44 24 47 34 50 37z']]],
    wolf: ['Wolf', 'dieren', 100, [['a', 'M50 29 42 25 23 3 19 34 6 52 15 54 8 67 19 67 18 78 31 77 42 92 50 98z'], ['d', 'M26 15 25 34 36 27z'], ['b', 'M50 47 41 43 25 48 33 64 41 81 50 86z'],
      ['s', 'M50 29 45 27 46 47 50 52z'], ['d', 'M26 47 43 55 39.500 61 29 57z'], ['h', 'M33 52.500 40 55.700 37.500 58.300 34 57z'], ['d', 'M50 77 41 77 45 86 50 88z'], ['s', 'M8 52 24 57 15 54zM10 66 28 66 19 67z']]],
    arend: ['Valk', 'dieren', 100, [['a', 'M12 62 4 47 19 49 13 33 29 36 28 20C42 8 62 8 74 20 87 25 97 38 96 54L88 63C86 54 80 50 70 50L63 54C63 66 57 78 43 94L40 76 26 86 28 68z', H],
      ['s', 'M12 62 30 54 40 60 52 58 63 54C63 66 57 78 43 94L40 76 26 86 28 68z', H], ['l', 'M28 20C42 8 62 8 74 20L66 26 46 24 34 32z', H], ['b', 'M71 22C86 26 97 38 96 54L88 63C86 54 80 50 70 50L62 46 66 34z', H], ['d', 'M70 41 86 43', { heel: 1, w: 2.4 }], ['d', 'M42 28 66 34 60 42 49 39z', H], ['h', 'M52 34 60 36 57 39.500 53 38z', H]]],
    adelaar: ['Adelaar', 'dieren', 120, [['a', 'M47 32C36 26 20 20 2 8L8 23 1 24 11 35 4 39 15 47 9 52 22 57 17 64 31 64 29 71 47 62z'], ['s', 'M47 42C36 40 24 36 12 28L14 34C22 42 34 48 47 50zM47 54C38 54 28 52 18 47L22 54C30 58 38 59 47 58z'],
      ['b', 'M50 68 41 64 32 88 41 84 43 97 50 90z'], ['a', 'M50 26C43 28 39 36 40 46 40 58 44 68 50 76z'], ['l', 'M50 40 44 42 44 52 50 60z'], ['l', 'M42 30C40 14 50 6 60 10 66 12 67 17 66 21L58 32z', H], ['b', 'M60 11C70 12 76 18 76 27 72 23 68 22 62 22z', H], ['d', 'M52 15.500 60 17.500 57 20.500 53 19z', H]]],
    stier: ['Stier', 'dieren', 100, [['b', 'M40 30C26 28 15 21 12 3 1 16 2 37 20 43L34 44z'], ['a', 'M50 24 39 26C32 28 29 34 29 41L12 43 23 54 31 53C32 64 35 74 39 81L43 92 50 95z'], ['s', 'M50 24 43 25 46 39 50 45z'], ['l', 'M50 69 41 71C35 77 36 87 43 93L50 96z'],
      ['d', 'M31 47 44 54 41 59 33 56z'], ['h', 'M36 51 41 54 39.500 56 36 55z'], ['d', cirkel(43.5, 81, 2.8)], ['b', 'M42 89a8 8 0 0 0 16 0', { heel: 1, w: 3.4 }]]],
    vos: ['Vos', 'dieren', 100, [['a', 'M50 36 40 31 16 4 14 38 3 54 20 67 36 80 50 98z'], ['d', 'M21 16 20 38 34 33z'], ['b', 'M3 54 22 55 37 63 45 86 50 92 50 98 36 80 20 67z'], ['s', 'M50 36 45 33.500 46 58 50 64z'], ['d', 'M24 48 41 55 37 60 27 56z'], ['h', 'M31 52 37 54.500 35 57 31.500 55.500z'], ['d', 'M50 85 43 84 47 93 50 95z']]],
    beer: ['Beer', 'dieren', 100, [['a', 'M50 18C43 17 36 19 30 24 28 13 13 11 9 22 6 31 11 38 18 40 13 48 13 58 16 66 21 83 34 95 50 95z'], ['b', cirkel(20, 26.5, 6)], ['s', 'M50 18 45 18 46 38 50 42z'], ['b', 'M50 54C39 54 32 61 32 71 32 82 41 88 50 88z'], ['d', 'M50 56H41Q40 65 50 69z'], ['d', 'M50 68V75Q45 80 39 76', { w: 2.6 }], ['d', 'M25 43 41 48 38 54 28 51z'], ['h', 'M31 47 37 49 35.500 51.500 32 50.500z']]],
    uil: ['Uil', 'dieren', 100, [['a', 'M50 20 38 20 15 4 19 27C9 44 11 67 23 82 31 91 40 96 50 97z'], ['s', 'M19 27C9 44 11 67 23 82 30 72 29 48 19 27z'], ['l', 'M50 24 24 16 27 30z'], ['b', cirkel(35, 44, 15)], ['d', cirkel(36, 44, 9)], ['h', cirkel(33, 41, 3)], ['h', 'M50 48 43 54 50 68z'], ['s', 'M34 68 40 74 46 68 46 71 40 78 34 71zM38 80 43 85 48 80 48 83 43 89 38 83z']]],
    hert: ['Hert', 'dieren', 100, [['b', 'M43 42 38 28 41 8 34 20 30 1 25 17 11 4 17 23 3 18 14 33 30 37 36 46z'], ['a', 'M50 38 40 41 19 38 27 51 37 55C38 68 41 80 44 91L50 97z'], ['s', 'M50 38 45 39.500 47 60 50 64z'], ['l', 'M50 70 43 74 45 92 50 97z'], ['d', 'M36 56 45 60 42 65 38 63z'], ['d', 'M50 85 43 85 46 94 50 96z']]],
    tijger: ['Tijger', 'dieren', 120, [['a', 'M50 16C43 15 37 17 32 21 29 9 12 9 10 22 9 30 14 35 19 37 13 47 14 59 19 66L13 76 26 77C32 88 41 94 50 96z'], ['b', cirkel(20.5, 24, 5)], ['b', 'M50 62C41 60 33 65 32 73 33 84 42 90 50 91zM24 50 42 56 38 62 28 58z'], ['d', 'M29 52.500 42 57 39 61 32 58z'], ['d', 'M50 17 46 17 47 29 50 35zM34 22 42 40 41 26zM16 45 28 48 17 51zM15 60 29 66 19 67z'], ['d', 'M50 62H41L45 69 50 71z'], ['d', 'M50 70V77Q45 81 40 77', { w: 2.6 }]]],
    paard: ['Paard', 'dieren', 120, [['b', 'M42 12 52 8 56 14 66 14 68 23 78 27 77 37 87 45 83 54 92 64 86 72 92 84 86 94H62z', H], ['a', 'M26 94C26 76 38 68 43 55 35 60 28 60 21 66L10 57C13 44 23 34 33 25L36 6 47 18C64 23 73 40 73 62 73 76 71 86 69 94z', H], ['s', 'M47 18C64 23 73 40 73 62 73 76 71 86 69 94H56C62 76 62 60 57 48 54 38 50 30 44 26z', H], ['l', 'M33 25 40 28 26 48 16 60 10 57C13 44 23 34 33 25z', H], ['d', 'M34 36 45 35 41 42z', H], ['d', cirkel(18, 55, 2.2), H]]],
    kroon: ['Kroon', 'kracht', 80, [['a', 'M50 70H18L8 27 29 47 50 14z'], ['s', 'M50 70V28L40 48 46 70zM50 58H15L18 70H50z'], ['b', 'M50 73H17V87H50z'], ['b', cirkel(8, 24, 6)], ['b', cirkel(50, 11, 7), H], ['h', cirkel(29, 80, 3.4)], ['h', 'M50 74.500 44 80 50 85.500z'], ['h', cirkel(48, 9, 2), H]]],
    zwaarden: ['Zwaarden', 'kracht', 100, zwaarden()],
    bliksem: ['Bliksem', 'kracht', 60, [['a', 'M60 2 18 57H43L32 98 82 38H55z', H], ['l', 'M60 2 18 57H43L48 44H36z', H], ['s', 'M55 38H82L32 98 40 68 62 47H52z', H]]],
    ster: ['Ster', 'kracht', 0, facetster(5, 48, 20, 'a')],
    kompas: ['Kompas', 'kracht', 80, [['b', 'M50 14a36 36 0 1 0 .01 0zM50 22a28 28 0 1 1-.01 0z', { heel: 1, eo: 1 }]].concat(facetster(4, 30, 9, 'b', 45), facetster(4, 49, 12, 'a'), [['h', cirkel(50, 50, 4), H]])],
    vlam: ['Vlam', 'kracht', 80, [['a', 'M52 2C56 23 84 35 84 64 84 84 69 97 50 97S16 84 16 64C16 51 25 41 34 35 35 46 39 51 44 53 39 36 43 17 52 2z', H], ['s', 'M52 2C56 23 84 35 84 64 84 84 69 97 50 97 66 90 72 78 70 62 68 46 52 34 52 2z', H], ['b', 'M51 46C54 58 67 61 67 76 67 87 59 93 50 93S33 87 33 77C33 70 37 65 41 62 42 67 44 70 48 71 46 62 48 53 51 46z', H], ['h', 'M50 72C52 78 57 80 57 85S54 92 50 92 43 89 43 85C43 80 48 78 50 72z', H]]],
    diamant: ['Diamant', 'kracht', 80, [['a', 'M50 10H26L6 36 50 94z'], ['l', 'M50 10H26L36 36H50z'], ['s', 'M6 36H34L50 94z'], ['b', 'M50 36H34L50 94z'], ['h', 'M26 10 6 36H17L30 14z', H]]],
    anker: ['Anker', 'natuur', 60, [['a', 'M50 27H45V37H30V47H45V79C34 76 26 69 24 60L33 62 17 42 4 63 13 62C16 81 32 92 50 97z'], ['s', 'M50 97C32 92 16 81 13 62L16 61C20 76 34 86 50 88z'], ['b', 'M50 3a13 13 0 1 0 .01 0zM50 9.500a6.500 6.500 0 1 1-.01 0z', { heel: 1, eo: 1 }]]],
    molen: ['Molen', 'natuur', 80, [['a', 'M50 40H39L30 95H50z'], ['s', 'M50 60H36L35 66H50zM50 40H46V95H50z'], ['d', 'M50 95V80C46 80 43 83 43 87V95z'], ['b', 'M50 28C42 28 37 34 36 42H50z']].concat(wieken(), [['h', cirkel(50, 40, 4), H]])],
    golven: ['Golven', 'natuur', 60, [['a', 'M8 32q10.500-13 21 0t21 0 21 0 21 0', { heel: 1, w: 11 }], ['b', 'M8 53q10.500-13 21 0t21 0 21 0 21 0', { heel: 1, w: 11 }], ['a', 'M8 74q10.500-13 21 0t21 0 21 0 21 0', { heel: 1, w: 11 }]]],
    tulp: ['Tulp', 'natuur', 80, [['b', 'M46.500 58H53.500V97H46.500z', H], ['b', 'M50 95C32 93 20 80 18 60 34 66 46 78 50 95z'], ['a', 'M50 62C33 62 22 50 24 34 25 24 24 14 20 5 36 10 46 20 50 34z'], ['s', 'M50 62C33 62 22 50 24 34 30 48 38 56 50 58z'], ['l', 'M50 4C41 16 37 28 39 40 41 51 45 57 50 60z']]],
    zon: ['Zon', 'natuur', 60, facetster(12, 49, 26, 'b').concat([['a', cirkel(50, 50, 25), H], ['l', 'M50 25a25 25 0 0 0-25 25C30 38 38 32 50 32 62 32 70 38 75 50A25 25 0 0 0 50 25z', H]])],
    boom: ['Eik', 'natuur', 80, [['b', 'M50 50H45L43 80 32 95H50z'], ['a', 'M50 6C41 4 33 9 32 17 22 16 15 24 18 33 8 36 6 49 14 55 17 65 30 68 38 62 42 67 46 68 50 67z'], ['l', 'M50 6C41 4 33 9 32 17 22 16 15 24 18 33 26 26 36 24 40 16 43 12 46 12 50 13z'], ['s', 'M14 55C17 65 30 68 38 62 42 67 46 68 50 67V60C42 60 40 52 34 55 27 58 20 58 14 55z']]],
    bal: ['Voetbal', 'club', 0, bal()],
    toren: ['Toren', 'club', 80, [['a', 'M50 96H23V86H28L32 46H25V21H34V29H42V21H47V29H50z'], ['s', 'M50 46H32L31.400 52H50zM23 86H50V90H23z'], ['d', 'M50 96V74C43 74 39 79 39 86V96z'], ['d', 'M50 56H46.500V66H50z'], ['b', 'M48 24V2L74 9.500 52 17V24z', H]]],
    fiets: ['Fiets', 'club', 80, [['a', cirkel(23, 66, 18), { heel: 1, w: 5.5 }], ['a', cirkel(77, 66, 18), { heel: 1, w: 5.5 }], ['b', 'M23 66 37 38H67L47 66H23M37 38 47 66M77 66 65 28', { heel: 1, w: 5.5 }], ['b', 'M29 32H44M65 28C68 22 78 22 78 30', { heel: 1, w: 6 }], ['h', cirkel(47, 66, 5), H]]],
    boek: ['Boek', 'club', 60, [['b', 'M50 30C38 20 22 18 4 23V84C22 79 38 82 50 90z'], ['a', 'M50 24C40 14 26 12 10 16V76C26 72 40 75 50 83z'], ['s', 'M50 24 44 19V79L50 83z'], ['d', 'M18 30Q30 28 41 34M18 42Q30 40 41 46M18 54Q30 52 41 58', { w: 2.6 }]]],
    hart: ['Hart', 'club', 60, [['a', 'M50 93C22 71 6 54 6 35 6 20 17 10 30 10 39 10 46 15 50 23z'], ['l', 'M50 23C46 15 39 10 30 10 17 10 6 20 6 35 10 24 20 20 30 22 40 24 46 32 50 42z'], ['s', 'M50 93V80C36 68 26 60 17 53 26 66 36 82 50 93z']]],
    kompaan: ['Vleugels', 'extra', 100, [['a', 'M42 40C32 22 17 15 0 14 2 24 7 31 14 34 10 35 7 34 5 33 9 43 15 48 23 49 19 51 16 51 14 50 19 60 27 64 35 63 33 66 30 67 27 67 34 76 42 72 42 64z'], ['s', 'M42 46C30 34 18 28 6 24 10 30 20 36 30 41 34 45 38 50 42 54z'], ['b', 'M42 40C38 33 33 27 27 23 29 33 34 42 42 50z']]],
    lauwer: ['Lauwerkrans', 'extra', 100, lauwer()],
    vaandels: ['Vaandels', 'extra', 80, [['b', 'M44 92 22 6', { w: 4 }], ['a', 'M23 9C14 6 8 16-2 10L8 46C18 52 24 42 33 46z'], ['s', 'M15 8.500 24.500 44 33 46 23 9z']]],
    wimpel: ['Stip', 'extra', 0, [['a', cirkel(50, 50, 30), H], ['b', cirkel(50, 50, 18), H]]],
    kruis: ['Ruitje', 'extra', 0, [['a', 'M50 12 24 50 50 88z'], ['b', 'M50 32 37 50 50 68z']]]
  };
  /* wat clubs al kochten, blijft te kiezen: de oude symbolen, in de nieuwe lagen */
  Object.keys(C.LOGOS).forEach(function(l){ var x = C.LOGOS[l]; SYMBOLEN['o_' + l] = [x.naam, 'eerder', x.prijs || 0, null, l]; });
  /* niets duurder dan nu: bestaat het symbool al, dan geldt hoogstens de oude prijs */
  var ZELFDE = { leeuw: 'kopleeuw', wolf: 'kopwolf', stier: 'kopstier', uil: 'kopuil', hert: 'kophert', beer: 'kopbeer', vos: 'kopvos', adelaar: 'arend', toren: 'burchttoren' };
  Object.keys(SYMBOLEN).forEach(function(k){ var o = C.LOGOS[ZELFDE[k] || k]; if (o) SYMBOLEN[k][2] = Math.min(SYMBOLEN[k][2], o.prijs || 0); });
  var GROEPEN = [['dieren', 'Dieren'], ['kracht', 'Kracht'], ['natuur', 'Natuur'], ['club', 'Club'], ['extra', 'Extra'], ['eerder', 'Klassiek']];

  function symbool(id, a, b, d, om, omK){
    if (!eigen(SYMBOLEN, id)) return ''; var x = SYMBOLEN[id];
    if (!x[3]) return '<g transform="translate(50 50) scale(3.7) translate(-20 -22)">' + C.symboolSvg(C.LOGOS[x[4]], a, om ? ' stroke="' + omK + '" stroke-width="' + (om * .55) + '" stroke-linejoin="round"' : '', 'emb' + (++nr), b) + '</g>';
    var licht = hel(a) > .8, K = { a: a, b: b, as: meng(a, INKT, .22), bs: meng(b, INKT, .22), l: licht ? meng(a, INKT, .1) : meng(a, '#FFFFFF', .28), d: d, h: '#FFFFFF' }, SP = ' transform="translate(100 0) scale(-1 1)"';
    function een(l, vul){ var o = l[2] || {}, w = o.w, k = vul || K[l[0]] || INKT, st = w ? ' fill="none" stroke="' + k + '" stroke-width="' + (w + (vul ? om * 5 : 0)) + '" stroke-linecap="round" stroke-linejoin="round"' : ' fill="' + k + '"' + (l[0] === 's' ? ' opacity=".18"' : '') + (o.eo ? ' fill-rule="evenodd"' : '') + (vul ? ' stroke="' + vul + '" stroke-width="' + om * 5 + '" stroke-linejoin="round"' : '');
      var p = '<path d="' + l[1] + '"' + st + (o.t ? ' transform="' + o.t + '"' : '') + '/>'; return p + (o.heel ? '' : '<g' + SP + '>' + p + '</g>'); }
    var s = om ? x[3].filter(function(l){ return 'abl'.indexOf(l[0][0]) >= 0; }).map(function(l){ return een(l, omK); }).join('') : '';
    return s + x[3].map(function(l){ return een(l); }).join('') +
      /* een zachte schaduwkant rechts geeft diepte zonder glans */
      '<g transform="translate(100 0) scale(-1 1)" opacity=".1">' + x[3].filter(function(l){ return l[0] === 'a' && !(l[2] && (l[2].heel || l[2].w)); }).map(function(l){ return '<path d="' + l[1] + '" fill="' + INKT + '"' + (l[2] && l[2].t ? ' transform="' + l[2].t + '"' : '') + '/>'; }).join('') + '</g>';
  }
  function vulling(st, k){
    var s = '', i, j;
    function p(d, x){ return '<path d="' + d + '" fill="' + k + '"' + (x || '') + '/>'; }
    if (st === 'helft') return p('M20-20H70V70H20z');
    if (st === 'kwart') return p('M20-20H70V23H20zM-30 23H20V70H-30z');
    if (st === 'strepen'){ for (i = -5; i < 6; i++) s += 'M' + (17 + i * 12) + '-20h6v90h-6z'; return p(s); }
    if (st === 'smal'){ for (i = -9; i < 10; i++) s += 'M' + (18.9 + i * 5.4) + '-20h2.200v90h-2.200z'; return p(s); }
    if (st === 'baan') return p('M-20 15H60V31H-20z') + p('M-20 11.500H60V13H-20zM-20 33H60V34.500H-20z');
    if (st === 'chevron'){ for (i = -2; i < 4; i++) s += 'M-10 ' + (4 + i * 14) + 'L20 ' + (20 + i * 14) + 'L50 ' + (4 + i * 14) + 'v7L20 ' + (27 + i * 14) + 'L-10 ' + (11 + i * 14) + 'z'; return p(s); }
    if (st === 'punt') return p('M-10-20H50V8L20 34-10 8z');
    if (st === 'kruis') return p('M15.500-20h9v90h-9zM-20 18.500h80v9h-80z');
    if (st === 'kop') return p('M-20-20H60V14H-20z') + p('M-20 15.800H60V17H-20z');
    if (st === 'stralen'){ for (i = 0; i < 12; i++) s += 'M20 23L' + pt(20, 23, 60, i * 30 - 7.5) + 'L' + pt(20, 23, 60, i * 30 + 7.5) + 'z'; return p(s); }
    if (st === 'blokken'){ for (i = -4; i < 6; i++) for (j = -4; j < 7; j++) if ((i + j) % 2 === 0) s += 'M' + (12 + i * 8) + ' ' + (11 + j * 8 - 4) + 'h8v8h-8z'; return p(s); }
    if (st === 'ruiten'){ for (i = -4; i < 6; i++) for (j = -3; j < 5; j++) s += 'M' + (15 + i * 10) + ' ' + (16 + j * 14) + 'l5 7-5 7-5-7z'; return p(s); }
    if (st === 'golven'){ for (i = -3; i < 5; i++) s += '<path d="M-25 ' + (9 + i * 10) + 'q5-5.500 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0" fill="none" stroke="' + k + '" stroke-width="4"/>'; return s; }
    if (st === 'net'){ for (i = -8; i < 9; i++) s += 'M' + (20 + i * 6.5) + '-20 ' + (20 + i * 6.5 + 45) + ' 70M' + (20 + i * 6.5) + '-20 ' + (20 + i * 6.5 - 45) + ' 70'; return '<path d="' + s + '" fill="none" stroke="' + k + '" stroke-width=".9"/>'; }
    if (st === 'verloop'){ for (i = 0; i < 9; i++){ var h = .6 + i * .72; s += 'M-20 ' + (8 + i * 5 - h / 2) + 'h80v' + h + 'h-80z'; } return p(s) + p('M-20 49H60V90H-20z'); }
    return '';
  }
  var FONT = { blok: ['Poppins,sans-serif', 700, 1, .69], smal: ['Poppins,sans-serif', 700, .72, .5], college: ['Rockwell,Georgia,serif', 700, 1, .74], hand: ['Caveat,cursive', 600, 1.35, .5] };
  function letters(tekst, let_, pad, id, maxB, maxH, k, omk){
    var f = FONT[let_] || FONT.blok, t = let_ === 'hand' ? tekst : tekst.toUpperCase(), n = Math.max(1, t.length), fs = Math.min(maxH, maxB / (n * f[3])) * (let_ === 'hand' ? 1.3 : 1);
    var x = let_ === 'smal' ? ' textLength="' + (n * fs * .5).toFixed(1) + '" lengthAdjust="spacingAndGlyphs"' : ' letter-spacing="' + (fs * .03).toFixed(2) + '"';
    return '<path id="' + id + '" d="' + pad((.35 * (let_ === 'hand' ? .85 : 1) * fs)) + '" fill="none"/><text font-family="' + f[0] + '" font-weight="' + f[1] + '" font-size="' + fs.toFixed(2) + '" fill="' + k + '"' + (omk ? ' stroke="' + omk + '" stroke-width="' + (fs * .2).toFixed(2) + '" stroke-linejoin="round" paint-order="stroke"' : '') + '><textPath href="#' + id + '" startOffset="50%" text-anchor="middle"' + x + '>' + esc(t) + '</textPath></text>';
  }
  /* het begin van elk embleem. Verander hier nooit iets: in de opslag staat alleen wat afwijkt van deze waarden */
  var BASIS = { vorm: 'schild', rand: { st: 'dun', k: 1, k2: 2 }, vul: { st: 'effen', k: 0, k2: 1, dr: 0, gr: 10 },
    s1: { id: 'leeuw', k: 1, k2: 2, x: 0, y: 0, s: 10, r: 0, m: 0, om: 1, her: 1 }, s2: { id: '', k: 2, k2: 1, x: 0, y: -13, s: 4, r: 0, m: 0, om: 1, her: 1, ach: 0 },
    lint: { st: 'geen', k: 1, k2: 3, bron: 'naam', eigen: '', let: 'blok', y: 0, s: 10 }, tekst: { st: 'geen', k: 1, k2: 3, bron: 'afk', eigen: '', let: 'blok', x: 0, y: 0, s: 10 } };
  var BRONNEN = [['naam', 'Clubnaam'], ['afk', 'Afkorting'], ['jaar', 'Jaar'], ['eigen', 'Eigen tekst']], LANGST = 16;
  /* per laag en veld: een lijst met keuzes, [laagste, hoogste], of een eigen regel */
  function graden(st){ return function(v, t){ return typeof v === 'number' && isFinite(v) ? ((Math.round(v / st) * st) % 360 + 360) % 360 : t; }; }
  function sym(v, t){ return v === '' || (typeof v === 'string' && eigen(SYMBOLEN, v)) ? v : t; }
  /* de tekens die een eigen tekst en een stadionnaam mogen hebben: dezelfde als bij de sponsor. Zo komen er geen tekens, plaatjes of letters uit
     een ander schrift in die het naamfilter niet kan lezen. NFC eerst: een losse e met een accent wordt dan een gewone é */
  function schoon(v, max){ return typeof v === 'string' ? v.slice(0, 400).normalize('NFC').replace(/\s+/g, ' ').replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ &.\-]/g, '').replace(/ {2,}/g, ' ').replace(/^ /, '').slice(0, max) : ''; }
  function regel(v){ return schoon(v, LANGST); }
  var REGELS = { rand: { st: RANDEN, k: [0, 3], k2: [0, 3] }, vul: { st: VULLINGEN, k: [0, 3], k2: [0, 4], dr: graden(45), gr: [5, 20] },
    s1: { id: sym, k: [0, 3], k2: [0, 3], x: [-18, 18], y: [-22, 22], s: [2, 16], r: graden(15), m: [0, 1], om: [0, 2], her: [1, 3] },
    s2: { id: sym, k: [0, 3], k2: [0, 3], x: [-18, 18], y: [-22, 22], s: [2, 16], r: graden(15), m: [0, 1], om: [0, 2], her: [1, 3], ach: [0, 1] },
    lint: { st: LINTEN, k: [0, 3], k2: [0, 3], bron: BRONNEN, eigen: regel, let: LETTERS, y: [-30, 6], s: [7, 13] },
    tekst: { st: TEKSTEN, k: [0, 3], k2: [0, 3], bron: BRONNEN, eigen: regel, let: LETTERS, x: [-14, 14], y: [-20, 20], s: [4, 16] } };
  function vindt(l, id, t){ return typeof id === 'string' && l.some(function(x){ return x[0] === id; }) ? id : t; }
  function waarde(r, v, t){ if (v === undefined) return t; if (typeof r === 'function') return r(v, t); if (typeof r[0] !== 'number') return vindt(r, v, t); v = typeof v === 'number' || typeof v === 'boolean' ? Math.round(+v) : NaN; return v !== v ? t : v < r[0] ? r[0] : v > r[1] ? r[1] : v; }
  function maak(x){ var u = JSON.parse(JSON.stringify(BASIS)); Object.keys(x || {}).forEach(function(k){ if (!eigen(u, k)) return; if (x[k] && typeof x[k] === 'object') Object.assign(u[k], x[k]); else u[k] = x[k]; }); return u; }
  /* de keuring: bouwt een nieuw embleem op uit alleen de bekende velden. Wat er niet in hoort, komt er dus nooit in */
  function ok(e){
    e = e && typeof e === 'object' ? e : {}; var u = { vorm: vindt(VORMEN, e.vorm, BASIS.vorm) };
    Object.keys(REGELS).forEach(function(l){ var x = eigen(e, l) && e[l] && typeof e[l] === 'object' ? e[l] : {}; u[l] = {}; Object.keys(REGELS[l]).forEach(function(v){ u[l][v] = waarde(REGELS[l][v], eigen(x, v) ? x[v] : undefined, BASIS[l][v]); }); });
    return u; }
  /* alleen wat afwijkt: ok(kort(e)) geeft weer precies ok(e) */
  function kort(e){ var v = ok(e), u = {}; if (v.vorm !== BASIS.vorm) u.vorm = v.vorm; Object.keys(REGELS).forEach(function(l){ Object.keys(REGELS[l]).forEach(function(k){ if (v[l][k] !== BASIS[l][k]) (u[l] = u[l] || {})[k] = v[l][k]; }); }); return u; }
  function palOk(p){ var u = []; if (!Array.isArray(p) || p.length !== 4) return null; for (var i = 0; i < 4; i++){ if (!C.kleurOk(p[i])) return null; u.push(p[i].toUpperCase()); } return u; }
  function keur(x){ if (!x || typeof x !== 'object') return null; var p = palOk(x.pal); if (!p) return null; var e = kort(x.e); ['lint', 'tekst'].forEach(function(l){ if (e[l] && e[l].eigen){ e[l].eigen = e[l].eigen.trim(); if (!e[l].eigen) delete e[l].eigen; } }); return x.volg ? { pal: p, volg: 1, e: e } : { pal: p, e: e }; }
  /* wat andere clubs krijgen. t: { naam, afk, jaar } van de server; een tekst die niet in beeld komt, gaat niet mee */
  function uit(x, t){ var k = keur(x); if (!k) return undefined; var v = ok(k.e), u = { p: k.pal, e: k.e }, l; ['lint', 'tekst'].forEach(function(q){ var w = k.e[q]; if (w && w.eigen && (v[q].st === 'geen' || v[q].bron !== 'eigen')){ delete w.eigen; if (v[q].st === 'geen') delete w.bron; if (!Object.keys(w).length) delete k.e[q]; } }); l = [v.lint, v.tekst].filter(function(q){ return q.st !== 'geen'; }); t = t || {};
    if (l.some(function(q){ return q.bron === 'naam'; })) u.n = String(t.naam || ''); if (l.some(function(q){ return q.bron === 'afk'; })) u.a = String(t.afk || ''); if (v.lint.st === 'ring' || l.some(function(q){ return q.bron === 'jaar'; })) u.j = +t.jaar || 0; return u; }
  function woord(l, c){ return l.bron === 'afk' ? c.afk : l.bron === 'jaar' ? String(c.jaar) : l.bron === 'eigen' ? (l.eigen || '') : c.naam; }
  function symLaag(l, pal, klein){
    if (!l.id) return ''; var d = pal[3], omK = Math.abs(hel(pal[l.k]) - hel(d)) < .12 ? (hel(d) > .5 ? INKT : '#FBF6F1') : d, in1 = symbool(l.id, pal[l.k], pal[l.k2], d, klein ? Math.max(1, l.om) : l.om, omK), sc = l.s * .029, u = '';
    function een(x, m, f){ return '<g transform="translate(' + x.toFixed(2) + ' ' + (22.5 + l.y) + ')' + ' rotate(' + (m ? -l.r : l.r) + ') scale(' + ((!!l.m) !== m ? -1 : 1) * sc * (f || 1) + ' ' + sc * (f || 1) + ') translate(-50 -50)">' + in1 + '</g>'; }
    if (l.her === 2){ var a = Math.max(l.s * 1.3, Math.abs(l.x)); return een(20 - a, false) + een(20 + a, true); }
    if (l.her === 3){ var b = l.s * 2.7; return een(20 + l.x - b, false, .8) + een(20 + l.x + b, true, .8) + een(20 + l.x, false); }
    return een(20 + l.x, false);
  }
  /* o: { club: {naam, afk, jaar}, titels, ster: {st, kl}, kader: vast tekenvlak voor de tekentafel, wit: buitenrandje, label, zonder: [lagen] } */
  function svg(e, pal, maat, o){
    o = o || {}; e = ok(e); var club = o.club || { naam: '', afk: '', jaar: '' }, stand = o.ster || {}, id = 'em' + (++nr), v = VORMEN.filter(function(x){ return x[0] === e.vorm; })[0][3], klein = (maat || 0) < 44 && !o.kader && !o.vol, weg = o.zonder || [];
    function aan(l){ return weg.indexOf(l) < 0; }
    var B = 23, r = e.rand, w = { geen: 0, dun: 1.7, breed: 3.4, dubbel: 1.8, stiksel: 2.2, geblokt: 3, touw: 1.4, studs: 3 }[r.st], k = pal[r.k], k2 = pal[r.k2], d = pal[3], lijn = hel(d) > .55 ? INKT : d;
    function stk(kl, br, x){ return '<path d="' + v + '" fill="none" stroke="' + kl + '" stroke-width="' + br + '" stroke-linejoin="round"' + (x || '') + '/>'; }
    var rs = '';
    if (r.st !== 'geen' && aan('rand')){
      if (r.st === 'dubbel') rs += stk(lijn, 9.4) + stk(k2, 8.2) + stk(lijn, 5) + stk(k, 3.8);
      else if (r.st === 'stiksel') rs += stk(k2, 7.6, ' stroke-dasharray="2.200 1.500"') + stk(pal[e.vul.k], 6.4) + stk(lijn, 5.2) + stk(k, 4.2);
      else if (r.st === 'geblokt') rs += stk(lijn, 7.2) + stk(k, 6.1) + stk(k2, 6.1, ' stroke-dasharray="3 3"');
      else if (r.st === 'touw') rs += '<g stroke-linecap="round">' + stk(lijn, 8.4, ' stroke-dasharray="0 4.030"') + stk(k, 7, ' stroke-dasharray="0 4.030"') + '</g>' + stk(k, 3.4);
      else if (r.st === 'studs') rs += stk(k2, 9.6) + stk(pal[e.vul.k], 8.2) + stk(lijn, 6) + stk(k, 5);
      else rs += stk(lijn, (w + .55) * 2) + stk(k, w * 2);
      rs += stk('#FFFFFF', 1.4, ' stroke-opacity=".22"');
    }
    var f = e.vul, vs = aan('vul') ? '<g transform="rotate(' + f.dr + ' 20 23) translate(20 23) scale(' + f.gr / 10 + ') translate(-20 -23)">' + vulling(f.st, f.k2 === 4 ? tint(pal[f.k]) : pal[f.k2]) + '</g>' : '';
    var L = e.lint, lt = woord(L, club), ls = '', ring = '';
    if (L.st !== 'geen' && !klein && aan('lint')){
      var lk = pal[L.k], lo = pal[L.k2], sch = L.s / 10, don = meng(lk, INKT, .32);
      if (L.st === 'ring'){
        var R1 = (e.vorm === 'rond' ? 16.7 : 15.2) * sch, br = 5 * sch, R0 = R1 - br, mid = (R1 + R0) / 2, jr = L.bron !== 'jaar';
        ring = '<g transform="translate(0 ' + L.y + ')"><circle cx="20" cy="' + B + '" r="' + R1 + '" fill="' + lk + '" stroke="' + lijn + '" stroke-width=".7"/><circle cx="20" cy="' + B + '" r="' + R0 + '" fill="' + pal[f.k] + '" stroke="' + lijn + '" stroke-width=".7"/>' +
          letters(lt, L.let, function(z){ var q = mid - z, h = .55; return 'M' + (20 - Math.cos(h) * q).toFixed(2) + ' ' + (B + Math.sin(h) * q).toFixed(2) + 'A' + q.toFixed(2) + ' ' + q.toFixed(2) + ' 0 1 1 ' + (20 + Math.cos(h) * q).toFixed(2) + ' ' + (B + Math.sin(h) * q).toFixed(2); }, id + 'l', mid * 3.9, br * .62, lo) +
          (jr && club.jaar ? '<text x="20" y="' + (B + mid + br * .17).toFixed(2) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="' + (br * .5).toFixed(2) + '" fill="' + lo + '">' + esc(club.jaar) + '</text>' : '') +
          [-1, 1].map(function(z){ return '<path transform="translate(' + (20 + z * Math.cos(.72) * mid).toFixed(2) + ' ' + (B + Math.sin(.72) * mid).toFixed(2) + ') scale(' + .13 * sch + ')" d="M0-6.500 1.530-2.100 6.180-2.010 2.470.8 3.820 5.260 0 2.600-3.820 5.260-2.470.8-6.180-2.010-1.530-2.100z" fill="' + lo + '"/>'; }).join('') + '</g>';
      } else {
        var q = ' stroke="' + lijn + '" stroke-width=".8" stroke-linejoin="round"', bd, st;
        if (L.st === 'banderol') bd = ['M2 38.500-5.500 36.300-3.200 39.900-6.300 43.300 5 45.600V40z', 'M2.200 33Q20 38.200 37.800 33V41.200Q20 46.400 2.200 41.200z', 'M2.200 41.200 5 45.600 5 41.950z', function(z){ return 'M3.200 ' + (37.4 + z).toFixed(2) + 'Q20 ' + (42.3 + z).toFixed(2) + ' 36.800 ' + (37.4 + z).toFixed(2); }];
        else if (L.st === 'boog') bd = ['M2 35-5.500 37.200-3.200 40.200-6.300 44 5 42V38z', 'M2.200 41.200Q20 32 37.800 41.200V33Q20 23.800 2.200 33z', 'M2.200 41.200 5 45 5 39.850z', function(z){ return 'M3.200 ' + (36.7 + z).toFixed(2) + 'Q20 ' + (28.2 + z).toFixed(2) + ' 36.800 ' + (36.7 + z).toFixed(2); }];
        else if (L.st === 'recht') bd = ['M4 36H-5.500L-3.200 40-5.500 44H5z', 'M1.500 33.200H38.500V41.200H1.500z', 'M1.500 41.200 5 44V41.200z', function(z){ return 'M2.500 ' + (37.2 + z).toFixed(2) + 'H37.500'; }];
        else bd = ['', 'M4.500 33.200H35.500L38 37.200 35.500 41.200H4.500L2 37.200z', '', function(z){ return 'M3 ' + (37.2 + z).toFixed(2) + 'H37'; }];
        st = bd[0] ? '<path d="' + bd[0] + '" fill="' + meng(lk, INKT, .16) + '"' + q + '/><path d="' + bd[2] + '" fill="' + don + '"' + q + '/>' : '';
        ls = '<g transform="translate(20 ' + (37.2 + L.y) + ') scale(' + sch + ') translate(-20 -37.200)">' + st + (st ? '<g transform="translate(40 0) scale(-1 1)">' + st + '</g>' : '') + '<path d="' + bd[1] + '" fill="' + lk + '"' + q + '/>' +
          letters(lt, L.let, bd[3], id + 'l', L.st === 'plaat' ? 29 : 32, 5.1, lo) + '</g>';
      }
    }
    var T = e.tekst, ts = '', tt = woord(T, club);
    if (T.st !== 'geen' && tt && aan('tekst')){ var th = 11, tb = 30, bo = T.st === 'op' ? -6 : T.st === 'neer' ? 6 : 0;
      ts = '<g transform="translate(' + (20 + T.x) + ' ' + (22.5 + T.y) + ') scale(' + T.s / 10 + ')">' + letters(tt, T.let, function(z){ return bo ? 'M-22 ' + (z - bo * .55).toFixed(2) + 'Q0 ' + (z + bo * 1.45).toFixed(2) + ' 22 ' + (z - bo * .55).toFixed(2) : 'M-22 ' + z.toFixed(2) + 'H22'; }, id + 't', tb, th, pal[T.k], T.k === T.k2 ? '' : pal[T.k2]) + '</g>'; }
    var sterren = '', n = o.titels || 0;
    if (stand.st !== 'uit' && n && !klein && aan('ster')){ var kl = { goud: '#D4A93A', zilver: '#C9CED8', wit: '#FBF6F1', club: pal[2] }[stand.kl] || '#D4A93A';
      var gr = o.sterM || 1; function ster(x, y, m, r){ m *= gr; return '<g transform="translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + (r || 0) + ') scale(' + m + ')"><path d="M0-6.500 1.900-2.300 6.180-2.010 2.900.95 3.820 5.260 0 2.900-3.820 5.260-2.900.95-6.180-2.010-1.900-2.300z" fill="' + kl + '" stroke="' + INKT + '" stroke-width="1.700" stroke-linejoin="round" paint-order="stroke"/><path d="M0-6.500V.3L-6.180-2.010-1.900-2.300z" fill="#FFFFFF" opacity=".4"/></g>'; }
      if (n > 5) sterren = ster(20, -4.6, .78) + '<text x="20" y="-2.900" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="4.200" fill="' + INKT + '">' + n + '</text>';
      else for (var i = 0; i < n; i++){ var z = i - (n - 1) / 2; sterren += stand.st !== 'rij' ? ster(20 + 30 * Math.sin(z * .24 * gr), 26.5 - (gr - 1) * 3 - 30 * Math.cos(z * .24 * gr), .5, z * 13.7 * gr) : ster(20 + z * 7.4 * gr, -3.4 - (gr - 1) * 3, .5); } }
    var tail = ls && L.st !== 'plaat', vb = o.kader ? '-9 -10 58 62' : (tail ? '-7' : '-1.8') + ' ' + (sterren ? (o.sterM > 1 ? '-14.500' : '-10.500') : '-1.400') + ' ' + (tail ? 54 : 43.6) + ' ' + (sterren ? (o.sterM > 1 ? 62 : 58) : 48.9), d4 = vb.split(' ');
    var los = function(x, l){ return o.pak ? '<g data-laag="' + l + '" class="pak">' + x + '</g>' : x; };
    return '<svg viewBox="' + vb + '" width="' + maat + '" height="' + Math.round(maat * d4[3] / d4[2]) + '"' + (o.label ? ' role="img" aria-label="' + (o.labelHtml ? o.label : esc(o.label)) + '"' : ' aria-hidden="true"') + '><defs><clipPath id="' + id + '"><path d="' + v + '"/></clipPath></defs>' +
      (o.wit ? '<g fill="' + o.wit + '" stroke="' + o.wit + '" stroke-width="3.400" stroke-linejoin="round"><path d="' + v + '"/></g>' : '') +
      '<path d="' + v + '" fill="none" stroke="' + lijn + '" stroke-width="1.700" stroke-linejoin="round"/><g clip-path="url(#' + id + ')"><path d="' + v + '" fill="' + pal[f.k] + '"/>' + vs +
      '<path d="M20-5H45V50H20z" fill="' + INKT + '" opacity=".07"/>' + rs + '</g>' + los(ring, 'lint') +
      (e.s2.ach && aan('s2') ? los(symLaag(e.s2, pal, klein), 's2') : '') + (aan('s1') ? los(symLaag(e.s1, pal, klein), 's1') : '') + (!e.s2.ach && aan('s2') && !(klein && e.s2.s < 5) ? los(symLaag(e.s2, pal, klein), 's2') : '') +
      los(ls, 'lint') + los(ts, 'tekst') + los(sterren, 'ster') + '</svg>';
  }
  function prijs(k){ var a = String(k).split(':'), t = { v: VORMEN, r: RANDEN, l: VULLINGEN, b: LINTEN, t: LETTERS }[a[0]]; if (a[0] === 's') return eigen(SYMBOLEN, a[1]) ? SYMBOLEN[a[1]][2] : 0; var x = t && t.filter(function(y){ return y[0] === a[1]; })[0]; return x ? x[2] : 0; }
  /* zestien keuzes om mee te beginnen; elk ontwerp is daarna helemaal aan te passen */
  var START = [
    ['Trots', { vorm: 'schild', rand: { st: 'breed' }, vul: { st: 'helft', k2: 4 }, s1: { id: 'leeuw', y: -2, s: 8 }, lint: { st: 'banderol' } }],
    ['Clubster', { vorm: 'rond', rand: { st: 'dun' }, vul: { st: 'effen' }, s1: { id: 'ster', s: 6, k: 2, k2: 1 }, lint: { st: 'ring' } }],
    ['Aftrap', { vorm: 'schild', rand: { st: 'dun' }, vul: { st: 'helft', k2: 2 }, s1: { id: 'bal', s: 8, y: -1, k: 1, k2: 3 } }],
    ['Koningsleeuw', { vorm: 'schild', rand: { st: 'dubbel' }, vul: { st: 'stralen', k2: 4 }, s1: { id: 'leeuw', y: -2, s: 8 }, lint: { st: 'banderol' } }],
    ['Clubring', { vorm: 'rond', rand: { st: 'dun', k: 2 }, s1: { id: 'arend', s: 6 }, lint: { st: 'ring' } }],
    ['Valkenschild', { vorm: 'vleugel', rand: { st: 'breed' }, vul: { st: 'kop', k: 0, k2: 2 }, s1: { id: 'adelaar', y: 3, s: 10 } }],
    ['Zuidpool', { vorm: 'spits', rand: { st: 'studs' }, vul: { st: 'chevron', k2: 3 }, s1: { id: 'wolf', y: -1, s: 9, k2: 2 } }],
    ['Havenclub', { vorm: 'rond', rand: { st: 'touw' }, vul: { st: 'golven', k2: 4, gr: 10 }, s1: { id: 'anker', s: 9, k: 1, y: -1 } }],
    ['Molenwijk', { vorm: 'wapen', rand: { st: 'dun' }, vul: { st: 'baan', k2: 2 }, s1: { id: 'molen', y: -2, s: 10 }, lint: { st: 'recht' } }],
    ['Kampioen', { vorm: 'burcht', rand: { st: 'stiksel' }, vul: { st: 'helft', k2: 3 }, s1: { id: 'bal', s: 7, y: 3 }, s2: { id: 'kroon', y: -9, s: 4 } }],
    ['Stierkracht', { vorm: 'tand', rand: { st: 'dun', k: 2 }, s1: { id: 'stier', s: 9, k: 1, k2: 2 } }],
    ['Lauweren', { vorm: 'schild', rand: { st: 'breed', k: 1 }, s1: { id: 'ster', s: 5, k: 2 }, s2: { id: 'lauwer', s: 10, y: 0, k: 1, k2: 2, ach: 1 } }],
    ['Geblokt', { vorm: 'blok', rand: { st: 'dun' }, vul: { st: 'blokken', k2: 1 }, s1: { id: 'vlam', s: 9, k: 2, k2: 1, om: 2 } }],
    ['Letters', { vorm: 'zeshoek', rand: { st: 'dubbel' }, vul: { st: 'punt', k2: 3 }, s1: { id: '' }, tekst: { st: 'recht', y: 2, s: 11, let: 'college' }, s2: { id: 'ster', y: -13, s: 3, her: 3 } }],
    ['Vleugels', { vorm: 'ovaal', rand: { st: 'geblokt', k2: 0 }, s1: { id: 'bliksem', s: 8, k: 2 }, s2: { id: 'kompaan', s: 11, y: 0, k: 1, k2: 2, ach: 1 } }]
  ];
  /* een oud logo als lagen: alleen als beginpunt; het oude logo zelf blijft staan tot je opslaat */
  function vanOud(c){ var d = C.vormDelen(c.vorm), VM = { punt: 'spits', rondkroon: 'kroon' }, LM = { band: 'baan', schuin: 'baan', rand: 'effen', ring: 'effen', sterren: 'effen', lauwer: 'effen' };
    var NW = { kopleeuw: 'leeuw', kopwolf: 'wolf', kopstier: 'stier', kopuil: 'uil', kophert: 'hert', kopbeer: 'beer', kopvos: 'vos', arend: 'adelaar' };
    return maak({ vorm: VM[d.vorm] || d.vorm, rand: { st: d.vul === 'rand' ? 'dubbel' : 'breed' }, vul: { st: LM[d.vul] || d.vul, dr: d.vul === 'schuin' ? 315 : 0 }, s1: { k2: 0, om: 0, id: SYMBOLEN['o_' + c.logo] ? 'o_' + c.logo : NW[c.logo] || 'ster', s: d.extra === 'naamring' ? 6 : 8 }, lint: { st: d.extra === 'naamring' ? 'ring' : d.extra ? 'banderol' : 'geen' } }); }

  /* ---------- bezit en prijzen: dezelfde rekensom in de pagina en op de server ----------
     Een onderdeel van een embleem heeft een eigen sleutel met e: ervoor (e:s:wolf), los van de sleutels van het oude logo (s:kopwolf). */
  var GELIJK = { 's:leeuw': 's:kopleeuw', 's:wolf': 's:kopwolf', 's:stier': 's:kopstier', 's:uil': 's:kopuil', 's:hert': 's:kophert', 's:beer': 's:kopbeer', 's:vos': 's:kopvos', 's:adelaar': 's:arend', 's:toren': 's:burchttoren', 'v:spits': 'v:punt', 'v:kroon': 'v:rondkroon', 'l:baan': 'l:band', 'r:dubbel': 'l:rand', 's:lauwer': 'l:lauwer' };
  /* wat een club al kocht, telt mee voor het onderdeel dat erop lijkt. Andersom niet */
  function heeft(bezit, s){ bezit = bezit || []; if (bezit.indexOf(s) >= 0) return true; if (s.slice(0, 2) !== 'e:') return false; var k = s.slice(2); return /^[vls]:/.test(k) && bezit.indexOf(k.replace('s:o_', 's:')) >= 0 || eigen(GELIJK, k) && bezit.indexOf(GELIJK[k]) >= 0 || k === 'l:baan' && bezit.indexOf('l:schuin') >= 0; }
  function delen(e){ e = ok(e); var l = ['e:v:' + e.vorm, 'e:r:' + e.rand.st, 'e:l:' + e.vul.st, 'e:b:' + e.lint.st]; if (e.s1.id) l.push('e:s:' + e.s1.id); if (e.s2.id) l.push('e:s:' + e.s2.id); if (e.lint.st !== 'geen') l.push('e:t:' + e.lint.let); if (e.tekst.st !== 'geen') l.push('e:t:' + e.tekst.let); return l; }
  var oudPrijs = C.uiterlijkPrijs, oudSterOk = C.sterOk, oudLogoSvg = C.logoSvg;
  function uiterlijkPrijs(k){ return String(k || '').slice(0, 2) === 'e:' ? prijs(String(k).slice(2)) : oudPrijs(k); }
  /* alles wat een ontwerp gebruikt. x: { tenues, embleem: { e } of null, sponsor, logo, vorm, letters }. Met een embleem telt het oude logo niet mee */
  function kledingDelen(x){
    var l = C.tenueDelen(x.tenues); if (x.embleem) l = l.concat(delen(x.embleem.e)); else if (x.logo || x.vorm){ var d = C.vormDelen(x.vorm); l.push('v:' + d.vorm, 'l:' + d.vul); if (!C.lettersOk(x.letters)) l.push('s:' + C.logoOk(x.logo)); }
    if (C.sponsorOk(x.sponsor)) l.push('b:sponsor'); return l.filter(function(k, i){ return l.indexOf(k) === i; }); }
  /* wat een club nu al draagt, kost nooit iets: ook niet als het niet in club.bezit staat (het logo van de start was gratis). Het oude logo hoort
     er altijd bij, ook als er nu een embleem is: terug naar je oude logo is gratis */
  function clubDraagt(c){ var x = { tenues: C.tenues(c), embleem: null, sponsor: c.sponsor, logo: c.logo, vorm: c.vorm, letters: c.letters }, l = kledingDelen(x); return c.embleem ? l.concat(delen(c.embleem.e)) : l; }
  /* ook wat je draagt telt mee voor het onderdeel dat erop lijkt: je logo omzetten in lagen kost niets */
  function kledingKosten(x, bezit, draagt){ var alles = (bezit || []).concat(draagt || []), wat = kledingDelen(x).filter(function(k){ return uiterlijkPrijs(k) > 0 && !heeft(alles, k); }); return { som: wat.reduce(function(a, k){ return a + uiterlijkPrijs(k); }, 0), wat: wat }; }

  /* ---------- een tekenfunctie voor overal ---------- */
  /* zonder embleem precies logoSvg, met dezelfde gegevens als altijd. opties: { label: al veilig gemaakte tekst, vol: ook klein met lint en letters } */
  function clubLogo(c, maat, o){
    var m = c && c.emb, p = m && palOk(m.p); o = o || {};
    if (!p) return oudLogoSvg(c.logo, c.k1, c.k2, maat, o.label || '', c.vorm, c.letters);
    return svg(m.e, p, maat, { club: { naam: m.n || '', afk: m.a || '', jaar: m.j || '' }, label: o.label || '', labelHtml: true, vol: o.vol });
  }
  /* het logo binnen een andere tekening (op het shirt) */
  function logoOp(lg, x, y, maat){ return lg ? clubLogo(lg, maat).replace(/^<svg\b/, '<svg x="' + x + '" y="' + y + '"').replace(/ role="img"/, '').replace(/ aria-label="[^"]*"/, '') : ''; }

  /* ---------- titelsterren: 'uit' kan nu ook ---------- */
  function sterOk(s){ var u = oudSterOk(s); if (s && s.st === 'uit') u.st = 'uit'; return u; }
  function sterVoor(c){ var k = sterOk(c && c.ster); return { st: k.st, kl: k.kl, l: k.st === 'uit' ? [] : C.sterAlle(c).filter(function(x){ return k.nee.indexOf(x.c) < 0; }).map(function(x){ return x.t; }) }; }

  /* ---------- teksten ---------- */
  /* Een scheldwoord vast aan een gewoon woord komt langs een gewoon filter. Drie stappen: haal clubwoorden, winkelwoorden en cijfers weg en keur wat
     overblijft; kijk of een woord begint of eindigt met de twee kortste scheldwoorden, met namen als Kutaisi en Korkut als uitzondering; en
     kijk naar een sterretje of een v op de plek van de klinker. Een filter vangt nooit alles: beheer kan elke tekst ook zelf weghalen.
     vies: het naamfilter */
  var LANGWOORD = /(voetbalvereniging|voetbalclub|sportvereniging|sportclub|vereniging|voetbal|supporters?|elftal|ploeg|stadion|stad|sports?|velden|veld|fans?|clubs?|united|boys|girls|teams?|city|town|bakkerij|bakkers?|slagerij|slagers?|garage|shirts?|pizzeria|pizza|winkel|shop|cafe|arena|school|meester|juf)/g, KORTWOORD = /(fc|sc|sv|vv)/g;
  var NAAM = /^(kutai|kutay|kutah|kutlay|kutlu$|kutlu(ay|can|er|han|g|k|s)|kutno$|kutina|kutuz|kutub|kutsal|kuttner|lula$|lulu|lulea$|lulworth|lullab|lully|lulzim|lulj)|^(kor|tur|bar|boz|or|ur|a)kut$/;
  function clubVies(t, vies){
    t = String(t || ''); if (vies(t)) return true;
    var k = t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o'), z = k.replace(LANGWOORD, ' '), c = z.replace(/\d+/g, ' ');
    if ([k, z, c, c.replace(KORTWOORD, ' ')].some(function(x){ return !!vies(x); })) return true;
    if (/(^|[^a-z])(k[*#_%?!]+t|l[*#_%?!]+l)([^a-z]|$)/.test(k)) return true;
    return [k, c.replace(KORTWOORD, ' ')].some(function(x){ return x.split(/[^a-z]+/).some(function(w){ w = w.replace(/(.)\1{2,}/g, '$1'); return w === 'kvt' || w === 'lvl' || /^(kut|lul)|(kut|lul)$/.test(w) && !NAAM.test(w); }); });
  }
  /* de afkorting van een club: eigen letters, anders de eerste letters van de naam. Komt daar een lelijk woord uit, dan de eerste letters van het eerste woord */
  function afkVan(naam, letters, vies){
    var l = C.lettersOk(letters), d = String(naam || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z ]/g, ' ').trim().split(/\s+/).filter(Boolean), a, i, mis = function(x){ return !x || !!(vies && vies(x)); };
    if (l && !mis(l)) return l; if (!d.length) return 'FC'; var los = d[d.length - 1];
    a = d.map(function(w, j){ return j === 0 && w.length <= 3 && d.length > 1 ? w : w[0]; }).join('').slice(0, 3); if (d.length === 1 || a.length < 2) a = los.slice(0, 3);
    if (!mis(a)) return a; for (i = 3; i > 0; i--) if (!mis(los.slice(0, i))) return los.slice(0, i); return 'FC'; }

  /* ---------- het voorbeeld bij de aankondiging ----------
     Drie tenues en een embleem in de kleuren van de club. Voor het updatevenster, de roadmap in het spel en clubbaas-updates.html */
  function atelierBeeld(k1, k2){
    k1 = C.kleurOk(k1) ? k1 : '#204ECF'; k2 = C.kleurOk(k2) ? k2 : '#FBF6F1'; if (C.kleurAfstand(k1, k2) < .2) k2 = hel(k1) > .55 ? INKT : '#FBF6F1';
    var k3 = ['#EA9836', '#F26749', '#83A5F2'].filter(function(k){ return C.kleurAfstand(k, k1) > .2 && C.kleurAfstand(k, k2) > .2; })[0] || '#EA9836';
    function t(p, x){ return C.tenueSvg(C.tenue(Object.assign({ k1: k1, k2: k2, k3: k3, patroon: p, mouw: k1, kraag: k2, boord: k2, broek: k2, sok: k1, sokband: k2 }, x)), 92, { heel: true }); }
    return '<div class="cb-atelierbeeld" role="img" aria-label="Voorbeelden uit het Clubatelier: een embleem met een molen en drie tenues in je clubkleuren">' +
      svg(maak({ vorm: 'wapen', vul: { st: 'golven', k2: 4 }, s1: { id: 'molen', s: 9, y: -1, k: 1, k2: 2 } }), [k1, k2, k3, INKT], 104, {}) +
      t('delfts', { schaal: 80 }) + t('hoogte', { mouwPat: 'baan', mouwK: k3, hals: 'v', kraag: k3, boord: k3 }) + t('vleugels', { hals: 'opstaand', broek: k1, sok: k2, sokband: k1 }) + '</div>';
  }

  Object.assign(C, { atelierBeeld: atelierBeeld, clubLogo: clubLogo, logoOp: logoOp, uiterlijkPrijs: uiterlijkPrijs, uiterlijkHeeft: heeft, kledingDelen: kledingDelen, clubDraagt: clubDraagt, kledingKosten: kledingKosten, sterOk: sterOk, sterVoor: sterVoor, clubVies: clubVies, afkVan: afkVan });
  g.EMBLEEM = C.EMBLEEM = { BASIS: BASIS, BRONNEN: BRONNEN, LANGST: LANGST, svg: svg, ok: ok, maak: maak, kort: kort, keur: keur, uit: uit, palOk: palOk, regel: regel, schoon: schoon, delen: delen, prijs: prijs, symbool: symbool, meng: meng, tint: tint, vanOud: vanOud, VORMEN: VORMEN, RANDEN: RANDEN, VULLINGEN: VULLINGEN, LINTEN: LINTEN, TEKSTEN: TEKSTEN, LETTERS: LETTERS, SYMBOLEN: SYMBOLEN, GROEPEN: GROEPEN, START: START, INKT: INKT };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.EMBLEEM;
