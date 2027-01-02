/* Clubbaas: De Clubbaas Courant vanaf update 2.2, en Samen lezen op het digibord. window.CBKRANT.
   Laadt pas als je de krant opent (metKrant in clubbaas.js). Zolang 2.2 dicht is, tekent clubbaas-later.js de oude krant.

   tekenKrant()     de krant in #cb-krant: vier pagina's, het leesscherm, de leestafel (eerdere kranten) en de dichte krant
   bord(div)        Samen lezen op het digibord: voorspellen, lezen, samen antwoorden, praten

   De tekeningen bij een verslag staan in clubbaas-krantkunst.js, de strip, puzzels en moppen in clubbaas-krantpret.js. Ze laden hier
   mee. Lukt dat niet, dan tekenen we de oude plaat en blijft de pret weg.

   De artikelen komen van de server zoals altijd. Elk soort artikel heeft een vaste pagina (pagVan); een soort die we hier niet
   kennen, komt op pagina 2. Wat een artikel mist (oude artikelen), laten we weg: niets hieronder rekent op een nieuw veld.
   De leesvragen, de munten en de tweede kans regelt de server; hier staat alleen hoe ze eruitzien. */
(function(){
  'use strict';
  var K = window.CBKERN, L = window.CBLATER && window.CBLATER.krant; if (!K || !L) return;
  /* pas tekenen als de stijl, de tekeningen en de pret er zijn (of na drie tellen), anders zie je even een kale pagina */
  var klaar = false, wacht = [], nogLos = 1, hier = document.currentScript && document.currentScript.src || 'clubbaas-krant.js';
  function losKlaar(){ if (klaar) return; klaar = true; wacht.splice(0).forEach(function(f){ f(); }); }
  function metStijl(f){ if (klaar) f(); else if (wacht.indexOf(f) < 0) wacht.push(f); }
  function los(naam){
    if (document.querySelector('[href*="' + naam + '"],[src*="' + naam + '"]')) return;
    var css = /css$/.test(naam), el = document.createElement(css ? 'link' : 'script'), url = hier.replace(/clubbaas-krant\.js/, naam);
    nogLos++; el.onload = el.onerror = function(){ if (!--nogLos) losKlaar(); }; if (css){ el.rel = 'stylesheet'; el.href = url; } else el.src = url; document.head.appendChild(el);
  }
  ['clubbaas-krant.css', 'clubbaas-krantpret.css', 'clubbaas-krantkunst.js', 'clubbaas-krantpret.js'].forEach(los);
  if (!--nogLos) losKlaar(); else setTimeout(losKlaar, 3000);
  /* ---------- toestand: blijft staan als de krant zich opnieuw tekent ---------- */
  var S = { pag: 1, tafel: false, lade: false, hulp: false, per: false, nu: 0, uit: null, y: 0, div: 0 }, X = null, wed = {}, uid = 0;
  var PAG = [, 'Voorpagina', 'Wedstrijden', 'Clubs en spelers', 'Achterpagina'];
  var TW = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien'];
  function tw(n){ return TW[n] || String(n); }
  function hl(t){ t = String(t || ''); return t === 'een' ? 'Eén' : t.charAt(0).toUpperCase() + t.slice(1); }
  function smal(){ return window.innerWidth <= 760; }
  /* tekst van de server altijd ontsnappen; een stand als 0-2 breekt nooit over twee regels */
  function nb(h){ return h.replace(/(^|[^\w-])(\d{1,2}-\d{1,2})(?![\w-])/g, '$1<span class="kk-nb">$2</span>'); }
  function e(t){ return nb(K.esc(String(t == null ? '' : t))); }
  function ea(t){ return K.esc(String(t == null ? '' : t)); }
  function sl(a){ return K.artSleutel(a); }
  function ic(oud, naam, maat, o){ return K.ic ? K.ic(oud, naam, maat, o) : oud; }   /* de eigen iconen, zie ic in clubbaas.js */
  function mijn(){ return (K.club && K.club.naam) || ''; }
  function heeft(a, n){ return !!n && (a.clubs || []).some(function(c){ return c && c.naam === n; }); }

  /* ---------- kleine tekeningen ---------- */
  function licht(h){ var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h || ''); return m ? (parseInt(m[1], 16) * 3 + parseInt(m[2], 16) * 6 + parseInt(m[3], 16)) / 10 : 128; }
  /* de kleur van de ring: de clubkleur, maar geen bijna zwart of bijna wit */
  function ring(c){ c = c || {}; var a = c.k1 || '#204ECF', b = c.k2 || '#83A5F2'; return licht(a) > 45 && licht(a) < 235 ? a : licht(b) > 45 && licht(b) < 235 ? b : '#83A5F2'; }
  function kop(naam, st){ return window.AVATAR && AVATAR.inhoud ? AVATAR.inhoud(naam, '', st == null ? 'blij' : st) : ''; }
  function gezicht(n, k, st){ return '<svg class="kk-gz" viewBox="-54 -54 108 108" aria-hidden="true"><circle r="52" fill="' + (k || '#83A5F2') + '"/><circle r="47" fill="#FBF6F1"/><g transform="scale(.94)">' + kop(n, st) + '</g></svg>'; }
  function gzIn(n, x, y, r, k, st){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + (r / 54).toFixed(4) + ')"><circle r="54" fill="' + (k || '#83A5F2') + '"/><circle r="47" fill="#FBF6F1"/><g transform="scale(.94)">' + kop(n, st) + '</g></g>'; }
  function volClub(c){
    /* oude artikelen hebben soms alleen de naam: het logo komt dan uit de stand */
    if (c && c.logo) return c;
    var l = K.ligaNu() || {}, g = c && (l.clubs || []).filter(function(x){ return x.naam === c.naam; })[0]; return g || c || {};
  }
  function clubVan(naam){ var c = ((K.ligaNu() || {}).clubs || []).filter(function(x){ return x.naam === naam; })[0]; if (!c && naam === mijn()) c = K.club; return c || { naam: naam }; }
  function logo(c, m){ c = volClub(c); if (!c.logo) return '<svg class="kk-leeg" width="' + (m || 28) + '" height="' + (m || 28) + '" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="' + ring(c) + '"/></svg>'; return K.C.clubLogo(c, m || 28); }
  function logoIn(c, x, y, m){ return '<g transform="translate(' + x + ' ' + y + ')">' + logo(c, m) + '</g>'; }
  function rng(z){ return K.C.rng(K.C.hash(String(z))); }
  function tribune(kl, z){
    var r = rng(z), g = '', i, x;
    for (i = 0; i < 9; i++) for (x = -260 + (i % 2) * 9; x < 980; x += 18) g += '<circle cx="' + (x + r() * 4).toFixed(0) + '" cy="' + (96 + i * 24 + r() * 4).toFixed(0) + '" r="' + (6.5 + i * 0.5) + '" fill="' + (r() < 0.45 ? kl[0] : r() < 0.6 ? kl[1] : '#83A5F2') + '" opacity="' + (0.18 + i * 0.09).toFixed(2) + '"/>';
    return g;
  }
  function doek(kl, z, vb, alt, in_, geen){
    var id = ++uid;
    return '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + ea(alt) + '"><defs><linearGradient id="kkl' + id + '" x2="0" y2="1"><stop stop-color="#0B1029"/><stop offset="1" stop-color="#1B2C63"/></linearGradient><linearGradient id="kkb' + id + '" x2="0" y2="1"><stop stop-color="#FBF6F1" stop-opacity=".34"/><stop offset="1" stop-color="#FBF6F1" stop-opacity="0"/></linearGradient></defs><rect x="-260" width="1240" height="480" fill="url(#kkl' + id + ')"/>' + tribune(kl, z) +
      '<path d="M600 -10L250 480H620L660 -10Z" fill="url(#kkb' + id + ')"/><path d="M80 -10L330 480H520L130 -10Z" fill="url(#kkb' + id + ')" opacity=".6"/><path d="M-260 338H980V480H-260Z" fill="#204ECF"/><path d="M-260 338H980V372H-260Z" fill="#2C5AE0"/><path d="M-260 416H980V480H-260Z" fill="#1C46BC"/>' + (geen ? '' : '<path d="M20 338L-60 480M330 338L470 480M-260 440H430" stroke="#FBF6F1" stroke-width="5" fill="none" opacity=".85"/>') + in_ + '</svg>';
  }
  function doel(){ var net = '', i; for (i = 0; i <= 11; i++) net += 'M' + (64 + i * 20) + ' 176L' + (80 + i * 17) + ' 338'; for (i = 0; i <= 8; i++) net += 'M' + (64 + i * 2) + ' ' + (176 + i * 20) + 'L' + (284 - i * 2) + ' ' + (176 + i * 20); return '<path d="' + net + '" stroke="#FBF6F1" stroke-width="1.5" opacity=".5" fill="none"/><path d="M60 344V172H288V344" fill="none" stroke="#FBF6F1" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>'; }
  function bal(x, y, r){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + r / 15 + ')"><circle r="15" fill="#FBF6F1" stroke="#14224C" stroke-width="3"/><path d="M0 -8l7 5-3 8h-8l-3-8z" fill="#14224C"/></g>'; }
  function scorebord(c, s, breed){ return '<g transform="translate(' + (breed ? '-225 186' : '226 28') + ')"><rect width="246" height="76" rx="5" fill="#0B1029" stroke="#FBF6F1" stroke-width="3"/>' + logoIn(c[0], 18, 13, 50) + logoIn(c[1], 178, 13, 50) + '<text x="123" y="53" text-anchor="middle" font-family="Poppins" font-weight="600" font-size="40" fill="#FBF6F1">' + s[0] + ' - ' + s[1] + '</text></g>'; }
  /* ---------- de tekeningen uit clubbaas-krantkunst.js: alleen bij verslagen met een vorm (vanaf 2.2). Zo blijft een oud verslag gelijk ---------- */
  function vorm(a){ return a && a.soort === 'verslag' && typeof a.vorm === 'string' ? a.vorm : ''; }
  /* alles nieuws loopt vanaf update 2.2: daarvoor blijft de krant zoals hij was */
  function na22(){ return !!K.C.updateAan && K.C.updateAan('2.2', K.nu()); }
  function pret(){ return na22() ? window.CBKRANTPRET : null; }
  /* de cartoon: praat de bal, de paal of het net, dan tekent clubbaas-krantpret.js hem. Een oude cartoon blijft zoals hij was */
  function cartoon(a){ var c = a.cartoon || {}, M = window.CBKRANTPRET; if (/^(bal|paal|net)$/.test(c.spreker) && M && M.cartoon) return M.cartoon(a, hulp()); return kunst(L.cartoonBeeld(a)); }
  function hulp(zonder){ return { gzIn: gzIn, logoIn: logoIn, ring: ring, volClub: volClub, kop: kop, esc: K.esc, rng: rng, tribune: tribune, bal: bal, scorebord: scorebord, zonder: !!zonder }; }
  /* in een krant liever niet twee keer hetzelfde tafereel: dan proberen we een ander zaad. a blijft zoals hij is, kunst krijgt een kopie */
  function verdeel(lijst){
    var M = window.CBKRANTKUNST, al = {}, uit = {};
    if (M) lijst.forEach(function(a){
      if (!vorm(a) || uit[sl(a)]) return; var b = a, i, s = M.soort(a);
      for (i = 1; i < 9 && s && al[s]; i++){ b = Object.assign({}, a, { ronde: (a.ronde || 0) + '.' + i }); s = M.soort(b); }
      if (al[s]){ b = a; s = M.soort(a); }
      al[s] = 1; uit[sl(a)] = b;
    });
    return uit;
  }
  function kunstArt(a){ return (X && X.kunst && X.kunst[sl(a)]) || a; }
  function nieuwePlaat(a, vb, zonder){ var M = window.CBKRANTKUNST; if (!M || !vorm(a)) return ''; try { return M.plaat(kunstArt(a), vb, hulp(zonder)); } catch (x){ return ''; } }
  /* de grote plaat bij een verhaal: de held met het scorebord, de keeper bij 0-0, twee clubs voor een vooruitblik, of een portret */
  function plaat(a, vb, zonder){
    vb = vb || '0 0 720 480';
    var nw = nieuwePlaat(a, vb, zonder); if (nw) return nw;
    var c = (a.clubs || []).map(volClub), f = a.film || null, h = a.foto && a.foto.naam ? a.foto.naam : '', z = sl(a), s = a.score && c.length > 1 && !zonder ? scorebord(c, a.score, /^-/.test(vb)) : '';
    if (a.soort === 'regel') return regelPlaat(a);
    if (a.soort === 'brieven') return brievenPlaat(a);
    if (a.soort === 'column') return doek(['#EA9836', '#FBF6F1'], z, vb, 'Tekening: ' + (a.schrijver || 'Toon Kraak') + ' voor de tribune.', gzIn(a.schrijver || 'Toon Kraak', 360, 262, 132, '#EA9836', ''), 1);
    if (a.soort === 'gerucht'){ var w = ((a.kop || '').match(/ voor (.+)\?$/) || [])[1] || 'Hennie Kok'; return doek(['#83A5F2', '#FBF6F1'], z, vb, 'Tekening: ' + w + ' voor de tribune.', gzIn(w, 360, 262, 132, '#83A5F2', ''), 1); }
    if (a.score && c.length > 1){
      var k = f ? f.k : a.score[0] >= a.score[1] ? 0 : 1, kl = [ring(c[k]), c[k].k2 || '#FBF6F1'];
      if (f && f.s !== 'goal'){
        var kk = 1 - k; kl = [ring(c[kk]), c[kk].k2 || '#FBF6F1'];
        return doek(kl, z, vb, 'Tekening: de keeper van ' + c[kk].naam + ' houdt de bal tegen. Eindstand ' + a.score.join('-') + '.', doel() + gzIn(c[kk].naam + ' keeper', 372, 300, 132, '#F2D649') + bal(196, 322, 34) + '<path d="M236 290q14 -22 38 -24M232 354q14 16 34 18" stroke="#EA9836" stroke-width="8" stroke-linecap="round" fill="none"/>' + gzIn(f.naam, 628, 306, 52, ring(c[k]), 'oeps') + s);
      }
      var held = a.foto && a.foto.naam ? a.foto.naam : f ? f.naam : '', hk = a.foto && a.foto.k != null ? a.foto.k : k;
      if (held) return doek([ring(c[hk]), c[hk].k2 || '#FBF6F1'], z, vb, 'Tekening: ' + held + ' juicht, de bal ligt in het doel. Eindstand ' + a.score.join('-') + '.', doel() + gzIn(c[1 - hk].naam + ' keeper', 214, 300, 40, '#F2D649', 'oeps') + '<path d="M452 330C360 236 250 190 118 226" fill="none" stroke="#FBF6F1" stroke-width="4" stroke-dasharray="3 13" stroke-linecap="round"/>' + bal(106, 229, 16) + '<path d="M80 204l-14 -10M76 230H58M86 252l-12 12" stroke="#EA9836" stroke-width="5" stroke-linecap="round"/>' + gzIn(held, 540, 296, 136, ring(c[hk])) + s);
    }
    if (h) return doek([ring(c[a.foto.k || 0] || { k1: '#D4A93A' }), '#FBF6F1'], z, vb, 'Tekening: ' + h + ' voor de tribune.', gzIn(h, 360, 262, 132, a.foto.svw ? '#D4A93A' : ring(c[a.foto.k || 0]), 'blij'), 1);
    if (c.length > 1){
      var d = a.om ? new Date(a.om) : null, tk = d ? K.DAGKORT[d.getDay()] + ' ' + K.uurTekst(a.om) : a.score ? a.score.join(' - ') : 'tegen';
      return doek([ring(c[0]), ring(c[1])], z, vb, 'Tekening: ' + c[0].naam + ' tegen ' + c[1].naam + '.', '<path d="M360 338V480" stroke="#FBF6F1" stroke-width="5" opacity=".85"/><ellipse cx="360" cy="410" rx="120" ry="34" fill="none" stroke="#FBF6F1" stroke-width="5" opacity=".85"/>' + logoIn(c[0], 96, 150, 190) + logoIn(c[1], 434, 150, 190) + bal(360, 404, 26) + '<g transform="translate(262 40)"><rect width="196" height="64" rx="5" fill="#0B1029" stroke="#FBF6F1" stroke-width="3"/><text x="98" y="43" text-anchor="middle" font-family="Poppins" font-weight="600" font-size="28" fill="#FBF6F1">' + ea(tk) + '</text></g>', 1);
    }
    return '';
  }
  function regelPlaat(a){
    if (!/buitenspel/i.test(a.kop + ' ' + a.intro)) return doek(['#F26749', '#FBF6F1'], sl(a), '0 60 720 380', 'Tekening: een scheidsrechter legt de regel uit.', gzIn('Scheidsrechter Vink', 330, 262, 126, '#14224C', '') + '<g transform="rotate(12 520 230)"><rect x="484" y="170" width="78" height="112" rx="10" fill="#F2D649" stroke="#FBF6F1" stroke-width="5"/></g>', 1);
    var p = function(n, x, y, k){ return gzIn(n, x, y, 42, k); };
    return '<svg viewBox="120 0 840 400" role="img" aria-label="Tekening van bovenaf: bij de pass staat de aanvaller voorbij de laatste verdediger, dus buitenspel"><rect width="960" height="400" fill="#204ECF"/>' + [0, 2, 4, 6, 8].map(function(i){ return '<rect x="' + i * 107 + '" width="107" height="400" fill="#1C46BC"/>'; }).join('') + '<path d="M930 10V390M930 60H760V340H930M930 130H860V270H930M760 150A60 60 0 0 0 760 250" fill="none" stroke="#FBF6F1" stroke-width="4"/><rect x="930" y="158" width="22" height="84" fill="none" stroke="#FBF6F1" stroke-width="5"/><rect x="634" width="140" height="400" fill="#F26749" opacity=".28"/><path d="M634 0V400" stroke="#F6C945" stroke-width="6" stroke-dasharray="18 10"/><path d="M376 268L668 168" stroke="#FBF6F1" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>' +
      p('Ravi Soekhai', 330, 280, '#F26749') + p('Sil Veenstra', 716, 156, '#F26749') + p('Thijs Bakhuis', 588, 256, '#83A5F2') + p('Lucas Vermeer', 560, 84, '#83A5F2') + gzIn('Daan Hulsman', 892, 200, 32, '#F2D649') + bal(384, 266, 13) + '<g font-family="Poppins" font-weight="600" font-size="25" fill="#FBF6F1"><text x="276" y="356">de pass</text><text x="650" y="372">buitenspel</text><text x="396" y="372">verdediger</text></g></svg>';
  }
  /* wie de brieven schreef, staat in de tekst zelf: "Hennie Kok schrijft: ..." */
  function briefVan(t){ var m = /^(.{3,40}?) (?:schrijft|reageert): [“"]([\s\S]+?)[”"]?$/.exec(String(t || '')); return m ? { wie: m[1], t: m[2] } : null; }
  function brieven(a){ var b = (a.tekst || []).map(briefVan).filter(Boolean); return b.length >= 2 ? b.slice(0, 2) : null; }
  function brievenPlaat(a){ var b = brieven(a) || [{ wie: 'Hennie Kok' }, { wie: 'Ruud Smit' }]; return '<svg viewBox="0 0 960 330" role="img" aria-label="Tekening: ' + ea(b[0].wie) + ' en ' + ea(b[1].wie) + ' kijken elkaar aan"><rect width="480" height="330" fill="#FCDED6"/><rect x="480" width="480" height="330" fill="#83A5F2"/>' + gzIn(b[0].wie, 300, 176, 118, '#F26749') + gzIn(b[1].wie, 660, 176, 118, '#14224C') + '<path d="M64 84h112v72h-112zM64 84l56 42 56-42M784 84h112v72h-112zM784 84l56 42 56-42" fill="#FBF6F1" stroke="#14224C" stroke-width="5" stroke-linejoin="round"/></svg>'; }
  function eersteZin(t, max){ var m = String(t || '').match(/^.*?[.!?](?=\s|$)/), z = m ? m[0] : String(t || ''); return max && z.length > max ? z.slice(0, max - 1).replace(/\s+\S*$/, '') + '...' : z; }
  /* jouw plek na elke ronde */
  function plekLijn(v, w, h, max){
    v = v.filter(function(q){ return q > 0; }); if (v.length < 2) return '';
    /* een plek van voor een kleinere divisie past er ook op */
    max = Math.max.apply(null, [max].concat(v));
    var n = v.length, LL = 34, RR = 50, T = 20, Bo = 30, x = function(i){ return LL + i / (n - 1) * (w - LL - RR); }, y = function(q){ return T + (q - 1) / (Math.max(2, max) - 1) * (h - T - Bo); }, d = v.map(function(q, i){ return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(q).toFixed(1); }).join('');
    return '<svg class="kk-plek" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Jouw plek na elke ronde: ' + v.join(', ') + '"><path stroke="#14224C" stroke-opacity=".25" d="M' + LL + ' ' + y(1) + 'H' + (w - RR) + 'M' + LL + ' ' + y(max) + 'H' + (w - RR) + '"/><g font-family="Poppins" font-weight="500" font-size="13" fill="#14224C"><text x="6" y="' + (y(1) + 5) + '">1</text><text x="6" y="' + (y(max) + 5) + '">' + max + '</text><text x="' + x(0) + '" y="' + (h - 3) + '">ronde 1</text><text x="' + x(n - 1) + '" y="' + (h - 3) + '" text-anchor="middle">' + n + '</text></g><path d="' + d + '" fill="none" stroke="#204ECF" stroke-width="' + (n > 14 ? 3 : 4) + '" stroke-linejoin="round" stroke-linecap="round"/>' + (n > 14 ? '' : v.map(function(q, i){ return i < n - 1 ? '<circle cx="' + x(i) + '" cy="' + y(q) + '" r="4" fill="#FBF6F1" stroke="#204ECF" stroke-width="2.5"/>' : ''; }).join('')) +
      '<circle cx="' + x(n - 1) + '" cy="' + y(v[n - 1]) + '" r="7" fill="#F26749" stroke="#14224C" stroke-width="2.5"/><text x="' + (w - RR + 12) + '" y="' + (y(v[n - 1]) + 7) + '" font-family="Poppins" font-weight="600" font-size="20" fill="#14224C">' + v[n - 1] + 'e</text></svg>';
  }
  /* l.rondes is van de hele competitie: een grotere divisie speelt langer door dan de jouwe. Je eigen programma klopt altijd */
  function rondesZin(l){
    var n = (l.programma || []).filter(function(r){ return r.t && !r.vrij; }).length;
    return !n ? '' : n === 1 ? ' Jij speelt nog een wedstrijd.' : ' Jij speelt nog ' + tw(n) + ' wedstrijden.';
  }
  /* de goals op een lijn. Goals die te dicht bij elkaar vallen aan dezelfde kant, worden een groepje: de gezichtjes naast elkaar en
     de minuten eronder. Een naam staat er alleen als daar plek voor is */
  function lijnGroepen(g, k, W, f){
    var l = g.filter(function(q){ return q[2] === k; }).map(function(q){ return { q: [q] }; }), i, raak = true;
    function wie(b){ return b.q.map(function(q){ return q[1]; }).filter(function(n, j, a){ return a.indexOf(n) === j; }); }
    function maat(b){
      b.wie = wie(b); b.min = b.q.map(function(q){ return q[0] + '\u2032'; }).join(', '); b.w = Math.max(f + (b.wie.length - 1) * (f - 10), b.min.length * 6.8);
      b.x = Math.max(b.w / 2, Math.min(W - b.w / 2, b.q.reduce(function(s, q){ return s + q[0]; }, 0) / b.q.length / 90 * W));
    }
    l.forEach(maat);
    while (raak){ raak = false; for (i = 0; i < l.length - 1; i++) if (l[i + 1].x - l[i].x < (l[i].w + l[i + 1].w) / 2 + 5){ l[i].q = l[i].q.concat(l[i + 1].q); l.splice(i + 1, 1); maat(l[i]); raak = true; break; } }
    l.forEach(function(b, j){
      var n = b.wie.length === 1 ? b.wie[0].split(' ').slice(-1)[0] : '', h = n.length * 7.4 / 2, v = l[j - 1], na = l[j + 1];
      if (n && b.x - h > (v ? v.x + v.w / 2 + 6 : -18) && b.x + h < (na ? na.x - na.w / 2 - 6 : W + 18)){ b.naam = n; b.w = Math.max(b.w, h * 2); }
    });
    return l;
  }
  function wedLijn(g, clubs){
    if (!g || !g.length) return '';
    var vol = g.length > 6, W = smal() ? Math.max(230, window.innerWidth - 90) : 280, f = vol ? 26 : 32, groepen = lijnGroepen(g, 0, W, f).concat(lijnGroepen(g, 1, W, f));
    return '<figure class="kk-wlijn"><h3>De wedstrijd op een lijn</h3><div class="kk-lijn' + (vol ? ' kk-vol' : '') + '"><span class="kk-as"></span><span class="kk-rust"></span>' + groepen.map(function(b){
      var k = b.q[0][2], z = '<span class="kk-gzr">' + b.wie.map(function(n){ return gezicht(n, ring(clubs[k])); }).join('') + '</span>';
      var t = '<span title="' + ea(b.wie.join(', ')) + '">' + b.min + (b.naam ? '<br>' + ea(b.naam) : '<span class="kk-sr"> ' + ea(b.wie.join(', ')) + '</span>') + '</span>';
      return '<span class="kk-g' + (k ? ' kk-u' : '') + '" style="left:' + (b.x / W * 100).toFixed(1) + '%">' + (k ? z + t : t + z) + '</span>';
    }).join('') + '<span class="kk-m" style="left:0;transform:none">aftrap</span><span class="kk-m" style="left:50%">rust</span><span class="kk-m" style="left:100%;transform:translateX(-100%)">einde</span></div><figcaption>Boven de lijn: goals van ' + e(clubs[0].naam) + '. Eronder: ' + e(clubs[1].naam) + '.</figcaption></figure>';
  }
  /* het doelpunt als tekening op het blauwe veld; met de knop loopt de bal over de stippellijn */
  function filmpje(a){
    var f = a.film; if (!f || !f.pad || f.pad.length < 2 || !a.clubs || a.clubs.length < 2) return '';
    var p = f.pad.map(function(q){ return [Math.round(q[0] * 10.5) / 10, Math.round(q[1] * 6.8) / 10]; }), r = ring(volClub(a.clubs[f.k])), xs, ys;
    /* de uitploeg speelt naar links: dan draaien we het veld om, zodat elk doel rechts staat */
    if (p[p.length - 1][0] < 52){ p = p.map(function(q){ return [Math.round((105 - q[0]) * 10) / 10, Math.round((68 - q[1]) * 10) / 10]; }); }
    xs = p.map(function(q){ return q[0]; }); ys = p.map(function(q){ return q[1]; });
    var x0 = Math.max(-1, Math.min(42, Math.min.apply(null, xs) - 8)), w = 106 - x0, h = Math.min(70, Math.max(w * 0.62, Math.max.apply(null, ys) - Math.min.apply(null, ys) + 20)), y0 = Math.max(-1, Math.min(69 - h, (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2 - h / 2)), m = w / 63, schot = p[p.length - 2], eind = p[p.length - 1];
    var plek = function(q){ return [Math.max(x0 + 6 * m, q[0] - 2 * m), q[1] + (q[1] > y0 + h - 11 * m ? -5.5 * m : 5.5 * m)]; }, A = plek(p[0]), B = plek(schot);
    /* van heel dichtbij: de schutter niet over de keeper heen */
    if (100.5 - B[0] < 9.5 * m && Math.abs(B[1] - 34) < 9.5 * m) B[0] = 100.5 - 9.5 * m;
    if (Math.abs(A[0] - B[0]) < 9 * m && Math.abs(A[1] - B[1]) < 9 * m) A[0] = Math.max(x0 + 5 * m, B[0] - 9.5 * m);
    var bij = f.s === 'goal' ? 'Minuut ' + f.m + ': ' + (f.asNaam ? f.asNaam + ' geeft de pass, ' + f.naam + ' scoort.' : f.naam + ' scoort' + ({ pen: ' uit een strafschop', vrij: ' uit een vrije trap', hoek: ' na een hoekschop' }[f.sh] || '') + '.') : 'Minuut ' + f.m + ': ' + f.naam + ' schiet, de keeper redt.';
    return '<figure class="kk-film" data-pad="' + ea(JSON.stringify(p)) + '"><svg viewBox="' + [x0, y0, w, h].map(function(z){ return z.toFixed(1); }).join(' ') + '" role="img" aria-label="' + ea(bij) + '"><rect x="-4" y="-4" width="114" height="78" fill="#204ECF"/><path d="M6 -4H15V74H6ZM24 -4H33V74H24ZM42 -4H51V74H42ZM60 -4H69V74H60ZM78 -4H87V74H78Z" fill="#1C46BC"/><g fill="none" stroke="#FBF6F1" stroke-width=".5"><path d="M1 1H104V67H1ZM52.5 1V67M104 14H88V54H104M104 25H98.5V43H104"/><circle cx="52.5" cy="34" r="9"/><path d="M88 27A9 9 0 0 0 88 41"/><path d="M104 30.3H105V37.7H104" stroke-width="1"/></g><path d="M' + p.map(function(q){ return q.join(' '); }).join('L') + '" fill="none" stroke="#FBF6F1" stroke-width="' + (0.8 * m).toFixed(2) + '" stroke-dasharray="1.5 1.8" stroke-linecap="round"/>' +
      (f.asNaam && p.length > 2 ? gzIn(f.asNaam, A[0].toFixed(1), A[1].toFixed(1), 4.4 * m, r, '') : '') + gzIn(volClub(a.clubs[1 - f.k]).naam + ' keeper', 100.5, 34, 3.6 * m, '#F2D649', '') + gzIn(f.naam, B[0].toFixed(1), B[1].toFixed(1), 4.4 * m, r) + '<circle class="kk-bal" cx="' + eind[0] + '" cy="' + eind[1] + '" r="' + (1.4 * m).toFixed(2) + '" fill="#fff" stroke="#14224C" stroke-width=".5"/></svg><figcaption>' + e(bij) + '</figcaption><div class="kk-voet"><button type="button" class="kk-kn kk-rand" data-kkfilm>' + (f.s === 'goal' ? 'Speel de goal' : 'Speel het moment') + '</button>' + (a.wed && f.m ? '<button type="button" class="kk-lk" data-kijk="' + ea(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '|' + (+f.m) + '">Bekijk in de herhaling</button>' : '') + '</div></figure>';
  }
  function elftal(a){
    var P = a.elf; if (!P || P.length !== 11) return '';
    var XY = [[250, 296], [70, 226], [190, 234], [310, 234], [430, 226], [125, 148], [250, 160], [375, 148], [90, 62], [250, 52], [410, 62]], ik = mijn();
    return '<figure class="kk-foto"><svg viewBox="0 0 500 346" role="img" aria-label="Het elftal van de week: ' + ea(P.map(function(x){ return x.naam + ' van ' + x.club; }).join(', ')) + '"><rect width="500" height="346" fill="#204ECF"/><path d="M0 0H500V58H0ZM0 116H500V174H0ZM0 232H500V290H0Z" fill="#1B45BC"/><g fill="none" stroke="#FBF6F1" stroke-width="2" opacity=".7"><path d="M14 0V332H486V0M140 332V262H360V332M200 332V304H300V332"/><circle cx="250" cy="0" r="56"/></g>' + P.map(function(x, i){
      var c = x.logo ? x : clubVan(x.club), n = String(x.naam).split(' '); n = n.length > 1 ? n[n.length - 1] : n[0]; if (n.length > 13) n = n.slice(0, 12) + '.';
      return '<g transform="translate(' + XY[i][0] + ' ' + XY[i][1] + ')"><g transform="scale(.5)"><circle r="53" fill="' + (ik && x.club === ik ? '#EA9836' : '#FBF6F1') + '"/><circle r="46" fill="#FBF6F1"/><g transform="scale(.92)">' + kop(x.naam) + '</g></g>' + logoIn(c, 10, 2, 25) + '<text y="41" text-anchor="middle" font-family="Poppins" font-weight="600" font-size="14" fill="#fff" stroke="#14224C" stroke-width="3" paint-order="stroke">' + ea(n) + '</text></g>';
    }).join('') + '</svg></figure>';
  }
  /* titelstrijd: de clubs op een liniaal van punten */
  function liniaal(r){
    if (r.length < 2) return '';
    var hi = r[0].p, lo = r[r.length - 1].p, W = 560, n = {}, x = function(p){ return 100 + (hi === lo ? 200 : (p - lo) / (hi - lo) * (W - 150)); };
    return '<svg class="kk-lini" viewBox="0 0 ' + W + ' 118" role="img" aria-label="' + ea(r.map(function(q){ return q.naam + ' ' + q.p + ' punten'; }).join(', ')) + '"><path d="M20 74H' + (W - 14) + '" stroke="#14224C" stroke-width="4"/>' + r.map(function(q){ var k = n[q.p] = (n[q.p] || 0) + 1, px = x(q.p); return logoIn(q, (px - 20 - (k - 1) * 42).toFixed(0), 16, 40) + (k > 1 ? '' : '<path d="M' + px.toFixed(0) + ' 66V82" stroke="#14224C" stroke-width="3"/><text x="' + px.toFixed(0) + '" y="108" text-anchor="middle" font-family="Poppins" font-weight="600" font-size="22" fill="#14224C">' + q.p + '</text>'); }).join('') + '</svg>';
  }
  /* de schotengrafiek als balken die meeschalen; de andere grafieken tekent clubbaas-later.js */
  function graf(a){
    var g = a.grafiek; if (!g || !g.rijen || !g.rijen.length) return '';
    if (g.type !== 'schoten') return '<div class="kk-oud">' + L.grafiekBeeld(a) + '</div>';
    var mx = Math.max.apply(0, g.rijen.map(function(x){ return x.a; }).concat(1)), ik = mijn();
    return '<p class="kk-leg"><span><i></i>schoten</span><span><i></i>goals</span></p><div class="kk-graf">' + g.rijen.map(function(x){ return '<div class="' + (ik && x.naam === ik ? 'kk-ik' : '') + '"><span>' + e(x.naam) + '</span><span class="kk-bk"><i style="width:' + (x.a / mx * 100).toFixed(1) + '%"></i><i style="width:' + ((x.b || 0) / mx * 100).toFixed(1) + '%"></i></span><span>' + (x.b || 0) + ' uit ' + x.a + '</span></div>'; }).join('') + '</div>';
  }

  /* ---------- de soorten: naam, pagina en leesvraag ---------- */
  /* de vormen van een verslag: het label en de knop */
  var VORM = { live: ['Live verslag', 'Volg het live verslag'], tribune: ['Vanaf de tribune', 'Luister mee op de tribune'], bal: ['De bal vertelt', 'Lees wat de bal zegt'], vragen: ['Vijf vragen', 'Lees de antwoorden'] };
  function vormLab(a){ var v = VORM[vorm(a)]; if (!v) return ''; var n = (a.tekst || []).length; return a.vorm === 'vragen' && n !== 5 ? hl(tw(n)) + ' vragen' : v[0]; }
  function lab(a){
    var x = a.soort;
    if (a.eigen) return 'Jouw wedstrijd';
    if (x === 'voorbeschouwing') return a.alle ? (a.beker ? 'Voorbeschouwing ' + a.beker : dagLab(a.om) + 'ronde ' + ((a.ronde || 0) + 1)) : a.derby ? 'Vooruitblik op de derby' : 'Vooruitblik';
    if (vorm(a) && VORM[a.vorm]){ var bs = a.beker ? a.beker + (a.rondeNaam ? ', ' + a.rondeNaam : '') : a.derby ? 'Derby' : a.stunt ? 'Stunt van de ronde' : '', vl = vormLab(a); return bs ? bs + ': ' + vl.charAt(0).toLowerCase() + vl.slice(1) : vl; }
    if (x === 'verslag') return a.beker ? a.beker + (a.rondeNaam ? ', ' + a.rondeNaam : '') : a.derby ? 'Derby' : a.stunt ? 'Stunt van de ronde' : 'Verslag';
    if (x === 'moment') return a.label || 'Nieuws';
    if (a.bk) return a.bk + (x === 'rapport' ? ', op rapport' : ', dit viel op');
    if (x === 'overzicht') return 'Speelronde ' + (a.ronde || '');
    if (x === 'beker') return a.beker === 'Play-offs' ? 'Play-offs' : a.komt ? 'Nieuwe indeling' : (a.beker || 'Beker') + (a.rondeNaam && a.beker !== 'Competitie' ? ', ' + a.rondeNaam : '');
    if (x === 'poll' || x === 'pollLive') return 'Lezersvraag';
    return { svw: 'Speler van de week', elftal: 'Elftal van de week', transfer: 'Transfermarkt', voorspel: 'Voorspelspel', column: 'Column van ' + (a.schrijver || 'Toon Kraak'), fotoweek: 'Foto van de week', cartoon: 'Cartoon', grafiek: 'Grafiek van de week', doelen: 'Seizoensdoelen', ziekenboeg: 'Ziekenboeg', talent: 'Talent van de week', vorm: 'In vorm', titel: 'Titelstrijd', trailer: 'Seizoen 2', opening: 'Seizoen 2', jeugdblik: 'Jeugddag', record: 'Record', regel: 'De regel uitgelegd', brieven: 'Ingezonden brieven', gerucht: 'Het gerucht', opvallend: 'Dit viel op', rapport: 'Op rapport', analyse: 'Tactiekhoek', clubbeeld: 'Club in beeld', gala: 'Gala', klassen: 'De klassen' }[x] || 'Nieuws';
  }
  function dagLab(t){ if (!t) return 'Volgende keer: '; var d = K.C.dagVan(t), n = Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(K.C.dagVan(K.nu()) + 'T12:00:00Z')) / 864e5); return n === 0 ? 'Vandaag: ' : n === 1 ? 'Morgen: ' : 'Vooruitblik op '; }
  function pagVan(a){
    var x = a.soort;
    if (/^(elftal|svw|grafiek|cijfers|doelen|talent|transfer|fotoweek|record|ziekenboeg|gala|jeugdblik|rapport|clubbeeld|moment)$/.test(x)) return 3;
    if (/^(column|regel|brieven|gerucht|poll|pollLive|trailer|opening|cartoon)$/.test(x)) return 4;
    return 2;
  }
  function lvKan(a){ return !!(a && a.lv && a.id) && !((K.liga && K.liga.kijk) || (K.ligaNu() || {}).kijk); }
  function lvGedaan(a){ return ((K.club && K.club.gelezen) || []).filter(function(x){ return x.id === a.id; })[0] || null; }
  function lvMis(a){ return ((K.club && K.club.leesMis) || []).filter(function(x){ return x.id === a.id; })[0] || null; }
  function lvOpen(a){ return lvKan(a) && !lvGedaan(a); }
  function lvWaard(a){ return lvMis(a) ? (K.R.leesTwee || 0) : K.R.leesGoed; }
  function nieuw(a){ var v = K.krantVorig; return !!(v && a && a.id && a.t > v && !a.live && K.krantEditie == null && !lvGedaan(a)); }
  function leesbaar(a){ return !!(a.tekst && a.tekst.length) || !!a.lv || !!a.eigen; }

  /* ---------- bouwstenen ---------- */
  function vr(a){ return !lvKan(a) ? '' : lvGedaan(a) ? '<span class="kk-vr kk-ok">Gelezen</span>' : '<span class="kk-vr">Met ' + (a.soort === 'grafiek' ? 'grafiekvraag' : 'leesvraag') + '</span>'; }
  function kopk(a, t){ return leesbaar(a) ? '<button type="button" class="kk-kopk" data-kka="' + ea(sl(a)) + '">' + e(t || a.kop) + '</button>' : e(t || a.kop); }
  function lb(a, t){ return '<p class="kk-lab">' + ea(t || lab(a)) + (nieuw(a) ? '<em>nieuw</em>' : '') + '</p>'; }
  function meer(a, t){ return '<div class="kk-voet">' + (leesbaar(a) ? '<span class="kk-meer" aria-hidden="true">' + (t || (VORM[vorm(a)] || [])[1] || 'Lees verder') + '</span>' : '') + vr(a) + '</div>'; }
  function uitsl(c, s, p){ return '<p class="kk-uitsl">' + logo(c[0], 40) + '<span>' + s[0] + ' - ' + s[1] + '</span>' + logo(c[1], 40) + (p ? '<small>' + p[0] + '-' + p[1] + ' na strafschoppen</small>' : '') + '</p>'; }
  function gebruik(a){ if (a && X.over.indexOf(a) >= 0) X.over.splice(X.over.indexOf(a), 1); return a; }
  function pak(f){ var a = X.over.filter(typeof f === 'string' ? function(x){ return x.soort === f; } : f)[0]; return a ? gebruik(a) : null; }
  function stuk(a, o){
    if (!a) return ''; o = o || {}; gebruik(a);
    if (a.soort === 'cartoon') return '<article class="kk-st">' + lb(a) + '<div class="kk-cartoon">' + cartoon(a) + '</div><p class="kk-bij">' + e(a.intro) + '</p></article>';
    if (a.soort === 'opvallend' && !o.kort) return opvalStuk(a);
    if (a.soort === 'poll' || a.soort === 'pollLive') return pollStuk(a);
    if (a.soort === 'fotoweek') return '<article class="kk-st">' + lb(a) + filmpje(a) + '<h3>' + e(a.kop.replace(/^(Foto|Het moment) van de week: /, '')) + '</h3><p>' + e(a.intro.replace(/^De foto van de week komt/, 'De foto komt')) + '</p>' + (a.wed ? '<button type="button" class="kk-lk" data-kijk="' + ea(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '">Kijk de wedstrijd terug</button>' : '') + '</article>';
    var wie = a.foto && a.foto.naam && /^(talent|svw|transfer|gala)$/.test(a.soort) ? gezicht(a.foto.naam, a.foto.svw ? '#D4A93A' : ring(volClub((a.clubs || [])[0]))) : a.soort === 'column' ? gezicht(a.schrijver || 'Toon Kraak', '#EA9836', '') : '';
    return '<article class="kk-st' + (leesbaar(a) ? ' kk-tik' : '') + (o.gr ? ' kk-gr' : '') + '">' + (o.boven || '') + (wie ? '<div class="kk-svw">' + wie + '<div>' + lb(a) + '<h3>' + kopk(a) + '</h3></div></div>' : lb(a) + '<h3>' + kopk(a) + '</h3>') + '<p>' + e(o.kort ? eersteZin(a.intro, 150) : a.intro) + '</p>' + meer(a) + (a.hype ? L.hypeKnop(a).replace(/class="kr-kijk"/, 'class="kk-kn kk-boven"') : '') + '</article>';
  }
  function kunst(h){ return String(h || '').replace(/^<figure[^>]*>/, '').replace(/<figcaption>[\s\S]*$/, '').replace(/<\/figure>\s*$/, ''); }
  function foto(a, vb, bij){ var p = plaat(a, vb); return p ? '<figure class="kk-foto' + (a.soort === 'regel' || a.soort === 'brieven' ? ' kk-heel' : '') + '">' + p + (bij === false ? '' : '<figcaption>' + e(bijschrift(a)) + ' Tekening: Clubbaas Courant</figcaption>') + '</figure>' : ''; }
  function bijschrift(a){
    var c = a.clubs || [], h = a.foto && a.foto.bij, M = window.CBKRANTKUNST, kb = M && vorm(a) ? M.bij(kunstArt(a)) : '';
    if (kb) return kb;
    if (h) return h;
    if (a.film && a.film.s !== 'goal' && c.length > 1) return 'De keeper van ' + c[1 - a.film.k].naam + ' redt.';
    if (a.soort === 'column') return (a.schrijver || 'Toon Kraak') + ' op zijn vaste plek.';
    if (a.soort === 'voorbeschouwing' && c.length > 1) return c[0].naam + ' tegen ' + c[1].naam + '.';
    if (a.soort === 'regel') return /buitenspel/i.test(a.kop) ? 'De gele lijn ligt bij de laatste verdediger.' : 'De scheidsrechter legt het uit.';
    return '';
  }
  function uitlijst(u){ var ik = X.kijk ? '' : mijn(); return '<ul class="kk-uits">' + u.map(function(x){ return '<li' + (ik && (x.t === ik || x.u === ik) ? ' class="kk-ik"' : '') + '><span>' + ea(x.t) + '</span><b>' + x.s[0] + ' - ' + x.s[1] + (x.p ? '<small>' + x.p[0] + '-' + x.p[1] + ' ns</small>' : '') + '</b><span>' + ea(x.u) + '</span></li>'; }).join('') + '</ul>'; }
  function duels(a){
    var ik = mijn();
    return '<ul class="kk-duel">' + a.duels.map(function(d){ var pl = d.plekken || [], c = d.clubs, ond = function(i){ var v = String((d.vorm || [])[i] || '').toUpperCase(); return (pl[i] ? 'plek ' + pl[i] : d.label && !i ? d.label : '') + (v ? (pl[i] ? ', ' : '') + '<span title="De laatste wedstrijden: W is winst, G is gelijk, V is verlies">' + ea(v.split('').join(' ')) + '</span>' : ''); };
      return '<li' + (ik && (c[0].naam === ik || c[1].naam === ik) ? ' class="kk-ik"' : '') + '>' + logo(c[0]) + '<span>' + ea(c[0].naam) + '<small>' + ond(0) + '</small></span><i>' + (d.derby ? 'derby' : 'tegen') + '</i><span class="kk-u">' + ea(c[1].naam) + '<small>' + ond(1) + '</small></span>' + logo(c[1]) + '</li>'; }).join('') + '</ul>';
  }
  function pk(t, o){ return '<div class="kk-pk"><h3 tabindex="-1">' + t + '</h3><p>' + o + '</p></div>'; }
  /* namen van clubs in een kort bericht vet, in al ontsnapte tekst */
  function vet(t){
    var h = e(t), n = X.namen.slice().sort(function(a, b){ return b.length - a.length; }), best = null;
    n.forEach(function(x){ var i = h.indexOf(ea(x)); if (i >= 0 && (!best || i < best[0] || (i === best[0] && ea(x).length > best[1].length))) best = [i, ea(x)]; });
    return best ? h.slice(0, best[0]) + '<b>' + best[1] + '</b>' + h.slice(best[0] + best[1].length) : h;
  }
  function kortLijst(max){
    var l = X.oud ? [] : K.zonderLente(X.l.nieuws).map(function(n){ return { s: L.NIEUWSSOORT[n.s] || 'Nieuws', t: n.tekst }; });
    /* staat de beker al groot op de voorpagina, dan hoeft hij niet nog een keer bij Kort */
    if (na22() && X.hoofd && X.hoofd.beker) l = l.filter(function(n){ return n.t.indexOf(X.hoofd.beker) < 0; });
    if (!l.length && na22()) l = X.uits.map(function(u){ return { s: 'Uitslag', t: u.t + ' tegen ' + u.u + ': ' + u.s.join('-') + '. ' + (u.s[0] === u.s[1] ? 'Gelijk.' : (u.s[0] > u.s[1] ? u.t : u.u) + ' wint.') }; });
    if (!l.length) l = X.uits.map(function(u){ return { s: 'Uitslag', t: u.s[0] === u.s[1] ? u.t + ' en ' + u.u + ' speelden ' + u.s.join('-') + '.' : u.s[0] > u.s[1] ? u.t + ' won met ' + u.s.join('-') + ' van ' + u.u + '.' : u.u + ' won met ' + u.s[1] + '-' + u.s[0] + ' bij ' + u.t + '.' }; });
    /* op de voorpagina eerst wat er bijzonder was: de uitslagen staan al op pagina 2 */
    if (max <= 3 && !X.oud){ var t0 = ((X.l.nieuws || [])[0] || {}).t || 0, bz = K.zonderLente(X.l.nieuws).filter(function(n){ return n.s !== 'uitslag' && t0 - n.t < 12 * 36e5; }).map(function(n){ return n.tekst; }); l = l.filter(function(n){ return bz.indexOf(n.t) >= 0; }).concat(l.filter(function(n){ return bz.indexOf(n.t) < 0; })); }
    return l.slice(0, max);
  }
  function kort(max, breed){ var l = kortLijst(max); return l.length ? '<ul class="kk-kort' + (breed ? ' kk-breed' : '') + '">' + l.map(function(n){ return '<li><span class="kk-sr">' + ea(n.s) + ': </span>' + vet(n.t) + '</li>'; }).join('') + '</ul>' : ''; }

  /* ---------- een editie klaarzetten ---------- */
  function maakEditie(l){
    var kijk = !!l.kijk, ar = K.krantArchief[l.div || 1], ed = ar && K.krantEditie != null ? L.edities(ar).filter(function(x){ return x.nr === K.krantEditie; })[0] : null;
    if (!ed) K.krantEditie = null;
    var alle = K.zonderLente(ed ? ed.art : l.krant).slice(), x = { l: l, kijk: kijk, oud: !!ed, alle: alle, div: l.div || 1 };
    var eds = ed ? [ed] : L.edities(alle), nu = eds[0] || { art: [], ronde: 0, t: 0 };
    x.ronde = nu.ronde || (ed ? 0 : l.ronde || 0);
    x.t = (alle[0] && alle[0].t) || K.nu();
    /* wat al in de vorige krant stond, blijft te lezen, maar onderaan op zijn eigen pagina */
    x.vorige = alle.filter(function(a){ return nu.art.indexOf(a) < 0; });
    var ik = mijn(), v = alle.filter(function(a){ return a.soort === 'overzicht' && (!x.ronde || a.ronde === x.ronde); })[0], la = !ed && l.laatste;
    x.uits = la && la.wedstrijden && la.ronde === x.ronde ? la.wedstrijden : v && v.bord ? v.bord : [];
    x.namen = (l.clubs || []).map(function(c){ return c.naam; });
    x.stand = l.clubs || [];
    if (!kijk && ik){
      var pr = (l.programma || []).filter(function(r){ return !r.t && r.ronde === x.ronde; })[0] || null;
      x.prog = pr;
      if (pr && pr.uitslag){
        var u = pr.uitslag; x.eigen = alle.filter(function(a){ return a.soort === 'verslag' && a.wed && a.wed.dag === u.dag && +a.wed.m === +u.m && +a.wed.div === +u.div; })[0] || maakEigen(pr, l, !!ed);
      }
      x.plek = x.stand.map(function(c){ return c.naam; }).indexOf(ik) + 1; x.ik = x.stand.filter(function(c){ return c.naam === ik; })[0] || null;
      x.lijn = (((l.verloop || {}).namen || {})[ik] || []).slice();
      if (x.lijn.length && x.plek) x.lijn[x.lijn.length - 1] = x.plek;
    }
    if (!ed && !kijk){ x.poll = L.livePoll(l); x.vsp = L.liveVoorspel(l); }
    x.met = kijk ? [] : alle.filter(function(a){ return lvKan(a); });
    x.lijst = alle.concat(x.eigen && alle.indexOf(x.eigen) < 0 ? [x.eigen] : [], x.vsp ? [x.vsp] : [], x.poll ? [x.poll] : []);
    x.over = alle.filter(function(a){ return a.soort !== 'cijfers'; }).concat(x.vsp ? [x.vsp] : []);
    x.cijfers = alle.filter(function(a){ return a.soort === 'cijfers'; })[0] || null;
    x.kunst = verdeel(alle);
    return x;
  }
  /* geen verslag van je eigen wedstrijd: een kort stuk uit het programma en de stand, zonder leesvraag */
  function maakEigen(r, l, oud){
    var u = r.uitslag, ik = mijn(), T = r.naam, ju = (l.clubs || []).filter(function(c){ return c.naam === ik; })[0], pl = ju ? l.clubs.indexOf(ju) + 1 : 0, lijn = ((l.verloop || {}).namen || {})[ik] || [], n = lijn.length, erbij = n > 1 && lijn[n - 1] && lijn[n - 2] ? lijn[n - 2] - lijn[n - 1] : 0;
    var win = u.voor > u.tegen, gelijk = u.voor === u.tegen, s = Math.max(u.voor, u.tegen) + '-' + Math.min(u.voor, u.tegen);
    var kp = win ? ik + ' wint met ' + s + (!oud && erbij > 0 ? ' en stijgt naar plek ' + pl : ' van ' + T) : gelijk ? ik + ' pakt een punt: ' + s : T + ' wint met ' + s;
    /* de stand staat zoals op het scorebord: de thuisclub eerst */
    var n22 = na22(), vs = (r.thuis ? ik + ' tegen ' + T : T + ' tegen ' + ik) + ': ' + (r.thuis ? u.voor + '-' + u.tegen : u.tegen + '-' + u.voor) + '.';
    if (n22) kp = win ? ik + ' wint van ' + T + (!oud && erbij > 0 ? ' en stijgt naar plek ' + pl : '') : gelijk ? ik + ' pakt een punt tegen ' + T : T + ' wint van ' + ik;
    return { eigen: 1, live: true, id: 'eigen:' + u.dag + ':' + u.m, soort: 'eigen', kop: kp, intro: (n22 ? vs : (r.thuis ? 'Thuis tegen ' : 'Uit bij ') + T + ' werd het ' + (r.thuis ? u.voor + '-' + u.tegen : u.tegen + '-' + u.voor) + '.') + (!oud && pl ? ' ' + ik + ' staat nu op plek ' + pl + ', met ' + (ju.p === 1 ? '1 punt' : ju.p + ' punten') + '.' : ''), tekst: [], ronde: r.ronde,
      clubs: r.thuis ? [K.club, r] : [r, K.club], score: r.thuis ? [u.voor, u.tegen] : [u.tegen, u.voor], wed: { dag: u.dag, div: u.div, m: u.m }, t: l.krantT || K.nu() };
  }
  /* het hoofdverhaal: de eerste regel die klopt. Elk soort artikel kan voorop staan als er verder niets is */
  function kiesHoofd(){
    var o = X.over.filter(function(a){ return leesbaar(a) && !a.live; }), l = X.l, nu = K.nu(), vandaag = X.oud ? X.t : nu, f = function(g){ return o.filter(g)[0]; }, rv = f(function(a){ return a.soort === 'verslag' && !a.beker; }), v = rv || f(function(a){ return a.soort === 'overzicht'; });
    var na = function(a){ return !v || a.t > v.t; };
    var finale = f(function(a){ return (a.soort === 'gala' || (a.beker && (/^finale/.test(a.rondeNaam || '') || a.winnaar))) && na(a); }); if (finale) return finale;
    var hype = !X.oud && f(function(a){ return a.hype && nu - a.t < 3 * 864e5 && K.ls('cb-hype-' + a.hype) !== '1'; }); if (hype) return hype;
    var voor = !X.oud && f(function(a){ return a.soort === 'voorbeschouwing' && a.alle && a.om > nu && na(a); }), bk = f(function(a){ return a.soort === 'verslag' && a.beker && na(a); });
    if (voor && (!bk || voor.t > bk.t)) return voor;
    if (bk) return bk;
    if (!X.oud && l.vakantie && v && vandaag - v.t > 3 * 864e5){ var lees = f(function(a){ return /^(regel|brieven|gerucht|column)$/.test(a.soort) && nu - a.t < 14 * 864e5; }); if (lees) return lees; }
    var ver = o.filter(function(a){ return a.soort === 'verslag' && !a.beker && X.vorige.indexOf(a) < 0; });
    var kr = function(a){ return a.stunt ? 0 : a.kn || (/ommekeer|goals achter|minuut (8[5-9]|9\d)|slotfase|(drie|vier|vijf) (goals|keer)/.test(a.kop) ? 2 : 6); };
    ver.sort(function(a, b){ return kr(a) - kr(b) || (b.score[0] + b.score[1]) - (a.score[0] + a.score[1]) || b.t - a.t; });
    return ver[0] || f(function(a){ return a.soort === 'overzicht'; }) || o[0] || null;
  }

  /* ---------- de kop van de krant ---------- */
  function datum(t){ var d = new Date(t); return ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'][d.getDay()] + ' ' + d.getDate() + ' ' + K.MAAND[d.getMonth()] + '<span class="kk-weg"> ' + d.getFullYear() + '</span>'; }
  function divKies(){
    var n = (K.liga && K.liga.divisies) || 1, eigen = (K.liga && K.liga.div) || 1, d, h = ''; if (n < 2) return '<b class="kk-divn">' + ea(K.C.divNaam(X.div)) + '</b>';
    for (d = 1; d <= n; d++) h += '<option value="' + d + '"' + (d === X.div ? ' selected' : '') + '>' + ea(K.C.divNaam(d)) + (d === eigen ? ' (jij)' : '') + '</option>';
    return '<select data-kkdiv aria-label="Kies een divisie om te lezen">' + h + '</select>';
  }
  function kopstuk(){
    var klein = S.pag > 1 || S.tafel, m = X.met, n = m.filter(lvGedaan).length;
    var route = !m.length ? '' : '<button type="button" class="kk-route" data-kklade aria-expanded="' + S.lade + '">' + (m.length <= 8 ? '<span class="kk-stip" aria-hidden="true">' + m.map(function(i, q){ return '<i class="' + (q < n ? 'kk-v' : '') + '"></i>'; }).join('') + '</span>' : '<span class="kk-balk" aria-hidden="true"><i style="width:' + Math.round(100 * n / m.length) + '%"></i></span>') + '<span class="kk-rt">' + (n === m.length ? 'Alles gelezen' : n + ' van ' + m.length + (m.length === 1 ? ' leesvraag' : ' leesvragen')) + '</span></button>';
    return '<header class="' + (klein ? 'kk-klein' : '') + '"><div class="kk-naamrij"><h2 class="kk-naam"><button type="button" data-kkp="1" aria-label="De Clubbaas Courant, naar de voorpagina">De Clubbaas Courant</button></h2><div class="kk-datum"><span>' + datum(X.t) + ', <b>' + (X.ronde ? 'editie ' + X.ronde : 'special') + '</b></span>' + (X.oud ? '' : divKies()) + '</div></div>' +
      '<nav class="kk-kat kk-p' + X.pags.length + '" aria-label="Pagina\'s van de krant">' + X.pags.map(function(i){ return '<button type="button" class="kk-p" data-kkp="' + i + '"' + (S.pag === i && !S.tafel ? ' aria-current="page"' : '') + '><s>' + i + '</s><span>' + PAG[i] + '</span></button>'; }).join('') + (X.alle.length ? '<button type="button" class="kk-mid kk-lk kk-kaal" data-kktafel' + (S.tafel ? ' aria-current="page"' : '') + '>Eerdere kranten</button>' : '') + route + (S.lade && m.length ? lade(m) : '') + '</nav></header>';
  }
  /* de leesroute: alle stukken met een vraag, wat het oplevert en wat al klaar is */
  function lade(m){
    var t = m.reduce(function(s, a){ return s + (lvGedaan(a) ? 0 : lvWaard(a)); }, 0);
    return '<div class="kk-lade" role="region" aria-label="Stukken met een leesvraag"><h3>' + (t ? 'Nog ' + K.munt(t) + ' munten met lezen' : 'Knap gelezen!') + '</h3><p>' + (t ? 'Ze komen bovenop je dagmaximum.' : 'Alle leesvragen van deze krant zijn klaar.') + '</p><ul>' + m.filter(lvOpen).concat(m.filter(lvGedaan)).map(function(a){ var k = lvGedaan(a); return '<li><button type="button" data-kka="' + ea(sl(a)) + '"><span>' + (k ? ic('&#10003;', 'vink', 16) + ' ' : '') + e(a.kop) + (nieuw(a) ? ' <em>nieuw</em>' : '') + '</span><small>' + (k ? 'klaar' : lvWaard(a) + ' munten') + '</small></button></li>'; }).join('') + '</ul></div>';
  }

  /* ---------- de pret: een strip, een puzzel, advertenties en een mop (clubbaas-krantpret.js) ---------- */
  function pretX(){ return { ronde: X.ronde, div: X.div, divNaam: K.C.divNaam(X.div), uits: X.uits, scorers: X.oud ? [] : (X.l.topscorers || []).slice(0, 5), namen: X.namen, t: X.t }; }
  function pretStrip(){ var M = pret(); if (!M) return ''; try { return M.strip(pretX(), hulp()); } catch (x){ return ''; } }
  /* in drie delen, zodat er leesstukken tussen passen: de strip, de puzzel, en de advertenties met de mop */
  function pretDelen(){
    var M = pret(), h = ''; if (!M) return null; try { h = M.html(pretX(), hulp()); } catch (x){} if (!h) return null;
    var i = h.indexOf('<section class="kkp-vak"'), j = h.indexOf('<div class="kkp-rest">'); if (i < 0 || j < i) return [h, '', ''];
    return [h.slice(0, i) + '</div>', '<div class="kkp">' + h.slice(i, j) + '</div>', '<div class="kkp">' + h.slice(j)];
  }

  /* ---------- pagina 1 ---------- */
  function volgende(){ var t = X.l.tegen, w = t && (t.tijd || X.l.volgende); if (!t || !t.naam || t.vrij || !w) return ''; return hl(K.dagKort(w)) + ' ' + (t.thuis ? 'thuis tegen ' : 'uit bij ') + t.naam + (t.beker ? ' (' + t.beker + ')' : ''); }
  function vormRij(){ var g = (X.l.programma || []).filter(function(r){ return !r.t && r.uitslag; }).slice(-5); return g.length < 2 ? '' : g.map(function(r){ var u = r.uitslag; return u.voor > u.tegen ? 'W' : u.voor === u.tegen ? 'G' : 'V'; }).join(' '); }
  function zijKop(){ return '<p class="kk-hand kk-schildje"><span>over jouw club</span>' + logo(K.club, 48) + '</p>'; }
  function zij(){
    var l = X.l, ik = mijn(), a = X.eigen, h;
    if (X.kijk) return '<div><p class="kk-hand">je kijkt mee</p><h3>Bovenaan in de ' + ea(K.C.divNaam(X.div)) + '</h3><ol class="kk-tops">' + X.stand.slice(0, 5).map(function(q){ return '<li>' + logo(q, 28) + '<span>' + ea(q.naam) + '</span><b>' + q.p + '</b></li>'; }).join('') + '</ol><p class="kk-feit">Leesvragen, stemmen en voorspellen horen bij je eigen krant.</p></div><button type="button" class="kk-lk" data-kkthuis>Naar jouw divisie</button>';
    if (X.oud) return '<div><p class="kk-hand">uit het archief</p><h3>Dit was de krant ' + (X.ronde ? 'na ronde ' + X.ronde : 'van ' + K.dagKort(X.t)) + '</h3>' + (a ? '<p>Jouw club speelde zo:</p>' + uitsl(a.clubs, a.score) + '<div class="kk-tik2">' + '<p>' + kopk(a, a.eigen ? 'Lees over jouw wedstrijd' : a.kop) + '</p></div>' : '') + '</div><button type="button" class="kk-lk" data-kknieuwste>Naar de nieuwste krant</button>';
    if (!ik || !X.ik) return '<div>' + zijKop() + '<h3>' + ea(ik) + '</h3><p>' + e(volgende() || 'Na je eerste wedstrijd lees je hier hoe het ging.') + '</p></div>';
    var vrij = X.prog && X.prog.vrij && !X.prog.uitslag, vak = l.vakantie && !(l.tegen && l.tegen.beker);
    if (X.hoofd && X.hoofd.soort === 'voorbeschouwing' && X.hoofd.alle && l.tegen && l.tegen.naam && !l.tegen.vrij) h = ['Je volgende wedstrijd: ' + (l.tegen.thuis ? 'thuis tegen ' : 'uit bij ') + l.tegen.naam, ik + ' speelt ' + K.tijdTekst(l.tegen.tijd || l.volgende) + '. Je opstelling kun je tot de aftrap veranderen.'];
    else if (vrij) h = [ik + ' had vrij en staat op plek ' + X.plek, 'Alle uitslagen van de anderen staan op pagina 2.'];
    else if (vak && X.eigen !== X.hoofd) h = [ik + ' gaat op plek ' + X.plek + ' de vakantie in', 'Je mist niets: de volgende competitiewedstrijd is ' + K.tijdTekst(l.volgende) + '.'];
    else if (a === X.hoofd) h = [ik + ' staat op de voorpagina', 'Je ligt nu op plek ' + X.plek + '.'];
    if (a && a !== X.hoofd) gebruik(a);
    var top = X.over.filter(function(q){ return q.soort === 'voorbeschouwing' && !q.beker; })[0], hy = X.over.filter(function(q){ return q.hype && K.nu() - q.t < 14 * 864e5; })[0];
    var hoeveel = Math.max(X.stand.length, 2), vm = vormRij();
    return '<div class="kk-tik2">' + zijKop() + '<h3 tabindex="-1">' + (h || !a ? e(h ? h[0] : ik + ' staat op plek ' + X.plek) : kopk(a)) + '</h3><p>' + e(h ? h[1] : a ? a.intro : '') + '</p>' + (h || !a ? '' : meer(a, a.eigen ? 'Lees het bericht' : 'Lees het verslag')) + '</div>' + (h && a && a !== X.hoofd ? '<button type="button" class="kk-lk" data-kka="' + ea(sl(a)) + '">Lees over je laatste wedstrijd</button>' : '') +
      '<div class="kk-plekv">' + plekLijn(X.lijn, 300, 98, hoeveel) + '<p><b>' + (X.ik.p === 1 ? '1 punt' : X.ik.p + ' punten') + '.</b> ' + e(volgende()) + '</p>' + (vm ? '<p class="kk-vormr">Laatste wedstrijden: <b>' + vm + '</b></p>' : '') + '</div>' +
      (hy ? '<div class="kk-twee kk-ber kk-tik"><p class="kk-hand">van de redactie</p><h3>' + kopk(gebruik(hy)) + '</h3><p>' + e(eersteZin(hy.intro, 120)) + '</p><span class="kk-meer" aria-hidden="true">Lees het bericht</span></div>' : top && !(h && X.hoofd === top) ? '<div class="kk-twee kk-tik">' + lb(top, 'Volgende ronde') + '<h3>' + kopk(gebruik(top)) + '</h3></div>' : '');
  }
  function mijnRegel(){
    if (X.kijk || X.oud || !mijn() || !X.plek) return '';
    var a = X.eigen; return '<button type="button" class="kk-mijn" data-kkmijn>' + logo(K.club, 26) + '<span>' + (a ? e(a.clubs[0].naam + ' ' + a.score.join('-') + ' ' + a.clubs[1].naam) : ea(mijn())) + '</span><b>plek ' + X.plek + '</b></button>';
  }
  var leesA = null;   /* het leesstuk dat nu op de voorpagina staat */
  function leesPlaat(){ var p = leesA && /^(regel|gerucht|column)$/.test(leesA.soort) ? plaat(leesA, '0 104 720 316') : ''; return p ? '<figure class="kk-foto kk-leesp">' + p + '</figure>' : ''; }
  function leesstuk(){
    var a = pak(function(q){ return /^(brieven|regel|gerucht|column)$/.test(q.soort); }) || pak(function(q){ return leesbaar(q) && !q.live && !(na22() && X.hoofd && X.hoofd.beker && (q.beker || q.bk) === X.hoofd.beker); }); if (!a) return '';
    var b = a.soort === 'brieven' && brieven(a);
    leesA = b ? null : a; if (!b) return stuk(a, { gr: 1 });
    return '<article class="kk-tik">' + lb(a) + '<h3>' + kopk(a, a.kop.replace(/^Brieven: /, '').replace(/^./, function(q){ return q.toUpperCase(); })) + '</h3><div class="kk-tegen">' + b.map(function(q, i){ return '<div><blockquote>&ldquo;' + e(eersteZin(q.t, 90)) + '&rdquo;</blockquote><cite>' + gezicht(q.wie, i ? '#83A5F2' : '#EA9836') + ea(q.wie) + '</cite></div>'; }).join('') + '</div>' + meer(a, 'Lees beide brieven') + '</article>';
  }
  function hoofdBeeld(h){
    if (h.hype) return '<div class="kk-oud">' + L.hypeBeeld(h) + '</div>';
    if (h.soort === 'beker') return '<div class="kk-oud">' + (h.komt ? L.indelingBeeld(h) : L.bekerBeeld(h)) + '</div>';
    if (h.soort === 'elftal') return elftal(h);
    if (h.soort === 'rapport') return rapLijst(h);
    if (h.soort === 'analyse') return anaBalken(h);
    if (h.grafiek) return '<div>' + graf(h) + '</div>';
    if (h.soort === 'overzicht') return '<div>' + uitlijst((h.bord || []).slice(0, 7)) + '</div>';
    if (h.soort === 'titel') return liniaal(X.stand.slice(0, 5));
    return foto(h, breedBeeld(h) ? WIJD : '');
  }
  /* de brede foto op de voorpagina. De spatie vooraan hoort zo: een vak dat met een min begint, zet het scorebord aan de zijkant */
  var WIJD = ' -95 14 910 446';
  function breedBeeld(h){ return !!vorm(h) || (h.soort === 'voorbeschouwing' && (h.clubs || []).length > 1); }
  function voorpagina(){
    var h = X.hoofd, ct, li, ko, k3;
    if (!h) return eerste();
    gebruik(h);
    /* staat er een strip, dan gaat de cartoon naar de achterpagina: twee keer tekeningen met ballonnen is te veel */
    var im = hoofdBeeld(h), zijde = zij(), strip = pretStrip(); ct = strip ? null : pak('cartoon'); li = leesstuk(); ko = kort(3);
    var wijd = !!im && breedBeeld(h), kz = '', lp = wijd && li && strip ? leesPlaat() : '';
    /* naast een brede foto is de zijkolom lang genoeg voor de korte berichten. Het leesstuk krijgt dan een tekening ernaast */
    if (wijd && ko){ kz = '<section class="kk-klein kk-kortz"><h3>Kort</h3>' + ko + '</section>'; ko = ''; }
    k3 = [lp, li, ct ? '<figure class="kk-cartoon">' + cartoon(ct) + '<figcaption>' + e(ct.intro) + '</figcaption></figure>' : '', ko ? '<section class="kk-klein"><h3>Kort</h3>' + ko + '</section>' : ''].filter(Boolean);
    return mijnRegel() + '<div class="kk-r1"><article class="kk-hero' + (wijd ? ' kk-wijd' : '') + '">' + lb(h, h.soort === 'verslag' && !h.beker && !h.stunt && !h.derby ? 'Wedstrijd van de ronde' + (vormLab(h) ? ': ' + lab(h).charAt(0).toLowerCase() + lab(h).slice(1) : '') : '') + '<h3 class="kk-groot">' + kopk(h) + '</h3><div class="kk-in' + (im ? '' : ' kk-zonder') + '">' + im + '<div class="kk-ht"><p class="kk-intro">' + e(h.intro) + '</p>' + (leesbaar(h) ? '<button type="button" class="kk-kn" data-kka="' + ea(sl(h)) + '">' + ((VORM[vorm(h)] || [])[1] || 'Lees het verhaal') + '</button>' : '') + vr(h) + (h.hype ? L.hypeKnop(h).replace(/class="kr-kijk"/, 'class="kk-kn kk-rand"') : '') + '</div></div></article><aside class="kk-jc" aria-label="' + (X.kijk ? 'Meekijken' : 'Jouw club') + '">' + zijde + kz + '</aside></div>' +
      (k3.length ? '<div class="kk-r2 kk-n' + k3.length + '">' + k3.join('') + '</div>' : '') + (strip ? '<section class="kk-lok">' + strip + (X.pags.indexOf(4) >= 0 ? '<button type="button" class="kk-lk" data-kkp="4">Meer pret op de achterpagina</button>' : '') + '</section>' : '') + omNav();
  }
  function wat(p){
    var o = X.lijst.filter(function(a){ return pagVan(a) === p; }), n = function(s){ return o.some(function(a){ return a.soort === s; }); }, l = [];
    if (p === 2){ if (X.uits.length) l.push('alle uitslagen'); if (n('opvallend')) l.push('wat er opviel'); if (n('analyse')) l.push('de tactiekhoek'); if (n('titel')) l.push('de titelstrijd'); if (n('beker') || o.some(function(a){ return a.beker; })) l.push('de beker'); if (n('voorbeschouwing')) l.push('de volgende ronde'); }
    if (p === 3){ if (n('rapport')) l.push('de beste cijfers'); if (n('clubbeeld')) l.push('een club in beeld'); if (n('elftal')) l.push('elftal van de week'); if (n('grafiek')) l.push('de grafiek'); if (n('transfer')) l.push('transfers'); if (n('talent')) l.push('het talent'); if (X.cijfers) l.push('de cijfers'); }
    if (p === 4){ if (quizVragen().length) l.push('de quiz'); if (n('column')) l.push('de column'); if (n('regel')) l.push('een regel uitgelegd'); if (n('brieven')) l.push('brieven'); if (n('gerucht')) l.push('het gerucht'); if (X.poll) l.push('stem mee'); }
    if (p === 4 && pret()) return 'Een puzzel, een mop en ' + (quizVragen().length ? 'de quiz' : 'de strip');
    l = l.slice(0, 2); return hl(l.join(' en ') || { 2: 'uitslagen en nieuws', 3: 'cijfers en namen', 4: 'uitleg en meningen' }[p]);
  }
  function omNav(){ var r = X.pags.slice(1); return r.length ? '<nav class="kk-om kk-o' + r.length + '" aria-label="In deze krant">' + r.map(function(p){ return '<button type="button" data-kkp="' + p + '"><s>' + p + '</s><span><b>' + PAG[p] + '</b><span>' + ea(wat(p)) + '</span></span></button>'; }).join('') + '</nav>' : ''; }
  function eerste(){
    var t = X.l.volgende, n = (K.liga && K.liga.divisies) || 1;
    return '<div class="kk-dicht kk-eerst"><div><p class="kk-hand">nog heel even</p><h3 class="kk-dk" tabindex="-1">' + (X.kijk ? 'Hier is nog geen krant' : 'Hier komt jouw eerste krant') + '</h3><p class="kk-intro">Na de eerste speelronde staan hier de uitslagen, een verslag en nieuws over de clubs.' + (t ? ' Dat is ' + ea(K.tijdTekst(t)) + '.' : '') + '</p>' + (X.kijk ? '<button type="button" class="kk-kn" data-kkthuis>Naar jouw divisie</button>' : '<button type="button" class="kk-kn" data-naar="opstelling">Zet je opstelling klaar</button>') + '</div><figure class="kk-foto">' + plaat({ soort: 'column', id: 'eerste', kop: '' }) + '<figcaption>Toon Kraak heeft zijn pen al klaar.</figcaption></figure></div>' +
      (n > 1 ? '<section class="kk-st"><h3 class="kk-rub">Wil je alvast een krant zien?</h3><p>Kies bovenaan een andere divisie. Is daar al gespeeld, dan lees je mee.</p></section>' : '');
  }

  /* ---------- pagina 2 tot en met 4 ---------- */
  function blader(){ var p = X.pags, i = p.indexOf(S.pag), v = p[i - 1], n = p[i + 1]; return '<nav class="kk-om kk-twee2" aria-label="Bladeren">' + (v ? '<button type="button" data-kkp="' + v + '"><s>' + v + '</s><span><b>Terug naar</b><span>' + PAG[v] + '</span></span></button>' : '') + (n ? '<button type="button" class="kk-re" data-kkp="' + n + '"><span><b>Sla om naar</b><span>' + PAG[n] + '</span></span><s>' + n + '</s></button>' : '<button type="button" class="kk-re" data-kktafel><span><b>Verder lezen?</b><span>Pak een eerdere krant</span></span><s aria-hidden="true">' + ic('&#8630;', 'terug', 32) + '</s></button>') + '</nav>'; }
  /* wat nog geen plek kreeg op deze pagina: zo raakt geen enkel soort artikel kwijt */
  function rest(p){
    var nu = X.over.filter(function(a){ return pagVan(a) === p && X.vorige.indexOf(a) < 0; }), oud = X.over.filter(function(a){ return pagVan(a) === p && X.vorige.indexOf(a) >= 0 && a.soort !== 'cartoon' && a.kop; });
    /* in een bekerweek staat van elke soort alleen het nieuwste stuk groot. De rest krijgt het feit als kop: zo staat er niet drie keer hetzelfde */
    var al = {}, sleutelB = function(a){ var k = a.bk || a.beker; return !k || a.soort === 'verslag' ? '' : a.soort + '|' + k + '|' + !!a.winnaar; };
    X.lijst.forEach(function(a){ if (X.over.indexOf(a) < 0) al[sleutelB(a)] = 1; });
    var eerder = na22() ? nu.filter(function(a){ var k = sleutelB(a); if (!k) return false; if (al[k]) return true; al[k] = 1; return false; }) : [];
    nu = nu.filter(function(a){ return eerder.indexOf(a) < 0; });
    var kops = {}; nu.forEach(function(a){ kops[a.kop] = a.kop; });
    var feit = function(a){ return a.soort === 'rapport' && a.rapport && a.rapport[0] ? a.rapport[0].n + ' kreeg een ' + punt1(a.rapport[0].cijfer) : a.soort === 'opvallend' && a.lijst && a.lijst[0] ? eersteZin(a.lijst[0], 90) : kops[a.kop] ? eersteZin(a.intro, 90) || a.kop : (kops[a.kop] = a.kop); };
    var regels = function(kop, l){ return l.length ? '<h3 class="kk-rub">' + kop + '</h3><ul class="kk-gist">' + l.map(function(a){ gebruik(a); return '<li' + (leesbaar(a) ? ' class="kk-tik"' : '') + '>' + lb(a) + '<h4>' + kopk(a, eerder.indexOf(a) < 0 ? '' : feit(a)) + '</h4>' + (lvOpen(a) ? vr(a) : '') + '</li>'; }).join('') + '</ul>' : ''; };
    /* een drukke bekerweek wordt geen muur: na zes stukken staan alleen de koppen er nog */
    var lijst = regels('Uit de vorige krant', oud), meerNu = regels('Nog meer nieuws', nu.length > 7 ? nu.splice(6) : []) + regels('Eerder in de beker', eerder);
    /* een stuk alleen zou een gat naast zich hebben: dan komt het lijstje ernaast */
    if (nu.length === 1 && lijst && !meerNu) return '<section class="kk-streep"><div class="kk-naastl"><div>' + stuk(nu[0]) + '</div><div>' + lijst + '</div></div></section>';
    return (nu.length ? '<section class="kk-streep"><div class="kk-rest">' + nu.map(function(a){ return stuk(a); }).join('') + '</div></section>' : '') + (meerNu ? '<section class="kk-streep">' + meerNu + '</section>' : '') + (lijst ? '<section class="kk-streep">' + lijst + '</section>' : '');
  }
  function rij(k, cls){ k = k.filter(Boolean); return k.length ? '<div class="' + (cls || 'kk-g') + (k.length === 1 ? ' kk-een' : k.length === 2 ? ' kk-g2' : ' kk-g3') + '">' + k.join('') + '</div>' : ''; }
  function vak(h){ return h ? '<div>' + h + '</div>' : ''; }
  function poules(){
    var k = X.l.kerst, ik = mijn(); if (X.oud || X.kijk || !k || !k.groepen || !k.groepen.length) return { h: '' };
    var g = k.groepen.filter(function(q){ return (q.tabel || []).some(function(r){ return r.club && r.club.naam === ik; }); }), rest4 = k.groepen.filter(function(q){ return g.indexOf(q) < 0; }), toon = g.concat(rest4).slice(0, 4), an = g.length ? toon.length - g.length : 0;
    /* op de telefoon staat alleen je eigen poule er (kk-eigenp): dan hoort de rest van de kop en een streep die er niet is, weg (kk-breed) */
    var door = function(q){ return (q.tabel || []).some(function(r){ return r.door; }); }, streep = toon.some(door) ? '<span' + (g.length && !g.some(door) ? ' class="kk-breed"' : '') + '>Een blauwe streep: nu op een plek die doorgaat. </span>' : '';
    return { een: toon.length === 1, h: '<p class="kk-lab">Kerstbeker</p><h3 class="kk-k2">' + (g.length ? 'Jouw poule' + (an ? '<span class="kk-breed"> en ' + (an === 1 ? 'één andere' : tw(an) + ' andere') + '</span>' : '') : k.groepen.length > 4 ? ('Vier van de ' + tw(k.groepen.length) + ' poules') : 'De poules') + '</h3><div class="kk-poules' + (g.length ? ' kk-eigenp' : '') + (toon.length === 1 ? ' kk-p1' : '') + '">' + toon.map(function(q){ return '<section><h3>Poule ' + ea(q.naam) + '</h3><ol>' + (q.tabel || []).map(function(r){ return '<li class="' + (r.door ? 'kk-door ' : '') + (r.club && r.club.naam === ik ? 'kk-ik' : '') + '">' + logo(r.club, 24) + '<span>' + ea((r.club || {}).naam) + '</span><b>' + (r.p || 0) + '</b></li>'; }).join('') + '</ol></section>'; }).join('') + '</div><p class="kk-bij">' + streep + 'Achter de naam staan de punten.</p><button type="button" class="kk-lk" data-naar="beker">Alle poules en wedstrijden</button>' };
  }
  function wedstrijden(){
    var u = X.uits, g = u.reduce(function(s, q){ return s + q.s[0] + q.s[1]; }, 0), ov = pak(function(a){ return a.soort === 'overzicht' && X.vorige.indexOf(a) < 0; }), va = X.over.filter(function(a){ return a.soort === 'voorbeschouwing' && a.alle && a.duels && a.om > K.nu(); })[0], links, midden, rechts;
    var voor = va || (X.hoofd && X.hoofd.alle && X.hoofd.duels ? X.hoofd : null), nu = function(a){ return X.vorige.indexOf(a) < 0; };
    var vm = pak('vorm'), v1 = pak(function(a){ return a.soort === 'verslag' && nu(a); }), vb = pak(function(a){ return a.soort === 'voorbeschouwing' && !a.alle && nu(a); });
    if (vm && !nu(vm)){ X.over.push(vm); vm = null; }
    var op = pak(function(a){ return a.soort === 'opvallend' && !a.bk && nu(a); }), an = pak(function(a){ return a.soort === 'analyse' && nu(a); });
    links = (u.length ? '<h3 class="kk-rub">Uitslagen van ronde ' + X.ronde + '</h3>' + uitlijst(u) : '') + (X.oud ? '' : '<button type="button" class="kk-lk" data-naar="stand">Bekijk de stand</button>') + (X.eigen && X.eigen !== X.hoofd ? stuk(X.eigen, { kort: 1 }) : '') + stuk(vm);
    midden = v1 ? foto(v1, '0 12 720 440') + stuk(v1, { gr: 1 }) : ov ? stuk(ov, { gr: 1 }) : '';
    if (!midden && X.hoofd && X.hoofd.soort === 'verslag') midden = stuk(X.hoofd, { gr: 1 });
    /* Dit viel op staat als band onder de drie kolommen: zo blijft er geen gat onder de uitslagen */
    var ti = pak(function(a){ return a.soort === 'titel' && nu(a); }), top5 = !vb && !ti && !X.oud && X.stand.length > 4 ? '<section class="kk-st"><h3 class="kk-rub">Bovenaan</h3><ol class="kk-tops">' + X.stand.slice(0, 5).map(function(q){ return '<li' + (!X.kijk && q.naam === mijn() ? ' class="kk-ik"' : '') + '>' + logo(q, 28) + '<span>' + ea(q.naam) + '</span><b>' + q.p + '</b></li>'; }).join('') + '</ol><p class="kk-bij">Achter de naam staan de punten.</p></section>' : '';
    rechts = stuk(vb) + (v1 ? stuk(ov) : '') + (X.oud || X.kijk || !X.l.voorspel ? '' : '<button type="button" class="kk-kn" data-naar="wedstrijd" data-job="voorspel">Voorspel de uitslagen</button>') + (X.vsp ? stuk(X.vsp) : '') + top5;
    var tl = X.oud || X.kijk ? '' : liniaal(X.stand.slice(0, 5)), bk = X.over.filter(function(a){ return (a.beker || a.soort === 'beker') && !a.komt && nu(a); }).slice(0, 2);
    var titel = ti || (tl && !top5) ? '<section>' + (ti ? '<article class="kk-tik">' + lb(ti) + '<h3 class="kk-k2">' + kopk(ti) + '</h3>' + tl + '<p>' + e(ti.intro) + '</p>' + meer(ti) + '</article>' : '<p class="kk-lab">Bovenaan</p><h3 class="kk-k2">De top vijf op een lijn</h3>' + tl + '<p>De punten na ronde ' + (X.l.ronde || X.ronde) + '.' + rondesZin(X.l) + '</p>') + '</section>' : '';
    var bek = bk.length ? '<section>' + bk.map(function(a){ return stuk(a, { gr: 1 }); }).join('') + '</section>' : '', kn = X.oud ? '' : kort(10, 1), po = poules(), paar;
    /* steeds twee vakken naast elkaar: een poule of het korte nieuws vult een lege plek */
    paar = [titel, bek].filter(Boolean); if (paar.length < 2 && po.een){ paar.push('<section>' + po.h + '</section>'); po.h = ''; }
    if (paar.length === 1 && kn){ paar.push('<section><h3 class="kk-rub">Kort nieuws</h3>' + kort(6) + '</section>'); kn = ''; }
    return pk('Wedstrijden', u.length ? g + (g === 1 ? ' goal' : ' goals') + ' in ' + u.length + (u.length === 1 ? ' wedstrijd' : ' wedstrijden') : 'Uitslagen en nieuws') +
      (voor && K.nu() < voor.om ? '<div class="kk-g2 kk-voorr"><section><h3 class="kk-rub">Dit staat er op het programma, ' + ea(K.tijdTekst(voor.om)) + '</h3>' + duels(voor) + '</section><div>' + stuk(voor, { gr: 1 }) + '</div></div><div class="kk-streep"></div>' : '') +
      rij([vak(links), vak(midden), vak(rechts)]) + (op ? '<div class="kk-streep kk-opb">' + opvalStuk(op) + '</div>' : '') + (an ? '<div class="kk-streep">' + anaStuk(an) + '</div>' : '') + (paar.length ? '<div class="kk-streep">' + rij(paar, 'kk-gelijk') + '</div>' : '') + (po.h ? '<section class="kk-streep">' + po.h + '</section>' : '') + rest(2) + (kn ? '<section class="kk-streep"><h3 class="kk-rub">Kort nieuws</h3>' + kn + '</section>' : '') + blader();
  }
  function spelers(){
    var el = pak('elftal'), sv = pak('svw'), gr = pak('grafiek'), top = X.oud ? [] : (X.l.topscorers || []).slice(0, 5), cf = X.cijfers, dl = pak('doelen'), n = el ? el.elf.filter(function(q){ return q.club === mijn(); }).length : 0;
    var A = el ? '<article class="kk-tik">' + lb(el) + '<h3 class="kk-k2">' + kopk(el) + '</h3>' + elftal(el) + '<p class="kk-bij">' + (n && !X.kijk ? hl(tw(n)) + (n === 1 ? ' speler' : ' spelers') + ' van jouw club ' + (n === 1 ? 'staat' : 'staan') + ' erin, met een oranje rand.' : e(eersteZin(el.intro))) + '</p></article>' : '';
    /* onder de topscorers is plek: daar komt het nieuwste bekerrapport */
    var rb = na22() ? pak(function(a){ return a.soort === 'rapport' && a.bk && a.rapport && X.vorige.indexOf(a) < 0; }) : null;
    var B = (sv ? stuk(sv, { gr: 1 }) : '') + (top.length ? '<section class="kk-st"><h3 class="kk-rub">Topscorers</h3><ol class="kk-tops">' + top.map(function(t){ return '<li>' + gezicht(t.naam, ring(clubVan(t.club))) + '<span>' + ea(t.naam) + '<small>' + ea(t.club) + '</small></span><b>' + t.g + '</b></li>'; }).join('') + '</ol></section>' : '') + (rb ? '<div class="kk-rb">' + rapStuk(rb) + '</div>' : '');
    var G = gr ? '<article>' + lb(gr) + '<h3 class="kk-k2">' + kopk(gr) + '</h3>' + graf(gr) + '<div class="kk-voet">' + (leesbaar(gr) ? '<button type="button" class="kk-lk" data-kka="' + ea(sl(gr)) + '">' + (lvOpen(gr) ? 'Naar de grafiekvraag' : 'Lees over de grafiek') + '</button>' : '') + vr(gr) + '</div></article>' : '';
    var D = (cf && cf.rijen && cf.rijen.length ? '<section class="kk-st"><h3 class="kk-rub">' + e(cf.kop) + '</h3><dl class="kk-cij">' + cf.rijen.map(function(c){ return '<div><dt>' + ea(c.l) + '<small>' + ea(c.c) + '</small></dt><dd><b>' + e(c.w) + '</b></dd></div>'; }).join('') + '</dl></section>' : '') + (dl ? doelStuk(dl) : '');
    var een = A ? rij([A, vak(B)], 'kk-gd') : '', twee = rij([G, vak(A ? D : B + D)], 'kk-gd');
    var ra = pak(function(a){ return a.soort === 'rapport' && !a.bk && X.vorige.indexOf(a) < 0; }), cb = pak(function(a){ return a.soort === 'clubbeeld' && X.vorige.indexOf(a) < 0; }), nul = rij([ra ? rapStuk(ra) : '', cb ? beeldStuk(cb) : ''], 'kk-gd');
    if (nul && (een || twee)) nul += '<div class="kk-streep"></div>';
    return pk('Clubs en spelers', X.ronde ? 'Wie viel er op rond ronde ' + X.ronde + '?' : 'Namen en cijfers') + nul + een + (een && twee ? '<div class="kk-streep">' + twee + '</div>' : twee) + rest(3) + blader();
  }
  /* de seizoensdoelen: een stip per club die nu op koers ligt */
  function doelStuk(a){
    var r = (a.grafiek && a.grafiek.rijen) || [], met = r.filter(function(x){ return x.k; }), ok = met.filter(function(x){ return x.ok; }), weet = !!(a.grafiek && a.grafiek.koers);
    return '<article class="kk-st kk-tik">' + lb(a) + '<h3>' + kopk(a) + '</h3>' + (weet ? '<p class="kk-doel" role="img" aria-label="' + ok.length + ' van de ' + met.length + ' clubs liggen op koers">' + met.map(function(x, i){ return '<i class="' + (i < ok.length ? 'kk-v' : '') + '"></i>'; }).join('') + '</p>' : '') + '<p>' + e(a.intro) + '</p>' + meer(a) + '</article>';
  }
  function pollHtml(a){
    var tel = a.tel, n = tel ? tel.reduce(function(p, q){ return p + q; }, 0) : 0;
    return '<div class="kk-poll" tabindex="-1">' + (a.opties || []).map(function(o, i){ var p = n ? Math.round(100 * tel[i] / n) : 0; return a.soort === 'pollLive' && !tel ? '<button type="button" data-kkstem="' + i + '" aria-pressed="false"><span>' + e(o) + '</span></button>' : '<p class="kk-optie' + (a.mijn === i ? ' kk-mij' : '') + '"><span>' + e(o) + (a.mijn === i ? ' <small>jouw stem</small>' : '') + '</span><em>' + p + '%</em><i style="width:' + p + '%"></i></p>'; }).join('') + '</div>';
  }
  function pollStuk(a){ return '<section class="kk-st">' + lb(a) + '<h3>' + e(a.vraag || a.kop) + '</h3><p>' + e(a.intro) + '</p>' + pollHtml(a) + '</section>'; }
  function persruimte(alleen){
    var l = X.l, p = l.pers && l.pers.ronde === l.ronde ? l.pers.lijst || [] : [], w = K.club && K.club.persWed, al = K.club && K.club.pers && w && K.club.pers.ronde === w.ronde, kan = !X.kijk && w && w.ronde === l.ronde && !al;
    if (X.oud || (!p.length && !kan)) return '';
    /* nog geen reacties: dan alleen een knopje onderaan, en geen leeg vak */
    if (!p.length && na22()) return alleen ? '<p><button type="button" class="kk-lk" data-naar="huis">Geef jouw reactie op de wedstrijd</button></p>' : '';
    if (alleen) return '';
    return '<section class="kk-st"><h3 class="kk-rub">Persruimte</h3>' + (p.length ? p.slice(-6).reverse().map(function(x){ return '<p class="kk-quo">&ldquo;' + e(x.zin) + '&rdquo;<cite>Clubbaas van ' + ea(x.naam) + '</cite></p>'; }).join('') : '<p>Nog niemand gaf een reactie op deze ronde.</p>') + (kan ? '<button type="button" class="kk-lk" data-naar="huis">Geef jouw reactie</button>' : '') + '</section>';
  }
  function achter(){
    var co = pak('column'), re = pak('regel') || pak('brieven') || pak('gerucht'), ge = pak('gerucht') || pak('brieven'), P = persruimte(), po = X.poll, t = X.l.tegen && (X.l.tegen.tijd || X.l.volgende);
    var A = co ? stuk(co, { gr: 1 }) : '', B = re ? stuk(re, { gr: 1, boven: re.soort === 'gerucht' ? '' : '<figure class="kk-foto kk-rp">' + plaat(re) + '</figure>' }) : '', vakken = [A, B, vak((ge ? stuk(ge) : '') + P)].filter(Boolean);
    var qz = quizStuk(), pr = pretDelen(), ct = pr && vakken.length < 3 ? pak(function(a){ return a.soort === 'cartoon' && X.vorige.indexOf(a) < 0; }) : null, r;
    if (ct) vakken.unshift(stuk(ct)); r = rij(vakken);
    return pk('Achterpagina', pr ? 'Lachen, puzzelen en meedoen' : 'Meningen, uitleg en meedoen') + (pr ? pr[0] + (r ? '<div class="kk-streep">' + r + '</div>' : '') + '<div class="kk-puz">' + pr[1] + qz + '</div>' + pr[2] : (qz ? qz + (r ? '<div class="kk-streep"></div>' : '') : '') + r) + rest(4) + (X.oud || X.kijk ? '' : '<section class="kk-slot' + (po ? '' : ' kk-een') + '"><div><p class="kk-hand">' + (X.l.vakantie ? 'fijne vakantie!' : 'tot de volgende krant!') + '</p><h3>Dit was ' + (X.ronde ? 'editie ' + X.ronde : 'deze krant') + '</h3><p>' + (t || X.l.volgende ? 'Na de wedstrijden van ' + ea(K.tijdTekst(X.l.volgende).replace(/ om .*/, '')) + ' ligt de volgende krant klaar. ' : '') + 'Oude kranten blijven op de leestafel liggen.</p>' + persruimte(1) + '</div>' + (po ? '<div><h3>' + e(po.vraag) + '</h3><p>' + (po.tel ? 'De uitslag staat na de volgende ronde in de krant.' : e(po.intro)) + '</p>' + pollHtml(po) + '</div>' : '') + '</section>') + blader();
  }

  /* ---------- (v825) de nieuwe rubrieken ---------- */
  function punt1(n){ return String(n).replace('.', ','); }
  function opLijst(a){ return '<ol class="kk-op">' + (a.lijst || []).map(function(t){ return '<li><span>' + e(t) + '</span></li>'; }).join('') + '</ol>'; }
  function opvalStuk(a){ gebruik(a); return '<article class="kk-st">' + lb(a) + '<h3>' + e(a.kop) + '</h3>' + opLijst(a) + '</article>'; }
  function rapLijst(a){ return '<ol class="kk-rap">' + (a.rapport || []).map(function(s){ return '<li>' + gezicht(s.n, ring(clubVan(s.c))) + '<span><b>' + ea(s.n) + '</b><small>' + ea(s.c) + ', ' + ea(s.w) + '</small></span><em>' + punt1(s.cijfer) + '</em></li>'; }).join('') + '</ol>'; }
  function rapStuk(a){ return '<article class="kk-tik">' + lb(a) + '<h3 class="kk-k2">' + kopk(a) + '</h3>' + rapLijst(a) + meer(a, 'Lees het hele rapport') + '</article>'; }
  function beeldCijfers(a){ return '<dl class="kk-beeld">' + (a.beeld || []).map(function(q){ return '<div><dd>' + ea(q[1]) + '</dd><dt>' + ea(q[0]) + '</dt></div>'; }).join('') + '</dl>'; }
  function beeldStuk(a){ var c = (a.clubs || [])[0] || {}; return '<article class="kk-tik">' + lb(a) + '<div class="kk-bkop">' + logo(volClub(c), 76) + '<h3 class="kk-k2">' + kopk(a, c.naam) + '</h3></div>' + beeldCijfers(a) + '<p>' + e(a.intro) + '</p>' + meer(a, 'Maak kennis met de club') + '</article>'; }
  /* balbezit en schoten van beide clubs, als twee balken die samen vol zijn */
  function anaBalken(a){
    var q = a.ana, c = (a.clubs || []).map(volClub); if (!q || c.length < 2) return '';
    return '<div class="kk-ana"><p class="kk-anak"><span>' + logo(c[0], 34) + '<b>' + ea(c[0].naam) + '</b><small>' + ea(q.f[0]) + '</small></span><strong>' + a.score.join(' - ') + '</strong><span>' + logo(c[1], 34) + '<b>' + ea(c[1].naam) + '</b><small>' + ea(q.f[1]) + '</small></span></p>' +
      [['Balbezit', q.b, '%'], ['Schoten', q.s, '']].map(function(r){ var t = r[1][0] + r[1][1] || 1; return '<p class="kk-anar"><b>' + r[1][0] + r[2] + '</b><span>' + r[0] + '</span><b>' + r[1][1] + r[2] + '</b><i aria-hidden="true"><s style="width:' + (100 * r[1][0] / t).toFixed(1) + '%"></s></i></p>'; }).join('') + '</div>';
  }
  function anaStuk(a){ return '<article class="kk-tik kk-anas"><div>' + lb(a) + '<h3 class="kk-k2">' + kopk(a) + '</h3><p>' + e(a.intro) + '</p>' + meer(a, 'Lees de uitleg') + '</div>' + anaBalken(a) + '</article>'; }
  /* de quiz: drie vragen over wat er in deze krant staat. Zonder munten, dus alles gebeurt in de pagina zelf */
  var quiz = {};
  function quizVragen(){
    if (X.quiz) return X.quiz; var u = X.uits || [], v = [], z = K.C.rng(K.C.hash('quiz' + X.ronde + mijn())), meng = function(l){ return l.map(function(q){ return [z(), q]; }).sort(function(a, b){ return a[0] - b[0]; }).map(function(q){ return q[1]; }); };
    var uniek = function(l){ return l.filter(function(q, i){ return q && l.indexOf(q) === i; }); }, erbij = function(vr, goed, fout, uitleg){ var f = meng(uniek(fout).filter(function(q){ return q !== goed; })).slice(0, 2); if (goed && f.length === 2) v.push({ v: vr, g: goed, o: meng([goed].concat(f)), u: uitleg }); };
    if (u.length){
      var w = meng(u)[0], s = w.s, so = Math.max.apply(null, u.map(function(q){ return q.s[0] + q.s[1]; })), veel = u.filter(function(q){ return q.s[0] + q.s[1] === so; });
      erbij('Hoe eindigde ' + w.t + ' tegen ' + w.u + '?', s.join('-'), [(s[0] + 1) + '-' + s[1], s[0] + '-' + (s[1] + 1), (s[0] + 1) + '-' + (s[1] + 1)], 'Het werd ' + s.join('-') + '.');
      if (veel.length === 1 && u.length > 2) erbij('In welke wedstrijd vielen de meeste goals?', veel[0].t + ' tegen ' + veel[0].u, u.map(function(q){ return q.t + ' tegen ' + q.u; }), 'Daar vielen ' + tw(so) + (so === 1 ? ' goal.' : ' goals.'));
    }
    var ra = X.lijst.filter(function(a){ return a.soort === 'rapport' && !a.bk && X.vorige.indexOf(a) < 0; })[0]; if (ra && ra.rapport[0].cijfer > ra.rapport[1].cijfer) erbij('Wie kreeg het hoogste cijfer van deze ronde?', ra.rapport[0].n, ra.rapport.slice(1).map(function(q){ return q.n; }), ra.rapport[0].n + ' kreeg een ' + punt1(ra.rapport[0].cijfer) + '.');
    return X.quiz = v.length >= 2 ? v : [];
  }
  function quizStuk(){
    var v = quizVragen(); if (!v.length) return ''; var sl0 = X.div + '|' + X.ronde + '|', al = v.filter(function(q, i){ return quiz[sl0 + i] != null; }).length, goed = v.filter(function(q, i){ return quiz[sl0 + i] === q.g; }).length;
    return '<section class="kk-quiz" id="kkQuiz"><p class="kk-lab">Krantenquiz</p><h3 class="kk-k2">Heb je goed gelezen?</h3><p>Alle antwoorden staan in deze krant. Je verdient hier geen munten.</p><div class="kk-qr">' + v.map(function(q, i){
      var k = quiz[sl0 + i]; return '<fieldset><legend>' + ea(q.v) + '</legend>' + q.o.map(function(o, j){ return k == null ? '<button type="button" data-kkquiz="' + i + '|' + j + '">' + ea(o) + '</button>' : '<p class="kk-qa' + (o === q.g ? ' kk-goed' : o === k ? ' kk-fout' : '') + '">' + ea(o) + (o === q.g ? '<small>goed antwoord</small>' : o === k ? '<small>jouw antwoord</small>' : '') + '</p>'; }).join('') + (k == null ? '' : '<p class="kk-qu" tabindex="-1">' + (k === q.g ? 'Goed! ' : 'Helaas. ') + ea(q.u) + '</p>') + '</fieldset>'; }).join('') + '</div>' + (al === v.length ? '<p class="kk-quit" role="status">Je had er ' + goed + ' van de ' + v.length + ' goed.</p>' : '') + '</section>';
  }

  /* ---------- het leesscherm ---------- */
  function tip(a){ return a.soort === 'grafiek' ? ['Lees eerst de legenda.', 'Kijk wat de kleuren betekenen. Zoek dan de langste of de kortste balk.'] : L.leesTip(a); }
  function minuten(a){ var n = [a.kop, a.intro].concat(a.tekst || []).join(' ').split(/\s+/).filter(Boolean).length, m = Math.max(1, Math.round(n / 130)); return m === 1 ? '1 minuut lezen' : m + ' minuten lezen'; }
  /* de laatste tussenstand in een alinea van een verslag: "(1-0)", "maakt er 2-0 van", "van ver: 1-0." of "GOAL! 1-0.". De thuisclub staat
     voorop. Een eindstand met de winnaar voorop past niet bij de score van een uitclub, en telt dan niet mee */
  function stand(t, sc){ var m, r = /\((\d{1,2}-\d{1,2})\)|er (\d{1,2}-\d{1,2}) van|[:!] (\d{1,2}-\d{1,2})\./g, u = '', q; while ((m = r.exec(t))){ if (m[3] && sc){ q = m[3].split('-'); if (+q[0] > sc[0] || +q[1] > sc[1]) continue; } u = m[1] || m[2] || m[3]; } return u; }

  /* ---------- de vormen van een verslag ---------- */
  var HOOFD = {
    Opa: ['Opa Courant', 'v9k3o0m0e0c1', '<path d="M-37 -20Q-40 -50 2 -51Q40 -50 38 -22Q56 -20 58 -12Q30 -15 0 -16Q-22 -16 -37 -12Z" fill="#6A5A4A" stroke="#14224C" stroke-width="2"/><path d="M-30 -26Q0 -34 36 -24" fill="none" stroke="#8D7A66" stroke-width="2.5"/><path d="M0 9Q-8 2 -19 9Q-26 13 -29 8Q-28 20 -15 19Q-4 18 0 13Q4 18 15 19Q28 20 29 8Q26 13 19 9Q8 2 0 9Z" fill="#FBF6F1" stroke="#14224C" stroke-width="1.6"/><g fill="none" stroke="#14224C" stroke-width="2.2"><circle cx="-14" cy="-6" r="11"/><circle cx="14" cy="-6" r="11"/><path d="M-3 -7h6"/></g>'],
    Noor: ['Noor Courant', 'v1k1o4m0e1c7', '<path d="M-38 -14Q-40 -50 0 -51Q40 -50 38 -14Q0 -28 -38 -14Z" fill="#204ECF" stroke="#14224C" stroke-width="2"/><path d="M-40 -11Q0 -28 40 -11L39 -21Q0 -37 -39 -21Z" fill="#FBF6F1" stroke="#14224C" stroke-width="2"/><circle cy="-55" r="10" fill="#FBF6F1" stroke="#14224C" stroke-width="2"/>']
  };
  /* wat er gezegd wordt, zie je aan het gezicht: blij bij een goal, geschrokken bij pech of een kaart, en anders gewoon */
  function hoofd(wie, t){ var h = HOOFD[wie], st = /rode kaart|rood\b|\bpaal\b|\blat\b|\bnaast\b|gaat over|redt\b|tegen!|stopt een bal/i.test(t || '') ? 'oeps' : /goal|scoort|scoren|raak|wint\b|wonnen/i.test(t || '') ? 'blij' : ''; return '<svg class="kk-hoofd" viewBox="-60 -68 120 118" aria-hidden="true">' + (window.AVATAR && AVATAR.inhoud ? AVATAR.inhoud(h[0], h[1], st) : '') + h[2] + '</svg>'; }
  /* een stuk van een live verslag, een gesprek of een vraag: { k: de klasse, h: de opmaak }. Niets als het stuk er niet zo uitziet */
  function vormStuk(a, t, zet){
    var v = vorm(a), m;
    if (v === 'live' && (m = /^(?:Minuut (\d+)|(Vooraf|Rust|Einde)): ([\s\S]+)$/.exec(t))){
      var s = m[1] ? stand(m[3], a.score) : '', rood = /rode kaart|dus rood/i.test(m[3]), c = s && (a.clubs || []).filter(function(q){ return m[3].indexOf(q.naam) >= 0; }); c = c && c.length === 1 ? '<i class="kk-gl" aria-hidden="true">' + logo(volClub(c[0]), 28) + '</i>' : '';
      return { k: 'kk-li' + (s ? ' kk-goal' : m[1] ? '' : ' kk-halte') + (rood ? ' kk-rood' : ''), h: '<span class="kk-min">' + (m[1] ? '<span class="kk-sr">Minuut </span>' + m[1] : m[2]) + c + '</span><p>' + zet(m[3]) + '</p>' + (s ? '<b class="kk-tus2" aria-hidden="true">' + s + '</b>' : '') };
    }
    if (v === 'tribune' && (m = /^(Opa|Noor): ([\s\S]+)$/.exec(t))) return { k: 'kk-zeg kk-' + m[1].toLowerCase(), h: hoofd(m[1], m[2]) + '<p><b>' + m[1] + '<span class="kk-sr">:</span></b> ' + zet(m[2]) + '</p>' };
    if (v === 'vragen' && (m = /^([^?]+\?) ([\s\S]+)$/.exec(t))) return { k: 'kk-vrg', h: '<p><b>' + zet(m[1]) + '</b> <span>' + zet(m[2]) + '</span></p>' };
    /* de bal: de stand ervoor, en het grapje los eronder. Een grapje is wat er na het nieuws nog komt: zonder getal, pass of redding */
    if (v === 'bal' && t !== a.tekst[0] && t !== a.tekst[a.tekst.length - 1]){
      var z = t.match(/[^.!?]+[.!?]+(?:\s+|$)/g) || [t], g = [], sb = stand(t, a.score); if (z.join('') !== t) z = [t];
      while (z.length > 1 && g.length < 2 && !/\d|:|pass |[Kk]eeper|houdt mij|poging|rood/.test(z[z.length - 1])) g.unshift(z.pop());
      return { k: 'kk-bz' + (sb ? ' kk-bgoal' : ''), h: (sb ? '<b class="kk-tus2" aria-hidden="true">' + sb + '</b>' : '') + '<p>' + zet(z.join('').trim()) + (g.length ? ' <span class="kk-grap">' + zet(g.join('').trim()) + '</span>' : '') + '</p>' };
    }
    return null;
  }
  function balKop(a){ var p = nieuwePlaat(a, '186 152 320 320', 1); return '<p class="kk-balk2">' + (p ? '<span aria-hidden="true">' + p.replace(/ role="img" aria-label="[^"]*"/, '') + '</span>' : '') + '<b>De bal vertelt</b></p>'; }
  /* de wedstrijd zelf ophalen voor de lijn met goals en de cijfers. Dit is alleen lezen: het telt niet als bekeken (dat doet markeer in
     clubbaas.js, pas als de herhaling loopt) en de krant is dicht zolang je je eigen wedstrijd nog niet zag */
  function haalWed(a){
    if (!a.wed || !a.wed.dag) return null; var k = a.wed.dag + '|' + a.wed.div + '|' + a.wed.m; if (wed[k] !== undefined) return wed[k];
    wed[k] = null;
    K.api('/wedstrijd?dag=' + encodeURIComponent(a.wed.dag) + '&div=' + a.wed.div + '&m=' + a.wed.m).then(function(w){
      if (!w || !w.sim) return;
      wed[k] = { g: (w.sim.momenten || []).filter(function(x){ return x.s === 'goal'; }).map(function(x){ return [x.m, x.naam, x.k]; }), sch: w.sim.schoten, bez: w.sim.bezit };
      if (K.scherm === 'krant' && open() && sl(open()) === sl(a)){ var v = document.querySelector('#cb-krant .kk-wedvak'), z = document.querySelector('#cb-krant .kk-cijvak'); if (v) v.innerHTML = wedLijn(wed[k].g, a.clubs); if (z) z.innerHTML = cijVak(a, wed[k]); var t = document.querySelector('#cb-krant .kk-goaltekst'); if (t) t.innerHTML = goalZin(a, wed[k]); }
    });
    return null;
  }
  function goalZin(a, w){ if (!w || !w.g.length) return ''; var per = [0, 1].map(function(k){ return w.g.filter(function(x){ return x[2] === k; }).map(function(x){ return x[1] + ' (' + x[0] + ')'; }); }); return e([0, 1].filter(function(k){ return per[k].length; }).map(function(k){ return 'Voor ' + a.clubs[k].naam + ' scoorde' + (per[k].length > 1 ? 'n ' : ' ') + (per[k].length > 1 ? per[k].slice(0, -1).join(', ') + ' en ' + per[k][per[k].length - 1] : per[k][0]) + '.'; }).join(' ') + ' Het getal is de minuut.'); }
  function cijVak(a, w){
    var c = a.cij || {}, sch = c.sch || (w && w.sch), bez = c.bez || (w && w.bez), r = [], toe = c.toe;
    if (!toe){ var m = /([\d.]+) toeschouwers/.exec(a.intro || ''); toe = m ? +m[1].replace(/\./g, '') : 0; }
    if (toe) r.push(['Toeschouwers', K.munt(toe)]); if (sch) r.push(['Schoten', sch[0] + ' om ' + sch[1]]); if (bez) r.push(['Balbezit', Math.round(bez[0]) + '% om ' + Math.round(bez[1]) + '%']);
    return r.length ? '<section><h3>In cijfers</h3><dl class="kk-cij">' + r.map(function(q){ return '<div><dt>' + q[0] + '</dt><dd>' + q[1] + '</dd></div>'; }).join('') + '</dl></section>' : '';
  }
  function extra(a){
    var h = '';
    if (a.grafiek) h = a.soort === 'grafiek' ? graf(a) : '<div class="kk-oud">' + L.grafiekBeeld(a) + '</div>';
    else if (a.soort === 'elftal') h = elftal(a);
    else if (a.soort === 'rapport') h = rapLijst(a);
    else if (a.soort === 'analyse') h = anaBalken(a);
    else if (a.soort === 'clubbeeld') h = beeldCijfers(a);
    else if (a.soort === 'overzicht') h = a.bord ? uitlijst(a.bord) : '';
    else if (a.soort === 'voorspel') h = '<div class="kk-oud">' + L.voorspelBeeld(a) + '</div>';
    else if (a.poules) h = '<div class="kk-oud">' + L.pouleBeeld(a) + '</div>';
    else if (a.duels && a.duels.length) h = duels(a);
    else if (a.soort === 'voorbeschouwing') h = '<div class="kk-oud">' + L.vooruitBeeld(a) + '</div>';
    else if (a.komt) h = '<div class="kk-oud">' + L.indelingBeeld(a) + '</div>';
    else if (a.soort === 'beker') h = (a.bord && a.bord.length ? uitlijst(a.bord) : '');
    else if (a.soort === 'titel' && !X.oud && !X.kijk) h = liniaal(X.stand.slice(0, 5));
    else if (a.eigen) h = X.lijn.length > 1 && !X.oud ? '<figure class="kk-wlijn"><h3>Jouw plek na elke ronde</h3>' + plekLijn(X.lijn, smal() ? 340 : 600, smal() ? 120 : 150, Math.max(X.stand.length, 2)) + '</figure>' : '';
    return h;
  }
  function citaten(a){
    var p = X.l.pers; if ((a.soort !== 'verslag' && !a.eigen) || !p || a.ronde !== p.ronde || !a.clubs) return '';
    var n = a.clubs.map(function(c){ return c.naam; }); return (p.lijst || []).filter(function(x){ return n.indexOf(x.naam) >= 0; }).map(function(x){ return '<blockquote>&ldquo;' + e(x.zin) + '&rdquo;<cite>De clubbaas van ' + ea(x.naam) + ' na afloop</cite></blockquote>'; }).join('');
  }
  function vraag(a){
    if (!lvKan(a)) return a.eigen ? '<p class="kk-geenv">Dit is een kort bericht, zonder leesvraag.' + (X.met.length ? ' De stukken met een vraag staan bij de stippen boven de krant.' : '') + '</p>' : '';
    var al = lvGedaan(a), mis = al ? null : lvMis(a), u = S.uit && S.uit.id === a.id ? S.uit : null, gr = a.soort === 'grafiek', tp = tip(a), twee = K.R.leesTwee || 0;
    var h = '<section class="kk-vraag" data-kkart="' + ea(a.id) + '" aria-label="' + (gr ? 'Grafiekvraag' : 'Leesvraag') + '"><p class="kk-lab">' + (gr ? 'Grafiekvraag' : 'Leesvraag') + (al ? '' : ', ' + lvWaard(a) + ' munten') + '</p><h3>' + e(a.lv.v) + '</h3>' + (al ? '' : '<p class="kk-tip"><b>' + ea(tp[0].replace(/\.?$/, '.')) + '</b> ' + ea(tp[1]) + '</p>') +
      a.lv.o.map(function(o, i){ var g = al && u && u.juist === o, f = al ? u && !u.goed && u.keuze === i : mis && mis.k === i; return '<button type="button" class="kk-op ' + (g ? 'kk-goed' : f ? 'kk-fout' : '') + '" data-kkop="' + i + '"' + (al || (mis && mis.k === i) ? ' disabled' : '') + '><i>' + 'ABCDEF'.charAt(i) + '</i><span>' + e(o) + '</span></button>'; }).join('') +
      '<p class="kk-uit" role="status" tabindex="-1">' + (al ? (al.goed ? '<b>Goed gelezen!</b>' + (al.m ? ' Je kreeg ' + al.m + ' munten.' : '') : '<b>Dat was het niet.</b>' + (u && u.juist ? ' Het goede antwoord is: ' + e(u.juist) + '.' : ' Je hebt deze vraag al gemaakt.')) : mis ? '<b>Nog niet.</b> ' + (gr ? 'Bekijk de grafiek nog een keer' : mis.h >= 0 ? 'Lees de gele alinea nog een keer' : 'Lees het stuk nog een keer') + ' en kies opnieuw. Nu voor ' + twee + ' munten.' : 'Fout? Dan krijg je nog een kans, voor ' + twee + ' munten.') + '</p>';
    if (al){ var vg = X.met.filter(function(x){ return x !== a && lvOpen(x) && leesbaar(x); })[0]; h += vg ? '<button type="button" class="kk-kn" data-kka="' + ea(sl(vg)) + '">Volgende: ' + e(vg.kop) + '</button>' : '<button type="button" class="kk-kn" data-kksluit>Terug naar de krant</button>'; }
    return h + '</section>';
  }
  function knoppen(a){
    /* voorspellen (ook wie er kampioen wordt) staat bij Wedstrijden */
    return L.hypeKnop(a).replace(/class="kr-kijk"/, 'class="kk-kn"').replace('data-naar="stand"', 'data-naar="wedstrijd" data-job="voorspel"') + (a.wed ? '<button type="button" class="kk-lk" data-kijk="' + ea(a.wed.dag) + '|' + a.wed.div + '|' + a.wed.m + '">Kijk de wedstrijd terug</button>' : '') + ((a.soort === 'voorbeschouwing' && !a.beker && a.om > K.nu() && !X.kijk && !X.oud) || a.naarStand ? '<button type="button" class="kk-kn kk-rand" data-naar="wedstrijd" data-job="voorspel">Voorspel de uitslag</button>' : '');
  }
  function leesscherm(a){
    var P = [a.intro].concat(a.tekst || []).filter(Boolean), mis = lvKan(a) && !lvGedaan(a) && a.soort !== 'grafiek' ? lvMis(a) : null, geel = mis && mis.h >= 0 ? mis.h : -1, gb = {}, w = haalWed(a), ver = a.soort === 'verslag', ex = extra(a), voorin = a.soort === 'grafiek' || a.soort === 'doelen' || a.eigen, vorige = '';
    if (S.nu >= P.length) S.nu = 0;
    var vm = vorm(a), st = ver && !/^(live|bal|tribune|vragen)$/.test(vm) ? P.map(function(p, i){ var s = i ? stand(p, a.score) : ''; if (s === vorige) s = ''; else if (s) vorige = s; return s; }) : [], mets = st.some(Boolean);
    var zet = function(t){ return L.metWoorden(e(t), gb); }, body = P.map(function(p, i){ var vs = i && vm ? vormStuk(a, p, zet) : null, vak0 = i === 1 && VORM[vm] ? '<div class="kk-v kk-v-' + vm + '">' + (vm === 'bal' ? balKop(a) : '') : '', vak1 = i && i === P.length - 1 && VORM[vm] ? '</div>' : ''; return vak0 + '<div class="kk-al' + (vs ? ' ' + vs.k : '') + (i === geel ? ' kk-hint' : '') + (S.per && i === S.nu ? ' kk-nu' : '') + '" data-kkal="' + i + '">' + (st[i] ? '<span class="kk-tus"><span class="kk-sr">Tussenstand </span>' + st[i] + '</span>' : '') + (vs ? vs.h : '<p class="' + (i ? '' : 'kk-intro') + '">' + zet(p) + '</p>') + '</div>' + vak1 + (i === 0 && voorin ? ex : ''); }).join('') + (a.eigen ? '<p class="kk-goaltekst">' + (w ? goalZin(a, w) : '') + '</p>' : '');
    if (S.per) body += '<div class="kk-pt"><button type="button" class="kk-kn kk-rand" data-kkstap="-1"' + (S.nu ? '' : ' disabled') + '>Vorige</button><span>' + (S.nu + 1) + ' van ' + P.length + '</span><button type="button" class="kk-kn" data-kkstap="1"' + (S.nu < P.length - 1 ? '' : ' disabled') + '>Volgende</button></div>';
    if (a.cartoon) body += '<div class="kk-cartoon">' + cartoon(a) + '</div>';
    var heel = /^(regel|brieven)$/.test(a.soort), im = voorin || a.duels || (a.soort === 'voorbeschouwing') ? '' : a.hype ? '<div class="kk-oud kk-lbreed">' + L.hypeBeeld(a) + '</div>' : a.soort === 'beker' && !a.komt && !a.poules ? '<div class="kk-oud kk-lbeker">' + L.bekerBeeld(a) + '</div>' : plaat(a, smal() ? (vorm(a) ? '0 12 720 462' : '0 14 720 400') : '-260 152 1240 307');
    if (im && im.indexOf('<svg') === 0) im = '<figure class="kk-foto kk-lplaat' + (heel ? ' kk-heel' : vorm(a) ? ' kk-lvorm' : '') + '">' + im + (bijschrift(a) ? '<figcaption>' + e(bijschrift(a)) + ' Tekening: Clubbaas Courant</figcaption>' : '') + '</figure>';
    var mv = a.mvdw ? '<section class="kk-mv">' + gezicht(a.mvdw.naam, ring(volClub((a.clubs || [])[a.mvdw.k || 0]))) + '<span><small>Man van de wedstrijd</small><b>' + ea(a.mvdw.naam) + '</b>' + ea(a.mvdw.club) + (a.mvdw.g ? ', ' + a.mvdw.g + (a.mvdw.g === 1 ? ' goal' : ' goals') : '') + (a.mvdw.a ? ', ' + a.mvdw.a + (a.mvdw.a === 1 ? ' assist' : ' assists') : '') + '</span><em aria-label="cijfer ' + String(a.mvdw.cijfer).replace('.', ',') + '">' + String(a.mvdw.cijfer).replace('.', ',') + '</em></section>' : '';
    var zijk = a.wed && a.clubs && a.clubs.length > 1 && a.score ? (a.film ? '<section>' + filmpje(a) + '</section>' : '') + '<div class="kk-wedvak">' + (w ? wedLijn(w.g, a.clubs) : '') + '</div><div class="kk-cijvak">' + cijVak(a, w) + '</div>' + mv : mv;
    return '<div class="kk-lbalk' + (S.hulp ? ' kk-open' : '') + '"><button type="button" class="kk-lk" data-kksluit>' + ic('&#8592;', 'links', 16) + ' Terug naar de krant</button><button type="button" class="kk-lk kk-hulpk" data-kkhulp aria-expanded="' + S.hulp + '">Leeshulp</button><div class="kk-hulp" role="group" aria-label="Leeshulp">' + (K.KAN_VOORLEZEN ? '<button type="button" class="kk-lk" data-kkvoor aria-pressed="' + !!stem + '">' + (stem ? 'Stop met voorlezen' : 'Lees voor') + '</button>' : '') + '<button type="button" class="kk-lk" data-kkper aria-pressed="' + S.per + '">Per alinea</button><button type="button" class="kk-lk" data-letters aria-pressed="' + K.lettersGroot() + '">Grotere letters</button></div></div>' +
      '<header class="kk-lkop">' + lb(a) + '<h2 tabindex="-1">' + e(a.kop) + '</h2><p class="kk-meta">' + minuten(a) + ', ' + ea(K.dagKort(a.t)) + (a.clubs && a.score && a.clubs.length > 1 ? '. ' + e(a.clubs[0].naam + ' tegen ' + a.clubs[1].naam + ', ' + a.score.join('-')) + (a.pens ? ', na strafschoppen ' + a.pens.join('-') : '') : '') + '</p></header>' + im +
      '<div class="kk-lblad' + (mets ? ' kk-mets' : '') + (S.per ? ' kk-per' : '') + (zijk ? '' : ' kk-alleen') + '"><article class="kk-lt">' + (a.soort === 'voorbeschouwing' && !a.duels ? ex : '') + body + (voorin || (a.soort === 'voorbeschouwing' && !a.duels) ? '' : ex) + citaten(a) + '</article>' + (zijk ? '<aside class="kk-lz">' + zijk + '</aside>' : '') + '<div class="kk-lna">' + vraag(a) + '<div class="kk-voet kk-lknop">' + knoppen(a) + '</div></div></div>';
  }

  /* ---------- de leestafel en de dichte krant ---------- */
  function tafel(){
    var ar = K.krantArchief[X.div]; if (!ar) return pk('De leestafel', 'De oude kranten worden gepakt') + '<p class="kk-bij" role="status">Een ogenblik.</p>';
    var ed = L.edities(ar).slice(1), hoofdVan = function(o){ var b = o.art.filter(function(a){ return a.soort === 'verslag'; }); return b.filter(function(a){ return a.stunt; })[0] || b[0] || o.art.filter(function(a){ return a.kop && a.soort !== 'cijfers' && a.soort !== 'cartoon'; })[0] || o.art[0]; }, pr = X.l.programma || [];
    return pk('De leestafel', 'Eerdere kranten van de ' + ea(K.C.divNaam(X.div))) + (X.kunst = verdeel(ed.map(hoofdVan).filter(Boolean)), ed.length ? '<div class="kk-tafel">' + ed.map(function(o){
      var h = hoofdVan(o), r = pr.filter(function(q){ return !q.t && q.uitslag && q.ronde === o.ronde; })[0], u = r && r.uitslag, im = h ? plaat(h, '0 12 720 440') : '';
      return '<button type="button" class="kk-oudk" data-kked="' + o.nr + '"><u>De Clubbaas Courant</u><small>' + (o.ronde ? 'Ronde ' + o.ronde : 'Special') + ', ' + ea(K.dagKort(o.t)) + '</small><b>' + e(h ? h.kop : 'De krant') + '</b>' + im + (u && !X.kijk ? '<span class="kk-jij">' + logo(K.club, 24) + '<span>Jouw club: ' + u.voor + '-' + u.tegen + (u.voor > u.tegen ? ' gewonnen' : u.voor === u.tegen ? ' gelijk' : ' verloren') + '</span></span>' : '') + '</button>';
    }).join('') + '</div>' : '<p>Er zijn nog geen oude kranten. Na de volgende ronde komt deze krant hier te liggen.</p>');
  }
  /* je eigen wedstrijd is nog niet bekeken: de krant blijft dicht. Alleen leesstukken waar geen club uit je divisie in staat, zijn open */
  function verzegeld(sp){
    var l = K.liga || {}, namen = (l.clubs || []).map(function(c){ return c.naam; }), k = ea(K.wedSleutel(sp)), vrij = X.alle.filter(function(a){ if (!/^(regel|brieven)$/.test(a.soort)) return false; var t = [a.kop, a.intro].concat(a.tekst || [], a.lv ? [a.lv.v].concat(a.lv.o) : []).join(' '); return !namen.some(function(n){ return n && t.indexOf(n) >= 0; }); });
    X.vrij = vrij;
    return '<header><div class="kk-naamrij kk-los"><h2 class="kk-naam">De Clubbaas Courant</h2></div></header><div class="kk-dicht"><div><p class="kk-hand">deze krant is nog dicht</p><h3 class="kk-dk" tabindex="-1">Jouw wedstrijd staat erin. Eerst kijken?</h3><p class="kk-intro">Je speelde ' + (sp.wat ? 'je ' + sp.wat : (sp.s === 'beker' ? 'een bekerwedstrijd ' : '') + (sp.thuis ? 'thuis tegen ' : 'uit bij ') + ea(sp.tegen)) + '. De krant verklapt hoe het afliep.</p><button type="button" class="kk-kn" data-kijk="' + k + '">Kijk de wedstrijd</button><button type="button" class="kk-kn kk-rand" data-toon="' + k + '">Toch openslaan</button></div>' +
      (vrij.length ? '<div><h3 class="kk-rub">Dit kun je alvast lezen</h3><p class="kk-bij">Hier staan geen uitslagen in.</p>' + vrij.map(function(a){ return stuk(a); }).join('') + '</div>' : '<figure class="kk-foto">' + plaat({ soort: 'column', id: 'dicht', kop: '' }) + '<figcaption>Toon Kraak zegt nog even niets.</figcaption></figure>') + '</div>';
  }

  /* ---------- tekenen ---------- */
  function open(){ return X && X.lijst.filter(function(a){ return K.krantOpen[sl(a)] && leesbaar(a); })[0] || null; }
  function vindFocus(){ var f = document.activeElement, v = K.$('cb-krant'); if (!f || !v || !v.contains(f) || f === v) return ''; for (var i = 0; i < f.attributes.length; i++) if (/^data-kk/.test(f.attributes[i].name)) return '[' + f.attributes[i].name + '="' + CSS.escape(f.attributes[i].value) + '"]'; return ''; }
  /* (2.4) de extra editie over het Elftal van het jaar, tot het eind van het schooljaar. Zonder namen zolang je de onthulling nog niet zag */
  function elfBand(){ var x = K.elfNu && K.elfNu(); if (X.oud || !x || x.fase !== 'uitslag' || K.nu() >= K.C.elfT('tot')) return ''; var d = K.elfDicht(); return '<div class="kk-band kk-elfjaar"><b>Extra editie: het Elftal van het jaar.</b><button type="button" class="kk-lk" data-elfjaar="' + (d ? 'show' : 'krant') + '">' + (d ? 'Bekijk eerst de onthulling' : 'Lees de extra editie') + '</button></div>'; }
  function tekenKrant(anim){
    var el = K.$('cb-krant'), l = K.ligaNu(), sp = K.spoiler('competitie') || K.spoiler('beker'), f = vindFocus(), h, a; if (!el || !l) return; anim = typeof anim === 'string' && /^kk-/.test(anim) ? anim : '';
    if (S.div !== (l.div || 1)){ S.div = l.div || 1; S.pag = 1; S.tafel = false; S.lade = false; }
    uid = 0; X = maakEditie(l); a = open();
    K.krantLijst = X.lijst;
    if (sp){ h = verzegeld(sp); if (a && X.vrij.indexOf(a) >= 0){ X.met = X.met.filter(function(x){ return X.vrij.indexOf(x) >= 0; }); h = leesscherm(a); } else a = null; }
    else if (a){ if (a.hype) K.ls('cb-hype-' + a.hype, '1'); h = leesscherm(a); }
    else {
      X.hoofd = kiesHoofd();
      /* alleen pagina's waar iets op staat */
      X.pags = X.alle.length ? [1].concat([2, 3, 4].filter(function(p){ return X.lijst.some(function(q){ return pagVan(q) === p && q !== X.hoofd; }) || (p === 2 && X.uits.length) || (p === 4 && pret()); })) : [1];
      if (!S.tafel && X.pags.indexOf(S.pag) < 0) S.pag = 1;
      /* elk stuk hoort op een pagina: het hoofdverhaal en wat de voorpagina pakt, slaan de andere pagina's over */
      var p1 = voorpagina(), blad = S.tafel ? tafel() : S.pag === 1 ? p1 : [,, wedstrijden, spelers, achter][S.pag]();
      h = (X.oud && !S.tafel ? '<div class="kk-band"><b>Je leest de krant ' + (X.ronde ? 'van ronde ' + X.ronde : 'van ' + ea(K.dagKort(X.t))) + '.</b><button type="button" class="kk-lk" data-kknieuwste>Naar de nieuwste krant</button></div>' : X.kijk ? '<div class="kk-band"><b>Je leest mee in de ' + ea(K.C.divNaam(X.div)) + '.</b><button type="button" class="kk-lk" data-kkthuis>Terug naar jouw krant</button></div>' : '') + elfBand() + kopstuk() + '<div class="kk-blad ' + anim + '">' + blad + '</div>';
    }
    el.innerHTML = '<div class="kk-krant' + (a ? ' kk-lees' : '') + '">' + h + '</div>';
    if (f){ var n = el.querySelector(f); if (n) n.focus({ preventScroll: true }); }
  }
  function teken0(){ if (K.scherm === 'krant') tekenKrant(); }
  function R(q){ var v = K.$('cb-krant'); return v && v.querySelector(q); }
  function focus(q){ var x = R(q); if (x) x.focus({ preventScroll: true }); return x; }
  function naarBoven(altijd){ var v = R('.kk-krant'); if (!v) return; /* de menubalk (op de telefoon de rij eronder) plakt bovenaan: de knop Terug mag er niet onder verdwijnen */
    var vrij = [document.querySelector('.cb-navbalk'), document.getElementById('cbSub')].reduce(function(m, nav){ var ps = nav && getComputedStyle(nav); return ps && ps.position === 'sticky' && ps.display !== 'contents' ? Math.max(m, nav.offsetHeight + (parseFloat(ps.top) || 0) + 8) : m; }, 8), y = v.getBoundingClientRect().top + window.scrollY - vrij; if (altijd || window.scrollY > y) window.scrollTo(0, y); }
  function pagina(n){ var a = n < S.pag ? 'kk-sla kk-te' : 'kk-sla'; S.pag = n; S.tafel = false; S.lade = false; K.krantOpen = {}; tekenKrant(a); naarBoven(); focus('.kk-p[data-kkp="' + n + '"]'); }

  /* ---------- voorlezen: alinea voor alinea, met de alinea die je hoort in beeld ---------- */
  var stem = 0;
  function stil(){ stem = 0; try { window.speechSynthesis.cancel(); } catch (x){} K.voorleesSleutel = null; var b = R('[data-kkvoor]'); if (b){ b.textContent = 'Lees voor'; b.setAttribute('aria-pressed', 'false'); } document.querySelectorAll('.kk-stemt').forEach(function(x){ x.classList.remove('kk-stemt'); }); }
  function leesVoor(b){
    if (stem) return stil();
    var sy = window.speechSynthesis, v = sy.getVoices().filter(function(x){ return /^nl/i.test(x.lang); }), a = open(); if (!a) return;
    if (!v.length){ K.melding('Op deze computer staat geen Nederlandse voorleesstem. Probeer het in een andere browser, zoals Edge of Chrome.'); return; }
    var P = [a.intro].concat(a.tekst || []).filter(Boolean), i = S.per ? S.nu : 0, een = S.per, nr = stem = Date.now(), st2 = v.filter(function(x){ return /nl-NL/i.test(x.lang); })[0] || v[0];
    K.voorleesSleutel = 'kk:' + sl(a); b.textContent = 'Stop met voorlezen'; b.setAttribute('aria-pressed', 'true');
    (function zeg(){
      if (stem !== nr) return; if (i >= P.length || K.scherm !== 'krant') return stil();
      document.querySelectorAll('.kk-al').forEach(function(x){ x.classList.toggle('kk-stemt', +x.getAttribute('data-kkal') === i); });
      var u = new SpeechSynthesisUtterance((i === 0 ? a.kop + '. ' : '') + P[i]); u.voice = st2; u.lang = 'nl-NL'; u.rate = 0.95;
      u.onend = u.onerror = function(){ i = een ? P.length : i + 1; zeg(); }; sy.speak(u);
    })();
  }
  function speel(f, b){
    var c = f.querySelector('.kk-bal'), p = JSON.parse(f.getAttribute('data-pad')), t0 = 0;
    if (K.rustig()){ b.textContent = 'De stippellijn laat het zien'; return; }
    requestAnimationFrame(function s(t){ t0 = t0 || t; var u = Math.min(1, (t - t0) / 1900), n = p.length - 1, i = Math.min(n - 1, Math.floor(u * n)), q = u * n - i; q = q * (2 - q); c.setAttribute('cx', p[i][0] + (p[i + 1][0] - p[i][0]) * q); c.setAttribute('cy', p[i][1] + (p[i + 1][1] - p[i][1]) * q); if (u < 1 && c.isConnected) requestAnimationFrame(s); });
    b.textContent = 'Speel nog een keer';
  }

  /* ---------- bedienen ---------- */
  var DOE = {
    kkp: function(v){ stil(); pagina(+v); },
    kka: function(v){ var was = open(); if (!was) S.y = window.scrollY; stil(); S.lade = false; S.nu = 0; S.uit = null; var o = {}; o[v] = true; K.krantOpen = o; tekenKrant(); naarBoven(true); focus('.kk-lkop h2'); },
    kksluit: function(){ var a = open(), k = a ? sl(a) : ''; stil(); K.krantOpen = {}; tekenKrant(); window.scrollTo(0, S.y); focus('.kk-kopk[data-kka="' + CSS.escape(k) + '"]') || focus('.kk-p') || focus('.kk-dk'); },
    kklade: function(){ S.lade = !S.lade; tekenKrant(); focus('[data-kklade]'); },
    kkmijn: function(){ var j = R('.kk-jc'); j.scrollIntoView({ behavior: K.rustig() ? 'auto' : 'smooth', block: 'start' }); var k = j.querySelector('.kk-kopk,h3'); if (k) k.focus({ preventScroll: true }); },
    kkhulp: function(){ S.hulp = !S.hulp; tekenKrant(); focus('[data-kkhulp]'); },
    kkper: function(){ stil(); S.per = !S.per; S.nu = 0; tekenKrant(); focus('[data-kkper]'); },
    kkstap: function(v){ stil(); S.nu += +v; tekenKrant(); var x = R('.kk-al.kk-nu'); if (x) x.scrollIntoView({ block: 'center' }); focus('[data-kkstap="' + v + '"]:enabled') || focus('[data-kkstap]:enabled'); },
    kkvoor: function(v, b){ leesVoor(b); },
    kkfilm: function(v, b){ speel(b.closest('.kk-film'), b); },
    kktafel: function(){
      stil(); S.tafel = true; S.lade = false; K.krantOpen = {}; K.krantEditie = null; tekenKrant('kk-sla'); naarBoven(); focus('.kk-oudk') || focus('.kk-pk h3');
      var d = X.div; if (K.krantArchief[d]) return;
      K.api('/krantarchief?div=' + d).then(function(j){ if (!j.krant){ K.melding(j.fout || 'Dat lukte niet.'); S.tafel = false; } else K.krantArchief[d] = j.krant; if (K.scherm === 'krant'){ tekenKrant(); focus('.kk-oudk') || focus('.kk-pk h3'); } });
    },
    kked: function(v){ K.krantEditie = +v; S.tafel = false; S.pag = 1; tekenKrant('kk-sla kk-te'); naarBoven(); focus('[data-kknieuwste]'); },
    kknieuwste: function(){ K.krantEditie = null; pagina(1); },
    kkthuis: function(){ K.kijkNaar((K.liga && K.liga.div) || 1); },
    kkop: function(v, b){
      var vk = b.closest('.kk-vraag'), id = vk.getAttribute('data-kkart'), k = +v; vk.querySelectorAll('[data-kkop]').forEach(function(x){ x.disabled = true; });
      K.api('/leesvraag', { art: id, keuze: k }).then(function(j){
        if (j.fout){ K.melding(j.fout); if (K.scherm === 'krant') tekenKrant(); return; }
        if (j.club){ K.club = j.club; K.tekenBalk(); }
        S.uit = j.opnieuw ? null : { id: id, goed: !!j.goed, juist: j.juist || '', keuze: k, munten: j.munten || 0 };
        if (K.scherm !== 'krant') return; tekenKrant();
        var g = j.opnieuw ? R('.kk-hint') : null, s = R('.kk-uit'); if (s) s.focus({ preventScroll: true }); if (g || s) (g || s).scrollIntoView({ block: 'center', behavior: K.rustig() ? 'auto' : 'smooth' });
      });
    },
    kkquiz: function(v){ var q = v.split('|'), vr = quizVragen()[+q[0]], k = document.getElementById('kkQuiz'); if (!vr || !k) return; quiz[X.div + '|' + X.ronde + '|' + q[0]] = vr.o[+q[1]]; k.outerHTML = quizStuk(); var f = document.querySelectorAll('#kkQuiz fieldset')[+q[0]]; f = f && f.querySelector('.kk-qu'); if (f) f.focus({ preventScroll: true }); },
    kkstem: function(v, b){ b.closest('.kk-poll').querySelectorAll('button').forEach(function(x){ x.disabled = true; }); K.api('/stem', { keuze: +v }).then(function(j){ if (j.fout) K.melding(j.fout); else if (K.liga && j.poll) K.liga.poll = j.poll; if (K.scherm === 'krant'){ tekenKrant(); focus('.kk-slot .kk-poll'); } }); }
  };
  document.addEventListener('click', function(ev){
    var v = K.$('cb-krant'); if (!v || !v.contains(ev.target)) return;
    var b = ev.target.closest('button'), i, m;
    if (!b){ if (S.lade && !ev.target.closest('.kk-lade')){ S.lade = false; tekenKrant(); } return; }
    if (window.CBKRANTPRET && window.CBKRANTPRET.klik(ev)) return;
    if (b.hasAttribute('data-letters') || b.hasAttribute('data-kijk') || b.hasAttribute('data-naar')){ if (stem) stil(); return; }
    for (i = 0; i < b.attributes.length; i++){ m = /^data-(kk\w+)$/.exec(b.attributes[i].name); if (m && DOE[m[1]]){ DOE[m[1]](b.attributes[i].value, b); return; } }
  });
  document.addEventListener('change', function(ev){ if (ev.target.hasAttribute && ev.target.hasAttribute('data-kkdiv')){ stil(); K.krantOpen = {}; K.krantEditie = null; S.tafel = false; S.pag = 1; K.kijkNaar(+ev.target.value); } });
  document.addEventListener('keydown', function(ev){
    if (B){ bordToets(ev); return; }
    var v = K.$('cb-krant'); if (K.scherm !== 'krant' || !v || v.hidden || document.querySelector('dialog[open]') || /^(SELECT|INPUT|TEXTAREA)$/.test(ev.target.tagName)) return;
    if (ev.key === 'Escape'){ if (S.lade){ S.lade = false; tekenKrant(); focus('[data-kklade]'); } else if (open() && !document.getElementById('krWoordUitleg')) DOE.kksluit(); return; }
    if (ev.target.closest && ev.target.closest('.kk-kat') && X.pags){ var j = X.pags.indexOf(S.pag); if (ev.key === 'ArrowRight' && X.pags[j + 1]) pagina(X.pags[j + 1]); if (ev.key === 'ArrowLeft' && X.pags[j - 1]) pagina(X.pags[j - 1]); }
  });

  /* ============================================================================
     SAMEN LEZEN op het digibord: een stuk kiezen, de kop voorspellen, alinea voor alinea lezen, de vraag met handen beantwoorden en
     er samen over praten. Geen munten en geen goed antwoord in beeld: de klas zoekt zelf het bewijs in de tekst.
     ============================================================================ */
  var B = null;
  var PRAAT = { verslag: ['Wat zou jij als clubbaas zeggen in de rust van deze wedstrijd?', 'Wat was volgens jou het belangrijkste moment? Zoek het op in de tekst.'], overzicht: ['Welke uitslag had je niet verwacht, en waarom niet?'], voorbeschouwing: ['Waar let jij op als je een uitslag voorspelt?'], brieven: ['Met wie ben jij het eens? Geef een argument dat nog niet in de brieven staat.'], regel: ['Teken samen een situatie waarin deze regel telt, en een waarin de regel niet telt.', 'Is dit een eerlijke regel? Leg uit waarom.'], gerucht: ['Welke woorden laten zien dat de schrijver het niet zeker weet?'], column: ['Ben je het eens met de schrijver? Waarom wel of niet?'], grafiek: ['Wat zie je in de grafiek dat niet in de tekst staat?'], transfer: ['Zou jij dit voor deze speler betalen? Waarom?'], titel: ['Wie wordt volgens jou kampioen? Gebruik een getal uit de tekst.'], talent: ['Wat is slimmer: een speler kopen of zelf opleiden?'] };
  function praat(a){ var l = PRAAT[a.soort] || ['Wat is het belangrijkste dat je hebt gelezen? Vertel het in één zin.']; return l[K.C.hash(sl(a)) % l.length]; }
  function verklapt(a){ return /^(verslag|overzicht|cijfers|grafiek|titel|vorm|record|voorspel|beker|gala|cartoon|fotoweek|talent|elftal|svw|opvallend|rapport|analyse|clubbeeld)$/.test(a.soort) || (a.soort === 'voorbeschouwing') || a.soort === 'column'; }
  function bord(div){
    if (B) return;
    var w = document.getElementById('kkBord'); if (!w){ w = document.createElement('div'); w.id = 'kkBord'; document.body.appendChild(w); }
    B = { terug: document.activeElement, art: null, s: 0, h: {}, lijst: null }; X = X || { l: {}, lijst: [], namen: [], stand: [], lijn: [], met: [], kijk: true, oud: false, alle: [], over: [] }; document.documentElement.style.overflow = 'hidden'; bordTeken();
    K.api('/krantnu?div=' + (div || 1)).then(function(j){ if (!B) return; B.fout = j.krant ? '' : j.fout || 'De krant is er nu niet.'; B.lijst = (j.krant || []).filter(function(a){ return (a.tekst || []).length && a.soort !== 'cijfers'; }); bordTeken(); bf('.kk-bkeus button'); });
  }
  function bf(q){ var x = document.querySelector('#kkBord ' + q); if (x) x.focus({ preventScroll: true }); return x; }
  function bordDicht(){ var t = B && B.terug, w = document.getElementById('kkBord'); B = null; if (w) w.remove(); document.documentElement.style.overflow = ''; if (t && t.isConnected) t.focus(); }
  function bbeeld(a, s, n){
    if (a.soort === 'brieven'){ var b = briefVan((a.tekst || [])[s - 2]); return b ? gezicht(b.wie, s === 2 ? '#EA9836' : '#83A5F2') : s === 1 ? brievenPlaat(a) : ''; }
    if (vorm(a) === 'tribune' && s > 1){ var wz = /^(Opa|Noor): /.exec((a.tekst || [])[s - 2]); if (wz) return hoofd(wz[1], a.tekst[s - 2]); }
    if (a.soort === 'regel') return s <= 3 ? regelPlaat(a) : '';
    if (a.grafiek) return graf(a);
    if (a.film && a.film.stand && s > 1 && (a.tekst || [])[s - 2].indexOf(a.film.naam) >= 0 && (a.tekst || [])[s - 2].indexOf(a.film.stand.join('-')) >= 0) return filmpje(a).replace(/<figcaption>[\s\S]*<\/figure>/, '</figure>');
    if (/^(gerucht|column|talent|svw|transfer)$/.test(a.soort)) return plaat(a, '130 40 460 420');
    return a.clubs && s < n ? plaat(a, '0 20 720 440', s < n - 1) : '';
  }
  /* wat er op het bord te kiezen is, hoogstens acht stukken. De openingskrant van seizoen 2 staat voorop: het draaiboek van de docent verwijst ernaar */
  function bordKeus(lijst){
    var orde = { opening: -1, brieven: 0, regel: 1, gerucht: 2, column: 3, verslag: 4, voorbeschouwing: 5 }, plek = function(a){ return orde[a.soort] == null ? 9 : orde[a.soort]; };
    return (lijst || []).slice().sort(function(p, q){ return plek(p) - plek(q) || q.t - p.t; }).slice(0, 8);
  }
  function bordTeken(){
    var w = document.getElementById('kkBord'); if (!w || !B) return; var a = B.art, h, ST = ['Voorspellen', 'Lezen', 'Samen antwoorden', 'Praat erover'];
    var kp = function(f){ return '<header><span>Samen lezen</span>' + f + '<button type="button" class="kk-kn kk-rand" data-kbdicht>Sluiten</button></header>'; };
    if (!a){
      var l = bordKeus(B.lijst), alle = l.length > 1 && l.every(verklapt);
      B.toon = l;
      h = kp('<span class="kk-bleeg"></span>') + '<main class="kk-bkeus"><h2>Wat lezen we samen?</h2>' + (alle ? '<p>Let op: elk stuk verklapt een uitslag.</p>' : '') + (B.lijst === null ? '<p role="status">De krant wordt gepakt.</p>' : l.length ? l.map(function(x, i){ return '<button type="button" data-kbkies="' + i + '"><span>' + (x.soort === 'verslag' && x.clubs ? e(x.clubs[0].naam + ' tegen ' + x.clubs[1].naam) : /^(opening|brieven|regel|gerucht)$/.test(x.soort) ? e(x.kop) : ea(lab(x) + (x.soort !== 'beker' || x.komt ? '' : x.winnaar ? ': de winnaar' : /toernooi van /.test(x.kop) ? ': het toernooi van ' + x.kop.split('toernooi van ')[1] : ': alle uitslagen'))) + '</span><small>' + ea([/^(verslag|opening|brieven|regel|gerucht)$/.test(x.soort) ? lab(x) : '', verklapt(x) && !alle ? 'Verklapt een uitslag' : ''].filter(Boolean).join('. ')) + '</small></button>'; }).join('') : '<p>' + ea(B.fout || 'Er is nog geen krant. Die komt na de eerste speelronde.') + '</p>') + '</main><footer><i>Kies een stuk. Zes minuten is genoeg.</i></footer>';
    } else {
      var P = [a.intro].concat(a.tekst || []).filter(Boolean), n = P.length, s = B.s, fase = s === 0 ? 0 : s <= n ? 1 : a.lv && s < n + 3 ? 2 : 3, max = n + (a.lv ? 3 : 1); B.max = max;
      h = kp('<ol class="kk-bst">' + ST.map(function(t, i){ return i === 2 && !a.lv ? '' : '<li' + (i === fase ? ' aria-current="step"' : '') + '>' + t + '</li>'; }).join('') + '</ol>') + '<main>';
      if (fase === 0) h += '<p class="kk-opd">Alleen de kop. Waar gaat dit over, denk je?</p><h2 class="kk-reus">' + e(a.kop) + '</h2>';
      else if (fase === 1){ var im = bbeeld(a, s, n), lang = P[s - 1].length > 330; h += '<div class="kk-blees' + (im ? ' kk-met' : '') + (lang ? ' kk-lang' : '') + '"><div>' + (s > 1 ? '<p class="kk-vorig" aria-hidden="true">' + e(P[s - 2]) + '</p>' : '<p class="kk-opd">Klopte je voorspelling?</p>') + '<p class="kk-al">' + e(P[s - 1]) + '</p></div>' + (im ? '<div class="kk-bim">' + im + '</div>' : '') + '</div>'; }
      else if (fase === 2 && s === n + 1) h += '<h2>' + e(a.lv.v) + '</h2><div class="kk-bo">' + a.lv.o.map(function(o, i){ var c = 'ABCDEF'.charAt(i); return '<div class="kk-stem"><b>' + c + '</b><span>' + e(o) + '</span>' + (B.tel ? '<button type="button" data-kbh="' + i + ',-1" aria-label="Een hand minder bij ' + c + '">&minus;</button><em aria-live="polite">' + (B.h[i] || 0) + '</em><button type="button" data-kbh="' + i + ',1" aria-label="Een hand erbij bij ' + c + '">+</button>' : '') + '</div>'; }).join('') + '</div><p class="kk-opd">Steek je hand op voor ' + (a.lv.o.length > 3 ? 'A, B, C of D' : a.lv.o.length === 2 ? 'A of B' : 'A, B of C') + '.</p>';
      else if (fase === 2){ var q = Math.min(B.q || 0, n - 1); h += '<p class="kk-bvr">' + e(a.lv.v) + '</p>' + (a.grafiek ? '<div class="kk-bgraf">' + graf(a) + '</div>' : '<div class="kk-bbew' + (B.bw === q ? ' kk-geel' : '') + (P[q].length > 330 ? ' kk-lang' : '') + '"><p class="kk-al">' + e(P[q]) + '</p></div><div class="kk-bchips"><span>Alinea</span>' + P.map(function(_, i){ return '<button type="button" data-kbq="' + i + '" aria-pressed="' + (q === i) + '" class="' + (B.bw === i ? 'kk-geel' : '') + '">' + (i + 1) + '</button>'; }).join('') + '<button type="button" class="kk-kn kk-rand" data-kbbw="' + q + '" aria-pressed="' + (B.bw === q) + '">' + (B.bw === q ? 'Markering weg' : 'Hier staat het bewijs') + '</button></div>'); }
      else h += '<p class="kk-opd">Bespreek het samen</p><h2 class="kk-reus">' + ea(praat(a)) + '</h2>';
      h += '</main><footer>' + (s ? '<button type="button" class="kk-kn kk-rand" data-kbs="-1">Vorige</button>' : '<button type="button" class="kk-kn kk-rand" data-kbkies="">Ander stuk</button>') + '<i>' + (fase === 1 ? 'Alinea ' + s + ' van ' + n : fase === 2 ? (s === n + 1 ? '<button type="button" class="kk-lk kk-kaal" data-kbtel aria-pressed="' + !!B.tel + '">' + (B.tel ? 'Tellers weg' : 'Handen tellen') + '</button>' : a.grafiek ? 'Waar zie je het antwoord?' : 'Waar staat het bewijs?') : fase === 3 ? 'Je munten verdien je straks zelf in de krant.' : '') + '</i>' + (s < max ? '<button type="button" class="kk-kn" data-kbs="1">Verder</button>' : '<button type="button" class="kk-kn" data-kbkies="">Ander stuk</button>') + '</footer>';
    }
    w.innerHTML = '<div class="kk-bord" role="dialog" aria-modal="true" aria-label="Samen lezen op het digibord">' + h + '</div>';
  }
  function bstap(n){ if (!B || !B.art) return; B.s = Math.max(0, Math.min(B.max, B.s + n)); bordTeken(); bf('footer .kk-kn:last-child'); }
  function bordToets(ev){
    if (ev.key === 'Escape'){ ev.preventDefault(); bordDicht(); }
    else if (ev.key === 'ArrowRight' || ev.key === 'PageDown'){ ev.preventDefault(); bstap(1); }
    else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp'){ ev.preventDefault(); bstap(-1); }
    else if (ev.key === 'Tab'){ var f = [].slice.call(document.querySelectorAll('#kkBord button:not([disabled])')), i = f.indexOf(document.activeElement); if (f.length && (ev.shiftKey ? i <= 0 : i === f.length - 1 || i < 0)){ ev.preventDefault(); f[ev.shiftKey ? f.length - 1 : 0].focus(); } }
  }
  document.addEventListener('click', function(ev){
    if (!B) return; var b = ev.target.closest && ev.target.closest('#kkBord button'), v; if (!b) return;
    if (b.hasAttribute('data-kbdicht')) return bordDicht();
    if ((v = b.getAttribute('data-kbkies')) !== null){ B.art = v === '' ? null : B.toon[+v]; B.s = 0; B.h = {}; B.q = 0; B.bw = null; bordTeken(); return void bf(v === '' ? '.kk-bkeus button' : 'footer .kk-kn:last-child'); }
    if ((v = b.getAttribute('data-kbs')) !== null) return bstap(+v);
    if ((v = b.getAttribute('data-kbq')) !== null){ B.q = +v; bordTeken(); return void bf('[data-kbq="' + v + '"]'); }
    if ((v = b.getAttribute('data-kbbw')) !== null){ B.bw = B.bw === +v ? null : +v; bordTeken(); return void bf('[data-kbbw]'); }
    if (b.hasAttribute('data-kbtel')){ B.tel = !B.tel; bordTeken(); return void bf('[data-kbtel]'); }
    if ((v = b.getAttribute('data-kbh')) !== null){ var q = v.split(','); B.h[q[0]] = Math.max(0, (B.h[q[0]] || 0) + +q[1]); bordTeken(); bf('[data-kbh="' + v + '"]'); }
  });

  window.CBKRANT = { tekenKrant: function(){ metStijl(teken0); }, bord: function(d){ metStijl(function(){ bord(d); }); }, bordOpen: function(){ return !!B; }, stil: stil };
})();
