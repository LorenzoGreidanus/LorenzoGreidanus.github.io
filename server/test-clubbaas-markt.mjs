/* Test voor kopen en verkopen op de transfermarkt, met de echte klasse Clubbaas en een nagebootste opslag, zonder server:

     node server/test-clubbaas-markt.mjs

   Een club met de inhaalregeling krijgt 25 procent korting. Verkopen levert 80 procent op, dus op een speler die een club zelf verkocht geldt
   de korting niet: anders levert verkopen en terugkopen elke keer munten op. */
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
/* langs dezelfde weg als de site: behandel() met een ingelogde leerling */
const api = (id, pad, body) => { const u = new URL("https://x/api/clubbaas" + pad); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, lokaal: true, school: false, magDoor: async () => true }).then(r => r.json()); };
await api("a", "/start", { naam: "FC Zeedijk", k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" }); await api("b", "/start", { naam: "De Kade", k1: "#F26749", k2: "#14224C", logo: "anker" });
const club = naam => Object.values(objs).filter(o => o.tm && o.tm.naam === naam)[0], A = club("FC Zeedijk"), B = club("De Kade"), L = obj("liga"); klopt(A && B, "de clubs zijn niet gestart"); A.tm.munten = 1000; await A.bewaarClub(true);
A.tm.munten = 5000; await A.bewaarClub(true);
/* de club loopt achter: het gemiddelde van de klasgenoten ligt veel hoger */
const achter = async () => { A.tm.divGem = 95; await A.bewaarClub(true); };
await achter();
let m = await api("a", "/markt"); klopt(m.spelers && m.spelers.length > 5 && m.korting === C.REGELS.marktKorting, "de markt is niet open met korting: " + JSON.stringify(m).slice(0, 160));
klopt((m.spelers || []).every(s => s.was === C.waarde(s.kw) && s.prijs < s.was), "een gewone speler heeft geen korting");
{ const s = m.spelers.sort((a, b) => a.prijs - b.prijs)[0], voor = A.tm.munten, j = await api("a", "/koop", { id: s.id }); klopt(j.club && voor - j.club.munten === s.prijs, "een gewone speler kost iets anders dan er staat: " + (j.fout || "")); }
/* een sterke speler verkopen en meteen terugkopen, een paar keer */
for (const kw of [66, 78, 85]){
  await achter(); const x = A.tm.spelers.filter(s => s.pos !== "KEE" && !s.huur)[2]; x.kw = kw; delete x.jeugd; delete x.pot; await A.bewaarClub(true); const begin = A.tm.munten;
  const v = await api("a", "/verkoop", { id: x.id }); klopt(v.club && v.club.munten > begin, "verkopen lukt niet: " + (v.fout || ""));
  await achter(); m = await api("a", "/markt"); const t = (m.spelers || []).filter(s => s.naam === x.naam)[0]; klopt(t && t.prijs === C.waarde(kw) && !t.was, "een verkochte speler (" + kw + ") staat er met korting: " + JSON.stringify(t || {}).slice(0, 140));
  const k = await api("a", "/koop", { id: t && t.id }); klopt(k.club && k.club.munten <= begin, "verkopen en terugkopen van een speler van " + kw + " levert " + (k.club ? k.club.munten - begin : k.fout) + " munten op");
  klopt(k.club && !k.club.spelers.some(s => "terug" in s), "het merkteken komt in de selectie terecht");
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("De transfermarkt klopt (" + n + " controles).");
