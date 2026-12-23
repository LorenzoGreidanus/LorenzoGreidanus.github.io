/* Test voor de vraagregels en de bewaking van Clubbaas, zonder server: de echte klasse met een nagebootste opslag.

     node server/test-clubbaas-vragen.mjs

   Loopt na: de open vraag met uitleg, 'Ik weet het niet', gespreid terugkomen van foute vragen, oude clubgegevens,
   de dagtotalen, een kapotte krantstap, de noodrem van de motor en de namen van de poules. Code 1 als er iets niet klopt. */
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){
  if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}", shortCircuit: true };
  return n(s, c); }`), import.meta.url);
globalThis.window = globalThis;
const M = await import("./clubbaas.js");
const C = globalThis.CLUBBAAS, R = C.REGELS;
const fouten = []; let n = 0;
const klopt = (ok, t) => { n++; if (!ok) fouten.push(t); };
let nu = Date.UTC(2027, 0, 6, 9); const echt = Date.now; Date.now = () => nu;
const DAG = 864e5, stil = { error: console.error, warn: console.warn };

const objs = {}, env = { CLUBBAAS: { idFromName: x => x, get: x => ({ fetch: async (u, i) => { await null; return obj(x).fetch(new Request(u, i)); } }) } };
function obj(x){
  if (!objs[x]){
    const m = new Map(); let alarm = null;
    const storage = { m, get: async k => Array.isArray(k) ? new Map(k.filter(y => m.has(y)).map(y => [y, structuredClone(m.get(y))])) : structuredClone(m.get(k)),
      put: async (k, v) => { if (typeof k === "object") Object.keys(k).forEach(y => m.set(y, structuredClone(k[y]))); else m.set(k, structuredClone(v)); },
      delete: async k => { [].concat(k).forEach(y => m.delete(y)); }, deleteAll: async () => m.clear(), getAlarm: async () => alarm, setAlarm: async t => { alarm = t; },
      list: async o => new Map([...m].filter(([k]) => (!o || !o.prefix || k.startsWith(o.prefix)) && (!o || !o.startAfter || k > o.startAfter)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, (o && o.limit) || 1e9).map(([k, v]) => [k, structuredClone(v)])) };
    objs[x] = new M.Clubbaas({ storage, getWebSockets: () => [], waitUntil: p => { p.catch(() => {}); } }, env); objs[x].st = storage;
  }
  return objs[x];
}
const doe = (o, p, b) => o.fetch(new Request("https://club" + p, { method: "POST", body: JSON.stringify(b || {}) })).then(r => r.json());
const lees = (o, p) => o.fetch(new Request("https://club" + p)).then(r => r.json());
const bank = () => { const l = Array.from({ length: 60 }, (_, i) => ({ v: "vraag " + i, o: ["goed " + i, "a", "b", "c"], g: 0, n: 1 + i % 2, t: i % 3 ? "x" : "y", u: "uitleg " + i })); l.delen = { x: "deel x", y: "deel y" }; return l; };

const a = obj("c:a"); await doe(a, "/start", { naam: "Proefclub", k1: "#204ECF", k2: "#EA9836", logo: "voetbal", id: "a" });
klopt(a.tm && a.tm.div, "de club is niet gestart");
["reken", "ned"].forEach(v => { a.vragen[v] = bank(); a.open[v] = {}; a.waarom[v] = {}; });
const vraag = (niv, deel) => lees(a, "/vraag?vak=reken&niv=" + (niv || 1) + (deel ? "&deel=" + deel : ""));
const antwoord = async goed => { const v = a.tm.vraag; return doe(a, "/antwoord", { token: v.token, keuze: goed ? v.g : (v.g + 1) % 4 }); };

/* de open vraag */
const v1 = await vraag(1), v2 = await vraag(2);
klopt(v1.token && !v1.nog, "een nieuwe vraag zegt al dat hij openstond"); klopt(v2.token === v1.token && v2.nog === "niveau", "ander niveau: geen uitleg");
const v3 = await vraag(1, a.tm.vraag.tp === "x" ? "y" : "x"); klopt(v3.token === v1.token && v3.nog === "deel", "ander onderdeel: geen uitleg");
klopt(!("g" in v1) && !("u" in v1), "het goede antwoord gaat mee");

/* 'Ik weet het niet' */
a.tm.goedReeks = 5; a.tm.reeksGoed = 5; const mv = a.tm.munten, hist = a.tm.hist;
for (let i = 0; i < R.weetNietMax; i++){
  const j = await doe(a, "/weetniet", { token: a.tm.vraag.token });
  klopt(j.weetniet && /^goed/.test(j.juist) && j.wacht === R.weetNietWacht * 1000 && j.uitleg, "ik weet het niet geeft geen antwoord");
  klopt((await vraag()).wacht > 0, "geen wachttijd na ik weet het niet"); nu += 4000; await vraag();
}
klopt(a.tm.goedReeks === 0 && a.tm.reeksGoed === 0 && a.tm.munten === mv && a.tm.hist === hist && !a.tm.foutReeks, "reeks, munten of fouten kloppen niet na ik weet het niet");
klopt((await doe(a, "/weetniet", { token: a.tm.vraag.token })).fout && a.tm.vraag, "meer dan drie keer op rij kan");
await antwoord(true); klopt(a.tm.wnReeks === 0, "na een antwoord telt de reeks niet opnieuw");

/* de stille teller per vak en onderdeel (tm.kent), los van tm.zwak */
{
  const tm = a.tm, k0 = structuredClone(tm.kent.reken), som = k => k.n[0] + k.n[1], raak = async goed => { nu += 60000; tm.vraag = null; tm.wachtTot = 0; await vraag(1); const tp = tm.vraag.tp; if (goed === null) await doe(a, "/weetniet", { token: tm.vraag.token }); else await antwoord(goed); return tp; };
  klopt(som(k0) === R.weetNietMax + 1 && k0.n[1] === R.weetNietMax && Object.values(k0.o).join("").replace(/0/g, "") === "1", "ik weet het niet telt niet als niet gekend: " + JSON.stringify(k0));
  let tp = await raak(true); klopt(tm.kent.reken.n[0] === k0.n[0] + 1 && tm.kent.reken.o[tp].endsWith("1"), "een goed antwoord telt niet mee");
  tp = await raak(false); klopt(tm.kent.reken.n[1] === k0.n[1] + 1 && tm.kent.reken.o[tp].endsWith("0"), "een fout antwoord telt niet mee");
  tp = await raak(null); klopt(tm.kent.reken.n[1] === k0.n[1] + 2 && tm.kent.reken.o[tp].endsWith("0"), "ik weet het niet telt niet als fout in de teller");
  for (let i = 0; i < 60; i++) await raak(i % 2 === 0);
  klopt(som(tm.kent.reken) === som(k0) + 63 && Object.values(tm.kent.reken.o).every(x => x.length === 20 && /^[01]+$/.test(x)), "de teller is niet begrensd op 20: " + JSON.stringify(tm.kent));
  tm.zwak = {}; const n1 = som(tm.kent.reken); await raak(true); klopt(som(tm.kent.reken) === n1 + 1 && Object.values(tm.kent.reken.o)[0].length === 20, "de teller hangt aan tm.zwak");
  for (let i = 0; i < 50; i++) tm.kent.reken.o["oud" + i] = "1"; tp = await raak(true); klopt(Object.keys(tm.kent.reken.o).length === 40 && tm.kent.reken.o[tp] && !tm.kent.reken.o.oud0 && tm.kent.reken.o.oud49, "er blijven te veel onderdelen staan");
  /* een club van voor deze teller, en niets hiervan naar de pagina */
  delete tm.kent; tp = await raak(true); klopt(tm.kent.reken.n[0] === 1 && tm.kent.reken.o[tp] === "1", "een oude club krijgt geen teller"); klopt(!("kent" in (await lees(a, "/lees?licht=1")).club), "de teller gaat mee naar de pagina");
  tm.foutReeks = 0; tm.wachtTot = 0; tm.vraag = null; tm.mis = {}; tm.misS = {}; tm.knie = 0; await vraag();
}

/* (2.1) de stoelen: gratis, gecontroleerd, en anderen zien ze */
{
  const tm = a.tm, kl = x => doe(a, "/kleding", Object.assign({ tenues: C.tenues(tm), logo: tm.logo }, x));
  klopt(!("stoelen" in (await kl({})).club), "een oude club krijgt vanzelf stoelen");
  const m0 = tm.munten; klopt((await kl({ stoelen: "strepen" })).club.stoelen === "strepen" && tm.munten === m0, "de stoelen bewaren lukt niet of kost munten");
  klopt((await kl({ stoelen: "goud" })).fout && (await kl({ stoelen: { a: 1 } })).fout && tm.stoelen === "strepen", "een verkeerde keuze komt erdoor");
  klopt((await kl({})).club.stoelen === "strepen", "een oude pagina wist de stoelen");
  const L = obj("liga").lg, mij = L.divs[tm.div].clubs.find(c => c.id === "a") || L.divs[tm.div].clubs.a; klopt(!mij || JSON.stringify(mij).includes('"stoelen":"strepen"'), "de liga kent de stoelen niet");
  klopt(!("stoelen" in (await kl({ stoelen: "effen" })).club), "terug naar effen lukt niet");
}

/* een open vraag waarbij de server tussen vraag en antwoord insliep: de lijst met goede antwoorden is dan weg uit het geheugen */
{
  const { readFileSync } = await import("node:fs"), oud = a.env, oudO = a.open.ned, zin = "Vul de uitdrukking aan: als je iets in de gaten houdt, houd je een oogje in het ___.";
  const zet = () => { a.open = {}; a.tm.vraag = { token: "proef", open: true, vak: "ned", vt: zin, vo: "Wat betekent: een oogje in het zeil houden?", o: ["heel slecht kunnen zien", "iets in de gaten houden", "gaan zeilen op het meer", "iets voor een ander verstoppen"], g: 1, u: "uitleg", n: 1, niv: 1, t: nu }; };
  a.env = { ASSETS: { fetch: async () => new Response(readFileSync(new URL("../leermiddelen/open/ned.json", import.meta.url))) } };
  zet(); let j = await doe(a, "/antwoord", { token: "proef", tekst: "zeil" }); klopt(j.goed === true, "zeil telt fout als de server net wakker is");
  zet(); j = await doe(a, "/antwoord", { token: "proef", tekst: "water" }); klopt(j.goed === false && j.juist === "zeil", "het getoonde antwoord past niet bij de open vraag: " + j.juist);
  a.env = { ASSETS: { fetch: async () => new Response("", { status: 500 }) } }; const f = globalThis.fetch; globalThis.fetch = async () => new Response("", { status: 500 });
  zet(); j = await doe(a, "/antwoord", { token: "proef", tekst: "zeil" }); klopt(j.fout && a.tm.vraag && a.tm.vraag.token === "proef", "zonder antwoordenlijst raakt de vraag kwijt");
  globalThis.fetch = f; a.env = oud; a.open.ned = oudO || {}; a.open.reken = {}; a.tm.vraag = null; a.tm.foutReeks = 0; a.tm.wachtTot = 0;
}

/* gespreid terugkomen */
a.tm.mis = {}; a.tm.misS = {}; nu += 60000; await vraag(); const km = a.tm.vraag.km; await antwoord(false);
klopt(a.tm.mis.reken.includes(km) && !a.tm.misS[km], "een foute vraag staat niet op de lijst");
const bewaard = a.tm.vraag, doeHer = goed => a.misZet({ km, vak: "reken" }, goed, C.dagVan(nu));
klopt(doeHer(true) === 2 && a.tm.misS[km][0] === 1, "eerste keer goed: niet over twee dagen terug");
klopt(doeHer(true) === null && a.tm.misS[km][0] === 1, "dezelfde dag nog eens goed telt al mee");
/* hij komt ook echt niet terug voor zijn dag */
a.tm.wachtTot = 0; let teVroeg = false; for (let i = 0; i < 40; i++){ nu += 1000; a.tm.vraag = null; a.tm.gezien = {}; a.tm.misTel = { reken: 9 }; await vraag(); if (a.tm.vraag.her) teVroeg = true; }
klopt(!teVroeg && a.tm.mis.reken.includes(km), "de vraag komt te vroeg terug of is verdwenen");
nu += 2 * DAG; let terug = false; for (let i = 0; i < 40 && !terug; i++){ nu += 1000; a.tm.vraag = null; a.tm.gezien = {}; a.tm.misTel = { reken: 9 }; await vraag(); terug = !!a.tm.vraag.her && a.tm.vraag.km === km; }
klopt(terug, "na twee dagen komt de vraag niet terug"); klopt((await antwoord(true)).herDag === 7, "tweede keer goed: niet over een week");
nu += 7 * DAG; klopt(doeHer(true) === 0 && !a.tm.mis.reken.includes(km) && !a.tm.misS[km] && a.tm.knie === 1, "derde keer goed: niet onder de knie");
doeHer(false); doeHer(true); doeHer(false); klopt(!a.tm.misS[km], "weer fout begint niet opnieuw");
/* gegevens van voor 2.0: alleen de lijst, zonder stappen */
delete a.tm.misS; a.tm.mis = { reken: [km] }; klopt(doeHer(true) === 2, "een oude lijst werkt niet");

/* dagtotalen zonder namen */
await doe(a, "/gebruikt", { f: ["scherm:huis", "scherm:krant", "<script>", "scherm:huis"] }); await doe(a, "/gebruikt", { f: ["scherm:huis"] });
const g = obj("liga").st.m.get("gebruik:" + C.dagVan(nu)); klopt(g && g.club === 1 && g["scherm:huis"] === 1 && Object.keys(g).length === 3, "dagtotalen: " + JSON.stringify(g));

/* een kapotte krantstap laat de stand heel */
const l = obj("liga"); l.krantSterkte = async () => { throw new Error("proef"); }; l.pupilNu = async () => { throw new Error("proef"); };
console.error = () => {}; console.warn = () => {}; const s = await lees(a, "/lees?licht=1"); Object.assign(console, stil);
klopt(s.liga && s.liga.clubs.length > 1 && s.liga.tegen, "een fout in de krant maakt de stand leeg");

/* poules zonder letter krijgen er een */
l.lg.kerst = { groepen: Array.from({ length: 28 }, (_, i) => ({ naam: i < 16 ? "ABCDEFGHIJKLMNOP"[i] : undefined, ids: [], rondes: [] })) }; await l.bewaarLiga(); l.lg = null; await l.laadLiga();
const nm = l.lg.kerst.groepen.map(x => x.naam); klopt(nm.every(Boolean) && new Set(nm).size === 28 && nm[16] === "Q" && nm[26] === "A2", "poulenamen: " + nm.join(" "));

/* de jeugddag (2.3): wacht op de update, vier talenten, plafond alleen als schatting, twee kiezen, anders vanzelf */
{
  const tm = a.tm, L = l.lg; L.kerst = null; nu = Date.UTC(2027, 1, 21, 9); C.zetUpdates({}); L.inst = {};
  tm.jeugdSeizoen = 1; tm.seizoen = 1; L.seizoen = 2; tm.spelers = tm.spelers.slice(0, 16); const n0 = tm.spelers.length;
  console.warn = () => {}; console.error = () => {};
  await lees(a, "/lees?licht=1"); klopt(!tm.jeugddag && tm.spelers.length === n0 && tm.seizoen === 2, "voor de update komen er al talenten");
  nu = Date.UTC(2027, 2, 1, 9); const r = await lees(a, "/lees?licht=1"), j = r.club.jeugddag;
  klopt(j && j.kand.length === 4 && new Set(j.kand.map(k => k.naam)).size === 4 && tm.spelers.length === n0, "geen vier talenten");
  klopt(j.kand.every(k => !("pot" in k) && tm.jeugddag.kand.find(x => x.id === k.id).pot >= k.van && tm.jeugddag.kand.find(x => x.id === k.id).pot <= k.tot), "het plafond klopt niet of is te zien");
  klopt((await doe(a, "/jeugddag", { ids: [j.kand[0].id] })).fout && (await doe(a, "/jeugddag", { ids: ["x", "y"] })).fout, "een verkeerde keuze mag");
  const g2 = await doe(a, "/jeugddag", { ids: [j.kand[1].id, j.kand[3].id] }); klopt(g2.erbij.length === 2 && tm.spelers.length === n0 + 2 && !tm.jeugddag && tm.spelers.slice(-2).every(s => s.jeugd && s.pot > s.kw), "kiezen lukt niet");
  await lees(a, "/lees?licht=1"); klopt(!tm.jeugddag && tm.spelers.length === n0 + 2, "nog een keer talenten");
  tm.jeugdSeizoen = 1; await lees(a, "/lees?licht=1"); nu += 22 * DAG; await lees(a, "/lees?licht=1"); klopt(!tm.jeugddag && tm.spelers.length === n0 + 4, "zonder keuze komen er geen twee vanzelf: " + (tm.spelers.length - n0));
  Object.assign(console, stil);
}
/* het updateschema: openbaar, en beheer kan verzetten */
{
  klopt((await doe(l, "/liga/beheer-inst", { update: { id: "2.1", uit: 1 } })).ok && C.updateT("2.1") === Infinity, "een update kan niet uit");
  const u = await (await M.behandel(new Request("https://x/api/clubbaas/updates"), env, new URL("https://x/api/clubbaas/updates"), { id: "" })).json(); klopt(u.updates["2.1"].uit === 1 && Object.keys(u).length === 1, "de roadmap is niet openbaar");
  await doe(l, "/liga/beheer-inst", { update: { id: "2.1", weg: 1 } }); klopt(C.updateT("2.1") < Infinity && (await doe(l, "/liga/beheer-inst", { update: { id: "9" } })).fout, "terug naar het schema lukt niet");
}
/* (2.1) losse onderdelen: aan zolang er niets staat, en ze reizen mee met het schema */
{
  const zet = u => doe(l, "/liga/beheer-inst", { update: u });
  klopt(["stadion", "goals", "intro"].every(C.deelAan), "zonder keuze staat een onderdeel uit"); C.zetUpdates(undefined); klopt(C.deelAan("intro"), "zonder antwoord van de server staat de intro uit");
  klopt((await zet({ deel: "intro", uit: 1 })).ok && !C.deelAan("intro") && C.deelAan("goals") && C.updateT("2.1") < Infinity, "de intro kan niet los uit");
  console.warn = console.error = () => {}; const u = await lees(a, "/lees?licht=1"); Object.assign(console, stil); const o = await (await M.behandel(new Request("https://x/api/clubbaas/updates"), env, new URL("https://x/api/clubbaas/updates"), { id: "" })).json();
  klopt(u.liga.updates.delen.intro === 0 && o.updates.delen.intro === 0, "de schakelaar gaat niet mee met de stand of het schema");
  klopt((await zet({ deel: "intro", aan: 1 })).ok && C.deelAan("intro") && !l.lg.inst.updates.delen, "de intro kan niet meer aan"); klopt((await zet({ deel: "tribune", uit: 1 })).fout && (await zet({ deel: "goals" })).fout, "een onbekend onderdeel mag");
}
/* de noodroute is weg */
klopt((await M.behandel(new Request("https://x/api/clubbaas/klokstatus"), env, new URL("https://x/api/clubbaas/klokstatus"), { id: "" })).status === 401, "klokstatus is nog open");
Date.now = echt;
if (fouten.length){ console.log("Niet goed:\n- " + fouten.join("\n- ")); process.exit(1); }
console.log("Clubbaas vragen en bewaking: alles klopt (" + n + " controles)"); process.exit(0);
