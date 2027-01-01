/* Test voor de Lentebeker (server/clubbaas-lente.js), zonder server en zonder internet: de echte klasse uit clubbaas.js met een nagebootste opslag,
   een eigen klok en een vereenvoudigde motor.

     node server/test-clubbaas-lentebeker.mjs                 alles (ongeveer twee minuten)
     node server/test-clubbaas-lentebeker.mjs --snel          zonder de Kerstbeker met oude en nieuwe code naast elkaar
     node server/test-clubbaas-lentebeker.mjs --motor         met de echte voetbalmotor, alleen 31 clubs

   Wat klopt er: elk aantal clubs van 8 tot en met 140, elke club speelt op elke dag waarop dat hoort en nooit twee keer, de finale is op 1 maart om
   12.00 uur, niemand wordt moe, speelronde 1 op 2 maart, uitzetten en weer aan, een server die te laat is, een club die stopt, instappers,
   huurspelers en de academie, een finale na 1 maart zonder dat een club twee wedstrijden tegelijk heeft, de meldingen, de pagina (elke club, elke fase, en niets te zien van wat je nog niet bekeek), en de Kerstbeker met de code van voor de Lentebeker (commit OUD) en de code van nu gelijk (op de wedstrijd bij een beker na, die er sinds v803 bij staat). */
import { register, createRequire } from "node:module"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, rmSync } from "node:fs"; import os from "node:os"; import path from "node:path"; import vm from "node:vm"; import { gzipSync } from "node:zlib";
const arg = process.argv.slice(2), ECHT = arg.includes("--motor"), OUD = "212c03c", wortel = fileURLToPath(new URL("..", import.meta.url));
const MIN = 60000, UUR = 60 * MIN, DAG = 24 * UUR, echt = Date.now.bind(Date), T0 = echt(); let nu = 0; Date.now = () => nu;
let mis = 0, n = 0; const zeg = console.log.bind(console), klopt = (ok, naam, meer) => { n++; if (!ok){ mis++; if (mis < 40) zeg("FOUT  " + naam + (meer === undefined ? "" : ": " + (typeof meer === "string" ? meer : JSON.stringify(meer)).slice(0, 300))); } return ok; };
const NEP = `const rng = z => { let s = z >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export default { VERSIE: 10, NIEUWST: 11, OUDSTE: 4, MOETEMPO: { rustig: 0.85, normaal: 1, snel: 1.35 }, wedstrijd(inv){ globalThis.MOTORTEL = (globalThis.MOTORTEL || 0) + 1; const r = rng(inv.zaad), kr = inv.elf.map(l => l.reduce((a, s) => a + s.kw * (0.5 + 0.5 * s.fit / 100), 0)), score = [0, 0], moms = [];
  for (let m = 1; m <= 90; m++) if (r() < 0.03){ const k = r() < 0.5 * Math.pow(kr[0] / kr[1], 4) ? 0 : 1, sp = 1 + Math.floor(r() * 10); score[k]++; moms.push({ m, s: "goal", k, sp, as: -1, naam: inv.elf[k][sp].naam, asNaam: "", sh: "", xg: .2, groot: 0, blok: 0, vT: m * 5.5, pad: [[60, 50], [100, 50]], stand: score.slice() }); }
  return { MO: { score, schoten: [9, 9], opDoel: score.slice(), xg: [1, 1], eindFit: inv.elf.map(l => l.map(() => 50)) }, momenten: moms, bezit: [50, 50], verlengd: false }; } };`;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){ if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  if (${!ECHT} && /clubbaas-motor\\.js$/.test(s)) return { url: ${JSON.stringify("data:text/javascript," + encodeURIComponent(NEP))}, shortCircuit: true }; return n(s, c); }`), import.meta.url);
const C = createRequire(import.meta.url)("../leermiddelen/clubbaas-data.js"), S = await import("./clubbaas.js"), K = await import("./clubbaas-lente.js"), R = C.REGELS, nl = C.lokaal;
const klok = t => new Date(t + C.verschil(t)).toISOString().slice(0, 16).replace("T", " ");
const logboek = []; console.error = (...a) => { logboek.push(a.join(" ").slice(0, 200)); }; console.warn = (...a) => { if (/mislukt|past niet/.test(a.join(" "))) logboek.push(a.join(" ").slice(0, 200)); };

/* ---------- 1. elk aantal clubs: loting, poules, goud en zilver, en de kalender ---------- */
{
  const FIN = nl(C.LENTE.finale), pn = i => "P" + i;
  for (let c = 8; c <= 140; c++){
    const r = C.rng(c), clubs = Array.from({ length: c }, (_, i) => ({ id: "c" + i, kw: 60 + r() * 20 })), x = { groepen: K.loot(clubs, "z" + c, pn) }, w = () => [Math.floor(r() * 4), Math.floor(r() * 4)], RR = Math.max(K.rondesVoor(2 * x.groepen.length), K.rondesVoor(c - 2 * x.groepen.length));
    x.stappen = K.plan(C.LENTE.start, FIN, RR); if (!klopt(x.stappen, "het schema past niet", c)) continue;
    const dagen = x.stappen.map(s => C.dagVan(s.t) + s.s); klopt(new Set(x.stappen.slice(0, -2).map(s => C.dagVan(s.t))).size === x.stappen.length - 2 && x.stappen.every((s, i) => !i || s.t > x.stappen[i - 1].t), "twee rondes op een dag", c + " " + dagen);
    klopt(klok(x.stappen[x.stappen.length - 1].t) === "2027-03-01 12:00" && klok(x.stappen[0].t) === "2027-02-20 12:00" && klok(x.stappen[3].t) >= "2027-02-2" + (c > 128 ? 3 : 4), "de dagen van het toernooi", c + " " + dagen);
    klopt(x.groepen.flatMap(g => g.ids).length === c && x.groepen.every(g => g.ids.length === 3 || g.ids.length === 4), "poules", c);
    const teller = {}; for (const st of x.stappen){
      const p = K.lenteParen(x, st), al = new Set(); p.forEach(q => [q.a, q.b].forEach(id => { klopt(id && !al.has(id), "twee keer op een dag", c + " " + id); al.add(id); teller[id] = (teller[id] || 0) + 1; }));
      klopt(new Set(p.map(q => q.m)).size === p.length, "wedstrijdnummer dubbel", c);
      if (st.s === "p") klopt(p.length === x.groepen.reduce((a, g) => a + Math.floor(g.ids.length / 2), 0), "een club mist een poulewedstrijd", c);
      p.forEach(q => { const s = w(); if (q.soort === "p") q.w[2] = { s }; else { if (s[0] === s[1]) s[r() < 0.5 ? 0 : 1]++; q.w.s = s; q.w.door = s[0] > s[1] ? q.a : q.b; } });
      st.klaar = 1; if (st.s === "p" && st.i === 2){ x.ko = K.verdeel(x); const erin = [x.ko.goud, x.ko.zilver].map(k => k.rondes[0].flatMap(q => [q.a, q.b]).filter(Boolean)); klopt(new Set(erin.flat()).size === c && erin.flat().length === c, "na de poules speelt niet elke club verder", c); }
      else if (st.s === "k") for (const k of [x.ko.goud, x.ko.zilver]) if (K.rondesVoor(k.n) - k.rondes.length === st.nog) K.volgende(k);
    }
    for (const k of [x.ko.goud, x.ko.zilver]) klopt(k.rondes.length === K.rondesVoor(k.n) && k.rondes[k.rondes.length - 1][0].door, "geen winnaar", c);
    klopt(Math.min(...clubs.map(q => teller[q.id] || 0)) >= 2 + (c % 4 ? 0 : 1), "een club speelt te weinig", c);
  }
  /* instappers passen altijd: zilver krijgt nooit een ronde meer dan er dagen zijn */
  for (const c of [8, 16, 29, 32, 64, 95, 128]) for (const begonnen of [false, true]){
    const x = { groepen: K.loot(Array.from({ length: c }, (_, i) => ({ id: "c" + i, kw: 60 + i / 9 })), "i", pn) }; x.stappen = K.plan(C.LENTE.start, FIN, Math.max(K.rondesVoor(2 * x.groepen.length), K.rondesVoor(c - 2 * x.groepen.length)));
    let geen = 0; for (let i = 0; i < 40; i++) if (K.erbij(x, "x" + i, begonnen) === null) geen++;
    const z = K.verdeel(x).zilver, dagen = x.stappen.filter(s => s.s === "k").length; klopt(K.rondesVoor(z.n) <= dagen + 1 && geen > 0, "zilver heeft een ronde te veel", c + " " + z.n);
  }
}

/* ---------- 1a. een finale na 1 maart: geen ronde tegelijk met de competitie, de Klassenbeker of een vrijdag om 12.00 uur (Supercup) ---------- */
{
  C.zetVanaf(C.seizoenVanaf(2)); let gepast = 0; const druk = t => [C.volgendeWedstrijd(t - UUR), C.volgendeBeker(t - UUR), C.volgendeVrijdag(t - UUR)].some(q => Math.abs(q - t) < 30 * MIN), DAGEN = ["02-20", "02-22", "02-25", "02-28", "03-02", "03-05", "03-12"], FINS = ["03-01T12:00", "03-03T15:00", "03-05T10:00", "03-08T10:00", "03-19T10:00"];
  for (let RR = 2; RR <= 7; RR++) for (const d of DAGEN) for (const f of FINS){ const st = K.plan("2027-" + d, nl("2027-" + f), RR), waar = d + " tot " + f + ", " + RR + " rondes"; if (!st) continue; gepast++;
    klopt(st.length === 3 + RR - 1 + 2 && st.every((s, i) => !i || s.t > st[i - 1].t) && C.dagVan(st[0].t) >= "2027-" + d, "de volgorde van het schema", waar); klopt(!st.slice(0, -2).some(s => druk(s.t)), "een ronde tegelijk met een andere wedstrijd", waar + " " + st.map(s => klok(s.t)));
    if (d === "02-20" && RR < 7) klopt(C.dagVan(st[st.length - 3].t) < "2027-03-01", "de knock-out schuift mee met de finale", waar); }
  klopt(gepast > 90, "te weinig schema's bekeken", gepast);
  const x = { stappen: K.plan("2027-02-20", nl("2027-03-01T12:00"), 6) }; x.stappen[0].klaar = 1; K.herplan(x, nl("2027-02-27T18:00"), nl("2027-03-16T10:00")); klopt(!x.stappen.slice(1, -2).some(s => druk(s.t)) && klok(x.stappen[x.stappen.length - 1].t) === "2027-03-16 10:00", "opnieuw ingedeeld tegelijk met een andere wedstrijd", x.stappen.map(s => klok(s.t))); C.zetVanaf(0);
}

/* ---------- 1b. de roadmap: een regel die klopt met de aankondiging, ook als de docent de loting verzet, en de trailer blijft weg als de Lentebeker uit staat of verzet is ---------- */
{
  const u = C.UPDATES.find(q => q.id === "2.2.2"), tr = Date.parse("2027-01-05T09:00:00+01:00"); klopt(u && u.t === nl(C.LENTE.aank) && C.UPDATES.every((q, i) => !i || q.t >= C.UPDATES[i - 1].t), "de Lentebeker op de roadmap");
  klopt(u && !/[\u2013\u2014]/.test(JSON.stringify(u)) && !u.punten.some(p => /\d+ (februari|maart)/.test(p.join(" "))), "een vaste datum op de roadmap klopt niet meer als de docent hem verzet"); klopt(C.trailerAan(tr), "de trailer staat er niet");
  C.zetUpdates({ lente: { loting: nl("2027-02-12T10:00") } }); klopt(C.updateT("2.2.2") === nl("2027-02-11T10:00") && !C.trailerAan(tr), "de roadmap schuift niet mee met de loting", klok(C.updateT("2.2.2"))); C.zetUpdates({ lente: { uit: 1 } }); klopt(C.updateT("2.2.2") === Infinity && !C.trailerAan(tr), "uitgezet staat hij nog op de roadmap of in de trailer"); C.zetUpdates({ "2.2.2": { uit: 1 } }); klopt(C.updateT("2.2.2") === nl(C.LENTE.aank), "de regel op de roadmap heeft een eigen schakelaar"); C.zetUpdates({});
  const bh = readFileSync(path.join(wortel, "leermiddelen/beheer.html"), "utf8"), a = bh.indexOf("if (u.id === '2.2.2') return"), rg = bh.slice(a, bh.indexOf("\n", a)); klopt(a > 0 && /bij <strong>Lentebeker/.test(rg) && !/data-cbupd/.test(rg), "Beheer toont knoppen bij de regel van de Lentebeker");
}

/* ---------- opslag en objecten ---------- */
let opslag = {}, levend = {}, meldingen = [];
function maakOpslag(){ const m = new Map(); let alarm = null; return { m, wek: () => alarm, wis: () => { alarm = null; },
  get: async k => { if (!Array.isArray(k)) return structuredClone(m.get(k)); const u = new Map(); k.forEach(x => { if (m.has(x)) u.set(x, structuredClone(m.get(x))); }); return u; },
  put: async (k, v) => { if (k && typeof k === "object") Object.keys(k).forEach(x => m.set(x, structuredClone(k[x]))); else m.set(k, structuredClone(v)); },
  delete: async k => Array.isArray(k) ? k.filter(x => m.delete(x)).length : m.delete(k), deleteAll: async () => m.clear(),
  list: async o => { let l = [...m.keys()].filter(k => (!o.prefix || k.startsWith(o.prefix)) && (!o.startAfter || k > o.startAfter)).sort(); if (o.limit) l = l.slice(0, o.limit); return new Map(l.map(k => [k, structuredClone(m.get(k))])); },
  /* net als in het echt: gaat er iets mis, dan draait alles terug */
  transaction: async f => { const oud = new Map(m), a0 = alarm; try { return await f(); } catch (e){ m.clear(); oud.forEach((v, k) => m.set(k, v)); alarm = a0; throw e; } },
  getAlarm: async () => alarm, setAlarm: async t => { alarm = +t; }, deleteAlarm: async () => { alarm = null; } }; }
const env = { ASSETS: { fetch: async () => new Response("{}") }, CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: (u, i) => object(x).fetch(u instanceof Request ? u : new Request(u, i)) }) } };
function object(x){ if (!opslag[x]) opslag[x] = maakOpslag(); return levend[x] || (levend[x] = new S.Clubbaas({ storage: opslag[x], getWebSockets: () => [], waitUntil: () => {} }, env)); }
{ const p = S.Clubbaas.prototype, was = p.pushNu; p.pushNu = async function(o){ if (this.tm) meldingen.push({ t: nu, id: this.tm.id, titel: o.titel, tekst: o.tekst, soort: o.soort }); return { n: 1 }; }; klopt(typeof was === "function", "pushNu bestaat niet meer"); }
const LG = () => opslag.liga.m.get("liga"), TM = id => opslag["c:" + id].m.get("club");
async function vraagAan(id, pad, body){ const r = await S.behandel(new Request("https://test.invalid/api/clubbaas" + pad, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, new URL("https://test.invalid/api/clubbaas" + pad), { id, school: "ja", lokaal: false, magDoor: async () => true }), j = await r.json();
  const vreemd = [...JSON.stringify(j).matchAll(/(?<![\w.-])(club\d+x|laat\d+x)(?![\w.-])/g)].filter(m => m[1] !== id); klopt(!vreemd.length, "het id van een ander in een antwoord", pad + " " + (vreemd[0] || [])[1]); klopt(r.status < 500, "serverfout", pad); return j; }
const beheer = async (pad, o) => (await object("liga").fetch(new Request("https://liga/liga/" + pad, { method: "POST", body: JSON.stringify(o || {}) }))).json();
const rekent = { max: 0, stap: 0, stappen: 0 };
async function draaiTot(t, slaapt){
  for (let i = 0; !slaapt; i++){ let wie = null, w = Infinity; for (const x of Object.keys(opslag)){ const a = opslag[x].wek(); if (a != null && a < w){ w = a; wie = x; } }
    if (wie == null || w > t) break; if (!klopt(i < 6000, "de wekker blijft hangen", wie)) process.exit(1); nu = Math.max(nu, w) + 40; opslag[wie].wis();
    /* de ronde zelf mag bijna niets rekenen: alle wedstrijden zijn in de tien minuten ervoor al uitgerekend, hooguit vier per wekker. Alleen de gouden finale
       (een wedstrijd) rekent soms op het moment zelf: tien minuten ervoor is de wekker bezig met de zilveren finale */
    const stap = () => (((LG() || {}).lente || {}).stappen || []).filter(q => q.klaar).length, k0 = stap(), m0 = globalThis.MOTORTEL || 0; await object(wie).alarm(); const m = (globalThis.MOTORTEL || 0) - m0; rekent.max = Math.max(rekent.max, m); if (stap() > k0){ rekent.stappen++; rekent.stap = Math.max(rekent.stap, m); } }
  nu = Math.max(nu, t);
}
const verander = f => { const lg = LG(); f(lg); opslag.liga.m.set("liga", lg); delete levend.liga; }, veranderTm = (id, f) => { const tm = TM(id); f(tm); opslag["c:" + id].m.set("club", tm); delete levend["c:" + id]; };
const begin = async (id, naam) => { const j = await vraagAan(id, "/start", { naam, k1: "#204ECF", k2: "#EA9836" }); return klopt(j.club, "club starten", j.fout); };
const naamVan = i => "Lenteclub " + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i % 26] + "abcdefghij"[Math.floor(i / 26)];
/* een liga met c clubs, seizoen 1 net voorbij, op donderdag 18 februari */
async function wereld(c, o){
  opslag = {}; levend = {}; meldingen = []; nu = nl("2027-02-18T13:00"); C.zetUpdates({}); C.zetExtra([]); C.zetVanaf(0); const ids = [];
  for (let i = 0; i < c; i++){ ids.push("club" + i + "x"); await begin(ids[i], naamVan(i)); }
  /* zo ziet de liga eruit na de seizoenswissel (server/test-clubbaas-seizoen.mjs speelt de echte wissel na) */
  verander(lg => { Object.assign(lg, { seizoen: 2, ronde: 0, dagen: [], carH: { v: 99 } }, o || {}); delete lg.beker; delete lg.supercup; });
  verander(lg => { lg.push = {}; ids.slice(0, 6).forEach(id => { lg.push[id] = 1; }); });
  ids.forEach(id => veranderTm(id, tm => { tm.seizoen = 2; tm.jeugdSeizoen = 2; })); return ids;
}
const weds = dag => [...opslag.liga.m.entries()].filter(([k, v]) => k.startsWith("wed:") && v.lente && (!dag || k.startsWith("wed:" + dag)));
/* alle wedstrijden nalopen: elke club speelt op elke dag waarop dat hoort, precies een keer */
function naspelen(naam, ids, o){
  const x = LG().lente, per = {}; o = o || {}; if (!klopt(x && x.klaar, naam + ": het toernooi is niet klaar", x && x.stappen)) return x;
  weds().forEach(([k, v]) => { v.ids.forEach(id => { const d = C.dagVan(v.gespeeld); (per[d] = per[d] || {})[id] = (per[d][id] || 0) + 1; }); });
  klopt(Object.values(per).every(d => Object.values(d).every(q => q === 1)), naam + ": een club speelt twee keer op een dag");
  if (!o.verzet) x.stappen.forEach(s => klopt(s.klaar >= s.t && s.klaar - s.t < 3 * MIN, naam + ": een stap was te laat", klok(s.t) + " gespeeld om " + klok(s.klaar)));
  const pd = x.stappen.filter(s => s.s === "p").map(s => C.dagVan(s.klaar)), vier = x.groepen.filter(g => g.ids.length === 4).flatMap(g => g.ids);
  if (!o.gestopt) vier.forEach(id => klopt(pd.every(d => per[d] && per[d][id] === 1), naam + ": een club mist een pouledag", id));
  /* knock-out: wie door is, speelt de volgende ronde, op een vrije plek na */
  for (const s of ["goud", "zilver"]) x.ko[s].rondes.forEach((r, i) => r.forEach(w => { if (i) [w.a, w.b].filter(Boolean).forEach(id => klopt(x.ko[s].rondes[i - 1].some(q => q.door === id), naam + ": een club in een ronde zonder gewonnen te hebben", id)); klopt(w.door || o.gestopt, naam + ": een wedstrijd zonder winnaar", w); }));
  klopt(klok(x.stappen[x.stappen.length - 1].t) === (o.finale || "2027-03-01 12:00"), naam + ": de finale", klok(x.stappen[x.stappen.length - 1].t));
  klopt(ids.every(id => x.groepen.some(g => g.ids.includes(id)) || x.later.includes(id) || (o.kijkt || []).includes(id)), naam + ": een club doet niet mee");
  return x;
}

/* ---------- 2. hele toernooien, met de wekker van de liga ---------- */
for (const c of ECHT ? [31] : [8, 12, 31, 40, 80, 95, 128]){
  Object.assign(rekent, { max: 0, stap: 0, stappen: 0 }); const t = echt(), ids = await wereld(c), fitVoor = {}, muntVoor = {};
  /* moe, geschorst en geblesseerd: in de Lentebeker telt het niet */
  veranderTm(ids[0], tm => { tm.spelers.forEach(s => { s.fit = 30; s.fitT = nu; }); tm.spelers[2].geschorst = 1; tm.spelers[3].blessure = nu + 5 * DAG; });
  for (const id of ids) await vraagAan(id, "/?licht=1"); ids.forEach(id => { fitVoor[id] = Object.fromEntries(TM(id).spelers.map(s => [s.id, C.fitNu(s, nu)])); });
  klopt(!(await vraagAan(ids[0], "/?licht=1")).liga.lente, "voor de loting staat er al iets");
  await draaiTot(nl("2027-02-19T11:59")); klopt(!LG().lente, "de loting is te vroeg"); await draaiTot(nl("2027-02-19T12:01"));
  if (!klopt(LG().lente, "de wekker loot niet uit zichzelf", c)) continue;
  { const j = await vraagAan(ids[1], "/?licht=1"), l = j.liga.lente; klopt(l && l.clubs.length === c && l.clubs.filter(q => q.jij).length === 1 && l.mijn === "poule" && l.vspOpen, "de loting op de pagina", l && [l.clubs.length, l.mijn, l.vspOpen]);
    klopt(j.liga.tegen && j.liga.tegen.beker === "Lentebeker" && klok(j.liga.tegen.tijd) === "2027-02-20 12:00", "de volgende tegenstander is die van de Lentebeker", j.liga.tegen && [j.liga.tegen.beker, klok(j.liga.tegen.tijd)]);
    /* voorspellen: hooguit vijf poules */
    for (let i = 0; i < Math.min(7, l.groepen.length); i++){ const r = await vraagAan(ids[1], "/lentevoorspel", { g: l.groepen[i].naam, a: 0, b: 1 }); klopt(!!r.ok === i < R.lenteVsp, "voorspelling " + i, r); }
    klopt((await vraagAan(ids[1], "/lentevoorspel", { g: l.groepen[0].naam, a: 1, b: 0 })).ok, "een voorspelling veranderen");
    const vs = await vraagAan(ids[1], "/voorstellen"); klopt(/Lentebeker/.test(vs.dicht || ""), "handel met klasgenoten is niet dicht", vs.dicht);
    const b = await vraagAan(ids[1], "/bord?div=1"); klopt(b.lente && b.straks && b.straks.beker === "Lentebeker" && klok(b.volgende) === "2027-02-20 12:00" && b.straks.wedstrijden.length > 0 && b.straks.alle.length === c, "het digibord", b.straks && [b.straks.beker, klok(b.volgende)]); klopt(!b.lente.hulde && !l.hulde, "de huldiging staat er te vroeg"); }
  /* een deel van de clubs komt elke dag langs, de rest pas na afloop */
  for (let d = 20; d <= 28; d++){ await draaiTot(nl("2027-02-" + d + "T11:58")); delete levend.liga; await draaiTot(nl("2027-02-" + d + "T12:30")); for (const id of ids.slice(0, 8)) await vraagAan(id, "/?licht=1"); }
  await draaiTot(nl("2027-03-01T11:52")); { const b = await vraagAan(ids[0], "/bord?div=1"), x = LG().lente; klopt(x.eind && x.eind.zilver[0] && !x.klaar && b.topper && /^Zilveren Lentebeker, finale/.test(b.topper.kop) && klok(b.volgende) === "2027-03-01 12:00", "de zilveren finale op het bord", b.topper && b.topper.kop); }
  klopt(/Lentebeker/.test((await vraagAan(ids[1], "/voorstellen")).dicht || ""), "de handel gaat te vroeg open");
  await draaiTot(nl("2027-03-01T12:02")); klopt(!/Lentebeker/.test((await vraagAan(ids[1], "/voorstellen")).dicht || ""), "de handel blijft dicht na de finale");
  const x = naspelen(c + " clubs", ids), totaal = {}, res = {};
  if (!ECHT) klopt(rekent.stappen === x.stappen.length && rekent.max <= 4 && rekent.stap <= 1, "de wedstrijden van een ronde zijn niet vooraf uitgerekend", c + " " + JSON.stringify(rekent));
  { const b = await vraagAan(ids[0], "/bord?div=1"); klopt(b.topper && /^Lentebeker, finale/.test(b.topper.kop) && b.topper.wed.m === 0, "de gouden finale op het bord", b.topper && b.topper.kop); }
  LG().bekerDagen.filter(d => /-l\d/.test(d)).forEach(d => { const r = opslag.liga.m.get("bres:" + d); Object.keys(r).forEach(id => { totaal[id] = (totaal[id] || 0) + r[id].munten; (res[id] = res[id] || []).push(r[id]); klopt(Object.values(r[id].moe || {}).every(q => q === 0), "een speler wordt moe", id); klopt(!r[id].winnaar && !r[id].plek, "een oude versie zou hier een Klassenbeker van maken", id); }); });
  ids.forEach(id => { muntVoor[id] = TM(id).munten; });
  for (const id of ids){ const j = await vraagAan(id, "/?licht=1"), k = await vraagAan(id, "/?licht=1"), tm = TM(id), i = x.eind.goud.indexOf(id), z = x.eind.zilver.indexOf(id), b = (tm.bekers || []).filter(q => /^lente/.test(q.soort));
    klopt(b.length === (i >= 0) + (z >= 0), "de prijs staat niet precies een keer in de kast", id + " " + JSON.stringify(b)); if (i === 0) klopt(!b[0].plek && b[0].seizoen === 2 && b[0].wed.m === 0 && C.sterAlle(tm).some(s => s.c === "lente"), "de winnaar van goud", b); if (z >= 0) klopt(b[0].plek === z + 1 && !C.sterAlle(tm).length, "zilver geeft geen ster", b);
    klopt(tm.spelers.every(s => !(fitVoor[id][s.id] > C.fitNu(s, nu))), "een club is minder fit na het toernooi", id); klopt(j.club.munten === k.club.munten, "munten twee keer uitbetaald", id); if (ids.indexOf(id) >= 8) klopt(tm.munten >= muntVoor[id] + totaal[id], "munten niet uitbetaald", id); }
  /* meldingen: hooguit vier in de vakantie, en op 1 maart voor iedereen dezelfde */
  { const m = meldingen.filter(q => q.soort !== "vragen"), v = m.filter(q => q.t < nl("2027-03-01T00:00")), f = m.filter(q => q.t >= nl("2027-03-01T00:00") && q.t < nl("2027-03-01T13:00")); ids.slice(0, 6).forEach(id => { const q = v.filter(y => y.id === id).length; klopt(q >= 2 && q <= 4, "aantal meldingen in de vakantie", id + " " + q); klopt(f.filter(y => y.id === id).length === 1, "melding van de finale", id); });
    klopt(new Set(f.map(q => q.tekst)).size === 1 && /12\.00 uur is de finale/.test(f[0].tekst) && !m.some(q => /ilver|goud/i.test(q.titel + q.tekst)), "een melding verklapt iets", f[0]); klopt(v.every(q => /Lentebeker om 12\.00/.test(q.titel) && klok(q.t).slice(11, 13) === "11"), "tijd van de meldingen"); }
  { const l = (await vraagAan(ids[2], "/?licht=1")).liga.lente, kb = JSON.stringify(l).length, vs = opslag["c:" + ids[1]].m.get("club").nieuws.filter(q => q.s === "kerstvoorspeld"); klopt(l.klaar && l.eind.goud.length === 3 && kb < 130000, "het overzicht na afloop", kb); klopt(!vs.length || (vs.length === 1 && vs[0].lente && vs[0].van === Math.min(R.lenteVsp, x.groepen.length)), "voorspellingen afgerekend", vs); var KB = Math.round(kb / 1024); }
  { const kr = opslag.liga.m.get("krant:1"), a = kr.filter(q => /Lentebeker/.test(q.beker || "")); klopt(a.some(q => q.rondeNaam === "loting" && q.poules.length) && a.filter(q => q.winnaar).length === 2 && a.length >= 8 && a.every(q => !/undefined|null|NaN/.test(JSON.stringify([q.kop, q.intro, q.tekst]))), "de krant", a.map(q => q.kop)); klopt(a.every(q => JSON.stringify(q.tekst).length < 3500), "een artikel is te lang"); }
  /* de huldiging: van elke club de topscorer, met net zoveel goals als in de wedstrijden, en niets voor de finale */
  { const l = (await vraagAan(ids[2], "/?licht=1")).liga.lente, hu = l.hulde, wie = [x.eind.goud[0], x.eind.goud[1], x.eind.goud[2], x.eind.zilver[0]]; klopt(hu && hu.goud.length === 3 && hu.zilver.length === 1, "de huldiging ontbreekt");
    (hu ? hu.goud.concat(hu.zilver) : []).forEach((q, i) => { if (!wie[i]) return; const per = {}; weds().forEach(([, v]) => { const z = v.ids.indexOf(wie[i]); if (z >= 0) v.sim.momenten.forEach(g => { if (g.s === "goal" && g.k === z) per[g.naam] = (per[g.naam] || 0) + 1; }); }); klopt(q && q.club.naam === TM(wie[i]).naam && (q.g || 0) === Math.max(0, ...Object.values(per)) && (!q.g || per[q.s] === q.g) && (q.s || q.r), "de topscorer op het podium", [q && q.s, q && q.g, per]); });
    const rol = TM(wie[0]), cap = (rol.specialisten || {}).aanvoerder; klopt(!cap || hu.goud[0].a === rol.spelers.find(s => s.id === cap).naam, "de aanvoerder op het podium", hu && hu.goud[0].a);
    /* de krant: ook een verhaal voor wie de finale verloor en voor plek drie en vier, in de divisie van die club */
    const tr = x.ko.goud.troost, vier = tr && tr.b ? (tr.door === tr.a ? tr.b : tr.a) : null, art = Object.keys(LG().divs).flatMap(d => opslag.liga.m.get("krant:" + d) || []); [[x.eind.goud[1], 2], [x.eind.goud[2], 3], [vier, 4]].forEach(([id, plek]) => { if (!id) return; const nm = TM(id).naam, a = art.filter(q => q.plek === plek && q.kop.includes(nm) && /in de Lentebeker|van de Lentebeker/.test(q.intro)); klopt(a.length === 1 && a[0].kop.length <= 60 && !/undefined|null|NaN/.test(JSON.stringify([a[0].kop, a[0].intro, a[0].tekst])), "geen eigen verhaal voor plek " + plek, a.map(q => q.kop)); }); }
  /* ronde 1 van seizoen 2 */
  await draaiTot(nl("2027-03-02T12:03")); klopt(LG().ronde === 1 && LG().dagen.join() === "2027-03-02", "speelronde 1 op 2 maart", [LG().ronde, LG().dagen]);
  zeg("goed  " + c + " clubs, " + weds().length + " wedstrijden, overzicht " + KB + " kB, liga " + Math.round(JSON.stringify(LG()).length / 1024) + " kB (" + Math.round((echt() - t) / 1000) + " s)");
}

if (!ECHT){
/* ---------- 3. als het anders loopt ---------- */
const naar = async t => { await draaiTot(nl(t)); }, zet = async o => beheer("beheer-inst", { lente: o });
{ /* uitzetten voor de loting: niemand merkt iets */
  const ids = await wereld(12); klopt((await zet({ uit: 1 })).inst.lente.uit === 1, "uitzetten in Beheer"); await naar("2027-03-03T10:00"); const j = await vraagAan(ids[0], "/"); klopt(!LG().lente && !j.liga.lente && LG().ronde === 1 && !/Lentebeker/.test(JSON.stringify(j)), "uitgezet, toch te zien");
}
{ /* uit na de tweede pouleronde, twee dagen later weer aan */
  const ids = await wereld(31); await naar("2027-02-21T13:00"); await zet({ uit: 1 }); await naar("2027-02-23T15:00"); let j = await vraagAan(ids[3], "/"); klopt(!j.liga.lente && LG().lente.stappen.filter(s => s.klaar).length === 2 && !/Lentebeker/.test((j.liga.tegen || {}).beker || ""), "uitgezet halverwege", LG().lente.stappen);
  klopt(!/Lentebeker/.test((await vraagAan(ids[3], "/voorstellen")).dicht || ""), "handel blijft dicht als hij uit staat"); await zet({ aan: 1 }); await naar("2027-03-01T12:30"); naspelen("uit en weer aan", ids, { verzet: 1 }); await naar("2027-03-02T12:03"); klopt(LG().ronde === 1, "ronde 1 na uit en aan");
}
{ /* weer aan als er te weinig dagen over zijn: elke dag een ronde om 17.00 uur, nooit tegelijk met de competitie */
  const ids = await wereld(31); await naar("2027-02-21T13:00"); await zet({ uit: 1 }); await naar("2027-02-28T18:00"); await zet({ aan: 1 }); await naar("2027-03-12T18:00"); const x = LG().lente; klopt(x.klaar && x.stappen.filter(s => s.klaar > nl("2027-03-01T13:00")).every(s => /1[67]:/.test(klok(s.klaar).slice(11))), "te laat weer aan", x.stappen.map(s => klok(s.t))); klopt(LG().dagen.length >= 5, "de competitie loopt door", LG().dagen);
}
{ /* de server is twee uur weg, en daarna twee dagen */
  const ids = await wereld(31); await naar("2027-02-20T11:00"); await draaiTot(nl("2027-02-20T14:00"), true); await naar("2027-02-20T14:05"); klopt(LG().lente.stappen[0].klaar && klok(LG().lente.stappen[0].klaar) === "2027-02-20 14:00", "twee uur te laat: alsnog spelen", LG().lente.stappen[0]);
  await draaiTot(nl("2027-02-23T09:00"), true); delete levend.liga; await naar("2027-03-01T12:30"); naspelen("server twee dagen weg", ids, { verzet: 1 }); klopt(weds("2027-02-20").every(([k]) => /-l1200:/.test(k)), "de dagsleutel is de geplande tijd");
}
{ /* de server is weg op het moment van de loting, tot 21 februari */
  const ids = await wereld(31); await draaiTot(nl("2027-02-21T09:00"), true); await naar("2027-03-01T12:30"); naspelen("late loting", ids, {});
}
{ /* seizoen 1 loopt nog tot en met zaterdag 20 februari: de poules beginnen een dag later */
  const ids = await wereld(31, { seizoen: 1 }); verander(lg => { lg.ronde = 10; lg.rondes = 11; lg.dagen = ["2027-02-18"]; Object.values(lg.divs).forEach(d => { d.rest = undefined; }); }); await naar("2027-02-19T12:01"); const s = LG().lente && LG().lente.stappen; klopt(s && klok(s[0].t) === "2027-02-21 12:00" && klok(s[s.length - 1].t) === "2027-03-01 12:00", "ronde 31 op zaterdag 20 februari", s && s.map(q => klok(q.t)));
}
{ /* een club stopt tijdens de poules en een in de knock-out */
  const ids = await wereld(24); await naar("2027-02-20T13:00"); const weg = async id => { await object("c:" + id).fetch(new Request("https://club/weg", { method: "POST", body: "{}" })); }, g = LG().lente.groepen[0].ids; await weg(g[0]); await naar("2027-02-22T13:00");
  const r = LG().lente.groepen[0].rondes.flat().filter(w => w[0] === g[0] || w[1] === g[0]); klopt(r[1][2].reg && r[1][2].s.join() === (r[1][0] === g[0] ? "0,3" : "3,0"), "gestopt in de poule: 3-0 voor de ander", r);
  const w = LG().lente.ko.zilver.rondes[0].find(q => q.a && q.b && q.a !== g[0] && q.b !== g[0]); await weg(w.a); await naar("2027-03-01T12:30"); const x = LG().lente; klopt(x.klaar && x.ko.zilver.rondes[0].find(q => q.b === w.b).door === w.b, "gestopt in de knock-out: de ander gaat door", x.ko && x.ko.zilver.rondes[0]);
  for (const id of ids) if (id !== g[0] && id !== w.a) await vraagAan(id, "/"); klopt(x.eind.goud[0] && x.eind.zilver[0], "toch twee winnaars");
}
for (const c of [30, 32, 64, 128]){ /* instappers op 19, 21 en 25 februari */
  const ids = await wereld(c), l = []; await naar("2027-02-19T15:00"); await begin("laat1x", "Laat Een"); l.push("laat1x"); let j = await vraagAan("laat1x", "/"); const m1 = j.liga.lente.mijn; klopt(m1 === (c === 30 ? "poule" : "later"), "instapper op 19 februari bij " + c, m1);
  await naar("2027-02-21T15:00"); await begin("laat2x", "Laat Twee"); j = await vraagAan("laat2x", "/"); const m2 = j.liga.lente.mijn; klopt(m2 === "later", "instapper op 21 februari bij " + c, m2); await naar("2027-02-25T15:00"); await begin("laat3x", "Laat Drie"); j = await vraagAan("laat3x", "/"); klopt(j.liga.lente.mijn === "" && !/Lente/.test((j.liga.tegen || {}).beker || ""), "instapper op 25 februari kijkt mee", j.liga.lente.mijn);
  await naar("2027-03-01T12:30"); naspelen("instappers bij " + c, ids.concat("laat1x", "laat2x"), { kijkt: [m1 ? "" : "laat1x", m2 ? "" : "laat2x"] }); await naar("2027-03-02T12:03"); klopt(LG().ronde === 1, "ronde 1 met instappers");
}
{ /* de ronde die is vrijgehouden voor instappers vervalt als er niemand kwam: dan is er geen lege speeldag */
  for (const c of [32, 64, 128]){ await wereld(c); await naar("2027-02-19T13:00"); const l = (await vraagAan("club3x", "/")).liga.lente, st = LG().lente.stappen, R = Math.log2(c / 2); klopt(st.filter(s => s.s === "k").length === R && l.stappen.length === 3 + R - 1 + 2, "een ronde extra bij de loting van " + c, st.map(s => klok(s.t)));
    await naar("2027-02-22T12:30"); const k = LG().lente.stappen.filter(s => s.s === "k"), gewoon = K.plan(C.LENTE.start, nl(C.LENTE.finale), R).filter(s => s.s === "k"); klopt(k.map(s => s.t + ":" + s.nog).join() === gewoon.map(s => s.t + ":" + s.nog).join() && k[0].t === l.koStart, "de vrije ronde vervalt bij " + c, k.map(s => klok(s.t))); klopt(K.lenteParen(LG().lente, k[0]).length > 0, "een lege eerste ronde bij " + c); }
}
{ /* pas na de loting weer aangezet: dan loten we vijf minuten later, ook als er geen enkele melding of wedstrijd is */
  for (const t of ["2027-02-19T14:00", "2027-02-19T17:00", "2027-02-20T15:00"]) for (const hoe of ["aan", "weg"]){ await wereld(31); verander(lg => { lg.push = {}; }); await zet({ uit: 1 }); await naar(t); const r = await zet({ [hoe]: 1 }); klopt(r.ok && r.inst.lente.loting > nu && r.inst.lente.loting <= nu + 7 * MIN, "nieuw moment voor de loting, " + hoe, r.fout || klok(r.inst.lente.loting)); await draaiTot(nu + 8 * MIN); klopt(LG().lente, "weer aan na de loting, maar er is niet geloot: " + hoe + " " + t); }
  const ids = LG().lente.groepen.flatMap(g => g.ids); await naar("2027-03-01T12:30"); naspelen("pas na de loting aangezet", ids);
  await wereld(31); await zet({ uit: 1 }); await naar("2027-02-28T09:00"); const r = await zet({ aan: 1 }); klopt(/past het toernooi/.test(r.fout || "") && /finale eerst later/.test(r.fout) && LG().inst.updates.lente.uit === 1, "te laat aan geeft een duidelijke fout", r); klopt((await zet({ finale: nl("2027-03-12T10:00") })).ok && (await zet({ aan: 1 })).ok, "met een latere finale kan het wel"); await draaiTot(nu + 8 * MIN); klopt(LG().lente, "loten met een latere finale");
}
{ /* de wekker gaat twee keer tegelijk af: een keer spelen, een keer betalen */
  const ids = await wereld(16), voor = {}; await naar("2027-02-20T11:59"); for (const id of ids) await vraagAan(id, "/?licht=1"); ids.forEach(id => { voor[id] = TM(id).munten; }); nu = nl("2027-02-20T12:00") + 50; const L = object("liga"); await Promise.all([L.alarm(), L.alarm(), L.alarm()]); const d = LG().bekerDagen.filter(q => /-l/.test(q)); klopt(d.length === 1 && LG().lente.stappen.filter(s => s.klaar).length === 1, "twee wekkers tegelijk", d);
  const res = opslag.liga.m.get("bres:" + d[0]); for (const id of ids){ await vraagAan(id, "/?licht=1"); await vraagAan(id, "/?licht=1"); klopt(TM(id).munten - voor[id] === res[id].munten, "munten na twee wekkers", [TM(id).munten - voor[id], res[id].munten]); }
}
{ /* uitgezet na de finale: de winnaar houdt zijn prijs */
  await wereld(16); await naar("2027-03-01T12:05"); await zet({ uit: 1 }); const w = LG().lente.eind.goud[0]; await vraagAan(w, "/"); await vraagAan(w, "/"); klopt((TM(w).bekers || []).filter(b => b.soort === "lente").length === 1, "prijs na uitzetten", TM(w).bekers);
}
{ /* te weinig clubs */ await wereld(6); await naar("2027-03-02T13:00"); klopt(!LG().lente && LG().ronde === 1, "zes clubs: geen Lentebeker"); }
{ /* de docent verzet de loting en de finale */
  const ids = await wereld(31); let r = await zet({ loting: nl("2027-02-28T12:00") }); klopt(r.fout, "loting te laat wordt geweigerd", r); r = await zet({ loting: nl("2027-02-20T09:00") }); klopt(r.ok, "loting verzetten", r); await naar("2027-02-19T13:00"); klopt(!LG().lente, "oude loting gaat toch door"); await naar("2027-02-20T09:01"); klopt(LG().lente && klok(LG().lente.stappen[0].t) === "2027-02-21 12:00", "loting op de nieuwe tijd");
  r = await zet({ finale: nl("2027-02-24T12:00") }); klopt(/andere rondes/.test(r.fout || ""), "finale voor de halve finale", r); r = await zet({ finale: nl("2027-03-02T12:00") }); klopt(/andere wedstrijd/.test(r.fout || ""), "finale tegelijk met ronde 1", r); r = await zet({ finale: nl("2027-03-01T10:30") }); klopt(r.ok, "finale verzetten", r);
  await naar("2027-03-01T10:35"); naspelen("finale om half elf", ids, { finale: "2027-03-01 10:30" }); klopt(/geweest/.test((await zet({ loting: nl("2027-03-05T12:00") })).fout || ""), "loten na de loting");
}
{ /* de finale na 1 maart: geen club speelt twee wedstrijden op hetzelfde moment. En de roadmapregel heeft geen eigen schakelaar */
  for (const [c, lot, fin, eerst] of [[95, 0, "2027-03-08T10:00", "2027-02-20"], [95, 0, "2027-03-05T10:00", "2027-02-20"], [31, 0, "2027-03-05T10:00", "2027-02-20"], [31, "2027-03-04T09:00", "2027-03-19T10:00", "2027-03-05"]]){
    const ids = await wereld(c), naam = c + " clubs, finale " + fin; let r = await beheer("beheer-inst", { update: { id: "2.2.2", uit: 1 } }); klopt(/Lentebeker/.test(r.fout || ""), "de roadmapregel is uit te zetten", r); r = await zet({ finale: nl(fin) }); klopt(r.ok, naam + ": verzetten", r); if (lot){ r = await zet({ loting: nl(lot) }); klopt(r.ok, naam + ": loting verzetten", r); }
    await naar(C.dagVan(nl(fin)) + "T18:00"); const x = LG().lente; if (!klopt(x && x.klaar && C.dagVan(x.stappen[0].t) === eerst && klok(x.stappen[x.stappen.length - 1].t) === fin.replace("T", " "), naam + ": niet klaar", x && x.stappen.map(s => klok(s.t)))) continue;
    const bij = {}, soort = {}; let dubbel = 0; for (const [k, v] of opslag.liga.m) if (k.startsWith("wed:") && v.ids){ soort[v.lente ? "lente" : v.beker ? "beker" : "competitie"] = 1; v.ids.forEach(id => { const s = id + " " + Math.round(v.gespeeld / (10 * MIN)); if (bij[s]) dubbel++; bij[s] = 1; }); }
    klopt(soort.lente && soort.competitie && (soort.beker || C.dagVan(nl(fin)) <= "2027-03-05"), naam + ": er is te weinig gespeeld om te vergelijken", Object.keys(soort)); klopt(!dubbel, naam + ": een club speelt twee wedstrijden tegelijk", dubbel); }
}
/* ---------- 4. wie speelt er mee: huur, academie, schorsing en blessure ---------- */
{
  const [a, b] = await wereld(8); await naar("2027-02-19T13:00"); const sel = TM(a).spelers, [w1, w2, w3, w4] = TM(a).basis.slice(1, 5), sp = i => sel.find(s => s.id === i);
  veranderTm(a, tm => { const q = i => tm.spelers.find(s => s.id === i); q(w1).geschorst = 1; q(w2).blessure = nu + 9 * DAG; q(w3).academie = nu + 7 * DAG; q(w4).huur = { id: "h1", club: "Ander", tot: nu + 20 * DAG }; tm.spelers.forEach(s => { s.fit = 11; s.fitT = nu; }); tm.tactiek = Object.assign({}, tm.tactiek); });
  await object("c:" + a).fetch(new Request("https://club/lees", { method: "POST", body: "{}" })); { const L = object("liga"), o = object("c:" + a); await L.laadLiga(); await o.laadClub(); await o.bewaarClub(true); }
  const s = opslag.liga.m.get("snap:" + a), L = object("liga"); klopt(s.selectie.find(q => q.id === w3).ac, "de momentopname zegt wie er op de academie zit");
  const ids = async () => (await K.lenteClub(L, a, nl("2027-02-20T12:00"))), e1 = await ids(), in1 = e1.elf.map(q => q.id); klopt(in1.includes(w1) && in1.includes(w2) && !in1.includes(w3) && !in1.includes(w4), "geschorst en geblesseerd wel, academie en verlopen huur niet", [in1.includes(w1), in1.includes(w2), in1.includes(w3), in1.includes(w4)]); klopt(new Set(in1).size === 11 && e1.elf.concat(e1.bank).every(q => q.fitW === 100 && q.fit === 100) && !e1.bank.some(q => q.id === w4 || q.id === w3), "iedereen topfit");
  L.lg.huur = [{ id: "h1", speler: { naam: sp(w4).naam }, van: b, naar: a, tot: nu + 20 * DAG }]; klopt((await ids()).elf.some(q => q.id === w4), "een huur die nog loopt, telt wel"); klopt((await K.lenteClub(L, a, nu + 8 * DAG)).elf.some(q => q.id === w3), "terug van de academie");
}
/* ---------- 4b. de pagina: elke club in elke fase, met niets, alles en alles op de oudste na bekeken ---------- */
{
  const lees = f => readFileSync(path.join(wortel, "leermiddelen/" + f), "utf8").replace(/\r\n/g, "\n"), gz = [], kern = { C, R, esc: s => String(s == null ? "" : s), nu: () => nu, duur: () => "", bekerIcoon: () => "", tijdTekst: () => "", $: () => null, api: () => {}, gezien: s => gz.includes(s), ongezien: q => !!q.dag && q.s === "beker" && !q.walk && !gz.includes(q.dag + "|" + q.div + "|" + q.m) && nu - q.t < 5 * DAG };
  const vak = vm.createContext({ console }); vak.window = vak; vak.CBKERN = kern; vak.document = { addEventListener(){} }; vak.CLUBBAAS = C; new Function("window", "module", lees("clubbaas-iconen.js"))({ CLUBBAAS: C }, undefined); vm.runInContext(lees("clubbaas-lente-decor.js"), vak); vm.runInContext(lees("clubbaas-lente.js"), vak); const P = vak.CBLENTE;
  /* drie functies uit clubbaas.js zelf: wat er van de scout en van het nieuws te zien is */
  const bron = lees("clubbaas.js"), knip = naam => { const a = bron.indexOf("  function " + naam + "("), eind = bron.indexOf("\n", a), regel = bron.slice(a, eind); return /\}$/.test(regel) ? regel : bron.slice(a, bron.indexOf("\n  }\n", a) + 4); };
  const blad = vm.createContext({ kijkData: {}, dagKort: t => klok(t).slice(5, 10), C, R, esc: kern.esc, nu: kern.nu, gezien: kern.gezien, ongezien: kern.ongezien, wedSleutel: q => q.dag + "|" + q.div + "|" + q.m, kan: () => true, scoutSvg: () => "", vorigeKeer: () => "", tegenTip: () => "", munt: String, liga: null, club: null }); vm.runInContext(["lentePrijs", "lenteSter", "lentePoule", "lenteTegen", "lenteBlind", "lenteTussen", "lenteDaarna", "lenteMijn", "lenteOngezien", "lenteDicht", "lenteFin", "zonderLente", "scoutKaart"].map(knip).join("\n"), blad);
  /* wat je nog niet zag, komt uit het nieuws en uit het schema: clubbaas.js weet het, de pagina van de Lentebeker vraagt het */
  const vraagBlad = (wat, club, liga) => { const a = blad.club, b = blad.liga; blad.club = club; blad.liga = liga; try { return vm.runInContext(wat, blad); } finally { blad.club = a; blad.liga = b; } }, sleutels = j => vraagBlad("lenteMijn()", j.club, j.liga).map(q => q.dag + "|0|" + q.m).reverse();
  kern.lenteOngezien = () => vraagBlad("lenteOngezien()", kern.club, kern.liga); let zonderNieuws = 0;
  const kaal = s => s.replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " "), tekst = j => { kern.club = j.club; kern.liga = j.liga; return (P.beker() + "@@" + P.kaart() + "@@" + JSON.stringify(P.rijen(j.liga).map(r => [r.ronde, r.t, r.tegen && r.tegen.naam, r.open, r.kijk]))).replace(/cbl\d+/g, "cbl"); };
  /* alle uitslagen vanaf dag D omgedraaid */
  const anders = (l, D) => { const x = structuredClone(l), hit = d => d && d >= D; x.groepen.forEach(g => { let raak = 0; g.wed.forEach(w => { if (w[3] && hit(w[4])){ w[3] = [w[3][1] + 3, w[3][0]]; raak = 1; } }); if (raak) g.tabel.reverse(); });
    for (const k of ["goud", "zilver"]) if (x[k]) x[k].rondes.concat(x[k].troost ? [{ wed: [x[k].troost] }] : []).forEach(r => r.wed.forEach(w => { if (w[2] && hit(w[5])){ w[2] = [w[2][1], w[2][0] + 2]; if (w[4] >= 0) w[4] = 1 - w[4]; w[3] = null; } })); return x; };
  /* de grote onderdelen laden pas als ze nodig zijn, en blijven klein; de shaders passen nog op clubbaas-intro.js */
  for (const [f, kb] of [["clubbaas-lente.js", 25], ["clubbaas-lente.css", 8], ["clubbaas-lente-groot.css", 8], ["clubbaas-lente-decor.js", 8], ["clubbaas-lente-beker.js", 16], ["clubbaas-lente-intro.js", 10], ["clubbaas-lente-loting.js", 12], ["clubbaas-lente-huldiging.js", 12]]){ const g = gzipSync(readFileSync(path.join(wortel, "leermiddelen/" + f))).length / 1000; klopt(g <= kb, f + " is te groot", g); klopt(!lees("clubbaas.html").includes(f), f + " laadt al bij het openen"); klopt(f.startsWith("clubbaas-lente.") || !/[^a-z]green|#2FA36B/.test(lees(f)), "groen in " + f); }
  { const v2 = vm.createContext({ console }); v2.window = v2; v2.CLUBBAAS = C; v2.document = { addEventListener(){}, createElement: () => ({ getContext: () => null }) }; v2.matchMedia = () => ({ matches: false }); v2.addEventListener = () => {};
    const s = lees("clubbaas-intro.js"), anker = "  return { kan: kan, speel: speel,"; klopt(s.split(anker).length === 2, "clubbaas-intro.js is veranderd, pas de test aan"); vm.runInContext(s.replace(anker, "  window.PROEF = { MAINS: MAINS, VS: VS_PUNT, FS: FS_PUNT };\n" + anker), v2); vm.runInContext(lees("clubbaas-lente-intro.js"), v2);
    try { const k = v2.CBLENTEINTRO.kleed("goud"); for (const n of Object.keys(v2.PROEF.MAINS)) klopt(/void main/.test(k.shader(n, v2.PROEF.MAINS[n])), "shader " + n); klopt(k.puntVs(v2.PROEF.VS).includes("rt=") && k.puntFs(v2.PROEF.FS).includes("discard"), "de blaadjes"); klopt(!k.duur && v2.CBLENTEINTRO.kleed("").duur === 0, "zonder beker geen extra tijd"); } catch (e){ klopt(false, "de aankleding past niet meer op clubbaas-intro.js", e.message); }
    klopt(["mist", "shader", "puntVs", "puntFs", "punten", "binnen", "buiten", "lucht", "huis", "boompje", "lampje", "plein", "boom", "bord", "duur", "camera", "beker"].every(q => v2.CBLENTEINTRO.kleed("")[q] !== undefined && s.includes("KLEED." + q)), "een onderdeel van KLEED ontbreekt"); }
  const ids = await wereld(31); let rijen = 0, dicht = 0, scout = 0, lot = 0; const kaartT = {};
  for (const t of ["2027-02-18T14:00", "2027-02-19T13:00", "2027-02-20T13:00", "2027-02-21T13:00", "2027-02-22T13:00", "2027-02-24T13:00", "2027-02-26T13:00", "2027-02-28T13:00", "2027-03-01T11:55", "2027-03-01T12:05", "2027-03-02T13:00", "2027-03-10T13:00"]){ await naar(t);
    for (const id of ids){ const j = await vraagAan(id, "/"), l = j.liga.lente, al = sleutels(j), mijn = vraagBlad("lenteMijn()", j.club, j.liga);
      for (const q of j.club.nieuws.filter(q => q.lente && q.s === "beker" && q.dag && l)){ const y = mijn.find(z => z.dag === q.dag && z.m === q.m); klopt(y && ["lente", "rondeNaam", "thuis", "tegen", "div"].every(k => y[k] === q[k]) && !!y.poule === !!q.poule, "een wedstrijd uit het schema is anders dan in het nieuws", t + " " + JSON.stringify([q, y])); }
      for (const zag of ["niets", "alles", "op de laatste na"]){ gz.length = 0; if (zag === "alles") gz.push(...al); if (zag === "op de laatste na") gz.push(...al.slice(1)); const waar = t + ", " + zag + ", " + (l && l.mijn);
        let a = ""; try { a = tekst(j); } catch (e){ klopt(false, "de pagina geeft een fout: " + waar, e.message); continue; } klopt(!/undefined|NaN|\[object/.test(kaal(a)), "rare tekst op de pagina", waar); if (!l) continue;
        const m = P.maak(l), r = P.rijen(j.liga);
        /* staan er andere berichten in het nieuws, dan blijft precies hetzelfde dicht, ook de prijs */
        { const kort = Object.assign({}, j, { club: Object.assign({}, j.club, { nieuws: j.club.nieuws.filter(q => !q.lente) }) }); klopt(tekst(kort) === a, "zonder nieuwsbericht verklapt de pagina de uitslag", waar); zonderNieuws += m.on ? 1 : 0;
          if (m.on && l.klaar && l.eind.goud[0] >= 0 && l.clubs[l.eind.goud[0]].jij){ klopt(!/Jij wint/.test(a), "de winnaar leest al dat hij won", waar); blad.club = structuredClone(kort.club); blad.liga = structuredClone(j.liga); vm.runInContext("lenteTegen()", blad); klopt(!(blad.club.bekers || []).some(q => q.soort === "lente"), "de Lentebeker staat al in de kast", waar); }
          tekst(j); }
        if (zag === "niets" && !lot++){ const q = P.loting(l); klopt(q.loting.length === 31 && new Set(q.loting.map(y => y.club.naam)).size === 31 && q.groepen.length === l.groepen.length && q.loting.every((y, i) => !i || y.pot >= q.loting[i - 1].pot) && q.groepen.every(g => { const n = q.loting.filter(y => y.groep === g.naam); return n.length === g.tabel.length && n.every((y, i) => y.club === g.tabel[i].club && y.pot === i + 1); }) && /Morgen om 12\.00 uur/.test(q.begin), "de loting voor de show", q.begin); }
        if (l.klaar && m.on) klopt(!(P.beker() + P.kaart()).includes("data-lentehulde"), "de huldiging staat er al voor je de finale zag", waar); rijen += r.length; klopt(l.mijn !== "poule" || r.length === m.poule.wed.filter(w => (w.a && w.a.jij) || (w.b && w.b.jij)).length, "alle poulewedstrijden in de agenda", waar);
        if (m.on){ dicht++; const j2 = Object.assign({}, j, { liga: Object.assign({}, j.liga, { lente: anders(l, m.D) }) }); klopt(tekst(j2) === a, "de pagina verklapt een uitslag", waar); klopt(r.every(q => /^poule/.test(q.ronde) || q.kijk && q.kijk.split("|")[0] <= m.D || !q.tegen && !m.on.poule), "de agenda toont een ronde na een wedstrijd die je nog niet zag", waar + " " + JSON.stringify(r.map(q => q.ronde))); }
        /* de scout: staat de bekertegenstander dicht, dan is er geen scoutknop */
        const lg = structuredClone(j.liga); blad.liga = lg; blad.club = j.club; vm.runInContext("lenteTegen()", blad); const h = lg.tegen && !lg.tegen.vrij ? vm.runInContext("scoutKaart(liga.tegen)", blad) : ""; const blind = m.on && !l.klaar && !/^poule/.test((lg.lenteT || {}).rondeNaam || ""); if (blind && h){ scout++; klopt(!/cbScout"/.test(h) && /Bekijk eerst je wedstrijd/.test(h), "de scoutknop terwijl je wedstrijd nog dicht is", waar); } else if (h) klopt(/id="cbScout"/.test(h), "de scoutknop is weg", waar);
        /* de kaart met je volgende wedstrijd: nooit een latere dag dan je volgende wedstrijd in het toernooi, en 'Daarna' slaat niets over */
        if (!l.klaar){ const tus = vm.runInContext("lenteTussen()", blad), tg = lg.tegen, le = !tus && /Lentebeker$/.test((tg || {}).beker || ""), straks = m.poule ? m.poule.wed.filter(w => !w.s && ((w.a && w.a.jij) || (w.b && w.b.jij))).map(w => w.t) : [], q = m.on ? null : P.ik(m), t1 = straks[0] || (q && (q.st === "speelt" ? q.t : q.st === "vrij" ? q.dan : 0));
          if (t1) klopt((tus ? tus.t : tg && tg.tijd) === t1, "de kaart telt af naar de verkeerde dag", waar + " " + klok(t1) + " / " + JSON.stringify(tus || tg && [tg.beker, klok(tg.tijd || 0)]));
          if (straks.length && le){ const na = blad.lenteDaarna(tg); klopt(straks[1] ? na.startsWith(klok(straks[1]).slice(5, 10)) : /^de knock-out, vanaf /.test(na) && na.endsWith(klok(l.koStart).slice(5, 10)), "Daarna klopt niet", waar + " " + na); }
          else if (le) klopt(blad.lenteDaarna(tg) === (/^(finale|troostfinale)$/.test(tg.rondeNaam) ? null : "hangt af van je uitslag"), "Daarna in de knock-out", waar + " " + tg.rondeNaam);
          if (blind) klopt(tus && !tus.t && /Bekijk eerst/.test(tus.zin), "de kaart zegt niet dat je eerst moet kijken", waar); kaartT[tus ? tus.kop.replace(/.*, /, "") : le ? "duel" : "competitie"] = 1;
          klopt((P.beker() + P.kaart()).split("data-lenteloting>").length - 1 >= (l.stappen[0][2] ? 1 : 3), "de knop naar de loting", waar); }
        /* de winnaar van de finale: niet in het korte nieuws en de krant tot je hem zag, hooguit vijf dagen */
        const win = l.eind && l.eind.goud[0] >= 0 ? l.clubs[l.eind.goud[0]].naam : "", nws = vm.runInContext("zonderLente(liga.nieuws)", blad), kr = opslag.liga.m.get("krant:" + (j.liga.div || 1)) || [], kr2 = blad.zonderLente(kr); if (!l.klaar){ klopt(nws.length === j.liga.nieuws.length && kr2.length === kr.length, "nieuws weg voor de finale", waar); continue; }
        const te = nws.some(q => q.tekst.includes(win + " wint de Lentebeker")) || kr2.some(q => q.winnaar === win), fin = m.fin && !gz.includes(m.fin) && nu - l.klaar < 5 * DAG; klopt(fin ? !te && nws.length === j.liga.nieuws.length && (nu - l.klaar > DAG || nws.some(q => /finale van de Lentebeker is gespeeld/.test(q.tekst))) : te || nu - l.klaar > 2 * DAG, fin ? "het nieuws verklapt de winnaar" : "de winnaar staat nergens", waar);
        gz.push(m.fin); klopt(blad.zonderLente(kr).length === kr.length, "na het kijken is de krant heel", waar); } } }
  /* de kop na afloop, van winnaar tot club zonder toernooi */
  { await wereld(12); await naar("2027-02-25T13:00"); await begin("laat9x", "Laat Negen"); let j = await vraagAan("laat9x", "/"); gz.length = 0; tekst(j); const lees2 = id => P.beker() + "@@" + P.kaart(); klopt(/De Lentebeker is bezig\./.test(lees2()) && /al begonnen/.test(lees2()), "een club zonder toernooi, onderweg");
    await naar("2027-03-01T12:05"); const x = LG().lente, kop = id => { tekst(j); return kaal(P.beker()).replace(/\s+/g, " "); };
    for (const id of x.groepen.flatMap(g => g.ids).concat("laat9x")){ j = await vraagAan(id, "/"); gz.length = 0; gz.push(...sleutels(j)); kern.club = j.club; kern.liga = j.liga; gz.push(P.maak(j.liga.lente).fin); const t = kop(id), kt = kaal(P.kaart()).replace(/\s+/g, " "), g = x.eind.goud.indexOf(id), z = x.eind.zilver.indexOf(id), nm = TM(id).naam;
      const w = K.wedsVan(x, id).pop(), s = w && w.s[w.z] + "-" + w.s[1 - w.z];
      klopt(!/is bezig|zit vol|nog niet bekend/.test(t + kt), "na de finale staat er nog dat hij bezig is", id); klopt(id === "laat9x" ? /De Lentebeker is afgelopen\./.test(t) : g === 0 ? /Jij wint de Lentebeker!/.test(t) : z === 0 ? /Jij wint de Zilveren Lentebeker!/.test(t) : /Je wordt (tweede|derde|vierde)|Jouw toernooi zit erop\./.test(t), "de kop na afloop", id + " " + t.slice(0, 80)); klopt(!/ligt eruit/i.test(t), "je ligt eruit");
      if (g === 0 || z === 0) klopt(!/ouw club wint/.test(t + kt), "de winnaar staat er twee keer", kt); if (w && !w.p && w.s[0] !== w.s[1]) klopt(t.includes(w.won ? "Je wint met " + s + " van " : "wint met " + w.s[1 - w.z] + "-" + w.s[w.z]), "de kop gaat niet over je laatste wedstrijd", id + " " + s + " " + t.slice(0, 140)); } }
  /* de ster van de winnaar in de stand: pas na het kijken, en daarna meteen terug */
  klopt(kaartT.duel && kaartT.competitie && kaartT["Volgende wedstrijd"] && Object.keys(kaartT).some(q => /finale|ronde/.test(q)), "niet elke soort kaart is bekeken", Object.keys(kaartT));
  { const w = LG().lente.eind.goud[0], ander = Object.keys(LG().divs).flatMap(d => LG().divs[d].clubs).find(q => q !== w && q !== "laat9x"); await vraagAan(w, "/"); const j = await vraagAan(ander, "/"), wn = TM(w).naam, st = () => (blad.liga.clubs.find(q => q.naam === wn).ster || {}).l || []; klopt(j.liga.clubs.some(q => q.naam === wn), "de winnaar staat niet in de stand"); const vol = (j.liga.clubs.find(q => q.naam === wn).ster || {}).l || [];
    klopt(vol.some(q => /^Lentebeker/.test(q)), "de ster van de winnaar", vol); blad.liga = structuredClone(j.liga); blad.club = j.club; gz.length = 0; vm.runInContext("lenteTegen()", blad); klopt(!st().some(q => /^Lentebeker/.test(q)), "de ster verklapt de winnaar", st()); gz.push(...sleutels(j), P.maak(j.liga.lente).fin); vm.runInContext("lenteTegen()", blad); klopt(st().join() === vol.join(), "na het kijken staat de ster er niet", st());
    /* hetzelfde als je meekijkt in de divisie van de winnaar, ook voor het aantal titels in de prijzenkast */
    const dv = +Object.keys(LG().divs).find(d => LG().divs[d].clubs.includes(w)), ky = await vraagAan(ander, "/kijk?div=" + dv), kc = () => blad.kijkData[dv].clubs.find(q => q.naam === wn), was = structuredClone(ky.clubs.find(q => q.naam === wn)); klopt(was && was.titels >= 1, "de titel van de winnaar bij het meekijken", was); gz.length = 0; blad.kijkData = { [dv]: ky }; vm.runInContext("lenteTegen()", blad);
    klopt(!(kc().ster.l || []).some(q => /^Lentebeker/.test(q)) && kc().titels === was.titels - 1 && blad.liga.clubs.find(q => q.naam === wn).titels === was.titels - 1, "meekijken verklapt de winnaar", [kc().ster.l, kc().titels]); vm.runInContext("lenteTegen()", blad); klopt(kc().titels === was.titels - 1, "de titel gaat er twee keer af"); gz.push(P.maak(j.liga.lente).fin, ...sleutels(j)); vm.runInContext("lenteTegen()", blad); klopt(kc().titels === was.titels && kc().ster.l.join() === was.ster.l.join(), "na het kijken komt de titel niet terug", kc()); }
  /* wie uitgeschakeld is: geen 'nu kopen' als de markt dicht is, en bij zilver komt eerst nog de gouden finale */
  { const ids = await wereld(31); await naar("2027-02-27T13:00"); let ziend = 0; for (const id of ids){ const j = await vraagAan(id, "/"); gz.length = 0; gz.push(...sleutels(j)); for (const open of [true, false]){ j.liga.open = open; tekst(j); const t = kaal(P.beker()); if (!/Kijk verder mee/.test(t)) continue; ziend++; klopt(/nu al spelers kopen/.test(t) === open, "kopen terwijl de markt dicht is", id); if (j.liga.lente.mijn === "zilver") klopt(/Om 12\.00 uur is de finale van de Lentebeker\. Daarna is de huldiging van alle winnaars/.test(t), "de huldiging na zilver", id); } }
    klopt(ziend > 30, "niemand is uitgeschakeld", ziend); await naar("2027-03-10T15:00"); for (const id of ids.slice(0, 12)){ const j = await vraagAan(id, "/"); tekst(j); klopt(!/nu al spelers kopen/.test(P.beker()), "na het toernooi nog 'nu al' kopen", id); } }
  /* de uitleg voor de loting noemt de dagen die het echt worden */
  for (const [t, zin] of [["", /Drie dagen achter elkaar wordt er om 12\.00 uur gespeeld/], ["2027-02-22T12:00", /Er wordt gespeeld op /], ["2027-02-21T12:00", /Er wordt gespeeld op ma 22 feb om 12\.00 uur, ma 22 feb om 17\.00 uur en di 23 feb/]]){ await wereld(95); klopt(!(await vraagAan("club3x", "/")).liga.lentePlan === (nu < nl(C.LENTE.aank)), "het plan"); if (t) await zet({ loting: nl(t) }); await draaiTot(nu + MIN); const j = await vraagAan("club3x", "/"); kern.club = j.club; kern.liga = j.liga; const s = kaal(P.beker()).replace(/\s+/g, " "); klopt(zin.test(s), "de uitleg voor de loting", s.slice(400, 900));
    await naar(t || "2027-02-19T12:00"); await draaiTot(nu + 2 * MIN); const p = LG().lente.stappen.filter(q => q.s === "p"), dn = p.map(q => +C.dagVan(q.t).slice(8) + " feb"); klopt(s.includes("vanaf " ) && s.includes(dn[0]) && (!/Er wordt gespeeld op/.test(s) || p.every((q, i) => s.includes(dn[i] + " om " + klok(q.t).slice(11).replace(":", ".")))) , "de dagen in de uitleg kloppen niet", dn); }
  klopt(zonderNieuws > 300, "te weinig bekeken zonder nieuws", zonderNieuws); klopt(rijen > 1000 && dicht > 300 && scout > 100, "de pagina is te weinig getest", [rijen, dicht, scout]); zeg("goed  de pagina: " + rijen + " regels in de agenda, " + dicht + " keer met een wedstrijd die nog dicht is, " + scout + " keer de scout");
}
klopt(!logboek.length, "de server meldt een fout", logboek.slice(0, 3)); 
zeg("goed  uit en aan, te laat, gestopt, instappers, verzetten, huur en academie");

/* ---------- 5. de Kerstbeker met de code van voor de Lentebeker en die van nu ---------- */
if (!arg.includes("--snel")){
  const map = mkdtempSync(path.join(os.tmpdir(), "cb-lente-")), git = (a, o) => execFileSync("git", a, Object.assign({ cwd: wortel, windowsHide: true, maxBuffer: 1e9, stdio: ["ignore", "pipe", "ignore"] }, o));
  let kan = true; try { git(["archive", "--format=tar", "-o", path.join(map, "oud.tar"), OUD, "server", "leermiddelen/clubbaas-data.js", "leermiddelen/clubbaas-tenue.js", "leermiddelen/clubbaas-embleem.js", "leermiddelen/clubbaas-motor.js", "leermiddelen/typen.js", "leermiddelen/topo-data.js"]); } catch (e){ try { git(["archive", "--format=tar", "-o", path.join(map, "oud.tar"), OUD, "server", "leermiddelen/*.js"]); } catch (f){ kan = false; } }
  if (kan){
    execFileSync("tar", ["-xf", "oud.tar"], { cwd: map, windowsHide: true, stdio: "ignore" });
    const draai = (f, extra) => { try { execFileSync(process.execPath, ["--no-warnings", path.join(wortel, "server/test-clubbaas-seizoen.mjs"), "--tot=2027-01-05", "--geheugen=vlug", "--zonderwed", "--afdruk=" + path.join(map, f)].concat(extra), { windowsHide: true, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1e8 }); } catch (e){ zeg("      " + String(e.stdout || e).split("\n").slice(-6).join("\n      ")); } try { return readFileSync(path.join(map, f), "utf8").split("\n"); } catch (e){ return []; } };
    const oud = draai("oud.txt", ["--server=" + path.join(map, "server/clubbaas.js")]), nieuw = draai("nieuw.txt", []), i = oud.findIndex((q, j) => q !== nieuw[j]);
    klopt(oud.length > 1000 && oud.length === nieuw.length && i < 0, "de Kerstbeker is anders dan met de oude code", oud.length + " en " + nieuw.length + " regels, eerst: " + oud[i] + " / " + nieuw[i]); zeg("goed  de Kerstbeker: " + oud.length + " antwoorden en opgeslagen waarden gelijk");
  } else zeg("let op: de oude code (" + OUD + ") is er niet, de Kerstbeker is niet vergeleken");
  rmSync(map, { recursive: true, force: true });
}
}
zeg(mis ? mis + " van de " + n + " controles niet goed" : "Lentebeker: alles klopt (" + n + " controles, " + Math.round((echt() - T0) / 1000) + " s)"); process.exit(mis ? 1 : 0);
