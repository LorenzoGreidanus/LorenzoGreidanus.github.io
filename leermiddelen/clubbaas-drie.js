/* ============================================================================
   CLUBBAAS: de 3D-onderdelen openen en sluiten. clubbaas-later.js laadt dit bestand (drie) pas bij een knop, een nieuwe speler, een huldiging of
   de kaart met je spandoek: het clubhuis hoeft er niet op te wachten. Hier staat het laden, de laag eroverheen en wat er wanneer mag beginnen.
   De onderdelen zelf staan elk in een eigen bestand (DELEN).
   Ingangen: window.CBDRIE. Van buiten altijd via window.CBLATER, dat heeft dezelfde namen.
   ============================================================================ */
(function(){
  'use strict';
  var K = window.CBKERN; if (!K || !window.CBLATER || window.CBDRIE) return;
  var PRIJS = window.CBLATER.PRIJS;
  /* ---------- (2.2) de 3D-onderdelen: de presentatie van een nieuwe speler en de elftalfoto ----------
     Elk onderdeel heeft een eigen bestand en laadt pas als het nodig is: eerst de opmaak en clubbaas-3d.js, dan het gedeelde toneel, dan het onderdeel.
     Staat 3D uit in Beheer (het losse onderdeel Stadion in 3D) of kan het apparaat het niet, dan toont het onderdeel zelf zijn platte weergave.
     metDeel(naam, f): f(true) als alles er is, f(false) als het laden mislukte */
  /* per onderdeel: de scripts met hun naam, en de opmaak. Heeft je club een spandoek (2.3), dan komt clubbaas-doek.js erbij en hangt het overal */
  var DELEN = { podium: [[['clubbaas-podium.js', 'CBW_PODIUM']], []], elftal: [[['clubbaas-elftal.js', 'CBW_ELFTAL']], ['clubbaas-elftal.css']],
    terrein: [[['clubbaas-terrein-bouw.js', 'CBW_BOUW'], ['clubbaas-terrein.js', 'CBW_TERREIN']], ['clubbaas-terrein.css']], ontwerp: [[['naamfilter.js', 'NAAMFILTER'], ['clubbaas-ontwerp.js', 'CBW_ONTWERP']], ['clubbaas-elftal.css', 'clubbaas-ontwerp.css']],
    bus: [[['avatar.js', 'AVATAR'], ['clubbaas-bus.js', 'CBBUS'], ['clubbaas-busscherm.js', 'CBW_BUS']], ['clubbaas-elftal.css', 'clubbaas-ontwerp.css']],
    kamer: [[['clubbaas-bekers.js', 'CBW_BEKERS'], ['clubbaas-podium.js', 'CBW_PODIUM'], ['clubbaas-kamer.js', 'CBW_KAMER']], ['clubbaas-prijzen.css']], hulde: [[['clubbaas-bekers.js', 'CBW_BEKERS'], ['clubbaas-podium.js', 'CBW_PODIUM'], ['clubbaas-hulde.js', 'CBW_HULDE']], ['clubbaas-prijzen.css']] }, delWacht = {};
  /* Een bestand ophalen, en meteen weten of het lukte: f(true of false). Wie er tegelijk om vraagt, wacht mee. Blijft het hangen, dan houdt het na
     een tijdje op, en een volgende keer gaat er een nieuw verzoek uit in plaats van te wachten op het oude */
  var haalWacht = {}, haalMis = 0;
  function haal(src, is, maak, f, ms){
    if (is()) return f(true); if (haalWacht[src]) return haalWacht[src].push(f);
    var el = maak(src + (haalMis ? '?n=' + haalMis : '')), l = haalWacht[src] = [f], af = function(goed, hing){ if (haalWacht[src] !== l) return; clearTimeout(t); delete haalWacht[src]; if (hing) haalMis++; goed = goed && is(); if (!goed) el.remove(); l.forEach(function(g){ g(goed); }); }, t = setTimeout(function(){ af(false, true); }, ms || 20000);
    el.onload = function(){ el.setAttribute('data-klaar', src); af(true); }; el.onerror = function(){ af(false); }; document.head.appendChild(el);
  }
  /* naast elkaar ophalen en toch in deze volgorde uitvoeren (async uit). Hing er al eens een, dan zou die de rij ophouden: vraag ze dan een voor een */
  function haalJs(src, naam, f, ms){ haal(src, function(){ return !!window[naam]; }, function(u){ var el = document.createElement('script'); el.src = u; el.async = !!haalMis; return el; }, f, ms); }
  function cssEr(href){ return !!document.querySelector('link[data-klaar="' + href + '"]'); }
  function haalCss(href, f){ haal(href, function(){ return cssEr(href); }, function(u){ var el = document.createElement('link'); el.rel = 'stylesheet'; el.href = u; return el; }, f); }
  function metDeel(k, f){
    var d = DELEN[k], uit = !K.kan3d(), js = [['clubbaas-toneel.js', 'TONEEL']].concat(K.club && K.club.doek ? [['clubbaas-doek.js', 'CBW_DOEK']] : [], d[0]), css = ['clubbaas-toneel.css'].concat(d[1]),
      heeft = function(){ return js.every(function(x){ return !!window[x[1]]; }) && css.every(cssEr); };
    if (heeft() && (uit || window.CB3D)){ window.TONEEL.uit = uit; return f(true); }
    if (delWacht[k]){ delWacht[k].push(f); return; } var w = delWacht[k] = [f], nog = css.length + (uit ? 0 : 1) + (haalMis ? 1 : js.length);
    var af = function(){ if (delWacht[k] !== w) return; clearTimeout(t); delete delWacht[k]; var goed = heeft(); if (goed) window.TONEEL.uit = uit; w.forEach(function(g){ g(goed); }); }, een = function(){ if (!--nog) af(); }, t = setTimeout(af, 21000);
    css.forEach(function(h){ haalCss(h, een); }); if (!uit) K.met3d(een, een);
    if (haalMis){ var i = 0, volg = function(ja){ if (ja === false || i >= js.length) return een(); var x = js[i++]; haalJs(x[0], x[1], volg); }; volg(); } else js.forEach(function(x){ haalJs(x[0], x[1], een); });
  }
  /* Een eigen laag boven alles, ook boven een ander venster. Escape regelt het onderdeel zelf, zolang de focus erin staat. Staat die erbuiten, of komt het
     van de terugknop van een telefoon, dan geven we het hier door. Sluit de browser de laag toch zelf (dat mag hij bij de tweede keer), dan ruimen we
     alles op, zodat de pagina eronder weer werkt. dicht: wat er gebeurt als het onderdeel klaar is */
  function laagje(dicht){
    var d = document.createElement('dialog'), klaar = false; d.className = 'tn-dlg';
    d.addEventListener('cancel', function(e){ if (e.target !== d) return; e.preventDefault(); var el = d.firstElementChild; if (el) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); else weg(true); });
    d.addEventListener('close', function(){ if (klaar) return; if ([window.CBW_ONTWERP, window.CBW_BUS].some(function(W){ var o = W && W.kijk(); return o && d.contains(o.el) && o.vuil(); })) return d.showModal(); weg(true); });
    function weg(zelf){
      if (klaar) return; klaar = true;
      if (zelf) [['CBW_PODIUM', 'opruimen'], ['CBW_ELFTAL', 'sluiten'], ['CBW_ONTWERP', 'opruimen'], ['CBW_BUS', 'opruimen'], ['CBW_TERREIN', 'sluiten']].forEach(function(x){ if (window[x[0]] && d.querySelector('.pd,.cbo,.ct')) try { window[x[0]][x[1]](); } catch (e){} });
      if (d.open) d.close(); d.remove(); if (zelf && dicht) dicht();
    }
    document.body.appendChild(d); d.showModal();
    /* een tik op een tekst houdt de focus binnen het onderdeel, zodat ook de pijltjes blijven werken */
    return { el: d, weg: function(){ weg(); }, vast: function(){ var el = d.firstElementChild; if (el && !el.hasAttribute('tabindex')) el.tabIndex = -1; } };
  }
  /* wie er net bij kwam, staat in club.nieuwe. De server zegt maar een keer dat het mag, dus je ziet elke speler een keer, op een apparaat */
  var prBezig = false, prMis = 0;
  function prVrij(){
    if (document.visibilityState !== 'visible' || K.scherm === 'vragen' || K.scherm === 'wedstrijd' || document.getElementById('cbKlaag') || (window.ATELIER && window.ATELIER.isOpen())) return false;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return false;
    return !document.querySelector('.cb-ronde, .cb-lot, .lh, .cp-bordlaag, .pd, .cbo, .ct, .atl, .ch, .bk') && ![].some.call(document.querySelectorAll('dialog[open]'), function(d){ return d.id !== 'tmDlg'; });
  }
  function nieuweSpeler(){
    var l = (K.club && K.club.nieuwe) || []; if (prBezig || prMis > 2 || !l.length || !prVrij()) return;
    prBezig = true; var mis = function(){ prMis++; prBezig = false; };
    metDeel('podium', function(ok){
      if (!ok) return mis(); if (!prVrij()){ prBezig = false; return; }
      var x = l[0], s = K.club.spelers.filter(function(q){ return q.id === x.id; })[0];
      K.api('/gepresenteerd', { id: x.id }).then(function(j){
        if (!j.nieuwe) return mis(); K.club.nieuwe = j.nieuwe; if (!j.mag || !s || K.scherm === 'vragen' || K.scherm === 'wedstrijd'){ prBezig = false; return; }
        var dicht = function(alles){ lg.weg(); prBezig = false; if (alles){ K.club.nieuwe = []; K.api('/gepresenteerd', { alles: 1 }); } else setTimeout(nieuweSpeler, 60); }, lg = laagje(dicht);
        try { window.CBW_PODIUM.aankoop({ 'in': lg.el, club: K.club, ontwerp: K.club.doek, speler: { id: s.id, naam: s.naam, pos: s.pos, nr: s.nr, kw: s.kw, s: x.s, van: x.van, prijs: x.prijs }, nog: j.nieuwe.length, vanzelf: true, klaar: dicht }); lg.vast(); } catch (e){ dicht(); setTimeout(function(){ throw e; }, 0); }
      });
    });
  }
  /* Een onderdeel openen vanaf een knop: b staat zolang uit, en krijgt daarna de focus terug. na(): wat er na het sluiten gebeurt. mis(): het ging niet open.
     Duurt het laden lang en is de leerling intussen op een ander scherm bezig, dan gaat er niets meer open. sch: het scherm waar het begon */
  function openDeel(k, b, f, na, mis, sch){
    sch = sch || K.scherm; var oud = '', kt = 0, lgv = b && b.closest && b.closest('dialog');
    if (b){ if (b.disabled) return; b.disabled = true; b.setAttribute('aria-busy', 'true'); kt = setTimeout(function(){ oud = b.innerHTML; b.style.minWidth = b.offsetWidth + 'px'; b.textContent = 'Even laden'; }, 300); }
    metDeel(k, function(ok){
      clearTimeout(kt); if (b){ b.disabled = false; b.removeAttribute('aria-busy'); if (oud){ b.innerHTML = oud; b.style.minWidth = ''; } }
      if (K.scherm !== sch || b && b.isConnected && !b.getClientRects().length || lgv && !lgv.isConnected || document.querySelector('.tn-dlg')){ if (mis) mis(); return; }
      if (!ok){ K.melding('Dat laden lukte niet. Probeer het straks nog eens.'); if (mis) mis(); return; }
      var dicht = function(){ lg.weg(); if (na) na(); else if (b && b.isConnected) b.focus({ preventScroll: true }); }, lg = laagje(dicht); f(lg.el, dicht); lg.vast();
    });
  }
  function elftalOpen(b, na){ openDeel('elftal', b, function(el, dicht){ window.CBW_ELFTAL.openen({ 'in': el, club: Object.assign({}, K.club, { basis: K.basisNu }), ontwerp: K.club.doek, sluit: dicht }); }, na); }
  /* ---------- (2.3) het clubterrein, en het spandoek met de sjaal ---------- */
  var BOUWKAART = { stadion: 0, training: 1, medisch: 2, academie: 3 };
  /* na het terrein naar het juiste gebouw op het scherm Bouwen. Dat laadt soms nog, dus even wachten tot het er staat */
  function naarGebouw(id){
    K.bouwKeus = id; K.naar('training'); var n = 0;
    (function kijk(){ var p = document.getElementById('bwPaneel') || document.querySelectorAll('#cb-training .cb-bouw > .cb-kaart')[BOUWKAART[id]];
      if (K.scherm !== 'training') return; if (!p){ if (++n < 60) setTimeout(kijk, 60); return; }
      p.scrollIntoView({ block: p.id ? 'start' : 'center', behavior: 'auto' }); var h = p.querySelector('h3'); if (h && p.id) h.focus({ preventScroll: true }); })();
  }
  function terreinOpen(b, bij, zonder){
    var gekozen = '', gebouwd = false, sch0 = K.scherm;
    /* de knop om te bouwen heeft de prijzen van het scherm Bouwen nodig. Komt dat bestand niet, dan opent het terrein zonder die knop */
    if (!window.CBBOUWEN && !zonder && K.C.updateAan('2.3', K.nu())) return haalJs('clubbaas-bouwen.js', 'CBBOUWEN', function(){ terreinOpen(b, bij, true); }, 5000);
    openDeel('terrein', b, function(el, dicht){
      var c = K.club, op = null, naar = function(id, gebouw){
        /* eerst alles weg (een toneel tegelijk), dan pas het volgende. Spandoek en elftalfoto komen daarna terug op het terrein */
        gekozen = id; op.sluiten(); dicht();
        if (id === 'doek') return doekOpen(null, 'doek', function(){ terreinOpen(null, gebouw); });
        if (id === 'elftal') return elftalOpen(null, function(){ terreinOpen(null, gebouw); });
        if (id === 'kamer') return kamerOpen(null, '', function(){ terreinOpen(null, gebouw); });
        if (id === 'huis') return K.naar('huis');
        naarGebouw(id);
      };
      op = window.CBW_TERREIN.openen({ 'in': el, club: c, ontwerp: c.doek, nu: K.nu(), naar: naar, dicht: function(){ if (!gekozen) dicht(); },
        doe: function(id, klaar){
          var q = window.CBBOUWEN && window.CBBOUWEN.knop(id); if (!q || q.uit) return klaar('Dat kan nu niet.');
          K.api('/upgrade', { wat: q.wat }).then(function(j){
            if (!j.club) return klaar(j.fout ? j.fout.charAt(0).toUpperCase() + j.fout.slice(1) + '.' : 'Dat lukte niet. Probeer het nog eens.');
            K.club = c = j.club; gebouwd = true; K.tekenBalk(); Promise.resolve(op.zet(c)).then(function(){ klaar(); });
          });
        },
        acties: function(id){
          var q = window.CBBOUWEN && window.CBBOUWEN.knop(id), eerst = q ? [{ id: id, doe: 1, tekst: q.tekst, klein: q.klein, uit: q.uit }] : [];
          if (eerst.length && id !== 'stadion') return eerst.concat({ id: id, tekst: { training: 'Naar de training', medisch: 'Naar de medische staf', academie: 'Naar de academie' }[id], stil: 1 });
          if (id === 'stadion') return eerst.concat([{ id: 'stadion', tekst: 'Naar je stadion', stil: eerst.length }].concat(c.doek ? [{ id: 'doek', tekst: 'Spandoek en sjaal', stil: 1 }] : [], [{ id: 'elftal', tekst: 'Elftalfoto', stil: 1 }]));
          return id === 'clubhuis' ? (K.C.updateAan('2.3', K.nu()) ? [{ id: 'kamer', tekst: 'Naar je prijzenkast' }, { id: 'huis', tekst: 'Naar je clubhuis', stil: 1 }] : [{ id: 'huis', tekst: 'Naar je clubhuis' }]) : null;
        } });
      if (bij) op.klaar.then(function(){ op.ga(bij); });
    }, function(){ if (gebouwd && K.scherm === sch0 && !gekozen) K.naar(sch0, 'stil'); if (!gekozen){ if (b && b.isConnected) b.focus({ preventScroll: true }); else { var k = document.querySelector('[data-terrein]'); if (k) k.focus({ preventScroll: true }); } } });
  }
  function doekOpen(b, deel, na){
    openDeel('ontwerp', b, function(el, dicht){
      window.CBW_ONTWERP.openen({ 'in': el, club: K.club, ontwerp: K.club.doek, deel: deel, sluit: dicht, opslaan: function(wat){
        return K.api('/doek', wat).then(function(j){ if (!j.club) return { fout: j.fout ? j.fout.charAt(0).toUpperCase() + j.fout.slice(1) + '.' : 'Bewaren lukte niet. Probeer het nog eens.' }; K.club = j.club; doekKaartVerf(); return { ontwerp: j.club.doek }; });
      } });
    }, na);
  }
  /* (2.1) de spelersbus: je eigen bus ontwerpen, of met c de bus van een andere club bekijken. na(): als het scherm weer dicht is */
  /* wie er in de bus zit. Je eigen spelers staan in club, met de basis voorop. Van een andere club vragen we ze pas als je de bus opent */
  function busPloeg(c){
    if (c && !c.jij) return K.api('/landkaart?bus=' + encodeURIComponent(c.naam) + '&d=' + (c.div || '') + '&pl=' + encodeURIComponent(c.plaats || '')).then(function(j){ return j.spelers || []; });
    var bs = K.basisNu || [], l = (K.club.spelers || []).slice().sort(function(p, q){ var i = bs.indexOf(p.id), k = bs.indexOf(q.id); return (i < 0 ? 99 : i) - (k < 0 ? 99 : k); });
    return Promise.resolve(l.map(function(s){ return s.naam; }));
  }
  function busOpen(b, c, na){
    openDeel('bus', b, function(el, dicht){
      window.CBW_BUS.openen({ 'in': el, club: c || K.club, kijk: !!c, ploeg: function(){ return busPloeg(c); }, sluit: dicht, opslaan: function(wat){
        return K.api('/bus', wat).then(function(j){ if (!j.club) return { fout: j.fout ? j.fout.charAt(0).toUpperCase() + j.fout.slice(1) + '.' : 'Bewaren lukte niet. Probeer het nog eens.' }; K.club = j.club; return { club: j.club }; });
      } });
    }, na);
  }
  function doekKaartVerf(){
    var v = document.getElementById('cbDoekBeeld'), c = K.club; if (!v || !c.doek) return;
    haalJs('clubbaas-doek.js', 'CBW_DOEK', function(){
      var W = window.CBW_DOEK, d = c.doek; if (!W || !v.isConnected) return;
      Promise.all([d.doek.weg ? null : W.tekenDoek(c, d, 720), d.sjaal.weg ? null : W.tekenSjaal(c, d, 640)]).then(function(l){ if (!v.isConnected || K.club !== c) return; v.textContent = ''; l.forEach(function(k, i){ if (!k){ var p = document.createElement('p'); p.textContent = 'Je docent heeft je ' + (i ? 'sjaal' : 'spandoek') + ' weggehaald.'; return v.appendChild(p); } k.setAttribute('role', 'img'); k.setAttribute('aria-label', i ? 'Je sjaal' : 'Je spandoek' + (d.doek.tekst ? ' met de tekst ' + d.doek.tekst : '')); v.appendChild(k); }); });
    });
  }
  /* ---------- (2.3) de prijzenkast in 3D en de huldiging ----------
     De Lentebeker is in 3D een eigen bestand: alleen ophalen als er een staat, en zonder dat bestand krijgt hij de vorm van een gewone beker */
  function metLenteBeker(ja, f){ if (ja && K.kan3d()) haalJs('clubbaas-lente-beker.js', 'CBLENTEBEKER', function(){ f(); }, 4000); else f(); }
  /* een titel uit een seizoen waarvan je de laatste wedstrijd nog niet zag, telt nog niet mee; net als een beker, en de Derbybeker na een ongeziene derby */
  function prijsDicht(p){
    if (p.id.charAt(0) === 'b') return !!(K.C.nogNiet && K.C.nogNiet(K.club.bekers[+p.id.slice(1)]));
    if (p.soort === 'schaal' && (K.club.hulde || []).some(function(h){ return h.soort === 'schaal' && h.seizoen === p.seizoen && h.na && K.nietGezien(h.na, h.na.t); })) return true;
    var sp = (K.club.nieuws || []).filter(function(n){ return n.s === 'wedstrijd' && K.ongezien(n); });
    return p.soort === 'derby' ? sp.some(function(n){ return n.derby; }) : p.seizoen >= (K.club.seizoen || 1) - 1 && sp.some(function(n){ return !n.sz || n.sz === p.seizoen; });
  }
  function kamerOpen(b, bij, na){
    var weg = false, sch = K.scherm;
    metLenteBeker((K.club.bekers || []).some(function(x){ return /^lente/.test(x.soort || ''); }), function(){
      openDeel('kamer', b, function(el, dicht){
        var c = K.club, eerst = function(f){ weg = true; window.CBW_PODIUM.opruimen(); dicht(); f(); };
        window.CBW_KAMER.openen({ 'in': el, club: c, prijzen: window.CBW_BEKERS.prijzen(c, prijsDicht), wacht: !!K.spoiler(), bij: bij, klaar: dicht,
          finale: function(s){ var x = s.split('|'); eerst(function(){ K.wedKeuze = { dag: x[0], div: +x[1], m: +x[2] }; K.naar('wedstrijd'); }); },
          hulde: function(p){ var x = p.finale.split('|'); eerst(function(){ huldeEigen({ soort: p.soort, titel: p.titel, wed: x[2] ? { dag: x[0], div: +x[1], m: +x[2] } : null }, function(){ kamerOpen(null, p.id, na); }); }); } });
      }, function(){ if (weg) return; if (na) return na(); var k = b && b.isConnected ? b : document.querySelector('[data-kamer]'); if (k) k.focus({ preventScroll: true }); }, null, sch);
    });
  }
  /* o: { club, prijs, elf of namen (de keeper eerst), kapitein, ontwerp, verder }. Voor elke club, ook op het digibord. na(): daarna. mis(): hij ging niet open. o.vanzelf: niemand vroeg erom.
     o.viert: het id uit club.hulde. Gaat de show open, dan is die gevierd en begint hij niet later nog eens vanzelf */
  function huldeOpen(o, na, b, mis, sch){
    sch = sch || K.scherm; if (document.querySelector('.pd')){ if (mis) mis(); return; }
    var t = K.C.tenues(o.club), elf = o.elf || (o.namen || []).slice(0, 11).map(function(n, i){ return { id: n, naam: n, pos: i ? '' : 'KEE', kit: i ? t.thuis : t.keeper }; });
    metLenteBeker(/^lente/.test(o.prijs.soort), function(){ openDeel('hulde', b, function(el, dicht){ huldeT = Date.now(); if (o.viert) huldeAf(o.viert); window.CBW_HULDE.openen({ 'in': el, club: o.club, ontwerp: o.ontwerp, prijs: o.prijs, elf: elf.length ? elf : null, kapitein: o.kapitein, verder: o.verder, vanzelf: o.vanzelf, klaar: dicht }); }, na, mis, sch); });
  }
  /* de elf die de finale speelden, met hun rugnummer als ze nog bij de club zijn */
  function elfUit(w, k, c){ var t = K.C.tenues(c); return ((w.sim.elf || [])[k] || []).slice(0, 11).map(function(s){ var q = (c.spelers || []).filter(function(x){ return x.naam === s.naam; })[0]; return { id: q ? q.id : s.naam, naam: s.naam, pos: s.pos, kw: s.kw, nr: q && q.nr, kit: s.pos === 'KEE' ? t.keeper : t.thuis }; }); }
  function prijsVan(x){ var B = PRIJS[x.soort] || PRIJS.klassen; return { soort: x.soort, metaal: /^lentez/.test(x.soort) ? 'zilver' : 'goud', titel: x.titel || (x.soort === 'schaal' ? 'Kampioen, ' + K.C.divNaam(x.div || K.club.div || 1) : B[0] + (x.nr && x.soort !== 'super' ? ' ' + x.nr : '')) }; }
  /* je eigen club: na een beker staan de elf van de finale op het podium, na een titel je basis */
  function huldeEigen(x, na, b, verder, mis){
    var c = K.club, sch = K.scherm, toon = function(elf){ huldeOpen({ club: c, prijs: prijsVan(x), elf: elf && elf.length ? elf : null, kapitein: (c.specialisten || {}).aanvoerder, ontwerp: c.doek, verder: verder, vanzelf: !!mis }, na, b, mis, sch); };
    if (!x.wed) return toon();
    K.api('/wedstrijd?dag=' + encodeURIComponent(x.wed.dag) + '&div=' + (x.wed.div || 0) + '&m=' + x.wed.m).then(function(w){ toon(w && w.sim && w.eigen >= 0 ? elfUit(w, w.eigen, c) : null); }, function(){ toon(); });
  }
  /* de huldiging die nog op je wacht. De server zegt maar een keer ja. Een finale of laatste speelronde die je nog niet zag, gaat voor */
  /* nooit twee huldigingen achter elkaar: na een huldiging, ook die van de Lentebeker, wacht de volgende een half uur of tot een volgend bezoek */
  var huldeT = 0, HULDERUST = 30 * 60000;
  function huldeVanzelf(){
    var x = ((K.club && K.club.hulde) || [])[0]; if (!x || prBezig || Date.now() - Math.max(huldeT, (window.CBLENTE || {}).huldeT || 0) < HULDERUST || prMis > 2 || !prVrij() || document.querySelector('dialog[open]') || (x.soort === 'schaal' && K.spoiler('competitie')) || K.nietGezien(x.na || x.wed, (x.na || x).t)) return;
    prBezig = true; metDeel('hulde', function(ok){
      if (!ok || !prVrij()){ if (!ok) prMis++; prBezig = false; return; }
      huldeAf(x.id).then(function(j){ if (!j.hulde) prMis++; if (!j.mag || K.scherm === 'vragen' || K.scherm === 'wedstrijd'){ prBezig = false; return; } huldeEigen(x, function(){ prBezig = false; }, null, '', function(){ prBezig = false; }); }, function(){ prMis++; prBezig = false; });
    });
  }
  function huldeAf(id){ return K.api('/gehuldigd', { id: id }).then(function(j){ if (j.hulde) K.club.hulde = j.hulde; return j; }); }
  /* onder een finale die je helemaal zag: wie won, en de knop naar de huldiging. meteen (het digibord): de huldiging begint vanzelf */
  function naFinale(w, meteen, nog){
    if (nog && !nog()) return;   /* intussen kijkt de leerling naar iets anders */
    var s = w.sim.pens ? w.sim.pens.stand : w.sim.score, k = s[0] > s[1] ? 0 : 1, eigen = w.eigen === k && K.club && K.club.naam, c = eigen ? K.club : [w.thuis, w.uit][k], so = w.kerst ? 'kerst' : w.supercup ? 'super' : 'klassen', v = K.$('cbNaWed');
    if (c.bot) return;
    var start = function(b){
      var x = eigen && (K.club.hulde || []).filter(function(h){ return h.wed && h.wed.dag === w.dag; })[0];
      huldeOpen({ viert: x && x.id, club: c, prijs: prijsVan({ soort: so }), elf: elfUit(w, k, c), kapitein: eigen ? (K.club.specialisten || {}).aanvoerder : '', ontwerp: eigen ? K.club.doek : null, vanzelf: !b }, null, b);
    };
    if (v && !v.querySelector('.cb-naarhulde')){
      v.insertAdjacentHTML('afterbegin', '<div class="cb-kaart cb-naarhulde"><i aria-hidden="true">' + K.C.clubLogo(c, 56) + '</i><div><h3>' + (eigen ? 'Jullie winnen de ' : K.esc(c.naam) + ' wint de ') + PRIJS[so][0] + '</h3><button type="button" class="cb-knop cb-oker">Naar de huldiging</button></div></div>');
      v.querySelector('.cb-naarhulde button').addEventListener('click', function(){ start(this); });
    }
    if (meteen && !document.querySelector('.pd') && ![].some.call(document.querySelectorAll('dialog[open]'), function(){ return true; })) start(null);
  }
  window.CBDRIE = { kamerOpen: kamerOpen, huldeOpen: huldeOpen, huldeVanzelf: huldeVanzelf, naFinale: naFinale, terreinOpen: terreinOpen, doekOpen: doekOpen, busOpen: busOpen, elftalOpen: elftalOpen, doekKaartVerf: doekKaartVerf, nieuweSpeler: nieuweSpeler };
})();
