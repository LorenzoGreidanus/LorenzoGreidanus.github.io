/* CLUBBAAS, (2.1) DE TENUES VAN HET ATELIER. Breidt clubbaas-data.js uit; laden direct na dat bestand, op elke pagina die Clubbaas-shirts
   tekent en op de server.
     Nieuw: achttien patronen, een derde kleur, grootte en draaiing van het patroon, mouwen, stof, broek, sokken, schoenen, twee halzen,
     vier nummerstijlen, en de plek van embleem, sponsor en nummer.
   Afspraken:
     1. Een tenue zonder nieuwe velden gaat naar de tekenaar in clubbaas-data.js zelf. Een bestaande club ziet er dus precies uit zoals altijd.
     2. C.tenue bewaart een nieuw veld alleen als het afwijkt van TENUESTD. Een club die niets doet, wordt geen byte groter.
     3. C.PATRONEN, C.HALZEN en C.NRSTIJLEN blijven de oude lijsten: het oude scherm en de computerclubs lezen die. De nieuwe staan
        achteraan in C.PATRONENALLE, C.HALZENALLE en C.NRSTIJLENALLE.
   Hier komt nooit svg van een leerling in: alles is een keuze uit een lijst, een heel getal of een kleur. */
(function(g){
  'use strict';
  var C = g.CLUBBAAS; if (!C || C.tenueX) return;
  var OUD = { tenue: C.tenue, tenues: C.tenues, tenueSvg: C.tenueSvg, gezichtTenue: C.gezichtTenue, uiterlijkPrijs: C.uiterlijkPrijs, stoelenOk: C.stoelenOk }, INKT = '#14224C', ROOM = '#FBF6F1', nr = 0;
  /* een oud clubbaas-data.js uit de cache geeft de losse patronen niet: dan is het shirt voor een keer effen, in plaats van een fout */
  if (!C.patroonSvg) C.patroonSvg = function(){ return ''; };
  if (!C.symboolSvg) C.symboolSvg = function(){ return ''; };
  function f(x){ return Math.round(x * 100) / 100; }
  function toeval(z){ return function(){ z = (z * 16807) % 2147483647; return (z - 1) / 2147483646; }; }
  function heeft(l, id){ return l.some(function(x){ return x[0] === id; }); }
  function prijsUit(l, id){ var x = l.filter(function(y){ return y[0] === id; })[0]; return x ? x[2] : 0; }

  /* ---------- de lijsten: [id, naam, prijs] ---------- */
  var NIEUW = [['delfts', 'Delfts blauw', 250], ['gevels', 'Gracht', 250], ['tulpen', 'Tulpen', 250], ['noors', 'Kersttrui', 250], ['hoogte', 'Hoogtelijnen', 250], ['scherven', 'Scherven', 200], ['kwast', 'Kwaststrepen', 250], ['jaren90', 'Jaren negentig', 250], ['zonsopgang', 'Zonsopgang', 200],
    ['honing', 'Honingraat', 200], ['vleugels', 'Vleugels', 200], ['camo', 'Vlekken', 200], ['drieluik', 'Drieluik', 150], ['argyle', 'Ruiten met draad', 200], ['visgraat', 'Visgraat', 150], ['schubben', 'Schubben', 200], ['confetti', 'Confetti', 200], ['bergen', 'Bergen', 200]];
  var NHALS = [['opstaand', 'Opstaand', 80], ['boot', 'Boothals', 0]], NNR = [['smal', 'Smal', 80], ['dubbel', 'Dubbele rand', 120], ['schaduw', 'Schaduw', 120], ['open', 'Open', 120]];
  var MOUWPAT = [['effen', 'Effen', 0], ['baan', 'Baan', 60], ['dubbel', 'Dubbele baan', 60], ['ringen', 'Ringen', 60], ['punt', 'Punt', 80], ['shirt', 'Zoals je shirt', 0]];
  var STOFFEN = [[0, 'Sportgaas', 0], [1, 'Satijn', 100], [2, 'Ribstof', 100], [3, 'Katoen', 100]];
  var BROEKPAT = [['effen', 'Geen', 0], ['bies', 'Bies', 0], ['dubbel', 'Dubbele bies', 0], ['vleug', 'Vleugel', 0], ['zoom', 'Gekleurde zoom', 0]];
  var SOKPAT = [['effen', 'Geen', 0], ['banden', 'Banden', 0], ['ringen', 'Ringen', 0], ['top', 'Brede band', 0], ['blok', 'Geblokt', 0], ['streep', 'Streep', 0]];
  var PATRONENALLE = C.PATRONEN.concat(NIEUW), HALZENALLE = C.HALZEN.concat(NHALS), NRSTIJLENALLE = C.NRSTIJLEN.concat(NNR);
  var DERDE = ['delfts', 'gevels', 'tulpen', 'noors', 'hoogte', 'scherven', 'kwast', 'jaren90', 'zonsopgang', 'honing', 'vleugels', 'camo', 'drieluik', 'argyle', 'confetti', 'bergen'];
  var SPEELS = ['golf', 'ster', 'wimpels', 'zigzag', 'stippen', 'pixels', 'bliksem', 'pompebled', 'pompstrepen', 'verloop', 'ruit', 'blokken'];

  /* ---------- wat bewaard wordt ---------- */
  /* de standaard: precies wat tenueSvg altijd al tekende. Verander hier nooit iets: wat gelijk is aan de standaard, staat niet in de opslag */
  var TENUESTD = { k3: '#EA9836', schaal: 100, draai: 0, mouwPat: 'effen', mouwK: '', stof: 0, bies: false, biesK: '#EA9836', broekPat: 'bies', broekK: '', sokPat: 'banden', schoen: INKT, schoenK: '',
    logoX: 79, logoY: 38, logoM: 8, spY: 61, spVlak: false, spVlakK: '', spK: '', nrX: 60, nrY: 88, nrMaat: 100, nrK: '', nrUit: false, nrRand: false };
  var KLEURV = ['k3', 'mouwK', 'biesK', 'broekK', 'schoen', 'schoenK', 'spVlakK', 'spK', 'nrK'], AANV = ['bies', 'spVlak', 'nrUit', 'nrRand'];
  var MAAT = { schaal: [50, 200], draai: [-90, 90], logoX: [40, 80], logoY: [32, 90], logoM: [5, 13], spY: [48, 100], nrX: [40, 80], nrY: [40, 106], nrMaat: [60, 130] };
  var KEUS = { mouwPat: MOUWPAT, broekPat: BROEKPAT, sokPat: SOKPAT };
  /* de nieuwe velden van een tenue die afwijken van de standaard, nagekeken en begrensd. Al het andere valt weg */
  function extraVan(x){
    var u = {}; if (!x || typeof x !== 'object') return u;
    KLEURV.forEach(function(k){ if (C.kleurOk(x[k]) && x[k].toUpperCase() !== TENUESTD[k]) u[k] = x[k].toUpperCase(); });
    Object.keys(MAAT).forEach(function(k){ if (typeof x[k] !== 'number' || !isFinite(x[k])) return; var v = Math.max(MAAT[k][0], Math.min(MAAT[k][1], Math.round(x[k]))); if (v !== TENUESTD[k]) u[k] = v; });
    Object.keys(KEUS).forEach(function(k){ if (typeof x[k] === 'string' && x[k] !== TENUESTD[k] && heeft(KEUS[k], x[k])) u[k] = x[k]; });
    AANV.forEach(function(k){ if (x[k] === true) u[k] = true; });
    if (x.stof === 1 || x.stof === 2 || x.stof === 3) u.stof = x.stof;
    return u;
  }
  function tenue(x, basis){
    var r = OUD.tenue(x, basis); x = x || {}; basis = basis || {};
    if (heeft(NIEUW, x.patroon || basis.patroon)) r.patroon = x.patroon || basis.patroon;
    if (heeft(NHALS, x.hals || basis.hals)) r.hals = x.hals || basis.hals;
    if (heeft(NNR, x.nrStijl)) r.nrStijl = x.nrStijl;
    return Object.assign(r, extraVan(x));
  }
  /* staat er iets in wat het spel van voor 2.1 niet kent? */
  function isNieuw(k){ return !!k && (heeft(NIEUW, k.patroon) || heeft(NHALS, k.hals) || heeft(NNR, k.nrStijl) || Object.keys(extraVan(k)).length > 0); }
  /* alleen de velden van voor 2.1 */
  function tenueKaal(x, basis){ return OUD.tenue(x, basis); }
  function volledig(x){ return Object.assign({}, TENUESTD, tenue(x)); }
  /* wat een gezichtje van een andere club nodig heeft naast twee kleuren en een patroon: { t, u, k } (thuis, uit, keeper) */
  function pxVan(tn){
    var uit = {}, iets = false;
    [['t', 'thuis'], ['u', 'uit'], ['k', 'keeper']].forEach(function(w){ var k = tn[w[1]], e = extraVan(k), o = {}; if (k.patroon === 'effen') return;
      if (e.k3 && DERDE.indexOf(k.patroon) >= 0) o.k3 = e.k3; if (e.schaal) o.schaal = e.schaal; if (e.draai) o.draai = e.draai; if (Object.keys(o).length){ uit[w[0]] = o; iets = true; } });
    return iets ? uit : undefined;
  }
  function px(c, w){ var o = c && c.px && c.px[w], e = extraVan(o), u = {}; ['k3', 'schaal', 'draai'].forEach(function(k){ if (e[k] !== undefined) u[k] = e[k]; }); return u; }
  function tenues(c){
    var tn = (c && c.tenues) || {};
    return { thuis: tenue(tn.thuis || px(c, 't'), { k1: c.k1, k2: c.k2, patroon: c.patroon, broek: c.k2 }),
      uit: tenue(tn.uit, { k1: c.k2 === ROOM ? ROOM : c.k2, k2: c.k1, patroon: 'effen', broek: c.k1 }),
      keeper: tenue(tn.keeper, { k1: '#F2D649', k2: INKT, patroon: 'effen', broek: INKT }) };
  }

  /* ---------- de patronen ---------- */
  function tegel(b, h, inhoud){ return { b: b, h: h, i: inhoud }; }
  /* wat zich herhaalt: een tegel. Ook de oude strepen, blokken en golven: die gebruiken de tegel pas als je ze groter maakt of draait */
  var TEGELS = {
    argyle: function(k2, k3){ return tegel(27, 39, '<g transform="scale(.3)"><path d="M45 0 90 65 45 130 0 65z" fill="' + k2 + '"/><path d="M0 0 90 130M90 0 0 130" stroke="' + k3 + '" stroke-width="3" stroke-dasharray="7 5"/></g>'); },
    schubben: function(k2, k3){ return tegel(18, 18, '<g transform="scale(.3)"><path d="M0 0a30 30 0 0 0 60 0M-30 30a30 30 0 0 0 60 0M30 30a30 30 0 0 0 60 0" fill="none" stroke="' + k2 + '" stroke-width="7"/></g>'); },
    visgraat: function(k2, k3){ return tegel(18, 10.2, '<g transform="scale(.3)"><path d="M0 0 30 30V46L0 16zM60 0 30 30V46L60 16zM0-34 30-4V12L0-18zM60-34 30-4V12L60-18z" fill="' + k2 + '"/></g>'); },
    confetti: function(k2, k3){ return tegel(36, 36, '<g transform="scale(.3)"><g fill="' + k2 + '"><path d="M12 18l22-8 4 12-22 8zM70 40l6-22 12 3-6 22zM96 86l18 10-6 11-18-10zM28 90a9 9 0 1 0 18 0 9 9 0 1 0-18 0z"/></g><g fill="' + k3 + '"><path d="M44 54l18 12-7 10-18-12zM98 20a8 8 0 1 0 16 0 8 8 0 1 0-16 0zM6 60l14-10 7 10-14 10zM66 100l4-18 11 3-4 18z"/></g></g>'); },
    strepen: function(k2){ return tegel(16, 16, '<path d="M4 0h8v16H4z" fill="' + k2 + '"/>'); },
    smal: function(k2){ return tegel(9, 9, '<path d="M2.75 0h3.5v9h-3.5z" fill="' + k2 + '"/>'); },
    krijt: function(k2){ return tegel(6, 6, '<path d="M2.4 0h1.2v6H2.4z" fill="' + k2 + '"/>'); },
    ringen: function(k2){ return tegel(22, 22, '<path d="M0 5.5h22v11H0z" fill="' + k2 + '"/>'); },
    blokken: function(k2){ return tegel(30, 30, '<path d="M0 0h15v15H0zM15 15h15v15H15z" fill="' + k2 + '"/>'); },
    ruit: function(k2){ return tegel(24, 48, '<path d="M12 0l12 12-12 12L0 12zM0 24l12 12L0 48zM24 24v24L12 36z" fill="' + k2 + '"/>'); },
    diagonaal: function(k2){ return tegel(17, 17, '<path d="M0 0h8v17H0z" fill="' + k2 + '"/>'); },
    golf: function(k2){ return tegel(60, 22, '<path d="M0 11q15-8 30 0t30 0" fill="none" stroke="' + k2 + '" stroke-width="6"/>'); },
    zigzag: function(k2){ return tegel(15, 24, '<path d="M-7.5 6.5 0 15.5 7.5 6.5l7.5 9 7.5-9" fill="none" stroke="' + k2 + '" stroke-width="5"/>'); },
    drieluik: function(k2, k3){ return tegel(24, 24, '<path d="M5 0h14v24H5z" fill="' + k2 + '"/><path d="M10.4 0h3.2v24h-3.2z" fill="' + k3 + '"/><path d="M2.4 0h1.1v24H2.4zM20.5 0h1.1v24h-1.1z" fill="' + k2 + '"/>'); },
    delfts: function(k2, k3){
      var hoek = '<path d="M0 7.6C3 7.4 7.4 3 7.6 0M0 4.6C2 4.4 4.4 2 4.6 0" fill="none" stroke="' + k2 + '" stroke-width="1"/><path d="M7.2 7.2C5.4 6.8 5 5.6 5.4 4.8 6.8 5 7.4 5.6 7.2 7.2z" fill="' + k2 + '"/>', s = '';
      [[0, 0, 1, 1], [28, 0, -1, 1], [0, 28, 1, -1], [28, 28, -1, -1]].forEach(function(t){ s += '<g transform="translate(' + t[0] + ' ' + t[1] + ') scale(' + t[2] + ' ' + t[3] + ')">' + hoek + '</g>'; });
      for (var i = 0; i < 8; i++) s += '<path transform="rotate(' + i * 45 + ' 14 14)" d="M14 12.4C12.6 10.6 12.6 8.4 14 ' + (i % 2 ? 7.4 : 6.2) + ' 15.4 8.4 15.4 10.6 14 12.4z" fill="' + (i % 2 ? k3 : k2) + '"/>';
      return tegel(28, 28, '<path d="M0 0h28v28H0z" fill="none" stroke="' + k2 + '" stroke-width=".7"/>' + s + '<circle cx="14" cy="14" r="1.5" fill="' + k2 + '"/>'); },
    honing: function(k2, k3){ var h = 'M10 0l8.66 5v10L10 20 1.34 15V5z'; return tegel(17.32, 30, '<g fill="none" stroke="' + k2 + '" stroke-width="1.5"><path transform="translate(-1.34 0)" d="' + h + '"/><path transform="translate(-10 15)" d="' + h + '"/><path transform="translate(7.32 15)" d="' + h + '"/><path transform="translate(-10 -15)" d="' + h + '"/><path transform="translate(7.32 -15)" d="' + h + '"/></g><path transform="translate(8.66 10) scale(.5) translate(-10 -10)" d="' + h + '" fill="' + k3 + '"/>'); },
    tulpen: function(k2, k3){ var t = function(x, y, a, b){ return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 2V13M0 10C-4 9-5 6-5 4-2 5 0 7 0 10zM0 11C3 10 4.6 8 4.6 6 2 6.6 0 8 0 11z" stroke="' + b + '" stroke-width="1" fill="' + b + '"/><path d="M-4.6-6 -2.3-3.4 0-7 2.3-3.4 4.6-6C5.4-1 4 3 0 3S-5.4-1-4.6-6z" fill="' + a + '"/></g>'; }; return tegel(26, 40, t(7, 10, k2, k3) + t(20, 30, k3, k2)); },
    noors: function(k2, k3){
      var R = ['000000000000', '100000100000', '010001010001', '001010001010', '000100000100', '000000000000', '222222222222', '000000000000', '000001000000', '010001000100', '001001001000', '000111110000', '011111111100', '000111110000', '001001001000', '010001000100', '000001000000', '000000000000', '222222222222', '000000000000'], s = '';
      R.forEach(function(r, y){ for (var x = 0; x < 12; x++) if (r[x] !== '0') s += '<path d="M' + x * 2.4 + ' ' + y * 2.2 + 'l1.2.8 1.2-.8v1.6l-1.2.8-1.2-.8z" fill="' + (r[x] === '1' ? k2 : k3) + '"/>'; });
      return tegel(28.8, 44, s); },
    jaren90: function(k2, k3){ return tegel(44, 44, '<path d="M4 6l9 3-7 7zM30 30l10-2-4 9z" fill="' + k2 + '"/><path d="M22 6q3-4 6 0t6 0 6 0" fill="none" stroke="' + k3 + '" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="32" r="4.4" fill="none" stroke="' + k3 + '" stroke-width="2"/><path d="M22 20l6 6M28 20l-6 6" stroke="' + k2 + '" stroke-width="2.2" stroke-linecap="round"/><path d="M16 40h7" stroke="' + k2 + '" stroke-width="2.2" stroke-linecap="round"/><circle cx="38" cy="17" r="1.7" fill="' + k2 + '"/><circle cx="3" cy="24" r="1.4" fill="' + k3 + '"/>'); }
  };
  /* los getekend, een keer over het hele shirt */
  var LOS = {
    bergen: function(k2, k3){ return '<g transform="translate(0 -8) scale(.3)"><path d="M0 330 70 250 112 292 176 196 236 278 276 236 400 340V480H0z" fill="' + k2 + '"/><path d="M0 390 84 316 140 366 210 296 280 372 330 330 400 396V480H0z" fill="' + k3 + '"/></g>'; },
    gevels: function(k2, k3, k1){
      var s = '', r = toeval(77), rij = function(y0, kl, raam, sch){ var x = 14 + sch, uit = ''; while (x < 106){ var b = 8.6 + Math.floor(r() * 3) * 1.4, h = y0 - r() * 9, t = Math.floor(r() * 4), m = x + b / 2, d = 'M' + f(x) + ' 130V' + f(h);
          d += t === 0 ? 'h' + f(b * .16) + 'v-3h' + f(b * .16) + 'v-3h' + f(b * .16) + 'v-3h' + f(b * .04) + 'h' + f(b * .16) + 'v3h' + f(b * .16) + 'v3h' + f(b * .16) + 'V' + f(h) : t === 1 ? 'L' + f(m) + ' ' + f(h - 8) + 'L' + f(x + b) + ' ' + f(h) : t === 2 ? 'C' + f(x + 2) + ' ' + f(h - 1) + ' ' + f(x + 2) + ' ' + f(h - 6) + ' ' + f(m - 1.6) + ' ' + f(h - 7.4) + 'h3.2C' + f(x + b - 2) + ' ' + f(h - 6) + ' ' + f(x + b - 2) + ' ' + f(h - 1) + ' ' + f(x + b) + ' ' + f(h) : 'V' + f(h - 5) + 'h' + f(b) + 'V' + f(h);
          uit += '<path d="' + d + 'V130z" fill="' + kl + '"/>'; for (var y = h + 3; y < 122; y += 7) for (var i = 0; i < 2; i++) uit += '<path d="M' + f(x + b * (.2 + i * .36)) + ' ' + f(y) + 'h' + f(b * .22) + 'v3.8h-' + f(b * .22) + 'z" fill="' + raam + '"/>'; x += b + .5; } return uit; };
      return rij(84, k3, k1, -3) + rij(104, k2, k1, 2); },
    scherven: function(k2, k3){ var r = toeval(41), s = ''; for (var i = 0; i < 30; i++){ var x = 16 + r() * 88, y = 24 + r() * 100, l = 10 + r() * 22, a = -58 + r() * 14, b = 2 + r() * 6; s += '<path transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(a) + ')" d="M' + f(-l) + ' 0L' + f(l * .4) + ' ' + f(-b) + 'L' + f(l) + ' ' + f(b * .3) + 'L' + f(-l * .2) + ' ' + f(b) + 'z" fill="' + (i % 3 ? k2 : k3) + '"' + (i % 4 === 1 ? ' opacity=".6"' : '') + '/>'; } return s; },
    hoogte: function(k2, k3){ var s = '', bron = [[38, 48, 15, 1.4], [84, 92, 17, 4.2]]; bron.forEach(function(b, bi){ for (var i = 1; i < 15; i++){ var p = []; for (var h = 0; h <= 72; h++){ var a = h / 72 * 6.28318, r = i * 4.4 * (1 + .2 * Math.sin(a * 2 + b[3]) + .13 * Math.sin(a * 3 + b[3] * 2 + i * .12)), x = b[0] + r * Math.cos(a) * 1.2, y = b[1] + r * Math.sin(a), o = bron[1 - bi], dx = (x - o[0]) / 1.2, dy = y - o[1], eigen = r, ander = Math.hypot(dx, dy); p.push(ander < eigen * .96 ? null : [x, y]); } var d = '', open = 0; p.forEach(function(q){ if (!q){ open = 0; return; } d += (open ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); open = 1; }); s += '<path d="' + d + '" fill="none" stroke="' + (i % 4 === 0 ? k3 : k2) + '" stroke-width="' + (i % 4 === 0 ? 1.7 : .95) + '" stroke-linejoin="round"/>'; } }); return s; },
    kwast: function(k2, k3){ var r = toeval(9), s = ''; [[30, 7], [45, 9], [62, 8], [79, 9], [93, 6]].forEach(function(b, i){ var d = 'M', L = [], R = []; for (var y = 0; y <= 130; y += 5){ L.push(f(b[0] - b[1] / 2 + r() * 1.8) + ' ' + y); R.unshift(f(b[0] + b[1] / 2 - r() * 1.8) + ' ' + y); } s += '<path d="M' + L.concat(R).join('L') + 'z" fill="' + (i === 2 ? k3 : k2) + '"/>'; for (var j = 0; j < 9; j++){ var x = b[0] - b[1] / 2 + r() * b[1], y0 = r() * 90; s += '<path d="M' + f(x) + ' ' + f(y0) + 'q' + f(r() - .5) + ' 14 0 ' + f(16 + r() * 26) + '" stroke="' + (r() > .5 ? '#0B1029' : '#fff') + '" stroke-width="' + f(.3 + r() * .5) + '" fill="none" opacity=".22"/>'; } }); return s; },
    zonsopgang: function(k2, k3){ var s = ''; for (var i = 0; i < 24; i += 2){ var a = Math.PI * i / 12, b = Math.PI * (i + 1) / 12; s += '<path d="M60 104L' + f(60 + 170 * Math.cos(a)) + ' ' + f(104 + 170 * Math.sin(a)) + 'L' + f(60 + 170 * Math.cos(b)) + ' ' + f(104 + 170 * Math.sin(b)) + 'z" fill="' + k2 + '"/>'; } return s + '<circle cx="60" cy="104" r="19" fill="' + k3 + '"/>'; },
    vleugels: function(k2, k3){ var s = ''; for (var i = 0; i < 6; i++) s += '<path d="M60 ' + (52 + i * 14) + 'L10 ' + (18 + i * 14) + 'v' + f(9 - i * 1.3) + 'L60 ' + f(61 - i * 1.3 + i * 14) + 'L110 ' + f(27 - i * 1.3 + i * 14) + 'v-' + f(9 - i * 1.3) + 'z" fill="' + (i % 2 ? k3 : k2) + '" opacity="' + f(1 - i * .12) + '"/>'; return s; },
    camo: function(k2, k3){ var r = toeval(23), s = ''; for (var i = 0; i < 26; i++){ var x = 14 + r() * 92, y = r() * 130, p = [], n = 9, g = 6 + r() * 8; for (var j = 0; j < n; j++){ var a = j / n * 6.283, q = g * (.6 + r() * .7); p.push([x + q * 1.5 * Math.cos(a), y + q * .75 * Math.sin(a)]); } var d = ''; for (j = 0; j < n; j++){ var u = p[j], v = p[(j + 1) % n]; d += (j ? 'Q' : 'M' + f((p[n - 1][0] + u[0]) / 2) + ' ' + f((p[n - 1][1] + u[1]) / 2) + 'Q') + f(u[0]) + ' ' + f(u[1]) + ' ' + f((u[0] + v[0]) / 2) + ' ' + f((u[1] + v[1]) / 2); } s += '<path d="' + d + 'z" fill="' + (i % 2 ? k2 : k3) + '"/>'; } return s; }
  };
  function patroonGroep(p){ return heeft(NIEUW, p) ? 'nieuw' : SPEELS.indexOf(p) >= 0 ? 'speels' : 'klassiek'; }
  function derdeKleur(p){ return DERDE.indexOf(p) >= 0; }
  function herhaalt(p){ return Object.prototype.hasOwnProperty.call(TEGELS, p); }
  var bewaard = {}, aantal = 0;
  function los(p, k){ var s = [p, k.k1, k.k2, k.k3].join(); if (!bewaard[s]){ if (++aantal > 60){ bewaard = {}; aantal = 1; } bewaard[s] = LOS[p](k.k2, k.k3, k.k1); } return bewaard[s]; }
  /* het patroon in het vlak van het shirt (120 x 130). Een oud patroon zonder grootte of draaiing komt letterlijk uit clubbaas-data.js */
  function patroon(kit, id){
    var p = kit.patroon, s = (kit.schaal || 100) / 100, d = kit.draai || 0, k3 = kit.k3 || TENUESTD.k3; id = id || 'kp' + (++nr);
    if (!p || p === 'effen') return '';
    if (!heeft(NIEUW, p) && s === 1 && !d) return C.patroonSvg(p, kit.k2, id, kit.k1);
    if (herhaalt(p)){ var t = TEGELS[p](kit.k2, k3); if (p === 'diagonaal') d += 45;
      return '<defs><pattern id="' + id + 'p" width="' + t.b + '" height="' + t.h + '" patternUnits="userSpaceOnUse" patternTransform="translate(60 66) rotate(' + d + ') scale(' + s + ') translate(' + -t.b / 2 + ' ' + -t.h / 2 + ')">' + t.i + '</pattern></defs><path d="M0 0h120v130H0z" fill="url(#' + id + 'p)"/>'; }
    return '<g transform="translate(60 66) rotate(' + d + ') scale(' + s + ') translate(-60 -66)">' + (Object.prototype.hasOwnProperty.call(LOS, p) ? los(p, { k1: kit.k1, k2: kit.k2, k3: k3 }) : C.patroonSvg(p, kit.k2, id, kit.k1)) + '</g>';
  }

  /* ---------- het nummer ---------- */
  function nummerKleur(kit){ return kit.nrK || (C.helderheid(kit.patroon === 'helft' || kit.patroon === 'verloop' ? kit.k2 : kit.k1) > .55 ? INKT : ROOM); }
  /* bij College is de rand de tweede kleur. Is die bijna gelijk aan het nummer, dan zie je een vlek. Een tenue van voor 2.1 houdt dat (niets verandert
     vanzelf); heeft het tenue een nieuw veld, dan komt er een rand die wel afsteekt. nrRand zet het atelier zodra je zo'n oud tenue verandert */
  function nummerRand(kit){ if (kit.nrStijl === 'college' && !isNieuw(tenue(kit))) return kit.k2; var k = nummerKleur(kit), an = C.helderheid(k) > .55 ? INKT : ROOM; return ['college', 'schaduw', 'dubbel'].indexOf(kit.nrStijl) >= 0 ? (C.kleurAfstand(kit.k2, k) > .2 ? kit.k2 : an) : an; }
  function nummer(tekst, x, y, gr, tn, kleur, extra){
    if (!heeft(NNR, tn.nrStijl)){ var h = C.nummerSvg(tekst, x, y, gr, tn, kleur, extra); return isNieuw(tn) ? h.replace(/ stroke="#[0-9A-Fa-f]{6}"/, ' stroke="' + nummerRand(Object.assign({}, tn, { nrK: kleur })) + '"') : h; }
    var st = tn.nrStijl, tw = nummerRand(Object.assign({}, tn, { nrK: kleur })), bas = ' text-anchor="middle" font-family="Poppins,Arial Black,sans-serif" font-weight="800" font-size="' + f(gr) + '"';
    function een(dx, dy, vul, rand, b, t){ return '<text x="' + f(x + dx) + '" y="' + f(y + dy) + '"' + bas + ' fill="' + vul + '"' + (rand ? ' stroke="' + rand + '" stroke-width="' + f(b) + '" stroke-linejoin="round" paint-order="stroke"' : '') + (t || '') + (extra || '') + '>' + tekst + '</text>'; }
    if (st === 'smal') return een(0, 0, kleur, tw, gr / 14, ' transform="translate(' + f(x) + ' ' + f(y) + ') scale(.72 1.1) translate(' + f(-x) + ' ' + f(-y) + ')"');
    if (st === 'schaduw') return een(gr * .08, gr * .08, tw) + een(gr * .04, gr * .04, tw) + een(0, 0, kleur, tw, gr / 18);
    if (st === 'dubbel') return een(0, 0, tw, tw, gr / 4.2) + een(0, 0, kleur, kleur, gr / 7) + een(0, 0, kleur, tw, gr / 15);
    return een(0, 0, tn.k1, kleur, gr / 6.5);
  }

  /* ---------- het hele tenue ----------
     Dezelfde tekening als tenueSvg in clubbaas-data.js, met de nieuwe onderdelen op hun plek. tenueNieuw geeft voor een oud tenue teken voor
     teken hetzelfde (op het volgnummer in de id's na): de test loopt dat na, zodat de twee niet uit elkaar groeien. */
  var MOUW = ['M38 10 20 18 4 42 22 54 31 43 32 22z', 'M82 10 100 18 116 42 98 54 89 43 88 22z'], MOUWVORM = { baan: 'M35 0h10v36H35z', dubbel: 'M33 0h4.500v36H33zM42.500 0H47v36h-4.500z', ringen: 'M0 3h80v4H0zM0 11h80v4H0zM0 19h80v4H0z', punt: 'M20 0H60L40 27z' };
  function tenueNieuw(tn, maat, o){
    o = o || {}; tn = tenue(tn);
    var S = Object.assign({}, TENUESTD, tn), id = 'cbt' + (++nr), heel = !!o.heel, achter = !!o.achter, hoog = heel ? 215 : 130;
    var body = 'M38 10 20 18 4 42l18 12 8-10C31.5 72 33 96 31 121Q60 126 89 121C87 96 88.5 72 90 44l8 10 18-12-16-24-18-8' + (achter ? 'c-2 4-11 7-22 7S40 14 38 10z' : tn.hals === 'v' ? 'L60 33z' : tn.hals === 'opstaand' ? 'c-2 7-11 10-22 10S40 17 38 10z' : tn.hals === 'boot' ? 'c-4 5-12 7-22 7S42 15 38 10z' : 'c-2 9-11 14-22 14S40 19 38 10z');
    var licht = tn.patroon === 'helft' || tn.patroon === 'verloop' ? tn.k2 : tn.k1, nrKleur = S.nrK || (C.helderheid(licht) > 0.55 ? '#14224C' : '#FBF6F1');
    var mouwX = S.mouwPat !== 'effen', broekX = S.broekPat === 'vleug' || S.broekPat === 'zoom', BROEK = 'M30 125h60l6 37q-14 5-29 1l-7-17-7 17q-15 4-29-1z';
    var s = '<svg viewBox="0 0 120 ' + hoog + '" width="' + maat + '" height="' + Math.round(maat * hoog / 120) + '"' + (o.label ? ' role="img" aria-label="' + o.label + '"' : ' aria-hidden="true"') + '><defs><clipPath id="' + id + '"><path d="' + body + '"/></clipPath>' +
      '<linearGradient id="' + id + 's" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0B1029" stop-opacity=".28"/><stop offset=".3" stop-color="#0B1029" stop-opacity="0"/><stop offset=".72" stop-color="#0B1029" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".32"/></linearGradient>' +
      '<radialGradient id="' + id + 'g" cx=".38" cy=".22" r=".55"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".34"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<pattern id="' + id + 't" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".5" fill="#0B1029" opacity=".09"/></pattern>' +
      '<linearGradient id="' + id + 'b" x1="0" x2="1"><stop offset="0" stop-color="#0B1029" stop-opacity=".22"/><stop offset=".5" stop-color="#0B1029" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".25"/></linearGradient>' +
      (mouwX ? '<clipPath id="' + id + 'm"><path d="' + MOUW[0] + MOUW[1] + '"/></clipPath>' : '') + (heel && broekX ? '<clipPath id="' + id + 'r"><path d="' + BROEK + '"/></clipPath>' : '') + (S.stof === 2 ? '<pattern id="' + id + 'f" width="3.4" height="4" patternUnits="userSpaceOnUse"><path d="M1.700 0v4" stroke="#0B1029" stroke-width="1" opacity=".16"/></pattern>' : '') + '</defs>';
    if (heel){
      var SOK = 'M36.5 166h17l-1 37h-15zM66.5 166h17l-1 37h-15z', bk = C.helderheid(tn.broek) > 0.55 ? '#14224C' : '#FBF6F1', bz = S.broekK || tn.k2;
      s += '<path d="' + SOK + '" fill="' + tn.sok + '"/>' + (S.sokPat === 'banden' ? '<path d="M36.6 170h17v4.5h-17zM66.6 170h17v4.5h-17zM36.7 177h16.8v2h-16.8zM66.7 177h16.8v2h-16.8z" fill="' + tn.sokband + '"/>' :
          S.sokPat === 'effen' ? '' : '<path d="' + [36.6, 66.6].map(function(x){ var p = '', i; if (S.sokPat === 'top') return 'M' + x + ' 166h17v9h-17z'; if (S.sokPat === 'streep') return 'M' + (x + 6.5) + ' 166h4v37h-4z'; if (S.sokPat === 'ringen'){ for (i = 0; i < 4; i++) p += 'M' + x + ' ' + (169 + i * 7) + 'h17v3.500h-17z'; return p; } for (i = 0; i < 5; i++) p += 'M' + f(x + i * 3.4) + ' ' + (i % 2 ? 173.4 : 170) + 'h3.400v3.400h-3.400z'; return p; }).join('') + '" fill="' + tn.sokband + '"/>') +
        '<path d="' + SOK + '" fill="url(#' + id + 'b)"/><path d="' + SOK + '" fill="none" stroke="#14224C" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="M37 201h16v5c0 3-2 6-6 6H31c-2.5 0-3.5-1.5-3.5-3 0-3 3-5 9.5-6zM67 201h16c6.5 1 9.5 3 9.5 6 0 1.5-1 3-3.5 3H73c-4 0-6-3-6-6z" fill="' + S.schoen + '" stroke="#0B1029" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M31 208.5h18M71 208.5h18" stroke="' + (S.schoenK || tn.k2) + '" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>' +
        '<path d="' + BROEK + '" fill="' + tn.broek + '"/>' + (S.broekPat === 'bies' ? '<path d="M31.5 128 25.5 161M88.5 128l6 33" stroke="' + bz + '" stroke-width="3" opacity=".9"/>' : S.broekPat === 'dubbel' ? '<path d="M31 128 25 161M35.500 128 30.500 162M89 128l6 33M84.500 128l5 34" stroke="' + bz + '" stroke-width="1.900"/>' :
          broekX ? '<path clip-path="url(#' + id + 'r)" d="' + (S.broekPat === 'zoom' ? 'M20 155.500h80v12H20z' : 'M28 125h6Q34 148 46 168H18zM92 125h-6Q86 148 74 168h28z') + '" fill="' + bz + '"/>' : '') + '<path d="M30 125h60l.8 5H29.2z" fill="#0B1029" opacity=".14"/>' +
        (o.nr && !achter ? '<text x="36" y="157" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="800" font-size="9" fill="' + bk + '" opacity=".9">' + o.nr + '</text>' : '') +
        '<path d="' + BROEK + '" fill="url(#' + id + 'b)"/><path d="' + BROEK + '" fill="none" stroke="#14224C" stroke-width="3" stroke-linejoin="round"/>';
    }
    var pt = patroon(tn, id);
    s += '<path d="' + body + '" fill="' + tn.k1 + '"/><g clip-path="url(#' + id + ')">' + pt +
      '<path d="' + MOUW[0] + MOUW[1] + '" fill="' + (S.mouwPat === 'shirt' ? tn.k1 : tn.mouw) + '"/>' +
      (S.mouwPat === 'shirt' ? '<g clip-path="url(#' + id + 'm)">' + patroon(tn, id + 'q') + '</g>' : mouwX ? '<g clip-path="url(#' + id + 'm)" fill="' + (S.mouwK || tn.k2) + '"><path transform="matrix(.45 -.3 .389 .861 75 29)" d="' + MOUWVORM[S.mouwPat] + '"/><path transform="translate(120 0) scale(-1 1) matrix(.45 -.3 .389 .861 75 29)" d="' + MOUWVORM[S.mouwPat] + '"/></g>' : '') +
      '<path d="M4 42 22 54M116 42 98 54" stroke="' + tn.boord + '" stroke-width="7"/>' + (S.bies ? '<path d="M4.500 41.200 22.500 53.200M115.500 41.200 97.500 53.200" stroke="' + S.biesK + '" stroke-width="1.500"/>' : '') +
      '<path d="M31 119.5Q60 124.5 89 119.5" fill="none" stroke="' + tn.boord + '" stroke-width="3.5"/><path d="M0 0h120v130H0z" fill="url(#' + id + (S.stof === 2 ? 'f' : 't') + ')"/>';
    if (tn.band) s += '<path d="' + (achter ? 'M13 33l13 8-3.5 5.5-13-8z' : 'M107 33l-13 8 3.5 5.5 13-8z') + '" fill="' + tn.bandKleur + '" stroke="#14224C" stroke-width="1"/><text x="' + (achter ? 17.5 : 102.5) + '" y="43" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="800" font-size="6" fill="#14224C" transform="rotate(' + (achter ? 32 : -32) + ' ' + (achter ? 17.5 : 102.5) + ' 41)">C</text>';
    s += '<path d="M38 10 32 22 31 43M82 10 88 22 89 43" fill="none" stroke="#14224C" stroke-width="1.2" opacity=".35"/>' +
      '<path d="M31.5 116Q60 121 88.5 116M6.5 39.5 23 50.5M113.5 39.5 97 50.5" fill="none" stroke="#FBF6F1" stroke-width=".7" stroke-dasharray="1.6 1.6" opacity=".45"/>' +
      '<path d="M44 66c5 9 5 22 1 34M77 60c-5 10-4 24 2 36M58 104c1 5 1 10 0 16" fill="none" stroke="#0B1029" stroke-width="2.2" stroke-linecap="round" opacity=".13"/>' +
      '<path d="M46 66c5 9 5 21 1 33M79 61c-4 10-3 23 2 34" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" opacity=".12"/>' + (S.stof === 1 ? '<path d="M44 0H62L40 130H24zM76 0h6L68 130h-6z" fill="#FFFFFF" opacity=".17"/>' : '') +
      '<path d="M0 0h120v130H0z" fill="url(#' + id + 's)"/>' + (S.stof === 3 ? '' : '<path d="M0 0h120v130H0z" fill="url(#' + id + 'g)"/>') + '</g>';
    if (achter) s += '<path d="M38 10c2 4 11 7 22 7s20-3 22-7" fill="none" stroke="' + tn.kraag + '" stroke-width="5"/>';
    else if (tn.hals === 'v') s += '<path d="M38 10 60 33 82 10" fill="none" stroke="' + tn.kraag + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>' + (S.bies ? '<path d="M39.500 10 60 31.200 80.500 10" fill="none" stroke="' + S.biesK + '" stroke-width="1.300"/>' : '');
    else if (tn.hals === 'polo') s += '<path d="M60 24v13" stroke="' + tn.kraag + '" stroke-width="4"/><circle cx="60" cy="28.5" r="1.3" fill="#14224C"/><circle cx="60" cy="33.5" r="1.3" fill="#14224C"/>' +
      '<path d="M38 10c2 9 11 14 22 14s20-5 22-14" fill="none" stroke="' + tn.kraag + '" stroke-width="5"/>' +
      '<path d="M37 8 31 23 53 25 42 15zM83 8 89 23 67 25 78 15z" fill="' + tn.kraag + '" stroke="#14224C" stroke-width="1.5" stroke-linejoin="round"/>' + (S.bies ? '<path d="M33.500 21.200 50 22.700M86.500 21.200 70 22.700" stroke="' + S.biesK + '" stroke-width="1.300"/>' : '');
    /* de opstaande kraag: achter de binnenkant, voor een band die de halslijn volgt */
    else if (tn.hals === 'opstaand') s += '<path d="M39.500 4.500C43 1.500 51 .9 60 .9s17 .6 20.500 3.600C78 10 70 12.600 60 12.600S42 10 39.500 4.500z" fill="' + tn.kraag + '"/><path d="M39.500 4.500C43 1.500 51 .9 60 .9s17 .6 20.500 3.600C78 10 70 12.600 60 12.600S42 10 39.500 4.500z" fill="#0B1029" opacity=".34"/>' +
      '<path d="M39.500 4.500C42 10 50 12.600 60 12.600S78 10 80.500 4.500L83.500 10.500C80.500 17.600 71.500 20.600 60 20.600S39.500 17.600 36.500 10.500z" fill="' + tn.kraag + '"/>' + (S.bies ? '<path d="M38 7.500C40.500 13.600 49 16.500 60 16.500S79.500 13.600 82 7.500" fill="none" stroke="' + S.biesK + '" stroke-width="1.400"/>' : '') +
      '<path d="M39.500 4.500C43 1.500 51 .9 60 .9s17 .6 20.500 3.600L83.500 10.500C80.500 17.600 71.500 20.600 60 20.600S39.500 17.600 36.500 10.500zM39.500 4.500C42 10 50 12.600 60 12.600S78 10 80.500 4.500" fill="none" stroke="#14224C" stroke-width="1.700" stroke-linejoin="round"/>';
    else if (tn.hals === 'boot') s += '<path d="M38 10c4 5 12 7 22 7s18-2 22-7" fill="none" stroke="' + tn.kraag + '" stroke-width="4"/>' + (S.bies ? '<path d="M38 10c4 5 12 7 22 7s18-2 22-7" fill="none" stroke="' + S.biesK + '" stroke-width="1.100"/>' : '');
    else s += '<path d="M38 10c2 9 11 14 22 14s20-5 22-14" fill="none" stroke="' + tn.kraag + '" stroke-width="6"/>' + (S.bies ? '<path d="M38 10c2 9 11 14 22 14s20-5 22-14" fill="none" stroke="' + S.biesK + '" stroke-width="1.400"/>' : '');
    s += '<path d="' + body + '" fill="none" stroke="#14224C" stroke-width="3" stroke-linejoin="round"/>';
    var sterren = Math.min(5, o.sterren || 0), lgo = !achter && o.logo, lx = 72, ly = tn.hals === 'v' ? 34 : 30, lm = 16;
    if (S.logoX !== 79 || S.logoY !== 38 || S.logoM !== 8){ lm = S.logoM * 2; lx = f(80 + S.logoX - 79 - S.logoM); ly = f(ly + 9.33 + S.logoY - 38 - lm * .583); }
    if (lgo) s += C.logoOp(o.logo, lx, ly, lm);
    if (sterren && !achter) for (var si = 0; si < sterren; si++){
      var sx = lgo ? lx + lm / 2 + (si - (sterren - 1) / 2) * 5 : 60 + (si - (sterren - 1) / 2) * 9, sy = lgo ? ly - 4 : tn.hals === 'v' ? 41 : 33;
      s += '<path transform="translate(' + sx.toFixed(1) + ' ' + sy + ') scale(' + (lgo ? .38 : .62) + ')" d="M0 -6.5L1.53 -2.1L6.18 -2.01L2.47 .8L3.82 5.26L0 2.6L-3.82 5.26L-2.47 .8L-6.18 -2.01L-1.53 -2.1z" fill="#D4A93A" stroke="#14224C" stroke-width="1.4" stroke-linejoin="round"/>';
    }
    var mt = S.nrMaat / 100;
    if (achter){
      var rug = o.rug || {}, rnr = o.nr || rug.nr || 10, rn = String(rug.naam || '').replace(/&/g, '&amp;').replace(/</g, '');
      if (rn) s += nummer(rn, 60, 42, rn.length > 7 ? 9 : 11, tn, nrKleur, rn.length > 5 ? ' textLength="' + Math.min(60, rn.length * 7.5) + '" lengthAdjust="spacingAndGlyphs"' : '');
      s += nummer(rnr, 60, mt === 1 ? (rn ? 96 : 92) : f((rn ? 80 : 76) + 16 * mt), mt === 1 ? 44 : f(44 * mt), tn, nrKleur);
    } else {
      var sp = C.sponsorOk(o.sponsor), toonNr = o.nr && !S.nrUit, spk = S.spK || nrKleur, spy = (o.nr ? 62 : 72) + S.spY - 61;
      if (sp && S.spVlak){ var sb = Math.min(58, sp.length * 7.4) + 7; s += '<rect x="' + f(60 - sb / 2) + '" y="' + (spy - 9.5) + '" width="' + f(sb) + '" height="12.500" rx="1.800" fill="' + (S.spVlakK || tn.k1) + '"/>'; }
      if (sp) s += '<text x="60" y="' + spy + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="800" font-size="10"' + (sp.length > 8 ? ' textLength="58" lengthAdjust="spacingAndGlyphs"' : '') + ' fill="' + spk + '" stroke="' + (C.helderheid(spk) > .55 ? '#14224C' : '#FBF6F1') + '" stroke-width="' + (S.spVlak ? '0' : '.9') + '" paint-order="stroke">' + sp.toUpperCase().replace(/&/g, '&amp;') + '</text>';
      if (toonNr) s += nummer(o.nr, S.nrX, (sp ? 100 : 96) + S.nrY - 88, mt === 1 ? (sp ? 24 : 28) : f((sp ? 24 : 28) * mt), tn, nrKleur);
    }
    return s + '</svg>';
  }
  /* de oude tekenaar kent het nieuwe embleem niet: staat dat op het shirt, dan tekent tenueNieuw (die geeft verder precies hetzelfde) */
  function tenueSvg(tn, maat, opties){ return isNieuw(tenue(tn)) || (opties && opties.logo && opties.logo.emb) ? tenueNieuw(tn, maat, opties) : OUD.tenueSvg(tn, maat, opties); }

  /* ---------- een gezichtje in het tenue ---------- */
  /* bij een nieuw patroon ligt achter ogen en mond een zachte vlek in de shirtkleur: zo blijft het gezicht goed te zien */
  function gezichtTenue(naam, maat, kit, zacht){
    var A = typeof window !== 'undefined' && window.AVATAR;
    if (!A || !A.svg || !kit || !C.kleurOk(kit.k1)) return OUD.gezichtTenue(naam, maat, kit, zacht);
    var t = tenue(kit), e = extraVan(kit); if (!heeft(NIEUW, t.patroon) && !e.schaal && !e.draai) return OUD.gezichtTenue(naam, maat, kit, zacht);
    var id = 'gzx' + (++nr);
    return A.svg(naam, maat, '', { kit: { k1: t.k1, effen: zacht === 'groot', laag: patroon(t, id) + '<defs><radialGradient id="' + id + 'r"><stop offset="' + (zacht === 'groot' ? '.7' : '.5') + '" stop-color="' + t.k1 + '" stop-opacity="' + (zacht === 'groot' ? '.97' : '.9') + '"/><stop offset="1" stop-color="' + t.k1 + '" stop-opacity="0"/></radialGradient></defs><ellipse cx="60" cy="68" rx="40" ry="33" fill="url(#' + id + 'r)"/>' } });
  }

  /* ---------- prijzen ---------- */
  /* de sleutels in club.bezit: p: patroon, h: hals, n: nummerstijl, m: mouwen, f: stof, a:band. Bestaande prijzen veranderen niet */
  function uiterlijkPrijs(k){
    var s = String(k || ''), x = s.slice(2);
    if (s[0] === 'p' && heeft(NIEUW, x)) return prijsUit(NIEUW, x);
    if (s[0] === 'h' && heeft(NHALS, x)) return prijsUit(NHALS, x);
    if (s[0] === 'n' && heeft(NNR, x)) return prijsUit(NNR, x);
    if (s.slice(0, 2) === 'm:') return prijsUit(MOUWPAT, x);
    if (s.slice(0, 2) === 'f:') return prijsUit(STOFFEN, +x);
    return OUD.uiterlijkPrijs(k);
  }
  function tenueDelen(tn){
    var l = [];
    ['thuis', 'uit', 'keeper'].forEach(function(w){ var k = volledig(tn[w]); l.push('p:' + k.patroon, 'h:' + k.hals, 'n:' + k.nrStijl, 'm:' + k.mouwPat, 'f:' + k.stof); if (k.band) l.push('a:band'); });
    return l.filter(function(x, i){ return l.indexOf(x) === i; });
  }

  /* ---------- stoelen ---------- */
  /* club: effen in de hoofdkleur van het thuisshirt. Leeg (effen) blijft blauw, voor clubs die dat al hadden */
  function stoelenOk(x){ return x === 'club' ? 'club' : OUD.stoelenOk(x); }

  Object.assign(C, { tenueX: 1, TENUESTD: TENUESTD, NIEUWEPATRONEN: NIEUW, PATRONENALLE: PATRONENALLE, HALZENALLE: HALZENALLE, NRSTIJLENALLE: NRSTIJLENALLE, MOUWPAT: MOUWPAT, STOFFEN: STOFFEN, BROEKPAT: BROEKPAT, SOKPAT: SOKPAT,
    tenue: tenue, tenues: tenues, tenueKaal: tenueKaal, tenueVol: volledig, tenueExtra: extraVan, tenueIsNieuw: isNieuw, tenueNieuw: tenueNieuw, tenueSvg: tenueSvg, tenueDelen: tenueDelen, px: px, pxVan: pxVan, patroon: patroon, patroonGroep: patroonGroep, derdeKleur: derdeKleur, herhaalt: herhaalt,
    nummerKleur: nummerKleur, nummerRand: nummerRand, gezichtTenue: gezichtTenue, uiterlijkPrijs: uiterlijkPrijs, stoelenOk: stoelenOk,
    shirtSvg: function(k1, k2, p, maat, n, label){ return tenueSvg({ k1: k1, k2: k2, patroon: p }, maat, { nr: n, label: label }); } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.CLUBBAAS;
