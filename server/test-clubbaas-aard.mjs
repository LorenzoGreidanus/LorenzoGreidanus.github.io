/* Test: aardrijkskunde en topografie vragen vanaf seizoen 2 niet meer hetzelfde. Met de echte vragenbank, zonder server:

     node server/test-clubbaas-aard.mjs

   Voor update 2.3 is alles zoals het was. Daarna staan landen en hoofdsteden alleen bij topografie. Code 1 bij een fout. */
import { readFileSync } from "node:fs";
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"), C = globalThis.CLUBBAAS, fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
let nu = Date.UTC(2027, 0, 14, 9); Date.now = () => nu;
const objs = {}, env = { CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => obj(x).fetch(new Request(u, i)) }) } };
function obj(x){
  if (!objs[x]){
    const m = new Map(), storage = { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); }, delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => null, setAlarm: async () => {},
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[x] = new M.Clubbaas({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); objs[x].st = storage;
  }
  return objs[x];
}
env.ASSETS = { fetch: async r => { try { return new Response(readFileSync(new URL(".." + new URL(r.url).pathname, import.meta.url))); } catch (e){ return new Response("", { status: 404 }); } } };
const api = (pad, body) => { const u = new URL("https://x/api/clubbaas" + pad); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id: "a", lokaal: true, school: false, magDoor: async () => true }).then(r => r.json()); };
await api("/start", { naam: "FC Zeedijk", k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" });
const A = Object.values(objs).find(o => o.tm), tm = A.tm;
const vraag = async q => { tm.vraag = null; tm.wachtTot = 0; return api("/vraag?" + q); };
const reeks = async (q, aantal) => { const l = []; for (let i = 0; i < aantal; i++){ const j = await vraag(q); l.push(Object.assign({ tp: tm.vraag && tm.vraag.tp, vo: tm.vraag && tm.vraag.vo }, j)); } return l; };
const dubbel = j => !!j.svg || /hoofdstad van|de hoofdstad\?|Welk land is dit/.test(j.vo || j.v || "");

/* ---------- 1. de bank zelf ---------- */
{
  const { laadVragen } = await import("./stadvragen.js"), bank = await laadVragen(env, "https://x", "aard"), na = M.aardZonderTopo(bank), tel = {}; na.forEach(q => { tel[q.t] = (tel[q.t] || 0) + 1; });
  klopt(bank.some(q => q.t === "landvormen") && bank.delen.topografie, "de bank zelf is veranderd: andere spellen gebruiken hem ook");
  klopt(!na.some(q => q.svg || /^Wat is de hoofdstad van|de hoofdstad\?$|^Welk land is dit/.test(q.v)), "er staat nog een land of hoofdstad bij aardrijkskunde: " + JSON.stringify(na.filter(q => /hoofdstad van/.test(q.v)).map(q => q.v)));
  klopt(tel.rivieren >= 40 && Object.keys(tel).every(t => na.delen[t]) && Object.keys(na.delen).every(t => tel[t] >= 3), "de onderdelen en de vragen passen niet bij elkaar: " + JSON.stringify(tel));
  for (const niv of [1, 2, 3, 4]) klopt(na.filter(q => q.n === niv).length >= 60, "te weinig vragen op niveau " + niv + ": " + na.filter(q => q.n === niv).length);
  for (const q of ["Aan welke rivier ligt Nijmegen?", "Welk land grenst in het oosten aan Nederland?"]) klopt(na.some(x => x.v === q && x.t === "rivieren"), "deze vraag hoort te blijven: " + q);
  console.log("rivieren per niveau:", [1, 2, 3, 4].map(k => na.filter(q => q.t === "rivieren" && q.n === k).length).join(", "), "| aardrijkskunde van", bank.filter(q => !q.vlag).length, "naar", na.length);
}
/* ---------- 2. seizoen 1: zoals het was ---------- */
{
  const l = await reeks("vak=aard&niv=1&deel=landvormen", 12); klopt(l.every(j => j.tp === "landvormen") && l[0].delen.some(d => d[0] === "landvormen"), "voor de update is het onderdeel al weg");
}
/* ---------- 3. seizoen 2 ---------- */
nu = Date.UTC(2027, 2, 3, 9); obj("liga").lg.seizoen = 2;
tm.zwak = { "aard|landvormen": [1, 9, "vormen van landen", nu], "aard|topografie": [1, 9, "topografie: hoofdsteden", nu], "aard|klimaten": [1, 9, "klimaten", nu] };
tm.kent = { aard: { n: [3, 27], o: { landvormen: "0001000000", topografie: "0001000000", klimaten: "0001000000" }, d: { landvormen: "vormen van landen", topografie: "topografie: hoofdsteden", klimaten: "klimaten" } } };
{
  const l = []; for (const k of [1, 2, 3, 4]) l.push(...await reeks("vak=aard&niv=" + k, 60));
  klopt(l.every(j => j.token) && !l.some(dubbel), "aardrijkskunde vraagt nog een land of hoofdstad: " + (l.find(dubbel) || {}).vo); klopt(l[0].delen.map(d => d[0]).join() === "waarom,examen-ak,bevolking,klimaten,kaartlezen,rivieren", "de keuzelijst klopt niet: " + JSON.stringify(l[0].delen));
  const r = await reeks("vak=aard&niv=2&deel=rivieren", 20); klopt(r.every(j => j.tp === "rivieren" && tm.vraag.deel === "rivieren, bergen en zeeën"), "het nieuwe onderdeel geeft andere vragen");
  const o = await reeks("vak=aard&niv=2&deel=landvormen", 10); klopt(o.every(j => j.token && !dubbel(j)), "een oud onthouden onderdeel loopt vast");
  const z = await vraag("vak=aard&niv=2&zwak=landvormen"); klopt(z.token && !z.zwakSet && !dubbel(z), "een oefenset van een oud onderdeel loopt vast");
  const c = (await api("")).club; klopt(c.zwak.every(x => x.tp === "klimaten") && c.zwak.length === 1, "een oud onderdeel staat nog bij de zwakke plekken: " + JSON.stringify(c.zwak)); klopt(c.kent.aard.o.map(x => x[0]).join() === "klimaten" && c.kent.aard.n === 30, "Wat kan ik al? toont een oud onderdeel: " + JSON.stringify(c.kent.aard));
  const t = await reeks("vak=topo&niv=2&deel=eu", 10); klopt(t.every(j => j.topo) && t[0].delen.length === 9, "topografie is veranderd");
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Aardrijkskunde en topografie zijn uit elkaar (" + n + " controles).");
