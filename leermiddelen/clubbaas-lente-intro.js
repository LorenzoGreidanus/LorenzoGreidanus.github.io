/* CLUBBAAS: de aankleding van de wedstrijdintro en de huldiging in de Lentebeker. clubbaas-intro.js en clubbaas-3d.js weten zelf niets van de lente:
   ze vragen dit object op een paar vaste plekken wat er anders moet (KLEED in clubbaas-intro.js).
     CBLENTEINTRO.kleed(soort)     soort 'goud' of 'zilver': de camera draait ook even om de beker op de middenstip. '' (de poules): zonder beker
     CBLENTEINTRO.plat(houder, o)  dezelfde aankondiging zonder 3D, voor een computer die het niet redt. o: { soort, kaart, klaar }; geeft { stop }
   Avondzon, bloeiende bomen langs de laan en blaadjes die vallen. Het gras blijft blauw. */
window.CBLENTEINTRO = (function(){
  'use strict';
  var PI = Math.PI, T_BEKER = 4.2, ROZE3 = [[0.99, 0.84, 0.8], [0.98, 0.71, 0.65], [0.96, 0.58, 0.5]];
  function lerp(a, b, f){ return a + (b - a) * f; } function klem(x, a, b){ return x < a ? a : x > b ? b : x; } function zacht(x){ x = klem(x, 0, 1); return x * x * (3 - 2 * x); }
  function eenh(a){ var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } function v3(a, b, f){ return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; } function maal(k, f){ return [k[0] * f, k[1] * f, k[2] * f]; }
  function hex(h){ var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  /* past een stuk van een shader aan. Klopt de tekst niet meer (clubbaas-intro.js is veranderd), dan een fout: liever geen lente dan een kapot beeld */
  function ruil(m, l, wie){ l.forEach(function(q){ if (m.indexOf(q[0]) < 0) throw new Error('lente ' + wie); m = m.split(q[0]).join(q[1]); }); return m; }

  /* een bloesemboom: een stam met vertakte takken en een kruin van toefjes. De normalen kijken van het hart van de kruin af, zodat de toefjes samen een
     kruin worden en je geen losse bollen of naden ziet. Elk punt heeft een eigen tint. fijn: van dichtbij in beeld */
  var BLK = ['#FCDED6', '#F9C9BC', '#F6B09F', '#FBE9E1', '#F8BFB0'].map(hex);
  function bloesemboom(H, x, z, m, ki, fijn){
    var rnd = H.rnd, buis = H.buis;
    var st = hex('#5B4A6E'), k0 = BLK[ki % 5], k1 = BLK[(ki + 3) % 5], NA = fijn ? 16 : 9, NB = fijn ? 10 : 6, r1 = rnd() * 6.28, hy = m * 2.25, i, nT = fijn ? 11 : 6, T = [[0, m * 2.55, 0, m * .82]];
    H.bomen.push([x, z, m]);
    buis([x, 0, z], [x + m * .05, m * .55, z], m * .15, st, 0, m * .105, fijn ? 10 : 6); buis([x + m * .05, m * .55, z], [x, m * 1.35, z], m * .105, st, 0, m * .08, fijn ? 10 : 6); buis([x, 0, z], [x, m * .1, z], m * .22, st, 0, m * .14, fijn ? 10 : 6);
    for (i = 0; i < nT; i++){ var a = r1 + i * 2.4, f = (i + .5) / nT, ra = m * (.86 - .3 * f), y = m * (1.62 + 1.25 * f); T.push([Math.cos(a) * ra, y, Math.sin(a) * ra, m * (.56 - .12 * f)]); if (i < (fijn ? 7 : 3)) buis([x + m * .03, m * (.85 + .1 * (i % 3)), z], [x + Math.cos(a) * ra * .85, y - m * .1, z + Math.sin(a) * ra * .85], m * .055, st, 0, m * .03, fijn ? 7 : 5); }
    T.forEach(function(q, j){
      var i0 = H.nr(), a, b, f0 = j * 2.1 + r1; for (b = 0; b <= NB; b++) for (a = 0; a <= NA; a++){
        var t = (a % NA) / NA * 2 * PI, f = b / NB * PI, d = [Math.cos(t) * Math.sin(f), Math.cos(f), Math.sin(t) * Math.sin(f)], bult = 1 + .1 * Math.sin(5 * t + f0) * Math.sin(3 * f) + (fijn ? .06 * Math.sin(9 * t + f0 * 3) * Math.sin(6 * f) : 0), r = q[3] * bult, p = [q[0] + d[0] * r, q[1] + d[1] * r * .88, q[2] + d[2] * r];
        var n = eenh([p[0] * .75 + d[0] * m * .4, (p[1] - hy) * .9 + d[1] * m * .4, p[2] * .75 + d[2] * m * .4]), h = Math.sin(a % NA * 12.9898 + b * 78.233 + j * 37.7 + r1 * 9) * 43758.5; h -= Math.floor(h);
        var laag = klem((p[1] - m * 1.3) / (m * 1.5), 0, 1); H.punt([x + p[0], p[1], z + p[2]], n, maal(v3(v3(k0, k1, h), [1, .985, .965], .28 * h * h), .87 + .13 * laag), .16, .62 + .38 * laag);
      }
      for (b = 0; b < NB; b++) for (a = 0; a < NA; a++) H.vier(i0 + b * (NA + 1) + a, i0 + b * (NA + 1) + a + 1, i0 + (b + 1) * (NA + 1) + a + 1, i0 + (b + 1) * (NA + 1) + a);
    });
  }
  /* de laan naar de ingang: aan weerskanten twee rijen grote bloesembomen in houten bakken, met banieren van de beker ertussen */
  function plein(h, m, PL, WEG){
    var x0 = m.niv < 3 ? 9.5 : 19.5, n = m.niv < 3 ? 2 : 3, i, KOR = hex('#F26749'), ROOM = hex('#FBF6F1'), INKT = hex('#14224C'), ROZE = hex('#FCDED6'), HOUT = hex('#7A6482');
    [-1, 1].forEach(function(t){
      for (i = 0; i < n; i++){ var pk = m.niv < 3 ? [x0 + (i % 2) * 3.2, 3 + i * 9.2] : [[21.4, 3.6], [27.8, 11.6], [21.6, 21]][i], x = t * pk[0], z = PL + pk[1]; if (m.niv >= 3 && t < 0 && i === 1) continue; /* daar staat de spelersbus */ if (z > WEG - 9) continue; h.blok(x, 0, z, 1.25, .62, 1.25, ROOM); h.blok(x, .62, z, 1.08, .05, 1.08, HOUT); bloesemboom(h, x, z, m.niv < 3 ? 2.1 : 2.9, i + (t > 0 ? 2 : 0), true); }
      for (i = 0; i < 2; i++){ var bx = t * (x0 - (m.niv < 3 ? 3 : 7.2)), bz = PL + 7.5 + i * 9.2; if (bz > WEG - 7) continue; h.buis([bx, 0, bz], [bx, 6.2, bz], .1, INKT, 0, .07, 8); h.bol(bx, 6.28, bz, .15, .15, .15, hex('#EA9836'), 0); h.buis([bx, 5.9, bz], [bx + t * 1.6, 5.9, bz], .05, INKT, 0, .05, 6);
        [1, -1].forEach(function(k){ var y0 = 2.6, y1 = 5.85, a = bx + t * .16, b = bx + t * 1.5, zz = bz + k * .02; h.vlak([a, y0 + .5, zz], [b, y0 + .5, zz], [b, y1, zz], [a, y1, zz], KOR, [0, 0, k], .3, 1); h.vlak([a, y0 + .5, zz], [(a + b) / 2, y0, zz], [(a + b) / 2, y0, zz], [b, y0 + .5, zz], KOR, [0, 0, k], .3, 1);
          var cx = (a + b) / 2, cy = 4.55, j; for (j = 0; j < 5; j++){ var g = j / 5 * 2 * PI + PI / 2, px = cx + Math.cos(g) * .29, py = cy + Math.sin(g) * .29, q = []; for (var u = 0; u < 8; u++){ var v = u / 8 * 2 * PI; q.push([px + Math.cos(g) * Math.cos(v) * .25 - Math.sin(g) * Math.sin(v) * .2, py + Math.sin(g) * Math.cos(v) * .25 + Math.cos(g) * Math.sin(v) * .2, zz + k * .03]); } for (u = 1; u < 6; u += 2) h.vlak(q[0], q[u], q[u + 1], q[u + 2] || q[7], ROZE, [0, 0, k], .4, 1); }
          for (j = 0, q = []; j < 8; j++) q.push([cx + Math.cos(j / 8 * 2 * PI) * .1, cy + Math.sin(j / 8 * 2 * PI) * .1, zz + k * .05]); for (j = 1; j < 6; j += 2) h.vlak(q[0], q[j], q[j + 1], q[j + 2] || q[7], hex('#EA9836'), [0, 0, k], .5, 1); }); }
    });
  }
  /* dezelfde shaders bij avondzon: warm licht van opzij, paarse schaduw en een lucht van perzik naar blauw */
  function shader(naam, m){
    if (naam === 'vlak') return 'float toef(vec3 p){vec3 c=floor(p),f=fract(p)-.5,h=fract(sin(vec3(dot(c,vec3(12.99,78.23,37.72)),dot(c,vec3(39.35,11.13,83.15)),dot(c,vec3(73.16,52.24,9.15))))*4375.5);return smoothstep(.62,.12,length(f-(h-.5)*.55))*(.55+.45*h.x);}' + ruil(m, [
      ['vec3(.25,.29,.46)*(.72+.28*n.y)*(.45+.55*k.a)+vec3(.36,.41,.57)*z', 'vec3(.52,.47,.63)*(.78+.22*n.y)*(.5+.5*k.a)+vec3(.74,.52,.36)*z+vec3(.3,.13,.05)*max(-n.z,0.)'],
      ['vec3(1.,.8,.72)*(.16+.75*exp(-max(w.y-2.,0.)*.085))', 'vec3(1.,.72,.55)*(.12+.4*exp(-max(w.y-2.,0.)*.085))'],
      /* de kruin van een bloesemboom: kleine toefjes licht en donker, en een rand die uitwaaiert in plaats van een gladde bol */
      ['vec3 cb=b*l;', 'vec3 cb=b*l;if(st>.1&&st<.24&&k.r>.8&&k.r>k.b&&k.g>.58){float b1=toef(w*2.1),b2=toef(w*3.7+7.),ed=dot(n,normalize(oog-w)),bb=max(b1,b2*.85);if(ed<.5&&bb<.62-ed*1.25)discard;cb=(cb+k.rgb*vec3(.13,.1,.12))*(.74+.4*bb);cb=mix(cb,vec3(1.,.94,.91)*max(l.r*.62,.55),.42*smoothstep(.62,1.,b1)*(1.-mist));}']], naam);
    if (naam === 'grond') return ruil(m, [['vec3(.23,.27,.44)+vec3(.33,.38,.52)*SC', 'vec3(.5,.47,.66)+vec3(.62,.44,.34)*SC'], ['gs=vec3(.11,.235,.47)', 'gs=vec3(.13,.235,.55)']], naam);
    if (naam === 'veld') return ruil(m, [['KL.rgb*(1.12-.5*dot(a,a))', 'KL.rgb*(1.12-.4*dot(a,a))*vec3(1.05,1.,.98)']], naam);
    if (naam === 'lucht') return 'void main(){float h=y-hy;vec3 c=mix(HNs,vec3(.97,.70,.55),smoothstep(-.02,.05,h));c=mix(c,vec3(.80,.55,.62),smoothstep(.05,.2,h));c=mix(c,vec3(.45,.45,.78),smoothstep(.16,.4,h));c=mix(c,vec3(.17,.29,.68),smoothstep(.34,.85,h));gl_FragColor=vec4(c,1.);}';
    return m;
  }
  /* de vlokjes van de winter worden blaadjes die draaien en langzamer vallen */
  function puntVs(m){ return ruil(m, [['varying vec4 k;varying float srt;', 'varying vec4 k;varying float srt;varying float rt;varying float kn2;'], ['w.y=mod(p.y-tijd*(5.+q.z*4.),110.);w.x+=sin(tijd*.7+q.z*40.)*2.+oog.x*.0;', 'w.y=mod(p.y-tijd*(2.2+q.z*1.6),110.);w.x+=sin(tijd*.7+q.z*40.)*2.+tijd*.9;w.z+=sin(tijd*.5+q.z*31.)*1.6;'],
    ['srt=q.y;k=vec4(c.rgb,a);', 'srt=q.y;rt=q.z*40.+tijd*(1.+q.z*1.6);kn2=.35+.65*abs(cos(tijd*(1.3+q.z)+q.z*20.));k=vec4(c.rgb,a);'], ['clamp(q.x*hoog*1.3/gl_Position.w,1.,hoog*.008)', 'clamp(q.x*hoog*1.3/gl_Position.w,1.,hoog*.034)']], 'puntVs'); }
  function puntFs(m){ return ruil(m, [['varying float srt;void main(){vec2 d=gl_PointCoord-.5;', 'varying float srt;varying float rt;varying float kn2;void main(){vec2 d=gl_PointCoord-.5;if(srt>2.5&&srt<3.5){float c=cos(rt),s=sin(rt);vec2 e=vec2(d.x*c-d.y*s,(d.x*s+d.y*c)/kn2);float b=.3*(1.-.55*smoothstep(-.1,.48,-e.y))-.05*smoothstep(.05,0.,abs(e.x))*smoothstep(.2,.42,e.y);float al=smoothstep(.04,-.02,length(vec2(e.x*1.25,e.y))-.44+(.3-b)*.9);if(al<.02)discard;gl_FragColor=vec4(k.rgb*(.86+.2*kn2),k.a*al);return;}']], 'puntFs'); }
  /* bij het optellen van licht worden blaadjes wit: die (de laatste bl punten) mengen gewoon, met hun eigen tijd */
  function punten(gl, tijd, van, n, bl, tw){ gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE); if (n - bl > van) gl.drawArrays(gl.POINTS, van, n - bl - van); if (bl){ gl.uniform1f(tijd, tw); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, n - bl, bl); } }
  function binnen(punt, rnd){ for (var i = 0; i < 170; i++) punt([(rnd() - 0.5) * 96, rnd() * 110, (rnd() - 0.5) * 60], ROZE3[i % 3], 0.36 + rnd() * 0.2, 3); }
  function buiten(punt, rnd){ for (var i = 0; i < 760; i++) punt([(rnd() - 0.5) * 330, rnd() * 110, (rnd() - 0.35) * 330], ROZE3[i % 3], 1 + rnd() * 0.7, 3); }
  /* een lage zon achter het stadion, zonder sterren */
  function lucht(punt){ [[[0.62, 0.2, 0.1], 820], [[1, 0.6, 0.4], 300], [[1, 0.95, 0.85], 170]].forEach(function(q){ punt([-560, 150, -1900], q[0], q[1], 2, 0); }); }
  /* een boompje in de verte */
  function boompje(x, z, m, blok, vlak, rnd){ var kl = [[0.97, 0.76, 0.7], [0.96, 0.67, 0.6], [0.98, 0.85, 0.81]][Math.floor(rnd() * 3)], a, b, c = [x, 7.2 * m, z], r = 4.6 * m; blok(x, 0, z, 0.45 * m, 4 * m, 0.45 * m, [0.36, 0.29, 0.43], 0.6);
    function q(a, b){ var t = a / 8 * 2 * PI, f = b / 5 * PI, u = r * (1 + 0.09 * Math.sin(3 * t + x)); return [c[0] + Math.cos(t) * Math.sin(f) * u, c[1] + Math.cos(f) * r * 0.86, c[2] + Math.sin(t) * Math.sin(f) * u]; }
    for (a = 0; a < 8; a++) for (b = 0; b < 5; b++){ var li = 0.8 + 0.24 * (1 - b / 4), p = q(a, b); vlak(p, q(a + 1, b), q(a + 1, b + 1), q(a, b + 1), maal(kl, li), 0.82, [0, 1, 2].map(function(i){ return c[i] + (p[i] - c[i]) * 9; })); } }
  /* de camera draait een rondje om de beker op de middenstip. f: 0 tot 1, asp: breedte door hoogte, a0: waar de camera al stond */
  function camera(f, asp, a0, nieuw){ var hf = Math.sin(PI * f), h2 = hf * hf, ha = a0 + (nieuw ? 1 : -1) * 0.62 * Math.sin(2 * PI * f) * hf * 0.8, sm = asp < 0.9, hr = lerp(15, sm ? 13 : 9.6, h2); return { oog: [Math.cos(ha) * hr, lerp(3.2, 2.5, h2), Math.sin(ha) * hr], doel: [0, lerp(2.4, sm ? 2.5 : 2.15, h2), 0] }; }
  function bord(g){ g.fillStyle = '#FCDED6'; g.fillRect(130, 384, 764, 128); g.fillStyle = '#14224C'; g.font = '700 92px Poppins, system-ui, sans-serif'; g.fillText('LENTEBEKER', 512, 454); }

  function kleed(soort){
    var T = null, B = soort && window.CBLENTEBEKER;
    return { mist: [0.93, 0.60, 0.50], duur: B ? T_BEKER : 0, shader: shader, puntVs: puntVs, puntFs: puntFs, punten: punten, binnen: binnen, buiten: buiten, lucht: lucht, boompje: boompje, plein: plein, bord: bord, camera: camera,
      boom: function(h, x, z, m, soort, ki){ bloesemboom(h, x, z, m * (soort === 2 ? .86 : 1), ki, false); },
      huis: function(t){ return [0.4 + t * 3, 0.36 + t * 3, 0.6 + t * 2]; }, lampje: function(n){ return [[1, 0.55, 0.38], [1, 0.8, 0.5], [1, 0.72, 0.68]][n % 3]; },
      /* vlek tekent een schaduw op het gras, wit maakt het tekenen daarna weer gewoon. t: { t, tw, van, tot } */
      beker: function(gl, N, m, oog, t, vlek, spoel){ var bk = zacht((t.t - t.van) / 0.4) * (1 - zacht((t.t - t.tot) / 0.5)); if (!B || !N || bk <= 0.02) return; if (!T) T = B.tekenaar(gl, true); if (!T) return;
        N.schoon(); gl.enable(gl.BLEND); vlek([0.35, 0.05, -0.4], 5.4 * bk, [1, 1, 1, 0.75]); vlek([0, 0.055, 0], 3.7 * bk, [1, 1, 1, 1]); spoel(); T.teken(m, oog, { soort: soort, plek: [0, 0.03, 0], maat: 0.92 * bk, draai: 0.35 + t.tw * 0.32, sfeer: 'avond' }); N.schoon(); } };
  }
  function plat(houder, o){
    var el = document.createElement('div'), t = 0, uit = false; el.className = 'cb-intro3d cl-introplat'; el.innerHTML = CBLENTEDECOR.achter({ zon: .2 }) + '<img alt="" src="' + CBLENTE.foto(o.soort === 'zilver' ? 'zilver' : 'goud') + '">' + (o.kaart || '') + '<button type="button" class="cbi-over">Sla over</button>';
    function weg(stil){ if (uit) return; uit = true; clearTimeout(t); el.remove(); if (stil !== true && o.klaar) o.klaar({}); }
    houder.appendChild(el); el.querySelector('.cbi-over').onclick = function(){ weg(); }; t = setTimeout(weg, 5000);
    return { stop: weg, el: el };
  }
  return { kleed: kleed, plat: plat };
})();
