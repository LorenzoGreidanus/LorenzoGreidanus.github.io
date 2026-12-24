/* Clubbaas: de intro voor een wedstrijd. Een camera vliegt in de avond om het stadion van de thuisclub (in de
   Kerstbeker het grootste, niveau 5, in de sneeuw), duikt over het dak naar binnen, laat vier doelpunten zien en
   eindigt boven de middenstip met de affiche van de wedstrijd. Alles is hier zelf getekend met WebGL: de site laadt geen 3D-bibliotheek (CSP).

   Er zijn twee wegen naar hetzelfde verhaal. De nieuwe weg (maakNieuw) leent het stadion, de schaduwkaart, de munten, de bal en het net van
   clubbaas-3d.js en legt er een winteravond overheen. Laadt dat bestand niet, of kan het apparaat het niet aan, dan tekent de oude weg (bouw).
   Tot het stadion klaar is, blijft de opening met de prisma's dicht. Tijden, doelpunten en landing zijn in beide wegen gelijk.

     CBINTRO.kan()                       kan dit apparaat het aan (WebGL)?
     CBINTRO.speel(houder, o)            start de intro in houder (een element met een vaste maat); geeft { stop, teken };
                                         stop(true) haalt hem weg zonder opKlaar te roepen
       o.thuis, o.uit                    { naam, k1, k2 }: de kleuren van het stadion zijn die van de thuisclub
       o.ring                            [kleur thuis, kleur uit]: de ringen om de gezichtjes, zoals in de herhaling
       o.namen                           [[namen thuis], [namen uit]] voor de gezichtjes (AVATAR), mag leeg
       o.kaart                           html van de affiche aan het eind (logo's, namen, ronde)
       o.audio                           een <audio> met de muziek; loopt die, dan volgt het beeld de muziek
       o.opKlaar                         wordt een keer geroepen: aan het eind, of als iemand de intro overslaat; krijgt { opst: true }
                                         mee als de opstellingen met namen in beeld zijn geweest
       o.gezicht                         functie (naam, ploeg, nr) die het gezichtje als svg geeft (in het tenue van de club), mag leeg
       o.sets                            [{ ploeg: [thuis, uit], ring, namen }] andere ploegen in de doelpunten (voor een promofilm), mag leeg
       o.opst                            [[{ naam, pos }, ...11], [...]]: de opstellingen; ze komen aan het eind in 3D op het veld te staan, mag leeg
       o.niv                             1 tot 7: het stadion van de thuisclub (1 een tribune, 2 twee, 3 een ring, 4 twee ringen met een dak,
                                         5 het grootste, met lichtmasten, 6 lampen onder het dak en schijnwerpers op het dak, 7 ook lichtkranten in de clubkleur); zonder: 5
       o.kleed                           een ander jaargetijde (zie KLEED), mag leeg
       o.traag                           wordt geroepen als het stadion niet of te traag klaar is; dan stopt de intro zonder opKlaar
       o.kerst                           false: geen sneeuw, kerstboom, markt en ijsbaan; zonder: wel
       o.titel, o.tag                    de naam op de titelkaart en de regel bij de doelpunten; zonder: die van de Kerstbeker
       o.kort                            true: zonder de vier doelpunten. De camera vliegt naar binnen en landt bij de affiche en de opstellingen.
                                         De tijden volgden de muziek die er eerst bij zat (nu stil): de grote inzet viel op 7,0 s, als de affiche opkomt
       o.opLanden                        wordt een keer geroepen vlak voor het eind, als de opstellingen staan. De pagina start dan de herhaling
                                         eronder (stil) en geeft een functie terug die { lens: [b, h], hoek: [[x, y] x 4], spelers: [[[x, y, b] x 11] x 2] }
                                         geeft: waar het veld en de spelers van de herhaling in beeld staan. De camera glijdt naar precies dat beeld
                                         en de gezichtjes naar hun plek bij de aftrap, zodat de overgang niet te zien is. Mag ontbreken
       o.laad3d                          functie (klaar, mislukt) die clubbaas-3d.js laadt; zonder: de intro laadt het zelf
       o.stoelen                         true: de stoelen die de thuisclub koos (update 2.1); zonder: de gewone blauwe
       o.doek                            het spandoek en de sjaal van de thuisclub (server/clubbaas-doek.js), met clubbaas-doek.js al geladen: ze hangen dan
                                         op de lange tribune; zonder: gewoon publiek
       o.oud                             true: altijd de oude weg (voor tests)
       o.hand                            true: niets loopt vanzelf, teken(t) zet het beeld op seconde t (voor tests)
       o.cam                             functie (nr van het doelpunt of 'beker', seconde, staand) die { oog, doel, fov } geeft: een eigen camera, geschreven naar het
                                         doel bij x = 52,5. Geeft hij niets, dan geldt de gewone (de trailer in clubbaas-hype.js)
       o.stap                            met o.hand: het stadion komt er in stukjes; roep bouw(ms) tot die true geeft (de trailer in clubbaas-hype.js)

   De tijden hieronder zijn die van kerst-hymne.mp3: een tel per seconde vanaf 0,2 s, het koor zet in op 5,2 s. */
window.CBINTRO = (function(){
  'use strict';
  var DUUR = 26.6, T_DUIK = 5.2, T_CLIPS = 9.2, CLIP = 3, T_SLOT = 21.2;
  var PI = Math.PI;
  /* de korte intro: buiten tot K_BUITEN, de duik tot K_SLOT, dan het slot. naarLang geeft de tijd in de lange intro die erbij hoort */
  var K_BUITEN = 3.6, K_SLOT = 6.3, K_DUUR = K_SLOT + (DUUR - T_SLOT);
  function naarLang(t){ return t < K_BUITEN ? t * T_DUIK / K_BUITEN : t < K_SLOT ? T_DUIK + (t - K_BUITEN) / (K_SLOT - K_BUITEN) * (T_CLIPS - T_DUIK) : T_SLOT + (t - K_SLOT); }

  /* ---------- rekenen ---------- */
  function lerp(a, b, f){ return a + (b - a) * f; }
  function klem(x, a, b){ return x < a ? a : x > b ? b : x; }
  function zacht(f){ f = klem(f, 0, 1); return f * f * (3 - 2 * f); }
  function v3(a, b, f){ return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  function min(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function kruis(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function eenh(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function hex(h){ var n = parseInt(String(h || '#204ECF').replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function meng(a, b, f){ return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  /* een vaste toevalsreeks: elk apparaat tekent hetzelfde publiek */
  function reeks(z){ return function(){ z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }; }
  /* een vloeiende lijn door punten met een tijd: sleutels [[t, [..]], ...] */
  function langs(sl, t){
    var n = sl.length; if (t <= sl[0][0]) return sl[0][1]; if (t >= sl[n - 1][0]) return sl[n - 1][1];
    var i = 0; while (i < n - 2 && t > sl[i + 1][0]) i++;
    var f = (t - sl[i][0]) / (sl[i + 1][0] - sl[i][0]), p0 = sl[Math.max(0, i - 1)][1], p1 = sl[i][1], p2 = sl[i + 1][1], p3 = sl[Math.min(n - 1, i + 2)][1];
    return p1.map(function(_, k){ return 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * f * f * f); });
  }
  /* dezelfde lijn, maar ook vloeiend in de tijd: de snelheid in een sleutel volgt uit de sleutels ervoor en erna,
     zodat een speler of de camera niet bij elke sleutel stilvalt en weer optrekt */
  function vloei(sl, t){
    var n = sl.length; if (t <= sl[0][0]) return sl[0][1]; if (t >= sl[n - 1][0]) return sl[n - 1][1];
    var i = 0; while (i < n - 2 && t > sl[i + 1][0]) i++;
    var t1 = sl[i][0], t2 = sl[i + 1][0], d = t2 - t1, f = (t - t1) / d, p1 = sl[i][1], p2 = sl[i + 1][1], a = sl[Math.max(0, i - 1)], b = sl[Math.min(n - 1, i + 2)];
    var f2 = f * f, f3 = f2 * f, h1 = 2 * f3 - 3 * f2 + 1, h2 = f3 - 2 * f2 + f, h3 = 3 * f2 - 2 * f3, h4 = f3 - f2;
    return p1.map(function(_, k){ return h1 * p1[k] + h2 * d * (p2[k] - a[1][k]) / ((t2 - a[0]) || 1) + h3 * p2[k] + h4 * d * (b[1][k] - p1[k]) / ((b[0] - t1) || 1); });
  }
  function recht(sl, t){
    var n = sl.length; if (t <= sl[0][0]) return sl[0][1]; if (t >= sl[n - 1][0]) return sl[n - 1][1];
    var i = 0; while (i < n - 2 && t > sl[i + 1][0]) i++;
    return v3(sl[i][1], sl[i + 1][1], zacht((t - sl[i][0]) / (sl[i + 1][0] - sl[i][0])));
  }
  function persp(fov, asp, na, ve){ var f = 1 / Math.tan(fov / 2), d = 1 / (na - ve); return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (ve + na) * d, -1, 0, 0, 2 * ve * na * d, 0]; }
  function kijk(oog, doel){
    var f = eenh(min(doel, oog)), r = eenh(kruis(f, [0, 1, 0])), u = kruis(r, f);
    return { m: [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * oog[0] + r[1] * oog[1] + r[2] * oog[2]), -(u[0] * oog[0] + u[1] * oog[1] + u[2] * oog[2]), f[0] * oog[0] + f[1] * oog[1] + f[2] * oog[2], 1], r: r, u: u };
  }
  function maal(a, b){ var o = new Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3]; return o; }

  /* ---------- het stadion bouwen ---------- */
  /* de ring om het veld: een rechthoek met ronde hoeken; d is de afstand tot de binnenrand van de tribune */
  var RING_N = 0;
  function ring(d){
    var cx = 50, cz = 31, r = 11 + d, p = [], i, a;
    function boog(sx, sz, a0){ for (i = 0; i <= 8; i++){ a = a0 + i / 8 * PI / 2; p.push([sx * cx + Math.cos(a) * r, sz * cz + Math.sin(a) * r]); } }
    function lijn(x0, z0, x1, z1, n){ for (i = 1; i < n; i++) p.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); }
    boog(1, 1, 0); lijn(cx, cz + r, -cx, cz + r, 14);
    boog(-1, 1, PI / 2); lijn(-cx - r, cz, -cx - r, -cz, 9);
    boog(-1, -1, PI); lijn(-cx, -cz - r, cx, -cz - r, 14);
    boog(1, -1, PI * 1.5); lijn(cx + r, -cz, cx + r, cz, 9);
    RING_N = p.length; return p;
  }
  function bouw(k1, k2, opt){
    var pos = [], nor = [], col = [], lpos = [], lcol = [], pt = [], pc = [], pp = [], apos = [], acol = [], rnd = reeks(20261224);
    /* een vlak van vier punten; naar is een punt waar de voorkant heen kijkt, gloed 0 tot 1 is eigen licht */
    function vlak(a, b, c, d, kleur, gloed, naar){
      var n = eenh(kruis(min(b, a), min(d, a)));
      if (naar && (n[0] * (naar[0] - a[0]) + n[1] * (naar[1] - a[1]) + n[2] * (naar[2] - a[2])) < 0) n = [-n[0], -n[1], -n[2]];
      [a, b, c, a, c, d].forEach(function(q){ pos.push(q[0], q[1], q[2]); nor.push(n[0], n[1], n[2]); col.push(kleur[0], kleur[1], kleur[2], gloed || 0); });
    }
    /* een vlak met een eigen kleur per hoek en zonder mist (gloed 2): de lucht */
    function lucht(a, b, c, d, ka, kb){ [[a, ka], [b, ka], [c, kb], [a, ka], [c, kb], [d, kb]].forEach(function(q){ pos.push(q[0][0], q[0][1], q[0][2]); nor.push(0, 1, 0); col.push(q[1][0], q[1][1], q[1][2], 2); }); }
    /* een driehoek van licht: wordt bij het beeld opgeteld (de bundels van de lichtmasten) */
    function straal(a, b, c, kleur){ [a, b, c].forEach(function(q, i){ apos.push(q[0], q[1], q[2]); var f = i ? 0.15 : 1; acol.push(kleur[0] * f, kleur[1] * f, kleur[2] * f, 2); }); }
    /* een vlak van licht dat bij a en b helder is en naar c en d uitdooft: het schijnsel van de gevel op het plein */
    function schijn(a, b, c, d, kleur){ [[a, 1], [b, 1], [c, 0], [a, 1], [c, 0], [d, 0]].forEach(function(q){ apos.push(q[0][0], q[0][1], q[0][2]); acol.push(kleur[0] * q[1], kleur[1] * q[1], kleur[2] * q[1], 2); }); }
    function blok(x, y, z, bx, by, bz, kleur, gloed){
      var a = [x - bx, y, z - bz], b = [x + bx, y, z - bz], c = [x + bx, y, z + bz], d = [x - bx, y, z + bz], h = function(q){ return [q[0], y + by, q[2]]; };
      vlak(a, b, h(b), h(a), kleur, gloed); vlak(b, c, h(c), h(b), kleur, gloed); vlak(c, d, h(d), h(c), kleur, gloed); vlak(d, a, h(a), h(d), kleur, gloed); vlak(h(a), h(b), h(c), h(d), kleur, gloed);
    }
    function lijn(a, b, kleur){ lpos.push(a[0], a[1], a[2], b[0], b[1], b[2]); lcol.push(kleur[0], kleur[1], kleur[2], 1, kleur[0], kleur[1], kleur[2], 1); }
    function punt(p, kleur, maat, soort, fase){ pt.push(p[0], p[1], p[2]); pc.push(kleur[0], kleur[1], kleur[2], 1); pp.push(maat, soort, fase == null ? rnd() : fase); }
    /* (v749) neon in prismakleuren: loopt rond over de dakrand en ligt als weerschijn op het water */
    var PRISMA = [[0.25, 1, 0.8], [0.35, 0.6, 1], [0.95, 0.35, 0.85], [1, 0.8, 0.25]];
    function prisma(f){ f = ((f % 1) + 1) % 1 * PRISMA.length; var n = Math.floor(f); return meng(PRISMA[n % PRISMA.length], PRISMA[(n + 1) % PRISMA.length], f - n); }
    var NACHT = [0.03, 0.05, 0.13], WIT = [1, 1, 1], A = hex(k1), B = hex(k2), i, j;
    if (A[0] + A[1] + A[2] < 0.5) A = meng(A, [0.5, 0.6, 1], 0.35);
    /* hoe groot het stadion is. r0 en r1: de bovenste rij van de onderste en de bovenste ring (r1 -1: geen bovenring);
       zij: alleen een tribune aan de noordkant (n), net als in de herhaling, of ook aan de zuidkant (z); mast: de hoogte van de lichtmasten */
    var niv = klem(Math.round((opt && opt.niv) || 5), 1, 7), kerst = !opt || opt.kerst !== false;
    var NV = [0, { zij: 'n', r0: 5, r1: -1, mast: 24 }, { zij: 'nz', r0: 7, r1: -1, mast: 28 }, { zij: '', r0: 11, r1: -1, mast: 38 }, { zij: '', r0: 11, r1: 6, mast: 0 }, { zij: '', r0: 11, r1: 12, mast: 52 }, { zij: '', r0: 11, r1: 12, mast: 0 }, { zij: '', r0: 11, r1: 12, mast: 0 }][niv];
    /* (v724) niveau 6 en 7: geen lichtmasten meer, de lampen hangen dicht op elkaar onder het dak. Niveau 7: de dakrand en de
       borden langs het veld zijn een lichtkrant in de clubkleuren, en de wand van de tweede ring is in de clubkleur.
       Het stadion zelf is even groot als niveau 5: de cameravlucht is op die maat afgesteld. */
    var NIEUW = niv >= 6, KRANT = niv >= 7;
    /* een lichtkrant geeft licht: de clubkleur op volle sterkte, ook bij een donkere kleur; een bijna witte kleur blijft wit */
    function helder(c){ var mx = Math.max(c[0], c[1], c[2], 0.001), mn = Math.min(c[0], c[1], c[2]); return mx - mn < 0.12 ? [1, 0.98, 0.94] : [c[0] / mx, c[1] / mx, c[2] / mx]; }
    var LA = helder(hex(k1)), LB = helder(hex(k2)), GOUD = [1, 0.84, 0.4];
    var TWEE = NV.r1 >= 0, dTop = TWEE ? 20.5 + NV.r1 * 1.5 : 1 + NV.r0 * 1.55, yTop = TWEE ? 14 + NV.r1 * 1.32 : 1.6 + NV.r0 * 0.86;
    /* dW: hoe ver de buitenmuur van het veld staat, H: hoe hoog hij is, sh: hoeveel dichter bij dan in het grootste stadion */
    var dW = TWEE ? dTop + 2.5 : dTop + 1.2, H = TWEE ? yTop + 8.16 : yTop + 1.5, sh = 41 - dW;

    /* ---------- wat er om en in het nieuwe stadion hoort: lampjes, stad, sneeuw ---------- */
    function omgeving(waar, S3){
      var M = S3.M, d, buitenom = M.dak ? M.dak.uit : M.wand, yRand = M.dak ? M.dak.pt[0][1] + 0.35 : M.H + 0.3, LAMP = [1, 0.8, 0.5], KLR = [[0.95, 0.4, 0.29], [1, 0.82, 0.45], [1, 0.97, 0.9], [0.51, 0.65, 0.95]];
      /* langs de ring op afstand d, elke stap meter; f krijgt de plek, het nummer en hoe ver hij rond is */
      function rond(d, stap, f){
        var L = [105, d * PI / 2, 68, d * PI / 2, 105, d * PI / 2, 68, d * PI / 2], tot = 0, n, i, s, q; L.forEach(function(x){ tot += x; }); n = Math.round(tot / stap);
        for (i = 0; i < n; i++){ s = i / n * tot; q = 0; while (s > L[q]) s -= L[q++]; var a = s / (d || 1), p = q === 0 ? [-52.5 + s, -34 - d] : q === 1 ? [52.5 + Math.sin(a) * d, -34 - Math.cos(a) * d] : q === 2 ? [52.5 + d, -34 + s] : q === 3 ? [52.5 + Math.cos(a) * d, 34 + Math.sin(a) * d] : q === 4 ? [52.5 - s, 34 + d] : q === 5 ? [-52.5 - Math.sin(a) * d, 34 + Math.cos(a) * d] : q === 6 ? [-52.5 - d, 34 - s] : [-52.5 - Math.cos(a) * d, -34 - Math.sin(a) * d];
          var kt = q % 2 ? 'h' : 'nozw'[q / 2]; if (M.kanten.indexOf(kt) >= 0 && !(M.niv === 4 && kt === 'h')) f(p, i, i / n); }
      }
      function golf(p){ return M.niv === 6 && Math.abs(p[1]) > 34 && Math.abs(p[0]) < 52.5 ? 5.2 * Math.pow(Math.cos(PI * p[0] / 105), 2) : 0; }
      if (waar === 'binnen'){
        /* het licht van de lampen: onder de dakrand, of in de masten */
        if (M.niv >= 6) rond(M.dak.over + 0.2, 7, function(p){ punt([p[0], M.dak.pt[M.dak.pt.length - 1][1] - M.dak.dik - 0.9 + golf(p), p[1]], [0.8, 0.88, 1], 6, 2, 0); });
        else [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function(t){
          var n = M.niv; if (n === 1 && t[1] < 0) return; d = (M.wand + (n === 5 ? 6 : 2.6)) * 0.707;
          var p = n < 3 ? [t[0] * (n === 1 ? 30 : 32), [0, 12, 16][n], t[1] > 0 ? 39.2 : -34 - M.wand - 1.6] : [t[0] * (52.5 + d), [0, 0, 0, 20, 29, 41][n], t[1] * (34 + d)];
          punt(p, [0.85, 0.92, 1], 9 + n * 2.4, 2, 0); punt(p, [1, 1, 1], 3.5 + n, 2, 0);
        });
        if (KLEED) KLEED.binnen(punt, rnd); else if (kerst) for (i = 0; i < 700; i++) punt([(rnd() - 0.5) * 104, rnd() * 110, (rnd() - 0.5) * 68], WIT, 0.06 + rnd() * 0.08, 3); /* fijn, en alleen boven het veld: anders vallen er vlokken voor de gezichtjes op de tribune */
        return;
      }
      /* de beker op de middenstip, als de camera na het laatste doelpunt opkijkt: een schaal op een voet, twee oren en een ster */
      if (waar === 'beker'){
        var GD = [0.95, 0.66, 0.26], NB = 28, q4 = [], n4;
        function draai(pr, kl, gl0){ for (var j = 0; j < pr.length - 1; j++) for (var i = 0; i < NB; i++){ var e = pr[j], f = pr[j + 1], dy = f[1] - e[1], dr = f[0] - e[0], l = Math.hypot(dy, dr) || 1; [[e, 0], [e, 1], [f, 1], [e, 0], [f, 1], [f, 0]].forEach(function(q){ var a = (i + q[1]) / NB * 2 * PI, c = Math.cos(a), s = Math.sin(a), gz = Math.pow(Math.max(0, Math.cos(a * 2 - 0.9)), 10); pos.push(c * q[0][0], q[0][1], s * q[0][0]); nor.push(c * dy / l, -dr / l, s * dy / l); col.push(lerp(kl[0], 1, gz * 0.5), lerp(kl[1], 0.97, gz * 0.5), lerp(kl[2], 0.85, gz * 0.5), gl0 + gz * 0.4); }); } }
        draai([[0, 0], [1.35, 0], [1.35, 0.5], [1.2, 0.62], [0, 0.62]], [0.1, 0.17, 0.4], 0.25); draai([[1.37, 0.18], [1.37, 0.32]], GD, 0.75);
        draai([[0, 0.62], [0.95, 0.62], [0.82, 0.8], [0.34, 1], [0.24, 1.3], [0.4, 1.44], [0.24, 1.58], [0.3, 1.85], [0.9, 2.2], [1.28, 2.75], [1.42, 3.4], [1.5, 3.95], [1.6, 4], [1.56, 4.08], [1.4, 4.02], [1.2, 3.3], [0, 2.9]], GD, 0.7);
        [-1, 1].forEach(function(k){ for (var i = 0; i < 12; i++) for (var j = 0; j < 6; j++){ var oor = function(a, b){ var g = -1.95 + a / 12 * 3.4, h = b / 6 * 2 * PI, R = 0.72 + 0.12 * Math.cos(h), c = [Math.cos(g) * Math.cos(h), Math.sin(g) * Math.cos(h), Math.sin(h)]; return [[k * (1.28 + Math.cos(g) * R), 3.12 + Math.sin(g) * R, 0.12 * Math.sin(h)], [k * c[0], c[1], c[2]]]; }; [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function(e){ var o = oor(i + e[0], j + e[1]); pos.push(o[0][0], o[0][1], o[0][2]); nor.push(o[1][0], o[1][1], o[1][2]); col.push(GD[0], GD[1], GD[2], 0.7); }); } });
        for (n4 = 0; n4 < 10; n4++){ var h4 = n4 / 10 * 2 * PI, l4 = n4 % 2 ? 0.27 : 0.66; q4.push([Math.sin(h4) * l4, 4.95 + Math.cos(h4) * l4]); }
        draai([[0.1, 3], [0.1, 4.5]], GD, 0.75); for (n4 = 0; n4 < 10; n4++) [-1, 1].forEach(function(k){ var a = q4[n4], b = q4[(n4 + 1) % 10]; vlak([0, 4.95, k * 0.2], [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], 0], n4 % 2 ? [1, 0.93, 0.72] : [1, 0.8, 0.4], 0.75, [0, 4.95, k * 9]); });
        punt([0, 4.95, 0], [1, 0.8, 0.45], 5, 2, 0); punt([0, 2.8, 0], [0.4, 0.27, 0.1], 11, 2, 0);
        for (i = 0; i < 90; i++){ var a4 = i * 2.4, r4 = 2.2 + rnd() * 7, y4 = 0.3 + rnd() * 6.5; punt([Math.cos(a4) * r4, y4, Math.sin(a4) * r4], KLR[i % 4], 0.5 + rnd() * 0.5, 2, 0); }
        return;
      }
      /* de verre grond en de stad lossen op in dezelfde avondlucht */
      lucht([-2600, -0.4, -2600], [2600, -0.4, -2600], [2600, -0.4, 2600], [-2600, -0.4, 2600], HN, HN);
      for (i = 0; i < 130; i++){
        var as = rnd() * 2 * PI, rs = 330 + rnd() * rnd() * 620, bx = Math.cos(as) * rs, bz = Math.sin(as) * rs, bw = 10 + rnd() * 15, bd = 10 + rnd() * 15, bh = 14 + rnd() * rnd() * (36 + rs * 0.12), tint = rnd() * 0.04; if (bz > 120) continue; /* hier vliegt de camera */
        blok(bx, -1, bz, bw, bh + 1, bd, KLEED ? KLEED.huis(tint) : [0.09 + tint, 0.13 + tint, 0.33 + tint], KLEED ? 0.85 : 0.7); if (kerst) blok(bx, bh, bz, bw + 0.5, 1, bd + 0.5, [0.7, 0.77, 0.95], 0.45);
        /* verlichte ramen, netjes in een raster op de twee gevels die naar het stadion kijken */
        [0, 1].forEach(function(z){
          var br = z ? bw : bd, kt = z ? (bz > 0 ? -1 : 1) : (bx > 0 ? -1 : 1), kol = Math.floor(br * 2 / 4.6), laag = Math.floor((bh - 4) / 5.2), st = br * 2 / kol, a, b;
          for (a = 0; a < kol; a++) for (b = 0; b < laag; b++){
            if (rnd() > 0.24) continue; var u = -br + (a + 0.5) * st, y = 3.4 + b * 5.2, f = 0.62 + rnd() * 0.3, kl = rnd() < 0.82 ? [f, f * 0.76, f * 0.45] : [f * 0.7, f * 0.8, f];
            if (z){ var zz = bz + kt * (bd + 0.3); vlak([bx + u - 1, y, zz], [bx + u + 1, y, zz], [bx + u + 1, y + 2.5, zz], [bx + u - 1, y + 2.5, zz], kl, 1, [bx, y, zz + kt * 9]); }
            else { var xx = bx + kt * (bw + 0.3); vlak([xx, y, bz + u - 1], [xx, y, bz + u + 1], [xx, y + 2.5, bz + u + 1], [xx, y + 2.5, bz + u - 1], kl, 1, [xx + kt * 9, y, bz]); }
          }
        });
      }
      function kegel(x, y, z, r, h, kl, g){ for (var n = 0; n < 7; n++){ var a0 = n / 7 * 2 * PI, a1 = (n + 1) / 7 * 2 * PI, tp = [x, y + h, z], am = (a0 + a1) / 2; vlak([x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], tp, tp, kl, g, [x + Math.cos(am) * r * 9, y + h, z + Math.sin(am) * r * 9]); } }
      for (i = 0; i < 120; i++){ var ad = rnd() * 2 * PI, rd = 172 + rnd() * 130, tx = Math.cos(ad) * rd, tz = Math.sin(ad) * rd, m = 0.9 + rnd() * 1.1; if (tz > 130) continue; if (KLEED){ KLEED.boompje(tx, tz, m, blok, vlak, rnd); continue; } kegel(tx, 0, tz, 4.4 * m, 8 * m, [0.13, 0.19, 0.42], 0.5); kegel(tx, 5 * m, tz, 3.3 * m, 7.5 * m, kerst ? [0.62, 0.7, 0.92] : [0.15, 0.22, 0.47], 0.5); }
      /* sterren */
      if (KLEED) KLEED.lucht(punt); else for (i = 0; i < 420; i++){ var a2 = rnd() * 2 * PI, e2 = 0.06 + rnd() * 1.1; punt([Math.cos(a2) * Math.cos(e2) * 2400, Math.sin(e2) * 2400, Math.sin(a2) * Math.cos(e2) * 2400], [0.85, 0.9, 1], 1 + rnd() * 1.7, 4); }
      /* een snoer van lampjes langs de dakrand, in de kleuren van het prisma */
      rond(buitenom + 0.15, 2.6, function(p, n, f){ if (M.niv < 4 && p[1] < -34 && Math.abs(p[0]) < 16.5) return; /* daar staat het naambord */ var q = [p[0], yRand + golf(p), p[1]], lk = KLEED && KLEED.lampje(n); punt(q, lk || meng(prisma(f * 3), [1, 0.9, 0.75], 0.25), 2.6, 2, 0); if (n % 5 === 0) punt(q, lk || prisma(f * 3), lk ? 6 : 8, 2, 0); });
      /* de lantaarns van het plein */
      var r3 = M.niv < 3 ? [[4.9, S3.Z0 + 8], [4.9, S3.Z0 + 20]] : [[7.5, S3.PL + 5], [7.5, S3.PL + 14], [7.5, S3.PL + 23]].slice(0, M.niv >= 5 ? 3 : 2);
      r3.forEach(function(q){ [-1, 1].forEach(function(t){ punt([t * q[0], 4.6, q[1]], LAMP, 6, 2, 0); punt([t * q[0], 4.6, q[1]], [1, 0.95, 0.85], 1.8, 2, 0); }); });
      /* autos op de weg voor het plein */
      for (i = 0; i < 34; i++){ var xa = (rnd() - 0.5) * 320, heen = i % 2; if (Math.abs(xa) < 9) continue; [-0.7, 0.7].forEach(function(e){ punt([xa + e, 0.7, S3.WEG + (heen ? -1.8 : 1.8)], heen ? [1, 0.95, 0.8] : [1, 0.24, 0.16], 1.7, 2, 0); }); }
      if (KLEED) KLEED.buiten(punt, rnd);
      if (!kerst) return;
      /* lichtjes in de boom, de ster, en snoeren tussen de kraampjes */
      if (S3.boom){ var b3 = S3.boom, s3 = b3[2]; for (i = 0; i < 230; i++){ var f3 = i / 230, r2 = (5.75 - f3 * 5.4) * s3, a3 = i * 0.61; punt([b3[0] + Math.cos(a3) * r2, (2.1 + f3 * 15.6) * s3, b3[1] + Math.sin(a3) * r2], i % 4 ? [1, 0.84, 0.5] : KLR[i / 4 % 4 | 0], 0.75, 2, 0); } var top = [b3[0], 19.6 * s3, b3[1]]; punt(top, [1, 0.85, 0.5], 12 * s3, 2, 0); punt(top, WIT, 3.2 * s3, 2, 0); punt([b3[0], 7 * s3, b3[1]], [0.45, 0.32, 0.16], 26 * s3, 2, 0); }
      S3.kraam.forEach(function(q, n){ punt([q[0], 2.2, q[1] + 1.6], [1, 0.78, 0.45], 6, 2, 0); var v = S3.kraam[n + 1]; if (!v || Math.abs(v[0] - q[0]) > 9) return; for (j = 0; j <= 8; j++){ var f4 = j / 8; punt([lerp(q[0], v[0], f4), 4.7 - Math.sin(f4 * PI) * 0.9, lerp(q[1], v[1], f4) + 1.9], KLR[j % 4], 0.95, 2, 0); } });
      for (i = 0; i < 2400; i++) punt([(rnd() - 0.5) * 460, rnd() * 110, (rnd() - 0.4) * 400], WIT, 0.2 + rnd() * 0.32, 3);
    }
    if (opt && opt.om){ omgeving(opt.om, opt.plek); return { pos: pos, nor: nor, col: col, lpos: lpos, lcol: lcol, apos: apos, acol: acol, pt: pt, pc: pc, pp: pp }; }

    /* de lucht: een koepel, licht aan de horizon en donker bovenin */
    var HOR = [0.15, 0.17, 0.4], MIDL = [0.055, 0.075, 0.21], TOP = [0.02, 0.03, 0.1];
    for (i = 0; i < 24; i++){
      var s0 = i / 24 * 2 * PI, s1 = (i + 1) / 24 * 2 * PI, Rk = 1900, q0 = [Math.cos(s0) * Rk, 0, Math.sin(s0) * Rk], q1 = [Math.cos(s1) * Rk, 0, Math.sin(s1) * Rk];
      lucht([q0[0], -40, q0[2]], [q1[0], -40, q1[2]], [q1[0], 260, q1[2]], [q0[0], 260, q0[2]], HOR, MIDL);
      lucht([q0[0], 260, q0[2]], [q1[0], 260, q1[2]], [q1[0] * 0.5, 1300, q1[2] * 0.5], [q0[0] * 0.5, 1300, q0[2] * 0.5], MIDL, TOP);
      lucht([q0[0] * 0.5, 1300, q0[2] * 0.5], [q1[0] * 0.5, 1300, q1[2] * 0.5], [0, 1500, 0], [0, 1500, 0], TOP, TOP);
    }
    /* de grond buiten: sneeuw, een plein om het stadion en vier geveegde lanen met lantaarns */
    vlak([-1900, -0.3, -1900], [1900, -0.3, -1900], [1900, -0.3, 1900], [-1900, -0.3, 1900], kerst ? [0.2, 0.24, 0.42] : [0.07, 0.1, 0.22], 0.22, [0, 50, 0]);
    vlak([-240, -0.2, -210], [240, -0.2, -210], [240, -0.2, 210], [-240, -0.2, 210], kerst ? [0.36, 0.41, 0.62] : [0.16, 0.2, 0.36], 0.3, [0, 50, 0]);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(r){
      var van = (r[0] ? 104 : 86) - sh, tot = 520, br = 11;
      if (r[0]) vlak([r[0] * van, -0.12, -br], [r[0] * tot, -0.12, -br], [r[0] * tot, -0.12, br], [r[0] * van, -0.12, br], [0.11, 0.13, 0.26], 0.25, [0, 50, 0]);
      else vlak([-br, -0.12, r[1] * van], [br, -0.12, r[1] * van], [br, -0.12, r[1] * tot], [-br, -0.12, r[1] * tot], [0.11, 0.13, 0.26], 0.25, [0, 50, 0]);
      for (var n = 0; n < 16; n++){ var af = van + 12 + n * 26; [-1, 1].forEach(function(kt){ punt(r[0] ? [r[0] * af, 7, kt * (br + 2)] : [kt * (br + 2), 7, r[1] * af], [1, 0.84, 0.55], 5, 2, 0); }); }
    });
    vlak([-64, -0.05, -45], [64, -0.05, -45], [64, -0.05, 45], [-64, -0.05, 45], [0.07, 0.15, 0.42], 0.55, [0, 50, 0]);
    /* het veld: blauw, in een dambord van maaibanen, in het midden het lichtst */
    for (i = 0; i < 14; i++) for (j = 0; j < 8; j++){
      var x0 = -52.5 + i * 7.5, z0 = -34 + j * 8.5, ver = Math.hypot((x0 + 3.75) / 52.5, (z0 + 4.25) / 34), hl = ((i + j) % 2 ? 1 : 0.87) * (1.08 - 0.16 * ver);
      vlak([x0, 0, z0], [x0 + 7.5, 0, z0], [x0 + 7.5, 0, z0 + 8.5], [x0, 0, z0 + 8.5], [0.125 * hl, 0.306 * hl, 0.812 * hl], 0.8, [0, 50, 0]);
    }
    /* de lijnen */
    function streep(xa, za, xb, zb){
      var dx = xb - xa, dz = zb - za, l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.09, nz = dx / l * 0.09;
      vlak([xa - nx, 0.03, za - nz], [xb - nx, 0.03, zb - nz], [xb + nx, 0.03, zb + nz], [xa + nx, 0.03, za + nz], WIT, 1, [0, 50, 0]);
    }
    function kader(xa, za, xb, zb){ streep(xa, za, xb, za); streep(xb, za, xb, zb); streep(xb, zb, xa, zb); streep(xa, zb, xa, za); }
    kader(-52.5, -34, 52.5, 34); streep(0, -34, 0, 34);
    for (i = 0; i < 40; i++){ var a0 = i / 40 * 2 * PI, a1 = (i + 1) / 40 * 2 * PI; streep(Math.cos(a0) * 9.15, Math.sin(a0) * 9.15, Math.cos(a1) * 9.15, Math.sin(a1) * 9.15); }
    [-1, 1].forEach(function(s){
      kader(s * 52.5, -20.16, s * 36, 20.16); kader(s * 52.5, -9.16, s * 47, 9.16);
      for (i = 0; i < 14; i++){ var b0 = -0.92 + i / 14 * 1.84, b1 = -0.92 + (i + 1) / 14 * 1.84; streep(s * (41.5 - Math.cos(b0) * 9.15), Math.sin(b0) * 9.15, s * (41.5 - Math.cos(b1) * 9.15), Math.sin(b1) * 9.15); }
      /* het doel: palen, lat en een net van lijnen */
      var gx = s * 52.5, ax = s * 54.6, PAAL = [0.96, 0.96, 0.98];
      blok(gx, 0, -3.66, 0.07, 2.44, 0.07, PAAL, 1); blok(gx, 0, 3.66, 0.07, 2.44, 0.07, PAAL, 1); blok(gx, 2.44, 0, 0.07, 0.12, 3.73, PAAL, 1);
      var NET = [0.75, 0.8, 0.95];
      for (i = 0; i <= 12; i++){ var z = -3.66 + i * 0.61; lijn([ax, 0, z], [ax, 1.9, z], NET); lijn([ax, 1.9, z], [gx, 2.44, z], NET); }
      for (i = 0; i <= 4; i++){ var y = i * 0.475; lijn([ax, y, -3.66], [ax, y, 3.66], NET); lijn([gx, y * 1.28, -3.66], [ax, y, -3.66], NET); lijn([gx, y * 1.28, 3.66], [ax, y, 3.66], NET); }
      for (i = 1; i <= 3; i++){ var f = i / 4; lijn([lerp(gx, ax, f), lerp(2.44, 1.9, f), -3.66], [lerp(gx, ax, f), lerp(2.44, 1.9, f), 3.66], NET); }
    });

    /* de tribunes: twee ringen, rij voor rij; elk vak in de kleuren van de thuisclub */
    var RIJEN = [], rij;
    for (rij = 0; rij <= NV.r0; rij++) RIJEN.push({ d: 1 + rij * 1.55, y: 1.6 + rij * 0.86, ring: 0 });
    for (rij = 0; rij <= NV.r1; rij++) RIJEN.push({ d: 20.5 + rij * 1.5, y: 14 + rij * 1.32, ring: 1 });
    var R = RIJEN.map(function(q){ return ring(q.d); }), N = RING_N, MID = [0, 12, 0];
    function pk(q, y){ return [q[0], y, q[1]]; }
    /* staat er op dit stuk van de ring een tribune? Bij een klein stadion alleen langs de lange zijden */
    var R0 = ring(0);
    function heeft(i){ if (!NV.zij) return true; var a = R0[i], b = R0[(i + 1) % N]; return Math.abs(a[0]) <= 50.01 && Math.abs(b[0]) <= 50.01 && NV.zij.indexOf(a[1] < 0 ? 'n' : 'z') >= 0; }
    for (j = 0; j < RIJEN.length - 1; j++){
      if (RIJEN[j].ring !== RIJEN[j + 1].ring) continue;
      for (i = 0; i < N; i++){
        if (!heeft(i)) continue;
        var i2 = (i + 1) % N, vak = Math.floor(i / 4), trap = i % 4 === 0;
        var basis = trap ? [0.16, 0.19, 0.3] : ((vak + (RIJEN[j].ring ? 1 : 0)) % 3 === 0 ? B : A);
        var kleur = meng(basis, NACHT, trap ? 0 : 0.38 + (j % 2) * 0.1);
        vlak(pk(R[j][i], RIJEN[j].y), pk(R[j][i2], RIJEN[j].y), pk(R[j + 1][i2], RIJEN[j + 1].y), pk(R[j + 1][i], RIJEN[j + 1].y), kleur, 0.5, [0, 400, 0]);
        if (trap) continue;
        /* het publiek: stipjes op de stoelen, hier en daar een flits van een camera */
        for (var m = 0; m < 5; m++){
          var fa = rnd(), fb = rnd(), pa = v3(pk(R[j][i], RIJEN[j].y), pk(R[j][i2], RIJEN[j].y), fa), pb = v3(pk(R[j + 1][i], RIJEN[j + 1].y), pk(R[j + 1][i2], RIJEN[j + 1].y), fa), p = v3(pa, pb, fb), w = rnd();
          p[1] += 0.75;
          var kk = w < 0.3 ? A : w < 0.5 ? B : w < 0.62 ? [0.98, 0.96, 0.93] : w < 0.8 ? [0.93, 0.74, 0.6] : w < 0.9 ? [0.55, 0.36, 0.26] : [0.95, 0.4, 0.29];
          punt(p, meng(kk, NACHT, 0.12 + rnd() * 0.3), 0.95, 0);
          if (rnd() < 0.035) punt(p, WIT, 2.4, 1);
        }
      }
    }
    /* de muren: de voorrand, de wand tussen de ringen, de buitenkant met ramen, en het dak met een lichtrand */
    var W0 = ring(1), W1 = ring(18.05), W2 = ring(20.5), W3 = ring(dTop), W4 = ring(dW), W5 = ring(dW + 0.12), DK = ring(15), HB = H - 2;
    for (i = 0; i < N; i++){
      var k = (i + 1) % N, paneel = i % 2 ? meng(A, NACHT, 0.55) : [0.09, 0.13, 0.3];
      vlak(pk(W0[i], 0), pk(W0[k], 0), pk(W0[k], 1.6), pk(W0[i], 1.6), KRANT ? (i % 6 < 3 ? LA : i % 6 < 5 ? LB : GOUD) : i % 6 < 3 ? [0.93, 0.4, 0.29] : [0.96, 0.84, 0.29], KRANT ? 1 : 0.85, MID);
      if (!TWEE){
        /* een lage tribune zonder dak: de bovenrand, een rugwand in de clubkleur, de achterkant en de zijkant van een losse tribune */
        if (!heeft(i)) continue;
        var achter = [W4[i][0] * 3, 5, W4[i][1] * 3];
        vlak(pk(W3[i], yTop), pk(W3[k], yTop), pk(W4[k], yTop), pk(W4[i], yTop), [0.1, 0.12, 0.24], 0.2, [0, 400, 0]);
        vlak(pk(W4[i], yTop), pk(W4[k], yTop), pk(W4[k], H), pk(W4[i], H), i % 6 < 4 ? A : B, 0.8, MID);
        vlak(pk(W4[i], 0), pk(W4[k], 0), pk(W4[k], H), pk(W4[i], H), i % 2 ? [0.07, 0.1, 0.25] : [0.09, 0.125, 0.3], 0.3, achter);
        vlak(pk(W5[i], H - 1.2), pk(W5[k], H - 1.2), pk(W5[k], H), pk(W5[i], H), i % 6 < 4 ? A : B, 0.9, achter);
        if (i % 3 === 0) punt(pk(W5[i], 2.6), [1, 0.86, 0.6], 5, 2, 0);
        [[i, heeft((i + N - 1) % N)], [k, heeft(k)]].forEach(function(e){
          if (e[1]) return;
          var x = e[0], weg = [R[0][x][0] * 4, 3, R[0][x][1]], KANT = [0.1, 0.14, 0.32], jj;
          for (jj = 0; jj < RIJEN.length - 1; jj++) vlak(pk(R[jj][x], 0), pk(R[jj + 1][x], 0), pk(R[jj + 1][x], RIJEN[jj + 1].y), pk(R[jj][x], RIJEN[jj].y), KANT, 0.3, weg);
          vlak(pk(R[RIJEN.length - 1][x], 0), pk(W4[x], 0), pk(W4[x], H), pk(R[RIJEN.length - 1][x], yTop), KANT, 0.3, weg);
        });
        continue;
      }
      vlak(pk(W1[i], 11.06), pk(W1[k], 11.06), pk(W2[k], 11.4), pk(W2[i], 11.4), [0.12, 0.15, 0.3], 0.3, [0, 400, 0]);
      vlak(pk(W2[i], 11.4), pk(W2[k], 11.4), pk(W2[k], 14), pk(W2[i], 14), KRANT ? (i % 8 < 5 ? LA : i % 8 < 7 ? LB : GOUD) : i % 8 < 4 ? [0.08, 0.14, 0.4] : [0.98, 0.96, 0.93], KRANT ? 1 : 0.8, MID);
      vlak(pk(W3[i], yTop), pk(W3[k], yTop), pk(W4[k], yTop), pk(W4[i], yTop), [0.1, 0.12, 0.24], 0.2, [0, 400, 0]);
      /* de buitenkant: donkere panelen, onderin glas met warm licht, ramen, lichtlijsten in de clubkleur en bovenaan een lichtkroon */
      var buiten = [W4[i][0] * 3, 15, W4[i][1] * 3], uitw = eenh([W4[i][0] - Math.sign(W4[i][0]) * Math.min(Math.abs(W4[i][0]), 50), 0, W4[i][1] - Math.sign(W4[i][1]) * Math.min(Math.abs(W4[i][1]), 31)]);
      var op = function(q, y, d){ return [q[0] + uitw[0] * d, y, q[1] + uitw[2] * d]; };
      vlak(pk(W4[i], 0), pk(W4[k], 0), pk(W4[k], H), pk(W4[i], H), i % 2 ? [0.07, 0.1, 0.25] : [0.09, 0.125, 0.3], 0.3, buiten);
      vlak(op(W4[i], 0, 0.1), op(W4[k], 0, 0.1), op(W4[k], 4.4, 0.1), op(W4[i], 4.4, 0.1), i % 5 === 2 ? [1, 0.93, 0.75] : [1, 0.8, 0.5], 0.95, buiten);
      [[8, 10.4], [15, 17.4], [22, 24.4], [29, 31.4]].forEach(function(r, n){
        if (r[1] > H - 6 || (i * 7 + n * 3) % 4 === 0) return;
        var a = v3(op(W4[i], 0, 0.1), op(W4[k], 0, 0.1), 0.16), b = v3(op(W4[i], 0, 0.1), op(W4[k], 0, 0.1), 0.84), warm = (i * 5 + n) % 3 === 0;
        vlak([a[0], r[0], a[2]], [b[0], r[0], b[2]], [b[0], r[1], b[2]], [a[0], r[1], a[2]], warm ? [1, 0.86, 0.6] : [0.62, 0.72, 1], warm ? 0.85 : 0.6, buiten);
      });
      vlak(op(W4[i], H - 4, 0.4), op(W4[k], H - 4, 0.4), op(W4[k], H + 0.4, 0.4), op(W4[i], H + 0.4, 0.4), KRANT ? (i % 6 < 4 ? LA : LB) : i % 6 < 4 ? A : B, KRANT ? 1 : 0.9, buiten);
      /* diepte in de gevel: op elke naad een steunbeer die onderaan breder is, met de lichtlijst op de voorkant;
         boven de ingang een luifel, halverwege een omloop met een borstwering, en een dakrand die uitsteekt */
      var uitK = eenh([W4[k][0] - Math.sign(W4[k][0]) * Math.min(Math.abs(W4[k][0]), 50), 0, W4[k][1] - Math.sign(W4[k][1]) * Math.min(Math.abs(W4[k][1]), 31)]);
      var tn = eenh([W4[k][0] - W4[i][0], 0, W4[k][1] - W4[i][1]]), qi = W4[i];
      var zij = function(y, d, z2){ return [qi[0] + uitw[0] * d + tn[0] * z2, y, qi[1] + uitw[2] * d + tn[2] * z2]; };
      var Pi = function(y, d){ return [qi[0] + uitw[0] * d, y, qi[1] + uitw[2] * d]; }, Pk = function(y, d){ return [W4[k][0] + uitK[0] * d, y, W4[k][1] + uitK[2] * d]; };
      var BEER = [0.13, 0.17, 0.38], dv = function(y){ return 3.4 - 2 * y / HB; };
      [-1, 1].forEach(function(z2){ vlak(zij(0, 0, z2 * 0.6), zij(0, dv(0), z2 * 0.6), zij(HB, dv(HB), z2 * 0.6), zij(HB, 0, z2 * 0.6), z2 < 0 ? BEER : meng(BEER, NACHT, 0.35), 0.2, zij(10, 1, z2 * 40)); });
      vlak(zij(0, dv(0), -0.6), zij(0, dv(0), 0.6), zij(HB, dv(HB), 0.6), zij(HB, dv(HB), -0.6), meng(BEER, [1, 1, 1], 0.1), 0.3, buiten);
      vlak(zij(6.4, dv(6.4) + 0.06, -0.2), zij(6.4, dv(6.4) + 0.06, 0.2), zij(H - 4.6, dv(H - 4.6) + 0.06, 0.2), zij(H - 4.6, dv(H - 4.6) + 0.06, -0.2), A, 0.95, buiten);
      vlak(Pi(5.9, 0.1), Pk(5.9, 0.1), Pk(5.9, 5.2), Pi(5.9, 5.2), [0.62, 0.69, 0.88], 0.34, [0, 400, 0]);
      vlak(Pi(5.2, 0.1), Pk(5.2, 0.1), Pk(5.2, 5.2), Pi(5.2, 5.2), [1, 0.86, 0.6], 0.8, [0, -400, 0]);
      vlak(Pi(5.2, 5.2), Pk(5.2, 5.2), Pk(5.9, 5.2), Pi(5.9, 5.2), i % 6 < 4 ? A : B, 0.9, buiten);
      if (H > 34){
      vlak(Pi(19.4, 0.1), Pk(19.4, 0.1), Pk(19.4, 2.7), Pi(19.4, 2.7), [0.2, 0.24, 0.44], 0.3, [0, 400, 0]);
      vlak(Pi(19, 0.1), Pk(19, 0.1), Pk(19, 2.7), Pi(19, 2.7), [0.34, 0.38, 0.6], 0.5, [0, -400, 0]);
      vlak(Pi(19, 2.7), Pk(19, 2.7), Pk(20.5, 2.7), Pi(20.5, 2.7), [0.8, 0.83, 0.94], 0.42, buiten);
      }
      vlak(Pi(H + 0.5, 0.4), Pk(H + 0.5, 0.4), Pk(H + 0.5, 4.2), Pi(H + 0.5, 4.2), [0.74, 0.8, 0.95], 0.36, [0, 400, 0]);
      vlak(Pi(H - 0.1, 0.4), Pk(H - 0.1, 0.4), Pk(H - 0.1, 4.2), Pi(H - 0.1, 4.2), [1, 0.9, 0.7], 0.62, [0, -400, 0]);
      vlak(Pi(H - 0.1, 4.2), Pk(H - 0.1, 4.2), Pk(H + 0.5, 4.2), Pi(H + 0.5, 4.2), [1, 0.95, 0.82], 1, buiten);
      schijn(Pi(0.1, 0.2), Pk(0.1, 0.2), Pk(0.1, 15), Pi(0.1, 15), [0.2, 0.15, 0.08]);
      /* het dak: van de buitenmuur schuin naar binnen; boven ligt sneeuw, onder hangt het licht, met spanten erop */
      vlak(pk(W4[i], H + 0.4), pk(W4[k], H + 0.4), pk(DK[k], H - 4.5), pk(DK[i], H - 4.5), i % 2 ? [0.1, 0.27, 0.86] : [0.07, 0.2, 0.72], 0.62, [0, 400, 0]);
      var NK = prisma(i / N * 3), NK2 = prisma(i / N * 3 + 0.5);
      vlak(pk(W4[i], H - 0.5), pk(W4[k], H - 0.5), pk(W4[k], H + 1.5), pk(W4[i], H + 1.5), NK, 1, [W4[i][0] * 4, H, W4[i][1] * 4]);
      vlak(pk(DK[i], H - 4.5), pk(DK[k], H - 4.5), pk(DK[k], H - 3.5), pk(DK[i], H - 3.5), NK2, 1, MID);
      if (i % 3 === 0) punt(pk(W4[i], H + 1), NK, 16, 2, 0);
      vlak(pk(W4[i], H - 0.3), pk(W4[k], H - 0.3), pk(DK[k], H - 4.8), pk(DK[i], H - 4.8), [0.42, 0.48, 0.66], 0.55, [0, -400, 0]);
      vlak(pk(DK[i], H - 5.6), pk(DK[k], H - 5.6), pk(DK[k], H - 4.5), pk(DK[i], H - 4.5), [1, 0.93, 0.78], 1, MID);
      if (KRANT) vlak(pk(DK[i], H - 7.6), pk(DK[k], H - 7.6), pk(DK[k], H - 5.6), pk(DK[i], H - 5.6), i % 6 < 4 ? LA : LB, 1, MID);
      var SP = meng(NK, [0.16, 0.34, 0.92], 0.72), mh = function(q, r2, f){ return v3(pk(q, H + 0.55), pk(r2, H - 4.35), f); };
      lijn(pk(W4[i], H + 0.55), pk(DK[i], H - 4.35), SP); lijn(mh(W4[i], DK[i], 0.5), mh(W4[k], DK[k], 0.5), SP); lijn(pk(DK[i], H - 4.35), pk(DK[k], H - 4.35), SP);
      lijn(pk(W4[i], H + 0.55), mh(W4[k], DK[k], 0.5), SP);
      if (NIEUW || i % 2 === 0) punt(pk(DK[i], H - (KRANT ? 8 : 5.4)), [1, 0.96, 0.86], NIEUW ? 10 : 7.5, 2, 0);
    }
    /* vier poorten, aan elke kant een: een blok dat uit de gevel komt, met warm glas en een gouden latei */
    if (TWEE) [-1, 1].forEach(function(sz){
      blok(0, 0, sz * (86 - sh), 16, 13, 4, [0.1, 0.14, 0.32], 0.3); blok(0, 13, sz * (86 - sh), 17, 1.5, 4.8, [0.83, 0.66, 0.23], 0.85);
      vlak([-13.5, 0, sz * (90.06 - sh)], [13.5, 0, sz * (90.06 - sh)], [13.5, 10.5, sz * (90.06 - sh)], [-13.5, 10.5, sz * (90.06 - sh)], [1, 0.88, 0.62], 0.95, [0, 5, sz * 400]);
      [-9, -4.5, 0, 4.5, 9].forEach(function(x){ vlak([x - 0.25, 0, sz * (90.12 - sh)], [x + 0.25, 0, sz * (90.12 - sh)], [x + 0.25, 10.5, sz * (90.12 - sh)], [x - 0.25, 10.5, sz * (90.12 - sh)], [0.1, 0.14, 0.32], 0.3, [0, 5, sz * 400]); });
      schijn([-14, 0.12, sz * (90.2 - sh)], [14, 0.12, sz * (90.2 - sh)], [22, 0.12, sz * (122 - sh)], [-22, 0.12, sz * (122 - sh)], [0.3, 0.23, 0.12]);
      punt([0, 17.5, sz * (91 - sh)], [1, 0.9, 0.7], 20, 2, 0);
    });
    if (TWEE) [-1, 1].forEach(function(sx){
      blok(sx * (105 - sh), 0, 0, 4, 13, 13, [0.1, 0.14, 0.32], 0.3); blok(sx * (105 - sh), 13, 0, 4.8, 1.5, 14, [0.83, 0.66, 0.23], 0.85);
      vlak([sx * (109.06 - sh), 0, -11], [sx * (109.06 - sh), 0, 11], [sx * (109.06 - sh), 10.5, 11], [sx * (109.06 - sh), 10.5, -11], [1, 0.88, 0.62], 0.95, [sx * 400, 5, 0]);
      [-7, -3.5, 0, 3.5, 7].forEach(function(z){ vlak([sx * (109.12 - sh), 0, z - 0.25], [sx * (109.12 - sh), 0, z + 0.25], [sx * (109.12 - sh), 10.5, z + 0.25], [sx * (109.12 - sh), 10.5, z - 0.25], [0.1, 0.14, 0.32], 0.3, [sx * 400, 5, 0]); });
      schijn([sx * (109.2 - sh), 0.12, -11.5], [sx * (109.2 - sh), 0.12, 11.5], [sx * (140 - sh), 0.12, 18], [sx * (140 - sh), 0.12, -18], [0.3, 0.23, 0.12]);
      punt([sx * (110 - sh), 17.5, 0], [1, 0.9, 0.7], 20, 2, 0);
    });
    /* vier lichtmasten buiten de hoeken, voor het silhouet; een stadion met een dak maar zonder masten heeft alleen de lampen onder het dak */
    var MH = NV.mast, MX = 61 + dW, MZ = 43 + dW, MS = MH / 52;
    if (MH) [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function(h){
      var x = h[0] * MX, z = h[1] * MZ;
      blok(x, 0, z, 0.9, MH, 0.9, [0.2, 0.24, 0.4], 0.1); blok(x, MH, z, 3.4 * (0.5 + MS / 2), 4 * (0.5 + MS / 2), 1, [1, 0.97, 0.9], 1);
      punt([x, MH + 3, z], [1, 0.97, 0.88], 14 + 20 * MS, 2, 0);
    });
    /* niveau 6 en 7: in plaats van masten vier schijnwerpers op de hoeken van het dak, met hun bundels naar het veld */
    if (NIEUW) [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function(h){
      var top = [h[0] * (50 + dW * 0.72), H + 2.2, h[1] * (31 + dW * 0.72)], KL = [0.075, 0.08, 0.1];
      blok(top[0], H + 0.5, top[2], 2.6, 1.8, 2.6, [1, 0.97, 0.9], 1); punt([top[0], H + 3, top[2]], [1, 0.97, 0.88], 30, 2, 0);
      straal(top, [h[0] * 10 - 26, 0, h[1] * 6], [h[0] * 10 + 26, 0, h[1] * 6], KL); straal(top, [h[0] * 14, 0, h[1] * 8 - 22], [h[0] * 14, 0, h[1] * 8 + 22], KL);
    });
    /* twee grote schermen onder het dak, aan de korte kanten */
    if (TWEE) [-1, 1].forEach(function(s){
      var x = s * (84 - sh), y0 = yTop - 7.34, y1 = y0 + 8;
      vlak([x + s, y0 - 0.6, -13.6], [x + s, y0 - 0.6, 13.6], [x + s, y1 + 0.6, 13.6], [x + s, y1 + 0.6, -13.6], [0.05, 0.07, 0.16], 0.4, [0, 20, 0]);
      vlak([x, y0, -13], [x, y0, -4.4], [x, y1, -4.4], [x, y1, -13], A, 1, [0, 20, 0]);
      vlak([x, y0, -4.4], [x, y0, 4.4], [x, y1, 4.4], [x, y1, -4.4], [0.08, 0.12, 0.34], 1, [0, 20, 0]);
      vlak([x, y0, 4.4], [x, y0, 13], [x, y1, 13], [x, y1, 4.4], [0.98, 0.96, 0.93], 1, [0, 20, 0]);
      vlak([x - s * 0.05, y0 + 2.9, -3], [x - s * 0.05, y0 + 2.9, 3], [x - s * 0.05, y0 + 5.1, 3], [x - s * 0.05, y0 + 5.1, -3], [0.83, 0.66, 0.23], 1, [0, 20, 0]);
      punt([x - s * 2, y0 + 4, 0], [0.7, 0.8, 1], 26, 2, 0);
    });
    /* de bundels van de vier lichtmasten, naar het veld */
    if (MH) [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function(h){
      var top = [h[0] * MX, MH + 3, h[1] * MZ], KL = [0.075, 0.08, 0.1];
      straal(top, [h[0] * 10 - 26, 0, h[1] * 6], [h[0] * 10 + 26, 0, h[1] * 6], KL); straal(top, [h[0] * 14, 0, h[1] * 8 - 22], [h[0] * 14, 0, h[1] * 8 + 22], KL);
    });
    /* een kerstboom van lichtjes op het plein, met een ster */
    if (kerst) (function(){
      var tx = -78, tz = -150, n;
      for (n = 0; n < 300; n++){ var hh = n / 300 * 44, rr = (1 - hh / 46) * 14, ah = n * 0.61; punt([tx + Math.cos(ah) * rr, 1.5 + hh, tz + Math.sin(ah) * rr], n % 5 === 0 ? [0.95, 0.4, 0.29] : n % 3 === 0 ? [1, 1, 1] : [1, 0.82, 0.4], 3.2, 2, 0); }
      punt([tx, 48.5, tz], [1, 0.88, 0.45], 20, 2, 0); punt([tx, 48.5, tz], WIT, 7, 2, 0);
      punt([tx, 3, tz], [1, 0.8, 0.45], 60, 2, 0);
    })();
    /* het plein: lantaarns, en in de verte de lichtjes van de stad */
    for (i = 0; i < 56; i++){ var al = i / 56 * 2 * PI, rl = 118 + (i % 2) * 22; punt([Math.cos(al) * rl * 1.15, 6, Math.sin(al) * rl * 0.95], [1, 0.82, 0.5], 4.5, 2, 0); }
    /* de stad om het stadion: blokken met verlichte ramen, hoe verder weg hoe hoger, met een rood lampje op de hoogste */
    for (i = 0; i < 150; i++){
      var as = rnd() * 2 * PI, rs = 330 + rnd() * rnd() * 760, bx = Math.cos(as) * rs, bz = Math.sin(as) * rs;
      if (Math.abs(bx) < 26 || Math.abs(bz) < 26 || (bz > 205 && bz < 900)) continue;
      var bw = 9 + rnd() * 13, bd = 9 + rnd() * 13, bh = 12 + rnd() * rnd() * (40 + rs * 0.13), tint = rnd() * 0.05;
      blok(bx, 0, bz, bw, bh, bd, [0.1 + tint, 0.13 + tint, 0.28 + tint], 0.5);
      blok(bx, bh, bz, bw + 0.4, 0.7, bd + 0.4, [0.7, 0.76, 0.92], 0.4);
      var nw = 6 + Math.floor(bh * 0.5);
      for (j = 0; j < nw; j++){
        var zij = Math.floor(rnd() * 4), u = (rnd() - 0.5) * 1.7, hh2 = 3 + Math.floor(rnd() * (bh - 4) / 4) * 4, w3 = rnd();
        var wp = zij === 0 ? [bx + u * bw, hh2, bz - bd - 0.3] : zij === 1 ? [bx + u * bw, hh2, bz + bd + 0.3] : zij === 2 ? [bx - bw - 0.3, hh2, bz + u * bd] : [bx + bw + 0.3, hh2, bz + u * bd];
        punt(wp, w3 < 0.7 ? [1, 0.82, 0.5] : w3 < 0.9 ? [0.72, 0.84, 1] : [0.95, 0.45, 0.3], 4.2 + rnd() * 2.2, 2, 0);
      }
      if (bh > 55) punt([bx, bh + 3, bz], [1, 0.25, 0.2], 5, 1, rnd());
    }
    /* besneeuwde dennen langs de lanen en om het plein: twee kegels op een stam */
    function kegel(x, y, z, r, h, kleur, gloed){ for (var n = 0; n < 6; n++){ var a0 = n / 6 * 2 * PI, a1 = (n + 1) / 6 * 2 * PI, q0 = [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], q1 = [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], tp = [x, y + h, z]; vlak(q0, q1, tp, tp, kleur, gloed, [x + Math.cos((a0 + a1) / 2) * r * 9, y + h, z + Math.sin((a0 + a1) / 2) * r * 9]); } }
    function den(x, z, s){ blok(x, 0, z, 0.5 * s, 2.5 * s, 0.5 * s, [0.16, 0.12, 0.14], 0.2); kegel(x, 2 * s, z, 4.2 * s, 7 * s, [0.09, 0.2, 0.3], 0.3); kegel(x, 6 * s, z, 3 * s, 6.5 * s, kerst ? [0.78, 0.85, 0.97] : [0.11, 0.24, 0.36], kerst ? 0.42 : 0.3); }
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(r){ for (var n = 0; n < (r[1] > 0 ? 3 : 15); n++){ var af = 128 + n * 26; [-1, 1].forEach(function(kt){ var zz = kt * 22; den(r[0] ? r[0] * af : zz, r[0] ? zz : r[1] * af, 0.9 + rnd() * 0.7); }); } });
    for (i = 0; i < 110; i++){ var ad = rnd() * 2 * PI, rd = 235 + rnd() * 90, dx = Math.cos(ad) * rd * 1.1, dz = Math.sin(ad) * rd * 0.92; if (Math.abs(dx) > 34 && Math.abs(dz) > 34 && dz < 205) den(dx, dz, 0.8 + rnd() * 1.1); }
    /* koplampen en achterlichten op de lanen: het publiek komt eraan */
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(r){ for (var n = 0; n < 26; n++){ var af = 150 + rnd() * (r[1] > 0 ? 50 : 360), heen = n % 2, zij2 = (heen ? -4.5 : 4.5), kl2 = heen ? [1, 0.97, 0.85] : [1, 0.2, 0.15]; [-0.8, 0.8].forEach(function(o2){ punt(r[0] ? [r[0] * af, 0.8, zij2 + o2] : [zij2 + o2, 0.8, r[1] * af], kl2, 2.6, 2, 0); }); } });
    /* een kerstmarkt bij de boom: kraampjes met een rood-wit dak en warm licht, en een slinger van lampjes */
    if (kerst) for (i = 0; i < 12; i++){
      var am = i / 12 * 2 * PI, mx = -78 + Math.cos(am) * 34, mz = -150 + Math.sin(am) * 28;
      blok(mx, 0, mz, 3.2, 3, 2.6, [0.42, 0.27, 0.2], 0.45); blok(mx, 3, mz, 3.8, 0.9, 3.2, i % 2 ? [0.95, 0.4, 0.29] : [0.98, 0.96, 0.93], 0.7);
      punt([mx, 2.4, mz], [1, 0.8, 0.45], 14, 2, 0);
      for (j = 0; j < 5; j++){ var a3 = (i + j / 5) / 12 * 2 * PI; punt([-78 + Math.cos(a3) * 34, 5.4 - Math.sin(j / 5 * PI) * 1.2, -150 + Math.sin(a3) * 28], j % 2 ? [1, 0.85, 0.5] : [0.95, 0.4, 0.29], 2.2, 2, 0); }
    }
    /* een ijsbaan aan de andere kant van het plein, met een slinger eromheen */
    if (kerst) (function(){
      var ix = 96, iz = 158, n;
      for (n = 0; n < 16; n++){ var b0 = n / 16 * 2 * PI, b1 = (n + 1) / 16 * 2 * PI; vlak([ix, -0.08, iz], [ix + Math.cos(b0) * 40, -0.08, iz + Math.sin(b0) * 24], [ix + Math.cos(b1) * 40, -0.08, iz + Math.sin(b1) * 24], [ix, -0.08, iz], [0.62, 0.78, 0.98], 0.6, [ix, 50, iz]); }
      for (n = 0; n < 40; n++){ var b2 = n / 40 * 2 * PI; punt([ix + Math.cos(b2) * 42, 3.2, iz + Math.sin(b2) * 26], n % 2 ? [1, 0.85, 0.5] : [1, 1, 1], 3, 2, 0); }
      for (n = 0; n < 14; n++){ var b3 = rnd() * 2 * PI, rr3 = rnd(); punt([ix + Math.cos(b3) * 34 * rr3, 1.2, iz + Math.sin(b3) * 20 * rr3], n % 3 ? [0.95, 0.4, 0.29] : [0.99, 0.87, 0.3], 3.4, 2, 0); }
    })();
    /* (v749) het stadion ligt aan het water: een meer aan de noordkant, met de weerschijn van het neon en de stad erin */
    (function(){
      var z0 = 212, z1 = 1500, n;
      lucht([-1700, 0.7, z0], [1700, 0.7, z0], [1700, 0.7, z1], [-1700, 0.7, z1], [0.05, 0.13, 0.42], [0.04, 0.07, 0.24]);
      vlak([-1700, 0.75, z0 - 3], [1700, 0.75, z0 - 3], [1700, 0.75, z0], [-1700, 0.75, z0], [0.3, 0.36, 0.55], 0.5, [0, 400, 0]);
      for (n = 0; n < 34; n++){
        var x = (n - 16.5) * 11 + (rnd() - 0.5) * 8, br = 0.8 + rnd() * 1.6, ln = 90 + rnd() * 220, kw = meng(prisma(n / 34 * 3), [0.6, 0.8, 1], 0.45), st = 0.1 + rnd() * 0.1;
        schijn([x - br, 0.9, z0 + 2], [x + br, 0.9, z0 + 2], [x + br * 1.6, 0.9, z0 + ln], [x - br * 1.6, 0.9, z0 + ln], [kw[0] * st, kw[1] * st, kw[2] * st]);
      }
      for (n = 0; n < 60; n++){ var xo = (rnd() - 0.5) * 2600; punt([xo, 4 + rnd() * 30, z1 - 40 + rnd() * 30], rnd() < 0.7 ? [1, 0.82, 0.5] : [0.72, 0.84, 1], 5 + rnd() * 3, 2, 0); }
      for (n = 0; n < 40; n++){ punt([(n - 19.5) * 30, 2.4, z0 - 1.5], [0.75, 0.9, 1], 3.2, 2, 0); }
    })();
    /* zoeklichten van het plein de lucht in, en de maan */
    [[150, 120], [-150, 120], [-150, -120], [150, -120]].forEach(function(h, n){
      var voet = [h[0], 1, h[1]], ver = [h[0] * 1.9 + (n % 2 ? 60 : -60), 520, h[1] * 1.9], KZ = [0.11, 0.12, 0.17];
      straal(voet, [ver[0] - 34, ver[1], ver[2]], [ver[0] + 34, ver[1], ver[2]], KZ); straal(voet, [ver[0], ver[1], ver[2] - 34], [ver[0], ver[1], ver[2] + 34], KZ);
      punt(voet, [0.9, 0.95, 1], 16, 2, 0);
    });
    punt([-700, 620, -1050], [1, 0.97, 0.86], 260, 2, 0); punt([-700, 620, -1050], [1, 0.98, 0.92], 110, 2, 0); punt([-700, 620, -1050], [1, 1, 0.96], 70, 2, 0);
    /* sterren en sneeuw */
    for (i = 0; i < 500; i++){ var a2 = rnd() * 2 * PI, e2 = 0.08 + rnd() * 1.2; punt([Math.cos(a2) * Math.cos(e2) * 1500, Math.sin(e2) * 1500, Math.sin(a2) * Math.cos(e2) * 1500], [0.85, 0.9, 1], 1 + rnd() * 1.6, 4); }
    if (kerst) for (i = 0; i < 2200; i++) punt([(rnd() - 0.5) * 700, rnd() * 110, (rnd() - 0.5) * 700], WIT, 0.3 + rnd() * 0.3, 3);
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), lpos: new Float32Array(lpos), lcol: new Float32Array(lcol), apos: new Float32Array(apos), acol: new Float32Array(acol), pt: new Float32Array(pt), pc: new Float32Array(pc), pp: new Float32Array(pp) };
  }

  /* ---------- de vier doelpunten ---------- */
  /* Elk doelpunt is uitgeschreven naar het doel bij x = 52,5; kant -1 spiegelt het naar het andere doel.
     wie: de ploeg die scoort. bal en cam: sleutels met een tijd in seconden binnen het fragment.
     mannen: { k: 0 de scorende ploeg, 1 de andere; pad: [[t, [x, z]], ...]; spring: het moment van een sprong } */
  var CLIPS = [
    { wie: 0, kant: 1, raak: 1.5,
      cam: [[0, [63.5, 3.6, 7.5], [30, 1.2, -3]], [3, [61.5, 4.2, 6], [34, 1, -5]]],
      bal: [[0, [23.4, 0.22, -3]], [0.85, [27, 0.22, -2.2]], [1.15, [38, 2.7, 0.2]], [1.5, [53.3, 1.95, 2.7]], [1.9, [54.3, 0.3, 2.9]], [3, [54.3, 0.22, 2.9]]],
      mannen: [
        { k: 0, pad: [[0, [22.6, -3.2]], [0.85, [26.4, -2.4]], [1.6, [29, -3]], [3, [35, -13]]], spring: 2.1 },
        { k: 0, pad: [[0, [30, 9]], [3, [37, 6]]], spring: 2.3 }, { k: 0, pad: [[0, [38, -11]], [3, [42, -9]]] },
        { k: 1, pad: [[0, [33, -6]], [0.9, [30, -4]], [3, [31, -4]]] }, { k: 1, pad: [[0, [36, 3]], [3, [38, 2]]] }, { k: 1, pad: [[0, [41, -1.5]], [1, [40, -0.5]], [3, [42, 0]]] },
        { k: 1, keeper: 1, pad: [[0, [51.3, 0]], [1.1, [51.5, 0.4]], [1.55, [52, 2.1]], [3, [52, 2.2]]], spring: 1.25 }
      ] },
    { wie: 1, kant: -1, raak: 1.9,
      cam: [[0, [41, 1.5, 15], [44, 1.5, -18]], [1.5, [43, 1.7, 12], [47, 2.4, -1]], [3, [45.5, 1.8, 10.5], [52, 1.2, -2.5]]],
      bal: [[0, [44, 0.22, -30]], [0.5, [44.6, 0.22, -29.4]], [1, [45.6, 6.4, -15]], [1.5, [46.6, 2.75, -1.2]], [1.9, [53.2, 1.1, -2.5]], [2.3, [54.3, 0.25, -2.8]], [3, [54.3, 0.22, -2.8]]],
      mannen: [
        { k: 0, pad: [[0, [43.4, -30.6]], [0.5, [44.2, -29.8]], [3, [44.5, -27]]] },
        { k: 0, pad: [[0, [37, 4]], [1.5, [46.3, -1]], [1.9, [47.2, -1.4]], [3, [40.9, 3.4]]], spring: 1.3 },
        { k: 0, pad: [[0, [40, -6]], [1.5, [47, -5.5]], [3, [47, -5]]] },
        { k: 1, pad: [[0, [45, -4]], [1.5, [47.4, -2.6]], [3, [47.6, -2.4]]], spring: 1.33 }, { k: 1, pad: [[0, [44, 3]], [1.5, [48, 3.8]], [3, [48.6, 3.6]]] }, { k: 1, pad: [[0, [43, -24]], [0.5, [43.4, -27]], [3, [44, -26]]] },
        { k: 1, keeper: 1, pad: [[0, [51.6, 0.6]], [1.5, [51.8, 0]], [1.95, [52.2, -2.8]], [3, [52.2, -3.5]]], spring: 1.7 }
      ] },
    { wie: 0, kant: 1, raak: 2.55,
      cam: [[0, [12, 13, -36], [16, 0, 4]], [1.6, [30, 11, -31], [39, 0, 0]], [3, [41, 9, -26], [50, 0, -2]]],
      bal: [[0, [5, 0.22, 6]], [0.15, [6, 0.22, 5.8]], [0.9, [30, 0.22, 2]], [1.8, [43.5, 0.22, -1]], [2.2, [48, 0.22, -4.2]], [2.55, [53, 0.22, -1.8]], [2.8, [54.3, 0.22, -1.5]], [3, [54.3, 0.22, -1.5]]],
      mannen: [
        { k: 0, pad: [[0, [4.2, 6.3]], [3, [12, 6]]] },
        { k: 0, pad: [[0, [19, -0.5]], [0.9, [29.4, 1.8]], [1.8, [42.9, -1.2]], [2.2, [47.4, -4.4]], [2.5, [48.6, -5]], [3, [50, -13]]], spring: 2.75 },
        { k: 0, pad: [[0, [16, -16]], [3, [42, -14]]] },
        { k: 1, pad: [[0, [22, 8]], [1.8, [38, 3.4]], [3, [47, 1]]] }, { k: 1, pad: [[0, [17, -8]], [1.8, [36, -5.5]], [3, [46, -5]]] }, { k: 1, pad: [[0, [8, 9]], [3, [20, 8]]] },
        { k: 1, keeper: 1, pad: [[0, [50.5, 0]], [1.2, [48.5, -0.4]], [1.85, [45.2, -1.2]], [2.2, [46.2, -2.8]], [3, [46.6, -3]]] }
      ] },
    { wie: 1, kant: -1, raak: 2,
      cam: [[0, [14.5, 5.6, -8.5], [50, 1.4, 1.2]], [3, [18, 6.2, -7], [51, 1.6, 2]]],
      bal: [[0, [27, 0.22, -2]], [0.9, [27, 0.22, -2]], [1.3, [36.6, 3.5, -0.9]], [1.7, [46.5, 3.6, 1.6]], [2, [53.2, 2.2, 3.25]], [2.5, [54.3, 0.4, 3.4]], [3, [54.3, 0.22, 3.4]]],
      mannen: [
        { k: 0, pad: [[0, [24.2, -3.6]], [0.5, [24.6, -3.4]], [0.9, [26.5, -2.2]], [1.4, [28, -2]], [2.2, [28.5, -2]], [3, [25, 7]]], spring: 2.35 },
        { k: 0, pad: [[0, [27.6, -5]], [3, [28, -5]]] }, { k: 0, pad: [[0, [40, 6]], [1.5, [45, 5]], [3, [46, 5]]] },
        { k: 1, pad: [[0, [36.2, -2.1]], [3, [36.2, -2.1]]], spring: 1.08 }, { k: 1, pad: [[0, [36.2, -1.35]], [3, [36.2, -1.35]]], spring: 1.08 },
        { k: 1, pad: [[0, [36.2, -0.6]], [3, [36.2, -0.6]]], spring: 1.08 }, { k: 1, pad: [[0, [36.2, 0.15]], [3, [36.2, 0.15]]], spring: 1.08 },
        { k: 1, pad: [[0, [41, 5.4]], [1.5, [45.4, 4.4]], [3, [46.4, 4.4]]] },
        { k: 1, keeper: 1, pad: [[0, [51.6, -0.6]], [1.4, [51.7, -0.2]], [2, [52, 1.2]], [2.4, [51.9, 0.8]], [3, [51.8, 0.6]]], spring: 1.72 }
      ] }
  ];

  /* Het tempo van een fragment. De aanloop loopt zo snel dat de bal precies op de tweede tel (2 s) in het doel ligt;
     rond dat moment loopt het beeld vertraagd (0,4 keer), daarna weer gewoon. Geeft de tijd in het fragment bij een kloktijd. */
  function tempo(raak){
    var N = 180, tab = new Float32Array(N + 1), aanloop = (raak - 0.12) / 1.7, x = 0, i;
    for (i = 0; i <= N; i++){ tab[i] = x; var u = (i + 0.5) / N * CLIP, sn = lerp(aanloop, 0.4, zacht((u - 1.58) / 0.24)); sn = lerp(sn, 1, zacht((u - 2.18) / 0.24)); x += sn * CLIP / N; }
    var bij = raak - tab[Math.round(2 / CLIP * N)];
    return function(u){ var f = klem(u / CLIP, 0, 1) * N, k = Math.min(N - 1, Math.floor(f)); return Math.max(0, lerp(tab[k], tab[k + 1], f - k) + bij); };
  }
  CLIPS.forEach(function(c){ c.tempo = tempo(c.raak); c.camOog = c.cam.map(function(x){ return [x[0], x[1]]; }); c.camDoel = c.cam.map(function(x){ return [x[0], x[2]]; }); });

  /* ---------- de camera buiten de doelpunten ---------- */
  function buiten(t){
    var f = zacht(t / T_DUIK) * 0.82 + t / T_DUIK * 0.18, a = lerp(3.5, 5.25, f), r = lerp(330, 240, f), h = lerp(140, 80, f);
    return { oog: [Math.cos(a) * r, h, Math.sin(a) * r * 0.86], doel: [0, lerp(24, 16, f), 0] };
  }
  var E = buiten(T_DUIK);
  /* (v749) de duik komt over het dak achter het doel naar binnen en eindigt precies op de camera van het eerste doelpunt:
     geen snede meer tussen de vlucht en het eerste doelpunt */
  var DUIK = { oog: [[T_DUIK - 1, buiten(T_DUIK - 1).oog], [T_DUIK, E.oog], [6.4, [150, 66, -90]], [7.4, [128, 54, -18]], [8.0, [98, 49, 4]], [8.3, [78, 41, 7]], [8.8, [67, 13, 7.6]], [T_CLIPS, [63.5, 3.6, 7.5]], [T_CLIPS + 1, [62.8, 3.8, 7]]],
               doel: [[T_DUIK - 1, [0, 15, 0]], [T_DUIK, E.doel], [6.4, [10, 8, 0]], [7.4, [20, 4, 0]], [8.0, [26, 2.6, -1]], [8.3, [28, 2, -2]], [8.8, [30, 1.4, -3]], [T_CLIPS, [30, 1.2, -3]], [T_CLIPS + 1, [31.3, 1.1, -3.7]]] };
  /* de duik van de korte intro eindigt waar het slot begint: laag bij de middenstip, zonder sprong in het beeld */
  var DUIKK = { oog: [[T_DUIK - 1, buiten(T_DUIK - 1).oog], [T_DUIK, E.oog], [6.6, [40, 64, -104]], [7.7, [10, 30, -52]], [8.6, [-2, 10, -24]], [T_CLIPS, [Math.cos(-1.9) * 15, 3.2, Math.sin(-1.9) * 15]], [T_CLIPS + 1, [Math.cos(-1.9) * 15, 3.2, Math.sin(-1.9) * 15]]],
                doel: [[T_DUIK - 1, [0, 15, 0]], [T_DUIK, E.doel], [6.6, [0, 5, 0]], [7.7, [0, 4, 0]], [8.6, [0, 3, 0]], [T_CLIPS, [0, 2.4, 0]], [T_CLIPS + 1, [0, 2.4, 0]]] };
  function slot(t, a0){
    var f = zacht((t - T_SLOT) / (DUUR - T_SLOT)), a = lerp(a0 || -1.9, 0.35, f), r = lerp(15, 96, f * f), h = lerp(3.2, 64, f * f * 0.8 + f * 0.2);
    return { oog: [Math.cos(a) * r, h, Math.sin(a) * r], doel: [0, lerp(2.4, 6, f), 0] };
  }

  /* met de opstellingen op het veld: in een spiraal omhoog tot hoog boven de zijlijn, thuis links en uit rechts,
     zoals het paneel met de opstellingen waar de herhaling mee begint */
  function slotOpst(t, asp, a0){
    /* zo hoog dat het hele veld in beeld past, ook in een bijna vierkant beeld */
    var top = Math.sqrt(Math.pow(klem(57 / (0.423 * asp), 72, 128), 2) - 30 * 30);
    var f = zacht((t - T_SLOT) / 3.6), a = lerp(a0 || -1.9, PI / 2, f), r = lerp(15, 30, f), h = lerp(3.2, top, f * f * 0.7 + f * 0.3) - 4 * zacht((t - T_SLOT - 4.1) / 1.3);
    /* een staand beeld (telefoon): het veld komt rechtop te staan, thuis onderaan en uit bovenaan, zodat beide elftallen
       in beeld passen. De camera draait naar de korte kant en klimt tot hoog boven de achterlijn */
    if (asp < 0.9){
      var ver = klem(41 / (0.423 * asp), 150, 215), a2 = lerp(a0 || -1.9, (a0 || -1.9) > 0 ? PI : -PI, f);
      return { oog: [Math.cos(a2) * lerp(15, 16, f), lerp(3.2, Math.sqrt(ver * ver - 256), f * f * 0.7 + f * 0.3) - 4 * zacht((t - T_SLOT - 4.1) / 1.3), Math.sin(a2) * lerp(15, 16, f)], doel: [lerp(0, 2, f), lerp(2.4, 0, f), 0] };
    }
    return { oog: [Math.cos(a) * r, h, Math.sin(a) * r], doel: [0, lerp(2.4, 0, f), lerp(0, -2.2, f)] }; /* het veld iets lager in beeld: de bovenste spelers staan vrij onder de balk */
  }

  /* ---------- tekenen met WebGL ---------- */
  var VS_VLAK = 'attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 m;uniform vec3 oog;varying vec4 k;varying float mist;' +
    'void main(){gl_Position=m*vec4(p,1.);float l=.34+.5*max(dot(n,normalize(vec3(.25,.9,.3))),0.)+.16*max(dot(n,normalize(vec3(-.5,.3,-.7))),0.);k=vec4(mix(c.rgb*l*.55,c.rgb,min(c.a,1.)),1.);mist=c.a>1.5?0.:1.-exp(-distance(p,oog)*.0019);}';
  var FS_VLAK = 'precision mediump float;varying vec4 k;varying float mist;uniform float licht;uniform vec3 mk;void main(){gl_FragColor=vec4(mix(k.rgb*licht,mk,mist),1.);}';
  /* stipjes: 0 publiek, 1 cameraflits, 2 lamp (zachte gloed), 3 sneeuw, 4 ster */
  var VS_PUNT = 'attribute vec3 p;attribute vec4 c;attribute vec3 q;uniform mat4 m;uniform float tijd;uniform float hoog;uniform float flits;uniform float dz;uniform vec3 oog;varying vec4 k;varying float srt;' + /* dz 1: een lamp telt zijn halve maat dichterbij, zodat het dak eronder zijn gloed niet afsnijdt */
    'void main(){vec3 w=p;if(q.y>2.5&&q.y<3.5){w.y=mod(p.y-tijd*(5.+q.z*4.),110.);w.x+=sin(tijd*.7+q.z*40.)*2.+oog.x*.0;}' +
    'gl_Position=m*vec4(w,1.);float a=1.;if(q.y>.5&&q.y<1.5){a=pow(max(sin(tijd*(2.2+q.z*3.)+q.z*90.),0.),60.-50.*flits);}if(q.y>3.5){a=.55+.45*sin(tijd*1.5+q.z*60.);}' +
    'if(q.y>2.5&&q.y<3.5)a=.3+.7*smoothstep(6.,40.,gl_Position.w);if(q.y>1.5&&q.y<2.5){float d=gl_Position.w,e=d-min(min(q.x*.6,2.6)*dz,d*.3);a=.9*smoothstep(6.,20.,d);gl_Position.z=(gl_Position.z-(d-e))/e*d;}srt=q.y;k=vec4(c.rgb,a);gl_PointSize=q.y>3.5?q.x*hoog/700.:q.y>2.5?clamp(q.x*hoog*1.3/gl_Position.w,1.,hoog*.008):clamp(q.x*hoog*1.3/gl_Position.w,1.,hoog*.5);}';
  var FS_PUNT = 'precision mediump float;varying vec4 k;varying float srt;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;if(r>1.)discard;float a=srt>1.5&&srt<2.5?pow(1.-r,2.2):srt>.5&&srt<1.5?pow(1.-r,1.5):1.-smoothstep(srt>2.5?.15:.6,1.,r);gl_FragColor=vec4(k.rgb,k.a*a);}';
  var VS_BORD = 'attribute vec3 p;attribute vec2 uv;attribute vec4 c;uniform mat4 m;varying vec2 t;varying vec4 k;void main(){gl_Position=m*vec4(p,1.);t=uv;k=c;}';
  var FS_BORD = 'precision mediump float;varying vec2 t;varying vec4 k;uniform sampler2D s;void main(){vec4 x=texture2D(s,t);gl_FragColor=vec4(x.rgb*k.rgb,x.a*k.a);if(gl_FragColor.a<.02)discard;}';

  /* een browser staat maar een paar WebGL-beelden tegelijk toe: het proefbeeld gaat meteen weer weg en het antwoord blijft bewaard */
  function laatLos(gl){ try { var x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e){} }
  var kanHet = null;
  function kan(){
    if (kanHet === null){ try { var c = document.createElement('canvas'), g = c.getContext('webgl') || c.getContext('experimental-webgl'); kanHet = !!g; laatLos(g); } catch (e){ kanHet = false; } }
    return kanHet;
  }

  /* ---------- de nieuwe weg: het stadion van clubbaas-3d.js op een winteravond ---------- */
  /* CB3D bouwt het stadion, de ingang, het plein, de schaduwkaart, het publiek, de doelen met hun net en de bal. Hier komt er een avond
     overheen (avond), met lampen, sneeuw, een kerstboom en kraampjes. Lukt dat niet, dan tekent de oude weg verder (bouw en P1). */
  /* (Lentebeker) een ander jaargetijde: o.kleed in speel(), of deel.kleed(k) voor wie alleen het stadion wil (de huldiging). Alles wat er dan anders is,
     staat in dat object (clubbaas-lente-intro.js): mist, shader, puntVs, puntFs, binnen, buiten, lucht, huis, boompje, lampje, plein, boom, bord,
     duur, camera, beker en punten. Zonder kleed verandert er niets */
  var KLEED = null, HNK = [0.135, 0.185, 0.43], HN = HNK;
  function zetKleed(k){ KLEED = k || null; HN = KLEED ? KLEED.mist : HNK; }
  var KRIMP = 50.5 / 52.5;
  /* de camera buiten per niveau: hoe ver weg hij eindigt */
  var VER = [0, 104, 112, 126, 138, 148, 158, 166];
  /* de shaders van clubbaas-3d.js rekenen overdag. Hun uitkomst blijft bewaard in KL (en de schaduw in SC); daarna volgt de avond.
     mt: de maat van de tribune, la en lk: zes lampen op het plein */
  var AVOND = 'uniform float pl;uniform float po;uniform float snw;uniform vec2 mt;uniform vec4 la[6];uniform vec3 lk[6];vec4 KL;float SC=1.;' +
    'vec3 lamp(vec3 w,vec3 n){vec3 s=vec3(0.);for(int i=0;i<6;i++){vec3 d=la[i].xyz-w;float a=length(d);s+=lk[i]*(.3+.7*max(dot(n,d)/a,0.))/(1.+a*a/(la[i].w*la[i].w));}return s/(1.+.45*s);}' +
    'float rd(vec2 p){return length(max(abs(p)-vec2(52.5,34.),0.));}';
  /* weg: wat even niet in beeld hoort, lost op. bo: de grote schermen (tijdens de doelpunten), zo: de clubnaam op de lange tribune en het
     naambord erboven (bij de affiche en de opstellingen, waar ze half achter de balk zouden steken) */
  var WEGS = 'uniform vec4 bo;uniform vec2 zo;uniform float bw;uniform float zw;float wg(vec3 w){vec2 z=vec2(abs(w.x),abs(w.z));float a=abs(z.x-bo.x)<.85&&w.y>bo.z&&(z.y<bo.y&&w.y<bo.w||abs(z.y-.6*bo.y)<.3&&w.y<bo.w+.65)?bw:0.;return w.z<-37.&&z.x<34.&&w.y>zo.x&&w.y<zo.y?max(a,zw):a;}';
  var MAINS = {
    vlak: WEGS + 'uniform sampler2D kr;uniform float sr;void main(){if(fract(52.983*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))<wg(w))discard;dagM();vec3 n=normalize(vn);float d=rd(w.xz);' +
      /* de bolle dakrand van niveau 7 (sr): een doorlopende ronding over de naden van de vakken, en sneeuw die er in lobben overheen hangt.
         rk: hoe ver we op die rand zijn, hs: de hoogte boven de onderkant van de sneeuw */
      'float rk=0.,hs=0.;if(sr>0.&&w.y>18.&&d>mt.x-2.&&d<mt.x+7.&&n.y>.05&&(n.y<.75||w.y>21.2)){vec2 o=max(abs(w.xz)-vec2(52.5,34.),0.)*sign(w.xz);o/=max(length(o),.001);float e=smoothstep(19.,24.,w.y);rk=smoothstep(18.,19.4,w.y);n=normalize(mix(n,vec3(o.x*(1.02-e),.16+e,o.y*(1.02-e)),rk));' +
      'hs=w.y-20.35-.3*sin(w.x*.9+2.*sin(w.z*.33))-.3*sin(w.z*1.07+1.7*sin(w.x*.41))-.13*sin((w.x+w.z)*2.3);}' +
      'float z=max(dot(n,zon),0.)*SC,bi=(1.-smoothstep(mt.x-.35,mt.x-.1,d))*(n.y<-.3?1.:1.-smoothstep(mt.y,mt.y+1.,w.y));' +
      'float warm=k.r>.96&&k.g>.8&&k.b>.5&&k.b<.66&&st>.05?1.:0.,em=max(smoothstep(.24,.62,st),warm);' +
      /* binnen: het licht komt van boven en van alle kanten */
      'vec3 ci=k.rgb*(.36+.46*max(n.y,0.)+.16*abs(n.x)+.2*max(-n.y,0.))*(.42+.58*k.a)*vec3(.95,.98,1.12);ci=mix(ci,k.rgb*1.04,em);' +
      /* buiten: maanlicht met schaduw, lampen, en sneeuw op alles wat omhoog kijkt */
      'float ko=texture2D(kr,w.xz*.06).r,sn=snw*(rk>0.?smoothstep(-.1,.1,hs):smoothstep(.42,.72,n.y+(ko-.5)*.55))*(1.-em);float kf=texture2D(kr,w.xz*.23).r;vec3 b=mix(k.rgb,vec3(.93,.96,1.)*(.74+.2*kf+.18*ko)*mix(1.,.86+.14*smoothstep(0.,2.6,d-mt.x+9.),step(9.,w.y))*(rk>0.?mix(.66,1.,smoothstep(0.,1.1,hs)):1.),sn);b*=1.-.45*snw*rk*(1.-sn)*smoothstep(-1.3,-.1,hs);' +
      'vec3 l=vec3(.25,.29,.46)*(.72+.28*n.y)*(.45+.55*k.a)+vec3(.36,.41,.57)*z+lamp(w,n);l+=vec3(1.,.8,.72)*(.16+.75*exp(-max(w.y-2.,0.)*.085))*(1.-abs(n.y))*step(d,mt.x+7.)*step(mt.x-.1,d);vec3 cb=b*l;' +
      /* ramen: de meeste zijn verlicht, elk een beetje anders */
      'if(st<-.5&&k.b>.75&&k.r<.5){vec2 v=vec2(abs(n.z)>abs(n.x)?w.x:w.z,w.y);vec2 g=floor(v/vec2(2.6,3.1));float h=fract(sin(dot(g,vec2(12.99,78.23)))*4375.5),f=fract(v.y/3.1);' +
      'cb=mix(cb*.55+vec3(.03,.05,.13),mix(vec3(.93,.52,.24),vec3(1.,.82,.53),h)*(.62+.42*f),step(.3,h)*(.72+.28*h)*(1.-abs(n.y)));}' +
      'cb=mix(cb,k.rgb*mix(.92,1.06,warm),em);cb=mix(cb,HNs,mist);gl_FragColor=vec4(mix(cb,ci,bi)*pl*po,1.);}',
    grond: 'void main(){dagM();vec3 c=texture2D(s,t).rgb;float d=rd(q),ko=texture2D(kr,q*.045).r,kf=texture2D(kr,q*.31).r,m=snw*smoothstep(.46,.74,min(c.r,c.b)+(ko-.5)*.9);' +
      /* zonder sneeuw: donker gras met banen, een plein van tegels en asfalt */
      'if(snw<.5){float gr=smoothstep(.1,.2,c.b-c.r)*smoothstep(.62,.7,c.g),as=smoothstep(.1,.2,c.b-c.r)*(1.-smoothstep(.62,.7,c.g));vec2 g=abs(fract(q/2.4)-.5);float vg=smoothstep(.455,.485,max(g.x,g.y))*(1.-smoothstep(60.,130.,length(q-vec2(0.,60.)))),h=fract(sin(dot(floor(q/2.4),vec2(12.99,78.23)))*4375.5);' +
      'vec3 pl2=c*vec3(.66,.6,.66)*(.9+.16*h)*(1.-.3*vg),gs=vec3(.11,.235,.47)*(.72+.5*ko+.3*kf)*(.93+.14*step(.5,fract((q.x+q.y*.35)/9.)));c=mix(mix(pl2,gs,gr),c*.42,as);}' +
      'c=mix(c*vec3(.72,.78,.98),vec3(.88,.93,1.)*(.9+.2*kf),m*.9);vec3 l=vec3(.23,.27,.44)+vec3(.33,.38,.52)*SC+lamp(vec3(q.x,0.,q.y),vec3(0.,1.,0.));c=mix(c*l,HNs,mist);' +
      'if(d<2.75)c=vec3(.115,.27,.73)*(.8+.27*texture2D(kr,q/2.1).r+.13*ko);else if(kn(q.x)>0.)c=mix(vec3(.10,.23,.62),vec3(.045,.075,.24),smoothstep(2.75,11.,d));gl_FragColor=vec4(c*pl*po,1.);}',
    veld: 'void main(){dagM();vec2 a=q/vec2(74.,52.);gl_FragColor=vec4(KL.rgb*(1.12-.5*dot(a,a))*pl,1.);}',
    publ: 'uniform float dk;varying float dv;void main(){dagM();vec3 c=KL.rgb*pl*po*(1.-dk*smoothstep(22.,75.,dv));if(f>5.)c=mix(c,vec3(1.),smoothstep(mix(1.,.55,gz),mix(.6,.05,gz),length(gl_PointCoord*2.-1.)));gl_FragColor=vec4(c,1.);}',
    lucht: 'void main(){float h=y-hy;vec3 c=mix(HNs,vec3(.055,.085,.25),smoothstep(0.,.26,h));c=mix(c,vec3(.022,.034,.115),smoothstep(.16,.62,h));gl_FragColor=vec4(c+vec3(.17,.06,.03)*smoothstep(0.,.07,h)*exp(-h*7.),1.);}'
  };
  function avond(naam, fs){
    if (naam === 'tekst') return WEGS + 'varying vec3 wq;' + fs.replace('x.a);}', 'x.a*(1.-wg(wq)));}');
    if (!MAINS[naam]) return fs;
    /* het publiek dichtbij: een lach, een open mond, een rondje van verbazing, of dichtgeknepen ogen */
    if (naam === 'publ') fs = fs.replace('float o=smoothstep(.022,.012,dot(e,e));', 'float v=floor(fract(f*13.7)*4.);float o=v>2.5?smoothstep(.055,.025,abs(length(e+vec2(0.,-.06))-.1))*step(e.y,.05):smoothstep(.022,.012,dot(e,e));')
      .replace('float mo=', 'float mo=v>.5&&v<1.5?smoothstep(.24,.2,length(b))*step(.02,b.y):v>1.5&&v<2.5?smoothstep(.12,.085,length(b-vec2(0.,.15))):');
    return AVOND + fs.replace('void main()', 'void dagM()').replace(/gl_FragColor/g, 'KL').replace(/,mist\)/g, ',0.)').replace(/([?:,])sch\(\)/g, naam === 'veld' ? '$1(.8+.2*sch())' : '$1(SC=sch())') + (KLEED ? KLEED.shader(naam, MAINS[naam]) : MAINS[naam]).replace(/HNs/g, 'vec3(' + HN.join(',') + ')');
  }
  /* hier en daar in het publiek flitst een camera; na een doelpunt vaker */
  function flitsVs(vs){ return 'uniform float fl;uniform float zw;varying float dv;' + vs.replace('k=c;', 'dv=gl_Position.w;k=vec4(max(mix(vec3(dot(c.rgb,vec3(.3,.59,.11))),c.rgb,1.3),0.),c.a);f=fract(fa);if(fract(fa*91.7+floor(tijd*7.+fa*9.)*.6180)>.9985-.012*fl)f+=10.;').replace('f=fa;float g', 'float g').replace('*(1.-kn(p.x))', '*(1.-kn(p.x))*(fa>1.5?zw:1.)'); }
  function tekstVs(vs){ return 'varying vec3 wq;' + vs.replace('t=uv;', 't=uv;wq=p;'); }

  /* D: CB3D.deel. Geeft stappen om in stukjes te bouwen en daarna teken() */
  function maakNieuw(D, cv, opt){
    var X = D.maakGl(cv), gl, T, G, M, plek3 = null, rnd2 = reeks(77), set = {}, muntB, balB, atlas = null, ag, atT = null, vuil = false, laatst = 0, open = 0, rot = null, oudB = null, netS = 0, deuk = {}, LA = new Float32Array(24), LK = new Float32Array(18), P1, BO = [999, 0, 0, 0], ZO = [999, 999];
    if (!X) return null; gl = X.gl;
    var maakP = X.prog; X.prog = function(naam, vs, fs){ return maakP(naam, vs && naam === 'publ' ? flitsVs(vs) : vs && naam === 'tekst' ? tekstVs(vs) : vs, fs && avond(naam, fs)); };
    /* wat de Kerstbeker op het plein zet: een boom met ballen en een rij kraampjes; de schaduwkaart neemt ze mee */
    function spullen(h, m, Z0, PL, WEG, bomen){
      plek3 = { Z0: Z0, PL: PL, WEG: WEG, boom: null, kraam: [], M: m }; if (KLEED) return KLEED.plein(h, m, PL, WEG, bomen); if (!opt.kerst) return;
      var n = m.niv, sm = opt.smal, tx = sm ? (n < 3 ? 10 : 18.5) : n < 3 ? 21 : 36, tz = WEG - (sm ? 11 : 14.5), s = n < 3 ? 0.62 : sm ? 0.86 : 1, i, GROEN = hex('#2C5A9E'), GOUD = hex('#EA9836'), ROOM = hex('#FBF6F1'), KOR = hex('#F26749'), INKT = hex('#14224C'), W = hex('#FFD694');
      plek3.boom = [tx, tz, s]; h.buis([tx, 0, tz], [tx, 2.4 * s, tz], 0.9 * s, hex('#7A6482'), 0, 0.7 * s, 8); h.buis([tx, 0, tz], [tx, 1.1 * s, tz], 2 * s, KOR, 0, 2.3 * s, 14, true);
      for (i = 0; i < 6; i++) h.buis([tx, (1.9 + i * 2.55) * s, tz], [tx, (6.3 + i * 2.62) * s, tz], (5.8 - i * 0.86) * s, i % 2 ? maalK(GROEN, 1.12) : GROEN, 0, 0.12 * s, 16);
      for (i = 0; i < 34; i++){ var f = i / 34, y = (2.5 + f * 13.4) * s, r = (5.55 - f * 5.05) * s, a = i * 2.4; h.bol(tx + Math.cos(a) * r, y, tz + Math.sin(a) * r, 0.36 * s, 0.36 * s, 0.36 * s, [KOR, GOUD, ROOM][i % 3], 0, 0.5); }
      h.bol(tx, 19.6 * s, tz, 0.7 * s, 0.7 * s, 0.7 * s, W, 0, 1); bomen.push([tx, tz, 7 * s]);
      var rij = sm ? (n < 3 ? [[-8.5, 0], [-15, 1]] : [[-12.5, 0], [-19, 1], [-25.5, 0], [-32, 1]]) : n < 3 ? [[-14, 0], [-20.5, 1]] : [[-13, 0], [-19.5, 1], [-26, 0], [-32.5, 1], [14.5, 0], [21, 1]];
      rij.forEach(function(q){ var x = q[0], z = WEG - 10.5 - (Math.abs(x) > 24 ? 1.5 : 0); plek3.kraam.push([x, z]); h.op3(x, z, x < 0 ? 0.12 : -0.12, function(){
        h.blok(0, 0, -0.2, 2.5, 1.05, 1.5, hex('#7A6482')); h.vlak([-2.3, 1.05, -1.55], [2.3, 1.05, -1.55], [2.3, 2.7, -1.55], [-2.3, 2.7, -1.55], W, [0, 0, 1], 0.8, 1); h.vlak([-2.5, 0, -1.72], [2.5, 0, -1.72], [2.5, 2.7, -1.72], [-2.5, 2.7, -1.72], hex('#7A6482'), [0, 0, -1]); h.blok(0, 1.05, 1.1, 2.7, 0.12, 0.4, GOUD);
        [-2.35, 2.35].forEach(function(t){ h.blok(t, 0, 1.25, 0.09, 2.75, 0.09, INKT); }); h.pers([[-2.95, 2.7], [2.95, 2.7], [0, 4.1]], -2, 1.75, q[1] ? KOR : ROOM, 0);
        for (var j = 0; j < 8; j++) h.vlak([-2.88 + j * 0.72, 2.75, 1.78], [-2.16 + j * 0.72, 2.75, 1.78], [-2.16 + j * 0.72, 2.3, 2.35], [-2.88 + j * 0.72, 2.3, 2.35], j % 2 ? ROOM : KOR, [0, 0.6, 1], 0.3, 1);
        for (j = 0; j < 5; j++) h.bol(-1.7 + j * 0.85, 1.42, 1, 0.2, 0.24, 0.2, [KOR, GOUD, ROOM][j % 3], 0); }); });
    }
    function lamp(i, x, y, z, r, k, f){ LA.set([x, y, z, r], i * 4); if (opt.smal) f *= 0.42; /* de camera staat daar dicht op het plein */ LK.set([k[0] * f, k[1] * f, k[2] * f], i * 3); }
    function koop(g){ function b(d){ return X.buf(new Float32Array(d)); } return { pos: b(g.pos), nor: b(g.nor), col: b(g.col), n: g.pos.length / 3, lpos: b(g.lpos), lcol: b(g.lcol), lnor: b(new Float32Array(g.lpos.length).fill(0.577)), ln: g.lpos.length / 3, apos: b(g.apos), acol: b(g.acol), anor: b(new Float32Array(g.apos.length).fill(0.577)), an: g.apos.length / 3, pt: b(g.pt), pc: b(g.pc), pp: b(g.pp), pn: g.pt.length / 3, bl: KLEED ? g.pp.filter(function(x, i){ return i % 3 === 1 && x === 3; }).length : 0 }; }
    var stappen = [
      function(){ T = D.toneel(X); },
      function(){ muntB = D.munt(X); balB = X.buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])); X.prog('munt', D.VM, D.FM); X.prog('bal', D.VB, D.FB); },
      function(){
        var c = opt.thuis, maak = function(){ return D.bouw({ niv: opt.niv, k1: c.k1, k2: c.k2 || '#FBF6F1', naam: c.stadionNaam || c.naam, club: c.naam, logo: D.logo(c), stoelen: opt.stoelen ? c.stoelen : '', klein: true, extra: spullen, boom: KLEED && KLEED.boom }); };
        G = opt.doek ? window.CBW_DOEK.metDoek(c, maak, opt.doek) : maak();
        G.stappen.push(function(){
          /* een van de reclameborden is van de beker */
          if (KLEED) KLEED.bord(G.uit.tekstPlaat.getContext('2d'));
          var g = opt.kerst && G.uit.tekstPlaat.getContext('2d'); if (g){ g.fillStyle = '#EA9836'; g.fillRect(130, 384, 764, 128); g.fillStyle = '#14224C'; g.font = '700 92px Poppins, system-ui, sans-serif'; g.fillText('KERSTBEKER', 512, 454); }
          var U = G.uit, m = U.M, i, j;
          /* achter het doel aan de westkant (het tweede en vierde doelpunt) alleen het donkere bord: daar moeten de bal en het net tegen afsteken */
          for (i = 0; i < U.tp.length; i += 18) if (U.tp[i] < -53 && U.tp[i] > -54.2 && U.tp[i + 1] < 0.5 && Math.min(Math.abs(U.tp[i + 2]), Math.abs(U.tp[i + 5]), Math.abs((U.tp[i + 2] + U.tp[i + 5]) / 2)) < 9) for (j = i / 3 * 2 + 1; j < i / 3 * 2 + 12; j += 2) U.tu[j] = U.tu[j] - Math.floor(U.tu[j] * 8) / 8 + 1 / 8;
          /* tot niveau 4 ligt de clubnaam in de stoelen van de lange tribune en blijven die plekken leeg. Als de naam oplost (zw), komen daar mensen */
          if (m.niv < 5 && !(opt.doek && !opt.doek.doek.weg)) m.rijen.forEach(function(q, ri){ if (q.ring || !ri) return; for (var x = -27.5; x < 28; x += 0.96){ if (q.y < 3.6 && Math.abs(x) < 4 || Math.abs((x + 105) % 1.75) < 0.4 || rnd2() < 0.2) continue; var kl = maalK(rnd2() < 0.72 ? hex(c.k1) : hex(c.k2 || '#FBF6F1'), 0.84 + rnd2() * 0.2); U.ppos.push(x, q.y + 0.42, -34 - q.d - 0.62); U.pkl.push(Math.min(255, kl[0] * 255), Math.min(255, kl[1] * 255), Math.min(255, kl[2] * 255), 200); U.pfa.push(2 + rnd2()); } });
        }, function(){ M = G.uit.M; T.laad(G.uit); G = null;
          if (M.niv >= 4){ var sb = [5, 6.5, 8, 10][M.niv - 4], dd = M.dak.over + 1.4; var pt = M.dak.pt, i = 0, yb; while (i < pt.length - 2 && dd < pt[i + 1][0]) i++;
            /* de bovenkant van het scherm, zoals clubbaas-3d.js hem ophangt: vlak onder het dak, dat zelf heel blijft */
            yb = lerp(pt[i][1], pt[i + 1][1], (dd - pt[i][0]) / (pt[i + 1][0] - pt[i][0])) - M.dak.dik - (M.niv >= 7 ? 1.6 : 0.7); BO = [52.5 + dd, sb + 0.1, yb - sb * 0.84 - 0.1, yb + 0.03]; }
          ZO = M.niv >= 5 ? [999, 999] : [M.niv < 4 ? M.H + 0.06 : 999, 99];
        }, function(){
          var Z = plek3.PL, k = [1, 0.7, 0.4], b = plek3.boom, q = plek3.kraam; lamp(0, 0, 5, Z - 3, 17, k, 0.95); lamp(1, -7.5, 4.6, Z + 9, 8, k, 0.55); lamp(2, 7.5, 4.6, Z + 9, 8, k, 0.55);
          if (b){ lamp(3, b[0] - 3, 5, b[1] + 6, 10 * b[2], k, 0.5); lamp(4, (q[0][0] + q[1][0]) / 2, 2.4, q[0][1] + 3.4, 8.5, k, 0.85); if (q[2]) lamp(5, (q[2][0] + q[3][0]) / 2, 2.4, q[2][1] + 3.4, 8.5, k, 0.85); }
          set.buiten = koop(bouw('#204ECF', '#FBF6F1', { om: 'buiten', plek: plek3, kerst: opt.kerst, smal: opt.smal }));
          if (opt.beker) set.beker = koop(bouw('#204ECF', '#FBF6F1', { om: 'beker', plek: plek3, kerst: opt.kerst }));
        }, function(){ set.binnen = koop(bouw('#204ECF', '#FBF6F1', { om: 'binnen', plek: plek3, kerst: opt.kerst })); },
        function(){ /* de videokaart maakt een shader pas echt klaar bij het eerste beeld: dat gebeurt hier, achter de opening */
          var c = kijk([40, 9, 20], [0, 2, 0]), m = maal(persp(0.8, 1, 0.5, 4000), c.m); teken(m, { oog: [40, 9, 20], doel: [0, 2, 0], fov: 0.8 }, 64, 64, {}); munten(m, [40, 9, 20], [], null, 1); T.net(m, 1); gl.finish(); });
        stappen = stappen.concat(G.stappen); }
    ];
    /* de gezichtjes van de doelpunten: een plaat met 32 vakken van 256, zoals in de herhaling */
    function gezicht(i, svg, ring){
      if (!atlas){ atlas = document.createElement('canvas'); atlas.width = 2048; atlas.height = 1024; ag = atlas.getContext('2d'); }
      var x = (i % 8) * 256, y = Math.floor(i / 8) * 256; vuil = true; if (!svg) return;
      /* op een patroon: een vlak in de clubkleur achter ogen en mond. De ogen zijn daar wit, dus een lichte vlek zou ze laten wegvallen */
      /* een bijna zwart tenue: het gezicht krijgt iets van de kleur van zijn ring, anders lijken twee donkere ploegen op elkaar */
      var zk = /fill="(#[0-9a-fA-F]{6})"\/>/.exec(svg), z0 = zk && hex(zk[1]);
      if (z0 && ring && Math.max.apply(0, z0) < 0.24 && Math.max.apply(0, z0) - Math.min.apply(0, z0) < 0.1){ var zt = meng(z0, ring, 0.4), zh = function(k){ return '#' + k.map(function(x){ return ('0' + Math.round(klem(x, 0, 1) * 255).toString(16)).slice(-2); }).join(''); }; svg = svg.split(zk[1]).join(zh(zt)); }
      var kk = /fill="(#[0-9a-fA-F]{6})"\/><clipPath id="\w+_t"/.exec(svg);
      if (kk) svg = svg.replace(/<g clip-path="url\(#\w+_k/, '<radialGradient id="z"><stop offset=".72" stop-color="' + kk[1] + '"/><stop offset="1" stop-color="' + kk[1] + '" stop-opacity="0"/></radialGradient><ellipse cy="2" rx="36" ry="27" fill="url(#z)"/>$&');
      var img = new Image(); open++; img.onload = function(){ open--; ag.clearRect(x, y, 256, 256); ag.drawImage(img, x + 2, y + 2, 252, 252); vuil = true; }; img.onerror = function(){ open--; }; img.src = D.bron(svg, 256);
    }
    function teken(m, c, W, H, x){
      var nu = performance.now(), fl = H / 2 / Math.tan(c.fov / 2), f = min(c.doel, c.oog), hy = klem(0.5 - f[1] / Math.max(0.05, Math.hypot(f[0], f[2])) * fl / H, -0.4, 1);
      /* de plaat gaat pas naar de videokaart als alles binnen is, of hooguit vier keer per seconde */
      if (atlas && vuil && (!open || nu - laatst > 250)){ vuil = false; laatst = nu; atT = X.plaat(atlas, false, atT); }
      ['vlak', 'grond', 'veld', 'publ', 'lucht', 'tekst'].forEach(function(n){ var p = X.prog(n); gl.useProgram(p); gl.uniform1f(X.U(p, 'pl'), x.licht || 1); gl.uniform1f(X.U(p, 'po'), x.om == null ? 1 : x.om); if (n === 'vlak' || n === 'tekst'){ gl.uniform4fv(X.U(p, 'bo'), BO); gl.uniform2fv(X.U(p, 'zo'), n === 'tekst' && M.niv < 5 ? [1.9, M.niv < 4 ? 99 : M.y1 + 0.6] : ZO); gl.uniform1f(X.U(p, 'bw'), x.bord || 0); gl.uniform1f(X.U(p, 'zw'), x.naamWeg || 0); if (n === 'vlak') gl.uniform1f(X.U(p, 'sr'), M.niv === 7 ? 1 : 0); }
        if (n === 'publ'){ gl.uniform1f(X.U(p, 'fl'), x.flits || 0); gl.uniform1f(X.U(p, 'zw'), x.naamWeg || 0); gl.uniform1f(X.U(p, 'dk'), x.donker || 0); } else if (n === 'vlak' || n === 'grond'){ gl.uniform1f(X.U(p, 'snw'), opt.kerst ? 1 : 0); gl.uniform2f(X.U(p, 'mt'), M.wand, M.top.y + 2.6); gl.uniform4fv(X.U(p, 'la'), LA); gl.uniform3fv(X.U(p, 'lk'), LK); } });
      T.teken(m, W, H, fl, { oog: c.oog, hy: hy, tijd: x.tijd, juich: x.juich, knip: x.knip, mast: x.buiten ? 1 : 0, zonderDak: x.zonderDak });
    }
    /* de spelers als munten met hun gezichtje voorop, en de bal */
    function munten(m, oog, lijst, bal, gr){
      var P = X.gebruik(X.prog('munt')), zon = eenh([-0.5, 0.86, 0.56]), MR = 1.02 * gr; gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform3fv(X.U(P, 'zon'), zon); gl.uniform3fv(X.U(P, 'oog'), oog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atT); gl.uniform1i(X.U(P, 's'), 0); gl.uniform1f(X.U(P, 'sc'), MR); gl.uniform1f(X.U(P, 'vo'), 0);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); X.attr(P, 'p', muntB.p, 3); X.attr(P, 'n', muntB.n, 3); X.attr(P, 'd', muntB.d, 1);
      lijst.forEach(function(q){
        var n = eenh([oog[0] - q.x, 0, oog[2] - q.z]), k = q.i % 2 ? 0.16 : -0.16, a = n[0] * Math.cos(k) - n[2] * Math.sin(k), b = n[0] * Math.sin(k) + n[2] * Math.cos(k), hel = Math.asin(klem((oog[1] - 1) / Math.max(1, Math.hypot(oog[0] - q.x, oog[1] - 1, oog[2] - q.z)), 0, 0.95)) * 0.6, z = [a * Math.cos(hel), Math.sin(hel), b * Math.cos(hel)], r = eenh(kruis([0, 1, 0], z)), u = kruis(z, r);
        gl.uniform3f(X.U(P, 'pl'), q.x, MR * Math.cos(hel) + 0.17 * MR * Math.sin(hel) + 0.02 + q.y, q.z); gl.uniformMatrix3fv(X.U(P, 'rt'), false, r.concat(u, z)); gl.uniform1f(X.U(P, 'draai'), q.rol || 0); gl.uniform3fv(X.U(P, 'ring'), q.ring); gl.uniform4f(X.U(P, 'uv'), (q.vak % 8) / 8, Math.floor(q.vak / 8) / 4, 0.125, 0.25); gl.drawArrays(gl.TRIANGLES, 0, muntB.m);
      });
      P = X.gebruik(X.prog('bal')); if (!bal) return; var br = 0.34 * gr, na = eenh(min(oog, bal)), re = eenh(kruis([0, 1, 0], na)), bo = kruis(na, re), i, j;
      if (!rot) rot = D.stand(re, bo, na);
      /* de bal rolt zo ver als hij aflegt */
      if (oudB){ var bx = bal[0] - oudB[0], bz = bal[2] - oudB[2], bl = Math.hypot(bx, bz); if (bl > 0.0005 && bl < 6){ var hk = Math.min(bl / br, 0.9), ax = bz / bl, az = -bx / bl, cs = Math.cos(hk), sn = Math.sin(hk), q1 = [cs + ax * ax * (1 - cs), az * sn, ax * az * (1 - cs), -az * sn, cs, ax * sn, ax * az * (1 - cs), -ax * sn, cs + az * az * (1 - cs)], nr = []; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) nr[i * 3 + j] = q1[j] * rot[i * 3] + q1[3 + j] * rot[i * 3 + 1] + q1[6 + j] * rot[i * 3 + 2]; var ra = eenh(nr.slice(0, 3)), rb = nr.slice(3, 6), rp = ra[0] * rb[0] + ra[1] * rb[1] + ra[2] * rb[2]; rb = eenh([rb[0] - ra[0] * rp, rb[1] - ra[1] * rp, rb[2] - ra[2] * rp]); rot = ra.concat(rb, kruis(ra, rb)); } }
      oudB = bal.slice(); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(X.U(P, 'm'), false, m); gl.uniform3fv(X.U(P, 'pl'), bal); gl.uniform3fv(X.U(P, 're'), re); gl.uniform3fv(X.U(P, 'bo'), bo); gl.uniform3fv(X.U(P, 'na'), na); gl.uniformMatrix3fv(X.U(P, 'rt'), false, rot); gl.uniform1f(X.U(P, 'vo'), 0); gl.uniform1f(X.U(P, 'sc'), br); gl.uniform1f(X.U(P, 'px'), klem(Math.hypot(oog[0] - bal[0], oog[1] - bal[1], oog[2] - bal[2]) / (gl.drawingBufferHeight * br * 1.4), 0.002, 0.3)); gl.uniform3fv(X.U(P, 'zon'), zon); X.attr(P, 'p', balB, 2); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disable(gl.BLEND);
    }
    /* het net bolt uit waar de bal hem raakt en trilt na; na: seconden sinds de bal in het net ligt, onder 0: strak */
    function net(m, s, na, y, z){
      if (netS && netS !== s){ deuk.s = netS; deuk.u = 0; deuk.t = 9; T.net(m, 1, deuk); netS = 0; }
      if (na < 0 || na > 2.4){ if (!netS) return T.net(m, 1); na = 9; netS = 0; } else netS = s;
      deuk.s = s; deuk.t = na; deuk.y = Math.min(2.5, y); deuk.z = z; deuk.u = 0.2 * Math.min(1, na / 0.05) + 0.62 * Math.exp(-3 * na) * Math.cos(na * 12) * Math.min(1, na / 0.05); if (na > 5) deuk.u = 0; T.net(m, 1, deuk);
    }
    return { stappen: function(){ return stappen; }, /* de stappen houden 13 MB aan losse getallen vast: weg ermee zodra alles op de videokaart staat */ af: function(){ stappen = []; }, teken: teken, munten: munten, net: net, gezicht: gezicht, set: set, M: function(){ return M; }, X: X, T: function(){ return T; }, schoon: function(){ for (var i = 0; i < 8; i++) gl.disableVertexAttribArray(i); } };
  }
  function maalK(k, f){ return [k[0] * f, k[1] * f, k[2] * f]; }

  /* de vlucht in de nieuwe weg: langs de hoofdingang (z boven 0), over de korte kant door de opening van het dak naar binnen */
  /* het doel is hier iets groter en de spelers zijn munten: de camera staat daarom een stap verder terug, en bij het tweede doelpunt opzij, zodat je ziet wie er scoort */
  var OOG = [[[0, [66.5, 4.2, 7.6]], [3, [64.4, 4.6, 6.2]]], [[0, [32, 2.1, 14]], [1.5, [33.5, 2.8, 11.6]], [3, [36, 2.8, 10.4]]], [[0, [12, 13, -36]], [1.6, [30, 10.5, -32.5]], [3, [41, 8.4, -29]]], [[0, [9.2, 5, -8.2]], [0.75, [11.4, 6, -7.6]], [1.65, [25, 7.8, -4.8]], [3, [26.6, 8, -4]]]];
  /* smal: een staand beeld (telefoon). Daar duikt hij steiler, anders vult het dak het halve scherm */
  function vluchtN(niv, smal){
    var R = VER[niv], S = VER[niv] / 166;
    function buitenN(t){
      /* staand: dichtbij en schuin van boven, zodat het plein met de markt en de boom de onderste helft vult en het stadion de zijkanten uit loopt */
      if (smal){ var g = zacht(t / T_DUIK) * 0.82 + t / T_DUIK * 0.18, b = lerp(1.98, 1.36, g), q = R * (1.42 - 0.42 * S) * lerp(1.12, 0.93, g); return { oog: [Math.cos(b) * q, lerp(56, 45, g) * (0.35 + 0.65 * S), Math.sin(b) * q], doel: [0, lerp(8, 7, g), 30 * S] }; }
      var f = zacht(t / T_DUIK) * 0.82 + t / T_DUIK * 0.18, a = lerp(2.35, 1.22, f), r = R * lerp(1.36, 1.06, f);
      return { oog: [Math.cos(a) * r, lerp(58, 36, f) * (0.35 + 0.65 * S), Math.sin(a) * r], doel: [0, lerp(27, 21, f) * (0.35 + 0.65 * S), 6] };
    }
    var v = buitenN(T_DUIK - 1), e = buitenN(T_DUIK), K = KRIMP;
    return { buiten: buitenN,
      lang: { oog: [[T_DUIK - 1, v.oog], [T_DUIK, e.oog], [6.4, [124, 56, 84]], [7.4, smal ? [94, 58, 27] : [101, 52, 27]], [8.0, smal ? [71, 45, 9.5] : [78, 42.5, 10.5]], [8.3, smal ? [67, 35, 8.7] : [69, 34, 8.8]], [8.5, [64.8, 27, 8.2]], [8.8, [63.9, 13, 7.8]], [T_CLIPS, [66.5 * K, 4.2, 7.6]], [T_CLIPS + 1, [65.9 * K, 4.3, 7.1]]],
              doel: [[T_DUIK - 1, v.doel], [T_DUIK, e.doel], [6.4, [14, 9, 2]], [7.4, [22, 4, 0]], [8.0, [32, 1.5, -1]], [8.3, [32, 1.4, -2]], [8.8, [29.4, 1.4, -3]], [T_CLIPS, [30 * K, 1.2, -3]], [T_CLIPS + 1, [31.3 * K, 1.1, -3.7]]] },
      kort: { oog: [[T_DUIK - 1, v.oog], [T_DUIK, e.oog], [6.6, [38, lerp(38, 62, S), lerp(78, 108, S)]], [7.7, [12, 40, 60]], [8.2, [4, 25, 38]], [8.7, [-2, 9, 23]], [T_CLIPS, [Math.cos(1.9) * 15, 3.2, Math.sin(1.9) * 15]], [T_CLIPS + 1, [Math.cos(1.9) * 15, 3.2, Math.sin(1.9) * 15]]],
              doel: [[T_DUIK - 1, v.doel], [T_DUIK, e.doel], [6.6, [0, 6, 0]], [7.7, [0, 4, 0]], [8.6, [0, 3, 0]], [T_CLIPS, [0, 2.4, 0]], [T_CLIPS + 1, [0, 2.4, 0]]] } };
  }

  function speel(houder, o){
    o = o || {}; zetKleed(o.kleed); var houd = 0, tw = 0, SL = o.kort ? K_SLOT : T_SLOT, EXTRA = KLEED ? KLEED.duur : 0, EINDE = (o.kort ? K_DUUR : DUUR) + EXTRA;
    var thuis = o.thuis || { naam: 'Thuis', k1: '#204ECF', k2: '#FBF6F1' }, uit = o.uit || { naam: 'Uit', k1: '#F26749', k2: '#14224C' };
    var clipVak = [], goalKopNr = -1, goalKopNr1 = false, ringK = (o.ring || [thuis.k1, uit.k1]).map(hex), klaar = false, gestopt = false, raf = 0, opstGezien = false;
    var el = document.createElement('div'); el.className = 'cb-intro3d';
    el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="cbi-prisma" aria-hidden="true"><div class="open"><svg viewBox="-260 -160 520 320" preserveAspectRatio="xMidYMid slice"><g class="k1"><polygon points="0,-100 87,-50 0,0" fill="#83A5F2"/><polygon points="87,-50 87,50 0,0" fill="#204ECF"/><polygon points="87,50 0,100 0,0" fill="#14224C"/><polygon points="0,100 -87,50 0,0" fill="#F26749"/><polygon points="-87,50 -87,-50 0,0" fill="#EA9836"/><polygon points="-87,-50 0,-100 0,0" fill="#FBF6F1"/></g><g class="k2" transform="translate(-170 60) scale(.55)"><polygon points="0,-100 87,-50 0,0" fill="#83A5F2"/><polygon points="87,-50 87,50 0,0" fill="#204ECF"/><polygon points="87,50 0,100 0,0" fill="#14224C"/><polygon points="0,100 -87,50 0,0" fill="#F26749"/><polygon points="-87,50 -87,-50 0,0" fill="#EA9836"/><polygon points="-87,-50 0,-100 0,0" fill="#FBF6F1"/></g><g class="k3" transform="translate(180 -70) scale(.4)"><polygon points="0,-100 87,-50 0,0" fill="#83A5F2"/><polygon points="87,-50 87,50 0,0" fill="#204ECF"/><polygon points="87,50 0,100 0,0" fill="#14224C"/><polygon points="0,100 -87,50 0,0" fill="#F26749"/><polygon points="-87,50 -87,-50 0,0" fill="#EA9836"/><polygon points="-87,-50 0,-100 0,0" fill="#FBF6F1"/></g></svg></div><i class="lijn l"></i><i class="lijn r"></i><i class="veeg"></i></div><i class="cbi-flits"></i><i class="cbi-balk b"></i><i class="cbi-balk o"></i>' +
      '<div class="cbi-titel"><small>meneergreidanus.nl presenteert</small><b></b><span></span></div>' +
      '<div class="cbi-tag"></div><div class="cbi-kaart">' + (o.kaart || '') + '</div>' +
      '<div class="cbi-opst"><span></span><b>Opstellingen</b><span></span></div>' +
      '<button type="button" class="cbi-over">Sla over</button>';
    el.querySelector('.cbi-titel b').textContent = o.titel || 'Kerstbeker'; if (String(o.titel || '').length > 12) el.querySelector('.cbi-titel').classList.add('lang'); el.querySelector('.cbi-titel span').textContent = o.ronde || ''; el.querySelector('.cbi-tag').textContent = o.tag || 'Kerstbeker · de mooiste doelpunten';
    { var os = el.querySelectorAll('.cbi-opst span'); os[0].textContent = thuis.naam || ''; os[1].textContent = uit.naam || ''; }
    houder.appendChild(el);
    var cv = el.querySelector('canvas'), gl = cv.getContext('webgl', { antialias: true, alpha: false }) || cv.getContext('experimental-webgl');
    /* (snel 3) zolang de intro alles bedekt hoeft de browser het veld eronder niet te tekenen */
    var gedekt = false;
    function dek(aan){ if (gedekt === aan) return; gedekt = aan; if (houder.classList.contains('cb-lens')) houder.classList.toggle('cb-introkaan', aan); }
    function einde(stil){ if (klaar) return; klaar = true; gestopt = true; dek(false); cancelAnimationFrame(raf); el.classList.add('weg'); setTimeout(function(){ el.remove(); laatLos(gl); }, stil === true ? 0 : 450); if (o.opKlaar && stil !== true) o.opKlaar({ opst: opstGezien }); }
    /* mislukt het meteen, dan toch hetzelfde soort teruggave */
    function niets(){ einde(); return { stop: einde, teken: function(){}, pauze: function(){}, el: el, weg: function(){ return 'geen'; }, DUUR: o.kort ? K_DUUR : DUUR }; }
    if (!gl) return niets();
    /* raakt de videokaart het beeld kwijt (slaapstand, te weinig geheugen), dan houdt de intro gewoon op en begint de wedstrijd */
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); einde(); });
    el.querySelector('.cbi-over').addEventListener('click', function(){ einde(); });

    function prog(vs, fs){
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function(x){ var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
      gl.linkProgram(p); p.plekU = {}; p.plekA = {}; return p;
    }
    /* de plek van een variabele in het programma: een keer opzoeken, daarna onthouden */
    function plekU(p, naam){ return naam in p.plekU ? p.plekU[naam] : (p.plekU[naam] = gl.getUniformLocation(p, naam)); }
    function plekA(p, naam){ return naam in p.plekA ? p.plekA[naam] : (p.plekA[naam] = gl.getAttribLocation(p, naam)); }
    function buf(data, dyn){ var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
    function attr(p, naam, b, n){ var l = plekA(p, naam); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); }
    var P1, P2, P3;
    try { P1 = prog(VS_VLAK, FS_VLAK); P2 = KLEED ? prog(KLEED.puntVs(VS_PUNT), KLEED.puntFs(FS_PUNT)) : prog(VS_PUNT, FS_PUNT); P3 = prog(VS_BORD, FS_BORD); } catch (e){ return niets(); }
    /* 'wacht': het stadion is nog niet klaar en de opening staat ervoor; daarna 'nieuw' of 'oud' */
    var G = null, B = null, N = null, modus = 'wacht', stapNr = 0, klaarOp = 0, nivN = klem(Math.round(o.niv || 5), 1, 7), VL = null, schaal = 1;
    function oud(){
      if (modus !== 'wacht' || klaar) return; modus = 'oud'; if (o.traag){ einde(true); o.traag(); return; } N = null;
      for (var i = 0; i < 8; i++) gl.disableVertexAttribArray(i); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
      G = bouw(thuis.k1, thuis.k2 || '#FBF6F1', { niv: o.niv, kerst: o.kerst });
      B = { pos: buf(G.pos), nor: buf(G.nor), col: buf(G.col), lpos: buf(G.lpos), lcol: buf(G.lcol), lnor: buf(new Float32Array(G.lpos.length).fill(0.577)), apos: buf(G.apos), acol: buf(G.acol), anor: buf(new Float32Array(G.apos.length).fill(0.577)), pt: buf(G.pt), pc: buf(G.pc), pp: buf(G.pp) };
      doelGezichten();
    }
    function bouwStap(){
      try { N.stappen()[stapNr++](); if (gl.isContextLost()) return false; } catch (e){ if (window.console) console.warn('intro 3d', e); oud(); return false; }
      if (stapNr < N.stappen().length) return true; modus = 'nieuw'; N.af(); return false;
    }
    function begin3d(){
      if (modus !== 'wacht' || N || klaar) return; var D = window.CB3D && CB3D.deel;
      try { if (D) N = maakNieuw(D, cv, { thuis: thuis, stoelen: o.stoelen, niv: nivN, kerst: o.kerst !== false, smal: (cv.clientWidth || 640) / (cv.clientHeight || 360) < 0.9, beker: !o.kort && !KLEED, doek: DOEK }); } catch (e){ N = null; }
      if (!N) return oud(); doelGezichten(); doekVerf();
      if (o.hand && !o.stap){ while (bouwStap()); teken(0); }
    }
    /* (2.3) het spandoek en de sjaals: vaste driehoeken met hun eigen plaat, in het licht van de avond. Lukt er iets niet, dan hangen ze er gewoon niet */
    var DOEK = o.doek && window.CBW_DOEK ? window.CBW_DOEK.keur(o.doek, thuis) : null, doekL = [];
    function doekVerf(){
      if (!DOEK) return; var W = window.CBW_DOEK;
      Promise.all([DOEK.doek.weg ? null : W.tekenDoek(thuis, DOEK, 1024), DOEK.sjaal.weg ? null : W.tekenSjaal(thuis, DOEK, 512)]).then(function(l){
        l.forEach(function(c, i){ if (!c || klaar || gl.isContextLost()) return; var p = document.createElement('canvas'), t = gl.createTexture(); p.width = i ? 512 : 1024; p.height = i ? 128 : 256; p.getContext('2d').drawImage(c, 0, 0, p.width, p.height);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p); gl.generateMipmap(gl.TEXTURE_2D); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(q){ gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
          doekL[i] = { t: t, soort: i ? 'sjaal' : 'doek' }; });
      }).catch(function(){});
    }
    function doekTeken(licht){
      doekL.forEach(function(q){
        if (!q.n){ var v = window.CBW_DOEK.vlakken(N.M(), DOEK)[q.soort]; if (!v) return; q.n = v.p.length / 3; q.p = buf(new Float32Array(v.p)); q.uv = buf(new Float32Array(v.uv)); }
        N.schoon(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P3); gl.uniformMatrix4fv(plekU(P3, 'm'), false, mat); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.t); gl.uniform1i(plekU(P3, 's'), 0);
        attr(P3, 'p', q.p, 3); attr(P3, 'uv', q.uv, 2); gl.vertexAttrib4f(plekA(P3, 'c'), licht, licht, licht, 1); gl.drawArrays(gl.TRIANGLES, 0, q.n); N.schoon();
      });
    }
    var MAXB = 48, bp = new Float32Array(MAXB * 18), bu = new Float32Array(MAXB * 12), bc = new Float32Array(MAXB * 24), Bp = buf(bp, true), Bu = buf(bu, true), Bc = buf(bc, true);

    /* de plaat met de gezichtjes: vak 0 de bal, vak 1 een schaduw, daarna per ploeg acht gezichtjes met hun ring (de bal en die gezichtjes
       horen bij de doelpunten: in de korte intro zijn ze er niet) */
    var VAK = 128, plaat = document.createElement('canvas'); plaat.width = 2048; plaat.height = 1024;
    var px = plaat.getContext('2d'), tex = gl.createTexture();
    /* welke ploegen de doelpunten maken: de wedstrijd zelf, of (o.sets) hooguit vier paren, een per doelpunt */
    var SETS = (o.sets && o.sets.length ? o.sets.slice(0, 4) : [{ ploeg: [thuis, uit], ring: o.ring, namen: o.namen }]).map(function(x){ return { ploeg: x.ploeg, ring: x.ring || [x.ploeg[0].k1, x.ploeg[1].k1], namen: x.namen }; });
    function vakXY(n){ return [(n % 16) * VAK, Math.floor(n / 16) * VAK]; }
    /* de opstellingen: per linie naast elkaar, thuis op de linkerhelft (x < 0), uit gespiegeld; t is wanneer hij opkomt na T_SLOT */
    var OPST = null, OPV0 = 8 + SETS.length * 16;
    if (o.opst && o.opst[0] && o.opst[1] && o.opst[0].length && OPV0 + 22 <= 128){
      OPST = [];
      [0, 1].forEach(function(k){
        var per = { KEE: [], VER: [], MID: [], AAN: [] };
        o.opst[k].slice(0, 11).forEach(function(e, ix){ (per[{ K: 'KEE', V: 'VER', M: 'MID', A: 'AAN' }[String(e.pos || '').charAt(0).toUpperCase()]] || per.MID).push({ naam: e.naam, ix: ix }); });
        ['KEE', 'VER', 'MID', 'AAN'].forEach(function(l, li){ per[l].forEach(function(e, j){
          /* tus: de ruimte tussen twee spelers van een linie, tusS op een staand beeld. Met meer dan vijf naast elkaar staan ze om en om */
          var n = per[l].length, om = n > 5 ? (j % 2 ? 2.6 : -2.6) : 0, x = -52.5 + [6.2, 18.5, 31, 43.5][li] * 1.05 + om, m = j - (n - 1) / 2, tus = Math.min(13, 50 / n), tusS = Math.min(17.6, n > 1 ? 60 / (n - 1) : 40), sp = k ? -1 : 1;
          OPST.push({ k: k, naam: String(e.naam || ''), kee: l === 'KEE', p: [x * sp, m * tus * sp], zs: m * tusS * sp, tusS: tusS * (n > 5 ? 2 : 1), t: 0.45 + li * 0.3 + j * 0.06 + k * 0.1, vak: OPV0 + OPST.length, ix: e.ix });
        }); });
      });
    }
    /* elk geladen gezichtje maakt de plaat vuil; teken() stuurt hem dan een keer per beeld naar de videokaart */
    var plaatVuil = true;
    var texOp = 0;
    function naarTex(){ plaatVuil = false; texOp = performance.now(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plaat); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
    (function(){
      /* de bal van de wedstrijdherhaling (dezelfde tekening als .cb-bal), zodat intro en herhaling dezelfde bal hebben */
      var BAL = '<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'><defs><clipPath id=\'c\'><circle cx=\'16\' cy=\'16\' r=\'14.6\'/></clipPath></defs><circle cx=\'16\' cy=\'16\' r=\'15\' fill=\'#FBF6F1\'/><g clip-path=\'url(#c)\' stroke=\'#14224C\' stroke-width=\'1.1\' stroke-linejoin=\'round\' stroke-linecap=\'round\'><path fill=\'#14224C\' d=\'M12.7 10.3L19.3 10.3L20.8 5.2L16.0 2.7L11.2 5.2ZM22.6 16.0L19.3 21.7L22.9 25.5L27.5 22.7L27.7 17.2ZM12.7 21.7L9.4 16.0L4.3 17.2L4.5 22.7L9.1 25.5ZM25.8 6.2L29.4 12.4L30.6 12.4L26.4 5.2ZM19.6 29.4L12.4 29.4L11.9 30.4L20.1 30.4ZM2.6 12.4L6.2 6.2L5.6 5.2L1.4 12.4Z\'/><path fill=\'none\' d=\'M19.3 10.3L22.6 16.0L19.3 21.7L12.7 21.7L9.4 16.0L12.7 10.3ZM16.0 2.7L16.0 1.0M20.8 5.2L25.8 6.2M11.2 5.2L6.2 6.2M27.5 22.7L29.0 23.5M22.9 25.5L19.6 29.4M27.7 17.2L29.4 12.4M4.5 22.7L3.0 23.5M4.3 17.2L2.6 12.4M9.1 25.5L12.4 29.4\'/></g><circle cx=\'16\' cy=\'16\' r=\'15.1\' fill=\'none\' stroke=\'#14224C\' stroke-width=\'1.8\'/></svg>';
      var bi = new Image(); bi.onload = function(){ px.clearRect(0, 0, VAK, VAK); px.drawImage(bi, 8, 8, 112, 112); plaatVuil = true; };
      if (!o.kort) bi.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(BAL);
      var s = px.createRadialGradient(VAK + 64, 64, 4, VAK + 64, 64, 60); s.addColorStop(0, 'rgba(4,8,30,.6)'); s.addColorStop(1, 'rgba(4,8,30,0)');
      px.fillStyle = s; px.fillRect(VAK, 0, VAK, VAK);
      /* een lichte vlek: het spoor achter de bal in de nieuwe weg */
      var w = px.createRadialGradient(VAK * 2 + 64, 64, 2, VAK * 2 + 64, 64, 60); w.addColorStop(0, 'rgba(255,240,205,1)'); w.addColorStop(1, 'rgba(255,240,205,0)');
      px.fillStyle = w; px.fillRect(VAK * 2, 0, VAK, VAK);
      (OPST || []).forEach(function(mn){
        var xy = vakXY(mn.vak);
        px.fillStyle = (o.ring || [thuis.k1, uit.k1])[mn.k]; px.beginPath(); px.arc(xy[0] + 64, xy[1] + 64, 61, 0, 7); px.fill();
        px.fillStyle = '#FBF6F1'; px.beginPath(); px.arc(xy[0] + 64, xy[1] + 64, 50, 0, 7); px.fill();
      });
      /* de gezichtjes komen er een voor een bij, zodra de browser ze getekend heeft */
      if (!window.AVATAR || !AVATAR.svg) return;
      (OPST || []).forEach(function(mn){
        var svg = (o.gezicht && o.gezicht(mn.naam, mn.k, mn.kee ? 7 : 0, -1)) || AVATAR.svg(mn.naam, 100);
        if (svg.indexOf('xmlns') < 0) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        var img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        img.onload = function(){ var xy = vakXY(mn.vak); px.drawImage(img, xy[0] + 14, xy[1] + 14, 100, 100); URL.revokeObjectURL(url); plaatVuil = true; };
        img.src = url;
      });
    })();

    /* een heel donkere ring wordt feller, zodat de ploegen van ver uit elkaar te houden zijn */
    function ringFel(k){ var c = hex(k), mx = Math.max(c[0], c[1], c[2], 0.01); return mx < 0.6 && mx - Math.min(c[0], c[1], c[2]) > 0.2 ? maalK(c, 0.78 / mx) : c; }
    /* de gezichtjes van de vier doelpunten: in de nieuwe weg alleen wie meedoet, groot, op de plaat van de munten; in de oude weg alle acht per ploeg */
    function doelGezichten(){
      if (o.kort) return;
      if (N){ var v = 0; CLIPS.forEach(function(clip, nr){ var s = nr % SETS.length, set = SETS[s]; clipVak[nr] = clip.mannen.map(function(mn, i){
        var k = mn.k === 0 ? clip.wie : 1 - clip.wie, j = mn.keeper ? 7 : i % 7, naam = (set.namen && set.namen[k] && set.namen[k][j]) || (set.ploeg[k].naam + ' ' + j);
        N.gezicht(v, (o.gezicht && o.gezicht(naam, k, j, s)) || (window.AVATAR && AVATAR.svg ? AVATAR.svg(naam, 100) : ''), ringFel(set.ring[k])); return v++;
      }); }); return; }
      SETS.forEach(function(set, s){ [0, 1].forEach(function(k){
        for (var i = 0; i < 8; i++){
          var xy = vakXY(8 + s * 16 + k * 8 + i), kl = set.ring[k];
          px.fillStyle = kl; px.beginPath(); px.arc(xy[0] + 64, xy[1] + 64, 61, 0, 7); px.fill();
          px.fillStyle = '#FBF6F1'; px.beginPath(); px.arc(xy[0] + 64, xy[1] + 64, 50, 0, 7); px.fill();
        }
      }); });
      plaatVuil = true; if (!window.AVATAR || !AVATAR.svg) return;
      SETS.forEach(function(set, s){ [0, 1].forEach(function(k){
        for (var i = 0; i < 8; i++) (function(i){
          var naam = (set.namen && set.namen[k] && set.namen[k][i]) || (set.ploeg[k].naam + ' ' + i), svg = (o.gezicht && o.gezicht(naam, k, i, s)) || AVATAR.svg(naam, 100);
          if (svg.indexOf('xmlns') < 0) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
          var img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
          img.onload = function(){ var xy = vakXY(8 + s * 16 + k * 8 + i); px.drawImage(img, xy[0] + 14, xy[1] + 14, 100, 100); URL.revokeObjectURL(url); plaatVuil = true; };
          img.src = url;
        })(i);
      }); });
    }

    /* de namen bij de opstellingen: een eigen plaat met 22 bordjes van 256 bij 64 */
    var ntex = null, nc = null, nxS = null;
    /* een lange naam op een smal beeld: eerst v.d. en v., dan alleen het laatste woord, en anders afgebroken met een punt */
    function inkort(nx, s, br, smal1){
      function past(x, f){ return nx.measureText(x).width <= br * f; }
      if (past(s, smal1)) return s;
      s = s.replace(/^van (de|den|der|het) /i, 'v.d. ').replace(/^van /i, 'v. '); if (past(s, 1.12)) return s;
      var d = s.split(' '); s = d[d.length - 1]; if (past(s, 1.12)) return s;
      while (s.length > 3 && !past(s + '.', 1.06)) s = s.slice(0, -1); return s + '.';
    }
    function naamPlaat(sm){
      nxS = sm; if (!nc){ nc = document.createElement('canvas'); nc.width = 1024; nc.height = 512; ntex = gl.createTexture(); }
      var nx = nc.getContext('2d'); nx.clearRect(0, 0, 1024, 512); nx.font = '600 30px Poppins, system-ui, sans-serif'; nx.textAlign = 'center'; nx.textBaseline = 'middle';
      OPST.forEach(function(mn, i){
        var x = (i % 4) * 256, y = Math.floor(i / 4) * 64, d = mn.naam.split(' '), kort = d.length > 1 ? d.slice(1).join(' ') : mn.naam, mx = sm ? Math.min(246, (mn.tusS - 0.9) / 20 * 256) : 246;
        kort = inkort(nx, kort, mx - 20, sm ? 1 : 1.2); var w = Math.min(mx, nx.measureText(kort).width + (sm ? 20 : 30));
        nx.fillStyle = 'rgba(9,14,36,.9)'; if (nx.roundRect){ nx.beginPath(); nx.roundRect(x + 128 - w / 2, y + 8, w, 48, 12); nx.fill(); } else nx.fillRect(x + 128 - w / 2, y + 8, w, 48);
        nx.fillStyle = '#FBF6F1'; nx.fillText(kort, x + 128, y + 34, w - 14);
        mn.uv = [(x + 1) / 1024, (y + 1) / 512, (x + 255) / 1024, (y + 63) / 512];
      });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ntex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nc); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    var nb = 0, cam = null, mat = null;
    /* een bordje dat naar de camera kijkt en niet vierkant is, met een eigen stuk van de plaat (uv) */
    function bord2(p, br, ho, uv, kleur){
      if (nb >= MAXB) return;
      var r = cam.r, u = cam.u, hoek = [[-1, -1, uv[0], uv[3]], [1, -1, uv[2], uv[3]], [1, 1, uv[2], uv[1]], [-1, -1, uv[0], uv[3]], [1, 1, uv[2], uv[1]], [-1, 1, uv[0], uv[1]]];
      for (var i = 0; i < 6; i++){
        var q = hoek[i], b = nb * 18 + i * 3;
        bp[b] = p[0] + (r[0] * q[0] * br + u[0] * q[1] * ho) / 2; bp[b + 1] = p[1] + (r[1] * q[0] * br + u[1] * q[1] * ho) / 2; bp[b + 2] = p[2] + (r[2] * q[0] * br + u[2] * q[1] * ho) / 2;
        bu[nb * 12 + i * 2] = q[2]; bu[nb * 12 + i * 2 + 1] = q[3];
        bc.set(kleur, nb * 24 + i * 4);
      }
      nb++;
    }
    /* teken de bordjes die klaarstaan met deze plaat, en begin opnieuw */
    function spoel(plaatje){
      if (!nb) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(P3); gl.uniformMatrix4fv(plekU(P3, 'm'), false, mat);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, plaatje); gl.uniform1i(plekU(P3, 's'), 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, Bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bp); gl.bindBuffer(gl.ARRAY_BUFFER, Bu); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bu); gl.bindBuffer(gl.ARRAY_BUFFER, Bc); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bc);
      attr(P3, 'p', Bp, 3); attr(P3, 'uv', Bu, 2); attr(P3, 'c', Bc, 4); gl.drawArrays(gl.TRIANGLES, 0, nb * 6);
      nb = 0;
    }
    /* een bordje dat naar de camera kijkt (plat: ligt op het gras) */
    function bord(p, maat, vak, kleur, plat){
      if (nb >= MAXB) return;
      var r = plat ? [1, 0, 0] : cam.r, u = plat ? [0, 0, 1] : cam.u, h = maat / 2, xy = vakXY(vak), u0 = (xy[0] + 1) / 2048, v0 = (xy[1] + 1) / 1024, u1 = (xy[0] + VAK - 1) / 2048, v1 = (xy[1] + VAK - 1) / 1024;
      var hoek = [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, -1, u0, v1], [1, 1, u1, v0], [-1, 1, u0, v0]];
      for (var i = 0; i < 6; i++){
        var q = hoek[i], b = nb * 18 + i * 3;
        bp[b] = p[0] + (r[0] * q[0] + u[0] * q[1]) * h; bp[b + 1] = p[1] + (r[1] * q[0] + u[1] * q[1]) * h; bp[b + 2] = p[2] + (r[2] * q[0] + u[2] * q[1]) * h;
        bu[nb * 12 + i * 2] = q[2]; bu[nb * 12 + i * 2 + 1] = q[3];
        bc.set(kleur, nb * 24 + i * 4);
      }
      nb++;
    }
    function sprong(t, wanneer){ if (wanneer == null) return 0; var f = (t - wanneer) / 0.55; return f > 0 && f < 1 ? Math.sin(f * PI) * 1.15 : 0; }

    var laatsteFase = '';
    /* ---------- de landing: van de opstellingen naar de herhaling zonder zichtbare overgang ---------- */
    /* Vlak voor het eind staat de tijd van de intro LT seconden stil. In die tijd glijdt de camera naar het beeld van de
       herhaling eronder en schuiven de gezichtjes naar hun plek bij de aftrap. Daarna vervaagt de intro over een gelijk beeld. */
    var LT = 1.3, LAND_E = DUUR - 0.9, land = { vraag: null, data: null, mislukt: !(o.opLanden && OPST), d0: 0, pogingen: 0 };
    function naarPx(M, P, W, H){ var x = M[0] * P[0] + M[4] * P[1] + M[8] * P[2] + M[12], y = M[1] * P[0] + M[5] * P[1] + M[9] * P[2] + M[13], w = M[3] * P[0] + M[7] * P[1] + M[11] * P[2] + M[15]; return [(x / w * 0.5 + 0.5) * W, (0.5 - y / w * 0.5) * H]; }
    /* zoek de camera (hoogte, afstand, kijkpunt, kijkhoek) waarbij de vier hoeken van het veld op de gemeten plekken vallen */
    function pasCamera(hoek, W, H){
      var VELD = [[-52.5, 0, -34], [52.5, 0, -34], [52.5, 0, 34], [-52.5, 0, 34]];
      function fout(q){
        if (q[0] < 8 || q[3] < 0.06 || q[3] > 1.6 || q[1] < q[2] + 1) return 1e12;
        var M = maal(persp(q[3], W / H, 0.5, 4000), kijk([0, q[0], q[1]], [0, 0, q[2]]).m), som = 0;
        for (var i = 0; i < 4; i++){ var p = naarPx(M, VELD[i], W, H); som += Math.pow(p[0] - hoek[i][0], 2) + Math.pow(p[1] - hoek[i][1], 2); }
        return som;
      }
      /* Nelder-Mead: een viervlak van proefcamera's dat naar de beste kruipt */
      var best = null;
      [[110, 70, 2, 0.6], [200, 140, 0, 0.35], [80, 40, 4, 0.8]].forEach(function(start){
        var pt = [start.slice()], n = 4, i, j;
        for (i = 0; i < n; i++){ var q = start.slice(); q[i] *= 1.25; if (i === 2) q[i] += 3; pt.push(q); }
        var w = pt.map(fout);
        for (var stap = 0; stap < 700; stap++){
          var orde = [0, 1, 2, 3, 4].sort(function(x, y){ return w[x] - w[y]; }); pt = orde.map(function(x){ return pt[x]; }); w = orde.map(function(x){ return w[x]; });
          if (w[0] < 0.02) break;
          var mid = [0, 0, 0, 0]; for (i = 0; i < n; i++) for (j = 0; j < n; j++) mid[j] += pt[i][j] / n;
          var naar = function(f){ return mid.map(function(m, k){ return m + f * (pt[n][k] - m); }); };
          var r = naar(-1), wr = fout(r);
          if (wr < w[0]){ var e = naar(-2), we = fout(e); if (we < wr){ pt[n] = e; w[n] = we; } else { pt[n] = r; w[n] = wr; } }
          else if (wr < w[n - 1]){ pt[n] = r; w[n] = wr; }
          else { var k2 = naar(0.5), wk = fout(k2); if (wk < w[n]){ pt[n] = k2; w[n] = wk; } else for (i = 1; i <= n; i++){ pt[i] = pt[i].map(function(x, k){ return pt[0][k] + 0.5 * (x - pt[0][k]); }); w[i] = fout(pt[i]); } }
        }
        var ix = 0; for (i = 1; i <= n; i++) if (w[i] < w[ix]) ix = i;
        if (!best || w[ix] < best.fout) best = { q: pt[ix], fout: w[ix] };
      });
      return { oog: [0, best.q[0], best.q[1]], doel: [0, 0, best.q[2]], fov: best.q[3], fout: Math.sqrt(best.fout / 4) };
    }
    /* waar elk gezichtje aan het eind staat en hoe groot het is: op de kijklijn door zijn plek in de herhaling, met de onderkant op het gras */
    function maakLanding(ld){
      var W = ld.lens[0], H = ld.lens[1], C2 = pasCamera(ld.hoek, W, H);
      if (!(C2.fout < 6)) return null;
      var K = kijk(C2.oog, C2.doel), f = eenh(min(C2.doel, C2.oog)), th = Math.tan(C2.fov / 2), pos = [[], []];
      ld.spelers.forEach(function(rij, k){ rij.forEach(function(sp, i){
        var nx = (sp[0] / W * 2 - 1) * th * W / H, ny = (1 - sp[1] / H * 2) * th, d = [f[0] + K.r[0] * nx + K.u[0] * ny, f[1] + K.r[1] * nx + K.u[1] * ny, f[2] + K.r[2] * nx + K.u[2] * ny];
        var maat = 2, y0 = 0, s2 = 0;
        for (var n = 0; n < 3; n++){ s2 = (y0 - C2.oog[1]) / d[1]; maat = sp[2] * (38 / 30) * (128 / 122) / H * 2 * th * s2; y0 = maat / 2 * K.u[1]; }
        pos[k][i] = { p: [C2.oog[0] + d[0] * s2, C2.oog[1] + d[1] * s2, C2.oog[2] + d[2] * s2], maat: maat };
      }); });
      return { cam: C2, pos: pos };
    }

    /* in de korte intro van het kleinste stadion komt de camera van de andere kant: het slot begint dan ook daar */
    var A0 = 0;
    function teken(t){
      /* staat de beker even alleen in beeld, dan wacht de rest (houd: 0 tot 1). tw: de tijd zonder dat wachten */
      tw = t; houd = 0; if (EXTRA && t > SL){ houd = klem((t - SL) / EXTRA, 0, 1); t = Math.max(SL, t - EXTRA); }
      if (o.kort) t = naarLang(t); if (klaar) return;
      dek(t < LAND_E - 0.5);
      A0 = modus === 'nieuw' || o.kort && +o.niv === 1 ? 1.9 : 0;
      var lg = 0;
      if (!land.mislukt && t >= LAND_E){
        var dl = t - LAND_E;
        if (!land.vraag){ try { land.vraag = o.opLanden({ opst: true }); } catch (e){ land.vraag = null; } if (typeof land.vraag !== 'function') land.mislukt = true; else opstGezien = true; }
        if (!land.mislukt && !land.data){
          var ld = null; try { ld = land.vraag(); } catch (e){}
          if (ld){ try { land.data = maakLanding(ld); } catch (e){ land.data = null; } if (land.data) land.d0 = Math.min(dl, 0.4); else land.mislukt = true; }
          else if (++land.pogingen > 14) land.mislukt = true;
        }
        if (!land.mislukt){ lg = land.data ? zacht(klem((dl - land.d0) / (LT - 0.15 - land.d0), 0, 1)) : 0; t = LAND_E + Math.max(0, dl - LT); }
      }
      if (gestopt && !o.hand) return;
      var b = cv.clientWidth || 640, h = cv.clientHeight || 360, dpr = Math.min(1.5, window.devicePixelRatio || 1) * schaal;
      if (cv.width !== Math.round(b * dpr) || cv.height !== Math.round(h * dpr)){ cv.width = Math.round(b * dpr); cv.height = Math.round(h * dpr); }
      /* de titel komt en gaat op de klok, zodat pauze ook hem stilzet; hij staat ook voor een opening die nog dicht is */
      el.style.setProperty('--titel', (zacht((t - 1.75) / 0.7) * (1 - zacht((t - 4.75) / 0.6))).toFixed(3)); el.style.setProperty('--titelm', klem((t - 1.75) / 3.4, 0, 1).toFixed(3));
      /* de opening gaat pas open als het stadion er staat */
      var openF = klem(modus === 'wacht' ? Math.min(t / 1.9, 0.5) : Math.min(t / 1.9, 0.5 + (t - klaarOp) / 1.3), 0, 1), nw = modus === 'nieuw';
      if (modus === 'wacht'){ klaarOp = t; el.style.setProperty('--open', openF.toFixed(3)); el.style.setProperty('--draai', (t * 38).toFixed(1) + 'deg'); if (!laatsteFase) el.setAttribute('data-fase', laatsteFase = 'buiten'); return; }
      /* de plaat hooguit vier keer per seconde naar de videokaart: de gezichtjes druppelen binnen */
      if (plaatVuil && (o.hand || !texOp || performance.now() - texOp > 250)) naarTex();
      gl.viewport(0, 0, cv.width, cv.height);
      var smal = b / h < 0.9; if (nw && (!VL || VL.smal !== smal)){ VL = vluchtN(nivN, smal); VL.smal = smal; }
      var DK = nw ? (o.kort ? VL.kort : VL.lang) : o.kort ? DUIKK : DUIK, fase = t < T_DUIK ? 'buiten' : t < T_CLIPS ? 'duik' : t < T_SLOT ? 'clips' : 'slot', clip = null, tl = 0, kant = 1, fov = 0.8, c, licht = 1, opk = 1, nr = 0, voor = 0, flits = 0;
      if (fase === 'buiten') c = nw ? VL.buiten(t) : buiten(t);
      else if (fase === 'duik'){ c = { oog: vloei(DK.oog, t), doel: vloei(DK.doel, t) }; if (nw && !o.kort) fov = lerp(0.8, 0.62, zacht((t - 8.3) / 0.9));
        /* (v749) de spelers van het eerste doelpunt staan al klaar als de camera over het dak komt: ze groeien op hun plek op */
        if (!o.kort && t > 7.2){ clip = CLIPS[0]; nr = 0; tl = clip.tempo(0); kant = clip.kant; opk = zacht((t - 7.2) / 0.7); voor = t - T_CLIPS; } }
      else if (fase === 'clips'){
        var nr = Math.min(CLIPS.length - 1, Math.floor((t - T_CLIPS) / CLIP)), klok = t - T_CLIPS - nr * CLIP; clip = CLIPS[nr]; tl = clip.tempo(klok); kant = clip.kant;
        /* de camera glijdt op de klok (niet vertraagd) en kijkt een beetje met de bal mee */
        var co = vloei(nw && OOG[nr] || clip.camOog, klok), cd = vloei(clip.camDoel, klok), volg = langs(clip.bal, Math.max(0, tl - 0.1)), mee = 0.2 * zacht(klok / 0.5); if (nw && nr === 3) cd[1] -= 1.5 * (1 - zacht((klok - 0.95) / 0.8));
        if (nr === 0 && klok < 0.7){ var bl = zacht(klok / 0.7); co = v3(vloei(DK.oog, t), co, bl); cd = v3(vloei(DK.doel, t), cd, bl); }
        cd = [lerp(cd[0], volg[0], mee), lerp(cd[1], volg[1], mee * 0.5), lerp(cd[2], volg[2], mee)];
        var na = tl - clip.raak; if (na > 0){ flits = Math.max(0, 1 - na / 0.9); licht = 1 + 0.3 * Math.max(0, 1 - na / 0.35); }
        /* de bal ligt erin: de camera schudt heel even en zoomt een fractie in */
        if (na > 0 && na < 0.3){ var sch = (1 - na / 0.3) * 0.22; cd[1] += Math.sin(na * 90) * sch; cd[2] += Math.cos(na * 71) * sch * 0.7; }
        var eigen = nw && o.cam && o.cam(nr, klok, smal); if (eigen){ co = eigen.oog; cd = v3(eigen.doel, [volg[0], eigen.doel[1], volg[2]], 0.12); }
        else if (nw && smal) co = v3(cd, co, 1.2); var kx = nw ? kant * KRIMP : kant; c = { oog: [co[0] * kx, co[1], co[2] * kant], doel: [cd[0] * kx, cd[1], cd[2] * kant] }; fov = 0.62 - 0.035 * zacht((klok - 1.6) / 0.5) * (1 - zacht((klok - 2.5) / 0.5));
        /* het laatste doelpunt komt van ver: de camera schuift over de muur heen naar voren en zoomt in, tot het doel een derde van het beeld vult */
        if (nw && nr === 3 && !eigen) fov = lerp(0.62, 0.45, zacht((klok - 0.95) / 0.8)); if (eigen && eigen.fov) fov = eigen.fov;
        fase = 'clips c' + nr + (na > 0 && na < 0.5 ? ' raak' : '');
      } else if (houd > 0 && houd < 1){ c = KLEED.camera(houd, b / h, A0, !!nw); fase = 'slot beker'; }
      else if (OPST){ c = slotOpst(t, b / h, A0); fase = t < T_SLOT + 0.7 ? 'slot' : t < T_SLOT + 3.2 ? 'slot kaart' : 'slot opst'; if (t > T_SLOT + 4.3) opstGezien = true; }
      else { c = nw && o.cam && o.cam('beker', t - T_SLOT, smal) || slot(t, A0); if (t > T_SLOT + 1) fase = 'slot kaart'; }
      /* het kleinste stadion heeft alleen een tribune aan de noordkant: de camera vliegt dan van de andere kant aan, zodat je het publiek ziet.
         Een losse regel na de keten: in de keten zelf brak hij de fases buiten en duik (v699) */
      if (!nw && +o.niv === 1 && (fase === 'buiten' || fase === 'duik')) c = { oog: [c.oog[0], c.oog[1], -c.oog[2]], doel: [c.doel[0], c.doel[1], -c.doel[2]] };
      if (t >= 1.7 && t < T_DUIK) fase += ' titel';
      /* (v749) de neonlijnen volgen de muziek: een puls op elke tel (0,2 s en dan elke seconde), een veeg bij elke snede,
         en de opening met prisma's trekt open naar het stadion. Alles hangt aan t, zodat pauze het ook stilzet */
      var telF = ((t - 0.2) % 1 + 1) % 1, puls = Math.max(Math.exp(-telF * 4.5), flits || 0), snede = t < T_DUIK ? -9 : t < T_CLIPS ? T_DUIK : t < T_SLOT ? T_CLIPS + Math.floor((t - T_CLIPS) / CLIP) * CLIP : T_SLOT;
      el.style.setProperty('--tel', puls.toFixed(3)); el.style.setProperty('--veeg', klem((t - snede) / 0.55, 0, 1).toFixed(3)); el.style.setProperty('--open', openF.toFixed(3)); el.style.setProperty('--draai', (t * 38).toFixed(1) + 'deg');
      if (land.vraag && !land.mislukt) fase += ' land';
      if (t > DUUR - 0.9) fase += land.mislukt ? ' uit blauw' : ' uit';
      if (fase !== laatsteFase){ el.setAttribute('data-fase', fase); laatsteFase = fase; }
      /* bij vaste doelpunten (o.goalKop): welke club scoort, met het logo, linksboven bij elk doelpunt */
      if (!o.goalKop && clip && !goalKopNr1){ goalKopNr1 = true; el.querySelector('.cbi-tag').classList.add('club'); }
      if (o.goalKop && clip && nr !== goalKopNr){ goalKopNr = nr; var gk = el.querySelector('.cbi-tag'); gk.innerHTML = o.goalKop(nr % SETS.length, clip.wie) || ''; gk.classList.add('club'); }
      if (c.oog[1] < 1.2) c.oog[1] = 1.2;
      /* een smal of staand beeld kijkt wijder, zodat het stadion en de doelpunten er niet naast vallen. Bij de
         opstellingen op een staand beeld gaat de kijkhoek terug: dan blijven de gezichtjes groot genoeg */
      var wijd = klem(1.3 / (b / h), 1, 1.6);
      if (OPST && b / h < 0.9 && t >= T_SLOT) wijd = lerp(wijd, 1, zacht((t - T_SLOT) / 3));
      if (wijd > 1) fov = 2 * Math.atan(Math.tan(fov / 2) * wijd);
      /* een staand beeld ziet veel gras onder de spelers: de camera kijkt bij de doelpunten iets omhoog, en bij het eerste verder naar het doel */
      if (nw && smal && clip && !eigen){ var op3 = t < T_CLIPS ? zacht((t - 8.2) / 1) : 1, af3 = Math.hypot(c.doel[0] - c.oog[0], c.doel[2] - c.oog[2]) * op3; c.doel = [c.doel[0], c.doel[1] + af3 * 0.12, c.doel[2] - (nr === 0 ? af3 * 0.1 : 0)]; }
      if (lg > 0 && land.data){ c = { oog: v3(c.oog, land.data.cam.oog, lg), doel: v3(c.doel, land.data.cam.doel, lg) }; fov = lerp(fov, land.data.cam.fov, lg); }
      cam = kijk(c.oog, c.doel);
      var m = maal(persp(fov, b / h, 0.5, 4000), cam.m); mat = m;
      if (nw){ tekenNieuw(); } else tekenOud();
      function tekenOud(){
      gl.clearColor(0.055, 0.075, 0.22, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.useProgram(P1); gl.uniformMatrix4fv(plekU(P1, 'm'), false, m); gl.uniform3fv(plekU(P1, 'oog'), c.oog); gl.uniform1f(plekU(P1, 'licht'), licht); gl.uniform3f(plekU(P1, 'mk'), 0.055, 0.075, 0.22);
      attr(P1, 'p', B.pos, 3); attr(P1, 'n', B.nor, 3); attr(P1, 'c', B.col, 4); gl.drawArrays(gl.TRIANGLES, 0, G.pos.length / 3);
      attr(P1, 'p', B.lpos, 3); attr(P1, 'n', B.lnor, 3); attr(P1, 'c', B.lcol, 4); gl.drawArrays(gl.LINES, 0, G.lpos.length / 3);
      /* de lichtbundels: opgeteld bij het beeld */
      gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);
      attr(P1, 'p', B.apos, 3); attr(P1, 'n', B.anor, 3); attr(P1, 'c', B.acol, 4); gl.uniform1f(plekU(P1, 'licht'), 1); gl.drawArrays(gl.TRIANGLES, 0, G.apos.length / 3);
      /* publiek, lampen, sneeuw en sterren */
      gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(P2); gl.uniformMatrix4fv(plekU(P2, 'm'), false, m); gl.uniform1f(plekU(P2, 'tijd'), t); gl.uniform1f(plekU(P2, 'hoog'), cv.height);
      gl.uniform1f(plekU(P2, 'flits'), flits); gl.uniform3fv(plekU(P2, 'oog'), c.oog);
      attr(P2, 'p', B.pt, 3); attr(P2, 'c', B.pc, 4); attr(P2, 'q', B.pp, 3); gl.drawArrays(gl.POINTS, 0, G.pt.length / 3);
      }
      /* de spelers en de bal van het doelpunt */
      nb = 0;
      if (clip){
        /* (v749) voor het doelpunt begint, loopt het spel al: iedereen komt met de snelheid van zijn eerste stappen naar zijn beginplek,
           wie daar stilstaat schuifelt wat heen en weer. Op het moment dat het doelpunt begint, kloppen plek en snelheid precies */
        var vt = voor < 0 ? (clip.tempo(0.25) - clip.tempo(0)) / 0.25 * voor : 0;
        var WIT4 = [1, 1, 1, 1], bal = langs(clip.bal, tl); if (vt){ var b2 = langs(clip.bal, tl + 0.2); bal = [bal[0] + (b2[0] - bal[0]) / 0.2 * vt, bal[1], bal[2] + (b2[2] - bal[2]) / 0.2 * vt]; }
        bal = [bal[0] * kant, Math.max(0.22, bal[1]), bal[2] * kant];
        var lijst = clip.mannen.map(function(mn, i){
          var p = vloei(mn.pad, tl), vr = vloei(mn.pad, tl - 0.05), ploeg = mn.k === 0 ? clip.wie : 1 - clip.wie, y = sprong(tl, mn.spring);
          if (vt){ var p3 = vloei(mn.pad, tl + 0.25), vx = (p3[0] - p[0]) / 0.25, vz = (p3[1] - p[1]) / 0.25, sn = Math.hypot(vx, vz), los = Math.min(1, -voor) * (sn < 1.5 ? 1 : 0.25);
            p = [p[0] + vx * vt + Math.sin(t * 2.3 + i * 2.1) * 0.9 * los, p[1] + vz * vt + Math.cos(t * 1.9 + i * 1.3) * 0.7 * los]; vr = [p[0] - (vx + Math.cos(t * 2.3 + i * 2.1) * 2 * los) * 0.05, p[1] - (vz - Math.sin(t * 1.9 + i * 1.3) * 1.4 * los) * 0.05]; }
          /* wie rent, deint: hoe harder, hoe hoger */
          y += Math.abs(Math.sin(tl * 17 + i * 1.9)) * 0.16 * Math.min(1, Math.hypot(p[0] - vr[0], p[1] - vr[1]) / 0.05 / 6);
          /* wie gescoord heeft, viert het: de scorende ploeg springt na het doelpunt */
          if (mn.k === 0 && tl > clip.raak + 0.25) y = Math.max(y, Math.abs(Math.sin((tl - clip.raak) * 7 + i)) * 0.7);
          return { p: [p[0] * kant, 1.25 + y, p[1] * kant], grond: [p[0] * kant, 0.05, p[1] * kant], vak: 8 + (nr % SETS.length) * 16 + ploeg * 8 + (mn.keeper ? 7 : i % 7), y: y, ploeg: ploeg, i: i, keeper: mn.keeper };
        });
        if (nw) spelNieuw(); else {
        lijst.forEach(function(x){ bord(x.grond, 2.9 * opk, 1, WIT4, true); });
        bord([bal[0], 0.05, bal[2]], 1.1 + bal[1] * 0.25, 1, [1, 1, 1, Math.max(0.25, 1 - bal[1] * 0.2)], true);
        /* een staart achter de bal als hij hard gaat */
        for (var st = 4; st >= 1; st--){ var eb = langs(clip.bal, tl - st * 0.028); eb = [eb[0] * kant, Math.max(0.22, eb[1]), eb[2] * kant]; if (Math.hypot(eb[0] - bal[0], eb[1] - bal[1], eb[2] - bal[2]) > 0.35 * st) if (!nw || st > 1) lijst.push({ p: eb, bal: 1, a: 0.34 - st * 0.07 }); }
        lijst.push({ p: bal, bal: 1 });
        lijst.sort(function(x, y2){ return Math.hypot(y2.p[0] - c.oog[0], y2.p[1] - c.oog[1], y2.p[2] - c.oog[2]) - Math.hypot(x.p[0] - c.oog[0], x.p[1] - c.oog[1], x.p[2] - c.oog[2]); });
        lijst.forEach(function(x){ if (x.bal) bord(x.p, (x.a ? 0.72 : 0.8) * opk, 0, x.a ? [1, 1, 1, x.a] : WIT4); else bord(x.p, 2.05 * opk, x.vak, WIT4); });
        spoel(tex);
        }
      }
      /* ---------- de nieuwe weg ---------- */
      function setje(s, m2){
        if (!s) return; var m = m2 || mat; N.schoon(); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0);
        if (s.n){ gl.useProgram(P1); gl.uniformMatrix4fv(plekU(P1, 'm'), false, m); gl.uniform3fv(plekU(P1, 'oog'), c.oog); gl.uniform1f(plekU(P1, 'licht'), 1); gl.uniform3fv(plekU(P1, 'mk'), HN); attr(P1, 'p', s.pos, 3); attr(P1, 'n', s.nor, 3); attr(P1, 'c', s.col, 4); gl.drawArrays(gl.TRIANGLES, 0, s.n); }
        gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.useProgram(P2); gl.uniform1f(plekU(P2, 'dz'), s === N.set.buiten ? 1 : 0); gl.uniformMatrix4fv(plekU(P2, 'm'), false, m); gl.uniform1f(plekU(P2, 'tijd'), t); /* bij een wijde kijkhoek blijven de lampen even groot als hun plek in het beeld */ gl.uniform1f(plekU(P2, 'hoog'), cv.height * Math.min(1, 0.4228 / Math.tan(fov / 2))); gl.uniform1f(plekU(P2, 'flits'), flits); gl.uniform3fv(plekU(P2, 'oog'), c.oog);
        attr(P2, 'p', s.pt, 3); attr(P2, 'c', s.pc, 4); attr(P2, 'q', s.pp, 3); var p0 = 0;
        /* de hoekmast aan de kant van de camera lost van buiten gezien op (clubbaas-3d.js): dan gaat zijn licht ook uit. De eerste acht punten zijn die vier masten */
        if (s === N.set.binnen && nivN > 2 && nivN < 6){ p0 = 8; for (var h4 = 0; h4 < 4; h4++) if (t >= 8.6 || (c.oog[0] * (h4 < 2 ? 0.8 : -0.8) + c.oog[2] * (h4 % 2 ? -0.6 : 0.6)) / Math.hypot(c.oog[0], c.oog[2]) < 0.68) gl.drawArrays(gl.POINTS, h4 * 2, 2); }
        if (KLEED) KLEED.punten(gl, plekU(P2, 'tijd'), p0, s.pn, s.bl || 0, tw); else gl.drawArrays(gl.POINTS, p0, s.pn - p0);
        gl.depthMask(true);
      }
      function tekenNieuw(){
        /* de tribune achter het eerste doel lost op zodra de camera eroverheen is: zo kijk je vrij door het net */
        var kn = clip && nr === 0 ? (t < T_CLIPS ? klem((t - 8.68) / 0.12, 0, 1) : 1) : 0, buitenom = t < 8.6, na = clip && t >= T_CLIPS ? tl - clip.raak : -1;
        N.teken(m, { oog: c.oog, doel: c.doel, fov: fov }, cv.width, cv.height, { tijd: t, licht: 1 + (licht - 1) * 0.5 - lg * 0.1, om: 1 - 0.7 * lg, flits: flits, knip: kn * kant, buiten: buitenom, juich: na > 0 ? klem(na * 3, 0, 1) : 0,
          bord: clip ? zacht((t - 7.9) / 0.6) : 0, donker: clip ? 0.5 * zacht((t - 8.4) / 0.7) : 0, naamWeg: t >= T_SLOT ? zacht((t - T_SLOT - 0.25) / 0.5) : 0 });
        if (doekL.length) doekTeken(0.94 * (1 - 0.7 * lg));
        /* na het laatste doelpunt staat de beker op de middenstip, tot de affiche hem afdekt */
        var bk = N.set.beker && t >= T_SLOT ? zacht((t - T_SLOT + 0.12) / 0.3) * (1 - zacht((t - T_SLOT - 1.5) / 0.4)) : 0;
        if (KLEED) KLEED.beker(gl, N, m, c.oog, { t: t, tw: tw, van: o.kort ? 6.6 : T_SLOT - 0.12, tot: T_SLOT + 0.9 }, function(pl, mt, k){ bord(pl, mt, 1, k, true); }, function(){ spoel(tex); });
        else if (bk > 0.02){ bord([0, 0.05, 0], 5.2 * bk, 1, [1, 1, 1, 1], true); spoel(tex); setje(N.set.beker, maal(m, [bk, 0, 0, 0, 0, bk, 0, 0, 0, 0, bk, 0, 0, 0, 0, 1])); }
        if (buitenom) setje(N.set.buiten); if (!clip){ N.net(m, 1, -1); if (lg < 1) setje(N.set.binnen); N.schoon(); }
      }
      function spelNieuw(){
        /* de maten van dit stadion: de doellijn ligt op 50,5 en de lat iets hoger */
        var set = SETS[nr % SETS.length], L = lijst.filter(function(x){ return !x.bal; }).map(function(x){ return { x: x.p[0] * KRIMP, z: x.p[2], y: x.y, i: x.i, vak: clipVak[nr][x.i], ring: ringFel(set.ring[x.ploeg]), zwaar: x.keeper ? 0.2 : 1, rol: x.keeper && x.y > 0 ? x.y * 0.5 * (clip.bal[clip.bal.length - 1][1][2] > 0 ? 1 : -1) : 0 }; }), a, b, n;
        function plekB(q){ return [q[0] * KRIMP, 0.34 + (q[1] - 0.22) * 1.05, q[2]]; }
        /* munten staan naast elkaar, nooit in elkaar */
        for (n = 0; n < 8; n++) for (a = 0; a < L.length; a++) for (b = a + 1; b < L.length; b++){ var p = L[a], q = L[b], dx = q.x - p.x, dz = q.z - p.z, dd = Math.hypot(dx, dz), wil = 2.1 * opk; if (dd < wil){ var ux = dd > 0.02 ? dx / dd : 0, uz = dd > 0.02 ? dz / dd : 1, sch = (wil - dd) / (p.zwaar + q.zwaar); p.x -= ux * sch * p.zwaar; p.z -= uz * sch * p.zwaar; q.x += ux * sch * q.zwaar; q.z += uz * sch * q.zwaar; } }
        L.forEach(function(q){ if (Math.abs(q.z) < 4.9) q.x = klem(q.x, -49.55, 49.55); });
        var B = plekB(bal), hB = B[1] - 0.34;
        L.forEach(function(q){ var h = 1 - klem(q.y / 4, 0, 0.5); bord([q.x + q.y * 0.35, 0.04, q.z - q.y * 0.4], 3.3 * opk * h, 1, [1, 1, 1, 0.85], true); bord([q.x, 0.045, q.z], 1.7 * opk * h, 1, [1, 1, 1, 0.9 * h], true); });
        bord([B[0] + hB * 0.35, 0.05, B[2] - hB * 0.4], (1.25 + hB * 0.18) * opk, 1, [1, 1, 1, Math.max(0.35, 1 - hB * 0.12)], true); spoel(tex);
        lijst.forEach(function(x){ if (x.a) bord(plekB(x.p), 0.95 - x.a, 2, [1, 1, 1, x.a * 1.5]); }); spoel(tex);
        N.munten(m, c.oog, L, B, opk);
        var nt = tl - clip.raak - 0.1; N.net(m, kant, t < T_CLIPS ? -1 : nt, B[1], B[2]);
        setje(N.set.binnen); N.schoon();
      }
      /* de opstellingen: iedereen komt linie voor linie op zijn plek op, en groeit mee als de camera hoger gaat; daarna de namen */
      if (OPST && t >= T_SLOT){
        if (nxS !== smal) naamPlaat(smal);
        var ts = t - T_SLOT, WIT = [1, 1, 1, 1], gr = 2.05 * Math.max(1, Math.hypot(c.oog[0], c.oog[1], c.oog[2]) / 30) * (smal ? 0.6 : 1), staan = [];
        OPST.forEach(function(mn){
          var f = klem((ts - mn.t) / 0.4, 0, 1); if (f <= 0) return;
          /* staand beeld: kleiner en verder uit elkaar, zodat de namen elkaar niet raken */
          var hier = [mn.p[0], gr * 0.62 + Math.sin(f * PI) * 0.9, smal ? mn.zs : mn.p[1]], g2 = gr, eind = lg > 0 && land.data && land.data.pos[mn.k] ? land.data.pos[mn.k][mn.ix] : null;
          if (eind){ hier = v3(hier, eind.p, lg); g2 = lerp(gr, eind.maat, lg); }
          staan.push({ mn: mn, sch: f * (1 + 0.3 * Math.sin(f * PI)), p: hier, g: g2 });
        });
        staan.forEach(function(x){ bord([x.p[0], 0.05, x.p[2]], x.g * 1.35 * x.sch, 1, [1, 1, 1, 1 - lg], true); });
        staan.sort(function(x, y2){ return Math.hypot(y2.p[0] - c.oog[0], y2.p[1] - c.oog[1], y2.p[2] - c.oog[2]) - Math.hypot(x.p[0] - c.oog[0], x.p[1] - c.oog[1], x.p[2] - c.oog[2]); });
        staan.forEach(function(x){ bord(x.p, x.g * x.sch, x.mn.vak, WIT); });
        spoel(tex);
        var nf = zacht((ts - 3.1) / 0.6) * (1 - klem(lg * 3, 0, 1));
        if (nf > 0 && ntex){
          /* de naam onder het gezichtje; op een staand beeld is de munt kleiner en de naam naar verhouding groter */
          var nl = smal ? 0.76 : 0.74, nw2 = smal ? 2.35 : 2;
          staan.forEach(function(x){ bord2([x.p[0] - cam.u[0] * x.g * nl, x.p[1] - cam.u[1] * x.g * nl, x.p[2] - cam.u[2] * x.g * nl], x.g * nw2, x.g * nw2 / 4, x.mn.uv, [1, 1, 1, nf]); });
          spoel(ntex);
        }
      }
      gl.depthMask(true);
    }

    var t0 = 0, stil = false, stilNu = 0, bouwT = 0, bouwV = 0;
    /* (v749) pauze: het beeld en de muziek staan stil; bij verder schuift de klok de pauze op */
    function pauze(aan){
      aan = !!aan; if (klaar || aan === stil) return; stil = aan; var a = o.audio;
      if (aan){ stilNu = performance.now(); try { if (a) a.pause(); } catch (e){} }
      else { t0 += performance.now() - stilNu; try { if (a){ var pr = a.play(); if (pr && pr.catch) pr.catch(function(){}); } } catch (e){} }
    }
    function lus(nu){
      if (gestopt) return;
      if (stil){ raf = requestAnimationFrame(lus); return; }
      var a = o.audio, t = (nu - t0) / 1000;
      /* de muziek geeft zijn tijd in stapjes door; het beeld loopt daarom op de eigen klok en schuift zacht naar de muziek toe */
      if (a && !a.paused && a.currentTime > 0){ var scheef = a.currentTime - t; if (Math.abs(scheef) > 0.2){ t0 = nu - a.currentTime * 1000; t = a.currentTime; } else { t0 -= scheef * 40; t += scheef * 0.04; } }
      if (t >= EINDE + (land.mislukt ? 0 : LT)){ einde(); return; }
      /* het stadion bouwen in stukjes, achter de opening; duurt het laden (3 s) of het bouwen (2,5 s) te lang, dan de oude weg */
      if (modus === 'wacht'){ if (N){ var b0 = performance.now(); bouwT += bouwV ? Math.min(1000, b0 - bouwV) : 0; bouwV = b0; if (bouwT > 2500) oud(); else while (modus === 'wacht' && performance.now() - b0 < 10 && bouwStap()); } else if (t > (o.kort ? 3.2 : 3)) oud(); }
      else if (modus === 'nieuw' && t > klaarOp + 0.8) tempoMeet(nu);
      if (klaar) return;
      teken(t); raf = requestAnimationFrame(lus);
    }
    /* haalt het apparaat geen 25 beelden per seconde, dan minder beeldpunten: 1, dan 0,8 en dan 0,6 keer. Helpt dat niet, dan gaat het terug en
       blijft het zo. Een vaste 30 per seconde (een telefoon of laptop in de spaarstand, 33 ms) is geen traag apparaat */
    var vorigNu = 0, duren = [], tempoWas = 0, tempoVast = false;
    function tempoMeet(nu){
      var d = nu - vorigNu; vorigNu = nu; if (tempoVast) return; if (d > 0 && d < 400) duren.push(d); if (duren.length < 20) return;
      var md = duren.sort(function(a, b){ return a - b; })[10]; duren = [];
      if (tempoWas && md > tempoWas * 0.9){ schaal += 0.2; tempoVast = true; return; }
      tempoWas = 0; if (md > 40 && schaal > 0.65){ schaal -= 0.2; tempoWas = md; }
    }
    (function(){
      var traag = ''; try { traag = localStorage.getItem('cb-3dgoals') || ''; } catch (e){}
      /* dit apparaat haalde de goals in 3D al niet: dan meteen de oude weg */
      if (o.oud || /^traag:/.test(traag) && Date.now() - (+traag.slice(6) || 0) < 30 * 864e5) return oud();
      if (window.CB3D) return begin3d();
      if (o.laad3d) return o.laad3d(begin3d, begin3d);
      var sc = document.createElement('script'); sc.src = 'clubbaas-3d.js'; sc.onload = begin3d; sc.onerror = function(){ sc.remove(); begin3d(); }; document.head.appendChild(sc);
    })();
    if (!o.hand){ t0 = performance.now(); raf = requestAnimationFrame(lus); } else teken(0);
    function bouwStuk(ms){ var b0 = performance.now(); while (modus === 'wacht' && N && performance.now() - b0 < ms && bouwStap()); return modus !== 'wacht'; }
    return { bouw: bouwStuk, fijn: function(f){ schaal = f; }, stop: einde, teken: teken, pauze: pauze, el: el, weg: function(){ return modus; }, DUUR: EINDE };
  }
  return { kan: kan, speel: speel, DUUR: DUUR, deel: { kleed: zetKleed, maakNieuw: maakNieuw, persp: persp, kijk: kijk, maal: maal } };
})();
