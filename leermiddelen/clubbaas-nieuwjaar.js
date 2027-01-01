/* Clubbaas: het venster van het nieuwjaarscadeau (4 tot en met 8 januari). Het stadion in de nacht, een scorebord dat aftelt van
   2026 naar 2027, vuurwerk in de clubkleuren en een kaart van de speler die beter wordt. Wordt geladen door toonCadeau in
   clubbaas.js; lukt dat niet, dan blijft de gewone doos staan. Alles hier is versiering: het cadeau zelf geeft de server. */
(function(){
  'use strict';
  var CSS = '.cb-nj{background:linear-gradient(rgba(4,7,24,.95),rgba(14,22,62,.93) 70%,rgba(32,42,104,.92))}.cb-nj .nj-lucht{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}.cb-nj .cb-klaag-in{z-index:1;border-color:#D4A93A;background:linear-gradient(#101A47,#1A2760);color:#FBF6F1;box-shadow:0 0 0 5px rgba(212,169,58,.16),0 24px 60px rgba(0,0,0,.55)}.cb-nj .cb-klaag-in h2{font-size:1.45rem;color:#FBF6F1}.cb-nj .cb-hand{color:#F2D649}.cb-nj .cb-link{color:#C9D4F5}.cb-nj .cb-kkies button{color:#14224C}.cb-nj .cb-kkies button:hover,.cb-nj .cb-kkies button:focus-visible{background:#FFF0CF;border-color:#F2D649}.cb-nj .cb-knop:disabled{opacity:.45}' +
    '.cb-nj .cb-kdoos{height:clamp(170px,38dvh,290px);padding-bottom:26px;background:#0B1233;border-color:#33468F}.cb-nj .cb-kdoos::before{display:none}' +
    '.cb-nj .nj-beeld,.cb-nj .nj-vonk{position:absolute;inset:0;width:100%;height:100%}.cb-nj .nj-vonk{z-index:3;pointer-events:none}.cb-nj .cb-k3d{z-index:1;scale:.72}' +
    '.nj-bord{position:absolute;z-index:4;top:12px;left:50%;translate:-50% 0;min-width:118px;padding:5px 14px 6px;border-radius:10px;border:2px solid #4A5FA8;background:#060A1E;color:#F2D649;font:700 2rem/1 Poppins,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.06em;box-shadow:0 6px 18px rgba(0,0,0,.5)}' +
    '.nj-bord small{display:block;margin-bottom:3px;font:600 .68rem/1 Poppins,system-ui,sans-serif;letter-spacing:.04em;color:#C9D4F5}.nj-bord b{display:block;font-weight:700}.nj-bord b.nu{animation:njTik .45s cubic-bezier(.2,1.5,.4,1)}.nj-bord.weg{opacity:0;transition:opacity .25s}' +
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
    var groot = vuur(lucht, kl), klein = vuur(vonk, kl), bord = doos.querySelector('.nj-bord');
    function zet(t, klok){ var b = bord.querySelector('b'); b.textContent = t; if (klok) bord.querySelector('small').textContent = klok; b.classList.remove('nu'); void b.offsetWidth; b.classList.add('nu'); }
    var pak = $('cbKpak'); if (pak) pak.textContent = 'Tel af en pak uit';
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
        zet('2027', '00:00'); bord.classList.add('weg'); kist.classList.add('open'); $('cbKkop').textContent = 'Gelukkig nieuwjaar!'; klein.jaar('2027', 2.5); groot.toon(6000, 5);
        setTimeout(function(){ klein.toon(900); }, 500);
        setTimeout(function(){ if (!laag.isConnected) return; bord.classList.remove('weg'); p.disabled = false; p.click(); }, 2300);
      })();
    });
    function klaar(){
      var t = $('cbKtekst'); if (!t || t.querySelector('.nj-kaart')) return;
      zet('2027', '00:00');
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
