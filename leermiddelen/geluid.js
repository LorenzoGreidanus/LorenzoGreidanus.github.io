/* Geluidseffecten voor Torenverdediging en Zwaardvechter, helemaal in code
   gemaakt met de Web Audio API: oscillatoren, een ruisbuffer, filters en
   omhullenden. Geen audiobestanden, geen bibliotheken, geen netwerk.

   Gebruik:
     GELUID.speel('kanon')                         een geluid afspelen
     GELUID.speel('munt', { volume: 0.5, toon: 1.2, pan: -0.3 })
                                                   volume 0..2 (1 is normaal), toon is een factor op de
                                                   toonhoogte, pan -1 (links) tot 1 (rechts)
     GELUID.aan()                                  true of false
     GELUID.zetAan(false)                          uit, en bewaard in localStorage 'lg-geluid'
     GELUID.volume(0.4)                            hoofdvolume 0..1 (standaard 0,6); zonder
                                                   getal krijg je het huidige volume terug
     GELUID.knop(document.querySelector('#geluid')) een bestaande <button> wordt een geluidsknop
     GELUID.namen()                                de lijst met geluidsnamen
     GELUID.stemmen()                              hoeveel geluiden er nu klinken

   Een onbekende naam doet niets. Zonder AudioContext doet alles niets.
   Elk geluid mag hooguit eens per 'afstand' ms (standaard 40) en er klinken
   hooguit 24 geluiden tegelijk; wat daarboven komt, wordt overgeslagen. Zo mag
   een spel bij elke tik van elke toren speel('kanon') roepen. */
(function(){
  'use strict';

  var SLEUTEL = 'lg-geluid';
  var MAX_STEMMEN = 24;
  var STANDAARD_AFSTAND = 40;
  var MAX_IN_WACHT = 4;      // zolang de context nog niet loopt: niet meer dan dit opsparen

  var ctx = null;            // de AudioContext, pas na de eerste klik of toets
  var bus = null;            // hier komen alle geluiden samen
  var rem = null;            // zachte compressor, tegen clippen
  var hoofd = null;          // hoofdvolume, ook voor aan en uit
  var ruisBuffer = null;     // witte ruis, één keer gemaakt
  var hoofdVolume = 0.6;
  var aanStaat = leesAan();
  var stemmen = [];          // geluiden die nu klinken
  var laatst = {};           // per naam: wanneer hij het laatst begon
  var knoppen = [];
  var GELUIDEN = {};

  /* ---------- bewaren ---------- */

  function leesAan(){
    try { return localStorage.getItem(SLEUTEL) !== 'uit'; } catch (e){ return true; }
  }
  function bewaarAan(){
    try { localStorage.setItem(SLEUTEL, aanStaat ? 'aan' : 'uit'); } catch (e){}
  }

  function nu(){
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }
  function tussen(x, laag, hoog){ return x < laag ? laag : (x > hoog ? hoog : x); }

  /* ---------- de context en de hoofdketen ---------- */

  // Keten: geluid -> bus -> compressor -> hoofdvolume -> luidsprekers.
  // Het hoofdvolume staat achter de compressor, zodat de compressor
  // hetzelfde doet bij elk volume.
  function maakContext(){
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e){ ctx = null; return null; }
    try {
      bus = ctx.createGain();
      bus.gain.value = 1.5;      // de geluiden zelf zijn zacht gemaakt; hier wat erbij
      rem = ctx.createDynamicsCompressor();
      rem.threshold.value = -14;
      rem.knee.value = 10;
      rem.ratio.value = 3;
      rem.attack.value = 0.004;
      rem.release.value = 0.2;
      hoofd = ctx.createGain();
      hoofd.gain.value = aanStaat ? hoofdVolume : 0;
      bus.connect(rem);
      rem.connect(hoofd);
      hoofd.connect(ctx.destination);
      ruisBuffer = maakRuis();
    } catch (e){ ctx = null; return null; }
    return ctx;
  }

  // Twee seconden witte ruis; elk ruisgeluid begint op een andere plek erin.
  function maakRuis(){
    var lengte = Math.floor(ctx.sampleRate * 2);
    var buf = ctx.createBuffer(1, lengte, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < lengte; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function hervat(){
    if (!ctx || ctx.state !== 'suspended' || !ctx.resume) return;
    try { var p = ctx.resume(); if (p && p.catch) p.catch(function(){}); } catch (e){}
  }

  // Eerste klik of toets: context maken. Daarna alleen nog hervatten als de
  // browser hem heeft stilgezet (bijvoorbeeld op een telefoon na een gesprek).
  function ontgrendel(){
    if (ctx && ctx.state === 'running') return;
    var nieuw = !ctx;
    if (!maakContext()) { stopLuisteren(); return; }
    hervat();
    if (nieuw) stilteSpelen();
  }
  function stopLuisteren(){
    document.removeEventListener('pointerdown', ontgrendel, true);
    document.removeEventListener('keydown', ontgrendel, true);
    document.removeEventListener('touchend', ontgrendel, true);
  }
  // Oudere iPhones luisteren pas na een echt afgespeeld geluid: één stil monster.
  function stilteSpelen(){
    try {
      var b = ctx.createBufferSource();
      b.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      b.connect(ctx.destination);
      b.onended = function(){ try { b.disconnect(); } catch (e){} };
      b.start(0);
    } catch (e){}
  }
  if (typeof document !== 'undefined' && document.addEventListener){
    document.addEventListener('pointerdown', ontgrendel, true);
    document.addEventListener('keydown', ontgrendel, true);
    document.addEventListener('touchend', ontgrendel, true);
  }

  /* ---------- een stem: één klinkend geluid ---------- */

  // Een stem houdt bij welke nodes er bij het geluid horen. Als de laatste
  // bron is afgelopen, worden ze allemaal losgekoppeld.
  function Stem(opties){
    var vol = opties.volume == null ? 1 : tussen(+opties.volume || 0, 0, 2);   // boven 1 is harder dan normaal
    this.k = opties.toon == null ? 1 : tussen(+opties.toon || 1, 0.25, 4);
    this.t = ctx.currentTime + 0.01;
    this.eind = this.t;
    this.nodes = [];
    this.bronnen = 0;
    this.weg = false;
    this.uit = ctx.createGain();
    this.uit.gain.value = vol;
    this.nodes.push(this.uit);
    var pan = opties.pan == null ? 0 : tussen(+opties.pan || 0, -1, 1);
    if (pan && ctx.createStereoPanner){
      var p = ctx.createStereoPanner();
      p.pan.value = pan;
      this.uit.connect(p);
      p.connect(bus);
      this.nodes.push(p);
    } else {
      this.uit.connect(bus);
    }
  }

  // Een bron (oscillator of ruis) laten starten en stoppen, en tellen.
  Stem.prototype.bron = function(src, begin, einde, plek){
    var s = this;
    s.bronnen++;
    s.nodes.push(src);
    src.onended = function(){
      s.bronnen--;
      if (s.bronnen <= 0) s.ruimOp();
    };
    if (plek) src.start(begin, plek); else src.start(begin);
    src.stop(einde);
    if (einde > s.eind) s.eind = einde;
  };

  Stem.prototype.ruimOp = function(){
    if (this.weg) return;
    this.weg = true;
    for (var i = 0; i < this.nodes.length; i++){
      try { this.nodes[i].onended = null; } catch (e){}
      try { this.nodes[i].disconnect(); } catch (e){}
    }
    this.nodes = [];
    var j = stemmen.indexOf(this);
    if (j >= 0) stemmen.splice(j, 1);
  };

  // Snel op, even vasthouden, dan rustig weg (exponentieel klinkt natuurlijk).
  function omhul(param, t, aanzet, piek, houd, einde){
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(piek, t + aanzet);
    if (houd > 0) param.setValueAtTime(piek, t + aanzet + houd);
    param.exponentialRampToValueAtTime(0.0001, einde);
  }

  // Filter met eventueel een sweep: { type, f, naar, q, glij }.
  Stem.prototype.filter = function(o, t, duur){
    var f = ctx.createBiquadFilter();
    var max = ctx.sampleRate * 0.45;
    f.type = o.type || 'lowpass';
    f.Q.value = o.q == null ? 0.8 : o.q;
    f.frequency.setValueAtTime(tussen(o.f * this.k, 20, max), t);
    if (o.naar) f.frequency.exponentialRampToValueAtTime(tussen(o.naar * this.k, 20, max), t + (o.glij || duur));
    this.nodes.push(f);
    return f;
  };

  // Een toon. o: { vorm, f, naar, glij, t, duur, vol, aanzet, houd, filter, vib }
  // vib is een trilling op de toonhoogte: { f, diepte, vorm }.
  Stem.prototype.toon = function(o){
    var t = this.t + (o.t || 0);
    var duur = o.duur || 0.2;
    var aanzet = o.aanzet == null ? 0.005 : o.aanzet;
    var osc = ctx.createOscillator();
    osc.type = o.vorm || 'sine';
    osc.frequency.setValueAtTime(o.f * this.k, t);
    if (o.naar) osc.frequency.exponentialRampToValueAtTime(o.naar * this.k, t + (o.glij || duur));
    var g = ctx.createGain();
    omhul(g.gain, t, aanzet, o.vol == null ? 0.2 : o.vol, o.houd || 0, t + duur);
    this.nodes.push(g);
    if (o.filter){
      var f = this.filter(o.filter, t, duur);
      osc.connect(f); f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(this.uit);
    if (o.vib){
      var lfo = ctx.createOscillator();
      var diep = ctx.createGain();
      lfo.type = o.vib.vorm || 'sine';
      lfo.frequency.value = o.vib.f;
      diep.gain.value = o.vib.diepte * this.k;
      lfo.connect(diep); diep.connect(osc.frequency);
      this.nodes.push(diep);
      this.bron(lfo, t, t + duur + 0.02);
    }
    this.bron(osc, t, t + duur + 0.02);
  };

  // Ruis door een filter. o: { t, duur, vol, aanzet, houd, type, f, naar, glij, q }
  Stem.prototype.ruis = function(o){
    var t = this.t + (o.t || 0);
    var duur = o.duur || 0.2;
    var src = ctx.createBufferSource();
    src.buffer = ruisBuffer;
    src.loop = true;
    var g = ctx.createGain();
    omhul(g.gain, t, o.aanzet == null ? 0.003 : o.aanzet, o.vol == null ? 0.2 : o.vol, o.houd || 0, t + duur);
    var f = this.filter({ type: o.type || 'lowpass', f: o.f || 1000, naar: o.naar, glij: o.glij, q: o.q }, t, duur);
    src.connect(f); f.connect(g); g.connect(this.uit);
    this.nodes.push(g);
    // Op een toevallige plek in de buffer beginnen: zo klinkt niet elke plof gelijk.
    this.bron(src, t, t + duur + 0.02, Math.random() * 1.5);
  };

  /* ---------- afspelen ---------- */

  function speel(naam, opties){
    var g = Object.prototype.hasOwnProperty.call(GELUIDEN, naam) ? GELUIDEN[naam] : null;
    if (!g || !aanStaat || !ctx) return;
    if (ctx.state === 'closed') return;
    hervat();
    if (ctx.state !== 'running' && stemmen.length >= MAX_IN_WACHT) return;
    var tijd = nu();
    if (laatst[naam] != null && tijd - laatst[naam] < g.afstand) return;
    if (stemmen.length >= MAX_STEMMEN) return;
    laatst[naam] = tijd;
    var s = null;
    try {
      s = new Stem(opties || {});
      stemmen.push(s);
      g.maak(s);
      if (!s.bronnen) { s.ruimOp(); return; }
      // Vangnet: mocht onended nooit komen, dan toch opruimen.
      var wacht = (s.eind - ctx.currentTime + 1.5) * 1000;
      setTimeout(function(){ if (!s.weg && ctx.state === 'running') s.ruimOp(); }, wacht);
    } catch (e){
      if (s) s.ruimOp();
    }
  }

  function def(naam, afstand, maak){
    GELUIDEN[naam] = { afstand: afstand, maak: maak };
  }

  /* ---------- Torenverdediging ---------- */

  // Korte doffe plof: ruisstoot door een lowpass en een lage toon die zakt.
  def('kanon', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.18, vol: 0.5, f: 900, naar: 160, aanzet: 0.002 });
    s.toon({ f: 150, naar: 55, duur: 0.16, vol: 0.45, aanzet: 0.003 });
  });

  // Zwiep: ruis waarvan het filter omhoog schuift, met een klein kraakje.
  def('katapult', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.28, vol: 0.3, type: 'bandpass', f: 350, naar: 2400, q: 1.8, aanzet: 0.12 });
    s.toon({ vorm: 'triangle', f: 210, naar: 170, duur: 0.06, vol: 0.08, aanzet: 0.002 });
  });

  // Steen slaat in: lage dreun met wat gruis.
  def('kei', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 95, naar: 40, duur: 0.32, vol: 0.5, aanzet: 0.003 });
    s.ruis({ duur: 0.22, vol: 0.35, f: 600, naar: 110, aanzet: 0.002 });
  });

  // Fluitje dat snel omhoog gaat: pijl, dart en scherpschutter.
  def('pijl', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 600, naar: 1700, glij: 0.08, duur: 0.1, vol: 0.14, aanzet: 0.004 });
    s.ruis({ duur: 0.07, vol: 0.06, type: 'highpass', f: 3000, aanzet: 0.01 });
  });

  // Knal, maar zacht: korte bandpass-tik met een lage staart.
  def('schutter', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.07, vol: 0.3, type: 'bandpass', f: 1800, q: 1, aanzet: 0.001 });
    s.ruis({ duur: 0.16, vol: 0.14, f: 700, naar: 150, aanzet: 0.002 });
    s.toon({ vorm: 'triangle', f: 480, naar: 200, duur: 0.05, vol: 0.1, aanzet: 0.001 });
  });

  // Heel kort hoog popje voor de apentoren (wordt vaak geroepen).
  def('banaan', 70, function(s){
    s.toon({ f: 850, naar: 1300, glij: 0.03, duur: 0.05, vol: 0.12, aanzet: 0.002 });
  });

  // Schokgolf: lage toon die wiebelt en zakt.
  def('golf', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 120, naar: 55, duur: 0.5, vol: 0.35, aanzet: 0.01, vib: { f: 9, diepte: 14 } });
    s.ruis({ duur: 0.4, vol: 0.16, f: 320, naar: 80, aanzet: 0.02 });
  });

  // Explosie: ruis waarvan de lowpass dichtgaat, met een lage klap eronder.
  def('bom', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.75, vol: 0.55, f: 2400, naar: 110, glij: 0.6, aanzet: 0.003 });
    s.toon({ f: 85, naar: 32, duur: 0.55, vol: 0.5, aanzet: 0.003 });
  });

  // Borrelen en sissen: een paar bloopjes omhoog op toevallige hoogtes.
  def('lava', STANDAARD_AFSTAND, function(s){
    for (var i = 0; i < 4; i++){
      var f = 180 + Math.random() * 220;
      s.toon({ f: f, naar: f * 1.9, t: i * 0.07 + Math.random() * 0.03, duur: 0.07, vol: 0.13, aanzet: 0.004 });
    }
    s.ruis({ duur: 0.42, vol: 0.05, type: 'highpass', f: 4000, aanzet: 0.06 });
  });

  // Bliksem: zaagtand die snel heen en weer springt, gedempt, met knetter.
  def('zap', STANDAARD_AFSTAND, function(s){
    s.toon({ vorm: 'sawtooth', f: 220, duur: 0.3, vol: 0.1, aanzet: 0.002,
      vib: { f: 45, diepte: 140, vorm: 'square' }, filter: { type: 'lowpass', f: 2600, q: 1 } });
    s.toon({ vorm: 'sawtooth', f: 330, naar: 110, duur: 0.26, vol: 0.07, aanzet: 0.002,
      filter: { type: 'lowpass', f: 2000 } });
    s.ruis({ duur: 0.25, vol: 0.14, type: 'bandpass', f: 3000, naar: 1200, q: 0.8, aanzet: 0.001 });
  });

  // IJzig glinsteren: hoge sinussen met vibrato die rustig zakken.
  def('vries', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 2200, naar: 1600, duur: 0.6, vol: 0.06, aanzet: 0.01, vib: { f: 7, diepte: 30 } });
    s.toon({ f: 2750, naar: 2000, t: 0.05, duur: 0.5, vol: 0.045, aanzet: 0.01, vib: { f: 8, diepte: 35 } });
    s.toon({ f: 1650, naar: 1250, t: 0.1, duur: 0.55, vol: 0.05, aanzet: 0.01, vib: { f: 6, diepte: 20 } });
    s.ruis({ duur: 0.4, vol: 0.025, type: 'highpass', f: 6000, aanzet: 0.03 });
  });

  // Heel zacht tikje als een fout geraakt wordt.
  def('raak', 60, function(s){
    s.toon({ vorm: 'triangle', f: 700, naar: 480, duur: 0.035, vol: 0.07, aanzet: 0.001 });
  });

  // Een fout gaat neer: klein bloopje omlaag.
  def('plop', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 520, naar: 160, duur: 0.13, vol: 0.22, aanzet: 0.003 });
  });

  // Muntje: twee snelle hoge tonen (si, mi).
  def('munt', STANDAARD_AFSTAND, function(s){
    s.toon({ vorm: 'triangle', f: 988, duur: 0.07, vol: 0.13, aanzet: 0.002 });
    s.toon({ vorm: 'triangle', f: 1319, t: 0.06, duur: 0.26, vol: 0.13, aanzet: 0.002 });
    s.toon({ f: 2638, t: 0.06, duur: 0.15, vol: 0.025, aanzet: 0.002 });
  });

  // Toren neerzetten: houtige tok en een korte stijgende toon.
  def('bouw', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 300, naar: 170, duur: 0.07, vol: 0.28, aanzet: 0.001 });
    s.ruis({ duur: 0.04, vol: 0.18, type: 'bandpass', f: 900, q: 3, aanzet: 0.001 });
    s.toon({ vorm: 'triangle', f: 440, naar: 660, t: 0.05, duur: 0.16, vol: 0.11, aanzet: 0.005 });
  });

  // Versterken: drie stijgende tonen (do, mi, sol) en een glimmend slot.
  def('sterker', STANDAARD_AFSTAND, function(s){
    s.toon({ vorm: 'triangle', f: 523, duur: 0.14, vol: 0.13 });
    s.toon({ vorm: 'triangle', f: 659, t: 0.07, duur: 0.14, vol: 0.13 });
    s.toon({ vorm: 'triangle', f: 784, t: 0.14, duur: 0.18, vol: 0.13 });
    s.toon({ f: 1046, t: 0.21, duur: 0.28, vol: 0.07 });
  });

  // Toren weghalen: twee dalende tonen.
  def('verkoop', STANDAARD_AFSTAND, function(s){
    s.toon({ vorm: 'triangle', f: 660, duur: 0.13, vol: 0.13 });
    s.toon({ vorm: 'triangle', f: 440, t: 0.09, duur: 0.18, vol: 0.13 });
  });

  // UI-klik: heel kort.
  def('klik', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 1100, naar: 850, duur: 0.028, vol: 0.1, aanzet: 0.001 });
  });

  // Goed antwoord: do, mi, sol omhoog, vrolijk.
  def('goed', STANDAARD_AFSTAND, function(s){
    s.toon({ vorm: 'triangle', f: 523, duur: 0.18, vol: 0.14 });
    s.toon({ vorm: 'triangle', f: 659, t: 0.08, duur: 0.18, vol: 0.14 });
    s.toon({ vorm: 'triangle', f: 784, t: 0.16, duur: 0.36, vol: 0.14 });
    s.toon({ f: 262, duur: 0.5, vol: 0.06, aanzet: 0.01 });
  });

  // Fout antwoord: zachte lage bwomp, niet bestraffend.
  def('fout', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 220, naar: 150, duur: 0.32, vol: 0.2, aanzet: 0.02 });
    s.toon({ vorm: 'triangle', f: 233, naar: 156, duur: 0.3, vol: 0.07, aanzet: 0.02,
      filter: { type: 'lowpass', f: 900 } });
  });

  // Reeks: glinsterende opgaande arpeggio.
  def('reeks', STANDAARD_AFSTAND, function(s){
    var noten = [784, 988, 1175, 1568];
    for (var i = 0; i < noten.length; i++){
      s.toon({ f: noten[i], t: i * 0.045, duur: 0.2, vol: 0.09, aanzet: 0.003 });
    }
    s.ruis({ t: 0.12, duur: 0.25, vol: 0.03, type: 'highpass', f: 6000, aanzet: 0.02 });
  });

  // Een fout bereikt de school: doffe dreun en een korte dalende toon.
  def('klap', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 125, naar: 45, duur: 0.3, vol: 0.45, aanzet: 0.003 });
    s.ruis({ duur: 0.2, vol: 0.32, f: 700, naar: 120, aanzet: 0.002 });
    s.toon({ vorm: 'triangle', f: 392, naar: 262, t: 0.05, duur: 0.26, vol: 0.09 });
  });

  // Baas komt eraan: lage hoorn, twee tonen, de tweede een halve toon lager.
  def('baas', 400, function(s){
    var hoorn = { type: 'lowpass', f: 650, q: 1.2 };
    s.toon({ vorm: 'sawtooth', f: 110, duur: 0.48, vol: 0.18, aanzet: 0.07, houd: 0.25,
      filter: hoorn, vib: { f: 5, diepte: 1.5 } });
    s.toon({ f: 55, duur: 0.48, vol: 0.12, aanzet: 0.07, houd: 0.25 });
    s.toon({ vorm: 'sawtooth', f: 104, t: 0.5, duur: 0.6, vol: 0.18, aanzet: 0.07, houd: 0.3,
      filter: hoorn, vib: { f: 5, diepte: 1.5 } });
    s.toon({ f: 52, t: 0.5, duur: 0.6, vol: 0.12, aanzet: 0.07, houd: 0.3 });
  });

  // Baas verslagen: korte opgaande fanfare.
  def('baasweg', 400, function(s){
    var koper = { type: 'lowpass', f: 2200, q: 0.7 };
    var noten = [392, 523, 659];
    for (var i = 0; i < noten.length; i++){
      s.toon({ vorm: 'sawtooth', f: noten[i], t: i * 0.09, duur: 0.1, vol: 0.09, filter: koper });
      s.toon({ vorm: 'triangle', f: noten[i], t: i * 0.09, duur: 0.1, vol: 0.08 });
    }
    s.toon({ vorm: 'sawtooth', f: 784, t: 0.27, duur: 0.6, vol: 0.09, houd: 0.2, filter: koper,
      vib: { f: 6, diepte: 5 } });
    s.toon({ vorm: 'triangle', f: 784, t: 0.27, duur: 0.6, vol: 0.08, houd: 0.2 });
    s.toon({ vorm: 'triangle', f: 196, t: 0.27, duur: 0.6, vol: 0.1, houd: 0.2 });
  });

  // Nieuwe ronde: zachte bel, met boventonen die niet precies passen, net als echt metaal.
  def('ronde', 300, function(s){
    s.toon({ f: 523, duur: 1.1, vol: 0.14, aanzet: 0.003 });
    s.toon({ f: 523 * 2.76, duur: 0.7, vol: 0.045, aanzet: 0.002 });
    s.toon({ f: 523 * 5.4, duur: 0.3, vol: 0.02, aanzet: 0.002 });
    s.toon({ f: 261, duur: 1.0, vol: 0.08, aanzet: 0.005 });
  });

  // Kracht of zegen gekozen: magische sweep omhoog met glinster.
  def('kracht', 200, function(s){
    s.toon({ f: 300, naar: 1200, duur: 0.45, vol: 0.11, aanzet: 0.04, vib: { f: 6, diepte: 15 } });
    s.ruis({ duur: 0.5, vol: 0.05, type: 'bandpass', f: 1000, naar: 5000, q: 4, aanzet: 0.1 });
    var noten = [1568, 2093, 2637];
    for (var i = 0; i < noten.length; i++){
      s.toon({ f: noten[i], t: 0.25 + i * 0.07, duur: 0.28, vol: 0.05, aanzet: 0.003 });
    }
  });

  // Vraagkracht opgeladen: korte ping omhoog.
  def('lading', 200, function(s){
    s.toon({ f: 880, naar: 1760, glij: 0.06, duur: 0.2, vol: 0.12, aanzet: 0.003 });
    s.toon({ f: 1760, t: 0.06, duur: 0.22, vol: 0.04, aanzet: 0.003 });
  });

  // Overwinning: vrolijk loopje in do majeur dat eindigt op een akkoord.
  def('gewonnen', 1000, function(s){
    var melodie = [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1046, 0.39, 0.32],
                   [784, 0.72, 0.13], [1046, 0.85, 0.13], [1319, 0.98, 1.2]];
    for (var i = 0; i < melodie.length; i++){
      var m = melodie[i];
      s.toon({ vorm: 'triangle', f: m[0], t: m[1], duur: m[2], vol: 0.13, houd: m[2] > 0.5 ? 0.25 : 0 });
    }
    var akkoord = [523, 659, 784];
    for (var j = 0; j < akkoord.length; j++){
      s.toon({ f: akkoord[j], t: 0.98, duur: 1.3, vol: 0.05, aanzet: 0.02, houd: 0.3 });
    }
    s.toon({ vorm: 'triangle', f: 131, duur: 0.36, vol: 0.11 });
    s.toon({ vorm: 'triangle', f: 196, t: 0.39, duur: 0.3, vol: 0.11 });
    s.toon({ vorm: 'triangle', f: 262, t: 0.98, duur: 1.2, vol: 0.11, houd: 0.25 });
    s.toon({ f: 2093, t: 1.02, duur: 0.3, vol: 0.035 });
    s.toon({ f: 2637, t: 1.12, duur: 0.3, vol: 0.03 });
  });

  // Einde potje: zacht dalend, maar het landt op een warm majeurakkoord.
  def('verloren', 1000, function(s){
    var zacht = { type: 'lowpass', f: 1800 };
    var melodie = [[784, 0, 0.3], [659, 0.28, 0.3], [587, 0.56, 0.3], [523, 0.84, 1.3]];
    for (var i = 0; i < melodie.length; i++){
      var m = melodie[i];
      s.toon({ vorm: 'triangle', f: m[0], t: m[1], duur: m[2], vol: 0.12, aanzet: 0.02,
        houd: m[2] > 0.5 ? 0.3 : 0, filter: zacht });
    }
    var akkoord = [262, 330, 392];
    for (var j = 0; j < akkoord.length; j++){
      s.toon({ f: akkoord[j], t: 0.84, duur: 1.4, vol: 0.05, aanzet: 0.05, houd: 0.3 });
    }
  });

  /* ---------- Zwaardvechter ---------- */

  // Zwaardzwaai: gefilterde ruis die aanzwelt en wegsuist.
  def('zwaai', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.2, vol: 0.28, type: 'bandpass', f: 600, naar: 2200, glij: 0.12, q: 1.5, aanzet: 0.06 });
  });

  // Zwaard raakt: metalig tikje en een doffe plof.
  def('treffer', STANDAARD_AFSTAND, function(s){
    s.toon({ vorm: 'triangle', f: 1800, naar: 1200, duur: 0.04, vol: 0.08, aanzet: 0.001 });
    s.toon({ f: 1700, duur: 0.08, vol: 0.04, aanzet: 0.001 });
    s.toon({ f: 2550, duur: 0.06, vol: 0.025, aanzet: 0.001 });
    s.toon({ f: 160, naar: 70, duur: 0.12, vol: 0.38, aanzet: 0.002 });
    s.ruis({ duur: 0.08, vol: 0.25, f: 1200, naar: 200, aanzet: 0.001 });
  });

  // Kritieke treffer: steviger klap en daarna glinster.
  def('crit', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.06, vol: 0.32, type: 'bandpass', f: 2000, q: 0.7, aanzet: 0.001 });
    s.toon({ f: 200, naar: 60, duur: 0.18, vol: 0.45, aanzet: 0.002 });
    s.toon({ vorm: 'triangle', f: 1319, t: 0.03, duur: 0.2, vol: 0.06 });
    s.toon({ f: 1568, t: 0.05, duur: 0.25, vol: 0.06 });
    s.toon({ f: 2093, t: 0.1, duur: 0.25, vol: 0.05 });
  });

  // Boog: geplukte pees en een zoevende pijl.
  def('boog', STANDAARD_AFSTAND, function(s){
    s.toon({ vorm: 'triangle', f: 330, naar: 300, duur: 0.25, vol: 0.18, aanzet: 0.002,
      filter: { type: 'lowpass', f: 1500, naar: 400 } });
    s.toon({ f: 660, duur: 0.1, vol: 0.04, aanzet: 0.002 });
    s.ruis({ t: 0.02, duur: 0.15, vol: 0.1, type: 'bandpass', f: 1500, naar: 3500, q: 2, aanzet: 0.03 });
  });

  // Werpmes: korte hoge zwiep.
  def('mes', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.1, vol: 0.16, type: 'bandpass', f: 2500, naar: 5000, q: 2, aanzet: 0.02 });
    s.toon({ f: 1200, naar: 2000, duur: 0.06, vol: 0.035, aanzet: 0.01 });
  });

  // Ontwijken of sprong: snelle swoosh omhoog.
  def('dash', STANDAARD_AFSTAND, function(s){
    s.ruis({ duur: 0.2, vol: 0.26, type: 'bandpass', f: 400, naar: 3000, q: 1.2, aanzet: 0.04 });
    s.toon({ f: 300, naar: 700, duur: 0.15, vol: 0.05, aanzet: 0.02 });
  });

  // Blokkeren met een schild: metalige klank (boventonen die niet passen) en een bonk.
  def('blok', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 520, duur: 0.35, vol: 0.1, aanzet: 0.001 });
    s.toon({ f: 1310, duur: 0.25, vol: 0.06, aanzet: 0.001 });
    s.toon({ f: 2150, duur: 0.15, vol: 0.035, aanzet: 0.001 });
    s.ruis({ duur: 0.03, vol: 0.16, type: 'bandpass', f: 3000, q: 2, aanzet: 0.001 });
    s.toon({ f: 180, naar: 120, duur: 0.08, vol: 0.2, aanzet: 0.001 });
  });

  // Speler geraakt: doffe klap en een korte dalende toon.
  def('au', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 180, naar: 90, duur: 0.12, vol: 0.32, aanzet: 0.002 });
    s.ruis({ duur: 0.07, vol: 0.22, f: 900, aanzet: 0.001 });
    s.toon({ vorm: 'triangle', f: 440, naar: 300, t: 0.03, duur: 0.2, vol: 0.09 });
  });

  // Speler gaat neer: glijdt omlaag.
  def('neer', 200, function(s){
    s.toon({ vorm: 'triangle', f: 600, naar: 150, duur: 0.7, vol: 0.14, aanzet: 0.01,
      filter: { type: 'lowpass', f: 2000 } });
    s.toon({ f: 300, naar: 75, duur: 0.7, vol: 0.09, aanzet: 0.01 });
  });

  // Speler staat weer op: glijdt omhoog, hoopvol, met een lichtje aan het eind.
  def('op', 200, function(s){
    s.toon({ vorm: 'triangle', f: 220, naar: 880, glij: 0.5, duur: 0.6, vol: 0.13, aanzet: 0.02 });
    s.toon({ f: 440, naar: 1320, glij: 0.5, duur: 0.55, vol: 0.05, aanzet: 0.02 });
    s.toon({ f: 1760, t: 0.45, duur: 0.3, vol: 0.05, aanzet: 0.003 });
  });

  // Terug naar het checkpoint: snel trillende sweep omlaag, dan een zacht belletje.
  def('checkpoint', 300, function(s){
    s.toon({ f: 1200, naar: 300, duur: 0.5, vol: 0.09, aanzet: 0.02, vib: { f: 18, diepte: 60 } });
    s.ruis({ duur: 0.5, vol: 0.05, type: 'bandpass', f: 4000, naar: 800, q: 3, aanzet: 0.05 });
    s.toon({ f: 1046, t: 0.48, duur: 0.45, vol: 0.08, aanzet: 0.003 });
    s.toon({ f: 1568, t: 0.48, duur: 0.3, vol: 0.03, aanzet: 0.003 });
  });

  // Baasaanval licht op: twee zachte oplopende tikjes.
  def('aanval', 80, function(s){
    s.toon({ f: 600, naar: 900, duur: 0.06, vol: 0.09, aanzet: 0.002 });
    s.toon({ f: 800, naar: 1200, t: 0.07, duur: 0.07, vol: 0.09, aanzet: 0.002 });
  });

  // Baasaanval slaat in: lage dreun.
  def('knal', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 75, naar: 30, duur: 0.5, vol: 0.55, aanzet: 0.003 });
    s.ruis({ duur: 0.4, vol: 0.4, f: 900, naar: 80, aanzet: 0.002 });
  });

  // Iets oprapen: drie heldere toontjes omhoog, anders dan het muntje.
  def('kist', STANDAARD_AFSTAND, function(s){
    s.toon({ f: 1175, duur: 0.06, vol: 0.1, aanzet: 0.002 });
    s.toon({ f: 1568, t: 0.05, duur: 0.1, vol: 0.1, aanzet: 0.002 });
    s.toon({ vorm: 'triangle', f: 2093, t: 0.1, duur: 0.25, vol: 0.09, aanzet: 0.002 });
  });

  /* ---------- aan, uit en volume ---------- */

  function zetHoofd(){
    if (!hoofd) return;
    var doel = aanStaat ? hoofdVolume : 0;
    try {
      hoofd.gain.cancelScheduledValues(ctx.currentTime);
      hoofd.gain.setTargetAtTime(doel, ctx.currentTime, 0.02);
    } catch (e){ hoofd.gain.value = doel; }
  }

  function zetAan(b){
    aanStaat = !!b;
    bewaarAan();
    zetHoofd();
    werkKnoppenBij();
  }

  function volume(v){
    if (typeof v === 'number' && !isNaN(v)){
      hoofdVolume = tussen(v, 0, 1);
      zetHoofd();
    }
    return hoofdVolume;
  }

  // Een andere tab zet het geluid aan of uit: hier ook.
  if (typeof window !== 'undefined' && window.addEventListener){
    window.addEventListener('storage', function(e){
      if (e.key !== SLEUTEL) return;
      aanStaat = e.newValue !== 'uit';
      zetHoofd();
      werkKnoppenBij();
    });
  }

  /* ---------- de geluidsknop ---------- */

  var LUIDSPREKER = '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/>';
  var GOLFJES = '<path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18 7a7 7 0 0 1 0 10"/>';
  var KRUISJE = '<path d="M16 10l4 4M20 10l-4 4"/>';

  function icoon(aan){
    return '<svg aria-hidden="true" focusable="false" width="1.25em" height="1.25em" viewBox="0 0 24 24"' +
      ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      LUIDSPREKER + (aan ? GOLFJES : KRUISJE) + '</svg>';
  }

  function werkKnopBij(el){
    el.setAttribute('aria-pressed', aanStaat ? 'true' : 'false');
    el.setAttribute('title', aanStaat ? 'Geluid aan' : 'Geluid uit');
    el.innerHTML = icoon(aanStaat);
  }
  function werkKnoppenBij(){
    for (var i = 0; i < knoppen.length; i++) werkKnopBij(knoppen[i]);
  }

  function knop(el){
    if (!el || el.__geluidKnop) return el;
    el.__geluidKnop = true;
    if (!el.getAttribute('type')) el.setAttribute('type', 'button');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Geluid');
    knoppen.push(el);
    werkKnopBij(el);
    el.addEventListener('click', function(){
      zetAan(!aanStaat);
      if (aanStaat){ ontgrendel(); speel('klik'); }
    });
    return el;
  }

  /* ---------- Clubbaas: de herhaling van een wedstrijd ---------- */

  // Fluitje van de scheidsrechter: een hoge toon met de triller van het balletje.
  def('fluit', 250, function(s){
    s.toon({ f: 2950, duur: 0.34, vol: 0.09, aanzet: 0.01, houd: 0.22, vib: { f: 42, diepte: 160, vorm: 'square' } });
    s.ruis({ duur: 0.34, vol: 0.035, type: 'bandpass', f: 3000, q: 3, aanzet: 0.01, houd: 0.22 });
  });

  // Rust of eindsignaal: twee korte en een lange.
  def('fluitlang', 1500, function(s){
    var stoten = [[0, 0.2], [0.3, 0.2], [0.6, 0.85]];
    for (var i = 0; i < stoten.length; i++){
      s.toon({ f: 2950, t: stoten[i][0], duur: stoten[i][1], vol: 0.09, aanzet: 0.01, houd: stoten[i][1] * 0.7, vib: { f: 42, diepte: 160, vorm: 'square' } });
      s.ruis({ t: stoten[i][0], duur: stoten[i][1], vol: 0.03, type: 'bandpass', f: 3000, q: 3, aanzet: 0.01, houd: stoten[i][1] * 0.7 });
    }
  });

  // Gejuich: het publiek zwelt aan en ebt weg.
  def('juich', 1500, function(s){
    menigte(s, 0, 1.6, 14, 0.014, function(x){ return x < 0.3 ? 1.3 : 1 - x * 0.5; });
  });

  // Oooh: het publiek zucht als hij er net niet in gaat.
  def('oooh', 1200, function(s){
    s.ruis({ duur: 1.4, vol: 0.2, type: 'bandpass', f: 520, naar: 320, glij: 1.2, q: 1.4, aanzet: 0.18, houd: 0.3 });
    for (var i = 0; i < 5; i++){
      s.toon({ vorm: 'sawtooth', f: 240 + i * 31, naar: 170 + i * 22, glij: 1.2, t: 0.03 * i, duur: 1.3, vol: 0.014, aanzet: 0.2, houd: 0.3,
        filter: { type: 'lowpass', f: 900 }, vib: { f: 4 + i, diepte: 6 } });
    }
  });

  // De bal tegen de paal of de lat: een metalen klank.
  def('paal', 300, function(s){
    s.toon({ vorm: 'triangle', f: 1250, duur: 0.55, vol: 0.12, aanzet: 0.002 });
    s.toon({ f: 3120, duur: 0.28, vol: 0.05, aanzet: 0.002 });
    s.toon({ f: 1870, duur: 0.4, vol: 0.04, aanzet: 0.002 });
    s.toon({ f: 180, naar: 90, duur: 0.12, vol: 0.12, aanzet: 0.002 });
  });

  // Een trap tegen de bal.
  def('trap', 80, function(s){
    s.toon({ f: 150, naar: 60, duur: 0.1, vol: 0.2, aanzet: 0.002 });
    s.ruis({ duur: 0.05, vol: 0.1, type: 'lowpass', f: 1800, aanzet: 0.001 });
  });

  /* ---------- Clubbaas: goaltunes (eigen deuntjes als je club scoort) ---------- */

  // Een noot: halve tonen vanaf A4 (440 Hz).
  function hz(n){ return 440 * Math.pow(2, n / 12); }

  // De hymne van de Kerstbeker: een eigen stuk in barokke stijl voor de loting. Eerst lopende strijkers die aanzwellen,
  // dan zet een vierstemmig koor in met koper en pauken. D groot, 76 tellen per minuut, ruim een halve minuut.
  // Alles gaat door een galm (een zaal), elke stem is een paar zangers met een eigen trilling en een eigen inzet,
  // en het koor klinkt door een rij banddoorlaten als een klinker. Het slot vertraagt.
  def('kerst-hymne', 20000, function(s){
    var t0 = s.t + 0.05, T = 60 / 76, teller = 0;
    var knoop = function(x){ s.nodes.push(x); return x; };
    var versterk = function(v){ var g = knoop(ctx.createGain()); g.gain.value = v; return g; };
    var NOOT = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
    var fr = function(x){ var m = /^([A-G])(#?)(\d)$/.exec(x); return hz(NOOT[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12); };
    // vaste 'toevallige' getallen tussen 0 en 1: elke keer hetzelfde stuk, maar nooit kaarsrecht
    var wil = function(i){ var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    // tellen naar seconden: de inleiding is tel -8 tot 0, vanaf tel 24 vertraagt het
    var tijd = function(b){ var x = b + 8; if (b <= 24) return t0 + x * T; var d = b - 24; return t0 + 32 * T + T * (d + 0.055 * d * d); };
    var lengte = function(b, l){ return tijd(b + l) - tijd(b); };

    // de zaal: galm uit ruis die uitsterft
    var n = Math.floor(ctx.sampleRate * 3.4), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++){
      var d = ir.getChannelData(c), vorig = 0;
      for (var i = 0; i < n; i++){ var x = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); vorig = vorig * 0.6 + x * 0.4; d[i] = i < 600 ? vorig * i / 600 : vorig; }
    }
    var mix = versterk(1), droog = versterk(0.72), nat = versterk(0.62), galm = knoop(ctx.createConvolver());
    galm.buffer = ir; mix.connect(droog); droog.connect(s.uit); mix.connect(galm); galm.connect(nat); nat.connect(s.uit);

    // een koorgroep: de klinker 'aa' als evenwijdige banddoorlaten, met een beetje van de grondtoon erbij
    var groep = function(formanten, grond, vol){
      var inn = versterk(1), uit = versterk(vol);
      formanten.forEach(function(fm){ var b = knoop(ctx.createBiquadFilter()); b.type = 'bandpass'; b.frequency.value = fm[0]; b.Q.value = fm[2]; var g = versterk(fm[1]); inn.connect(b); b.connect(g); g.connect(uit); });
      var lp = knoop(ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = grond[0]; var g2 = versterk(grond[1]); inn.connect(lp); lp.connect(g2); g2.connect(uit);
      uit.connect(mix); return inn;
    };
    var SOPR = groep([[800, 1, 4], [1150, 0.63, 5], [2900, 0.32, 7], [3900, 0.1, 7]], [900, 0.22], 1.5);
    var ALT = groep([[700, 1, 4], [1080, 0.55, 5], [2650, 0.2, 7]], [750, 0.3], 1.15);
    var TEN = groep([[600, 1, 4], [900, 0.55, 5], [2450, 0.2, 7]], [600, 0.38], 1.15);
    var BAS = groep([[450, 1, 4], [780, 0.5, 5], [2400, 0.14, 7]], [420, 0.5], 1.2);

    // een noot van een groep: een paar zangers, elk net anders gestemd, met een trilling die pas na de inzet komt
    var zing = function(naar, f, t, duur, vol, zangers){
      var g = knoop(ctx.createGain()), aanzet = 0.11 + wil(++teller) * 0.06, eind = t + duur;
      g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + aanzet);
      g.gain.linearRampToValueAtTime(vol * 0.86, t + Math.max(aanzet + 0.02, duur * 0.55)); g.gain.setTargetAtTime(0, eind - 0.04, 0.1);
      g.connect(naar);
      for (var v = 0; v < zangers; v++){
        var id = ++teller, o = ctx.createOscillator(), l = ctx.createOscillator(), lg = knoop(ctx.createGain()), begin = t + wil(id) * 0.035;
        o.type = 'sawtooth'; o.frequency.value = f * Math.pow(2, (wil(id + 0.5) - 0.5) * 26 / 1200);
        l.frequency.value = 4.8 + wil(id + 0.3) * 1.3; lg.gain.value = 0; lg.gain.setValueAtTime(0, begin); lg.gain.linearRampToValueAtTime(f * (0.005 + wil(id + 0.7) * 0.004), begin + 0.5);
        l.connect(lg); lg.connect(o.frequency); o.connect(g);
        s.bron(l, begin, eind + 0.5); s.bron(o, begin, eind + 0.5);
      }
    };

    // strijkers: twee zaagtanden die net niet gelijk gestemd zijn, door een zachte laagdoorlaat
    var STR = knoop(ctx.createBiquadFilter()); STR.type = 'lowpass'; STR.frequency.value = 3000; STR.Q.value = 0.4; STR.connect(mix);
    var strijk = function(f, t, duur, vol, aanzet){
      var g = knoop(ctx.createGain()); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + aanzet);
      g.gain.setTargetAtTime(0, t + Math.max(aanzet, duur - 0.03), duur < 0.4 ? 0.05 : 0.14); g.connect(STR);
      [-7, 6].forEach(function(cent, k){
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * Math.pow(2, (cent + (wil(++teller) - 0.5) * 6) / 1200); o.connect(g);
        if (duur > 0.5){ var l = ctx.createOscillator(), lg = versterk(f * 0.004); l.frequency.value = 5.2 + k * 0.5; l.connect(lg); lg.connect(o.frequency); s.bron(l, t, t + duur + 0.6); }
        s.bron(o, t, t + duur + 0.6);
      });
    };

    // koper: de klank gaat bij de inzet open en daarna weer iets dicht
    var koper = function(f, t, duur, vol){
      var fl = knoop(ctx.createBiquadFilter()), g = knoop(ctx.createGain());
      fl.type = 'lowpass'; fl.Q.value = 1.1; fl.frequency.setValueAtTime(350, t); fl.frequency.linearRampToValueAtTime(Math.min(5200, f * 6), t + 0.06); fl.frequency.setTargetAtTime(f * 3.2, t + 0.06, 0.18);
      g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.035); g.gain.linearRampToValueAtTime(vol * 0.8, t + Math.max(0.05, duur * 0.5)); g.gain.setTargetAtTime(0, t + duur - 0.03, 0.07);
      fl.connect(g); g.connect(mix);
      [-4, 4].forEach(function(cent){ var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * Math.pow(2, cent / 1200); o.connect(fl); s.bron(o, t, t + duur + 0.4); });
    };

    // een losse toon die uitsterft (pauk, klokkenspel) en een tikje ruis (vel, arrenbel)
    var tik = function(f, t, duur, vol, naar){
      var o = ctx.createOscillator(), g = knoop(ctx.createGain());
      o.frequency.setValueAtTime(f, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + 0.05);
      g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
      o.connect(g); g.connect(mix); s.bron(o, t, t + duur + 0.05);
    };
    var ruisje = function(t, duur, vol, soort, f, q){
      var src = ctx.createBufferSource(), fl = knoop(ctx.createBiquadFilter()), g = knoop(ctx.createGain());
      src.buffer = ruisBuffer; src.loop = true; fl.type = soort; fl.frequency.value = f; fl.Q.value = q || 0.7;
      g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
      src.connect(fl); fl.connect(g); g.connect(mix); s.bron(src, t, t + duur + 0.05, Math.random() * 1.5);
    };
    var pauk = function(b, noot, vol){ var t = tijd(b) + (wil(++teller) - 0.5) * 0.012, f = fr(noot); tik(f, t, 1.3, vol, f * 0.97); tik(f * 1.5, t, 0.5, vol * 0.35); tik(f * 1.99, t, 0.3, vol * 0.2); ruisje(t, 0.09, vol * 0.5, 'lowpass', 420); };
    var roffel = function(van, tot, noot, v0, v1){ var stap = 0.085 / T; for (var b = van, k = 0; b < tot; b += stap, k++){ var p = (b - van) / (tot - van), t = tijd(b) + (wil(++teller) - 0.5) * 0.01, f = fr(noot); tik(f, t, 0.5, v0 + (v1 - v0) * p, f * 0.98); if (k % 2 === 0) ruisje(t, 0.06, (v0 + (v1 - v0) * p) * 0.3, 'lowpass', 380); } };
    var klokje = function(b, noot, vol){ var t = tijd(b), f = fr(noot); tik(f, t, 1.6, vol); tik(f * 2.76, t, 0.7, vol * 0.3); tik(f * 5.4, t, 0.25, vol * 0.12); };

    // ---------- de noten ----------
    // de akkoorden van het koor: [tel, tellen, alt, tenor, bas]
    var AKK = [[0, 4, 'A4', 'F#4', 'D3'], [4, 2, 'B4', 'G4', 'G3'], [6, 2, 'A4', 'D4', 'F#3'], [8, 2, 'G4', 'E4', 'E3'], [10, 2, 'A4', 'C#4', 'A3'],
      [12, 2, 'B4', 'F#4', 'B2'], [14, 2, 'B4', 'G4', 'G3'], [16, 2, 'A4', 'F#4', 'A2'], [18, 2, 'G4', 'C#4', 'A2'], [20, 2, 'F#4', 'D4', 'B2'],
      [22, 1, 'G4', 'D4', 'G2'], [23, 1, 'A4', 'E4', 'A2'], [24, 1, 'A4', 'F#4', 'A2'], [25, 1, 'G4', 'C#4', 'A2'], [26, 2, 'B4', 'G4', 'D3'], [28, 7, 'A4', 'F#4', 'D3']];
    // de melodie van de sopranen: [tel, tellen, noot]
    var MEL = [[0, 3, 'F#5'], [3, 1, 'G5'], [4, 1.5, 'G5'], [5.5, 0.5, 'F#5'], [6, 2, 'F#5'], [8, 1.5, 'E5'], [9.5, 0.5, 'F#5'], [10, 1, 'G5'], [11, 1, 'E5'],
      [12, 2, 'F#5'], [14, 1, 'D5'], [15, 1, 'E5'], [16, 2, 'F#5'], [18, 1.5, 'E5'], [19.5, 0.5, 'D5'], [20, 2, 'D5'], [22, 1, 'B4'], [23, 1, 'C#5'],
      [24, 1, 'D5'], [25, 1, 'E5'], [26, 2, 'G5'], [28, 7, 'F#5']];
    // hoe luid: het koor zet vol in, neemt in het midden terug en bouwt op naar het slot
    var sterkte = function(b){ return b < 8 ? 1 : b < 16 ? 0.78 : b < 24 ? 0.9 : 1.08; };
    var slotDuur = 5.6;
    var duurVan = function(b, l){ return b >= 28 ? slotDuur : lengte(b, l); };

    AKK.forEach(function(a){
      var t = tijd(a[0]), du = duurVan(a[0], a[1]) + 0.06, st = sterkte(a[0]);
      zing(ALT, fr(a[2]), t + 0.012, du, 0.3 * st, 3); zing(TEN, fr(a[3]), t + 0.02, du, 0.3 * st, 3); zing(BAS, fr(a[4]), t, du, 0.36 * st, 3);
      // strijkers eronder: de middenstemmen aangehouden, celli en contrabassen op de bas
      strijk(fr(a[2]), t, du, 0.035 * st, 0.2); strijk(fr(a[3]), t, du, 0.035 * st, 0.2);
      strijk(fr(a[4]), t, du, 0.07 * st, 0.08); strijk(fr(a[4]) / 2, t, du, 0.05 * st, 0.08);
      tik(fr(a[4]) / 2, t, du + 0.3, 0.09 * st);
    });
    MEL.forEach(function(m){
      var t = tijd(m[0]) + (wil(++teller) - 0.5) * 0.02, du = duurVan(m[0], m[1]) + 0.07, st = sterkte(m[0]);
      zing(SOPR, fr(m[2]), t, du, 0.34 * st, 4);
      strijk(fr(m[2]), t, du, 0.03 * st, 0.12);
    });
    // de bovenstem op het slotakkoord: een deel van de sopranen gaat naar de hoge a
    zing(SOPR, fr('A5'), tijd(29), slotDuur - lengte(28, 1), 0.2, 3);

    // de lopende strijkers: zestienden door het akkoord, van zacht naar luid in de inleiding en zachter onder het koor
    var LOOP = [[-8, ['D3', 'A3', 'D4', 'F#4']], [-6, ['F#3', 'D4', 'F#4', 'A4']], [-4, ['G3', 'D4', 'G4', 'B4']], [-2, ['A3', 'E4', 'G4', 'C#5']]];
    AKK.forEach(function(a){ if (a[0] >= 26) return; for (var b = a[0]; b < a[0] + a[1]; b += 2) LOOP.push([b, [a[3], a[2], a[3].replace(/\d/, function(x){ return +x + 1; }), a[2].replace(/\d/, function(x){ return +x + 1; })], Math.min(2, a[0] + a[1] - b)]); });
    var PATROON = [0, 2, 1, 2, 3, 2, 1, 2];
    LOOP.forEach(function(l){
      var tellen = l[2] || 2;
      for (var k = 0; k < tellen * 4; k++){
        var b = l[0] + k / 4, intro = l[0] < 0, vol = intro ? 0.03 + 0.075 * (b + 8) / 8 : 0.045 * sterkte(b), nadruk = k % 4 === 0 ? 1.25 : 1;
        var t = tijd(b) + (wil(++teller) - 0.5) * 0.012, f = fr(l[1][PATROON[k % 8]]);
        strijk(f, t, T / 4 * 0.92, vol * nadruk, 0.012);
        if (intro && l[0] >= -4) strijk(f * 2, t, T / 4 * 0.92, vol * 0.5, 0.012);
      }
    });
    // in de inleiding een bas die meeloopt, en een lange toon die aanzwelt
    [[-8, 'D2'], [-6, 'F#2'], [-4, 'G2'], [-2, 'A2']].forEach(function(x, i){ strijk(fr(x[1]), tijd(x[0]), 2 * T, 0.04 + i * 0.02, 0.3); strijk(fr(x[1]) * 2, tijd(x[0]), 2 * T, 0.03 + i * 0.015, 0.3); });

    // koper: een opmaat en lange tonen bij de inzet, halverwege en op het slot
    [[-0.5, 0.25, 'A4', 0.07], [-0.25, 0.25, 'A4', 0.08], [0, 3, 'D5', 0.1], [0, 3, 'A4', 0.07], [3, 1, 'B4', 0.06],
      [15.5, 0.25, 'A4', 0.06], [15.75, 0.25, 'A4', 0.07], [16, 2, 'D5', 0.085], [16, 2, 'A4', 0.06], [18, 2, 'C#5', 0.08], [18, 2, 'A4', 0.06],
      [24, 1, 'D5', 0.07], [25, 1, 'E5', 0.08], [26, 2, 'D5', 0.085], [26, 2, 'B4', 0.06]].forEach(function(k){ koper(fr(k[2]), tijd(k[0]), lengte(k[0], k[1]), k[3]); });
    [['D5', 0.1], ['A4', 0.08], ['F#5', 0.075], ['D4', 0.07]].forEach(function(k){ koper(fr(k[0]), tijd(28), slotDuur - 0.2, k[1]); });

    // pauken
    roffel(-1.5, -0.05, 'A2', 0.05, 0.22);
    [[0, 'D3', 0.34], [2, 'D3', 0.14], [6, 'D3', 0.16], [10, 'A2', 0.2], [12, 'D3', 0.12], [15.5, 'A2', 0.12], [15.75, 'A2', 0.14], [16, 'D3', 0.28], [18, 'A2', 0.22],
      [20, 'D3', 0.12], [23, 'A2', 0.2], [24, 'A2', 0.2], [25, 'A2', 0.22], [26, 'D3', 0.26], [28, 'D3', 0.4]].forEach(function(p){ pauk(p[0], p[1], p[2]); });
    roffel(27, 27.95, 'A2', 0.08, 0.26);
    for (var r = 0; r < 26; r++) tik(fr('D3'), tijd(28) + 0.5 + r * 0.09, 0.45, 0.14 * (1 - r / 30), fr('D3') * 0.98);

    // een bekken bij de inzet en op het slot, klokkenspel, en arrenbellen in de tweede helft
    [[0, 0.1], [28, 0.14]].forEach(function(x){ ruisje(tijd(x[0]), 2.6, x[1], 'highpass', 5000); });
    [[0, 'D6', 0.05], [0.5, 'A6', 0.04], [16, 'D6', 0.04], [28, 'D6', 0.06], [28.4, 'F#6', 0.05], [28.8, 'A6', 0.05], [29.2, 'D7', 0.05]].forEach(function(k){ klokje(k[0], k[1], k[2]); });
    for (var bel = 12; bel < 28; bel += 0.5) ruisje(tijd(bel) + (wil(++teller) - 0.5) * 0.01, 0.07, bel % 1 ? 0.012 : 0.024, 'bandpass', 7400, 5);

    // de galm mag uitklinken voordat alles wordt opgeruimd
    var stil = ctx.createOscillator(), sg = versterk(0); stil.connect(sg); sg.connect(s.uit); s.bron(stil, tijd(28), tijd(28) + slotDuur + 4);
  });

  // Fanfare: koperachtig loopje omhoog en een lange slottoon met een terts eronder.
  def('tune-fanfare', 3000, function(s){
    var koper = { type: 'lowpass', f: 2200 };
    [[-2, 0], [3, 0.14], [7, 0.28], [10, 0.42]].forEach(function(n){ s.toon({ vorm: 'sawtooth', f: hz(n[0]), t: n[1], duur: 0.13, vol: 0.1, aanzet: 0.01, filter: koper }); });
    s.toon({ vorm: 'sawtooth', f: hz(15), t: 0.58, duur: 1.1, vol: 0.12, aanzet: 0.02, houd: 0.5, filter: koper, vib: { f: 5.5, diepte: 6 } });
    s.toon({ vorm: 'sawtooth', f: hz(11), t: 0.58, duur: 1.1, vol: 0.07, aanzet: 0.02, houd: 0.5, filter: koper });
  });

  // Toeters: drie stoten van een luchthoorn, twee iets ontstemde tonen tegelijk.
  def('tune-toeter', 3000, function(s){
    [[0, 0.22], [0.34, 0.22], [0.68, 0.9]].forEach(function(b){
      [233, 237.5].forEach(function(f){ s.toon({ vorm: 'sawtooth', f: f, t: b[0], duur: b[1], vol: 0.1, aanzet: 0.01, houd: b[1] * 0.6, filter: { type: 'lowpass', f: 1600 } }); });
    });
  });

  // Klokken: vier klokslagen met een boventoon die lang naklinkt.
  def('tune-klokken', 3000, function(s){
    [[10, 0], [6, 0.32], [8, 0.64], [1, 0.96]].forEach(function(n, i){
      var f = hz(n[0] + 12), lang = i === 3 ? 1.8 : 1.1;
      s.toon({ f: f, t: n[1], duur: lang, vol: 0.14, aanzet: 0.003 });
      s.toon({ f: f * 2.76, t: n[1], duur: lang * 0.5, vol: 0.04, aanzet: 0.002 });
      s.toon({ f: f * 5.4, t: n[1], duur: 0.25, vol: 0.02, aanzet: 0.001 });
    });
  });

  // Stadionorgel: een snel loopje op een orgel en een akkoord om af te sluiten.
  def('tune-orgel', 3000, function(s){
    var orgel = { type: 'lowpass', f: 2600 };
    [3, 7, 10, 15, 10, 15].forEach(function(n, i){ s.toon({ vorm: 'square', f: hz(n), t: i * 0.12, duur: 0.11, vol: 0.05, aanzet: 0.005, filter: orgel }); });
    [3, 7, 10, 15].forEach(function(n){ s.toon({ vorm: 'square', f: hz(n), t: 0.78, duur: 1.2, vol: 0.04, aanzet: 0.01, houd: 0.7, filter: orgel, vib: { f: 6, diepte: 3 } }); });
  });

  // Trommels: een roffel, drie zware slagen en een klap.
  def('tune-trommel', 3000, function(s){
    for (var i = 0; i < 8; i++) s.ruis({ t: i * 0.05, duur: 0.06, vol: 0.08 + i * 0.01, type: 'bandpass', f: 1800, q: 1, aanzet: 0.001 });
    [0.45, 0.75, 1.05].forEach(function(b){
      s.toon({ f: 120, naar: 45, t: b, duur: 0.25, vol: 0.35, aanzet: 0.002 });
      s.ruis({ t: b, duur: 0.12, vol: 0.12, type: 'lowpass', f: 900, aanzet: 0.001 });
    });
    s.ruis({ t: 1.35, duur: 0.5, vol: 0.18, type: 'bandpass', f: 1200, q: 0.7, aanzet: 0.002 });
    s.toon({ f: 90, naar: 40, t: 1.35, duur: 0.6, vol: 0.4, aanzet: 0.002 });
  });

  // Synthesizer: een arpeggio over twee octaven en een glinsterend slotakkoord.
  def('tune-synth', 3000, function(s){
    [0, 4, 7, 12, 16, 19, 24].forEach(function(n, i){ s.toon({ vorm: 'square', f: hz(n), t: i * 0.08, duur: 0.1, vol: 0.05, aanzet: 0.003, filter: { type: 'lowpass', f: 3500 } }); });
    [12, 16, 19, 24].forEach(function(n){ s.toon({ vorm: 'triangle', f: hz(n), t: 0.6, duur: 1.3, vol: 0.07, aanzet: 0.01, houd: 0.5, vib: { f: 7, diepte: 4 } }); });
  });

  // Hoogspanning: een eigen technodeuntje voor op de tribune. Een harde bassdrum op elke tel,
  // een scheurende synthriff die twee keer klinkt en de tweede keer hoger eindigt, en een
  // filter dat langzaam opengaat zodat het steeds feller klinkt.
  def('tune-hoogspanning', 3000, function(s){
    var tel = 0.15;
    for (var i = 0; i < 16; i++){
      var b = i * tel;
      s.toon({ f: 140, naar: 45, t: b, duur: 0.13, vol: 0.3, aanzet: 0.002 });
      if (i % 2) s.ruis({ t: b + tel / 2, duur: 0.04, vol: 0.06, type: 'highpass', f: 7000, aanzet: 0.001 });
    }
    // riff in halve tellen: toonhoogte, start, lengte
    var riff = [[-5, 0, 1], [-5, 1, 1], [2, 2, 2], [0, 4, 1], [-2, 5, 1], [0, 6, 2]];
    [0, 8].forEach(function(blok, k){
      riff.forEach(function(n, j){
        var hoog = (k === 1 && j === riff.length - 1) ? 5 : n[0];
        var t = (blok + n[1]) * tel, d = n[2] * tel * 0.9, f = 900 + (blok + n[1]) * 260;
        s.toon({ vorm: 'sawtooth', f: hz(hoog), t: t, duur: d, vol: 0.08, aanzet: 0.004, filter: { type: 'lowpass', f: f } });
        s.toon({ vorm: 'sawtooth', f: hz(hoog) * 1.006, t: t, duur: d, vol: 0.06, aanzet: 0.004, filter: { type: 'lowpass', f: f } });
        s.toon({ vorm: 'square', f: hz(hoog - 24), t: t, duur: d, vol: 0.05, aanzet: 0.004, filter: { type: 'lowpass', f: 600 } });
      });
    });
    var eind = 16 * tel;
    s.toon({ f: 110, naar: 38, t: eind, duur: 0.6, vol: 0.4, aanzet: 0.002 });
    s.ruis({ t: eind, duur: 0.6, vol: 0.12, type: 'bandpass', f: 3000, q: 0.6, aanzet: 0.002 });
    [5, 9, 12].forEach(function(n){ s.toon({ vorm: 'sawtooth', f: hz(n), t: eind, duur: 0.5, vol: 0.05, aanzet: 0.005, filter: { type: 'lowpass', f: 3200 } }); });
  });

  // Stroomstoot: een eigen technodeuntje. Bassdrum op elke tel, een bas op de tel ertussen
  // en harde akkoordstoten in een 3-3-2-ritme die de tweede maat een stap hoger gaan.
  def('tune-stroomstoot', 3000, function(s){
    var tel = 0.14, achtste = tel / 2;
    for (var i = 0; i < 16; i++){
      var b = i * tel;
      s.toon({ f: 135, naar: 44, t: b, duur: 0.12, vol: 0.3, aanzet: 0.002 });
      s.toon({ vorm: 'square', f: hz(-31 + (i >= 8 ? 2 : 0)), t: b + achtste, duur: achtste * 0.9, vol: 0.06, aanzet: 0.003, filter: { type: 'lowpass', f: 500 } });
      if (i % 4 === 2) s.ruis({ t: b, duur: 0.1, vol: 0.12, type: 'bandpass', f: 1700, q: 0.8, aanzet: 0.001 });
    }
    // akkoordstoten op achtste 0, 3 en 6 van elke maat
    [0, 4, 8, 12].forEach(function(maat, m){
      var op = m >= 2 ? 2 : 0;
      [0, 3, 6].forEach(function(a){
        var t = maat * tel + a * achtste;
        [-9, -5, -2].forEach(function(n){
          s.toon({ vorm: 'sawtooth', f: hz(n + op), t: t, duur: achtste * 1.6, vol: 0.05, aanzet: 0.003, filter: { type: 'lowpass', f: 1600 + m * 500 } });
          s.toon({ vorm: 'sawtooth', f: hz(n + op) * 1.008, t: t, duur: achtste * 1.6, vol: 0.035, aanzet: 0.003, filter: { type: 'lowpass', f: 1600 + m * 500 } });
        });
      });
    });
    // ruis die omhoog schuift naar de volgende keer
    s.ruis({ t: 12 * tel, duur: 4 * tel, vol: 0.07, type: 'bandpass', f: 600, naar: 6000, glij: 4 * tel, q: 1.2, aanzet: 4 * tel * 0.9 });
  });

  // Neonnacht: een eigen technodeuntje met een glijdende synthlead. De lead speelt een vraag
  // en een antwoord, eronder een bas die pompt en aan het eind een roffel naar de klap.
  def('tune-neonnacht', 3000, function(s){
    var tel = 0.15;
    for (var i = 0; i < 16; i++){
      var b = i * tel;
      s.toon({ f: 125, naar: 42, t: b, duur: 0.13, vol: 0.3, aanzet: 0.002 });
      s.ruis({ t: b + tel / 2, duur: 0.03, vol: 0.05, type: 'highpass', f: 8000, aanzet: 0.001 });
      s.toon({ vorm: 'sawtooth', f: hz(-26), t: b + 0.03, duur: tel * 0.8, vol: 0.05, aanzet: 0.06, filter: { type: 'lowpass', f: 400 } });
    }
    // lead in halve tellen: toonhoogte, start, lengte, glijden vanaf
    var lead = [[7, 0, 1], [7, 1, 1], [10, 2, 1, 7], [12, 3, 3], [10, 6, 1], [7, 7, 1],
                [7, 8, 1], [7, 9, 1], [10, 10, 1, 7], [14, 11, 3, 12], [15, 14, 2, 14]];
    lead.forEach(function(n){
      var t = n[1] * tel, d = n[2] * tel * 0.92;
      [1, 1.007].forEach(function(z, j){
        var o = { vorm: 'sawtooth', f: hz(n[0]) * z, t: t, duur: d, vol: j ? 0.045 : 0.06, aanzet: 0.005, filter: { type: 'lowpass', f: 2800 } };
        if (n[3] != null){ o.f = hz(n[3]) * z; o.naar = hz(n[0]) * z; o.glij = 0.06; }
        s.toon(o);
      });
    });
    for (var r = 0; r < 8; r++) s.ruis({ t: 12 * tel + r * tel / 2, duur: 0.05, vol: 0.05 + r * 0.012, type: 'bandpass', f: 1900, q: 0.9, aanzet: 0.001 });
    s.toon({ f: 100, naar: 36, t: 16 * tel, duur: 0.5, vol: 0.35, aanzet: 0.002 });
    s.ruis({ t: 16 * tel, duur: 0.5, vol: 0.1, type: 'bandpass', f: 3200, q: 0.6, aanzet: 0.002 });
  });

  // Lichtstad: een eigen stadiondeuntje. Een stadionhoorn, een stuwende bassdrum met handklappen
  // op twee en vier, een riff van koper die omhoog klimt en een lange hoorn om af te sluiten.
  def('tune-lichtstad', 3000, function(s){
    var tel = 0.17, koper = { type: 'lowpass', f: 2400 };
    // de hoorn vooraf
    [220, 223.5].forEach(function(f){ s.toon({ vorm: 'sawtooth', f: f, duur: 0.45, vol: 0.09, aanzet: 0.02, houd: 0.25, filter: { type: 'lowpass', f: 1500 } }); });
    // acht tellen: bassdrum op elke tel, klappen op twee en vier
    for (var i = 0; i < 8; i++){
      var b = 0.5 + i * tel;
      s.toon({ f: 130, naar: 48, t: b, duur: 0.16, vol: 0.32, aanzet: 0.002 });
      if (i % 2) s.ruis({ t: b, duur: 0.08, vol: 0.16, type: 'bandpass', f: 1500, q: 0.9, aanzet: 0.001 });
    }
    // de riff: kort-kort-lang, en dan een stap hoger
    [[0, 0, 0.12], [0, 1, 0.12], [3, 2, 0.28], [5, 4, 0.12], [5, 5, 0.12], [8, 6, 0.3]].forEach(function(n){
      s.toon({ vorm: 'sawtooth', f: hz(n[0]), t: 0.5 + n[1] * tel, duur: n[2], vol: 0.09, aanzet: 0.01, filter: koper });
      s.toon({ vorm: 'square', f: hz(n[0] - 12), t: 0.5 + n[1] * tel, duur: n[2], vol: 0.03, aanzet: 0.01, filter: koper });
    });
    // slot: de hoorn met een akkoord eronder
    var eind = 0.5 + 8 * tel;
    [220, 223.5].forEach(function(f){ s.toon({ vorm: 'sawtooth', f: f * 2, t: eind, duur: 1.0, vol: 0.08, aanzet: 0.02, houd: 0.5, filter: { type: 'lowpass', f: 1800 } }); });
    [0, 4, 7].forEach(function(n){ s.toon({ vorm: 'sawtooth', f: hz(n), t: eind, duur: 1.0, vol: 0.05, aanzet: 0.02, houd: 0.5, filter: koper, vib: { f: 5.5, diepte: 4 } }); });
    s.toon({ f: 110, naar: 40, t: eind, duur: 0.5, vol: 0.35, aanzet: 0.002 });
  });

  // Het stadion onder een goaltune: gejuich dat de hele tune doorloopt, bij de laatste keer
  // nog een keer aanzwelt en aan het eind wegebt.
  // Een menigte stemmen: veel korte 'woooh'-stemmen die door elkaar heen beginnen, elk op een
  // eigen toonhoogte, met een klinker (een smal filter) en een trilling. Zo klinkt het als
  // mensen en niet als ruis. sterkte(x) geeft de drukte op moment x (0 tot 1) als getal.
  function menigte(s, begin, duur, perSec, vol, sterkte){
    var klinkers = [520, 730, 730, 950, 1150];
    var n = Math.round(duur * perSec);
    for (var i = 0; i < n; i++){
      var x = i / n, t = begin + x * duur + Math.random() * 0.15;
      var hoog = Math.random() < 0.45, p = hoog ? 210 + Math.random() * 170 : 105 + Math.random() * 95;
      var lang = 0.9 + Math.random() * 1.5, sterk = sterkte ? sterkte(x) : 1;
      s.toon({ vorm: 'sawtooth', f: p * 0.82, naar: p * (1.05 + Math.random() * 0.15), glij: 0.35 + Math.random() * 0.4, t: t, duur: lang,
        vol: vol * sterk * (0.6 + Math.random() * 0.6), aanzet: 0.12 + Math.random() * 0.2, houd: lang * 0.35,
        filter: { type: 'bandpass', f: klinkers[Math.floor(Math.random() * klinkers.length)], q: 2.5 + Math.random() * 2 },
        vib: { f: 4 + Math.random() * 3, diepte: p * (0.02 + Math.random() * 0.03) } });
    }
    // het rumoer van het stadion zelf: zacht en laag, geen gesis
    s.ruis({ t: begin, duur: duur, vol: vol * 3, type: 'lowpass', f: 900, aanzet: 0.4, houd: duur * 0.6 });
  }

  // Handgeklap van een volle tribune: elke klap is een paar handen net na elkaar.
  function klappen(s, begin, aantal, afstand, vol){
    for (var i = 0; i < aantal; i++){
      for (var h = 0; h < 4; h++) s.ruis({ t: begin + i * afstand + Math.random() * 0.025, duur: 0.05, vol: vol, type: 'bandpass', f: 1100 + Math.random() * 900, q: 1.4, aanzet: 0.001 });
    }
  }

  // Het stadion onder een goaltune: juichende stemmen die de hele tune doorlopen, eerst handgeklap
  // op de maat, bij de laatste keer nog een keer harder en aan het eind wegebbend.
  function tribune(s, lang){
    var heel = lang * 3;
    menigte(s, 0, heel - 0.8, 7, 0.011, function(x){ return x < 0.08 ? 1.3 : x > 0.62 ? 1.25 : 0.8; });
    klappen(s, lang * 0.5, 6, lang / 4, 0.05);
  }

  // Langer maken: elk deuntje klinkt drie keer achter elkaar, de derde keer een kwart hoger,
  // zodat het naar een slot toe bouwt zoals een lied op de tribune. Het getal is de lengte
  // van een keer in seconden. Het gejuich van tribune() loopt eronder door.
  [['fanfare', 1.8], ['toeter', 1.7], ['klokken', 2], ['orgel', 2], ['trommel', 2], ['synth', 2], ['lichtstad', 2.9], ['hoogspanning', 3], ['stroomstoot', 2.24], ['neonnacht', 2.4]].forEach(function(x){
    var g = GELUIDEN['tune-' + x[0]], maak = g.maak, lang = x[1];
    g.afstand = lang * 3000;
    g.maak = function(s){
      var t0 = s.t, k0 = s.k;
      tribune(s, lang);
      [0, 0, 5].forEach(function(stap, i){ s.t = t0 + i * lang; s.k = k0 * Math.pow(2, stap / 12); maak(s); });
      s.t = t0; s.k = k0;
    };
  });

  // De vorm van een geluid zonder het af te spelen: een nepstem schrijft elke toon en ruisstoot op,
  // daarna tellen we per stukje tijd op hoe hard alles samen klinkt. Voor een golfje bij een knop.
  function golf(naam, n){
    var g = Object.prototype.hasOwnProperty.call(GELUIDEN, naam) ? GELUIDEN[naam] : null;
    if (!g) return null;
    var ev = [];
    var s = {
      t: 0, k: 1,
      toon: function(o){ ev.push([this.t + (o.t || 0), o.duur || 0.2, o.vol == null ? 0.2 : o.vol, o.aanzet == null ? 0.005 : o.aanzet, o.houd || 0]); },
      ruis: function(o){ ev.push([this.t + (o.t || 0), o.duur || 0.2, (o.vol == null ? 0.2 : o.vol) * 0.6, o.aanzet == null ? 0.003 : o.aanzet, o.houd || 0]); }
    };
    try { g.maak(s); } catch (e){ return null; }
    var lengte = 0;
    ev.forEach(function(e){ lengte = Math.max(lengte, e[0] + e[1]); });
    if (!lengte) return null;
    var w = [], max = 0;
    for (var i = 0; i < n; i++){
      var tm = (i + 0.5) / n * lengte, som = 0;
      ev.forEach(function(e){
        var d = tm - e[0];
        if (d < 0 || d > e[1]) return;
        var top = e[3] + e[4];
        som += e[2] * (d < e[3] ? d / Math.max(e[3], 0.001) : d <= top ? 1 : Math.pow(1 - (d - top) / Math.max(e[1] - top, 0.001), 3));
      });
      w.push(som); max = Math.max(max, som);
    }
    return { lengte: lengte, w: w.map(function(x){ return max ? Math.sqrt(x / max) : 0; }) };
  }

  /* ---------- naar buiten ---------- */

  window.GELUID = {
    speel: speel,
    golf: golf,
    aan: function(){ return aanStaat; },
    zetAan: zetAan,
    volume: volume,
    knop: knop,
    namen: function(){ return Object.keys(GELUIDEN); },
    stemmen: function(){ return stemmen.length; }
  };
})();

/* Alle geluidsnamen

   Torenverdediging:
     kanon, katapult, kei, pijl, schutter, banaan, golf, bom, lava, zap,
     vries, raak, plop, munt, bouw, sterker, verkoop, klik, goed, fout,
     reeks, klap, baas, baasweg, ronde, kracht, lading, gewonnen, verloren

   Zwaardvechter:
     zwaai, treffer, crit, boog, mes, dash, blok, au, neer, op,
     checkpoint, aanval, knal, kist

   Minimale afstand (ms) als die afwijkt van 40: banaan 70, raak 60, aanval 80,
   lading, kracht, neer en op 200, ronde en checkpoint 300, baas en baasweg 400,
   gewonnen en verloren 1000. */
