/* Clubbaas (update 2.4): het clubboek van een schooljaar. window.CBBOEK. Laadt pas als je het boek opent (metBoek in clubbaas.js).

   open(jaar, van)   het boek in een venster: hoogstens vier bladzijden op A4, om te lezen en te printen. van: de knop waar je vandaan komt
   Alles komt van de server (/boek, server/clubbaas-boek.js). Er is geen openbare link: je ziet alleen je eigen boek.
   Een bladzijde zonder inhoud valt weg. Printen gaat zoals elders op de site met window.print en een klasse op body. De bladen verhuizen dan even naar
   een eigen vak; dat hangt aan beforeprint, zodat ook Ctrl+P het boek print. */
(function(){
  'use strict';
  var K = window.CBKERN; if (!K) return;
  if (!document.querySelector('link[href*="clubbaas-boek.css"]')){
    var st = document.createElement('link'); st.rel = 'stylesheet'; st.href = (document.currentScript && document.currentScript.src || 'clubbaas-boek.js').replace(/clubbaas-boek\.js/, 'clubbaas-boek.css'); document.head.appendChild(st);
  }
  var C = K.C, VAK = { reken: 'Rekenen', ned: 'Nederlands', eng: 'Engels', wis: 'Wiskunde', ges: 'Geschiedenis', aard: 'Aardrijkskunde', bio: 'Biologie', burg: 'Mens en maatschappij', eco: 'Economie', topo: 'Topografie' };
  function esc(t){ return K.esc(t); }
  function tel(n, een, meer){ return n + ' ' + (n === 1 ? een : meer); }
  function logo(c, m){ return C.clubLogo(c, m); }
  function ic(oud, naam, maat){ return K.ic ? K.ic(oud, naam, maat) : oud; }
  function groot(t){ t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function gezicht(naam, m, pos){
    var c = K.club, t = c.tenues || (C.tenues ? C.tenues(c) : null), kit = t && (pos === 'KEE' && t.keeper ? t.keeper : t.thuis);
    return '<span class="bk-gz">' + (window.AVATAR ? (kit && C.gezichtTenue ? C.gezichtTenue(naam, m, kit) : AVATAR.svg(naam, m)) : '') + '</span>';
  }
  function achternaam(n){ return String(n).split(' ').slice(1).join(' ') || n; }

  /* 1. de voorkant met de eindstanden en de prijzen. Hoe meer seizoenen, hoe minder prijzen er op het blad passen. Zijn er maar een of twee vakken en is er
     plek, dan staat wat je leerde hier ook, in plaats van op een bijna leeg vierde blad */
  function maxPrijs(b){ return b.seizoenen.length > 3 ? 6 : b.seizoenen.length > 2 ? 10 : 12; }
  function vakkenVoorop(b){ var n = (b.vakken || []).length; return n > 0 && n < 3 && b.seizoenen.length * 80 + Math.ceil(Math.min(maxPrijs(b), b.prijzen.length) / 2) * 46 <= 260; }
  function blad1(b){
    var max = maxPrijs(b), getal = function(n, t){ return '<div><b>' + n + '</b><span>' + t + '</span></div>'; };
    var laat = b.begon > b.eerste ? '<p class="bk-los">Je club begon in seizoen ' + b.begon + '. Vanaf toen telt alles mee.</p>' : '';
    return '<header class="bk-kaft"><div>' + logo(K.club, 118) + '</div><div><p class="bk-hand">clubboek ' + esc(b.jaar) + '</p><h3>' + esc(b.naam) + '</h3></div></header>' +
      '<div class="bk-cijfers">' + getal(b.samen.n, b.samen.n === 1 ? 'wedstrijd' : 'wedstrijden') + getal(b.samen.w, b.samen.w === 1 ? 'zege' : 'zeges') + getal(b.samen.dv, b.samen.dv === 1 ? 'goal' : 'goals') + getal(K.munt(b.goed), b.goed === 1 ? 'goed antwoord' : 'goede antwoorden') + '</div>' +
      '<h4>Zo eindigde je</h4>' + laat + '<ol class="bk-standen">' + b.seizoenen.map(function(g){
        var na = { op: 'Promotie', neer: 'Degradatie', door: 'Doorgeschoven' }[g.na];
        return '<li' + (g.plek === 1 ? ' class="goud"' : '') + '><strong>' + g.plek + 'e<small>' + (g.van ? 'van ' + g.van : '') + '</small></strong><div><b>Seizoen ' + g.nr + ', ' + esc(C.divNaam(g.div)) + (g.plek === 1 ? ': kampioen!' : '') + '</b>' +
          '<span>' + tel(g.p, 'punt', 'punten') + ': ' + g.w + ' gewonnen, ' + g.g + ' gelijk, ' + g.v + ' verloren. Doelpunten ' + g.dv + '-' + g.dt + '.</span>' +
          '<span>' + [g.topscorer ? 'Topscorer: ' + esc(g.topscorer.naam) + ' (' + g.topscorer.g + ')' : '', g.doel && g.doel.ok ? 'Doel gehaald: ' + esc(g.doel.naam.toLowerCase()) : '', na || '', g.naam !== b.naam ? 'Toen heette je club ' + esc(g.naam) : ''].filter(Boolean).join(' &middot; ') + '</span></div></li>';
      }).join('') + '</ol>' +
      '<h4>Prijzen</h4>' + (b.prijzen.length ? '<ul class="bk-prijzen">' + b.prijzen.slice(0, max).map(function(p){ return '<li><i class="' + esc(p.soort) + '" aria-hidden="true">' + (p.soort === 'gala' || p.soort === 'week' ? ic('&#9733;', 'ster', 20) : p.soort === 'zilver' ? '2' : p.soort === 'brons' ? '3' : '1') + '</i><span><b>' + esc(p.titel) + '</b>' + (p.sz ? '<small>seizoen ' + p.sz + '</small>' : '<small>dit schooljaar</small>') + '</span></li>'; }).join('') + '</ul>' + (b.prijzen.length > max ? '<p class="bk-los">En nog ' + (b.prijzen.length - max) + ' in je prijzenkast.</p>' : '')
        : '<p class="bk-los">Dit schooljaar kwam er nog geen prijs in de kast. Volgend schooljaar krijg je nieuwe kansen.</p>') +
      (vakkenVoorop(b) ? '<h4>Wat je leerde</h4>' + vakLijst(b.vakken, 'h5') : '');
  }
  /* 2. de mooiste wedstrijd, als een krantenartikel */
  function blad2(b){
    var m = b.mooi; if (!m) return '';
    var goals = function(k){ var l = m.goals.filter(function(x){ return x.k === k; }); return '<div><b>' + esc(m.clubs[k].naam) + '</b>' + (l.length ? '<ul>' + l.map(function(x){ return '<li><i>' + x.m + '</i><span>' + esc(x.naam || 'eigen goal') + (x.pen ? ' (strafschop)' : '') + '</span></li>'; }).join('') + '</ul>' : '<p>geen goals</p>') + '</div>'; };
    return '<p class="bk-hand">de mooiste wedstrijd</p><h3 class="bk-kop">' + esc(m.kop) + '</h3><p class="bk-regel">Seizoen ' + m.sz + ', ronde ' + m.r + (m.dag ? ', ' + K.dagKort(Date.parse(m.dag + 'T11:00:00Z')) : '') + '</p>' +
      '<div class="bk-bord"><span>' + logo(m.clubs[0], 104) + '<b>' + esc(m.clubs[0].naam) + '</b></span><strong>' + m.s[0] + '<i>-</i>' + m.s[1] + '</strong><span>' + logo(m.clubs[1], 104) + '<b>' + esc(m.clubs[1].naam) + '</b></span></div>' +
      '<p class="bk-lees">' + esc(m.tekst) + '</p><h4>De goals</h4><div class="bk-goals">' + goals(0) + goals(1) + '</div>' +
      '<h4>Wat weet jij er nog van?</h4><p class="bk-los">Print het boek en schrijf het erbij.</p><div class="bk-lijnen" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
  }
  /* 3. de beste elf van het schooljaar, met gezichtjes */
  /* onderaan: het Elftal van het jaar, met je eigen speler in een rand */
  function elfjaar(b){
    if (!b.elfjaar) return '';
    return '<section class="bk-ej"><h4>Elftal van het jaar</h4><ul>' + b.elfjaar.map(function(s){
      var t = s.club && C.tenues(s.club), kit = t && (s.rol === 'K' && t.keeper ? t.keeper : t.thuis), i = s.naam.indexOf(' ');
      return '<li class="' + (s.jij ? 'jij' : '') + '"><span class="bk-ejg" style="--r:' + (kit ? kit.k1 : '#83A5F2') + '">' + (window.AVATAR ? (kit ? C.gezichtTenue(s.naam, 56, kit) : AVATAR.svg(s.naam, 56)) : '') + '</span><b>' + esc(s.naam) + '</b><small>' + (s.jij ? 'jouw speler' + (s.ster ? ', speler van het jaar' : '') : (s.ster ? 'speler van het jaar' : '') + (s.club ? (s.ster ? ', ' : '') + esc(s.club.naam) : '')) + '</small></li>'; }).join('') + '</ul></section>';
  }
  function blad3(b){
    var e = b.elf || { elf: [], formatie: '4-3-3', min: 5 }, er = e.elf.filter(Boolean);
    if (!er.length) return elfjaar(b);
    var pl = C.plekken(e.formatie);
    return '<p class="bk-hand">je beste elf</p><h3>De spelers van ' + esc(b.jaar) + '</h3><div class="bk-elf' + (b.elfjaar ? ' klein' : '') + '"><div class="bk-veld" aria-hidden="true"><svg viewBox="0 0 68 105" preserveAspectRatio="none"><path d="M0 52.5H68M13.8 0V16.5H54.2V0M13.8 105V88.5H54.2V105M24.8 0V5.5H43.2V0M24.8 105V99.5H43.2V105"/><ellipse cx="34" cy="52.5" rx="9.15" ry="9.15"/></svg>' +
      e.elf.map(function(s, i){ var p = pl[i], stijl = 'left:' + (50 + (p.y - 50) * 1.2).toFixed(1) + '%;top:' + (95 - (7 + (p.x - 6) * 1.27) * 0.95).toFixed(1) + '%';
        return '<span class="bk-man" style="' + stijl + '">' + (s ? gezicht(s.naam, 52, s.pos) + '<b>' + esc(achternaam(s.naam)) + '</b>' : '<i></i><b>vrij</b>') + '</span>'; }).join('') + '</div>' +
      '<ol>' + e.elf.map(function(s, i){ return s ? '<li><b>' + esc(s.naam) + '</b><span>' + C.POS[s.pos].toLowerCase() + ', ' + tel(s.w, 'wedstrijd', 'wedstrijden') + (s.g ? ', ' + tel(s.g, 'goal', 'goals') : '') + (s.a ? ', ' + tel(s.a, 'assist', 'assists') : '') + '</span>' + (s.c ? '<em title="Gemiddeld cijfer">' + s.c.toFixed(1).replace('.', ',') + '</em>' : '') + '</li>'
        : '<li class="vrij"><b>Nog vrij</b><span>geen ' + C.POS[pl[i].pos].toLowerCase() + ' met ' + tel(e.min, 'wedstrijd', 'wedstrijden') + '</span></li>'; }).join('') + '</ol></div>' +
      '<p class="bk-los">Gekozen op het gemiddelde cijfer en het aantal wedstrijden, uit iedereen die dit schooljaar minstens ' + tel(e.min, 'wedstrijd', 'wedstrijden') + ' voor je club speelde.</p>' + elfjaar(b);
  }
  /* 4. per vak wat goed gaat */
  function vakLijst(l, h){
    var som = function(x, max){ return esc(x.slice(0, max).join(', ')) + (x.length > max ? ' en nog ' + (x.length - max) : ''); };
    return '<div class="bk-vakken">' + l.map(function(v){ return '<div><' + h + '>' + esc(VAK[v.vak] || v.vak) + '</' + h + '>' + (v.goed.length ? '<p class="goed"><i aria-hidden="true">' + ic('&#10003;', 'goed', 20) + '</i><span><b>Gaat goed:</b> ' + som(v.goed, 5) + '</span></p>' : '') + (v.bezig.length ? '<p><b>Mee bezig:</b> ' + som(v.bezig, v.goed.length ? 2 : 3) + '</p>' : v.goed.length ? '' : '<p>' + tel(v.n, 'vraag', 'vragen') + ' beantwoord</p>') + '</div>'; }).join('') + '</div>' +
      (l.some(function(v){ return v.goed.length; }) ? '<p class="bk-los">Gaat goed: van je laatste 10 antwoorden waren er minstens 8 goed.</p>' : '');
  }
  function blad4(b){
    var l = b.vakken || []; if (!l.length || vakkenVoorop(b)) return '';
    var n = l.reduce(function(a, v){ return a + v.goed.length; }, 0);
    return '<p class="bk-hand">wat je leerde</p><h3>' + (n ? tel(n, 'onderdeel gaat', 'onderdelen gaan') + ' goed' : 'Je bent goed op weg') + '</h3><p>Je gaf dit schooljaar ' + K.munt(b.goed) + (b.goed === 1 ? ' goed antwoord' : ' goede antwoorden') + '. Per vak zie je ' + (n ? 'wat al goed gaat' : 'waar je mee bezig bent') + '.</p>' +
      vakLijst(l, 'h4');
  }

  function open(jaar, van){
    if (document.getElementById('cbBoek')) return;
    var d = document.createElement('dialog'); d.id = 'cbBoek'; d.className = 'bk'; d.setAttribute('aria-labelledby', 'cbBoekKop');
    d.innerHTML = '<div class="bk-balk"><h2 id="cbBoekKop" tabindex="-1">Clubboek ' + esc(jaar || '') + '</h2><button type="button" class="cb-knop cb-koraal cb-smal" data-bkprint disabled>Printen</button><button type="button" class="cb-knop cb-room cb-smal" data-bkdicht>Sluiten</button></div><div class="bk-bladen" id="cbBoekBladen"><p class="bk-wacht" role="status">Even je schooljaar bij elkaar zoeken.</p></div>';
    document.body.appendChild(d);
    var heen = function(){ naarDruk(d); }; window.addEventListener('beforeprint', heen);
    d.addEventListener('close', function(){ window.removeEventListener('beforeprint', heen); d.remove(); if (van && van.isConnected) van.focus({ preventScroll: true }); });
    d.addEventListener('click', function(e){ if (e.target === d || e.target.closest('[data-bkdicht]')) d.close(); else if (e.target.closest('[data-bkprint]')) window.print(); });
    d.showModal(); d.querySelector('h2').focus({ preventScroll: true });
    K.api('/boek' + (jaar ? '?jaar=' + encodeURIComponent(jaar) : '')).then(function(j){
      if (!d.isConnected) return;
      var vak = d.querySelector('.bk-bladen'), b = j && j.boek; if (!b){ vak.innerHTML = '<p class="bk-wacht" role="status">' + esc(groot((j && j.fout) || 'dat lukte niet')) + '.</p>'; return; }
      var bladen = [blad1, blad2, blad3, blad4].map(function(f, i){ return [i + 1, f(b)]; }).filter(function(x){ return x[1]; });
      vak.innerHTML = bladen.map(function(x, i){ var nr = (i + 1) + ' van ' + bladen.length; return '<section class="bk-blad b' + x[0] + '" aria-label="Bladzijde ' + nr + '"><div class="bk-in">' + x[1] + '</div><footer><span>' + esc(b.naam) + ', clubboek ' + esc(b.jaar) + '</span><span>' + nr + '</span></footer></section>'; }).join('');
      /* de server kon een deel van de wedstrijden niet vinden: wel lezen, nog niet printen */
      if (b.mist || (b.samen.n && !b.mooi)) vak.insertAdjacentHTML('beforebegin', '<p class="bk-let" role="status">Een deel van je wedstrijden is even niet te vinden. Open je clubboek later nog eens. Dan is het compleet en kun je het printen.</p>');
      else d.querySelector('[data-bkprint]').disabled = false;
    });
  }
  function naarDruk(d){
    var vak = d.querySelector('.bk-bladen'), druk = document.createElement('div'); if (!vak || !vak.querySelector('.bk-blad') || document.getElementById('cbBoekDruk')) return;
    var scrol = d.scrollTop; druk.id = 'cbBoekDruk'; druk.appendChild(vak); document.body.appendChild(druk); document.body.classList.add('print-boek');
    var klaar = function(){ window.removeEventListener('afterprint', klaar); document.body.classList.remove('print-boek'); d.appendChild(vak); druk.remove(); d.scrollTop = scrol; };
    window.addEventListener('afterprint', klaar);
  }
  window.CBBOEK = { open: open };
})();
