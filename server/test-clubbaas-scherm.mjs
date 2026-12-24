/* Schermtest voor Clubbaas: klikt de belangrijkste knoppen aan in een echte browser. Draaien voor elke release.

     node server/test-clubbaas-scherm.mjs                          testclub q2 op http://127.0.0.1:8787
     node server/test-clubbaas-scherm.mjs http://127.0.0.1:8787 q3  een andere testclub; een vierde woord is de poort van de browser

   Nodig: de lokale testworker (npx wrangler dev --port 8787) en een Edge of Chrome met --remote-debugging-port=9222
   (headless mag, altijd met --mute-audio). Op de echte site werkt dit niet: daar bestaat ?test= niet.

   De servertest (test-clubbaas.mjs) ziet niet of een knop de goede gegevens meestuurt. Zo stond de knop Voorstel sturen
   vijf versies kapot. Deze test opent elk scherm, klikt de knoppen aan die een leerling elke dag gebruikt en kijkt of er
   een scriptfout komt, of de server een fout teruggeeft, en of het scherm daarna klopt.
   Hij verandert de testclub: hij beantwoordt een vraag, slaat het tenue op en doet (als het kan) een bod.
   Sluit af met code 1 als er iets niet klopt. */
const BASIS = process.argv[2] || "http://127.0.0.1:8787", CLUB = process.argv[3] || "q2", CDP = process.argv[4] || 9222;
const wacht = ms => new Promise(k => setTimeout(k, ms));
const uit = [];
const meld = (ok, naam, extra) => { uit.push({ ok, naam, extra: extra || "" }); console.log((ok === true ? "ok    " : ok === null ? "let op" : "FOUT  ") + " " + naam + (extra ? " : " + extra : "")); };

function verbind(adres){
  return new Promise((klaar, mis) => {
    const ws = new WebSocket(adres); let nr = 0; const open = new Map(), luister = [];
    ws.onopen = () => klaar({ zeg, op: f => luister.push(f), dicht: () => ws.close() });
    ws.onerror = () => mis(new Error("geen browser op poort " + CDP));
    ws.onmessage = e => { const b = JSON.parse(e.data);
      if (b.id && open.has(b.id)){ const w = open.get(b.id); open.delete(b.id); b.error ? w.mis(new Error(b.error.message)) : w.klaar(b.result); }
      else if (b.method) luister.forEach(f => f(b)); };
    function zeg(m, p, sid){ const id = ++nr; ws.send(JSON.stringify({ id, method: m, params: p || {}, sessionId: sid })); return new Promise((k, f) => open.set(id, { klaar: k, mis: f })); }
  });
}

/* voor de pagina laadt: geen rondleiding en geen updatevenster, en elke aanroep van de server onthouden */
const VOOR = `try{localStorage.setItem('cb-rondleiding','klaar');localStorage.setItem('cb-update','v9999');localStorage.setItem('cb-szov','99');localStorage.setItem('cb-app-weg',String(Date.now()));localStorage.setItem('cb-scherm','huis')}catch(e){}
window.__api=[];(function(){var f=window.fetch;window.fetch=function(u,o){var pad=String(u);return f.apply(this,arguments).then(function(r){if(pad.indexOf('/api/clubbaas')>=0){var k=r.clone();k.json().then(function(j){window.__api.push({pad:pad.replace(/^.*\\/api\\/clubbaas/,'').replace(/[?&]test=[^&]*/,''),status:r.status,fout:j&&j.fout||''})}).catch(function(){window.__api.push({pad:pad,status:r.status,fout:'geen json'})})}return r})}})();`;

(async () => {
  let v;
  try { v = await (await fetch("http://127.0.0.1:" + CDP + "/json/version")).json(); }
  catch (e){ console.log("Geen browser gevonden. Start Edge of Chrome met --remote-debugging-port=9222 --headless=new --mute-audio."); process.exit(1); }
  try { const r = await fetch(BASIS + "/leermiddelen/clubbaas.html"); if (!r.ok) throw new Error(String(r.status)); }
  catch (e){ console.log("De testworker op " + BASIS + " antwoordt niet. Start hem met: npx wrangler dev --port 8787"); process.exit(1); }
  const b = await verbind(v.webSocketDebuggerUrl);
  const { browserContextId } = await b.zeg("Target.createBrowserContext", {});
  const { targetId } = await b.zeg("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await b.zeg("Target.attachToTarget", { targetId, flatten: true });
  const s = (m, p) => b.zeg(m, p, sessionId);
  const scriptfouten = [];
  b.op(e => { if (e.sessionId === sessionId && e.method === "Runtime.exceptionThrown"){ const d = e.params.exceptionDetails; scriptfouten.push(d.exception && d.exception.description ? d.exception.description.split("\n").slice(0, 2).join(" | ") : d.text); } });
  await s("Runtime.enable"); await s("Page.enable");
  await s("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await s("Page.addScriptToEvaluateOnNewDocument", { source: VOOR });
  const js = async e => { const r = await s("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error("js: " + (r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text)); return r.result.value; };
  /* wacht tot iets waar is (hoogstens ms), anders false */
  const tot = async (expr, ms) => { const eind = Date.now() + (ms || 6000); while (Date.now() < eind){ if (await js("!!(" + expr + ")")) return true; await wacht(150); } return false; };
  const klik = sel => js("(function(){var x=document.querySelector(" + JSON.stringify(sel) + ");if(!x||x.disabled)return false;x.click();return true})()");
  const dicht = () => js("document.querySelectorAll('dialog[open]').forEach(function(x){x.close()});var k=document.getElementById('cbKlaag');if(k)k.remove();1");
  /* wat de server sinds het vorige punt terugstuurde: elke fout telt */
  let apiVan = 0;
  const apiFouten = async () => { const l = JSON.parse(await js("JSON.stringify(window.__api)")), nieuw = l.slice(apiVan); apiVan = l.length; return nieuw.filter(x => x.status >= 400 || x.fout); };
  const stap = async (naam, f) => {
    const voor = scriptfouten.length;
    let r; try { r = await f(); } catch (e){ r = "kon niet: " + e.message; }
    const api = await apiFouten(), sf = scriptfouten.slice(voor);
    if (sf.length) return meld(false, naam, "scriptfout: " + sf[0]);
    if (r && r !== true && typeof r === "string" && r.indexOf("let op") === 0) return meld(null, naam, r.slice(7));
    if (r !== true) return meld(false, naam, String(r));
    if (api.length) return meld(false, naam, "server: " + api.map(x => x.pad + " " + x.status + " " + x.fout).join("; "));
    meld(true, naam);
  };
  const naar = async scherm => {
    await dicht();
    const g = { huis: "huis", vragen: "vragen", opstelling: "team", transfers: "team", stand: "competitie", wedstrijd: "competitie", beker: "competitie", krant: "vereniging", erelijst: "vereniging", club: "vereniging" }[scherm];
    await klik('#cbTabs [data-g="' + g + '"]'); await wacht(250);
    if (await js("!!document.querySelector('#cbSub [data-s=\"" + scherm + "\"]')")) await klik('#cbSub [data-s="' + scherm + '"]');
    return tot("document.getElementById('cb-" + scherm + "') && !document.getElementById('cb-" + scherm + "').hidden && document.getElementById('cb-" + scherm + "').textContent.trim().length > 20", 8000);
  };

  await s("Page.navigate", { url: BASIS + "/leermiddelen/clubbaas.html?test=" + encodeURIComponent(CLUB) });
  await stap("de pagina laadt en toont de club", async () => (await tot("document.querySelector('#cbBalk .cb-club b')", 15000)) || "de kop met de clubnaam kwam niet");
  await dicht();

  /* 1: elk scherm opent en heeft inhoud */
  for (const sch of ["huis", "vragen", "opstelling", "transfers", "stand", "wedstrijd", "beker", "krant", "erelijst", "club"])
    await stap("scherm " + sch + " opent", async () => (await naar(sch)) || "het scherm bleef leeg");

  await stap("update 2.2 dicht: de oude krant en Competitie, geen nieuw bestand", async () => await js("CLUBBAAS.updateAan('2.2')") ? "let op: 2.2 staat op deze server al open" : (await js("!window.CBKRANT&&!window.CBCOMP&&!window.CBTRANS&&!document.querySelector('.kk-krant,.cp')")) || "er is al iets van 2.2 geladen");

  /* 2: een vraag beantwoorden en doorgaan */
  await stap("vraag: een antwoord kiezen geeft uitleg", async () => {
    if (!await naar("vragen")) return "het scherm Vragen opent niet";
    if (!await tot("document.querySelector('#cbVraag [data-k]') || document.querySelector('#cbTypIn')", 9000)) return "let op: er kwam geen vraag (wachttijd na een fout, of een keuze die eerst gemaakt moet worden)";
    if (await js("!!document.querySelector('#cbVraag [data-k]')")) await klik("#cbVraag [data-k]");
    else { await js("document.getElementById('cbTypIn').value='x';1"); await js("(function(){var f=document.querySelector('#cbTyp button');if(f)f.click();return 1})()"); }
    return (await tot("document.getElementById('cbUitleg') && document.getElementById('cbUitleg').textContent.trim().length > 3", 8000)) || "na het antwoord kwam er geen uitleg";
  });
  await stap("vraag: Volgende vraag werkt", async () => {
    if (!await js("!!document.getElementById('cbVolgende')")) return "let op: geen knop Volgende vraag (er was geen vraag)";
    await klik("#cbVolgende");
    return (await tot("document.querySelector('#cbVraag [data-k]') || document.querySelector('#cbTypIn') || /wacht|even/i.test(document.getElementById('cb-vragen').textContent)", 9000)) || "er kwam geen nieuwe vraag";
  });

  /* 3: de opstelling: de knop voor de beste elf */
  await stap("opstelling: het veld en de selectie staan er", async () => {
    if (!await naar("opstelling")) return "het scherm Opstelling opent niet";
    return (await tot("document.querySelectorAll('#cb-opstelling [data-sp], #cb-opstelling [data-speler], #cb-opstelling .cb-sp').length >= 11 || document.querySelectorAll('#cb-opstelling button').length >= 11", 6000)) || "minder dan elf spelers of knoppen op het scherm";
  });

  /* 4: een bod doen bij een andere club: de knop moet de speler meesturen */
  await stap("transfers: Bod doen en Voorstel sturen", async () => {
    if (!await naar("transfers")) return "het scherm Transfers opent niet";
    if (!await tot("document.querySelector('[data-vsopen]')", 7000)) return "let op: geen knop Bod doen (geen andere leerlingclub, markt dicht of weekgrens bereikt)";
    await klik("[data-vsopen]");
    if (!await tot("document.querySelector('[data-vsstuur]')", 4000)) return "het bodformulier ging niet open";
    apiVan = JSON.parse(await js("JSON.stringify(window.__api)")).length;
    await klik("[data-vsstuur]"); await wacht(2500);
    const l = JSON.parse(await js("JSON.stringify(window.__api)")).slice(apiVan).filter(x => x.pad.indexOf("/voorstel") === 0); apiVan += 99;
    if (!l.length) return "let op: de knop stuurde niets (te weinig munten of een bedrag buiten de grenzen)";
    if (/speelt niet meer|kies een speler/.test(l[0].fout)) return "de knop stuurt de speler niet mee: " + l[0].fout;
    return l[0].fout ? "let op: de server weigerde het bod met een gewone reden: " + l[0].fout : true;
  });

  /* 5: het tenue: een kleur kiezen en opslaan */
  /* vanaf 8 januari 2027 staat hier het Clubatelier (zie onderaan) */
  const atelierAan = await js("!!(window.CLUBBAAS&&CLUBBAAS.atelierOpen())");
  if (!atelierAan) await stap("tenue: opslaan zonder foutmelding", async () => {
    if (!await naar("club")) return "het scherm Tenue en logo opent niet";
    await klik('[data-kasttab="kleuren"]'); await wacht(300);
    if (!await js("!!document.getElementById('cbTenueBewaar')")) return "de knop Opslaan ontbreekt";
    await klik("#cbTenueBewaar"); await wacht(2000);
    return await js("(function(){var f=document.getElementById('cbTenueFout');return f&&!f.hidden?('foutmelding: '+f.textContent):true})()");
  });
  if (!atelierAan) await stap("tenue: het tabblad Logo toont de emblemen", async () => {
    await klik('[data-kasttab="logo"]'); await wacht(400);
    return (await js("document.querySelectorAll('[data-embleem]').length")) >= 8 || "minder dan acht emblemen";
  });

  /* 6: een wedstrijd terugkijken */
  await stap("wedstrijd: terugkijken start", async () => {
    if (!await naar("wedstrijd")) return "het scherm Wedstrijd opent niet";
    if (!await tot("document.querySelector('#cb-wedstrijd [data-kijk], #cb-wedstrijd .cb-lens, #cbTv, #cbLens')", 6000)) return "let op: er is nog geen wedstrijd om terug te kijken";
    return true;
  });

  /* 7: de krant en de uitleg */
  /* (snel 3) onder de intro en onder een goal in 3D staat het veld stil; daarna moet het er weer precies staan */
  await stap("wedstrijd: het veld is terug na de intro en na een goal in 3D", async () => {
    await naar("wedstrijd"); const zicht = "getComputedStyle(document.getElementById('cbStadion')).visibility==='visible'&&!document.getElementById('cbLens').classList.contains('cb-introkaan')";
    if (!await js("!!document.getElementById('cbStadion')")) return null;
    if (await tot("document.querySelector('.cbi-over')", 1500)){ await klik(".cbi-over"); await wacht(700); }
    if (!await tot(zicht, 4000)) return "het veld blijft verborgen na de intro";
    if (!await tot("window.CBWED&&CBWED.segs&&(CBWED.segs.filter(function(x){return x.soort==='herhaal'&&x.mom.s==='goal'}).length===0||CBWED.d3&&CBWED.d3.staat()==='klaar')", 25000)) return true;
    const mis = await js(`(async function(){var s=CBWED.segs.filter(function(x){return x.soort==='herhaal'&&x.mom.s==='goal'})[0];if(!s)return '';var rust=function(ms){return new Promise(function(k){setTimeout(k,ms)})},plek=function(){return [].map.call(document.querySelectorAll('#cbStadion .cb-man'),function(e){return e.style.transform+e.style.opacity})},stil=0,t0=performance.now();
      CBWED.t=s.start-.2;CBWED.snap=true;CBWED.speelt=true;while(CBWED.t<s.start+s.d+.1&&performance.now()-t0<20000){if(CBWED.stilDom)stil++;await new Promise(requestAnimationFrame)}
      CBWED.speelt=false;var t=CBWED.t;await rust(900);var a=plek();CBWED.t=t;CBWED.snap=true;await rust(900);var b=plek();
      if(!(${zicht}))return 'het veld blijft verborgen na een goal in 3D';if(!stil)return 'het veld eronder stond niet stil';return a.length<22||a.join()!==b.join()?'de spelers staan na de goal op een andere plek':''})()`);
    return !mis || mis;
  });
  /* (snel 2) een knipoog is een vaste stand: bij pauze en na het eindsignaal moeten alle ogen open zijn */
  await stap("wedstrijd: geen dichte ogen bij pauze en na het eindsignaal", async () => {
    if (!await js("!!(window.CBWED&&CBWED.segs&&document.getElementById('cbPauze'))")) return null;
    const mis = await js(`(async function(){var rust=function(ms){return new Promise(function(k){setTimeout(k,ms)})},n=function(){return document.querySelectorAll('.cb-man.knipt').length},gezien=0,s=CBWED;s.t=1;s.snap=true;
      for(var i=0;i<4;i++){s.speelt=true;for(var j=0;j<200&&!n();j++)await rust(16);if(n())gezien++;s.speelt=false;await rust(300);if(n())return 'bij pauze heeft een speler dichte ogen'}
      if(!gezien)return 'er knipperde niemand';s.speelt=true;for(var j=0;j<200&&!n();j++)await rust(16);s.t=s.totaal-.02;await rust(700);return n()?'na het eindsignaal heeft een speler dichte ogen':''})()`);
    return !mis || mis;
  });
  await stap("krant: er staat een artikel", async () => {
    if (!await naar("krant")) return "het scherm Krant opent niet";
    return (await js("document.querySelectorAll('#cb-krant article, #cb-krant .kr-art, #cb-krant h3').length")) > 0 || "let op: de krant is nog leeg";
  });
  await stap("clubhuis: de uitleg over munten opent", async () => {
    if (!await naar("huis")) return "het clubhuis opent niet";
    await klik('#cbBalk [data-uitleg="munten"]');
    const ok = await tot("document.querySelector('dialog[open]')", 3000); await dicht();
    return ok || "het uitlegvenster ging niet open";
  });

  /* 8: de telefoon: niets mag breder zijn dan het scherm */
  await s("Emulation.setDeviceMetricsOverride", { width: 375, height: 760, deviceScaleFactor: 1, mobile: true });
  await wacht(600);
  for (const sch of ["huis", "vragen", "opstelling", "transfers", "stand", "club"])
    await stap("telefoon: " + sch + " past in de breedte", async () => {
      if (!await naar(sch)) return "het scherm opent niet";
      const br = await js("document.documentElement.scrollWidth");
      return br <= 376 || "de pagina is " + br + " breed op een scherm van 375";
    });

  /* 8b: de krant en de Competitie van update 2.2. De update gaat alleen in deze pagina open */
  await s("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  const inNu = async (scherm, wat) => { if (!await naar(scherm)) return false; return tot("document.querySelector('" + wat + "')", 9000); };
  const VAST = "document.documentElement.scrollWidth<=innerWidth+1||('de pagina is '+document.documentElement.scrollWidth+' breed')";
  await stap("2.2: het clubhuis opent met de update open", async () => { await naar("krant"); await naar("huis"); /* laatst was de krant: zo opent de groep Vereniging straks niet even het atelier */ await js("CLUBBAAS.zetUpdates({'2.1':{aan:1},'2.2':{aan:1}});CLUBBAAS.zetUpdates=function(){};window.__apiVoor=window.__api.length;1"); return (await naar("huis")) || "het clubhuis bleef leeg"; });
  await stap("2.2: gaat de update open terwijl de pagina open staat, dan haalt hij zichzelf opnieuw op", async () => {
    if (!await tot("window.__api.slice(window.__apiVoor).some(function(x){return /^\\/?\\?licht=1/.test(x.pad)})", 12000)) return "de pagina haalde niets op: " + await js("window.__api.slice(window.__apiVoor).map(function(x){return x.pad}).join(' ')");
    await wacht(500); await naar("opstelling"); return (await tot("window.CBUITLEG&&/Fitheid vooruit/.test(document.getElementById('cb-opstelling').textContent)", 6000)) || "Fitheid vooruit ontbreekt bij Opstelling";
  });
  await stap("2.2 krant: vier pagina's", async () => {
    if (!await inNu("krant", ".kk-krant")) return "de nieuwe krant kwam niet";
    if (!await js("!!document.querySelector('.kk-krant [data-kkp]')")) return "let op: de krant is nog dicht (een wedstrijd die niet bekeken is, of nog geen artikelen)";
    for (const n of [1, 2, 3, 4]){ if (!await klik('.kk-krant [data-kkp="' + n + '"]')) continue; await wacht(350); const b = await js(VAST); if (b !== true) return "pagina " + n + ": " + b; const x = await js("(document.querySelector('.kk-krant').innerText.match(/undefined|NaN|\\[object/)||[''])[0]"); if (x) return "pagina " + n + ": er staat " + x; }
    return true;
  });
  await stap("2.2 krant: voorspellen brengt je naar de voorspelknoppen", async () => {
    await klik('.kk-krant [data-kkp="2"]'); await wacht(300);
    if (await js("!!document.querySelector('.kk-krant [data-naar=\"stand\"][data-job],.kk-krant .kk-kn[data-naar=\"stand\"]')")) return "een voorspelknop gaat naar Stand";
    if (!await klik('.kk-krant [data-job="voorspel"]')) return "let op: geen voorspelknop in deze krant";
    return (await tot("document.querySelector('#cb-wedstrijd .cp-vsp')", 6000)) || "er kwam geen voorspelvak";
  });
  await stap("2.2 krant: een verslag openen, de lijn met goals klopt", async () => {
    if (!await inNu("krant", ".kk-krant")) return "de krant kwam niet"; let gezien = 0;
    for (const n of [1, 2]){
      await klik('.kk-krant [data-kkp="' + n + '"]'); await wacht(300); const l = await js("[...new Set([...document.querySelectorAll('.kk-krant [data-kka]')].map(x=>x.getAttribute('data-kka')))]");
      for (const a of l.slice(0, 8)){
        await klik('.kk-krant [data-kkp="' + n + '"]'); await wacht(150); if (!await klik('.kk-krant [data-kka="' + a + '"]')) continue; await wacht(200);
        if (!await tot("document.querySelector('.kk-lijn .kk-g')", 1200)){ await klik("[data-kksluit]"); await wacht(150); continue; } gezien++;
        const mis = await js("(function(){var l=[...document.querySelectorAll('.kk-lijn .kk-g')].map(x=>[x.className,x.querySelector('[title]').getBoundingClientRect(),x.innerText.replace(/\\s+/g,' ')]);for(var i=0;i<l.length;i++)for(var j=i+1;j<l.length;j++)if(l[i][0]===l[j][0]&&l[i][1].left<l[j][1].right-1&&l[j][1].left<l[i][1].right-1)return l[i][2]+' en '+l[j][2];return ''})()");
        if (mis) return "goals staan over elkaar: " + mis; await klik("[data-kksluit]"); await wacht(150);
      }
    }
    return gezien ? true : "let op: geen verslag met goals in de krant";
  });
  await stap("2.2 stand: tabel, clubkaart en waar je voor speelt", async () => {
    if (!await inNu("stand", "#cb-stand .cp")) return "de nieuwe stand kwam niet";
    if (!await klik("#cb-stand [data-cpclub] button, #cb-stand button[data-cpclub]")) return "geen club om op te klikken";
    const ok = await tot("document.querySelector('#cpVenster[open]')", 3000); await dicht(); if (!ok) return "de clubkaart ging niet open"; return js(VAST);
  });
  await stap("2.2 wedstrijden: rondes, agenda en terug", async () => {
    if (!await inNu("wedstrijd", "#cpRail")) return "de rondes kwamen niet";
    await klik('[data-cpwmode="agenda"]'); if (!await tot("document.querySelector('.ka-strook')", 3000)) return "de agenda kwam niet";
    await klik('[data-cpwmode="ronde"]'); return (await tot("document.querySelector('#cpRail')", 3000)) || "terug naar de ronde lukte niet";
  });
  await stap("2.2 wedstrijd kijken: een paneel tegelijk en de knop terug in beeld", async () => {
    for (let i = 0; i < 3 && !await js("!!document.querySelector('#cb-wedstrijd .cp-uitsl [data-kijk]')"); i++){ await klik("#cpRail [data-cpronde]"); await wacht(500); }
    if (!await js("(function(){var k=document.querySelector('#cb-wedstrijd .cp-uitsl [data-kijk]');if(!k)return false;document.body.style.minHeight='2400px';window.scrollTo({top:900,behavior:'instant'});k.click();return true})()")) return "let op: geen gespeelde wedstrijd om te kijken";
    if (!await tot("document.querySelector('.cp-kijkkop')&&document.querySelector('.cp-vtabs')", 12000)) return "de wedstrijd kwam niet"; await wacht(700);
    if (await js("document.body.style.minHeight='';scrollY>600")) return "de pagina bleef naar beneden staan";
    if (!await js("(function(){var k=document.querySelector('.cp-kijkkop button'),r=k.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!x&&k.contains(x)})()")) return "de knop terug staat niet in beeld";
    const los = await js("(function(){var n=document.getElementById('cbNaWed');n.hidden=false;return new Promise(function(k){setTimeout(function(){k(['verslag','cijfers','na'].map(function(t){document.querySelector('[data-cpvtab=\"'+t+'\"]').click();return [].slice.call(document.querySelectorAll('.cp-naast>[data-cppan]')).filter(function(x){return x.offsetHeight>0}).map(function(x){return x.getAttribute('data-cppan')}).join('+')}).join(' '))},400)})})()");
    if (los !== "verslag cijfers na") return "zichtbaar per knop: " + los;
    await klik("[data-cpterug]"); return (await tot("document.querySelector('#cpRail')", 5000)) || "de knop terug werkt niet";
  });
  await stap("2.2 beker: elke beker opent", async () => {
    await js("if(CBKERN.liga.kerst)localStorage.setItem('cb-loting-'+CBKERN.liga.kerst.v,'1');1");
    if (!await inNu("beker", "#cb-beker .cp")) return "de beker kwam niet";
    for (const x of await js("[...document.querySelectorAll('[data-cpbk]')].map(x=>x.getAttribute('data-cpbk'))")){ await klik('[data-cpbk="' + x + '"]'); await wacht(300); const t = await js("(document.querySelector('#cb-beker').innerText.match(/undefined|NaN|\\[object/)||[''])[0]"), b = await js(VAST); if (t || b !== true) return x + ": " + (t || b); }
    return true;
  });
  await stap("2.2 transfers: alle delen openen, en kopen of verkopen vraagt eerst", async () => {
    if (!await inNu("transfers", "#cb-transfers .tm .nu")) return "het nieuwe transferscherm kwam niet"; if (!await tot("!/cb-sk/.test(document.getElementById('tmIn').innerHTML)", 6000)) return "de spelers komen niet binnen";
    for (const tab of ["kopen", "selectie", "andere"]){
      await klik('#tm-' + tab); await wacht(200); const n = tab === "kopen" ? await js("document.querySelectorAll('.kz button').length") : 1;
      for (let i = 0; i < n; i++){ if (tab === "kopen") await js("document.querySelectorAll('.kz button')[" + i + "].click();1"); await wacht(150); const x = await js("(document.getElementById('tmIn').innerText.match(/undefined|NaN|\\[object/)||[''])[0]"), b = await js(VAST); if (x || b !== true) return tab + " " + i + ": " + (x || b); }
    }
    await klik("#tm-selectie"); await wacht(200); if (!await klik("#cb-transfers .eig .rj")) return "geen speler in de selectie"; if (!await tot("document.querySelector('#tmDlg[open] .ekop')", 2000)) return "de speler ging niet open";
    if (await klik('#tmDlg [data-a="verkoop"]')){ if (!await tot("document.querySelector('#tmDlg .zeker')", 2000)) return "verkopen vraagt niet eerst om een ja"; }
    await klik('#tmDlg [data-a="sluit"]'); await wacht(150); return (await js("!document.getElementById('tmDlg').open")) || "het venster sluit niet";
  });
  await stap("2.2 digibord: begint dicht, gaat open en sluit", async () => {
    if (!await inNu("stand", "[data-cpbord]")) return "let op: nog geen ronde voor het digibord"; await klik("#cb-stand [data-cpbord]");
    if (!await tot("document.querySelector('#cpBord .cp-bord')", 4000)) return "het digibord ging niet open"; if (await js("document.querySelectorAll('#cpBord .cp-br li.cp-o').length")) return "er staan al uitslagen open";
    if (await klik('#cpBord [data-cponthul="1"]')){ await wacht(300); if (await js("document.querySelectorAll('#cpBord .cp-br li.cp-o').length") !== 1) return "er ging niet precies een uitslag open"; }
    await klik("[data-cpborddicht]"); return (await js("!document.getElementById('cpBord')")) || "het digibord sluit niet";
  });
  await s("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await wacht(400);
  for (const [sch, wat] of [["krant", ".kk-krant"], ["stand", "#cb-stand .cp"], ["wedstrijd", "#cpRail"], ["beker", "#cb-beker .cp"], ["transfers", "#cb-transfers .tm .nu"]])
    await stap("2.2 telefoon: " + sch + " past in de breedte", async () => (await inNu(sch, wat)) ? js("(function(){var r=[...document.querySelectorAll('#cb-" + sch + " .cp-wissel button')].filter(x=>x.offsetWidth&&x.getBoundingClientRect().right>x.parentNode.getBoundingClientRect().right+1)[0];return r?'knop valt buiten de rij: '+r.textContent:" + VAST + "})()") : "het scherm opent niet");

  /* 8c: Grotere letters: elk venster van Competitie past op het scherm en de knoppen zijn te bereiken */
  for (const [br, ho] of [[390, 844], [1366, 768]])
    await stap("2.2 grotere letters: vensters passen op " + br + "x" + ho, async () => {
      await s("Emulation.setDeviceMetricsOverride", { width: br, height: ho, deviceScaleFactor: 1, mobile: br < 700 }); await wacht(300);
      if (!await inNu("stand", "#cb-stand .cp")) return "de stand kwam niet";
      await js("document.documentElement.classList.add('cb-ruim');1"); const mis = [];
      for (const sel of ["#cb-stand tr:not(.cp-ik) button[data-cpclub]", "#cb-stand [data-cpdoe=regels]", "#cb-stand [data-cpdoe=seizoen]"]){
        if (!await klik(sel)) continue; if (!await tot("document.querySelector('#cpVenster[open]')", 3000)){ mis.push(sel + " gaat niet open"); continue; }
        const x = await js("(function(){var d=document.getElementById('cpVenster'),r=d.getBoundingClientRect(),k=d.querySelector('[data-cpdicht]').getBoundingClientRect(),u=[];if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)u.push('venster '+[r.left,r.top,r.right,r.bottom].map(Math.round));if(k.right>innerWidth||k.top<0)u.push('sluitknop op '+Math.round(k.right));if(d.scrollWidth>d.clientWidth+1)u.push('inhoud '+d.scrollWidth+' in '+d.clientWidth);d.scrollTop=1e5;var l=d.querySelector('.cp-dlg').lastElementChild.getBoundingClientRect();if(l.bottom>innerHeight+1)u.push('onderkant op '+Math.round(l.bottom));return u.join(', ')})()");
        if (x) mis.push(sel + ": " + x); await dicht(); await wacht(150);
      }
      await js("document.documentElement.classList.remove('cb-ruim');1"); return !mis.length || mis.join("; ");
    });

  /* 8d: een wedstrijd die je nog niet zag, verraadt nergens de uitslag. De laatste ronde krijgt in de pagina een ander kenmerk, en is dan ongezien */
  await stap("2.2 geen spoilers: pers, vorm, erelijst en Derbybeker wachten op je wedstrijd", async () => {
    const kan = await js("(function(){var K=CBKERN,c=K.club,r=(K.liga.programma||[]).filter(function(x){return x.uitslag&&!x.vrij&&!x.t&&!x.niet}).pop();if(!r)return 0;window.__spoil=JSON.stringify([c.nieuws,c.rivaal,c.vormlijst,c.persWed]);window.__spoilR=[r,r.uitslag.dag];var oud=r.uitslag.dag;r.uitslag.dag='proef';(c.vormlijst||[]).forEach(function(x){if(x.dag===oud)x.dag='proef'});c.rivaal=c.rivaal||{naam:r.naam,w:0,g:0,v:0,kan:0};c.rivaal.naam=r.naam;c.persWed={ronde:K.liga.ronde,u:'v',tegen:r.naam,thuis:r.thuis,voor:0,tegenGoals:9};var t=K.nu();c.nieuws=[{t:t,s:'derbybeker',naam:r.naam,kwijt:true},{t:t,s:'wedstrijd',ronde:r.ronde,dag:'proef',div:r.uitslag.div,m:r.uitslag.m,tegen:r.naam,thuis:r.thuis,voor:0,tegenGoals:9,u:'v',munten:1,goals:[],derby:true}];return r.ronde})()");
    if (!kan) return "let op: nog geen gespeelde wedstrijd"; const mis = [];
    await naar("huis"); const huis = await js("document.getElementById('cb-huis').textContent");
    if (/De pers wil weten/.test(huis)) mis.push("de pers"); if (/Derbybeker gaat naar/.test(huis)) mis.push("de Derbybeker in het nieuws"); if (!/laatste derby nog niet gezien/.test(huis)) mis.push("de rivaalkaart");
    await naar("opstelling"); if (await js("[].some.call(document.querySelectorAll('.cb-vormrij i'),function(x){return x.title.indexOf('Ronde " + kan + ":')===0})")) mis.push("Vorm bij Opstelling");
    await naar("erelijst"); if (await js("/\\d+e met \\d+ punten/.test((document.querySelector('.cb-gs .nu')||{}).textContent||'')")) mis.push("de stand op de Erelijst"); if (await js("!!document.querySelector('.cb-records')")) mis.push("de clubrecords");
    /* dezelfde wedstrijd, maar jullie waren toen nog geen rivalen */
    await js("CBKERN.club.nieuws[1].derby=false;1"); await naar("huis"); if (await js("/laatste derby nog niet gezien/.test(document.getElementById('cb-huis').textContent)")) mis.push("een gewone wedstrijd heet een derby");
    await naar("krant"); /* anders opent Vereniging straks even de erelijst, en die vraagt de server om iets dat daar nog dicht is */
    await js("(function(){var c=CBKERN.club,o=JSON.parse(__spoil);c.nieuws=o[0];c.rivaal=o[1];c.vormlijst=o[2];c.persWed=o[3];__spoilR[0].uitslag.dag=__spoilR[1]})();1"); await naar("huis");
    return !mis.length || "verklapt of klopt niet: " + mis.join(", ");
  });
  await stap("2.2 clubhuis: een blessure noemt de bekerwedstrijd die iemand mist", async () => {
    const z = await js("(function(){var K=CBKERN,l=K.liga,c=K.club,o=l.tegen,s=c.spelers.filter(function(x){return x.id===(c.basis||[])[1]})[0];if(!s)return '';var w=c.spelers.map(function(x){return [x,x.blessure,x.geschorst,x.academie]});w.forEach(function(q){q[0].blessure=0;q[0].geschorst=0;q[0].academie=0});l.tegen=Object.assign({},o,{beker:'Klassenbeker',vrij:false,tijd:K.nu()+36e5});s.blessure=K.nu()+9*864e5;window.__bl=function(){l.tegen=o;w.forEach(function(q){q[0].blessure=q[1];q[0].geschorst=q[2];q[0].academie=q[3]})};return s.naam})()");
    if (!z) return "let op: geen basisspeler gevonden"; await naar("huis"); const h = await js("document.getElementById('cb-huis').textContent"); await js("__bl();1"); await naar("huis");
    return h.indexOf(z + " is geblesseerd tot") < 0 ? "let op: een andere speler stond vooraan" : new RegExp(z + " is geblesseerd tot [^)]*mist de bekerwedstrijd van").test(h) || "de bekerwedstrijd staat er niet bij";
  });
  await s("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await wacht(300);

  /* 8e: de Lentebeker. De testworker loot en speelt een heel toernooi (/test/lente); daarna is alles weer weg. Vanaf acht clubs */
  const lente = async o => js("fetch('/api/clubbaas/test/lente?test=" + encodeURIComponent(CLUB) + "',{method:'POST',headers:{'content-type':'application/json'},body:'" + JSON.stringify(o || {}) + "'}).then(function(r){return r.json()}).then(function(j){return j.lente?{klaar:!!j.lente.klaar,ko:!!j.lente.ko}:null})");
  const lenteOpen = async () => { await s("Page.navigate", { url: BASIS + "/leermiddelen/clubbaas.html?test=" + encodeURIComponent(CLUB) }); apiVan = 0; if (!await tot("window.CBKERN&&CBKERN.liga&&CBKERN.liga.lente&&window.CBLENTE", 20000)) return false; await js("CLUBBAAS.zetUpdates({'2.1':{aan:1},'2.2':{aan:1}});CLUBBAAS.zetUpdates=function(){};1"); await dicht(); await js("CBKERN.bekerSoort='lente';CBKERN.naar('beker','ronde')"); return tot("document.querySelector('#cb-beker .ll-weg')", 8000); };
  const ALLESGEZIEN = "CBKERN.club.nieuws.filter(function(x){return x.lente&&x.dag}).forEach(function(x){CBKERN.markeer(x.dag+'|'+x.div+'|'+x.m)});var f=CBLENTE.maak(CBKERN.liga.lente).fin;if(f)CBKERN.markeer(f);CBKERN.naar('beker','ronde');1";
  await s("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }); let lenteKan = false;
  await stap("lentebeker: je poule staat er en de loting opent, gaat naar de uitslag en sluit", async () => {
    await lente({ weg: 1 }); if (!await lente({ loot: 1 })) return "let op: geen loting (minder dan acht clubs op deze testworker)"; lenteKan = true;
    if (!await lenteOpen()) return "het scherm kwam niet"; if (!await js("!!document.querySelector('#cb-beker .ll-poule tr.ik')")) return "je eigen poule ontbreekt"; const v = await js(VAST); if (v !== true) return v;
    await klik("[data-lenteloting]"); if (!await tot("CBKERN.lot&&document.querySelector('.cb-lot.lente .l-achter')", 8000)) return "de loting opent niet";
    await klik("#cbLotKlaar"); await wacht(500); const n = await js("[CBKERN.liga.lente.clubs.length,document.querySelectorAll('.cb-lot-plek.vol').length].join()"); if (n.split(",")[0] !== n.split(",")[1]) return "niet elke club heeft een plek: " + n;
    await klik("#cbLotSluit"); return (await js("!CBKERN.lot&&!document.querySelector('.cb-lot')&&!document.documentElement.classList.contains('cb-lot-open')")) || "de loting sluit niet";
  });
  if (lenteKan) await stap("lentebeker: het schema, zoeken en de andere beker", async () => {
    for (let i = 0; i < 4; i++) await lente(); if (!await lenteOpen()) return "het scherm kwam niet"; await js(ALLESGEZIEN); if (!await tot("document.querySelector('#clSchema .ll-boom')", 5000)) return "het schema ontbreekt";
    const nm = await js("(function(){var x=CBKERN.liga.lente,c=x.zilver.rondes[0].wed[0][0];return x.clubs[c].naam})()"); await js("(function(n){var i=document.getElementById('clZoekS');i.value=n;i.dispatchEvent(new Event('input',{bubbles:true}))})(" + JSON.stringify(nm) + ");1");
    if (!await js("document.querySelector('[data-lentetab=zilver]').getAttribute('aria-pressed')==='true'&&document.querySelector('#clSchema .ll-boom').textContent.indexOf(" + JSON.stringify(nm) + ")>=0")) return "zoeken brengt je niet naar die club"; await klik("[data-lentetab=goud]");
    if (!await js("document.querySelector('[data-lentetab=goud]').getAttribute('aria-pressed')==='true'")) return "de knop Lentebeker werkt niet"; const t = await js("(document.querySelector('#cb-beker').innerText.match(/undefined|NaN|\\[object/)||[''])[0]"); return t ? "er staat " + t : js(VAST);
  });
  if (lenteKan) await stap("lentebeker: de huldiging opent en sluit", async () => {
    for (let i = 0; i < 12; i++) if ((await lente() || {}).klaar) break; if (!await lenteOpen()) return "het scherm kwam niet"; await js(ALLESGEZIEN);
    if (!await tot("document.querySelector('#cb-beker [data-lentehulde]')", 5000)) return "de knop ontbreekt"; await klik("#cb-beker [data-lentehulde]"); if (!await tot("document.querySelector('.lh')&&document.querySelector('.lh').dataset.stap==='0'", 25000)) return "de huldiging begint niet";
    for (let i = 0; i < 4; i++){ await klik(".lh [data-d=verder]"); await wacht(250); } const w = await js("document.querySelector('.lh').dataset.stap==='4'&&document.querySelector('.lh-club b').textContent===CBKERN.liga.lente.hulde.goud[0].club.naam"); await klik(".lh [data-d=dicht]"); return w ? (await js("!document.querySelector('.lh')")) || "hij sluit niet" : "de winnaar klopt niet";
  });
  for (const [sch, br, ho] of lenteKan ? [["telefoon", 390, 844]] : []) await stap("lentebeker: past op een " + sch, async () => { await s("Emulation.setDeviceMetricsOverride", { width: br, height: ho, deviceScaleFactor: 1, mobile: true }); await wacht(500); return js(VAST); });
  if (lenteKan){ await lente({ weg: 1 }); await s("Page.navigate", { url: BASIS + "/leermiddelen/clubbaas.html?test=" + encodeURIComponent(CLUB) }); await tot("document.querySelector('#cbBalk .cb-club b')", 15000); apiVan = 0; await dicht(); }

  /* 9: de embleemtafel van het Clubatelier. De update gaat alleen in deze pagina open en er wordt niets opgeslagen. Tafel, knoppen en keuzes
     mogen elkaar op geen enkel scherm raken */
  await stap("atelier: de embleemtafel opent", async () => {
    await naar("huis"); await js("CLUBBAAS.zetUpdates({'2.1':{aan:1},'2.2':{aan:1}});CLUBBAAS.zetUpdates=function(){};1");
    await naar("club"); if (!await tot("window.ATELIER&&ATELIER.isOpen()&&document.querySelector('.atl').dataset.klaar", 40000)) return "het Clubatelier gaat niet open";
    await klik('[data-d="deel:logo"],[data-d="deel:embleem"]'); await wacht(1500); await klik("[data-doe=lagen]"); await wacht(500);
    /* voor 8 januari geeft de server hier terecht 409: voor hem is de update nog dicht */
    const af = (await apiFouten()).filter(x => !(x.pad.indexOf("/ontwerpen") === 0 && x.status === 409)); if (af.length) return "server: " + af.map(x => x.pad + " " + x.fout).join("; ");
    return (await js("!document.getElementById('et').hidden&&!!document.getElementById('et-balk').offsetWidth")) || "de tafel blijft dicht";
  });
  for (const [br, ho] of [[1366, 768], [1024, 600], [961, 700], [960, 600], [768, 1024], [844, 390], [915, 412], [390, 844]])
    await stap("atelier: niets over elkaar op " + br + "x" + ho, async () => {
      await s("Emulation.setDeviceMetricsOverride", { width: br, height: ho, deviceScaleFactor: 1, mobile: br !== 1366 }); await wacht(700);
      const mis = await js(`(function(){var R=function(i){var r=document.getElementById(i).getBoundingClientRect();return r.width?r:null},v={tafel:R('et-tafel'),knoppen:R('et-balk'),keuzes:R('et-keuze'),lagen:R('et-lagen')},n=Object.keys(v),uit=[];
        function raak(a,b){return a&&b&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1}
        n.forEach(function(a,i){n.slice(i+1).forEach(function(b){if(raak(v[a],v[b]))uit.push(a+' en '+b)});if(!v[a]||v[a].right>innerWidth+1||v[a].height<44)uit.push(a+' past niet')});
        document.querySelectorAll('#et-balk button').forEach(function(k){var r=k.getBoundingClientRect();if(r.width&&raak(r,v.keuzes))uit.push('knop '+k.getAttribute('aria-label'))});
        document.querySelectorAll('#et-lagen [data-laag]').forEach(function(k){if(!k.innerText.trim())uit.push('laag zonder naam: '+k.dataset.laag)});return uit.join(', ')})()`);
      return !mis || mis;
    });

  try { await b.zeg("Target.closeTarget", { targetId }); await b.zeg("Target.disposeBrowserContext", { browserContextId }); } catch (e){}
  b.dicht();
  const fout = uit.filter(x => x.ok === false), letop = uit.filter(x => x.ok === null);
  console.log("\n" + (fout.length ? fout.length + " van de " + uit.length + " punten klopt niet." : "Alle " + uit.length + " punten kloppen.") + (letop.length ? " " + letop.length + " keer 'let op': dat punt kon nu niet getest worden." : ""));
  process.exit(fout.length ? 1 : 0);
})().catch(e => { console.error("De schermtest stopte: " + e.message); process.exit(1); });
