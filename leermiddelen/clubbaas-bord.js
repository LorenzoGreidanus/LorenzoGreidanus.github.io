/* Clubbaas: het rustige digibord. window.CBBORD. Laadt pas op het bord, vanaf de dag van C.HYPE 'bord' (bordRust in clubbaas.js).

   CBBORD.zet(g)   na elke keer dat clubbaas.js de kop of de wedstrijd tekent. g: { j, conf, lente, kerst, bal, af, sp, door }
                   j: het antwoord van /bord. conf: Alle wedstrijden, of null. bal: zoveel ballen van de Lentebeker zijn al getrokken.
                   af: het moment van de loting waarnaar het bord aftelt. sp: de speler van de wedstrijd. door(): naar de volgende wedstrijd

   De kop heeft hoogstens drie knoppen, de rest staat onder Meer. Is er vandaag een loting, show of huldiging, dan staat die vooraan in oranje. Samen lezen staat
   daar de eerste week van de openingskrant, net als in het draaiboek van de docent.
   Een onbekende knop komt onder Meer. Bij Alle wedstrijden staat in de balk onder het veld hoeveel er nog komen, met Volgende wedstrijd. */
(function(){
  'use strict';
  var K = window.CBKERN; if (!K || !K.C || window.CBBORD) return;
  var C = K.C, $ = K.$, G = {}, open = false, kwijt = '', klok = 0;
  /* een samenvatting duurt gemiddeld zo lang (gemeten, met het laden en de stilte erna), in seconden. Bewust een vast getal: de echte duur hangt af
     van het aantal goals en zou bij de wedstrijden die nog komen iets verklappen */
  var SAMENVATTING = 80, HEEL = 535;   /* HEEL: een hele wedstrijd */
  function duur(s){ var m = Math.round(s / 60); return m < 1 ? 'minder dan een minuut' : 'ongeveer ' + m + (m === 1 ? ' minuut' : ' minuten'); }
  function kort(s){ return '± ' + Math.max(1, Math.round(s / 60)) + ' min'; }
  function sleutel(b){ return b.id || (b.hasAttribute('data-chopen') ? b.getAttribute('data-chopen') : [].map.call(b.attributes, function(a){ return a.name; }).filter(function(n){ return /^data-/.test(n); })[0] || b.className); }
  /* wat er vandaag bijzonder is, het belangrijkste eerst */
  function vandaag(G, nu){
    var dag = C.dagVan(nu), is = function(t){ return t > 0 && t < Infinity && C.dagVan(t) === dag; }, s = (G.j && G.j.show) || {}, l = G.lente || {}, uit = ['data-elfbord'];
    if (l.hulde && (is(l.finale) || is(l.klaar))) uit.push('cbBordHulde');
    if (is(G.af)) uit.push('cbBordLotAf');
    if (G.lente && (G.bal || is(l.t))) uit.push('cbBordLente');
    if (G.kerst && Object.keys(C.KERSTLOTING || {}).some(function(k){ return String(C.KERSTLOTING[k]).slice(0, 10) === dag; })) uit.push('cbBordLot');
    if (s.slotdag && is(s.slotdag.t)) uit.push('slotdag', 'indeling');
    if (s.trailer && is(C.hypeT('trailer'))) uit.push('trailer');
    /* nu aangezet in Beheer: hypeT is dan 0 en aan is het moment waarop dat gebeurde */
    var o = C.hypeT('opening') || ((((G.j || {}).updates || {}).hype || {}).opening || {}).aan; if ((G.j || {}).seizoen <= 2 && nu >= o && nu - o < 7 * 864e5) uit.push('cbBordLees');
    return uit;
  }
  /* volg: de knoppen op volgorde. bij: wat er vandaag bijzonder is. conf: loopt Alle wedstrijden? Geeft wat bovenin staat en wat onder Meer */
  function verdeel(volg, bij, conf){
    var top = (conf ? ['verder', 'cbBordConf', 'cbBordVol'] : bij.slice(0, 2).concat(['cbBordVol', 'cbBordConf', 'data-bordonthul', 'cbBordLees'])).filter(function(s){ return volg.indexOf(s) >= 0; }).slice(0, 3);
    /* volledig scherm staat altijd achteraan, zodat hij op zijn plek blijft */
    if (top.indexOf('cbBordVol') >= 0) top = top.filter(function(s){ return s !== 'cbBordVol'; }).concat('cbBordVol');
    return { top: top, rest: volg.filter(function(s){ return top.indexOf(s) < 0; }) };
  }
  function kop(){
    var k = $('cbBordKop'), vak = k && k.querySelector('.cb-bord-knoppen'); if (!vak || vak.querySelector('.cb-bordmeer')) return;
    var per = {}, volg = [], c = G.conf;
    [].slice.call(vak.children).forEach(function(b){ var s = sleutel(b); per[s] = b; volg.push(s); });
    if (c){ var v = document.createElement('button'); v.type = 'button'; v.className = 'cb-knop cb-bord-lot'; v.setAttribute('data-bordverder', ''); per.verder = v; volg.push('verder'); }
    var bij = c ? [] : vandaag(G, K.nu()).filter(function(s){ return per[s]; }), wat = verdeel(volg, bij, c), top = wat.top, rest = wat.rest;
    if (bij.length){ per[bij[0]].classList.remove('cb-bord-lot'); per[bij[0]].classList.add('cb-bordnu'); }
    var alle = per.cbBordConf, n = !c && alle && +((/\((\d+)\)/.exec(alle.textContent) || [])[1] || 0); if (n) alle.insertAdjacentHTML('beforeend', ' <small>' + kort(n * SAMENVATTING) + '</small>');
    vak.textContent = ''; top.forEach(function(s){ vak.appendChild(per[s]); });
    var d = document.createElement('details'); d.className = 'cb-bordmeer'; d.innerHTML = '<summary class="cb-knop cb-bord-lot">Meer<i aria-hidden="true"></i></summary><div class="cb-bordmeerlijst"></div>'; d.hidden = !rest.length;
    rest.forEach(function(s){ d.lastChild.appendChild(per[s]); }); d.open = open && !!rest.length; vak.appendChild(d);
    /* de kop wordt elke twintig seconden opnieuw getekend: het menu blijft dan open en het toetsenbord blijft waar het was */
    d.addEventListener('toggle', function(){ if (d.isConnected) open = d.open; });
    if (kwijt && document.activeElement === document.body){ var f = kwijt === 'meer' ? d.firstChild : per[kwijt]; if (f) f.focus({ preventScroll: true }); }
    knopVerder();
  }
  /* is de wedstrijd in beeld die nu aan de beurt is? Pas dan kan hij worden overgeslagen */
  function klaar(){ var t = document.querySelector('.cb-confteller'); return !!(G.conf && t && +t.getAttribute('data-i') === G.conf.i); }
  function knopVerder(){
    var c = G.conf, laatste = c && c.i >= c.lijst.length - 1;
    document.querySelectorAll('[data-bordverder]').forEach(function(b){ b.textContent = laatste ? 'Naar de uitslagen' : 'Volgende wedstrijd'; b.disabled = !klaar(); });
  }
  /* de balk onder het veld: hoeveelste wedstrijd, hoe lang nog, en overslaan */
  function balk(){
    var c = G.conf, b = document.querySelector('#cb-wedstrijd .cb-bediening'); if (!c || !b || !G.sp || b.querySelector('.cb-confteller')) return;
    b.insertAdjacentHTML('afterbegin', '<span class="cb-confteller" data-i="' + c.i + '"><b>' + (c.i + 1) + ' van ' + c.lijst.length + '</b><small></small></span>');
    $('cbSamen').insertAdjacentHTML('beforebegin', '<button type="button" class="cb-knop cb-rand cb-smal" data-bordverder></button>'); b.classList.add('cb-confbalk');
    knopVerder(); tel(); clearInterval(klok); klok = setInterval(tel, 1000);
  }
  function tel(){
    var c = G.conf, s = document.querySelector('.cb-confteller small'); if (!c || !s) return clearInterval(klok);
    var t = 'nog ' + duur(Math.max(0, (G.sp.totaal - G.sp.t) || 0) + (c.lijst.length - 1 - c.i) * SAMENVATTING); if (s.textContent !== t) s.textContent = t;
  }
  /* de grote startknop zegt hoe lang de hele wedstrijd duurt */
  function start(){ var b = $('cbBordStartVol'); if (b && !b.querySelector('small')) b.insertAdjacentHTML('beforeend', '<small>' + duur(HEEL) + '</small>'); }
  /* Alle wedstrijden is gestopt: de wedstrijd in beeld speelt door, de teller en de knop gaan weg */
  function balkWeg(){ clearInterval(klok); document.querySelectorAll('#cb-wedstrijd .cb-confteller,#cb-wedstrijd [data-bordverder]').forEach(function(x){ x.remove(); }); document.querySelectorAll('.cb-confbalk').forEach(function(x){ x.classList.remove('cb-confbalk'); }); }
  function zet(g){ G = g; document.documentElement.classList.add('cb-bordrust'); kop(); if (G.conf) balk(); else balkWeg(); start(); knopVerder(); }

  document.addEventListener('click', function(e){
    var m = document.querySelector('.cb-bordmeer'), v = e.target.closest('[data-bordverder]');
    if (m && m.open && !e.target.closest('.cb-bordmeer > summary')) m.open = open = false;
    if (!v || !klaar()) return;
    /* na de laatste komen de uitslagen eroverheen: dan speelt er onder niets door */
    if (G.conf.i >= G.conf.lijst.length - 1){ var p = $('cbPauze'); if (p && p.textContent === 'Pauze') p.click(); }
    v.disabled = true; G.door();
  });
  document.addEventListener('keydown', function(e){ var m = document.querySelector('.cb-bordmeer'); if (e.key === 'Escape' && m && m.open){ m.open = open = false; m.firstChild.focus({ preventScroll: true }); } });
  document.addEventListener('focusin', function(e){ var b = e.target.closest && e.target.closest('#cbBordKop .cb-bord-knoppen button,#cbBordKop .cb-bord-knoppen summary'); kwijt = !b ? '' : b.matches('summary') ? 'meer' : b.hasAttribute('data-bordverder') ? 'verder' : sleutel(b); });
  document.addEventListener('pointerdown', function(e){ if (!e.target.closest('#cbBordKop')) kwijt = ''; });

  var st = document.createElement('style');
  st.textContent = '.cb-bordrust .cb-bordkop h1{white-space:nowrap}.cb-bordrust .cb-bord-div{flex:none}' +
    '.cb-bordrust .cb-bord-knoppen{align-items:center}.cb-bordrust .cb-bord-knoppen .cb-knop{white-space:nowrap}.cb-bordrust .cb-bord-knoppen small{font-weight:500;font-size:.8em;opacity:.85}' +
    '.cb-knop.cb-bordnu{display:inline-flex;align-items:center;gap:8px;background:#EA9836;color:#14224C;border:1.5px solid #EA9836}.cb-knop.cb-bordnu:hover{background:#F0AC58}.cb-bordnu svg{background:#14224C;border-radius:6px;padding:2px}' +
    '.cb-bordmeer{position:relative}.cb-bordmeer[hidden]{display:none}.cb-bordmeer>summary{list-style:none;user-select:none;cursor:pointer}.cb-bordmeer>summary::-webkit-details-marker{display:none}' +
    '.cb-bordmeer>summary i{width:7px;height:7px;margin-left:2px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg)}.cb-bordmeer[open]>summary i{transform:translateY(2px) rotate(-135deg)}.cb-bordmeer[open]>summary{background:#204ECF}' +
    '.cb-bordmeerlijst{position:absolute;right:0;top:calc(100% + 8px);z-index:90;display:grid;gap:6px;width:max-content;min-width:230px;max-width:86vw;padding:10px;border-radius:14px;background:var(--kaart);border:1.5px solid var(--rand);box-shadow:0 14px 36px rgba(5,8,26,.45)}.cb-bordmeerlijst .cb-knop{width:100%;justify-content:flex-start;margin:0}' +
    '.cb-confteller{display:grid;flex:none;line-height:1.2;color:var(--ink)}.cb-confteller b{font-size:1.05rem}.cb-confteller small{font-size:.8rem;color:var(--zacht)}.cb-tv.vol .cb-confteller{color:#FBF6F1}.cb-tv.vol .cb-confteller small{color:#C9D2EE}' +
    '.cb-bordstart .cb-groot small{display:block;margin-top:2px;font-size:.72em;font-weight:500}.cb-bordstart .cb-groot{flex-direction:column;gap:0;padding-top:8px;padding-bottom:8px}' +
    /* de startknop in het deel van het veld dat zonder scrollen te zien is. Op een laag scherm begint het veld rond 300 pixels */
    '@media(min-width:721px){.cb-bordrust .cb-bordstart{bottom:auto;top:max(12px,calc((100vh - 460px) / 2))}}' +
    '@media(max-width:1180px){.cb-confbalk #cbSamen{display:none}}' +
    '@media(max-width:720px){.cb-bordrust .cb-wed{grid-template-columns:minmax(0,1fr)}.cb-bordrust .cb-bordkop{flex-wrap:wrap}.cb-bordrust .cb-bord-knoppen{margin-left:0;justify-content:flex-start}.cb-bordmeer{position:static}.cb-bordmeerlijst{left:12px;right:12px;width:auto;max-width:none}}';
  document.head.appendChild(st);
  window.CBBORD = { zet: zet, vandaag: vandaag, verdeel: verdeel };
})();
