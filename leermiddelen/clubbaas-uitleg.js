/* Clubbaas (update 2.2): uitleg bij een uitslag, fitheid vooruit en de eregalerij. window.CBUITLEG.
   Alles hier rekent met wat al bij een wedstrijd of speler bewaard is en verandert nooit iets aan een uitslag.

   waarom(w, o)            het paneel 'Waarom deze uitslag?' als html, of '' als er te weinig bewaard is (dan de oude uitleg)
   oorzaken(w, k)          dezelfde oorzaken als lijst, voor ploeg k (0 thuis, 1 uit)
   koppel(vak, w, eigen)   maakt 'Speel hem nog 20 keer' klaar in dat paneel (na het tekenen aanroepen)
   fitVooruit(...)         de fitheid van je elf bij de volgende wedstrijden
   restVoorstel(...)       ruilt de drie moeste spelers voor frisse
   fitStrook(...)          die twee samen als strookje html
   vormUitleg(club, f, tg) onder de formatie in Opstelling: waar f sterk en zwak tegen is, en tegen de volgende tegenstander
   eregalerij(d, o)        de kaart met je elf aller tijden (d komt uit /eregalerij) */
(function(g){
  'use strict';
  var C = g.CLUBBAAS, R = C.REGELS;
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function kom(v, n){ return v.toFixed(n == null ? 1 : n).replace('.', ','); }
  function klem(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function gem(l){ return l.length ? l.reduce(function(a, x){ return a + x; }, 0) / l.length : 0; }
  /* de eigen stijlen, naast dit bestand */
  if (g.document && !document.querySelector('link[href*="clubbaas-uitleg.css"]')){
    var bron = document.currentScript && document.currentScript.src || '', st = document.createElement('link');
    st.rel = 'stylesheet'; st.href = bron ? bron.replace(/clubbaas-uitleg\.js/, 'clubbaas-uitleg.css') : 'clubbaas-uitleg.css'; document.head.appendChild(st);
  }
  var MAP = (g.document && document.currentScript && document.currentScript.src || '').replace(/clubbaas-uitleg\.js.*$/, '');

  /* ---------- 1. waarom deze uitslag? ----------
     EFFECT: hoeveel doelpunten verschil iets gemiddeld geeft. Gemeten met de echte speelMotor en motorversie 10 (december 2026),
     ploegen van 70 in een 4-3-3 en in balans, afwisselend thuis en uit, 308 wedstrijden per proef (verwachte goals, marge ongeveer 0,05):
     kwaliteit 3, 6 en 12 punten beter: +0,23 +0,47 +1,03   fitheid 15, 35 en 60 punten fitter: +0,37 +0,89 +1,54
     thuisvoordeel 4% en 8%: +0,27 +0,53                    3 of 6 spelers op een vreemde plek: 0,32 en 0,58
     drie trainingsniveaus (12%): +0,68                     rood: 1,36 per 90 minuten met een man minder (488 kaarten)
     Een andere motorversie met een andere balans vraagt een nieuwe meting. */
  var EFFECT = { kw: 0.08, fit: 0.026, tv: 6.2, rood: 1.36 / 90, plek: 0.075, snel: 2, schot: 1.9, vorm: 0.2 };
  /* snel en schot: motorversie 11 rekent de training snelheid en schieten apart (ploeg.tv en ploeg.ts), niet in pf. Een keer 1,2 zo sterk geeft ongeveer
     0,37 en 0,35 goal (800 wedstrijden per proef, december 2026); het effect loopt met de logaritme */
  function trainApart(w, k){ var p = (w.sim.motor.v || 4) >= 11 && w.sim.motor.ploeg || [], q = p[k] || {}; return EFFECT.snel * Math.log(q.tv > 0 ? q.tv : 1) + EFFECT.schot * Math.log(q.ts > 0 ? q.ts : 1); }
  var REGEL = [
    /* [wat er gebeurde, effect in goals] in dezelfde volgorde als C.TEGEN. Gemeten door dezelfde
       wedstrijden met en zonder de regel te spelen (de laatste, -0,06, is afgeleid van de oude regel); het effect is klein, dus deze oorzaak staat zelden bovenaan */
    ['achter de hoge linie', 0.16], ['op een diepe linie', -0.1], ['in de counter op de hoge druk', 0.06], ['over de vrije vleugels', 0.06], ['door het open midden', 0.17], ['onder de hoge druk uit', 0.06], ['om de diepe linie heen', 0.2], ['na een balverovering met hoge druk', 0.15], ['met lange ballen op een diepe linie', -0.08], ['op een diepe linie', -0.06], ['met veel man voor het doel', 0.1]
  ];
  var GRENS = 0.1;   /* wat minder dan een tiende goal scheelt, noemen we niet */
  function thuisV(w){ return w.vriend ? 0 : R.thuisVoordeel((w.thuis && w.thuis.stadion) || 1); }
  /* pf is alles wat een speler sterker of zwakker maakt in een getal: plek, thuisvoordeel, vorm en training. Hier weer uit elkaar,
     zodat niets dubbel telt. Binnen een linie is de training gelijk: wie daar duidelijk onder zit, staat op een vreemde plek. */
  function ontleed(w, k){
    var sim = w.sim, elf = sim.elf[k], alg = (k ? 1 : 1 + thuisV(w)) * ((sim.vorm || [])[k] || 1), top = {}, scheef = 0, tr = 0;
    var pf = elf.map(function(s){ return (s.pf || 1) / alg; });
    elf.forEach(function(s, i){ top[s.pos] = Math.max(top[s.pos] || 0, pf[i]); });
    /* een hele linie op een vreemde plek (een keeper of een enkele spits): dan komt pf onder de 1 uit, en dat kan niet door training */
    Object.keys(top).forEach(function(p){ top[p] = Math.max(1, top[p]); });
    elf.forEach(function(s, i){ tr += top[s.pos]; if (pf[i] < top[s.pos] * 0.95) scheef++; });
    var verlies = elf.reduce(function(a, s, i){ return a + s.kw * Math.max(0, 1 - pf[i] / top[s.pos]); }, 0) / 11;
    return { kw: gem(elf.map(function(s){ return s.kw; })), fit: gem(elf.map(function(s){ return s.fit; })), scheef: scheef, verlies: verlies, tr: tr / 11 };
  }
  function kanUitleg(w){
    var s = w && w.sim;
    return !!(s && s.motor && s.xg && s.score && s.tactiek && s.elf && [0, 1].every(function(k){ return s.elf[k] && s.elf[k].length === 11 && s.elf[k].every(function(x){ return x.kw > 0 && x.fit != null && x.pf > 0; }); }));
  }
  function regelsVan(a, d, v){ var uit = [], nu = C.tegenRegels(a, d, v); C.TEGEN.forEach(function(x, i){ if (REGEL[i] && nu.indexOf(x) >= 0) uit.push(REGEL[i]); }); return uit; }
  /* de oorzaken voor ploeg k, de grootste eerst. d: verwacht verschil in goals (plus: in het voordeel van ploeg k). ik: spreek ploeg k
     aan met jullie; anders met de clubnamen. */
  function oorzaken(w, k, ik){
    if (!kanUitleg(w)) return [];
    var sim = w.sim, o = 1 - k, nm = [esc(w.thuis.naam), esc(w.uit.naam)], A = ontleed(w, k), B = ontleed(w, o), uit = [], wij = ik ? 'jullie' : nm[k], Wij = ik ? 'Jullie' : nm[k], zij = nm[o], ww = ik;
    function erbij(soort, d, tekst, doe){ if (Math.abs(d) >= GRENS) uit.push({ soort: soort, d: Math.round(d * 100) / 100, tekst: tekst, doe: ik ? doe : '' }); }
    var dk = A.kw - B.kw;
    erbij('kwaliteit', dk * EFFECT.kw, 'Kwaliteit van de basiself: <b>' + kom(A.kw) + ' tegen ' + kom(B.kw) + '</b>.', dk < 0 ? 'Train de linie die het laagst scoort, of zoek een betere speler op de markt.' : 'Blijf trainen, dan houden jullie die voorsprong.');
    var df = A.fit - B.fit;
    erbij('fit', df * EFFECT.fit, 'Fitheid bij de aftrap: <b>' + Math.round(A.fit) + ' tegen ' + Math.round(B.fit) + '</b>.', df < 0 ? 'Laat de moeste spelers een wedstrijd rusten, of kies een lagere druk.' : 'Wissel ook de komende weken op tijd, dan blijft de ploeg fris.');
    var tv = thuisV(w);
    erbij('thuis', (k ? -1 : 1) * tv * EFFECT.tv, (k ? nm[0] + ' speelde' : Wij + (ww ? ' speelden' : ' speelde')) + ' thuis: <b>' + Math.round(tv * 100) + '% sterker</b>.', k ? 'Een uitwedstrijd is altijd lastiger. Een aparte tactiek voor uitwedstrijden kan helpen.' : 'Een groter stadion geeft thuis nog meer voordeel.');
    /* rood: hoe lang een ploeg met een man minder stond */
    var eind = sim.verlengd ? 120 : 90, rood = [0, 1].map(function(z){ return (sim.momenten || []).filter(function(x){ return x.s === 'rood' && x.k === z; }); });
    var duur = rood.map(function(l){ return l.reduce(function(a, x){ return a + Math.max(0, eind - x.m); }, 0); }), dr = (duur[o] - duur[k]) * EFFECT.rood;
    if (rood[0].length + rood[1].length){
      var rk = dr < 0 ? k : o, rn = 11 - rood[rk].length;
      erbij('rood', dr, (rk === k ? Wij + (ww ? ' speelden' : ' speelde') : zij + ' speelde') + ' vanaf <b>minuut ' + rood[rk][0].m + '</b> met ' + ({ 10: 'tien', 9: 'negen', 8: 'acht', 7: 'zeven' }[rn] || rn) + '.', rk === k ? 'Kies bij Tackelen voor Voorzichtig: dan krijg je minder kaarten.' : 'Een lagere druk of voorzichtig tackelen houdt jullie zelf met elf.');
    }
    /* (v817) opstelling tegen opstelling, vanaf motorversie 11 */
    var vt = (sim.motor.v || 4) >= 11 && sim.formatie ? C.vormTegen(sim.formatie[k], sim.formatie[o]) : 0;
    if (vt) erbij('opstelling', vt * EFFECT.vorm, 'Opstelling: ' + wij + (ww ? ' stonden' : ' stond') + ' met ' + esc(sim.formatie[k]) + ' <b>' + (vt > 0 ? 'sterk' : 'zwak') + '</b> tegen de ' + esc(sim.formatie[o]) + ' van ' + zij + '.', vt < 0 ? 'Kijk in het tactiekboek welke opstelling hier sterk tegen is.' : 'Kijk ook de volgende keer eerst naar de opstelling van je tegenstander.');
    /* plan tegen plan: sinds motorversie 8 tellen de regels 'sterk tegen' */
    if ((sim.motor.v || 4) >= 8){
      var tk = [C.tactiek(sim.tactiek[0]), C.tactiek(sim.tactiek[1])], mv = sim.motor.v || 4, mijn = regelsVan(tk[k], tk[o], mv), hun = regelsVan(tk[o], tk[k], mv), som = function(l){ return l.reduce(function(a, x){ return a + x[1]; }, 0); }, dp = som(mijn) - som(hun);
      if (mijn.length + hun.length){
        var beste = mijn.map(function(x){ return [x, x[1], k]; }).concat(hun.map(function(x){ return [x, -x[1], o]; })).filter(function(x){ return x[1] * dp > 0; }).sort(function(a, b){ return Math.abs(b[1]) - Math.abs(a[1]); })[0];
        if (beste) erbij('plan', dp, 'Plan tegen plan: ' + (beste[2] === k ? wij : zij) + (beste[0][1] > 0 ? (beste[2] === k && ww ? ' vonden' : ' vond') + ' ruimte' : (beste[2] === k && ww ? ' liepen' : ' liep') + ' vast') + ' <b>' + beste[0][0] + '</b>.', dp < 0 ? 'Kijk bij Opstelling wat sterk is tegen het plan van je volgende tegenstander.' : 'Bewaar deze tactiek voor een tegenstander die net zo speelt.');
      }
    }
    var dv = (B.verlies - A.verlies) * EFFECT.plek;
    if (A.scheef !== B.scheef){
      var sk = dv < 0 ? A.scheef : B.scheef;
      if (sk) erbij('plek', dv, (dv < 0 ? 'Bij ' + wij : 'Bij ' + zij) + ' stond' + (sk === 1 ? '' : 'en') + ' <b>' + sk + (sk === 1 ? ' speler' : ' spelers') + '</b> niet op de eigen plek.', dv < 0 ? 'Kies bij Opstelling voor Beste elf: dan staat iedereen in zijn eigen linie.' : 'Houd jullie eigen spelers ook in hun eigen linie.');
    }
    var pt = (A.tr / B.tr - 1) + (trainApart(w, k) - trainApart(w, o)) / (70 * EFFECT.kw);
    erbij('training', pt * 70 * EFFECT.kw, 'Training: ' + wij + (ww ? ' waren' : ' was') + ' daardoor <b>' + Math.max(1, Math.round(Math.abs(pt) * 100)) + '% ' + (pt < 0 ? 'zwakker' : 'sterker') + '</b> dan ' + zij + '.', pt < 0 ? 'Zet bij Team, Bouwen altijd een training aan, het liefst voor je zwakste linie.' : 'Houd de training bezig, dan blijft dat zo.');
    var pv = (((sim.vorm || [])[k] || 1) / ((sim.vorm || [])[o] || 1) - 1);
    erbij('vorm', pv * 70 * EFFECT.kw, 'Vorm door de laatste uitslagen: <b>' + Math.max(1, Math.round(Math.abs(pv) * 100)) + '% ' + (pv < 0 ? 'zwakker' : 'sterker') + '</b> dan ' + zij + '.', pv < 0 ? 'Elke zege helpt de vorm weer omhoog.' : 'Win de volgende ook, dan blijft de vorm goed.');
    return uit.sort(function(a, b){ return Math.abs(b.d) - Math.abs(a.d); });
  }
  /* over wie het gaat: je eigen club, anders de winnaar (ook na strafschoppen), anders de thuisclub. En hoe het voor ploeg k afliep: 1, 0 of -1 */
  function kant(w, e){ var s = w.sim.score, p = w.sim.pens || [0, 0]; return e === 0 || e === 1 ? e : (s[1] - s[0] || p[1] - p[0]) > 0 ? 1 : 0; }
  function afloop(w, k){ var s = w.sim.score, p = w.sim.pens || [0, 0]; return Math.sign(s[k] - s[1 - k] || p[k] - p[1 - k]); }
  /* de kansen in een regel (de genoemde club staat voorop, ook in de cijfers), en een regel over geluk als de uitslag er tegenin ging */
  function kansRegel(w, k, ik){
    var sim = w.sim, s = sim.score, x = sim.xg, d = x[k] - x[1 - k], u = Math.sign(s[k] - s[1 - k]), ander = esc(w[k ? 'thuis' : 'uit'].naam), Wij = ik ? 'Jullie' : esc(w[k ? 'uit' : 'thuis'].naam);
    var gelijk = Math.abs(d) < 0.35;
    function cijfers(q){ return kom(x[q]) + ' tegen ' + kom(x[1 - q]) + ' verwachte goals'; }
    var a = gelijk ? 'De kansen waren ongeveer even groot: ' + kom(x[k]) + ' verwachte goals voor ' + (ik ? 'jullie' : Wij) + ' en ' + kom(x[1 - k]) + ' voor ' + ander + '.' : d > 0 ? Wij + (ik ? ' kregen' : ' kreeg') + ' de beste kansen: ' + cijfers(k) + '.' : ander + ' kreeg de beste kansen: ' + cijfers(1 - k) + '.';
    var b = '';
    if (gelijk && Math.abs(s[k] - s[1 - k]) >= 2) b = 'Toch was het verschil ' + Math.abs(s[k] - s[1 - k]) + ' goals. Geluk bij het afronden speelde dus mee.';
    else if (!gelijk && d > 0 && u < 0) b = 'De uitslag ging tegen de kansen in: ' + (ik ? 'deze keer zat het niet mee' : 'geluk speelde mee') + '. Met zulke kansen win je vaker dan je verliest.';
    else if (!gelijk && d < 0 && u > 0) b = 'De uitslag ging tegen de kansen in: ' + (ik ? 'jullie hadden ook wat geluk' : Wij + ' had ook wat geluk') + '. Dat hoort bij voetbal.';
    else if (Math.abs(d) >= 0.8 && u === 0) b = 'Met dit verschil in kansen is een gelijkspel bijzonder. Geluk speelde dus mee.';
    return [a, b];
  }
  /* de drie grootste oorzaken. Na een zege eerst wat meehielp, na een nederlaag eerst wat tegenhield; past geen van de drie bij de uitslag
     en is er wel zo een, dan neemt die de plek van de kleinste */
  function kiesDrie(l, af){
    var past = function(x){ return x.d * af > 0; }, uit = l.slice(0, 3); if (!af) return uit;
    if (!uit.some(past)){ var p = l.filter(past)[0]; if (p) uit[uit.length - 1] = p; }
    return uit.filter(past).concat(uit.filter(function(x){ return !past(x); }));
  }
  /* o.eigen: 0 of 1 als je eigen club speelde, anders -1. Dan gaat het over de winnaar, of bij gelijk over de thuisclub. */
  function waarom(w, o){
    if (!kanUitleg(w)) return '';
    var e = o && o.eigen != null ? o.eigen : -1, ik = e === 0 || e === 1, k = kant(w, e), af = afloop(w, k), lijst = kiesDrie(oorzaken(w, k, ik), af), kr = kansRegel(w, k, ik), naam = esc(w[k ? 'uit' : 'thuis'].naam);
    return '<div class="cb-kaart cb-waarom cu-waarom"><h3>Waarom deze uitslag?</h3>' +
      '<p class="cb-tipregel cu-kans"><b>' + kr[0] + '</b>' + (kr[1] ? ' ' + kr[1] : '') + '</p>' +
      (lijst.length ? '<ol class="cu-oorzaken">' + lijst.map(function(x){
        return '<li class="' + (x.d > 0 ? 'mee' : 'tegen') + '"><span class="cu-kop"><i>' + (x.d > 0 ? (ik ? 'Dit hielp mee' : 'Dit hielp ' + naam) : (af > 0 ? 'Dit maakte het lastiger' + (ik ? '' : ' voor ' + naam) : ik ? 'Dit hield jullie tegen' : 'Dit hield ' + naam + ' tegen')) + '</i><small>ongeveer ' + kom(Math.max(0.1, Math.abs(x.d))) + ' goal</small></span><span class="cu-tekst">' + x.tekst + '</span>' + (x.doe ? '<span class="cu-doe">' + x.doe + '</span>' : '') + '</li>'; }).join('') + '</ol>'
        : '<p class="cu-los">De ploegen waren aan elkaar gewaagd: niemand had vooraf een duidelijk voordeel.</p>') +
      '<p class="cu-noot">Verwachte goals: zoveel goals maak je gemiddeld met deze kansen.' + (lijst.length ? ' Achter een oorzaak staat hoeveel goals zoiets gemiddeld scheelt.' : '') + '</p>' +
      '<div class="cu-nog" hidden></div></div>';
  }

  /* ---------- 2. speel hem nog 20 keer ----------
     Een Web Worker (clubbaas-nogeens.js) speelt steeds een wedstrijd. Eerst rekent hij de echte wedstrijd na: komt daar niet de
     bewaarde uitslag uit, dan blijft de knop weg. De zaden volgen uit het echte zaad: nog een keer kijken geeft dezelfde twintig. */
  var N = 20, UIT = {}, loopt = null;
  function sleutelVan(w){ return w.sim.motor.zaad + ':' + w.sim.motor.v + ':' + w.sim.score.join('-'); }
  function invoer(w, zaad){ var s = w.sim, m = s.motor; return { formatie: s.formatie, tk: s.tactiek, zaad: zaad, elf: s.elf, bank: s.bank || [[], []], ploeg: m.ploeg || null, verlenging: !!m.verl, v: m.v }; }
  function zadenVan(z){ var uit = [], i = 0; while (uit.length < N){ var h = C.hash('nogeens:' + z + ':' + i++); if (h !== z && uit.indexOf(h) < 0) uit.push(h); } return uit; }
  function zichtbaar(el){ return !!(el && el.isConnected && el.getClientRects().length); }
  function stop(){ if (!loopt) return; clearInterval(loopt.wacht); try { loopt.wk.terminate(); } catch (e){} var l = loopt; loopt = null; if (l.opStop) l.opStop(); }
  function werker(vak, opStop){
    stop();
    var wk; try { wk = new Worker(MAP + 'clubbaas-nogeens.js'); } catch (e){ return null; }
    loopt = { wk: wk, opStop: opStop };
    /* weg van dit scherm: meteen stoppen, ook midden in een wedstrijd */
    loopt.wacht = setInterval(function(){ if (!zichtbaar(vak.parentNode)) stop(); }, 400);
    return wk;
  }
  /* was dit toeval? Een duidelijk antwoord op de twintig keer. u: hoe het echt afliep voor ploeg k (w, g of v), t: de telling, wij en zij: de namen.
     Hoogstens 7 van de 20 keer dezelfde afloop is geluk of pech; vanaf 12 keer is een ploeg duidelijk de sterkste. Na een gelijkspel
     zegt het alleen iets over de ploegen, en 'meestal' pas boven de helft. Zo spreekt het de regel over de kansen niet tegen: die gaat over
     deze ene wedstrijd en zegt daar al of er geluk bij was */
  function antwoord(u, t, ik, wij, zij){
    var n = t.w + t.g + t.v, van = ' van de ' + n + ' keer', keer = function(x){ return x ? '<b>' + x + '</b>' : 'geen enkele'; }, je = ik ? 'je' : wij, Je = ik ? 'Je' : wij, sterkst = 'de sterkste ploeg', a, b, rest;
    if (u === 'g'){
      a = t.g ? 'Het werd <b>' + t.g + '</b>' + van + ' gelijk.' : 'Het werd geen enkele keer opnieuw gelijk.';
      var meer = Math.max(t.w, t.v), min = Math.min(t.w, t.v), wie = t.w > t.v ? je : zij, ander = t.w > t.v ? zij : ik ? 'jij' : wij;
      b = meer - min < 6 ? 'Over ' + n + ' keer waren de ploegen ongeveer even sterk.' : (meer * 2 > n ? 'Meestal won ' + wie + '.' : (wie === 'je' ? 'Je' : wie) + ' won vaker dan ' + ander + '.') + ' ' + (wie === 'je' ? 'Jullie waren' : wie + ' was') + ' dus sterker dan deze uitslag laat zien.';
      rest = [[t.w, ik ? 'gewonnen' : 'winst voor ' + wij], [t.v, ik ? 'verloren' : 'winst voor ' + zij]];
    } else {
      var win = u === 'w', c = win ? t.w : t.v;
      a = Je + (win ? ' won ' : ' verloor ') + keer(c) + van + '.';
      b = c >= 12 ? 'Het was dus niet alleen ' + (win ? 'geluk' : 'pech') + ': ' + (win ? (ik ? 'jullie waren ' : wij + ' was ') : zij + ' was ') + sterkst + '.'
        : c <= 7 ? Je + ' had dus ' + (c <= 3 ? 'veel ' : 'ook wat ') + (win ? 'geluk' : 'pech') + '.' : 'Het had dus ook anders kunnen lopen: ' + (win ? 'geluk' : 'pech') + ' speelde een beetje mee.';
      rest = [[win ? 0 : t.w, 'gewonnen'], [t.g, 'gelijk'], [win ? t.v : 0, 'verloren']];
    }
    rest = rest.filter(function(x){ return x[0]; }).map(function(x){ return x[0] + ' keer ' + x[1]; });
    return a + ' <b class="cu-antwoord">' + b + '</b>' + (rest.length ? ' Verder: ' + rest.join(' en ') + '.' : '');
  }
  function koppel(basis, w, eigen){
    var vak = (basis || document).querySelector('.cu-nog');
    if (!vak || !w || !w.sim || !w.sim.motor || !g.Worker) return;
    var st = UIT[sleutelVan(w)] = UIT[sleutelVan(w)] || { klopt: null, l: [] };
    function klaarZetten(){
      if (st.klopt === false) return;
      if (st.klopt){ teken(); return; }
      /* eerst de proef met het echte zaad */
      var wk = werker(vak, null); if (!wk) return;
      wk.onmessage = function(e){ var s = e.data && e.data.s; st.klopt = !!s && s[0] === w.sim.score[0] && s[1] === w.sim.score[1]; stop(); if (st.klopt && vak.isConnected) teken(); };
      wk.onerror = function(){ stop(); };
      wk.postMessage({ nr: -1, inv: invoer(w, w.sim.motor.zaad) });
    }
    /* pas als het paneel echt in beeld is: het zit dicht tot je de wedstrijd gezien hebt en kost dan ook niets */
    var kaart = vak.parentNode;
    if (g.IntersectionObserver){ var io = new IntersectionObserver(function(l){ if (l.some(function(x){ return x.isIntersecting; })){ io.disconnect(); klaarZetten(); } }); io.observe(kaart); } else klaarZetten();
    var k = kant(w, eigen), ik = eigen === 0 || eigen === 1, nm = [esc(w.thuis.naam), esc(w.uit.naam)];
    function soort(s){ return s[k] > s[1 - k] ? 'w' : s[k] < s[1 - k] ? 'v' : 'g'; }
    var WOORD = { w: 'gewonnen', g: 'gelijk', v: 'verloren' };
    function blok(s){ if (!s) return '<li class="leeg" aria-hidden="true"></li>'; var u = soort(s); return '<li class="' + u + '" aria-label="' + WOORD[u] + ' met ' + s[k] + '-' + s[1 - k] + '"><b>' + u.toUpperCase() + '</b><small>' + s[k] + '-' + s[1 - k] + '</small></li>'; }
    /* de blokken liggen op volgorde van winst, gelijk en verlies; st.l blijft op volgorde van spelen, want het nummer kiest het zaad */
    function rang(s){ return 'wgv'.indexOf(soort(s)); }
    function opRij(){ return st.l.slice().sort(function(a, b){ return rang(a) - rang(b); }); }
    function zin(){ var t = { w: 0, g: 0, v: 0 }; st.l.forEach(function(s){ t[soort(s)]++; }); return antwoord(soort(w.sim.score), t, ik, nm[k], nm[1 - k]); }
    function teken(bezig){
      var n = st.l.length, klaar = n >= N, blokken = [], rij = opRij(); for (var i = 0; i < N; i++) blokken.push(blok(rij[i]));
      vak.hidden = false;
      vak.innerHTML = (n || bezig ? '<ol class="cu-blokken" aria-label="Elke keer opnieuw gespeeld">' + blokken.join('') + '</ol>' : '<p class="cu-los">Was dit toeval? Speel dezelfde wedstrijd nog 20 keer, met dezelfde opstellingen en plannen.</p>') +
        '<p class="cu-slot" role="status">' + (klaar ? zin() + ' De echte uitslag blijft staan: ' + nm[0] + ' tegen ' + nm[1] + ' <b>' + w.sim.score[0] + '-' + w.sim.score[1] + '</b>.' + (k ? ' In de blokjes staan ' + (ik ? 'jullie goals' : 'de goals van ' + nm[k]) + ' voorop.' : '') + (w.sim.pens ? ' Strafschoppen tellen hier niet mee.' : '') : bezig ? 'Bezig. De echte uitslag blijft staan.' : n ? 'Gestopt na ' + n + ' keer.' + ' De echte uitslag blijft staan.' : '') + '</p>' +
        (klaar ? '' : '<button type="button" class="cb-knop ' + (bezig ? 'cb-rand' : 'cb-blauw') + ' cb-smal" data-cunog="' + (bezig ? 'stop' : 'start') + '">' + (bezig ? 'Stoppen' : n ? 'Speel verder' : 'Speel hem nog 20 keer') + '</button>');
    }
    function start(){
      var zaden = zadenVan(w.sim.motor.zaad), wk = werker(vak, function(){ if (vak.isConnected) teken(); }); if (!wk) return;
      teken(true); focus();
      wk.onerror = function(){ stop(); };
      wk.onmessage = function(e){
        if (!loopt || loopt.wk !== wk) return;
        if (!e.data || !e.data.s){ stop(); return; }
        var s = e.data.s, i = st.l.filter(function(x){ return rang(x) <= rang(s); }).length; st.l.push(s);
        var li = vak.querySelectorAll('.cu-blokken li'); if (li[i]){ li[i].insertAdjacentHTML('beforebegin', blok(s)); li[li.length - 1].remove(); }
        if (st.l.length >= N){ stop(); return; }
        wk.postMessage({ nr: st.l.length, inv: invoer(w, zaden[st.l.length]) });
      };
      wk.postMessage({ nr: st.l.length, inv: invoer(w, zaden[st.l.length]) });
    }
    function focus(){ var b = vak.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
    vak.addEventListener('click', function(e){
      var b = e.target.closest('[data-cunog]'); if (!b) return;
      if (b.getAttribute('data-cunog') === 'start') start(); else { stop(); focus(); }
    });
  }
  if (g.addEventListener) g.addEventListener('pagehide', stop);

  /* ---------- 3. fitheid vooruit ----------
     Dezelfde regels als de server: C.fitNu voor het herstel en de kosten van een wedstrijd uit speelMotor (moeKost). Wie gewisseld
     wordt betaalt toch de volle prijs, dus de elf die begint betaalt altijd alles. */
  function moeKost(tk, geheim, stukken){ return C.wedMoe(tk, stukken, 90, geheim); }
  /* (2.3) moeheid per gespeelde minuut: wat de wedstrijd zeker kost (een wijziging die altijd in de rust gebeurt telt mee), en wat hij hoogstens
     kost als een voorwaarde uitkomt: omschakelen in de rust bij voor, gelijk of achter, en plan B na een uur */
  function moeRuim(tk, o){
    var t = C.tactiek(tk), ru = o.rust, na = ru && ru.tk ? Object.assign({}, t, ru.tk) : null, zeker = na && ru.als === 'altijd' ? [{ m: 46, tk: na }] : [], kost = moeKost(t, o.geheim, zeker), meest = kost;
    if (na && ru.als !== 'altijd') meest = Math.max(meest, moeKost(t, o.geheim, [{ m: 46, tk: na }]));
    if (t.planB === 'aanvallen' || t.planB === 'beide') (na ? [t, na] : [t]).forEach(function(x, i){
      if (!i && zeker.length) return;
      meest = Math.max(meest, moeKost(t, o.geheim, (i ? [{ m: 46, tk: na }] : []).concat([{ m: 60, tk: Object.assign({}, x, { stijl: 'aanvallend', tempo: 'snel' }) }])));
    });
    return { kost: kost, extra: meest - kost };
  }
  function herstelVan(s, o){ return s.herst || (o.medisch ? R.medischHerstel[o.medisch] : 0) || 1; }
  function alsNu(s, o){ return { fit: s.fit, fitT: s.fitT || o.nu, herst: herstelVan(s, o) }; }
  /* spelers: de selectie. elf: elf id's. wedstrijden: tijdstippen, of { t, uit: true }. o: { nu, medisch, geheim, tactiekUit, perMinuut, rust }.
     perMinuut: vanaf seizoen 2 telt elke tactiek voor de minuten dat hij gespeeld is. rust: { als, tk }, wat er in de rust verandert.
     Op de pagina is s.fit de fitheid van nu (geen fitT); op de server die van fitT. Geeft per wedstrijd { t, gem, moe, per, extra }. */
  function fitVooruit(spelers, elf, tactiek, wedstrijden, o){
    o = Object.assign({ nu: Date.now() }, o || {});
    var per = {}; (spelers || []).forEach(function(s){ if (elf.indexOf(s.id) >= 0) per[s.id] = alsNu(s, o); });
    var ids = Object.keys(per);
    return (wedstrijden || []).slice(0, 3).map(function(x){
      var t = typeof x === 'number' ? x : x.t, nu = {}, tkW = x.uit && o.tactiekUit ? o.tactiekUit : tactiek, mr = o.perMinuut ? moeRuim(tkW, o) : { kost: moeKost(tkW, o.geheim), extra: 0 }, kost = mr.kost;
      ids.forEach(function(id){ var s = per[id], f = C.fitNu(s, t); nu[id] = f; s.fit = Math.max(0, f - kost); s.fitT = t; });
      return { t: t, gem: Math.round(gem(ids.map(function(id){ return nu[id]; }))), moe: ids.filter(function(id){ return nu[id] < 70; }).length, per: nu, extra: mr.extra };
    });
  }
  function kanSpelen(s, t){ return !s.geschorst && !((s.blessure || 0) > t) && !((s.academie || 0) > t); }
  /* de drie moeste basisspelers bij de eerstvolgende wedstrijd ruilen voor de beste frisse speler die in dezelfde linie hoort.
     Alleen als de ander minstens tien punten fitter is. o als bij fitVooruit, met formatie erbij. Verandert niets: geeft
     { elf: nieuwe id's, wissels: [{ i, uit, in, fitUit, fitIn }] }. */
  function restVoorstel(spelers, elf, tactiek, wedstrijden, o){
    o = Object.assign({ nu: Date.now(), formatie: '4-3-3', aantal: 3 }, o || {});
    var x = (wedstrijden || [])[0], t = x == null ? o.nu : typeof x === 'number' ? x : x.t, pl = C.plekken(o.formatie), nieuw = elf.slice(), wissels = [];
    var opId = {}; (spelers || []).forEach(function(s){ opId[s.id] = s; });
    var fit = function(s){ return C.fitNu(alsNu(s, o), t); }, kracht = function(s){ return s.kw * (0.7 + 0.3 * fit(s) / 100); };
    var moe = elf.map(function(id, i){ return { i: i, s: opId[id] }; }).filter(function(q){ return q.s && fit(q.s) < 90; }).sort(function(a, b){ return fit(a.s) - fit(b.s) || a.i - b.i; }).slice(0, o.aantal);
    moe.forEach(function(q){
      var p = pl[q.i], f = fit(q.s);
      var k = (spelers || []).filter(function(s){ return nieuw.indexOf(s.id) < 0 && elf.indexOf(s.id) < 0 && kanSpelen(s, t) && p && C.pasBij(C.rolVan(s), p.rol, p.pos) >= 1 && fit(s) >= f + 10; }).sort(function(a, b){ return kracht(b) - kracht(a) || (a.id < b.id ? -1 : 1); })[0];
      if (!k) return;
      nieuw[q.i] = k.id; wissels.push({ i: q.i, uit: q.s, 'in': k, fitUit: f, fitIn: fit(k) });
    });
    return { elf: nieuw, wissels: wissels };
  }
  function dagKort(t){ try { return new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date(t)).replace(/\./g, ''); } catch (e){ return ''; } }
  function fitSoort(f){ return f >= 80 ? 'fris' : f >= 60 ? 'gaat' : 'moe'; }
  function fitStrook(lijst, rust){
    if (!lijst || !lijst.length) return '';
    var n = rust ? rust.wissels.length : 0, som = function(l){ return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1]; }, kort = function(s){ return esc(String(s.naam).split(' ').slice(1).join(' ') || s.naam); };
    return '<section class="cu-fit" aria-label="Fitheid vooruit"><div class="cu-fitkop"><b>Fitheid vooruit</b><span>als deze elf steeds begint</span></div><ol>' + lijst.map(function(x){
      return '<li class="' + fitSoort(x.gem) + '"><span>' + dagKort(x.t) + '</span><b>' + x.gem + '%</b><i aria-hidden="true"><u style="width:' + x.gem + '%"></u></i>' + (x.moe ? '<small>' + x.moe + (x.moe === 1 ? ' speler moe' : ' spelers moe') + '</small>' : '<small>niemand moe</small>') + '</li>'; }).join('') + '</ol>' +
      (lijst[0].extra >= 3 ? '<p class="cb-klein" style="margin:6px 0 0">Schakel je tijdens de wedstrijd om, dan kan die wedstrijd tot ' + lijst[0].extra + ' punten fitheid extra kosten.</p>' : '') +
      (n ? '<div class="cu-rust"><button type="button" class="cb-knop cb-oker cb-smal" data-curust="1">Laat de moeste ' + ({ 1: 'speler', 2: 'twee', 3: 'drie' }[n] || n) + ' rusten</button><span>' + som(rust.wissels.map(function(q){ return kort(q['in']) + ' voor ' + kort(q.uit); })) + '</span></div>' : '') + '</section>';
  }

  /* ---------- 4. de eregalerij ----------
     d: het antwoord van /eregalerij (erelijstUit op de server). o: { tenue: { KEE: kit, ... } of een kit, verstop: html } */
  var MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  function dag(t){ var d = new Date(t); return d.getUTCDate() + ' ' + MND[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  function gezicht(naam, maat, pos, o){
    var kit = o && (typeof o.tenue === 'function' ? o.tenue(naam, pos) : o.tenue);
    return '<span class="cb-gz" style="--ring:' + (C.POSKLEUR[pos] || '#83A5F2') + '">' + (g.AVATAR ? (kit ? C.gezichtTenue(naam, maat, kit, true) : g.AVATAR.svg(naam, maat)) : '') + '</span>';
  }
  function achternaam(n){ return String(n).split(' ').slice(1).join(' ') || n; }
  function tel(n, een, meer){ return n + ' ' + (n === 1 ? een : meer); }
  function eregalerij(d, o){
    o = o || {};
    var kop = '<section class="cb-kaart cu-ere" aria-label="Je elf aller tijden"><div class="cb-rij"><h2>Je elf aller tijden</h2>' + (d && d.formatie ? '<span class="cb-klein">' + esc(d.formatie) + ', vanaf ' + tel(d.min, 'wedstrijd', 'wedstrijden') + '</span>' : '') + '</div>';
    if (o.verstop) return kop + o.verstop + '</section>';
    var elf = (d && d.elf) || [], er = elf.filter(Boolean);
    if (!d || (!d.klaar && !er.length)) return kop + '<p class="cu-los">De wedstrijden van je club worden nu geteld. Kijk over een paar minuten nog eens.</p></section>';
    if (!er.length) return kop + '<p class="cu-los">Hier komt je beste elf. Een speler doet mee als hij ' + d.min + ' wedstrijden voor je club heeft gespeeld.</p></section>';
    var pl = C.plekken(d.formatie);
    var veld = '<div class="cu-veld" aria-hidden="true"><svg class="lig" viewBox="0 0 105 68" preserveAspectRatio="none"><path d="M52.5 0V68M0 13.8H16.5V54.2H0M105 13.8H88.5V54.2H105M0 24.8H5.5V43.2H0M105 24.8H99.5V43.2H105"/><ellipse cx="52.5" cy="34" rx="9.15" ry="9.15"/></svg><svg class="sta" viewBox="0 0 68 105" preserveAspectRatio="none"><path d="M0 52.5H68M13.8 0V16.5H54.2V0M13.8 105V88.5H54.2V105M24.8 0V5.5H43.2V0M24.8 105V99.5H43.2V105"/><ellipse cx="34" cy="52.5" rx="9.15" ry="9.15"/></svg>' +
      elf.map(function(s, i){
        var p = pl[i], x = 7 + (p.x - 6) * 1.27, plek = '--x:' + x.toFixed(1) + '%;--y:' + p.y + '%;--ox:' + (96.6 - x * 0.93).toFixed(1) + '%;--oy:' + (50 + (p.y - 50) * 1.25).toFixed(1) + '%';
        return s ? '<span class="cu-man' + (s.tot ? ' oud' : '') + '" style="' + plek + '">' + gezicht(s.naam, 44, s.pos, o) + '<b>' + esc(achternaam(s.naam)) + '</b><small><u>' + s.w + ' wed</u><u>' + tel(s.g, 'goal', 'goals') + '</u></small></span>' : '<span class="cu-man vrij" style="' + plek + '"><i></i><b>nog vrij</b></span>';
      }).join('') + '</div>';
    var REC = [['w', 'Meeste wedstrijden', 'wedstrijd', 'wedstrijden'], ['g', 'Meeste goals', 'goal', 'goals'], ['a', 'Meeste assists', 'assist', 'assists']];
    var recs = '<ul class="cu-records">' + REC.map(function(r){ var x = (d.records || {})[r[0]]; return x ? '<li>' + gezicht(x.naam, 36, x.pos, o) + '<span><small>' + r[1] + '</small><b>' + esc(x.naam) + '</b></span><em>' + tel(x.n, r[2], r[3]) + '</em></li>' : ''; }).join('') + '</ul>';
    /* de lijst zegt alles wat op het veld staat ook in woorden */
    var lijst = '<ol class="cu-lijst" aria-label="De elf spelers">' + elf.map(function(s, i){
      if (!s) return '<li class="vrij"><span class="cu-pos">' + pl[i].pos + '</span><span class="cu-wie"><b>Nog vrij</b><small>nog geen ' + C.POS[pl[i].pos].toLowerCase() + ' met ' + d.min + ' wedstrijden</small></span></li>';
      return '<li><abbr class="cu-pos" title="' + C.POS[s.pos] + '">' + s.pos + '</abbr><span class="cu-wie"><b>' + esc(s.naam) + '</b><small>' + (s.tot ? 'speelde bij ons tot ' + dag(s.tot) : 'sinds ' + dag(s.van) + (s.uit ? ', nu verhuurd' : '')) + '</small></span><span class="cu-cijf">' + tel(s.w, 'wedstrijd', 'wedstrijden') + '<br>' + tel(s.g, 'goal', 'goals') + ', ' + tel(s.a, 'assist', 'assists') + '</span><em title="Gemiddeld cijfer">' + (s.c ? kom(s.c) : '-') + '</em></li>'; }).join('') + '</ol>';
    return kop + (d.klaar ? '' : '<p class="cu-los">Nog niet alle wedstrijden zijn geteld. Deze elf kan straks veranderen.</p>') + '<div class="cu-erein">' + veld + recs + lijst + '</div>' +
      '<p class="cu-noot">Zo kiezen we: gemiddeld cijfer keer tien, plus een punt per wedstrijd (hoogstens twintig). Goals en assists zitten al in het cijfer.</p></section>';
  }

  /* (v817) waar je opstelling sterk en zwak tegen is, en wat dat zegt over de volgende tegenstander. De scout gaat voor hun laatste wedstrijd */
  function vormZij(club, tg){
    if (!tg || tg.vrij) return ''; var r = club.scoutRapport && club.scoutRapport.tegen === tg.naam ? club.scoutRapport : null, x = r && (r.items || []).filter(function(q){ return q.k === 'formatie'; })[0];
    var f = x ? x.w : tg.formatie; return C.FORMATIES[f] ? f : '';
  }
  function vormUitleg(club, f, tg){
    var S = C.SOORTEN, k = C.soortVan(f), zij = vormZij(club, tg), t = zij ? C.vormTegen(f, zij) : 0; if (!k) return '';
    return '<div class="cb-vormtegen"><span class="cb-sterkzwak"><span class="sterk"><b>Sterk tegen</b> ' + C.vormLijst(S[k].sterk, 'en') + '</span><span class="zwak"><b>Zwak tegen</b> ' + C.vormLijst(C.zwakVan(k), 'en') + '</span></span>' +
      (zij ? '<p>' + (club.scoutRapport && club.scoutRapport.tegen === tg.naam ? 'Volgens je scout spelen zij ' : 'Zij speelden vorige keer ') + '<b>' + esc(zij) + '</b>. ' + (t > 0 ? 'Daar sta je sterk tegen.' : t < 0 ? 'Daar sta je zwak tegen. Sterk daartegen is ' + C.vormLijst(C.zwakVan(C.soortVan(zij)), 'of') + '.' : 'Dat geeft geen voordeel en geen nadeel.') + '</p>' : '') + '</div>';
  }
  g.CBUITLEG = { vormUitleg: vormUitleg, waarom: waarom, oorzaken: oorzaken, kansRegel: kansRegel, kiesDrie: kiesDrie, antwoord: antwoord, kanUitleg: kanUitleg, koppel: koppel, stop: stop, invoer: invoer, zadenVan: zadenVan, EFFECT: EFFECT, REGEL: REGEL,
    fitVooruit: fitVooruit, restVoorstel: restVoorstel, fitStrook: fitStrook, moeKost: moeKost, eregalerij: eregalerij };
})(typeof window !== 'undefined' ? window : globalThis);
