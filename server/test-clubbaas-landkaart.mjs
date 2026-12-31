/* Update 2.1: je club op de kaart van Nederland (/plaats, /landkaart, clubbaas-landkaart.js). node server/test-clubbaas-landkaart.mjs */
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

/* ---------- de lijst ---------- */
klopt(P.lijst.length >= 80 && new Set(P.lijst.map(x => x.id)).size === P.lijst.length, "dubbele of te weinig plaatsen"); klopt(new Set(P.lijst.map(x => x.prov)).size === 12, "niet elke provincie doet mee");
klopt(P.lijst.every(x => x.prov && x.x > 0 && x.x < 646 && x.y > 0 && x.y < 760), "een plaats valt buiten de kaart"); klopt(!P.plek("__proto__") && !P.plek("constructor") && !P.plek({}) && !P.plek(null), "iets anders geldt als plaats");
{ const km = P.km(P.plek("groningen"), P.plek("maastricht")); klopt(km > 260 && km < 275, "Groningen naar Maastricht: " + km); }

/* ---------- voor 8 januari 14.00 uur ---------- */
nu = om("2027-01-08T13:55:00+01:00"); klopt(!("plaats" in await lees("a")), "te vroeg staat er al een plaats in de club"); klopt((await api("a", "/plaats", { plaats: "zwolle" }))._status === 409 && !T("a").plaats, "te vroeg kun je al kiezen"); klopt((await api("a", "/landkaart"))._status === 409, "te vroeg is de kaart al open");
nu = om("2027-01-08T14:01:00+01:00"); klopt(C.landkaartAan() && !C.updateAan("2.2") && !C.updateAan("2.3"), "de kaart gaat niet open op 8 januari, 14.00 uur");
klopt(/K\.club\.plaats !== undefined \? [^\n]*data-landkaart/.test(bron("clubbaas-later.js")), "op het scherm Stand van voor 12 januari ontbreekt de kaart");

/* ---------- kiezen ---------- */
klopt((await lees("a")).plaats === null, "een club zonder plaats"); klopt((await api("a", "/landkaart")).clubs.length === 0, "er staan clubs op een lege kaart");
{ const j = await api("a", "/plaats", { plaats: "zwolle" }); klopt(j.club && js(j.club.plaats) === '{"id":"zwolle","naam":"Zwolle"}', "kiezen: " + js(j).slice(0, 90)); }
for (const x of ["Zwolle", "nergens", "__proto__", "<b>", null, 4, { a: 1 }, undefined]) klopt((await api("a", "/plaats", { plaats: x }))._status === 400 && T("a").plaats === "zwolle", "dit had geweigerd moeten worden: " + js(x));
await api("b", "/plaats", { plaats: "zwolle" }); await api("c", "/plaats", { plaats: "texel" });
{ const j = await api("a", "/landkaart"); klopt(j.clubs.map(x => x.naam).sort().join() === "De Kade,FC Zeedijk,Kanaalkoers Zuid-Beijerl", "clubs op de kaart: " + js(j.clubs.map(x => x.naam))); klopt(j.clubs.filter(x => x.jij).map(x => x.naam).join() === "FC Zeedijk", "wie ben jij");
  klopt(j.clubs.every(x => Object.keys(x).every(k => ["naam", "k1", "k2", "logo", "vorm", "letters", "emb", "div", "plaats", "stadion", "stadionNaam", "stoelen", "bus", "jij"].includes(k))), "de kaart stuurt te veel mee: " + js(j.clubs[0])); }
await api("b", "/plaats", { plaats: "" }); klopt((await lees("b")).plaats === null && (await api("a", "/landkaart")).clubs.length === 2, "van de kaart halen werkt niet");

/* ---------- los uit te zetten in beheer ---------- */
await api("a", "/test/updates", { deel: "kaart", uit: 1 }); klopt((await api("a", "/landkaart"))._status === 409 && !("plaats" in await lees("a")), "de kaart staat uit, maar is er nog"); await api("a", "/test/updates", { deel: "kaart", aan: 1 }); klopt((await lees("a")).plaats.id === "zwolle", "de plaats is weg na uit en aan");

/* ---------- de pagina ---------- */
const baas = bron("clubbaas.js"), sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
klopt(!/landkaart|plaatsen|nlkaart/.test(sw + bron("clubbaas.html")), "de kaart laadt mee met het eerste scherm"); klopt(/metStijl\('CBLANDKAART', 'landkaart'/.test(baas), "clubbaas.js laadt de kaart niet");
{ globalThis.CBKERN = { C, esc: String, club: {} }; globalThis.CBNL = undefined; new Function("window", bron("clubbaas-landkaart.js"))(globalThis); klopt(!globalThis.CBLANDKAART, "zonder kaart doet het venster of het werkt");
  new Function("window", bron("clubbaas-nlkaart.js"))(globalThis); klopt(globalThis.CBNL.vlak.length === 12, "niet alle provincies"); new Function("window", bron("clubbaas-landkaart.js"))(globalThis); const X = globalThis.CBLANDKAART;
  { const st = [1, 2, 3, 4, 5, 6, 7].map(q => X.stadion({ stadion: q, k1: "#C8102E", k2: "#FBF6F1" }, 48)); klopt(new Set(st).size === 7, "twee niveaus zien er gelijk uit"); klopt(st.every(q => q.length < 3000 && q.includes("#C8102E") && !/NaN|undefined/.test(q)), "het kleine stadion is te zwaar of kapot: " + st.map(q => q.length)); }
  const g = X.groepen([{ plaats: "haarlem" }, { plaats: "zaandam" }, { plaats: "texel" }, { plaats: "haarlem", jij: 1 }], 320); klopt(g.length === 2 && g[0].clubs.length === 3 && g[0].clubs[0].jij, "clubs dicht bij elkaar: " + js(g)); for (const x of P.lijst) klopt(X.dichtst(x.x, x.y) === x, "een tik op " + x.naam + " kiest iets anders"); }
{ const p = C.UPDATES.find(x => x.id === "2.1").punten.find(x => x[1] === "Je club op de kaart"); klopt(p && p[2].length < 150 && bron("clubbaas-updates.html").includes("'Je club op de kaart'"), "de roadmap mist de kaart"); klopt(bron("clubbaas-landkaart.js").includes("CC BY 4.0"), "de bron van de kaart ontbreekt"); }
for (const [f, m] of [["clubbaas-landkaart.js", 12500], ["clubbaas-landkaart.css", 4100], ["clubbaas-plaatsen.js", 3000], ["clubbaas-nlkaart.js", 16000]]){ klopt(gzipSync(bron(f)).length < m, f + ": " + gzipSync(bron(f)).length); klopt(!/[\u2013\u2014]/.test(bron(f)), f + ": gedachtestreepje"); }
console.log(fouten.length ? "FOUT\n- " + fouten.join("\n- ") : n + " controles, de landkaart is goed"); process.exit(fouten.length ? 1 : 0);
