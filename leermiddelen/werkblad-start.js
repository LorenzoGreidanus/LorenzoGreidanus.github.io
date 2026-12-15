/* Startopdracht: een kort werkblad uit de vragenbank voor het begin van de les, 5, 7 of 10 minuten.

   werkblad.html trekt eerst een ruime set vragen; STARTOPDRACHT.kies houdt er zoveel van over als in de
   gekozen tijd passen. Per vraag rekent het een tijd: meerkeuze is het snelst, omcirkelen en "kies uit"
   iets langer, een open vraag het langst (een som bij rekenen en wiskunde nog wat langer), plus leestijd
   voor de vraag, de keuzes en een plaatje. De eerste 45 seconden gaan op aan naam schrijven en beginnen.

   Op papier staat het blad twee keer op een A4, om door te knippen (werkblad.html, papier en
   telBladzijden). Op het digibord (STARTOPDRACHT.bord) staan dezelfde vragen groot, met een klok die
   aftelt en een knop om de antwoorden te laten zien. */
(function(){
  'use strict';
  function schoon(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }

  /* hoeveel seconden een leerling ongeveer nodig heeft voor een vraag in deze vorm (p: papierVorm) */
  function seconden(q, p, vak){
    function lengte(t){ return String(t || '').replace(/<[^>]*>/g, '').length; }
    var lezen = Math.min(30, lengte(p.v || q.v) / 12);
    var s = p.soort === 'mk' ? 22 + Math.min(20, (q.o || []).reduce(function(a, o){ return a + lengte(o); }, 0) / 15)
      : p.soort === 'omcirkel' ? 30 : p.soort === 'kies' ? 38 : 40;
    s += lezen;
    if (q.svg || q.vlag) s += 10;
    if (p.soort === 'open' && /^(reken|wis)$/.test(vak || '')) s += 15;
    return s;
  }
  /* om de beurt een vraag per onderdeel (q.kop), zodat bij een korte opdracht elk gekozen onderdeel aan bod komt */
  function eerlijk(vragen){
    var bakken = [], per = {};
    vragen.forEach(function(q){ var k = q.kop || ''; if (!per[k]){ per[k] = []; bakken.push(per[k]); } per[k].push(q); });
    if (bakken.length < 2) return vragen;
    var uit = [];
    for (var i = 0; uit.length < vragen.length; i++) bakken.forEach(function(b){ if (b[i]) uit.push(b[i]); });
    return uit;
  }
  /* de eerste vragen die samen in min minuten passen; minstens drie */
  function kies(vragen, min, vormVan, vak){
    vragen = eerlijk(vragen);
    var budget = min * 60 - 45, som = 0, uit = [];
    for (var i = 0; i < vragen.length; i++){
      var s = seconden(vragen[i], vormVan(vragen[i], i), vak);
      if (uit.length >= 3 && som + s > budget) break;
      som += s; uit.push(vragen[i]);
    }
    return uit;
  }

  /* ---------- op het digibord ---------- */
  var dlg = null, klok = 0, eind = 0, rest = 0, loopt = false, totaal = 0;
  function maakStijl(){
    if (document.getElementById('sbStijl')) return;
    var st = document.createElement('style'); st.id = 'sbStijl';
    st.textContent =
      '.sb-bord{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#FBF6F1;color:#14224C;font-family:inherit}' +
      '.sb-bord::backdrop{background:#14224C}' +
      '.sb-bord[open]{display:flex;flex-direction:column}' +
      '.sb-balk{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:14px clamp(16px,3vw,40px);background:#14224C;color:#FBF6F1}' +
      '.sb-balk h2{font-size:clamp(1.1rem,2vw,1.6rem);margin:0;flex:1 1 260px;font-weight:600;color:#FBF6F1}' +
      '.sb-balk h2 small{display:block;font-size:.6em;font-weight:500;opacity:.8}' +
      '.sb-klok{font-variant-numeric:tabular-nums;font-size:clamp(2rem,5vw,3.6rem);font-weight:600;line-height:1;min-width:4.2ch;text-align:center;padding:6px 14px;border-radius:14px;background:#204ECF;color:#fff}' +
      '.sb-klok.laatste{background:#EA9836;color:#14224C}' +
      '.sb-klok.op{background:#F26749;color:#fff;animation:sbPuls 1s ease-in-out 3}' +
      '@keyframes sbPuls{50%{transform:scale(1.08)}}' +
      '.sb-knoppen{display:flex;gap:8px;flex-wrap:wrap}' +
      '.sb-knoppen button{font:inherit;font-weight:600;font-size:1rem;border:2px solid #FBF6F1;background:transparent;color:#FBF6F1;border-radius:999px;padding:10px 18px;cursor:pointer;min-height:44px}' +
      '.sb-knoppen button.hoofd{background:#FBF6F1;color:#14224C}' +
      '.sb-knoppen button:focus-visible{outline:3px solid #F2D649;outline-offset:2px}' +
      '.sb-inhoud{flex:1;overflow:auto;padding:clamp(14px,2.5vw,36px) clamp(16px,3vw,48px)}' +
      '.sb-bord .blad.sb-blad{max-width:none;box-shadow:none;background:transparent;padding:0;font-size:clamp(1.05rem,1.9vw,1.6rem)}' +
      '.sb-bord .blad.sb-blad > ol{margin:0;display:grid;gap:0 clamp(20px,3vw,48px)}' +
      '.sb-bord .blad.sb-blad.twee > ol{grid-template-columns:repeat(2,minmax(0,1fr))}' +
      '.sb-bord .blad.sb-blad > ol > li{padding:.6em 0 .6em 2.2em;border-bottom:2px dashed #cfd3df}' +
      '.sb-bord .blad.sb-blad > ol > li::before{width:1.6em;height:1.6em;font-size:.75em;top:.75em;border-radius:.4em}' +
      '.sb-bord .blad.sb-blad .opties{font-size:1em;gap:.2em 1em}' +
      '.sb-bord .blad.sb-blad .lijn,.sb-bord .blad.sb-blad .wb-bed,.sb-bord .blad.sb-blad .op-regels,.sb-bord .blad.sb-blad .op-regel,.sb-bord .blad.sb-blad .op-schrijf,.sb-bord .blad.sb-blad .op-punt,.sb-bord .blad.sb-blad .op-pt{display:none !important}' +
      '.sb-bord .blad.sb-blad .beeld svg,.sb-bord .blad.sb-blad .beeld img{max-height:22vh;width:auto}' +
      '.sb-antw{display:none;margin-top:.35em;padding:.3em .6em;border-radius:10px;background:#E4F3E8;color:#14532D;font-weight:600}' +
      '.sb-antw small{display:block;font-weight:500;color:#2d4a37;font-size:.8em}' +
      '.sb-bord.toon .sb-antw{display:block}' +
      '@media(max-width:900px){.sb-bord .blad.sb-blad.twee > ol{grid-template-columns:1fr}}';
    document.head.appendChild(st);
  }
  function tijd(ms){ var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function toonKlok(){
    var k = dlg.querySelector('.sb-klok'), over = loopt ? eind - Date.now() : rest;
    k.textContent = over <= 0 ? 'Tijd!' : tijd(over);
    k.classList.toggle('laatste', over > 0 && over <= 60000);
    if (over <= 0 && !k.classList.contains('op')){ k.classList.add('op'); loopt = false; clearInterval(klok); rest = 0; piep(); zetStart(); }
    else if (over > 0) k.classList.remove('op');
  }
  function zetStart(){ var b = dlg.querySelector('[data-sb="start"]'); b.textContent = loopt ? 'Pauze' : rest > 0 && rest < totaal ? 'Verder' : rest > 0 ? 'Start de klok' : 'Opnieuw'; }
  function piep(){
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var c = new AC();
      [0, .22].forEach(function(t, i){
        var o = c.createOscillator(), g = c.createGain();
        o.frequency.value = i ? 880 : 660; o.type = 'sine';
        g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(.18, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .35);
        o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .4);
      });
      setTimeout(function(){ try { c.close(); } catch (e){} }, 1200);
    } catch (e){}
  }
  function knop(wat){
    if (wat === 'start'){
      if (loopt){ rest = eind - Date.now(); loopt = false; clearInterval(klok); }
      else { if (rest <= 0) rest = totaal; eind = Date.now() + rest; loopt = true; clearInterval(klok); klok = setInterval(toonKlok, 250); }
      zetStart(); toonKlok();
    } else if (wat === 'meer'){
      if (loopt) eind += 60000; else rest = Math.max(0, rest) + 60000;
      dlg.querySelector('.sb-klok').classList.remove('op'); zetStart(); toonKlok();
    } else if (wat === 'antw'){
      var aan = !dlg.classList.contains('toon');
      dlg.classList.toggle('toon', aan);
      var b = dlg.querySelector('[data-sb="antw"]'); b.textContent = aan ? 'Antwoorden verbergen' : 'Antwoorden tonen'; b.setAttribute('aria-pressed', String(aan));
    } else if (wat === 'dicht') dlg.close();
  }
  /* d: { titel, sub, minuten, werk (het <ol> van het werkblad), antw (het <ol> van de antwoorden) } */
  function bord(d){
    maakStijl();
    if (!dlg){
      dlg = document.createElement('dialog'); dlg.className = 'sb-bord'; dlg.setAttribute('aria-labelledby', 'sbKop');
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function(e){ var b = e.target.closest('[data-sb]'); if (b) knop(b.getAttribute('data-sb')); });
      dlg.addEventListener('close', function(){ clearInterval(klok); loopt = false; if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function(){}); });
      dlg.addEventListener('keydown', function(e){ if (e.key === ' ' && !e.target.closest('button')){ e.preventDefault(); knop('start'); } });
    }
    var ol = d.werk ? d.werk.cloneNode(true) : document.createElement('ol'), antw = d.antw ? d.antw.children : [];
    [].forEach.call(ol.querySelectorAll('.wb-bed,[id]'), function(x){ if (x.classList.contains('wb-bed')) x.remove(); else x.removeAttribute('id'); });
    [].forEach.call(ol.children, function(li, i){
      var a = antw[i]; if (!a) return;
      var div = document.createElement('div'); div.className = 'sb-antw'; div.innerHTML = a.innerHTML; li.appendChild(div);
    });
    var n = ol.children.length;
    dlg.innerHTML =
      '<div class="sb-balk"><h2 id="sbKop">' + schoon(d.titel) + '<small>' + schoon(d.sub) + '</small></h2>' +
      '<div class="sb-klok" role="timer" aria-live="off"></div>' +
      '<div class="sb-knoppen"><button type="button" class="hoofd" data-sb="start"></button><button type="button" data-sb="meer">+1 minuut</button>' +
      '<button type="button" data-sb="antw" aria-pressed="false">Antwoorden tonen</button><button type="button" data-sb="dicht">Sluiten</button></div></div>' +
      '<div class="sb-inhoud"><div class="blad sb-blad' + (n > 4 ? ' twee' : '') + '"></div></div>';
    dlg.querySelector('.sb-blad').appendChild(ol);
    dlg.classList.remove('toon');
    clearInterval(klok); loopt = false; totaal = rest = (d.minuten || 5) * 60000;
    zetStart(); toonKlok();
    dlg.showModal();
    if (dlg.requestFullscreen) dlg.requestFullscreen().catch(function(){});
    dlg.querySelector('[data-sb="start"]').focus();
  }

  window.STARTOPDRACHT = { seconden: seconden, kies: kies, bord: bord };
})();
