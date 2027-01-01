/* Clubbaas, (2.1) de landkaart: elke club kiest een plaats in Nederland, en je ziet waar de andere clubs vandaan komen.
   clubbaas.js laadt dit bestand met clubbaas-landkaart.css, clubbaas-plaatsen.js en clubbaas-nlkaart.js, pas als iemand een knop met data-landkaart ziet of gebruikt.

     CBLANDKAART.open(knop, 'kies')   het venster; 'kies' begint meteen met een plaats kiezen
     CBLANDKAART.stadion(c, breed)    een klein stadion in clubkleuren dat meegroeit met het niveau. Expres licht (minder dan 3 kB): de grote
                                      tekening van CBTEKEN is tot 325 kB, en dat 36 keer op een kaart loopt vast op een schoollaptop
     CBLANDKAART.mini(el)             een kleine kaart met de eigen club, voor het scherm Je club

   De plaatsen zijn een vaste lijst. De server stuurt van andere clubs alleen naam, embleem, stadion, divisie en plaats, nooit een account. */
(function(){
  'use strict';
  var K = window.CBKERN, P = window.CBPLAATSEN, NL = window.CBNL, B = window.CBBUS, esc = K.esc;
  if (!P || !NL) return;   /* de lijst of de kaart laadde niet: dan meldt clubbaas.js dat, en een volgende klik probeert het opnieuw */
  /* BOVEN: wat extra zee boven de Wadden, anders valt het embleem van Ameland buiten beeld */
  var nr = 0, BOVEN = 40, HOOG = NL.hoog + BOVEN, MAAT = ' viewBox="0 -' + BOVEN + ' ' + NL.breed + ' ' + HOOG + '" aria-hidden="true" focusable="false"';
  function stil(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  /* boompjes, molens en bootjes op vaste plekken waar geen plaats uit de lijst ligt */
  var BOS = [[402, 342, 0], [416, 336, 1], [409, 352, 2], [424, 350, 0], [396, 356, 1], [505, 186, 0], [518, 180, 2], [512, 196, 1], [458, 128, 1], [470, 134, 0], [338, 402, 0], [349, 408, 2], [508, 322, 1], [519, 328, 0], [532, 404, 2], [543, 410, 0], [300, 566, 0], [312, 560, 1], [322, 570, 2], [240, 552, 1], [566, 146, 2], [430, 704, 0], [572, 236, 0], [382, 520, 1], [392, 526, 0], [186, 352, 1]],
    MOLEN = [[262, 438], [252, 246], [376, 122]], BOOT = [[332, 206, 1], [96, 300, 1.3], [40, 452, 1], [300, 96, .8], [118, 168, .9]];
  function versiering(){
    return BOS.map(function(b){ return '<g transform="translate(' + b[0] + ' ' + b[1] + ')"><ellipse class="lk-schaduw" cx="3" cy="1" rx="7" ry="2.500"/><path class="lk-stam" d="M0 1V-5"/><path class="lk-boom' + b[2] + '" d="M0-19C6-19 7-3 0-3S-6-19 0-19Z"/></g>'; }).join('') +
      MOLEN.map(function(m){ return '<g class="lk-molen" transform="translate(' + m + ')"><path d="M-5 0L-3-13H3L5 0Z"/><path d="M-9-22L9-4M9-22L-9-4"/></g>'; }).join('') +
      BOOT.map(function(b){ return '<g class="lk-boot" transform="translate(' + b[0] + ' ' + b[1] + ') scale(' + b[2] + ')"><path class="lk-golf" d="M-16 7Q-12 4-8 7T0 7T8 7T16 7"/><path d="M-10 0H10L6 6H-6Z"/><path class="lk-zeil" d="M0-18V-2H10ZM-2-14V-2H-8Z"/></g>'; }).join('');
  }
  function naamOp(x, y, t, k){ return '<text x="' + x + '" y="' + y + '"' + (k ? ' class="' + k + '"' : '') + '>' + t + '</text>'; }
  /* de grond: zee die naar de kust lichter wordt, de buurlanden, en Nederland als een plaat met een rand. eigen: de naam van de provincie van je club */
  function grond(eigen, kaal){
    var id = 'lkVorm' + (++nr), u = function(k, y){ return '<use href="#' + id + '" class="' + k + '"' + (y ? ' y="' + y + '"' : '') + '/>'; };
    return '<svg' + MAAT + '><defs><g id="' + id + '">' + NL.vlak.map(function(v){ return '<path d="' + v[1] + '"/>'; }).join('') + '</g></defs>' +
      u('lk-diep3') + u('lk-diep2') + u('lk-diep1') + '<path class="lk-buren" d="' + NL.buren + '"/>' + u('lk-rand', 9) + u('lk-rand', 6) + u('lk-rand2', 3) +
      '<g class="lk-land">' + NL.vlak.map(function(v, i){ return '<path class="lk-p' + (v[0] === eigen ? 'mijn' : [0, 1, 2, 3, 0, 2, 1, 2, 0, 1, 3, 0][i % 12]) + '" d="' + v[1] + '"/>'; }).join('') + '</g>' + versiering() +
      (kaal ? '' : '<g class="lk-namen">' + naamOp(92, 236, 'Noordzee', 'lk-zee') + naamOp(330, 246, 'IJsselmeer', 'lk-zee lk-kl') + naamOp(300, 74, 'Waddenzee', 'lk-zee lk-kl') + naamOp(566, 560, 'Duitsland') + naamOp(262, 672, 'Belgi\u00eb') + '</g>') + '</svg>';
  }
  function pct(p){ return 'left:' + (p.x / NL.breed * 100).toFixed(2) + '%;top:' + ((p.y + BOVEN) / HOOG * 100).toFixed(2) + '%'; }
  /* 1 een tribune, 2 twee, 3 rondom, 4 met daken, 5 een ronde kom, 6 een tweede ring, 7 met lichtrand en schermen: net als in het echte stadion */
  function stadion(c, breed){
    var n = Math.max(1, Math.min(7, c.stadion || 1)), k1 = c.k1 || '#F26749', k2 = c.k2 || '#EA9836', D = '#0E1430', h = '', ring = '';
    function v(p, k, o){ return '<path d="M' + p + 'Z" fill="' + k + '"' + (o || '') + '/>'; }
    if (n < 5){
      h = v('30 10L56 23L30 36L4 23', '#1A44B8') + v('30 12L52 23L30 34L8 23', '#2F62E8') + '<path d="M19 17.500L41 28.500" stroke="#fff" stroke-width="1"/><ellipse cx="30" cy="23" rx="4.500" ry="2.300" fill="none" stroke="#fff"/>';
      h += v('30 12L52 23L57 15L35 4', k1, ' stroke="' + D + '"') + v('52 23L57 15V21L52 26', D) + '<path d="M32 9L54 20" stroke="' + k2 + '" stroke-width="1.600"/>';
      if (n > 1) h += v('30 12L8 23L3 15L25 4', k1, ' stroke="' + D + '"') + v('8 23L3 15V21L8 26', D) + '<path d="M28 9L6 20" stroke="' + k2 + '" stroke-width="1.600"/>';
      if (n > 2) h += v('8 25L30 36L30 41L4 28L4 23', D) + v('52 25L30 36L30 41L56 28L56 23', D) + '<path d="M6 24.500L30 36.500L54 24.500" fill="none" stroke="' + k1 + '" stroke-width="2.600"/>';
      if (n > 3) h += v('35 4L57 15L55 18L33 7', '#E3E8F7', ' stroke="' + D + '" stroke-width=".6"') + v('25 4L3 15L5 18L27 7', '#E3E8F7', ' stroke="' + D + '" stroke-width=".6"');
    } else {
      var e = function(y, rx, ry, k, o){ return '<ellipse cx="30" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + k + '"' + (o || '') + '/>'; };
      h = e(26, 29, 15, D) + (n > 6 ? e(23, 29, 15, k1) : '') + e(20, 29, 15, '#E3E8F7', ' stroke="' + D + '" stroke-width=".8"') + e(21, 25, 12.5, k1) + (n > 5 ? e(21.5, 21.5, 10.5, k2) + e(22, 19.5, 9.500, k1) : '') + e(22.5, 17, 8, '#2F62E8', ' stroke="' + D + '"') + '<path d="M30 14.500V30.500" stroke="#fff"/><ellipse cx="30" cy="22.500" rx="3.500" ry="1.800" fill="none" stroke="#fff"/>';
      if (n === 5) ring = [[4, 6], [56, 6]].map(function(q){ return '<path d="M' + q[0] + ' ' + q[1] + 'V20" stroke="' + D + '" stroke-width="1.200"/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="2" fill="#FFF3C4" stroke="' + D + '" stroke-width=".6"/>'; }).join('');
      if (n > 6) ring = v('8 3L17 0V6L8 9', k2, ' stroke="' + D + '"') + v('52 3L43 0V6L52 9', k2, ' stroke="' + D + '"');
    }
    return '<svg class="lk-st" viewBox="0 0 60 42" width="' + breed + '" height="' + Math.round(breed * .7) + '" aria-hidden="true" focusable="false">' + h + ring + '</svg>';
  }
  /* het embleem boven het stadion */
  function samen(c, m){ return '<span class="lk-op">' + stadion(c, m) + '<span class="lk-emb">' + logo(c, 22) + '</span></span>'; }
  function logo(c, m){ return K.C.clubLogo(c, m); }
  function mijnPlek(){ return P.plek(K.club.plaats && K.club.plaats.id); }

  function mini(el){
    var p = mijnPlek();
    el.innerHTML = '<div class="lk-mini">' + grond(p && p.prov, true) + (p ? '<span class="lk-pin lk-jij" style="' + pct(p) + '">' + samen(K.club, 48) + '</span>' : '') + '</div>';
  }

  /* clubs die op dit scherm over elkaar zouden vallen, worden samen een knop met een getal */
  function groepen(clubs, breed, hoog, wijd){
    var schaal = breed / NL.breed, uit = [];
    clubs.slice().sort(function(a, b){ return (b.jij ? 1 : 0) - (a.jij ? 1 : 0); }).forEach(function(c){
      var p = P.plek(c.plaats), g = uit.filter(function(x){ return Math.abs(x.p.x - p.x) * schaal < (wijd || 42) && Math.abs(x.p.y - p.y) * schaal < (hoog || 40); })[0];
      if (g) g.clubs.push(c); else uit.push({ p: p, clubs: [c] });
    });
    return uit;
  }
  function dichtst(x, y){ return P.lijst.reduce(function(a, b){ return Math.pow(b.x - x, 2) + Math.pow(b.y - y, 2) < Math.pow(a.x - x, 2) + Math.pow(a.y - y, 2) ? b : a; }); }

  function open(van, begin){
    if (document.getElementById('cbLandkaart')) return;
    var d = document.createElement('dialog'), clubs = null, mis = false, stand = begin === 'kies' ? 'kies' : 'kijk', div = 0, keus = mijnPlek(), gekozen = [], bezig = false, breedte = 0, zoom = 1, nieuw = true, geland = false, sleep = null, info = {}, rit = null, rijdt = !stil();
    try { if (localStorage.getItem('cbBussen') === '0') rijdt = false; } catch (e){}
    d.id = 'cbLandkaart'; d.className = 'lk'; d.setAttribute('aria-labelledby', 'lkKop');
    d.innerHTML = '<div class="lk-balk"><h2 id="lkKop" tabindex="-1"></h2><button type="button" class="cb-knop cb-rand cb-smal" data-lkdicht>Sluiten</button></div><div class="lk-vak"><div class="lk-raam"><div class="lk-rol" id="lkRol"><div class="lk-kaart" id="lkKaart"><div class="lk-grond"></div><div class="lk-laag"></div></div></div><div class="lk-zoom" role="group" aria-label="Zoomen"><button type="button" data-lkzoom="1" aria-label="Dichterbij">+</button><button type="button" data-lkzoom="-1" aria-label="Verder weg">&minus;</button><button type="button" class="lk-heel" data-lkheel aria-label="Heel Nederland" hidden>Alles</button></div><button type="button" class="lk-busknop" data-lkbus hidden></button></div><div class="lk-zij" id="lkZij"></div></div>' +
      '<p class="lk-bron">Kaart: CBS, provinciegrenzen 2024 via PDOK (CC BY 4.0), vereenvoudigd.</p>';
    var kaart = d.querySelector('#lkKaart'), rol = d.querySelector('#lkRol'), zij = d.querySelector('#lkZij'), kop = d.querySelector('#lkKop'), laag = d.querySelector('.lk-laag'), eigen = null;
    /* de grond is zwaar en verandert bijna nooit. Alleen de laag erboven wordt bij elke klik opnieuw getekend */
    function tekenGrond(){ var p = stand === 'kies' ? keus : mijnPlek(), n = p ? p.prov : ''; if (n === eigen) return; eigen = n; d.querySelector('.lk-grond').innerHTML = grond(n); }

    function zien(){ return (clubs || []).filter(function(c){ return P.plek(c.plaats) && (!div || c.div === div || c.jij); }); }
    /* de kaart groeit in een venster dat je kunt verschuiven. om: de plek die in het midden komt, anders blijft het midden het midden.
       Eerst staat alles op zijn nieuwe plek, daarna schuift het beeld er vloeiend heen: dat kost geen nieuwe tekening per beeldje */
    function zetZoom(z, om){
      var r0 = kaart.getBoundingClientRect(), mx = om ? om.x / NL.breed : (rol.scrollLeft + rol.clientWidth / 2) / rol.scrollWidth, my = om ? (om.y + BOVEN) / HOOG : (rol.scrollTop + rol.clientHeight / 2) / rol.scrollHeight;
      kaart.style.transform = kaart.style.transformOrigin = '';
      zoom = Math.max(1, Math.min(3, z)); kaart.style.width = kaart.style.height = zoom * 100 + '%'; kaart.style.setProperty('--z', zoom); tekenKaart();
      rol.scrollLeft = mx * rol.scrollWidth - rol.clientWidth / 2; rol.scrollTop = my * rol.scrollHeight - rol.clientHeight / 2;
      var kn = d.querySelectorAll('[data-lkzoom]'); kn[0].disabled = zoom === 3; kn[1].disabled = zoom === 1; d.querySelector('[data-lkheel]').hidden = zoom === 1; rol.classList.toggle('lk-los', zoom > 1);
      var r1 = kaart.getBoundingClientRect(), f = r0.width / r1.width;
      if (stil() || !kaart.animate || !r0.width || (Math.abs(f - 1) < .01 && Math.abs(r0.left - r1.left) + Math.abs(r0.top - r1.top) < 4)) return;
      kaart.animate([{ transformOrigin: '0 0', transform: 'translate(' + (r0.left - r1.left) + 'px,' + (r0.top - r1.top) + 'px) scale(' + f + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    /* de spelersbus in jouw kleuren rijdt naar de gekozen club, met het aantal kilometers erbij. f: zo blijft alles even groot bij elke zoom */
    /* de bus die de club zelf ontwierp (clubbaas-bus.js), schuin van boven en in de richting waarin hij rijdt */
    function busje(c, f, g){ return '<g>' + B.svg(c, g.hoek, 3.7 * f) + '</g>'; }
    function boog(a, b){
      var dx = b.x - a.x, dy = b.y - a.y, ver = Math.sqrt(dx * dx + dy * dy), bocht = Math.min(70, ver * .22) * (dx < 0 ? 1 : -1), qx = (a.x + b.x) / 2 - dy / (ver || 1) * bocht, qy = (a.y + b.y) / 2 + dx / (ver || 1) * bocht;
      return { q: [a.x, a.y, qx, qy, b.x, b.y], ver: ver, hoek: Math.atan2(dy, dx), weg: 'M' + a.x + ' ' + a.y + 'Q' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + b.x + ' ' + b.y, mx: (a.x + b.x) / 4 + qx / 2, my: (a.y + b.y) / 4 + qy / 2 };
    }
    /* de wedstrijden van de volgende speelronde, die van jou voorop. Wie een divisie kiest, ziet alleen die bussen */
    function ritten(){
      if (!clubs) return [];
      return (info.ritten || []).map(function(w, i){ return { i: i, t: clubs[w[0]], u: clubs[w[1]] }; }).filter(function(w){ return w.t && w.u && P.plek(w.t.plaats) && P.plek(w.u.plaats) && (!div || w.t.div === div || w.t.jij || w.u.jij); })
        .sort(function(a, b){ return (b.t.jij || b.u.jij ? 1 : 0) - (a.t.jij || a.u.jij ? 1 : 0) || a.t.div - b.t.div || a.i - b.i; });
    }
    /* alle spelersbussen: elke uitclub rijdt naar het stadion van de thuisclub, wacht daar even en begint opnieuw. Verder weg duurt langer */
    var rijden = [];
    function verkeer(){
      rijden = [];
      var f = NL.breed / breedte;
      return ritten().map(function(w, n){
        var a = P.plek(w.u.plaats), b = P.plek(w.t.plaats), g = boog(a, b), jij = w.t.jij || w.u.jij, duur = (6 + P.km(a, b) / 22).toFixed(1), af = (n * 1.7 % duur).toFixed(1); if (!g.ver) return '';
        var m = Math.ceil(44 * (jij ? 1 : .74)), q = g.q, px = function(x, y){ return 'translate(' + ((x / f) - m).toFixed(1) + 'px,' + ((y + BOVEN) / f - m).toFixed(1) + 'px)'; };
        if (rijdt) rijden.push({ i: w.i, duur: duur * 1000, af: af * 1000, k: [0,.0425,.1,.17,.25,.34,.43,.52,.62,.72,.82,.91,1].map(function(t){ var e = t * t * (3 - 2 * t), n = 1 - e; return { offset: t * .8, transform: px(n * n * q[0] + 2 * n * e * q[2] + e * e * q[4], n * n * q[1] + 2 * n * e * q[3] + e * e * q[5]) }; }).concat({ offset: 1, transform: px(q[4], q[5]) }) });
        return '<svg class="lk-bus' + (jij ? ' lk-mijn' : '') + '" data-lkrit="' + w.i + '" width="' + 2 * m + '" height="' + 2 * m + '" viewBox="' + [-m, -m, 2 * m, 2 * m] + '" style="transform:' + px(g.mx, g.my) + '"><title>' + esc(w.u.naam) + ' rijdt naar ' + esc(w.t.naam) + '</title><circle r="20" fill="transparent"/>' + busje(w.u, jij ? 1 : .74, g) + '</svg>';
      }).join('');
    }
    function reis(ik, doel, club){
      var f = NL.breed / breedte, g = boog(ik, doel), weg = g.weg, mx = g.mx, my = g.my, ver = g.ver, km = P.km(ik, doel) + ' km', b = km.length * 8.5 + 16, bus = busje(club, f, g);
      if (!ver) return null;
      /* bij buren past er geen bus tussen de stadions */
      return { weg: '<path class="lk-weg" d="' + weg + '" stroke-width="' + (6 * f).toFixed(1) + '"/><path class="lk-lijn" d="' + weg + '" stroke-width="' + (2.5 * f).toFixed(1) + '" stroke-dasharray="' + (6 * f).toFixed(1) + ' ' + (6 * f).toFixed(1) + '"/>', bus: ver / f < 90 ? '' :
        '<g' + (stil() ? ' transform="translate(' + mx.toFixed(1) + ' ' + my.toFixed(1) + ')"' : '') + '>' + bus + '<g transform="translate(0 ' + (-34 * f).toFixed(1) + ') scale(' + f.toFixed(3) + ')"><rect class="lk-km" x="' + -b / 2 + '" y="-11" width="' + b + '" height="22" rx="11"/><text class="lk-kmt" y="4.500">' + km + '</text></g>' +
        (stil() ? '' : '<animateMotion dur="1.100s" begin="indefinite" fill="freeze" calcMode="spline" keyTimes="0;1" keyPoints="0;.5" keySplines=".3 0 .2 1" path="' + weg + '"/>') + '</g>' };
    }
    function tekenKaart(){
      var ik = mijnPlek(), h = null;
      tekenGrond();
      if (stand === 'kies'){
        kaart.className = 'lk-kaart lk-kiest'; d.querySelector('[data-lkbus]').hidden = true;
        laag.innerHTML = '<svg' + MAAT + '><g class="lk-stip">' + P.lijst.map(function(p){ return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (keus === p ? 0 : 5) + '"/>'; }).join('') + '</g></svg>' +
          (keus ? '<span class="lk-pin lk-jij lk-nieuw lk-valt" style="' + pct(keus) + '">' + samen(K.club, 54) + '<em>' + esc(keus.naam) + '</em></span>' : '');
        return;
      }
      breedte = kaart.clientWidth || 340;
      var doel = gekozen.length === 1 && !gekozen[0].jij ? P.plek(gekozen[0].plaats) : null, op = nieuw && clubs, namen = zoom >= 1.5;
      kaart.className = 'lk-kaart' + (op ? ' lk-begin' : '') + (namen ? ' lk-metnaam' : '') + (doel || rit ? ' lk-reis' : '');
      if (rit) h = reis(P.plek(rit.u.plaats), P.plek(rit.t.plaats), rit.u); else if (ik && doel) h = reis(ik, doel, K.club);
      var vk = doel || rit ? '' : verkeer(), bk = d.querySelector('[data-lkbus]'); bk.hidden = !ritten().length || stil(); bk.textContent = rijdt ? 'Bussen stil' : 'Bussen rijden';
      laag.innerHTML = '<svg' + MAAT + '>' + (h ? h.weg : '') + '</svg>' + groepen(zien(), breedte, namen ? 66 : 44, namen ? 60 : 42).sort(function(a, b){ return a.p.y - b.p.y; }).map(function(g, i){
        var n = g.clubs.length, jij = g.clubs.some(function(c){ return c.jij; }), aan = rit ? g.clubs.indexOf(rit.t) >= 0 || g.clubs.indexOf(rit.u) >= 0 : gekozen.length && g.clubs.indexOf(gekozen[0]) >= 0, voor = rit && aan ? (g.clubs.indexOf(rit.t) >= 0 ? rit.t : rit.u) : aan && doel ? gekozen[0] : g.clubs[0];
        var naam = n > 1 ? n + ' clubs in de buurt van ' + g.p.naam + ': ' + g.clubs.map(function(c){ return c.naam; }).join(', ') : g.clubs[0].naam + ', ' + g.p.naam;
        return '<button type="button" class="lk-pin' + (jij ? ' lk-jij' : '') + (jij && geland ? ' lk-valt' : '') + '" style="' + pct(g.p) + (op ? ';--i:' + i : '') + '" data-lkclubs="' + g.clubs.map(function(c){ return clubs.indexOf(c); }).join() + '" aria-pressed="' + !!aan + '" aria-label="' + esc(naam) + '">' + samen(voor, 48) + (n > 1 ? '<i>' + n + '</i>' : '') + '<em>' + esc(g.p.naam) + '</em></button>';
      }).join('') + (h && h.bus ? '<svg class="lk-busvak"' + MAAT + '>' + h.bus + '</svg>' : vk ? '<div class="lk-busvak">' + vk + '</div>' : '');
      rijden.forEach(function(r){ var e = laag.querySelector('.lk-busvak>[data-lkrit="' + r.i + '"]'); if (!e || !e.animate) return; var o = { duration: r.duur, delay: -r.af, iterations: Infinity }; e.animate(r.k, o); e.animate([{ opacity: 0, offset: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .84 }, { opacity: 0, offset: .92 }, { opacity: 0, offset: 1 }], o); });
      if (clubs) nieuw = geland = false;
      var am = h && laag.querySelector('animateMotion'); if (am && am.beginElement) am.beginElement();
    }
    function rij(c, i, alle){
      var een = alle.length === 1, naam = c.stadionNaam || 'Stadion van ' + c.naam, p = P.plek(c.plaats), ik = mijnPlek(), km = ik && !c.jij ? P.km(ik, p) : null, tg = K.liga && K.liga.tegen;
      return '<li' + (een ? ' class="lk-een"' : '') + '>' + logo(c, 40) + '<div><b>' + esc(c.naam) + '</b><span>' + esc(p.naam) + ', ' + esc(K.C.divNaam(c.div)) + '</span>' +
        (c.jij ? '<span>Dit is jouw club.</span>' : km === null ? '' : '<span>' + (ik === p ? 'Komt uit dezelfde plaats als jij.' : km + ' kilometer van jou, in een rechte lijn.') + '</span>') +
        (!c.jij && tg && tg.naam === c.naam ? '<span class="lk-tegen">Je volgende tegenstander</span>' : '') + '</div>' +
        '<div class="lk-stadion">' + (een && window.CBTEKEN ? '<div class="lk-groot" aria-hidden="true">' + window.CBTEKEN.stadionSvg(c.stadion, c) + '</div>' : stadion(c, 64)) + '<div><b>' + esc(naam) + '</b><span>Niveau ' + c.stadion + ', ' + K.munt(K.C.REGELS.plaatsen(c.stadion)) + ' plaatsen</span>' +
        (K.kan3d() ? '<button type="button" class="cb-link" data-lk3d="' + i + '" aria-label="Bekijk ' + esc(naam) + ' in 3D">Bekijk in 3D</button>' : '') + '</div></div></li>';
    }
    /* zonder keuze vertelt het paneel meteen iets: jouw club, je volgende tegenstander, je buren en de langste busreis */
    function kort(c, wat){
      var ik = mijnPlek(), p = P.plek(c.plaats);
      return '<button type="button" class="lk-tip" data-lkga="' + clubs.indexOf(c) + '">' + logo(c, 34) + '<span><small>' + wat + '</small><b>' + esc(c.naam) + '</b></span><span class="lk-ver">' + (c.jij || !ik ? esc(p.naam) : P.km(ik, p) + ' km') + '</span></button>';
    }
    function overzicht(z){
      var ik = mijnPlek(), jij = z.filter(function(c){ return c.jij; })[0], rest = z.filter(function(c){ return !c.jij; }), tg = K.liga && K.liga.tegen, prov = [], h = '', groot;
      if (!z.length) return '<p>Er staat nog geen club op de kaart. Wees de eerste.</p>';
      z.forEach(function(c){ var n = P.plek(c.plaats).prov; if (prov.indexOf(n) < 0) prov.push(n); });
      h = '<p class="lk-tel"><b>' + z.length + '</b> ' + (z.length === 1 ? 'club' : 'clubs') + ' in <b>' + prov.length + '</b> ' + (prov.length === 1 ? 'provincie' : 'provincies') + '. Tik op een stadion' + (ik ? ', dan rijdt je bus erheen.' : '.') + '</p><div class="lk-tips">';
      if (jij) h += kort(jij, 'Jouw club');
      var t = tg && rest.filter(function(c){ return c.naam === tg.naam; })[0]; if (t) h += kort(t, 'Je volgende tegenstander');
      if (ik && rest.length){
        rest.sort(function(a, b){ return P.km(ik, P.plek(a.plaats)) - P.km(ik, P.plek(b.plaats)); }); h += kort(rest[0], 'Dichtste buur');
        if (rest.length > 1) h += kort(rest[rest.length - 1], 'Langste busreis');
      }
      groot = z.slice().sort(function(a, b){ return b.stadion - a.stadion; }); if (groot.length > 2 && groot[0].stadion > groot[1].stadion) h += kort(groot[0], 'Grootste stadion');
      return h + '</div>';
    }
    /* de bussen van de volgende speelronde als lijst: ook te kiezen met het toetsenbord, want een rijdende bus is lastig te raken */
    function wanneer(){
      var C = K.C, dag = C.dagVan(info.om), x = new Date(dag + 'T12:00:00Z');
      return dag === C.dagVan(K.nu ? K.nu() : Date.now()) ? 'Vandaag om 12.00 uur' : ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'][x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][x.getUTCMonth()] + ' om 12.00 uur';
    }
    function ritKnop(w){
      return '<button type="button" class="lk-tip lk-rit" data-lkrit="' + w.i + '">' + logo(w.u, 30) + '<span><small>' + (w.t.jij ? 'Komt naar jou toe' : w.u.jij ? 'Jouw bus' : 'Rijdt naar') + '</small><b>' + (w.t.jij ? esc(w.u.naam) : w.u.jij ? 'Naar ' + esc(w.t.naam) : esc(w.t.naam)) + '</b></span><span class="lk-ver">' + P.km(P.plek(w.u.plaats), P.plek(w.t.plaats)) + ' km</span></button>';
    }
    var ONTWERP = K.club.bus ? '<button type="button" class="cb-knop cb-blauw" data-lkmaak>Ontwerp je spelersbus</button>' : '';
    function bussen(){
      var l = ritten(), mijn = { jij: 'Zet je club op de kaart, dan rijdt jouw bus mee.', ander: 'Jouw bus rijdt nu niet. Je tegenstander koos nog geen plaats.', computer: 'Jouw bus rijdt nu niet. Je speelt tegen een computerclub.' }[info.mijn] || '';
      if (!info.om || (!l.length && !mijn)) return ONTWERP ? '<h3 class="lk-kopje">Spelersbussen</h3>' + ONTWERP : '';
      return '<h3 class="lk-kopje">Spelersbussen</h3><p class="lk-tel">' + (l.length ? wanneer() + ' is de volgende speelronde. ' + (l.length === 1 ? 'Deze bus is' : 'Deze bussen zijn') + ' onderweg.' : '') + (mijn ? (l.length ? ' ' : '') + mijn : '') + '</p>' + ONTWERP +
        (l.length ? '<div class="lk-tips">' + l.slice(0, 4).map(ritKnop).join('') + '</div>' + (l.length > 4 ? '<details class="lk-meer"><summary>Nog ' + (l.length - 4) + (l.length === 5 ? ' bus' : ' bussen') + '</summary><div class="lk-tips">' + l.slice(4).map(ritKnop).join('') + '</div></details>' : '') : '') +
        (info.zonder && info.mijn !== 'jij' ? '<p class="cb-klein">' + (info.zonder === 1 ? 'Eén wedstrijd zie' : info.zonder + ' wedstrijden zie') + ' je hier niet, want daar koos een club nog geen plaats.</p>' : '');
    }
    function ritUit(){
      var km = P.km(P.plek(rit.u.plaats), P.plek(rit.t.plaats));
      return '<p class="lk-tel"><b>' + esc(rit.u.naam) + '</b> rijdt ' + km + ' kilometer naar <b>' + esc(rit.t.naam) + '</b>. ' + wanneer() + ' begint de wedstrijd.</p><div class="lk-tips">' + kort(rit.u, 'Uitclub') + kort(rit.t, 'Thuisclub') + '</div>' + (rit.u.jij ? ONTWERP : '<button type="button" class="cb-knop cb-rand" data-lkbekijk>Bekijk deze bus' + (K.kan3d() ? ' in 3D' : '') + '</button>');
    }
    function tekenZij(){
      if (stand === 'kies'){
        kop.textContent = 'Kies een plaats voor je club';
        var prov = []; P.lijst.forEach(function(p){ if (prov.indexOf(p.prov) < 0) prov.push(p.prov); });
        zij.innerHTML = '<p>Tik op de kaart, of kies uit de lijst. Je mag elke plaats kiezen. Het hoeft niet te zijn waar je woont.</p>' +
          '<label class="cb-veld"><span>Plaats</span><select id="lkPlaats"><option value="">Kies een plaats</option>' + prov.map(function(n){
            return '<optgroup label="' + n + '">' + P.lijst.filter(function(p){ return p.prov === n; }).map(function(p){ return '<option value="' + p.id + '"' + (p === keus ? ' selected' : '') + '>' + esc(p.naam) + '</option>'; }).join('') + '</optgroup>';
          }).join('') + '</select></label><p class="lk-keus" id="lkKeus" aria-live="polite"></p><p class="cb-klein">Iedereen in de competitie ziet deze plaats. Je kunt hem altijd veranderen.</p><p class="cb-fout" id="lkFout" role="alert" hidden></p>' +
          '<div class="lk-knoppen"><button type="button" class="cb-knop cb-blauw" id="lkBewaar"></button><button type="button" class="cb-knop cb-rand" data-lkstand="kijk">Terug naar de kaart</button></div>' +
          (mijnPlek() ? '<button type="button" class="cb-link" id="lkWeg">Haal mijn club van de kaart</button>' : '');
        return keusTekst();
      }
      kop.textContent = 'Clubs op de kaart';
      if (!clubs){ zij.innerHTML = mis ? '<p>De kaart laden lukte niet.</p><button type="button" class="cb-knop cb-blauw" id="lkOpnieuw">Probeer opnieuw</button>' : '<p role="status">De clubs worden opgehaald...</p>'; return; }
      var divs = [], z = zien(), ik = mijnPlek(); clubs.forEach(function(c){ if (divs.indexOf(c.div) < 0) divs.push(c.div); }); divs.sort(function(a, b){ return a - b; });
      zij.innerHTML = (divs.length > 1 ? '<label class="cb-veld"><span>Welke clubs</span><select id="lkDiv"><option value="0">Alle divisies</option>' + divs.map(function(n){ return '<option value="' + n + '"' + (n === div ? ' selected' : '') + '>' + esc(K.C.divNaam(n)) + '</option>'; }).join('') + '</select></label>' : '') +
        '<div id="lkInfo" aria-live="polite">' + (rit ? '<button type="button" class="cb-link lk-terug" data-lkterug>Terug naar het overzicht</button>' + ritUit() : gekozen.length ? '<button type="button" class="cb-link lk-terug" data-lkterug>Terug naar het overzicht</button><ul class="lk-lijst">' + gekozen.map(rij).join('') + '</ul>' : overzicht(z) + bussen()) + '</div>' +
        '<button type="button" class="cb-knop ' + (ik ? 'cb-rand' : 'cb-blauw') + '" data-lkstand="kies">' + (ik ? 'Verander mijn plaats' : 'Zet mijn club op de kaart') + '</button>';
    }
    function keusTekst(){
      var b = d.querySelector('#lkBewaar'), zelfde = keus === mijnPlek();
      d.querySelector('#lkKeus').innerHTML = keus ? '<b>' + esc(keus.naam) + '</b> <span>' + esc(keus.prov) + '</span>' : 'Nog niets gekozen';
      b.textContent = !keus ? 'Kies eerst een plaats' : zelfde ? 'Hier staat je club al' : 'Kies ' + keus.naam; b.disabled = !keus || zelfde || bezig;
    }
    function teken(){ tekenZij(); tekenKaart(); }
    function kies(p){ keus = p; d.querySelector('#lkPlaats').value = p ? p.id : ''; keusTekst(); tekenKaart(); }
    function haal(){
      mis = false; tekenZij();
      K.api('/landkaart').then(function(j){ if (j && Array.isArray(j.clubs)) { clubs = j.clubs; info = j; } else mis = true; }, function(){ mis = true; }).then(function(){ if (d.isConnected && stand === 'kijk') teken(); });
    }
    function bewaar(id){
      if (bezig) return; bezig = true; keusTekst();
      var fout = function(t){ var f = d.querySelector('#lkFout'); if (f){ f.textContent = t; f.hidden = false; } };
      K.api('/plaats', { plaats: id }).then(function(j){
        bezig = false; if (!j || !j.club){ if (stand === 'kies') keusTekst(); return fout((j && j.fout ? j.fout.charAt(0).toUpperCase() + j.fout.slice(1) : 'Opslaan lukte niet. Probeer het nog eens') + '.'); }
        K.club = j.club; keus = mijnPlek(); stand = 'kijk'; geland = !!id; gekozen = []; rit = null; clubs = null; teken(); haal(); kop.focus({ preventScroll: true });
        K.melding(id ? 'Je club staat nu op de kaart bij ' + keus.naam + '.' : 'Je club staat niet meer op de kaart.');
        var m = document.getElementById('cbKaartMini'); if (m) mini(m);
        [].forEach.call(document.querySelectorAll('[data-lkplaats]'), function(e){ e.textContent = tekst(); });
      }, function(){ bezig = false; if (stand === 'kies') keusTekst(); fout('Opslaan lukte niet. Probeer het nog eens.'); });
    }
    /* een groep clubs: vlieg erheen, dan staan ze los van elkaar. Een club buiten beeld: schuif erheen */
    function toon(lijst){
      gekozen = lijst; rit = null; tekenZij(); var p = P.plek(lijst[0].plaats), ik = mijnPlek();
      if (lijst.length > 1 && zoom < 2.5 && groepen(lijst, rol.clientWidth * 2.5, 66, 60).length > 1) return zetZoom(2.5, { x: lijst.reduce(function(a, c){ return a + P.plek(c.plaats).x; }, 0) / lijst.length, y: lijst.reduce(function(a, c){ return a + P.plek(c.plaats).y; }, 0) / lijst.length });
      if (lijst.length === 1 && zoom > 1 && ik && !lijst[0].jij){   /* de hele busreis in beeld */
        var br = Math.abs(p.x - ik.x) / NL.breed + .25, ho = Math.abs(p.y - ik.y) / HOOG + .25; return zetZoom(Math.min(zoom, 1 / br, 1 / ho), { x: (p.x + ik.x) / 2, y: (p.y + ik.y) / 2 });
      }
      if (zoom > 1) zetZoom(zoom, p); else tekenKaart();
    }
    function focusOp(q){ var b = d.querySelector(q); if (b) b.focus({ preventScroll: true }); }
    function toonRit(i){
      rit = ritten().filter(function(w){ return w.i === i; })[0] || null; gekozen = []; tekenZij(); if (!rit) return tekenKaart();
      var a = P.plek(rit.u.plaats), b = P.plek(rit.t.plaats), z = zoom === 1 ? 1 : Math.min(zoom, 1 / (Math.abs(a.x - b.x) / NL.breed + .25), 1 / (Math.abs(a.y - b.y) / HOOG + .25));
      if (zoom > 1) zetZoom(z, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); else tekenKaart();
    }
    /* slepen met de muis. Een vinger schuift het venster zelf al */
    rol.addEventListener('pointerdown', function(e){ sleep = e.pointerType === 'mouse' && e.button === 0 && zoom > 1 ? { x: e.clientX, y: e.clientY, l: rol.scrollLeft, t: rol.scrollTop, ver: false } : null; });
    d.addEventListener('pointermove', function(e){
      if (!sleep || !e.buttons) return; var x = e.clientX - sleep.x, y = e.clientY - sleep.y;
      if (!sleep.ver && Math.abs(x) + Math.abs(y) < 6) return; sleep.ver = true; rol.classList.add('lk-sleept'); rol.scrollLeft = sleep.l - x; rol.scrollTop = sleep.t - y;
    });
    d.addEventListener('pointerup', function(){ rol.classList.remove('lk-sleept'); if (sleep && sleep.ver) setTimeout(function(){ sleep = null; }, 0); });
    /* knijpen met twee vingers: eerst het beeld rekken, bij loslaten echt inzoomen */
    var knijp = null;
    function tussen(e){ var a = e.touches[0], b = e.touches[1], x = a.clientX - b.clientX, y = a.clientY - b.clientY; return { d: Math.sqrt(x * x + y * y), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; }
    rol.addEventListener('touchstart', function(e){ if (e.touches.length !== 2) return; var m = tussen(e), r = kaart.getBoundingClientRect(); e.preventDefault(); knijp = { d: m.d || 1, f: 1, x: m.x - r.left, y: m.y - r.top, om: { x: (m.x - r.left) / r.width * NL.breed, y: (m.y - r.top) / r.height * HOOG - BOVEN } }; }, { passive: false });
    rol.addEventListener('touchmove', function(e){ if (!knijp || e.touches.length !== 2) return; e.preventDefault(); knijp.f = Math.max(1 / zoom, Math.min(3 / zoom, tussen(e).d / knijp.d)); kaart.style.transformOrigin = knijp.x + 'px ' + knijp.y + 'px'; kaart.style.transform = 'scale(' + knijp.f + ')'; }, { passive: false });
    function los(){ if (!knijp) return; var q = knijp; knijp = null; zetZoom(zoom * q.f, q.om); }
    rol.addEventListener('touchend', los); rol.addEventListener('touchcancel', los);
    d.addEventListener('click', function(e){
      var t = e.target, z = t.closest('[data-lkzoom]'), d3 = t.closest('[data-lk3d]'), b = t.closest('[data-lkclubs]'), s = t.closest('[data-lkstand]'), ga = t.closest('[data-lkga]');
      if (sleep && sleep.ver){ sleep = null; return; }
      if (t === d || t.closest('[data-lkdicht]')) return d.close();
      if (z) return zetZoom(zoom + +z.getAttribute('data-lkzoom') * .5, zoom === 1 ? (stand === 'kies' ? keus : gekozen.length ? P.plek(gekozen[0].plaats) : mijnPlek()) : null);
      if (t.closest('[data-lkheel]')){ zetZoom(1); return d.querySelector('[data-lkzoom="1"]').focus({ preventScroll: true }); }
      if (t.closest('[data-lkbus]')){ rijdt = !rijdt; try { localStorage.setItem('cbBussen', rijdt ? '1' : '0'); } catch (x){} return tekenKaart(); }
      if (t.closest('[data-lkrit]')){ toonRit(+t.closest('[data-lkrit]').getAttribute('data-lkrit')); d.scrollTop = 0; return kop.focus({ preventScroll: true }); }
      if (t.closest('[data-lkmaak]')) return K.later(function(X){ X.busOpen(t.closest('button'), null, function(){ clubs.forEach(function(c){ if (c.jij) c.bus = K.club.bus; }); tekenKaart(); focusOp('[data-lkmaak]'); }); });
      if (t.closest('[data-lkbekijk]')) return K.later(function(X){ X.busOpen(t.closest('button'), rit.u, function(){ focusOp('[data-lkbekijk]'); }); });
      if (t.closest('[data-lkterug]')){ gekozen = []; rit = null; teken(); return kop.focus({ preventScroll: true }); }
      if (ga){ toon([clubs[+ga.getAttribute('data-lkga')]]); d.scrollTop = 0; return kop.focus({ preventScroll: true }); }
      if (d3){ var c3 = gekozen[+d3.getAttribute('data-lk3d')]; if (c3) K.later(function(X){ X.stadion3d(c3, d3); }); return; }
      if (b){ var w = b.getAttribute('data-lkclubs'); toon(w.split(',').map(function(i){ return clubs[+i]; })); var n = d.querySelector('[data-lkclubs="' + w + '"]') || d.querySelector('.lk-pin[aria-pressed=true]'); if (n) n.focus({ preventScroll: true }); return; }
      if (s){ rit = null; stand = s.getAttribute('data-lkstand'); keus = mijnPlek(); teken(); d.scrollTop = 0; kop.focus({ preventScroll: true }); if (stand === 'kijk' && !clubs) haal(); return; }
      if (t.id === 'lkBewaar' && keus) return bewaar(keus.id);
      if (t.id === 'lkWeg') return bewaar('');
      if (t.id === 'lkOpnieuw') return haal();
      if (stand === 'kies' && !bezig && t.closest('#lkKaart')){ var r = kaart.getBoundingClientRect(); kies(dichtst((e.clientX - r.left) / r.width * NL.breed, (e.clientY - r.top) / r.height * HOOG - BOVEN)); }
    });
    d.addEventListener('change', function(e){
      if (e.target.id === 'lkPlaats') kies(P.plek(e.target.value));
      if (e.target.id === 'lkDiv'){ div = +e.target.value; gekozen = []; rit = null; teken(); d.querySelector('#lkDiv').focus({ preventScroll: true }); }
    });
    function maat(){ if (stand === 'kijk' && clubs && Math.abs(kaart.clientWidth - breedte) > 8) tekenKaart(); }
    window.addEventListener('resize', maat);
    /* ligt er een ander venster overheen (de bus of het stadion in 3D), dan staan de bussen stil: anders rekent de browser onzichtbaar door */
    function bedekt(){ var v = laag.querySelector('.lk-busvak'), vol = !!document.querySelector('.tn-dlg,#cb3dk'); if (v && v.pauseAnimations) v[vol ? 'pauseAnimations' : 'unpauseAnimations'](); else if (v) [].forEach.call(v.children, function(e){ if (e.getAnimations) e.getAnimations().forEach(function(a){ if (vol) a.pause(); else a.play(); }); }); }
    var kijker = new MutationObserver(bedekt); kijker.observe(document.body, { childList: true }); if (document.querySelector('.cb')) kijker.observe(document.querySelector('.cb'), { childList: true });
    d.addEventListener('close', function(){ kijker.disconnect(); window.removeEventListener('resize', maat); d.remove(); if (van && van.isConnected) van.focus({ preventScroll: true }); });
    (document.querySelector('.cb') || document.body).appendChild(d); d.showModal(); teken(); if (stand === 'kijk') haal(); kop.focus({ preventScroll: true });
  }
  function tekst(){ return K.club.plaats ? 'Je club staat bij ' + K.club.plaats.naam + '.' : 'Je club staat nog niet op de kaart.'; }
  window.CBLANDKAART = { open: open, mini: mini, stadion: stadion, groepen: groepen, dichtst: dichtst };
})();
