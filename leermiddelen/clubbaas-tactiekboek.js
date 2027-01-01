/* Clubbaas (update 2.3): het tactiekboek. window.CBTACTIEKBOEK. Laadt pas als je het opent (metTactiekboek in clubbaas.js).

   open(van)       het boek in een venster met vier tabbladen. van: de knop waar je vandaan komt
   blad(id, zij)   de html van een tabblad: plan, keuzes, opstelling of tips. zij: het plan van de tegenstander op het eerste tabblad
   De uitleg komt uit clubbaas-data.js (PLANNEN, TACTIEK, TEGEN, SOORTEN en FORMUITLEG), in de tekst van motorversie 11. Zo zegt het boek
   altijd hetzelfde als Opstelling en de wedstrijd. Hier staan alleen de tips, de koppen en waarom iets sterk is. */
(function(g){
  'use strict';
  var C = g.CLUBBAAS, V = 11;
  if (g.document && !document.querySelector('link[href*="clubbaas-tactiekboek.css"]')){
    var st = document.createElement('link'); st.rel = 'stylesheet'; st.href = (document.currentScript && document.currentScript.src || 'clubbaas-tactiekboek.js').replace(/clubbaas-tactiekboek\.js/, 'clubbaas-tactiekboek.css'); document.head.appendChild(st);
  }
  /* (v817) welk plan sterk en zwak is tegen welk ander plan, vanaf motorversie 11. Gemeten met de speelMotor */
  var PLANTEGEN = {
    balans: { sterk: [], zwak: ['volgas'] }, bus: { sterk: ['volgas'], zwak: ['bezit'] }, counter: { sterk: ['volgas'], zwak: ['bezit'] },
    bezit: { sterk: ['counter', 'bus'], zwak: ['volgas'] }, volgas: { sterk: ['balans', 'bezit'], zwak: ['counter', 'bus'] }
  };
  /* waarom een soort opstelling sterk staat tegen zijn slachtoffer */
  var WAAROM = { aanval: 'Je drie aanvallers staan een tegen een met hun drie verdedigers.', drie: 'Drie verdedigers tegen twee spitsen: je hebt er achterin altijd een over.', spitsen: 'Je twee spitsen houden hun verdedigers bezig. Hun ene spits staat vaak alleen.', midden: 'Zij staan met vijf man achterin. Jij hebt dan het middenveld en de bal.', vijf: 'Vijf verdedigers tegen drie aanvallers: er is bijna geen ruimte.' };
  var NAAM = { aanval: 'Drie aanvallers', drie: 'Drie achterin', spitsen: 'Twee spitsen', midden: 'Vol middenveld', vijf: 'Vijf achterin' };
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var TABS = [['plan', 'Welk plan?'], ['keuzes', 'Alle keuzes'], ['opstelling', 'Opstellingen'], ['tips', 'Tips']];
  var DELEN = ['stijl', 'tempo', 'via', 'breedte', 'druk', 'linie'], KORT = { stijl: 'Stijl', tempo: 'Tempo', via: 'Aanvallen via', breedte: 'Breedte', druk: 'Druk', linie: 'Linie' };
  function plan(id){ return C.PLANNEN.filter(function(p){ return p[0] === id; })[0]; }
  function namen(l){ return l.map(function(id){ return plan(id)[1]; }).join(' en '); }
  function woord(k, w){ return (C.TACTIEK[k].keuzes.filter(function(x){ return x[0] === w; })[0] || [0, ''])[1]; }
  function sterkZwak(sterk, zwak, html){
    if (!html){ sterk = esc(sterk); zwak = esc(zwak); }
    return sterk || zwak ? '<p class="tb-sz">' + (sterk ? '<span class="sterk"><b>Sterk tegen</b> ' + sterk + '</span>' : '') + (zwak ? '<span class="zwak"><b>Zwak tegen</b> ' + zwak + '</span>' : '') + '</p>' : '';
  }

  /* 1. zeg wat zij spelen, dan zie je wat je zelf kunt kiezen */
  function antwoord(zij){
    var p = plan(zij); if (!p) return '<p>Kies hierboven het plan van je tegenstander. Een scout vertelt je hoe zij spelen.</p>';
    var goed = PLANTEGEN[zij].zwak, slecht = PLANTEGEN[zij].sterk;
    return '<p>Zij spelen <b>' + esc(p[1]) + '</b>.</p><p class="tb-kies"><b>Kies ' + esc(goed.map(function(id){ return plan(id)[1]; }).join(' of ')) + '.</b></p>' +
      (slecht.length ? '<p>Kies liever niet ' + esc(slecht.map(function(id){ return plan(id)[1]; }).join(' of ')) + '.</p>' : '');
  }
  function bladPlan(zij){
    return '<section class="tb-zoek"><h3 id="tbZij">Wat speelt je tegenstander?</h3><div class="tb-knoppen" role="group" aria-labelledby="tbZij">' + C.PLANNEN.map(function(p){ return '<button type="button" data-tbzij="' + p[0] + '" aria-pressed="' + (p[0] === zij) + '">' + esc(p[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="tb-antwoord" role="status">' + antwoord(zij) + '</div></section>' +
      '<h3>De vijf plannen</h3><p>Een plan zet zes keuzes in een keer goed. Je kiest het in Opstelling bij Speelwijze.</p><div class="tb-plannen">' + C.PLANNEN.map(function(p){
        var t = PLANTEGEN[p[0]];
        return '<article><h4>' + esc(p[1]) + '</h4><p>' + esc(C.planTekst(p, V)) + '</p>' + sterkZwak(namen(t.sterk), namen(t.zwak)) +
          '<dl>' + DELEN.map(function(k){ return '<div><dt>' + KORT[k] + '</dt><dd>' + esc(woord(k, p[3][k])) + '</dd></div>'; }).join('') + '</dl></article>';
      }).join('') + '</div>';
  }

  /* 2. elke keuze apart, in dezelfde groepen als in Opstelling */
  var GROEPEN = [['Aanvallen', ['stijl', 'tempo', 'via', 'breedte']], ['Verdedigen', ['druk', 'linie', 'dekking', 'tackelen']], ['Tijdens de wedstrijd', ['planB', 'wissels']]];
  function bladKeuzes(){
    return '<p>Tik op een onderdeel. Dan zie je wat elke keuze doet.</p>' + GROEPEN.map(function(gr){
      return '<h3>' + gr[0] + '</h3>' + gr[1].map(function(k){
        var t = C.TACTIEK[k];
        return '<details class="tb-deel"><summary><b>' + esc(t.naam) + '</b><small>' + esc(t.keuzes.map(function(x){ return x[1]; }).join(', ')) + '</small></summary><dl>' + t.keuzes.map(function(x){
          var o = C.tegenOver(k, x[0], V);
          return '<div><dt>' + esc(x[1]) + '</dt><dd>' + esc(C.keuzeTekst(x, V)) + sterkZwak(o.sterk.join(' en '), o.zwak.join(' en ')) + '</dd></div>';
        }).join('') + '</dl></details>';
      }).join('');
    }).join('');
  }

  /* 3. alle opstellingen op een veldje. De ploeg speelt naar boven */
  function veldje(f){
    return '<svg viewBox="0 0 68 88" aria-hidden="true"><rect width="68" height="88" rx="4" fill="#204ECF"/><path d="M3 3H65V85H3ZM3 44H65M20 85V73H48V85M20 3V15H48V3" fill="none" stroke="#EEF2FF" stroke-opacity=".6"/><circle cx="34" cy="44" r="8" fill="none" stroke="#EEF2FF" stroke-opacity=".6"/>' +
      C.plekken(f).map(function(p){ return '<circle cx="' + (3 + p.y * 0.62).toFixed(1) + '" cy="' + (84 - p.x * 0.88).toFixed(1) + '" r="3.6" fill="' + C.POSKLEUR[p.pos] + '" stroke="#14224C" stroke-width=".9"/>'; }).join('') + '</svg>';
  }
  /* kies wat zij spelen: dan zie je welke opstellingen daartegen helpen */
  function vormAntwoord(f){
    var S = C.SOORTEN, k = C.soortVan(f); if (!k) return '<p>Kies hierboven de opstelling van je tegenstander. In Opstelling zie je wat zij de vorige keer speelden.</p>';
    var g = S[C.zwakVan(k)];
    return '<p>Zij spelen <b>' + esc(f) + '</b>.</p><p class="tb-kies"><b>Kies ' + C.vormLijst(C.zwakVan(k), 'of') + '.</b></p><p>' + esc(WAAROM[C.zwakVan(k)]) + '</p><p>Kies liever niet ' + C.vormLijst(S[k].sterk, 'of') + '.</p>';
  }
  function soorten(){
    var S = C.SOORTEN;
    return Object.keys(S).map(function(k){
      var x = S[k];
      return '<section class="tb-soort"><h3>' + esc(NAAM[k]) + '</h3>' + sterkZwak(C.vormLijst(x.sterk, 'en'), C.vormLijst(C.zwakVan(k), 'en'), 1) + '<p>' + esc(WAAROM[k]) + '</p><div class="tb-forms">' +
        x.forms.map(function(f){ return '<article>' + veldje(f) + '<div><h4>' + esc(f) + '</h4><p>' + esc(C.FORMUITLEG[f]) + '</p></div></article>'; }).join('') + '</div></section>';
    }).join('');
  }
  function bladOpstelling(){
    return '<section class="tb-zoek"><h3><label for="tbVorm">Welke opstelling speelt je tegenstander?</label></h3><select id="tbVorm"><option value="">Kies een opstelling</option>' + Object.keys(C.FORMATIES).map(function(f){ return '<option>' + esc(f) + '</option>'; }).join('') + '</select>' +
      '<div class="tb-antwoord" role="status">' + vormAntwoord('') + '</div></section><h3>Vijf soorten opstellingen</h3><p>De cijfers tellen van achter naar voren: <span class="tb-heel">4-3-3</span> is vier verdedigers, drie middenvelders en drie aanvallers. De keeper telt niet mee.</p>' +
      '<p><b>Geen opstelling is altijd de beste.</b> Elke soort is sterk tegen een andere soort, en zwak tegen weer een andere.</p>' +
      '<p class="tb-legenda">' + ['KEE', 'VER', 'MID', 'AAN'].map(function(k){ return '<span><i style="background:' + C.POSKLEUR[k] + '"></i>' + C.POS[k] + '</span>'; }).join('') + '</p>' +
      soorten();
  }

  /* 4. wat verder helpt */
  var TIPS = [
    ['Goede spelers tellen het zwaarst', 'Een slim plan helpt, maar je wint er niet altijd mee. Train je spelers en zet je beste elf neer.'],
    ['Kijk waar een speler goed in is', 'Op zijn spelerskaart staan zes waardes. Snelle aanvallers passen goed bij lange ballen. Goede koppers helpen bij voorzetten en hoekschoppen. Goede passers helpen bij Balbezit.'],
    ['Zet spelers op hun eigen plek', 'Een verdediger hoort in de verdediging en een aanvaller in de aanval. Op een andere plek speelt hij slechter.'],
    ['Stuur een scout', 'Je scout kijkt hoe je tegenstander speelt. Zoek hun plan en hun opstelling daarna op in dit boek.'],
    ['Let op moeie spelers', 'Hoge druk, een snel tempo en mandekking kosten veel kracht. Speel je snel weer een wedstrijd? Kies dan rustiger of wissel spelers.'],
    ['Verander in de rust', 'Bij Wedstrijdplan kies je vooraf wat er na de rust verandert. Sta je achter, dan kun je bijvoorbeeld overstappen op Vol gas.'],
    ['Ken je de tegenstander niet?', 'Begin dan met In balans. Kijk na de wedstrijd bij de uitleg wat er goed en fout ging.']
  ];
  function bladTips(){ return '<ol class="tb-tips">' + TIPS.map(function(t){ return '<li><h3>' + t[0] + '</h3><p>' + t[1] + '</p></li>'; }).join('') + '</ol>'; }
  function blad(id, zij){ return id === 'keuzes' ? bladKeuzes() : id === 'opstelling' ? bladOpstelling() : id === 'tips' ? bladTips() : bladPlan(zij); }

  function open(van){
    if (document.getElementById('cbTactiekboek')) return;
    var d = document.createElement('dialog'), nu = 'plan', zij = ''; d.id = 'cbTactiekboek'; d.className = 'tb'; d.setAttribute('aria-labelledby', 'tbKop');
    d.innerHTML = '<div class="tb-boven"><div class="tb-balk"><h2 id="tbKop" tabindex="-1">Tactiekboek</h2><button type="button" class="cb-knop cb-rand cb-smal" data-tbdicht>Sluiten</button></div>' +
      '<div class="tb-tabs" role="tablist" aria-label="Hoofdstukken">' + TABS.map(function(t){ return '<button type="button" role="tab" id="tbTab-' + t[0] + '" data-tbtab="' + t[0] + '" aria-controls="tbBlad">' + t[1] + '</button>'; }).join('') + '</div></div><div class="tb-blad" id="tbBlad" role="tabpanel" tabindex="0"></div>';
    var vak = d.querySelector('#tbBlad');
    function toon(id){
      nu = id; vak.innerHTML = blad(id, zij); vak.setAttribute('aria-labelledby', 'tbTab-' + id); d.scrollTop = 0;
      [].forEach.call(d.querySelectorAll('[data-tbtab]'), function(b){ var aan = b.getAttribute('data-tbtab') === id; b.setAttribute('aria-selected', String(aan)); b.tabIndex = aan ? 0 : -1; });
    }
    d.addEventListener('click', function(e){
      var t = e.target.closest('[data-tbtab]'), z = e.target.closest('[data-tbzij]');
      if (e.target === d || e.target.closest('[data-tbdicht]')) return d.close();
      if (t) return toon(t.getAttribute('data-tbtab'));
      if (z){ zij = z.getAttribute('data-tbzij'); [].forEach.call(d.querySelectorAll('[data-tbzij]'), function(b){ b.setAttribute('aria-pressed', String(b === z)); }); d.querySelector('.tb-antwoord').innerHTML = antwoord(zij); }
    });
    d.addEventListener('change', function(e){ if (e.target.id === 'tbVorm') d.querySelector('.tb-antwoord').innerHTML = vormAntwoord(e.target.value); });
    d.addEventListener('keydown', function(e){
      if (!e.target.closest('[role="tab"]')) return;
      var i = TABS.map(function(t){ return t[0]; }).indexOf(nu), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key]; if (n == null) return;
      e.preventDefault(); toon(TABS[(n + TABS.length) % TABS.length][0]); d.querySelector('[aria-selected="true"]').focus();
    });
    d.addEventListener('close', function(){ d.remove(); var terug = van && van.isConnected ? van : document.querySelector('[data-tactiekboek]'); if (terug) terug.focus({ preventScroll: true }); });
    document.body.appendChild(d); toon('plan'); d.showModal(); d.querySelector('h2').focus({ preventScroll: true });
  }
  g.CBTACTIEKBOEK = { open: open, blad: blad, vormAntwoord: vormAntwoord, PLANTEGEN: PLANTEGEN, WAAROM: WAAROM, NAAM: NAAM, TABS: TABS };
})(typeof window !== 'undefined' ? window : globalThis);
