/* CBW_ONTWERP: het spandoek en de sjaal ontwerpen (update 2.3, in het Clubatelier). Laadt pas als je het opent.
     CBW_ONTWERP.openen({ club, ontwerp, deel: 'doek' of 'sjaal', opslaan(wat), sluit(), avond })
        ontwerp   wat de server stuurt (club.doek). weg: 1 bij een deel: de docent haalde het weg, en het komt pas terug als je een nieuw ontwerp bewaart
        opslaan   krijgt { doek, sjaal } met alleen wat veranderd is, en belooft { ontwerp } of { fout }. De server keurt altijd zelf
     CBW_ONTWERP.sluiten()     vraagt eerst of je wilt bewaren als dat nodig is; geeft false als hij nog openstaat
     CBW_ONTWERP.opruimen()    meteen alles weg, zonder vraag en zonder sluit()
   Nodig: avatar, clubbaas-data, -tenue, -embleem, naamfilter, clubbaas-toneel, clubbaas-doek (CBW_DOEK), en de css van clubbaas-elftal (.cbo) en -ontwerp */
window.CBW_ONTWERP = (function(){
  'use strict';
  var TN = window.TONEEL, C = window.CLUBBAAS, nu = null, W = window.CBW_DOEK, Q = W.deel, MAX = W.MAX, keur = W.keur, tekstFout = W.tekstFout, schoon = W.schoon, hang = W.hang, metDoek = W.metDoek,
    verfDoek = Q.verfDoek, verfSjaal = Q.verfSjaal, patroonDoek = Q.patroonDoek, sjaalTekst = Q.sjaalTekst, logo = Q.logo, fonts = Q.fonts, beste = Q.beste, lijkt = Q.lijkt, DP = Q.DP, SP = Q.SP, DE = Q.DE, LT = Q.LT, ST = Q.ST, SE = Q.SE;
  function esc(t){ return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function kleur(k){ return /^#[0-9a-f]{6}$/i.test(k || '') ? k.toUpperCase() : ''; }

  /* ==================== het scherm ==================== */
  var TEKENS = 'Letters, cijfers, een spatie, &, een punt en een streepje kunnen erop.';
  /* wat de docent weghaalde: onthouden welk deel, en verder ontwerpen alsof het er hangt */
  function zonderWeg(x){ var w = { doek: !!x.doek.weg, sjaal: !!x.sjaal.weg }; delete x.doek.weg; delete x.sjaal.weg; return w; }
  function openen(o){
    if (nu) opruimen(); o = o || {}; var club = o.club, x = keur(o.ontwerp, club), weg = zonderWeg(x), bewaard = JSON.stringify(x), terug = [], el = document.createElement('div'), T = null, H = null, deel = o.deel === 'sjaal' ? 'sjaal' : 'doek', slot = 'k1', avond = !!o.avond, dwing = false, fout = '', veld = x.doek.tekst, teller = 0, klok = 0, inert = [], focus0 = document.activeElement, bezig = false, dood = false, sprong = null;
    el.className = 'cbo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Spandoek en sjaal');
    el.innerHTML = '<header><button type="button" class="cbo-terug" data-d="sluit"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Terug</span></button><div class="cbo-tabs" role="tablist" aria-label="Wat wil je maken?">' + [['doek', 'Spandoek'], ['sjaal', 'Sjaal']].map(function(t){ return '<button type="button" role="tab" id="cbo-t-' + t[0] + '" aria-controls="cbo-paneel" data-deel="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="cbo-acties"><button type="button" class="cbo-stil" data-d="ongedaan" disabled>Ongedaan</button><button type="button" class="cbo-hoofd" data-d="bewaar">Bewaren</button></div></header>' +
      '<main><section class="cbo-paneel" id="cbo-paneel" role="tabpanel" tabindex="-1"></section><section class="cbo-beeld" aria-label="Zo ziet het eruit"><div class="tn-vak cbo-vak"></div><div class="cbo-kijk" role="group" aria-label="Kijken"></div><p class="cbo-laadt" aria-hidden="true">Even het stadion opbouwen</p></section></main><p class="cbo-meld" role="status" aria-live="polite"></p><div class="cbo-vraag" hidden></div>';
    var S = function(q){ return el.querySelector(q); }, vak = S('.cbo-vak'), paneel = S('.cbo-paneel');
    var bij = o['in'] || document.body; Array.prototype.forEach.call(bij.children, function(e){ if (!e.inert){ e.inert = true; inert.push(e); } }); bij.appendChild(el); var ov = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';

    /* ---------- links: kiezen ---------- */
    function keuzes(naam, pad, lijst, w, kop){ return '<fieldset class="cbo-groep"><legend>' + kop + '</legend><div class="cbo-rij">' + lijst.map(function(q){ return '<button type="button" class="cbo-pil" data-zet="' + pad + '" data-w="' + q[0] + '" aria-pressed="' + (q[0] === String(w)) + '">' + q[1] + '</button>'; }).join('') + '</div></fieldset>'; }
    function tegels(pad, lijst, w){ return '<fieldset class="cbo-groep"><legend>Patroon</legend><div class="cbo-tegels ' + (deel === 'doek' ? 'breed' : '') + '">' + lijst.map(function(q){ return '<button type="button" class="cbo-tegel" data-zet="' + pad + '" data-w="' + q[0] + '" aria-pressed="' + (q[0] === w) + '"><canvas width="' + (deel === 'doek' ? 144 : 220) + '" height="' + (deel === 'doek' ? 44 : 40) + '" data-staal="' + q[0] + '" aria-hidden="true"></canvas><span>' + q[1] + '</span></button>'; }).join('') + '</div></fieldset>'; }
    function palet(){
      var d = x[deel], t = C.tenues(club).thuis, l = [], KN = {}, club3 = [club.k1, club.k2, t.k3].map(function(k){ return kleur(k, ''); }).filter(Boolean); C.KLEUREN.forEach(function(k){ KN[k[0].toUpperCase()] = k[1]; });
      club3.concat(C.KLEUREN.map(function(k){ return k[0].toUpperCase(); })).forEach(function(k){ if (l.indexOf(k) < 0) l.push(k); });
      var sl = [['k1', deel === 'doek' ? 'Doek' : 'Sjaal'], ['k2', 'Patroon'], ['kl', 'Letters']];
      return '<fieldset class="cbo-groep"><legend>Kleuren</legend><div class="cbo-slots">' + sl.map(function(s){ return '<button type="button" data-slot="' + s[0] + '" aria-pressed="' + (s[0] === slot) + '"><i style="background:' + d[s[0]] + '"></i>' + s[1] + '</button>'; }).join('') + '</div><div class="cbo-stalen" role="group" aria-label="Kies een kleur">' + l.map(function(k){ return '<button type="button" data-zet="' + deel + '.' + slot + '" data-w="' + k + '" style="--k:' + k + ';--vk:' + beste(k) + '" aria-pressed="' + (d[slot] === k) + '" aria-label="' + (KN[k] || 'clubkleur') + '" title="' + (KN[k] || 'clubkleur') + '"></button>'; }).join('') + '<label class="cbo-eigen" title="Eigen kleur"><span class="cbo-sr">Eigen kleur kiezen</span><input type="color" data-kleur value="' + d[slot].toLowerCase() + '"></label></div></fieldset>';
    }
    function paneelHtml(){
      var d = x.doek, s = x.sjaal;
      if (deel === 'doek') return '<h2>Een doek voor je tribune</h2>' + wegTekst('doek') + '<div class="cbo-groep"><label class="cbo-lab" for="cbo-tekst">Tekst op je doek</label><div class="cbo-invoer"><input id="cbo-tekst" type="text" maxlength="' + MAX + '" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" value="' + esc(veld) + '" aria-describedby="cbo-uitleg"><span id="cbo-tel" aria-hidden="true"></span></div><p id="cbo-uitleg" class="cbo-uitleg"></p></div>' + keuzes('letter', 'doek.letter', LT, d.letter, 'Letters') + palet() + tegels('doek.patroon', DP, d.patroon) + keuzes('emb', 'doek.emb', DE, d.emb, 'Embleem');
      return '<h2>Een sjaal voor je supporters</h2>' + wegTekst('sjaal') + keuzes('tekst', 'sjaal.tekst', ST, s.tekst, 'Tekst') + palet() + tegels('sjaal.patroon', SP, s.patroon) + keuzes('emb', 'sjaal.emb', SE, s.emb, 'Embleem');
    }
    function wegTekst(d){ return weg[d] ? '<p class="cbo-weg">Je docent heeft je ' + (d === 'doek' ? 'spandoek' : 'sjaal') + ' weggehaald. Maak een ' + (d === 'doek' ? 'nieuw doek' : 'nieuwe sjaal') + ' en bewaar ' + (d === 'doek' ? 'het' : 'hem') + ' om weer iets op je tribune te hebben.</p>' : ''; }
    function stalen(){ Array.prototype.forEach.call(paneel.querySelectorAll('[data-staal]'), function(c){ var p = c.getAttribute('data-staal'), g = c.getContext('2d'); if (deel === 'doek') patroonDoek(g, c.width, c.height, p, x.doek.k1, x.doek.k2); else verfSjaal(c, Object.assign({}, x.sjaal, { patroon: p, emb: 'nee' }), '', null, 'staal'); }); }
    function teken(){ var sc = paneel.scrollTop, a = document.activeElement, sl = a && paneel.contains(a) && (a.id ? '#' + a.id : a.getAttribute('data-slot') ? '[data-slot="' + a.getAttribute('data-slot') + '"]' : a.getAttribute('data-zet') ? '[data-zet="' + a.getAttribute('data-zet') + '"][data-w="' + a.getAttribute('data-w') + '"]' : a.getAttribute('data-d') ? '[data-d="' + a.getAttribute('data-d') + '"]' : ''); paneel.innerHTML = paneelHtml(); stalen(); uitleg(); paneel.scrollTop = sc; if (sl){ a = paneel.querySelector(sl); if (a) a.focus({ preventScroll: true }); } kop(); }
    function kop(){ Array.prototype.forEach.call(el.querySelectorAll('[role=tab]'), function(b){ var aan = b.getAttribute('data-deel') === deel; b.setAttribute('aria-selected', aan); b.tabIndex = aan ? 0 : -1; }); paneel.setAttribute('aria-labelledby', 'cbo-t-' + deel); S('[data-d=ongedaan]').disabled = !terug.length; el.setAttribute('data-deel', deel); }
    function uitleg(){ var p = S('#cbo-uitleg'), i = S('#cbo-tekst'); if (!p) return; p.className = 'cbo-uitleg' + (fout ? ' fout' : ''); p.textContent = fout || (veld && lijkt(x.doek.kl, x.doek.patroon === 'effen' ? [x.doek.k1] : [x.doek.k1, x.doek.k2]) ? 'Je letters lijken op een kleur van je doek. Daarom komt er een dikke rand omheen.' : veld ? TEKENS : 'Laat je het leeg, dan komt je embleem groot in het midden.'); i.setAttribute('aria-invalid', !!fout); S('#cbo-tel').textContent = veld.length + ' van ' + MAX; }
    function zeg(t, lang){ var m = S('.cbo-meld'); m.textContent = t; m.classList.toggle('aan', !!t); clearTimeout(zeg.k); if (t) zeg.k = setTimeout(function(){ m.classList.remove('aan'); }, lang || 3200); }

    /* ---------- rechts: het stadion ---------- */
    var KIJK = {
      doek: { ver: function(p){ return p.ob ? { a: 0, h: 0.09, z: 1, af: p.B * 1.62, doel: [0, p.m[1] - 4.2, p.m[2]] } : { a: 0, h: 0.13, z: 1, af: p.B * 1.42, doel: p.m }; }, dicht: function(p){ return { a: 0.5, h: p.ob ? 0.1 : 0.2, z: 1, af: p.B * 0.72, doel: [p.B * 0.12, p.m[1], p.m[2]] }; } },
      sjaal: { ver: function(p, s){ return { a: 0, h: 0.1, z: 1, af: vak.clientHeight < 360 ? 15 : 19, doel: s }; }, dicht: function(p, s){ return { a: 0.12, h: 0.06, z: 1, af: 9.5, doel: [s[0], s[1] + 0.35, s[2]] }; } }
    }, staat = 'ver';
    function toneelO(){
      var M = null; return { label: deel === 'doek' ? 'Je spandoek over de tribune van je stadion.' : 'Supporters met je sjaal op de tribune.', stadion: club, klein: true, schaduw: 80, avond: avond, zonderBomen: true, dwing: dwing, wapper: 9,
        cam: { a: 0, h: 0.13, af: 40, doel: [0, 6, -40], fov: 0.58, breed: 1.42, hMin: 0.02, hMax: 0.5, zMin: 0.5, zMax: 1.25, aMin: -1, aMax: 1 },
        modellen: function(t){ H = hang(t, club, x); },
        tik: function(dt, tijd, t){ if (sprong == null) return false; sprong += dt; if (sprong > 3.2 || t.stil){ sprong = null; H.spring(null); t.juich(0); return true; } H.spring(sprong); return true; },
        prentKlaar: function(t){ zetCam(t); }, plat: function(v, reden){ plat(v); if (reden === 'fout') setTimeout(function(){ if (!dood){ el.classList.remove('laadt'); kijkKnoppen(); } }, 0); } };
    }
    function camVoor(){ var q = KIJK[deel === 'sjaal' ? 'sjaal' : 'doek'][staat](H.plek, H.sjaalPlek); return q; }
    function zetCam(t, traag){ var q = camVoor(); Object.assign(t.grenzen, { hMax: H.plek.ob ? 0.2 : 0.5, aMin: deel === 'sjaal' ? -0.6 : -1, aMax: deel === 'sjaal' ? 0.6 : 1, a: q.a, h: q.h, af: q.af, doel: q.doel.slice(), breed: deel === 'sjaal' ? 1.15 : 1.42 }); if (t.stil || !traag){ t.naar(q, 400); if (!t.plat && t.leeft()) for (var i = 0; i < 3; i++) t.stap(0.05); } else t.naar(q, traag); }
    function plat(v){ v.innerHTML = '<div class="cbo-plat"><p>Zo ziet je ontwerp eruit.</p><canvas width="1024" height="256" role="img" aria-label="Je spandoek"></canvas><canvas width="1024" height="186" role="img" aria-label="Je sjaal"></canvas></div>'; verfPlat(); }
    function verfPlat(){ var c = vak.querySelectorAll('.cbo-plat canvas'); if (c.length) Promise.all([logo(club), fonts()]).then(function(r){ verfDoek(c[0], x.doek, r[0]); verfSjaal(c[1], x.sjaal, sjaalTekst(club, x), r[0]); }); }
    function stadion(){
      stop(); el.classList.add('laadt'); var nr = ++teller; if (TN.kan() && TN.rustig() && !dwing) return prent(nr);
      T = metDoek(club, function(){ return TN.maak(vak, toneelO()); }, x); var t = T; T.klaar.then(function(goed){ if (dood || nr !== teller) return; if (!t.plat && goed && H) H.klaar.then(function(){ if (nr !== teller) return; zetCam(t); el.classList.remove('laadt'); }); else el.classList.remove('laadt'); kijkKnoppen(); });
    }
    /* minder beweging: geen levend toneel, maar een stilstaand beeld dat meegaat met je keuzes */
    function prent(nr){ var b = Math.max(320, Math.min(1280, vak.clientWidth)), h = Math.round(b * vak.clientHeight / Math.max(1, vak.clientWidth)) || 400, q = toneelO(), m = q.modellen, hk; q.modellen = function(t){ m(t); hk = H; }; var pk = q.prentKlaar; q.prentKlaar = function(t){ H = hk; pk(t); }; kijkKnoppen();
      Promise.all([logo(club), fonts()]).then(function(){ return metDoek(club, function(){ return TN.prent(q, b, h); }, x); }).then(function(c){ if (dood || nr !== teller) return; vak.textContent = ''; if (c){ c.className = 'cbo-prent'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', q.label); vak.appendChild(c); } else plat(vak); el.classList.remove('laadt'); }); }
    function stop(){ clearTimeout(klok); if (T) T.weg(); T = H = null; sprong = null; vak.textContent = ''; }
    function verver(){ stalen(); if (T && T.plat) return verfPlat(); if (T && H) H.zet(x); else if (TN.kan() && TN.rustig()){ clearTimeout(klok); klok = setTimeout(function(){ prent(++teller); }, 220); } }
    function kijkKnoppen(){ var k = S('.cbo-kijk'), p = T && T.plat; k.hidden = !!p; if (k.hidden) return; k.innerHTML = '<button type="button" data-kijk="ver" aria-pressed="' + (staat === 'ver') + '">' + (deel === 'sjaal' ? 'Rij supporters' : 'Hele tribune') + '</button><button type="button" data-kijk="dicht" aria-pressed="' + (staat === 'dicht') + '">Van dichtbij</button><button type="button" data-kijk="avond" aria-pressed="' + avond + '">Avond</button>' + (TN.rustig() && !dwing ? '<button type="button" data-kijk="draai">Draaien</button>' : ''); }

    function licht(a){ avond = a; if (T && !T.plat) T.avond(a); else verver(); kijkKnoppen(); }

    /* ---------- wat er gebeurt ---------- */
    var typt = false;
    function onthoud(){ terug.push(JSON.stringify(x)); if (terug.length > 40) terug.shift(); }
    function zetW(p, w){ p = p.split('.'); if (x[p[0]][p[1]] === w) return; typt = false; onthoud(); x[p[0]][p[1]] = w; teken(); verver(); }
    function vuil(){ return JSON.stringify(x) !== bewaard || !!fout; }
    /* alleen wat anders is gaat mee, en een weggehaald deel als je het nu voor je hebt: zo komt een weggehaalde sjaal niet terug omdat je je doek bewaart */
    function anders(){ var b = JSON.parse(bewaard), u = {}; ['doek', 'sjaal'].forEach(function(d){ if (JSON.stringify(x[d]) !== JSON.stringify(b[d]) || weg[d] && d === deel) u[d] = x[d]; }); return JSON.parse(JSON.stringify(u)); }
    function tekst(i){ var ruw = i.value, w = schoon(ruw), gek = i.value.normalize('NFC').replace(/\s/g, '') !== w.replace(/ /g, ''); veld = w; if (i.value !== w){ var p = i.selectionStart; i.value = w; try { i.setSelectionRange(p - 1, p - 1); } catch (e){} } fout = tekstFout(w, club.naam) || (i.value !== w || gek ? tekstFout(ruw, club.naam) : '');
      /* mag de tekst niet, dan hangt meteen weer de laatst bewaarde tekst er, en niet het stuk ervoor. Een keer typen is een stap om ongedaan te maken */
      var nw = fout ? JSON.parse(bewaard).doek.tekst : w.trim(); if (!typt){ typt = true; onthoud(); } if (nw !== x.doek.tekst){ x.doek.tekst = nw; clearTimeout(tekst.k); tekst.k = setTimeout(verver, fout ? 0 : 160); } uitleg(); if (gek && !fout){ S('#cbo-uitleg').textContent = 'Dat teken kan niet op het doek. ' + TEKENS; } S('[data-d=ongedaan]').disabled = !terug.length; }
    function bewaar(){
      if (bezig) return Promise.resolve(false); if (fout){ wissel('doek'); S('#cbo-tekst').focus(); zeg('Kies eerst een andere tekst voor je doek.'); return Promise.resolve(false); }
      var wat = anders(); if (!Object.keys(wat).length){ zeg('Dit is al bewaard.'); return Promise.resolve(true); }
      bezig = true; var b = S('.cbo-acties .cbo-hoofd'); b.disabled = true; return Promise.resolve().then(function(){ return o.opslaan ? o.opslaan(wat) : {}; }).catch(function(){ return { fout: 'Geen verbinding. Probeer het nog eens.' }; }).then(function(r){ bezig = false; if (dood) return true; b.disabled = false; if (r && r.fout){ zeg(r.fout, 6000); return false; } if (r && r.ontwerp){ var n = keur(r.ontwerp, club), w = zonderWeg(n); if (JSON.stringify(weg) !== JSON.stringify(w)){ weg = w; } x = n; veld = x.doek.tekst; } bewaard = JSON.stringify(x); teken(); zeg('Bewaard. Iedereen ziet het in je volgende thuiswedstrijd.'); if (T && !T.plat && !T.stil && H){ sprong = 0; T.juich(1); T.vraag(); } return true; });
    }
    function wissel(d){ if (d === deel) return; deel = d; staat = 'ver'; paneel.scrollTop = 0; teken(); paneel.scrollTop = 0; if (!T) return stadion(); if (!T.plat && H) zetCam(T, 3.2); kijkKnoppen(); }
    function vraagDicht(){ var v = S('.cbo-vraag'); v.hidden = false; v.innerHTML = '<div role="alertdialog" aria-label="Bewaren?"><p>Je ontwerp is nog niet bewaard.</p><div><button type="button" class="cbo-hoofd" data-d="bewaarweg">Bewaren</button><button type="button" class="cbo-stil" data-d="gooiweg">Niet bewaren</button><button type="button" class="cbo-stil" data-d="blijf">Verder ontwerpen</button></div></div>'; v.querySelector('button').focus(); }
    function doe(d){
      if (d === 'sluit') return vuil() ? vraagDicht() : klaar(); if (d === 'bewaar') return bewaar(); if (d === 'gooiweg') return klaar(); if (d === 'blijf'){ S('.cbo-vraag').hidden = true; return S('[data-d=sluit]').focus(); } if (d === 'bewaarweg'){ S('.cbo-vraag').hidden = true; return bewaar().then(function(g){ if (g) klaar(); }); }
      if (d === 'ongedaan' && terug.length){ x = JSON.parse(terug.pop()); veld = x.doek.tekst; fout = ''; typt = false; teken(); return verver(); }
    }
    function klaar(){ var f = o.sluit; opruimen(); if (f) f(); }
    el.addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b || !el.contains(b)) return; var g = function(k){ return b.getAttribute(k); }; if (g('data-d')) doe(g('data-d')); else if (g('data-deel')) wissel(g('data-deel')); else if (g('data-slot')){ slot = g('data-slot'); teken(); } else if (g('data-zet')) zetW(g('data-zet'), g('data-w')); else if (g('data-kijk')){ var k = g('data-kijk'); if (k === 'avond'){ licht(!avond); if (o.licht) o.licht(avond); } else if (k === 'draai'){ dwing = true; stadion(); } else { staat = k; if (T && !T.plat && H) zetCam(T, 3.2); else verver(); } kijkKnoppen(); k = S('[data-kijk="' + k + '"]'); if (k) k.focus(); } });
    el.addEventListener('input', function(e){ if (e.target.id === 'cbo-tekst' && !e.isComposing) tekst(e.target); if (e.target.hasAttribute('data-kleur')){ var i = e.target; clearTimeout(klok); klok = setTimeout(function(){ if (!dood) zetW(deel + '.' + slot, i.value.toUpperCase()); }, 90); } });
    el.addEventListener('focusout', function(e){ if (e.target.id === 'cbo-tekst') typt = false; });
    el.addEventListener('compositionend', function(e){ if (e.target.id === 'cbo-tekst') tekst(e.target); });
    el.addEventListener('keydown', function(e){
      if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); return doe(S('.cbo-vraag').hidden ? 'sluit' : 'blijf'); } if (e.key === 'Enter' && e.target.id === 'cbo-tekst') return e.target.blur();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target.id !== 'cbo-tekst'){ e.preventDefault(); return doe('ongedaan'); }
      if (e.target.getAttribute('role') === 'tab' && /^Arrow(Left|Right)$/.test(e.key)){ e.preventDefault(); wissel(deel === 'doek' ? 'sjaal' : 'doek'); S('#cbo-t-' + deel).focus(); }
      if (e.key === 'Tab' && !S('.cbo-vraag').hidden){ var b = S('.cbo-vraag').querySelectorAll('button'), i = Array.prototype.indexOf.call(b, document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
    });
    nu = { el: el, avond: licht, toneel: function(){ return T; }, ontwerp: function(){ return x; }, haak: function(){ return H; }, vuil: vuil, doe: doe, weg: function(){ if (dood) return; dood = true; clearTimeout(tekst.k); clearTimeout(zeg.k); stop(); el.remove(); inert.forEach(function(e){ e.inert = false; }); document.documentElement.style.overflow = ov; if (focus0 && focus0.focus) focus0.focus(); } };
    teken(); stadion(); S('#cbo-t-' + deel).focus({ preventScroll: true }); return nu;
  }
  function sluiten(){ if (!nu) return true; nu.doe('sluit'); return !nu; }
  function opruimen(){ if (nu){ var n = nu; nu = null; n.weg(); } }

  return { openen: openen, sluiten: sluiten, opruimen: opruimen, kijk: function(){ return nu; } };
})();
