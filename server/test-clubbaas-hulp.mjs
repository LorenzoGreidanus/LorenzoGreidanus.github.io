/* Test voor de eerlijke hulp vanaf seizoen 2, met de echte klasse Clubbaas en een nagebootste opslag, zonder server:

     node server/test-clubbaas-hulp.mjs

   1 de kracht van een club: de beste elf en de training, los van wie er opgesteld staat,
   2 seizoen 1 blijft zoals het was: alleen de opgestelde elf telt,
   3 vanaf seizoen 2 telt de hele club, bij de korting, de inhaalgroei, het scherm en Beheer,
   4 het startpakket: pas vanaf seizoen 4, eerlijk naar de laagste divisie en voor elke nieuwe club in een seizoen hetzelfde. Code 1 bij een fout. */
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
const api = (id, pad, body) => { const u = new URL("https://x/api/clubbaas" + pad); return M.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, lokaal: true, school: false, magDoor: async () => true }).then(r => r.json()); };
const club = naam => Object.values(objs).filter(o => o.tm && o.tm.naam === naam)[0], start = async (id, naam) => { const j = await api(id, "/start", { naam, k1: "#204ECF", k2: "#FBF6F1", logo: "voetbal" }); klopt(j.club, "starten lukt niet: " + j.fout); return club(naam); };
const R = C.REGELS, gem = l => l.reduce((a, x) => a + x, 0) / l.length, elf = t => gem(t.basis.map(i => t.spelers.find(s => s.id === i).kw)), rond = x => Math.round(x * 10) / 10;

/* ---------- 1. de kracht ---------- */
{
  const l = C.startSelectie("proef", 60), k = C.krachtElf(l), best = gem(C.besteElf(l, "4-3-3", 0).map(i => l.find(s => s.id === i).kw));
  klopt(k >= best - 1e-9, "de beste elf is zwakker dan die in 4-3-3: " + k + " en " + best);
  klopt(C.krachtElf(l.map(s => Object.assign({}, s, { fit: 5, geschorst: 2, blessure: 9e15 }))) === k, "moeheid of een blessure telt mee in de kracht van een club");
  klopt(C.krachtElf(l.concat({ id: "x", rol: "SP", pos: "AAN", kw: 40 })) === k, "een zwakke speler erbij maakt de club anders");
  klopt(C.krachtElf(l.concat({ id: "x", rol: "SP", pos: "AAN", kw: 88 })) > k, "een sterke speler erbij maakt de club niet sterker");
  klopt(Math.abs(C.clubKracht(l, 3) - C.clubKracht(l, 1) - 2 * R.trainTelt) < 1e-9 && C.clubKracht(l, 0) === k, "de training telt niet goed mee");
  klopt(C.krachtElf([]) === 0 && C.krachtElf(l.slice(0, 5)) > 0, "een te kleine selectie geeft een fout");
}
/* ---------- 2. seizoen 1 ---------- */
const A = await start("a", "FC Zeedijk"), B = await start("b", "De Kade"), D = await start("d", "SC Polder"), L = obj("liga"), alle = [A, B, D];
const bewaar = async () => { for (let i = 0; i < 2; i++) for (const x of alle) await x.bewaarClub(true); };
for (const x of alle){ x.tm.spelers.forEach(s => { s.kw = 60; }); x.tm.munten = 5000; } B.tm.tr = { snelheid: 5, schieten: 5, passen: 5, verdedigen: 5, keepen: 5 }; D.tm.tr = { ...B.tm.tr };
klopt(!A.tm.nieuws.some(x => x.s === "startpakket"), "in seizoen 1 is er al een startpakket"); await bewaar();
{ const a = (await api("a", "")).club.achter; klopt(a && a.verschil === 0 && !a.korting && !("heel" in a), "in seizoen 1 telt de training al mee: " + JSON.stringify(a)); }
/* ---------- 3. seizoen 2 ---------- */
nu = Date.UTC(2027, 2, 3, 9); L.lg.seizoen = 2; await L.bewaarLiga(); for (const x of alle) x.tm.seizoen = 2; await bewaar();
{
  const j = await api("a", ""), a = j.club.achter, wil = rond(gem([0, 4, 4]) * R.trainTelt); klopt(a.heel && Math.abs(a.verschil - wil) < .11 && a.korting === R.marktKorting, "wie met de training achterloopt, krijgt geen hulp: " + JSON.stringify(a) + ", verwacht " + wil);
  const b = (await api("b", "")).club.achter; klopt(b.verschil < 0 && !b.korting, "wie voorloopt krijgt hulp: " + JSON.stringify(b));
  const g = (await L.fetch(new Request("https://liga/liga/beheer-lijst", { method: "POST", body: "{}" })).then(r => r.json())).divs[0]; klopt(g && g.heel && g.clubs.filter(x => x.inhaal).map(x => x.naam).join() === "FC Zeedijk" && !("kr" in g.clubs[0]), "Beheer toont andere clubs met hulp: " + JSON.stringify(g && g.clubs.map(x => [x.naam, x.inhaal])));
  /* een zwakke elf opstellen levert niets op */
  B.tm.spelers.forEach((s, i) => { s.kw = B.tm.basis.includes(s.id) ? 60 : 50; }); for (const x of [A, D]) x.tm.tr = { ...B.tm.tr }; await bewaar();
  const p = B.tm.basis.slice(), zwak = B.tm.spelers.filter(s => !p.includes(s.id)); B.tm.basis = p.map(i => { const s = B.tm.spelers.find(x => x.id === i), k = zwak.findIndex(z => z.pos === s.pos); return k < 0 ? i : zwak.splice(k, 1)[0].id; }); await bewaar();
  klopt(elf(B.tm) < 57, "de proef met een zwakke opstelling klopt niet: " + elf(B.tm)); const z = (await api("b", "")).club.achter; klopt(!z.korting && Math.abs(z.verschil) < .11, "een zwakke opstelling geeft korting: " + JSON.stringify(z)); B.tm.basis = p;
  /* een echt zwakkere club krijgt wel hulp, en die stopt als hij is bijgekomen */
  A.tm.spelers.forEach(s => { s.kw = 54; }); await bewaar(); klopt((await api("a", "")).club.achter.korting === R.marktKorting, "een zwakkere club krijgt geen korting"); A.tm.spelers.forEach(s => { s.kw = 60; }); await bewaar(); klopt(!(await api("a", "")).club.achter.korting, "de korting stopt niet");
}
/* ---------- 4. het startpakket ---------- */
{
  const x = await start("e", "VV Maart"); klopt(!x.tm.nieuws.some(y => y.s === "startpakket") && x.tm.tr.passen === 1, "in seizoen 2 is er al een startpakket"); alle.push(x); x.tm.spelers.forEach(s => { s.kw = 60; }); x.tm.tr = { ...B.tm.tr };
  B.tm.spelers.forEach(s => { s.kw = 66; }); A.tm.spelers.forEach(s => { s.kw = 66; }); D.tm.spelers.forEach(s => { s.kw = 66; }); x.tm.spelers.forEach(s => { s.kw = 66; }); x.tm.tr.keepen = 2; await bewaar();
  nu = Date.UTC(2027, 7, 31, 9); L.lg.seizoen = 4; L.lg.ronde = 0; await L.bewaarLiga();
  const nieuw = []; for (const nm of ["Nieuw Een", "Nieuw Twee", "Nieuw Drie"]) nieuw.push(await start(nm.slice(-4), nm));
  nieuw.forEach(y => { const t = y.tm; klopt(Math.abs(elf(t) - (66 - R.startPakket.onder)) <= 1, t.naam + ": de elf is " + elf(t)); klopt(Object.values(t.tr).join() === "4,4,4,4,4", t.naam + ": de training is " + Object.values(t.tr)); klopt(t.munten === R.startMunten && t.basis.length === 11 && t.nieuws.some(q => q.s === "startpakket" && q.tr === 4 && q.kw === Math.round(elf(t))), t.naam + ": munten of bericht: " + t.munten + JSON.stringify(t.nieuws)); klopt(new Set(t.spelers.map(s => s.naam)).size === t.spelers.length, "dubbele namen"); });
  klopt(L.lg.startPak && L.lg.startPak.sz === 4, "het pakket is niet bewaard");
  /* nooit beter dan de grens */
  alle.concat(nieuw).forEach(y => { y.tm.spelers.forEach(s => { s.kw = 84; }); Object.keys(y.tm.tr).forEach(k => { y.tm.tr[k] = 7; }); }); for (const y of alle.concat(nieuw)) await y.bewaarClub(true);
  L.lg.seizoen = 5; const v = await start("laat", "Nieuw Vier"); klopt(elf(v.tm) <= R.startPakket.kwMax + 1 && v.tm.tr.passen === R.startPakket.trMax, "het pakket is te sterk: " + elf(v.tm) + ", " + v.tm.tr.passen);
}
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("De hulp klopt (" + n + " controles).");
