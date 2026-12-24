/* CBW_HULDE: de huldiging na een beker of een titel (update 2.3): het elftal komt een voor een op het podium in het eigen stadion, en dan komt de beker omhoog.
     CBW_HULDE.openen({ 'in', club, ontwerp, prijs: { soort, metaal, titel }, elf: [{ id, naam, nr, kit, kw }], kapitein (id of naam), verder, vanzelf, klaar })
        zonder elf: de basis van de club; zonder geldige aanvoerder: de beste veldspeler. verder: de tekst op de laatste knop
   Altijd in de avond, met een gewone foto als er geen 3D is of iemand minder beweging wil. Ook op het digibord.
   Nodig: clubbaas-toneel, clubbaas-podium (het venster) en clubbaas-bekers, met clubbaas-prijzen.css */
window.CBW_HULDE = (function(){
  'use strict';
  var TN = window.TONEEL, C = window.CLUBBAAS, D = window.CBW_PODIUM.deel, W = window.CBW_BEKERS, K = TN.K, PI = Math.PI, lerp = TN.lerp, klem = TN.klem, zacht = TN.zacht, doek = TN.doek, SCENE = D.SCENE,
    venster = D.venster, begin = D.begin, staand = D.staand, esc = D.esc, stuk = D.stuk, gezicht = D.gezicht, feestKleur = D.feestKleur, versier = D.versier, naarVerder = D.naarVerder, v3 = TN.v3, NIS = W.NIS, soortVan = W.soortVan, bekerSvg = W.svg, groep = W.groep, lenteTekenaar = W.lenteTekenaar, logoRond = W.logoRond, letters = W.letters;

  var HD = 11.5, TRAP = [[7.5, 1.2], [4.75, 2.25], [2.4, 3.4]];
  /* achter de beker wordt het donkerder, met een warme gloed en zachte stralen: een los vlak dat net achter de beker hangt */
  function gloedMaker(T){
    var gl = T.cv.getContext('webgl'), p = gl.createProgram(), U = {}, b = gl.createBuffer();
    [[gl.VERTEX_SHADER, 'attribute vec2 q;uniform mat4 m;uniform vec3 c;uniform vec3 re;uniform vec3 bo;varying vec2 v;varying float y;void main(){v=q;vec3 w=c+re*q.x*15.+bo*q.y*11.;y=w.y;gl_Position=m*vec4(w,1.);}'],
     [gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;varying float y;uniform float f;uniform float t;uniform vec3 k;void main(){float r=length(v),a=atan(v.y,v.x),o=f*smoothstep(.2,4.5,y),s=smoothstep(.12,.95,.5+.5*sin(a*13.+t*.35))*smoothstep(.92,.14,r)*.3,g=exp(-r*r*13.);gl_FragColor=vec4(k*(g*.62+s)*o,o*(.62*smoothstep(1.,.3,r)*(1.-.75*smoothstep(9.,17.,y))));}']].forEach(function(x){ var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return function(){}; ['m', 'c', 're', 'bo', 'f', 't', 'k'].forEach(function(n){ U[n] = gl.getUniformLocation(p, n); }); var A = gl.getAttribLocation(p, 'q'); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    return function(B, plek, f, t, kl){ if (f < 0.01) return; var i; for (i = 0; i < 8; i++) gl.disableVertexAttribArray(i); gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(U.m, false, B.m); gl.uniform3fv(U.c, plek.map(function(e, j){ return e + B.c.f[j] * 2.8; })); gl.uniform3fv(U.re, B.c.r); gl.uniform3fv(U.bo, B.c.u); gl.uniform1f(U.f, f); gl.uniform1f(U.t, t); gl.uniform3fv(U.k, kl); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(A); gl.vertexAttribPointer(A, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disableVertexAttribArray(A); gl.depthMask(true); gl.disable(gl.BLEND); };
  }
  /* de aanvoerder is een id of een naam. Staat hij niet in de elf, dan pakt de beste veldspeler de beker */
  function aanvoerder(elf, k){ var i, b = -1; for (i = 0; i < elf.length; i++) if (k && (elf[i].id === k || elf[i].naam === k)) return i; elf.forEach(function(s, j){ if (s.pos !== 'KEE' && (s.pos || j) && (b < 0 || (s.kw || 0) > (elf[b].kw || 0))) b = j; }); return Math.max(0, b); }
  SCENE.hulde = function(o, smal){
    var club = o.club, pr = o.prijs, elf = o.elf.slice(0, 11), k1 = club.k1, S = { logo: null }, so = soortVan(pr), kap = aanvoerder(elf, o.kapitein), eind, fov, breed;
    /* het hele podium staat een stukje gedraaid: zo hangt het spandoek links naast de beker, en niet erachter. Breed: de groep staat rechts, de titel links */
    var RA = -0.36, RP = RA - 0.2, ca = Math.cos(RP), sa = Math.sin(RP), HB = { klassen: 0.9, kerst: 1.2, 'super': 1, schaal: 1.03, lente: 1.03, derby: 0.8 }[so], BM = Math.min(5.5, 5.4 / HB), ZH = 2.95;
    function R(x, z){ return [x * ca + z * sa, -x * sa + z * ca]; }
    function zij(d, y){ return [-d * Math.cos(RA), y, d * Math.sin(RA)]; }
    function maat(x){ smal = x; eind = smal ? { a: RA, h: 0.12, af: 35, doel: [0, 4.6, 0] } : { a: RA, h: 0.07, af: 27.4, doel: zij(4.9, 5.2) }; fov = smal ? 0.93 : 0.56; breed = smal ? 0.46 : 1.5; } maat(smal);
    /* de aanvoerder boven, vier in het midden, zes beneden; de rij loopt om en om van binnen naar buiten */
    var rest = elf.filter(function(s, i){ return i !== kap; }), plek = [];
    [-3.45, -1.2, 1.2, 3.45].forEach(function(x){ plek.push([x, 3.75, 1]); }); [-6.2, -3.72, -1.24, 1.24, 3.72, 6.2].forEach(function(x){ plek.push([x, 6.5, 0]); });
    var wie = rest.map(function(s, i){ var p = plek[(i + 4) % 10], z = Math.sqrt(p[1] * p[1] - p[0] * p[0]); return { s: s, x: p[0], z: z, y: TRAP[p[2]][1], m: p[2] ? 1.08 : 1.02 }; }); wie.sort(function(a, b){ return a.y - b.y || Math.abs(b.x) - Math.abs(a.x); }); wie.push({ s: elf[kap], x: 0, z: 1.25, y: TRAP[2][1], m: 1.42, kap: true });
    S.wie = wie;
    function oog(q){ return [q.doel[0] + Math.sin(q.a) * Math.cos(q.h) * q.af, q.doel[1] + Math.sin(q.h) * q.af, q.doel[2] + Math.cos(q.a) * Math.cos(q.h) * q.af]; }
    function decor(h){
      var y = 0; TRAP.forEach(function(q, i){ var kl = [K.room, k1, K.room][i]; h.draai(0, y, 0, [[q[0], 0], [q[0], q[1] - y - 0.16], [0, q[1] - y - 0.16]], kl, 0, 88); h.draai(0, q[1] - 0.16, 0, [[q[0], 0], [q[0] + 0.12, 0.02], [q[0] + 0.12, 0.12], [q[0] + 0.04, 0.16], [0, 0.16]], i === 1 ? K.room : K.goud, i === 1 ? 0 : 0.1, 88); h.draai(0, q[1] - 0.02, 0, [[q[0] - 0.25, 0], [q[0] - 0.25, 0.07], [0, 0.07]], i === 1 ? k1 : '#F1E4DC', 0, 88); y = q[1]; });
      /* de loper vanaf de spelerstunnel */
      h.blok(0, 0, -20.9, 1.75, 0.06, 13.3, K.room); h.blok(0, 0, -20.9, 1.55, 0.12, 13.2, k1);
      /* de vlaggenmasten */
      S.mast.forEach(function(m){ h.draai(m[0], 0, m[1], [[0.4, 0], [0.4, 0.12], [0.12, 0.2]], K.inkt, 0, 20); h.buis([m[0], 0.1, m[1]], [m[0], 8.2, m[1]], 0.09, K.inkt, 0, 0.07, 12); h.bol(m[0], 8.3, m[1], 0.17, 0.17, 0.17, K.goud, 0, 0.2, 14); });
    }
    /* twee vlaggen rechts; links blijft het spandoek vrij */
    S.mast = [R(9.8, -3.4), R(7.6, -8.4)];
    function modellen(T){
      S.T = T; var gloed = gloedMaker(T), kl = K.warm && TN.hex(K.warm); T.naTeken(function(B){ var q = R(0, -0.75); gloed(B, [q[0], S.by + BM * HB * 0.5, q[1]], S.gl || 0, S.nuT || 0, kl); }); var L = lenteTekenaar(T, so === 'lente');
      wie.forEach(function(w){ w.q = T.schijf({ svg: gezicht(w.s.naam, w.s.kit, 128), maat: w.m, ring: w.kap ? K.goud : w.s.kit.k1 }); });
      /* de zuil komt uit het podium omhoog, met de beker erop */
      S.zuil = T.model(function(h){ h.draai(0, 0, 0, [[1.1, 0], [0.9, 0.15], [0.8, 0.35], [0.76, 2.3], [0.95, 2.58], [1.4, 2.72], [1.4, 2.9], [1.34, 2.95], [0, 2.95]], K.inkt, 0, 52); h.draai(0, 2.72, 0, [[1.4, 0], [1.45, 0.03], [1.45, 0.13], [1.4, 0.16]], K.goud, 0.15, 52); });
      S.beker = groep(T, Object.assign({ metaal: 'goud' }, pr), L, club.naam, S.logo); S.beker.licht = 1.45;
      var rok = function(r, y0, h0, tekst, kl, op, sp, hoek){ T.beeld({ hoek: hoek, nx: 40, ny: 1, gloei: 0.15, vorm: function(u, v){ var a = (u - 0.5) * sp; return [Math.sin(a) * r, y0 + (1 - v) * h0, Math.cos(a) * r]; }, plaat: doek(2048, 128, function(g, b, h){ g.fillStyle = K.goud; g.fillRect(0, 0, b, h); g.fillStyle = kl; g.fillRect(8, 9, b - 16, h - 18); g.fillStyle = op; g.save(); g.scale(2048 / (r * sp / h0 * 128), 1); letters(g, tekst, r * sp / h0 * 64, h / 2 + 6, 88, r * sp / h0 * 128 * 0.92, 700); g.restore(); }) }); };
      [0, PI].forEach(function(draai){ rok(TRAP[0][0] + 0.05, 0.14, 0.82, (pr.soort === 'schaal' ? 'KAMPIOEN' : (/^lentez/.test(pr.soort) ? 'Zilveren Lentebeker' : NIS[so][0]).toUpperCase()), K.inkt, K.room, 1.3, draai + RP); });
      S.vlag = S.mast.map(function(m, i){ return T.beeld({ b: 3.3, h: 2.1, nx: 18, ny: 3, golf: [0, 5, 3], zwaai: 1, pos: [m[0], 7, m[1]], hoek: RP, vorm: function(u, v){ return [0.08 + u * 3.3, (0.5 - v) * 2.1, Math.sin(u * 5.2 + i) * 0.16 * u]; } }); });
      T.svgDoek(C.clubLogo(club, 256), 256).then(function(l){ if (!T.leeft()) return; S.vlag.forEach(function(v, i){ v.verf(doek(512, 256, function(g, b, h){ var x = i % 2 ? club.k2 : k1; g.fillStyle = x; g.fillRect(0, 0, b, h); g.fillStyle = i % 2 ? k1 : club.k2; g.fillRect(0, h - 44, b, 30); g.drawImage(l, b / 2 - 80, 14, 160 * 512 / 256 / (3.3 / 2.1), 180); })); }); });
    }
    S.op = function(t){
      wie.forEach(function(w, i){ var q = w.q, t0 = 1 + i * 0.36 + (w.kap ? 0.35 : 0), f = klem((t - t0) / 0.85, 0, 1), e = zacht(f), kant = w.kap ? 0 : w.x < 0 ? -1 : 1; q.zicht = t > t0 - 0.02 || t < 0;
        var pl = R(lerp(w.kap ? 0 : kant * 12, w.x, e), lerp(w.kap ? 10 : 7.5, w.z, e)); q.x = pl[0]; q.z = pl[1]; q.y = lerp(0, w.y + 0.05, klem(f * 1.6, 0, 1)); q.hup = Math.sin(f * PI) * (w.kap ? 3.4 : 2.2) * (1 - f * 0.25); q.rol = f < 1 ? -kant * (1 - e) * 2 * PI : 0;
        /* na de beker springt iedereen, om en om */
        var j = t - 7.1 - (i % 4) * 0.13; if (j > 0 && j < 2.8) q.hup = Math.abs(Math.sin(j / 0.7 * PI)) * (w.kap ? 0.75 : 0.5); });
      /* hij begint helemaal onder de grond, zodat hij uit het podium groeit */
      var z = stuk(t, 5.4, 7), y = lerp(TRAP[2][1] - ZH - BM * HB - 0.3, TRAP[2][1] + 0.02, z), pz = R(0, -0.75); S.zuil.pos = [pz[0], y, pz[1]]; S.by = y + ZH; S.beker.zet([pz[0], S.by, pz[1]], RP + lerp(-4.4, 0.02, zacht((t - 5.6) / 4.6)), BM, 0); S.gl = stuk(t, 6, 7.4); S.T.staat.dim = 0.34 * S.gl; S.beker.toon(z > 0); S.zuil.zicht = z > 0; S.T.vraag();
    };
    S.cam = function(f, t){
      /* eerst de groep, dan mee omhoog met de beker, en daarna heel rustig dichterbij */
      var E = oog(eind), a = stuk(t, 0, 5.2), b = stuk(t, 4.7, 7), e2 = Object.assign({}, eind, { af: eind.af * lerp(1.16, 1, stuk(t, 7, HD)) }), A = { a: RA - 0.8, h: 0.42, af: smal ? 32 : 31, doel: [0, 2, 0] }, M = { a: RA - 0.2, h: 0.1, af: smal ? 28 : 19, doel: smal ? [0, 3.9, 0] : zij(1.5, 3.8) }, q = function(x, y, g){ return { a: lerp(x.a, y.a, g), h: lerp(x.h, y.h, g), af: lerp(x.af, y.af, g), doel: v3(x.doel, y.doel, g) }; }, c = q(q(A, M, a), e2, b); return { oog: t >= HD ? E : oog(c), doel: c.doel, fov: fov, breed: breed, py: smal ? 0.44 : 0.5 };
    };
    S.wissel = function(x){ maat(x); return Object.assign({ fov: fov, breed: breed, py: smal ? 0.44 : 0.5 }, eind); };
    S.opt = { stadion: club, avond: o.avond !== false, schaduw: 60, label: 'Het elftal van ' + club.naam + ' op het podium in het eigen stadion, met de ' + (pr.soort === 'schaal' ? 'kampioensschaal' : NIS[so][0]) + '.', cam: Object.assign({ fov: fov, breed: smal ? 0.46 : 1.5, py: smal ? 0.44 : 0.5, hMin: 0.03, hMax: 1.1, zMin: 0.42, zMax: 1.12, ruim: 33 }, eind), decor: decor, modellen: function(T){ modellen(T); S.op(0.01); }, wapper: 8 };
    S.eind = function(T){ S.op(HD); T.staat.juich = 1; T.confetti({ x: 0, z: 0, rx: 12, rz: 9, hoog: 13, maat: 0.17, kleuren: feestKleur(club) }); T.stap(2.4); };
    return S;
  };
  function openen(o){
    o = Object.assign({}, o, { elf: o.elf || TN.elf(o.club) });
    var club = o.club, pr = o.prijs, S, so = soortVan(pr), spel = 0, namen = o.elf.slice(0, 11).map(function(s){ return s.naam; });
    var V = venster(o, 'Huldiging van ' + club.naam, 'pd-film pd-hulde', '<div class="pd-wie" aria-hidden="true"></div><div class="pd-titel" aria-live="polite">' + '<span class="pd-logo">' + C.clubLogo(club, 96) + '</span><div><p class="pd-hand">' + (pr.soort === 'schaal' ? esc(pr.titel.replace(/^Kampioen,? ?/, '') || 'de competitie') : 'winnaar van de') + '</p><h2>' + (pr.soort === 'schaal' ? 'Kampioen!' : /^lentez/.test(pr.soort) ? 'Zilveren Lentebeker' : NIS[so][0]) + '</h2><p class="pd-club">' + esc(club.naam) + '</p></div></div><p class="pd-lees">Op het podium: ' + esc(namen.join(', ')) + '.</p><div class="pd-voet"><button type="button" class="pd-knop pd-film-uit" data-d="over">Overslaan</button><button type="button" class="pd-knop pd-na" data-d="weer">Nog een keer</button><button type="button" class="pd-knop pd-hoofd pd-na" data-d="sluit">' + (o.verder || 'Verder') + '</button></div>');
    var wieEl = V.$('.pd-wie'), laatst = null; V.el.style.setProperty('--k1', club.k1); S = versier(o, SCENE.hulde(o, staand(V))); function T(){ return V.T; }
    function regen(){ if (T() && !T().plat) T().confetti({ x: 0, z: 0, rx: 13, rz: 10, hoog: 14, maat: 0.17, kleuren: feestKleur(club) }); }
    function eind(){ V.klokUit(); V.el.classList.add('is-eind', 'is-naam'); wieEl.textContent = ''; wieEl.classList.remove('aan'); V.straks(regen, 2200); V.straks(function(){ if (T() && !T().plat) T().juich(0); }, 9000); naarVerder(V); }
    function speel(){
      var t = T(), knal = false, mijn = ++spel; V.klokUit(); laatst = null; V.el.classList.remove('is-eind', 'is-naam'); t.juich(0); S.op(0.01); S.nuT = 0;
      t.film(HD, function(f, sec){ return S.cam(f, t.stil ? HD : sec); }, function(){ if (mijn !== spel) return; S.op(HD); eind(); });
      t.anim(HD + 0.1, function(f, sec){ if (mijn !== spel || V.el.classList.contains('is-eind')) return; var x = Math.min(HD, sec); S.nuT = x; S.op(x); S.wie.forEach(function(w, i){ var t0 = 1.35 + i * 0.36 + (w.kap ? 0.35 : 0); if (x > t0 && x < 5.9) w.n = i; if (x > t0 && x < t0 + 0.36 && laatst !== i){ laatst = i; wieEl.innerHTML = (w.s.nr ? '<b>' + w.s.nr + '</b>' : '') + '<span>' + esc(w.s.naam) + '</span>'; wieEl.classList.add('aan'); } }); if (x > 5.9 && wieEl.textContent){ wieEl.textContent = ''; wieEl.classList.remove('aan'); } if (!knal && x > 6.7){ knal = true; t.juich(1); regen(); V.el.classList.add('is-naam'); } });
    }
    V.doe.over = function(){ var t = T(); if (!t || t.plat || !V.gereed){ V.sluit(); return; } spel++; V.over = Date.now(); t.filmWeg(); eind(); S.op(HD); t.juich(1); regen(); };
    V.doe.weer = function(){ if (V.film) return V.film(); V.el.classList.contains('is-plat') || speel(); };
    V.platKlaar = function(){ spel++; wieEl.textContent = ''; wieEl.classList.remove('aan'); V.el.classList.add('is-naam', 'is-eind'); naarVerder(V); };
    V.wissel = function(x){ var t = T(), g = S.wissel(x); if (!t || t.plat) return; Object.assign(t.grenzen, g); if (V.el.classList.contains('is-eind')) t.naar(Object.assign({ z: 1 }, g), 400); };
    S.opt.prentKlaar = S.eind;
    logoRond(club).then(function(l){ if (!V.open()) return; S.logo = l; begin(V, S.opt, function(){ speel(); }, function(vak){ var g = o.elf.slice(0, 11).map(function(s){ return '<i class="pd-schijf" style="border-color:' + esc(s.kit.k1) + '">' + gezicht(s.naam, s.kit, 72) + '</i>'; }); vak.innerHTML = '<div class="pd-tribune" style="--k1:' + esc(club.k1) + '"><div class="pd-platpod">' + bekerSvg(so, pr.metaal || 'goud', 190) + '<p>' + g.slice(0, 5).join('') + '</p><p>' + g.slice(5).join('') + '</p></div></div>'; }, o.vanzelf); });
    V.S = function(){ return S; }; return V;
  }
  return { openen: openen };
})();
