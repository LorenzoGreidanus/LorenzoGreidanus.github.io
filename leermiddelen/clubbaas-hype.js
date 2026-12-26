/* Clubbaas: de aanloop naar seizoen 2. window.CBHYPE. Laadt pas als iemand iets opent (metHype in clubbaas.js).

     open('trailer', o)    de trailer: drie stadions uit de divisie, goals van seizoen 1, de beker en de datum. In 3D met clubbaas-3d.js en
                           clubbaas-intro.js; zonder 3D of met minder beweging een platte versie
     open('indeling', o)   de nieuwe divisie als show, hoogstens een minuut
     open('slotdag', o)    de laatste speelronde: de stand loopt mee met elke goal, daarna de huldiging
   o: { div, van: de knop die de aandacht terugkrijgt, bord: 1 op het digibord }
   Niets start vanzelf: er staat altijd eerst een startknop. */
(function(){
  'use strict';
  var K = window.CBKERN; if (!K) return;
  var C = K.C, PI = Math.PI, nu = null;
  if (!document.querySelector('link[href*="clubbaas-hype.css"]')){
    var st = document.createElement('link'); st.rel = 'stylesheet'; st.href = (document.currentScript && document.currentScript.src || 'clubbaas-hype.js').replace(/clubbaas-hype\.js/, 'clubbaas-hype.css'); document.head.appendChild(st);
  }
  function esc(t){ return K.esc(t); }
  function logo(c, m){ return c.logo ? C.clubLogo(c, m) : '<i class="ch-geenlogo"></i>'; }
  function rustig(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function gezicht(naam, m, kit){ return !window.AVATAR ? '' : C.gezichtTenue ? C.gezichtTenue(naam, m, kit) : AVATAR.svg(naam, m); }
  function klem(x, a, b){ return x < a ? a : x > b ? b : x; }
  function zacht(f){ f = klem(f, 0, 1); return f * f * (3 - 2 * f); }
  function lerp(a, b, f){ return a + (b - a) * f; }
  function knop(kl, wat, tekst, extra){ return '<button type="button" class="cb-knop ' + kl + '" data-chdoe="' + wat + '"' + (extra || '') + '>' + tekst + '</button>'; }
  function plaats(n){ return n + 'e'; }
  /* weg uit de show en naar een gewoon scherm: ook het venster waar de show uit geopend werd gaat dicht */
  function verder(p, attr, wat){
    p.d.close();
    setTimeout(function(){
      [].slice.call(document.querySelectorAll('dialog[open]')).forEach(function(d){ var q = d.querySelector('[data-szdicht],[data-roaddicht]'); if (q) q.click(); else d.close(); });
      var b = document.createElement('button'); b.type = 'button'; b.hidden = true; b.setAttribute(attr, wat); document.body.appendChild(b); b.click(); b.remove();
    }, 30);
  }

  /* ---------- het podium: een venster over de hele pagina ---------- */
  function podium(klas, titel, o){
    var d = document.createElement('dialog'), weg = [];
    d.className = 'ch ' + klas; d.setAttribute('aria-labelledby', 'chKop');
    d.innerHTML = '<header class="ch-kop"><h2 id="chKop" tabindex="-1">' + titel + '</h2><div class="ch-knoppen"><span class="ch-eigen"></span>' + (document.fullscreenEnabled ? knop('cb-rand', 'vol', 'Volledig scherm', ' aria-pressed="false"') : '') + knop('cb-oker', 'dicht', 'Sluiten') + '</div></header><div class="ch-lijf"><p class="ch-wacht" role="status">Even laden.</p></div>';
    document.body.appendChild(d); document.documentElement.classList.add('ch-open');
    function dicht(){ if (!nu) return; nu = null; weg.forEach(function(f){ try { f(); } catch (e){} }); if (document.fullscreenElement === d) try { document.exitFullscreen(); } catch (e){} d.remove(); document.documentElement.classList.remove('ch-open'); if (o.van && o.van.isConnected) o.van.focus({ preventScroll: true }); }
    d.addEventListener('close', dicht);
    d.addEventListener('fullscreenchange', function(){ var b = d.querySelector('[data-chdoe="vol"]'), v = document.fullscreenElement === d; if (b){ b.setAttribute('aria-pressed', v); b.textContent = v ? 'Kleiner' : 'Volledig scherm'; } });
    var doe = {};
    d.addEventListener('click', function(e){
      var b = e.target.closest('[data-chdoe]'); if (!b) return; var w = b.getAttribute('data-chdoe');
      if (w === 'dicht') d.close();
      else if (w === 'vol'){ if (document.fullscreenElement === d) document.exitFullscreen(); else if (d.requestFullscreen){ var p = d.requestFullscreen(); if (p && p.catch) p.catch(function(){}); } }
      else if (doe[w]) doe[w](b);
    });
    d.showModal(); d.querySelector('#chKop').focus({ preventScroll: true });
    return { d: d, lijf: d.querySelector('.ch-lijf'), eigen: d.querySelector('.ch-eigen'), doe: doe, bijDicht: function(f){ weg.push(f); }, leeft: function(){ return !!nu && d.isConnected; } };
  }
  function mis(p, t){ p.lijf.innerHTML = '<div class="ch-start"><p class="ch-fout" role="status">' + esc(t) + '</p></div>'; }
  function divKeus(j, bij){
    if (!j.divisies || j.divisies.length < 2) return '';
    return '<label class="ch-div"><span>Divisie</span><select data-chdiv aria-label="Kies een divisie">' + j.divisies.map(function(n){ return '<option value="' + n + '"' + (n === j.div ? ' selected' : '') + '>' + esc(C.divNaam(n)) + (n === j.eigen ? ' (jij)' : '') + '</option>'; }).join('') + '</select></label>';
  }
  /* een klok die stilstaat bij pauze en in een ander tabblad. Een traag apparaat loopt iets langzamer in plaats van te springen */
  function klok(tik){
    var t = 0, loopt = false, was = 0, raf = 0, snel = 1, zelf = { t: function(){ return t; }, zet: function(x){ t = x; }, snel: function(x){ snel = x; }, loopt: function(){ return loopt; },
      start: function(){ if (loopt) return; loopt = true; was = performance.now(); raf = requestAnimationFrame(lus); }, stop: function(){ loopt = false; cancelAnimationFrame(raf); } };
    function lus(n){ if (!loopt) return; t += Math.min(120, Math.max(0, n - was)) / 1000 * snel; was = n; raf = requestAnimationFrame(lus); tik(t); }
    return zelf;
  }

  /* ---------- de trailer ---------- */
  var SHOT = 2.5, DUIK = 2.8, CLIP = 3, BEKER = 2, SLOT = 4.4;
  /* wie er in beeld komt: een laag, een middelgroot en een groot stadion, elk in een andere kleur, met je eigen club erbij als dat kan */
  function kiesStadions(clubs){
    var l = clubs.slice().sort(function(a, b){ return (a.stadion || 1) - (b.stadion || 1); }), n = l.length; if (!n) return [];
    var ver = function(c, uit){ return uit.every(function(x){ return !C.kleurAfstand || C.kleurAfstand(x.k1, c.k1) > 0.18; }); }, uit = [];
    [0, 0.5, 1].forEach(function(f){
      var mid = Math.round(f * (n - 1)), kan = l.filter(function(c){ return uit.indexOf(c) < 0; }).sort(function(a, b){ return Math.abs(l.indexOf(a) - mid) - Math.abs(l.indexOf(b) - mid); });
      uit.push(kan.slice(0, 5).filter(function(c){ return ver(c, uit); })[0] || kan[0]);
    });
    uit = uit.filter(Boolean); var ik = l.filter(function(c){ return c.jij; })[0];
    if (ik && uit.indexOf(ik) < 0){ var b = 0; uit.forEach(function(c, i){ if (Math.abs((c.stadion || 1) - (ik.stadion || 1)) < Math.abs((uit[b].stadion || 1) - (ik.stadion || 1))) b = i; }); uit[b] = ik; }
    return uit.sort(function(a, b){ return (a.stadion || 1) - (b.stadion || 1); });
  }
  /* drie goals: liefst een van jezelf, en niet uit een wedstrijd die je nog moet kijken */
  function kiesGoals(goals, clubs){
    var ik = clubs.filter(function(c){ return c.jij; })[0], dicht = {};
    ((K.club && K.club.nieuws) || []).forEach(function(n){ if (n.dag && K.ongezien && K.ongezien(n)) dicht[n.dag + '|' + n.m] = 1; });
    var l = goals.filter(function(g){ return !dicht[g.dag + '|' + g.m]; }), eigen = ik ? l.filter(function(g){ return g.clubs[g.k].naam === ik.naam; })[0] : null, uit = eigen ? [eigen] : [];
    l.forEach(function(g){ if (uit.length < 3 && uit.indexOf(g) < 0 && !uit.some(function(x){ return x.clubs[x.k].naam === g.clubs[g.k].naam; })) uit.push(g); });
    return uit;
  }
  /* (2.1) het thuisshirt van een club, met de derde kleur, de grootte en de draaiing van het patroon */
  function kitVan(c, w){ return Object.assign({ k1: c.k1, k2: c.k2, patroon: c.patroon }, C.px && C.px(c, w)); }
  function kits(g){
    var a = g.clubs[0], b = g.clubs[1], t = kitVan(a, 't'), u = Object.assign({ k1: b.uitK1 || b.k2 || '#FBF6F1', k2: b.uitK2 || b.k1, patroon: b.uitPat || 'effen' }, C.px && C.px(b, 'u'));
    if (C.kleurAfstand && C.kleurAfstand(t.k1, u.k1) < 0.2) u = kitVan(b, 't'); if (C.kleurAfstand && C.kleurAfstand(t.k1, u.k1) < 0.2) u = { k1: '#FBF6F1', k2: b.k1, patroon: 'effen' };
    return [t, u];
  }
  /* de vier doelpunten van de intro: welke ploeg scoort, en welke speler in het rijtje schiet of voorzet. Het eerste (0) doet hier niet mee: daar staat de
     keeper groot in beeld en de maker klein achter het doel. Je eigen goal krijgt de kopbal (1), met de maker vooraan, of de vrije trap (3) */
  var WIE = [0, 1, 0, 1], MAKER = [0, 1, 1, 0];
  function goalPlan(goals){
    var vrij = [1, 2, 3], l = [];
    /* de eerste is je eigen goal en kiest als eerste */
    goals.slice(0, 1).concat(goals.slice(1).sort(function(a, b){ return (b.sh === 'vrij') - (a.sh === 'vrij'); })).forEach(function(g){ var i = g.sh === 'vrij' && vrij.indexOf(3) >= 0 ? 3 : vrij[0]; vrij.splice(vrij.indexOf(i), 1); l.push({ g: g, clip: i }); });
    return l.sort(function(a, b){ return a.clip - b.clip; });
  }
  function setVan(p){
    var g = p.g, w = WIE[p.clip], volg = w === g.k ? [0, 1] : [1, 0], kt = kits(g), namen = volg.map(function(k){ var elf = (g.elf && g.elf[k]) || [], n = elf.slice(1).filter(function(x){ return x !== g.naam && x !== g.as; }).reverse().slice(0, 7); while (n.length < 7) n.push(g.clubs[k].naam + ' ' + n.length); return n.concat(elf[0] || g.clubs[k].naam + ' keeper'); });
    namen[w][MAKER[p.clip]] = g.naam; if (g.as) namen[w][MAKER[p.clip] ? 0 : 1] = g.as;
    return { ploeg: volg.map(function(k){ return g.clubs[k]; }), kit: volg.map(function(k){ return kt[k]; }), ring: volg.map(function(k){ return kt[k].k1; }), namen: namen, g: g };
  }
  function goalKop(g){ var c = g.clubs[g.k], q = kits(g)[g.k]; return '<i class="ch-taggz" style="--k:' + esc(q.k1) + '">' + gezicht(g.naam, 80, q) + '</i>' + logo(c, 64) + '<span><small>' + esc(g.naam) + '</small>' + esc(c.naam) + '</span>'; }
  function scenes(j){
    var clubs = j.clubs, st = kiesStadions(clubs), pl = goalPlan(kiesGoals(j.goals || [], clubs)), l = [], t = 0;
    var bij = function(x, d){ x.van = t; x.duur = d; t += d; x.tot = t; l.push(x); };
    var echt = clubs.length, woord = [['Seizoen 1', echt + ' clubs'], ['Op weg naar', 'de laatste speelronde'], ['En dan', '1 kampioen']];
    st.forEach(function(c, i){ bij({ s: 'stadion', c: c, i: i, w: woord[i + 3 - st.length] || woord[i] }, SHOT); });
    if (pl.length){ bij({ s: 'duik', w: pl.some(function(p){ return p.g.div !== j.div; }) ? ['Goals van', 'seizoen ' + j.sz] : ['Goals uit de', C.divNaam(j.div)] }, DUIK); pl.forEach(function(p, i){ bij({ s: 'goal', p: p, i: i }, CLIP); }); }
    bij({ s: 'beker', w: ['Wie pakt', 'de titel?'] }, BEKER); bij({ s: 'slot' }, SLOT);
    return { l: l, duur: t, st: st, pl: pl, clubs: clubs };
  }
  function krans(j){ var l = j.clubs.slice(0, 16); return '<div class="ch-krans" aria-hidden="true">' + l.map(function(c, i){ return '<i style="--i:' + i + ';--n:' + l.length + '">' + logo(c, 56) + '</i>'; }).join('') + '</div>'; }
  /* wat seizoen 2 belooft; de vier talenten alleen als de jeugddag doorgaat */
  function beloftes(){ return ['Nieuwe divisies'].concat(C.updateT && C.updateT('2.3') < Infinity ? ['Vier talenten'] : [], ['Iedereen op nul']); }
  function slotKaart(j){
    return '<div class="ch-slotkaart">' + krans(j) + '<div class="ch-slottekst"><span>Clubbaas</span><b>Seizoen 2</b><em>1 maart</em><p class="ch-belofte">' + beloftes().map(function(x){ return '<i>' + x + '</i>'; }).join('') + '</p></div></div>';
  }
  function zinVan(x){
    return x.s === 'stadion' ? 'Het stadion van ' + x.c.naam + '. ' + x.w.join(' ') + '.' : x.s === 'goal' ? 'Doelpunt van ' + x.p.g.naam + ' voor ' + x.p.g.clubs[x.p.g.k].naam + ', in speelronde ' + x.p.g.r + '.' : x.s === 'slot' ? 'Seizoen 2 begint op 1 maart. ' + beloftes().join('. ') + '.' : x.w.join(' ') + (x.s === 'beker' ? '' : '.');
  }
  function trailer(p, j, o){
    var sc = scenes(j), stil = rustig(), plat = stil || !window.CB3D || !CB3D.kan() || !window.CBINTRO || !CBINTRO.kan(), T3 = null, geluid = null, klaar = false, vorig = null;
    p.lijf.innerHTML = '<div class="ch-doek" data-stand="start"><div class="ch-beeld"></div><div class="ch-veeg" aria-hidden="true"></div><div class="ch-woord" aria-hidden="true"></div><div class="ch-balkje" aria-hidden="true"><i></i></div>' +
      '<div class="ch-start ch-poster">' + krans(j) + '<div class="ch-startkaart"><p class="ch-hand">de trailer van</p><h3>Seizoen 2</h3><p>' + esc(C.divNaam(j.div)) + ', ongeveer ' + Math.round(sc.duur) + ' seconden. Er zit geen geluid bij, tenzij je dat aanzet.</p>' + knop('cb-koraal', 'speel', 'Speel de trailer') + '<p class="ch-klaarzet" role="status"></p></div></div></div>' +
      '<p class="sronly" aria-live="polite" id="chZeg"></p>';
    p.eigen.innerHTML = (o.bord ? divKeus(j) : '') + knop('cb-rand', 'pauze', 'Pauze', ' hidden') + knop('cb-rand', 'geluid', 'Geluid', ' aria-pressed="false"');
    var doek = p.lijf.querySelector('.ch-doek'), beeld = doek.querySelector('.ch-beeld'), woord = doek.querySelector('.ch-woord'), start = doek.querySelector('.ch-start'), kl = klok(tik), pz = p.eigen.querySelector('[data-chdoe="pauze"]');
    function zeg(t){ var z = p.d.querySelector('#chZeg'); if (z) z.textContent = t; }
    function scene(t){ for (var i = 0; i < sc.l.length; i++) if (t < sc.l[i].tot) return sc.l[i]; return sc.l[sc.l.length - 1]; }
    function wissel(x){
      vorig = x; doek.setAttribute('data-scene', x.s); woord.className = 'ch-woord'; void woord.offsetWidth;
      if (x.s === 'stadion') woord.innerHTML = '<div class="ch-groot"><span>' + esc(x.w[0]) + '</span><b>' + esc(x.w[1]) + '</b></div><div class="ch-wie">' + logo(x.c, 44) + '<span><b>' + esc(x.c.naam) + '</b>' + esc(x.c.stadionNaam || 'Stadion niveau ' + (x.c.stadion || 1)) + '</span></div>';
      else if (x.s === 'goal'){ var g = x.p.g; woord.innerHTML = '<div class="ch-goalregel"><b>' + esc(g.clubs[0].naam) + ' tegen ' + esc(g.clubs[1].naam) + '</b><span>speelronde ' + g.r + ', minuut ' + g.min + '</span></div>'; }
      else if (x.s === 'slot') woord.innerHTML = slotKaart(j);
      else woord.innerHTML = '<div class="ch-groot"><span>' + esc(x.w[0]) + '</span><b>' + esc(x.w[1]) + '</b></div>';
      woord.classList.add('aan'); zeg(zinVan(x));
      if (x.van > 0 && !stil && x.s !== 'goal' && x.s !== 'slot'){ var v = doek.querySelector('.ch-veeg'); v.classList.remove('gaat'); void v.offsetWidth; v.classList.add('gaat'); }
      if (plat) platBeeld(beeld, x, j);
    }
    function tik(t){
      if (!p.leeft()) return kl.stop();
      if (t >= sc.duur) return einde();
      var x = scene(t); if (x !== vorig) wissel(x);
      doek.querySelector('.ch-balkje i').style.width = (100 * t / sc.duur).toFixed(2) + '%';
      if (T3) try { if (!T3.teken(x, t)) naarPlat(); } catch (e){ if (window.console) console.warn('trailer', e); naarPlat(); }
      if (geluid) geluid.bij(x, t - x.van);
    }
    function naarPlat(){ plat = true; if (T3) T3.weg(); T3 = null; beeld.innerHTML = ''; if (vorig) platBeeld(beeld, vorig, j); }
    function einde(){ kl.stop(); if (geluid) geluid.stil(); pz.hidden = true; doek.setAttribute('data-stand', 'eind'); start.className = 'ch-start'; start.innerHTML = '<div class="ch-eindknoppen">' + knop('cb-koraal', 'speel', 'Nog een keer') + '</div>'; }
    function speel(){ vorig = null; kl.zet(0); doek.setAttribute('data-stand', 'speelt'); pz.hidden = false; pz.textContent = 'Pauze'; if (T3) T3.terug(); kl.start(); p.d.querySelector('[data-chdoe="pauze"]').focus({ preventScroll: true }); }
    p.doe.speel = function(b){
      if (plat || klaar) return speel();
      b.disabled = true; b.textContent = 'Klaarzetten'; p.lijf.querySelector('.ch-klaarzet').textContent = 'De stadions worden gebouwd.';
      maak3d(beeld, sc, function(r){ if (!p.leeft()){ if (r) r.weg(); return; } klaar = true; if (r) T3 = r; else plat = true; speel(); }, p.leeft);
    };
    p.doe.pauze = function(){ if (kl.loopt()){ kl.stop(); if (geluid) geluid.stil(); pz.textContent = 'Verder'; doek.classList.add('stil'); } else { kl.start(); pz.textContent = 'Pauze'; doek.classList.remove('stil'); } };
    p.doe.geluid = function(b){ var aan = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', aan); if (aan && !geluid) geluid = maakGeluid(); else if (!aan && geluid){ geluid.stil(); geluid = null; } };
    p.bijDicht(function(){ kl.stop(); if (T3) T3.weg(); if (geluid) geluid.stil(); });
    if (!o.bord) p.lijf.querySelector('[data-chdoe="speel"]').focus({ preventScroll: true });
  }
  /* alleen de eigen stadiongeluiden van de wedstrijdherhaling; standaard uit */
  function maakGeluid(){
    var pub = new Audio('clubbaas-sfx/publiek.mp3'), goal = new Audio('clubbaas-sfx/goal.mp3'), had = null; pub.loop = true; pub.volume = 0.25; goal.volume = 0.55;
    return { bij: function(x, t){ if (pub.paused){ var q = pub.play(); if (q && q.catch) q.catch(function(){}); } if (x.s === 'goal' && t > 1.95 && had !== x){ had = x; goal.currentTime = 0; var r = goal.play(); if (r && r.catch) r.catch(function(){}); } if (x.van === 0) had = null; }, stil: function(){ pub.pause(); goal.pause(); } };
  }
  function platBeeld(el, x, j){
    var h = '';
    if (x.s === 'stadion') h = '<div class="ch-platstadion">' + (window.CBTEKEN ? CBTEKEN.stadionSvg(x.c.stadion || 1, x.c) : '') + '</div>';
    else if (x.s === 'goal'){ var g = x.p.g, kt = kits(g); h = '<div class="ch-platgoal" style="--k:' + esc(kt[g.k].k1) + '"><div class="ch-platgz" style="--k:' + esc(kt[g.k].k1) + '">' + gezicht(g.naam, 220, kt[g.k]) + '</div><div class="ch-platnaam">' + goalKop(g) + '</div></div>'; }
    else if (x.s === 'beker') h = '<div class="ch-platbeker">' + (K.bekerGroot ? K.bekerGroot(240) : schaal(null, 240)) + '</div>';
    else if (x.s === 'duik') h = '<div class="ch-platrij">' + j.clubs.slice(0, 8).map(function(c){ return logo(c, 84); }).join('') + '</div>';
    el.innerHTML = '<div class="ch-plat">' + h + '</div>';
  }
  /* de camera's bij de drie stadions: om het stadion heen, laag langs de ingang omhoog, en van hoog naar beneden */
  var CAM = [
    function(f){ return { a: lerp(0.75, 0.3, f), h: lerp(0.3, 0.4, f), z: lerp(0.92, 0.8, f), y: 4 }; },
    function(f){ return { a: lerp(-0.5, -0.1, f), h: lerp(0.13, 0.3, f), z: lerp(0.66, 0.82, f), y: lerp(9, 6, f) }; },
    function(f){ return { a: lerp(0.95, 0.5, f), h: lerp(0.72, 0.36, f), z: lerp(1.0, 0.74, f), y: lerp(2, 8, f) }; }
  ];
  /* staand kijkt de camera van de korte kant en van hoger op het veld neer: zo vult het stadion de hoogte, zonder lege lucht */
  var STAAND = [
    function(f){ return { a: lerp(1.95, 1.7, f), h: lerp(0.9, 0.82, f), z: lerp(1.02, 0.94, f), y: 0 }; },
    function(f){ return { a: lerp(1.2, 1.42, f), h: lerp(0.62, 0.8, f), z: lerp(0.9, 0.98, f), y: 2 }; },
    function(f){ return { a: lerp(1.95, 1.66, f), h: lerp(1.1, 0.78, f), z: lerp(1.02, 0.92, f), y: 2 }; }
  ];
  /* de camera bij de doelpunten in de trailer. Liggend is alleen de doorbraak (2) anders: dichterbij, met de maker groot in beeld.
     Na die goal draait de camera mee met de maker, die naar de hoek rent om te juichen */
  function v3(a, b, f){ return a.map(function(x, i){ return lerp(x, b[i], f); }); }
  function camGoal(nr, t, staand){
    var f = zacht(t / 3);
    if (nr === 'beker') return staand ? { oog: v3([4.5, 7.5, 13.5], [-2.5, 8.6, 14.5], t / 1.5), doel: [0, 1.9, 0] } : null;
    if (staand) return nr === 1 ? { oog: v3([31, 11, 9], [34, 10, 7.5], f), doel: v3([46, 0.6, -4], [48.5, 0.6, -1], zacht(t / 1.4)) }
      : nr === 2 ? { oog: v3([14, 14, -9], [33, 11, -7.5], zacht(t / 2.2)), doel: v3(v3([27, 0, 0.5], [49, 0.6, -2], zacht(t / 2.2)), [48, 0.8, -13], zacht((t - 2) / 0.6)) }
      : nr === 3 ? { oog: v3([13, 13, -4], [31, 11.5, 0.5], zacht((t - 0.6) / 1.5)), doel: v3([33, 0, -1], [50, 0.8, 1.4], zacht((t - 0.6) / 1.5)) } : null;
    return nr === 2 ? { oog: v3([16, 6, -11], [36, 5, -11.5], zacht(t / 2.2)), doel: v3(v3([28, 1, 1], [49, 1.2, -1.5], zacht(t / 2.2)), [49, 1.2, -10.5], zacht((t - 2) / 0.6)) } : null;
  }
  function maak3d(el, sc, klaar, leeft){
    var D = window.CB3D && CB3D.deel, cv = document.createElement('canvas'), X = D && D.maakGl(cv, true); if (!X) return klaar(null);
    el.innerHTML = ''; cv.className = 'ch-cv'; el.appendChild(cv);
    var huis = document.createElement('div'); huis.className = 'ch-intro'; el.appendChild(huis);
    var bouw = sc.st.map(function(c){ var G = D.bouw({ niv: c.stadion || 1, k1: c.k1, k2: c.k2, naam: c.stadionNaam || c.naam, club: c.naam, logo: D.logo(c), stoelen: c.stoelen }); return { G: G, nr: 0 }; });
    var T = null, geladen = -1, kapot = false, I = null, traag = 0, tel = 0, was = 0, schaal3 = 1, begin = performance.now();
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); kapot = true; });
    var groot = sc.st[sc.st.length - 1] || {}, sets = [0, 1, 2, 3].map(function(i){ var p = sc.pl.filter(function(q){ return q.clip === i; })[0] || sc.pl[0]; return p ? setVan({ g: p.g, clip: i }) : null; });
    function weg(){ kapot = true; if (I) try { I.stop(true); } catch (e){} try { var x = X.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e){} }
    function mislukt(){ weg(); el.innerHTML = ''; klaar(null); }
    /* in stukjes bouwen, zodat de pagina blijft reageren */
    var stap = 0;
    (function verder(){
      if (!leeft()) return weg(); if (kapot || performance.now() - begin > 20000) return mislukt();
      var t0 = performance.now();
      try {
        while (performance.now() - t0 < 24){
          if (stap === 0){ T = D.toneel(X); stap = 1; break; }
          if (stap === 1){ var b = bouw.filter(function(q){ return q.nr < q.G.stappen.length; })[0]; if (!b){ stap = 2; continue; } b.G.stappen[b.nr++](); continue; }
          if (stap === 2){
            if (sc.pl.length || true){
              I = CBINTRO.speel(huis, { hand: true, stap: true, cam: camGoal, kerst: false, niv: Math.max(5, groot.stadion || 5), titel: 'Seizoen 2', stoelen: true, sets: sets[0] ? sets : null,
                thuis: groot, uit: sets[0] ? sets[0].ploeg[1] : groot, gezicht: function(n, k, i, s){ var q = s >= 0 && sets[s]; return q ? gezicht(n, 100, i === 7 ? { k1: '#F2D649', k2: '#14224C', patroon: 'effen' } : q.kit[k]) : ''; }, goalKop: function(s){ return sets[s] ? goalKop(sets[s].g) : ''; } });
              stap = 3;
            }
            break;
          }
          if (stap === 3){ if (I.bouw(16)){ stap = 4; laad(0); I.teken(9.3); } break; }
          if (stap === 4) return setTimeout(function(){ if (leeft()) klaar(api); else weg(); }, 60);
        }
      } catch (e){ if (window.console) console.warn('trailer 3d', e); return mislukt(); }
      setTimeout(verder, 0);
    })();
    function laad(i){ if (geladen === i || !bouw[i]) return; T.laad(kopie(bouw[i].G.uit)); geladen = i; }
    /* laad() gooit de platen na gebruik weg; voor nog een keer kijken blijven ze hier staan */
    function kopie(u){ var k = {}; Object.keys(u).forEach(function(n){ k[n] = u[n]; }); return k; }
    function maat(){ var b = el.clientWidth || 640, h = el.clientHeight || 360, r = Math.min(1.5, window.devicePixelRatio || 1) * schaal3; if (b * h * r * r > 2.6e6) r = Math.sqrt(2.6e6 / (b * h)); return [Math.round(b * r), Math.round(h * r)]; }
    function stadion(x, f){
      laad(x.i); var m = maat(), W = m[0], H = m[1]; if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
      var asp = W / H, hoog = asp < 0.9, q = (hoog ? STAAND : CAM)[x.i % 3](zacht(f) * 0.5 + f * 0.5), niv = x.c.stadion || 1, af = [0, 150, 164, 186, 204, 218, 226, 234][niv] * q.z * (hoog ? 0.92 / asp : Math.max(1, (niv < 3 ? 1.5 : 1.2) / asp)), fl = H / (2 * Math.tan(0.31));
      var oog = [Math.sin(q.a) * Math.cos(q.h) * af, 3 + Math.sin(q.h) * af, 7 + Math.cos(q.a) * Math.cos(q.h) * af], doel = [0, q.y, 7], c = kijk(oog, doel, fl, W / 2, H * (asp < 0.9 ? 0.52 : 0.47)), mt = beeldM(c, W, H, 4, 900);
      T.teken(mt, W, H, fl, { groei: 1, oog: oog, mast: 1, tijd: f * SHOT, hy: klem(0.5 + Math.tan(q.h) * fl / H, 0, 1) }); T.net(mt, 1);
    }
    var api = {
      weg: weg, terug: function(){ laad(0); },
      teken: function(x, t){
        if (kapot || X.gl.isContextLost()) return false; var nu3 = performance.now(), f = (t - x.van) / x.duur;
        if (was && nu3 - was < 500){ tel++; if (nu3 - was > 45) traag++; if (tel >= 24){ if (traag > 16 && schaal3 > 0.55){ schaal3 -= 0.2; if (I) I.fijn(schaal3); } tel = traag = 0; } } was = nu3;
        var bin = x.s !== 'stadion'; cv.style.visibility = bin ? 'hidden' : 'visible'; huis.style.visibility = bin ? 'visible' : 'hidden';
        if (!bin){ stadion(x, f); return true; }
        /* de klok van de intro: tot 8,7 de duik (daarna hangt hij laag achter de keeper), dan elk doelpunt drie seconden, en vanaf 21,2 de beker op de middenstip */
        I.teken(x.s === 'duik' ? 8.7 - DUIK + (t - x.van) : x.s === 'goal' ? 9.2 + x.p.clip * CLIP + Math.min(CLIP - 0.01, t - x.van) : x.s === 'beker' ? 21.2 + Math.min(1.45, (t - x.van) * 0.72) : 23.2 + (t - x.van) * 0.45); return true;
      }
    };
  }
  /* de camera van clubbaas-3d.js: oog, kijkpunt en brandpunt naar een matrix */
  function eenh(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function kruis(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function kijk(oog, doel, fl, px, py){ var f = eenh([doel[0] - oog[0], doel[1] - oog[1], doel[2] - oog[2]]), r = eenh(kruis(f, [0, 1, 0])); return { oog: oog, f: f, r: r, u: kruis(r, f), fl: fl, px: px, py: py }; }
  function beeldM(c, W, H, na, ve){
    var a = 2 * c.fl / W, b = 2 * c.fl / H, sx = 2 * c.px / W - 1, sy = 1 - 2 * c.py / H, o = c.oog, d = (ve + na) / (ve - na), e = -2 * ve * na / (ve - na), m = [], i;
    var rij = function(v){ return [v[0], v[1], v[2], -(v[0] * o[0] + v[1] * o[1] + v[2] * o[2])]; }, R = rij(c.r), U = rij(c.u), F = rij(c.f);
    for (i = 0; i < 4; i++) m.push(a * R[i] + sx * F[i], b * U[i] + sy * F[i], d * F[i] + (i === 3 ? e : 0), F[i]);
    return m;
  }

  /* de gouden schaal van de kampioen, met het logo van de club in het midden */
  function schaal(c, m){
    var r = ''; for (var i = 0; i < 24; i++){ var a = i / 24 * PI * 2; r += '<path d="M' + (100 + Math.cos(a) * 66).toFixed(1) + ' ' + (100 + Math.sin(a) * 66).toFixed(1) + 'L' + (100 + Math.cos(a) * 86).toFixed(1) + ' ' + (100 + Math.sin(a) * 86).toFixed(1) + '"/>'; }
    return '<span class="ch-schaal" style="--m:' + m + 'px"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#B9791F" stroke="#14224C" stroke-width="4"/><circle cx="100" cy="100" r="88" fill="#F0BF52"/><g stroke="#B9791F" stroke-width="3" stroke-linecap="round">' + r + '</g><circle cx="100" cy="100" r="62" fill="#FFE3A0" stroke="#B9791F" stroke-width="4"/><path d="M30 74A76 76 0 0 1 84 26" fill="none" stroke="#FFF6DC" stroke-width="7" stroke-linecap="round" opacity=".85"/></svg><i>' + (c ? logo(c, Math.round(m * 0.4)) : '') + '</i></span>';
  }
  function confetti(n){ var h = ''; for (var i = 0; i < n; i++) h += '<i style="left:' + (i * 53) % 100 + '%;background:' + ['#EA9836', '#F26749', '#FBF6F1', '#83A5F2', '#204ECF'][i % 5] + ';animation-duration:' + (2.6 + (i * 7 % 20) / 10) + 's;animation-delay:' + (i * 11 % 16) / 10 + 's"></i>'; return '<div class="ch-confetti" aria-hidden="true">' + h + '</div>'; }

  /* ---------- de indelingsshow ---------- */
  var KOMT = { op: 'gepromoveerd', door: 'schuift door', neer: 'een divisie lager', nieuw: 'nieuw in de competitie' };
  function vanWaar(c){ return c.r === 'nieuw' ? 'nieuw in de competitie' : 'komt uit de ' + C.divNaam(c.oud) + (c.plek ? ', werd daar ' + plaats(c.plek) : ''); }
  function indeling(p, j, o){
    var dn = C.divNaam(j.div), blijft = j.clubs.filter(function(c){ return c.r === 'blijft'; }).sort(function(a, b){ return a.plek - b.plek; }), komt = j.clubs.filter(function(c){ return c.r !== 'blijft'; }).sort(function(a, b){ return (a.jij || 0) - (b.jij || 0) || ({ neer: 0, door: 1, nieuw: 2, op: 3 })[a.r] - ({ neer: 0, door: 1, nieuw: 2, op: 3 })[b.r] || a.plek - b.plek; });
    var alle = blijft.concat(komt), ik = j.clubs.filter(function(c){ return c.jij; })[0], over = false, loopt = false, stil = rustig(), nog = 0;
    /* bij elke nieuwe club is er tijd om te raden: drie seconden, en minder als er veel nieuwe clubs zijn. Samen blijft het onder de minuut */
    var per = Math.min(5400, (54000 - 4400 - blijft.length * 330) / Math.max(1, komt.length)) / 5400;
    p.eigen.innerHTML = divKeus(j) + knop('cb-rand', 'over', 'Naar de uitslag', ' hidden');
    p.lijf.innerHTML = '<div class="ch-ind"><div class="ch-indmidden"><div class="ch-spot"><div class="ch-startkaart"><p class="ch-hand">de nieuwe indeling</p><h3>' + esc(dn) + '</h3><p>Seizoen ' + j.sz + ' met ' + alle.length + ' clubs. De show duurt minder dan een minuut.</p>' + knop('cb-koraal', 'speel', 'Start de show') + knop('cb-rand', 'over', 'Meteen de uitslag') + '</div></div><p class="ch-regel" role="status"></p></div>' +
      '<ul class="ch-plekken" aria-label="De clubs in de ' + esc(dn) + '">' + alle.map(function(c, i){ return '<li data-i="' + i + '"></li>'; }).join('') + '</ul></div>';
    var spot = p.lijf.querySelector('.ch-spot'), regel = p.lijf.querySelector('.ch-regel');
    function wacht(ms){ return new Promise(function(k){ if (over || !p.leeft()) return k(); var t = setTimeout(k, ms); wekker = function(){ clearTimeout(t); k(); }; }); }
    var wekker = null;
    function vul(i){ var c = alle[i], li = p.lijf.querySelector('.ch-plekken [data-i="' + i + '"]'); if (!li || li.classList.contains('vol')) return li; li.innerHTML = logo(c, 30) + '<b>' + esc(c.naam) + '</b>' + (c.r !== 'blijft' ? '<small class="' + c.r + '">' + KOMT[c.r] + '</small>' : ''); li.className = 'vol' + (c.jij ? ' jij' : ''); return li; }
    function slot(){
      if (!p.leeft()) return; loopt = false; over = true; alle.forEach(function(c, i){ vul(i); }); var b = p.eigen.querySelector('[data-chdoe="over"]'); if (b) b.hidden = true;
      var zin = !ik ? 'Dit is de ' + dn + ' van seizoen ' + j.sz + '. Alle clubs beginnen met nul punten.' : ik.r === 'op' ? 'Je bent gepromoveerd. Gefeliciteerd! In seizoen ' + j.sz + ' speel je in de ' + dn + '.' : ik.r === 'door' ? 'Je schuift door naar de ' + dn + ', omdat een divisie nu hoogstens ' + j.max + ' clubs heeft. Dat is geen straf: je club kreeg er ' + j.munten + ' munten voor.' : ik.r === 'neer' ? 'Je speelt in de ' + dn + '. Iedereen begint weer op nul, dus dit is een nieuwe kans.' : ik.r === 'nieuw' ? 'Welkom in de ' + dn + '! Iedereen begint op nul.' : 'Je blijft in de ' + dn + '. ' + (komt.length ? komt.length + (komt.length === 1 ? ' tegenstander is' : ' tegenstanders zijn') + ' nieuw.' : '');
      spot.innerHTML = '<div class="ch-startkaart ch-indslot">' + (ik ? '<div class="ch-ziklogo">' + logo(ik, 92) + '</div>' : '') + '<h3>' + esc(ik ? ik.naam : dn) + '</h3><p>' + esc(zin) + '</p>' + (C.WISSEL ? '<dl class="ch-wissel"><div><dt>Dit houd je</dt><dd>' + zinHoofd(C.WISSEL.houd) + '.</dd></div><div><dt>Dit begint opnieuw</dt><dd>' + zinHoofd(C.WISSEL.nieuw) + '. ' + C.WISSEL.huur + '</dd></div></dl>' : '') + '<div class="ch-eindknoppen">' + (o.bord ? '' : knop('cb-koraal', 'stand', 'Naar de stand')) + knop('cb-rand', 'speel', 'Show opnieuw') + '</div></div>' + (ik && !stil && (ik.r === 'op') ? confetti(50) : '');
      regel.textContent = 'De ' + dn + ' is compleet.';
    }
    async function speel(){
      if (loopt) return; loopt = true; over = false; nog++; var mijn = nog, weg = function(){ return over || !p.leeft() || mijn !== nog; };
      p.lijf.querySelectorAll('.ch-plekken li').forEach(function(li, i){ li.className = ''; li.innerHTML = ''; });
      if (stil) return slot();
      var b = p.eigen.querySelector('[data-chdoe="over"]'); if (b){ b.hidden = false; b.focus({ preventScroll: true }); }
      spot.innerHTML = '<div class="ch-indtitel"><span>Seizoen ' + j.sz + '</span><b>' + esc(dn) + '</b></div>'; regel.textContent = alle.length + ' clubs, iedereen begint op nul'; await wacht(2200); if (weg()) return;
      if (blijft.length){
        spot.innerHTML = '<div class="ch-indtitel klein"><b>' + (blijft.length === 1 ? '1 club blijft' : blijft.length + ' clubs blijven') + '</b></div>'; regel.textContent = 'Zij speelden vorig seizoen ook in deze divisie'; await wacht(900);
        for (var i = 0; i < blijft.length; i++){ if (weg()) return; vul(i); await wacht(blijft[i].jij ? 1100 : 330); }
      }
      if (weg()) return;
      if (komt.length){ spot.innerHTML = '<div class="ch-indtitel klein"><b>' + (komt.length === 1 ? '1 nieuwe club' : komt.length + ' nieuwe clubs') + '</b></div>'; regel.textContent = 'Wie komen erbij?'; await wacht(1300); }
      for (var n = 0; n < komt.length; n++){
        if (weg()) return; var c = komt[n], ix = blijft.length + n;
        spot.innerHTML = '<div class="ch-kaart' + (c.jij ? ' jij' : '') + '"><div class="ch-kaartlogo">' + logo(c, 128) + '</div><b>Wie is dit?</b><em>' + esc(vanWaar(c)) + '</em></div>'; var k = spot.firstChild; regel.textContent = 'Nieuwe club ' + (n + 1) + ' van ' + komt.length;
        await wacht(3000 * per); if (weg()) return;
        k.classList.add('open'); k.querySelector('b').textContent = c.naam; k.querySelector('em').textContent = c.r === 'nieuw' ? KOMT[c.r] : KOMT[c.r] + ', uit de ' + C.divNaam(c.oud); if (c.jij) regel.textContent = 'Dat is jouw club!';
        await wacht(2000 * per); if (weg()) return;
        vul(ix); await wacht(400 * per);
      }
      if (weg()) return; slot();
    }
    p.doe.speel = speel; p.doe.stand = function(){ verder(p, 'data-naar', 'stand'); };
    p.doe.over = function(){ over = true; if (wekker) wekker(); slot(); var f = spot.querySelector('button'); if (f) f.focus({ preventScroll: true }); };
    p.bijDicht(function(){ over = true; if (wekker) wekker(); });
    if (!o.bord) p.lijf.querySelector('[data-chdoe="speel"]').focus({ preventScroll: true });
  }

  /* ---------- de slotdag ---------- */
  function slotdag(p, j, o){
    var dn = C.divNaam(j.div), ik = j.clubs.map(function(c){ return !!c.jij; }).indexOf(true), stil = rustig(), n = j.clubs.length, st = [], uitslag = [], gedaan = 0, kl = null, SNEL = [['Rustig', 270], ['Gewoon', 180], ['Snel', 90]], tempo = 1, eindM = 90;
    /* de naam van je eigen wedstrijd: heb je die nog niet gekeken, dan eerst dat */
    var sp = !o.bord && K.spoiler && K.spoiler('competitie');
    var goals = []; j.weds.forEach(function(w, wi){ w.g.forEach(function(g){ goals.push({ m: g[0], k: g[1], naam: g[2], w: wi }); eindM = Math.max(eindM, g[0]); }); }); goals.sort(function(a, b){ return a.m - b.m || a.w - b.w; });
    var speelt = {}; j.weds.forEach(function(w, i){ speelt[w.a] = [i, 0]; speelt[w.b] = [i, 1]; });
    p.eigen.innerHTML = divKeus(j) + knop('cb-rand', 'pauze', 'Pauze', ' hidden') + knop('cb-rand', 'tempo', 'Tempo: gewoon', ' hidden') + knop('cb-rand', 'over', 'Eindstand', ' hidden');
    p.lijf.innerHTML = '<div class="ch-start"><div class="ch-startkaart"><p class="ch-hand">slotdag</p><h3>' + esc(dn) + '</h3>' + (sp ? '<p>Je hebt je laatste wedstrijd nog niet gekeken. Kijk die eerst, anders zie je hier de uitslag al.</p>' + knop('cb-koraal', 'eerst', 'Eerst mijn wedstrijd') + knop('cb-rand', 'speel', 'Toch kijken') :
      '<p>' + j.weds.length + (j.weds.length === 1 ? ' wedstrijd' : ' wedstrijden') + ' tegelijk. De stand loopt mee met elke goal. Daarna is de huldiging.</p><p class="ch-let">Let op: je ziet hier alle uitslagen van speelronde ' + j.ronde + '. Wil je zelf eerst je wedstrijd kijken, wacht dan even.</p>' + knop('cb-koraal', 'speel', 'Start de slotdag') + knop('cb-rand', 'huldig', 'Meteen de huldiging')) + '</div></div>';
    /* de stand op een moment: s is de score van elke wedstrijd */
    function rijen(s, gespeeld){
      var l = j.clubs.map(function(c, i){ return { i: i, c: c, p: c.p, dv: c.dv, dt: c.dt }; });
      if (gespeeld) j.weds.forEach(function(w, wi){ [[w.a, 0], [w.b, 1]].forEach(function(q){ var r = l[q[0]], v = s[wi][q[1]], t = s[wi][1 - q[1]]; r.p += v > t ? 3 : v === t ? 1 : 0; r.dv += v; r.dt += t; }); });
      return l.sort(function(a, b){ return b.p - a.p || (b.dv - b.dt) - (a.dv - a.dt) || b.dv - a.dv || a.i - b.i; });
    }
    function zone(q){ var echt = q.filter(function(r){ return !r.c.bot; }), uit = {}; echt.forEach(function(r, e){ uit[r.i] = e === 0 && r === q[0] ? 'eerste' : e < j.promotie ? 'op' : e >= echt.length - j.omlaag ? 'neer' : ''; }); return uit; }
    function bouw(){
      p.lijf.innerHTML = '<div class="ch-slotdag" style="--n:' + n + '"><div class="ch-sdkop"><b class="ch-minuut" aria-hidden="true">0\'</b><p class="ch-goalbalk" role="status">De laatste speelronde begint.</p></div>' +
        '<div class="ch-sdstand" role="table" aria-label="Live stand van de ' + esc(dn) + '"><div class="ch-sdhoofd" aria-hidden="true"><span></span><span>Club</span><span>Nu</span><span>Saldo</span><span>Punten</span></div><div class="ch-sdrijen">' + j.clubs.map(function(c, i){ return '<div class="ch-sdrij' + (i === ik ? ' jij' : '') + '" role="row" data-r="' + i + '"><span role="cell" class="pl"></span><span role="cell" class="cl">' + logo(c, 22) + '<b>' + esc(c.naam) + '</b></span><span role="cell" class="nu"></span><span role="cell" class="sa"></span><span role="cell" class="pt"></span></div>'; }).join('') + '</div></div>' +
        '<div class="ch-sdweds" aria-label="De wedstrijden">' + j.weds.map(function(w, i){ var a = j.clubs[w.a], b = j.clubs[w.b]; return '<div class="ch-sdwed' + (w.a === ik || w.b === ik ? ' jij' : '') + '" data-w="' + i + '"><span>' + esc(a.naam) + '</span>' + logo(a, 24) + '<b>0 - 0</b>' + logo(b, 24) + '<span>' + esc(b.naam) + '</span><small></small></div>'; }).join('') + '</div>' +
        '<ul class="ch-sdleg"><li><i class="eerste"></i>koploper</li>' + (j.promotie ? '<li><i class="op"></i>promoveert</li>' : '') + (j.omlaag ? '<li><i class="neer"></i>gaat een divisie lager spelen</li>' : '') + '</ul></div>';
    }
    function teken(gespeeld){
      var l = rijen(st, gespeeld), z = zone(l);
      l.forEach(function(r, pl){
        var el = p.lijf.querySelector('[data-r="' + r.i + '"]'); if (!el) return; var was = el.getAttribute('data-pl'), w = speelt[r.i];
        el.style.setProperty('--pl', pl); el.setAttribute('data-pl', pl); el.setAttribute('data-z', z[r.i] || ''); el.querySelector('.pl').textContent = pl + 1; el.querySelector('.pt').textContent = r.p; var d = r.dv - r.dt; el.querySelector('.sa').textContent = (d > 0 ? '+' : d < 0 ? '\u2212' : '') + Math.abs(d);
        el.querySelector('.nu').textContent = w ? st[w[0]][w[1]] + '-' + st[w[0]][1 - w[1]] : 'vrij'; if (was != null && +was > pl){ el.classList.remove('stijgt'); void el.offsetWidth; el.classList.add('stijgt'); }
      });
      return l;
    }
    function goal(g, stil2){
      st[g.w][g.k]++; var w = j.weds[g.w], c = j.clubs[g.k ? w.b : w.a], el = p.lijf.querySelector('[data-w="' + g.w + '"]');
      if (el){ el.querySelector('b').textContent = st[g.w][0] + ' - ' + st[g.w][1]; el.querySelector('small').textContent = g.m + "' " + g.naam; if (!stil2){ el.classList.remove('raak'); void el.offsetWidth; el.classList.add('raak'); } }
      if (!stil2) p.lijf.querySelector('.ch-goalbalk').innerHTML = '<b>Goal!</b> ' + esc(g.naam) + ' voor ' + esc(c.naam) + ', ' + st[g.w][0] + '-' + st[g.w][1] + ' in minuut ' + g.m;
    }
    function tik(t){
      if (!p.leeft()) return kl.stop(); var m = Math.min(eindM, t * 90 / SNEL[tempo][1]), kop = 0, nieuw = false, was = koploper();
      while (gedaan < goals.length && goals[gedaan].m <= m){ goal(goals[gedaan++]); nieuw = true; }
      p.lijf.querySelector('.ch-minuut').textContent = Math.floor(m) + "'";
      if (nieuw){ teken(true); kop = koploper(); if (kop !== was && kop != null) p.lijf.querySelector('.ch-goalbalk').innerHTML += '. <b>' + esc(j.clubs[kop].naam) + ' staat nu bovenaan!</b>'; }
      if (m >= eindM){ kl.stop(); fluit(); }
    }
    function koploper(){ var l = rijen(st, true); return l[0] && l[0].i; }
    /* staat er een computerclub bovenaan, dan is er geen kampioen: we huldigen de beste club van de divisie */
    var titel = j.kamp && j.kamp.bot ? 'beste club van de ' + dn : 'kampioen van de ' + dn;
    function knoppen(aan){ ['pauze', 'tempo', 'over'].forEach(function(w){ var b = p.eigen.querySelector('[data-chdoe="' + w + '"]'); if (b) b.hidden = !aan; }); }
    var na = 0;
    function fluit(){ knoppen(false); teken(true); p.lijf.querySelector('.ch-minuut').textContent = 'einde'; p.lijf.querySelector('.ch-goalbalk').innerHTML = '<b>' + esc(j.clubs[j.kamp.i].naam) + '</b> is ' + (j.kamp.bot ? 'de ' : '') + esc(titel) + '! ' + knop('cb-koraal', 'huldig', 'Naar de huldiging'); if (!stil) na = setTimeout(function(){ if (p.leeft() && p.lijf.querySelector('.ch-slotdag')) huldig(); }, 9000); }
    function begin(){ clearTimeout(na); st = j.weds.map(function(){ return [0, 0]; }); gedaan = 0; bouw(); teken(true); if (stil){ while (gedaan < goals.length) goal(goals[gedaan++], true); return fluit(); } kl = klok(tik); knoppen(true); kl.start(); var b = p.eigen.querySelector('[data-chdoe="pauze"]'); b.textContent = 'Pauze'; b.focus({ preventScroll: true }); }
    function huldig(){
      clearTimeout(na); if (kl) kl.stop(); knoppen(false); st = j.weds.map(function(w){ return w.s.slice(); });
      var k = j.kamp, c = j.clubs[k.i], l = rijen(st, true).filter(function(r){ return !r.c.bot; }), op = l.slice(0, j.promotie), kit = kitVan(c, 't'), held = k.top && k.elf.indexOf(k.top.naam) >= 0 ? k.top.naam : k.elf[k.elf.length - 1], rest = k.elf.filter(function(x){ return x !== held; }).slice(0, 10), gz = function(x, m, kl2){ return '<span class="ch-gz ' + (kl2 || '') + '" style="--k:' + esc(c.k1) + '">' + gezicht(x, m, kit) + '</span>'; };
      p.lijf.innerHTML = '<div class="ch-huldig"><i class="ch-stralen" aria-hidden="true"></i>' + (stil ? '' : confetti(70)) + '<p class="ch-hand">' + esc(titel) + '</p><h3 tabindex="-1">' + esc(c.naam) + '</h3><div class="ch-hsschaal">' + schaal(c, 190) + '</div>' +
        '<div class="ch-ploeg" aria-hidden="true">' + rest.slice(0, 5).map(function(x){ return gz(x, 58); }).join('') + (held ? gz(held, 92, 'held') : '') + rest.slice(5).map(function(x){ return gz(x, 58); }).join('') + '</div>' +
        '<p class="ch-hsfeit">' + k.p + ' punten in seizoen ' + j.sz + (k.top ? '. Topscorer: ' + esc(k.top.naam) + ' met ' + k.top.g + (k.top.g === 1 ? ' goal' : ' goals') : '') + '.' + (k.bot ? ' ' + esc(k.bot) + ' eindigde hoger, maar dat is een computerclub.' : '') + '</p>' + (j.promotie && op.length > 1 ? '<p class="ch-hsop">' + op.map(function(r){ return logo(r.c, 28) + '<b>' + esc(r.c.naam) + '</b>'; }).join('<span>en</span>') + '<span>gaan naar de ' + esc(C.divNaam(j.div - 1)) + '</span></p>' : '') +
        '<div class="ch-eindknoppen">' + knop('cb-koraal', 'eindstand', 'Bekijk de eindstand') + knop('cb-rand', 'speel', 'Slotdag opnieuw') + '</div></div>';
      p.lijf.querySelector('h3').focus({ preventScroll: true });
      /* (2.3) een echte kampioen: eerst de huldiging in zijn stadion. Sluit je die, dan staat dit er nog */
      if (!k.bot && k.stadion && k.elf.length && C.updateAan('2.3', K.nu())) K.later(function(L){ if (!p.leeft()) return; var h = !o.bord && c.jij && ((K.club && K.club.hulde) || []).filter(function(x){ return x.soort === 'schaal' && x.seizoen === j.sz; })[0]; L.huldeOpen({ viert: h && h.id, club: Object.assign({}, c, { stadion: k.stadion, stoelen: k.stoelen, stadionNaam: k.stadionNaam }), prijs: { soort: 'schaal', metaal: 'goud', titel: 'Kampioen, ' + dn }, namen: k.elf, kapitein: held }); });
    }
    p.doe.speel = begin; p.doe.huldig = huldig; p.doe.eerst = function(){ verder(p, 'data-kijk', sp.dag + '|' + sp.div + '|' + sp.m); };
    p.doe.over = function(){ kl.stop(); while (gedaan < goals.length) goal(goals[gedaan++], true); fluit(); };
    p.doe.eindstand = function(){ st = j.weds.map(function(){ return [0, 0]; }); gedaan = 0; bouw(); while (gedaan < goals.length) goal(goals[gedaan++], true); teken(true); p.lijf.querySelector('.ch-minuut').textContent = 'einde'; p.lijf.querySelector('.ch-goalbalk').innerHTML = 'De eindstand van seizoen ' + j.sz + '. ' + knop('cb-rand', 'huldig', 'Naar de huldiging'); };
    p.doe.pauze = function(b){ if (kl.loopt()){ kl.stop(); b.textContent = 'Verder'; } else { kl.start(); b.textContent = 'Pauze'; } };
    p.doe.tempo = function(b){ var m = kl.t() / SNEL[tempo][1]; tempo = (tempo + 1) % 3; kl.zet(m * SNEL[tempo][1]); b.textContent = 'Tempo: ' + SNEL[tempo][0].toLowerCase(); };
    p.bijDicht(function(){ clearTimeout(na); if (kl) kl.stop(); });
    var f = p.lijf.querySelector('.cb-koraal'); if (f && !o.bord) f.focus({ preventScroll: true });
  }

  /* ---------- openen ---------- */
  var SHOW = { trailer: ['ch-trailer', 'Trailer', trailer], indeling: ['ch-indeling', 'De nieuwe indeling', indeling], slotdag: ['ch-slot', 'Slotdag', slotdag] };
  function open(wat, o){
    o = o || {}; var s = SHOW[wat]; if (!s || nu || document.querySelector('dialog.ch')) return;
    var p = podium(s[0], s[1], o); nu = p;
    p.d.addEventListener('change', function(e){ if (e.target.matches('[data-chdiv]')){ var v = +e.target.value, q = { div: v, van: o.van, bord: o.bord }; p.d.close(); setTimeout(function(){ open(wat, q); }, 0); } });
    K.api('/hype?wat=' + wat + '&div=' + (+o.div || 0)).then(function(j){
      if (!p.leeft()) return; if (!j || j.fout || !j.clubs || !j.clubs.length) return mis(p, zinHoofd((j && j.fout) || 'Dit laden lukte niet. Probeer het straks nog eens') + '.');
      var toon = function(){ if (p.leeft()) s[2](p, j, o); };
      if (wat !== 'trailer' || rustig()) return toon();
      K.met3d(function(){ K.metIntro(toon); }, toon);
    });
  }
  function zinHoofd(t){ return t.charAt(0).toUpperCase() + t.slice(1); }
  window.CBHYPE = { open: open, scenes: scenes, kiesGoals: kiesGoals, schaal: schaal };
})();
