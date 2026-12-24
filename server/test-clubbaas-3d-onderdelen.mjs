/* Test voor de 3D-onderdelen van Clubbaas (update 2.2 en later), zonder server en zonder browser:

     node server/test-clubbaas-3d-onderdelen.mjs
     node server/test-clubbaas-3d-onderdelen.mjs --scherm=http://127.0.0.1:8804 --cdp=9304     ook in een echte browser, met een worker en Edge die al draaien

   De echte klasse Clubbaas met een nagebootste opslag en een eigen klok. Loopt na: bij elke gewonnen beker staat de dag en de wedstrijd, en die is ook
   echt terug te kijken (geldt meteen, ook voor de Kerstbeker); vaste rugnummers; dat een nieuwe speler een keer gepresenteerd wordt, hoe hij ook
   kwam; dat er voor 12 januari niets uitlekt; dat de bestanden klein zijn en pas laden als ze nodig zijn. */
import { register } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), N = await import("./clubbaas-nummers.js"); await import("../leermiddelen/clubbaas-iconen.js");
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
const club = id => obj("c:" + id), T = id => club(id).tm, L = obj("liga"); klopt(IDS.every(i => T(i) && T(i).div), "de clubs zijn niet gestart");
const lees = async () => { for (const i of IDS) await api(i, "?licht=1"); };

/* ---------- bij een beker hoort zijn wedstrijd: meteen, zonder updatedatum ---------- */
klopt(!C.updateAan("2.2"), "2.2 is in de kerstvakantie al open");
async function prijzen(soort, plekken){
  await lees(); let gevonden = 0;
  for (const i of IDS) for (const b of (T(i).bekers || []).filter(x => x.soort === soort)){
    gevonden++; const p = soort + " van " + T(i).naam + " (plek " + (b.plek || 1) + ")";
    if (!klopt(b.wed && b.wed.div === 0 && typeof b.wed.dag === "string" && Number.isInteger(b.wed.m), p + ": de wedstrijd staat er niet bij: " + JSON.stringify(b))) continue;
    const w = await api(i, "/wedstrijd?dag=" + encodeURIComponent(b.wed.dag) + "&div=0&m=" + b.wed.m);
    klopt(w.sim && w.eigen >= 0 && w.sim.score, p + ": de finale is niet terug te kijken");
    klopt(w.rondeNaam && /finale|Supercup/.test(w.rondeNaam) && /troost/.test(w.rondeNaam) === (b.plek === 3), p + ": dit is een andere wedstrijd: " + w.rondeNaam);
    if (soort === "kerst") klopt(w.kerst === true, p + ": geen wedstrijd van de Kerstbeker");
    const v = w.sim && (w.sim.pens ? w.sim.pens.stand : w.sim.score); if (v) klopt((v[w.eigen] > v[1 - w.eigen]) === (b.plek !== 2), p + ": in die wedstrijd won de ander");
    klopt((await api(i, "?licht=1")).club.bekers.some(x => x.wed && x.wed.dag === b.wed.dag), p + ": de pagina krijgt de wedstrijd niet");
  }
  klopt(gevonden === plekken, soort + ": " + gevonden + " prijzen in plaats van " + plekken);
}
{
  await api("a", "/test/kerst", { loot: 1 }); klopt(L.lg.kerst && L.lg.kerst.groepen.length, "geen loting van de Kerstbeker");
  for (let k = 0; k < 12 && !L.lg.kerst.klaar; k++){ nu += 1000; await api("a", "/test/kerst", {}); }
  klopt(L.lg.kerst.klaar, "de Kerstbeker komt niet af"); await prijzen("kerst", 3);
  for (let k = 0; k < 12 && !(L.lg.beker && L.lg.beker.klaar); k++){ nu += 1000; await api("a", "/test/beker", {}); }
  await prijzen("klassen", 3);
  /* een finale die niet gespeeld werd (de tegenstander is gestopt): dan geen wedstrijd erbij */
  const s = bron("../server/clubbaas.js"), i = s.indexOf("const finaleVan ="), f = new Function("return (" + s.slice(i + "const finaleVan = ".length, s.indexOf(";\n", i)) + ")")();
  klopt(JSON.stringify(f({ dag: "2027-01-02-k", walk: true, winnaar: true })) === "{}" && JSON.stringify(f({ dag: "x" })) === "{}" && f({ dag: "2027-01-02-k", m: 0 }).wed.m === 0 && f({ dag: "2027-02-20-s", m: 0, supercup: true }).wed.dag === "2027-02-20-s", "een niet gespeelde finale of m = 0 gaat fout");
}
/* de prijzenkast en de sterren kennen de Lentebeker */
{ const l = C.sterAlle({ bekers: [{ soort: "lente", nr: 1 }, { soort: "lentez", nr: 1, plek: 1 }, { soort: "klassen", nr: 2 }] }).map(x => x.t).join("|"); klopt(l === "Lentebeker 1 gewonnen|Klassenbeker 2 gewonnen", "de sterren kennen de Lentebeker niet: " + l);
  klopt(/lentez: \['Zilveren Lentebeker'/.test(bron("clubbaas-later.js")), "de prijzenkast kent de Zilveren Lentebeker niet"); }

/* ---------- voor 12 januari lekt er niets ---------- */
klopt(C.updateT("2.2") === om("2027-01-12T08:00:00+01:00") && !C.updateAan("2.2", om("2027-01-12T07:59:00+01:00")), "2.2 gaat niet open op 12 januari om 08.00 uur");
/* de transfermarkt gaat op hetzelfde moment open, dus hier staat de update nog even uit */
nu = om("2027-01-14T10:20:00+01:00"); await api("a", "/test/updates", { id: "2.2", uit: 1 }); L.lg.ronde = 5; await L.bewaarLiga();
const geef = async (i, m) => { T(i).munten = m; await club(i).bewaarClub(true); };
const koop = async i => { const m = await api(i, "/markt"), s = m.spelers.sort((x, y) => x.prijs - y.prijs)[0]; return [s, await api(i, "/koop", { id: s.id, prijs: s.prijs })]; };
{
  for (const i of IDS) await geef(i, 5000); const [s, j] = await koop("a"), t = JSON.stringify(await api("a", "?licht=1"));
  klopt(j.club && j.club.spelers.some(x => x.id === s.id), "kopen lukt niet: " + j.fout); klopt(!/"nieuwe"/.test(t) && !j.club.spelers.some(x => "nr" in x) && !T("a").nrs && !T("a").nieuwe, "voor 12 januari gebeurt er al iets met nummers of een presentatie");
  const g = await api("a", "/gepresenteerd", { id: s.id }); klopt(g._status === 409 && !("mag" in g), "de presentatie kan al voor 12 januari");
}

/* ---------- vaste rugnummers ---------- */
await api("a", "/test/updates", { id: "2.2", aan: 1 }); await lees(); klopt(C.updateAan("2.2"), "2.2 gaat niet open");
const nrs = j => Object.fromEntries(j.club.spelers.map(s => [s.id, s.nr])), goed = (j, wat) => { const l = Object.values(nrs(j)); klopt(l.every(x => Number.isInteger(x) && x >= 1 && x <= 99) && new Set(l).size === l.length, wat + ": geen net rijtje nummers: " + l); };
{
  let j = await api("a", "?licht=1"); goed(j, "de eerste keer"); const eerst = nrs(j);
  klopt(j.club.basis.every((id, i) => eerst[id] === i + 1), "de basis heeft niet 1 tot en met 11"); klopt(!j.club.nieuwe.length, "wie er al was, wordt alsnog gepresenteerd");
  /* een andere opstelling verandert geen nummer, ook niet na opnieuw laden uit de opslag */
  const b = j.club.basis.slice(), bank = j.club.spelers.find(s => b.indexOf(s.id) < 0 && s.pos !== "KEE"); [b[3], b[7]] = [b[7], b[3]]; b[9] = bank.id; await api("a", "/opstelling", { formatie: j.club.formatie, basis: b, tactiek: j.club.tactiek }); delete club("a").tm;
  j = await api("a", "?licht=1"); klopt(JSON.stringify(nrs(j)) === JSON.stringify(eerst), "een andere opstelling verandert de nummers");
  /* verkopen en kopen: de rest houdt zijn nummer */
  const weg = j.club.spelers.find(s => s.pos === "AAN" && eerst[s.id] <= 11), wn = eerst[weg.id]; await api("a", "/verkoop", { id: weg.id }); let k = await koop("a"); j = k[1]; goed(j, "na een koop"); const nieuw = k[0], na = nrs(j);
  klopt(Object.keys(eerst).filter(id => id !== weg.id).every(id => na[id] === eerst[id]), "na verkopen en kopen heeft iemand een ander nummer");
  klopt(nieuw.pos === "AAN" ? na[nieuw.id] === wn : na[nieuw.id] >= 12, "de nieuwe speler (" + nieuw.pos + ") krijgt nummer " + na[nieuw.id]);
  /* de regels zelf: uitlenen, terugkomen, en een volle selectie */
  const tm = { basis: [], spelers: Array.from({ length: 30 }, (_, i) => ({ id: "s" + i, pos: i % 10 ? "MID" : "KEE" })) }; tm.basis = tm.spelers.slice(0, 11).map(s => s.id); klopt(N.zetNummers(tm, 1) && Object.keys(tm.nrs).length === 30 && !N.zetNummers(tm, 1), "nummers voor een volle selectie");
  const sp = tm.spelers.splice(4, 1)[0], was = tm.nrs[sp.id]; N.leenNummer(tm, sp, 5e8, 1); N.zetNummers(tm, 2); tm.spelers.push({ id: "x1", pos: "MID" }); N.zetNummers(tm, 3); klopt(tm.nrs.x1 && tm.nrs.x1 !== was && tm.nrs[sp.id] === was, "een ander krijgt het nummer van een uitgeleende speler");
  tm.spelers.push(sp); N.zetNummers(tm, 4); klopt(tm.nrs[sp.id] === was && !tm.nrsLeen, "een uitgeleende speler komt terug met een ander nummer");
  const y = tm.spelers.pop(); N.leenNummer(tm, y, 5e8, 5); N.zetNummers(tm, 6); N.zetNummers(tm, 5e8 + 22 * 864e5); klopt(!tm.nrs[y.id] && !tm.nrsLeen, "een nummer blijft voor altijd bezet");
  const kee = { nrs: { p: 1 }, spelers: [{ id: "p", pos: "KEE" }, { id: "q", pos: "KEE" }, { id: "r", pos: "AAN" }], basis: [] }; N.zetNummers(kee, 1); klopt(kee.nrs.q === 12 && kee.nrs.r === 9, "een nieuwe keeper of aanvaller: " + JSON.stringify(kee.nrs));
}

/* ---------- een nieuwe speler: een keer, hoe hij ook kwam ---------- */
{
  let j = await api("a", "?licht=1"), l = j.club.nieuwe; klopt(l.length === 1 && l[0].s === "koop" && l[0].prijs > 0, "na een koop staat er niemand klaar: " + JSON.stringify(l));
  klopt((await api("a", "/gepresenteerd", { id: "bestaat-niet" })).mag === false && T("a").nieuwe.length === 1, "een vreemd id haalt iemand van de lijst");
  /* twee apparaten tegelijk */
  const twee = await Promise.all([api("a", "/gepresenteerd", { id: l[0].id }), api("a", "/gepresenteerd", { id: l[0].id })]); klopt(twee.filter(x => x.mag).length === 1, "twee apparaten: " + twee.map(x => x.mag)); delete club("a").tm;
  klopt(!(await api("a", "?licht=1")).club.nieuwe.length && (await api("a", "/gepresenteerd", { id: l[0].id })).mag === false, "de speler wordt nog een keer gepresenteerd");
  /* een speler die je zelf verkocht en terugkoopt */
  { const x = T("d").spelers.find(s => s.pos !== "KEE"); await api("d", "/verkoop", { id: x.id }); const s = (await api("d", "/markt")).spelers.find(q => q.naam === x.naam), k = s && await api("d", "/koop", { id: s.id, prijs: s.prijs }); klopt(k && k.club && k.club.nieuwe[0].s === "terug" && !k.club.nieuwe[0].van, "teruggekocht: komt van zijn eigen club"); }
  /* legende, veiling, pupil en topper: de meldingen van de liga */
  const sp = (id, x) => ({ id, naam: "Proef " + id, rol: "ST", pos: "AAN", kw: 70, ...x }), plek = () => { T("b").complex = 6; }; plek();
  await club("b").meldingen([{ s: "gewonnen", veiling: "v1", bedrag: 400, speler: sp("w1") }, { s: "gewonnen", veiling: "v2", bedrag: 300, pupil: 1, speler: sp("w2", { jeugd: true, pot: 80 }) }, { s: "gewonnen", veiling: "v3", bedrag: 900, topper: 1, speler: sp("w3") }, { s: "vsJa", vs: "q", soort: "koop", bedrag: 250, club: "De Kade", speler: sp("w4") }, { s: "vsJa", vs: "r", soort: "huur", tot: nu + 9e8, bedrag: 50, club: "De Kade", speler: sp("w5") }]); await club("b").bewaarClub(true);
  j = await api("b", "?licht=1"); klopt(j.club.nieuwe.map(x => x.s).join() === "veiling,pupil,topper,klas" && j.club.nieuwe[3].van === "De Kade" && j.club.nieuwe[3].prijs === 250, "veiling, pupil, topper of klasgenoot ontbreekt, of een huurspeler staat erbij: " + JSON.stringify(j.club.nieuwe));
  goed(j, "na vijf nieuwe spelers"); klopt(j.club.nieuwe.every(x => j.club.spelers.some(s => s.id === x.id && s.nr)), "een nieuwe speler heeft geen nummer bij zijn presentatie");
  /* verkocht voordat je keek: dan ook geen presentatie. Na een week vervalt hij, en alles overslaan kan */
  await api("b", "/verkoop", { id: "w1" }); klopt((await api("b", "?licht=1")).club.nieuwe.length === 3, "een verkochte speler wordt nog gepresenteerd"); klopt((await api("b", "/gepresenteerd", { alles: 1 })).nieuwe.length === 0 && !T("b").nieuwe, "alles overslaan lukt niet");
  const leg = (await api("c", "?licht=1")).liga.legende; if (leg && leg.id && !leg.verkocht){ T("c").complex = 6; await geef("c", 20000); j = await api("c", "/legende", { id: leg.id }); klopt(j.club && j.club.nieuwe[0].s === "legende", "een legende wordt niet gepresenteerd: " + j.fout); nu += 8 * 864e5; klopt(!(await api("c", "?licht=1")).club.nieuwe.length, "na een week staat hij er nog"); } else klopt(false, "geen legende voor de proef");
  /* zet Beheer 2.2 weer uit, dan stuurt de server niets meer mee */
  await api("a", "/test/updates", { id: "2.2", uit: 1 }); j = await api("a", "?licht=1"); klopt(!C.updateAan("2.2") && !("nieuwe" in j.club) && !j.club.spelers.some(s => "nr" in s), "met 2.2 uit komen de nummers nog mee"); await api("a", "/test/updates", { id: "2.2", aan: 1 });
}

/* ---------- de bestanden ---------- */
{
  const kb = f => gzipSync(bron(f), { level: 9 }).length / 1000;
  for (const f of ["clubbaas-toneel.js", "clubbaas-podium.js", "clubbaas-elftal.js"]){ klopt(existsSync(pad(f)) && kb(f) <= 25, f + " is te groot: " + kb(f).toFixed(1) + " kB"); new Function(bron(f)); klopt(!/[\u2013\u2014]/.test(bron(f)) && !/\p{Extended_Pictographic}/u.test(bron(f)), f + ": een gedachtestreepje of emoji"); }
  klopt(kb("clubbaas-3d.js") <= 40, "clubbaas-3d.js is te groot"); const los = /clubbaas-(toneel|podium|elftal)\.(js|css)/;
  klopt(!los.test(bron("clubbaas.html")) && !los.test(bron("clubbaas.js")) && !los.test(bron("../sw.js")), "een 3D-onderdeel laadt al mee met het eerste scherm");
  const u = C.UPDATES.find(x => x.id === "2.2"); for (const w of ["Welkom in het stadion", "De elftalfoto"]){ const p = u.punten.find(x => x[1] === w); klopt(p && p[2].length < 150 && C.heeftIcoon(p[0]), "bij 2.2 ontbreekt: " + w); }
  klopt(!/[\u2013\u2014]/.test(JSON.stringify(u)), "een gedachtestreepje bij 2.2");
}

/* ---------- in een echte browser (alleen met --scherm en --cdp): een worker met een lege opslag en een Edge die al draaien ---------- */
if (arg("scherm") && arg("cdp")){
  Date.now = echtNu; const S = arg("scherm"), ID = "drie" + echtNu().toString(36), w = ms => new Promise(k => setTimeout(k, ms));
  const post = (p, b) => fetch(S + "/api/clubbaas" + p + "?test=" + ID, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json()), haal = p => fetch(S + "/api/clubbaas" + p + (p.includes("?") ? "&" : "?") + "test=" + ID).then(r => r.json());
  await post("/start", { naam: "SC " + ID.slice(-6), k1: "#F26749", k2: "#14224C", logo: "raket" }); for (const id of ["2.1", "2.2"]) await post("/test/updates", { id, aan: 1 }); for (const id of ["2.3", "2.4"]) await post("/test/updates", { id, uit: 1 }); await post("/test/updates", { deel: "stadion", aan: 1 }); await post("/test/munten", {}); await haal("?licht=1");
  const koopt = async () => { const c = (await haal("?licht=1")).club, x = c.spelers.filter(q => c.basis.indexOf(q.id) < 0 && q.pos !== "KEE" && !(c.nieuwe || []).some(y => y.id === q.id))[0]; if (x) await post("/verkoop", { id: x.id }); const s = (await haal("/markt")).spelers.filter(q => !x || q.naam !== x.naam).sort((a, b) => a.prijs - b.prijs)[0], j = await post("/koop", { id: s.id, prijs: s.prijs }); klopt(j.club, "scherm: kopen lukt niet: " + j.fout); return s; };
  const ver = await (await fetch("http://127.0.0.1:" + arg("cdp") + "/json/version")).json(), ws = new WebSocket(ver.webSocketDebuggerUrl), wacht = new Map(), stuk = []; let nr = 0; await new Promise((k, f) => { ws.onopen = k; ws.onerror = f; });
  const zeg = (method, params, sessionId) => new Promise((k, f) => { wacht.set(++nr, [k, f]); ws.send(JSON.stringify({ id: nr, method, params: params || {}, sessionId })); });
  ws.onmessage = e => { const b = JSON.parse(e.data); if (b.id){ const x = wacht.get(b.id); wacht.delete(b.id); b.error ? x[1](new Error(b.error.message)) : x[0](b.result); } else if (b.method === "Fetch.requestPaused") pauze(b.params.requestId, b.params.request.url); else if (b.method === "Runtime.exceptionThrown") stuk.push((b.params.exceptionDetails.exception || {}).description || b.params.exceptionDetails.text); };
  const { browserContextId } = await zeg("Target.createBrowserContext"), { targetId } = await zeg("Target.createTarget", { url: "about:blank", browserContextId }), { sessionId } = await zeg("Target.attachToTarget", { targetId, flatten: true }), s = (m, p) => zeg(m, p, sessionId);
  let pauze = () => {}; const toets = async k => { for (const type of ["keyDown", "keyUp"]) await s("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: 27 }); await w(500); }, tik = async q => { const r = JSON.parse(await js("(function(){var r=document.querySelector('" + q + "').getBoundingClientRect();return JSON.stringify([r.left+20,r.top+r.height/2])})()")); for (const type of ["mousePressed", "mouseReleased"]) await s("Input.dispatchMouseEvent", { type, x: r[0], y: r[1], button: "left", clickCount: 1 }); await w(250); };
  const js = async x => { const r = await s("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description); return r.result.value; };
  const tot = async (x, ms) => { for (let i = 0; i < (ms || 12000) / 100; i++){ await w(100); if (await js("!!(" + x + ")").catch(() => 0)) return true; } return false; };
  const open = async (scherm, b, h) => { await s("Emulation.setDeviceMetricsOverride", { width: b, height: h, deviceScaleFactor: 1, mobile: b < 700 }); await s("Page.navigate", { url: S + "/404.html" }); await w(300); await js("localStorage.setItem('cb-update','u2.2');localStorage.setItem('cb-scherm','" + scherm + "')"); await s("Page.navigate", { url: S + "/leermiddelen/clubbaas.html?test=" + ID }); return tot("window.CBLATER&&CBKERN.club", 15000); };
  try {
    await s("Page.enable"); await s("Runtime.enable");
    const a = await koopt(); await open("vragen", 1366, 768); await w(2500); klopt(!await js("!!document.querySelector('.pd')||!!window.TONEEL"), "scherm: de presentatie komt tijdens de vragen, of het toneel is al geladen");
    await js("CBKERN.naar('huis')"); klopt(await tot("document.querySelector('.pd.is-klaar')"), "scherm: geen presentatie in het clubhuis"); klopt(await js("document.querySelector('.pd h2').textContent") === a.naam && await js("document.activeElement.textContent") === "Overslaan", "scherm: de verkeerde speler, of Overslaan is niet meteen te kiezen");
    klopt(await js("CBW_PODIUM.kijk().T.plat") !== true, "scherm: geen 3D in deze browser"); await js("document.querySelector('[data-d=over]').click()"); await w(900); klopt(await js("document.activeElement.textContent") === "Verder", "scherm: na Overslaan staat de focus niet op Verder"); await js("document.activeElement.click()"); await w(400); klopt(!await js("document.querySelector('.pd,.tn-dlg')"), "scherm: het venster blijft staan");
    await open("huis", 1366, 768); await w(3500); klopt(!await js("!!document.querySelector('.pd')"), "scherm: na opnieuw openen komt de presentatie nog een keer");
    /* twee spelers, op de telefoon; de rest overslaan */
    await koopt(); await koopt(); await open("huis", 390, 844); await tot("document.querySelector('.pd.is-klaar')"); klopt(await js("(function(){var b=document.querySelector('[data-d=alles]'),r=b&&b.getBoundingClientRect();return !document.querySelector('.pd').classList.contains('is-eind')&&!!r&&r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"), "scherm: tijdens de film kun je de rest niet overslaan"); await js("document.querySelector('[data-d=over]').click()"); await w(700); klopt(await js("(function(){var t=document.querySelector('.pd-titel').getBoundingClientRect(),v=document.querySelector('.pd-voet').getBoundingClientRect();return t.bottom<=v.top&&v.bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth})()"), "scherm: op de telefoon staat de naam over de knoppen");
    await js("document.querySelector('[data-d=alles]').click()"); await w(2500); klopt(!await js("!!document.querySelector('.pd')") && !(await haal("?licht=1")).club.nieuwe.length, "scherm: de rest overslaan werkt niet");
    /* zonder 3D (de docent zette het uit) */
    await post("/test/updates", { deel: "stadion", uit: 1 }); await koopt(); await open("huis", 1366, 768); klopt(await tot("document.querySelector('.pd.is-plat.is-eind .pd-tribune svg')") && !await js("!!window.CB3D"), "scherm: geen platte presentatie, of het stadion laadt toch"); await js("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))"); await w(300); klopt(!await js("document.querySelector('.pd')"), "scherm: Escape sluit niet");
    for (const uit of [1, 0]){
      await post("/test/updates", uit ? { deel: "stadion", uit: 1 } : { deel: "stadion", aan: 1 }); await open("opstelling", uit ? 390 : 1366, uit ? 844 : 768); await tot("document.getElementById('cbElftalfoto')"); await js("document.getElementById('cbElftalfoto').click()"); klopt(await tot("CBW_ELFTAL.kijk().foto()", 15000), "scherm: geen elftalfoto" + (uit ? " zonder 3D" : ""));
      klopt((await js("CBW_ELFTAL.kijk().foto().bijschrift")).match(/\(\d+\)/g).length === 11 && await js("CBW_ELFTAL.kijk().foto().width") === 2000 && await js("document.documentElement.scrollWidth<=innerWidth"), "scherm: de foto of het bijschrift klopt niet");
      await js("CBW_ELFTAL.openen.proef=function(f){window.PR=f.contentDocument.images[0].naturalWidth}"); await js("document.querySelector('.cbo [data-d=print]').click()"); klopt(await tot("window.PR===2000", 4000), "scherm: printen maakt geen blad"); await js("document.querySelector('.cbo [data-d=sluit]').click()"); await w(200); klopt(await js("!document.querySelector('.cbo,.tn-dlg')&&document.activeElement.id==='cbElftalfoto'"), "scherm: de foto sluit niet netjes");
    }
    /* tik op een tekst en dan Escape: alles is weg, en de pagina scrolt weer. Ook als de browser de laag zelf sluit */
    const weg = "!document.querySelector('.pd,.cbo,.tn-dlg,canvas.tn-doek')&&document.documentElement.style.overflow!=='hidden'";
    await koopt(); await open("huis", 1366, 768); await tot("document.querySelector('.pd.is-klaar')"); await js("document.querySelector('[data-d=over]').click()"); await w(900); await tik(".pd-titel h2"); await toets("Escape"); klopt(await js(weg), "scherm: na een tik op de naam sluit Escape niet");
    await open("opstelling", 1366, 768); await tot("document.getElementById('cbElftalfoto')"); await js("document.getElementById('cbElftalfoto').click()"); await tot("window.CBW_ELFTAL&&CBW_ELFTAL.kijk().foto()", 15000);
    await js("document.querySelector('[data-d=groot]').click()"); await w(200); klopt(await js("document.querySelector('.cbo-foto canvas').getBoundingClientRect().height>700&&document.activeElement.dataset.d==='klein'"), "scherm: de foto wordt niet groot"); await tik(".cbo-foto canvas"); await toets("Escape"); klopt(await js("!!document.querySelector('.cbo:not(.is-groot)')"), "scherm: Escape maakt de foto niet weer klein"); await tik(".cbo-foto canvas"); await toets("Escape"); klopt(await js(weg), "scherm: na een tik op de foto sluit Escape niet");
    for (const hoe of ["dispatchEvent(new Event('cancel',{cancelable:true}))", "close()"]){ await js("document.getElementById('cbElftalfoto').click()"); await tot("document.querySelector('.cbo')"); await js("document.querySelector('.tn-dlg')." + hoe); await w(300); klopt(await js(weg), "scherm: de browser sluit de laag en er blijft iets staan: " + hoe); }
    /* Overslaan terwijl er nog gebouwd wordt: meteen dicht, zonder fout, en de film begint niet alsnog */
    await koopt(); await open("huis", 1366, 768); klopt(await js("new Promise(function(k){var n=0,i=setInterval(function(){var v=window.CBW_PODIUM&&CBW_PODIUM.kijk();if(v&&v.T&&!v.gereed){clearInterval(i);v.$('[data-d=over]').click();k(true)}else if(++n>3000){clearInterval(i);k(false)}},4)})"), "scherm: het klaarzetten was te snel om te proberen"); await w(3000); klopt(await js(weg), "scherm: na Overslaan tijdens het klaarzetten komt de film toch");
    /* zonder videokaart, en niemand vroeg erom: eerst het platte beeld, en de film pas na een klik */
    await js("TONEEL.software=function(){return true}"); await koopt(); await js("CBKERN.api('').then(function(j){CBKERN.club=j.club;CBLATER.nieuweSpeler()})"); klopt(await tot("document.querySelector('.pd.is-eerst .pd-tribune')") && !await js("!!document.querySelector('canvas.tn-doek')"), "scherm: zonder videokaart begint de zware film vanzelf"); klopt(await js("document.querySelector('[data-d=weer]').offsetWidth>0&&document.querySelector('[data-d=weer]').textContent==='Bekijk de film'"), "scherm: geen knop voor de film"); await js("document.querySelector('[data-d=weer]').click()"); klopt(await tot("document.querySelector('.pd.is-klaar:not(.is-plat) canvas.tn-doek')", 20000), "scherm: de film komt niet na de knop"); await js("CBW_PODIUM.sluiten()");
    /* trage of slechte wifi */
    await s("Network.enable"); await s("Network.setBypassServiceWorker", { bypass: true }); await s("Network.setCacheDisabled", { cacheDisabled: true }); await s("Fetch.enable", { patterns: [{ urlPattern: "*clubbaas-toneel.*" }] }); let vast = [], mis = ""; const door = id => s("Fetch.continueRequest", { requestId: id }).catch(() => {});
    pauze = (id, u) => { if (mis === "css" && /toneel\.css/.test(u)){ mis = ""; s("Fetch.failRequest", { requestId: id, errorReason: "Failed" }); } else if (mis === "hang" && /toneel\.js/.test(u)) vast.push(id); else door(id); };
    await open("opstelling", 1366, 768); await tot("document.getElementById('cbElftalfoto')"); mis = "css"; await js("document.getElementById('cbElftalfoto').click()"); await w(2000); klopt(await js("!document.querySelector('.tn-dlg')&&!document.getElementById('cbElftalfoto').disabled&&/laden lukte niet/.test(document.body.textContent)"), "scherm: zonder opmaak gaat het onderdeel toch open, of er is geen melding");
    await js("document.getElementById('cbElftalfoto').click()"); klopt(await tot("window.CBW_ELFTAL&&CBW_ELFTAL.kijk()&&CBW_ELFTAL.kijk().foto()&&getComputedStyle(document.querySelector('.tn-dlg')).padding==='0px'", 15000), "scherm: na een mislukte download blijft het onderdeel kapot"); await js("document.querySelector('.cbo [data-d=sluit]').click()");
    await open("opstelling", 1366, 768); await tot("document.getElementById('cbElftalfoto')"); mis = "hang"; await js("document.getElementById('cbElftalfoto').click()"); await w(900); klopt(await js("document.getElementById('cbElftalfoto').textContent") === "Even laden", "scherm: de knop zegt niet dat hij laadt"); await js("CBKERN.naar('vragen')"); mis = ""; await Promise.all(vast.map(door)); vast = []; await w(2500); klopt(await js("CBKERN.scherm==='vragen'&&!!window.CBW_ELFTAL&&!document.querySelector('.tn-dlg')"), "scherm: het onderdeel opent over een ander scherm heen"); await js("CBKERN.naar('opstelling')"); await w(500); klopt(await js("(function(){var b=document.getElementById('cbElftalfoto');return !b.disabled&&b.textContent!=='Even laden'})()"), "scherm: de knop blijft op Even laden staan");
    await open("opstelling", 1366, 768); await tot("document.getElementById('cbElftalfoto')"); mis = "hang"; await js("document.getElementById('cbElftalfoto').click()"); klopt(await tot("!document.getElementById('cbElftalfoto').disabled&&/laden lukte niet/.test(document.body.textContent)", 25000), "scherm: een download die hangt, zet de knop voorgoed vast"); mis = ""; await js("document.getElementById('cbElftalfoto').click()"); klopt(await tot("window.CBW_ELFTAL&&CBW_ELFTAL.kijk()&&CBW_ELFTAL.kijk().foto()", 15000), "scherm: na een download die bleef hangen lukt het niet opnieuw"); await s("Fetch.disable");
    klopt(!stuk.length, "scherm: fouten op de pagina: " + stuk.slice(0, 3).join(" | "));
  } catch (e){ klopt(false, "scherm: " + e.message); }
  finally { await zeg("Target.closeTarget", { targetId }).catch(() => {}); await zeg("Target.disposeBrowserContext", { browserContextId }).catch(() => {}); ws.close(); }
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("De 3D-onderdelen kloppen (" + n + " controles).");
