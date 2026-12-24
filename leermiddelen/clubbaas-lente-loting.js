/* CLUBBAAS: de loting van de Lentebeker als show, op het digibord en op de pagina van de leerling. Laadt pas als iemand hem opent (CBLENTE.met).
   Begonnen als startLoting uit clubbaas-later.js; de Kerstbeker houdt zijn eigen loting daar en merkt hier niets van.
     CBLENTELOTING.start(k, o)      k: CBLENTE.loting(liga.lente). o: { vanAftel, klaar, bewaar }. bewaar: onthoud in k.bal (sessionStorage) hoeveel
                                    ballen er getrokken zijn, en ga na herladen daar verder
     CBLENTELOTING.kleedAf(el)      geeft het aftelscherm van clubbaas.js (#cbLotAf, en #cbBordAf voor een wedstrijd) de lentesfeer. Daarna heeft het .cb-lotaf-mid img
     CBLENTELOTING.over(el, k, klaar)  van het aftelscherm naar de loting: de zon zakt weg, twee lampen vinden de beker, en hij zweeft naar de titel
   Stil, tot de docent zelf muziek geeft: zet het bestand dan in MUZIEK, dan komt er vanzelf een knop Geluid. */
window.CBLENTELOTING = (function(){
  'use strict';
  var K = window.CBKERN, D = window.CBLENTEDECOR, MUZIEK = '', klank = null;
  function foto(m){ return '<img class="cb-bekergroot" alt="" src="' + CBLENTE.foto('goud') + '" height="' + m + '">'; }
  function aan(){ return !!(MUZIEK && window.GELUID && GELUID.aan()); }
  function speelMuziek(){ if (!aan()) return; try { klank = new Audio(MUZIEK); var p = klank.play(); if (p && p.catch) p.catch(function(){}); } catch (e){ klank = null; } }
  /* met Pauze staat de tijd stil: dan blijft de loting hier wachten */
  function wacht(ms){ return new Promise(function(k){ var t0 = performance.now(), al = 0; (function f(){ if (!K.lot || K.lot.over) return k(); var t = performance.now(); if (!K.lot.stil) al += (t - t0) * K.lot.snel; t0 = t; if (al >= ms && !K.lot.stil) return k(); requestAnimationFrame(f); })(); }); }
  function lotKop(c, maat){ return c && c.logo ? K.C.clubLogo(c, maat) : '<i class="cb-pr-stip"></i>'; }
  function start(k, opt){
    if (K.lot) return;
    opt = opt || {}; var veel = k.groepen.length > 9, rustig = D.rustig(), oudF = document.activeElement;
    var potten = {}, groepen = k.groepen.map(function(g){ return g.naam; });
    k.loting.forEach(function(x){ (potten[x.pot] = potten[x.pot] || []).push(x); });
    var aantalPotten = Object.keys(potten).length, perGroep = {};
    k.groepen.forEach(function(g){ perGroep[g.naam] = g.tabel.length; });
    var el = document.createElement('div');
    el.className = 'cb-lot lente' + (veel ? ' veel' : '') + (opt.vanAftel ? ' vanaf' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Loting van de Lentebeker');
    el.innerHTML = '<div class="cb-lot-kop"><div><p class="cb-lot-sub">de loting van de</p><h2>' + CBLENTE.icoon(34) + ' Lentebeker</h2></div>' +
      '<div class="cb-lot-knoppen">' + (MUZIEK && window.GELUID ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotGeluid" aria-pressed="' + aan() + '">Geluid</button>' : '') + '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotPauze" aria-pressed="false">Pauze</button><button type="button" class="cb-knop cb-rand cb-smal" id="cbLotSnel" aria-pressed="false" title="De hele loting twee keer zo snel">2\u00D7 zo snel</button><button type="button" class="cb-knop cb-rand cb-smal" id="cbLotKlaar">Naar de uitslag</button><button type="button" class="cb-knop cb-oker cb-smal" id="cbLotSluit">Sluiten</button></div></div>' +
      '<div class="cb-lot-podium">' +
        '<div class="cb-lot-potten">' + Object.keys(potten).map(function(p){ return '<div class="cb-lot-pot" data-pot="' + p + '"><span>Pot ' + p + '</span><div class="cb-lot-bol">' + potten[p].map(function(){ return '<i class="cb-lot-balletje"></i>'; }).join('') + '</div></div>'; }).join('') + '</div>' +
        '<div class="cb-lot-midden"><div class="cb-lot-spot" id="cbLotSpot"><p class="cb-lot-uitleg">Alle clubs zijn naar sterkte verdeeld over ' + aantalPotten + ' potten. Uit elke pot komt één club in elke poule.</p></div></div>' +
        '<div class="cb-lot-groepen">' + groepen.map(function(g){ var n = perGroep[g]; return '<div class="cb-lot-groep" data-groep="' + K.esc(g) + '"><h3><span>Poule </span>' + K.esc(g) + '</h3>' + Array.apply(null, Array(n)).map(function(x, i){ return '<div class="cb-lot-plek" data-g="' + g + '" data-i="' + i + '"><span>' + (i + 1) + '</span></div>'; }).join('') + '</div>'; }).join('') + '</div>' +
      '</div><p class="cb-lot-regel" id="cbLotRegel" aria-live="polite"></p><div class="cb-lot-voortgang" aria-hidden="true"><i id="cbLotVoort"></i></div>';
    /* de avondzon, de bloesemtakken en blaadjes die rustig vallen */
    var decor = document.createElement('div'); decor.className = 'l-decor'; decor.setAttribute('aria-hidden', 'true'); decor.innerHTML = D.achter() + '<i class="l-dim"></i>' + D.tak('l') + D.tak('r'); el.insertBefore(decor, el.firstChild);
    document.body.appendChild(el); var blaad = D.blaad(decor, { aantal: 30 });
    document.documentElement.classList.add('cb-lot-open');
    K.lot = { el: el, snel: opt.snel || 1, over: false, gevuld: {}, sluit: function(){ sluit(); } }; if (!opt.vanAftel) speelMuziek();
    var sluit = function(){ if (!K.lot) return; K.lot.over = true; if (K.lot.blad) K.lot.blad.stop(); blaad.stop(); if (klank){ klank.pause(); klank = null; } el.remove(); document.documentElement.classList.remove('cb-lot-open'); K.lot = null; try { localStorage.setItem('cb-loting-' + k.v, '1'); } catch (e){} document.dispatchEvent(new Event('cb-lotdicht')); if (oudF && oudF.isConnected && oudF.focus) oudF.focus({ preventScroll: true }); if (opt.klaar) opt.klaar(); };
    el.querySelector('#cbLotSluit').onclick = sluit;
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape') sluit(); });
    el.querySelector('#cbLotSnel').onclick = function(){ if (K.lot.blad) return K.lot.blad.pauze(this); K.lot.snel = K.lot.snel === 1 ? 2 : 1; this.setAttribute('aria-pressed', K.lot.snel > 1); };
    var kP = el.querySelector('#cbLotPauze');
    kP.onclick = function(){ var s = K.lot.stil = !K.lot.stil; this.textContent = s ? 'Verder' : 'Pauze'; this.setAttribute('aria-pressed', s); el.classList.toggle('stil', s); if (klank) try { if (s) klank.pause(); else klank.play(); } catch (e){} };
    /* geen ballen meer: dan valt er niets te pauzeren (de bladen met poules hebben hun eigen knop) */
    function gedaan(){ kP.hidden = true; K.lot.stil = false; el.classList.remove('stil'); }
    function bewaar(n){ if (opt.bewaar && k.bal) try { if (n && n < k.loting.length) sessionStorage.setItem(k.bal, n); else sessionStorage.removeItem(k.bal); } catch (e){} }
    var gk = el.querySelector('#cbLotGeluid'); if (gk) gk.onclick = function(){ GELUID.zetAan(!GELUID.aan()); this.setAttribute('aria-pressed', aan()); if (klank) klank.muted = !aan(); else speelMuziek(); };
    /* het balletje groeit mee met het scherm, zodat je de naam achter in de klas kunt lezen */
    var kaartMaat = function(){ var m = el.querySelector('.cb-lot-midden').getBoundingClientRect(), kb = Math.round(Math.max(200, Math.min(innerHeight * (innerWidth > 900 ? .46 : .4), m.width - 8, 640))); el.style.setProperty('--kb', kb + 'px'); return kb; };
    /* een blad over het hele podium: wie er in een pot zit, en aan het eind de poules met de volledige namen */
    var blad = function(h, klas){ var b = el.querySelector('.l-blad'); if (b) b.remove(); el.classList.toggle('metblad', !!h); if (!h) return; b = document.createElement('div'); b.className = 'l-blad ' + (klas || ''); b.innerHTML = h; el.querySelector('.cb-lot-podium').appendChild(b); };
    var poule = function(g){ return '<section' + (g.tabel.some(function(r){ return r.club.jij; }) ? ' class="jij"' : '') + '><h3>Poule ' + K.esc(g.naam) + '</h3>' + g.tabel.map(function(r){ return '<p' + (r.club.jij ? ' class="jij"' : '') + '>' + lotKop(r.club, 40) + '<b>' + K.esc(r.club.naam) + '</b></p>'; }).join('') + '</section>'; };
    /* het slot blijft staan tot de docent sluit: steeds acht poules, en na acht seconden de volgende acht. Op een smal scherm staan ze onder elkaar, je eigen poule bovenaan */
    var bladeren = function(){
      if (!K.lot || K.lot.blad) return; var smal = innerWidth <= 900, per = smal ? 999 : 8, n = Math.ceil(k.groepen.length / per), nu = -1, klok = 0, stil = false, kS = el.querySelector('#cbLotSnel'), kK = el.querySelector('#cbLotKlaar');
      function toon(){ nu = (nu + 1) % n; var G = smal ? k.groepen.slice().sort(function(a, b){ var j = function(g){ return g.tabel.some(function(r){ return r.club.jij; }) ? 0 : 1; }; return j(a) - j(b); }) : k.groepen.slice(nu * per, nu * per + per); blad(G.map(poule).join(''), 'poules'); K.$('cbLotRegel').innerHTML = n > 1 ? 'Poule <b>' + K.esc(G[0].naam) + '</b> tot en met <b>' + K.esc(G[G.length - 1].naam) + '</b>, blad ' + (nu + 1) + ' van ' + n : 'Dit zijn alle ' + k.groepen.length + ' poules'; plan(); }
      function plan(){ clearTimeout(klok); if (n > 1 && !stil) klok = setTimeout(function(){ if (K.lot && K.lot.el === el) toon(); }, 8000); }
      K.lot.blad = { pauze: function(b){ stil = !stil; b.textContent = stil ? 'Speel af' : 'Pauze'; b.setAttribute('aria-pressed', stil); plan(); }, stop: function(){ clearTimeout(klok); } };
      kS.hidden = kK.hidden = n < 2; kS.textContent = 'Pauze'; kS.title = ''; kS.setAttribute('aria-pressed', 'false'); kK.disabled = false; kK.textContent = 'Volgende poules'; kK.onclick = toon; toon();
    };
    var vulPlek = function(x){
      var i = K.lot.gevuld[x.groep] = (K.lot.gevuld[x.groep] || 0), plek = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"][data-i="' + i + '"]');
      K.lot.gevuld[x.groep]++; K.lot.gedaan = (K.lot.gedaan || 0) + 1; var vg = K.$('cbLotVoort'); if (vg) vg.style.width = (K.lot.gedaan / k.loting.length * 100) + '%';
      if (plek){ plek.innerHTML = '<span>' + (i + 1) + '</span>' + lotKop(x.club, 22) + '<b>' + K.esc(x.club.naam) + '</b>'; plek.classList.add('vol'); plek.title = x.club.naam; if (x.club.jij) plek.classList.add('jij'); }
      el.style.setProperty('--zon', (K.lot.gedaan / k.loting.length).toFixed(3)); bewaar(K.lot.gedaan);
      return plek;
    };
    el.querySelector('#cbLotKlaar').onclick = function(){
      if (!K.lot) return;
      var rest = k.loting.slice(K.lot.gedaan || 0); gedaan(); K.lot.over = true;
      el.querySelectorAll('.cb-lot-balletje').forEach(function(b){ b.remove(); });
      rest.forEach(vulPlek);
      K.$('cbLotSpot').innerHTML = '<p class="cb-lot-uitleg">De poules zijn compleet. Succes!</p>';
      this.disabled = true;
      K.$('cbLotRegel').textContent = ''; el.classList.remove('span', 'rad'); el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.remove('kans', 'doel'); }); el.querySelectorAll('.cb-lot-titel').forEach(function(t){ t.remove(); }); el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.remove('aan'); }); el.querySelectorAll('.cb-lot-kaart').forEach(function(c){ c.remove(); }); blad(''); if (veel) bladeren();
    };
    el.querySelector('#cbLotSluit').focus();
    /* vonken rond het balletje als het opengaat */
    var vonken = function(op, n){ if (rustig) return; var kl = ['#FCDED6', '#F26749', '#FBF6F1', '#EA9836', '#F6B8A8']; for (var i = 0; i < n; i++){ var v = document.createElement('i'); v.className = 'cb-lot-vonk'; v.style.cssText = '--a:' + Math.round(360 * i / n + (i % 3) * 9) + 'deg;--d:' + Math.round(op.offsetWidth * .56 + (i * 37) % 80) + 'px;background:' + kl[i % kl.length]; op.appendChild(v); } };
    /* halverwege herladen: de ballen die al getrokken waren, liggen meteen in hun poule */
    var al = 0; if (opt.bewaar && k.bal) try { al = Math.min(+sessionStorage.getItem(k.bal) || 0, k.loting.length - 1); } catch (e){}
    k.loting.slice(0, al).forEach(function(x){ var b = el.querySelector('.cb-lot-pot[data-pot="' + x.pot + '"] .cb-lot-balletje'); if (b) b.remove(); vulPlek(x); });
    (async function(){
      if (al){ K.$('cbLotSpot').innerHTML = '<p class="cb-lot-uitleg">We gaan verder bij bal ' + (al + 1) + ' van ' + k.loting.length + '.</p>'; await wacht(2500); }
      else {
      /* de openingstitel: eerst de beker groot in beeld, dan pas het podium */
      var titel = document.createElement('div'); titel.className = 'cb-lot-titel';
      titel.innerHTML = foto(200) + '<p>de loting van de</p><h2>Lentebeker</h2><span>' + k.loting.length + ' clubs · ' + groepen.length + ' poules · ' + aantalPotten + ' potten</span>';
      el.appendChild(titel); await wacht(rustig ? 1200 : opt.vanAftel ? 4500 : 2800); titel.classList.add('weg'); await wacht(450); titel.remove();
      if (!K.lot || K.lot.over) return;
      await wacht(1600);
      }
      if (!K.lot || K.lot.over) return;
      K.$('cbLotSpot').innerHTML = '';
      for (var s = al; s < k.loting.length; s++){
        if (!K.lot || K.lot.over) return;
        K.lot.stap = s;
        /* bij meer dan negen poules: pot 1 (hoogstens 24 ballen), jouw club en de laatste vijf ballen krijgen de hele voorstelling.
           De andere ballen gaan vlot: geen raadspel en geen rad, wel de naam en de poule lang genoeg in beeld */
        var vlot = veel && !(k.loting[s].pot === 1 && s < 24 || k.loting[s].club.jij || s >= k.loting.length - 5);
        var x = k.loting[s], pot = el.querySelector('.cb-lot-pot[data-pot="' + x.pot + '"]');
        el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.toggle('aan', p === pot); });
        if (s === 0 || k.loting[s - 1].pot !== x.pot){
          /* een nieuwe pot: eerst wie erin zitten */
          var inPot = k.loting.filter(function(y){ return y.pot === x.pot; });
          var potkop = '<div class="cb-lot-potintro"><b>Pot ' + x.pot + '</b><span>' + (x.pot === 1 ? 'de sterkste clubs' : x.pot === aantalPotten ? 'de laatste pot' : 'één club voor elke poule') + '</span><ul>' + inPot.map(function(y){ return '<li' + (y.club.jij ? ' class="jij"' : '') + '>' + lotKop(y.club, veel ? 34 : 24) + '<span>' + K.esc(y.club.naam) + '</span></li>'; }).join('') + '</ul></div>';
          if (veel) blad(potkop, 'pot' + (inPot.length > 24 ? ' vol' : '')); else K.$('cbLotSpot').innerHTML = potkop;
          K.$('cbLotRegel').textContent = 'Pot ' + x.pot + ': ' + inPot.length + ' clubs' + (inPot.length === groepen.length ? ', één voor elke poule' : '') + (veel && x.pot === 2 ? '. Vanaf nu gaat het vlot!' : '');
         
          await wacht(veel ? 4500 : 3000);
          if (!K.lot || K.lot.over) return;
          blad('');
          K.$('cbLotSpot').innerHTML = '';
        }
        K.$('cbLotRegel').textContent = 'Bal ' + (s + 1) + ' van ' + k.loting.length + ' · uit pot ' + x.pot + '...';
       
        /* een balletje komt uit de pot en draait in de spot open */
        var bal = pot.querySelector('.cb-lot-balletje'), spot = K.$('cbLotSpot');
        kaartMaat(); var van = bal ? bal.getBoundingClientRect() : pot.getBoundingClientRect(), doel = spot.getBoundingClientRect();
        if (bal) bal.remove();
        var kaart = document.createElement('div');
        kaart.className = 'cb-lot-kaart' + (x.club.jij ? ' jij' : '') + (vlot ? ' vlot' : '');
        /* een lang woord in de naam: de letters iets kleiner, zodat het in het balletje past */
        kaart.style.setProperty('--ns', Math.min(1, 12.5 / x.club.naam.split(' ').reduce(function(a, w){ return Math.max(a, w.length); }, 1)).toFixed(3));
        kaart.innerHTML = '<div class="cb-lot-voor"><i></i></div><div class="cb-lot-achter">' + lotKop(x.club, 72) + '<b>' + (vlot ? K.esc(x.club.naam) : 'Wie is dit?') + '</b>' + (x.club.div ? '<em>' + K.esc(K.C.divNaam(x.club.div)) + '</em>' + (x.club.plek ? '<em class="st">nummer ' + x.club.plek + ' · ' + x.club.p + ' punten</em>' : '') : '') + '<small>Pot ' + x.pot + '</small></div><span class="cb-lot-knal"></span>';
        el.appendChild(kaart);
        var kb = kaartMaat(), cx = doel.left + doel.width / 2 - kb / 2, cy = doel.top + doel.height / 2 - kb / 2;
        var vx = van.left + van.width / 2 - kb / 2, vy = van.top + van.height / 2 - kb / 2, mx = (vx + cx) / 2, my = Math.min(vy, cy) - 120;
        /* vlot: het balletje gaat onderweg al open */
        if (vlot){ if (rustig) kaart.classList.add('open', 'naam'); else setTimeout(function(){ kaart.classList.add('open', 'naam'); }, 200 / K.lot.snel); }
        if (!rustig) await kaart.animate([
          { transform: 'translate(' + vx + 'px,' + vy + 'px) scale(' + (26 / kb).toFixed(3) + ') rotate(0deg)' },
          { transform: 'translate(' + mx + 'px,' + my + 'px) scale(.5) rotate(200deg)', offset: .45 },
          { transform: 'translate(' + cx + 'px,' + (cy + 10) + 'px) scale(1.06,.94) rotate(360deg)', offset: .85 },
          { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(1) rotate(360deg)' }], { duration: (vlot ? 480 : 900) / K.lot.snel, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }).finished.catch(function(){});
        else kaart.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        var doelG = el.querySelector('.cb-lot-groep[data-groep="' + x.groep + '"]');
        if (vlot){
          K.$('cbLotRegel').innerHTML = '<b>' + K.esc(x.club.naam) + '</b> gaat naar...';
          await wacht(1050); if (!K.lot || K.lot.over){ kaart.remove(); return; }
        } else {
        /* spanning: de rest van het podium wordt donker en het balletje trilt, dan pas gaat het open */
        el.classList.add('span');
        kaart.classList.add('raad');
        if (!rustig){
          kaart.classList.add('wiebel');
          var trom = x.club.jij || x.pot === 1 ? 1500 : 900 + (s * 137) % 500, tikken = Math.floor(trom / 150);
          for (var ti = 0; ti < tikken; ti++){ if (!K.lot || K.lot.over) break; if (ti % 2 === 0) await wacht(150); }
          kaart.classList.remove('wiebel');
        }
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        /* de onthulling in drie stappen, zodat de klas kan raden: eerst de schim van het logo en de divisie, dan de kleuren, dan de naam */
        kaart.classList.add('open');
        K.$('cbLotRegel').innerHTML = x.club.div ? (x.club.plek ? 'De <b>nummer ' + x.club.plek + '</b> van de <b>' : 'Een club uit de <b>') + K.esc(K.C.divNaam(x.club.div)) + '</b>. Wie is het?' : 'Wie is het?';
        await wacht(x.club.jij ? 1500 : 1100);
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        kaart.classList.add('kleur');
        await wacht(x.club.jij ? 1300 : 900);
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        var nm = kaart.querySelector('.cb-lot-achter b'); if (nm) nm.textContent = x.club.naam;
        kaart.classList.remove('raad'); kaart.classList.add('naam'); vonken(kaart, x.club.jij ? 24 : 14);
        K.$('cbLotRegel').innerHTML = '<b>' + K.esc(x.club.naam) + '</b>' + (x.club.jij ? ' (jouw club!)' : '') + ' gaat naar...';
        await wacht(x.club.jij ? 1300 : 800);
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        /* het rad: het licht springt langs de poules die voor deze pot nog een plek hebben, steeds trager, en blijft dan staan */
        el.classList.remove('span'); el.classList.add('rad');
        var gehad = {}; k.loting.slice(0, s).forEach(function(y){ if (y.pot === x.pot) gehad[y.groep] = 1; });
        var kand = groepen.filter(function(g){ return !gehad[g]; }), gEl = function(g){ return el.querySelector('.cb-lot-groep[data-groep="' + g + '"]'); };
        if (kand.length > 1 && !rustig){
          var nT = 8 + (s * 7) % 5 + (x.club.jij ? 5 : 0), tIdx = kand.indexOf(x.groep), begin = ((tIdx - (nT - 1)) % kand.length + kand.length) % kand.length, vorig = null;
          for (var q = 0; q < nT; q++){
            if (!K.lot || K.lot.over) break;
            if (vorig) vorig.classList.remove('kans');
            vorig = gEl(kand[(begin + q) % kand.length]); if (vorig) vorig.classList.add('kans');
            await wacht(80 + 330 * Math.pow(q / (nT - 1), 2.6));
          }
          if (vorig) vorig.classList.remove('kans');
        } else if (kand.length === 1 && !rustig){ K.$('cbLotRegel').innerHTML = 'Nog één plek over voor <b>' + K.esc(x.club.naam) + '</b>...'; await wacht(600); }
        el.classList.remove('rad');
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        }
        if (doelG) doelG.classList.add('doel');
        var bij = k.loting.slice(0, s).filter(function(y){ return y.groep === x.groep; }).map(function(y){ return K.esc(y.club.naam); });
        K.$('cbLotRegel').innerHTML = '<b>' + K.esc(x.club.naam) + '</b>' + (x.club.jij ? ' (jouw club!)' : '') + ' gaat naar <b>poule ' + K.esc(x.groep) + '</b>' + (bij.length ? ', bij <b>' + (bij.length > 1 ? bij.slice(0, -1).join(', ') + ' en ' + bij[bij.length - 1] : bij[0]) + '</b>' : '');
        await wacht(vlot ? 1200 : (x.club.jij ? 1500 : 850) + (bij.length ? 500 : 0));
        if (!K.lot || K.lot.over){ kaart.remove(); return; }
        /* naar de poule */
        var plek = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"][data-i="' + (K.lot.gevuld[x.groep] || 0) + '"]'), pr = plek ? plek.getBoundingClientRect() : doel;
        if (!rustig) await kaart.animate([{ transform: 'translate(' + cx + 'px,' + cy + 'px) scale(1)', opacity: 1 }, { transform: 'translate(' + (pr.left + pr.width / 2 - kb / 2) + 'px,' + (pr.top + pr.height / 2 - kb / 2) + 'px) scale(' + (44 / kb).toFixed(3) + ')', opacity: .2 }], { duration: (vlot ? 340 : 520) / K.lot.snel, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished.catch(function(){});
        kaart.remove();
        if (!K.lot || K.lot.over) return;
        var gevuld = vulPlek(x);
        if (gevuld && !rustig) gevuld.animate([{ transform: 'scale(1.08)', background: 'rgba(242,103,73,.45)' }, { transform: 'scale(1)' }], { duration: 500 / K.lot.snel, easing: 'ease-out' });
        await wacht(vlot ? 90 : 260);
        if (doelG) doelG.classList.remove('doel');
      }
      if (K.lot && !K.lot.over){
        if (veel) gedaan();
        el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.remove('aan'); }); el.querySelector('#cbLotKlaar').disabled = true;
        /* een rondgang: elke poule komt even groot in de spot. Bij veel poules niet: die komen straks met acht tegelijk op een blad */
        for (var ri = 0; ri < groepen.length && !veel; ri++){
          if (!K.lot || K.lot.over) return;
          var rg = groepen[ri], rEl = el.querySelector('.cb-lot-groep[data-groep="' + rg + '"]');
          el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.toggle('doel', g === rEl); });
          K.$('cbLotSpot').innerHTML = '<div class="cb-lot-recap"><b>Poule ' + K.esc(rg) + '</b><ul>' + k.loting.filter(function(y){ return y.groep === rg; }).map(function(y){ return '<li' + (y.club.jij ? ' class="jij"' : '') + '>' + lotKop(y.club, 34) + '<span>' + K.esc(y.club.naam) + '</span>' + (y.club.plek ? '<small>' + y.club.plek + 'e div. ' + y.club.div + '</small>' : '') + '</li>'; }).join('') + '</ul></div>';
          K.$('cbLotRegel').textContent = 'Poule ' + rg + ' · ' + (ri + 1) + ' van ' + groepen.length;
          await wacht(2000);
        }
        if (!K.lot || K.lot.over) return;
        el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.remove('doel'); });
        K.$('cbLotSpot').innerHTML = '<div class="cb-lot-slot">' + foto(120) + '<b>De poules zijn compleet!</b><span>' + K.esc(k.begin || 'Succes in de Lentebeker') + '</span></div>';
        gedaan(); K.$('cbLotRegel').textContent = 'Zo zien de ' + groepen.length + ' poules eruit';
        el.classList.add('klaar');
        blaad.storm(150);
        var gs = el.querySelectorAll('.cb-lot-groep');
        for (var gi = 0; gi < gs.length && !rustig; gi++){ if (!K.lot || K.lot.over) return; gs[gi].classList.add('glans'); await wacht(veel ? 60 : 180); }
        /* daarna de poules met alle namen, tot de docent sluit */
        if (veel){ await wacht(5200); if (K.lot && !K.lot.over && K.lot.el === el) bladeren(); }
      }
    })();
  }

  /* ---------- het aftelscherm ---------- */
  function kleedAf(el, zilver){
    var d = document.createElement('div'); el.classList.add('lente'); el.classList.toggle('zilver', !!zilver); d.className = 'l-decor'; d.innerHTML = D.achter() + '<i class="l-dim"></i>' + D.tak('l') + D.tak('r');
    var in_ = el.querySelector('.cb-intro'), svg = el.querySelector('.cb-lotaf-mid svg'), h = document.createElement('div'); in_.insertBefore(d, in_.firstChild);
    h.innerHTML = foto(300); if (svg) svg.parentNode.replaceChild(h.firstChild, svg); el.blaad = D.blaad(d, { aantal: 30 });
  }
  function over(el, k, klaar, o){
    var bewaar = !!(o && o.bewaar);
    var im = el.querySelector('.cb-lotaf-mid img'), tijd = []; function op(){ tijd.forEach(clearTimeout); if (el.blaad) el.blaad.stop(); el.remove(); var v = document.querySelector('.cb-lotaf-vlieg'); if (v) v.remove(); }
    if (el.hidden || !im || D.rustig()){ op(); start(k, { bewaar: bewaar }); klaar(); return; }
    document.documentElement.classList.add('cb-lot-open'); el.classList.remove('slot'); speelMuziek();
    var r = im.getBoundingClientRect(), W = innerWidth, H = innerHeight, bx = r.left + r.width / 2, by = r.top + r.height / 2, in_ = el.querySelector('.cb-intro'), dicht = el.querySelector('#cbLotAfDicht'), uit = false;
    im.style.animation = 'none'; el.style.setProperty('--bx', bx + 'px'); el.style.setProperty('--by', by + 'px'); el.style.setProperty('--br', Math.round(Math.max(r.width, r.height) * .62) + 'px');
    if (dicht) dicht.addEventListener('click', function(){ uit = true; op(); document.documentElement.classList.remove('cb-lot-open'); if (klank){ klank.pause(); klank = null; } klaar(); });
    var nacht = document.createElement('i'); nacht.className = 'cb-lotaf-nacht'; in_.appendChild(nacht);
    var bu = [.14, .86].map(function(f){ var x0 = W * f, y0 = -H * .14, dx = bx - x0, dy = by + r.height * .4 - y0, b = document.createElement('i'); b.className = 'cb-lotaf-bundel'; b.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;height:' + Math.round(Math.hypot(dx, dy) * 1.2) + 'px;--hoek:' + (Math.atan2(-dx, dy) * 180 / Math.PI).toFixed(2) + 'deg'; in_.appendChild(b); return b; });
    function na(ms, f){ tijd.push(setTimeout(function(){ if (!uit) f(); }, ms)); }
    na(500, function(){ el.classList.add('donker'); }); na(1500, function(){ bu[0].classList.add('aan'); }); na(2300, function(){ bu[1].classList.add('aan'); });
    na(3500, function(){
      start(k, { vanAftel: true, bewaar: bewaar }); var schil = K.lot && K.lot.el, doel = schil && schil.querySelector('.cb-lot-titel img'), r1 = im.getBoundingClientRect(), v = document.createElement('div');
      v.className = 'cb-lotaf-vlieg'; v.style.cssText = 'left:' + r1.left + 'px;top:' + r1.top + 'px;width:' + r1.width + 'px;height:' + r1.height + 'px'; im.style.cssText = ''; v.appendChild(im); document.body.appendChild(v); el.classList.add('weg');
      if (doel){ var r2 = doel.getBoundingClientRect(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ v.style.transform = 'translate(' + (r2.left + r2.width / 2 - r1.left - r1.width / 2) + 'px,' + (r2.top + r2.height / 2 - r1.top - r1.height / 2) + 'px) scale(' + (r2.height / r1.height) + ')'; }); }); }
      na(1150, function(){ if (schil) schil.classList.add('beker'); op(); klaar(); });
    });
  }
  return { start: start, kleedAf: kleedAf, over: over };
})();
