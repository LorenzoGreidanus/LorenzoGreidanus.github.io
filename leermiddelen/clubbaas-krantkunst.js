/* ============================================================================
   CLUBBAAS, DE KRANT: de krantenfoto's (2.2). window.CBKRANTKUNST = { plaat(a, vb, H), bij(a), soort(a) }.
   plaat geeft '' als er niets past: dan tekent clubbaas-krant.js de oude plaat. bij is het bijschrift. H: de tekenhulpen uit
   clubbaas-krant.js; H.zonder laat de uitslag weg. Een tekening toont alleen wat er echt gebeurde, zie feiten() en kies().
   Grapjes alleen bij naamloze supporters, de bal en de paal. Brede plaatjes snijden y 160 tot 455 uit: wat telt staat daarbinnen.
   ============================================================================ */
(function(){
  'use strict';
  var STAAL = '#9FAACC', JAS = '#4A5A8C', NACHT = '#14224C', ROOM = '#FBF6F1', OKER = '#EA9836', KORAAL = '#F26749', GEEL = '#F2D649', LICHT = '#83A5F2', uid = 0;
  var HUID = ['#F7CFB0', '#E9AE82', '#C98A57', '#94603A'];
  function hash(s){ var h = 2166136261; for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; }
  function zaad(a){ return (a.clubs || []).map(function(c){ return c && c.naam; }).join('|') + '|' + (a.score || []).join('-') + '|' + (a.ronde || '') + '|' + (a.film || {}).m; }
  var PUNT = ' stroke-dasharray="2 17"';
  function f(n){ return +n.toFixed(1); }
  /* korte hulpen: vulkleur, rand (donker), groep op een plek en tekst */
  function F(k){ return ' fill="' + k + '"'; }
  function N(w, k){ return ' stroke="' + (k || NACHT) + '" stroke-width="' + w + '" stroke-linejoin="round"'; }
  function G(x, y, rot, m){ return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + (m || 1) + ')">'; }
  function D(d){ return '<path d="' + d + '"'; }
  function R(x, y, w, h, rx){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '"'; }
  function S(x, y, m, t, k){ return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="600" font-size="' + m + '" fill="' + (k || ROOM) + '">' + t + '</text>'; }

  /* ---------- wat is er gebeurd? ---------- */
  function zinnen(l){ return l.filter(Boolean).join(' ').replace(/([.!?”])\s+/g, '$1\n').split('\n'); }
  /* de grootste achterstand van de winnaar, als die in de tekst staat. Uitslagen van eerder tellen niet mee */
  function achter(a, k){
    var b = null, s = a.score;
    zinnen(a.tekst || []).forEach(function(z){
      if (/vorige|eerder|seizoen|duel|ronde/i.test(z)) return;
      z.replace(/(^|[^\w-])(\d{1,2})-(\d{1,2})(?![\w-])(?! (?:voor|achter)\b)/g, function(m, v, x, y){ x = [+x, +y]; if (x[0] <= s[0] && x[1] <= s[1] && x[1 - k] - x[k] > (b ? b[1 - k] - b[k] : 0)) b = x; return m; });
    });
    return b;
  }
  function feiten(a){
    var s = a.score, F = a.film || {}, fo = a.foto || {}, t = zinnen([a.intro].concat(a.tekst || [])), alles = [a.kop].concat(t).join(' '), d = { s: s, k: s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1, goal: F.s === 'goal' ? F : null };
    var m = /scoorde (twee|drie|vier|vijf|zes|zeven) keer/.exec(fo.bij || ''); d.n = m ? { twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7 }[m[1]] : 0;
    d.held = fo.naam && fo.k != null ? { n: fo.naam, k: fo.k } : d.goal ? { n: F.naam, k: F.k } : null;
    /* de goal met het hoofd: niet verwarren met een kopbal op de paal of in de handen van de keeper */
    d.kop = !!d.goal && !d.n && t.some(function(z){ return z.indexOf(F.naam) >= 0 && /kopt|kopbal|met het hoofd/.test(z) && !/paal|lat\b|naast|keeper/.test(z); });
    /* paal of lat: staat er een in de kop, dan die */
    d.hout = /\blat\b/i.test(a.kop || '') ? 'lat' : /\bpaal\b/i.test(a.kop || '') ? 'paal' : ''; d.inkop = !!d.hout;
    t.forEach(function(z){ var q = /(?:raakte?|schiet|kopt|tegen|op|bots|[Oo]ei,) (?:.* )?de (paal|lat)[.,!]/.exec(z); if (q && !d.hout && !/“/.test(z)) d.hout = q[1]; });
    d.achter = d.k >= 0 ? achter(a, d.k) : null;
    m = /[Kk]eeper ((?:(?:[^a-z\s.,:][^\s,:]*|de|van|der|den|el|ten|ter) )+)(?:hield de nul|kreeg geen goal tegen)/.exec(alles); d.nul = m ? m[1].trim() : '';
    d.red = /redding|houdt .{3,14} schoten tegen|houdt de nul|standbeeld/i.test(a.kop || '');
    m = /(?:Samen schoten ze|samen) (\d+) keer/.exec(alles); d.sch = m ? +m[1] : 0;
    return d;
  }
  /* het tafereel. Wat bijzonder is gaat voor; is er meer bijzonder, dan kiest het vaste zaad */
  function kies(a, zonder){
    if (/^(tribune|bal)$/.test(a.vorm)) return a.vorm;
    if (!a.score || (a.clubs || []).length < 2 || /^(regel|brieven|column|gerucht|transfer|talent|svw|voorbeschouwing)$/.test(a.soort)) return '';
    var d = feiten(a), g = d.goal, l = [], w, z = hash(zaad(a)), naast = Math.abs(d.s[0] - d.s[1]);
    var hoe = !g ? '' : g.sh === 'pen' ? 'pen' : g.sh === 'vrij' ? 'vrij' : d.kop ? 'kopbal' : g.sh === 'hoek' ? 'hoek' : '';
    if (a.soort === 'fotoweek') return hoe || (g ? ['net', 'glij'][z % 2] : '');
    if (a.pens) return zonder ? 'pen' : 'pens';
    w = a.film && a.film.s === 'redding';
    if (!d.s[0] && !d.s[1]) return zonder ? (w ? 'redding' : '') : d.hout ? d.hout : w && (d.sch > 15 || z % 2) ? 'redding' : 'regen';
    if (d.inkop) return d.hout;
    w = function(x, ja){ if (ja) l.push(x); };
    if (!zonder){ w('comeback', d.achter && d.achter[1 - d.k] - d.achter[d.k] > 1); w('stunt', a.stunt); w('ladder', d.k >= 0 && naast > 3); }
    w('ballen', d.n > 2); w('klok', g && g.m >= 85);
    if (l.length) return l[z % l.length];
    if (!zonder){ w('comeback', d.achter); w('ladder', naast === 3 && d.k >= 0); }
    w('redding', d.red && d.k >= 0); w(d.hout, d.hout); w(hoe, hoe);
    if (!l.length){ w('wip', !zonder && d.k < 0); w('ballen', d.n === 2); if (d.held){ w('net', g); w('glij', 1); w('hoop', d.k === d.held.k); } }
    return l.length ? l[z % l.length] : '';
  }

  /* ---------- het bijschrift ---------- */
  var BIJ = {
    tribune: ['Opa en Noor zitten op hun vaste plek.', 'Opa heeft koffie. Noor heeft de popcorn.'],
    bal: ['De bal vertelt nu zelf hoe het ging.', 'Iedereen schopt hem. Nu praat hij terug.'],
    paal: ['De paal deed vandaag ook mee.', 'Zo klinkt dat dus: boing.', 'Een paar centimeter verder en het was raak.'],
    lat: ['De lat deed vandaag ook mee.', 'Zo klinkt dat dus: boing.', 'Een paar centimeter lager en het was raak.'],
    redding: ['Bijna raak. Maar bijna telt niet.', 'Deze bal ging er niet in.', 'Hier stond een keeper in de weg.'],
    regen: ['Nul goals. Deze supporter haalt zijn slaap in.', 'Het bleef 0-0. Niet iedereen bleef wakker.'],
    klok: ['Minuut {m}. Wie al naar huis was, miste dit.', 'Het was al minuut {m} toen deze bal erin ging.'],
    comeback: ['Eerst {o}, daarna {s}. Het bord had het er druk mee.', 'Van {o} naar {s}. Het bord moest flink draaien.'],
    ballen: ['{n} goals van {h}, dus ook {n} ballen.', 'Tel maar na: {n} ballen voor {h}.'],
    pen: ['Elf meter. Een bal. En iedereen houdt zijn adem in.', 'Een strafschop: de stip, de bal en het doel.'],
    pens: ['Pas na de strafschoppen was er een winnaar.'],
    ladder: ['{w} goals: daar heb je een trap voor nodig.', 'Elke goal een trede. Het werden er {w}.'],
    kopbal: ['Scoren kan ook met je hoofd.', 'Goed gemikt, en geen voet gebruikt.'],
    hoek: ['Uit deze hoek kwam de goal.', 'Een hoekschop: druk voor het doel.'],
    vrij: ['Een muur helpt. Behalve deze keer.', 'Vier man op een rij. De bal vond toch een weg.'],
    net: ['Zo ziet een goal eruit vanuit het net.', 'De bal ligt erin. Het net weet er alles van.'],
    glij: ['Goal van {h}. De bal moet even bijkomen.', '{h} scoorde, en de tribune gaat staan.'],
    hoop: ['Goal van {h}. Nu is het feest bij de club.', '{h} scoorde. Hoeveel hoofden tel jij hier?'],
    stunt: ['Deze tribune keek twee keer naar het scorebord.', 'De popcorn schrok er ook van.'],
    wip: ['Niemand won, dus de wip blijft recht.', 'Even zwaar: {s}.']
  };
  function bij(a, zonder){
    var k = kies(a, zonder); if (!k || !BIJ[k]) return '';
    var d = a.score ? feiten(a) : {}, l = BIJ[k], t = l[hash(zaad(a) + 'bij') % l.length], g = ['Nul', 'Een', 'Twee', 'Drie', 'Vier', 'Vijf', 'Zes', 'Zeven', 'Acht', 'Negen', 'Tien', 'Elf', 'Twaalf'];
    var top = Math.max.apply(0, a.score || [0]), v = { m: (a.film || {}).m, o: (d.achter || []).join('-'), s: (a.score || []).join('-'), n: g[d.n] || '', w: g[top] || top, h: (d.held || {}).n };
    return t.replace(/\{(\w)\}/g, function(m, x, i){ var y = String(v[x]); return i && !/[.!?] $/.test(t.slice(0, i)) && x !== 'h' ? y.toLowerCase() : y; });
  }

  /* ---------- losse onderdelen ---------- */
  function P(r,h){ h = h*Math.PI/180; return f(Math.cos(h)*r)+' '+f(Math.sin(h)*r); }
  /* de bal: een keer in defs (straal 50), daarna met use */
  function balDef(id){
    var v = '',n = '',i,h; for (i = 0; i<5; i++){ h = -90+i*72; v += 'M'+P(50,h-21)+'A50 50 0 0 1 '+P(50,h+21)+'L'+P(37,h+15)+'L'+P(31,h)+'L'+P(37,h-15)+'Z'; n += 'M'+P(17,h+36)+'L'+P(33,h+36)+'M'+P(33,h+36)+'L'+P(37,h+15)+'M'+P(33,h+36)+'L'+P(37,h+57); }
    return '<radialGradient id="g'+id+'" cx=".36" cy=".28" r=".8"><stop offset=".35" stop-color="#fff"/><stop offset=".78" stop-color="#E4E6F2"/><stop offset="1" stop-color="#9FAACC"/></radialGradient><g id="b'+id+'"><circle r="50" fill="url(#g'+id+')"/><path d="'+n+'"'+N(2.4,'#8791B5')+' fill="none" stroke-linecap="round"/><path d="'+v+'M'+[-54,18,90,162,234].map(function(x){ return P(17,x); }).join('L')+'Z"'+F(NACHT)+N(2)+'/><circle r="49" fill="none"'+N(3)+'/></g>';
  }
  function sch(x,y,rx,o){ return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+f(rx*.17)+'"'+F('#0B1029')+' opacity="'+(o||.38)+'"/>'; }
  function pad(d,k,w,o){ return '<path d="'+d+'" fill="none" stroke="'+(k||ROOM)+'" stroke-width="'+(w||5)+'" stroke-linecap="round" stroke-linejoin="round"'+(+o ? ' opacity="'+o+'"' : o||'')+'/>'; }
  function hand(x,y,m,k,rot){ return G(x,y,rot,m)+D('M-12 14C-17 4 -16 -5 -12 -13C-9 -19 -4 -18 -3 -12C-2 -21 5 -21 6 -12C10 -18 15 -14 14 -7L12 3C18 -2 23 2 18 8C14 14 10 18 8 22H-10Z')+F(k)+N(3)+'/>'+D('M-10 17H9')+N(3)+'/></g>'; }
  function duo(x,y,p,q,m,k,rot){ return hand(x,y,m,k,-rot)+hand(p,q,m,k,rot); }
  function ster(x,y,r,k){ var d = '',i; for (i = 0; i<20; i++) d += (i ? 'L' : 'M')+P(i%2 ? r : r*(i%4 ? 1.55 : 1.3),i*18); return '<path transform="translate('+x+' '+y+')" d="'+d+'Z"'+F(k)+'/>'; }
  function net(x,y,w,h,n,m){ var d = '',i; for (i = 0; i<=n; i++) d += 'M'+f(x+w*i/n)+' '+y+'V'+(y+h); for (i = 0; i<=m; i++) d += 'M'+x+' '+f(y+h*i/m)+'h'+w; return pad(d,ROOM,1.6,.42); }
  function goal(x,y,w,h,dik){ return '<path d="M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z"'+F('#0B1029')+' opacity=".3"/>'+net(x,y,w,h,Math.round(w/22),Math.round(h/20))+pad('M'+x+' '+(y+h)+'V'+y+'h'+w+'v'+h,STAAL,dik+3)+pad('M'+x+' '+(y+h)+'V'+y+'h'+w+'v'+h,ROOM,dik); }
  function zzz(x,y,m){ return G(x,y,0,m)+pad('M0 0h12L0 15h13M17 -20h16L17 -1h18M38 -46h21L38 -21h24',ROOM,4.5)+'</g>'; }
  function pop(x,y,rot,m){ return G(x,y,rot,m)+'<g'+F(ROOM)+N(3)+'><circle cx="-22" cy="-32" r="13"/><circle cx="2" cy="-40" r="14"/><circle cx="24" cy="-31" r="13"/><circle cx="-6" cy="-26" r="12"'+F(GEEL)+'/></g>'+D('M-38 -26H38L28 46H-28Z')+F(ROOM)+N(4)+'/>'+D('M-20 -24L-15 44H-5L-7 -24ZM7 -24L5 44H15L20 -24Z')+F(KORAAL)+'/></g>'; }
  function confetti(r,k,n){ var g = '',i; k = [k,ROOM,GEEL]; for (i = 0; i<n; i++) g += '<rect x="'+f(-240+r()*1200)+'" y="'+f(20+r()*330)+'" width="8" height="13" rx="2" transform="rotate('+f(r()*60-30)+')" fill="'+k[i%3]+'"/>'; return g; }

  /* een rij mensen is een streepjeslijn: elk streepje van nul lang met ronde eindjes is een hoofd. Zo blijft een volle tribune klein */
  function publiek(r,kl,licht){
    var g = '',i,j,y,st,s,q;
    for (i = 0; i<9; i++){
      st = 15+i*1.5; y = 74+i*27+i*i*.35; s = [[],[],[]];
      for (j = 0; j<22; j++){ q = r(); if (q<.95) s[q<.5 ? 0 : q<.78 ? 1 : 2].push(j*st+r()*3); }
      s.forEach(function(p,j){
        if (!p.length) return;
        var a = '<path d="M'+f(p[0]-270+i%2*8)+' ',b = 'H990" stroke-linecap="round" stroke-dasharray="'+p.map(function(x,n){ return '0 '+f((n+1<p.length ? p[n+1] : p[0]+22*st)-x); }).join(' ')+'" stroke="';
        g += a+f(y+st*.78)+b+kl[j]+'" stroke-width="'+f(st*1.06)+'"/>'+a+f(y)+b+HUID[(i+j*(i%3+1))%4]+'" stroke-width="'+f(st*.66)+'"/>';
      });
      g += '<path d="M-260 '+f(y+st*1.45)+'H980"'+N(5,'#0B1029')+' opacity=".55"/>';
    }
    return '<g fill="none" opacity="'+(licht||.8)+'">'+g+'</g>';
  }
  var BORD = ['BROODJE BAL','DIT BORD IS TE HUUR','PATAT MET','WARME SOKKEN','FLUITJES HALVE PRIJS','KOFFIE, LAUW','DE CLUBBAAS COURANT'];
  /* het stadion: o.kl de kleuren van het publiek, o.h de hoogte van de grasrand, o.vaag maakt de tribune rustiger */
  function stadion(id,r,o){
    var h = o.h||338,i,g,n = Math.floor(r()*7),w = [];
    g = '<rect x="-260" width="1240" height="480" fill="url(#l'+id+')"/>'+publiek(r,o.kl,o.vaag);
    g += '<rect x="-260" width="1240" height="'+h+'" fill="url(#s'+id+')"/>';
    for (i = 0; i<2; i++) g += '<g transform="translate('+(i ? 660 : 60)+' 34) scale('+(i ? -1 : 1)+' 1)"><path d="M-36 0L40 446H560L36 0Z" fill="url(#k'+id+')"/><circle r="120" fill="url(#h'+id+')"/>'+D('M-30 -8H30M-30 6H30')+N(10,'#FFF6DC')+' stroke-linecap="round" stroke-dasharray="0 15"/></g>';
    if (!o.kaal){
      for (i = 0; i<5; i++){ var x = -260+i*248; w.push('<rect x="'+x+'" y="'+(h-36)+'" width="246" height="36" fill="'+[NACHT,KORAAL,'#2C5AE0'][(i+n)%3]+'"/>'+S(x+123,h-11,19,BORD[(i+n)%7])); }
      g += '<g opacity=".92">'+w.join('')+'</g><path d="M-260 '+(h-36)+'H980"'+N(2,ROOM)+' opacity=".5"/>';
    }
    g += '<rect x="-260" y="'+h+'" width="1240" height="'+(480-h)+'" fill="url(#v'+id+')"/>';
    for (i = -5; i<6; i += 2) g += '<path d="M'+(360+i*90)+' '+h+'h90L'+(360+(i+1)*190)+' 480h-190Z" fill="#fff" opacity=".055"/>';
    return g+'<ellipse cx="360" cy="'+(h+70)+'" rx="420" ry="80" fill="url(#k'+id+')" opacity=".5"/>';
  }

  /* ---------- de taferelen: elk geeft { kl, h, t (tekening), alt, bord } ---------- */
  var T = {
    paal: function(x){
      return { h: 400, kaal: 1, v: .62, alt: 'de bal komt tegen de paal', t: net(430,120,560,300,24,13)+x.kp(590,326,76,-8)+sch(590,424,70)+sch(430,452,60)+R(402,-10,56,462,8)+F(STAAL)+'/>'+R(404,-10,42,462,8)+F(ROOM)+'/>'+pad('M476 160q16 24 0 48M496 168q10 16 0 32',OKER,6)+ster(402,272,78,OKER)+ster(402,272,52,GEEL)+pad('M40 440Q150 400 216 334',ROOM,9,' stroke-dasharray="2 20" opacity=".8"')+x.b(316,272,90,-18)+sch(300,446,76)+G(425,400,0,1.15)+D('M-13 -5l9 4M13 -5l-9 4M-5 12q5 -7 10 0')+N(4)+' fill="none" stroke-linecap="round"/></g>' };
    },
    lat: function(x){
      return { h: 440, kaal: 1, v: .62, alt: 'de bal komt tegen de lat', t: net(-260,286,1240,200,52,8)+R(-270,232,1260,56,8)+F(STAAL)+'/>'+R(-270,234,1260,42,8)+F(ROOM)+'/>'+x.kp(600,392,70,8)+pad('M196 206q-20 -12 -46 -8M524 206q20 -12 46 -8',OKER,6)+ster(360,262,84,OKER)+ster(360,262,56,GEEL)+pad('M40 470Q160 440 268 394',ROOM,9,' stroke-dasharray="2 20" opacity=".8"')+x.b(360,350,84,-18)+G(206,256,0,1.1)+D('M-15 -5l9 4M15 -5l-9 4M-5 11q5 -7 10 0')+N(4)+' fill="none" stroke-linecap="round"/></g>' };
    },
    redding: function(x){
      var k = x.a.film&&x.a.film.s==='redding' ? 1-x.a.film.k : x.d.k,n = x.d.nul&&k===x.d.k ? x.d.nul : x.cl[k].naam+' keeper';
      return { k: k,alt: 'de keeper van '+x.cl[k].naam+' duikt en houdt de bal tegen',t: goal(66,168,588,206,13)+sch(290,420,150) +
        pad('M60 400Q130 380 176 350M44 356Q100 346 140 326M96 430Q160 420 206 396',ROOM,6,.55)+pad('M700 440Q640 330 566 262',OKER,7,PUNT) +
        /* de armen beginnen achter het hoofd */
        pad('M340 276Q424 262 456 238M350 306Q440 300 470 282',NACHT,28)+pad('M340 276Q424 262 456 238M350 306Q440 300 470 282',GEEL,20)+x.c(n,296,306,106,GEEL,'denkt',-24)+ster(520,226,44,OKER)+x.b(530,224,40,30)+hand(474,226,2.1,KORAAL,62)+hand(486,276,1.9,KORAAL,78) };
    },
    regen: function(x){
      var r = x.r,d = '',i,fan = function(n,px,py,m,k,st,rot){ return '<path d="M'+(px-m)+' 490Q'+(px-m*1.1)+' '+(py+m*.7)+' '+px+' '+(py+m*.6)+'Q'+(px+m*1.1)+' '+(py+m*.7)+' '+(px+m)+' 490Z"'+F(k)+N(3)+'/>'+x.c(n,px,py,m,k,st,rot); };
      for (i = 0; i<110; i++) d += 'M'+f(-250+r()*1230)+' '+f(r()*460)+'l-9 32';
      return { kl: [x.kl(0),x.kl(1),JAS],h: 470,kaal: 1,v: .5,alt: 'supporters op een natte tribune. Een gaapt en een slaapt',
        t: fan('Supporter Wim',-120,356,64,JAS,'',4)+fan('Supporter Els',850,350,64,JAS,'sip',-4)+pad(d,LICHT,3,.6) +
          fan('Supporter Koos',136,330,92,x.kl(0),'slaapt',-7)+G(133,360,-7)+'<ellipse rx="23" ry="29"'+F(NACHT)+'/>'+D('M-15 15Q0 2 15 15Q8 28 0 28Q-8 28 -15 15Z')+F(KORAAL)+'/></g>'+hand(212,396,1.7,x.kl(0),-30) +
          G(366,246)+pad('M0 0V150',STAAL,6)+D('M-128 12Q-104 -76 0 -80Q104 -76 128 12Q106 -8 85 12Q64 -8 43 12Q21 -8 0 12Q-21 -8 -43 12Q-64 -8 -85 12Q-106 -8 -128 12Z')+F(KORAAL)+N(3)+'/>'+pad('M-43 12Q-36 -60 0 -80Q36 -60 43 12',NACHT,2,.4)+'</g>'+fan('Supporter Bep',340,360,78,OKER,'')+hand(374,424,1.3,OKER,10) +
          fan('Supporter Jo',566,346,90,x.kl(1),'slaapt',22)+zzz(622,242,1.2) };
    },
    klok: function(x){
      var g = x.g,m = g.m,h = Math.min(1,m/90)*360-90.01,p = P(106,h).split(' ');
      return { alt: 'de klok staat op minuut '+m+', '+g.naam+' juicht',t: x.f(x.A,34)+pad('M196 400V480',NACHT,26)+sch(200,462,90) +
        '<circle cx="196" cy="288" r="128"'+F(NACHT)+N(8,ROOM)+'/><g transform="translate(196 288)"><circle r="106" fill="none"'+N(15,'#2A3A70')+'/><path d="M0 -106A106 106 0 '+(h>90 ? 1 : 0)+' 1 '+p[0]+' '+p[1]+'" fill="none"'+N(15,KORAAL)+' stroke-linecap="round"/>'+S(0,26,m>99 ? 76 : 96,m)+S(0,58,24,'MINUUT',OKER)+'</g>'+pad('M54 178q-14 10 -18 26M338 178q14 10 18 26',OKER,7) +
        sch(520,440,110)+pad('M372 350q20 -6 34 -4M366 392q24 -6 44 0',ROOM,6,.6)+x.c(g.naam,524,318,110,x.A,'blij',10)+duo(418,226,640,232,1.9,x.A,28) };
    },
    comeback: function(x){
      var o = x.d.achter,s = x.s,id = x.id,k = x.kl(x.d.k),g = '',i;
      var kaart = function(px,py,t,rot,m){ return G(px,py,rot,m)+R(-66,-92,132,184,12)+F(rot ? '#5A6CA8' : '#22335F')+N(4,'#0B1029')+'/>'+S(0,54,150,t)+pad('M-66 0H66','#0B1029',4)+'</g>'; };
      for (i = 0; i<7; i++) g += hand(-200+i*150,f(440+x.r()*16),2,i%3 ? k : LICHT,x.r()*50-25);
      return { k: x.d.k,h: 440,kaal: 1,bord: 0,alt: 'het scorebord klapt om. Het was '+o.join('-')+' en het werd '+s.join('-'),v: .6,
        t: x.f(k,30)+pad('M150 400V480M570 400V480',NACHT,22)+R(36,168,648,226,16)+F('#0B1029')+N(5,ROOM)+'/>' +
          x.l(x.cl[0],60,214,112)+x.l(x.cl[1],548,214,112)+kaart(266,280,s[0])+kaart(454,280,s[1])+pad('M350 280h20',ROOM,9)+g +
          [0,1].map(function(j){ return o[j]===s[j] ? '' : pad(j ? 'M548 372l-14 -18M570 366l-10 -22' : 'M150 372l14 -18M128 366l10 -22',OKER,6)+kaart(j ? 566 : 154,404,o[j],j ? 24 : -24,.42); }).join('')+R(288,384,144,42,6)+F(KORAAL)+'/>'+S(360,414,25,'eerst '+o.join('-')) };
    },
    ballen: function(x){
      var h = x.d.held,n = x.d.n,k = x.kl(h.k),g = '',i,w,bx,by,r = n>5 ? 34 : 42;
      for (i = 0; i<n; i++){ w = i/(n-1)*156+192; bx = f(360+Math.cos(w*Math.PI/180)*252); by = f(372+Math.sin(w*Math.PI/180)*168); g += x.b(bx,by,r,i*40)+'<g transform="translate('+f(bx+r*.74)+' '+f(by+r*.74)+')"><circle r="17"'+F(KORAAL)+N(3,ROOM)+'/>'+S(0,7.5,21,i+1)+'</g>'; }
      return { k: h.k,alt: h.n+' met '+n+' ballen, een voor elke goal',t: pad('M114 337A252 168 0 0 1 606 337',GEEL,5,' stroke-dasharray="2 16"')+sch(360,448,130)+x.c(h.n,360,346,102,k,'trots',-4)+g+duo(128,426,588,426,2,k,10) };
    },
    pen: function(x){
      var g = x.g,p = !x.H.zonder&&x.a.pens,kk = g ? 1-g.k : 1;
      return { h: 316,alt: 'een strafschop: de bal ligt op de stip, de keeper wacht op de lijn',t: goal(168,166,384,152,10)+pad('M40 352H680L760 452M40 352L-40 452',ROOM,5,.8)+sch(360,326,46)+x.c((p ? 'keeper' : x.cl[kk].naam+' keeper'),360,270,52,GEEL,'denkt')+duo(284,246,432,246,1.15,KORAAL,34) +
        '<ellipse cx="360" cy="446" rx="74" ry="12"'+F(ROOM)+' opacity=".9"/>'+x.b(360,394,56,12)+sch(118,462,84)+(g ? x.c(g.naam,126,372,84,x.A,'denkt',8) : '')+pad('M222 424h34M218 398h24',ROOM,6,.6) +
        (p ? '<g transform="translate('+(x.breed ? '-102 300' : '360 128')+')">'+R(-122,-18,244,38,5)+F(KORAAL)+'/>'+S(0,9,22,'strafschoppen '+p.join('-'))+'</g>' : '') };
    },
    ladder: function(x){
      var k = x.d.k,n = x.s[k],h = x.d.held&&x.d.held.k===k ? x.d.held.n : x.cl[k].naam+' 9',g = '',i,w = Math.min(126,600/n),x0 = 382-w*n/2,tr = 148/n,bx,by,br = f(Math.min(30,w*.4)),kk = x.kl(k);
      /* een echte trap: elke trede is even hoog, en op elke trede onder de hoogste ligt een bal */
      for (i = 0; i<n; i++){ bx = x0+i*w; by = 448-(i+1)*tr; g += '<path d="M'+f(bx)+' '+f(by)+'h'+f(w*(n-i))+'V'+f(by+tr)+'h-'+f(w*(n-i))+'Z"'+F(kk)+N(3)+'/>'+pad('M'+f(bx-5)+' '+f(by)+'h'+f(w+5),ROOM,7)+S(f(bx+w*.5),f(by+tr*.5+10),Math.min(28,tr*.8),i+1); if (i<n-1) g += x.b(f(bx+w/2),f(by-br-3),br,i*50); }
      var tx = f(x0+w*(n-.5)); return { k: k,kaal: 1,h: 400,alt: 'een trap met '+n+' treden, een voor elke goal van '+x.cl[k].naam,t: x.f(kk,40)+sch(382,452,w*n*.56)+g+x.c(h,tx,222,72,kk,'blij',-6)+hand(f(tx-84),184,1.5,kk,-30)+hand(f(Math.min(690,+tx+80)),178,1.5,kk,26) };
    },
    kopbal: function(x){
      var g = x.g;
      return { alt: g.naam+' kopt de bal in de richting van het doel',t: goal(520,176,330,190,12)+sch(262,446,66,.5)+sch(446,444,72)+sch(612,388,50)+pad('M-240 380Q-40 110 180 150Q270 160 318 186',OKER,6,PUNT)+x.kp(640,322,54,8)+duo(590,268,688,262,1.3,KORAAL,20) +
        pad('M196 400v36M240 412v44M290 408v34',ROOM,7,.65)+x.c(x.tn+' 4',440,372,72,x.B,'oeps',6)+x.c(g.naam,244,284,104,x.A,'denkt',20)+ster(366,206,46,OKER)+x.b(378,204,43,15)+pad('M432 212q40 8 70 28M436 186q46 0 88 20',ROOM,6,.7) };
    },
    hoek: function(x){
      var g = x.g,d = x.A,t = x.B;
      return { h: 322,alt: 'een hoekschop, veel spelers wachten voor het doel',t: goal(400,168,290,150,10)+pad('M-260 470L190 424L980 352M150 480A130 46 0 0 1 330 408',ROOM,6,.9)+sch(560,384,170) +
        x.kp(622,258,40)+x.c(x.tn+' 3',440,308,46,t,'denkt',-12)+x.c(x.cl[g.k].naam+' 9',642,326,46,d,'denkt',8)+x.c(x.tn+' 4',576,340,50,t,'denkt',-6)+x.c(g.naam,500,334,58,d,'blij',-10) +
        pad('M204 414Q280 190 430 196',OKER,7,PUNT)+x.b(446,204,32,20)+sch(140,440,60)+pad('M138 440V170',NACHT,15)+pad('M138 440V170',GEEL,9)+D('M140 168Q196 156 222 182Q252 204 300 190L282 232Q296 246 292 270Q236 284 208 262Q180 244 140 254Z')+F(KORAAL)+N(4)+'/>' };
    },
    vrij: function(x){
      var g = x.g,i,m = ''; for (i = 0; i<4; i++) m += sch(304+i*76,420,40)+x.c(x.tn+' muur '+i,304+i*76,362-(i%2)*12,50,x.B,['oeps','au','denkt','au'][i],[-5,3,-2,6][i]);
      return { alt: 'de bal draait over de muur heen naar het doel',t: goal(420,170,320,170,11)+x.kp(664,290,44)+pad('M176 410C220 150 470 130 548 204',OKER,8,' stroke-dasharray="2 18"')+pad('M436 158q34 -2 58 12M452 186q24 0 40 10',ROOM,6,.7)+x.b(560,212,38,30)+m+sch(110,456,92)+x.c(g.naam,116,358,92,x.A,'denkt',-8) };
    },
    net: function(x){
      /* vanuit het doel: het net trekt naar de bal toe */
      var g = x.g,bx = 250,by = 300,d = '',i,j,trek = function(px,py){ var q = Math.hypot(px-bx,(py-by)*1.1),v = q<104 ? 1+.55*(1-q/104) : 1; return f(bx+(px-bx)*v)+' '+f(by+(py-by)*v+34*Math.exp(-q*q/42000)); };
      for (i = -6; i<24; i++){ d += 'M'; for (j = 0; j<15; j++) d += (j ? 'L' : '')+trek(i*42+2,j*36-20); } for (i = 0; i<13; i++){ d += 'M'; for (j = 0; j<25; j++) d += (j ? 'L' : '')+trek(j*52-262,i*42-16); }
      return { h: 300,alt: 'vanuit het doel gezien: de bal hangt in het net en '+g.naam+' juicht',t: pad('M-120 480L60 340H660L840 480M200 340V318H520V340',ROOM,5,.7)+sch(470,356,44)+x.c(g.naam,470,304,56,x.A,'blij',8)+duo(414,256,528,258,1.1,x.A,26)+sch(620,452,84)+x.kp(622,384,72,24) +
        ster(bx,by,92,OKER)+x.b(bx,by,92,-12)+pad(d,'#0B1029',5,.35)+pad(d,ROOM,2.8,.82) };
    },
    glij: function(x){
      var h = x.d.held,k = x.kl(h.k),r = x.r,g = '',i; for (i = 0; i<26; i++){ var q = r(); g += 'M'+f(470+q*130)+' '+f(436-r()*110*(1-q*.5))+'l'+f(6+r()*8)+' -'+f(6+r()*9); }
      return { k: h.k,alt: h.n+' juicht en glijdt over het gras',t: x.f(k,30)+pad('M-250 428H250M-250 452H300M-120 404H210','#14378F',13)+pad('M-250 440H270','#4F7BF0',4)+sch(360,452,150)+pad('M150 250h60M116 292h80M130 340h56',ROOM,7,.6)+x.c(h.n,356,322,122,k,'blij',-15)+duo(222,236,470,204,2.2,k,20)+pad(g,'#83A5F2',6) +
        G(640,372)+sch(0,84,66)+x.H.gzIn('Fotograaf',0,22,58,NACHT,'')+R(-52,2,76,50,8)+F('#0B1029')+N(3,ROOM)+'/><circle cx="-24" cy="27" r="18"'+F('#2A3A70')+N(3,ROOM)+'/>'+ster(-34,-18,16,GEEL)+'</g>' };
    },
    hoop: function(x){
      var h = x.d.held,k = x.kl(h.k),n = x.cl[h.k].naam,g = '';
      [[150,396,58,-16],[570,396,58,16],[262,398,62,8],[460,400,62,-10],[362,406,60,0],[210,312,60,-12],[512,312,60,14],[362,322,60,4]].forEach(function(q,i){ g += x.c(n+' maat '+i,q[0],q[1],q[2],k,i===4 ? 'au' : i%3 ? 'blij' : 'trots',q[3]); });
      return { k: h.k,alt: 'een hoop juichende spelers met '+h.n+' bovenop',t: x.f(k,46)+sch(360,458,300)+g+x.c(h.n,360,240,78,k,'blij',-6)+duo(262,196,458,192,1.9,k,30)+duo(92,340,634,338,1.5,k,30) };
    },
    stunt: function(x){
      var g = '',i,kl = [OKER,LICHT,KORAAL,x.kl(x.d.k<0 ? 0 : x.d.k)],r = x.r,p = '';
      [[-120,262],[86,250],[272,258],[458,250],[640,260],[840,256],[-10,372],[176,372],[366,376],[556,370],[746,372]].forEach(function(q,j){ g += x.c('Publiek '+j,q[0],q[1],j<6 ? 72 : 88,kl[j%4],j===9 ? 'slaapt' : 'oeps',r()*16-8); });
      for (i = 0; i<26; i++) p += '<path d="M'+f(60+r()*210)+' '+f(160+r()*150)+'q-9 -3 -5 -10q3 -8 10 -3q9 -3 8 5q6 7 -3 9q-6 5 -10 -1z"'+F(i%3 ? ROOM : GEEL)+N(2)+'/>';
      return { h: 470,kaal: 1,v: .5,alt: 'een tribune vol verbaasde supporters',t: g+p+pop(180,404,-14,1.1)+hand(214,436,1.7,LICHT,-60)+zzz(610,272,1) };
    },
    wip: function(x){
      return { kl: [x.kl(0),x.kl(1),ROOM],alt: 'een wip in evenwicht, met op elke kant een club',t: sch(360,458,260)+x.b(360,402,58,0)+R(44,328,632,24,12)+F(OKER)+N(4)+'/>'+pad('M70 340h60M590 340h60',ROOM,5,.7)+x.l(x.cl[0],84,176,150)+x.l(x.cl[1],486,176,150) };
    },
    tribune: function(x){
      var kop = function(n,sp,st){ return window.AVATAR ? AVATAR.inhoud(n,sp,st) : ''; },lijf = function(px,m,k){ return '<path d="M'+(px-m)+' 490Q'+(px-m*1.02)+' 386 '+px+' 380Q'+(px+m*1.02)+' 386 '+(px+m)+' 490Z"'+F(k)+N(4)+'/>'; };
      var sjaal = function(px,y,m){ var s = '',i; for (i = -2; i<3; i++) s += 'M'+f(px+i*m*.32)+' '+y+'v30'; return '<path d="M'+(px-m*.8)+' '+y+'Q'+px+' '+(y+26)+' '+(px+m*.8)+' '+y+'l4 26Q'+px+' '+(y+56)+' '+(px-m*.8-4)+' '+(y+26)+'Z"'+F(OKER)+N(4)+'/>'+pad(s,ROOM,9,' transform="translate(0 7)" opacity=".9"'); };
      return { h: 474,kaal: 1,v: .62,alt: 'opa en Noor op de tribune',t: lijf(228,118,'#3E4F86')+'<g transform="translate(228 296) rotate(-4) scale(2.14)">'+kop('Opa Courant','v9k3o0m0e0c1','')+D('M-37 -20Q-40 -50 2 -51Q40 -50 38 -22Q56 -20 58 -12Q30 -15 0 -16Q-22 -16 -37 -12Z')+F('#6A5A4A')+N(2)+'/>'+D('M-30 -26Q0 -34 36 -24')+N(2.5,'#8D7A66')+' fill="none"/>'+D('M0 9Q-8 2 -19 9Q-26 13 -29 8Q-28 20 -15 19Q-4 18 0 13Q4 18 15 19Q28 20 29 8Q26 13 19 9Q8 2 0 9Z')+F(ROOM)+N(1.6)+'/><g fill="none"'+N(2.2)+'><circle cx="-14" cy="-6" r="11"/><circle cx="14" cy="-6" r="11"/><path d="M-3 -7h6"/></g></g>'+sjaal(228,386,96) +
        lijf(500,98,KORAAL)+'<g transform="translate(500 312) rotate(5) scale(1.8)">'+kop('Noor Courant','v1k1o4m0e1c7','blij')+D('M-38 -14Q-40 -50 0 -51Q40 -50 38 -14Q0 -28 -38 -14Z')+F('#204ECF')+N(2)+'/>'+D('M-40 -11Q0 -28 40 -11L39 -21Q0 -37 -39 -21Z')+F(ROOM)+N(2)+'/><circle cy="-55" r="10"'+F(ROOM)+N(2)+'/></g>'+sjaal(500,390,80) +
        G(118,428)+D('M-22 -26H22L17 32H-17Z')+F(ROOM)+N(4)+'/>'+D('M-20 -6H20L18 12H-18Z')+F(KORAAL)+'/>'+pad('M-8 -40q-8 -12 0 -22M8 -40q-8 -12 0 -22',ROOM,4,.7)+'</g>'+hand(142,444,1.5,LICHT,-64) +
        pop(616,424)+hand(582,446,1.4,OKER,40) };
    },
    bal: function(x){
      var g = '',i,r = x.r; for (i = 0; i<46; i++){ var q = -250+i*27+r()*12; g += 'M'+f(q)+' 484q'+f(r()*8-4)+' -'+f(16+r()*16)+' '+f(r()*20-10)+' -'+f(28+r()*22); }
      return { h: 330,alt: 'de bal met een gezicht en een microfoon',t: sch(350,452,150,.5)+x.b(346,312,142,36) +
        G(346,312,-5)+'<path d="M-84 -16C-84 -70 84 -70 84 -16C88 50 50 78 0 78C-50 78 -88 50 -84 -16Z" fill="#fff"/><g'+F(NACHT)+'><ellipse cx="-36" cy="-12" rx="14" ry="19"/><ellipse cx="36" cy="-12" rx="14" ry="19"/></g><g fill="#fff"><circle cx="-31" cy="-19" r="6"/><circle cx="41" cy="-19" r="6"/></g>'+pad('M-54 -46q16 -12 32 -4M24 -56q16 -4 28 8',NACHT,7)+D('M-32 24Q0 34 34 20Q32 60 2 60Q-26 58 -32 24Z')+F(NACHT)+'/>'+D('M-16 50Q2 36 22 48Q14 60 2 60Q-10 60 -16 50Z')+F(KORAAL)+'/><g'+F(KORAAL)+' opacity=".35"><circle cx="-64" cy="20" r="13"/><circle cx="66" cy="16" r="13"/></g></g>' +
        G(424,214,38)+R(-42,-15,84,30,15)+F('#F7CFB0')+N(4)+'/><rect x="-15" y="-13" width="30" height="26"'+F('#E9AE82')+'/></g>' +
        G(506,372,-32)+R(-13,0,26,96,9)+F(NACHT)+N(4,ROOM)+'/>'+R(-27,-54,54,62,27)+F('#8C97AB')+N(5)+'/>'+pad('M-22 -34H22M-25 -18H25M-9 -50V4M9 -50V4',NACHT,2.5,.6)+R(-30,2,60,18,6)+F(OKER)+N(4)+'/></g>'+pad(g,'#3E6BEB',7) };
    }
  };
  T.pens = T.pen;

  function plaat(a,vb,H){
    vb = vb||'0 0 720 480'; if (!a||!H||!H.gzIn) return '';
    var soort = kies(a,H.zonder); if (!T[soort]) return '';
    var id = 'kx'+(++uid),r = H.rng('kunst:'+zaad(a)),cl = (a.clubs||[]).map(H.volClub),breed = /^-/.test(vb),d = a.score ? feiten(a) : {};
    /* gelijke kleuren: de tweede club krijgt een andere */
    var kl = cl.map(H.ring); if (kl.length>1&&String(kl[0]).toLowerCase()===String(kl[1]).toLowerCase()) kl[1] = /^#(ea|f2|f6|d)/i.test(kl[0]) ? LICHT : OKER;
    var go = d.goal||{ k: 0 },x = { a: a,d: d,g: d.goal,s: a.score,cl: cl,H: H,r: r,id: id,breed: breed,kl: function(k){ return kl[k]||LICHT; },
      A: kl[go.k],B: kl[1-go.k],tn: (cl[1-go.k]||{}).naam,kp: function(px,py,m,rot){ return x.c((x.tn||'')+' keeper',px,py,m,GEEL,'oeps',rot); },l: H.logoIn,f: function(k,n){ return confetti(r,k,n); },
      b: function(px,py,m,rot){ return '<use href="#b'+id+'" transform="translate('+px+' '+py+') rotate('+(rot||0)+') scale('+f(m/50*100)/100+')"/>'; },
      c: function(n,px,py,m,k,st,rot){ /* de grijze stippen van een denkwolkje lijken hier vuil */ var g = H.gzIn(n,px,py,m,k,st == null ? 'blij' : st).replace(/<g fill="currentColor" opacity="\.45">.*?<\/g>/,''); return '<g'+(rot ? ' transform="rotate('+f(rot)+' '+px+' '+py+')"' : '')+'><circle cx="'+px+'" cy="'+py+'" r="'+(m+2.5)+'"'+F(NACHT)+'/>'+g+'</g>'; } };
    /* een verloop: kleur, dekking, plek van de tweede kleur, en soms een derde */
    function V(n,a,o,m,b,p,c,q){ function st(w,k,o){ return '<stop offset="'+w+'" stop-color="'+k+'" stop-opacity="'+o+'"/>'; } return '<linearGradient id="'+n+id+'" x2="0" y2="1">'+st(0,a,o)+st(m,b,p)+(c ? st(1,c,q) : '')+'</linearGradient>'; }
    var t = T[soort](x),k = t.k == null ? go.k : t.k,pk = t.kl||[cl.length ? x.kl(k) : LICHT,cl[k]&&cl[k].k2&&H.ring({ k1: cl[k].k2,k2: ROOM })||ROOM,cl.length>1 ? x.kl(1-k) : JAS];
    var bord = H.zonder||t.bord===0||!a.score||cl.length<2 ? '' : H.scorebord(cl,a.score,breed);
    return '<svg viewBox="'+vb+'" preserveAspectRatio="xMidYMid slice" role="img" aria-label="'+H.esc('Tekening: '+t.alt+'.'+(bord ? ' Eindstand '+a.score.join('-')+'.' : ''))+'"><defs>'+balDef(id) +
      V('l','#080D22',1,1,'#1B2C63',1)+V('s','#080D22',.94,.45,'#0B1029',.55,'#0B1029',.12)+V('k',ROOM,.2,.9,ROOM,0)+V('v','#2F60EA',1,1,'#183DA8',1)+V('h','#FFE9B8',.6,1,'#FFE9B8',0).replace(/linear/g,'radial')+'</defs>' +
      stadion(id,r,{ kl: pk,h: t.h,kaal: t.kaal,vaag: t.v })+t.t+bord+'</svg>';
  }
  window.CBKRANTKUNST = { plaat: plaat,bij: bij,soort: kies };
})();
