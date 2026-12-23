/* Clubbaas: 'Jouw seizoen' en 'Volg een talent'. window.CBSEIZOEN. Laadt pas als je er iets van opent (metSeizoen in clubbaas.js).

   open(d, g, L)        het filmpje en de drie rekenvragen, in het venster d van het seizoensoverzicht (geen tweede venster).
                        g: het seizoen uit club.geschiedenis, L: CBLATER (voor het doelfilmpje uit de krant)
   kiesTalent(d, kop)   het talent kiezen dat je volgt. Met d: als stap in het venster van de jeugddag, zonder d: een eigen venster */
(function(){
  'use strict';
  var K = window.CBKERN; if (!K) return;
  if (!document.querySelector('link[href*="clubbaas-seizoen.css"]')){
    var st = document.createElement('link'); st.rel = 'stylesheet'; st.href = (document.currentScript && document.currentScript.src || 'clubbaas-seizoen.js').replace(/clubbaas-seizoen\.js/, 'clubbaas-seizoen.css'); document.head.appendChild(st);
  }
  function esc(t){ return K.esc(t); }
  /* het goede antwoord met de eenheid erbij: 1 goal, 12 goals, 45% */
  function metEenheid(q){ return esc(q.juist) + (q.e === '%' ? '%' : ' ' + esc(q.juist === '1' ? { goals: 'goal', punten: 'punt', wedstrijden: 'wedstrijd', clubs: 'club' }[q.e] || q.e : q.e)); }
  function kom(x){ return String(x).replace('.', ','); }
  function goals(n){ return n === 1 ? '1 goal' : n + ' goals'; }
  function logo(c, m){ return K.C.clubLogo(c, m); }
  /* een speler ziet er overal hetzelfde uit als op zijn spelerskaart: in het thuistenue, een keeper in het keepersshirt */
  function gezicht(naam, m, pos){
    if (!window.AVATAR) return ''; if (!K.C.gezichtTenue) return AVATAR.svg(naam, m);
    var c = K.club, tn = c.tenues || (K.C.tenues ? K.C.tenues(c) : { thuis: { k1: c.k1, k2: c.k2, patroon: c.patroon } }), s = c.spelers.filter(function(x){ return x.naam === naam; })[0];
    return K.C.gezichtTenue(naam, m, (pos || (s && s.pos)) === 'KEE' && tn.keeper ? tn.keeper : tn.thuis);
  }

  /* ---------- het filmpje ---------- */
  function tafereel(cls, h){ return '<div class="cs-t ' + cls + '">' + h + '</div>'; }
  function bord(w){
    var A = w.clubs[0], B = w.clubs[1];
    return '<div class="cs-bord"><span class="' + (w.k === 0 ? 'mijn' : '') + '">' + logo(A, 96) + '<b>' + esc(A.naam) + '</b></span><strong>' + w.s[0] + '<i>-</i>' + w.s[1] + '</strong><span class="' + (w.k === 1 ? 'mijn' : '') + '">' + logo(B, 96) + '<b>' + esc(B.naam) + '</b></span></div>';
  }
  /* de smalle scorebalk in een doelpunt; de stand verspringt pas bij GOAL! */
  function balk(w, stand){
    var A = w.clubs[0], B = w.clubs[1];
    return '<div class="cs-balk"><span>' + logo(A, 40) + '<i>' + esc(A.naam) + '</i></span><b>' + stand + '</b><span>' + logo(B, 40) + '<i>' + esc(B.naam) + '</i></span></div>';
  }
  /* de taferelen: { ms, h: het beeld, t: de zin eronder (ook voor de schermlezer) }. Bij een doelpunt ook f: de zin vooraf en de nieuwe stand.
     Punten en aantal wedstrijden staan met opzet niet in de zinnen: daar gaan de rekenvragen over */
  var GOALT = 3600;
  function taferelen(g, film, L, stil){
    var c = K.club, l = [], N = g.w + g.g + g.v, heel = film && film.n === N, div = K.C.divNaam(g.div), top = (heel && film.top) || (g.topscorer ? { naam: g.topscorer.naam, g: g.topscorer.g } : film && film.top) || null;
    var naam = g.naam || c.naam;
    l.push({ ms: 4500, h: tafereel('cs-begin', '<div class="cs-logo">' + logo(c, 150) + '</div><p class="cs-hand">jouw seizoen</p><h3>Seizoen ' + g.seizoen + '</h3><p>' + esc(naam) + '</p>'),
      t: naam + ' speelde in de ' + div + '.' + (heel && film.eerste > 1 ? ' Je begon in ronde ' + film.eerste + '.' : '') });
    ((film && film.goals) || []).forEach(function(x, i, alle){
      var ander = x.clubs[1 - x.k], f = x.film, voor = f.stand.slice(); voor[x.k]--;
      var na = f.stand.join('\u2060-\u2060'), was = voor.join('\u2060-\u2060');
      l.push({ ms: 6500, f: { t: 'Minuut ' + f.m + ', ' + (x.k ? 'uit bij ' : 'thuis tegen ') + ander.naam + '. Het staat ' + was + '.', na: na }, h: tafereel('cs-goal', L.doelFilm({ film: f, clubs: x.clubs, score: x.score }, stil, { duur: '6.4s', keer: 1, gz: gezicht, balk: function(){ return balk(x, was); }, label: alle.length > 1 ? 'Mooiste goals: ' + (i + 1) + ' van ' + alle.length : 'Mooiste goal' })),
        t: f.naam + ' scoort in minuut ' + f.m + (x.k ? ' uit bij ' : ' thuis tegen ') + ander.naam + (f.sh === 'pen' ? ', uit een strafschop' : f.sh === 'vrij' ? ', uit een vrije trap' : f.sh === 'hoek' ? ', na een hoekschop' : f.asNaam ? ', na een pass van ' + f.asNaam : '') + '. Het wordt ' + na + '.' });
    });
    var held = function(n, sub, zin){ l.push({ ms: 5500, h: tafereel('cs-held', '<div class="cs-gz" style="--ring:' + esc(c.k1 || '#83A5F2') + '">' + gezicht(n, 170) + '</div><div><p class="cs-hand">' + sub[0] + '</p><h3>' + esc(n) + '</h3><p class="cs-getal"><b>' + sub[1] + '</b> ' + sub[2] + '</p></div>'), t: zin }); };
    if (top) held(top.naam, ['topscorer', top.g, top.g === 1 ? 'goal' : 'goals'], top.naam + ' was je topscorer met ' + goals(top.g) + (top.a ? ' en ' + (top.a === 1 ? '1 assist' : top.a + ' assists') : '') + '.');
    else if (heel && film.beste) held(film.beste.naam, ['beste speler', kom(film.beste.c.toFixed(1)), 'gemiddeld'], film.beste.naam + ' was je beste speler. Hij kreeg gemiddeld een ' + kom(film.beste.c.toFixed(1)) + '.');
    var w = heel && (film.groot || film.dicht);
    if (w){
      var zelf = w.s[w.k], hun = w.s[1 - w.k], tg = w.clubs[1 - w.k].naam;
      l.push({ ms: 5500, h: tafereel('cs-uitslag', '<p class="cs-hand">' + (film.groot ? 'grootste zege' : zelf === hun ? 'knapste gelijkspel' : 'dicht bij een punt') + '</p>' + bord(w)),
        t: (film.groot ? 'Je grootste zege was tegen ' + tg + ', in ronde ' + w.r + '.' : zelf === hun ? 'Tegen ' + tg + ' speelde je gelijk, in ronde ' + w.r + '.' : 'Tegen ' + tg + ' scheelde het het minst, in ronde ' + w.r + '.') });
    } else if (g.groot) l.push({ ms: 5500, h: tafereel('cs-uitslag', '<p class="cs-hand">grootste zege</p><p class="cs-los">' + g.groot.voor + '-' + g.groot.tegen + '</p>'), t: 'Je grootste zege was tegen ' + g.groot.naam + '.' });
    /* de eindplek: elke club een trede, de jouwe met je logo */
    var van = Math.max(g.van || 0, g.plek), trap = '';
    for (var i = van; i >= 1; i--) trap += '<i class="' + (i === g.plek ? 'ik' : '') + '" style="--h:' + Math.round(16 + 84 * (van - i) / Math.max(1, van - 1)) + '%">' + (i === g.plek ? '<span>' + logo(c, 44) + '</span>' : '') + '</i>';
    l.push({ ms: 6000, h: tafereel('cs-plek', '<div><p class="cs-hand">' + (g.plek === 1 ? 'kampioen' : 'eindplek') + '</p><h3>' + g.plek + 'e<small> van ' + van + '</small></h3></div><div class="cs-trap">' + trap + '</div>'),
      t: g.plek === 1 ? 'Je werd kampioen van de ' + div + '.' : 'Je eindigde als ' + g.plek + 'e in de ' + div + '.' });
    return l;
  }

  function open(d, g, L){
    var lijf = d.querySelector('.cb-szlijf'), el = document.createElement('div'), stil = K.rustig(), niv = +(K.ls('cb-niv') || K.ls('tb-niv') || 2) || 2;
    el.className = 'cs'; el.innerHTML = '<h2 class="cs-kop" tabindex="-1">Jouw seizoen ' + g.seizoen + '</h2><p class="cs-wacht" role="status">Even je wedstrijden erbij pakken.</p>';
    lijf.hidden = true; d.classList.add('cs-aan'); d.appendChild(el); d.scrollTop = 0; kopNa();
    var film = null, vr = null, tl = [], nr = 0, tijd = 0, loopt = false, vorigeT = 0, klok = 0;
    function kopNa(){ var k = el.querySelector('.cs-kop'); if (k) k.focus({ preventScroll: true }); d.scrollTop = 0; }
    function terug(){ stop(); el.remove(); lijf.hidden = false; d.classList.remove('cs-aan', 'cs-film'); d.scrollTop = 0; var b = d.querySelector('[data-szfilm]'); if (b){ if (vr && vr.lijst.every(function(q){ return q.klaar; })){ b.textContent = 'Bekijk jouw seizoen nog eens'; b.parentNode.querySelector('small').textContent = 'Een kort filmpje.'; } b.focus({ preventScroll: true }); } }
    function stop(){ loopt = false; clearInterval(klok); klok = 0; }
    /* een eigen klok: hij staat stil bij Pauze, in een ander tabblad en als het venster dicht is */
    function start(){ stop(); loopt = true; vorigeT = Date.now(); klok = setInterval(tik, 100); }
    function tik(){
      if (!el.isConnected || !d.open) return stop();
      var t = Date.now(), over = Math.min(400, t - vorigeT); vorigeT = t; if (document.hidden) return;
      tijd += over; if (tijd >= GOALT) doelpunt(); var b = el.querySelector('.cs-stip.nu i'); if (b) b.style.width = Math.min(100, 100 * tijd / tl[nr].ms) + '%';
      if (tijd >= tl[nr].ms){ if (nr + 1 < tl.length) toon(nr + 1); else { stop(); vragen(); } }
    }
    function beeld(aan){
      var doek = el.querySelector('.cs-doek'); if (!doek) return;
      doek.classList.toggle('stil', !aan);
      doek.querySelectorAll('svg.kr-filmlaag').forEach(function(s){ try { if (aan) s.unpauseAnimations(); else s.pauseAnimations(); } catch (e){} });
      var p = el.querySelector('[data-cspauze]'); if (p){ p.textContent = aan ? 'Pauze' : 'Verder'; }
    }
    function speler(){
      tl = taferelen(g, film, L, stil); nr = 0; d.classList.add('cs-film');
      el.innerHTML = '<h2 class="cs-kop" tabindex="-1">Jouw seizoen ' + g.seizoen + '</h2><div class="cs-stippen" aria-hidden="true">' + tl.map(function(){ return '<span class="cs-stip"><i></i></span>'; }).join('') + '</div>' +
        '<div class="cs-doek"></div><p class="cs-zin" aria-hidden="true"></p><p class="sronly cs-zeg" aria-live="polite"></p>' +
        '<div class="cs-knoppen"><button type="button" class="cb-knop cb-rand" data-csstap="-1">Vorige</button>' + (stil ? '' : '<button type="button" class="cb-knop cb-blauw" data-cspauze="1">Pauze</button>') + '<button type="button" class="cb-knop ' + (stil ? 'cb-koraal' : 'cb-rand') + '" data-csstap="1">Volgende</button><button type="button" class="cb-knop cb-rand cs-over" data-csover="1">' + (vr && vr.lijst.some(function(q){ return !q.klaar; }) ? 'Naar de vragen' : 'Overslaan') + '</button></div>';
      kopNa(); toon(0); if (!stil) start();
    }
    function toon(i){
      nr = i; tijd = 0; vorigeT = Date.now();
      el.querySelector('.cs-doek').innerHTML = tl[i].h; valt = !!tl[i].f;
      if (valt) el.querySelector('.cs-zin').textContent = tl[i].f.t; else zeg(tl[i].t);
      el.querySelectorAll('.cs-stip').forEach(function(s, n){ s.classList.toggle('af', n < i || (stil && n === i)); s.classList.toggle('nu', n === i); s.firstChild.style.width = ''; });
      var v = el.querySelector('[data-csstap="-1"]'); if (v.disabled !== (i === 0)){ if (i === 0 && document.activeElement === v) el.querySelector('[data-csstap="1"]').focus({ preventScroll: true }); v.disabled = i === 0; }
      /* staat het filmpje op pauze en blader je door, dan zie je het doelpunt meteen */
      var s = el.querySelector('svg.kr-filmlaag'), door = loopt || stil || !klokOoit; if (!door && valt) tijd = GOALT + 700;
      if (s) try { s.setCurrentTime(tijd / 1000); } catch (e){}
      beeld(door); klokOoit = true; if (valt && (stil || tijd)) doelpunt();
    }
    var klokOoit = false, valt = false;
    /* de zin eronder; de schermlezer krijgt elke zin een keer, bij een doelpunt pas als de bal erin ligt */
    function zeg(t){ el.querySelector('.cs-zin').textContent = t; el.querySelector('.cs-zeg').textContent = t; }
    function doelpunt(){ if (!valt) return; valt = false; zeg(tl[nr].t); var b = el.querySelector('.cs-balk b'); if (b){ b.textContent = tl[nr].f.na; b.className = 'nieuw'; } }
    /* ---------- drie rekenvragen met je eigen cijfers ---------- */
    function vragen(){
      stop(); d.classList.remove('cs-film'); if (!vr || !vr.lijst.length) return terug();
      var i = vr.lijst.map(function(q){ return !!q.klaar; }).indexOf(false); if (i < 0) return klaar(); vraag(i);
    }
    var NIV = ['', 'vmbo-bb', 'vmbo-kgt', 'havo', 'vwo'];
    function vraag(i, fout){
      var q = vr.lijst[i], n = vr.lijst.length;
      el.innerHTML = '<p class="cb-update-sub">reken na</p><h2 class="cs-kop" tabindex="-1">Vraag ' + (i + 1) + ' van ' + n + '</h2><p class="cs-vraag" id="csVraag">' + esc(q.v) + '</p>' +
        (q.klaar ? '<div class="cs-uit ' + (q.goed ? 'goed' : 'mis') + '" role="status" tabindex="-1"><b>' + (q.goed ? 'Goed!' + (q.m ? ' +' + q.m + ' munten' : '') : 'Niet goed. Het antwoord is ' + metEenheid(q) + '.') + '</b><p>' + esc(q.u) + '</p></div><div class="cs-knoppen"><button type="button" class="cb-knop cb-koraal" data-csverder="1">' + (vr.lijst.some(function(x){ return !x.klaar; }) ? 'Volgende vraag' : 'Klaar') + '</button></div>'
        : (q.n ? '<div class="cs-uit nog" role="status"><b>' + esc(q.k) + ' is nog niet goed.</b><p>' + esc(q.h) + ' Je tweede kans is ' + q.waard + ' munten waard.</p></div>' : '') +
          '<form class="cs-vorm"><label for="csIn">Jouw antwoord</label><span class="cs-in"><input id="csIn" type="text" inputmode="decimal" autocomplete="off" maxlength="12" aria-describedby="csVraag csFout"><em>' + esc(q.e) + '</em></span><button type="submit" class="cb-knop cb-koraal">Nakijken</button></form><p class="cs-fout" id="csFout" role="alert">' + esc(fout || '') + '</p>' +
          '<div class="cs-knoppen"><small>' + (q.n ? '' : 'In een keer goed: +' + q.waard + ' munten, bovenop je dagmaximum. ') + 'Niveau ' + NIV[vr.niv] + ', zoals bij Vragen.</small><button type="button" class="cb-knop cb-rand" data-csterug="1">Later</button></div>');
      d.scrollTop = 0; var f = el.querySelector('#csIn') || el.querySelector('.cs-uit'); if (f) f.focus({ preventScroll: true });
      el.dataset.i = i;
    }
    function klaar(){
      var goed = vr.lijst.filter(function(q){ return q.goed; }).length, m = vr.lijst.reduce(function(a, q){ return a + (q.m || 0); }, 0);
      el.innerHTML = '<p class="cb-update-sub">reken na</p><h2 class="cs-kop" tabindex="-1">' + (goed === vr.lijst.length ? 'Alles goed!' : 'Klaar!') + '</h2><p class="cs-vraag">Je had ' + goed + ' van de ' + vr.lijst.length + ' vragen goed' + (m ? ' en verdiende daarmee ' + m + ' munten' : '') + '.</p>' +
        '<ul class="cs-lijst">' + vr.lijst.map(function(q){ return '<li class="' + (q.goed ? 'goed' : 'mis') + '"><span>' + esc(q.v) + '</span><b>' + metEenheid(q) + '</b><small>' + esc(q.u) + '</small></li>'; }).join('') + '</ul>' +
        '<div class="cs-knoppen"><button type="button" class="cb-knop cb-rand" data-csweer="1">Filmpje nog eens</button><button type="button" class="cb-knop cb-koraal" data-csterug="1">Terug naar het overzicht</button></div>';
      kopNa();
    }
    el.addEventListener('submit', function(e){
      e.preventDefault(); var i = +el.dataset.i, v = el.querySelector('#csIn'), b = el.querySelector('[type=submit]'), t = v.value.trim(), f = el.querySelector('#csFout');
      if (!/\d/.test(t)){ f.textContent = 'Typ een getal, bijvoorbeeld 12 of 1,5.'; v.focus(); return; }
      b.disabled = true;
      K.api('/seizoen-antwoord', { sz: g.seizoen, i: i, tekst: t }).then(function(j){
        if (!el.isConnected) return;
        if (j.club){ K.club = j.club; K.tekenBalk(); }
        if (j.vragen) vr = j.vragen;
        if (j.fout && !j.vragen){ b.disabled = false; f.textContent = j.fout.charAt(0).toUpperCase() + j.fout.slice(1) + '.'; v.focus(); return; }
        vraag(i);
      });
    });
    el.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-csterug')) return terug();
      if (b.hasAttribute('data-csover') || b.hasAttribute('data-csverder')) return vragen();
      if (b.hasAttribute('data-csweer')) return speler();
      if (b.hasAttribute('data-cspauze')){ if (loopt) stop(); else start(); beeld(loopt); return; }
      if (b.hasAttribute('data-csstap')){ var n = nr + +b.getAttribute('data-csstap'); if (n < 0) return; if (n >= tl.length) return vragen(); toon(n); }
    });
    K.api('/seizoen?sz=' + g.seizoen + '&niv=' + niv).then(function(j){
      if (!el.isConnected) return;
      if (j.club) K.club = j.club;
      film = j.film || null; vr = j.vragen || null;
      if (!vr){ el.innerHTML = '<h2 class="cs-kop" tabindex="-1">Dat lukt nu niet</h2><p class="cs-vraag">' + esc(j.fout ? j.fout.charAt(0).toUpperCase() + j.fout.slice(1) + '.' : 'Probeer het straks nog eens.') + '</p><div class="cs-knoppen"><button type="button" class="cb-knop cb-koraal" data-csterug="1">Terug naar het overzicht</button></div>'; return kopNa(); }
      speler();
    });
  }

  /* ---------- volg een talent ---------- */
  function volgbaar(s){ return s.jeugd && s.pot > s.kw && !s.huur; }
  function kiesTalent(d, kop){
    var l = K.club.spelers.filter(volgbaar).sort(function(a, b){ return (b.pot - b.kw) - (a.pot - a.kw); }), v = K.club.volgt || {}, kies = v.id || '', eigen = !d;
    if (!l.length){ if (d) d.close(); return; }
    if (eigen){
      if (document.getElementById('cbJeugd')) return;
      d = document.createElement('dialog'); d.id = 'cbJeugd'; d.className = 'cb-update cb-jeugd'; d.addEventListener('close', function(){ d.remove(); }); document.body.appendChild(d);
    }
    /* een eigen laag: de klikken van de jeugddag zelf luisteren naar andere knoppen */
    var el = document.createElement('div'); el.className = 'cs-talent'; d.innerHTML = ''; d.appendChild(el); d.setAttribute('aria-labelledby', 'csTalKop');
    el.innerHTML = '<p class="cb-update-sub">volg een talent</p><h2 id="csTalKop" tabindex="-1">Wie wil je zien groeien?</h2><p>' + (kop ? esc(kop) + ' De schatting van je scout is nu een precies getal. ' : '') + 'Het talent dat je volgt, groeit als eerste van je goede antwoorden. Je kunt later altijd wisselen, je raakt niets kwijt.</p>' +
      '<div class="cs-talrij">' + l.map(function(s){ return '<button type="button" class="cb-jeugdkaart" data-cstal="' + esc(s.id) + '" aria-pressed="' + (s.id === kies) + '">' + gezicht(s.naam, 64, s.pos) + '<b>' + esc(s.naam) + '</b><span>' + esc((K.C.ROLLEN[K.C.rolVan(s)] || [''])[0]) + '</span><span class="cb-jeugdbalk" aria-hidden="true"><i style="left:0;width:' + Math.round(100 * s.kw / 99) + '%"></i><em style="left:' + Math.round(100 * s.kw / 99) + '%;width:' + Math.round(100 * (s.pot - s.kw) / 99) + '%"></em></span><small>Nu ' + s.kw + ', kan ' + s.pot + ' worden</small></button>'; }).join('') + '</div>' +
      '<p class="cb-fout" role="alert" hidden></p><div class="cb-rij cs-talvoet"><button type="button" class="cb-knop cb-koraal" data-cstalok="1"' + (kies ? '' : ' disabled') + '>Volg dit talent</button><button type="button" class="cb-knop cb-rand" data-cstalweg="1">' + (v.id ? 'Zo laten' : 'Later kiezen') + '</button></div>';
    el.addEventListener('click', function(e){
      var b = e.target.closest('button'), ok = el.querySelector('[data-cstalok]'); if (!b) return;
      if (b.hasAttribute('data-cstalweg')) return d.close();
      if (b.hasAttribute('data-cstal')){ kies = b.getAttribute('data-cstal'); el.querySelectorAll('[data-cstal]').forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); ok.disabled = false; return; }
      if (b !== ok || ok.disabled) return;
      if (kies === v.id) return d.close();
      ok.disabled = true;
      volg(kies).then(function(j){ if (j.club) d.close(); else { var f = el.querySelector('.cb-fout'); f.textContent = (j.fout || 'Dat lukte niet') + '.'; f.hidden = false; ok.disabled = false; } });
    });
    if (!d.open) d.showModal();
    el.querySelector('h2').focus({ preventScroll: true }); d.scrollTop = 0;
  }
  function volg(id){ return K.api('/volgtalent', { id: id }).then(function(j){ if (j.club){ K.club = j.club; K.naTalent('Je volgt nu ' + j.naam + '. Hij groeit als eerste van je goede antwoorden.'); } return j; }); }

  window.CBSEIZOEN = { open: open, kiesTalent: kiesTalent, volg: volg };
})();
