/* Clubbaas, (2.3) de landkaart: elke club kiest een plaats in Nederland, en je ziet waar de andere clubs vandaan komen.
   clubbaas.js laadt dit bestand met clubbaas-landkaart.css, clubbaas-plaatsen.js en clubbaas-nlkaart.js, pas als iemand een knop met data-landkaart ziet of gebruikt.

     CBLANDKAART.open(knop, 'kies')   het venster; 'kies' begint meteen met een plaats kiezen
     CBLANDKAART.mini(el)             een kleine kaart met de eigen club, voor het scherm Je club

   De plaatsen zijn een vaste lijst. De server stuurt van andere clubs alleen naam, embleem, divisie en plaats, nooit een account. */
(function(){
  'use strict';
  var K = window.CBKERN, P = window.CBPLAATSEN, NL = window.CBNL, esc = K.esc;
  if (!P || !NL) return;   /* de lijst of de kaart laadde niet: dan meldt clubbaas.js dat, en een volgende klik probeert het opnieuw */
  function vlakken(){ return NL.vlak.map(function(v){ return '<path d="' + v[1] + '"/>'; }).join(''); }
  function svg(erin){ return '<svg viewBox="0 0 ' + NL.breed + ' ' + NL.hoog + '" aria-hidden="true" focusable="false"><g class="lk-land">' + vlakken() + '</g>' + (erin || '') + '</svg>'; }
  function pct(p){ return 'left:' + (p.x / NL.breed * 100).toFixed(2) + '%;top:' + (p.y / NL.hoog * 100).toFixed(2) + '%'; }
  function logo(c, m){ return K.C.clubLogo(c, m); }
  function mijnPlek(){ return P.plek(K.club.plaats && K.club.plaats.id); }

  function mini(el){
    var p = mijnPlek();
    el.innerHTML = '<div class="lk-mini">' + svg() + (p ? '<span class="lk-pin" style="' + pct(p) + '">' + logo(K.club, 30) + '</span>' : '') + '</div>';
  }

  /* clubs die op dit scherm over elkaar zouden vallen, worden samen een knop met een getal */
  function groepen(clubs, breed){
    var schaal = breed / NL.breed, uit = [];
    clubs.slice().sort(function(a, b){ return (b.jij ? 1 : 0) - (a.jij ? 1 : 0); }).forEach(function(c){
      var p = P.plek(c.plaats), g = uit.filter(function(x){ return Math.sqrt(Math.pow((x.p.x - p.x) * schaal, 2) + Math.pow((x.p.y - p.y) * schaal, 2)) < 34; })[0];
      if (g) g.clubs.push(c); else uit.push({ p: p, clubs: [c] });
    });
    return uit;
  }
  function dichtst(x, y){ return P.lijst.reduce(function(a, b){ return Math.pow(b.x - x, 2) + Math.pow(b.y - y, 2) < Math.pow(a.x - x, 2) + Math.pow(a.y - y, 2) ? b : a; }); }

  function open(van, begin){
    if (document.getElementById('cbLandkaart')) return;
    var d = document.createElement('dialog'), clubs = null, mis = false, stand = begin === 'kies' ? 'kies' : 'kijk', div = 0, keus = mijnPlek(), gekozen = [], bezig = false, breedte = 0;
    d.id = 'cbLandkaart'; d.className = 'lk'; d.setAttribute('aria-labelledby', 'lkKop');
    d.innerHTML = '<div class="lk-balk"><h2 id="lkKop" tabindex="-1"></h2><button type="button" class="cb-knop cb-rand cb-smal" data-lkdicht>Sluiten</button></div><div class="lk-vak"><div class="lk-kaart" id="lkKaart"></div><div class="lk-zij" id="lkZij"></div></div>' +
      '<p class="lk-bron">Kaart: CBS, provinciegrenzen 2024 via PDOK (CC BY 4.0), vereenvoudigd.</p>';
    var kaart = d.querySelector('#lkKaart'), zij = d.querySelector('#lkZij'), kop = d.querySelector('#lkKop');

    function zien(){ return (clubs || []).filter(function(c){ return P.plek(c.plaats) && (!div || c.div === div || c.jij); }); }
    function tekenKaart(){
      var ik = mijnPlek(), h = '';
      if (stand === 'kies'){
        kaart.className = 'lk-kaart lk-kiest';
        kaart.innerHTML = svg('<g class="lk-stip">' + P.lijst.map(function(p){ return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (keus === p ? 0 : 5) + '"/>'; }).join('') + '</g>') +
          (keus ? '<span class="lk-pin lk-nieuw" style="' + pct(keus) + '">' + logo(K.club, 34) + '</span>' : '');
        return;
      }
      kaart.className = 'lk-kaart'; breedte = kaart.clientWidth || 340;
      var doel = gekozen.length && !gekozen[0].jij ? P.plek(gekozen[0].plaats) : null;
      if (ik && doel) h = '<line class="lk-lijn" x1="' + ik.x + '" y1="' + ik.y + '" x2="' + doel.x + '" y2="' + doel.y + '"/>';
      kaart.innerHTML = svg(h) + groepen(zien(), breedte).map(function(g){
        var n = g.clubs.length, jij = g.clubs.some(function(c){ return c.jij; }), aan = gekozen.length && g.clubs.indexOf(gekozen[0]) >= 0;
        var naam = n > 1 ? n + ' clubs bij ' + g.p.naam + ': ' + g.clubs.map(function(c){ return c.naam; }).join(', ') : g.clubs[0].naam + ', ' + g.p.naam;
        return '<button type="button" class="lk-pin' + (jij ? ' lk-jij' : '') + '" style="' + pct(g.p) + '" data-lkclubs="' + g.clubs.map(function(c){ return clubs.indexOf(c); }).join() + '" aria-pressed="' + !!aan + '" aria-label="' + esc(naam) + '">' + logo(g.clubs[0], 30) + (n > 1 ? '<i>' + n + '</i>' : '') + '</button>';
      }).join('');
    }
    function rij(c){
      var p = P.plek(c.plaats), ik = mijnPlek(), km = ik && !c.jij ? P.km(ik, p) : null, tg = K.liga && K.liga.tegen;
      return '<li>' + logo(c, 40) + '<div><b>' + esc(c.naam) + '</b><span>' + esc(p.naam) + ', ' + esc(K.C.divNaam(c.div)) + '</span>' +
        (c.jij ? '<span>Dit is jouw club.</span>' : km === null ? '' : '<span>' + (ik === p ? 'Komt uit dezelfde plaats als jij.' : km + ' kilometer van jou, in een rechte lijn.') + '</span>') +
        (!c.jij && tg && tg.naam === c.naam ? '<span class="lk-tegen">Je volgende tegenstander</span>' : '') + '</div></li>';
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
        '<div id="lkInfo" aria-live="polite">' + (gekozen.length ? '<ul class="lk-lijst">' + gekozen.map(rij).join('') + '</ul>' : '<p>' + (z.length ? 'Tik op een embleem. Dan zie je welke club daar speelt' + (ik ? ' en hoe ver dat is.' : '.') : 'Er staat nog geen club op de kaart. Wees de eerste.') + '</p>') + '</div>' +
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
      var t = e.target, b = t.closest('[data-lkclubs]'), s = t.closest('[data-lkstand]');
      if (t === d || t.closest('[data-lkdicht]')) return d.close();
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
    document.body.appendChild(d); d.showModal(); teken(); if (stand === 'kijk') haal(); kop.focus({ preventScroll: true });
  }
  function tekst(){ return K.club.plaats ? 'Je club staat bij ' + K.club.plaats.naam + '.' : 'Je club staat nog niet op de kaart.'; }
  window.CBLANDKAART = { open: open, mini: mini, groepen: groepen, dichtst: dichtst };
})();
