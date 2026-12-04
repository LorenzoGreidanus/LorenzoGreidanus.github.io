/* ============================================================================
   CLUBBAAS: de pagina van de voetbalmanager (clubbaas.html).
   Alles wat telt (munten, training, antwoorden, transfers, de wedstrijden) doet
   de server (server/clubbaas.js); deze pagina laat het zien en stuurt keuzes door.
   De regels, het shirt en het logo staan in clubbaas-data.js.

   Schermen (tabbladen): clubhuis, vragen, opstelling, wedstrijd, stand, transfers, club.
   Lokaal testen zonder Microsoft: clubbaas.html?test=naam (de server staat dat
   alleen op localhost toe).
   ============================================================================ */
(function(){
  'use strict';
  var C = window.CLUBBAAS, R = C.REGELS;
  var q = new URLSearchParams(location.search), TEST = /^[a-z0-9]{1,20}$/.test(q.get('test') || '') ? q.get('test') : '';
  var $ = function(id){ return document.getElementById(id); };
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(pad, body){
    var u = '/api/clubbaas' + pad;
    if (TEST) u += (u.indexOf('?') >= 0 ? '&' : '?') + 'test=' + TEST;
    var o = body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' };
    return fetch(u, o).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ j = j || {}; j._status = r.status; return j; }); })
      .catch(function(){ return { _status: 0, fout: 'geen verbinding met de server' }; });
  }
  function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e){ return null; } }
  function duur(ms){
    ms = Math.max(0, ms); var s = Math.ceil(ms / 1000), d = Math.floor(s / 86400), u = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    if (d) return d + ' d' + (u ? ' ' + u + ' u' : '');
    if (u) return u + ' u' + (m ? ' ' + m + ' min' : '');
    if (m >= 10 || (m && !r)) return m + ' min';
    return m ? m + ' min ' + r + ' s' : r + ' s';
  }
  function munt(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  var MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  function tijdTekst(t){ var d = new Date(t); return ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()] + ' om ' + d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0'); }
  function melding(t){ var m = $('cbMelding'); m.textContent = t; m.hidden = !t; clearTimeout(melding.k); melding.k = setTimeout(function(){ m.hidden = true; }, 4000); }

  var club = null, liga = null, scherm = 'huis', klokVerschil = 0;
  function nu(){ return Date.now() + klokVerschil; }
  var VAKKEN = [['reken', 'Rekenen'], ['ned', 'Nederlands'], ['eng', 'Engels'], ['wis', 'Wiskunde'], ['ges', 'Geschiedenis'], ['aard', 'Aardrijkskunde'], ['bio', 'Biologie'], ['burg', 'Mens en maatschappij'], ['eco', 'Economie']];
  var NIVEAUS = [[1, 'vmbo-bb'], [2, 'vmbo-kgt'], [3, 'havo'], [4, 'vwo']];
  /* de echte positie van een speler: kort (LA) en voluit (linksachter) */
  function rol(s){ return C.rolVan(s); }
  /* een speler is keeper, verdediger, middenvelder of aanvaller (zijn linie) */
  var LINIE = { KEE: 'keeper', VER: 'verdediger', MID: 'middenvelder', AAN: 'aanvaller' }, LINIEVOLG = { KEE: 0, VER: 1, MID: 2, AAN: 3 };
  function linie(s){ return (C.ROLLEN[rol(s)] || [0, s.pos || 'MID'])[1]; }
  function rolTag(s){ var l = linie(s); return '<abbr title="' + LINIE[l] + '">' + l + '</abbr>'; }
  function volg(s){ return LINIEVOLG[linie(s)]; }
  /* gele kaarten van dit seizoen en een schorsing, als kaartjes */
  function kaartjes(s){
    var lg = s.legende ? ' <i class="cb-legendeteken" title="Legende">&#9733;</i>' : '';
    if (s.geschorst) return lg + ' <i class="cb-kaartje rood" title="Geschorst: speelt de volgende competitiewedstrijd niet"></i>';
    var g = ''; for (var i = 0; i < (s.geel || 0); i++) g += '<i class="cb-kaartje" title="' + s.geel + ' gele kaart' + (s.geel > 1 ? 'en' : '') + ' dit seizoen; bij ' + R.geelSchorsing + ' ben je een wedstrijd geschorst"></i>';
    return lg + (g ? ' ' + g : '');
  }
  /* de legende van vandaag: een kaart met wie het is, wat hij kost en hoe lang hij nog te koop is */
  function legendeKaart(groot){
    var l = liga && liga.legende;
    if (!l || l.geen) return '';
    var eind = (function(){ var d = new Date(nu()); d.setHours(24, 0, 0, 0); return d.getTime(); })();
    var mijn = club.spelers.some(function(s){ return s.naam === l.naam; }), te = club.munten < l.prijs, vol = club.spelers.length >= R.selectieMax(club.complex);
    var knop = l.verkocht ? '<p class="cb-klein" style="margin:0">' + (mijn ? 'Jij hebt ' + esc(l.naam) + ' gekocht!' : esc(l.naam) + ' is vandaag al gekocht door ' + esc(l.verkocht) + '.') + ' Morgen komt er een nieuwe legende.</p>' :
      '<button type="button" class="cb-knop cb-oker" data-legende="' + esc(l.id) + '"' + (te || vol ? ' disabled' : '') + '>' + (vol ? 'Selectie vol' : te ? 'Nog ' + munt(l.prijs - club.munten) + ' munten nodig' : 'Kopen · ' + munt(l.prijs)) + '</button>';
    return '<div class="cb-kaart cb-legende' + (groot ? ' groot' : '') + '"><div class="cb-rij"><h3><i class="cb-legendeteken">&#9733;</i> Legende van vandaag</h3>' + (l.verkocht ? '' : '<span class="cb-klein">nog <b data-eind="' + eind + '">' + duur(eind - nu()) + '</b></span>') + '</div>' +
      '<div class="cb-legende-wie">' + gezicht(l.naam, groot ? 54 : 40, l.pos) + '<div><b>' + esc(l.naam) + '</b><span class="cb-klein">' + LINIE[l.pos] + ' · kwaliteit ' + l.kw + '</span></div></div>' +
      (groot ? '<p class="cb-klein" style="margin:0">Elke dag is een andere legende een dag lang te koop, voor de hele liga, ook buiten de transferperiode. Wie hem het eerst koopt, heeft hem.</p>' : '') + knop + '</div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-legende]'); if (!b || b.disabled) return;
    if (!confirm('Wil je deze legende kopen voor ' + munt(liga.legende.prijs) + ' munten?')) return;
    b.disabled = true;
    api('/legende', { id: b.getAttribute('data-legende') }).then(function(j){
      if (j.club){ club = j.club; if (j.liga) liga = j.liga; opst = null; tekenBalk(); naar(scherm, 'stil'); melding(liga.legende.naam + ' speelt nu bij jouw club!'); }
      else { melding(j.fout || 'Dat lukte niet.'); laad(); }
    });
  });
  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  function dagKort(t){ var d = new Date(t); return DAGKORT[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()].slice(0, 3); }
  function uurTekst(t){ var d = new Date(t); return d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0'); }
  function watTekst(wat){ var m = /^tr\.(\w+)$/.exec(wat); if (m){ var t = C.TRAINING.filter(function(x){ return x.id === m[1]; })[0]; return 'Training ' + (t ? t.naam.toLowerCase() : m[1]); } return wat === 'complex' ? 'Trainingscomplex' : wat === 'stadion' ? 'Stadion' : wat; }
  function gezicht(naam, maat, pos){ return '<span class="cb-gz" style="--ring:' + (C.POSKLEUR[pos] || '#83A5F2') + '">' + (window.AVATAR ? AVATAR.svg(naam, maat) : '') + '</span>'; }
  function fitKleur(f){ return f >= 80 ? '#83A5F2' : f >= 60 ? '#EA9836' : '#F26749'; }
  function fitBalk(f){ return '<span class="cb-fit" title="fit ' + f + '%"><i style="width:' + f + '%;background:' + fitKleur(f) + '"></i></span>'; }
  function logo(c, maat, label){ return C.logoSvg(c.logo, c.k1, c.k2, maat, label ? esc(label) : '', c.vorm, c.letters); }
  function speler(id){ return club.spelers.filter(function(s){ return s.id === id; })[0] || null; }
  function selectieFit(){ var b = club.basis.map(speler).filter(Boolean); return b.length ? Math.round(b.reduce(function(a, s){ return a + s.fit; }, 0) / b.length) : 100; }

  /* ---------- tabbladen ---------- */
  var SCHERMEN = [['huis', 'Clubhuis'], ['vragen', 'Vragen'], ['opstelling', 'Opstelling'], ['wedstrijd', 'Wedstrijd'], ['stand', 'Stand'], ['krant', 'Krant'], ['beker', 'Beker'], ['erelijst', 'Erelijst'], ['transfers', 'Transfers'], ['club', 'Club en tenue']];
  /* hoe fit een speler bij de volgende aftrap is (hij herstelt elk uur een beetje) */
  function fitAftrap(s){ var t = (liga && liga.volgende) || C.volgendeWedstrijd(nu()); return Math.min(100, Math.round((s.fit || 0) + Math.max(0, t - nu()) / 3600000 * R.herstel)); }
  /* problemen in de basis: geschorst of erg moe bij de aftrap */
  function basisZorgen(){
    var b = (club.basis || []).map(speler).filter(Boolean);
    return { geschorst: b.filter(function(s){ return s.geschorst; }), moe: b.filter(function(s){ return !s.geschorst && fitAftrap(s) < 50; }) };
  }
  /* ---------- 4: een stip bij een tab als daar iets nieuws is ---------- */
  function lsGetal(k){ return +(ls(k) || 0); }
  function tabStip(s){
    if (!club || !club.nieuws) return false;
    var l = liga || {};
    if (s === 'vragen') return (club.dag || 0) < R.dagMinimum;
    if (s === 'opstelling'){ var z = basisZorgen(); return z.geschorst.length + z.moe.length > 0; }
    if (s === 'wedstrijd') return !!(spoiler('competitie') || spoiler('beker'));
    if (s === 'stand') return !!(l.voorspel && l.voorspel.wedstrijden.length && !l.voorspel.wedstrijden.some(function(w){ return w.k; }));
    if (s === 'krant') return !!((l.krant || [])[0] && l.krant[0].t > lsGetal('cb-krant-t'));
    if (s === 'transfers') return !!(club.bod || club.nieuws.some(function(n){ return (n.s === 'overboden' || n.s === 'veiling' || n.s === 'veilvol') && n.t > lsGetal('cb-tr-t'); }));
    if (s === 'beker'){ var b = l.beker; return !!(b && b.ik && b.ik.tegen && b.volgende && b.volgende - nu() < 864e5 && lsGetal('cb-bk-t') < b.volgende - 864e5); }
    return false;
  }
  function tabs(){ $('cbTabs').innerHTML = SCHERMEN.map(function(s){ var stip = scherm !== s[0] && tabStip(s[0]); return '<button type="button" role="tab" data-s="' + s[0] + '" aria-selected="' + (scherm === s[0]) + '">' + s[1] + (stip ? '<i class="cb-tabstip" aria-label="nieuw"></i>' : '') + '</button>'; }).join(''); }
  function tabsInBeeld(sec){
    var nav = $('cbTabs'), a = nav.querySelector('[aria-selected="true"]');
    if (a && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += (a.getBoundingClientRect().left - nav.getBoundingClientRect().left) - (nav.clientWidth - a.offsetWidth) / 2;
    var s = $(sec); if (s && s.getBoundingClientRect().top < nav.offsetHeight) window.scrollTo(0, window.scrollY + s.getBoundingClientRect().top - nav.offsetHeight - 10);
  }
  function naar(s, extra){
    scherm = s; ls('cb-scherm', s);
    if (!club) return;   /* nog geen club geladen (of nog geen club gemaakt): niets te tekenen */
    if (s === 'krant') ls('cb-krant-t', String(Date.now()));
    if (s === 'transfers') ls('cb-tr-t', String(Date.now()));
    if (s === 'beker') ls('cb-bk-t', String(Date.now()));
    if (s !== 'wedstrijd') stopWedstrijd();
    tabs();
    SCHERMEN.forEach(function(x){ var el = $('cb-' + x[0]); if (el) el.hidden = x[0] !== s; });
    ({ huis: tekenHuis, vragen: tekenVragen, opstelling: tekenOpstelling, wedstrijd: tekenWedstrijd, stand: tekenStand, krant: tekenKrant, beker: tekenBeker, erelijst: tekenErelijst, transfers: tekenTransfers, club: tekenClub })[s](extra);
    tabsInBeeld('cb-' + s);
    var kop = $('cb-' + s) && $('cb-' + s).querySelector('h2'); if (kop && extra !== 'stil'){ kop.setAttribute('tabindex', '-1'); kop.focus({ preventScroll: true }); }
  }
  $('cbTabs').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if (b) naar(b.getAttribute('data-s')); });
  $('cbTabs').addEventListener('keydown', function(e){
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var i = SCHERMEN.findIndex(function(s){ return s[0] === scherm; }), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + SCHERMEN.length) % SCHERMEN.length;
    naar(SCHERMEN[j][0]); $('cbTabs').querySelector('[data-s="' + SCHERMEN[j][0] + '"]').focus();
  });
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-naar]'); if (b) naar(b.getAttribute('data-naar'), b.getAttribute('data-job') || undefined); });

  /* ---------- de balk bovenaan ---------- */
  function tekenBalk(){
    var f = selectieFit();
    $('cbBalk').innerHTML =
      '<div class="cb-club">' + metSterren(logo(club, 40), titelsVan(club), 11) + '<div><span class="cb-hand">jouw club</span><b>' + esc(club.naam) + '</b></div></div>' +
      '<div class="cb-tel cb-munt"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#EA9836"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0B1029" stroke-width="2"/></svg><div><b>' + munt(club.munten) + '</b><span>munten</span></div></div>' +
      '<div class="cb-tel cb-fitbalk" title="Hoe fit je basiself gemiddeld is. Na een wedstrijd herstellen spelers elk uur een beetje."><div><span>Fitheid basiself</span><b>' + f + '%</b></div><div class="cb-meter"><i style="width:' + f + '%;background:' + fitKleur(f) + '"></i></div></div>' +
      '<button type="button" class="cb-knop cb-koraal" data-naar="vragen">Vragen beantwoorden</button>';
  }

  /* ---------- clubhuis ---------- */
  function pips(n, max){ var s = ''; for (var i = 1; i <= 10; i++) s += '<i class="' + (i <= n ? 'aan' : i <= max ? '' : 'dicht') + '"></i>'; return '<span class="cb-pips" aria-label="niveau ' + n + ' van 10">' + s + '</span>'; }
  function upgradeKnop(wat, huidig){
    var bezig = club.jobs.filter(function(j){ return j.wat === wat; })[0];
    if (bezig) return '<span class="cb-bezig">' + (/^tr\./.test(wat) ? 'wordt getraind' : 'wordt gebouwd') + ': <span data-eind="' + bezig.eind + '">' + duur(bezig.eind - nu()) + '</span></span>';
    var bouw = wat === 'complex' || wat === 'stadion', naar = huidig + 1, max = wat === 'complex' ? R.complexMax : wat === 'stadion' ? R.stadionMax : R.maxTraining(club.complex);
    if (naar > max) return '<span class="cb-klein">' + (bouw || max >= 10 ? 'hoogste niveau' : 'max bij complex ' + club.complex) + '</span>';
    var k = wat === 'complex' ? R.complex(naar) : wat === 'stadion' ? R.stadion(naar) : R.training(naar);
    var vol = bouw ? club.jobs.some(function(j){ return j.wat === 'complex' || j.wat === 'stadion'; }) : club.jobs.filter(function(j){ return /^tr\./.test(j.wat); }).length >= R.trainingen(club.complex);
    var arm = club.munten < k.munten;
    return '<button type="button" class="cb-knop cb-oker" data-up="' + wat + '"' + (vol || arm ? ' disabled' : '') + ' title="' + (vol ? (bouw ? 'Er wordt al gebouwd' : 'Alle trainingsvelden zijn bezet') : arm ? 'Niet genoeg munten' : '') + '">' + (bouw ? 'Niveau ' + naar : 'Naar ' + naar) + ' · ' + munt(k.munten) + ' · ' + duur(k.tijd) + '</button>';
  }
  /* het stadion in het clubhuis, isometrisch van opzij. Elk niveau bouwt erbij:
     1 een hoofdtribune, 2 een tweede tribune, 3 tribunes rondom, 4 daken erop, 5 hoger, lichtmasten en een scorebord. */
  function stadionSvg(n, c){
    var t1 = (c && c.k1) || '#F26749', t2 = (c && c.k2) || '#EA9836';
    n = Math.max(1, Math.min(5, n || 1));
    function p(x, y, z){ return (160 + (x - y) * 0.92).toFixed(1) + ',' + (74 + (x + y) * 0.46 - (z || 0) * 0.95).toFixed(1); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik){ return '<line x1="' + p(a[0], a[1], a[2]).split(',')[0] + '" y1="' + p(a[0], a[1], a[2]).split(',')[1] + '" x2="' + p(b[0], b[1], b[2]).split(',')[0] + '" y2="' + p(b[0], b[1], b[2]).split(',')[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"/>'; }
    function mix(a, b, f){ return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    /* een tribune langs een rand: van de binnenlijn (laag, bij het veld) schuin omhoog naar de buitenlijn */
    var S = isoSet(160, 74, 0.92, 0.95), reeks = (c && c.reeks) || { ong: 0 };
    function tribune(i1, i2, uit, hoog, dak, vol, eigen){
      var o1 = [i1[0] + uit[0], i1[1] + uit[1], hoog], o2 = [i2[0] + uit[0], i2[1] + uit[1], hoog], b1 = [i1[0], i1[1], 3], b2 = [i2[0], i2[1], 3];
      var s = vlak([[o1[0], o1[1], 0], [o2[0], o2[1], 0], o2, o1], '#0E1430');
      s += vlak([[i1[0], i1[1], 0], [o1[0], o1[1], 0], o1, b1], '#141B3E') + vlak([[i2[0], i2[1], 0], [o2[0], o2[1], 0], o2, b2], '#141B3E');
      s += vlak([b1, b2, o2, o1], '#2A3572');
      if (eigen) s += vlak([b1, b2, o2, o1], t1, ' opacity=".3"');
      /* rijen stoelen en het publiek in de clubkleuren */
      for (var r = 1; r < 7; r++){ var f = r / 7; s += lijn(mix(b1, o1, f), mix(b2, o2, f), '#151C42', 0.8); }
      for (var r2 = 0; r2 < 6; r2++) for (var k = 0; k < 22; k++){
        if (((r2 * 7 + k * 13) % 10) / 10 > vol) continue;
        var q = mix(mix(b1, o1, (r2 + 0.5) / 6.5), mix(b2, o2, (r2 + 0.5) / 6.5), (k + 0.5) / 22), xy = p(q[0], q[1], q[2]).split(',');
        s += '<circle cx="' + xy[0] + '" cy="' + (xy[1] - 0.8).toFixed(1) + '" r="1.05" fill="' + ((r2 + k) % 3 ? t1 : t2) + '"/>';
      }
      if (eigen && c && c.naam){
        var L = Math.hypot(o1[1] - b1[1], o1[2] - b1[2]), ey = [(b1[0] - o1[0]) / L, (b1[1] - o1[1]) / L, (b1[2] - o1[2]) / L];
        s += S.tekst(o1, [1, 0, 0], ey, String(c.naam).toUpperCase(), (L * 0.36).toFixed(1), t2, ' x="' + (57.5 - o1[0]) + '" y="' + (L * 0.66).toFixed(1) + '" text-anchor="middle" letter-spacing="1" opacity=".9" stroke="#0B1029" stroke-width=".35" paint-order="stroke"');
        /* 4. een spandoek als je vijf wedstrijden ongeslagen bent */
        if (reeks.ong >= 5){
          var sw = reeks.ong + ' ONGESLAGEN', a0 = [2, o1[1] + ey[1] * L * 0.74, o1[2] + ey[2] * L * 0.74], a1 = [46, a0[1], a0[2]], a2 = [46, o1[1] + ey[1] * L * 0.97, o1[2] + ey[2] * L * 0.97], a3 = [2, a2[1], a2[2]];
          s += vlak([a0, a1, a2, a3], t2, ' stroke="#0B1029" stroke-width=".4"') + S.tekst(a0, [1, 0, 0], ey, sw, Math.min(L * 0.17, 40 / (sw.length * 0.66)).toFixed(1), t1, ' x="22" y="' + (L * 0.175).toFixed(1) + '" text-anchor="middle" font-weight="700"');
        }
      }
      s += vlak([[i1[0], i1[1], 0], [i2[0], i2[1], 0], b2, b1], '#1B2452');
      if (dak){
        var d1 = mix(o1, b1, 0.75), d2 = mix(o2, b2, 0.75);
        s += lijn([d1[0], d1[1], 0], [d1[0], d1[1], hoog + 6], '#0B1029', 1.2) + lijn([d2[0], d2[1], 0], [d2[0], d2[1], hoog + 6], '#0B1029', 1.2);
        s += vlak([[o1[0], o1[1], hoog + 6], [o2[0], o2[1], hoog + 6], [d2[0], d2[1], hoog + 6], [d1[0], d1[1], hoog + 6]], '#E3E8F7', ' opacity=".88"');
        s += lijn([d1[0], d1[1], hoog + 6], [d2[0], d2[1], hoog + 6], '#FBF6F1', 1.2);
      }
      /* 4. vlaggen op de bovenrand als je drie wedstrijden ongeslagen bent */
      if (reeks.ong >= 3) for (var v = 0; v <= 4; v++){
        var vq = mix(o1, o2, (v + 0.5) / 5.2), top = [vq[0], vq[1], vq[2] + 9], tp = S.xy(top[0], top[1], top[2]);
        s += lijn(vq, top, '#A9B4D6', 0.7) + '<polygon points="' + tp[0] + ',' + tp[1] + ' ' + (tp[0] + 8) + ',' + (tp[1] + 2.5) + ' ' + tp[0] + ',' + (tp[1] + 5) + '" fill="' + (v % 2 ? t2 : t1) + '" stroke="#0B1029" stroke-width=".4"/>';
      }
      return s;
    }
    var hoog = n >= 5 ? 24 : n >= 4 ? 17 : 13, dak = n >= 4, vol = [0, .45, .6, .72, .85, .97][n];
    var s = '<svg viewBox="0 0 320 214" role="img" aria-label="Je stadion, niveau ' + n + ': ' + esc(R.tribune(n)) + '">';
    /* de grond en het veld met maaibanen en lijnen */
    s += vlak([[-26, -26, 0], [131, -26, 0], [131, 94, 0], [-26, 94, 0]], 'rgba(251,246,241,.05)');
    s += vlak([[-4, -4, 0], [109, -4, 0], [109, 72, 0], [-4, 72, 0]], '#1A44B8');
    for (var b = 0; b < 10; b++) s += vlak([[b * 10.5, 0, 0], [b * 10.5 + 10.5, 0, 0], [b * 10.5 + 10.5, 68, 0], [b * 10.5, 68, 0]], b % 2 ? '#1F4CC8' : '#2353D6');
    var wit = 'rgba(238,242,255,.85)';
    s += lijn([0, 0, 0], [105, 0, 0], wit) + lijn([105, 0, 0], [105, 68, 0], wit) + lijn([105, 68, 0], [0, 68, 0], wit) + lijn([0, 68, 0], [0, 0, 0], wit) + lijn([52.5, 0, 0], [52.5, 68, 0], wit);
    s += lijn([0, 14, 0], [16.5, 14, 0], wit) + lijn([16.5, 14, 0], [16.5, 54, 0], wit) + lijn([16.5, 54, 0], [0, 54, 0], wit) + lijn([105, 14, 0], [88.5, 14, 0], wit) + lijn([88.5, 14, 0], [88.5, 54, 0], wit) + lijn([88.5, 54, 0], [105, 54, 0], wit);
    var cirkel = []; for (var a = 0; a <= 24; a++) cirkel.push(p(52.5 + Math.cos(a / 24 * Math.PI * 2) * 9.15, 34 + Math.sin(a / 24 * Math.PI * 2) * 9.15, 0));
    s += '<polyline points="' + cirkel.join(' ') + '" fill="none" stroke="' + wit + '" stroke-width="1"/>';
    s += lijn([0, 30.5, 0], [0, 30.5, 4], '#FBF6F1', 1.2) + lijn([0, 37.5, 0], [0, 37.5, 4], '#FBF6F1', 1.2) + lijn([0, 30.5, 4], [0, 37.5, 4], '#FBF6F1', 1.2);
    s += lijn([105, 30.5, 0], [105, 30.5, 4], '#FBF6F1', 1.2) + lijn([105, 37.5, 0], [105, 37.5, 4], '#FBF6F1', 1.2) + lijn([105, 30.5, 4], [105, 37.5, 4], '#FBF6F1', 1.2);
    /* de achterste tribunes eerst: de hoofdtribune (noord) en vanaf niveau 2 de linker (west) */
    var H0 = hoog + (n >= 5 ? 6 : 2);
    s += tribune([-5, -6], [110, -6], [0, -18], H0, dak, vol, true);
    /* 6. de stadionnaam op het dak (of op een bord bovenop de tribune) */
    if (c && c.stadionNaam){
      if (dak) s += S.tekst([52.5, -24, H0 + 6], [1, 0, 0], [0, 1, 0], String(c.stadionNaam).toUpperCase(), 6.5, '#14224C', ' y="9.4" text-anchor="middle" letter-spacing="1.5" opacity=".85"');
      else s += lijn([30, -24, H0], [30, -24, H0 + 5], '#A9B4D6', 0.8) + lijn([75, -24, H0], [75, -24, H0 + 5], '#A9B4D6', 0.8) + vlak([[26, -24, H0 + 4], [79, -24, H0 + 4], [79, -24, H0 + 8], [26, -24, H0 + 8]], '#0B1029') + S.tekst([52.5, -24, H0 + 8], [1, 0, 0], [0, 0, -1], String(c.stadionNaam).toUpperCase(), 2.6, '#FBF6F1', ' y="2.9" text-anchor="middle" letter-spacing=".6"');
    }
    /* 6. reclameborden langs het veld met je sponsor */
    var reclame = (c && c.sponsor) || (c && c.naam) || 'Clubbaas';
    s += vlak([[0, -2.6, 0], [105, -2.6, 0], [105, -2.6, 2.3], [0, -2.6, 2.3]], '#0B1029');
    for (var rb = 0; rb < 3; rb++) s += S.tekst([rb * 35, -2.6, 2.3], [1, 0, 0], [0, 0, -1], String(reclame).toUpperCase(), 1.7, rb % 2 ? '#FBF6F1' : t1, ' x="17.5" y="1.75" text-anchor="middle"');
    if (n >= 2) s += tribune([-6, 73], [-6, -5], [-18, 0], hoog, dak, vol);
    if (n >= 2){ s += vlak([[-2.6, 0, 0], [-2.6, 68, 0], [-2.6, 68, 2.3], [-2.6, 0, 2.3]], '#0B1029'); for (var rw = 0; rw < 2; rw++) s += S.tekst([-2.6, rw * 34 + 34, 2.3], [0, -1, 0], [0, 0, -1], String(reclame).toUpperCase(), 1.7, rw % 2 ? t1 : '#FBF6F1', ' x="17" y="1.75" text-anchor="middle"'); }
    else s += vlak([[-6, 8, 0], [-14, 8, 0], [-14, 60, 0], [-6, 60, 0]], 'rgba(251,246,241,.08)');
    /* vanaf niveau 3 rondom: de voorste twee lager, zodat je het veld blijft zien */
    if (n >= 3){ s += tribune([111, -5], [111, 73], [14, 0], Math.round(hoog * 0.55), dak, vol); s += tribune([110, 74], [-5, 74], [0, 14], Math.round(hoog * 0.55), dak, vol); }
    /* niveau 5: een scorebord en lichtmasten in de vier hoeken */
    if (n >= 5){
      s += vlak([[30, -27, hoog + 16], [75, -27, hoog + 16], [75, -27, hoog + 30], [30, -27, hoog + 30]], '#0B1029') + vlak([[33, -27, hoog + 18], [72, -27, hoog + 18], [72, -27, hoog + 28], [33, -27, hoog + 28]], t1, ' opacity=".9"');
      [[-22, -22], [127, -22], [127, 90], [-22, 90]].forEach(function(m){
        s += lijn([m[0], m[1], 0], [m[0], m[1], 50], '#A9B4D6', 1.4);
        var xy = p(m[0], m[1], 52).split(',');
        s += '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="9" fill="#FBF6F1" opacity=".16"/><rect x="' + (xy[0] - 5) + '" y="' + (xy[1] - 3) + '" width="10" height="5" rx="1" fill="#FBF6F1"/>';
      });
    }
    return s + '</svg>';
  }
  /* ---------- tekeningen die meegroeien (v522) ----------
     Een kleine isometrische tekenset: dezelfde blik als het stadion en het complex. */
  function isoSet(ox, oy, sc, zs){
    function p(x, y, z){ return (ox + (x - y) * sc).toFixed(1) + ',' + (oy + (x + y) * sc * 0.5 - (z || 0) * (zs || sc)).toFixed(1); }
    function xy(x, y, z){ return p(x, y, z).split(',').map(Number); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik, extra){ var A = xy(a[0], a[1], a[2]), B = xy(b[0], b[1], b[2]); return '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"' + (extra || '') + '/>'; }
    function blok(x0, y0, x1, y1, h, kl, z0){
      kl = kl || {}; z0 = z0 || 0;
      return vlak([[x0, y1, z0], [x1, y1, z0], [x1, y1, z0 + h], [x0, y1, z0 + h]], kl.voor || '#1B2452') + vlak([[x1, y0, z0], [x1, y1, z0], [x1, y1, z0 + h], [x1, y0, z0 + h]], kl.zij || '#141B3E') + vlak([[x0, y0, z0 + h], [x1, y0, z0 + h], [x1, y1, z0 + h], [x0, y1, z0 + h]], kl.dak || '#2A3572');
    }
    /* tekst op een vlak: oorsprong o, ex de richting van de regel, ey omlaag; maten in wereldeenheden */
    function tekst(o, ex, ey, woord, maat, kleur, extra){
      var A = xy(o[0], o[1], o[2]), X = xy(o[0] + ex[0], o[1] + ex[1], o[2] + ex[2]), Y = xy(o[0] + ey[0], o[1] + ey[1], o[2] + ey[2]);
      return '<text transform="matrix(' + [X[0] - A[0], X[1] - A[1], Y[0] - A[0], Y[1] - A[1], A[0], A[1]].map(function(v){ return v.toFixed(3); }).join(' ') + ')" font-family="Poppins,sans-serif" font-weight="700" font-size="' + maat + '" fill="' + kleur + '"' + (extra || '') + '>' + esc(woord) + '</text>';
    }
    function pion(x, y){ var c = xy(x, y, 0); return '<polygon points="' + c[0] + ',' + (c[1] - 3.2) + ' ' + (c[0] - 1.5) + ',' + c[1] + ' ' + (c[0] + 1.5) + ',' + c[1] + '" fill="#EA9836"/>'; }
    function bal(x, y, z){ var c = xy(x, y, z || 0); return '<circle cx="' + c[0] + '" cy="' + (c[1] - 1.2) + '" r="1.4" fill="#FBF6F1"/>'; }
    function gras(x0, y0, x1, y1){ var s = vlak([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], '#1A44B8'), w = (x1 - x0) / 4; for (var i = 0; i < 4; i++) s += vlak([[x0 + i * w, y0, 0], [x0 + i * w + w, y0, 0], [x0 + i * w + w, y1, 0], [x0 + i * w, y1, 0]], i % 2 ? '#1F4CC8' : '#2353D6'); return s; }
    return { p: p, xy: xy, vlak: vlak, lijn: lijn, blok: blok, tekst: tekst, pion: pion, bal: bal, gras: gras };
  }
  /* 1. de vijf trainingen als plekken op het complex; stap 1 tot 5 per twee trainingsniveaus */
  function stationSvg(id, n){
    var T = Math.max(1, Math.min(5, Math.ceil((n || 1) / 2))), I = isoSet(68, 26, 1.95), s = '<svg viewBox="0 0 160 96" role="img" aria-label="Trainingsplek ' + esc(id) + ', niveau ' + (n || 1) + '">';
    s += I.vlak([[-2, -2, 0], [38, -2, 0], [38, 24, 0], [-2, 24, 0]], 'rgba(251,246,241,.06)');
    var wit = 'rgba(238,242,255,.85)';
    if (id === 'snelheid'){
      /* een atletiekbaan: elke stap een baan erbij, dan een ladder, horden en een tijdpoort */
      for (var b = 0; b < T; b++){ var y0 = 20 - (b + 1) * 3.6; s += I.vlak([[0, y0, 0], [36, y0, 0], [36, y0 + 3.4, 0], [0, y0 + 3.4, 0]], '#B8503A') + I.lijn([0, y0, 0], [36, y0, 0], wit, 0.6); }
      s += I.lijn([0, 20, 0], [36, 20, 0], wit, 0.6);
      if (T >= 2) for (var r = 0; r < 7; r++) s += I.lijn([4 + r * 2, 0.5, 0.2], [4 + r * 2, 3.5, 0.2], '#F2D649', 0.9);
      if (T >= 3) [12, 20, 28].forEach(function(x){ var y1 = 20 - 3.6 * Math.min(T, 2) + 0.4; s += I.lijn([x, y1, 0], [x, y1, 3], '#FBF6F1', 0.7) + I.lijn([x, y1 + 2.6, 0], [x, y1 + 2.6, 3], '#FBF6F1', 0.7) + I.lijn([x, y1, 3], [x, y1 + 2.6, 3], '#F26749', 1.3); });
      if (T >= 5) s += I.lijn([33, 20 - 3.6 * T, 0], [33, 20 - 3.6 * T, 9], '#A9B4D6', 1) + I.lijn([33, 20, 0], [33, 20, 9], '#A9B4D6', 1) + I.lijn([33, 20 - 3.6 * T, 9], [33, 20, 9], '#F2D649', 1.4);
      for (var k = 0; k < Math.min(T + 1, 4); k++) s += I.pion(2 + k * 3, 22.5);
    } else if (id === 'schieten'){
      /* een muur met doelwitten, daarna een doel, ballen, een balmachine en een scorebord */
      s += I.gras(0, 0, 36, 22) + I.blok(4, -1, 32, 1, 13, { voor: '#2A3572', zij: '#1B2452', dak: '#3A4A8E' });
      for (var d = 0; d < T; d++){ var c = I.xy(6.5 + d * 5.4, 1, 7 + (d % 2) * 2.5); s += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="3.4" ry="3.9" fill="#FBF6F1"/>' + '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="1.6" fill="#F26749"/>'; }
      if (T >= 2){ s += I.lijn([12, 12, 0], [12, 12, 6], '#FBF6F1', 1.1) + I.lijn([24, 12, 0], [24, 12, 6], '#FBF6F1', 1.1) + I.lijn([12, 12, 6], [24, 12, 6], '#FBF6F1', 1.1); }
      if (T >= 3) for (var q = 0; q < 6; q++) s += I.bal(28 + (q % 3) * 1.8, 18 + Math.floor(q / 3) * 1.8);
      if (T >= 4) s += I.blok(4, 16, 9, 20, 4, { voor: '#EA9836', zij: '#B8702A', dak: '#F2B566' });
      if (T >= 5){ s += I.blok(14, -1.6, 22, -1, 4, { voor: '#0B1029' }, 13); var sb = I.xy(18, -1, 15); s += '<text x="' + sb[0] + '" y="' + (sb[1] + 1.5) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="4" fill="#F2D649">9/10</text>'; }
    } else if (id === 'passen'){
      /* een vierkant voor positiespel met kaatsborden rondom */
      s += I.gras(0, 0, 36, 22);
      s += I.lijn([6, 3, 0], [30, 3, 0], wit, 0.6) + I.lijn([30, 3, 0], [30, 19, 0], wit, 0.6) + I.lijn([30, 19, 0], [6, 19, 0], wit, 0.6) + I.lijn([6, 19, 0], [6, 3, 0], wit, 0.6);
      var borden = [[6, 1, 12, 2], [24, 1, 30, 2], [31, 8, 32, 14], [12, 20, 18, 21], [3, 8, 4, 14]];
      for (var e = 0; e < T; e++){ var bd = borden[e]; s += I.blok(bd[0], bd[1], bd[2], bd[3], 3, { voor: '#83A5F2', zij: '#5C7CC8', dak: '#B9CCF7' }); }
      [[10, 7], [22, 7], [16, 11], [10, 15], [22, 15]].slice(0, 2 + T).forEach(function(q2){ s += I.pion(q2[0], q2[1]); });
      s += I.bal(17, 9) + (T >= 3 ? I.bal(12, 13) + I.bal(25, 12) : '');
    } else if (id === 'verdedigen'){
      /* tackledummy's in een rij, een slee om te duwen en tot slot een muur van poppen */
      s += I.gras(0, 0, 36, 22);
      for (var m = 0; m < T; m++){ var x = 6 + m * 6, y = 8 + (m % 2) * 4, a = I.xy(x, y, 0), b2 = I.xy(x, y, 7); s += '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="2.6" ry="1.3" fill="#0B1029" opacity=".45"/><rect x="' + (b2[0] - 2) + '" y="' + b2[1] + '" width="4" height="' + (a[1] - b2[1]) + '" rx="1.8" fill="#EA9836"/><rect x="' + (b2[0] - 2) + '" y="' + (b2[1] + 3) + '" width="4" height="1.6" fill="#14224C"/><circle cx="' + b2[0] + '" cy="' + b2[1] + '" r="2" fill="#F2B566"/>'; }
      if (T >= 4) s += I.blok(24, 15, 33, 18, 2, { voor: '#1B2452' }) + I.blok(30, 15, 33, 16, 5, { voor: '#F26749', zij: '#B8503A', dak: '#F48D74' }, 2);
      for (var k2 = 0; k2 < 3; k2++) s += I.pion(3 + k2 * 4, 19.5);
    } else {
      /* keepen: een doel met net, dan een ballenkanon, matten en een tweede doel */
      s += I.gras(0, 0, 36, 22);
      var g0 = 6, g1 = 6 + 8 + T * 2.4, gh = 4 + T * 0.6;
      if (T >= 2) for (var nx = g0; nx <= g1; nx += 1.6) s += I.lijn([nx, 2, gh], [nx, 5, 0], 'rgba(251,246,241,.35)', 0.4);
      s += I.lijn([g0, 5, 0], [g0, 5, gh], '#FBF6F1', 1.3) + I.lijn([g1, 5, 0], [g1, 5, gh], '#FBF6F1', 1.3) + I.lijn([g0, 5, gh], [g1, 5, gh], '#FBF6F1', 1.3);
      if (T >= 4) s += I.vlak([[g0 + 1, 7, 0.2], [g1 - 1, 7, 0.2], [g1 - 1, 11, 0.2], [g0 + 1, 11, 0.2]], '#83A5F2', ' opacity=".8"');
      var kp = I.xy((g0 + g1) / 2, 6.5, 0); s += '<rect x="' + (kp[0] - 1.8) + '" y="' + (kp[1] - 7) + '" width="3.6" height="6" rx="1.4" fill="#F2D649"/><circle cx="' + kp[0] + '" cy="' + (kp[1] - 8.4) + '" r="1.7" fill="#FBF6F1"/>';
      if (T >= 3) s += I.blok(26, 16, 31, 20, 3, { voor: '#1B2452' }) + I.lijn([28.5, 17, 3], [26, 13, 5], '#A9B4D6', 1.6) + I.bal(20, 12, 2);
      if (T >= 5) s += I.lijn([2, 18, 0], [2, 18, 3], '#FBF6F1', 0.9) + I.lijn([2, 22, 0], [2, 22, 3], '#FBF6F1', 0.9) + I.lijn([2, 18, 3], [2, 22, 3], '#FBF6F1', 0.9);
    }
    return s + '</svg>';
  }
  /* 2. de prijzenkast als vitrine: bekers, schalen en medailles op planken; vol = een plank erbij */
  function vitrineSvg(items){
    var perPlank = 5, planken = Math.max(2, Math.ceil(items.length / perPlank)), W = 300, H = 28 + planken * 52, s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Prijzenkast met ' + items.length + (items.length === 1 ? ' prijs' : ' prijzen') + '">';
    s += '<rect x="6" y="4" width="' + (W - 12) + '" height="' + (H - 8) + '" rx="10" fill="#0E1430" stroke="#D4A93A" stroke-width="2"/>';
    s += '<rect x="14" y="12" width="' + (W - 28) + '" height="' + (H - 24) + '" rx="6" fill="#151C42"/>';
    s += '<path d="M24 16 L60 16 L34 ' + (H - 16) + ' L20 ' + (H - 16) + 'Z" fill="#FBF6F1" opacity=".05"/>';
    for (var r = 0; r < planken; r++){ var py = 12 + (r + 1) * 52; s += '<rect x="14" y="' + (py - 4) + '" width="' + (W - 28) + '" height="5" fill="#2A3572"/><rect x="14" y="' + (py + 1) + '" width="' + (W - 28) + '" height="2" fill="#0B1029" opacity=".6"/>'; }
    items.forEach(function(it, i){
      var r2 = Math.floor(i / perPlank), k = i % perPlank, cx = 14 + (W - 28) * (k + 0.5) / perPlank, by = 12 + (r2 + 1) * 52 - 4, kl = it.kleur;
      var g = '<g><title>' + esc(it.titel) + '</title>';
      if (it.vorm === 'beker'){
        g += '<rect x="' + (cx - 9) + '" y="' + (by - 6) + '" width="18" height="6" rx="1" fill="#3A2A1E"/><rect x="' + (cx - 2) + '" y="' + (by - 14) + '" width="4" height="8" fill="' + kl + '"/>' +
          '<path d="M' + (cx - 11) + ' ' + (by - 36) + ' h22 c0 12 -5 20 -11 22 c-6 -2 -11 -10 -11 -22z" fill="' + kl + '"/>' +
          '<path d="M' + (cx - 11) + ' ' + (by - 32) + ' c-6 0 -6 8 1 9 M' + (cx + 11) + ' ' + (by - 32) + ' c6 0 6 8 -1 9" fill="none" stroke="' + kl + '" stroke-width="2"/>' +
          '<path d="M' + (cx - 7) + ' ' + (by - 33) + ' c0 6 2 11 4 13" fill="none" stroke="#FBF6F1" stroke-width="1.4" opacity=".5"/>';
      } else if (it.vorm === 'schaal'){
        g += '<rect x="' + (cx - 4) + '" y="' + (by - 8) + '" width="8" height="8" fill="#3A2A1E"/><ellipse cx="' + cx + '" cy="' + (by - 26) + '" rx="15" ry="17" fill="' + kl + '"/><ellipse cx="' + cx + '" cy="' + (by - 26) + '" rx="10" ry="11.5" fill="none" stroke="#FBF6F1" stroke-width="1.2" opacity=".45"/>' +
          '<path d="M' + cx + ' ' + (by - 32) + ' l1.8 3.6 4 .6 -2.9 2.8 .7 4 -3.6 -1.9 -3.6 1.9 .7 -4 -2.9 -2.8 4 -.6z" fill="#FBF6F1" opacity=".8"/>';
      } else {
        g += '<path d="M' + (cx - 5) + ' ' + (by - 40) + ' l5 12 5 -12" fill="none" stroke="#204ECF" stroke-width="4"/><circle cx="' + cx + '" cy="' + (by - 20) + '" r="9" fill="' + kl + '"/><circle cx="' + cx + '" cy="' + (by - 20) + '" r="5.5" fill="none" stroke="#FBF6F1" stroke-width="1" opacity=".5"/><rect x="' + (cx - 8) + '" y="' + (by - 6) + '" width="16" height="6" rx="1" fill="#3A2A1E"/>';
      }
      s += g + '</g>';
    });
    if (!items.length) s += '<text x="' + (W / 2) + '" y="' + (12 + 40) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-size="11" fill="#A9B4D6">Nog leeg</text>';
    return s + '</svg>';
  }
  function prijzen(){
    var uit = [];
    (club.bekers || []).forEach(function(x){ var p = PRIJS[x.soort || 'klassen'] || PRIJS.klassen; uit.push({ vorm: 'beker', kleur: x.plek ? PLEKKLEUR[x.plek] : '#D4A93A', titel: p[0] + (x.soort === 'super' ? '' : ' ' + (x.nr || '')) + (x.plek ? (x.plek === 2 ? ', tweede' : ', derde') : ', gewonnen') }); });
    (club.geschiedenis || []).forEach(function(g){ if (g.plek >= 1 && g.plek <= 3) uit.push({ vorm: g.plek === 1 ? 'schaal' : 'medaille', kleur: g.plek === 1 ? '#D4A93A' : PLEKKLEUR[g.plek], titel: (g.plek === 1 ? 'Kampioen' : g.plek === 2 ? 'Tweede' : 'Derde') + ' in seizoen ' + g.seizoen + (g.div ? ', ' + C.divNaam(g.div) : '') }); });
    return uit;
  }
  /* 3. de scoutkamer: een bureau met een map, dan een laptop, een tactiekbord, schermen en een wereldkaart */
  function scoutSvg(L){
    L = Math.max(1, Math.min(5, L || 1));
    var I = isoSet(73, 56, 2.25), s = '<svg viewBox="0 0 168 124" role="img" aria-label="Je scoutkamer, niveau ' + L + '">';
    s += I.vlak([[0, 0, 0], [34, 0, 0], [34, 24, 0], [0, 24, 0]], '#2A2440');
    s += I.vlak([[0, 0, 0], [0, 24, 0], [0, 24, 22], [0, 0, 22]], '#1B2452') + I.vlak([[0, 0, 0], [34, 0, 0], [34, 0, 22], [0, 0, 22]], '#141B3E');
    for (var v = 4; v < 34; v += 6) s += I.lijn([v, 0, 0], [v, 24, 0], 'rgba(251,246,241,.05)', 0.6);
    /* bureau, stoel en map */
    s += I.blok(10, 8, 26, 15, 6, { voor: '#5A3F2C', zij: '#46301F', dak: '#7A5A3F' }) + I.blok(16, 17, 20, 20, 3.5, { voor: '#14224C' }) + I.blok(16, 19.5, 20, 20, 4, { voor: '#14224C' }, 3.5);
    s += I.vlak([[12, 9, 6.1], [18, 9, 6.1], [18, 13, 6.1], [12, 13, 6.1]], '#F2D649') + I.lijn([13, 10, 6.2], [17, 12, 6.2], '#14224C', 0.5);
    if (L >= 2) s += I.vlak([[20, 9.5, 6.1], [25, 9.5, 6.1], [25, 13, 6.1], [20, 13, 6.1]], '#0B1029') + I.vlak([[20, 9.5, 6.1], [25, 9.5, 6.1], [25, 9.5, 10], [20, 9.5, 10]], '#83A5F2', ' opacity=".9"');
    if (L >= 3){ s += I.vlak([[6, 0, 8], [18, 0, 8], [18, 0, 17], [6, 0, 17]], '#FBF6F1'); s += I.tekst([7.5, 0, 15.5], [1, 0, 0], [0, 0, -1], 'X  O', 3.6, '#F26749'); s += I.lijn([9, 0, 11], [15, 0, 13], '#204ECF', 0.7); }
    if (L >= 4) [[3, 10], [9, 10], [3, 16], [9, 16]].forEach(function(q){ s += I.vlak([[0, q[0], q[1]], [0, q[0] + 5, q[1]], [0, q[0] + 5, q[1] - 4.5], [0, q[0], q[1] - 4.5]], '#204ECF') + I.vlak([[0, q[0] + 0.6, q[1] - 0.6], [0, q[0] + 4.4, q[1] - 0.6], [0, q[0] + 4.4, q[1] - 3.9], [0, q[0] + 0.6, q[1] - 3.9]], '#83A5F2', ' opacity=".7"'); });
    if (L >= 5){ s += I.vlak([[21, 0, 8], [32, 0, 8], [32, 0, 17], [21, 0, 17]], '#14224C') + I.vlak([[22, 0, 11], [25, 0, 10], [26, 0, 14], [23, 0, 15]], '#2A3572') + I.vlak([[27, 0, 9.5], [30, 0, 11], [30, 0, 15], [27.5, 0, 14]], '#2A3572'); [[23.5, 13], [28, 12], [29, 10.5], [24.5, 11]].forEach(function(q){ var c = I.xy(q[0], 0, q[1]); s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="1.3" fill="#F26749"/>'; }); }
    var lamp = I.xy(17, 11, 21); s += '<ellipse cx="' + lamp[0] + '" cy="' + (lamp[1] + 26) + '" rx="24" ry="10" fill="#F2D649" opacity=".07"/>';
    return s + '</svg>';
  }
  /* 5. sterren boven je logo: elke gewonnen beker en elk kampioenschap */
  function titelsVan(c){ return c && c.titels != null ? c.titels : ((c && c.bekers) || []).filter(function(x){ return !x.plek; }).length + ((c && c.geschiedenis) || []).filter(function(g){ return g.plek === 1; }).length; }
  function metSterren(html, n, maat){
    n = Math.min(5, n || 0); if (!n) return html;
    var st = ''; for (var i = 0; i < n; i++) st += '<svg viewBox="0 0 10 10" width="' + maat + '" height="' + maat + '" aria-hidden="true"><path d="M5 .5l1.4 2.9 3.1.4-2.3 2.2.6 3.1L5 7.6 2.2 9.1l.6-3.1L.5 3.8l3.1-.4z" fill="#D4A93A"/></svg>';
    return '<span class="cb-metster" title="' + n + (n === 1 ? ' titel' : ' titels') + '"><span class="cb-sterren">' + st + '</span>' + html + '</span>';
  }
  /* het trainingscomplex, isometrisch zoals het stadion. Elk niveau bouwt erbij:
     1 een veld en een kleedkamercontainer, 2 een tweede veld en een clubgebouw, 3 een krachthal en licht,
     4 een derde veld, een hek en een analysekamer, 5 een tweede verdieping met glas, vlag en lichtmasten.
     Op velden waar getraind wordt, staan spelers; tijdens de bouw staan er een kraan en de omtrek van wat erbij komt. */
  function complexSvg(n, c, bezig, bouwt){
    var t1 = (c && c.k1) || '#F26749', t2 = (c && c.k2) || '#FBF6F1';
    n = Math.max(1, Math.min(5, n || 1)); bezig = bezig || 0;
    function p(x, y, z){ return (136 + (x - y) * 1.36).toFixed(1) + ',' + (66 + (x + y) * 0.68 - (z || 0) * 1.3).toFixed(1); }
    function xy(x, y, z){ return p(x, y, z).split(',').map(Number); }
    function vlak(pts, kleur, extra){ return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="' + kleur + '"' + (extra || '') + '/>'; }
    function lijn(a, b, kleur, dik, extra){ var A = xy(a[0], a[1], a[2]), B = xy(b[0], b[1], b[2]); return '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + kleur + '" stroke-width="' + (dik || 1) + '" stroke-linecap="round"' + (extra || '') + '/>'; }
    /* een blok: achterkant valt weg, je ziet de bovenkant, de voorkant (y = y1) en de rechterkant (x = x1) */
    function blok(x0, y0, x1, y1, h, kl){
      kl = kl || {};
      return vlak([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]], kl.voor || '#1B2452') +
        vlak([[x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h]], kl.zij || '#141B3E') +
        vlak([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], kl.dak || '#2A3572');
    }
    /* ramen op de voorkant of de zijkant */
    function ramenVoor(x0, x1, y, z0, z1, aantal, kleur){ var s = '', w = (x1 - x0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x0 + i * w + w * 0.2, y, z0], [x0 + i * w + w * 0.8, y, z0], [x0 + i * w + w * 0.8, y, z1], [x0 + i * w + w * 0.2, y, z1]], kleur || '#83A5F2', ' opacity=".75"'); return s; }
    function ramenZij(y0, y1, x, z0, z1, aantal, kleur){ var s = '', w = (y1 - y0) / aantal; for (var i = 0; i < aantal; i++) s += vlak([[x, y0 + i * w + w * 0.2, z0], [x, y0 + i * w + w * 0.8, z0], [x, y0 + i * w + w * 0.8, z1], [x, y0 + i * w + w * 0.2, z1]], kleur || '#83A5F2', ' opacity=".6"'); return s; }
    /* een trainingsveld met maaibanen, lijnen, doeltjes en (als er getraind wordt) spelers en pionnen */
    function veld(x0, y0, x1, y1, actief, licht){
      var s = vlak([[x0 - 2, y0 - 2, 0], [x1 + 2, y0 - 2, 0], [x1 + 2, y1 + 2, 0], [x0 - 2, y1 + 2, 0]], '#1A44B8');
      var b = 6, w = (x1 - x0) / b;
      for (var i = 0; i < b; i++) s += vlak([[x0 + i * w, y0, 0], [x0 + i * w + w, y0, 0], [x0 + i * w + w, y1, 0], [x0 + i * w, y1, 0]], i % 2 ? '#1F4CC8' : '#2353D6');
      var wit = 'rgba(238,242,255,.85)', mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hy = (y1 - y0) * 0.2;
      s += lijn([x0, y0, 0], [x1, y0, 0], wit) + lijn([x1, y0, 0], [x1, y1, 0], wit) + lijn([x1, y1, 0], [x0, y1, 0], wit) + lijn([x0, y1, 0], [x0, y0, 0], wit) + lijn([mx, y0, 0], [mx, y1, 0], wit);
      var cirkel = []; for (var a = 0; a <= 20; a++) cirkel.push(p(mx + Math.cos(a / 20 * Math.PI * 2) * 4, my + Math.sin(a / 20 * Math.PI * 2) * 4, 0));
      s += '<polyline points="' + cirkel.join(' ') + '" fill="none" stroke="' + wit + '" stroke-width="1"/>';
      [x0, x1].forEach(function(gx){ s += lijn([gx, my - 3, 0], [gx, my - 3, 3], '#FBF6F1', 1.2) + lijn([gx, my + 3, 0], [gx, my + 3, 3], '#FBF6F1', 1.2) + lijn([gx, my - 3, 3], [gx, my + 3, 3], '#FBF6F1', 1.2); });
      if (licht) [[x0 - 2, y0 - 2], [x1 + 2, y0 - 2], [x1 + 2, y1 + 2], [x0 - 2, y1 + 2]].forEach(function(m){
        s += lijn([m[0], m[1], 0], [m[0], m[1], 22], '#A9B4D6', 1.1);
        var q = xy(m[0], m[1], 23); s += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="6" fill="#FBF6F1" opacity=".14"/><rect x="' + (q[0] - 3.5) + '" y="' + (q[1] - 2) + '" width="7" height="3.5" rx="1" fill="#FBF6F1"/>';
      });
      if (actief){
        /* pionnen in een slalom en spelers in de clubkleur */
        for (var k = 0; k < 5; k++){ var c2 = xy(x0 + (x1 - x0) * (0.18 + k * 0.08), my + (k % 2 ? hy : -hy) * 0.6, 0); s += '<polygon points="' + c2[0] + ',' + (c2[1] - 3) + ' ' + (c2[0] - 1.4) + ',' + c2[1] + ' ' + (c2[0] + 1.4) + ',' + c2[1] + '" fill="#EA9836"/>'; }
        [[0.3, 0.3], [0.42, 0.62], [0.6, 0.4], [0.7, 0.7], [0.8, 0.28], [0.55, 0.8]].forEach(function(q, j){
          var m = xy(x0 + (x1 - x0) * q[0], y0 + (y1 - y0) * q[1], 0);
          s += '<g class="cb-traint" style="animation-delay:' + (j * 0.17).toFixed(2) + 's"><ellipse cx="' + m[0] + '" cy="' + m[1] + '" rx="2.4" ry="1.1" fill="#0B1029" opacity=".45"/><rect x="' + (m[0] - 1.5) + '" y="' + (m[1] - 6) + '" width="3" height="5" rx="1.2" fill="' + (j % 3 ? t1 : t2) + '"/><circle cx="' + m[0] + '" cy="' + (m[1] - 7.4) + '" r="1.6" fill="#FBF6F1"/></g>';
        });
        var bal = xy(mx + 3, my + 2, 0); s += '<circle cx="' + bal[0] + '" cy="' + (bal[1] - 1) + '" r="1.3" fill="#FBF6F1"/>';
      }
      return s;
    }
    function boom(x, y){ var a = xy(x, y, 0), b = xy(x, y, 9); return '<ellipse cx="' + a[0] + '" cy="' + a[1] + '" rx="4" ry="2" fill="#0B1029" opacity=".4"/>' + lijn([x, y, 0], [x, y, 5], '#3A2A1E', 1.4) + '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5" fill="#2A3572"/><circle cx="' + (b[0] - 1.5) + '" cy="' + (b[1] - 1.5) + '" r="2.6" fill="#3B4A92"/>'; }
    function omtrek(x0, y0, x1, y1, h){ var pts = [[x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x1, y0, h], [x0, y0, h], [x0, y1, h]]; return '<polygon points="' + pts.map(function(q){ return p(q[0], q[1], q[2]); }).join(' ') + '" fill="rgba(234,152,54,.10)" stroke="#EA9836" stroke-width="1" stroke-dasharray="3 2"/>'; }
    function kraan(x, y){
      var s = lijn([x, y, 0], [x, y, 34], '#EA9836', 2) + lijn([x - 6, y, 34], [x + 22, y, 34], '#EA9836', 1.6) + lijn([x, y, 38], [x + 22, y, 34], '#EA9836', 0.8) + lijn([x, y, 38], [x - 6, y, 34], '#EA9836', 0.8);
      s += lijn([x + 16, y, 34], [x + 16, y, 22], '#A9B4D6', 0.7) + vlak([[x - 6, y - 1, 33], [x - 2, y - 1, 33], [x - 2, y + 1, 31], [x - 6, y + 1, 31]], '#1B2452');
      return s;
    }
    /* wat het volgende niveau erbij bouwt: de plek van de omtrek tijdens de bouw */
    var VOLGENDE = { 2: [0, 44, 30, 62, 12], 3: [36, 42, 52, 70, 15], 4: [60, 40, 108, 72, 2], 5: [0, 44, 30, 62, 22] };
    var s = '<svg viewBox="0 0 320 214" role="img" aria-label="Je trainingscomplex, niveau ' + n + '">';
    /* de grond met paden */
    s += vlak([[-12, -12, 0], [116, -12, 0], [116, 80, 0], [-12, 80, 0]], 'rgba(251,246,241,.05)');
    s += vlak([[52, -10, 0], [58, -10, 0], [58, 78, 0], [52, 78, 0]], 'rgba(251,246,241,.07)') + vlak([[-10, 36, 0], [114, 36, 0], [114, 40, 0], [-10, 40, 0]], 'rgba(251,246,241,.07)');
    /* de velden: achteraan eerst */
    s += veld(0, 0, 48, 32, bezig >= 1, n >= 3);
    if (n >= 2) s += veld(62, 0, 106, 32, bezig >= 2, n >= 3);
    else s += vlak([[62, 0, 0], [106, 0, 0], [106, 32, 0], [62, 32, 0]], 'rgba(251,246,241,.06)');
    /* niveau 4: een hek om het complex (achterkant) */
    if (n >= 4){ var hek = 'rgba(169,180,214,.55)'; for (var hx = -10; hx <= 114; hx += 6) s += lijn([hx, -12, 0], [hx, -12, 5], hek, 0.7); s += lijn([-12, -12, 5], [116, -12, 5], hek, 0.8); for (var hy2 = -12; hy2 <= 78; hy2 += 6) s += lijn([-12, hy2, 0], [-12, hy2, 5], hek, 0.7); s += lijn([-12, -12, 5], [-12, 80, 5], hek, 0.8); }
    if (n >= 4) s += veld(62, 44, 106, 72, bezig >= 3, n >= 5);
    /* het clubgebouw: eerst een container, vanaf 2 een gebouw, op 5 met een glazen verdieping en een vlag */
    if (n === 1) s += blok(2, 46, 18, 56, 7, { voor: t1, zij: '#141B3E', dak: '#2A3572' }) + vlak([[6, 56, 0], [10, 56, 0], [10, 56, 5], [6, 56, 5]], '#0B1029');
    else {
      s += blok(0, 44, 30, 62, 12) + ramenVoor(2, 22, 62, 4, 9, 4) + vlak([[24, 62, 0], [28, 62, 0], [28, 62, 8], [24, 62, 8]], '#0B1029') + ramenZij(46, 60, 30, 4, 9, 3);
      s += vlak([[0, 62, 10.5], [30, 62, 10.5], [30, 62, 12], [0, 62, 12]], t1);
      if (n >= 5){
        s += blok(2, 46, 28, 60, 22, { voor: '#2B3B7E', zij: '#1E2A63', dak: '#E3E8F7' });
        s += ramenVoor(3, 27, 60, 13, 20, 1, '#B9CCF7') + ramenZij(47, 59, 28, 13, 20, 1, '#B9CCF7');
        s += vlak([[2, 60, 20], [28, 60, 20], [28, 60, 22], [2, 60, 22]], t1);
        var vl = xy(4, 48, 22); s += lijn([4, 48, 22], [4, 48, 38], '#A9B4D6', 1) + '<polygon points="' + vl[0] + ',' + (vl[1] - 20) + ' ' + (vl[0] + 12) + ',' + (vl[1] - 17) + ' ' + vl[0] + ',' + (vl[1] - 14) + '" fill="' + t1 + '"/>';
      }
    }
    /* niveau 3: de krachthal, met een lichte dakrand */
    if (n >= 3){ s += blok(36, 42, 52, 70, 15, { dak: '#3A4A8E' }) + ramenZij(44, 68, 52, 6, 12, 4) + ramenVoor(38, 50, 70, 6, 12, 2); s += vlak([[36, 70, 13.5], [52, 70, 13.5], [52, 70, 15], [36, 70, 15]], t2, ' opacity=".9"'); }
    /* niveau 4: een analysekamer met een schotel */
    if (n >= 4){ s += blok(-10, 66, 8, 78, 8, { dak: '#2A3572' }) + ramenVoor(-8, 6, 78, 3, 6, 3); var sc = xy(-2, 72, 8); s += '<ellipse cx="' + sc[0] + '" cy="' + (sc[1] - 4) + '" rx="3.5" ry="2" fill="#E3E8F7"/>' + lijn([-2, 72, 8], [-2, 72, 10], '#A9B4D6', 1); }
    /* bomen langs de rand */
    [[112, 2], [112, 22], [-8, 2], [-8, 20], [20, 74]].forEach(function(b){ s += boom(b[0], b[1]); });
    if (bouwt && VOLGENDE[n + 1]){ var v = VOLGENDE[n + 1]; s += omtrek(v[0], v[1], v[2], v[3], v[4]) + kraan(v[2] + 4, v[1] - 2); }
    return s + '</svg>';
  }
  window.CBCOMPLEX = function(n, bezig, bouwt){ return complexSvg(n, club, bezig, bouwt); };
  window.CBPROEF = { sterren: metSterren, logo: logo, station: stationSvg, vitrine: vitrineSvg, scout: scoutSvg, stadion: stadionSvg };
  /* geen spoilers: een eigen wedstrijd die je nog niet hebt gekeken, verraadt nergens de uitslag */
  var GEZIEN = null;
  try { GEZIEN = JSON.parse(localStorage.getItem('cb-gezien') || 'null'); } catch (e){ GEZIEN = null; }
  function wedSleutel(n){ return n.s === 'oefen' ? 'oefen:' + n.sl : n.dag + '|' + n.div + '|' + n.m; }
  function telt(n){ return !!n && !!n.dag && (n.s === 'wedstrijd' || n.s === 'vrij' || (n.s === 'beker' && !n.walk)); }
  function bewaarGezien(){ try { localStorage.setItem('cb-gezien', JSON.stringify(GEZIEN.slice(-80))); } catch (e){} }
  function zetGezienStart(){ if (GEZIEN) return; GEZIEN = (club.nieuws || []).filter(telt).map(wedSleutel); bewaarGezien(); }
  function ongezien(n){ return (telt(n) || (!!n && n.s === 'oefen' && !!n.sl)) && !!GEZIEN && GEZIEN.indexOf(wedSleutel(n)) < 0 && nu() - (n.t || 0) < 5 * 864e5; }
  function markeer(sleutel){ if (GEZIEN && GEZIEN.indexOf(sleutel) < 0){ GEZIEN.push(sleutel); bewaarGezien(); } }
  function spoiler(soort){ return (club.nieuws || []).filter(function(n){ return ongezien(n) && n.s !== 'oefen' && (soort === 'beker' ? n.s === 'beker' : soort === 'competitie' ? n.s !== 'beker' : true); })[0]; }
  function muur(n, wat){
    return '<div class="cb-kaart cb-muur"><h2>Eerst kijken?</h2><p>Je hebt je ' + (n.s === 'beker' ? 'bekerwedstrijd' : 'wedstrijd') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ' nog niet gezien. ' + wat + ' verraadt de uitslag.</p>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-oker" data-kijk="' + esc(wedSleutel(n)) + '">De wedstrijd kijken</button><button type="button" class="cb-knop cb-rand" data-toon="' + esc(wedSleutel(n)) + '">Toch laten zien</button></div></div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-toon]'); if (!b) return;
    markeer(b.getAttribute('data-toon'));
    naar(scherm, 'stil');
  });
  function nietGezienRegel(n){
    if (n.s === 'oefen') return '<li>Je oefenwedstrijd tegen ' + esc(n.tegen) + ' is gespeeld. <button type="button" class="cb-link" data-kijk="oefen">Kijken</button></li>';
    return '<li>' + (n.s === 'beker' ? (n.playoff ? 'De ' + esc(n.rondeNaam.charAt(0).toLowerCase() + n.rondeNaam.slice(1)) : n.supercup ? 'De Supercup' : (n.kerst ? 'Kerstbeker, ' : 'Klassenbeker, ') + esc(n.rondeNaam)) : n.s === 'vrij' ? 'Vriendschappelijk in ronde ' + n.ronde : 'Speelronde ' + n.ronde) + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ' is gespeeld. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(n)) + '">Kijk hoe het afliep</button></li>';
  }
  function nieuwsRegel(n){
    if (ongezien(n)) return nietGezienRegel(n);
    if (n.s === 'wedstrijd') return '<li>' + (n.derby ? '<b class="cb-derbyteken">Derby</b> ' : '') + (n.u === 'w' ? 'Gewonnen' : n.u === 'g' ? 'Gelijk' : 'Verloren') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ': ' + (n.thuis ? n.voor + '-' + n.tegenGoals : n.tegenGoals + '-' + n.voor) + '.' + (n.mvdw ? ' Man van de wedstrijd: ' + esc(n.mvdw.naam) + ' (' + esc(n.mvdw.club) + ', ' + String(n.mvdw.cijfer).replace('.', ',') + ').' : '') + ' +' + n.munten + ' munten. <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|' + n.div + '|' + n.m + '">Terugkijken</button></li>';
    if (n.s === 'vrij') return '<li>Vrij in ronde ' + n.ronde + ': vriendschappelijk tegen ' + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + ' (telt niet mee). +' + n.munten + ' munten. <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|' + n.div + '|' + n.m + '">Terugkijken</button></li>';
    if (n.s === 'beker' && n.troost) return '<li>' + (n.kerst ? 'Kerstbeker' : 'Klassenbeker') + ', troostfinale: ' + (n.walk ? 'derde zonder te spelen' : (n.door ? 'gewonnen, je wordt derde' : 'verloren, je wordt vierde') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.plek === 3 ? ' Brons in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'beker' && n.playoff) return '<li>' + esc(n.rondeNaam) + ': ' + (n.walk ? 'gewonnen zonder te spelen' : (n.door ? 'gewonnen' : 'verloren') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.divNaar ? ' Volgend seizoen speel je in de ' + esc(C.divNaam(n.divNaar)) + '.' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'beker' && (n.kerst || n.supercup)) return '<li>' + (n.supercup ? 'Supercup' : 'Kerstbeker, ' + esc(n.rondeNaam)) + ': ' + (n.walk ? 'door zonder te spelen' : (n.u === 'w' ? (n.poule ? 'gewonnen' : 'gewonnen, door') : n.u === 'g' ? 'gelijk' : n.poule ? 'verloren' : 'verloren, eruit') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.winnaar ? (n.supercup ? ' Jij wint de Supercup!' : ' Je wint de Kerstbeker!') : n.plek === 2 ? ' Je wordt tweede: zilver in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'leesterug') return '<li>Alsnog uitbetaald: +' + munt(n.munten) + ' munten voor ' + n.n + (n.n === 1 ? ' goede leesvraag' : ' goede leesvragen') + ' in de krant. Leesvragen tellen niet meer mee voor je dagmaximum.</li>';
    if (n.s === 'kamp') return '<li>Trainingskamp: door ' + R.kampReeks + ' goede antwoorden op rij kreeg je hele selectie +' + n.fit + ' fitheid.</li>';
    if (n.s === 'gift') return '<li>Cadeau van de beheerder: ' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'prestatie') return '<li><i class="cb-legendeteken">&#9733;</i> Prestatie behaald: <b>' + esc(n.naam) + '</b>.</li>';
    if (n.s === 'svw') return '<li><i class="cb-legendeteken">&#9733;</i> ' + esc(n.naam) + ' is de speler van de week van je divisie (' + n.g + (n.g === 1 ? ' goal' : ' goals') + ', ' + n.a + (n.a === 1 ? ' assist' : ' assists') + '). Dat staat nu in je prijzenkast.</li>';
    if (n.s === 'voorspeld') return '<li>Voorspellingen ronde ' + n.ronde + ': ' + n.goed + ' van de ' + n.van + ' goed. +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'jeugd') return '<li>Uit je jeugdopleiding: ' + n.namen.map(esc).join(' en ') + ' ' + (n.namen.length === 1 ? 'komt' : 'komen') + ' bij de selectie. Laat ze spelen en beantwoord vragen goed, dan worden ze beter.</li>';
    if (n.s === 'talent') return '<li>' + (n.vraag ? 'Door je goede antwoorden groeit talent ' : 'Talent ') + esc(n.naam) + (n.klaar ? ' is uitgegroeid tot kwaliteit ' + n.kw + '.' : ' groeit: nu kwaliteit ' + n.kw + '.') + '</li>';
    if (n.s === 'aanvul') return '<li>Aangevuld: je krijgt ' + munt(n.munten) + ' munten, omdat je ' + (n.dagen === 1 ? 'een dag' : n.dagen + ' dagen') + ' minder dan ' + R.dagMinimum + ' munten verdiende met vragen. Zo raak je niet ver achter.</li>';
    if (n.s === 'overboden') return '<li>Overboden: ' + esc(n.door || 'een andere club') + ' biedt meer voor ' + esc(n.naam) + '. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'veiling') return '<li>Veiling gewonnen: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten. Hij staat in je selectie.</li>';
    if (n.s === 'veilvol') return '<li>Je won de veiling om ' + esc(n.naam) + ', maar je selectie was vol. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'beker') return '<li>Klassenbeker, ' + esc(n.rondeNaam) + ': ' + (n.walk ? 'door zonder te spelen' : (n.door ? 'door' : 'uitgeschakeld') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.winnaar ? ' Je wint de Klassenbeker!' : n.plek === 2 ? ' Je wordt tweede: zilver in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'oefen') return '<li>Oefenwedstrijd tegen ' + esc(n.tegen) + ': ' + n.voor + '-' + n.tegenGoals + ' (telt niet mee). <button type="button" class="cb-link" data-kijk="oefen">Terugkijken</button></li>';
    if (n.s === 'schorsing') return '<li><i class="cb-kaartje' + (n.rood ? ' rood' : '') + '"></i> ' + esc(n.naam) + (n.rood ? ' kreeg rood' : ' heeft ' + R.geelSchorsing + ' gele kaarten') + ' en is de volgende competitiewedstrijd geschorst.</li>';
    if (n.s === 'legende') return '<li><i class="cb-legendeteken">&#9733;</i> Legende gekocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    if (n.s === 'naamvast') return '<li>Je docent heeft je clubnaam veranderd in ' + esc(n.naam) + ' (eerst ' + esc(n.oud) + ').' + (n.vast === false ? '' : ' Deze naam staat vast.') + '</li>';
    if (n.s === 'beheer') return '<li>Je docent heeft de teksten van je club aangepast, zoals je stadionnaam, sponsor of rugnaam.</li>';
    if (n.s === 'naam') return '<li>Je club heet voortaan ' + esc(n.naam) + ' (eerst ' + esc(n.oud) + ').</li>';
    if (n.s === 'klaar') return '<li>Klaar: ' + esc(watTekst(n.wat)) + ' is nu niveau ' + n.naar + '.</li>';
    if (n.s === 'koop') return '<li>Gekocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    if (n.s === 'verkoop') return '<li>Verkocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    return '';
  }
  /* ---------- de Klassenbeker ---------- */
  function bekerIcoon(maat, kleur){ return '<svg viewBox="0 0 24 24" width="' + maat + '" height="' + maat + '" aria-hidden="true"><path d="M7 3h10v4a5 5 0 0 1-10 0z" fill="' + (kleur || '#EA9836') + '"/><path d="M7 5H4v1a3 3 0 0 0 3 3M17 5h3v1a3 3 0 0 1-3 3" fill="none" stroke="' + (kleur || '#EA9836') + '" stroke-width="1.6"/><path d="M11 12h2v4h-2z" fill="' + (kleur || '#EA9836') + '"/><path d="M8 17h8v3H8z" fill="' + (kleur || '#EA9836') + '"/></svg>'; }
  /* elke vrijdag om 12.00, tenzij de volgende ronde op een andere tijd is (C.BEKERANDERS) */
  function bekerTijd(){
    var dag = C.dagVan(C.volgendeBeker(Date.now())), a = (C.BEKERANDERS || {})[dag];
    return a ? 'vrijdag ' + (+dag.slice(8)) + ' ' + ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][+dag.slice(5, 7) - 1] + ' om ' + a[0] + '.' + String(a[1]).padStart(2, '0') + ', daarna elke vrijdag om 12.00' : 'elke vrijdag om 12.00';
  }
  function bekerStatus(b){
    var ik = b.ik || {};
    if (b.klaar) return (b.winnaar ? (b.winnaar.jij ? 'Jij hebt de Klassenbeker gewonnen!' : esc(b.winnaar.naam) + ' heeft de Klassenbeker gewonnen.') : 'De Klassenbeker is klaar.') + podium(b);
    if (!ik.mee) return 'Je club doet mee met de volgende Klassenbeker.';
    if (ik.uit) return 'Je bent uitgeschakeld in de ' + esc(ik.ronde) + '.';
    if (ik.vrij) return 'Je bent vrij in de ' + esc(ik.ronde) + ' en gaat zo door.';
    if (ik.tegen) return esc(ik.ronde.charAt(0).toUpperCase() + ik.ronde.slice(1)) + ' ' + (ik.thuis ? 'thuis tegen ' : 'uit bij ') + esc(ik.tegen.naam) + ', ' + tijdTekst(b.volgende) + '.';
    return 'Je wacht op je volgende tegenstander.';
  }
  /* wie tweede en derde werd, onder de winnaar */
  function podium(b){
    var t = b.tweede && !b.tweede.weg ? b.tweede : null, d = b.derde && !b.derde.weg ? b.derde : null;
    if (!t && !d) return '';
    return ' ' + (t ? (t.jij ? 'Jij bent tweede' : esc(t.naam) + ' is tweede') : '') + (t && d ? ', ' : '') + (d ? (d.jij ? (t ? 'jij bent derde' : 'Jij bent derde') : esc(d.naam) + ' is derde') : '') + '.';
  }
  var PLEKKLEUR = { 2: '#B9C3D3', 3: '#B87333' };
  var PRIJS = { klassen: ['Klassenbeker', '#EA9836'], kerst: ['Kerstbeker', '#F26749'], super: ['Supercup', '#83A5F2'] };
  /* prestaties: [id, naam, uitleg, teken op de medaille] */
  var PRESTATIES = [['zege', 'Eerste zege', 'Win je eerste competitiewedstrijd.', 'W'], ['nul', 'De nul gehouden', 'Speel een wedstrijd zonder tegengoal.', '0'],
    ['muur', 'De muur', 'Houd drie competitiewedstrijden op rij de nul.', '000'], ['hattrick', 'Hattrick', 'Een van je spelers scoort drie keer in een wedstrijd.', '3'],
    ['festijn', 'Doelpuntenfestijn', 'Scoor vijf keer of meer in een wedstrijd.', '5+'], ['reeks', 'Ongeslagen', 'Vijf competitiewedstrijden op rij niet verloren.', '5x'],
    ['derby', 'Derbywinnaar', 'Win een derby tegen je aartsrivaal.', 'D'], ['beker', 'Bekerwinnaar', 'Win een beker.', 'B'],
    ['svw', 'Speler van de week', 'Een van je spelers wordt speler van de week.', '★'], ['voorspeller', 'Helderziende', 'Voorspel een hele speelronde goed.', '1X2'],
    ['veiling', 'Hoogste bieder', 'Win een veiling op de transfermarkt.', 'V'], ['talent', 'Eigen kweek', 'Een talent uit je jeugdopleiding groeit tot zijn plafond.', 'J'],
    ['stadion', 'Groot stadion', 'Bouw je stadion uit tot niveau 5.', 'S'], ['vragen', 'Bolleboos', 'Geef 250 goede antwoorden.', '250'],
    ['kampioen', 'Kampioen', 'Word eerste van je divisie aan het eind van een seizoen.', '1']];
  function prestatieKaart(){
    var p = club.prestaties || {}, n = PRESTATIES.filter(function(x){ return p[x[0]]; }).length;
    return '<div class="cb-kaart cb-prestaties"><div class="cb-rij"><h3>Prestaties</h3><span class="cb-klein">' + n + ' van ' + PRESTATIES.length + '</span></div><ul class="cb-medailles">' +
      PRESTATIES.map(function(x){ var ja = !!p[x[0]]; return '<li class="' + (ja ? 'ja' : 'nee') + '" title="' + esc(x[1] + ': ' + x[2]) + '"><span class="cb-medaille">' + esc(x[3]) + '</span><b>' + esc(x[1]) + '</b>' + (ja ? '' : '<small>' + esc(x[2]) + '</small>') + '</li>'; }).join('') + '</ul></div>';
  }
  var PLAATSNAAM = { klassen: 'Klassenbeker', kerst: 'Kerstbeker', super: 'Supercup' };
  function recordsHtml(){
    var r = club.rec; if (!r) return '';
    var li = [];
    if (r.groot) li.push(['Grootste zege', r.groot.voor + '-' + r.groot.tegen + ' tegen ' + esc(r.groot.naam) + (r.groot.seizoen ? ' (seizoen ' + r.groot.seizoen + ')' : '')]);
    if (r.meeste && r.meeste.voor > 0) li.push(['Meeste goals in een wedstrijd', r.meeste.voor + ', tegen ' + esc(r.meeste.naam) + ' (' + r.meeste.voor + '-' + r.meeste.tegen + ')']);
    if (r.reeks > 1) li.push(['Langste zegereeks', r.reeks + ' competitiezeges op rij']);
    if (r.top && r.top.length) li.push(['Topscorers aller tijden', r.top.map(function(x){ return esc(x.naam) + ' (' + x.g + ')'; }).join(', ')]);
    return li.length ? '<dl class="cb-records">' + li.map(function(x){ return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>' : '';
  }
  /* de clubgeschiedenis op een lijn: oprichting, seizoenen, promotie en degradatie, prijzen en de duurste aankoop */
  function tijdlijnKaart(){
    var g = (club.geschiedenis || []).slice().sort(function(a, b){ return a.seizoen - b.seizoen; }), ev = [];
    var eerste = g.length ? g[0].seizoen : (club.seizoen || 1);
    ev.push({ s: eerste, o: 0, soort: 'start', kop: 'Opgericht', tekst: 'als ' + (g.length && g[0].naam ? g[0].naam : club.naam) + (club.gemaakt ? ', ' + datumKort(club.gemaakt) : '') });
    (club.svw || []).forEach(function(x){ ev.push({ s: x.seizoen || seizoenVan(x.t), o: 2, soort: 'svw', kop: 'Speler van de week', tekst: x.naam }); });
    if (club.duurste) ev.push({ s: club.duurste.seizoen || eerste, o: 3, soort: 'trf', kop: 'Duurste aankoop', tekst: club.duurste.naam + ' voor ' + munt(club.duurste.prijs) + ' munten' });
    (club.bekers || []).forEach(function(b){ ev.push({ s: b.seizoen || eerste, o: 4, soort: b.plek ? 'plek' : 'beker', kop: (PLAATSNAAM[b.soort] || 'Beker') + (b.plek ? ': ' + b.plek + 'e' : ' gewonnen'), tekst: b.plek ? (b.plek === 2 ? 'zilver' : 'brons') : 'een prijs in de kast' }); });
    g.forEach(function(x, i){
      ev.push({ s: x.seizoen, o: 5, soort: x.plek === 1 ? 'kampioen' : 'eind', kop: x.plek === 1 ? 'Kampioen!' : x.plek + 'e van ' + x.van, tekst: C.divNaam(x.div) + ', ' + x.p + ' punten' });
      var na = g[i + 1] ? g[i + 1].div : club.div;
      if (na && na < x.div) ev.push({ s: x.seizoen, o: 6, soort: 'op', kop: 'Promotie', tekst: 'naar de ' + C.divNaam(na) });
      if (na && na > x.div) ev.push({ s: x.seizoen, o: 6, soort: 'neer', kop: 'Degradatie', tekst: 'naar de ' + C.divNaam(na) });
    });
    ev.push({ s: club.seizoen || (ligaNu().seizoen || 1), o: 9, soort: 'nu', kop: 'Nu', tekst: C.divNaam(club.div || 1) });
    ev.sort(function(a, b){ return a.s - b.s || a.o - b.o; });
    var vorig = 0;
    var lijst = ev.map(function(e){
      var kop = e.s !== vorig ? '<span class="cb-tl-sz">Seizoen ' + e.s + '</span>' : ''; vorig = e.s;
      return '<li class="cb-tl-' + e.soort + (kop ? ' nieuw' : '') + '">' + kop + '<i aria-hidden="true">' + (TLTEKEN[e.soort] || '') + '</i><b>' + esc(e.kop) + '</b><small>' + esc(e.tekst) + '</small></li>';
    }).join('');
    return '<div class="cb-kaart cb-tijdlijn"><div class="cb-rij"><h3>Tijdlijn van ' + esc(club.naam) + '</h3><span class="cb-klein">' + ev.length + ' momenten</span></div><ol class="cb-tl">' + lijst + '</ol></div>';
  }
  var TLTEKEN = { start: '&#9733;', svw: '&#9733;', trf: '&euro;', beker: '&#127942;', plek: '&#9679;', kampioen: '&#127942;', eind: '&#9679;', op: '&#9650;', neer: '&#9660;', nu: '&#9679;' };
  function seizoenVan(){ return club.seizoen || 1; }
  function datumKort(t){ var d = new Date(t); return d.getDate() + ' ' + MAAND[d.getMonth()] + ' ' + d.getFullYear(); }
  function geschiedenisKaart(){
    var g = (club.geschiedenis || []).slice().reverse(), l = liga || {}, mij = (l.clubs || []).filter(function(x){ return x.jij; })[0], plek = (l.clubs || []).indexOf(mij) + 1, dit = club.dit;
    var top = dit ? Object.keys(dit.goals || {}).sort(function(a, b){ return dit.goals[b] - dit.goals[a]; })[0] : null;
    var nu = '<li class="nu"><b>Seizoen ' + (l.seizoen || club.seizoen || 1) + ' (bezig)</b><span>' + C.divNaam(l.div || club.div || 1) + (mij ? ', nu ' + plek + 'e met ' + mij.p + ' punten' : '') + '</span>' +
      (top ? '<span>Topscorer: ' + esc(top) + ' (' + dit.goals[top] + ')</span>' : '') + (dit && dit.groot ? '<span>Grootste zege: ' + dit.groot.voor + '-' + dit.groot.tegen + ' tegen ' + esc(dit.groot.naam) + '</span>' : '') + '</li>';
    var oud = g.map(function(x){
      return '<li><b>Seizoen ' + x.seizoen + (x.plek === 1 ? ' · kampioen' : '') + '</b><span>' + C.divNaam(x.div) + ': ' + x.plek + 'e van ' + x.van + ' met ' + x.p + ' punten (' + x.w + '-' + x.g + '-' + x.v + ', ' + x.dv + '-' + x.dt + ')</span>' +
        (x.topscorer ? '<span>Topscorer: ' + esc(x.topscorer.naam) + ' (' + x.topscorer.g + ')</span>' : '') + (x.groot ? '<span>Grootste zege: ' + x.groot.voor + '-' + x.groot.tegen + ' tegen ' + esc(x.groot.naam) + '</span>' : '') +
        (x.prijzen && x.prijzen.length ? '<span class="cb-gs-prijs">' + x.prijzen.map(function(s){ var d = String(s).split(':'); return esc((PLAATSNAAM[d[0]] || d[0]) + (d[1] ? ' (' + d[1] + 'e)' : '')); }).join(', ') + '</span>' : '') + (x.naam && x.naam !== club.naam ? '<small>als ' + esc(x.naam) + '</small>' : '') + '</li>';
    }).join('');
    var beste = g.length ? Math.min.apply(null, g.map(function(x){ return x.plek + (x.div - 1) * 100; })) : 0;
    return '<div class="cb-kaart cb-geschiedenis"><div class="cb-rij"><h3>Clubgeschiedenis</h3><span class="cb-klein">' + (g.length + 1) + (g.length ? ' seizoenen' : ' seizoen') + '</span></div>' +
      '<p class="cb-klein" style="margin:0">' + (club.goedTotaal || 0) + ' goede antwoorden · ' + (club.zeges || 0) + ' zeges · ' + (club.bekers || []).length + ' prijzen' + (beste ? ' · beste eindplek: ' + (beste % 100) + 'e in de ' + C.divNaam(Math.floor(beste / 100) + 1) : '') + '</p>' +
      '<ol class="cb-gs">' + nu + oud + '</ol></div>';
  }
  /* de persconferentie: na je laatste competitiewedstrijd een reactie bouwen uit drie vaste blokken */
  var persKeuze = null, persBewerk = false;
  var PERSVRAAG = ['Hoe voel je je?', 'Wat zeg je over de wedstrijd?', 'Hoe sluit je af?'];
  function persKaart(){
    var w = club && club.persWed, l = liga || {};
    if (!w || !l.ronde || w.ronde !== l.ronde) return '';
    var mijn = club.pers && club.pers.ronde === w.ronde && club.pers.div === l.div ? club.pers : null;
    var uitslag = (w.u === 'w' ? 'de zege' : w.u === 'g' ? 'het gelijkspel' : 'de nederlaag') + ' (' + w.voor + '-' + w.tegenGoals + ') ' + (w.thuis ? 'tegen ' : 'bij ') + esc(w.tegen);
    var kop = '<div class="cb-rij"><h3>Persconferentie</h3><span class="cb-klein">ronde ' + w.ronde + '</span></div>';
    if (mijn && !persBewerk) return '<div class="cb-kaart cb-pers" id="cbPers">' + kop + '<blockquote class="cb-pers-citaat">' + esc(mijn.zin) + '</blockquote>' +
      '<p class="cb-klein" style="margin:0">Je reactie op ' + uitslag + ' staat in de krant. <button type="button" class="cb-link" id="cbPersAnders">Andere reactie</button></p></div>';
    var keuze = persKeuze || (mijn ? mijn.keuze.slice() : [null, null, null]), delen = C.persDelen(w.u);
    var blok = delen.map(function(opties, i){
      return '<fieldset class="cb-pers-blok"><legend>' + (i + 1) + '. ' + PERSVRAAG[i] + '</legend><div class="cb-pers-opties">' + opties.map(function(z, n){
        return '<button type="button" class="cb-pers-optie" data-pers="' + i + ':' + n + '" aria-pressed="' + (keuze[i] === n) + '">' + esc(z.replace(/\{t\}/g, w.tegen)) + '</button>';
      }).join('') + '</div></fieldset>';
    }).join('');
    var zin = C.persZin(w.u, keuze, w.tegen);
    return '<div class="cb-kaart cb-pers" id="cbPers">' + kop + '<p class="cb-klein" style="margin:0 0 6px">De pers wil weten wat je vindt van ' + uitslag + '. Kies uit elk blok een zin; je reactie komt in de krant.</p>' + blok +
      '<blockquote class="cb-pers-citaat' + (zin ? '' : ' leeg') + '">' + (zin ? esc(zin) : 'Kies uit elk blok een zin.') + '</blockquote>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-koraal" id="cbPersStuur"' + (zin ? '' : ' disabled') + '>Naar de pers</button>' + (mijn ? '<button type="button" class="cb-link" id="cbPersTerug">annuleren</button>' : '') + '</div></div>';
  }
  function persKoppel(){
    var k = $('cbPers'); if (!k) return;
    var opnieuw = function(){ k.outerHTML = persKaart(); persKoppel(); };
    k.querySelectorAll('[data-pers]').forEach(function(b){ b.addEventListener('click', function(){
      var d = b.getAttribute('data-pers').split(':'), w = club.persWed, mijn = club.pers && club.pers.ronde === w.ronde ? club.pers : null;
      persKeuze = persKeuze || (mijn ? mijn.keuze.slice() : [null, null, null]); persKeuze[+d[0]] = +d[1]; opnieuw();
      var nieuw = $('cbPers') && $('cbPers').querySelector('[data-pers="' + d[0] + ':' + d[1] + '"]'); if (nieuw) nieuw.focus();
    }); });
    if ($('cbPersAnders')) $('cbPersAnders').addEventListener('click', function(){ persBewerk = true; opnieuw(); });
    if ($('cbPersTerug')) $('cbPersTerug').addEventListener('click', function(){ persBewerk = false; persKeuze = null; opnieuw(); });
    if ($('cbPersStuur')) $('cbPersStuur').addEventListener('click', function(){
      var kz = persKeuze || [], knop = $('cbPersStuur'); knop.disabled = true;
      api('/pers', { b: kz[0], k: kz[1], s: kz[2] }).then(function(j){
        if (!j || !j.ok){ knop.disabled = false; melding((j && j.fout) || 'Dat lukte niet.'); return; }
        if (j.club) club = j.club;
        persKeuze = null; persBewerk = false;
        if (liga){ var mijnNaam = club.naam, p = liga.pers && liga.pers.ronde === liga.ronde ? liga.pers : { ronde: liga.ronde, lijst: [] }; p.lijst = p.lijst.filter(function(x){ return x.naam !== mijnNaam; }).concat([{ naam: mijnNaam, zin: j.zin }]); liga.pers = p; }
        melding('Je reactie staat in de krant.');
        opnieuw();
      });
    });
  }
  /* supporters: hoeveel, wat de laatste wedstrijd deed, en of het stadion vol zit */
  function supportersHtml(t){
    var fans = t.fans || R.fansStart, vorig = t.fansVorig || fans, d = fans - vorig, plaatsen = R.plaatsen(t.stadion), toe = C.toeschouwers(fans, t.stadion);
    var vul = Math.min(100, Math.round(100 * toe / plaatsen));
    return '<div class="cb-fans"><div class="cb-rij"><b>' + munt(fans) + ' supporters</b>' + (d ? '<span class="cb-fans-d ' + (d > 0 ? 'op' : 'af') + '">' + (d > 0 ? '+' : '&minus;') + munt(Math.abs(d)) + ' na de laatste wedstrijd</span>' : '') + '</div>' +
      '<div class="cb-meter" role="img" aria-label="Tribune ' + vul + ' procent vol"><i style="width:' + vul + '%;background:' + (fans >= plaatsen ? '#F26749' : '#83A5F2') + '"></i></div>' +
      '<span class="cb-klein">' + (fans >= plaatsen ? 'Uitverkocht: er willen meer supporters komen dan er plaatsen zijn.' + (t.stadion < R.stadionMax ? ' Tijd voor een groter stadion?' : '') : 'Thuis zitten er ' + munt(toe) + ' toeschouwers op de tribune.') + ' Winnen trekt supporters, verliezen kost er een paar.</span></div>';
  }
  /* de erelijst: prijzenkast, clubrecords, geschiedenis en prestaties op een eigen plek */
  function recordsKaart(){
    var r = recordsHtml();
    return '<div class="cb-kaart cb-recordkaart"><div class="cb-rij"><h3>Clubrecords</h3><span class="cb-klein">over alle seizoenen</span></div>' +
      (r || '<p class="cb-klein" style="margin:0">Na je eerste competitiewedstrijd staan hier je records: je grootste zege, je langste zegereeks en je topscorers aller tijden.</p>') + '</div>';
  }
  function erelijstKaart(){
    var n = prijzen().length, p = club.prestaties || {}, np = PRESTATIES.filter(function(x){ return p[x[0]]; }).length, r = club.rec;
    return '<div class="cb-kaart"><div class="cb-rij"><h3>Erelijst</h3><button type="button" class="cb-link" data-naar="erelijst">bekijken</button></div>' +
      '<p class="cb-klein" style="margin:0">' + n + (n === 1 ? ' prijs' : ' prijzen') + ' in de kast · ' + np + ' van ' + PRESTATIES.length + ' prestaties' + (r && r.groot ? ' · grootste zege ' + r.groot.voor + '-' + r.groot.tegen : '') + '. Je prijzenkast, clubrecords en geschiedenis staan op de pagina Erelijst.</p></div>';
  }
  function tekenErelijst(){
    $('cb-erelijst').innerHTML = '<h2 class="sronly">Erelijst</h2>' + tijdlijnKaart() + '<div class="cb-erelijst"><section class="cb-kol" aria-label="Prijzen en records">' + prijzenkast() + recordsKaart() + '</section>' +
      '<section class="cb-kol" aria-label="Geschiedenis en prestaties">' + geschiedenisKaart() + prestatieKaart() + '</section></div>';
  }
  function prijzenkast(){
    var p = club.bekers || [], sv = club.svw || [];
    var alles = prijzen();
    return '<div class="cb-kaart cb-prijskast"><div class="cb-rij"><h3>Prijzenkast</h3><span class="cb-klein">' + alles.length + (alles.length === 1 ? ' prijs' : ' prijzen') + '</span></div><div class="cb-vitrine">' + vitrineSvg(alles) + '</div>' +
      (alles.length ? '<p class="cb-klein" style="margin:0">' + alles.map(function(x){ return esc(x.titel); }).join(' · ') + '</p>' : '<p class="cb-klein" style="margin:0">Win een beker of eindig in de top drie van je divisie: dan krijgt je prijs hier een plek.</p>') + (sv.length ? '<p class="cb-svw-kop">Speler van de week</p><ul class="cb-svw">' + sv.slice(-6).reverse().map(function(x){ return '<li><i class="cb-legendeteken">&#9733;</i> ' + esc(x.naam) + ' <small>' + x.g + 'g ' + x.a + 'a</small></li>'; }).join('') + '</ul>' : '') + (p.some(function(x){ return !x.plek; }) ? '<p class="cb-klein" style="margin:0">Elke gewonnen beker is een gouden ster op je shirt.</p>' : '') + '</div>';
  }
  function bekerKaart(){
    var b = liga && liga.beker, gewonnen = 0;
    if (!b) return '';
    return '<div class="cb-kaart cb-bekerkaart"><div class="cb-rij"><h3>' + bekerIcoon(20) + ' Klassenbeker</h3><button type="button" class="cb-link" data-naar="beker">schema</button></div>' +
      (b ? '<p class="cb-klein" style="margin:0">' + (spoiler('beker') ? 'Je bekerwedstrijd is gespeeld. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(spoiler('beker'))) + '">Kijk hoe het afliep</button>' : bekerStatus(b)) + '</p>' : '') +
      '</div>';
  }
  function bekerClub(c, kant, w){
    if (!c) return '<div class="cb-bk-club leeg"><span>vrij</span></div>';
    var wint = w.door === kant, score = w.s ? (kant === 'a' ? w.s[0] : w.s[1]) : '', pen = w.p ? (kant === 'a' ? w.p[0] : w.p[1]) : null;
    return '<div class="cb-bk-club' + (wint ? ' wint' : w.door ? ' eruit' : '') + (c.jij ? ' jij' : '') + '">' + (c.logo ? C.logoSvg(c.logo, c.k1, c.k2, 20, '', c.vorm, c.letters) : '<i class="cb-pr-stip"></i>') + '<b>' + esc(c.naam) + '</b>' +
      '<span class="cb-bk-score">' + score + (pen != null ? '<small>(' + pen + ')</small>' : '') + '</span></div>';
  }
  function troostBlok(w, volgende){
    if (!w) return '';
    var kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w) + bekerClub(w.b, 'b', w);
    return '<div class="cb-bk-troost"><p class="cb-bk-troostkop">Troostfinale (3e plek)</p>' + (kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: troostfinale, ' + esc((w.a || {}).naam) + ' tegen ' + esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + '">' + inhoud + '</button>' :
      '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + tijdTekst(volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">derde zonder te spelen</span>' : '') + '</div>') + '</div>';
  }
  function koKolommen(rondes, nog, volgende, troost){
    return rondes.map(function(r){
      return '<div class="cb-bk-ronde"><h3>' + esc(r.naam.charAt(0).toUpperCase() + r.naam.slice(1)) + '</h3><div class="cb-bk-lijst">' + r.wedstrijden.map(function(w){
        if (!w.b) return '<div class="cb-bk-wed vrij">' + bekerClub(w.a, 'a', w).replace('<span class="cb-bk-score"></span>', '<span class="cb-bk-score"><small>vrij, door</small></span>') + '</div>';
        var kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w) + bekerClub(w.b, 'b', w);
        return kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: ' + esc((w.a || {}).naam) + ' tegen ' + esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + (w.p ? ', strafschoppen ' + w.p[0] + '-' + w.p[1] : '') + '">' + inhoud + '</button>' :
          '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + tijdTekst(volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">door zonder te spelen</span>' : '') + '</div>';
      }).join('') + (r.wedstrijden.length === 1 && troost ? troostBlok(troost, volgende) : '') + '</div></div>';
    }).concat((nog || []).map(function(n, i){
      var aantal = Math.max(1, Math.pow(2, (nog.length - 1 - i))), naam = typeof n === 'string' ? n : n.naam;
      return '<div class="cb-bk-ronde later"><h3>' + esc(naam.charAt(0).toUpperCase() + naam.slice(1)) + (n.t ? ' <small class="cb-klein">' + dagKort(n.t) + '</small>' : '') + '</h3><div class="cb-bk-lijst">' + Array.apply(null, Array(aantal)).map(function(){ return '<div class="cb-bk-wed leeg"><div class="cb-bk-club leeg"><span>nog niet bekend</span></div><div class="cb-bk-club leeg"><span>&nbsp;</span></div></div>'; }).join('') + '</div></div>';
    })).join('');
  }
  /* ---------- de loting: pot voor pot komen de clubs uit een bol en schuiven ze naar hun poule ---------- */
  var lot = null;
  function wacht(ms){ return new Promise(function(k){ var t0 = performance.now(); (function f(){ if (!lot || lot.over) return k(); if (performance.now() - t0 >= ms / lot.snel) return k(); requestAnimationFrame(f); })(); }); }
  function lotKop(c, maat){ return c && c.logo ? C.logoSvg(c.logo, c.k1, c.k2, maat, '', c.vorm, c.letters) : '<i class="cb-pr-stip"></i>'; }
  function startLoting(k){
    if (lot) return;
    var potten = {}, groepen = k.groepen.map(function(g){ return g.naam; });
    k.loting.forEach(function(x){ (potten[x.pot] = potten[x.pot] || []).push(x); });
    var aantalPotten = Object.keys(potten).length, perGroep = {};
    k.groepen.forEach(function(g){ perGroep[g.naam] = g.tabel.length; });
    var el = document.createElement('div');
    el.className = 'cb-lot'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Loting van de Kerstbeker');
    el.innerHTML = '<div class="cb-lot-kop"><div><p class="cb-lot-sub">de loting van de</p><h2>' + bekerIcoon(30, '#F26749') + ' Kerstbeker</h2></div>' +
      '<div class="cb-lot-knoppen">' + (window.GELUID ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotGeluid" aria-pressed="' + (GELUID.aan() ? 'true' : 'false') + '">Geluid</button>' : '') + '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotSnel" aria-pressed="false">2×</button><button type="button" class="cb-knop cb-rand cb-smal" id="cbLotKlaar">Naar de uitslag</button><button type="button" class="cb-knop cb-oker cb-smal" id="cbLotSluit">Sluiten</button></div></div>' +
      '<div class="cb-lot-podium">' +
        '<div class="cb-lot-potten">' + Object.keys(potten).map(function(p){ return '<div class="cb-lot-pot" data-pot="' + p + '"><span>Pot ' + p + '</span><div class="cb-lot-bol">' + potten[p].map(function(){ return '<i class="cb-lot-balletje"></i>'; }).join('') + '</div></div>'; }).join('') + '</div>' +
        '<div class="cb-lot-midden"><div class="cb-lot-spot" id="cbLotSpot"><p class="cb-lot-uitleg">Alle clubs zijn naar sterkte verdeeld over ' + aantalPotten + ' potten. Uit elke pot komt een club in elke poule.</p></div></div>' +
        '<div class="cb-lot-groepen">' + groepen.map(function(g){ var n = perGroep[g]; return '<div class="cb-lot-groep"><h3>Poule ' + g + '</h3>' + Array.apply(null, Array(n)).map(function(x, i){ return '<div class="cb-lot-plek" data-g="' + g + '" data-i="' + i + '"><span>' + (i + 1) + '</span></div>'; }).join('') + '</div>'; }).join('') + '</div>' +
      '</div><p class="cb-lot-regel" id="cbLotRegel" aria-live="polite"></p>';
    /* sneeuw die rustig naar beneden valt */
    var sneeuw = document.createElement('div'); sneeuw.className = 'cb-lot-sneeuw'; sneeuw.setAttribute('aria-hidden', 'true');
    for (var sn = 0; sn < 42; sn++){ var vl = document.createElement('i'); var gr = 2 + (sn * 7) % 5; vl.style.cssText = 'left:' + ((sn * 37) % 100) + '%;width:' + gr + 'px;height:' + gr + 'px;animation-duration:' + (9 + (sn * 13) % 9) + 's;animation-delay:-' + ((sn * 29) % 17) + 's;opacity:' + (0.35 + ((sn * 11) % 6) / 10); sneeuw.appendChild(vl); }
    el.insertBefore(sneeuw, el.firstChild);
    document.body.appendChild(el);
    document.documentElement.classList.add('cb-lot-open');
    lot = { el: el, snel: 1, over: false, gevuld: {} };
    var sluit = function(){ if (!lot) return; lot.over = true; el.remove(); document.documentElement.classList.remove('cb-lot-open'); lot = null; try { localStorage.setItem('cb-loting-' + k.v, '1'); } catch (e){} };
    el.querySelector('#cbLotSluit').onclick = sluit;
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape') sluit(); });
    el.querySelector('#cbLotSnel').onclick = function(){ lot.snel = lot.snel === 1 ? 3 : 1; this.setAttribute('aria-pressed', lot.snel > 1); };
    var gk = el.querySelector('#cbLotGeluid');
    if (gk) gk.onclick = function(){ GELUID.zetAan(!GELUID.aan()); this.setAttribute('aria-pressed', GELUID.aan() ? 'true' : 'false'); };
    var klank = function(n){ try { if (window.GELUID && GELUID.aan()) GELUID.speel(n); } catch (e){} };
    var vulPlek = function(x){
      var i = lot.gevuld[x.groep] = (lot.gevuld[x.groep] || 0), plek = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"][data-i="' + i + '"]');
      lot.gevuld[x.groep]++; lot.gedaan = (lot.gedaan || 0) + 1;
      if (plek){ plek.innerHTML = '<span>' + (i + 1) + '</span>' + lotKop(x.club, 18) + '<b>' + esc(x.club.naam) + '</b>'; plek.classList.add('vol'); if (x.club.jij) plek.classList.add('jij'); }
      return plek;
    };
    el.querySelector('#cbLotKlaar').onclick = function(){
      if (!lot) return;
      var rest = k.loting.slice(lot.gedaan || 0); lot.over = true;
      el.querySelectorAll('.cb-lot-balletje').forEach(function(b){ b.remove(); });
      rest.forEach(vulPlek);
      $('cbLotSpot').innerHTML = '<p class="cb-lot-uitleg">De poules zijn compleet. Succes!</p>';
      this.disabled = true;
      $('cbLotRegel').textContent = ''; el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.remove('aan'); }); el.querySelectorAll('.cb-lot-kaart').forEach(function(c){ c.remove(); });
    };
    el.querySelector('#cbLotSluit').focus();
    var rustig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    (async function(){
      await wacht(1600);
      if (lot && !lot.over) $('cbLotSpot').innerHTML = '';
      for (var s = 0; s < k.loting.length; s++){
        if (!lot || lot.over) return;
        lot.stap = s;
        var x = k.loting[s], pot = el.querySelector('.cb-lot-pot[data-pot="' + x.pot + '"]');
        el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.toggle('aan', p === pot); });
        if (s === 0 || k.loting[s - 1].pot !== x.pot){
          /* een nieuwe pot: eerst wie erin zitten */
          var inPot = k.loting.filter(function(y){ return y.pot === x.pot; });
          $('cbLotSpot').innerHTML = '<div class="cb-lot-potintro"><b>Pot ' + x.pot + '</b><span>' + (x.pot === 1 ? 'de sterkste clubs' : x.pot === aantalPotten ? 'de laatste pot' : 'uit elke poule een') + '</span><ul>' + inPot.map(function(y){ return '<li' + (y.club.jij ? ' class="jij"' : '') + '>' + lotKop(y.club, 16) + esc(y.club.naam) + '</li>'; }).join('') + '</ul></div>';
          $('cbLotRegel').textContent = 'Pot ' + x.pot + ': ' + inPot.length + ' clubs, voor elke poule een';
          klank('ronde');
          await wacht(2600 / lot.snel);
          if (!lot || lot.over) return;
          $('cbLotSpot').innerHTML = '';
        }
        $('cbLotRegel').textContent = 'Uit pot ' + x.pot + '...';
        klank('klik');
        /* een balletje komt uit de pot en draait in de spot open */
        var bal = pot.querySelector('.cb-lot-balletje'), spot = $('cbLotSpot');
        var van = bal ? bal.getBoundingClientRect() : pot.getBoundingClientRect(), doel = spot.getBoundingClientRect();
        if (bal) bal.remove();
        var kaart = document.createElement('div');
        kaart.className = 'cb-lot-kaart' + (x.club.jij ? ' jij' : '');
        kaart.innerHTML = '<div class="cb-lot-voor"><i></i></div><div class="cb-lot-achter">' + lotKop(x.club, 56) + '<b>' + esc(x.club.naam) + '</b>' + (x.club.div ? '<em>' + esc(C.divNaam(x.club.div)) + '</em>' : '') + '<small>Pot ' + x.pot + '</small></div><span class="cb-lot-knal"></span>';
        el.appendChild(kaart);
        var kb = 190, cx = doel.left + doel.width / 2 - kb / 2, cy = doel.top + doel.height / 2 - kb / 2;
        var vx = van.left + van.width / 2 - kb / 2, vy = van.top + van.height / 2 - kb / 2, mx = (vx + cx) / 2, my = Math.min(vy, cy) - 120;
        if (!rustig) await kaart.animate([
          { transform: 'translate(' + vx + 'px,' + vy + 'px) scale(.12) rotate(0deg)' },
          { transform: 'translate(' + mx + 'px,' + my + 'px) scale(.55) rotate(200deg)', offset: .45 },
          { transform: 'translate(' + cx + 'px,' + (cy + 10) + 'px) scale(1.06,.94) rotate(360deg)', offset: .85 },
          { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(1) rotate(360deg)' }], { duration: 900 / lot.snel, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }).finished.catch(function(){});
        else kaart.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
        if (!lot || lot.over){ kaart.remove(); return; }
        /* even wiebelen, dan open */
        if (!rustig){ kaart.classList.add('wiebel'); await wacht(520 / lot.snel); kaart.classList.remove('wiebel'); }
        if (!lot || lot.over){ kaart.remove(); return; }
        kaart.classList.add('open'); klank('plop');
        $('cbLotRegel').innerHTML = '<b>' + esc(x.club.naam) + '</b>' + (x.club.jij ? ' (jouw club!)' : '') + ' gaat naar <b>poule ' + esc(x.groep) + '</b>';
        var doelG = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"]'); doelG = doelG && doelG.parentNode;
        if (doelG) doelG.classList.add('doel');
        await wacht((x.club.jij ? 1900 : 1150) / lot.snel);
        if (!lot || lot.over){ kaart.remove(); return; }
        /* naar de poule */
        var plek = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"][data-i="' + (lot.gevuld[x.groep] || 0) + '"]'), pr = plek ? plek.getBoundingClientRect() : doel;
        if (!rustig) await kaart.animate([{ transform: 'translate(' + cx + 'px,' + cy + 'px) scale(1)', opacity: 1 }, { transform: 'translate(' + (pr.left + pr.width / 2 - kb / 2) + 'px,' + (pr.top + pr.height / 2 - kb / 2) + 'px) scale(.2)', opacity: .2 }], { duration: 520 / lot.snel, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished.catch(function(){});
        kaart.remove();
        if (!lot || lot.over) return;
        var gevuld = vulPlek(x); klank('munt');
        if (gevuld && !rustig) gevuld.animate([{ transform: 'scale(1.08)', background: 'rgba(242,103,73,.45)' }, { transform: 'scale(1)' }], { duration: 500 / lot.snel, easing: 'ease-out' });
        await wacht(260);
        if (doelG) doelG.classList.remove('doel');
      }
      if (lot && !lot.over){
        el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.remove('aan'); }); el.querySelector('#cbLotKlaar').disabled = true;
        $('cbLotSpot').innerHTML = '<div class="cb-lot-slot">' + bekerIcoon(64, '#D4A93A') + '<b>De poules zijn compleet!</b><span>Succes in de Kerstbeker</span></div>';
        $('cbLotRegel').textContent = 'Zo zien de ' + groepen.length + ' poules eruit';
        klank('gewonnen'); el.classList.add('klaar');
        var gs = el.querySelectorAll('.cb-lot-groep');
        for (var gi = 0; gi < gs.length && !rustig; gi++){ if (!lot || lot.over) return; gs[gi].classList.add('glans'); await wacht(180); }
      }
    })();
  }
  document.addEventListener('click', function(e){ if (e.target.closest('#cbLoting') && liga && liga.kerst && liga.kerst.loting) startLoting(liga.kerst); });
  function kerstHtml(k){
    var poules = k.groepen.map(function(g){
      var rijen = g.tabel.map(function(r, i){ return '<tr class="' + (r.club && r.club.jij ? 'mijn' : '') + '"><td>' + (i + 1) + '</td><td>' + (r.club && r.club.logo ? C.logoSvg(r.club.logo, r.club.k1, r.club.k2, 16, '', r.club.vorm, r.club.letters) : '') + esc((r.club || {}).naam || '') + '</td><td class="r">' + r.g + '</td><td class="r">' + (r.dv - r.dt > 0 ? '+' : '') + (r.dv - r.dt) + '</td><td class="r"><b>' + r.p + '</b></td></tr>'; }).join('');
      var weds = g.wedstrijden.map(function(w){
        var inhoud = '<span>' + esc((w.a || {}).naam || '') + '</span><b>' + (w.s ? w.s[0] + ' - ' + w.s[1] : dagKort(w.t)) + '</b><span>' + esc((w.b || {}).naam || '') + '</span>';
        return '<li>' + (w.s ? '<button type="button" data-kijk="' + esc(w.dag) + '|0|' + w.m + '">' + inhoud + '</button>' : '<div class="cb-kp-komt">' + inhoud + '</div>') + '</li>';
      }).join('');
      return '<div class="cb-poule' + (g.mijn ? ' mijn' : '') + '"><h3>Poule ' + g.naam + '</h3><table class="cb-tabel"><thead><tr><th>#</th><th>Club</th><th class="r" title="gespeeld">Gs</th><th class="r" title="doelsaldo">+/-</th><th class="r" title="punten">P</th></tr></thead><tbody>' + rijen + '</tbody></table><ul class="cb-kp-weds">' + weds + '</ul></div>';
    }).join('');
    var status = k.klaar ? (k.winnaar ? (k.winnaar.jij ? 'Jij hebt de Kerstbeker gewonnen!' : esc(k.winnaar.naam) + ' heeft de Kerstbeker gewonnen.') : 'De Kerstbeker is klaar.') + podium(k) :
      (k.volgende ? 'Volgende ronde ' + tijdTekst(k.volgende) + '.' : '');
    return '<div class="cb-kaart cb-kerst"><div class="cb-rij"><h2>' + bekerIcoon(22, '#F26749') + ' Kerstbeker ' + (k.nr > 1 ? k.nr : '') + '</h2>' + (k.loting && k.loting.length ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLoting">Bekijk de loting</button><a class="cb-knop cb-rand cb-smal cb-lot-bordlink" href="clubbaas.html?bord=1&amp;loting=1" target="_blank" rel="noopener">Met de klas op het digibord</a>' : '<span class="cb-klein">di, do en za om 12.00 in de kerstvakantie</span>') + '</div>' +
      '<p class="cb-bk-status">' + status + '</p>' +
      '<div class="cb-poules">' + poules + '</div>' +
      '<h3 class="cb-kp-kop">Knock-out vanaf ' + dagKort(k.koStart) + '</h3><div class="cb-bk-schema">' + koKolommen(k.ko, k.nog, k.volgende, k.troost) + '</div>' +
      '<p class="cb-klein">In de kerstvakantie ligt de competitie stil. Alle clubs zijn ingeloot in poules van vier, naar sterkte verdeeld. Elke club speelt drie poulewedstrijden; daarna gaan de beste ' + k.q + ' door naar de knock-out. Winst in de poule is 3 punten, gelijk 1. De winnaar krijgt ' + R.kerstWinst + ' munten en de Kerstbeker in de prijzenkast. De verliezers van de halve finale spelen op de dag van de finale de troostfinale om de derde plek. Nummer twee krijgt ' + R.kerstZilver + ' munten, nummer drie ' + R.kerstBrons + '; allebei krijgen ze een prijs in de prijzenkast.</p></div>';
  }
  /* de play-offs na het seizoen: per wedstrijd de twee clubs, thuis bij de club van de hogere divisie */
  function playoffHtml(p){
    var lijst = p.weds.map(function(w){
      var x = { s: w.s, p: w.p, door: w.winnaar, dag: p.dag, m: w.m }, inhoud = bekerClub(w.a, 'a', x) + bekerClub(w.b, 'b', x);
      return '<p class="cb-po-om">Om een plek in de ' + esc(C.divNaam(w.boven)) + '</p>' + (p.klaar && p.dag && w.s ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(p.dag) + '|0|' + w.m + '">' + inhoud + '</button>' : '<div class="cb-bk-wed komt">' + inhoud + '</div>');
    }).join('');
    return '<div class="cb-kaart cb-super cb-po"><div class="cb-rij"><h2>Play-offs</h2><span class="cb-klein">' + (p.klaar ? 'gespeeld' : tijdTekst(p.t)) + '</span></div><div class="cb-bk-lijst" style="max-width:360px">' + lijst + '</div>' +
      '<p class="cb-klein">Na het seizoen spelen de nummers 3 en 4 van onderen tegen de nummers 3 en 4 van de divisie eronder: de betere van boven tegen de mindere van onder. Er is een wedstrijd, thuis bij de club uit de hogere divisie. Bij gelijkspel volgen strafschoppen. Wie wint, speelt volgend seizoen in de hogere divisie. Daarna begint het nieuwe seizoen.</p></div>';
  }
  function superHtml(s){
    var w = { s: s.s, p: s.p, door: s.winnaar, dag: s.dag, m: 0 }, inhoud = bekerClub(s.a, 'a', w) + bekerClub(s.b, 'b', w);
    return '<div class="cb-kaart cb-super"><div class="cb-rij"><h2>' + bekerIcoon(22, '#83A5F2') + ' Supercup</h2><span class="cb-klein">' + (s.klaar ? 'gespeeld' : tijdTekst(s.t)) + '</span></div>' +
      '<div class="cb-bk-lijst" style="max-width:360px">' + (s.klaar && s.dag ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(s.dag) + '|0|0">' + inhoud + '</button>' : '<div class="cb-bk-wed komt">' + inhoud + '</div>') + '</div>' +
      '<p class="cb-klein">Aan het begin van het seizoen speelt de kampioen van de ' + C.divNaam(1) + ' tegen de winnaar van de Klassenbeker' + (s.reden === 'tweede' ? ' (die was ook kampioen, dus speelt de nummer twee)' : '') + '. De winnaar krijgt ' + R.superWinst + ' munten en de Supercup in de prijzenkast.</p></div>';
  }
  function tekenBeker(){
    var b = liga && liga.beker, sp = spoiler('beker');
    if (sp){ $('cb-beker').innerHTML = '<div style="max-width:640px">' + muur(sp, 'Het bekerschema') + '</div>'; return; }
    var extra = (liga && liga.playoff ? playoffHtml(liga.playoff) : '') + (liga && liga.supercup ? superHtml(liga.supercup) : '') + (liga && liga.kerst ? kerstHtml(liga.kerst) : kerstAankondiging());
    if (liga && liga.kerst && liga.kerst.loting && liga.kerst.loting.length && !liga.kerst.ko.length){ var gezienLot = null; try { gezienLot = localStorage.getItem('cb-loting-' + liga.kerst.v); } catch (e){} if (!gezienLot) setTimeout(function(){ if (scherm === 'beker') startLoting(liga.kerst); }, 400); }
    if (!b){ $('cb-beker').innerHTML = extra + '<div class="cb-kaart" style="max-width:640px"><h2>' + bekerIcoon(22) + ' Klassenbeker</h2><p class="cb-klein">De Klassenbeker begint zodra er minstens twee clubs zijn. Alle clubs uit alle divisies spelen tegen elkaar, elke vrijdag om 12.00 een ronde. Wie verliest, ligt eruit.</p></div>'; return; }
    var kolommen = b.rondes.map(function(r){
      return '<div class="cb-bk-ronde"><h3>' + esc(r.naam.charAt(0).toUpperCase() + r.naam.slice(1)) + '</h3><div class="cb-bk-lijst">' + r.wedstrijden.map(function(w){
        /* vrij in deze ronde: een smalle regel */
        if (!w.b) return '<div class="cb-bk-wed vrij">' + bekerClub(w.a, 'a', w).replace('<span class="cb-bk-score"></span>', '<span class="cb-bk-score"><small>vrij, door</small></span>') + '</div>';
        var kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w) + bekerClub(w.b, 'b', w);
        return kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: ' + esc((w.a || {}).naam) + ' tegen ' + esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + (w.p ? ', strafschoppen ' + w.p[0] + '-' + w.p[1] : '') + '">' + inhoud + '</button>' :
          '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + tijdTekst(b.volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">door zonder te spelen</span>' : '') + '</div>';
      }).join('') + (r.wedstrijden.length === 1 && b.troost ? troostBlok(b.troost, b.volgende) : '') + '</div></div>';
    }).concat((b.nog || []).map(function(n, i){
      var aantal = Math.max(1, Math.pow(2, (b.nog.length - 1 - i)));
      return '<div class="cb-bk-ronde later"><h3>' + esc(n.charAt(0).toUpperCase() + n.slice(1)) + '</h3><div class="cb-bk-lijst">' + Array.apply(null, Array(aantal)).map(function(){ return '<div class="cb-bk-wed leeg"><div class="cb-bk-club leeg"><span>nog niet bekend</span></div><div class="cb-bk-club leeg"><span>&nbsp;</span></div></div>'; }).join('') + '</div></div>';
    })).join('');
    $('cb-beker').innerHTML = extra + '<div class="cb-kaart"><div class="cb-rij"><h2>' + bekerIcoon(22) + ' Klassenbeker ' + b.nr + '</h2><span class="cb-klein">' + bekerTijd() + '</span></div>' +
      '<p class="cb-bk-status">' + bekerStatus(b) + '</p>' +
      '<a class="cb-live cb-bk-live" href="clubbaas.html?bord=1" target="_blank" rel="noopener">Kijk de bekerwedstrijd met de klas op het digibord</a>' +
      '<div class="cb-bk-schema">' + kolommen + '</div>' +
      '<p class="cb-klein">Alle clubs uit alle divisies doen mee. Wie verliest, ligt eruit; bij een gelijkspel volgen strafschoppen. Elke bekerwedstrijd levert munten op, meer naarmate je verder komt, en de winnaar krijgt er ' + R.bekerWinst + ' bij en een beker in het clubhuis. De verliezers van de halve finale spelen tegelijk met de finale de troostfinale om de derde plek. Nummer twee krijgt er ' + R.bekerZilver + ' munten bij, nummer drie ' + R.bekerBrons + ', en allebei een prijs in de prijzenkast. Bekerwedstrijden maken je spelers moe, net als een competitiewedstrijd. Klik een uitslag om hem terug te kijken.</p></div>';
  }
  function oefenKaart(){
    var o = club.oefen && club.oefen.d === C.dagVan(nu()) ? club.oefen : null, over = Math.max(0, R.oefenPerDag - (o ? o.n || 1 : 0)), tegen = ((liga && liga.clubs) || []).filter(function(x){ return !x.jij && x.plek != null; });
    var info = (liga && liga.oefen) || {}, uitn = info.uitnodigingen || [], vz = info.verzoek;
    var kop = '<div class="cb-rij"><h3>Oefenwedstrijd</h3><span class="cb-klein">gratis</span></div>';
    /* uitnodigingen van klasgenoten */
    var binnen = over && uitn.length ? '<div class="cb-uitn">' + uitn.map(function(u){ return '<div class="cb-uitn-rij">' + C.logoSvg(u.logo, u.k1, u.k2, 26, '', u.vorm, u.letters) + '<span><b>' + esc(u.naam) + '</b> wil een oefenwedstrijd tegen je spelen.</span>' +
      '<div class="cb-uitn-knoppen"><button type="button" class="cb-knop cb-oker cb-smal" data-oefenja="' + esc(u.code) + '">Accepteren</button><button type="button" class="cb-knop cb-rand cb-smal" data-oefennee="' + esc(u.code) + '">Nee, bedankt</button></div></div>'; }).join('') + '</div>' : '';
    var wacht = over && vz ? '<p class="cb-klein cb-uitn-wacht">' + (vz.status === 'nee' ? esc(vz.naam) + ' heeft je uitnodiging afgewezen. Nodig een andere club uit.' : 'Je hebt ' + esc(vz.naam) + ' uitgenodigd. Zodra die accepteert, wordt de wedstrijd gespeeld; je ziet hem dan hier en bij Wedstrijd.') + '</p>' : '';
    var uitslag = o && ongezien({ s: 'oefen', sl: o.sleutel, t: o.t }) ? '<p class="cb-klein" style="margin:0">Je oefenwedstrijd tegen ' + esc(o.tegen) + ' is gespeeld. ' +
      (over ? 'Je kunt vandaag nog ' + over + ' oefenwedstrijd' + (over > 1 ? 'en' : '') + ' spelen.' : 'Morgen kun je weer oefenwedstrijden spelen.') + '</p><button type="button" class="cb-knop cb-oker" data-kijk="oefen">De wedstrijd kijken</button>'
      : o ? '<p class="cb-klein" style="margin:0">' + 'Vandaag ' + (o.u === 'w' ? 'gewonnen van ' : o.u === 'g' ? 'gelijkgespeeld tegen ' : 'verloren van ') + esc(o.tegen) + ': <b style="color:var(--ink)">' + o.voor + '-' + o.tegenGoals + '</b>. ' +
      (over ? 'Je kunt vandaag nog ' + over + ' oefenwedstrijd' + (over > 1 ? 'en' : '') + ' spelen.' : 'Morgen kun je weer oefenwedstrijden spelen.') + '</p><button type="button" class="cb-knop cb-rand" data-kijk="oefen">Terugkijken</button>' : '';
    if (!over) return '<div class="cb-kaart cb-oefen">' + kop + uitslag + '</div>';
    if (!tegen.length) return '';
    return '<div class="cb-kaart cb-oefen">' + kop + uitslag + binnen + wacht + '<p class="cb-klein" style="margin:0">' + (o ? '' : 'Twee keer per dag tegen een club uit je divisie. ') + ' Kost geen fitheid en telt niet mee. Een klasgenoot moet je uitnodiging eerst accepteren.</p>' +
      '<label class="cb-veld"><span>Tegen wie</span><select id="cbOefenTegen">' + tegen.map(function(x){ return '<option value="' + x.plek + '" data-bot="' + (x.bot ? 1 : 0) + '"' + (vz && vz.status === 'wacht' && vz.naam === x.naam ? ' selected' : '') + '>' + esc(x.naam) + (x.bot ? ' (computerclub)' : '') + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="cb-knop cb-oker" id="cbOefen">' + (tegen[0] && tegen[0].bot ? 'Speel de oefenwedstrijd' : 'Uitnodigen') + '</button></div>';
  }
  /* de knop past zich aan: uitnodigen (klasgenoot) of meteen spelen (computerclub) */
  document.addEventListener('change', function(e){
    if (e.target.id !== 'cbOefenTegen') return;
    var opt = e.target.options[e.target.selectedIndex], b = $('cbOefen');
    if (b) b.textContent = opt && opt.getAttribute('data-bot') === '1' ? 'Speel de oefenwedstrijd' : 'Uitnodigen';
  });
  function naOefen(j, bericht){
    if (!j.club){ melding(j.fout || 'Dat lukte niet.'); return false; }
    club = j.club; if (j.liga) liga = j.liga;
    if (j.gespeeld){ wed = null; wedKeuze = { oefen: true }; naar('wedstrijd'); }
    else { melding(bericht); naar(scherm, 'stil'); }
    return true;
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('#cbOefen'), ja = e.target.closest('[data-oefenja]'), nee = e.target.closest('[data-oefennee]');
    if (b){
      var opt = $('cbOefenTegen').options[$('cbOefenTegen').selectedIndex], bot = opt && opt.getAttribute('data-bot') === '1', tekst = b.textContent;
      b.disabled = true; b.textContent = bot ? 'De wedstrijd wordt gespeeld...' : 'Uitnodiging versturen...';
      api('/oefen', { plek: +$('cbOefenTegen').value }).then(function(j){
        if (!naOefen(j, j.verstuurd ? 'Uitnodiging verstuurd naar ' + j.verstuurd + '.' : '')){ b.disabled = false; b.textContent = tekst; }
      });
    } else if (ja || nee){
      (ja || nee).disabled = true;
      api(ja ? '/oefen-ja' : '/oefen-nee', { code: (ja || nee).getAttribute(ja ? 'data-oefenja' : 'data-oefennee') }).then(function(j){
        if (!naOefen(j, ja ? '' : 'Uitnodiging afgewezen.')) (ja || nee).disabled = false;
      });
    }
  });
  function rondes(){ return (liga && liga.rondes) || R.rondes; }
  /* de rivaal kiezen: een lijst met de clubs uit je divisie */
  function rivaalKeuze(){
    var el = $('cbRivaalKies'); if (!el) return;
    var kandidaten = ((liga && liga.clubs) || []).filter(function(x){ return !x.jij && !x.bot && x.plek != null; });
    el.hidden = false;
    el.innerHTML = '<label class="sronly" for="cbRivaalSel">Kies een club</label><select id="cbRivaalSel">' + kandidaten.map(function(x){ return '<option value="' + x.plek + '">' + esc(x.naam) + '</option>'; }).join('') + '</select><button type="button" class="cb-knop cb-oker cb-smal" id="cbRivaalOk">Dit is mijn rivaal</button>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#cbRivaalAnders')){ rivaalKeuze(); return; }
    var ok = e.target.closest('#cbRivaalOk'); if (!ok) return;
    ok.disabled = true;
    api('/rivaal', { plek: +$('cbRivaalSel').value }).then(function(j){ if (j.club){ club = j.club; melding('Je aartsrivaal is ' + club.rivaal.naam + '. Op naar de derby!'); tekenHuis(); } else { melding(j.fout || 'Dat lukte niet.'); ok.disabled = false; } });
  });
  /* wat kun je nu het beste doen? hoogstens drie dingen, het belangrijkste eerst */
  /* ---------- Clubbaas als app: op het beginscherm van je telefoon of laptop ---------- */
  var appVraag = null;
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); appVraag = e; if (club && scherm === 'huis' && !document.querySelector('.cb-appkaart')) naar('huis', 'stil'); });
  window.addEventListener('appinstalled', function(){ appVraag = null; ls('cb-app', 'ja'); var k = document.querySelector('.cb-appkaart'); if (k) k.remove(); });
  function alsApp(){ return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function isIos(){ return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function appKaart(){
    if (bordModus || alsApp() || ls('cb-app') === 'ja' || nu() - Number(ls('cb-app-weg') || 0) < 14 * 864e5) return '';
    if (!appVraag && !isIos()) return '';
    return '<div class="cb-kaart cb-appkaart"><div class="cb-rij"><div class="cb-appkop"><img src="/clubbaas-192.png" alt=""><h3>Clubbaas als app</h3></div><button type="button" class="cb-link" data-appweg="1">niet nu</button></div>' +
      '<p class="cb-klein" style="margin:0">Zet Clubbaas op je beginscherm. Dan open je je club met één tik.</p>' +
      (appVraag ? '<button type="button" class="cb-knop cb-oker" data-app="1">Installeren</button>' : '<p class="cb-klein" style="margin:0">Tik in Safari op <b>Delen</b> en kies <b>Zet op beginscherm</b>.</p>') + '</div>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-app]') && appVraag){
      var v = appVraag; appVraag = null;
      v.prompt(); v.userChoice.then(function(k){ if (k && k.outcome === 'accepted') ls('cb-app', 'ja'); naar(scherm, 'stil'); }).catch(function(){});
    }
    if (e.target.closest('[data-appweg]')){ ls('cb-app-weg', String(nu())); var k = document.querySelector('.cb-appkaart'); if (k) k.remove(); }
  });
  function watNu(){
    var l = liga || {}, uit = [], z = basisZorgen(), sp = spoiler('competitie') || spoiler('beker');
    if (z.geschorst.length) uit.push(['In je basis staat een geschorste speler: ' + esc(z.geschorst[0].naam) + '.', 'Beste elf kiezen', 'data-huisbeste="1"']);
    else if (z.moe.length) uit.push([esc(z.moe[0].naam) + (z.moe.length > 1 ? ' en nog ' + (z.moe.length - 1) : '') + ' ' + (z.moe.length > 1 ? 'zijn' : 'is') + ' bij de aftrap erg moe.', 'Beste elf kiezen', 'data-huisbeste="1"']);
    if (sp) uit.push(['Je ' + (sp.s === 'beker' ? 'bekerwedstrijd' : 'wedstrijd') + ' tegen ' + esc(sp.tegen) + ' is gespeeld.', 'Kijk hem terug', 'data-kijk="' + esc(wedSleutel(sp)) + '"']);
    if ((club.dag || 0) < R.dagMax) uit.push(['Je kunt vandaag nog ' + (R.dagMax - (club.dag || 0)) + ' munten verdienen met vragen.', 'Vragen beantwoorden', 'data-naar="vragen"']);
    if (club.bod) uit.push([esc(club.bod.club) + ' biedt ' + munt(club.bod.prijs) + ' munten op ' + esc(club.bod.naam) + '.', 'Bekijk het bod', 'data-naar="transfers"']);
    if (l.voorspel && l.voorspel.wedstrijden.length && l.voorspel.wedstrijden.some(function(w){ return !w.k; })) uit.push(['Voorspel de uitslagen van ronde ' + l.voorspel.ronde + ' en verdien munten.', 'Voorspellen', 'data-naar="stand"']);
    var vrij = R.trainingen(club.complex) - club.jobs.filter(function(j){ return /^tr\./.test(j.wat); }).length;
    if (vrij > 0) uit.push(['Er ' + (vrij === 1 ? 'is een trainingsveld' : 'zijn ' + vrij + ' trainingsvelden') + ' vrij.', 'Naar de training', 'data-naartraining="1"']);
    if (!uit.length) return '';
    return '<div class="cb-kaart cb-watnu"><div class="cb-rij"><h3>Wat nu?</h3><button type="button" class="cb-link" data-rondleiding="1">rondleiding</button></div><ul>' + uit.slice(0, 3).map(function(x){ return '<li><span>' + x[0] + '</span><button type="button" class="cb-knop cb-oker cb-smal" ' + x[2] + '>' + x[1] + '</button></li>'; }).join('') + '</ul></div>';
  }
  function huisBeste(){
    var o = nieuweOpst();
    o.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: fitAftrap(s), fitT: nu(), geschorst: s.geschorst }; }), o.formatie, nu());
    api('/opstelling', o).then(function(j){ if (j.club){ club = j.club; opst = null; tekenBalk(); tabs(); tekenHuis(); melding('Je beste elf staat klaar voor de volgende wedstrijd.'); } else melding(j.fout || 'Dat lukte niet.'); });
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-huisbeste]')){ huisBeste(); return; }
    if (e.target.closest('[data-naartraining]')){ var tr = document.querySelector('.cb-train'); if (tr){ tr.scrollIntoView({ behavior: 'smooth', block: 'center' }); tr.classList.add('cb-licht'); setTimeout(function(){ tr.classList.remove('cb-licht'); }, 1600); } }
  });
  function tekenHuis(){
    var t = club, tg = liga && liga.tegen, l = liga || {};
    var stand = l.clubs || [], mij = stand.findIndex(function(x){ return x.jij; }), rij = stand.slice(Math.max(0, mij - 1), Math.max(0, mij - 1) + 3);
    var kerstKaart = '';
    if (l.kerst && !l.kerst.klaar){
      var kk = l.kerst, mijnG = kk.groepen.filter(function(g){ return g.mijn; })[0];
      kerstKaart = '<div class="cb-kaart cb-kerstkaart"><div class="cb-rij"><h3>' + bekerIcoon(20, '#F26749') + ' Kerstbeker</h3><button type="button" class="cb-link" data-naar="beker">schema</button></div>' +
        '<p class="cb-klein" style="margin:0">' + (l.vakantie ? 'Het is kerstvakantie: geen competitie, wel de Kerstbeker. ' : 'In de kerstvakantie ligt de competitie stil. Dan speelt iedereen de Kerstbeker. ') +
        (mijnG ? 'Jij zit in poule ' + mijnG.naam + '. ' : 'Je club doet niet mee: de loting was al. ') + (kk.volgende ? 'Volgende ronde ' + tijdTekst(kk.volgende) + '. ' : '') + (mijnG ? '<button type="button" class="cb-link" data-naar="beker">Bekijk de loting</button>' : '') + '</p></div>';
    }
    if (!l.kerst){
      var ksL = kerstStraks();
      if (ksL && ksL.loting > nu() && ksL.loting - nu() < 14 * 864e5) kerstKaart = '<div class="cb-kaart cb-kerstkaart"><div class="cb-rij"><h3>' + bekerIcoon(20, '#F26749') + ' Kerstbeker</h3><button type="button" class="cb-link" data-naar="beker">schema</button></div>' + lotKlok(ksL) + '</div>';
    }
    var rivaalKaart = '';
    {
      var rv = club.rivaal, kandidaten = (l.clubs || []).filter(function(x){ return !x.jij && !x.bot && x.plek != null; });
      if (rv) rivaalKaart = '<div class="cb-kaart cb-rivaal"><div class="cb-rij"><h3>&#9876; Aartsrivaal</h3>' + (rv.kan <= nu() && kandidaten.length ? '<button type="button" class="cb-link" id="cbRivaalAnders">wijzigen</button>' : '') + '</div>' +
        '<p class="cb-rv-naam">' + esc(rv.naam) + '</p><p class="cb-klein" style="margin:0">Onderling: ' + rv.w + ' gewonnen, ' + rv.g + ' gelijk, ' + rv.v + ' verloren. Een derby winnen levert ' + R.derbyBonus + ' munten extra op, gelijk ' + R.derbyGelijk + '.</p>' +
        '<div class="cb-rv-kies" id="cbRivaalKies" hidden></div></div>';
      else if (kandidaten.length) rivaalKaart = '<div class="cb-kaart cb-rivaal"><h3>&#9876; Kies je aartsrivaal</h3><p class="cb-klein" style="margin:0">Een wedstrijd tegen je rivaal is een derby: winnen levert ' + R.derbyBonus + ' munten extra op en je komt in de krant. Je kunt je rivaal na ' + R.rivaalWachten + ' dagen weer wijzigen.</p><div class="cb-rv-kies" id="cbRivaalKies"></div></div>';
    }
    var superKaart = '';
    if (l.supercup && !l.supercup.klaar && (l.supercup.a.jij || l.supercup.b.jij)){
      var su = l.supercup, ikA = su.a.jij;
      superKaart = '<div class="cb-kaart cb-bekerkaart"><div class="cb-rij"><h3>' + bekerIcoon(20, '#83A5F2') + ' Supercup</h3><button type="button" class="cb-link" data-naar="beker">meer</button></div><p class="cb-klein" style="margin:0">Jij speelt ' + tijdTekst(su.t) + ' de Supercup ' + (ikA ? 'thuis tegen ' + esc(su.b.naam) : 'uit bij ' + esc(su.a.naam)) + '. ' + (ikA ? 'Je bent kampioen van de ' + C.divNaam(1) + '.' : su.reden === 'beker' ? 'Je won de Klassenbeker.' : 'Je werd tweede in de ' + C.divNaam(1) + '.') + '</p></div>';
    }
    var mijnPo = l.playoff && !l.playoff.klaar ? l.playoff.weds.filter(function(w){ return w.a.jij || w.b.jij; })[0] : null;
    if (mijnPo){
      var poA = mijnPo.a.jij;
      superKaart += '<div class="cb-kaart cb-bekerkaart cb-po"><div class="cb-rij"><h3>Play-offs</h3><button type="button" class="cb-link" data-naar="stand">stand</button></div><p class="cb-klein" style="margin:0">Jij speelt ' + tijdTekst(l.playoff.t) + ' play-offs ' + (poA ? 'thuis tegen ' + esc(mijnPo.b.naam) : 'uit bij ' + esc(mijnPo.a.naam)) + '. ' +
        (poA ? 'Win je, dan blijf je in de ' + esc(C.divNaam(mijnPo.boven)) + '. Verlies je, dan speel je volgend seizoen in de ' + esc(C.divNaam(mijnPo.onder)) + '.' : 'Win je, dan promoveer je naar de ' + esc(C.divNaam(mijnPo.boven)) + '. Verlies je, dan blijf je in de ' + esc(C.divNaam(mijnPo.onder)) + '.') + ' Bij gelijkspel volgen strafschoppen.</p></div>';
    }
    var wedstrijd = l.vakantie && !tg ? '' : '<div class="cb-kaart"><div class="cb-rij"><h3>' + (tg ? 'Speelronde ' + tg.ronde + ' van ' + rondes() : 'Volgende wedstrijd') + '</h3><span class="cb-klein">' + (tg ? (tg.vrij ? 'vrij' : tg.thuis ? 'thuis' : 'uit') : '') + '</span></div>' +
      '<span class="cb-klein">' + tijdTekst(l.volgende || C.volgendeWedstrijd(nu())) + '</span>' +
      (tg && tg.vrij ? '<p class="cb-klein" style="margin:0">Deze ronde ben je vrij: je divisie heeft een oneven aantal clubs. Je speelt een vriendschappelijke wedstrijd tegen een computerclub. Die telt niet mee voor de stand en je spelers worden er niet moe van, maar je krijgt wel munten.</p>' : '') +
      (tg && !tg.vrij ? '<div class="cb-duel"><div>' + logo(tg.thuis ? t : tg, 46) + '<b>' + esc(tg.thuis ? t.naam : tg.naam) + '</b></div><span class="cb-tegen">tegen</span><div>' + logo(tg.thuis ? tg : t, 46) + '<b>' + esc(tg.thuis ? tg.naam : t.naam) + '</b></div></div>' : '') +
      '<div class="cb-aftel"><b id="cbAftel">' + duur((l.volgende || C.volgendeWedstrijd(nu())) - nu()) + '</b><span>tot de aftrap</span></div>' +
      '<button type="button" class="cb-knop cb-rand" data-naar="opstelling">Opstelling en tactiek kiezen</button>' +
      (l.daarna ? '<span class="cb-klein">Daarna: ' + tijdTekst(C.daarna(nu())) + ', ' + (l.daarna.vrij ? 'vrij (vriendschappelijk)' : (l.daarna.thuis ? 'thuis tegen ' : 'uit bij ') + esc(l.daarna.naam)) + '</span>' : '') + '</div>';
    var ministand = '<div class="cb-kaart"><div class="cb-rij"><h3>' + C.divNaam(t.div || 1) + '</h3><button type="button" class="cb-link" data-naar="stand">hele stand</button></div>' +
      (rij.length ? '<ol class="cb-ministand">' + rij.map(function(x){ return '<li' + (x.jij ? ' class="jij"' : '') + '><span>' + (stand.indexOf(x) + 1) + '</span><i style="background:' + x.k1 + '"></i><b>' + esc(x.naam) + '</b><em>' + x.p + '</em></li>'; }).join('') + '</ol>' : '<p class="cb-klein">Na de eerste speelronde staat hier de stand.</p>') +
      '<p class="cb-klein">' + ((t.div || 1) > 1 ? 'Na ' + rondes() + ' speelrondes gaan de beste ' + R.promotie + ' een divisie omhoog. De nummers 3 en 4 spelen play-offs.' : 'Na ' + rondes() + ' speelrondes is de nummer 1 kampioen.') + '</p></div>';
    var sel = t.spelers.slice().sort(function(a, b){ return volg(a) - volg(b) || b.kw - a.kw; }).map(function(s){
      return '<div class="cb-sp' + (t.basis.indexOf(s.id) >= 0 ? ' basis' : '') + '">' + gezicht(s.naam, 30, s.pos) + '<b>' + esc(s.naam) + kaartjes(s) + '</b><small>' + rolTag(s) + ' · ' + s.kw + (s.jeugd && s.kw < s.pot ? ' <i class="cb-talent" title="Talent uit je jeugdopleiding: groeit door te spelen en door goede antwoorden, tot ongeveer ' + s.pot + '">talent</i>' : '') + ' ' + fitBalk(s.fit) + '</small></div>';
    }).join('');
    var training = C.TRAINING.map(function(x){ var n = t.tr[x.id] || 1; return '<div class="cb-deel"><div class="cb-station">' + stationSvg(x.id, n) + '</div><b>' + x.naam + '</b><span class="cb-klein">' + x.uit + '</span>' + pips(n, R.maxTraining(t.complex)) + upgradeKnop('tr.' + x.id, n) + '</div>'; }).join('');
    var velden = R.trainingen(t.complex), tjobs = t.jobs.filter(function(j){ return /^tr\./.test(j.wat); }), bjob = t.jobs.filter(function(j){ return !/^tr\./.test(j.wat); })[0], jobs = '';
    function jobHtml(j, kop){ var pct = Math.max(0, Math.min(100, 100 - 100 * (j.eind - nu()) / Math.max(1, j.duur))); return '<div class="cb-job"><div class="cb-job-kop"><b>' + kop + ' · ' + esc(watTekst(j.wat)) + ' ' + j.naar + '</b><span data-eind="' + j.eind + '">' + duur(j.eind - nu()) + '</span></div><div class="cb-meter"><i style="width:' + pct.toFixed(1) + '%"></i></div><button type="button" class="cb-knop cb-blauw" data-naar="vragen" data-job="' + j.id + '">Versnellen met vragen</button></div>'; }
    for (var i = 0; i < velden; i++) jobs += tjobs[i] ? jobHtml(tjobs[i], 'Veld ' + (i + 1)) : '<div class="cb-job cb-vrij">Trainingsveld ' + (i + 1) + ' is vrij. Kies hiernaast een training.</div>';
    if (bjob) jobs += jobHtml(bjob, 'Bouw');
    var nieuws = (t.nieuws || []).slice(0, 4).map(nieuwsRegel).join(''), sp = spoiler('competitie');
    if (sp) ministand = '<div class="cb-kaart"><div class="cb-rij"><h3>' + C.divNaam(t.div || 1) + '</h3></div><p class="cb-klein" style="margin:0">De stand zie je als je je laatste wedstrijd hebt gekeken. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(sp)) + '">Nu kijken</button></p></div>';
    $('cb-huis').innerHTML = '<h2 class="sronly">Clubhuis</h2>' + appKaart() + '<div class="cb-huis">' +
      '<section class="cb-kol" aria-label="Volgende wedstrijd">' + watNu() + persKaart() + kerstKaart + superKaart + wedstrijd + rivaalKaart + legendeKaart(false) + bekerKaart() + oefenKaart() + ministand + '</section>' +
      '<section class="cb-kol cb-midden" aria-label="Selectie en training">' +
        '<div class="cb-kaart"><div class="cb-rij"><h3>Je selectie</h3><span class="cb-klein">' + t.spelers.length + ' spelers · blauwe rand: in de basis</span><button type="button" class="cb-knop cb-rand cb-smal" data-huisbeste="1">Beste elf</button></div><div class="cb-selectie">' + sel + '</div>' + (t.spelers.some(function(s){ return s.jeugd && s.kw < s.pot; }) ? '<p class="cb-klein cb-talentregel"><i class="cb-talent">talent</i> Talenten groeien door te spelen en door goede antwoorden. Nog ' + (R.jeugdVraagPer - (t.talentV || 0)) + ' goede ' + (R.jeugdVraagPer - (t.talentV || 0) === 1 ? 'antwoord' : 'antwoorden') + ' tot het volgende punt.</p>' : '') + '</div>' +
        '<div class="cb-kaart"><div class="cb-rij"><h3>Training</h3><span class="cb-klein">geldt voor het hele elftal</span></div><div class="cb-train">' + training + '</div></div></section>' +
      '<section class="cb-kol" aria-label="Stadion en complex">' +
        '<div class="cb-kaart"><div class="cb-rij"><h3>' + (t.stadionNaam ? esc(t.stadionNaam) : 'Stadion') + '</h3><span class="cb-klein">niveau ' + t.stadion + '</span></div><div class="cb-stadionplaat">' + stadionSvg(t.stadion, t) + '</div>' +
          '<b>' + munt(R.plaatsen(t.stadion)) + ' plaatsen</b>' + supportersHtml(t) + ((t.reeks || {}).ong >= 3 ? '<span class="cb-klein" style="color:var(--okertekst);font-weight:600">Je supporters hangen ' + (t.reeks.ong >= 5 ? 'vlaggen en een spandoek' : 'vlaggen') + ' op: ' + t.reeks.ong + ' wedstrijden ongeslagen.</span>' : '') + '<span class="cb-klein">Meer fans geven je elftal thuis een duwtje, en elke thuiswedstrijd levert ' + R.recette(t.stadion) + ' munten extra op.' + (t.stadion < R.stadionMax ? ' Niveau ' + (t.stadion + 1) + ': ' + R.tribune(t.stadion + 1) + ', ' + R.recette(t.stadion + 1) + ' munten per thuiswedstrijd. Binnen een seizoen terugverdiend.' : '') + '</span>' + upgradeKnop('stadion', t.stadion) + '</div>' +
        '<div class="cb-kaart"><div class="cb-rij"><h3>Trainingscomplex</h3><span class="cb-klein">niveau ' + t.complex + '</span></div><div class="cb-stadionplaat">' + complexSvg(t.complex, t, tjobs.length, !!(bjob && bjob.wat === 'complex')) + '</div><div class="cb-jobs">' + jobs + '</div>' +
          '<p class="cb-klein">Niveau ' + Math.min(R.complexMax, t.complex + 1) + ' tilt de training tot niveau ' + R.maxTraining(Math.min(R.complexMax, t.complex + 1)) + (R.trainingen(t.complex + 1) > velden ? ' en geeft een trainingsveld erbij' : '') + (t.complex < R.complexMax ? '. Je selectie mag dan ' + R.selectieMax(t.complex + 1) + ' spelers hebben (nu ' + R.selectieMax(t.complex) + ')' : '') + '.</p>' + upgradeKnop('complex', t.complex) + '</div>' +
        (nieuws ? '<div class="cb-kaart"><h3>Nieuws</h3><ul class="cb-nieuws">' + nieuws + '</ul></div>' : '') +
        erelijstKaart() +
        ((l.nieuws || []).length && !sp ? '<div class="cb-kaart"><div class="cb-rij"><h3>Uit de divisie</h3><button type="button" class="cb-link" data-naar="stand">meer</button></div>' + nieuwsLijst(l.nieuws, 3) + '</div>' : '') +
      '</section></div>';
    persKoppel();
    if (!club.rivaal) rivaalKeuze();
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-up]'); if (!b || b.disabled) return;
    b.disabled = true;
    api('/upgrade', { wat: b.getAttribute('data-up') }).then(function(j){ if (j.club){ club = j.club; tekenBalk(); tekenHuis(); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
  });
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-kijk]'); if (!b) return;
    var w2 = b.getAttribute('data-kijk');
    if (w2 === 'oefen'){ wedKeuze = { oefen: true }; naar('wedstrijd'); return; }
    var x = w2.split('|'); wedKeuze = { dag: x[0], div: +x[1], m: +x[2] }; naar('wedstrijd');
  });

  /* ---------- vragen ---------- */
  var vraag = null, versnelJob = '';
  /* de vakregels: niet twee dagen op rij munten met hetzelfde vak, en de weekbonus (server/vakregels.js) */
  function vakInfo(){ return (club && club.vakken) || { geblokt: [], week: [], bonus: 0, nodig: R.weekVakken, weekBonus: R.weekBonus }; }
  function geblokt(v){ return vakInfo().geblokt.indexOf(v) >= 0; }
  function vakNaam(v){ return (VAKKEN.filter(function(x){ return x[0] === v; })[0] || [v, v])[1]; }
  function vakWaarschuwing(v){ return geblokt(v) ? '<p class="cb-waarschuw">Met ' + esc(vakNaam(v)) + ' verdiende je gisteren de meeste munten. Vandaag levert dit vak geen munten op, wel gaat je training of bouw sneller. Kies een ander vak.</p>' : ''; }
  function weekKaart(){
    var i = vakInfo(), n = i.week.length, nodig = i.nodig || R.weekVakken;
    return '<div class="cb-kaart cb-week' + (i.bonus ? ' gehaald' : '') + '"><div class="cb-rij"><h3>Weekbonus</h3><b>' + (i.bonus ? '+' + i.bonus + ' gehaald' : Math.min(n, nodig) + ' van ' + nodig + ' vakken') + '</b></div>' +
      '<div class="cb-meter"><i style="width:' + Math.min(100, n / nodig * 100) + '%;background:' + (i.bonus ? '#83A5F2' : '#EA9836') + '"></i></div>' +
      '<p class="cb-klein" style="margin:0">' + (i.bonus ? 'Deze week heb je ' + n + ' vakken geoefend. Maandag begint een nieuwe week.' : 'Beantwoord deze week in ' + nodig + ' verschillende vakken een vraag goed: +' + i.weekBonus + ' munten. Nog ' + (nodig - n) + (nodig - n === 1 ? ' vak' : ' vakken') + ' te gaan.') + '</p>' +
      '<div class="cb-vakchips">' + VAKKEN.map(function(v){ var aan = i.week.indexOf(v[0]) >= 0, weg = geblokt(v[0]); return '<span class="' + (aan ? 'aan' : '') + (weg ? ' weg' : '') + '" title="' + (aan ? 'deze week gedaan' : 'nog niet deze week') + (weg ? '; gisteren munten, vandaag niet' : '') + '">' + (aan ? '&#10003; ' : '') + esc(v[1]) + '</span>'; }).join('') + '</div></div>';
  }
  function tekenVragen(job){
    if (job && job !== 'stil') versnelJob = job;
    if (!club.jobs.some(function(j){ return j.id === versnelJob; })) versnelJob = club.jobs.length ? club.jobs.slice().sort(function(a, b){ return a.eind - b.eind; })[0].id : '';
    var vak = ls('cb-vak') || ls('tb-vak') || 'reken', niv = +(ls('cb-niv') || ls('tb-niv') || 2);
    var j = club.jobs.filter(function(x){ return x.id === versnelJob; })[0];
    $('cb-vragen').innerHTML = '<div class="cb-vragen"><aside class="cb-kol">' +
      '<div class="cb-kaart"><h2>Vragen beantwoorden</h2><p class="cb-klein">Elk goed antwoord: ' + R.perGoed[niv] + ' munten en ' + R.versnelPer[niv] + ' minuten van je training of bouw. Een hoger niveau levert meer op.</p>' +
        '<label class="cb-veld"><span>Vak</span><select id="cbVak">' + VAKKEN.map(function(v){ return '<option value="' + v[0] + '"' + (v[0] === vak ? ' selected' : '') + '>' + v[1] + (geblokt(v[0]) ? ' (vandaag geen munten)' : '') + '</option>'; }).join('') + '</select></label>' +
        '<label class="cb-veld"><span>Niveau</span><select id="cbNiv">' + NIVEAUS.map(function(v){ return '<option value="' + v[0] + '"' + (v[0] === niv ? ' selected' : '') + '>' + v[1] + ' · ' + R.perGoed[v[0]] + ' munten</option>'; }).join('') + '</select></label>' + vakWaarschuwing(vak) + '</div>' + zwakKaart(vak) + kampKaart() + weekKaart() +
      '<div class="cb-kaart"><h3>Wat je versnelt</h3>' + (club.jobs.length ? '<label class="cb-veld"><span class="sronly">Training of bouw</span><select id="cbJob">' + club.jobs.map(function(x){ return '<option value="' + x.id + '"' + (x.id === versnelJob ? ' selected' : '') + '>' + esc(watTekst(x.wat)) + ' ' + x.naar + '</option>'; }).join('') + '</select></label>' +
        '<div class="cb-groot" id="cbJobTijd">' + (j ? duur(j.eind - nu()) : '') + '</div>' : '<p class="cb-klein">Er wordt nu niets getraind of gebouwd. Je verdient wel munten.</p>') + '</div>' +
      '<div class="cb-kaart"><div class="cb-rij"><span>Vandaag verdiend</span><b>' + club.dag + ' / ' + R.dagMax + '</b></div><div class="cb-meter"><i style="width:' + Math.min(100, club.dag / R.dagMax * 100) + '%;background:#EA9836"></i></div><p class="cb-klein" style="margin:0">Haal je vandaag minder dan ' + R.dagMinimum + ', dan vullen we morgen aan tot ' + R.dagMinimum + '.</p></div>' +
      '</aside><section class="cb-kaart cb-vraagvak" id="cbVraag" aria-live="polite"><p class="cb-klein">Even een vraag ophalen...</p></section></div>';
    $('cbVak').addEventListener('change', function(){ ls('cb-vak', this.value); nieuweVraag(); });
    $('cbNiv').addEventListener('change', function(){ ls('cb-niv', this.value); nieuweVraag(); });
    if ($('cbJob')) $('cbJob').addEventListener('change', function(){ versnelJob = this.value; tekenVragen('stil'); });
    if (vraag && vraag.vak === vak && !vraag.klaar) toonVraag(); else nieuweVraag();
  }
  /* trainingskamp: goede antwoorden op rij */
  function kampKaart(){
    var r = Math.min(club.goedReeks || 0, R.kampReeks), stip = '';
    for (var i = 0; i < R.kampReeks; i++) stip += '<i' + (i < r ? ' class="aan"' : '') + '></i>';
    return '<div class="cb-kaart cb-kamp"><div class="cb-rij"><h3>Trainingskamp</h3><span class="cb-klein">' + (club.kampVandaag ? 'vandaag gehaald' : r + ' / ' + R.kampReeks) + '</span></div>' +
      (club.kampVandaag ? '<p class="cb-klein" style="margin:0">Je selectie kreeg vandaag al een dag herstel extra. Morgen kan het weer.</p>' :
        '<div class="cb-kamp-stip" aria-hidden="true">' + stip + '</div><p class="cb-klein" style="margin:0">Beantwoord ' + R.kampReeks + ' vragen op rij goed: je hele selectie krijgt dan een dag herstel extra (+' + R.kampFit + ' fitheid). Een fout zet de teller op nul.</p>') + '</div>';
  }
  /* zwakke plek: het onderwerp dat vaak fout gaat, met een oefenset met dubbele munten */
  function zwakKaart(vak){
    var zs = club.zwakSet, naam = function(v){ return (VAKKEN.filter(function(x){ return x[0] === v; })[0] || [0, ''])[1]; };
    if (zs) return '<div class="cb-kaart cb-zwak"><h3>Oefenset: ' + esc(zs.deel || 'je zwakke plek') + '</h3><p class="cb-klein" style="margin:0">Nog ' + zs.n + (zs.n === 1 ? ' vraag' : ' vragen') + ' uit ' + esc(naam(zs.vak).toLowerCase()) + ', elk goed antwoord levert dubbele munten op.' + (zs.vak !== vak ? ' Kies het vak ' + esc(naam(zs.vak).toLowerCase()) + ' om verder te gaan.' : '') + '</p></div>';
    var l = club.zwak || [];
    if (!l.length) return '<div class="cb-kaart cb-zwak"><h3>Zwakke plek</h3><p class="cb-klein" style="margin:0">Gaat een onderwerp vaak fout, dan zie je het hier. Je kunt het dan oefenen voor dubbele munten.</p></div>';
    return '<div class="cb-kaart cb-zwak"><h3>Zwakke plek</h3><ul class="cb-zwaklijst">' + l.map(function(x){
      return '<li><div><b>' + esc(x.deel || 'een onderwerp') + '</b><small>' + esc(naam(x.vak)) + ' &middot; ' + x.g + ' van de ' + (x.g + x.f) + ' goed</small></div><button type="button" class="cb-knop cb-rand" data-zwak="' + esc(x.vak) + '|' + esc(x.tp) + '">Oefen ' + R.zwakSet + ' vragen</button></li>';
    }).join('') + '</ul><p class="cb-klein" style="margin:0">In de oefenset levert elk goed antwoord dubbele munten op.</p></div>';
  }
  var zwakStart = '';
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-zwak]'); if (!b) return;
    var d = b.getAttribute('data-zwak'), i = d.indexOf('|');
    ls('cb-vak', d.slice(0, i)); zwakStart = d.slice(i + 1); vraag = null; tekenVragen('stil');
  });
  function nieuweVraag(){
    var vak = ls('cb-vak') || ls('tb-vak') || 'reken', niv = +(ls('cb-niv') || ls('tb-niv') || 2);
    var zw = zwakStart || (club.zwakSet && club.zwakSet.vak === vak ? club.zwakSet.tp : ''); zwakStart = '';
    $('cbVraag').innerHTML = '<p class="cb-klein">Even een vraag ophalen...</p>';
    api('/vraag?vak=' + vak + '&niv=' + niv + (zw ? '&zwak=' + encodeURIComponent(zw) : '')).then(function(j){
      if (j.wacht){ if (j.club){ club = j.club; tekenBalk(); } wachtScherm(); return; }
      if (!j.token){ $('cbVraag').innerHTML = '<p>' + esc(j.fout || 'Er kwam geen vraag.') + '</p><button type="button" class="cb-knop cb-rand" id="cbOpnieuw">Opnieuw</button>'; $('cbOpnieuw').onclick = nieuweVraag; return; }
      if ('zwakSet' in j){ club.zwakSet = j.zwakSet; var zk = document.querySelector('.cb-zwak'); if (zk) zk.outerHTML = zwakKaart(vak); }
      vraag = j; toonVraag();
    });
  }
  function toonVraag(){
    if (window.REKENMACHINE && REKENMACHINE.dicht) REKENMACHINE.dicht();
    var v = vraag, naam = (VAKKEN.filter(function(x){ return x[0] === v.vak; })[0] || [0, ''])[1];
    $('cbVraag').innerHTML = '<div class="cb-rij"><span class="cb-label">' + esc(naam) + (v.deel ? ' · ' + esc(v.deel) : '') + '</span></div>' +
      '<p class="cb-vraag">' + esc(v.v) + '</p>' + (v.svg ? '<div class="cb-vraagbeeld">' + v.svg + '</div>' : '') +
      (v.open ? '<form class="cb-typ" id="cbTyp"><label class="sronly" for="cbTypIn">Jouw antwoord</label><input id="cbTypIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" enterkeyhint="done" placeholder="Typ je antwoord">' +
        '<button type="submit" class="cb-knop cb-room">Controleer</button><span class="cb-klein">Open vraag: ' + Math.round(R.perGoed[v.n] * R.openFactor) + ' munten als het goed is. ' + (v.vak === 'ned' || v.vak === 'eng' ? 'Let op de spelling.' : 'Hoofdletters doen er niet toe.') + '</span></form>' +
        (v.hulp === 'schema' ? '<div class="cb-hulp"><button type="button" class="cb-knop cb-rand" id="cbKlad" aria-expanded="false">Stappenplan: onder elkaar uitrekenen</button><div id="cbKladVak" hidden></div></div>'
          : v.hulp === 'rekenmachine' ? '<div class="cb-hulp"><button type="button" class="cb-knop cb-rand" id="cbRm">Rekenmachine</button><p class="cb-klein">Bedenk eerst hoe je het uitrekent; de rekenmachine doet alleen het cijferwerk.</p><div id="cbRmPlek"></div></div>' : '')
      : '<div class="cb-opties">' + (v.o || []).map(function(o, i){ return '<button type="button" class="cb-optie" data-k="' + i + '"><b>' + 'ABCD'[i] + '</b>' + esc(o) + '</button>'; }).join('') + '</div>') + '<div id="cbUitleg"></div>';
    $('cbVraag').querySelectorAll('[data-k]').forEach(function(b){ b.addEventListener('click', kies); });
    if (v.hulp === 'schema' && $('cbKlad')) $('cbKlad').addEventListener('click', function(){
      var vak = $('cbKladVak'), aan = vak.hidden;
      if (aan && !vak.innerHTML && window.SCHEMA){
        var it = SCHEMA.bouw('onder', v.bron, { onth: true });
        vak.innerHTML = it.fout ? '<p class="cb-klein">' + esc(it.fout) + '</p>' : '<div class="cb-klad"><p class="cb-klein" style="margin:0 0 6px">Kladblad: dit telt niet mee. Begin rechts, en typ daarna je uitkomst hierboven.</p>' + SCHEMA.html(Object.assign({ soort: 'onder' }, it), { modus: 'invul' }) + '</div>';
      }
      vak.hidden = !aan; this.setAttribute('aria-expanded', aan ? 'true' : 'false');
    });
    if (v.hulp === 'rekenmachine' && $('cbRm') && window.REKENMACHINE) REKENMACHINE.koppel($('cbRm'), { naar: $('cbTypIn'), binnen: $('cbRmPlek') });
    if (v.open){ $('cbTyp').addEventListener('submit', function(e){ e.preventDefault(); if ($('cbTypIn').value.trim()) kies(null); }); setTimeout(function(){ try { $('cbTypIn').focus({ preventScroll: true }); } catch (e){} }, 30); }
  }
  /* na een fout even wachten: de server telt af, de pagina laat het zien */
  var wachtKlok = 0;
  function wachtScherm(){
    clearInterval(wachtKlok);
    var doel = $('cbVraag'); if (!doel) return;
    function stap(){
      var rest = Math.ceil(((club && club.wachtTot) || 0) - nu()) / 1000;
      if (!$('cbWachtTijd') || rest <= 0){ clearInterval(wachtKlok); if ($('cbWachtTijd')) nieuweVraag(); return; }
      $('cbWachtTijd').textContent = Math.ceil(rest) + ' s';
    }
    doel.innerHTML = '<div class="cb-wacht"><span class="cb-label">Even wachten</span><div class="cb-groot" id="cbWachtTijd"></div><p class="cb-klein">Na een fout antwoord wacht je even voor de volgende vraag, en bij meer fouten op rij langer. Gokken heeft dus geen zin: denk rustig na.</p></div>';
    stap(); wachtKlok = setInterval(stap, 250);
  }
  function kies(e){
    var v = vraag, k = e ? +e.currentTarget.getAttribute('data-k') : -1, tekst = v.open ? $('cbTypIn').value.trim() : undefined;
    if (v.klaar) return; v.klaar = true;
    $('cbVraag').querySelectorAll('[data-k], #cbTyp input, #cbTyp button').forEach(function(x){ x.disabled = true; });
    api('/antwoord', { token: v.token, keuze: k, tekst: tekst, job: versnelJob }).then(function(j){
      if (v.open && $('cbTypIn')) $('cbTypIn').classList.add(j.goed ? 'goed' : 'fout');
      if (j.club){ club = j.club; tekenBalk(); }
      if (j.talent) melding('Door je goede antwoorden groeit talent ' + j.talent.naam + ': nu kwaliteit ' + j.talent.kw + (j.talent.klaar ? ', uitgegroeid!' : '.'));
      if (j.kamp) melding('Trainingskamp! ' + R.kampReeks + ' goed op rij: je hele selectie krijgt +' + R.kampFit + ' fitheid.');
      if (j.zwakKlaar) melding('Oefenset ' + (j.zwakKlaar.deel || '') + ' klaar: ' + j.zwakKlaar.goed + ' van de ' + j.zwakKlaar.van + ' goed.');
      if (j.weekBonus) melding('Weekbonus gehaald: +' + j.weekBonus + ' munten! Je hebt deze week ' + R.weekVakken + ' vakken geoefend.');
      $('cbVraag').querySelectorAll('[data-k]').forEach(function(x){ var tekst = x.textContent.slice(1); if (tekst === j.juist) x.classList.add('goed'); else if (+x.getAttribute('data-k') === k) x.classList.add('fout'); });
      var kop = j.goed ? 'Goed!' + (j.munten ? ' +' + j.munten + ' munten' + (j.zwak ? ' (dubbel)' : '') : j.geblokt ? ' (geen munten: met dit vak verdiende je gisteren de meeste munten)' : j.dagVol ? ' (je munten voor vandaag zijn op)' : '') + (j.sneller ? ', ' + Math.round(j.sneller / 60000) + ' minuten sneller' : '') : 'Helaas, het was: ' + j.juist;
      $('cbUitleg').innerHTML = '<div class="cb-uitleg ' + (j.goed ? 'goed' : 'fout') + '"><div><b>' + esc(kop) + '</b>' + (j.uitleg ? '<p>' + esc(j.uitleg) + '</p>' : '') + '</div><button type="button" class="cb-knop cb-room" id="cbVolgende">Volgende vraag</button></div>';
      if (v.open && j.bijna) $('cbUitleg').insertAdjacentHTML('afterbegin', '<p class="cb-klein" style="margin:0 0 6px">Bijna goed gespeld. Zo schrijf je het: <b>' + esc(j.juist) + '</b></p>');
      if (j.wacht){ var vk = $('cbVolgende'), eind = nu() + j.wacht; vk.disabled = true; (function tel(){ var r = Math.ceil((eind - nu()) / 1000); if (!$('cbVolgende')) return; if (r <= 0){ vk.disabled = false; vk.textContent = 'Volgende vraag'; return; } vk.textContent = 'Volgende vraag over ' + r + ' s'; setTimeout(tel, 250); })(); }
      $('cbVolgende').addEventListener('click', function(){ tekenVragen('stil'); });
      $('cbVolgende').focus({ preventScroll: true });
      var jt = $('cbJobTijd'), jb = club && club.jobs.filter(function(x){ return x.id === versnelJob; })[0]; if (jt) jt.textContent = jb ? duur(jb.eind - nu()) : 'Klaar!';
    });
  }

  /* ---------- opstelling en tactiek ---------- */
  var opst = null, gekozen = null, bewaarTimer = 0;
  /* op een smal scherm staat het veld rechtop: we spelen naar boven */
  function staand(){ return window.innerWidth < 720; }
  /* het veld: maaibanen, de echte lijnen (105 bij 68 meter), doelen met een net en wat licht van de masten.
     Rechtop is hetzelfde veld een kwartslag gedraaid. */
  var veldNr = 0;
  function veldLijnen(rechtop){
    var id = 'cbv' + (++veldNr), banen = '', lijn = 'class="cb-vl" stroke="#EEF2FF" stroke-width="1.5" fill="none"';
    for (var i = 0; i < 14; i++) banen += '<rect x="' + (i * 7.5) + '" y="0" width="7.5" height="68" fill="' + (i % 2 ? '#1E4BC9' : '#2353D6') + '"/>';
    var veld = '<rect width="105" height="68" fill="#2150d3"/>' + banen +
      '<rect width="105" height="68" fill="url(#' + id + 'k)"/>' +
      '<g ' + lijn + ' opacity=".82">' +
        '<rect x="2" y="2" width="101" height="64"/><path d="M52.5 2V66"/><circle cx="52.5" cy="34" r="9.15"/>' +
        '<rect x="2" y="13.85" width="16.5" height="40.3"/><rect x="86.5" y="13.85" width="16.5" height="40.3"/>' +
        '<rect x="2" y="24.84" width="5.5" height="18.32"/><rect x="97.5" y="24.84" width="5.5" height="18.32"/>' +
        '<path d="M18.5 26.69A9.15 9.15 0 0 1 18.5 41.31M86.5 26.69A9.15 9.15 0 0 0 86.5 41.31"/>' +
        '<path d="M2 3.2A1.2 1.2 0 0 0 3.2 2M101.8 2A1.2 1.2 0 0 0 103 3.2M103 64.8A1.2 1.2 0 0 0 101.8 66M3.2 66A1.2 1.2 0 0 0 2 64.8"/>' +
      '</g>' +
      '<g fill="#EEF2FF" opacity=".85"><circle cx="52.5" cy="34" r=".55"/><circle cx="13" cy="34" r=".45"/><circle cx="92" cy="34" r=".45"/></g>' +
      /* de doelen: een wit kader met een net erin */
      '<rect x="0" y="30.34" width="2" height="7.32" fill="url(#' + id + 'n)"/><rect x="103" y="30.34" width="2" height="7.32" fill="url(#' + id + 'n)"/>' +
      '<g ' + lijn + '><path d="M2 30.34H0V37.66H2M103 30.34H105V37.66H103"/></g>' +
      /* licht van de vier masten en donkere randen */
      '<rect width="105" height="68" fill="url(#' + id + 'l)"/><rect width="105" height="68" fill="url(#' + id + 'v)"/>';
    var defs = '<defs><pattern id="' + id + 'k" width="105" height="13.6" patternUnits="userSpaceOnUse"><rect width="105" height="6.8" fill="#FFFFFF" opacity=".035"/></pattern>' +
      '<pattern id="' + id + 'n" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#0B1029" opacity=".35"/><path d="M0 0L1 1M1 0L0 1" stroke="#EEF2FF" stroke-width=".12" opacity=".7"/></pattern>' +
      '<radialGradient id="' + id + 'v" cx="50%" cy="50%" r="70%"><stop offset=".55" stop-color="#0B1029" stop-opacity="0"/><stop offset="1" stop-color="#0B1029" stop-opacity=".45"/></radialGradient>' +
      '<radialGradient id="' + id + 'l" cx="50%" cy="-20%" r="90%"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".16"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs>';
    if (rechtop) return '<svg viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true">' + defs + '<g transform="translate(0 105) rotate(-90)">' + veld + '</g></svg>';
    return '<svg viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true">' + defs + veld + '</svg>';
  }
  function herschik(basis, formatie){
    var pool = basis.map(speler).filter(Boolean), uit = [];
    var pl = C.plekken(formatie);
    /* eerst wie precies op die plek hoort, dan wie er het best past */
    [1, 0.9, 0.8].forEach(function(drempel){ pl.forEach(function(p, i){ if (uit[i]) return; var k = pool.filter(function(s){ return C.pasBij(rol(s), p.rol) >= drempel; }).sort(function(a, b){ return b.kw - a.kw; })[0]; if (k){ uit[i] = k.id; pool.splice(pool.indexOf(k), 1); } }); });
    pl.forEach(function(p, i){ if (!uit[i]){ var k = pool.shift(); uit[i] = k ? k.id : ''; } });
    return uit;
  }
  function tekenOpstelling(){
    if (!opst) opst = nieuweOpst();
    var pl = C.plekken(opst.formatie), tg = liga && liga.tegen, rechtop = staand();
    var plekken = pl.map(function(p, i){
      var s = speler(opst.basis[i]); if (!s) return '';
      var past = C.pasBij(rol(s), p.rol), fout = past < 0.9 || !!s.geschorst, kies = gekozen && gekozen.veld && gekozen.i === i;
      return '<button type="button" draggable="true" class="cb-plek' + (kies ? ' kies' : '') + (fout ? ' fout' : '') + '" data-plek="' + i + '" title="' + esc(s.naam) + ': ' + linie(s) + ', kwaliteit ' + s.kw + ', fit ' + s.fit + '% nu en ' + fitAftrap(s) + '% bij de aftrap" style="' + (rechtop ? 'left:' + p.y + '%;top:' + (95 - p.x * 1.1).toFixed(1) + '%' : 'left:' + (5 + p.x * 1.1).toFixed(1) + '%;top:' + p.y + '%') + '" aria-pressed="' + !!kies + '" aria-label="' + esc(s.naam) + ', ' + LINIE[linie(s)] + ', op de plek van een ' + LINIE[p.pos] + ', kwaliteit ' + s.kw + ', fit ' + s.fit + ' procent">' +
        '<span class="cb-gzw">' + gezicht(s.naam, rechtop ? 32 : 40, p.pos) + '<b class="cb-kwb' + (s.kw >= 75 ? ' top' : '') + '" aria-hidden="true">' + s.kw + '</b></span><span class="cb-naam"><span class="cb-voluit">' + esc(s.naam) + '</span><span class="cb-achter">' + esc(s.naam.split(' ').slice(1).join(' ') || s.naam) + '</span></span>' + (s.geschorst || fout ? '<small>' + (s.geschorst ? 'geschorst' : 'geen ' + LINIE[p.pos]) + '</small>' : '') + fitStreep(fitAftrap(s)) + '</button>';
    }).join('');
    var bank = club.spelers.filter(function(s){ return opst.basis.indexOf(s.id) < 0; }).sort(function(a, b){ return volg(a) - volg(b) || b.kw - a.kw; }).map(function(s){
      var kies = gekozen && !gekozen.veld && gekozen.id === s.id;
      return '<button type="button" draggable="true" class="cb-bankrij cb-bankspeler' + (kies ? ' kies' : '') + '" data-bank="' + s.id + '" aria-pressed="' + !!kies + '" title="fit ' + s.fit + '% nu, ' + fitAftrap(s) + '% bij de aftrap">' + gezicht(s.naam, 30, s.pos) + '<span class="cb-selinfo"><b>' + esc(s.naam) + kaartjes(s) + '</b><small>' + (s.geschorst ? 'geschorst · ' : '') + rolTag(s) + ' · ' + s.kw + ' · ' + fitAftrap(s) + '%</small>' + fitStreep(fitAftrap(s), true) + '</span></button>';
    }).join('');
    var moe = opst.basis.map(speler).filter(function(s){ return s && fitAftrap(s) < 70; }), verkeerd = pl.filter(function(p, i){ var s = speler(opst.basis[i]); return s && linie(s) !== p.pos; }).length;
    var geschorst = opst.basis.map(speler).filter(function(s){ return s && s.geschorst; });
    var gemMoe = moe.length ? Math.round(moe.reduce(function(a, s){ return a + fitAftrap(s); }, 0) / moe.length) : 0;
    var advies = geschorst.length ? [geschorst.map(function(s){ return s.naam; }).join(' en ') + (geschorst.length === 1 ? ' is' : ' zijn') + ' geschorst voor de volgende competitiewedstrijd.', 'geschorst', 'Zet een vervanger neer'] :
      moe.length ? [(moe.length === 1 ? moe[0].naam + ' is moe (' + gemMoe + '% bij de aftrap).' : moe.length + ' basisspelers zijn moe (' + gemMoe + '% bij de aftrap).') + ' Zet frisse spelers in.', 'moe', 'Wissel de moeste'] :
      verkeerd ? [verkeerd + (verkeerd === 1 ? ' speler staat' : ' spelers staan') + ' niet op de eigen plek. Dat kost kracht.', 'beste', 'Beste elf kiezen'] : ['Iedereen is fit en staat op de goede plek.', '', ''];
    var adviesHtml = '<div class="cb-advies2' + (advies[1] ? ' let' : '') + '"><b>Je assistent</b><span>' + esc(advies[0]) + '</span>' + (advies[1] ? '<button type="button" class="cb-knop cb-oker cb-smal" data-advies="' + advies[1] + '">' + advies[2] + '</button>' : '') + '</div>';
    var set = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek;
    function keuzes(lijst){ return lijst.map(function(k){
      var g = C.TACTIEK[k], nu2 = set[k], uitleg = (g.keuzes.filter(function(x){ return x[0] === nu2; })[0] || g.keuzes[0])[2];
      return '<div class="cb-veld"><span style="font-weight:600;color:var(--ink);font-size:.88rem">' + g.naam + '</span><div class="cb-seg ' + (g.keuzes.length === 4 ? 'cb-vier' : 'cb-drie') + '">' + g.keuzes.map(function(x){ return '<button type="button" data-tk="' + k + '" data-w="' + x[0] + '" aria-pressed="' + (x[0] === nu2) + '">' + x[1] + '</button>'; }).join('') + '</div><span class="cb-klein">' + uitleg + '</span></div>';
    }).join(''); }
    var thuisUit = '<div class="cb-veld cb-thuisuit"><label class="cb-vink"><input type="checkbox" id="cbApartUit"' + (opst.tactiekUit ? ' checked' : '') + '> Een aparte tactiek voor uitwedstrijden</label>' +
        (opst.tactiekUit ? '<div class="cb-seg" role="group" aria-label="Welke tactiek bewerk je"><button type="button" data-bewerk="thuis" aria-pressed="' + (opst.bewerk !== 'uit') + '">Thuis</button><button type="button" data-bewerk="uit" aria-pressed="' + (opst.bewerk === 'uit') + '">Uit</button></div>' : '') + '</div>';
    var geheim = '<label class="cb-vink"><input type="checkbox" id="cbGeheim"' + (opst.geheim ? ' checked' : '') + '> Houd je tactiek geheim</label><span class="cb-klein">Scouts van andere clubs vergissen zich dan vaker over jou, maar je spelers worden iets moeier.</span>';
    function kiesSpec(k, naam, uitleg){ return '<label class="cb-veld"><span style="font-weight:600;color:var(--ink);font-size:.88rem">' + naam + '</span><select data-spec="' + k + '"><option value="">De trainer kiest</option>' +
      club.spelers.slice().sort(function(a, b){ return volg(a) - volg(b) || b.kw - a.kw; }).map(function(s){ return '<option value="' + s.id + '"' + (opst.specialisten[k] === s.id ? ' selected' : '') + '>' + esc(s.naam) + ' (' + linie(s) + ', ' + s.kw + ')</option>'; }).join('') + '</select><span class="cb-klein">' + uitleg + '</span></label>'; }
    var specialisten = kiesSpec('aanvoerder', 'Aanvoerder', 'Op het veld: iets meer rust en kracht, en minder kaarten.') + kiesSpec('strafschop', 'Strafschopnemer', 'Neemt de strafschoppen, ook als eerste in een serie.') + kiesSpec('spelhervatting', 'Vrije trappen en hoekschoppen', 'Een goede nemer maakt spelhervattingen gevaarlijker.');
    var focus = '<div class="cb-seg cb-vier">' + [['', 'Geen'], ['aanval', 'Aanvallen'], ['verdediging', 'Verdedigen'], ['spelhervattingen', 'Spelhervattingen']].map(function(x){ return '<button type="button" data-focus="' + x[0] + '" aria-pressed="' + ((opst.focus || '') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<span class="cb-klein">Waar je elftal deze week extra op traint. Dat geeft een kleine bonus in de wedstrijden van deze week; maandag kies je opnieuw.</span>';
    var tabInhoud = opstTab === 'verdedigen' ? thuisUit + keuzes(['druk', 'linie', 'tempo']) : opstTab === 'wedstrijd' ? thuisUit + keuzes(['planB', 'wissels']) + geheim :
      opstTab === 'spec' ? specialisten : opstTab === 'training' ? focus : thuisUit + keuzes(['stijl', 'via', 'breedte']);
    var samenvatting = ['stijl', 'via', 'druk', 'linie', 'tempo'].map(function(k){ return (C.TACTIEK[k].keuzes.filter(function(x){ return x[0] === set[k]; })[0] || [0, ''])[1]; }).join(' · ');
    $('cb-opstelling').innerHTML = '<div class="cb-opst"><section class="cb-kaart"><div class="cb-rij"><h2>Opstelling' + (tg && !tg.vrij ? ' tegen ' + esc(tg.naam) : '') + '</h2><span class="cb-hand" id="cbOpgeslagen">' + (bewaarTimer ? 'even opslaan...' : 'opgeslagen') + '</span></div>' +
      '<div class="cb-rij"><div class="cb-seg" role="group" aria-label="Formatie">' + Object.keys(C.FORMATIES).map(function(f){ return '<button type="button" data-form="' + f + '" aria-pressed="' + (f === opst.formatie) + '">' + f + '</button>'; }).join('') + '</div>' +
      '<span class="cb-klein">' + esc(C.FORMUITLEG[opst.formatie] || '') + ' Klik of sleep een speler naar een andere plek of naar de bank om te wisselen.</span></div>' + adviesHtml +
      '<div class="cb-veldvak' + (rechtop ? ' staand' : '') + '" id="cbVeld">' + veldLijnen(rechtop) + plekken + '<span class="cb-hand" style="position:absolute;right:12px;top:8px;color:#FCDED6">' + (rechtop ? 'we spelen naar boven' : 'we spelen naar rechts') + '</span></div>' +
      '<div class="cb-bankvak"><div class="cb-rij"><h3>Bank</h3><button type="button" class="cb-knop cb-rand cb-smal" id="cbBeste">Beste elf kiezen</button></div><div class="cb-bankgrid">' + bank + '</div></div></section>' +
      '<aside class="cb-kol">' + scoutKaart(tg) +
      '<div class="cb-kaart cb-tactiekkaart"><div class="cb-rij"><h3>Tactiek' + (opst.tactiekUit ? (opst.bewerk === 'uit' ? ' · uit' : ' · thuis') : '') + '</h3></div><p class="cb-samenvatting">' + esc(samenvatting) + '</p>' +
        '<div class="cb-kasttabs" role="tablist" aria-label="Onderdeel van je tactiek">' + TTABS.map(function(x){ return '<button type="button" role="tab" data-ttab="' + x[0] + '" aria-selected="' + (opstTab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-kastvak">' + tabInhoud + '</div></div></aside></div>';
  }
  function beste(){ opst.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: s.fit, fitT: nu(), geschorst: s.geschorst }; }), opst.formatie, nu()); return ''; }
  /* de assistent wisselt: geschorste spelers eruit, of de moeste basisspeler voor een frissere van de bank */
  function assistentWissel(wat){
    var pl = C.plekken(opst.formatie), uit = [];
    function vervanger(i, eis){
      var p = pl[i];
      return club.spelers.filter(function(c){ return opst.basis.indexOf(c.id) < 0 && !c.geschorst && fitAftrap(c) >= eis && C.pasBij(rol(c), p.rol) >= 0.9; })
        .sort(function(a, b){ return b.kw * (0.4 + 0.6 * fitAftrap(b) / 100) - a.kw * (0.4 + 0.6 * fitAftrap(a) / 100); })[0];
    }
    var volgorde = opst.basis.map(function(id, i){ return i; }).filter(function(i){ var s = speler(opst.basis[i]); return s && (wat === 'geschorst' ? s.geschorst : fitAftrap(s) < 70); })
      .sort(function(a, b){ return fitAftrap(speler(opst.basis[a])) - fitAftrap(speler(opst.basis[b])); });
    for (var k = 0; k < volgorde.length; k++){
      var i = volgorde[k], s = speler(opst.basis[i]), c = vervanger(i, wat === 'geschorst' ? 0 : fitAftrap(s) + 10);
      if (!c) continue;
      opst.basis[i] = c.id; uit.push(s.naam + ' eruit, ' + c.naam + ' erin');
      if (wat === 'moe') break;
    }
    return uit.length ? uit.join('; ') + '.' : '';
  }
  /* slepen: een speler naar een andere plek of naar de bank (klikken kan ook) */
  var sleep = null;
  function plekVan(el){ return el.hasAttribute('data-plek') ? { veld: true, i: +el.getAttribute('data-plek') } : { veld: false, id: el.getAttribute('data-bank') }; }
  $('cb-opstelling').addEventListener('dragstart', function(e){
    var el = e.target.closest && e.target.closest('[data-plek],[data-bank]'); if (!el) return;
    sleep = plekVan(el); gekozen = null; el.classList.add('sleept');
    try { e.dataTransfer.setData('text/plain', el.getAttribute('data-plek') || el.getAttribute('data-bank')); e.dataTransfer.effectAllowed = 'move'; } catch (x){}
  });
  $('cb-opstelling').addEventListener('dragover', function(e){
    var el = sleep && e.target.closest('[data-plek],[data-bank]'); if (!el) return;
    var d = plekVan(el); if (!sleep.veld && !d.veld) return;
    e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch (x){}
    [].forEach.call($('cb-opstelling').querySelectorAll('.doel'), function(x){ if (x !== el) x.classList.remove('doel'); }); el.classList.add('doel');
  });
  $('cb-opstelling').addEventListener('dragend', function(){ sleep = null; [].forEach.call($('cb-opstelling').querySelectorAll('.doel,.sleept'), function(x){ x.classList.remove('doel', 'sleept'); }); });
  $('cb-opstelling').addEventListener('drop', function(e){
    var el = sleep && e.target.closest('[data-plek],[data-bank]'); if (!el) return;
    e.preventDefault();
    var a = sleep, b = plekVan(el); sleep = null;
    if (a.veld && b.veld){ if (a.i === b.i) return tekenOpstelling(); var x = opst.basis[b.i]; opst.basis[b.i] = opst.basis[a.i]; opst.basis[a.i] = x; }
    else if (a.veld) opst.basis[a.i] = b.id;
    else if (b.veld) opst.basis[b.i] = a.id;
    else return tekenOpstelling();
    tekenOpstelling(); bewaarOpstelling(); focusNa('#cbVeld');
  });
  /* wat je in de opstelling kiest: ook een aparte tactiek voor uitwedstrijden, specialisten en de training van de week */
  function nieuweOpst(bewerk){
    return { formatie: club.formatie, basis: club.basis.slice(), tactiek: C.tactiek(club.tactiek), tactiekUit: club.tactiekUit ? C.tactiek(club.tactiekUit) : null,
      specialisten: Object.assign({}, club.specialisten || {}), focus: club.focus || '', geheim: !!club.geheim, bewerk: club.tactiekUit && bewerk === 'uit' ? 'uit' : 'thuis' };
  }
  var opstTab = 'spel';
  var TTABS = [['spel', 'Spel'], ['verdedigen', 'Verdedigen'], ['wedstrijd', 'Wedstrijd'], ['spec', 'Specialisten'], ['training', 'Training']];
  /* de scout: wat je weet over de volgende tegenstander (nooit alles, en hij kan zich vergissen) */
  function scoutKaart(tg){
    if (!tg || tg.vrij) return '';
    var r = club.scoutRapport && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null, L = club.scout || 1, volgendePrijs = R.scoutNiveau[L + 1];
    var html = '<div class="cb-kaart cb-scout"><div class="cb-rij"><h3>Scout: ' + esc(tg.naam) + '</h3><span class="cb-klein">scoutniveau ' + L + '</span></div><div class="cb-stadionplaat cb-scoutplaat">' + scoutSvg(L) + '</div>';
    if (r){
      var bekend = {}; r.items.forEach(function(x){ bekend[x.k] = x; });
      var rijen = ['formatie', 'stijl', 'druk', 'via', 'linie', 'tempo', 'breedte', 'planB'].map(function(k){
        var x = bekend[k], naam = k === 'formatie' ? 'Formatie' : C.TACTIEK[k].naam;
        return '<li><span>' + naam + '</span>' + (x ? '<b>' + esc(x.label || x.w) + '</b><small class="' + (x.zeker ? 'zeker' : '') + '">' + (x.zeker ? 'zeker' : 'waarschijnlijk') + '</small>' : '<b class="onbekend">onbekend</b><small></small>') + '</li>';
      }).join('');
      html += '<ul class="cb-rapport">' + rijen + '</ul>' +
        (r.gevaar ? '<p class="cb-klein" style="margin:0">Gevaarlijkste speler: <b style="color:var(--ink)">' + esc(r.gevaar) + '</b>.</p>' : '') +
        (r.fit != null ? '<p class="cb-klein" style="margin:0">Hun basiself is ongeveer <b style="color:var(--ink)">' + r.fit + '%</b> fit.</p>' : '') +
        (r.geheim ? '<p class="cb-klein" style="margin:0">Let op: zij houden hun tactiek geheim, het rapport is minder zeker.</p>' : '') +
        '<p class="cb-tipregel">' + tegenTip(tg) + '</p>';
    } else {
      html += '<p class="cb-klein" style="margin:0">Wat gaat ' + esc(tg.naam) + ' spelen? Stuur een scout voor een rapport. Hij ziet nooit alles en kan zich vergissen; een betere scout ziet meer en vergist zich minder.</p>' +
        '<button type="button" class="cb-knop cb-oker cb-smal" id="cbScout"' + (club.munten < R.scoutPrijs ? ' disabled' : '') + '>Scout sturen · ' + R.scoutPrijs + ' munten</button>';
    }
    html += '<p class="cb-klein" style="margin:0">Hun formatie in de laatste wedstrijd: <b style="color:var(--ink)">' + esc(tg.formatie || 'onbekend') + '</b>.' +
      (tg.laatste ? ' <button type="button" class="cb-link" data-kijk="' + esc(tg.laatste.dag) + '|' + tg.laatste.div + '|' + tg.laatste.m + '">Hun laatste wedstrijd terugkijken</button>' : '') + '</p>' +
      (volgendePrijs ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbScoutNiveau"' + (club.munten < volgendePrijs ? ' disabled' : '') + '>Betere scout (niveau ' + (L + 1) + ') · ' + munt(volgendePrijs) + '</button>' : '');
    return html + '</div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('#cbScout, #cbScoutNiveau'); if (!b || b.disabled) return;
    b.disabled = true;
    api(b.id === 'cbScout' ? '/scout' : '/scoutniveau', {}).then(function(j){
      if (j.club){ club = j.club; tekenBalk(); naar(scherm, 'stil'); melding(b.id === 'cbScout' ? 'Je scout is terug met een rapport.' : 'Je scout is beter geworden.'); }
      else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; }
    });
  });
  /* de tip van de assistent: hoe je het best speelt tegen de tactiek van de volgende tegenstander */
  function tegenTip(tg){
    var r = club.scoutRapport && tg && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null;
    if (!tg || tg.vrij || !r) return '';
    var t = {}, tips = []; r.items.forEach(function(x){ t[x.k] = x.w; });
    if (t.druk === 'hoog') tips.push('zij zetten hoog druk: met <b>verdedigend</b> spelen counter je ze');
    if (t.linie === 'hoog') tips.push('hun verdediging staat hoog: <b>lange ballen</b> of <b>de vleugels</b> gaan erachter langs');
    if (t.linie === 'diep') tips.push('zij staan diep voor hun doel: <b>door het midden</b> kom je er moeilijk door, kies de vleugels');
    if (t.breedte === 'smal') tips.push('zij spelen smal: <b>de vleugels</b> liggen open');
    if (t.breedte === 'breed') tips.push('zij spelen breed: <b>door het midden</b> ligt het hart open');
    if (t.stijl === 'aanvallend') tips.push('zij spelen aanvallend: een <b>diepe linie</b> en de counter kunnen pijn doen');
    if (t.via === 'lang') tips.push('zij spelen veel lange ballen: met een <b>hoge linie</b> loop je risico');
    return tips.length ? 'Tip van je assistent: ' + tips.slice(0, 3).join('; ') + '. Maar let op: je scout kan zich vergissen.' : 'Tip van je assistent: in wat je scout zag, vallen geen uitschieters op. Speel je eigen spel.';
  }
  function bewaarOpstelling(){
    clearTimeout(bewaarTimer); var o = $('cbOpgeslagen'); if (o) o.textContent = 'even opslaan...';
    bewaarTimer = setTimeout(function(){
      api('/opstelling', opst).then(function(j){ bewaarTimer = 0; if (j.club){ club = j.club; opst = nieuweOpst(opst.bewerk); tekenBalk(); var o2 = $('cbOpgeslagen'); if (o2) o2.textContent = 'opgeslagen'; } else melding(j.fout || 'Opslaan lukte niet.'); });
    }, 500);
  }
  $('cb-opstelling').addEventListener('click', function(e){
    var f = e.target.closest('[data-form]'), tk = e.target.closest('[data-tk]'), p = e.target.closest('[data-plek]'), b = e.target.closest('[data-bank]');
    if (f){ opst.formatie = f.getAttribute('data-form'); opst.basis = herschik(opst.basis, opst.formatie); gekozen = null; }
    else if (tk){ (opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek)[tk.getAttribute('data-tk')] = tk.getAttribute('data-w'); }
    else if (e.target.closest('[data-ttab]')){ opstTab = e.target.closest('[data-ttab]').getAttribute('data-ttab'); tekenOpstelling(); focusNa('[data-ttab="' + opstTab + '"]'); return; }
    else if (e.target.closest('[data-bewerk]')){ opst.bewerk = e.target.closest('[data-bewerk]').getAttribute('data-bewerk'); tekenOpstelling(); focusNa('[data-bewerk="' + opst.bewerk + '"]'); return; }
    else if (e.target.closest('[data-focus]')){ opst.focus = e.target.closest('[data-focus]').getAttribute('data-focus'); tekenOpstelling(); bewaarOpstelling(); focusNa('[data-focus="' + opst.focus + '"]'); return; }
    else if (e.target.closest('[data-advies]')){
      var wat = e.target.closest('[data-advies]').getAttribute('data-advies'), r = wat === 'beste' ? beste() : assistentWissel(wat);
      if (r) melding(r); else if (wat !== 'beste'){ melding('Er zit niemand op de bank die frisser is voor die plek.'); return; }
      gekozen = null;
    }
    else if (e.target.closest('#cbBeste')){ opst.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: s.fit, fitT: nu(), geschorst: s.geschorst }; }), opst.formatie, nu()); gekozen = null; }
    else if (p){
      var i = +p.getAttribute('data-plek');
      if (!gekozen) gekozen = { veld: true, i: i };
      else if (gekozen.veld){ if (gekozen.i !== i){ var x = opst.basis[i]; opst.basis[i] = opst.basis[gekozen.i]; opst.basis[gekozen.i] = x; } gekozen = null; }
      else { opst.basis[i] = gekozen.id; gekozen = null; }
      if (gekozen){ tekenOpstelling(); focusNa('[data-plek="' + i + '"]'); return; }
    } else if (b){
      var id = b.getAttribute('data-bank');
      if (gekozen && gekozen.veld){ opst.basis[gekozen.i] = id; gekozen = null; }
      else if (gekozen && gekozen.id === id) gekozen = null;
      else { gekozen = { veld: false, id: id }; tekenOpstelling(); focusNa('[data-bank="' + id + '"]'); return; }
    } else return;
    tekenOpstelling(); bewaarOpstelling();
    var doel = f ? '[data-form="' + opst.formatie + '"]' : tk ? '[data-tk="' + tk.getAttribute('data-tk') + '"][data-w="' + tk.getAttribute('data-w') + '"]' : p ? '[data-plek="' + p.getAttribute('data-plek') + '"]' : b ? '#cbVeld' : '#cbBeste';
    focusNa(doel);
  });
  $('cb-opstelling').addEventListener('change', function(e){
    if (e.target.id === 'cbApartUit'){ opst.tactiekUit = e.target.checked ? C.tactiek(opst.tactiek) : null; opst.bewerk = e.target.checked ? 'uit' : 'thuis'; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbApartUit'); }
    else if (e.target.id === 'cbGeheim'){ opst.geheim = e.target.checked; bewaarOpstelling(); }
    else if (e.target.hasAttribute('data-spec')){ var k = e.target.getAttribute('data-spec'); if (e.target.value) opst.specialisten[k] = e.target.value; else delete opst.specialisten[k]; bewaarOpstelling(); }
  });
  var wasStaand = staand(), doekTimer = 0;
  window.addEventListener('resize', function(){ clearTimeout(doekTimer); doekTimer = setTimeout(function(){ if (scherm === 'wedstrijd' && wed && $('cbDoek')) tekenStadion(Math.max(1, Math.min(5, wed.thuis.stadion || 1)), wed.thuis.k1, wed.thuis.k2 || '#FBF6F1'); }, 150); });
  window.addEventListener('resize', function(){ if (staand() !== wasStaand){ wasStaand = staand(); if (scherm === 'opstelling' && club) tekenOpstelling(); } });
  function focusNa(sel){ var el = $('cb-opstelling').querySelector(sel); if (el){ if (!el.hasAttribute('tabindex') && el.tagName !== 'BUTTON') el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }

  /* ---------- de wedstrijd terugkijken ---------- */
  var wedKeuze = null, wed = null, speler2 = null;
  function stopWedstrijd(){ if (speler2){ cancelAnimationFrame(speler2.raf); speler2 = null; } }
  function laatsteWedstrijd(){ var n = (club.nieuws || []).filter(function(x){ return x.s === 'wedstrijd' || x.s === 'vrij' || (x.s === 'beker' && !x.walk); })[0]; return n ? { dag: n.dag, div: n.div, m: n.m } : null; }
  function tekenWedstrijd(){
    stopWedstrijd();
    var k = wedKeuze || laatsteWedstrijd();
    if (!k){
      $('cb-wedstrijd').innerHTML = '<div class="cb-wed"><div class="cb-kaart"><h2>Nog geen wedstrijd gespeeld</h2><p class="cb-klein">Je eerste wedstrijd is ' + tijdTekst((liga && liga.volgende) || C.volgendeWedstrijd(nu())) + '. Daarna kun je hem hier terugkijken, van boven, met alle kansen en goals.</p><button type="button" class="cb-knop cb-rand" data-naar="opstelling">Opstelling kiezen</button></div><aside class="cb-kol">' + oefenKaart() + '</aside></div>';
      return;
    }
    $('cb-wedstrijd').innerHTML = '<div class="cb-kaart"><p class="cb-klein">De wedstrijd wordt geladen...</p></div>';
    api(k.oefen ? '/oefen' : '/wedstrijd?dag=' + encodeURIComponent(k.dag) + '&div=' + k.div + '&m=' + k.m).then(function(w){
      if (!w.sim){ $('cb-wedstrijd').innerHTML = '<div class="cb-kaart"><h2>Deze wedstrijd is er niet meer</h2><p class="cb-klein">' + esc(w.fout || '') + '</p></div>'; return; }
      wed = w; wedKeuze = k; toonWedstrijd();
    });
  }
  /* een korte uitleg waarom het zo afliep: balbezit, afwerking, tactiek tegen tactiek, rood, plan B, vermoeidheid */
  function waarom(w){
    var sim = w.sim, nm = [w.thuis.naam, w.uit.naam], s = sim.score, uit = [];
    var tk = [C.tactiek((sim.tactiek || [])[0]), C.tactiek((sim.tactiek || [])[1])], heeftTk = !!sim.tactiek;
    var meer = sim.bezit[0] >= sim.bezit[1] ? 0 : 1;
    if (Math.abs(sim.bezit[0] - sim.bezit[1]) >= 12) uit.push(esc(nm[meer]) + ' had veel meer de bal (' + sim.bezit[meer] + '%)' + (s[meer] < s[1 - meer] ? ', maar kon er niets mee.' : '.'));
    [0, 1].forEach(function(k){
      var od = sim.opDoel[k], g = s[k];
      if (od >= 4 && g <= od * 0.2) uit.push(esc(nm[k]) + ' schoot ' + od + ' keer op doel en scoorde ' + (g === 1 ? 'maar een keer' : g ? 'maar ' + g + ' keer' : 'niet') + ': de afwerking was zwak of de keeper sterk.');
      else if (g >= 2 && g >= od * 0.6) uit.push(esc(nm[k]) + ' maakte bijna elke kans af (' + g + ' van ' + od + ' op doel).');
    });
    if (heeftTk) [0, 1].forEach(function(k){
      var a = tk[k], d = tk[1 - k], n = esc(nm[k]), m = esc(nm[1 - k]);
      if (d.linie === 'hoog' && (a.via === 'lang' || a.via === 'vleugels')) uit.push(n + ' speelde ' + (a.via === 'lang' ? 'lange ballen' : 'via de vleugels') + ' achter de hoge linie van ' + m + '. Dat werkte.');
      if (d.linie === 'diep' && a.via === 'midden') uit.push(n + ' zocht het door het midden, maar ' + m + ' stond diep en dicht.');
      if (a.stijl === 'verdedigend' && d.druk === 'hoog') uit.push(n + ' liet ' + m + ' komen en counterde op hun hoge druk.');
      if (d.breedte === 'smal' && a.via === 'vleugels') uit.push(m + ' speelde smal, dus de vleugels van ' + n + ' lagen open.');
      if (d.breedte === 'breed' && a.via === 'midden') uit.push(m + ' speelde breed, dus het midden lag open voor ' + n + '.');
    });
    sim.momenten.forEach(function(x){
      if (x.s === 'rood') uit.push(esc(x.naam) + ' (' + esc(nm[x.k]) + ') kreeg in minuut ' + x.m + ' rood; daarna speelde ' + esc(nm[x.k]) + ' met tien.');
      if (x.s === 'tactiek') uit.push('Minuut ' + x.m + ': ' + esc(x.tekst));
    });
    if (sim.moeKost) [0, 1].forEach(function(k){ if (sim.moeKost[k] >= 20) uit.push(esc(nm[k]) + ' liep zich leeg (hoge druk of een snel tempo): de spelers zijn na deze wedstrijd extra moe.'); });
    if (!uit.length) uit.push('Een gelijkopgaande wedstrijd: geen van beide ploegen had echt een voordeel.');
    return '<div class="cb-kaart cb-waarom"><h3>Waarom deze uitslag?</h3><ul>' + uit.slice(0, 5).map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      (heeftTk ? '' : '<p class="cb-klein" style="margin:0">Van deze wedstrijd is de tactiek niet bewaard.</p>') + '</div>';
  }
  /* de schotenkaart: waar elke ploeg vandaan schoot, en hoe het afliep. Een ploeg speelt naar rechts (thuis) of links (uit) */
  function schotenKaart(w, ring){
    var sim = w.sim, nm = [w.thuis.naam, w.uit.naam], sch = (sim.momenten || []).filter(function(x){ return x.pad && x.pad.length >= 2 && (x.s === 'goal' || x.s === 'redding' || x.s === 'naast'); });
    if (!sch.length) return '';
    var X = function(v){ return (2 + v * 1.01).toFixed(1); }, Y = function(v){ return (2 + v * 0.64).toFixed(1); };
    var lijnen = '<g fill="none" stroke="#EEF2FF" stroke-width=".45" opacity=".5"><rect x="2" y="2" width="101" height="64"/><path d="M52.5 2V66"/><circle cx="52.5" cy="34" r="9.15"/><rect x="2" y="13.85" width="16.5" height="40.3"/><rect x="86.5" y="13.85" width="16.5" height="40.3"/><rect x="2" y="24.84" width="5.5" height="18.32"/><rect x="97.5" y="24.84" width="5.5" height="18.32"/></g>';
    var tel = [{ s: 0, d: 0, g: 0 }, { s: 0, d: 0, g: 0 }];
    var punten = sch.map(function(x){
      var van = x.pad[x.pad.length - 2], naar = x.pad[x.pad.length - 1], k = x.k, kl = ring[k], t = tel[k];
      t.s++; if (x.s !== 'naast') t.d++; if (x.s === 'goal') t.g++;
      var titel = x.m + "' " + x.naam + ' (' + nm[k] + '): ' + (x.s === 'goal' ? 'goal' : x.s === 'redding' ? 'gered' : 'naast') + (x.sh === 'pen' ? ', strafschop' : x.sh === 'hoek' ? ', uit een hoekschop' : x.sh === 'vrij' ? ', uit een vrije trap' : '');
      var lijn = '<path d="M' + X(van[0]) + ' ' + Y(van[1]) + 'L' + X(naar[0]) + ' ' + Y(naar[1]) + '" stroke="' + kl + '" stroke-width="' + (x.s === 'goal' ? '.7' : '.35') + '" opacity="' + (x.s === 'goal' ? '.9' : '.45') + '"' + (x.s === 'naast' ? ' stroke-dasharray="1 1"' : '') + '/>';
      var stip = x.s === 'goal' ? '<circle cx="' + X(van[0]) + '" cy="' + Y(van[1]) + '" r="2.3" fill="' + kl + '" stroke="#14224C" stroke-width=".5"/>'
        : x.s === 'redding' ? '<circle cx="' + X(van[0]) + '" cy="' + Y(van[1]) + '" r="1.7" fill="#14224C" stroke="' + kl + '" stroke-width=".7"/>'
        : '<path d="M' + (+X(van[0]) - 1.2) + ' ' + (+Y(van[1]) - 1.2) + 'l2.4 2.4m0 -2.4l-2.4 2.4" stroke="' + kl + '" stroke-width=".6"/>';
      return '<g><title>' + esc(titel) + '</title>' + lijn + stip + '</g>';
    }).join('');
    return '<div class="cb-kaart cb-schoten"><h3>Schotenkaart</h3><p class="cb-klein" style="margin:0 0 8px">Elk schot op de plek waar het genomen werd. ' + esc(nm[0]) + ' speelt naar rechts, ' + esc(nm[1]) + ' naar links.</p>' +
      '<svg viewBox="0 0 105 68" role="img" aria-label="Schotenkaart: ' + esc(nm[0]) + ' ' + tel[0].s + ' schoten, ' + esc(nm[1]) + ' ' + tel[1].s + ' schoten"><rect width="105" height="68" rx="2" fill="#14224C"/>' + lijnen + punten + '</svg>' +
      '<ul class="cb-schotlegenda"><li><i class="goal"></i>goal</li><li><i class="gered"></i>gered</li><li><i class="naast">&times;</i>naast</li></ul>' +
      '<div class="cb-schottel">' + [0, 1].map(function(k){ return '<p><i style="background:' + ring[k] + '"></i><b>' + esc(nm[k]) + '</b> ' + tel[k].s + (tel[k].s === 1 ? ' schot' : ' schoten') + ', ' + tel[k].d + ' op doel, ' + tel[k].g + (tel[k].g === 1 ? ' goal' : ' goals') + (tel[k].d ? ' (' + Math.round(tel[k].g / tel[k].d * 100) + '% van de schoten op doel erin)' : '') + '</p>'; }).join('') + '</div></div>';
  }
  function verschilKleur(a, b){ var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.abs((x >> 16) - (y >> 16)) + Math.abs(((x >> 8) & 255) - ((y >> 8) & 255)) + Math.abs((x & 255) - (y & 255)); }
  function toonWedstrijd(){
    var w = wed, sim = w.sim, ploeg = [w.thuis, w.uit];
    /* de ring van een ploeg: zijn eerste kleur, tenzij die wegvalt op het blauwe veld of op de kleur van de thuisploeg */
    function zichtbaar(k){ return ['#204ECF', '#14224C', '#1A1C24', '#163A9E'].every(function(x){ return verschilKleur(k, x) >= 170; }) && verschilKleur(k, '#F2D649') >= 90; }
    /* de uitploeg: eerst zijn eigen kleur, botst die met de thuisploeg dan het uittenue, anders een vaste kleur die wel afsteekt */
    function ringVan(c, niet){ var kies = (niet ? [c.k1, c.uitK1, c.uitK2, c.k2] : [c.k1, c.k2]).concat(['#FBF6F1', '#F26749', '#EA9836', '#83A5F2']).filter(function(k){ return k && /^#[0-9a-fA-F]{6}$/.test(k) && zichtbaar(k); }); if (!niet) return kies[0] || '#FBF6F1'; var goed = kies.filter(function(k){ return verschilKleur(k, niet) >= 200; }); return goed[0] || kies.sort(function(p, q){ return verschilKleur(q, niet) - verschilKleur(p, niet); })[0]; }
    var r0 = ringVan(w.thuis), ring = [r0, ringVan(w.uit, r0)];
    var bron = liga && liga.laatste && liga.laatste.dag === w.dag && liga.laatste.div === w.div ? liga.laatste : kijkData[w.div] && kijkData[w.div].laatste && kijkData[w.div].laatste.dag === w.dag ? kijkData[w.div].laatste : null;
    var andere = bron ? bron.wedstrijden : [];
    var eerder = (club.nieuws || []).filter(function(x){ return x.s === 'wedstrijd' || x.s === 'oefen' || x.s === 'vrij' || (x.s === 'beker' && !x.walk); });
    var deze = !wedKeuze ? '' : wedKeuze.oefen ? (club.oefen && club.oefen.sleutel ? 'oefen:' + club.oefen.sleutel : '') : wedSleutel(wedKeuze), verstop = !!deze && eerder.some(function(x){ return wedSleutel(x) === deze && ongezien(x); });
    $('cb-wedstrijd').innerHTML = '<div class="cb-wed"><section class="cb-kaart">' +
      '<div class="cb-rij"><h2>' + (w.oefen ? 'Oefenwedstrijd' : w.beker ? 'Klassenbeker, ' + esc(w.rondeNaam) : w.vrij ? 'Vriendschappelijk, vrij in ronde ' + w.ronde : 'Speelronde ' + w.ronde) + ' · ' + esc(w.thuis.naam) + ' tegen ' + esc(w.uit.naam) + '</h2><span class="cb-klein">gespeeld ' + tijdTekst(w.gespeeld) + '</span></div>' +
      '<div class="cb-bord"><div><b>' + esc(w.thuis.naam) + '</b>' + logo(w.thuis, 34) + '</div><div class="cb-score"><b id="cbScore">0 - 0</b><span id="cbMinuut">aftrap</span></div><div>' + logo(w.uit, 34) + '<b>' + esc(w.uit.naam) + '</b></div></div>' +
      (function(){
        var mk = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1;
        return '<div class="cb-wiewie">' + [0, 1].map(function(k){ return '<span class="' + (mk < 0 ? '' : k === mk ? 'eigen' : 'ander') + '"><i style="--ring:' + ring[k] + '"></i>' + (k === mk ? 'Jouw spelers: ' : '') + esc(ploeg[k].naam) + '</span>'; }).join('') + '</div>';
      })() +
      '<div class="cb-tkbalk"><span id="cbTk0"></span><span id="cbTk1"></span></div>' +
      '<div class="cb-lens' + (staand() ? ' staand' : '') + '" id="cbLens"><div class="cb-stadion cb-3dst niv' + Math.max(1, Math.min(5, w.thuis.stadion || 1)) + (staand() ? ' staand' : '') + '" id="cbStadion" style="--t1:' + w.thuis.k1 + ';--t2:' + (w.thuis.k2 || '#FBF6F1') + ';--rij:' + (22 + 5 * Math.min(5, w.thuis.stadion || 1)) + 'px">' +
        '<canvas class="cb-doek" id="cbDoek" aria-hidden="true"></canvas>' +
        '<div class="cb-scorebord" aria-hidden="true"><span>' + esc(w.thuis.naam) + '</span><b id="cbScorebord">0 - 0</b><span>' + esc(w.uit.naam) + '</span></div>' +
        '<span class="cb-stadionnaam">' + esc(w.thuis.stadionNaam || 'Stadion van ' + w.thuis.naam) + '</span>' +
      '<i class="cb-mast lb"></i><i class="cb-mast rb"></i><i class="cb-mast lo"></i><i class="cb-mast ro"></i>' +
      '<div class="cb-veldvak cb-3d' + (staand() ? ' staand' : '') + '" id="cbWedVeld" style="transform:rotateX(' + kantelNu() + 'deg)"><div class="cb-wand n"></div><div class="cb-wand z"></div><div class="cb-wand w"></div><div class="cb-wand o"></div>' + veldLijnen(staand()) + '<svg class="cb-passlijn" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g id="cbLinG"></g><line id="cbPassL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/><line id="cbBuitenL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/></svg><div id="cbMannen"></div>' +
        '<i class="cb-spoor" id="cbSpoor0"></i><i class="cb-spoor" id="cbSpoor1"></i><i class="cb-spoor" id="cbSpoor2"></i><i class="cb-spoor" id="cbSpoor3"></i>' +
        '<i class="cb-balschaduw" id="cbBalSchaduw"></i><i class="cb-bal" id="cbBal"></i><span class="cb-naamkaart" id="cbNaamkaart" hidden></span><i class="cb-net" id="cbNet"></i><i class="cb-vlag" id="cbVlag" hidden><b></b></i><div id="cbVonken"></div></div></div><span class="cb-herhaal" id="cbHerhaal" hidden>Herhaling</span><div class="cb-wisselbord" id="cbWbord" hidden></div><div class="cb-pensbord" id="cbPensBord" hidden></div><p class="cb-roep" id="cbRoep" hidden></p></div>' +
      '<div class="cb-bediening"><button type="button" class="cb-knop cb-rand cb-smal" id="cbPauze">Pauze</button><button type="button" class="cb-knop cb-rand cb-smal" id="cbSnel">Snelheid 1×</button>' +
      '<button type="button" class="cb-knop cb-rand cb-smal" id="cbKansen" aria-pressed="false">Alleen de kansen</button>' +
      '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLinies" aria-pressed="false">Linies</button>' +
      '<button type="button" class="cb-knop cb-rand cb-smal" id="cbGeluid" aria-pressed="false">Geluid uit</button>' +
      '<label class="cb-tijdlijn"><span class="sronly">Waar in de wedstrijd</span><input type="range" min="0" max="1000" value="0" id="cbSchuif"><span id="cbStreepjes"></span></label>' +
      '<button type="button" class="cb-knop cb-rand cb-smal" id="cbEind">Naar het eindsignaal</button></div></section>' +
      '<aside class="cb-kol"><div class="cb-kaart"><h3>Verslag</h3><ol class="cb-verslag" id="cbVerslag" aria-live="polite"></ol></div>' +
      '<div class="cb-kaart"><h3>Cijfers</h3><div id="cbCijfers"></div></div>' +
      '<div id="cbNaWed"' + (verstop ? ' hidden' : '') + '>' + waarom(w) + '<div id="cbHeat"></div>' + schotenKaart(w, ring) + (andere.length ? '<div class="cb-kaart"><h3>Uitslagen van deze ronde</h3><ul class="cb-uitslagen">' + andere.map(function(a){ return '<li><button type="button" data-kijk="' + esc(w.dag) + '|' + w.div + '|' + a.m + '"' + (!wedKeuze.oefen && a.m === wedKeuze.m ? ' aria-current="true"' : '') + '><span>' + esc(a.t) + '</span><b>' + a.s[0] + ' - ' + a.s[1] + '</b><span>' + esc(a.u) + '</span></button></li>'; }).join('') + '</ul></div>' : '') +
      (eerder.length > 1 ? '<div class="cb-kaart"><h3>Je vorige wedstrijden</h3><ul class="cb-nieuws">' + eerder.slice(0, 5).map(nieuwsRegel).join('') + '</ul></div>' : '') +
      '</div></aside></div>';
    requestAnimationFrame(function(){ tekenStadion(Math.max(1, Math.min(5, w.thuis.stadion || 1)), w.thuis.k1, w.thuis.k2 || '#FBF6F1'); });
    startSpeler(w, ring, ploeg, verstop ? function(){
      markeer(deze);
      var em = $('cbNaWed'); if (em){ em.hidden = false; var lijst = em.querySelector('.cb-nieuws'); if (lijst) lijst.innerHTML = eerder.slice(0, 5).map(nieuwsRegel).join(''); }
    } : null);
  }
  /* de herhaling: elke minuut een stukje, langer bij een kans */
  /* ---------- het stadion in de herhaling: echte 3D-tribunes, met de hand geprojecteerd op een canvas ----------
     Dezelfde camera als het veld (CSS: perspective 1100px vanuit het midden bovenaan, veld 32 graden gekanteld om
     zijn onderrand). Een ring om het veld met afgeronde hoeken; per niveau meer: 1 hoofdtribune, 2 een tweede,
     3 rondom, 4 een tweede ring en een dak, 5 hoger met lichtmasten. Een keer tekenen per wedstrijd. */
  function hexRgb(h){ var x = parseInt(String(h || '#888888').slice(1), 16); return [(x >> 16) & 255, (x >> 8) & 255, x & 255]; }
  function tint(rgb, f){ return 'rgb(' + rgb.map(function(c){ return Math.max(0, Math.min(255, Math.round(c * f))); }).join(',') + ')'; }
  function tekenStadion(niveau, k1, k2){
    var st = $('cbStadion'), veld = $('cbWedVeld'), doek = $('cbDoek');
    if (!st || !veld || !doek || !doek.getContext) return;
    var W = st.offsetWidth, H = st.offsetHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1);
    doek.width = Math.round(W * dpr); doek.height = Math.round(H * dpr);
    var g = doek.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var P = 1100, ox = W / 2, oy = 0, th = KANTEL * Math.PI / 180, ct = Math.cos(th), sn = Math.sin(th);
    var fx = veld.offsetLeft, fy = veld.offsetTop, fw = veld.offsetWidth, fh = veld.offsetHeight;
    var klein = fw < 500, schaal = klein ? 0.62 : 1;
    /* (u, v, z): u naar rechts, v naar beneden over het veld, z omhoog uit het gras */
    function proj(u, v, z){
      var X = fx + u, Y = fy + fh + (v - fh) * ct - z * sn, Z = (v - fh) * sn + z * ct, f = P / (P - Z);
      return { x: ox + (X - ox) * f, y: oy + (Y - oy) * f, Z: Z, f: f };
    }
    /* een punt op de ring op afstand d van het veld: vier rechte stukken en vier kwartcirkels */
    var NZ = 18, NB = 7;
    function ringPunt(d, deel, t){
      var r = d;
      if (deel === 0) return { u: t * fw, v: -d, z0: 'n' };
      if (deel === 2) return { u: fw + d, v: t * fh, z0: 'o' };
      if (deel === 4) return { u: fw - t * fw, v: fh + d, z0: 'z' };
      if (deel === 6) return { u: -d, v: fh - t * fh, z0: 'w' };
      var hoek = [Math.PI, 0, Math.PI * 1.5, Math.PI * 0.5][0], c;
      if (deel === 1){ c = { u: fw, v: 0 }; hoek = -Math.PI / 2 + t * Math.PI / 2; }
      if (deel === 3){ c = { u: fw, v: fh }; hoek = t * Math.PI / 2; }
      if (deel === 5){ c = { u: 0, v: fh }; hoek = Math.PI / 2 + t * Math.PI / 2; }
      if (deel === 7){ c = { u: 0, v: 0 }; hoek = Math.PI + t * Math.PI / 2; }
      return { u: c.u + Math.cos(hoek) * r, v: c.v + Math.sin(hoek) * r, z0: 'h' };
    }
    /* de stappen langs de ring (de hoeken alleen als er rondom tribunes zijn) */
    var kanten = niveau >= 3 ? ['n', 'o', 'z', 'w'] : niveau === 2 ? ['n', 'w'] : ['n'];
    var rondom = niveau >= 3, stappen = [];
    [[0, 'n'], [1, 'h'], [2, 'o'], [3, 'h'], [4, 'z'], [5, 'h'], [6, 'w'], [7, 'h']].forEach(function(x){
      var deel = x[0], recht = x[1] !== 'h';
      if (recht && kanten.indexOf(x[1]) < 0) return;
      if (!recht && !rondom) return;
      var n = recht ? NZ : NB;
      for (var i = 0; i < n; i++) stappen.push({ deel: deel, t0: i / n, t1: (i + 1) / n, kant: x[1], eind: recht && !rondom && (i === 0 || i === n - 1) ? (i === 0 ? 'begin' : 'eind') : '' });
    });
    /* het profiel: [afstand tot het veld, hoogte] van onder naar boven */
    var m = 16 * schaal, rij = 7.5 * schaal, op = 4.6 * schaal, profiel = [[m, 0], [m, 9 * schaal]];
    var rijen1 = (niveau >= 5 ? 8 : niveau >= 4 ? 7 : 5 + niveau);
    for (var k = 1; k <= rijen1; k++) profiel.push([m + k * rij, 9 * schaal + k * op]);
    var top1 = profiel[profiel.length - 1], tweede = niveau >= 4;
    if (tweede){
      /* de omloop, de wand van de tweede ring en de tweede ring zelf (steiler) */
      profiel.push([top1[0] + 9 * schaal, top1[1]]); profiel.push([top1[0] + 9 * schaal, top1[1] + 10 * schaal]);
      var b2 = profiel[profiel.length - 1], rijen2 = niveau >= 5 ? 7 : 5;
      for (var k2 = 1; k2 <= rijen2; k2++) profiel.push([b2[0] + k2 * 6.5 * schaal, b2[1] + k2 * 6.2 * schaal]);
    }
    var top = profiel[profiel.length - 1];
    /* de vlakken verzamelen, met diepte, zodat we van achter naar voor kunnen schilderen */
    var vlakken = [], c1 = hexRgb(k1), c2 = hexRgb(k2), stoel = hexRgb('#34418C'), wand = hexRgb('#141B3E'), licht = [0.25, -0.55, 0.8];
    function norm(a, b, c){
      var ux = b.u - a.u, uy = b.v - a.v, uz = b.z - a.z, vx = c.u - a.u, vy = c.v - a.v, vz = c.z - a.z;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      return (nx * licht[0] + ny * licht[1] + nz * licht[2]) / l;
    }
    function vlak(pts, kleur, soort, extra){
      var pr = pts.map(function(q){ return proj(q.u, q.v, q.z); }), Z = pr.reduce(function(a, q){ return a + q.Z; }, 0) / pr.length;
      vlakken.push({ pr: pr, pts: pts, Z: Z, kleur: kleur, soort: soort, extra: extra });
    }
    function P3(d, s, t, z){ var q = ringPunt(d, s.deel, t); return { u: q.u, v: q.v, z: z }; }
    var zaad = 7;
    function kans(){ zaad = (zaad * 9301 + 49297) % 233280; return zaad / 233280; }
    stappen.forEach(function(s){
      for (var i = 0; i < profiel.length - 1; i++){
        var a = profiel[i], b = profiel[i + 1];
        var q = [P3(a[0], s, s.t0, a[1]), P3(a[0], s, s.t1, a[1]), P3(b[0], s, s.t1, b[1]), P3(b[0], s, s.t0, b[1])];
        var stoelen = b[1] > a[1] && b[0] > a[0], verticaal = b[0] === a[0];
        var licht2 = 0.62 + 0.5 * Math.max(0, norm(q[0], q[1], q[3]));
        vlak(q, tint(verticaal ? wand : stoel, verticaal ? 0.9 : licht2), stoelen ? 'stoel' : 'wand', stoelen ? { rij: i } : null);
      }
      /* de achterwand en het dak */
      var achter = [P3(top[0], s, s.t0, 0), P3(top[0], s, s.t1, 0), P3(top[0], s, s.t1, top[1]), P3(top[0], s, s.t0, top[1])];
      vlak(achter, tint(wand, 0.7), 'wand');
      if (tweede){
        var dh = top[1] + 14 * schaal, overstek = (top[0] - m) * 0.55;
        var dak = [P3(top[0] + 3, s, s.t0, dh), P3(top[0] + 3, s, s.t1, dh), P3(top[0] - overstek, s, s.t1, dh - 4), P3(top[0] - overstek, s, s.t0, dh - 4)];
        vlak(dak, 'rgba(232,236,248,.93)', 'dak');
      }
      /* open uiteinden (niveau 1 en 2): een zijwand met het profiel */
      if (s.eind){
        var t = s.eind === 'begin' ? s.t0 : s.t1, kap = profiel.map(function(p2){ return P3(p2[0], s, t, p2[1]); });
        kap.push(P3(top[0], s, t, 0)); kap.push(P3(m, s, t, 0));
        vlak(kap, tint(wand, 1.1), 'wand');
      }
    });
    /* de reclameborden langs het veld (alleen langs de rechte stukken met een tribune) */
    var borden = [], bordKleuren = ['#F26749', '#14224C', '#EA9836', '#204ECF'];
    stappen.forEach(function(s, i){
      if (s.kant === 'h') return;
      var q = [P3(m * 0.45, s, s.t0, 0), P3(m * 0.45, s, s.t1, 0), P3(m * 0.45, s, s.t1, 7 * schaal), P3(m * 0.45, s, s.t0, 7 * schaal)];
      vlak(q, bordKleuren[Math.floor(i / 3) % 4], 'bord');
    });
    /* het gras rond het veld */
    var gras = [proj(-m * 0.8, -m * 0.8, 0), proj(fw + m * 0.8, -m * 0.8, 0), proj(fw + m * 0.8, fh + m * 0.8, 0), proj(-m * 0.8, fh + m * 0.8, 0)];
    g.fillStyle = '#163A9E'; g.beginPath(); gras.forEach(function(q, i){ i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }); g.closePath(); g.fill();
    vlakken.sort(function(a, b){ return a.Z - b.Z; });
    vlakken.forEach(function(vk){
      g.beginPath(); vk.pr.forEach(function(q, i){ i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }); g.closePath();
      g.fillStyle = vk.kleur; g.fill();
      if (vk.soort === 'stoel'){
        /* een rand voor de rij en het publiek: stipjes langs het midden van de rij */
        g.strokeStyle = 'rgba(11,16,41,.45)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(vk.pr[0].x, vk.pr[0].y); g.lineTo(vk.pr[1].x, vk.pr[1].y); g.stroke();
        var p0 = vk.pts[0], p1 = vk.pts[1], p3 = vk.pts[3], lang = Math.hypot(p1.u - p0.u, p1.v - p0.v), n = Math.max(1, Math.round(lang / (6.5 * schaal)));
        var vol = [0, 0.5, 0.62, 0.74, 0.86, 0.95][niveau];
        for (var j = 0; j < n; j++){
          var f = (j + 0.5) / n, u = p0.u + (p1.u - p0.u) * f + (p3.u - p0.u) * 0.5, v = p0.v + (p1.v - p0.v) * f + (p3.v - p0.v) * 0.5, z = p0.z + (p3.z - p0.z) * 0.5 + 1.2;
          var x = kans(); if (x > vol) continue;
          var q = proj(u, v, z), kl = x < vol * 0.62 ? c1 : x < vol * 0.9 ? c2 : [200, 208, 232];
          g.fillStyle = tint(kl, 0.62 + kans() * 0.22); g.beginPath(); g.arc(q.x, q.y, 1.45 * q.f * schaal, 0, 6.283); g.fill();
        }
      } else if (vk.soort === 'dak'){
        g.strokeStyle = 'rgba(11,16,41,.5)'; g.lineWidth = 0.8; g.stroke();
      } else if (vk.soort === 'bord'){
        g.strokeStyle = 'rgba(251,246,241,.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(vk.pr[3].x, vk.pr[3].y); g.lineTo(vk.pr[2].x, vk.pr[2].y); g.stroke();
      }
    });
    /* niveau 5: vier lichtmasten met een gloed */
    if (niveau >= 5){
      var uit = top[0] + 22 * schaal;
      [[-uit * 0.75, -uit * 0.75], [fw + uit * 0.75, -uit * 0.75], [fw + uit * 0.75, fh + uit * 0.75], [-uit * 0.75, fh + uit * 0.75]].forEach(function(mp){
        var voet = proj(mp[0], mp[1], 0), kop = proj(mp[0], mp[1], top[1] + 70 * schaal);
        g.strokeStyle = '#8F9BC4'; g.lineWidth = 2 * kop.f; g.beginPath(); g.moveTo(voet.x, voet.y); g.lineTo(kop.x, kop.y); g.stroke();
        var gl = g.createRadialGradient(kop.x, kop.y, 0, kop.x, kop.y, 40 * kop.f * schaal);
        gl.addColorStop(0, 'rgba(255,255,255,.85)'); gl.addColorStop(0.25, 'rgba(255,255,255,.3)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gl; g.beginPath(); g.arc(kop.x, kop.y, 40 * kop.f * schaal, 0, 6.283); g.fill();
        g.fillStyle = '#FBF6F1'; g.fillRect(kop.x - 7 * kop.f * schaal, kop.y - 3 * kop.f * schaal, 14 * kop.f * schaal, 6 * kop.f * schaal);
      });
    }
  }
  window.CBSTADION = function(n){ if (wed) tekenStadion(n, wed.thuis.k1, wed.thuis.k2 || '#FBF6F1'); };
  var KANTEL = 32;
  function kantelNu(){ KANTEL = staand() ? 18 : 32; return KANTEL; }
  function startSpeler(w, ring, ploeg, opEind){
    var sim = w.sim, pl = [C.plekken(sim.formatie[0]), C.plekken(sim.formatie[1])];
    /* de tactiek van een ploeg op tijdstip t: het begin, en plan B vanaf zijn moment (een lijstje, opnieuw als de tijden veranderen) */
    var tkBegin = [C.tactiek((sim.tactiek || [])[0]), C.tactiek((sim.tactiek || [])[1])], tkLijst = null, tkTot = -1;
    function tkOp(k, tijd){
      if (tkTot !== st.totaal){ tkTot = st.totaal; tkLijst = []; segs.forEach(function(sg){ if (sg.mom && sg.mom.s === 'tactiek' && sg.mom.tk) tkLijst.push([sg.mom.k, sg.start, C.tactiek(sg.mom.tk)]); }); }
      var tk = tkBegin[k];
      tkLijst.forEach(function(x){ if (x[0] === k && x[1] <= tijd) tk = x[2]; });
      return tk;
    }
    var namen = [sim.elf[0].map(function(x){ return x.naam; }), sim.elf[1].map(function(x){ return x.naam; })];
    var st = { t: 0, snel: 1, kansen: false, speelt: true, laatst: 0, raf: 0, regels: -1, opEind: opEind || null, verstop: !!opEind, gezienTot: -1, vis: {}, snap: true, dtv: 0, klank: {}, linies: false };
    var stil = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var RECHT = ' translateZ(' + (staand() ? 12 : 15) + 'px) rotateX(-' + KANTEL + 'deg)', BALRECHT = ' translateZ(6px) rotateX(-' + KANTEL + 'deg)';
    function zaadje(m, n){ var h = C.hash(w.dag + ':' + w.div + ':' + m + ':' + n); return (h % 1000) / 1000; }
    speler2 = st;
    var segs = [];
    /* paal, lat en buitenspel: in de herhaling gemaakt van een deel van de schoten naast, dus de uitslag en de cijfers blijven gelijk */
    sim.momenten.forEach(function(x){ if (x.s !== 'naast' || x.sh || !x.pad || x.pad.length < 3) return; var z = zaadje(x.m, 11 + x.k); x.extra = z < 0.13 ? 'paal' : z < 0.2 ? 'lat' : z < 0.3 ? 'buitenspel' : ''; });
    for (var m = 1; m <= 90; m++){
      segs.push({ m: m, soort: 'rust0', duur: 0.9 });
      sim.momenten.filter(function(x){ return x.m === m; }).forEach(function(x){
        if (x.s !== 'wissel' && x.s !== 'tactiek' && x.s !== 'geel' && x.s !== 'rood' && !x.sh && x.pad && x.pad.length) segs.push({ m: m, soort: 'opbouw', voor: x, duur: ({ snel: 1.9, normaal: 2.6, rustig: 3.3 })[tkBegin[x.k].tempo] || 2.6, keten: keten(x) });
        segs.push({ m: m, soort: x.s === 'wissel' || x.s === 'tactiek' ? 'wissel' : x.s === 'geel' || x.s === 'rood' ? 'kaart' : 'kans', mom: x, duur: x.s === 'wissel' ? 3.2 : x.s === 'geel' ? 2.5 : x.s === 'tactiek' ? 2.4 : x.s === 'rood' ? 3 : 4.2 });
        if (x.s === 'goal'){ segs.push({ m: m, soort: 'herhaal', mom: x, duur: 3.4 }); segs.push({ m: m, soort: 'aftrap', mom: x, duur: 2.2 }); }
        else if (x.s === 'redding' || x.s === 'naast') segs.push({ m: m, soort: 'na', mom: x, duur: 1.8 });
      });
      if (m === 45) segs.push({ m: 45, soort: 'rust', duur: 1.6 });
    }
    segs.push({ m: 90, soort: 'eind', duur: 2.5 });
    (function(){
      var vorig = -1, ontv = -1, veld = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], gewonnen = -1, reeks = 0;
      segs.forEach(function(s, ix){
        if (s.soort === 'kans'){ reeks = 0; vorig = 1 - s.mom.k; /* na een goal aftrap, anders een uittrap of de keeper heeft hem */ ontv = s.mom.s === 'goal' ? 6 : 0; gewonnen = -1; return; }
        if (s.soort === 'opbouw'){
          var kx = s.voor.k, pv = segs[ix - 1], k0b = s.keten[0]; reeks = 0;
          /* de laatste pass voor de opbouw gaat naar wie de opbouw begint: geen sprong van de bal */
          if (pv && pv.soort === 'rust0' && !pv.verlies && pv.bez === kx){ if (pv.c != null){ if (pv.b !== k0b) pv.c = k0b; } else if (pv.a !== k0b){ pv.b = k0b; pv.terug = false; } }
          /* had de andere ploeg de bal: eerst de balverovering, dan snel vooruit (een counter) */
          if (vorig === 1 - kx && ontv >= 0 && !s.voor.sh){ s.counter = { steal: true, van: ontv > 0 ? ontv : 6 }; s.duur = 2.6; }
          else if (gewonnen === kx){ s.counter = { steal: false }; s.duur = 1.9; }
          /* na een counter gaat ook de kans zelf sneller */
          if (s.counter && segs[ix + 1] && segs[ix + 1].soort === 'kans'){ segs[ix + 1].counter = true; segs[ix + 1].duur = 3.5; }
          vorig = kx; ontv = s.keten[2]; gewonnen = -1; return;
        }
        if (s.soort === 'na' || s.soort === 'aftrap'){
          /* na een redding gooit de keeper uit naar een verdediger, na naast een doelschop naar het middenveld, na een goal de aftrap */
          var kd = 1 - s.mom.k, wil = s.soort === 'aftrap' ? 'AAN' : s.mom.s === 'redding' ? 'VER' : 'MID', kand = [], mid = [];
          for (var jn = 1; jn < 11; jn++){ if (pl[kd][jn].pos === wil) kand.push(jn); if (pl[kd][jn].pos === 'MID') mid.push(jn); }
          if (!kand.length) kand = veld.slice();
          s.kee = keeperVan(kd); s.naar = kand[Math.floor(zaadje(s.m, 7) * kand.length)];
          if (s.soort === 'aftrap'){ mid = mid.filter(function(j){ return j !== s.naar; }); s.mid = mid.length ? mid[Math.floor(zaadje(s.m, 8) * mid.length)] : (s.naar === 5 ? 6 : 5); ontv = s.mid; }
          else ontv = s.naar;
          vorig = kd; gewonnen = -1; reeks = 0; return;
        }
        if (s.soort !== 'rust0') return;
        var bez = zaadje(s.m, 0) * 100 < sim.bezit[0] ? 0 : 1;
        /* de bal blijft vaker bij dezelfde ploeg: verspringt alleen als het toeval het ook echt wil */
        if (vorig >= 0 && bez !== vorig && zaadje(s.m, 3) < 0.55) bez = vorig;
        if (vorig >= 0 && bez !== vorig && ontv >= 0){
          /* balverlies: de pass van de ploeg met de bal wordt onderschept door wie het dichtst bij staat */
          var b0 = veld[Math.floor(zaadje(s.m, 2) * 10)]; if (b0 === ontv) b0 = ontv === 10 ? 9 : ontv + 1;
          var mb = lerp(basis(vorig, ontv), basis(vorig, b0), 0.5), best = 1, bd = 1e9;
          for (var j = 1; j < 11; j++){ var q = basis(bez, j), dq = Math.hypot(q.x - mb.x, q.y - mb.y); if (dq < bd){ bd = dq; best = j; } }
          reeks = 0; s.verlies = { k: vorig, i: ontv, b: b0 }; s.duur = 1.7; s.bez = bez; s.a = best; s.b = best; vorig = bez; ontv = best; gewonnen = bez;
          return;
        }
        var a = bez === vorig && ontv >= 0 ? ontv : veld[Math.floor(zaadje(s.m, 1) * 10)], ri0 = bez ? -1 : 1;
        reeks = bez === vorig ? reeks + 1 : 0;
        /* balbezit in reeksen: liefst naar voren of opzij, en soms twee passes achter elkaar */
        var vooruit = veld.filter(function(j){ return j !== a && ri0 * (basis(bez, j).x - basis(bez, a).x) > -6; });
        if (!vooruit.length) vooruit = veld.filter(function(j){ return j !== a; });
        var b = vooruit[Math.floor(zaadje(s.m, 2) * vooruit.length)];
        s.bez = bez; s.a = a; s.b = b; s.reeks = reeks; vorig = bez; ontv = b; gewonnen = -1;
        /* soms terug naar de eigen keeper, soms een ingooi */
        if (pl[bez][a].pos === 'VER' && zaadje(s.m, 6) < 0.12){ s.b = b = keeperVan(bez); ontv = b; s.terug = true; }
        else if (zaadje(s.m, 9) < 0.07){ s.ingooi = true; s.duur = 1.7; }
        if (!s.ingooi && zaadje(s.m, 4) < 0.45){
          var verder = veld.filter(function(j){ return j !== a && j !== b && ri0 * (basis(bez, j).x - basis(bez, b).x) > -6; });
          if (verder.length){ s.c = verder[Math.floor(zaadje(s.m, 5) * verder.length)]; s.duur = 1.4; ontv = s.c; }
        }
      });
    })();
    /* strafschoppen na een gelijkspel in de beker */
    if (sim.pens){
      var ps = [0, 0];
      sim.pens.reeks.forEach(function(p, n){
        if (p.raak) ps[p.k]++;
        /* waar de bal heen gaat (links, midden, rechts) en hoe een misser misgaat: gestopt, naast of over */
        var h = zaadje(n + 1, 31), hoek = h < 0.4 ? 0 : h < 0.55 ? 1 : 2, m2 = zaadje(n + 1, 47), mis = p.raak ? '' : m2 < 0.6 ? 'gered' : m2 < 0.82 ? 'naast' : 'over';
        segs.push({ m: 90, soort: 'pen', pen: p, nr: n, hoek: hoek, mis: mis, hoog: zaadje(n + 1, 53) < 0.35, stand: ps.slice(), duur: 3.4 });
      });
      segs.push({ m: 90, soort: 'pens', stand: sim.pens.stand, duur: 4.5 });
    }
    function tijden(){ var t = 0; segs.forEach(function(s){ s.start = t; s.d = s.soort === 'rust0' && st.kansen ? 0.05 : s.duur; t += s.d; }); st.totaal = t; }
    tijden();
    /* na afloop: waar had elke ploeg de bal (uit de opbouw, de passes en de kansen) */
    (function(){
      var vak = $('cbHeat'); if (!vak) return;
      var NX = 21, NY = 14, tel = [[], []];
      for (var k = 0; k < 2; k++) for (var c = 0; c < NX * NY; c++) tel[k][c] = 0;
      function zet(k, p, g){ var cx = Math.max(0, Math.min(NX - 1, Math.floor(p.x / 100 * NX))), cy = Math.max(0, Math.min(NY - 1, Math.floor(p.y / 100 * NY))); tel[k][cy * NX + cx] += g || 1; }
      segs.forEach(function(sg){
        if (sg.soort === 'rust0' && !sg.verlies && sg.a != null){ var r = [sg.a, sg.b].concat(sg.c != null ? [sg.c] : []); for (var i = 0; i < r.length - 1; i++) for (var q = 0; q <= 4; q++) zet(sg.bez, lerp(basis(sg.bez, r[i]), basis(sg.bez, r[i + 1]), q / 4)); }
        else if (sg.soort === 'opbouw') sg.keten.forEach(function(j){ zet(sg.voor.k, basis(sg.voor.k, j), 1.5); });
        else if (sg.soort === 'kans' && sg.mom.pad) sg.mom.pad.slice(0, -1).forEach(function(p){ zet(sg.mom.k, { x: p[0], y: p[1] }, 2); });
      });
      var lijnen = '<g fill="none" stroke="#EEF2FF" stroke-width=".45" opacity=".55"><rect x="2" y="2" width="101" height="64"/><path d="M52.5 2V66"/><circle cx="52.5" cy="34" r="9.15"/><rect x="2" y="13.85" width="16.5" height="40.3"/><rect x="86.5" y="13.85" width="16.5" height="40.3"/></g>';
      vak.innerHTML = '<div class="cb-kaart"><h3>Waar had elke ploeg de bal?</h3><p class="cb-klein" style="margin:0 0 8px">Hoe feller de kleur, hoe vaker de bal daar was.</p><div class="cb-heat">' + [0, 1].map(function(k){
        var mx = Math.max.apply(null, tel[k]) || 1, cel = '';
        tel[k].forEach(function(v, c){ if (!v) return; cel += '<rect x="' + ((c % NX) * 105 / NX).toFixed(2) + '" y="' + (Math.floor(c / NX) * 68 / NY).toFixed(2) + '" width="' + (105 / NX + 0.3).toFixed(2) + '" height="' + (68 / NY + 0.3).toFixed(2) + '" fill="' + ring[k] + '" opacity="' + Math.min(1, 0.2 + Math.sqrt(v / mx)).toFixed(2) + '"/>'; });
        return '<figure><svg viewBox="0 0 105 68" role="img" aria-label="Waar ' + esc(ploeg[k].naam) + ' de bal had"><filter id="cbHeatB' + k + '"><feGaussianBlur stdDeviation="1.8"/></filter><rect width="105" height="68" rx="2" fill="#14224C"/><g filter="url(#cbHeatB' + k + ')">' + cel + '</g>' + lijnen + '</svg><figcaption>' + esc(ploeg[k].naam) + ' speelt naar ' + (k ? 'links' : 'rechts') + '</figcaption></figure>';
      }).join('') + '</div></div>';
    })();
    /* de spelers: 22 gezichtjes */
    var html = '';
    var mijnKant = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1;
    [0, 1].forEach(function(k){ namen[k].forEach(function(n, i){ html += '<span class="cb-man' + (mijnKant < 0 ? '' : k === mijnKant ? ' eigen' : ' ander') + '" id="cbM' + k + '_' + i + '" style="--ring:' + ring[k] + '">' + (window.AVATAR ? AVATAR.svg(n, 30) : '') + '</span>'; }); });
    $('cbMannen').innerHTML = html;
    var veld = $('cbWedVeld'), bal = $('cbBal'), schaduw = $('cbBalSchaduw'), sporen = [0, 1, 2, 3].map(function(n){ return $('cbSpoor' + n); }), mannen = [[], []];
    st.gevierd = {};
    [0, 1].forEach(function(k){ for (var i = 0; i < 11; i++) mannen[k].push($('cbM' + k + '_' + i)); });
    /* de tijdlijn: goals in de kleur van de ploeg, kaarten geel of rood, kansen als stipje */
    function streepjes(){
      $('cbStreepjes').innerHTML = sim.momenten.filter(function(x){ return x.s !== 'wissel'; }).map(function(x){
        var s = segs.filter(function(y){ return y.mom === x; })[0];
        if (st.verstop && s.start > st.t) return '';
        var links = (s.start / st.totaal * 100).toFixed(1) + '%';
        if (x.s === 'goal') return '<i style="left:' + links + ';background:' + ring[x.k] + '"></i>';
        if (x.s === 'geel' || x.s === 'rood') return '<i class="mk-kaart mk-' + x.s + '" style="left:' + links + '"></i>';
        return '<i class="mk-kans" style="left:' + links + ';background:' + ring[x.k] + '"></i>';
      }).join('');
    }
    streepjes();
    /* wanneer wie met rood van het veld gaat (halverwege het kaartmoment) */
    var rood = [{}, {}];
    segs.forEach(function(s){ if (s.mom && s.mom.s === 'rood') rood[s.mom.k][s.mom.sp] = s.start + s.d * 0.88; });
    function keten(x){
      var k = x.k, ri = k ? -1 : 1, veld = [];
      for (var i = 1; i < 11; i++) if (pl[k][i].pos !== 'KEE') veld.push(i);
      veld.sort(function(a, b){ return ri * (basis(k, a).x - basis(k, b).x); });
      var eind = x.as >= 0 ? x.as : x.sp, h = C.hash(w.dag + ':' + w.div + ':' + x.m + ':keten');
      var achter = veld.slice(0, 4).filter(function(i){ return i !== eind; }), midden = veld.slice(3, 8).filter(function(i){ return i !== eind; });
      var i0 = achter[h % achter.length], i1 = midden.filter(function(i){ return i !== i0; })[(h >> 3) % Math.max(1, midden.length - 1)];
      return [i0, i1 == null ? veld[4] : i1, eind];
    }
    function keeperVan(k){ for (var i = 0; i < 11; i++) if (pl[k][i].pos === 'KEE') return i; return 0; }
    function basis(k, i){ var p = pl[k][i]; return k ? { x: 100 - p.x, y: 100 - p.y } : { x: p.x, y: p.y }; }
    function plaats(k, i, anker, bezit, tijd){
      var b = basis(k, i), kee = pl[k][i].pos === 'KEE', dx = (anker.x - 50) * (kee ? 0.1 : 0.2), dy = (anker.y - 50) * (kee ? 0.08 : 0.12);
      var tk = tkOp(k, tijd), ri = k ? -1 : 1, pos = pl[k][i].pos;
      if (!kee){
        /* breed of smal: de spelers liggen verder uit elkaar of dichter op elkaar */
        b = { x: b.x, y: 50 + (b.y - 50) * (tk.breedte === 'breed' ? 1.2 : tk.breedte === 'smal' ? 0.74 : 1) };
        /* de linie: een hoge linie staat verder naar voren, een diepe dicht bij het eigen doel */
        if (pos === 'VER') b.x += ri * (tk.linie === 'hoog' ? 8 : tk.linie === 'diep' ? -7 : 0);
        if (pos === 'MID') b.x += ri * (tk.linie === 'hoog' ? 4 : tk.linie === 'diep' ? -4 : 0);
        /* de speelstijl schuift het hele blok */
        b.x += ri * (tk.stijl === 'aanvallend' ? 4 : tk.stijl === 'verdedigend' ? -5 : 0);
      }
      var duw = bezit === k ? (k ? -5 : 5) : (k ? 2 : -2);
      var x = b.x + dx + (kee ? 0 : duw) + Math.sin(tijd * (0.45 + (i % 4) * 0.12) + i * 1.7 + k * 3) * (kee ? 0.6 : 2.2),
        y = b.y + dy + Math.cos(tijd * (0.38 + (i % 3) * 0.15) + i * 2.3 + k * 5) * (kee ? 0.6 : 2.6);
      if (kee) x = k ? Math.min(97, Math.max(86, x)) : Math.max(3, Math.min(14, x));
      return { x: Math.max(2, Math.min(98, x)), y: Math.max(4, Math.min(96, y)) };
    }
    function lerp(a, b, f){ return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; }
    function langs(pad, f){
      var pts = pad.map(function(p){ return { x: p[0], y: p[1] }; }), n = pts.length - 1, g = Math.min(n - 1e-6, f * n), i = Math.floor(g);
      var p = lerp(pts[i], pts[i + 1], g - i), L = Math.sqrt(Math.pow(pts[i + 1].x - pts[i].x, 2) + Math.pow(pts[i + 1].y - pts[i].y, 2));
      /* een lange bal of een schot gaat door de lucht: een boog, hoger naarmate het stuk langer is */
      p.h = Math.sin(Math.PI * (g - i)) * Math.min(1, L / 55) * (i === n - 1 ? 0.55 : 0.85);
      return p;
    }
    function naamOp(k, i, t){
      var n = namen[k][i];
      sim.momenten.forEach(function(x){ if (x.s === 'wissel' && x.k === k && x.sp === i){ var s = segs.filter(function(y){ return y.mom === x; })[0]; if (s && s.start + s.d * 0.5 <= t) n = x.in; } });
      return n;
    }
    function regel(x){
      var me = ploeg[x.k], tegen = ploeg[1 - x.k], t = segs.filter(function(y){ return y.mom === x; })[0];
      var sp = naamOp(x.k, x.sp, t.start + 0.1), as = x.as >= 0 ? naamOp(x.k, x.as, t.start + 0.1) : '';
      if (x.s === 'tactiek') return x.tekst;
      var hoe = x.sh === 'pen' ? 'Strafschop: ' : x.sh === 'hoek' ? 'Hoekschop: ' : x.sh === 'vrij' ? 'Vrije trap: ' : '';
      if (hoe) return hoe + sp + (x.s === 'goal' ? ' scoort voor ' + me.naam + ': ' + x.stand[0] + '-' + x.stand[1] + '.' : x.s === 'redding' ? ', maar de keeper van ' + tegen.naam + ' houdt hem tegen.' : ' (' + me.naam + ') mist.');
      if (x.s === 'goal') return 'Goal! ' + sp + ' scoort voor ' + me.naam + (as ? ', na een pass van ' + as : '') + ': ' + x.stand[0] + '-' + x.stand[1] + '.';
      if (x.s === 'redding') return sp + ' schiet, maar de keeper van ' + tegen.naam + ' houdt hem tegen.';
      if (x.s === 'naast' && x.extra === 'paal') return sp + ' (' + me.naam + ') raakt de paal.';
      if (x.s === 'naast' && x.extra === 'lat') return sp + ' (' + me.naam + ') schiet op de lat.';
      if (x.s === 'naast' && x.extra === 'buitenspel') return sp + ' (' + me.naam + ') scoort, maar staat buitenspel: afgekeurd.';
      if (x.s === 'naast') return sp + ' (' + me.naam + ') schiet naast.';
      if (x.s === 'wissel') return 'Wissel bij ' + me.naam + ': ' + x.in + ' erin voor ' + x.uit + '.';
      if (x.s === 'geel') return 'Gele kaart voor ' + x.naam + ' (' + me.naam + ').';
      if (x.s === 'rood') return (x.tweede ? 'Tweede gele kaart, dus rood voor ' : 'Rode kaart voor ') + x.naam + '. ' + me.naam + ' speelt verder met een man minder.';
      return '';
    }
    function verslag(t){
      var klaar = segs.filter(function(s){ return s.soort !== 'herhaal' && s.soort !== 'na' && s.soort !== 'aftrap' && (s.mom || s.soort === 'rust' || s.soort === 'eind' || s.soort === 'pen' || s.soort === 'pens') && s.start + s.d * 0.8 <= t; });
      if (klaar.length === st.regels) return;
      st.regels = klaar.length;
      var score = function(){ var g = sim.momenten.filter(function(x){ return x.s === 'goal'; }), s2 = [0, 0]; klaar.forEach(function(s){ if (s.mom && s.mom.s === 'goal') s2 = s.mom.stand; }); return s2; };
      var lijst = ['<li><b>1\'</b><span>Aftrap in ' + (ploeg[0].stadionNaam ? esc(ploeg[0].stadionNaam) : 'het stadion van ' + esc(ploeg[0].naam)) + '.</span></li>'].concat(klaar.map(function(s){
        if (s.soort === 'rust') return '<li><b>45\'</b><span>Rust.</span></li>';
        if (s.soort === 'pen') return '<li' + (s.pen.raak ? ' class="goal"' : '') + '><b>ns</b><span>' + esc(s.pen.naam) + ' (' + esc(ploeg[s.pen.k].naam) + ') ' + (s.pen.raak ? 'scoort' : 'mist') + ': ' + s.stand[0] + '-' + s.stand[1] + '.</span></li>';
        if (s.soort === 'pens') return '<li class="goal"><b>ns</b><span>' + esc(ploeg[s.stand[0] > s.stand[1] ? 0 : 1].naam) + ' wint na strafschoppen, ' + s.stand[0] + '-' + s.stand[1] + '.</span></li>';
        if (s.soort === 'eind') { var sc = sim.score; return '<li class="goal"><b>90\'</b><span>Einde: ' + esc(ploeg[0].naam) + ' ' + sc[0] + ', ' + esc(ploeg[1].naam) + ' ' + sc[1] + '.</span></li>'; }
        return '<li' + (s.mom.s === 'goal' ? ' class="goal"' : '') + '><b>' + s.m + '\'</b><span>' + esc(regel(s.mom)) + '</span></li>';
      }));
      var ol = $('cbVerslag'); if (!ol) return;
      ol.innerHTML = lijst.reverse().join('');
      var s2 = score(); $('cbScore').textContent = s2[0] + ' - ' + s2[1]; var sb = $('cbScorebord'); if (sb) sb.textContent = s2[0] + ' - ' + s2[1];
      var sch = [0, 0], od = [0, 0];
      klaar.forEach(function(s){ if (s.soort === 'kans'){ sch[s.mom.k]++; if (s.mom.s !== 'naast') od[s.mom.k]++; } });
      var rijen = [['Balbezit', sim.bezit[0] + '%', sim.bezit[1] + '%', sim.bezit[0]], ['Schoten', sch[0], sch[1], sch[0] + sch[1] ? sch[0] / (sch[0] + sch[1]) * 100 : 50], ['Op doel', od[0], od[1], od[0] + od[1] ? od[0] / (od[0] + od[1]) * 100 : 50]];
      $('cbCijfers').innerHTML = rijen.map(function(r){ return '<div class="cb-cijfer"><b>' + r[1] + '</b><div><span>' + r[0] + '</span><span class="cb-twee"><i style="width:' + r[3] + '%;background:' + ring[0] + '"></i><i style="flex:1;background:' + ring[1] + '"></i></span></div><b style="text-align:right">' + r[2] + '</b></div>'; }).join('');
    }
    function glad(sleutel, p, k){
      var o = st.vis[sleutel];
      if (!o || st.snap){ st.vis[sleutel] = { x: p.x, y: p.y }; return { x: p.x, y: p.y, h: p.h }; }
      var f = 1 - Math.exp(-st.dtv * k);
      o.x += (p.x - o.x) * f; o.y += (p.y - o.y) * f;
      return { x: o.x, y: o.y, h: p.h };
    }
    function teken(){
      var t = st.t, s = segs[segs.length - 1];
      for (var i = 0; i < segs.length; i++){ if (t < segs[i].start + segs[i].d){ s = segs[i]; break; } }
      var kaartKleur = '', herhaal = false, f = Math.max(0, Math.min(1, (t - s.start) / Math.max(0.001, s.d))), anker = { x: 50, y: 50 }, balPos = { x: 50, y: 50 }, bezit = -1, roep = '', roepGoal = false, sp = -1, as = -1, bk = -1;
      var segNr = segs.indexOf(s), acties = [];
      if (s.soort === 'herhaal'){ herhaal = true; f = 0.42 + 0.58 * f; s = { soort: 'kans', mom: s.mom, m: s.m, start: s.start, d: s.d }; }
      var W = veld.clientWidth, H = veld.clientHeight, op = veld.classList.contains('staand');
      /* rechtop: de thuisploeg speelt naar boven */
      function tr(p){ return op ? 'translate(' + (p.y / 100 * W).toFixed(1) + 'px,' + ((100 - p.x) / 100 * H).toFixed(1) + 'px)' : 'translate(' + (p.x / 100 * W).toFixed(1) + 'px,' + (p.y / 100 * H).toFixed(1) + 'px)'; }
      var fasen = null, roepSoort = '', bp = st.balVorig || { x: 50, y: 50 }, stuk = null, duik = null, glij = null, valt = null, aftrap = false, juichers = [], drukkers = [], kopper = null, springer = null, gooier = null, wisselVaag = null, wbord = null, pluk = false, uitK = null, kop = false;
      var fase = function(a, b){ return Math.max(0, Math.min(1, (f - a) / (b - a))); };
      var zacht = function(u){ return u * u * (3 - 2 * u); };
      if (s.soort === 'rust0'){
        bezit = s.bez; var rich = bezit ? -1 : 1;
        if (s.verlies){
          /* balverlies: de pass gaat naar een ploeggenoot, maar een tegenstander stapt ertussen */
          var vk = s.verlies.k, vi = s.verlies.i, vb = s.verlies.b, ik = s.a, rv = vk ? -1 : 1;
          anker = bp;
          var qa = plaats(vk, vi, anker, vk, t), qb = plaats(vk, vb, anker, vk, t), mid = lerp(qa, qb, 0.5);
          acties.push([vk, vi, { x: qa.x + rv * 4 * Math.min(1, f / 0.3), y: qa.y }, 1]);
          acties.push([vk, vb, lerp(qb, mid, 0.25), 1]);
          acties.push([bezit, ik, f < 0.48 ? mid : { x: mid.x + rich * 10 * (f - 0.48), y: mid.y }, Math.min(1, 0.4 + f * 1.6)]);
          fasen = [{ a: 0, b: 0.3, wie: [vk, vi] }, { a: 0.3, b: 0.48, van: [vk, vi], naar: [bezit, ik] }, { a: 0.48, b: 1.01, wie: [bezit, ik] }];
          if (f > 0.42){ roep = 'Onderschept!'; roepSoort = 'balwissel'; }
        } else if (s.ingooi){
          /* de bal gaat over de zijlijn: een ploeggenoot pakt hem en gooit hem in */
          var ia = s.a, ib = s.b, pa0 = plaats(bezit, ia, anker, bezit, s.start), yS = basis(bezit, ia).y < 50 ? 0.8 : 99.2, Bl = { x: pa0.x, y: yS };
          anker = { x: pa0.x, y: 50 + (yS - 50) * 0.5 };
          var pb0 = plaats(bezit, ib, anker, bezit, s.start), Gp = { x: Bl.x - rich * 1.3, y: Bl.y - 0.7 };
          acties.push([bezit, ia, lerp(pa0, Gp, zacht(fase(0, 0.38))), 1], [bezit, ib, lerp(pb0, { x: pb0.x, y: pb0.y + (yS < 50 ? -6 : 6) }, zacht(fase(0.2, 0.5))), 1]);
          fasen = [{ a: 0, b: 0.14, rol: [bp, Bl] }, { a: 0.14, b: 0.4, rust: Bl }, { a: 0.4, b: 0.5, wie: [bezit, ia] }, { a: 0.5, b: 0.78, van: [bezit, ia], naar: [bezit, ib], lang: true }, { a: 0.78, b: 1.01, wie: [bezit, ib] }];
          if (f > 0.3 && f < 0.55) gooier = [bezit, ia];
          if (f < 0.85) roep = 'Ingooi';
        } else {
          if (s.terug && f > 0.15 && f < 0.9) roep = 'Terug naar de keeper';
          var a = s.a, b = s.b, cc = s.c, drift = rich * Math.min(15, (s.reeks || 0) * 3);
          /* hoe langer een ploeg de bal heeft, hoe verder het blok opschuift */
          anker = cc != null ? (f < 0.5 ? lerp(basis(bezit, a), basis(bezit, b), f * 2) : lerp(basis(bezit, b), basis(bezit, cc), (f - 0.5) * 2)) : lerp(basis(bezit, a), basis(bezit, b), f);
          anker = { x: anker.x + drift, y: anker.y };
          var pa = plaats(bezit, a, anker, bezit, t), pb = plaats(bezit, b, anker, bezit, t);
          if (cc != null){
            var pc = plaats(bezit, cc, anker, bezit, t);
            acties.push([bezit, a, { x: pa.x + rich * 5 * Math.min(1, f / 0.28), y: pa.y }, 1], [bezit, b, { x: pb.x + rich * 4 * Math.min(1, f * 2), y: pb.y }, 1], [bezit, cc, { x: pc.x + rich * 4 * fase(0.4, 1), y: pc.y }, 1]);
            fasen = [{ a: 0, b: 0.28, wie: [bezit, a] }, { a: 0.28, b: 0.48, van: [bezit, a], naar: [bezit, b] }, { a: 0.48, b: 0.64, wie: [bezit, b] }, { a: 0.64, b: 0.84, van: [bezit, b], naar: [bezit, cc] }, { a: 0.84, b: 1.01, wie: [bezit, cc] }];
          } else {
            acties.push([bezit, a, { x: pa.x + rich * 6 * Math.min(1, f / 0.45), y: pa.y }, 1], [bezit, b, { x: pb.x + rich * 4 * Math.min(1, f * 1.4), y: pb.y }, 1]);
            fasen = [{ a: 0, b: 0.45, wie: [bezit, a] }, { a: 0.45, b: 0.78, van: [bezit, a], naar: [bezit, b] }, { a: 0.78, b: 1.01, wie: [bezit, b] }];
          }
        }
      } else if (s.soort === 'opbouw'){
        var mv = s.voor, kk = mv.k, rk = kk ? -1 : 1, kt = s.keten;
        bezit = kk; anker = bp;
        if (s.counter && s.counter.steal){
          /* de counter: eerst de balverovering op de man met de bal, dan in een paar tikken vooruit */
          var ok2 = 1 - kk, hi = s.counter.van, Pc = { x: mv.pad[0][0], y: mv.pad[0][1] };
          bezit = f < 0.2 ? ok2 : kk;
          var ph0 = plaats(ok2, hi, anker, ok2, t), ph = { x: 50 - rk * 26, y: Math.max(24, Math.min(76, ph0.y)) }, C1 = { x: ph.x + rk * 20, y: ph.y + (Pc.y - ph.y) * 0.4 };
          anker = f < 0.3 ? ph : lerp(ph, Pc, fase(0.3, 1));
          acties.push([ok2, hi, f < 0.2 ? { x: ph.x - rk * 2 * fase(0, 0.2), y: ph.y } : { x: ph.x - rk * 2 - rk * 3 * fase(0.2, 0.5), y: ph.y }, 1]);
          /* de meelopers: de twee voorste spelers die niet in de keten zitten, de diepte in */
          var vrij = []; for (var jv = 1; jv < 11; jv++) if (kt.indexOf(jv) < 0 && pl[kk][jv].pos !== 'KEE') vrij.push(jv);
          vrij.sort(function(p1, p2){ return rk * (basis(kk, p2).x - basis(kk, p1).x); });
          vrij.slice(0, 2).forEach(function(jv, nv){ var ry = Pc.y < 50 ? 1 : -1; acties.push([kk, jv, { x: 50 + rk * (10 + nv * 9), y: 50 + ry * (nv ? -24 : 18) }, zacht(fase(0.2, 0.95)) * 0.9]); });
          acties.push([kk, kt[1], f < 0.2 ? ph : f < 0.45 ? lerp(ph, C1, fase(0.24, 0.45)) : lerp(C1, { x: C1.x + rk * 5, y: C1.y }, fase(0.45, 1)), Math.min(1, 0.35 + f * 3.5)]);
          var D2c = plaats(kk, kt[2], { x: 50 + rk * 12, y: 50 }, kk, t);
          acties.push([kk, kt[2], lerp(D2c, Pc, zacht(fase(0.25, 0.66))), 1]);
          fasen = [{ a: 0, b: 0.18, wie: [ok2, hi] }, { a: 0.18, b: 0.24, van: [ok2, hi], naar: [kk, kt[1]] }, { a: 0.24, b: 0.45, wie: [kk, kt[1]] },
            { a: 0.45, b: 0.66, van: [kk, kt[1]], naar: [kk, kt[2]], lang: Math.hypot(Pc.x - C1.x, Pc.y - C1.y) > 28 }, { a: 0.66, b: 1.01, wie: [kk, kt[2]] }];
          if (f < 0.32){ roep = 'Balverovering!'; roepSoort = 'balwissel'; } else if (f < 0.95){ roep = 'Counter!'; roepSoort = 'counter'; }
        } else {
        var P0 = plaats(kk, kt[0], { x: 50 - rk * 15, y: 50 }, kk, t), P1 = plaats(kk, kt[1], { x: 50, y: 50 }, kk, t), P2 = { x: mv.pad[0][0], y: mv.pad[0][1] };
        var tkA = tkOp(kk, t), via = tkA.via, zij = P2.y < 50 ? -1 : 1;
        var D0b = { x: P0.x + rk * 5, y: P0.y + (P1.y - P0.y) * 0.1 }, D1 = { x: P1.x + rk * 2, y: P1.y }, D1b = { x: P1.x + rk * 9, y: P1.y + (P2.y - P1.y) * 0.3 }, D2 = { x: P2.x - rk * 7, y: P2.y + (P2.y < 50 ? -4 : 4) };
        if (via === 'vleugels'){ D1 = { x: P1.x + rk * 4, y: 50 + zij * 36 }; D1b = { x: P1.x + rk * 14, y: 50 + zij * 40 }; D2 = { x: P2.x - rk * 9, y: 50 + zij * 42 }; }
        else if (via === 'midden'){ D1 = { x: P1.x + rk * 3, y: 50 + (P1.y - 50) * 0.3 }; D1b = { x: P1.x + rk * 11, y: 50 + (P2.y - 50) * 0.2 }; D2 = { x: P2.x - rk * 6, y: 50 + (P2.y - 50) * 0.5 }; }
          if (via === 'lang') fasen = [{ a: 0, b: 0.3, wie: [kk, kt[0]] }, { a: 0.3, b: 0.72, van: [kk, kt[0]], naar: [kk, kt[2]], lang: true }, { a: 0.72, b: 1.01, wie: [kk, kt[2]] }];
          else fasen = [{ a: 0, b: 0.22, wie: [kk, kt[0]] }, { a: 0.22, b: 0.38, van: [kk, kt[0]], naar: [kk, kt[1]] }, { a: 0.38, b: 0.6, wie: [kk, kt[1]] }, { a: 0.6, b: 0.78, van: [kk, kt[1]], naar: [kk, kt[2]] }, { a: 0.78, b: 1.01, wie: [kk, kt[2]] }];
          acties.push([kk, kt[0], f < 0.22 ? lerp(P0, D0b, fase(0, 0.22)) : lerp(D0b, { x: D0b.x + rk * 4, y: D0b.y }, fase(0.22, 1)), 1]);
          acties.push([kk, kt[1], f < 0.38 ? lerp(P1, D1, zacht(fase(0.05, 0.38))) : f < 0.6 ? lerp(D1, D1b, fase(0.38, 0.6)) : lerp(D1b, { x: D1b.x + rk * 6, y: D1b.y }, fase(0.6, 1)), 1]);
          acties.push([kk, kt[2], f < 0.72 ? D2 : lerp(D2, P2, zacht(fase(0.72, 1))), Math.min(1, f * 1.6)]);
          if (s.counter && f < 0.9){ roep = 'Counter!'; roepSoort = 'counter'; }
        }
      } else if (s.soort === 'kans'){
        var mo = s.mom, fb = Math.min(1, f / 0.75);
        bezit = mo.k; sp = mo.sp; as = mo.as; anker = langs(mo.pad, fb);
        if (mo.sh){
          /* een spelhervatting: eerst staat iedereen klaar, dan de bal erin */
          var pd2 = mo.pad, n2 = pd2.length, rs = mo.k ? -1 : 1, dX = mo.k ? 0 : 100, B0 = { x: pd2[0][0], y: pd2[0][1] }, E2 = { x: pd2[n2 - 1][0], y: pd2[n2 - 1][1] };
          var dxm = (dX - B0.x) * 1.05, dym = (50 - B0.y) * 0.68, dl = Math.hypot(dxm, dym) || 1, rx = dxm / dl / 1.05, ry = dym / dl / 0.68;
          anker = { x: dX - rs * 22, y: 50 };
          stuk = { soort: mo.sh, B0: B0, rs: rs, dX: dX, rx: rx, ry: ry, nem: -1 };
          if (mo.sh === 'hoek'){
            var S2 = { x: pd2[n2 - 2][0], y: pd2[n2 - 2][1] }, nem = -1, nd = 1e9;
            for (var jh = 1; jh < 11; jh++){ if (jh === sp || pl[mo.k][jh].pos === 'KEE' || (rood[mo.k][jh] != null && t > rood[mo.k][jh])) continue; var bh = basis(mo.k, jh), dh = Math.hypot(bh.x - B0.x, bh.y - B0.y); if (dh < nd){ nd = dh; nem = jh; } }
            stuk.nem = nem;
            var wacht0 = { x: dX - rs * 17, y: 50 + (B0.y < 50 ? 9 : -9) };
            acties.push([mo.k, nem, { x: B0.x - rs * 0.6, y: B0.y + (B0.y < 50 ? -1.6 : 1.6) }, 1]);
            acties.push([mo.k, sp, f < 0.3 ? wacht0 : lerp(wacht0, { x: S2.x - rs * 1.3, y: S2.y - 0.7 }, zacht(fase(0.3, 0.6))), 1]);
            pluk = mo.s === 'redding' && zaadje(mo.m, 13 + mo.k) < 0.5;
            if (pluk){
              var kVh = 1 - mo.k, keeH = keeperVan(kVh), lijnH = { x: dX - rs * 2, y: 50 }, vangH = { x: S2.x + rs * 1.3, y: S2.y - 0.7 };
              acties.push([kVh, keeH, f < 0.3 ? lijnH : lerp(lijnH, vangH, zacht(fase(0.3, 0.58))), 1]);
              fasen = [{ a: 0, b: 0.36, rust: B0 }, { a: 0.36, b: 0.6, van: [mo.k, nem], naar: [kVh, keeH], lang: true }, { a: 0.6, b: 1.01, wie: [kVh, keeH] }];
              mo.uitK = vangH;
              if (f > 0.5 && f < 0.68) springer = [kVh, keeH];
            } else {
              kop = true;
              fasen = [{ a: 0, b: 0.36, rust: B0 }, { a: 0.36, b: 0.6, van: [mo.k, nem], naar: [mo.k, sp], lang: true }, { a: 0.6, b: 0.62, wie: [mo.k, sp] }, { a: 0.62, b: 0.75, schot: true, kop: true, van: S2, naar: E2 }, { a: 0.75, b: 1.01, rust: E2 }];
              if (f > 0.57 && f < 0.68) kopper = [mo.k, sp];
            }
          } else {
            /* vrije trap of strafschop: de nemer neemt een aanloop en schiet zelf */
            var los = mo.sh === 'pen' ? 0.6 : 0.5, aan0 = { x: B0.x - rx * 5, y: B0.y - ry * 5 };
            acties.push([mo.k, sp, f < los - 0.14 ? aan0 : lerp(aan0, { x: B0.x - rs * 1.3, y: B0.y - 0.7 }, zacht(fase(los - 0.14, los))), 1]);
            fasen = [{ a: 0, b: los, rust: B0 }, { a: los, b: 0.75, schot: true, van: B0, naar: E2 }, { a: 0.75, b: 1.01, rust: E2 }];
          }
        }
        if (!mo.sh && mo.pad.length >= 3){
          /* de aanval: de aangever neemt de bal mee, speelt de schutter in, die schiet */
          var pd = mo.pad, n = pd.length, rr = mo.k ? -1 : 1, A0 = { x: pd[0][0], y: pd[0][1] }, A1 = { x: pd[1][0], y: pd[1][1] }, S = { x: pd[n - 2][0], y: pd[n - 2][1] }, E = { x: pd[n - 1][0], y: pd[n - 1][1] };
          var terug = function(q){ return { x: q.x - rr * 1.3, y: q.y - 0.7 }; }, Sv = { x: S.x, y: S.y };
          if (as >= 0 && as !== sp){
            var c1 = s.counter ? 0.26 : 0.34, c2 = s.counter ? 0.54 : 0.6;
            acties.push([mo.k, as, terug(f < c1 ? lerp(A0, A1, zacht(fase(0, c1))) : A1), 1]);
            acties.push([mo.k, sp, terug(S), zacht(fase(0, c2))]);
            fasen = [{ a: 0, b: c1, wie: [mo.k, as] }, { a: c1, b: c2, van: [mo.k, as], naar: [mo.k, sp] }, { a: c2, b: 0.62, wie: [mo.k, sp] }];
          } else {
            acties.push([mo.k, sp, terug(lerp(A0, S, zacht(fase(0, 0.6)))), 1]);
            fasen = [{ a: 0, b: 0.62, wie: [mo.k, sp] }];
          }
          /* een voorzet vanaf de zijkant: de bal gaat door de lucht en de schutter kopt */
          kop = as >= 0 && as !== sp && Math.abs(A1.y - 50) > 28;
          if (kop){ fasen[1].lang = true; if (f > 0.57 && f < 0.68) kopper = [mo.k, sp]; }
          /* een een-tegen-een of een counter: de keeper komt uit en maakt zich groot */
          if (mo.s === 'redding' && (s.counter || zaadje(mo.m, 14 + mo.k) < 0.35)){
            var gK = mo.k ? 0 : 100, oK = mo.k ? 1 : -1;
            uitK = { x: gK + oK * Math.min(13, Math.abs(S.x - gK) * 0.6), y: 50 + (S.y - 50) * 0.6 }; mo.uitK = uitK;
          }
          var Edoel = uitK || E, naSchot = { a: 0.75, b: 1.01, rust: uitK || E };
          if (mo.extra === 'paal' || mo.extra === 'lat'){
            var Ep = { x: mo.k ? 0.4 : 99.6, y: mo.extra === 'lat' ? 50 + (E.y < 50 ? -1.5 : 1.5) : (E.y < 50 ? 44.8 : 55.2) }, Rb = { x: mo.k ? 12 : 88, y: 50 + (E.y < 50 ? -14 : 14) };
            Edoel = Ep; naSchot = { a: 0.75, b: 1.01, kaats: [Ep, Rb] };
          } else if (mo.extra === 'buitenspel'){ Edoel = { x: mo.k ? 0.6 : 99.4, y: 50 + (E.y < 50 ? -2 : 2) }; naSchot = { a: 0.75, b: 1.01, rust: Edoel }; }
          fasen.push({ a: 0.62, b: 0.75, schot: true, kop: kop, lat: mo.extra === 'lat', van: Sv, naar: Edoel }, naSchot);
        } else if (!mo.sh) balPos = langs(mo.pad, fb);
        if (pluk && f >= 0.58) roep = 'De keeper plukt hem uit de lucht';
        else if (f >= 0.75 && mo.extra === 'buitenspel'){ roep = f < 0.8 ? 'Hij zit erin...' : 'Vlag omhoog: buitenspel!'; roepSoort = f < 0.8 ? '' : 'balwissel'; }
        else if (f >= 0.75){ roep = mo.s === 'goal' ? 'GOAL! ' + naamOp(mo.k, mo.sp, t) : mo.s === 'redding' ? 'Redding!' : mo.extra === 'paal' ? 'Paal!' : mo.extra === 'lat' ? 'Op de lat!' : 'Naast!'; roepGoal = mo.s === 'goal'; }
        else if (fb > 0.8) roep = naamOp(mo.k, mo.sp, t) + (kop ? ' kopt!' : ' schiet!');
        else if (uitK && f > 0.4) roep = 'De keeper komt uit!';
        else if (mo.sh && fb < 0.3) roep = mo.sh === 'pen' ? 'Strafschop!' : mo.sh === 'hoek' ? 'Hoekschop' : 'Vrije trap';
        else if (s.counter && fb < 0.7){ roep = 'Counter!'; roepSoort = 'counter'; }
      } else if (s.soort === 'na'){
        var mn = s.mom, kd2 = 1 - mn.k, kp = s.kee, En = { x: mn.pad[mn.pad.length - 1][0], y: mn.pad[mn.pad.length - 1][1] };
        bezit = kd2; anker = { x: kd2 ? 74 : 26, y: 50 };
        var ontP = plaats(kd2, s.naar, anker, kd2, t);
        acties.push([kd2, s.naar, ontP, 1]);
        if (mn.s === 'redding'){
          /* de keeper heeft hem: opstaan, naar de rand van de zestien en uitgooien */
          var Ein = mn.uitK ? { x: mn.uitK.x, y: mn.uitK.y } : { x: kd2 ? Math.min(98, Math.max(90, En.x)) : Math.max(2, Math.min(10, En.x)), y: En.y }, Rand = { x: kd2 ? 86 : 14, y: 50 + (En.y - 50) * 0.5 };
          acties.push([kd2, kp, f < 0.3 ? Ein : lerp(Ein, Rand, zacht(fase(0.3, 0.55))), 1]);
          fasen = [{ a: 0, b: 0.56, wie: [kd2, kp] }, { a: 0.56, b: 0.8, van: [kd2, kp], naar: [kd2, s.naar] }, { a: 0.8, b: 1.01, wie: [kd2, s.naar] }];
          roep = f < 0.45 ? 'Klemvast' : 'Uitworp';
          if (f < 0.25) duik = [kd2, kp, En.y < 50];
        } else if (mn.extra === 'paal' || mn.extra === 'lat'){
          /* de bal kaatst terug het veld in: de dichtstbijzijnde verdediger werkt hem weg */
          var Rb2 = { x: mn.k ? 12 : 88, y: 50 + (En.y < 50 ? -14 : 14) }, wd = -1, wdd = 1e9;
          for (var jw = 1; jw < 11; jw++){ if (jw === s.naar || pl[kd2][jw].pos === 'KEE' || (rood[kd2][jw] != null && t > rood[kd2][jw])) continue; var bw = basis(kd2, jw), dw = Math.hypot(bw.x - Rb2.x, bw.y - Rb2.y); if (dw < wdd){ wdd = dw; wd = jw; } }
          var Pw = plaats(kd2, wd, anker, kd2, s.start), Wv = { x: Rb2.x - (kd2 ? -1 : 1) * 1.3, y: Rb2.y - 0.7 };
          acties.push([kd2, wd, lerp(Pw, Wv, zacht(fase(0, 0.3))), 1]);
          fasen = [{ a: 0, b: 0.3, rust: Rb2 }, { a: 0.3, b: 0.4, wie: [kd2, wd] }, { a: 0.4, b: 0.7, van: [kd2, wd], naar: [kd2, s.naar], lang: true }, { a: 0.7, b: 1.01, wie: [kd2, s.naar] }];
          roep = 'Weggewerkt';
        } else {
          /* naast: de bal is uit, de keeper legt hem op de hoek van de doelgebied en trapt ver uit */
          var plek = { x: kd2 ? 94.8 : 5.2, y: En.y < 50 ? 40 : 60 }, achter = { x: plek.x + (kd2 ? 1.6 : -1.6), y: plek.y + 0.7 };
          var lijnK = { x: kd2 ? 97 : 3, y: 50 };
          acties.push([kd2, kp, lerp(lijnK, achter, zacht(fase(0.12, 0.5))), 1]);
          fasen = [{ a: 0, b: 0.16, rust: En }, { a: 0.16, b: 0.48, rol: [En, plek] }, { a: 0.48, b: 0.62, rust: plek }, { a: 0.62, b: 0.88, van: [kd2, kp], naar: [kd2, s.naar], lang: true }, { a: 0.88, b: 1.01, wie: [kd2, s.naar] }];
          roep = mn.extra === 'buitenspel' ? 'Vrije trap na buitenspel' : 'Doelschop';
        }
      } else if (s.soort === 'aftrap'){
        /* na een goal: iedereen terug naar de eigen helft, de bal naar de middenstip, en dan de aftrap */
        var ka2 = 1 - s.mom.k, ra2 = ka2 ? -1 : 1, Enet = { x: s.mom.pad[s.mom.pad.length - 1][0], y: s.mom.pad[s.mom.pad.length - 1][1] };
        bezit = -1; anker = { x: 50, y: 50 }; aftrap = true;
        acties.push([ka2, s.naar, { x: 50 - ra2 * 1.3, y: 49.3 }, 1]);
        acties.push([ka2, s.mid, { x: 50 - ra2 * 9, y: 50 + (s.mid % 2 ? 8 : -8) }, 1]);
        fasen = [{ a: 0, b: 0.5, rol: [Enet, { x: 50, y: 50 }] }, { a: 0.5, b: 0.8, rust: { x: 50, y: 50 } }, { a: 0.8, b: 0.94, van: [ka2, s.naar], naar: [ka2, s.mid] }, { a: 0.94, b: 1.01, wie: [ka2, s.mid] }];
        roep = f < 0.72 ? 'Terug naar de middenstip' : 'Aftrap';
      } else if (s.soort === 'wissel'){
        roep = s.mom.s === 'tactiek' ? s.mom.tekst : 'Wissel bij ' + ploeg[s.mom.k].naam;
        if (s.mom.s === 'wissel'){
          var wk = s.mom.k, wi = s.mom.sp, lijnW = { x: 50 + (wk ? 3 : -3), y: 99 };
          bezit = -1; anker = bp;
          var thuisW = plaats(wk, wi, anker, -1, s.start);
          acties.push([wk, wi, f < 0.45 ? lerp(thuisW, lijnW, zacht(fase(0, 0.4))) : lerp(lijnW, thuisW, zacht(fase(0.58, 1))), 1]);
          fasen = [{ a: 0, b: 1.01, rust: bp }];
          if (f > 0.4 && f < 0.6) wisselVaag = [wk, wi];
          wbord = s.mom;
        }
      }
      else if (s.soort === 'kaart'){
        /* eerst de overtreding: een sliding op wie de bal heeft, het fluitsignaal, dan de kaart */
        var dk = s.mom.k, di = s.mom.sp, vk2 = 1 - dk, rv2 = vk2 ? -1 : 1, Bd = basis(dk, di), sl = 1, sd = 1e9;
        for (var jk = 1; jk < 11; jk++){ if (rood[vk2][jk] != null && t > rood[vk2][jk]) continue; var bv = basis(vk2, jk), dv = Math.hypot(bv.x - Bd.x, bv.y - Bd.y); if (dv < sd){ sd = dv; sl = jk; } }
        bezit = vk2; anker = lerp(Bd, basis(vk2, sl), 0.5);
        var Pv = plaats(vk2, sl, anker, vk2, s.start), Pd = plaats(dk, di, anker, vk2, s.start);
        var Vv = { x: Pv.x + rv2 * 5 * Math.min(1, f / 0.3), y: Pv.y }, Cp = { x: Pv.x + rv2 * 5, y: Pv.y };
        acties.push([vk2, sl, Vv, 1]);
        var zyd = Cp.y < 50 ? 7 : -7;
        acties.push([dk, di, f < 0.3 ? lerp(Pd, { x: Cp.x - rv2 * 1.5, y: Cp.y + zyd }, zacht(fase(0.05, 0.3))) : { x: Cp.x - rv2 * 1.5 + rv2 * 3 * zacht(fase(0.3, 0.5)), y: Cp.y + zyd }, 1]);
        fasen = [{ a: 0, b: 0.3, wie: [vk2, sl] }, { a: 0.3, b: 0.45, rol: [{ x: Cp.x + rv2 * 1.3, y: Cp.y + 0.7 }, { x: Cp.x + rv2 * 4, y: Cp.y + 1.5 }] }, { a: 0.45, b: 1.01, rust: { x: Cp.x + rv2 * 4, y: Cp.y + 1.5 } }];
        if (f > 0.16 && f < 0.5) glij = [dk, di];
        if (f > 0.3 && f < 0.78) valt = [vk2, sl];
        if (f >= 0.3 && f < 0.46){ roep = 'Overtreding!'; roepSoort = 'balwissel'; }
        else if (f >= 0.46){ roep = (s.mom.s === 'rood' ? (s.mom.tweede ? 'Tweede geel: rood voor ' : 'Rood voor ') : 'Geel voor ') + s.mom.naam; kaartKleur = s.mom.s; }
      }
      else if (s.soort === 'rust'){ roep = 'Rust'; }
      else if (s.soort === 'eind'){ roep = sim.pens ? 'Gelijk: strafschoppen!' : 'Einde wedstrijd'; }
      else if (s.soort === 'pen'){
        roep = f < 0.3 ? s.pen.naam + ' loopt naar de stip' : f < 0.68 ? s.pen.naam + ' legt aan' : s.pen.raak ? 'Raak! ' + s.stand[0] + '-' + s.stand[1] : (s.mis === 'gered' ? 'Gestopt! ' : s.mis === 'over' ? 'Over! ' : 'Naast! ') + s.stand[0] + '-' + s.stand[1];
        roepGoal = f >= 0.68 && s.pen.raak;
      } else if (s.soort === 'pens'){ roep = ploeg[s.stand[0] > s.stand[1] ? 0 : 1].naam + ' wint na strafschoppen!'; roepGoal = true; }
      var posn = [[], []], weg = function(k, i){ return rood[k][i] != null && t > rood[k][i]; };
      for (var k0 = 0; k0 < 2; k0++) for (var j0 = 0; j0 < 11; j0++){
        var p0 = plaats(k0, j0, anker, bezit, t);
        if (s.soort === 'kans' && k0 !== s.mom.k && pl[k0][j0].pos === 'KEE'){
          p0 = s.mom.sh ? { x: k0 ? 98 : 2, y: 50 } : { x: k0 ? Math.min(97, Math.max(90, anker.x)) : Math.max(3, Math.min(10, anker.x)), y: 40 + (anker.y - 50) * 0.25 + 10 };
          /* de keeper duikt naar de bal: bij een redding pakt hij hem, bij een goal is hij te laat */
          var Ek = s.mom.pad[s.mom.pad.length - 1];
          if (uitK) p0 = lerp(p0, uitK, zacht(fase(0.35, 0.62)));
          if ((s.mom.s !== 'naast' || s.mom.extra === 'buitenspel') && f > 0.6 && !pluk){ p0 = lerp(p0, uitK || { x: k0 ? Math.min(98, Math.max(90, Ek[0])) : Math.max(2, Math.min(10, Ek[0])), y: Ek[1] }, (s.mom.s === 'redding' ? 1 : 0.55) * zacht(Math.min(1, (f - 0.6) / 0.14))); if (f > 0.64) duik = [k0, j0, (uitK ? uitK.y : Ek[1]) < 50]; }
        }
        if (aftrap) p0 = { x: k0 ? Math.max(53, p0.x) : Math.min(47, p0.x), y: p0.y };
        posn[k0][j0] = p0;
      }
      /* een kans: twee aanvallers breken door naar de zestien, aan weerszijden van de bal */
      if (s.soort === 'kans' && !s.mom.sh){
        var ka = s.mom.k, ri = ka ? -1 : 1, doelX = ka ? 3 : 97, fbr = Math.min(1, f / 0.75);
        var lopers = [];
        for (var j1 = 1; j1 < 11; j1++) if (j1 !== sp && j1 !== as && pl[ka][j1].pos !== 'KEE' && !weg(ka, j1)) lopers.push(j1);
        lopers.sort(function(p1, p2){ return ri * (basis(ka, p2).x - basis(ka, p1).x); });
        lopers.slice(0, 2).forEach(function(j2, n){
          var kant = (anker.y < 50 ? 1 : -1) * (n ? -1 : 1), doelPlek = { x: doelX - ri * (11 + n * 7), y: 50 + kant * (12 + n * 6) };
          var sterk = Math.min(1, fbr * 1.5) * (1 - Math.max(0, f - 0.82) * 2.5);
          acties.push([ka, j2, lerp(posn[ka][j2], doelPlek, Math.max(0, sterk)), 1]);
        });
      }
      if (stuk){
        /* iedereen op zijn plek bij de spelhervatting */
        var kA = s.mom.k, kV = 1 - kA, rsx = stuk.rs, dXx = stuk.dX, aanv = [], verd = [];
        var dichtBij = function(k){ return function(p1, p2){ return Math.abs(basis(k, p1).x - dXx) - Math.abs(basis(k, p2).x - dXx); }; };
        for (var js = 1; js < 11; js++){
          if (js !== sp && js !== stuk.nem && pl[kA][js].pos !== 'KEE' && !(rood[kA][js] != null && t > rood[kA][js])) aanv.push(js);
          if (pl[kV][js].pos !== 'KEE' && !(rood[kV][js] != null && t > rood[kV][js])) verd.push(js);
        }
        aanv.sort(dichtBij(kA)); verd.sort(dichtBij(kA));
        if (stuk.soort === 'pen'){
          /* strafschop: iedereen buiten de zestien, de keeper op de lijn */
          var alle = aanv.map(function(j){ return [kA, j]; }).concat(verd.map(function(j){ return [kV, j]; })).slice(0, 12);
          alle.forEach(function(x, n){ posn[x[0]][x[1]] = { x: dXx - rsx * (21.5 + (n % 2) * 3.5), y: 22 + n * (56 / Math.max(1, alle.length - 1)) }; });
        } else if (stuk.soort === 'hoek'){
          var vakA = [[7, 36], [12, 46], [7.5, 60], [15.5, 64]], vakV = [[4.5, 40], [5.5, 51], [4.5, 62], [10, 33], [10.5, 55], [14.5, 44]];
          aanv.slice(0, 4).forEach(function(j, n){ posn[kA][j] = { x: dXx - rsx * vakA[n][0], y: vakA[n][1] }; });
          verd.slice(0, 6).forEach(function(j, n){ posn[kV][j] = { x: dXx - rsx * vakV[n][0], y: vakV[n][1] }; });
        } else {
          /* vrije trap: een muurtje op 9,15 meter, aanvallers en hun bewakers in de zestien */
          var Wm = { x: stuk.B0.x + stuk.rx * 9.15, y: stuk.B0.y + stuk.ry * 9.15 }, px = -stuk.ry * 0.68 / 1.05, py = stuk.rx * 1.05 / 0.68, pl2 = Math.hypot(px, py) || 1;
          verd.slice(0, 4).forEach(function(j, n){ posn[kV][j] = { x: Wm.x + px / pl2 * (n - 1.5) * 3.2, y: Wm.y + py / pl2 * (n - 1.5) * 3.2 }; });
          aanv.slice(0, 3).forEach(function(j, n){ var q = { x: dXx - rsx * (10 + n * 2), y: 36 + n * 14 }; posn[kA][j] = q; var w2 = verd[4 + n]; if (w2 != null) posn[kV][w2] = { x: q.x + rsx * 2, y: q.y + 2 }; });
        }
      }
      /* strafschoppen: beide ploegen op een rij in de middencirkel, de schutter loopt naar de stip,
         de keeper staat op de lijn en duikt; de keeper van de schutter wacht naast de zestien */
      if (s.soort === 'pen' || s.soort === 'pens' || (s.soort === 'eind' && sim.pens)){
        bezit = -1;
        var keeperVan = function(k){ for (var jq = 0; jq < 11; jq++) if (pl[k][jq].pos === 'KEE') return jq; return 0; };
        var rij = [[], []];
        for (var kq = 0; kq < 2; kq++) for (var jq2 = 0; jq2 < 11; jq2++) if (pl[kq][jq2].pos !== 'KEE' && !weg(kq, jq2)) rij[kq].push(jq2);
        [0, 1].forEach(function(kq){ rij[kq].forEach(function(jq, n){ posn[kq][jq] = { x: kq ? 53 : 47, y: 50 + (n - (rij[kq].length - 1) / 2) * 5.6 }; }); });
        posn[0][keeperVan(0)] = { x: 80, y: 84 }; posn[1][keeperVan(1)] = { x: 80, y: 16 };
        if (s.soort === 'pen'){
          var kS = s.pen.k, kK = 1 - kS, jK = keeperVan(kK), jS = -1;
          for (var jq3 = 0; jq3 < 11; jq3++) if (naamOp(kS, jq3, t) === s.pen.naam) jS = jq3;
          if (jS < 0) jS = rij[kS][s.nr % Math.max(1, rij[kS].length)] || 1;
          /* de keeper van de schutter wacht aan de kant, de andere keeper op de doellijn */
          posn[kS][keeperVan(kS)] = { x: 80, y: kS ? 16 : 84 };
          var Kl = { x: 98.6, y: 50 }, doelY = [46, 50, 54][s.hoek], kantL = doelY < 50 || (s.hoek === 1 && s.nr % 2 === 0);
          /* bij raak duikt de keeper de verkeerde kant op (of blijft staan bij een schop door het midden), bij gestopt de goede */
          var duikY = s.mis === 'gered' ? doelY : s.hoek === 1 ? (kantL ? 45 : 55) : 100 - doelY;
          var Kd = s.mis === 'gered' && s.hoek === 1 ? Kl : { x: 98.3, y: duikY };
          posn[kK][jK] = f < 0.56 ? { x: Kl.x, y: Kl.y + Math.sin(t * 7) * 0.6 * Math.min(1, f / 0.4) } : lerp(Kl, Kd, zacht(Math.min(1, (f - 0.56) / 0.12)));
          if (f > 0.6 && !(s.mis === 'gered' && s.hoek === 1) && !(s.pen.raak && s.hoek === 1 && s.nr % 3 === 0)) duik = [kK, jK, duikY < 50];
          /* de schutter: van de rij naar achter de bal, even stilstaan, aanloop, schieten */
          var van = posn[kS][jS], achter = { x: 83.5, y: 48.5 }, stip = { x: 87.4, y: 49.6 };
          posn[kS][jS] = f < 0.3 ? lerp(van, achter, zacht(f / 0.3)) : f < 0.46 ? achter : f < 0.56 ? lerp(achter, stip, zacht((f - 0.46) / 0.1)) : stip;
          acties.push([kS, jS, posn[kS][jS], 1]);
          if (f > 0.72 && s.pen.raak) juichers.push([kS, jS]);
          if (f > 0.74 && s.mis === 'gered') juichers.push([kK, jK]);
          if (f > 0.74 && !s.pen.raak && s.mis !== 'gered') valt = [kS, jS];
          /* de bal: op de stip, dan het doel in, tegen de keeper of ernaast */
          var B0p = { x: 88.5, y: 50, h: 0 }, eind;
          if (s.pen.raak) eind = { x: 100.5, y: doelY, h: s.hoog ? 0.55 : 0.12 };
          else if (s.mis === 'gered') eind = { x: Kd.x - 0.6, y: Kd.y, h: s.hoog ? 0.4 : 0.1 };
          else if (s.mis === 'over') eind = { x: 103, y: doelY, h: 1.5 };
          else eind = { x: 102.5, y: doelY < 50 || s.hoek === 1 && s.nr % 2 ? 42.5 : 57.5, h: 0.15 };
          if (f < 0.56) balPos = { x: B0p.x, y: B0p.y, h: 0 };
          else if (f < 0.68){ var ub = (f - 0.56) / 0.12; balPos = lerp(B0p, eind, ub); balPos.h = eind.h * ub; }
          else if (s.mis === 'gered'){ var ur = Math.min(1, (f - 0.68) / 0.2); balPos = lerp(eind, { x: 93, y: 50 + (eind.y - 50) * 1.6 }, 1 - Math.pow(1 - ur, 2)); balPos.h = Math.sin(Math.PI * ur) * 0.2; }
          else balPos = { x: eind.x, y: eind.y, h: Math.max(0, eind.h * (1 - (f - 0.68) * 4)) };
        } else if (s.soort === 'pens' && f > 0.15){
          /* de winnaars rennen naar elkaar toe bij de stip */
          var kW = s.stand[0] > s.stand[1] ? 0 : 1, wie = rij[kW].concat([keeperVan(kW)]);
          wie.forEach(function(jq, n){ var hoekje = n / wie.length * Math.PI * 2; acties.push([kW, jq, { x: 80 + Math.cos(hoekje) * 6, y: 50 + Math.sin(hoekje) * 9 }, zacht(Math.min(1, (f - 0.15) / 0.35))]); juichers.push([kW, jq]); });
          balPos = { x: 88.5, y: 50, h: 0 };
        } else balPos = { x: 88.5, y: 50, h: 0 };
      }
      /* een goal: de maker rent naar de hoekvlag, zijn ploeggenoten springen erachteraan */
      if (s.soort === 'kans' && s.mom.s === 'goal' && f > 0.78){
        var kj = s.mom.k, rj = kj ? -1 : 1, pdj = s.mom.pad, Sj = { x: pdj[pdj.length - 2][0], y: pdj[pdj.length - 2][1] }, Hj = { x: (kj ? 0 : 100) - rj * 5, y: Sj.y < 50 ? 9 : 91 };
        var Mj = lerp(Sj, Hj, zacht(fase(0.78, 0.94)));
        acties.push([kj, sp, Mj, 1]); juichers.push([kj, sp]);
        var mee = []; for (var jj = 1; jj < 11; jj++) if (jj !== sp && pl[kj][jj].pos !== 'KEE' && !(rood[kj][jj] != null && t > rood[kj][jj])) mee.push(jj);
        mee.sort(function(p1, p2){ return Math.hypot(posn[kj][p1].x - Sj.x, posn[kj][p1].y - Sj.y) - Math.hypot(posn[kj][p2].x - Sj.x, posn[kj][p2].y - Sj.y); });
        mee.slice(0, 4).forEach(function(jj, n){ acties.push([kj, jj, { x: Mj.x - rj * (3 + (n % 2) * 3), y: Mj.y + (n - 1.5) * 4 }, zacht(fase(0.8, 0.97)) * 0.92]); juichers.push([kj, jj]); });
      }
      acties.forEach(function(x){ posn[x[0]][x[1]] = lerp(posn[x[0]][x[1]], x[2], x[3]); });
      /* de verdedigers: de dichtstbijzijnde zet druk op de bal, de tweede dekt af */
      if ((bezit === 0 || bezit === 1) && !stuk && s.soort !== 'na' && s.soort !== 'kaart'){
        var kv = 1 - bezit, eigen = kv ? 1 : -1, dichtst = [];
        var balPos0 = balPos; balPos = fasen || s.soort === 'opbouw' ? bp : balPos;
        for (var j3 = 0; j3 < 11; j3++) if (pl[kv][j3].pos !== 'KEE' && !weg(kv, j3)) dichtst.push([j3, Math.hypot(posn[kv][j3].x - balPos.x, posn[kv][j3].y - balPos.y)]);
        dichtst.sort(function(p1, p2){ return p1[1] - p2[1]; });
        var tkV = tkOp(kv, t), opEigen = kv ? balPos.x > 50 : balPos.x < 50;
        var kracht = tkV.druk === 'hoog' ? 1 : tkV.druk === 'laag' ? (opEigen ? 0.8 : 0.15) : (opEigen ? 0.9 : 0.55);
        if (dichtst[0]) posn[kv][dichtst[0][0]] = lerp(posn[kv][dichtst[0][0]], { x: balPos.x + eigen * 2.5, y: balPos.y + 1.2 }, 0.8 * kracht);
        if (dichtst[1]) posn[kv][dichtst[1][0]] = lerp(posn[kv][dichtst[1][0]], tkV.druk === 'hoog' ? { x: balPos.x + eigen * 4, y: balPos.y + (balPos.y < 50 ? 5 : -5) } : { x: balPos.x + eigen * 9, y: balPos.y + (balPos.y < 50 ? 7 : -7) }, (tkV.druk === 'hoog' ? 0.7 : 0.45) * kracht);
        if (dichtst[2] && tkV.druk === 'hoog') posn[kv][dichtst[2][0]] = lerp(posn[kv][dichtst[2][0]], { x: balPos.x + eigen * 5, y: balPos.y + (balPos.y < 50 ? -6 : 6) }, 0.75);
        /* zichtbaar wie er druk zet: bij hoge druk altijd drie, met de linies aan ook bij de andere ploeg */
        if (tkV.druk === 'hoog' || st.linies) dichtst.slice(0, tkV.druk === 'hoog' ? 3 : 1).forEach(function(x){ drukkers.push(kv + '_' + x[0]); });
        balPos = balPos0;
      }
      /* niemand op elkaar: wie te dicht bij een ander staat, schuift een stukje op (in meters gerekend) */
      var opVeld = []; for (var ko = 0; ko < 2; ko++) for (var io = 0; io < 11; io++) if (!weg(ko, io)) opVeld.push(posn[ko][io]);
      for (var it = 0; it < 2; it++) for (var q1 = 0; q1 < opVeld.length; q1++) for (var q2 = q1 + 1; q2 < opVeld.length; q2++){
        var PA = opVeld[q1], PB = opVeld[q2], dxo = (PB.x - PA.x) * 1.05, dyo = (PB.y - PA.y) * 0.68, ddo = Math.hypot(dxo, dyo);
        if (ddo < 3.4){ var dw2 = (3.4 - ddo) / 2, ux = ddo > 0.01 ? dxo / ddo : 1, uy = ddo > 0.01 ? dyo / ddo : 0; PA.x -= ux * dw2 / 1.05; PA.y -= uy * dw2 / 0.68; PB.x += ux * dw2 / 1.05; PB.y += uy * dw2 / 0.68; }
      }
      var sm = [[], []];
      for (var k = 0; k < 2; k++) for (var i2 = 0; i2 < 11; i2++){
        var p = posn[k][i2];
        var el = mannen[k][i2];
        p = glad('m' + k + '_' + i2, p, aftrap ? 2.6 : s.soort === 'kans' && (i2 === sp || i2 === as) && k === s.mom.k ? 10 : acties.some(function(x){ return x[0] === k && x[1] === i2; }) ? 8 : 4.5);
        sm[k][i2] = p;
        el.style.transform = tr(p) + RECHT;
        /* met rood van het veld: na de kaart verdwijnt het gezichtje */
        el.style.opacity = rood[k][i2] != null && t > rood[k][i2] ? '0' : wisselVaag && wisselVaag[0] === k && wisselVaag[1] === i2 ? '0.25' : '';
        /* na een wissel het gezicht van de nieuwe speler */
        if (window.AVATAR && (st.snap || s.soort === 'wissel')){ var nmw = naamOp(k, i2, t); if (el.dataset.naam !== nmw){ el.dataset.naam = nmw; el.innerHTML = AVATAR.svg(nmw, 30); } }
      }
      /* de bal: bij een speler aan de voet, of onderweg van de ene speler naar de andere (snel weg, rustig aankomen) */
      var voet = function(k, i){ var q = sm[k][i], r2 = k ? -1 : 1; return { x: q.x + r2 * 1.3, y: q.y + 0.7 }; };
      var houder = null, ontvanger = null, lijn = null;
      if (fasen){
        var fz = fasen[fasen.length - 1];
        for (var z = 0; z < fasen.length; z++) if (f < fasen[z].b){ fz = fasen[z]; break; }
        var u = Math.max(0, Math.min(1, (f - fz.a) / (fz.b - fz.a)));
        if (fz.wie){ balPos = voet(fz.wie[0], fz.wie[1]); balPos.h = 0; houder = fz.wie; }
        else if (fz.rust){ balPos = { x: fz.rust.x, y: fz.rust.y, h: 0 }; }
        else if (fz.rol){ balPos = lerp(fz.rol[0], fz.rol[1], zacht(u)); balPos.h = 0; }
        else if (fz.kaats){ balPos = lerp(fz.kaats[0], fz.kaats[1], 1 - Math.pow(1 - u, 2)); balPos.h = Math.sin(Math.PI * u) * 0.3 * (1 - u); }
        else if (fz.schot){
          var Ls = Math.hypot(fz.naar.x - fz.van.x, fz.naar.y - fz.van.y);
          balPos = lerp(fz.van, fz.naar, 1 - Math.pow(1 - u, 1.6)); balPos.h = Math.sin(Math.PI * u) * Math.min(1, Ls / 55) * 0.55;
          if (fz.kop) balPos.h = 0.75 * (1 - u) + Math.sin(Math.PI * u) * 0.12;
          if (fz.lat) balPos.h = Math.max(balPos.h, 0.9 * u);
        } else {
          var Av = voet(fz.van[0], fz.van[1]), Bv = voet(fz.naar[0], fz.naar[1]), Lp = Math.hypot(Bv.x - Av.x, Bv.y - Av.y);
          balPos = lerp(Av, Bv, 1 - Math.pow(1 - u, 2.2));
          balPos.h = fz.lang ? Math.sin(Math.PI * u) * 0.9 : Lp > 22 ? Math.sin(Math.PI * u) * 0.25 : 0;
          ontvanger = fz.naar; lijn = [balPos, Bv, u];
        }
      }
      for (var k4 = 0; k4 < 2; k4++) for (var i4 = 0; i4 < 11; i4++){
        var heeft = fasen ? !!(houder && houder[0] === k4 && houder[1] === i4) : (k4 === bezit) && (((s.soort === 'rust0' || s.soort === 'opbouw') && i4 === bk) || (s.soort === 'kans' && ((f < 0.3 && i4 === as) || (f >= 0.3 && f < 0.6 && i4 === sp))));
        mannen[k4][i4].classList.toggle('bal', heeft);
        mannen[k4][i4].classList.toggle('krijgt', !!(ontvanger && ontvanger[0] === k4 && ontvanger[1] === i4));
        var isDuik = !!(duik && duik[0] === k4 && duik[1] === i4);
        mannen[k4][i4].classList.toggle('duikt', isDuik); mannen[k4][i4].classList.toggle('dl', isDuik && duik[2]);
        mannen[k4][i4].classList.toggle('glijdt', !!(glij && glij[0] === k4 && glij[1] === i4));
        mannen[k4][i4].classList.toggle('valt', !!(valt && valt[0] === k4 && valt[1] === i4));
        mannen[k4][i4].classList.toggle('juicht', juichers.some(function(x){ return x[0] === k4 && x[1] === i4; }));
        mannen[k4][i4].classList.toggle('drukt', drukkers.indexOf(k4 + '_' + i4) >= 0);
        mannen[k4][i4].classList.toggle('kopt', !!(kopper && kopper[0] === k4 && kopper[1] === i4));
        mannen[k4][i4].classList.toggle('springt', !!(springer && springer[0] === k4 && springer[1] === i4));
        mannen[k4][i4].classList.toggle('gooit', !!(gooier && gooier[0] === k4 && gooier[1] === i4));
      }
      /* de passlijn: een stippellijn over het gras van de bal naar wie hem krijgt */
      var pll = $('cbPassL');
      if (pll){
        if (lijn && !herhaal){ var v1 = op ? [lijn[0].y, 100 - lijn[0].x] : [lijn[0].x, lijn[0].y], v2 = op ? [lijn[1].y, 100 - lijn[1].x] : [lijn[1].x, lijn[1].y];
          pll.setAttribute('x1', v1[0].toFixed(2)); pll.setAttribute('y1', v1[1].toFixed(2)); pll.setAttribute('x2', v2[0].toFixed(2)); pll.setAttribute('y2', v2[1].toFixed(2)); pll.style.opacity = (0.85 * (1 - lijn[2] * 0.7)).toFixed(2); }
        else pll.style.opacity = '0';
      }
      /* buitenspel: een gele lijn bij de laatste verdediger en de vlag van de grensrechter */
      var bsl = $('cbBuitenL'), vlag = $('cbVlag');
      if (bsl && vlag){
        if (s.soort === 'kans' && s.mom.extra === 'buitenspel' && f >= 0.5){
          var kVb = 1 - s.mom.k, rb = s.mom.k ? -1 : 1, xs = [], Sb = s.mom.pad[s.mom.pad.length - 2];
          for (var ib = 0; ib < 11; ib++) if (!weg(kVb, ib)) xs.push(sm[kVb][ib].x);
          xs.sort(function(p1, p2){ return rb * (p2 - p1); });
          if (st.bsSeg !== segNr){ var lx = xs[1] != null ? xs[1] : 50 + rb * 30; st.bsx = rb > 0 ? Math.min(lx, Sb[0] - 2.5) : Math.max(lx, Sb[0] + 2.5); st.bsSeg = segNr; }
          var lx2 = st.bsx;
          if (op){ bsl.setAttribute('x1', '0'); bsl.setAttribute('x2', '100'); bsl.setAttribute('y1', (100 - lx2).toFixed(2)); bsl.setAttribute('y2', (100 - lx2).toFixed(2)); }
          else { bsl.setAttribute('y1', '0'); bsl.setAttribute('y2', '100'); bsl.setAttribute('x1', lx2.toFixed(2)); bsl.setAttribute('x2', lx2.toFixed(2)); }
          bsl.style.opacity = '0.95'; vlag.hidden = f < 0.76; vlag.style.transform = tr({ x: lx2, y: 1 }) + RECHT;
        } else { bsl.style.opacity = '0'; vlag.hidden = true; }
      }
      /* strafschoppen: per ploeg een rij bolletjes, raak of mis */
      var pb = $('cbPensBord');
      if (pb){
        var inPens = sim.pens && (s.soort === 'pen' || s.soort === 'pens');
        var pbs = '';
        if (inPens){
          var tot = s.soort === 'pens' ? 1e9 : s.nr + (f >= 0.68 ? 1 : 0), rijen2 = [[], []];
          sim.pens.reeks.forEach(function(p, n){ if (n < tot) rijen2[p.k].push(p.raak ? 'raak' : 'mis'); });
          var lang = Math.max(5, rijen2[0].length, rijen2[1].length);
          pbs = [0, 1].map(function(k){
            var bol = ''; for (var b = 0; b < lang; b++) bol += '<i class="' + (rijen2[k][b] || 'nog') + (s.soort === 'pen' && s.pen.k === k && b === rijen2[k].length && f < 0.68 ? ' nu' : '') + '"></i>';
            return '<span class="cb-pb-rij"><span class="cb-pb-club" style="--ring:' + ring[k] + '">' + esc(ploeg[k].naam) + '</span><span class="cb-pb-bol">' + bol + '</span><b>' + rijen2[k].filter(function(x){ return x === 'raak'; }).length + '</b></span>';
          }).join('');
        }
        if (st.pbs !== pbs){ st.pbs = pbs; pb.hidden = !inPens; pb.innerHTML = pbs; }
      }
      var wb = $('cbWbord');
      if (wb){
        var wbs = wbord ? wbord.k + '|' + wbord.in + '|' + wbord.uit : '';
        if (st.wbs !== wbs){ st.wbs = wbs; wb.hidden = !wbord; if (wbord) wb.innerHTML = '<span class="cb-wb-club" style="--ring:' + ring[wbord.k] + '">' + esc(ploeg[wbord.k].naam) + '</span><span class="cb-wb-in"><b>In</b>' + esc(wbord.in) + '</span><span class="cb-wb-uit"><b>Uit</b>' + esc(wbord.uit) + '</span>'; }
      }
      /* de linies: per ploeg een lijn door elke rij spelers */
      var linG = $('cbLinG');
      if (linG){
        var linH = '';
        if (st.linies) [0, 1].forEach(function(k){
          var rijen = {};
          for (var il = 0; il < 11; il++){ if (pl[k][il].pos === 'KEE' || (rood[k][il] != null && t > rood[k][il])) continue; var sl2 = pl[k][il].pos + Math.round(pl[k][il].x / 12); (rijen[sl2] = rijen[sl2] || []).push(sm[k][il]); }
          Object.keys(rijen).forEach(function(r2){ var ps = rijen[r2]; if (ps.length < 2) return; ps.sort(function(p1, p2){ return p1.y - p2.y; }); linH += '<polyline points="' + ps.map(function(q){ return op ? q.y.toFixed(1) + ',' + (100 - q.x).toFixed(1) : q.x.toFixed(1) + ',' + q.y.toFixed(1); }).join(' ') + '" stroke="' + ring[k] + '" vector-effect="non-scaling-stroke"/>'; });
        });
        if (st.linH !== linH){ st.linH = linH; linG.innerHTML = linH; }
      }
      balPos = glad('bal', balPos, fasen ? (s.soort === 'kans' && f >= 0.6 ? 60 : 24) : s.soort === 'kans' ? (f < 0.18 ? 7 : 40) : s.soort === 'pen' ? 30 : 6);
      st.balVorig = { x: balPos.x, y: balPos.y };
      /* de bal: hoog in de lucht groter, met een schaduw op het gras en een spoortje erachter */
      var hoog = balPos.h || 0;
      bal.style.transform = tr(balPos) + ' translateZ(' + (hoog * 34).toFixed(1) + 'px)' + BALRECHT + ' scale(' + (1 + hoog * 0.3).toFixed(2) + ')';
      schaduw.style.transform = tr(balPos) + ' scale(' + (1 - hoog * 0.35).toFixed(2) + ')'; schaduw.style.opacity = (0.55 - hoog * 0.3).toFixed(2);
      st.spoor = (s.soort === 'kans' && f < 0.8) || hoog > 0.15 ? [{ p: balPos, h: hoog }].concat((st.spoor || []).slice(0, 7)) : [];
      sporen.forEach(function(el, n){ var q = st.spoor[2 * n + 2]; el.style.opacity = q ? (0.45 - n * 0.1).toFixed(2) : '0'; if (q) el.style.transform = tr(q.p) + ' translateZ(' + (q.h * 34).toFixed(1) + 'px)' + BALRECHT; });
      /* een naamkaartje boven de schutter, vlak voor het schot */
      var nk = $('cbNaamkaart');
      var toon = null;
      if (s.soort === 'kans' && !s.mom.sh) toon = f < 0.75 ? ontvanger || houder : null;
      else if (s.soort === 'kans' && f > 0.25 && f < 0.78) toon = [s.mom.k, s.mom.sp];
      else if (s.soort === 'opbouw' || (s.soort === 'rust0' && s.verlies) || s.soort === 'na') toon = ontvanger || houder;
      else if (s.soort === 'kaart' && f >= 0.3) toon = [s.mom.k, s.mom.sp];
      if (toon && !(rood[toon[0]][toon[1]] != null && t > rood[toon[0]][toon[1]])){ var pk = mannen[toon[0]][toon[1]]; nk.hidden = false; var nm = naamOp(toon[0], toon[1], t); if (nk.textContent !== nm) nk.textContent = nm; nk.classList.toggle('krijgt', toon === ontvanger); nk.style.transform = pk.style.transform + ' translate(-50%, -34px)'; }
      else nk.hidden = true;
      $('cbHerhaal').hidden = !herhaal;
      /* het net bolt op bij een goal */
      var net = $('cbNet'), bolt = (s.soort === 'kans' && s.mom.s === 'goal' && f >= 0.745) || (s.soort === 'pen' && s.pen.raak && f >= 0.68 && f < 0.95);
      if (net && bolt !== net.classList.contains('bol')){
        if (bolt){
          var rechts = s.soort === 'pen' ? true : !s.mom.k;
          if (op){ net.style.cssText = 'left:44.6%;width:10.8%;height:1.9%;top:' + (rechts ? '0' : '98.1%') + ';transform-origin:50% ' + (rechts ? '100%' : '0'); }
          else net.style.cssText = 'top:44.6%;height:10.8%;width:1.9%;left:' + (rechts ? '98.1%' : '0') + ';transform-origin:' + (rechts ? '0' : '100%') + ' 50%';
        }
        net.classList.toggle('bol', bolt);
      }
      /* de camera: bij een kans iets dichterbij, bij de herhaling van een goal nog dichterbij */
      if (!stil){
        var cam = st.cam || (st.cam = { z: 1, x: 0, y: 0 }), stad = $('cbStadion'), lens = $('cbLens');
        var zDoel = herhaal ? 1.6 : s.soort === 'kans' ? 1 + 0.24 * zacht(fase(0.3, 0.6)) : s.soort === 'kaart' ? 1 + 0.18 * zacht(Math.min(fase(0.05, 0.3), 1 - fase(0.8, 1))) : s.soort === 'na' ? 1.24 - 0.24 * zacht(fase(0.4, 1)) : 1;
        if (stad && lens){
          var lr = lens.getBoundingClientRect(), brr = bal.getBoundingClientRect();
          var qx = cam.x + (brr.left + brr.width / 2 - lr.left - stad.offsetLeft - cam.x) / cam.z, qy = cam.y + (brr.top + brr.height / 2 - lr.top - stad.offsetTop - cam.y) / cam.z;
          if (st.snap || !st.camKlaar){ cam.z = zDoel; cam.x = qx; cam.y = qy; st.camKlaar = true; }
          else { var kz = 1 - Math.exp(-st.dtv * 2.2), kf = 1 - Math.exp(-st.dtv * 3.5); cam.z += (zDoel - cam.z) * kz; cam.x += (qx - cam.x) * kf; cam.y += (qy - cam.y) * kf; }
          if (cam.z < 1.003){ if (stad.style.transform) stad.style.transform = ''; }
          else { stad.style.transformOrigin = cam.x.toFixed(1) + 'px ' + cam.y.toFixed(1) + 'px'; stad.style.transform = 'scale(' + cam.z.toFixed(4) + ')'; }
        }
      }
      /* geluid: fluitje, trap, gejuich en oooh, een keer per moment */
      if (st.geluid && st.speelt && window.GELUID){
        var klank = function(naam, sl){ if (st.klank[sl]) return; st.klank[sl] = 1; GELUID.speel(naam); };
        if (segNr === 0) klank('fluit', 'begin');
        if (s.soort === 'kans' && !herhaal){
          if (f >= 0.62 && !pluk) klank('trap', segNr + 't');
          if ((s.mom.extra === 'paal' || s.mom.extra === 'lat') && f >= 0.75) klank('paal', segNr + 'p');
          if (s.mom.extra === 'buitenspel' && f >= 0.79) klank('fluit', segNr + 'f');
          if (f >= 0.77) klank(s.mom.s === 'goal' ? 'juich' : 'oooh', segNr + 'u');
        }
        if (s.soort === 'kaart' && f >= 0.3) klank('fluit', segNr + 'f');
        if (s.soort === 'aftrap' && f >= 0.78) klank('fluit', segNr + 'f');
        if (s.soort === 'rust' || s.soort === 'eind') klank('fluitlang', segNr + 'f');
        if (s.soort === 'pen'){ if (f >= 0.56) klank('trap', segNr + 't'); if (f >= 0.68) klank(s.pen.raak ? 'juich' : 'oooh', segNr + 'u'); }
        if (s.soort === 'pens') klank('juich', segNr + 'u');
      }
      /* goal: het publiek springt en er spatten vonken in de kleur van de ploeg (een keer per goal) */
      var juich = s.soort === 'kans' && s.mom.s === 'goal' && f >= 0.75;
      $('cbStadion').classList.toggle('juich', juich);
      if (juich && !herhaal && !st.gevierd[segNr]){
        st.gevierd[segNr] = 1;
        if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){
          var doel = tr({ x: s.mom.k ? 3 : 97, y: 50 }), html = '';
          for (var v = 0; v < 18; v++){ var a = (v / 18) * Math.PI * 2, af = 40 + (v % 3) * 22; html += '<i class="cb-vonk" style="--pos:' + doel + ';--dx:' + (Math.cos(a) * af).toFixed(0) + 'px;--dy:' + (Math.sin(a) * af).toFixed(0) + 'px;background:' + (v % 2 ? ring[s.mom.k] : '#FBF6F1') + '"></i>'; }
          $('cbVonken').innerHTML = html; setTimeout(function(){ var vk = $('cbVonken'); if (vk) vk.innerHTML = ''; }, 1300);
        }
      }
      var tkTekst = function(k){ var x = tkOp(k, t), d = []; d.push(sim.formatie[k]); d.push(x.via === 'vleugels' ? 'via de vleugels' : x.via === 'lang' ? 'lange ballen' : 'door het midden'); d.push(x.druk === 'hoog' ? 'hoge druk' : x.druk === 'laag' ? 'lage druk' : 'gewone druk'); d.push(x.linie === 'hoog' ? 'hoge linie' : x.linie === 'diep' ? 'diepe linie' : 'linie midden'); if (x.stijl !== 'gebalanceerd') d.push(x.stijl); if (x.breedte !== 'normaal') d.push(x.breedte); if (x.tempo !== 'normaal') d.push('tempo ' + x.tempo); return d.join(' · '); };
      var tk0 = tkTekst(0), tk1 = tkTekst(1);
      if (st.tk0 !== tk0){ st.tk0 = tk0; $('cbTk0').textContent = tk0; } if (st.tk1 !== tk1){ st.tk1 = tk1; $('cbTk1').textContent = tk1; }
      var r = $('cbRoep'); r.hidden = !roep; r.textContent = roep; r.classList.toggle('goal', roepGoal); r.classList.toggle('counter', roepSoort === 'counter'); r.classList.toggle('balwissel', roepSoort === 'balwissel'); r.classList.toggle('geel', kaartKleur === 'geel'); r.classList.toggle('rood', kaartKleur === 'rood');
      $('cbMinuut').textContent = s.soort === 'rust' ? 'rust' : s.soort === 'eind' ? 'einde' : s.soort === 'pen' || s.soort === 'pens' ? 'strafschoppen ' + (s.soort === 'pens' ? s.stand : f >= 0.68 ? s.stand : [s.stand[0] - (s.pen.raak && !s.pen.k ? 1 : 0), s.stand[1] - (s.pen.raak && s.pen.k ? 1 : 0)]).join('-') : s.m + 'e minuut';
      var sch = $('cbSchuif'); if (document.activeElement !== sch) sch.value = Math.round(t / st.totaal * 1000);
      verslag(t);
      st.snap = false;
    }
    function stap(tijd){
      if (speler2 !== st) return;
      var dt = st.laatst ? Math.min(0.1, (tijd - st.laatst) / 1000) : 0; st.laatst = tijd;
      st.dtv = st.speelt ? dt * st.snel : dt * 3;
      if (st.speelt){ st.t = Math.min(st.totaal, st.t + dt * st.snel); if (st.t >= st.totaal){ st.speelt = false; $('cbPauze').textContent = 'Opnieuw'; } }
      if (st.verstop){
        var voorbij = segs.filter(function(s){ return s.mom && s.start <= st.t; }).length;
        if (voorbij !== st.gezienTot){ st.gezienTot = voorbij; streepjes(); }
        if (st.t >= st.totaal){ st.verstop = false; streepjes(); var f = st.opEind; st.opEind = null; if (f) f(); }
      }
      teken();
      st.raf = requestAnimationFrame(stap);
    }
    $('cbPauze').onclick = function(){
      if (st.t >= st.totaal){ st.t = 0; st.regels = -1; st.speelt = true; st.snap = true; st.klank = {}; st.gevierd = {}; }
      else st.speelt = !st.speelt;
      this.textContent = st.speelt ? 'Pauze' : 'Verder';
    };
    /* snelheid: 1x, 2x en 0,5x om een actie rustig te bekijken */
    $('cbSnel').onclick = function(){ var r = [1, 2, 0.5]; st.snel = r[(r.indexOf(st.snel) + 1) % r.length]; this.textContent = 'Snelheid ' + (st.snel === 0.5 ? '0,5' : st.snel) + '×'; };
    $('cbLinies').onclick = function(){ st.linies = !st.linies; this.setAttribute('aria-pressed', st.linies); };
    var gk = $('cbGeluid');
    function zetGk(){ gk.setAttribute('aria-pressed', !!st.geluid); gk.textContent = st.geluid ? 'Geluid aan' : 'Geluid uit'; }
    if (!window.GELUID) gk.hidden = true;
    try { st.geluid = !!window.GELUID && localStorage.getItem('cb-geluid') === 'aan' && GELUID.aan(); } catch (e){ st.geluid = false; }
    zetGk();
    gk.onclick = function(){
      st.geluid = !st.geluid;
      try { localStorage.setItem('cb-geluid', st.geluid ? 'aan' : 'uit'); } catch (e){}
      if (st.geluid && window.GELUID){ if (!GELUID.aan()) GELUID.zetAan(true); setTimeout(function(){ GELUID.speel('fluit'); }, 60); }
      zetGk();
    };
    $('cbKansen').onclick = function(){
      var s = segs.filter(function(x){ return st.t < x.start + x.d; })[0] || segs[segs.length - 1], f = (st.t - s.start) / Math.max(0.001, s.d);
      st.kansen = !st.kansen; this.setAttribute('aria-pressed', st.kansen); tijden(); st.t = s.start + f * s.d; st.regels = -1;
      streepjes();
    };
    $('cbEind').onclick = function(){ st.t = st.totaal; st.regels = -1; st.snap = true; st.klank = {}; };
    $('cbSchuif').oninput = function(){ st.t = +this.value / 1000 * st.totaal; st.regels = -1; st.gevierd = {}; st.snap = true; st.klank = {}; };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){ st.kansen = true; tijden(); $('cbKansen').setAttribute('aria-pressed', 'true'); }
    st.segs = segs; window.CBWED = st;
    st.raf = requestAnimationFrame(stap);
  }

  /* ---------- stand ---------- */
  /* meekijken bij een andere divisie: alleen als toeschouwer (stand, uitslagen en krant) */
  var kijkDiv = 0, kijkData = {};
  function ligaNu(){ return kijkDiv && liga && kijkDiv !== liga.div && kijkData[kijkDiv] ? kijkData[kijkDiv] : (liga || {}); }
  /* de divisie als klein keuzemenu in de kop; zonder tweede divisie gewoon de naam */
  function divKeuze(soort){
    var n = (liga && liga.divisies) || 1, eigen = (liga && liga.div) || 1, nu2 = ligaNu().div || eigen, k = '';
    if (n < 2) return C.divNaam(nu2);
    for (var d = 1; d <= n; d++) k += '<button type="button" role="option" class="cb-divopt" data-kijkdiv="' + d + '" aria-selected="' + (d === nu2) + '"><span>' + C.divNaam(d) + '</span>' + (d === eigen ? '<small>jij</small>' : '') + '</button>';
    return '<span class="cb-divmenu cb-divmenu-' + soort + '"><button type="button" class="cb-divsel" data-divopen aria-haspopup="listbox" aria-expanded="false" aria-label="' + C.divNaam(nu2) + ', kies een divisie om mee te kijken">' + C.divNaam(nu2) + '</button>' +
      '<span class="cb-divlijst' + (n > 6 ? ' veel' : '') + '" role="listbox" aria-label="Divisies" hidden>' + k + '</span></span>';
  }
  /* het menu open en dicht: klik op de knop, klik ernaast of Escape */
  function divMenuDicht(behalve){
    Array.prototype.forEach.call(document.querySelectorAll('.cb-divmenu'), function(m){
      if (m === behalve) return;
      var l = m.querySelector('.cb-divlijst'), b = m.querySelector('[data-divopen]');
      if (l && !l.hidden){ l.hidden = true; b.setAttribute('aria-expanded', 'false'); }
    });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-divopen]'), m = e.target.closest('.cb-divmenu');
    if (b){
      var l = b.parentNode.querySelector('.cb-divlijst'), open = l.hidden;
      divMenuDicht(b.parentNode); l.hidden = !open; b.setAttribute('aria-expanded', String(open));
      /* alleen met het toetsenbord meteen naar de lijst; met de muis geen focusrand */
      if (open && e.detail === 0){ var huidig = l.querySelector('[aria-selected="true"]') || l.querySelector('.cb-divopt'); if (huidig) huidig.focus(); }
      return;
    }
    if (!m) divMenuDicht(null);
  });
  document.addEventListener('keydown', function(e){
    var m = e.target.closest && e.target.closest('.cb-divmenu'); if (!m) return;
    var l = m.querySelector('.cb-divlijst'); if (!l || l.hidden) return;
    var opts = Array.prototype.slice.call(l.querySelectorAll('.cb-divopt')), i = opts.indexOf(document.activeElement);
    if (e.key === 'Escape'){ e.preventDefault(); divMenuDicht(null); m.querySelector('[data-divopen]').focus(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight'){ e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)].focus(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft'){ e.preventDefault(); opts[Math.max(0, i - 1)].focus(); }
  });
  function toeschouwer(l){
    return l.kijk ? '<p class="cb-toeschouwer">Je kijkt mee als toeschouwer. <button type="button" class="cb-link" data-kijkdiv="' + ((liga && liga.div) || 1) + '">Terug naar jouw divisie</button></p>' : '';
  }
  function kijkNaar(d){
    var terug = scherm;
    if (!liga || d === liga.div){ kijkDiv = 0; naar(terug, 'stil'); return; }
    api('/kijk?div=' + d).then(function(j){
      if (!j || !j.kijk){ melding((j && j.fout) || 'Dat lukte niet.'); naar(terug, 'stil'); return; }
      kijkData[d] = j; kijkDiv = d; naar(terug, 'stil');
    });
  }
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-kijkdiv]'); if (b) kijkNaar(+b.getAttribute('data-kijkdiv')); });
  function tekenStand(){
    var l = ligaNu(), kijk = !!l.kijk, st = l.clubs || [], sp = spoiler('competitie');
    if (sp){ $('cb-stand').innerHTML = '<div style="max-width:640px">' + muur(sp, 'De stand') + '</div>'; return; }
    var echt = st.filter(function(x){ return !x.bot; });
    var tabel = '<table class="cb-tabel"><thead><tr><th>Plek</th><th>Club</th><th class="r" title="gespeeld">Gs</th><th class="r cb-wgv" title="gewonnen">W</th><th class="r cb-wgv" title="gelijk">G</th><th class="r cb-wgv" title="verloren">V</th><th class="r" title="doelpunten voor en tegen">Doelsaldo</th><th class="r">Punten</th></tr></thead><tbody>' + st.map(function(x, i){
      var er = x.bot ? -1 : echt.indexOf(x), ne = echt.length;
      var zone = er < 0 ? '' : er === 0 && (l.div || 1) === 1 ? ' kampioen' : er < R.promotie && l.div > 1 ? ' op' : er >= ne - R.promotie && l.div < l.divisies ? ' neer' :
        (er < R.promotie + R.playoff && l.div > 1) || (er >= ne - R.promotie - R.playoff && l.div < l.divisies) ? ' po' : '';
      return '<tr class="' + (x.jij ? 'mijn' : '') + zone + '"><td>' + (i + 1) + '</td><td>' + metSterren(C.logoSvg(x.logo, x.k1, x.k2, 18, '', x.vorm, x.letters), x.jij ? titelsVan(club) : x.titels, 6) + (x.bot ? '' : '<i class="cb-status ' + (x.jij ? 'online' : esc(x.status || 'weg')) + '" title="' + (x.jij || x.status === 'online' ? 'nu online' : x.status === 'recent' ? 'het afgelopen uur online' : 'langer dan een uur weg') + '"></i>') + esc(x.naam) + (x.bot ? ' <small class="cb-klein">(vult aan)</small>' : '') + (club.rivaal && !x.bot && x.naam === club.rivaal.naam ? ' <b class="cb-derbyteken">rivaal</b>' : '') + '</td><td class="r">' + (x.w + x.g + x.v) + '</td><td class="r cb-wgv">' + x.w + '</td><td class="r cb-wgv">' + x.g + '</td><td class="r cb-wgv">' + x.v + '</td><td class="r">' + x.dv + '-' + x.dt + '</td><td class="r"><b>' + x.p + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    /* de legenda: wat de gekleurde streep voor de plek betekent */
    var leg = [];
    if ((l.div || 1) === 1) leg.push(['kampioen', 'Kampioen: speelt de Supercup en krijgt een prijs in de prijzenkast']);
    if (l.div > 1) leg.push(['op', 'De beste ' + R.promotie + ' gaan naar de ' + C.divNaam(l.div - 1)]);
    if (l.div < l.divisies) leg.push(['neer', 'De laatste ' + R.promotie + ' gaan naar de ' + C.divNaam(l.div + 1)]);
    if (l.div > 1) leg.push(['po', 'De nummers 3 en 4 spelen play-offs tegen de nummers 3 en 4 van onderen uit de ' + C.divNaam(l.div - 1)]);
    if (l.div < l.divisies) leg.push(['po', 'De nummers 3 en 4 van onderen spelen play-offs tegen de nummers 3 en 4 van de ' + C.divNaam(l.div + 1)]);
    if ((l.divisies || 1) <= 1) leg.push(['geen', 'Er is nu een divisie, dus niemand promoveert of degradeert. Bij meer dan ' + R.maxDivisie + ' clubs komt er een tweede divisie bij.']);
    tabel += '<p class="cb-statusuitleg"><span><i class="cb-status online"></i>nu online</span><span><i class="cb-status recent"></i>het afgelopen uur online</span><span><i class="cb-status weg"></i>langer dan een uur weg</span></p>';
    tabel += '<ul class="cb-legenda">' + leg.map(function(x){ return '<li><i class="' + x[0] + '"></i>' + x[1] + '</li>'; }).join('') + '</ul>';
    var laatste = l.laatste ? '<ul class="cb-uitslagen">' + l.laatste.wedstrijden.map(function(a){ return '<li><button type="button" data-kijk="' + esc(l.laatste.dag) + '|' + l.laatste.div + '|' + a.m + '"><span>' + esc(a.t) + '</span><b>' + a.s[0] + ' - ' + a.s[1] + '</b><span>' + esc(a.u) + '</span></button></li>'; }).join('') + '</ul><p class="cb-klein">Klik een wedstrijd om hem terug te kijken.</p>' : '<p class="cb-klein">Na de eerste speelronde zie je hier de uitslagen.</p>';
    $('cb-stand').innerHTML = '<div class="cb-standscherm"><div class="cb-kol"><div class="cb-kaart"><h2>' + divKeuze('stand') + ' · seizoen ' + (l.seizoen || 1) + ', na ' + (l.ronde || 0) + ' van ' + rondes() + ' speelrondes</h2>' + toeschouwer(l) + tabel +
      '<p class="cb-klein">Een divisie heeft 8 tot ' + R.maxDivisie + ' clubs. Clubs met "vult aan" zijn computerclubs, zodat er altijd minstens acht spelen. Bij een oneven aantal is elke ronde een club vrij; die speelt vriendschappelijk. Winst is 3 punten, gelijk 1. De beste ' + R.promotie + ' gaan na het seizoen een divisie omhoog, de laatste ' + R.promotie + ' een omlaag. De nummers 3 en 4 van onderen spelen daarna play-offs tegen de nummers 3 en 4 van de divisie eronder. Computerclubs tellen hierbij niet mee.</p></div>' +
      '<div class="cb-kaart"><h2>Uitslagen van de laatste ronde</h2>' + laatste + '</div>' + verloopKaart(l) + nieuwsKaart(l) + topscorersKaart(l) + '</div>' +
      '<div class="cb-kol">' + spanningKaart(l) + (l.playoff && !kijk ? playoffHtml(l.playoff) : '') + '<a class="cb-live" href="clubbaas.html?bord=1' + (kijk ? '&amp;div=' + l.div : '') + '" target="_blank" rel="noopener">Clubbaas live: de wedstrijd van de ronde op het bord</a>' + (kijk ? '' : voorspelKaart(l) + mijnProgramma(l) + oefenKaart()) + '</div></div>';
  }
  /* ---------- de krant: artikelen na elke speelronde en bekerronde ---------- */
  var DAGLANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function krantDatum(t){ var d = new Date(t); return DAGLANG[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()] + ' ' + d.getFullYear(); }

  /* ---------- beeld in de krant: getekende persfoto's, het doelpunt als filmpje, het scorebord en de beker ---------- */
  var krantNr = 0;
  function rustig(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function krantKleur(a, k){ var c = a.clubs && a.clubs[k]; return c ? [c.k1 || '#204ECF', c.k2 || '#FBF6F1'] : ['#D4A93A', '#FBF6F1']; }
  function gezichtSvg(naam, x, y, r, ring, stemming){
    return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + (r + r * 0.12) + '" fill="' + ring + '"/><circle r="' + r + '" fill="#FBF6F1"/>' +
      '<g transform="scale(' + (r / 50).toFixed(3) + ')">' + (window.AVATAR && AVATAR.inhoud ? AVATAR.inhoud(naam, '', stemming || '') : '') + '</g></g>';
  }
  /* de persfoto: avond in het stadion, de tribune in clubkleuren, flitsers, en de held die juicht */
  function persFoto(a){
    var f = a.foto || (a.soort === 'svw' ? { naam: String(a.kop || '').replace(/ is de speler van de week$/, ''), svw: true } : null);
    if (!f || !f.naam) return '';
    var id = 'krf' + (++krantNr), kl = f.svw ? ['#D4A93A', '#14224C'] : krantKleur(a, f.k || 0), r = C.rng(C.hash('foto:' + f.naam + ':' + (a.id || a.t))), x, y, rij, g = '';
    /* de tribune: rijen supporters als stipjes, achteraan donkerder */
    for (rij = 0; rij < 6; rij++){
      y = 22 + rij * 15;
      for (x = 6 + (rij % 2) * 5; x < 320; x += 10){
        var c = r() < 0.5 ? kl[0] : r() < 0.7 ? kl[1] : '#83A5F2';
        g += '<circle cx="' + (x + r() * 3).toFixed(1) + '" cy="' + (y + r() * 3).toFixed(1) + '" r="' + (3.6 + rij * 0.35).toFixed(1) + '" fill="' + c + '" opacity="' + (0.3 + rij * 0.1).toFixed(2) + '"/>';
      }
    }
    var flits = ''; for (var i = 0; i < 7; i++){ x = 12 + r() * 296; y = 20 + r() * 70; var m = 2 + r() * 3; flits += '<path d="M' + x.toFixed(1) + ' ' + (y - m * 2).toFixed(1) + 'L' + (x + m * 0.4).toFixed(1) + ' ' + y.toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y + m * 2).toFixed(1) + 'L' + (x - m * 0.4).toFixed(1) + ' ' + y.toFixed(1) + 'ZM' + (x - m * 2).toFixed(1) + ' ' + y.toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y - m * 0.4).toFixed(1) + 'L' + (x + m * 2).toFixed(1) + ' ' + y.toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y + m * 0.4).toFixed(1) + 'Z" fill="#FBF6F1"/>'; }
    var snip = ''; for (i = 0; i < 30; i++){ x = 40 + r() * 240; y = 8 + r() * 150; snip += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (3 + r() * 3).toFixed(1) + '" height="' + (1.6 + r() * 1.4).toFixed(1) + '" rx=".6" fill="' + [kl[0], kl[1], '#EA9836', '#FBF6F1'][i % 4] + '" transform="rotate(' + Math.round(r() * 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }
    var banen = ''; for (i = 0; i < 8; i++) banen += '<rect x="' + (i * 40) + '" y="150" width="40" height="50" fill="' + (i % 2 ? '#1E4BC9' : '#2353D6') + '"/>';
    var svg = '<svg viewBox="0 0 320 200" role="img" aria-label="' + esc(f.bij || f.naam) + '">' +
      '<defs><linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1029"/><stop offset="1" stop-color="#14224C"/></linearGradient>' +
      '<radialGradient id="' + id + 'g" cx="50%" cy="56%" r="45%"><stop offset="0" stop-color="#FBF6F1" stop-opacity=".34"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'm" cx="0" cy="0" r="1"><stop offset="0" stop-color="#FBF6F1" stop-opacity=".55"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="320" height="200" fill="url(#' + id + 'l)"/>' + g + flits + banen +
      '<rect y="146" width="320" height="5" fill="' + kl[0] + '"/>' +
      '<ellipse cx="18" cy="6" rx="80" ry="60" fill="url(#' + id + 'm)"/><ellipse cx="302" cy="6" rx="80" ry="60" fill="url(#' + id + 'm)"/>' +
      '<rect width="320" height="200" fill="url(#' + id + 'g)"/>' + snip +
      gezichtSvg(f.naam, 160, 112, 50, kl[0], 'blij') +
      (f.svw ? '<path d="M160 44l5.3 10.7 11.8 1.7-8.5 8.3 2 11.7-10.6-5.6-10.6 5.6 2-11.7-8.5-8.3 11.8-1.7z" fill="#D4A93A" stroke="#14224C" stroke-width="1.5"/>' : '') +
      '</svg>';
    return '<figure class="kr-foto">' + svg + '<figcaption>' + esc(f.bij || f.naam) + ' <i>Foto: Clubbaas Courant</i></figcaption></figure>';
  }
  /* het filmpje: het beslissende doelpunt op het veld, de bal volgt de echte weg uit de wedstrijd */
  function doelFilm(a, vast){
    var f = a.film; if (!f || !f.pad || f.pad.length < 2) return '';
    var kl = krantKleur(a, f.k), stil = vast || rustig(), D = '5.2s';
    var p = f.pad.map(function(q){ return [(q[0] * 1.05).toFixed(1), (q[1] * 0.68).toFixed(1)]; });
    var d = 'M' + p.map(function(q){ return q.join(' '); }).join('L'), eind = p[p.length - 1], schot = p[p.length - 2];
    var anim = function(attr, waarden, tijden){ return stil ? '' : '<animate attributeName="' + attr + '" values="' + waarden + '" keyTimes="' + tijden + '" dur="' + D + '" repeatCount="indefinite"/>'; };
    var spoor = '<path d="' + d + '" fill="none" stroke="#FBF6F1" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round" opacity=".75" pathLength="1" stroke-dasharray="1"' + (stil ? '' : ' stroke-dashoffset="1"') + '>' + anim('stroke-dashoffset', '1;0;0', '0;.55;1') + '</path>';
    var stippen = p.slice(0, -1).map(function(q){ return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r=".8" fill="#FBF6F1" opacity=".8"/>'; }).join('');
    var wie = '';
    if (f.asNaam) wie += '<g' + (stil ? '' : ' opacity="0"') + '>' + gezichtSvg(f.asNaam, +p[0][0], +p[0][1] - 6.5, 4.6, kl[0], '') + anim('opacity', '0;1;1;0', '0;.06;.95;1') + '</g>';
    wie += '<g' + (stil ? '' : ' opacity="0"') + '>' + gezichtSvg(f.naam, +schot[0], +schot[1] - 6.5, 4.6, kl[0], f.s === 'goal' ? 'blij' : '') + anim('opacity', '0;0;1;1;0', '0;.3;.36;.95;1') + '</g>';
    var bal = stil ? '<circle cx="' + eind[0] + '" cy="' + eind[1] + '" r="1.25" fill="#FBF6F1" stroke="#0B1029" stroke-width=".35"/>' :
      '<circle r="1.25" fill="#FBF6F1" stroke="#0B1029" stroke-width=".35"><animateMotion path="' + d + '" keyPoints="0;1;1" keyTimes="0;.55;1" calcMode="linear" dur="' + D + '" repeatCount="indefinite"/></circle>';
    var roep = f.s === 'goal' ? 'GOAL!' : 'GERED!';
    var tekst = '<text x="52.5" y="20" text-anchor="middle" font-size="10" font-weight="800" fill="#FBF6F1" stroke="' + (f.s === 'goal' ? kl[0] : '#14224C') + '" stroke-width="1.6" paint-order="stroke" letter-spacing=".5"' + (stil ? '' : ' opacity="0"') + '>' + roep + anim('opacity', '0;0;1;1;0', '0;.55;.6;.92;1') + '</text>';
    var wat = f.s === 'goal' ? (f.sh === 'pen' ? 'strafschop' : f.sh === 'vrij' ? 'vrije trap' : f.sh === 'hoek' ? 'na een hoekschop' : '') : 'redding';
    var onder = f.m + "' &middot; " + esc(f.naam) + (f.s === 'goal' ? ' (' + f.stand[0] + '-' + f.stand[1] + ')' : ' schiet, de keeper redt') + (f.asNaam && f.s === 'goal' ? ', pass van ' + esc(f.asNaam) : '') + (wat && f.s === 'goal' ? ', ' + wat : '');
    return '<figure class="kr-film"><div class="kr-filmvak">' + veldLijnen(false) +
      '<svg class="kr-filmlaag" viewBox="0 0 105 68" aria-hidden="true">' + spoor + stippen + wie + bal + tekst + '</svg>' +
      '<span class="kr-filmlabel">' + (vast ? 'Foto van de week' : f.s !== 'goal' ? 'De redding van de wedstrijd' : a.score && a.score[0] === a.score[1] ? 'Het laatste doelpunt' : 'Het beslissende doelpunt') + '</span></div>' +
      '<figcaption>' + onder + '</figcaption></figure>';
  }
  /* het scorebord bij het rondeoverzicht */
  function scoreBord(a){
    var b = a.bord; if (!b || !b.length) return '';
    var kort = function(t){ t = String(t || ''); return t.length > 15 ? t.slice(0, 14) + '.' : t; }, rij = 22, H = 46 + b.length * rij, g = '';
    b.forEach(function(w, i){
      var y = 52 + i * rij;
      g += '<text x="20" y="' + y + '" fill="#FBF6F1">' + esc(kort(w.t)) + '</text><text x="160" y="' + y + '" text-anchor="middle" fill="#EA9836" font-weight="700">' + w.s[0] + ' - ' + w.s[1] + '</text><text x="300" y="' + y + '" text-anchor="end" fill="#FBF6F1">' + esc(kort(w.u)) + '</text>';
    });
    return '<figure class="kr-foto kr-bord"><svg viewBox="0 0 320 ' + H + '" role="img" aria-label="Scorebord van speelronde ' + (a.ronde || '') + '">' +
      '<rect width="320" height="' + H + '" rx="10" fill="#0B1029"/><rect x="4" y="4" width="312" height="' + (H - 8) + '" rx="7" fill="none" stroke="#2A3766" stroke-width="2"/>' +
      '<text x="160" y="26" text-anchor="middle" fill="#EA9836" font-size="12" font-weight="700" letter-spacing="3">SPEELRONDE ' + (a.ronde || '') + '</text>' +
      '<g font-family="ui-monospace,Consolas,monospace" font-size="12.5">' + g + '</g></svg></figure>';
  }
  /* de beker: een glanzende trofee op een sokkel in het licht van een spot, met de naam van de winnaar of de ronde */
  /* de loting van de Kerstbeker: de poules als kaartjes, je eigen club gemarkeerd */
  function pouleBeeld(a){
    var mijn = club && club.naam;
    return '<div class="kr-poules"><span class="kr-poules-kop">Kerstbeker &middot; de poules' + (a.div ? ' met clubs uit de ' + C.divNaam(a.div) : '') + '</span><div class="kr-poules-rij">' + (a.poules || []).map(function(g){
      return '<div class="kr-poule' + (g.clubs.some(function(c){ return c.naam === mijn; }) ? ' jouw' : '') + '"><b>Poule ' + esc(g.naam) + '</b><ul>' + g.clubs.map(function(c){
        return '<li' + (c.naam === mijn ? ' class="jij"' : '') + '>' + (c.k1 ? C.logoSvg(c.logo, c.k1, c.k2, 16, '', c.vorm, c.letters) : '') + '<span>' + esc(c.naam) + '</span></li>';
      }).join('') + '</ul></div>';
    }).join('') + '</div></div>';
  }
  /* na de play-offs: wie er in de divisie bij komt en wie er vertrekt */
  function indelingBeeld(a){
    var kol = function(titel, l, op){ return '<div><h4>' + titel + '</h4><ul>' + l.map(function(x){ var omhoog = /^promoveert|^won/.test(x.r); return '<li><i class="' + (omhoog ? 'op' : 'neer') + '" aria-hidden="true">' + (omhoog ? '&#9650;' : '&#9660;') + '</i><b>' + esc(x.n) + '</b><small>' + esc(x.r) + '</small></li>'; }).join('') + '</ul></div>'; };
    return '<div class="kr-indeling"><p>' + esc(a.divNaam || '') + ' &middot; volgend seizoen</p>' + kol('Erbij', a.komt || []) + kol('Weg', a.gaat || []) + '</div>';
  }
  function bekerBeeld(a){
    var naam = a.beker || (/Kerstbeker/.test(a.kop || '') ? 'Kerstbeker' : 'Klassenbeker'), plaat = a.winnaar || a.rondeNaam || '', kerst = naam === 'Kerstbeker', wint = !!a.winnaar;
    var r = C.rng(C.hash('beker:' + (a.id || a.t))), id = 'krb' + (++krantNr), i, x, y, n;
    var ster = function(cx, cy, m, kl){ return '<path d="M' + cx + ' ' + (cy - m) + 'Q' + cx + ' ' + cy + ' ' + (cx + m) + ' ' + cy + 'Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy + m) + 'Q' + cx + ' ' + cy + ' ' + (cx - m) + ' ' + cy + 'Q' + cx + ' ' + cy + ' ' + cx + ' ' + (cy - m) + 'Z" fill="' + (kl || '#FFF8DC') + '"/>'; };
    var achter = '';
    /* sneeuw bij de Kerstbeker, sterretjes in de lucht bij de Klassenbeker */
    for (i = 0; i < (kerst ? 46 : 22); i++){ x = r() * 320; y = r() * 170; achter += kerst ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.7 + r() * 1.6).toFixed(1) + '" fill="#FBF6F1" opacity="' + (0.35 + r() * 0.5).toFixed(2) + '"/>' : '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.5 + r() * 0.9).toFixed(1) + '" fill="#83A5F2" opacity="' + (0.3 + r() * 0.5).toFixed(2) + '"/>'; }
    var snip = '';
    if (wint) for (i = 0; i < 44; i++){ x = 10 + r() * 300; y = 4 + r() * 180; n = (3 + r() * 4).toFixed(1); snip += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + n + '" height="' + (n * 0.45).toFixed(1) + '" rx=".6" fill="' + ['#F26749', '#EA9836', '#83A5F2', '#FBF6F1', '#F6DC8A'][i % 5] + '" transform="rotate(' + Math.round(r() * 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }
    var goud = 'url(#' + id + 'g)', kort = function(t, m){ t = String(t || ''); return t.length > m ? t.slice(0, m - 1) + '.' : t; };
    var lint = wint ? '<path d="M113 96l11 3-4 46-6-7-7 6z" fill="#F26749"/><path d="M113 96l11 3-1 12-11-3z" fill="#0B1029" opacity=".18"/>' +
      '<path d="M207 96l-11 3 4 46 6-7 7 6z" fill="#204ECF"/><path d="M207 96l-11 3 1 12 11-3z" fill="#0B1029" opacity=".18"/>' : '';
    var strik = kerst ? '<path d="M160 128c-10-8-20-6-18 0c2 6 12 4 18 0zM160 128c10-8 20-6 18 0c-2 6-12 4-18 0z" fill="#F26749"/><path d="M158 128l-6 14 5-2 3 4zM162 128l6 14-5-2-3 4z" fill="#D9472F"/><circle cx="160" cy="128" r="3" fill="#D9472F"/>' : '';
    return '<figure class="kr-foto"><svg viewBox="0 0 320 200" role="img" aria-label="De ' + esc(naam) + (plaat ? ', ' + esc(plaat) : '') + '">' +
      '<defs>' +
        '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A560F"/><stop offset=".22" stop-color="#C8952E"/><stop offset=".4" stop-color="#FFF1BE"/><stop offset=".52" stop-color="#F2CF6E"/><stop offset=".78" stop-color="#B9852A"/><stop offset="1" stop-color="#6B4A0C"/></linearGradient>' +
        '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4C8"/><stop offset="1" stop-color="#C8952E"/></linearGradient>' +
        '<radialGradient id="' + id + 'b" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#5A400C"/><stop offset="1" stop-color="#2E2006"/></radialGradient>' +
        '<linearGradient id="' + id + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3766"/><stop offset="1" stop-color="#0B1029"/></linearGradient>' +
        '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF6F1" stop-opacity=".24"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></linearGradient>' +
        '<radialGradient id="' + id + 'l" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="' + (kerst ? '#2A3766' : '#204ECF') + '"/><stop offset="1" stop-color="#0B1029"/></radialGradient>' +
        '<radialGradient id="' + id + 'h" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F6DC8A" stop-opacity=".45"/><stop offset="1" stop-color="#F6DC8A" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="' + id + 'k"><path d="M104 40C104 92 128 116 160 118C192 116 216 92 216 40Z"/></clipPath>' +
      '</defs>' +
      '<rect width="320" height="200" fill="url(#' + id + 'l)"/>' + achter +
      /* de spot van boven en de lichtvlek op de vloer */
      '<path d="M132 0H188L262 200H58Z" fill="url(#' + id + 's)"/>' +
      '<ellipse cx="160" cy="186" rx="128" ry="12" fill="#FBF6F1" opacity=".08"/>' +
      '<circle cx="160" cy="78" r="78" fill="url(#' + id + 'h)"/>' + snip + lint +
      /* de oren */
      '<g fill="none" stroke-linecap="round"><path d="M108 50C74 46 70 96 120 100" stroke="#6B4A0C" stroke-width="10"/><path d="M108 50C74 46 70 96 120 100" stroke="' + goud + '" stroke-width="7"/><path d="M104 54C84 54 80 84 108 94" stroke="#FFF1BE" stroke-width="1.6" opacity=".7"/>' +
        '<path d="M212 50C246 46 250 96 200 100" stroke="#6B4A0C" stroke-width="10"/><path d="M212 50C246 46 250 96 200 100" stroke="' + goud + '" stroke-width="7"/></g>' +
      /* de kelk met een gegraveerde band en een ster */
      '<path d="M104 40C104 92 128 116 160 118C192 116 216 92 216 40Z" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1.2"/>' +
      '<g clip-path="url(#' + id + 'k)"><rect x="96" y="58" width="128" height="9" fill="#8A6414" opacity=".55"/><rect x="96" y="58" width="128" height="1.4" fill="#FFF1BE" opacity=".6"/><rect x="96" y="66" width="128" height="1" fill="#FFF1BE" opacity=".35"/></g>' +
      '<path d="M160 76l4.4 8.9 9.8 1.4-7.1 6.9 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.1-6.9 9.8-1.4z" fill="#C8952E" stroke="#7A560F" stroke-width="1"/><path d="M160 79l3.2 6.6" stroke="#FFF1BE" stroke-width="1" opacity=".7"/>' +
      '<path d="M118 48C120 78 132 100 150 112" stroke="#FFFBEA" stroke-width="4.5" fill="none" opacity=".55" stroke-linecap="round"/><path d="M128 46C129 60 133 72 139 82" stroke="#FFFBEA" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>' +
      /* de rand van boven */
      '<ellipse cx="160" cy="40" rx="56" ry="9" fill="url(#' + id + 'r)" stroke="#7A560F" stroke-width="1"/><ellipse cx="160" cy="41" rx="49" ry="6" fill="url(#' + id + 'b)"/>' +
      /* steel, knoop en voet */
      '<path d="M150 116H170L166 138H154Z" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1"/>' +
      '<ellipse cx="160" cy="127" rx="12" ry="4.2" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1"/>' + strik +
      '<path d="M136 138H184L196 152H124Z" fill="' + goud + '" stroke="#6B4A0C" stroke-width="1"/><rect x="122" y="151" width="76" height="4" rx="1.5" fill="url(#' + id + 'r)" stroke="#6B4A0C" stroke-width=".8"/>' +
      /* de sokkel met het naambordje */
      '<rect x="98" y="155" width="124" height="34" rx="3" fill="url(#' + id + 'p)" stroke="#0B1029" stroke-width="1"/><rect x="98" y="155" width="124" height="1.5" fill="#F2CF6E" opacity=".7"/>' +
      '<rect x="107" y="160" width="106" height="24" rx="2" fill="' + goud + '" stroke="#6B4A0C" stroke-width=".8"/>' +
      '<text x="160" y="170" text-anchor="middle" fill="#14224C" font-size="8.5" font-weight="800" letter-spacing="1.2">' + esc(naam.toUpperCase()) + '</text>' +
      (plaat ? '<text x="160" y="180" text-anchor="middle" fill="#14224C" font-size="7.5" font-weight="600">' + esc(kort(plaat, 24)) + '</text>' : '') +
      /* glinsters */
      ster(122, 46, 6) + ster(208, 37, 4.5) + ster(182, 104, 3.5) + (wint ? ster(70, 40, 5, '#F6DC8A') + ster(252, 58, 6, '#F6DC8A') + ster(240, 128, 4, '#FBF6F1') : '') +
      '</svg></figure>';
  }
  /* vooruitblik: de twee clubs met hun plek en hun vorm (laatste vijf) */
  function vooruitBeeld(a){
    if (!a.clubs || a.clubs.length < 2) return '';
    var chips = function(v){ v = String(v || ''); return v ? v.split('').map(function(u){ return '<i class="kr-vorm ' + u + '">' + ({ w: 'W', g: 'G', v: 'V' })[u] + '</i>'; }).join('') : '<small>nog geen wedstrijden</small>'; };
    var kant = function(i){ var c = a.clubs[i]; return '<div class="kr-vs-club">' + C.logoSvg(c.logo, c.k1, c.k2, 52, '', c.vorm, c.letters) + '<b>' + esc(c.naam) + '</b><small>plek ' + ((a.plekken || [])[i] || '-') + '</small><span class="kr-vs-vorm" aria-label="Vorm: ' + esc(String((a.vorm || [])[i] || '').toUpperCase()) + '">' + chips((a.vorm || [])[i]) + '</span></div>'; };
    var d = a.om ? new Date(a.om) : null;
    var l = ligaNu(), vw = l && l.voorspel && l.voorspel.ronde === (a.ronde || 0) + 1 ? l.voorspel.wedstrijden.filter(function(w){ return w.t === a.clubs[0].naam && w.u === a.clubs[1].naam; })[0] : null;
    var na = vw && vw.n ? anderen(vw.n, vw.k) : null, nk = na ? na[0] + na[1] + na[2] : 0;
    var klas = nk ? '<div class="kr-vs-klas"><span>Zo voorspellen de andere clubs &middot; ' + nk + (nk === 1 ? ' club' : ' clubs') + '</span>' + klasBalk(na, a.clubs[0].naam, a.clubs[1].naam, '') + '</div>' : '';
    return '<div class="kr-vs">' + kant(0) + '<div class="kr-vs-mid"><span>tegen</span>' + (d ? '<small>' + dagKort(a.om) + '<br>' + uurTekst(a.om) + '</small>' : '') + '</div>' + kant(1) + klas + '</div>';
  }
  /* het elftal van de week op een half veld, 4-3-3, met de gezichtjes in clubkleur */
  function elftalBeeld(a){
    var e = a.elf; if (!e || e.length !== 11) return '';
    var rijen = [[e[0]], e.slice(1, 5), e.slice(5, 8), e.slice(8, 11)], ys = [236, 178, 118, 58], g = '';
    var kort = function(n){ n = String(n || ''); var d = n.split(' '); n = d.length > 1 ? d[d.length - 1] : n; return n.length > 12 ? n.slice(0, 11) + '.' : n; };
    rijen.forEach(function(rij, ri){
      rij.forEach(function(sp, i){
        var x = Math.round((i + 1) * 320 / (rij.length + 1)), y = ys[ri];
        g += gezichtSvg(sp.naam, x, y, 15, sp.k1 || '#204ECF', 'blij') +
          '<rect x="' + (x - 34) + '" y="' + (y + 19) + '" width="68" height="14" rx="4" fill="#0B1029" opacity=".82"/>' +
          '<text x="' + x + '" y="' + (y + 29.5) + '" text-anchor="middle" fill="#FBF6F1" font-size="8.5" font-weight="600">' + esc(kort(sp.naam)) + '</text>';
      });
    });
    var lijnen = '<rect x="10" y="10" width="300" height="262" rx="3" fill="none" stroke="#FBF6F1" stroke-opacity=".45" stroke-width="1.5"/>' +
      '<path d="M10 10H310" stroke="#FBF6F1" stroke-opacity=".45"/><path d="M110 272V226H210V272" fill="none" stroke="#FBF6F1" stroke-opacity=".45" stroke-width="1.5"/>' +
      '<path d="M120 10A40 40 0 0 0 200 10" fill="none" stroke="#FBF6F1" stroke-opacity=".45" stroke-width="1.5"/>';
    var banen = ''; for (var i = 0; i < 7; i++) banen += '<rect x="10" y="' + (10 + i * 37.5) + '" width="300" height="37.5" fill="' + (i % 2 ? '#1E4BC9' : '#2353D6') + '"/>';
    return '<figure class="kr-foto"><svg viewBox="0 0 320 282" role="img" aria-label="Het elftal van de week: ' + esc(e.map(function(x){ return x.naam; }).join(', ')) + '">' +
      '<rect width="320" height="282" rx="8" fill="#14224C"/>' + banen + lijnen + g + '</svg><figcaption>' + esc(e.map(function(x){ return x.naam + ' (' + x.club + ')'; }).join(', ')) + ' <i>Opstelling: Clubbaas Courant</i></figcaption></figure>';
  }
  /* jouw club bovenaan de krant: plek, punten, vorm, de laatste uitslag en de volgende tegenstander */
  function jouwKrant(l){
    var ik = (l.clubs || []).filter(function(x){ return x.jij; })[0]; if (!ik) return '';
    var plek = (l.clubs || []).indexOf(ik) + 1, gesp = (l.programma || []).filter(function(r){ return !r.t && !r.niet && r.uitslag; });
    var vorm = gesp.slice(-5).map(function(r){ var u = r.uitslag; return u.voor > u.tegen ? 'w' : u.voor === u.tegen ? 'g' : 'v'; });
    var laatst = gesp[gesp.length - 1], tg = l.tegen;
    var laatstTekst = laatst ? (laatst.uitslag.voor > laatst.uitslag.tegen ? 'gewonnen' : laatst.uitslag.voor === laatst.uitslag.tegen ? 'gelijk' : 'verloren') + ' ' + laatst.uitslag.voor + '-' + laatst.uitslag.tegen + (laatst.thuis ? ' thuis tegen ' : ' uit bij ') + esc(laatst.naam) : 'nog geen wedstrijd gespeeld';
    return '<section class="kr-jouw" aria-label="Jouw club"><span class="kr-jouw-kop">Jouw club</span>' +
      '<span><b>' + plek + 'e</b><small>plek</small></span><span><b>' + (ik.p || 0) + '</b><small>punten</small></span>' +
      '<span class="kr-jouw-vorm"><span class="kr-vs-vorm">' + (vorm.length ? vorm.map(function(u){ return '<i class="kr-vorm ' + u + '">' + ({ w: 'W', g: 'G', v: 'V' })[u] + '</i>'; }).join('') : '<small>-</small>') + '</span><small>vorm</small></span>' +
      '<span class="kr-jouw-tekst"><small>laatste wedstrijd</small>' + laatstTekst + '</span>' +
      (tg && !tg.vrij && l.volgende ? '<span class="kr-jouw-tekst"><small>volgende</small>' + (tg.thuis ? 'thuis tegen ' : 'uit bij ') + esc(tg.naam) + ', ' + dagKort(l.volgende) + '</span>' : '') + '</section>';
  }
  /* reacties uit de persconferentie bij het verslag van die wedstrijd */
  function citatenHtml(a){
    var p = liga && liga.pers;
    if (a.soort !== 'verslag' || !p || a.ronde !== p.ronde || !a.clubs) return '';
    var namen = a.clubs.map(function(c){ return c.naam; }), q = (p.lijst || []).filter(function(x){ return namen.indexOf(x.naam) >= 0; });
    return q.map(function(x){ return '<blockquote class="kr-citaat"><p>&ldquo;' + esc(x.zin) + '&rdquo;</p><cite>De clubbaas van ' + esc(x.naam) + ' na afloop</cite></blockquote>'; }).join('');
  }
  function persRuimte(l, kijk){
    var p = l.pers && l.pers.ronde === l.ronde ? l.pers.lijst || [] : [], w = club && club.persWed, mijn = club && club.pers && w && club.pers.ronde === w.ronde;
    var kan = !kijk && w && w.ronde === l.ronde && !mijn;
    if (!p.length && !kan) return '';
    return '<section><h3>Persruimte</h3>' + (p.length ? '<ul class="kr-pers">' + p.slice(-6).reverse().map(function(x){ return '<li><b>' + esc(x.naam) + '</b>&ldquo;' + esc(x.zin) + '&rdquo;</li>'; }).join('') + '</ul>' : '<p class="cb-klein">Nog niemand gaf een reactie op deze ronde.</p>') +
      (kan ? '<button type="button" class="cb-link" data-naar="huis">Geef je reactie in het clubhuis</button>' : '') + '</section>';
  }
  /* de man van de wedstrijd onder een verslag */
  function mvdwHtml(a){
    var m = a.mvdw; if (!m) return '';
    return '<p class="kr-mvdw">' + gezichtMini(m.naam, krantKleur(a, m.k || 0)[0]) + '<span><b>Man van de wedstrijd</b>' + esc(m.naam) + ' <small>' + esc(m.club) + (m.g ? ', ' + m.g + (m.g === 1 ? ' goal' : ' goals') : '') + (m.a ? ', ' + m.a + (m.a === 1 ? ' assist' : ' assists') : '') + '</small></span><em>' + String(m.cijfer).replace('.', ',') + '</em></p>';
  }
  function gezichtMini(naam, ring){ return '<svg class="kr-gezicht" viewBox="-28 -28 56 56" aria-hidden="true">' + gezichtSvg(naam, 0, 0, 24, ring, 'blij') + '</svg>'; }
  /* de leesvraag: het antwoord staat in het artikel; goed levert munten op */
  function leesHtml(a){
    if (!a.lv || !a.id || (liga && liga.kijk) || ligaNu().kijk) return '';
    var al = (club.gelezen || []).filter(function(x){ return x.id === a.id; })[0];
    return '<div class="kr-lees" data-art="' + esc(a.id) + '"><p><b>Leesvraag</b> ' + esc(a.lv.v) + '</p>' +
      (al ? '<p class="kr-lees-al">' + (al.goed ? 'Je had deze vraag goed.' : 'Je had deze vraag fout.') + '</p>' :
        '<div class="kr-lees-o">' + a.lv.o.map(function(o, i){ return '<button type="button" data-lees="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div><small>Goed: +' + R.leesGoed + ' extra munten, bovenop je dagmaximum. Je kunt een keer antwoorden.</small>') + '</div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-lees]'); if (!b) return;
    var vak = b.closest('.kr-lees'), id = vak.getAttribute('data-art'), k = +b.getAttribute('data-lees');
    vak.querySelectorAll('[data-lees]').forEach(function(x){ x.disabled = true; });
    api('/leesvraag', { art: id, keuze: k }).then(function(j){
      if (j.fout){ melding(j.fout); return; }
      if (j.club){ club = j.club; tekenBalk(); }
      vak.querySelectorAll('[data-lees]').forEach(function(x){ if (x.textContent === j.juist) x.classList.add('goed'); else if (+x.getAttribute('data-lees') === k) x.classList.add('fout'); });
      var kl = vak.querySelector('small'); if (kl) kl.textContent = j.goed ? 'Goed! +' + (j.munten || R.leesGoed) + ' extra munten.' : 'Helaas, het goede antwoord is blauw gemaakt.';
    });
  });
  /* de columnist: oud-trainer Toon Kraak */
  function columnBeeld(a){
    return '<div class="kr-column">' + '<svg viewBox="-30 -30 60 60" aria-hidden="true">' + gezichtSvg(a.schrijver || 'Toon Kraak', 0, 0, 26, '#EA9836', '') + '</svg><div><b>' + esc(a.schrijver || 'Toon Kraak') + '</b><span>oud-trainer, schrijft elke week over de ' + esc(C.divNaam(ligaNu().div || 1)) + '</span></div></div>';
  }
  /* de lezersvraag: balkjes met de stemmen, of knoppen om te stemmen */
  function pollBeeld(a){
    var tel = a.tel, n = tel ? tel.reduce(function(x, y){ return x + y; }, 0) : 0, hoog = tel ? Math.max.apply(null, tel) : 0;
    return '<div class="kr-poll"><ul>' + a.opties.map(function(o, i){
      if (!tel) return '<li><button type="button" data-stem="' + i + '">' + esc(o) + '</button></li>';
      var pct = n ? Math.round(100 * tel[i] / n) : 0;
      return '<li class="' + (tel[i] === hoog && n ? 'top' : '') + (a.mijn === i ? ' mijn' : '') + '"><span>' + esc(o) + '</span><i style="width:' + pct + '%"></i><b>' + pct + '%</b></li>';
    }).join('') + '</ul>' + (a.soort === 'pollLive' ? '<small>' + (tel ? 'Jij stemde. ' + (n === 1 ? 'Een club stemde.' : n + ' clubs stemden.') + ' De uitslag staat na de volgende ronde in de krant.' : 'Stem mee: na de volgende ronde lees je hier de uitslag.') + '</small>' : '') + '</div>';
  }
  function livePoll(l){
    var p = l && l.poll; if (!p || l.kijk) return null;
    return { soort: 'pollLive', kop: 'Lezersvraag: ' + p.vraag, intro: p.deed ? (p.deed === 1 ? 'Een club heeft al gestemd.' : p.deed + ' clubs hebben al gestemd.') : 'Nog niemand heeft gestemd. Wees de eerste.', tekst: [], vraag: p.vraag, opties: p.opties, tel: p.tel, mijn: p.mijn, t: nu() };
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-stem]'); if (!b) return;
    b.closest('.kr-poll').querySelectorAll('[data-stem]').forEach(function(x){ x.disabled = true; });
    api('/stem', { keuze: +b.getAttribute('data-stem') }).then(function(j){
      if (j.fout){ melding(j.fout); return; }
      if (liga && j.poll) liga.poll = j.poll;
      if (scherm === 'krant') tekenKrant();
    });
  });
  function artikelHtml(a, groot){
    var beeld = '';
    if (a.clubs && a.score) beeld = '<div class="kr-uitslag">' + C.logoSvg(a.clubs[0].logo, a.clubs[0].k1, a.clubs[0].k2, groot ? 44 : 30, '', a.clubs[0].vorm, a.clubs[0].letters) + '<b>' + a.score[0] + ' - ' + a.score[1] + '</b>' + (a.pens ? '<small class="kr-ns">' + a.pens[0] + '-' + a.pens[1] + ' ns</small>' : '') + C.logoSvg(a.clubs[1].logo, a.clubs[1].k1, a.clubs[1].k2, groot ? 44 : 30, '', a.clubs[1].vorm, a.clubs[1].letters) + '</div>';
    var soort = a.soort === 'voorbeschouwing' ? (a.derby ? 'Vooruitblik op de derby' : 'Vooruitblik') : a.soort === 'verslag' && a.beker ? a.beker + (a.rondeNaam ? ', ' + a.rondeNaam : '') : a.derby ? 'Derby' : a.soort === 'verslag' ? 'Wedstrijdverslag' : a.soort === 'overzicht' ? 'Speelronde ' + a.ronde : a.soort === 'beker' ? (a.beker === 'Play-offs' ? 'Play-offs' : 'Beker') : a.soort === 'svw' ? 'Speler van de week' : a.soort === 'elftal' ? 'Elftal van de week' : a.soort === 'transfer' ? 'Transfermarkt' : a.soort === 'voorspel' ? 'Voorspelspel' : a.soort === 'column' ? 'Column' : a.soort === 'fotoweek' ? 'Foto van de week' : a.soort === 'poll' || a.soort === 'pollLive' ? 'Lezersvraag' : 'Nieuws';
    var foto = a.soort === 'column' ? columnBeeld(a) : a.soort === 'fotoweek' ? doelFilm(a, true) : a.soort === 'poll' || a.soort === 'pollLive' ? pollBeeld(a) : a.soort === 'overzicht' ? scoreBord(a) : a.soort === 'voorspel' ? voorspelBeeld(a) : a.soort === 'beker' ? (a.komt ? indelingBeeld(a) : a.poules ? pouleBeeld(a) : bekerBeeld(a)) : a.soort === 'elftal' ? elftalBeeld(a) : a.soort === 'voorbeschouwing' ? vooruitBeeld(a) : persFoto(a), film = groot ? doelFilm(a) : '';
    /* in het hoofdartikel het filmpje en de foto naast elkaar; in een kolom alleen de foto (of het filmpje als er geen foto is) */
    if (a.soort === 'fotoweek') film = '';
    if (!groot && !foto && a.film) foto = doelFilm(a);
    var media = film && foto ? '<div class="kr-media">' + film + foto + '</div>' : film || foto;
    return '<article class="kr-art' + (groot ? ' kr-hoofd' : '') + '"><span class="kr-soort">' + soort + '</span><h3>' + esc(a.kop) + '</h3>' + beeld + media +
      '<p class="kr-intro">' + esc(a.intro) + '</p>' + (a.tekst || []).map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('') + citatenHtml(a) + mvdwHtml(a) + leesHtml(a) +
      (a.naarStand ? '<button type="button" class="kr-kijk" data-naar="stand">Zelf voorspellen</button>' : '') +
      (a.wed ? '<button type="button" class="kr-kijk" data-kijk="' + esc(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '">Kijk de wedstrijd terug</button>' : '') +
      '<small class="kr-tijd">' + dagKort(a.t) + '</small></article>';
  }
  function tekenKrant(){
    var l = ligaNu(), kijk = !!l.kijk, sp = spoiler('competitie') || spoiler('beker');
    if (sp){ $('cb-krant').innerHTML = '<div style="max-width:640px">' + muur(sp, 'De krant') + '</div>'; return; }
    var alle = l.krant || [], kort = l.nieuws || [], top = (l.topscorers || []).slice(0, 5);
    var cijfers = alle.filter(function(a){ return a.soort === 'cijfers'; })[0], art = alle.filter(function(a){ return a.soort !== 'cijfers'; });
    var lv = kijk ? null : liveVoorspel(l), lp = kijk ? null : livePoll(l);
    var hoofd = art[0], rest = art.slice(1);
    if (lp) rest.unshift(lp);
    if (lv) rest.unshift(lv);
    $('cb-krant').innerHTML = '<div class="kr-krant"><header class="kr-kop"><p class="kr-boven"><span>' + divKeuze('krant') + '</span><span>' + krantDatum(nu()) + '</span><span>seizoen ' + (l.seizoen || 1) + ', na ronde ' + (l.ronde || 0) + '</span></p>' +
      '<h2>De Clubbaas Courant</h2><p class="kr-motto">het laatste nieuws uit ' + 'de ' + C.divNaam(l.div || 1) + '</p>' + toeschouwer(l) + '</header>' +
      (kijk ? '' : jouwKrant(l)) + (hoofd ? '<div class="kr-blad"><div class="kr-links">' + artikelHtml(hoofd, true) + (rest.length ? '<div class="kr-kolommen">' + rest.map(function(a){ return artikelHtml(a, false); }).join('') + '</div>' : '') + '</div>' +
        '<aside class="kr-zij"><section><h3>Kort nieuws</h3><ul class="kr-kort">' + kort.slice(0, 10).map(function(n){ return '<li><b>' + (NIEUWSSOORT[n.s] || 'Nieuws') + '</b> ' + esc(n.tekst) + '</li>'; }).join('') + '</ul></section>' +
        (cijfers && cijfers.rijen && cijfers.rijen.length ? '<section><h3>' + esc(cijfers.kop) + '</h3><dl class="kr-cijfers">' + cijfers.rijen.map(function(c){ return '<div><dt>' + esc(c.l) + '</dt><dd><b>' + esc(c.w) + '</b>' + esc(c.c) + '</dd></div>'; }).join('') + '</dl></section>' : '') +
        persRuimte(l, kijk) +
        (top.length ? '<section><h3>Topscorers</h3><ol class="kr-top">' + top.map(function(x){ return '<li><span>' + esc(x.naam) + ' <small>' + esc(x.club) + '</small></span><b>' + x.g + '</b></li>'; }).join('') + '</ol></section>' : '') + '</aside></div>' :
        '<p class="kr-leeg">De eerste krant verschijnt na de eerste speelronde. Dan lees je hier het verslag van de topper, een overzicht van de ronde en het bekernieuws.</p>') +
      '</div>';
  }
  /* het nieuws uit de divisie, als een sportkrant */
  var NIEUWSSOORT = { derby: 'Derby', svw: 'Speler van de week', uitslag: 'Uitslag', stunt: 'Stunt', hattrick: 'Hattrick', rood: 'Rood', transfer: 'Transfer', legende: 'Legende', koploper: 'Koploper', beker: 'Beker', playoff: 'Play-offs' };
  function nieuwsLijst(lijst, max){
    return '<ul class="cb-krant">' + lijst.slice(0, max).map(function(n){ var d = new Date(n.t); return '<li class="' + esc(n.s) + '"><span class="cb-krantsoort">' + (NIEUWSSOORT[n.s] || 'Nieuws') + '</span><p>' + esc(n.tekst) + '</p><small>' + DAGKORT[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()].slice(0, 3) + '</small></li>'; }).join('') + '</ul>';
  }
  function nieuwsKaart(l){
    var n = l.nieuws || [];
    return '<div class="cb-kaart"><div class="cb-rij"><h2>Divisienieuws</h2><button type="button" class="cb-link" data-naar="krant">lees de krant</button></div>' + (n.length ? nieuwsLijst(n, 12) : '<p class="cb-klein" style="margin:0">Nog geen nieuws. Na de volgende speelronde staat hier wat er gebeurde in je divisie.</p>') + '</div>';
  }
  /* de seizoensgrafiek: de plek na elke speelronde. Je eigen club in koraal, de koploper in goud, de rest grijs */
  function verloopKaart(l){
    var v = l.verloop; if (!v || !v.rondes || v.rondes.length < 2) return '';
    var st = l.clubs || [], n = st.length, R2 = v.rondes.length, mijn = (st.filter(function(x){ return x.jij; })[0] || {}).naam, kop = st[0] && st[0].naam;
    var B = 320, H = 150, L = 22, T = 8, W = B - L - 10, HH = H - T - 20;
    var x = function(i){ return (L + (R2 === 1 ? 0 : i / (R2 - 1) * W)).toFixed(1); }, y = function(p){ return (T + (n <= 1 ? 0 : (p - 1) / (n - 1) * HH)).toFixed(1); };
    var raster = '';
    [1, Math.ceil(n / 2), n].forEach(function(p){ raster += '<text x="' + (L - 5) + '" y="' + (+y(p) + 3) + '" text-anchor="end">' + p + '</text>'; });
    v.rondes.forEach(function(r, i){ if (i === 0 || i === R2 - 1 || (R2 > 8 && i % Math.ceil(R2 / 6) === 0)) raster += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + r + '</text>'; });
    var namen = Object.keys(v.namen).filter(function(nm){ return st.some(function(c){ return c.naam === nm; }); });
    namen.sort(function(a, b){ return (a === mijn) - (b === mijn) || (a === kop) - (b === kop); });
    var paden = namen.map(function(nm){
      var p = v.namen[nm], d = '', klasse = nm === mijn ? 'mijn' : nm === kop ? 'kop' : '';
      p.forEach(function(pl, i){ if (pl) d += (d ? 'L' : 'M') + x(i) + ' ' + y(pl); });
      var eind = p[p.length - 1];
      return '<g class="' + klasse + '"><title>' + esc(nm) + ': nu ' + (eind || '?') + 'e</title><path d="' + d + '"/>' + (klasse && eind ? '<circle cx="' + x(p.length - 1) + '" cy="' + y(eind) + '" r="3"/>' : '') + '</g>';
    }).join('');
    var mp = mijn && v.namen[mijn], beste = mp ? Math.min.apply(null, mp.filter(Boolean)) : 0, slechtste = mp ? Math.max.apply(null, mp.filter(Boolean)) : 0;
    return '<div class="cb-kaart cb-verloop"><div class="cb-rij"><h2>Zo liep het seizoen</h2><span class="cb-klein">plek na elke ronde</span></div>' +
      '<svg viewBox="0 0 ' + B + ' ' + H + '" role="img" aria-label="Seizoensgrafiek' + (mp ? ': ' + esc(mijn) + ' stond het hoogst ' + beste + 'e en het laagst ' + slechtste + 'e' : '') + '"><g class="as">' + raster + '</g><g class="lijnen">' + paden + '</g></svg>' +
      '<p class="cb-legenda cb-verloopleg">' + (mp ? '<span><i class="mijn"></i>' + esc(mijn) + ' (hoogst ' + beste + 'e, laagst ' + slechtste + 'e)</span>' : '') + (kop && kop !== mijn ? '<span><i class="kop"></i>' + esc(kop) + ', de koploper</span>' : '') + '</p></div>';
  }
  /* de laatste rondes: wat kan er nog? Alleen op punten: gelijk eindigen telt als "kan nog" */
  function spanningKaart(l){
    var tot = l.rondes || rondes(), rest = tot - (l.ronde || 0);
    if (rest < 1 || rest > 3 || !l.clubs || l.playoff) return '';
    var echt = l.clubs.filter(function(x){ return !x.bot; }), ne = echt.length, div = l.div || 1;
    if (ne < 2) return '';
    /* wedstrijden die een club nog speelt: in een divisie met een oneven aantal is soms een club vrij; dan rekenen we ruim */
    var max = function(c){ return c.p + 3 * rest; };
    var info = echt.map(function(c){
      var boven = echt.filter(function(o){ return o !== c && o.p > max(c); }).length;   /* zeker boven je */
      var onder = echt.filter(function(o){ return o !== c && max(o) < c.p; }).length;   /* zeker onder je */
      return { c: c, best: boven + 1, slechtst: ne - onder };
    });
    var zin = [], mijn = info.filter(function(x){ return x.c.jij; })[0];
    var kampKan = info.filter(function(x){ return x.best === 1; });
    if (kampKan.length === 1 && kampKan[0].slechtst === 1) zin.push('<b>' + esc(kampKan[0].c.naam) + '</b> is zeker kampioen van de ' + esc(C.divNaam(div)) + '!');
    else zin.push('Kampioen kan nog worden: ' + kampKan.map(function(x){ return '<b>' + esc(x.c.naam) + '</b>'; }).join(', ') + '.');
    if (div > 1){
      var zekerOp = info.filter(function(x){ return x.slechtst <= R.promotie; });
      if (zekerOp.length) zin.push('Zeker van promotie: ' + zekerOp.map(function(x){ return esc(x.c.naam); }).join(', ') + '.');
    }
    if (div < (l.divisies || 1)){
      var zekerNeer = info.filter(function(x){ return x.best > ne - R.promotie; });
      var gevaar = info.filter(function(x){ return x.best <= ne - R.promotie && x.slechtst > ne - R.promotie; });
      if (zekerNeer.length) zin.push('Zeker gedegradeerd: ' + zekerNeer.map(function(x){ return esc(x.c.naam); }).join(', ') + '.');
      if (gevaar.length) zin.push('Kan nog degraderen: ' + gevaar.map(function(x){ return esc(x.c.naam); }).join(', ') + '.');
    }
    var eigen = '';
    if (mijn){
      var b = mijn.best, s = mijn.slechtst;
      eigen = '<p class="cb-spanning-jij">Jouw club eindigt ' + (b === s ? 'zeker als <b>' + b + 'e</b>' : 'ergens tussen <b>' + b + 'e</b> en <b>' + s + 'e</b>') + ' van de echte clubs.' +
        (div > 1 && b <= R.promotie && s > R.promotie ? ' Promotie zit er nog in!' : '') + (div > 1 && s <= R.promotie ? ' Je promoveert sowieso.' : '') +
        (div < (l.divisies || 1) && s > ne - R.promotie && b <= ne - R.promotie ? ' Pas op: degradatie is nog mogelijk.' : '') + '</p>';
    }
    return '<div class="cb-kaart cb-spanning"><div class="cb-rij"><h3>' + (rest === 1 ? 'De laatste ronde!' : 'Nog ' + rest + ' rondes') + '</h3><span class="cb-klein">wat kan er nog?</span></div>' + eigen +
      '<ul>' + zin.map(function(z){ return '<li>' + z + '</li>'; }).join('') + '</ul><p class="cb-klein" style="margin:0">Alleen op punten gerekend: eindig je gelijk, dan beslist het doelsaldo.</p></div>';
  }
  function topscorersKaart(l){
    var t = l.topscorers || [];
    if (!t.length) return '';
    return '<div class="cb-kaart"><h3>Topscorers</h3><table class="cb-tabel cb-topscorers"><thead><tr><th>#</th><th>Speler</th><th class="r" title="doelpunten">Goals</th><th class="r" title="assists">Assists</th></tr></thead><tbody>' +
      t.map(function(x, i){ var mijn = x.club === club.naam; return '<tr' + (mijn ? ' class="mijn"' : '') + '><td>' + (i + 1) + '</td><td><b>' + esc(x.naam) + '</b><small class="cb-klein" style="display:block">' + esc(x.club) + '</small></td><td class="r"><b>' + x.g + '</b></td><td class="r">' + x.a + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  /* het programma van het seizoen: wat gespeeld is met de uitslag (klik om terug te kijken), wat komt met dag en tijd */
  /* ---------- de bekerwedstrijden in het programma: Klassenbeker, Kerstbeker en Supercup ---------- */
  /* de komende kerstvakantie (of null) met de speeldagen en de dag van de loting */
  function kerstStraks(){
    var t = nu(), d = C.dagVan(t), v = (C.VAKANTIES || []).filter(function(x){ return x[2] === 'kerst' && d < x[1]; })[0];
    if (!v) return null;
    var dagen = C.kerstDagen(v), begin = Date.parse(v[0] + 'T12:00:00Z');
    if (begin - t > 60 * 864e5) return null;
    return { v: v, dagen: dagen, loting: C.kerstLoting(v), eind: Date.parse(v[1] + 'T12:00:00Z') - 864e5 };
  }
  /* jouw bekerwedstrijden (Klassenbeker, Supercup, Kerstbeker) als rijen voor mijnProgramma */
  function bekerRijen(l){
    var rijen = [];
    function rij(r){ rijen.push(r); }
    /* Klassenbeker: jouw wedstrijden uit het schema */
    if (l.beker) l.beker.rondes.forEach(function(r){ r.wedstrijden.forEach(function(w){
      var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
      if (!ikA && !ikB) return;
      if (!w.b){ rij({ soort: 'Klassenbeker', kleur: '#EA9836', ronde: r.naam, vrij: true, t: w.door ? 0 : l.beker.volgende }); return; }
      rij({ soort: 'Klassenbeker', kleur: '#EA9836', ronde: r.naam, t: w.s || w.door ? 0 : l.beker.volgende, tegen: ikA ? w.b : w.a, thuis: ikA,
        s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door: w.door ? (w.door === (ikA ? 'a' : 'b')) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '', walk: w.walk });
    }); });
    function troostRij(w, soort, kleur, volgende){
      if (!w) return;
      var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
      if ((!ikA && !ikB) || !w.a || !w.b) return;
      rij({ soort: soort, kleur: kleur, ronde: 'troostfinale', troost: true, t: w.s || w.door ? 0 : volgende, tegen: ikA ? w.b : w.a, thuis: ikA,
        s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door: w.door ? (w.door === (ikA ? 'a' : 'b')) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '' });
    }
    if (l.beker) troostRij(l.beker.troost, 'Klassenbeker', '#EA9836', l.beker.volgende);
    /* Supercup */
    var su = l.supercup;
    if (su && (su.a.jij || su.b.jij)) rij({ soort: 'Supercup', kleur: '#83A5F2', ronde: 'Supercup', t: su.klaar ? 0 : su.t, tegen: su.a.jij ? su.b : su.a, thuis: su.a.jij,
      s: su.s ? (su.a.jij ? su.s : [su.s[1], su.s[0]]) : null, door: su.winnaar ? (su.winnaar === (su.a.jij ? 'a' : 'b')) : null, kijk: su.klaar && su.dag ? su.dag + '|0|0' : '' });
    /* Kerstbeker: na de loting jouw poulewedstrijden en de knock-outdagen, daarvoor alleen de data */
    var k = l.kerst, ks = kerstStraks();
    if (k){
      k.groepen.forEach(function(g){ if (!g.mijn) return; g.wedstrijden.forEach(function(w){
        var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
        if (!ikA && !ikB) return;
        rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: 'poule ' + g.naam + ', ronde ' + w.ronde, t: w.s ? 0 : w.t, tegen: ikA ? w.b : w.a, thuis: ikA, s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '' });
      }); });
      k.ko.forEach(function(r){ r.wedstrijden.forEach(function(w){
        var ikA = w.a && w.a.jij, ikB = w.b && w.b.jij;
        if (!ikA && !ikB) return;
        rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: r.naam, t: w.s || w.door ? 0 : k.volgende, tegen: ikA ? w.b : w.a, thuis: ikA, s: w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door: w.door ? (w.door === (ikA ? 'a' : 'b')) : null, kijk: w.s && w.dag ? w.dag + '|0|' + w.m : '' });
      }); });
      troostRij(k.troost, 'Kerstbeker', '#F26749', k.volgende);
      (k.nog || []).forEach(function(n){ if (n.t > nu()) rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: n.naam, t: n.t, open: 'als je doorgaat' }); });
    } else if (ks){
      ks.dagen.forEach(function(t, i){
        var ko = ks.dagen.length - i;
        rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: i < 3 ? 'poule, ronde ' + (i + 1) : ko <= 3 ? ['finale', 'halve finale', 'kwartfinale'][ko - 1] : 'rustdag', t: t, open: i < 3 ? 'loting ' + lotTekst(ks.loting) : 'als je doorgaat', rust: i >= 3 && ko > 3 });
      });
    }
    return rijen.filter(function(r){ return !r.rust; });
  }
  function bekerLi(r, isEerst){
    var verstop = !!spoiler('beker');
      var ronde = '<span class="cb-pr-beker" style="--bk:' + r.kleur + '">' + bekerIcoon(16, r.kleur) + '</span>';
      var naam = '<b>' + (r.vrij ? 'Vrij, je gaat door' : r.tegen ? esc(r.tegen.naam) : esc(r.open || 'nog niet bekend')) + '</b><small class="cb-klein">' + esc(r.soort) + ', ' + esc(r.ronde) + '</small>';
      var tegen = '<span class="tegen">' + (r.tegen && r.tegen.logo ? C.logoSvg(r.tegen.logo, r.tegen.k1, r.tegen.k2, 22, '', r.tegen.vorm, r.tegen.letters) : '<i class="cb-pr-stip"></i>') + '<span class="cb-pr-naam">' + naam + '</span></span>';
      var waar = r.tegen ? '<span class="cb-pr-waar' + (r.thuis ? ' thuis' : '') + '">' + (r.thuis ? 'thuis' : 'uit') + '</span>' : '';
      if (r.t) return '<li class="' + (isEerst ? 'volgende' : 'later') + '">' + ronde + '<span class="wanneer"><b>' + dagKort(r.t) + '</b>' + uurTekst(r.t) + '</span>' + tegen + '<span class="uit">' + waar + (isEerst ? '<span class="cb-pr-aftel" data-eind="' + r.t + '">' + duur(r.t - nu()) + '</span>' : '') + '</span></li>';
      var uk = r.s ? (r.s[0] > r.s[1] ? 'w' : r.s[0] < r.s[1] ? 'v' : r.door === true ? 'w' : r.door === false ? 'v' : 'g') : '';
      var score = r.walk ? '<span class="cb-pr-score leeg">door</span>' : !r.s ? '' : verstop ? '<button type="button" class="cb-pr-score leeg" data-kijk="' + esc(r.kijk) + '">kijk</button>' :
        '<button type="button" class="cb-pr-score ' + uk + '" data-kijk="' + esc(r.kijk) + '" aria-label="Terugkijken: ' + r.s[0] + '-' + r.s[1] + '">' + r.s[0] + '-' + r.s[1] + '</button>';
      return '<li class="gespeeld">' + ronde + '<span class="wanneer"><b>' + (r.vrij ? 'vrij' : verstop || !r.s ? 'gespeeld' : r.door === true ? (r.troost ? 'derde' : 'door') : r.door === false ? (r.troost ? 'vierde' : 'eruit') : ({ w: 'winst', g: 'gelijk', v: 'verlies' })[uk]) + '</b></span>' + tegen + '<span class="uit">' + waar + score + '</span></li>';
  }
  /* de dag van de loting, met de tijd erbij als die niet om 0.00 is */
  function lotTekst(t){ var d = new Date(t); return dagKort(t) + (d.getHours() || d.getMinutes() ? ' om ' + d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0') : ''); }
  /* aftelklok tot de loting van de Kerstbeker; op 0 komt de loting vanzelf binnen (het kenmerk van /hier) */
  function lotKlok(ks){
    if (!ks || ks.loting <= nu()) return '';
    var d = new Date(ks.loting);
    return '<div class="cb-dichtklok"><span>De loting begint over</span><b data-eind="' + ks.loting + '">' + duur(ks.loting - nu()) + '</b><small>Loting ' + lotTekst(ks.loting) + (d.getHours() || d.getMinutes() ? ' uur' : '') + '. Wie dan een club heeft, doet mee.</small></div>';
  }
  /* de Kerstbeker aankondigen voordat de loting er is */
  function kerstAankondiging(){
    var ks = kerstStraks();
    if (!ks || (liga && liga.kerst)) return '';
    var d = ks.dagen, ko = d.slice(-3);
    return '<div class="cb-kaart cb-kerst"><div class="cb-rij"><h2>' + bekerIcoon(22, '#F26749') + ' Kerstbeker</h2><span class="cb-klein">loting ' + lotTekst(ks.loting) + '</span></div>' +
      '<p class="cb-bk-status">In de kerstvakantie (' + dagKort(Date.parse(ks.v[0] + 'T12:00:00Z')) + ' tot en met ' + dagKort(ks.eind) + ') ligt de competitie stil. Dan speelt iedereen de Kerstbeker.</p>' + lotKlok(ks) +
      '<ul class="cb-kp-plan"><li><b>Loting</b><span>' + lotTekst(ks.loting) + ': alle clubs naar sterkte verdeeld over poules van vier</span></li>' +
      '<li><b>Poules</b><span>' + d.slice(0, 3).map(dagKort).join(', ') + ', om 12.00</span></li>' +
      '<li><b>Knock-out</b><span>kwartfinale ' + dagKort(ko[0]) + ', halve finale ' + dagKort(ko[1]) + ', finale ' + dagKort(ko[2]) + '</span></li></ul>' +
      '<p class="cb-klein">Elke club speelt drie poulewedstrijden; de beste acht gaan door. De winnaar krijgt ' + R.kerstWinst + ' munten en de Kerstbeker in de prijzenkast.</p></div>';
  }
  /* wat de klas koos: een balk in drie delen (thuis, gelijk, uit), met de uitslag gemarkeerd als die er is */
  function klasBalk(n, t, u, uit, mijn){
    var tot = (n[0] || 0) + (n[1] || 0) + (n[2] || 0); if (!tot) return '';
    var lab = [t, 'gelijk', u], k3 = ['1', 'X', '2'];
    return '<div class="kr-klas" role="img" aria-label="' + esc(k3.map(function(k, i){ return lab[i] + ' ' + Math.round(100 * n[i] / tot) + ' procent'; }).join(', ')) + '">' + k3.map(function(k, i){
      if (!n[i]) return '';
      var p = Math.round(100 * n[i] / tot);
      return '<span class="kr-klas-deel d' + i + (uit === k ? ' raak' : '') + (mijn === k ? ' mijn' : '') + '" style="flex-grow:' + n[i] + '"><b>' + k + '</b>' + (p >= 12 ? '<small>' + p + '%</small>' : '') + '</span>';
    }).join('') + '</div>';
  }
  /* de keuzes van de andere clubs: zonder je eigen keuze */
  function anderen(n, mijn){ var x = n.slice(), i = ['1', 'X', '2'].indexOf(mijn); if (i >= 0 && x[i] > 0) x[i]--; return x; }
  /* het voorspelspel in de krant: per wedstrijd de uitslag en wat de clubs kozen */
  function voorspelBeeld(a){
    if (!a.vsp || !a.vsp.length) return '';
    var live = !!a.live;
    return '<div class="kr-vsp"><div class="kr-vsp-kop"><span>' + (live ? 'Zo voorspellen de andere clubs' : 'Zo voorspelden de clubs') + '</span><small>' + a.deed + (live ? (a.deed === 1 ? ' club' : ' clubs') : ' deden mee') + '</small></div><ul>' + a.vsp.map(function(x){
      var s = x.s || [];
      return '<li><div class="kr-vsp-wed">' + [[x.tk, x.t, s[0], s[0] > s[1]], [x.uk, x.u, s[1], s[1] > s[0]]].map(function(c){ return '<div class="kr-vsp-club' + (c[3] ? ' won' : '') + '">' + C.logoSvg(c[0].logo, c[0].k1, c[0].k2, 16, '', c[0].vorm, c[0].letters) + '<span>' + esc(c[1]) + '</span>' + (c[2] != null ? '<b>' + c[2] + '</b>' : '') + '</div>'; }).join('') + '</div>' +
        (x.tot ? klasBalk(x.n, x.t, x.u, x.uit) : '<div class="kr-vsp-leeg">nog geen voorspellingen</div>') +
        (live ? '' : '<small class="kr-vsp-goed">' + (x.goed === x.tot ? 'iedereen goed' : x.goed ? x.goed + ' van de ' + x.tot + ' goed' : 'niemand goed') + '</small>') + '</li>';
    }).join('') + '</ul><div class="kr-vsp-uitleg"><p><span><i class="d0"></i>thuis</span><span><i class="d1"></i>gelijk</span><span><i class="d2"></i>uit</span></p>' + (live ? '' : '<p><span><i class="raak"></i>goud omrand: de uitslag</span></p>') + '</div></div>';
  }
  /* een artikel in de krant met de voorspellingen van de andere clubs voor de komende ronde, live uit de stand */
  function liveVoorspel(l){
    var v = l && l.voorspel; if (!v || !v.wedstrijden || !v.wedstrijden.length || l.kijk) return null;
    var rij = v.wedstrijden.map(function(w){ var n = w.n ? anderen(w.n, w.k) : [0, 0, 0]; return { t: w.t, u: w.u, tk: w.tk, uk: w.uk, n: n, tot: n[0] + n[1] + n[2] }; });
    var deed = Math.max.apply(null, rij.map(function(x){ return x.tot; }));
    if (!deed) return null;
    var wat = function(x, i){ return i === 0 ? 'een zege van ' + x.t : i === 2 ? 'een zege van ' + x.u : 'een gelijkspel'; };
    var met = rij.filter(function(x){ return x.tot >= 2; }), tekst = [];
    var zeker = met.slice().sort(function(a, b){ return Math.max.apply(null, b.n) / b.tot - Math.max.apply(null, a.n) / a.tot; })[0];
    var open = met.slice().sort(function(a, b){ return Math.max.apply(null, a.n) / a.tot - Math.max.apply(null, b.n) / b.tot; })[0];
    if (zeker){ var zi = zeker.n.indexOf(Math.max.apply(null, zeker.n)), zp = Math.round(100 * zeker.n[zi] / zeker.tot); tekst.push((zp === 100 ? 'Alle andere clubs rekenen' : zp + ' procent van de andere clubs rekent') + ' bij ' + zeker.t + ' tegen ' + zeker.u + ' op ' + wat(zeker, zi) + '.'); }
    if (open && open !== zeker && Math.max.apply(null, open.n) / open.tot <= 0.5) tekst.push('Over ' + open.t + ' tegen ' + open.u + ' zijn de andere clubs het oneens. Daar kan alles gebeuren.');
    var mijn = v.wedstrijden.filter(function(w){ return w.k; }).length;
    tekst.push(mijn === v.wedstrijden.length ? 'Jij hebt alles al ingevuld. Na de ronde lees je hier wie het goed had.' : 'Doe mee: bij de stand voorspel je de uitslagen tot de aftrap, ' + tijdTekst(v.t) + '.');
    return { soort: 'voorspel', live: true, kop: 'Wie wint ronde ' + v.ronde + '? Zo voorspellen de andere clubs', intro: (deed === 1 ? 'Een andere club heeft' : deed + ' andere clubs hebben') + ' al een voorspelling ingevuld voor ronde ' + v.ronde + '.', tekst: tekst, vsp: rij, deed: deed, t: nu(), naarStand: mijn < v.wedstrijden.length };
  }
  /* ---------- voorspellingen: 1, X of 2 voor elke wedstrijd van de volgende ronde ---------- */
  function voorspelKaart(l){
    var v = l.voorspel;
    if (!v || !v.wedstrijden.length) return '';
    var klaar = v.wedstrijden.filter(function(w){ return w.k; }).length;
    return '<div class="cb-kaart cb-voorspel"><div class="cb-rij"><h2>Voorspel ronde ' + v.ronde + '</h2><span class="cb-klein">' + klaar + ' van ' + v.wedstrijden.length + ' ingevuld</span></div>' +
      '<p class="cb-klein" style="margin:0">Kies per wedstrijd: 1 is winst voor de thuisploeg, X gelijk, 2 winst voor de uitploeg. Elke goede voorspelling levert ' + R.voorspelGoed + ' munten op, alles goed nog ' + R.voorspelAlles + ' extra. Kan tot de aftrap, ' + tijdTekst(v.t) + '.</p>' +
      '<ul class="cb-vsp">' + v.wedstrijden.map(function(w){
        return '<li><span class="cb-vsp-ploeg">' + C.logoSvg(w.tk.logo, w.tk.k1, w.tk.k2, 18, '', w.tk.vorm, w.tk.letters) + '<b>' + esc(w.t) + '</b></span><div class="cb-seg cb-drie" role="group" aria-label="' + esc(w.t) + ' tegen ' + esc(w.u) + '">' +
          ['1', 'X', '2'].map(function(k){ return '<button type="button" data-vsp="' + w.i + '" data-k="' + k + '" aria-pressed="' + (w.k === k) + '">' + k + '</button>'; }).join('') +
          '</div><span class="cb-vsp-ploeg rechts"><b>' + esc(w.u) + '</b>' + C.logoSvg(w.uk.logo, w.uk.k1, w.uk.k2, 18, '', w.uk.vorm, w.uk.letters) + '</span>' +
          (w.k && w.n && w.n[0] + w.n[1] + w.n[2] > 1 ? '<div class="cb-vsp-klas">' + klasBalk(anderen(w.n, w.k), w.t, w.u, '') + '</div>' : '') + '</li>';
      }).join('') + '</ul>' + (v.wedstrijden.some(function(w){ return w.k && w.n && w.n[0] + w.n[1] + w.n[2] > 1; }) ? '<div class="kr-vsp-uitleg cb-vsp-leg"><p>De balk onder je keuze laat zien hoe de andere clubs voorspellen.</p><p><span><i class="d0"></i>thuis</span><span><i class="d1"></i>gelijk</span><span><i class="d2"></i>uit</span></p></div>' : '') + '</div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-vsp]'); if (!b || !liga || !liga.voorspel) return;
    var i = +b.getAttribute('data-vsp'), k = b.getAttribute('data-k'), w = liga.voorspel.wedstrijden.filter(function(x){ return x.i === i; })[0];
    if (!w) return;
    var oud = w.k, ki = ['1', 'X', '2'];
    if (w.n){ if (oud) w.n[ki.indexOf(oud)]--; w.n[ki.indexOf(k)]++; }
    w.k = k; tekenStand();
    api('/voorspel', { i: i, k: k }).then(function(j){ if (!j.ok){ if (w.n){ w.n[ki.indexOf(k)]--; if (oud) w.n[ki.indexOf(oud)]++; } w.k = oud; melding(j.fout || 'Dat lukte niet.'); tekenStand(); } });
  });
  var programmaAlles = false;
  document.addEventListener('click', function(e){ if (e.target.closest('#cbProgAlles')){ programmaAlles = !programmaAlles; tekenStand(); } });
  function compLi(r, isEerst){
      if (r.vrij && r.t) return '<li class="' + (isEerst ? 'volgende' : 'later') + ' vrij"><span class="ronde">' + r.ronde + '</span><span class="wanneer"><b>' + dagKort(r.t) + '</b>' + uurTekst(r.t) + '</span><span class="tegen"><b>Vrij</b><small class="cb-klein">vriendschappelijk</small></span><span class="uit"><span class="cb-pr-waar">vrij</span></span></li>';
      var tegen = '<span class="tegen">' + (r.logo ? C.logoSvg(r.logo, r.k1, r.k2, 22, '', r.vorm, r.letters) : '<i class="cb-pr-stip"></i>') + '<span class="cb-pr-naam"><b>' + esc(r.naam) + '</b><small class="cb-klein">' + (r.vrij ? 'vriendschappelijk' : 'Competitie, ronde ' + r.ronde) + '</small></span></span>',
        waar = '<span class="cb-pr-waar' + (r.vrij ? '' : r.thuis ? ' thuis' : '') + '">' + (r.vrij ? 'vrij' : r.thuis ? 'thuis' : 'uit') + '</span>';
      if (r.t){
        var eerst = isEerst;
        return '<li class="' + (eerst ? 'volgende' : 'later') + '"><span class="ronde">' + r.ronde + '</span><span class="wanneer"><b>' + dagKort(r.t) + '</b>' + uurTekst(r.t) + '</span>' + tegen + '<span class="uit">' + waar + (eerst ? '<span class="cb-pr-aftel" data-eind="' + r.t + '">' + duur(r.t - nu()) + '</span>' : '') + '</span></li>';
      }
      var u = r.uitslag, uk = u ? (u.voor > u.tegen ? 'w' : u.voor === u.tegen ? 'g' : 'v') : '';
      return '<li class="gespeeld"><span class="ronde">' + r.ronde + '</span><span class="wanneer">' + (u ? '<b>' + ({ w: 'winst', g: 'gelijk', v: 'verlies' })[uk] + '</b>' : '<b>gespeeld</b>') + '</span>' + tegen + '<span class="uit">' + waar +
        (u ? '<button type="button" class="cb-pr-score ' + uk + '" data-kijk="' + esc(u.dag) + '|' + u.div + '|' + u.m + '" aria-label="Terugkijken: ' + ({ w: 'gewonnen', g: 'gelijk', v: 'verloren' })[uk] + ', ' + u.voor + '-' + u.tegen + '">' + u.voor + '-' + u.tegen + '</button>' : '<span class="cb-pr-score leeg" title="Toen deed je club nog niet mee">-</span>') + '</span></li>';
  }
  /* Mijn programma: competitie, Klassenbeker, Supercup en Kerstbeker in een lijst, op datum. Eerst de laatste
     gespeelde wedstrijden (alles met de knop), daarna wat er komt; de eerstvolgende met een aftelklok */
  function mijnProgramma(l){
    var comp = l.programma || [], niet = comp.filter(function(r){ return r.niet; }), beker = bekerRijen(l);
    var gesp = comp.filter(function(r){ return !r.niet && !r.t; }).map(function(r){ return { comp: true, r: r, dag: r.uitslag ? String(r.uitslag.dag) : '' }; });
    /* bekerwedstrijden op hun dag tussen de competitie schuiven (zonder dag: vooraan) */
    beker.filter(function(r){ return !r.t; }).forEach(function(r){
      var x = { r: r, dag: r.kijk ? r.kijk.split('|')[0] : '' }, i = x.dag ? gesp.findIndex(function(y){ return y.dag && y.dag > x.dag; }) : 0;
      if (i < 0) gesp.push(x); else gesp.splice(i, 0, x);
    });
    var komt = comp.filter(function(r){ return !r.niet && r.t; }).map(function(r){ return { comp: true, r: r, t: r.t }; })
      .concat(beker.filter(function(r){ return r.t; }).map(function(r){ return { r: r, t: r.t }; })).sort(function(a, b){ return a.t - b.t; });
    if (!gesp.length && !komt.length && !niet.length) return '';
    var verborgen = 0;
    if (!programmaAlles && gesp.length > 3){ verborgen = gesp.length - 3; gesp = gesp.slice(verborgen); niet = []; }
    var regel = function(x, eerst){ return x.comp ? compLi(x.r, eerst) : bekerLi(x.r, eerst); };
    var li = (niet.length ? '<li class="gespeeld niet"><span class="ronde">' + niet[0].ronde + '</span><span class="tegen"><b>' + (niet.length > 1 ? 'Ronde ' + niet[0].ronde + ' tot en met ' + niet[niet.length - 1].ronde : 'Ronde ' + niet[0].ronde) + ': je club deed nog niet mee</b></span></li>' : '') +
      gesp.map(function(x){ return regel(x, false); }).join('') + komt.map(function(x, i){ return regel(x, i === 0); }).join('');
    var gespeeld = l.ronde || 0;
    return '<div class="cb-kaart cb-prog"><div class="cb-rij"><h2>Mijn programma</h2><button type="button" class="cb-link" data-naar="beker">bekerschema</button></div>' +
      '<p class="cb-klein" style="margin:0 0 8px">Competitie en bekers samen, op datum. De competitie speelt di, do en za om 12.00.</p>' +
      (comp.length ? '<div class="cb-prog-voortgang"><div class="cb-meter"><i style="width:' + (gespeeld / rondes() * 100).toFixed(1) + '%;background:#F26749"></i></div><span class="cb-klein">competitie: ' + gespeeld + ' van ' + rondes() + ' gespeeld</span></div>' : '') +
      (verborgen ? '<button type="button" class="cb-link" id="cbProgAlles">Toon ook de ' + verborgen + ' eerdere wedstrijden</button>' : programmaAlles ? '<button type="button" class="cb-link" id="cbProgAlles">Alleen de laatste wedstrijden</button>' : '') +
      '<ol class="cb-programma cb-bekerprog">' + li + '</ol><p class="cb-klein">Klik een uitslag om de wedstrijd terug te kijken.</p></div>';
  }

  /* ---------- transfers ---------- */
  var marktLijst = null, marktFilter = 'alles', veilLijst = [], marktSort = ls('cb-marktsort') || 'nieuw', marktBetaal = ls('cb-marktbetaal') === '1';
  function marktSorteer(lijst, vandaag){
    var l = lijst.filter(function(s){ return (marktFilter === 'alles' || s.pos === marktFilter) && (!marktBetaal || s.prijs <= club.munten); });
    var f = { nieuw: function(a, b){ return (b.dag === vandaag) - (a.dag === vandaag); }, kw: function(a, b){ return b.kw - a.kw; }, prijs: function(a, b){ return a.prijs - b.prijs; }, waarde: function(a, b){ return (b.kw / b.prijs) - (a.kw / a.prijs); } }[marktSort] || function(){ return 0; };
    return l.sort(f);
  }
  document.addEventListener('change', function(e){
    if (e.target.id === 'cbMarktSort'){ marktSort = e.target.value; ls('cb-marktsort', marktSort); tekenTransfers(); }
    if (e.target.id === 'cbMarktBetaal'){ marktBetaal = e.target.checked; ls('cb-marktbetaal', marktBetaal ? '1' : '0'); tekenTransfers(); }
  });
  /* het uur waarop de lopende veilingen sluiten (meestal 16.00, eerder als de transfermarkt eerder dichtgaat) */
  function veilUur(){ var e = veilLijst.filter(function(v){ return !v.klaar && v.eind && !v.verlengd; }).map(function(v){ return v.eind; }).sort(function(a, b){ return a - b; })[0]; if (!e) return R.veilEindUur + '.00'; var d = new Date(e); return d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0'); }
  function veilKaart(){
    if (!veilLijst.length) return '';
    var t = club, rijen = veilLijst.map(function(v){
      var kop = gezicht(v.naam, 34, v.pos) + '<div><b>' + esc(v.naam) + '</b><small>' + rolTag(v) + ' · kwaliteit ' + v.kw + ' · waard ' + munt(C.waarde(v.kw)) + '</small></div>';
      if (v.klaar) return '<div class="cb-veil klaar">' + kop + '<p class="cb-klein">' + (v.doorNaam ? (v.jij ? 'Jij hebt hem gekocht' : 'Verkocht aan ' + esc(v.doorNaam)) + ' voor ' + munt(v.bod) + ' munten.' : 'Geen bod: hij staat nu op de markt.') + '</p></div>';
      var stand = v.bod ? (v.jij ? '<b class="cb-hoogst">Jij biedt het hoogst: ' + munt(v.bod) + '</b>' : 'Hoogste bod <b>' + munt(v.bod) + '</b> van ' + esc(v.doorNaam)) : 'Startbod <b>' + munt(v.start) + '</b>, nog niemand';
      return '<div class="cb-veil">' + kop + '<p class="cb-veilstand"><span>' + stand + '</span><span class="cb-klein">' + (v.verlengd ? '<i class="cb-verlengd" title="Er kwam een bod in de laatste minuten">verlengd</i> ' : '') + 'nog <b data-eind="' + v.eind + '">' + duur(v.eind - nu()) + '</b></span></p>' +
        (v.jij ? '' : '<div class="cb-veilbod"><label class="sronly" for="cbBod_' + v.id + '">Jouw bod</label><input type="number" inputmode="numeric" id="cbBod_' + v.id + '" min="' + v.minimum + '" step="10" value="' + v.minimum + '"><button type="button" class="cb-knop cb-oker" data-bied="' + v.id + '"' + (t.munten < v.minimum ? ' disabled' : '') + '>' + (t.munten < v.minimum ? 'Te weinig munten' : 'Bieden') + '</button></div>') + '</div>';
    }).join('');
    return '<section class="cb-kaart cb-veilingen"><div class="cb-rij"><h2>Veiling</h2><span class="cb-klein" style="color:#EA9836;font-weight:600">het hoogste bod om ' + veilUur() + ' uur wint</span></div>' + rijen +
      '<p class="cb-klein" style="margin:0">Je bod gaat meteen van je munten af. Biedt een andere club meer, dan krijg je je munten terug. Komt er een bod in de laatste ' + R.veilVerleng + ' minuten, dan loopt de veiling nog ' + R.veilVerleng + ' minuten door. Zo heeft iedereen tijd om terug te bieden. Wint niemand een veiling, dan komt de speler op de gewone markt.</p></section>';
  }
  /* hoe je selectie er per linie voor staat: aantal, de beste en de zwakste basisspeler, en hoeveel plekken de formatie heeft */
  function plaatsenNu(){ return club.spelers.length; }
  function achternaam(n){ return String(n).split(' ').slice(1).join(' ') || n; }
  function perLinie(){
    var pl = C.plekken(club.formatie), per = {};
    ['KEE', 'VER', 'MID', 'AAN'].forEach(function(l){ per[l] = { n: 0, beste: null, zwak: null, plekken: pl.filter(function(p){ return p.pos === l; }).length }; });
    club.spelers.forEach(function(s){ var x = per[linie(s)]; x.n++; if (!x.beste || s.kw > x.beste.kw) x.beste = s; });
    pl.forEach(function(p, i){ var s = speler(club.basis[i]), x = per[p.pos]; if (s && (!x.zwak || s.kw < x.zwak.kw)) x.zwak = s; });
    return per;
  }
  function fitStreep(f, klein){ return '<span class="cb-fitstreep' + (klein ? ' klein' : '') + '" role="img" aria-label="fit ' + f + ' procent"><i style="width:' + Math.max(4, Math.min(100, f)) + '%;background:' + fitKleur(f) + '"></i></span>'; }
  /* een speler van de markt naast je eigen selectie gelegd */
  function vergelijk(s, per){
    var l = linie(s), x = per[l];
    if (!x.n) return '<span class="cb-vgl beter">je hebt geen ' + LINIE[l] + '</span>';
    if (x.zwak && s.kw > x.zwak.kw) return '<span class="cb-vgl beter">wordt basisspeler: +' + (s.kw - x.zwak.kw) + ' op ' + esc(achternaam(x.zwak.naam)) + '</span>';
    var d = s.kw - x.beste.kw;
    return '<span class="cb-vgl">' + (d > 0 ? '+' + d + ' op je beste ' + LINIE[l] : d === 0 ? 'even goed als je beste ' + LINIE[l] : d + ' onder je beste ' + LINIE[l]) + '</span>';
  }
  function nodigKaart(per){
    return '<div class="cb-nodig" role="group" aria-label="Waar heb je spelers nodig">' + ['KEE', 'VER', 'MID', 'AAN'].map(function(l){
      var x = per[l], wil = x.plekken + 1, kort = x.n < wil, filt = [['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']].filter(function(f){ return f[0] === l; })[0][1];
      return '<button type="button" class="cb-nodigvak' + (kort ? ' kort' : '') + '" data-mf="' + l + '" aria-pressed="' + (marktFilter === l) + '"><span>' + filt + '</span><b>' + x.n + '</b>' +
        '<small>' + (x.beste ? 'beste ' + x.beste.kw : 'nog niemand') + (x.zwak ? ' · zwakste basis ' + x.zwak.kw : '') + '</small><em>' + (kort ? (x.n < x.plekken ? 'te weinig voor je formatie' : 'geen reserve') : 'genoeg') + '</em></button>';
    }).join('') + '</div>';
  }
  var zeker = null;
  function verkoopPrijs(s){ return Math.round(s.waarde * R.verkoop / 10) * 10; }
  function marktRij(s, per, vandaag){
    var t = club, te = t.munten < s.prijs, vol = plaatsenNu() >= R.selectieMax(club.complex), gevolgd = (t.volg || []).some(function(v){ return v.id === s.id; });
    var actie = vol ? '<span class="cb-tekort">selectie vol</span>' : te ? '<span class="cb-tekort">nog ' + munt(s.prijs - t.munten) + ' munten nodig</span>' :
      '<span class="cb-koopknoppen"><button type="button" class="cb-knop cb-oker" data-koop="' + s.id + '">' + (s.club ? 'Kopen' : 'Contract geven') + '</button></span>';
    var ster = '<button type="button" class="cb-ster" data-volg="' + s.id + '" aria-pressed="' + gevolgd + '" title="' + (gevolgd ? 'Van je volglijst halen' : 'Op je volglijst zetten') + '" aria-label="' + esc(s.naam) + (gevolgd ? ' van je volglijst halen' : ' volgen') + '">' + (gevolgd ? '★' : '☆') + '</button>';
    return '<div class="cb-mrij' + (te || vol ? ' cb-te' : '') + '">' + gezicht(s.naam, 30, s.pos) + '<div><b>' + esc(s.naam) + (s.dag === vandaag ? ' <span class="cb-vers">nieuw</span>' : '') + '</b><small>' + (s.club ? 'van ' + esc(s.club) : 'vrije speler') + '<span class="cb-telkw"> · ' + linie(s) + ' · kwaliteit ' + s.kw + '</span></small>' + vergelijk(s, per) + '</div><b class="cb-mplek">' + rolTag(s) + '</b><span class="cb-weg"><b>' + s.kw + '</b></span><b class="cb-mprijs">' + munt(s.prijs) + '</b>' + actie + ster + '</div>';
  }
  /* een speler uit je selectie: basis of bank, fit, wat hij oplevert en of de assistent hem zou laten gaan */
  function selectieRij(s, per, open){
    var t = club, basis = t.basis.indexOf(s.id) >= 0, x = per[linie(s)];
    var laatsteKee = s.pos === 'KEE' && t.spelers.filter(function(y){ return y.pos === 'KEE'; }).length <= 1, kan = open && t.spelers.length > R.selectieMin && !laatsteKee;
    var waarom = !open ? 'De markt is dicht' : laatsteKee ? 'Je hebt een keeper nodig' : t.spelers.length <= R.selectieMin ? 'Je hebt minstens ' + R.selectieMin + ' spelers nodig' : '';
    var tip = '';
    if (s.jeugd && s.kw < s.pot) tip = '<p class="cb-tip houden">Talent: hij groeit nog tot ' + s.pot + '. Houden loont.</p>';
    else if (!basis && !s.legende && x.beste && x.beste.id !== s.id && s.kw <= x.beste.kw - 6 && x.n > x.plekken + 1) tip = '<p class="cb-tip">Tip: verkopen. Hij zit op de bank en is ' + (x.beste.kw - s.kw) + ' zwakker dan je beste ' + LINIE[linie(s)] + '.</p>';
    var z = zeker && zeker.id === s.id && zeker.t > nu();
    return '<div class="cb-selrij' + (basis ? ' basis' : '') + '">' + gezicht(s.naam, 26, s.pos) + '<div class="cb-selinfo"><b>' + esc(s.naam) + kaartjes(s) + '</b><small><i class="cb-rolchip' + (basis ? ' basis' : '') + '">' + (basis ? 'basis' : 'bank') + '</i>' + rolTag(s) + ' · ' + s.kw + (s.jeugd ? ' · talent' : '') + '</small>' + fitStreep(s.fit, true) + '</div>' +
      '<div class="cb-selknop"><button type="button" class="cb-knop ' + (z ? 'cb-oker' : 'cb-rand') + ' cb-smal" data-verkoop="' + s.id + '"' + (kan ? '' : ' disabled') + ' title="' + waarom + '">' + (z ? 'Zeker? +' + munt(verkoopPrijs(s)) : 'Verkopen · ' + munt(verkoopPrijs(s))) + '</button>' +
      '</div>' + tip + '</div>';
  }
  function volgKaart(open){
    var l = club.volg || [];
    if (!l.length) return '<div class="cb-kaart cb-volgkaart"><h3>Volglijst</h3><p class="cb-klein" style="margin:0">Zet een ster bij een speler op de markt. Dan zie je hier of hij nog te koop is.</p></div>';
    return '<div class="cb-kaart cb-volgkaart"><div class="cb-rij"><h3>Volglijst</h3><span class="cb-klein">' + l.length + ' van ' + R.volgMax + '</span></div><div class="cb-bank">' + l.map(function(v){
      var m = (marktLijst || []).filter(function(s){ return s.id === v.id; })[0];
      var stand = !open ? 'de markt is dicht' : !marktLijst ? '...' : m ? 'te koop voor <b>' + munt(m.prijs) + '</b>' + (m.prijs < v.prijs ? ' (was ' + munt(v.prijs) + ')' : '') : 'niet meer te koop';
      return '<div class="cb-selrij' + (open && marktLijst && !m ? ' weg' : '') + '">' + gezicht(v.naam, 26, v.pos) + '<div class="cb-selinfo"><b>' + esc(v.naam) + '</b><small>' + rolTag(v) + ' · ' + v.kw + ' · ' + stand + '</small></div>' +
        '<div class="cb-selknop">' + (m && club.munten >= m.prijs && plaatsenNu() < R.selectieMax(club.complex) ? '<button type="button" class="cb-knop cb-oker cb-smal" data-koop="' + m.id + '">Kopen</button>' : '') + '<button type="button" class="cb-link" data-volg="' + v.id + '">weghalen</button></div></div>';
    }).join('') + '</div></div>';
  }
  function tekenTransfers(){
    var open = liga && liga.open, t = club, vn = (liga && liga.venster) || { tot: R.transferTot, weer: 'seizoen' }, vandaag = C.dagVan(Date.now()), per = perLinie();
    var bod = t.bod ? '<div class="cb-kaart cb-bod"><h3>Bod op ' + esc(t.bod.naam) + '</h3><p class="cb-klein" style="margin:0">' + esc(t.bod.club) + ' biedt ' + munt(t.bod.prijs) + ' munten. Hij is ' + munt((speler(t.bod.id) || {}).waarde || 0) + ' waard.</p>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-rand" data-bod="0">Weigeren</button><button type="button" class="cb-knop cb-oker" data-bod="1">Verkopen voor ' + munt(t.bod.prijs) + '</button></div></div>' : '';
    var filters = [['alles', 'Alles'], ['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']];
    var markt = !open ? '<p class="cb-klein">De transfermarkt is dicht. ' + (vn.weer === 'midden' ? 'Halverwege het seizoen gaat hij een speeldag open, met nieuwe spelers.' : 'Hij gaat weer open na de laatste speelronde van het seizoen en blijft open tot en met speelronde ' + R.transferTot + '.') + '</p>' :
      !marktLijst ? '<p class="cb-klein">De markt wordt geladen...</p>' :
      '<div class="cb-markt"><div class="cb-mrij cb-kop"><span></span><span>Speler</span><span>Plek</span><span class="cb-weg">Kwaliteit</span><span>Prijs</span><span></span><span></span></div>' + marktSorteer(marktLijst, vandaag).map(function(s){ return marktRij(s, per, vandaag); }).join('') + '</div>';
    var groepen = [['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']].map(function(g){
      var l = t.spelers.filter(function(s){ return linie(s) === g[0]; }).sort(function(a, b){ return (t.basis.indexOf(b.id) >= 0) - (t.basis.indexOf(a.id) >= 0) || b.kw - a.kw; });
      return '<div class="cb-selgroep"><h4>' + g[1] + ' <span>' + l.length + '</span></h4>' + (l.length ? l.map(function(s){ return selectieRij(s, per, open); }).join('') : '<p class="cb-klein">Niemand. Kijk op de markt.</p>') + '</div>';
    }).join('');
    var weg = '';
    $('cb-transfers').innerHTML = '<div class="cb-transfer"><div class="cb-kol">' + veilKaart() +
      '<section class="cb-kaart"><div class="cb-rij"><h2>Waar heb je spelers nodig?</h2><span class="cb-klein">met je formatie ' + esc(t.formatie) + ' · klik om op de markt te zoeken</span></div>' + nodigKaart(per) + '</section>' +
      '<section class="cb-kaart' + (open ? '' : ' cb-dicht') + '"><div class="cb-rij"><h2>Transfermarkt</h2><span class="cb-klein" style="color:#EA9836;font-weight:600">' + (open ? (vn.extra ? 'extra transferdag, open tot ' + new Date(vn.dicht).getHours() + '.' + String(new Date(vn.dicht).getMinutes()).padStart(2, '0') + ' uur' : vn.midden ? 'alleen open tot de volgende speelronde' : 'open tot en met speelronde ' + vn.tot) + ' · elke dag nieuwe spelers' : vn.opentExtra && vn.opent ? 'dicht tot ' + tijdTekst(vn.opent).replace(/ om .*/, '') : vn.weer === 'midden' ? 'dicht tot halverwege het seizoen' : 'dicht tot het volgende seizoen') + '</span></div>' +
      (!open && vn.opent && vn.opent > nu() ? '<div class="cb-dichtklok cb-opentklok"><span>De transfermarkt gaat weer open over</span><b data-eind="' + vn.opent + '">' + duur(vn.opent - nu()) + '</b><small>' + tijdTekst(vn.opent) + ' uur' + (vn.opentExtra ? ': een extra transferdag.' : ', na ' + (vn.weer === 'midden' ? 'de speelronde halverwege het seizoen' : 'de laatste speelronde van het seizoen') + '.') + '</small></div>' : '') +
      (open && vn.dicht && vn.dicht > nu() ? '<div class="cb-dichtklok"><span>De transfermarkt sluit over</span><b data-eind="' + vn.dicht + '">' + duur(vn.dicht - nu()) + '</b><small>' + dagKort(vn.dicht) + ' om ' + new Date(vn.dicht).getHours() + '.' + String(new Date(vn.dicht).getMinutes()).padStart(2, '0') + ' uur. Daarna kun je geen spelers meer kopen of verkopen tot de markt weer opengaat.</small></div>' : '') +
      (open ? '<div class="cb-seg" role="group" aria-label="Welke spelers">' + filters.map(function(f){ return '<button type="button" data-mf="' + f[0] + '" aria-pressed="' + (f[0] === marktFilter) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-marktopties"><label>Sorteer op <select id="cbMarktSort">' + [['nieuw', 'nieuw eerst'], ['kw', 'kwaliteit (hoog eerst)'], ['prijs', 'prijs (laag eerst)'], ['waarde', 'meeste kwaliteit per munt']].map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === marktSort ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="cb-vink"><input type="checkbox" id="cbMarktBetaal"' + (marktBetaal ? ' checked' : '') + '> alleen wat ik kan betalen</label></div>' : '') + markt + '</section></div>' +
      '<aside class="cb-kol">' + bod + volgKaart(open) + legendeKaart(true) + '<div class="cb-kaart"><div class="cb-rij"><h3>Je selectie</h3><span class="cb-klein">' + plaatsenNu() + ' van ' + R.selectieMax(club.complex) + ' plekken</span></div>' + groepen + weg +
      '<p class="cb-klein">De markt is voor iedereen in je divisie hetzelfde, en elke speler bestaat maar een keer: wie hem het eerst koopt, heeft hem. Verkopen levert ' + Math.round(R.verkoop * 100) + '% van de waarde op; de speler komt dan op de markt van je divisie.</p></div></aside></div>';
    if (!marktLijst) api('/markt').then(function(j){ marktLijst = j.spelers || []; veilLijst = j.veilingen || []; if (scherm === 'transfers') tekenTransfers(); });
  }
  function naTransfer(j, tekst){
    if (j.club){ club = j.club; opst = null; marktLijst = null; tekenBalk(); if (tekst) melding(tekst); }
    else melding(j.fout || 'Dat lukte niet.');
    tekenTransfers();
  }
  $('cb-transfers').addEventListener('click', function(e){
    var bi = e.target.closest('[data-bied]');
    if (bi){
      var vid = bi.getAttribute('data-bied'), inp = $('cbBod_' + vid), bedrag = Math.floor(+(inp && inp.value) || 0);
      bi.disabled = true;
      api('/bied', { veiling: vid, bedrag: bedrag }).then(function(j){
        if (j.club){ club = j.club; marktLijst = null; tekenBalk(); melding('Je bod van ' + munt(bedrag) + ' munten staat. Word je overboden, dan krijg je je munten terug.'); }
        else { melding(j.fout || 'Dat bod lukte niet.'); marktLijst = null; }
        tekenTransfers();
      });
      return;
    }
    var f = e.target.closest('[data-mf]'), k = e.target.closest('[data-koop]'), v = e.target.closest('[data-verkoop]'), b = e.target.closest('[data-bod]');
    var st = e.target.closest('[data-volg]');
    if (f){ marktFilter = f.getAttribute('data-mf'); tekenTransfers(); var m = $('cb-transfers').querySelector('.cb-markt'); if (m && f.classList.contains('cb-nodigvak')) m.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (st){
      var sid = st.getAttribute('data-volg'), aan = st.getAttribute('aria-pressed') !== 'true' && !st.classList.contains('cb-link'), sp = (marktLijst || []).filter(function(x){ return x.id === sid; })[0] || (club.volg || []).filter(function(x){ return x.id === sid; })[0];
      if (aan && (club.volg || []).length >= R.volgMax){ melding('Je volglijst is vol: haal eerst iemand weg.'); return; }
      st.disabled = true;
      api('/volg', { speler: sp ? { id: sp.id, naam: sp.naam, pos: sp.pos, kw: sp.kw, prijs: sp.prijs } : { id: sid }, aan: aan }).then(function(j){ if (j.club){ club = j.club; melding(aan ? (sp ? sp.naam : 'Hij') + ' staat op je volglijst.' : 'Van je volglijst gehaald.'); } else melding(j.fout || 'Dat lukte niet.'); tekenTransfers(); });
      return;
    }
    if (v){
      var vid2 = v.getAttribute('data-verkoop'), vs = speler(vid2);
      /* eerst bevestigen: de eerste klik vraagt het, de tweede verkoopt */
      if (!(zeker && zeker.id === vid2 && zeker.t > nu())){ zeker = { id: vid2, t: nu() + 5000 }; tekenTransfers(); var z2 = $('cb-transfers').querySelector('[data-verkoop="' + vid2 + '"]'); if (z2) z2.focus(); setTimeout(function(){ if (zeker && zeker.id === vid2 && zeker.t <= nu() + 50){ zeker = null; if (scherm === 'transfers') tekenTransfers(); } }, 5100); return; }
      zeker = null; v.disabled = true;
      api('/verkoop', { id: vid2 }).then(function(j){ naTransfer(j, j.club ? 'Verkocht: ' + (vs ? vs.naam + ' voor ' + munt(verkoopPrijs(vs)) + ' munten.' : '') : ''); });
      return;
    }
    var verzoek = k ? api('/koop', { id: k.getAttribute('data-koop') }) : b ? api('/bod', { ja: b.getAttribute('data-bod') === '1' }) : null;
    if (!verzoek) return;
    (k || b).disabled = true;
    verzoek.then(function(j){
      if (!j.club && k) marktLijst = null;
      naTransfer(j, j.club ? (k ? 'Gekocht! Je nieuwe speler staat in je selectie.' : b.getAttribute('data-bod') === '1' ? 'Verkocht.' : 'Bod geweigerd.') : '');
    });
  });

  /* ---------- club en tenue ----------
     Een kleedkamer: links een groot voorbeeld van het gekozen tenue (voor- of achterkant) en het logo, met
     de prijs en de knop om op te slaan; rechts tabjes per onderdeel. Kleuren zijn gratis; extra patronen,
     halzen, nummerstijlen, de aanvoerdersband, logovormen, vullingen, symbolen en de sponsor koop je een
     keer (club.bezit). Mouwen, sokken, kraag en boordjes lopen mee met de shirtkleur zolang je ze niet zelf
     anders kiest. */
  var tenue = null;
  var KITS = [['thuis', 'Thuis'], ['uit', 'Uit'], ['keeper', 'Keeper']];
  var KLEURDELEN = [['k1', 'Hoofdkleur'], ['k2', 'Tweede kleur'], ['mouw', 'Mouwen'], ['boord', 'Mouwboordjes'], ['kraag', 'Kraag'], ['broek', 'Broek'], ['sok', 'Sokken'], ['sokband', 'Sokbanden']];
  var MEELOPEN = { k1: ['mouw', 'sok'], k2: ['kraag', 'boord', 'sokband'], kraag: ['boord'] };
  var KASTTABS = [['kleuren', 'Kleuren'], ['patroon', 'Patroon'], ['details', 'Details'], ['rug', 'Rug'], ['logo', 'Logo'], ['club', 'Club']];
  function heeft(x){ return (club.bezit || []).indexOf(x) >= 0; }
  function vormMet(x){ return x.vorm + (x.vul !== 'effen' ? ':' + x.vul : ''); }
  function tenueKosten(x){
    var nodig = [];
    function wil(k){ if (C.uiterlijkPrijs(k) && !heeft(k) && nodig.indexOf(k) < 0) nodig.push(k); }
    KITS.forEach(function(k){ var kt = x.tenues[k[0]]; wil('p:' + kt.patroon); wil('h:' + kt.hals); wil('n:' + (kt.nrStijl || 'blok')); if (kt.band) wil('a:band'); });
    wil('v:' + x.vorm); wil('l:' + x.vul);
    if (x.symbool !== 'letters') wil('s:' + x.logo);
    if (C.sponsorOk(x.sponsor)) wil('b:sponsor');
    return nodig.reduce(function(s, k){ return s + C.uiterlijkPrijs(k); }, 0);
  }
  function prijsLabel(prijs, sleutel){ return !prijs ? 'gratis' : heeft(sleutel) ? 'gekocht' : munt(prijs); }
  /* een keuzetegel met een plaatje, een naam en een prijs */
  function tegel(attr, aan, plaatje, naam, prijs, sleutel){ return '<button type="button" class="cb-pat" ' + attr + ' aria-pressed="' + !!aan + '">' + plaatje + '<b>' + naam + '</b><small>' + prijsLabel(prijs, sleutel) + '</small></button>'; }
  function stalen(veld, naam, kit){
    return '<div class="cb-kleurrij"><span>' + naam + '</span><div class="cb-stalen klein">' + C.KLEUREN.map(function(k){ return '<button type="button" class="cb-staal' + (kit[veld] === k[0] ? ' aan' : '') + '" style="background:' + k[0] + '" data-tk2="' + veld + '" data-w="' + k[0] + '" aria-pressed="' + (kit[veld] === k[0]) + '" aria-label="' + naam + ': ' + k[1] + '" title="' + k[1] + '"></button>'; }).join('') + '</div></div>';
  }
  function kastInhoud(x, kit, k1, k2, lt){
    if (x.tab === 'kleuren') return KLEURDELEN.map(function(o){ return stalen(o[0], o[1], kit); }).join('') +
      '<p class="cb-klein" style="margin:0">Kies je mouwen, sokken of kraag niet apart, dan lopen ze mee met je shirtkleuren.</p>';
    if (x.tab === 'patroon') return '<div class="cb-patronen">' + C.PATRONEN.map(function(p){ return tegel('data-tk2="patroon" data-w="' + p[0] + '"', kit.patroon === p[0], C.tenueSvg(Object.assign({}, kit, { patroon: p[0] }), 44), p[1], p[2], 'p:' + p[0]); }).join('') + '</div>';
    if (x.tab === 'details') return '<div class="cb-veld"><span>Hals</span><div class="cb-patronen drie">' + C.HALZEN.map(function(h){ return tegel('data-tk2="hals" data-w="' + h[0] + '"', kit.hals === h[0], C.tenueSvg(Object.assign({}, kit, { hals: h[0], patroon: 'effen' }), 44), h[1], h[2], 'h:' + h[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Letters van rugnummer en rugnaam</span><div class="cb-patronen drie">' + C.NRSTIJLEN.map(function(n){ return tegel('data-tk2="nrStijl" data-w="' + n[0] + '"', (kit.nrStijl || 'blok') === n[0], '<svg viewBox="0 0 60 40" width="60" height="40" aria-hidden="true"><rect width="60" height="40" rx="6" fill="' + kit.k1 + '"/>' + C.nummerSvg(10, 30, 32, 30, C.tenue(Object.assign({}, kit, { nrStijl: n[0] })), C.helderheid(kit.k1) > 0.55 ? '#14224C' : '#FBF6F1') + '</svg>', n[1], n[2], 'n:' + n[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Aanvoerdersband (' + prijsLabel(C.BANDPRIJS, 'a:band') + ')</span><div class="cb-seg"><button type="button" data-tk2="band" data-w="1" aria-pressed="' + !!kit.band + '">Om</button><button type="button" data-tk2="band" data-w="" aria-pressed="' + !kit.band + '">Geen</button></div></div>' +
      (kit.band ? stalen('bandKleur', 'Kleur van de band', kit) : '');
    if (x.tab === 'rug') return '<p class="cb-klein" style="margin:0">De naam en het nummer op de rug van je shirts. Het voorbeeld laat nu de achterkant zien.</p>' +
      '<label class="cb-veld"><span>Rugnaam (hoogstens 10 letters)</span><input id="cbRugNaam" maxlength="10" autocomplete="off" value="' + esc(x.rug.naam) + '" placeholder="bijvoorbeeld DE JONG"></label>' +
      '<label class="cb-veld"><span>Rugnummer (1 tot 99)</span><input id="cbRugNr" type="number" min="1" max="99" inputmode="numeric" value="' + x.rug.nr + '"></label>';
    if (x.tab === 'logo') return '<div class="cb-veld"><span>Vorm</span><div class="cb-patronen vier">' + C.LOGOVORMEN.map(function(v){ return tegel('data-lg="vorm" data-w="' + v[0] + '"', x.vorm === v[0], C.logoSvg(x.logo, k1, k2, 32, '', v[0] + (x.vul !== 'effen' ? ':' + x.vul : ''), lt), v[1], v[2], 'v:' + v[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Vulling</span><div class="cb-patronen vijf">' + C.LOGOVULLING.map(function(v){ return tegel('data-lg="vul" data-w="' + v[0] + '"', x.vul === v[0], C.logoSvg(x.logo, k1, k2, 32, '', x.vorm + ':' + v[0], lt), v[1], v[2], 'l:' + v[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Symbool of letters</span><div class="cb-logos">' + Object.keys(C.LOGOS).map(function(l){ var pr = C.symboolPrijs(l), te = pr && !heeft('s:' + l); return '<button type="button" data-lg="logo" data-w="' + l + '" aria-pressed="' + (x.symbool === 'symbool' && l === x.logo) + '" aria-label="' + C.LOGOS[l].naam + (te ? ', ' + pr + ' munten' : '') + '" title="' + C.LOGOS[l].naam + (te ? ' · ' + pr + ' munten' : '') + '">' + C.logoSvg(l, k1, k2, 30, '', 'rond') + (te ? '<i class="cb-prijsje">' + pr + '</i>' : '') + '</button>'; }).join('') +
        '<button type="button" data-lg="letters" data-w="1" aria-pressed="' + (x.symbool === 'letters') + '" aria-label="Letters" title="Letters"><b style="color:var(--ink);font-size:.8rem">ABC</b></button></div></div>' +
      (x.symbool === 'letters' ? '<label class="cb-veld"><span>Letters (hoogstens drie)</span><input id="cbLetters" maxlength="3" autocomplete="off" value="' + esc(x.letters) + '" placeholder="bijvoorbeeld FCV"></label>' : '');
    var kanNaam = !club.naamVast && (club.naamKan || 0) <= nu();
    return '<div class="cb-veld"><span>Naam van je club</span><div class="cb-naamrij"><input id="cbClubNaam" maxlength="24" autocomplete="off" value="' + esc(club.naam) + '"' + (kanNaam ? '' : ' disabled') + '>' +
        '<button type="button" class="cb-knop cb-oker cb-smal" id="cbClubNaamBewaar"' + (kanNaam ? '' : ' disabled') + '>Naam wijzigen</button></div>' +
        '<span class="cb-klein">' + (club.naamVast ? 'Je docent heeft je clubnaam vastgezet.' : kanNaam ? 'Je kunt je clubnaam een keer per maand veranderen.' : 'Je hebt je clubnaam onlangs veranderd. Dat kan weer vanaf ' + tijdTekst(club.naamKan).replace(/ om .*/, '') + '.') + '</span></div>' +
      '<label class="cb-veld"><span>Naam van je stadion</span><input id="cbStadionNaam" maxlength="28" autocomplete="off" value="' + esc(x.stadionNaam) + '" placeholder="bijvoorbeeld Het Valkennest"></label>' +
      '<p class="cb-klein" style="margin:0">Je stadion in het clubhuis krijgt de kleuren van je thuisshirt.</p>' +
      '<label class="cb-veld"><span>Sponsor op je shirts (' + (heeft('b:sponsor') ? 'gekocht' : munt(C.SPONSORPRIJS) + ' munten, een keer') + ')</span><input id="cbSponsor" maxlength="14" autocomplete="off" value="' + esc(x.sponsor) + '" placeholder="bijvoorbeeld Bakkerij Jan"></label>' +
      '<p class="cb-klein" style="margin:0">Verzin zelf een sponsor, zoals een bakker of garage uit je dorp. Laat het leeg voor geen sponsor.</p>';
  }
  function tekenClub(){
    if (!tenue){
      var dl = C.vormDelen(club.vorm);
      tenue = { tenues: JSON.parse(JSON.stringify(club.tenues)), logo: club.logo, vorm: dl.vorm, vul: dl.vul, letters: club.letters || '', stadionNaam: club.stadionNaam || '', sponsor: club.sponsor || '', rug: C.rugOk(club.rug), kit: 'thuis', zijde: 'voor', tab: 'kleuren', symbool: club.letters ? 'letters' : 'symbool' };
    }
    var x = tenue, kit = x.tenues[x.kit], kosten = tenueKosten(x), k1 = x.tenues.thuis.k1, k2 = x.tenues.thuis.k2, lt = x.symbool === 'letters' ? x.letters : '';
    var achter = x.zijde === 'achter' || x.tab === 'rug', nr = x.kit === 'keeper' ? 1 : x.rug.nr;
    var groot = C.tenueSvg(kit, 210, { heel: true, achter: achter, nr: nr, sterren: (club.bekers || []).filter(function(x){ return !x.plek; }).length, sponsor: x.sponsor, rug: { naam: x.rug.naam, nr: nr }, label: (achter ? 'Achterkant' : 'Voorkant') + ' van je ' + x.kit + 'tenue' });
    var kleintjes = KITS.map(function(k){ return '<button type="button" class="cb-kit" data-kit="' + k[0] + '" aria-pressed="' + (k[0] === x.kit) + '">' + C.tenueSvg(x.tenues[k[0]], 46, { nr: k[0] === 'keeper' ? 1 : x.rug.nr }) + '<b>' + k[1] + '</b></button>'; }).join('');
    $('cb-club').innerHTML = '<div class="cb-kast">' +
      '<section class="cb-kaart cb-paspop" aria-label="Voorbeeld"><div class="cb-rij"><h2>' + esc(club.naam) + '</h2>' + C.logoSvg(x.logo, k1, k2, 54, 'Het logo van je club', vormMet(x), lt) + '</div>' +
        '<div class="cb-kits" role="group" aria-label="Welk tenue">' + kleintjes + '</div>' +
        '<div class="cb-pop">' + groot + '<div class="cb-seg cb-zijde" role="group" aria-label="Kant"><button type="button" data-zijde="voor" aria-pressed="' + !achter + '">Voorkant</button><button type="button" data-zijde="achter" aria-pressed="' + achter + '">Achterkant</button></div></div>' +
        '<p class="cb-fout" id="cbTenueFout" hidden></p>' +
        '<div class="cb-rij cb-kastbalk"><span class="cb-klein">' + (kosten ? 'Nieuw gekozen: ' + munt(kosten) + ' munten. Wat je koopt, houd je.' : 'Kleuren zijn gratis. Wat je al kocht, mag je steeds weer kiezen.') + '</span>' +
        '<button type="button" class="cb-knop cb-blauw" id="cbTenueBewaar"' + (kosten > club.munten ? ' disabled title="Niet genoeg munten"' : '') + '>' + (kosten ? 'Kopen en opslaan · ' + munt(kosten) : 'Opslaan') + '</button></div></section>' +
      '<section class="cb-kaart cb-kiezer" aria-label="Kiezen"><div class="cb-kasttabs" role="tablist">' + KASTTABS.map(function(tb){ return '<button type="button" role="tab" data-kasttab="' + tb[0] + '" aria-selected="' + (x.tab === tb[0]) + '">' + tb[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-kastvak"><h3>' + (['logo', 'club', 'rug'].indexOf(x.tab) >= 0 ? KASTTABS.filter(function(tb){ return tb[0] === x.tab; })[0][1] : KITS.filter(function(k){ return k[0] === x.kit; })[0][1] + 'tenue · ' + KASTTABS.filter(function(tb){ return tb[0] === x.tab; })[0][1].toLowerCase()) + '</h3>' + kastInhoud(x, kit, k1, k2, lt) + '</div></section></div>';
    /* tekstvelden: het voorbeeld loopt mee; de cursor blijft staan */
    [['cbLetters', function(v){ tenue.letters = C.lettersOk(v); }], ['cbSponsor', function(v){ tenue.sponsor = v.slice(0, 14); }], ['cbRugNaam', function(v){ tenue.rug.naam = C.rugOk({ naam: v }).naam; }], ['cbRugNr', function(v){ tenue.rug.nr = C.rugOk({ nr: v }).nr; }], ['cbStadionNaam', function(v){ tenue.stadionNaam = v; }]].forEach(function(v){
      var el = $(v[0]); if (!el) return;
      el.addEventListener('input', function(){ v[1](this.value); if (v[0] === 'cbStadionNaam') return; var pos = this.selectionStart; tekenClub(); var n = $(v[0]); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e){} });
    });
  }
  $('cb-club').addEventListener('click', function(e){
    var kb = e.target.closest('[data-kit]'), tk = e.target.closest('[data-tk2]'), lg = e.target.closest('[data-lg]'), tb = e.target.closest('[data-kasttab]'), zj = e.target.closest('[data-zijde]'), sel = '';
    if (kb){ tenue.kit = kb.getAttribute('data-kit'); sel = '[data-kit="' + tenue.kit + '"]'; }
    else if (tb){ tenue.tab = tb.getAttribute('data-kasttab'); if (tenue.tab !== 'rug') tenue.zijde = 'voor'; sel = '[data-kasttab="' + tenue.tab + '"]'; }
    else if (zj){ tenue.zijde = zj.getAttribute('data-zijde'); if (tenue.tab === 'rug' && tenue.zijde === 'voor') tenue.tab = 'kleuren'; sel = '[data-zijde="' + tenue.zijde + '"]'; }
    else if (tk){
      var kit = tenue.tenues[tenue.kit], veld = tk.getAttribute('data-tk2'), w = tk.getAttribute('data-w'), oud = kit[veld];
      kit[veld] = veld === 'band' ? !!w : w;
      /* wat dezelfde kleur had, loopt mee: zo blijven mouwen, sokken en boordjes bij het shirt passen */
      (MEELOPEN[veld] || []).forEach(function(f){ if (kit[f] === oud) kit[f] = w; });
      sel = '[data-tk2="' + veld + '"][data-w="' + w + '"]';
    }
    else if (lg){
      var soort = lg.getAttribute('data-lg');
      if (soort === 'vorm') tenue.vorm = lg.getAttribute('data-w');
      else if (soort === 'vul') tenue.vul = lg.getAttribute('data-w');
      else if (soort === 'logo'){ tenue.logo = lg.getAttribute('data-w'); tenue.symbool = 'symbool'; }
      else { tenue.symbool = 'letters'; if (!tenue.letters) tenue.letters = C.lettersOk(club.naam.split(' ').map(function(d){ return d[0]; }).join('')); }
      sel = '[data-lg="' + soort + '"][data-w="' + lg.getAttribute('data-w') + '"]';
    }
    if (sel){ tekenClub(); var n = $('cb-club').querySelector(sel); if (n) n.focus({ preventScroll: true }); return; }
    if (e.target.closest('#cbClubNaamBewaar')){
      var nk = $('cbClubNaamBewaar'), nieuw = $('cbClubNaam').value.trim();
      if (nieuw === club.naam) return;
      if (!confirm('Wil je je club echt "' + nieuw + '" noemen? Daarna kun je de naam een maand niet veranderen.')) return;
      nk.disabled = true;
      api('/clubnaam', { naam: nieuw }).then(function(j){
        if (j.club){ club = j.club; tekenBalk(); tekenClub(); melding('Je club heet nu ' + club.naam + '.'); }
        else { melding(j.fout || 'Dat lukte niet.'); nk.disabled = false; }
      });
      return;
    }
    if (e.target.closest('#cbTenueBewaar')){
      var f = $('cbTenueFout'), th = tenue.tenues.thuis;
      if (th.k1 === th.k2){ f.textContent = 'Kies voor je thuisshirt twee verschillende kleuren.'; f.hidden = false; return; }
      var knop = $('cbTenueBewaar'); knop.disabled = true;
      api('/kleding', { tenues: tenue.tenues, logo: tenue.logo, vorm: vormMet(tenue), letters: tenue.symbool === 'letters' ? tenue.letters : '', stadionNaam: tenue.stadionNaam, sponsor: tenue.sponsor, rug: tenue.rug }).then(function(j){
        if (j.club){ club = j.club; var bewaar = { kit: tenue.kit, tab: tenue.tab, zijde: tenue.zijde }; tenue = null; tekenBalk(); tekenClub(); Object.assign(tenue, bewaar); tekenClub(); melding(j.kosten ? 'Gekocht en opgeslagen.' : 'Opgeslagen.'); }
        else { f.textContent = j.fout || 'Opslaan lukte niet.'; f.hidden = false; knop.disabled = false; }
      });
    }
  });

  /* ---------- nieuwe club, inloggen ---------- */
  function tekenNieuw(){
    var k1 = '#F26749', k2 = '#FBF6F1', lg = 'vogel';
    $('cbInhoud').hidden = true; $('cbStart').hidden = false;
    function teken(){
      $('cbStart').innerHTML = '<div class="cb-kaart cb-nieuw"><span class="cb-hand">welkom</span><h2>Start je voetbalclub</h2><p>Je krijgt een selectie van zestien spelers, een klein stadion en een trainingsveld. Met munten uit goed beantwoorde vragen train je je elftal, bouw je uit en koop je spelers. Elke dinsdag, donderdag en zaterdag om 12.00 speelt je club tegen een club uit je divisie. Een oefenwedstrijd kan elke dag.</p>' +
        '<div class="cb-tenue" id="cbNieuwTenue">' + C.shirtSvg(k1, k2, 'strepen', 110, 9) + C.logoSvg(lg, k1, k2, 80) + '</div>' +
        '<label class="cb-veld"><span>Naam van je club</span><input id="cbNaam" maxlength="24" autocomplete="off" placeholder="bijvoorbeeld FC Valk" value="' + esc(teken.naam || '') + '"></label>' +
        '<div class="cb-veld"><span>Eerste kleur</span><div class="cb-stalen" id="cbK1">' + C.KLEUREN.map(function(k){ return '<button type="button" class="cb-staal' + (k[0] === k1 ? ' aan' : '') + '" style="background:' + k[0] + '" data-k="' + k[0] + '" aria-label="' + k[1] + '" aria-pressed="' + (k[0] === k1) + '"></button>'; }).join('') + '</div></div>' +
        '<div class="cb-veld"><span>Tweede kleur</span><div class="cb-stalen" id="cbK2">' + C.KLEUREN.map(function(k){ return '<button type="button" class="cb-staal' + (k[0] === k2 ? ' aan' : '') + '" style="background:' + k[0] + '" data-k="' + k[0] + '" aria-label="' + k[1] + '" aria-pressed="' + (k[0] === k2) + '"></button>'; }).join('') + '</div></div>' +
        '<div class="cb-veld"><span>Logo</span><div class="cb-logos" id="cbLogo">' + Object.keys(C.LOGOS).map(function(l){ return '<button type="button" data-l="' + l + '" aria-pressed="' + (l === lg) + '" aria-label="' + C.LOGOS[l].naam + '">' + C.logoSvg(l, k1, k2, 30) + '</button>'; }).join('') + '</div></div>' +
        '<p class="cb-fout" id="cbNieuwFout" hidden></p><button type="button" class="cb-knop cb-koraal" id="cbMaak">Start mijn club</button></div>';
      $('cbNaam').addEventListener('input', function(){ teken.naam = this.value; });
      $('cbK1').onclick = function(e){ var b = e.target.closest('[data-k]'); if (b){ k1 = b.getAttribute('data-k'); teken(); $('cbK1').querySelector('[data-k="' + k1 + '"]').focus(); } };
      $('cbK2').onclick = function(e){ var b = e.target.closest('[data-k]'); if (b){ k2 = b.getAttribute('data-k'); teken(); $('cbK2').querySelector('[data-k="' + k2 + '"]').focus(); } };
      $('cbLogo').onclick = function(e){ var b = e.target.closest('[data-l]'); if (b){ lg = b.getAttribute('data-l'); teken(); $('cbLogo').querySelector('[data-l="' + lg + '"]').focus(); } };
      $('cbMaak').onclick = function(){
        var naam = $('cbNaam').value.trim(), f = $('cbNieuwFout');
        if (naam.length < 2){ f.textContent = 'Geef je club een naam van minstens twee letters.'; f.hidden = false; $('cbNaam').focus(); return; }
        if (k1 === k2){ f.textContent = 'Kies twee verschillende kleuren.'; f.hidden = false; return; }
        this.disabled = true;
        api('/start', { naam: naam, k1: k1, k2: k2, logo: lg }).then(function(j){ if (j.club){ laad(); } else { f.textContent = j.fout || 'Dat lukte niet.'; f.hidden = false; $('cbMaak').disabled = false; } });
      };
    }
    teken();
  }
  function tekenInloggen(){
    $('cbInhoud').hidden = true; $('cbStart').hidden = false;
    var adres = window.PROFIEL && PROFIEL.inlogAdres ? PROFIEL.inlogAdres() : '/api/account/inloggen?terug=' + encodeURIComponent(location.pathname);
    $('cbStart').innerHTML = '<div class="cb-kaart cb-nieuw"><span class="cb-hand">alleen met een account</span><h2>Clubbaas</h2><p>Word de baas van je eigen voetbalclub: train je elftal, bouw je stadion uit en koop spelers met munten die je verdient door vragen goed te beantwoorden. Drie keer per week speelt je club tegen de andere clubs van je divisie.</p><p>Je club hoort bij je account, zodat hij op elke computer hetzelfde is. Log daarom eerst in.</p><a class="cb-knop cb-koraal" href="' + esc(adres) + '">Inloggen met Microsoft</a></div>';
  }

  /* ---------- laden en de klok ---------- */
  var volgendeOphalen = 0;
  /* een korte rondleiding langs de tabs, de eerste keer (opnieuw via de knop in het clubhuis) */
  var RONDE = [['huis', 'Je clubhuis', 'Hier zie je je selectie, de training, je stadion en bij "Wat nu?" wat je het beste kunt doen.'],
    ['vragen', 'Vragen', 'Beantwoord vragen om munten te verdienen: tot ' + R.dagMax + ' per dag. Haal je minder dan ' + R.dagMinimum + ', dan vullen we de dag erna aan.'],
    ['opstelling', 'Opstelling en tactiek', 'Kies je formatie en tactiek. Die zie je in de wedstrijd terug: via de vleugels, hoge druk, een hoge linie.'],
    ['wedstrijd', 'Wedstrijd', 'Op dinsdag, donderdag en zaterdag om 12.00 speelt je club. Hier kijk je de herhaling, met uitleg waarom het zo afliep.'],
    ['transfers', 'Transfers en stand', 'Koop spelers of bied op een veiling. In de stand voorspel je uitslagen en in de krant lees je het nieuws.']];
  function rondleiding(){
    var i = 0, el = document.createElement('div');
    el.className = 'cb-ronde'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Rondleiding');
    document.body.appendChild(el);
    function klaar(){ el.remove(); document.querySelectorAll('.cb-tabs .cb-uitgelicht').forEach(function(b){ b.classList.remove('cb-uitgelicht'); }); ls('cb-rondleiding', '1'); }
    function stap(){
      var r = RONDE[i];
      document.querySelectorAll('.cb-tabs [data-s]').forEach(function(b){ b.classList.toggle('cb-uitgelicht', b.getAttribute('data-s') === r[0]); });
      var tab = document.querySelector('.cb-tabs [data-s="' + r[0] + '"]'); if (tab) tab.scrollIntoView({ block: 'nearest', inline: 'center' });
      el.innerHTML = '<p class="cb-ronde-stap">' + (i + 1) + ' van ' + RONDE.length + '</p><h2>' + r[1] + '</h2><p>' + r[2] + '</p><div class="cb-rij"><button type="button" class="cb-link" data-ronde="weg">Overslaan</button><span>' +
        (i ? '<button type="button" class="cb-knop cb-rand cb-smal" data-ronde="terug">Vorige</button> ' : '') + '<button type="button" class="cb-knop cb-oker cb-smal" data-ronde="verder">' + (i < RONDE.length - 1 ? 'Volgende' : 'Klaar') + '</button></span></div>';
      el.querySelector('[data-ronde="verder"]').focus();
    }
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-ronde]'); if (!b) return;
      var w = b.getAttribute('data-ronde');
      if (w === 'weg' || (w === 'verder' && i === RONDE.length - 1)){ klaar(); return; }
      i += w === 'verder' ? 1 : -1; stap();
    });
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape') klaar(); });
    stap();
  }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-rondleiding]')) rondleiding(); });
  /* wat is er nieuw: een keer per update (per apparaat). Bij een volgende update: id en tekst vervangen. */
  var UPDATE = { id: 'v559', punten: [
    ['🔨', 'Maandag 7 december: 4 veilingspelers', 'De transfermarkt is maandag open van 8.00 tot 16.00 uur. Er gaan dan 4 toppers van 79 tot 85 onder de hamer in plaats van 2. Op de gewone markt staat die dag niemand boven de 78. Spaar je munten!', Date.parse('2026-12-07T16:00:00+01:00')],
    ['🏋️', 'Trainingskamp', 'Beantwoord ' + R.kampReeks + ' vragen op rij goed: je hele selectie krijgt een dag herstel extra. Dat kan een keer per dag.'],
    ['🎯', 'Zwakke plek', 'Bij de vragen zie je welk onderwerp vaak fout gaat. Oefen het met ' + R.zwakSet + ' vragen en verdien dubbele munten.'],
    ['🔁', 'Play-offs', 'De nummers 3 en 4 van onderen spelen na het seizoen tegen de nummers 3 en 4 van de divisie eronder. Wie wint, speelt in de hogere divisie.'],
    ['📖', 'Leesvraag in de krant', 'Onder elk verslag staat een vraag over de tekst. Lees goed: een goed antwoord levert ' + R.leesGoed + ' extra munten op, ook als je je ' + R.dagMax + ' munten voor vandaag al hebt.'],
    ['⭐', 'Man van de wedstrijd', 'Na elke wedstrijd krijgt de beste speler een cijfer. Je ziet hem in de krant en in je nieuws.'],
    ['✍️', 'Column van Toon Kraak', 'Elke week schrijft oud-trainer Toon Kraak wat hij van jouw divisie vindt.'],
    ['📸', 'Foto van de week', 'Het mooiste doelpunt van de week, vastgelegd in de krant.'],
    ['🗳️', 'Lezersvraag', 'Stem in de krant op vragen als wie er kampioen wordt. De uitslag staat in de volgende krant.'],
    ['🧭', 'Tijdlijn', 'Op de erelijst staat nu de hele geschiedenis van je club op een lijn: seizoenen, promoties, prijzen en je duurste aankoop.']].filter(function(p){ return !p[3] || nu() < p[3]; }) };
  function watIsNieuw(){
    if (ls('cb-update') === UPDATE.id || document.getElementById('cbUpdate')) return;
    var d = document.createElement('dialog');
    d.id = 'cbUpdate'; d.className = 'cb-update'; d.setAttribute('aria-labelledby', 'cbUpdateKop');
    d.innerHTML = '<p class="cb-update-sub">update</p><h2 id="cbUpdateKop">Nieuw in Clubbaas</h2><ul>' + UPDATE.punten.map(function(p){ return '<li' + (p[3] ? ' class="groot"' : '') + '><span aria-hidden="true">' + p[0] + '</span><div><b>' + esc(p[1]) + '</b><p>' + esc(p[2]) + '</p></div></li>'; }).join('') + '</ul>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-koraal" data-update="krant">Naar de krant</button><button type="button" class="cb-knop cb-rand" data-update="dicht">Sluiten</button></div>';
    document.body.appendChild(d);
    var dicht = function(){ ls('cb-update', UPDATE.id); if (d.open) d.close(); d.remove(); };
    d.addEventListener('cancel', function(){ ls('cb-update', UPDATE.id); setTimeout(function(){ d.remove(); }, 0); });
    d.addEventListener('click', function(e){
      var b = e.target.closest('[data-update]'); if (!b && e.target === d){ dicht(); return; } if (!b) return;
      dicht();
      if (b.getAttribute('data-update') === 'krant') naar('krant');
    });
    d.showModal();
    var eerste = d.querySelector('[data-update="dicht"]'); if (eerste) eerste.focus({ preventScroll: true }); d.scrollTop = 0;
  }
  function laad(){
    return api('').then(function(j){
      if (j._status === 401){ tekenInloggen(); return; }
      if (j.nieuw){ tekenNieuw(); return; }
      if (!j.club){ $('cbStart').hidden = false; $('cbStart').innerHTML = '<div class="cb-kaart cb-nieuw"><h2>Even geen verbinding</h2><p>' + esc(j.fout || 'Probeer het zo nog eens.') + '</p></div>'; $('cbInhoud').hidden = true; return; }
      club = j.club; liga = j.liga; hierStempel = (liga && liga.s) || null; hierNieuw = false; klokVerschil = (club.nu || Date.now()) - Date.now(); opst = null; tenue = null; marktLijst = null; zetGezienStart();
      volgendeOphalen = liga && liga.volgende ? liga.volgende + 90000 : 0;
      $('cbStart').hidden = true; $('cbInhoud').hidden = false;
      tekenBalk();
      var s = ls('cb-scherm'); naar(SCHERMEN.some(function(x){ return x[0] === s; }) ? s : 'huis', 'stil');
      /* de rondleiding alleen bij de eerste keer laden, niet bij elke automatische verversing */
      if (!ls('cb-rondleiding') && !laad.rond){ laad.rond = true; ls('cb-update', UPDATE.id); setTimeout(rondleiding, 600); }
      /* wie Clubbaas al kende, ziet een keer wat er nieuw is (niet midden in vragen of een wedstrijd) */
      else if (!laad.update && scherm !== 'vragen' && scherm !== 'wedstrijd'){ laad.update = true; setTimeout(watIsNieuw, 700); }
    });
  }
  var veilHaal = false, veilGehaald = 0;
  setInterval(function(){
    if (!club) return;
    var t = nu();
    /* slotfase van een veiling: elke 10 seconden de stand ophalen, zodat je een bod en een verlenging meteen ziet */
    if (scherm === 'transfers' && !veilHaal && document.visibilityState === 'visible' && t - veilGehaald > 10000 && veilLijst.some(function(v){ return !v.klaar && v.eind - t < 15 * 60000 && v.eind - t > -60000; })){
      veilHaal = true; veilGehaald = t;
      api('/markt').then(function(j){
        veilHaal = false;
        var nieuw = j.veilingen || [], sleutel = function(l){ return l.map(function(v){ return v.id + v.bod + v.eind + v.klaar + v.doorNaam; }).join(); };
        if (sleutel(nieuw) === sleutel(veilLijst) || scherm !== 'transfers') return;
        /* wat je al hebt ingetypt, blijft staan */
        var getypt = {}; veilLijst.forEach(function(v){ var el = $('cbBod_' + v.id); if (el && document.activeElement === el) getypt[v.id] = el.value; });
        veilLijst = nieuw; marktLijst = j.spelers || marktLijst; tekenTransfers();
        Object.keys(getypt).forEach(function(id){ var el = $('cbBod_' + id); if (el){ el.value = getypt[id]; el.focus(); } });
      }, function(){ veilHaal = false; });
    }
    document.querySelectorAll('[data-eind]').forEach(function(el){ el.textContent = duur(+el.getAttribute('data-eind') - t); });
    var a = $('cbAftel'); if (a && liga) a.textContent = duur(liga.volgende - t);
    var jt = $('cbJobTijd'), jb = club.jobs.filter(function(x){ return x.id === versnelJob; })[0]; if (jt && jb) jt.textContent = duur(jb.eind - t);
    /* is er een training klaar of een wedstrijd gespeeld: opnieuw ophalen (niet midden in een vraag of herhaling) */
    var klaar = club.jobs.some(function(j){ return j.eind <= t; }) || (volgendeOphalen && t > volgendeOphalen) || hierNieuw;
    var typt = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (klaar && scherm !== 'vragen' && scherm !== 'wedstrijd' && !typt && !document.querySelector('.cb-lot') && !laad.bezig){ laad.bezig = true; volgendeOphalen = 0; hierNieuw = false; laad().then(function(){ laad.bezig = false; }); }
  }, 1000);
  /* elke 30 seconden: je bent online, en de server geeft een kenmerk. Verandert dat (een wedstrijd gespeeld, de loting,
     een uitnodiging voor een oefenwedstrijd), dan haalt de pagina alles opnieuw op, zodra je niet midden in iets zit */
  var hierStempel = null, hierNieuw = false;
  function hier(){
    if (!club || document.visibilityState !== 'visible' || bordModus) return;
    api('/hier', {}).then(function(j){ if (!j || typeof j.s !== 'string' || !j.s) return; if (hierStempel !== null && j.s !== hierStempel) hierNieuw = true; hierStempel = j.s; });
  }
  setInterval(hier, 30000);
  document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible') hier(); });
  /* het bord: de wedstrijd van de ronde op het digibord, zonder club. Voor de aftrap een klok; daarna speelt de topper
     vanzelf af, en pas aan het eind zie je de uitslag. */
  var bordKerst = null, bordLotVanzelf = /[?&]loting=1/.test(location.search);
  var bordModus = /[?&]bord=1/.test(location.search), bordDiv = +((location.search.match(/[?&]div=(\d+)/) || [])[1] || 0), bordGezien = '', bordKlok = 0;
  function bordLaad(eerst){
    api('/bord' + (bordDiv ? '?div=' + bordDiv : '')).then(function(j){
      if (j._status === 401){ tekenInloggen(); return; }
      bordDiv = j.div;
      var kop = $('cbBordKop');
      bordKerst = j.kerst || null;
      if (bordKerst && bordLotVanzelf){ bordLotVanzelf = false; setTimeout(function(){ startLoting(bordKerst); }, 600); }
      kop.innerHTML = '<div><span class="cb-hand">' + (j.topper && j.topper.beker ? esc(j.topper.beker) : 'wedstrijd van de ronde') + '</span><h1>Clubbaas live</h1></div>' +
        (bordKerst ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordLot">' + bekerIcoon(18, '#F26749') + ' Loting Kerstbeker</button>' : '') +
        (j.divisies && j.divisies.length > 1 ? '<label class="cb-bord-div"><select id="cbBordDiv" aria-label="Divisie">' + j.divisies.map(function(d){ return '<option value="' + d + '"' + (d === j.div ? ' selected' : '') + '>' + C.divNaam(d) + '</option>'; }).join('') + '</select></label>' : '<span class="cb-bord-div">' + C.divNaam(j.div) + '</span>');
      var t = j.topper, sleutel = t ? t.wed.dag + '|' + t.wed.div + '|' + t.wed.m : '';
      var vers = t && Date.now() - t.t < 3 * 3600000;
      if (t && (sleutel !== bordGezien) && (vers || eerst)){
        bordGezien = sleutel; wedKeuze = { dag: t.wed.dag, div: t.wed.div, m: t.wed.m };
        $('cbBordWacht').style.display = 'none'; $('cb-wedstrijd').hidden = false; tekenWedstrijd();
      } else if (!t){
        $('cb-wedstrijd').hidden = true; $('cbBordWacht').style.display = '';
      }
      var volgende = j.volgende;
      clearInterval(bordKlok);
      bordKlok = setInterval(function(){ var r = volgende - nu(), el = $('cbBordAftel'); if (el) el.textContent = r > 0 ? duur(r) : 'nu bezig'; }, 1000);
      $('cbBordVolgende').innerHTML = 'Volgende wedstrijd: <b>' + tijdTekst(volgende) + '</b> · nog <b id="cbBordAftel">' + duur(volgende - nu()) + '</b>';
    });
  }
  if (bordModus){
    document.documentElement.classList.add('cb-bordmodus');
    club = { naam: '', nieuws: [], jobs: [], spelers: [], bekers: [] }; liga = {}; scherm = 'wedstrijd';
    $('cbStart').hidden = true; $('cbInhoud').hidden = false;
    $('cbBalk').outerHTML = '<div class="cb-bordkop" id="cbBordKop"></div><p class="cb-bordvolgende" id="cbBordVolgende"></p><div class="cb-kaart cb-bordwacht" id="cbBordWacht" style="display:none"><h2>Nog geen wedstrijd gespeeld</h2><p>Na de eerste speelronde zie je hier de wedstrijd van de ronde.</p></div>';
    $('cbTabs').hidden = true;
    document.addEventListener('change', function(e){ if (e.target.id === 'cbBordDiv'){ bordDiv = +e.target.value; bordGezien = ''; bordLaad(true); } });
    /* de loting van de Kerstbeker met de klas: met de knop, of vanzelf via ?loting=1 */
    document.addEventListener('click', function(e){ if (e.target.closest('#cbBordLot') && bordKerst) startLoting(bordKerst); });
    bordLaad(true);
    setInterval(function(){ bordLaad(false); }, 20000);
  } else laad();
})();
