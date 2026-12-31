/* Clubbaas, (2.3) de landkaart: elke club kiest een plaats in Nederland, en je ziet waar de andere clubs vandaan komen.
   clubbaas.js laadt dit bestand met clubbaas-landkaart.css, clubbaas-plaatsen.js en clubbaas-nlkaart.js, pas als iemand een knop met data-landkaart ziet of gebruikt.

     CBLANDKAART.open(knop, 'kies')   het venster; 'kies' begint meteen met een plaats kiezen
     CBLANDKAART.stadion(c, breed)    een klein stadion in clubkleuren dat meegroeit met het niveau. Expres licht (minder dan 3 kB): de grote
                                      tekening van CBTEKEN is tot 325 kB, en dat 36 keer op een kaart loopt vast op een schoollaptop
     CBLANDKAART.mini(el)             een kleine kaart met de eigen club, voor het scherm Je club

   De plaatsen zijn een vaste lijst. De server stuurt van andere clubs alleen naam, embleem, stadion, divisie en plaats, nooit een account. */
(function(){
  'use strict';
  var K = window.CBKERN, P = window.CBPLAATSEN, NL = window.CBNL, esc = K.esc;
  if (!P || !NL) return;   /* de lijst of de kaart laadde niet: dan meldt clubbaas.js dat, en een volgende klik probeert het opnieuw */
  function vlakken(){ return NL.vlak.map(function(v){ return '<path d="' + v[1] + '"/>'; }).join(''); }
  function svg(erin){ return '<svg viewBox="0 0 ' + NL.breed + ' ' + NL.hoog + '" aria-hidden="true" focusable="false"><g class="lk-land">' + vlakken() + '</g>' + (erin || '') + '</svg>'; }
  function pct(p){ return 'left:' + (p.x / NL.breed * 100).toFixed(2) + '%;top:' + (p.y / NL.hoog * 100).toFixed(2) + '%'; }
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
  function samen(c, m){ return stadion(c, m) + '<span class="lk-emb">' + logo(c, Math.round(m * .5)) + '</span>'; }
  function logo(c, m){ return K.C.clubLogo(c, m); }
  function mijnPlek(){ return P.plek(K.club.plaats && K.club.plaats.id); }

  function mini(el){
    var p = mijnPlek();
    el.innerHTML = '<div class="lk-mini">' + svg() + (p ? '<span class="lk-pin" style="' + pct(p) + '">' + samen(K.club, 44) + '</span>' : '') + '</div>';
  }

  /* clubs die op dit scherm over elkaar zouden vallen, worden samen een knop met een getal */
  function groepen(clubs, breed){
    var schaal = breed / NL.breed, uit = [];
    clubs.slice().sort(function(a, b){ return (b.jij ? 1 : 0) - (a.jij ? 1 : 0); }).forEach(function(c){
      var p = P.plek(c.plaats), g = uit.filter(function(x){ return Math.abs(x.p.x - p.x) * schaal < 42 && Math.abs(x.p.y - p.y) * schaal < 40; })[0];
      if (g) g.clubs.push(c); else uit.push({ p: p, clubs: [c] });
    });
    return uit;
  }
  function dichtst(x, y){ return P.lijst.reduce(function(a, b){ return Math.pow(b.x - x, 2) + Math.pow(b.y - y, 2) < Math.pow(a.x - x, 2) + Math.pow(a.y - y, 2) ? b : a; }); }

  function open(van, begin){
    if (document.getElementById('cbLandkaart')) return;
    var d = document.createElement('dialog'), clubs = null, mis = false, stand = begin === 'kies' ? 'kies' : 'kijk', div = 0, keus = mijnPlek(), gekozen = [], bezig = false, breedte = 0, zoom = 1;
    d.id = 'cbLandkaart'; d.className = 'lk'; d.setAttribute('aria-labelledby', 'lkKop');
    d.innerHTML = '<div class="lk-balk"><h2 id="lkKop" tabindex="-1"></h2><button type="button" class="cb-knop cb-rand cb-smal" data-lkdicht>Sluiten</button></div><div class="lk-vak"><div class="lk-raam"><div class="lk-rol" id="lkRol"><div class="lk-kaart" id="lkKaart"></div></div><div class="lk-zoom" role="group" aria-label="Zoomen"><button type="button" data-lkzoom="1" aria-label="Dichterbij">+</button><button type="button" data-lkzoom="-1" aria-label="Verder weg">&minus;</button></div></div><div class="lk-zij" id="lkZij"></div></div>' +
      '<p class="lk-bron">Kaart: CBS, provinciegrenzen 2024 via PDOK (CC BY 4.0), vereenvoudigd.</p>';
    var kaart = d.querySelector('#lkKaart'), rol = d.querySelector('#lkRol'), zij = d.querySelector('#lkZij'), kop = d.querySelector('#lkKop');

    function zien(){ return (clubs || []).filter(function(c){ return P.plek(c.plaats) && (!div || c.div === div || c.jij); }); }
    /* de kaart groeit in een venster dat je kunt verschuiven. om: de plek die in het midden komt, anders blijft het midden het midden */
    function zetZoom(z, om){
      var mx = om ? om.x / NL.breed : (rol.scrollLeft + rol.clientWidth / 2) / rol.scrollWidth, my = om ? om.y / NL.hoog : (rol.scrollTop + rol.clientHeight / 2) / rol.scrollHeight;
      zoom = Math.max(1, Math.min(3, z)); kaart.style.width = kaart.style.height = zoom * 100 + '%'; tekenKaart();
      rol.scrollLeft = mx * rol.scrollWidth - rol.clientWidth / 2; rol.scrollTop = my * rol.scrollHeight - rol.clientHeight / 2;
      d.querySelector('[data-lkzoom="1"]').disabled = zoom === 3; d.querySelector('[data-lkzoom="-1"]').disabled = zoom === 1;
    }
    function tekenKaart(){
      var ik = mijnPlek(), h = '';
      if (stand === 'kies'){
        kaart.className = 'lk-kaart lk-kiest';
        kaart.innerHTML = svg('<g class="lk-stip">' + P.lijst.map(function(p){ return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (keus === p ? 0 : 5) + '"/>'; }).join('') + '</g>') +
          (keus ? '<span class="lk-pin lk-nieuw" style="' + pct(keus) + '">' + samen(K.club, 50) + '</span>' : '');
        return;
      }
      kaart.className = 'lk-kaart'; breedte = kaart.clientWidth || 340;
      var doel = gekozen.length && !gekozen[0].jij ? P.plek(gekozen[0].plaats) : null;
      if (ik && doel) h = '<line class="lk-lijn" x1="' + ik.x + '" y1="' + ik.y + '" x2="' + doel.x + '" y2="' + doel.y + '"/>';
      kaart.innerHTML = svg(h) + groepen(zien(), breedte).map(function(g){
        var n = g.clubs.length, jij = g.clubs.some(function(c){ return c.jij; }), aan = gekozen.length && g.clubs.indexOf(gekozen[0]) >= 0;
        var naam = n > 1 ? n + ' clubs in de buurt van ' + g.p.naam + ': ' + g.clubs.map(function(c){ return c.naam; }).join(', ') : g.clubs[0].naam + ', ' + g.p.naam;
        return '<button type="button" class="lk-pin' + (jij ? ' lk-jij' : '') + '" style="' + pct(g.p) + '" data-lkclubs="' + g.clubs.map(function(c){ return clubs.indexOf(c); }).join() + '" aria-pressed="' + !!aan + '" aria-label="' + esc(naam) + '">' + samen(g.clubs[0], 48) + (n > 1 ? '<i>' + n + '</i>' : '') + '</button>';
      }).join('');
    }
    function rij(c, i, alle){
      var een = alle.length === 1, naam = c.stadionNaam || 'Stadion van ' + c.naam, p = P.plek(c.plaats), ik = mijnPlek(), km = ik && !c.jij ? P.km(ik, p) : null, tg = K.liga && K.liga.tegen;
      return '<li' + (een ? ' class="lk-een"' : '') + '>' + logo(c, 40) + '<div><b>' + esc(c.naam) + '</b><span>' + esc(p.naam) + ', ' + esc(K.C.divNaam(c.div)) + '</span>' +
        (c.jij ? '<span>Dit is jouw club.</span>' : km === null ? '' : '<span>' + (ik === p ? 'Komt uit dezelfde plaats als jij.' : km + ' kilometer van jou, in een rechte lijn.') + '</span>') +
        (!c.jij && tg && tg.naam === c.naam ? '<span class="lk-tegen">Je volgende tegenstander</span>' : '') + '</div>' +
        '<div class="lk-stadion">' + (een && window.CBTEKEN ? '<div class="lk-groot" aria-hidden="true">' + window.CBTEKEN.stadionSvg(c.stadion, c) + '</div>' : stadion(c, 64)) + '<div><b>' + esc(naam) + '</b><span>Niveau ' + c.stadion + ', ' + K.munt(K.C.REGELS.plaatsen(c.stadion)) + ' plaatsen</span>' +
        (K.kan3d() ? '<button type="button" class="cb-link" data-lk3d="' + i + '" aria-label="Bekijk ' + esc(naam) + ' in 3D">Bekijk in 3D</button>' : '') + '</div></div></li>';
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
        '<div id="lkInfo" aria-live="polite">' + (gekozen.length ? '<ul class="lk-lijst">' + gekozen.map(rij).join('') + '</ul>' : '<p>' + (z.length ? 'Tik op een stadion. Dan zie je welke club daar speelt' + (ik ? ' en hoe ver dat is.' : '.') : 'Er staat nog geen club op de kaart. Wees de eerste.') + '</p>') + '</div>' +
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
      K.api('/landkaart').then(function(j){ if (j && Array.isArray(j.clubs)) clubs = j.clubs; else mis = true; }, function(){ mis = true; }).then(function(){ if (d.isConnected && stand === 'kijk') teken(); });
    }
    function bewaar(id){
      if (bezig) return; bezig = true; keusTekst();
      var fout = function(t){ var f = d.querySelector('#lkFout'); if (f){ f.textContent = t; f.hidden = false; } };
      K.api('/plaats', { plaats: id }).then(function(j){
        bezig = false; if (!j || !j.club){ if (stand === 'kies') keusTekst(); return fout((j && j.fout ? j.fout.charAt(0).toUpperCase() + j.fout.slice(1) : 'Opslaan lukte niet. Probeer het nog eens') + '.'); }
        K.club = j.club; keus = mijnPlek(); stand = 'kijk'; gekozen = []; clubs = null; teken(); haal(); kop.focus({ preventScroll: true });
        K.melding(id ? 'Je club staat nu op de kaart bij ' + keus.naam + '.' : 'Je club staat niet meer op de kaart.');
        var m = document.getElementById('cbKaartMini'); if (m) mini(m);
        [].forEach.call(document.querySelectorAll('[data-lkplaats]'), function(e){ e.textContent = tekst(); });
      }, function(){ bezig = false; if (stand === 'kies') keusTekst(); fout('Opslaan lukte niet. Probeer het nog eens.'); });
    }
    d.addEventListener('click', function(e){
      var t = e.target, z = t.closest('[data-lkzoom]'), d3 = t.closest('[data-lk3d]'), b = t.closest('[data-lkclubs]'), s = t.closest('[data-lkstand]');
      if (t === d || t.closest('[data-lkdicht]')) return d.close();
      if (z) return zetZoom(zoom + +z.getAttribute('data-lkzoom') * .5, zoom === 1 ? (stand === 'kies' ? keus : gekozen.length ? P.plek(gekozen[0].plaats) : mijnPlek()) : null);
      if (d3){ var c3 = gekozen[+d3.getAttribute('data-lk3d')]; if (c3) K.later(function(X){ X.stadion3d(c3, d3); }); return; }
      if (b){ var w = b.getAttribute('data-lkclubs'); gekozen = w.split(',').map(function(i){ return clubs[+i]; }); teken(); var n = d.querySelector('[data-lkclubs="' + w + '"]'); if (n) n.focus({ preventScroll: true }); return; }
      if (s){ stand = s.getAttribute('data-lkstand'); keus = mijnPlek(); teken(); d.scrollTop = 0; kop.focus({ preventScroll: true }); if (stand === 'kijk' && !clubs) haal(); return; }
      if (t.id === 'lkBewaar' && keus) return bewaar(keus.id);
      if (t.id === 'lkWeg') return bewaar('');
      if (t.id === 'lkOpnieuw') return haal();
      if (stand === 'kies' && !bezig && t.closest('#lkKaart')){ var r = kaart.getBoundingClientRect(); kies(dichtst((e.clientX - r.left) / r.width * NL.breed, (e.clientY - r.top) / r.height * NL.hoog)); }
    });
    d.addEventListener('change', function(e){
      if (e.target.id === 'lkPlaats') kies(P.plek(e.target.value));
      if (e.target.id === 'lkDiv'){ div = +e.target.value; gekozen = []; teken(); d.querySelector('#lkDiv').focus({ preventScroll: true }); }
    });
    function maat(){ if (stand === 'kijk' && clubs && Math.abs(kaart.clientWidth - breedte) > 8) tekenKaart(); }
    window.addEventListener('resize', maat);
    d.addEventListener('close', function(){ window.removeEventListener('resize', maat); d.remove(); if (van && van.isConnected) van.focus({ preventScroll: true }); });
    (document.querySelector('.cb') || document.body).appendChild(d); d.showModal(); teken(); if (stand === 'kijk') haal(); kop.focus({ preventScroll: true });
  }
  function tekst(){ return K.club.plaats ? 'Je club staat bij ' + K.club.plaats.naam + '.' : 'Je club staat nog niet op de kaart.'; }
  window.CBLANDKAART = { open: open, mini: mini, stadion: stadion, groepen: groepen, dichtst: dichtst };
})();
