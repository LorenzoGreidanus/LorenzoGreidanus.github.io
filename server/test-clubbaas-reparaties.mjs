/* Test voor de zes reparaties van v808, zonder server en zonder browser:

     node server/test-clubbaas-reparaties.mjs
     node server/test-clubbaas-reparaties.mjs http://127.0.0.1:8787 9222 <lokale beheersleutel>     klikt ook in Beheer, Regelen en kijkt op de telefoon

   1 klokkijken zonder onmogelijke tijden, 2 de borden tellen als Cijfers, 3 de wissellijst op wat een speler op die plek waard is,
   4 geblesseerd of geschorst te zien op de telefoon, 5 de meldingen in Beheer, 6 de tekst van de prestaties. Code 1 bij een fout. */
import { readFileSync } from "node:fs";
import vm from "node:vm";
const lees = f => readFileSync(new URL("../leermiddelen/" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n"), fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
/* een functie uit een script knippen: van de kop tot de afsluitende accolade op dezelfde inspringing */
const knip = (bron, naam) => { const m = new RegExp("^( *)function " + naam + "\\([\\s\\S]*?(?:\\n\\1\\}|\\}(?=\\n))", "m").exec(bron); if (!m) throw new Error("functie " + naam + " niet gevonden"); const regel = m[0].split("\n")[0]; return /\}$/.test(regel) ? regel : new RegExp("^( *)function " + naam + "\\([\\s\\S]*?\\n\\1\\}", "m").exec(bron)[0]; };

/* ---------- 1. klokkijken ---------- */
const TIJD = /^(1[0-2]|[1-9]):[0-5]\d$/, minuut = t => { const [u, m] = t.split(":").map(Number); return u % 12 * 60 + m; };
const rijen = JSON.parse(lees("stad-vragen/reken.json")).rijen.filter(r => r[4] === "klok");
klopt(rijen.length === 89, "er zijn " + rijen.length + " klokvragen in reken.json, geen 89");
rijen.forEach(r => klopt(r[1].every(o => TIJD.test(o)) && new Set(r[1]).size === 4 && r[3].includes(": " + r[1][r[2]] + "."), "klokvraag klopt niet: " + JSON.stringify(r[1])));
{ const ctx = { console, Math, JSON, Date, Promise, setTimeout, clearTimeout, location: { search: "" }, document: { currentScript: null, scripts: [], head: { appendChild: s => s }, createElement: () => ({}) } }; ctx.window = ctx.self = ctx;
  vm.createContext(ctx); vm.runInContext(lees("bank.js"), ctx); const gezien = new Set(); let mis = "";
  for (let i = 0; i < 9000; i++){ const q = ctx.klokVraag(1 + i % 4), g = q.o[q.g]; gezien.add(g);
    if (!q.o.every(o => TIJD.test(o)) || new Set(q.o).size !== q.o.length || !q.u.includes(": " + g + ".") || q.o.some(o => o !== g && Math.abs(minuut(o) - minuut(g)) < 5)) mis = mis || JSON.stringify([q.o, q.g, q.u]); }
  klopt(!mis, "bank.js maakt een onmogelijke, dubbele of bijna gelijke tijd: " + mis); klopt(gezien.size > 600, "te weinig verschillende klokken: " + gezien.size); }

/* ---------- 2. rustbord en eindbord tellen als Cijfers ---------- */
const speler = lees("clubbaas-speler.js");
{ const tel = (vrij, sim) => vm.runInNewContext("(function(VRIJ, sim, segs){" + ["isEcht", "isSchot", "telSchoten"].map(f => knip(speler, f)).join("\n") + "return telSchoten})", {})(vrij, sim, segs);
  const goal = { k: 0, s: "goal", xg: 0.4, pad: [[1, 1]] }, red = { k: 1, s: "redding", xg: 0.2, pad: [[1, 1]] }, naast = { k: 0, s: "naast", xg: 0.1, pad: [[1, 1]] };
  const segs = [{ soort: "intro" }, { soort: "kans", mom: goal }, { soort: "herhaal", mom: goal }, { soort: "aftrap", mom: goal }, { soort: "kans", mom: red }, { soort: "na", mom: red }, { soort: "rust0", mom: naast }, { soort: "eind" }];
  const plat = x => JSON.stringify([x.sch, x.od, x.vg.map(v => +v.toFixed(2))]);
  klopt(plat(tel(true, {})(segs)) === "[[2,1],[1,1],[0.5,0.2]]" && plat(tel(true, { v: 3, xg: [9, 8] })(segs.slice(0, 6))) === "[[1,1],[1,1],[0.4,0.2]]", "een herhaling, nabeeld of aftrap telt mee: " + plat(tel(true, {})(segs)));
  klopt(plat(tel(false, {})(segs)) === "[[1,1],[1,1],[0.4,0.2]]", "een oude wedstrijd telt niet goed: " + plat(tel(false, {})(segs)));
  klopt(tel(true, { v: 3, xg: [0.6, 0.3] })(segs).vg.join() === "0.6,0.3", "na afloop geldt het bewaarde getal niet");
  klopt((speler.match(/telSchoten\(/g) || []).length === 3 && /telSchoten\(segs\.slice\(0, nr\)\)/.test(speler) && /telSchoten\(klaar\)/.test(speler), "het bord en Cijfers tellen niet met dezelfde functie"); }

/* ---------- 3 en 4. wissellijst en veld ---------- */
globalThis.window = globalThis; vm.runInThisContext(lees("clubbaas-data.js"));
const C = globalThis.CLUBBAAS, baas = lees("clubbaas.js"), css = lees("clubbaas.css");
{ const sp = (id, rol, kw, o) => Object.assign({ id, naam: "Jan " + id, rol, pos: C.ROLLEN[rol][1], kw, fit: 100 }, o), pl = C.plekken("4-3-3"), iS = pl.findIndex(p => p.rol === "SP");
  const basis = pl.map((p, i) => sp("b" + i, C.ROLLEN[p.rol][1] === p.pos ? p.rol : { KEE: "K", VER: "CV", MID: "CM", AAN: "SP" }[p.pos], 60));
  const bank = [sp("mings", "CV", 57), sp("golovin", "CM", 54), sp("borre", "SP", 53), sp("moe", "SP", 54, { fit: 20 }), sp("kapot", "SP", 70, { blessure: 5e15 }), sp("keep", "K", 80)];
  const maak = (gekozen, liga) => { const o = { C, gekozen, liga: liga || null, club: { spelers: basis.concat(bank) }, opst: { basis: basis.map(s => s.id) }, esc: String, gezicht: () => "", isTalentS: () => false, nu: () => Date.now(), LINIE: {}, ic: (a, naam) => "[" + naam + "]" };
    o.speler = id => o.club.spelers.find(s => s.id === id); o.rol = s => C.rolVan(s); o.fitAftrap = s => s.fit; vm.createContext(o); vm.runInContext(["weg", "redenUit", "wegTeken", "lenteFit", "mistAftrap", "valtUit", "vergelijkKaart"].map(f => knip(baas, f)).join("\n"), o); return o; };
  const lijst = h => [...h.matchAll(/data-ruil="(\d+)\|(\w+)"( disabled)?.*?<small>(.*?)<\/small>.*?cb-vglkw">(\d+)<em[^>]*>([+-]?\d+)/g)].map(m => ({ i: +m[1], id: m[2], dicht: !!m[3], tekst: m[4], waard: +m[5], d: +m[6] }));
  const veld = lijst(maak({ veld: true, i: iS }).vergelijkKaart(pl));
  klopt(veld.map(x => x.id).join() === "borre,mings,golovin,moe,kapot", "de volgorde voor de spits klopt niet: " + veld.map(x => x.id));
  klopt(veld[1].waard === 46 && veld[1].d === -14 && /niet zijn plek: 57, hier 46/.test(veld[1].tekst) && veld[0].waard === 53 && /eigen plek/.test(veld[0].tekst), "de waarde op de plek klopt niet: " + JSON.stringify(veld.slice(0, 2)));
  klopt(veld[4].dicht && /geblesseerd/.test(veld[4].tekst), "een geblesseerde speler is te kiezen");
  const opBank = lijst(maak({ id: "mings" }).vergelijkKaart(pl)), ver = pl.filter(p => p.pos === "VER").length;
  klopt(opBank.length === 5 && opBank.slice(0, ver).every(x => pl[x.i].pos === "VER" && x.waard === 57 && x.d === -3) && opBank.slice(ver).every(x => x.waard === 46 && x.d === -14 && /niet zijn plek/.test(x.tekst)), "een bankspeler aanklikken klopt niet: " + JSON.stringify(opBank));
  /* wie bij de aftrap niet kan spelen, laat een gat: dat staat bovenaan bij een bankspeler, zijn eigen linie eerst */
  const ver2 = pl.map((p, i) => i).filter(i => pl[i].pos === "VER").slice(0, 2), straks = Date.now() + 1e9, zet = (i, o) => Object.assign(basis[i], o), schoon = () => basis.forEach(s => { s.kw = 60; s.fit = 100; delete s.blessure; delete s.geschorst; });
  zet(ver2[0], { kw: 75, blessure: straks + 1e6 }); zet(ver2[1], { kw: 80, geschorst: 1 }); zet(iS, { kw: 90, blessure: straks + 1e6 });
  let h = maak({ id: "mings" }, { volgende: straks }).vergelijkKaart(pl), l = lijst(h); klopt(l.length === 5 && l.slice(0, 2).every(x => ver2.includes(x.i)) && l[2].i === iS && /is geblesseerd$/.test(l[2].tekst) && /Eerst zie je wie er bij de aftrap niet kan spelen/.test(h), "een gat in de basis staat niet bovenaan: " + JSON.stringify(l));
  schoon(); zet(ver2[0], { kw: 75, blessure: straks - 1e6 }); h = maak({ id: "mings" }, { volgende: straks }).vergelijkKaart(pl); l = lijst(h);
  klopt(!l.some(x => x.i === ver2[0]) && !/Eerst zie je/.test(h), "wie op tijd hersteld is, telt als een gat: " + JSON.stringify(l));
  schoon(); zet(ver2[1], { kw: 62, fit: 20 }); l = lijst(maak({ id: "mings" }).vergelijkKaart(pl)); klopt(l[0].i === ver2[1], "een moeie basisspeler staat niet bovenaan bij een bankspeler: " + JSON.stringify(l));
  /* Lentebeker: iedereen is fit, blessures en schorsingen tellen niet mee */
  const lente = { volgende: straks, tegen: { beker: "kwartfinale van de Lentebeker", tijd: straks - 1e8 } };
  l = lijst(maak({ id: "mings" }, lente).vergelijkKaart(pl)); klopt(l[0].i !== ver2[1], "moeheid telt mee in de Lentebeker: " + JSON.stringify(l));
  schoon(); zet(ver2[1], { kw: 75, geschorst: 1 }); h = maak({ id: "mings" }, lente).vergelijkKaart(pl); klopt(!lijst(h).some(x => x.i === ver2[1]) && !/Eerst zie je|fitheid telt mee/.test(h) && /In de Lentebeker is iedereen fit/.test(h), "een schorsing telt mee in de Lentebeker");
  bank[2].fit = 5; h = maak({ veld: true, i: iS }, lente).vergelijkKaart(pl); klopt(lijst(h).slice(0, 3).map(x => x.id).join() === "kapot,moe,borre" && !lijst(h)[0].dicht && !/fitheid telt mee/.test(h), "de wissellijst rekent in de Lentebeker met fitheid: " + lijst(h).map(x => x.id));
  bank[2].fit = 100; schoon();
  const o = maak(null); klopt(o.wegTeken(basis[0]) === "" && /\[blessure\]/.test(o.wegTeken(bank[4])) && /\[geschorst\]/.test(o.wegTeken({ geschorst: 1 })) && /aria-hidden/.test(o.wegTeken({ geschorst: 1 })), "het rondje op het veld klopt niet"); }
klopt(/\+ wegTeken\(s\) \+/.test(baas) && /\(valtUit\(s\) \? ', ' \+ redenLang\(s\) : ', fit '/.test(baas) && !/kan niet spelen: '/.test(baas), "het veld toont of leest niet voor wie er niet kan spelen");
klopt(/\.cb-plekweg\{display:none/.test(css) && /@media\(max-width:720px\)\{\.cb-plekweg\{display:grid\}\}/.test(css), "het rondje staat niet alleen op een smal scherm");
{ const u = lees("clubbaas-uitleg.js"); klopt(!/iedereen fit/.test(u) && /niemand moe/.test(u), "Fitheid vooruit zegt nog 'iedereen fit'"); }

/* ---------- 5. Beheer, Regelen ---------- */
const beheer = lees("beheer.html");
klopt((beheer.match(/\$\('cbRegelStatus'\)\.textContent/g) || []).length === 1 && /class="sronly" id="cbRegelStatus" role="status"/.test(beheer), "een melding gaat nog alleen naar de regel onderaan");
klopt(/\(wat === 'aan' \|\| wat === 'uit'\) && !confirm\([^\n]+\n\s+cbRegelStuur\(\{ update:body \}, b, 'Update '/.test(beheer), "Nu aan en Uit bij een update vragen niets");
klopt(!/value="10:00"/.test(beheer) && /inst\.bekerVolgende && \$\('cbBekerDag'\)/.test(beheer), "de bekerdag is niet vooraf ingevuld");

/* ---------- 6. prestaties ---------- */
{ const later = lees("clubbaas-later.js"), P = vm.runInNewContext("(" + /var PRESTATIES = (\[\[[\s\S]*?\]\]);/.exec(later)[1] + ")");
  P.forEach(p => [p[1].replace("enfestijn", "en festijn"), p[2]].forEach(t => t.split(" ").forEach(w => klopt(w.length <= 15, "te lang woord bij " + p[1] + ": " + w)))); klopt(P.length === 15 && /'en&shy;festijn'/.test(later), "geen 15 prestaties, of het lange woord breekt niet af");
  klopt(/\.cb-medailles li\{display:grid;grid-template-columns:minmax\(0,1fr\)/.test(css), "de kolom in het vakje heeft geen grens"); }

/* ---------- in de browser (als er een adres is opgegeven) ---------- */
const [BASIS, CDP, SLEUTEL] = process.argv.slice(2);
if (BASIS){
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(BASIS)) throw new Error("alleen op een lokale testworker: deze test verandert de instellingen");
  const wacht = ms => new Promise(k => setTimeout(k, ms)), v = await (await fetch("http://127.0.0.1:" + CDP + "/json/version")).json(), ws = new WebSocket(v.webSocketDebuggerUrl), open = new Map(); let nr = 0;
  await new Promise((k, f) => { ws.onopen = k; ws.onerror = f; }); ws.onmessage = e => { const b = JSON.parse(e.data); if (open.has(b.id)){ open.get(b.id)(b); open.delete(b.id); } };
  const zeg = (method, params, sessionId) => new Promise(k => { open.set(++nr, b => k(b.result || {})); ws.send(JSON.stringify({ id: nr, method, params: params || {}, sessionId })); });
  const pagina = async (url, breed, hoog, voor, f) => {
    const { browserContextId } = await zeg("Target.createBrowserContext"), { targetId } = await zeg("Target.createTarget", { url: "about:blank", browserContextId }), { sessionId } = await zeg("Target.attachToTarget", { targetId, flatten: true }), s = (m, p) => zeg(m, p, sessionId);
    try { await s("Page.enable"); await s("Emulation.setDeviceMetricsOverride", { width: breed, height: hoog, deviceScaleFactor: 1, mobile: breed < 700 }); await s("Page.addScriptToEvaluateOnNewDocument", { source: voor }); await s("Page.navigate", { url });
      const js = async e => { const r = await s("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text); return r.result && r.result.value; };
      const tot = async e => { for (let i = 0; i < 80; i++){ if (await js("!!(" + e + ")")) return true; await wacht(150); } return false; }; await f(js, tot);
    } finally { await zeg("Target.disposeBrowserContext", { browserContextId }); } };
  await pagina(BASIS + "/leermiddelen/beheer.html#clubbaas", 1366, 768, "localStorage.setItem('lg-beheer'," + JSON.stringify(SLEUTEL || "") + ");localStorage.setItem('lg-cb-deel','regelen');window.vragen=[];window.confirm=function(t){window.vragen.push(t);return window.ja}", async (js, tot) => {
    klopt(await tot("document.querySelector('[data-cbupd=aan][data-id=\"2.1\"]')"), "Regelen laadt niet"); klopt(await tot("document.getElementById('cbBekerDag').value"), "de bekerdag is leeg");
    const klik = async (sel, tekst, naam) => { await js("document.querySelector(" + JSON.stringify(sel) + ").scrollIntoView({block:'center'});document.querySelector(" + JSON.stringify(sel) + ").click()"); const ok = await tot("(document.getElementById('cbMeld')||{}).textContent===" + JSON.stringify(tekst)); await wacht(900);
      const y = await js("(function(){var m=document.getElementById('cbMeld'),r=m&&m.getBoundingClientRect();return m&&m.textContent===" + JSON.stringify(tekst) + "&&r.height>0&&r.top>0&&r.bottom<innerHeight})()"); klopt(ok && y, naam + ": de melding is niet in beeld bij de knop"); };
    const aan = '[data-cbupd="aan"][data-id="2.1"]', stand = "document.querySelector('" + aan + "').closest('tr').children[1].textContent", eerst = await js(stand);
    await js("window.ja=false;document.querySelector('" + aan + "').click()"); await wacht(800); klopt(await js("vragen.length===1") && await js(stand) === eerst, "Nu aan gaat door zonder ja");
    await js("window.ja=true"); await klik(aan, "Update 2.1 staat nu aan.", "Nu aan"); klopt(await js(stand) === "aangezet", "2.1 is niet aangezet"); await klik('[data-cbupd="weg"][data-id="2.1"]', "Update 2.1 volgt weer het schema.", "Terug naar het schema");
    await klik('#cbRegelZet', "Kies tot wanneer de markt open is.", "de markt zonder tijd"); });
  await pagina(BASIS + "/leermiddelen/clubbaas.html?test=q2", 390, 844, "try{localStorage.setItem('cb-rondleiding','klaar');localStorage.setItem('cb-update','v9999')}catch(e){}(function(){var f=fetch;window.fetch=function(u){return f.apply(this,arguments).then(function(r){return !/\\/api\\/clubbaas\\/?(\\?|$)/.test(String(u))?r:r.clone().json().then(function(j){if(!j.club||!j.club.spelers)return r;j.club.spelers.forEach(function(s){delete s.geschorst;s.blessure=0;if(s.id===j.club.basis[2])s.geschorst=1;if(s.id===j.club.basis[9])s.blessure=Date.now()+4e8});return new Response(JSON.stringify(j),{status:r.status,headers:{'content-type':'application/json'}})}).catch(function(){return r})})}})()", async (js, tot) => {
    klopt(await tot("document.querySelector('#cbTabs [data-g=team]')"), "Clubbaas laadt niet"); await js("document.querySelectorAll('dialog[open]').forEach(function(x){x.close()});document.querySelector('#cbTabs [data-g=team]').click()"); await wacht(700); await js("(function(){var x=document.querySelector('#cbSub [data-s=opstelling]');if(x)x.click()})()");
    klopt(await tot("document.querySelectorAll('#cbVeld .cb-plekweg').length===2"), "er staan geen twee rondjes op het veld"); klopt(await js("[].every.call(document.querySelectorAll('#cbVeld .cb-plekweg'),function(x){var r=x.getBoundingClientRect();return r.width===20&&/, (geschorst voor|geblesseerd tot) /.test(x.closest('button').getAttribute('aria-label'))})"), "een rondje of voorleestekst klopt niet"); });
  ws.close();
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.slice(0, 30).join("\n- ")); process.exit(1); }
console.log("Reparaties van v808: alles klopt (" + n + " controles)");
