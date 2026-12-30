/* Clubbaas (update 2.3): het scherm Bouwen. window.CBBOUWEN. Laadt pas als je het scherm opent (tekenTraining in clubbaas.js).
   Lukt het laden niet, dan blijft het scherm van 2.2 staan.

   teken(sec)        het hele scherm in sec: wat er nu bezig is, de trainingen, en de vier gebouwen met een paneel voor het gekozen gebouw
   kies(id)          het gebouw dat open staat: stadion, training, medisch of academie
   knop(id)          wat een gebouw kost en of het kan, voor het clubterrein in 3D: { wat, tekst, klein, uit } of null op het hoogste niveau
   De prijzen, de tijden en de knoppen komen uit de kaarten van clubbaas.js (K.bouwDelen). Hier staat alleen de indeling. */
(function(g){
  'use strict';
  var K = g.CBKERN, d = g.document; if (!K || g.CBBOUWEN) return;
  var css = false, wacht = null, gekozen = '';
  var st = d.createElement('link'); st.rel = 'stylesheet'; st.href = 'clubbaas-bouwen.css';
  st.onload = st.onerror = function(){ css = true; if (wacht){ var f = wacht; wacht = null; f(); } }; d.head.appendChild(st);

  var IDS = ['stadion', 'training', 'medisch', 'academie'], WAT = { stadion: 'stadion', training: 'complex', medisch: 'medisch', academie: 'academie' },
    NAAM = { stadion: 'Stadion', training: 'Trainingscomplex', medisch: 'Medische staf', academie: 'Academie' };
  function los(html){ var x = d.createElement('div'); x.innerHTML = html; return x; }
  function html(el){ return el ? el.outerHTML : ''; }
  function hoofd(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
  function niveau(id){ return K.club[WAT[id]] || 1; }
  function max(id){ var R = K.R; return id === 'stadion' ? R.stadionMax : id === 'training' ? R.complexMax : id === 'medisch' ? R.medischMax : R.academieMax; }
  function bezig(id){ return (K.club.jobs || []).filter(function(j){ return j.wat === WAT[id]; })[0]; }
  function bouwJob(){ return (K.club.jobs || []).filter(function(j){ return !/^tr\./.test(j.wat); })[0]; }

  /* wat het gebouw op een niveau doet, in korte regels */
  function doet(id, n){
    var R = K.R, C = K.C;
    if (id === 'stadion') return [hoofd(R.tribune(n)), K.munt(R.plaatsen(n)) + ' plaatsen', '+' + R.recette(n) + ' munten per thuiswedstrijd', '+' + C.fansWinst(n) + '% supporters bij een zege'];
    if (id === 'training'){ var v = R.trainingen(n); return [v + (v === 1 ? ' training' : ' trainingen') + ' tegelijk', 'Trainen tot niveau ' + R.maxTraining(n), R.selectieMax(n) + ' plekken in je selectie']; }
    if (id === 'medisch') return [hoofd(R.medischNaam(n)), n > 1 ? 'Je spelers worden ' + Math.round((R.medischHerstel[n] - 1) * 100) + '% sneller fit' : 'Je spelers worden op het gewone tempo fit', n > 1 ? 'Blessures duren ' + Math.round((1 - R.medischBlessure[n]) * 100) + '% korter' : 'Blessures duren niet korter'];
    var p = R.academiePlekken(n); return [hoofd(R.academieNaam(n)), 'Voor spelers tot kwaliteit ' + R.academieTot[n], p === 1 ? 'Een speler tegelijk' : p + ' spelers tegelijk'];
  }
  function delen(){ return K.bouwDelen(K.club); }
  function kaartVan(x, id){ return los(id === 'stadion' ? x.stadion : id === 'training' ? x.tb.complex : id === 'medisch' ? x.medisch : x.academie); }
  function knop(id){
    if (!WAT[id] || niveau(id) >= max(id) || bezig(id)) return null;
    var b = kaartVan(delen(), id).querySelector('[data-up="' + WAT[id] + '"]'); if (!b) return null;
    var bouw = id === 'stadion' || id === 'training';
    return { wat: WAT[id], tekst: b.querySelector('span').textContent, uit: b.disabled, klein: b.disabled && bouw && bouwJob() ? 'Er wordt al gebouwd' : b.querySelector('small').textContent };
  }

  function paneel(x){
    var id = gekozen, k = kaartVan(x, id), n = niveau(id), top = n >= max(id), j = bezig(id), nu = doet(id, n), dan = top ? null : doet(id, n + 1), b = k.querySelector('[data-up]'), bj = bouwJob(), extra = '', reden = '';
    var plaat = k.querySelector('.cb-stadionplaat'), naam = id === 'stadion' && K.club.stadionNaam ? K.esc(K.club.stadionNaam) : NAAM[id];
    if (id === 'stadion') extra = html(k.querySelector('.cb-fans')) + '<div class="bw-links">' + html(k.querySelector('.cb-3dkknop')) + html(k.querySelector('.cb-naamgeven')) + '</div>';
    /* .cb-academie moet eromheen: de knop Stuur zoekt daar de gekozen speler */
    if (id === 'academie') extra = '<div class="cb-academie bw-ac"><h4>Een speler wegsturen</h4><p>Hij is ' + K.R.academieDagen + ' dagen weg en komt ' + K.R.academiePlus + ' beter terug.</p>' + [].map.call(k.querySelectorAll('.cb-acbezig,.cb-ackies'), html).join('') + (k.querySelector('.cb-ackies,.cb-acbezig') ? '' : '<p>Al je spelers zijn beter dan ' + K.R.academieTot[n] + '. Bouw je academie uit om ze te trainen.</p>') + '</div>';
    if (b && b.disabled && bj && (id === 'stadion' || id === 'training')) reden = '<p class="bw-reden">Er wordt al gebouwd. Je kunt een gebouw tegelijk uitbouwen.</p>';
    var rij = function(kop, l, oud){ return '<div class="' + (oud ? 'bw-straks' : 'bw-nu') + '"><h4>' + kop + '</h4><ul>' + l.map(function(z, i){ return '<li' + (oud && oud[i] !== z ? ' class="beter"' : '') + '>' + K.esc(z) + '</li>'; }).join('') + '</ul></div>'; };
    return '<div class="bw-kop"><h3 tabindex="-1">' + naam + '</h3><span>niveau ' + n + ' van ' + max(id) + '</span></div><div class="bw-beeld">' + (plaat ? plaat.innerHTML : '') + '</div>' +
      '<div class="bw-verschil' + (dan ? '' : ' een') + '">' + rij('Nu', nu) + (dan ? rij(j ? 'Straks, niveau ' + (n + 1) : 'Niveau ' + (n + 1), dan, nu) : '') + '</div>' +
      (top ? '<p class="bw-af">Dit is het hoogste niveau.</p>' : j ? '<p class="bw-af">' + html(k.querySelector('.cb-bezig')) + '</p>' : html(b) + reden) + extra;
  }
  function trainingen(x){
    var t = K.club, k = los(x.tb.kaart), v = x.tb.velden, vrij = v - t.jobs.filter(function(j){ return /^tr\./.test(j.wat); }).length;
    return '<section class="cb-kaart bw-train" aria-labelledby="bwTrain"><div class="bw-kop"><h3 id="bwTrain">Training</h3><span>' + (vrij > 0 ? vrij + ' van ' + v + (v === 1 ? ' veld vrij' : ' velden vrij') : v === 1 ? 'Je veld is bezet' : 'Al je velden zijn bezet') + '</span></div><p class="bw-uitleg">Maakt je hele elftal blijvend beter.</p><ul>' +
      [].map.call(k.querySelectorAll('.cb-train > .cb-deel'), function(q){ var s = q.querySelector('.cb-station'), p = q.querySelector('.cb-pips'), a = p.nextElementSibling; return '<li><i aria-hidden="true">' + s.innerHTML + '</i><div><b>' + html(q.querySelector(':scope > b')).replace(/<\/?b>/g, '') + '</b><span>' + q.querySelector(':scope > .cb-klein').innerHTML + '</span>' + html(p) + '</div>' + html(a) + '</li>'; }).join('') + '</ul>' +
      '<p class="bw-uitleg">De focus van de week kies je bij <button type="button" class="cb-link" data-naar="opstelling">Opstelling</button>.</p></section>';
  }
  function bezigStrook(x){
    var l = [].filter.call(los(x.tb.kaart).querySelectorAll('.cb-job'), function(q){ return !q.classList.contains('cb-vrij'); });
    return '<section class="cb-kaart bw-bezig" aria-label="Nu bezig">' + (l.length ? '<h3>Nu bezig</h3><div>' + l.map(html).join('') + '</div>' : '<p><b>Er is nu niets bezig.</b> Kies een training of een gebouw.</p>') + '</section>';
  }
  function tabs(x){
    return '<div class="bw-tabs" role="tablist" aria-label="Kies een gebouw">' + IDS.map(function(id){ var p = kaartVan(x, id).querySelector('.cb-stadionplaat'), aan = id === gekozen;
      return '<button type="button" role="tab" id="bw-t-' + id + '" data-bw="' + id + '" aria-selected="' + aan + '" aria-controls="bwPaneel" tabindex="' + (aan ? 0 : -1) + '"><i aria-hidden="true">' + (p ? p.innerHTML : '') + '</i><b>' + { stadion: 'Stadion', training: 'Complex', medisch: 'Medisch', academie: 'Academie' }[id] + '</b><small>' + (bezig(id) ? 'in de bouw' : 'niveau ' + niveau(id)) + '</small></button>'; }).join('') + '</div>';
  }
  /* de tekeningen hebben veel lucht om zich heen: het kader om wat er echt getekend is */
  function strak(el){
    [].forEach.call(el.querySelectorAll('.bw-tabs svg,.bw-beeld svg,.bw-train li>i svg'), function(s){
      if (s.hasAttribute('data-strak')) return; try { var q = s.getBBox(), r = 2; if (q.width > 8 && q.height > 4){ s.setAttribute('viewBox', [q.x - r, q.y - r, q.width + 2 * r, q.height + 2 * r].join(' ')); s.removeAttribute('width'); s.removeAttribute('height'); s.setAttribute('data-strak', 1); } } catch (e){}
    });
  }
  function zetPaneel(sec, x){
    var p = sec.querySelector('#bwPaneel'); p.setAttribute('aria-labelledby', 'bw-t-' + gekozen); p.innerHTML = paneel(x || delen());
    [].forEach.call(sec.querySelectorAll('[data-bw]'), function(b){ var aan = b.getAttribute('data-bw') === gekozen; b.setAttribute('aria-selected', aan); b.tabIndex = aan ? 0 : -1; });
    strak(sec);
  }
  function teken(sec){
    if (!css){ wacht = function(){ if (K.scherm === 'training') teken(sec); }; return; }
    if (K.bouwKeus){ gekozen = K.bouwKeus; K.bouwKeus = ''; }
    if (!gekozen){ var j = bouwJob(); gekozen = j && j.wat === 'complex' ? 'training' : 'stadion'; }
    var a = d.activeElement, er = a && sec.contains(a), up = er && a.getAttribute('data-up'), eerst = !sec.querySelector('.bw'), x = delen();
    sec.innerHTML = '<div class="bw"><div class="bw-top"><div><h2>Bouwen</h2><p>Goede antwoorden maken elke training en elke bouw sneller klaar.</p></div><button type="button" class="cb-knop cb-blauw" data-terrein>Loop over je terrein</button></div>' +
      bezigStrook(x) + '<div class="bw-twee">' + trainingen(x) + '<section class="cb-kaart bw-gebouwen" aria-label="Gebouwen">' + tabs(x) + '<div id="bwPaneel" role="tabpanel"></div></section></div></div>';
    zetPaneel(sec, x);
    /* na een klik op een knop is die knop opnieuw getekend: de focus gaat mee */
    var naar = up ? sec.querySelector('[data-up="' + up + '"]:not([disabled])') || (/^tr\./.test(up) ? sec.querySelector('#bwTrain') : sec.querySelector('#bwPaneel h3')) : er ? sec.querySelector('#bwPaneel h3') : eerst && (!a || a === d.body) ? sec.querySelector('h2') : null;
    if (naar){ if (!naar.hasAttribute('tabindex') && naar.tagName !== 'BUTTON') naar.tabIndex = -1; naar.focus({ preventScroll: true }); }
  }
  d.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-bw]'); if (!b) return;
    gekozen = b.getAttribute('data-bw'); zetPaneel(b.closest('.bw'));
  });
  d.addEventListener('keydown', function(e){
    var b = e.target.closest && e.target.closest('[data-bw]'), n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!b || !n && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault(); var i = IDS.indexOf(gekozen); gekozen = IDS[n ? (i + n + 4) % 4 : e.key === 'Home' ? 0 : 3];
    var s = b.closest('.bw'); zetPaneel(s); s.querySelector('[data-bw="' + gekozen + '"]').focus();
  });
  g.CBBOUWEN = { teken: teken, knop: knop, kies: function(id){ if (WAT[id]) gekozen = id; }, doet: doet };
})(window);
