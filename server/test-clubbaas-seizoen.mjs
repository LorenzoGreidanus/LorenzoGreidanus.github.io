/* Test voor Clubbaas, zonder server: een heel seizoen versneld, met de echte klasse uit clubbaas.js, een nagebootste opslag,
   een nagebootste wekker en een eigen klok.

     node server/test-clubbaas-seizoen.mjs                      een seizoen met een vereenvoudigde motor (ongeveer een minuut)
     node server/test-clubbaas-seizoen.mjs --motor              met de echte voetbalmotor (een paar minuten)
     node server/test-clubbaas-seizoen.mjs --tot=2026-12-20     eerder stoppen
     node server/test-clubbaas-seizoen.mjs --tot=2027-07-06     het hele schooljaar (een kwartier): ook de tussenstappen en het clubboek van 2.4
     node server/test-clubbaas-seizoen.mjs --zaad=7             andere keuzes van de leerlingen
     node server/test-clubbaas-seizoen.mjs --server=C:/pad/server/clubbaas.js      een andere (oude) versie van de server
     node server/test-clubbaas-seizoen.mjs --volg="Naam"        elke wissel van club van een speler laten zien
     node server/test-clubbaas-seizoen.mjs --clubs=45         een ander aantal clubs bij de start (29 is gewoon); met 27 of 45 is seizoen 1 eerder dan 20 februari klaar
     node server/test-clubbaas-seizoen.mjs --laat=2027-02-01   een leerling die pas dan instapt
     node server/test-clubbaas-seizoen.mjs --vertrek=2027-01-16   een club die dan stopt en een die een andere naam krijgt
     node server/test-clubbaas-seizoen.mjs --geheugen=uit   zonder het geheugen van de liga (snel 4); gewoon kijkt elke test bij elk gebruik of het klopt, met --geheugen=vlug niet
     node server/test-clubbaas-seizoen.mjs --afdruk=C:/pad/a.txt   van elk antwoord een regel, om twee keer draaien te vergelijken (test-clubbaas-geheugen.mjs).
                                                                met --zonderwed zonder de wedstrijd bij een beker: die bewaart de server pas sinds v803
     node server/test-clubbaas-seizoen.mjs --hype=C:/pad      de gegevens van de shows op weg naar seizoen 2 als json bewaren, om de pagina mee te bekijken
     node server/test-clubbaas-seizoen.mjs --streng             ook bekende fouten geven code 1

   Er doen 31 clubs mee: 29 bij de start op 30 november 2026 en twee die op 9 december instappen, zodat de liga zelf speeldagen moet
   bijplannen (net als in het echt). De test springt van wekker naar wekker. Rond elk speelmoment komen er leerlingen langs:
   90, 30 en 5 seconden ervoor en 30 seconden erna. Op 15 december 2026 verdween zo de ronde van 12.00 uur. Een deel van de clubs
   koopt, verkoopt, biedt, traint, beantwoordt vragen en verandert de opstelling, via dezelfde routes als de pagina (behandel).
   Elke nacht vergeet de server zijn geheugen, zodat alles echt uit de opslag moet komen.

   Wat klopt er na elk moment: het moment is precies een keer gespeeld en op tijd, de wekker staat nooit later dan het volgende
   moment, punten = 3 keer winst plus gelijk, doelpunten voor en tegen in balans, niemand speelt bij twee clubs, elke club heeft
   minstens elf spelers en geen negatieve munten. Aan het eind: elk paar speelde een keer thuis en een keer uit, de divisies zijn na
   promotie en degradatie even groot en de opslag blijft klein.

   De test maakt geen verbinding met internet. Sluit af met code 1 als er iets niet klopt. */
import { register, createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { serialize } from "node:v8";
import path from "node:path";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

const arg = process.argv.slice(2), heeft = x => arg.indexOf(x) >= 0;
const waarde = (x, d) => { const a = arg.filter(y => y.startsWith(x + "="))[0]; return a ? a.slice(x.length + 1) : d; };
const ECHT = heeft("--motor"), ZAAD = +waarde("--zaad", 1);
const SERVER = path.resolve(waarde("--server", fileURLToPath(new URL("./clubbaas.js", import.meta.url))));
const START = Date.UTC(2026, 10, 30, 7), EIND = Date.parse(waarde("--tot", "2027-03-05") + "T22:00:00Z");
const MIN = 60000, UUR = 60 * MIN, DAG = 24 * UUR;

/* ---------- toeval met een vast zaad, een eigen klok en geen internet ---------- */
function reeks(z){ let s = z >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const echtNu = Date.now.bind(Date), begonnen = echtNu();
let nu = START;
Date.now = () => nu;
Math.random = reeks(ZAAD * 7919);
{ const r = reeks(ZAAD * 104729); Object.defineProperty(crypto, "getRandomValues", { configurable: true, value: a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i++) b[i] = Math.floor(r() * 256); return a; } }); }
let pushes = 0, buiten = 0;
globalThis.fetch = async u => { if (/^https:\/\/fcm\.googleapis\.com\//.test(String(u && u.url || u))){ pushes++; pushKijken(); return new Response(null, { status: 201 }); } buiten++; return new Response("", { status: 404 }); };

/* ---------- de fouten ---------- */
const fouten = new Map(), bekend = new Map(); let controles = 0;
const klok = t => { const d = new Date(t + (C ? C.verschil(t) : 0)); return d.toISOString().slice(0, 10) + " " + d.toISOString().slice(11, 19); };
const klopt = (ok, soort, tekst) => { controles++; if (!ok){ const f = fouten.get(soort) || { n: 0, eerst: klok(nu) + "  " + tekst }; f.n++; fouten.set(soort, f); if (f.n === 1) console.log("  FOUT  " + soort + ": " + f.eerst); } return ok; };
/* een fout die al gemeld is en nog niet hersteld: wel laten zien, geen code 1 (behalve met --streng) */
const weten = (ok, soort, tekst) => { controles++; if (!ok && !bekend.has(soort)) bekend.set(soort, klok(nu) + "  " + tekst); return ok; };
/* wat de server zelf naar de console schrijft: een fout is een fout, een waarschuwing "mislukt" ook */
const zeg = console.log.bind(console), logboek = new Map();
const vang = (soort, a) => { const t = a.map(x => typeof x === "string" ? x : String(x)).join(" ").split("\n")[0].slice(0, 200), k = soort + ": " + t.replace(/\d+/g, "#").slice(0, 110); logboek.set(k, (logboek.get(k) || 0) + 1);
  if (soort === "fout" || /mislukt|niet gemeld|niet opgehaald|niet bereikt/.test(t)) klopt(false, "melding van de server", t); };
console.error = (...a) => vang("fout", a);
console.warn = (...a) => vang("waarschuwing", a);

/* ---------- de server laden; standaard met een vereenvoudigde motor ---------- */
/* De vereenvoudigde motor geeft dezelfde vorm terug als CBMOTOR.wedstrijd: doelpunten naar sterkte, met wissels en kaarten erbij. */
const NEPMOTOR = `
function rng(z){ let s = z >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function wedstrijd(inv){
  const r = rng(inv.zaad), kr = inv.elf.map(l => l.reduce((a, s) => a + s.kw * (0.7 + 0.3 * s.fit / 100) * s.pf, 0) / 11), score = [0, 0], schoten = [0, 0], opDoel = [0, 0], xg = [0, 0], moms = [];
  const man = inv.elf.map(l => l.map(s => s.naam));
  const schot = (m, k) => {
    const kans = 0.05 + r() * 0.17, sp = 1 + Math.floor(r() * 10), as = 1 + Math.floor(r() * 10), raak = r() < kans * Math.pow(kr[k] / kr[1 - k], 3), op = raak || r() < 0.3; schoten[k]++; xg[k] += kans; if (op) opDoel[k]++; if (raak) score[k]++;
    moms.push({ m, s: raak ? "goal" : op ? "redding" : "naast", k, sp, as: raak && as !== sp ? as : -1, naam: man[k][sp], asNaam: raak && as !== sp ? man[k][as] : "", sh: "", xg: Math.round(kans * 100) / 100, groot: 0, blok: 0, vT: m * 5.5, pad: [[60, 50], [80, 45], [100, 50]], stand: score.slice() });
  };
  const speel = (van, tot) => { for (let m = van; m <= tot; m++){
    if (r() < 0.23) schot(m, r() < 0.5 ? 0 : 1);
    if (m === 62) [0, 1].forEach(k => { const bi = (inv.bank[k] || []).findIndex(b => b.pos !== "KEE"); if (bi >= 0){ moms.push({ m, s: "wissel", k, sp: 7, bi, in: inv.bank[k][bi].naam, uit: man[k][7], vT: m * 5.5 }); man[k][7] = inv.bank[k][bi].naam; } });
    if (r() < 0.02){ const k = r() < 0.5 ? 0 : 1, sp = 1 + Math.floor(r() * 6); moms.push({ m, s: r() < 0.06 ? "rood" : "geel", k, sp, naam: man[k][sp], vT: m * 5.5 }); }
  } };
  speel(1, 90); let verlengd = false; if (inv.verlenging && score[0] === score[1]){ verlengd = true; speel(91, 120); }
  return { MO: { score, schoten, opDoel, xg, eindFit: inv.elf.map(l => l.map(s => Math.max(20, s.fit - 25))) }, momenten: moms, bezit: [50, 50], verlengd };
}
export default { wedstrijd, VERSIE: 10, OUDSTE: 4, MOETEMPO: { rustig: 0.85, normaal: 1, snel: 1.35 } };`;
register("data:text/javascript," + encodeURIComponent(`const NEP = ${JSON.stringify("data:text/javascript," + encodeURIComponent(NEPMOTOR))}, ECHT = ${ECHT};
export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  if (!ECHT && /clubbaas-motor\\.js$/.test(s)) return { url: NEP, shortCircuit: true };
  return n(s, c); }`), import.meta.url);
var C = createRequire(pathToFileURL(SERVER))("../leermiddelen/clubbaas-data.js");
const S = await import(pathToFileURL(SERVER).href), R = C.REGELS;
if (S.GEHEUGEN){ S.GEHEUGEN.aan = waarde("--geheugen", "") !== "uit"; S.GEHEUGEN.controle = waarde("--geheugen", "") !== "vlug"; }
/* met --zonderwed (de Kerstbeker met de oude code) telt de tekst van de openingskrant niet mee: die is in februari 2027 bewust veranderd */
const OPENING = process.argv.includes("--zonderwed") ? (k, v) => k === "krant" && Array.isArray(v) ? v.map(a => a.soort + a.ronde) : v && v.soort === "opening" ? { soort: v.soort } : v : null;   /* de zinnen in de krant mogen veranderen (v823), welke artikelen er staan niet */
const AFDRUK = waarde("--afdruk", ""), regels = [], ZONDERWED = process.argv.includes("--zonderwed") ? /(?<="seizoen":\d+),"wed":\{[^{}]*\}|(?<="cadeau":)(?:null|\{[^{}]*"dag":"2027-01-04"[^{}]*\})/g : /(?!)/;

/* ---------- opslag en objecten, zoals Cloudflare ze geeft ---------- */
function maakOpslag(){
  const m = new Map(); let alarm = null;
  return { m, wek: () => alarm, wis: () => { alarm = null; },
    get: async k => { if (!Array.isArray(k)) return structuredClone(m.get(k)); const u = new Map(); k.forEach(x => { if (m.has(x)) u.set(x, structuredClone(m.get(x))); }); return u; },
    put: async (k, v) => { if (k && typeof k === "object") Object.keys(k).forEach(x => m.set(x, structuredClone(k[x]))); else { if (v === undefined) throw new Error("put zonder waarde: " + k); m.set(k, structuredClone(v)); } },
    delete: async k => Array.isArray(k) ? k.filter(x => m.delete(x)).length : m.delete(k),
    deleteAll: async () => m.clear(),
    list: async o => { o = o || {}; let l = [...m.keys()].filter(k => (!o.prefix || k.startsWith(o.prefix)) && (!o.startAfter || k > o.startAfter) && (!o.start || k >= o.start)).sort(); if (o.reverse) l.reverse(); if (o.limit) l = l.slice(0, o.limit); return new Map(l.map(k => [k, structuredClone(m.get(k))])); },
  /* net als in het echt: gaat er iets mis, dan draait alles terug */
  transaction: async f => { const oud = new Map(m), a0 = alarm; try { return await f(); } catch (e){ m.clear(); oud.forEach((v, k) => m.set(k, v)); alarm = a0; throw e; } },
    getAlarm: async () => alarm, setAlarm: async t => { alarm = +t; }, deleteAlarm: async () => { alarm = null; } };
}
const opslag = {}, levend = {};
/* de vragenbank voor de test: veertig vragen per vak, het goede antwoord heet altijd "goed" */
const BANK = JSON.stringify({ rijen: Array.from({ length: 40 }, (_, i) => ["Wat hoort bij " + i + "?", ["goed", "fout a", "fout b", "fout c"], 0, "Uitleg " + i, "t" + i % 3, 1 + i % 4, ""]), delen: { t0: "deel een", t1: "deel twee", t2: "deel drie" } });
const env = { ASSETS: { fetch: async q => new Response(/\/stad-vragen\/[a-z]+\.json$/.test(q.url) && !/waarom-/.test(q.url) ? BANK : "{}", { status: 200 }) },
  CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: (u, i) => object(x).fetch(u instanceof Request ? u : new Request(u, i)) }) } };
function object(x){ if (!opslag[x]) opslag[x] = maakOpslag(); return levend[x] || (levend[x] = new S.Clubbaas({ storage: opslag[x], getWebSockets: () => [], waitUntil: () => {} }, env)); }
{ const b = b => Buffer.from(b).toString("base64url"), k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), j = await crypto.subtle.exportKey("jwk", k.privateKey), o = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  env.PUSH_SLEUTEL = j.d + "." + j.x + "." + j.y; var PUSHSLEUTEL = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]).toString("base64url"); var ABONNEMENT = { endpoint: "https://fcm.googleapis.com/test/", keys: { p256dh: b(await crypto.subtle.exportKey("raw", o.publicKey)), auth: b(new Uint8Array(16)) } }; }

const hulp = id => ({ id, school: "ja", lokaal: false, magDoor: async () => true });
let verzoeken = 0;
/* --volg="Naam": na elk verzoek kijken bij welke clubs deze speler staat, om een dubbele speler terug te zoeken */
const VOLG = waarde("--volg", ""); let volgWas = "";
function volg(bij){
  const lg = LG(); if (!lg) return;
  const w = clubs.filter(id => TM(id)).map(id => [id, TM(id).spelers.filter(s => s.naam === VOLG)[0]]).filter(x => x[1]).map(x => x[0] + (x[1].huur ? " (huur tot " + klok(x[1].huur.tot) + ")" : "")).concat((lg.huur || []).filter(h => h.speler.naam === VOLG).map(h => "huurlijst " + h.van + " aan " + h.naar + " tot " + klok(h.tot)));
  const x = w.join(", ") + "; naam van " + ((opslag.liga.m.get("eig") || {})[VOLG] || "niemand");
  if (x !== volgWas){ volgWas = x; console.log("    " + klok(nu) + "  " + x + "   na " + bij); }
}
async function vraagAan(id, pad, body){
  verzoeken++;
  const url = new URL("https://test.invalid/api/clubbaas" + pad);
  const r = await S.behandel(new Request(url, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, url, hulp(id)), j = await r.json();
  if (VOLG) volg(id + " " + pad + (body ? " " + JSON.stringify(body).slice(0, 160) : ""));
  if (AFDRUK) regels.push(klok(nu) + " " + id + " " + pad + " " + createHash("md5").update(JSON.stringify(j, OPENING).replace(PUSHSLEUTEL, "").replace(ZONDERWED, "")).digest("hex"));   /* de sleutel voor meldingen is elke keer anders */
  { /* (snel 8) een club-id is het account van een leerling: in een antwoord mag alleen je eigen staan. k0, k1 en k2 zijn ook namen van velden (kleuren, groei) */
    const t = JSON.stringify(j).replace(/"k[012]":/g, ""), x = [...t.matchAll(/(?<![\w.-])(k\d+|later\d|laat1)(?![\w.-])/g)].filter(m => m[1] !== id);
    klopt(!x.length, "het id van een ander in een antwoord", pad + " aan " + id + ": " + x.slice(0, 2).map(m => t.slice(Math.max(0, m.index - 50), m.index + 12)).join("  ")); }
  klopt(r.status < 500, "serverfout", pad + " geeft " + r.status + " " + JSON.stringify(j).slice(0, 120));
  return j;
}
/* de bewaarde stand, zonder kopie: alleen om te lezen */
const LG = () => opslag.liga && opslag.liga.m.get("liga"), TM = id => opslag["c:" + id] && opslag["c:" + id].m.get("club");
const clubs = [];

/* ---------- wat er volgens de kalender moet gebeuren ---------- */
const VANAF = { 2: Date.UTC(2027, 1, 28, 23), 3: Date.UTC(2027, 4, 9, 22), 4: Date.UTC(2027, 7, 29, 22) };
/* het eerstvolgende moment na t: { t, soort } */
function volgende(t){
  const lg = LG(); C.zetExtra(lg.extra || []);
  const l = [];
  let w = C.volgendeWedstrijd(t); while (VANAF[lg.seizoen] && w < VANAF[lg.seizoen]) w = C.volgendeWedstrijd(w);
  l.push({ t: w, soort: "speelronde" });
  l.push({ t: C.volgendeBeker(t), soort: "beker" });
  const k = C.volgendeKerst(t); if (k && k < Date.UTC(2027, 0, 10)) l.push({ t: k, soort: "kerstbeker" });
  if (lg.supercup && !lg.supercup.klaar && lg.supercup.t > t) l.push({ t: lg.supercup.t, soort: "supercup" });
  if (C.lenteT && !lg.lente && C.lenteT("loting") > t) l.push({ t: C.lenteT("loting"), soort: "loting lente" });
  { const s = lg.lente && lg.lente.stappen.find(x => !x.klaar && x.t > t); if (s) l.push({ t: s.t, soort: "lentebeker" }); }
  const eerst = Math.min(...l.map(x => x.t));
  return { t: eerst, wat: l.filter(x => x.t === eerst).map(x => x.soort) };
}
function kijkWekker(waar){
  const lg = LG(); if (!lg || !clubs.length) return;
  const wek = opslag.liga.wek(), v = volgende(nu);
  klopt(wek != null, "geen wekker", waar + ": de liga heeft geen wekker");
  /* loopt het volgende moment af zonder dat er iets te doen is (een beker die al klaar is), dan is een latere wekker ook goed */
  const nodig = v.wat.some(s => s === "speelronde" || /lente/.test(s) || s === "supercup" || (s === "beker" && !(lg.beker && lg.beker.klaar && lg.beker.seizoen >= lg.seizoen)) || (s === "kerstbeker" && !(lg.kerst && lg.kerst.klaar)));
  if (nodig && wek != null) klopt(wek <= v.t + 1000, "wekker staat te laat", waar + ": wekker " + klok(wek) + ", maar " + v.wat.join(" en ") + " is om " + klok(v.t));
}

/* ---------- de wekkers ---------- */
let wekkers = 0;
const haper = reeks(ZAAD * 31);
/* alle wekkers tot en met t laten aflopen, in volgorde; een wekker loopt een fractie te laat af, zoals in het echt */
async function draaiTot(t){
  for (let i = 0; ; i++){
    let wie = null, w = Infinity;
    for (const x of Object.keys(opslag)){ const a = opslag[x].wek(); if (a != null && a < w){ w = a; wie = x; } }
    if (wie == null || w > t) break;
    if (!klopt(i < 3000, "wekker blijft hangen", "meer dan 3000 wekkers achter elkaar voor " + wie)) process.exit(klaar());
    nu = Math.max(nu, w) + Math.floor(haper() * 300); opslag[wie].wis(); wekkers++;
    try { await object(wie).alarm(); } catch (e){ klopt(false, "wekker geeft een fout", wie + ": " + (e && e.stack || e)); if (opslag[wie].wek() == null) await opslag[wie].setAlarm(nu + 2000); }
    if (wie === "liga") kijkWekker("na de wekker");
  }
  nu = Math.max(nu, t);
}

/* ---------- de leerlingen ---------- */
const kies = (r, l) => l[Math.floor(r() * l.length)], keus = reeks(ZAAD * 97), deed = {};
const tel = (wat, j) => { const k = j && j.fout ? wat + " (geweigerd)" : wat; deed[k] = (deed[k] || 0) + 1; return j; };
async function langs(id, licht){ const j = await vraagAan(id, licht ? "/?licht=1" : "/"); klopt(j.liga && !j.liga.fout, "pagina zonder stand", id + " krijgt geen stand van de liga"); return j; }
async function doe(id){
  const r = keus, j = await langs(id, r() < 0.7), club = j.club; if (!club) return;
  for (let i = 0, n = 2 + Math.floor(r() * 6); i < n; i++){
    const v = await vraagAan(id, "/vraag?vak=" + kies(r, ["reken", "ned", "eng", "bio"]) + "&niv=" + (1 + Math.floor(r() * 4)));
    if (!v.token) break;
    const g = TM(id).vraag, a = tel("antwoord", await vraagAan(id, "/antwoord", { token: v.token, keuze: r() < 0.8 ? g.g : (g.g + 1) % 4, tekst: r() < 0.8 ? "goed" : "fout" }));
    nu += 4000; if (!a.goed) break;
  }
  if (r() < 0.6) tel("training of bouw", await vraagAan(id, "/upgrade", { wat: kies(r, ["tr.snelheid", "tr.schieten", "tr.passen", "tr.verdedigen", "tr.keepen", "complex", "stadion", "medisch"]) }));
  if (r() < 0.35){
    const tk = {}; ["stijl", "druk", "via", "linie", "tempo", "breedte", "planB", "wissels", "dekking", "tackelen"].forEach(k => { const q = C.TACTIEK[k]; if (q) tk[k] = kies(r, q.keuzes)[0]; });
    const f = kies(r, Object.keys(C.FORMATIES)), sp = TM(id).spelers, b = r() < 0.5 ? C.besteElf(sp, f, nu) : undefined;
    tel("opstelling", await vraagAan(id, "/opstelling", { formatie: f, basis: b, tactiek: tk, focus: kies(r, ["aanval", "verdediging", ""]), geheim: r() < 0.1, eersteWissel: sp.slice(12, 14).map(s => s.id), specialisten: { aanvoerder: sp[3].id }, wedplan: { rust: { als: "achter", plan: "volgas" }, wissels: b ? [{ m: 60, uit: b[7], in: (sp.filter(s => b.indexOf(s.id) < 0 && s.pos !== "KEE")[0] || sp[0]).id }] : [] } }));
  }
  if (club.jeugddag && club.jeugddag.plek > 1) tel("jeugddag", await vraagAan(id, "/jeugddag", { ids: club.jeugddag.kand.slice(0, 2).map(k => k.id) }));
  if (club.volgt && !club.volgt.id){ const t = TM(id).spelers.find(s => s.jeugd && s.pot > s.kw && !s.huur); if (t) tel("talent volgen", await vraagAan(id, "/volgtalent", { id: t.id })); }
  /* (2.4) een doel kiezen, de helft al voor de update opengaat */
  if (TM(id).seizoen === 3 && !club.doel && R.doelKan(club.szRonde, nu) && r() < 0.5){ const x = await vraagAan(id, "/doel", { k: kies(r, C.DOELEN)[0] }); tel("seizoensdoel", x); }
  if (club.bod) tel("bod van een computerclub", await vraagAan(id, "/bod", { ja: r() < 0.5 }));
  if (r() < 0.5){
    const m = await vraagAan(id, "/markt"), geld = TM(id).munten;
    const kan = (m.spelers || []).filter(s => s.prijs <= geld), veil = (m.veilingen || []).filter(x => !x.klaar && !x.jij);
    if (kan.length && r() < 0.6) tel("koop", await vraagAan(id, "/koop", { id: kan.sort((a, b) => b.kw - a.kw)[0].id }));
    if (veil.length){ const x = kies(r, veil), min = x.bod ? x.bod + Math.max(R.veilStap, Math.round(x.bod * 0.05 / 10) * 10) : x.start; tel("bod op een veiling", await vraagAan(id, "/bied", { veiling: x.id, bedrag: min })); }
  }
  if (r() < 0.12){ const l = TM(id).spelers.filter(s => !s.huur).sort((a, b) => a.kw - b.kw); tel("verkoop", await vraagAan(id, "/verkoop", { id: l[0].id })); }
  if (r() < 0.45){
    const l = await vraagAan(id, "/voorstellen");
    for (const x of l.in || []) if (x.status === "open") tel("antwoord op een voorstel", await vraagAan(id, "/voorstel-antwoord", { vs: x.id, keuze: kies(r, ["ja", "ja", "nee", "tegen"]), bedrag: x.bedrag + 20 }));
    for (const x of l.uit || []) if (x.status === "tegen") tel("antwoord op een tegenbod", await vraagAan(id, "/voorstel-antwoord", { vs: x.id, keuze: r() < 0.7 ? "ja" : "nee" }));
    const act = ACTIEF.map(x => "v" + C.hash("vs:" + x)), c = (l.clubs || []).filter(x => act.indexOf(x.id) >= 0)[Math.floor(r() * 6)], s = c && kies(r, c.spelers.filter(y => !y.huur).concat([null]));
    if (s && TM(id).munten > 60) tel("voorstel", await vraagAan(id, "/voorstel", { naar: c.id, speler: s.id, soort: r() < 0.5 ? "huur" : "koop", dagen: kies(r, [3, 7, 14, 0]), bedrag: Math.min(TM(id).munten, 50 + Math.floor(r() * 400)) }));
  }
}
let ACTIEF = [];
async function begin(id, naam){
  const j = await vraagAan(id, "/start", { naam, k1: "#204ECF", k2: "#EA9836" });
  if (klopt(j.club, "club starten", naam + ": " + j.fout)) clubs.push(id);
}

/* ---------- de controles ---------- */
/* stapt een club halverwege in, dan vervalt de stand van de computerclub op die plek: dat verschil telt niet als fout */
const verschuiving = {};
const som = (d, k) => Object.values(d.st || {}).concat(Object.values(d.botSt || {})).reduce((a, s) => a + s[k], 0);
function balans(){ const u = {}; const lg = LG(); if (lg) Object.keys(lg.divs).forEach(k => { const d = lg.divs[k]; u[k] = [som(d, "dv") - som(d, "dt"), som(d, "w") - som(d, "v")]; }); return u; }
function controle(){
  const lg = LG();
  for (const k of Object.keys(lg.divs)){
    const d = lg.divs[k], b = balans()[k], v = verschuiving[lg.seizoen + ":" + k] || [0, 0];
    Object.entries(d.st).concat(Object.entries(d.botSt || {})).forEach(([id, s]) => klopt(s.p === 3 * s.w + s.g, "punten kloppen niet", "divisie " + k + ", " + id + ": " + JSON.stringify(s)));
    klopt(b[0] === v[0], "doelpunten voor en tegen niet in balans", "divisie " + k + ": verschil " + (b[0] - v[0]));
    klopt(b[1] === v[1], "winst en verlies niet in balans", "divisie " + k + ": verschil " + (b[1] - v[1]));
  }
  const waar = {}, spelerBij = {};
  Object.keys(lg.divs).forEach(k => lg.divs[k].clubs.forEach(id => { klopt(!waar[id], "club in twee divisies", id); waar[id] = k; }));
  for (const id of clubs){
    const tm = TM(id);
    if (!klopt(tm && waar[id], "club kwijt", id)) continue;
    klopt(Number.isFinite(tm.munten) && tm.munten >= 0, "negatieve munten", id + " heeft " + tm.munten);
    klopt(tm.spelers.length >= 11, "te weinig spelers", id + " heeft " + tm.spelers.length + " spelers");
    klopt(tm.spelers.some(s => s.pos === "KEE"), "geen keeper", id);
    klopt(new Set(tm.spelers.map(s => s.id)).size === tm.spelers.length, "speler twee keer in een selectie", id);
    klopt((opslag.liga.m.get("snap:" + id).elf || []).filter(Boolean).length === 11, "opstelling zonder elf spelers", id);
    /* talenten uit de eigen jeugd krijgen een verzonnen naam, die mag vaker voorkomen */
    tm.spelers.forEach(s => { klopt(Number.isFinite(s.kw) && s.kw > 0 && s.kw <= 99, "vreemde kwaliteit", id + " " + s.naam + " " + s.kw); if (s.jeugd || s.pot || (s.huur && s.huur.tot <= nu)) return; klopt(!spelerBij[s.naam], "speler bij twee clubs", s.naam + " speelt bij " + spelerBij[s.naam] + " en bij " + id); spelerBij[s.naam] = id; });
  }
  if (lg.kerst) Object.entries(lg.kerst.st).forEach(([id, s]) => klopt(s.p === 3 * s.w + s.gl, "punten in de poule kloppen niet", id + " " + JSON.stringify(s)));
}
const gespeeldOp = t => [...opslag.liga.m.entries()].filter(([k, v]) => k.startsWith("wed:") && Math.abs(v.gespeeld - t) < 3 * UUR);
/* de stand van zaken net voor een moment, en daarna wat er gebeurd moet zijn */
const foto = () => { const lg = LG(); return { lente: lg.lente ? lg.lente.stappen.filter(x => x.klaar).length : -1, ronde: lg.ronde, seizoen: lg.seizoen, dagen: lg.dagen.slice(), beker: (lg.bekerDagen || []).slice(), po: !!(lg.playoff && !lg.playoff.klaar), bekerOpen: !(lg.beker && lg.beker.klaar && lg.beker.seizoen >= lg.seizoen), bekerNr: lg.beker ? lg.beker.nr : 0, bekerRonde: lg.beker ? lg.beker.rondes.length : 1, kerstOpen: !(lg.kerst && lg.kerst.klaar), kerst: lg.kerst ? Object.keys(lg.kerst.gespeeld).length : 0, vol: Object.keys(lg.divs).map(k => [k, (lg.divs[k].rest || []).length]) }; };
let vorige = null, gedaan = { speelronde: 0, beker: 0, kerstbeker: 0, supercup: 0, "play-offs": 0, lentebeker: 0 };
const paren = {};   /* seizoen:divisie -> { "thuis>uit": aantal } */
function nakijken(m, voor){
  const lg = LG(), dag = C.dagVan(m.t), weds = gespeeldOp(m.t), fout = (soort, t) => klopt(false, soort, klok(m.t) + " " + t);
  for (const soort of m.wat){
    if (soort === "speelronde" && voor.po){
      const po = lg.playoff; gedaan["play-offs"]++;
      klopt(po && po.klaar && lg.seizoen === voor.seizoen + 1, "play-offs niet gespeeld", klok(m.t));
      (po ? po.weds : []).forEach(w => klopt(w.winnaar, "play-off zonder winnaar", w.a + " tegen " + w.b));
    } else if (soort === "speelronde"){
      gedaan.speelronde++;
      const n = lg.dagen.filter(x => x === dag).length;
      if (n !== 1) fout("speelronde niet precies een keer gespeeld", "staat " + n + " keer bij de gespeelde dagen");
      const einde = lg.seizoen !== voor.seizoen;
      if (!einde) klopt(lg.ronde === voor.ronde + 1, "rondenummer klopt niet", klok(m.t) + " van " + voor.ronde + " naar " + lg.ronde);
      const comp = weds.filter(([k, v]) => v.div > 0 && !v.vrij && k.startsWith("wed:" + dag + ":")), wie = {};
      comp.forEach(([k, v]) => {
        v.ids.forEach(id => { klopt(!wie[id], "club speelt twee keer in een ronde", id + " op " + dag); wie[id] = 1; });
        klopt(v.gespeeld >= m.t - MIN && v.gespeeld <= m.t + 2 * MIN, "wedstrijd niet op tijd", k + " om " + klok(v.gespeeld));
        const p = paren[voor.seizoen + ":" + v.div] = paren[voor.seizoen + ":" + v.div] || {}, s = v.ids.join(">"); p[s] = (p[s] || 0) + 1;
        klopt(p[s] <= 1 + Math.ceil(((vorigeLg.divs[v.div] || {}).ex || 0) / 2), "zelfde wedstrijd te vaak", s + " in divisie " + v.div);
        klopt(v.sim.score.every(x => Number.isInteger(x) && x >= 0), "vreemde uitslag", k + " " + v.sim.score);
      });
      klopt(comp.length > 0, "speelronde zonder wedstrijden", dag);
    } else if (soort === "beker" && voor.bekerOpen){
      gedaan.beker++;
      klopt(!VANAF[voor.seizoen] || m.t >= VANAF[voor.seizoen], "bekerronde voor het begin van het seizoen", dag);
      const n = (lg.bekerDagen || []).filter(x => x === dag).length;
      if (n !== 1) fout("bekerronde niet precies een keer gespeeld", "staat " + n + " keer bij de gespeelde dagen");
      const b = lg.beker, r = b.rondes[(b.nr === voor.bekerNr ? voor.bekerRonde : 1) - 1];
      klopt(r.every(w => w.door || (!w.a && !w.b)), "bekerronde niet af", dag);
      if (r.length === 1) klopt(b.klaar && b.winnaar && (!b.troost || b.troost.door), "bekerfinale of troostfinale niet af", dag);
    } else if (soort === "kerstbeker" && voor.kerstOpen){
      gedaan.kerstbeker++;
      const n = (lg.bekerDagen || []).filter(x => x === dag + "-k").length;
      if (n !== 1) fout("ronde van de Kerstbeker niet precies een keer gespeeld", "staat " + n + " keer bij de gespeelde dagen");
      klopt(Object.keys(lg.kerst.gespeeld).length === voor.kerst + 1, "ronde van de Kerstbeker overgeslagen", dag);
      const kb = lg.kerst; if (kb.gespeeld[2] && !kb.klaar){ const w = kb.ko[kb.ko.length - 1] || []; klopt(w.length && w.every(x => !x.door && x.a && x.b), "de volgende ronde van de Kerstbeker staat niet meteen klaar", dag); }
    } else if (soort === "loting lente"){ klopt(lg.lente && lg.lente.groepen.flatMap(g => g.ids).length === clubs.length, "loting van de Lentebeker", dag);
    } else if (soort === "lentebeker"){
      gedaan.lentebeker++; klopt(lg.lente.stappen.filter(x => x.klaar).length === voor.lente + 1, "stap van de Lentebeker overgeslagen", klok(m.t));
      klopt((lg.bekerDagen || []).filter(x => x.startsWith(dag + "-l" + klok(m.t).slice(11, 16).replace(":", ""))).length === 1, "stap van de Lentebeker niet precies een keer gespeeld", klok(m.t));
    } else if (soort === "supercup"){ gedaan.supercup++; klopt(!VANAF[voor.seizoen] || m.t >= VANAF[voor.seizoen], "supercup voor het begin van het seizoen", dag); klopt(lg.supercup.klaar && lg.supercup.winnaar, "supercup niet gespeeld", dag); }
  }
}
/* geen meldingen in de zomer, en geen aftrap aankondigen in de dagen tussen twee seizoenen (op vrijdag kan er wel een beker zijn) */
function pushKijken(){
  if ((C.vakantieVan(nu) || [])[2] === "zomer") return fout("melding in de zomervakantie", C.dagVan(nu));
  const d = new Date(nu + C.verschil(nu)); let lg = null; try { lg = LG(); } catch (e){ return; }
  if (nu < C.seizoenVanaf(lg.seizoen) && d.getUTCHours() === 11 && d.getUTCDay() !== 5 && !(lg.lente && !lg.lente.klaar)) fout("aftrap aangekondigd terwijl de competitie stilligt", C.dagVan(nu));
}
/* tussen twee momenten in mag er geen ronde bij komen */
function rustig(){ const f = foto(); if (vorige) klopt(f.ronde === vorige.ronde && f.dagen.length === vorige.dagen.length && f.beker.length === vorige.beker.length, "ronde buiten een speelmoment", "ronde " + vorige.ronde + " werd " + f.ronde + ", gespeelde dagen " + f.dagen.slice(-3).join(", ")); return f; }

/* ---------- einde van het seizoen: promotie, degradatie en het programma ---------- */
function seizoenKijken(voor, na){
  const e = na.einden[na.einden.length - 1], po = na.playoff, lg = na, verhuisd = {};
  const max = C.maxDivisie(lg.seizoen), krimp = Object.values(voor.divs).some(d => d.clubs.length > max);
  klopt(Object.values(lg.divs).every(d => d.clubs.length <= max), "divisie te groot", Object.values(lg.divs).map(d => d.clubs.length).join(", "));
  klopt([].concat(...Object.values(lg.divs).map(d => d.clubs)).sort().join() === [].concat(...Object.values(voor.divs).map(d => d.clubs)).sort().join(), "een club raakte zoek bij de indeling", "");
  klopt(C.volgendeWedstrijd(nu) >= C.seizoenVanaf(lg.seizoen), "een speeldag voor het nieuwe seizoen begint", C.dagVan(C.volgendeWedstrijd(nu)));
  if (krimp) klopt(Object.keys(lg.divs).every(k => { const l = opslag.liga.m.get("krant:" + k); return l && JSON.stringify(l).includes("er volgend seizoen uit"); }), "geen artikel over de nieuwe indeling", "");
  if (krimp) klopt(!po, "play-offs terwijl de divisies kleiner worden", "");
  if (!krimp) Object.keys(voor.divs).forEach(k => klopt(lg.divs[k].clubs.length === voor.divs[k].clubs.length, "divisie na de promotie niet even groot", "divisie " + k + " had " + voor.divs[k].clubs.length + " clubs en heeft er nu " + lg.divs[k].clubs.length));
  const nieuw = {}; Object.keys(lg.divs).forEach(k => lg.divs[k].clubs.forEach(id => { nieuw[id] = +k; }));
  clubs.forEach(id => { if (e.per[id] && nieuw[id] !== e.per[id].div) verhuisd[id] = nieuw[id]; });
  const nrs = Object.keys(voor.divs).map(Number).sort((a, b) => a - b);
  for (let i = 1; i < nrs.length; i++){
    const rang = n => clubs.filter(id => e.per[id] && e.per[id].div === n).sort((a, b) => e.per[a].plek - e.per[b].plek), b = rang(nrs[i - 1]), o = rang(nrs[i]);
    const goed = o.slice(0, R.promotie).every(id => nieuw[id] === nrs[i - 1]) && b.slice(-R.promotie).every(id => nieuw[id] === nrs[i]);
    klopt(goed, "promotie of degradatie volgt de eindstand niet", "divisie " + nrs[i - 1] + " en " + nrs[i]);
    (po && po.weds || []).filter(w => w.boven === nrs[i - 1]).forEach(w => klopt(nieuw[w.winnaar] === w.boven && nieuw[w.winnaar === w.a ? w.b : w.a] === w.onder, "play-off niet verwerkt", w.a + " tegen " + w.b));
  }
  klopt(e.per[na.kampioen.id].plek === Math.min(...clubs.filter(id => e.per[id].div === nrs[0]).map(id => e.per[id].plek)), "kampioen staat niet bovenaan", na.kampioen.id);
  /* iedereen precies een keer thuis en een keer uit: P * (P - 1) wedstrijden per divisie */
  /* een kleine divisie speelt extra halve programma's (d.ex): elk paar nog een keer per stuk, en zo is geen divisie een half programma eerder klaar */
  { const g = k => Math.max(voor.divs[k].p || R.perDivisie, voor.divs[k].clubs.length), half = k => g(k) + g(k) % 2 - 1, tot = k => (2 + (voor.divs[k].ex || 0)) * half(k), max = Math.max(...nrs.map(tot)); nrs.forEach(k => klopt(max - tot(k) < half(k) || VERTREK, "een kleine divisie is veel eerder klaar", "divisie " + k + ": " + tot(k) + " van " + max + " rondes")); }
  nrs.forEach(k => { const P = Math.max(voor.divs[k].p || R.perDivisie, voor.divs[k].clubs.length), hoort = P * (P - 1) * (1 + (voor.divs[k].ex || 0) / 2), n = Object.values(paren[voor.seizoen + ":" + k] || {}).reduce((a, b) => a + b, 0); klopt(n === hoort || (LAAT && voor.divs[k].clubs.indexOf("laat1") >= 0 && n >= (P - 1) * (P - 2)), "programma niet compleet", "divisie " + k + ": " + n + " wedstrijden, hoort " + hoort); });
  Object.keys(lg.divs).forEach(k => klopt(Object.values(lg.divs[k].st).every(s => !s.p && !s.dv && !s.dt), "nieuw seizoen begint niet op nul", "divisie " + k));
  klopt(C.dagVan(nu) <= C.SEIZOENKLAAR[voor.seizoen], "seizoen te laat klaar", C.dagVan(nu) + ", hoort uiterlijk " + C.SEIZOENKLAAR[voor.seizoen]);
  console.log("  seizoen " + voor.seizoen + " klaar op " + klok(nu) + ": " + Object.keys(verhuisd).length + " clubs wisselen van divisie, extra speeldagen: " + ((lg.extra || []).join(", ") || "geen"));
}
/* opslag: hoeveel sleutels per soort, en de grootste waarde */
function opslagKijken(eind){
  const per = {}; let groot = [0, ""];
  for (const x of Object.keys(opslag)) for (const [k, v] of opslag[x].m){ const s = (x === "liga" ? "" : "club ") + k.split(":")[0], b = serialize(v).length, p = per[s] = per[s] || { n: 0, b: 0, max: 0 }; p.n++; p.b += b; p.max = Math.max(p.max, b); if (b > groot[0]) groot = [b, x + " " + k]; }
  const n = s => (per[s] || { n: 0 }).n, divs = Object.keys(LG().divs).length;
  klopt(groot[0] < 1.5e6, "een waarde in de opslag is te groot", groot[1] + ": " + groot[0] + " bytes (Cloudflare weigert boven 2 MB)");
  klopt(n("res") <= 40 && n("bres") <= 40, "oude uitslagen blijven staan", n("res") + " en " + n("bres"));
  klopt(n("snap") === clubs.length, "momentopnamen", n("snap") + " voor " + clubs.length + " clubs");
  klopt(Object.keys(per).filter(s => ["markt", "veil", "krant", "sc", "svw", "trf", "krec", "ktal"].indexOf(s) >= 0).every(s => per[s].n <= divs), "te veel sleutels per divisie", JSON.stringify(per).slice(0, 200));
  /* alles behalve de wedstrijden en de korte uitslagen per ronde (die blijven bewaard, ongeveer 1 kB per divisie en ronde) hoort niet mee te groeien met het aantal rondes */
  const rest = Object.keys(per).filter(s => s !== "wed" && s !== "uit" && s !== "wie" && !s.startsWith("club")).reduce((a, s) => a + per[s].n, 0);
  klopt(rest < 60 + 5 * clubs.length + 80, "opslag groeit door", rest + " sleutels naast de wedstrijden");
  clubs.forEach(id => { const b = serialize(TM(id)).length; klopt(b < 120000, "een club wordt te groot", id + ": " + b + " bytes"); });
  if (eind) return per;
}

/* ---------- de aanloop naar seizoen 2 (C.HYPE) ---------- */
const hype = { titel: new Map(), blik: {}, dumpt: new Set(), stem: {} }, HYPEMAP = waarde("--hype", "");
async function hypeBewaar(naam){
  if (!HYPEMAP || hype.dumpt.has(naam)) return; hype.dumpt.add(naam);
  const { writeFileSync } = await import("node:fs"), id = clubs[0], uit = { nu, id, pagina: await vraagAan(id, "/?licht=1") };
  uit.krant = await vraagAan(id, "/krantnu?div=" + uit.pagina.liga.div); uit.bord = await vraagAan(id, "/bord?div=" + uit.pagina.liga.div); uit.hype = {};
  for (const w of ["trailer", "slotdag", "indeling"]) for (const d of [0, 1, 2, 3]) uit.hype[w + d] = await vraagAan(id, "/hype?wat=" + w + "&div=" + d);
  writeFileSync(path.join(HYPEMAP, naam + ".json"), JSON.stringify(uit));
}
async function hypeKijken(){
  const m = opslag.liga.m, lg = LG(), dag = C.dagVan(nu);
  if (lg.seizoen === 1 && dag < "2027-02-01") for (const wat of dag < "2026-12-10" ? ["trailer", "slotdag", "indeling"] : []) klopt((await vraagAan(clubs[0], "/hype?wat=" + wat)).fout, "een show is te vroeg open", wat + " op " + dag);
  /* in beheer eerder uitproberen en weer terugzetten: op de echte dag moet het artikel er gewoon staan */
  if (lg.seizoen === 1 && dag >= "2026-12-15" && !hype.proef){
    hype.proef = 1; const zet = o => object("liga").fetch(new Request("https://liga/liga/beheer-inst", { method: "POST", body: JSON.stringify({ update: o }) })), bezoek = async () => { for (const k of Object.keys(lg.divs)) await vraagAan(lg.divs[k].clubs[0], "/"); }, tel = () => Object.keys(lg.divs).map(k => (opslag.liga.m.get("krant:" + k) || []).filter(a => a.hype).length).join();
    for (const h of ["trailer", "jeugd", "opening"]) klopt((await (await zet({ hype: h, aan: 1 })).json()).ok, "hype aanzetten in beheer", h);
    await bezoek(); klopt(tel() === Object.keys(lg.divs).map(() => 3).join(), "proef in beheer geeft geen artikelen", tel());
    for (const h of ["trailer", "jeugd", "opening"]) await zet({ hype: h, weg: 1 });
    await bezoek(); klopt(tel() === Object.keys(lg.divs).map(() => 0).join(), "artikelen van de proef blijven staan", tel());
  }
  Object.keys(lg.divs).forEach(k => (m.get("krant:" + k) || []).filter(a => a.soort === "titel" && a.t >= C.hypeT("titel") && lg.seizoen === 1).forEach(a => hype.titel.set(k + ":" + a.id, a)));
  clubs.forEach(id => { const t = TM(id); if (t.jeugdBlik && !hype.blik[id]) hype.blik[id] = t.jeugdBlik.r; });
  if (dag >= "2027-02-09" && lg.seizoen === 1 && !hype.trailer){
    hype.trailer = 1;
    for (const k of Object.keys(lg.divs)){
      await vraagAan(clubs.find(id => lg.divs[k].clubs.includes(id)), "/");
      const j = await vraagAan(clubs[0], "/hype?wat=trailer&div=" + k), oud = new Set(lg.dagen.slice(0, -2));
      klopt(j.clubs.length === lg.divs[k].clubs.length && j.goals.length >= Math.min(6, 2 * lg.divs[k].clubs.length) && new Set(j.goals.map(g => g.clubs[g.k].naam)).size >= Math.min(5, lg.divs[k].clubs.length - 1), "trailer zonder genoeg goals", k + ": " + (j.goals || []).length);
      klopt(j.goals.every(g => oud.has(g.dag) && g.elf[g.k].length === 11 && (m.get("wed:" + g.dag + ":" + g.div + ":" + g.m).sim.momenten || []).some(x => x.s === "goal" && x.naam === g.naam && x.m === g.min)), "goal in de trailer klopt niet", k); klopt(!JSON.stringify(j).includes('"id"'), "de trailer verklapt een club-id", k);
      const kr = m.get("krant:" + k); klopt(["trailer", "jeugdblik"].every(s => kr.filter(a => a.soort === s).length === 1), "artikel van de aanloop ontbreekt of staat er dubbel", k + " " + kr.map(a => a.soort).join());
    }
    await hypeBewaar("februari");
  }
}
async function hypeWissel(voor){
  const m = opslag.liga.m, e = LG().einden.slice(-1)[0]; if (voor.seizoen !== 1) return;
  const vol = {}; for (const id of clubs){
    const s = (await vraagAan(id, "/?licht=1")).liga.slotdag, j = await vraagAan(id, "/hype?wat=slotdag&div=" + (s && s.div));
    klopt(s && s.sz === 1 && s.div === e.per[id].div && j.eigen === s.div && j.clubs.filter(c => c.jij).length === 1, "een club kan zijn slotdag niet openen", id + " " + JSON.stringify(s));
    if (nu < C.updateT("2.3") && hype.blik[id]) klopt(((await vraagAan(id, "/")).club.jeugdBlik || []).join() === hype.blik[id].join(), "de posities van de eerste blik verdwijnen na de wissel", id);
  }
  for (const k of Object.keys(LG().divs)){
    const j = await vraagAan(clubs[0], "/hype?wat=trailer&div=" + k), hier = j.clubs.map(c => c.naam); vol[k] = j.goals.length;
    klopt(j.goals.length >= Math.min(6, 2 * hier.length) && j.goals.every(g => hier.includes(g.clubs[g.k].naam)), "trailer na de wissel zonder eigen goals", k + ": " + j.goals.length + " goals, " + hier.length + " clubs");
  }
  for (const k of Object.keys(vorigeLg.divs)){
    const j = await vraagAan(clubs[0], "/hype?wat=slotdag&div=" + k), st = j.clubs.map(c => [c.p, c.dv, c.dt]);
    klopt(j.weds.every(w => w.g.filter(g => !g[1]).length === w.s[0] && w.g.filter(g => g[1]).length === w.s[1]), "slotdag: goals en uitslag verschillen", k);
    j.weds.forEach(w => [[w.a, 0], [w.b, 1]].forEach(([i, z]) => { const v = w.s[z], t = w.s[1 - z]; st[i][0] += v > t ? 3 : v === t ? 1 : 0; st[i][1] += v; st[i][2] += t; }));
    const ids = m.get("slot:" + k).clubs.map(c => c.id); ids.forEach((id, i) => { if (e.per[id]) klopt(e.per[id].p === st[i][0] && e.per[id].dv === st[i][1] && e.per[id].dt === st[i][2], "slotdag komt niet op de eindstand uit", id + " " + st[i]); });
    klopt((e.per[ids[j.kamp.i]].plek === 1) === !j.kamp.bot && j.kamp.elf.length === 11, "slotdag huldigt de verkeerde club", k);
    /* een kleine divisie is al voor februari uitgespeeld: dan is er geen titelstrijd meer */
    if (m.get("slot:" + k).dag >= "2027-02-01") klopt([...hype.titel.keys()].filter(x => x.startsWith(k + ":")).length === (vorigeLg.dagen.slice(-1)[0] > "2027-02-17" ? 4 : 3), "titelverhalen in februari", k + ": " + [...hype.titel.keys()].filter(x => x.startsWith(k + ":")).length + ", hoort elke week een en de slotronde");
  }
  hype.titel.forEach((a, k) => { klopt(a.lv && a.lv.g >= 0 && a.lv.o.length === 4 && a.tekst.some(t => t.startsWith("Reken maar mee")), "titelverhaal zonder som", k + " " + a.kop); klopt(k.startsWith(Math.max(...Object.keys(vorigeLg.divs).map(Number)) + ":") || a.tekst.some(t => /doorschuiven/.test(t)), "titelverhaal zwijgt over doorschuiven", k); });
  const alle = []; for (const k of Object.keys(LG().divs)){
    const j = await vraagAan(clubs[0], "/hype?wat=indeling&div=" + k), ids = m.get("indeling").divs[k].map(x => x[0]); alle.push(...ids);
    klopt(j.clubs.every((c, i) => { const p = e.per[ids[i]]; return p.div === c.oud && p.plek === c.plek && (c.r === "blijft") === (p.div === +k) && (c.r === "op") === (p.div > +k) && (c.r !== "door" || p.door); }), "indelingsshow klopt niet met de eindstand", k);
  }
  klopt(alle.sort().join() === clubs.slice().sort().join(), "indelingsshow mist een club", alle.length);
  await hypeBewaar("wissel");
}
/* een keer voorspellen, een tweede keer mag niet */
async function hypeStem(id){
  const l = (await vraagAan(id, "/?licht=1")).liga.kampvsp; if (!l || !l.open || l.k) return;
  const c = l.clubs[Math.floor(keus() * l.clubs.length)], a = await vraagAan(id, "/kampvsp", { h: c.h }), b = await vraagAan(id, "/kampvsp", { h: l.clubs[0].h });
  klopt(a.ok && a.kampvsp.k.naam === c.naam && b.fout, "voorspelling van de kampioen", id + " " + JSON.stringify(a).slice(0, 90)); hype.stem[id] = c.naam;
}
/* aan het eind: seizoen 2 meteen laten eindigen, en kijken of de voorspelling uitbetaald is */
async function hypeEind(){
  const m = opslag.liga.m, lg0 = LG(); if (lg0.seizoen !== 2) return;
  const s1 = lg0.einden.find(e => e.seizoen === 1), kp = clubs.filter(id => s1.per[id] && s1.per[id].plek === 1);
  for (const id of clubs){ const t = TM(id), r = hype.blik[id]; klopt(r && r.length === 4, "geen eerste blik op de jeugddag", id); if (t.jeugddag) klopt(t.jeugddag.kand.map(k => k.rol).join() === r.join(), "de jeugddag wijkt af van de eerste blik", id); }
  for (const id of kp){ const j = await vraagAan(id, "/"), ik = j.liga.clubs.find(c => c.jij); C.zetSeizoenNu(2); klopt(ik.ster && ik.ster.g === 2 && /cb-goudrand/.test(C.metSterren("x", ik.ster, 40)) && !("kid" in ik), "geen gouden rand voor de kampioen", id); C.zetSeizoenNu(3); klopt(!/cb-goudrand/.test(C.metSterren("x", ik.ster, 40)), "gouden rand blijft na seizoen 2", id); }
  klopt(Object.keys(lg0.divs).every(k => (m.get("krant:" + k) || []).filter(a => a.soort === "opening").length === 1), "geen openingskrant", "");
  await hypeBewaar("maart");
  /* een computerclub bovenaan: dan is er geen kampioen, en de slotdag zegt dat er ook bij */
  {
    const { slotVan } = await import("./clubbaas-hype.js"), cl = (id, bot, p) => ({ c: { id, naam: id, bot, elf: [] }, st: { p, w: 0, g: 0, v: 0, dv: 0, dt: 0 } }), j = b => slotVan({ voor: [cl("Bot FC", 1, b), cl("Echt", 0, 20), cl("Ook", 0, 9)], weds: [], promotie: 2, omlaag: 0 }).kamp;
    klopt(j(33).i === 1 && j(33).bot === "Bot FC" && j(12).i === 1 && !j(12).bot, "slotdag met een computerclub bovenaan", JSON.stringify([j(33), j(12)]));
  }
  for (const id of clubs) await hypeStem(id); klopt(Object.keys(hype.stem).length === clubs.length, "niet iedereen kon voorspellen", Object.keys(hype.stem).length);
  const voor = {}; clubs.forEach(id => { voor[id] = TM(id).munten; }); const L = object("liga"); await L.laadLiga(); await L.seizoenKlaar(nu); await L.bewaarLiga();
  const e = LG().einden.slice(-1)[0]; let goed = 0;
  clubs.forEach(id => { const x = e.per[id], best = clubs.filter(c => e.per[c].div === x.div).sort((a, b) => e.per[a].plek - e.per[b].plek)[0]; klopt(x.kv && x.kv.naam === hype.stem[id] && x.kv.ok === (TM(best).naam === hype.stem[id]) && x.kv.m === (x.kv.ok ? R.kampVsp : 0), "afrekening van de voorspelling", id + " " + JSON.stringify(x.kv)); if (x.kv && x.kv.ok) goed++; });
  const wie = clubs.find(id => e.per[id].kv.ok) || clubs[0]; await langs(wie); const n = TM(wie).nieuws.find(x => x.s === "kampvsp"), g = TM(wie).geschiedenis.find(x => x.seizoen === 2);
  klopt(n && n.munten === e.per[wie].kv.m && g && g.kv && TM(wie).munten >= voor[wie] + n.munten && ![...m.keys()].some(k => k.startsWith("kvsp:")), "voorspelling niet uitbetaald", wie + " " + JSON.stringify(n));
  console.log("aanloop: " + hype.titel.size + " titelverhalen, " + Object.keys(hype.blik).length + " eerste blikken, " + goed + " voorspellingen goed");
}

/* ---------- het verloop ---------- */
function klaar(){
  const s = ((echtNu() - begonnen) / 1000).toFixed(0);
  if (logboek.size) console.log("Wat de server zelf meldde:\n" + [...logboek].map(([k, n]) => "  " + n + "x " + k).join("\n"));
  if (bekend.size) console.log("Bekende fouten, nog niet hersteld:\n- " + [...bekend].map(([k, t]) => k + ": " + t).join("\n- "));
  if (fouten.size){ console.log("Niet goed (" + s + " s):\n- " + [...fouten].map(([k, f]) => k + " (" + f.n + "x), eerst " + f.eerst).join("\n- ")); return 1; }
  if (bekend.size && heeft("--streng")) return 1;
  console.log("Seizoen: alles klopt (" + controles + " controles, " + s + " s)"); return 0;
}
console.log("Clubbaas, een heel seizoen met " + (ECHT ? "de echte voetbalmotor" : "een vereenvoudigde motor") + ", zaad " + ZAAD);
for (let i = 0; i < +waarde("--clubs", 29); i++) await begin("k" + i, "Proefclub " + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i % 26] + (i > 25 ? "b" : ""));
ACTIEF = clubs.slice(0, 5).concat(clubs.slice(16, 22));
for (const id of [clubs[0], clubs[17], clubs[25]]){ const j = await vraagAan(id, "/push", { sub: { endpoint: ABONNEMENT.endpoint + id, keys: ABONNEMENT.keys } }); klopt(j.ok, "meldingen aanzetten", j.fout || ""); }
const VERTREK = waarde("--vertrek", "") ? Date.parse(waarde("--vertrek", "") + "T09:00:00Z") : 0; let vertrokken = "";
const LAAT = waarde("--laat", "") ? Date.parse(waarde("--laat", "") + "T09:00:00Z") : 0;
const ploeg = reeks(ZAAD * 13), LATER = Date.UTC(2026, 11, 9, 8, 30); let stapten = false, laatIn = false, maand = "", vorigeLg = null;
const bezoekers = n => { const l = []; for (let i = 0; i < n; i++) l.push(kies(ploeg, clubs)); return [...new Set(l)]; };
rustig(); vorige = foto();
while (nu < EIND){
  const m = volgende(nu + 3 * MIN);
  /* de dagen ernaartoe: 's ochtends, 's middags en na de veilingen */
  for (let d = Date.parse(C.dagVan(nu) + "T00:00:00Z"); d < m.t; d += DAG) for (const u of [7.25, 13.5, 15.2]){
    const t = d + u * UUR; if (t <= nu || t >= m.t - 12 * MIN) continue;
    await draaiTot(t);
    if (u === 7.25){ for (const x of Object.keys(levend)) delete levend[x]; }
    if (!stapten && nu >= LATER){
      stapten = true;
      for (const id of ["later1", "later2"]){
        const voor = balans(); await begin(id, "Instapper " + id.slice(-1)); const na = balans();
        Object.keys(na).forEach(k => { const v = voor[k] || [0, 0], s = "1:" + k, o = verschuiving[s] || [0, 0]; verschuiving[s] = [o[0] + na[k][0] - v[0], o[1] + na[k][1] - v[1]]; });
      }
      console.log("  " + klok(nu) + "  twee clubs stappen in; het seizoen duurt nu " + LG().rondes + " rondes, extra speeldagen: " + ((LG().extra || []).join(", ") || "geen"));
    }
    /* --laat=2027-02-01: een leerling die laat instapt. Het seizoen mag er niet door uitlopen voorbij de dag waarop het klaar moet zijn */
    if (LAAT && !laatIn && nu >= LAAT){
      laatIn = true; const voor = balans(), was = LG().rondes; await begin("laat1", "Late Instapper"); const na = balans();
      Object.keys(na).forEach(k => { const v = voor[k] || [0, 0], s = LG().seizoen + ":" + k, o = verschuiving[s] || [0, 0]; verschuiving[s] = [o[0] + na[k][0] - v[0], o[1] + na[k][1] - v[1]]; });
      const lg = LG(), over = lg.rondes - lg.ronde, dagen = C.speeldagenTot(nu, C.SEIZOENKLAAR[lg.seizoen]).length;
      console.log("  " + klok(nu) + "  een late club stapt in: van " + was + " naar " + lg.rondes + " rondes, nog " + over + " te spelen op " + dagen + " dagen");
      klopt(over <= dagen, "het seizoen loopt uit door een late club", over + " rondes op " + dagen + " dagen");
    }
    /* --vertrek: een club stopt (een computerclub neemt zijn plek over) en een andere club krijgt een nieuwe naam */
    if (VERTREK && !vertrokken && nu >= VERTREK){
      vertrokken = clubs[9]; const voor = balans(), oud = TM(clubs[10]).naam;
      klopt((await (await object("c:" + vertrokken).fetch(new Request("https://club/weg", { method: "POST", body: "{}" }))).json()).ok && !opslag.liga.m.has("snap:" + vertrokken), "een club kan niet stoppen", vertrokken);
      clubs.splice(9, 1); ACTIEF = ACTIEF.filter(x => x !== vertrokken); const na = balans();
      Object.keys(na).forEach(k => { const v = voor[k] || [0, 0], s = LG().seizoen + ":" + k, o = verschuiving[s] || [0, 0]; verschuiving[s] = [o[0] + na[k][0] - v[0], o[1] + na[k][1] - v[1]]; });
      const h = await vraagAan(clubs[9], "/clubnaam", { naam: "Hernoemde Vogels" }), j = await langs(clubs[0], true);
      klopt(TM(clubs[9]).naam === "Hernoemde Vogels", "een club kan geen andere naam krijgen", h.fout || "");
      const alle = JSON.stringify(j.liga.clubs.concat((await langs(clubs[9], true)).liga.clubs)); klopt(alle.includes("Hernoemde Vogels") && !alle.includes(oud), "de oude clubnaam blijft in de stand staan", oud);
      console.log("  " + klok(nu) + "  " + vertrokken + " stopt en " + oud + " heet nu Hernoemde Vogels");
    }
    for (const id of u === 13.5 ? ACTIEF : ACTIEF.filter(() => ploeg() < 0.3)) await doe(id);
    for (const id of bezoekers(3)) await langs(id, true);
    kijkWekker("na een bezoek");
  }
  const v2 = volgende(nu + 1000); if (v2.t < m.t){ continue; }   /* er kwam een speelmoment bij */
  if (m.t > EIND) break;
  await draaiTot(m.t - 95000);
  const voor = rustig(); vorigeLg = structuredClone(LG());
  for (const s of [-90, -30, -5]){ await draaiTot(m.t + s * 1000); for (const id of bezoekers(4)) await langs(id, true); kijkWekker(-s + " seconden voor " + klok(m.t)); }
  await draaiTot(m.t + 30000); for (const id of bezoekers(4)) await langs(id, true);
  await draaiTot(m.t + 150000);
  nakijken(m, voor); vorige = foto();
  if (LG().seizoen > voor.seizoen) seizoenKijken(vorigeLg, LG());
  await hypeKijken(); if (LG().seizoen > voor.seizoen) await hypeWissel(voor);
  /* iedereen komt een keer kijken, zodat munten en spelers verwerkt zijn */
  if (gedaan.speelronde % 4 === 0 || LG().seizoen > voor.seizoen) for (const id of clubs) await langs(id, true);
  controle(); opslagKijken();
  if (gedaan.speelronde % 5 === 1) for (const d of Object.keys(LG().divs)) for (const pad of ["/krantnu", "/kijk", "/bord", "/ronde"]) await vraagAan(clubs[0], pad + "?div=" + d);
  const mn = C.dagVan(nu).slice(0, 7); if (mn !== maand || LG().ronde % 5 === 0){ maand = mn; console.log("  " + klok(m.t) + "  " + m.wat.join(" en ") + "; seizoen " + LG().seizoen + ", ronde " + LG().ronde + " van " + LG().rondes + ", " + wekkers + " wekkers, " + verzoeken + " verzoeken (" + ((echtNu() - begonnen) / 1000).toFixed(0) + " s)"); }
}
const lg = LG(), heel = EIND >= Date.UTC(2027, 2, 3), per = opslagKijken(true);
for (const id of clubs) await langs(id); controle();
if (heel){
  klopt(lg.seizoen > 2 || (lg.seizoen === 2 && lg.ronde >= 1), "seizoen 2 niet begonnen", "seizoen " + lg.seizoen + ", ronde " + lg.ronde);
  /* seizoen 1 speelt met de oude motorversie, seizoen 2 met de nieuwste (update 2.3); nooit door elkaar */
  if (ECHT){
    const v = { voor: new Set(), na: new Set() }; for (const [k, w] of opslag.liga.m) if (k.startsWith("wed:") && w.sim && w.sim.motor) (w.gespeeld < C.updateT("2.3") ? v.voor : v.na).add(w.sim.motor.v);
    klopt([...v.voor].join() === "10" && [...v.na].join() === "11", "motorversie wisselt niet met het seizoen", [...v.voor].join() + " en daarna " + [...v.na].join());
  }
  klopt(lg.kerst && lg.kerst.klaar && lg.kerst.winnaar, "Kerstbeker heeft geen winnaar", "");
  if (C.LENTE) klopt(lg.lente && lg.lente.klaar && lg.lente.eind.goud[0] && lg.lente.eind.zilver[0], "Lentebeker heeft geen winnaars", JSON.stringify(lg.lente && lg.lente.stappen));
  /* bij elke gewonnen beker staat de wedstrijd, op de echte speeldag, en die is er ook. Alleen een finale die niet gespeeld is, heeft er geen */
  { let met = 0; for (const [k, o] of Object.entries(opslag)){ const tm = k.startsWith("c:") && o.m.get("club"); for (const b of (tm && tm.bekers) || []){ if (!b.wed) continue; met++; const w = opslag.liga.m.get("wed:" + b.wed.dag + ":0:" + b.wed.m); klopt(w && w.beker && w.ids.indexOf(tm.id) >= 0 && C.dagVan(b.t) === b.wed.dag.slice(0, 10) && !!w.kerst === (b.soort === "kerst"), "bij een beker hoort een andere wedstrijd", tm.id + " " + JSON.stringify(b)); } }
    klopt(met >= 4 && Object.values(opslag).some(o => ((o.m.get("club") || {}).bekers || []).some(b => b.soort === "kerst" && !b.plek && b.wed && C.dagVan(b.t) === "2027-01-02")), "de finale van de Kerstbeker op 2 januari is niet bij de beker bewaard", met + " prijzen met een wedstrijd"); }
  ["speelronde", "beker", "kerstbeker"].concat(lg.seizoen > 2 ? ["play-offs"] : []).forEach(k => klopt(gedaan[k] > 0, "onderdeel niet geraakt", k));   /* na seizoen 1 zijn er geen play-offs: de divisies worden dan kleiner */
  ["antwoord", "training of bouw", "opstelling", "koop", "bod op een veiling", "verkoop", "voorstel"].forEach(k => klopt(deed[k] > 0, "onderdeel niet geraakt", k));
}
/* (2.2) de eregalerij: elke club met genoeg wedstrijden heeft een elf, en er zijn niet meer duels geteld dan er gespeeld zijn.
   Stopt de test voor update 2.2 (--tot), dan is de eregalerij nog dicht */
if (C.updateAan("2.2")){
  let elven = 0; const ruim = EIND - START > 30 * DAG;
  for (const id of clubs){
    const r = await (await env.CLUBBAAS.get(env.CLUBBAAS.idFromName("liga")).fetch("https://liga/liga/eregalerij", { method: "POST", body: JSON.stringify({ id, namen: TM(id).spelers.map(s => s.naam) }) })).json();
    if ((r.elf || []).filter(Boolean).length >= 9) elven++;
    klopt(!r.records || !r.records.w || r.records.w.n <= gedaan.speelronde + gedaan.beker + gedaan.kerstbeker + gedaan.supercup + gedaan["play-offs"] + gedaan.lentebeker, "eregalerij telt te veel wedstrijden", id + " " + JSON.stringify(r.records && r.records.w).slice(0, 80));
  }
  if (ruim) klopt(elven >= clubs.length - 2, "eregalerij is leeg", elven + " van " + clubs.length + " clubs hebben een elf");
}
/* (2.2) de vorige keer: voor elk paar clubs dezelfde wedstrijd en uitslag als in de bewaarde wedstrijden, van beide kanten gezien */
if (S.Clubbaas.prototype.vorigeKeer){
  const m = opslag.liga.m, dagen = LG().dagen, laatst = {}, dagVan = k => k.split(":")[1];
  [...m.entries()].filter(([k, v]) => k.startsWith("wed:") && v.div > 0 && !v.vrij && !v.beker && dagen.includes(dagVan(k))).sort((a, b) => dagen.indexOf(dagVan(a[0])) - dagen.indexOf(dagVan(b[0])))
    .forEach(([k, v]) => { laatst[v.ids.slice().sort().join("|")] = [k, v]; });
  const nep = { lg: { ronde: dagen.length, dagen }, resVan: async d => m.get("res:" + d), ctx: { storage: { get: async k => m.get(k) } } }; let n = 0;
  for (const [k, v] of Object.values(laatst)) for (const z of [0, 1]){
    const A = { id: v.ids[z], naam: [v.thuis, v.uit][z].naam }, B = { id: v.ids[1 - z], naam: [v.thuis, v.uit][1 - z].naam, bot: [v.thuis, v.uit][1 - z].bot };
    if ([v.thuis, v.uit][z].bot) continue;
    const x = await S.Clubbaas.prototype.vorigeKeer.call(nep, A, B); n++;
    klopt(x && "wed:" + x.dag + ":" + x.div + ":" + x.m === k && x.thuis === !z && x.voor === v.sim.score[z] && x.tegen === v.sim.score[1 - z], "de vorige keer klopt niet", k + " " + JSON.stringify(x));
  }
  klopt(n > 20, "de vorige keer is niet getest", n + " keer");
}
/* Jouw seizoen: het filmpje telt precies de wedstrijden, goals en punten van de eindstand, ook voor wie later instapte. Een seizoen verder
   (de uitslagen per dag van toen kunnen weg zijn) komt er hetzelfde uit */
if (heel){
  const m = opslag.liga.m; let films = 0, laat = 0, maxB = 0;
  for (const id of clubs){
    const g = (TM(id).geschiedenis || []).find(x => x.seizoen === 1); if (!g || !(g.w + g.g + g.v)) continue;
    const j = await vraagAan(id, "/seizoen?sz=1&niv=" + (1 + films % 4)), f = j.film; films++; if (!f){ klopt(false, "geen filmpje", id + " " + j.fout); continue; }
    const weds = [...m.entries()].filter(([k, v]) => k.startsWith("wed:") && v.div > 0 && !v.vrij && !v.beker && v.ids.includes(id) && LG().einden.find(e => e.seizoen === 1).dagen.includes(k.split(":")[1])).map(x => x[1]), voor = weds.reduce((a, w) => a + w.sim.score[w.ids.indexOf(id)], 0);
    klopt(f.n === g.w + g.g + g.v && f.n === weds.length && voor === g.dv && f.goals.length === Math.min(3, voor), "het filmpje telt anders dan de stand", id + " " + JSON.stringify([f.n, weds.length, g.w, g.g, g.v, voor, g.dv, f.goals.length]));
    klopt(!f.top || (TM(id).geschiedenis.find(x => x.seizoen === 1).topscorer || {}).naam === f.top.naam, "een andere topscorer in het overzicht", id); klopt(!!f.groot === g.w > 0, "grootste zege", id); if (f.eerste > 1) laat++;
    klopt(j.vragen.lijst.length === 3, "geen drie rekenvragen", id); maxB = Math.max(maxB, serialize(f).length);
    if (films % 8 === 1){ const res = LG().dagen.map(d => [d, m.get("res:" + d)]); m.delete("film:" + id + ":1"); res.forEach(([d]) => m.delete("res:" + d)); delete levend.liga; const j2 = await vraagAan(id, "/seizoen?sz=1&niv=2"); res.forEach(([d, v]) => { if (v) m.set("res:" + d, v); }); delete levend.liga; klopt(JSON.stringify(j2.film) === JSON.stringify(f), "zonder de uitslagen per dag is het filmpje anders", id); }
  }
  klopt(films >= clubs.length - 2 && laat > 0, "te weinig filmpjes", films + ", waarvan " + laat + " van een club die later begon"); klopt(deed["talent volgen"] > 0, "niemand volgt een talent", "");
  console.log("jouw seizoen: " + films + " filmpjes, " + laat + " van een club die later begon, grootste " + maxB + " bytes");
}
/* (2.4) na seizoen 3: elke club heeft een clubboek dat klopt met de eindstanden, en een doel levert samen precies op wat er staat */
if (EIND >= Date.UTC(2027, 6, 4)){
  let boeken = 0, laat = 0, maxB = 0, gehaald = [0, 0, 0, 0]; const onder = [];
  klopt(lg.seizoen === 4 && lg.ronde === 0, "seizoen 3 is niet klaar op 3 juli", "seizoen " + lg.seizoen + ", ronde " + lg.ronde);
  for (const id of clubs){
    const tm = TM(id), g3 = (tm.geschiedenis || []).find(g => g.seizoen === 3); if (!klopt(g3, "seizoen 3 ontbreekt in de geschiedenis", id)) continue;
    const j = await vraagAan(id, "/boek"), b = j.boek; if (!klopt(b, "geen clubboek", id + " " + j.fout)) continue; boeken++;
    const jr = tm.geschiedenis.filter(g => g.seizoen <= 3), som = k => jr.reduce((a, g) => a + g[k], 0); if (/^later/.test(id)) laat++;
    klopt(b.heel && b.seizoenen.length === jr.length && b.samen.n === som("w") + som("g") + som("v") && b.samen.dv === som("dv"), "het clubboek telt anders dan de eindstanden", id + " " + JSON.stringify([b.heel, b.samen, som("w"), som("g"), som("v"), som("dv")]));
    klopt(b.mooi && b.mooi.goals.length === Math.min(14, b.mooi.s[0] + b.mooi.s[1]) && b.mooi.kop && b.elf.elf.filter(Boolean).length >= 9, "mooiste wedstrijd of beste elf ontbreekt", id); klopt(b.goed === (tm.boekFoto["2026-2027"] || {}).goed, "goede antwoorden in het boek", id);
    klopt((await vraagAan(id, "/")).club.boeken.join() === "2026-2027", "het boek staat niet op de erelijst", id); maxB = Math.max(maxB, serialize(b).length);
    if (boeken % 9 === 1){ opslag["c:" + id].m.delete("boek:2026-2027"); for (const k of [...opslag.liga.m.keys()]) if (k.startsWith("boek:" + id)) opslag.liga.m.delete(k); delete levend.liga; const b2 = (await vraagAan(id, "/boek")).boek; klopt(JSON.stringify(b2.mooi) === JSON.stringify(b.mooi) && JSON.stringify(b2.seizoenen) === JSON.stringify(b.seizoenen), "opnieuw gemaakt is het boek anders", id); }
    if (g3.plek >= g3.van - 1) onder.push(g3.dv + " goals en " + g3.p + " punten");
    if (tm.doel && tm.doel.seizoen === 3){ const st = tm.doel.st; if (!klopt(st, "een doel zonder tussenstappen in seizoen 3", id)) continue; gehaald[st.filter(s => s.ok).length]++;
      klopt(st.reduce((a, s) => a + s.m, 0) + tm.doel.rest === C.doel(tm.doel.k)[3], "de beloning is samen anders", id); klopt(!!st.find(s => s.s === "goals").ok === g3.dv >= st.find(s => s.s === "goals").n && !!st.find(s => s.s === "punten").ok === g3.p >= st.find(s => s.s === "punten").n, "een tussenstap klopt niet met de eindstand", id + " " + JSON.stringify([st, g3.dv, g3.p]));
      klopt(g3.doel && g3.doel.m === (g3.doel.ok ? C.doel(tm.doel.k)[3] : 0), "het doel in het overzicht", id + " " + JSON.stringify(g3.doel)); }
  }
  klopt(boeken >= clubs.length - 1 && laat > 0 && deed.seizoensdoel > 4, "te weinig boeken of doelen", boeken + ", " + laat + ", " + deed.seizoensdoel);
  console.log("clubboek: " + boeken + " boeken, " + laat + " van een club die later begon, grootste " + maxB + " bytes; stappen gehaald (0 tot 3): " + gehaald.join(", ") + "; onderaan: " + onder.join("; "));
}
if (heel) await hypeEind();
klopt(!buiten, "verzoek naar buiten", buiten + " keer");
console.log("gespeeld: " + Object.keys(gedaan).map(k => k + " " + gedaan[k]).join(", ") + "; meldingen verstuurd: " + pushes);
console.log("leerlingen: " + Object.keys(deed).sort().map(k => k + " " + deed[k]).join(", "));
console.log("opslag: " + Object.keys(per).sort((a, b) => per[b].b - per[a].b).slice(0, 9).map(k => k + " " + per[k].n + "x " + Math.round(per[k].b / 1024) + " kB (grootste " + Math.round(per[k].max / 1024) + ")").join(", "));
/* vul1 (v807) is alleen een vinkje dat de extra rondes een keer bekeken zijn: dat hoort bij een vergelijking met een oudere versie niet mee te tellen */
if (AFDRUK) writeFileSync(AFDRUK, regels.concat([...opslag.liga.m].filter(([k]) => /^(liga|snap|uit|res|bres|eig|krant|trf)/.test(k)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => "opslag " + k + " " + createHash("md5").update(JSON.stringify(k === "liga" ? Object.assign({}, v, { vul1: undefined }) : OPENING && /^krant:/.test(k) ? OPENING("krant", v) : v)).digest("hex"))).join("\n"));
/* (snel 8) het verloop na een ronde leest geen hele wedstrijden meer, en is gelijk aan het verloop dat uit de wedstrijden komt */
if (S.Clubbaas.prototype.wieVan && LG().dagen.length){
  const st = opslag.liga, g = st.get, L = object("liga"); await L.laadLiga(); let k = 0; st.get = async x => { k += [].concat(x).filter(y => y.startsWith("wed:")).length; return g(x); };
  for (const d of Object.keys(LG().divs)){
    st.m.delete("verloop:" + d); k = 0; const a = JSON.stringify(await L.verloop(+d)); klopt(k === 0, "het verloop leest hele wedstrijden", "divisie " + d + ": " + k);
    const w0 = [...st.m].filter(([x]) => x.startsWith("wie:") && x.endsWith(":" + d)), w = w0.filter(([, v]) => v.length); w0.forEach(([x]) => st.m.delete(x)); st.m.delete("verloop:" + d);
    klopt(JSON.stringify(await L.verloop(+d)) === a && k > 0, "het verloop uit de wedstrijden is anders", "divisie " + d); klopt(w.every(([x, v]) => JSON.stringify(st.m.get(x)) === JSON.stringify(v)), "wie speelde wordt anders aangevuld", "divisie " + d + ": " + w.filter(([x, v]) => JSON.stringify(st.m.get(x)) !== JSON.stringify(v)).slice(0, 2).map(([x, v]) => x + " " + JSON.stringify(v).slice(0, 80) + " en " + JSON.stringify(st.m.get(x))).join("; ").slice(0, 300));
  }
  st.get = g;
}
{ /* (snel 4) hoe vaak kijkt de liga in de opslag als iedereen na elkaar de pagina opent? */
  const st = opslag.liga, g = st.get, l = st.list; let k = 0; const c = S.GEHEUGEN && S.GEHEUGEN.controle; if (S.GEHEUGEN) S.GEHEUGEN.controle = false;
  for (const id of clubs) await langs(id, true); st.get = async x => { k += Array.isArray(x) ? x.length : 1; return g(x); }; st.list = async x => { const u = await l(x); k += u.size; return u; };
  for (const id of clubs) await langs(id, true); st.get = g; st.list = l; if (S.GEHEUGEN) S.GEHEUGEN.controle = c;
  console.log("leesacties per keer openen: " + (k / clubs.length).toFixed(1)); }
if (S.GEHEUGEN) console.log("geheugen van de liga: " + S.GEHEUGEN.raak + " keer gebruikt" + (S.GEHEUGEN.controle ? " en nagekeken" : ""));
process.exit(klaar());
