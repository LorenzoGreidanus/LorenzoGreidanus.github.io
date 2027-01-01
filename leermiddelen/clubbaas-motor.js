/* Clubbaas: de voetbalmotor van de herhaling.
   Rekent bij het openen de hele wedstrijd een keer door en geeft een spoor terug: per twintigste seconde de plek van
   22 spelers en de bal. De speler (clubbaas-speler.js) tekent dat spoor. De uitslag en de momenten komen van de server;
   de motor speelt ernaartoe (de regie) en verzint alleen het spel ertussen. Alle toeval komt uit het zaad van de wedstrijd,
   dus dezelfde wedstrijd geeft altijd hetzelfde beeld. Rekent in meters (105 bij 68), levert procenten van het veld. */
(function(root){
  'use strict';
  var L = 105, B = 68, DT = 0.05;
  function rng(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function klem(v, a, b){ return v < a ? a : v > b ? b : v; }
  /* wortel, plus, min, keer en delen zijn in elke browser exact gelijk; hypot, pow en sin niet. Daarom alleen de eerste soort. */
  function lang(x, y){ return Math.sqrt(x * x + y * y); }
  function macht(x, p){ var d = x - 1; return Math.max(0.05, 1 + p * d + p * (p - 1) / 2 * d * d); }
  function afst(a, b){ return lang(a.x - b.x, a.y - b.y); }
  function mix(a, b, f){ return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; }
  function zacht(u){ u = klem(u, 0, 1); return u * u * (3 - 2 * u); }
  /* de kortste afstand van punt p tot het lijnstuk a-b, en waar op het lijnstuk (0..1) */
  function totLijn(p, a, b){ var dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1, u = klem(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1); return { d: lang(p.x - a.x - dx * u, p.y - a.y - dy * u), u: u }; }

  function reken(inv){
    var r = rng(inv.zaad >>> 0), segs = inv.segs, pl = inv.pl, T0 = [], Ttot = 0;
    /* een hoekschop, vrije trap of strafschop: iets langer, zodat iedereen er lopend kan komen */
    segs.forEach(function(s){ if (s.soort === 'kans' && s.mom && s.mom.sh && !s.mRek){ s.duur += 1.3; s.mRek = 1; } });
    segs.forEach(function(s){ T0.push(Ttot); Ttot += s.duur; });
    /* de regie mag een opbouw rekken als de aanval anders niet te lopen is: daar is ruimte voor */
    var rek = segs.filter(function(s){ return s.soort === 'opbouw'; }).length * 4.6, n = Math.ceil((Ttot + rek) / DT) + 3;
    var PX = new Float32Array(n * 22), PY = new Float32Array(n * 22), FL = new Uint8Array(n * 22);
    var BX = new Float32Array(n), BY = new Float32Array(n), BH = new Float32Array(n), HO = new Int8Array(n), BF = new Uint8Array(n), KN = new Uint16Array(n);
    var eigen = [], bal = [], ev = [];
    segs.forEach(function(s){
      var spel = s.soort === 'rust0' || s.soort === 'opbouw' || s.soort === 'na' || s.soort === 'aftrap' || (s.soort === 'kans' && !(s.mom && s.mom.sh));
      eigen.push(spel); bal.push(spel || s.soort === 'wissel' || s.soort === 'kaart');
    });
    function ri(k){ return k ? -1 : 1; }
    function diepte(k, x){ return k ? L - x : x; }
    function vanDiepte(k, d){ return k ? L - d : d; }
    function m(p){ return { x: p[0] * 1.05, y: p[1] * 0.68 }; }
    var tkNu = [inv.tk0[0], inv.tk0[1]];
    /* vrij spel (proef): geen afspraken van de server. Kwaliteit per speler stuurt balverlies, schot en snelheid. */
    /* (versie 5) rood telt, minder geel per overtreding, meer hoekschoppen met verdedigers die mee opkomen, een schutter die al scoorde
       wordt beter gedekt, en een late wissel bij fitte ploegen. Wedstrijden van versie 4 rekenen precies zoals voorheen (N5 is dan uit) */
    /* (versie 8) tactiek met karakter. T8: per keuze een bijstelling op de eigen kansen (aan) en op die van de tegenstander (ver),
       zo afgesteld dat verdedigend en een diepe linie echt minder kansen geven en krijgen, aanvallend en een hoge linie meer, en
       een snel tempo niet langer bijna gratis is. TEGEN8: de regels 'sterk tegen' uit het spel tellen nu ook in de motor
       (keuze van de aanvaller, keuze van de verdediger, factor op de kans). De getallen staan hier en niet in de spelgegevens,
       zodat een wedstrijd van versie 8 altijd hetzelfde naspeelt. */
    var T8 = (inv.vrij && inv.vrij.T8x) || { aan: { stijl: { verdedigend: 0.7 }, linie: { diep: 0.8, hoog: 1.03 }, tempo: { snel: 0.92, rustig: 0.95 }, via: { lang: 0.97 }, breedte: { smal: 0.9, breed: 1.07 } },
      ver: { stijl: { verdedigend: 1.37, aanvallend: 0.86 }, linie: { diep: 1.2, hoog: 0.87 }, tempo: { snel: 0.985, rustig: 1.12 }, druk: { hoog: 0.95 }, breedte: { smal: 1.08, breed: 0.94 } },
      /* wie alles op verdedigen of alles op aanvallen zet, krijgt daar steeds minder voor terug */
      klem: { aan: [0.6, 1.15], ver: [0.8, 1.45] } };
    var TEGEN8 = [['via', ['lang', 'vleugels'], 'linie', ['hoog'], 1.12], ['via', ['midden'], 'linie', ['diep'], 0.92], ['stijl', ['verdedigend'], 'druk', ['hoog'], 1.1], ['via', ['vleugels'], 'breedte', ['smal'], 1.08], ['via', ['midden'], 'breedte', ['breed'], 1.06], ['tempo', ['rustig'], 'druk', ['hoog'], 1.1]], STD8 = { via: 'midden', linie: 'midden', stijl: 'gebalanceerd', druk: 'midden', breedte: 'normaal', tempo: 'normaal' };
    /* (versie 11) elk kant-en-klaar plan heeft een zwakke plek: Vol gas wint van In balans en Balbezit, Counteren en Bus parkeren winnen van
       Vol gas, en Balbezit wint van Counteren en Bus parkeren. In balans is het veilige midden: alleen zwak tegen Vol gas. Rustig rondspelen trekt een ploeg die diep
       staat uit elkaar, maar helpt niet meer tegen hoge druk. Hoge druk is nu sterk tegen een ploeg die door het midden opbouwt. Buiten die regel
       geeft rustig rondspelen iets kleinere kansen (0,87), en aanvallend met een hoge linie geeft achterin iets minder weg (V11.aanV).
       Gemeten met 600 of 900 wedstrijden per paar; meet alle tien paren opnieuw na elke wijziging hier.
       (v815) Ook wie zelf een tactiek samenstelt, moet een tegenstander hebben die er goed tegen kan. Aanvallend, lange ballen, diep, rustig en smal
       won van alle vijf plannen. Daarom: een lange bal is zwak tegen een diepe linie en geeft geen voordeel bij rustig rondspelen, wie lange ballen
       speelt krijgt zelf meer kansen tegen (ver.via), smal en breed schelen achterin minder, en aanvallend met een diepe linie laat een gat (V11.gat).
       Nagerekend met 20.000 wedstrijden met willekeurige tactieken: alle 729 combinaties van stijl, druk, route, linie, tempo en breedte.
       (v816) Hetzelfde met alle 13 formaties door elkaar: aanvallend met een hoge linie won daar te vaak (aanV 0,76), hoge druk tegen het midden telt
       iets minder zwaar (1,08) en door het midden tegen een diepe linie is minder slecht (0,95) */
    if (inv.vrij && (inv.vrij.v || 4) >= 11){ TEGEN8 = TEGEN8.filter(function(q){ return !(q[0] === 'tempo' && q[2] === 'druk') && !(q[0] === 'via' && q[2] === 'linie' && q[4] === 0.92); }); TEGEN8.push(['via', ['midden'], 'linie', ['diep'], 0.95]); TEGEN8.push(['tempo', ['rustig'], 'linie', ['diep'], 1.32], ['druk', ['hoog'], 'via', ['midden'], 1.08], ['via', ['lang'], 'linie', ['diep'], 0.88], ['stijl', ['aanvallend'], 'linie', ['midden'], 1.05]); }
    /* (versie 11) in de eigen zestien krijgt een diepe ploeg minder strafschoppen tegen (zest); daarom telt alles op verdedigen iets minder zwaar.
       Een voorzichtige ploeg krijgt zelf ook betere kansen dan in versie 10 (ondergrens 0,86): zij leefde van ballen op spitsen die buitenspel stonden, en die mogen niet meer */
    if (inv.vrij && (inv.vrij.v || 4) >= 11 && !inv.vrij.T8x){ T8.aan.tempo.rustig = 0.87; T8.ver.via = { lang: 0.92 }; T8.ver.breedte = { smal: 1.01, breed: 0.98 }; }
    if (inv.vrij && (inv.vrij.v || 4) >= 11 && T8.klem) T8.klem = { aan: [0.86, 1.15], ver: [0.8, 1.16] };
    function tegen8(k, o){ var a = tkNu[k] || {}, d = tkNu[o] || {}, f = 1, sch = inv.vrij && inv.vrij.tegenX != null ? inv.vrij.tegenX : 1.8; TEGEN8.forEach(function(q){ if (q[0] === 'tempo' && q[2] === 'linie' && a.via === 'lang') return; if (q[1].indexOf(a[q[0]] || STD8[q[0]]) >= 0 && q[3].indexOf(d[q[2]] || STD8[q[2]]) >= 0) f *= 1 + (q[4] - 1) * sch; }); return klem(f, 0.84, 1.25); }
    /* (versie 7) plan B doet er echt toe: wie na een uur achter staat en naar voren gaat, krijgt meer kansen en geeft er meer weg;
       wie voor staat en de voorsprong vasthoudt, geeft minder weg en komt zelf minder voor het doel */
    var V7 = Object.assign({ pbAan: 1.6, pbAanV: 0.75, pbVer: 1.6, pbVerA: 0.7 }, (inv.vrij && inv.vrij.V7x) || {});
    /* (versie 8) minder ballen achter een hoge linie en minder winst uit de counter: alles op aanvallen werd te hard gestraft */
    var V8 = { diepMax: 0.5, counter: 0.12 };
    var V5 = { fout: 0.3, geel: 0.2, hoekBlok: 0.6, hoekRed: 0.5, hoekKop: 0.1, mVer: 0.6, defA: 0.06, defSp: 0.025, def1: 0.3, aanV: 0.75 };
    /* (versie 11) middenvelders komen vaker voor het doel. loop: hoe vaak de man met de bal rond de zestien geen schot neemt maar een
       middenvelder zoekt die laat inloopt (vanaf de zijkant wordt dat een bal terug naar de rand van de zestien). inOk: hoe vaak die
       bal aankomt. diepM: hoe vaak de steekbal voor een middenvelder is. tweede: hoe vaak de weggekopte hoekschop bij de rand van de
       zestien valt, en tweeS: hoe vaak een aanvaller dan ineens schiet. red: welk deel van de missers de keeper pakt (de rest gaat naast).
       loopM: hoeveel meter de middenvelders om beurten doorschuiven als de bal voorin is.
       kopVer: wie verder dan dit van het doel staat, mag geen hoekschop koppen; kopVrij is dat voor een vrije trap.
       diep: hoe vaak er een bal in de diepte komt; hoger dan in versie 10, omdat een steekbal nu alleen kan naar iemand die niet buitenspel staat.
       uitVrij: zoveel ruimte wil de keeper om zich heen en langs de baan van de bal om kort uit te spelen.
       oogTot, oogLoop, oogMax: na een steekbal loopt de aanvaller door tot oogTot meter van het doel (hoogstens oogLoop meter). Is hij dan
       nog verder weg dan oogMax, dan schiet hij niet maar speelt hij gewoon verder. keeVan, keeUit: komt hij binnen keeVan meter van het doel,
       dan komt de keeper keeUit meter van zijn lijn. ver1, ver2: schietlust van 17 tot 24 en van 24 tot 31 meter. voor, voorKop: hoe vaak er aan de zijkant
       bij de achterlijn een voorzet volgt, en de basiskans van die kopbal. slotAan, slotGelijk: hoeveel beter de kansen in de slotfase
       zijn voor wie achter staat, en voor beide ploegen bij een gelijke stand. zest: hoeveel minder overtredingen er in de eigen zestien zijn,
       gewoon en bij een diepe linie. mSchot, mKeep, mVer: hoe zwaar de schutter, de keeper en de verdediging tellen bij een schot.
       Lager dan in versie 10, want de beste ploeg krijgt nu ook meer kansen: tien punten beter hoort rond 60 procent te winnen */
    var V11 = { loop: 0.14, inOk: 0.62, diepM: 0.12, tweede: 0.45, tweeS: 0.6, red: 0.4, hoekBlok: 0.8, hoekRed: 0.68, hoekKop: 0.08, xg: 3.95, loopM: 8, diep: 0.07,
      kopVer: 20, kopVrij: 24, uitVrij: 6, oogTot: 13, oogLoop: 45, oogMax: 18, keeVan: 25, keeUit: 5, ver1: 0.09, ver2: 0.012, voor: 0.2, voorKop: 0.12, slotAan: 1.25, slotGelijk: 1.2, zest: [0.8, 0.3],
      mSchot: 0.1, mKeep: 0.8, mVer: 0.35, aanV: 0.76, gat: 0.68, wacht: 0.94, trS: 1.15, trV: 0.35, trD: 0.8,
      eSn: 0.6, eLoop: 0.9, eUi: 1.5, eSc: 1.1, ePen: 0.35, ePa: 0.6, eSteek: 0.9, eDuel: 1.4, eHalf: 0.7, eBal: 0.4, eKop: 1.1, eHo: 1.2, eRe: 0.9, eVa: 1.6, eKies: 1 };
    /* (versie 11) de training van een ploeg: ts (schieten) maakt elk eigen schot gevaarlijker, tv (snelheid) laat de veldspelers harder lopen en
       makkelijker langs een tegenstander en achter de laatste man komen. trS, trV en trD: hoe zwaar dat telt. De server stuurt ze alleen mee
       bij versie 11; zonder ts en tv verandert er niets */
    function train(k, w, m){ var p = N11 && vrij.ploeg && vrij.ploeg[k]; return p && p[w] ? macht(p[w], VP[m]) : 1; }
    var vrij = inv.vrij || null, N5 = !!(vrij && (vrij.v || 4) >= 5), N6 = !!(vrij && (vrij.v || 4) >= 6), N7 = !!(vrij && (vrij.v || 4) >= 7), N8 = !!(vrij && (vrij.v || 4) >= 8), N9 = !!(vrij && (vrij.v || 4) >= 9), N10 = !!(vrij && (vrij.v || 4) >= 10), N11 = !!(vrij && (vrij.v || 4) >= 11), VP = vrij ? Object.assign({"schot": 7.5, "xg": 3.9, "mSchot": 0.2, "mBal": 0.33, "mSnel": 0.12, "blok": 0.5, "eind": 0.4, "bal": 0.45, "mKeep": 1.15, "mDuel": 1.1, "duel": 0.5, "duelKans": 0.14, "hoekKop": 0.09, "fout": 0.14, "geel": 0.7, "rood": 0.003, "bless": 0.006, "aan": 0.07, "hoekBlok": 0.3, "hoekRed": 0.2, "lijf": 0.84, "diep": 0.06, "diepVan": 22, "diepMax": 0.7, "mPass": 1.2, "steek": 0.5, "oog": 0.3, "buiten": 0.15, "vol": 0.93, "dicht": 0.75, "dichtM": 9, "pakVan": 20, "pakS": 0, "pakX": 0, "counter": 0.2, "moeSnel": 0.35, "tkf": {"aan": {"stijl": {"verdedigend": 0.661, "aanvallend": 1.185}, "druk": {"laag": 1.066, "hoog": 0.96}, "via": {"vleugels": 1.515, "lang": 0.835}, "linie": {"diep": 0.706, "hoog": 1.086}, "tempo": {"rustig": 1.214, "snel": 1.014}, "breedte": {"smal": 0.937, "breed": 1.074}}, "ver": {"stijl": {"verdedigend": 1.321, "aanvallend": 0.919}, "druk": {"laag": 1.031, "hoog": 0.96}, "via": {"vleugels": 0.885, "lang": 0.964}, "linie": {"diep": 1.376, "hoog": 0.821}, "tempo": {"rustig": 0.979, "snel": 1.061}, "breedte": {"smal": 1.021, "breed": 1.045}}}}, (vrij.v || 4) >= 5 ? V5 : {}, (vrij.v || 4) >= 5 && vrij.V5x ? vrij.V5x : {}, (vrij.v || 4) >= 8 ? V8 : {}, (vrij.v || 4) >= 8 && vrij.V8x ? vrij.V8x : {}, (vrij.v || 4) >= 11 ? V11 : {}, (vrij.v || 4) >= 11 && vrij.V11x ? vrij.V11x : {}, vrij.P || {}) : null, Q = vrij ? vrij.kw : null, Qg = [1, 1], Qv = [0, 0], score = [0, 0], schoten = [0, 0], opDoel = [0, 0], xgS = [0, 0];
    /* per speler: kwaliteit, fitheid en of hij op zijn plek staat. Daaruit volgt elke vijf minuten opnieuw wat hij waard is. */
    var MINDER = 0.86, VS = null, minNu = 0, wisN = [0, 0], tel2 = { geel: [0, 0], rood: [0, 0], bless: [0, 0], pen: [0, 0], vrij: [0, 0], hoek: [0, 0], fout: [0, 0] };
    /* (versie 11) de eigen waardes van een speler (C.eigen): hoeveel beter of slechter hij hierin is dan normaal op zijn plek */
    function EW(k, i, w, m){ var z = N11 && VS ? VS[k][i] : null; return z && z.e && z.e[w] ? macht(z.e[w], VP[m]) : 1; }
    function effV(z){ return z.kw * (0.7 + 0.3 * z.fit / 100) * z.pf * z.vers; }
    if (vrij){
      VS = [0, 1].map(function(k){ return pl[k].map(function(q, i){ var z = (vrij.spelers && vrij.spelers[k][i]) || {}; return { kw: z.kw != null ? z.kw : vrij.kw[k][i], fit: z.fit != null ? z.fit : 100, pf: z.pf != null ? z.pf : 1, e: z.e, sinds: 0, vers: 1, geel: false }; }); });
      Q = [0, 1].map(function(k){ return VS[k].map(effV); });
      [0, 1].forEach(function(k){ var t = 0, a = 0; Q[k].forEach(function(q, i){ if (pl[k][i].pos !== 'KEE'){ t += q; a++; } }); Qg[k] = t / Math.max(1, a); var tv0 = 0, av0 = 0; Q[k].forEach(function(q, i){ if (pl[k][i].pos === 'VER'){ tv0 += q; av0++; } }); Qv[k] = av0 ? tv0 / av0 : Qg[k]; });
    }
    function manMin(k){ var n = 0; for (var i = 0; i < 11; i++) if (sp[k][i].weg) n++; return n; }
    function herQ(){ [0, 1].forEach(function(k){ var t = 0, a = 0, fm = N5 ? Math.pow(MINDER, manMin(k)) : 1; VS[k].forEach(function(z, i){ Q[k][i] = effV(z) * fm; var pm = sp[k][i]; if (pm.v0 == null) pm.v0 = pm.vmax / (pm.es || 1); pm.vmax = pm.v0 * EW(k, i, 'sn', 'eSn') * (1 - VP.moeSnel * (100 - z.fit) / 100); if (!sp[k][i].kee && !sp[k][i].weg){ t += Q[k][i]; a++; } }); Qg[k] = t / Math.max(1, a); var tv = 0, av = 0; sp[k].forEach(function(pm, i){ if (pm.pos === 'VER' && !pm.weg){ tv += Q[k][i]; av++; } }); Qv[k] = av ? tv / av : Qg[k]; }); }
    function ta9(k){ return (N9 && (vrij.TA9x || TA9)[tkNu[k].tackelen]) || TA0; }
    function dek9(){ return vrij.DEK9x || DEK9; }
    function tkF(k, wat){ var tb = VP.tkf && VP.tkf[wat]; if (!tb) return 1; var f = 1, t = tkNu[k]; for (var key in tb){ var w = tb[key][t[key]]; if (w) f *= w; }
      /* (versie 5) verdedigend spelen met weinig aanvallers leverde te weinig op, alles naar voren te veel */
      if (N5){ if (wat === 'aan'){ var dd = (t.stijl === 'verdedigend' ? 1 : 0) + (t.linie === 'diep' ? 1 : 0); if (dd){ var na = 0; pl[k].forEach(function(q){ if (q.pos === 'AAN') na++; }); f *= macht(1 + VP.defA + VP.defSp * (3 - klem(na, 1, 3)) + (na <= 1 ? VP.def1 : 0), dd); } } else if (t.stijl === 'aanvallend' && t.linie === 'hoog') f *= VP.aanV; }
      if (N8){ var t8 = T8[wat] || {}, f8 = 1, g8 = (T8.klem || {})[wat]; for (var k8 in t8){ var w8 = t8[k8][t[k8]]; if (w8) f8 *= w8; } f *= g8 ? klem(f8, g8[0], g8[1]) : f8; }
      if (N11 && wat === 'ver' && t.stijl === 'aanvallend' && t.linie === 'diep') f *= VP.gat;   /* het gat op het middenveld */
      if (N11 && wat === 'ver' && t.stijl === 'verdedigend' && t.druk === 'laag') f *= VP.wacht;   /* wie alleen maar afwacht, geeft de ander tijd */
      return f; }

    /* de spelers */
    var sp = [[], []], alle = [];
    [0, 1].forEach(function(k){ pl[k].forEach(function(q, i){
      var ax = (k ? 100 - q.x : q.x) * 1.05, ay = (k ? 100 - q.y : q.y) * 0.68;
      var o = { k: k, i: i, pos: q.pos, kee: q.pos === 'KEE', ad: diepte(k, ax), ay: ay, x: ax, y: ay, vx: 0, vy: 0, fx: ri(k), fy: 0, vmax: (8.4 + r() * 1.3) * (vrij ? macht(Q[k][i] / ((Qg[0] + Qg[1]) / 2), VP.mSnel) : 1) * (q.pos === 'KEE' ? 1 : train(k, 'tv', 'trV')) * EW(k, i, 'sn', 'eSn'), es: EW(k, i, 'sn', 'eSn'), weg: false, vast: null, stun: 0, glij: 0, valt: 0, kop: 0, haast: 0.6 };
      sp[k][i] = o; alle.push(o);
    }); });
    function kee(k){ for (var i = 0; i < 11; i++) if (sp[k][i].kee) return sp[k][i]; return sp[k][0]; }
    var veldLijst = [null, null], veldN = [-1, -1];
    function veld(k){ var nw = 0, i; for (i = 0; i < 11; i++) if (sp[k][i].weg) nw++; if (veldN[k] !== nw){ veldN[k] = nw; veldLijst[k] = sp[k].filter(function(p){ return !p.weg && !p.kee; }); } return veldLijst[k].slice(); }
    function voet(p){ return { x: p.x + p.fx * 0.9, y: p.y + p.fy * 0.9 }; }

    /* de bal */
    var b = { x: L / 2, y: B / 2, h: 0, eig: null, vl: null, kb: 0, tKies: 0, duel: null };
    var gerekt = 0, opdracht = null, nu = 0, modus = 'dood', bz = [0, 0], script = null, stappen = [], aftrapK = 0, aftrapNa = true, kansMom = null, vier = null, segNu = -1, laatstePasser = null;

    var schoppen = 0;
    function trapVlag(){ schoppen++; }
    function geef(p){ b.eig = p; b.vl = null; b.kb = p.k; b.duel = null; }
    /* een bal onderweg: van waar hij nu is naar een punt of naar een speler, aankomst na T seconden */
    function trap(naar, punt, T, opt){
      opt = opt || {};
      var van = b.eig, p0 = { x: b.x, y: b.y }, pe = punt;
      /* (v10) een pass gaat naar een punt dat de ontvanger haalt: eerst iets langer onderweg (hooguit 1,35 keer),
         haalt hij het dan nog niet, dan komt het punt dichter bij hem. Voorzet en onderschepping zijn al haalbaar, die veranderen niet.
         Een korte tik naar iemand toe eindigt bij zijn voet, niet in het midden van zijn lijf. Geen r(). */
      if (N10 && naar && modus === 'spel'){
        if (!opt.kort){ var dN = afst(naar, punt), haalN = naar.vmax * 0.85; if (dN > haalN * T + 0.05){ T = Math.min(T * 1.35, dN / haalN); if (dN > haalN * T + 0.05){ punt = mix(naar, punt, haalN * T / dN); } pe = punt; } }
        else if (punt.x === naar.x && punt.y === naar.y) pe = voet(naar);
      }
      b.vl = { x0: p0.x, y0: p0.y, x1: pe.x, y1: pe.y, t0: nu, T: Math.max(0.08, T), hoog: opt.hoog || 0, naar: naar, na: opt.na || null, kort: !!opt.kort, recht: !!opt.recht, h0: opt.h0 || 0, h1: opt.h1 || 0 };
      b.eig = null;
      if (naar && !(naar.vast && naar.vast.x === punt.x && naar.vast.y === punt.y && naar.vast.tot > nu + T)){ naar.vast = { x: punt.x, y: punt.y, tot: nu + T + 0.3, op: nu + T }; }
      if (van){ laatstePasser = van; if (!opt.kort){ trapVlag(); ev.push({ t: nu, s: opt.schot ? 'schot' : 'pass', k: van.k, i: van.i, naar: naar ? naar.i : -1, nk: naar ? naar.k : -1, x0: p0.x, y0: p0.y, x1: punt.x, y1: punt.y, T: T, hoog: opt.hoog || 0 }); } }
    }
    function passTijd(d, hoog){ return hoog ? klem(d / 21, 0.55, 1.9) : klem(d / (13 + d * 0.33), 0.22, 1.5); }

    /* de vorm van een ploeg: waar hoort speler p te staan, gegeven de bal en wie hem heeft */
    function bsLijn(k){ /* tot waar een aanvaller van ploeg k mag staan (diepte in zijn eigen richting) */
      var d0 = -1e9, d1 = -1e9, nn = 0, l = sp[1 - k], i, q, dq;
      for (i = 0; i < 11; i++){ q = l[i]; if (q.weg) continue; nn++; dq = k ? L - q.x : q.x; if (dq > d0){ d1 = d0; d0 = dq; } else if (dq > d1) d1 = dq; }
      return Math.max(nn > 1 ? d1 - 0.8 : 80, diepte(k, b.x), L / 2);
    }
    function vorm(p, bx, by){
      var k = p.k, tk = tkNu[k], met = b.kb === k, db = diepte(k, bx), d, y;
      if (p.kee){
        /* de keeper: op de lijn tussen bal en doel, met de bal ver weg wat verder van zijn lijn */
        var gx = vanDiepte(k, 0), hx = bx - gx, hy = by - B / 2, hl = lang(hx, hy) || 1, uit = met ? klem(3 + (db - 30) * 0.14, 3, 13) : klem(2 + (db - 20) * 0.07, 2, 6.5);
        return { x: gx + hx / hl * uit, y: klem(B / 2 + hy / hl * uit * 1.1, B / 2 - 6, B / 2 + 6) };
      }
      var breed = tk.breedte === 'breed' ? 1.16 : tk.breedte === 'smal' ? 0.86 : 1;
      d = p.ad + (db - 50) * (met ? 0.52 : 0.6) + (met ? 7 : -4);
      if (p.pos === 'VER') d += tk.linie === 'hoog' ? 7 : tk.linie === 'diep' ? -6 : 0;
      /* vrij spel: het blok blijft bij elkaar. Een diepe linie trekt ook het middenveld en de aanval terug. */
      if (p.pos === 'MID') d += tk.linie === 'hoog' ? (vrij ? 5 : 3) : tk.linie === 'diep' ? (vrij ? -6 : -3) : 0;
      if (vrij && p.pos === 'AAN') d += tk.linie === 'hoog' ? 2 : tk.linie === 'diep' ? -4 : 0;
      d += tk.stijl === 'aanvallend' ? 4 : tk.stijl === 'verdedigend' ? -4 : 0;
      y = B / 2 + (p.ay - B / 2) * (met ? 1.1 * breed : 0.76 * breed) + (by - B / 2) * (met ? 0.14 : 0.36);
      if (p.pos === 'VER') d = klem(d, met ? 16 : 8, met ? 72 : 60);
      else if (p.pos === 'MID') d = klem(d, 16, 88);
      else d = klem(d, 28, 96);
      return { x: vanDiepte(k, d), y: klem(y, 2.5, B - 2.5) };
    }
    /* alle doelen voor deze tel: de vorm, met daar bovenop de rollen (aanbieden, diep lopen, druk zetten, dekken) */
    function doelen(){
      var bp = b.vl ? { x: b.vl.x1, y: b.vl.y1 } : { x: b.x, y: b.y }, k, kb = b.kb;
      alle.forEach(function(p){ if (p.weg) return; var v = vorm(p, bp.x, bp.y); p.tx = v.x; p.ty = v.y; p.haast = 0.62; });
      if (modus === 'spel' || modus === 'script'){
        var met = veld(kb), zonder = veld(1 - kb), h = b.eig && b.eig.k === kb ? b.eig : b.vl && b.vl.naar && b.vl.naar.k === kb ? b.vl.naar : null, tk = tkNu[kb], tv = tkNu[1 - kb];
        var hp = h ? h : bp, grens = bsLijn(kb), rk = ri(kb);
        /* met de bal */
        var steun = met.filter(function(p){ return p !== h; }).sort(function(p, q){ return afst(p, hp) - afst(q, hp); });
        steun.slice(0, 2).forEach(function(p, nr){
          /* twee man bieden zich aan: schuin voor en schuin achter de man met de bal, weg van zijn bewaker */
          var kant = p.y >= hp.y ? 1 : -1, pt = { x: hp.x + rk * (nr ? -5 : 7), y: klem(hp.y + kant * (nr ? 11 : 9), 3, B - 3) };
          p.tx += (pt.x - p.tx) * 0.55; p.ty += (pt.y - p.ty) * 0.55; p.haast = 0.8;
        });
        met.forEach(function(p){
          var dp = diepte(kb, p.tx);
          if (p.pos === 'AAN' && p !== h){
            /* de spitsen lopen om beurten de diepte in en komen weer terug, nooit voorbij de laatste man */
            var fz = nu * 0.34 + p.i * 0.41, deel = fz - Math.floor(fz), loop = deel < 0.6 ? zacht(deel / 0.6) : 1 - zacht((deel - 0.6) / 0.4);
            dp += 8 * loop; p.ty += (((Math.floor(fz) * 7 + p.i * 13) % 11) / 5 - 1) * 5 * loop; if (loop > 0.3) p.haast = 0.9;
          }
          if (p.pos === 'VER' && Math.abs(p.ay - B / 2) > 15 && diepte(kb, bp.x) > 45 && (p.ay - B / 2) * (bp.y - B / 2) > 0){ dp += 13; p.haast = 0.85; /* de back gaat mee over de vleugel */ }
          if (tk.via === 'vleugels' && Math.abs(p.ay - B / 2) > 15) p.ty = B / 2 + (p.ty - B / 2) * 1.08;
          /* (versie 11) is de bal voorin, dan schuiven de middenvelders om beurten door naar de zestien */
          if (N11 && p.pos === 'MID' && p !== h && modus === 'spel' && diepte(kb, bp.x) > 64){ var fM = nu * 0.3 + p.i * 0.37, dM = fM - Math.floor(fM), lM = dM < 0.6 ? zacht(dM / 0.6) : 1 - zacht((dM - 0.6) / 0.4); dp += VP.loopM * lM; if (lM > 0.3) p.haast = Math.max(p.haast, 0.85); }
          /* (versie 11) een aanvaller die buitenspel loopt, komt snel terug: pas dan kan hij de bal weer krijgen */
          if (N11 && p.pos === 'AAN' && p !== h && diepte(kb, p.x) > grens) p.haast = 1.1;
          if (p !== h) dp = Math.min(dp, grens);
          p.tx = vanDiepte(kb, dp); p.ty = klem(p.ty, 2, B - 2);
        });
        /* zonder de bal: de dichtstbijzijnde zet druk, de tweede geeft rugdekking, de rest dekt de man in zijn zone */
        var doelwit = h ? (b.vl ? { x: b.vl.x1, y: b.vl.y1 } : h) : bp, eigenHelft = diepte(1 - kb, doelwit.x) < 50;
        var kracht = tv.druk === 'hoog' ? 1 : tv.druk === 'laag' ? (eigenHelft ? 0.85 : 0.2) : (eigenHelft ? 0.95 : 0.6);
        var rij = zonder.slice().sort(function(p, q){ return afst(p, doelwit) - afst(q, doelwit); }), gk = vanDiepte(1 - kb, 0);
        var naarDoel = { x: gk - doelwit.x, y: B / 2 - doelwit.y }, nl = lang(naarDoel.x, naarDoel.y) || 1; naarDoel.x /= nl; naarDoel.y /= nl;
        if (rij[0] && !(rij[0].stun > 0.001)){ var a1 = script ? 2.6 : 1.3; rij[0].tx += (doelwit.x + naarDoel.x * a1 - rij[0].tx) * kracht; rij[0].ty += (doelwit.y + naarDoel.y * a1 - rij[0].ty) * kracht; rij[0].haast = 0.75 + 0.3 * kracht; rij[0].druk = 1; }
        if (rij[1]){ var a2 = tv.druk === 'hoog' ? 4 : 7, zij = rij[1].y >= doelwit.y ? 1 : -1; rij[1].tx += (doelwit.x + naarDoel.x * a2 - rij[1].tx) * 0.55 * kracht; rij[1].ty += (doelwit.y + naarDoel.y * a2 + zij * 3 - rij[1].ty) * 0.55 * kracht; rij[1].haast = 0.8; }
        if (rij[2] && tv.druk === 'hoog'){ rij[2].tx += (doelwit.x + naarDoel.x * 5 - rij[2].tx) * 0.5; rij[2].ty += (doelwit.y - (rij[2].y >= doelwit.y ? -5 : 5) - rij[2].ty) * 0.5; rij[2].haast = 0.85; }
        var vd = zonder.filter(function(p){ return p.pos === 'VER'; }), gem = 0; vd.forEach(function(p){ gem += diepte(1 - kb, p.tx); }); gem = vd.length ? gem / vd.length : 20;
        rij.slice(2).forEach(function(p){
          var isV = p.pos === 'VER', dm = 1e9, man = null;
          if (isV) p.tx = vanDiepte(1 - kb, diepte(1 - kb, p.tx) * 0.45 + gem * 0.55);
          met.forEach(function(q){ if (q === h) return; var dq = lang(q.x - p.tx, q.y - p.ty); if (dq < dm){ dm = dq; man = q; } });
          if (man && dm < 11 && diepte(1 - kb, man.x) < 62){ p.ty += (man.y - p.ty) * 0.4; if (!isV) p.tx += (man.x + naarDoel.x * 2.5 - p.tx) * 0.3; p.haast = 0.75; }
        });
      }
      if (modus === 'spel'){
        var vg = volgende();
        if (vg && vg.soort === 'aanval' && vg.t - nu < 6 && vg.mom.pad){
          /* er komt een aanval aan: de schutter en de aangever sorteren alvast voor, zonder buitenspel te gaan staan */
          var mo = vg.mom, pd = mo.pad, Sv = m(pd[pd.length - 2]), Pv = m(pd[Math.max(0, pd.length - 3)]), kv = mo.k, gr = bsLijn(kv), sterk = b.kb === kv ? 0.6 : 0.3;
          var sc = sp[kv][mo.sp], asv = mo.as >= 0 ? sp[kv][mo.as] : null;
          if (sc && !sc.weg && sc !== b.eig && !sc.vast){ var ws = { x: vanDiepte(kv, Math.min(diepte(kv, Sv.x) - 12, gr - 1)), y: Sv.y }; sc.tx += (ws.x - sc.tx) * sterk; sc.ty += (ws.y - sc.ty) * sterk; sc.haast = 0.9; }
          if (asv && !asv.weg && asv !== b.eig && !asv.vast && asv !== sc){ var wa = { x: vanDiepte(kv, Math.min(diepte(kv, Pv.x) - 8, gr - 1)), y: Pv.y }; asv.tx += (wa.x - asv.tx) * sterk; asv.ty += (wa.y - asv.ty) * sterk; asv.haast = 0.9; }
        }
      }
      alle.forEach(function(p){
        if (p.weg) return;
        if (p.vast){ if (nu > p.vast.tot) p.vast = null; else { p.tx = p.vast.x; p.ty = p.vast.y; p.haast = p.vast.haast || 1.05; } }
        p.tx = klem(p.tx, 0.8, L - 0.8); p.ty = klem(p.ty, 0.8, B - 0.8);
      });
    }
    function beweeg(dt){
      alle.forEach(function(p){
        if (p.weg) return;
        var dx = p.tx - p.x, dy = p.ty - p.y, d = lang(dx, dy), top = p.vmax * klem(p.haast, 0.2, 1.5), wil = Math.min(top, d * 3.2), wx = d > 0.01 ? dx / d * wil : 0, wy = d > 0.01 ? dy / d * wil : 0;
        /* moet hij op tijd ergens zijn: dan precies zo hard als nodig */
        if (p.vast && p.vast.op != null && p.vast.op > nu + 0.02){ var nodig = d / (p.vast.op - nu); if (nodig > wil){ wil = Math.min(nodig, N10 && modus === 'spel' ? p.vmax * 1.15 : 13.5); wx = dx / d * wil; wy = dy / d * wil; } }
        if (p.stun > 0){ wx = 0; wy = 0; }
        var ax = wx - p.vx, ay = wy - p.vy, al = lang(ax, ay), amax = (p.vast ? 26 : 15) * dt;
        if (al > amax){ ax *= amax / al; ay *= amax / al; }
        p.vx += ax; p.vy += ay; p.x += p.vx * dt; p.y += p.vy * dt;
        var v = lang(p.vx, p.vy), gx = v > 1.2 ? p.vx / v : ri(p.k), gy = v > 1.2 ? p.vy / v : 0;
        if (b.eig === p && v <= 1.2){ gx = ri(p.k); gy = 0; }
        p.fx += (gx - p.fx) * Math.min(1, dt * 9); p.fy += (gy - p.fy) * Math.min(1, dt * 9);
        var fl = lang(p.fx, p.fy) || 1; p.fx /= fl; p.fy /= fl;
        if (p.stun > 0) p.stun -= dt; if (p.glij > 0) p.glij -= dt; if (p.valt > 0) p.valt -= dt; if (p.kop > 0) p.kop -= dt;
        p.druk = 0;
      });
      /* niemand op elkaar */
      for (var a = 0; a < alle.length; a++) for (var c = a + 1; c < alle.length; c++){
        var A = alle[a], C2 = alle[c]; if (A.weg || C2.weg) continue;
        var ex = C2.x - A.x, ey = C2.y - A.y, ed = lang(ex, ey), min = A.vast || C2.vast ? 1.1 : A.k === C2.k ? 2.4 : 1.5;
        if (ed < min && ed > 0.001){ var du = (min - ed) / 2 * 0.5; A.x -= ex / ed * du; A.y -= ey / ed * du; C2.x += ex / ed * du; C2.y += ey / ed * du; }
      }
    }

    /* ---------- het vrije spel: de man met de bal kiest ---------- */
    function volgende(){
      if (vrij) return null;
      for (var j = Math.max(0, segNu) + (segNu < 0 ? 0 : 1); j < segs.length; j++){
        var s = segs[j];
        if (s.soort === 'opbouw' && s.voor){ var ct = s.mCounter && !s.voor.sh && s.voor.m % 2 === 0; /* een counter: tot die tijd heeft juist de andere ploeg de bal */ return { j: j, t: T0[j], k: ct ? 1 - s.voor.k : s.voor.k, mom: s.voor, soort: ct ? 'counter' : 'aanval' }; }
        if (s.soort === 'kans' && s.mom) return { j: j, t: T0[j], k: s.mom.k, mom: s.mom, soort: s.mom.sh ? 'stuk' : 'aanval' };
        if (s.soort === 'kaart' && s.mom && (s.mom.s === 'geel' || s.mom.s === 'rood')) return { j: j, t: T0[j], k: 1 - s.mom.k, mom: s.mom, soort: 'kaart', wie: inv.wie ? inv.wie(s.mom) : -1 };
        if (s.soort === 'rust' || s.soort === 'eind') return null;
      }
      return null;
    }
    function vrijheid(p, k){ var d = 1e9; veld(1 - k).forEach(function(o){ var x = afst(o, p); if (x < d) d = x; }); return d; }
    function baan(a, c, k){ /* hoe vrij is de lijn van a naar c: de kleinste afstand van een tegenstander tot de baan */
      var best = 1e9, wie = null, waar = 0;
      sp[1 - k].forEach(function(o){ if (o.weg) return; var q = totLijn(o, a, c); if (q.u < 0.08) return; var d = q.d - q.u * 0.6; if (d < best){ best = d; wie = o; waar = q.u; } });
      return { d: best, wie: wie, u: waar };
    }
    /* (versie 11) de keeper heeft de bal. Kort uitspelen doet hij alleen als er niemand van de tegenstander in de buurt van hem of van de baan
       van de bal staat. Kan dat niet, dan wacht hij eerst even en trapt hij daarna ver uit; wie het eerst bij die bal is, heeft hem */
    var wachtK = [0, 0];
    function uittrap(h){
      var k = h.k, best = null, bs = -1e9, vast = vrijheid(h, k) < VP.uitVrij;
      if (!vast) veld(k).forEach(function(q){
        var d = afst(h, q); if (d < 8 || d > 34 || q.stun > 0.001) return;
        var open = vrijheid(q, k), ln = 1e9; veld(1 - k).forEach(function(p){ ln = Math.min(ln, totLijn(p, h, q).d); });
        if (ln < VP.uitVrij) return;
        var sc = Math.min(open, 12) + r() * 4 - Math.abs(d - 18) * 0.15; if (sc > bs){ bs = sc; best = q; }
      });
      if (best){ wachtK[k] = 0; trap(best, { x: best.x, y: best.y }, passTijd(afst(h, best), 0), {}); return; }
      wachtK[k]++; if (wachtK[k] < 4){ b.tKies = nu + 0.4; return; }
      wachtK[k] = 0;
      var Pv = { x: vanDiepte(k, diepte(k, h.x) + 42 + r() * 12), y: klem(B / 2 + (r() - 0.5) * 44, 6, B - 6) }, W = null, wt = 1e9;
      var grU = bsLijn(k) + 0.2;
      veld(0).concat(veld(1)).forEach(function(p){ if (p.k === k && diepte(k, p.x) > grU) return; var tp = afst(p, Pv) / p.vmax - (p.k === k ? 0.25 : 0); if (tp < wt){ wt = tp; W = p; } });
      if (W) trap(W, Pv, passTijd(afst(h, Pv), 1) * 1.15, { hoog: 0.85 }); else b.tKies = nu + 0.3;
    }
    function beslis(){
      if (N11 && b.eig.kee){ uittrap(b.eig); return; }
      var h = b.eig, k = h.k, tk = tkNu[k], tv = tkNu[1 - k], dh = diepte(k, h.x), rk = ri(k), vg = opdracht ? { t: nu + 1.2, k: opdracht.mo.k, mom: opdracht.mo, soort: 'aanval' } : volgende(), dtA = vg ? vg.t - nu : 99;
      var houden = vg && dtA < 5 && vg.k === k, weg = vg && dtA < 5 && vg.k !== k && dtA > 0.4;
      var wil = k ? 1 - inv.bezit0 : inv.bezit0, heb = bz[k] / Math.max(1, bz[0] + bz[1]);
      var kans = 0.15 * (tk.tempo === 'snel' ? 1.3 : tk.tempo === 'rustig' ? 0.75 : 1) * (tv.druk === 'hoog' ? 1.3 : tv.druk === 'laag' ? 0.85 : 1);
      if (!vrij){ if (heb > wil + 0.04) kans *= 2; else if (heb < wil - 0.04) kans *= 0.4;
      if (dh > 78) kans = Math.max(kans, 0.55); if (dh > 90) kans = 0.92; }
      else {
        /* balverlies hangt af van de man met de bal tegen de ploeg tegenover hem */
        /* balverlies: de man met de bal tegen wie het dichtst bij hem staat, en een beetje tegen de hele ploeg */
        var nab = veld(1 - k).sort(function(p, q){ return afst(p, h) - afst(q, h); })[0], qTegen = nab && afst(nab, h) < 14 ? 0.65 * Q[1 - k][nab.i] + 0.35 * Qg[1 - k] : Qg[1 - k];
        kans = klem(kans * VP.bal * macht(qTegen / Q[k][h.i], VP.mBal) * (N11 ? (nab && afst(nab, h) < 14 ? EW(1 - k, nab.i, 've', 'eBal') : 1) / EW(k, h.i, h.kee ? 'ui' : 'pa', h.kee ? 'eUi' : 'ePa') : 1) * (dh > 70 ? VP.eind : 1), 0.01, 0.8);
        /* de ruimte achter de laatste linie: hoe hoger de tegenstander staat, hoe vaker een bal in de diepte */
        if (!h.kee){
          var dO = vanDiepte(k, L), lijnD = 1e9, laatste = null;
          veld(1 - k).forEach(function(p){ var dd = Math.abs(dO - p.x); if (dd < lijnD){ lijnD = dd; laatste = p; } });
          var hd = Math.abs(dO - h.x);
          var nUit = 0; veld(1 - k).forEach(function(p){ if (diepte(k, p.x) < dh - 2) nUit++; });
          if (laatste && lijnD > VP.diepVan && hd > lijnD - 3 && hd < lijnD + 34 + nUit * 3){
            var pd = (1 + VP.counter * nUit) * VP.diep * Math.min(VP.diepMax, (lijnD - VP.diepVan) / 20) * (tv.druk === 'hoog' ? 1.12 : tv.druk === 'laag' ? 0.9 : 1) * (tk.via === 'lang' ? 1.3 : 1) * (tk.tempo === 'snel' ? 1.15 : tk.tempo === 'rustig' ? 0.9 : 1);
            if (r() < klem(pd, 0, 0.5) && steek(h, laatste, lijnD)) return;
          }
        }
        /* een verdediger dichtbij zoekt het duel: daar telt zijn kwaliteit tegen die van de man met de bal */
        if (nab && !h.kee && !nab.kee && afst(nab, h) < 5 && r() < VP.duelKans * (N9 && tkNu[nab.k].dekking === 'man' ? dek9().duel : 1)){ b.duel = { o: nab, h: h, tot: nu + 1.2 }; nab.vast = { x: h.x, y: h.y, tot: nu + 1.2, haast: 1.25 }; h.vast = { x: klem(h.x + ri(k) * 3, 2, L - 2), y: h.y, tot: nu + 1.2, haast: 0.55 }; b.tKies = nu + 1.3; return; }
        /* schieten: hoe dichter bij het doel, hoe eerder */
        if (!h.kee){
          var gd = afst(h, { x: vanDiepte(k, L), y: B / 2 }), ps = gd < 10 ? 0.8 : gd < 17 ? 0.5 : gd < 24 ? (N11 ? VP.ver1 : 0.16) : gd < 31 ? (N11 ? VP.ver2 : 0.035) : 0;
          /* (versie 11) aan de zijkant bij de achterlijn: soms een voorzet, als er minstens twee man voor het doel staan */
          if (N11 && !opdracht && modus === 'spel' && dh > 80 && Math.abs(h.y - B / 2) > 14 && rest() > 3 && r() < VP.voor * (tk.via === 'vleugels' ? 1.3 : tk.via === 'midden' ? 0.8 : 1) && voorDoel(k, h).length > 1){ voorzet(k, h, 'voor'); return; }
          if (N11 && ps && !opdracht && modus === 'spel' && dh > 66 && r() < VP.loop && inloop(h, dh)) return;
          /* in een volle zone krijg je het schot minder vaak weg */
          var nd = ps ? tussen(h, k) : 0;
          if (ps && r() < Math.min(0.97, ps * VP.schot * slotF(k) * macht(VP.dicht, nd) * (1 - VP.pakS * klem((VP.pakVan - lijnD) / VP.pakVan, 0, 1)))){ schiet(h, gd); return; }
        }
      }
      if (h.kee) kans *= 0.3;
      if (houden) kans = 0; if (weg) kans = dtA < 3.6 ? 1 : 0.6;
      var maten = sp[k].filter(function(p){ return !p.weg && p !== h; }), doelP = houden && vg.soort !== 'kaart' && vg.soort !== 'counter' ? m(vg.mom.pad[0]) : null;
      /* voor een kaart moet de man die de overtreding krijgt de bal hebben */
      if (houden && vg.soort === 'kaart' && vg.wie >= 0 && sp[k][vg.wie] && !sp[k][vg.wie].weg){
        var W = sp[k][vg.wie];
        if (W === h){ h.vast = { x: klem(h.x + rk * 3, 3, L - 3), y: h.y, tot: nu + 0.5, haast: 0.5 }; b.tKies = nu + 0.45; return; }
        if (dtA < 1.7){ var Tw = klem(dtA - 0.12, 0.25, 1.2); trap(W, { x: W.x + W.vx * Tw * 0.5, y: W.y + W.vy * Tw * 0.5 }, Tw, { hoog: afst(h, W) > 30 ? 0.7 : 0 }); return; }
      }
      /* het een-tweetje: de bal gaat meteen terug naar de man die doorliep */
      if (b.et){ var et = b.et; b.et = null;
        if (et.naar === h && nu < et.tot && !et.van.weg && !houden && !weg){
          var ptE = { x: klem(et.van.x + et.van.vx * 0.45, 3, L - 3), y: klem(et.van.y + et.van.vy * 0.45, 3, B - 3) };
          if (diepte(k, ptE.x) <= bsLijn(k) && baan(h, ptE, k).d > 2 && afst(h, ptE) > 4 && afst(h, ptE) < 22){ trap(et.van, ptE, passTijd(afst(h, ptE), 0), {}); ev.push({ t: nu, s: 'eentwee', k: k, i: et.van.i }); return; }
        }
      }
      if (r() < kans){ if (verlies(h, weg)) return; }
      /* de bal houden: de beste pass, of zelf een stuk dribbelen */
      var best = null, bs = -1e9, onderDruk = vrijheid(h, k) < 3.5, grens = bsLijn(k);
      maten.forEach(function(q){
        var T = passTijd(afst(h, q), 0), pt = { x: klem(q.x + q.vx * T * 0.6 + (q.kee ? 0 : rk * 1.5), 2, L - 2), y: klem(q.y + q.vy * T * 0.6, 2, B - 2) }, d = afst(h, pt);
        if (d < 5 || d > 46) return;
        var hoog = d > 30, ln = baan(h, pt, k), open = vrijheid(pt, k), winst = diepte(k, pt.x) - dh;
        if (!hoog && ln.d < 2.3) return; if (hoog && open < 5) return;
        if (diepte(k, pt.x) > grens + 0.5) return;
        /* (versie 11) ook niet naar iemand die nu al buitenspel staat */
        if (N11 && diepte(k, q.x) > grens + 0.2) return;
        var sc = winst * 0.5 * (tk.tempo === 'snel' ? 1.3 : tk.tempo === 'rustig' ? 0.7 : 1) + Math.min(open, 10) * 0.9 + Math.min(ln.d, 8) * 0.5 - Math.abs(d - 14) * 0.18 + r() * 7 - (hoog ? 5 : 0);
        if (winst < -8) sc -= onderDruk ? 1 : 6;
        if (q.kee) sc -= onderDruk ? 4 : 30;
        if (q === laatstePasser) sc -= 3;
        if (tk.via === 'vleugels' && Math.abs(pt.y - B / 2) > 18) sc += 4; if (tk.via === 'midden' && Math.abs(pt.y - B / 2) < 12) sc += 3; if (tk.via === 'lang' && hoog && winst > 15) sc += 9;
        if (!houden && !vrij && diepte(k, pt.x) > 84) sc -= 22;
        if (doelP){ sc -= afst(pt, doelP) * 0.3; if (diepte(k, pt.x) > diepte(k, doelP.x) + 6) sc -= 15; }
        if (sc > bs){ bs = sc; best = { q: q, pt: pt, T: passTijd(d, hoog), hoog: hoog ? Math.min(0.85, d / 55) : 0 }; }
      });
      /* dribbelen: ruimte voor je, of niemand vrij */
      var vooruit = { x: klem(h.x + rk * 8, 3, L - 3), y: klem(h.y + (r() - 0.5) * 6, 3, B - 3) };
      if (doelP){ var dl = afst(h, doelP) || 1; vooruit = { x: h.x + (doelP.x - h.x) / dl * Math.min(8, dl), y: h.y + (doelP.y - h.y) / dl * Math.min(8, dl) }; }
      var ruimte = vrijheid(vooruit, k), drib = h.kee ? -99 : (ruimte > 5 ? 4 + r() * 6 + (h.pos === 'AAN' ? 2 : 0) : -4) - (!houden && !vrij && diepte(k, vooruit.x) > 82 ? 20 : 0) - (doelP && afst(h, doelP) < 4 ? 8 : 0);
      if (best && bs >= drib){
        var dE = afst(h, best.pt), kanET = !best.hoog && dE < 19 && !h.kee && !best.q.kee && !houden && !weg && dh > 24 && dh < 80 && diepte(k, best.pt.x) >= dh - 4 && r() < 0.6;
        trap(best.q, best.pt, best.T, { hoog: best.hoog });
        if (kanET){ h.vast = { x: vanDiepte(k, Math.min(bsLijn(k) - 0.5, dh + 12)), y: klem(h.y + (best.pt.y - h.y) * 0.35, 3, B - 3), tot: nu + best.T + 1, haast: 1.15 }; b.et = { van: h, naar: best.q, tot: nu + best.T + 0.8 }; }
        return;
      }
      if (drib > -50 && (ruimte > 3 || !best)){
        if (ruimte <= 3) vooruit = { x: klem(h.x - rk * 5, 3, L - 3), y: klem(h.y + (h.y < B / 2 ? 4 : -4), 3, B - 3) };
        var Td = 0.55 + r() * 0.5; h.vast = { x: vooruit.x, y: vooruit.y, tot: nu + Td, haast: 0.82 }; b.tKies = nu + Td; ev.push({ t: nu, s: 'drib', k: k, i: h.i }); return;
      }
      if (best){ trap(best.q, best.pt, best.T, { hoog: best.hoog }); return; }
      b.tKies = nu + 0.3;
    }
    /* ---------- vrij spel: de klok van de wedstrijd, moe worden en wissels ---------- */
    /* de ploeg: focus, aanvoerder, specialisten, wie niet gewisseld mag worden; en de slotfase (wie achter staat jaagt) */
    var PL = (vrij && vrij.ploeg) || [{}, {}], jaag = [false, false], planNu = ['', ''], slotNu = false, slotGemeld = [0, 0], tkVoorSlot = [null, null];
    /* (versie 11) wie in de rust de druk verandert, krijgt ook meer of minder kaarten. Hier en niet in PL: een verlengde wedstrijd wordt twee keer gerekend */
    var kaartF = [PL[0].kaart || 1, PL[1].kaart || 1];
    function leeft(k, i){ return i != null && i >= 0 && !!sp[k][i] && !sp[k][i].weg && !!VS && !VS[k][i].inv; }
    function PA(k){ return (PL[k].aan || 1) * (leeft(k, PL[k].cap) ? 1.01 : 1) * (N7 ? (planNu[k] === 'aan' ? V7.pbAan : planNu[k] === 'ver' ? V7.pbVerA : 1) : 1); }
    function PV(k){ return (PL[k].ver || 1) * (leeft(k, PL[k].cap) ? 1.02 : 1) * (jaag[k] ? 0.72 : 1) * (N7 ? (planNu[k] === 'aan' ? V7.pbAanV : planNu[k] === 'ver' ? V7.pbVer : 1) : 1); }
    function vastF(k, o, opt){ var q = PL[k]; if (opt.sh === 'pen') return leeft(k, q.penSp) ? 1.09 : 1; var f = PA(k) / PV(o); if (opt.sh === 'hoek' || opt.sh === 'vrij') f *= (q.sh || 1) * (leeft(k, q.shSp) ? 1.35 : 1); return f; }
    function slotF(k){ return jaag[k] ? 1.6 : jaag[1 - k] ? 1.45 : slotNu ? 1.55 : 1; }
    function minuutVan(){ var z = segs[segNu]; if (!z || z.soort !== 'rust0' || !z.m) return minNu; if (vrij.minSeg) return z.m; var nn = z.n || 45; return Math.min(z.m + nn - 1, z.m + Math.floor(nn * (nu - T0[segNu]) / z.duur)); }
    function wissel(k, i, moet, vast){
      var bank = (vrij.bank && vrij.bank[k]) || [], best = -1, eerst = PL[k].eerst || [], rang = function(j){ var x = eerst.indexOf(j); return x < 0 ? 99 : x; };
      /* de invaller: wie de leerling als eerste koos (PL.eerst, in zijn volgorde), anders de beste van die linie */
      /* (versie 9) wie in het wedstrijdplan staat, blijft daarvoor bewaard: hij wordt niet eerder gewisseld en valt niet eerder in */
      var gepland = N9 ? (PL[k].plan || []).filter(function(pw){ return pw.m > minNu || (vast != null && pw.m === minNu && pw.i !== i); }) : [];
      if (vast == null && !moet && gepland.some(function(pw){ return pw.i === i; })) return false;
      if (vast != null){ if (bank[vast] && !bank[vast].op) best = vast; } else bank.forEach(function(q, j){ if (gepland.some(function(pw){ return pw.bi === j; })) return; if (q.op || q.pos !== sp[k][i].pos || (PL[k].nwBank || []).indexOf(j) >= 0) return; if (best < 0 || rang(j) < rang(best) || (rang(j) === rang(best) && q.kw > bank[best].kw)) best = j; });
      if (best < 0) return false;
      var q = bank[best], fq = q.fit == null ? 100 : q.fit;
      if (!moet && vast == null && rang(best) === 99 && q.kw * (0.7 + 0.3 * fq / 100) * 1.05 < 0.95 * effV(VS[k][i])) return false;
      q.op = true; VS[k][i] = { kw: q.kw, fit: fq, pf: q.pf || 1, e: q.e, sinds: minNu, vers: 1.05, geel: false, inv: true }; wisN[k]++; sp[k][i].gl = 0; ev.push({ t: nu, s: 'wissel', k: k, i: i, bi: best, m: minNu }); return true;
    }
    function perMinuut(mn){
      if (vrij.ploeg){
        /* (versie 9) het wedstrijdplan van de trainer: een wijziging in de rust en wissels op een vaste minuut */
        if (N9) [0, 1].forEach(function(k){
          var ru = PL[k].rust, vr9 = score[k] - score[1 - k];
          if (ru && mn === 46 && (ru.als === 'altijd' || (ru.als === 'voor' && vr9 > 0) || (ru.als === 'achter' && vr9 < 0) || (ru.als === 'gelijk' && vr9 === 0))){ tkNu[k] = Object.assign({}, tkNu[k], ru.tk); if (vrij.moeVan) vrij.moeTot[k] = vrij.moeVan(tkNu[k]); if (N11 && vrij.kaartVan) kaartF[k] = vrij.kaartVan(tkNu[k]); ev.push({ t: nu, s: 'tactiek', k: k, wat: 'rust', tk: Object.assign({}, tkNu[k]), m: mn }); }
          (PL[k].plan || []).forEach(function(pw){ if (pw.m === mn && wisN[k] < 5 && sp[k][pw.i] && !sp[k][pw.i].weg && !VS[k][pw.i].inv) wissel(k, pw.i, true, pw.bi); });
        });
        /* plan B na een uur: achter, dan alles naar voren; voor, dan de voorsprong vasthouden */
        if (mn === 60) [0, 1].forEach(function(k){
          var t = tkNu[k], vr = score[k] - score[1 - k], pb = t.planB, wat = '';
          if ((pb === 'aanvallen' || pb === 'beide') && vr < 0){ tkNu[k] = Object.assign({}, t, { stijl: 'aanvallend', tempo: 'snel' }); wat = 'aan'; }
          else if ((pb === 'verdedigen' || pb === 'beide') && vr > 0){ tkNu[k] = Object.assign({}, t, { stijl: 'verdedigend', linie: 'diep' }); wat = 'ver'; }
          if (wat){ planNu[k] = wat; if (vrij.moeVan) vrij.moeTot[k] = vrij.moeVan(tkNu[k]); ev.push({ t: nu, s: 'tactiek', k: k, wat: wat, tk: Object.assign({}, tkNu[k]), m: mn }); }
        });
        /* de slotfase: wie achter staat, gooit alles naar voren (meer schoten, achterin open) */
        slotNu = (mn >= 80 && mn <= 90) || mn >= 110;
        [0, 1].forEach(function(k){
          var was = jaag[k]; jaag[k] = slotNu && score[k] < score[1 - k];
          /* wie jaagt, zet de hele ploeg naar voren: aanvallend, hoge linie, hoog tempo; staat het weer gelijk, dan terug naar het eigen plan */
          if (jaag[k] && !was){ tkVoorSlot[k] = tkNu[k]; tkNu[k] = Object.assign({}, tkNu[k], { stijl: 'aanvallend', linie: 'hoog', tempo: 'snel', druk: 'hoog' }); }
          else if (!jaag[k] && was && tkVoorSlot[k]){ tkNu[k] = tkVoorSlot[k]; tkVoorSlot[k] = null; }
          if (jaag[k] && !slotGemeld[k]){ slotGemeld[k] = 1; ev.push({ t: nu, s: 'tactiek', k: k, wat: 'slot', tk: Object.assign({}, tkNu[k]), m: mn }); } });
      }
      /* elke vijf minuten moeier: weinig in het begin, veel aan het eind (zelfde formule als de server) */
      if (mn % 5 === 0) [0, 1].forEach(function(k){ var mt = (vrij.moeTot ? vrij.moeTot[k] : 0) * (N5 ? 1 + 0.25 * manMin(k) : 1); VS[k].forEach(function(z, i){ if (sp[k][i].weg) return; var a = (mn - z.sinds) / 90, c = Math.max(0, mn - 5 - z.sinds) / 90; z.fit = Math.max(0, z.fit - mt * (a * a - c * c) * (sp[k][i].kee ? 0.3 : 1)); }); });
      [0, 1].forEach(function(k){ ((vrij.wissels && vrij.wissels[k]) || []).forEach(function(w){
        if (w[0] !== mn) return; var moe = [], n2 = 0;
        VS[k].forEach(function(z, i){ if (!sp[k][i].kee && !sp[k][i].weg && z.fit < w[2] && !(!z.inv && (PL[k].nw || []).indexOf(i) >= 0)) moe.push(i); });
        moe.sort(function(a, c){ return VS[k][a].fit - VS[k][c].fit; }).forEach(function(i){ if (n2 < w[1] && wissel(k, i, false)) n2++; });
      }); });
      /* (versie 5) ook een fitte ploeg brengt na 72 minuten verse benen: de twee moeste spelers, als de bank iemand heeft die niet veel minder is */
      if (N5 && mn === 72) [0, 1].forEach(function(k){ if (!((vrij.wissels && vrij.wissels[k]) || []).length || wisN[k] >= 2) return; var kn = [], n3 = wisN[k];
        VS[k].forEach(function(z, i){ if (!sp[k][i].kee && !sp[k][i].weg && !z.inv && (PL[k].nw || []).indexOf(i) < 0) kn.push(i); });
        kn.sort(function(a, c){ return VS[k][a].fit - VS[k][c].fit || a - c; }).forEach(function(i){ if (n3 < 2 && wissel(k, i, false)) n3++; }); });
      herQ();
    }
    /* ---------- vrij spel: aanname, overtreding, kaart, spelhervatting ---------- */
    function dood(){ modus = 'dood'; b.eig = null; b.vl = null; b.duel = null; b.et = null; }
    function aanname(p){
      var o = 1 - p.k, M = veld(o).sort(function(x, y){ return afst(x, p) - afst(y, p); })[0];
      if (!M || afst(M, p) > 3) return;
      if (r() < klem(VP.aan * macht(Q[o][M.i] / Q[p.k][p.i], VP.mDuel) * (N11 ? EW(o, M.i, 've', 'eDuel') / EW(p.k, p.i, 'dr', 'eDuel') : 1), 0, 0.6)){
        /* (v10) de bal springt van de voet: 2,6 m verder in zijn looprichting; haalt de tegenstander dat niet in 0,35 s (plus opstarttijd OPS10), dan schuift het punt naar hem toe. Geen r(). */
        if (N10 && modus === 'spel'){
          var sv = lang(p.vx, p.vy), ux = sv > 0.5 ? p.vx : p.fx, uy = sv > 0.5 ? p.vy : p.fy, ul = Math.max(0.01, lang(ux, uy));
          var Ps = { x: klem(p.x + ux / ul * 2.6, 1, L - 1), y: klem(p.y + uy / ul * 2.6, 1, B - 1) }, hS = M.vmax * 0.85 * 0.35, dS = afst(M, Ps);
          if (dS > hS) Ps = mix(Ps, M, (dS - hS) / dS);
          trap(M, Ps, 0.35 + OPS10, { kort: true }); p.stun = 0.3; ev.push({ t: nu, s: 'verlies', k: p.k, hoe: 'aanname', i: p.i });
        } else { trap(M, { x: M.x, y: M.y }, 0.15, { kort: true }); ev.push({ t: nu, s: 'verlies', k: p.k, hoe: 'aanname' }); }
      }
    }
    /* de bal in de diepte: een aanvaller loopt achter de laatste man. Zijn snelheid en kwaliteit tegen die van de verdediger. */
    /* hoeveel verdedigers staan er nog tussen de man met de bal en het doel */
    function tussen(h, k){ var dX = vanDiepte(k, L), hd = Math.abs(dX - h.x), n = 0; veld(1 - k).forEach(function(p){ if (Math.abs(dX - p.x) < hd - 1 && Math.abs(p.y - h.y) < VP.dichtM) n++; }); return n; }
    /* (v10) waar haalt de laatste man de steekbal: het verste punt op de baan (een, 0,85, 0,7 of 0,55 van de weg) dat hij op tijd haalt.
       Geeft 0 als hij er niet bij kan of de bal dan nog geen 18 m gerold heeft. Geen r(). */
    function slideU(D, h, pt, d, Tv){ for (var n = 0; n < 4; n++){ var u = 1 - n * 0.15; if (d * u > 18 && afst(D, mix(h, pt, u)) <= D.vmax * 0.95 * Tv * u + 1) return u; } return 0; }
    /* (versie 11) de late loopactie: een middenvelder komt vanuit de tweede lijn en krijgt de bal in de loop, op de rand van de zestien of
       net erin. Komt de bal van de zijkant bij de achterlijn, dan is het een bal terug naar de rand. Hij schiet ineens, met de gewone kans
       van een schot uit het spel, dus tactiek en kwaliteit tellen precies zo mee. Komt de bal niet aan, dan zit een verdediger ertussen. */
    function inloop(h, dh){
      var k = h.k, o = 1 - k, gr = bsLijn(k), terug = dh > 84 && Math.abs(h.y - B / 2) > 11, M = null, Pt = null, Tm = 0, bw = 1e9;
      veld(k).forEach(function(p){
        if (p === h || p.pos !== 'MID' || p.vast || p.stun > 0.001) return;
        var dp = diepte(k, p.x); if (dp > gr + 0.3 || dp < 58) return;
        var q = { x: vanDiepte(k, terug ? L - 15 : L - 11), y: klem(p.y + (B / 2 - p.y) * 0.55, B / 2 - 11, B / 2 + 11) }, d = afst(h, q);
        if (d < 6 || d > 32) return;
        var dq = afst(p, q), T = klem(d / 17, 0.55, 1.7), kan; T = klem(dq / (p.vmax * 0.85), T, T * 1.4); kan = p.vmax * 0.85 * T; if (dq > kan) q = mix(p, q, kan / dq);
        if (diepte(k, q.x) < L - 23 || afst(h, q) < 5) return;
        var w = afst(q, { x: vanDiepte(k, L), y: B / 2 }) + r() * 8; if (w < bw){ bw = w; M = p; Pt = q; Tm = T; }
      });
      if (!M) return false;
      var D = veld(o).sort(function(p, q){ return afst(p, Pt) - afst(q, Pt); })[0]; if (!D) return false;
      var raakt = r() < klem(VP.inOk * (N11 ? EW(k, M.i, 'sn', 'eLoop') / EW(o, D.i, 'sn', 'eLoop') * EW(k, h.i, 'pa', 'eSteek') * EW(k, M.i, 'dr', 'eHalf') / EW(o, D.i, 've', 'eHalf') : 1) * macht(Q[k][M.i] / Q[o][D.i], VP.mDuel * 0.5) * macht(Q[k][h.i] / Qg[o], VP.mPass), 0.1, 0.9);
      ev.push({ t: nu, s: 'inloop', k: k, i: h.i, naar: M.i, terug: terug ? 1 : 0, ok: raakt ? 1 : 0 });
      M.vast = { x: Pt.x, y: Pt.y, tot: nu + Tm + 0.2, op: nu + Tm, haast: 1.3 };
      if (raakt) trap(M, Pt, Tm, { na: function(){
        b.tKies = nu + 0.5;
        stappen.push({ t: nu + 0.1, doe: function(){ if (b.eig === M && modus === 'spel' && !b.duel) schiet(M, afst(M, { x: vanDiepte(k, L), y: B / 2 }), { in11: terug ? 'terug' : 'inloop' }); } });
      } });
      else { var On = mix(D, Pt, 0.6), To = klem(afst(h, On) / 17, 0.4, 1.6), kD = D.vmax * 0.85 * To, dD = afst(D, On); if (dD > kD) On = mix(D, On, kD / dD); trap(D, On, To, {}); ev.push({ t: nu, s: 'verlies', k: k, hoe: 'onderschept' }); }
      return true;
    }
    /* (versie 11) hoeveel tijd is er nog in deze helft? Vlak voor de rust begint er geen steekbal of voorzet meer die niet af kan */
    function rest(){ var z = segs[segNu]; return z && z.soort === 'rust0' ? T0[segNu] + z.duur - nu : 99; }
    function steek(h, D, lijnD){
      if (N11 && rest() < 7.5) return false;
      var uS = 0, k = h.k, o = 1 - k, doelX = vanDiepte(k, L), grS = N11 ? bsLijn(k) + 0.2 : 1e9;
      /* (versie 11) de voorste man die niet al buitenspel staat. Is die er niet, dan volgt een gewone keuze */
      var T = veld(k).filter(function(p){ return p !== h && diepte(k, p.x) <= grS; }).sort(function(p, q){ return diepte(k, q.x) - diepte(k, p.x); })[0];
      /* (versie 11) soms gaat een middenvelder de diepte in: de voorste die niet al buitenspel staat */
      if (N11 && T && r() < VP.diepM){ var grM = grS - 0.2, Tm = veld(k).filter(function(p){ return p !== h && p !== T && p.pos === 'MID' && !(p.stun > 0.001) && diepte(k, p.x) <= grM && diepte(k, p.x) > grM - 22 && afst(p, h) >= 7; }).sort(function(p, q){ return diepte(k, q.x) - diepte(k, p.x); })[0]; if (Tm) T = Tm; }
      if (!T || afst(T, h) < 7) return false;
      var pt = { x: doelX - ri(k) * (lijnD * 0.5 + 3), y: klem(T.y + (B / 2 - T.y) * 0.35, 9, B - 9) }, d = afst(h, pt), Tv = klem(d / 21, 0.7, 1.9);
      ev.push({ t: nu, s: 'steek', k: k, i: h.i, naar: T.i });
      if (r() < VP.buiten){ ev.push({ t: nu, s: 'buitenspel', k: k, i: T.i }); ev.push({ t: nu, s: 'verlies', k: k, hoe: 'buitenspel' }); trap(D, { x: D.x, y: D.y }, klem(afst(h, D) / 20, 0.3, 1.4), {}); return true; }
      if (r() < klem(VP.steek * (N11 ? EW(k, T.i, 'sn', 'eLoop') / EW(o, D.i, 'sn', 'eLoop') * EW(k, h.i, 'pa', 'eSteek') * EW(k, T.i, 'dr', 'eHalf') / EW(o, D.i, 've', 'eHalf') : 1) * macht(Q[k][T.i] / Q[o][D.i], VP.mDuel * 0.5) * macht(Q[k][h.i] / Qg[o], VP.mPass) * (T.vmax / D.vmax) * train(k, 'tv', 'trD') / train(o, 'tv', 'trD'), 0.1, 0.85)){
        D.stun = 0.5; T.vast = { x: pt.x, y: pt.y, tot: nu + Tv + 0.2, op: nu + Tv, haast: 1.3 };
        trap(T, pt, Tv, { hoog: d > 26 ? 0.5 : 0, na: function(){
          var doelP = { x: doelX, y: B / 2 }, loop = { x: T.x + ri(k) * Math.min(7, Math.max(0, afst(T, doelP) - 11)), y: T.y + (B / 2 - T.y) * 0.3 };
          var Tl = 0.9, Kc = null, eindL = 0;
          if (N11){
            /* (versie 11) hij loopt door tot voor het doel en schiet niet meer van ver. Komt hij in de buurt, dan komt de keeper een paar meter
               uit om het doel kleiner te maken */
            var dl = afst(T, doelP), lp = klem(dl - VP.oogTot, 0, VP.oogLoop), sn = T.vmax * 0.9; Kc = kee(o); loop = mix(T, doelP, dl > 0 ? lp / dl : 0); Tl = Math.max(0.9, lp / sn); eindL = nu + Tl;
            /* de verdedigers die hij voorbij is, jagen hem na en komen niet meer voor hem: anders is hij niet echt alleen voor de keeper */
            veld(o).filter(function(p){ var dp = afst(p, doelP); return dp > Math.max(14, dl - 15) && dp < dl + 25; }).sort(function(p, q){ return afst(p, T) - afst(q, T); }).forEach(function(p, n2){
              p.vast = { x: loop.x - ri(k) * (2.5 + n2 * 2), y: loop.y + (p.y - loop.y) * Math.min(0.8, 0.15 + n2 * 0.15), tot: eindL, haast: 1.05 };
            });
            stappen.push({ t: nu + Math.max(0, (dl - VP.keeVan) / sn), doe: function(){
              if (Kc.weg || b.eig !== T || modus !== 'spel' || afst(T, doelP) > VP.keeVan + 2) return;
              Kc.vast = Object.assign(mix(doelP, loop, Math.min(0.6, VP.keeUit / Math.max(1, afst(loop, doelP)))), { tot: eindL + 0.3, haast: 1.1 }); ev.push({ t: nu, s: 'keeuit', k: o, i: Kc.i });
            } });
          }
          T.vast = { x: loop.x, y: loop.y, tot: nu + Tl, haast: 1.2 }; b.tKies = nu + Tl + 0.4;
          stappen.push({ t: nu + Tl - 0.05, doe: function schot(){
            if (b.eig !== T || modus !== 'spel' || b.duel) return;
            /* (versie 11) kwam hij minder snel vooruit dan gedacht, dan loopt hij nog hoogstens anderhalve tel door */
            if (N11 && afst(T, doelP) > VP.oogMax){
              if (nu > eindL + 1.5){ b.tKies = nu; return; }
              T.vast = { x: loop.x, y: loop.y, tot: nu + 0.3, haast: 1.2 }; b.tKies = nu + 0.4; if (Kc.vast) Kc.vast.tot = nu + 0.4; stappen.push({ t: nu + 0.1, doe: schot }); return;
            }
            schiet(T, afst(T, doelP), { basis: VP.oog, sh: 'alleen', vast: true });
          } });
        } });
      } else if (N10 && modus === 'spel' && !opdracht && d > 18 && (uS = slideU(D, h, pt, d, Tv)) > 0){
        /* (v10) de laatste man: de aanvaller sprint op de bal af, de verdediger komt in volle sprint terug en glijdt hem weg.
           Soms over de zijlijn (ingooi), dicht bij het doel soms achter (hoekschop), anders naar een ploeggenoot. */
        var Ps = mix(h, pt, uS), TvS = Math.max(0.6, Tv * uS);
        T.vast = { x: pt.x, y: pt.y, tot: nu + Tv + 0.2, op: nu + Tv, haast: 1.3 };
        D.vast = { x: Ps.x, y: Ps.y, tot: nu + TvS + 0.2, op: nu + TvS * 0.95, haast: 1.3 };
        trap(null, Ps, TvS, { hoog: d > 26 ? 0.4 : 0, na: function(){
          var u = r(), zijL = Ps.y < B / 2 ? -1 : 1;
          D.glij = 0.45; D.stun = 0.35; D.vast = null; T.vast = null;
          ev.push({ t: nu, s: 'verlies', k: k, hoe: 'tackle' }); ev.push({ t: nu, s: 'tackle', k: o, i: D.i, laatst: 1 });
          if (modus === 'spel' && u < 0.25 && Math.abs(Ps.y - B / 2) > 12){
            var lijnS = { x: klem(Ps.x - ri(k) * 3, 4, L - 4), y: zijL < 0 ? 0.5 : B - 0.5 }, uitS = { x: lijnS.x, y: zijL < 0 ? -1.3 : B + 1.3 };
            var G = veld(k).sort(function(p, q){ return afst(p, lijnS) - afst(q, lijnS); })[0];
            if (G){ trap(null, uitS, klem(afst(Ps, uitS) / 18, 0.35, 1.3), { na: function(){ zetIngooi(G, k, lijnS); } }); return; }
          }
          if (modus === 'spel' && u < 0.4 && diepte(k, Ps.x) > L - 22){
            var Ph = { x: doelX + ri(k) * 1.5, y: zijL < 0 ? klem(Ps.y - 6, 1, B / 2 - 9) : klem(Ps.y + 6, B / 2 + 9, B - 1) };
            trap(null, Ph, klem(afst(Ps, Ph) / 20, 0.4, 1.4), { na: function(){ hoek(k, Ph.y); } }); return;
          }
          var D2 = veld(o).filter(function(p){ return p !== D; }).sort(function(p, q){ return afst(p, D) - afst(q, D); })[0] || D;
          trap(D2, { x: D2.x, y: D2.y }, D2 === D ? 0.12 : klem(afst(D, D2) / 16, 0.35, 1.4), { kort: true });
        } });
      } else { var onder = { x: D.x + (pt.x - D.x) * 0.5, y: D.y + (pt.y - D.y) * 0.5 }; trap(D, onder, klem(afst(h, onder) / 21, 0.5, 1.6), { hoog: d > 26 ? 0.4 : 0 }); ev.push({ t: nu, s: 'verlies', k: k, hoe: 'onderschept' }); }
      return true;
    }
    function rood(p, tweede){ p.weg = true; tel2.rood[p.k]++; ev.push({ t: nu, s: 'rood', k: p.k, i: p.i, tweede: !!tweede, m: minNu }); }
    function fout(dader, slacht){
      var k = slacht.k, o = dader.k, z = r(), vd = VS[o][dader.i]; tel2.fout[o]++; ev.push({ t: nu, s: 'fout', k: o, i: dader.i });
      var kf = kaartF[o] * ta9(o).kaart * (leeft(o, PL[o].cap) ? 0.85 : 1);
      if (z < VP.geel * kf){ if (vd.geel) rood(dader, true); else { vd.geel = true; tel2.geel[o]++; ev.push({ t: nu, s: 'geel', k: o, i: dader.i, m: minNu }); } }
      else if (z < VP.geel * kf + VP.rood) rood(dader, false);
      if (r() < VP.bless){ tel2.bless[k]++; ev.push({ t: nu, s: 'blessure', k: k, i: slacht.i, m: minNu }); if (!wissel(k, slacht.i, true)) VS[k][slacht.i].pf *= 0.8; }
      herQ();
      var inBox = diepte(k, slacht.x) > L - 16.5 && Math.abs(slacht.y - B / 2) < 20.15, plek = { x: slacht.x, y: slacht.y }, gd = afst(plek, { x: vanDiepte(k, L), y: B / 2 });
      dood();
      if (inBox){ strafschop(k); return; }
      b.x = plek.x; b.y = plek.y; slacht.stun = 0; slacht.vast = { x: plek.x - ri(k) * 1.2, y: plek.y, tot: nu + 2.6, haast: 0.6 };
      if (gd < 30){ var gx = vanDiepte(k, L) - plek.x, gy = B / 2 - plek.y, gl = Math.max(1, lang(gx, gy)); veld(o).sort(function(p, q){ return afst(p, plek) - afst(q, plek); }).slice(0, 3).forEach(function(p, n2){ p.vast = { x: plek.x + gx / gl * 9.15 - gy / gl * (n2 - 1) * 0.9, y: plek.y + gy / gl * 9.15 + gx / gl * (n2 - 1) * 0.9, tot: nu + 2.7, haast: 1 }; }); }
      if (N11 && gd < 42) lijnVrij(k, slacht, gd);
      stappen.push({ t: nu + 2.6, doe: function(){
        if (modus !== 'dood' || b.eig || b.vl) return;
        var nem = slacht.weg ? veld(k)[0] : slacht; if (!nem) return;
        b.x = plek.x; b.y = plek.y; geef(nem); modus = 'spel';
        if (gd < 27 && r() < 0.55){ tel2.vrij[k]++; schiet(nem, gd, { basis: 0.06, sh: 'vrij', vast: true }); }
        else if (gd < 42 && r() < 0.6){ tel2.vrij[k]++; voorzet(k, nem, 'vrij'); }
        else b.tKies = nu + 0.2;
      } });
    }
    /* (versie 11) een vrije trap in de buurt van het doel: de verdedigers die niet in de muur staan, vormen een lijn bij de zestien. De
       aanvallers wachten net voor die lijn, dus niet buitenspel, en lopen pas naar binnen als de bal komt */
    function lijnVrij(k, nem, gd){
      var o = 1 - k, dl = L - klem(gd * 0.45, 9, 16), rijO = 0;
      veld(o).filter(function(p){ return !p.vast; }).sort(function(p, q){ return diepte(k, q.x) - diepte(k, p.x); }).slice(0, 5).forEach(function(p){ p.vast = { x: vanDiepte(k, dl), y: B / 2 + (rijO++ - 2) * 5, tot: nu + 2.7, haast: 1.1 }; });
      veld(k).filter(function(p){ return p !== nem; }).sort(function(p, q){ return q.ad - p.ad; }).slice(0, 4).forEach(function(p, n2){ p.vast = { x: vanDiepte(k, dl - 1.5), y: B / 2 + (n2 - 1.5) * 5.5, tot: nu + 2.7, haast: 1.1 }; });
    }
    function strafschop(k){
      var stip = { x: vanDiepte(k, L - 11), y: B / 2 }, nem = veld(k).sort(function(p, q){ return q.ad - p.ad; }).slice(0, 4).sort(function(p, q){ return Q[k][q.i] * EW(k, q.i, 'sc', 'eKies') - Q[k][p.i] * EW(k, p.i, 'sc', 'eKies'); })[0];
      if (leeft(k, PL[k].penSp)) nem = sp[k][PL[k].penSp];
      if (!nem){ var Kx = kee(1 - k); geef(Kx); modus = 'spel'; return; }
      tel2.pen[k]++; ev.push({ t: nu, s: 'pen', k: k, i: nem.i, m: minNu });
      stappen.push({ t: nu + 0.6, doe: function(){ if (modus === 'dood' && !b.eig && !b.vl){ b.x = stip.x; b.y = stip.y; b.nieuw = true; } } });
      alle.forEach(function(p){ if (p.weg || p.kee || p === nem) return; var rij = (p.i * 5 + p.k * 3) % 7, yy = klem(B / 2 + (p.y - B / 2) * 0.75 + ((p.i * 3 + p.k) % 5 - 2) * 1.6, 9, B - 9), buiten = Math.abs(yy - B / 2) > 20.5; p.vast = { x: vanDiepte(k, L - (buiten ? 9 + rij * 1.6 : 18 + rij * 1.5)), y: yy, tot: nu + 3.6, haast: 0.8 }; });
      nem.vast = { x: stip.x - ri(k) * 2.5, y: stip.y, tot: nu + 3.4, haast: 1.1 };
      stappen.push({ t: nu + 3.5, doe: function(){ if (modus !== 'dood' || b.eig || b.vl) return; b.x = stip.x; b.y = stip.y; geef(nem); modus = 'spel'; schiet(nem, 11, { basis: 0.76, sh: 'pen', vast: true }); } });
    }
    /* (versie 11) wie staat er voor het doel om een voorzet te koppen: dichtbij genoeg, niet te veel aan de zijkant en niet buitenspel */
    function voorDoel(k, nem){ var gr = bsLijn(k) + 0.2; return veld(k).filter(function(p){ var dp = diepte(k, p.x); return p !== nem && dp > L - 22 && dp <= gr && Math.abs(p.y - B / 2) < 20; }); }
    /* een hoge bal voor het doel: kopduel tussen een aanvaller en zijn verdediger */
    function voorzet(k, nem, soort){
      var o = 1 - k, doelX = vanDiepte(k, L), kand = veld(k).filter(function(p){ return p !== nem; }).sort(function(p, q){ return q.ad - p.ad; }).slice(0, 4).sort(function(p, q){ return Q[k][q.i] - Q[k][p.i]; }), T = kand[Math.floor(r() * Math.min(2, kand.length))];
      if (N5 && soort === 'hoek'){ var lang = veld(k).filter(function(p){ return p !== nem && p.pos === 'VER'; }).sort(function(p, q){ return Q[k][q.i] - Q[k][p.i] || p.i - q.i; }).slice(0, 2), keus = kand.slice(0, 3).concat(lang, lang); if (keus.length) T = keus[Math.floor(r() * keus.length)]; }
      if (N11){
        /* (versie 11) alleen wie echt voor het doel staat, mag koppen; staat de gekozen man te ver weg, dan een van de drie beste koppers die er wel staat.
           Bij een vrije trap mag hij ook niet buitenspel staan, bij een hoekschop bestaat dat niet */
        var grV = soort === 'vrij' ? bsLijn(k) + 0.2 : 1e9, bij = soort === 'voor' ? voorDoel(k, nem) : veld(k).filter(function(p){ return p !== nem && diepte(k, p.x) <= grV && afst(p, { x: doelX, y: B / 2 }) < (soort === 'vrij' ? VP.kopVrij : VP.kopVer); });
        if (bij.indexOf(T) < 0){ bij.sort(function(p, q){ return Q[k][q.i] - Q[k][p.i] || p.i - q.i; }); T = bij.length ? bij[Math.floor(r() * Math.min(3, bij.length))] : null; }
      }
      if (!T){ b.tKies = nu + 0.2; return; }
      var pt = { x: doelX - ri(k) * (7 + r() * 5), y: B / 2 + (r() - 0.5) * 12 }, Tv = klem(afst(b, pt) / 20, 0.7, 1.6);
      /* (v10) de kopper moet het punt op tijd kunnen halen: anders boog de bal op het eind naar hem terug.
         Eerst iets langer in de lucht (tot 2,1 seconde), haalt hij het dan nog niet, dan komt het punt dichter bij hem. */
      if (N10){ var dT = afst(T, pt), haal = T.vmax * 0.85; if (dT > haal * Tv){ Tv = Math.min(2.1, Math.max(Tv, dT / haal)); if (dT > haal * Tv){ var fT = haal * Tv / dT; pt = { x: T.x + (pt.x - T.x) * fT, y: T.y + (pt.y - T.y) * fT }; } } }
      T.vast = { x: pt.x, y: pt.y, tot: nu + Tv + 0.2, op: nu + Tv, haast: 1.1 };
      var D = veld(o).sort(function(p, q){ return afst(p, pt) - afst(q, pt); })[0]; if (D) D.vast = { x: pt.x + ri(k) * 1, y: pt.y + 0.8, tot: nu + Tv + 0.2, op: nu + Tv, haast: 1.1 };
      /* (v10) de keeper plukt de voorzet uit de lucht. Staat hij dichtbij, dan wordt het kopduel nu al geloot; wint de verdediging,
         dan komt de keeper uit en vangt hij de bal. Wint de aanvaller, dan blijft hij op zijn lijn. Schoten en goals veranderen niet. */
      var kPluk = false, pW = -1;
      if (N10 && D){ var Kp = kee(o); if (!Kp.weg && afst(Kp, pt) < Math.min(11, Kp.vmax * 1.05 * Tv) && r() < 0.9){
        pW = r() < klem(0.5 * macht(Q[k][T.i] / Q[o][D.i], VP.mDuel) * (N11 ? EW(k, T.i, 'ko', 'eKop') / EW(o, D.i, 'ko', 'eKop') / EW(o, Kp.i, 'ho', 'eHo') : 1), 0.1, 0.9) ? 1 : 0;
        if (!pW){ kPluk = true; Kp.vast = { x: pt.x + ri(k) * 0.6, y: pt.y - 0.5, tot: nu + Tv + 0.3, op: nu + Tv, haast: 1.2 }; } } }
      trap(T, pt, Tv, { hoog: 0.8, na: function(){
        T.kop = 0.4; if (D) D.kop = 0.4;
        if (kPluk){ var Kq = kee(o); D.kop = 0; Kq.kop = 0.4; ev.push({ t: nu, s: 'plukt', k: o, i: Kq.i }); trap(Kq, { x: Kq.x, y: Kq.y }, 0.1, { kort: true, na: function(){ b.tKies = nu + 0.8; } }); return; }
        if (pW >= 0 ? pW === 1 : r() < (D ? klem(0.5 * macht(Q[k][T.i] / Q[o][D.i], VP.mDuel) * (N11 ? EW(k, T.i, 'ko', 'eKop') / EW(o, D.i, 'ko', 'eKop') : 1), 0.1, 0.9) : 0.9)) schiet(T, afst(T, { x: doelX, y: B / 2 }), { basis: soort === 'hoek' ? VP.hoekKop : soort === 'voor' ? VP.voorKop : 0.14, sh: soort, vast: true, kop: true });
        else if (D && N11 && soort === 'hoek' && modus === 'spel' && r() < VP.tweede) tweedeBal(k, D);
        else if (D){ trap(D, { x: D.x, y: D.y }, 0.12, { kort: true }); ev.push({ t: nu, s: 'kop', k: o, i: D.i }); }
      } });
      if (N11 && soort === 'voor') ev.push({ t: nu, s: 'voorzet', k: k, i: nem.i, naar: T.i });
    }
    /* (versie 11) de verdediger kopt de hoekschop weg, maar niet ver: de bal valt bij de rand van de zestien. Wie er het eerst is, heeft hem.
       Is dat iemand van de aanvallende ploeg, dan schiet hij soms ineens en speelt hij anders verder. */
    function tweedeBal(k, D){
      var o = 1 - k, Pb = { x: vanDiepte(k, L - 17 - r() * 6), y: klem(D.y + (r() - 0.5) * 22, B / 2 - 15, B / 2 + 15) }, W = null, bt = 1e9;
      ev.push({ t: nu, s: 'kop', k: o, i: D.i });
      veld(0).concat(veld(1)).forEach(function(p){ if (p === D) return; var tp = afst(p, Pb) / (p.vmax * 0.85); if (tp < bt){ bt = tp; W = p; } });
      if (!W){ geef(D); return; }
      bt += OPS10 + Math.max(0, W.stun || 0); if (bt > 1.6) Pb = mix(W, Pb, Math.max(0, W.vmax * 0.85 * (1.6 - OPS10)) / Math.max(0.1, afst(W, Pb)));
      ev.push({ t: nu, s: 'tweede', k: W.k, i: W.i });
      trap(W, Pb, klem(bt, 0.7, 1.6), { kort: true, hoog: 0.45, na: function(){
        if (W.k !== k || r() >= VP.tweeS){ b.tKies = nu + 0.2; return; }
        b.tKies = nu + 0.6;
        stappen.push({ t: nu + 0.12, doe: function(){ if (b.eig === W && modus === 'spel' && !b.duel) schiet(W, afst(W, { x: vanDiepte(k, L), y: B / 2 }), { in11: 'tweede' }); } });
      } });
    }
    function hoek(k, kantY){
      var o = 1 - k, dX = vanDiepte(k, L), vl = { x: vanDiepte(k, L - 0.5), y: kantY < B / 2 ? 0.5 : B - 0.5 }, nem = veld(k).sort(function(p, q){ return afst(p, vl) - afst(q, vl); })[0];
      /* (versie 11) de twee beste verdedigers lopen echt mee naar voren, naar 11 en 13 m voor het doel. De nemer wacht zo nodig even op ze (wH) */
      var mee = N11 ? veld(k).filter(function(p){ return p !== nem && p.pos === 'VER'; }).sort(function(p, q){ return Q[k][q.i] - Q[k][p.i] || p.i - q.i; }).slice(0, 2) : [], wH = 0;
      var meeP = mee.map(function(p, n2){ return { x: vanDiepte(k, L - 11 - n2 * 2), y: B / 2 + (n2 ? -6 : 6) }; });
      mee.forEach(function(p, n2){ wH = Math.max(wH, afst(p, meeP[n2]) / 9.2 - 2.7); }); wH = Math.min(wH, 1.6);
      dood(); tel2.hoek[k]++; ev.push({ t: nu, s: 'hoek', k: k, m: minNu });
      stappen.push({ t: nu + 0.5, doe: function(){ if (modus === 'dood' && !b.eig && !b.vl){ b.x = vl.x; b.y = vl.y; b.nieuw = true; } } });
      var voorin = veld(k).filter(function(p){ return p !== nem; }).sort(function(p, q){ return q.ad - p.ad; }).slice(0, 5), achterin = veld(o).slice(0, 7);
      voorin.forEach(function(p, n2){ p.vast = { x: dX - ri(k) * (6 + (n2 % 3) * 4), y: B / 2 + (n2 - 2) * 4.5, tot: nu + 3.2 + wH, haast: 1 }; });
      /* (versie 11) twee man wachten bij de rand van de zestien op de tweede bal, middenvelders eerst */
      if (N11) veld(k).filter(function(p){ return p !== nem; }).sort(function(p, q){ return q.ad - p.ad; }).slice(5).filter(function(p){ return p.pos === 'MID' || p.pos === 'AAN'; }).slice(0, 2).forEach(function(p, n2){ p.vast = { x: vanDiepte(k, L - 20 - n2 * 2), y: B / 2 + (n2 ? -9 : 5), tot: nu + 4.6 + wH, haast: 1 }; });
      mee.forEach(function(p, n2){ p.vast = { x: meeP[n2].x, y: meeP[n2].y, tot: nu + 3.4 + wH, haast: 1.3 }; });
      achterin.forEach(function(p, n2){ p.vast = { x: dX - ri(k) * (4 + (n2 % 3) * 3.5), y: B / 2 + (n2 - 3) * 3.6, tot: nu + 3.2 + wH, haast: 1 }; });
      if (nem) nem.vast = { x: vl.x, y: vl.y, tot: nu + 3.0 + wH, haast: 1.2 };
      /* (versie 11) staat iedereen al klaar, dan wordt de hoekschop eerder genomen: vooral bij twee hoekschoppen achter elkaar */
      var uiterst = nu + 3.1 + wH, opPlek = function(l, mt){ return l.every(function(p){ return p.weg || !p.vast || afst(p, p.vast) < mt; }); };
      stappen.push({ t: N11 ? nu + 1.7 : uiterst, doe: function neem(){
        if (modus !== 'dood' || b.eig || b.vl) return;
        if (N11 && nu < uiterst - 0.01 && !(opPlek(nem ? [nem] : [], 1) && opPlek(mee, 2.5) && opPlek(voorin, 4) && opPlek(achterin, 5))){ stappen.push({ t: Math.min(uiterst, nu + 0.2), doe: neem }); return; }
        if (!nem || nem.weg){ geef(kee(o)); modus = 'spel'; b.tKies = nu + 0.3; return; }
        b.x = vl.x; b.y = vl.y; geef(nem); modus = 'spel'; voorzet(k, nem, 'hoek');
      } });
    }
    /* (v10) de bal raakt de paal of de lat en springt terug het veld in. Wie er het eerst bij kan, krijgt hem; de keeper van de schutter doet niet mee.
       Een r() voor waar hij heen springt. Alleen vanuit schiet() in v10 */
    function kaatsPaal(k, N, raak, doelX){
      ev.push({ t: nu, s: 'paal', k: k, lat: raak === 'lat' ? 1 : 0, x: N.x, y: N.y });
      var u = r(), u2 = (u * 7.31) % 1, Rb = { x: doelX - ri(k) * (raak === 'lat' ? 6 + 6 * u : 4 + 5 * u), y: N.y + (B / 2 - N.y) * (0.3 + 0.6 * u2) }, best = null, bt = 1e9;
      alle.forEach(function(p){ if (p.weg || (p.kee && p.k === k)) return; var tp = afst(p, Rb) / (p.vmax * 0.85); if (tp < bt){ bt = tp; best = p; } });
      if (modus !== 'spel' || !best){ ev.push({ t: nu, s: 'naast', k: k }); dood(); var Kp = kee(1 - k); stappen.push({ t: nu + 1.5, doe: function(){ if (modus === 'dood' && !b.eig && !b.vl){ b.x = doelX - ri(k) * 5.5; b.y = B / 2; b.nieuw = true; geef(Kp); modus = 'spel'; b.tKies = nu + 0.3; } } }); return; }
      /* hij moet nog op gang komen (en opstaan als hij ligt): dat telt mee voordat het punt vastligt */
      var op0 = OPS10 + Math.max(0, best.stun || 0); bt += op0;
      if (bt > 1.4) Rb = mix(best, Rb, Math.max(0, best.vmax * 0.85 * (1.4 - op0)) / afst(best, Rb));
      b.x = N.x; b.y = N.y;
      trap(best, Rb, klem(bt, 0.45, 1.4), { kort: true, hoog: 0.25, h0: raak === 'lat' ? 0.8 : 0, na: function(){ b.tKies = nu + 0.25; } });
      b.h = raak === 'lat' ? 0.8 : 0;
    }
    /* (v10) de keeper duikt maar krijgt de bal niet klem: hij springt een paar meter terug het veld in. Wie er het eerst bij kan, krijgt hem
       (niet de keeper die ligt); de dichtste van de andere ploeg sprint mee. Is dat een aanvaller dicht bij het doel, dan volgt de rebound.
       Twee r() voor waar de bal heen springt; alleen vanuit schiet() in v10 */
    /* LOS10: kans dat de keeper loslaat (op een redding zonder tik); REB10: basis van het reboundschot; VOOR10: aanvallers volgen het schot en zijn 0,3 s eerder weg */
    /* OPS10: opstarttijd van wie een terugspringende bal (paal, lat, losgelaten) gaat halen; zonder die tijd komt hij tekort en buigt de bal naar hem terug */
    var LOS10 = 0.33, REB10 = 0.15, VOOR10 = 0.3, OPS10 = 0.3;
    function losLaten(h, K, k, Pk, doelP){
      trap(null, Pk, klem(afst(h, Pk) / 27, 0.2, 0.9), { recht: true, na: function(){
        K.valt = 0.7; K.stun = 0.7; K.vast = null;
        if (modus !== 'spel'){ geef(K); return; }
        var u = r(), u2 = r(), Pl = { x: Pk.x - ri(k) * (4 + u * 4), y: klem(Pk.y + (u2 - 0.5) * 10, 3, B - 3) }, best = null, bt = 1e9, tw = null, twt = 1e9;
        alle.forEach(function(p){ if (p.weg || p === K) return; var tp = afst(p, Pl) / (p.vmax * 0.85) - (p.k === k ? VOOR10 : 0); if (tp < bt){ bt = tp; best = p; } });
        bt = Math.max(0, bt + (best && best.k === k ? VOOR10 : 0));
        if (!best){ geef(K); return; }
        var op0 = OPS10 + Math.max(0, best.stun || 0); bt += op0;
        if (bt > 1.3) Pl = mix(best, Pl, Math.max(0, best.vmax * 0.85 * (1.3 - op0)) / afst(best, Pl));
        var T = klem(bt, 0.4, 1.3), W = best;
        alle.forEach(function(p){ if (p.weg || p === K || p.k === W.k) return; var tp = afst(p, Pl) / (p.vmax * 0.85); if (tp < twt){ twt = tp; tw = p; } });
        if (tw) tw.vast = { x: Pl.x, y: Pl.y, tot: nu + T + 0.3, haast: 1.3 };
        ev.push({ t: nu, s: 'los', k: 1 - k, i: K.i, x: Pk.x, y: Pk.y, naar: W.i, nk: W.k });
        trap(W, Pl, T, { kort: true, na: function(){
          if (W.k === k && !W.kee && modus === 'spel' && afst(W, doelP) < 16){ b.tKies = nu + 0.6;
            stappen.push({ t: nu + 0.12, doe: function(){ if (b.eig === W && modus === 'spel' && !b.duel){ var n0 = ev.length; schiet(W, afst(W, doelP), { basis: REB10, sh: 'rebound', vast: true });
              for (var q = n0; q < ev.length; q++) if (ev[q].s === 'schot'){ ev[q].reb = 1; if (ev[q].uit === 'redding') ev[q].dubbel = 1; } } } });
          } else b.tKies = nu + 0.2; } });
      } });
    }
    /* (versie 11) de late loper schiet altijd van voor het doel. De bijstelling voor 'via' (die maakt goed dat je over de vleugels van
       minder goede plekken schiet) geldt voor hem dus niet. En aanvallend spelen levert al meer van deze loopacties op, dus daar komt
       geen extra kans meer bovenop. Zonder dit werd Vol gas te sterk */
    function tkF11(k){ var t = VP.tkf && VP.tkf.aan && VP.tkf.aan.via; return Math.min(1, tkF(k, 'aan') / ((t && t[tkNu[k].via]) || 1)); }
    /* vrij spel: het schot. De kans hangt af van afstand, hoek, druk, de lijven ervoor, en de schutter tegen keeper en verdediger. */
    function schiet(h, gd, opt){
      if (N11 && modus !== 'spel') return;   /* (versie 11) na het fluitsignaal wordt er niet meer geschoten */
      opt = opt || {};
      var k = h.k, o = 1 - k, K = kee(o), druk = vrijheid(h, k), scheef = Math.abs(h.y - B / 2) / (gd + 1), doelX = vanDiepte(k, L), doelP = { x: doelX, y: B / 2 };
      var D = veld(o).sort(function(p, q){ return afst(p, h) - afst(q, h); })[0], qd = D ? 0.6 * Q[o][D.i] + 0.4 * Qg[o] : Qg[o], nb = 0, lf = 1, xg, blokP;
      var fF = N5 && vrij.formF && opt.sh !== 'pen' ? vrij.formF[k][0] / vrij.formF[o][1] : 1;
      if (opt.vast){ xg = klem(fF * opt.basis * vastF(k, o, opt) * macht(2 * Q[k][h.i] / (Qg[0] + Qg[1]), VP.mSchot) * macht((Qg[0] + Qg[1]) / (2 * Q[o][K.i]), VP.mKeep), 0.01, 0.93); blokP = opt.sh === 'vrij' ? 0.2 : 0; }
      else {
        /* elke verdediger tussen de bal en het doel maakt het schot moeilijker */
        veld(o).forEach(function(p){ var ln = totLijn(p, h, doelP); if (ln.d < 1.7 && ln.u > 0.08 && ln.u < 0.95){ nb++; lf *= VP.lijf; } });
        var basis = gd < 7 ? 0.42 : gd < 11 ? 0.27 : gd < 16 ? 0.15 : gd < 22 ? 0.08 : 0.04;
        var nBox = tussen(h, k), lijnS = 1e9; veld(o).forEach(function(p){ var dd = Math.abs(doelX - p.x); if (dd < lijnS) lijnS = dd; });
        xg = klem(fF * (1 - VP.pakX * klem((VP.pakVan - lijnS) / VP.pakVan, 0, 1)) * macht(VP.vol, nBox) * VP.xg * basis * (1 - scheef * 0.55) * (druk < 2.5 ? 0.62 : druk < 4.5 ? 0.82 : 1) * lf * macht(2 * Q[k][h.i] / (Qg[0] + Qg[1]), VP.mSchot) * macht((Qg[0] + Qg[1]) / (2 * Q[o][K.i]), VP.mKeep) * (N11 && opt.in11 ? tkF11(k) : tkF(k, 'aan')) / tkF(o, 'ver') * (N8 ? tegen8(k, o) : 1) / (N9 && tkNu[o].dekking === 'man' ? dek9().ver : 1) * PA(k) / PV(o) * (N5 && VP.mVer ? macht((Qg[0] + Qg[1]) / (2 * Qv[o]), VP.mVer) : 1) * (N5 ? ((h.gl || 0) >= 2 ? 0.5 : (h.gl || 0) === 1 ? 0.8 : 1) : 1), 0.005, 0.85);
        blokP = klem(VP.blok * ((druk < 2.5 ? 0.3 : druk < 4.5 ? 0.16 : 0.06) + nb * 0.09) * macht(qd / Q[k][h.i], 2), 0, 0.7);
      }
      /* (versie 11) de schutter tegen de keeper: koppen of schieten, en reflexen of een tegen een */
      if (N11) xg = klem(xg * EW(k, h.i, opt.kop ? 'ko' : 'sc', opt.sh === 'pen' ? 'ePen' : 'eSc') / EW(o, K.i, opt.sh === 'alleen' || opt.sh === 'pen' ? 'een' : 're', opt.sh === 'pen' ? 'ePen' : 'eRe'), 0.005, 0.93);
      if (N11 && D) blokP = klem(blokP * EW(o, D.i, 've', 'eDuel'), 0, 0.7);
      if (N11 && opt.sh !== 'pen') xg = Math.min(0.85, xg * train(k, 'ts', 'trS'));
      /* (versie 11) een licht slotoffensief: wie achter staat krijgt betere kansen, bij gelijke stand allebei een beetje. Niet bij strafschoppen */
      if (N11 && opt.sh !== 'pen' && (jaag[k] || (slotNu && score[0] === score[1]))) xg = Math.min(0.85, xg * (jaag[k] ? VP.slotAan : VP.slotGelijk));
      schoten[k]++; b.et = null;
      if (r() < blokP){
        ev.push({ t: nu, s: 'schot', k: k, i: h.i, xg: 0, uit: 'blok', sh: opt.sh || '', gd: gd, v11: opt.in11, ng: nBox, ln: lijnS, x: h.x, y: h.y, m: minNu });
        if (!opt.vast && r() < VP.hoekBlok){ var Ph = { x: doelX + ri(k) * 1.5, y: h.y < B / 2 ? B / 2 - 9 - r() * 8 : B / 2 + 9 + r() * 8 }; trap(null, Ph, klem(afst(h, Ph) / 24, 0.2, 0.9), { na: function(){ hoek(k, Ph.y); } }); return; }
        if (D){ trap(D, { x: D.x, y: D.y }, klem(afst(h, D) / 22, 0.12, 0.6), { kort: true }); ev.push({ t: nu, s: 'blok', k: o }); return; }
      }
      xgS[k] += xg;
      if (r() < xg){
        var E = { x: doelX + ri(k) * 1.2, y: B / 2 + (r() - 0.5) * 6 };
        ev.push({ t: nu, s: 'schot', k: k, i: h.i, kop: opt.kop ? 1 : 0, xg: xg, uit: 'goal', sh: opt.sh || '', gd: gd, v11: opt.in11, ng: nBox, ln: lijnS, x: h.x, y: h.y, m: minNu }); opDoel[k]++;
        trap(null, E, klem(afst(h, E) / 27, 0.2, 0.9), { recht: true, hoog: opt.kop ? 0.25 : 0, na: function(){ score[k]++; h.gl = (h.gl || 0) + 1; ev.push({ t: nu, s: 'goal', k: k, i: h.i, m: minNu, stand: [score[0], score[1]] }); dood(); stappen.push({ t: nu + 1.4, doe: function(){ b.x = L / 2; b.y = B / 2; b.nieuw = true; } }); aftrap(o, nu + 3); } });
      } else if (r() < (N11 && !opt.vast ? VP.red : 0.56)){
        ev.push({ t: nu, s: 'schot', k: k, i: h.i, kop: opt.kop ? 1 : 0, xg: xg, uit: 'redding', sh: opt.sh || '', gd: gd, v11: opt.in11, ng: nBox, ln: lijnS, x: h.x, y: h.y, m: minNu }); opDoel[k]++;
        var Pk = { x: doelX - ri(k) * 1.5, y: klem(K.y + (r() - 0.5) * 5, B / 2 - 3.4, B / 2 + 3.4) }, tik = opt.sh !== 'pen' && r() < VP.hoekRed / EW(o, K.i, 'va', 'eVa');
        /* (versie 11) een keeper die is uitgekomen, pakt de bal op de plek waar hij staat */
        if (N11 && opt.sh === 'alleen') Pk = { x: K.x, y: K.y + klem(Pk.y - K.y, -1.2, 1.2) };
        /* (v10) soms laat de keeper hem los en springt de bal terug het veld in: een rebound. Een extra r() alleen in v10 */
        var losK = !tik && N10 && modus === 'spel' && opt.sh !== 'pen' && opt.sh !== 'hoek' && opt.sh !== 'vrij' && opt.sh !== 'rebound' && !K.weg && r() < LOS10 / EW(o, K.i, 'va', 'eVa');
        if (tik){ var Pt = { x: doelX + ri(k) * 1.5, y: Pk.y < B / 2 ? B / 2 - 6 : B / 2 + 6 }; trap(null, Pt, klem(afst(h, Pt) / 26, 0.25, 1), { recht: true, na: function(){ hoek(k, Pt.y); } }); }
        else if (losK){ ev[ev.length - 1].los = 1; losLaten(h, K, k, Pk, doelP); }
        else trap(K, Pk, klem(afst(h, Pk) / 27, 0.2, 0.9), { recht: true });
        ev.push({ t: nu, s: 'redding', k: o });
      } else {
        ev.push({ t: nu, s: 'schot', k: k, i: h.i, kop: opt.kop ? 1 : 0, xg: xg, uit: 'naast', sh: opt.sh || '', gd: gd, v11: opt.in11, ng: nBox, ln: lijnS, x: h.x, y: h.y, m: minNu });
        var N = { x: doelX + ri(k) * 2.5, y: B / 2 + (r() < 0.5 ? -1 : 1) * (5 + r() * 7) }, hoogN = 0, Cn = null;
        /* (v10) een schot naast gaat meestal rakelings langs de paal, en een op de drie over de lat; hoe groter de kans, hoe dichter erlangs */
        if (N10){ var rk2 = r(), zijN = h.y < B / 2 ? 1 : -1, nb2 = 1 - Math.min(0.6, xg);
          if (rk2 < 0.33 && !opt.kop){ N = { x: doelX + ri(k) * 6, y: B / 2 + (r() - 0.5) * 6 }; hoogN = 1.5 + r() * 0.6; }
          else { var dd = (0.25 + r() * r() * 4.5) * nb2; N = { x: doelX + ri(k) * 2.5, y: B / 2 + (r() < 0.35 ? -zijN : zijN) * (3.66 + 0.11 + dd) }; Cn = { x: doelX, y: N.y }; } if (hoogN) ev[ev.length - 1].over = 1; }
        /* (v10) soms raakt een schot naast de paal (laag) of de lat (hoog) en springt de bal terug het veld in. Alleen in het vrije spel;
           een extra r() alleen in v10. Het schot blijft 'naast': schoten, op doel en goals veranderen niet */
        var raak = '';
        if (N10 && modus === 'spel' && opt.sh !== 'pen' && opt.sh !== 'hoek' && opt.sh !== 'vrij' && r() < klem(0.05 + xg * 0.45, 0.04, 0.22)){
          raak = hoogN ? 'lat' : 'paal'; N = raak === 'lat' ? { x: doelX - ri(k) * 0.15, y: N.y } : { x: doelX - ri(k) * 0.2, y: B / 2 + (N.y < B / 2 ? -1 : 1) * 3.62 }; ev[ev.length - 1][raak] = 1; }
        if (raak) trap(null, N, klem(afst(h, N) / 27, 0.2, 0.9), { recht: true, hoog: raak === 'lat' ? 0.5 : 0, h1: raak === 'lat' ? 0.8 : 0, na: function(){ kaatsPaal(k, N, raak, doelX); } });
        /* (v10) het punt naast de paal (Cn) ligt op de doellijn; de bal rolt in een rechte lijn door tot 2,5 m erachter. Geen r() */
        else { if (Cn){ var cx = Cn.x - b.x, fN = Math.abs(cx) > 1 ? Math.min(2, (Cn.x + ri(k) * 2.5 - b.x) / cx) : 1; N = { x: b.x + cx * fN, y: b.y + (Cn.y - b.y) * fN }; }
        trap(null, N, klem(afst(h, N) / 27, 0.2, 0.9), { recht: true, hoog: hoogN, na: function(){ ev.push({ t: nu, s: 'naast', k: k }); dood(); var plek = { x: doelX - ri(k) * 5.5, y: B / 2 + (N.y < B / 2 ? -5 : 5) }; K.vast = { x: plek.x - ri(o) * 1, y: plek.y, tot: nu + 1.6, haast: 0.8 }; stappen.push({ t: nu + 1.5, doe: function(){ if (modus === 'dood' && !b.eig && !b.vl){ b.x = plek.x; b.y = plek.y; b.nieuw = true; geef(K); modus = 'spel'; b.tKies = nu + 0.3; } } }); } }); }
      }
    }
    /* de ingooi: G van ploeg kg loopt naar de lijn en gooit in */
    function zetIngooi(G, kg, lijn){
      modus = 'dood'; b.eig = null; b.vl = null; b.kb = kg; b.duel = null;
      var wachtG = klem(afst(G, lijn) / 7, 0.8, 1.7);
      G.vast = { x: lijn.x, y: lijn.y, tot: nu + wachtG + 0.5, op: nu + wachtG, haast: 1 };
      ev.push({ t: nu, s: 'ingooi', k: kg, i: G.i });
      stappen.push({ t: nu + wachtG * 0.55, doe: function(){ if (modus === 'dood' && !b.eig && !b.vl){ b.x = lijn.x; b.y = lijn.y; } } });
      stappen.push({ t: nu + wachtG + 0.35, doe: function(){ if (modus === 'dood' && !b.eig && !b.vl){ b.x = G.x; b.y = G.y; G.vast = null; hervat(G, 0.15); } } });
    }
    /* balverlies, op een manier die bij de situatie past. Geeft false als er niets geloofwaardigs is. */
    function verlies(h, moet){
      var k = h.k, o = 1 - k, rk = ri(k), dh = diepte(k, h.x), tegen = veld(o), x = r();
      var dicht = tegen.slice().sort(function(p, q){ return afst(p, h) - afst(q, h); })[0];
      /* de bal gaat over de zijlijn: een ingooi voor de tegenstander */
      var zij = h.y < 14 ? -1 : h.y > B - 14 ? 1 : 0, vgI = zij ? volgende() : null;
      if (zij && !moet && !h.kee && !opdracht && (!vgI || vgI.t - nu > 3.8) && r() < 0.9){
        var uitP = { x: klem(h.x + rk * (5 + r() * 12), 4, L - 4), y: zij < 0 ? -1.3 : B + 1.3 }, Tu = passTijd(afst(h, uitP), 0) * 0.9, lijn = { x: uitP.x, y: zij < 0 ? 0.5 : B - 0.5 };
        var G = veld(o).sort(function(p, q){ return afst(p, lijn) - afst(q, lijn); })[0];
        if (G){
          trap(null, uitP, Tu, { na: function(){ zetIngooi(G, o, lijn); } });
          ev.push({ t: nu, s: 'verlies', k: k, hoe: 'uit' }); return true;
        }
      }
      /* (v10) uitglijden: de man met de bal glijdt zomaar uit, de dichtstbijzijnde tegenstander pikt de bal op. Niet bij de eigen zestien. */
      if (N10 && modus === 'spel' && !moet && !h.kee && !opdracht && dicht && dh > 20 && afst(dicht, h) < 14 && r() < 0.08){
        h.valt = 0.7; h.stun = 0.7; h.vast = null;
        var Pu = { x: klem(h.x + rk * 1.5, 1, L - 1), y: h.y }, hU = dicht.vmax * 0.85, dU = afst(dicht, Pu), Tu2 = klem(dU / hU + OPS10, 0.3, 1.2);
        if (dU > hU * (Tu2 - OPS10)) Pu = mix(Pu, dicht, (dU - hU * (Tu2 - OPS10)) / dU);
        trap(dicht, Pu, Tu2, { kort: true }); ev.push({ t: nu, s: 'verlies', k: k, hoe: 'uitglijden', i: h.i }); return true;
      }
      /* de tackle: er zit iemand kort op */
      if (dicht && afst(dicht, h) < 7 && !h.kee && x < 0.34){ b.duel = { o: dicht, h: h, tot: nu + 1.3 }; dicht.vast = { x: h.x, y: h.y, tot: nu + 1.3, haast: 1.25 }; h.vast = { x: klem(h.x + rk * 3, 2, L - 2), y: h.y, tot: nu + 1.3, haast: 0.55 }; b.tKies = nu + 1.4; return true; }
      /* te ver doorgespeeld: de keeper komt uit en raapt hem op */
      if (dh > 58 && x < 0.56 && !moet){
        var K = kee(o), pt = { x: vanDiepte(k, klem(dh + 22, 88, 97)), y: klem(h.y + (B / 2 - h.y) * 0.5 + (r() - 0.5) * 10, 20, B - 20) }, T = passTijd(afst(h, pt), 0) * 1.15;
        var loper = veld(k).filter(function(p){ return p !== h; }).sort(function(p, q){ return afst(p, pt) - afst(q, pt); })[0];
        if (loper) loper.vast = { x: pt.x - rk * 4, y: pt.y, tot: nu + T, haast: 1.1 };
        trap(K, pt, T, {}); ev.push({ t: nu, s: 'verlies', k: k, hoe: 'keeper' }); return true;
      }
      /* de lange bal die de verdediger wegkopt */
      if (x > 0.8 && dh < 60 && !moet){
        var doel = { x: vanDiepte(k, klem(dh + 34, 50, 86)), y: klem(h.y + (r() - 0.5) * 24, 8, B - 8) }, V = tegen.slice().sort(function(p, q){ return afst(p, doel) - afst(q, doel); })[0], A = veld(k).filter(function(p){ return p !== h; }).sort(function(p, q){ return afst(p, doel) - afst(q, doel); })[0];
        if (V && afst(V, doel) < 16){
          var Tl = passTijd(afst(h, doel), 1);
          if (A) A.vast = { x: doel.x - rk * 1.2, y: doel.y + 0.8, tot: nu + Tl + 0.2, op: nu + Tl };
          trap(V, doel, Tl, { hoog: 0.8, na: function(){
            /* het kopduel: de verdediger wint en kopt naar een ploeggenoot */
            V.kop = 0.4; if (A) A.kop = 0.4; ev.push({ t: nu, s: 'kop', k: o, i: V.i });
            var mt = veld(o).filter(function(p){ return p !== V && afst(p, V) > 5 && afst(p, V) < 20; }).sort(function(p, q){ return vrijheid(q, o) - vrijheid(p, o); })[0];
            if (mt){ b.x = V.x; b.y = V.y; b.eig = V; trap(mt, { x: mt.x, y: mt.y }, 0.55, { hoog: 0.3 }); } else geef(V);
          } });
          ev.push({ t: nu, s: 'verlies', k: k, hoe: 'kop' }); return true;
        }
      }
      /* (v10) de mislukte pass: te ver doorgestoken of achter de medespeler, een tegenstander pakt hem op */
      function misPass(){
        var mq = sp[k].filter(function(q){ if (q.weg || q === h || q.kee) return false; var d = afst(h, q); return d > 10 && d < 32; });
        if (!mq.length) return false;
        var mm = mq[Math.floor(r() * mq.length)], dx = mm.x - h.x, dy = mm.y - h.y, dl = Math.max(1, lang(dx, dy)), vo = r() < 0.6 ? 1 : -1, zij2 = (r() - 0.5) * 2;
        var mp = { x: klem(mm.x + dx / dl * vo * (4 + r() * 4) - dy / dl * zij2 * 3, 3, L - 3), y: klem(mm.y + dy / dl * vo * (4 + r() * 4) + dx / dl * zij2 * 3, 3, B - 3) };
        var mo2 = tegen.slice().sort(function(p, q){ return afst(p, mp) - afst(q, mp); })[0];
        if (!mo2 || afst(mo2, mp) >= 12) return false;
        var Tm = passTijd(afst(h, mp), 0), hM = mo2.vmax * 0.85 * Tm, dM = afst(mo2, mp); if (dM > hM) mp = mix(mp, mo2, (dM - hM) / dM);
        mm.vast = { x: mp.x, y: mp.y, tot: nu + Tm, haast: 1.1 }; trap(mo2, mp, Tm, {}); ev.push({ t: nu, s: 'verlies', k: k, hoe: 'pass' }); return true;
      }
      /* de onderschepte pass: een tegenstander stapt in de baan */
      var kand = [];
      sp[k].forEach(function(q){
        if (q.weg || q === h || q.kee) return; var d = afst(h, q); if (d < 8 || d > 34) return;
        var ln = baan(h, q, k); if (!ln.wie || ln.wie.kee || ln.u < 0.3) return;
        kand.push({ q: q, o: ln.wie, u: ln.u, d: ln.d + (diepte(k, q.x) < dh - 6 ? 6 : 0) });
      });
      kand.sort(function(p, q){ return p.d - q.d; });
      if (N10 && !moet && !h.kee && r() < 0.35 && misPass()) return true;
      var c = kand[0];
      if (c && (c.d < 7 || moet)){
        var op = { x: h.x + (c.q.x - h.x) * c.u, y: h.y + (c.q.y - h.y) * c.u }, pt2 = mix(op, c.o, klem((c.d - 1.5) / Math.max(1, c.d) * 0.75, 0, 0.8)), T2 = passTijd(afst(h, pt2), 0);
        /* (v10) de bal gaat langs de baan naar de medespeler en de tegenstander stapt erin; alleen als hij dat punt niet haalt, schuift het naar hem toe */
        if (N10){ T2 = passTijd(afst(h, c.q), 0) * c.u; var dO = afst(c.o, op), hO = c.o.vmax * 0.85 * Math.max(0.2, T2); pt2 = dO > hO ? mix(op, c.o, (dO - hO) / dO) : op; T2 = Math.max(T2, passTijd(afst(h, pt2), 0) * 0.9); }
        trap(c.o, pt2, T2, {}); c.q.vast = { x: pt2.x + rk * 2, y: pt2.y, tot: nu + T2, haast: 0.9 }; ev.push({ t: nu, s: 'verlies', k: k, hoe: 'onderschept' }); return true;
      }
      if (N10 && !moet && !h.kee && misPass()) return true;
      if (moet && dicht){ b.duel = { o: dicht, h: h, tot: nu + 1.6 }; dicht.vast = { x: h.x, y: h.y, tot: nu + 1.6, haast: 1.35 }; h.vast = { x: h.x, y: h.y, tot: nu + 1.6, haast: 0.3 }; b.tKies = nu + 1.7; return true; }
      return false;
    }
    function duel(){
      var d = b.duel; if (!d) return;
      if (b.eig !== d.h){ b.duel = null; return; }
      d.o.vast = { x: d.h.x, y: d.h.y, tot: d.tot, haast: 1.3 };
      if (afst(d.o, d.h) < 1.9 || nu > d.tot){
        if (afst(d.o, d.h) > 4){ b.duel = null; b.tKies = nu; return; }
        if (vrij){
          /* het duel: de verdediger tegen de man met de bal. Soms een overtreding, soms komt de aanvaller erlangs. */
          /* (versie 11) in de eigen zestien tackelt een verdediger voorzichtiger, zeker als zijn ploeg diep staat: daar zijn genoeg mensen om hem heen */
          var zestF = N11 && diepte(d.h.k, d.h.x) > L - 16.5 && Math.abs(d.h.y - B / 2) < 20.15 ? VP.zest[tkNu[d.o.k].linie === 'diep' ? 1 : 0] : 1;
          if (r() < VP.fout * zestF * ta9(d.o.k).fout){ var fd = d.o, fh = d.h; b.duel = null; fd.glij = 0.34; fh.valt = 0.6; fout(fd, fh); return; }
          if (r() >= klem(VP.duel * ta9(d.o.k).duel * (N11 ? EW(d.o.k, d.o.i, 've', 'eDuel') / EW(d.h.k, d.h.i, 'dr', 'eDuel') : 1) * macht(Q[d.o.k][d.o.i] / Q[d.h.k][d.h.i], VP.mDuel) * train(d.o.k, 'tv', 'trD') / train(d.h.k, 'tv', 'trD'), 0.1, 0.93)){ d.o.glij = 0.34; d.o.stun = 0.7; d.o.vast = null; ev.push({ t: nu, s: 'drib', k: d.h.k, i: d.h.i }); b.duel = null; b.tKies = nu + 0.15; return; }
        }
        d.o.glij = 0.34; d.h.valt = 0.6; d.h.stun = 0.55; d.h.vast = null; d.o.vast = null; ev.push({ t: nu, s: 'verlies', k: d.h.k, hoe: 'tackle' }); ev.push({ t: nu, s: 'tackle', k: d.o.k, i: d.o.i });
        var o = d.o; trap(o, { x: o.x, y: o.y }, 0.16, { kort: true }); b.duel = null;
      }
    }

    /* ---------- de aftrap ---------- */
    function aftrapVorm(k, snap){
      alle.forEach(function(p){
        if (p.weg) return; var v = vorm(p, L / 2, B / 2), d = p.kee ? 4 : Math.min(diepte(p.k, v.x) - (p.k === k ? 4 : 9), 51);
        var pt = { x: vanDiepte(p.k, d), y: v.y };
        if (snap){ p.x = pt.x; p.y = pt.y; p.vx = p.vy = 0; } p.vast = { x: pt.x, y: pt.y, tot: nu + 30, haast: 0.9 };
      });
      var voor = veld(k).sort(function(p, q){ return q.ad - p.ad; }), a1 = voor[0], a2 = voor.filter(function(p){ return p !== a1; }).sort(function(p, q){ return Math.abs(p.ay - B / 2) - Math.abs(q.ay - B / 2) + (q.ad - p.ad) * 0.2; })[0];
      var p1 = { x: L / 2 - ri(k) * 0.6, y: B / 2 }, p2 = { x: L / 2 - ri(k) * 9, y: B / 2 + 3 };
      if (snap){ a1.x = p1.x; a1.y = p1.y; if (a2){ a2.x = p2.x; a2.y = p2.y; } } a1.vast = { x: p1.x, y: p1.y, tot: nu + 30, haast: 1 }; if (a2) a2.vast = { x: p2.x, y: p2.y, tot: nu + 30, haast: 1 };
      return [a1, a2];
    }
    function aftrap(k, op){
      var ab = aftrapVorm(k, false); aftrapK = k; aftrapNa = false;
      /* (versie 6) er wordt pas afgetrapt als iedereen op zijn eigen helft staat; ze lopen er stevig heen. Uiterlijk vijf seconden later gaat het toch door */
      if (N6) alle.forEach(function(p){ if (p.vast) p.vast.haast = 1.35; });
      var uiterst = op + 5, doeAf = function(){
        if (N6 && nu < uiterst && alle.some(function(p){ return !p.weg && !p.kee && diepte(p.k, p.x) > L / 2 + 0.6; })){ stappen.push({ t: nu + 0.2, doe: doeAf }); return; }
        alle.forEach(function(p){ p.vast = null; });
        b.x = L / 2; b.y = B / 2; b.h = 0; geef(ab[0]); modus = 'spel';
        if (ab[1]) trap(ab[1], { x: ab[1].x, y: ab[1].y }, 0.45, {}); else b.tKies = nu + 0.3;
        aftrapNa = true;
      };
      stappen.push({ t: op, doe: doeAf });
    }

    /* ---------- de regie: een aanval die uitkomt bij het schot dat de server heeft bepaald ---------- */
    /* hoeveel tijd kost de aanval vanaf nu: de bal, de aangever en de schutter moeten er alle drie kunnen komen */
    function aanvalTijd(mo){
      var k = mo.k, pad = mo.pad, np = pad.length, S = m(pad[np - 2]), P1 = m(pad[Math.max(0, np - 3)]), sch = sp[k][mo.sp], as = mo.as >= 0 && mo.as !== mo.sp && sp[k][mo.as] && !sp[k][mo.as].weg ? sp[k][mo.as] : null, h0 = b.eig || (b.vl && b.vl.naar) || b;
      if (!sch) return 1;
      return Math.max(afst(sch, S) / 9 + 0.4, as ? afst(as, P1) / 9 + 0.3 + afst(P1, S) / 18 + 0.4 : 0, afst(h0, as ? P1 : S) / 19 + 0.6 + (as ? afst(P1, S) / 18 + 0.4 : 0.9), h0.k === k ? 0 : 1.4);
    }
    function startAanval(mo, tKans, dKans, jOp){
      var k = mo.k, o = 1 - k, rk = ri(k), pad = mo.pad, np = pad.length, S = m(pad[np - 2]), E = m(pad[np - 1]), P1 = m(pad[Math.max(0, np - 3)]), sch = sp[k][mo.sp], as = mo.as >= 0 && mo.as !== mo.sp && sp[k][mo.as] && !sp[k][mo.as].weg ? sp[k][mo.as] : null;
      var K = kee(o); opdracht = null;
      /* de schutter is van het veld (rood): de voorste man neemt het over */
      if (!sch || sch.weg) sch = veld(k).sort(function(p, q){ return q.ad - p.ad; })[0];
      if (as === sch) as = null;
      var tSchot = tKans + 0.6 * dKans, tDoel = tKans + 0.68 * dKans;
      script = { mo: mo, k: k, tSchot: tSchot, tDoel: tDoel, sch: sch, as: as }; modus = 'script'; kansMom = mo; b.duel = null;
      if (!sch || sch.weg){ script = null; modus = 'spel'; return; }
      /* de bal moet bij de aanvallende ploeg zijn; anders eerst een balverovering door de dichtstbijzijnde man */
      var h = b.eig || (b.vl && b.vl.naar);
      if (!h || h.k !== k){
        var win = veld(k).sort(function(p, q){ return afst(p, b) - afst(q, b); })[0];
        if (h && h.k === o && b.eig){ win.vast = { x: h.x, y: h.y, tot: nu + 0.5, haast: 1.4 }; win.glij = 0.3; h.valt = 0.6; h.stun = 0.5; ev.push({ t: nu, s: 'tackle', k: k, i: win.i }); }
        trap(win, { x: win.x, y: win.y }, 0.3, { kort: true }); h = win;
      }
      var wijd = Math.abs(P1.y - B / 2) > 19, dS = diepte(k, S.x), soort;
      if (!as) soort = 'solo';
      else if (wijd) soort = r() < 0.62 ? 'voorzet' : 'laag';
      else if (diepte(k, P1.x) < 42) soort = 'lang';
      else { var z = r(); soort = dS < 84 && z < 0.22 ? 'afleg' : z < 0.6 ? 'steek' : z < 0.82 ? 'kaats' : 'breed'; }
      if (mo.mCounter){ ev.push({ t: nu + 0.5, s: 'counter', k: k }); if (as && tSchot - nu > 2.2) soort = 'lang'; }
      if (tSchot - nu < 1.6 && soort !== 'solo') soort = 'direct';
      script.soort = soort; mo.patroon = soort;
      var hoogV = soort === 'voorzet' || soort === 'lang', fl2 = passTijd(afst(P1, S), hoogV), aanname = soort === 'voorzet' || soort === 'laag' || soort === 'afleg' ? 0.1 : 0.42;
      var tK2 = tSchot - aanname - fl2, tA = tK2 - 0.28;
      function stap(t, doe){ stappen.push({ t: Math.max(nu + 0.02, t), doe: doe }); }
      function naar(p, pt, op, haast, tot){ p.vast = { x: pt.x, y: pt.y, tot: tot || op + 0.25, op: op, haast: haast || 1 }; }
      /* de schutter wacht op de goede plek en komt op het goede moment in de bal */
      var wacht = soort === 'steek' || soort === 'lang' ? { x: S.x - rk * 11, y: S.y + (S.y < B / 2 ? 3 : -3) } : soort === 'voorzet' || soort === 'laag' ? { x: S.x - rk * 7, y: S.y + (P1.y < B / 2 ? 6 : -6) } : soort === 'afleg' ? { x: S.x - rk * 10, y: S.y } : { x: S.x - rk * 6, y: S.y };
      wacht.x = vanDiepte(k, Math.min(diepte(k, wacht.x), Math.max(bsLijn(k) - 1, diepte(k, S.x) - 13)));
      var tIn = tSchot - aanname, tLos = tIn - Math.max(0.35, afst(wacht, S) / 8.2);
      var lopers = veld(k).filter(function(p){ return p !== sch && p !== as; }).sort(function(p, q){ return q.ad - p.ad; }).slice(0, 2);
      function ketting(ontv, punt, tAan){
        /* de bal van wie hem nu heeft naar ontv op punt, aankomst op tAan: zo nodig via een tussenman */
        var tijd = tAan - nu, hh = h;
        if (hh === ontv){ naar(ontv, punt, tAan, 0.9); return; }
        var midden = mix(hh, punt, 0.5), tussen = veld(k).filter(function(p){ return p !== hh && p !== ontv && p !== sch && p !== as; }).sort(function(p, q){ return afst(p, midden) - afst(q, midden); })[0];
        var lang = afst(hh, punt);
        if (tussen && tijd > 2.1 && lang > 22){
          var tM = nu + tijd * 0.42, pm = { x: midden.x + (tussen.x - midden.x) * 0.5, y: midden.y + (tussen.y - midden.y) * 0.5 }, T1 = klem(passTijd(afst(hh, pm), 0), 0.25, tM - nu - 0.1);
          naar(tussen, pm, tM, 1);
          stap(tM - T1, function(){ if (b.eig) trap(tussen, pm, T1, {}); });
          var T2 = klem(passTijd(afst(pm, punt), afst(pm, punt) > 30), 0.3, tAan - tM - 0.22);
          naar(ontv, punt, tAan, 1);
          stap(tAan - T2, function(){ if (b.eig){ naar(ontv, punt, tAan, 1); trap(ontv, punt, T2, { hoog: afst(pm, punt) > 30 ? 0.7 : 0 }); } });
        } else {
          var T3 = klem(passTijd(lang, lang > 30), 0.25, Math.max(0.25, tijd - 0.15));
          naar(ontv, punt, tAan, 1);
          stap(tAan - T3, function(){ if (b.eig){ naar(ontv, punt, tAan, 1); trap(ontv, punt, T3, { hoog: lang > 30 ? 0.75 : 0 }); } });
        }
      }
      if (soort === 'solo'){
        /* geen aangever: de schutter krijgt de bal een eind voor het doel en gaat zelf, langs zijn man */
        var R = { x: S.x - rk * klem((tSchot - nu) * 5, 6, 15), y: klem(S.y + (S.y < B / 2 ? 7 : -7), 4, B - 4) }, tR = Math.max(nu + 0.3, tSchot - 1.6);
        if (h === sch){ naar(sch, R, tR, 0.9); } else ketting(sch, R, tR);
        stap(tR + 0.02, function(){ var zijw = { x: (R.x + S.x) / 2, y: S.y + (R.y - S.y) * 0.5 + (r() < 0.5 ? 2.6 : -2.6) }; naar(sch, zijw, tR + (tSchot - tR) * 0.5, 1); ev.push({ t: nu, s: 'drib', k: k, i: sch.i }); });
        stap(tR + (tSchot - tR) * 0.5, function(){ naar(sch, S, tSchot - 0.08, 1, tSchot + 0.05); });
      } else if (soort === 'direct'){
        naar(sch, S, tSchot - 0.1, 1.2, tSchot + 0.05);
        var Td = klem(passTijd(afst(h, S), afst(h, S) > 30), 0.25, Math.max(0.25, tSchot - nu - 0.15));
        stap(tSchot - 0.1 - Td, function(){ if (b.eig && b.eig !== sch){ trap(sch, S, Td, { hoog: afst(b, S) > 30 ? 0.7 : 0 }); } });
      } else {
        naar(sch, wacht, Math.max(nu + 0.4, tLos), 0.85, tLos + 0.05);
        if (soort === 'kaats' && h !== sch && tA - nu > 1.6){
          /* een-tweetje: de schutter krijgt hem eerst, legt af op de aangever en loopt door */
          var K1 = { x: P1.x - rk * 2, y: P1.y + (S.y - P1.y) * 0.45 }, tS1 = tA - 0.75;
          ketting(sch, K1, tS1);
          naar(as, P1, tA, 1);
          stap(tS1 + 0.2, function(){ if (b.eig === sch){ naar(as, P1, tA, 1); trap(as, P1, tA - nu, {}); naar(sch, wacht, Math.max(nu + 0.3, tLos), 1.1, tLos + 0.05); } });
        } else ketting(as, P1, tA);
        stap(tLos, function(){ naar(sch, S, tIn, 1.25, tSchot + 0.05); });
        stap(tK2, function(){
          if (b.eig !== as){ if (b.vl && b.vl.naar === as){ b.x = as.x; b.y = as.y; } geef(as); }
          if (!sch.vast || sch.vast.x !== S.x) naar(sch, S, tIn, 1.25, tSchot + 0.05);
          trap(sch, S, fl2, { hoog: soort === 'voorzet' ? 0.62 : soort === 'lang' ? 0.8 : 0 });
          if (soort === 'voorzet') stap(tSchot - 0.2, function(){ sch.kop = 0.5; var V = veld(o).sort(function(p, q){ return afst(p, S) - afst(q, S); })[0]; if (V) V.kop = 0.5; });
        });
      }
      lopers.forEach(function(p, nr){ var kant = (S.y < B / 2 ? 1 : -1) * (nr ? -1 : 1); stap(Math.max(nu + 0.2, tK2 - 0.9), function(){ naar(p, { x: vanDiepte(k, klem(dS - 4 + nr * 6, 70, 99)), y: klem(B / 2 + kant * (7 + nr * 5), 6, B - 6) }, tSchot, 1); }); });
      /* het schot */
      stap(tSchot, function(){
        if (b.eig !== sch){ if (b.vl){ b.x = b.vl.x1; b.y = b.vl.y1; } geef(sch); }
        sch.vast = { x: sch.x + rk * 1.5, y: sch.y, tot: nu + 0.4, haast: 0.4 };
        var raak = mo.s === 'goal' || mo.extra === 'buitenspel', red = mo.s === 'redding', Eb = { x: E.x, y: E.y }, Tb = tDoel - nu, kopt = soort === 'voorzet';
        /* de keeper: bij een redding is hij er, bij een goal net te laat */
        K.vast = { x: red ? E.x : vanDiepte(o, 1.4), y: red ? E.y : B / 2 + (E.y - B / 2) * 0.55, tot: tDoel + 0.5, op: red ? tDoel : tDoel + 0.12, haast: 1.3 };
        if (mo.extra === 'blok'){
          var Bl = veld(o).sort(function(p, q){ return totLijn(p, S, E).d + Math.abs(afst(p, S) - 4) * 0.4 - (totLijn(q, S, E).d + Math.abs(afst(q, S) - 4) * 0.4); })[0], lS = afst(S, E) || 1, pb = { x: S.x + (E.x - S.x) / lS * 3.6, y: S.y + (E.y - S.y) / lS * 3.6 };
          if (Bl){ Bl.vast = { x: pb.x, y: pb.y, tot: nu + 0.5, op: nu + 0.14, haast: 1.4 }; Bl.glij = 0.3; }
          trap(null, pb, 0.15, { schot: 1, recht: 1, na: function(){
            var weg2 = { x: klem(pb.x - rk * (5 + r() * 5), 3, L - 3), y: klem(pb.y + (r() < 0.5 ? 8 : -8), 3, B - 3) }, op2 = veld(o).filter(function(p){ return p !== Bl; }).sort(function(p, q){ return afst(p, weg2) - afst(q, weg2); })[0] || Bl;
            trap(op2, weg2, 0.7, { kort: true, hoog: 0.25 }); modus = 'spel'; script = null; ev.push({ t: nu, s: 'blok', k: o });
          } }); return;
        }
        trap(null, Eb, Tb, { schot: 1, recht: 1, hoog: kopt ? 0.12 : afst(S, E) > 22 ? 0.3 : 0.16, na: function(){
          if (raak){ b.x = Eb.x; b.y = Eb.y; b.net = true; modus = 'vier'; vier = { k: k, sch: sch, t: nu, S: { x: sch.x, y: sch.y } }; ev.push({ t: nu, s: mo.extra === 'buitenspel' ? 'buitenspel' : 'goal', k: k }); }
          else if (red){ b.x = K.x; b.y = K.y; geef(K); K.vast = null; modus = 'dood'; ev.push({ t: nu, s: 'redding', k: o }); }
          else if (mo.extra === 'paal' || mo.extra === 'lat'){
            var terug = { x: vanDiepte(k, klem(diepte(k, Eb.x) - 9 - r() * 6, 60, 98)), y: klem(Eb.y + (Eb.y < B / 2 ? -1 : 1) * (2 + r() * 7), 4, B - 4) }, op3 = veld(o).sort(function(p, q){ return afst(p, terug) - afst(q, terug); })[0];
            trap(op3, terug, 0.75, { kort: true, hoog: mo.extra === 'lat' ? 0.4 : 0.1 }); modus = 'spel'; ev.push({ t: nu, s: mo.extra, k: k });
          } else { b.uit = { x: klem(Eb.x + rk * 2.5, -3, L + 3), y: Eb.y + (Eb.y - S.y) / (Math.abs(Eb.x - S.x) || 1) * 2.5 }; trap(null, b.uit, 0.25, { kort: true, recht: 1 }); modus = 'dood'; ev.push({ t: nu, s: 'naast', k: k }); }
          script = null;
        } });
      });
    }

    /* de opstelling bij een hoekschop, vrije trap of strafschop: dezelfde plekken als de speler (clubbaas-speler.js, stuk) tekent,
       zodat iedereen er al heen loopt en niemand verspringt */
    function stukPlekken(mo, op, tot){
      var kA = mo.k, kV = 1 - kA, pd = mo.pad, rs = kA ? -1 : 1, dX = kA ? 0 : 100, B0 = { x: pd[0][0], y: pd[0][1] };
      var dxm = (dX - B0.x) * 1.05, dym = (50 - B0.y) * 0.68, dl = lang(dxm, dym) || 1, rx = dxm / dl / 1.05, ry = dym / dl / 0.68;
      var bas = function(k, i){ var q = pl[k][i]; return k ? { x: 100 - q.x, y: 100 - q.y } : { x: q.x, y: q.y }; };
      var zetP = function(k, i, x, y){ var p = sp[k][i]; if (p && !p.weg) p.vast = { x: x * 1.05, y: y * 0.68, tot: tot, op: op, haast: 1 }; };
      var nem = -1, nd = 1e9, js, aanv = [], verd = [];
      if (mo.sh === 'hoek') for (js = 1; js < 11; js++){ if (js === mo.sp || sp[kA][js].kee || sp[kA][js].weg) continue; var bh = bas(kA, js), dh = lang(bh.x - B0.x, bh.y - B0.y); if (dh < nd){ nd = dh; nem = js; } }
      for (js = 1; js < 11; js++){ if (js !== mo.sp && js !== nem && !sp[kA][js].kee && !sp[kA][js].weg) aanv.push(js); if (!sp[kV][js].kee && !sp[kV][js].weg) verd.push(js); }
      var dichtBij = function(p1, p2){ return Math.abs(bas(kA, p1).x - dX) - Math.abs(bas(kA, p2).x - dX); };
      aanv.sort(dichtBij); verd.sort(dichtBij);
      if (mo.sh === 'pen'){
        var al = aanv.map(function(j){ return [kA, j]; }).concat(verd.map(function(j){ return [kV, j]; })).slice(0, 12);
        al.forEach(function(x, n2){ zetP(x[0], x[1], dX - rs * (21.5 + (n2 % 2) * 3.5), 22 + n2 * (56 / Math.max(1, al.length - 1))); });
        zetP(kA, mo.sp, B0.x - rx * 5, B0.y - ry * 5);
      } else if (mo.sh === 'hoek'){
        var vakA = [[7, 36], [12, 46], [7.5, 60], [15.5, 64]], vakV = [[4.5, 40], [5.5, 51], [4.5, 62], [10, 33], [10.5, 55], [14.5, 44]];
        aanv.slice(0, 4).forEach(function(j, n2){ zetP(kA, j, dX - rs * vakA[n2][0], vakA[n2][1]); });
        verd.slice(0, 6).forEach(function(j, n2){ zetP(kV, j, dX - rs * vakV[n2][0], vakV[n2][1]); });
        if (nem >= 0) zetP(kA, nem, B0.x - rs * 0.6, B0.y + (B0.y < 50 ? -1.6 : 1.6));
        zetP(kA, mo.sp, dX - rs * 17, 50 + (B0.y < 50 ? 9 : -9));
      } else {
        var Wm = { x: B0.x + rx * 9.15, y: B0.y + ry * 9.15 }, px = -ry * 0.68 / 1.05, py = rx * 1.05 / 0.68, pl2 = lang(px, py) || 1;
        verd.slice(0, 4).forEach(function(j, n2){ zetP(kV, j, Wm.x + px / pl2 * (n2 - 1.5) * 3.2, Wm.y + py / pl2 * (n2 - 1.5) * 3.2); });
        aanv.slice(0, 3).forEach(function(j, n2){ var qx = dX - rs * (10 + n2 * 2), qy = 36 + n2 * 14; zetP(kA, j, qx, qy); var w2 = verd[4 + n2]; if (w2 != null) zetP(kV, w2, qx + rs * 2, qy + 2); });
        zetP(kA, mo.sp, B0.x - rx * 5, B0.y - ry * 5);
      }
    }

    /* ---------- de stukken van de wedstrijd ---------- */
    function hervat(houder, wacht){
      modus = 'spel';
      if (houder && b.eig !== houder && !b.vl){
        /* ligt de bal een eind weg, dan rolt hij naar de man toe in plaats van te verspringen */
        if (afst(houder, b) > 1.5){ trap(houder, { x: houder.x, y: houder.y }, klem(afst(houder, b) / 16, 0.15, 0.9), { kort: true }); return; }
        b.x = houder.x; b.y = houder.y; geef(houder);
      }
      b.tKies = nu + (wacht || 0.25);
    }
    function betreed(j){
      var s = segs[j], t0 = T0[j], mo = s.mom, k;
      if (mo && mo.s === 'tactiek' && mo.tk && inv.norm) tkNu[mo.k] = inv.norm(mo.tk);
      if (s.soort === 'intro' || s.soort === 'opst' || s.soort === 'begin'){ if (modus === 'dood' && aftrapNa && nu < 0.01){ aftrapVorm(0, true); b.x = L / 2; b.y = B / 2; b.eig = null; b.kb = 0; } modus = 'dood'; return; }
      if (s.soort === 'rust'){ modus = 'dood'; script = null; stappen = []; b.vl = null; b.eig = null; b.net = false; b.x = L / 2; b.y = B / 2; b.kb = s.verl ? 0 : 1; aftrapVorm(b.kb, N6); aftrapNa = false; aftrapK = b.kb; return; }
      if (s.soort === 'eind' || s.soort === 'pen' || s.soort === 'pens'){ modus = 'dood'; script = null; stappen = []; return; }
      if (s.soort === 'herhaal'){ /* het beeld toont de herhaling; intussen loopt iedereen terug naar de aftrap */ modus = 'dood'; script = null; b.vl = null; b.eig = null; b.kb = 1 - mo.k; aftrapVorm(1 - mo.k, false); alle.forEach(function(p){ if (p.vast){ p.vast.op = t0 + s.duur - 0.1; p.vast.haast = 1.3; } }); stappen.push({ t: t0 + s.duur - 0.15, doe: function(){ b.x = L / 2; b.y = B / 2; b.h = 0; b.net = false; b.nieuw = true; } }); return; }
      if (s.soort === 'aftrap'){ b.net = false; if (b.x !== L / 2){ b.x = L / 2; b.y = B / 2; b.nieuw = true; } b.eig = null; b.vl = null; aftrap(1 - mo.k, t0 + s.duur * 0.3); return; }
      if (s.soort === 'rust0'){
        if (!aftrapNa && !stappen.some(function(x){ return x.aft; })){ var kk = aftrapK, ab = aftrapVorm(kk, nu < 0.2); stappen.push({ t: nu + (nu < 0.2 ? 0.12 : 0.3), aft: 1, doe: function(){ alle.forEach(function(p){ p.vast = null; }); b.x = L / 2; b.y = B / 2; geef(ab[0]); modus = 'spel'; aftrapNa = true; if (ab[1]) trap(ab[1], { x: ab[1].x, y: ab[1].y }, 0.4, {}); else b.tKies = nu + 0.2; } }); return; }
        if (modus === 'dood' || modus === 'vier'){ if (b.eig) hervat(b.eig, 0.2); else if (!b.vl){ var dichtst = veld(b.kb).sort(function(p, q){ return afst(p, b) - afst(q, b); })[0]; if (dichtst){ dichtst.vast = { x: b.x, y: b.y, tot: nu + 1.2, haast: 1.2 }; stappen.push({ t: nu + Math.min(1.1, afst(dichtst, b) / 9), doe: function(){ if (!b.eig && !b.vl) hervat(dichtst, 0.2); } }); } } }
        return;
      }
      if (s.soort === 'opbouw'){ var nx = segs[j + 1]; if (s.voor && nx && nx.soort === 'kans' && nx.mom === s.voor){
          /* is er tijd genoeg voor de aanval? Zo niet, dan duurt de opbouw langer. Daarna: vrij rondspelen tot het laatste moment */
          var nodig = aanvalTijd(s.voor) + 0.3, heb = T0[j + 1] + 0.6 * nx.duur - nu;
          if (nodig > heb){ var meer = Math.min(3.5, nodig - heb); s.duur += meer; for (var jj = j + 1; jj < T0.length; jj++) T0[jj] += meer; Ttot += meer; gerekt += meer; }
          /* heeft de andere ploeg de bal, dan is dit een echte counter: balverovering en meteen vooruit */
          var hkC = b.eig ? b.eig.k : b.vl && b.vl.naar ? b.vl.naar.k : -1;
          if (hkC === 1 - s.voor.k && modus === 'spel' && !s.voor.sh){ s.voor.mCounter = true; startAanval(s.voor, T0[j + 1], nx.duur, null); return; }
          opdracht = { mo: s.voor, tKans: T0[j + 1], dKans: nx.duur };
          if (modus !== 'spel'){ if (b.eig) hervat(b.eig, 0.1); else if (!b.vl) startAanval(s.voor, T0[j + 1], nx.duur, null); }
        }
        return; }
      if (s.soort === 'kans'){
        if (mo.sh){
          /* een hoekschop, vrije trap of strafschop tekent de speler zelf; de ploegen staan klaar rond de zestien */
          modus = 'dood'; script = null; stappen = []; b.duel = null; b.vl = null; b.eig = null; b.kb = mo.k; var B0 = m(mo.pad[0]); b.x = B0.x; b.y = B0.y; kansMom = mo;
          alle.forEach(function(p){ p.vast = null; }); stukPlekken(mo, t0 + s.duur * (mo.sh === 'hoek' ? 0.3 : 0.4), t0 + s.duur * 0.8);
          return;
        }
        if (!script || script.mo !== mo) startAanval(mo, t0, s.duur, null);
        opdracht = null;
        return;
      }
      if (s.soort === 'na'){
        k = 1 - mo.k; var K = kee(k); script = null;
        if (mo.var === 'bs' || mo.extra === 'buitenspel'){
          /* afgekeurd: vrije trap voor de verdediging op de plek van de schutter */
          modus = 'dood'; var Sx = m(mo.pad[mo.pad.length - 2]), nem = veld(k).sort(function(p, q){ return afst(p, Sx) - afst(q, Sx); })[0]; b.net = false; b.vl = null; b.eig = null; b.kb = k;
          stappen.push({ t: t0 + s.duur * 0.55, doe: function(){ b.x = Sx.x; b.y = Sx.y; b.nieuw = true; nem.vast = { x: Sx.x - ri(k) * 1, y: Sx.y, tot: nu + 1, haast: 1.2 }; } });
          stappen.push({ t: t0 + s.duur * 0.86, doe: function(){ b.x = nem.x; b.y = nem.y; geef(nem); hervat(nem, 0.05); } }); return;
        }
        if (mo.sh && mo.s !== 'goal'){ /* na een spelhervatting: de keeper heeft hem of er volgt een doelschop */ b.vl = null; b.eig = null; if (mo.s === 'redding'){ b.x = K.x; b.y = K.y; b.nieuw = true; geef(K); } else b.uit = { x: vanDiepte(k, -2), y: m(mo.pad[mo.pad.length - 1]).y }; }
        if (b.eig === K || (modus === 'dood' && mo.s === 'redding')){
          if (b.eig !== K){ b.x = K.x; b.y = K.y; geef(K); }
          modus = 'dood'; stappen.push({ t: t0 + s.duur * 0.45, doe: function(){ hervat(K, 0.02); } }); return;
        }
        if (b.uit || (modus === 'dood' && !b.eig)){
          /* doelschop: de bal ligt op de rand van het doelgebied */
          var plek = { x: vanDiepte(k, 5.5), y: B / 2 + (b.y < B / 2 ? -5 : 5) }; b.kb = k; b.uit = null;
          K.vast = { x: plek.x - ri(k) * 1.2, y: plek.y, tot: t0 + s.duur, op: t0 + s.duur * 0.5, haast: 1 };
          stappen.push({ t: t0 + s.duur * 0.4, doe: function(){ b.vl = null; b.eig = null; b.x = plek.x; b.y = plek.y; b.h = 0; b.nieuw = true; } });
          stappen.push({ t: t0 + s.duur * 0.72, doe: function(){ b.x = plek.x; b.y = plek.y; geef(K); K.vast = null; hervat(K, 0.02); } });
          return;
        }
        if (modus !== 'spel') hervat(b.eig, 0.2);
        return;
      }
      if (s.soort === 'kaart'){
        modus = 'dood'; script = null; opdracht = null; b.duel = null; k = 1 - mo.k; var W = inv.wie ? sp[k][inv.wie(mo)] : null;
        if (W && !W.weg && b.eig !== W && (mo.s === 'geel' || mo.s === 'rood')){ var Tk = klem(afst(b, W) / 24, 0.2, 1.1); if (b.vl && !b.vl.naar){ b.x = b.vl.x1; b.y = b.vl.y1; } trap(W, { x: W.x, y: W.y }, Tk, { kort: Tk <= 0.2 }); }
        /* wie de overtreding krijgt blijft liggen waar het gebeurde */
        if (W && !W.weg){ var ligT = b.vl && b.vl.naar === W ? b.vl.T + 0.05 : 0; stappen.push({ t: nu + ligT, doe: function(){ W.vast = { x: W.x, y: W.y, tot: t0 + s.duur + 0.2, haast: 0.2 }; } }); }
        if (W) W.stun = 0; var dader = sp[mo.k][mo.sp]; if (dader && W && !dader.weg) dader.vast = { x: W.x - ri(k) * 1.5, y: W.y + (W.y < B / 2 ? 4 : -4), tot: t0 + s.duur * 0.5, op: t0 + s.duur * 0.3, haast: 1 };
        if (mo.s === 'rood' && sp[mo.k][mo.sp]) stappen.push({ t: t0 + s.duur * 0.88, doe: function(){ sp[mo.k][mo.sp].weg = true; } });
        return;
      }
      if (s.soort === 'wissel'){ modus = 'dood'; b.duel = null; return; }
    }

    /* ---------- de klok ---------- */
    function tel(){
      var j = segNu; while (j + 1 < segs.length && nu >= T0[j + 1] - 1e-6) j++;
      while (segNu < j){ segNu++; betreed(segNu); }
      if (vrij){ var mm = minuutVan(); while (minNu < mm){ minNu++; perMinuut(minNu); } }
      if (stappen.length > 1) stappen.sort(function(a, c){ return a.t - c.t; });
      while (stappen.length && stappen[0].t <= nu + 1e-6){ var st = stappen.shift(); st.doe(); }
      /* de bal onderweg */
      if (b.vl){
        var v = b.vl, u = klem((nu - v.t0) / v.T, 0, 1), e = v.recht ? u : 1 - (1 - u) * Math.sqrt(1 - u), ex = v.x1, ey = v.y1;
        if (v.naar){ var vt = voet(v.naar), w = u * u; if (N10){ w = lang(vt.x - v.x1, vt.y - v.y1) < 2.5 ? u * u * u : 0; } ex = v.x1 + (vt.x - v.x1) * w; ey = v.y1 + (vt.y - v.y1) * w; }
        b.x = v.x0 + (ex - v.x0) * e; b.y = v.y0 + (ey - v.y0) * e; b.h = v.hoog ? 4 * u * (1 - u) * v.hoog : 0; if (v.h0 || v.h1) b.h += v.h0 + (v.h1 - v.h0) * u;
        if (u >= 1){ b.vl = null; b.h = 0; if (v.naar){ geef(v.naar); b.tKies = nu + (modus === 'spel' ? 0.22 + r() * 0.3 * (tkNu[v.naar.k].tempo === 'snel' ? 0.6 : tkNu[v.naar.k].tempo === 'rustig' ? 1.5 : 1) : 0.2); if (vrij && modus === 'spel' && !v.kort && !v.na && !v.hoog && !v.naar.kee) aanname(v.naar); } if (v.na) v.na(); }
      } else if (b.eig){ var vo = voet(b.eig); b.x += (vo.x - b.x) * 0.6; b.y += (vo.y - b.y) * 0.6; b.h = 0; }
      if (opdracht && modus === 'spel'){
        var od = opdracht, over = od.tKans + 0.6 * od.dKans - nu, hk = b.eig ? b.eig.k : b.vl && b.vl.naar ? b.vl.naar.k : -1;
        if ((hk === od.mo.k && b.eig && over <= aanvalTijd(od.mo) + 0.45) || over <= Math.min(2.2, aanvalTijd(od.mo) + 0.2)) startAanval(od.mo, od.tKans, od.dKans, null);
      }
      if (modus === 'spel'){ duel(); if (b.eig && !b.duel && nu >= b.tKies && !(b.eig.stun > 0.001)) beslis(); }
      /* juichen na een goal: de maker naar de hoekvlag, vier man erachteraan */
      if (modus === 'vier' && vier){
        var rk = ri(vier.k), hoek = { x: vanDiepte(vier.k, 100), y: vier.S.y < B / 2 ? 6 : B - 6 };
        vier.sch.vast = { x: hoek.x, y: hoek.y, tot: nu + 0.2, haast: 1.05 };
        veld(vier.k).filter(function(p){ return p !== vier.sch; }).sort(function(p, q){ return afst(p, vier.S) - afst(q, vier.S); }).slice(0, 4).forEach(function(p, nr){ p.vast = { x: vier.sch.x - rk * (3 + (nr % 2) * 3), y: vier.sch.y + (nr - 1.5) * 3, tot: nu + 0.2, haast: 1 }; });
      }
      doelen(); beweeg(DT / 2); beweeg(DT / 2);
      if (modus === 'spel' || modus === 'script') bz[b.kb] += DT;
    }
    aftrapVorm(0, true); aftrapNa = false; aftrapK = 0;
    for (var f = 0; f < n; f++){
      nu = f * DT; tel();
      for (var q = 0; q < 22; q++){ var p = alle[q]; PX[f * 22 + q] = p.x / 1.05; PY[f * 22 + q] = p.y / 0.68; FL[f * 22 + q] = (p.glij > 0 ? 1 : 0) | (p.valt > 0 ? 2 : 0) | (p.kop > 0 ? 4 : 0) | (p.weg ? 8 : 0); }
      BX[f] = b.x / 1.05; BY[f] = b.y / 0.68; BH[f] = b.h; HO[f] = b.eig ? b.eig.k * 11 + b.eig.i : -1; KN[f] = schoppen;
      if (b.nieuw){ BF[f] |= 1; b.nieuw = false; }
      if (b.vl && b.vl.naar) BF[f] |= 4;
    }
    var uit = { score: score, schoten: schoten, opDoel: opDoel, xg: xgS, wissels: wisN, telling: tel2, eindFit: VS ? VS.map(function(l){ return l.map(function(z){ return z.fit; }); }) : null, dt: DT, n: n, T0: T0, totaal: Ttot, gerekt: gerekt, eigen: eigen, bal: bal, ev: ev, bezit: bz, PX: PX, PY: PY, FL: FL, BX: BX, BY: BY, BH: BH, HO: HO, BF: BF };
    /* het beeld op tijdstip t (in de eigen tijd van de motor): tussen twee tellen in geschoven */
    uit.op = function(t, o){
      o = o || { x: new Float32Array(22), y: new Float32Array(22), fl: new Uint8Array(22), bal: { x: 50, y: 50, h: 0 } };
      var g = klem(t / DT, 0, n - 1.001), a = Math.floor(g), w = g - a, c = a + 1, i;
      for (i = 0; i < 22; i++){ o.x[i] = PX[a * 22 + i] + (PX[c * 22 + i] - PX[a * 22 + i]) * w; o.y[i] = PY[a * 22 + i] + (PY[c * 22 + i] - PY[a * 22 + i]) * w; o.fl[i] = FL[a * 22 + i]; }
      var sprong = (BF[c] & 1) !== 0;
      o.bal.x = sprong ? BX[a] : BX[a] + (BX[c] - BX[a]) * w; o.bal.y = sprong ? BY[a] : BY[a] + (BY[c] - BY[a]) * w; o.bal.h = BH[a] + (BH[c] - BH[a]) * w;
      o.houder = HO[a]; o.nieuw = (BF[a] & 1) !== 0; o.trapNr = KN[a]; o.naar = (BF[a] & 4) !== 0; o.tel = a;
      return o;
    };
    return uit;
  }
  /* Een hele vrije wedstrijd: de motor bepaalt zelf de uitslag. De server en de herhaling roepen dit met precies dezelfde
     invoer aan (wat in sim staat) en krijgen daardoor dezelfde wedstrijd. inv: { C, formatie, tk, zaad, elf, bank, clubs }.
     Geeft het spoor (MO), de twee helften in motortijd (H), de schoten (kansen) en de losse regels (noten). */
  function wedstrijd(inv){
    /* (versie 5) elke formatie even sterk tegen een gelijke 4-3-3: [aanval, verdediging], afgesteld met een meting van 600 duels per formatie.
       Zonder dit won 4-2-3-1 van alles en verloor 4-4-2 van bijna alles */
    var FORMF = { '3-4-2-1': [0.986, 0.986], '3-4-3': [1.058, 1.058], '3-5-2': [1.093, 1.093], '4-1-4-1': [0.919, 0.919], '4-2-2-2': [1.06, 1.06], '4-2-3-1': [0.888, 0.888], '4-3-1-2': [0.996, 0.996], '4-3-2-1': [0.9, 0.9], '4-3-3': [1, 1], '4-4-2': [1.113, 1.113], '4-4-2 ruit': [0.964, 0.964], '5-3-2': [1, 1], '5-4-1': [0.989, 0.989] };
    /* (versie 11) opnieuw afgesteld tegen een gelijke 4-3-3: formaties met veel middenvelders winnen het meest bij de late loopacties 
       (v816) en daarna tegen het hele veld: 40.000 wedstrijden met willekeurige formaties en tactieken. Elke formatie zit nu binnen 0,05 goal van gemiddeld */
    var FORMF11 = { '3-4-2-1': [0.995, 0.995], '3-4-3': [1.033, 1.033], '3-5-2': [1.063, 1.063], '4-1-4-1': [0.94, 0.94], '4-2-2-2': [1.02, 1.02], '4-2-3-1': [0.907, 0.907], '4-3-1-2': [0.97, 0.97], '4-3-2-1': [0.943, 0.943], '4-3-3': [1, 1], '4-4-2': [1.06, 1.06], '4-4-2 ruit': [0.935, 0.935], '5-3-2': [1.017, 1.017], '5-4-1': [1.037, 1.037] };
    /* (v817) opstellingen tellen mee: wie sterk staat tegen de opstelling van de ander (C.vormTegen), krijgt zoveel keer betere kansen, en de ander zoveel keer slechtere */
    var VORM11 = 1.08;
    var C = inv.C, R = C.REGELS, WB = { geen: [], normaal: [[62, 2, 85]], vroeg: [[55, 3, 90]], vijf: [[60, 3, 95], [75, 2, 100]] };
    var tk = [C.tactiek(inv.tk[0]), C.tactiek(inv.tk[1])], pl = [C.plekken(inv.formatie[0]), C.plekken(inv.formatie[1])];
    /* (versie 11) l: de eigen linie van een speler die op een andere plek staat */
    var eig = function(e, lijn){ return (inv.v || 10) >= 11 && e.naam && C.eigen && !inv.geenEigen ? (inv.eigX ? inv.eigX(e, lijn) : C.eigen(e.naam, lijn, e.kw).f) : null; };
    var man = [0, 1].map(function(k){ return pl[k].map(function(q, i){ var e = (inv.elf[k] || [])[i] || {}; return { naam: e.naam || '', kw: e.kw || 70, fit: e.fit == null ? 100 : e.fit, pf: e.pf || 1, e: eig(e, e.l || q.pos) }; }); });
    var bank = [0, 1].map(function(k){ return ((inv.bank || [])[k] || []).map(function(b){ return { naam: b.naam, pos: b.pos, kw: b.kw, fit: b.fit == null ? 100 : b.fit, pf: b.pf || 1, e: eig(b, b.pos) }; }); });
    /* (versie 8) een snel tempo kost meer kracht: 1,35 in plaats van 1,15 */
    var MT = (inv.v || 8) >= 8 ? (inv.MT8x || MOETEMPO8) : C.TKF.moeTempo, moeVan = function(t){ return R.moe[t.druk] * MT[t.tempo] * (t.linie === 'hoog' ? 1.05 : 1) * ((inv.v || 9) >= 9 && t.dekking === 'man' ? (inv.DEK9x || DEK9).moe : 1) * 0.75; };
    var kaartVan = function(t){ return R.kaartKans[t.druk] / R.kaartKans.midden; };
    var ploeg = [0, 1].map(function(k){ return Object.assign({}, (inv.ploeg || [])[k] || {}, { kaart: kaartVan(tk[k]) }); });
    function speel(extra){
      var segs = [{ soort: 'begin', duur: 0.3 }, { m: 1, soort: 'rust0', duur: 250 }, { soort: 'rust', duur: 1.5 }, { m: 46, soort: 'rust0', duur: 250 }];
      if (extra) segs.push({ soort: 'rust', duur: 1.5 }, { m: 91, n: 15, soort: 'rust0', duur: 83.35 }, { soort: 'rust', duur: 1 }, { m: 106, n: 15, soort: 'rust0', duur: 83.35 });
      segs.push({ soort: 'eind', duur: 0.5 });
      return reken({ pl: pl, segs: segs, tk0: tk, norm: C.tactiek, bezit0: 0.5, zaad: inv.zaad, vrij: {
        kw: man.map(function(l){ return l.map(function(e){ return e.kw * (0.7 + 0.3 * e.fit / 100) * e.pf; }); }),
        spelers: man.map(function(l){ return l.map(function(e){ return { kw: e.kw, fit: e.fit, pf: e.pf, e: e.e }; }); }),
        bank: bank.map(function(l){ return l.map(function(b){ return { pos: b.pos, kw: b.kw, fit: b.fit, pf: b.pf, e: b.e }; }); }),
        moeTot: tk.map(moeVan), moeVan: moeVan, kaartVan: kaartVan, ploeg: ploeg, v: inv.v || 10, TA9x: inv.TA9x || null, DEK9x: inv.DEK9x || null, V5x: inv.V5x || null, V7x: inv.V7x || null, T8x: inv.T8x || null, V8x: inv.V8x || null, tegenX: inv.tegenX == null ? null : inv.tegenX, V11x: inv.V11x || null, formF: (inv.formatie || []).map(function(f, k){ var q = (inv.formF || ((inv.v || 10) >= 11 ? FORMF11 : FORMF))[f] || [1, 1]; return (inv.v || 10) >= 11 && C.vormTegen ? [q[0] * Math.pow(inv.vormX || VORM11, C.vormTegen(f, inv.formatie[1 - k])), q[1]] : q; }),
        wissels: tk.map(function(t){ return WB[t.wissels] || []; }), P: { bless: 0 } } });
    }
    /* met verlenging en een gelijke stand na negentig minuten: dezelfde wedstrijd nog eens, nu met twee keer een kwartier erbij.
       Hetzelfde zaad geeft dezelfde eerste negentig minuten. */
    var MO = speel(false), verlengd = false;
    if (inv.verlenging && MO.score[0] === MO.score[1]){ var st90 = MO.score.join('-'), MO2 = speel(true), na90 = [0, 0]; MO2.ev.forEach(function(e){ if (e.s === 'goal' && e.t < MO2.T0[4]) na90 = e.stand; }); if (na90.join('-') === st90){ MO = MO2; verlengd = true; } }
    var PER = [{ a: MO.T0[1], b: MO.T0[2], k0: 0, k1: 2700 }, { a: MO.T0[3], b: MO.T0[4], k0: 2700, k1: 5400 }];
    if (verlengd) PER.push({ a: MO.T0[5], b: MO.T0[6], k0: 5400, k1: 6300 }, { a: MO.T0[7], b: MO.T0[8], k0: 6300, k1: 7200 });
    var H = [[PER[0].a, PER[0].b], [PER[1].a, PER[1].b]];
    function klokVan(mt){ for (var q = 0; q < PER.length; q++){ var z = PER[q]; if (mt < z.b || q === PER.length - 1) return z.k0 + Math.min(1, Math.max(0, (mt - z.a) / (z.b - z.a))) * (z.k1 - z.k0); } return 0; }
    var eindM = verlengd ? 120 : 90, TEKST = { aan: ' staat achter en gaat vol in de aanval.', ver: ' staat voor en trekt zich terug om de voorsprong vast te houden.', slot: ' staat achter en neemt in de slotfase alle risico.', rust: ' past in de rust de tactiek aan.' };
    var nu2 = man.map(function(l){ return l.map(function(e){ return e.naam; }); }), noten = [], moms = [], ev = MO.ev;
    var mn = function(e){ return Math.max(1, Math.min(eindM, e.m || 1 + Math.floor(klokVan(e.t) / 60))); };
    var P = function(x, y){ return [Math.round(Math.max(0, Math.min(100, x / 1.05))), Math.round(Math.max(0, Math.min(100, y / 0.68)))]; };
    ev.forEach(function(e, n){
      if (e.s === 'wissel'){ var bq = bank[e.k][e.bi]; if (bq){ noten.push({ m: mn(e), s: 'wissel', k: e.k, sp: e.i, bi: e.bi, 'in': bq.naam, uit: nu2[e.k][e.i], vT: e.t }); nu2[e.k][e.i] = bq.naam; } return; }
      if (e.s === 'geel' || e.s === 'rood'){ noten.push({ m: mn(e), s: e.s, k: e.k, sp: e.i, naam: nu2[e.k][e.i], tweede: !!e.tweede, vT: e.t }); return; }
      if (e.s === 'blessure'){ noten.push({ m: mn(e), s: 'tactiek', k: e.k, tekst: nu2[e.k][e.i] + ' (' + ((inv.clubs || [])[e.k] || '') + ') raakt geblesseerd.', vT: e.t }); return; }
      if (e.s === 'tactiek'){ var tn = { m: mn(e), s: 'tactiek', k: e.k, tk: e.tk, tekst: ((inv.clubs || [])[e.k] || '') + TEKST[e.wat], vT: e.t }; if (e.wat === 'slot') tn.slot = 1; noten.push(tn); return; }
      if (e.s !== 'schot' || !e.uit) return;
      var x = { m: mn(e), s: e.uit === 'goal' ? 'goal' : e.uit === 'redding' ? 'redding' : 'naast', k: e.k, sp: e.i, as: -1, naam: nu2[e.k][e.i], asNaam: '', sh: e.sh === 'pen' || e.sh === 'hoek' || e.sh === 'vrij' ? e.sh : '', xg: Math.round((e.xg || 0) * 100) / 100, groot: (e.xg || 0) >= 0.22 ? 1 : 0, blok: e.uit === 'blok' ? 1 : 0, vT: e.t }; if (e.over) x.over = 1; if (e.paal) x.extra = 'paal'; else if (e.lat) x.extra = 'lat'; if (e.los) x.los = 1; if (e.reb) x.reb = 1; if (e.dubbel) x.dubbel = 1;
      if (e.kop && (inv.v || 5) >= 5) x.kop = 1;
      var eind = null; for (var q = Math.max(0, n - 4); q < ev.length && ev[q].t <= e.t + 0.06; q++) if (ev[q].s === 'schot' && ev[q].x1 != null && ev[q].k === e.k && Math.abs(ev[q].t - e.t) < 0.06) eind = [ev[q].x1, ev[q].y1];
      if (!eind) eind = [e.k ? 0 : 105, 34];
      x.pad = [P(e.x, e.y), P((e.x + eind[0]) / 2, (e.y + eind[1]) / 2), P(eind[0], eind[1])];
      /* (versie 11) na een steekbal loopt hij soms zes tellen door: ook dan telt de pass als assist. Een strafschop of een
         vrije trap die er direct op gaat, heeft geen aangever */
      if (!((inv.v || 5) >= 11 && (e.sh === 'pen' || (e.sh === 'vrij' && !e.kop)))) for (var b2 = n - 1, terugT = e.sh === 'alleen' && (inv.v || 5) >= 11 ? 8 : 5; b2 >= 0 && e.t - ev[b2].t < terugT; b2--) if (ev[b2].s === 'pass' && ev[b2].k === e.k && ev[b2].nk === e.k && ev[b2].naar === e.i && ev[b2].i !== e.i){ x.as = ev[b2].i; x.asNaam = nu2[e.k][x.as]; break; }
      if (x.s === 'goal'){ for (var g2 = n + 1; g2 < ev.length; g2++) if (ev[g2].s === 'goal' && ev[g2].k === e.k){ x.stand = ev[g2].stand.slice(); break; } if (!x.stand) return; }
      moms.push(x);
    });
    /* de stand na elk schot dat geen doelpunt is, zoals de server die bij elk moment bewaart */
    var st2 = [0, 0]; moms.forEach(function(x){ if (x.s === 'goal') st2 = x.stand; else x.stand = st2.slice(); });
    var bt = Math.max(1, MO.bezit[0] + MO.bezit[1]), b0 = Math.round(100 * MO.bezit[0] / bt);
    return { MO: MO, H: H, PER: PER, klok: klokVan, verlengd: verlengd, jSpel: 1, kansen: moms, noten: noten, momenten: moms.concat(noten).sort(function(a, b){ return a.vT - b.vT; }), bezit: [b0, 100 - b0] };
  }
  /* VERSIE: ophogen bij elke wijziging die de uitkomst van een vrije wedstrijd verandert. De server bewaart hem bij de wedstrijd
     en in de sleutel van vooraf uitgerekende wedstrijden, zodat oud en nieuw nooit door elkaar lopen.
     NIEUWST: de nieuwste versie die de motor kan spelen. Versie 11 (gevaarlijker middenveld, update 2.3) staat klaar, maar VERSIE blijft
     10: wie niets opgeeft, speelt versie 10. Versie 11 krijg je alleen met v: 11 in de invoer van wedstrijd(). */
  /* (versie 9) dekking en tackelen. Mandekking: meer duels en minder kansen tegen, maar het kost kracht. Hard tackelen: je wint meer duels, maar maakt meer overtredingen en krijgt meer kaarten. */
  var DEK9 = { duel: 1.3, ver: 1.06, moe: 1.15 }, TA9 = { voorzichtig: { duel: 0.8, fout: 0.75, kaart: 0.8 }, hard: { duel: 1.3, fout: 1.25, kaart: 1.15 } }, TA0 = { duel: 1, fout: 1, kaart: 1 };
  var MOETEMPO8 = { rustig: 0.85, normaal: 1, snel: 1.35 };
  var api = { reken: reken, wedstrijd: wedstrijd, DT: DT, VERSIE: 10, NIEUWST: 11, OUDSTE: 4, MOETEMPO: MOETEMPO8 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CBMOTOR = api;
})(typeof window !== 'undefined' ? window : globalThis);
