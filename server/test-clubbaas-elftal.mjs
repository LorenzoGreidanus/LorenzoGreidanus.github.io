/* Test voor het Elftal van het jaar (server/clubbaas-elfjaar.js), zonder server en zonder internet: de echte klasse uit clubbaas.js met een nagebootste opslag,
   een eigen klok, een vereenvoudigde motor en nagespeelde schooljaren (verzonnen clubs, seizoen 1, 2 en 3 tot en met 29 mei).

     node server/test-clubbaas-elftal.mjs                 alles (ongeveer een minuut)
     node server/test-clubbaas-elftal.mjs --clubs=36      alleen dat aantal clubs
     node server/test-clubbaas-elftal.mjs --jaar=pad      een opgeslagen schooljaar: serialize({ nu, clubs, opslag: { naam: { m, wek } } }) van 28 mei
     node server/test-clubbaas-elftal.mjs --proef=pad     de gegevens van 36 clubs als json, om de pagina mee te bouwen (POST /api/clubbaas/test/elfjaar, alleen lokaal)

   Wat klopt er: de regels voor de kandidaten bij elk aantal van 20 tot en met 100 clubs, de telling op club plus speler (verkocht, gehuurd, dubbele namen,
   bekers tellen niet), het hele schema met de wekker, wie wel en niet mag stemmen, opnieuw stemmen, kandidaten vervangen, tellen, gelijk en te weinig stemmen,
   stemmen gewist, niets geheims in een antwoord voor de onthulling, clubs die stoppen, uit en aan (ook via update 2.4), verzetten, uitval tijdens elke stap en een server die te laat is. */
import { register, createRequire } from "node:module"; import { deserialize } from "node:v8"; import { readFileSync, writeFileSync } from "node:fs";
const arg = process.argv.slice(2), waarde = (x, d) => { const a = arg.find(y => y.startsWith(x + "=")); return a ? a.slice(x.length + 1) : d; };
const MIN = 60000, UUR = 60 * MIN, DAG = 24 * UUR, echt = Date.now.bind(Date), T0 = echt(); let nu = 0; Date.now = () => nu;
let mis = 0, n = 0; const zeg = console.log.bind(console), klopt = (ok, naam, meer) => { n++; if (!ok){ mis++; if (mis < 40) zeg("FOUT  " + naam + (meer === undefined ? "" : ": " + (typeof meer === "string" ? meer : JSON.stringify(meer)).slice(0, 300))); } return ok; };
const NEP = `const rng = z => { let s = z >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export default { VERSIE: 10, NIEUWST: 11, OUDSTE: 4, MOETEMPO: { rustig: 0.85, normaal: 1, snel: 1.35 }, wedstrijd(inv){ const r = rng(inv.zaad), score = [0, 0], moms = [];
  for (let m = 1; m <= 90; m++) if (r() < 0.03){ const k = r() < 0.5 ? 0 : 1, sp = 1 + Math.floor(r() * 10); score[k]++; moms.push({ m, s: "goal", k, sp, as: -1, naam: inv.elf[k][sp].naam, asNaam: "", sh: "", xg: .2, groot: 0, blok: 0, vT: m * 5.5, pad: [[60, 50], [100, 50]], stand: score.slice() }); }
  return { MO: { score, schoten: [9, 9], opDoel: score.slice(), xg: [1, 1], eindFit: inv.elf.map(l => l.map(() => 50)) }, momenten: moms, bezit: [50, 50], verlengd: false }; } };`;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){ if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  if (/clubbaas-motor\\.js$/.test(s)) return { url: ${JSON.stringify("data:text/javascript," + encodeURIComponent(NEP))}, shortCircuit: true }; return n(s, c); }`), import.meta.url);
const C = createRequire(import.meta.url)("../leermiddelen/clubbaas-data.js"), S = await import("./clubbaas.js"), E = await import("./clubbaas-elfjaar.js"), { schrijfElfjaar } = await import("./clubbaas-rubrieken.js"), nl = C.lokaal;
const klok = t => new Date(t + C.verschil(t)).toISOString().slice(0, 16).replace("T", " ");
const logboek = []; console.error = (...a) => { logboek.push(a.join(" ").slice(0, 300)); }; console.warn = (...a) => { if (/mislukt|elftal/.test(a.join(" "))) logboek.push(a.join(" ").slice(0, 300)); };
const VR = E.VRAGEN.map(v => v[0]), rolV = Object.fromEntries(E.VRAGEN);

/* zoveel clubs per divisie in seizoen 3: gelijk aan wat de echte seizoenswissel maakt (eerst zestien, vanaf seizoen 2 hoogstens veertien) */
const maten = N => { const m = {}; for (let d = 1; N > 0; d++){ m[d] = Math.min(C.maxDivisie(3), N); N -= m[d]; } return m; };

/* ---------- 1. de regels voor elk aantal clubs ---------- */
function regels(uit, spelers, waar, streng){
  const g = uit.grens, per = {}, club = {}, namen = new Set(), rg = E.rang("x");
  uit.vragen.forEach(q => {
    klopt(q.k.length === 4 || !streng, waar + ": geen vier kandidaten", q.v + " " + q.k.length); klopt(q.k.length >= 3, waar + ": minder dan drie kandidaten", q.v);
    klopt(new Set(q.k.map(k => k.id)).size === q.k.length, waar + ": twee van een club op een plek", q.v); klopt(q.k.every(k => k.rol === rolV[q.v]), waar + ": iemand op een verkeerde plek", q.v);
    klopt(q.k.filter(k => C.isLegende(k.naam)).length <= 1, waar + ": twee legendes op een plek", q.v); klopt(!q.k.some(k => C.isDocent(k.naam)), waar + ": een docent", q.v);
    const d = {}; q.k.forEach(k => { d[k.div] = (d[k.div] || 0) + 1; per[k.div] = (per[k.div] || 0) + 1; club[k.id] = (club[k.id] || 0) + 1; klopt(!namen.has(k.naam), waar + ": een naam twee keer", k.naam); namen.add(k.naam); });
    if (streng) klopt(Math.max(...Object.values(d)) <= g.vraag, waar + ": te veel uit een divisie op een plek", q.v + " " + JSON.stringify(d));
    klopt(q.res.length >= 2 || !streng, waar + ": geen twee reserves", q.v + " " + q.res.length); klopt(!q.res.some(s => q.k.some(k => k.naam === s.naam)), waar + ": een kandidaat is ook reserve", q.v);
  });
  if (streng) for (const d of Object.keys(g.per)) klopt((per[d] || 0) <= g.per[d][1], waar + ": te veel kandidaten uit een divisie", d + ": " + per[d] + " van " + g.per[d]);
  if (streng) klopt(Math.max(...Object.values(club)) <= g.club, waar + ": te veel van een club", club);
  return { per, clubs: Object.keys(club).length, max: Math.max(...Object.values(club)) };
}
/* verzonnen spelers voor een liga: elke club zes keepers en achterin, enzovoort, met een maat. Hoe sterker de club, hoe beter */
function proefSpelers(m, z){
  const r = C.rng(z), uit = [], P = ["K", "K", "LA", "LA", "CV", "CV", "CV", "CV", "RA", "RA", "VM", "VM", "CM", "CM", "CM", "AM", "AM", "LB", "LB", "SP", "SP", "SP", "RB", "RB"];
  Object.keys(m).forEach(d => { for (let i = 0; i < m[d]; i++){ const kracht = (r() - 0.5) * 0.8, cw = 56 + Math.floor(r() * 10); P.forEach((rol, j) => { const vast = P.indexOf(rol) === j; uit.push({ sp: "s" + j, naam: "S" + d + "-" + i + "-" + j, id: "c" + d + "-" + i, div: +d, cw, rol, w: vast ? 40 + Math.floor(r() * (cw - 40)) : Math.floor(r() * 45), g: 0, a: 0, nul: 0, c: 7, plus: kracht + (r() - 0.5) }); }); } });
  return uit;
}
{
  const kort = []; let onder = 0, alles = 0;
  for (let N = 20; N <= 100; N++) for (let z = 1; z <= 3; z++){
    const m = maten(N), sp = proefSpelers(m, N * 100 + z), uit = E.kiesKandidaten(sp, m, "2026-2027"), waar = N + " clubs", x = regels(uit, sp, waar, true), g = uit.grens; klopt(uit.los === 0, waar + ": de regels moesten versoepeld worden", uit.los);
    uit.vragen.forEach(q => q.k.forEach(k => { alles++; if (k.plus <= 0) onder++; }));
    for (const d of Object.keys(m)) klopt((x.per[d] || 0) >= g.per[d][0], waar + ": een divisie met te weinig kandidaten", d + ": " + (x.per[d] || 0) + " van minstens " + g.per[d][0]);
    if (z === 1 && [20, 28, 29, 30, 36, 42, 43, 56, 57, 70, 95, 100].includes(N)) kort.push(N + " clubs (" + Object.values(m).join(", ") + "): per plek hoogstens " + g.vraag + " uit een divisie, hoogstens " + g.club + " per club, vanaf " + g.stem + " stemmen; kandidaten per divisie " + Object.keys(m).map(d => x.per[d] || 0).join(", ") + ", uit " + x.clubs + " clubs");
    klopt(uit.vragen.every(q => new Set(q.k.map(k => k.div)).size >= Math.min(Object.keys(m).length, g.vraag === 1 ? 4 : 2)), waar + ": te weinig divisies op een plek", uit.vragen.map(q => new Set(q.k.map(k => k.div)).size));
  }
  /* de indeling van nu, zoals in seizoen 1 */
  for (let z = 1; z <= 20; z++){ const m = { 1: 16, 2: 16, 3: 4 }, sp = proefSpelers(m, z), uit = E.kiesKandidaten(sp, m, "x"); const x = regels(uit, sp, "16, 16 en 4 clubs", true); klopt(uit.los === 0, "16, 16 en 4 clubs: versoepeld", uit.los); if (z === 1) kort.push("36 clubs (16, 16, 4): kandidaten per divisie " + [1, 2, 3].map(d => x.per[d] || 0).join(", ") + " van " + JSON.stringify(uit.grens.per)); }
  zeg(kort.join("\n")); klopt(onder / alles < 0.01, "te veel kandidaten onder het gemiddelde", onder + " van " + alles);
  /* een arme liga: te weinig spelers met genoeg wedstrijden. Dan versoepelen, met nog steeds minstens drie per plek */
  for (const N of [20, 36]){ const m = maten(N), sp = proefSpelers(m, N); sp.forEach((s, i) => { if (i % 3) s.w = Math.min(s.w, 17); }); const uit = E.kiesKandidaten(sp, m, "x"); regels(uit, sp, N + " clubs, weinig wedstrijden", false); klopt(uit.los > 0, "er is niet versoepeld"); }
  const g = E.grenzen({ 1: 14, 2: 14, 3: 8 }); klopt(g.vraag === 2 && g.club === 2 && g.stem === 6, "de regels voor 36 clubs", g);
}
/* hoe vaak beslist een groepje van vijf, met de grens die bij het aantal clubs hoort? Alleen ter informatie bij een andere grens */
{
  const r = C.rng(5), ej = { jaar: "x", grens: { stem: 6 }, vragen: VR.map(v => ({ v, k: [1, 2, 3, 4].map(nr => ({ nr, naam: v + nr, id: v + nr, plus: 0.5 - nr / 10, w: 50, g: 0, a: 0 })) })) };
  klopt(E.uitslagVan(ej, []).door === "cijfers" && E.uitslagVan(ej, []).elf.every(x => x.nr === 1) && E.uitslagVan(ej, []).cijfers.length === 11, "zonder stemmen beslissen de cijfers");
  const st = k => Array.from({ length: k }, () => ({ K: 3 })), u5 = E.uitslagVan(ej, st(5)), u6 = E.uitslagVan(ej, st(6)); klopt(u5.elf[0].nr === 1 && u6.elf[0].nr === 3 && u6.speler === "K" && u6.door === "stemmen" && u6.cijfers.length === 10, "de grens voor het aantal stemmen", [u5.elf[0], u6.elf[0]]);
  const gelijk = E.uitslagVan(ej, [...st(4), ...Array.from({ length: 4 }, () => ({ K: 2 }))]); klopt(gelijk.elf[0].nr === 2, "gelijk: de beste cijfers winnen", gelijk.elf[0]);
  klopt(!/deel|stem(?!men")|som|"n"/.test(JSON.stringify(Object.keys(u6))) && Object.keys(u6).sort().join() === "cijfers,door,elf,speler" && u6.elf.every(x => Object.keys(x).join() === "v,nr"), "in de uitslag staat een aantal", u6);
  let wint = 0; for (let i = 0; i < 4000; i++){ const l = Array.from({ length: 20 }, (_, j) => ({ SP: j < 5 ? 4 : 1 + Math.floor(r() * 4) })); if (E.uitslagVan(ej, l).elf[VR.indexOf("SP")].nr === 4) wint++; } zeg("een groepje van vijf op twintig stemmers krijgt zijn (slechtste) kandidaat in de elf in " + Math.round(wint / 40) + " procent van de keren");
}
/* de telling: alleen binnen de tijd dat hij er speelde */
klopt(E.binnen([{ id: "a", t: 0 }, { id: "b", t: 20 * DAG }], "a", [1, 0, 0, 0, 0, 0, 3, 20]) && !E.binnen([{ id: "a", t: 0 }, { id: "b", t: 20 * DAG }], "a", [1, 0, 0, 0, 0, 0, 3, 21]) && !E.binnen([{ id: "a", t: 0 }], "c", [1, 0, 0, 0, 0, 0, 3, 4]), "de tijd bij een eerdere club");

/* ---------- opslag en objecten ---------- */
let opslag = {}, levend = {}, beheerMeld = [], kapot = null;
function maakOpslag(m0){ const m = m0 || new Map(); let alarm = null; const zet = f => { if (kapot) kapot(); return f(); }; return { m, wek: () => alarm, wis: () => { alarm = null; }, zetWek: t => { alarm = t; },
  get: async k => { if (!Array.isArray(k)) return structuredClone(m.get(k)); const u = new Map(); k.forEach(x => { if (m.has(x)) u.set(x, structuredClone(m.get(x))); }); return u; },
  put: async (k, v) => zet(() => { if (k && typeof k === "object"){ const l = Object.keys(k); if (l.length > 128) throw new Error("meer dan 128 sleutels"); const c = structuredClone(k); l.forEach(x => m.set(x, c[x])); } else m.set(k, structuredClone(v)); }),
  delete: async k => zet(() => { if (Array.isArray(k) && k.length > 128) throw new Error("meer dan 128 sleutels"); return Array.isArray(k) ? k.filter(x => m.delete(x)).length : m.delete(k); }), deleteAll: async () => m.clear(),
  list: async o => { let l = [...m.keys()].filter(k => (!o.prefix || k.startsWith(o.prefix)) && (!o.startAfter || k > o.startAfter)).sort(); if (o.reverse) l.reverse(); if (o.limit) l = l.slice(0, o.limit); return new Map(l.map(k => [k, structuredClone(m.get(k))])); },
  /* net als in het echt: gaat er iets mis, dan draait alles terug */
  transaction: async f => { const oud = new Map(m), a0 = alarm; try { return await f(); } catch (e){ m.clear(); oud.forEach((v, k) => m.set(k, v)); alarm = a0; throw e; } },
  getAlarm: async () => alarm, setAlarm: async t => { alarm = +t; }, deleteAlarm: async () => { alarm = null; } }; }
const env = { ASSETS: { fetch: async () => new Response("{}") }, CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: (u, i) => object(x).fetch(u instanceof Request ? u : new Request(u, i)) }) } };
function object(x){ if (!opslag[x]) opslag[x] = maakOpslag(); return levend[x] || (levend[x] = new S.Clubbaas({ storage: opslag[x], getWebSockets: () => [], waitUntil: () => {} }, env)); }
S.Clubbaas.prototype.pushBeheer = async t => { beheerMeld.push(t); return 1; };
/* is deze kandidaat een speler van deze club? Een naamgenoot is een ander; zonder club telt alleen de naam */
const heeft = (id, k) => TM(id).spelers.some(s => s.naam === k.naam && (!k.id || s.id === k.sp));
const M = () => opslag.liga.m, LG = () => M().get("liga"), TM = id => opslag["c:" + id].m.get("club"), sleutels = p => [...M().keys()].filter(k => k.startsWith(p));
let clubs = [], naamVan = {};
async function ruw(id, pad, body){ const u = new URL("https://test.invalid/api/clubbaas" + pad), r = await S.behandel(new Request(u, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, u, { id, school: "ja", lokaal: false, magDoor: async () => true }); return { s: r.status, j: await r.json() }; }
const ERUIT = /(?<![\w.-])(k\d{1,3}|later\d|proef\d+x|laat\d+x)(?![\w.-])/g;
async function vraagAan(id, pad, body){ const { s, j } = await ruw(id, pad, body), t = JSON.stringify(j).replace(/"k[012]":/g, "");
  const vreemd = [...t.matchAll(ERUIT)].filter(m => m[1] !== id); klopt(!vreemd.length, "het id van een ander in een antwoord", pad + " " + (vreemd[0] || [])[1]); klopt(s < 500, "serverfout", pad + " " + s); return j; }
const beheer = async o => (await object("liga").fetch(new Request("https://liga/liga/beheer-elfjaar", { method: "POST", body: JSON.stringify(o || {}) }))).json();
async function draaiTot(t){
  for (let i = 0; ; i++){ let wie = null, w = Infinity; for (const x of Object.keys(opslag)){ const a = opslag[x].wek(); if (a != null && a < w){ w = a; wie = x; } }
    if (wie == null || w > t) break; if (!klopt(i < 20000, "de wekker blijft hangen", wie + " " + klok(nu))) process.exit(1); nu = Math.max(nu, w) + 40; opslag[wie].wis(); await object(wie).alarm(); }
  nu = Math.max(nu, t);
}
const verander = f => { const lg = LG(); f(lg); M().set("liga", lg); delete levend.liga; }, slaap = () => { levend = {}; };
const foto = () => ({ nu, m: Object.fromEntries(Object.entries(opslag).map(([k, o]) => [k, [new Map([...o.m].map(([a, b]) => [a, /^wed:/.test(a) ? b : structuredClone(b)])), o.wek()]])), clubs: clubs.slice(), naamVan: { ...naamVan } });
function terug(f){ nu = f.nu; clubs = f.clubs.slice(); naamVan = { ...f.naamVan }; levend = {}; opslag = {}; kapot = null; for (const k of Object.keys(f.m)){ opslag[k] = maakOpslag(new Map([...f.m[k][0]].map(([a, b]) => [a, /^wed:/.test(a) ? b : structuredClone(b)]))); opslag[k].zetWek(f.m[k][1]); } beheerMeld = []; const u = ((LG() || {}).inst || {}).updates || {}; C.zetUpdates(u); }

/* ---------- een nagespeeld schooljaar ---------- */
/* clubs beginnen via de echte route; de wedstrijden van drie seizoenen worden met een kleine rekensom gemaakt, in dezelfde vorm als de server ze bewaart */
async function schooljaar(N){
  opslag = {}; levend = {}; clubs = []; naamVan = {}; beheerMeld = []; nu = nl("2027-05-26T09:00"); C.zetUpdates({}); C.zetExtra([]); C.zetVanaf(0);
  for (let i = 0; i < N; i++){ const id = "proef" + i + "x", naam = "Proefclub " + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i % 26] + "abcdefghij"[Math.floor(i / 26)]; clubs.push(id); const j = await vraagAan(id, "/start", { naam, k1: "#204ECF", k2: "#EA9836" }); if (!klopt(j.club, "club starten", j.fout)) process.exit(1); naamVan[id] = naam; }
  const r = C.rng(N * 31), m = maten(N), kracht = {}; clubs.forEach(id => { kracht[id] = (r() - 0.5) * 1.2; });
  /* wie waar speelt: per seizoen een andere indeling, zoals na promotie en degradatie */
  const indeling = sz => { const l = clubs.map((id, i) => [id, i + (sz === 3 ? 0 : (C.rng(i * 7 + sz)() - 0.5) * 8)]).sort((a, b) => a[1] - b[1]).map(x => x[0]), uit = {}; let k = 0; const mt = sz === 1 ? (() => { const q = {}; let x = N; for (let d = 1; x > 0; d++){ q[d] = Math.min(16, x); x -= q[d]; } return q; })() : m; Object.keys(mt).forEach(d => { uit[d] = l.slice(k, k += mt[d]); }); return uit; };
  const dagen = { 1: [], 2: [], 3: [] }; for (let d = Date.parse("2026-12-01T12:00:00Z"); d < Date.parse("2027-05-26T00:00:00Z"); d += DAG){ const s = new Date(d).toISOString().slice(0, 10), wd = new Date(d).getUTCDay(), sz = s <= "2027-02-18" ? 1 : s >= "2027-03-02" && s <= "2027-04-22" ? 2 : s >= "2027-05-11" ? 3 : 0; if (sz && [1, 2, 4, 6].includes(wd) && !C.vakantieVan(d) && dagen[sz].length < 26) dagen[sz].push(s); }
  const spelers = {}; clubs.forEach(id => { spelers[id] = TM(id).spelers.map((s, i) => ({ id: s.id, naam: s.naam, pos: s.pos, rol: C.rolVan(s), kw: s.kw, talent: (C.rng(C.hash(id + s.naam))() - 0.5) * 1.5 })); });
  /* de basis: op elke plek de beste met die positie, en soms een ander uit dezelfde linie */
  const PLEK = ["K", "LA", "CV", "CV", "RA", "VM", "CM", "AM", "LB", "SP", "RB"], mk = M(), einden = [];
  const basis = id => { const uit = []; PLEK.forEach(rol => { const l = spelers[id].filter(s => !uit.includes(s)), lin = C.ROLLEN[rol][1], eigen = l.filter(s => s.rol === rol), rest = l.filter(s => s.pos === lin); uit.push((r() < 0.84 && eigen[0]) || rest[Math.floor(r() * rest.length)] || eigen[0] || l[0]); }); return uit; };
  const speel = (dag, div, i, a, b, extra) => {
    const elf = [a, b].map(id => basis(id).map(s => ({ id: s.id, naam: s.naam, pos: s.pos, rol: s.rol, kw: s.kw }))), score = [0, 0], moms = [];
    for (let q = 1; q <= 90; q++) if (r() < 0.035){ const v = (kracht[a] || 0) - (kracht[b] || 0), k = r() < 0.5 + v * 0.18 ? 0 : 1, w = elf[k].map((s, z) => z ? (s.pos === "AAN" ? 3 : s.pos === "MID" ? 2 : 0.6) * Math.exp(((spelers[k ? b : a].find(y => y.naam === s.naam) || {}).talent) || 0) : 0), som = w.reduce((x, y) => x + y, 0), trek = () => { let t = r() * som, z = 0; while ((t -= w[z]) > 0 && z < 10) z++; return z; }, sp = trek(), as = trek(); score[k]++; moms.push({ m: q, s: "goal", k, sp, as: as === sp ? -1 : as, naam: elf[k][sp].naam, asNaam: as === sp ? "" : elf[k][as].naam, stand: score.slice() }); }
    mk.set("wed:" + dag + ":" + div + ":" + i, Object.assign({ dag, div, gespeeld: nl(dag + "T12:00"), ids: [a, b], thuis: { naam: naamVan[a] }, uit: { naam: naamVan[b] }, sim: { score, elf, bank: [[], []], momenten: moms } }, extra || {})); return score;
  };
  for (const sz of [1, 2, 3]){ const d = indeling(sz), per = {};
    Object.keys(d).forEach(div => d[div].forEach((id, i) => { per[id] = { div: +div, plek: i + 1, van: d[div].length, p: 0, w: 0, g: 0, v: 0, dv: 0, dt: 0 }; }));
    dagen[sz].forEach((dag, ri) => Object.keys(d).forEach(div => { const l = d[div].slice(); if (l.length % 2) l.push(null); const k = l.length; if (k < 2) return; const rest = l.slice(1), s = ri % (k - 1), rij = [l[0]].concat(rest.slice(s), rest.slice(0, s));
      for (let i = 0; i < k / 2; i++){ const a = rij[i], b = rij[k - 1 - i]; if (!a || !b) continue; const u = speel(dag, +div, i, a, b); [[a, 0], [b, 1]].forEach(([id, z]) => { const p = per[id]; p.dv += u[z]; p.dt += u[1 - z]; if (u[z] > u[1 - z]){ p.w++; p.p += 3; } else if (u[z] === u[1 - z]){ p.g++; p.p++; } else p.v++; }); } }));
    if (sz < 3) einden.push({ seizoen: sz, t: 1, per, gala: {}, dagen: dagen[sz] });
    else verander(lg => { Object.assign(lg, { seizoen: 3, ronde: dagen[3].length, dagen: [...dagen[1], ...dagen[2], ...dagen[3]].slice(-40), einden, carH: { v: 99 }, divs: {} }); delete lg.beker; delete lg.supercup; delete lg.lente; delete lg.kerst; Object.keys(d).forEach(div => { lg.divs[div] = { clubs: d[div].slice(), st: Object.fromEntries(d[div].map(id => { const { w, g, v, dv, dt, p } = per[id]; return [id, { w, g, v, dv, dt, p }]; })), botSt: {}, p: Math.max(8, d[div].length), start: 0, rest: null }; }); });
  }
  /* een bekerwedstrijd met veel goals: telt niet mee */
  speel("2027-05-20", 0, 0, clubs[0], clubs[1], { beker: true });
  clubs.forEach(id => { const tm = TM(id); tm.seizoen = 3; tm.jeugdSeizoen = 3; tm.jeugdBlik = undefined; tm.div = +Object.keys(LG().divs).find(d => LG().divs[d].clubs.includes(id)); opslag["c:" + id].m.set("club", tm); }); levend = {};
  return speel;
}
function uitDump(pad){ const d = deserialize(readFileSync(pad)); opslag = {}; levend = {}; beheerMeld = []; nu = d.nu; clubs = d.clubs; for (const k of Object.keys(d.opslag)){ opslag[k] = maakOpslag(d.opslag[k].m); opslag[k].zetWek(d.opslag[k].wek); } naamVan = Object.fromEntries(clubs.map(id => [id, TM(id).naam])); C.zetUpdates({}); C.zetExtra(LG().extra || []); }
/* de telling opnieuw, los van de server en op een andere manier: per club en naam uit alle bewaarde wedstrijden */
function natellen(peil){
  const per = {}, lg = LG(), sz = {}; lg.einden.forEach(e => e.dagen.forEach(d => { sz[d] = e.seizoen; })); lg.dagen.slice(-lg.ronde).forEach(d => { sz[d] = lg.seizoen; });
  for (const [k, w] of M()) if (k.startsWith("wed:") && w.div > 0 && !w.beker && w.gespeeld <= peil && sz[k.slice(4, 14)]){ const x = S.carVanWed(w); if (x) x.forEach((q, z) => { if (!q) return; const c = per[q.id] = per[q.id] || { w: 0, sp: {} }; c.w++; Object.keys(q.rij).forEach(nm => { const s = c.sp[nm] = c.sp[nm] || [0, 0, 0]; s[0]++; s[1] += q.rij[nm][1]; s[2] += q.rij[nm][2]; }); }); }
  return per;
}

/* ---------- de velden die een leerling mag zien. Komt er een veld bij, dan valt deze test: kijk dan eerst of het iets verklapt ---------- */
const OPEN = { hoofd: "fase jaar peil divisies grens dicht les thuis beste mag niet mijn vervallen vragen", vraag: "v rol k", k: "nr div naam rol c w g a nul jij", beste: "naam rol c w g a nul", kort: "fase jaar dicht les thuis mag n van" };
const alleen = (o, wat, waar) => { const w = OPEN[wat].split(" "), x = Object.keys(o || {}).filter(k => !w.includes(k)); klopt(!x.length, "een veld dat iets kan verklappen", waar + ": " + x); };
async function geheim(id, waar){
  const j = await vraagAan(id, "/elfjaar"), t = JSON.stringify(j); alleen(j, "hoofd", waar); alleen(j.beste, "beste", waar); (j.vragen || []).forEach(q => { alleen(q, "vraag", waar); q.k.forEach(k => alleen(k, "k", waar)); });
  Object.values(naamVan).forEach(nm => klopt(!t.includes(nm), "een clubnaam voor de onthulling", waar + " " + nm)); klopt(!/stemm|gestemd|win|uitslag|club/i.test(t.replace(/"fase":"stemmen"|"niet":"[^"]*"|"naam":"[^"]*"/g, "")), "iets geheims in het antwoord", waar + " " + t.slice(0, 200));
  const l = await vraagAan(id, "/?licht=1"); alleen((l.liga || {}).elfjaar, "kort", waar); klopt(!(l.club || {}).elfjaar && !JSON.stringify((l.club || {}).spelers || []).includes('"ej"'), "een teken voor de onthulling", waar);
  for (const s of [undefined, "", "abcdefghjkmn"]){ const r = await ruw(id, "/elfshow", { sleutel: s }); klopt((r.s === 403 || r.s === 409) && Object.keys(r.j).every(k => k === "fout" || k === "mis"), "de show zonder sleutel", waar + " " + r.s + " " + Object.keys(r.j)); }
  for (const pad of ["/bord?div=1", "/krantnu?div=1", "/updates"]){ const b = await vraagAan(id, pad), oproep = schrijfElfjaar("open"), eigen = x => x && x.soort === "moment" && Object.keys(x).every(k => k in oproep || ["ronde", "dag", "t", "id"].includes(k)) && Object.keys(oproep).every(k => JSON.stringify(x[k]) === JSON.stringify(oproep[k])), q = JSON.stringify(b, (k, v) => Array.isArray(v) ? v.filter(x => !eigen(x)) : v);
    /* alleen de vaste oproep om te stemmen mag in de krant staan (v826), woord voor woord en zonder extra velden */
    (JSON.stringify(b).match(/"soort":"moment"[^}]*/g) || []).forEach(m => klopt(!Object.values(naamVan).some(nm => m.includes(nm)), "een clubnaam in de oproep", waar)); klopt(!/elftal van het jaar/i.test(q.replace(/"updates":\{.*?\}/g, "")) && !("elfjaar" in b), "het elftal in een ander antwoord", waar + " " + pad); }
  return j;
}

/* ---------- 2. een heel jaar, met de wekker van de liga ---------- */
const OPENT = nl("2027-06-02T08:00"), DICHT = nl("2027-06-11T16:00"), THUIS = nl("2027-06-18T16:00");
async function jaar(naam, o){
  const t = echt(), N = clubs.length, r = C.rng(N), peil = nl("2027-05-29T12:30"); o = o || {};
  /* voor de peildatum merkt niemand iets */
  klopt((await geheim(clubs[0], naam + ", mei")).fase === "", naam + ": er is iets te zien in mei"); await draaiTot(nl("2027-05-29T12:29")); klopt(o.midden || !sleutels("ej").length, naam + ": te vroeg geteld", sleutels("ej"));
  await draaiTot(nl("2027-05-29T16:00")); const lg = LG(); if (!klopt(lg.ej && lg.ej.kand, naam + ": geen kandidaten", logboek.slice(-2))) return null; zeg(naam + ": kandidaten klaar om " + klok(lg.ej.kand) + " (" + Math.round((echt() - t) / 1000) + " s)");
  const ej = M().get("ej:2027"); klopt(sleutels("ejt:").length === 0 && !M().has("ejcur"), naam + ": de telling is niet opgeruimd"); klopt(!ej.mis, naam + ": het aantal wedstrijden klopt niet met de eindstand", ej.mis + " clubs");
  /* de beste van elke club: de eigen kandidaat, en anders iemand met genoeg wedstrijden als die er is */
  { const alle = natellen(peil); for (const id of Object.keys(ej.clubs)){ const b = ej.clubs[id].b, eigenK = ej.vragen.flatMap(q => q.k).filter(k => k.id === id).map(k => k.naam), grens = Math.max(20, Math.min(30, Math.ceil(alle[id].w / 2))), kan = M().get("snap:" + id).selectie.some(s => (alle[id].sp[s.naam] || [0])[0] >= grens);
    klopt(b && (eigenK.length ? eigenK.includes(b.naam) : !kan || b.w >= grens), naam + ": de beste van een club", id + " " + (b && b.naam + " " + b.w) + " grens " + grens + " eigen " + eigenK); } }
  /* elke kandidaat nagerekend, los van de server */
  const per = natellen(peil), wissel = []; ej.vragen.forEach(q => q.k.forEach(k => { const x = (per[k.id] || { sp: {} }).sp[k.naam]; klopt(x && k.w >= x[0], naam + ": een kandidaat zonder wedstrijden", k.naam); if (x && k.w > x[0]) wissel.push(k.naam); else if (x) klopt(k.w === x[0] && k.g === x[1] && k.a === x[2], naam + ": wedstrijden, goals of assists", k.naam + " " + [k.w, k.g, k.a] + " en " + x);
    klopt(k.cw === per[k.id].w && M().get("snap:" + k.id).selectie.some(s => s.naam === k.naam), naam + ": wedstrijden van de club of de selectie", k.naam); klopt(k.w >= (o.los ? 15 : Math.max(20, Math.min(30, Math.ceil(k.cw / 2)))), naam + ": te weinig wedstrijden", k.naam + " " + k.w + " van " + k.cw); }));
  const x = regels(ej, null, naam, !o.los), kand = ej.vragen.flatMap(q => q.k); zeg("  " + kand.length + " kandidaten uit " + x.clubs + " clubs, per divisie " + JSON.stringify(x.per) + " van " + JSON.stringify(ej.grens.per) + ", hoogstens " + x.max + " per club; geruild " + ej.ruil + ", versoepeld " + ej.los + ", van club gewisseld " + wissel.length + ", onder het gemiddelde " + kand.filter(k => k.plus <= 0).length + ", laagste maat " + Math.min(...kand.map(k => k.plus)).toFixed(2) + "; opslag " + Math.round(JSON.stringify(ej).length / 1000) + " kB");
  /* met twee of drie divisies komt een op de vier spelers soms net onder het gemiddelde uit: hij is dan wel de beste van zijn divisie op die plek */
  klopt(Math.min(...kand.map(k => k.plus)) > -0.35 && kand.filter(k => k.plus <= 0).length <= 22, naam + ": kandidaten ver onder het gemiddelde");
  /* nog dicht: stemmen kan niet en er is niets te zien */
  await draaiTot(OPENT - MIN); klopt((await geheim(clubs[1], naam + ", 2 juni 7.59")).fase === "", naam + ": te vroeg open"); klopt((await vraagAan(clubs[1], "/elfjaar", { vraag: "K", keuze: 1 })).fout, naam + ": stemmen voor de opening"); klopt((await beheer()).stap === "klaar", naam + ": beheer voor de opening");
  await draaiTot(OPENT + MIN); const stemmen = {}, volgorde = new Set(); let jij = 0;
  for (const id of clubs){ const j = await geheim(id, naam + ", stemmen"); if (!klopt(j.fase === "stemmen" && j.mag && j.vragen.length === 11 && j.vragen.every(q => q.k.length === ej.vragen.find(y => y.v === q.v).k.length), naam + ": geen stembiljet", id + " " + j.niet)) continue;
    klopt(j.beste && per[id].sp[j.beste.naam] && TM(id).spelers.some(s => s.naam === j.beste.naam), naam + ": de beste van de eigen club", j.beste); volgorde.add(j.vragen[0].k.map(k => k.nr).join());
    j.vragen.forEach(q => { const e = q.k.filter(k => k.jij); jij += e.length; e.forEach(k => klopt(((y => y.id === id || heeft(id, y))(ej.vragen.find(y => y.v === q.v).k.find(y => y.nr === k.nr))), naam + ": een vreemde speler heet jouw kandidaat", k.naam)); klopt(q.k.length - e.length >= 2, naam + ": te weinig keuze", q.v); });
    if (r() < 0.6 || o.iedereen){ stemmen[id] = {}; for (const q of j.vragen){ if (r() < 0.12) continue; const kan = q.k.filter(k => !k.jij), k = kan[Math.floor(r() * r() * kan.length)], a = await vraagAan(id, "/elfjaar", { vraag: q.v, keuze: k.nr }); if (klopt(a.ok && a.mijn[q.v] === k.nr && Object.keys(a).join() === "ok,mijn", naam + ": een stem", a)) stemmen[id][q.v] = k.nr; }
      const eigen = j.vragen.flatMap(q => q.k.filter(k => k.jij).map(k => [q.v, k.nr]))[0]; if (eigen) klopt((await vraagAan(id, "/elfjaar", { vraag: eigen[0], keuze: eigen[1] })).fout, naam + ": stemmen op je eigen speler kan"); } }
  klopt(jij >= x.clubs, naam + ": clubs zien hun eigen kandidaat niet", jij); klopt(volgorde.size > 5, naam + ": iedereen ziet dezelfde volgorde", volgorde.size); const wie = Object.keys(stemmen);
  /* veranderen, wissen, en onzin */
  { const id = wie[0], j = await vraagAan(id, "/elfjaar"), v = Object.keys(stemmen[id])[0], ander = j.vragen.find(q => q.v === v).k.find(k => !k.jij && k.nr !== stemmen[id][v]); klopt(JSON.stringify(j.mijn) === JSON.stringify(Object.fromEntries(VR.filter(q => stemmen[id][q]).map(q => [q, stemmen[id][q]]))), naam + ": je eigen keuzes", j.mijn);
    await vraagAan(id, "/elfjaar", { vraag: v, keuze: ander.nr }); stemmen[id][v] = ander.nr; klopt((await vraagAan(id, "/elfjaar")).mijn[v] === ander.nr, naam + ": een keuze veranderen"); await vraagAan(id, "/elfjaar", { vraag: v, keuze: 0 }); klopt(!(await vraagAan(id, "/elfjaar")).mijn[v], naam + ": een keuze wissen"); await vraagAan(id, "/elfjaar", { vraag: v, keuze: ander.nr });
    for (const b of [{ vraag: "XX", keuze: 1 }, { vraag: "K", keuze: 99 }, { vraag: "K", keuze: -1 }, { vraag: "__proto__", keuze: 1 }, {}]) klopt((await vraagAan(id, "/elfjaar", b)).fout, naam + ": onzin wordt bewaard", b); klopt((await vraagAan("proef999x", "/elfjaar", { vraag: "K", keuze: 1 })).fout, naam + ": stemmen zonder club"); klopt((await vraagAan(id, "/?licht=1")).liga.elfjaar.n === Object.keys(stemmen[id]).length, naam + ": het aantal keuzes in het clubhuis"); }
  if (o.midden) await o.midden(ej, stemmen);
  { const b = await beheer(); klopt(b.stap === "open" && b.animo === (n => !n ? 0 : n < ej.grens.stem ? 1 : 2)(Object.values(stemmen).filter(s => Object.keys(s).length).length) && !("gestemd" in b) && b.kandidaten === M().get("ej:2027").vragen.reduce((a, q) => a + q.k.filter(k => !k.weg).length, 0), naam + ": beheer tijdens het stemmen", [b.stap, b.animo, b.kandidaten]); klopt(!clubs.some(id => JSON.stringify(b).includes('"' + id + '"')), naam + ": een id in beheer"); const s = await beheer({ doe: "show" }); klopt(s.fout && !s.sleutel, naam + ": de show kan al voor het tellen"); }
  slaap(); await draaiTot(DICHT - MIN); const einde = M().get("ej:2027"), mag = (id, k) => k && !k.weg && k.id !== id && !heeft(id, k);
  /* wat er uit moet komen, los nageteld */
  const hoort = {}, deel = {}; einde.vragen.forEach(q => { const tel = {}; let som = 0; Object.keys(stemmen).forEach(id => { const k = q.k.find(y => y.nr === stemmen[id][q.v]); if (mag(id, k)){ tel[k.nr] = (tel[k.nr] || 0) + 1; som++; } }); const l = q.k.filter(k => !k.weg).sort((a, b) => (som >= einde.grens.stem ? (tel[b.nr] || 0) - (tel[a.nr] || 0) : 0) || b.plus - a.plus); hoort[q.v] = l[0]; if (som >= einde.grens.stem) deel[q.v] = tel[l[0].nr] / som; });
  await draaiTot(DICHT - 1000); if (o.dicht) await o.dicht();
  else { await draaiTot(DICHT + 30000); klopt(LG().ej.geteld && LG().ej.geteld - DICHT < MIN, naam + ": niet op tijd geteld"); }
  klopt(!sleutels("ejs:").length, naam + ": er staan nog stemmen", sleutels("ejs:").length); klopt((await vraagAan(wie[0], "/elfjaar", { vraag: "K", keuze: 1 })).dicht, naam + ": stemmen na het sluiten"); klopt(!sleutels("ejs:").length, naam + ": een stem na het sluiten");
  const u = M().get("eju:2027"); u.elf.forEach(w => klopt(w.nr === hoort[w.v].nr, naam + ": een andere winnaar", w.v + " " + w.nr + " en " + hoort[w.v].nr)); { const b = Math.max(0, ...Object.values(deel)); klopt(b ? deel[u.speler] === b && u.door === "stemmen" : u.door === "cijfers", naam + ": de speler van het jaar", [u.speler, deel]); }
  klopt(!/deel|aantal|som/.test(JSON.stringify(u)), naam + ": aantallen in de uitslag", u); klopt((await beheer()).cijfers === u.cijfers.length && u.cijfers.length === VR.length - Object.keys(deel).length, naam + ": beheer zegt niet op hoeveel plekken de cijfers beslisten", u.cijfers);
  /* wachten: de sleutel werkt, en verder ziet niemand iets */
  for (const id of clubs.slice(0, 6)) klopt((await geheim(id, naam + ", wachten")).fase === "wacht", naam + ": wachten op de onthulling"); const s1 = (await beheer({ doe: "show" })).sleutel; klopt(/^[a-z2-9]{12}$/.test(s1) && (await beheer({ doe: "show" })).sleutel === s1, naam + ": de sleutel", s1);
  const show = await ruw("", "/elfshow", { sleutel: s1 }); klopt(show.s === 200 && show.j.elf.length === 11 && show.j.elf.filter(w => w.ster).length === 1 && show.j.kandidaten.every(q => q.k.some(k => k.nr === q.win)), naam + ": de show", show.j.fout);
  if (show.s === 200){ show.j.elf.forEach(w => { const k = hoort[w.v]; klopt(w.naam === k.naam && (k.id ? w.club && w.club.naam === TM(k.id).naam : !w.club), naam + ": een winnaar in de show", w.v); }); const zonder = JSON.stringify(show.j.kandidaten); Object.values(naamVan).forEach(nm => klopt(!zonder.includes(nm), naam + ": een clubnaam bij wie niet won", nm)); const t = JSON.stringify(show.j).replace(/"k[012]":/g, ""); klopt(!clubs.some(id => t.includes('"' + id + '"')) && !/"(stemmen|aantal|deel|som|n)":/.test(t), naam + ": een id of aantal in de show"); }
  const s2 = (await beheer({ doe: "nieuwesleutel" })).sleutel; klopt(s2 !== s1 && (await ruw("", "/elfshow", { sleutel: s1 })).s === 403 && (await ruw("", "/elfshow", { sleutel: s2 })).s === 200, naam + ": een nieuwe sleutel");
  await draaiTot(THUIS - MIN); klopt((await geheim(clubs[2], naam + ", 18 juni 15.59")).fase === "wacht", naam + ": thuis te vroeg");
  /* thuis: vanzelf, zonder dat de docent iets deed */
  await draaiTot(THUIS + MIN); let prijzen = 0, tekens = 0;
  for (const id of clubs){ const j = await vraagAan(id, "/elfjaar"); klopt(j.fase === "uitslag" && j.elf.length === 11 && j.elf.filter(w => w.jij).length === Object.values(hoort).filter(k => k.id === id).length && !("stemmen" in j), naam + ": de uitslag thuis", id); if (clubs.indexOf(id) % 7 === 0 || j.elf.some(w => w.jij)){ await vraagAan(id, "/?licht=1"); const c = (await vraagAan(id, "/?licht=1")).club; prijzen += (c.elfjaar || []).reduce((a, e) => a + e.sp.length, 0); tekens += c.spelers.filter(s => s.car && s.car.ej).length; } }
  klopt(prijzen === Object.values(hoort).filter(k => k.id && clubs.includes(k.id)).length, naam + ": de prijzen bij de clubs", prijzen); klopt(tekens >= prijzen - 2 && tekens <= 11, naam + ": het teken op de spelerskaart", tekens + " " + clubs.flatMap(id => TM(id).spelers.filter(s => s.car && s.car.ej).map(s => id + " " + s.naam + " " + s.id))); { const los = await ruw("", "/elfshow", {}); klopt(los.s === 403 && Object.keys(los.j).every(k => k === "fout" || k === "mis"), naam + ": de show thuis zonder inlog en zonder sleutel", los.s); klopt((await ruw(clubs[0], "/elfshow", {})).s === 200 && (await ruw("", "/elfshow", { sleutel: s2 })).s === 200, naam + ": de show thuis, ingelogd of met de sleutel"); }
  /* het bericht in het nieuws van de club, een keer */
  for (const id of clubs.slice(0, 12)){ await vraagAan(id, "/"); const m = Object.values(hoort).filter(k => k.id === id).map(k => k.naam), b = (TM(id).nieuws || []).filter(x => x.s === "elfjaar"); klopt(b.length <= 1 && (m.length ? !b.length || m.every(x => b[0].namen.includes(x)) : !b.length), naam + ": het bericht in het nieuws", b); }
  if (!o.kort){ await draaiTot(nl("2027-07-04T06:00")); const e2 = M().get("ej:2027"); klopt(!M().has("ejk") && e2.vragen.every(q => !q.res.length) && !Object.keys(e2.clubs).length && LG().ej.schoon, naam + ": na het schooljaar niet opgeruimd"); klopt((await vraagAan(clubs[0], "/elfjaar")).elf.length === 11, naam + ": de uitslag is weg na het schooljaar");
    /* het clubboek van het schooljaar opent, met het elftal erin. Het staat niet in het bewaarde boek */
    const w0 = Object.values(hoort).find(k => k.id && clubs.includes(k.id)); let met = 0;
    for (const id of [clubs[0], clubs[1], w0 && w0.id].filter(Boolean)){ await vraagAan(id, "/"); if (!(TM(id).geschiedenis || []).some(g => g.seizoen === 3)) continue; met++;
      for (const keer of [1, 2]){ const b = (await vraagAan(id, "/boek")).boek, waar = naam + ": het clubboek, keer " + keer; if (!klopt(b && b.elfjaar && b.elfjaar.length === 11, waar + " zonder elftal", b && b.elfjaar)) continue;
        klopt(b.elfjaar.filter(x => x.jij).length === Object.values(hoort).filter(k => k.id === id).length && b.elfjaar.filter(x => x.ster).length === 1, waar + ": eigen spelers"); klopt(!clubs.some(c => JSON.stringify(b.elfjaar).replace(/"k[012]":/g, "").includes('"' + c + '"')), waar + ": een clubnummer"); }
      klopt(!opslag["c:" + id].m.get("boek:2026-2027").elfjaar, naam + ": het elftal staat in het bewaarde boek"); }
    klopt(met >= 2, naam + ": geen clubboek open na het schooljaar", met); }
  zeg("  " + wie.length + " clubs stemden, op " + u.cijfers.length + " plekken beslisten de cijfers (" + Math.round((echt() - t) / 1000) + " s)"); return ej;
}

/* ---------- 3. alles wat er mis of anders kan gaan (36 clubs) ---------- */
const stop = async id => { klopt((await (await object("c:" + id).fetch(new Request("https://club/weg", { method: "POST", body: "{}" }))).json()).ok && !M().has("snap:" + id), "een club kan niet stoppen", id); clubs = clubs.filter(x => x !== id); };
const maakSnap = (id, fn) => { const s = M().get("snap:" + id); fn(s.selectie, s); M().set("snap:" + id, s); const tm = TM(id); fn(tm.spelers, tm); opslag["c:" + id].m.set("club", tm); levend = {}; };
/* in de bewaarde wedstrijden van een club speelt vanaf een dag iemand anders op die plek */
function hernoem(id, van, naar, vanaf, tot){ for (const [k, w] of M()) if (k.startsWith("wed:") && w.ids.includes(id) && k.slice(4) >= vanaf && k.slice(4) < (tot || "9")){ const z = w.ids.indexOf(id), c = structuredClone(w); c.sim.elf[z].forEach(s => { if (s.naam === van) s.naam = naar; }); c.sim.momenten.forEach(m => { if (m.k !== z) return; if (m.naam === van) m.naam = naar; if (m.asNaam === van) m.asNaam = naar; }); M().set(k, c); } }
const K = () => M().get("ej:2027"), alleK = ej => ej.vragen.flatMap(q => q.k.map(k => Object.assign({ v: q.v }, k))), STEMT = async (id, v, nr) => vraagAan(id, "/elfjaar", { vraag: v, keuze: nr });
async function gevallen(f){
  /* de gewone gang van zaken, om mee te vergelijken */
  terug(f); await draaiTot(nl("2027-05-29T18:00")); const gewoon = K(), g0 = JSON.stringify(gewoon.vragen), klaar = foto(), top = alleK(gewoon).sort(E.rang("x"));

  /* a. verkocht: de wedstrijden bij zijn oude club tellen mee, maar niet die van een naamgenoot daar uit een andere tijd */
  {
    terug(f); const x = top[0], A = x.id, B = clubs.find(id => LG().divs[x.div].clubs.includes(id) && !top.some(k => k.id === id)), y = M().get("snap:" + B).selectie.find(s => s.rol === x.rol), oud = M().get("snap:" + A).selectie.find(s => s.naam === x.naam);
    hernoem(A, x.naam, "Vreemde Speler", "2027-05-10"); hernoem(B, y.naam, x.naam, "2027-05-10"); const per = natellen(9e15);
    maakSnap(A, l => { l.splice(l.findIndex(s => s.naam === x.naam), 1); }); maakSnap(B, (l, o) => { l.splice(l.findIndex(s => s.naam === y.naam), 1); l.push(Object.assign({}, oud, o.spelers ? { fit: 100, fitT: nu, car: { w: 1, g: 0, a: 0, cl: [{ id: A, n: "A", t: 0 }, { id: B, n: "B", t: nl("2027-05-10T09:00") }] } } : {})); });
    const nuB = foto(); await draaiTot(nl("2027-05-29T18:00")); let k = alleK(K()).find(q => q.naam === x.naam); const wA = per[A].sp[x.naam], wB = per[B].sp[x.naam];
    klopt(k && k.id === B && k.w >= wA[0] + wB[0] && k.w <= wA[0] + wB[0] + 3 && k.g >= wA[1] + wB[1], "verkocht: de wedstrijden van zijn oude club", k ? [k.id, B, k.w, wA, wB] : "geen kandidaat");
    /* zijn kaart is niet te lezen: alleen de club van nu telt, en te weinig wedstrijden daar is dan geen kandidaat */
    terug(nuB); const p = S.Clubbaas.prototype, was = p.clubFetch; p.clubFetch = async function(q, o, u){ if (q === "/elfkaart") throw new Error("weg"); return was.call(this, q, o, u); }; await draaiTot(nl("2027-05-29T18:00")); p.clubFetch = was; klopt(K() && !alleK(K()).some(q => q.naam === x.naam), "een kaart die niet te lezen is, houdt alles tegen of telt toch mee");
    /* een tweede speler met dezelfde naam bij een andere club: alleen de club van nu, en de naam staat hoogstens een keer op het biljet */
    terug(f); const D = clubs.find(id => id !== A && id !== B); hernoem(D, M().get("snap:" + D).selectie.find(s => s.rol === x.rol).naam, x.naam, "2026"); maakSnap(D, l => { l.find(s => s.rol === x.rol).naam = x.naam; }); await draaiTot(nl("2027-05-29T18:00")); const zelfde = alleK(K()).filter(q => q.naam === x.naam), pn = natellen(nl("2027-05-29T12:30"));
    klopt(zelfde.length === 1 && zelfde[0].w === pn[zelfde[0].id].sp[x.naam][0] && pn[A].sp[x.naam] && pn[D].sp[x.naam], "twee spelers met dezelfde naam", zelfde.map(q => [q.id, q.w]));
  }
  /* b. gehuurd, een docent en legendes */
  {
    terug(f); const x = top[1], B = clubs.find(id => id !== x.id), les = top[2], sp = top.filter(q => q.v === "SP"), leg = C.LEGENDES.filter(l => l[1] === "SP").slice(0, 2);
    hernoem(les.id, les.naam, "Meneer Greidanus", "2026"); maakSnap(les.id, l => { l.find(s => s.naam === les.naam).naam = "Meneer Greidanus"; }); [0, 1].forEach(i => { hernoem(sp[i].id, sp[i].naam, leg[i][0], "2026"); maakSnap(sp[i].id, l => { l.find(s => s.naam === sp[i].naam).naam = leg[i][0]; }); });
    verander(lg => { lg.huur = [{ van: B, naar: x.id, speler: { naam: x.naam, id: x.sp }, tot: nl("2027-07-01T12:00") }]; }); maakSnap(x.id, (l, o) => { const s = l.find(q => q.naam === x.naam); if (o.spelers) s.huur = { tot: nl("2027-07-01T12:00"), van: "B" }; else { s.ht = nl("2027-07-01T12:00"); s.huur = 1; } });
    await draaiTot(OPENT + MIN); const l = alleK(K()), k = l.find(q => q.naam === x.naam); klopt(k && k.id === x.id && k.eig === B, "een gehuurde speler", k && [k.id, k.eig]); klopt(!l.some(q => q.naam === "Meneer Greidanus") && !K().vragen.some(q => q.res.some(s => s.naam === "Meneer Greidanus")), "een docent is kandidaat"); klopt(l.filter(q => C.isLegende(q.naam)).length === 1, "legendes op een plek", l.filter(q => C.isLegende(q.naam)).length);
    if (k) for (const id of [x.id, B]){ const j = await vraagAan(id, "/elfjaar"), q = j.vragen.find(y => y.v === k.v); klopt(q.k.find(y => y.nr === k.nr).jij && (await STEMT(id, k.v, k.nr)).fout, "stemmen op een speler die je verhuurt of huurt", id); }
  }
  /* c. een club stopt voor de opening: een reserve. Tijdens het stemmen: de speler blijft, zonder club, en de stem gaat weg */
  {
    terug(klaar); const x = top[0], oud = gewoon.vragen.find(q => q.v === x.v); await stop(x.id); let ej = K(); klopt(!alleK(ej).some(k => k.id === x.id) && alleK(ej).length === 44 && ej.vragen.find(q => q.v === x.v).k.some(k => oud.res.some(s => s.naam === k.naam)) && !ej.clubs[x.id] && !JSON.stringify(ej).includes('"' + x.id + '"'), "een club stopt voor de opening"); regels(ej, null, "na het stoppen", false);
    const y = alleK(ej).sort(E.rang("x"))[0], koper = clubs.find(id => id !== y.id && !alleK(ej).some(k => k.v === y.v && k.id === id)), z = alleK(ej).find(k => k.v !== y.v && k.id !== y.id && k.id !== koper);
    await jaar("36 clubs, een woelig jaar", { iedereen: 1, los: 1, midden: async (e2, stemmen) => {
      /* een club zonder tien wedstrijden, en een club die later begon */
      const laat = "laat1x"; const b = await vraagAan(laat, "/start", { naam: "Late Instappers", k1: "#204ECF", k2: "#EA9836" }); klopt(b.club, "een late club begint", b.fout); naamVan[laat] = "Late Instappers"; const lj = await geheim(laat, "late club"); klopt(lj.fase === "stemmen" && lj.mag === 0 && /29 mei/.test(lj.niet) && !lj.vragen && (await STEMT(laat, "K", 1)).fout && (await vraagAan(laat, "/?licht=1")).liga.elfjaar.mag === 0, "een club die later begon, mag stemmen", lj.niet);
      const jong = clubs.find(id => id !== y.id && id !== koper && id !== z.id); { const e = K(); e.clubs[jong].w = 9; M().set("ej:2027", e); levend = {}; delete stemmen[jong]; const m = await vraagAan(jong, "/elfjaar"); klopt(m.mag === 0 && /10 competitiewedstrijden/.test(m.niet) && (await STEMT(jong, "K", 1)).fout, "een club met te weinig wedstrijden mag stemmen", m.niet); M().delete("ejs:2027:" + jong); }
      /* gekocht tijdens het stemmen: de nieuwe eigenaar mag niet meer op hem stemmen, en zijn eerdere stem telt niet */
      await STEMT(koper, y.v, y.nr); stemmen[koper][y.v] = y.nr; maakSnap(koper, l => { l.push(Object.assign({}, l[0], { id: y.sp, naam: y.naam, car: undefined })); }); const kj = await vraagAan(koper, "/elfjaar"); klopt(!kj.mijn[y.v] && kj.vervallen.includes(y.v) && kj.vragen.find(q => q.v === y.v).k.find(k => k.nr === y.nr).jij, "gekocht tijdens het stemmen", kj.vervallen);
      /* de docent haalt een kandidaat weg: stemmen op hem vervallen en de reserve komt erin */
      const st = clubs.find(id => id !== z.id && stemmen[id] && id !== koper && id !== laat && !TM(id).spelers.some(s => s.naam === z.naam)); await STEMT(st, z.v, z.nr); stemmen[st][z.v] = z.nr; const bv = await beheer({ doe: "vervang", vraag: z.v, nr: z.nr }), q = bv.vragen.find(v => v.v === z.v); klopt(q.k.length === 4 && !q.k.some(k => k.naam === z.naam) && q.k.some(k => k.nr > 4) && q.k.every(k => k.club), "een kandidaat vervangen", q.k.map(k => k.naam));
      const sj = await vraagAan(st, "/elfjaar"); klopt(!sj.mijn[z.v] && sj.vervallen.includes(z.v) && sj.vragen.find(v => v.v === z.v).k.length === 4 && (await STEMT(st, z.v, z.nr)).weg, "de stem op een weggehaalde kandidaat", sj.vervallen); klopt((await beheer({ doe: "vervang", vraag: z.v, nr: z.nr })).fout, "twee keer weghalen"); const kz = q.res[0]; klopt(kz && (await beheer({ doe: "vervang", vraag: z.v, nr: q.k[0].nr, door: kz.naam })).vragen.find(v => v.v === z.v).k.some(k => k.naam === kz.naam), "zelf een reserve kiezen");
      /* een club stopt tijdens het stemmen */
      delete stemmen[y.id]; const voor = sleutels("ejs:").length; await stop(y.id); const e3 = K(), ky = e3.vragen.find(v => v.v === y.v).k.find(k => k.nr === y.nr); klopt(ky && ky.id === "" && !ky.weg && sleutels("ejs:").length === voor - 1 && !JSON.stringify(e3).includes('"' + y.id + '"'), "een club stopt tijdens het stemmen", ky);
      /* iedereen die mag, kiest de speler van de gestopte club: hij wint en heeft geen club meer */
      for (const id of clubs) if (stemmen[id] && id !== koper){ const r = await STEMT(id, y.v, y.nr); if (r.ok) stemmen[id][y.v] = y.nr; }
      const nieuw = await vraagAan(clubs[3], "/clubnaam", { naam: "Hernoemde Vogels" }); if (!nieuw.fout) naamVan[clubs[3]] = TM(clubs[3]).naam;
    } }); const u = M().get("eju:2027"); klopt(u.elf.find(w => w.v === y.v).nr === y.nr, "de speler van de gestopte club wint niet"); const s = await ruw(clubs[0], "/elfjaar"); klopt(s.j.elf.find(w => w.v === y.v).club === null && s.j.elf.find(w => w.v === y.v).div, "een winnaar zonder club");
    /* na de onthulling stopt de club van een andere winnaar: de speler blijft, de clubnaam gaat eraf */
    const w = u.elf.map(q => alleK(K()).find(k => k.v === q.v && k.nr === q.nr)).find(k => k.id && k.id !== clubs[0]), nm = naamVan[w.id]; await stop(w.id); const n2 = await ruw(clubs[0], "/elfjaar"); klopt(n2.j.elf.find(q => q.v === w.v).naam === w.naam && !JSON.stringify(n2.j).includes(nm), "een club stopt na de onthulling", nm);
  }
  /* d. uit en aan, en verzetten */
  {
    terug(klaar); klopt((await beheer({ doe: "zet", wat: "peil", t: nl("2027-06-01T12:00") })).fout, "de peildatum verzetten na het tellen"); for (const [wat, t] of [["open", "2027-05-29T19:00"], ["open", "2027-06-12T08:00"], ["dicht", "2027-06-02T12:00"], ["dicht", "2027-06-15T12:00"], ["les", "2027-06-10T08:00"], ["thuis", "2027-06-13T16:00"], ["thuis", "2027-07-10T16:00"], ["dicht", "2027-06-11T23:30"], ["iets", "2027-06-11T12:00"], ["open", "2027-01-11T12:00"]]) klopt((await beheer({ doe: "zet", wat, t: nl(t) })).fout, "een tijd die niet kan", wat + " " + t);
    let b = await beheer({ doe: "week", n: 1 }); klopt(b.ok && klok(b.tijd.open) === "2027-06-09 08:00" && klok(b.tijd.dicht) === "2027-06-18 16:00" && klok(b.tijd.thuis) === "2027-06-25 16:00" && klok(b.tijd.peil) === "2027-05-29 12:30" && b.eigen, "een week later", b.fout || Object.values(b.tijd || {}).map(klok)); klopt((await beheer({ doe: "week", n: 1 })).ok && (await beheer({ doe: "week", n: 1 })).fout, "tot na de laatste schooldag"); b = await beheer({ doe: "schema" }); klopt(b.ok && klok(b.tijd.open) === "2027-06-02 08:00" && !b.eigen, "terug naar het schema", b.fout);
    klopt((await beheer({ doe: "week", n: -1 })).fout, "een week eerder kan niet meer als de opening dan voorbij is"); await beheer({ doe: "zet", wat: "dicht", t: nl("2027-06-10T12:00") }); await draaiTot(OPENT + MIN); const id = clubs[0], nr = (await vraagAan(id, "/elfjaar")).vragen[0].k.find(k => !k.jij).nr; await STEMT(id, "K", nr); klopt((await beheer({ doe: "zet", wat: "open", t: nl("2027-06-04T12:00") })).fout, "de opening verzetten als hij al geweest is");
    klopt((await beheer({ doe: "uit" })).uit && (await geheim(id, "uit")).fase === "" && (await STEMT(id, "K", nr)).fout && !(await vraagAan(id, "/?licht=1")).liga.elfjaar, "uitgezet is er nog iets te zien"); await draaiTot(nl("2027-06-10T13:00")); klopt(!LG().ej.geteld && sleutels("ejs:").length === 1, "uitgezet wordt er toch geteld");
    /* de stembus was maar een minuut open: weer aan geeft een week om te stemmen, met de oude stem erbij. Daarna, na een week open, telt hij gewoon verder */
    b = await beheer({ doe: "aan" }); klopt(!b.uit && b.verzet === 1 && klok(b.tijd.dicht) === "2027-06-17 12:00" && klok(b.tijd.les) === "2027-06-21 08:00" && klok(b.tijd.thuis) === "2027-06-25 16:00" && b.stap === "open", "weer aan na een minuut stemmen", [b.verzet, b.stap, ...Object.values(b.tijd || {}).map(klok)]); await draaiTot(nl("2027-06-10T13:05")); klopt(!LG().ej.geteld && (await vraagAan(id, "/elfjaar")).mijn.K === nr, "weer aan: meteen geteld, of de stem is weg");
    await draaiTot(nl("2027-06-16T12:00")); await beheer({ doe: "uit" }); await draaiTot(nl("2027-06-17T13:00")); b = await beheer({ doe: "aan" }); klopt(!b.uit && !b.verzet, "weer aan na dagen stemmen schuift door", b.verzet); await draaiTot(nl("2027-06-17T13:05")); klopt(LG().ej.geteld && M().has("eju:2027") && !sleutels("ejs:").length, "weer aan: tellen na het sluitmoment"); klopt((await beheer({ doe: "zet", wat: "dicht", t: nl("2027-06-18T07:30") })).fout, "de stembus weer open na het tellen");
    /* thuis eerder: dan is de show ook voor iedereen */
    klopt((await beheer({ doe: "zet", wat: "thuis", t: nl("2027-06-24T16:00") })).ok, "thuis een dag eerder"); await draaiTot(nl("2027-06-24T16:01")); klopt((await vraagAan(id, "/elfjaar")).fase === "uitslag", "de verzette onthulling thuis");
    terug(klaar); await draaiTot(OPENT + MIN); await STEMT(id, "K", nr); await beheer({ doe: "uit" }); await draaiTot(OPENT + 31 * DAG); klopt(!sleutels("ejs:").length && !LG().ej.geteld, "na dertig dagen uit staan er nog stemmen", sleutels("ejs:").length);
    /* uit voor de opening, of zelfs voor de cijfers, en pas na het sluiten weer aan: eerst een echte stemming, en de uitslag gaat niet meteen open */
    for (const [uitOp, aanOp, dicht, thuis] of [["2027-05-27T10:00", "2027-06-14T10:00", "2027-06-18 16:00", "2027-06-25 16:00"], ["2027-06-01T10:00", "2027-06-21T10:00", "2027-06-25 16:00", "2027-07-02 16:00"]]){
      terug(f); const w = "uit op " + uitOp + ", aan op " + aanOp; await draaiTot(nl(uitOp)); await beheer({ doe: "uit" }); await draaiTot(nl(aanOp)); klopt(!(b = await beheer()).vast.dicht && !b.vast.open, w + ": de tijden liggen vast terwijl het uit staat", b.vast); b = await beheer({ doe: "aan" }); klopt(!b.fout && b.verzet > 0 && klok(b.tijd.dicht) === dicht && klok(b.tijd.thuis) === thuis, w, [b.fout, b.verzet, ...Object.values(b.tijd || {}).map(klok)]);
      await draaiTot(nl(aanOp) + UUR); klopt((await geheim(id, w)).fase === "stemmen" && !LG().ej.geteld, w + ": geen stemming"); }
    /* te laat in het jaar: het blijft uit, tot de docent zelf een korter schema maakt */
    terug(f); await beheer({ doe: "uit" }); await draaiTot(nl("2027-06-28T10:00")); b = await beheer({ doe: "aan" }); klopt(/te weinig tijd/.test(b.fout) && (await beheer()).uit === 1 && (await geheim(id, "te laat aan")).fase === "", "eind juni weer aan zonder tijd", b.fout);
    for (const [wat, t] of [["thuis", "2027-07-02T16:00"], ["les", "2027-07-02T09:00"], ["dicht", "2027-07-01T16:00"]]) klopt((b = await beheer({ doe: "zet", wat, t: nl(t) })).ok, "een tijd goedzetten terwijl het uit staat", wat + " " + b.fout); b = await beheer({ doe: "aan" }); klopt(b.ok && !b.verzet && klok(b.tijd.dicht) === "2027-07-01 16:00", "aan met een eigen kort schema", [b.fout, b.verzet]); await draaiTot(nl("2027-06-28T11:00")); klopt((await vraagAan(id, "/elfjaar")).fase === "stemmen", "geen stemming met een eigen kort schema");
    /* geteld, uit voor de lessen, en pas na 18 juni weer aan: eerst weer in de les. Was hij al onthuld, dan blijft hij onthuld */
    terug(klaar); await draaiTot(DICHT + MIN); await beheer({ doe: "uit" }); await draaiTot(nl("2027-06-21T10:00")); b = await beheer({ doe: "aan" }); klopt(b.stap === "geteld" && b.verzet === 1 && klok(b.tijd.thuis) === "2027-06-25 16:00" && (await vraagAan(id, "/elfjaar")).fase === "wacht", "weer aan na het tellen: meteen onthuld", [b.stap, b.verzet]); await draaiTot(nl("2027-06-25T16:01")); await beheer({ doe: "uit" }); await draaiTot(nl("2027-06-28T10:00")); b = await beheer({ doe: "aan" }); klopt(b.stap === "onthuld" && !b.verzet && b.vast.thuis && (await vraagAan(id, "/elfjaar")).fase === "uitslag", "al onthuld, uit en weer aan", [b.stap, b.verzet]);
    /* update 2.4 zelf uit en aan, via dezelfde weg als Beheer */
    const upd = async o => { const r = await (await object("liga").fetch(new Request("https://liga/liga/beheer-inst", { method: "POST", body: JSON.stringify({ update: Object.assign({ id: "2.4" }, o) }) }))).json(); klopt(r.ok, "update 2.4 zetten", r.fout); };
    terug(klaar); await draaiTot(OPENT + MIN); await STEMT(id, "K", nr); await upd({ uit: 1 }); klopt((await geheim(id, "2.4 uit")).fase === "" && (await beheer()).update === 0, "2.4 uit tijdens het stemmen"); await draaiTot(OPENT + 29 * DAG); klopt(sleutels("ejs:").length === 1, "2.4 uit: de stemmen zijn te vroeg weg"); await draaiTot(OPENT + 31 * DAG); klopt(!sleutels("ejs:").length && !LG().ej.geteld, "2.4 uit: na dertig dagen staan er nog stemmen", sleutels("ejs:").length);
    terug(klaar); await draaiTot(DICHT - UUR); await STEMT(id, "K", nr); await upd({ uit: 1 }); await draaiTot(nl("2027-07-04T01:00")); klopt(!sleutels("ejs:").length, "2.4 uit: na het schooljaar staan er nog stemmen");
    terug(klaar); await draaiTot(OPENT + MIN); await STEMT(id, "K", nr); await upd({ uit: 1 }); await draaiTot(nl("2027-06-14T10:00")); await upd({ aan: 1 }); b = await beheer(); klopt(b.stap === "open" && klok(b.tijd.dicht) === "2027-06-18 16:00" && sleutels("ejs:").length === 1 && beheerMeld.some(t => /doorgeschoven/.test(t)), "2.4 weer aan na het sluiten: meteen geteld", [b.stap, klok(b.tijd.dicht)]);
    terug(klaar); await upd({ uit: 1 }); await draaiTot(nl("2027-06-29T10:00")); await upd({ aan: 1 }); b = await beheer(); klopt(b.uit === 1 && !LG().ej.geteld && beheerMeld.some(t => /blijft uit/.test(t)), "2.4 te laat weer aan", [b.uit, b.stap]);
    /* update 2.4 op een latere dag: alles schuift mee, en Beheer toont wat er echt gebeurt */
    terug(f); await upd({ t: nl("2027-06-12T09:00") }); b = await beheer(); klopt(b.week === 2 && klok(b.tijd.peil) === "2027-06-12 09:00" && klok(b.tijd.open) === "2027-06-16 08:00" && klok(b.tijd.dicht) === "2027-06-25 16:00" && klok(b.tijd.thuis) === "2027-07-02 16:00", "2.4 later: de tijden in Beheer", [b.week, ...Object.values(b.tijd).map(klok)]); await draaiTot(nl("2027-06-16T08:01")); klopt((await geheim(id, "2.4 later")).fase === "stemmen", "2.4 later: geen stemming"); await STEMT(id, "K", 1);
    klopt((await beheer({ doe: "zet", wat: "dicht", t: nl("2027-06-24T16:00") })).ok && klok((await beheer()).tijd.dicht) === "2027-06-24 16:00" && klok((await beheer()).tijd.thuis) === "2027-07-02 16:00", "2.4 later: daarna zelf verzetten"); await draaiTot(nl("2027-06-24T16:01")); klopt(LG().ej.geteld, "2.4 later: niet geteld");
    terug(f); await upd({ t: nl("2027-06-20T09:00") }); b = await beheer(); klopt(b.laat === 1, "2.4 veel te laat", [b.laat, b.week]); await draaiTot(nl("2027-07-03T10:00")); klopt((await geheim(id, "2.4 te laat")).fase === "" && !(LG().ej || {}).geteld, "2.4 veel te laat: toch een verkiezing");
    /* een club stopt terwijl het na de opening even uit staat: zijn speler blijft gewoon kandidaat */
    terug(klaar); await draaiTot(OPENT + DAG); const y0 = top.find(k => k.id !== id), st0 = clubs.find(c => c !== y0.id && !TM(c).spelers.some(s => s.naam === y0.naam)); await STEMT(st0, y0.v, y0.nr); await beheer({ doe: "uit" }); await stop(y0.id); await beheer({ doe: "aan" }); { const j = await vraagAan(st0, "/elfjaar"); klopt(j.mijn[y0.v] === y0.nr && !j.vervallen.length && K().vragen.find(q => q.v === y0.v).k.some(k => k.nr === y0.nr && !k.weg), "een club stopt terwijl het even uit staat", [j.mijn, j.vervallen]); }
    /* een naamgenoot van een kandidaat bij een andere club: die club mag gewoon op de kandidaat stemmen, en de stem telt */
    terug(klaar); { const k = top[0], c = clubs.find(q => q !== k.id && !TM(q).spelers.some(s => s.naam === k.naam)); maakSnap(c, l => { l.find(s => s.id !== k.sp).naam = k.naam; }); await draaiTot(OPENT + MIN); const j = await vraagAan(c, "/elfjaar"), q = j.vragen.find(v => v.v === k.v).k.find(v => v.nr === k.nr), r = await STEMT(c, k.v, k.nr); klopt(!q.jij && r.ok && r.mijn[k.v] === k.nr && (await vraagAan(c, "/elfjaar")).mijn[k.v] === k.nr, "een naamgenoot telt als je eigen speler", [q.jij, r]); }
    clubs = klaar.clubs.slice();
    /* de peildatum een week eerder, voor er geteld is. En update 2.4 uit: dan is er niets */
    terug(f); klopt((await beheer({ doe: "week", n: -1 })).fout, "een peildatum in het verleden"); terug(f); verander(lg => { lg.inst = { updates: { "2.4": { uit: 1 } } }; }); C.zetUpdates({ "2.4": { uit: 1 } }); await draaiTot(DICHT + DAG); klopt(!LG().ej && (await geheim(id, "zonder 2.4")).fase === "", "zonder update 2.4 is er toch een verkiezing"); C.zetUpdates({});
  }
  /* e. de server valt steeds uit: bij het schrijven, en hij vergeet daarna alles. De uitslag is dezelfde als zonder uitval */
  {
    const doe = async (stuk) => { terug(f); const r = C.rng(stuk), stem = C.rng(7); let k = 0; if (stuk) kapot = () => { if (LG() && nu > nl("2027-05-29T12:30") && r() < 0.2){ k++; throw new Error("uitval"); } };
      const door = async t => { for (;;){ const w = Math.min(...Object.values(opslag).map(o => o.wek() == null ? Infinity : o.wek())); if (w > t) break; try { await draaiTot(Math.min(t, w + 100)); } catch (e){ if (!/uitval/.test(e.message)) throw e; levend = {}; const a = kapot; kapot = null; if (opslag.liga.wek() == null) await opslag.liga.setAlarm(nu + 1000); kapot = a; } if (stuk && r() < 0.1) levend = {}; } nu = Math.max(nu, t); };
      await door(OPENT + MIN); const a = kapot; kapot = null; levend = {}; if (!K()) return [k]; const e = JSON.stringify(K().vragen); for (const id of clubs.slice(0, 24)) for (const q of (await vraagAan(id, "/elfjaar")).vragen){ const l = q.k.filter(y => !y.jij).sort((x, y) => x.nr - y.nr); await STEMT(id, q.v, l[Math.floor(stem() * stem() * l.length)].nr); } kapot = a; levend = {}; await door(DICHT + UUR); kapot = null; levend = {}; const u = M().get("eju:2027") || {}; return [k, e, JSON.stringify([u.elf, u.speler, u.door]), sleutels("ejs:").length, sleutels("ejt:").length]; };
    const goed = await doe(0); klopt(goed[1] === g0, "de kandidaten hangen van iets anders af"); for (const z of [11, 12, 13, 14]){ const x = await doe(z); klopt(x[0] > 3 && x[1] === goed[1] && x[2] === goed[2] && x[3] === 0 && x[4] === 0, "na uitval een andere uitslag", [z, x[0], x[1] === goed[1], x[2] === goed[2], x[3], x[4]]); } while (logboek.length && logboek.some(l => /uitval/.test(l))) logboek.splice(logboek.findIndex(l => /uitval/.test(l)), 1);
  }
  /* f. de server is te laat. Geen wekker van 28 mei tot 5 juni: de docent krijgt een melding, en de kandidaten zijn dezelfde: wedstrijden na de peildatum tellen niet */
  {
    const slaapt = async t => { Object.values(opslag).forEach(o => o.wis()); levend = {}; nu = t; }; terug(f); await draaiTot(nl("2027-05-29T12:10")); await slaapt(nl("2027-06-05T18:00")); const j = await vraagAan(clubs[0], "/elfjaar"); klopt(j.fase === "" && opslag.liga.wek() != null, "te laat: er is al iets te zien, of de wekker staat niet", j.fase); await draaiTot(nl("2027-06-05T19:00")); klopt(K() && beheerMeld.some(t => /Elftal van het jaar is open/.test(t)), "te laat: geen kandidaten of geen melding", beheerMeld); klopt((await vraagAan(clubs[0], "/elfjaar")).fase === "stemmen", "te laat: daarna gewoon stemmen"); if (K()) klopt(JSON.stringify(K().vragen) === g0, "te laat: andere kandidaten");
    /* geen wekker vanaf 11 juni 12.00 uur: het eerste bezoek telt, en stemmen kan niet meer. Het antwoord ervoor en erna is gelijk */
    const id = clubs[1], nr = (await vraagAan(id, "/elfjaar")).vragen[0].k.find(k => !k.jij).nr; await STEMT(id, "K", nr); await draaiTot(DICHT - 4 * UUR); await slaapt(DICHT + 2 * UUR); klopt((await STEMT(id, "K", nr)).dicht, "te laat: stemmen na het sluiten"); const v = JSON.stringify(await geheim(id, "te laat")); klopt(LG().ej.geteld && !sleutels("ejs:").length, "te laat: het eerste bezoek telt niet"); klopt(JSON.stringify(await vraagAan(id, "/elfjaar")) === v, "aan het antwoord is te zien dat er geteld is");
    /* zes mensen tegelijk op het sluitmoment: een keer tellen */
    terug(klaar); await draaiTot(OPENT + MIN); await STEMT(id, "K", nr); await slaapt(DICHT + 1000); await Promise.all(clubs.slice(0, 6).map(c => vraagAan(c, "/elfjaar"))); klopt(LG().ej.geteld && LG().ej.v === 2, "twee keer geteld", LG().ej);
    /* pas na de onthulling weer wakker */
    terug(klaar); await draaiTot(OPENT + MIN); await STEMT(id, "K", nr); await slaapt(THUIS + DAG); klopt((await vraagAan(id, "/elfjaar")).elf.length === 11, "wakker na de onthulling"); klopt(!sleutels("ejs:").length, "wakker na de onthulling: nog stemmen");
  }
  zeg("  alle bijzondere gevallen nagespeeld (" + Math.round((echt() - T0) / 1000) + " s)");
}
/* de gegevens om de pagina mee te bouwen: { stemmen, wacht, uitslag }, elk met wat POST /api/clubbaas/test/elfjaar verwacht */
async function proef(f, pad){ const uit = {}, pak = () => ({ zet: Object.fromEntries([...M()].filter(([k]) => /^(ej|snap:)/.test(k))), ej: LG().ej, clubs }); terug(f); await draaiTot(OPENT + MIN); uit.stemmen = pak(); const r = C.rng(3); for (const id of clubs) for (const q of (await vraagAan(id, "/elfjaar")).vragen){ const l = q.k.filter(k => !k.jij); await STEMT(id, q.v, l[Math.floor(r() * l.length)].nr); } await draaiTot(DICHT + MIN); await beheer({ doe: "show" }); uit.geteld = pak(); writeFileSync(pad, JSON.stringify(uit)); zeg("gegevens voor de pagina: " + pad); }

const dump = waarde("--jaar", "");
if (dump){ uitDump(dump); await jaar("opgeslagen jaar, " + clubs.length + " clubs", { los: 1 }); }
else for (const N of waarde("--clubs", "") ? [+waarde("--clubs")] : [20, 36, 95]){ await schooljaar(N); const f = foto(); await jaar(N + " clubs", { kort: N === 95 }); if (N === 36){ await gevallen(f); if (waarde("--proef", "")) await proef(f, waarde("--proef", "")); } }

if (logboek.length) zeg("De server meldde:\n  " + [...new Set(logboek)].slice(0, 12).join("\n  "));
zeg((mis ? "Elftal van het jaar: " + mis + " van " : "Elftal van het jaar: alles klopt (") + n + (mis ? " controles fout" : " controles, " + Math.round((echt() - T0) / 1000) + " s)")); process.exit(mis ? 1 : 0);
