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
  var VAKKEN = [['reken', 'Rekenen'], ['ned', 'Nederlands'], ['eng', 'Engels'], ['wis', 'Wiskunde'], ['ges', 'Geschiedenis'], ['aard', 'Aardrijkskunde'], ['bio', 'Biologie'], ['burg', 'Mens en maatschappij'], ['eco', 'Economie'], ['topo', 'Topografie']];
  var NIVEAUS = [[1, 'vmbo-bb'], [2, 'vmbo-kgt'], [3, 'havo'], [4, 'vwo']];
  /* de echte positie van een speler: kort (LA) en voluit (linksachter) */
  function rol(s){ return C.rolVan(s); }
  /* een speler is keeper, verdediger, middenvelder of aanvaller (zijn linie) */
  var LINIE = { KEE: 'keeper', VER: 'verdediger', MID: 'middenvelder', AAN: 'aanvaller' }, LINIEVOLG = { KEE: 0, VER: 1, MID: 2, AAN: 3 };
  function linie(s){ return (C.ROLLEN[rol(s)] || [0, s.pos || 'MID'])[1]; }
  function rolTag(s){ var l = linie(s); return '<abbr title="' + LINIE[l] + '">' + l + '</abbr>'; }
  function volg(s){ return LINIEVOLG[linie(s)]; }
  /* gele kaarten van dit seizoen en een schorsing, als kaartjes */
  /* wie niet kan spelen: geschorst of nog geblesseerd */
  function weg(s){ return !!(s && (s.geschorst || (s.blessure || 0) > nu() || (s.academie || 0) > nu())); }
  function redenUit(s){ return s.geschorst ? 'geschorst' : (s.academie || 0) > nu() ? 'op de academie' : 'geblesseerd'; }
  function kaartjes(s){
    var lg = s.legende ? ' <i class="cb-legendeteken" title="Legende">&#9733;</i>' : '';
    if ((s.blessure || 0) > nu()) lg += ' <i class="cb-blessure" title="Geblesseerd tot ' + dagKort(s.blessure) + '">+</i>';
    if ((s.academie || 0) > nu()) lg += ' <i class="cb-academieteken" title="Op de academie tot ' + dagKort(s.academie) + '">A</i>';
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
      vol && liga.open ? '<button type="button" class="cb-knop cb-oker" data-naarverkoop="1">Eerst een speler verkopen</button>' :
      '<button type="button" class="cb-knop cb-oker" data-legende="' + esc(l.id) + '"' + (te || vol ? ' disabled' : '') + '>' + (vol ? 'Selectie vol' : te ? 'Nog ' + munt(l.prijs - club.munten) + ' munten nodig' : 'Kopen · ' + munt(l.prijs)) + '</button>';
    return '<div class="cb-kaart cb-legende' + (groot ? ' groot' : '') + '"><div class="cb-rij"><h3><i class="cb-legendeteken">&#9733;</i> Legende van vandaag</h3>' + (l.verkocht ? '' : '<span class="cb-klein">nog <b data-eind="' + eind + '">' + duur(eind - nu()) + '</b></span>') + '</div>' +
      '<div class="cb-legende-wie">' + gezicht(l.naam, groot ? 54 : 40, l.pos) + '<div><b>' + esc(l.naam) + '</b><span class="cb-klein">' + LINIE[l.pos] + ' · kwaliteit ' + l.kw + '</span></div></div>' +
      (groot ? '<p class="cb-klein" style="margin:0">Elke dag is een andere legende een dag lang te koop, voor de hele liga, ook buiten de transferperiode. Wie hem het eerst koopt, heeft hem.</p>' : '') + knop +
      (vol && !l.verkocht ? '<p class="cb-klein" style="margin:0">Je selectie is vol. ' + (liga.open ? 'Verkoop een speler, dan kun je hem kopen.' : 'Verkopen kan weer als de transfermarkt open is. Een groter trainingscomplex geeft meer plekken.') + '</p>' : '') + '</div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-legende]'); if (!b || b.disabled) return;
    if (!confirm('Wil je deze legende kopen voor ' + munt(liga.legende.prijs) + ' munten?')) return;
    b.disabled = true;
    api('/legende', { id: b.getAttribute('data-legende') }).then(function(j){
      if (j.club){ club = j.club; if (j.liga){ liga = j.liga; C.zetExtra(liga.extra); } opst = null; tekenBalk(); naar(scherm, 'stil'); melding(liga.legende.naam + ' speelt nu bij jouw club!'); }
      else { melding(j.fout || 'Dat lukte niet.'); laad(); }
    });
  });
  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  function dagKort(t){ var d = new Date(t); return DAGKORT[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()].slice(0, 3); }
  function uurTekst(t){ var d = new Date(t); return d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0'); }
  function watTekst(wat){ var m = /^tr\.(\w+)$/.exec(wat); if (m){ var t = C.TRAINING.filter(function(x){ return x.id === m[1]; })[0]; return 'Training ' + (t ? t.naam.toLowerCase() : m[1]); } return wat === 'complex' ? 'Trainingscomplex' : wat === 'stadion' ? 'Stadion' : wat === 'medisch' ? 'Medische staf' : wat === 'academie' ? 'Academie' : wat; }
  /* een gezichtje met de ring van zijn plek; spelers van je eigen club dragen het clubshirt (de keeper het keepersshirt) */
  function eigenKit(naam, pos){
    if (!club || !(club.spelers || []).some(function(s){ return s.naam === naam; })) return null;
    var tn = club.tenues || C.tenues(club);
    var tg = liga && liga.tegen, uit = tg && !tg.vrij && tg.thuis === false;
    return pos === 'KEE' ? tn.keeper : uit ? tn.uit : tn.thuis;
  }
  function gezicht(naam, maat, pos, kit){
    var k = kit === false ? null : kit || eigenKit(naam, pos);
    return '<span class="cb-gz" style="--ring:' + (C.POSKLEUR[pos] || '#83A5F2') + '">' + (window.AVATAR ? (k ? C.gezichtTenue(naam, maat, k) : AVATAR.svg(naam, maat)) : '') + '</span>'; }
  function fitKleur(f){ return f >= 80 ? '#83A5F2' : f >= 60 ? '#EA9836' : '#F26749'; }
  function fitBalk(f){ return '<span class="cb-fit" title="fit ' + f + '%"><i style="width:' + f + '%;background:' + fitKleur(f) + '"></i></span>'; }
  function logo(c, maat, label){ return C.logoSvg(c.logo, c.k1, c.k2, maat, label ? esc(label) : '', c.vorm, c.letters); }
  function speler(id){ return club.spelers.filter(function(s){ return s.id === id; })[0] || null; }
  function selectieFit(){ var b = club.basis.map(speler).filter(Boolean); return b.length ? Math.round(b.reduce(function(a, s){ return a + s.fit; }, 0) / b.length) : 100; }

  /* ---------- tabbladen: vijf hoofdplekken; Team, Competitie en Club hebben een tweede rij ---------- */
  var SCHERMEN = [['huis', 'Clubhuis'], ['vragen', 'Vragen'], ['opstelling', 'Opstelling'], ['transfers', 'Transfers'], ['stand', 'Stand'], ['wedstrijd', 'Wedstrijd'], ['beker', 'Beker'], ['krant', 'Krant'], ['erelijst', 'Erelijst'], ['club', 'Tenue en logo']];
  var GROEPEN = [['huis', 'Clubhuis', ['huis']], ['vragen', 'Vragen', ['vragen']], ['team', 'Team', ['opstelling', 'transfers']], ['competitie', 'Competitie', ['stand', 'wedstrijd', 'beker']], ['vereniging', 'Club', ['krant', 'erelijst', 'club']]];
  function groepVan(s){ return GROEPEN.filter(function(g){ return g[2].indexOf(s) >= 0; })[0] || GROEPEN[0]; }
  function schermNaam(s){ return (SCHERMEN.filter(function(x){ return x[0] === s; })[0] || ['', ''])[1]; }
  /* hoe fit een speler bij de volgende aftrap is (hij herstelt elk uur een beetje) */
  function fitAftrap(s){ var t = (liga && liga.volgende) || C.volgendeWedstrijd(nu()); return Math.min(100, Math.round((s.fit || 0) + Math.max(0, t - nu()) / 3600000 * R.herstel)); }
  /* problemen in de basis: geschorst of erg moe bij de aftrap */
  function basisZorgen(){
    var b = (club.basis || []).map(speler).filter(Boolean);
    return { geschorst: b.filter(function(s){ return weg(s); }), moe: b.filter(function(s){ return !weg(s) && fitAftrap(s) < 50; }) };
  }
  /* ---------- een melding bij een tab: waarom je daar moet kijken (leeg: niets) ---------- */
  function lsGetal(k){ return +(ls(k) || 0); }
  function tabStip(s){
    if (!club || !club.nieuws) return '';
    var l = liga || {};
    if (s === 'vragen') return (club.dag || 0) < R.dagMinimum ? 'munten te halen' : '';
    if (s === 'opstelling'){ var z = basisZorgen(); return z.geschorst.length ? (z.geschorst[0].geschorst ? 'geschorste speler' : 'geblesseerde speler') : z.moe.length ? 'moe in de basis' : ''; }
    if (s === 'wedstrijd') return spoiler('competitie') || spoiler('beker') ? 'nieuwe wedstrijd' : '';
    if (s === 'stand') return l.voorspel && l.voorspel.wedstrijden.length && !l.voorspel.wedstrijden.some(function(w){ return w.k; }) ? 'voorspellen' : '';
    if (s === 'krant') return (l.krant || [])[0] && l.krant[0].t > lsGetal('cb-krant-t') ? 'nieuwe krant' : '';
    if (s === 'transfers') return l.vs && l.vs.in > 1 ? l.vs.in + ' biedingen' : club.bod || (l.vs && l.vs.in) ? 'bod op je speler' : l.vs && l.vs.tegen ? (l.vs.tegen > 1 ? l.vs.tegen + ' tegenbiedingen' : 'tegenbod') : veilLijst.some(function(v){ return !v.klaar && v.jijBood && !v.jij; }) ? 'overboden' : club.nieuws.some(function(n){ return (n.s === 'overboden' || n.s === 'veiling' || n.s === 'veilvol') && n.t > lsGetal('cb-tr-t'); }) ? 'veilingnieuws' : '';
    if (s === 'beker'){ var b = l.beker; return b && b.ik && b.ik.tegen && b.volgende && b.volgende - nu() < 864e5 && lsGetal('cb-bk-t') < b.volgende - 864e5 ? 'bekerwedstrijd' : ''; }
    return '';
  }
  /* iconen voor de tabbalk onderaan op de telefoon */
  var TABICOON = {
    huis: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z"/>',
    vragen: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
    team: '<path d="M8.5 4 4 6.5l1.6 4 2.2-.9V20h8.4V9.6l2.2.9 1.6-4L15.5 4c-.6 1.6-1.9 2.5-3.5 2.5S9.1 5.6 8.5 4z"/>',
    competitie: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4"/>',
    vereniging: '<path d="M12 3.5 19 6v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z"/>'
  };
  function tabs(){
    var g = groepVan(scherm);
    $('cbTabs').innerHTML = GROEPEN.map(function(x){
      var redenen = x[0] === g[0] ? [] : x[2].map(tabStip).filter(Boolean);
      return '<button type="button" role="tab" data-g="' + x[0] + '" aria-selected="' + (x[0] === g[0]) + '">' + (TABICOON[x[0]] ? '<svg class="cb-tabicoon" viewBox="0 0 24 24" aria-hidden="true">' + TABICOON[x[0]] + '</svg>' : '') + '<span class="cb-tabnaam">' + x[1] + '</span>' +
        (redenen.length ? '<i class="cb-tabreden">' + esc(redenen[0]) + (redenen.length > 1 ? ' +' + (redenen.length - 1) : '') + '</i>' : '') + '</button>';
    }).join('');
    var sub = $('cbSub');
    sub.hidden = g[2].length < 2;
    sub.innerHTML = g[2].length < 2 ? '' : g[2].map(function(s){
      var reden = s === scherm ? '' : tabStip(s);
      return '<button type="button" role="tab" data-s="' + s + '" aria-selected="' + (s === scherm) + '">' + schermNaam(s) + (reden ? '<i class="cb-tabreden">' + esc(reden) + '</i>' : '') + '</button>';
    }).join('');
  }
  function tabsInBeeld(sec){
    [$('cbTabs'), $('cbSub')].forEach(function(nav){
      var a = nav.querySelector('[aria-selected="true"]');
      if (a && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += (a.getBoundingClientRect().left - nav.getBoundingClientRect().left) - (nav.clientWidth - a.offsetWidth) / 2;
    });
    var nav = $('cbTabs'), s = $(sec), onder = getComputedStyle(nav).position === 'fixed'; if (s && !onder && s.getBoundingClientRect().top < nav.offsetHeight) window.scrollTo(0, window.scrollY + s.getBoundingClientRect().top - nav.offsetHeight - 10);
  }
  function naar(s, extra){
    if (!SCHERMEN.some(function(x){ return x[0] === s; })) s = 'huis';
    if (s !== 'krant'){ stopVoorlezen(); woordDicht(); }
    scherm = s; ls('cb-scherm', s); ls('cb-sub-' + groepVan(s)[0], s);
    if (!club) return;   /* nog geen club geladen (of nog geen club gemaakt): niets te tekenen */
    if (s === 'krant') ls('cb-krant-t', String(Date.now()));
    if (s === 'opstelling') startZet('opst');
    if (s === 'transfers') ls('cb-tr-t', String(Date.now()));
    if (s === 'beker') ls('cb-bk-t', String(Date.now()));
    if (s !== 'wedstrijd') stopWedstrijd();
    tabs();
    SCHERMEN.forEach(function(x){ var el = $('cb-' + x[0]); if (el) el.hidden = x[0] !== s; });
    ({ huis: tekenHuis, vragen: tekenVragen, opstelling: tekenOpstelling, wedstrijd: tekenWedstrijd, stand: tekenStand, krant: tekenKrant, beker: tekenBeker, erelijst: tekenErelijst, transfers: tekenTransfers, club: tekenClub })[s](extra);
    tabsInBeeld('cb-' + s);
    var kop = $('cb-' + s) && $('cb-' + s).querySelector('h2'); if (kop && extra !== 'stil'){ kop.setAttribute('tabindex', '-1'); kop.focus({ preventScroll: true }); }
  }
  /* een hoofdtab: eerst het onderdeel waar iets te doen is, anders waar je de vorige keer was */
  function naarGroep(id){
    var g = GROEPEN.filter(function(x){ return x[0] === id; })[0]; if (!g) return;
    var bezig = g[2].filter(function(s){ return tabStip(s); })[0], vorig = ls('cb-sub-' + id);
    naar(bezig || (g[2].indexOf(vorig) >= 0 ? vorig : g[2][0]));
  }
  $('cbTabs').addEventListener('click', function(e){ var b = e.target.closest('[data-g]'); if (b) naarGroep(b.getAttribute('data-g')); });
  $('cbSub').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if (b) naar(b.getAttribute('data-s')); });
  $('cbTabs').addEventListener('keydown', function(e){
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var g = groepVan(scherm), i = GROEPEN.indexOf(g), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + GROEPEN.length) % GROEPEN.length;
    naarGroep(GROEPEN[j][0]); $('cbTabs').querySelector('[data-g="' + GROEPEN[j][0] + '"]').focus();
  });
  $('cbSub').addEventListener('keydown', function(e){
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var l = groepVan(scherm)[2], i = l.indexOf(scherm), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length;
    naar(l[j]); $('cbSub').querySelector('[data-s="' + l[j] + '"]').focus();
  });
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-naar]'); if (b) naar(b.getAttribute('data-naar'), b.getAttribute('data-job') || undefined); });

  /* ---------- de balk bovenaan: je club, je munten en waar je bent in het seizoen ---------- */
  function tekenBalk(){
    var l = liga || {}, ronde = Math.min(l.ronde || 0, rondes()), pct = Math.round(100 * ronde / Math.max(1, rondes()));
    $('cbBalk').innerHTML =
      '<div class="cb-club">' + metSterren(logo(club, 40), titelsVan(club), 11) + '<div><span class="cb-hand">jouw club</span><b>' + esc(club.naam) + '</b></div></div>' +
      '<button type="button" class="cb-tel cb-munt" data-uitleg="munten" title="Zo verdien en besteed je munten"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#EA9836"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0B1029" stroke-width="2"/></svg><div><b>' + munt(club.munten) + '</b><span>munten</span></div></button>' +
      '<button type="button" class="cb-tel cb-seizoenchip" data-uitleg="seizoen" title="De kalender van dit seizoen"><div><span>Seizoen ' + (l.seizoen || 1) + (l.vakantie ? ' · vakantie' : '') + '</span><b>Ronde ' + ronde + ' van ' + rondes() + '</b></div><div class="cb-meter" aria-hidden="true"><i style="width:' + pct + '%;background:#F26749"></i></div></button>' +
      (club.cadeau && !club.cadeau.open ? '<button type="button" class="cb-tel cb-pakje" data-cadeau title="Het kerstcadeau van vandaag ligt nog klaar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v10H4z" fill="#F26749" stroke="#14224C" stroke-width="1.4" stroke-linejoin="round"/><path d="M3 6.5h18V10H3z" fill="#F26749" stroke="#14224C" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 6.5V20M12 6.5C10 6.5 8 5.5 8 4s2.5-.5 4 2.5C13.5 3.5 16 2.5 16 4s-2 2.5-4 2.5z" fill="none" stroke="#F2D649" stroke-width="1.6" stroke-linejoin="round"/></svg><div><b>Cadeau</b><span>pak uit</span></div></button>' : '') +
      '<button type="button" class="cb-knop cb-rand cb-smal cb-hulpknop" data-uitleg="munten"><span aria-hidden="true">?</span> Zo werkt het</button>';
  }

  /* ---------- clubhuis ---------- */
  function pips(n, max){ var s = ''; for (var i = 1; i <= 10; i++) s += '<i class="' + (i <= n ? 'aan' : i <= max ? '' : 'dicht') + '"></i>'; return '<span class="cb-pips" aria-label="niveau ' + n + ' van 10">' + s + '</span>'; }
  /* (v604) de academie: een speler gaat een week weg en komt beter terug; het niveau bepaalt tot welke kwaliteit */
  function academieKaart(t){
    var n = t.academie || 1, naar = n + 1, tot = R.academieTot[n], plekken = R.academiePlekken(n), bezet = (t.spelers || []).filter(function(s){ return (s.academie || 0) > nu(); });
    var knop = naar > R.academieMax ? '' : '<button type="button" class="cb-knop cb-oker" data-up="academie"' + (t.munten < R.academie(naar).munten ? ' disabled title="Niet genoeg munten"' : '') + '>Niveau ' + naar + ' · ' + munt(R.academie(naar).munten) + ' munten</button>';
    var midden = bezet.map(function(bezig){
      var dagen = Math.max(1, Math.round((bezig.academie - nu()) / 864e5));
      return '<div class="cb-acbezig"><span><b>' + esc(bezig.naam) + '</b> traint op de academie. Hij is terug op ' + dagKort(bezig.academie) + ' (nog ' + dagen + (dagen === 1 ? ' dag' : ' dagen') + ') en is dan ' + Math.min(99, bezig.kw + R.academiePlus) + ' in plaats van ' + bezig.kw + '.</span>' +
        '<button type="button" class="cb-link" data-acterug="' + esc(bezig.id) + '">Eerder terughalen</button></div>';
    }).join('');
    if (bezet.length < plekken){
      var kan = (t.spelers || []).filter(function(s){ return !s.huur && !((s.blessure || 0) > nu()) && !((s.academie || 0) > nu()) && s.kw < 99; }).sort(function(a, b){ return b.kw - a.kw; });
      var mag = kan.filter(function(s){ return s.kw <= tot; });
      midden += mag.length ? '<div class="cb-ackies"><label for="cbAcSpeler">' + (bezet.length ? 'Wie stuur je erbij?' : 'Wie stuur je?') + '</label><select id="cbAcSpeler">' + mag.map(function(s){ return '<option value="' + esc(s.id) + '">' + esc(s.naam) + ' · ' + esc(C.rolVan(s)) + ' · ' + s.kw + ' wordt ' + Math.min(99, s.kw + R.academiePlus) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="cb-knop cb-koraal" id="cbAcStuur"' + (t.munten < R.academiePrijs ? ' disabled title="Niet genoeg munten"' : '') + '>Stuur ' + R.academieDagen + ' dagen · ' + R.academiePrijs + ' munten</button></div>' :
        '<p class="cb-klein" style="margin:0">Al je spelers zijn beter dan ' + tot + '. Bouw je academie uit om ze te trainen.</p>';
    }
    return '<div class="cb-kaart cb-bouwkaart cb-academie"><div class="cb-rij"><h3>Academie</h3><span class="cb-klein">niveau ' + n + ' van ' + R.academieMax + '</span></div><div class="cb-stadionplaat">' + window.CBTEKEN.academieSvg(n, t) + '</div>' +
      '<p class="cb-medtekst">Je hebt ' + R.academieNaam(n) + '. Stuur een speler tot kwaliteit ' + tot + ' weg: hij is ' + R.academieDagen + ' dagen niet beschikbaar en komt ' + R.academiePlus + ' beter terug. ' + (plekken > 1 ? 'Er kunnen ' + plekken + ' spelers tegelijk heen.' : 'Er kan een speler tegelijk heen.') + '</p>' + midden +
      '<span class="cb-klein">' + (naar <= R.academieMax ? 'Niveau ' + naar + ': ' + R.academieNaam(naar) + ', voor spelers tot kwaliteit ' + R.academieTot[naar] + (R.academiePlekken(naar) > plekken ? ' en plek voor ' + R.academiePlekken(naar) + ' spelers tegelijk' : '') + '. Meteen geregeld, je hoeft niet te wachten.' : 'Je academie is compleet.') + '</span>' + knop + '</div>';
  }
  document.addEventListener('click', function(e){
    var st = e.target.closest('#cbAcStuur'), tr = e.target.closest('[data-acterug]'); if (!st && !tr) return;
    var b = st || tr; if (b.disabled) return;
    if (tr && !window.confirm('Haal je hem nu terug? Dan wordt hij niet beter en krijg je de munten niet terug.')) return;
    var sel = document.getElementById('cbAcSpeler'); b.disabled = true;
    api('/academie', st ? { id: sel && sel.value } : { id: tr.getAttribute('data-acterug'), terug: true }).then(function(j){ if (j.club){ club = j.club; tekenBalk(); tekenHuis(); melding(st ? 'Hij is vertrokken naar de academie.' : 'Hij is terug bij de selectie.'); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
  });
  /* de medische staf: meteen ingehuurd, dus geen bouwtijd */
  function medischKaart(t){
    var n = t.medisch || 1, naar = n + 1, extra = function(m){ return Math.round((R.medischHerstel[m] - 1) * 100); };
    var knop = naar > R.medischMax ? '' : '<button type="button" class="cb-knop cb-oker" data-up="medisch"' + (t.munten < R.medisch(naar).munten ? ' disabled title="Niet genoeg munten"' : '') + '>Niveau ' + naar + ' · ' + munt(R.medisch(naar).munten) + ' munten</button>';
    return '<div class="cb-kaart cb-bouwkaart cb-medisch"><div class="cb-rij"><h3>Medische staf</h3><span class="cb-klein">niveau ' + n + ' van ' + R.medischMax + '</span></div><div class="cb-stadionplaat">' + window.CBTEKEN.medischSvg(n, t) + '</div>' +
      '<p class="cb-medtekst">Je hebt ' + R.medischNaam(n) + '. ' + (n > 1 ? 'Je spelers herstellen ' + extra(n) + '% sneller hun fitheid en blessures duren ' + Math.round((1 - R.medischBlessure[n]) * 100) + '% korter.' : 'Je spelers herstellen in het gewone tempo.') + '</p>' +
      '<span class="cb-klein">' + (naar <= R.medischMax ? 'Niveau ' + naar + ': ' + R.medischNaam(naar) + ', ' + extra(naar) + '% sneller herstel en ' + Math.round((1 - R.medischBlessure[naar]) * 100) + '% kortere blessures. Meteen geregeld, je hoeft niet te wachten.' : 'Je medische staf is compleet.') + '</span>' + knop + '</div>';
  }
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
  /* de tekeningen (stadion, trainingsstations, prijzenkast, scout, complex) staan in clubbaas-teken.js */
  var TK = window.CBTEKEN, stadionSvg = TK.stadionSvg, stationSvg = TK.stationSvg, vitrineSvg = TK.vitrineSvg, scoutSvg = TK.scoutSvg, complexSvg = TK.complexSvg;
  function prijzen(){
    var uit = [];
    (club.bekers || []).forEach(function(x){ var p = PRIJS[x.soort || 'klassen'] || PRIJS.klassen; uit.push({ vorm: 'beker', kleur: x.plek ? PLEKKLEUR[x.plek] : '#D4A93A', titel: p[0] + (x.soort === 'super' ? '' : ' ' + (x.nr || '')) + (x.plek ? (x.plek === 2 ? ', tweede' : ', derde') : ', gewonnen') }); });
    (club.geschiedenis || []).forEach(function(g){ if (g.plek >= 1 && g.plek <= 3) uit.push({ vorm: g.plek === 1 ? 'schaal' : 'medaille', kleur: g.plek === 1 ? '#D4A93A' : PLEKKLEUR[g.plek], titel: (g.plek === 1 ? 'Kampioen' : g.plek === 2 ? 'Tweede' : 'Derde') + ' in seizoen ' + g.seizoen + (g.div ? ', ' + C.divNaam(g.div) : '') }); });
    return uit;
  }
  /* 3. de scoutkamer: een bureau met een map, dan een laptop, een tactiekbord, schermen en een wereldkaart */
  function titelsVan(c){ return c && c.titels != null ? c.titels : ((c && c.bekers) || []).filter(function(x){ return !x.plek; }).length + ((c && c.geschiedenis) || []).filter(function(g){ return g.plek === 1; }).length; }
  function metSterren(html, n, maat){
    n = Math.min(5, n || 0); if (!n) return html;
    var st = ''; for (var i = 0; i < n; i++) st += '<svg viewBox="0 0 10 10" width="' + maat + '" height="' + maat + '" aria-hidden="true"><path d="M5 .5l1.4 2.9 3.1.4-2.3 2.2.6 3.1L5 7.6 2.2 9.1l.6-3.1L.5 3.8l3.1-.4z" fill="#D4A93A"/></svg>';
    return '<span class="cb-metster" title="' + n + (n === 1 ? ' titel' : ' titels') + '"><span class="cb-sterren">' + st + '</span>' + html + '</span>';
  }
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
    if (n.s === 'oefen') return '<li>Je oefenwedstrijd tegen ' + esc(n.tegen) + ' is gespeeld. <button type="button" class="cb-link" data-kijk="' + (n.sl ? 'oefen:' + esc(n.sl) : 'oefen') + '">Kijken</button></li>';
    return '<li>' + (n.s === 'beker' ? (n.playoff ? 'De ' + esc(n.rondeNaam.charAt(0).toLowerCase() + n.rondeNaam.slice(1)) : n.supercup ? 'De Supercup' : (n.kerst ? 'Kerstbeker, ' : 'Klassenbeker, ') + esc(n.rondeNaam)) : n.s === 'vrij' ? 'Vriendschappelijk in ronde ' + n.ronde : 'Speelronde ' + n.ronde) + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ' is gespeeld. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(n)) + '">Kijk hoe het afliep</button></li>';
  }
  function nieuwsRegel(n){
    if (ongezien(n)) return nietGezienRegel(n);
    if (n.s === 'wedstrijd') return '<li>' + (n.derby ? '<b class="cb-derbyteken">Derby</b> ' : '') + (n.u === 'w' ? 'Gewonnen' : n.u === 'g' ? 'Gelijk' : 'Verloren') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ': ' + (n.thuis ? n.voor + '-' + n.tegenGoals : n.tegenGoals + '-' + n.voor) + '.' + (n.mvdw ? ' Man van de wedstrijd: ' + esc(n.mvdw.naam) + ' (' + esc(n.mvdw.club) + ', ' + String(n.mvdw.cijfer).replace('.', ',') + ').' : '') + ' +' + n.munten + ' munten' + (n.underdog ? ', waarvan ' + n.underdog + ' underdogbonus omdat de tegenstander sterker was' : '') + '. <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|' + n.div + '|' + n.m + '">Terugkijken</button></li>';
    if (n.s === 'vrij') return '<li>Vrij in ronde ' + n.ronde + ': vriendschappelijk tegen ' + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + ' (telt niet mee). +' + n.munten + ' munten. <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|' + n.div + '|' + n.m + '">Terugkijken</button></li>';
    if (n.s === 'beker' && n.troost) return '<li>' + (n.kerst ? 'Kerstbeker' : 'Klassenbeker') + ', troostfinale: ' + (n.walk ? 'derde zonder te spelen' : (n.door ? 'gewonnen, je wordt derde' : 'verloren, je wordt vierde') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.plek === 3 ? ' Brons in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'beker' && n.playoff) return '<li>' + esc(n.rondeNaam) + ': ' + (n.walk ? 'gewonnen zonder te spelen' : (n.door ? 'gewonnen' : 'verloren') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.divNaar ? ' Volgend seizoen speel je in de ' + esc(C.divNaam(n.divNaar)) + '.' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'beker' && (n.kerst || n.supercup)) return '<li>' + (n.supercup ? 'Supercup' : 'Kerstbeker, ' + esc(n.rondeNaam)) + ': ' + (n.walk ? 'door zonder te spelen' : (n.u === 'w' ? (n.poule ? 'gewonnen' : 'gewonnen, door') : n.u === 'g' ? 'gelijk' : n.poule ? 'verloren' : 'verloren, eruit') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.winnaar ? (n.supercup ? ' Jij wint de Supercup!' : ' Je wint de Kerstbeker!') : n.plek === 2 ? ' Je wordt tweede: zilver in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'leesterug') return '<li>Alsnog uitbetaald: +' + munt(n.munten) + ' munten voor ' + n.n + (n.n === 1 ? ' goede leesvraag' : ' goede leesvragen') + ' in de krant. Leesvragen tellen niet meer mee voor je dagmaximum.</li>';
    if (n.s === 'kamp') return '<li>Trainingskamp: door ' + R.kampReeks + ' goede antwoorden op rij kreeg je hele selectie +' + n.fit + ' fitheid.</li>';
    if (n.s === 'start') return '<li>Je hebt de eerste stappen gedaan: ' + munt(n.munten) + ' munten voor je club.</li>';
    if (n.s === 'kerstcadeau') return n.titel ? '<li>Kerstcadeau: ' + esc(n.titel.charAt(0).toLowerCase() + n.titel.slice(1)) + '. ' + (n.naam ? esc(n.naam) + ' ging van ' + n.van + ' naar ' + n.naar + '.' : esc(n.tekst || '')) + '</li>' : '<li>Je hebt een kerstcadeau uitgepakt.</li>';
    if (n.s === 'tuneterug') return '<li>De goaltunes zijn uit het spel gehaald. Voor ' + (n.n === 1 ? 'je goaltune' : 'je ' + n.n + ' goaltunes') + ' kreeg je ' + munt(n.munten) + ' munten terug.</li>';
    if (n.s === 'gift') return '<li>Cadeau van de beheerder: ' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'prestatie') return '<li><i class="cb-legendeteken">&#9733;</i> Prestatie behaald: <b>' + esc(n.naam) + '</b>.</li>';
    if (n.s === 'svw') return '<li><i class="cb-legendeteken">&#9733;</i> ' + esc(n.naam) + ' is de speler van de week van je divisie (' + n.g + (n.g === 1 ? ' goal' : ' goals') + ', ' + n.a + (n.a === 1 ? ' assist' : ' assists') + '). Dat staat nu in je prijzenkast.</li>';
    if (n.s === 'voorspeld') return '<li>Voorspellingen ronde ' + n.ronde + ': ' + n.goed + ' van de ' + n.van + ' goed. +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'jeugd') return '<li>Uit je jeugdopleiding: ' + n.namen.map(esc).join(' en ') + ' ' + (n.namen.length === 1 ? 'komt' : 'komen') + ' bij de selectie. Laat ze spelen en beantwoord vragen goed, dan worden ze beter.</li>';
    if (n.s === 'inhaal') return '<li>Inhaalgroei: door je goede antwoorden groeit ' + esc(n.naam) + ' naar kwaliteit ' + n.kw + '.</li>';
    if (n.s === 'talent') return '<li>' + (n.vraag ? 'Door je goede antwoorden groeit talent ' : 'Talent ') + esc(n.naam) + (n.klaar ? ' is uitgegroeid tot kwaliteit ' + n.kw + '.' : ' groeit: nu kwaliteit ' + n.kw + '.') + '</li>';
    if (n.s === 'aanvul') return '<li>Aangevuld: je krijgt ' + munt(n.munten) + ' munten, omdat je ' + (n.dagen === 1 ? 'een dag' : n.dagen + ' dagen') + ' minder dan ' + R.dagMinimum + ' munten verdiende met vragen. Zo raak je niet ver achter.</li>';
    if (n.s === 'overboden') return '<li>Overboden: ' + esc(n.door || 'een andere club') + ' biedt meer voor ' + esc(n.naam) + '. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'veiling') return '<li>Veiling gewonnen: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten. Hij staat in je selectie.</li>';
    if (n.s === 'veilvol') return '<li>Je won de veiling om ' + esc(n.naam) + ', maar je selectie was vol. Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'beker') return '<li>Klassenbeker, ' + esc(n.rondeNaam) + ': ' + (n.walk ? 'door zonder te spelen' : (n.door ? 'door' : 'uitgeschakeld') + ' ' + (n.thuis ? 'thuis tegen ' : 'uit bij ') + esc(n.tegen) + ', ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : '')) + '.' + (n.winnaar ? ' Je wint de Klassenbeker!' : n.plek === 2 ? ' Je wordt tweede: zilver in je prijzenkast!' : '') + ' +' + n.munten + ' munten.' + (n.walk ? '' : ' <button type="button" class="cb-link" data-kijk="' + esc(n.dag) + '|0|' + n.m + '">Terugkijken</button>') + '</li>';
    if (n.s === 'oefen') return '<li>Oefenwedstrijd tegen ' + esc(n.tegen) + ': ' + n.voor + '-' + n.tegenGoals + (n.pens ? ' (' + n.pens[0] + '-' + n.pens[1] + ' na strafschoppen)' : n.verl ? ' (na verlenging)' : '') + ' (telt niet mee). <button type="button" class="cb-link" data-kijk="' + (n.sl ? 'oefen:' + esc(n.sl) : 'oefen') + '">Terugkijken</button></li>';
    if (n.s === 'blessure') return '<li><i class="cb-blessure">+</i> ' + esc(n.naam) + ' is geblesseerd geraakt en is ' + n.dagen + (n.dagen === 1 ? ' dag' : ' dagen') + ' uit de roulatie, tot ' + dagKort(n.tot) + '.' + (club && (club.medisch || 1) > 1 ? ' Dankzij je medische staf korter.' : '') + '</li>';
    if (n.s === 'schorsing') return '<li><i class="cb-kaartje' + (n.rood ? ' rood' : '') + '"></i> ' + esc(n.naam) + (n.rood ? ' kreeg rood' : ' heeft ' + R.geelSchorsing + ' gele kaarten') + ' en is de volgende competitiewedstrijd geschorst.</li>';
    if (n.s === 'legende') return '<li><i class="cb-legendeteken">&#9733;</i> Legende gekocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    if (n.s === 'naamvast') return '<li>Je docent heeft je clubnaam veranderd in ' + esc(n.naam) + ' (eerst ' + esc(n.oud) + ').' + (n.vast === false ? '' : ' Deze naam staat vast.') + '</li>';
    if (n.s === 'beheer') return '<li>Je docent heeft de teksten van je club aangepast, zoals je stadionnaam, sponsor of rugnaam.</li>';
    if (n.s === 'naam') return '<li>Je club heet voortaan ' + esc(n.naam) + ' (eerst ' + esc(n.oud) + ').</li>';
    if (n.s === 'academie') return '<li><i class="cb-academieteken">A</i> ' + esc(n.naam) + ' is terug van de academie en is beter geworden: van ' + n.van + ' naar ' + n.kw + '.</li>';
    if (n.s === 'academieheen') return '<li><i class="cb-academieteken">A</i> ' + esc(n.naam) + ' is naar de academie. Hij is terug op ' + dagKort(n.tot) + '.</li>';
    if (n.s === 'academieterug') return '<li><i class="cb-academieteken">A</i> Je hebt ' + esc(n.naam) + ' eerder teruggehaald van de academie. Hij is niet beter geworden.</li>';
    if (n.s === 'klaar') return '<li>Klaar: ' + esc(watTekst(n.wat)) + ' is nu niveau ' + n.naar + '.</li>';
    if (n.s === 'koop') return '<li>Gekocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    if (n.s === 'overgenomen') return '<li>Gekocht van ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten. Hij staat in je selectie.</li>';
    if (n.s === 'gehuurd') return '<li>Gehuurd van ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten. Hij speelt bij jou tot ' + dagKort(n.tot) + '.</li>';
    if (n.s === 'vsverkocht') return '<li>Verkocht aan ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten.</li>';
    if (n.s === 'verhuurd') return '<li>Verhuurd aan ' + esc(n.club) + ': ' + esc(n.naam) + ' voor ' + munt(n.bedrag) + ' munten' + (n.tot ? '. Hij komt terug op ' + dagKort(n.tot) : '') + '.</li>';
    if (n.s === 'vsterug') return '<li>' + (n.reden === 'nee' ? esc(n.club) + ' wil ' + esc(n.naam) + ' niet kwijt.' : n.reden === 'markt' ? 'De transfermarkt is dicht: je voorstel voor ' + esc(n.naam) + ' gaat niet door.' : n.reden === 'weg' ? esc(n.naam) + ' speelt niet meer bij ' + esc(n.club) + '.' : esc(n.club) + ' antwoordde niet op je voorstel voor ' + esc(n.naam) + '.') + (n.reden === 'nee' && n.zin ? ' "' + esc(n.zin) + '"' : '') + ' Je ' + munt(n.bedrag) + ' munten zijn terug.</li>';
    if (n.s === 'huurklaar') return '<li>' + (n.eerder ? 'Je stuurde ' + esc(n.naam) + ' eerder terug naar ' + esc(n.club) + '.' : 'De huur is voorbij: ' + esc(n.naam) + ' gaat terug naar ' + esc(n.club) + '.') + '</li>';
    if (n.s === 'huurterug') return '<li>' + esc(n.naam) + (n.eerder ? ' is eerder terug: ' + esc(n.club) + ' stuurde hem terug voor de huur voorbij was.' : ' is terug van zijn huurperiode bij ' + esc(n.club) + '.') + '</li>';
    if (n.s === 'weekdoel') return '<li>Weekdoel gehaald: ' + R.weekDoelN + ' goede antwoorden bij ' + esc(vakNaam(n.vak).toLowerCase()) + '. +' + munt(n.munten) + ' munten.</li>';
    if (n.s === 'derbybeker') return '<li>' + (n.kwijt ? 'De Derbybeker gaat naar ' + esc(n.naam) + '. Win de volgende derby om hem terug te halen.' : 'Je pakt de Derbybeker van ' + esc(n.naam) + ': +' + munt(n.munten) + ' munten.') + '</li>';
    if (n.s === 'doel'){ var dd = C.doel(n.k); return dd ? '<li>Seizoensdoel ' + esc(dd[1].toLowerCase()) + (n.ok ? ' gehaald: +' + munt(n.munten) + ' munten.' : ' niet gehaald: je eindigde ' + n.plek + 'e.') + '</li>' : ''; }
    if (n.s === 'verkoop') return '<li>Verkocht: ' + esc(n.naam) + ' voor ' + munt(n.prijs) + ' munten.</li>';
    return '';
  }
  /* ---------- de Klassenbeker ---------- */
  function bekerIcoon(maat, kleur){ return '<svg viewBox="0 0 24 24" width="' + maat + '" height="' + maat + '" aria-hidden="true"><path d="M7 3h10v4a5 5 0 0 1-10 0z" fill="' + (kleur || '#EA9836') + '"/><path d="M7 5H4v1a3 3 0 0 0 3 3M17 5h3v1a3 3 0 0 1-3 3" fill="none" stroke="' + (kleur || '#EA9836') + '" stroke-width="1.6"/><path d="M11 12h2v4h-2z" fill="' + (kleur || '#EA9836') + '"/><path d="M8 17h8v3H8z" fill="' + (kleur || '#EA9836') + '"/></svg>'; }
  /* de grote beker voor de loting: goud met glans, oren, een ster op de kelk, een voet met plaatje en fonkels eromheen */
  var bekerNr = 0;
  function bekerGroot(maat){
    var id = 'cbbk' + (++bekerNr), ster = function(x, y, r, k){ return '<path class="cb-fonkel' + (k || '') + '" d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'z" fill="#FBF6F1"/>'; };
    return '<svg class="cb-bekergroot" viewBox="0 0 140 150" width="' + maat + '" height="' + Math.round(maat * 150 / 140) + '" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'a" x1="0" x2="1"><stop offset="0" stop-color="#A8761F"/><stop offset=".28" stop-color="#F2D649"/><stop offset=".46" stop-color="#FFF3B8"/><stop offset=".68" stop-color="#D4A93A"/><stop offset="1" stop-color="#8F6418"/></linearGradient>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8F6418"/><stop offset="1" stop-color="#D4A93A"/></linearGradient></defs>' +
      '<path d="M38 30C10 28 10 66 46 70M102 30c28-2 28 36-8 40" fill="none" stroke="url(#' + id + 'a)" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M36 20h68c0 40-12 62-34 67-22-5-34-27-34-67z" fill="url(#' + id + 'a)" stroke="#8F6418" stroke-width="1.5"/>' +
      '<ellipse cx="70" cy="20" rx="34" ry="7" fill="url(#' + id + 'b)" stroke="#FFF3B8" stroke-width="2"/>' +
      '<path d="M45 28c1 24 7 40 17 50" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".45"/>' +
      '<path d="M70 34l5.3 10.7 11.8 1.7-8.5 8.3 2 11.8L70 61l-10.6 5.5 2-11.8-8.5-8.3 11.8-1.7z" fill="#FBF6F1" stroke="#A8761F" stroke-width="1.2"/>' +
      '<path d="M63 86h14l2 16H61z" fill="url(#' + id + 'a)"/><ellipse cx="70" cy="95" rx="13" ry="4.5" fill="url(#' + id + 'a)" stroke="#8F6418" stroke-width="1"/>' +
      '<path d="M50 102h40l7 14H43z" fill="url(#' + id + 'a)" stroke="#8F6418" stroke-width="1.2"/>' +
      '<rect x="34" y="116" width="72" height="22" rx="4" fill="#14224C" stroke="#D4A93A" stroke-width="2"/><rect x="52" y="122" width="36" height="10" rx="2" fill="url(#' + id + 'a)"/>' +
      ster(18, 16, 9) + ster(124, 50, 7, ' b') + ster(112, 8, 5, ' c') + ster(22, 92, 5, ' b') + '</svg>';
  }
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
      return '<li><b>Seizoen ' + x.seizoen + (x.plek === 1 ? ' · kampioen' : '') + ' <button type="button" class="cb-link" data-szov="' + x.seizoen + '">overzicht</button></b><span>' + C.divNaam(x.div) + ': ' + x.plek + 'e van ' + x.van + ' met ' + x.p + ' punten (' + x.w + '-' + x.g + '-' + x.v + ', ' + x.dv + '-' + x.dt + ')</span>' +
        (x.topscorer ? '<span>Topscorer: ' + esc(x.topscorer.naam) + ' (' + x.topscorer.g + ')</span>' : '') + (x.groot ? '<span>Grootste zege: ' + x.groot.voor + '-' + x.groot.tegen + ' tegen ' + esc(x.groot.naam) + '</span>' : '') +
        (x.doel && C.doel(x.doel.k) ? '<span>Doel ' + esc(C.doel(x.doel.k)[1].toLowerCase()) + ': ' + (x.doel.ok ? 'gehaald' : 'niet gehaald') + '</span>' : '') +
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
  /* de erelijst: prijzenkast, clubrecords, geschiedenis en prestaties op een eigen plek */
  function recordsKaart(){
    var r = recordsHtml();
    return '<div class="cb-kaart cb-recordkaart"><div class="cb-rij"><h3>Clubrecords</h3><span class="cb-klein">over alle seizoenen</span></div>' +
      (r || '<p class="cb-klein" style="margin:0">Na je eerste competitiewedstrijd staan hier je records: je grootste zege, je langste zegereeks en je topscorers aller tijden.</p>') + '</div>';
  }
  function tekenErelijst(){
    if (!$('cb-erelijst')) return;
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
  function bekerClub(c, kant, w, label){
    if (!c) return '<div class="cb-bk-club leeg"><span>vrij</span></div>';
    var wint = w.door === kant, score = w.s ? (kant === 'a' ? w.s[0] : w.s[1]) : '', pen = w.p ? (kant === 'a' ? w.p[0] : w.p[1]) : null;
    return '<div class="cb-bk-club' + (wint ? ' wint' : w.door ? ' eruit' : '') + (c.jij ? ' jij' : '') + '">' + (c.logo ? C.logoSvg(c.logo, c.k1, c.k2, 20, '', c.vorm, c.letters) : '<i class="cb-pr-stip"></i>') + '<b>' + esc(c.naam) + '</b>' +
      '<span class="cb-bk-score">' + (wint && label ? '<i class="cb-pl-door">' + label + '</i>' : '') + score + (pen != null ? '<small>(' + pen + ')</small>' : '') + '</span></div>';
  }
  function troostBlok(w, volgende){
    if (!w) return '';
    var kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w, 'derde') + bekerClub(w.b, 'b', w, 'derde');
    return '<div class="cb-bk-troost"><p class="cb-bk-troostkop">Troostfinale (3e plek)</p>' + (kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: troostfinale, ' + esc((w.a || {}).naam) + ' tegen ' + esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + '">' + inhoud + '</button>' :
      '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + tijdTekst(volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">derde zonder te spelen</span>' : '') + '</div>') + '</div>';
  }
  function koKolommen(rondes, nog, volgende, troost){
    return rondes.map(function(r){
      return '<div class="cb-bk-ronde"><h3>' + esc(r.naam.charAt(0).toUpperCase() + r.naam.slice(1)) + '</h3><div class="cb-bk-lijst">' + r.wedstrijden.map(function(w){
        if (!w.b) return '<div class="cb-bk-wed vrij">' + bekerClub(w.a, 'a', w).replace('<span class="cb-bk-score"></span>', '<span class="cb-bk-score"><small>vrij, door</small></span>') + '</div>';
        var lab = r.wedstrijden.length === 1 ? 'winnaar' : 'door', kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w, lab) + bekerClub(w.b, 'b', w, lab);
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
  /* de muziek bij de onthulling (kerst-hymne.mp3). De slagen in de opname: licht uit, spot een, spot twee, de beker vertrekt, het koor zet in. */
  /* De opname is in tweeen geknipt: het begin (tot de muziek inzakt) en de finale. De finale begint tijdens de rondgang langs de poules,
     zo dat de grote klap (klap, in seconden) valt als 'De poules zijn compleet!' verschijnt. */
  var MUZ = { el: null, fin: null, licht: 0.2, spot1: 2.2, spot2: 3.2, weg: 4.2, koor: 5.2, klap: 14 };
  function lotFinale(){ if (!MUZ.fin){ try { MUZ.fin = new Audio('kerst-finale-2.mp3'); MUZ.fin.preload = 'auto'; MUZ.fin.load(); } catch (e){ MUZ.fin = null; } } return MUZ.fin; }
  function lotMuziek(){ if (!MUZ.el){ try { MUZ.el = new Audio('kerst-hymne.mp3'); MUZ.el.preload = 'auto'; MUZ.el.load(); } catch (e){ MUZ.el = null; } } return MUZ.el; }
  function lotMuziekStop(){ try { if (MUZ.el) MUZ.el.pause(); if (MUZ.fin) MUZ.fin.pause(); } catch (e){} }
  function wacht(ms){ return new Promise(function(k){ var t0 = performance.now(); (function f(){ if (!lot || lot.over) return k(); if (performance.now() - t0 >= ms / lot.snel) return k(); requestAnimationFrame(f); })(); }); }
  function lotKop(c, maat){ return c && c.logo ? C.logoSvg(c.logo, c.k1, c.k2, maat, '', c.vorm, c.letters) : '<i class="cb-pr-stip"></i>'; }
  function startLoting(k, opt){
    if (lot) return;
    opt = opt || {};
    var potten = {}, groepen = k.groepen.map(function(g){ return g.naam; });
    k.loting.forEach(function(x){ (potten[x.pot] = potten[x.pot] || []).push(x); });
    var aantalPotten = Object.keys(potten).length, perGroep = {};
    k.groepen.forEach(function(g){ perGroep[g.naam] = g.tabel.length; });
    var el = document.createElement('div');
    el.className = 'cb-lot' + (opt.vanAftel ? ' vanaf' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Loting van de Kerstbeker');
    el.innerHTML = '<div class="cb-lot-kop"><div><p class="cb-lot-sub">de loting van de</p><h2>' + bekerIcoon(30, '#F26749') + ' Kerstbeker</h2></div>' +
      '<div class="cb-lot-knoppen">' + (window.GELUID ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotGeluid" aria-pressed="' + (GELUID.aan() ? 'true' : 'false') + '">Geluid</button>' : '') + '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLotSnel" aria-pressed="false">2×</button><button type="button" class="cb-knop cb-rand cb-smal" id="cbLotKlaar">Naar de uitslag</button><button type="button" class="cb-knop cb-oker cb-smal" id="cbLotSluit">Sluiten</button></div></div>' +
      '<div class="cb-lot-podium">' +
        '<div class="cb-lot-potten">' + Object.keys(potten).map(function(p){ return '<div class="cb-lot-pot" data-pot="' + p + '"><span>Pot ' + p + '</span><div class="cb-lot-bol">' + potten[p].map(function(){ return '<i class="cb-lot-balletje"></i>'; }).join('') + '</div></div>'; }).join('') + '</div>' +
        '<div class="cb-lot-midden"><div class="cb-lot-spot" id="cbLotSpot"><p class="cb-lot-uitleg">Alle clubs zijn naar sterkte verdeeld over ' + aantalPotten + ' potten. Uit elke pot komt een club in elke poule.</p></div></div>' +
        '<div class="cb-lot-groepen">' + groepen.map(function(g){ var n = perGroep[g]; return '<div class="cb-lot-groep" data-groep="' + esc(g) + '"><h3>Poule ' + g + '</h3>' + Array.apply(null, Array(n)).map(function(x, i){ return '<div class="cb-lot-plek" data-g="' + g + '" data-i="' + i + '"><span>' + (i + 1) + '</span></div>'; }).join('') + '</div>'; }).join('') + '</div>' +
      '</div><p class="cb-lot-regel" id="cbLotRegel" aria-live="polite"></p><div class="cb-lot-voortgang" aria-hidden="true"><i id="cbLotVoort"></i></div>';
    /* sneeuw die rustig naar beneden valt */
    var sneeuw = document.createElement('div'); sneeuw.className = 'cb-lot-sneeuw'; sneeuw.setAttribute('aria-hidden', 'true');
    for (var sn = 0; sn < 42; sn++){ var vl = document.createElement('i'); var gr = 2 + (sn * 7) % 5; vl.style.cssText = 'left:' + ((sn * 37) % 100) + '%;width:' + gr + 'px;height:' + gr + 'px;animation-duration:' + (9 + (sn * 13) % 9) + 's;animation-delay:-' + ((sn * 29) % 17) + 's;opacity:' + (0.35 + ((sn * 11) % 6) / 10); sneeuw.appendChild(vl); }
    el.insertBefore(sneeuw, el.firstChild);
    document.body.appendChild(el);
    document.documentElement.classList.add('cb-lot-open');
    lot = { el: el, snel: 1, over: false, gevuld: {} };
    var sluit = function(){ if (!lot) return; lotMuziekStop(); lot.over = true; el.remove(); document.documentElement.classList.remove('cb-lot-open'); lot = null; try { localStorage.setItem('cb-loting-' + k.v, '1'); } catch (e){} };
    el.querySelector('#cbLotSluit').onclick = sluit;
    el.addEventListener('keydown', function(e){ if (e.key === 'Escape') sluit(); });
    el.querySelector('#cbLotSnel').onclick = function(){ lot.snel = lot.snel === 1 ? 3 : 1; this.setAttribute('aria-pressed', lot.snel > 1); };
    var gk = el.querySelector('#cbLotGeluid');
    if (gk) gk.onclick = function(){ GELUID.zetAan(!GELUID.aan()); this.setAttribute('aria-pressed', GELUID.aan() ? 'true' : 'false'); if (MUZ.el) MUZ.el.muted = !GELUID.aan(); if (MUZ.fin) MUZ.fin.muted = !GELUID.aan(); };
    try { if (window.GELUID && GELUID.aan()) lotFinale(); } catch (e){}
    var klank = function(n){ try { if (window.GELUID && GELUID.aan()) GELUID.speel(n); } catch (e){} };
    var vulPlek = function(x){
      var i = lot.gevuld[x.groep] = (lot.gevuld[x.groep] || 0), plek = el.querySelector('.cb-lot-plek[data-g="' + x.groep + '"][data-i="' + i + '"]');
      lot.gevuld[x.groep]++; lot.gedaan = (lot.gedaan || 0) + 1; var vg = $('cbLotVoort'); if (vg) vg.style.width = (lot.gedaan / k.loting.length * 100) + '%';
      if (plek){ plek.innerHTML = '<span>' + (i + 1) + '</span>' + lotKop(x.club, 22) + '<b>' + esc(x.club.naam) + '</b>'; plek.classList.add('vol'); if (x.club.jij) plek.classList.add('jij'); }
      return plek;
    };
    el.querySelector('#cbLotKlaar').onclick = function(){
      if (!lot) return;
      var rest = k.loting.slice(lot.gedaan || 0); lot.over = true;
      el.querySelectorAll('.cb-lot-balletje').forEach(function(b){ b.remove(); });
      rest.forEach(vulPlek);
      $('cbLotSpot').innerHTML = '<p class="cb-lot-uitleg">De poules zijn compleet. Succes!</p>';
      this.disabled = true;
      $('cbLotRegel').textContent = ''; el.classList.remove('span', 'rad'); el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.remove('kans', 'doel'); }); el.querySelectorAll('.cb-lot-titel').forEach(function(t){ t.remove(); }); el.querySelectorAll('.cb-lot-pot').forEach(function(p){ p.classList.remove('aan'); }); el.querySelectorAll('.cb-lot-kaart').forEach(function(c){ c.remove(); });
    };
    el.querySelector('#cbLotSluit').focus();
    var rustig = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* vonken rond het balletje als het opengaat */
    var vonken = function(op, n){ if (rustig) return; var kl = ['#F2D649', '#F26749', '#FBF6F1', '#EA9836', '#83A5F2']; for (var i = 0; i < n; i++){ var v = document.createElement('i'); v.className = 'cb-lot-vonk'; v.style.cssText = '--a:' + Math.round(360 * i / n + (i % 3) * 9) + 'deg;--d:' + (120 + (i * 37) % 80) + 'px;background:' + kl[i % kl.length]; op.appendChild(v); } };
    (async function(){
      /* de openingstitel: eerst de beker groot in beeld, dan pas het podium */
      var titel = document.createElement('div'); titel.className = 'cb-lot-titel';
      titel.innerHTML = bekerGroot(200) + '<p>de loting van de</p><h2>Kerstbeker</h2><span>' + k.loting.length + ' clubs · ' + groepen.length + ' poules · ' + aantalPotten + ' potten</span>';
      /* met geluid: de hymne van de Kerstbeker, en de titel blijft staan tot het koor is ingezet */
      var metHymne = !!(window.GELUID && GELUID.aan());
      /* vanaf het aftelscherm is de hymne al begonnen in het donker: de titel blijft tot het koor zingt */
      el.appendChild(titel); if (!opt.vanAftel) klank(metHymne ? 'kerst-hymne' : 'ronde');
      await wacht(rustig ? 1200 : opt.vanAftel ? 5000 : metHymne ? 7200 : 2800); titel.classList.add('weg'); await wacht(450); titel.remove();
      if (!lot || lot.over) return;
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
        $('cbLotRegel').textContent = 'Bal ' + (s + 1) + ' van ' + k.loting.length + ' · uit pot ' + x.pot + '...';
        klank('klik');
        /* een balletje komt uit de pot en draait in de spot open */
        var bal = pot.querySelector('.cb-lot-balletje'), spot = $('cbLotSpot');
        var van = bal ? bal.getBoundingClientRect() : pot.getBoundingClientRect(), doel = spot.getBoundingClientRect();
        if (bal) bal.remove();
        var kaart = document.createElement('div');
        kaart.className = 'cb-lot-kaart' + (x.club.jij ? ' jij' : '');
        kaart.innerHTML = '<div class="cb-lot-voor"><i></i></div><div class="cb-lot-achter">' + lotKop(x.club, 72) + '<b>Wie is dit?</b>' + (x.club.div ? '<em>' + esc(C.divNaam(x.club.div)) + '</em>' + (x.club.plek ? '<em class="st">nummer ' + x.club.plek + ' · ' + x.club.p + ' punten</em>' : '') : '') + '<small>Pot ' + x.pot + '</small></div><span class="cb-lot-knal"></span>';
        el.appendChild(kaart);
        var kb = 220, cx = doel.left + doel.width / 2 - kb / 2, cy = doel.top + doel.height / 2 - kb / 2;
        var vx = van.left + van.width / 2 - kb / 2, vy = van.top + van.height / 2 - kb / 2, mx = (vx + cx) / 2, my = Math.min(vy, cy) - 120;
        if (!rustig) await kaart.animate([
          { transform: 'translate(' + vx + 'px,' + vy + 'px) scale(.12) rotate(0deg)' },
          { transform: 'translate(' + mx + 'px,' + my + 'px) scale(.55) rotate(200deg)', offset: .45 },
          { transform: 'translate(' + cx + 'px,' + (cy + 10) + 'px) scale(1.06,.94) rotate(360deg)', offset: .85 },
          { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(1) rotate(360deg)' }], { duration: 900 / lot.snel, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }).finished.catch(function(){});
        else kaart.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
        if (!lot || lot.over){ kaart.remove(); return; }
        /* spanning: de rest van het podium wordt donker en het balletje trilt, dan pas gaat het open */
        el.classList.add('span');
        kaart.classList.add('raad');
        if (!rustig){
          kaart.classList.add('wiebel');
          var trom = x.club.jij || x.pot === 1 ? 1500 : 900 + (s * 137) % 500, tikken = Math.floor(trom / 150);
          for (var ti = 0; ti < tikken; ti++){ if (!lot || lot.over) break; if (ti % 2 === 0) klank('klik'); await wacht(150); }
          kaart.classList.remove('wiebel');
        }
        if (!lot || lot.over){ kaart.remove(); return; }
        /* de onthulling in drie stappen, zodat de klas kan raden: eerst de schim van het logo en de divisie, dan de kleuren, dan de naam */
        kaart.classList.add('open'); klank('klik');
        $('cbLotRegel').innerHTML = x.club.div ? (x.club.plek ? 'De <b>nummer ' + x.club.plek + '</b> van de <b>' : 'Een club uit de <b>') + esc(C.divNaam(x.club.div)) + '</b>. Wie is het?' : 'Wie is het?';
        await wacht(x.club.jij ? 1500 : 1100);
        if (!lot || lot.over){ kaart.remove(); return; }
        kaart.classList.add('kleur'); klank('klik');
        await wacht(x.club.jij ? 1300 : 900);
        if (!lot || lot.over){ kaart.remove(); return; }
        var nm = kaart.querySelector('.cb-lot-achter b'); if (nm) nm.textContent = x.club.naam;
        kaart.classList.remove('raad'); kaart.classList.add('naam'); klank('plop'); vonken(kaart, x.club.jij ? 24 : 14);
        $('cbLotRegel').innerHTML = '<b>' + esc(x.club.naam) + '</b>' + (x.club.jij ? ' (jouw club!)' : '') + ' gaat naar...';
        await wacht(x.club.jij ? 1300 : 800);
        if (!lot || lot.over){ kaart.remove(); return; }
        /* het rad: het licht springt langs de poules die voor deze pot nog een plek hebben, steeds trager, en blijft dan staan */
        el.classList.remove('span'); el.classList.add('rad');
        var gehad = {}; k.loting.slice(0, s).forEach(function(y){ if (y.pot === x.pot) gehad[y.groep] = 1; });
        var kand = groepen.filter(function(g){ return !gehad[g]; }), gEl = function(g){ return el.querySelector('.cb-lot-groep[data-groep="' + g + '"]'); };
        var doelG = gEl(x.groep);
        if (kand.length > 1 && !rustig){
          var nT = 8 + (s * 7) % 5 + (x.club.jij ? 5 : 0), tIdx = kand.indexOf(x.groep), begin = ((tIdx - (nT - 1)) % kand.length + kand.length) % kand.length, vorig = null;
          for (var q = 0; q < nT; q++){
            if (!lot || lot.over) break;
            if (vorig) vorig.classList.remove('kans');
            vorig = gEl(kand[(begin + q) % kand.length]); if (vorig) vorig.classList.add('kans'); klank('klik');
            await wacht(80 + 330 * Math.pow(q / (nT - 1), 2.6));
          }
          if (vorig) vorig.classList.remove('kans');
        } else if (kand.length === 1 && !rustig){ $('cbLotRegel').innerHTML = 'Nog één plek over voor <b>' + esc(x.club.naam) + '</b>...'; await wacht(600); }
        el.classList.remove('rad');
        if (!lot || lot.over){ kaart.remove(); return; }
        if (doelG) doelG.classList.add('doel');
        var bij = k.loting.slice(0, s).filter(function(y){ return y.groep === x.groep; }).map(function(y){ return esc(y.club.naam); });
        $('cbLotRegel').innerHTML = '<b>' + esc(x.club.naam) + '</b>' + (x.club.jij ? ' (jouw club!)' : '') + ' gaat naar <b>poule ' + esc(x.groep) + '</b>' + (bij.length ? ', bij <b>' + (bij.length > 1 ? bij.slice(0, -1).join(', ') + ' en ' + bij[bij.length - 1] : bij[0]) + '</b>' : '');
        await wacht((x.club.jij ? 1500 : 850) + (bij.length ? 500 : 0));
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
        /* een rondgang: elke poule komt even groot in de spot */
        for (var ri = 0; ri < groepen.length; ri++){
          if (!lot || lot.over) return;
          /* de finale komt zacht op, veertien seconden voor de klap: bij zeven poules meteen aan het begin van de rondgang */
          if (ri === Math.max(0, groepen.length - Math.round(MUZ.klap / 2)) && window.GELUID && GELUID.aan() && MUZ.fin && MUZ.fin.readyState >= 3){
            try { if (MUZ.el) MUZ.el.pause(); MUZ.fin.muted = false; MUZ.fin.volume = 0.9; MUZ.fin.currentTime = Math.max(0, MUZ.klap - (groepen.length - ri) * 2); var pf = MUZ.fin.play(); if (pf && pf.catch) pf.catch(function(){}); lot.fin = true; } catch (e){}
          }
          var rg = groepen[ri], rEl = el.querySelector('.cb-lot-groep[data-groep="' + rg + '"]');
          el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.toggle('doel', g === rEl); });
          $('cbLotSpot').innerHTML = '<div class="cb-lot-recap"><b>Poule ' + esc(rg) + '</b><ul>' + k.loting.filter(function(y){ return y.groep === rg; }).map(function(y){ return '<li' + (y.club.jij ? ' class="jij"' : '') + '>' + lotKop(y.club, 26) + '<span>' + esc(y.club.naam) + '</span>' + (y.club.plek ? '<small>' + y.club.plek + 'e div. ' + y.club.div + '</small>' : '') + '</li>'; }).join('') + '</ul></div>';
          $('cbLotRegel').textContent = 'Poule ' + rg + ' · ' + (ri + 1) + ' van ' + groepen.length; klank('klik');
          await wacht(2000);
        }
        if (!lot || lot.over) return;
        /* het slot wacht op de klap in de muziek, hooguit tweeenhalve seconde */
        if (lot.fin && MUZ.fin && !MUZ.fin.paused){ var tw = performance.now(); while (lot && !lot.over && MUZ.fin.currentTime < MUZ.klap && performance.now() - tw < 2500) await new Promise(function(kk){ setTimeout(kk, 25); }); }
        if (!lot || lot.over) return;
        el.querySelectorAll('.cb-lot-groep').forEach(function(g){ g.classList.remove('doel'); });
        $('cbLotSpot').innerHTML = '<div class="cb-lot-slot">' + bekerGroot(120) + '<b>De poules zijn compleet!</b><span>Succes in de Kerstbeker</span></div>';
        $('cbLotRegel').textContent = 'Zo zien de ' + groepen.length + ' poules eruit';
        klank('gewonnen'); el.classList.add('klaar');
        if (!rustig){ var cf = document.createElement('div'); cf.className = 'cb-lot-confetti'; cf.setAttribute('aria-hidden', 'true'); for (var ci = 0; ci < 70; ci++){ var snip = document.createElement('i'); snip.style.cssText = 'left:' + ((ci * 53) % 100) + '%;background:' + ['#F2D649', '#F26749', '#FBF6F1', '#EA9836', '#83A5F2', '#D4A93A'][ci % 6] + ';animation-duration:' + (2.4 + ((ci * 7) % 20) / 10) + 's;animation-delay:' + (((ci * 11) % 14) / 10) + 's'; cf.appendChild(snip); } el.appendChild(cf); }
        var gs = el.querySelectorAll('.cb-lot-groep');
        for (var gi = 0; gi < gs.length && !rustig; gi++){ if (!lot || lot.over) return; gs[gi].classList.add('glans'); await wacht(180); }
      }
    })();
  }
  document.addEventListener('click', function(e){ if (e.target.closest('#cbLoting') && liga && liga.kerst && liga.kerst.loting) startLoting(liga.kerst); });
  function kerstHtml(k){
    /* (v607) een poule als kaart: een donkere kop met de letter, de stand met logo's en daaronder de wedstrijden met een scorevak */
    var lg = function(c, m){ return c && c.logo ? C.logoSvg(c.logo, c.k1, c.k2, m, '', c.vorm, c.letters) : '<i class="cb-pl-leeg"></i>'; };
    /* (v652) voor de eerste wedstrijd is er nog geen stand: dan zijn de plekken die doorgaan gemerkt, zonder label bij een club */
    var nogNiet = !k.groepen.some(function(g){ return g.tabel.some(function(r){ return r.door; }); }) && !k.ko.length;
    /* (v654) hoeveel plekken per poule zeker doorgaan (vastP), en of de plek daaronder nog kans geeft (de beste nummers 2 of 3) */
    var nG = Math.max(1, k.groepen.length), vastP = Math.floor(k.q / nG), restP = k.q - vastP * nG;
    var poules = k.groepen.map(function(g){
      var gespeeld = g.wedstrijden.filter(function(w){ return w.s; }).length;
      var rijen = g.tabel.map(function(r, i){
        var c = r.club || {}, saldo = r.dv - r.dt;
        return '<tr class="' + (c.jij ? 'mijn' : '') + (r.door || (nogNiet && i < vastP) ? ' door' : !k.pouleKlaar && restP > 0 && i === vastP ? ' kans' : '') + '"><td><span class="cb-pl-nr">' + (i + 1) + '</span></td><td><div class="cb-pl-club">' + lg(c, 22) + '<span>' + esc(c.naam || '') + '</span>' + (r.door ? '<i class="cb-pl-door" title="' + (k.pouleKlaar ? 'Gaat door naar de knock-out' : 'Staat er nu voor om door te gaan') + '">' + (k.pouleKlaar ? 'door' : 'gaat door') + '</i>' : '') + '</div></td><td class="r">' + r.g + '</td><td class="r">' + (saldo > 0 ? '+' : '') + saldo + '</td><td class="r"><b>' + r.p + '</b></td></tr>';
      }).join('');
      var weds = g.wedstrijden.map(function(w){
        var A = w.a || {}, B = w.b || {}, win = w.s ? (w.s[0] > w.s[1] ? 0 : w.s[1] > w.s[0] ? 1 : -1) : -1;
        var inhoud = '<span class="cb-pl-t' + (win === 0 ? ' win' : '') + (A.jij ? ' jij' : '') + '"><em>' + esc(A.naam || '') + '</em>' + lg(A, 18) + '</span>' +
          (w.s ? '<b class="cb-pl-score">' + w.s[0] + '<i>-</i>' + w.s[1] + '</b>' : '<b class="cb-pl-dag">' + dagKort(w.t) + '</b>') +
          '<span class="cb-pl-u' + (win === 1 ? ' win' : '') + (B.jij ? ' jij' : '') + '">' + lg(B, 18) + '<em>' + esc(B.naam || '') + '</em></span>';
        return '<li>' + (w.s ? '<button type="button" data-kijk="' + esc(w.dag) + '|0|' + w.m + '" title="Kijk deze wedstrijd terug">' + inhoud + '</button>' : '<div class="cb-kp-komt">' + inhoud + '</div>') + '</li>';
      }).join('');
      return '<section class="cb-poule' + (g.mijn ? ' mijn' : '') + '"><header class="cb-pl-kop"><span class="cb-pl-letter">' + esc(g.naam) + '</span><h3>Poule ' + esc(g.naam) + '</h3>' + (g.mijn ? '<span class="cb-pl-jouw">jouw poule</span>' : '') + '<small>' + gespeeld + ' van ' + g.wedstrijden.length + ' gespeeld</small></header>' +
        '<table class="cb-tabel"><thead><tr><th>#</th><th>Club</th><th class="r" title="gespeeld">Gs</th><th class="r" title="doelsaldo">+/-</th><th class="r" title="punten">P</th></tr></thead><tbody>' + rijen + '</tbody></table><ul class="cb-kp-weds">' + weds + '</ul></section>';
    }).join('');
    var wieDoor = vastP < 1 ? 'de beste ' + k.q + ' clubs' : (vastP === 1 ? 'de nummer 1' : vastP === 2 ? 'de nummers 1 en 2' : 'de nummers 1 tot en met ' + vastP) + ' van elke poule' + (restP ? ' en de beste ' + (restP === 1 ? 'nummer ' + (vastP + 1) : restP + ' nummers ' + (vastP + 1)) : '');
    var plekTekens = ''; for (var pi = 1; pi <= vastP; pi++) plekTekens += '<span class="cb-pl-nr cb-pl-nrdoor">' + pi + '</span>'; if (restP) plekTekens += '<span class="cb-pl-nr cb-pl-nrkans">' + (vastP + 1) + '</span>';
    var status = k.klaar ? (k.winnaar ? (k.winnaar.jij ? 'Jij hebt de Kerstbeker gewonnen!' : esc(k.winnaar.naam) + ' heeft de Kerstbeker gewonnen.') : 'De Kerstbeker is klaar.') + podium(k) :
      (k.volgende ? 'Volgende ronde ' + tijdTekst(k.volgende) + '.' : '');
    return '<div class="cb-kaart cb-kerst"><div class="cb-rij"><h2>' + bekerIcoon(22, '#F26749') + ' Kerstbeker ' + (k.nr > 1 ? k.nr : '') + '</h2>' + (k.loting && k.loting.length ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLoting">Bekijk de loting</button><a class="cb-knop cb-rand cb-smal cb-lot-bordlink" href="clubbaas.html?bord=1&amp;loting=1" target="_blank" rel="noopener">Met de klas op het digibord</a>' : '<span class="cb-klein">di, do en za om 12.00 in de kerstvakantie</span>') + '</div>' +
      '<p class="cb-bk-status">' + status + '</p>' +
      (k.groepen.some(function(g){ return g.tabel.some(function(r){ return r.door; }); }) ? '<p class="cb-pl-uitleg"><i class="cb-pl-door">' + (k.pouleKlaar ? 'door' : 'gaat door') + '</i> ' + (k.pouleKlaar ? 'Deze ' + k.q + ' clubs zijn door naar de knock-out: ' + wieDoor + '.' : 'Door gaan ' + wieDoor + '. Deze ' + k.q + ' clubs staan er nu voor.') + '</p>' : nogNiet ? '<p class="cb-pl-uitleg">' + plekTekens + ' Door naar de knock-out gaan ' + wieDoor + '. Er is nog niet gespeeld.</p>' : '') +
      '<div class="cb-poules">' + poules + '</div>' +
      '<h3 class="cb-kp-kop">Knock-out vanaf ' + dagKort(k.koStart) + '</h3><div class="cb-bk-schema">' + koKolommen(k.ko, k.nog, k.volgende, k.troost) + '</div>' +
      '<p class="cb-klein">In de kerstvakantie ligt de competitie stil. Alle clubs zijn ingeloot in poules van vier, naar sterkte verdeeld. Elke club speelt drie poulewedstrijden; daarna gaan ' + wieDoor + ' door naar de knock-out. Winst in de poule is 3 punten, gelijk 1. De winnaar krijgt ' + R.kerstWinst + ' munten en de Kerstbeker in de prijzenkast. De verliezers van de halve finale spelen op de dag van de finale de troostfinale om de derde plek. Nummer twee krijgt ' + R.kerstZilver + ' munten, nummer drie ' + R.kerstBrons + '; allebei krijgen ze een prijs in de prijzenkast.</p></div>';
  }
  /* de play-offs na het seizoen: per wedstrijd de twee clubs, thuis bij de club van de hogere divisie */
  function playoffHtml(p){
    var lijst = p.weds.map(function(w){
      var x = { s: w.s, p: w.p, door: w.winnaar, dag: p.dag, m: w.m }, inhoud = bekerClub(w.a, 'a', x) + bekerClub(w.b, 'b', x);
      return '<div class="cb-po-wed"><p class="cb-po-om">Om een plek in de ' + esc(C.divNaam(w.boven)) + '</p>' + (p.klaar && p.dag && w.s ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(p.dag) + '|0|' + w.m + '">' + inhoud + '</button>' : '<div class="cb-bk-wed komt">' + inhoud + '</div>') + '</div>';
    }).join('');
    return '<div class="cb-kaart cb-super cb-po"><div class="cb-rij"><h2>Play-offs</h2><span class="cb-klein">' + (p.klaar ? 'gespeeld' : tijdTekst(p.t)) + '</span></div><div class="cb-po-lijst">' + lijst + '</div>' +
      '<details class="cb-meer"><summary>Hoe werken de play-offs?</summary><p class="cb-klein">Na het seizoen spelen de nummers 3 en 4 van onderen tegen de nummers 3 en 4 van de divisie eronder: de betere van boven tegen de mindere van onder. Er is een wedstrijd, thuis bij de club uit de hogere divisie. Bij gelijkspel volgen strafschoppen. Wie wint, speelt volgend seizoen in de hogere divisie. Daarna begint het nieuwe seizoen.</p></details></div>';
  }
  function superHtml(s){
    var w = { s: s.s, p: s.p, door: s.winnaar, dag: s.dag, m: 0 }, inhoud = bekerClub(s.a, 'a', w) + bekerClub(s.b, 'b', w);
    return '<div class="cb-kaart cb-super"><div class="cb-rij"><h2>' + bekerIcoon(22, '#83A5F2') + ' Supercup</h2><span class="cb-klein">' + (s.klaar ? 'gespeeld' : tijdTekst(s.t)) + '</span></div>' +
      '<div class="cb-bk-lijst" style="max-width:360px">' + (s.klaar && s.dag ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(s.dag) + '|0|0">' + inhoud + '</button>' : '<div class="cb-bk-wed komt">' + inhoud + '</div>') + '</div>' +
      '<p class="cb-klein">Aan het begin van het seizoen speelt de kampioen van de ' + C.divNaam(1) + ' tegen de winnaar van de Klassenbeker' + (s.reden === 'tweede' ? ' (die was ook kampioen, dus speelt de nummer twee)' : '') + '. De winnaar krijgt ' + R.superWinst + ' munten en de Supercup in de prijzenkast.</p></div>';
  }
  /* een bekerwedstrijd als blokje: gespeeld (klik om terug te kijken), nog te spelen of vrij */
  function bekerWed(w, volgende){
    if (!w.b) return '<div class="cb-bk-wed vrij">' + bekerClub(w.a, 'a', w).replace('<span class="cb-bk-score"></span>', '<span class="cb-bk-score"><small>vrij, door</small></span>') + '</div>';
    var kan = w.s && w.dag, inhoud = bekerClub(w.a, 'a', w, 'door') + bekerClub(w.b, 'b', w, 'door');
    return kan ? '<button type="button" class="cb-bk-wed" data-kijk="' + esc(w.dag) + '|0|' + w.m + '" aria-label="Terugkijken: ' + esc((w.a || {}).naam) + ' tegen ' + esc((w.b || {}).naam) + ', ' + w.s[0] + '-' + w.s[1] + (w.p ? ', strafschoppen ' + w.p[0] + '-' + w.p[1] : '') + '">' + inhoud + '</button>' :
      '<div class="cb-bk-wed' + (w.door ? '' : ' komt') + '">' + inhoud + (!w.door ? '<span class="cb-bk-wanneer">' + tijdTekst(volgende) + '</span>' : w.walk ? '<span class="cb-bk-wanneer">door zonder te spelen</span>' : '') + '</div>';
  }
  /* bij heel veel clubs heten de eerste rondes allemaal "eerste ronde": nummer ze voor op het scherm */
  function rondeNamen(b){
    var n = 0, tel = ['eerste', 'tweede', 'derde', 'vierde', 'vijfde'];
    return b.rondes.map(function(r){ return r.naam; }).concat((b.nog || []).map(function(x){ return typeof x === 'string' ? x : x.naam; })).map(function(x){ return x === 'eerste ronde' ? (tel[n++] || 'volgende') + ' ronde' : x; });
  }
  function mijnWed(w){ return (w.a && w.a.jij) || (w.b && w.b.jij); }
  /* jouw weg door de Klassenbeker: per ronde tegen wie en hoe het afliep */
  function bekerWeg(b){
    var stappen = [], namen = rondeNamen(b);
    b.rondes.forEach(function(r, k){
      var w = r.wedstrijden.filter(mijnWed)[0]; if (!w) return;
      var ikA = w.a && w.a.jij, tegen = ikA ? w.b : w.a, s = w.s ? (ikA ? w.s : [w.s[1], w.s[0]]) : null, door = w.door ? w.door === (ikA ? 'a' : 'b') : null;
      stappen.push('<li class="' + (door === true ? 'door' : door === false ? 'eruit' : 'komt') + '"><span>' + esc(namen[k]) + '</span><b>' + (tegen ? esc(tegen.naam) : 'vrij') + '</b><em>' + (s ? s[0] + '-' + s[1] + (w.p ? ' ns' : '') : !w.b ? 'door' : door === null ? dagKort(b.volgende) : door ? 'door' : 'eruit') + '</em></li>');
    });
    if (!stappen.length) return '';
    var uit = b.ik && b.ik.uit;
    if (!uit && !b.klaar) namen.slice(b.rondes.length).forEach(function(n){ stappen.push('<li class="later"><span>' + esc(n) + '</span><b>?</b><em></em></li>'); });
    return '<ol class="cb-bk-weg" aria-label="Jouw weg door de beker">' + stappen.join('') + '</ol>';
  }
  var bekerSoort = '', bekerRonde = -1, bekerAlles = false;
  document.addEventListener('click', function(e){ if (e.target.closest('#cbBekerAlles')){ bekerAlles = !bekerAlles; tekenBeker(); } });
  document.addEventListener('click', function(e){
    var s = e.target.closest('[data-bksoort]'), r = e.target.closest('[data-bkronde]');
    if (s){ bekerSoort = s.getAttribute('data-bksoort'); tekenBeker(); var n = document.querySelector('[data-bksoort="' + bekerSoort + '"]'); if (n) n.focus(); }
    if (r){ bekerRonde = +r.getAttribute('data-bkronde'); tekenBeker(); var m = document.querySelector('[data-bkronde="' + bekerRonde + '"]'); if (m) m.focus(); }
  });
  function klassenHtml(b){
    if (!b) return '<div class="cb-kaart" style="max-width:640px"><h2>' + bekerIcoon(22) + ' Klassenbeker</h2><p class="cb-klein">De Klassenbeker begint zodra er minstens twee clubs zijn. Alle clubs uit alle divisies spelen tegen elkaar, elke vrijdag om 12.00 een ronde. Wie verliest, ligt eruit.</p></div>';
    /* standaard: de ronde die nu speelt (of als laatste speelde) */
    var nu2 = b.rondes.findIndex(function(r){ return r.wedstrijden.some(function(w){ return w.b && !w.door; }); });
    if (nu2 < 0) nu2 = b.rondes.length - 1;
    var i = bekerRonde >= 0 && bekerRonde < b.rondes.length ? bekerRonde : nu2, r = b.rondes[i];
    var namen = rondeNamen(b), tabsR = b.rondes.length > 1 ? '<div class="cb-binnentabs" role="tablist" aria-label="Ronde">' + b.rondes.map(function(x, k){ return '<button type="button" role="tab" data-bkronde="' + k + '" aria-selected="' + (k === i) + '">' + esc(namen[k].charAt(0).toUpperCase() + namen[k].slice(1)) + '</button>'; }).join('') + '</div>' : '<h3 class="cb-bk-rondekop">' + esc(namen[i].charAt(0).toUpperCase() + namen[i].slice(1)) + '</h3>';
    var inhoud;
    if (!r) inhoud = '';
    else if (r.wedstrijden.length <= 8) inhoud = '<div class="cb-bk-schema">' + koKolommen(b.rondes.slice(i), b.nog, b.volgende, b.troost) + '</div>';
    else {
      var vrij = r.wedstrijden.filter(function(w){ return !w.b; }), weds = r.wedstrijden.filter(function(w){ return w.b; }).sort(function(a, c){ return !!mijnWed(c) - !!mijnWed(a); });
      var toon = bekerAlles ? weds : weds.slice(0, 12);
      inhoud = '<p class="cb-klein" style="margin:0">' + weds.length + ' wedstrijden' + (vrij.length ? ', en ' + vrij.length + ' clubs zijn vrij en gaan zo door' : '') + '. ' + (weds.some(mijnWed) ? 'Die van jou staat vooraan. ' : '') + 'Vanaf de kwartfinale zie je hier het schema tot de finale.</p>' +
        '<div class="cb-bk-raster">' + toon.map(function(w){ return bekerWed(w, b.volgende); }).join('') + '</div>' +
        (weds.length > 12 ? '<button type="button" class="cb-knop cb-rand cb-smal" id="cbBekerAlles" style="align-self:flex-start">' + (bekerAlles ? 'Minder wedstrijden tonen' : 'Alle ' + weds.length + ' wedstrijden tonen') + '</button>' : '') +
        (vrij.length ? '<details class="cb-meer"><summary>Wie is er vrij?</summary><p class="cb-klein">' + vrij.map(function(w){ return esc((w.a || {}).naam || ''); }).join(', ') + '</p></details>' : '');
    }
    return '<div class="cb-kaart"><div class="cb-rij"><h2>' + bekerIcoon(22) + ' Klassenbeker ' + b.nr + '</h2><span class="cb-klein">' + bekerTijd() + '</span></div>' +
      '<p class="cb-bk-status">' + bekerStatus(b) + '</p>' + bekerWeg(b) +
      '<a class="cb-live cb-bk-live" href="clubbaas.html?bord=1" target="_blank" rel="noopener">Kijk de bekerwedstrijd met de klas op het digibord</a>' +
      tabsR + inhoud +
      '<details class="cb-meer"><summary>Hoe werkt de Klassenbeker?</summary><p class="cb-klein">Alle clubs uit alle divisies doen mee. Wie verliest, ligt eruit; bij een gelijkspel volgen strafschoppen. Elke bekerwedstrijd levert munten op, meer naarmate je verder komt, en de winnaar krijgt er ' + R.bekerWinst + ' bij en een beker in het clubhuis. De verliezers van de halve finale spelen tegelijk met de finale de troostfinale om de derde plek. Nummer twee krijgt er ' + R.bekerZilver + ' munten bij, nummer drie ' + R.bekerBrons + ', en allebei een prijs in de prijzenkast. Bekerwedstrijden maken je spelers moe, net als een competitiewedstrijd. Klik een uitslag om hem terug te kijken.</p></details></div>';
  }
  function tekenBeker(){
    var l = liga || {}, b = l.beker, sp = spoiler('beker');
    if (sp){ $('cb-beker').innerHTML = '<div style="max-width:640px">' + muur(sp, 'Het bekerschema') + '</div>'; return; }
    if (l.kerst && l.kerst.loting && l.kerst.loting.length && !l.kerst.ko.length){ var gezienLot = null; try { gezienLot = localStorage.getItem('cb-loting-' + l.kerst.v); } catch (e){} if (!gezienLot) setTimeout(function(){ if (scherm === 'beker') startLoting(l.kerst); }, 400); }
    /* welke bekers er zijn; de lopende Kerstbeker gaat voor */
    var soorten = [];
    if (l.kerst && !l.kerst.klaar) soorten.push(['kerst', 'Kerstbeker']);
    soorten.push(['klassen', 'Klassenbeker']);
    if ((l.kerst && l.kerst.klaar) || (!l.kerst && kerstStraks())) soorten.push(['kerst', 'Kerstbeker']);
    if (l.supercup) soorten.push(['super', 'Supercup']);
    if (l.playoff) soorten.push(['playoff', 'Play-offs']);
    if (!soorten.some(function(x){ return x[0] === bekerSoort; })) bekerSoort = soorten[0][0];
    var inhoud = bekerSoort === 'kerst' ? (l.kerst ? kerstHtml(l.kerst) : kerstAankondiging()) : bekerSoort === 'super' ? superHtml(l.supercup) : bekerSoort === 'playoff' ? playoffHtml(l.playoff) : klassenHtml(b);
    $('cb-beker').innerHTML = (soorten.length > 1 ? '<div class="cb-rij cb-standkop"><h2 class="sronly">Bekers</h2><div class="cb-binnentabs" role="tablist" aria-label="Welke beker">' + soorten.map(function(x){ return '<button type="button" role="tab" data-bksoort="' + x[0] + '" aria-selected="' + (x[0] === bekerSoort) + '">' + x[1] + '</button>'; }).join('') + '</div></div>' : '') + inhoud;
  }
  function oefenKaart(){
    var o = club.oefen && club.oefen.d === C.dagVan(nu()) ? club.oefen : null, over = Math.max(0, R.oefenPerDag - (o ? o.n || 1 : 0)), tegen = ((liga && liga.clubs) || []).filter(function(x){ return !x.jij && x.plek != null; });
    var info = (liga && liga.oefen) || {}, uitn = info.uitnodigingen || [], vz = info.verzoek;
    var kop = '<div class="cb-rij"><h3>Oefenwedstrijd</h3><span class="cb-klein">gratis</span></div>';
    /* uitnodigingen van klasgenoten */
    var binnen = over && uitn.length ? '<div class="cb-uitn">' + uitn.map(function(u){ return '<div class="cb-uitn-rij">' + C.logoSvg(u.logo, u.k1, u.k2, 26, '', u.vorm, u.letters) + '<span><b>' + esc(u.naam) + '</b> wil een oefenwedstrijd tegen je spelen' + (u.bij === 'verlenging' ? ', bij gelijkspel met verlenging en strafschoppen' : u.bij === 'strafschoppen' ? ', bij gelijkspel met strafschoppen' : '') + '.</span>' +
      '<div class="cb-uitn-knoppen"><button type="button" class="cb-knop cb-oker cb-smal" data-oefenja="' + esc(u.code) + '">Accepteren</button><button type="button" class="cb-knop cb-rand cb-smal" data-oefennee="' + esc(u.code) + '">Nee, bedankt</button></div></div>'; }).join('') + '</div>' : '';
    var wacht = over && vz ? '<p class="cb-klein cb-uitn-wacht">' + (vz.status === 'nee' ? esc(vz.naam) + ' heeft je uitnodiging afgewezen. Nodig een andere club uit.' : 'Je hebt ' + esc(vz.naam) + ' uitgenodigd. Zodra die accepteert, wordt de wedstrijd gespeeld; je ziet hem dan hier en bij Wedstrijd.') + '</p>' : '';
    /* (v609) elke oefenwedstrijd van vandaag een eigen regel met een eigen knop: de eerste blijft te kijken na de tweede */
    var vandaag = o ? (o.vorige && o.vorige.sleutel ? [o.vorige, o] : [o]) : [], meer = vandaag.length > 1;
    var uitslag = vandaag.map(function(w, i){
      var nog = ongezien({ s: 'oefen', sl: w.sleutel, t: w.t }), kijk = w.sleutel ? 'oefen:' + esc(w.sleutel) : 'oefen', welke = meer ? (i ? 'Tweede' : 'Eerste') + ' oefenwedstrijd: ' : '';
      return '<div class="cb-oefenrij"><p class="cb-klein" style="margin:0">' + (nog ? (welke || 'Je oefenwedstrijd ') + (welke ? 'tegen ' : 'tegen ') + esc(w.tegen) + (welke ? ', gespeeld.' : ' is gespeeld.')
        : welke + (welke ? '' : 'Vandaag ') + (w.u === 'w' ? 'gewonnen van ' : w.u === 'g' ? 'gelijkgespeeld tegen ' : 'verloren van ') + esc(w.tegen) + ': <b style="color:var(--ink)">' + w.voor + '-' + w.tegenGoals + '</b>' + (w.pens ? ' (' + w.pens[0] + '-' + w.pens[1] + ' na strafschoppen)' : w.verl ? ' (na verlenging)' : '') + '.') + '</p>' +
        '<button type="button" class="cb-knop ' + (nog ? 'cb-oker' : 'cb-rand') + '" data-kijk="' + kijk + '">' + (nog ? 'De wedstrijd kijken' : 'Terugkijken') + '</button></div>';
    }).join('') + (o ? '<p class="cb-klein" style="margin:0">' + (over ? 'Je kunt vandaag nog ' + over + ' oefenwedstrijd' + (over > 1 ? 'en' : '') + ' spelen.' : 'Morgen kun je weer oefenwedstrijden spelen.') + '</p>' : '');
    if (!over) return '<div class="cb-kaart cb-oefen">' + kop + uitslag + '</div>';
    if (!tegen.length) return '';
    return '<div class="cb-kaart cb-oefen">' + kop + uitslag + binnen + wacht + '<p class="cb-klein" style="margin:0">' + (o ? '' : 'Twee per dag tegen een club uit je divisie. ') + 'Kost geen fitheid en telt niet mee. Een klasgenoot moet eerst accepteren.</p>' +
      '<label class="cb-veld"><span>Tegen wie</span><select id="cbOefenTegen">' + tegen.map(function(x){ return '<option value="' + x.plek + '" data-bot="' + (x.bot ? 1 : 0) + '"' + (vz && vz.status === 'wacht' && vz.naam === x.naam ? ' selected' : '') + '>' + esc(x.naam) + (x.bot ? ' (computerclub)' : '') + '</option>'; }).join('') + '</select></label>' +
      '<label class="cb-veld"><span>Bij gelijkspel</span><select id="cbOefenBij">' + [['', 'blijft het gelijk'], ['verlenging', 'verlenging, daarna strafschoppen'], ['strafschoppen', 'meteen strafschoppen']].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === oefenBij ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="cb-knop cb-oker" id="cbOefen">' + (tegen[0] && tegen[0].bot ? 'Speel de oefenwedstrijd' : 'Uitnodigen') + '</button></div>';
  }
  /* de knop past zich aan: uitnodigen (klasgenoot) of meteen spelen (computerclub) */
  var oefenBij = '';
  document.addEventListener('change', function(e){
    if (e.target.id === 'cbOefenBij'){ oefenBij = e.target.value; return; }
    if (e.target.id !== 'cbOefenTegen') return;
    var opt = e.target.options[e.target.selectedIndex], b = $('cbOefen');
    if (b) b.textContent = opt && opt.getAttribute('data-bot') === '1' ? 'Speel de oefenwedstrijd' : 'Uitnodigen';
  });
  function naOefen(j, bericht){
    if (!j.club){ melding(j.fout || 'Dat lukte niet.'); return false; }
    club = j.club; if (j.liga){ liga = j.liga; C.zetExtra(liga.extra); }
    if (j.gespeeld){ wed = null; wedKeuze = { oefen: true }; naar('wedstrijd'); }
    else { melding(bericht); naar(scherm, 'stil'); }
    return true;
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('#cbOefen'), ja = e.target.closest('[data-oefenja]'), nee = e.target.closest('[data-oefennee]');
    if (b){
      var opt = $('cbOefenTegen').options[$('cbOefenTegen').selectedIndex], bot = opt && opt.getAttribute('data-bot') === '1', tekst = b.textContent;
      b.disabled = true; b.textContent = bot ? 'De wedstrijd wordt gespeeld...' : 'Uitnodiging versturen...';
      api('/oefen', { plek: +$('cbOefenTegen').value, bij: oefenBij }).then(function(j){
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
  /* ---------- meldingen: een seintje voor de aftrap en voor de vragen van vandaag (server/push.js) ----------
     Alleen als de browser het kan (op een iPhone pas als Clubbaas op het beginscherm staat) en de server een sleutel heeft.
     In localStorage staat het adres van het abonnement van dit apparaat (cb-push). */
  function pushKan(){ return !bordModus && !!club && !!club.push && !!club.push.sleutel && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function pushStaatAan(){ return pushKan() && Notification.permission === 'granted' && !!ls('cb-push'); }
  function pushSleutel(){ var t = atob(club.push.sleutel.replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
  function meldKaart(){
    if (!pushKan() || Notification.permission === 'denied') return '';
    if (pushStaatAan()){
      var so = club.push.soort || {};
      return '<details class="cb-kaart cb-meldkaart"><summary>Meldingen staan aan op dit apparaat</summary>' +
        '<label class="cb-meldkeuze"><input type="checkbox" data-meldsoort="wed"' + (so.wed !== false ? ' checked' : '') + '><span>Een uur voor de aftrap, ook in de beker: tegen wie je speelt</span></label>' +
        '<label class="cb-meldkeuze"><input type="checkbox" data-meldsoort="vragen"' + (so.vragen !== false ? ' checked' : '') + '><span>Om half vijf, als je die dag nog geen vragen hebt gedaan</span></label>' +
        '<label class="cb-meldkeuze"><input type="checkbox" data-meldsoort="bod"' + (so.bod !== false ? ' checked' : '') + '><span>Als een andere club een bod doet op een van je spelers</span></label>' +
        '<button type="button" class="cb-link" data-meld="uit">Meldingen uitzetten op dit apparaat</button></details>';
    }
    if (nu() - Number(ls('cb-push-weg') || 0) < 14 * 864e5) return '';
    return '<div class="cb-kaart cb-appkaart cb-meldkaart"><div class="cb-rij"><div class="cb-appkop"><img src="/clubbaas-192.png" alt=""><h3>Meldingen van je club</h3></div><button type="button" class="cb-link" data-meld="weg">niet nu</button></div>' +
      '<p class="cb-klein" style="margin:0">Krijg een seintje een uur voor de aftrap. En om half vijf, als je die dag nog geen vragen hebt gedaan.</p>' +
      '<button type="button" class="cb-knop cb-oker" data-meld="aan">Meldingen aan</button></div>';
  }
  /* het abonnement bij de browser halen en naar de server brengen */
  function pushAbonneer(opnieuw){
    return navigator.serviceWorker.ready.then(function(reg){
      return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushSleutel() }).catch(function(f){
        /* een oud abonnement met een andere sleutel: eerst weg, dan opnieuw */
        if (opnieuw) throw f;
        return reg.pushManager.getSubscription().then(function(oud){ if (!oud) throw f; return oud.unsubscribe().then(function(){ return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushSleutel() }); }); });
      });
    }).then(function(sub){
      return api('/push', { sub: sub.toJSON() }).then(function(j){
        if (!j.ok){ return sub.unsubscribe().catch(function(){}).then(function(){ throw new Error(j.fout || 'Dat lukte niet.'); }); }
        ls('cb-push', sub.endpoint); if (j.soort) club.push.soort = j.soort;
      });
    });
  }
  /* een keer per bezoek: staat het aan, dan moet het abonnement er nog zijn (de browser kan het vernieuwen of weggooien) */
  var pushGekeken = false;
  function pushBijhouden(){
    if (pushGekeken || !pushStaatAan()) return;
    pushGekeken = true;
    navigator.serviceWorker.ready.then(function(reg){ return reg.pushManager.getSubscription(); }).then(function(sub){
      if (sub && sub.endpoint === ls('cb-push')) return;
      var oud = ls('cb-push');
      return pushAbonneer(true).then(function(){ if (oud && oud !== ls('cb-push')) api('/push', { uit: oud }); });
    }).catch(function(){});
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-meld]'); if (!b) return;
    var wat = b.getAttribute('data-meld');
    if (wat === 'weg'){ ls('cb-push-weg', String(nu())); var k = b.closest('.cb-meldkaart'); if (k) k.remove(); return; }
    if (wat === 'aan'){
      b.disabled = true;
      Promise.resolve(Notification.requestPermission()).then(function(mag){
        if (mag !== 'granted') throw new Error('Je hebt meldingen niet toegestaan. Je kunt het later nog aanzetten in de instellingen van je browser.');
        return pushAbonneer();
      }).then(function(){ melding('Meldingen staan aan op dit apparaat.'); if (scherm === 'huis') tekenHuis(); })
        .catch(function(f){ melding((f && f.message && /[.!]$/.test(f.message) ? f.message : '') || 'Meldingen aanzetten lukte niet op dit apparaat.'); if (scherm === 'huis') tekenHuis(); });
      return;
    }
    if (wat === 'uit'){
      var adres = ls('cb-push') || '';
      ls('cb-push', '');
      navigator.serviceWorker.ready.then(function(reg){ return reg.pushManager.getSubscription(); }).then(function(sub){ if (sub){ adres = sub.endpoint; return sub.unsubscribe(); } }).catch(function(){})
        .then(function(){ if (adres) api('/push', { uit: adres }); melding('Meldingen staan uit op dit apparaat.'); if (scherm === 'huis') tekenHuis(); });
    }
  });
  document.addEventListener('change', function(e){
    if (!e.target.matches || !e.target.matches('[data-meldsoort]')) return;
    var so = {};
    document.querySelectorAll('[data-meldsoort]').forEach(function(x){ so[x.getAttribute('data-meldsoort')] = x.checked; });
    api('/push', { soort: so }).then(function(j){ if (j.ok && club.push) club.push.soort = j.soort; else melding(j.fout || 'Dat lukte niet.'); });
  });
  /* ---------- de eerste stappen van een nieuwe club: vier dingen doen, elk met een knop; wie ze alle vier deed, haalt een beloning op (/startklaar) ----------
     Alleen voor een jonge club (minder dan 15 antwoorden, hoogstens twee weken oud). Wat gedaan is, onthoudt het apparaat
     (cb-start-<moment waarop de club is gemaakt>); de vraag en de oefenwedstrijd leest hij ook uit de club zelf. Weg na Sluiten of als alles klaar is. */
  function startStaat(){
    var st = {}; try { st = JSON.parse(ls('cb-start-' + ((club && club.gemaakt) || '')) || '{}') || {}; } catch (e){ st = {}; }
    return st;
  }
  function startZet(wat){
    if (!club) return;
    var st = startStaat(); if (st[wat]) return;
    st[wat] = 1; ls('cb-start-' + (club.gemaakt || ''), JSON.stringify(st));
  }
  function startKaart(){
    if (!club) return '';
    var st = startStaat(); if (st.weg) return '';
    if ((club.antwoorden || 0) >= 15 || !club.gemaakt || nu() - club.gemaakt > 14 * 864e5) return '';
    if ((club.antwoorden || 0) > 0) st.vraag = 1;
    if (club.oefen || club.oefenOoit || (club.nieuws || []).some(function(n){ return n.s === 'oefen'; })) st.oefen = 1;
    if (club.weekdoel && club.weekdoel.vak) st.doel = 1;
    ls('cb-start-' + (club.gemaakt || ''), JSON.stringify(st));
    var l = liga || {}, stappen = [
      ['opst', 'Bekijk je elftal', 'Elf spelers staan al opgesteld. Kijk wie er speelt en kies je formatie.', 'Naar de opstelling', 'data-naar="opstelling"'],
      ['vraag', 'Beantwoord een vraag', 'Met goede antwoorden verdien je munten voor training, stadion en spelers.', 'Naar de vragen', 'data-naar="vragen"'],
      ['doel', 'Kies je weekdoel', 'Kies bij Vragen een vak voor deze week. Haal je het doel, dan krijgt je club een bonus.', 'Naar het weekdoel', 'data-naar="vragen"'],
      ['oefen', 'Speel een oefenwedstrijd', 'Kies een tegenstander uit je divisie. Het kost geen fitheid en telt niet mee.', 'Naar de oefenwedstrijd', 'data-startoefen="1"']];
    var klaar = stappen.filter(function(x){ return st[x[0]]; }).length, eerst = stappen.filter(function(x){ return !st[x[0]]; })[0];
    if (!eerst) return '<div class="cb-kaart cb-start klaar"><div class="cb-rij"><h2>Je club staat</h2>' + (club.startBeloond ? '<button type="button" class="cb-knop cb-rand cb-smal" data-startweg="1">Sluiten</button>' : '<button type="button" class="cb-knop cb-oker cb-smal" data-startklaar="1">Haal ' + R.startBeloning + ' munten op</button>') + '</div>' +
      '<p class="cb-klein" style="margin:0">Je hebt de vier eerste stappen gedaan.' + (l.volgende && !l.vakantie ? ' Je eerste wedstrijd is ' + tijdTekst(l.volgende) + '.' : '') + ' Onder Wat nu? staat steeds wat je het beste kunt doen.</p></div>';
    return '<div class="cb-kaart cb-start"><div class="cb-rij"><h2>Zo begin je</h2><span class="cb-klein">' + klaar + ' van 4 gedaan' + (club.startBeloond ? '' : ', daarna ' + R.startBeloning + ' munten') + ' · <button type="button" class="cb-link" data-startweg="1">overslaan</button></span></div>' +
      '<ol class="cb-startlijst">' + stappen.map(function(x, i){
        var af = !!st[x[0]], nu_ = x === eerst;
        return '<li class="' + (af ? 'af' : nu_ ? 'nu' : '') + '"><span class="cb-startnr" aria-hidden="true">' + (af ? '\u2713' : i + 1) + '</span><div><b>' + x[1] + '</b>' + (af ? '<span class="sronly"> (gedaan)</span>' : '') + '<span class="cb-klein">' + x[2] + '</span>' +
          (af ? '' : '<button type="button" class="cb-knop ' + (nu_ ? 'cb-koraal' : 'cb-rand') + ' cb-smal" ' + x[4] + '>' + x[3] + '</button>') + '</div></li>';
      }).join('') + '</ol></div>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#cbOefen')) startZet('oefen');
    if (e.target.closest('[data-startweg]')){ startZet('weg'); if (scherm === 'huis') tekenHuis(); return; }
    var sk = e.target.closest('[data-startklaar]');
    if (sk){ sk.disabled = true; api('/startklaar', {}).then(function(j){ if (j.club){ club = j.club; tekenBalk(); melding('Je club krijgt ' + R.startBeloning + ' munten. Veel succes!'); } else { melding(j.fout || 'Dat lukte niet.'); sk.disabled = false; } if (scherm === 'huis') tekenHuis(); }); return; }
    if (e.target.closest('[data-startoefen]')){ var k = document.querySelector('#cb-huis .cb-oefen'); if (k){ k.scrollIntoView({ behavior: 'smooth', block: 'center' }); k.classList.add('cb-licht'); setTimeout(function(){ k.classList.remove('cb-licht'); }, 1800); var kn = k.querySelector('#cbOefen'); if (kn) kn.focus({ preventScroll: true }); } }
  });
  function watNu(){
    var l = liga || {}, uit = [], z = basisZorgen(), sp = spoiler('competitie') || spoiler('beker');
    if (z.geschorst.length) uit.push(['schorst', 'In je basis staat een speler die niet kan spelen: ' + esc(z.geschorst[0].naam) + ' is ' + redenUit(z.geschorst[0]) + '.', 'Beste elf kiezen', 'data-huisbeste="1"']);
    else if (z.moe.length) uit.push(['moe', esc(z.moe[0].naam) + (z.moe.length > 1 ? ' en nog ' + (z.moe.length - 1) : '') + ' ' + (z.moe.length > 1 ? 'zijn' : 'is') + ' bij de aftrap erg moe.', 'Beste elf kiezen', 'data-huisbeste="1"']);
    if (sp) uit.push(['kijk', 'Je ' + (sp.s === 'beker' ? 'bekerwedstrijd' : 'wedstrijd') + ' tegen ' + esc(sp.tegen) + ' is gespeeld.', 'Kijk hem terug', 'data-kijk="' + esc(wedSleutel(sp)) + '"']);
    if ((club.dag || 0) < R.dagMax) uit.push(['vragen', 'Je kunt vandaag nog ' + (R.dagMax - (club.dag || 0)) + ' munten verdienen met vragen.', 'Vragen beantwoorden', 'data-naar="vragen"']);
    if (club.bod) uit.push(['bod', esc(club.bod.club) + ' biedt ' + munt(club.bod.prijs) + ' munten op ' + esc(club.bod.naam) + '.', 'Bekijk het bod', 'data-naar="transfers"']);
    if (l.vs && l.vs.in) uit.push(['vs', l.vs.in === 1 ? 'Een andere club wil een van je spelers kopen of huren.' : l.vs.in + ' voorstellen van andere clubs voor je spelers.', 'Bekijk het voorstel', 'data-naar="transfers"']);
    /* een uitnodiging voor een oefenwedstrijd van een klasgenoot: meteen accepteren kan hier ook */
    { var oo = club.oefen && club.oefen.d === C.dagVan(nu()) ? club.oefen : null, oefOver = R.oefenPerDag - (oo ? oo.n || 1 : 0), un = ((l.oefen || {}).uitnodigingen || []);
      if (un.length && oefOver > 0) uit.push(['oefen', esc(un[0].naam) + ' nodigt je uit voor een oefenwedstrijd' + (un.length > 1 ? ' (en nog ' + (un.length - 1) + ' ' + (un.length > 2 ? 'andere clubs' : 'andere club') + ')' : '') + '. Hij telt niet mee en kost geen fitheid.', 'Accepteren', 'data-oefenja="' + esc(un[0].code) + '"']); }
    if (l.vs && l.vs.tegen) uit.push(['tegen', 'Je kreeg een tegenbod op je voorstel.', 'Bekijk het tegenbod', 'data-naar="transfers"']);
    if (l.voorspel && l.voorspel.wedstrijden.length && l.voorspel.wedstrijden.some(function(w){ return !w.k; })) uit.push(['voorspel', 'Voorspel de uitslagen van ronde ' + l.voorspel.ronde + ' en verdien munten.', 'Voorspellen', 'data-naar="stand"']);
    if (!club.doel && R.doelKan(club.szRonde, nu())) uit.push(['doel', 'Kies een doel voor dit seizoen. Zo win je met je club, ook als je niet elke wedstrijd wint.', 'Doel kiezen', 'data-doelnaar="1"']);
    var vrij = R.trainingen(club.complex) - club.jobs.filter(function(j){ return /^tr\./.test(j.wat); }).length;
    if (vrij > 0) uit.push(['training', 'Er ' + (vrij === 1 ? 'is een trainingsveld' : 'zijn ' + vrij + ' trainingsvelden') + ' vrij.', 'Naar de training', 'data-naartraining="1"']);
    /* wat je deze ronde al gedaan hebt: taken die eerder op de lijst stonden en nu weg zijn, krijgen een vinkje */
    var ronde = (l.tegen && l.tegen.ronde) || ((l.ronde || 0) + 1), sl = 'cb-watnu-' + (club.id || ''), sleutel = (l.seizoen || 1) + ':' + ronde, bewaard = null;
    try { bewaard = JSON.parse(ls(sl) || 'null'); } catch (e){ bewaard = null; }
    if (!bewaard || bewaard.k !== sleutel) bewaard = { k: sleutel, ids: [] };
    var nu_ = uit.map(function(x){ return x[0]; });
    nu_.forEach(function(id){ if (bewaard.ids.indexOf(id) < 0) bewaard.ids.push(id); });
    ls(sl, JSON.stringify(bewaard));
    var klaar = bewaard.ids.filter(function(id){ return nu_.indexOf(id) < 0 && WATNU_KLAAR[id]; });
    var totaal = klaar.length + uit.length;
    var kop = '<div class="cb-rij"><h3>Wat nu?</h3><button type="button" class="cb-link" data-rondleiding="1">rondleiding</button></div>';
    var tel = totaal >= 2 ? '<div class="cb-watnu-tel"><span>Ronde ' + ronde + ': <b>' + klaar.length + ' van ' + totaal + '</b> klaar</span><span class="cb-watnu-meter" role="img" aria-label="' + klaar.length + ' van ' + totaal + ' klaar"><i style="width:' + Math.round(100 * klaar.length / totaal) + '%"></i></span></div>' : '';
    var vinkjes = klaar.length ? '<ul class="cb-watnu-klaar" aria-label="Al gedaan">' + klaar.slice(0, 5).map(function(id){ return '<li><i aria-hidden="true">\u2713</i>' + WATNU_KLAAR[id] + '</li>'; }).join('') + '</ul>' : '';
    if (!uit.length) return '<div class="cb-kaart cb-watnu rustig">' + kop + tel + '<p class="cb-watnu-groot">' + (klaar.length ? 'Alles klaar voor ronde ' + ronde + '.' : 'Alles staat klaar voor de volgende wedstrijd.') + '</p>' +
      '<p class="cb-klein" style="margin:0">' + (l.volgende && !l.vakantie ? 'Tot ' + tijdTekst(l.volgende) + '. ' : '') + 'Kijk in de krant wat er speelt, of kies een oefenwedstrijd.</p>' + vinkjes + '</div>';
    var eerst = uit[0];
    return '<div class="cb-kaart cb-watnu">' + kop + tel + '<div class="cb-watnu-eerst"><p class="cb-watnu-groot">' + eerst[1] + '</p><button type="button" class="cb-knop cb-koraal" ' + eerst[3] + '>' + eerst[2] + '</button></div>' +
      (uit.length > 1 ? '<ul>' + uit.slice(1, 4).map(function(x){ return '<li><span>' + x[1] + '</span><button type="button" class="cb-knop cb-rand cb-smal" ' + x[3] + '>' + x[2] + '</button></li>'; }).join('') + '</ul>' : '') + vinkjes + '</div>';
  }
  var WATNU_KLAAR = { schorst: 'Je elftal kan spelen', moe: 'Je elftal is fit genoeg', kijk: 'Wedstrijd teruggekeken', vragen: 'Munten van vandaag verdiend', bod: 'Bod op je speler afgehandeld', vs: 'Voorstel afgehandeld', oefen: 'Uitnodiging voor een oefenwedstrijd beantwoord', tegen: 'Tegenbod afgehandeld', voorspel: 'Uitslagen voorspeld', doel: 'Seizoensdoel gekozen', training: 'Trainingsvelden bezet' };
  /* het seizoensdoel: kiezen tot en met ronde doelTot, daarna een strook met de stand en waar je doel ligt */
  var doelKies = false;
  function doelDag(){ var t = new Date(R.doelOpenTot + 'T12:00:00Z'); return ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][t.getUTCDay()] + ' ' + t.getUTCDate() + ' ' + ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'][t.getUTCMonth()]; }
  function doelKaart(){
    var l = liga || {}, stand = l.clubs || [], van = stand.length || R.perDivisie, d = club.doel, kan = R.doelKan(club.szRonde, nu());
    var totTekst = R.doelOpenTot && C.dagVan(nu()) <= R.doelOpenTot ? 'tot en met ' + doelDag() : 'tot en met speelronde ' + R.doelTot;
    if (!d && !kan) return '';
    if (!d || doelKies){
      return '<div class="cb-kaart cb-doelkaart" id="cbDoel"><div class="cb-rij"><h3>Kies je seizoensdoel</h3>' + (d ? '<button type="button" class="cb-link" data-doelterug="1">annuleren</button>' : '') + '</div>' +
        '<p class="cb-klein" style="margin:0"><b>Je seizoensdoel is hoe jij wint met je club.</b> Niet elke club kan kampioen worden. Kies een doel dat bij je club past: haal je het, dan heb je je seizoen gewonnen en krijg je munten, ook als je onderweg wedstrijden verliest. Hoe moeilijker, hoe meer. Kiezen of wijzigen kan ' + totTekst + '.</p>' +
        '<div class="cb-doelkeus">' + C.DOELEN.map(function(x){ var g = C.doelGrens(x[0], van), aan = d && d.k === x[0];
          return '<button type="button" class="cb-doelknop' + (aan ? ' aan' : '') + '" data-doel="' + x[0] + '"' + (aan ? ' aria-pressed="true"' : '') + '><b>' + esc(x[1]) + '</b><span>' + (g === 1 ? 'eerste plek' : 'bij de eerste ' + g) + '</span><em>+' + munt(x[3]) + '</em></button>'; }).join('') + '</div></div>';
    }
    var x = C.doel(d.k), g = C.doelGrens(d.k, van), mi = stand.findIndex(function(c){ return c.jij; }), plek = mi + 1, ik = stand[mi];
    var bezig = stand.some(function(c){ return (c.w || 0) + (c.g || 0) + (c.v || 0) > 0; }), sp = spoiler('competitie'), toon = bezig && !sp && plek > 0;
    var cellen = '';
    for (var i = 1; i <= van; i++) cellen += '<i class="' + (i <= g ? 'zone' : '') + (toon && i === plek ? ' jij' : '') + '"' + (toon && i === plek ? ' title="Hier sta jij"' : '') + '>' + i + '</i>';
    var grensClub = stand[g - 1], achter = toon && grensClub && ik ? grensClub.p - ik.p : 0;
    var tekst = !toon ? (sp ? 'Kijk eerst je laatste wedstrijd terug, dan zie je hier waar je staat.' : 'Na de eerste speelronde zie je hier waar je staat.')
      : plek <= g ? '<b class="cb-doelok">Op koers.</b> Je staat ' + plek + 'e' + (g > 1 ? ' en je wilt bij de eerste ' + g + ' eindigen' : '') + '.' + (stand[g] && ik ? ' Je hebt ' + (ik.p - stand[g].p) + (ik.p - stand[g].p === 1 ? ' punt' : ' punten') + ' voorsprong op de eerste club eronder.' : '')
      : '<b class="cb-doelnog">Nog ' + (plek - g) + (plek - g === 1 ? ' plek' : ' plekken') + ' omhoog.</b> Je staat ' + plek + 'e' + (achter > 0 ? ', ' + achter + (achter === 1 ? ' punt' : ' punten') + ' achter de ' + g + 'e plek' : '') + '.';
    return '<div class="cb-kaart cb-doelkaart" id="cbDoel"><div class="cb-rij"><h3>Seizoensdoel: ' + esc(x[1].toLowerCase()) + '</h3>' + (kan ? '<button type="button" class="cb-link" data-doelwijzig="1">wijzigen</button>' : '') + '</div>' +
      '<div class="cb-doelstrook" role="img" aria-label="Stand met ' + van + ' plekken; je doel is plek 1' + (g > 1 ? ' tot en met ' + g : '') + (toon ? '; je staat ' + plek + 'e' : '') + '">' + cellen + '</div>' +
      '<p class="cb-doeltekst">' + tekst + '</p><p class="cb-doelwin">Zo win jij dit seizoen: ' + esc(x[2].charAt(0).toLowerCase() + x[2].slice(1)).replace(/\.$/, '') + '. Een verloren wedstrijd is niet erg, zolang je je doel maar haalt.</p>' +
      '<span class="cb-klein">Haal je het, dan krijg je ' + munt(x[3]) + ' munten.' + (kan ? ' Past een ander doel beter bij je club? Wijzigen kan ' + totTekst + '.' : '') + '</span></div>';
  }
  document.addEventListener('click', function(e){ if (e.target.closest('[data-doelterug]')){ doelKies = false; tekenHuis(); } });
  /* je elftal in een oogopslag: wie er in de basis staat, hoe sterk en hoe fit (nu en bij de aftrap) */
  function elftalKaart(){
    var t = club, b = t.basis.map(speler).filter(Boolean), z = basisZorgen();
    var kw = b.length ? Math.round(b.reduce(function(a, s){ return a + s.kw; }, 0) / b.length) : 0;
    var fNu = selectieFit(), fAf = b.length ? Math.round(b.reduce(function(a, s){ return a + fitAftrap(s); }, 0) / b.length) : 100;
    var talent = t.spelers.some(function(s){ return s.jeugd && s.kw < s.pot; }), nog = R.jeugdVraagPer - (t.talentV || 0);
    return '<div class="cb-kaart cb-elftal"><div class="cb-rij"><h3>Je elftal</h3><button type="button" class="cb-link" data-naar="opstelling">opstelling</button></div>' +
      '<div class="cb-elftal-gz" aria-hidden="true">' + b.map(function(s){ return gezicht(s.naam, 26, s.pos); }).join('') + '</div>' +
      '<div class="cb-elftal-cijfers"><div><b>' + kw + '</b><span>kwaliteit van je basis</span></div><div><b>' + fAf + '%</b><span>fit bij de aftrap' + (fNu < fAf ? ' (nu ' + fNu + '%)' : '') + '</span></div><div><b>' + t.spelers.length + '</b><span>van ' + R.selectieMax(t.complex) + ' spelers</span></div></div>' +
      '<div class="cb-meter" role="img" aria-label="Fit bij de aftrap: ' + fAf + ' procent"><i style="width:' + fAf + '%;background:' + fitKleur(fAf) + '"></i></div>' +
      (z.geschorst.length ? '<p class="cb-elftal-let">' + z.geschorst.map(function(s){ return esc(s.naam) + ' is ' + redenUit(s); }).join(', ') + '.</p>' : z.moe.length ? '<p class="cb-elftal-let">' + z.moe.length + (z.moe.length > 1 ? ' basisspelers zijn' : ' basisspeler is') + ' bij de aftrap erg moe.</p>' : '') +
      (talent ? '<p class="cb-klein" style="margin:0"><i class="cb-talent">talent</i> Nog ' + nog + ' goede ' + (nog === 1 ? 'antwoord' : 'antwoorden') + ' tot je talent een punt groeit.</p>' : '') +
      '<button type="button" class="cb-knop cb-rand cb-smal" data-huisbeste="1">Beste elf kiezen</button></div>';
  }
  /* supporters, kort: hoeveel, wat de laatste wedstrijd deed en hoe vol de tribune zit */
  function supportersKort(t){
    var fans = t.fans || R.fansStart, vorig = t.fansVorig || fans, d = fans - vorig, plaatsen = R.plaatsen(t.stadion), toe = C.toeschouwers(fans, t.stadion), vul = Math.min(100, Math.round(100 * toe / plaatsen));
    return '<div class="cb-fans"><div class="cb-rij"><span><b>' + munt(fans) + '</b> supporters</span>' + (d ? '<span class="cb-fans-d ' + (d > 0 ? 'op' : 'af') + '">' + (d > 0 ? '+' : '&minus;') + munt(Math.abs(d)) + '</span>' : '') + '</div>' +
      '<div class="cb-meter" role="img" aria-label="Tribune ' + vul + ' procent vol"><i style="width:' + vul + '%;background:' + (fans >= plaatsen ? '#F26749' : '#83A5F2') + '"></i></div>' +
      '<span class="cb-klein">' + (fans >= plaatsen ? 'Uitverkocht!' : munt(toe) + ' van de ' + munt(plaatsen) + ' plaatsen bezet') + ((t.reeks || {}).ong >= 3 ? ' · ' + t.reeks.ong + ' duels ongeslagen' : '') + '</span></div>';
  }
  function huisBeste(){
    var o = nieuweOpst();
    o.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: fitAftrap(s), fitT: nu(), geschorst: weg(s) }; }), o.formatie, nu());
    api('/opstelling', o).then(function(j){ if (j.club){ club = j.club; opst = null; tekenBalk(); tabs(); tekenHuis(); melding('Je beste elf staat klaar voor de volgende wedstrijd.'); } else melding(j.fout || 'Dat lukte niet.'); });
  }
  document.addEventListener('click', function(e){
    var hs = e.target.closest('[data-huisset]');
    if (hs){
      var st = (club.opstSets || [])[+hs.getAttribute('data-huisset')]; if (!st || setActief(st)) return;
      var o = nieuweOpst(), n = zetSet(o, st);
      hs.disabled = true;
      api('/opstelling', o).then(function(j){ if (j.club){ club = j.club; opst = null; tekenBalk(); tabs(); tekenHuis(); melding(st.naam + ' staat klaar voor de volgende wedstrijd.' + (n < 11 ? ' Niet iedereen zit nog in je selectie; de assistent heeft de gaten opgevuld.' : '')); } else { melding(j.fout || 'Dat lukte niet.'); hs.disabled = false; } });
      return;
    }
    if (e.target.closest('[data-doelwijzig]')){ doelKies = true; tekenHuis(); var dk = $('cbDoel'); if (dk) dk.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (e.target.closest('[data-doelnaar]')){ var dn = $('cbDoel'); if (dn){ dn.scrollIntoView({ behavior: 'smooth', block: 'center' }); dn.classList.add('cb-licht'); setTimeout(function(){ dn.classList.remove('cb-licht'); }, 1600); } return; }
    var dg = e.target.closest('[data-doel]');
    if (dg){
      dg.disabled = true;
      api('/doel', { k: dg.getAttribute('data-doel') }).then(function(j){ if (j.club){ club = j.club; doelKies = false; tekenHuis(); melding('Je doel voor dit seizoen: ' + C.doel(club.doel.k)[1].toLowerCase() + '. Succes!'); } else { melding(j.fout || 'Dat lukte niet.'); dg.disabled = false; } });
      return;
    }
    if (e.target.closest('[data-huisbeste]')){ huisBeste(); return; }
    if (e.target.closest('[data-naarverkoop]')){
      if (scherm !== 'transfers') naar('transfers');
      setTimeout(function(){ var s = $('cbSelectie'); if (!s) return; s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.classList.add('cb-licht'); setTimeout(function(){ s.classList.remove('cb-licht'); }, 1600); }, 60);
    }
    var kt = e.target.closest('[data-kaveltoch]'); if (kt){ kavelToch[kt.getAttribute('data-kaveltoch')] = 1; tekenTransfers(); }
    if (e.target.closest('[data-naartraining]')){ var tr = document.querySelector('.cb-train'); if (tr){ tr.scrollIntoView({ behavior: 'smooth', block: 'center' }); tr.classList.add('cb-licht'); setTimeout(function(){ tr.classList.remove('cb-licht'); }, 1600); } }
  });
  /* het kerstcadeau van vandaag: een laag over het spel met de doos. Opent vanzelf als je Clubbaas opent en er een cadeau
     ligt (cadeauAuto). Wie 'Later' kiest, vindt het terug als pakje in de kop (tekenBalk). Wat erin zit, weet alleen de
     server: de pagina hoort het pas na het uitpakken. Moet je eerst een speler kiezen, dan vraagt de server daarom. */
  function cadeauDicht(){ var l = $('cbKlaag'); if (l){ l.remove(); document.removeEventListener('keydown', cadeauToets); } }
  function cadeauToets(e){ if (e.key === 'Escape') cadeauDicht(); }
  function cadeauConfetti(){
    var kl = ['#F26749', '#EA9836', '#D4A93A', '#204ECF', '#83A5F2', '#FBF6F1'], h = '';
    for (var i = 0; i < 36; i++) h += '<i style="left:' + (4 + (i * 53) % 92) + '%;background:' + kl[i % kl.length] + ';--dl:' + ((i * 37) % 60 / 100).toFixed(2) + 's;--du:' + (1.5 + (i * 29) % 12 / 10).toFixed(1) + 's;--dr:' + ((i * 71) % 90 - 45) + 'px"></i>';
    return h;
  }
  /* de doos in 3D, met alleen css: een bak van vijf vlakken, een los deksel met een strik, en licht dat eruit komt als hij open gaat */
  function cadeau3d(){
    var zij = '<i class="v voor"></i><i class="v achter"></i><i class="v links"></i><i class="v rechts"></i>';
    return '<div class="cb-k3d" id="cbKdoos"><div class="cb-k3-draai"><div class="cb-k3-schaduw"></div>' +
      '<div class="cb-k3-doos">' + zij + '<i class="v bodem"></i><i class="cb-k3-gloed"></i><i class="cb-k3-straal a"></i><i class="cb-k3-straal b"></i></div>' +
      '<div class="cb-k3-deksel">' + zij + '<i class="v boven"></i><span class="cb-k3-strik"><i class="a"></i><i class="b"></i><i class="knoop"></i></span></div>' +
      '</div></div>';
  }
  function toonCadeau(){
    var k = club && club.cadeau; if (!k || k.open) return;
    cadeauDicht();
    var l = document.createElement('div'); l.className = 'cb-klaag'; l.id = 'cbKlaag'; l.setAttribute('role', 'dialog'); l.setAttribute('aria-modal', 'true'); l.setAttribute('aria-label', 'Kerstcadeau');
    l.innerHTML = '<div class="cb-klaag-in"><div class="cb-kconf" id="cbKconf" aria-hidden="true"></div><div class="cb-kdoos" aria-hidden="true">' + cadeau3d() + '</div>' +
      '<span class="cb-hand">dag ' + k.nr + ' van ' + k.van + '</span><h2 id="cbKkop">Er ligt een kerstcadeau voor je club</h2><div class="cb-klaag-tekst" id="cbKtekst"><p>Wat erin zit, zie je als je het uitpakt. Het kan alleen vandaag.</p></div>' +
      '<div class="cb-klaag-knoppen" id="cbKknoppen"><button type="button" class="cb-knop cb-oker" id="cbKpak">Pak uit</button><button type="button" class="cb-link" id="cbKlater">Later</button></div></div>';
    document.body.appendChild(l); document.addEventListener('keydown', cadeauToets);
    var pak = $('cbKpak'); if (pak) pak.focus({ preventScroll: true });
  }
  function cadeauKlaar(j){
    club = j.club; opst = null; tekenBalk(); if (scherm === 'huis') tekenHuis();
    var k = club.cadeau || {}, c = { titel: k.titel, tekst: k.tekst };
    $('cbKdoos').classList.add('open'); $('cbKconf').innerHTML = cadeauConfetti(); $('cbKlaag').classList.add('uit');
    $('cbKkop').textContent = c.titel || 'Uitgepakt';
    $('cbKtekst').innerHTML = '<p>' + (k.naam ? esc(k.naam) + ' gaat van ' + k.vanKw + ' naar ' + k.naarKw + '.' : esc(c.tekst || '')) + '</p><p class="cb-klein">' + (k.nr < k.van ? 'Morgen ligt er weer een cadeau.' : 'Dat was het laatste cadeau. Fijne kerstvakantie!') + '</p>';
    $('cbKknoppen').innerHTML = '<button type="button" class="cb-knop cb-oker" id="cbKlater">Mooi!</button>'; $('cbKlater').focus({ preventScroll: true });
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-cadeau]')){ toonCadeau(); return; }
    if (e.target.closest('#cbKlater') || e.target.id === 'cbKlaag'){ cadeauDicht(); return; }
    var b = e.target.closest('#cbKpak'), kies = e.target.closest('[data-kkies]');
    if (!b && !kies) return;
    if (!club || !club.cadeau) return;
    var knop = b || kies; knop.disabled = true;
    api('/cadeau', kies ? { speler: kies.getAttribute('data-kkies') } : {}).then(function(j){
      if (!$('cbKlaag')) { if (j.club){ club = j.club; tekenBalk(); if (scherm === 'huis') tekenHuis(); } return; }
      if (j.kies){
        /* de doos gaat open en je kiest zelf wie de training krijgt */
        $('cbKdoos').classList.add('open'); $('cbKlaag').classList.add('kies'); $('cbKkop').textContent = j.titel || 'Kies een speler';
        $('cbKtekst').innerHTML = '<p>Kies wie ' + j.plus + ' punten beter wordt.</p><div class="cb-kkies">' + club.spelers.filter(function(s){ return !s.huur && s.kw < 99; }).sort(function(x, y){ return y.kw - x.kw; }).map(function(s){
          return '<button type="button" data-kkies="' + esc(s.id) + '">' + gezicht(s.naam, 30, s.pos) + '<span><b>' + esc(s.naam) + '</b><small>' + esc(s.pos) + ' · ' + s.kw + ' wordt ' + Math.min(99, s.kw + j.plus) + '</small></span></button>'; }).join('') + '</div>';
        $('cbKknoppen').innerHTML = '<button type="button" class="cb-link" id="cbKlater">Later kiezen</button>';
        return;
      }
      if (!j.club){ melding(j.fout || 'Dat lukte niet.'); knop.disabled = false; return; }
      $('cbKlaag').classList.remove('kies'); cadeauKlaar(j);
    });
  });
  /* bij het openen van Clubbaas: het cadeau komt vanzelf in beeld, zodra er geen ander venster open staat */
  function cadeauAuto(n){
    if (!club || !club.cadeau || club.cadeau.open || $('cbKlaag')) return;
    if (document.querySelector('dialog[open]') || scherm === 'wedstrijd' || scherm === 'vragen'){ if ((n || 0) < 120) setTimeout(function(){ cadeauAuto((n || 0) + 1); }, 1000); return; }
    toonCadeau();
  }
  function tekenHuis(){
    if (!club) return;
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
        '<p class="cb-rv-beker' + (rv.beker === 'ik' ? ' ik' : '') + '">' + bekerIcoon(20, rv.beker === 'ik' ? '#D4A93A' : '#83A5F2') + '<span>' + (rv.beker === 'ik' ? '<b>De Derbybeker staat bij jou.</b> Verlies je de volgende derby, dan verhuist hij.' : rv.beker === 'rivaal' ? '<b>De Derbybeker staat bij ' + esc(rv.naam) + '.</b> Win de volgende derby en hij is van jou: +' + R.derbyBeker + ' munten.' : '<b>De Derbybeker is nog van niemand.</b> Wie de eerstvolgende derby wint, krijgt hem.') + '</span></p>' +
        ((rv.lijst || []).length ? '<ul class="cb-rv-lijst" aria-label="De laatste derby\'s">' + rv.lijst.slice().reverse().map(function(x){ return '<li class="' + x.u + '"><b>' + x.voor + '-' + x.tegen + '</b><span>' + (x.thuis ? 'thuis' : 'uit') + ', ' + new Date(x.t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }) + '</span><i>' + ({ w: 'gewonnen', g: 'gelijk', v: 'verloren' })[x.u] + '</i></li>'; }).join('') + '</ul>' : '') +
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
    var wedstrijd = l.vakantie && !tg ? '' : '<div class="cb-kaart cb-huiswed"><div class="cb-rij"><h3>' + (tg ? (tg.beker ? esc(tg.beker) + ', ' + esc(tg.rondeNaam || '') : 'Ronde ' + tg.ronde + ' van ' + rondes()) : 'Volgende wedstrijd') + '</h3><span class="cb-klein">' + (tg ? (tg.vrij ? 'vrij' : tg.thuis ? 'thuis' : 'uit') + ' · ' : '') + dagKort((tg && tg.tijd) || l.volgende || C.volgendeWedstrijd(nu())) + ' ' + uurTekst((tg && tg.tijd) || l.volgende || C.volgendeWedstrijd(nu())) + '</span></div>' +
      (tg && tg.vrij ? '<p class="cb-klein" style="margin:0">Deze ronde ben je vrij. Je speelt vriendschappelijk tegen een computerclub: telt niet mee en kost geen fitheid, maar levert wel munten op.</p>' : '') +
      (tg && !tg.vrij ? '<div class="cb-duel"><div>' + logo(tg.thuis ? t : tg, 40) + '<b>' + esc(tg.thuis ? t.naam : tg.naam) + '</b></div><span class="cb-tegen">tegen</span><div>' + logo(tg.thuis ? tg : t, 40) + '<b>' + esc(tg.thuis ? tg.naam : t.naam) + '</b></div></div>' : '') +
      '<div class="cb-aftel"><b id="cbAftel">' + duur((l.volgende || C.volgendeWedstrijd(nu())) - nu()) + '</b><span>tot de aftrap</span></div>' +
      ((t.opstSets || []).length ? '<div class="cb-huissets"><span class="cb-klein">Snel kiezen</span>' + t.opstSets.map(function(x, i){ var aan = setActief(x); return '<button type="button" class="cb-knop cb-smal ' + (aan ? 'cb-oker' : 'cb-rand') + '" data-huisset="' + i + '" aria-pressed="' + aan + '" title="' + esc(x.formatie) + '">' + esc(x.naam) + '</button>'; }).join('') + '</div>' : '') +
      '<button type="button" class="cb-knop cb-rand cb-smal" data-naar="opstelling">Opstelling en tactiek</button>' +
      (function(){ var dn = tg && tg.beker ? l.tegenComp : l.daarna, dt = tg && tg.beker ? (l.volgende || C.volgendeWedstrijd(nu())) : C.daarna(nu()); return dn ? '<span class="cb-klein">Daarna: ' + dagKort(dt) + ', ' + (dn.vrij ? 'vrij' : (dn.thuis ? 'thuis tegen ' : 'uit bij ') + esc(dn.naam)) + '</span>' : ''; })() + '</div>';
    var ministand = '<div class="cb-kaart"><div class="cb-rij"><h3>' + C.divNaam(t.div || 1) + '</h3><button type="button" class="cb-link" data-naar="stand">hele stand</button></div>' +
      (rij.length ? '<ol class="cb-ministand">' + rij.map(function(x){ return '<li' + (x.jij ? ' class="jij"' : '') + '><span>' + (stand.indexOf(x) + 1) + '</span><i style="background:' + x.k1 + '"></i><b>' + esc(x.naam) + '</b><em>' + x.p + '</em></li>'; }).join('') + '</ol>' : '<p class="cb-klein" style="margin:0">Na de eerste speelronde staat hier de stand.</p>') + '</div>';
    var training = C.TRAINING.map(function(x){ var n = t.tr[x.id] || 1; return '<div class="cb-deel"><div class="cb-station">' + stationSvg(x.id, n) + '</div><b>' + x.naam + '</b><span class="cb-klein">' + x.uit + '</span>' + pips(n, R.maxTraining(t.complex)) + upgradeKnop('tr.' + x.id, n) + '</div>'; }).join('');
    var velden = R.trainingen(t.complex), tjobs = t.jobs.filter(function(j){ return /^tr\./.test(j.wat); }), bjob = t.jobs.filter(function(j){ return !/^tr\./.test(j.wat); })[0], jobs = '';
    function jobHtml(j, kop){ var pct = Math.max(0, Math.min(100, 100 - 100 * (j.eind - nu()) / Math.max(1, j.duur))); return '<div class="cb-job"><div class="cb-job-kop"><b>' + kop + ' · ' + esc(watTekst(j.wat)) + ' ' + j.naar + '</b><span data-eind="' + j.eind + '">' + duur(j.eind - nu()) + '</span></div><div class="cb-meter"><i style="width:' + pct.toFixed(1) + '%"></i></div><button type="button" class="cb-knop cb-blauw cb-smal" data-naar="vragen" data-job="' + j.id + '">Versnellen met vragen</button></div>'; }
    for (var i = 0; i < velden; i++) jobs += tjobs[i] ? jobHtml(tjobs[i], 'Veld ' + (i + 1)) : '<div class="cb-job cb-vrij">Trainingsveld ' + (i + 1) + ' is vrij. Kies hierboven een training.</div>';
    if (bjob) jobs += jobHtml(bjob, 'Bouw');
    var nieuws = (t.nieuws || []).slice(0, 3).map(nieuwsRegel).join(''), sp = spoiler('competitie');
    if (sp) ministand = '<div class="cb-kaart"><div class="cb-rij"><h3>' + C.divNaam(t.div || 1) + '</h3></div><p class="cb-klein" style="margin:0">De stand zie je als je je laatste wedstrijd hebt gekeken. <button type="button" class="cb-link" data-kijk="' + esc(wedSleutel(sp)) + '">Nu kijken</button></p></div>';
    var volgendStadion = t.stadion < R.stadionMax ? 'Niveau ' + (t.stadion + 1) + ': ' + R.tribune(t.stadion + 1) + ', ' + R.recette(t.stadion + 1) + ' munten per thuiswedstrijd.' : 'Je stadion is af.';
    var stadion = '<div class="cb-kaart cb-bouwkaart"><div class="cb-rij"><h3>' + (t.stadionNaam ? esc(t.stadionNaam) : 'Stadion') + '</h3><span class="cb-klein">niveau ' + t.stadion + ' · ' + munt(R.plaatsen(t.stadion)) + ' plaatsen</span></div><div class="cb-stadionplaat">' + stadionSvg(t.stadion, t) + '</div>' +
      supportersKort(t) + '<span class="cb-klein">Elke thuiswedstrijd: +' + R.recette(t.stadion) + ' munten. ' + volgendStadion + '</span>' + upgradeKnop('stadion', t.stadion) + '</div>';
    var complex = '<div class="cb-kaart cb-bouwkaart"><div class="cb-rij"><h3>Trainingscomplex</h3><span class="cb-klein">niveau ' + t.complex + ' · ' + velden + (velden === 1 ? ' veld' : ' velden') + '</span></div><div class="cb-stadionplaat">' + complexSvg(t.complex, t, tjobs.length, !!(bjob && bjob.wat === 'complex')) + '</div>' +
      '<span class="cb-klein">' + (t.complex < R.complexMax ? 'Niveau ' + (t.complex + 1) + ': training tot ' + R.maxTraining(t.complex + 1) + (R.trainingen(t.complex + 1) > velden ? ', een veld erbij' : '') + ' en ' + R.selectieMax(t.complex + 1) + ' plekken in je selectie.' : 'Je complex is af.') + '</span>' + upgradeKnop('complex', t.complex) + '</div>';
    /* een nieuwe club ziet eerst de drie eerste stappen; de kaarten over de app en de meldingen komen daarna */
    var start = startKaart();
    $('cb-huis').innerHTML = '<h2 class="sronly">Clubhuis</h2>' + (start || appKaart() + (pushStaatAan() ? '' : meldKaart())) +
      '<div class="cb-huiskop">' + watNu() + wedstrijd + elftalKaart() + '</div>' +
      '<div class="cb-huis">' +
        '<section class="cb-kol cb-midden" aria-label="Training en bouw">' + persKaart() +
          '<div class="cb-kaart"><div class="cb-rij"><h3>Training</h3><span class="cb-klein">geldt voor het hele elftal · ' + velden + (velden === 1 ? ' trainingsveld' : ' trainingsvelden') + '</span></div><div class="cb-train">' + training + '</div><div class="cb-jobs">' + jobs + '</div></div>' +
          '<div class="cb-bouw">' + stadion + complex + medischKaart(t) + academieKaart(t) + '</div></section>' +
        '<section class="cb-kol" aria-label="Je club en je divisie">' + kerstKaart + superKaart + bekerKaart() + legendeKaart(false) + ministand + doelKaart() + rivaalKaart + oefenKaart() +
          (nieuws ? '<div class="cb-kaart"><div class="cb-rij"><h3>Nieuws van je club</h3><button type="button" class="cb-link" data-naar="krant">krant</button></div><ul class="cb-nieuws">' + nieuws + '</ul></div>' : '') + '</section></div>';
    if (pushStaatAan()) $('cb-huis').insertAdjacentHTML('beforeend', meldKaart());
    pushBijhouden();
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
    if (w2 === 'oefen' || w2.indexOf('oefen:') === 0){ wedKeuze = { oefen: true, sl: w2.slice(6) }; naar('wedstrijd'); return; }
    var x = w2.split('|'); wedKeuze = { dag: x[0], div: +x[1], m: +x[2] }; if (x[3]) wedKeuze.spring = +x[3]; naar('wedstrijd');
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
        '<label class="cb-veld"><span>' + (vak === 'topo' ? 'Kaart' : 'Onderdeel') + '</span><select id="cbDeel">' + deelOpties(vak) + '</select></label>' +
        '<label class="cb-veld"><span>Niveau</span><select id="cbNiv">' + NIVEAUS.map(function(v){ return '<option value="' + v[0] + '"' + (v[0] === niv ? ' selected' : '') + '>' + v[1] + ' · ' + R.perGoed[v[0]] + ' munten</option>'; }).join('') + '</select></label>' + vakWaarschuwing(vak) + '</div>' + weekdoelKaart() + zwakKaart(vak) + kampKaart() + weekKaart() +
      '<div class="cb-kaart"><h3>Wat je versnelt</h3>' + (club.jobs.length ? '<label class="cb-veld"><span class="sronly">Training of bouw</span><select id="cbJob">' + club.jobs.map(function(x){ return '<option value="' + x.id + '"' + (x.id === versnelJob ? ' selected' : '') + '>' + esc(watTekst(x.wat)) + ' ' + x.naar + '</option>'; }).join('') + '</select></label>' +
        '<div class="cb-groot" id="cbJobTijd">' + (j ? duur(j.eind - nu()) : '') + '</div>' : '<p class="cb-klein">Er wordt nu niets getraind of gebouwd. Je verdient wel munten.</p>') + '</div>' +
      '<div class="cb-kaart"><div class="cb-rij"><span>Vandaag verdiend</span><b>' + club.dag + ' / ' + R.dagMax + '</b></div><div class="cb-meter"><i style="width:' + Math.min(100, club.dag / R.dagMax * 100) + '%;background:#EA9836"></i></div><p class="cb-klein" style="margin:0">Haal je vandaag minder dan ' + R.dagMinimum + ', dan vullen we morgen aan tot ' + R.dagMinimum + '.</p></div>' +
      '</aside><section class="cb-kaart cb-vraagvak" id="cbVraag" aria-live="polite"><p class="cb-klein">Even een vraag ophalen...</p></section></div>';
    $('cbVak').addEventListener('change', function(){ ls('cb-vak', this.value); vraag = null; tekenVragen('stil'); });
    $('cbDeel').addEventListener('change', function(){ ls('cb-deel-' + vak, this.value); vraag = null; nieuweVraag(); });
    $('cbNiv').addEventListener('change', function(){ ls('cb-niv', this.value); nieuweVraag(); });
    if ($('cbJob')) $('cbJob').addEventListener('change', function(){ versnelJob = this.value; tekenVragen('stil'); });
    if (vraag && vraag.vak === vak && !vraag.klaar) toonVraag(); else nieuweVraag();
  }
  /* de onderdelen van een vak (de server stuurt ze mee met een vraag); bij topografie de kaarten */
  var delenVan = {};
  function deelNu(vak){ var d = ls('cb-deel-' + vak) || ''; return vak === 'topo' ? d || 'eu' : d; }
  function deelOpties(vak){
    var l = delenVan[vak] || [], nu1 = deelNu(vak);
    if (!l.length && nu1) l = [[nu1, 'Even laden...']];
    return (vak === 'topo' ? '' : '<option value="">Alle onderdelen door elkaar</option>') + l.map(function(d){ return '<option value="' + esc(d[0]) + '"' + (d[0] === nu1 ? ' selected' : '') + '>' + esc(d[1].charAt(0).toUpperCase() + d[1].slice(1)) + '</option>'; }).join('');
  }
  /* het weekdoel: een vak dat je zelf kiest, en daarin een aantal goede antwoorden */
  var wdKies = false;
  function weekdoelKaart(){
    var w = club.weekdoel; if (!w) return '';
    if (w.klaar) return '<div class="cb-kaart cb-weekdoel gehaald"><div class="cb-rij"><h3>Weekdoel</h3><b>+' + w.munten + ' gehaald</b></div><div class="cb-meter"><i style="width:100%"></i></div><p class="cb-klein" style="margin:0">' + w.doel + ' goede antwoorden bij ' + esc(vakNaam(w.vak).toLowerCase()) + '. Maandag kies je een nieuw doel.</p></div>';
    if (!w.vak || (wdKies && !w.n)){
      var anders = VAKKEN.filter(function(v){ return w.keus.indexOf(v[0]) < 0; })[0];
      return '<div class="cb-kaart cb-weekdoel"><h3>Kies je weekdoel</h3><p class="cb-klein">Kies een vak en geef daarin deze week ' + w.doel + ' goede antwoorden: +' + w.munten + ' munten, bovenop wat je per dag kunt verdienen.' + (anders ? ' ' + esc(anders[1]) + ' deed je vorige week het meest; dat vak staat er daarom niet bij.' : '') + '</p>' +
        '<div class="cb-wdkies"><label class="sronly" for="cbWdVak">Vak voor je weekdoel</label><select id="cbWdVak">' + VAKKEN.filter(function(v){ return w.keus.indexOf(v[0]) >= 0; }).map(function(v){ return '<option value="' + v[0] + '"' + (v[0] === w.vak ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('') + '</select><button type="button" class="cb-knop cb-rand" id="cbWdKies">Kies</button></div></div>';
    }
    return '<div class="cb-kaart cb-weekdoel"><div class="cb-rij"><h3>Weekdoel: ' + esc(vakNaam(w.vak)) + '</h3><b>' + w.n + ' van ' + w.doel + '</b></div><div class="cb-meter"><i style="width:' + Math.min(100, w.n / w.doel * 100) + '%;background:#EA9836"></i></div>' +
      '<p class="cb-klein" style="margin:0">Nog ' + (w.doel - w.n) + (w.doel - w.n === 1 ? ' goed antwoord' : ' goede antwoorden') + ' bij ' + esc(vakNaam(w.vak).toLowerCase()) + ' voor +' + w.munten + ' munten.' + (w.n ? '' : ' <button type="button" class="cb-link" id="cbWdAnders">ander vak</button>') + '</p></div>';
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('#cbWdAnders')){ wdKies = true; tekenVragen('stil'); return; }
    var b = e.target.closest('#cbWdKies'); if (!b) return;
    b.disabled = true;
    api('/weekdoel', { vak: $('cbWdVak').value }).then(function(j){
      if (!j.club){ melding(j.fout || 'Dat lukte niet.'); b.disabled = false; return; }
      club = j.club; wdKies = false; ls('cb-vak', club.weekdoel.vak); vraag = null; tekenVragen('stil');
    });
  });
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
    var deel = deelNu(vak);
    api('/vraag?vak=' + vak + '&niv=' + niv + (zw ? '&zwak=' + encodeURIComponent(zw) : '') + (deel ? '&deel=' + encodeURIComponent(deel) : '')).then(function(j){
      if (j.delen){ delenVan[vak] = j.delen; if ($('cbDeel')) $('cbDeel').innerHTML = deelOpties(vak); }
      if (j.wacht){ if (j.club){ club = j.club; tekenBalk(); } wachtScherm(); return; }
      if (!j.token){ $('cbVraag').innerHTML = '<p>' + esc(j.fout || 'Er kwam geen vraag.') + '</p><button type="button" class="cb-knop cb-rand" id="cbOpnieuw">Opnieuw</button>'; $('cbOpnieuw').onclick = nieuweVraag; return; }
      if ('zwakSet' in j){ club.zwakSet = j.zwakSet; var zk = document.querySelector('.cb-zwak'); if (zk) zk.outerHTML = zwakKaart(vak); }
      vraag = j; toonVraag();
    });
  }
  function toonVraag(){
    if (window.REKENMACHINE && REKENMACHINE.dicht) REKENMACHINE.dicht();
    var v = vraag, naam = (VAKKEN.filter(function(x){ return x[0] === v.vak; })[0] || [0, ''])[1];
    var VORM = { getal: 'Typ alleen het getal. Een kommagetal schrijf je met een komma.', eenheid: 'Typ het getal. De eenheid (zoals kg of cm) mag erbij, met of zonder spatie.', 'eenheid!': 'Typ het getal met de eenheid erbij, bijvoorbeeld 3 kg. Een spatie ertussen hoeft niet.',
      geld: 'Typ het bedrag, bijvoorbeeld 2,50. Het euroteken mag erbij.', procent: 'Typ het getal. Het procentteken mag erbij.', breuk: 'Typ de breuk met een schuine streep, bijvoorbeeld 3/4.', woord: 'Het antwoord is één woord.', tijd: 'Typ de tijd met een dubbele punt, bijvoorbeeld 14:05.',
      zin: 'Het antwoord kan uit meer woorden bestaan. Hoofdletters en de, het of een doen er niet toe.', 'zin!': 'Het antwoord kan uit meer woorden bestaan. Let op de spelling.' };
    $('cbVraag').innerHTML = '<div class="cb-rij cb-vraagkop"><span class="cb-label">' + esc(naam) + (v.deel ? ' · ' + esc(v.deel) : '') + '</span>' +
      (v.her ? '<span class="cb-label cb-her">Terugkomer: deze had je eerder fout. Nu goed levert meer munten op.</span>' : v.uitZwak ? '<span class="cb-label cb-her">Uit je zwakke plek</span>' : '') + '</div>' +
      '<p class="cb-vraag">' + esc(v.v) + '</p>' + (v.svg ? '<div class="cb-vraagbeeld">' + v.svg + '</div>' : '') + (v.topo ? '<div class="cb-topo" id="cbTopo"><p class="cb-klein">De kaart laden...</p></div>' : '') +
      (v.open && VORM[v.vorm] ? '<p class="cb-typhint"><b>Zo typ je het:</b> ' + VORM[v.vorm] + '</p>' : '') +
      (v.open ? '<form class="cb-typ" id="cbTyp"><label class="sronly" for="cbTypIn">Jouw antwoord</label><input id="cbTypIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" enterkeyhint="done" placeholder="Typ je antwoord">' +
        '<button type="submit" class="cb-knop cb-room">Controleer</button><span class="cb-klein">Open vraag: ' + Math.round(R.perGoed[v.n] * R.openFactor) + ' munten als het goed is. ' + (v.vak === 'ned' || v.vak === 'eng' ? 'Let op de spelling.' : 'Hoofdletters doen er niet toe.') + '</span></form>' +
        (v.hulp === 'schema' ? '<div class="cb-hulp"><button type="button" class="cb-knop cb-rand" id="cbKlad" aria-expanded="false">Stappenplan: onder elkaar uitrekenen</button><div id="cbKladVak" hidden></div></div>'
          : v.hulp === 'rekenmachine' ? '<div class="cb-hulp"><button type="button" class="cb-knop cb-rand" id="cbRm">Rekenmachine</button><p class="cb-klein">Bedenk eerst hoe je het uitrekent; de rekenmachine doet alleen het cijferwerk.</p><div id="cbRmPlek"></div></div>' : '')
      : '<div class="cb-opties">' + (v.o || []).map(function(o, i){ return '<button type="button" class="cb-optie" data-k="' + i + '"><b>' + 'ABCD'[i] + '</b>' + esc(o) + '</button>'; }).join('') + '</div>') + '<div id="cbUitleg"></div>';
    $('cbVraag').querySelectorAll('[data-k]').forEach(function(b){ b.addEventListener('click', kies); });
    if (v.topo && window.TOPOVRAAG) TOPOVRAAG.toon($('cbTopo'), v.topo, {}).catch(function(){ if ($('cbTopo')) $('cbTopo').innerHTML = '<p class="cb-klein">De kaart kon niet laden. Ververs de pagina.</p>'; });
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
      if (j.inhaal) melding('Inhaalgroei: door je goede antwoorden groeit ' + j.inhaal.naam + ' naar kwaliteit ' + j.inhaal.kw + '.');
      if (j.talent) melding('Door je goede antwoorden groeit talent ' + j.talent.naam + ': nu kwaliteit ' + j.talent.kw + (j.talent.klaar ? ', uitgegroeid!' : '.'));
      if (j.kamp) melding('Trainingskamp! ' + R.kampReeks + ' goed op rij: je hele selectie krijgt +' + R.kampFit + ' fitheid.');
      if (j.zwakKlaar) melding('Oefenset ' + (j.zwakKlaar.deel || '') + ' klaar: ' + j.zwakKlaar.goed + ' van de ' + j.zwakKlaar.van + ' goed.');
      if (j.weekBonus) melding('Weekbonus gehaald: +' + j.weekBonus + ' munten! Je hebt deze week ' + R.weekVakken + ' vakken geoefend.');
      if (j.weekDoel) melding('Weekdoel gehaald: +' + j.weekDoel.munten + ' munten! ' + R.weekDoelN + ' goede antwoorden bij ' + vakNaam(j.weekDoel.vak).toLowerCase() + '.');
      if (v.topo && window.TOPOVRAAG && $('cbTopo')) try { TOPOVRAAG.merk($('cbTopo'), j.juist, !j.goed && !v.open && k >= 0 ? (v.o || [])[k] : null); } catch (e2){}
      $('cbVraag').querySelectorAll('[data-k]').forEach(function(x){ var tekst = x.textContent.slice(1); if (tekst === j.juist) x.classList.add('goed'); else if (+x.getAttribute('data-k') === k) x.classList.add('fout'); });
      var kop = j.goed ? 'Goed!' + (j.munten ? ' +' + j.munten + ' munten' + (j.zwak ? ' (dubbel)' : j.her ? ' (terugkomer: anderhalf keer zoveel)' : '') : j.geblokt ? ' (geen munten: met dit vak verdiende je gisteren de meeste munten)' : j.dagVol ? ' (je munten voor vandaag zijn op)' : '') + (j.sneller ? ', ' + Math.round(j.sneller / 60000) + ' minuten sneller' : '') : 'Helaas, het was: ' + j.juist;
      $('cbUitleg').innerHTML = '<div class="cb-uitleg ' + (j.goed ? 'goed' : 'fout') + '"><div><b>' + esc(kop) + '</b>' + (!j.goed && j.koos ? '<p class="cb-waaromniet">' + (j.waarom ? '<b>Waarom niet ' + esc(j.koos) + '?</b> ' + esc(j.waarom) : 'Jij koos: <b>' + esc(j.koos) + '</b>.') + '</p>' : '') + (j.uitleg ? '<p>' + (!j.goed && j.koos ? '<b>Wel goed:</b> ' : '') + esc(j.uitleg) + '</p>' : '') + '</div><button type="button" class="cb-knop cb-room" id="cbVolgende">Volgende vraag</button></div>';
      if (j.eenheid) $('cbUitleg').insertAdjacentHTML('afterbegin', '<p class="cb-klein" style="margin:0 0 6px">Het getal klopt, maar de eenheid ontbrak. Bij deze vraag hoort de eenheid erbij: <b>' + esc(j.juist) + '</b></p>');
      else if (!j.goed) $('cbUitleg').insertAdjacentHTML('beforeend', '<p class="cb-klein" style="margin:6px 0 0">Deze vraag komt later nog een keer terug. Dan levert een goed antwoord extra munten op.</p>');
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
    [1, 0.9, 0.8].forEach(function(drempel){ pl.forEach(function(p, i){ if (uit[i]) return; var k = pool.filter(function(s){ return C.pasBij(rol(s), p.rol, p.pos) >= drempel; }).sort(function(a, b){ return b.kw - a.kw; })[0]; if (k){ uit[i] = k.id; pool.splice(pool.indexOf(k), 1); } }); });
    pl.forEach(function(p, i){ if (!uit[i]){ var k = pool.shift(); uit[i] = k ? k.id : ''; } });
    return uit;
  }
  /* de tactiek op het veld: de linie schuift naar voren of achteren, de stijl duwt het middenveld en de aanval mee,
     de breedte trekt de ploeg uit elkaar of naar binnen. De keeper blijft staan. */
  var LINIEDX = { diep: -5, midden: 0, hoog: 6 }, STIJLDX = { verdedigend: -4, gebalanceerd: 0, aanvallend: 4 }, BREEDF = { smal: 0.8, normaal: 1, breed: 1.14 };
  function tkPlek(p, tk){
    if (p.pos === 'KEE') return p;
    var dx = p.pos === 'VER' ? LINIEDX[tk.linie] : p.pos === 'MID' ? STIJLDX[tk.stijl] + LINIEDX[tk.linie] * 0.4 : STIJLDX[tk.stijl] * 1.2 + LINIEDX[tk.linie] * 0.3;
    return { pos: p.pos, rol: p.rol, x: p.x + dx, y: Math.max(7, Math.min(93, Math.round(50 + (p.y - 50) * BREEDF[tk.breedte]))) };
  }
  /* pijlen over het veld: waarlangs je aanvalt, en een stippellijn waar je verdediging staat */
  /* de tactiek als op een tactiekbord: elke pass is een gebogen pijl van speler naar speler die net voor
     het volgende gezichtje stopt, met een gloed eronder. Een bal loopt het hele pad af. De laatste pijl is
     het schot op de goal. Een lange bal is een hoge gestippelde boog. */
  function tkPijlen(tk, rechtop, pl){
    var W = rechtop ? 68 : 105, H = rechtop ? 105 : 68, rand = rechtop ? 4.8 : 3.4;
    function P(q){ var l = 5 + q.x * 1.1, t = q.y; if (rechtop){ var o = l; l = t; t = 100 - o; } return [l * W / 100, t * H / 100, q.speler]; }
    function n(v){ return v.toFixed(1); }
    function van(pos){ return pl.filter(function(p){ return p.pos === pos; }).map(function(p){ return { x: p.x, y: p.y, speler: 1 }; }); }
    function midst(lijst){ return lijst.slice().sort(function(a, c){ return Math.abs(a.y - 50) - Math.abs(c.y - 50) || c.x - a.x; })[0]; }
    var midden = P({ x: 45, y: 50 });
    /* een gebogen stuk van a naar b: de bocht wijst van het midden van het veld af, de uiteinden blijven van de gezichtjes af */
    function stuk(a, b, bocht){
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len;
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, px = -uy, py = ux;
      if ((mx - midden[0]) * px + (my - midden[1]) * py < 0){ px = -px; py = -py; }
      var cx = mx + px * len * bocht, cy = my + py * len * bocht;
      var s = a[2] ? rand : 0, e = b[2] ? rand + 0.6 : 0;
      var da = Math.hypot(cx - a[0], cy - a[1]) || 1, db = Math.hypot(b[0] - cx, b[1] - cy) || 1;
      var sx = a[0] + (cx - a[0]) / da * s, sy = a[1] + (cy - a[1]) / da * s, ex = b[0] - (b[0] - cx) / db * e, ey = b[1] - (b[1] - cy) / db * e;
      return { kort: 'M' + n(sx) + ' ' + n(sy) + 'Q' + n(cx) + ' ' + n(cy) + ' ' + n(ex) + ' ' + n(ey), heel: 'Q' + n(cx) + ' ' + n(cy) + ' ' + n(b[0]) + ' ' + n(b[1]) };
    }
    var ballen = [];
    function ketting(punten, lang){
      var pt = punten.filter(Boolean).map(P), uit = '', heel = '';
      if (pt.length < 2) return '';
      for (var i = 0; i + 1 < pt.length; i++){
        var schot = i + 2 === pt.length, s = stuk(pt[i], pt[i + 1], lang && !schot ? 0.32 : schot ? 0.04 : 0.1);
        var klasse = 'pass' + (schot ? ' schot' : '') + (lang && !schot ? ' lang' : '');
        uit += '<path class="gloed" d="' + s.kort + '"/><path class="' + klasse + '" d="' + s.kort + '" marker-end="url(#' + (schot ? 'cbPijlwit' : 'cbPijlkop') + ')"/>';
        heel += s.heel;
      }
      ballen.push({ d: 'M' + n(pt[0][0]) + ' ' + n(pt[0][1]) + heel, tel: pt.length - 1 });
      return uit;
    }
    var goal = { x: 81, y: 50 }, pad = '';
    if (tk.via === 'midden'){
      var mids = van('MID').filter(function(p){ return Math.abs(p.y - 50) <= 20; }).sort(function(a, c){ return a.x - c.x; });
      if (!mids.length && van('MID').length) mids = [midst(van('MID'))];
      pad = ketting([midst(van('VER'))].concat(mids.slice(-2), [midst(van('AAN'))], [goal]));
    } else if (tk.via === 'vleugels'){
      [-1, 1].forEach(function(kant){
        function buiten(pos, grens){ var l = van(pos).filter(function(p){ return kant < 0 ? p.y < 50 - grens : p.y > 50 + grens; }); return l.sort(function(a, c){ return kant < 0 ? a.y - c.y : c.y - a.y; })[0]; }
        pad += ketting([buiten('VER', 15), buiten('MID', 12), buiten('AAN', 10), { x: 79, y: 50 + kant * 10 }]);
      });
    } else {
      var voor = van('AAN').sort(function(a, c){ return c.x - a.x || Math.abs(a.y - 50) - Math.abs(c.y - 50); })[0] || midst(van('MID'));
      pad = ketting([midst(van('VER')), voor, goal], true);
    }
    var bal = ballen.map(function(b, i){ return '<circle class="bal" r="' + (rechtop ? 1.3 : 1.1) + '"><animateMotion dur="' + (b.tel * 0.8 + 0.8) + 's" begin="' + (i * 0.4) + 's" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;' + (b.tel * 0.8 / (b.tel * 0.8 + 0.8)).toFixed(2) + ';1" calcMode="linear" path="' + b.d + '"/></circle>'; }).join('');
    var lx = 24 + LINIEDX[tk.linie] - 3, l1 = P({ x: lx, y: 6 }), l2 = P({ x: lx, y: 94 });
    return '<svg class="cb-tkpijl" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="cbPijlkop" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="#F2D649" stroke="#F2D649" stroke-width="1.5" stroke-linejoin="round"/></marker><marker id="cbPijlwit" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="#FBF6F1" stroke="#FBF6F1" stroke-width="1.5" stroke-linejoin="round"/></marker></defs>' +
      '<path class="linie" d="M' + n(l1[0]) + ' ' + n(l1[1]) + 'L' + n(l2[0]) + ' ' + n(l2[1]) + '"/>' + pad + bal + '</svg>';
  }
  /* de uitslagen van dit seizoen, de nieuwste eerst: uit je programma (ook de oude wedstrijden), met de gemiddelde
     kwaliteit van je basis erbij voor de wedstrijden die de server daarvoor heeft bewaard */
  function vormData(){
    var eigen = club.vormlijst || [], prog = (liga && liga.programma) || [];
    var gesp = prog.filter(function(r){ return !r.niet && !r.t && !r.vrij && r.uitslag; }).map(function(r){
      var v = r.uitslag.voor, tg = r.uitslag.tegen, e = eigen.filter(function(x){ return x.dag && x.dag === r.uitslag.dag; })[0];
      return { r: r.ronde, dag: r.uitslag.dag, u: v > tg ? 'w' : v < tg ? 'v' : 'g', v: v, tg: tg, naar: r.naam, th: r.thuis, g: e ? e.g : 0 };
    }).sort(function(a, b){ return b.r - a.r; });
    return gesp.length ? gesp : eigen;
  }
  /* het lijntje met de gemiddelde kwaliteit van je basis per wedstrijd, de oudste links */
  function vormLijn(vl){
    var g = vl.slice(0, 12).reverse().map(function(x){ return x.g; }).filter(function(x){ return x > 0; });
    if (g.length < 2) return '';
    var lo = Math.min.apply(null, g) - 1, hi = Math.max.apply(null, g) + 1, w = 90, h = 30;
    var pts = g.map(function(v, i){ return (i * w / (g.length - 1)).toFixed(1) + ',' + (h - (v - lo) / (hi - lo) * h).toFixed(1); });
    return '<svg class="cb-vormlijn" viewBox="-3 -3 ' + (w + 6) + ' ' + (h + 6) + '" aria-hidden="true"><polyline points="' + pts.join(' ') + '"/><circle r="2.6" cx="' + pts[pts.length - 1].split(',')[0] + '" cy="' + pts[pts.length - 1].split(',')[1] + '"/></svg><span class="cb-vormgetal">' + g[0] + ' naar ' + g[g.length - 1] + '</span>';
  }
  /* 3. wie er ook kan staan: bij een gekozen veldspeler de bank, bij een gekozen bankspeler de plekken op het veld */
  function vergelijkKaart(pl){
    if (!gekozen) return '';
    var rijen = [], kop = '';
    function verschil(a, b){ var d = a - b; return '<em class="' + (d > 0 ? 'plus' : d < 0 ? 'min' : '') + '">' + (d > 0 ? '+' : '') + d + '</em>'; }
    function pastTekst(x){ return x >= 1 ? 'eigen plek' : x >= 0.9 ? 'kan hier goed' : x >= 0.8 ? 'kan hier' : 'past niet'; }
    if (gekozen.veld){
      var p = pl[gekozen.i], nu1 = speler(opst.basis[gekozen.i]); if (!p || !nu1) return '';
      kop = 'Wie kan er staan op de plek van ' + esc(nu1.naam) + ' (' + nu1.kw + ', fit ' + fitAftrap(nu1) + '%)?';
      rijen = club.spelers.filter(function(c){ return opst.basis.indexOf(c.id) < 0 && C.pasBij(rol(c), p.rol, p.pos) >= 0.8; })
        .sort(function(a, b){ return b.kw * (0.4 + 0.6 * fitAftrap(b) / 100) - a.kw * (0.4 + 0.6 * fitAftrap(a) / 100); }).slice(0, 5)
        .map(function(c){ return '<button type="button" class="cb-vglrij" data-ruil="' + gekozen.i + '|' + c.id + '"' + (weg(c) ? ' disabled' : '') + '>' + gezicht(c.naam, 28, c.pos) + '<span><b>' + esc(c.naam) + '</b><small>' + (weg(c) ? redenUit(c) : pastTekst(C.pasBij(rol(c), p.rol, p.pos))) + ' · fit ' + fitAftrap(c) + '%</small></span><span class="cb-vglkw">' + c.kw + verschil(c.kw, nu1.kw) + '</span></button>'; });
    } else {
      var b = speler(gekozen.id); if (!b) return '';
      kop = 'Waar kan ' + esc(b.naam) + ' (' + b.kw + ', fit ' + fitAftrap(b) + '%) staan?';
      rijen = pl.map(function(p, i){ return { p: p, i: i, s: speler(opst.basis[i]), past: C.pasBij(rol(b), p.rol, p.pos) }; }).filter(function(x){ return x.s && x.past >= 0.8; })
        .sort(function(a, c){ return (b.kw - c.s.kw) - (b.kw - a.s.kw) || c.past - a.past; }).slice(0, 5)
        .map(function(x){ return '<button type="button" class="cb-vglrij" data-ruil="' + x.i + '|' + b.id + '"' + (weg(b) ? ' disabled' : '') + '>' + gezicht(x.s.naam, 28, x.p.pos) + '<span><b>Voor ' + esc(x.s.naam) + '</b><small>' + pastTekst(x.past) + ' · ' + esc(x.s.naam.split(' ').slice(-1)[0]) + ' is ' + fitAftrap(x.s) + '% fit</small></span><span class="cb-vglkw">' + x.s.kw + verschil(b.kw, x.s.kw) + '</span></button>'; });
    }
    return '<div class="cb-vergelijk"><div class="cb-rij"><b>' + kop + '</b><button type="button" class="cb-link" data-vglweg="1">Sluiten</button></div>' +
      (rijen.length ? '<div class="cb-vgllijst">' + rijen.join('') + '</div><span class="cb-klein">Het getal is de kwaliteit, met het verschil erachter. Klik om te wisselen.</span>' : '<span class="cb-klein">Er is niemand die hier goed past.</span>') + '</div>';
  }
  /* 5. bewaarde opstellingen */
  /* een bewaarde opstelling in o zetten; geeft terug hoeveel spelers er nog in je selectie zitten */
  function zetSet(o, st){
    var ids = club.spelers.map(function(s){ return s.id; }), nog = (st.basis || []).filter(function(id){ return ids.indexOf(id) >= 0; });
    o.formatie = C.FORMATIES[st.formatie] ? st.formatie : o.formatie;
    o.basis = nog.length === 11 ? st.basis.slice() : herschik(nog.concat(o.basis.filter(function(id){ return nog.indexOf(id) < 0; })).slice(0, 11), o.formatie);
    Object.assign(o.bewerk === 'uit' && o.tactiekUit ? o.tactiekUit : o.tactiek, C.tactiek(st.tactiek));
    return nog.length;
  }
  /* staat deze bewaarde opstelling er nu in? */
  function setActief(st){
    return st.formatie === club.formatie && (st.basis || []).join() === (club.basis || []).join() && JSON.stringify(C.tactiek(st.tactiek)) === JSON.stringify(C.tactiek(club.tactiek));
  }
  function setsKaart(){
    var sets = club.opstSets || [];
    return '<div class="cb-sets"><span class="cb-plantitel">Bewaarde opstellingen</span><div class="cb-setrij">' +
      sets.map(function(x, i){ return '<span class="cb-set"><button type="button" class="cb-knop cb-rand cb-smal" data-setlaad="' + i + '" title="' + esc(x.formatie) + '">' + esc(x.naam) + ' <small>' + esc(x.formatie) + '</small></button><button type="button" class="cb-setweg" data-setweg="' + i + '" aria-label="' + esc(x.naam) + ' weggooien">×</button></span>'; }).join('') +
      (sets.length < 3 ? '<span class="cb-setnieuw"><input type="text" id="cbSetNaam" maxlength="18" placeholder="naam, bijv. Thuis sterk" aria-label="Naam voor deze opstelling"><button type="button" class="cb-knop cb-oker cb-smal" id="cbSetBewaar">Bewaar deze</button></span>' : '') +
      '</div><span class="cb-klein">Je formatie, basis en tactiek. Tot drie opstellingen; met een klik zet je er een neer.</span></div>';
  }
  var tkAnim = false;
  function tekenOpstelling(){
    if (!opst) opst = nieuweOpst();
    var pl = C.plekken(opst.formatie), tg = liga && liga.tegen, rechtop = staand();
    var set0 = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek;
    pl = pl.map(function(p){ return tkPlek(p, set0); });
    /* waar de spelers stonden, om ze na een andere tactiek naar hun nieuwe plek te laten schuiven */
    var oud = {};
    if (tkAnim) [].forEach.call(document.querySelectorAll('#cbVeld [data-plek]'), function(el){ var r = el.getBoundingClientRect(); oud[el.getAttribute('data-plek')] = [r.left, r.top]; });
    var plekken = pl.map(function(p, i){
      var s = speler(opst.basis[i]); if (!s) return '';
      var past = C.pasBij(rol(s), p.rol, p.pos), fout = past < 0.9 || weg(s), kies = gekozen && gekozen.veld && gekozen.i === i;
      return '<button type="button" draggable="true" class="cb-plek' + (kies ? ' kies' : '') + (fout ? ' fout' : '') + '" data-plek="' + i + '" title="' + esc(s.naam) + ': ' + linie(s) + ', kwaliteit ' + s.kw + ', fit ' + s.fit + '% nu en ' + fitAftrap(s) + '% bij de aftrap" style="' + (rechtop ? 'left:' + p.y + '%;top:' + (95 - p.x * 1.1).toFixed(1) + '%' : 'left:' + (5 + p.x * 1.1).toFixed(1) + '%;top:' + p.y + '%') + '" aria-pressed="' + !!kies + '" aria-label="' + esc(s.naam) + ', ' + LINIE[linie(s)] + ', op de plek van een ' + LINIE[p.pos] + ', kwaliteit ' + s.kw + ', fit ' + s.fit + ' procent">' +
        '<span class="cb-gzw">' + gezicht(s.naam, rechtop ? 32 : 40, p.pos) + '<b class="cb-kwb' + (s.kw >= 75 ? ' top' : '') + '" aria-hidden="true">' + s.kw + '</b></span><span class="cb-naam"><span class="cb-voluit">' + esc(s.naam) + '</span><span class="cb-achter">' + esc(s.naam.split(' ').slice(1).join(' ') || s.naam) + '</span></span>' + (fout ? '<small>' + (weg(s) ? redenUit(s) : 'geen ' + LINIE[p.pos]) + '</small>' : '') + fitStreep(fitAftrap(s)) + '</button>';
    }).join('');
    var bank = club.spelers.filter(function(s){ return opst.basis.indexOf(s.id) < 0; }).sort(function(a, b){ return volg(a) - volg(b) || b.kw - a.kw; }).map(function(s){
      var kies = gekozen && !gekozen.veld && gekozen.id === s.id;
      return '<button type="button" draggable="true" class="cb-bankrij cb-bankspeler' + (kies ? ' kies' : '') + '" data-bank="' + s.id + '" aria-pressed="' + !!kies + '" title="fit ' + s.fit + '% nu, ' + fitAftrap(s) + '% bij de aftrap">' + gezicht(s.naam, 30, s.pos) + '<span class="cb-selinfo"><b>' + esc(s.naam) + kaartjes(s) + '</b><small>' + (s.geschorst ? 'geschorst · ' : '') + rolTag(s) + ' · ' + s.kw + ' · ' + fitAftrap(s) + '%</small>' + fitStreep(fitAftrap(s), true) + '</span></button>';
    }).join('');
    var perLinie = ['VER', 'MID', 'AAN'].map(function(pos){ return [pos, gem(pl.map(function(p, i){ return p.pos === pos ? speler(opst.basis[i]) : null; }).filter(Boolean))]; }).filter(function(x){ return x[1]; });
    /* 6. een linie die duidelijk zwakker is dan de rest */
    var lijnSort = perLinie.slice().sort(function(a, b){ return a[1] - b[1]; }), zwakLinie = lijnSort.length > 1 && lijnSort[lijnSort.length - 1][1] - lijnSort[0][1] >= 5 ? lijnSort : null;
    var moe = opst.basis.map(speler).filter(function(s){ return s && fitAftrap(s) < 70; }), verkeerd = pl.filter(function(p, i){ var s = speler(opst.basis[i]); return s && C.pasBij(rol(s), p.rol, p.pos) < 1; }).length;   /* op de positie van de plek (een linksbuiten op LB in een 4-4-2 staat goed), niet op de rij */
    var geschorst = opst.basis.map(speler).filter(function(s){ return s && weg(s); });
    var gemMoe = moe.length ? Math.round(moe.reduce(function(a, s){ return a + fitAftrap(s); }, 0) / moe.length) : 0;
    var advies = geschorst.length ? [geschorst.map(function(s){ return s.naam + ' is ' + redenUit(s); }).join(', ') + ' en kan de volgende wedstrijd niet spelen.', 'geschorst', 'Zet een vervanger neer'] :
      moe.length ? [(moe.length === 1 ? moe[0].naam + ' is moe (' + gemMoe + '% bij de aftrap).' : moe.length + ' basisspelers zijn moe (' + gemMoe + '% bij de aftrap).') + ' Zet frisse spelers in.', 'moe', 'Wissel de moeste'] :
      verkeerd ? [verkeerd + (verkeerd === 1 ? ' speler staat' : ' spelers staan') + ' niet op de eigen plek. Dat kost kracht.', 'beste', 'Beste elf kiezen'] :
      zwakLinie ? ['Je ' + { VER: 'verdediging', MID: 'middenveld', AAN: 'aanval' }[zwakLinie[0][0]] + ' (' + zwakLinie[0][1] + ') is ' + (zwakLinie[zwakLinie.length - 1][1] - zwakLinie[0][1]) + ' punten zwakker dan je ' + { VER: 'verdediging', MID: 'middenveld', AAN: 'aanval' }[zwakLinie[zwakLinie.length - 1][0]] + ' (' + zwakLinie[zwakLinie.length - 1][1] + '). Kijk of er op de bank of op de markt iemand beter is.', 'zwak', 'Wie kan er beter staan?'] : ['Iedereen is fit en staat op de goede plek.', '', ''];
    var adviesHtml = '<div class="cb-advies2' + (advies[1] ? ' let' : '') + '"><b>Je assistent</b><span>' + esc(advies[0]) + '</span>' + (advies[1] ? '<button type="button" class="cb-knop cb-oker cb-smal" data-advies="' + advies[1] + '">' + advies[2] + '</button>' : '') + '</div>';
    var set = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek;
    function keuzes(lijst){ return lijst.map(function(k){
      var g = C.TACTIEK[k], nu2 = set[k], uitleg = (g.keuzes.filter(function(x){ return x[0] === nu2; })[0] || g.keuzes[0])[2];
      return '<div class="cb-veld"><span style="font-weight:600;color:var(--ink);font-size:.88rem">' + g.naam + '</span><div class="cb-seg ' + (g.keuzes.length === 4 ? 'cb-vier' : 'cb-drie') + '">' + g.keuzes.map(function(x){ return '<button type="button" data-tk="' + k + '" data-w="' + x[0] + '" aria-pressed="' + (x[0] === nu2) + '">' + x[1] + '</button>'; }).join('') + '</div><span class="cb-klein">' + uitleg + '</span>' + sterkZwak(k, nu2) + '</div>';
    }).join(''); }
    function sterkZwak(k, w){
      var o = C.tegenOver(k, w); if (!o.sterk.length && !o.zwak.length) return '';
      return '<span class="cb-sterkzwak">' + (o.sterk.length ? '<span class="sterk"><b>Sterk tegen</b> ' + esc(o.sterk.join(' en ')) + '</span>' : '') + (o.zwak.length ? '<span class="zwak"><b>Zwak tegen</b> ' + esc(o.zwak.join(' en ')) + '</span>' : '') + '</span>';
    }
    var thuisUit = '<div class="cb-veld cb-thuisuit"><label class="cb-vink"><input type="checkbox" id="cbApartUit"' + (opst.tactiekUit ? ' checked' : '') + '> Een aparte tactiek voor uitwedstrijden</label>' +
        (opst.tactiekUit ? '<div class="cb-seg" role="group" aria-label="Welke tactiek bewerk je"><button type="button" data-bewerk="thuis" aria-pressed="' + (opst.bewerk !== 'uit') + '">Thuis</button><button type="button" data-bewerk="uit" aria-pressed="' + (opst.bewerk === 'uit') + '">Uit</button></div>' : '') + '</div>';
    /* (v654) per speler kiezen: wie mag eruit en wie mag invallen */
    function wieWissel(){
      if (set.wissels === 'geen') return '';
      var per = {}; club.spelers.forEach(function(s){ per[s.id] = s; });
      var knop = function(s){ var mag = opst.nietWissel.indexOf(s.id) < 0; return '<button type="button" data-nw="' + s.id + '" aria-pressed="' + mag + '">' + esc(s.naam) + ' <small>' + linie(s) + ' ' + s.kw + '</small></button>'; };
      var basis = opst.basis.map(function(id){ return per[id]; }).filter(function(s){ return s && s.pos !== 'KEE'; });
      var bank = club.spelers.filter(function(s){ return opst.basis.indexOf(s.id) < 0 && !weg(s); }).sort(function(a, b){ return b.kw - a.kw; }).slice(0, 6); bank = bank.filter(function(s){ return s.pos !== 'KEE'; });
      return '<div class="cb-veld cb-wiewissel"><span style="font-weight:600;color:var(--ink);font-size:.88rem">Wie mag eruit?</span><div class="cb-seg">' + basis.map(knop).join('') + '</div>' +
        '<span style="font-weight:600;color:var(--ink);font-size:.88rem">Wie mag invallen?</span><div class="cb-seg">' + (bank.length ? bank.map(knop).join('') : '<span class="cb-klein">Je bank is leeg.</span>') + '</div>' +
        '<span class="cb-klein">Klik een speler uit en de trainer blijft van hem af: een basisspeler speelt dan de hele wedstrijd, een bankspeler valt niet in. De trainer wisselt alleen wie moe is, en je keeper nooit.</span></div>';
    }
    var geheim = '<label class="cb-vink"><input type="checkbox" id="cbGeheim"' + (opst.geheim ? ' checked' : '') + '> Houd je tactiek geheim</label><span class="cb-klein">Scouts van andere clubs vergissen zich dan vaker over jou, maar je spelers worden iets moeier.</span>';
    function kiesSpec(k, naam, uitleg){ return '<label class="cb-veld"><span style="font-weight:600;color:var(--ink);font-size:.88rem">' + naam + '</span><select data-spec="' + k + '"><option value="">De trainer kiest</option>' +
      club.spelers.slice().sort(function(a, b){ return volg(a) - volg(b) || b.kw - a.kw; }).map(function(s){ return '<option value="' + s.id + '"' + (opst.specialisten[k] === s.id ? ' selected' : '') + '>' + esc(s.naam) + ' (' + linie(s) + ', ' + s.kw + ')</option>'; }).join('') + '</select><span class="cb-klein">' + uitleg + '</span></label>'; }
    var specialisten = kiesSpec('aanvoerder', 'Aanvoerder', 'Op het veld: iets meer rust en kracht, en minder kaarten.') + kiesSpec('strafschop', 'Strafschopnemer', 'Neemt de strafschoppen, ook als eerste in een serie.') + kiesSpec('spelhervatting', 'Vrije trappen en hoekschoppen', 'Een goede nemer maakt spelhervattingen gevaarlijker.');
    var focus = '<div class="cb-seg cb-vier">' + [['', 'Geen'], ['aanval', 'Aanvallen'], ['verdediging', 'Verdedigen'], ['spelhervattingen', 'Spelhervattingen']].map(function(x){ return '<button type="button" data-focus="' + x[0] + '" aria-pressed="' + ((opst.focus || '') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<span class="cb-klein">Waar je elftal deze week extra op traint. Dat geeft een kleine bonus in de wedstrijden van deze week; maandag kies je opnieuw.</span>';
    var tabInhoud = opstTab === 'verdedigen' ? thuisUit + keuzes(['druk', 'linie', 'tempo']) : opstTab === 'wedstrijd' ? thuisUit + keuzes(['planB', 'wissels']) + wieWissel() + geheim :
      opstTab === 'spec' ? specialisten : opstTab === 'training' ? focus : thuisUit + keuzes(['stijl', 'via', 'breedte']);
    var samenvatting = [['stijl', 'Stijl'], ['via', 'Aanval'], ['breedte', 'Breedte'], ['druk', 'Druk'], ['linie', 'Linie'], ['tempo', 'Tempo']].map(function(x){ return '<span><small>' + x[1] + '</small>' + esc((C.TACTIEK[x[0]].keuzes.filter(function(y){ return y[0] === set[x[0]]; })[0] || [0, ''])[1]) + '</span>'; }).join('');
    /* 4. kant-en-klare plannen en 2. de meters: wat je tactiek doet vergeleken met een gebalanceerde */
    var plan = C.welkPlan(set), planInfo = C.PLANNEN.filter(function(p){ return p[0] === plan; })[0];
    var plannen = '<div class="cb-plannen"><span class="cb-plantitel">Kies een plan</span><div class="cb-seg">' + C.PLANNEN.map(function(p){ return '<button type="button" data-plan="' + p[0] + '" aria-pressed="' + (p[0] === plan) + '">' + p[1] + '</button>'; }).join('') + '</div>' +
      '<span class="cb-klein">' + (planInfo ? esc(planInfo[2]) : 'Je eigen plan: je hebt zelf geschoven. Kies een plan om opnieuw te beginnen.') + '</span></div>';
    var meters = '<div class="cb-tkmeters" aria-label="Wat je tactiek doet"><span class="cb-plantitel">Wat je tactiek doet</span>' + C.tactiekMeters(set).map(function(m){
      return '<div class="cb-tkmeter ' + (m.goed > 0 ? 'goed' : m.goed < 0 ? 'slecht' : '') + '"><span>' + m.naam + '</span><span class="cb-tkbalk2"><i style="width:' + m.w + '%"></i></span><b>' + m.woord + '</b></div>';
    }).join('') + '<span class="cb-klein">Vergeleken met een tactiek in balans, met dezelfde spelers. Je spelers zelf tellen het zwaarst.</span></div>';
    var fb = opst.basis.map(speler).filter(Boolean), fAf = fb.length ? Math.round(fb.reduce(function(a, s){ return a + fitAftrap(s); }, 0) / fb.length) : 100;
    /* gemiddelde kwaliteit: de hele basiself, per linie (naar de plek waar ze staan) en de hele selectie */
    function gem(lijst){ return lijst.length ? Math.round(lijst.reduce(function(a, s){ return a + s.kw; }, 0) / lijst.length) : 0; }
    var gemTegel = '<div class="cb-tel cb-gemtegel" title="De gemiddelde kwaliteit van je spelers. Per linie telt de plek waar ze staan."><div><span>Gemiddeld in je basis</span><b>' + gem(fb) + '</b></div><div class="cb-gemlinies">' +
      perLinie.map(function(x){ return '<span><small>' + { VER: 'verdediging', MID: 'middenveld', AAN: 'aanval' }[x[0]] + '</small><b>' + x[1] + '</b></span>'; }).join('') + '<span class="sel"><small>selectie</small><b>' + gem(club.spelers) + '</b></span></div>' +
      (fb.some(weg) ? '<small class="cb-gemzonder">Zonder ' + esc(fb.filter(weg).map(function(s){ return s.naam.split(' ').slice(-1)[0]; }).join(' en ')) + ': <b>' + gem(fb.filter(function(s){ return !weg(s); })) + '</b>. Wie niet kan spelen, wordt bij de aftrap vervangen.</small>' : '') + '</div>';
    var rap = club.scoutRapport && tg && !tg.vrij && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null, mijnGem = gem(fb.filter(function(s){ return !weg(s); }));
    var tegenTegel = !tg || tg.vrij ? '' : '<div class="cb-tel cb-tegentegel" title="Een schatting van je scout: hoe beter je scout, hoe kleiner de marge."><div><span>' + esc(tg.naam) + '</span>' +
      (rap && rap.gem ? '<b>' + rap.gem.laag + ' tot ' + rap.gem.hoog + '</b><small>' + (mijnGem > rap.gem.hoog ? 'jij bent waarschijnlijk sterker' : mijnGem < rap.gem.laag ? 'zij zijn waarschijnlijk sterker' : 'ongeveer even sterk') + '</small>' :
        '<b>?</b><small>' + (rap ? 'je scout keek niet naar hun kwaliteit' : 'stuur een scout om het te weten') + '</small>') + '</div></div>';
    var vl = vormData(), vijf = vl.slice(0, 5).reverse();
    var vormTegel = '<div class="cb-tel cb-vormtegel" title="Je laatste competitiewedstrijden, de oudste links. Het lijntje is de gemiddelde kwaliteit van je basis per wedstrijd."><div><span>Vorm</span>' +
      (vijf.length ? '<span class="cb-vormrij">' + vijf.map(function(x){ return '<i class="' + x.u + '" title="Ronde ' + x.r + ': ' + (x.th ? 'thuis tegen ' : 'uit bij ') + esc(x.naar) + ', ' + (x.th ? x.v + '-' + x.tg : x.tg + '-' + x.v) + '">' + ({ w: 'W', g: 'G', v: 'V' }[x.u] || '') + '</i>'; }).join('') + '</span>' : '<small>nog geen wedstrijden</small>') + '</div>' + vormLijn(vl) + '</div>';
    $('cb-opstelling').innerHTML = '<div class="cb-opst"><section class="cb-kaart"><div class="cb-rij"><h2>Opstelling' + (tg && !tg.vrij ? ' tegen ' + esc(tg.naam) : '') + '</h2><span class="cb-hand" id="cbOpgeslagen">' + (bewaarTimer ? 'even opslaan...' : 'opgeslagen') + '</span></div>' +
      '<div class="cb-formrij"><label class="cb-veld cb-formkies"><span>Formatie</span><select id="cbFormatie">' + Object.keys(C.FORMATIES).map(function(f){ return '<option value="' + f + '"' + (f === opst.formatie ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label>' +
      '<p class="cb-klein">' + esc(C.FORMUITLEG[opst.formatie] || '') + '</p>' +
      '</div><div class="cb-opststats">' + gemTegel + tegenTegel + vormTegel + '<div class="cb-tel cb-fitbalk" title="Hoe fit je basiself gemiddeld is bij de aftrap. Spelers herstellen elk uur een beetje."><div><span>Fit bij de aftrap</span><b>' + fAf + '%</b></div><div class="cb-meter"><i style="width:' + fAf + '%;background:' + fitKleur(fAf) + '"></i></div></div></div>' + adviesHtml +
      '<div class="cb-veldvak' + (rechtop ? ' staand' : '') + '" id="cbVeld">' + veldLijnen(rechtop) + plekken + '<span class="cb-hand" style="position:absolute;right:12px;top:8px;color:#FCDED6">' + (rechtop ? 'we spelen naar boven' : 'we spelen naar rechts') + '</span>' + tkPijlen(set0, rechtop, pl) + '</div>' +
      '<p class="cb-klein cb-tklegenda" style="margin:0"><span><i class="pijl"></i>zo val je aan: ' + esc({ midden: 'door het midden', vleugels: 'via de vleugels', lang: 'met de lange bal' }[set0.via]) + '</span><span><i class="lijn"></i>je verdedigingslinie (' + esc(set0.linie) + ')</span></p>' +
      '<p class="cb-klein cb-ringlegenda" style="margin:0"><span>Ring om een gezichtje:</span>' + ['KEE', 'VER', 'MID', 'AAN'].map(function(k){ return '<span><i style="background:' + C.POSKLEUR[k] + '"></i>' + LINIE[k] + '</span>'; }).join('') + '<span><i class="fout"></i>staat niet op de eigen plek</span></p>' +
      vergelijkKaart(pl) +
      '<p class="cb-klein" style="margin:0">Klik of sleep een speler naar een andere plek of naar de bank om te wisselen. Klik je een speler aan, dan zie je wie er ook kan staan.</p>' +
      setsKaart() +
      '<div class="cb-bankvak"><div class="cb-rij"><h3>Bank</h3><button type="button" class="cb-knop cb-rand cb-smal" id="cbBeste">Beste elf kiezen</button></div><div class="cb-bankgrid">' + bank + '</div></div></section>' +
      '<aside class="cb-kol">' + scoutKaart(tg) +
      '<div class="cb-kaart cb-tactiekkaart"><div class="cb-rij"><h3>Tactiek' + (opst.tactiekUit ? (opst.bewerk === 'uit' ? ' · uit' : ' · thuis') : '') + '</h3></div><p class="cb-samenvatting">' + samenvatting + '</p>' + plannen + meters +
        '<div class="cb-kasttabs" role="tablist" aria-label="Onderdeel van je tactiek">' + TTABS.map(function(x){ return '<button type="button" role="tab" data-ttab="' + x[0] + '" aria-selected="' + (opstTab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-kastvak">' + tabInhoud + '</div></div></aside></div>';
    if (tkAnim){
      tkAnim = false;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) oud = {};
      [].forEach.call(document.querySelectorAll('#cbVeld [data-plek]'), function(el){
        var o = oud[el.getAttribute('data-plek')]; if (!o) return;
        var r = el.getBoundingClientRect(), dx = o[0] - r.left, dy = o[1] - r.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        el.style.transition = 'none'; el.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px))';
        void el.offsetWidth;
        el.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)'; el.style.transform = '';
      });
    }
  }
  function beste(){ opst.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: s.fit, fitT: nu(), geschorst: weg(s) }; }), opst.formatie, nu()); return ''; }
  /* de assistent wisselt: geschorste spelers eruit, of de moeste basisspeler voor een frissere van de bank */
  function assistentWissel(wat){
    var pl = C.plekken(opst.formatie), uit = [];
    function vervanger(i, eis){
      var p = pl[i];
      return club.spelers.filter(function(c){ return opst.basis.indexOf(c.id) < 0 && !weg(c) && fitAftrap(c) >= eis && C.pasBij(rol(c), p.rol, p.pos) >= 0.9; })
        .sort(function(a, b){ return b.kw * (0.4 + 0.6 * fitAftrap(b) / 100) - a.kw * (0.4 + 0.6 * fitAftrap(a) / 100); })[0];
    }
    var volgorde = opst.basis.map(function(id, i){ return i; }).filter(function(i){ var s = speler(opst.basis[i]); return s && (wat === 'geschorst' ? weg(s) : fitAftrap(s) < 70); })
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
      specialisten: Object.assign({}, club.specialisten || {}), focus: club.focus || '', geheim: !!club.geheim, nietWissel: (club.nietWissel || []).slice(), bewerk: club.tactiekUit && bewerk === 'uit' ? 'uit' : 'thuis' };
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
    var tw = tipWijziging(tg);
    return (tips.length ? 'Tip van je assistent: ' + tips.slice(0, 3).join('; ') + '. Maar let op: je scout kan zich vergissen.' : 'Tip van je assistent: in wat je scout zag, vallen geen uitschieters op. Speel je eigen spel.') +
      (tw ? '<span class="cb-tipover"><span>' + esc(tw.tekst.join(' · ')) + '</span><button type="button" class="cb-knop cb-oker cb-smal" data-tipover="1">Neem de tip over</button></span>' : '');
  }
  /* wat de tip in je tactiek verandert: alleen wat nu anders staat */
  function tipWijziging(tg){
    var r = club.scoutRapport && tg && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null;
    if (!tg || tg.vrij || !r || !opst) return null;
    var t = {}, set = opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek, w = {};
    r.items.forEach(function(x){ t[x.k] = x.w; });
    if (t.druk === 'hoog') w.stijl = 'verdedigend';
    var via = t.linie === 'hoog' ? (set.via === 'vleugels' || t.breedte === 'smal' ? 'vleugels' : 'lang') : (t.linie === 'diep' || t.breedte === 'smal') ? 'vleugels' : t.breedte === 'breed' ? 'midden' : null;
    if (via) w.via = via;
    if (t.stijl === 'aanvallend') w.linie = 'diep';
    else if (t.via === 'lang' && set.linie === 'hoog') w.linie = 'midden';
    var tekst = [];
    Object.keys(w).forEach(function(k){ if (set[k] === w[k]) delete w[k]; else tekst.push(C.TACTIEK[k].naam + ': ' + C.TACTIEK[k].keuzes.filter(function(x){ return x[0] === w[k]; })[0][1]); });
    return tekst.length ? { w: w, tekst: tekst } : null;
  }
  function bewaarOpstelling(){
    clearTimeout(bewaarTimer); var o = $('cbOpgeslagen'); if (o) o.textContent = 'even opslaan...';
    bewaarTimer = setTimeout(function(){
      api('/opstelling', opst).then(function(j){ bewaarTimer = 0; if (j.club){ club = j.club; opst = nieuweOpst(opst.bewerk); tekenBalk(); var o2 = $('cbOpgeslagen'); if (o2) o2.textContent = 'opgeslagen'; } else melding(j.fout || 'Opslaan lukte niet.'); });
    }, 500);
  }
  $('cb-opstelling').addEventListener('click', function(e){
    var nwK = e.target.closest('[data-nw]');
    if (nwK){ var nwId = nwK.getAttribute('data-nw'), nwI = opst.nietWissel.indexOf(nwId); if (nwI >= 0) opst.nietWissel.splice(nwI, 1); else opst.nietWissel.push(nwId); nwK.setAttribute('aria-pressed', String(nwI >= 0)); bewaarOpstelling(); return; }
    var f = e.target.closest('[data-form]'), tk = e.target.closest('[data-tk]'), p = e.target.closest('[data-plek]'), b = e.target.closest('[data-bank]');
    if (f){ opst.formatie = f.getAttribute('data-form'); opst.basis = herschik(opst.basis, opst.formatie); gekozen = null; }
    else if (tk){ (opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek)[tk.getAttribute('data-tk')] = tk.getAttribute('data-w'); tkAnim = true; }
    else if (e.target.closest('[data-plan]')){
      var pid = e.target.closest('[data-plan]').getAttribute('data-plan'), pp = C.PLANNEN.filter(function(x){ return x[0] === pid; })[0];
      if (pp){ Object.assign(opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek, pp[3]); tkAnim = true; tekenOpstelling(); bewaarOpstelling(); focusNa('[data-plan="' + pid + '"]'); }
      return;
    }
    else if (e.target.closest('[data-tipover]')){
      var tw = tipWijziging(liga && liga.tegen);
      if (tw){ Object.assign(opst.bewerk === 'uit' && opst.tactiekUit ? opst.tactiekUit : opst.tactiek, tw.w); tkAnim = true; melding('Overgenomen: ' + tw.tekst.join(', ') + '.'); tekenOpstelling(); bewaarOpstelling(); focusNa('.cb-tactiekkaart'); }
      return;
    }
    else if (e.target.closest('[data-ttab]')){ opstTab = e.target.closest('[data-ttab]').getAttribute('data-ttab'); tekenOpstelling(); focusNa('[data-ttab="' + opstTab + '"]'); return; }
    else if (e.target.closest('[data-bewerk]')){ opst.bewerk = e.target.closest('[data-bewerk]').getAttribute('data-bewerk'); tekenOpstelling(); focusNa('[data-bewerk="' + opst.bewerk + '"]'); return; }
    else if (e.target.closest('[data-focus]')){ opst.focus = e.target.closest('[data-focus]').getAttribute('data-focus'); tekenOpstelling(); bewaarOpstelling(); focusNa('[data-focus="' + opst.focus + '"]'); return; }
    else if (e.target.closest('[data-ruil]')){
      var rw = e.target.closest('[data-ruil]').getAttribute('data-ruil').split('|'), ri = +rw[0], rid = rw[1], oudId = opst.basis[ri], waar = opst.basis.indexOf(rid);
      if (waar >= 0) opst.basis[waar] = oudId;
      opst.basis[ri] = rid; gekozen = null;
    }
    else if (e.target.closest('[data-vglweg]')){ gekozen = null; tekenOpstelling(); focusNa('#cbVeld'); return; }
    else if (e.target.closest('[data-advies="zwak"]')){
      /* de zwakste speler in de zwakste linie aanklikken, zodat je ziet wie er beter kan staan */
      var plz = C.plekken(opst.formatie), zw = null;
      var lijnen = ['VER', 'MID', 'AAN'].map(function(pos){ var l = plz.map(function(p, i){ return p.pos === pos ? speler(opst.basis[i]) : null; }).filter(Boolean); return [pos, l.length ? l.reduce(function(a, s){ return a + s.kw; }, 0) / l.length : 99]; }).sort(function(a, b){ return a[1] - b[1]; });
      plz.forEach(function(p, i){ var s = speler(opst.basis[i]); if (p.pos === lijnen[0][0] && s && (!zw || s.kw < speler(opst.basis[zw]).kw)) zw = i; });
      if (zw != null){ gekozen = { veld: true, i: zw }; tekenOpstelling(); var vk = document.querySelector('.cb-vergelijk'); if (vk) vk.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); focusNa('[data-plek="' + zw + '"]'); }
      return;
    }
    else if (e.target.closest('[data-setlaad]')){
      var st = (club.opstSets || [])[+e.target.closest('[data-setlaad]').getAttribute('data-setlaad')]; if (!st) return;
      var nogN = zetSet(opst, st);
      gekozen = null; tkAnim = true;
      melding(st.naam + ' staat erin.' + (nogN < 11 ? ' Niet iedereen zit nog in je selectie; de assistent heeft de gaten opgevuld.' : ''));
    }
    else if (e.target.closest('[data-setweg]')){
      var nr = +e.target.closest('[data-setweg]').getAttribute('data-setweg');
      api('/opstsets', { actie: 'weg', nr: nr }).then(function(j){ if (j.club){ club = j.club; tekenOpstelling(); } else melding(j.fout || 'Dat lukte niet.'); });
      return;
    }
    else if (e.target.closest('#cbSetBewaar')){
      var inv = $('cbSetNaam'), nm2 = inv ? inv.value.trim() : '';
      if (!nm2){ melding('Geef je opstelling eerst een naam.'); if (inv) inv.focus(); return; }
      /* eerst de opstelling van nu opslaan, dan bewaren onder die naam */
      clearTimeout(bewaarTimer); bewaarTimer = 0;
      api('/opstelling', opst).then(function(j){
        if (!j.club){ melding(j.fout || 'Opslaan lukte niet.'); return; }
        club = j.club;
        return api('/opstsets', { actie: 'bewaar', naam: nm2 }).then(function(j2){ if (j2.club){ club = j2.club; opst = nieuweOpst(opst.bewerk); tekenOpstelling(); melding('Bewaard als ' + nm2 + '.'); } else melding(j2.fout || 'Dat lukte niet.'); });
      });
      return;
    }
    else if (e.target.closest('[data-advies]')){
      var wat = e.target.closest('[data-advies]').getAttribute('data-advies'), r = wat === 'beste' ? beste() : assistentWissel(wat);
      if (r) melding(r); else if (wat !== 'beste'){ melding('Er zit niemand op de bank die frisser is voor die plek.'); return; }
      gekozen = null;
    }
    else if (e.target.closest('#cbBeste')){ opst.basis = C.besteElf(club.spelers.map(function(s){ return { id: s.id, pos: s.pos, rol: s.rol, kw: s.kw, fit: s.fit, fitT: nu(), geschorst: weg(s) }; }), opst.formatie, nu()); gekozen = null; }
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
    if (e.target.id === 'cbFormatie'){ opst.formatie = e.target.value; opst.basis = herschik(opst.basis, opst.formatie); gekozen = null; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbFormatie'); return; }
    if (e.target.id === 'cbApartUit'){ opst.tactiekUit = e.target.checked ? C.tactiek(opst.tactiek) : null; opst.bewerk = e.target.checked ? 'uit' : 'thuis'; tekenOpstelling(); bewaarOpstelling(); focusNa('#cbApartUit'); }
    else if (e.target.id === 'cbGeheim'){ opst.geheim = e.target.checked; bewaarOpstelling(); }
    else if (e.target.hasAttribute('data-spec')){ var k = e.target.getAttribute('data-spec'); if (e.target.value) opst.specialisten[k] = e.target.value; else delete opst.specialisten[k]; bewaarOpstelling(); }
  });
  var wasStaand = staand(), doekTimer = 0;
  window.addEventListener('resize', function(){ clearTimeout(doekTimer); doekTimer = setTimeout(function(){ if (scherm === 'wedstrijd' && wed && $('cbDoek')) tekenStadion(stadionNiv(wed), wed.thuis.k1, wed.thuis.k2 || '#FBF6F1'); }, 150); });
  window.addEventListener('resize', function(){ if (staand() !== wasStaand){ wasStaand = staand(); if (scherm === 'opstelling' && club) tekenOpstelling(); } });
  function focusNa(sel){ var el = $('cb-opstelling').querySelector(sel); if (el){ if (!el.hasAttribute('tabindex') && el.tagName !== 'BUTTON') el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }

  /* ---------- de wedstrijd terugkijken ---------- */
  var wedKeuze = null, wed = null, speler2 = null;
  var intro3d = null;
  /* in welk stadion de herhaling speelt: dat van de thuisclub, maar een bekerwedstrijd altijd in een stadion van niveau R.bekerStadion */
  function stadionNiv(w){ return w.beker ? R.bekerStadion : Math.max(1, Math.min(5, (w.thuis && w.thuis.stadion) || 1)); }
  function stopWedstrijd(){ if (intro3d){ intro3d.stop(true); intro3d = null; lotMuziekStop(); } if (speler2){ cancelAnimationFrame(speler2.raf); speler2 = null; } }
  /* De intro van een wedstrijd (clubbaas-intro.js): een keer per wedstrijd en per apparaat, en altijd over te slaan.
     In de Kerstbeker in het grootste stadion in de sneeuw. Daarbuiten bij elke wedstrijd die je terugkijkt, ook van andere clubs,
     in het stadion van de thuisclub en zonder de doelpunten: de camera vliegt naar binnen en landt bij de opstellingen. Niet bij een oefenwedstrijd.
     Niet bij Alle wedstrijden op het digibord, niet als je vanuit de krant naar een goal springt, en niet voor wie minder beweging wil. */
  function introSleutel(w){ return 'cb-intro3d-' + w.dag + '-' + (w.kerst ? '' : (w.beker ? 'b' : w.div || 0) + '-') + (w.m != null ? w.m : wedKeuze && wedKeuze.m != null ? wedKeuze.m : (w.thuis.naam + '|' + w.uit.naam)); }
  function introNodig(w){
    if (w.oefen || !window.CBINTRO || !CBINTRO.kan() || (bordModus && bordConf) || (wedKeuze && wedKeuze.spring)) return false;
    try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false; } catch (e){}
    try { if (localStorage.getItem(introSleutel(w))) return false; } catch (e){}
    return true;
  }
  function speelIntro(w, ring, daarna, landen){
    var elf = (w.sim && w.sim.elf) || [[], []], kies = function(k){ var n = (elf[k] || []).map(function(x){ return x.naam; }); return [10, 9, 8, 7, 6, 5, 4, 0].map(function(i){ return n[i] || ''; }); };
    var a = null; try { if (window.GELUID && GELUID.aan()){ /* alleen de Kerstbeker heeft muziek bij de intro; een gewone wedstrijd is stil */ a = w.kerst ? lotMuziek() : null; if (a){ a.muted = false; a.volume = 0.9; a.currentTime = 0; var pr = a.play(); if (pr && pr.catch) pr.catch(function(){}); } } } catch (e){ a = null; }
    try { localStorage.setItem(introSleutel(w), '1'); } catch (e){}
    /* wat er op de titelkaart en de affiche staat */
    var soort = w.kerst ? 'Kerstbeker' : w.supercup ? 'Supercup' : w.beker ? 'Klassenbeker' : w.vrij ? 'Vriendschappelijk' : C.divNaam(w.div || (club && club.div) || 1);
    var ronde = w.beker ? (w.supercup ? '' : w.rondeNaam || '') : w.ronde ? 'Speelronde ' + w.ronde : '';
    /* de spelers in het tenue van hun club, net als in de herhaling: thuis het thuistenue, uit het uittenue, de keeper (de laatste) in geel */
    var kits = [w.thuis, w.uit].map(function(c, k){
      if (!k) return { k1: c.k1, k2: c.k2, patroon: c.patroon };
      var u1 = c.uitK1 || c.k2, u2 = c.uitK2 || c.k1, up = c.uitPat || 'effen';
      if (ring[1] === u1 || !(ring[1] === c.k1 || ring[1] === u2)) return { k1: u1, k2: u2, patroon: up };
      if (ring[1] === u2) return { k1: u2, k2: u1, patroon: 'effen' };
      return { k1: c.k1, k2: c.k2, patroon: c.patroon };
    });
    /* een lang woord in de clubnaam: kleinere letters op de kaart, zodat het woord heel blijft */
    var lang = function(c){ return String(c.naam || '').split(/\s+/).some(function(x){ return x.length > 9; }) ? ' lang' : ''; };
    var gezicht = function(naam, k, i){ return C.gezichtTenue ? C.gezichtTenue(naam, 100, i === 7 ? { k1: '#F2D649', k2: '#14224C', patroon: 'effen' } : kits[k]) : ''; };
    /* volledig scherm werkt ook al tijdens de intro: de herhaling (die de knop anders bedient) is er dan nog niet.
       Zodra de herhaling start, neemt die de knop over en gaat schermvullend verder (window.CBVOLAAN) */
    (function(){
      var vk = $('cbVol'), tv = $('cbTv'); if (!vk || !tv) return;
      function maat(){
        if (!tv.isConnected) return;
        if (!tv.classList.contains('vol')) tv.style.removeProperty('--volb');
        else { var lens = $('cbLens'), bed = tv.querySelector('.cb-bediening'); if (lens && bed) for (var n = 0; n < 2; n++){ var asp = lens.offsetWidth / Math.max(1, lens.offsetHeight); tv.style.setProperty('--volb', Math.max(240, Math.floor(Math.min(tv.clientWidth - 28, (tv.clientHeight - bed.offsetHeight - 34) * asp))) + 'px'); } }
        window.dispatchEvent(new Event('resize'));
      }
      function zet(aan){
        tv.classList.toggle('vol', aan); document.documentElement.classList.toggle('cb-volopen', aan); window.CBVOLAAN = aan;
        vk.setAttribute('aria-pressed', aan); vk.textContent = aan ? 'Sluit volledig scherm' : 'Volledig scherm';
        maat(); setTimeout(function(){ if (vk.onclick === klik) maat(); }, 120); setTimeout(function(){ if (vk.onclick === klik) maat(); }, 500);
      }
      function klik(){
        if (!tv.classList.contains('vol')){ zet(true); if (tv.requestFullscreen){ var b = tv.requestFullscreen(); if (b && b.catch) b.catch(function(){}); } }
        else { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); zet(false); }
      }
      vk.onclick = klik;
      /* de echte schermvullende stand komt pas even na de klik: meet opnieuw zodra het scherm echt groot is,
         anders blijft de intro zo klein als het venster daarvoor was. Esc sluit ook de laag */
      var echt = false, bezig = false, klik0 = klik;
      klik = function(){ echt = !tv.classList.contains('vol') && !!tv.requestFullscreen; klik0(); }; vk.onclick = klik;
      function vanMij(){ return tv.isConnected && vk.onclick === klik; }
      function opMaat(){ if (!vanMij()){ window.removeEventListener('resize', opMaat); return; } if (bezig || !tv.classList.contains('vol')) return; bezig = true; maat(); bezig = false; }
      function opVol(){
        if (!vanMij()){ document.removeEventListener('fullscreenchange', opVol); return; }
        if (document.fullscreenElement){ opMaat(); setTimeout(opMaat, 250); setTimeout(opMaat, 900); }
        else if (echt && tv.classList.contains('vol')){ echt = false; zet(false); }
      }
      window.addEventListener('resize', opMaat); document.addEventListener('fullscreenchange', opVol);
      if (window.CBVOLAAN) zet(true);
    })();
    intro3d = CBINTRO.speel($('cbLens'), { thuis: w.thuis, uit: w.uit, ring: ring, namen: [kies(0), kies(1)], gezicht: gezicht, ronde: ronde, titel: soort, tag: soort + ' · de mooiste doelpunten', niv: w.kerst ? 5 : stadionNiv(w), kerst: !!w.kerst, kort: !w.kerst, audio: a, opst: [0, 1].map(function(k){ return (elf[k] || []).slice(0, 11).map(function(x){ return { naam: x.naam, pos: x.pos }; }); }),
      kaart: '<div class="cbi-affiche"><span class="rond">' + esc(soort) + (ronde ? ' · ' + esc(ronde) : '') + '</span><div class="duel"><div class="club' + lang(w.thuis) + '" style="--k:' + esc(w.thuis.k1 || '#F26749') + '">' + logo(w.thuis, 120) + '<span>' + esc(w.thuis.naam) + '</span></div><div class="club u' + lang(w.uit) + '" style="--k:' + esc(w.uit.k1 || '#EA9836') + '">' + logo(w.uit, 120) + '<span>' + esc(w.uit.naam) + '</span></div><b class="tegen">VS</b></div><span class="stad"><i>Straks</i>' + esc(w.thuis.stadionNaam || 'Stadion van ' + w.thuis.naam) + '</span></div>',
      opLanden: landen, opKlaar: function(x){ intro3d = null; lotMuziekStop(); daarna(x); } });
    /* de intro hoort helemaal in beeld: staat het speelveld half onder de rand (telefoon, laptop), dan schuift de pagina ernaartoe */
    (function(){
      var L = $('cbLens'), tv = $('cbTv'); if (!L || !L.scrollIntoView || (tv && tv.classList.contains('vol'))) return;
      var r = L.getBoundingClientRect(), onder = window.innerHeight - (staand() ? 72 : 0);
      if (r.top < 0 || r.bottom > onder) L.scrollIntoView({ block: r.height > onder ? 'start' : 'center', behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    })();
  }
  /* waar het veld en de spelers van de herhaling in de lens staan: de intro landt precies op dat beeld. Nog niets getekend: null */
  function landMeting(){
    var L = $('cbLens'), V = $('cbWedVeld'), m0 = $('cbM0_0');
    if (!L || !V || !m0 || !m0.style.transform) return null;
    var lr = L.getBoundingClientRect();
    var hoek = [[0, 0], [100, 0], [100, 100], [0, 100]].map(function(h){ var i = document.createElement('i'); i.style.cssText = 'position:absolute;width:0;height:0;left:' + h[0] + '%;top:' + h[1] + '%'; V.appendChild(i); var r = i.getBoundingClientRect(); i.remove(); return [r.left - lr.left, r.top - lr.top]; });
    var spelers = [0, 1].map(function(k){ var uit = []; for (var i = 0; i < 11; i++){ var e = $('cbM' + k + '_' + i); if (!e) break; var r = e.getBoundingClientRect(); uit.push([r.left + r.width / 2 - lr.left, r.top + r.height / 2 - lr.top, r.width]); } return uit; });
    return { lens: [lr.width, lr.height], hoek: hoek, spelers: spelers };
  }
  function laatsteWedstrijd(){ var n = (club.nieuws || []).filter(function(x){ return x.s === 'wedstrijd' || x.s === 'vrij' || (x.s === 'beker' && !x.walk); })[0]; return n ? { dag: n.dag, div: n.div, m: n.m } : null; }
  function tekenWedstrijd(){
    stopWedstrijd();
    var k = wedKeuze || laatsteWedstrijd();
    if (!k){
      $('cb-wedstrijd').innerHTML = '<div class="cb-wed"><div class="cb-kaart"><h2>Nog geen wedstrijd gespeeld</h2><p class="cb-klein">Je eerste wedstrijd is ' + tijdTekst((liga && liga.volgende) || C.volgendeWedstrijd(nu())) + '. Daarna kun je hem hier terugkijken, van boven, met alle kansen en goals.</p><button type="button" class="cb-knop cb-rand" data-naar="opstelling">Opstelling kiezen</button></div><aside class="cb-kol">' + oefenKaart() + '</aside></div>';
      return;
    }
    $('cb-wedstrijd').innerHTML = '<div class="cb-kaart"><p class="cb-klein">De wedstrijd wordt geladen...</p></div>';
    api(k.oefen ? '/oefen' + (k.sl ? '?sl=' + encodeURIComponent(k.sl) : '') : '/wedstrijd?dag=' + encodeURIComponent(k.dag) + '&div=' + k.div + '&m=' + k.m).then(function(w){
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
    /* de kern in een zin: wie kreeg de beste kansen, en liep het ook zo af? Alleen bij wedstrijden met de
       berekening van v644 (sim.v 2): die bewaart per kans de verwachte goals, de blokken, de vorm en de fitheid aan het eind. */
    var kern = '';
    if (sim.v >= 2 && sim.xg){
      var xg = sim.xg, kom = function(v){ return v.toFixed(1).replace('.', ','); }, beter = xg[0] >= xg[1] ? 0 : 1, win = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1;
      var cijfers = kom(xg[beter]) + ' tegen ' + kom(xg[1 - beter]) + ' verwachte goals';
      kern = Math.abs(xg[0] - xg[1]) < 0.5 ? 'De kansen waren ongeveer even groot (' + kom(xg[0]) + ' tegen ' + kom(xg[1]) + ' verwachte goals)' + (win < 0 ? ': een gelijkspel past daarbij.' : ': ' + esc(nm[win]) + ' maakte ze beter af.')
        : win === beter ? esc(nm[beter]) + ' kreeg de betere kansen (' + cijfers + ') en won verdiend.'
        : win < 0 ? esc(nm[beter]) + ' kreeg de betere kansen (' + cijfers + '), maar maakte ze niet af: gelijk.'
        : esc(nm[beter]) + ' kreeg de betere kansen (' + cijfers + '), maar ' + esc(nm[win]) + ' won: scherp afgewerkt of een sterke keeper.';
      [0, 1].forEach(function(k){
        var gemist = sim.momenten.filter(function(x){ return x.k === k && x.groot && x.s !== 'goal'; }).length;
        if (gemist >= 3) uit.push(esc(nm[k]) + ' liet ' + gemist + ' grote kansen liggen.');
        if ((sim.geblokt || [])[k] >= 4) uit.push('De verdedigers van ' + esc(nm[1 - k]) + ' blokten ' + sim.geblokt[k] + ' schoten van ' + esc(nm[k]) + '.');
        var vf = (sim.vorm || [])[k] || 1;
        if (Math.abs(vf - 1) >= 0.015) uit.push(esc(nm[k]) + (vf > 1 ? ' was in vorm door de laatste uitslagen: ' : ' was uit vorm door de laatste uitslagen: ') + Math.round(Math.abs(vf - 1) * 100) + '% ' + (vf > 1 ? 'sterker' : 'zwakker') + ' dan normaal.');
      });
      if (sim.eindFit && Math.abs(sim.eindFit[0] - sim.eindFit[1]) >= 8){
        var moeK = sim.eindFit[0] < sim.eindFit[1] ? 0 : 1;
        uit.push(esc(nm[moeK]) + ' was aan het eind veel moeier dan ' + esc(nm[1 - moeK]) + ' (fitheid ' + sim.eindFit[moeK] + ' tegen ' + sim.eindFit[1 - moeK] + '). Verse invallers of minder druk helpen.');
      }
    }
    /* hoeveel tactiek tegen tactiek scheelde: de kans op een schot per aanval is 0,12 + 0,6 × q, met q ongeveer de helft
       bij even sterke ploegen. Een factor f maakt de aanval f keer zo zwaar. */
    function schotKans(f){ return 0.12 + 0.6 * f / (f + 1); }
    function procent(f){ var p = Math.round((schotKans(f) / schotKans(1) - 1) * 100); return (p > 0 ? '+' : '') + p + '%'; }
    var extra = [0, 1].map(function(k){ var f = C.tegenFactor(tk[k], tk[1 - k]); return heeftTk && f !== 1 ? sim.schoten[k] * (1 - schotKans(1) / schotKans(f)) : 0; });
    if (heeftTk) [0, 1].forEach(function(k){
      var a = tk[k], d = tk[1 - k], n = esc(nm[k]), m = esc(nm[1 - k]);
      if (d.linie === 'hoog' && (a.via === 'lang' || a.via === 'vleugels')) uit.push(n + ' speelde ' + (a.via === 'lang' ? 'lange ballen' : 'via de vleugels') + ' achter de hoge linie van ' + m + '. Dat werkte: ' + procent(1.12) + ' kans op een schot per aanval.');
      if (d.linie === 'diep' && a.via === 'midden') uit.push(n + ' zocht het door het midden, maar ' + m + ' stond diep en dicht: ' + procent(0.92) + ' kans op een schot per aanval.');
      if (a.stijl === 'verdedigend' && d.druk === 'hoog') uit.push(n + ' liet ' + m + ' komen en counterde op hun hoge druk: ' + procent(1.1) + ' kans op een schot per aanval.');
      if (d.breedte === 'smal' && a.via === 'vleugels') uit.push(m + ' speelde smal, dus de vleugels van ' + n + ' lagen open: ' + procent(1.08) + ' kans op een schot per aanval.');
      if (d.breedte === 'breed' && a.via === 'midden') uit.push(m + ' speelde breed, dus het midden lag open voor ' + n + ': ' + procent(1.06) + ' kans op een schot per aanval.');
    });
    sim.momenten.forEach(function(x){
      if (x.s === 'rood') uit.push(esc(x.naam) + ' (' + esc(nm[x.k]) + ') kreeg in minuut ' + x.m + ' rood; daarna speelde ' + esc(nm[x.k]) + ' met tien.');
      /* de slotfase (x.slot) is er bijna elke wedstrijd: die hoeft niet in de uitleg */
      if (x.s === 'tactiek' && !x.slot) uit.push('Minuut ' + x.m + ': ' + esc(x.tekst));
    });
    /* moe: meer dan bij een gewone druk en een gewoon tempo */
    if (sim.moeKost) [0, 1].forEach(function(k){ if (sim.moeKost[k] >= R.moe.midden + 4) uit.push(esc(nm[k]) + ' liep zich leeg (hoge druk of een snel tempo): de spelers zijn na deze wedstrijd extra moe.'); });
    if (!uit.length) uit.push('Een gelijkopgaande wedstrijd: geen van beide ploegen had echt een voordeel.');
    var mk = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1, netto = mk < 0 ? 0 : extra[mk] - extra[1 - mk];
    var half = Math.round(Math.abs(netto) * 2) / 2, schotTekst = half === 0.5 ? 'een half schot' : String(half).replace('.', ',') + (half === 1 ? ' schot' : ' schoten');
    var jouw = mk < 0 || !heeftTk ? '' : '<p class="cb-tipregel" style="margin:6px 0 0">' + (half >= 0.5 ? 'Jouw tactiek tegen die van ' + esc(nm[1 - mk]) + ' leverde je ongeveer <b>' + schotTekst + ' ' + (netto > 0 ? 'meer' : 'minder') + '</b> op dan hen.' : !extra[0] && !extra[1] ? 'Jouw tactiek en die van ' + esc(nm[1 - mk]) + ' werkten niet speciaal tegen elkaar: niemand had daar voordeel van.' : 'Jouw tactiek en die van ' + esc(nm[1 - mk]) + ' hieven elkaar ongeveer op.') + ' Kijk bij je opstelling wat sterk en zwak is tegen hun spel.</p>';
    return '<div class="cb-kaart cb-waarom"><h3>Waarom deze uitslag?</h3>' + (kern ? '<p class="cb-tipregel cb-kern"><b>' + kern + '</b><small>Verwachte goals: zoveel goals maak je gemiddeld met deze kansen.</small></p>' : '') + '<ul>' + uit.slice(0, kern ? 6 : 5).map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>' + jouw +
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
  /* drie letters voor de scorebalk in de herhaling: FC Voorbeeld wordt VOO */
  function afkClub(n){ var s = String(n || '').replace(/^(FC|SC|SV|VV)\s+/i, '').replace(/[^A-Za-z0-9\u00C0-\u024F]/g, ''); return (s || String(n || '?')).slice(0, 3).toUpperCase(); }
  /* twee clubs met dezelfde drie letters: dan de eerste twee en de laatste */
  function afkPaar(a, b){ var x = afkClub(a), y = afkClub(b); if (x !== y) return [x, y]; var kort = function(n){ var s = String(n || '').replace(/[^A-Za-z0-9À-ɏ]/g, ''); return (s.slice(0, 2) + s.slice(-1)).toUpperCase(); }; return [kort(a), kort(b)]; }
  function toonWedstrijd(){
    var w = wed, sim = w.sim, ploeg = [w.thuis, w.uit];
    /* de ring van een ploeg: zijn eerste kleur, tenzij die wegvalt op het blauwe veld of op de kleur van de thuisploeg */
    function zichtbaar(k){ return ['#204ECF', '#14224C', '#1A1C24', '#163A9E'].every(function(x){ return verschilKleur(k, x) >= 170; }) && verschilKleur(k, '#F2D649') >= 90; }
    /* de uitploeg: eerst zijn eigen kleur, botst die met de thuisploeg dan het uittenue, anders een vaste kleur die wel afsteekt */
    function ringVan(c, niet){ var kies = (niet ? [c.uitK1, c.uitK2, c.k1, c.k2] : [c.k1, c.k2]).concat(['#FBF6F1', '#F26749', '#EA9836', '#83A5F2']).filter(function(k){ return k && /^#[0-9a-fA-F]{6}$/.test(k) && zichtbaar(k); }); if (!niet) return kies[0] || '#FBF6F1'; var goed = kies.filter(function(k){ return verschilKleur(k, niet) >= 200; }); return goed[0] || kies.sort(function(p, q){ return verschilKleur(q, niet) - verschilKleur(p, niet); })[0]; }
    var r0 = ringVan(w.thuis), ring = [r0, ringVan(w.uit, r0)];
    var afk2 = afkPaar(w.thuis.naam, w.uit.naam);
    var bron = liga && liga.laatste && liga.laatste.dag === w.dag && liga.laatste.div === w.div ? liga.laatste : kijkData[w.div] && kijkData[w.div].laatste && kijkData[w.div].laatste.dag === w.dag ? kijkData[w.div].laatste : null;
    var andere = bron ? bron.wedstrijden : [];
    var eerder = (club.nieuws || []).filter(function(x){ return x.s === 'wedstrijd' || x.s === 'oefen' || x.s === 'vrij' || (x.s === 'beker' && !x.walk); });
    var deze = !wedKeuze ? '' : wedKeuze.oefen ? (wedKeuze.sl ? 'oefen:' + wedKeuze.sl : club.oefen && club.oefen.sleutel ? 'oefen:' + club.oefen.sleutel : '') : wedSleutel(wedKeuze), verstop = !!deze && eerder.some(function(x){ return wedSleutel(x) === deze && ongezien(x); });
    /* op het digibord: een verse wedstrijd en Alle wedstrijden verklappen de uitslag niet */
    if (bordModus && (bordVers || bordConf)) verstop = true;
    if (bordModus && bordVol) window.CBVOLAAN = true;
    $('cb-wedstrijd').innerHTML = '<div class="cb-wed"><section class="cb-kaart">' +
      '<div class="cb-rij"><h2>' + (w.oefen ? 'Oefenwedstrijd' : w.beker ? (w.supercup ? 'Supercup' : (w.kerst ? 'Kerstbeker, ' : 'Klassenbeker, ') + esc(w.rondeNaam)) : w.vrij ? 'Vriendschappelijk, vrij in ronde ' + w.ronde : 'Speelronde ' + w.ronde) + ' · ' + esc(w.thuis.naam) + ' tegen ' + esc(w.uit.naam) + '</h2><span class="cb-klein">gespeeld ' + tijdTekst(w.gespeeld) + '</span></div>' +
      (function(){
        var mk = club && w.thuis.naam === club.naam ? 0 : club && w.uit.naam === club.naam ? 1 : -1;
        return '<div class="cb-wiewie">' + [0, 1].map(function(k){ return '<span class="cb-ww' + (mk < 0 ? '' : k === mk ? ' eigen' : ' ander') + '"><i style="--ring:' + ring[k] + '"></i>' + logo(ploeg[k], 26) + '<span class="cb-ww-t"><b>' + (k === mk ? 'Jouw spelers: ' : '') + esc(ploeg[k].naam) + '</b><small id="cbTk' + k + '"></small></span></span>'; }).join('') + '</div>';
      })() +
      '<div class="cb-tv" id="cbTv"><div class="cb-lens' + (staand() ? ' staand' : '') + '" id="cbLens"><div class="cb-stadion cb-3dst niv' + stadionNiv(w) + (staand() ? ' staand' : '') + '" id="cbStadion" style="--t1:' + w.thuis.k1 + ';--t2:' + (w.thuis.k2 || '#FBF6F1') + ';--rij:max(' + (22 + 5 * stadionNiv(w)) + 'px,' + ((22 + 5 * stadionNiv(w)) / 7.9).toFixed(2) + 'cqw)">' +
        '<canvas class="cb-doek" id="cbDoek" aria-hidden="true"></canvas>' +
        '<span class="cb-stadionnaam">' + esc(w.thuis.stadionNaam || 'Stadion van ' + w.thuis.naam) + '</span>' +
      '<i class="cb-mast lb"></i><i class="cb-mast rb"></i><i class="cb-mast lo"></i><i class="cb-mast ro"></i>' +
      '<div class="cb-veldvak cb-3d' + (staand() ? ' staand' : '') + '" id="cbWedVeld" style="transform:rotateX(' + kantelNu() + 'deg)"><div class="cb-wand n"></div><div class="cb-wand z"></div><div class="cb-wand w"></div><div class="cb-wand o"></div>' + veldLijnen(staand()) + '<svg class="cb-passlijn" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g id="cbLinG"></g><line id="cbPassL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/><line id="cbBuitenL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/><line id="cbSchotL" x1="0" y1="0" x2="0" y2="0" vector-effect="non-scaling-stroke"/></svg>' +
        /* de doelen in 3D: palen en lat, een dak, een achterkant en twee zijkanten van net */
        [staand() ? 'o' : 'l', staand() ? 'b' : 'r'].map(function(k){ return '<div class="cb-doel3d ' + k + '" aria-hidden="true"><i class="dak"></i><i class="achter"></i><i class="zij a"></i><i class="zij b"></i><i class="voor"></i></div>'; }).join('') + '<div id="cbMannen"></div>' +
        '<i class="cb-spoor" id="cbSpoor0"></i><i class="cb-spoor" id="cbSpoor1"></i><i class="cb-spoor" id="cbSpoor2"></i><i class="cb-spoor" id="cbSpoor3"></i>' +
        '<i class="cb-balschaduw" id="cbBalSchaduw"></i><i class="cb-bal" id="cbBal"></i><span class="cb-naamkaart" id="cbNaamkaart" hidden></span><i class="cb-net" id="cbNet"></i><i class="cb-vlag" id="cbVlag" hidden><b></b></i><i class="cb-pof" id="cbPof"></i><div id="cbVonken"></div></div></div><span class="cb-herhaal" id="cbHerhaal" hidden>Herhaling</span><div class="cb-wisselbord" id="cbWbord" hidden></div><div class="cb-pensbord" id="cbPensBord" hidden></div>' +
        '<i class="cb-letter" aria-hidden="true"></i><div class="cb-conf" id="cbConf" aria-hidden="true"></div><i class="cb-wipe" id="cbWipe" aria-hidden="true"></i>' +
        '<div class="cb-bug" aria-hidden="true"><span class="cb-bug-t"><i style="background:' + ring[0] + '"></i>' + logo(w.thuis, 20) + esc(afk2[0]) + '</span><b id="cbBugS">0 - 0</b><span class="cb-bug-t">' + esc(afk2[1]) + logo(w.uit, 20) + '<i style="background:' + ring[1] + '"></i></span><em id="cbBugK">0:00</em></div><div class="cb-bugm" id="cbBugM" aria-hidden="true" hidden></div>' +
        '<span class="cb-sting" id="cbSting" hidden></span><div class="cb-tvstats" id="cbTvStats" hidden></div><p class="cb-comm" id="cbComm" hidden></p>' +
        '<p class="cb-roep" id="cbRoep" hidden></p></div>' +
      '<div class="cb-bediening"><button type="button" class="cb-knop cb-rand cb-smal" id="cbPauze">Pauze</button>' +
      '<label class="cb-tijdlijn"><span class="sronly">Waar in de wedstrijd</span><input type="range" min="0" max="1000" value="0" id="cbSchuif"><span id="cbStreepjes"></span></label>' +
      '<button type="button" class="cb-knop cb-rand cb-smal" id="cbSamen" aria-pressed="false">Samenvatting</button>' +
      '<details class="cb-wmenu" id="cbMeer"><summary class="cb-knop cb-rand cb-smal">Meer<i aria-hidden="true"></i></summary><div class="cb-wmenulijst">' +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbSnel">Snelheid 1×</button>' +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbKansen" aria-pressed="false">Alleen de kansen</button>' +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbLinies" aria-pressed="false">Linies</button>' +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbGeluid" aria-pressed="false">Geluid uit</button>' +
        '<button type="button" class="cb-knop cb-rand cb-smal" id="cbEind">Naar het eindsignaal</button>' +
        '<p>Toetsen: spatie is pauze, de pijltjes spoelen, F is volledig scherm.</p></div></details>' +
      '<button type="button" class="cb-knop cb-rand cb-smal cb-volknop" id="cbVol" aria-pressed="false">Volledig scherm</button></div></div></section>' +
      '<aside class="cb-kol"><div class="cb-kaart"><h3>Verslag</h3><ol class="cb-verslag" id="cbVerslag" aria-live="polite"></ol></div>' +
      '<div class="cb-kaart"><h3>Cijfers</h3><div id="cbCijfers"></div></div>' +
      '<div id="cbNaWed"' + (verstop ? ' hidden' : '') + '>' + waarom(w) + '<div id="cbRapport"></div><div id="cbHeat"></div>' + schotenKaart(w, ring) + (andere.length ? '<div class="cb-kaart"><h3>Uitslagen van deze ronde</h3><ul class="cb-uitslagen">' + andere.map(function(a){ return '<li><button type="button" data-kijk="' + esc(w.dag) + '|' + w.div + '|' + a.m + '"' + (!wedKeuze.oefen && a.m === wedKeuze.m ? ' aria-current="true"' : '') + '><span>' + esc(a.t) + '</span><b>' + a.s[0] + ' - ' + a.s[1] + '</b><span>' + esc(a.u) + '</span></button></li>'; }).join('') + '</ul></div>' : '') +
      (eerder.length > 1 ? '<div class="cb-kaart"><h3>Je vorige wedstrijden</h3><ul class="cb-nieuws">' + eerder.slice(0, 5).map(nieuwsRegel).join('') + '</ul></div>' : '') +
      '</div></aside></div>';
    requestAnimationFrame(function(){ tekenStadion(stadionNiv(w), w.thuis.k1, w.thuis.k2 || '#FBF6F1'); });
    var begin = function(naIntro, wacht){
    /* liet de intro de opstellingen al in 3D zien, dan slaat de herhaling zijn eigen opstellingenscherm over */
    startSpeler(w, ring, ploeg, verstop ? function(){
      if (!bordModus) markeer(deze);
      var em = $('cbNaWed'); if (em){ em.hidden = false; var lijst = em.querySelector('.cb-nieuws'); if (lijst) lijst.innerHTML = eerder.slice(0, 5).map(nieuwsRegel).join(''); }
    } : null, { zonderOpst: !!(naIntro && naIntro.opst), wacht: !!wacht });
    /* Alle wedstrijden op het digibord: elke wedstrijd als samenvatting, en dan door naar de volgende */
    if (bordModus && bordConf && speler2){ speler2.opKlaar = confKlaar; var sk2 = $('cbSamen'); if (sk2) sk2.click(); }
    /* vanuit de krant: meteen naar het moment van de goal */
    if (wedKeuze && wedKeuze.spring && speler2 && speler2.springM){ speler2.springM(wedKeuze.spring); delete wedKeuze.spring; }
    };
    /* een wedstrijd van je eigen club en elke wedstrijd in de Kerstbeker begint met de intro; de herhaling start als die klaar is of wordt overgeslagen */
    if (introNodig(w)){
      /* vlak voor het eind van de intro start de herhaling er al onder, stil en wachtend: de intro landt op dat beeld */
      var geland = false;
      speelIntro(w, ring, function(x){
        if (wed !== w || !$('cbLens')) return;
        if (!geland) begin(x); else if (speler2 && speler2.wacht){ speler2.wacht = false; speler2.speelt = true; }
      }, function(x){
        if (wed !== w || !$('cbLens') || staand() || geland) return null;
        geland = true; begin(x, true); return landMeting;
      });
    } else begin();
  }
  var SP = window.CBSPELER({ club: function(){ return club; }, zet: function(st){ speler2 = st; }, huidig: function(){ return speler2; } }), tekenStadion = SP.tekenStadion, startSpeler = SP.startSpeler, kantelNu = SP.kantelNu;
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
  var standTab = ls('cb-standtab') || 'stand';
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-standtab]'); if (!b) return; standTab = b.getAttribute('data-standtab'); ls('cb-standtab', standTab); tekenStand(); var n = document.querySelector('[data-standtab="' + standTab + '"]'); if (n) n.focus(); });
  function tekenStand(){
    var l = ligaNu(), kijk = !!l.kijk, st = l.clubs || [], sp = spoiler('competitie');
    if (sp){ $('cb-stand').innerHTML = '<div style="max-width:640px">' + muur(sp, 'De stand') + '</div>'; return; }
    var echt = st.filter(function(x){ return !x.bot; });
    var tabel = '<table class="cb-tabel"><thead><tr><th>Plek</th><th>Club</th><th class="r" title="gespeeld">Gs</th><th class="r cb-wgv" title="gewonnen">W</th><th class="r cb-wgv" title="gelijk">G</th><th class="r cb-wgv" title="verloren">V</th><th class="r" title="doelpunten voor en tegen"><span class="cb-lang">Doelsaldo</span><span class="cb-kort">Goals</span></th><th class="r"><span class="cb-lang">Punten</span><span class="cb-kort">Ptn</span></th></tr></thead><tbody>' + st.map(function(x, i){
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
    var tabsS = [['stand', 'Stand'], ['uitslagen', 'Uitslagen en nieuws'], ['seizoen', 'Seizoen en topscorers']].concat(kijk ? [] : [['programma', 'Mijn programma']]);
    if (!tabsS.some(function(x){ return x[0] === standTab; })) standTab = 'stand';
    var kop = '<div class="cb-rij cb-standkop"><h2>' + divKeuze('stand') + ' · seizoen ' + (l.seizoen || 1) + ', na ' + (l.ronde || 0) + ' van ' + rondes() + ' speelrondes</h2>' +
      '<div class="cb-binnentabs" role="tablist" aria-label="Onderdeel van de stand">' + tabsS.map(function(x){ return '<button type="button" role="tab" data-standtab="' + x[0] + '" aria-selected="' + (standTab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>' + toeschouwer(l);
    var live = '<a class="cb-live" href="clubbaas.html?bord=1' + (kijk ? '&amp;div=' + l.div : '') + '" target="_blank" rel="noopener">Clubbaas live: de wedstrijd van de ronde op het bord</a>';
    var inhoud = standTab === 'uitslagen' ? '<div class="cb-kol"><div class="cb-kaart"><h2>Uitslagen van de laatste ronde</h2>' + laatste + '</div>' + live + '</div><div class="cb-kol">' + nieuwsKaart(l) + '</div>' :
      standTab === 'seizoen' ? '<div class="cb-kol">' + (verloopKaart(l) || '<div class="cb-kaart"><p class="cb-klein" style="margin:0">Na de eerste speelronde zie je hier hoe het seizoen loopt.</p></div>') + '</div><div class="cb-kol">' + topscorersKaart(l) + '</div>' :
      standTab === 'programma' ? '<div class="cb-kol">' + mijnProgramma(l) + '</div><div class="cb-kol">' + oefenKaart() + '</div>' :
      '<div class="cb-kol"><div class="cb-kaart">' + tabel +
        '<details class="cb-meer"><summary>Hoe werkt de competitie?</summary><p class="cb-klein">Een divisie heeft 8 tot ' + R.maxDivisie + ' clubs. Clubs met "vult aan" zijn computerclubs, zodat er altijd minstens acht spelen. Bij een oneven aantal is elke ronde een club vrij; die speelt vriendschappelijk. Winst is 3 punten, gelijk 1. De beste ' + R.promotie + ' gaan na het seizoen een divisie omhoog, de laatste ' + R.promotie + ' een omlaag. De nummers 3 en 4 van onderen spelen daarna play-offs tegen de nummers 3 en 4 van de divisie eronder. Computerclubs tellen hierbij niet mee.</p></details></div></div>' +
        '<div class="cb-kol">' + spanningKaart(l) + (l.playoff && !l.playoff.klaar && !kijk ? playoffHtml(l.playoff) : '') + (kijk ? '' : voorspelKaart(l)) + live + '</div>';
    $('cb-stand').innerHTML = kop + '<div class="cb-standscherm">' + inhoud + '</div>';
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
    var standClub = {}; try { ((ligaNu() || {}).clubs || []).forEach(function(c){ if (c && c.naam && c.logo) standClub[c.naam] = c; }); } catch (e){}
    rijen.forEach(function(rij, ri){
      rij.forEach(function(sp, i){
        var x = Math.round((i + 1) * 320 / (rij.length + 1)), y = ys[ri];
        /* (v608) het clublogo rechtsonder bij het gezicht; oudere artikelen zonder logo zoeken het op in de stand */
        var cl = sp.logo ? sp : standClub[sp.club] || null;
        g += gezichtSvg(sp.naam, x, y, 15, sp.k1 || '#204ECF', 'blij') + (cl && cl.logo ? '<g transform="translate(' + (x + 7) + ' ' + (y + 1) + ')"><circle cx="8" cy="8" r="9.5" fill="#0B1029" opacity=".55"/>' + C.logoSvg(cl.logo, cl.k1, cl.k2, 16, '', cl.vorm, cl.letters) + '</g>' : '') +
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
    return '<div class="kr-lees" data-art="' + esc(a.id) + '"><p><b>' + (a.soort === 'grafiek' ? 'Grafiekvraag' : 'Leesvraag') + '</b> ' + esc(a.lv.v) + '</p>' +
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
  /* in de kolommen staat een artikel eerst ingeklapt: kop, uitslag en intro, met "Lees verder" */
  var krantOpen = {}, krantAlles = false;
  /* live artikelen (de voorspellingen van deze ronde) krijgen elke keer een nieuwe tijd: die herken je aan hun kop */
  /* ---------- de cartoon van de week ---------- */
  /* tekst in regels van hoogstens max tekens, voor in een tekstballon */
  function regels(t, max){
    var w = String(t || '').split(' '), uit = [], r = '';
    w.forEach(function(x){ if (r && (r + ' ' + x).length > max){ uit.push(r); r = x; } else r = r ? r + ' ' + x : x; });
    if (r) uit.push(r);
    return uit;
  }
  /* een tekstballon met een staartje naar (px, py) */
  function ballonSvg(tekst, x, y, w, px, py){
    var l = regels(tekst, Math.max(10, Math.round(w / 10.5))), h = 22 + l.length * 23, mx = x + w / 2, by = y + h;
    var staart = py > by ? 'M' + (mx - 12) + ' ' + (by - 2) + 'L' + px + ' ' + py + 'L' + (mx + 10) + ' ' + (by - 2) : '';
    return '<g class="kr-ballon"><path d="' + staart + '" fill="#FFFFFF" stroke="#14224C" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="16" fill="#FFFFFF" stroke="#14224C" stroke-width="2.5"/>' +
      (staart ? '<rect x="' + (mx - 11) + '" y="' + (by - 5) + '" width="20" height="6" fill="#FFFFFF"/>' : '') +
      l.map(function(s, i){ return '<text x="' + mx + '" y="' + (y + 29 + i * 23) + '" text-anchor="middle">' + esc(s) + '</text>'; }).join('') + '</g>';
  }
  function doelSvg(x, y, w, h, gezicht){
    var net = ''; for (var i = 1; i < 6; i++) net += '<path d="M' + (x + i * w / 6) + ' ' + y + 'V' + (y + h) + '"/>'; for (i = 1; i < 4; i++) net += '<path d="M' + x + ' ' + (y + i * h / 4) + 'H' + (x + w) + '"/>';
    return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#DCE6FC" opacity=".55"/><g stroke="#FFFFFF" stroke-width="1" opacity=".8">' + net + '</g>' +
      '<path d="M' + x + ' ' + (y + h) + 'V' + y + 'H' + (x + w) + 'V' + (y + h) + '" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round"/>' +
      '<path d="M' + x + ' ' + (y + h) + 'V' + y + 'H' + (x + w) + 'V' + (y + h) + '" fill="none" stroke="#14224C" stroke-width="2.5" stroke-linejoin="round" transform="translate(0 -0.5)" opacity=".9"/>' +
      (gezicht ? '<circle cx="' + (x + w * 0.36) + '" cy="' + (y + h * 0.42) + '" r="4" fill="#14224C"/><circle cx="' + (x + w * 0.64) + '" cy="' + (y + h * 0.42) + '" r="4" fill="#14224C"/><path d="M' + (x + w * 0.38) + ' ' + (y + h * 0.72) + 'Q' + (x + w / 2) + ' ' + (y + h * 0.6) + ' ' + (x + w * 0.62) + ' ' + (y + h * 0.72) + '" fill="none" stroke="#14224C" stroke-width="3" stroke-linecap="round"/>' : '') + '</g>';
  }
  function balSvg(x, y, r){ return '<g><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFFFFF" stroke="#14224C" stroke-width="2"/><path d="M' + x + ' ' + (y - r * 0.45) + 'l' + (r * 0.42) + ' ' + (r * 0.3) + 'l-' + (r * 0.16) + ' ' + (r * 0.5) + 'h-' + (r * 0.52) + 'l-' + (r * 0.16) + '-' + (r * 0.5) + 'z" fill="#14224C"/></g>'; }
  function bordSvg(x, y, tekst){ return '<g><rect x="' + x + '" y="' + y + '" width="74" height="34" rx="6" fill="#0B1029" stroke="#14224C" stroke-width="2.5"/><text x="' + (x + 37) + '" y="' + (y + 23) + '" text-anchor="middle" fill="#EA9836" font-family="ui-monospace,Consolas,monospace" font-size="17" font-weight="700">' + esc(tekst) + '</text></g>'; }
  function cartoonBeeld(a){
    var c = a.cartoon; if (!c) return '';
    var k1 = (c.club && c.club.k1) || '#204ECF', k2 = (c.tegen && c.tegen.k1) || '#F26749', r = C.rng(C.hash('ct:' + (a.id || a.t))), pub = '', i;
    for (i = 0; i < 40; i++) pub += '<circle cx="' + (6 + i * 8 + r() * 3).toFixed(1) + '" cy="' + (96 + r() * 18).toFixed(1) + '" r="4.2" fill="' + (r() < 0.5 ? k1 : r() < 0.6 ? k2 : '#83A5F2') + '" opacity=".55"/>';
    var bg = '<rect width="320" height="220" fill="#FBF6F1"/><rect y="88" width="320" height="34" fill="#E9E1D6"/>' + pub + '<rect y="122" width="320" height="98" fill="#2353D6"/><path d="M0 150H320" stroke="#FFFFFF" stroke-width="2" opacity=".5"/>';
    var s = '', bal = '', spx = 0, spy = 0, bx = 14, bw = 200;
    /* een inktrand om het gezichtje: een ring in de clubkleur valt anders weg tegen het blauwe veld */
    var hoofd = function(naam, x, y, rr, ring, st){ return '<circle cx="' + x + '" cy="' + y + '" r="' + (rr * 1.12 + 2.5).toFixed(1) + '" fill="#14224C"/>' + gezichtSvg(naam, x, y, rr, ring, st); };
    if (c.scene === 'pen'){
      s = doelSvg(206, 100, 100, 62) + hoofd(c.tegen.naam + ' keeper', 256, 132, 24, k2, c.red ? 'blij' : 'oeps') + hoofd(c.naam, 92, 160, 36, k1, c.red ? 'sip' : 'oeps');
      bal = c.red ? balSvg(286, 122, 9) : balSvg(298, 62, 9) + '<path d="M140 150Q230 60 288 66" fill="none" stroke="#14224C" stroke-width="2" stroke-dasharray="4 5"/>';
      if (c.spreker === 'keeper'){ spx = 248; spy = 104; bx = 40; bw = 196; } else { spx = 100; spy = 120; bx = 12; bw = 190; }
    } else if (c.scene === 'laat'){
      s = doelSvg(222, 104, 88, 56) + balSvg(266, 146, 8) + bordSvg(16, 128, c.m + "'") + hoofd(c.naam, 160, 158, 38, k1, 'trots');
      spx = 168; spy = 116; bx = 80; bw = 228;
    } else if (c.scene === 'comeback'){
      s = bordSvg(16, 130, c.score[0] + '-' + c.score[1]) + hoofd(c.club.naam + ' held', 168, 158, 38, k1, 'trots') + '<path d="M246 186V136M232 150l14-16 14 16" fill="none" stroke="#EA9836" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
      spx = 168; spy = 116; bx = 60; bw = 236;
    } else if (c.scene === 'hattrick'){
      s = hoofd(c.naam, 160, 150, 38, k1, 'blij') + balSvg(206, 192, 13) + balSvg(36, 150, 9) + balSvg(60, 170, 9) + balSvg(36, 190, 9);
      spx = 168; spy = 108; bx = 70; bw = 236;
    } else if (c.scene === 'rood'){
      s = hoofd('Scheidsrechter', 92, 158, 34, '#14224C', 'denkt') + '<g transform="rotate(-14 140 120)"><rect x="128" y="96" width="26" height="36" rx="4" fill="#F26749" stroke="#14224C" stroke-width="2.5"/></g>' + hoofd(c.naam, 232, 160, 34, k1, 'sip');
      spx = 92; spy = 120; bx = 12; bw = 190;
    } else if (c.scene === 'groot'){
      var balletjes = ''; for (i = 0; i < Math.min(8, c.score[0]); i++) balletjes += balSvg(214 + (i % 4) * 20, 146 - Math.floor(i / 4) * 16, 7);
      s = doelSvg(200, 100, 100, 62) + balletjes + hoofd(c.tegen.naam + ' keeper', 112, 160, 34, k2, 'au') + bordSvg(16, 128, c.score[0] + '-' + c.score[1]);
      spx = 112; spy = 122; bx = 14; bw = 196;
    } else {
      s = doelSvg(110, 100, 100, 70, true) + hoofd(c.club.naam + ' spits', 54, 170, 26, k1, 'denkt') + hoofd(c.tegen.naam + ' spits', 266, 170, 26, k2, 'denkt');
      spx = 160; spy = 98; bx = 52; bw = 216;
    }
    var bal2 = ballonSvg(c.ballon, bx, 10, bw, spx, spy);
    return '<figure class="kr-foto kr-cartoon"><svg viewBox="0 0 320 220" role="img" aria-label="Cartoon: ' + esc(c.ballon) + ' ' + esc(a.intro || '') + '">' + bg + s + bal + bal2 +
      '<rect x="1.5" y="1.5" width="317" height="217" rx="8" fill="none" stroke="#14224C" stroke-width="3"/></svg><figcaption><i>Tekening: Clubbaas Courant</i></figcaption></figure>';
  }
  /* ---------- de grafiek van de week ---------- */
  function grafiekBeeld(a){
    var g = a.grafiek; if (!g || !g.rijen || !g.rijen.length) return '';
    var mijn = club && club.naam, rij = 20, top = 30, H = top + g.rijen.length * rij + 10, L = 112, W = 320, kort = function(t){ t = String(t || ''); return t.length > 15 ? t.slice(0, 14) + '.' : t; };
    var max = 1, uit = '', leg = '';
    g.rijen.forEach(function(x){ max = Math.max(max, Math.abs(x.a), Math.abs(x.b || 0)); });
    if (g.type === 'schoten'){
      var B = W - L - 34;
      leg = '<rect x="' + L + '" y="8" width="10" height="10" rx="2" fill="#AFC0EA"/><text x="' + (L + 14) + '" y="17">schoten</text><rect x="' + (L + 72) + '" y="8" width="10" height="10" rx="2" fill="#204ECF"/><text x="' + (L + 86) + '" y="17">doelpunten</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn;
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + esc(kort(x.naam)) + '</text>' +
          '<rect x="' + L + '" y="' + (y + 3) + '" width="' + Math.max(2, x.a / max * B).toFixed(1) + '" height="13" rx="3" fill="#AFC0EA"/>' +
          (x.b ? '<rect x="' + L + '" y="' + (y + 3) + '" width="' + (x.b / max * B).toFixed(1) + '" height="13" rx="3" fill="#204ECF"/>' : '') +
          '<text x="' + (L + x.a / max * B + 5).toFixed(1) + '" y="' + (y + 13) + '" class="w">' + x.b + ' / ' + x.a + '</text>';
      });
    } else if (g.type === 'sterkte'){
      /* de ranglijst van de sterkste elftallen: de balk begint niet bij nul, anders lijken alle clubs even sterk */
      var lo = 1e9, hi = 0; g.rijen.forEach(function(x){ lo = Math.min(lo, x.a); hi = Math.max(hi, x.a); });
      lo = Math.max(0, Math.floor(lo) - 6);
      var B3 = W - L - 34, komma = function(n){ return String(n).replace('.', ','); };
      leg = '<text x="' + L + '" y="17">gemiddelde sterkte van de basis</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn, w = Math.max(3, (x.a - lo) / Math.max(1, hi - lo) * B3);
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + (i + 1) + '. ' + esc(kort(x.naam)) + '</text>' +
          '<rect x="' + L + '" y="' + (y + 3) + '" width="' + w.toFixed(1) + '" height="13" rx="3" fill="' + (i < 3 ? '#D4A93A' : '#204ECF') + '"/>' +
          '<text x="' + (L + w + 5).toFixed(1) + '" y="' + (y + 13) + '" class="w">' + komma(x.a) + '</text>';
      });
      if (g.gem > lo && g.gem < hi){ var gx = L + (g.gem - lo) / Math.max(1, hi - lo) * B3; uit = '<path d="M' + gx.toFixed(1) + ' ' + (top - 2) + 'V' + (H - 8) + '" stroke="#F26749" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7"/>' + uit; }
    } else if (g.type === 'stijgers'){
      var mid = L + (W - L) / 2, half = (W - L) / 2 - 22;
      leg = '<text x="' + (mid - 6) + '" y="17" text-anchor="end" fill="#F26749">gezakt</text><text x="' + (mid + 6) + '" y="17" fill="#204ECF">gestegen</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn, w = Math.abs(x.a) / max * half;
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + x.b + '. ' + esc(kort(x.naam)) + '</text>' +
          (x.a ? '<rect x="' + (x.a > 0 ? mid : mid - w).toFixed(1) + '" y="' + (y + 3) + '" width="' + w.toFixed(1) + '" height="13" rx="3" fill="' + (x.a > 0 ? '#204ECF' : '#F26749') + '"/>' +
            '<text x="' + (x.a > 0 ? mid + w + 4 : mid - w - 4).toFixed(1) + '" y="' + (y + 13) + '" class="w" text-anchor="' + (x.a > 0 ? 'start' : 'end') + '">' + (x.a > 0 ? '+' : '&minus;') + Math.abs(x.a) + '</text>' : '<text x="' + (mid + 4) + '" y="' + (y + 13) + '" class="w">0</text>');
      });
      uit += '<path d="M' + mid + ' ' + (top - 2) + 'V' + (H - 8) + '" stroke="#14224C" stroke-width="1.5"/>';
    } else {
      var m2 = L + (W - L) / 2, h2 = (W - L) / 2 - 20;
      leg = '<text x="' + (m2 - 6) + '" y="17" text-anchor="end" fill="#F26749">tegen</text><text x="' + (m2 + 6) + '" y="17" fill="#204ECF">voor</text>';
      g.rijen.forEach(function(x, i){
        var y = top + i * rij, ik = x.naam === mijn, wa = x.a / max * h2, wb = x.b / max * h2;
        uit += '<text x="' + (L - 8) + '" y="' + (y + 13) + '" text-anchor="end"' + (ik ? ' font-weight="700" fill="#14224C"' : '') + '>' + esc(kort(x.naam)) + '</text>' +
          '<rect x="' + (m2 - wb).toFixed(1) + '" y="' + (y + 3) + '" width="' + Math.max(1, wb).toFixed(1) + '" height="13" rx="3" fill="#F26749"/><rect x="' + m2 + '" y="' + (y + 3) + '" width="' + Math.max(1, wa).toFixed(1) + '" height="13" rx="3" fill="#204ECF"/>' +
          '<text x="' + (m2 - wb - 4).toFixed(1) + '" y="' + (y + 13) + '" class="w" text-anchor="end">' + x.b + '</text><text x="' + (m2 + wa + 4).toFixed(1) + '" y="' + (y + 13) + '" class="w">' + x.a + '</text>';
      });
      uit += '<path d="M' + m2 + ' ' + (top - 2) + 'V' + (H - 8) + '" stroke="#14224C" stroke-width="1.5"/>';
    }
    var band = ''; g.rijen.forEach(function(x, i){ if (x.naam === mijn) band = '<rect x="0" y="' + (top + i * rij) + '" width="' + W + '" height="' + rij + '" rx="5" fill="#F2D649" opacity=".45"/>'; });
    return '<figure class="kr-foto kr-grafiek"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(a.kop) + '">' + band + leg + uit + '</svg>' +
      '<figcaption>' + (g.type === 'sterkte' ? 'De top drie is goud. De stippellijn is het gemiddelde van de divisie. ' : '') + (band ? 'Jouw club heeft een gele achtergrond. ' : '') + '<i>Bron: Clubbaas Courant</i></figcaption></figure>';
  }
  /* ---------- moeilijke woorden: tik erop voor de uitleg ---------- */
  var WOORDEN = {
    'degradeert': 'Gaat naar een lagere divisie, omdat de club onderaan eindigde.', 'degradatie': 'Naar een lagere divisie gaan, omdat je onderaan eindigde.', 'degraderen': 'Naar een lagere divisie gaan, omdat je onderaan eindigde.',
    'promoveert': 'Gaat naar een hogere divisie, omdat de club bovenaan eindigde.', 'promotie': 'Naar een hogere divisie gaan, omdat je bovenaan eindigde.', 'promoveren': 'Naar een hogere divisie gaan.',
    'doelsaldo': 'Je doelpunten voor min je doelpunten tegen. 20 voor en 15 tegen geeft doelsaldo +5.', 'strafschop': 'Een vrije schop vanaf elf meter, alleen tegen de keeper. Ook wel penalty.', 'strafschoppen': 'Om de beurt vanaf elf meter op doel schieten, om een winnaar te kiezen.',
    'hattrick': 'Drie doelpunten van dezelfde speler in één wedstrijd.', 'balbezit': 'Hoe lang een ploeg de bal had, in procenten van de wedstrijd.', 'koploper': 'De club die bovenaan de stand staat.',
    'ongepasseerd': 'De keeper kreeg geen enkel doelpunt tegen.', 'achterstand': 'Je staat achter: de andere ploeg heeft meer doelpunten.', 'voorsprong': 'Je staat voor: je hebt meer doelpunten dan de andere ploeg.',
    'toeschouwers': 'Mensen die naar de wedstrijd komen kijken.', 'tribune': 'De rijen met stoelen rond het veld, waar het publiek zit.', 'competitie': 'Alle wedstrijden van een seizoen, met een stand.',
    'divisie': 'Een groep clubs die tegen elkaar speelt. Er zijn hogere en lagere divisies.', 'geschorst': 'Mag een of meer wedstrijden niet meedoen, als straf na kaarten.', 'blessure': 'Een lichamelijk letsel, waardoor een speler even niet kan spelen.',
    'geblesseerd': 'Heeft een letsel en kan even niet spelen.', 'scheidsrechter': 'De leider van de wedstrijd, die fluit en kaarten geeft.', 'transfermarkt': 'De plek waar clubs spelers kopen en verkopen.',
    'veiling': 'Verkoop waarbij wie het meeste biedt de speler krijgt.', 'topscorer': 'De speler met de meeste doelpunten.', 'topper': 'Een belangrijke wedstrijd tussen twee clubs uit de top van de stand.',
    'vooruitblik': 'Een artikel over een wedstrijd die nog moet komen.', 'stunt': 'Een verrassende uitslag: een zwakke club wint van een sterke.', 'derby': 'Een wedstrijd tegen je aartsrivaal.',
    'aartsrivaal': 'De club waar je het allerliefst van wint.', 'ongeslagen': 'Al een paar wedstrijden niet verloren.', 'gelijkspel': 'Een wedstrijd waarin beide ploegen evenveel doelpunten maken.',
    'zege': 'Een overwinning.', 'nederlaag': 'Een verloren wedstrijd.', 'invaller': 'Een speler die tijdens de wedstrijd in het veld komt.', 'verdediger': 'Een speler die vooral doelpunten moet voorkomen.',
    'middenvelder': 'Een speler tussen de verdediging en de aanval in.', 'aanvaller': 'Een speler die vooral doelpunten moet maken.', 'counter': 'Een snelle aanval meteen nadat je de bal hebt veroverd.',
    'thuiswedstrijd': 'Een wedstrijd in je eigen stadion.', 'uitwedstrijd': 'Een wedstrijd in het stadion van de andere club.', 'seizoen': 'Een jaar competitie, van de eerste tot de laatste speelronde.',
    'speelronde': 'Een ronde waarin elke club een wedstrijd speelt.', 'play-offs': 'Extra wedstrijden na het seizoen om promotie of degradatie.', 'column': 'Een vast stukje in de krant waarin iemand zijn mening geeft.',
    'assist': 'De laatste pass voor een doelpunt.', 'favoriet': 'De club waarvan de meesten denken dat hij wint.', 'beslissende': 'Zorgt ervoor hoe het afloopt.'
  };
  var WOORDLIJST = Object.keys(WOORDEN).sort(function(a, b){ return b.length - a.length; });
  var WOORDRE = new RegExp('(^|[^A-Za-z\u00C0-\u017F-])(' + WOORDLIJST.map(function(w){ return w.replace(/[-]/g, '\\-'); }).join('|') + ')(?![A-Za-z\u00C0-\u017F])', 'gi');
  /* in al ontsnapte tekst: hoogstens vier moeilijke woorden per artikel, elk de eerste keer */
  function metWoorden(html, gebruikt){
    return html.replace(WOORDRE, function(heel, voor, w){
      var k = w.toLowerCase();
      if (gebruikt[k] || gebruikt._n >= 4) return heel;
      gebruikt[k] = 1; gebruikt._n = (gebruikt._n || 0) + 1;
      return voor + '<button type="button" class="kr-woord" data-woord="' + k + '" aria-expanded="false">' + w + '</button>';
    });
  }
  function woordDicht(){ var u = $('krWoordUitleg'); if (u){ u.remove(); document.querySelectorAll('.kr-woord[aria-expanded="true"]').forEach(function(b){ b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-describedby'); }); } }
  document.addEventListener('click', function(e){
    var b = e.target.closest('.kr-woord');
    if (!b){ if (!e.target.closest('#krWoordUitleg')) woordDicht(); return; }
    var al = b.getAttribute('aria-expanded') === 'true'; woordDicht(); if (al) return;
    var u = document.createElement('div'); u.id = 'krWoordUitleg'; u.setAttribute('role', 'tooltip');
    u.innerHTML = '<b>' + esc(b.textContent) + '</b>' + esc(WOORDEN[b.getAttribute('data-woord')] || '');
    document.body.appendChild(u);
    var r = b.getBoundingClientRect(), w = u.offsetWidth, x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    u.style.left = (x + window.scrollX) + 'px'; u.style.top = (r.bottom + window.scrollY + 8) + 'px';
    b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-describedby', 'krWoordUitleg');
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') woordDicht(); });
  /* ---------- voorlezen ---------- */
  var voorleesSleutel = null, KAN_VOORLEZEN = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
  if (KAN_VOORLEZEN){ try { speechSynthesis.getVoices(); } catch (e){} }
  function stopVoorlezen(){ if (KAN_VOORLEZEN && voorleesSleutel){ voorleesSleutel = null; try { speechSynthesis.cancel(); } catch (e){} document.querySelectorAll('.kr-voorlees[aria-pressed="true"]').forEach(function(b){ b.setAttribute('aria-pressed', 'false'); b.lastChild.textContent = 'Lees voor'; }); } }
  function voorleesKnop(a){ if (!KAN_VOORLEZEN) return ''; var aan = voorleesSleutel === artSleutel(a); return '<button type="button" class="kr-voorlees" data-voorlees="' + esc(artSleutel(a)) + '" aria-pressed="' + aan + '"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + (aan ? 'Stop met voorlezen' : 'Lees voor') + '</span></button>'; }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-voorlees]'); if (!b || !KAN_VOORLEZEN) return;
    var k = b.getAttribute('data-voorlees');
    if (voorleesSleutel === k){ stopVoorlezen(); return; }
    stopVoorlezen();
    var a = (krantLijst || []).filter(function(x){ return artSleutel(x) === k; })[0]; if (!a) return;
    var tekst = [a.kop, a.intro].concat(a.tekst || []).concat(a.cartoon ? [a.cartoon.ballon] : []).filter(Boolean).join('. ').replace(/\.\./g, '.');
    var u = new SpeechSynthesisUtterance(tekst), stemmen = speechSynthesis.getVoices().filter(function(v){ return /^nl/i.test(v.lang); });
    if (!stemmen.length){ melding('Op deze computer staat geen Nederlandse voorleesstem. Probeer het in een andere browser, zoals Edge of Chrome.'); return; }
    u.lang = 'nl-NL'; u.rate = 0.95; if (stemmen.length) u.voice = stemmen.filter(function(v){ return /nl-NL/i.test(v.lang); })[0] || stemmen[0];
    u.onend = u.onerror = function(){ if (voorleesSleutel === k) stopVoorlezen(); };
    voorleesSleutel = k; b.setAttribute('aria-pressed', 'true'); b.lastChild.textContent = 'Stop met voorlezen';
    speechSynthesis.speak(u);
  });
  /* ---------- het archief: eerdere kranten per speelronde ---------- */
  var krantArchief = {}, krantEditie = null, krantLijst = [];
  /* artikelen (nieuwste eerst) in edities: een nieuwe editie begint bij een artikel van een andere speelronde */
  function edities(lijst){
    var oud = lijst.slice().sort(function(a, b){ return (a.t || 0) - (b.t || 0); }), uit = [], cur = null;
    oud.forEach(function(a){
      if (!cur || (a.ronde && a.ronde !== cur.ronde && a.soort !== 'column')) { cur = { ronde: a.ronde || (cur ? cur.ronde : 0), t: a.t || 0, art: [] }; uit.push(cur); }
      cur.art.unshift(a);
    });
    uit.forEach(function(e, i){ e.nr = i; });
    return uit.reverse();
  }
  function archiefBalk(l){
    var d = l.div || 1, ar = krantArchief[d];
    if (!ar) return '<button type="button" class="kr-archiefknop" data-archief="laad">Eerdere kranten</button>';
    var ed = edities(ar);
    return '<nav class="kr-archief" aria-label="Eerdere kranten"><span>Krant van</span>' + ed.map(function(e, i){
      var aan = krantEditie == null ? i === 0 : krantEditie === e.nr;
      return '<button type="button" data-editie="' + (i === 0 ? 'nu' : e.nr) + '" aria-pressed="' + aan + '">' + (i === 0 ? 'nieuwste' : 'ronde ' + e.ronde) + '<small>' + dagKort(e.t) + '</small></button>';
    }).join('') + '</nav>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-archief]');
    if (b){
      var d = ligaNu().div || 1; b.disabled = true;
      api('/krantarchief?div=' + d).then(function(j){ if (j.krant){ krantArchief[d] = j.krant; tekenKrant(); var n = document.querySelector('.kr-archief'); if (n) n.querySelector('button').focus(); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
      return;
    }
    var ed = e.target.closest('[data-editie]');
    if (ed){ stopVoorlezen(); var v = ed.getAttribute('data-editie'); krantEditie = v === 'nu' ? null : +v; krantOpen = {}; tekenKrant(); var k = document.querySelector('.kr-krant'); if (k) k.scrollIntoView({ block: 'start', behavior: rustig() ? 'auto' : 'smooth' }); var f = document.querySelector('[data-editie][aria-pressed="true"]'); if (f) f.focus({ preventScroll: true }); }
  });
  /* deze week in 30 seconden: de eerste zin van de drie belangrijkste stukken */
  function kortWeek(art, oud){
    var volg = ['verslag', 'overzicht', 'voorbeschouwing', 'transfer', 'beker', 'cartoon'], uit = [];
    volg.forEach(function(s){ if (uit.length >= 3) return; var a = art.filter(function(x){ return x.soort === s && x.intro; })[0]; if (!a) return; var mz = String(a.intro).match(/^.*?[.!?](?=\s|$)/), z = mz ? mz[0] : String(a.intro); if (z && uit.indexOf(z) < 0) uit.push(z); });
    if (uit.length < 2) return '';
    return '<section class="kr-30" aria-label="' + (oud ? 'Die week' : 'Deze week') + ' in 30 seconden"><h3>' + (oud ? 'Die week' : 'Deze week') + ' in 30 seconden</h3><ol>' + uit.map(function(z){ return '<li>' + esc(z) + '</li>'; }).join('') + '</ol></section>';
  }
  /* (v604) rubrieken: elk soort artikel heeft een vaste plek, zodat je het elftal, de speler en de grafiek van de week meteen vindt */
  var krantRub = 'voor';
  var RUBRIEKEN = [['voor', 'Voorpagina'], ['wed', 'Wedstrijden'], ['elftal', 'Elftal van de week'], ['svw', 'Speler van de week'], ['grafiek', 'Grafiek van de week'], ['transfer', 'Transfers'], ['beker', 'Beker'], ['meer', 'Meedoen en column']];
  function rubVan(a){
    var x = a.soort;
    if (x === 'elftal' || x === 'svw' || x === 'grafiek' || x === 'transfer') return x;
    if (x === 'beker' || (x === 'verslag' && a.beker)) return 'beker';
    if (x === 'verslag' || x === 'overzicht' || x === 'voorbeschouwing' || x === 'fotoweek' || x === 'cartoon') return 'wed';
    return 'meer';
  }
  function rubBalk(lijst){
    var n = {}; lijst.forEach(function(a){ var r = rubVan(a); n[r] = (n[r] || 0) + 1; });
    return '<nav class="kr-rub" aria-label="Rubrieken">' + RUBRIEKEN.filter(function(r){ return r[0] === 'voor' || n[r[0]]; }).map(function(r){
      return '<button type="button" data-rub="' + r[0] + '" aria-pressed="' + (krantRub === r[0]) + '">' + r[1] + '</button>';
    }).join('') + '</nav>';
  }
  function alleenSvg(h){ return String(h || '').replace(/^<figure[^>]*>/, '').replace(/<figcaption>[\s\S]*$/, '').replace(/<\/figure>\s*$/, ''); }
  function eersteZin(t){ var m = String(t || '').match(/^.*?[.!?](?=\s|$)/); return m ? m[0] : String(t || ''); }
  /* de drie vaste rubrieken op de voorpagina: de nieuwste speler, het nieuwste elftal en de nieuwste grafiek */
  function vasteRubrieken(lijst){
    var eerste = function(x){ return lijst.filter(function(a){ return a.soort === x; })[0]; }, sv = eerste('svw'), el = eerste('elftal'), gr = eerste('grafiek'), uit = '';
    var tegel = function(rub, label, a, beeld, kop, onder){ return '<button type="button" class="kr-vast-tegel kr-vast-' + rub + '" data-rub="' + rub + '"><span class="kr-vast-label">' + label + '</span><span class="kr-vast-beeld">' + beeld + '</span><b>' + esc(kop) + '</b><span class="kr-vast-onder">' + esc(onder) + '</span><i>Bekijk <small>' + dagKort(a.t) + '</small></i></button>'; };
    if (sv){ var nm = String(sv.kop || '').replace(/ is de speler van de week$/, ''); uit += tegel('svw', 'Speler van de week', sv, gezichtMini(nm, '#D4A93A'), nm, eersteZin(sv.intro)); }
    if (el && el.elf && el.elf.length === 11) uit += tegel('elftal', 'Elftal van de week', el, alleenSvg(elftalBeeld(el)), el.kop, el.elf.filter(function(x){ return x.club === (club && club.naam); }).length ? 'Met een speler van jouw club.' : eersteZin(el.intro));
    if (gr && gr.grafiek) uit += tegel('grafiek', 'Grafiek van de week', gr, alleenSvg(grafiekBeeld(gr)), gr.kop, gr.lv && gr.id && !((club && club.gelezen) || []).some(function(x){ return x.id === gr.id; }) ? 'Met een grafiekvraag: +' + R.leesGoed + ' munten.' : eersteZin(gr.intro));
    return uit ? '<section class="kr-vast" aria-label="Vaste rubrieken">' + uit + '</section>' : '';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-rub]'); if (!b) return;
    stopVoorlezen(); krantRub = b.getAttribute('data-rub'); tekenKrant();
    var k = document.querySelector('.kr-rub'); if (k && b.classList.contains('kr-vast-tegel')) k.scrollIntoView({ block: 'start', behavior: rustig() ? 'auto' : 'smooth' });
    var f = document.querySelector('.kr-rub [aria-pressed="true"]'); if (f) f.focus({ preventScroll: true });
  });
  function artSleutel(a){ return String(a.id || (a.live ? 'live|' + a.kop : (a.t || 0) + '|' + a.kop)); }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-krantopen]');
    if (b){ var k = b.getAttribute('data-krantopen'); krantOpen[k] = !krantOpen[k]; tekenKrant(); var n = document.querySelector('[data-krantopen="' + CSS.escape(k) + '"]'); if (n) n.focus({ preventScroll: !krantOpen[k] }); return; }
    if (e.target.closest('#cbKrantAlles')){ krantAlles = !krantAlles; tekenKrant(); }
  });
  function artikelHtml(a, groot){
    var dicht = !groot && !krantOpen[artSleutel(a)] && (a.tekst || []).length;
    var beeld = '';
    if (a.clubs && a.score) beeld = '<div class="kr-uitslag">' + C.logoSvg(a.clubs[0].logo, a.clubs[0].k1, a.clubs[0].k2, groot ? 44 : 30, '', a.clubs[0].vorm, a.clubs[0].letters) + '<b>' + a.score[0] + ' - ' + a.score[1] + '</b>' + (a.pens ? '<small class="kr-ns">' + a.pens[0] + '-' + a.pens[1] + ' ns</small>' : '') + C.logoSvg(a.clubs[1].logo, a.clubs[1].k1, a.clubs[1].k2, groot ? 44 : 30, '', a.clubs[1].vorm, a.clubs[1].letters) + '</div>';
    var soort = a.soort === 'voorbeschouwing' ? (a.derby ? 'Vooruitblik op de derby' : 'Vooruitblik') : a.soort === 'verslag' && a.beker ? a.beker + (a.rondeNaam ? ', ' + a.rondeNaam : '') : a.derby ? 'Derby' : a.stunt ? 'Stunt van de ronde' : a.soort === 'verslag' ? 'Wedstrijdverslag' : a.soort === 'overzicht' ? 'Speelronde ' + a.ronde : a.soort === 'beker' ? (a.beker === 'Play-offs' ? 'Play-offs' : 'Beker') : a.soort === 'svw' ? 'Speler van de week' : a.soort === 'elftal' ? 'Elftal van de week' : a.soort === 'transfer' ? 'Transfermarkt' : a.soort === 'voorspel' ? 'Voorspelspel' : a.soort === 'column' ? 'Column' : a.soort === 'fotoweek' ? 'Foto van de week' : a.soort === 'poll' || a.soort === 'pollLive' ? 'Lezersvraag' : a.soort === 'cartoon' ? 'Cartoon' : a.soort === 'grafiek' ? 'Grafiek van de week' : a.soort === 'ziekenboeg' ? 'Ziekenboeg en schorsingen' : a.soort === 'talent' ? 'Talent van de week' : a.soort === 'vorm' ? 'In vorm, uit vorm' : a.soort === 'titel' ? 'Titelstrijd' : a.soort === 'record' ? 'Record' : 'Nieuws';
    var foto = a.soort === 'cartoon' ? cartoonBeeld(a) : a.soort === 'grafiek' ? grafiekBeeld(a) : a.soort === 'column' ? columnBeeld(a) : a.soort === 'fotoweek' ? doelFilm(a, true) : a.soort === 'poll' || a.soort === 'pollLive' ? pollBeeld(a) : a.soort === 'overzicht' ? scoreBord(a) : a.soort === 'voorspel' ? voorspelBeeld(a) : a.soort === 'beker' ? (a.komt ? indelingBeeld(a) : a.poules ? pouleBeeld(a) : bekerBeeld(a)) : a.soort === 'elftal' ? elftalBeeld(a) : a.soort === 'voorbeschouwing' ? vooruitBeeld(a) : persFoto(a), film = groot ? doelFilm(a) : '';
    /* in het hoofdartikel het filmpje en de foto naast elkaar; in een kolom alleen de foto (of het filmpje als er geen foto is) */
    if (a.soort === 'fotoweek') film = '';
    if (!groot && !foto && a.film) foto = doelFilm(a);
    var media = film && foto ? '<div class="kr-media">' + film + foto + '</div>' : film || foto;
    var openKnop = !groot && (a.tekst || []).length ? '<button type="button" class="kr-verder" data-krantopen="' + esc(artSleutel(a)) + '" aria-expanded="' + !dicht + '">' + (dicht ? 'Lees verder' + (a.lv && a.id && !(club.gelezen || []).some(function(x){ return x.id === a.id; }) ? ' <i>' + (a.soort === 'grafiek' ? 'grafiekvraag' : 'leesvraag') + ' +' + R.leesGoed + '</i>' : '') : 'Inklappen') + '</button>' : '';
    if (dicht) return '<article class="kr-art kr-dicht' + (a.soort === 'grafiek' ? ' kr-breed' : '') + '"><span class="kr-soort">' + soort + '</span><h3>' + esc(a.kop) + '</h3>' + beeld + (a.soort === 'grafiek' ? foto : '') + '<p class="kr-intro">' + esc(a.intro) + '</p>' + openKnop + '<small class="kr-tijd">' + dagKort(a.t) + '</small></article>';
    return '<article class="kr-art' + (groot ? ' kr-hoofd' : '') + (!groot && a.soort === 'grafiek' ? ' kr-breed' : '') + '"><span class="kr-soort">' + soort + '</span><h3>' + esc(a.kop) + '</h3>' + beeld + media +
      ((a.intro || (a.tekst || []).length) && !/^(poll|pollLive|voorspel|voorspelLive)$/.test(a.soort) ? voorleesKnop(a) : '') + (function(){ var gb = {}; return '<p class="kr-intro">' + metWoorden(esc(a.intro), gb) + '</p>' + (a.tekst || []).map(function(p){ return '<p>' + metWoorden(esc(p), gb) + '</p>'; }).join(''); })() + citatenHtml(a) + mvdwHtml(a) + leesHtml(a) +
      (a.naarStand ? '<button type="button" class="kr-kijk" data-naar="stand">Zelf voorspellen</button>' : '') +
      (a.wed && a.film && a.film.m ? '<button type="button" class="kr-kijk" data-kijk="' + esc(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '|' + (+a.film.m) + '">' + (a.film.s === 'goal' ? 'Bekijk deze goal' : 'Bekijk dit moment') + '</button>' : '') +
      (a.wed ? '<button type="button" class="kr-kijk" data-kijk="' + esc(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '">Kijk de wedstrijd terug</button>' : '') +
      openKnop + '<small class="kr-tijd">' + dagKort(a.t) + '</small></article>';
  }
  function tekenKrant(){
    var l = ligaNu(), kijk = !!l.kijk, sp = spoiler('competitie') || spoiler('beker');
    if (sp){ $('cb-krant').innerHTML = '<div style="max-width:640px">' + muur(sp, 'De krant') + '</div>'; return; }
    var ar = krantArchief[l.div || 1], ed = ar && krantEditie != null ? edities(ar).filter(function(x){ return x.nr === krantEditie; })[0] : null;
    if (!ed) krantEditie = null;
    var oud = !!ed, alle = ed ? ed.art : l.krant || [], kort = l.nieuws || [], top = (l.topscorers || []).slice(0, 5);
    var cijfers = alle.filter(function(a){ return a.soort === 'cijfers'; })[0], art = alle.filter(function(a){ return a.soort !== 'cijfers'; });
    var lv = kijk || oud ? null : liveVoorspel(l), lp = kijk || oud ? null : livePoll(l);
    krantLijst = art.concat(lp ? [lp] : [], lv ? [lv] : []);
    var balkLijst = krantLijst;
    if (krantRub !== 'voor' && !balkLijst.some(function(a){ return rubVan(a) === krantRub; })) krantRub = 'voor';
    var voor = krantRub === 'voor', vast = voor ? vasteRubrieken(art) : '', hoofd, rest;
    if (voor){
      hoofd = art.filter(function(a){ return a.soort === 'verslag'; })[0] || art[0];
      /* wat een vaste rubriek heeft, staat niet nog eens tussen het nieuws */
      rest = art.filter(function(a){ return a !== hoofd && !(vast && /^(svw|elftal|grafiek)$/.test(a.soort)); });
      if (lp) rest.unshift(lp);
      if (lv) rest.unshift(lv);
    } else {
      var inRub = balkLijst.filter(function(a){ return rubVan(a) === krantRub; });
      hoofd = inRub.filter(function(a){ return !a.live; })[0] || inRub[0]; rest = inRub.filter(function(a){ return a !== hoofd; });
    }
    var alles = krantAlles || oud || !voor;
    var editie = oud ? ed.ronde : (l.ronde || 0);
    $('cb-krant').innerHTML = '<div class="kr-krant"><header class="kr-kop"><p class="kr-boven"><span>' + divKeuze('krant') + '</span><span>' + krantDatum(nu()) + '</span><span>editie ' + editie + (oud ? '' : ' · seizoen ' + (l.seizoen || 1)) + '</span></p>' +
      '<h2>De Clubbaas Courant</h2><p class="kr-motto">' + (oud ? 'uit het archief: de krant na speelronde ' + ed.ronde : 'het laatste nieuws uit ' + 'de ' + C.divNaam(l.div || 1)) + '</p>' + toeschouwer(l) + archiefBalk(l) + '</header>' + (art.length ? rubBalk(balkLijst) : '') +
      (voor ? (kijk || oud ? '' : jouwKrant(l)) + kortWeek(art, oud) + vast : '') + (hoofd ? '<div class="kr-blad"><div class="kr-links">' + artikelHtml(hoofd, true) + (rest.length ? '<div class="kr-kolommen">' + (alles ? rest : rest.slice(0, 6)).map(function(a){ return artikelHtml(a, false); }).join('') + '</div>' +
        (rest.length > 6 && !oud && voor ? '<button type="button" class="kr-kijk kr-alles" id="cbKrantAlles">' + (krantAlles ? 'Alleen het nieuwste' : 'Eerder in de krant: nog ' + (rest.length - 6) + ' artikelen') + '</button>' : '') : '') + '</div>' +
        '<aside class="kr-zij">' + (oud ? '' : '<section><h3>Kort nieuws</h3><ul class="kr-kort">' + kort.slice(0, 10).map(function(n){ return '<li><b>' + (NIEUWSSOORT[n.s] || 'Nieuws') + '</b> ' + esc(n.tekst) + '</li>'; }).join('') + '</ul></section>') +
        (cijfers && cijfers.rijen && cijfers.rijen.length ? '<section><h3>' + esc(cijfers.kop) + '</h3><dl class="kr-cijfers">' + cijfers.rijen.map(function(c){ return '<div><dt>' + esc(c.l) + '</dt><dd><b>' + esc(c.w) + '</b>' + esc(c.c) + '</dd></div>'; }).join('') + '</dl></section>' : '') +
        (oud ? '' : persRuimte(l, kijk)) +
        (top.length && !oud ? '<section><h3>Topscorers</h3><ol class="kr-top">' + top.map(function(x){ return '<li><span>' + esc(x.naam) + ' <small>' + esc(x.club) + '</small></span><b>' + x.g + '</b></li>'; }).join('') + '</ol></section>' : '') + '</aside></div>' :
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
      t.map(function(x, i){ var mijn = x.club === club.naam; return '<tr' + (mijn ? ' class="mijn"' : '') + '><td>' + (i + 1) + '</td><td><b>' + esc(x.naam) + '</b><small class="cb-klein" style="display:block">' + esc(x.club) + (x.huur ? ' &middot; verhuurd aan ' + esc(x.huur) : '') + '</small></td><td class="r"><b>' + x.g + '</b></td><td class="r">' + x.a + '</td></tr>'; }).join('') + '</tbody></table></div>';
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
        rij({ soort: 'Kerstbeker', kleur: '#F26749', ronde: i < 3 ? 'poule, ronde ' + (i + 1) : ko <= 4 ? ['finale', 'halve finale', 'kwartfinale', 'achtste finale'][ko - 1] : 'rustdag', t: t, open: i < 3 ? 'loting ' + lotTekst(ks.loting) : 'als je doorgaat', rust: i >= 3 && ko > 4 });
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
    var d = ks.dagen, ko = d.slice(3), koNaam = ['finale', 'halve finale', 'kwartfinale', 'achtste finale'];
    return '<div class="cb-kaart cb-kerst"><div class="cb-rij"><h2>' + bekerIcoon(22, '#F26749') + ' Kerstbeker</h2><span class="cb-klein">loting ' + lotTekst(ks.loting) + '</span></div>' +
      '<p class="cb-bk-status">In de kerstvakantie (' + dagKort(Date.parse(ks.v[0] + 'T12:00:00Z')) + ' tot en met ' + dagKort(ks.eind) + ') ligt de competitie stil. Dan speelt iedereen de Kerstbeker.</p>' + lotKlok(ks) +
      '<ul class="cb-kp-plan"><li><b>Loting</b><span>' + lotTekst(ks.loting) + ': alle clubs naar sterkte verdeeld over poules van vier</span></li>' +
      '<li><b>Poules</b><span>' + d.slice(0, 3).map(dagKort).join(', ') + ', om 12.00</span></li>' +
      '<li><b>Knock-out</b><span>' + ko.map(function(t, i){ return (koNaam[ko.length - 1 - i] || 'ronde ' + (i + 1)) + ' ' + dagKort(t); }).join(', ') + '</span></li></ul>' +
      '<p class="cb-klein">Elke club speelt drie poulewedstrijden; uit elke poule gaan de nummers 1 en 2 door naar de knock-out. De winnaar krijgt ' + R.kerstWinst + ' munten en de Kerstbeker in de prijzenkast.</p></div>';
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
  document.addEventListener('click', function(e){ if (e.target.closest('#cbProgAlles, #cbProgLater')){ programmaAlles = !programmaAlles; tekenStand(); } });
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
    var later = 0;
    if (!programmaAlles && komt.length > 6){ later = komt.length - 6; komt = komt.slice(0, 6); }
    var regel = function(x, eerst){ return x.comp ? compLi(x.r, eerst) : bekerLi(x.r, eerst); };
    var li = (niet.length ? '<li class="gespeeld niet"><span class="ronde">' + niet[0].ronde + '</span><span class="tegen"><b>' + (niet.length > 1 ? 'Ronde ' + niet[0].ronde + ' tot en met ' + niet[niet.length - 1].ronde : 'Ronde ' + niet[0].ronde) + ': je club deed nog niet mee</b></span></li>' : '') +
      gesp.map(function(x){ return regel(x, false); }).join('') + komt.map(function(x, i){ return regel(x, i === 0); }).join('');
    var gespeeld = l.ronde || 0;
    return '<div class="cb-kaart cb-prog"><div class="cb-rij"><h2>Mijn programma</h2><button type="button" class="cb-link" data-naar="beker">bekerschema</button></div>' +
      '<p class="cb-klein" style="margin:0 0 8px">Competitie en bekers samen, op datum. De competitie speelt di, do en za om 12.00, en op drie woensdagen (13 en 27 januari, 10 februari). Zo is het seizoen op 20 februari klaar.</p>' +
      (comp.length ? '<div class="cb-prog-voortgang"><div class="cb-meter"><i style="width:' + (gespeeld / rondes() * 100).toFixed(1) + '%;background:#F26749"></i></div><span class="cb-klein">competitie: ' + gespeeld + ' van ' + rondes() + ' gespeeld</span></div>' : '') +
      (verborgen ? '<button type="button" class="cb-link" id="cbProgAlles">Toon ook de ' + verborgen + ' eerdere wedstrijden</button>' : programmaAlles ? '<button type="button" class="cb-link" id="cbProgAlles">Alleen de laatste wedstrijden</button>' : '') +
      '<ol class="cb-programma cb-bekerprog">' + li + '</ol>' + (later ? '<button type="button" class="cb-link" id="cbProgLater">Toon ook de ' + later + ' wedstrijden daarna</button>' : '') + '<p class="cb-klein">Klik een uitslag om de wedstrijd terug te kijken.</p></div>';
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
  /* de veiling: per speler een kavel met de stand, wat hij voor jouw elftal betekent, de laatste biedingen en snel bieden */
  function veilStatus(v){
    if (v.klaar) return v.jij ? 'gewonnen' : 'klaar';
    if (v.jij) return 'hoogst';
    if (v.jijBood) return 'overboden';
    return v.bod ? 'open' : 'leeg';
  }
  var kavelToch = {};
  function kavel(v, per){
    var st = veilStatus(v), rest = v.eind - nu(), slot = rest < R.veilVerleng * 60000 * 2;
    var w = v.waarde || C.waarde(v.kw), pct = v.bod ? Math.round(100 * v.bod / w) : 0;
    var band = {
      hoogst: '<b>Jij biedt het hoogst</b><span>' + munt(v.bod) + ' munten</span>',
      overboden: '<b>Je bent overboden</b><span>' + esc(v.doorNaam) + ' biedt ' + munt(v.bod) + '. Je munten zijn terug.</span>',
      open: '<b>Hoogste bod ' + munt(v.bod) + '</b><span>van ' + esc(v.doorNaam) + '</span>',
      leeg: '<b>Nog geen bod</b><span>startbod ' + munt(v.start) + ' munten</span>'
    }[st];
    var hist = (v.biedingen || []).length ? '<ol class="cb-kv-hist" aria-label="Laatste biedingen">' + v.biedingen.map(function(b, k){ var d = new Date(b.t); return '<li' + (k ? '' : ' class="top"') + '><span>' + esc(b.n) + '</span><b>' + munt(b.b) + '</b><time>' + d.getHours() + '.' + String(d.getMinutes()).padStart(2, '0') + '</time></li>'; }).join('') + '</ol>' : '';
    var min = v.minimum, stappen = [min, min + 50, min + 100, min + 250].filter(function(x, k){ return k === 0 || x <= club.munten; });
    var kv = C.koopVanaf(nu()), vol = plaatsenNu() >= R.selectieMax(club.complex);
    var bied = kv ? '<p class="cb-kv-rust">Bieden kan vandaag vanaf ' + kv.uur + ' uur. Kijk alvast wie je wilt hebben.</p>' : v.jij ? '<p class="cb-kv-rust">Wacht rustig af. Biedt iemand meer, dan krijg je je ' + munt(v.bod) + ' munten terug en kun je opnieuw bieden.</p>' :
      vol && !kavelToch[v.id] ? '<div class="cb-kv-vol"><p>Je selectie is vol. Win je nu, dan krijg je je munten terug en komt hij niet bij je club.' + (liga && liga.open ? '' : ' Verkopen kan pas als de transfermarkt weer open is.') + '</p>' + (liga && liga.open ? '<button type="button" class="cb-knop cb-oker" data-naarverkoop="1">Eerst een speler verkopen</button>' : '') + '<button type="button" class="cb-link" data-kaveltoch="' + v.id + '">Toch bieden</button></div>' :
      club.munten < min ? '<p class="cb-kv-rust">Je hebt ' + munt(club.munten) + ' munten. Je hebt er minstens ' + munt(min) + ' nodig om te bieden.</p>' :
      '<div class="cb-kv-bied"><div class="cb-kv-snel" role="group" aria-label="Snel een bedrag kiezen">' + stappen.map(function(x, k){ return '<button type="button" data-veilzet="' + v.id + '|' + x + '"' + (k ? '' : ' aria-pressed="true"') + '>' + (k ? '+' + munt(x - min) : munt(x)) + '</button>'; }).join('') + '</div>' +
      '<div class="cb-kv-invoer"><label for="cbBod_' + v.id + '">Jouw bod</label><input type="number" inputmode="numeric" id="cbBod_' + v.id + '" data-veil="' + v.id + '" min="' + min + '" max="' + club.munten + '" step="10" value="' + min + '"><button type="button" class="cb-knop cb-oker" data-bied="' + v.id + '">Bied ' + munt(min) + '</button></div>' +
      '<p class="cb-kv-over" id="cbOver_' + v.id + '">Daarna heb je nog ' + munt(club.munten - min) + ' munten.</p></div>';
    return '<article class="cb-kavel kv-' + st + (slot ? ' kv-slot' : '') + '" aria-label="' + esc(v.naam) + '">' +
      '<div class="cb-kv-kop">' + gezicht(v.naam, 52, v.pos) + '<div><b>' + esc(v.naam) + docentTag(v.naam) + '</b><small>' + (v.inhaal ? '<i class="cb-verlengd" title="Alleen clubs met de inhaalregeling kunnen bieden">inhaalveiling</i> ' : '') + rolTag(v) + ' · waard ' + munt(w) + ' munten</small>' + vergelijk(v, per) + '</div><span class="cb-kv-kw" title="kwaliteit">' + v.kw + '</span></div>' +
      '<div class="cb-kv-band">' + band + '</div>' +
      '<div class="cb-kv-tijd"><span>' + (v.verlengd ? '<i class="cb-verlengd" title="Er kwam een bod in de laatste minuten">verlengd</i> ' : '') + 'sluit over <b data-eind="' + v.eind + '">' + duur(rest) + '</b></span><span>' + (v.bieders ? v.bieders + (v.bieders === 1 ? ' club biedt' : ' clubs bieden') : 'nog geen bieders') + (pct ? ' · ' + pct + '% van zijn waarde' : '') + '</span></div>' +
      hist + bied + '</article>';
  }
  /* geen veiling bezig: wat er komt, zodat je weet waarvoor je spaart */
  function veilVooruit(vn){
    if (!vn || !vn.opent || vn.opent <= nu()) return '';
    var dag = C.dagVan(vn.opent), ex = (R.veilExtra || {})[dag], n = ex ? ex.n : R.veilPerDag;
    var lo = ex ? ex.min : null, hi = ex ? ex.max : null;
    var start = function(kw){ return Math.max(50, Math.round(C.waarde(kw) * R.veilStart / 10) * 10); };
    return '<section class="cb-kaart cb-veilingen cb-veilvooruit"><div class="cb-rij"><div><span class="cb-hand">straks onder de hamer</span><h2>Veiling ' + esc(tijdTekst(vn.opent).replace(/ om .*/, '')) + '</h2></div><div class="cb-kv-klok"><span>begint over</span><b data-eind="' + vn.opent + '">' + duur(vn.opent - nu()) + '</b></div></div>' +
      '<div class="cb-kv-vooruit"><div><b>' + n + '</b><span>spelers' + (ex ? ' in plaats van ' + R.veilPerDag : '') + '</span></div>' + (ex ? '<div><b>' + lo + ' tot ' + hi + '</b><span>kwaliteit</span></div><div><b>' + munt(start(lo)) + ' tot ' + munt(start(hi)) + '</b><span>startbod in munten</span></div>' : '') + '<div><b>' + munt(club.munten) + '</b><span>munten heb jij nu</span></div></div>' +
      '<p class="cb-klein" style="margin:0">De veiling loopt tot ' + R.veilEindUur + '.00 uur. Het hoogste bod wint. Je bod gaat meteen van je munten af; word je overboden, dan krijg je ze terug.' + (plaatsenNu() >= R.selectieMax(club.complex) ? ' <b>Je selectie is vol: verkoop maandag eerst een speler, anders kun je niemand winnen.</b>' : '') + '</p></section>';
  }
  function docentTag(naam){ return C.isDocent(naam) ? ' <span class="cb-docent">docent</span>' : ''; }
  function veilKaart(vn){
    var loopt = veilLijst.filter(function(v){ return !v.klaar; }), klaar = veilLijst.filter(function(v){ return v.klaar; });
    if (!loopt.length) return veilVooruit(vn) + (klaar.length ? '<section class="cb-kaart cb-veilklaar"><h3>Afgelopen veilingen</h3>' + klaarLijst(klaar) + '</section>' : '');
    var per = perLinie();
    loopt.sort(function(a, b){ var o = { overboden: 0, hoogst: 1, open: 2, leeg: 3 }; return o[veilStatus(a)] - o[veilStatus(b)] || a.eind - b.eind; });
    return '<section class="cb-kaart cb-veilingen"><div class="cb-rij"><div><span class="cb-hand">onder de hamer</span><h2>Veiling</h2></div><div class="cb-kv-klok"><span>het hoogste bod wint om</span><b>' + veilUur() + ' uur</b></div></div>' +
      (plaatsenNu() >= R.selectieMax(club.complex) ? '<p class="cb-kv-let">Je selectie is vol (' + plaatsenNu() + ' van ' + R.selectieMax(club.complex) + '). ' + (liga && liga.open ? 'Verkoop eerst een speler, dan kun je een veiling winnen. <button type="button" class="cb-link" data-naarverkoop="1">Naar je selectie</button>' : 'Verkopen kan pas als de transfermarkt weer open is; win je een veiling, dan krijg je je munten terug.') + '</p>' : '') + '<div class="cb-kavels">' + loopt.map(function(v){ return kavel(v, per); }).join('') + '</div>' +
      (klaar.length ? '<details class="cb-meer"><summary>Eerder vandaag (' + klaar.length + ')</summary>' + klaarLijst(klaar) + '</details>' : '') +
      '<details class="cb-meer"><summary>Hoe werkt de veiling?</summary><p class="cb-klein">Je bod gaat meteen van je munten af. Biedt een andere club meer, dan krijg je je munten terug en kun je opnieuw bieden. Elk nieuw bod is minstens ' + R.veilStap + ' munten (of 5%) hoger. Komt er een bod in de laatste ' + R.veilVerleng + ' minuten, dan loopt de veiling nog ' + R.veilVerleng + ' minuten door: zo heeft iedereen tijd om terug te bieden. Wint niemand een veiling, dan komt de speler op de gewone markt.</p></details></section>';
  }
  function klaarLijst(l){
    return '<ul class="cb-kv-klaar">' + l.map(function(v){ return '<li>' + gezicht(v.naam, 28, v.pos) + '<span><b>' + esc(v.naam) + docentTag(v.naam) + '</b> ' + rolTag(v) + ' · ' + v.kw + '</span><em>' + (v.doorNaam ? (v.jij ? 'jij, ' : esc(v.doorNaam) + ', ') + munt(v.bod) : 'geen bod, nu op de markt') + '</em></li>'; }).join('') + '</ul>';
  }
  /* snel een bedrag kiezen en zien wat je overhoudt */
  document.addEventListener('click', function(e){
    var z = e.target.closest('[data-veilzet]'); if (!z) return;
    var d = z.getAttribute('data-veilzet').split('|'), inp = $('cbBod_' + d[0]); if (!inp) return;
    inp.value = d[1]; veilBedrag(inp);
    z.parentNode.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', String(b === z)); });
  });
  document.addEventListener('input', function(e){ if (e.target.matches && e.target.matches('[data-veil]')) veilBedrag(e.target); });
  function veilBedrag(inp){
    var id = inp.getAttribute('data-veil'), b = Math.floor(+inp.value || 0), min = +inp.min, knop = document.querySelector('[data-bied="' + id + '"]'), over = $('cbOver_' + id);
    var te = b > club.munten, laag = b < min;
    if (knop){ knop.textContent = te ? 'Te weinig munten' : laag ? 'Minstens ' + munt(min) : 'Bied ' + munt(b); knop.disabled = te || laag; }
    if (over) over.textContent = te ? 'Je hebt maar ' + munt(club.munten) + ' munten.' : laag ? 'Bied minstens ' + munt(min) + ' munten.' : 'Daarna heb je nog ' + munt(club.munten - b) + ' munten.';
    inp.closest('.cb-kv-snel, .cb-kv-bied').querySelectorAll('[data-veilzet]').forEach(function(x){ x.setAttribute('aria-pressed', String(+x.getAttribute('data-veilzet').split('|')[1] === b)); });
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
    var t = club, te = t.munten < s.prijs, vol = plaatsenNu() >= R.selectieMax(club.complex), gevolgd = (t.volg || []).some(function(v){ return v.id === s.id; }), kv = C.koopVanaf(nu());
    var actie = kv ? '<span class="cb-tekort">kopen vanaf ' + kv.uur + '</span>' : vol ? '<span class="cb-tekort">selectie vol</span>' : te ? '<span class="cb-tekort">nog ' + munt(s.prijs - t.munten) + ' munten nodig</span>' :
      '<span class="cb-koopknoppen"><button type="button" class="cb-knop cb-oker" data-koop="' + s.id + '">' + (s.club ? 'Kopen' : 'Contract geven') + '</button></span>';
    var ster = '<button type="button" class="cb-ster" data-volg="' + s.id + '" aria-pressed="' + gevolgd + '" title="' + (gevolgd ? 'Van je volglijst halen' : 'Op je volglijst zetten') + '" aria-label="' + esc(s.naam) + (gevolgd ? ' van je volglijst halen' : ' volgen') + '">' + (gevolgd ? '★' : '☆') + '</button>';
    return '<div class="cb-mrij' + (te || vol ? ' cb-te' : '') + '">' + gezicht(s.naam, 30, s.pos) + '<div><b>' + esc(s.naam) + docentTag(s.naam) + (s.dag === vandaag ? ' <span class="cb-vers">nieuw</span>' : '') + '</b><small>' + (s.club ? 'van ' + esc(s.club) : 'vrije speler') + '<span class="cb-telkw"> · ' + linie(s) + ' · kwaliteit ' + s.kw + '</span></small>' + vergelijk(s, per) + '</div><b class="cb-mplek">' + rolTag(s) + '</b><span class="cb-weg"><b>' + s.kw + '</b></span><b class="cb-mprijs">' + (s.was ? '<s class="cb-was">' + munt(s.was) + '</s> ' : '') + munt(s.prijs) + '</b>' + actie + ster + '</div>';
  }
  /* een speler uit je selectie: basis of bank, fit, wat hij oplevert en of de assistent hem zou laten gaan */
  function selectieRij(s, per, open){
    var t = club, basis = t.basis.indexOf(s.id) >= 0, x = per[linie(s)];
    var laatsteKee = s.pos === 'KEE' && t.spelers.filter(function(y){ return y.pos === 'KEE'; }).length <= 1, terugVanaf = s.huur && s.huur.sinds ? s.huur.sinds + R.huurTerugDagen * 864e5 : 0, teVroeg = !!s.huur && terugVanaf > nu(), kan = (open || !!s.huur) && t.spelers.length > R.selectieMin && !laatsteKee && !teVroeg;
    var waarom = teVroeg ? 'Terugsturen kan na ' + R.huurTerugDagen + ' dagen: vanaf ' + dagKort(terugVanaf) : s.huur && kan ? 'Stuur hem eerder terug naar ' + s.huur.club + '. De huur krijg je niet terug.' : !open && !s.huur ? 'De markt is dicht' : laatsteKee ? 'Je hebt een keeper nodig' : t.spelers.length <= R.selectieMin ? 'Je hebt minstens ' + R.selectieMin + ' spelers nodig' : '';
    var tip = '';
    if (s.jeugd && s.kw < s.pot) tip = '<p class="cb-tip houden">Talent: hij groeit nog tot ' + s.pot + '. Houden loont.</p>';
    else if (!basis && !s.legende && x.beste && x.beste.id !== s.id && s.kw <= x.beste.kw - 6 && x.n > x.plekken + 1) tip = '<p class="cb-tip">Tip: verkopen. Hij zit op de bank en is ' + (x.beste.kw - s.kw) + ' zwakker dan je beste ' + LINIE[linie(s)] + '.</p>';
    var z = zeker && zeker.id === s.id && zeker.t > nu();
    return '<div class="cb-selrij' + (basis ? ' basis' : '') + '">' + gezicht(s.naam, 26, s.pos) + '<div class="cb-selinfo"><b>' + esc(s.naam) + docentTag(s.naam) + kaartjes(s) + '</b><small><i class="cb-rolchip' + (basis ? ' basis' : '') + '">' + (basis ? 'basis' : 'bank') + '</i>' + rolTag(s) + ' · ' + s.kw + (s.jeugd ? ' · talent' : '') + (s.huur ? ' · <b class="cb-huurtag">gehuurd tot ' + dagKort(s.huur.tot) + '</b>' : '') + '</small>' + fitStreep(s.fit, true) + '</div>' +
      '<div class="cb-selknop"><button type="button" class="cb-knop ' + (z ? 'cb-oker' : 'cb-rand') + ' cb-smal" data-verkoop="' + s.id + '"' + (kan ? '' : ' disabled') + ' title="' + waarom + '">' + (s.huur ? (teVroeg ? 'Terugsturen vanaf ' + dagKort(terugVanaf) : z ? 'Zeker? Geen munten terug' : 'Terugsturen') : z ? 'Zeker? +' + munt(verkoopPrijs(s)) : 'Verkopen · ' + munt(verkoopPrijs(s))) + '</button>' +
      '</div>' + tip + '</div>';
  }
  /* ---------- voorstellen aan klasgenoten: kopen of huren ---------- */
  var vsData = null, vsClub = '', vsOpen = '', vsSoort = 'koop', vsDagen = 7, vsZinBod = '', vsDiv = 0;
  function vsPad(){ return '/voorstellen' + (vsDiv ? '?div=' + vsDiv : ''); }
  /* een transfer tussen twee divisies: de prijs moet bij de waarde liggen (dezelfde som als op de server) */
  function vsKruisPrijs(sp){
    var kr = vsData && vsData.kruis; if (!kr) return null;
    var g = vsSoort === 'huur' ? kr.huur : kr.koop, b = vsVoorstel(sp);
    return [Math.max(R.vsMin, Math.ceil(b * g[0] / 10) * 10), Math.max(R.vsMin, Math.floor(b * g[1] / 10) * 10)];
  }
  /* een bericht bij een voorstel: zelf typen (hoogstens C.VS_ZINMAX tekens), met voorbeelden uit C.VS_ZINNEN; en het bericht tonen */
  function vsZinKeuze(soort, id, tekst){ return '<label class="cb-veld cb-vszinkeuze"><span>' + (soort === 'antwoord' ? 'Bericht bij nee of een tegenbod' : 'Bericht erbij') + ' <small>(mag)</small></span><input type="text" id="' + id + '" maxlength="' + C.VS_ZINMAX + '" autocomplete="off" list="cbVsTips_' + soort + '" placeholder="typ een kort bericht" value="' + esc(tekst || '') + '"><datalist id="cbVsTips_' + soort + '">' + (C.VS_ZINNEN[soort] || []).map(function(z){ return '<option value="' + esc(z) + '">'; }).join('') + '</datalist></label>'; }
  function vsZinToon(tekst, wie){ return tekst ? '<q class="cb-vszin">' + (wie ? '<b>' + esc(wie) + ':</b> ' : '') + esc(tekst) + '</q>' : ''; }
  function vsWaarde(kw){ return C.waarde(kw); }
  function vsVoorstel(sp){ var w = vsWaarde(sp.kw); return vsSoort === 'huur' ? Math.max(R.vsMin, Math.round(w * 0.15 * (vsDagen || 28) / 7 / 10) * 10) : w; }
  function huurDuur(d){ return d ? 'voor ' + d + ' dagen' : 'voor de rest van het seizoen'; }
  function vsTekst(x, ik){ return (x.soort === 'huur' ? 'huren ' + huurDuur(x.dagen) : 'kopen') + ' voor ' + munt(x.status === 'tegen' || x.status === 'akkoord' ? x.tegen : x.bedrag) + ' munten'; }
  function vsAndereKaart(){
    if (!vsData) return '<section class="cb-kaart"><h2>Spelers van andere clubs</h2><p class="cb-klein">Even laden...</p></section>';
    var clubs = vsData.clubs || [], kr = vsData.kruis || null, toon = vsData.toon || vsData.div || 0;
    /* kiezen in welke divisie je kijkt: je eigen divisie eerst */
    var divs = (vsData.divs || []).slice(); if (vsData.div && divs.indexOf(vsData.div) < 0) divs.push(vsData.div); divs.sort(function(a, b){ return a - b; });
    var kies = divs.length > 1 ? '<div class="cb-seg cb-vsdivs" role="group" aria-label="Divisie">' + divs.map(function(n){ return '<button type="button" data-vsdiv="' + n + '" aria-pressed="' + (n === toon) + '">' + esc(C.divNaam(n)) + (n === vsData.div ? ' (jouw divisie)' : '') + '</button>'; }).join('') + '</div>' : '';
    var krRegel = !kr ? '' : '<p class="cb-klein cb-vsregel cb-vskruis"><b>Transfer met een andere divisie.</b> ' + (kr.dicht ? esc(kr.dicht.charAt(0).toUpperCase() + kr.dicht.slice(1)) + '.' :
      'De prijs moet bij de waarde van de speler liggen. Per week kun je ' + kr.max + ' speler halen (kopen of huren, deze week ' + kr.n + ' van ' + kr.max + ') en ' + kr.max + ' speler laten gaan (verkopen of verhuren, deze week ' + (kr.uit || 0) + ' van ' + kr.max + '). Dezelfde speler wisselt niet twee keer binnen ' + (kr.dagen || 7) + ' dagen.' + (kr.grens ? ' Uit een hogere divisie kan een speler van hoogstens kwaliteit ' + kr.grens + ' komen.' : '') + ' In de laatste ' + kr.slot + ' speelrondes kan het niet.') + '</p>';
    if (!clubs.length) return '<section class="cb-kaart"><h2>Spelers van andere clubs</h2>' + kies + '<p class="cb-klein">Er zitten nog geen andere leerlingenclubs in ' + (kr ? 'deze' : 'je') + ' divisie.</p></section>';
    if (!clubs.some(function(c){ return c.id === vsClub; })) vsClub = clubs[0].id;
    var c = clubs.filter(function(x){ return x.id === vsClub; })[0], lopend = {};
    /* kopen van klasgenoten: hoogstens zoveel per week, en een gekochte speler zit een week vast (huren kan altijd) */
    var kp = vsData.koop || { n: 0, max: 99, dagen: 7 }, weekVol = kp.n >= kp.max;
    (vsData.uit || []).forEach(function(x){ lopend[x.speler.id] = 1; });
    var rijen = c.spelers.slice().sort(function(a, b){ return b.kw - a.kw; }).map(function(sp){
      var pr = vsOpen === sp.id ? vsKruisPrijs(sp) : null, krVol = kr && kr.n >= kr.max;
      var knop = sp.huur ? '<span class="cb-tekort">gehuurd</span>' : lopend[sp.id] ? '<span class="cb-tekort">voorstel loopt</span>' : vsData.dicht || (kr && kr.dicht) ? '' : kr && kr.grens && sp.kw > kr.grens ? '<span class="cb-tekort">te sterk voor jouw divisie</span>' :
        '<button type="button" class="cb-knop ' + (vsOpen === sp.id ? 'cb-oker' : 'cb-rand') + ' cb-smal" data-vsopen="' + esc(sp.id) + '" aria-expanded="' + (vsOpen === sp.id) + '">Bod doen</button>';
      var form = vsOpen !== sp.id ? '' : '<div class="cb-vsform"><div class="cb-seg" role="group" aria-label="Kopen of huren"><button type="button" data-vssoort="koop" aria-pressed="' + (vsSoort === 'koop') + '">Kopen</button><button type="button" data-vssoort="huur" aria-pressed="' + (vsSoort === 'huur') + '">Huren</button></div>' +
        (vsSoort === 'huur' ? '<label class="cb-veld"><span>Hoe lang</span><select id="cbVsDagen">' + [3, 7, 14, 0].map(function(d){ return '<option value="' + d + '"' + (d === vsDagen ? ' selected' : '') + '>' + (d ? d + ' dagen' : 'rest van het seizoen') + '</option>'; }).join('') + '</select></label>' : '') +
        (krVol ? '<p class="cb-vsnee">Je hebt deze week al een speler uit een andere divisie gehaald. Maandag kan het weer.</p>' :
        vsSoort === 'koop' && (sp.vast > nu() || weekVol) ? '<p class="cb-vsnee">' + (sp.vast > nu() ? esc(sp.naam) + ' is net van club gewisseld en kan tot ' + tijdTekst(sp.vast).split(' om ')[0] + ' niet gekocht worden.' : 'Je hebt deze week al ' + kp.max + ' transfers met klasgenoten gedaan. Maandag kan het weer.') + ' Huren kan wel.</p>' :
        '<label class="cb-veld"><span>Jouw bod in munten' + (pr ? ' <small>(tussen ' + munt(pr[0]) + ' en ' + munt(pr[1]) + ')</small>' : '') + '</span><input type="number" inputmode="numeric" id="cbVsBedrag" min="' + (pr ? pr[0] : R.vsMin) + '" max="' + (pr ? Math.min(pr[1], club.munten) : club.munten) + '" step="10" value="' + Math.min(club.munten, vsVoorstel(sp)) + '"></label>' + vsZinKeuze('bod', 'cbVsZin', vsZinBod) +
        '<button type="button" class="cb-knop cb-oker" data-vsstuur="' + esc(sp.id) + '">Voorstel sturen</button>') +
        '<p class="cb-klein">Hij is ' + munt(vsWaarde(sp.kw)) + ' munten waard. Je munten gaan opzij tot ' + esc(c.naam) + ' antwoordt; zegt de club nee of antwoordt hij niet binnen een dag, dan krijg je ze terug.' + (vsSoort === 'huur' ? ' Na de huur gaat hij vanzelf terug.' : '') + '</p></div>';
      return '<div class="cb-vsrij">' + gezicht(sp.naam, 28, sp.pos) + '<div><b>' + esc(sp.naam) + '</b><small>' + rolTag(sp) + ' · kwaliteit ' + sp.kw + ' · waard ' + munt(vsWaarde(sp.kw)) + '</small></div>' + knop + form + '</div>';
    }).join('');
    return '<section class="cb-kaart"><div class="cb-rij"><h2>Spelers van andere clubs</h2><span class="cb-klein">altijd kopen of huren, de andere club beslist</span></div>' +
      kies + '<label class="cb-veld cb-vsclubs"><span>Club</span><select id="cbVsClub">' + clubs.map(function(x){ return '<option value="' + esc(x.id) + '"' + (x.id === vsClub ? ' selected' : '') + '>' + esc(x.naam) + ' (' + x.spelers.length + ' spelers)</option>'; }).join('') + '</select></label>' +
      '<p class="cb-klein cb-vsregel">Kopen van een klasgenoot: hoogstens ' + kp.max + ' transfers per week (kopen en verkopen samen), deze week ' + kp.n + ' van ' + kp.max + '. Een gekochte speler kan ' + kp.dagen + ' dagen niet opnieuw verkocht worden. Voor huren geldt dit niet.</p>' + (vsData.dicht ? '<p class="cb-klein cb-vsregel cb-vskruis"><b>' + esc(vsData.dicht.charAt(0).toUpperCase() + vsData.dicht.slice(1)) + '.</b> Na de Kerstbeker kan het weer.</p>' : krRegel) +
      '<div class="cb-vslijst">' + rijen + '</div></section>';
  }
  function vsKaart(){
    if (!vsData) return '';
    var bij = vsData.in || [], van = vsData.uit || [], huur = vsData.huur || [];
    if (!bij.length && !van.length && !huur.length) return '';
    var nog = function(x){ var u = Math.max(0, Math.round((x.tot - nu()) / 3600000)); return u >= 1 ? 'nog ' + u + ' uur' : 'nog even'; };
    var rij = function(x, isIn){
      if (isIn){
        if (x.status === 'tegen') return '<li><b>' + esc(x.vanNaam) + '</b> wil ' + esc(x.speler.naam) + ' ' + (x.soort === 'huur' ? 'huren ' + huurDuur(x.dagen) : 'kopen') + '. Jij vroeg ' + munt(x.tegen) + ' munten in plaats van ' + munt(x.bedrag) + '. <span class="cb-klein">Wacht op antwoord (' + nog(x) + ').</span></li>';
        if (x.status === 'akkoord') return '<li><b>' + esc(x.vanNaam) + '</b> zegt ja op je tegenbod voor ' + esc(x.speler.naam) + '. De ' + (x.soort === 'huur' ? 'huur' : 'verkoop') + ' gaat nu door.</li>';
        return '<li class="cb-vsvraag"><span><b>' + esc(x.vanNaam) + '</b> wil ' + esc(x.speler.naam) + ' ' + vsTekst(x) + '. Hij is ' + munt(vsWaarde(x.speler.kw)) + ' waard. <span class="cb-klein">' + nog(x) + ' om te antwoorden</span>' + vsZinToon(x.zin, x.vanNaam) + '</span>' + vsZinKeuze('antwoord', 'cbVsZin_' + esc(x.id), '') +
          '<span class="cb-vsknoppen"><button type="button" class="cb-knop cb-oker cb-smal" data-vsant="' + esc(x.id) + '|ja">Ja</button><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + esc(x.id) + '|nee">Nee</button>' +
          '<label class="cb-vstegen"><span class="sronly">Tegenbod</span><input type="number" inputmode="numeric" min="' + R.vsMin + '" step="10" id="cbVsTegen_' + esc(x.id) + '" placeholder="ander bedrag"></label><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + esc(x.id) + '|tegen">Tegenbod</button></span></li>';
      }
      if (x.status === 'tegen') return '<li class="cb-vsvraag"><span><b>' + esc(x.naarNaam) + '</b> wil ' + esc(x.speler.naam) + ' ' + (x.soort === 'huur' ? 'verhuren' : 'verkopen') + ' voor ' + munt(x.tegen) + ' munten, niet voor ' + munt(x.bedrag) + '. <span class="cb-klein">' + nog(x) + ' om te antwoorden</span>' + vsZinToon(x.zin2, x.naarNaam) + '</span>' +
        '<span class="cb-vsknoppen"><button type="button" class="cb-knop cb-oker cb-smal" data-vsant="' + esc(x.id) + '|ja">Ja, voor ' + munt(x.tegen) + '</button><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + esc(x.id) + '|nee">Nee</button></span></li>';
      if (x.status === 'akkoord') return '<li>Afgesproken: je ' + (x.soort === 'huur' ? 'huurt' : 'koopt') + ' ' + esc(x.speler.naam) + ' van ' + esc(x.naarNaam) + ' voor ' + munt(x.tegen) + ' munten. Hij komt bij je zodra ' + esc(x.naarNaam) + ' Clubbaas opent.</li>';
      return '<li class="cb-vsvraag"><span>Je wilt ' + esc(x.speler.naam) + ' van <b>' + esc(x.naarNaam) + '</b> ' + vsTekst(x) + '. <span class="cb-klein">Wacht op antwoord (' + nog(x) + ').</span></span><span class="cb-vsknoppen"><button type="button" class="cb-knop cb-rand cb-smal" data-vsant="' + esc(x.id) + '|nee">Intrekken</button></span></li>';
    };
    return '<div class="cb-kaart cb-vskaart"><h3>Voorstellen</h3>' +
      (bij.length ? '<p class="cb-vskop">Voor jouw spelers</p><ul class="cb-vsul">' + bij.map(function(x){ return rij(x, true); }).join('') + '</ul>' : '') +
      (van.length ? '<p class="cb-vskop">Jouw voorstellen</p><ul class="cb-vsul">' + van.map(function(x){ return rij(x, false); }).join('') + '</ul>' : '') +
      (huur.length ? '<p class="cb-vskop">Huur</p><ul class="cb-vsul">' + huur.map(function(h){ return '<li>' + (h.uit ? esc(h.naam) + ' speelt tot ' + dagKort(h.tot) + ' bij ' + esc(h.club) + '.' : 'Je huurt ' + esc(h.naam) + ' van ' + esc(h.club) + ' tot ' + dagKort(h.tot) + '.') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
  }
  function vsHaal(){ api(vsPad()).then(function(j){ if (j && !j.fout){ vsData = j; if (liga) liga.vs = { in: (j.in || []).filter(function(x){ return x.status === 'open'; }).length, tegen: (j.uit || []).filter(function(x){ return x.status === 'tegen'; }).length }; tekenBalk(); if (scherm === 'transfers') tekenTransfers(); } }); }
  function vsKlaar(j, tekst){
    if (!j.club){ melding(j.fout || 'Dat lukte niet.'); return; }
    club = j.club; if (j.lijst && !j.lijst.fout) vsData = j.lijst; vsOpen = ''; opst = null; tekenBalk(); if (tekst) melding(tekst);
    if (vsData && liga) liga.vs = { in: (vsData.in || []).filter(function(x){ return x.status === 'open'; }).length, tegen: (vsData.uit || []).filter(function(x){ return x.status === 'tegen'; }).length };
    tekenTransfers();
    if (vsDiv && vsData && vsData.toon !== vsDiv) vsHaal();
  }
  document.addEventListener('input', function(e){ if (e.target.id === 'cbVsZin') vsZinBod = e.target.value; });
  document.addEventListener('change', function(e){ if (e.target.id === 'cbVsClub'){ vsClub = e.target.value; vsOpen = ''; tekenTransfers(); return; } if (e.target.id === 'cbVsDagen'){ vsDagen = +e.target.value; var c = (vsData.clubs || []).filter(function(x){ return x.id === vsClub; })[0], sp = c && c.spelers.filter(function(x){ return x.id === vsOpen; })[0], b = $('cbVsBedrag'); if (sp && b) b.value = Math.min(club.munten, vsVoorstel(sp)); } });
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-vsclub]'); if (b){ vsClub = b.getAttribute('data-vsclub'); vsOpen = ''; tekenTransfers(); return; }
    b = e.target.closest('[data-vsdiv]'); if (b){ vsDiv = +b.getAttribute('data-vsdiv') || 0; if (vsData && vsDiv === vsData.div) vsDiv = 0; vsOpen = ''; vsClub = ''; vsHaal(); return; }
    b = e.target.closest('[data-vsopen]'); if (b){ var id = b.getAttribute('data-vsopen'); vsOpen = vsOpen === id ? '' : id; tekenTransfers(); var f = document.querySelector('.cb-vsform'); if (f) f.scrollIntoView({ block: 'nearest' }); return; }
    b = e.target.closest('[data-vssoort]'); if (b){ vsSoort = b.getAttribute('data-vssoort'); tekenTransfers(); return; }
    b = e.target.closest('[data-vsstuur]'); if (b){
      var bedrag = Math.floor(+($('cbVsBedrag') || {}).value || 0);
      if (bedrag < R.vsMin){ melding('Bied minstens ' + R.vsMin + ' munten.'); return; }
      if (bedrag > club.munten){ melding('Zoveel munten heb je niet.'); return; }
      { var kc = (vsData.clubs || []).filter(function(x){ return x.id === vsClub; })[0], ksp = kc && kc.spelers.filter(function(x){ return x.id === vsOpen; })[0], kpr = ksp && vsKruisPrijs(ksp);
        if (kpr && (bedrag < kpr[0] || bedrag > kpr[1])){ melding('Tussen divisies moet de prijs eerlijk zijn: tussen ' + munt(kpr[0]) + ' en ' + munt(kpr[1]) + ' munten.'); return; } }
      b.disabled = true;
      api('/voorstel', { naar: vsClub, speler: b.getAttribute('data-vsstuur'), soort: vsSoort, dagen: vsDagen, bedrag: bedrag, zin: vsZinBod }).then(function(j){ if (j.club) vsZinBod = ''; vsKlaar(j, j.club ? 'Je voorstel is verstuurd.' : ''); });
      return;
    }
    b = e.target.closest('[data-vsant]'); if (b){
      var d = b.getAttribute('data-vsant').split('|'), body = { vs: d[0], keuze: d[1] }, zk = $('cbVsZin_' + d[0]);
      if (zk && zk.value.trim() && d[1] !== 'ja') body.zin = zk.value;
      if (d[1] === 'tegen'){ var inp = $('cbVsTegen_' + d[0]), w = Math.floor(+(inp && inp.value) || 0); if (w < R.vsMin){ melding('Vul een ander bedrag in.'); if (inp) inp.focus(); return; } body.bedrag = w; }
      b.disabled = true;
      api('/voorstel-antwoord', body).then(function(j){ vsKlaar(j, j.club ? (d[1] === 'tegen' ? 'Je tegenbod is verstuurd.' : d[1] === 'ja' ? 'Afgesproken.' : 'Gedaan.') : ''); });
    }
  });
  function volgKaart(open){
    var l = club.volg || [];
    if (!l.length) return '<div class="cb-kaart cb-volgkaart"><h3>Volglijst</h3><p class="cb-klein" style="margin:0">Zet een ster bij een speler op de markt. Dan zie je hier of hij nog te koop is.</p></div>';
    return '<div class="cb-kaart cb-volgkaart"><div class="cb-rij"><h3>Volglijst</h3><span class="cb-klein">' + l.length + ' van ' + R.volgMax + '</span></div><div class="cb-bank">' + l.map(function(v){
      var m = (marktLijst || []).filter(function(s){ return s.id === v.id; })[0];
      var stand = !open ? 'de markt is dicht' : !marktLijst ? '...' : m ? 'te koop voor <b>' + munt(m.prijs) + '</b>' + (m.prijs < v.prijs ? ' (was ' + munt(v.prijs) + ')' : '') : 'niet meer te koop';
      return '<div class="cb-selrij' + (open && marktLijst && !m ? ' weg' : '') + '">' + gezicht(v.naam, 26, v.pos) + '<div class="cb-selinfo"><b>' + esc(v.naam) + '</b><small>' + rolTag(v) + ' · ' + v.kw + ' · ' + stand + '</small></div>' +
        '<div class="cb-selknop">' + (m && !C.koopVanaf(nu()) && club.munten >= m.prijs && plaatsenNu() < R.selectieMax(club.complex) ? '<button type="button" class="cb-knop cb-oker cb-smal" data-koop="' + m.id + '">Kopen</button>' : '') + '<button type="button" class="cb-link" data-volg="' + v.id + '">weghalen</button></div></div>';
    }).join('') + '</div></div>';
  }
  function tekenTransfers(){
    var open = liga && liga.open, t = club, vn = (liga && liga.venster) || { tot: R.transferTot, weer: 'seizoen' }, vandaag = C.dagVan(Date.now()), per = perLinie();
    var bod = t.bod ? '<div class="cb-kaart cb-bod"><h3>Bod op ' + esc(t.bod.naam) + '</h3><p class="cb-klein" style="margin:0">' + esc(t.bod.club) + ' biedt ' + munt(t.bod.prijs) + ' munten. Hij is ' + munt((speler(t.bod.id) || {}).waarde || 0) + ' waard.</p>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-rand" data-bod="0">Weigeren</button><button type="button" class="cb-knop cb-oker" data-bod="1">Verkopen voor ' + munt(t.bod.prijs) + '</button></div></div>' : '';
    var filters = [['alles', 'Alles'], ['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']];
    var markt = !open ? '<p class="cb-klein">De transfermarkt is dicht. ' + (vn.weer === 'midden' ? 'Halverwege het seizoen gaat hij ' + R.middenRondes + ' speelrondes open, met nieuwe spelers.' : 'Hij gaat weer open na de laatste speelronde van het seizoen en blijft open tot en met speelronde ' + R.transferTot + '.') + '</p>' :
      !marktLijst ? '<p class="cb-klein">De markt wordt geladen...</p>' :
      '<div class="cb-markt"><div class="cb-mrij cb-kop"><span></span><span>Speler</span><span>Plek</span><span class="cb-weg">Kwaliteit</span><span>Prijs</span><span></span><span></span></div>' + marktSorteer(marktLijst, vandaag).map(function(s){ return marktRij(s, per, vandaag); }).join('') + '</div>';
    var groepen = [['KEE', 'Keepers'], ['VER', 'Verdedigers'], ['MID', 'Middenvelders'], ['AAN', 'Aanvallers']].map(function(g){
      var l = t.spelers.filter(function(s){ return linie(s) === g[0]; }).sort(function(a, b){ return (t.basis.indexOf(b.id) >= 0) - (t.basis.indexOf(a.id) >= 0) || b.kw - a.kw; });
      return '<div class="cb-selgroep"><h4>' + g[1] + ' <span>' + l.length + '</span></h4>' + (l.length ? l.map(function(s){ return selectieRij(s, per, open); }).join('') : '<p class="cb-klein">Niemand. Kijk op de markt.</p>') + '</div>';
    }).join('');
    var selectie = '<div class="cb-kaart' + (open ? '' : ' cb-selbreed') + '" id="cbSelectie"><div class="cb-rij"><h3>Je selectie</h3><span class="cb-klein">' + plaatsenNu() + ' van ' + R.selectieMax(club.complex) + ' plekken</span></div><div class="cb-selgroepen">' + groepen + '</div>' +
      '<p class="cb-klein">De markt is voor iedereen in je divisie hetzelfde, en elke speler bestaat maar een keer: wie hem het eerst koopt, heeft hem. Verkopen levert ' + Math.round(R.verkoop * 100) + '% van de waarde op; de speler komt dan op de markt van je divisie.</p></div>';
    $('cb-transfers').innerHTML = '<div class="cb-transfer"><div class="cb-kol">' + veilKaart(vn) +
      '<section class="cb-kaart"><div class="cb-rij"><h2>Waar heb je spelers nodig?</h2><span class="cb-klein">met je formatie ' + esc(t.formatie) + ' · klik om op de markt te zoeken</span></div>' + nodigKaart(per) + '</section>' +
      '<section class="cb-kaart' + (open ? '' : ' cb-dicht') + '"><div class="cb-rij"><h2>Transfermarkt</h2><span class="cb-klein" style="color:#EA9836;font-weight:600">' + (open ? (vn.verleng ? 'extra transferdagen voor jouw club, open tot ' + tijdTekst(vn.dicht) + ' uur' : vn.extra ? 'extra transferdag, open tot ' + new Date(vn.dicht).getHours() + '.' + String(new Date(vn.dicht).getMinutes()).padStart(2, '0') + ' uur' : vn.totDag ? 'open tot ' + tijdTekst(vn.totDag) + ' uur' : vn.midden ? 'halverwege open tot en met speelronde ' + vn.tot : 'open tot en met speelronde ' + vn.tot) + (vn.verleng ? '' : ' · elke dag nieuwe spelers') : vn.opentExtra && vn.opent ? 'dicht tot ' + tijdTekst(vn.opent).replace(/ om .*/, '') : vn.weer === 'midden' ? 'dicht tot halverwege het seizoen' : 'dicht tot het volgende seizoen') + '</span></div>' +
      (!open && vn.opent && vn.opent > nu() ? '<div class="cb-dichtklok cb-opentklok"><span>De transfermarkt gaat weer open over</span><b data-eind="' + vn.opent + '">' + duur(vn.opent - nu()) + '</b><small>' + tijdTekst(vn.opent) + ' uur' + (vn.opentExtra ? ': een extra transferdag.' : ', na ' + (vn.weer === 'midden' ? 'de speelronde halverwege het seizoen' : 'de laatste speelronde van het seizoen') + '.') + '</small></div>' : '') +
      (club.achter && club.achter.korting ? '<div class="cb-inhaal"><b>Inhaalregeling</b><p>De elf van ' + esc(club.naam) + ' is gemiddeld ' + String(club.achter.verschil).replace('.', ',') + ' punten zwakker dan die van je klasgenoten in de divisie. Daarom koop je spelers op de markt met ' + Math.round(club.achter.korting * 100) + '% korting, en laat elke ' + R.inhaalPer + ' goede antwoorden je zwakste basisspeler een punt groeien.</p></div>' : '') +
      (open && C.koopVanaf(nu()) ? '<div class="cb-dichtklok cb-opentklok"><span>Kopen en bieden kan over</span><b data-eind="' + C.koopVanaf(nu()).t + '">' + duur(C.koopVanaf(nu()).t - nu()) + '</b><small>Om ' + C.koopVanaf(nu()).uur + ' uur. Tot die tijd kun je rondkijken, spelers volgen en verkopen.</small></div>' : '') +
      (open && vn.dicht && vn.dicht > nu() ? '<div class="cb-dichtklok"><span>De transfermarkt sluit over</span><b data-eind="' + vn.dicht + '">' + duur(vn.dicht - nu()) + '</b><small>' + dagKort(vn.dicht) + ' om ' + new Date(vn.dicht).getHours() + '.' + String(new Date(vn.dicht).getMinutes()).padStart(2, '0') + ' uur. Daarna kun je geen spelers meer kopen of verkopen tot de markt weer opengaat.</small></div>' : '') +
      (open ? '<div class="cb-seg" role="group" aria-label="Welke spelers">' + filters.map(function(f){ return '<button type="button" data-mf="' + f[0] + '" aria-pressed="' + (f[0] === marktFilter) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-marktopties"><label>Sorteer op <select id="cbMarktSort">' + [['nieuw', 'nieuw eerst'], ['kw', 'kwaliteit (hoog eerst)'], ['prijs', 'prijs (laag eerst)'], ['waarde', 'meeste kwaliteit per munt']].map(function(o){ return '<option value="' + o[0] + '"' + (o[0] === marktSort ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="cb-vink"><input type="checkbox" id="cbMarktBetaal"' + (marktBetaal ? ' checked' : '') + '> alleen wat ik kan betalen</label></div>' : '') + markt + '</section>' + vsAndereKaart() +
      (open ? '' : selectie) + '</div><aside class="cb-kol">' + bod + vsKaart() + volgKaart(open) + legendeKaart(true) + (open ? selectie : '') + '</aside></div>';
    /* om het koopmoment opnieuw tekenen, zodat de koopknoppen verschijnen */
    var kvT = C.koopVanaf(nu()); clearTimeout(tekenTransfers.kv);
    if (kvT) tekenTransfers.kv = setTimeout(function(){ if (scherm === 'transfers') tekenTransfers(); }, Math.min(kvT.t - nu() + 800, 2147483000));
    if (!vsData && !tekenTransfers.vsBezig){ tekenTransfers.vsBezig = 1; api(vsPad()).then(function(j){ tekenTransfers.vsBezig = 0; vsData = j && !j.fout ? j : { clubs: [], in: [], uit: [], huur: [] }; if (scherm === 'transfers') tekenTransfers(); }); }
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
        if (j.club){ club = j.club; marktLijst = null; tekenBalk(); melding('Je bod van ' + munt(bedrag) + ' munten staat. Word je overboden, dan krijg je je munten terug.'); api('/markt').then(function(m){ marktLijst = m.spelers || []; veilLijst = m.veilingen || []; if (scherm === 'transfers') tekenTransfers(); }); }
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
      /* een gehuurde speler gaat eerder terug naar zijn club */
      if (vs && vs.huur){ api('/huur-terug', { id: vid2 }).then(function(j){ vsData = null; naTransfer(j, j.club ? vs.naam + ' is terug naar ' + vs.huur.club + '.' : ''); }); return; }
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
  /* vaste kleurencombinaties: [naam, shirt, tweede kleur, broek, sokken]; mouwen, kraag en boordjes lopen mee */
  var PRESETS = [['Koraal en wit', '#F26749', '#FBF6F1', '#FBF6F1', '#F26749'], ['Nachtblauw', '#14224C', '#FBF6F1', '#14224C', '#14224C'], ['Bordeaux en goud', '#8C2B3A', '#D4A93A', '#8C2B3A', '#8C2B3A'],
    ['Oranje en wit', '#F28A2E', '#FBF6F1', '#FBF6F1', '#F28A2E'], ['Zwart en wit', '#1A1C24', '#FBF6F1', '#1A1C24', '#1A1C24'], ['Hemelsblauw', '#83A5F2', '#FBF6F1', '#FBF6F1', '#83A5F2'],
    ['Geel en zwart', '#F2D649', '#1A1C24', '#1A1C24', '#F2D649'], ['Paars en wit', '#9B6BF2', '#FBF6F1', '#FBF6F1', '#9B6BF2'], ['Zee en ijs', '#0E6BA8', '#3CC6E8', '#0E6BA8', '#0E6BA8'],
    ['Roze en zwart', '#F27BB0', '#1A1C24', '#1A1C24', '#1A1C24'], ['Zilver', '#C9CED8', '#14224C', '#14224C', '#C9CED8'], ['Oker en nacht', '#EA9836', '#14224C', '#14224C', '#EA9836']];
  function presetKit(kit, pr){ return Object.assign({}, kit, { k1: pr[1], k2: pr[2], mouw: pr[1], kraag: pr[2], boord: pr[2], broek: pr[3], sok: pr[4], sokband: pr[2] }); }
  /* snelle keuzes naar de kleuren van bekende clubs: [naam, shirt, tweede kleur, patroon, broek, sok, mouw] in de clubkleuren zoals teamcolorcodes.com ze geeft (opgezocht 12 december 2026) */
  var WT = '#FFFFFF', ZW = '#000000';
  var PROFS = [['Ajax', WT, '#D2122E', 'middenbaan', WT, WT], ['Feyenoord', '#FF0000', WT, 'helft', ZW, ZW], ['PSV', '#F00000', WT, 'strepen', ZW, WT], ['AZ', '#DB0021', WT, 'effen', WT, '#DB0021'],
    ['Vitesse', '#FCD205', ZW, 'strepen', WT, WT], ['Heerenveen', '#004993', WT, 'strepen', WT, '#004993'], ['Nederland', '#F36C21', ZW, 'effen', WT, '#F36C21'], ['Barcelona', '#004D98', '#A50044', 'strepen', '#004D98', '#004D98'],
    ['Real Madrid', WT, '#00529F', 'effen', WT, WT], ['Juventus', WT, ZW, 'strepen', WT, WT], ['Inter', ZW, '#010E80', 'strepen', ZW, ZW], ['AC Milan', '#FB090B', ZW, 'strepen', WT, WT],
    ['Dortmund', '#FDE100', ZW, 'effen', ZW, '#FDE100'], ['PSG', '#004170', '#DA291C', 'middenbaan', '#004170', '#004170'], ['Man City', '#6CABDD', WT, 'effen', WT, '#6CABDD'], ['Chelsea', '#034694', WT, 'effen', '#034694', WT], ['Arsenal', '#EF0107', WT, 'effen', WT, '#EF0107', WT]];
  function profKit(kit, pr){ return Object.assign({}, kit, { k1: pr[1], k2: pr[2], patroon: pr[3], mouw: pr[6] || pr[1], kraag: pr[2], boord: pr[2], broek: pr[4], sok: pr[5], sokband: pr[2] }); }
  var KASTTABS = [['kleuren', 'Kleuren'], ['patroon', 'Patroon'], ['details', 'Details'], ['rug', 'Rug'], ['logo', 'Logo'], ['club', 'Club']];
  function heeft(x){ return (club.bezit || []).indexOf(x) >= 0; }
  /* complete emblemen: vorm, vulling, de naam erin en een groot symbool als geheel. [naam, vorm, vulling, naam erin, symbool] */
  var EMBLEMEN = [['Leeuw', 'rond', 'effen', 'naamring', 'kopleeuw'], ['Adelaar', 'schild', 'kop', 'lint', 'arend'], ['Wolf', 'spits', 'effen', '', 'kopwolf'], ['Stier', 'rondkroon', 'effen', 'naamring', 'kopstier'],
    ['Uil', 'wapen', 'smal', 'lint', 'kopuil'], ['Hert', 'kroon', 'effen', '', 'kophert'], ['Beer', 'blok', 'rand', '', 'kopbeer'], ['Vos', 'ovaal', 'effen', 'naamring', 'kopvos'],
    ['Burcht', 'burcht', 'effen', '', 'burchttoren'], ['Zeilschip', 'rond', 'effen', 'naamring', 'zeilschip'], ['Sterren', 'schild', 'sterren', '', 'voetbal'], ['Kroon', 'rondkroon', 'ring', '', 'kroon'],
    ['Anker', 'rond', 'effen', 'naamring', 'anker'], ['Bliksem', 'blok', 'effen', 'naamring', 'bliksem'], ['Geblokt', 'wapen', 'blokken', '', 'haan'], ['Chevrons', 'spits', 'chevron', '', 'ster']];
  function embleemPrijs(em){ return (heeft('v:' + em[1]) ? 0 : C.vormPrijs(em[1])) + (heeft('l:' + em[2]) ? 0 : C.uiterlijkPrijs('l:' + em[2])) + (heeft('s:' + em[4]) ? 0 : C.symboolPrijs(em[4])); }
  /* het logo zoals het eruit komt te zien: met de clubnaam en het jaar erin */
  function vormToon(x, v){ return C.vormVol(v || vormMet(x), club.naam, C.vormDelen(club.vorm).jaar || new Date().getFullYear()); }
  function vormMet(x){ return x.extra ? x.vorm + ':' + x.vul + ':' + x.extra : x.vorm + (x.vul !== 'effen' ? ':' + x.vul : ''); }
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
  /* zelf een kleur kiezen: het kleurvenster van het apparaat */
  function kleurKies(veld, naam, kit){ return '<input type="color" class="cb-kleurkies" data-kleur="' + veld + '" value="' + esc(kit[veld]) + '" aria-label="' + naam + ': kies zelf een kleur" title="Kies zelf een kleur">'; }
  function stalen(veld, naam, kit){
    return '<div class="cb-kleurrij"><span>' + naam + '</span><div class="cb-stalen klein">' + kleurKies(veld, naam, kit) + C.KLEUREN.map(function(k){ return '<button type="button" class="cb-staal' + (kit[veld] === k[0] ? ' aan' : '') + '" style="background:' + k[0] + '" data-tk2="' + veld + '" data-w="' + k[0] + '" aria-pressed="' + (kit[veld] === k[0]) + '" aria-label="' + naam + ': ' + k[1] + '" title="' + k[1] + '"></button>'; }).join('') + '</div></div>';
  }
  function kastInhoud(x, kit, k1, k2, lt){
    if (x.tab === 'kleuren') return '<div class="cb-veld"><span>Kies zelf je kleuren</span><div class="cb-eigenkleur">' + [['k1', 'Shirt'], ['k2', 'Tweede kleur'], ['broek', 'Broek'], ['sok', 'Sokken']].map(function(o){
        return '<label>' + kleurKies(o[0], o[1], kit) + '<span>' + o[1] + '</span></label>'; }).join('') + '</div><p class="cb-kleurlet" id="cbKleurLet" role="status"' + (kleurLet(kit) ? '' : ' hidden') + '>' + esc(kleurLet(kit)) + '</p></div>' +
      '<div class="cb-veld"><span>Snel kiezen: een kleurencombinatie</span><div class="cb-patronen cb-presets">' + PRESETS.map(function(pr, i){
        var nieuw = presetKit(kit, pr), aan = ['k1', 'k2', 'broek', 'sok'].every(function(k){ return kit[k] === nieuw[k]; });
        return '<button type="button" class="cb-pat" data-preset="' + i + '" aria-pressed="' + aan + '">' + C.tenueSvg(nieuw, 44, { heel: true }) + '<b>' + pr[0] + '</b></button>'; }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Snel kiezen: de kleuren van een bekende club</span><div class="cb-patronen cb-presets">' + PROFS.map(function(pr, i){
        var nieuw = profKit(kit, pr), aan = ['k1', 'k2', 'broek', 'sok', 'patroon', 'mouw'].every(function(k){ return kit[k] === nieuw[k]; }), prijs = C.patroonPrijs(pr[3]);
        return '<button type="button" class="cb-pat" data-prof="' + i + '" aria-pressed="' + aan + '">' + C.tenueSvg(nieuw, 44, { heel: true }) + '<b>' + pr[0] + '</b>' + (prijs && !heeft('p:' + pr[3]) ? '<small>' + munt(prijs) + '</small>' : '') + '</button>'; }).join('') + '</div></div>' +
      '<details class="cb-meer" id="cbZelfKleur"' + (x.zelf ? ' open' : '') + '><summary>Zelf elk onderdeel kiezen</summary>' + KLEURDELEN.map(function(o){ return stalen(o[0], o[1], kit); }).join('') +
      '<p class="cb-klein" style="margin:0">Kies je mouwen, sokken of kraag niet apart, dan lopen ze mee met je shirtkleuren.</p></details>';
    if (x.tab === 'patroon') return '<div class="cb-patronen">' + C.PATRONEN.map(function(p){ return tegel('data-tk2="patroon" data-w="' + p[0] + '"', kit.patroon === p[0], C.tenueSvg(Object.assign({}, kit, { patroon: p[0] }), 44), p[1], p[2], 'p:' + p[0]); }).join('') + '</div>';
    if (x.tab === 'details') return '<div class="cb-veld"><span>Hals</span><div class="cb-patronen drie">' + C.HALZEN.map(function(h){ return tegel('data-tk2="hals" data-w="' + h[0] + '"', kit.hals === h[0], C.tenueSvg(Object.assign({}, kit, { hals: h[0], patroon: 'effen' }), 44), h[1], h[2], 'h:' + h[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Letters van rugnummer en rugnaam</span><div class="cb-patronen drie">' + C.NRSTIJLEN.map(function(n){ return tegel('data-tk2="nrStijl" data-w="' + n[0] + '"', (kit.nrStijl || 'blok') === n[0], '<svg viewBox="0 0 60 40" width="60" height="40" aria-hidden="true"><rect width="60" height="40" rx="6" fill="' + kit.k1 + '"/>' + C.nummerSvg(10, 30, 32, 30, C.tenue(Object.assign({}, kit, { nrStijl: n[0] })), C.helderheid(kit.k1) > 0.55 ? '#14224C' : '#FBF6F1') + '</svg>', n[1], n[2], 'n:' + n[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Aanvoerdersband (' + prijsLabel(C.BANDPRIJS, 'a:band') + ')</span><div class="cb-seg"><button type="button" data-tk2="band" data-w="1" aria-pressed="' + !!kit.band + '">Om</button><button type="button" data-tk2="band" data-w="" aria-pressed="' + !kit.band + '">Geen</button></div></div>' +
      (kit.band ? stalen('bandKleur', 'Kleur van de band', kit) : '');
    if (x.tab === 'rug') return '<p class="cb-klein" style="margin:0">De naam en het nummer op de rug van je shirts. Het voorbeeld laat nu de achterkant zien.</p>' +
      '<label class="cb-veld"><span>Rugnaam (hoogstens 10 letters)</span><input id="cbRugNaam" maxlength="10" autocomplete="off" value="' + esc(x.rug.naam) + '" placeholder="bijvoorbeeld DE JONG"></label>' +
      '<label class="cb-veld"><span>Rugnummer (1 tot 99)</span><input id="cbRugNr" type="number" min="1" max="99" inputmode="numeric" value="' + x.rug.nr + '"></label>';
    if (x.tab === 'logo') return '<div class="cb-veld"><span>Kies een compleet embleem</span><div class="cb-emblemen">' + EMBLEMEN.map(function(em, i){
        var prijs = embleemPrijs(em), aan = x.vorm === em[1] && x.vul === em[2] && x.extra === em[3] && x.symbool !== 'letters' && x.logo === em[4];
        return '<button type="button" class="cb-pat" data-embleem="' + i + '" aria-pressed="' + aan + '">' + C.logoSvg(em[4], k1, k2, 64, '', vormToon(x, em[1] + ':' + em[2] + ':' + em[3]), '') + '<b>' + em[0] + '</b><small>' + (prijs ? munt(prijs) : aan || !prijs ? 'gratis' : '') + '</small></button>'; }).join('') + '</div>' +
        '<span class="cb-klein">Bij de helft staat je clubnaam erin, die komt er vanzelf in. Onder Zelf aanpassen zet je de naam aan of uit. De kleuren zijn die van je thuistenue.</span></div>' +
      '<details class="cb-meer" id="cbZelfLogo"' + (x.zelfLogo ? ' open' : '') + '><summary>Zelf aanpassen: vorm, vulling, naam en symbool</summary>' +
      '<div class="cb-veld"><span>Naam in het logo</span><div class="cb-patronen drie">' + C.LOGOEXTRA.map(function(e){ return '<button type="button" class="cb-pat" data-lg="extra" data-w="' + e[0] + '" aria-pressed="' + (x.extra === e[0]) + '">' + C.logoSvg(x.logo, k1, k2, 44, '', vormToon(x, x.vorm + ':' + x.vul + ':' + e[0]), lt) + '<b>' + e[1] + '</b><small>gratis</small></button>'; }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Vorm</span><div class="cb-patronen vier">' + C.LOGOVORMEN.map(function(v){ return tegel('data-lg="vorm" data-w="' + v[0] + '"', x.vorm === v[0], C.logoSvg(x.logo, k1, k2, 32, '', vormToon(x, v[0] + ':' + x.vul + ':' + x.extra), lt), v[1], v[2], 'v:' + v[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Vulling</span><div class="cb-patronen vijf">' + C.LOGOVULLING.map(function(v){ return tegel('data-lg="vul" data-w="' + v[0] + '"', x.vul === v[0], C.logoSvg(x.logo, k1, k2, 32, '', vormToon(x, x.vorm + ':' + v[0] + ':' + x.extra), lt), v[1], v[2], 'l:' + v[0]); }).join('') + '</div></div>' +
      '<div class="cb-veld"><span>Symbool of letters</span><div class="cb-logos">' + Object.keys(C.LOGOS).map(function(l){ var pr = C.symboolPrijs(l), te = pr && !heeft('s:' + l); return '<button type="button" data-lg="logo" data-w="' + l + '" aria-pressed="' + (x.symbool === 'symbool' && l === x.logo) + '" aria-label="' + C.LOGOS[l].naam + (te ? ', ' + pr + ' munten' : '') + '" title="' + C.LOGOS[l].naam + (te ? ' · ' + pr + ' munten' : '') + '">' + C.logoSvg(l, k1, k2, 30, '', 'rond') + (te ? '<i class="cb-prijsje">' + pr + '</i>' : '') + '</button>'; }).join('') +
        '<button type="button" data-lg="letters" data-w="1" aria-pressed="' + (x.symbool === 'letters') + '" aria-label="Letters" title="Letters"><b style="color:var(--ink);font-size:.8rem">ABC</b></button></div></div>' +
      (x.symbool === 'letters' ? '<label class="cb-veld"><span>Letters (hoogstens drie)</span><input id="cbLetters" maxlength="3" autocomplete="off" value="' + esc(x.letters) + '" placeholder="bijvoorbeeld FCV"></label>' : '') + '</details>';
    var kanNaam = !club.naamVast && (club.naamKan || 0) <= nu();
    return '<div class="cb-veld"><span>Naam van je club</span><div class="cb-naamrij"><input id="cbClubNaam" maxlength="24" autocomplete="off" value="' + esc(club.naam) + '"' + (kanNaam ? '' : ' disabled') + '>' +
        '<button type="button" class="cb-knop cb-oker cb-smal" id="cbClubNaamBewaar"' + (kanNaam ? '' : ' disabled') + '>Naam wijzigen</button></div>' +
        '<span class="cb-klein">' + (club.naamVast ? 'Je docent heeft je clubnaam vastgezet.' : kanNaam ? 'Je kunt je clubnaam een keer per maand veranderen.' : 'Je hebt je clubnaam onlangs veranderd. Dat kan weer vanaf ' + tijdTekst(club.naamKan).replace(/ om .*/, '') + '.') + '</span></div>' +
      '<label class="cb-veld"><span>Naam van je stadion</span><input id="cbStadionNaam" maxlength="28" autocomplete="off" value="' + esc(x.stadionNaam) + '" placeholder="bijvoorbeeld Het Valkennest"></label>' +
      '<p class="cb-klein" style="margin:0">Je stadion in het clubhuis krijgt de kleuren van je thuisshirt.</p>' +
      '<label class="cb-veld"><span>Sponsor op je shirts (' + (heeft('b:sponsor') ? 'gekocht' : munt(C.SPONSORPRIJS) + ' munten, een keer') + ')</span><input id="cbSponsor" maxlength="14" autocomplete="off" value="' + esc(x.sponsor) + '" placeholder="bijvoorbeeld Bakkerij Jan"></label>' +
      '<p class="cb-klein" style="margin:0">Verzin zelf een sponsor, zoals een bakker of garage uit je dorp. Laat het leeg voor geen sponsor.</p>';
  }
  /* het golfje van een goaltune: hoe hard hij klinkt over de tijd, uit geluid.js. Een tweede, gekleurde laag loopt mee als hij speelt. */
  var GOLVEN = {};
  function golfVan(id){ if (!(id in GOLVEN)) GOLVEN[id] = window.GELUID && GELUID.golf ? GELUID.golf('tune-' + id, 40) : null; return GOLVEN[id]; }
  function golfSvg(id){
    var g = golfVan(id); if (!g) return '';
    var balk = g.w.map(function(w, i){ var h = Math.max(2, Math.round(w * 20)); return '<rect x="' + (i * 3) + '" y="' + (11 - h / 2) + '" width="2" height="' + h + '" rx="1"/>'; }).join('');
    var svg = '<svg viewBox="0 0 120 22" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + balk + '</svg>';
    return '<span class="cb-golf" style="--duur:' + g.lengte.toFixed(2) + 's">' + svg + '<span class="cb-golfvol">' + svg + '</span></span>';
  }
  /* goaltune: een deuntje als je club scoort, in de herhaling (met geluid aan) */
  function tuneKaart(){
    var nu1 = club.goaltune || '', heb = function(id){ return (club.bezit || []).indexOf('tune:' + id) >= 0; };
    return '<section class="cb-kaart cb-tunes" aria-label="Goaltune"><div class="cb-rij"><div><span class="cb-hand">als je scoort</span><h2>Goaltune</h2></div><span class="cb-klein">' + munt(R.tunePrijs) + ' munten per tune, daarna altijd te kiezen</span></div>' +
      '<p class="cb-klein">Je hoort je goaltune in de herhaling als jouw club scoort, als het geluid aanstaat.</p><ul class="cb-tunelijst">' +
      C.TUNES.map(function(x){ var aan = nu1 === x[0], h = heb(x[0]);
        return '<li class="' + (aan ? 'aan' : '') + '" data-tuneli="' + x[0] + '"><button type="button" class="cb-tuneplay" data-tuneluister="' + x[0] + '" aria-label="Luister naar ' + esc(x[1]) + '">&#9654;</button><span class="cb-tunenaam"><b>' + esc(x[1]) + '</b>' + golfSvg(x[0]) + '</span>' +
          (aan ? '<span class="cb-tunegekozen">jouw goaltune</span>' : '<button type="button" class="cb-knop ' + (h ? 'cb-rand' : 'cb-oker') + ' cb-smal" data-tune="' + x[0] + '"' + (!h && club.munten < R.tunePrijs ? ' disabled title="Niet genoeg munten"' : '') + '>' + (h ? 'Kiezen' : 'Kopen · ' + munt(R.tunePrijs)) + '</button>') + '</li>'; }).join('') +
      '</ul>' + (nu1 ? '<button type="button" class="cb-link" data-tune="">Geen goaltune</button>' : '') + '</section>';
  }
  document.addEventListener('click', function(e){
    var l = e.target.closest('[data-tuneluister]');
    if (l){
      if (!window.GELUID) return;
      var li = l.closest('[data-tuneli]'); if (li && li.classList.contains('speelt')) return;
      if (!GELUID.aan()) GELUID.zetAan(true);
      GELUID.speel('tune-' + l.getAttribute('data-tuneluister'));
      if (li){ var gv = golfVan(l.getAttribute('data-tuneluister')); li.classList.add('speelt'); l.setAttribute('aria-pressed', 'true'); setTimeout(function(){ li.classList.remove('speelt'); l.removeAttribute('aria-pressed'); }, ((gv && gv.lengte) || 6) * 1000); }
      return;
    }
    var b = e.target.closest('[data-tune]'); if (!b || b.disabled) return;
    b.disabled = true;
    api('/goaltune', { id: b.getAttribute('data-tune') }).then(function(j){ if (j.club){ club = j.club; tekenBalk(); tekenClub(); } else { melding(j.fout || 'Dat lukte niet.'); b.disabled = false; } });
  });
  /* alleen het voorbeeld opnieuw tekenen: tijdens het slepen in het kleurvenster mag de rest niet verspringen */
  /* twee kleuren die te veel op elkaar lijken: strepen, het logo of het rugnummer vallen dan weg */
  function kleurLet(kit){
    if (C.kleurAfstand(kit.k1, kit.k2) < 0.13) return 'Let op: je shirt en je tweede kleur lijken veel op elkaar. Strepen, banen en je logo zie je dan bijna niet.';
    if (C.kleurAfstand(kit.k1, kit.broek) < 0.05 && C.kleurAfstand(kit.k1, kit.sok) < 0.05) return 'Tip: shirt, broek en sokken hebben dezelfde kleur. Met een andere broek of andere sokken valt je tenue meer op.';
    return '';
  }
  function tenueVoorbeeld(){
    var x = tenue, kit = x.tenues[x.kit], k1 = x.tenues.thuis.k1, k2 = x.tenues.thuis.k2, lt = x.symbool === 'letters' ? x.letters : '';
    var achter = x.zijde === 'achter' || x.tab === 'rug', nr = x.kit === 'keeper' ? 1 : x.rug.nr;
    var lgNu = { logo: x.logo, k1: k1, k2: k2, vorm: vormToon(x), letters: lt };
    var groot = C.tenueSvg(kit, 210, { heel: true, achter: achter, nr: nr, logo: lgNu, sterren: (club.bekers || []).filter(function(x){ return !x.plek; }).length, sponsor: x.sponsor, rug: { naam: x.rug.naam, nr: nr }, label: (achter ? 'Achterkant' : 'Voorkant') + ' van je ' + x.kit + 'tenue' });
    var kleintjes = KITS.map(function(k){ return '<button type="button" class="cb-kit" data-kit="' + k[0] + '" aria-pressed="' + (k[0] === x.kit) + '">' + C.tenueSvg(x.tenues[k[0]], 46, { nr: k[0] === 'keeper' ? 1 : x.rug.nr, logo: lgNu }) + '<b>' + k[1] + '</b></button>'; }).join('');
    var pop = $('cb-club').querySelector('.cb-pop>svg'), kits = $('cb-club').querySelector('.cb-kits');
    if (pop) pop.outerHTML = groot;
    if (kits) kits.innerHTML = kleintjes;
    var let_ = $('cbKleurLet'); if (let_){ var lt2 = kleurLet(kit); let_.textContent = lt2; let_.hidden = !lt2; }
  }
  function tekenClub(){
    if (!tenue){
      var dl = C.vormDelen(club.vorm);
      tenue = { tenues: JSON.parse(JSON.stringify(club.tenues)), logo: club.logo, vorm: dl.vorm, vul: dl.vul, extra: dl.extra, letters: club.letters || '', stadionNaam: club.stadionNaam || '', sponsor: club.sponsor || '', rug: C.rugOk(club.rug), kit: 'thuis', zijde: 'voor', tab: 'kleuren', symbool: club.letters ? 'letters' : 'symbool' };
    }
    var x = tenue, kit = x.tenues[x.kit], kosten = tenueKosten(x), k1 = x.tenues.thuis.k1, k2 = x.tenues.thuis.k2, lt = x.symbool === 'letters' ? x.letters : '';
    var achter = x.zijde === 'achter' || x.tab === 'rug', nr = x.kit === 'keeper' ? 1 : x.rug.nr;
    var lgNu = { logo: x.logo, k1: k1, k2: k2, vorm: vormToon(x), letters: lt };
    var groot = C.tenueSvg(kit, 210, { heel: true, achter: achter, nr: nr, logo: lgNu, sterren: (club.bekers || []).filter(function(x){ return !x.plek; }).length, sponsor: x.sponsor, rug: { naam: x.rug.naam, nr: nr }, label: (achter ? 'Achterkant' : 'Voorkant') + ' van je ' + x.kit + 'tenue' });
    var kleintjes = KITS.map(function(k){ return '<button type="button" class="cb-kit" data-kit="' + k[0] + '" aria-pressed="' + (k[0] === x.kit) + '">' + C.tenueSvg(x.tenues[k[0]], 46, { nr: k[0] === 'keeper' ? 1 : x.rug.nr, logo: lgNu }) + '<b>' + k[1] + '</b></button>'; }).join('');
    $('cb-club').innerHTML = '<div class="cb-kast">' +
      '<section class="cb-kaart cb-paspop" aria-label="Voorbeeld"><div class="cb-rij"><h2>' + esc(club.naam) + '</h2>' + C.logoSvg(x.logo, k1, k2, 76, 'Het logo van je club', vormToon(x), lt) + '</div>' +
        '<div class="cb-kits" role="group" aria-label="Welk tenue">' + kleintjes + '</div>' +
        '<div class="cb-pop">' + groot + '<div class="cb-seg cb-zijde" role="group" aria-label="Kant"><button type="button" data-zijde="voor" aria-pressed="' + !achter + '">Voorkant</button><button type="button" data-zijde="achter" aria-pressed="' + achter + '">Achterkant</button></div></div>' +
        '<p class="cb-fout" id="cbTenueFout" hidden></p>' +
        '<div class="cb-rij cb-kastbalk"><span class="cb-klein">' + (kosten ? 'Nieuw gekozen: ' + munt(kosten) + ' munten. Wat je koopt, houd je.' : 'Kleuren zijn gratis. Wat je al kocht, mag je steeds weer kiezen.') + '</span>' +
        '<button type="button" class="cb-knop cb-blauw" id="cbTenueBewaar"' + (kosten > club.munten ? ' disabled title="Niet genoeg munten"' : '') + '>' + (kosten ? 'Kopen en opslaan · ' + munt(kosten) : 'Opslaan') + '</button></div></section>' +
      '<section class="cb-kaart cb-kiezer" aria-label="Kiezen"><div class="cb-kasttabs" role="tablist">' + KASTTABS.map(function(tb){ return '<button type="button" role="tab" data-kasttab="' + tb[0] + '" aria-selected="' + (x.tab === tb[0]) + '">' + tb[1] + '</button>'; }).join('') + '</div>' +
        '<div class="cb-kastvak"><h3>' + (['logo', 'club', 'rug'].indexOf(x.tab) >= 0 ? KASTTABS.filter(function(tb){ return tb[0] === x.tab; })[0][1] : KITS.filter(function(k){ return k[0] === x.kit; })[0][1] + 'tenue · ' + KASTTABS.filter(function(tb){ return tb[0] === x.tab; })[0][1].toLowerCase()) + '</h3>' + kastInhoud(x, kit, k1, k2, lt) + '</div></section></div>';
    if (C.TUNES.length) $('cb-club').insertAdjacentHTML('beforeend', tuneKaart());
    /* tekstvelden: het voorbeeld loopt mee; de cursor blijft staan */
    [['cbLetters', function(v){ tenue.letters = C.lettersOk(v); }], ['cbSponsor', function(v){ tenue.sponsor = v.slice(0, 14); }], ['cbRugNaam', function(v){ tenue.rug.naam = C.rugOk({ naam: v }).naam; }], ['cbRugNr', function(v){ tenue.rug.nr = C.rugOk({ nr: v }).nr; }], ['cbStadionNaam', function(v){ tenue.stadionNaam = v; }]].forEach(function(v){
      var el = $(v[0]); if (!el) return;
      el.addEventListener('input', function(){ v[1](this.value); if (v[0] === 'cbStadionNaam') return; var pos = this.selectionStart; tekenClub(); var n = $(v[0]); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e){} });
    });
  }
  $('cb-club').addEventListener('toggle', function(e){ if (e.target.id === 'cbZelfKleur' && tenue) tenue.zelf = e.target.open; if (e.target.id === 'cbZelfLogo' && tenue) tenue.zelfLogo = e.target.open; }, true);
  function kleurZet(el){
    var veld = el.getAttribute('data-kleur'), w = String(el.value || '').toUpperCase(), kit = tenue && tenue.tenues[tenue.kit];
    if (!kit || !C.kleurOk(w) || kit[veld] === w) return false;
    var oud = kit[veld]; kit[veld] = w;
    (MEELOPEN[veld] || []).forEach(function(f){ if (kit[f] === oud) kit[f] = w; });
    return true;
  }
  $('cb-club').addEventListener('input', function(e){ if (e.target.matches && e.target.matches('[data-kleur]') && kleurZet(e.target)) tenueVoorbeeld(); });
  $('cb-club').addEventListener('change', function(e){
    if (!e.target.matches || !e.target.matches('[data-kleur]')) return;
    kleurZet(e.target); var veld = e.target.getAttribute('data-kleur'), boven = !!e.target.closest('.cb-eigenkleur');
    tekenClub(); var n = $('cb-club').querySelector((boven ? '.cb-eigenkleur ' : '.cb-kleurrij ') + '[data-kleur="' + veld + '"]'); if (n) n.focus({ preventScroll: true });
  });
  $('cb-club').addEventListener('click', function(e){
    var kb = e.target.closest('[data-kit]'), tk = e.target.closest('[data-tk2]'), lg = e.target.closest('[data-lg]'), tb = e.target.closest('[data-kasttab]'), zj = e.target.closest('[data-zijde]'), sel = '';
    if (kb){ tenue.kit = kb.getAttribute('data-kit'); sel = '[data-kit="' + tenue.kit + '"]'; }
    else if (tb){ tenue.tab = tb.getAttribute('data-kasttab'); if (tenue.tab !== 'rug') tenue.zijde = 'voor'; sel = '[data-kasttab="' + tenue.tab + '"]'; }
    else if (zj){ tenue.zijde = zj.getAttribute('data-zijde'); if (tenue.tab === 'rug' && tenue.zijde === 'voor') tenue.tab = 'kleuren'; sel = '[data-zijde="' + tenue.zijde + '"]'; }
    else if (e.target.closest('[data-preset]')){
      var pr = PRESETS[+e.target.closest('[data-preset]').getAttribute('data-preset')];
      tenue.tenues[tenue.kit] = presetKit(tenue.tenues[tenue.kit], pr); sel = '[data-preset="' + PRESETS.indexOf(pr) + '"]';
    }
    else if (e.target.closest('[data-prof]')){
      var pf = +e.target.closest('[data-prof]').getAttribute('data-prof');
      tenue.tenues[tenue.kit] = profKit(tenue.tenues[tenue.kit], PROFS[pf]); sel = '[data-prof="' + pf + '"]';
    }
    else if (tk){
      var kit = tenue.tenues[tenue.kit], veld = tk.getAttribute('data-tk2'), w = tk.getAttribute('data-w'), oud = kit[veld];
      kit[veld] = veld === 'band' ? !!w : w;
      /* wat dezelfde kleur had, loopt mee: zo blijven mouwen, sokken en boordjes bij het shirt passen */
      (MEELOPEN[veld] || []).forEach(function(f){ if (kit[f] === oud) kit[f] = w; });
      sel = '[data-tk2="' + veld + '"][data-w="' + w + '"]';
    }
    else if (e.target.closest('[data-embleem]')){
      var ei = +e.target.closest('[data-embleem]').getAttribute('data-embleem'), em = EMBLEMEN[ei];
      tenue.vorm = em[1]; tenue.vul = em[2]; tenue.extra = em[3]; tenue.logo = em[4]; tenue.symbool = 'symbool'; sel = '[data-embleem="' + ei + '"]';
    }
    else if (lg){
      var soort = lg.getAttribute('data-lg');
      if (soort === 'vorm') tenue.vorm = lg.getAttribute('data-w');
      else if (soort === 'vul') tenue.vul = lg.getAttribute('data-w');
      else if (soort === 'extra') tenue.extra = lg.getAttribute('data-w');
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
  /* de logovormen voor een nieuwe club: alleen onderdelen die niets kosten */
  var STARTVORMEN = [['schild', 'Schild'], ['rond', 'Rond'], ['rond:effen:naamring', 'Naam in een ring'], ['schild:effen:lint', 'Naam op een lint']];
  function tekenNieuw(){
    var k1 = '#F26749', k2 = '#FBF6F1', lg = 'vogel', vorm = 'rond:effen:naamring';
    $('cbInhoud').hidden = true; $('cbStart').hidden = false;
    function vol(v){ return C.vormVol(v, teken.naam || 'Jouw club', new Date().getFullYear()); }
    function voorbeeld(){ $('cbNieuwTenue').innerHTML = C.shirtSvg(k1, k2, 'strepen', 110, 9) + C.logoSvg(lg, k1, k2, 96, '', vol(vorm)); }
    function stalen(id, k, naam){
      return '<div class="cb-veld"><span>' + naam + '</span><div class="cb-stalen" id="' + id + '"><input type="color" class="cb-kleurkies" value="' + esc(k) + '" aria-label="' + naam + ': kies zelf een kleur" title="Kies zelf een kleur">' +
        C.KLEUREN.map(function(x){ return '<button type="button" class="cb-staal' + (x[0] === k ? ' aan' : '') + '" style="background:' + x[0] + '" data-k="' + x[0] + '" aria-label="' + x[1] + '" aria-pressed="' + (x[0] === k) + '"></button>'; }).join('') + '</div></div>';
    }
    function teken(){
      $('cbStart').innerHTML = '<div class="cb-kaart cb-nieuw"><span class="cb-hand">welkom</span><h2>Start je voetbalclub</h2><p>Je krijgt een selectie van zestien spelers, een klein stadion en een trainingsveld. Met munten uit goed beantwoorde vragen train je je elftal, bouw je uit en koop je spelers. Elke dinsdag, donderdag en zaterdag om 12.00 speelt je club tegen een club uit je divisie. Een oefenwedstrijd kan elke dag.</p>' +
        '<div class="cb-tenue" id="cbNieuwTenue"></div>' +
        '<label class="cb-veld"><span>Naam van je club</span><input id="cbNaam" maxlength="24" autocomplete="off" placeholder="bijvoorbeeld FC Valk" value="' + esc(teken.naam || '') + '"></label>' +
        stalen('cbK1', k1, 'Eerste kleur') + stalen('cbK2', k2, 'Tweede kleur') +
        '<div class="cb-veld"><span>Vorm van je logo</span><div class="cb-logos cb-startvormen" id="cbVorm">' + STARTVORMEN.map(function(v){ return '<button type="button" data-v="' + v[0] + '" aria-pressed="' + (v[0] === vorm) + '">' + C.logoSvg(lg, k1, k2, 64, '', vol(v[0])) + '<b>' + v[1] + '</b></button>'; }).join('') + '</div></div>' +
        '<div class="cb-veld"><span>Symbool</span><div class="cb-logos" id="cbLogo">' + Object.keys(C.LOGOS).map(function(l){ return '<button type="button" data-l="' + l + '" aria-pressed="' + (l === lg) + '" aria-label="' + C.LOGOS[l].naam + '">' + C.logoSvg(l, k1, k2, 30) + '</button>'; }).join('') + '</div></div>' +
        '<p class="cb-klein">Later kies je bij Club nog veel meer: een tenue per onderdeel, complete emblemen en een eigen stadionnaam.</p>' +
        '<p class="cb-fout" id="cbNieuwFout" hidden></p><button type="button" class="cb-knop cb-koraal" id="cbMaak">Start mijn club</button></div>';
      voorbeeld();
      $('cbNaam').addEventListener('input', function(){ teken.naam = this.value; voorbeeld(); });
      $('cbNaam').addEventListener('change', function(){ var st = this.selectionStart; teken(); });
      [['cbK1', function(k){ k1 = k; }], ['cbK2', function(k){ k2 = k; }]].forEach(function(x){
        $(x[0]).onclick = function(e){ var b = e.target.closest('[data-k]'); if (b){ x[1](b.getAttribute('data-k')); teken(); $(x[0]).querySelector('[data-k="' + b.getAttribute('data-k') + '"]').focus(); } };
        var kies = $(x[0]).querySelector('input');
        kies.addEventListener('input', function(){ x[1](this.value); voorbeeld(); });
        kies.addEventListener('change', function(){ x[1](this.value); teken(); });
      });
      $('cbVorm').onclick = function(e){ var b = e.target.closest('[data-v]'); if (b){ vorm = b.getAttribute('data-v'); teken(); $('cbVorm').querySelector('[data-v="' + vorm + '"]').focus(); } };
      $('cbLogo').onclick = function(e){ var b = e.target.closest('[data-l]'); if (b){ lg = b.getAttribute('data-l'); teken(); $('cbLogo').querySelector('[data-l="' + lg + '"]').focus(); } };
      $('cbMaak').onclick = function(){
        var naam = $('cbNaam').value.trim(), f = $('cbNieuwFout');
        if (naam.length < 2){ f.textContent = 'Geef je club een naam van minstens twee letters.'; f.hidden = false; $('cbNaam').focus(); return; }
        if (k1.toLowerCase() === k2.toLowerCase()){ f.textContent = 'Kies twee verschillende kleuren.'; f.hidden = false; return; }
        if (C.kleurAfstand(k1, k2) < 0.13){ f.textContent = 'Je twee kleuren lijken te veel op elkaar: dan zie je de strepen en je logo niet. Kies een lichtere of donkerdere tweede kleur.'; f.hidden = false; return; }
        this.disabled = true;
        api('/start', { naam: naam, k1: k1, k2: k2, logo: lg, vorm: vorm }).then(function(j){ if (j.club){ laad(); } else { f.textContent = j.fout || 'Dat lukte niet.'; f.hidden = false; $('cbMaak').disabled = false; } });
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
  /* ---------- zo werkt het: de munten en de seizoenskalender op een plek (knoppen met data-uitleg) ---------- */
  function uitlegRijen(rijen){ return '<ul class="cb-uitlegrijen">' + rijen.map(function(r){ return '<li><b>' + r[0] + '</b><span>' + r[1] + '</span><em>' + r[2] + '</em></li>'; }).join('') + '</ul>'; }
  function muntenUitleg(){
    var vandaag = Math.min(R.dagMax, club.dag || 0);
    return '<div class="cb-uitlegdag"><div class="cb-rij"><b>Vandaag uit vragen</b><span>' + munt(vandaag) + ' van ' + R.dagMax + '</span></div><div class="cb-meter"><i style="width:' + Math.round(100 * vandaag / R.dagMax) + '%;background:#EA9836"></i></div></div>' +
      '<h3>Verdienen</h3>' + uitlegRijen([
        ['Vragen', 'Per goed antwoord, meer op een hoger niveau. Een goede open vraag levert ' + String(R.openFactor).replace('.', ',') + ' keer zoveel op.', R.perGoed[1] + ' tot ' + R.perGoed[4] + ', hoogstens ' + R.dagMax + ' per dag'],
        ['Aanvulling', 'Haal je op een dag minder dan ' + R.dagMinimum + ' munten, dan vullen we dat de dag erna aan.', 'tot ' + R.dagMinimum],
        ['Zwakke plek', 'Een oefenset van ' + R.zwakSet + ' vragen over een onderwerp dat vaak fout gaat.', 'dubbele munten'],
        ['Weekbonus', 'In een week in ' + R.weekVakken + ' verschillende vakken een vraag goed.', '+' + R.weekBonus],
        ['Leesvraag', 'Een vraag over een verslag in de krant.', '+' + R.leesGoed + ', bovenop je dagmaximum'],
        ['Competitie', 'Winst 120, gelijk 70, verlies 40, plus 10 per goal. Thuis komt de kaartverkoop erbij.', 'thuis nu +' + R.recette(club.stadion)],
        ['Derby', 'Een wedstrijd tegen je aartsrivaal.', '+' + R.derbyBonus + ' bij winst'],
        ['Bekers', 'Elke bekerwedstrijd levert munten op, meer naarmate je verder komt.', 'winnaar +' + R.bekerWinst],
        ['Voorspellen', 'Voorspel de uitslagen van de volgende ronde bij Competitie.', '+' + R.voorspelGoed + ' per goede'],
        ['Verkopen', 'Een speler verkopen als de transfermarkt open is.', Math.round(R.verkoop * 100) + '% van zijn waarde']]) +
      '<h3>Uitgeven</h3>' + uitlegRijen([
        ['Training', 'Een trainingsniveau hoger, voor je hele elftal.', R.training(2).munten + ' tot ' + R.training(10).munten],
        ['Trainingscomplex', 'Hogere training, meer trainingsvelden en meer plekken in je selectie.', R.complex(2).munten + ' tot ' + munt(R.complex(R.complexMax).munten)],
        ['Stadion', 'Meer plaatsen, meer supporters en meer kaartverkoop.', R.stadion(2).munten + ' tot ' + munt(R.stadion(R.stadionMax).munten)],
        ['Academie', 'Stuur een speler ' + R.academieDagen + ' dagen weg en hij komt ' + R.academiePlus + ' beter terug. Een hoger niveau traint betere spelers, tot kwaliteit ' + R.academieTot[R.academieMax] + ', en vanaf niveau 3 twee spelers tegelijk.', R.academiePrijs + ' per speler, uitbouwen ' + R.academie(2).munten + ' tot ' + munt(R.academie(R.academieMax).munten)],
        ['Medische staf', 'Je spelers herstellen sneller hun fitheid, tot ' + Math.round((R.medischHerstel[R.medischMax] - 1) * 100) + '% sneller.', R.medisch(2).munten + ' tot ' + munt(R.medisch(R.medischMax).munten)],
        ['Spelers', 'Van de transfermarkt, op een veiling of de legende van de dag.', 'wisselt'],
        ['Scout', 'Een rapport over je volgende tegenstander.', R.scoutPrijs + ' per rapport'],
        ['Tenue en logo', 'Kleuren zijn gratis. Patronen, symbolen en een sponsor koop je een keer.', '60 tot 150']]) +
      '<p class="cb-tipregel">Een goed antwoord doet meer dan munten: het haalt ook ' + R.versnelPer[1] + ' tot ' + R.versnelPer[4] + ' minuten van je training of bouw af.</p>';
  }
  /* de komende momenten van het seizoen, op datum */
  function seizoenUitleg(){
    var l = liga || {}, rij = [], t0 = nu();
    function zet(t, wat, uitleg){ if (t && t > t0) rij.push([t, wat, uitleg || '']); }
    /* is de volgende wedstrijd een bekerwedstrijd, dan staat de competitie in tegenComp */
    var tg = l.tegen && l.tegen.beker ? l.tegenComp : l.tegen;
    if (!l.vakantie || tg) zet(l.volgende || C.volgendeWedstrijd(t0), 'Competitie, ronde ' + Math.min(rondes(), (l.ronde || 0) + 1), tg ? (tg.vrij ? 'vrij, je speelt vriendschappelijk' : (tg.thuis ? 'thuis tegen ' : 'uit bij ') + esc(tg.naam)) : '');
    if (l.daarna) zet(C.daarna(t0), 'Competitie, ronde ' + Math.min(rondes(), (l.ronde || 0) + 2), l.daarna.vrij ? 'vrij' : (l.daarna.thuis ? 'thuis tegen ' : 'uit bij ') + esc(l.daarna.naam));
    var b = l.beker;
    if (b && !b.klaar && b.volgende) zet(b.volgende, 'Klassenbeker', b.ik && b.ik.tegen ? (b.ik.thuis ? 'thuis tegen ' : 'uit bij ') + esc(b.ik.tegen.naam) : b.ik && b.ik.uit ? 'jij ligt eruit' : 'de volgende ronde');
    var vn = l.venster || {};
    if (l.open && vn.dicht) zet(vn.dicht, 'Transfermarkt gaat dicht', 'daarna geen spelers kopen of verkopen');
    if (!l.open && vn.opent) zet(vn.opent, 'Transfermarkt gaat open', vn.opentExtra ? 'een extra transferdag' : 'met nieuwe spelers');
    var ks = kerstStraks();
    if (ks && !l.kerst){ zet(ks.loting, 'Loting Kerstbeker', 'iedereen die dan een club heeft, doet mee'); zet(ks.dagen[0], 'Kerstbeker begint', 'de competitie ligt dan stil'); }
    if (l.kerst && !l.kerst.klaar && l.kerst.volgende) zet(l.kerst.volgende, 'Kerstbeker', 'de volgende ronde');
    /* het einde van het seizoen: zoveel speeldagen verder */
    var over = rondes() - (l.ronde || 0), eind = l.volgende || C.volgendeWedstrijd(t0);
    for (var i = 1; i < over && i < 60; i++) eind = C.volgendeWedstrijd(eind + 60000);
    if (over > 0) zet(eind, 'Laatste speelronde', 'daarna promotie, degradatie en de play-offs');
    rij.sort(function(a, c){ return a[0] - c[0]; });
    var gespeeld = Math.min(l.ronde || 0, rondes());
    return '<div class="cb-uitlegdag"><div class="cb-rij"><b>Seizoen ' + (l.seizoen || 1) + ', ' + esc(C.divNaam(club.div || 1)) + '</b><span>' + gespeeld + ' van ' + rondes() + ' rondes gespeeld</span></div><div class="cb-meter"><i style="width:' + Math.round(100 * gespeeld / Math.max(1, rondes())) + '%;background:#F26749"></i></div></div>' +
      '<h3>Wat komt er</h3><ol class="cb-kalender">' + rij.slice(0, 8).map(function(r){ return '<li><span class="wanneer"><b>' + dagKort(r[0]) + '</b>' + uurTekst(r[0]) + '</span><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span><span class="cb-klein">over ' + duur(r[0] - t0) + '</span></li>'; }).join('') + '</ol>' +
      '<h3>Het ritme</h3>' + uitlegRijen([
        ['Competitie', 'Dinsdag, donderdag en zaterdag om 12.00. Na het seizoen gaan de beste ' + R.promotie + ' een divisie omhoog en de laatste ' + R.promotie + ' omlaag.', rondes() + ' rondes'],
        ['Klassenbeker', 'Alle clubs uit alle divisies. Wie verliest, ligt eruit.', 'vrijdag 12.00'],
        ['Underdog', 'Win of speel gelijk tegen een ploeg die minstens ' + R.underdogVanaf + ' punten sterker is: extra munten, en bij winst extra supporters.', 'tot ' + R.underdogMax + ' munten'],
        ['Inhaalregeling', 'Is je elf ' + R.achterstand + ' punten of meer zwakker dan het gemiddelde van je klasgenoten, dan krijg je ' + Math.round(R.marktKorting * 100) + '% korting op de markt en groeit je zwakste basisspeler door goede antwoorden.', 'elke ' + R.inhaalPer + ' goed'],
        ['Transfermarkt', 'Open aan het begin van het seizoen tot en met ronde ' + R.transferTot + ', en halverwege het seizoen ' + R.middenRondes + ' speelrondes.', 'elke dag nieuwe spelers'],
        ['Kerstbeker', 'In de kerstvakantie ligt de competitie stil en speelt iedereen in poules.', 'met loting']]);
  }
  function toonUitleg(wat){
    var oud = $('cbUitlegVenster'); if (oud){ if (oud.open) oud.close(); oud.remove(); }
    var d = document.createElement('dialog');
    d.id = 'cbUitlegVenster'; d.className = 'cb-update cb-uitlegvenster'; d.setAttribute('aria-labelledby', 'cbUitlegKop');
    function teken(){
      d.innerHTML = '<div class="cb-rij"><h2 id="cbUitlegKop">Zo werkt Clubbaas</h2><button type="button" class="cb-knop cb-rand cb-smal" data-uitlegdicht="1">Sluiten</button></div>' +
        '<div class="cb-kasttabs" role="tablist"><button type="button" role="tab" data-uitlegtab="munten" aria-selected="' + (wat === 'munten') + '">Munten</button><button type="button" role="tab" data-uitlegtab="seizoen" aria-selected="' + (wat === 'seizoen') + '">Seizoen</button><button type="button" class="cb-link" data-rondleiding="1" data-uitlegdicht="1">rondleiding</button><button type="button" class="cb-link" data-updates="1" data-uitlegdicht="1">updates</button></div>' +
        '<div class="cb-uitleginhoud">' + (wat === 'seizoen' ? seizoenUitleg() : muntenUitleg()) + '</div>';
    }
    teken();
    document.body.appendChild(d);
    d.addEventListener('click', function(e){
      var t = e.target.closest('[data-uitlegtab]');
      if (t){ wat = t.getAttribute('data-uitlegtab'); teken(); var n = d.querySelector('[data-uitlegtab="' + wat + '"]'); if (n) n.focus(); return; }
      if (e.target.closest('[data-uitlegdicht]') || e.target === d){ d.close(); d.remove(); }
    });
    d.addEventListener('cancel', function(){ setTimeout(function(){ d.remove(); }, 0); });
    d.showModal();
    var f = d.querySelector('[data-uitlegtab="' + wat + '"]'); if (f) f.focus({ preventScroll: true });
  }
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-uitleg]'); if (b && club) toonUitleg(b.getAttribute('data-uitleg')); if (e.target.closest('[data-updates]')) setTimeout(function(){ watIsNieuw(true); }, 0); });
  /* ---------- de rondleiding: langs de vijf plekken en de knop met uitleg (opnieuw via "rondleiding") ---------- */
  var RONDE = [['[data-g="huis"]', 'Je clubhuis', 'Bovenaan staat wat je nu het beste kunt doen. Hier train je je elftal en bouw je je stadion en trainingscomplex uit.'],
    ['[data-g="vragen"]', 'Vragen', 'Beantwoord vragen om munten te verdienen: tot ' + R.dagMax + ' per dag. Elk goed antwoord maakt ook je training of bouw sneller klaar.'],
    ['[data-g="team"]', 'Team', 'Kies je opstelling, formatie en tactiek, en koop of verkoop spelers als de transfermarkt open is.'],
    ['[data-g="competitie"]', 'Competitie', 'De stand, je wedstrijden terugkijken en de beker. Op dinsdag, donderdag en zaterdag om 12.00 speelt je club.'],
    ['[data-g="vereniging"]', 'Club', 'De krant met leesvragen, je erelijst, en je tenue en logo.'],
    ['.cb-hulpknop', 'Zo werkt het', 'Hier zie je hoe je munten verdient en wat er dit seizoen nog komt. Een rood label bij een tab vertelt waar iets te doen is.']];
  function rondleiding(){
    var i = 0, el = document.createElement('div');
    el.className = 'cb-ronde'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Rondleiding');
    document.body.appendChild(el);
    function uit(){ document.querySelectorAll('.cb-uitgelicht').forEach(function(b){ b.classList.remove('cb-uitgelicht'); }); }
    function klaar(){ el.remove(); uit(); ls('cb-rondleiding', '1'); }
    function stap(){
      var r = RONDE[i], doel = document.querySelector(r[0]);
      uit(); if (doel){ doel.classList.add('cb-uitgelicht'); doel.scrollIntoView({ block: 'nearest', inline: 'center' }); }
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
  var KERSTEIND = Date.UTC(2026, 11, 18, 23, 0, 0);
  var UPDATE = { id: 'v672', titel: 'Je tenue in elke kleur', punten: [
    ['🎁', 'Elke dag een kerstcadeau', 'Van maandag 14 tot en met vrijdag 18 december ligt er elke dag een cadeau voor je club. Het komt in beeld als je Clubbaas opent. Wat erin zit, is een verrassing tot je het uitpakt. Uitpakken kan alleen op de dag zelf, dus kom elke dag even langs.', KERSTEIND],
    ['🎨', 'Kies elke kleur', 'Bij Club, Tenue en logo kies je nu zelf elke kleur voor je shirt, broek en sokken. Tik op een van de vier rondjes bovenaan en kies je kleur. De vaste kleuren staan er nog als snelle keuze.'],
    ['👕', 'De kleuren van een bekende club', 'Wil je spelen in de kleuren van een bekende club? Bij Tenue staan zeventien snelle keuzes, van Nederlandse clubs tot grote Europese clubs. Een paar gebruiken een patroon dat munten kost.'],
    ['📰', 'Meer in de krant', 'Een stunt staat nu groot vooraan in de krant. Er zijn ook nieuwe rubrieken: de ziekenboeg, het talent van de week, wie in vorm is, de titelstrijd en records.'],
    ['🏆', 'De kampioen wordt gehuldigd', 'Word je kampioen, dan staat je topscorer aan het eind van het seizoen op het podium met de gouden kampioensschaal en het logo van je club.'],
    ['📱', 'Beter op je telefoon', 'De stand, de tabs en het tenuescherm passen beter op een telefoon. Kleine knoppen zijn makkelijker te raken.']
  ].filter(function(p){ return !p[3] || nu() < p[3]; }) };
  /* eerdere updates: terug te lezen onderaan het updatevenster en via Zo werkt het */
  var EERDER = [
    { titel: 'De herhaling is mooier', datum: '12 december', punten: [
    ['🎥', 'De camera kijkt mee', 'In de herhaling van je wedstrijd volgt de camera het spel van dichterbij. Bij een kans schuift hij in, en een goal zie je daarna nog een keer in slow motion.'],
    ['🟨', 'Een scheidsrechter op het veld', 'Er loopt nu een scheidsrechter mee. Bij een overtreding of een kaart loopt hij ernaartoe en fluit hij.'],
    ['⚽', 'Nieuwe momenten', 'Je ziet nu ook overtredingen met een vrije trap, lange ballen met een kopduel en een spelverlegging naar de andere kant. De uitslag blijft dezelfde.'],
    ['✏️', 'Betere vragen', 'Bij 170 vragen zijn de foute antwoorden herschreven: je kunt het goede antwoord niet meer raden aan de lengte. Klokkijken heeft nu veel meer verschillende klokken.']
    ] },
    { titel: 'Slimmer oefenen', datum: '12 december', punten: [
    ['🗺️', 'Topografie en onderdelen kiezen', 'Bij Vragen kies je nu zelf een onderdeel, zoals breuken of een tijdvak. Er is een nieuw vak Topografie: Nederland, Europa, Afrika en de wereld. Een plek licht op de kaart op en jij zegt welke het is.'],
    ['🎯', 'Kies je weekdoel', 'Kies bij Vragen een vak. Geef daarin deze week 15 goede antwoorden en je krijgt 120 munten, bovenop wat je per dag kunt verdienen.'],
    ['🔁', 'Fout gehad? Hij komt terug', 'Een vraag die fout ging, komt later nog een keer. Heb je hem dan goed, dan levert hij anderhalf keer zoveel munten op.'],
    ['⌨️', 'Eerlijker nakijken', '0,25kg en 0,25 kg tellen allebei goed, net als 13.30 en 13:30. Onder het invulveld staat nu hoe je het antwoord typt.'],
    ['⚔️', 'De Derbybeker', 'Wie de laatste derby tegen de aartsrivaal won, heeft de Derbybeker. Pak je hem af, dan krijg je 50 munten. In het clubhuis zie je de laatste derby\'s.'],
    ['🏆', 'Een feestelijk einde van het seizoen', 'Het seizoensoverzicht opent nu met een podium: de beker voor de kampioen en confetti bij een promotie.']
  ] },
    { titel: 'Transfers tussen divisies', datum: '12 december', punten: [
    ['🔁', 'Transfers tussen divisies', 'Bij Transfers kies je nu ook een andere divisie en kun je daar een speler kopen of huren. Er gelden eerlijke regels: de prijs moet bij de waarde van de speler liggen, per week kun je 1 speler halen en 1 speler laten gaan, en een speler uit een hogere divisie mag niet te sterk zijn voor jouw divisie. In de laatste 3 speelrondes kan het niet.'],
    ['🎄', 'Tijdens de Kerstbeker blijft je selectie zoals hij is', 'In de kerstvakantie, zolang de Kerstbeker loopt, kun je geen spelers van andere clubs kopen of huren. Regel het dus voor de vakantie.'],
    ['📅', 'Extra speeldagen', 'Het seizoen is op zaterdag 20 februari klaar, voor de voorjaarsvakantie. Daarvoor kunnen er speeldagen bij komen, op maandag of woensdag om 12.00 uur. Je ziet ze in de kalender.'],
    ['🏟️', 'De intro bij elke wedstrijd', 'De intro speelt nu bij elke wedstrijd die je terugkijkt, ook van andere clubs. Hij past op je telefoon, wordt groot in volledig scherm en is stil. Alleen de Kerstbeker houdt muziek.'],
    ['🧭', 'Een spits is geen middenvelder', 'In een 4-4-2 past op de zijkant van het middenveld een middenvelder of een buitenspeler. Een spits speelt daar 20 procent minder. In een 3-5-2 geldt hetzelfde voor een centrale verdediger op de vleugel.']
  ] },
    { titel: 'Een bericht bij je bod', datum: '12 december', punten: [
    ['💬', 'Een bericht bij je bod', 'Bij een bod op een speler van een klasgenoot kun je nu een kort bericht typen. De andere club kan bij een nee of een tegenbod iets terugzeggen.']
  ] },
    { titel: 'Een intro bij je wedstrijd', datum: '11 december', punten: [
    ['🏟️', 'Een intro bij je wedstrijd', 'Een wedstrijd van je eigen club begint nu met een korte intro: de camera vliegt om het stadion van de thuisclub, duikt naar binnen en laat de opstellingen op het veld zien. Hoe groter het stadion, hoe meer tribunes je ziet. Overslaan kan altijd.'],
    ['🎶', 'Goaltunes zijn weg', 'De goaltunes zijn uit het spel gehaald. Had je er een gekocht, dan heb je de munten teruggekregen.'],
    ['🔄', 'Wie mag invallen?', 'Bij je opstelling, onder Wedstrijd, kies je nu zelf welke spelers gewisseld mogen worden en wie mag invallen.']
  ] },
    { titel: 'De VAR en de loting van de Kerstbeker', datum: '10 december', punten: [
    ['📺', 'De VAR kijkt mee', 'In de herhaling bekijkt de VAR soms een goal, een buitenspelgoal of een strafschop. Je ziet de buitenspellijn en hoort daarna het besluit.'],
    ['🏆', 'De loting met muziek', 'De loting van de Kerstbeker op het digibord begint nu in het donker: het licht gaat uit, twee spots vinden de beker en dan zet het koor in. Als alle poules compleet zijn, klinkt de finale. Zet op het aftelscherm het geluid aan.'],
    ['🛡️', 'Alle clubs in beeld', 'Op het aftelscherm van de Kerstbeker komen nu de clublogo\'s van alle clubs uit alle divisies voorbij, niet alleen die van één divisie.']
  ] },
    { titel: 'Wedstrijden rekenen slimmer', datum: '10 december', punten: [
    ['🥵', 'Moe tijdens de wedstrijd', 'Spelers worden nu tijdens de wedstrijd moe, het meest in het laatste halfuur. Met hoge druk of een snel tempo gaat dat sneller. Een invaller is vers: kies bij je tactiek een wisselbeleid en zorg voor een goede bank.'],
    ['🎯', 'Grote en kleine kansen', 'Niet elk schot is even gevaarlijk. In het verslag zie je de grote kansen, en bij de cijfers staan de verwachte goals: zoveel goals maak je gemiddeld met jouw kansen.'],
    ['🧱', 'Verdedigers blokken schoten', 'Een goede verdediging blokt meer schoten. De keeper blijft belangrijk, maar je verdedigers tellen nu zwaarder mee dan eerst.'],
    ['⏰', 'Spanning in de slotfase', 'Wie in de laatste tien minuten achter staat, gooit alles naar voren. Dat geeft meer kansen, maar ook ruimte voor de tegenstander.'],
    ['📈', 'Vorm telt mee', 'In de competitie tellen je laatste drie wedstrijden een klein beetje mee: elke zege maakt je ploeg 1% sterker, elke nederlaag 1% zwakker.'],
    ['💡', 'Waarom deze uitslag?', 'Onder elke nieuwe wedstrijd staat in een zin waar het op aankwam: wie de betere kansen kreeg en of dat ook de uitslag werd.']
    ] },
    { titel: 'De academie en een krant met rubrieken', datum: '8 december', punten: [
    ['🎓', 'De academie', 'In je clubhuis staat nu een academie. Stuur er een speler heen: hij is ' + R.academieDagen + ' dagen niet beschikbaar en komt ' + R.academiePlus + ' beter terug. Dat kost ' + R.academiePrijs + ' munten. Er kan een speler tegelijk heen, vanaf niveau 3 twee.'],
    ['🏗️', 'Academie uitbouwen', 'Met niveau 1 train je spelers tot kwaliteit ' + R.academieTot[1] + '. Bouw je academie uit en je kunt ook betere spelers sturen, tot kwaliteit ' + R.academieTot[R.academieMax] + '.'],
    ['🗞️', 'Krant met rubrieken', 'Bovenaan de krant kies je een rubriek. De speler, het elftal en de grafiek van de week staan altijd op de voorpagina, zodat je ze niet hoeft te zoeken.'],
    ['🏆', 'Loting van de Kerstbeker', 'De loting is spannender: je ziet eerst uit welke divisie een club komt en hoe hij ervoor staat, daarna pas de naam en de poule.']
    ] },
    { titel: 'Kijken als in het stadion', datum: '7 december', punten: [
    ['📋', 'Opstellingen en cijfers', 'Voor de aftrap zie je beide opstellingen. Na het eindsignaal komt de man van de wedstrijd in beeld, en naast het veld staan de cijfers van alle spelers.'],
    ['⚽', 'Nieuwe momenten', 'Een een-tweetje, een steekpass, een schot van afstand, een verdediger die een schot blokt en een scrimmage voor het doel. Spelers komen rustiger op gang en remmen af.'],
    ['👆', 'Spring naar een moment', 'Klik in het verslag op een regel en je ziet dat moment terug. In de krant staat bij een goal de knop Bekijk deze goal.'],
    ['⌨️', 'Sneller bedienen', 'Onder de scorebalk staat wie er scoorde. Spatie is pauze, de pijltjes spoelen en F is volledig scherm. De overige knoppen staan onder Meer.']
    ] },
    { titel: 'De herhaling als op tv', datum: '7 december', punten: [
    ['📺', 'Kijken als op tv', 'In de herhaling zie je nu een scorebalk met een lopende klok, en onderin staat commentaar bij wat er gebeurt. Een goal zie je nog een keer vertraagd, met een gele lijn langs het schot.'],
    ['⏱️', 'Samenvatting', 'Weinig tijd? Klik onder het veld op Samenvatting. Dan zie je in ongeveer een minuut alle goals en de mooiste momenten.'],
    ['⚽', 'Echter voetbal', 'Spelers lopen zich vrij, dekken hun man en geven vaker een korte pass. Soms gaat iemand met een actie langs zijn tegenstander.'],
    ['📊', 'Cijfers in de rust', 'Bij de rust en na het eindsignaal komt er een bord in beeld met de stand, het balbezit, de schoten en de kaarten.']
    ] },
    { titel: 'Iedereen kan meedoen', datum: '7 december', punten: [
    ['💪', 'Underdogbonus', 'Win of speel gelijk tegen een ploeg die duidelijk sterker is. Dan krijg je extra munten: hoe groter het verschil, hoe meer. Bij winst komen er ook extra supporters.'],
    ['📈', 'Inhaalregeling', 'Is je elf veel zwakker dan die van je klasgenoten? Dan koop je spelers op de transfermarkt met korting, en groeit je zwakste basisspeler door je goede antwoorden.'],
    ['🤝', 'Altijd kopen en huren bij klasgenoten', 'Een speler van een andere club kopen of huren kan nu altijd, ook als de transfermarkt dicht is. Huren kan ook voor de rest van het seizoen.'],
    ['📰', 'Transfernieuws', 'Na de veilingen en na elke koop tussen klasgenoten staat er meteen een artikel in de krant, over de bijzonderste transfer.'],
    ['🛒', 'Markt halverwege langer open', 'Halverwege het seizoen is de transfermarkt nu ' + R.middenRondes + ' speelrondes open.']
    ] },
    { titel: 'Nieuw in de krant', datum: '6 december', punten: [
    ['🗞️', 'Een nieuwe voorpagina', 'Bovenaan de krant staat nu Deze week in 30 seconden: de drie belangrijkste dingen van de ronde in een paar zinnen. Elke krant heeft een editienummer.'],
    ['✏️', 'Cartoon van de week', 'Elke ronde tekent de krant het gekste moment: een gemiste strafschop, een rode kaart, een winnende goal in de laatste minuten of een grote uitslag.'],
    ['📊', 'Grafiek van de week', 'Elke ronde een andere grafiek: wie schoot het best raak, wie steeg en zakte in de stand, en hoe sterk elke aanval en verdediging is. Met een grafiekvraag voor extra munten.'],
    ['📖', 'Moeilijke woorden', 'Woorden met een stippellijn eronder kun je aantikken. Je ziet dan wat ze betekenen, zoals doelsaldo, degradatie of balbezit.'],
    ['🔊', 'Voorlezen', 'Bij elk artikel staat een knop Lees voor. De computer leest het artikel dan hardop voor.'],
    ['🗂️', 'Eerdere kranten', 'Met Eerdere kranten blader je terug naar de krant van vorige speelrondes.']
    ] },
    { titel: 'Seizoensdoel en seizoensoverzicht', datum: '6 december', punten: [
    ['🎯', 'Seizoensdoel', 'Kies in je clubhuis wat je dit seizoen wilt bereiken: kampioen, bij de bovenste twee, in de bovenste helft of handhaven. Een strook laat zien waar je staat en waar je doel ligt. Haal je het, dan krijg je munten. Kiezen kan tot en met speelronde ' + R.doelTot + '.'],
    ['📜', 'Seizoensoverzicht', 'Na het seizoen zie je je eindplek, punten, doelpunten, topscorer, grootste zege en duurste aankoop, vergeleken met vorig seizoen. Bij de clubgeschiedenis kun je het terugzien.'],
    ['⚡', 'Snel je opstelling kiezen', 'Heb je opstellingen bewaard, dan kies je ze nu ook in je clubhuis bij je volgende wedstrijd. Eén klik en hij staat klaar.'],
    ['🎶', 'Goaltunes met golfje', 'Bij elke goaltune zie je een golfje van het geluid. Als je luistert, loopt het mee.']
    ] },
    { titel: 'Gemiddelden, vorm en bewaarde opstellingen', datum: '6 december', punten: [
    ['📈', 'Gemiddelde van je spelers', 'Bij je opstelling zie je de gemiddelde kwaliteit van je basis, per linie en van je hele selectie. Staat er iemand in die niet kan spelen, dan zie je ook het gemiddelde zonder hem.'],
    ['🆚', 'Hoe sterk is de tegenstander?', 'Stuur je een scout, dan schat hij hoe sterk de volgende club is. Hoe beter je scout, hoe preciezer de schatting.'],
    ['🔁', 'Wie kan er beter staan?', 'Klik een speler aan en je ziet wie er ook op die plek kan staan, met kwaliteit, fitheid en het verschil. Met een klik wissel je. Je assistent waarschuwt ook als een linie veel zwakker is dan de rest.'],
    ['💾', 'Opstellingen bewaren', 'Bewaar tot drie opstellingen met een eigen naam, bijvoorbeeld Thuis sterk. Met een klik zet je er een neer, met formatie, basis en tactiek.'],
    ['🔥', 'Vorm', 'Je laatste vijf uitslagen staan bij je opstelling, met een lijntje dat laat zien hoe sterk je basis per wedstrijd was.']
    ] },
    { titel: 'Tactiek uitgelegd en langere goaltunes', datum: '5 december', punten: [
    ['🧭', 'Kies een plan', 'Bij je opstelling staan nu kant-en-klare plannen: In balans, Bus parkeren, Counteren, Balbezit en Vol gas. Eén klik en je tactiek staat goed, met uitleg wanneer het plan werkt. Daarna kun je nog zelf schuiven.'],
    ['📊', 'Wat je tactiek doet', 'Meters laten zien wat je tactiek doet met je kansen, de kansen van de tegenstander, je balbezit, de vermoeidheid en de kaarten. Op het veld schuiven je spelers mee en pijlen laten zien hoe je aanvalt.'],
    ['⚔️', 'Sterk en zwak tegen', 'Bij elke keuze staat waar hij sterk en zwak tegen is. Lange ballen zijn bijvoorbeeld sterk tegen een hoge linie. Heeft je scout een rapport, dan kun je de tip van je assistent in één klik overnemen.'],
    ['🔎', 'Waarom deze uitslag?', 'Na de wedstrijd zie je hoeveel jouw tactiek tegen die van de tegenstander opleverde, in procenten en in schoten.'],
    ['🎶', 'Goaltunes', 'De goaltunes duren langer, met gejuich van de tribune eronder. Er zijn drie nieuwe technotunes: Hoogspanning, Stroomstoot en Neonnacht.']
    ] },
    { titel: 'Blessures, goaltunes en medische staf', datum: '5 december', punten: [
    ['🏥', 'Medische staf', 'In je clubhuis kun je een medische staf inhuren: een fysiotherapeut, een clubarts en uiteindelijk een medisch centrum. Je spelers herstellen sneller hun fitheid en blessures duren korter. Je hebt de staf meteen, zonder bouwtijd.'],
    ['🩹', 'Blessures', 'Na een competitiewedstrijd kan een speler geblesseerd raken. Hij ligt dan een paar dagen uit de roulatie en speelt niet. Spelers die moe zijn, raken vaker geblesseerd. Je ziet het aan een rood kruisje bij de speler.'],
    ['🎵', 'Goaltune', 'Kies bij Club een eigen deuntje voor als jouw club scoort. Je hoort het in de herhaling, als het geluid aanstaat. Luister eerst, en koop daarna de tune die bij je club past.'],
    ['🟨', 'Kaart en vrije trap', 'Na een kaart krijgt de andere ploeg nu altijd een vrije trap. Was het een verdediger of de keeper, dan wordt het soms een strafschop.'],
    ['💪', 'Zwaardere wedstrijden', 'Een wedstrijd kost meer fitheid, vooral als je hoog druk zet. Wissel dus slim, of zorg voor een medische staf. Training, het stadion en het trainingscomplex zijn ook wat duurder geworden.']
    ] },
    { titel: 'Bieden, huren en nieuwe spelers', datum: '5 december', punten: [
    ['🤝', 'Bod doen bij andere clubs', 'Zit er bij een andere club uit je divisie een speler die je wilt hebben? Ga naar Transfers en doe een bod. De andere club zegt ja, nee of doet een tegenbod. Je munten gaan opzij tot er een antwoord is. Zegt de club nee of komt er binnen een dag geen antwoord, dan krijg je ze terug. Bieden kan alleen als de transfermarkt open is.'],
    ['📅', 'Spelers huren', 'Je kunt een speler ook huren, voor 3, 7 of 14 dagen of voor de rest van het seizoen. Kopen en huren bij andere clubs kan altijd, ook als de transfermarkt dicht is. Je kiest zelf hoeveel munten je biedt. Een gehuurde speler kun je niet verkopen, en als de huur voorbij is, gaat hij terug naar zijn club. Na 7 dagen mag je hem ook eerder terugsturen, maar de huur krijg je dan niet terug.'],
    ['⚽', 'Bijna 300 nieuwe spelers', 'Er zitten bijna 300 nieuwe spelers in het spel, vooral bekende namen van de laatste vijftien jaar. Je komt ze tegen op de transfermarkt en bij de computerclubs.'],
    ['🥅', 'Oefenwedstrijd: verlenging of strafschoppen', 'Speel je gelijk in een oefenwedstrijd, dan kies je vooraf of er verlenging komt of meteen strafschoppen. Beide oefenwedstrijden van de dag kun je terugkijken.']] },
    { titel: 'Clubbaas 1.0', datum: '4 december', punten: [
    ['🏷️', 'Nieuwe veiling', 'Elke speler op de veiling heeft een eigen kaart: wie het hoogst biedt, de laatste biedingen en wat hij voor jouw elftal betekent. Met de knoppen kies je snel een bedrag, en je ziet meteen hoeveel munten je overhoudt. Ben je overboden, dan zie je dat in het rood.'],
    ['🧭', 'Alles op vijf plekken', 'Alles staat nu op vijf plekken: Clubhuis, Vragen, Team, Competitie en Club. Onder Team vind je de opstelling en transfers, onder Competitie de stand, wedstrijden en bekers, onder Club de krant, de erelijst en je tenue.'],
    ['📱', 'Beter op je telefoon', 'Op je telefoon staan de vijf plekken nu onderaan in beeld, binnen bereik van je duim. Een stip laat zien waar iets te doen is.'],
    ['🔔', 'Labels die zeggen waarom', 'Moet je ergens heen? Dan staat er een label op de knop, zoals "voorspellen" of "nieuwe krant". Zo zie je meteen wat er te doen is.'],
    ['🏠', 'Nieuw clubhuis', 'Bovenaan zie je wat je nu kunt doen, je volgende wedstrijd en hoe je elftal ervoor staat: hoe sterk, hoe fit en wie er geschorst is.'],
    ['❓', 'Zo werkt het', 'Klik op je munten of op de seizoensbalk. Je ziet dan waar je munten mee verdient en wat er deze week nog gebeurt.'],
    ['📋', 'Opstelling', 'Kies je formatie in een lijst. Naast het veld zie je hoe fit je elftal is bij de aftrap.'],
    ['📊', 'Stand in tabbladen', 'Stand, uitslagen, het seizoen en je eigen programma staan nu elk in een eigen tabblad.'],
    ['🏆', 'Bekers per ronde', 'Kies een beker en een ronde. Bovenaan zie je jouw weg door de Klassenbeker: tegen wie je speelde en hoe het afliep.'],
    ['📰', 'Krant met lees verder', 'Artikelen zijn eerst kort. Klik op Lees verder voor het hele stuk en de leesvraag.'],
    ['🎨', 'Kleurencombinaties', 'Bij je tenue kies je met een klik uit kant-en-klare combinaties. Zelf kleuren kiezen kan nog steeds.'],
    ['👕', 'Spelers in jouw clubkleuren', 'Je spelers hebben nu de kleuren en het patroon van je thuistenue: bij de opstelling, in je selectie, in het clubhuis en tijdens de wedstrijd. De keeper is geel, net als het keepersshirt. Verander je je tenue, dan veranderen je spelers mee. Op het tenue zelf staat nu ook je clublogo.']] },
    { titel: 'Leren, de krant en de tijdlijn', datum: '4 december', punten: [
    ['🏋️', 'Trainingskamp', 'Beantwoord ' + R.kampReeks + ' vragen op rij goed: je hele selectie krijgt een dag herstel extra. Dat kan een keer per dag.'],
    ['🎯', 'Zwakke plek', 'Bij de vragen zie je welk onderwerp vaak fout gaat. Oefen het met ' + R.zwakSet + ' vragen en verdien dubbele munten.'],
    ['🔁', 'Play-offs', 'De nummers 3 en 4 van onderen spelen na het seizoen tegen de nummers 3 en 4 van de divisie eronder. Wie wint, speelt in de hogere divisie.'],
    ['📖', 'Leesvraag in de krant', 'Onder elk verslag staat een vraag over de tekst. Lees goed: een goed antwoord levert ' + R.leesGoed + ' munten op.'],
    ['⭐', 'Man van de wedstrijd', 'Na elke wedstrijd krijgt de beste speler een cijfer. Je ziet hem in de krant en in je nieuws.'],
    ['✍️', 'Column van Toon Kraak', 'Elke week schrijft oud-trainer Toon Kraak wat hij van jouw divisie vindt.'],
    ['📸', 'Foto van de week', 'Het mooiste doelpunt van de week, vastgelegd in de krant.'],
    ['🗳️', 'Lezersvraag', 'Stem in de krant op vragen als wie er kampioen wordt. De uitslag staat in de volgende krant.'],
    ['🧭', 'Tijdlijn', 'Op de erelijst staat nu de hele geschiedenis van je club op een lijn: seizoenen, promoties, prijzen en je duurste aankoop.']] },
    { titel: 'Persconferentie, supporters en erelijst', datum: '3 december', punten: [
    ['🎤', 'Persconferentie', 'Na elke competitiewedstrijd wil de pers weten wat je ervan vindt. Kies in het clubhuis uit drie blokken een zin. Je reactie komt in de krant.'],
    ['📣', 'Supporters', 'Je club heeft nu supporters. Winnen trekt nieuwe fans, verliezen kost er een paar. Is je stadion vol, dan is het uitverkocht. Misschien tijd voor een grotere tribune?'],
    ['⭐', 'Talenten groeien door vragen', 'Je talenten worden beter door te spelen én door goede antwoorden. Na elke ' + R.jeugdVraagPer + ' goede antwoorden gaat er een talent een punt omhoog. Ze kunnen doorgroeien tot 76 à 84.'],
    ['📰', 'Een nieuwe krant', 'Verslagen met een verhaal, een vooruitblik op de topper, transfernieuws, de cijfers van de ronde, een kader over jouw club en elke week het elftal van de week.'],
    ['🏆', 'Erelijst', 'Je prijzenkast, clubrecords, geschiedenis en prestaties staan nu op een eigen pagina. Zie je grootste zege, je langste zegereeks en je topscorers aller tijden.'],
    ['📅', 'Mijn programma', 'Competitie, Klassenbeker en Kerstbeker staan nu in één lijst, op datum.'],
    ['🧩', 'Nieuwe opstellingen', 'Probeer 4-4-2 ruit, 4-2-2-2, 4-3-1-2 of 3-4-2-1.']] }];
  function updateLijst(punten){ return '<ul>' + punten.map(function(p){ return '<li' + (p[3] ? ' class="groot"' : '') + '><span aria-hidden="true">' + p[0] + '</span><div><b>' + esc(p[1]) + '</b><p>' + esc(p[2]) + '</p></div></li>'; }).join('') + '</ul>'; }
  /* het seizoensoverzicht: een keer na het einde van een seizoen, en terug te zien bij de clubgeschiedenis */
  function szOverzicht(g){
    var lijst = (club.geschiedenis || []).slice().sort(function(a, b){ return a.seizoen - b.seizoen; }), auto = !g;
    if (auto){
      g = lijst[lijst.length - 1];
      if (!g || g.seizoen !== (club.seizoen || 1) - 1 || ls('cb-szov') === String(g.seizoen) || document.querySelector('dialog[open]') || scherm === 'vragen' || scherm === 'wedstrijd') return;
      var gesp = ((liga && liga.programma) || []).filter(function(r){ return !r.niet && !r.t && !r.vrij && r.uitslag; }).length;
      if (gesp > 3) return;
    }
    var vorig = lijst.filter(function(x){ return x.seizoen === g.seizoen - 1; })[0], laatste = g === lijst[lijst.length - 1];
    var verschil = function(nu, oud, beter){ if (oud == null) return ''; var d = nu - oud; if (!d) return '<small>net als vorig seizoen</small>'; var goed = beter ? d > 0 : d < 0; return '<small class="' + (goed ? 'op' : 'af') + '">' + (d > 0 ? '+' : '&minus;') + Math.abs(d) + ' op vorig seizoen</small>'; };
    var zelfde = vorig && vorig.div === g.div;
    var cijfers = [
      ['Eindplek', g.plek + 'e', 'van ' + g.van, zelfde ? verschil(g.plek, vorig.plek, false) : vorig ? '<small>vorig seizoen ' + vorig.plek + 'e in de ' + esc(C.divNaam(vorig.div)) + '</small>' : ''],
      ['Punten', g.p, g.w + ' gewonnen, ' + g.g + ' gelijk, ' + g.v + ' verloren', vorig ? verschil(g.p, vorig.p, true) : ''],
      ['Doelpunten', g.dv + '-' + g.dt, 'saldo ' + (g.dv - g.dt > 0 ? '+' : g.dv - g.dt < 0 ? '&minus;' : '') + Math.abs(g.dv - g.dt), vorig ? verschil(g.dv, vorig.dv, true) : '']
    ];
    var div = club.div || g.div, verder = !laatste ? '' : div < g.div ? 'Je promoveert! Volgend seizoen speel je in de ' + esc(C.divNaam(div)) + '.' : div > g.div ? 'Je degradeert. Volgend seizoen speel je in de ' + esc(C.divNaam(div)) + '.' : 'Volgend seizoen speel je weer in de ' + esc(C.divNaam(div)) + '.';
    var punten = [];
    if (g.doel){ var dl = C.doel(g.doel.k); if (dl) punten.push([g.doel.ok ? '🎯' : '🎯', 'Seizoensdoel: ' + dl[1].toLowerCase(), g.doel.ok ? 'Gehaald! Je kreeg ' + munt(g.doel.m) + ' munten.' : 'Niet gehaald. Je eindigde ' + g.plek + 'e en je moest ' + (C.doelGrens(g.doel.k, g.van) > 1 ? 'bij de eerste ' + C.doelGrens(g.doel.k, g.van) + ' eindigen.' : 'eerste worden.')]); }
    if (g.topscorer) punten.push(['⚽', 'Topscorer', esc(g.topscorer.naam) + ' maakte ' + g.topscorer.g + (g.topscorer.g === 1 ? ' goal.' : ' goals.')]);
    if (g.groot) punten.push(['💥', 'Grootste zege', g.groot.voor + '-' + g.groot.tegen + ' tegen ' + esc(g.groot.naam) + '.']);
    if (g.aankoop) punten.push(['💰', 'Duurste aankoop', esc(g.aankoop.naam) + ' voor ' + munt(g.aankoop.prijs) + ' munten.']);
    if (g.prijzen && g.prijzen.length) punten.push(['🏆', 'Prijzen', g.prijzen.map(function(s){ var d = String(s).split(':'); return esc((PLAATSNAAM[d[0]] || d[0]) + (d[1] ? ' (' + d[1] + 'e)' : '')); }).join(', ') + '.']);
    var d = document.createElement('dialog');
    d.className = 'cb-update cb-szov'; d.setAttribute('aria-labelledby', 'cbSzovKop');
    /* de afsluiting: de schaal voor de kampioen, een pijl omhoog bij promotie (allebei met confetti), een pijl omlaag bij degradatie */
    var szSoort = g.plek === 1 ? 'kampioen' : laatste && div < g.div ? 'promotie' : laatste && div > g.div ? 'degradatie' : g.plek <= 3 ? 'podium' : 'klaar';
    var szPijl = function(op){ return '<svg viewBox="0 0 64 64" width="104" height="104" aria-hidden="true"><path d="' + (op ? 'M32 6 56 32H42v26H22V32H8z' : 'M32 58 8 32h14V6h20v26h14z') + '" fill="' + (op ? '#EA9836' : '#83A5F2') + '" stroke="#14224C" stroke-width="3" stroke-linejoin="round"/></svg>'; };
    /* de huldiging van de kampioen in 3D: de topscorer op het podium krijgt de kampioensschaal van zijn divisie, de ploeg juicht ernaast */
    var szHuldiging = function(){
      var sp = (club.spelers || []).slice().sort(function(a, b){ return b.kw - a.kw; }), kit = { k1: club.k1, k2: club.k2, patroon: club.patroon || 'effen' };
      var gz = function(n, m){ return window.AVATAR ? (C.gezichtTenue ? C.gezichtTenue(n, m, kit) : AVATAR.svg(n, m)) : ''; };
      var held = (g.topscorer && g.topscorer.naam) || (sp[0] && sp[0].naam) || club.naam, maten = sp.filter(function(s){ return s.naam !== held; }).slice(0, 4);
      /* de kampioensschaal: een gouden schaal (een platte achtkantige rol, rechtop) met in het midden het logo van de club */
      var rol = function(r, h, kl){
        var ap = r * 0.92, w = (ap * 0.87).toFixed(1), uit = '';
        for (var i = 0; i < 8; i++) uit += '<i class="k' + (i % 4) + '" style="left:' + (-w / 2) + 'px;bottom:' + (-h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;transform:rotateY(' + i * 45 + 'deg) translateZ(' + ap.toFixed(1) + 'px)"></i>';
        var kap = function(y){ return '<i class="kap ' + kl + '" style="left:' + (-r) + 'px;bottom:' + (y - r) + 'px;width:' + 2 * r + 'px;height:' + 2 * r + 'px"></i>'; };
        return uit + kap(h / 2) + kap(-h / 2);
      };
      var gravure = C.logoSvg(club.logo, club.k1, club.k2, 38, '', club.vorm, club.letters);
      var trofee = '<div class="cb-tr"><div class="cb-tr-g" style="bottom:50px;transform:rotateX(90deg)">' + rol(46, 7, 'schaal') + '</div>' +
        '<span class="cb-tr-emb" style="transform:translateZ(4px)">' + gravure + '</span><span class="cb-tr-emb" style="transform:rotateY(180deg) translateZ(4px)">' + gravure + '</span></div>';
      return '<div class="cb-szwereld"><i class="cb-szvloer"></i>' +
        maten.map(function(s, n){ return '<span class="cb-szmaat m' + n + '" style="--ring:' + club.k1 + '">' + gz(s.naam, 40) + '</span>'; }).join('') +
        '<div class="cb-szpod"><i class="links"></i><i class="rechts"></i><i class="boven"></i><i class="voor"><b>1</b></i></div>' +
        '<div class="cb-szgroep"><span class="cb-szheld" style="--ring:' + club.k1 + '">' + gz(held, 64) + '</span>' +
        '<div class="cb-szschaal"><div class="cb-szschijf">' + trofee + '</div></div></div></div>';
    };
    var szScene = '<div class="cb-kdoos cb-szscene ' + szSoort + '" aria-hidden="true">' + (szSoort === 'kampioen' || szSoort === 'promotie' ? '<div class="cb-kconf cb-szconf">' + cadeauConfetti() + '</div><i class="cb-szstraal"></i>' : '') +
      (szSoort === 'kampioen' ? szHuldiging() : '') + '<div class="cb-sz3d">' + (szSoort === 'kampioen' ? '' : szSoort === 'promotie' ? szPijl(true) : szSoort === 'degradatie' ? szPijl(false) : '<span class="cb-szplek">' + g.plek + '<small>e</small></span>') + '</div>' +
      '<div class="cb-szschild">' + C.logoSvg(club.logo, club.k1, club.k2, 46, '', club.vorm, club.letters) + '</div><b class="cb-szlint">' + (szSoort === 'kampioen' ? 'Kampioen' : szSoort === 'promotie' ? 'Promotie' : szSoort === 'degradatie' ? 'Degradatie' : 'Seizoen ' + g.seizoen) + '</b></div>';
    d.innerHTML = szScene + '<p class="cb-update-sub">seizoen ' + g.seizoen + ' is voorbij</p><h2 id="cbSzovKop">' + (g.plek === 1 ? 'Kampioen van de ' + esc(C.divNaam(g.div)) + '!' : g.plek + 'e in de ' + esc(C.divNaam(g.div))) + '</h2>' +
      '<div class="cb-szcijfers">' + cijfers.map(function(c){ return '<div><span>' + c[0] + '</span><b>' + c[1] + '</b><em>' + c[2] + '</em>' + c[3] + '</div>'; }).join('') + '</div>' +
      (verder ? '<p class="cb-szverder">' + verder + '</p>' : '') +
      (punten.length ? updateLijst(punten) : '') +
      '<div class="cb-rij"><span></span><button type="button" class="cb-knop cb-koraal" data-szdicht="1">' + (laatste ? 'Op naar seizoen ' + (g.seizoen + 1) : 'Sluiten') + '</button></div>';
    document.body.appendChild(d);
    var dicht = function(){ if (auto) ls('cb-szov', String(g.seizoen)); if (d.open) d.close(); d.remove(); };
    d.addEventListener('cancel', function(){ if (auto) ls('cb-szov', String(g.seizoen)); setTimeout(function(){ d.remove(); }, 0); });
    d.addEventListener('click', function(e){ if (e.target.closest('[data-szdicht]') || e.target === d) dicht(); });
    d.showModal();
    d.querySelector('[data-szdicht]').focus({ preventScroll: true }); d.scrollTop = 0;
  }
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-szov]'); if (!b || !club) return; var g = (club.geschiedenis || []).filter(function(x){ return x.seizoen === +b.getAttribute('data-szov'); })[0]; if (g) szOverzicht(g); });
  function watIsNieuw(altijd){
    if ((!altijd && ls('cb-update') === UPDATE.id) || document.getElementById('cbUpdate')){ if (!altijd) szOverzicht(); return; }
    var d = document.createElement('dialog');
    d.id = 'cbUpdate'; d.className = 'cb-update'; d.setAttribute('aria-labelledby', 'cbUpdateKop');
    d.innerHTML = '<p class="cb-update-sub">update</p><h2 id="cbUpdateKop">' + esc(UPDATE.titel || 'Nieuw in Clubbaas') + '</h2>' + updateLijst(UPDATE.punten) +
      '<details class="cb-eerder"><summary>Eerdere updates</summary>' + EERDER.map(function(u){ return '<h3>' + esc(u.titel) + ' <span>' + esc(u.datum) + '</span></h3>' + updateLijst(u.punten); }).join('') + '</details>' +
      '<div class="cb-rij"><button type="button" class="cb-knop cb-koraal" data-update="rondleiding">Laat het me zien</button><button type="button" class="cb-knop cb-rand" data-update="dicht">Sluiten</button></div>';
    document.body.appendChild(d);
    var dicht = function(){ ls('cb-update', UPDATE.id); if (d.open) d.close(); d.remove(); };
    d.addEventListener('cancel', function(){ ls('cb-update', UPDATE.id); setTimeout(function(){ d.remove(); if (!altijd) szOverzicht(); }, 0); });
    d.addEventListener('click', function(e){
      var b = e.target.closest('[data-update]'); if (!b && e.target === d){ dicht(); if (!altijd) setTimeout(szOverzicht, 300); return; } if (!b) return;
      dicht();
      if (b.getAttribute('data-update') === 'rondleiding') rondleiding();
      else if (!altijd) setTimeout(szOverzicht, 300);
    });
    d.showModal();
    var eerste = d.querySelector('[data-update="dicht"]'); if (eerste) eerste.focus({ preventScroll: true }); d.scrollTop = 0;
  }
  function laad(){
    return api('').then(function(j){
      if (j._status === 401){ tekenInloggen(); return; }
      if (j.nieuw){ tekenNieuw(); return; }
      if (!j.club){ $('cbStart').hidden = false; $('cbStart').innerHTML = '<div class="cb-kaart cb-nieuw"><h2>Even geen verbinding</h2><p>' + esc(j.fout || 'Probeer het zo nog eens.') + '</p></div>'; $('cbInhoud').hidden = true; return; }
      club = j.club; liga = j.liga; C.zetExtra(liga && liga.extra); hierStempel = (liga && liga.s) || null; hierNieuw = false; klokVerschil = (club.nu || Date.now()) - Date.now(); opst = null; tenue = null; marktLijst = null; zetGezienStart();
      volgendeOphalen = liga && liga.volgende ? liga.volgende + 90000 : 0;
      $('cbStart').hidden = true; $('cbInhoud').hidden = false;
      tekenBalk();
      var s = ls('cb-scherm'); naar(SCHERMEN.some(function(x){ return x[0] === s; }) ? s : 'huis', 'stil');
      if (!laad.cadeau){ laad.cadeau = true; setTimeout(cadeauAuto, 1400); }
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
  var bordVers = false, bordConf = null, bordAlle = null, bordJ = null, bordVol = false, bordAftrap = 0, bordFase = '', bordPeil = 0, bordVolgende = 0, bordAfSl = '';
  function bordKop(){
    var j = bordJ, kop = $('cbBordKop'); if (!j || !kop) return;
    var n = bordAlle && bordAlle.wedstrijden ? bordAlle.wedstrijden.length : 0;
    kop.innerHTML = '<div><span class="cb-hand">' + (bordConf ? 'alle wedstrijden, ' + (bordConf.i + 1) + ' van ' + bordConf.lijst.length : j.topper && j.topper.beker ? esc(j.topper.beker) : 'wedstrijd van de ronde') + '</span><h1>Clubbaas live</h1></div><span class="cb-bord-knoppen">' +
      (n > 1 ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordConf">' + (bordConf ? 'Stop alle wedstrijden' : 'Alle wedstrijden (' + n + ')') + '</button>' : '') +
      '<button type="button" class="cb-knop cb-bord-lot" id="cbBordVol">Volledig scherm</button>' +
      (bordKerst ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordLot">' + bekerIcoon(18, '#F26749') + ' Loting Kerstbeker</button>' : '') +
      (lotAfMoment() ? '<button type="button" class="cb-knop cb-bord-lot" id="cbBordLotAf">' + bekerIcoon(18, '#F26749') + ' Aftellen naar de loting</button>' : '') + '</span>' +
      (j.divisies && j.divisies.length > 1 ? '<label class="cb-bord-div"><select id="cbBordDiv" aria-label="Divisie">' + j.divisies.map(function(d){ return '<option value="' + d + '"' + (d === j.div ? ' selected' : '') + '>' + C.divNaam(d) + '</option>'; }).join('') + '</select></label>' : '<span class="cb-bord-div">' + C.divNaam(j.div) + '</span>');
  }
  function bordSpeel(t){
    wedKeuze = { dag: t.wed.dag, div: t.wed.div, m: t.wed.m };
    $('cbBordWacht').style.display = 'none'; $('cb-wedstrijd').hidden = false; tekenWedstrijd();
  }
  function bordLaad(eerst){
    bordPeil = Date.now();
    api('/bord' + (bordDiv ? '?div=' + bordDiv : '')).then(function(j){
      if (j._status === 401){ tekenInloggen(); return; }
      bordDiv = j.div; bordJ = j;
      bordKerst = j.kerst || null; bordAlle = j.alle || null;
      if (bordKerst && lotAf.aan && bordBezig()){ /* de loting wacht tot de wedstrijd is afgelopen: lotAfTeken vraagt het dan opnieuw */ }
      else if (bordKerst && lotAf.aan){ bordLotVanzelf = false; lotAfOver(bordKerst); }
      else if (bordKerst && bordLotVanzelf){ bordLotVanzelf = false; setTimeout(function(){ startLoting(bordKerst); }, 600); }
      /* nog geen loting: aftellen met ?loting=1, en anders vanzelf in de laatste tien minuten */
      else if (!lotAf.aan && !lotAf.dicht){ var lm = lotAfMoment(); if (lm && (bordLotVanzelf || lm - nu() <= 10 * 60000)) lotAfStart(); }
      bordKop();
      var t = j.topper, sleutel = t ? t.wed.dag + '|' + t.wed.div + '|' + t.wed.m : '';
      var vers = t && Date.now() - t.t < 3 * 3600000;
      if (bordFase){
        /* tijdens het aftellen en het wachten: alleen de wedstrijd van na de aftrap komt in beeld */
        if (t && sleutel !== bordGezien && t.t >= bordAftrap - 120000){ bordFase = ''; bordAfTeken(); bordGezien = sleutel; bordVers = true; bordConf = null; bordVol = true; bordKop(); bordSpeel(t); }
      } else if (t && (sleutel !== bordGezien) && (vers || eerst)){
        bordGezien = sleutel; bordVers = !!vers; bordConf = null; bordSpeel(t);
      } else if (!t){
        $('cb-wedstrijd').hidden = true; $('cbBordWacht').style.display = '';
      }
      bordVolgende = j.volgende;
      clearInterval(bordKlok);
      bordKlok = setInterval(bordTik, 1000);
      $('cbBordVolgende').innerHTML = 'Volgende wedstrijd: <b>' + tijdTekst(bordVolgende) + '</b> · nog <b id="cbBordAftel">' + duur(bordVolgende - nu()) + '</b>';
      bordTik();
    });
  }
  /* elke seconde: de klok bijwerken. Vijf minuten voor de aftrap komt de grote klok in beeld; na de aftrap vraagt het
     bord om de paar seconden of de wedstrijd er al is, en speelt hem dan vanzelf af. */
  function bordTik(){
    var r = bordVolgende - nu(), el = $('cbBordAftel'); if (el) el.textContent = r > 0 ? duur(r) : 'nu bezig';
    if (!bordFase && r > 0 && r <= 5 * 60000){
      bordFase = 'af'; bordAftrap = bordVolgende; bordConf = null; bordUitDicht();
      stopWedstrijd(); $('cb-wedstrijd').innerHTML = ''; $('cb-wedstrijd').hidden = true; bordKop();
    }
    if (!bordFase) return;
    var over = bordAftrap - nu();
    if (over <= 0) bordFase = 'wacht';
    if (over < -4 * 60000){ bordFase = ''; bordAfTeken(); bordGezien = ''; bordLaad(true); return; }
    bordAfTeken();
    if (bordFase === 'wacht' && Date.now() - bordPeil > 4000) bordLaad(false);
  }
  /* de aftelling als tv-intro: de wedstrijden van straks komen een voor een in beeld met de clublogo's, onderin loopt
     een band met alle clubs, en de laatste tien tellen vullen het scherm. Het geraamte staat er een keer; elke seconde
     verandert alleen de klok, zodat de bewegingen doorlopen. */
  var bordDuel = -2;
  function bordAfTeken(){
    var el = $('cbBordAf'); if (!el) return;
    if (!bordFase){ el.hidden = true; bordAfSl = ''; el.classList.remove('cb-introaan', 'slot'); return; }
    var s = Math.max(0, Math.ceil((bordAftrap - nu()) / 1000)), sl = bordFase === 'af' ? 'af' + s : 'wacht';
    if (sl === bordAfSl) return;
    bordAfSl = sl; el.hidden = false;
    if (bordFase !== 'af'){
      el.classList.remove('cb-introaan', 'slot');
      el.innerHTML = '<span class="cb-hand">' + C.divNaam(bordDiv) + '</span><p>De wedstrijden worden gespeeld</p><i class="cb-bordaf-bal"></i><small>Nog even geduld, de wedstrijd van de ronde komt eraan.</small>';
      return;
    }
    var st = (bordJ && bordJ.straks) || {}, weds = st.wedstrijden || [], clubs = ((st.beker === 'Kerstbeker' && st.alle) || st.clubs || []).slice();
    if (!el.querySelector('.cb-intro')){
      weds.forEach(function(w){ w.forEach(function(c){ if (!clubs.some(function(x){ return x.naam === c.naam; })) clubs.push(c); }); });
      var band = clubs.slice(); while (band.length && band.length < 18) band = band.concat(clubs);
      var rij = band.map(function(c){ return logo(c, 84); }).join('');
      bordDuel = -2; el.classList.add('cb-introaan'); el.classList.remove('slot');
      el.innerHTML = '<div class="cb-intro' + (st.beker ? ' beker' : '') + '"><i class="cb-intro-licht a"></i><i class="cb-intro-licht b"></i>' +
        '<header><span class="cb-intro-live"><i></i>' + (st.beker ? esc(st.beker) + ' live' : 'Clubbaas live') + '</span><span class="cb-hand">' + (st.beker ? (st.rondeNaam ? esc(st.rondeNaam.charAt(0).toUpperCase() + st.rondeNaam.slice(1)) + ' · winnen of eruit' : 'Winnen of eruit') : C.divNaam(bordDiv) + (weds.length && st.ronde ? ' · speelronde ' + st.ronde : '')) + '</span></header>' +
        '<div class="cb-intro-duel" id="cbIntroDuel"></div>' +
        '<div class="cb-intro-klok"><span>Aftrap over</span><b id="cbIntroKlok"></b></div>' +
        (rij ? '<div class="cb-intro-band" aria-hidden="true"><div style="animation-duration:' + Math.max(50, Math.round(band.length * 2.8)) + 's">' + rij + rij + '</div></div>' : '') +
        '<div class="cb-intro-tel" id="cbIntroTel" aria-hidden="true"></div></div>';
    }
    $('cbIntroKlok').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
    var i = weds.length ? Math.floor(Math.max(0, 300 - s) / 6) % weds.length : -1;
    if (i !== bordDuel){
      bordDuel = i;
      var kant = function(c, k){ return '<div class="cb-intro-club ' + k + '">' + logo(c, 300) + '<b>' + esc(c.naam) + '</b></div>'; };
      $('cbIntroDuel').innerHTML = i < 0 ? '<p>' + (st.beker ? 'De bekerwedstrijden beginnen zo.' : 'De wedstrijd van de ronde begint vanzelf.') + '</p>' :
        kant(weds[i][0], 'l') + '<em>VS</em>' + kant(weds[i][1], 'r') + '<small>' + (st.beker ? 'Bekerwedstrijd ' : 'Wedstrijd ') + (i + 1) + ' van ' + weds.length + ' · de uitslag zie je pas aan het eind</small>';
    }
    if (s <= 10 && s > 0){ el.classList.add('slot'); $('cbIntroTel').innerHTML = '<b>' + s + '</b>'; } else el.classList.remove('slot');
  }
  /* ---------- aftellen naar de loting van de Kerstbeker op het digibord ----------
     Hetzelfde decor als de tv-intro. Het geraamte staat er een keer; alleen de klok verandert. Op het moment zelf
     vraagt het bord om de paar seconden of de loting er is, en begint hem dan vanzelf. */
  var lotAf = { aan: false, t: 0, klok: 0, peil: 0, sl: '', dicht: false };
  function lotAfMoment(){ if (bordKerst) return 0; var ks = kerstStraks(); return ks && ks.loting && nu() < ks.loting + 6 * 3600000 ? ks.loting : 0; }
  function lotAfStart(){
    var t = lotAfMoment(); if (lotAf.aan || !t) return;
    lotAf.aan = true; lotAf.t = t; lotAf.sl = ''; lotAf.dicht = false;
    clearInterval(lotAf.klok); lotAf.klok = setInterval(lotAfTeken, 250); lotAfTeken();
  }
  function lotAfStop(){ lotAf.aan = false; lotAf.over = null; clearInterval(lotAf.klok); var el = $('cbLotAf'); if (el) el.remove(); el = $('cbLotChip'); if (el) el.remove(); el = document.querySelector('.cb-lotaf-vlieg'); if (el) el.remove(); if (!lot) document.documentElement.classList.remove('cb-lot-open'); }
  /* De overgang van aftellen naar loten: het licht gaat uit, twee spots vinden de beker, en de beker zweeft door naar
     het titelscherm van de loting. De hymne begint in het donker. */
  function lotAfOver(k){
    var el = $('cbLotAf'), svg = el && el.querySelector('.cb-lotaf-mid svg');
    if (!el || el.hidden || !svg || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){ lotAfStop(); startLoting(k); return; }
    lotAf.aan = false; clearInterval(lotAf.klok);
    var chip = $('cbLotChip'); if (chip) chip.remove();
    document.documentElement.classList.add('cb-lot-open');
    var beurt = lotAf.over = {}, r = svg.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2, W = window.innerWidth, H = window.innerHeight;
    /* de beker houdt op met zweven zonder te verspringen */
    svg.style.transform = getComputedStyle(svg).transform; svg.style.animation = 'none';
    el.style.setProperty('--bx', bx + 'px'); el.style.setProperty('--by', by + 'px'); el.style.setProperty('--br', Math.round(Math.max(r.width, r.height) * 0.62) + 'px');
    var nacht = document.createElement('i'); nacht.className = 'cb-lotaf-nacht'; (el.querySelector('.cb-intro') || el).appendChild(nacht);
    [0.14, 0.86].forEach(function(f, i){
      var x0 = W * f, y0 = -H * 0.14, dx = bx - x0, dy = by + r.height * 0.4 - y0, b = document.createElement('i');
      b.className = 'cb-lotaf-bundel'; b.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;height:' + Math.round(Math.sqrt(dx * dx + dy * dy) * 1.2) + 'px;--hoek:' + (Math.atan2(-dx, dy) * 180 / Math.PI).toFixed(2) + 'deg';
      (el.querySelector('.cb-intro') || el).appendChild(b);
    });
    /* de muziek geeft de maat aan: elke stap gebeurt op een slag in de opname. Zonder opname loopt een gewone klok en klinkt de eigen hymne. */
    var a = null, t0 = performance.now(), nood = function(){ a = null; t0 = performance.now(); try { GELUID.speel('kerst-hymne'); } catch (e){} };
    if (window.GELUID && GELUID.aan()){
      a = lotMuziek();
      if (a && a.readyState >= 3){ try { a.muted = false; a.volume = 0.9; a.currentTime = 0; var pl = a.play(); if (pl && pl.catch) pl.catch(nood); } catch (e){ nood(); } }
      else nood();
    }
    var nuS = function(){ return a ? a.currentTime : (performance.now() - t0) / 1000; };
    var bundels = el.querySelectorAll('.cb-lotaf-bundel'), v = null, schil = null, stap = 0;
    var klaar = function(){ clearInterval(tik); if (schil) schil.classList.add('beker'); if (v) v.remove(); el.remove(); if (lotAf.over === beurt) lotAf.over = null; };
    var tik = setInterval(function(){
      if (lotAf.over !== beurt){ clearInterval(tik); lotMuziekStop(); return; }
      var s = nuS();
      if (stap === 0 && s >= MUZ.licht){ stap = 1; svg.style.transition = 'transform .9s ease, filter 1.2s ease'; svg.style.transform = 'none'; el.classList.add('donker'); }
      if (stap === 1 && s >= MUZ.spot1){ stap = 2; if (bundels[0]) bundels[0].classList.add('aan'); }
      if (stap === 2 && s >= MUZ.spot2){ stap = 3; if (bundels[1]) bundels[1].classList.add('aan'); }
      if (stap === 3 && s >= MUZ.weg){
        stap = 4;
        startLoting(k, { vanAftel: true });
        schil = document.querySelector('.cb-lot.vanaf'); var doel = schil && schil.querySelector('.cb-lot-titel svg'), r1 = svg.getBoundingClientRect();
        /* de beker komt los van het aftelscherm en zweeft naar zijn plek in de titel: hij landt als het koor inzet */
        v = document.createElement('div'); v.className = 'cb-lotaf-vlieg'; v.style.cssText = 'left:' + r1.left + 'px;top:' + r1.top + 'px;width:' + r1.width + 'px;height:' + r1.height + 'px';
        svg.style.cssText = ''; v.appendChild(svg); document.body.appendChild(v);
        el.classList.add('weg');
        if (doel){ var r2 = doel.getBoundingClientRect(); requestAnimationFrame(function(){ requestAnimationFrame(function(){ v.style.transform = 'translate(' + (r2.left + r2.width / 2 - r1.left - r1.width / 2) + 'px,' + (r2.top + r2.height / 2 - r1.top - r1.height / 2) + 'px) scale(' + (r2.height / r1.height) + ')'; }); }); }
      }
      if (stap === 4 && s >= MUZ.koor + 0.05){ stap = 5; klaar(); }
    }, 25);
  }
  /* het bord is bezig met een wedstrijd: de aftelling naar de aftrap, het wachten, of een verse wedstrijd die nog loopt */
  function bordBezig(){ return !!bordFase || !!(bordVers && speler2 && speler2.speelt && speler2.t < speler2.totaal); }
  function lotAfTeken(){
    if (!lotAf.aan) return;
    var el = $('cbLotAf');
    if (!el){
      /* de Kerstbeker is van alle divisies: de band laat alle clubs zien (straks.alle), niet alleen die van de divisie van het bord */
      var clubs = ((bordJ && bordJ.straks && (bordJ.straks.alle || bordJ.straks.clubs)) || []).slice(), band = clubs.slice(); while (band.length && band.length < 18) band = band.concat(clubs);
      var rij = band.map(function(c){ return logo(c, 84); }).join('');
      el = document.createElement('div'); el.id = 'cbLotAf'; el.className = 'cb-bordaf cb-introaan cb-lotaf';
      el.innerHTML = '<div class="cb-intro beker"><i class="cb-intro-licht a"></i><i class="cb-intro-licht b"></i>' +
        '<header><span class="cb-intro-live"><i></i>Kerstbeker</span><span class="cb-hand">de loting met de hele klas</span></header>' +
        '<div class="cb-lotaf-mid">' + bekerGroot(300) + '<p id="cbLotAfZin"></p></div>' +
        '<div class="cb-intro-klok"><span id="cbLotAfLabel"></span><b id="cbLotAfKlok"></b></div>' +
        (rij ? '<div class="cb-intro-band" aria-hidden="true"><div style="animation-duration:' + Math.max(50, Math.round(band.length * 2.8)) + 's">' + rij + rij + '</div></div>' : '<span></span>') +
        '<div class="cb-intro-tel" id="cbLotAfTel" aria-hidden="true"></div>' +
        (window.GELUID ? '<button type="button" class="cb-lotaf-dicht cb-lotaf-geluid" id="cbLotAfGeluid" aria-pressed="' + (GELUID.aan() ? 'true' : 'false') + '">' + (GELUID.aan() ? 'Geluid staat aan' : 'Geluid aanzetten') + '</button>' : '') +
        '<button type="button" class="cb-lotaf-dicht" id="cbLotAfDicht">Sluiten</button></div>';
      document.body.appendChild(el);
      lotMuziek();
      var lg2 = $('cbLotAfGeluid');
      if (lg2) lg2.onclick = function(){ GELUID.zetAan(!GELUID.aan()); this.setAttribute('aria-pressed', GELUID.aan() ? 'true' : 'false'); this.textContent = GELUID.aan() ? 'Geluid staat aan' : 'Geluid aanzetten'; if (GELUID.aan()) GELUID.speel('ronde'); };
    }
    var s = Math.ceil((lotAf.t - nu()) / 1000), sl = s <= 0 ? 'nu' : s > 3600 ? 'ver' + Math.floor(s / 60) : 'af' + s;
    /* tegelijk met een wedstrijd: de wedstrijd houdt het scherm, de loting telt af in een hoekje en begint na de wedstrijd */
    var bezig = bordBezig() && s <= 15 * 60, chip = $('cbLotChip');
    el.hidden = bezig;
    if (bezig){
      if (!chip){ chip = document.createElement('div'); chip.id = 'cbLotChip'; chip.className = 'cb-lotchip'; document.body.appendChild(chip); }
      var ct = s > 0 ? 'Loting Kerstbeker over <b>' + Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60) + '</b>' : 'Loting Kerstbeker <b>na deze wedstrijd</b>';
      if (chip.innerHTML !== ct) chip.innerHTML = ct;
      lotAf.sl = ''; return;
    }
    if (chip) chip.remove();
    if (s <= 0 && Date.now() - lotAf.peil > 3000){ lotAf.peil = Date.now(); bordLaad(false); }
    if (sl === lotAf.sl) return;
    lotAf.sl = sl;
    var zin = $('cbLotAfZin'), label = $('cbLotAfLabel'), klok = $('cbLotAfKlok');
    if (s <= 0){
      el.classList.remove('slot'); label.textContent = 'De loting'; klok.textContent = 'begint nu';
      zin.textContent = 'De balletjes gaan in de potten. Nog heel even.';
      return;
    }
    zin.textContent = 'Alle clubs gaan in potten. Wie komt bij wie in de poule?';
    if (s > 3600){ label.textContent = tijdTekst(lotAf.t) + ' · nog'; var dg = Math.floor(s / 86400), ur = Math.floor((s % 86400) / 3600), mn = Math.floor((s % 3600) / 60); klok.textContent = dg ? dg + (dg === 1 ? ' dag' : ' dagen') + (ur ? ' en ' + ur + ' uur' : '') : ur + ' uur' + (mn ? ' en ' + mn + ' min' : ''); }
    else { label.textContent = 'De loting begint over'; klok.textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
    if (s <= 10){ el.classList.add('slot'); $('cbLotAfTel').innerHTML = '<b>' + s + '</b>'; } else el.classList.remove('slot');
  }
  /* Alle wedstrijden: de hele speelronde achter elkaar als samenvatting, de wedstrijd van de ronde als laatste */
  function confStart(){
    if (!bordAlle || !bordJ || !bordJ.topper) return;
    var top = bordJ.topper.wed, ms = bordAlle.wedstrijden.map(function(x){ return x.m; }).filter(function(m){ return m !== top.m; });
    if (top.div === bordAlle.div && top.dag === bordAlle.dag) ms.push(top.m);
    if (!ms.length) return;
    /* schermvullend kijken: het veld vult het bord (Esc of de knop sluit het) */
    bordVol = true;
    bordConf = { dag: bordAlle.dag, div: bordAlle.div, lijst: ms, i: 0 }; confSpeel();
  }
  function confSpeel(){ var k = bordConf; if (!k) return; bordUitDicht(); bordKop(); bordSpeel({ wed: { dag: k.dag, div: k.div, m: k.lijst[k.i] } }); }
  function confKlaar(){
    var k = bordConf; if (!k) return;
    setTimeout(function(){ if (bordConf !== k) return; k.i++; if (k.i < k.lijst.length) confSpeel(); else { bordConf = null; bordKop(); bordUit(); } }, 3500);
  }
  function confStop(){ bordConf = null; if (speler2) speler2.opKlaar = null; bordKop(); }
  function bordUit(){
    var el = $('cbBordUit'); if (!el || !bordAlle) return;
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    el.innerHTML = '<div class="cb-borduit-in"><span class="cb-hand">' + C.divNaam(bordAlle.div) + '</span><h2>Uitslagen speelronde ' + esc(bordAlle.ronde) + '</h2><ul>' +
      bordAlle.wedstrijden.map(function(a){ return '<li><span>' + esc(a.t) + '</span><b>' + a.s[0] + ' - ' + a.s[1] + '</b><span>' + esc(a.u) + '</span></li>'; }).join('') +
      '</ul><button type="button" class="cb-knop cb-room" id="cbBordUitDicht">Sluiten</button></div>';
    el.hidden = false;
  }
  function bordUitDicht(){ var el = $('cbBordUit'); if (el){ el.hidden = true; el.innerHTML = ''; } }
  if (bordModus){
    document.documentElement.classList.add('cb-bordmodus');
    club = { naam: '', nieuws: [], jobs: [], spelers: [], bekers: [] }; liga = {}; scherm = 'wedstrijd';
    $('cbStart').hidden = true; $('cbInhoud').hidden = false;
    $('cbBalk').outerHTML = '<div class="cb-bordkop" id="cbBordKop"></div><p class="cb-bordvolgende" id="cbBordVolgende"></p><div class="cb-kaart cb-bordwacht" id="cbBordWacht" style="display:none"><h2>Nog geen wedstrijd gespeeld</h2><p>Na de eerste speelronde zie je hier de wedstrijd van de ronde.</p></div><div class="cb-bordaf" id="cbBordAf" hidden></div><div class="cb-borduit" id="cbBordUit" hidden></div>';
    $('cbTabs').hidden = true;
    document.addEventListener('change', function(e){ if (e.target.id === 'cbBordDiv'){ bordDiv = +e.target.value; bordGezien = ''; bordLaad(true); } });
    /* de loting van de Kerstbeker met de klas: met de knop, of vanzelf via ?loting=1 */
    document.addEventListener('click', function(e){ if (e.target.closest('#cbBordLot') && bordKerst) startLoting(bordKerst); });
    document.addEventListener('click', function(e){
      if (e.target.closest('#cbBordLotAf')) lotAfStart();
      if (e.target.closest('#cbLotAfDicht')){ lotAf.dicht = true; bordLotVanzelf = false; lotAfStop(); }
    });
    /* de wedstrijd schermvullend op het digibord: dezelfde knop als onder het veld */
    document.addEventListener('click', function(e){ if (e.target.closest('#cbBordVol')){ var k = $('cbVol'); if (k) k.click(); } });
    /* onthouden of het veld schermvullend staat, zodat de volgende wedstrijd zo verdergaat */
    var bordVolPeil = function(){ setTimeout(function(){ var x = $('cbTv'); if (x && x.isConnected) bordVol = x.classList.contains('vol'); }, 60); };
    document.addEventListener('click', function(e){ if (e.target.closest('#cbVol, #cbBordVol')) bordVolPeil(); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' || e.key === 'f' || e.key === 'F') bordVolPeil(); });
    document.addEventListener('fullscreenchange', function(){ if (!document.fullscreenElement) bordVolPeil(); });
    document.addEventListener('click', function(e){
      if (e.target.closest('#cbBordConf')){ if (bordConf) confStop(); else confStart(); }
      if (e.target.closest('#cbBordUitDicht')) bordUitDicht();
    });
    bordLaad(true);
    setInterval(function(){ bordLaad(false); }, 20000);
  } else laad();
})();
