/* Schermtest voor Clubbaas: klikt de belangrijkste knoppen aan in een echte browser. Draaien voor elke release.

     node server/test-clubbaas-scherm.mjs                          testclub q2 op http://127.0.0.1:8787
     node server/test-clubbaas-scherm.mjs http://127.0.0.1:8787 q3  een andere testclub

   Nodig: de lokale testworker (npx wrangler dev --port 8787) en een Edge of Chrome met --remote-debugging-port=9222
   (headless mag, altijd met --mute-audio). Op de echte site werkt dit niet: daar bestaat ?test= niet.

   De servertest (test-clubbaas.mjs) ziet niet of een knop de goede gegevens meestuurt. Zo stond de knop Voorstel sturen
   vijf versies kapot. Deze test opent elk scherm, klikt de knoppen aan die een leerling elke dag gebruikt en kijkt of er
   een scriptfout komt, of de server een fout teruggeeft, en of het scherm daarna klopt.
   Hij verandert de testclub: hij beantwoordt een vraag, slaat het tenue op en doet (als het kan) een bod.
   Sluit af met code 1 als er iets niet klopt. */
const BASIS = process.argv[2] || "http://127.0.0.1:8787", CLUB = process.argv[3] || "q2";
const wacht = ms => new Promise(k => setTimeout(k, ms));
const uit = [];
const meld = (ok, naam, extra) => { uit.push({ ok, naam, extra: extra || "" }); console.log((ok === true ? "ok    " : ok === null ? "let op" : "FOUT  ") + " " + naam + (extra ? " : " + extra : "")); };

function verbind(adres){
  return new Promise((klaar, mis) => {
    const ws = new WebSocket(adres); let nr = 0; const open = new Map(), luister = [];
    ws.onopen = () => klaar({ zeg, op: f => luister.push(f), dicht: () => ws.close() });
    ws.onerror = () => mis(new Error("geen browser op poort 9222"));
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
  try { v = await (await fetch("http://127.0.0.1:9222/json/version")).json(); }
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
