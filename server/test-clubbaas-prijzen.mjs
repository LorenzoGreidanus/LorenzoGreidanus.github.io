/* Test voor update 2.3 van Clubbaas: de prijzenkast en de huldiging. Zonder server en zonder browser:

     node server/test-clubbaas-prijzen.mjs
     node server/test-clubbaas-prijzen.mjs --scherm=http://127.0.0.1:8804 --cdp=9304     ook in een echte browser, met een worker met een lege opslag en Edge die al draaien

   Loopt na: voor 1 maart is er niets te merken; na een gewonnen beker of titel wacht er een huldiging, een keer, en alleen bij goud; bekers van voor
   deze versie krijgen hun finale er alsnog bij; de prijzenkast toont precies wat de club won; een finale die de leerling nog niet zag, verraadt zich
   niet; de bestanden zijn klein en laden pas als ze nodig zijn. */
import { register } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), H = await import("./clubbaas-hulde.js"), HYPE = await import("./clubbaas-hype.js"); await import("../leermiddelen/clubbaas-iconen.js");
const C = globalThis.CLUBBAAS, R = C.REGELS, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); return ok; };
const pad = f => new URL("../leermiddelen/" + f, import.meta.url), bron = f => readFileSync(pad(f), "utf8").replace(/\r\n/g, "\n"), om = s => Date.parse(s), arg = k => (process.argv.find(a => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
const echtNu = Date.now.bind(Date); let nu = om("2026-12-27T12:30:00+01:00"); Date.now = () => nu;
const objs = {}, env = { CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => obj(x).fetch(new Request(u, i)) }) } };
function obj(x){
  if (!objs[x]){
    const m = new Map(), storage = { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => null, setAlarm: async () => {},
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[x] = new M.Clubbaas({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env);
  }
  return objs[x];
}
const api = (id, p, body) => { const u = new URL("https://x/api/clubbaas" + p); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, lokaal: true, school: false, magDoor: async () => true }).then(async r => Object.assign(await r.json(), { _status: r.status })); };
const IDS = ["a", "b", "c", "d", "e", "f", "g", "h", "i"], NAMEN = ["FC Zeedijk", "De Kade", "Molenvliet", "Duinrand", "SV Polder", "De Sluis", "Havenstad", "VV Heide", "Rietveld"];
for (let i = 0; i < IDS.length; i++) await api(IDS[i], "/start", { naam: NAMEN[i], k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" });
const T = id => obj("c:" + id).tm, L = obj("liga"), js = JSON.stringify, lees = async i => (await api(i, "?licht=1")).club;
const speelUit = async (p, k) => { for (let i = 0; i < 12 && !(L.lg[k] && L.lg[k].klaar); i++){ nu += 1000; await api("a", p, {}); } klopt(L.lg[k].klaar, p + " komt niet af"); };
const goud = so => IDS.filter(i => (T(i).bekers || []).some(b => b.soort === so && !b.plek));

/* ---------- voor 1 maart ---------- */
await api("a", "/test/kerst", { loot: 1 }); await speelUit("/test/kerst", "kerst"); for (const i of IDS) await lees(i);
{ const w = goud("kerst")[0], c = await lees(w); klopt(w && !C.updateAan("2.3") && !("hulde" in c) && !T(w).hulde, "voor de update staat er al een huldiging klaar"); klopt((await api(w, "/gehuldigd", { id: "kerst1-1" }))._status === 409, "voor de update kan de huldiging al"); }

/* ---------- na de update: een keer, en alleen voor goud ---------- */
await api("a", "/test/updates", { id: "2.3", aan: 1 }); klopt(C.updateAan("2.3"), "2.3 gaat niet open");
{ const w = goud("kerst")[0]; klopt(!(await lees(w)).hulde.length, "een oude beker krijgt vanzelf een huldiging"); }
await speelUit("/test/beker", "beker"); for (const i of IDS) await lees(i);
const W = goud("klassen")[0];
const zonderT = l => l.map(({ t, ...x }) => x);
{ const h = (await lees(W)).hulde; klopt(h.length === 1 && h[0].soort === "klassen" && h[0].wed.div === 0 && h[0].wed.m === 0 && Object.keys(h[0]).every(k => ["id", "soort", "nr", "seizoen", "div", "wed", "t"].includes(k)) && h[0].t > 0, "de huldiging van de Klassenbeker: " + js(h));
  for (const i of IDS) if (i !== W) klopt(!(await lees(i)).hulde.length, T(i).naam + " won niet en krijgt toch een huldiging");
  klopt((await api(W, "/gehuldigd", { id: "x" })).mag === false && (await lees(W)).hulde.length === 1, "een verkeerd id haalt de huldiging weg"); klopt((await api(W, "/gehuldigd", { id: h[0].id })).mag === true, "de huldiging mag niet"); delete obj("c:" + W).tm;
  klopt((await api(W, "/gehuldigd", { id: h[0].id })).mag === false && !(await lees(W)).hulde.length, "de huldiging mag twee keer"); }
/* de regels los: titel, Lentebeker, te oud, hoogstens drie, geen dubbele */
{ const t = {}; H.huldeErbij(t, { soort: "lente", nr: 1, seizoen: 2 }, nu); klopt(!t.hulde, "de Lentebeker heeft zijn eigen huldiging"); H.huldeErbij(t, { soort: "schaal", seizoen: 3, div: 2 }, nu); H.huldeErbij(t, { soort: "schaal", seizoen: 3, div: 2 }, nu); klopt(js(zonderT(H.huldeUit(t, nu))) === '[{"id":"schaal3","soort":"schaal","seizoen":3,"div":2}]', "een titel: " + js(t));
  for (let i = 1; i < 6; i++) H.huldeErbij(t, { soort: "klassen", nr: i, seizoen: 3 }, nu); klopt(t.hulde.length === H.HULDE_MAX && !H.huldeUit(t, nu + 46 * 864e5).length, "er wachten te veel of te oude huldigingen");
  klopt(/huldeMag\(e\.t \|\| \(w && w\.t\)\)\) huldeErbij\(tm, \{ soort: "schaal"/.test(bron("../server/clubbaas.js")), "een titel krijgt geen huldiging"); }

{ L.lg.einden = (L.lg.einden || []).concat([{ seizoen: 7, dagen: [], per: { b: { plek: 1, van: 14, div: 1, p: 60 }, c: { plek: 2, van: 14, div: 1, p: 50 } } }]); L.vies = true; T("b").nieuws.unshift({ t: nu - 5, s: "wedstrijd", dag: "2027-05-09", div: 1, m: 4, ronde: 14, voor: 1, tegenGoals: 0, u: "w", tegen: "x" }); const c = await lees("b"), d = await lees("c"); klopt(js(zonderT(c.hulde.filter(x => x.soort === "schaal"))) === '[{"id":"schaal7","soort":"schaal","seizoen":7,"div":1,"na":{"dag":"2027-05-09","div":1,"m":4,"t":' + (nu - 5) + '}}]' && !d.hulde.some(x => x.soort === "schaal"), "de huldiging van een kampioen: " + js(c.hulde) + js(d.hulde)); }

/* wie zijn club pas na 1 maart opent, krijgt niet vanzelf de titel van seizoen 1 en vlak daarna de Lentebeker: alleen wat na de opening gewonnen is, telt */
{ const oud = nu; await api("a", "/test/updates", { id: "2.3" }); C.zetUpdates({}); nu = om("2027-03-01T13:00:00+01:00"); klopt(C.updateAan("2.3") && !C.updateAan("2.3", om("2027-02-28T23:59:00+01:00")), "2.3 gaat niet open op 1 maart om 0.00 uur");
  const uit = (L.lg.inst || {}).updates; if (uit) delete uit["2.3"];
  L.lg.einden.push({ seizoen: 8, t: om("2027-02-19T12:00:00+01:00"), dagen: [], per: { d: { plek: 1, van: 14, div: 1, p: 60 } } }, { seizoen: 9, t: om("2027-03-01T12:00:00+01:00"), dagen: [], per: { e: { plek: 1, van: 14, div: 1, p: 60 } } }); L.vies = true;
  const d = await lees("d"), e = await lees("e"); klopt(d.geschiedenis.some(g => g.seizoen === 8 && g.plek === 1) && !d.hulde.some(x => x.seizoen === 8), "een titel van voor 1 maart krijgt vanzelf een huldiging"); klopt(e.hulde.some(x => x.id === "schaal9"), "een titel van na 1 maart krijgt geen huldiging: " + js(e.hulde));
  L.lg.einden.splice(-2); nu = oud; await api("a", "/test/updates", { id: "2.3", aan: 1 }); }
/* de Lentebeker: de dag van de finale staat bij de prijs, ook als je je club pas dagen later opent, en er wacht geen tweede huldiging */
{ const LT = await import("./clubbaas-lente.js"), t = om("2027-03-01T12:00:00+01:00"), x = { nr: 1, klaar: t, stappen: [{ s: "v", t: t - 6e5, klaar: t - 6e5 }, { s: "f", t, klaar: t }], eind: { goud: ["f", "g", "h"], zilver: ["i", null, null], sz: 2, wed: { goud: [{ dag: "2027-03-01-lf", m: 0 }, { dag: "2027-03-01-lf", m: 0 }, { dag: "2027-03-01-lv", m: 1 }], zilver: [{ dag: "2027-03-01-lv", m: 0 }, null, null] } } };
  const p = id => LT.lentePrijzen({ lente: x }, id)[0]; klopt(p("f").t === t && p("g").t === t && p("h").t === t - 6e5 && p("i").t === t - 6e5 && p("i").soort === "lentez", "de dag van de Lentebeker: " + js(p("f")) + js(p("i")));
  const oud = nu, had = L.lg.lente; L.lg.lente = x; const ui = L.lg.inst.updates; ui.lente = { uit: 1 }; C.zetUpdates(ui); nu = t + 4 * 864e5; const c = await lees("f"), b = (c.bekers || []).find(q => q.soort === "lente"); klopt(b && b.t === t && !b.plek && b.wed.dag === "2027-03-01-lf", "de Lentebeker staat verkeerd in de kast: " + js(b)); klopt(!(c.hulde || []).some(q => /lente/.test(q.soort)), "de Lentebeker krijgt twee huldigingen");
  klopt(/HULDERUST = 30 \* 60000/.test(bron("clubbaas-drie.js")) && /CBLENTE\.huldeT = Date\.now\(\)/.test(bron("clubbaas-lente.js")) && /\.cb-lot, \.lh,/.test(bron("clubbaas-drie.js")), "na de huldiging van de Lentebeker begint er meteen nog een");
  T("f").bekers = T("f").bekers.filter(q => q.soort !== "lente"); L.lg.lente = had; delete ui.lente; C.zetUpdates(ui); nu = oud; }

/* een finale die je nog niet zag en die niet meer tussen het nieuws staat: overal een hele zin, zonder tegenstander en zonder 'finale' (dat verklapt de halve finale) */
{ const vm = await import("node:vm"), s = bron("clubbaas.js").replace(/\r\n/g, "\n"), knip = naam => { const a = s.indexOf("  function " + naam + "("), r = s.slice(a, s.indexOf("\n", a)); return /\}$/.test(r) ? r : s.slice(a, s.indexOf("\n  }\n", a) + 4); };
  const g = vm.createContext({ GEZIEN: [], liga: null, club: null, nu: () => nu }), doe = x => vm.runInContext(x, g); doe(["wedSleutel", "telt", "ongezien", "nietGezien", "spoiler", "prijsWacht", "bekerOngezien", "lenteMijn", "lenteOngezien", "lenteDicht"].map(knip).join("\n"));
  const b = soort => ({ nr: 1, t: nu - 1e6, soort, wed: { div: 0, dag: "2027-01-02-k", m: 0 } }), ander = [1, 2, 3, 4, 5, 6].map(i => ({ s: "aanvul", t: nu - i }));
  for (const [so, wat] of [["kerst", "laatste wedstrijd in de Kerstbeker"], ["klassen", "laatste wedstrijd in de Klassenbeker"], ["super", "wedstrijd om de Supercup"]]){
    g.GEZIEN = []; g.club = { nieuws: ander, bekers: [b(so)] }; const x = doe("spoiler('beker')"); klopt(x && x.wat === wat && !doe("spoiler('competitie')") && doe("bekerOngezien()").length === 1, "een finale zonder nieuwsbericht heet verkeerd: " + js(x));
    g.GEZIEN = ["2027-01-02-k|0|0"]; klopt(!doe("spoiler('beker')") && !doe("bekerOngezien()").length, "na het kijken blijft de " + so + " dicht"); }
  for (const [f, re] of [["clubbaas.js", /'Je ' \+ \(sp\.wat \|\|/], ["clubbaas-later.js", /\(n\.wat \|\|/], ["clubbaas-krant.js", /\(sp\.wat \?/], ["clubbaas-competitie.js", /\(n\.wat \?/]]) klopt(re.test(bron(f)), f + ": een zin zonder tegenstander"); }

/* ---------- een beker van voor deze versie: de finale erbij gezocht ---------- */
{ const voor = js(T(W).bekers); T(W).bekers.forEach(b => delete b.wed); T(W).bekers.push({ nr: 9, t: 12345, soort: "klassen", seizoen: 1 }); const c = await lees(W); klopt(js(c.bekers.slice(0, -1).map(b => b.wed)) === js(JSON.parse(voor).map(b => b.wed)), "de finales zijn niet teruggevonden: " + js(c.bekers));
  klopt(c.bekers.at(-1).zoek === 1 && !c.bekers.at(-1).wed && !H.zonderFinale(T(W)).length, "een verdwenen finale wordt elke keer opnieuw gezocht"); T(W).bekers.pop();
  for (const i of IDS) for (const b of (await lees(i)).bekers) klopt((await api(i, "/wedstrijd?dag=" + encodeURIComponent(b.wed.dag) + "&div=0&m=" + b.wed.m)).eigen >= 0, "de finale van " + T(i).naam + " is niet terug te kijken"); }

/* ---------- wat er in de kamer staat ---------- */
{ const w = {}; new Function("window", "CBW", bron("clubbaas-bekers.js"))(Object.assign(w, { TONEEL: { K: {}, doek(){} }, CLUBBAAS: C })); const B = w.CBW_BEKERS;
  const c = { naam: "x", seizoen: 6, rivaal: { naam: "Polderraket", beker: "ik" }, geschiedenis: [{ seizoen: 1, plek: 1, div: 2 }, { seizoen: 2, plek: 4, div: 1 }, { seizoen: 3, plek: 3, div: 1 }, { seizoen: 1, plek: 1, div: 1, test: true }],
    bekers: [{ nr: 1, t: om("2027-01-02T12:00:00+01:00"), soort: "kerst", seizoen: 1, wed: { div: 0, dag: "2027-01-02", m: 0 } }, { nr: 1, t: 5, soort: "klassen", plek: 2, seizoen: 1, zoek: 1 }, { nr: 1, t: 6, soort: "lentez", plek: 1, seizoen: 2 }, { nr: 1, t: 7, soort: "lente", plek: 3, seizoen: 2 }, { nr: 3, t: 8, soort: "super", seizoen: 3 }, { nr: 2, t: 9, soort: "lente", seizoen: 4 }] };
  const l = B.prijzen(c), van = t => l.find(p => p.titel.startsWith(t)) || {}; klopt(l.length === 9, "er staan " + l.length + " prijzen in plaats van 9: " + l.map(p => p.titel)); klopt(l[0].soort === "derby" && l[1].titel === "Lentebeker 2" && l[1].metaal === "goud", "de volgorde klopt niet: " + l.map(p => p.titel));
  klopt(van("Kerstbeker 1").finale === "2027-01-02|0|0" && van("Kerstbeker 1").datum === "2 januari 2027" && van("Klassenbeker 1").metaal === "zilver" && van("Klassenbeker 1").finale === "", "een beker klopt niet: " + js(van("Kerstbeker 1")));
  klopt(van("Zilveren Lentebeker").metaal === "zilver" && van("Zilveren Lentebeker").plek === 1 && van("Lentebeker 1").metaal === "brons" && B.soortVan({ soort: "lentez" }) === "lente" && B.soortVan({ soort: "lentezilver" }) === "lente", "de Lentebeker klopt niet"); klopt(van("Supercup").titel === "Supercup" && van("Kampioen").titel === "Kampioen, " + C.divNaam(2) && van("Derde plek").metaal === "brons", "een titel klopt niet");
  klopt(B.prijzen(c, p => p.id === "b0").length === 8 && !B.prijzen({}).length, "een finale die je nog niet zag, staat er al"); klopt(/<svg/.test(B.svg("lente", "goud", 90)) && B.svg("kerst", "zilver", 90) !== B.svg("klassen", "zilver", 90), "de getekende bekers");
  /* geen ster op het logo zolang de finale niet gezien is */
  C.nogNiet = b => b.t === 9; klopt(C.sterAlle(c).length === 4, "de ster verraadt de finale: " + C.sterAlle(c).length); delete C.nogNiet; klopt(C.sterAlle(c).length === 5, "er ontbreekt een ster: " + js(C.sterAlle(c))); }
/* de slotdag op het digibord: het stadion van de kampioen gaat mee */
{ const c = (id, x) => ({ c: Object.assign({ id, naam: id, k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" }, x), st: { p: x.p, w: 0, g: 0, v: 0, dv: 0, dt: 0 } }), k = HYPE.slotVan({ sz: 3, ronde: 9, div: 1, dag: "d", t: nu, voor: [c("a", { p: 9, stadion: 5, stadionNaam: "Het Dok" }), c("b", { p: 1 })], weds: [] }).kamp; klopt(k.stadion === 5 && k.stadionNaam === "Het Dok", "de slotdag kent het stadion niet: " + js(k)); }

/* ---------- de bestanden ---------- */
{
  const kb = f => gzipSync(bron(f), { level: 9 }).length / 1000;
  for (const f of ["clubbaas-bekers.js", "clubbaas-kamer.js", "clubbaas-hulde.js", "clubbaas-prijzen.css"]){ klopt(existsSync(pad(f)) && kb(f) <= 25, f + " is te groot: " + kb(f).toFixed(1) + " kB"); if (/js$/.test(f)) new Function(bron(f)); klopt(!/[\u2013\u2014]/.test(bron(f)), f + " heeft een gedachtestreepje"); klopt(bron("clubbaas-drie.js").includes("'" + f + "'"), f + " wordt nergens geladen"); }
  /* het openen van de 3D-onderdelen laadt pas als er een nodig is: niet met het clubhuis mee */
  klopt(kb("clubbaas-drie.js") <= 25 && bron("clubbaas-later.js").includes("'clubbaas-drie.js'") && !/CBW_|clubbaas-(toneel|podium|kamer|hulde|bekers)/.test(bron("clubbaas-later.js")), "de 3D-onderdelen zitten weer in clubbaas-later.js"); klopt(!/clubbaas-drie/.test(bron("clubbaas.html") + bron("clubbaas.js") + bron("../sw.js")), "clubbaas-drie.js laadt meteen mee");
  klopt(kb("clubbaas-3d.js") <= 40, "clubbaas-3d.js is te groot"); klopt(!/clubbaas-(bekers|kamer|hulde|prijzen)/.test(bron("clubbaas.html") + bron("clubbaas.js") + bron("../sw.js")), "een onderdeel van 2.3 laadt meteen mee");
  const u = C.UPDATES.find(x => x.id === "2.3"); for (const w of ["Je prijzenkast in 3D", "De huldiging"]){ const p = u.punten.find(x => x[1] === w); klopt(p && p[2].length < 150 && C.heeftIcoon(p[0]), "bij 2.3 ontbreekt: " + w); }
}

/* ---------- in een echte browser (alleen met --scherm en --cdp): een worker met een lege opslag en een Edge die al draaien ---------- */
if (arg("scherm") && arg("cdp")){
  Date.now = echtNu; const S = arg("scherm"), w = ms => new Promise(k => setTimeout(k, ms)), D = ["pra", "prb", "prc", "prd"]; let ID = D[0];
  const wie = (id, p, b) => fetch(S + "/api/clubbaas" + p + (p.includes("?") ? "&" : "?") + "test=" + id, b ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) } : {}).then(r => r.json());
  for (const [i, id] of D.entries()) await wie(id, "/start", { naam: ["Kade Noord", "Kade Zuid", "Kade Oost", "Kade West"][i], k1: ["#F26749", "#204ECF", "#EA9836", "#14224C"][i], k2: "#FBF6F1", logo: "raket" });
  for (const id of ["2.1", "2.2", "2.3", "2.4"]) await wie(ID, "/test/updates", { id, aan: 1 }); await wie(ID, "/test/updates", { deel: "stadion", aan: 1 }); for (const id of D) await wie(id, "/gepresenteerd", { alles: 1 });
  const ver = await (await fetch("http://127.0.0.1:" + arg("cdp") + "/json/version")).json(), ws = new WebSocket(ver.webSocketDebuggerUrl), wacht = new Map(), stuk = []; let nr = 0; await new Promise((k, f) => { ws.onopen = k; ws.onerror = f; });
  const zeg = (method, params, sessionId) => new Promise((k, f) => { wacht.set(++nr, [k, f]); ws.send(JSON.stringify({ id: nr, method, params: params || {}, sessionId })); });
  ws.onmessage = e => { const b = JSON.parse(e.data); if (b.id){ const x = wacht.get(b.id); wacht.delete(b.id); b.error ? x[1](new Error(b.error.message)) : x[0](b.result); } else if (b.method === "Runtime.exceptionThrown") stuk.push((b.params.exceptionDetails.exception || {}).description || b.params.exceptionDetails.text); };
  const { browserContextId } = await zeg("Target.createBrowserContext"), { targetId } = await zeg("Target.createTarget", { url: "about:blank", browserContextId }), { sessionId } = await zeg("Target.attachToTarget", { targetId, flatten: true }), s = (m, p) => zeg(m, p, sessionId);
  const J = async x => { const r = await s("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description); return r.result.value; };
  const tot = async (x, ms) => { for (let i = 0; i < (ms || 12000) / 100; i++){ await w(100); if (await J("!!(" + x + ")").catch(() => 0)) return true; } return false; };
  const open = async (scherm, b, h) => { await s("Emulation.setDeviceMetricsOverride", { width: b, height: h, deviceScaleFactor: 1, mobile: b < 700 }); await s("Page.navigate", { url: S + "/404.html" }); await w(300); await J("localStorage.setItem('cb-update','u2.4');localStorage.setItem('cb-scherm','" + scherm + "');localStorage.setItem('cb-gezien','[]')"); await s("Page.navigate", { url: S + "/leermiddelen/clubbaas.html?test=" + ID }); return tot("window.CBLATER&&CBKERN.club", 15000); };
  const klik = q => J("document.querySelector('" + q + "').click()");
  try {
    await s("Page.enable"); await s("Runtime.enable");
    const dicht = () => J("[].forEach.call(document.querySelectorAll('dialog[open]'),function(d){if(!d.classList.contains('tn-dlg'))d.close()})"), klaar = "document.querySelector('.pd.is-klaar')";
    /* de lege kamer van een nieuwe club */
    for (const [b, h] of [[1366, 768], [390, 844]]){
      const m = " (" + b + " breed)"; await open("erelijst", b, h); klopt(await tot("document.querySelector('[data-kamer]')") && !await J("!!(window.TONEEL||window.CBW_KAMER||window.CBW_BEKERS)"), "scherm: geen knop naar de prijzenkast, of hij laadt al mee" + m); await w(1500); await dicht();
      await klik("[data-kamer]"); klopt(await tot(klaar) && await J("document.querySelectorAll('.pd-strook button').length===6&&!!document.querySelector('.pd canvas')"), "scherm: de prijzenkast komt niet" + m); klopt(await J("document.documentElement.scrollWidth<=innerWidth"), "scherm: de pagina is te breed" + m);
      await klik(".pd-strook button"); klopt(await tot("/Nog leeg/.test(document.querySelector('.pd-kaart').textContent)") && await J("(function(){var r=document.querySelector('.pd-kaart').getBoundingClientRect(),p=document.querySelector('.pd').getBoundingClientRect(),v=document.querySelector('.pd-beeld').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&v.width===p.width})()"), "scherm: de kaart van een lege plank" + m);
      await klik("[data-d=terug]"); await w(600);
      /* zo ver mogelijk opzij slepen: de camera blijft tussen de muren en alle zes de planken blijven in beeld */
      for (const dx of [-0.7, 0.7]){ const y = h / 2, x0 = b / 2 - dx * b / 2; await s("Input.dispatchMouseEvent", { type: "mousePressed", x: x0, y, button: "left", clickCount: 1 }); for (let i = 1; i <= 8; i++){ await s("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0 + dx * b * i / 8, y, button: "left", buttons: 1 }); await w(20); } await s("Input.dispatchMouseEvent", { type: "mouseReleased", x: x0 + dx * b, y, button: "left", clickCount: 1 }); await w(1200);
        klopt(await J("(function(){var V=CBW_PODIUM.kijk(),T=V.T,S=V.S(),c=T.cam(),RB=S.smal?4.6:7,r=T.cv.getBoundingClientRect(),af=c.af*c.z*Math.max(1,(S.smal?0.46:1.72)/(r.width/r.height));return Math.abs(c.a)>0.1&&Math.abs(Math.sin(c.a)*af)<RB&&S.nis.every(function(n){var p=T.schermplek([n.x,n.y+0.8,0]);return p.voor&&p.x>0&&p.x<r.width&&p.y>0&&p.y<r.height})})()"), "scherm: na slepen is de prijzenkast uit beeld of kijk je tegen een muur" + m); }
      const kop = JSON.parse(await J("(function(){var r=document.querySelector('.pd-kop h2').getBoundingClientRect();return JSON.stringify([r.left+20,r.top+9])})()")); for (const type of ["mousePressed", "mouseReleased"]) await s("Input.dispatchMouseEvent", { type, x: kop[0], y: kop[1], button: "left", clickCount: 1 }); await w(200); for (const type of ["keyDown", "keyUp"]) await s("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await w(500); klopt(await J("!document.querySelector('.pd,.tn-dlg')&&document.activeElement.hasAttribute('data-kamer')"), "scherm: sluiten gaat niet goed" + m);
    }
    /* een echte beker: niets verraden, dan een keer vanzelf de huldiging, en daarna vanuit de kamer */
    let af = 0; for (let i = 0; i < 9 && !af; i++) af = ((await wie(ID, "/test/beker", {})).beker || {}).klaar; for (const id of D){ const c = (await wie(id, "?licht=1")).club; if ((c.bekers || []).some(x => !x.plek)) ID = id; }
    { const c = (await wie(ID, "?licht=1")).club, x = c.bekers.find(q => !q.plek), sl = x && x.wed.dag + "|0|" + x.wed.m; if (klopt(sl && c.hulde.length === 1, "scherm: niemand won de beker, is de opslag leeg?")){
      await open("erelijst", 1366, 768); await tot("document.querySelector('[data-kamer]')"); await w(2500); await dicht(); klopt(await J("!document.querySelector('.pd')&&/0 prijzen/.test(document.querySelector('.cb-prijskast').textContent)&&!CLUBBAAS.sterAlle(CBKERN.club).length"), "scherm: de finale verraadt zich voordat je hem zag");
      /* ook als het bericht over de finale al van de lijst met nieuws gevallen is */
      await J("CBKERN.club.nieuws=CBKERN.club.nieuws.filter(function(n){return n.s!=='beker'});CBLATER.huldeVanzelf();CBKERN.naar('erelijst')"); await w(1500); klopt(await J("!document.querySelector('.pd')&&/0 prijzen/.test(document.querySelector('.cb-prijskast').textContent)&&!CLUBBAAS.sterAlle(CBKERN.club).length&&CBKERN.spoiler('beker').s==='beker'"), "scherm: de finale verraadt zich als het nieuwsbericht weg is");
      for (const sch of ['huis', 'beker', 'krant']){ await J("CBKERN.naar('" + sch + "')"); klopt(await tot("/laatste wedstrijd in de Klassenbeker|finale tegen Kade \\w+ staat klaar/.test(document.getElementById('cb-" + sch + "').textContent)", 6000) && !await J("/tegen  is|uit bij  |undefined/.test(document.getElementById('cb-" + sch + "').textContent)"), "scherm: geen hele zin over de finale op " + sch); }
      /* zo is het tot 12 januari: het bekerschema zit achter een muur */
      await wie(ID, "/test/updates", { id: "2.2", uit: 1 }); await open("huis", 1366, 768); await w(1500); await dicht(); await J("CBKERN.club.nieuws=CBKERN.club.nieuws.filter(function(n){return n.s!=='beker'});CBKERN.naar('beker')"); klopt(await tot("/Je hebt je laatste wedstrijd in de Klassenbeker nog niet gezien/.test((document.querySelector('#cb-beker .cb-muur')||{}).textContent)", 6000), "scherm: de muur voor het bekerschema"); await wie(ID, "/test/updates", { id: "2.2", aan: 1 });
      await open("erelijst", 1366, 768); await tot("document.querySelector('[data-kamer]')"); await w(1500); await dicht(); await J("CBKERN.club.nieuws=CBKERN.club.nieuws.filter(function(n){return n.s!=='beker'});CBKERN.naar('erelijst')"); await w(800);
      await klik("[data-kamer]"); await tot(klaar); klopt(await J("/nog niet gezien/.test(document.querySelector('.pd-kop').textContent)&&!document.querySelector('.pd-strook b')"), "scherm: de kamer verraadt de finale"); await klik("[data-d=sluit]");
      /* net de huldiging van de Lentebeker bekeken: dan niet meteen nog een */
      await J("window.CBLENTE={huldeT:Date.now()};CBKERN.markeer(" + js(sl) + ");CBKERN.naar('erelijst');CBLATER.huldeVanzelf()"); await w(3500); klopt(await J("!document.querySelector('.pd')&&CBKERN.club.hulde.length===1"), "scherm: twee huldigingen achter elkaar"); await J("delete window.CBLENTE;CBKERN.naar('erelijst')");
      klopt(await tot("document.querySelector('.pd-hulde.is-klaar')", 15000), "scherm: de huldiging komt niet vanzelf"); klopt(/Klassenbeker/.test(await J("document.querySelector('.pd-titel').textContent")), "scherm: de verkeerde huldiging"); klopt(!(await wie(ID, "?licht=1")).club.hulde.length, "scherm: de huldiging blijft klaarstaan");
      await klik("[data-d=over]"); await w(900); klopt(await J("document.querySelector('.pd').classList.contains('is-eind')&&document.activeElement.classList.contains('pd-hoofd')"), "scherm: overslaan"); await klik(".pd-hoofd"); await w(1500); klopt(await J("!document.querySelector('.pd')"), "scherm: de huldiging gaat niet dicht of komt terug");
      await klik("[data-kamer]"); await tot(klaar); await klik(".pd-strook button"); await w(1700); const a0 = await J("CBW_PODIUM.kijk().vast().hoek"); await J("CBW_PODIUM.kijk().toets({key:'ArrowRight'})"); await w(900); klopt(Math.abs(await J("CBW_PODIUM.kijk().vast().hoek") - a0) > 0.2, "scherm: de beker draait niet");
      await klik(".pd-kaart [data-d=hulde]"); klopt(await tot("document.querySelector('.pd-hulde.is-klaar')"), "scherm: geen huldiging vanuit de kamer"); await klik("[data-d=over]"); await w(800); await klik(".pd-hoofd"); klopt(await tot("document.querySelector('.pd-kamer .pd-kaart:not([hidden])')"), "scherm: na de huldiging kom je niet terug bij je beker");
      await klik("[data-d=finale]"); klopt(await tot("CBKERN.scherm==='wedstrijd'&&/finale/.test((document.querySelector('.cb-wed h2')||{}).textContent)") && !await J("!!document.querySelector('.pd')"), "scherm: de finale start niet"); klopt(await tot("/Jullie winnen/.test((document.querySelector('.cb-naarhulde')||{}).textContent)"), "scherm: geen knop naar de huldiging onder de finale");
      /* het digibord: na het eindsignaal begint het vanzelf */
      await s("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false }); await s("Page.navigate", { url: S + "/leermiddelen/clubbaas.html?bord=1&test=" + ID }); klopt(await tot("/finale/.test((document.querySelector('.cb-wed h2')||{}).textContent)", 20000), "scherm: de finale staat niet op het bord");
      await tot("window.CBINTRO&&document.querySelector('.cbi')", 5000); await J("(function(){var b=[].find.call(document.querySelectorAll('button'),function(q){return /overslaan/i.test(q.textContent)});if(b)b.click()})()"); await w(1500); klopt(!await J("!!document.querySelector('.cb-naarhulde')"), "scherm: het bord verraadt de winnaar"); await klik("#cbEind"); klopt(await tot("document.querySelector('.pd-hulde.is-klaar')", 60000), "scherm: geen huldiging op het digibord");
      /* zonder 3D */
      await wie(ID, "/test/updates", { deel: "stadion", uit: 1 }); await open("erelijst", 1366, 768); await tot("document.querySelector('[data-kamer]')"); await w(1500); await J("CBKERN.markeer(" + js(sl) + ")"); await dicht(); await klik("[data-kamer]"); klopt(await tot("document.querySelectorAll('.pd-kast button').length===6") && !await J("!!window.CB3D"), "scherm: geen platte prijzenkast"); await klik(".pd-kast button"); await w(200); await klik(".pd-kaart [data-d=hulde]"); klopt(await tot("document.querySelector('.pd-hulde .pd-platpod')"), "scherm: geen platte huldiging"); await wie(ID, "/test/updates", { deel: "stadion", aan: 1 });
    } }
    /* de kampioen kijkt de slotdag met de huldiging erbij: daarna begint die niet nog eens vanzelf */
    { await wie(D[0], "/test/seizoenklaar", {}); let K = ""; for (const id of D){ const c = (await wie(id, "?licht=1")).club; if ((c.hulde || []).some(x => x.soort === "schaal")) K = id; }
      if (klopt(K, "scherm: er is geen kampioen met een huldiging")){ ID = K; await open("huis", 1366, 768); await w(1500); await dicht(); await J("CBKERN.club.nieuws.filter(function(n){return n.dag}).concat((CBKERN.club.hulde||[]).map(function(h){return h.na||h.wed}).filter(Boolean)).forEach(function(n){CBKERN.markeer(n.dag+'|'+(n.div||0)+'|'+n.m)})");
        const kl = await J("CBKERN.club.hulde.filter(function(h){return h.soort==='schaal'})[0].seizoen"), div = await J("CBKERN.club.hulde.filter(function(h){return h.soort==='schaal'})[0].div"); /* een nagemaakte slotdag: de testliga speelde de laatste ronde niet echt */
        await J("(function(){var f=window.fetch,c=CBKERN.club;window.fetch=function(u){return /\\/hype\\?wat=slotdag/.test(String(u&&u.url||u))?Promise.resolve(new Response(JSON.stringify({sz:" + kl + ",ronde:14,div:" + div + ",dag:'x',t:Date.now(),promotie:0,omlaag:0,clubs:[{naam:c.naam,jij:true,k1:c.k1,k2:c.k2,logo:c.logo,p:20,dv:9,dt:2},{naam:'Ander',k1:'#204ECF',k2:'#FBF6F1',logo:'voetbal',p:3,dv:2,dt:9}],weds:[{a:0,b:1,s:[1,0],g:[[10,0,'Jan Smit']]}],kamp:{i:0,p:23,elf:c.spelers.slice(0,11).map(function(s){return s.naam}),stadion:1,top:null}}),{headers:{'content-type':'application/json'}})):f.apply(this,arguments)}})()");
        await J("(function(){var b=document.createElement('button');b.setAttribute('data-chopen','slotdag');b.setAttribute('data-chd','" + div + "');document.body.appendChild(b);b.click();b.remove()})()"); if (!await tot("document.querySelector('.ch [data-chdoe=huldig]')")) klopt(false, "scherm: de slotdag gaat niet open");
        else { await klik(".ch [data-chdoe=huldig]"); klopt(await tot("document.querySelector('.pd-hulde.is-klaar')", 20000), "scherm: geen huldiging bij de slotdag"); await w(600); klopt(!(await wie(K, "?licht=1")).club.hulde.some(x => x.soort === "schaal" && x.seizoen === kl), "scherm: na de slotdag wacht dezelfde huldiging nog een keer"); } } }
    klopt(!stuk.length, "scherm: fouten op de pagina: " + stuk.slice(0, 3).join(" | "));
  } catch (e){ klopt(false, "scherm: " + e.message); }
  finally { await zeg("Target.closeTarget", { targetId }).catch(() => {}); await zeg("Target.disposeBrowserContext", { browserContextId }).catch(() => {}); ws.close(); }
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("De prijzenkast en de huldiging kloppen (" + n + " controles).");
