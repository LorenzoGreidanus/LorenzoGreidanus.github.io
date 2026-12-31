/* Update 2.1: de spelersbus zelf ontwerpen (/bus, clubbaas-bus.js, clubbaas-busscherm.js). node server/test-clubbaas-bus.mjs */
import { register } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js"); await import("../leermiddelen/clubbaas-iconen.js");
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
const IDS = ["a", "b", "c", "d"], NAMEN = ["FC Zeedijk", "De Kade", "Kanaalkoers Zuid-Beijerl", "SV Polder"];
for (let i = 0; i < IDS.length; i++) await api(IDS[i], "/start", { naam: NAMEN[i], k1: "#F26749", k2: "#FBF6F1", logo: "voetbal" });
const T = id => obj("c:" + id).tm, L = obj("liga"), zet = (id, o) => api(id, "/test/beheer-zet", o), js = JSON.stringify, lees = async i => (await api(i, "?licht=1")).club;
klopt(IDS.every(i => T(i) && T(i).div), "de clubs zijn niet gestart");
const P = globalThis.CBPLAATSEN;

/* ---------- de spelersbus: regels ---------- */
const B = globalThis.CBBUS, eerlijk = c => JSON.stringify(B.vol(c));
{ const t = { k1: "#F26749", k2: "#FBF6F1" }; klopt(js(B.vol(t)) === js({ type: "tour", patroon: "banen", tekst: "naam", emb: "ja", dak: "geen", k1: "#F26749", k2: "#FBF6F1", kl: "#14224C" }), "de standaard bus: " + eerlijk(t));
  klopt(B.zet(t, { type: "dubbel", k1: "#14224c" }).ok && js(t.bus) === '{"type":"dubbel","k1":"#14224C"}' && B.vol(t).kl === "#FBF6F1", "alleen het verschil bewaren: " + js(t.bus));
  klopt(B.zet(t, { type: "tour", k1: "#F26749" }).ok && !("bus" in t), "terug naar de standaard laat iets achter"); B.zet(t, { kl: "#FFFFFF" }); B.zet(t, { k1: "#FFFFFF" }); klopt(B.vol(t).kl === "#FFFFFF", "zelf gekozen letters veranderen vanzelf");
  for (const x of [null, [], "x", {}, { type: "raket" }, { type: ["tour"] }, { type: "constructor" }, { k1: "red" }, { k1: "#12345" }, { k1: '#123456"><b>' }, { kl: 4 }, { dak: "" }, { tekst: "stom" }, { naam: "x" }]) klopt(B.zet({ k1: "#F26749" }, x).fout, "dit had geweigerd moeten worden: " + js(x));
  klopt(eerlijk({ k1: "#F26749", bus: { type: "__proto__", k1: "<b>", dak: 7 } }) === eerlijk({ k1: "#F26749" }), "een kapot ontwerp komt erdoor"); }
{ const zien = new Set(); for (const type of B.KEUS.type) for (const pat of B.KEUS.patroon) for (const dak of B.KEUS.dak) for (const h of [0, 0.8, 1.57, 2.6, 3.14, -0.7, -1.57, -2.5]){ const t = B.svg({ k1: "#C8102E", k2: "#FBF6F1", bus: { type: type[0], patroon: pat[0], dak: dak[0] } }, h, 3); zien.add(t); if (!klopt(!/NaN|undefined|Infinity/.test(t) && t.length < 6000, "de kleine bus is kapot of te zwaar: " + type[0] + " " + pat[0] + " " + h + " " + t.length)) break; }
  klopt(zien.size === 3 * 7 * 4 * 8, "twee bussen zien er gelijk uit: " + zien.size); }
for (const type of B.KEUS.type) for (const d of B.BUS[type[0]].delen) for (const pat of B.KEUS.patroon) for (const v of B.patroon(type[0], pat[0])) klopt(B.knip(v, d.p).every(q => q.every(Number.isFinite)), "het patroon " + pat[0] + " klopt niet");

/* ---------- de spelersbus: bewaren en laten zien ---------- */
nu = om("2027-01-08T13:55:00+01:00"); klopt(!("bus" in await lees("a")) && (await api("a", "/bus", { type: "oud" }))._status === 409 && !T("a").bus, "te vroeg kun je al een bus maken");
nu = om("2027-01-08T14:01:00+01:00"); klopt((await lees("a")).bus.type === "tour", "er is geen standaard bus");
{ const j = await api("a", "/bus", { type: "oud", patroon: "vlam", dak: "bal", k2: "#ea9836", naam: "scheldwoord" }); klopt(j.club && j.club.bus.type === "oud" && j.club.bus.k2 === "#EA9836" && js(T("a").bus) === '{"type":"oud","patroon":"vlam","dak":"bal","k2":"#EA9836"}', "bewaren: " + js(T("a").bus)); }
klopt((await api("a", "/bus", { type: "raket" }))._status === 400 && (await api("a", "/bus", {}))._status === 400 && T("a").bus.type === "oud", "een fout ontwerp wordt bewaard");
await api("a", "/plaats", { plaats: "zwolle" }); await api("b", "/plaats", { plaats: "texel" });
{ const c = (await api("b", "/landkaart")).clubs, a = c.find(x => x.naam === NAMEN[0]), b = c.find(x => x.naam === NAMEN[1]); klopt(a && B.vol(a).type === "oud" && B.vol(a).dak === "bal", "een ander ziet je bus niet"); klopt(b && !b.bus, "een gewone bus kost extra gegevens"); }
/* de gezichten achter de ramen: alleen eigen spelers van die club, zonder te laten zien wie er in de opstelling staat */
{ const q = n => api("b", "/landkaart?bus=" + encodeURIComponent(n)), j = await q(NAMEN[0]), eigen = T("a").spelers.map(x => x.naam).sort(); klopt(j.spelers && js(j.spelers) === js(eigen), "in de bus zitten andere spelers dan in de selectie: " + js(j).slice(0, 200));
  klopt(Object.keys(j).filter(k => k !== "_status").join() === "spelers", "de bus stuurt te veel mee: " + Object.keys(j));
  klopt((await q(NAMEN[2])).fout && (await q("bestaat niet")).fout && (await q("")).fout, "een club die niet op de kaart staat geeft toch spelers: " + js([await q(NAMEN[2]), await q("bestaat niet"), await q("")]).slice(0, 300)); }
await api("a", "/test/updates", { deel: "kaart", uit: 1 }); klopt((await api("a", "/bus", { type: "tour" }))._status === 409 && !("bus" in await lees("a")), "de kaart staat uit, maar de bus is er nog"); await api("a", "/test/updates", { deel: "kaart", aan: 1 }); klopt((await lees("a")).bus.type === "oud", "de bus is weg na uit en aan");

/* ---------- de pagina ---------- */
const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8"), drie = bron("clubbaas-drie.js"), kaart = bron("clubbaas-landkaart.js");
klopt(!/clubbaas-bus/.test(sw + bron("clubbaas.html")), "de bus laadt mee met het eerste scherm"); klopt(/bus: \[\[[^\n]*'clubbaas-bus\.js'/.test(drie) && /busOpen: busOpen/.test(drie) && /busOpen: viaDrie/.test(bron("clubbaas-later.js")), "de bus gaat niet open"); klopt(/data-lkmaak/.test(kaart) && /data-lkbekijk/.test(kaart) && /B\.svg\(/.test(kaart), "de kaart kent de bus niet");
klopt(!/HUID|ellipse/.test(bron("clubbaas-bus.js")), "er zitten verzonnen poppetjes in de bus");
for (const [f, m] of [["clubbaas-bus.js", 8000], ["clubbaas-busscherm.js", 10500]]){ klopt(gzipSync(bron(f)).length < m, f + ": " + gzipSync(bron(f)).length); klopt(!/[\u2013\u2014]/.test(bron(f)), f + ": gedachtestreepje"); }
console.log(fouten.length ? "FOUT\n- " + fouten.join("\n- ") : n + " controles, de spelersbus is goed"); process.exit(fouten.length ? 1 : 0);
