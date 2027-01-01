/* Clubbaas: het venster van het nieuwjaarscadeau (4 tot en met 8 januari). Het stadion in de nacht, een scorebord dat aftelt van
   2026 naar 2027, vuurwerk in de clubkleuren en een kaart van de speler die beter wordt. Wordt geladen door toonCadeau in
   clubbaas.js; lukt dat niet, dan blijft de gewone doos staan. Alles hier is versiering: het cadeau zelf geeft de server. */
(function(){
  'use strict';
  var CSS = '.cb-nj{background:linear-gradient(rgba(4,7,24,.95),rgba(14,22,62,.93) 70%,rgba(32,42,104,.92))}.cb-nj .nj-lucht{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}.cb-nj .cb-klaag-in{z-index:1;border-color:#D4A93A;background:linear-gradient(#101A47,#1A2760);color:#FBF6F1;box-shadow:0 0 0 5px rgba(212,169,58,.16),0 24px 60px rgba(0,0,0,.55)}.cb-nj .cb-klaag-in h2{font-size:1.45rem;color:#FBF6F1}.cb-nj .cb-hand{color:#F2D649}.cb-nj .cb-link{color:#C9D4F5}.cb-nj .cb-kkies button{color:#14224C}.cb-nj .cb-kkies button:hover,.cb-nj .cb-kkies button:focus-visible{background:#FFF0CF;border-color:#F2D649}.cb-nj .cb-knop:disabled{opacity:.45}' +
    '.cb-nj .cb-kdoos{height:clamp(170px,38dvh,290px);padding-bottom:26px;background:#0B1233;border-color:#33468F}.cb-nj .cb-kdoos::before{display:none}' +
    '.cb-nj .nj-beeld,.cb-nj .nj-vonk{position:absolute;inset:0;width:100%;height:100%}.cb-nj .nj-vonk{z-index:3;pointer-events:none}.cb-nj .cb-k3d{z-index:1;scale:.72}.cb-nj .echt .cb-k3d{visibility:hidden}.nj-model{position:absolute;z-index:2;inset:0;width:100%;height:100%;cursor:grab;touch-action:pan-y}.nj-model:active{cursor:grabbing}.cb-nj.kies .nj-model{display:none}' +
    '.nj-bord{position:absolute;z-index:4;top:12px;left:50%;translate:-50% 0;min-width:118px;padding:5px 14px 6px;border-radius:10px;border:2px solid #4A5FA8;background:#060A1E;color:#F2D649;font:700 2rem/1 Poppins,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.06em;box-shadow:0 6px 18px rgba(0,0,0,.5)}' +
    '.cb-nj.uit .nj-bord{top:8px;min-width:0;padding:4px 12px;font-size:1.25rem}.cb-nj.uit .nj-bord small{display:none}.nj-bord small{display:block;margin-bottom:3px;font:600 .68rem/1 Poppins,system-ui,sans-serif;letter-spacing:.04em;color:#C9D4F5}.nj-bord b{display:block;font-weight:700}.nj-bord b.nu{animation:njTik .45s cubic-bezier(.2,1.5,.4,1)}.nj-bord.weg{opacity:0;transition:opacity .25s}' +
    '.nj-licht{animation:njLicht 5s ease-in-out infinite alternate}.nj-ster{animation:njLicht 3s ease-in-out infinite alternate}' +
    '.cb-nj.kies .cb-kdoos{height:112px;padding-bottom:0}.cb-nj.kies .cb-k3d{display:none}.cb-nj.kies .nj-bord{top:26px}' +
    '.nj-kaart{display:flex;align-items:center;gap:12px;margin:2px auto 8px;padding:10px 14px;max-width:330px;box-sizing:border-box;border-radius:14px;border:1.5px solid #D4A93A;background:#0B1233;color:#FBF6F1;text-align:left;animation:njTik .5s cubic-bezier(.2,1.4,.4,1) both}' +
    '.nj-kaart .g{flex:none;display:grid;place-items:center;width:54px;height:54px;border-radius:50%;background:#FBF6F1}.nj-kaart .g>*{zoom:1.5}.nj-kaart .n{flex:1;min-width:0;font-weight:600;line-height:1.2}.nj-kaart .n small{display:block;margin-top:3px;font-weight:600;color:#F2D649}' +
    '.nj-kaart .k{font:700 1.9rem/1 Poppins,system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#F2D649}' +
    '@keyframes njTik{from{transform:scale(1.35);opacity:.2}to{transform:none;opacity:1}}@keyframes njLicht{from{opacity:.55}to{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.nj-bord b.nu,.nj-licht,.nj-ster,.nj-kaart{animation:none}}';
  function rust(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches); }
  /* een vaste reeks toevalsgetallen: het plaatje is elke keer gelijk */
  function reeks(z){ return function(){ z = (z * 16807) % 2147483647; return z / 2147483647; }; }

  function beeld(k1, k2){
    var r = reeks(2027), h = '', i, x, b;
    for (i = 0; i < 46; i++) h += '<circle' + (i % 4 ? '' : ' class="nj-ster" style="animation-delay:-' + (i % 7) * .6 + 's"') + ' cx="' + (r() * 400).toFixed(0) + '" cy="' + (r() * 120).toFixed(0) + '" r="' + (.6 + r() * .9).toFixed(1) + '" fill="#FBF6F1" opacity="' + (.4 + r() * .6).toFixed(1) + '"/>';
    /* de stad achter het stadion, met licht achter de ramen */
    for (x = -6; x < 400; x += 22 + r() * 10){
      b = 22 + r() * 12; var t = 112 + r() * 34; h += '<path d="M' + x.toFixed(0) + ' 190V' + t.toFixed(0) + 'h' + b.toFixed(0) + 'V190z" fill="#121B47"/>';
      for (i = 0; i < 5; i++) h += '<rect x="' + (x + 4 + (i % 3) * 7).toFixed(0) + '" y="' + (t + 7 + (i > 2 ? 12 : 0)).toFixed(0) + '" width="3.4" height="5" fill="' + (r() > .45 ? '#F2C649' : '#26346E') + '"/>';
    }
    /* de tribune: een boog vol publiek in de clubkleuren */
    h += '<path d="M14 214V158Q200 116 386 158V214z" fill="#1D2B66"/><path d="M14 158Q200 116 386 158L386 166Q200 124 14 166z" fill="#4A5FA8"/>';
    for (var rij = 0; rij < 5; rij++) for (i = 0; i < 44; i++){
      x = 22 + i * 8.2 + (rij % 2) * 4; var y = 173 + rij * 8 - 37 * (1 - Math.pow((x - 200) / 186, 2)) * .98; if (r() < .12) continue;
      h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.5" fill="' + [k1, k2, '#FBF6F1', '#83A5F2'][Math.floor(r() * 4)] + '" opacity=".85"/>';
    }
    h += '<path d="M0 232V200Q200 168 400 200V232z" fill="#2F8F4E"/><path d="M0 214Q200 182 400 214V224Q200 192 0 224z" fill="#38A35B"/><path d="M112 232Q200 186 288 232" fill="none" stroke="#FBF6F1" stroke-width="2" opacity=".75"/>';
    [[44, 1], [356, -1]].forEach(function(m){
      h += '<path class="nj-licht" d="M' + m[0] + ' 66L' + (m[0] + m[1] * 250) + ' 232H' + (m[0] + m[1] * 40) + 'z" fill="url(#njStraal)"/><path d="M' + m[0] + ' 70V182" stroke="#4A5FA8" stroke-width="4"/><rect x="' + (m[0] - 15) + '" y="52" width="30" height="20" rx="3" fill="#33468F"/>';
      for (i = 0; i < 6; i++) h += '<circle cx="' + (m[0] - 9 + (i % 3) * 9) + '" cy="' + (i > 2 ? 67 : 58) + '" r="3.1" fill="#FFF6D0"/>';
    });
    return '<svg class="nj-beeld" viewBox="0 0 400 232" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="njLucht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070B26"/><stop offset=".6" stop-color="#1B2A6B"/><stop offset="1" stop-color="#3A3F8F"/></linearGradient>' +
      '<linearGradient id="njStraal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D0" stop-opacity=".34"/><stop offset="1" stop-color="#FFF6D0" stop-opacity="0"/></linearGradient></defs><rect width="400" height="232" fill="url(#njLucht)"/>' + h + '</svg>';
  }

  /* vuurwerk op een canvas. Zacht oplichten in plaats van flitsen, en niet meer dan 700 vonken tegelijk. Kan het apparaat het niet bijhouden (gem), dan minder vonken zonder gloed */
  function vuur(cv, kleuren){
    var c = cv.getContext('2d'), P = [], B = [], tot = 0, volgende = 0, laatst = 0, loopt = false, maat = 1, gem = 16;
    function pas(){ var d = Math.min(1.5, gem > 30 ? 1 : window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)){ cv.width = Math.round(w * d); cv.height = Math.round(h * d); } c.setTransform(d, 0, 0, d, 0, 0); maat = Math.max(.55, Math.min(1.25, Math.min(w, h) / 520)); return [w, h]; }
    function pijl(w, h){ var x = w * (.08 + Math.random() * .84), y = h * (.1 + Math.random() * .36); B.push({ x: x + (Math.random() - .5) * 40, y: h + 6, dx: x, dy: y, t: 0, d: .55 + Math.random() * .3, k: kleuren[Math.floor(Math.random() * kleuren.length)], s: Math.random() }); }
    function knal(b){
      var n = Math.round((b.s > .6 ? 48 : 72) * Math.min(1, maat + .2)), i, v, h; if (gem > 30) n = Math.round(n * .5); if (P.length + n > (gem > 30 ? 220 : 700)) return;
      for (i = 0; i < n; i++){ h = i / n * 6.283; v = (b.s > .6 ? (i % 3 ? 210 : 120) : 50 + Math.random() * 190) * maat; P.push({ x: b.dx, y: b.dy, vx: Math.cos(h) * v, vy: Math.sin(h) * v, t: 0, d: 1.2 + Math.random() * .8, k: i % 5 ? b.k : '#FFF6D0', r: (1.3 + Math.random()) * Math.max(.8, maat) }); }
    }
    function stap(nu){
      if (!cv.isConnected){ loopt = false; return; }
      var dt = Math.min(.05, (nu - laatst) / 1000 || .016), m = pas(), w = m[0], h = m[1], echt = nu - laatst; laatst = nu; if (echt < 400) gem += (echt - gem) * .1; c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      if (nu < tot && nu > volgende){ pijl(w, h); if (Math.random() < .35) pijl(w, h); volgende = nu + 170 + Math.random() * 240; }
      B = B.filter(function(b){ b.t += dt; var p = Math.min(1, b.t / b.d), e = 1 - Math.pow(1 - p, 2), q = Math.max(0, e - .09), X = function(v){ return b.x + (b.dx - b.x) * v; }, Y = function(v){ return b.y + (b.dy - b.y) * v; };
        c.globalAlpha = .9; c.strokeStyle = '#FFE9A8'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(q), Y(q)); c.lineTo(X(e), Y(e)); c.stroke(); if (p >= 1) knal(b); return p < 1; });
      P = P.filter(function(p){
        p.t += dt; if (p.t > p.d) return false;
        if (p.zx !== undefined){ /* een vonk die naar zijn plek in 2027 vliegt */
          var e = 1 - Math.pow(1 - Math.min(1, p.t / .7), 3), uit = Math.max(0, p.t - p.d + .5) * 2; c.globalAlpha = (1 - uit) * (.75 + .25 * Math.sin(p.t * 9 + p.f)); c.fillStyle = p.k; c.beginPath(); c.arc(p.x + (p.zx - p.x) * e, p.y + (p.zy - p.y) * e + uit * 14, p.r, 0, 6.3); c.fill(); return true; }
        p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + 62 * dt * maat; p.x += p.vx * dt; p.y += p.vy * dt;
        c.globalAlpha = Math.pow(1 - p.t / p.d, 1.2) * Math.min(1, .12 + p.t * 5); c.strokeStyle = p.k; c.lineWidth = p.r * 1.5; c.beginPath(); c.moveTo(p.x - p.vx * .1, p.y - p.vy * .1); c.lineTo(p.x, p.y); c.stroke(); if (gem > 30) return true; c.globalAlpha *= .22; c.lineWidth = p.r * 5; c.stroke(); return true; });
      c.globalAlpha = 1;
      if (nu < tot || P.length || B.length) requestAnimationFrame(stap); else { loopt = false; c.clearRect(0, 0, w, h); }
    }
    function start(){ if (!loopt){ loopt = true; laatst = performance.now(); requestAnimationFrame(stap); } }
    return {
      toon: function(ms, meteen){ var m = pas(); for (var i = 0; i < (meteen || 0); i++) pijl(m[0], m[1]); tot = Math.max(tot, performance.now() + ms); start(); },
      jaar: function(s, duur){
        var m = pas(), w = m[0], h = m[1], k = document.createElement('canvas'), g = k.getContext('2d'), px = Math.min(w / 3, h * .42), st = Math.max(3.4, px / 24), d, x, y; k.width = Math.ceil(w); k.height = Math.ceil(px * 1.2);
        g.font = '800 ' + px + 'px Poppins,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(s, w / 2, px * .62); d = g.getImageData(0, 0, k.width, k.height).data;
        for (y = 0; y < k.height; y += st) for (x = 0; x < k.width; x += st) if (d[(Math.floor(y) * k.width + Math.floor(x)) * 4 + 3] > 128) P.push({ x: w / 2 + (Math.random() - .5) * 50, y: h * .74, zx: x, zy: y + h * .03, t: -Math.random() * .25, d: duur, f: Math.random() * 6, k: Math.random() < .8 ? '#F2D649' : '#FFF6D0', r: st * .4 });
        start();
      }
    };
  }

  /* ---------- het cadeau als 3D-model: papier in de clubkleuren, een satijnen strik, een kaartje met de clubnaam. Uit de doos komen
     een bal en munten. Een klein eigen WebGL-beeld; lukt dat niet, dan geeft model() null en blijft de doos van css staan ---------- */
  var VS = 'attribute vec3 p,n,k;attribute vec3 u;uniform mat4 V,M;varying vec3 P,N,K,U;void main(){vec4 w=M*vec4(p,1.);P=w.xyz;N=mat3(M)*n;K=k;U=u;gl_Position=V*w;}';
  var FS = '#extension GL_OES_standard_derivatives:enable\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 P,N,K,U;uniform sampler2D T;uniform vec3 O;uniform float G;uniform mat3 R;' +
    /* de bal uit de wedstrijden (FS_BAL in clubbaas-3d.js): vijfhoeken en zeshoeken. x: hoe zwart, y: hoe ver van een naad */
    'vec2 bal(vec3 n){vec3 a=abs(n);float v=max(a.y*.850651+a.x*.525731,max(a.z*.850651+a.y*.525731,a.x*.850651+a.z*.525731))*1.064699,z1=0.,z2=0.,d;' +
    ['dot(a,vec3(.57735))', 'a.z*.9341724+a.x*.3568221', 'a.z*.9341724-a.x*.3568221', 'a.y*.9341724+a.z*.3568221', 'a.y*.9341724-a.z*.3568221', 'a.x*.9341724+a.y*.3568221', 'a.x*.9341724-a.y*.3568221'].map(function(e){ return 'd=(' + e + ')*1.09295;if(d>z1){z2=z1;z1=d;}else if(d>z2)z2=d;'; }).join('') +
    'float p=(v-z1)/.7+.036;return vec2(p,p>0.?p:min(-p,(z1-z2)/.78));}' +
    'void main(){vec3 n=normalize(N),v=normalize(O-P);if(dot(n,v)<0.)n=-n;vec3 k=K;float g=.12,s=24.,e=0.;' +
    'if(U.z>4.5){float d=length(U.xy*2.-1.);if(U.z>5.5){float x=U.x*2.-1.,h=U.y;float w=.34+.62*h;float a=smoothstep(w,w*.2,abs(x))*(1.-h)*(1.-h);a*=.75+.25*sin(x/w*9.+h*2.);gl_FragColor=vec4(vec3(1.,.84,.42)*a*G*.85,0.);return;}gl_FragColor=vec4(0.,.01,.04,.55*smoothstep(1.,.2,d));return;}' +
    'if(U.z<.5){k=texture2D(T,U.xy).rgb;g=.32;s=46.;}else if(U.z<1.5){g=.75;s=34.;}else if(U.z<2.5){vec2 q=bal(normalize(K));float w=.012,h=smoothstep(0.,.11,q.y);' +
    '\n#ifdef GL_OES_standard_derivatives\nw=max(fwidth(q.x),.006);\n#endif\n' +
    /* de panelen staan een beetje bol: de helling bij de naad draait het licht mee */
    'vec3 m=normalize(K),y=vec3(.03,0.,0.);vec3 b=vec3(smoothstep(0.,.11,bal(normalize(m+y)).y),smoothstep(0.,.11,bal(normalize(m+y.yxy)).y),smoothstep(0.,.11,bal(normalize(m+y.yyx)).y))-h;b=R*b;n=normalize(n-.42*(b-n*dot(b,n)));' +
    'k=mix(vec3(1.,.985,.965),vec3(.055,.085,.2),smoothstep(-w,w,q.x));k*=mix(.3,1.,smoothstep(.006,.04+w,q.y));g=.42;s=70.;}else if(U.z<3.5){e=G*(1.-clamp(P.y/1.5,0.,1.)*.45);g=0.;}else{g=1.;s=50.;}' +
    'vec3 l1=normalize(vec3(-.55,.8,.62)),l2=normalize(vec3(.8,.55,.35)),r=reflect(-v,n);float d1=max(dot(n,l1),0.),d2=max(dot(n,l2),0.);' +
    'vec3 c=k*(vec3(.2,.23,.36)+vec3(.22,.24,.3)*(n.y*.5+.5)+vec3(1.,.96,.86)*d1*.85+vec3(.55,.66,1.)*d2*.34);' +
    'float h1=pow(max(dot(r,l1),0.),s),h2=pow(max(dot(r,l2),0.),s*.6),f=pow(1.-max(dot(n,v),0.),3.);float w=smoothstep(.1,.9,r.y)*.5+smoothstep(.55,.62,r.x)*smoothstep(.95,.6,r.x)*.35;' +
    'c+=g*(mix(vec3(1.),k*1.5,.35)*h1*1.1+vec3(.6,.72,1.)*h2*.5+k*w*.55+vec3(.5,.6,.95)*f*.5);' +
    'c+=vec3(1.,.72,.26)*(U.z>1.5&&U.z<2.5?k:vec3(1.))*G*.5*max(0.,1.-length(P-vec3(0.,1.7,0.))/1.9)*step(1.35,P.y)*(.4+.6*max(0.,-n.y*.5+.5));c=mix(c,vec3(1.,.86,.46)*(1.1-.25*U.x),e);gl_FragColor=vec4(c/(1.+max(c-.85,0.)*.6),1.);}';
  function hex(k){ return [1, 3, 5].map(function(i){ return parseInt(k.slice(i, i + 2), 16) / 255; }); }
  function papier(k1, k2, naam){
    var c = document.createElement('canvas'), g = c.getContext('2d'), x, y, i; c.width = 1024; c.height = 512;
    g.fillStyle = k1; g.fillRect(0, 0, 512, 512); g.save(); g.beginPath(); g.rect(0, 0, 512, 512); g.clip();
    g.globalAlpha = .16; g.fillStyle = k2; for (i = -512; i < 512; i += 64){ g.beginPath(); g.moveTo(i, 512); g.lineTo(i + 32, 512); g.lineTo(i + 544, 0); g.lineTo(i + 512, 0); g.fill(); } g.globalAlpha = 1;
    for (y = 0; y < 5; y++) for (x = 0; x < 5; x++){
      var a = 44 + x * 106 + (y % 2 ? 53 : 0), b = 44 + y * 106; g.save(); g.translate(a, b); g.rotate((x * 7 + y * 5) % 6 * .35);
      if ((x + y) % 2){ g.fillStyle = k2; g.beginPath(); for (i = 0; i < 10; i++){ var h = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 11 : 25; g.lineTo(Math.cos(h) * q, Math.sin(h) * q); } g.fill(); }
      else { g.fillStyle = '#FBF6F1'; g.beginPath(); g.arc(0, 0, 23, 0, 7); g.fill(); g.fillStyle = '#14224C'; for (i = 0; i < 6; i++){ var m = i ? 20 : 0, n = (i - 1) * 1.2566, o; g.beginPath(); for (o = 0; o < 5; o++) g.lineTo(Math.cos(n) * m + Math.cos(o * 1.2566 + n) * (i ? 7 : 9), Math.sin(n) * m + Math.sin(o * 1.2566 + n) * (i ? 7 : 9)); g.save(); g.clip(); g.beginPath(); g.arc(0, 0, 23, 0, 7); g.fill(); g.restore(); } g.strokeStyle = '#14224C'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 22.5, 0, 7); g.stroke(); }
      g.restore();
    }
    g.restore();
    /* het kaartje */
    g.fillStyle = '#FBF6F1'; g.fillRect(512, 0, 512, 512); g.strokeStyle = '#D4A93A'; g.lineWidth = 12; g.strokeRect(534, 22, 468, 212); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#F26749'; g.font = '600 50px Poppins,system-ui,sans-serif'; g.fillText('Voor', 768, 76);
    g.fillStyle = '#14224C'; i = 88; do { g.font = '700 ' + i + 'px Poppins,system-ui,sans-serif'; i -= 4; } while (i > 26 && g.measureText(naam).width > 420); g.fillText(naam, 768, 158);
    return c;
  }
  function bouw(lint){
    var PI = Math.PI;
    function doe(f){ var d = []; function vlak(a, b, c, e, n, k, u, m){ var q = [a, b, c, a, c, e], ui = [0, 1, 2, 0, 2, 3]; q.forEach(function(p, i){ var j = ui[i], nn = n.length === 4 ? n[j] : n, kk = k.length === 4 ? k[j] : k, uu = u ? u[j] : [0, 0]; d.push(p[0], p[1], p[2], nn[0], nn[1], nn[2], kk[0], kk[1], kk[2], uu[0], uu[1], m); }); } f(vlak, d); return new Float32Array(d); }
    /* een doos met ronde hoeken: een rondje punten, met randen die naar boven en onder ook rond zijn */
    function doos(vlak, w, y0, y1, r, dak){
      var R = [], i, j, s = 5; for (i = 0; i < 4; i++) for (j = 0; j <= s; j++){ var h = i * PI / 2 + j / s * PI / 2; R.push([Math.cos(h), Math.sin(h), (i === 0 || i === 3 ? 1 : -1) * (w - r), (i < 2 ? 1 : -1) * (w - r)]); }
      var L = [[y0, r, 1, 0]];
      for (i = dak ? 0 : 5; i <= 5; i++){ var t = i / 5 * PI / 2; L.push(dak ? [y1 - r + Math.sin(t) * r, Math.cos(t) * r, Math.cos(t), Math.sin(t)] : [y1, r, 1, 0]); }
      for (i = 0; i < L.length - 1; i++) for (j = 0; j < R.length; j++){
        var a = R[j], b = R[(j + 1) % R.length], A = L[i], B = L[i + 1], P = function(q, l){ return [q[2] + q[0] * l[1], l[0], q[3] + q[1] * l[1]]; }, N = function(q, l){ return [q[0] * l[2], l[3], q[1] * l[2]]; },
          z = Math.abs(a[1] + b[1]) > Math.abs(a[0] + b[0]), U = function(p){ return [Math.min(.498, Math.max(.002, .25 + (z ? p[0] : p[2]) / (w * 2) * .49)), Math.min(.998, Math.max(.002, .5 - (p[1] - .8) / (w * 2) * .98 + (dak ? .1 : 0)))]; };
        var p0 = P(a, A), p1 = P(b, A), p2 = P(b, B), p3 = P(a, B); vlak(p0, p1, p2, p3, [N(a, A), N(b, A), N(b, B), N(a, B)], [1, 1, 1], [U(p0), U(p1), U(p2), U(p3)], 0);
      }
      if (dak){ var e = w - r; vlak([-e, y1, -e], [e, y1, -e], [e, y1, e], [-e, y1, e], [0, 1, 0], [1, 1, 1], [[.02, .04], [.48, .04], [.48, .96], [.02, .96]], 0); }
    }
    function band(vlak, punten, half, zij, k){ /* een lint langs punten [x, y, z, nx, ny, nz], zij: de breedterichting. Licht bol, zodat het glanst als satijn */
      for (var i = 0; i < punten.length - 1; i++) for (var j = 0; j < 4; j++){ var a = punten[i], b = punten[i + 1], q = function(p, v){ var o = .018 * (1 - v * v); return [p[0] + zij[0] * half * v + p[3] * o, p[1] + p[4] * o, p[2] + zij[2] * half * v + p[5] * o]; }, n = function(p, v){ return [p[3] + zij[0] * v * .45, p[4], p[5] + zij[2] * v * .45]; }, v0 = j / 2 - 1, v1 = v0 + .5; vlak(q(a, v0), q(a, v1), q(b, v1), q(b, v0), [n(a, v0), n(a, v1), n(b, v1), n(b, v0)], k, null, 1); }
    }
    function lus(vlak, hoek, L, H, W, til, k){
      var c = Math.cos(hoek), s = Math.sin(hoek), n = 26, rij = [], i, j; for (i = 0; i <= n; i++){ var t = i / n, o = (1 - Math.cos(2 * PI * t)) / 2, x = L * Math.pow(o, .82), y = H * Math.sin(2 * PI * t) * (.35 + .65 * o) + x * til, w = W * (.26 + .74 * Math.pow(Math.sin(PI * t), .8)); rij.push([x, y, w]); }
      var nm = rij.map(function(q, i){ var a = rij[Math.max(0, i - 1)], b = rij[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
      for (i = 0; i < n; i++) for (j = 0; j < 4; j++){ var P = function(a, v){ var q = rij[a], b = nm[a], kr = .05 * (1 - v * v), x = q[0] + b[0] * kr, z = q[2] * v; return [x * c - z * s, q[1] + b[1] * kr, x * s + z * c]; }, N = function(a, v){ var b = nm[a]; return [b[0] * c - v * .4 * s, b[1], b[0] * s + v * .4 * c]; }, v0 = j / 2 - 1, v1 = v0 + .5; vlak(P(i, v0), P(i, v1), P(i + 1, v1), P(i + 1, v0), [N(i, v0), N(i, v1), N(i + 1, v1), N(i + 1, v0)], k, null, 1); }
    }
    function bol(vlak, r, sy, k, m){ var a, b, N = m === 2 ? 30 : 12; for (a = 0; a < N; a++) for (b = 0; b < N * 2; b++){ var p = function(i, j){ var h = i / N * PI, q = j / N * PI; return [Math.sin(h) * Math.cos(q), Math.cos(h), Math.sin(h) * Math.sin(q)]; }, q = [p(a, b), p(a, b + 1), p(a + 1, b + 1), p(a + 1, b)], x = q.map(function(v){ return [v[0] * r, v[1] * r * sy, v[2] * r]; }); vlak(x[0], x[1], x[2], x[3], q, m === 2 ? q : k, null, m); } }
    var donker = lint.map(function(v){ return v * .78; }), W = .96, B = .19, H = 1.5, D = 1.05, e = .012;
    return {
      bak: doe(function(vlak){
        doos(vlak, W, 0, H, .07, false);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(q){ band(vlak, [[q[0] * (W + e), 0, q[1] * (W + e), q[0], 0, q[1]], [q[0] * (W + e), H, q[1] * (W + e), q[0], 0, q[1]]], B, [q[1], 0, q[0]], lint); var w = W - .05, a = [q[0] * w - q[1] * w, .05, q[1] * w + q[0] * w], b = [q[0] * w + q[1] * w, .05, q[1] * w - q[0] * w]; vlak(a, b, [b[0], H, b[2]], [a[0], H, a[2]], [-q[0], 0, -q[1]], [.5, .2, .1], [[0, 0], [1, 0], [1, 1], [0, 1]], 3); });
        var w = W - .05; vlak([-w, .05, -w], [w, .05, -w], [w, .05, w], [-w, .05, w], [0, 1, 0], [1, .8, .4], null, 3);
        for (var s = 0; s < 4; s++){ var c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], a = c[s], b = c[(s + 1) % 4], o = W - .02; vlak([a[0] * o, H, a[1] * o], [b[0] * o, H, b[1] * o], [b[0] * w, H, b[1] * w], [a[0] * w, H, a[1] * w], [0, 1, 0], [.95, .9, .82], null, 2.6); }
      }),
      deksel: doe(function(vlak){
        doos(vlak, D, 0, .42, .07, true); var w = D - .05; vlak([-w, .33, -w], [w, .33, -w], [w, .33, w], [-w, .33, w], [0, -1, 0], [.95, .88, .76], null, 2.6);
        [[1, 0], [0, 1]].forEach(function(q, z){ var l = D + e, t = .42 + e + z * .006, r = .06, p = [], i; p.push([-l, 0, 0, -1, 0, 0]); for (i = 0; i <= 5; i++){ var h = i / 5 * PI / 2; p.push([-l + r - Math.cos(h) * r, t - r + Math.sin(h) * r, 0, -Math.cos(h), Math.sin(h), 0]); } for (i = 5; i >= 0; i--){ h = i / 5 * PI / 2; p.push([l - r + Math.cos(h) * r, t - r + Math.sin(h) * r, 0, Math.cos(h), Math.sin(h), 0]); } p.push([l, 0, 0, 1, 0, 0]);
          band(vlak, p.map(function(v){ return [v[0] * q[0], v[1], v[0] * q[1], v[3] * q[0], v[4], v[3] * q[1]]; }), B, [q[1], 0, q[0]], lint); });
      }),
      strik: doe(function(vlak){
        lus(vlak, .35, .98, .34, .27, .42, lint); lus(vlak, .35 + PI, .98, .34, .27, .42, lint); lus(vlak, .35 + PI / 2, .78, .28, .24, .55, donker); lus(vlak, .35 - PI / 2, .78, .28, .24, .55, donker); lus(vlak, 1.1, .6, .26, .2, 1.15, lint); lus(vlak, 1.1 + PI, .6, .26, .2, 1.15, lint);
        /* twee losse einden, met een punt eruit geknipt */
        [[.95, 1.05], [-.55, 1.12]].forEach(function(q){ var c = Math.cos(q[0]), s = Math.sin(q[0]), n = 12, i, P = function(t, v){ var x = q[1] * t, y = .05 + Math.sin(t * 7) * .05 * t, w = .09 + .1 * t; return [x * c - w * v * s, y, x * s + w * v * c]; }, N = function(t){ var h = -Math.cos(t * 7) * .35 * t; return [h * c, 1, h * s]; }; for (i = 0; i < n; i++){ var a = i / n, b = (i + 1) / n, in1 = i === n - 1 ? .9 : b; vlak(P(a, -1), P(a, 0), P(in1, 0), P(b, -1), [N(a), N(a), N(b), N(b)], lint, null, 1); vlak(P(a, 0), P(a, 1), P(b, 1), P(in1, 0), [N(a), N(a), N(b), N(b)], lint, null, 1); } });
        bol(function(a, b, c, e, n, k, u, m){ var o = function(p){ return [p[0], p[1] + .14, p[2]]; }; vlak(o(a), o(b), o(c), o(e), n, k, u, m); }, .19, .8, lint, 1);
      }),
      kaart: doe(function(vlak){ var b = .62, h = .31, z = .012, g = [.93, .88, .8]; vlak([-b, -h, z], [b, -h, z], [b, h, z], [-b, h, z], [0, 0, 1], [1, 1, 1], [[.502, .498], [.998, .498], [.998, .002], [.502, .002]], 0); vlak([-b, -h, -z], [b, -h, -z], [b, h, -z], [-b, h, -z], [0, 0, -1], g, null, 2.6); [[-b, 1], [b, 1]].forEach(function(q){ vlak([q[0], -h, -z], [q[0], h, -z], [q[0], h, z], [q[0], -h, z], [1, 0, 0], g, null, 2.6); }); vlak([-.012, h, 0], [.012, h, 0], [.012, h + .34, -.02], [-.012, h + .34, -.02], [0, 0, 1], lint, null, 1); }),
      bal: doe(function(vlak){ bol(vlak, .68, 1, null, 2); }),
      munt: doe(function(vlak){ var n = 28, r = .2, d = .035, i, g = [1, .78, .26], g2 = [.86, .6, .14]; for (i = 0; i < n; i++){ var a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, p = function(h, q, z){ return [Math.cos(h) * q, Math.sin(h) * q, z]; }; [1, -1].forEach(function(s){ vlak([0, 0, s * d * .6], p(a, r * .76, s * d * .6), p(b, r * .76, s * d * .6), [0, 0, s * d * .6], [0, 0, s], g2, null, 4); vlak(p(a, r * .76, s * d), p(a, r, s * d), p(b, r, s * d), p(b, r * .76, s * d), [0, 0, s], g, null, 4); }); vlak(p(a, r, -d), p(b, r, -d), p(b, r, d), p(a, r, d), [p(a, 1, 0), p(b, 1, 0), p(b, 1, 0), p(a, 1, 0)], g, null, 4); } }),
      schaduw: doe(function(vlak){ vlak([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [0, 1, 0], [0, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], 5); }),
      straal: doe(function(vlak){ vlak([-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0], [0, 0, 1], [0, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], 6); })
    };
  }
  function keer(a, b){ var o = [], i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return o; }
  function plek(x, y, z, s){ s = s || [1, 1, 1]; return [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, x, y, z, 1]; }
  function draai(as, h){ var c = Math.cos(h), s = Math.sin(h); return as === 'y' ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : as === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function model(vak, k1, k2, naam, stil){
    var cv = document.createElement('canvas'), gl = null; cv.className = 'nj-model'; cv.setAttribute('aria-hidden', 'true');
    try { gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); } catch (e){} if (!gl) return null;
    gl.getExtension('OES_standard_derivatives'); var pr = gl.createProgram(), ok = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].every(function(q){ var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(pr, s); return gl.getShaderParameter(s, gl.COMPILE_STATUS); }); gl.linkProgram(pr);
    if (!ok || !gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    /* goud lint, behalve op geel papier: dan donkerblauw */
    var a = hex(k1), geel = a[0] > .7 && a[1] > .5 && a[2] < .45, lint = geel ? [.14, .24, .62] : [1, .74, .2], V = bouw(lint), L = {}, U = {}, n; ['p', 'n', 'k', 'u'].forEach(function(q){ L[q] = gl.getAttribLocation(pr, q); gl.enableVertexAttribArray(L[q]); }); ['V', 'M', 'O', 'G', 'T', 'R'].forEach(function(q){ U[q] = gl.getUniformLocation(pr, q); });
    for (n in V){ var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, V[n], gl.STATIC_DRAW); V[n] = { b: b, n: V[n].length / 12 }; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, papier(k1, k2, naam)); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function(q){ gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); gl.generateMipmap(gl.TEXTURE_2D);
    gl.enable(gl.DEPTH_TEST); vak.appendChild(cv);
    var open = 0, geest = 0, begin = performance.now(), vorig = begin, gem = 16, sleep = 0, pak = null, weg = false;
    function zet(naam2, M){ var v = V[naam2]; gl.bindBuffer(gl.ARRAY_BUFFER, v.b); [['p', 3, 0], ['n', 3, 12], ['k', 3, 24], ['u', 3, 36]].forEach(function(q){ gl.vertexAttribPointer(L[q[0]], q[1], gl.FLOAT, false, 48, q[2]); }); gl.uniformMatrix4fv(U.M, false, M); if (naam2 === 'bal') gl.uniformMatrix3fv(U.R, false, [M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]]); gl.drawArrays(gl.TRIANGLES, 0, v.n); }
    function zacht(f){ f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); }
    function teken(nu){
      var d = gem > 30 ? 1 : Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return; if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var t = stil ? 1.2 : (nu - begin) / 1000, o = open ? (stil ? 9 : (nu - open) / 1000) : 0, f = 1 / Math.tan(.24), as = w / h, O = [0, 3.3, 10.4], kx = Math.atan2(O[1] - 1.75, O[2]), P = [f / as, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.02, -1, 0, 0, -.4, 0], Z = keer(P, keer(draai('x', kx), plek(-O[0] - zacht((o - .16) / .95) * (as < 1.45 ? .85 : .6), -O[1], -O[2])));
      if (!pak) sleep *= .96; var gr = -.62 + Math.sin(t * .7) * .16 + sleep, val = stil ? 1 : Math.min(1, t / .55), stuit = open || val >= 1 ? 0 : Math.pow(1 - val, 2) * 2.4;
      /* even inveren, dan springt het deksel weg. Dicht: elke paar tellen een klein wiebeltje, alsof er iets in zit */
      var wie = open || stil ? 0 : Math.max(0, Math.sin(t * 1.9) - .86) * Math.sin(t * 34) * .28, druk = open ? Math.sin(Math.min(1, o / .22) * Math.PI) * .12 : 0, B = keer(keer(plek(0, stuit, 0), draai('y', gr)), keer(draai('z', wie), plek(0, 0, 0, [1 + druk * .5, 1 - druk, 1 + druk * .5])));
      gl.uniformMatrix4fv(U.V, false, Z); gl.uniform3fv(U.O, O); geest = open ? zacht((o - .15) / .4) : 0; gl.uniform1f(U.G, geest * (.86 + .14 * Math.sin(t * 5)));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); zet('schaduw', plek(.1, .005, .1, [1.75, 1, 1.5])); 
      var p = zacht((o - .16) / .95), dx = 1.98 * p, D = open ? keer(keer(plek(dx, 1.42 * (1 - p) + .98 * p + Math.sin(p * Math.PI) * 2.1, .55 * p), draai('y', gr * (1 - p) - .35 * p)), keer(draai('z', -p * (1.12 + Math.PI * 2)), plek(0, -.2 * p, 0))) : keer(B, plek(0, 1.42 + Math.abs(wie) * .5, 0));
      if (open) zet('schaduw', plek(dx, .004, .5, [1.2 * p + .01, 1, .9 * p + .01])); gl.depthMask(true); gl.disable(gl.BLEND);
      zet('bak', B); zet('deksel', D); zet('strik', keer(D, plek(0, .44, 0))); zet('kaart', keer(keer(B, plek(.5, 1.0, 1.04)), draai('z', -.16 + Math.sin(t * 1.3) * .05)));
      if (open){
        var s = zacht((o - .35) / .8), e = s + Math.sin(Math.min(1, Math.max(0, (o - .35) / .8)) * Math.PI) * .18; zet('bal', keer(keer(plek(0, .74 + 1.56 * e + Math.sin(t * 2) * .05 * s, 0), draai('z', .3)), keer(draai('y', t * 1.1), draai('x', .5))));
        for (var i = 0; i < 16; i++){ var q = o - .3 - (i % 8) * .09, h0 = i * 2.4 + .4, v = 4.3 + (i * 37 % 10) * .17, r = .75 + (i * 53 % 10) * .1, y = .9 + v * q - 4.4 * q * q, x, z, af; if (q <= 0) continue; af = (v + Math.sqrt(v * v + 4 * 4.4 * .86)) / 8.8; if (q > af){ q = af; y = .045; } x = Math.cos(h0) * r * q; z = Math.sin(h0) * r * q * .8 + .25 * q; if (y < 1.45 && Math.abs(x) < 1.15 && Math.abs(z) < 1.15 && q > .4){ z = (z < 0 ? -1 : 1) * 1.3; } zet('munt', keer(plek(x, y, z), q === af ? keer(draai('y', h0), draai('x', Math.PI / 2)) : keer(draai('y', q * 5 + i), draai('x', q * 7 + i)))); }
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); zet('straal', plek(0, 1.35, 0, [1.9, 3.1 * geest + .01, 1])); gl.depthMask(true); gl.disable(gl.BLEND);
      }
    }
    function lus2(nu){ if (!cv.isConnected){ var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return; } if (weg) return; var d = nu - vorig; vorig = nu; if (d < 400) gem += (d - gem) * .08; teken(nu); requestAnimationFrame(lus2); }
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); weg = true; cv.remove(); vak.classList.remove('echt'); });
    cv.addEventListener('pointerdown', function(e){ pak = { x: e.clientX, s: sleep }; try { cv.setPointerCapture(e.pointerId); } catch (f){} }); cv.addEventListener('pointermove', function(e){ if (pak){ sleep = pak.s + (e.clientX - pak.x) / 90; if (stil) teken(0); } }); ['pointerup', 'pointercancel'].forEach(function(q){ cv.addEventListener(q, function(){ pak = null; }); });
    if (stil){ teken(0); if (window.ResizeObserver) new ResizeObserver(function(){ if (!weg) teken(0); }).observe(cv); } else requestAnimationFrame(lus2);
    vak.classList.add('echt'); return { open: function(al){ open = performance.now() - (al ? 250 : 0); if (stil) teken(0); } };
  }

  window.CBNJ = function(laag, club){
    var doos = laag.querySelector('.cb-kdoos'), kist = doos && doos.querySelector('.cb-k3d'), in2 = laag.querySelector('.cb-klaag-in'); if (!kist || laag.classList.contains('cb-nj')) return;
    if (!document.getElementById('njStijl')){ var st = document.createElement('style'); st.id = 'njStijl'; st.textContent = CSS; document.head.appendChild(st); }
    var k1 = /^#[0-9a-f]{6}$/i.test(club.k1) ? club.k1 : '#F26749', k2 = /^#[0-9a-f]{6}$/i.test(club.k2) ? club.k2 : '#83A5F2', stil = rust(), al = false, gezicht = '', wissel = null, $ = function(id){ return laag.querySelector('#' + id); };
    /* een donkere clubkleur zie je niet tegen de nacht: die wordt lichter */
    function licht(k){ var v = [1, 3, 5].map(function(i){ return parseInt(k.slice(i, i + 2), 16); }), l = .3 * v[0] + .59 * v[1] + .11 * v[2], m = l < 110 ? (110 - l) / 160 : 0; return 'rgb(' + v.map(function(x){ return Math.round(x + (255 - x) * m); }).join() + ')'; }
    var kl = [licht(k1), licht(k2), '#F2D649', '#FBF6F1'];
    laag.classList.add('cb-nj');
    doos.insertAdjacentHTML('afterbegin', beeld(kl[0], kl[1]) + '<div class="nj-bord"><small>23:59</small><b>2026</b></div>');
    var lucht = document.createElement('canvas'), vonk = document.createElement('canvas'); lucht.className = 'nj-lucht'; vonk.className = 'nj-vonk'; lucht.setAttribute('aria-hidden', 'true'); laag.insertBefore(lucht, in2); doos.appendChild(vonk);
    var groot = vuur(lucht, kl), klein = vuur(vonk, kl), bord = doos.querySelector('.nj-bord'), mdl = null;
    try { mdl = model(doos, /^#[0-9a-f]{6}$/i.test(club.k1) ? k1 : '#204ECF', k2, String(club.naam || 'je club'), stil); } catch (e){ doos.classList.remove('echt'); var mc = doos.querySelector('.nj-model'); if (mc) mc.remove(); }
    function zet(t, klok){ var b = bord.querySelector('b'); b.textContent = t; if (klok) bord.querySelector('small').textContent = klok; b.classList.remove('nu'); void b.offsetWidth; b.classList.add('nu'); }
    var pak = $('cbKpak'); if (pak && !stil) pak.textContent = 'Tel af en pak uit';
    /* eerst aftellen, dan pas gaat de klik door naar het spel */
    laag.addEventListener('click', function(e){
      var kies = e.target.closest('[data-kkies]');
      if (kies){ var s = kies.lastElementChild, k = /(\d+) wordt (\d+)/.exec(kies.textContent); gezicht = [].filter.call(kies.children, function(x){ return x !== s; }).map(function(x){ return x.outerHTML; }).join(''); wissel = k && { naam: kies.querySelector('b').textContent, van: +k[1], naar: +k[2] }; return; }
      var p = e.target.closest('#cbKpak'); if (!p || al) return;
      if (stil){ al = true; zet('2027', '00:00'); return; }
      e.stopPropagation(); al = true; p.disabled = true; $('cbKkop').textContent = 'Tel mee af!'; var n = 3;
      (function tik(){
        if (!laag.isConnected) return;
        if (n){ zet(String(n), '23:59:5' + (10 - n)); n--; setTimeout(tik, 700); return; }
        zet('2027', '00:00'); bord.classList.add('weg'); kist.classList.add('open'); if (mdl) mdl.open(); $('cbKkop').textContent = 'Gelukkig nieuwjaar!'; klein.jaar('2027', 2.5); groot.toon(6000, 5);
        setTimeout(function(){ klein.toon(900); }, 500);
        setTimeout(function(){ if (!laag.isConnected) return; bord.classList.remove('weg'); p.disabled = false; p.click(); }, 2300);
      })();
    });
    function klaar(){
      var t = $('cbKtekst'); if (!t || t.querySelector('.nj-kaart')) return;
      zet('2027', '00:00'); if (mdl) mdl.open(true);
      if (wissel){
        var d = document.createElement('div'); d.className = 'nj-kaart'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<span class="g">' + gezicht + '</span><span class="n"><span></span><small>+' + (wissel.naar - wissel.van) + ' kwaliteit</small></span><span class="k"></span>';
        d.querySelector('.n span').textContent = wissel.naam; var g = d.querySelector('.k'), v = stil ? wissel.naar : wissel.van; g.textContent = v; t.insertBefore(d, t.firstChild);
        (function op(){ g.textContent = v; if (v < wissel.naar){ v++; setTimeout(op, 450); } })();
      }
      if (!stil){ groot.toon(8000, 6); klein.toon(5000, 2); }
    }
    new MutationObserver(function(){ if (laag.classList.contains('uit')) klaar(); }).observe(laag, { attributes: true, attributeFilter: ['class'] });
    if (laag.classList.contains('uit')) klaar();
  };
})();
