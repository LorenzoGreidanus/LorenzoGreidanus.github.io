/* Clubbaas: de trailer over de komende updates (4 januari 2027) en die van seizoen 2 (22 februari 2027). window.CBTRAILER.
   Werkt los van het spel: ook de voorpagina van de site gebruikt hem. Laadt pas als iemand hem opent.

     open(o)   o: { van: de knop die de aandacht terugkrijgt, bord: 1 op het digibord, klaar: na het sluiten, club: adres voor de knop Naar je club,
                  film: { liggend|staand|bord: { src, duur } } de besloten film met de echte clubs. Lukt die niet (meer), dan speelt de gewone,
                  deel: 2 de film van seizoen 2. Die is er alleen besloten, dus film is dan verplicht }

   Niets speelt vanzelf: een browser laat geluid pas toe na een tik, en zo haalt niemand ongevraagd 6 MB op. */
(function(){
  'use strict';
  var MAP = (document.currentScript && document.currentScript.src || 'clubbaas-trailer.js').replace(/[^\/]*$/, '') + 'beeld/clubbaas-trailer-';
  var CSS = '.cbt{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#0B1029;color:#FBF6F1;font-family:Poppins,sans-serif;overflow:hidden}' +
    '.cbt::backdrop{background:#0B1029}.cbt[open]{display:block}' +
    '.cbt video,.cbt-poster{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;border:0}.cbt video{background:#0B1029}.cbt-poster{object-fit:cover}' +
    '.cbt-start,.cbt-eind{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px;text-align:center;' +
      'padding:calc(20px + var(--sat,env(safe-area-inset-top,0px))) calc(20px + env(safe-area-inset-right,0px)) calc(clamp(28px,8vh,84px) + var(--sab,env(safe-area-inset-bottom,0px))) calc(20px + env(safe-area-inset-left,0px));background:linear-gradient(180deg,rgba(11,16,41,0) 35%,rgba(11,16,41,.9) 82%)}' +
    '.cbt-eind{justify-content:center;background:rgba(11,16,41,.86)}.cbt [hidden]{display:none!important}' +
    '.cbt h2{margin:0;font-size:clamp(1.7rem,4.6vw,3.2rem);font-weight:600;line-height:1.08;color:#FBF6F1;text-wrap:balance}.cbt h2:focus,.cbt h2:focus-visible{outline:0!important;box-shadow:none!important}.cbt h2,.cbt-start p{text-shadow:0 2px 14px rgba(11,16,41,.7)}html.cbt-aan{overflow:hidden}.cbt p{margin:0;font-size:1rem;color:#FBF6F1;max-width:44ch;line-height:1.45}' +
    '.cbt-rij{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}' +
    '.cbt button,.cbt a.cbt-knop{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:12px 24px;border:0;border-radius:999px;font:600 1rem Poppins,sans-serif;cursor:pointer;text-decoration:none;background:#EA9836;color:#14224C}' +
    '.cbt button.cbt-rand,.cbt a.cbt-rand{background:rgba(20,34,76,.72);color:#FBF6F1;box-shadow:inset 0 0 0 2px #83A5F2}.cbt button:focus-visible,.cbt a:focus-visible{outline:3px solid #FBF6F1;outline-offset:3px}' +
    '.cbt svg{width:20px;height:20px;fill:currentColor;flex:none}' +
    '.cbt .cbt-weg{position:absolute;z-index:3;right:calc(14px + env(safe-area-inset-right,0px));top:calc(14px + var(--sat,env(safe-area-inset-top,0px)));min-height:44px;padding:9px 18px;font-size:.92rem}' +
    /* een gekantelde telefoon: naar het midden, want Safari zet zijn eigen knoppen in de hoeken */
    '@media (max-height:500px){.cbt .cbt-weg{right:auto;left:50%;transform:translateX(-50%)}}' +
    '.cbt-wacht{position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%);padding:10px 18px;border-radius:999px;background:rgba(20,34,76,.86);font-size:.95rem}' +
    '.cbt-lees{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
  var LEES2 = 'In de trailer: een club uit de klas krijgt in blessuretijd een vrije trap. Voor de bal erin gaat, spoelt de film terug naar het begin, met \u00e9\u00e9n tribune en nul bekers. Daarna zie je wat jij kunt doen: twee talenten kiezen, een speler beter maken, een held halen, een slim plan bedenken, je stadion bouwen en de Lentebeker winnen. Dan gaat de vrije trap erin en is de club kampioen. Aan het eind staan de clubs van de klas in beeld. Seizoen 2 begint op 1 maart.';
  var open = null;
  function start(o){
    if (open) return; o = o || {};
    if (!document.getElementById('cbtStijl')){ var st = document.createElement('style'); st.id = 'cbtStijl'; st.textContent = CSS; document.head.appendChild(st); }
    var staand = !o.bord && window.innerHeight > window.innerWidth, soort = staand ? 'staand' : 'liggend';
    var twee = o.deel === 2, film = (o.film || {})[o.bord ? 'bord' : soort] || null; if (twee && !film){ if (o.klaar) o.klaar(); return; }
    var tijd = film && film.duur ? film.duur + ' seconden' : '';
    var d = document.createElement('dialog'); open = d; d.className = 'cbt'; d.setAttribute('aria-labelledby', 'cbtKop');
    d.innerHTML = '<video playsinline preload="none" aria-label="Trailer van Clubbaas, ' + (tijd || '76 seconden') + ', met ' + (twee ? 'stadiongeluid' : 'muziek') + ' en zonder gesproken tekst" hidden></video>' +
      '<img class="cbt-poster" alt="" src="' + (twee ? MAP.replace(/trailer-$/, 'seizoen2-') : MAP) + soort + '.jpg">' +
      '<div class="cbt-start"><h2 id="cbtKop" tabindex="-1">' + (twee ? 'Seizoen 2, met jullie clubs' : 'Dit komt eraan in Clubbaas') + '</h2><p role="status">De trailer duurt ' + (tijd || (twee ? '46 seconden' : '76 seconden')) + ' en heeft ' + (twee ? 'geluid' : 'muziek') + '.</p><button type="button" data-cbt="speel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>Bekijk de trailer</button></div>' +
      '<p class="cbt-lees">' + (twee ? LEES2 : 'In de trailer: 4 januari de Pupil van de week. 8 januari je stadion in 3D, je tenue, je embleem en goals van dichtbij. 12 januari een nieuwe krant, stand en agenda, de elftalfoto, de nieuwe transfermarkt en de presentatie van je nieuwe speler. 19 februari de loting en 20 februari de Lentebeker, een toernooi in de voorjaarsvakantie. 1 maart begint seizoen 2: iedereen start op nul punten. Dan komen je hele club in 3D, je prijzenkast, de jeugddag, een talent om te volgen, een filmpje van je seizoen, je eigen spandoek en sjaal, en de huldiging. Daarna seizoen 3 op 10 mei, en in juni het Elftal van het jaar.') + '</p>' +
      '<p class="cbt-wacht" role="status" hidden>Even laden.</p>' +
      '<div class="cbt-eind" hidden><h2 tabindex="-1">Tot straks op het veld</h2><div class="cbt-rij">' + (o.club ? '<a class="cbt-knop" href="' + o.club + '">Naar je club</a>' : '<button type="button" data-cbt="dicht">' + (o.bord ? 'Sluiten' : 'Naar je club') + '</button>') + '<button type="button" class="cbt-rand" data-cbt="speel">Nog een keer</button></div></div>' +
      '<button type="button" class="cbt-rand cbt-weg" data-cbt="dicht">Overslaan</button>';
    if (!d.showModal){ open = null; if (o.van) location.href = twee ? film.src : MAP + soort + '.mp4'; else if (o.klaar) o.klaar(); return; }   /* een heel oude browser: alleen de film */
    var v = d.querySelector('video'), wacht = d.querySelector('.cbt-wacht'), begin = d.querySelector('.cbt-start'), eind = d.querySelector('.cbt-eind'), poster = d.querySelector('.cbt-poster'), weg = d.querySelector('.cbt-weg'), traag = 0, beurt = 0;
    function status(t){ clearTimeout(traag); wacht.textContent = t; wacht.hidden = !t; }
    function mis(){ if (!v.src || !open) return; status('');
      /* de besloten film is net uitgezet of vervangen: dan de gewone */
      if (film && !twee){ film = null; v.removeAttribute('src'); return speel(); }
      v.hidden = true; poster.hidden = false; begin.hidden = false; eind.hidden = true; begin.querySelector('p').textContent = 'De trailer laden lukte niet. Probeer het nog een keer.'; v.removeAttribute('src'); }
    function speel(){
      if (!v.getAttribute('src')) v.src = film ? film.src : MAP + (o.bord ? 'bord' : soort) + '.mp4';
      begin.hidden = eind.hidden = true; v.hidden = false; v.controls = true; weg.textContent = 'Overslaan'; try { v.currentTime = 0; } catch (e){}
      clearTimeout(traag); traag = setTimeout(function(){ if (v.readyState < 3) status('Even laden.'); }, 600);
      var b = ++beurt, p = v.play(); if (p && p.catch) p.catch(function(e){ if (!open || b !== beurt || !e || e.name === 'AbortError') return; if (e.name !== 'NotAllowedError') return mis(); status(''); v.hidden = true; poster.hidden = begin.hidden = false; begin.querySelector('p').textContent = 'Tik nog een keer op de knop om de trailer te starten.'; }); weg.focus({ preventScroll: true });
    }
    v.addEventListener('playing', function(){ status(''); poster.hidden = true; });
    v.addEventListener('waiting', function(){ if (!v.ended) status('Even laden.'); });
    v.addEventListener('error', mis);
    v.addEventListener('ended', function(){ status(''); v.controls = false; eind.hidden = false; weg.textContent = 'Sluiten'; eind.querySelector('h2').focus({ preventScroll: true }); });
    d.addEventListener('click', function(e){ var b = e.target.closest('[data-cbt]'); if (!b) return; if (b.getAttribute('data-cbt') === 'dicht') d.close(); else speel(); });
    d.addEventListener('close', function(){
      document.documentElement.classList.remove('cbt-aan'); open = null; clearTimeout(traag); v.pause(); v.removeAttribute('src'); v.load(); d.remove();
      if (o.van && o.van.isConnected) o.van.focus({ preventScroll: true }); if (o.klaar) o.klaar();
    });
    document.documentElement.classList.add('cbt-aan'); document.body.appendChild(d); d.showModal(); d.querySelector('#cbtKop').focus({ preventScroll: true });
  }
  window.CBTRAILER = { open: start };
})();
