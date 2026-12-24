/* ============================================================================
   CLUBBAAS (update 2.4): het Elftal van het jaar op de pagina. clubbaas.js laadt dit bestand (metElfjaar) pas als je het opent.
   Ingangen: window.CBELFJAAR
     open(wat, van)     het venster: '' (wat er nu te doen is), 'show', 'na', 'krant' of 'foto'. van: de knop waar je vandaan komt
     bord(sleutel)      de show op het digibord, met de sleutel uit beheer (clubbaas.html?bord=1#elftal=<sleutel>)
     kijk()             voor de tests: wat er open staat
   De server (clubbaas-elfjaar.js) bepaalt alles: welke fase het is, op wie je mag stemmen en wie er wint. Voor de onthulling staat er in zijn antwoord geen
   clubnaam, stand of winnaar, dus hier ook niet.

   Wat je koos, staat ook in je eigen browser (cb-elf-<club>). De server wist de stemmen na het tellen, dus 'Jouw keuzes' komt daarna alleen daarvandaan.
   Of je de onthulling al zag, staat in cb-elf-gezien-<club>. Tot dan verklappen clubhuis, krant, erelijst en spelerskaart niets (elfDicht in clubbaas.js).
   Op het bord staat in dit tabblad (sessionStorage) de sleutel (cb-elf-bord) en waar de show was (cb-elf-stap), zodat je na verversen of stoppen verder kunt.
   Een keuze is meteen bewaard. 'Stem inleveren' sluit het biljet alleen af; ook daarna kun je nog wijzigen.
   ============================================================================ */
(function(){
  'use strict';
  var K = window.CBKERN; if (!K || window.CBELFJAAR) return;
  var C = K.C, esc = K.esc, RUST = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'], DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  /* de elf plekken in de volgorde van de 4-3-3; q is overal de plek in deze lijst */
  var V = ['K', 'LA', 'CV', 'CV2', 'RA', 'VM', 'CM', 'AM', 'LB', 'SP', 'RB'], N = 11;
  var NAAM = ['keeper', 'linksachter', 'centrale verdediger', 'centrale verdediger', 'rechtsachter', 'verdedigende middenvelder', 'centrale middenvelder', 'aanvallende middenvelder', 'linksbuiten', 'spits', 'rechtsbuiten'];
  var KIES = NAAM.map(function(n, q){ return q === 2 ? 'eerste ' + n : q === 3 ? 'tweede ' + n : n; });
  var LEEG = ['Keeper', 'Linksachter', 'Centraal', 'Centraal', 'Rechtsachter', 'Verdedigend', 'Centraal', 'Aanvallend', 'Linksbuiten', 'Spits', 'Rechtsbuiten'];
  var STAAND = [[50, 90], [15, 67], [35.6, 76], [64.4, 76], [85, 67], [50, 54], [21, 45], [79, 45], [16, 19], [50, 14], [83, 19]], LIGGEND = [[9, 50], [29, 14], [26, 38], [26, 63], [29, 87], [46, 50], [60, 23], [60, 77], [82, 15], [90, 50], [82, 86]];
  var GETAL = ['geen', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf'];

  /* ---------- wat er open staat ---------- */
  var naBord = null, dlg = null, S = null, D = null, van = null, bordje = false, sleutel = '', scherm = '', m = {}, vr = null, klokT = 0, autoT = 0, foto = null, WIN = [], PER = [], STER = null, vorige = '';
  function $(q, e){ return (e || S).querySelector(q); }
  function $$(q, e){ return [].slice.call((e || S).querySelectorAll(q)); }
  function groot(t){ return t.charAt(0).toUpperCase() + t.slice(1); }
  function getal(n){ return GETAL[n] || String(n); }
  /* de server rekent in Nederlandse tijd; een laptop die ergens anders staat ingesteld ook */
  function lok(t){ return new Date(t + C.verschil(t)); }
  function dag(t, kort){ var d = lok(t); return (kort ? '' : DAG[d.getUTCDay()] + ' ') + d.getUTCDate() + ' ' + MND[d.getUTCMonth()]; }
  function uur(t){ var d = lok(t); return d.getUTCHours() + '.' + String(d.getUTCMinutes()).padStart(2, '0') + ' uur'; }
  function moment(t){ return dag(t) + ', ' + uur(t); }
  /* de dagen waarop de docent het in de les laat zien */
  function lesTekst(){ var a = lok(D.les), b = lok(D.thuis); return D.les >= D.thuis || a.getUTCDate() === b.getUTCDate() && a.getUTCMonth() === b.getUTCMonth() ? 'Op ' + dag(D.les) : 'Tussen ' + (a.getUTCMonth() === b.getUTCMonth() ? a.getUTCDate() : dag(D.les, 1)) + ' en ' + dag(D.thuis, 1); }
  function lijst(l){ return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1]; }
  function versch(l, f){ var u = {}; l.forEach(function(s){ var k = f(s); if (k) u[k] = 1; }); return Object.keys(u).length; }
  function komma(n){ return (+n || 0).toFixed(1).replace('.', ','); }
  function tel(n, een, meer){ return n + ' ' + (n === 1 ? een : meer); }
  function ic(n, maat){ return C.icoon ? C.icoon(n, maat || 24) : ''; }
  function achternaam(n){ return n.slice(n.indexOf(' ') + 1); }
  function naam2(s){ var i = s.naam.indexOf(' '); return i < 0 ? esc(s.naam) : esc(s.naam.slice(0, i)) + '<br>' + esc(s.naam.slice(i + 1)); }
  function div(s){ return C.divNaam(s.div); }
  function slot(){ return 'cb-elf-' + ((K.club && K.club.gemaakt) || ''); }
  function lees(){ var x = null; try { x = JSON.parse(K.ls(slot()) || 'null'); } catch (e){} return x && x.j === (D && D.jaar) && x.m ? x : { j: D && D.jaar, m: {} }; }
  /* m: { q: { nr, naam } }. ingeleverd: de leerling sloot zijn biljet af */
  function bewaar(ingeleverd){ if (bordje) return; var x = { j: D.jaar, m: {} }; Object.keys(m).forEach(function(q){ x.m[V[q]] = [m[q].nr, m[q].naam]; }); if (ingeleverd) x['in'] = 1; K.ls(slot(), JSON.stringify(x)); }
  function aantal(){ return Object.keys(m).length; }

  /* ---------- gezichtjes ---------- */
  var urls = {};
  function url(svg){ return 'data:image/svg+xml,' + encodeURIComponent(svg.indexOf('xmlns=') < 0 ? svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"') : svg); }
  function blij(naam, kit){
    var A = window.AVATAR, oud = A.svg; A.svg = function(a, b, c, y){ return oud.call(A, a, b, c, Object.assign({ stemming: 'blij' }, y)); };
    try { return kit ? C.gezichtTenue(naam, 240, kit, true) : A.svg(naam, 240); } finally { A.svg = oud; }
  }
  function kitVan(s){ if (!s.club) return null; var t = C.tenues(s.club); return s.rol === 'K' && t.keeper ? t.keeper : t.thuis; }
  /* zo ziet een kandidaat eruit tot de onthulling: op het biljet, op het veld en op het bord hetzelfde, zonder iets van zijn club */
  function kaal(s, kl){ var k = 'k' + s.naam; urls[k] = urls[k] || url(window.AVATAR.svg(s.naam, 240)); return '<span class="ej-schijf ' + (kl || '') + '" style="--r:#83A5F2"><img alt="" draggable="false" src="' + urls[k] + '"></span>'; }
  function schijf(s, kl, ring){ return '<span class="ej-schijf ' + (kl || '') + '" style="--r:' + (ring || (s.kit ? s.kit.k1 : '#83A5F2')) + '"><img alt="" draggable="false" src="' + s.beeld + '"></span>'; }
  function goudRing(s, kl){ return schijf(s, 'ej-goud ' + (kl || ''), '#EA9836'); }
  function club(s){ return s.club ? '<span class="ej-club"><img alt="" src="' + url(C.clubLogo(s.club, 96)) + '">' + esc(s.club.naam) + '</span>' : ''; }

  /* ---------- cijfers ---------- */
  function cijfers(s){ var l = [], ach = s.nul != null; if (ach) l.push([s.nul, 'keer de nul', 'keer de nul']); if (s.rol !== 'K'){ l.push([s.g, 'goal', 'goals']); l.push([s.a, 'assist', 'assists']); } l.push([s.w, 'wedstrijd', 'wedstrijden']); return l; }
  function mooi(s){ return (s.c >= 7 ? [[komma(s.c), 'gemiddeld cijfer', 'gemiddeld cijfer']] : []).concat(cijfers(s).filter(function(q){ return q[0] >= 2 || q[1] === 'wedstrijd'; })); }
  function woord(q){ return q[0] === 1 ? q[1] : q[2]; }
  /* wat hij deed, in een zin die altijd klopt. Wat er niet was, staat er niet */
  function deed(s, wie){
    var l = []; if (s.g) l.push('maakte ' + tel(s.g, 'goal', 'goals')); if (s.a) l.push('gaf ' + tel(s.a, 'assist', 'assists')); if (s.nul) l.push('hield ' + s.nul + ' keer de nul'); var w = tel(s.w, 'wedstrijd', 'wedstrijden');
    return (wie || 'Hij') + ' ' + (l.length ? lijst(l) + ' in ' + w : 'speelde ' + w) + '.';
  }
  function waarom(){ return D.door === 'stemmen' ? 'Van alle winnaars kreeg hij op zijn plek het grootste deel van de stemmen.' : 'Zijn cijfers staken het verst uit boven die van de andere spelers op zijn plek.'; }

  /* ---------- het veld ---------- */
  var VINK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 13l5 5 9-11" fill="none" stroke="#14224C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var LIJN = '<svg class="ej-lijn" viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="#2A5AE0"><path d="M0 0h100v15H0zM0 30h100v15H0zM0 60h100v15H0zM0 90h100v15H0zM0 120h100v15H0z"/></g><g fill="none" stroke="#FBF6F1" stroke-opacity=".5" stroke-width=".7"><path d="M4 4h92v142H4zM4 75h92M26 4v20h48V4M38 4v8h24V4M26 146v-20h48v20M38 146v-8h24v8"/><circle cx="50" cy="75" r="13"/></g></svg>';
  var LIJNL = '<svg class="ej-lijn" viewBox="0 0 192 95" preserveAspectRatio="none" aria-hidden="true"><g fill="#2A5AE0"><path d="M0 0h19.2v95H0zM38.4 0h19.2v95H38.4zM76.8 0h19.2v95H76.8zM115.2 0h19.2v95h-19.2zM153.6 0h19.2v95h-19.2z"/></g><g fill="none" stroke="#FBF6F1" stroke-opacity=".5" stroke-width=".5"><path d="M3 3h186v89H3zM96 3v89M3 22h24v51H3M3 34h10v27H3M189 22h-24v51h24M189 34h-10v27h10"/><circle cx="96" cy="47.5" r="14"/></g></svg>';
  /* f(q) geeft { s, kaal, kl, tik, knop, nu, land, goud } of niets voor een lege plek */
  function veld(f, lig){
    var A = lig ? LIGGEND : STAAND;
    return '<div class="ej-veld">' + (lig ? LIJNL : LIJN) + V.map(function(v, q){
      var p = f(q) || {}, t = p.knop ? 'button' : 'div', s = p.s;
      return '<' + t + ' class="ej-plek ' + (p.kl || '') + '" data-q="' + q + '"' + (p.knop ? ' type="button" aria-label="' + esc(groot(KIES[q]) + (s ? ': ' + s.naam + '. Tik om te wijzigen' : ': nog leeg. Tik om te kiezen')) + '"' : '') + (p.nu ? ' aria-current="true"' : '') + ' style="left:' + A[q][0] + '%;top:' + A[q][1] + '%;--i:' + (p.i || 0) + '">' +
        (s ? (p.kaal ? kaal(s, p.land ? 'ej-land' : '') : p.goud ? goudRing(s) : schijf(s)) + '<span class="ej-nm">' + esc(achternaam(s.naam)) + '</span>' : '<span class="ej-gat">' + (p.knop ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="#FBF6F1" stroke-width="3" stroke-linecap="round"/></svg>' : '') + '</span><span class="ej-leegtekst">' + LEEG[q] + '</span>') + (p.tik ? '<span class="ej-tik">' + VINK + '</span>' : '') + '</' + t + '>';
    }).join('') + '</div>';
  }
  function smal(){ return S.clientWidth <= 760; }
  function staand(){ return S.clientWidth / S.clientHeight <= 1; }
  function toon(h){ S.innerHTML = h; }
  function focus(q){ var e = $(q); if (e) e.focus({ preventScroll: true }); }
  var SLUIT = '<button type="button" class="ej-sluit" data-ej="sluit" aria-label="Sluiten" title="Sluiten"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>';

  /* ================= stemmen ================= */
  var rij = Promise.resolve(), mis = '', open = 0;
  function volgende(q){ for (var i = 1; i <= N; i++) if (!m[(q + i) % N] && PER[(q + i) % N].length) return (q + i) % N; return -1; }
  function vragen(){ return PER.filter(function(l){ return l.length; }).length; }
  function stipjes(){ return '<span class="ej-stipjes" aria-hidden="true">' + V.map(function(v, q){ return '<i class="' + (m[q] ? 'ej-vol' : '') + (q === vr.q ? ' ej-nu' : '') + '"></i>'; }).join('') + '</span>'; }
  function kaart(s, q){
    var aan = m[q] && m[q].nr === s.nr;
    return '<button type="button" class="ej-kaart' + (s.jij ? ' ej-eigen' : '') + '" data-kies="' + s.nr + '" aria-pressed="' + !!aan + '"' + (s.jij ? ' aria-disabled="true"' : '') + '><span class="ej-band"><svg viewBox="0 0 200 88" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-10 88L70-10h34L6 88zM60 88L140-10h14L74 88z" fill="#FBF6F1" opacity=".2"/></svg></span>' + kaal(s) +
      '<span class="ej-in"><span class="ej-naam">' + esc(s.naam) + '</span><span class="ej-div">' + esc(div(s)) + '</span><span class="ej-cijfers"><span class="ej-groot">Cijfer</span><b class="ej-groot">' + komma(s.c) + '</b>' + cijfers(s).map(function(c){ return '<span>' + groot(c[2]) + '</span><b>' + c[0] + '</b>'; }).join('') + '</span>' +
      '<span class="ej-kies">' + (s.jij ? 'Jouw kandidaat' : aan ? VINK + 'Jouw keuze' : 'Kies') + '</span></span></button>';
  }
  function voetje(){
    var x = vr.meld; if (!x) return '<button type="button" class="ej-knop ej-stil" data-ej="uitleg">Hoe werkt dit?</button><span>Cijfers tot en met ' + dag(D.peil, 1) + '. Elke keuze is meteen bewaard.</span>';
    if (x.eigen) return '<div class="ej-melding" role="status"><span><b>' + esc(x.eigen) + ' speelt bij jou.</b> Mooi dat hij kandidaat is! Op je eigen spelers stem je niet, dat is eerlijk voor iedereen. Andere clubs kunnen wel op hem stemmen.</span></div>';
    return '<div class="ej-melding" role="alert"><span>' + esc(x.tekst) + '</span></div>';
  }
  function uitVier(q){ var n = versch(PER[q], function(s){ return s.div; }), a = PER[q].length; return groot(getal(a)) + (a === 1 ? ' speler' : ' spelers') + (n > 1 ? ' uit ' + getal(n) + ' divisies' : '') + '. Wie had het beste jaar?'; }
  function blader(k){ return '<div class="' + k + '"><button type="button" class="ej-knop" data-ej="vorige"' + (vr.q ? '' : ' disabled') + '>Vorige</button><button type="button" class="ej-knop" data-ej="volgende">' + (m[vr.q] ? 'Volgende' : 'Overslaan') + '</button></div>'; }
  function stemScherm(){
    if (vr['in']) return binnen();
    var n = aantal(), vol = n >= vragen(), klaar = vol && !vr.open || vr.na, q = vr.q, tot = moment(D.dicht), nog = vragen() - n, rechts, kn;
    var veldh = veld(function(i){ return PER[i].length ? { s: m[i], kaal: 1, knop: 1, nu: i === q && (vr.open || !smal()) && !klaar, land: vr.net === i } : null; });
    if (klaar && !smal() || vr.na) rechts = '<div class="ej-vraag"><div class="ej-klaar"><h2 tabindex="-1">' + (vol ? 'Je elftal staat' : 'Nog ' + nog + (nog === 1 ? ' plek' : ' plekken') + ' leeg') + '</h2>' + ploeg() + '<p>' + (vol ? 'Mooie ploeg. Tik op een speler op het veld als je nog wilt wisselen. Tevreden? Lever dan je stem in.' : 'Dat mag. Bij een lege plek stem je niet mee. Je kunt ook eerst nog verder kiezen.') + '</p><div class="ej-rijtje"><button type="button" class="ej-knop ej-hoofd" data-ej="inleveren">' + ic('stemmen', 24) + 'Stem inleveren</button>' + (vol ? '' : '<button type="button" class="ej-knop" data-ej="verder">Verder kiezen</button>') + '</div><p>Ook na het inleveren kun je nog wijzigen, tot ' + tot + '.</p>' + (vr.meld ? voetje() : '') + '</div></div>';
    else rechts = '<section class="ej-vraag' + (vr.open || !smal() ? '' : ' ej-dicht') + (vr.wissel ? ' ej-wissel' : '') + '" aria-labelledby="ejVk"><div class="ej-telkop"><button type="button" class="ej-knop" data-ej="veld">Naar het veld</button>' + stipjes() + '</div><div class="ej-vkop"><div><h2 id="ejVk" tabindex="-1">Kies je ' + KIES[q] + '</h2><p class="ej-wie">' + uitVier(q) + '</p></div>' + blader('ej-blader') + '</div><div class="ej-vier ej-neutraal">' + PER[q].map(function(s){ return kaart(s, q); }).join('') + '</div>' + blader('ej-blader2') + '<div class="ej-voet" aria-live="polite">' + voetje() + '</div></section>';
    kn = smal() ? (vol ? '<button type="button" class="ej-knop ej-hoofd" data-ej="inleveren">Stem inleveren</button>' : n ? '<div class="ej-twee"><button type="button" class="ej-knop" data-ej="afronden">Inleveren</button><button type="button" class="ej-knop ej-hoofd" data-ej="verder">Verder kiezen</button></div>' : '<button type="button" class="ej-knop ej-hoofd" data-ej="verder">Begin bij de ' + KIES[Math.max(0, volgende(N - 1))] + '</button>') : klaar ? '' : '<button type="button" class="ej-knop" data-ej="afronden"' + (n ? '' : ' disabled') + '>Stem inleveren</button>';
    var oud = $('.ej-vol100'), sc = oud ? oud.scrollTop : 0;
    toon('<div class="ej-vol100"' + (vr.uit ? ' inert' : '') + '><div class="ej-stem"><header><div><h1 tabindex="-1">Elftal van het jaar</h1><p>Kies de beste elf spelers uit alle divisies. Stemmen kan tot ' + tot + '.</p></div><div class="ej-voort">' + stipjes() + '<span>' + n + ' van ' + vragen() + ' gekozen</span></div>' + SLUIT + '</header><div class="ej-links">' + veldh + (smal() && vr.meld && !vr.open ? voetje() : '') + kn + '</div>' + rechts + '</div></div>' + (vr.uit ? uitleg() : ''));
    $('.ej-vol100').scrollTop = sc; vr.net = -1; vr.wissel = 0;
  }
  /* de elf van de leerling zelf. Geen oordeel, geen vergelijking met anderen */
  function ploeg(){
    var l = Object.keys(m).map(function(q){ return m[q]; }), top = l.slice().sort(function(a, b){ return b.c - a.c; })[0], n = versch(l, function(s){ return s.div; });
    return '<div class="ej-ploeg"><div class="ej-elfrij" aria-hidden="true">' + V.map(function(v, q){ return m[q] ? kaal(m[q]) : '<i></i>'; }).join('') + '</div>' + (l.length > 1 ? '<ul><li><b>' + n + '</b> ' + (n === 1 ? 'divisie' : 'divisies') + ' in jouw ploeg</li><li><b>' + komma(top.c) + '</b> het hoogste cijfer, van ' + esc(top.naam) + '</li></ul>' : '') + '</div>';
  }
  function uitleg(){
    return '<div class="ej-uitleg" data-ej="uitlegweg"><div role="dialog" aria-modal="true" aria-labelledby="ejUitK"><h2 id="ejUitK" tabindex="-1">Hoe werkt dit?</h2><dl><dt>Hoe zijn deze spelers gekozen?</dt><dd>We kijken hoeveel beter een speler was dan de andere spelers op zijn plek in zijn eigen divisie. Zo kan een speler uit elke divisie kandidaat zijn.</dd><dt>Waarom zie ik geen club?</dt><dd>Zo kies je op wat een speler liet zien. Bij de onthulling zie je de club van elke winnaar.</dd><dt>Wat is het cijfer?</dt><dd>Het gemiddelde rapportcijfer uit zijn competitiewedstrijden van dit schooljaar.</dd><dt>Wat is de nul?</dt><dd>Zo vaak kreeg zijn club geen tegengoal toen hij meedeed.</dd><dt>Ziet iemand mijn stem?</dt><dd>Nee. Ook de tussenstand blijft geheim. Stemmen er op een plek minder dan ' + getal(D.grens) + ' clubs, dan beslissen daar de cijfers.</dd></dl><button type="button" class="ej-knop ej-hoofd" data-ej="uitlegweg">Duidelijk</button></div></div>';
  }
  function besteKaart(){ var s = D.beste; if (!s) return ''; s.kit = s.kit || kitVan({ club: K.club, rol: s.rol }); s.beeld = s.beeld || url(blij(s.naam, s.kit)); return '<section class="ej-beste">' + schijf(s) + '<div><p class="ej-hand">de beste van jouw club dit jaar</p><h2>' + esc(s.naam) + '</h2><ul>' + mooi(s).map(function(q){ return '<li><b>' + q[0] + '</b> ' + woord(q) + '</li>'; }).join('') + '</ul></div></section>'; }
  /* na het inleveren, als de stembus dicht is, en voor een club die niet kan stemmen */
  function binnen(){
    var nu = D.fase === 'stemmen', mag = nu && D.mag, n = aantal(), kop, zin;
    if (nu && !mag){ kop = 'Je kunt nu niet stemmen'; zin = D.niet; }
    else if (nu){ kop = 'Je stem is binnen'; zin = 'Bedankt! ' + (n >= vragen() ? 'Je ' + getal(n) + ' keuzes tellen mee.' : 'Alles wat je koos, telt mee.') + ' Niemand ziet op wie je stemde.'; }
    else { kop = 'De stembus is dicht'; zin = n ? 'Dit is het elftal waar jij op stemde. Wijzigen kan niet meer.' : 'De onthulling is er voor iedereen, ook als je niet stemde. Je keuzes zie je alleen op het apparaat waarop je stemde.'; }
    toon('<div class="ej-vol100"><div class="ej-binnen">' + SLUIT + '<div>' + veld(function(i){ return { s: m[i], kaal: 1 }; }) + '</div><div class="ej-rechts"><div><h1 tabindex="-1">' + kop + '</h1><p class="ej-lead">' + esc(zin) + '</p></div>' +
      '<div class="ej-wanneer"><div><b>In de les</b><span>' + lesTekst() + ' onthult je docent de elf op het bord.</span></div><div><b>Thuis</b><span>' + groot(dag(D.thuis)) + ' om ' + uur(D.thuis) + ' zie je alles zelf in Clubbaas.</span></div></div>' + besteKaart() +
      '<div class="ej-rijtje">' + (mag ? '<button type="button" class="ej-knop" data-ej="wijzig">Mijn stem wijzigen</button><span class="ej-noot">Dat kan tot ' + moment(D.dicht) + '.</span>' : '<button type="button" class="ej-knop" data-ej="sluit">Terug naar Clubbaas</button>') + '</div></div></div></div>');
  }
  function stopAuto(){ clearTimeout(autoT); if (vr) vr.wacht = -1; }
  /* de keuzes gaan een voor een naar de server, in de volgorde van tikken. Lukt er een niet, dan staat het veld weer zoals de server het heeft */
  function stuur(q, nr){
    open++; rij = rij.then(function(){ return K.api('/elfjaar', { vraag: V[q], keuze: nr }); }).then(function(j){
      open--; if (j && j.ok && K.liga && K.liga.elfjaar) K.liga.elfjaar.n = Object.keys(j.mijn || {}).length;   /* de kaart in het clubhuis telt meteen mee */
      if (!dlg || !D || D.fase !== 'stemmen') return; if (j && j.ok) return;
      mis = j && j.fout && j._status ? groot(j.fout.replace(/\.$/, '')) + '.' : 'Bewaren lukte niet. Kijk of je internet het doet en kies opnieuw.'; if (j && (j.dicht || j.weg)) return laad('stem', mis); delete m[q]; vr['in'] = 0; stopAuto(); vr.q = q; vr.open = true; vr.na = false; vr.meld = { tekst: mis }; bewaar(); stemScherm();
    }, function(){ open--; });
  }
  function kiesKaart(nr, t){
    var q = vr.q, s = PER[q].filter(function(x){ return x.nr === nr; })[0], was = m[q], wacht = vr.wacht === q; if (!s) return;
    /* de tweede tik van een dubbelklik: op dezelfde kaart, of net na het doorspringen */
    if (wacht && was === s || t - (vr.sprong || 0) < 350) return; stopAuto(); var weer = '[data-kies="' + nr + '"]';
    if (s.jij){ vr.meld = { eigen: s.naam }; stemScherm(); return focus(weer); }
    if (was === s){ vr.meld = null; stemScherm(); return focus(weer); }
    vr.meld = null; m[q] = s; vr.net = q; vr.open = true; bewaar(); stuur(q, nr); stemScherm(); focus(weer);
    if (!was || wacht){ vr.wacht = q; autoT = setTimeout(function(){ vr.wacht = -1; if (scherm !== 'stem' || vr.q !== q || !vr.open && smal() || vr.uit) return; var n = volgende(q); if (n < 0){ vr.open = false; stemScherm(); focus('.ej-klaar h2'); } else { naarVraag(n); vr.sprong = Date.now(); } }, 800); }
  }
  function naarVraag(q){ stopAuto(); vr.sprong = 0; vr.q = q; vr.open = true; vr.na = false; vr.meld = null; vr.wissel = 1; stemScherm(); var v = $('.ej-vraag'); if (v) v.scrollTop = 0; focus('#ejVk'); }
  function stap(q, r){ do q += r; while (q >= 0 && q < N && !PER[q].length); return q; }
  function stemDoe(d){
    stopAuto(); var q;
    if (d === 'uitleg'){ vr.uit = true; stemScherm(); focus('.ej-uitleg h2'); }
    else if (d === 'uitlegweg'){ vr.uit = false; stemScherm(); focus('[data-ej=uitleg]'); }
    else if (d === 'veld'){ vr.open = false; vr.meld = null; stemScherm(); focus('h1'); }
    else if (d === 'vorige'){ q = stap(vr.q, -1); naarVraag(q < 0 ? vr.q : q); }
    else if (d === 'volgende'){ q = stap(vr.q, 1); if (q < N) return naarVraag(q); if (aantal() < vragen() && !smal()) vr.na = true; else vr.open = false; stemScherm(); focus(smal() ? 'h1' : '.ej-klaar h2'); }
    else if (d === 'verder'){ q = m[vr.q] || !PER[vr.q].length ? volgende(vr.q) : vr.q; naarVraag(q < 0 ? 0 : q); }
    else if (d === 'afronden'){ vr.na = true; stemScherm(); focus('.ej-klaar h2'); }
    else if (d === 'inleveren') inleveren();
    else if (d === 'wijzig'){ if (Date.now() - (vr.klaarOp || 0) < 700) return; /* een dubbele tik op Stem inleveren */ vr['in'] = 0; vr.open = false; vr.na = false; if (aantal() < vragen()) vr.q = Math.max(0, volgende(N - 1)); bewaar(); stemScherm(); focus(smal() ? 'h1' : $('#ejVk') ? '#ejVk' : '.ej-klaar h2'); }
  }
  /* pas 'binnen' zeggen als de server alles heeft */
  function inleveren(){
    var b = $('[data-ej=inleveren]'); mis = ''; if (b) b.disabled = true;
    rij.then(function(){ if (!dlg || scherm !== 'stem' || mis || D.fase !== 'stemmen') return; vr.klaarOp = Date.now(); vr['in'] = 1; vr.na = false; vr.open = false; vr.meld = null; bewaar(1); binnen(); focus('h1'); confetti(S, 70); });
  }

  /* ================= confetti: valt een keer en is dan weg ================= */
  var confNr = 0;
  function confetti(el, n){
    if (RUST) return; var c = document.createElement('canvas'), b = el.clientWidth, h = el.clientHeight, g = c.getContext('2d'), mt = Math.max(0.6, Math.min(b, h) / 760), kl = ['#EA9836', '#F26749', '#FBF6F1', '#83A5F2', '#FCDED6'], l = [], i, t0 = 0, nr = ++confNr; c.className = 'ej-conf'; c.width = b; c.height = h; c.setAttribute('aria-hidden', 'true'); $$('canvas.ej-conf', el).forEach(function(x){ x.remove(); }); el.appendChild(c);
    for (i = 0; i < n; i++) l.push({ x: Math.random() * b, y: -Math.random() * h * 0.7 - 20, v: (170 + Math.random() * 190) * mt, w: Math.random() * 6, s: (7 + Math.random() * 9) * mt, k: kl[i % 5], d: Math.random() * 40 });
    requestAnimationFrame(function f(t){ if (!c.isConnected || nr !== confNr) return c.remove(); var dt = t0 ? Math.min(0.05, (t - t0) / 1000) : 0, leeft = false; t0 = t; g.clearRect(0, 0, b, h); l.forEach(function(q){ q.y += q.v * dt; q.w += dt * 5; if (q.y < h + 20) leeft = true; g.save(); g.translate(q.x + Math.sin(q.w * 0.6) * q.d, q.y); g.rotate(q.w * 0.7); g.scale(1, Math.cos(q.w)); g.fillStyle = q.k; g.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * 0.66); g.restore(); }); if (leeft) requestAnimationFrame(f); else c.remove(); });
  }

  /* ================= de foto =================
     Eerst plat (dat is er meteen), en op een computer met een videokaart daarna in 3D. zwaar: ook zonder videokaart in 3D proberen, dat mag alleen als de
     leerling zelf de foto opent. foto: { url, canvas, echt } */
  var laadt = {};
  function haal(src, is, f){ if (is()) return f(); if (laadt[src]) return laadt[src].push(f); var l = laadt[src] = [f], el = document.createElement('script'), t, af = function(){ if (laadt[src] !== l) return; clearTimeout(t); delete laadt[src]; if (!is()) el.remove(); l.forEach(function(g){ g(); }); }; t = setTimeout(af, 15000); el.src = src; el.onload = el.onerror = af; document.head.appendChild(el); }
  function fotoZet(c, echt){ return new Promise(function(k){ c.toBlob(function(b){ if (!b || !foto) return k(); if (foto.url) URL.revokeObjectURL(foto.url); foto.url = URL.createObjectURL(b); foto.canvas = c; foto.echt = echt; $$('.ej-foto img').forEach(function(i){ i.src = foto.url; }); k(); }, 'image/jpeg', 0.92); }); }
  function fotoMaak(zwaar){
    if (!foto) foto = {}; var mijn = foto;
    var plat = foto.plat = foto.plat || new Promise(function(k){ haal('clubbaas-elfjaar-foto.js', function(){ return !!window.CBELFFOTO; }, k); }).then(function(){ if (window.CBELFFOTO && foto === mijn) return CBELFFOTO.plat(fotoWin()).then(function(c){ if (!mijn.echt && foto === mijn) return fotoZet(c, false); }); });
    if (!foto.drie || zwaar && !foto.zwaar){ foto.zwaar = zwaar; foto.drie = Promise.all([plat, mijn.drie]).then(function(){
      if (mijn.echt || foto !== mijn || !window.CBELFFOTO || !K.kan3d()) return;
      return new Promise(function(k){ K.met3d(k, k); }).then(function(){ return new Promise(function(k){ haal('clubbaas-toneel.js', function(){ return !!window.TONEEL; }, function(){ haal('clubbaas-doek.js', function(){ return !!window.CBW_DOEK; }, k); }); }); }).then(function(){
        var T = window.TONEEL; if (!T || foto !== mijn) return; T.uit = !K.kan3d(); if (!T.kan() || T.software() && !zwaar) return;
        return CBELFFOTO.echt(fotoWin()).then(function(c){ if (c && foto === mijn) return fotoZet(c, true); });
      });
    }); }
    return foto.drie;
  }
  function fotoWin(){ return WIN.map(function(s){ return s && { naam: s.naam, kit: s.kit, club: s.club ? s.club.naam : '', ster: s === STER, blij: s.svg }; }); }
  /* een lange clubnaam staat er kleiner, zodat hij heel blijft */
  function klein(t){ return '<small' + (t.length > 15 ? ' class="ej-lang"' : '') + '>' + esc(t) + '</small>'; }
  function fotoHtml(namen){
    return '<div class="ej-foto"><img alt="Elftalfoto: elf gezichtjes in het tenue van hun eigen club, met achter hen een vol stadion en een spandoek met Elftal van het jaar."' + (foto && foto.url ? ' src="' + foto.url + '"' : ' src="beeld/clubbaas-elfjaar.webp"') + '>' + (namen && window.CBELFFOTO ? CBELFFOTO.bordjes(fotoWin()).map(function(b, i){ var top = b.soort === 'top';
      return '<span class="ej-bordje' + (top ? ' ej-top' : b.soort === 'voor' ? ' ej-voor' : '') + '" style="left:' + (b.x * 100).toFixed(2) + '%;top:' + (b.y * 100).toFixed(2) + '%;--i:' + i + '">' + esc(b.naam) + (top || !b.club ? '' : klein(b.club)) + '</span>' + (top && b.club ? '<span class="ej-bordje ej-voor" style="left:50%;top:86.48%;--i:' + i + '">' + klein(b.club) + '</span>' : ''); }).join('') : '') + '</div>';
  }

  /* ================= de onthulling =================
     stappen: begin | per plek kand, spot, win | na de verdediging, het middenveld en de aanval het veld | aankondiging, zoeken, speler van het jaar | slot
     ['win', q, ms, van]: op win, veld en jaar wacht de show op een tik. Met Speel vanzelf gelden daar de tijden */
  var ST = [], WACHT = /win|veld|jaar/, gala = null;
  function stappen(){
    ST = [['begin']]; var van0 = 0; V.forEach(function(v, q){
      if (WIN[q]) ST.push(['kand', q, 4200], ['spot', q, 2200], ['win', q, 5000]);
      if ((q === 4 || q === 7 || q === 10) && WIN.slice(van0, q + 1).some(Boolean)){ ST.push(['veld', q, [3500, 3200, 5000][q === 4 ? 0 : q === 7 ? 1 : 2], van0]); van0 = q + 1; }
    }); if (STER) ST.push(['roep', 0, 3200], ['zoek', 0, 2800], ['jaar', 0, 9000]); ST.push(['slot']);
  }
  function galaClub(s){ return '<div class="ej-tekst"><p class="ej-pos">' + (s === STER && ST[gala.n][0] === 'jaar' ? 'Speler van het jaar' : (s.q === 3 ? 'Nog een ' : 'De ') + NAAM[s.q]) + '</p><h2>' + naam2(s) + '</h2>' + club(s) + '<p class="ej-dv">' + esc(div(s)) + '</p>' + (ST[gala.n][0] === 'jaar' ? '<ul class="ej-gcijfers">' + [[komma(s.c), 'gemiddeld cijfer', 'gemiddeld cijfer']].concat(cijfers(s).slice(0, 2)).map(function(c){ return '<li><b>' + c[0] + '</b>' + woord(c) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; }
  function munt(s, goud){ return '<div class="ej-draaibaar"><div class="ej-munt">' + schijf(s, '', goud ? '#EA9836' : '') + kaal(s, 'ej-achter') + '</div></div>'; }
  function galaVolg(q){ var l = PER[q].slice(), k = (q * 3 + 2) % (l.length || 1); return l.slice(k).concat(l.slice(0, k)); }
  function onthuld(n){ var u = {}; ST.slice(0, n + 1).forEach(function(x){ if (x[0] === 'win') u[x[1]] = 1; }); return u; }
  function galaScherm(){
    var x = ST[gala.n], soort = x[0], q = x[1], h = '', lig = !staand(), G = $('.ej-gala');
    if (soort === 'begin') h = '<div class="ej-podium" style="bottom:0"><div class="ej-g-begin"><p class="ej-hand">schooljaar ' + esc(D.jaar) + '</p><h1 tabindex="-1">Elftal van<br>het jaar</h1><p>' + (D.door === 'stemmen' ? 'Jullie kozen. ' : '') + 'Wie staan erin?</p><div class="ej-gstart">' + (gala.weer ? '<button type="button" class="ej-gknop ej-hoofd" data-g="weer">Ga verder waar je was</button><button type="button" class="ej-gknop" data-g="verder">Vanaf het begin</button>' : '<button type="button" class="ej-gknop ej-hoofd" data-g="verder">Begin</button><button type="button" class="ej-gknop" data-g="vanzelf">Speel vanzelf</button>') + (bordje && document.fullscreenEnabled && !document.fullscreenElement ? '<button type="button" class="ej-gknop" data-g="vol">Volledig scherm</button>' : '') + '</div></div></div>';
    if (soort === 'kand' || soort === 'spot') h = '<div class="ej-gkop"><h2>' + (q === 3 ? 'Nog een ' : 'De ') + NAAM[q] + '</h2><p>' + groot(getal(PER[q].length)) + (PER[q].length === 1 ? ' kandidaat' : ' kandidaten, één plek') + '</p></div><div class="ej-podium"><div class="ej-gvier" style="--n:' + PER[q].length + '">' + galaVolg(q).map(function(s, i){ return '<div class="ej-gk" style="--i:' + i + '">' + kaal(s) + '<span class="ej-tx">' + naam2(s) + '</span></div>'; }).join('') + '</div></div>';
    if (soort === 'win') h = '<div class="ej-podium"><div class="ej-gwin">' + munt(WIN[q]) + galaClub(WIN[q]) + '</div></div>';
    if (soort === 'roep') h = '<div class="ej-podium"><div class="ej-groep"><p class="ej-hand">en dan nog één prijs</p><h2>De speler<br>van het jaar</h2></div></div>';
    if (soort === 'veld' || soort === 'zoek'){ var v0 = soort === 'veld' ? x[3] : 99, tot = soort === 'veld' ? q : 10; h = '<div class="ej-gveld ej-' + soort + '">' + veld(function(i){ return i <= tot ? { s: WIN[i], kl: i >= v0 ? 'ej-nieuw' : '', i: i - v0 } : null; }, lig) + '</div>'; }
    if (soort === 'jaar') h = '<div class="ej-gjaar"><div class="ej-stralen"></div><div class="ej-podium"><div class="ej-gwin">' + munt(STER, 1) + galaClub(STER) + '</div></div></div>';
    if (soort === 'slot') h = '<div class="ej-gslot">' + fotoHtml(1) + '<div class="ej-gslijst"><h2>Elftal van het jaar</h2>' + WIN.filter(Boolean).map(function(s){ return '<div>' + (s === STER ? schijf(s, '', '#EA9836') : schijf(s)) + '<span>' + esc(s.naam) + '<small>' + (s.club ? esc(s.club.naam) : esc(div(s))) + '</small></span></div>'; }).join('') + '</div></div>';
    if (!G){ toon('<div class="ej-gala"><div class="ej-doek"></div><div class="ej-baan ej-a"></div><div class="ej-baan ej-b"></div><div class="ej-waas"></div><div class="ej-gin" aria-live="polite"></div><div class="ej-gbalk"></div>' + SLUIT + '</div>'); G = $('.ej-gala'); }
    G.setAttribute('data-s', soort); G.classList.toggle('ej-pauze', gala.pauze);
    /* bij het zoeklicht blijven dezelfde kandidaten staan */
    if (soort !== 'spot' || !$('.ej-gk', G)) $('.ej-gin', G).innerHTML = h;
    galaKnoppen(); clearInterval(gala.tik); if (soort === 'spot') zoeklicht($$('.ej-gk', G)); if (soort === 'zoek') zoeklicht($$('.ej-gveld .ej-plek', G).filter(function(e){ return $('.ej-schijf', e); }));
    confNr++; if (soort === 'jaar') confetti(G, 170); if (soort === 'slot') confetti(G, 70); if (soort === 'veld' && q === 10) confetti(G, 90);
    /* de hele show gezien (of naar het einde gegaan): vanaf nu mogen de namen overal staan */
    if (soort === 'slot') gezien();
  }
  /* het licht springt langs de kandidaten. Waar het stopt, zegt niets over de winnaar: dat doet de munt */
  function zoeklicht(l){ var i, nu = -1; if (l.length < 2) return; function f(){ if (gala.pauze) return; if (nu >= 0) l[nu].classList.remove('ej-aan'); do i = Math.floor(Math.random() * l.length); while (i === nu); nu = i; l[nu].classList.add('ej-aan'); } f(); gala.tik = setInterval(f, RUST ? 700 : 190); }
  function galaKnoppen(){
    var b = $('.ej-gbalk'), x = ST[gala.n][0], u = onthuld(gala.n), a = document.activeElement, act = a && b.contains(a) ? a.getAttribute('data-g') : '';
    b.innerHTML = '<div class="ej-grij" aria-hidden="true">' + WIN.map(function(s, q){ return u[q] ? schijf(s) : '<i></i>'; }).join('') + '</div>' + (x === 'slot' ? '<button type="button" class="ej-gknop" data-g="terug">Terug</button><button type="button" class="ej-gknop" data-g="opnieuw">Opnieuw</button>' + (bordje ? '' : '<button type="button" class="ej-gknop ej-hoofd" data-ej="na">Verder</button>') :
      '<button type="button" class="ej-gknop ej-einde" data-g="slot">' + (gala.zeker ? 'Zeker weten?' : 'Naar het einde') + '</button><button type="button" class="ej-gknop ej-pz" data-g="pauze"' + (loopt() || gala.pauze ? '' : ' style="visibility:hidden"') + '>' + (gala.pauze ? 'Speel door' : 'Pauze') + '</button><button type="button" class="ej-gknop" data-g="terug">Terug</button><button type="button" class="ej-gknop ej-hoofd" data-g="verder">Verder</button>');
    if (act){ var e = $('[data-g=' + act + ']', b); if (e) e.focus({ preventScroll: true }); }
  }
  /* loopt de klok op deze stap, of wacht de show op een tik? */
  function loopt(){ var x = ST[gala.n]; return !!x[2] && (gala.vanzelf || !WACHT.test(x[0])); }
  function klok(ms){ clearTimeout(gala.t); gala.rest = ms; gala.sinds = Date.now(); if (ms && loopt() && !gala.pauze) gala.t = setTimeout(function(){ if (scherm === 'show') naarStap(gala.n + 1); }, ms); }
  /* op het bord: waar de show is, tot het slot. De docent kan na verversen of per ongeluk stoppen verder zonder iets te verklappen */
  function plek(n){ if (!bordje) return 0; try { if (n > 0 && n < ST.length - 1) sessionStorage.setItem('cb-elf-stap', JSON.stringify({ j: D.jaar, n: n })); else if (n != null) sessionStorage.removeItem('cb-elf-stap'); var x = JSON.parse(sessionStorage.getItem('cb-elf-stap') || 'null'); return x && x.j === D.jaar && x.n < ST.length - 1 ? x.n : 0; } catch (e){ return 0; } }
  function naarStap(n){ gala.n = Math.max(0, Math.min(ST.length - 1, n)); if (gala.n) plek(gala.n); gala.weer = gala.n ? 0 : plek(); gala.zeker = 0; gala.sprong = Date.now(); if (!gala.n) gala.pauze = false; galaScherm(); klok(ST[gala.n][2] || 0); if (!S.contains(document.activeElement)) dlg.focus({ preventScroll: true }); }
  /* pauze stopt alleen de klok en het zoeklicht. Wat al in beeld komt, speelt uit: zo is een naam altijd te lezen */
  function galaDoe(d){
    var s = ST[gala.n][0], i, na = Date.now() - gala.sprong;
    if (d === 'stop') return sluit(); if (d === 'blijf') return stopWeg(); if (gala.vraag) return;
    if (d === 'weer') return gala.weer && naarStap(gala.weer);
    if (d === 'vol') return volScherm(true);
    if (d === 'verder' || d === 'vanzelf'){
      if (s === 'slot') return; if (s === 'begin') gala.vanzelf = d === 'vanzelf'; else if (na < (/win|jaar/.test(s) ? 1600 : 700)) return;   /* een dubbele tik mag geen winnaar overslaan */
      i = gala.n + 1; if (s === 'kand') i++; naarStap(i);
    } else if (d === 'terug'){ if (na < 500) return; /* ook hier telt een dubbele tik een keer */ i = gala.n - 1; while (i > 0 && /spot|kand|zoek|roep/.test(ST[i][0])) i--; naarStap(i); }
    else if (d === 'pauze'){ if (!gala.pauze && !loopt()) return; gala.pauze = !gala.pauze; $('.ej-gala').classList.toggle('ej-pauze', gala.pauze); if (gala.pauze){ clearTimeout(gala.t); gala.rest = Math.max(300, gala.rest - (Date.now() - gala.sinds)); } else klok(gala.rest || 300); galaKnoppen(); }
    else if (d === 'slot'){ if (s === 'slot' || s === 'begin') return; var nu = Date.now();
      /* pas bij een tweede, losse tik. Na vier tellen is de vraag weer weg */
      if (gala.zeker){ if (nu - gala.zeker < 600) return; gala.pauze = false; return naarStap(ST.length - 1); }
      gala.zeker = nu; galaKnoppen(); setTimeout(function(){ if (dlg && gala && gala.zeker === nu){ gala.zeker = 0; if (scherm === 'show') galaKnoppen(); } }, 4000); }
    else if (d === 'opnieuw'){ plek(0); naarStap(0); }
  }
  /* op het bord sluit de show niet meteen: een druk op Esc zou de klas anders midden in de onthulling het gewone bord geven */
  function sluitVraag(){
    if (!bordje || scherm !== 'show' || /begin|slot/.test(ST[gala.n][0])) return sluit(); if (gala.vraag) return stopWeg();
    gala.vraag = 1; if (loopt() && !gala.pauze) gala.rest = Math.max(300, gala.rest - (Date.now() - gala.sinds)); clearTimeout(gala.t);
    var e = document.createElement('div'); e.className = 'ej-stop'; e.innerHTML = '<div role="alertdialog" aria-modal="true" aria-labelledby="ejStopK" aria-describedby="ejStopT"><h2 id="ejStopK">Stoppen met de onthulling?</h2><p id="ejStopT">Dan komt het gewone bord in beeld. Je kunt later verder waar je was.</p><div><button type="button" class="ej-gknop ej-hoofd" data-g="blijf">Ga door</button><button type="button" class="ej-gknop" data-g="stop">Stoppen</button></div></div>';
    $('.ej-gala').appendChild(e); focus('[data-g=blijf]');
  }
  function stopWeg(){ var e = $('.ej-stop'); if (e) e.remove(); gala.vraag = 0; if (!gala.pauze) klok(gala.rest || 0); focus('[data-g=verder]'); }
  function galaStop(){ if (gala){ clearTimeout(gala.t); clearInterval(gala.tik); } confNr++; }
  function volScherm(aan){ try { if (aan && dlg.requestFullscreen) dlg.requestFullscreen().catch(function(){}); else if (!aan && document.fullscreenElement) document.exitFullscreen().catch(function(){}); } catch (e){} }
  function gezien(){ if (bordje || !D || K.ls(K.elfGezienSl()) === D.jaar) return; K.ls(K.elfGezienSl(), D.jaar); }

  /* ================= wat een leerling daarna ziet ================= */
  var naKeus = 'elf';
  function boven(tekst){ return '<div class="ej-boven"><button type="button" class="ej-knop ej-stil ej-terug" data-ej="' + (tekst ? 'na' : 'sluit') + '"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' + (tekst || 'Terug naar Clubbaas') + '</button></div>'; }
  function eigen(){ return WIN.filter(function(s){ return s && s.jij; }); }
  function plekNaam(s){ return s.q === 2 || s.q === 3 ? 'een van de twee beste centrale verdedigers' : 'de beste ' + NAAM[s.q]; }
  function naScherm(){
    var eig = eigen(), e0 = eig.indexOf(STER) >= 0 ? STER : eig[0], ook = WIN.filter(function(s){ return s && m[s.q] && m[s.q].naam === s.naam; }), n = aantal(), sc = $('.ej-vol100') ? $('.ej-vol100').scrollTop : 0, nc = versch(WIN.filter(Boolean), function(s){ return s.club && s.club.naam; });
    if (!n) naKeus = 'elf';
    var kop = e0 ? '<section class="ej-trots" style="--k:' + e0.kit.k1 + '"><div class="ej-straal"></div>' + goudRing(e0) + '<div class="ej-donkervlak"><p class="ej-hand">' + (e0 === STER ? 'de speler van het jaar' : eig.length > 1 ? 'jouw spelers' : 'jouw ' + NAAM[e0.q]) + '</p><h1 tabindex="-1">' + (e0 === STER ? esc(e0.naam) + ' is de speler van het jaar!' : esc(lijst(eig.map(function(s){ return s.naam; }))) + (eig.length > 1 ? ' staan' : ' staat') + ' in het elftal van het jaar!') + '</h1><p>' + (eig.length > 1 ? (e0 === STER ? 'Ook ' + esc(lijst(eig.filter(function(s){ return s !== e0; }).map(function(s){ return s.naam; }))) + (eig.length > 2 ? ' staan' : ' staat') + ' in het elftal. ' : '') + 'Ze krijgen een teken op hun spelerskaart. ' : 'Hij krijgt een teken op zijn spelerskaart. ') + esc(e0.club.naam) + ' krijgt er een prijs bij op de erelijst.</p></div></section>' :
      '<section class="ej-trots ej-laag" style="--k:#204ECF"><div class="ej-straal"></div>' + (STER ? goudRing(STER) : '') + '<div class="ej-donkervlak"><p class="ej-hand">de uitslag is er</p><h1 tabindex="-1">Dit is het elftal van het jaar</h1><p>' + (nc > 1 ? 'Spelers van ' + getal(nc) + ' clubs. ' : '') + (STER ? esc(STER.naam) + (STER.club ? ' van ' + esc(STER.club.naam) : '') + ' is de speler van het jaar.' : '') + '</p></div></section>';
    toon('<div class="ej-vol100"><div class="ej-na">' + boven() + kop + '<div>' + (n ? '<div class="ej-schakel" role="group" aria-label="Welk elftal"><button type="button" data-na="elf" aria-pressed="' + (naKeus === 'elf') + '">Het elftal</button><button type="button" data-na="ik" aria-pressed="' + (naKeus === 'ik') + '">Jouw keuzes</button></div>' : '') + veld(function(q){ return naKeus === 'elf' ? { s: WIN[q], tik: ook.indexOf(WIN[q]) >= 0, goud: WIN[q] && WIN[q] === STER } : { s: m[q], kaal: 1, tik: m[q] && ook.indexOf(WIN[q]) >= 0 }; }) + '</div><div class="ej-kol">' +
      (ook.length ? '<section><h2>Die koos jij ook</h2><p>Deze ' + (ook.length === 1 ? 'speler kreeg' : 'spelers kregen') + ' ook jouw stem.</p><ul class="ej-ook">' + ook.map(function(s){ return '<li>' + schijf(s) + '<span>' + esc(s.naam) + '<small>' + NAAM[s.q] + (s.club ? ', ' + esc(s.club.naam) : '') + '</small></span></li>'; }).join('') + '</ul></section>' : n ? '<section><h2>Jij hebt je eigen smaak</h2><p>Al je keuzes waren kandidaat voor het elftal van het jaar. Bekijk jouw ploeg op het veld bij Jouw keuzes.</p></section>' : '') +
      (e0 && STER && e0 !== STER ? '<section class="ej-svj">' + goudRing(STER) + '<div><p class="ej-hand">speler van het jaar</p><h2>' + esc(STER.naam) + '</h2><p>' + (STER.club ? esc(STER.club.naam) + ', ' : '') + esc(div(STER)) + '. ' + waarom() + '</p></div></section>' : e0 ? '' : besteKaart()) +
      '<div class="ej-rijtje"><button type="button" class="ej-knop ej-hoofd" data-ej="show">Bekijk de show</button><button type="button" class="ej-knop" data-ej="krant">Lees de krant</button><button type="button" class="ej-knop" data-ej="foto">De elftalfoto</button></div>' + (n ? '' : '<p class="ej-noot">Stemde je op een ander apparaat? Dan zie je je keuzes daar. De stemmen zelf zijn na het tellen gewist.</p>') + '</div></div></div>');
    $('.ej-vol100').scrollTop = sc;
  }

  /* ================= de krant ================= */
  /* wat er nog bij hoort als deze speler ook de speler van het jaar is */
  function ookSter(s){ return s && s === STER ? ' Hij is ook de speler van het jaar.' : ''; }
  function krantTekst(){
    var w = WIN, b = function(s){ return '<b>' + esc(s.naam) + '</b>'; }, er = function(l){ return l.map(function(q){ return w[q]; }).filter(Boolean); }, van1 = function(s){ return s.club ? ' van ' + esc(s.club.naam) : ' uit de ' + esc(div(s)); };
    var a = [], mi = [], v = [], ver = er([1, 2, 3, 4]), top = ver.slice().sort(function(x, y){ return (y.g + y.a) - (x.g + x.a); })[0], drie = er([8, 9, 10]), vleugel = er([8, 10]);
    if (w[0]) a.push(deed(w[0], b(w[0]) + van1(w[0])) + ' Hij staat op doel in dit elftal.' + ookSter(w[0]));
    if (ver.length) a.push((w[0] ? 'Voor hem ' : 'Achterin ') + (ver.length > 1 ? 'staan ' : 'staat ') + lijst(ver.map(b)) + '.' + (top && top.g + top.a > 2 ? ' ' + deed(top, esc(top.naam)) : '') + ver.map(ookSter).join('').replace('Hij is', esc((ver.filter(function(s){ return s === STER; })[0] || {}).naam || '') + ' is'));
    if (w[5]) mi.push(deed(w[5], b(w[5]) + van1(w[5])) + ' Als verdedigende middenvelder begint hij voor de verdediging.' + ookSter(w[5]));
    if (w[6]) mi.push(b(w[6]) + ' verdeelt het spel. ' + deed(w[6]) + ookSter(w[6]));
    if (w[7]) mi.push('Achter de spits speelt ' + b(w[7]) + '. ' + deed(w[7]) + ookSter(w[7]));
    if (w[9]) v.push(deed(w[9], b(w[9]) + van1(w[9])) + ' Zo\u2019n spits wil elke trainer.' + ookSter(w[9]));
    if (vleugel.length) v.push((w[8] ? 'Links speelt ' + b(w[8]) : '') + (w[8] && w[10] ? ' en rechts ' + b(w[10]) : w[10] ? 'Rechts speelt ' + b(w[10]) : '') + '.' + (vleugel.indexOf(STER) >= 0 ? ' ' + esc(STER.naam) + ' is ook de speler van het jaar.' : ''));
    var som = drie.reduce(function(n, s){ return n + s.g; }, 0), vraag = drie.length === 3 && som ? '<details class="ej-vraagje"><summary>Leesvraag: hoeveel goals maakten deze drie samen?</summary><p>' + lijst(drie.map(function(s){ return esc(s.naam) + ' maakte er ' + s.g; })) + '. Samen zijn dat er ' + som + '.</p></details>' : '';
    if (vraag) v[v.length - 1] += ' ' + lijst(vleugel.map(function(s){ return esc(achternaam(s.naam)) + ' maakte ' + tel(s.g, 'goal', 'goals'); })) + '.';
    return [['Achterin', a, ''], ['Op het middenveld', mi, ''], ['Voorin', v, vraag]].filter(function(x){ return x[1].length; });
  }
  function rijTekst(l){ return l.map(function(q){ return WIN[q]; }).filter(Boolean).map(function(s){ return esc(s.naam); }).join(', '); }
  function krantScherm(){
    var eig = eigen(), b = D.beste, nd = versch(WIN.filter(Boolean), function(s){ return s.div; }), R = window.CBELFFOTO ? CBELFFOTO.rijen(fotoWin()) : null, aantalW = WIN.filter(Boolean).length;
    toon('<div class="ej-vol100"><article class="ej-krant">' + boven('Terug naar het elftal') + '<div class="ej-kop"><strong>De Clubbaas Courant</strong><span>' + groot(dag(D.thuis)) + ' ' + lok(D.thuis).getUTCFullYear() + ', <b>extra editie</b></span></div><div class="ej-opmaak"><div><p class="ej-kicker">Elftal van het jaar</p><h1 tabindex="-1">' + groot(getal(aantalW)) + ' toppers uit ' + (nd > 1 ? getal(nd) + ' divisies' : 'een divisie') + '</h1><figure>' + fotoHtml() + '<figcaption>Het elftal van het schooljaar ' + esc(D.jaar) + '.' + (R ? ' Achter: ' + rijTekst(R.achter) + '. Voor: ' + rijTekst(R.voor) + '.' : '') + '</figcaption></figure></div><aside class="ej-zij">' +
      (STER ? '<section><p class="ej-kicker">Speler van het jaar</p><div class="ej-ster">' + goudRing(STER) + '</div><h2>' + esc(STER.naam) + '</h2><p>' + deed(STER) + ' ' + waarom() + ' Hij speelde ' + (STER.club ? 'voor ' + esc(STER.club.naam) + ' ' : '') + 'in de ' + esc(div(STER)) + '.</p></section>' : '') +
      (eig.length || b ? '<section><p class="ej-hand">over jouw club</p>' + (eig.length ? '<h2>' + esc(lijst(eig.map(function(s){ return s.naam; }))) + (eig.length > 1 ? ' zijn' : ' is') + ' erbij</h2>' + eig.map(function(s){ return '<p>' + esc(s.club.naam) + ' heeft ' + plekNaam(s) + ' van het jaar in huis. ' + deed(s, esc(s.naam)) + '</p>'; }).join('') : '<h2>' + esc(b.naam) + ' was dit jaar de beste van ' + esc(K.club.naam) + '</h2><p>' + deed(b) + '</p>') + '</section>' : '') + '</aside></div>' +
      '<div class="ej-linies">' + krantTekst().map(function(x){ return '<section><h2>' + x[0] + '</h2>' + x[1].map(function(p){ return '<p>' + p + '</p>'; }).join('') + x[2] + '</section>'; }).join('') + '</div></article></div>');
  }

  /* ================= de elftalfoto op A4 ================= */
  var vel = null, velNr = 0;
  function fotoScherm(){
    toon('<div class="ej-vol100"><div class="ej-platen">' + boven('Terug naar het elftal') + '<div><div class="ej-pkop"><div><h1 tabindex="-1">De elftalfoto</h1><p>Voor aan de muur, op A4.</p></div><div class="ej-rijtje"><button type="button" class="ej-knop ej-hoofd" data-ej="print" disabled>Printen</button><button type="button" class="ej-knop" data-ej="plaatje" disabled>Bewaar als plaatje</button></div></div><div class="ej-vel"><p class="ej-laadt" role="status">Even lachen, de foto wordt gemaakt</p></div>' +
      '<ul class="ej-namen">' + WIN.filter(Boolean).map(function(s){ return '<li>' + (s === STER ? schijf(s, '', '#EA9836') : schijf(s)) + '<span>' + esc(s.naam) + '<small>' + (s.club ? esc(s.club.naam) : esc(div(s))) + (s === STER ? ', speler van het jaar' : '') + '</small></span></li>'; }).join('') + '</ul><p class="ej-noot">Het elftal komt ook in je clubboek. Dat gaat open als het schooljaar voorbij is.</p></div></div></div>');
    vel = null; var nr = ++velNr, zet = function(){ if (nr !== velNr || scherm !== 'foto' || !foto || !foto.canvas) return; return CBELFFOTO.a4(fotoWin(), foto.canvas, D.jaar).then(function(c){ if (nr !== velNr || scherm !== 'foto') return; vel = c; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'De elftalfoto met alle namen. Ze staan ook in de lijst hieronder.'); var v = $('.ej-vel'); v.textContent = ''; v.appendChild(c); $$('[data-ej=print],[data-ej=plaatje]').forEach(function(k){ k.disabled = false; }); }); };
    var p = fotoMaak(true); foto.plat.then(zet).then(function(){ return p; }).then(function(){ if (foto && foto.echt) return zet(); }).then(function(){ if (!vel && nr === velNr && scherm === 'foto') $('.ej-laadt').textContent = 'De foto maken lukte niet. Probeer het later nog eens.'; });
  }
  function print(){ if (!vel) return; vel.toBlob(function(b){ if (!b || !dlg) return; var u = URL.createObjectURL(b), f = document.createElement('iframe'); f.className = 'ej-print'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.srcdoc = '<!DOCTYPE html><title>Elftal van het jaar</title><style>@page{size:A4 landscape;margin:0}html,body{margin:0;height:100%}img{display:block;width:100vw;height:100vh;object-fit:contain}</style><img src="' + u + '" alt="">';
    f.onload = function(){ var i = f.contentDocument.images[0], doe = function(){ if (window.CBELFJAAR.proef) return window.CBELFJAAR.proef(f); f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function(){ f.remove(); URL.revokeObjectURL(u); }, 60000); }; if (i.complete && i.naturalWidth) doe(); else i.onload = doe; }; dlg.appendChild(f); }, 'image/png'); }
  function plaatje(){ if (!vel) return; vel.toBlob(function(b){ if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'elftal-van-het-jaar-' + D.jaar + '.png'; dlg.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 10000); }, 'image/png'); }

  /* ================= laden, openen en sluiten ================= */
  function bericht(kop, tekst, weer){ scherm = 'bericht'; toon('<div class="ej-vol100"><div class="ej-bericht"><h1 tabindex="-1">' + esc(kop) + '</h1><p role="status">' + esc(tekst) + '</p><div class="ej-rijtje">' + (weer ? '<button type="button" class="ej-knop ej-hoofd" data-ej="weer">Probeer het opnieuw</button>' : '') + '<button type="button" class="ej-knop" data-ej="sluit">Sluiten</button></div></div></div>'); focus('h1'); }
  /* het antwoord klaarzetten: per plek de kandidaten en de winnaar. Wat de leerling zelf koos, hoort bij een van die kandidaten */
  function klaarzetten(j){
    if (bordje && j.updates) C.zetUpdates(j.updates);   /* staat 3D uit in beheer, dan blijft de foto plat */
    D = j; urls = {}; foto = null; WIN = []; STER = null; var bron = j.vragen || j.kandidaten || [];
    PER = V.map(function(v){ var x = bron.filter(function(y){ return y.v === v; })[0]; return x ? x.k : []; });
    (j.elf || []).forEach(function(s){ var q = V.indexOf(s.v); s.q = q; s.kit = kitVan(s); s.svg = blij(s.naam, s.kit); s.beeld = url(s.svg); WIN[q] = s; if (s.ster) STER = s; }); for (var i = 0; i < N; i++) WIN[i] = WIN[i] || null;
    m = {}; if (bordje) return; var b = lees();
    V.forEach(function(v, q){
      if (j.fase === 'stemmen'){ var nr = (j.mijn || {})[v], k = PER[q].filter(function(x){ return x.nr === nr; })[0]; if (k) m[q] = k; return; }
      var o = b.m[v]; if (!o) return; var k2 = PER[q].filter(function(x){ return x.nr === o[0] && x.naam === o[1]; })[0]; if (k2) m[q] = k2; else if (j.fase === 'wacht') m[q] = { nr: o[0], naam: String(o[1]) };
    });
    if (j.fase === 'stemmen' && j.mag) bewaar(b['in'] && aantal());
  }
  function laad(wat, meld){
    galaStop(); clearTimeout(klokT); stopAuto(); toon('<div class="ej-wacht" role="status">Even laden</div>'); scherm = 'laadt'; vorige = wat;
    var nu0 = dlg; (bordje ? K.api('/elfshow', { sleutel: sleutel }) : K.api('/elfjaar')).then(function(j){
      if (dlg !== nu0) return;
      if (bordje && j && j.mis) K.elfBord(null);   /* de sleutel is vervangen: niet blijven proberen */
      if (!j || j._status === 0 || j.fout) return bericht('Dit lukte niet', j && j.fout && j._status ? groot(j.fout.replace(/\.$/, '')) + '.' : 'Kijk of je internet het doet.', true);
      if (!bordje && !j.fase) return bericht('Elftal van het jaar', 'Er is nu niets te kiezen.');
      klaarzetten(j);
      if (bordje || j.fase === 'uitslag'){ if (!WIN.some(Boolean)) return bericht('Elftal van het jaar', 'Er is nog geen uitslag.', true); return naar(bordje ? 'show' : wat === 'stem' || !wat ? (K.ls(K.elfGezienSl()) === j.jaar ? 'na' : 'show') : wat); }
      var weg = (j.vervallen || []).map(function(v){ return KIES[V.indexOf(v)]; }), eerst = volgende(N - 1);
      vr = { q: Math.max(0, eerst), open: false, na: false, net: -1, wacht: -1, uit: false, meld: weg.length ? { tekst: 'Een speler op wie je stemde, doet niet meer mee. Kies een nieuwe ' + lijst(weg) + '.' } : meld ? { tekst: meld } : null, 'in': j.fase !== 'stemmen' || !j.mag || !!lees()['in'] && !weg.length };
      if (weg.length) vr.q = V.indexOf(j.vervallen[0]); naar('stem');
      /* sluit de stembus terwijl het biljet open staat, dan komt vanzelf het volgende scherm */
      var over = j.fase === 'stemmen' ? j.dicht - K.nu() : 0; if (over > 0 && over < 864e5) klokT = setTimeout(function(){ rij.then(function(){ if (dlg === nu0 && scherm === 'stem') laad('stem'); }); }, over + 1500);
    });
  }
  function naar(w){
    galaStop(); scherm = w; S.setAttribute('data-scherm', w); dlg.classList.toggle('ej-donker', w === 'show');
    if (w === 'stem') stemScherm(); else if (w === 'show'){ stappen(); gala = { n: 0, vanzelf: false, sprong: 0, zeker: 0, pauze: false, t: 0, rest: 0, sinds: 0, tik: 0 }; fotoMaak(); naarStap(0); return focus('.ej-gstart .ej-hoofd'); }
    else { gezien(); if (w === 'krant'){ fotoMaak(); krantScherm(); foto.plat.then(function(){ if (scherm === 'krant' && !$('figcaption').textContent.match(/Achter:/)){ var sc = $('.ej-vol100').scrollTop; krantScherm(); $('.ej-vol100').scrollTop = sc; } }); } else if (w === 'foto') fotoScherm(); else { naScherm(); if (eigen().length) confetti(S, 90); } }
    var v = $('.ej-vol100'); if (v) v.scrollTop = 0; focus('h1');
  }
  function sluit(){ if (!dlg) return; galaStop(); clearTimeout(klokT); clearTimeout(autoT); if (document.fullscreenElement) volScherm(false); var d = dlg; dlg = null; if (d.open) d.close(); d.remove(); document.documentElement.classList.remove('ej-open'); if (foto && foto.url) URL.revokeObjectURL(foto.url); foto = null; vel = null; S = null; scherm = ''; if (van && van.isConnected) van.focus({ preventScroll: true }); if (bordje){ if (K.elfBord()) K.elfBord({ s: sleutel, open: 0 }); var f = naBord; naBord = null; if (f) f(); } else if (/^(huis|krant|erelijst)$/.test(K.scherm)) K.naar(K.scherm, 'stil'); }
  function begin(){
    dlg = document.createElement('dialog'); dlg.className = 'ej'; dlg.tabIndex = -1; dlg.setAttribute('aria-label', 'Elftal van het jaar'); dlg.innerHTML = '<div class="ej-s"></div>'; S = dlg.firstChild; document.body.appendChild(dlg); document.documentElement.classList.add('ej-open'); dlg.showModal();
    dlg.addEventListener('cancel', function(e){ if (e.target !== dlg) return; e.preventDefault(); if (vr && vr.uit && scherm === 'stem') return stemDoe('uitlegweg'); if (scherm === 'krant' || scherm === 'foto') return naar('na'); if (bordje && document.fullscreenElement) return volScherm(false); sluitVraag(); }); dlg.addEventListener('close', function(){ if (dlg) sluit(); });
    dlg.addEventListener('click', klik); dlg.addEventListener('keydown', toets);
  }
  function klik(e){
    var t = e.target, a = t.closest('[data-g]'); if (a) return galaDoe(a.getAttribute('data-g'));
    if ((a = t.closest('[data-na]'))){ naKeus = a.getAttribute('data-na'); naScherm(); return focus('[data-na=' + naKeus + ']'); }
    if ((a = t.closest('[data-kies]'))) return kiesKaart(+a.getAttribute('data-kies'), Date.now());
    if (scherm === 'stem' && (a = t.closest('button.ej-plek'))) return naarVraag(+a.getAttribute('data-q'));
    a = t.closest('[data-ej]'); if (!a || a.classList.contains('ej-uitleg') && t !== a) return; var d = a.getAttribute('data-ej');
    if (d === 'sluit') sluitVraag(); else if (d === 'weer') laad(vorige); else if (/^(na|krant|foto|show)$/.test(d)) naar(d); else if (d === 'print') print(); else if (d === 'plaatje') plaatje(); else stemDoe(d);
  }
  function toets(e){
    if (e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key, knop = e.target.closest && e.target.closest('button,summary');
    if (k === 'Tab' && vr && vr.uit && $('.ej-uitleg')){ e.preventDefault(); return focus('.ej-uitleg .ej-knop'); }
    if (scherm !== 'show') return;
    /* zelf afhandelen: een tweede Esc sluit een venster in de browser anders altijd, zonder te vragen */
    if (k === 'Escape' && bordje && !document.fullscreenElement){ e.preventDefault(); return e.repeat ? undefined : sluitVraag(); }
    if (gala.vraag){ if (k === 'Tab'){ e.preventDefault(); focus(document.activeElement === $('[data-g=blijf]') ? '[data-g=stop]' : '[data-g=blijf]'); } return; }
    if (gala.weer && !gala.n && (k === 'ArrowRight' || k === 'PageDown')){ e.preventDefault(); return galaDoe('weer'); }
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' || k === 'Enter') && !knop){ e.preventDefault(); galaDoe('verder'); }
    else if (k === 'ArrowLeft' || k === 'PageUp'){ e.preventDefault(); galaDoe('terug'); }
    else if (k === 'p' || k === 'P') galaDoe('pauze'); else if (k === 'End'){ e.preventDefault(); galaDoe('slot'); } else if (k === 'Home'){ e.preventDefault(); galaDoe('opnieuw'); } else if (k === 'f' || k === 'F') volScherm(!document.fullscreenElement);
  }
  /* draait de telefoon of verandert het venster van vorm, dan past een andere opstelling beter */
  var vorm = ''; window.addEventListener('resize', function(){ if (!dlg) return; var s = smal() + '|' + staand(); if (vorm && s !== vorm){ if (scherm === 'stem') stemScherm(); else if (scherm === 'show' && /veld|zoek/.test(ST[gala.n][0])) galaScherm(); } vorm = s; });
  window.CBELFJAAR = {
    open: function(wat, knop){ if (dlg) return; van = knop || null; bordje = false; naKeus = 'elf'; begin(); vorm = smal() + '|' + staand(); laad(wat || ''); },
    /* klaar: wat er na het sluiten gebeurt */
    bord: function(s, klaar){ if (dlg) return; van = null; naBord = klaar || null; bordje = true; sleutel = s || ''; K.elfBord({ s: sleutel, open: 1 }); begin(); vorm = smal() + '|' + staand(); laad('show'); },
    kijk: function(){ return dlg && { scherm: scherm, D: D, WIN: WIN, STER: STER, m: m, vr: vr, gala: gala, ST: ST, foto: foto, stap: naarStap, open: open, krant: krantTekst }; }
  };
})();
