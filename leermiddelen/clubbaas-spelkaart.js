/* Clubbaas: de spelerskaart als verzamelkaart (vanaf update 2.2). Laadt pas als een leerling een speler aantikt; clubbaas-later.js maakt
   het venster en de tekst, dit bestand zet er de kaart in. Alles op de kaart komt echt uit het spel. Vanaf seizoen 2 (update 2.3) staan er de
   zes eigen waardes van een speler op (C.eigen), want vanaf dan speelt de motor ermee.
   De soort kaart volgt uit de kwaliteit: brons, zilver vanaf 60, goud vanaf 70 en ster vanaf 80. Legendes, talenten en het Elftal van
   het jaar hebben een eigen kaart. Mislukt het laden, dan blijft de gewone spelerskaart staan. */
(function(){
  'use strict';
  /* [naam, licht, midden, donker, letters, rand licht, vlak onder de naam, rand donker] */
  var SOORT = {
    brons: ['Brons', '#F3C79B', '#B87444', '#4A2510', '#FFF1E2', '#FBE0C4', '#6B3A1B', '#D9A273'], zilver: ['Zilver', '#FFFFFF', '#D5DCE8', '#5B6880', '#1B2744', '#FFFFFF', '#B4BFD1', '#76839B'],
    goud: ['Goud', '#FFF6CC', '#F3D06A', '#8A5E0C', '#3B2703', '#FFF8DC', '#DDAE3A', '#96690F'], ster: ['Ster', '#3D6BFF', '#1B3AA0', '#060B22', '#FFE9A8', '#FFF0BF', '#0E1A4C', '#D9AE48'],
    talent: ['Talent', '#7DF0B8', '#239A66', '#06301F', '#EFFFF6', '#D9FFEC', '#0C5A3B', '#5FD69F'], legende: ['Legende', '#FFFFFF', '#FBF1D8', '#A57C22', '#4A3206', '#F7E3A6', '#EEDDB2', '#B98D2B'],
    jaar: ['Van het jaar', '#8FB0FF', '#2C5BE8', '#081748', '#FFF3CC', '#FFF0BF', '#1438A0', '#EBC04A']
  };
  var GRENS = [[60, 'zilver', 'een zilveren kaart'], [70, 'goud', 'een gouden kaart'], [80, 'ster', 'een sterrenkaart']];
  var KORT = { KEE: 'KEEPER', VER: 'VERDEDIGER', MID: 'MIDDEN', AAN: 'AANVAL' }, nr = 0;
  var VORM = 'M30 24Q92 30 150 7Q208 30 270 24Q287 30 290 48V334Q290 353 270 361Q204 380 150 413Q96 380 30 361Q10 353 10 334V48Q13 30 30 24Z';
  var CSS = '.cb-spk.spk-nieuw{width:min(880px,calc(100% - 24px))}.spk-nieuw .cb-spk-kop{display:block;padding:0;border:0;background:none}.spk-nieuw .spk-vak{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr)}' +
    '.spk-links{position:relative;display:grid;align-content:start;justify-items:center;gap:12px;padding:26px 24px 22px;background:radial-gradient(90% 55% at 50% 36%,#2F4BA8,#16235A 62%,#0E1740);color:#FBF6F1;border-radius:20px 0 0 20px}' +
    '.spk-rechts{min-width:0}.spk-rechts .cb-spk-kop{padding:22px 22px 0}.spk-rechts .cb-spk-wie{padding-right:84px}' +
    '.spk-podium{width:min(276px,100%);perspective:900px;touch-action:pan-y;cursor:grab}.spk-podium .sk{transform:rotateX(calc(var(--ty,0)*-13deg)) rotateY(calc(var(--tx,0)*17deg));transition:transform .5s cubic-bezier(.2,.8,.3,1);filter:drop-shadow(0 18px 22px rgba(0,0,0,.5))}.spk-podium.volg .sk{transition:transform .08s linear}' +
    '.sk{position:relative;display:block;width:100%;aspect-ratio:300/420;container-type:inline-size;color:var(--i);font-family:Poppins,sans-serif;text-align:center}.sk>svg{position:absolute;inset:0;width:100%;height:100%}' +
    '.sk-kw{position:absolute;left:10.5%;top:11.5%;width:19%;display:grid;justify-items:center}.sk-kw b{font:700 16cqw/.9 Poppins,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.05em}.sk-kw em{margin-top:.6cqw;font:600 7cqw/1 Poppins,sans-serif;font-style:normal}.sk-kw svg{display:block;width:14cqw;height:14cqw;margin-top:12.4cqw}' +
    '.sk-gz{position:absolute;right:6.5%;top:11.5%;width:61%;aspect-ratio:1}.sk-gz svg{display:block;width:100%;height:100%;filter:drop-shadow(0 2cqw 2.4cqw rgba(0,0,0,.4))}' +
    '.sk-nm{position:absolute;left:8%;right:8%;top:55.6%;height:8%;display:grid;place-items:center;font:700 var(--nm,8.4cqw)/1 Poppins,sans-serif;letter-spacing:.02em;text-transform:uppercase;white-space:nowrap}' +
    '.sk-st{position:absolute;left:13%;right:13%;top:66.2%;display:grid;grid-template-columns:1fr 1fr;gap:1.1cqw 9cqw;margin:0}.sk-st div{display:flex;align-items:baseline;justify-content:center;gap:1.8cqw;white-space:nowrap}.sk-st dd{order:-1;margin:0;min-width:9.4cqw;text-align:right;font:700 7.3cqw/1 Poppins,sans-serif;font-variant-numeric:tabular-nums}.sk-st dt{min-width:13cqw;text-align:left;font:500 6.2cqw/1 Poppins,sans-serif}.sk:not(.sk-zes) .sk-st{top:68%;gap:2.6cqw 6cqw}.sk:not(.sk-zes) .sk-st dt{min-width:15cqw;font-size:4.7cqw}' +
    '.sk-srt{position:absolute;left:25%;right:25%;top:87%;font:600 4.5cqw/1 Poppins,sans-serif;letter-spacing:.05em}' +
    '.spk-eig{display:grid;gap:9px;padding:14px;border-radius:14px;background:rgba(131,165,242,.14);box-shadow:inset 0 0 0 1px var(--rand)}.cb-spk .spk-eig h3{margin:0;font:600 1rem/1.3 Poppins,sans-serif;letter-spacing:0;text-transform:none;color:var(--ink)}.spk-eig p{margin:0;font-size:.88rem;line-height:1.45;color:var(--zacht)}.spk-eig ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 18px}.spk-eig li{display:grid;grid-template-columns:1fr auto;gap:3px 8px;font-size:.88rem;color:var(--ink)}.spk-eig li b{font-variant-numeric:tabular-nums}.spk-eig li i{grid-column:1/-1;height:7px;border-radius:7px;background:rgb(var(--op) / .1);overflow:hidden}.spk-eig li i::before{content:"";display:block;height:100%;width:var(--w);border-radius:7px;background:#83A5F2}.spk-eig li.top i::before{background:#EA9836}@media(max-width:420px){.spk-eig ul{grid-template-columns:1fr}}' +
    '.sk .glans{transform:translateX(calc(var(--tx,0)*190px));transition:transform .5s}.spk-podium.volg .glans{transition:none}' +
    '.spk-in .sk{animation:spkIn .75s cubic-bezier(.2,.9,.3,1.1)}@keyframes spkIn{from{transform:translateY(30px) rotateY(-96deg) scale(.86)}60%{transform:rotateY(14deg) scale(1.03)}}.spk-in .glans{animation:spkGl 1.1s .25s both}@keyframes spkGl{from{transform:translateX(-330px)}to{transform:translateX(0)}}' +
    '.spk-meter{width:min(276px,100%);font-size:.86rem;line-height:1.4;text-align:center}.spk-meter span{display:block;height:8px;margin-top:7px;border-radius:9px;background:rgba(251,246,241,.18);overflow:hidden}.spk-meter span i{display:block;height:100%;border-radius:9px;background:#EBC04A}' +
    '.spk-nav{display:flex;gap:8px;justify-content:center;align-items:center}.spk-nav button,.spk-al-kop button{min-height:44px;min-width:44px;padding:0 14px;border:1px solid rgba(251,246,241,.4);border-radius:12px;background:rgba(251,246,241,.08);color:#FBF6F1;font:600 .88rem Poppins,sans-serif;cursor:pointer}.spk-nav button:hover,.spk-al-kop button:hover{background:rgba(251,246,241,.2)}' +
    '.spk-al{padding:20px 22px 26px;background:radial-gradient(90% 60% at 50% 10%,#2F4BA8,#16235A 62%,#0E1740);color:#FBF6F1;min-height:60vh}.spk-al-kop{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.cb-spk .spk-al h2{margin:0;color:#FBF6F1}.spk-al p{margin:4px 0 16px;font-size:.92rem}.spk-al ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(136px,1fr));gap:16px 12px}' +
    '.spk-al li button{display:block;width:100%;padding:0;border:0;background:none;cursor:pointer;transition:transform .2s}.spk-al li button:hover{transform:translateY(-6px) rotate(-1.2deg)}.spk-al .sk-st,.spk-al .sk-srt,.spk-al .onder{display:none}.spk-al .sk-nm{top:59%;font-size:calc(var(--nm,8.4cqw)*1.18)}.spk-al .sk-ps{display:block}.sk-ps{display:none;position:absolute;left:0;right:0;top:71%;font:600 6.6cqw/1 Poppins,sans-serif}' +
    '.cb-spk button:focus-visible{outline:3px solid #EA9836;outline-offset:3px}' +
    '@media(max-width:760px){.spk-nieuw .spk-vak{grid-template-columns:minmax(0,1fr)}.spk-links{border-radius:18px 18px 0 0;padding:58px 16px 18px}.spk-podium{width:min(236px,72vw)}.spk-rechts .cb-spk-kop{position:static}.spk-nieuw .cb-spk-dicht{position:absolute;top:10px;right:10px;margin:0;z-index:3;background:#FBF6F1;color:#14224C}.spk-rechts .cb-spk-kop{padding:16px 16px 0}.spk-rechts .cb-spk-wie{padding:0}.spk-al{padding:16px 14px 22px}.spk-al ul{grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:12px 8px}}' +
    '@media(prefers-reduced-motion:reduce){.spk-in .sk,.spk-in .glans{animation:none}.spk-podium .sk,.sk .glans{transform:none;transition:none}.spk-al li button{transition:none}}';

  var AF = { sn: 'SNE', sc: 'SCH', pa: 'PAS', dr: 'DRI', ve: 'VER', ko: 'KOP', re: 'REF', va: 'VAN', een: '1-1', ho: 'HOG', ui: 'UIT' };
  var DOET = { sn: 'Hij wint een sprint en komt achter de verdediging.', sc: 'Zijn schoten gaan er vaker in.', pa: 'Zijn passes komen vaker aan.', dr: 'Hij komt vaker langs zijn tegenstander.', ve: 'Hij pakt vaker de bal af en houdt schoten tegen.', ko: 'Hij wint hoge ballen en kopt beter.', re: 'Hij stopt meer schoten.', va: 'Hij laat minder ballen los.', een: 'Hij stopt een speler die alleen op hem afkomt.', ho: 'Hij plukt voorzetten en hoekschoppen.', ui: 'Zijn uittrappen komen vaker goed aan.' };
  function waardes(s, K){ return K.C.eigen && K.C.updateAan('2.3') ? K.C.eigen(s.naam, K.linie(s), s.kw) : null; }
  function soort(s, K){
    if (s.legende) return 'legende'; if (s.car && s.car.ej && s.car.ej.length && !(K.elfDicht && K.elfDicht())) return 'jaar'; if (s.jeugd && s.pot > s.kw) return 'talent';
    return s.kw >= 80 ? 'ster' : s.kw >= 70 ? 'goud' : s.kw >= 60 ? 'zilver' : 'brons';
  }
  /* de achtergrond: kristallen achter het hoofd, een rustig vlak onder de naam en een dubbele rand. De scherven liggen vast, dus elke kaart van een soort is gelijk */
  var SCHERF = [[150, 150, 20, 40, 78, 16, .34], [150, 150, 78, 16, 120, 30, .16], [150, 150, 190, 22, 232, 10, .3], [150, 150, 232, 10, 292, 52, .5], [150, 150, 292, 52, 300, 118, .2], [150, 150, 300, 118, 296, 176, .42], [150, 150, 296, 176, 262, 226, .18], [150, 150, 10, 190, 0, 128, .24], [150, 150, 0, 128, 20, 40, .1],
    [236, 74, 262, 34, 286, 78, .55], [262, 34, 300, 20, 286, 78, .28], [246, 128, 280, 102, 292, 150, .5], [280, 102, 300, 96, 292, 150, .22], [206, 52, 222, 26, 238, 58, .4], [40, 62, 66, 30, 78, 70, .22], [20, 168, 44, 140, 52, 190, .26], [232, 186, 262, 160, 270, 206, .36]];
  function plaat(q, k1, k2){
    var id = 'sk' + (++nr), sch = SCHERF.map(function(x, i){ return '<path d="M' + x[0] + ' ' + x[1] + 'L' + x[2] + ' ' + x[3] + 'L' + x[4] + ' ' + x[5] + 'Z" fill="' + (i % 3 === 2 ? q[5] : q[1]) + '" opacity="' + x[6] + '"/>'; }).join('');
    return '<svg viewBox="0 0 300 420" aria-hidden="true"><defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="' + q[2] + '"/><stop offset=".55" stop-color="' + q[6] + '"/><stop offset="1" stop-color="' + q[3] + '"/></linearGradient><linearGradient id="' + id + 'o" x1="0" y1="0" x2="0" y2="1"><stop offset=".36" stop-color="' + q[6] + '" stop-opacity="0"/><stop offset=".57" stop-color="' + q[6] + '"/></linearGradient><linearGradient id="' + id + 'r" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + q[5] + '"/><stop offset=".45" stop-color="' + q[7] + '"/><stop offset=".6" stop-color="' + q[5] + '"/><stop offset="1" stop-color="' + q[7] + '"/></linearGradient><radialGradient id="' + id + 'h" cx=".62" cy=".3" r=".42"><stop stop-color="' + q[1] + '" stop-opacity=".75"/><stop offset="1" stop-color="' + q[1] + '" stop-opacity="0"/></radialGradient><linearGradient id="' + id + 'g"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".42"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="' + id + 'c"><path d="' + VORM + '"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + 'c)"><rect width="300" height="420" fill="url(#' + id + 'a)"/>' + sch + '<rect width="300" height="420" fill="url(#' + id + 'h)"/><rect width="300" height="420" fill="url(#' + id + 'o)"/></g>' +
      '<g class="onder" fill="none" stroke="' + q[7] + '" stroke-width="1.4"><path d="M44 271H256M150 281V343M112 359H188"/></g>' +
      '<g class="vlag"><path d="M45 126H60V148H45Z" fill="' + k1 + '"/><path d="M60 126H76L69 137L76 148H60Z" fill="' + k2 + '"/><path d="M45 126H76L69 137L76 148H45Z" fill="none" stroke="' + q[7] + '" stroke-width="1.2"/></g>' +
      '<path d="' + VORM + '" fill="none" stroke="' + q[3] + '" stroke-width="9"/><path d="' + VORM + '" fill="none" stroke="url(#' + id + 'r)" stroke-width="5"/><path d="' + VORM + '" fill="none" stroke="url(#' + id + 'r)" stroke-width="1.3" transform="translate(150 210) scale(.935 .952) translate(-150 -210)"/>' +
      '<g clip-path="url(#' + id + 'c)"><g class="glans"><path d="M60 -20H230L150 440H-20Z" fill="url(#' + id + 'g)"/></g></g></svg>';
  }
  /* o: { s, K, kit, club } */
  function kaart(o){
    var s = o.s, K = o.K, C = K.C, q = SOORT[soort(s, K)], c = o.club || {}, car = s.car || {}, pos = K.linie(s), ok = function(k, a){ return /^#[0-9a-f]{6}$/i.test(k || '') ? k : a; }, k1 = ok(c.k1, '#204ECF'), k2 = ok(c.k2, '#FBF6F1');
    var deel = s.naam.split(' '), naam = s.naam.length > 15 && deel.length > 1 ? deel.slice(1).join(' ') : s.naam, st = [[car.w || 0, (car.w || 0) === 1 ? 'duel' : 'duels']];
    if (pos !== 'KEE') st.push([car.g || 0, (car.g || 0) === 1 ? 'goal' : 'goals']); if (car.cl && pos !== 'KEE') st.push([car.a || 0, (car.a || 0) === 1 ? 'assist' : 'assists']);
    if (car.cn) st.push([(car.c / car.cn / 10).toFixed(1).replace('.', ','), 'cijfer']); if (pos === 'KEE' && car.b) st.push([(+car.b.c).toFixed(1).replace('.', ','), 'beste']); if (st.length < 4 && s.fit != null && o.eigen) st.push([Math.round(s.fit), 'fitheid']);
    var eig = waardes(s, K);
    return '<span class="sk' + (eig ? ' sk-zes' : '') + '" style="--i:' + q[4] + ';--nm:' + Math.min(8.2, 100 / Math.max(9, naam.length)).toFixed(2) + 'cqw">' + plaat(q, k1, k2) + '<span class="sk-gz">' + (window.AVATAR ? (o.kit ? C.gezichtTenue(s.naam, 160, o.kit) : AVATAR.svg(s.naam, 160)) : '') + '</span>' +
      '<span class="sk-kw"><b>' + s.kw + '</b><em>' + K.esc(C.rolVan(s)) + '</em>' + (c.logo ? C.clubLogo(c, 48) : '') + '</span><span class="sk-nm">' + K.esc(naam) + '</span>' +
      '<dl class="sk-st">' + (eig ? eig.w.map(function(x){ return [x[2], AF[x[0]]]; }) : st.slice(0, 4)).map(function(x){ return '<div><dt>' + x[1] + '</dt><dd>' + x[0] + '</dd></div>'; }).join('') + '</dl><span class="sk-ps">' + KORT[pos] + '</span><span class="sk-srt">' + (eig ? eig.stijl : q[0]) + '</span></span>';
  }
  function stijl(){ if (document.getElementById('cbSpkStijl')) return; var e = document.createElement('style'); e.id = 'cbSpkStijl'; e.textContent = CSS; document.head.appendChild(e); }
  function kantel(p){
    if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var zet = function(x, y){ p.style.setProperty('--tx', x.toFixed(3)); p.style.setProperty('--ty', y.toFixed(3)); };
    p.addEventListener('pointermove', function(e){ var r = p.getBoundingClientRect(); p.classList.add('volg'); p.classList.remove('spk-in'); zet(Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)), Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1))); });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(function(n){ p.addEventListener(n, function(e){ if (n === 'pointerup' && e.pointerType === 'mouse') return; p.classList.remove('volg'); zet(0, 0); }); });
  }
  /* d: het venster van clubbaas-later.js. o: { s, K, kit, club, eigen, open(id) } */
  window.CBSPELKAART = function(d, o){
    stijl(); var K = o.K, s = o.s, kop = d.querySelector('.cb-spk-kop'), lijf = d.querySelector('.cb-spk-lijf'), vak = document.createElement('div'), links = document.createElement('div'), rechts = document.createElement('div');
    d.classList.add('spk-nieuw'); vak.className = 'spk-vak'; links.className = 'spk-links'; rechts.className = 'spk-rechts';
    var lijst = o.eigen ? K.club.spelers.slice().sort(function(a, b){ return b.kw - a.kw; }) : [], i = lijst.map(function(x){ return x.id; }).indexOf(s.id), g = soort(s, K), vlg = GRENS.filter(function(x){ return s.kw < x[0]; })[0], van = vlg ? (vlg[0] === 60 ? 40 : vlg[0] - 10) : 0, meter = '';
    if (o.eigen && !s.huur && vlg && /brons|zilver|goud/.test(g)) meter = '<div class="spk-meter">Nog <b>' + (vlg[0] - s.kw) + (vlg[0] - s.kw === 1 ? ' punt' : ' punten') + '</b> tot ' + vlg[2] + '<span><i style="width:' + Math.max(4, Math.min(100, (s.kw - van) / (vlg[0] - van) * 100)).toFixed(0) + '%"></i></span></div>';
    links.innerHTML = '<div class="spk-podium spk-in">' + kaart(o) + '</div>' + meter + (i >= 0 && lijst.length > 1 ? '<div class="spk-nav"><button type="button" data-spkga="-1" aria-label="Vorige speler"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 2.5L4.5 8L10 13.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><button type="button" data-spkal="1">Al je kaarten</button><button type="button" data-spkga="1" aria-label="Volgende speler"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 2.5L11.5 8L6 13.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></div>' : '');
    var eig = waardes(s, K);
    if (eig) lijf.insertAdjacentHTML('afterbegin', '<section class="spk-eig" aria-label="Zijn waardes"><h3>' + eig.stijl + '</h3><p>Valt op door <b>' + K.C.EIGNAAM[eig.top].toLowerCase() + '</b>. ' + DOET[eig.top] + '</p><ul>' + eig.w.map(function(x){ return '<li' + (x[0] === eig.top ? ' class="top"' : '') + '><span>' + x[1] + '</span><b>' + x[2] + '</b><i style="--w:' + x[2] + '%" aria-hidden="true"></i></li>'; }).join('') + '</ul></section>');
    links.querySelector('.sk').setAttribute('aria-hidden', 'true'); var gz = kop.querySelector('.cb-spk-gz'); if (gz) gz.remove();
    rechts.appendChild(kop); rechts.appendChild(lijf); vak.appendChild(links); vak.appendChild(rechts); d.insertBefore(vak, d.firstChild); kantel(links.querySelector('.spk-podium'));
    var ga = function(n){ o.open(lijst[(i + n + lijst.length) % lijst.length].id); };
    d.addEventListener('keydown', function(e){ if (i < 0 || !vak.isConnected || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowLeft'){ e.preventDefault(); ga(-1); } else if (e.key === 'ArrowRight'){ e.preventDefault(); ga(1); } });
    d.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-spkga')) ga(+b.getAttribute('data-spkga'));
      else if (b.hasAttribute('data-spkkies')) o.open(b.getAttribute('data-spkkies'));
      else if (b.hasAttribute('data-spkal')){
        var tel = {}; lijst.forEach(function(x){ var n = SOORT[soort(x, K)][0]; tel[n] = (tel[n] || 0) + 1; });
        var al = document.createElement('div'); al.className = 'spk-al';
        al.innerHTML = '<div class="spk-al-kop"><h2 tabindex="-1">Al je kaarten</h2><button type="button" data-spkdicht="1">Sluiten</button></div><p>' + Object.keys(tel).map(function(n){ return n + ': <b>' + tel[n] + '</b>'; }).join(' &nbsp; ') + '</p><ul>' + lijst.map(function(x){ return '<li><button type="button" data-spkkies="' + K.esc(x.id) + '" aria-label="' + K.esc(x.naam) + ', kwaliteit ' + x.kw + ', ' + SOORT[soort(x, K)][0] + '">' + kaart({ s: x, K: K, kit: o.kitVan(x), club: o.club, eigen: true }) + '</button></li>'; }).join('') + '</ul>';
        vak.replaceWith(al); d.removeAttribute('aria-labelledby'); d.setAttribute('aria-label', 'Al je kaarten'); d.scrollTop = 0; al.querySelector('h2').focus({ preventScroll: true });
      }
    });
  };
  window.CBSPELKAART.soort = soort; window.CBSPELKAART.kaart = kaart;
})();
