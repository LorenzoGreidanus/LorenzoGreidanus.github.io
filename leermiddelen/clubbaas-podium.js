/* CBW_PODIUM: een venster over het hele scherm voor een moment van je club. Nu de presentatie van een nieuwe speler (update 2.2).
     CBW_PODIUM.aankoop({ club, speler: { id, naam, pos, nr, kw, s, van, prijs }, nog, klaar(alles) })
        s: koop, terug, veiling, pupil, topper, legende of klas. nog: zoveel spelers komen hierna nog. klaar(true): de rest overslaan
     CBW_PODIUM.sluiten()      sluit wat er open is; geeft ook de videokaart weer vrij
     CBW_PODIUM.opruimen()     sluiten zonder klaar() te roepen
     CBW_PODIUM.plaat(soort, o, breed, hoog)   een stilstaand beeld als canvas (Promise)
     CBW_PODIUM.deel           venster, begin, versier en de scenes: de prijzenkast en de huldiging (update 2.3) komen in een eigen bestand en gebruiken dit
   Geef je { ontwerp } mee (en is CBW_DOEK geladen), dan hangen je spandoek en sjaals op de tribune. avond: false speelt overdag. in: het element waar het venster in komt.
   Nodig: avatar, clubbaas-data, -tenue, -embleem en clubbaas-toneel (js en css); clubbaas-3d.js voor het beeld in 3D. Gaat Escape, Overslaan of een tik op
   Verder, dan is het klaar: er loopt nooit iets door. */
window.CBW_PODIUM = (function(){
  'use strict';
  var TN = window.TONEEL, C = window.CLUBBAAS, K = TN.K, PI = Math.PI, lerp = TN.lerp, klem = TN.klem, zacht = TN.zacht, v3 = TN.v3, doek = TN.doek, nu = null, SCENE = {};
  function esc(t){ return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function stuk(t, a, b){ return zacht((t - a) / (b - a)); }
  function getal(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'); }
  function donker(k, f){ return TN.hex(k).map(function(x){ return x * f; }); }
  function opKleur(k){ return C.helderheid(k) > 0.55 ? K.inkt : K.room; }
  /* wie op het podium staat, kijkt blij */
  function gezicht(naam, kit, maat){ return TN.gezicht(naam, kit, true, maat); }

  /* ---------- het venster ---------- */
  function venster(o, naam, klas, html){
    if (nu) nu.sluit(); var el = document.createElement('div'), oud = document.activeElement, stop = false, klok = [], V, rem = document.documentElement.style.overflow;
    el.className = 'pd ' + klas; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', naam);
    el.innerHTML = '<div class="pd-beeld tn-vak"></div><p class="pd-laad" role="status">Even klaarzetten</p>' + html; (o['in'] || document.body).appendChild(el); document.documentElement.style.overflow = 'hidden';
    function $(s){ return el.querySelector(s); }
    function toets(e){
      if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); if (!V.terug || !V.terug()) V.sluit(); return; }
      if (V.toets && V.toets(e)){ e.preventDefault(); e.stopPropagation(); return; }
      if (e.key === 'Tab'){ var f = [].filter.call(el.querySelectorAll('button,canvas[tabindex]'), function(x){ return x.offsetParent !== null && !x.disabled; }), i = f.indexOf(document.activeElement); if (!f.length) return; if (e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1){ e.preventDefault(); f[0].focus(); } }
    }
    el.addEventListener('keydown', toets, true);
    el.addEventListener('click', function(e){ var b = e.target.closest('[data-d]'); if (b && V.doe[b.dataset.d]) { if (b.dataset.d === 'sluit' && Date.now() - V.over < 600) return; V.doe[b.dataset.d](b); } });
    var smal, kt = 0, maat = function(){ clearTimeout(kt); kt = setTimeout(function(){ if (stop || !V.wissel) return; var s = staand(V); if (smal !== s){ smal = s; V.wissel(s); } }, 200); }; window.addEventListener('resize', maat);
    V = nu = { el: el, $: $, T: null, over: 0, doe: { sluit: function(){ V.sluit(); } }, vak: $('.pd-beeld'), open: function(){ return !stop; },
      straks: function(f, ms){ klok.push(setTimeout(function(){ if (!stop) f(); }, ms)); }, klokUit: function(){ klok.forEach(clearTimeout); klok = []; },
      sluit: function(zonder){ if (stop) return; stop = true; nu = null; clearTimeout(kt); window.removeEventListener('resize', maat); V.klokUit(); if (V.T) V.T.weg(); V.T = null; el.remove(); document.documentElement.style.overflow = rem; if (oud && oud.focus && document.contains(oud)) try { oud.focus({ preventScroll: true }); } catch (e){} if (zonder !== true && o.klaar) o.klaar(!!V.alles); } };
    smal = staand(V); var eerste = $('[data-d=over]') || $('[data-d=sluit]'); if (eerste) eerste.focus({ preventScroll: true });
    return V;
  }
  /* het eigen spandoek en de sjaals op de tribune; bij het juichen springen de supporters */
  function om(opt, f){ return opt.ontwerp && window.CBW_DOEK ? window.CBW_DOEK.metDoek(opt.stadion, f, opt.ontwerp) : f(); }
  function versier(o, S){
    var W = window.CBW_DOEK, m = S.opt.modellen, H = null, op = 0; if (!W || !o.ontwerp) return S; S.opt.ontwerp = o.ontwerp;
    S.opt.modellen = function(T){ m(T); H = W.hang(T, o.club, o.ontwerp, { dim: 0.36 }); }; S.opt.tik = function(dt, tijd, T){ if (!H || T.stil) return false; if (T.staat.juich){ op = 1; H.spring(tijd); } else if (op){ op = 0; H.spring(null); } return false; }; return S;
  }
  /* het toneel openen; zonder WebGL of bij minder beweging komt het platte of het stilstaande beeld. f(T) loopt alleen in 3D.
     vanzelf (niemand vroeg erom) op een computer zonder videokaart: eerst het platte beeld, want klaarzetten kost daar seconden. De knop Bekijk de film
     speelt hem dan alsnog. V.gereed: alles is gebouwd, de film kan lopen */
  function begin(V, opt, f, platF, vanzelf){
    V.gereed = false;
    if (vanzelf && TN.kan() && !TN.rustig() && TN.software()){
      var pv = document.createElement('div'), kn = V.$('[data-d=weer]'), was = kn.textContent; pv.className = 'tn-plat'; V.vak.appendChild(pv); V.el.classList.add('is-plat', 'is-eerst'); platF(pv, 'traag'); $laad(V); kn.textContent = 'Bekijk de film'; if (V.platKlaar) V.platKlaar('traag');
      V.film = function(){ V.film = null; pv.remove(); kn.textContent = was; V.el.classList.remove('is-plat', 'is-eerst', 'is-klaar', 'is-naam', 'is-eind'); V.$('.pd-laad').hidden = false; var b = V.$('[data-d=over]'); if (b) b.focus({ preventScroll: true }); begin(V, opt, f, platF); }; return null;
    }
    opt.plat = function(vak, reden){
      V.el.classList.add('is-plat'); if (reden !== 'rustig'){ if (reden === 'fout') setTimeout(function(){ if (!V.open()) return; V.klokUit(); $laad(V); if (V.platKlaar) V.platKlaar(reden); }, 0); return platF(vak, reden); }
      var pr = Object.assign({}, opt), r = V.vak.getBoundingClientRect(), s = Math.min(1.5, window.devicePixelRatio || 1), b = Math.max(320, r.width), h = Math.max(240, r.height); delete pr.plat;
      om(opt, function(){ return TN.prent(pr, Math.round(b * s), Math.round(h * s)); }).then(function(c){ if (!V.open()) return; if (!c){ $laad(V); return platF(vak, 'geen3d'); } c.setAttribute('role', 'img'); c.setAttribute('aria-label', opt.label); vak.appendChild(c); V.el.classList.add('is-prent'); $laad(V); });
    };
    var T = V.T = om(opt, function(){ return TN.maak(V.vak, opt); });
    T.klaar.then(function(goed){ if (!V.open()) return; if (!T.plat || T.reden !== 'rustig') $laad(V); if (T.plat){ if (V.platKlaar) V.platKlaar(T.reden); return; } if (goed){ if (T.software) T.kwaliteit(4); /* zonder videokaart: tijdens het bewegen meteen grof; staat het stil, dan tekent het toneel een scherp beeld */ V.gereed = true; f(T); } else { V.el.classList.add('is-plat'); if (V.platKlaar) V.platKlaar('fout'); } });
    return T;
  }
  /* de knop Overslaan verdwijnt aan het eind: zet de focus dan op Verder, anders hoort het venster geen toetsen meer */
  function naarVerder(V){ var a = document.activeElement; if (V.el.contains(a) || !a || a === document.body) V.$('.pd-hoofd').focus({ preventScroll: true }); }
  function $laad(V){ var l = V.$('.pd-laad'); if (l) l.hidden = true; V.el.classList.add('is-klaar'); }
  function staand(V){ var r = V ? V.vak.getBoundingClientRect() : { width: innerWidth, height: innerHeight }; return r.width / Math.max(1, r.height) < 0.95; }

  /* ---------- een aankoop: door de tunnel het stadion in ---------- */
  var DUUR = 7.6, POD = [0, -14], ROLNAAM = { KEE: 'keeper', VER: 'verdediger', MID: 'middenvelder', AAN: 'aanvaller' };
  SCENE.aankoop = function(o, smal){
    var club = o.club, s = Object.assign({}, o.speler, { nr: nrVan(o) }), kit = C.tenues(club)[s.pos === 'KEE' ? 'keeper' : 'thuis'], k1 = club.k1, S = {}, px = POD[0], pz = POD[1];
    var eind, fov, breed; function maat(x){ smal = x; eind = smal ? { a: 0.1, h: 0.1, af: 18.2, doel: [px - 0.1, 2, pz] } : club.stadion > 4 ? { a: 0.2, h: 0.015, af: 14, doel: [px + 0.1, 2.95, pz] } : { a: 0.16, h: 0.09, af: 12.6, doel: [px + 0.1, 2.35, pz] }; fov = smal ? 0.8 : 0.54; breed = smal ? 0.46 : 1.5; } maat(smal); var SX = 1.45, DX = -2.05;
    function oog(q){ return [q.doel[0] + Math.sin(q.a) * Math.cos(q.h) * q.af, q.doel[1] + Math.sin(q.h) * q.af, q.doel[2] + Math.cos(q.a) * Math.cos(q.h) * q.af]; }
    function decor(h){
      h.blok(0, 0, (-34.2 + pz) / 2, 1.75, 0.06, (34.2 + pz) / 2, K.room); h.blok(0, 0.0, (-34.2 + pz) / 2, 1.55, 0.12, (34.2 + pz) / 2 - 0.1, k1);
      h.draai(px, 0, pz, [[4.6, 0], [4.6, 0.32], [4.5, 0.4], [0, 0.4]], K.room, 0, 72); h.draai(px, 0.4, pz, [[4.2, 0], [4.2, 0.12], [0, 0.12]], k1, 0, 72);
      /* het rek waar het shirt aan hangt */
      [-1, 1].forEach(function(e){ var x = px + SX + e * 2.05; h.draai(x, 0.52, pz - 0.5, [[0.34, 0], [0.34, 0.06], [0.1, 0.1], [0.075, 0.14]], K.inkt, 0, 24); h.buis([x, 0.6, pz - 0.5], [x, 5.3, pz - 0.5], 0.075, K.inkt, 0, 0.075, 14); h.bol(x, 5.3, pz - 0.5, 0.15, 0.15, 0.15, K.goud, 0, 0.2, 16); }); h.buis([px + SX - 2.05, 5.1, pz - 0.5], [px + SX + 2.05, 5.1, pz - 0.5], 0.06, K.inkt, 0, 0.06, 12);
      h.draai(px + DX, 0.52, pz + 0.5, [[1.25, 0], [1.25, 0.26], [1.18, 0.32], [0, 0.32]], K.room, 0, 48);
    }
    function modellen(T){
      S.T = T; var q = S.q = T.schijf({ svg: gezicht(s.naam, kit, 128), x: 0, y: 0.12, z: -40, maat: 1.15, ring: kit.k1 });
      var B = 3.35, H = B * 130 / 120, ph = { nx: 24, ny: 2, /* de romp staat bol, de mouwen zijn bijna plat: zo sluiten voor- en achterkant langs de randen */ vorm: function(u, v){ var e = Math.abs(u - 0.5) / 0.25; return [(u - 0.5) * B, (0.5 - v) * H, e < 1 ? 0.02 + 0.2 * Math.sqrt(1 - e * e) : 0.02 + 0.05 * Math.sin(Math.min(1, e - 1) * PI)]; } }, sv = T.beeld(Object.assign({}, ph)), sa = T.beeld(Object.assign({}, ph)), ho = T.model(function(h){ h.slang([[-0.72, -0.2, 0], [-0.3, -0.02, 0], [0, 0.07, 0], [0.3, -0.02, 0], [0.72, -0.2, 0]], 0.045, K.goud, 0, 8); h.slang([[0, 0.06, 0], [0, 0.2, 0], [0.09, 0.27, 0], [0.1, 0.37, 0], [0, 0.43, 0], [-0.09, 0.37, 0]], 0.028, K.goud, 0, 8); });
      T.svgDoek(C.tenueSvg(kit, 512, { logo: club, nr: s.nr || null, sponsor: club.sponsor }), 1024, 1024).then(function(c){ if (T.leeft()) sv.verf(vul(c)); });
      var rs = rugSvg(kit, s.nr, 512); T.svgDoek(rs, 1024, 1024).then(function(c){ if (!T.leeft()) return; c = vul(c); rugNaam(c, s.naam, kit); sa.verf(c); });
      function vul(c){ return doek(1024, 1024, function(g){ g.drawImage(c, 1024 * (1 - 120 / 130) / 2, 0, 1024 * 120 / 130, 1024, 0, 0, 1024, 1024); }); }
      S.shirt = function(a, y){ var p = [px + SX, 2.85 + (y || 0), pz - 0.5]; sv.pos = sa.pos = p; sv.hoek = a; sa.hoek = a + PI; ho.pos = [p[0], 4.62 + (y || 0), p[2]]; ho.hoek = a; };
      T.schaduw({ x: px + SX, y: 0.52, z: pz - 0.5, rx: 1.7, rz: 0.55, k: 0.8 });
      /* de tunnel is een los decorstuk midden op het veld; de camera zit er eerst in en daarna gaat hij weg */
      S.tun = [T.model(function(h){ var z0 = 0, z1 = 15, w = 2.3, hg = 3.1, i, n = 10, d = (z1 - z0) / n; for (i = 0; i < n; i++){ var a = z0 + i * d, b = a + d, f = 0.42 + 0.5 * Math.pow(i / (n - 1), 1.5);
          [-1, 1].forEach(function(e){ h.vlak([e * w, 0, a], [e * w, 0, b], [e * w, 1.15, b], [e * w, 1.15, a], donker(k1, f), [-e, 0, 0]); h.vlak([e * w, 1.15, a], [e * w, 1.15, b], [e * w, 1.28, b], [e * w, 1.28, a], donker(K.room, f), [-e, 0, 0]); h.vlak([e * w, 1.28, a], [e * w, 1.28, b], [e * w, hg, b], [e * w, hg, a], donker('#3A4C96', f), [-e, 0, 0]); });
          h.vlak([-w, 0.03, a], [w, 0.03, a], [w, 0.03, b], [-w, 0.03, b], donker('#5B69A8', f), [0, 1, 0]); h.vlak([-1.2, 0.09, a], [1.2, 0.09, a], [1.2, 0.09, b], [-1.2, 0.09, b], donker(k1, f * 1.15), [0, 1, 0]); h.vlak([-w, hg, a], [w, hg, a], [w, hg, b], [-w, hg, b], donker('#27356F', f), [0, -1, 0]); h.blok(0, hg - 0.09, a + d / 2, 0.75, 0.06, 0.14, '#FFF1D6', 0.95); [-1, 1].forEach(function(e){ h.blok(e * (w - 0.03), 1.34, a + d / 2, 0.03, 0.05, d / 2 - 0.12, '#FFE2AE', 0.95); }); }
          h.vlak([-w, 0, z0], [w, 0, z0], [w, hg, z0], [-w, hg, z0], '#0B1136', [0, 0, 1]);
          [-1, 1].forEach(function(e){ h.blok(e * (w + 0.2), 0, z1 - 0.2, 0.2, hg + 0.4, 0.22, K.room); }); h.blok(0, hg, z1 - 0.2, w, 0.4, 0.2, K.room); }, { pos: [0, 0, -34] })];
      S.doekjes = [-1, 1].map(function(e){ return T.beeld({ b: 1.3, h: 1.3, nx: 2, ny: 2, pos: [e * 2.24, 2.2, -21.5], hoek: -e * PI / 2, gloei: 0.1 }); }); /* het embleem op zijn rug, zolang je hem van achteren ziet */
      S.rug = T.beeld({ b: 1.15, h: 1.15, nx: 2, ny: 2, hoek: PI, spiegel: 1, gloei: 0.3 }); T.svgDoek(C.clubLogo(club, 256), 256).then(function(c){ if (T.leeft()) S.rug.verf(c); });
      S.hang = [sv, sa, ho]; T.svgDoek(C.clubLogo(club, 256), 256).then(function(c){ if (T.leeft()) S.doekjes.forEach(function(d){ d.verf(c); }); });
    }
    /* alles op tijd t: zo is elk moment ook als stilstaand beeld te maken */
    S.op = function(t){
      var q = S.q, T = S.T, binnen = t < 1.95; S.tun.concat(S.doekjes, S.rug).forEach(function(m){ m.zicht = binnen; }); S.hang.forEach(function(m){ m.zicht = !binnen; });
      if (binnen){ var u = klem(t / 1.95, 0, 1), z = lerp(-29.2, -17.2, u * u * 0.45 + u * 0.55), hp = u * 5; q.x = 0; q.y = 0.09; q.z = z; q.hup = Math.abs(Math.sin(hp * PI)) * 0.38; q.rol = 0; q.kijk = 0; q.maat = 0.86; S.rug.pos = [0, q.y + q.hup + 0.87, z - 0.19]; }
      else { q.kijk = null; q.maat = 1.15; var v = klem((t - 1.95) / 2.5, 0, 1), z2 = lerp(-37.2, pz - 5.4, v * v * 0.2 + v * 0.8); q.x = 0; q.y = 0.12; q.z = z2; q.hup = v < 1 ? Math.abs(Math.sin(v * 6 * PI)) * 0.75 : 0; q.rol = 0;
        var w = stuk(t, 4.45, 5.2); if (w > 0){ q.x = lerp(0, px + DX, w); q.z = lerp(pz - 5.4, pz + 0.5, w); q.y = lerp(0.12, 0.84, stuk(t, 4.45, 4.9)); q.hup = Math.sin(w * PI) * 2.3; q.rol = -w * 2 * PI; if (w >= 1) q.rol = 0; } var j = t - 6; if (j > 0 && j < 1.2) q.hup = Math.abs(Math.sin(j / 0.6 * PI)) * 0.45; }
      /* het shirt hangt met de voorkant naar je toe en draait dan naar naam en nummer */
      var a = lerp(0, 3 * PI, stuk(t, 4.75, 6.35)); S.shirt(a + 0.05); T.vraag();
    };
    S.cam = function(f, t, asp){
      var E = oog(eind); if (t < 1.95){ var u = klem(t / 1.95, 0, 1), z = lerp(-29.2, -17.2, u * u * 0.45 + u * 0.55); return { oog: [0.55 * (1 - u), 1.75, z - 5 + u * 0.6], doel: [0, 1.5, z + 3], fov: smal ? 1.05 : 0.95 }; }
      var v = klem((t - 1.95) / 2.75, 0, 1), a = zacht(v), b = stuk(t, 4.3, 6.6), p = v3([-2.6, 1.15, -29], [smal ? -3 : -4.4, 1.7, pz + 6.5], a), d = [lerp(0, -0.4, a), lerp(1.5, club.stadion > 4 ? 4.4 : 1.7, a), S.q ? klem(S.q.z, -36, pz) : -34];
      return { oog: v3(p, E, b), doel: v3(d, eind.doel, b), fov: lerp(smal ? 0.95 : 0.72, fov, b), breed: smal ? 0.46 : lerp(0.1, 1.5, b) };
    };
    S.opt = { stadion: club, avond: o.avond !== false, juich: 0, schaduw: 60, label: s.naam + ' op het podium in het stadion van ' + club.naam + '' + (s.nr ? ', met het shirt met nummer ' + s.nr : ', met het shirt van de club') + '.', cam: Object.assign({ fov: fov, breed: smal ? 0.46 : 1.5, py: smal ? 0.5 : 0.46, hMin: 0.01, hMax: 0.5, aMin: eind.a - 1.1, aMax: eind.a + 1.1, zMin: 0.6, zMax: 1.25, ruim: 40 }, eind), decor: decor, modellen: function(T){ modellen(T); S.op(0); }, nabij: 0.12, wapper: 0 };
    /* de telefoon is gedraaid: een andere eindstand */
    S.wissel = function(x){ maat(x); return Object.assign({ fov: fov, breed: breed, py: smal ? 0.5 : 0.46 }, eind); };
    S.klaar = function(){ S.opt.modellen = function(T){ modellen(T); S.op(DUUR); }; return S; };
    S.eind = function(T){ S.op(DUUR); T.staat.juich = 1; T.confetti({ x: px, z: pz, rx: 7, rz: 4, hoog: 9, maat: 0.13, kleuren: feestKleur(club) }); T.stap(1.7); };
    return S;
  };
  function nrVan(o){ return TN.nr(o.club, o.speler); }
  /* de rug zonder naam (en zonder nummer als de speler er nog geen heeft); de naam komt er zelf op, hoogstens 80 procent van de rug breed en in een lichte boog */
  function rugSvg(kit, nr, maat){ var s = C.tenueSvg(kit, maat, { achter: true, nr: nr || 8, rug: { naam: '-', nr: nr || 8 } }); return s.replace(/<text[^>]*>-<\/text>/g, '').replace(nr ? /(?!)/ : /<text[^>]*>8<\/text>/g, ''); }
  function rugNaam(c, naam, kit){
    var g = c.getContext('2d'), t = naam.split(' ').pop().toUpperCase(), fx = c.width / 120, fy = c.height / 130, m = (C.tenueSvg(kit, 100, { achter: true, nr: 8 }).match(/<text[^>]*>/g) || []).pop(), m = m && m.match(/ fill="(#[0-9A-Fa-f]{6})"(?:.* stroke="(#[0-9A-Fa-f]{6})")?/), vul = m ? m[1] : K.inkt, rand = m && m[2] || opKleur(vul), i, X, max = 47, gr = 9.4;
    g.save(); g.scale(fx, fy); g.font = '800 ' + gr + 'px Poppins, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    var los = 0.35, b = [], w = 0; for (i = 0; i < t.length; i++){ b.push(g.measureText(t[i]).width + los); w += b[i]; } var s = Math.min(1, max / w), hs = Math.max(0.82, Math.sqrt(s)), boog = Math.min(1, w * s / max) * 2.6;
    [0, 1].forEach(function(laag){ X = -w * s / 2; for (i = 0; i < t.length; i++){ var x = X + b[i] * s / 2, u = x / (max / 2); X += b[i] * s; g.save(); g.translate(60 + x, 40.6 + boog * u * u); g.rotate(2 * boog * u / (max / 2)); g.scale(s, hs); if (laag){ g.fillStyle = vul; g.fillText(t[i], 0, 0); } else { g.strokeStyle = rand; g.lineWidth = 1.3; g.strokeText(t[i], 0, 0); } g.restore(); } });
    g.restore();
  }
  function feestKleur(c){ return [c.k1, c.k2, c.k1, K.oker, K.room]; }
  function aankoop(o){
    var s = Object.assign({}, o.speler, { nr: nrVan(o) }), club = o.club, S, spel = 0, V = venster(o, 'Nieuwe speler: ' + s.naam, 'pd-film pd-aankoop', '<i class="pd-flits" aria-hidden="true"></i><div class="pd-titel" aria-live="polite"><p class="pd-hand">Welkom bij ' + esc(club.naam) + '</p><h2>' + esc(s.naam) + '</h2><p class="pd-feit">' + (s.nr ? '<b>' + s.nr + '</b>' : '') + '<span>' + (ROLNAAM[s.pos] || '') + (s.kw ? ', kwaliteit ' + s.kw : '') + '<br>' + hoeKwam(s) + '</span></p></div><div class="pd-voet"><button type="button" class="pd-knop pd-film-uit" data-d="over">Overslaan</button>' + (o.nog ? '<button type="button" class="pd-knop" data-d="alles">Sla de rest over</button>' : '') + '<button type="button" class="pd-knop pd-na" data-d="weer">Nog een keer</button><button type="button" class="pd-knop pd-hoofd pd-na" data-d="sluit">' + (o.nog ? 'Volgende speler' : 'Verder') + '</button></div>');
    V.el.style.setProperty('--k1', club.k1); V.el.classList.toggle('is-meer', !!o.nog); S = versier(o, SCENE.aankoop(o, staand(V))); function T(){ return V.T; }
    function eind(){ if (!V.open()) return; V.klokUit(); V.el.classList.add('is-eind'); V.straks(function(){ if (T() && !T().plat) T().juich(0); }, 4500); naarVerder(V); }
    function speel(){
      var t = T(), mijn = ++spel; V.klokUit(); V.el.classList.remove('is-eind', 'is-naam'); t.juich(0); S.op(0); var ver = false, naam = false, knal = false;
      t.film(DUUR, function(f, sec, asp){ if (!t.stil) S.nuT = f >= 1 ? DUUR : sec; return S.cam(f, S.nuT || 0, asp); }, function(){ if (mijn !== spel) return; S.op(DUUR); eind(); });
      t.anim(DUUR + 0.1, function(f, sec){ if (mijn !== spel || V.el.classList.contains('is-eind')) return; var x = Math.min(DUUR, sec); S.op(x); if (!ver && x > 1.72){ ver = true; V.el.classList.add('flits'); V.straks(function(){ V.el.classList.remove('flits'); }, 420); t.juich(1); } if (!naam && x > 4.7){ naam = true; V.el.classList.add('is-naam'); } if (!knal && x > 5){ knal = true; t.confetti({ x: POD[0], z: POD[1], rx: 7, rz: 5, hoog: 10, maat: 0.13, kleuren: feestKleur(club) }); } });
    }
    /* nog niet klaar met bouwen: dan is er ook geen eindbeeld, dus gewoon dicht */
    V.doe.over = function(){ var t = T(); if (!t || t.plat || !V.gereed){ V.sluit(); return; } spel++; V.over = Date.now(); t.filmWeg(); V.el.classList.add('is-naam'); V.el.classList.remove('flits'); eind(); S.op(DUUR); t.juich(1); t.confetti({ x: POD[0], z: POD[1], rx: 7, rz: 5, hoog: 9, maat: 0.13, kleuren: feestKleur(club) }); };
    V.doe.alles = function(){ V.alles = true; V.sluit(); };
    V.doe.weer = function(){ if (V.film) return V.film(); V.el.classList.contains('is-plat') || speel(); };
    V.platKlaar = function(){ spel++; V.el.classList.remove('flits'); V.el.classList.add('is-naam', 'is-eind'); naarVerder(V); };
    V.wissel = function(x){ var t = T(), g = S.wissel(x); if (!t || t.plat) return; Object.assign(t.grenzen, g); if (V.el.classList.contains('is-eind')){ t.naar(Object.assign({ z: 1 }, g), 400); } };
    S.opt.prentKlaar = S.eind;
    begin(V, S.opt, function(){ speel(); }, function(vak){ var kit = C.tenues(club)[s.pos === 'KEE' ? 'keeper' : 'thuis']; vak.innerHTML = '<div class="pd-tribune" style="--k1:' + esc(club.k1) + '"><div>' + '<i class="pd-schijf">' + gezicht(s.naam, kit, 170) + '</i>' + C.tenueSvg(kit, 250, { logo: club, nr: s.nr || null }) + '</div></div>'; }, o.vanzelf);
    V.S = function(){ return S; }; return V;
  }
  /* hoe hij bij de club kwam, in een regel */
  function hoeKwam(s){
    var m = s.prijs ? getal(s.prijs) + ' munten' : '';
    if (s.s === 'terug') return 'terug bij de club' + (m ? ', voor ' + m : ''); if (s.s === 'legende') return 'een legende' + (m ? ', voor ' + m : ''); if (s.s === 'pupil') return 'de pupil van de week' + (m ? ', voor ' + m : '');
    if (s.s === 'veiling' || s.s === 'topper') return 'gewonnen op de veiling' + (m ? ' voor ' + m : '');
    return s.van ? 'komt van ' + esc(s.van) + (m ? ' voor ' + m : '') : m ? 'gekocht voor ' + m : 'nieuw bij de club';
  }
  function plaat(soort, o, b, h){ var s = SCENE[soort](o, b / h < 0.95); if (soort !== 'kamer') versier(o, s); s.opt.prentKlaar = s.eind; return om(s.opt, function(){ return TN.prent(s.opt, b, h); }); }
  return { aankoop: aankoop, plaat: plaat, sluiten: function(){ if (nu) nu.sluit(); }, opruimen: function(){ if (nu) nu.sluit(true); }, open: function(){ return !!nu; }, kijk: function(){ return nu; },
    deel: { SCENE: SCENE, venster: venster, begin: begin, versier: versier, naarVerder: naarVerder, staand: staand, gezicht: gezicht, feestKleur: feestKleur, stuk: stuk, donker: donker, opKleur: opKleur, getal: getal, esc: esc } };
})();
